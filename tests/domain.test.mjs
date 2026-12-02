import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { messages } from "../app/i18n.mjs";
import {
  createCases,
  comparison,
  caseReport,
  parseFasta,
  binaryMetrics,
  FASTA_SAMPLE,
} from "../app/domain.mjs";

test("RU and KK expose the same interface and validation messages", () => {
  assert.deepEqual(
    Object.keys(messages.ru).sort(),
    Object.keys(messages.kk).sort(),
  );
  assert.deepEqual(
    Object.keys(messages.ru.errors).sort(),
    Object.keys(messages.kk.errors).sort(),
  );
  for (const locale of Object.values(messages))
    for (const [key, value] of Object.entries(locale)) {
      assert(value, `Empty translation: ${key}`);
    }
});

test("cases preserve independent markers and AST state", () => {
  const cases = createCases();
  cases[0].ast.Meropenem = "R";
  assert.equal(cases[1].markers[0].name, "blaKPC-2");
  assert.equal(cases[0].markers[0].name, "blaCTX-M-15");
  assert.equal(cases[1].ast.Ceftriaxone, "U");
  assert.equal(createCases()[0].ast.Meropenem, "S");
  assert.equal(
    caseReport(cases[1]).ast.find((x) => x.drug === "Meropenem").comparison,
    "matches",
  );
  assert.throws(() => caseReport(cases[2]), /case-not-ready/);
});
test("uncertainty and missing markers never imply susceptibility", () => {
  assert.equal(comparison("present", "R"), "matches");
  assert.equal(comparison("present", "S"), "differs");
  assert.equal(comparison("present", "I"), "differs");
  assert.equal(comparison("present", "U"), "pending");
  for (const value of ["R", "I", "S"])
    assert.equal(comparison("absent", value), "indeterminate");
  assert.equal(comparison("uncertain", "R"), "indeterminate");
});
test("FASTA metrics combine records and exclude N from GC denominator", () => {
  const result = parseFasta(">a\r\nac gn\r\n>b\r\nGTNN");
  assert.deepEqual(result.counts, { A: 1, C: 1, G: 2, T: 1, N: 3 });
  assert.equal(result.gc_fraction, 3 / 5);
  assert.equal(result.length, 8);
  assert.equal(result.records.length, 2);
  assert.equal(parseFasta(">a\nNNNN").gc_fraction, null);
  assert(parseFasta(FASTA_SAMPLE).length > 0);
});
test("FASTA parser rejects unsupported formats and bounded-size failures", () => {
  assert.throws(
    () => parseFasta(">a\nACGT" + "\u2003".repeat(350000)),
    /file-too-large/,
  );
  for (const input of [
    "",
    "ACGT",
    ">a",
    ">a\nACGT\n>b",
    ">a\nACGTX",
    "@fastq\nACGT",
    ">a\nACGT\n+\n!!!!",
    ">a\n" + "A".repeat(200001),
  ])
    assert.throws(() => parseFasta(input));
  assert.throws(
    () => parseFasta(">a\n" + "A".repeat(1048576)),
    /file-too-large/,
  );
  assert.throws(
    () =>
      parseFasta(
        Array.from({ length: 51 }, (_, i) => `>${i}\nACGT`).join("\n"),
      ),
    /too-many-records/,
  );
});
test("exported model predictions agree with Python metrics", () => {
  const report = JSON.parse(
    fs.readFileSync(new URL("../assets/experiment.json", import.meta.url)),
  );
  const actual = binaryMetrics(report.test_predictions, 0.5),
    expected = report.metrics.test.logistic;
  assert.deepEqual(actual.confusion, expected.confusion);
  for (const key of ["accuracy", "precision", "recall", "f1"])
    assert(Math.abs(actual[key] - expected[key]) < 1e-10);
  assert.equal(binaryMetrics(report.test_predictions, 0).confusion[0][0], 0);
  assert.throws(() => binaryMetrics([], NaN), /invalid-threshold/);
});
