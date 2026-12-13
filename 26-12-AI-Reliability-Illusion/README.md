# The AI reliability illusion: a short course with a model you can run

An interactive course on how a supply chain that hands decisions to AI can look more reliable while it becomes less reliable, and what to do about it. It is built on a system dynamics model that runs in the browser, in Python and in Vensim.

**Live course:** [https://kathuman.github.io/Vensim-Experiments/26-12-AI-Reliability-Illusion/](https://kathuman.github.io/Vensim-Experiments/26-12-AI-Reliability-Illusion/)

Available in English, Spanish (`es/`) and Danish (`da/`). Every page has three depth levels, chosen with the switch at the top: **General** (ideas and simulations, no equations), **Manager** (warning signs, questions to ask, policy trade-offs) and **Practitioner** (equations, loop analysis, sensitivity, calibration).

![Model preview](images/preview.png)

## The course

| Page | Content |
| --- | --- |
| `index.html` | Home: the idea in one minute, learning objectives, module map |
| `m1-illusion.html` | 1 · The illusion: predict, then reveal what the dashboard hides |
| `m2-stocks-flows.html` | 2 · Stocks and flows: a live stock and flow diagram that plays over 32 years |
| `m3-loops.html` | 3 · Feedback loops: clickable loop map and loop knockout experiment |
| `m4-shock.html` | 4 · The shock: window of vulnerability, movable shock timing |
| `m5-policies.html` | 5 · Policies: practice floor, homogeneity cap, audit and governor, with comparison table and trade-off chart |
| `m6-assumptions.html` | 6 · Assumptions: register A1 to A22, tornado sensitivity and a 300-run Monte Carlo |
| `lab.html` | The full simulator: every parameter, three scenarios, CSV download, shareable links |
| `teach.html` | Teaching kit: session plans, discussion questions, quiz, exercises, glossary, references |

The old link format `index.html?scenario=governor` redirects to the lab. Links to the lab can carry any state, for example `lab.html?scenario=governor&p=tE:2`.

## What is in this folder

| Path | What it is |
| --- | --- |
| `assets/model.js` | The model, single source for every page |
| `assets/ui.js`, `assets/style.css` | Shared charts, controls, live stock and flow diagram, page chrome |
| `assets/i18n.js` | Interface strings and parameter labels in English, Spanish and Danish |
| `assets/pages/*.js` | One script per page; page text lives in the HTML, so the scripts serve all languages |
| `es/`, `da/` | Spanish and Danish pages, same file names |
| `model/model.py` | The same model in Python, standard library only |
| `model/reliability-illusion.mdl` | The same model for Vensim (PLE and later) |
| `model/build_mdl.py` | Generates the `.mdl` file and checks its equations against `model.py` |
| `model/test_parity.mjs` | Checks `assets/model.js` against `model.py` |
| `diagrams/*.html` | Technical sheets from model version 1 (causal loop diagram, stock and flow sheet, control hierarchy) |
| `images/` | Diagram and preview images |

There is no build step. The pages need only a static server and Google Fonts.

## The model in brief (version 2)

Five stocks:

- **AI reliance:** the share of decisions the AI makes without a person changing them.
- **Perceived AI reliability:** how reliable people believe the AI is.
- **Human judgment:** how well people could still make these decisions themselves.
- **Latent model errors:** AI mistakes nobody has found yet.
- **Model homogeneity:** how similar firms' AI systems are across the industry.

Trust moves towards *visible* reliability, which falls only with errors that are found. Scrutiny, diversity and opacity set the share of errors found, and all three weaken as reliance grows, so hidden errors build up while found errors stay flat. Shocks are amplified by correlation and hidden errors, and bring hidden errors into the open. Five reinforcing loops (complacency, deskilling, homogenisation, opacity, fix spiral) and four balancing loops are named in module 3. Every assumption is listed in module 6.

Policies: a manual practice floor, a homogeneity cap, a random audit (a sensor) and the governor, which uses the audit's estimate of hidden errors to cap autonomy (a sensor plus an actuator).

### Changes from version 1

- Trust is earned from visible performance instead of growing at a constant rate (A3).
- Shocks surface hidden errors (A16), closing a known limitation.
- An optional self-contamination loop (A18, off by default), closing the other.
- Adjustable shock timing and size; two new policy levers (practice floor, homogeneity cap).
- Disruption is reported as amplification relative to a clean, diverse system, so the number has a meaning.

## Running the Python version

```bash
cd model
python model.py --scenario all
python model.py --scenario governor --set tE=2 --set Ltol=8
```

This writes one CSV per scenario and prints a summary:

```
baseline  largest_gap=0.66  lowest_actual=0.22  worst_amplification=13.87  lowest_judgment=0.15  average_reliance=0.68
audit     largest_gap=0.30  lowest_actual=0.49  worst_amplification=5.51  lowest_judgment=0.20  average_reliance=0.67
governor  largest_gap=0.15  lowest_actual=0.72  worst_amplification=2.27  lowest_judgment=0.46  average_reliance=0.46
```

## Checking that the three versions agree

```bash
cd model
python build_mdl.py                                 # rebuilds the .mdl and compares it with model.py
python model.py --scenario all && node test_parity.mjs   # compares assets/model.js with model.py
```

All versions use Euler integration with dt = 1/52 year. Browser and Python agree to within 1e-5; the `.mdl` equations reproduce Python exactly when simulated. The `.mdl` diagram layout has not yet been checked inside Vensim itself.

## Hosting on GitHub Pages

This folder is served by GitHub Pages from the `Vensim-Experiments` repository (**Settings → Pages → Deploy from a branch → `main`, `/ (root)`**). To test locally, run `python -m http.server` in this folder and open http://127.0.0.1:8000/.

## Caveats

The parameters are plausible, not calibrated. Read the results as structural hypotheses, not forecasts. Sensitivity analysis (module 6) shows the illusion survives ±25% random changes to all parameters, but its size depends most on how fast opacity grows, how many visible errors shake trust, the delegation rate and baseline detection. Costs are not modelled (A20), so audits look free. Module 6 gives a calibration plan.

## Licence

MIT. See `LICENSE`.

Model by Daniel Sepulveda Estay, Estay Dynamics.
