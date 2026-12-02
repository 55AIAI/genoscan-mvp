import hashlib
import json
import unittest
from pathlib import Path

import numpy as np
from research.experiment import dataset, experiment, scores


class ExperimentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report, cls.csv, cls.pipeline = experiment()

    def test_group_and_sample_splits_are_disjoint_and_exhaustive(self):
        splits = self.report["splits"]
        self.assertEqual([s["n"] for s in splits.values()], [720, 240, 240])
        for key in ("groups", "sample_ids"):
            values = [set(s[key]) for s in splits.values()]
            self.assertFalse(values[0] & values[1] or values[0] & values[2] or values[1] & values[2])
            self.assertEqual(len(set.union(*values)), 120 if key == "groups" else 1200)

    def test_scaler_only_fits_train(self):
        x, _, _ = dataset()
        train = self.report["splits"]["train"]["sample_ids"]
        np.testing.assert_allclose(self.pipeline.steps[0][1].mean_, x[train].mean(axis=0))
        self.assertFalse(np.allclose(x[train].mean(axis=0), x.mean(axis=0)))

    def test_test_metrics_recompute_from_exported_predictions(self):
        predictions = self.report["test_predictions"]
        actual = scores(np.array([p["target"] for p in predictions]), np.array([p["probability"] for p in predictions]))
        self.assertEqual(actual, self.report["metrics"]["test"]["logistic"])
        self.assertEqual(sum(map(sum, actual["confusion"])), 240)
        self.assertGreater(actual["f1"], self.report["metrics"]["test"]["baseline"]["f1"])

    def test_dataset_hash_and_finite_export(self):
        self.assertEqual(hashlib.sha256(self.csv.encode()).hexdigest(), self.report["dataset_sha256"])
        json.dumps(self.report, allow_nan=False)
        self.assertEqual(self.report["mode"], "synthetic-ml-experiment")

    def test_generation_is_repeatable(self):
        one = dataset()
        two = dataset()
        for a, b in zip(one, two):
            np.testing.assert_array_equal(a, b)

    def test_committed_evidence_is_consistent(self):
        root = Path(__file__).resolve().parents[1] / "assets"
        evidence = json.loads((root / "experiment.json").read_text())
        self.assertEqual(hashlib.sha256((root / "synthetic-dataset.csv").read_bytes()).hexdigest(), evidence["dataset_sha256"])
        self.assertEqual(evidence["splits"], self.report["splits"])
        self.assertAlmostEqual(evidence["metrics"]["test"]["logistic"]["f1"], self.report["metrics"]["test"]["logistic"]["f1"])


if __name__ == "__main__":
    unittest.main()
