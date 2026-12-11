"""AI reliability illusion: a five-stock system dynamics model.

Stocks: AI reliance (R), perceived AI reliability (PR), human judgment capacity (J),
latent model errors (L), model homogeneity (H). Optional governor policy adds an
audit sensor, an estimate of latent errors, track-record confidence and an autonomy ceiling.

Usage:
    python model.py                     # baseline, writes baseline.csv
    python model.py --scenario governor # or: audit
    python model.py --scenario all      # all three scenarios plus a summary table

Parameters are illustrative and uncalibrated. Time unit: years. Euler integration.
"""
import argparse
import csv

PARAMS = dict(
    # adoption and trust
    kR=0.5, kRr=0.6, gF=1.2, kT=0.6, eD=0.15, eX=1.5,
    # human judgment
    kJ=0.25, kX=0.12, dJ=0.35,
    # homogeneity
    tH=4.0,
    # latent errors and detection
    U0=2.0, kU=1.0, eU=1.5, env=4.0, O0=0.2, kO=0.6, cS=0.8, d0=3.0, wS=0.6, wV=0.4,
    Lref=10.0, Dref=10.0,
    # shocks
    shock=1.0, w_sh=0.5, aC=3.0, aL=1.0,
    # governor
    dA=0.5, tE=0.5, Rcap=0.95, Ltol=5.0, tS=0.25, tTR=1.0, kP=0.1,
)

INIT = dict(R=0.1, PR=0.5, J=0.9, L=3.0, H=0.1)


def run(p=PARAMS, scenario="baseline", T=32.0, dt=1 / 52, shocks=(10.0, 22.0), floor=0.0, every=13):
    gov = scenario == "governor"
    audit = scenario in ("audit", "governor")
    R, PR, J, L, H = (INIT[k] for k in ("R", "PR", "J", "L", "H"))
    Lh, TR = INIT["L"], 1.0
    rows = []
    for k in range(int(round(T / dt)) + 1):
        t = k * dt
        opacity = p["O0"] + p["kO"] * R
        correlation = H * R
        scrutiny = J * (1 - p["cS"] * PR)
        diversity = 1 - H
        dfrac = p["d0"] * (p["wS"] * scrutiny + p["wV"] * diversity) * (1 - opacity)
        detection = (dfrac + (p["dA"] if audit else 0.0)) * L
        updates = p["U0"] * (1 + p["kU"] * detection / p["Dref"])
        generation = R * (updates * p["eU"] + p["env"])
        sh = p["shock"] if any(s <= t < s + p["w_sh"] for s in shocks) else 0.0
        disruption = sh * (1 + p["aC"] * correlation) * (1 + p["aL"] * L / p["Lref"])
        ceiling = p["Rcap"] * TR / (1 + (Lh / p["Ltol"]) ** 2) if gov else 1.0
        gate = min(1.0, max(0.0, (ceiling - R) / 0.05))
        delegation = (1 - R) * p["kR"] * PR * gate
        reclamation = R * p["kRr"] * (1 - PR) + (max(0.0, R - ceiling) / p["tS"] if gov else 0.0)
        trust_building = (1 - PR) * p["kT"] * p["gF"] * R
        trust_erosion = PR * (p["eD"] * detection / p["Dref"] + p["eX"] * disruption)
        skill_building = (1 - J) * (p["kJ"] * max(1 - R, floor) + p["kX"] * disruption)
        skill_decay = J * p["dJ"] * R
        actual = 1 / (1 + L / p["Lref"])
        if k % every == 0:
            rows.append(dict(t=round(t, 3), reliance=R, perceived=PR, actual=actual, judgment=J,
                             latent=L, detected=detection, homogeneity=H, disruption=disruption,
                             ceiling=ceiling))
        R += dt * (delegation - reclamation)
        PR += dt * (trust_building - trust_erosion)
        J += dt * (skill_building - skill_decay)
        L += dt * (generation - detection)
        H += dt * (R - H) / p["tH"]
        Lh += dt * (L - Lh) / p["tE"]
        TR += dt * ((1 - TR) / p["tTR"] - TR * p["kP"] * updates)
    return rows


def summary(rows):
    return dict(
        largest_gap=max(r["perceived"] - r["actual"] for r in rows),
        lowest_actual=min(r["actual"] for r in rows),
        peak_disruption=max(r["disruption"] for r in rows),
        lowest_judgment=min(r["judgment"] for r in rows),
        average_reliance=sum(r["reliance"] for r in rows) / len(rows),
    )


def write_csv(rows, path):
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        for r in rows:
            w.writerow({k: round(v, 4) for k, v in r.items()})


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--scenario", default="baseline", choices=["baseline", "audit", "governor", "all"])
    a = ap.parse_args()
    names = ["baseline", "audit", "governor"] if a.scenario == "all" else [a.scenario]
    for n in names:
        rows = run(scenario=n)
        write_csv(rows, f"{n}.csv")
        s = summary(rows)
        print(f"{n:9s} " + "  ".join(f"{k}={v:.2f}" for k, v in s.items()))
