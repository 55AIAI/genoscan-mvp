# Synthetic experiment card

## Intended use

Demonstrate a reproducible ML workflow, group isolation, preprocessing, baseline
comparison, honest metric interpretation and browser/Python parity. This is not a
genomics model, an AMR predictor or a calibrated clinical risk score. FASTA statistics,
fictional AMR cases and the numeric benchmark are separate data paths.

## Data generation

`research/experiment.py` generates 120 batches of ten observations (1,200 rows) using
NumPy default_rng, seed 42. There are no external or private data sources. Features:

| Feature | Generation |
|---|---|
| signal_a / b / c | Independent binary draws with rates .35 / .25 / .40 |
| quality | Uniform .5–1 |
| gc_fraction | Normal .50 ± .08, clipped to .25–.75 |

Despite their suggestive names, these are generated numbers, not measurements of
sequence quality, genes or actual GC. A shared batch effect is normal with SD .55.
The target is a Bernoulli draw from the sigmoid of:

```text
-1.8 + 2.3*signal_a + 1.5*signal_b - 1.2*signal_c + 0.8*quality + batch_effect
```

The label is an arbitrary binary target, not susceptible/resistant. No real AMR
prevalence or feature/phenotype association can be inferred from this dataset.

## Protocol

GroupShuffleSplit with seed 42 sets aside 20% of batches for test; seed 43 sets aside
25% of the remaining batches for validation. Final split: 72/24/24 batches and
720/240/240 observations. Both group IDs and row IDs are exported and tested disjoint.
This is a group holdout, not a claim of cross-validation or external validation.

StandardScaler fits train only inside a scikit-learn Pipeline. LogisticRegression
uses C=1, max_iter=1000; majority-class DummyClassifier is the baseline. Model and
threshold (.5) are fixed; validation is exported but no hyperparameter search is run.
The design follows scikit-learn's
[guidance on data leakage](https://scikit-learn.org/stable/common_pitfalls.html).

## Evidence and limitations

`assets/experiment.json` contains metrics for every partition, predictions for all
240 test observations, standardized coefficients, scaler means/scales, split IDs,
dataset SHA-256 and generating environment. `synthetic-dataset.csv` contains all rows
and their partition labels. The hash covers the exact UTF-8 CSV bytes (LF newlines).

Metrics include accuracy, precision, recall, F1, ROC AUC, log loss and a confusion
matrix with actual rows and predicted columns in order [0,1]. Undefined precision
and F1 for an all-negative predictor are reported as 0 (`zero_division=0`).
No confidence interval, subgroup fairness, temporal stability, external validation
or real-scene biological accuracy is claimed. Small-sample metrics vary with the
generator seed. The interactive threshold is exploratory; choosing a threshold on
test predictions must not be reported as an unbiased independent test result.

The synthetic target has a largely linear rule, so Logistic Regression is well matched
by design. Beating a majority baseline on this rule is a workflow demonstration,
not evidence of a scientific discovery or readiness for medical deployment.
