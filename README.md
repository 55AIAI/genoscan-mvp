# GenoScan — research workspace

[![GenoScan checks](https://github.com/55AIAI/genoscan-mvp/actions/workflows/checks.yml/badge.svg)](https://github.com/55AIAI/genoscan-mvp/actions/workflows/checks.yml)

**[Open the demo](https://55aiai.github.io/genoscan-mvp/)** ·
[Portfolio walkthrough](docs/portfolio.md) · [Experiment card](docs/experiment.md)

A bilingual Russian/Kazakh portfolio project combining three explicitly separate tools:

- **Fictional AMR cases:** independent markers and AST state, transparent comparison
  rules, current JSON/HTML reports and a print layout.
- **Local FASTA statistics:** actual parsing, nucleotide counts, length, GC and ambiguous
  base fraction. Computation happens in the browser.
- **Reproducible ML experiment:** real Python/scikit-learn training on generated numeric
  data, group-disjoint train/validation/test partitions, baseline, exported predictions,
  and an interactive threshold/confusion-matrix viewer.

![GenoScan research workspace](docs/images/workspace.png)

**Educational only.** AMR cases are fictional fixtures. The numeric ML benchmark is
entirely synthetic and is not an AMR predictor. No genomes, patients or clinical
outcomes were used for training. Do not use the demo for diagnosis, antibiotic
selection or clinical decisions. FASTA statistics do not detect resistance genes.

## Try it in one minute

1. Compare GS-125 and GS-126: their organisms, markers and AST values differ.
2. Change one AST category and download JSON/HTML. The report reflects that case and
   its edited values. Other cases retain their own state. GS-127 gates its report
   until its stored example is explicitly opened.
3. In the FASTA lab, load the teaching sample or a small local file, then calculate
   statistics. Edit the input to see the previous result invalidated.
4. Open the ML experiment: compare Logistic Regression with the majority baseline,
   explore a threshold, and download the source dataset and experiment report.
5. Switch RU/KK or open on a phone. No account is required.

## Local preview

Python 3.11–3.13. The browser viewer has no npm/runtime dependencies.

```bash
git clone https://github.com/55AIAI/genoscan-mvp.git
cd genoscan-mvp
python scripts/serve.py
# Open http://127.0.0.1:5084/
```

Serve over HTTP rather than opening index.html as a file: the viewer fetches its
public experiment JSON. FASTA content and case edits remain in the current tab's
memory and are cleared on reload. There are no analytics, upload endpoints or model
API calls. Downloads are generated locally or are static public evidence files.

## Reproduce the ML experiment

```bash
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python research/experiment.py --output output/experiment
python -m unittest discover -s tests -v
node --test tests/domain.test.mjs
```

The generator creates 1,200 observations in 120 fictional batches using seed 42.
GroupShuffleSplit holds batches apart: 720 train, 240 validation, 240 test. A Pipeline
fits StandardScaler and LogisticRegression on train only. C=1 and threshold=0.5 are
fixed beforehand; the test partition is not used for fitting or model selection.

The committed run reports **F1 0.655 and ROC AUC 0.822** on its synthetic test set;
the majority baseline has accuracy 0.600 and F1 0.000. These values describe this toy
generator, **not real-world AMR performance**. The dataset, exact predictions,
coefficients, split IDs, hash and library versions are included in `assets/`.
See the [experiment card](docs/experiment.md) for the target rule and limitations.

To intentionally refresh the public evidence, run `python research/experiment.py`
without `--output`; this writes `assets/experiment.json` and `synthetic-dataset.csv`.
Dependency ranges support the CI Python versions; the report records the generating
environment. Tiny floating-point differences across environments are possible.

The browser threshold control recomputes a confusion matrix from saved test
predictions. It does not retrain a model. Choosing a threshold after inspecting test
labels would invalidate an independent test claim; use validation for selection.

## FASTA contract

- Requires `>header` for every nonempty sequence; accepts A/C/G/T/N, case-insensitively,
  with whitespace, multiple records and CRLF input.
- At most 1 MiB of input, 50 records, 200 characters per header and 200,000 bases.
- GC = (G+C)/(A+C+G+T), excluding N. For all-N input, GC is undefined (`null`/`—`).
- N fraction uses all bases. Empty sequences, FASTQ and other IUPAC codes are rejected.
- Editing/replacing input invalidates the old result. Export uses schema version 1
  and labels the operation `fasta-statistics`; no AMR inference is performed.

## Case comparison contract

Cases are copies of fixed fixtures; AST edits affect only the selected copy. An unset
AST (`U`) means pending. A fixture's present signal with R yields “matches in example”;
present with S or I yields “differs in example”. Absent/uncertain signals remain
indeterminate with any filled AST. Absence of a marker never implies susceptibility.
These are UI exercise rules, not genotype-to-phenotype interpretation.

Case reports use `mode: fictional-case`, retain current AST categories and include
`clinical_validation: false`. Export is unavailable before opening a pending fixture.
I is described using the [EUCAST definitions](https://www.eucast.org/bacteria/clinical-breakpoints-and-interpretation/definition-of-s-i-and-r/),
which distinguish increased exposure from a generic intermediate category.

## Validation and publishing

Six Python checks cover split isolation, training-only preprocessing, recomputed
metrics, deterministic generation and evidence hashes. Six Node checks cover case
isolation, report gating, comparison rules, FASTA boundaries, Python/browser metrics
parity and RU/KK message coverage. `scripts/browser.cjs` runs Chrome interaction tests
covering case/AST flows, actual downloads, print styling, file upload, stale results,
errors, thresholds, languages, mobile pages and back navigation.

CI runs Python 3.11/3.12/3.13 and Node 22, uploads browser screenshots, and packages
only public files. Pages deploys the successful push commit after **GenoScan checks**
passes. Roll back by reverting the problematic commit; the same checks/deploy run again.
For local browser QA, install `playwright@1.55.0`, use its `node_modules` in `NODE_PATH`
if outside the repository, and run `node scripts/browser.cjs` with Chrome installed.
`DEMO_URL` overrides the local URL; `QA_OUTPUT` selects the artifact directory.

## Structure and history

`app/` holds UI, RU/KK messages and testable domain functions; `research/experiment.py`
trains and exports the experiment; `assets/` contains public synthetic evidence;
`tests/` holds Python/Node checks; `scripts/` provides preview, browser QA and packaging.

V1 and V2 remain at `/v1/` and `/v2/` as the original entrepreneurship-course
prototypes. Their fixed scenarios and old behavior are historical, not part of the
current v3 validation. Earlier notes about 13 questionnaire responses concern V1;
they do not establish clinical, model or user validation of v3.
