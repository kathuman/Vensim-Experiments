# Vensim-Experiments

This repository relates to the development of models in [Vensim](https://vensim.com/free-download/) related to Public Health or the application of its principles.

## Repository contents

Each top-level folder is one modelling project. Folder names start with the year and month the project began (`YY-MM`).

| Folder | Topic | Main contents |
| --- | --- | --- |
| [`19-11-CyberResilience-SD/`](19-11-CyberResilience-SD/) | Epidemiological (SEIR-type) model of zero-day malware and cyber-resilience | Vensim models (`191008_Model1`, `191103_Model2`), the manuscript draft (`200909_Manuscript.pdf`), simulation runs (`.vdfx`), and `SEIRD-Model/`, a set of reference SIR/SEIRD teaching models by Tom Fiddaman (Ventana Systems, MIT licence) |
| [`20-12-Ventilation_vs_Infectivity/`](20-12-Ventilation_vs_Infectivity/) | Effect of indoor ventilation on airborne viral (COVID-19) infection risk | Dated iterations of the infection model (Vensim, Python, Jupyter notebook), causal loop diagrams, parameter spreadsheets and an indoor safety guideline calculator; `Model-Reproduction-Noakes/` and `Model-Reproduction-Gammatoni/` (reproductions of Noakes 2006 and Gammaitoni & Nucci models, incl. disinfection and infection-risk extensions and an article/presentation for Forskerzonen); `Presentations/`; `References/` (papers on airborne transmission and the Wells-Riley equation, plus other published models); `SD-Conference-2021/` (extended abstract, model description, slides, recordings and reviewer comments for the 2021 System Dynamics Conference) |
| [`22-07-Biodynamics/`](22-07-Biodynamics/) | Physiological model of red blood cell production | A simplified model of erythropoiesis linking EPO, CFU progenitor cells and haemoglobin (Hb), including the effect of dialysis |
| [`26-12-AI-Reliability-Illusion/`](26-12-AI-Reliability-Illusion/) | How AI adoption in supply chains can look more reliable while becoming less reliable | A six-module interactive web course (English, Spanish, Danish) with an in-browser simulator, the same model in Python and Vensim, parity tests, diagrams and images. See its own [README](26-12-AI-Reliability-Illusion/README.md) |
| [`Mechanics/`](Mechanics/) | Vensim method experiments on a simple physical system | A damped harmonic oscillator (mass-spring-damper) model, a sensitivity analysis setup (`.vsc`, `.lst`), and an experiment driving Vensim from Excel through the Vensim DLL (`vendll64.dll`) |

File types: `.mdl` are Vensim models (`.2mdl` are Vensim backup copies), `.vdf`/`.vdfx` are Vensim simulation results, `.vsc`/`.lst` are Vensim sensitivity control and save-list files, and `.xmile` is the XMILE interchange format.

## Epidemiological approach to high-level Cyber-Resilience

This model explores the use of epidemiological models to 

* represent the process of zero-day vulnerability creation, 
* the infection of suceptible informtion systems by malware exploiting these zero day vulnerabilities, and 
* the creation of patches to neutralize malware that exploit zero-day vulnerabilities.

This model is part of a Journal paper *"A system dynamics, epidemiological approach for high-level cyber-resilience to zero-day malware"* currently under review by a peer-reviewed journal.

### Available files

The following files are available:
* A *pdf* file with a draft of the journal paper.
* An *mdl* file with a System Dynamics model that can be run in [Vensim](https://vensim.com/free-download/)

## Ventilation_vs_Infectivity

This model explores the influence of ventilation on indoor viral infectivity.

This System Dynamcis model is based on a SIR Model, integrating the influence of Ventilation into the mechanics that lead to an infection. 

### Available Files

The following files are available:
* An *mdl* file with a System Dynamics model that can be run in Vensim, or 
* An *ipynb* file that can be opened as a [Jupyter Notebook](https://github.com/jupyter/notebook) or [Jupyter Lab](https://github.com/jupyterlab/jupyterlab) 
 
## AI Reliability Illusion

An interactive system dynamics model of a supply chain that learns to trust AI: how a system can look more reliable while it becomes less reliable, and how a detection governor damps the cycle.

* **Live model:** https://kathuman.github.io/Vensim-Experiments/26-12-AI-Reliability-Illusion/ (add `?scenario=governor` or `?scenario=audit` to open a given policy)
* Source, Python version, diagrams and equations: [`26-12-AI-Reliability-Illusion/`](26-12-AI-Reliability-Illusion/)

## Contributing
Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.


## License
[MIT](https://choosealicense.com/licenses/mit/)
