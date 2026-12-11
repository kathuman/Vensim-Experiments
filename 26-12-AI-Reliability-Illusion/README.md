# The AI reliability illusion: a model you can run

An interactive system dynamics model of a supply chain that learns to trust AI. It shows how a system can look more reliable while it becomes less reliable, and tests a policy, the detection governor, that damps the cycle.

**Live model:** [https://kathuman.github.io/Vensim-Experiments/26-12-AI-Reliability-Illusion/](https://kathuman.github.io/Vensim-Experiments/26-12-AI-Reliability-Illusion/)

![Model preview](images/preview.png)

## What is in this repository

| Path | What it is |
| --- | --- |
| `index.html` | The interactive model. One self-contained page, no build step and no dependencies apart from Google Fonts. |
| `model/model.py` | The same model in Python, for reproduction and further analysis. Standard library only. |
| `images/` | The stock and flow diagram and preview images, ready for articles and social cards. |
| `diagrams/causal-loop.html` | The causal loop diagram: 14 variables, 19 loops computed from the link table, with link and loop tables. |
| `diagrams/stock-and-flow.html` | The stock and flow model sheet: diagram, 20-year run, governor test, full equations and parameters. |
| `diagrams/control-hierarchy.html` | The supply chain as a six-level control hierarchy, showing where AI now operates. |

## The model in brief

Five stocks:

- **AI reliance:** the share of decisions the AI makes without a person changing them.
- **Perceived AI reliability:** how reliable people believe the system is.
- **Human judgment capacity:** how well people could still make these decisions themselves.
- **Latent model errors:** AI mistakes that nobody has found yet.
- **Model homogeneity:** how similar firms' AI systems are across the industry.

Detected errors are the flow that drains latent errors. Scrutiny, diversity and opacity set the detection fraction, and all three weaken as reliance grows. So hidden errors accumulate while detected errors stay flat.

Three scenarios:

- **Baseline:** autonomy follows trust.
- **Audit only:** a fixed random audit of AI decisions finds and fixes hidden errors, but autonomy still follows trust.
- **Governor:** the audit's estimate of hidden errors sets a ceiling on autonomy, and each model update triggers a probation period.

## Running the Python version

```bash
cd model
python model.py --scenario all
```

This writes `baseline.csv`, `audit.csv` and `governor.csv` and prints a summary:

```
baseline  largest_gap=0.64  lowest_actual=0.27  peak_disruption=10.55  lowest_judgment=0.19  average_reliance=0.61
audit     largest_gap=0.37  lowest_actual=0.48  peak_disruption=5.80  lowest_judgment=0.20  average_reliance=0.61
governor  largest_gap=0.12  lowest_actual=0.72  peak_disruption=2.26  lowest_judgment=0.46  average_reliance=0.44
```

The page and the script use the same equations, parameters and integration step (Euler, dt = 1/52 year), so they give the same results.

## Hosting on GitHub Pages

This folder is served by GitHub Pages from the `Vensim-Experiments` repository (**Settings → Pages → Deploy from a branch → `main`, `/ (root)`**). The model is live at https://kathuman.github.io/Vensim-Experiments/26-12-AI-Reliability-Illusion/.

To open the page on a given scenario, add `?scenario=governor` or `?scenario=audit` to the link.

## Caveats

The parameters are plausible, not calibrated. Read the results as structural hypotheses, not forecasts. Before you use the model for decisions, calibrate it against data and run sensitivity analysis on every parameter. Known simplifications:

- There is no outflow of latent errors realised as failures during a shock.
- There is no self-contamination loop, where an AI retrains on outcomes its own decisions shaped.

## Licence

MIT. See `LICENSE`.

Model by Daniel Sepulveda Estay, Estay Dynamics.
