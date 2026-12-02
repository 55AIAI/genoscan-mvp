import {
  CASES,
  createCases,
  comparison,
  caseReport,
  parseFasta,
  FASTA_SAMPLE,
  binaryMetrics,
} from "./domain.mjs";
import { messages } from "./i18n.mjs";

const REPO = "https://github.com/55AIAI/genoscan-mvp";
const state = {
  lang: "ru",
  page: "cases",
  id: "GS-125",
  cases: createCases(),
  fastaText: "",
  fastaResult: null,
  fastaError: "",
  threshold: 0.5,
};
let experiment,
  fileRequest = 0;
const $ = (s) => document.querySelector(s),
  t = (key) => messages[state.lang][key];
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const percent = (value) =>
  value === null ? "—" : `${(100 * value).toFixed(1)}%`;
const number = (value) =>
  value.toLocaleString(state.lang === "ru" ? "ru-RU" : "kk-KZ");
const current = () => state.cases.find((c) => c.id === state.id);
const comparisonText = (value) =>
  t(value === "pending" ? "pendingCompare" : value);
const external = (url, label) =>
  `<a href="${url}" target="_blank" rel="noreferrer">${esc(label)}</a>`;
const badge = (text, type = "") =>
  `<span class="badge ${type}">${esc(text)}</span>`;
const stat = (label, value, detail = "") =>
  `<article class="stat"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(detail)}</small></article>`;
const heading = (eyebrow, title, lead) =>
  `<div class="page-heading"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${esc(lead)}</p></div>`;
function shell(body) {
  return `<aside class="sidebar"><a href="#cases" class="brand"><span class="logo" aria-hidden="true">⌬</span>Geno<span>Scan</span></a><p class="brand-note">${t("workspace")}</p><nav class="main-nav" aria-label="${t("workspace")}">${["cases", "fasta", "research", "about"].map((page, i) => `<a href="#${page}" ${state.page === page ? 'aria-current="page"' : ""}><span aria-hidden="true">${["▤", "⌁", "◫", "◉"][i]}</span>${t(page)}</a>`).join("")}</nav><div class="collection-label">${t("specimens")}</div><nav class="case-nav" aria-label="${t("cases")}">${state.cases.map((c, i) => `<a href="#cases/${c.id}" ${state.page === "cases" && c.id === state.id ? 'aria-current="page"' : ""}><span class="case-number">0${i + 1}</span><div><b>${c.id}</b><small>${c.organism}</small></div><span class="dot ${c.ready ? "ready" : ""}" title="${t(c.ready ? "ready" : "pending")}"></span></a>`).join("")}</nav><div class="sidebar-bottom"><span class="eyebrow">${t("version")}</span><p>Python · scikit-learn<br>JavaScript · GitHub Actions</p>${external(REPO, t("source") + " ↗")}</div></aside><div class="shell"><header class="topbar"><span>${t("workspace")} <span aria-hidden="true">/</span> <b>${t(state.page)}</b></span><div class="languages" role="group" aria-label="Language"><button data-lang="ru" aria-pressed="${state.lang === "ru"}">RU</button><button data-lang="kk" aria-pressed="${state.lang === "kk"}">ҚАЗ</button></div></header><div class="notice"><span aria-hidden="true">◇</span>${t("notice")}</div><main id="main" tabindex="-1">${body}<p id="status" role="status" aria-live="polite"></p><footer><span>GenoScan <b>3.0</b></span><span>${t("footer")}</span></footer></main></div>`;
}
function markerTable(item) {
  if (!item.markers.length) return `<div class="empty">${t("noMarkers")}</div>`;
  return `<table><thead><tr><th>${t("marker")}</th><th>${t("signal")}</th></tr></thead><tbody>${item.markers.map((m) => `<tr><td><code>${esc(m.name)}</code></td><td>${badge(t(m.signal), m.signal === "present" ? "purple" : "neutral")}</td></tr>`).join("")}</tbody></table>`;
}
function reportBody(item) {
  return `<div class="report-heading"><span class="eyebrow">${t("fiction")} · ${esc(item.id)}</span><h2>GenoScan · ${t("report")}</h2><p><i>${esc(item.organism)}</i> · ${t("fixture")}</p></div>${markerTable(item)}<h3>${t("astTitle")}</h3><table><thead><tr><th>${t("drug")}</th><th>AST</th><th>${t("comparison")}</th></tr></thead><tbody>${Object.entries(
    item.ast,
  )
    .map(
      ([drug, value]) =>
        `<tr><td>${drug}</td><td>${value === "U" ? "—" : value}</td><td>${comparisonText(comparison(item.signals[drug], value))}</td></tr>`,
    )
    .join(
      "",
    )}</tbody></table><p class="report-notice">${t("notice")} ${t("astNote")}</p>`;
}
function casesView() {
  const item = current();
  let body = heading(
    `CASE ${item.id} <span class="heading-dot">/</span> ${t("fiction")}`,
    `<i>${item.organism}</i>`,
    t("caseLead"),
  );
  if (!item.ready)
    return (
      body +
      `<section class="panel pending-panel"><span class="large-icon" aria-hidden="true">⌬</span><h2>${t("notReady")}</h2><p>${t("openNote")}</p><button class="primary" data-action="open-case">${t("open")}</button></section>`
    );
  const values = Object.entries(item.ast),
    unresolved = values.filter(([drug, v]) =>
      ["pending", "indeterminate"].includes(comparison(item.signals[drug], v)),
    ).length;
  body += `<div class="stats">${stat(t("markers"), item.markers.length, t("fixture"))}${stat(t("astCount"), `${values.filter(([, v]) => v !== "U").length} / ${values.length}`, t(item.sample))}${stat(t("unresolved"), unresolved, t("comparison"))}</div><div class="case-grid"><section class="panel"><div class="section-title"><span class="section-number">01</span><h2>${t("markerTitle")}</h2></div><p class="muted">${t("markerSub")}</p>${markerTable(item)}<div class="source-line"><span>${t("provenance")}</span><b>${t("fixture")}</b></div><div class="helix" aria-hidden="true"><svg viewBox="0 0 320 100"><path d="M0 20C80 120 80-20 160 80S240-20 320 80M0 80C80-20 80 120 160 20S240 120 320 20"/><path class="rungs" d="M20 38v24M60 30v40M100 35v30M140 38v24M180 38v24M220 30v40M260 35v30M300 38v24"/></svg><span>SYNTHETIC FIXTURE / NO SEQUENCING</span></div></section><section class="panel ast-panel"><div class="section-title"><span class="section-number">02</span><h2>${t("astTitle")}</h2></div><p class="muted">${t("astSub")}</p><div class="table-scroll"><table><thead><tr><th>${t("drug")}</th><th>AST</th><th>${t("comparison")}</th></tr></thead><tbody>${values
    .map(([drug, value]) => {
      const compared = comparison(item.signals[drug], value);
      return `<tr><td><b>${drug}</b><small class="cell-note">${t(item.signals[drug])}</small></td><td><select data-drug="${drug}" aria-label="AST ${drug}">${["U", "R", "I", "S"].map((v) => `<option value="${v}" ${value === v ? "selected" : ""}>${v === "U" ? "—" : v}</option>`).join("")}</select></td><td><span class="comparison ${compared}">${comparisonText(compared)}</span></td></tr>`;
    })
    .join(
      "",
    )}</tbody></table></div><p class="hint">${t("astNote")}</p><details><summary>${t("sir")}</summary><p>${t("sirText")} ${external("https://www.eucast.org/bacteria/clinical-breakpoints-and-interpretation/definition-of-s-i-and-r/", "EUCAST ↗")}</p></details></section></div><section class="panel export-panel"><div><span class="eyebrow">03 / EXPORT</span><h2>${t("report")}</h2><p class="muted">${t("reportSub")}</p></div><div class="actions"><button class="primary" data-action="case-json">${t("downloadJson")}</button><button data-action="case-html">${t("downloadHtml")}</button><button data-action="print">${t("print")}</button><button class="text-button" data-action="reset-case">${t("reset")}</button></div></section><section id="print-report" class="print-report">${reportBody(item)}</section>`;
  return body;
}
function fastaResults() {
  const result = state.fastaResult;
  if (!result) return `<div class="empty">${t("fastaEmpty")}</div>`;
  return `<div class="stats compact">${stat(t("sequences"), result.records.length)}${stat(t("bases"), number(result.length))}${stat(t("gc"), percent(result.gc_fraction))}${stat(t("ambiguous"), percent(result.n_fraction))}</div><section class="panel"><h2>${t("composition")}</h2><div class="base-bars">${Object.entries(
    result.counts,
  )
    .map(
      ([base, n]) =>
        `<div class="base-row"><code>${base}</code><div class="bar"><span style="width:${(100 * n) / result.length}%" class="base-${base}"></span></div><b>${number(n)}</b></div>`,
    )
    .join(
      "",
    )}</div><div class="table-scroll"><table><thead><tr><th>${t("sequence")}</th><th>${t("length")}</th></tr></thead><tbody>${result.records.map((r) => `<tr><td>${esc(r.id)}</td><td>${number(r.length)}</td></tr>`).join("")}</tbody></table></div><button data-action="fasta-json">${t("downloadJson")}</button></section>`;
}
function fastaView() {
  return (
    heading(
      "SEQUENCE LAB / LOCAL COMPUTATION",
      t("fastaTitle"),
      t("fastaLead"),
    ) +
    `<section class="panel"><label class="field-label" for="fasta-input">${t("fastaInput")}</label><textarea id="fasta-input" spellcheck="false" maxlength="1048576" aria-describedby="fasta-hint fasta-error" placeholder=">sample-01&#10;ACGTNNGC">${esc(state.fastaText)}</textarea><p id="fasta-hint" class="hint">${t("fastaHint")}</p><div class="actions"><button class="primary" data-action="analyze">${t("analyze")}</button><button data-action="sample">${t("sample")}</button><label class="file-button" for="fasta-file">${t("file")}</label><input id="fasta-file" class="sr-only" type="file" accept=".fasta,.fa,.fna,.txt"><button class="text-button" data-action="clear">${t("clear")}</button></div><p id="fasta-error" class="error" role="alert">${state.fastaError ? esc(t("errors")[state.fastaError] || state.fastaError) : ""}</p></section><div id="fasta-results">${fastaResults()}</div><p class="note">${t("fastaNote")}</p>`
  );
}
function thresholdResults() {
  const metrics = binaryMetrics(experiment.test_predictions, state.threshold),
    [[tn, fp], [fn, tp]] = metrics.confusion;
  return `<div class="threshold-metrics"><div><small>Precision</small><strong>${percent(metrics.precision)}</strong></div><div><small>Recall</small><strong>${percent(metrics.recall)}</strong></div><div><small>F1</small><strong>${metrics.f1.toFixed(3)}</strong></div></div><h3>${t("confusion")}</h3><div class="matrix" aria-label="${t("confusion")}"><div class="matrix-corner">${t("actual")} ↓<br>${t("predicted")} →</div><span>0</span><span>1</span><span>0</span><b class="correct" data-cell="tn">${tn}<small>TN</small></b><b data-cell="fp">${fp}<small>FP</small></b><span>1</span><b data-cell="fn">${fn}<small>FN</small></b><b class="correct" data-cell="tp">${tp}<small>TP</small></b></div>`;
}
function researchView() {
  const metrics = experiment.metrics.test;
  return (
    heading(
      "REPRODUCIBLE ML / SEED 42",
      t("researchTitle"),
      t("researchLead"),
    ) +
    `<div class="research-callout">${badge(t("syntheticOnly"), "purple")}<p>${t("researchLimit")}</p></div><section class="panel"><h2>${t("methodTitle")}</h2><p>${t("method")}</p><div class="split-chart" aria-label="Train 60%, validation 20%, test 20%"><span style="flex:3">60%</span><span>20%</span><span>20%</span></div><div class="split-labels">${Object.entries(
      experiment.splits,
    )
      .map(
        ([name, split]) =>
          `<div><b>${t(name)}</b><span>${split.n} ${t("observations")} · ${split.groups.length} ${t("groups")}</span></div>`,
      )
      .join(
        "",
      )}</div></section><section class="panel"><h2>${t("metricsTitle")}</h2><div class="table-scroll"><table><thead><tr><th>${t("model")}</th>${["Accuracy", "Precision", "Recall", "F1", "ROC AUC"].map((k) => `<th>${k}</th>`).join("")}</tr></thead><tbody>${["logistic", "baseline"].map((name) => `<tr><td><b>${t(name)}</b></td>${["accuracy", "precision", "recall", "f1", "roc_auc"].map((k) => `<td>${metrics[name][k].toFixed(3)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section><div class="research-grid"><section class="panel"><h2>${t("thresholdTitle")}</h2><label class="range-label" for="threshold">${t("threshold")} <output id="threshold-value">${state.threshold.toFixed(2)}</output></label><input id="threshold" type="range" min="0" max="1" step=".01" value="${state.threshold}"><p class="hint">${t("thresholdNote")}</p><div id="threshold-results">${thresholdResults()}</div></section><section class="panel"><h2>${t("coefficients")}</h2><p class="hint">${t("coefficientsNote")}</p><div class="coefficient-list">${experiment.feature_order
      .map((name, i) => {
        const v = experiment.model.coefficients[i];
        return `<div><code>${name}</code><div class="coefficient-bar"><span class="${v < 0 ? "negative" : ""}" style="width:${(Math.abs(v) / Math.max(...experiment.model.coefficients.map(Math.abs))) * 100}%"></span></div><b>${v.toFixed(3)}</b></div>`;
      })
      .join(
        "",
      )}</div><h3>${t("reproducibility")}</h3><dl><dt>${t("seed")}</dt><dd>42</dd><dt>${t("runtime")}</dt><dd>Python ${experiment.environment.python} · sklearn ${experiment.environment["scikit-learn"]}</dd><dt>${t("datasetHash")}</dt><dd class="hash">${experiment.dataset_sha256}</dd></dl></section></div><section class="panel actions download-links"><a class="button primary" href="./assets/experiment.json" download>${t("experimentJson")}</a><a class="button" href="./assets/synthetic-dataset.csv" download>${t("datasetCsv")}</a>${external(REPO + "/blob/main/research/experiment.py", t("experimentCode"))}</section>`
  );
}
function aboutView() {
  return (
    heading("GENOSCAN / ENGINEERING NOTES", t("aboutTitle"), t("aboutLead")) +
    `<div class="research-grid">${["implemented", "limits"]
      .map(
        (k) =>
          `<section class="panel"><h2>${t(k)}</h2><ul class="feature-list">${t(
            k + "Items",
          )
            .map((s) => `<li>${s}</li>`)
            .join("")}</ul></section>`,
      )
      .join(
        "",
      )}</div><section class="panel"><h2>${t("history")}</h2><p>${t("historyText")}</p><div class="actions"><a class="button" href="./v1/">V1 · archive ↗</a><a class="button" href="./v2/">V2 · archive ↗</a></div></section><section class="panel"><h2>${t("references")}</h2><div class="reference-links">${external("https://www.eucast.org/bacteria/clinical-breakpoints-and-interpretation/definition-of-s-i-and-r/", t("eucast"))}${external("https://scikit-learn.org/stable/common_pitfalls.html", t("sklearn"))}${external(REPO + "#readme", t("docs"))}${external(REPO + "/blob/main/docs/portfolio.md", t("portfolio"))}</div></section>`
  );
}
function render() {
  document.documentElement.lang = state.lang;
  document.title = `GenoScan · ${t(state.page)}`;
  $("#app").innerHTML = shell(
    {
      cases: casesView,
      fasta: fastaView,
      research: researchView,
      about: aboutView,
    }[state.page](),
  );
}
function announce(key) {
  $("#status").textContent = t(key);
}
function route() {
  if (!experiment) return;
  if (location.hash === "#main") {
    if (!$("#main")) render();
    return;
  }
  const [page, id] = location.hash.slice(1).split("/");
  state.page = ["cases", "fasta", "research", "about"].includes(page)
    ? page
    : "cases";
  if (state.cases.some((c) => c.id === id)) state.id = id;
  render();
  window.scrollTo(0, 0);
}
function download(data, name, type) {
  const blob = new Blob([data], { type }),
    url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce("downloaded");
}
function clearFastaResult() {
  state.fastaResult = null;
  state.fastaError = "";
  if ($("#fasta-results")) $("#fasta-results").innerHTML = fastaResults();
  if ($("#fasta-error")) $("#fasta-error").textContent = "";
}
document.addEventListener("click", (event) => {
  const lang = event.target.closest("[data-lang]");
  if (lang) {
    state.lang = lang.dataset.lang;
    render();
    return;
  }
  const action = event.target.closest("[data-action]")?.dataset.action,
    item = current();
  if (action === "open-case") {
    item.ready = true;
    render();
    announce("updated");
  }
  if (action === "reset-case") {
    state.cases[state.cases.indexOf(item)] = structuredClone(
      CASES.find((c) => c.id === state.id),
    );
    render();
    announce("resetDone");
  }
  if (action === "case-json")
    download(
      JSON.stringify(caseReport(item), null, 2),
      `GenoScan_${item.id}_DEMO.json`,
      "application/json",
    );
  if (action === "case-html")
    download(
      `<!doctype html><html lang="${state.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GenoScan ${item.id} · DEMO</title><style>body{font:15px system-ui;line-height:1.7;color:#252333;max-width:900px;margin:auto;padding:32px}table{width:100%;border-collapse:collapse}th,td{padding:12px;border-bottom:1px solid #ddd;text-align:left}.report-notice{background:#fff5dd;padding:18px}code{font-size:14px}</style></head><body>${reportBody(item)}</body></html>`,
      `GenoScan_${item.id}_DEMO.html`,
      "text/html;charset=utf-8",
    );
  if (action === "print") window.print();
  if (action === "sample") {
    fileRequest++;
    state.fastaText = FASTA_SAMPLE;
    clearFastaResult();
    render();
  }
  if (action === "clear") {
    fileRequest++;
    state.fastaText = "";
    clearFastaResult();
    render();
    announce("fastaReset");
  }
  if (action === "analyze") {
    clearFastaResult();
    try {
      state.fastaResult = parseFasta(state.fastaText);
    } catch (error) {
      state.fastaError = error.message;
    }
    render();
    if (state.fastaResult) announce("fastaComputed");
    else $("#fasta-input").focus();
  }
  if (action === "fasta-json" && state.fastaResult)
    download(
      JSON.stringify(state.fastaResult, null, 2),
      "GenoScan_FASTA_statistics.json",
      "application/json",
    );
});
document.addEventListener("input", (event) => {
  if (event.target.id === "fasta-input") {
    fileRequest++;
    state.fastaText = event.target.value;
    clearFastaResult();
  }
  if (event.target.id === "threshold") {
    state.threshold = Number(event.target.value);
    $("#threshold-value").textContent = state.threshold.toFixed(2);
    $("#threshold-results").innerHTML = thresholdResults();
  }
});
document.addEventListener("change", async (event) => {
  const drug = event.target.dataset.drug;
  if (
    drug &&
    Object.hasOwn(current().ast, drug) &&
    ["U", "R", "I", "S"].includes(event.target.value)
  ) {
    current().ast[drug] = event.target.value;
    render();
    $(`[data-drug="${drug}"]`).focus();
    announce("updated");
  }
  if (event.target.id === "fasta-file") {
    const file = event.target.files[0],
      request = ++fileRequest;
    if (!file) return;
    clearFastaResult();
    try {
      if (file.size > 1048576) throw Error("file-too-large");
      const text = await file.text();
      if (request !== fileRequest) return;
      state.fastaText = text;
    } catch (error) {
      if (request !== fileRequest) return;
      state.fastaError =
        error.message === "file-too-large" ? error.message : "file-read";
    }
    render();
  }
});
window.addEventListener("hashchange", route);
async function start() {
  const response = await fetch("./assets/experiment.json");
  if (!response.ok) throw Error("Experiment load failed");
  experiment = await response.json();
  route();
}
start().catch(() => {
  $("#app").innerHTML =
    `<main class="loading"><h1>GenoScan</h1><p role="alert">${t("error")}</p>${external(REPO, t("source"))}</main>`;
});
