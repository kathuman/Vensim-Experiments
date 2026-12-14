"""Builds reliability-illusion.mdl (Vensim) from one equation list, and checks it.

    python build_mdl.py          # writes reliability-illusion.mdl and compares it with model.py

The check parses the equations back out of the .mdl text, simulates them with Euler
integration and compares the result with model.py, so the Vensim file and the Python
and browser versions cannot drift apart unnoticed.
"""
import math
import re

import model as M

P = M.PARAMS
# (name, kind, equation or (inflow-outflow, initial), units, comment, range)
C = []  # constants: name, value, units, comment, range, param key
CONST = [
    ("delegation rate", "kR", "1/Year", "A2. Share of human decisions handed to AI per year, at full trust.", "[0,1.5,0.05]"),
    ("reclamation rate", "kRr", "1/Year", "A2. Share of AI decisions taken back per year, at zero trust.", "[0,1.5,0.05]"),
    ("trust learning speed", "kT", "1/Year", "A3. How fast trust moves towards visible reliability.", "[0.2,3,0.1]"),
    ("baseline exposure", "a0", "Dmnl", "A3. Learning speed with no AI use; use adds to it.", "[0,1,0.05]"),
    ("visible errors that halve trust", "Dvis", "errors/Year", "A3. Detected errors per year at which visible reliability is 0.5.", "[5,60,1]"),
    ("trust loss from disruption", "eX", "1/Year", "A5. How strongly a disruption erodes trust.", "[0,4,0.1]"),
    ("practice learning rate", "kJ", "1/Year", "A13. Skill gained per year from deciding by hand.", "[0.05,0.8,0.05]"),
    ("crisis learning rate", "kX", "1/Year", "A13. Skill gained from handling a disruption.", "[0,0.5,0.02]"),
    ("skill decay rate", "dJ", "1/Year", "A13. Skill lost per year at full reliance.", "[0,0.8,0.05]"),
    ("manual practice floor", "floor", "Dmnl", "Policy. Minimum share of decisions practised by people.", "[0,0.6,0.05]"),
    ("homogenisation time", "tH", "Year", "A12. Years for the industry to converge on similar models.", "[1,20,0.5]"),
    ("diversity cap", "Hcap", "Dmnl", "Policy. Maximum allowed model homogeneity (1 = no cap).", "[0.1,1,0.05]"),
    ("base update rate", "U0", "1/Year", "A8. Model updates per year with no detected errors.", "[0,5,0.1]"),
    ("fix driven updates", "kU", "Dmnl", "A8. Extra updates triggered by detected errors.", "[0,3,0.1]"),
    ("errors per update", "eU", "errors", "A7. Hidden errors introduced by each update at full reliance.", "[0,4,0.1]"),
    ("environmental drift", "env", "errors/Year", "A7. Hidden errors per year from a changing world at full reliance.", "[0,10,0.5]"),
    ("self contamination", "kC", "1/Year", "A18. Errors breed when AI retrains on outcomes it shaped. Off by default.", "[0,0.5,0.02]"),
    ("errors that halve reliability", "Lref", "errors", "A6. Hidden errors at which actual reliability is 0.5.", "[2,30,1]"),
    ("reference detection", "Dref", "errors/Year", "A8. Detected errors per year that double the update rate.", "[2,30,1]"),
    ("detection power", "d0", "1/Year", "A9. Detection fraction with full scrutiny and diversity.", "[0.5,6,0.1]"),
    ("weight of scrutiny", "wS", "Dmnl", "A9. Share of detection from human checking.", "[0,1,0.05]"),
    ("weight of diversity", "wV", "Dmnl", "A9. Share of detection from diverse judgment.", "[0,1,0.05]"),
    ("complacency", "cS", "Dmnl", "A10. How much checking falls as trust rises.", "[0,1,0.05]"),
    ("base opacity", "O0", "Dmnl", "A11. How hard the AI is to inspect at zero reliance.", "[0,0.6,0.05]"),
    ("opacity growth", "kO", "Dmnl", "A11. Extra opacity as reliance grows.", "[0,0.8,0.05]"),
    ("shock size", "shock", "Dmnl", "A14. Severity of each shock on a clean, diverse system.", "[0,3,0.1]"),
    ("shock duration", "w_sh", "Year", "A14. Duration of each shock.", "[0.1,2,0.1]"),
    ("first shock time", "t1", "Year", "A14. Year the first shock starts.", "[1,31,0.5]"),
    ("second shock time", "t2", "Year", "A14. Year the second shock starts.", "[1,31,0.5]"),
    ("correlation amplification", "aC", "Dmnl", "A15. How much correlated decisions amplify a shock.", "[0,6,0.25]"),
    ("hidden error amplification", "aL", "Dmnl", "A15. How much hidden errors amplify a shock.", "[0,4,0.25]"),
    ("errors revealed by shocks", "kF", "1/Year", "A16. Share of hidden errors surfaced per year during a shock.", "[0,3,0.1]"),
    ("audit rate", "dA", "1/Year", "A19. Detection added by a random audit, independent of people.", "[0,2,0.05]"),
    ("audit estimate delay", "tE", "Year", "A19. Years for the audit estimate to catch up with reality.", "[0.1,3,0.1]"),
    ("maximum autonomy", "Rcap", "Dmnl", "A19. Governor: highest reliance ever allowed.", "[0.3,1,0.05]"),
    ("hidden error tolerance", "Ltol", "errors", "A19. Governor: estimated hidden errors at which autonomy is halved.", "[1,15,0.5]"),
    ("step down time", "tS", "Year", "A19. Governor: years to hand excess decisions back to people.", "[0.05,2,0.05]"),
    ("probation recovery time", "tTR", "Year", "A19. Governor: years to rebuild track record after an update.", "[0.2,4,0.1]"),
    ("probation per update", "kP", "Dmnl", "A19. Governor: track record lost per model update.", "[0,0.5,0.02]"),
]
SWITCH = [
    ("audit switch", 0, "Policy: 1 = random audit on. The governor switch also turns the audit on.", "[0,1,1]"),
    ("governor switch", 0, "Policy: 1 = governor on (audit plus autonomy ceiling and probation).", "[0,1,1]"),
]
STOCKS = [
    ("AI Reliance", "delegation-reclamation", "0.1", "Dmnl", "Share of decisions the AI makes without a person changing them."),
    ("Perceived AI Reliability", "trust adjustment-trust erosion", "0.5", "Dmnl", "How reliable people believe the AI is. A4: starts below actual reliability."),
    ("Human Judgment Capacity", "skill building-skill decay", "0.9", "Dmnl", "How well people could still make these decisions themselves."),
    ("Latent Model Errors", "error generation-error detection-revealed errors", "3", "errors", "AI mistakes that nobody has found yet."),
    ("Model Homogeneity", "homogenisation", "0.1", "Dmnl", "How similar firms' AI systems are across the industry."),
    ("Estimated Latent Errors", "estimate adjustment", "3", "errors", "Governor sensor: delayed audit estimate of latent errors."),
    ("Track Record Confidence", "track record recovery-probation loss", "1", "Dmnl", "Governor: confidence in the current model; falls with each update."),
]
AUX = [
    ("audit active", "MAX(audit switch, governor switch)", "Dmnl", "1 when the audit or governor policy is on."),
    ("opacity", "base opacity+opacity growth*AI Reliance", "Dmnl", "A11."),
    ("scrutiny", "Human Judgment Capacity*(1-complacency*Perceived AI Reliability)", "Dmnl", "A10."),
    ("diversity", "1-Model Homogeneity", "Dmnl", "A12."),
    ("detection fraction", "detection power*(weight of scrutiny*scrutiny+weight of diversity*diversity)*(1-opacity)", "1/Year", "A9."),
    ("error detection", "(detection fraction+audit rate*audit active)*Latent Model Errors", "errors/Year", "Detected errors per year: the flow the dashboard reports."),
    ("in shock", "MIN(1, PULSE(first shock time, shock duration)+PULSE(second shock time, shock duration))", "Dmnl", "A14. 1 during a shock."),
    ("shock", "shock size*in shock", "Dmnl", "A14."),
    ("revealed errors", "errors revealed by shocks*Latent Model Errors*in shock", "errors/Year", "A16. Hidden errors surfaced by a shock."),
    ("decision correlation", "Model Homogeneity*AI Reliance", "Dmnl", "A15."),
    ("shock amplification", "(1+correlation amplification*decision correlation)*(1+hidden error amplification*Latent Model Errors/errors that halve reliability)", "Dmnl", "A15. How many times worse a shock is than for a clean, diverse system."),
    ("disruption severity", "shock*shock amplification", "Dmnl", "A15."),
    ("model update rate", "base update rate*(1+fix driven updates*error detection/reference detection)", "1/Year", "A8."),
    ("error generation", "AI Reliance*(model update rate*errors per update+environmental drift)+self contamination*AI Reliance*Latent Model Errors", "errors/Year", "A7, A18."),
    ("visible reliability", "1/(1+(error detection+revealed errors)/visible errors that halve trust)", "Dmnl", "A3. What the dashboard shows."),
    ("actual AI reliability", "1/(1+Latent Model Errors/errors that halve reliability)", "Dmnl", "A6."),
    ("perception gap", "Perceived AI Reliability-actual AI reliability", "Dmnl", "Perceived minus actual reliability."),
    ("autonomy ceiling", "IF THEN ELSE(governor switch>0, maximum autonomy*Track Record Confidence/(1+(Estimated Latent Errors/hidden error tolerance)^2), 1)", "Dmnl", "A19."),
    ("delegation gate", "IF THEN ELSE(governor switch>0, MIN(1, MAX(0, (autonomy ceiling-AI Reliance)/0.05)), 1)", "Dmnl", "A19. Stops delegation at the ceiling."),
    ("delegation", "(1-AI Reliance)*delegation rate*Perceived AI Reliability*delegation gate", "1/Year", "A2."),
    ("reclamation", "AI Reliance*reclamation rate*(1-Perceived AI Reliability)+governor switch*MAX(0, AI Reliance-autonomy ceiling)/step down time", "1/Year", "A2, A19."),
    ("trust adjustment", "trust learning speed*(baseline exposure+AI Reliance)*(visible reliability-Perceived AI Reliability)", "1/Year", "A3. Can be negative."),
    ("trust erosion", "Perceived AI Reliability*trust loss from disruption*disruption severity", "1/Year", "A5."),
    ("skill building", "(1-Human Judgment Capacity)*(practice learning rate*MAX(1-AI Reliance, manual practice floor)+crisis learning rate*disruption severity)", "1/Year", "A13."),
    ("skill decay", "Human Judgment Capacity*skill decay rate*AI Reliance", "1/Year", "A13."),
    ("homogenisation", "(MIN(AI Reliance, diversity cap)-Model Homogeneity)/homogenisation time", "1/Year", "A12. Can be negative."),
    ("estimate adjustment", "(Latent Model Errors-Estimated Latent Errors)/audit estimate delay", "errors/Year", "A19."),
    ("track record recovery", "(1-Track Record Confidence)/probation recovery time", "1/Year", "A19."),
    ("probation loss", "Track Record Confidence*probation per update*model update rate", "1/Year", "A19."),
]
DT = 1 / 52


def equations():
    out = ["{UTF-8}"]
    for n, inflow, init, u, c in STOCKS:
        out.append(f"{n}= INTEG (\n\t{inflow},\n\t\t{init})\n\t~\t{u}\n\t~\t{c}\n\t|\n")
    for n, eq, u, c in AUX:
        out.append(f"{n}=\n\t{eq}\n\t~\t{u}\n\t~\t{c}\n\t|\n")
    for n, k, u, c, r in CONST:
        out.append(f"{n}=\n\t{P[k]:g}\n\t~\t{u} {r}\n\t~\t{c}\n\t|\n")
    for n, v, c, r in SWITCH:
        out.append(f"{n}=\n\t{v}\n\t~\tDmnl {r}\n\t~\t{c}\n\t|\n")
    out.append("********************************************************\n\t.Control\n********************************************************~\n\t\tSimulation Control Parameters\n\t|\n")
    out.append("FINAL TIME  = 32\n\t~\tYear\n\t~\tThe final time for the simulation.\n\t|\n")
    out.append("INITIAL TIME  = 0\n\t~\tYear\n\t~\tThe initial time for the simulation.\n\t|\n")
    out.append("SAVEPER  = \n        0.25\n\t~\tYear [0,?]\n\t~\tThe frequency with which output is stored.\n\t|\n")
    out.append(f"TIME STEP  = {DT:.7f}\n\t~\tYear [0,?]\n\t~\tOne week. Euler integration, as in model.py and assets/model.js.\n\t|\n")
    return "\n".join(out)


# ---------- sketch ----------
POS = {  # name: (x, y)
    "AI Reliance": (700, 160), "Perceived AI Reliability": (330, 470), "Human Judgment Capacity": (330, 820),
    "Latent Model Errors": (1130, 470), "Model Homogeneity": (1130, 820),
    "Estimated Latent Errors": (1560, 300), "Track Record Confidence": (1560, 700),
}
FLOWS = {  # flow: (stock, 'in'|'out', valve x, valve y, cloud x, cloud y)
    "delegation": ("AI Reliance", "in", 560, 160, 420, 160), "reclamation": ("AI Reliance", "out", 840, 160, 980, 160),
    "trust adjustment": ("Perceived AI Reliability", "in", 190, 470, 60, 470), "trust erosion": ("Perceived AI Reliability", "out", 470, 470, 600, 470),
    "skill building": ("Human Judgment Capacity", "in", 190, 820, 60, 820), "skill decay": ("Human Judgment Capacity", "out", 470, 820, 600, 820),
    "error generation": ("Latent Model Errors", "in", 990, 470, 860, 470), "error detection": ("Latent Model Errors", "out", 1270, 470, 1400, 470),
    "revealed errors": ("Latent Model Errors", "out", 1130, 580, 1130, 680),
    "homogenisation": ("Model Homogeneity", "in", 990, 820, 860, 820),
    "estimate adjustment": ("Estimated Latent Errors", "in", 1420, 300, 1290, 300),
    "track record recovery": ("Track Record Confidence", "in", 1420, 700, 1290, 700), "probation loss": ("Track Record Confidence", "out", 1700, 700, 1830, 700),
}
AUXPOS = {
    "opacity": (700, 330), "scrutiny": (560, 600), "diversity": (900, 640), "detection fraction": (1000, 590),
    "audit active": (1420, 560), "in shock": (700, 1000), "shock": (560, 1000), "revealed errors": None,
    "decision correlation": (900, 300), "shock amplification": (760, 900), "disruption severity": (560, 900),
    "model update rate": (1290, 380), "visible reliability": (600, 380), "actual AI reliability": (1300, 620),
    "perception gap": (1000, 1000), "autonomy ceiling": (1700, 160), "delegation gate": (560, 60),
}


def sketch():
    ids, lines, nid, coord = {}, [], [0], {}

    def new():
        nid[0] += 1
        return nid[0]

    def var(name, x, y, shape, w=44, h=18):
        i = new()
        ids[name] = i
        coord[i] = (x, y)
        lines.append(f"10,{i},{name},{x},{y},{w},{h},{shape},3,0,0,-1,0,0,0,0,0,0,0,0,0")
        return i

    for n, (x, y) in POS.items():
        var(n, x, y, 3, 50, 26)
    for f, (s, d, vx, vy, cx, cy) in FLOWS.items():
        cl = new()
        lines.append(f"12,{cl},48,{cx},{cy},10,8,0,3,0,0,-1,0,0,0,0,0,0,0,0,0")
        v = new()
        lines.append(f"11,{v},0,{vx},{vy},6,8,34,3,0,0,1,0,0,0,0,0,0,0,0,0")
        var(f, vx, vy + 24 if vy == POS[s][1] else vy, 40, 40, 14)
        sx, sy = POS[s]
        to_stock, to_cloud = (4, 100) if d == "in" else (100, 4)
        lines.append(f"1,{new()},{v},{ids[s]},{to_stock},0,0,22,0,192,0,-1--1--1,,1|({(vx + sx) // 2},{(vy + sy) // 2})|")
        lines.append(f"1,{new()},{v},{cl},{to_cloud},0,0,22,0,192,0,-1--1--1,,1|({(vx + cx) // 2},{(vy + cy) // 2})|")
    for n, xy in AUXPOS.items():
        if xy:
            var(n, xy[0], xy[1], 8)
    # constants: ring around their first user
    users = {}
    for n, eq, *_ in AUX:
        for d in deps(eq):
            users.setdefault(d, n)
    for n, *_ in STOCKS:
        pass
    ring = {}
    for n, k, *_ in CONST + [(s[0], None) for s in SWITCH]:
        u = users.get(n)
        ux, uy = where(u)
        j = ring.get(u, 0)
        ring[u] = j + 1
        a = -math.pi / 2 + j * 0.9
        var(n, int(ux + 120 * math.cos(a)), int(uy + 70 * math.sin(a)) - 10, 8)
    # information arrows
    for n, eq, *_ in AUX:
        for d in deps(eq):
            if d in ids and n in ids and d != n:
                (x1, y1), (x2, y2) = coord[ids[d]], coord[ids[n]]
                lines.append(f"1,{new()},{ids[d]},{ids[n]},0,0,0,0,0,64,0,-1--1--1,,1|({(x1 + x2) // 2},{(y1 + y2) // 2})|")
    head = ("\\\\\\---/// Sketch information - do not modify anything except names\n"
            "V300  Do not put anything below this section - it will be ignored\n*Main\n"
            "$192-192-192,0,Times New Roman|12||0-0-0|0-0-0|0-0-255|-1--1--1|-1--1--1|96,96,100,0")
    tail = "///---\\\\\\\n:L<%^E!@\n9:baseline\n15:0,0,0,0,0,0\n19:100,0\n27:0,\n34:0,\n4:Time\n5:perception gap\n24:0\n25:32\n26:32"
    return head + "\n" + "\n".join(lines) + "\n" + tail + "\n"


def where(name):
    if name in POS:
        return POS[name]
    if name in FLOWS:
        f = FLOWS[name]
        return (f[2], f[3] + 24)
    if AUXPOS.get(name):
        return AUXPOS[name]
    return (900, 1100)


ALL = [s[0] for s in STOCKS] + [a[0] for a in AUX] + [c[0] for c in CONST] + [s[0] for s in SWITCH]
NAMES = sorted(ALL, key=len, reverse=True)


def deps(eq):
    found, rest = [], eq
    for n in NAMES:
        if re.search(r"(?<![A-Za-z ])" + re.escape(n) + r"(?![A-Za-z])", rest, flags=re.I):
            found.append(n)
            rest = re.sub(re.escape(n), "#", rest, flags=re.I)
    return found


# ---------- check: simulate the .mdl text and compare with model.py ----------
def simulate_mdl(text, T=32.0):
    body = text.split("\\\\\\---///")[0]
    blocks = [b.strip() for b in body.split("|") if "=" in b and "~" in b]
    eqs, stocks, consts = {}, {}, {}
    for b in blocks:
        lhs, rhs = b.split("~")[0].split("=", 1)
        name, rhs = lhs.strip(), rhs.strip()
        if name.startswith("{UTF-8}"):
            name = name[7:].strip()
        if name.upper() in ("FINAL TIME", "INITIAL TIME", "SAVEPER", "TIME STEP") or name.startswith("*"):
            continue
        if rhs.startswith("INTEG"):
            inner = rhs[rhs.index("(") + 1: rhs.rindex(")")]
            flow, init = inner.rsplit(",", 1)
            stocks[name] = (flow.strip(), float(init))
        else:
            try:
                consts[name] = float(rhs)
            except ValueError:
                eqs[name] = rhs
    ident = {n: "v[%r]" % n for n in list(stocks) + list(eqs) + list(consts)}

    def py(e):
        e = e.replace("IF THEN ELSE", "IFTE").replace("^", "**")
        pat = "|".join(re.escape(n) for n in sorted(ident, key=len, reverse=True))
        return re.sub(r"(?<![A-Za-z])(" + pat + r")(?![A-Za-z])", lambda m: ident[m.group(1)], e)

    code = {n: compile(py(e), n, "eval") for n, e in eqs.items()}
    fcode = {n: compile(py(f), n, "eval") for n, (f, _) in stocks.items()}
    v = dict(consts)
    for n, (_, i) in stocks.items():
        v[n] = i
    rows = []
    n_steps = int(round(T / DT))
    for k in range(n_steps + 1):
        t = k * DT
        env = {"v": v, "MIN": min, "MAX": max, "IFTE": lambda c, a, b: a if c else b,
               "PULSE": lambda s, w: 1.0 if s <= t < s + w else 0.0}
        pending = dict(code)
        while pending:  # evaluate auxiliaries in dependency order
            progress = False
            for n in list(pending):
                try:
                    v[n] = eval(pending[n], env)
                    del pending[n]
                    progress = True
                except KeyError:
                    pass
            if not progress:
                raise RuntimeError("circular or undefined: " + ", ".join(pending))
        if k % 4 == 0:
            rows.append((t, v["AI Reliance"], v["Perceived AI Reliability"], v["actual AI reliability"], v["Human Judgment Capacity"]))
        rates = {n: eval(fcode[n], env) for n in stocks}
        for n in stocks:
            v[n] += DT * rates[n]
        for n in eqs:
            v.pop(n, None)
    return rows


if __name__ == "__main__":
    text = equations() + "\n" + sketch()
    with open("reliability-illusion.mdl", "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    print("wrote reliability-illusion.mdl")
    worst = 0.0
    for sc, sw in (("baseline", {}), ("audit", {"audit switch": 1}), ("governor", {"governor switch": 1})):
        t2 = text
        for k, val in sw.items():
            t2 = t2.replace(f"{k}=\n\t0\n", f"{k}=\n\t{val}\n")
        a = simulate_mdl(t2)
        b = M.run(scenario=sc)
        for ra, rb in zip(a, b):
            worst = max(worst, abs(ra[1] - rb["reliance"]), abs(ra[2] - rb["perceived"]), abs(ra[3] - rb["actual"]), abs(ra[4] - rb["judgment"]))
        print(f"{sc:9s} checked against model.py")
    print(f"largest difference {worst:.2e}")
    print("PASS" if worst < 1e-6 else "FAIL")
