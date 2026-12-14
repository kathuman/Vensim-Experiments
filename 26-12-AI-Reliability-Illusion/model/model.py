"""AI reliability illusion, model v2: a five-stock system dynamics model.

Stocks: AI reliance (R), perceived AI reliability (PR), human judgment capacity (J),
latent model errors (L), model homogeneity (H). The audit and governor policies add an
estimate of latent errors (Lh) and track-record confidence (TR).

The same equations are in ../assets/model.js (used by every web page) and in
reliability-illusion.mdl (Vensim). Assumption numbers (A1...) refer to the
"Assumptions and limits" module of the course.

Usage:
    python model.py                          # baseline, writes baseline.csv
    python model.py --scenario governor      # or: audit
    python model.py --scenario all           # all three scenarios plus a summary table
    python model.py --set cS=0.5 --set t1=6  # change any parameter

Parameters are illustrative and uncalibrated. Time unit: years. Euler integration, dt = 1/52.
"""
import argparse
import csv

PARAMS = dict(
    # A2 adoption
    kR=0.5, kRr=0.6,
    # A3-A5 trust
    kT=1.0, a0=0.3, Dvis=25.0, eX=1.5,
    # A13 human judgment
    kJ=0.25, kX=0.12, dJ=0.35,
    # A12 homogeneity
    tH=4.0,
    # A7-A11 errors and detection
    U0=2.0, kU=1.0, eU=1.5, env=4.0, O0=0.2, kO=0.6, cS=0.8, d0=3.0, wS=0.6, wV=0.4,
    Lref=10.0, Dref=10.0, kC=0.0,
    # A14-A16 shocks
    shock=1.0, w_sh=0.5, t1=10.0, t2=22.0, aC=3.0, aL=1.0, kF=1.0,
    # A19 policies
    dA=0.5, tE=0.5, Rcap=0.95, Ltol=5.0, tS=0.25, tTR=1.0, kP=0.1,
    floor=0.0, Hcap=1.0,
)

INIT = dict(R=0.1, PR=0.5, J=0.9, L=3.0, H=0.1)


def run(params=None, scenario="baseline", T=32.0, dt=1 / 52, every=4):
    p = dict(PARAMS, **(params or {}))
    gov = scenario == "governor"
    aud = scenario in ("audit", "governor")
    R, PR, J, L, H = (INIT[k] for k in ("R", "PR", "J", "L", "H"))
    Lh, TR = INIT["L"], 1.0
    rows = []
    n = int(round(T / dt))
    for k in range(n + 1):
        t = k * dt
        O = p["O0"] + p["kO"] * R                                   # A11 opacity
        S = J * (1 - p["cS"] * PR)                                  # A10 scrutiny
        V = 1 - H                                                   # A12 diversity
        df = p["d0"] * (p["wS"] * S + p["wV"] * V) * (1 - O)        # A9 detection fraction
        D = (df + (p["dA"] if aud else 0.0)) * L                    # detected errors
        in_shock = (p["t1"] <= t < p["t1"] + p["w_sh"]) or (p["t2"] <= t < p["t2"] + p["w_sh"])
        sh = p["shock"] if in_shock else 0.0                        # A14
        F = p["kF"] * L if in_shock else 0.0                        # A16 revealed errors
        C = H * R                                                   # decision correlation
        amp = (1 + p["aC"] * C) * (1 + p["aL"] * L / p["Lref"])     # A15
        X = sh * amp                                                # disruption severity
        U = p["U0"] * (1 + p["kU"] * D / p["Dref"])                 # A8
        G = R * (U * p["eU"] + p["env"]) + p["kC"] * R * L          # A7, A18
        VR = 1 / (1 + (D + F) / p["Dvis"])                          # A3 visible reliability
        AR = 1 / (1 + L / p["Lref"])                                # A6 actual AI reliability
        ceil = p["Rcap"] * TR / (1 + (Lh / p["Ltol"]) ** 2) if gov else 1.0
        gate = min(1.0, max(0.0, (ceil - R) / 0.05)) if gov else 1.0
        dele = (1 - R) * p["kR"] * PR * gate                        # A2
        recl = R * p["kRr"] * (1 - PR) + (max(0.0, R - ceil) / p["tS"] if gov else 0.0)
        t_adj = p["kT"] * (p["a0"] + R) * (VR - PR)                 # A3
        t_ero = PR * p["eX"] * X                                    # A5
        sb = (1 - J) * (p["kJ"] * max(1 - R, p["floor"]) + p["kX"] * X)  # A13
        sd = J * p["dJ"] * R
        hm = (min(R, p["Hcap"]) - H) / p["tH"]                      # A12
        if k % every == 0 or k == n:
            rows.append(dict(t=t, reliance=R, perceived=PR, actual=AR, visible=VR, judgment=J,
                             latent=L, homogeneity=H, detected=D, revealed=F, generated=G,
                             amplification=amp, disruption=X, ceiling=ceil))
        lh_adj = (L - Lh) / p["tE"]                                 # A19 audit estimate
        R += dt * (dele - recl)
        PR += dt * (t_adj - t_ero)
        J += dt * (sb - sd)
        L += dt * (G - D - F)
        H += dt * hm
        Lh += dt * lh_adj
        TR += dt * ((1 - TR) / p["tTR"] - TR * p["kP"] * U)
    return rows


def summary(rows, params=None):
    p = dict(PARAMS, **(params or {}))
    shocked = [r["disruption"] / p["shock"] for r in rows if r["disruption"] > 0]
    return dict(
        largest_gap=max(r["perceived"] - r["actual"] for r in rows),
        lowest_actual=min(r["actual"] for r in rows),
        worst_amplification=max(shocked) if shocked else 0.0,
        lowest_judgment=min(r["judgment"] for r in rows),
        average_reliance=sum(r["reliance"] for r in rows) / len(rows),
    )


def write_csv(rows, path):
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        for r in rows:
            w.writerow({k: round(v, 5) for k, v in r.items()})


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--scenario", default="baseline", choices=["baseline", "audit", "governor", "all"])
    ap.add_argument("--set", action="append", default=[], metavar="NAME=VALUE", help="override a parameter")
    a = ap.parse_args()
    over = {}
    for s in a.set:
        k, v = s.split("=", 1)
        if k not in PARAMS:
            ap.error(f"unknown parameter {k}")
        over[k] = float(v)
    names = ["baseline", "audit", "governor"] if a.scenario == "all" else [a.scenario]
    for n in names:
        rows = run(over, n)
        write_csv(rows, f"{n}.csv")
        s = summary(rows, over)
        print(f"{n:9s} " + "  ".join(f"{k}={v:.2f}" for k, v in s.items()))
