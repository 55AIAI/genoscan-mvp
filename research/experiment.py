"""Reproducible methodology example on generated, non-biological data."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import platform

import numpy as np
import sklearn
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, log_loss,
                             precision_score, recall_score, roc_auc_score)
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = ["signal_a", "signal_b", "signal_c", "quality", "gc_fraction"]
SEED = 42


def dataset(seed=SEED):
    """120 fictional batches x 10 observations; labels from an explicit toy rule."""
    rng = np.random.default_rng(seed)
    groups = np.repeat(np.arange(120), 10)
    signals = rng.binomial(1, [0.35, 0.25, 0.4], size=(1200, 3))
    quality = rng.uniform(0.5, 1, 1200)
    gc = np.clip(rng.normal(0.5, 0.08, 1200), 0.25, 0.75)
    x = np.column_stack([signals, quality, gc])
    batch_effect = rng.normal(0, 0.55, 120)[groups]
    logit = -1.8 + 2.3 * x[:, 0] + 1.5 * x[:, 1] - 1.2 * x[:, 2] + 0.8 * quality + batch_effect
    y = rng.binomial(1, 1 / (1 + np.exp(-logit)))
    return x, y, groups


def partitions(x, y, groups):
    remaining, test = next(GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=SEED).split(x, y, groups))
    train, validation = next(GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=SEED + 1).split(
        x[remaining], y[remaining], groups[remaining]))
    return {"train": remaining[train], "validation": remaining[validation], "test": test}


def scores(y, probability, threshold=0.5):
    predicted = probability >= threshold
    return {"n": len(y), "positive": int(sum(y)),
            "accuracy": float(accuracy_score(y, predicted)),
            "precision": float(precision_score(y, predicted, zero_division=0)),
            "recall": float(recall_score(y, predicted, zero_division=0)),
            "f1": float(f1_score(y, predicted, zero_division=0)),
            "roc_auc": float(roc_auc_score(y, probability)),
            "log_loss": float(log_loss(y, probability, labels=[0, 1])),
            "confusion": confusion_matrix(y, predicted, labels=[0, 1]).tolist()}


def experiment():
    x, y, groups = dataset()
    split = partitions(x, y, groups)
    train = split["train"]
    pipeline = make_pipeline(StandardScaler(), LogisticRegression(C=1.0, max_iter=1000, random_state=SEED))
    pipeline.fit(x[train], y[train])
    baseline = DummyClassifier(strategy="most_frequent").fit(x[train], y[train])
    scaler, classifier = pipeline.steps[0][1], pipeline.steps[1][1]
    stream = io.StringIO(newline="")
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(["sample_id", "batch_id", "split", *FEATURES, "synthetic_target"])
    for name, indices in split.items():
        for i in indices:
            writer.writerow([int(i), int(groups[i]), name, *x[i].tolist(), int(y[i])])
    data_csv = stream.getvalue()
    test = split["test"]
    report = {"schema_version": 1, "mode": "synthetic-ml-experiment", "seed": SEED,
        "description": "Generated numeric signals and a stochastic target; no genomes, patients or clinical validation.",
        "target_rule": "sigmoid(-1.8 + 2.3*a + 1.5*b - 1.2*c + 0.8*quality + batch_effect), then Bernoulli draw",
        "feature_order": FEATURES, "threshold": 0.5,
        "method": "Group-disjoint 60/20/20 split. StandardScaler fitted on train only. Fixed C=1, no tuning on test.",
        "environment": {"python": platform.python_version(), "numpy": np.__version__, "scikit-learn": sklearn.__version__},
        "dataset_sha256": hashlib.sha256(data_csv.encode()).hexdigest(),
        "splits": {name: {"n": len(idx), "groups": sorted(set(groups[idx].tolist())),
                           "sample_ids": idx.tolist()} for name, idx in split.items()},
        "metrics": {name: {"logistic": scores(y[idx], pipeline.predict_proba(x[idx])[:, 1]),
                            "baseline": scores(y[idx], baseline.predict_proba(x[idx])[:, 1])}
                    for name, idx in split.items()},
        "model": {"kind": "StandardScaler + LogisticRegression", "coefficients": classifier.coef_[0].tolist(),
                  "intercept": float(classifier.intercept_[0]), "means": scaler.mean_.tolist(), "scales": scaler.scale_.tolist()},
        "test_predictions": [{"sample_id": int(i), "batch_id": int(groups[i]), "target": int(y[i]),
                              "probability": float(p)} for i, p in zip(test, pipeline.predict_proba(x[test])[:, 1])]}
    return report, data_csv, pipeline


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("assets"))
    args = parser.parse_args()
    report, data_csv, _ = experiment()
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "experiment.json").write_text(json.dumps(report, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    (args.output / "synthetic-dataset.csv").write_bytes(data_csv.encode())
    print(json.dumps({"mode": report["mode"], "test": report["metrics"]["test"], "dataset_sha256": report["dataset_sha256"]}))


if __name__ == "__main__":
    main()
