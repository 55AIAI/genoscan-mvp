export const CASES = [
  {
    id: "GS-125",
    organism: "Escherichia coli",
    sample: "blood",
    ready: true,
    markers: [
      { name: "blaCTX-M-15", signal: "present" },
      { name: "qnrS1", signal: "uncertain" },
    ],
    ast: { Ceftriaxone: "R", Ciprofloxacin: "I", Meropenem: "S" },
    signals: {
      Ceftriaxone: "present",
      Ciprofloxacin: "uncertain",
      Meropenem: "absent",
    },
  },
  {
    id: "GS-126",
    organism: "Klebsiella pneumoniae",
    sample: "urine",
    ready: true,
    markers: [{ name: "blaKPC-2", signal: "present" }],
    ast: { Ceftriaxone: "U", Ciprofloxacin: "U", Meropenem: "R" },
    signals: {
      Ceftriaxone: "uncertain",
      Ciprofloxacin: "absent",
      Meropenem: "present",
    },
  },
  {
    id: "GS-127",
    organism: "Pseudomonas aeruginosa",
    sample: "sputum",
    ready: false,
    markers: [],
    ast: { Ceftriaxone: "U", Ciprofloxacin: "U", Meropenem: "U" },
    signals: {
      Ceftriaxone: "absent",
      Ciprofloxacin: "absent",
      Meropenem: "absent",
    },
  },
];

export function createCases() {
  return structuredClone(CASES);
}
export function comparison(signal, ast) {
  if (ast === "U") return "pending";
  if (signal !== "present") return "indeterminate";
  return ast === "R" ? "matches" : "differs";
}
export function caseReport(item) {
  if (!item.ready) throw Error("case-not-ready");
  return {
    schema_version: 1,
    mode: "fictional-case",
    case_id: item.id,
    organism: item.organism,
    source: "GenoScan synthetic fixtures v3",
    clinical_validation: false,
    notice:
      "Educational fixture. No sequencing or clinical prediction was performed.",
    markers: structuredClone(item.markers),
    ast: Object.entries(item.ast).map(([drug, category]) => ({
      drug,
      category,
      fixture_signal: item.signals[drug],
      comparison: comparison(item.signals[drug], category),
    })),
  };
}

export const FASTA_SAMPLE =
  ">synthetic-fragment-01\nACGTACGTGGCCNNATGCGTACGTTAGCCGATCGATCGATCGTACGTAGCTAGCTAG\n>synthetic-fragment-02\nGGCCATATATATNNNNACGTCGCGTTAAATGCCCGGGTTTAAACCCGGG\n";
export function parseFasta(text) {
  if (
    typeof text !== "string" ||
    text.length > 1048576 ||
    new TextEncoder().encode(text).byteLength > 1048576
  )
    throw Error("file-too-large");
  const records = [];
  let current;
  for (const raw of text.trim().split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith(">")) {
      if (current && !current.sequence) throw Error("empty-record");
      const id = line.slice(1).trim();
      if (!id || id.length > 200) throw Error("invalid-header");
      if (records.length >= 50) throw Error("too-many-records");
      current = { id, sequence: "" };
      records.push(current);
    } else {
      if (!current) throw Error("missing-header");
      const bases = line.replace(/\s/g, "").toUpperCase();
      if (!/^[ACGTN]+$/.test(bases)) throw Error("invalid-base");
      current.sequence += bases;
    }
  }
  if (!records.length) throw Error("empty-input");
  if (!current.sequence) throw Error("empty-record");
  const sequence = records.map((r) => r.sequence).join("");
  if (sequence.length > 200000) throw Error("too-many-bases");
  const counts = { A: 0, C: 0, G: 0, T: 0, N: 0 };
  for (const base of sequence) counts[base]++;
  const called = sequence.length - counts.N;
  return {
    schema_version: 1,
    mode: "fasta-statistics",
    records: records.map((r) => ({ id: r.id, length: r.sequence.length })),
    length: sequence.length,
    counts,
    gc_fraction: called ? (counts.G + counts.C) / called : null,
    n_fraction: counts.N / sequence.length,
    note: "GC excludes N. Descriptive statistics only; no AMR detection, alignment or clinical prediction.",
  };
}

export function binaryMetrics(predictions, threshold = 0.5) {
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1)
    throw Error("invalid-threshold");
  let tn = 0,
    fp = 0,
    fn = 0,
    tp = 0;
  for (const p of predictions) {
    if (
      ![0, 1].includes(p.target) ||
      !Number.isFinite(p.probability) ||
      p.probability < 0 ||
      p.probability > 1
    )
      throw Error("invalid-prediction");
    if (p.target === 1) {
      p.probability >= threshold ? tp++ : fn++;
    } else {
      p.probability >= threshold ? fp++ : tn++;
    }
  }
  const divide = (a, b) => (b ? a / b : 0);
  return {
    n: tn + fp + fn + tp,
    confusion: [
      [tn, fp],
      [fn, tp],
    ],
    accuracy: divide(tn + tp, tn + fp + fn + tp),
    precision: divide(tp, tp + fp),
    recall: divide(tp, tp + fn),
    f1: divide(2 * tp, 2 * tp + fp + fn),
  };
}
