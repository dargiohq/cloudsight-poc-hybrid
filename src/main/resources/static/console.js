const API_BASE = window.location.protocol === "file:" ? "https://poc.cloudsight.dargio.in" : "";
const DEMO_VISIBLE_PROVIDERS = ["AWS", "GCP", "AZURE"];
const VIEW_IDS = [
  "overview",
  "live-test",
  "captured-rows",
  "raw-json",
  "audit-trail",
  "providers",
  "api-explorer",
  "docs",
  "environment",
  "help"
];

const EXPLORER_ENDPOINTS = [
  {
    id: "overview",
    label: "GET /demo/overview",
    method: "GET",
    url: "/demo/overview",
    description: "Returns the live demo snapshot, collector setup, and CloudSight workspace summary."
  },
  {
    id: "captured-rows",
    label: "GET /demo/captured-rows",
    method: "GET",
    url: "/demo/captured-rows",
    description: "Returns the latest CloudSight usage rows available to the playground."
  },
  {
    id: "scenarios",
    label: "GET /demo/scenarios",
    method: "GET",
    url: "/demo/scenarios",
    description: "Lists all modeled scenarios and live proofs."
  },
  {
    id: "live-setup",
    label: "GET /demo/live/setup",
    method: "GET",
    url: "/demo/live/setup",
    description: "Shows live credential readiness for each provider."
  },
  {
    id: "catalogs",
    label: "GET /demo/catalogs",
    method: "GET",
    url: "/demo/catalogs",
    description: "Shows modeled service-family coverage across the providers."
  },
  {
    id: "audit",
    label: "GET /demo/audit",
    method: "GET",
    url: "/demo/audit",
    description: "Returns the recent end-to-end audit events recorded by the demo."
  },
  {
    id: "contract",
    label: "GET /demo/contract",
    method: "GET",
    url: "/demo/contract",
    description: "Shows the collector-first contract, guardrails, and workflow."
  }
];

const heroStats = document.getElementById("heroStats");
const providerTabs = document.getElementById("providerTabs");
const selectedProviderTitle = document.getElementById("selectedProviderTitle");
const selectedProviderStatus = document.getElementById("selectedProviderStatus");
const selectedProviderSummary = document.getElementById("selectedProviderSummary");
const selectedProviderMeta = document.getElementById("selectedProviderMeta");
const scenarioList = document.getElementById("scenarioList");
const selectedScenarioTitle = document.getElementById("selectedScenarioTitle");
const selectedScenarioSummary = document.getElementById("selectedScenarioSummary");
const selectedScenarioBadges = document.getElementById("selectedScenarioBadges");
const flowSteps = document.getElementById("flowSteps");
const runSelectedScenario = document.getElementById("runSelectedScenario");
const runRealtime = document.getElementById("runRealtime");
const runStatusBanner = document.getElementById("runStatusBanner");
const resultSummary = document.getElementById("resultSummary");
const resultNarrative = document.getElementById("resultNarrative");
const latestRowState = document.getElementById("latestRowState");
const latestRowDetail = document.getElementById("latestRowDetail");
const liveAuditTimeline = document.getElementById("liveAuditTimeline");
const capturedProviderFilter = document.getElementById("capturedProviderFilter");
const capturedServiceFilter = document.getElementById("capturedServiceFilter");
const capturedSearchInput = document.getElementById("capturedSearchInput");
const refreshCapturedRows = document.getElementById("refreshCapturedRows");
const capturedRowsMeta = document.getElementById("capturedRowsMeta");
const capturedRowsTableBody = document.getElementById("capturedRowsTableBody");
const resultPanel = document.getElementById("resultPanel");
const auditMatchSummary = document.getElementById("auditMatchSummary");
const auditPanel = document.getElementById("auditPanel");
const refreshAudit = document.getElementById("refreshAudit");
const providersCollectorCards = document.getElementById("providersCollectorCards");
const providersCoverageMatrix = document.getElementById("providersCoverageMatrix");
const explorerMethod = document.getElementById("explorerMethod");
const explorerEndpointSelect = document.getElementById("explorerEndpointSelect");
const explorerRequestHelp = document.getElementById("explorerRequestHelp");
const explorerResponsePanel = document.getElementById("explorerResponsePanel");
const runApiExplorer = document.getElementById("runApiExplorer");
const docsWorkflow = document.getElementById("docsWorkflow");
const docsProviders = document.getElementById("docsProviders");
const environmentOverview = document.getElementById("environmentOverview");
const environmentSetupCards = document.getElementById("environmentSetupCards");
const overviewPopularTests = document.getElementById("overviewPopularTests");
const overviewRowsPreview = document.getElementById("overviewRowsPreview");
const overviewAuditPreview = document.getElementById("overviewAuditPreview");
const sidebarEnvironmentName = document.getElementById("sidebarEnvironmentName");
const sidebarRegion = document.getElementById("sidebarRegion");
const regionSelect = document.getElementById("regionSelect");

const state = {
  contract: null,
  overview: null,
  scenarios: [],
  liveSetup: [],
  catalogs: [],
  models: [],
  selectedProvider: null,
  selectedScenarioId: null,
  loadingScenarioId: null,
  runningAll: false,
  lastRun: null,
  audit: [],
  capturedRows: [],
  capturedRowsSource: "UNAVAILABLE",
  capturedRowsMessage: "",
  activeView: initialView(),
  explorerEndpointId: "overview",
  explorerResponse: null
};

runRealtime.addEventListener("click", () => runDemoSet());
runSelectedScenario.addEventListener("click", () => runSelectedScenarioFlow());
document.getElementById("refreshOverview").addEventListener("click", () => loadAll());
refreshCapturedRows.addEventListener("click", () => loadCapturedRows());
refreshAudit.addEventListener("click", () => loadAudit());
runApiExplorer.addEventListener("click", () => runExplorer());
explorerEndpointSelect.addEventListener("change", (event) => {
  state.explorerEndpointId = event.target.value;
  renderExplorer();
});
capturedProviderFilter.addEventListener("change", renderCapturedRowsPage);
capturedServiceFilter.addEventListener("change", renderCapturedRowsPage);
capturedSearchInput.addEventListener("input", renderCapturedRowsPage);

window.addEventListener("hashchange", () => {
  state.activeView = initialView();
  syncViewState();
});

document.addEventListener("click", (event) => {
  const viewTrigger = event.target.closest("[data-view-target], [data-view-link]");
  if (viewTrigger) {
    const nextView = viewTrigger.dataset.viewTarget || viewTrigger.dataset.viewLink;
    if (nextView) {
      activateView(nextView);
    }
  }

  const providerTrigger = event.target.closest("[data-provider-tab]");
  if (providerTrigger) {
    state.selectedProvider = providerTrigger.dataset.providerTab;
    const model = getSelectedModel();
    state.selectedScenarioId = model?.liveScenario?.id || model?.serviceScenarios?.[0]?.id || null;
    renderAll();
  }

  const scenarioTrigger = event.target.closest("[data-scenario-select], [data-scenario-jump]");
  if (scenarioTrigger) {
    const scenarioId = scenarioTrigger.dataset.scenarioSelect || scenarioTrigger.dataset.scenarioJump;
    selectScenarioById(scenarioId);
    activateView("live-test");
  }
});

function initialView() {
  const hash = window.location.hash.replace("#", "");
  return VIEW_IDS.includes(hash) ? hash : "overview";
}

function activateView(viewId) {
  if (!VIEW_IDS.includes(viewId)) {
    return;
  }
  state.activeView = viewId;
  history.replaceState(null, "", `#${viewId}`);
  syncViewState();
}

function syncViewState() {
  document.querySelectorAll("[data-view-page]").forEach((page) => {
    const active = page.dataset.viewPage === state.activeView;
    page.hidden = !active;
    page.classList.toggle("is-active", active);
  });
  document.querySelectorAll(".nav-item").forEach((item) => {
    const active = item.dataset.viewTarget === state.activeView;
    item.classList.toggle("is-active", active);
  });
}

async function json(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      signal: controller.signal
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`${response.status} ${text || response.statusText}`);
    }
    return response.json();
  } finally {
    window.clearTimeout(timer);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatCount(value) {
  if (value == null || value === "") return "-";
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : String(value ?? "-");
}

function formatMoney(value) {
  if (value == null || value === "") return "-";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return String(value ?? "-");
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: numeric < 1 ? 4 : 2,
    maximumFractionDigits: numeric < 1 ? 4 : 2
  }).format(numeric);
}

function shortUrl(value) {
  try {
    const parsed = new URL(String(value));
    return `${parsed.hostname}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch (error) {
    return String(value ?? "-");
  }
}

function providerCode(provider) {
  return provider === "AZURE" ? "Azure" : provider;
}

function statusClass(status) {
  if (/SUCCESS|READY|LIVE|STORED|CONNECTED/i.test(status || "")) {
    return "pill-ok";
  }
  if (/WARN|PENDING|DEFERRED|SKIPPED|RATE|RECEIPT_ONLY|NO_NEW_ROWS|PARTIAL|UNCONFIRMED/i.test(status || "")) {
    return "pill-warn";
  }
  if (/ERROR|FAIL/i.test(status || "")) {
    return "pill-error";
  }
  return "";
}

function buildModels({ overview, scenarios, liveSetup, catalogs }) {
  return DEMO_VISIBLE_PROVIDERS.map((provider) => {
    const providerScenarios = scenarios.filter((scenario) => scenario.provider === provider);
    if (!providerScenarios.length) {
      return null;
    }

    const liveScenario = providerScenarios.find((scenario) => scenario.executionMode === "live-provider-call") || null;
    const serviceScenarios = providerScenarios.filter((scenario) => scenario.executionMode !== "live-provider-call");
    const collectorInfo = (overview?.collectors || []).find((collector) => collector.provider === provider) || {};
    const setup = liveSetup.find((item) => item.provider === provider) || {};
    const catalog = catalogs.find((item) => item.provider === provider) || { serviceFamilies: [] };
    const collectorUrl = liveScenario?.collectorUrl || serviceScenarios[0]?.collectorUrl || collectorInfo.collectorUrl || "";

    return {
      provider,
      collectorUrl,
      collectorInfo,
      setup,
      catalog,
      liveScenario,
      serviceScenarios,
      allScenarios: [liveScenario, ...serviceScenarios].filter(Boolean)
    };
  }).filter(Boolean);
}

function getSelectedModel() {
  return state.models.find((model) => model.provider === state.selectedProvider) || null;
}

function getSelectedScenario() {
  const model = getSelectedModel();
  if (!model) {
    return null;
  }
  return model.allScenarios.find((scenario) => scenario.id === state.selectedScenarioId) || model.liveScenario || model.allScenarios[0] || null;
}

function selectScenarioById(scenarioId) {
  const match = state.models.flatMap((model) => model.allScenarios.map((scenario) => ({ model, scenario })))
    .find((item) => item.scenario.id === scenarioId);
  if (!match) {
    return;
  }
  state.selectedProvider = match.model.provider;
  state.selectedScenarioId = match.scenario.id;
  renderAll();
}

function summaryCards() {
  const modeledTests = state.models.reduce((sum, model) => sum + model.allScenarios.length, 0);
  const configuredCollectors = state.models.filter((model) => model.collectorUrl).length;
  const liveReadyClouds = state.models.filter((model) => model.setup.configured).length;
  return [
    ["Demo clouds", state.models.length, state.models.map((model) => providerCode(model.provider)).join(", ")],
    ["Demo tests", modeledTests, "ready to run"],
    ["Collector endpoints", configuredCollectors, "configured, not health proof"],
    ["Live-ready clouds", liveReadyClouds, "ready for proof"]
  ];
}

function renderHeroStats() {
  heroStats.innerHTML = summaryCards().map(([label, value, hint]) => `
    <section class="surface-card">
      <div class="section-head compact-head">
        <div>
          <div class="eyebrow">${escapeHtml(label)}</div>
          <h2>${escapeHtml(formatCount(value))}</h2>
          <p class="section-copy">${escapeHtml(hint)}</p>
        </div>
      </div>
    </section>
  `).join("");
}

function renderProviderTabs() {
  providerTabs.innerHTML = state.models.map((model) => `
    <button class="provider-tab ${model.provider === state.selectedProvider ? "is-active" : ""}" data-provider-tab="${model.provider}" type="button">
      ${escapeHtml(providerCode(model.provider))}
    </button>
  `).join("");
}

function renderSelectedProviderCard() {
  const model = getSelectedModel();
  if (!model) {
    selectedProviderTitle.textContent = "Provider";
    selectedProviderStatus.textContent = "-";
    selectedProviderSummary.textContent = "No provider is available.";
    selectedProviderMeta.innerHTML = "";
    return;
  }

  selectedProviderTitle.textContent = providerCode(model.provider);
  selectedProviderStatus.textContent = model.setup.configured ? `Live configuration: ${model.setup.selectedService}` : "Replay configured";
  selectedProviderStatus.className = `status-chip ${model.setup.configured ? "status-ok" : "status-warn"}`;
  selectedProviderSummary.textContent = model.setup.configured
    ? "Live provider configuration is present. Ingestion and readback still require confirmation."
    : "Synthetic replay is configured. No actual provider operation or verified storage is implied.";

  selectedProviderMeta.innerHTML = `
    <div class="provider-meta-item">
      <div class="provider-meta-item-label">Live proof</div>
      <div class="provider-meta-item-value">${escapeHtml(model.setup.selectedService || "Not configured")}</div>
    </div>
    <div class="provider-meta-item">
      <div class="provider-meta-item-label">Modeled families</div>
      <div class="provider-meta-item-value">${escapeHtml(String((model.catalog.serviceFamilies || []).length))}</div>
    </div>
    <div class="provider-meta-item">
      <div class="provider-meta-item-label">Collector endpoint</div>
      <a class="provider-meta-item-value is-link" href="${escapeHtml(model.collectorUrl)}" target="_blank" rel="noreferrer">${escapeHtml(shortUrl(model.collectorUrl))}</a>
    </div>
  `;
}

function renderScenarioList() {
  const model = getSelectedModel();
  if (!model) {
    scenarioList.innerHTML = "";
    return;
  }

  scenarioList.innerHTML = model.allScenarios.map((scenario) => {
    const active = scenario.id === state.selectedScenarioId;
    const running = scenario.id === state.loadingScenarioId;
    const modeLabel = running ? "running" : scenario.executionMode === "live-provider-call" ? "live" : "collector";
    return `
      <button class="scenario-card ${active ? "is-active" : ""}" data-scenario-select="${scenario.id}" type="button">
        <div class="scenario-card-title">
          <strong>${escapeHtml(scenario.title)}</strong>
          <span class="pill ${running ? "pill-warn" : scenario.executionMode === "live-provider-call" ? "pill-ok" : ""}">${escapeHtml(modeLabel)}</span>
        </div>
        <p>${escapeHtml(scenario.realCloudNote || scenario.signalType)}</p>
      </button>
    `;
  }).join("");
}

// A transport/job status alone is never evidence of newly stored usage.
function confirmedStored(result) {
  const dispatch = result?.dispatch;
  return dispatch?.status === "SUCCESS" ? acknowledgedStored(dispatch.result) : null;
}

function acknowledgedStored(dispatchResult) {
  const response = dispatchResult?.response;
  if (dispatchResult?.status !== "SUCCESS" || dispatchResult.state != null || dispatchResult.jobId != null ||
      response?.status !== "SUCCESS" ||
      !Number.isSafeInteger(response.stored) || response.stored < 0 ||
      (response.results != null && (!Array.isArray(response.results) ||
        response.results.length !== response.stored ||
        response.results.some(row => !row || typeof row !== "object" || Array.isArray(row))))) {
    return null;
  }
  return response.stored;
}

function independentlyVerified(result) {
  const count = confirmedStored(result);
  const receipt = result?.dispatch?.result?.response?.results;
  const matched = result?.verification?.matchedLogs;
  if (!(count > 0) || result?.verification?.status !== "SUCCESS" ||
      result?.verification?.evidence !== "INDEPENDENT_READBACK" ||
      !Array.isArray(receipt) || !Array.isArray(matched) ||
      receipt.length !== count || matched.length !== count) return false;
  const ids = rows => rows.map(row => typeof row?.id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.id) ? row.id.toLowerCase() : null);
  const expected = ids(receipt), actual = ids(matched);
  return !expected.includes(null) && !actual.includes(null) && new Set(expected).size === count &&
    new Set(actual).size === count && expected.every(id => actual.includes(id));
}

function evidenceMessage(result) {
  if (Array.isArray(result?.results)) {
    const total = result.results.length;
    const acknowledged = result.results.filter(item => item.liveCall === "SUCCESS" && item.dispatch === "SUCCESS" && item.stored > 0).length;
    const verified = result.results.filter(item => item.independentlyVerified).length;
    return total ? `Selected provider proofs: ${acknowledged}/${total} acknowledged new rows; ${verified}/${total} independently verified.`
      : "No configured live providers to run; no storage or verification occurred.";
  }
  const stored = confirmedStored(result);
  const status = result?.dispatch?.status || result?.status || "UNKNOWN";
  if (independentlyVerified(result)) return "Independent CloudSight readback matched the exact receipt row IDs.";
  if (stored > 0) return `Ingestion receipt acknowledged ${stored} newly stored row(s). Independent current-run readback is not confirmed.`;
  if (stored === 0) return "Ingestion acknowledged no newly stored rows; no new row has been verified.";
  if (["PENDING", "ACCEPTED", "RUNNING"].includes(status)) return "Collector job is queued or pending. Storage and readback are unconfirmed.";
  if (status === "RATE_LIMITED") return "Collector dispatch was rate-limited. Storage and readback are unconfirmed.";
  if (status === "DRY_RUN") return "Dry run only; no stored row was acknowledged.";
  return "No successful ingestion receipt or independent current-run readback was confirmed.";
}

function runOutcome(result) {
  const stored = confirmedStored(result);
  const status = result?.dispatch?.status || result?.status || "UNKNOWN";
  if (independentlyVerified(result)) return {tone:"success", text:"Independent readback confirmed the current run."};
  if (stored !== null) return {tone:"warn", text:evidenceMessage(result)};
  if (["PENDING", "ACCEPTED", "RUNNING", "RATE_LIMITED", "DRY_RUN", "SKIPPED"].includes(status)) {
    return {tone:"warn", text:evidenceMessage(result)};
  }
  return {tone:"error", text:evidenceMessage(result)};
}

function buildFlowItems(scenario, result) {
  const isLive = scenario?.executionMode === "live-provider-call";
  const provider = scenario?.provider || "Cloud";
  const liveCall = result?.liveCall;
  const stored = confirmedStored(result);
  const status = result?.dispatch?.status || result?.status;
  const items = [
    {title:"Trigger", body:isLive
      ? liveCall?.status === "SUCCESS"
        ? `${providerCode(provider)} provider call succeeded. It is not billing verification.`
        : "A real provider call is planned or unconfirmed."
      : "Synthetic provider-shaped replay (not an actual provider operation)."},
    {title:"Collector", body:result
      ? stored !== null ? "Collector returned an explicit CloudSight ingestion acknowledgement."
        : `Collector outcome: ${status || "UNKNOWN"}. No successful ingestion receipt confirmed.`
      : "Collector will receive the signal after the test starts."},
    {title:"CloudSight ingestion", body:result
      ? stored !== null ? `Ingestion acknowledged ${stored} newly stored row(s).`
        : "No newly stored rows have been acknowledged."
      : "Waiting for an explicit ingestion acknowledgement."},
    {title:"Verify", body:result ? evidenceMessage(result) : "Independent verification requires exact receipt row IDs and matching readback."}
  ];
  if (liveCall?.status === "SUCCESS" && liveCall.resource) {
    items[0].body += ` Resource proof: ${Object.entries(liveCall.resource).map(([key, value]) => `${key}=${value}`).join(", ")}.`;
  }
  return items;
}

function renderFlowExplanation(result = null) {
  const scenario = getSelectedScenario();
  if (!scenario) {
    flowSteps.innerHTML = "";
    return;
  }
  if (result?.scenario?.id && result.scenario.id !== scenario.id) result = null;
  flowSteps.innerHTML = buildFlowItems(scenario, result).map((item) => `
    <li>
      <strong>${escapeHtml(item.title)}</strong>
      ${escapeHtml(item.body)}
    </li>
  `).join("");
}

function renderSelectedScenarioCard() {
  const scenario = getSelectedScenario();
  if (!scenario) {
    selectedScenarioTitle.textContent = "Select a scenario";
    selectedScenarioSummary.textContent = "Pick a proof on the left.";
    selectedScenarioBadges.innerHTML = "";
    runSelectedScenario.disabled = true;
    return;
  }

  const model = getSelectedModel();
  const running = scenario.id === state.loadingScenarioId;
  selectedScenarioTitle.textContent = scenario.title;
  selectedScenarioSummary.textContent = scenario.realCloudNote || `Runs the ${scenario.serviceFamily} scenario through the ${providerCode(model.provider)} collector.`;
  selectedScenarioBadges.innerHTML = `
    <span class="pill">${escapeHtml(providerCode(scenario.provider))}</span>
    <span class="pill">${escapeHtml(scenario.primaryEndpoint)}</span>
    <span class="pill">${escapeHtml(scenario.signalType)}</span>
    <span class="pill ${scenario.executionMode === "live-provider-call" ? "pill-ok" : ""}">${escapeHtml(scenario.executionMode)}</span>
  `;

  const liveUnavailable = scenario.executionMode === "live-provider-call" && !model.setup.configured;
  runSelectedScenario.disabled = running || liveUnavailable;
  runSelectedScenario.textContent = running
    ? (scenario.executionMode === "live-provider-call" ? "Running live..." : "Running collector...")
    : liveUnavailable
      ? "Configure live credentials"
      : scenario.executionMode === "live-provider-call"
        ? "Run live + verify"
        : "Run collector test";
}

function renderOverviewPopularTests() {
  const featured = state.models.flatMap((model) => {
    const picks = [];
    if (model.liveScenario) {
      picks.push(model.liveScenario);
    }
    if (model.serviceScenarios.length) {
      picks.push(model.serviceScenarios[0]);
    }
    return picks;
  }).slice(0, 6);

  overviewPopularTests.innerHTML = featured.map((scenario, index) => `
    <button class="quick-test-button ${index === 0 ? "is-featured" : ""}" data-scenario-jump="${scenario.id}" type="button">
      <div class="quick-test-top">
        <strong>${escapeHtml(scenario.title)}</strong>
        <span class="pill ${scenario.executionMode === "live-provider-call" ? "pill-ok" : ""}">
          ${escapeHtml(scenario.executionMode === "live-provider-call" ? "Live ready" : "Collector")}
        </span>
      </div>
      <p>${escapeHtml(providerCode(scenario.provider))}</p>
    </button>
  `).join("");
}

function normalizeUsageRow(row, fallback = {}) {
  const primaryUnits = row.inputUnits ?? row.primaryUnits ?? null;
  const secondaryUnits = row.outputUnits ?? row.secondaryUnits ?? null;
  const sourceParts = [
    row.sourceReference,
    row.bucket,
    row.object,
    row.bucketName,
    row.resourceName,
    row.collectorName,
    row.deploymentEnvironment
  ].filter(Boolean);
  return {
    key: row.id ? `id:${row.id}` : [
      row.timestamp || row.createdAt || row.recordedAt || "",
      row.provider || row.service || fallback.provider || "",
      row.inputEndpoint || row.primaryEndpoint || fallback.primaryEndpoint || "",
      sourceParts.join(" ")
    ].join("|"),
    timestamp: row.timestamp || row.createdAt || row.recordedAt || "-",
    provider: row.provider || fallback.provider || inferProvider(row.service || "", row.inputEndpoint || row.primaryEndpoint || ""),
    service: row.serviceFamily || row.service || fallback.service || fallback.provider || "-",
    inputEndpoint: row.inputEndpoint || row.primaryEndpoint || fallback.primaryEndpoint || "-",
    outputEndpoint: row.outputEndpoint || row.secondaryEndpoint || fallback.secondaryEndpoint || "-",
    units: `${formatCount(primaryUnits)} / ${formatCount(secondaryUnits)}`,
    inputUnits: primaryUnits,
    outputUnits: secondaryUnits,
    cost: row.calculatedCost ?? row.estimatedCost ?? row.totalCost ?? "-",
    source: sourceParts[0] || row.regionCode || row.sourceType || "-",
    status: row.evidence === "INGESTION_RECEIPT" ? "Receipt detail" : row.status || "Usage record",
    raw: row
  };
}

function inferProvider(service, endpoint) {
  const value = `${service} ${endpoint}`.toLowerCase();
  if (value.includes("azure") || value.includes("blob")) {
    return "AZURE";
  }
  if (value.includes("gcp") || value.includes("cloud-storage") || value.includes("bigquery") || value.includes("pubsub")) {
    return "GCP";
  }
  if (value.includes("aws") || value.includes("s3") || value.includes("lambda") || value.includes("dynamodb")) {
    return "AWS";
  }
  return service || "-";
}

function rowsFromDispatch(result, scenario) {
  const rows = result?.dispatch?.result?.response?.results;
  if (!(confirmedStored(result) > 0) || !Array.isArray(rows)) {
    return [];
  }
  if (!rows.every(row => row?.service && row?.timestamp && row?.inputEndpoint && row?.outputEndpoint)) return [];
  return rows.map((row) => normalizeUsageRow({...row,evidence:"INGESTION_RECEIPT"}, {
    provider: scenario?.provider,
    service: scenario?.serviceFamily,
    primaryEndpoint: scenario?.primaryEndpoint,
    secondaryEndpoint: scenario?.secondaryEndpoint
  }));
}

function rowsFromVerification(result, scenario) {
  const matched = result?.verification?.matchedLogs;
  if (independentlyVerified(result) && Array.isArray(matched) && matched.length) {
    return matched.map((row) => normalizeUsageRow(row, {
      provider: scenario?.provider,
      service: scenario?.serviceFamily,
      primaryEndpoint: scenario?.primaryEndpoint,
      secondaryEndpoint: scenario?.secondaryEndpoint
    }));
  }
  return [];
}

function currentRunRows() {
  const scenario = getSelectedScenario();
  if (!state.lastRun || !scenario || state.lastRun.scenario?.id !== scenario.id) {
    return [];
  }
  const verificationRows = rowsFromVerification(state.lastRun, scenario);
  return verificationRows.length ? verificationRows : rowsFromDispatch(state.lastRun, scenario);
}

function selectLatestRunRow(result = state.lastRun, scenario = getSelectedScenario()) {
  if (result?.scenario?.id && scenario?.id && result.scenario.id !== scenario.id) return null;
  const verificationRows = rowsFromVerification(result, scenario);
  if (verificationRows.length) {
    return verificationRows[0];
  }
  const dispatchRows = rowsFromDispatch(result, scenario);
  return dispatchRows[0] || null;
}

function highlightKeys() {
  return new Set(independentlyVerified(state.lastRun) ? currentRunRows().filter(row => row.raw?.id).map(row => row.key) : []);
}

function renderLatestRowCard() {
  const scenario = getSelectedScenario();
  const latest = selectLatestRunRow();
  if (!scenario || !latest) {
    latestRowState.textContent = "Run a test to show the latest stored row details.";
    latestRowDetail.innerHTML = `
      <div class="detail-item">
        <div class="detail-label">Status</div>
        <div class="detail-value muted">Waiting for a completed proof.</div>
      </div>
    `;
    return;
  }

  latestRowState.textContent = independentlyVerified(state.lastRun) ? "Showing a row matched by independent current-run readback." : "Showing acknowledged receipt details; independent current-run readback is not confirmed.";
  latestRowDetail.innerHTML = [
    ["Time", latest.timestamp],
    ["Cloud", providerCode(latest.provider)],
    ["Service", latest.service],
    ["Endpoint", `${latest.inputEndpoint} / ${latest.outputEndpoint}`],
    ["Source / Object", latest.source],
    ["Units", latest.units],
    ["Cost (est.)", formatMoney(latest.cost)],
    ["Status", latest.status]
  ].map(([label, value]) => `
    <div class="detail-item">
      <div class="detail-label">${escapeHtml(label)}</div>
      <div class="detail-value">${escapeHtml(String(value))}</div>
    </div>
  `).join("");
}

function renderResultSummary(result) {
  const scenario = getSelectedScenario();
  if (!scenario) {
    resultSummary.innerHTML = "";
    resultNarrative.innerHTML = "";
    return;
  }

  if (result?.scenario?.id && result.scenario.id !== scenario.id) result = null;
  if (!result) {
    resultSummary.innerHTML = `
      <span class="pill">${escapeHtml(providerCode(scenario.provider))}</span>
      <span class="pill">${escapeHtml(scenario.serviceFamily)}</span>
      <span class="pill">${escapeHtml(scenario.executionMode)}</span>
    `;
    resultNarrative.innerHTML = `
      <div class="narrative-card">
        <strong>Ready to run</strong>
        <p>Use the button above to send the selected ${escapeHtml(scenario.serviceFamily)} proof through the ${escapeHtml(providerCode(scenario.provider))} collector flow.</p>
      </div>
    `;
    return;
  }

  const storedCount = confirmedStored(result);
  const rawDispatchStatus = result.dispatch?.status || result.status || "UNKNOWN";
  const dispatchStatus = rawDispatchStatus === "SUCCESS" && storedCount === null && !Array.isArray(result.results)
    ? "UNCONFIRMED" : rawDispatchStatus;
  const verificationStatus = Array.isArray(result.results)
    ? result.verification?.status || "SKIPPED"
    : independentlyVerified(result) ? "SUCCESS"
      : storedCount > 0 ? "RECEIPT_ONLY" : storedCount === 0 ? "NO_NEW_ROWS" : "UNCONFIRMED";
  const liveStatus = result.liveCall?.status || "SKIPPED";
  const summaryChips = [
    providerCode(scenario.provider),
    scenario.serviceFamily,
    dispatchStatus,
    verificationStatus
  ];
  if (result.liveCall?.status) {
    summaryChips.push(`live:${liveStatus}`);
  }
  if (storedCount !== null) {
    summaryChips.push(`stored:${storedCount}`);
  }

  resultSummary.innerHTML = summaryChips.map((chip, index) => `
    <span class="pill ${index >= 2 ? statusClass(chip) : ""}">${escapeHtml(chip)}</span>
  `).join("");

  const message = evidenceMessage(result);
  resultNarrative.innerHTML = `
    <div class="narrative-card">
      <strong>${escapeHtml(message)}</strong>
      <p>Live call: ${escapeHtml(liveStatus)}. Collector: ${escapeHtml(dispatchStatus)}. Verification: ${escapeHtml(verificationStatus)}.</p>
    </div>
  `;
}

function setBanner(text, tone = "idle") {
  runStatusBanner.className = `status-banner status-banner-${tone}`;
  runStatusBanner.textContent = text;
}

function renderLiveAuditTimeline() {
  const currentRunId = state.lastRun?.runId;
  const events = currentRunId
    ? state.audit.filter((event) => event.runId === currentRunId)
    : state.audit.slice(0, 5);

  if (!events.length) {
    liveAuditTimeline.innerHTML = `
      <div class="timeline-item">
        <div class="timeline-icon">i</div>
        <div class="timeline-copy">Run a proof to show the current-run audit timeline.</div>
      </div>
    `;
    return;
  }

  liveAuditTimeline.innerHTML = events.slice(0, 6).map((event) => `
    <div class="timeline-item">
      <div class="timeline-icon">${auditIcon(event)}</div>
      <div class="timeline-time">${escapeHtml(shortTime(event.recordedAt))}</div>
      <div class="timeline-stage">${escapeHtml(auditStage(event))}</div>
      <div class="timeline-copy">${escapeHtml(auditMessage(event))}</div>
    </div>
  `).join("");
}

function shortTime(value) {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function auditIcon(event) {
  const http = Number(event.responseStatus);
  const body = event.responseBody && typeof event.responseBody === "object" ? event.responseBody : {};
  if (http === 202 || ["ACCEPTED","RUNNING","PENDING"].includes(body.state || body.status)) return "…";
  if (!(http >= 200 && http < 300) || ["ERROR","RATE_LIMITED"].includes(body.status) ||
      ["ERROR","RATE_LIMITED"].includes(body.result?.status)) return "!";
  return "o"; // HTTP exchange completed, not a verified usage row
}

function auditStage(event) {
  const url = event.url || "";
  if (url.includes("/api/collector/readback")) return "Readback query";
  if (url.includes("/api/collector/events")) return "Ingestion request";
  if (url.includes("/auth/login")) return "Workspace auth";
  if ((event.integrationOption || "").includes("collector")) return "Collector";
  if (url.includes("googleapis.com") || url.includes("amazonaws.com") || url.includes("blob.core.windows.net") || url.includes("api.openai.com")) return "Provider call";
  if (url.includes("/api/usage")) return "Usage";
  return "API call";
}

function auditMessage(event) {
  const stage = auditStage(event);
  const body = event.responseBody && typeof event.responseBody === "object" ? event.responseBody : {};
  const http = Number(event.responseStatus);
  if (stage === "Collector") {
    if (http === 202 || ["ACCEPTED","RUNNING","PENDING"].includes(body.state || body.status))
      return "Collector job queued or pending; storage is unconfirmed.";
    if (!(http >= 200 && http < 300)) return "Collector request failed or was not confirmed.";
    const isJob = body.jobId != null || body.state != null;
    const result = isJob ? body.state === "COMPLETED" && body.status === body.result?.status
      ? body.result : {} : body;
    const stored = acknowledgedStored(result);
    if (stored !== null) return `Ingestion receipt acknowledged ${stored} newly stored row(s); independent readback is separate.`;
    return body.status === "RATE_LIMITED" || result?.status === "RATE_LIMITED"
      ? "Collector dispatch was rate-limited; storage is unconfirmed."
      : "Collector response did not confirm ingestion.";
  }
  if (stage === "Readback query") return "Readback query response; independent verification requires an exact row ID match.";
  if (stage === "Ingestion request") return "Ingestion request response; inspect its explicit acknowledgement.";
  if (stage === "Provider call") return http >= 200 && http < 300
    ? `Provider HTTP request succeeded: ${shortUrl(event.url || "")}. This does not verify ingestion or billing.`
    : "Provider HTTP request failed or was not confirmed.";
  return shortUrl(event.url || "");
}

function renderCapturedRowsPage() {
  const rows = filteredCapturedRows();
  const highlight = highlightKeys();
  const sourceLabel = state.capturedRowsSource === "LIVE" ? "live CloudSight readback" : state.capturedRowsSource === "CACHED" ? "cached CloudSight readback" : "collector-backed preview";

  populateCapturedFilters();

  if (!rows.length) {
    capturedRowsMeta.textContent = state.capturedRowsMessage || "No captured usage rows are available yet.";
    capturedRowsTableBody.innerHTML = `
      <tr>
        <td colspan="8">Run a test and CloudSight rows will appear here.</td>
      </tr>
    `;
    return;
  }

  capturedRowsMeta.textContent = `Showing ${rows.length} row${rows.length === 1 ? "" : "s"} from ${sourceLabel}. Only exact independently verified current-run row IDs are highlighted.`;
  capturedRowsTableBody.innerHTML = rows.map((row) => `
    <tr class="${highlight.has(row.key) ? "row-highlight" : ""}">
      <td>${escapeHtml(row.timestamp)}</td>
      <td>${escapeHtml(providerCode(row.provider))}</td>
      <td>${escapeHtml(row.service)}</td>
      <td><strong>${escapeHtml(row.inputEndpoint)}</strong><br><span class="brand-caption">${escapeHtml(row.outputEndpoint)}</span></td>
      <td>${escapeHtml(row.source)}</td>
      <td>${escapeHtml(row.units)}</td>
      <td><span class="row-status"><span class="status-dot"></span>${escapeHtml(row.status)}</span></td>
      <td>${escapeHtml(formatMoney(row.cost))}</td>
    </tr>
  `).join("");
}

function populateCapturedFilters() {
  const currentProvider = capturedProviderFilter.value;
  const currentService = capturedServiceFilter.value;
  const providers = Array.from(new Set(state.capturedRows.map((row) => providerCode(row.provider)))).sort();
  const services = Array.from(new Set(state.capturedRows.map((row) => row.service))).sort();

  capturedProviderFilter.innerHTML = `<option value="">All clouds</option>${providers.map((provider) => `<option value="${escapeHtml(provider)}">${escapeHtml(provider)}</option>`).join("")}`;
  capturedServiceFilter.innerHTML = `<option value="">All services</option>${services.map((service) => `<option value="${escapeHtml(service)}">${escapeHtml(service)}</option>`).join("")}`;

  capturedProviderFilter.value = providers.includes(currentProvider) ? currentProvider : "";
  capturedServiceFilter.value = services.includes(currentService) ? currentService : "";
}

function filteredCapturedRows() {
  const provider = capturedProviderFilter.value.trim().toLowerCase();
  const service = capturedServiceFilter.value.trim().toLowerCase();
  const search = capturedSearchInput.value.trim().toLowerCase();
  return state.capturedRows.filter((row) => {
    if (provider && providerCode(row.provider).toLowerCase() !== provider) {
      return false;
    }
    if (service && row.service.toLowerCase() !== service) {
      return false;
    }
    if (search) {
      const haystack = [
        row.timestamp,
        row.provider,
        row.service,
        row.inputEndpoint,
        row.outputEndpoint,
        row.source
      ].join(" ").toLowerCase();
      if (!haystack.includes(search)) {
        return false;
      }
    }
    return true;
  });
}

function renderAuditPage() {
  const currentRunId = state.lastRun?.runId;
  const matched = currentRunId ? state.audit.filter((event) => event.runId === currentRunId) : [];
  const ordered = currentRunId
    ? [...matched, ...state.audit.filter((event) => event.runId !== currentRunId)]
    : state.audit;

  auditMatchSummary.textContent = currentRunId
    ? `${matched.length} audit event${matched.length === 1 ? "" : "s"} from the current run are highlighted below.`
    : "Recent calls will appear here. Matching events from the current run are highlighted.";

  auditPanel.innerHTML = ordered.slice(0, 48).map((event) => `
    <article class="audit-item ${currentRunId && event.runId === currentRunId ? "audit-item-match" : ""}">
      <div class="audit-top">
        <div>
          <span class="audit-method">${escapeHtml(event.method || "CALL")}</span>
          <span class="pill ${statusClass(String(event.responseStatus || 0))}">${escapeHtml(auditStage(event))}</span>
          ${currentRunId && event.runId === currentRunId ? '<span class="pill pill-ok">Current run</span>' : ""}
        </div>
        <div class="brand-caption">${escapeHtml(event.recordedAt || "")}</div>
      </div>
      <div class="audit-tags">
        <span class="status-chip ${statusClass(String(event.responseStatus || ""))}">${escapeHtml(String(event.responseStatus || "-"))}</span>
        ${event.provider ? `<span class="pill">${escapeHtml(providerCode(event.provider))}</span>` : ""}
        ${event.serviceFamily ? `<span class="pill">${escapeHtml(event.serviceFamily)}</span>` : ""}
        ${event.primaryEndpoint ? `<span class="pill">${escapeHtml(event.primaryEndpoint)}</span>` : ""}
      </div>
      <div class="audit-url">${escapeHtml(event.url || "")}</div>
    </article>
  `).join("");
}

function renderProvidersPage() {
  providersCollectorCards.innerHTML = state.models.map((model) => `
    <section class="provider-card">
      <div class="provider-card-head">
        <div>
          <div class="eyebrow">${escapeHtml(providerCode(model.provider))}</div>
          <h2>${escapeHtml(model.setup.selectedService || "Collector proof")}</h2>
        </div>
        <span class="pill ${model.setup.configured ? "pill-ok" : "pill-warn"}">${escapeHtml(model.setup.configured ? "Live" : "Collector only")}</span>
      </div>
      <p>${escapeHtml(model.setup.configured ? "Real provider call is configured and routed through the collector." : "Collector replay is available. Live provider credentials are not fully configured.")}</p>
      <div class="detail-grid">
        <div class="detail-item">
          <div class="detail-label">Collector</div>
          <div class="detail-value">${escapeHtml(shortUrl(model.collectorUrl))}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Modeled families</div>
          <div class="detail-value">${escapeHtml(String(model.allScenarios.length))}</div>
        </div>
      </div>
    </section>
  `).join("");

  providersCoverageMatrix.innerHTML = state.models.map((model) => `
    <section class="coverage-card">
      <div class="section-head compact-head">
        <div>
          <div class="eyebrow">${escapeHtml(providerCode(model.provider))}</div>
          <h3>Service family coverage</h3>
        </div>
      </div>
      <div class="coverage-list">
        ${(model.catalog.serviceFamilies || []).map((family) => `
          <span class="coverage-pill ${family.selectedLiveCall ? "is-live" : family.status === "catalog-expanded" ? "is-expanded" : ""}">
            ${escapeHtml(family.name)}
          </span>
        `).join("")}
      </div>
    </section>
  `).join("");
}

function renderExplorer() {
  explorerEndpointSelect.innerHTML = EXPLORER_ENDPOINTS.map((endpoint) => `
    <option value="${endpoint.id}" ${endpoint.id === state.explorerEndpointId ? "selected" : ""}>${escapeHtml(endpoint.label)}</option>
  `).join("");
  const endpoint = EXPLORER_ENDPOINTS.find((item) => item.id === state.explorerEndpointId) || EXPLORER_ENDPOINTS[0];
  explorerMethod.textContent = endpoint.method;
  explorerRequestHelp.textContent = endpoint.description;
  explorerResponsePanel.textContent = state.explorerResponse
    ? JSON.stringify(state.explorerResponse, null, 2)
    : "Select an endpoint and press Send.";
}

function renderDocsPage() {
  docsWorkflow.innerHTML = `
    <section class="docs-item">
      <strong>Collector-first workflow</strong>
      <ol class="docs-list">
        ${(state.contract?.workflow || []).map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
      </ol>
    </section>
    <section class="docs-item">
      <strong>No-PII guidance</strong>
      <ul class="docs-list">
        ${(state.contract?.noPiiGuidance || []).map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
      </ul>
    </section>
  `;

  docsProviders.innerHTML = state.liveSetup.map((setup) => `
    <section class="docs-item">
      <strong>${escapeHtml(providerCode(setup.provider))}: ${escapeHtml(setup.selectedService || "Live proof")}</strong>
      <ul class="docs-list">
        ${(setup.steps || []).map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
      </ul>
    </section>
  `).join("");
}

function renderEnvironmentPage() {
  const currentMode = state.overview?.mode || "hybrid-premium-console";
  const workspace = state.overview?.cloudSightWorkspace || "workspace";
  const collectors = state.models.map((model) => shortUrl(model.collectorUrl)).join(", ");
  environmentOverview.innerHTML = `
    <div class="detail-item">
      <div class="detail-label">Application</div>
      <div class="detail-value">${escapeHtml(state.overview?.application || "cloudsight-poc-hybrid")}</div>
    </div>
    <div class="detail-item">
      <div class="detail-label">Mode</div>
      <div class="detail-value">${escapeHtml(currentMode)}</div>
    </div>
    <div class="detail-item">
      <div class="detail-label">Workspace</div>
      <div class="detail-value">${escapeHtml(workspace)}</div>
    </div>
    <div class="detail-item">
      <div class="detail-label">Collectors</div>
      <div class="detail-value">${escapeHtml(collectors || "-")}</div>
    </div>
  `;

  environmentSetupCards.innerHTML = state.liveSetup.map((setup) => `
    <section class="docs-item">
      <strong>${escapeHtml(providerCode(setup.provider))}</strong>
      <div class="badge-row">
        <span class="pill ${setup.configured ? "pill-ok" : "pill-warn"}">${escapeHtml(setup.configured ? "Configured" : "Missing credentials")}</span>
        <span class="pill">${escapeHtml(setup.selectedService || "Live proof")}</span>
      </div>
      <ul class="docs-list">
        ${(setup.requirements || []).map((item) => `<li>${escapeHtml(item.description)}: ${escapeHtml(item.configured ? "configured" : "missing")}</li>`).join("")}
      </ul>
    </section>
  `).join("");
}

function renderOverviewPreviews() {
  const previewRows = filteredCapturedRows().slice(0, 4);
  overviewRowsPreview.innerHTML = previewRows.length
    ? previewRows.map((row) => `
      <div class="preview-row">
        <strong>${escapeHtml(row.service)}</strong>
        <p>${escapeHtml(providerCode(row.provider))} - ${escapeHtml(row.inputEndpoint)} - ${escapeHtml(formatMoney(row.cost))}</p>
      </div>
    `).join("")
    : `<div class="preview-row"><p>Run a proof to show recent stored rows.</p></div>`;

  overviewAuditPreview.innerHTML = state.audit.slice(0, 4).map((event) => `
    <div class="preview-row">
      <strong>${escapeHtml(auditStage(event))}</strong>
      <p>${escapeHtml(auditMessage(event))}</p>
    </div>
  `).join("") || `<div class="preview-row"><p>Audit events will appear here after the first run.</p></div>`;
}

function renderRawJsonPage() {
  resultPanel.textContent = state.lastRun
    ? JSON.stringify(state.lastRun, null, 2)
    : "Select a service on the left and run it.";
}

function renderAll() {
  syncViewState();
  renderHeroStats();
  renderProviderTabs();
  renderSelectedProviderCard();
  renderScenarioList();
  renderSelectedScenarioCard();
  renderFlowExplanation(state.lastRun);
  renderResultSummary(state.lastRun);
  renderLatestRowCard();
  renderLiveAuditTimeline();
  renderCapturedRowsPage();
  renderAuditPage();
  renderProvidersPage();
  renderExplorer();
  renderDocsPage();
  renderEnvironmentPage();
  renderOverviewPopularTests();
  renderOverviewPreviews();
  renderRawJsonPage();
}

async function loadAudit() {
  try {
    state.audit = await json("/demo/audit", {}, 15000);
  } catch (error) {
    state.audit = [];
  }
  renderAuditPage();
  renderLiveAuditTimeline();
  renderOverviewPreviews();
}

async function loadCapturedRows() {
  try {
    const payload = await json("/demo/captured-rows", {}, 18000);
    const apiRows = Array.isArray(payload.rows)
      ? payload.rows.map((row) => normalizeUsageRow(row))
      : [];
    const fallbackRows = currentRunRows();

    state.capturedRowsSource = payload.source || "UNAVAILABLE";
    state.capturedRowsMessage = payload.message || "";
    state.capturedRows = apiRows.length
      ? apiRows
      : fallbackRows;

    if (!apiRows.length && fallbackRows.length) {
      state.capturedRowsSource = "PREVIEW";
      state.capturedRowsMessage = payload.message || "Showing current-run receipt details, not independent live readback.";
    }
  } catch (error) {
    state.capturedRowsSource = "UNAVAILABLE";
    state.capturedRowsMessage = error.message;
    state.capturedRows = currentRunRows();
  }
  renderCapturedRowsPage();
  renderOverviewPreviews();
}

async function runExplorer() {
  const endpoint = EXPLORER_ENDPOINTS.find((item) => item.id === state.explorerEndpointId) || EXPLORER_ENDPOINTS[0];
  explorerResponsePanel.textContent = "Loading...";
  try {
    state.explorerResponse = await json(endpoint.url, {}, 20000);
  } catch (error) {
    state.explorerResponse = { status: "ERROR", message: error.message };
  }
  renderExplorer();
}

async function runSelectedScenarioFlow() {
  const scenario = getSelectedScenario();
  if (!scenario) {
    return;
  }

  state.loadingScenarioId = scenario.id;
  state.lastRun = null;
  activateView("live-test");
  renderSelectedScenarioCard();
  renderScenarioList();
  renderResultSummary(null);
  renderLatestRowCard();
  setBanner(
    scenario.executionMode === "live-provider-call"
      ? `Running a real ${providerCode(scenario.provider)} provider call and forwarding the collector payload...`
      : `Running the ${providerCode(scenario.provider)} collector replay for ${scenario.serviceFamily}...`,
    "running"
  );

  try {
    const result = scenario.executionMode === "live-provider-call"
      ? await json(`/demo/live/providers/${scenario.provider}/run?verify=true`, { method: "POST" }, 120000)
      : await json(`/demo/scenarios/${scenario.id}/run?verify=true`, { method: "POST" }, 120000);

    state.lastRun = result;
    const outcome = runOutcome(result);
    setBanner(`${scenario.serviceFamily}: ${outcome.text}`, outcome.tone);

    await Promise.all([loadAudit(), loadCapturedRows()]);
  } catch (error) {
    state.lastRun = {
      status: "ERROR",
      message: error.message
    };
    setBanner(`The ${scenario.serviceFamily} run failed before CloudSight could confirm it.`, "error");
    resultPanel.textContent = error.stack || String(error);
  } finally {
    state.loadingScenarioId = null;
    renderAll();
  }
}

async function runDemoSet() {
  state.runningAll = true;
  runRealtime.disabled = true;
  runRealtime.textContent = "Running demo set...";
  activateView("overview");
  setBanner("Running the AWS, GCP, and Azure live collector proofs one by one.", "running");

  try {
    const providers = state.models
      .filter((model) => model.setup.configured && model.liveScenario)
      .map((model) => model.provider);
    const results = [];

    for (const provider of providers) {
      const result = await json(`/demo/live/providers/${provider}/run?verify=true`, { method: "POST" }, 120000);
      results.push({
        provider,
        liveCall: result.liveCall?.status || "UNKNOWN",
        dispatch: result.dispatch?.status || result.status || "UNKNOWN",
        stored: confirmedStored(result),
        verification: result.verification?.status || "UNKNOWN",
        independentlyVerified: independentlyVerified(result)
      });
      state.lastRun = result;
    }

    const allAcknowledged = results.length > 0 && results.every(item =>
      item.liveCall === "SUCCESS" && item.dispatch === "SUCCESS" && item.stored > 0);
    const allVerified = allAcknowledged && results.every(item => item.independentlyVerified);
    state.lastRun = {
      status: allAcknowledged ? "SUCCESS" : results.length ? "PARTIAL" : "SKIPPED",
      verification: {status: allVerified ? "SUCCESS" : allAcknowledged ? "RECEIPT_ONLY" : "SKIPPED"},
      results
    };
    setBanner(
      results.length === 0 ? "No configured live providers to run; no storage or verification occurred."
        : allVerified ? "All selected provider proofs were independently verified."
        : allAcknowledged ? "All selected provider proofs received storage acknowledgements; independent readback is not confirmed for every run."
        : "The selected demo set did not confirm newly stored rows for every run.",
      allVerified ? "success" : "warn"
    );

    await Promise.all([loadAudit(), loadCapturedRows()]);
  } catch (error) {
    state.lastRun = {
      status: "ERROR",
      message: error.message
    };
    setBanner("Running the AWS, GCP, and Azure demo set failed. Please retry.", "error");
  } finally {
    state.runningAll = false;
    runRealtime.disabled = false;
    runRealtime.textContent = "Run demo set";
    renderAll();
  }
}

async function loadAll() {
  try {
    const [contract, scenarios, liveSetup, catalogs] = await Promise.all([
      json("/demo/contract", {}, 15000),
      json("/demo/scenarios", {}, 15000),
      json("/demo/live/setup", {}, 15000),
      json("/demo/catalogs", {}, 15000)
    ]);

    state.contract = contract;
    state.scenarios = scenarios.filter((scenario) => DEMO_VISIBLE_PROVIDERS.includes(scenario.provider));
    state.liveSetup = liveSetup.filter((item) => DEMO_VISIBLE_PROVIDERS.includes(item.provider));
    state.catalogs = catalogs.filter((item) => DEMO_VISIBLE_PROVIDERS.includes(item.provider));

    try {
      state.overview = await json("/demo/overview", {}, 12000);
    } catch (error) {
      state.overview = {
        application: "cloudsight-poc-hybrid",
        mode: "hybrid-premium-console",
        cloudSightWorkspace: "workspace readback deferred",
        collectors: state.scenarios.reduce((accumulator, scenario) => {
          if (!accumulator.some((collector) => collector.provider === scenario.provider)) {
            accumulator.push({
              provider: scenario.provider,
              collectorUrl: scenario.collectorUrl
            });
          }
          return accumulator;
        }, [])
      };
    }

    state.models = buildModels({
      overview: state.overview,
      scenarios: state.scenarios,
      liveSetup: state.liveSetup,
      catalogs: state.catalogs
    });

    if (!state.selectedProvider || !state.models.some((model) => model.provider === state.selectedProvider)) {
      state.selectedProvider = state.models[0]?.provider || null;
    }

    const selectedModel = getSelectedModel();
    if (selectedModel && !selectedModel.allScenarios.some((scenario) => scenario.id === state.selectedScenarioId)) {
      state.selectedScenarioId = selectedModel.liveScenario?.id || selectedModel.allScenarios[0]?.id || null;
    }

    sidebarEnvironmentName.textContent = "POC";
    sidebarRegion.textContent = regionSelect.value;

    await Promise.all([loadAudit(), loadCapturedRows()]);
    renderAll();
  } catch (error) {
    resultPanel.textContent = error.stack || String(error);
    setBanner("The playground could not load the required demo data.", "error");
  }
}

loadAll().then(() => {
  renderAll();
});
