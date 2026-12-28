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
const runSelectedScenario = document.getElementById("runSelectedScenario");
const flowSteps = document.getElementById("flowSteps");
const resultSummary = document.getElementById("resultSummary");
const resultNarrative = document.getElementById("resultNarrative");
const resultPanel = document.getElementById("resultPanel");
const responseTabBar = document.getElementById("responseTabBar");
const overviewGrid = document.getElementById("overviewGrid");
const readbackNote = document.getElementById("readbackNote");
const auditPanel = document.getElementById("auditPanel");
const auditMatchSummary = document.getElementById("auditMatchSummary");
const usageTableMeta = document.getElementById("usageTableMeta");
const usageTableBody = document.getElementById("usageTableBody");
const runStatusBanner = document.getElementById("runStatusBanner");
const providerDirectoryOverview = document.getElementById("providerDirectoryOverview");
const providerDirectoryPage = document.getElementById("providerDirectoryPage");
const overviewCloudChoices = document.getElementById("overviewCloudChoices");
const overviewPopularTests = document.getElementById("overviewPopularTests");
const overviewSelectedTestCard = document.getElementById("overviewSelectedTestCard");
const overviewResultPreview = document.getElementById("overviewResultPreview");
const apiExplorerRequest = document.getElementById("apiExplorerRequest");
const apiExplorerResponse = document.getElementById("apiExplorerResponse");
const apiExplorerStatus = document.getElementById("apiExplorerStatus");
const apiExplorerLatency = document.getElementById("apiExplorerLatency");
const apiExplorerMethod = document.getElementById("apiExplorerMethod");
const apiExplorerPath = document.getElementById("apiExplorerPath");
const apiExplorerSendButtons = Array.from(document.querySelectorAll("[data-api-explorer-send]"));
const rawJsonDownload = document.getElementById("rawJsonDownload");
const quickRunDemoSet = document.getElementById("quickRunDemoSet");
const quickRunDemoSetSecondary = document.getElementById("quickRunDemoSetSecondary");
const overviewRunDemoSet = document.getElementById("overviewRunDemoSet");
const capturedCloudFilter = document.getElementById("capturedCloudFilter");
const capturedServiceFilter = document.getElementById("capturedServiceFilter");
const capturedRangeFilter = document.getElementById("capturedRangeFilter");
const capturedSearch = document.getElementById("capturedSearch");
const applyCapturedFilters = document.getElementById("applyCapturedFilters");
const exportCapturedRows = document.getElementById("exportCapturedRows");
const simulatorProviderGrid = document.getElementById("simulatorProviderGrid");
const simulatorRunSelected = document.getElementById("simulatorRunSelected");
const simulatorOutput = document.getElementById("simulatorOutput");
const pageSections = Array.from(document.querySelectorAll(".workspace-page"));
const navPageLinks = Array.from(document.querySelectorAll("[data-nav-page]"));
const IS_STATIC_PREVIEW =
  window.location.protocol === "file:" ||
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1" ||
  window.location.hostname.endsWith("oraclecloud.com") ||
  window.location.search.includes("static=1");
const API_BASE = IS_STATIC_PREVIEW ? "" : "";
const DEMO_VISIBLE_PROVIDERS = ["AWS", "GCP", "AZURE"];
const DETAIL_PAGES = [
  { id: "captured", label: "Captured rows" },
  { id: "audit", label: "Audit trail" },
  { id: "raw", label: "Raw JSON" }
];
const PAGE_IDS = new Set(pageSections.map((section) => section.dataset.page));
const DETAIL_PAGE_MAP = {
  captured: "captured-rows",
  audit: "audit-trail",
  raw: "raw-json"
};

function pageFromHash() {
  return window.location.hash.replace(/^#\/?/, "");
}

const state = {
  models: [],
  selectedProvider: null,
  selectedScenarioId: null,
  lastRun: null,
  lastRunScenarioId: null,
  lastRunProvider: null,
  auditEvents: [],
  capturedRows: [],
  capturedRowsLoaded: false,
  capturedRowsLoading: false,
  capturedRowsError: "",
  apiExplorerSending: false,
  capturedFilters: {
    cloud: "All clouds",
    service: "All services",
    range: "Last 7 days",
    search: ""
  },
  loadingScenarioId: null,
  runningAll: false,
  simulatorProvider: "AWS",
  activePage: PAGE_IDS.has(pageFromHash()) ? pageFromHash() : "overview"
};

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

const LOCAL_PREVIEW_DATA = {
  overview: {
    collectors: [
      {
        provider: "AWS",
        collectorUrl: "https://collector-aws.cloudsight.dargio.in",
        serviceFamilies: ["S3", "Lambda", "EC2 + EBS", "RDS", "API Gateway", "CloudFront", "DynamoDB", "SQS + SNS"],
        liveProviderReady: true,
        liveProviderCalls: "Selected provider-style demo is configured for this collector.",
        executionMode: "collector-replay + optional live-provider-call"
      },
      {
        provider: "GCP",
        collectorUrl: "https://collector-gcp.cloudsight.dargio.in",
        serviceFamilies: ["Cloud Storage", "Gemini", "Vision", "Cloud Run", "GKE runtime", "BigQuery", "Pub/Sub"],
        liveProviderReady: true,
        liveProviderCalls: "Selected provider-style demo is configured for this collector.",
        executionMode: "collector-replay + optional live-provider-call"
      },
      {
        provider: "AZURE",
        collectorUrl: "https://collector-azure.cloudsight.dargio.in",
        serviceFamilies: ["Blob Storage", "VM", "Functions", "Azure OpenAI", "Azure SQL", "Cosmos DB"],
        liveProviderReady: true,
        liveProviderCalls: "Selected provider-style demo is configured for this collector.",
        executionMode: "collector-replay + optional live-provider-call"
      }
    ],
    coverage: {
      liveProviderScenarioCount: 3,
      modeledScenarioCount: 24,
      catalogFamilyCount: 33,
      providerCount: 3
    },
    cloudSight: {
      auth: "CONNECTED",
      readbackMode: "LIVE",
      connections: {
        summary: {
          readinessScore: 93,
          providersConnected: 3,
          activeConnections: 3,
          totalConnections: 3,
          validatedConnections: 3
        },
        collectorSummary: {
          totalCollectors: 4,
          collectorsWithIssuedCredentials: 4,
          eventsReceived: 1363,
          healthyCollectors: 4,
          providersWithCollectors: 3,
          batchesReceived: 151,
          staleCollectors: 0,
          automaticCoverage: 100,
          optionalApiFallback: true,
          collectorsNeedingSetup: 0
        }
      },
      dashboardOverview: {
        currentSpend: 126430.24,
        totalRequests: 1240000,
        avgCost: 0.1024,
        activeServices: 142,
        topService: "Amazon EC2",
        topServiceShare: 24.7
      },
      usageSummary: {
        totalRequests: 1240000,
        totalCost: 126430.24,
        avgCost: 0.1024
      },
      message: "Live preview dataset loaded. This view mirrors the intended production workflow for design review."
    }
  },
  liveSetup: [
    {
      provider: "AWS",
      selectedService: "S3 PutObject",
      configured: true,
      resources: { bucket: "cs-playground-bucket", region: "us-east-1" }
    },
    {
      provider: "GCP",
      selectedService: "Cloud Storage object upload",
      configured: true,
      resources: { bucket: "cs-playground-bucket", credentialSource: "file" }
    },
    {
      provider: "AZURE",
      selectedService: "Blob Storage block blob upload",
      configured: true,
      resources: { containerSas: "Configured" }
    }
  ],
  catalogs: [
    {
      provider: "AWS",
      serviceFamilies: [
        { name: "S3", selectedLiveCall: true, status: "collector-ready" },
        { name: "Lambda", selectedLiveCall: false, status: "collector-ready" },
        { name: "EC2", selectedLiveCall: false, status: "collector-ready" },
        { name: "EBS", selectedLiveCall: false, status: "collector-ready" },
        { name: "RDS", selectedLiveCall: false, status: "collector-ready" },
        { name: "API Gateway", selectedLiveCall: false, status: "collector-ready" },
        { name: "CloudFront", selectedLiveCall: false, status: "collector-ready" },
        { name: "DynamoDB", selectedLiveCall: false, status: "collector-ready" }
      ]
    },
    {
      provider: "GCP",
      serviceFamilies: [
        { name: "Cloud Storage", selectedLiveCall: true, status: "collector-ready" },
        { name: "Gemini", selectedLiveCall: false, status: "collector-ready" },
        { name: "Vision", selectedLiveCall: false, status: "collector-ready" },
        { name: "Cloud Run", selectedLiveCall: false, status: "collector-ready" },
        { name: "GKE", selectedLiveCall: false, status: "collector-ready" },
        { name: "BigQuery", selectedLiveCall: false, status: "collector-ready" },
        { name: "Pub/Sub", selectedLiveCall: false, status: "collector-ready" }
      ]
    },
    {
      provider: "AZURE",
      serviceFamilies: [
        { name: "Blob Storage", selectedLiveCall: true, status: "collector-ready" },
        { name: "VM", selectedLiveCall: false, status: "collector-ready" },
        { name: "Functions", selectedLiveCall: false, status: "collector-ready" },
        { name: "Azure OpenAI", selectedLiveCall: false, status: "collector-ready" },
        { name: "Azure SQL", selectedLiveCall: false, status: "collector-ready" },
        { name: "Cosmos DB", selectedLiveCall: false, status: "collector-ready" },
        { name: "Bandwidth", selectedLiveCall: false, status: "collector-ready" }
      ]
    }
  ],
  scenarios: [
    { id: "aws-s3-live", provider: "AWS", title: "Live S3 PutObject", serviceFamily: "S3", primaryEndpoint: "storage.objects.insert", secondaryEndpoint: "storage.objects.get", collectorUrl: "https://collector-aws.cloudsight.dargio.in", signalType: "Provider call", executionMode: "live-provider-call", realCloudReady: true, realCloudNote: "Simulates a tiny S3 object event with bundled demo data, then forwards the matching collector payload." },
    { id: "aws-ec2", provider: "AWS", title: "List EC2 instances", serviceFamily: "EC2", primaryEndpoint: "ec2:DescribeInstances", secondaryEndpoint: "ec2:DescribeVolumes", collectorUrl: "https://collector-aws.cloudsight.dargio.in", signalType: "Collector replay", executionMode: "collector-replay", realCloudReady: false, realCloudNote: "Uses a safe EC2-style metric summary through the collector." },
    { id: "gcp-storage-live", provider: "GCP", title: "Cloud Storage upload", serviceFamily: "Cloud Storage", primaryEndpoint: "storage.objects.insert", secondaryEndpoint: "storage.objects.get", collectorUrl: "https://collector-gcp.cloudsight.dargio.in", signalType: "Provider call", executionMode: "live-provider-call", realCloudReady: true, realCloudNote: "Simulates a tiny GCS object event with bundled demo data, then forwards the matching collector payload." },
    { id: "gcp-bigquery", provider: "GCP", title: "BigQuery query", serviceFamily: "BigQuery", primaryEndpoint: "jobs.insert", secondaryEndpoint: "tables.get", collectorUrl: "https://collector-gcp.cloudsight.dargio.in", signalType: "Collector replay", executionMode: "collector-replay", realCloudReady: false, realCloudNote: "Uses a BigQuery job summary through the collector." },
    { id: "azure-blob-live", provider: "AZURE", title: "Blob upload", serviceFamily: "Blob Storage", primaryEndpoint: "PutBlob", secondaryEndpoint: "GetBlob", collectorUrl: "https://collector-azure.cloudsight.dargio.in", signalType: "Provider call", executionMode: "live-provider-call", realCloudReady: true, realCloudNote: "Simulates a tiny Azure Blob event with bundled demo data, then forwards the matching collector payload." },
    { id: "azure-vm", provider: "AZURE", title: "VM compute summary", serviceFamily: "VM", primaryEndpoint: "vm-core-hour", secondaryEndpoint: "vm-memory-gb-hour", collectorUrl: "https://collector-azure.cloudsight.dargio.in", signalType: "Collector replay", executionMode: "collector-replay", realCloudReady: false, realCloudNote: "Uses VM summaries through the collector." }
  ],
  capturedRows: {
    status: "SUCCESS",
    page: 0,
    size: 5,
    count: 5,
    rows: [
      { timestamp: "May 21, 2025 2:41:21 PM", service: "Cloud Storage (GCP)", inputEndpoint: "storage.objects.insert", outputEndpoint: "storage.objects.get", inputUnits: 1, outputUnits: 0, calculatedCost: "$0.0004", bucket: "cs-playground-bucket / test-file-1716302981.txt" },
      { timestamp: "May 21, 2025 2:36:12 PM", service: "EC2", inputEndpoint: "ec2:DescribeInstances", outputEndpoint: "ec2:DescribeVolumes", inputUnits: 1, outputUnits: 0, calculatedCost: "$0.0012", bucket: "—" },
      { timestamp: "May 21, 2025 2:24:45 PM", service: "Blob Storage", inputEndpoint: "PutBlob", outputEndpoint: "GetBlob", inputUnits: 1, outputUnits: 0, calculatedCost: "$0.0003", bucket: "cs-playground-container / test-file.txt" },
      { timestamp: "May 21, 2025 2:20:11 PM", service: "BigQuery", inputEndpoint: "jobs.insert", outputEndpoint: "tables.get", inputUnits: 1, outputUnits: 0, calculatedCost: "$0.0021", bucket: "cs-playground/dataset.table" }
    ]
  },
  audit: [
    { runId: "preview-gcp-live-1", method: "POST", url: "https://storage.googleapis.com/upload/storage/v1/b/cs-playground-bucket/o", responseStatus: 200, provider: "GCP", serviceFamily: "Cloud Storage", primaryEndpoint: "storage.objects.insert", recordedAt: "2:41:18 PM" },
    { runId: "preview-gcp-live-1", method: "POST", url: "https://collector-gcp.cloudsight.dargio.in/events", responseStatus: 200, provider: "GCP", serviceFamily: "Cloud Storage", primaryEndpoint: "storage.objects.insert", recordedAt: "2:41:19 PM" },
    { runId: "preview-gcp-live-1", method: "POST", url: "https://api.cloudsight.dargio.in/api/collector/events", responseStatus: 200, provider: "GCP", serviceFamily: "Cloud Storage", primaryEndpoint: "storage.objects.insert", recordedAt: "2:41:20 PM" },
    { runId: "preview-gcp-live-1", method: "GET", url: "https://api.cloudsight.dargio.in/api/usage/logs", responseStatus: 200, provider: "GCP", serviceFamily: "Cloud Storage", primaryEndpoint: "storage.objects.insert", recordedAt: "2:41:20 PM" },
    { runId: "preview-gcp-live-1", method: "GET", url: "https://api.cloudsight.dargio.in/api/dashboard/overview", responseStatus: 200, provider: "GCP", serviceFamily: "Cloud Storage", primaryEndpoint: "storage.objects.insert", recordedAt: "2:41:21 PM" }
  ]
};

function clonePreview(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildPreviewResult(scenario) {
  const isGcp = scenario.provider === "GCP";
  const isAws = scenario.provider === "AWS";
  const resource = isGcp
    ? { bucket: "cs-playground-bucket", object: "test-file-1716302981.txt" }
    : isAws
      ? { bucket: "cs-playground-bucket", key: "live/aws/test-file-1716302981.txt" }
      : { container: "cs-playground-container", blob: "test-file.txt" };

  const row = {
    timestamp: "2025-05-21T14:41:21Z",
    service: scenario.provider === "GCP" ? "Cloud Storage (GCP)" : scenario.serviceFamily,
    inputEndpoint: scenario.primaryEndpoint,
    outputEndpoint: scenario.secondaryEndpoint,
    inputUnits: 1,
    outputUnits: 0,
    calculatedCost: scenario.provider === "AWS" ? "0.0012" : scenario.provider === "AZURE" ? "0.0003" : "0.0004",
    sourceType: scenario.executionMode === "live-provider-call" ? "LIVE_API" : "COLLECTOR_REPLAY",
    sourceReference: Object.values(resource).join(" / "),
    ingestionMode: "COLLECTOR"
  };

  return {
    syntheticPreview: true,
    runId: scenario.provider === "GCP" ? "preview-gcp-live-1" : `${scenario.provider.toLowerCase()}-preview-run`,
    status: "SUCCESS",
    liveCall: {
      status: scenario.executionMode === "live-provider-call" ? "SUCCESS" : "SKIPPED",
      resource
    },
    dispatch: {
      status: "SUCCESS",
      collectorUrl: scenario.collectorUrl,
      result: {
        deliveryMode: "COLLECTOR_USAGE_RELAY",
        response: {
          stored: 1,
          results: [row]
        }
      }
    },
    verification: {
      status: "SUCCESS",
      fallback: false,
      matchedLogs: [row],
      latestLog: row
    }
  };
}

function localPreviewResponse(url) {
  const requestUrl = new URL(url, "https://poc.cloudsight.dargio.in");
  const path = requestUrl.pathname;

  if (path === "/demo/overview") {
    return clonePreview(LOCAL_PREVIEW_DATA.overview);
  }
  if (path === "/demo/scenarios") {
    return clonePreview(LOCAL_PREVIEW_DATA.scenarios);
  }
  if (path === "/demo/live/setup") {
    return clonePreview(LOCAL_PREVIEW_DATA.liveSetup);
  }
  if (path === "/demo/catalogs") {
    return clonePreview(LOCAL_PREVIEW_DATA.catalogs);
  }
  if (path === "/demo/audit") {
    return clonePreview(LOCAL_PREVIEW_DATA.audit);
  }
  if (path === "/demo/captured-rows") {
    return clonePreview(LOCAL_PREVIEW_DATA.capturedRows);
  }
  if (path.startsWith("/demo/live/providers/") && path.endsWith("/run")) {
    const provider = path.split("/")[4];
    const scenario = LOCAL_PREVIEW_DATA.scenarios.find((item) => item.provider === provider && item.executionMode === "live-provider-call");
    return clonePreview(buildPreviewResult(scenario || LOCAL_PREVIEW_DATA.scenarios[0]));
  }
  if (path.startsWith("/demo/scenarios/") && path.endsWith("/run")) {
    const scenarioId = path.split("/")[3];
    const scenario = LOCAL_PREVIEW_DATA.scenarios.find((item) => item.id === scenarioId);
    return clonePreview(buildPreviewResult(scenario || LOCAL_PREVIEW_DATA.scenarios[0]));
  }

  throw new Error(`No local preview response registered for ${path}`);
}

document.getElementById("refreshOverview").addEventListener("click", loadAll);
document.getElementById("refreshAudit").addEventListener("click", downloadAuditLog);
document.getElementById("runRealtime").addEventListener("click", () => runRealtime());
if (overviewRunDemoSet) {
  overviewRunDemoSet.addEventListener("click", () => runRealtime());
}
if (quickRunDemoSet) {
  quickRunDemoSet.addEventListener("click", () => runSelected({ keepPage: true }));
}
if (quickRunDemoSetSecondary) {
  quickRunDemoSetSecondary.addEventListener("click", () => runRealtime());
}
runSelectedScenario.addEventListener("click", () => runSelected());
if (capturedCloudFilter) {
  capturedCloudFilter.addEventListener("change", () => updateCapturedFilters());
}
if (capturedServiceFilter) {
  capturedServiceFilter.addEventListener("change", () => updateCapturedFilters());
}
if (capturedRangeFilter) {
  capturedRangeFilter.addEventListener("change", () => updateCapturedFilters());
}
if (capturedSearch) {
  capturedSearch.addEventListener("input", () => updateCapturedFilters({ deferRemoteRefresh: true }));
  capturedSearch.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      updateCapturedFilters();
    }
  });
}
if (applyCapturedFilters) {
  applyCapturedFilters.addEventListener("click", () => updateCapturedFilters());
}
if (exportCapturedRows) {
  exportCapturedRows.addEventListener("click", () => exportVisibleCapturedRows());
}
apiExplorerSendButtons.forEach((button) => {
  button.addEventListener("click", () => sendApiExplorerRequest());
});
if (apiExplorerPath) {
  apiExplorerPath.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      sendApiExplorerRequest();
    }
  });
}
if (rawJsonDownload) {
  rawJsonDownload.addEventListener("click", () => downloadRawJsonPayload());
}
if (simulatorProviderGrid) {
  simulatorProviderGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-simulator-provider]");
    if (!button) {
      return;
    }
    state.simulatorProvider = button.dataset.simulatorProvider || "AWS";
    renderSimulatorSelection();
  });
}
if (simulatorRunSelected) {
  simulatorRunSelected.addEventListener("click", () => runNoChargeSimulator());
}

async function json(url, options) {
  if (IS_STATIC_PREVIEW) {
    return localPreviewResponse(url);
  }
  const response = await fetch(`${API_BASE}${url}`, options);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status} ${text || response.statusText}`);
  }
  return response.json();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderSimulatorSelection() {
  if (!simulatorProviderGrid) {
    return;
  }
  Array.from(simulatorProviderGrid.querySelectorAll("[data-simulator-provider]")).forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.simulatorProvider === state.simulatorProvider);
  });
}

function simulatorScenarioFor(provider) {
  const normalized = String(provider || "AWS").toUpperCase();
  const preferred = {
    AWS: ["aws-ec2-ebs", "aws-s3", "aws-api-gateway", "aws-s3-live"],
    GCP: ["gcp-storage", "gcp-bigquery", "gcp-cloud-run", "gcp-storage-live"],
    AZURE: ["azure-blob", "azure-vm", "azure-functions", "azure-blob-live"],
    OPENAI: ["openai-usage"]
  }[normalized] || [];
  const all = state.models.flatMap(model=>[model.liveScenario,...model.serviceScenarios].filter(Boolean)).filter(scenario=>scenario.provider===normalized&&scenario.executionMode==="collector-replay");
  return preferred.map(id=>all.find(scenario=>scenario.id===id)).find(Boolean)||all[0]||null;
}

async function runNoChargeSimulator() {
  const scenario = simulatorScenarioFor(state.simulatorProvider);
  if (!simulatorOutput) return;
  if (!scenario) { simulatorOutput.textContent="No no-charge collector replay is available for this provider."; return; }

  const previousProvider = state.selectedProvider;
  const previousScenarioId = state.selectedScenarioId;
  state.selectedProvider = scenario.provider;
  state.selectedScenarioId = scenario.id;
  state.lastRun=null; state.lastRunScenarioId=null; state.lastRunProvider=null;
  simulatorRunSelected.disabled = true;
  simulatorRunSelected.textContent = "Running proof...";
  simulatorOutput.textContent = `Running ${scenario.provider} ${scenario.serviceFamily} replay through CloudSight only...`;

  try {
    const result = await json(`/demo/scenarios/${scenario.id}/run?verify=true`, { method: "POST" });
    rememberRun(result, scenario);
    await loadCapturedRows({ force: true });
    await loadAudit();
    renderOverviewResultPreview();
    renderApiExplorer(result, scenario);
    simulatorOutput.textContent = JSON.stringify({
      noCharge: true,
      providerApisCalled: 0,
      scenario: {
        id: scenario.id,
        provider: scenario.provider,
        serviceFamily: scenario.serviceFamily,
        endpoint: scenario.primaryEndpoint
      },
      result: {
        status: result.status || result.dispatch?.status || "UNKNOWN",
        runId: result.runId,
        stored: confirmedStored(result),
        verification: verificationLabel(result)
      },
      inspectNext: ["Captured Rows", "Raw JSON", "Audit Trail", "API Explorer", "Main app /status"]
    }, null, 2);
  } catch (error) {
    state.selectedProvider = previousProvider;
    state.selectedScenarioId = previousScenarioId;
    simulatorOutput.textContent = error.stack || String(error);
  } finally {
    simulatorRunSelected.disabled = false;
    simulatorRunSelected.textContent = "Run no-charge proof";
    syncScenarioSurfaces({ resetBanner: false });
    renderSimulatorSelection();
  }
}

function formatCount(value) {
  if(value===null||value===undefined||value==="")return "—";
  const number=Number(value);return Number.isFinite(number)?number.toLocaleString():String(value);
}

function providerLogoMarkup(provider) {
  if (provider === "AWS") {
    return '<span class="provider-logo aws-logo">aws</span>';
  }
  if (provider === "GCP") {
    return '<span class="provider-logo gcp-logo">G</span>';
  }
  if (provider === "AZURE") {
    return '<span class="provider-logo azure-logo">A</span>';
  }
  return '<span class="provider-logo">C</span>';
}

function providerLabel(provider) {
  return provider === "AZURE" ? "Azure" : provider;
}

function safeHttpUrl(value) {
  // Only absolute web URLs without embedded credentials become clickable.
  if (typeof value !== "string" || !/^https?:\/\//i.test(value) || /[\u0000-\u001f\u007f]/u.test(value)) return null;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function collectorEndpointMarkup(value) {
  const url = safeHttpUrl(value);
  return url ? `<a class="meta-item-value is-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(shortUrl(url))}</a>`
    : `<span class="meta-item-value">Collector URL unavailable</span>`;
}

function shortUrl(value) {
  try {
    const url = new URL(String(value));
    return `${url.hostname}${url.pathname === "/" ? "" : url.pathname}`;
  } catch (error) {
    return String(value ?? "—");
  }
}

function renderResponseTabs() {
  responseTabBar.innerHTML = DETAIL_PAGES.map((tab) => {
    const pageId = DETAIL_PAGE_MAP[tab.id];
    return `
      <button
        class="response-tab ${state.activePage === pageId ? "active" : ""}"
        data-nav-page="${pageId}"
        type="button"
      >
        ${escapeHtml(tab.label)}
      </button>
    `;
  }).join("");

  responseTabBar.querySelectorAll("[data-nav-page]").forEach((button) => {
    button.addEventListener("click", () => {
      setActivePage(button.dataset.navPage);
    });
  });
}

function syncActivePage() {
  pageSections.forEach((section) => {
    const isActive = section.dataset.page === state.activePage;
    section.classList.toggle("is-active", isActive);
    section.hidden = !isActive;
  });

  navPageLinks.forEach((link) => {
    link.classList.toggle("active", link.dataset.navPage === state.activePage);
  });

  renderResponseTabs();
}

function setActivePage(nextPage, options = {}) {
  if (!PAGE_IDS.has(nextPage)) {
    return;
  }

  state.activePage = nextPage;
  syncActivePage();

  if (!options.skipHashUpdate) {
    window.history.replaceState(null, "", `#${nextPage}`);
  }

  if (!options.skipScroll) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (nextPage === "captured-rows") {
    loadCapturedRows();
  }
}

function bindPageNavigation() {
  navPageLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const nextPage = link.dataset.navPage;
      if (!nextPage) {
        return;
      }
      event.preventDefault();
      setActivePage(nextPage);
    });
  });

  window.addEventListener("hashchange", () => {
    const nextPage = pageFromHash();
    if (PAGE_IDS.has(nextPage)) {
      setActivePage(nextPage, { skipHashUpdate: true, skipScroll: true });
    }
  });
}

function summaryCards(overview) {
  const collectors = overview.cloudSight?.connections?.collectorSummary || {};
  const visibleModels = state.models.length ? state.models : buildModels({
    overview,
    scenarios: [],
    liveSetup: overview.liveSetup || [],
    catalogs: []
  });
  const modeledTests = overview.coverage?.modeledScenarioCount
    ?? visibleModels.reduce((sum, model) => sum + (model.liveScenario ? 1 : 0) + model.serviceScenarios.length, 0);
  const liveReadyClouds = visibleModels.filter((model) => model.setup.configured).length;
  return [
    ["Demo clouds", visibleModels.length || DEMO_VISIBLE_PROVIDERS.length],
    ["Demo tests", modeledTests || 0],
    ["Healthy collectors", collectors.healthyCollectors ?? "—"],
    ["Live-ready clouds", liveReadyClouds]
  ];
}

function renderHeroStats(overview) {
  const helperMap = {
    "Demo clouds": "AWS, GCP, Azure",
    "Demo tests": "ready to run",
    "Healthy collectors": "live & ready",
    "Live-ready clouds": "ready for proof"
  };

  heroStats.innerHTML = summaryCards(overview).map(([label, value]) => `
    <div class="stat-card">
      <div class="label">${label}</div>
      <div class="value">
        ${escapeHtml(formatCount(value))}
        ${label === "Demo clouds" ? '<span class="metric-provider-row"><span class="provider-logo aws-logo">aws</span><span class="provider-logo gcp-logo">G</span><span class="provider-logo azure-logo">A</span></span>' : ""}
      </div>
      <div class="stat-helper">${escapeHtml(helperMap[label] || "")}</div>
    </div>
  `).join("");
}

function buildModels({ overview, scenarios, liveSetup, catalogs }) {
  return (overview.collectors || [])
    .filter((collector) => DEMO_VISIBLE_PROVIDERS.includes(collector.provider))
    .sort((left, right) => DEMO_VISIBLE_PROVIDERS.indexOf(left.provider) - DEMO_VISIBLE_PROVIDERS.indexOf(right.provider))
    .map((collector) => {
    const provider = collector.provider;
    const setup = (liveSetup || []).find((item) => item.provider === provider) || {};
    const catalog = (catalogs || []).find((item) => item.provider === provider) || {};
    const providerScenarios = (scenarios || []).filter((item) => item.provider === provider);
    const liveScenario = providerScenarios.find((item) => item.executionMode === "live-provider-call") || null;
    const serviceScenarios = providerScenarios.filter((item) => item.executionMode !== "live-provider-call");
    return {
      provider,
      collector,
      setup,
      catalog,
      liveScenario,
      serviceScenarios
    };
  });
}

function statusLabel(configured, selectedService) {
  return configured ? `Live ready: ${selectedService}` : "Collector-ready only";
}

function findScenarioModel(scenarioId) {
  return state.models.find((model) =>
    [model.liveScenario, ...model.serviceScenarios]
      .filter(Boolean)
      .some((scenario) => scenario.id === scenarioId)
  ) || null;
}

function scenariosForModel(model) {
  return [model?.liveScenario, ...(model?.serviceScenarios || [])].filter(Boolean);
}

function selectProvider(provider, options = {}) {
  if (!state.models.some((model) => model.provider === provider)) {
    return;
  }
  state.selectedProvider = provider;
  const model = getSelectedModel();
  const currentIsValid = scenariosForModel(model).some((scenario) => scenario.id === state.selectedScenarioId);
  if (!currentIsValid || options.preferLive) {
    state.selectedScenarioId = model?.liveScenario?.id || model?.serviceScenarios?.[0]?.id || null;
  }
  syncScenarioSurfaces({ resetBanner: options.resetBanner !== false });
}

function selectScenario(scenarioId, options = {}) {
  const model = findScenarioModel(scenarioId);
  if (!model) {
    return;
  }
  state.selectedProvider = model.provider;
  state.selectedScenarioId = scenarioId;
  syncScenarioSurfaces({ resetBanner: options.resetBanner !== false });
}

function resultScenarioId(result) {
  return result?.scenario?.id || state.lastRunScenarioId || null;
}

function resultProvider(result) {
  return result?.scenario?.provider || result?.provider || state.lastRunProvider || null;
}

function currentScenarioResult(scenario = getSelectedScenario()) {
  if (!state.lastRun || !scenario) {
    return null;
  }
  const runScenarioId = resultScenarioId(state.lastRun);
  const runProvider = resultProvider(state.lastRun);
  if (runScenarioId && runScenarioId !== scenario.id) {
    return null;
  }
  if (runProvider && runProvider !== scenario.provider) {
    return null;
  }
  return state.lastRun;
}

function rememberRun(result, scenario) {
  state.lastRun = result;
  state.lastRunScenarioId = result?.scenario?.id || scenario?.id || null;
  state.lastRunProvider = result?.scenario?.provider || scenario?.provider || result?.provider || null;
}

function syncScenarioSurfaces(options = {}) {
  renderOverviewCloudChoices();
  renderOverviewPopularTests();
  renderOverviewSelectedProof();
  renderOverviewResultPreview();
  renderProviderTabs();
  renderSelectedProvider();
  renderSelectedScenario(options);
}

function renderProviderTabs() {
  providerTabs.innerHTML = state.models.map((model) => `
    <button class="provider-tab ${model.provider === state.selectedProvider ? "active" : ""}" data-provider-tab="${escapeHtml(model.provider)}">
      ${providerLogoMarkup(model.provider)}
      ${escapeHtml(providerLabel(model.provider))}
    </button>
  `).join("");

  providerTabs.querySelectorAll("[data-provider-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      selectProvider(button.dataset.providerTab, { preferLive: true });
    });
  });
}

function getSelectedModel() {
  return state.models.find((model) => model.provider === state.selectedProvider) || null;
}

function getSelectedScenario() {
  const model = getSelectedModel();
  if (!model) {
    return null;
  }
  return [model.liveScenario, ...model.serviceScenarios].find((scenario) => scenario?.id === state.selectedScenarioId) || model.liveScenario || model.serviceScenarios[0] || null;
}

function renderSelectedProvider() {
  const model = getSelectedModel();
  if (!model) {
    return;
  }

  selectedProviderTitle.textContent = getSelectedScenario()?.serviceFamily || model.provider;
  selectedProviderStatus.textContent = statusLabel(Boolean(model.setup.configured), model.setup.selectedService || "selected safe proof");
  selectedProviderStatus.className = `status-chip ${model.setup.configured ? "status-ok" : "status-warn"}`;
  selectedProviderSummary.textContent = model.setup.configured
    ? `A live provider test is configured; provider calls may incur charges. Independent readback is separate from its ingestion receipt.`
    : `Check the available collector replay tests using bundled sample data.`;

  const familyCount = (model.catalog.serviceFamilies || []).length;
  selectedProviderMeta.innerHTML = `
    <div class="meta-item">
      <div class="meta-item-label">Live proof</div>
      <div class="meta-item-value">${escapeHtml(model.setup.selectedService || "Not configured")}</div>
    </div>
    <div class="meta-item">
      <div class="meta-item-label">Modeled families</div>
      <div class="meta-item-value">${escapeHtml(String(familyCount))}</div>
    </div>
    <div class="meta-item">
      <div class="meta-item-label">Collector endpoint</div>
      ${collectorEndpointMarkup(model.collector.collectorUrl)}
    </div>
  `;

  scenarioList.innerHTML = [model.liveScenario, ...model.serviceScenarios].filter(Boolean).map((scenario) => `
    <button class="service-button ${scenario.id === state.selectedScenarioId ? "active" : ""} ${scenario.id === state.loadingScenarioId ? "is-running" : ""}" data-scenario-select="${escapeHtml(scenario.id)}">
      <div class="service-title-row">
        <strong>${escapeHtml(scenario.serviceFamily)}</strong>
        <span class="pill ${scenario.id === state.loadingScenarioId ? "pill-running" : scenario.executionMode === "live-provider-call" ? "pill-ok" : ""}">
          ${escapeHtml(scenario.id === state.loadingScenarioId ? "running" : scenario.executionMode === "live-provider-call" ? "live" : "collector")}
        </span>
      </div>
      <div class="service-caption">${escapeHtml(scenario.title)}</div>
    </button>
  `).join("");

  scenarioList.querySelectorAll("[data-scenario-select]").forEach((button) => {
    button.addEventListener("click", () => {
      selectScenario(button.dataset.scenarioSelect);
    });
  });
}

function renderSelectedScenario(options = {}) {
  const scenario = getSelectedScenario();
  const model = getSelectedModel();
  if (!scenario || !model) {
    return;
  }

  selectedScenarioTitle.textContent = scenario.title;
  selectedScenarioSummary.textContent = scenario.realCloudNote || `Runs the ${scenario.serviceFamily} scenario through the ${model.provider} collector.`;
  selectedScenarioBadges.innerHTML = `
    <span class="pill">${escapeHtml(model.provider)}</span>
    <span class="pill">${escapeHtml(scenario.primaryEndpoint)}</span>
    <span class="pill">${escapeHtml(scenario.signalType)}</span>
    <span class="pill ${scenario.executionMode === "live-provider-call" ? "pill-ok" : ""}">${escapeHtml(scenario.executionMode)}</span>
  `;

  runSelectedScenario.disabled = scenario.executionMode === "live-provider-call" && !model.setup.configured;
  const isRunning = state.loadingScenarioId === scenario.id;
  runSelectedScenario.disabled = isRunning || (scenario.executionMode === "live-provider-call" && !model.setup.configured);
  runSelectedScenario.textContent = isRunning
    ? (scenario.executionMode === "live-provider-call" ? "Running live…" : "Running collector…")
    : scenario.executionMode === "live-provider-call"
      ? (model.setup.configured ? "Run live + verify" : "Configure live credentials")
      : "Run collector test";

  const matchedResult = currentScenarioResult(scenario);
  renderFlowExplanation(scenario, matchedResult);
  renderResultSummary(matchedResult, scenario);
  renderResultNarrative(matchedResult, scenario);
  renderUsageTable(matchedResult, scenario);
  renderRunReadback(matchedResult, scenario);
  renderApiExplorer(matchedResult, scenario);
  if (resultPanel) {
    resultPanel.textContent = matchedResult
      ? JSON.stringify({ source: "current-run", run: matchedResult }, null, 2)
      : JSON.stringify(rawJsonPayload(), null, 2);
  }
  if (!matchedResult && !isRunning && !state.runningAll && options.resetBanner !== false) {
    setBanner(
      `Ready to run ${providerLabel(scenario.provider)} ${scenario.serviceFamily}.`,
      "idle"
    );
  }
}

function confirmedStored(result) {
  if(result?.syntheticPreview===true)return null;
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
    new Set(actual).size === count && expected.every(id => actual.includes(id)) &&
    receipt.every(row => { const candidate=matched.find(other=>other.id.toLowerCase()===row.id.toLowerCase());
      return candidate && ["service","inputEndpoint","outputEndpoint","collectorName","sourceType","sourceReference","regionCode","deploymentEnvironment","cloudAccountIdentifier","timestamp"].every(key=>row[key]==null||row[key]===candidate[key]); });
}

function evidenceMessage(result) {
  if(result?.syntheticPreview===true)return "Synthetic layout preview only; no provider call, storage or independent readback occurred.";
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
  if(result?.syntheticPreview===true)return {tone:"warn",text:evidenceMessage(result)};
  const stored = confirmedStored(result);
  const status = result?.dispatch?.status || result?.status || "UNKNOWN";
  if (independentlyVerified(result)) return {tone:"success", text:"Independent readback confirmed the current run."};
  if (stored !== null) return {tone:"warn", text:evidenceMessage(result)};
  if (["PENDING", "ACCEPTED", "RUNNING", "RATE_LIMITED", "DRY_RUN", "SKIPPED"].includes(status)) {
    return {tone:"warn", text:evidenceMessage(result)};
  }
  return {tone:"error", text:evidenceMessage(result)};
}

function verificationLabel(result) {
  if(result?.syntheticPreview===true)return "SYNTHETIC_PREVIEW";
  if (independentlyVerified(result)) return "INDEPENDENT_READBACK";
  const stored = confirmedStored(result);
  if (stored === 0) return "NO_NEW_ROWS";
  if (stored > 0) return "RECEIPT_ONLY";
  return "UNCONFIRMED";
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
        ? `${providerLabel(provider)} provider call succeeded. It is not billing verification.`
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

function renderFlowExplanation(scenario, result) {
  flowSteps.innerHTML = buildFlowItems(scenario, result).map((step) => `
    <li>
      <strong>${escapeHtml(step.title)}</strong>
      ${escapeHtml(step.body)}
    </li>
  `).join("");
}

function renderResultSummary(result, scenario) {
  const chips = [providerLabel(scenario.provider), scenario.serviceFamily];
  if (!result) chips.push(scenario.executionMode);
  else { const count=confirmedStored(result); chips.push(result.dispatch?.status || result.status || "UNKNOWN",verificationLabel(result));
    if (result.liveCall?.status) chips.push("live:"+result.liveCall.status);
    if(count!==null) chips.push("acknowledged:"+count);
  }
  resultSummary.innerHTML=chips.map(chip=>`<span class="pill ${chip==="INDEPENDENT_READBACK"?"pill-ok":""}">${escapeHtml(chip)}</span>`).join("");
}

function renderResultNarrative(result, scenario) {
  if (!result) {resultNarrative.innerHTML=`<div class="narrative-card"><strong>Ready to run</strong><p>Use the selected proof through the ${escapeHtml(providerLabel(scenario.provider))} flow.</p></div>`;return;}
  resultNarrative.innerHTML=`<div class="narrative-card"><strong>${escapeHtml(evidenceMessage(result))}</strong>
    <p>Live call: ${escapeHtml(result.liveCall?.status||"SKIPPED")}. Collector dispatch: ${escapeHtml(result.dispatch?.status||result.status||"UNKNOWN")}. Verification: ${escapeHtml(verificationLabel(result))}.${storedCountText(result)}</p></div>`;
}

function storedCountText(result) {
  const count=confirmedStored(result);
  return count===null?"":` Acknowledged newly stored rows: ${escapeHtml(String(count))}.`;
}

function rowsFromDispatch(result, scenario) {
  const rows=result?.dispatch?.result?.response?.results;
  if (!(confirmedStored(result)>0)||!Array.isArray(rows)||!rows.every(row=>["service","timestamp","inputEndpoint","outputEndpoint"].every(key=>typeof row?.[key]==="string"&&row[key].trim()))) return [];
  return rows.map(row=>({...row,evidence:"INGESTION_RECEIPT",status:"Receipt detail"}));
}
function rowsFromVerification(result, scenario) {
  return independentlyVerified(result)?result.verification.matchedLogs.map(row=>({...row,evidence:"INDEPENDENT_READBACK",status:"Independent readback"})):[];
}

function rowsForResult(result, scenario) {
  if(IS_STATIC_PREVIEW&&result?.syntheticPreview===true){const rows=result.dispatch?.result?.response?.results;return Array.isArray(rows)?rows.map(row=>({...row,status:"Synthetic sample",evidence:"SYNTHETIC_PREVIEW"})):[];}
  const verified=rowsFromVerification(result,scenario);
  return verified.length?verified:rowsFromDispatch(result,scenario);
}

function inferredProviderFromRow(row, scenario = {}) {
  const provider = row.provider || row.cloud || row.serviceProvider || row.sourceProvider || scenario.provider || "";
  const text = `${provider} ${row.service || ""} ${row.serviceFamily || ""} ${row.inputEndpoint || ""} ${row.outputEndpoint || ""}`.toUpperCase();
  if (text.includes("AZURE") || text.includes("BLOB") || text.includes("VM") || text.includes("COSMOS")) {
    return "AZURE";
  }
  if (text.includes("GCP") || text.includes("CLOUD STORAGE") || text.includes("BIGQUERY") || text.includes("GEMINI") || text.includes("PUBSUB")) {
    return "GCP";
  }
  if (text.includes("AWS") || text.includes("S3") || text.includes("EC2") || text.includes("LAMBDA") || text.includes("DYNAMO")) {
    return "AWS";
  }
  return provider || "Cloud";
}

function localPreviewRows(rows) {
  return (rows || []).map((row) => ({
    ...row,
    provider: row.provider || inferredProviderFromRow(row),
    status: "Synthetic sample"
  }));
}

function statusTone(status) {
  if (/SUCCESS/i.test(status || "")) {
    return "ok";
  }
  if (/RATE|WARN|SKIPPED/i.test(status || "")) {
    return "warn";
  }
  return "neutral";
}

function renderUsageTable(result, scenario) {
  if (state.activePage === "captured-rows") {
    renderCapturedRowsTable();
    return;
  }

  const readbackRows=rowsFromVerification(result,scenario);
  let rows=rowsForResult(result,scenario);
  const sample=IS_STATIC_PREVIEW&&(!result||result.syntheticPreview===true);
  if(sample&&!result)rows=localPreviewRows(LOCAL_PREVIEW_DATA.capturedRows.rows).slice(0,4);
  if (!rows.length) {
    usageTableMeta.textContent = result?evidenceMessage(result):`No captured usage rows are available yet for ${scenario?.primaryEndpoint || "this test"}.`;
    usageTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-table">Run a test and this table will highlight the latest CloudSight rows for the selected endpoint.</td>
      </tr>
    `;
    return;
  }

  usageTableMeta.textContent=sample?"Synthetic layout preview; not live data or current-run evidence."
    :readbackRows.length?"Independent CloudSight readback matched exact current-run receipt row IDs."
    :"Showing ingestion receipt details only; independent current-run readback is not confirmed.";
  usageTableBody.innerHTML = rows.map((row, index) => {
    const primary = row.inputEndpoint || row.primaryEndpoint || "—";
    const objectName = row.objectName || row.bucketObject || row.bucket || row.resourceName || row.outputEndpoint || row.secondaryEndpoint || "—";
    const units = `${formatCount(row.inputUnits ?? row.primaryUnits)} / ${formatCount(row.outputUnits ?? row.secondaryUnits)}`;
    const cost = row.calculatedCost ?? row.estimatedCost ?? row.totalCost ?? "—";
    const when = row.timestamp || row.createdAt || row.recordedAt || "—";
    const provider = inferredProviderFromRow(row, scenario);
    const status = sample?"Synthetic sample":row.status || row.dispatchStatus || "Usage record";
    const statusClass = /ERROR|FAIL/i.test(status) ? "status-error" : /WARN|PENDING|RATE/i.test(status) ? "status-warn" : "status-ok";
    return `
      <tr class="${index === 0 ? "usage-row-highlight" : ""}">
        <td>${escapeHtml(when)}</td>
        <td><span class="cloud-cell">${escapeHtml(provider)}</span></td>
        <td>${escapeHtml(row.service || row.serviceFamily || "—")}</td>
        <td><strong>${escapeHtml(primary)}</strong></td>
        <td><span class="usage-secondary">${escapeHtml(objectName)}</span></td>
        <td><span class="status-chip ${statusClass}">${escapeHtml(status)}</span></td>
        <td>${escapeHtml(units)}</td>
        <td>${escapeHtml(String(cost))}</td>
      </tr>
    `;
  }).join("");
}

function normalizeCapturedRows(rows) {
  return (rows || []).map((row) => ({
    ...row,
    provider: providerLabel(inferredProviderFromRow(row)),
    status: IS_STATIC_PREVIEW?"Synthetic sample":row.status || row.dispatchStatus || row.ingestionStatus || "Usage record"
  }));
}

function syncCapturedFilterControls() {
  if (capturedCloudFilter) capturedCloudFilter.value = state.capturedFilters.cloud;
  if (capturedServiceFilter) capturedServiceFilter.value = state.capturedFilters.service;
  if (capturedRangeFilter) capturedRangeFilter.value = state.capturedFilters.range;
  if (capturedSearch && capturedSearch.value !== state.capturedFilters.search) {
    capturedSearch.value = state.capturedFilters.search;
  }
}

function updateCapturedFilters(options = {}) {
  state.capturedFilters = {
    cloud: capturedCloudFilter?.value || "All clouds",
    service: capturedServiceFilter?.value || "All services",
    range: capturedRangeFilter?.value || "Last 7 days",
    search: capturedSearch?.value || ""
  };
  renderCapturedRowsTable();
  if (!options.deferRemoteRefresh && state.activePage === "captured-rows") {
    loadCapturedRows({ force: true });
  }
}

async function loadCapturedRows(options = {}) {
  if (state.capturedRowsLoading) {
    return;
  }
  if (state.capturedRowsLoaded && !options.force) {
    renderCapturedRowsTable();
    return;
  }

  state.capturedRowsLoading = true;
  state.capturedRowsError = "";
  renderCapturedRowsTable();

  try {
    if (IS_STATIC_PREVIEW) {
      state.capturedRows = normalizeCapturedRows(LOCAL_PREVIEW_DATA.capturedRows.rows);
    } else {
      const searchQuery = state.capturedFilters.search.trim();
      const query = new URLSearchParams({
        page: "0",
        size: "50"
      });
      if (searchQuery) {
        query.set("search", searchQuery);
      }
      const payload = await json(`/demo/captured-rows?${query.toString()}`);
      if(payload?.status!=="SUCCESS"||!Array.isArray(payload.rows)||payload.rows.some(row=>!row||typeof row!=="object"||Array.isArray(row)))throw Error(payload?.message||"CloudSight usage readback unavailable.");
      state.capturedRows = normalizeCapturedRows(payload.rows);
    }
    state.capturedRowsLoaded = true;
  } catch (error) {
    state.capturedRows = [];
    state.capturedRowsLoaded = false;
    state.capturedRowsError = error.message || String(error);
  } finally {
    state.capturedRowsLoading = false;
    renderCapturedRowsTable();
    renderRawJsonPanel();
    renderApiExplorer(currentScenarioResult(getSelectedScenario()), getSelectedScenario());
  }
}

function parseRowTime(row) {
  const raw = row.timestamp || row.createdAt || row.recordedAt || row.time;
  const parsed = Date.parse(raw || "");
  return Number.isFinite(parsed) ? parsed : null;
}

function daysForRange(range) {
  if (/24/.test(range || "")) {
    return 1;
  }
  if (/30/.test(range || "")) {
    return 30;
  }
  return 7;
}

function rowSearchText(row) {
  return [
    row.provider,
    row.cloud,
    row.service,
    row.serviceFamily,
    row.inputEndpoint,
    row.outputEndpoint,
    row.primaryEndpoint,
    row.secondaryEndpoint,
    row.bucket,
    row.bucketObject,
    row.objectName,
    row.resourceName,
    row.sourceReference,
    row.collectorName,
    row.status
  ].filter(Boolean).join(" ").toLowerCase();
}

function filteredCapturedRows() {
  const filters = state.capturedFilters;
  const cloud = (filters.cloud || "").toUpperCase();
  const service = (filters.service || "").toLowerCase();
  const search = (filters.search || "").trim().toLowerCase();
  const rangeDays = daysForRange(filters.range);
  const rangeStart = Date.now() - rangeDays * 24 * 60 * 60 * 1000;

  return normalizeCapturedRows(state.capturedRows).filter((row) => {
    const provider = inferredProviderFromRow(row).toUpperCase();
    if (cloud !== "ALL CLOUDS" && cloud !== provider) {
      return false;
    }
    if (service !== "all services" && !rowSearchText(row).includes(service)) {
      return false;
    }
    if (search && !rowSearchText(row).includes(search)) {
      return false;
    }
    if (!IS_STATIC_PREVIEW) {
      const timestamp = parseRowTime(row);
      if (timestamp && timestamp < rangeStart) {
        return false;
      }
    }
    return true;
  });
}

function renderCapturedRowsTable() {
  syncCapturedFilterControls();
  if (!usageTableBody || !usageTableMeta) {
    return;
  }

  if (!state.capturedRowsLoaded && !state.capturedRowsLoading && IS_STATIC_PREVIEW) {
    state.capturedRows = normalizeCapturedRows(LOCAL_PREVIEW_DATA.capturedRows.rows);
    state.capturedRowsLoaded = true;
  }

  const rows = filteredCapturedRows();
  if (state.capturedRowsLoading) {
    usageTableMeta.textContent = "Loading the latest stored CloudSight rows...";
  } else if (state.capturedRowsError && !rows.length) {
    usageTableMeta.textContent = `CloudSight rows are temporarily unavailable. ${state.capturedRowsError}`;
  } else if (state.capturedRowsError) {
    usageTableMeta.textContent = `CloudSight workspace refresh error: ${state.capturedRowsError}`;
  } else {
    usageTableMeta.textContent = IS_STATIC_PREVIEW?"Synthetic sample rows only — not live usage.":`Showing ${rows.length} of ${state.capturedRows.length} workspace usage records (not current-run verification).`;
  }

  if (!rows.length) {
    usageTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-table">No captured rows match the current filters. Run a proof or broaden the filter selection.</td>
      </tr>
    `;
    return;
  }

  usageTableBody.innerHTML = rows.map((row, index) => {
    const primary = row.inputEndpoint || row.primaryEndpoint || "—";
    const objectName = row.objectName || row.bucketObject || row.bucket || row.resourceName || row.sourceReference || row.outputEndpoint || row.secondaryEndpoint || "—";
    const units = `${formatCount(row.inputUnits ?? row.primaryUnits)} / ${formatCount(row.outputUnits ?? row.secondaryUnits)}`;
    const cost = row.calculatedCost ?? row.estimatedCost ?? row.totalCost ?? "—";
    const when = row.timestamp || row.createdAt || row.recordedAt || "—";
    const provider = providerLabel(inferredProviderFromRow(row));
    const status = row.status || row.dispatchStatus || "Usage record";
    const statusClass = /ERROR|FAIL/i.test(status) ? "status-error" : /WARN|PENDING|RATE/i.test(status) ? "status-warn" : "status-ok";
    return `
      <tr class="${index === 0 ? "usage-row-highlight" : ""}">
        <td>${escapeHtml(when)}</td>
        <td><span class="cloud-cell">${escapeHtml(provider)}</span></td>
        <td>${escapeHtml(row.service || row.serviceFamily || provider)}</td>
        <td><strong>${escapeHtml(primary)}</strong></td>
        <td><span class="usage-secondary">${escapeHtml(objectName)}</span></td>
        <td><span class="status-chip ${statusClass}">${escapeHtml(status)}</span></td>
        <td>${escapeHtml(units)}</td>
        <td>${escapeHtml(String(cost))}</td>
      </tr>
    `;
  }).join("");
}

function csvValue(value) {
  let text = String(value ?? "");
  // Formula-like text must remain text when a spreadsheet opens this export.
  // Preserve genuine numeric values, including negative provider credits.
  if (typeof value !== "number" && (/^[\s\u0000-\u001f\u007f]*[=+@＝＋＠－-]/u.test(text) || /^[\u0000-\u001f\u007f]/u.test(text))) {
    text = "'" + text;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

function exportVisibleCapturedRows() {
  const rows = filteredCapturedRows();
  const headers = ["Time", "Cloud", "Service", "Endpoint", "Bucket / Object", "Status", "Units", "Cost"];
  const lines = [
    headers.map(csvValue).join(","),
    ...rows.map((row) => {
      const provider = providerLabel(inferredProviderFromRow(row));
      const units = `${formatCount(row.inputUnits ?? row.primaryUnits)} / ${formatCount(row.outputUnits ?? row.secondaryUnits)}`;
      return [
        row.timestamp || row.createdAt || row.recordedAt || "",
        provider,
        row.service || row.serviceFamily || provider,
        row.inputEndpoint || row.primaryEndpoint || "",
        row.objectName || row.bucketObject || row.bucket || row.resourceName || row.sourceReference || "",
        row.status || row.dispatchStatus || "Usage record",
        units,
        row.calculatedCost ?? row.estimatedCost ?? row.totalCost ?? ""
      ].map(csvValue).join(",");
    })
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cloudsight-captured-rows.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function latestCapturedRows(limit = 5) {
  const rows = normalizeCapturedRows(state.capturedRows);
  if (rows.length) {
    return rows.slice(0, limit);
  }


  if (IS_STATIC_PREVIEW) {
    return normalizeCapturedRows(LOCAL_PREVIEW_DATA.capturedRows.rows).slice(0, limit);
  }

  return [];
}

function rowIdentifier(row, index = 0) {
  return row.id
    || row.runId
    || row.sourceReference
    || `${row.service || "row"}-${row.timestamp || index}`;
}

function explorerRowsPayload(rows, source = "latest-captured-rows") {
  return {
    source,
    data: rows.map((row, index) => ({
      id: row.id ?? null,
      cloud: providerLabel(inferredProviderFromRow(row)),
      service: row.service || row.serviceFamily || inferredProviderFromRow(row),
      endpoint: row.inputEndpoint || row.primaryEndpoint || "—",
      object: row.objectName || row.bucketObject || row.bucket || row.resourceName || row.sourceReference || row.outputEndpoint || "—",
      status: row.status || row.dispatchStatus || "Usage record",
      cost: row.calculatedCost ?? row.estimatedCost ?? row.totalCost ?? "—",
      timestamp: row.timestamp || row.createdAt || row.recordedAt || "—"
    })),
    pagination: {
      next: null,
      nextToken: null
    }
  };
}

function rawJsonPayload() {
  if (state.lastRun) {
    return {
      source: "current-run",
      run: state.lastRun
    };
  }

  const rows = latestCapturedRows(10);
  if (rows.length) {
    return {
      source: "latest-captured-rows",
      latestRow: rows[0],
      rows
    };
  }

  return {
    source: "empty",
    message: "No captured rows are available yet. Run a safe proof or refresh Captured Rows."
  };
}

function renderRawJsonPanel(force = false) {
  if (!resultPanel) {
    return;
  }
  if (!force && state.loadingScenarioId) {
    return;
  }
  resultPanel.textContent = JSON.stringify(rawJsonPayload(), null, 2);
}

function downloadRawJsonPayload() {
  const blob = new Blob([JSON.stringify(rawJsonPayload(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cloudsight-raw-${state.lastRun?.runId || "latest"}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function normalizeExplorerPath(pathValue) {
  let path = String(pathValue || "/v1/rows").trim();
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  if (path === "/v1/rows" || path === "/v1/rows/") {
    return "/demo/captured-rows?page=0&size=5";
  }
  if (path === "/v1/rows/latest" || path === "/v1/rows/latest/") {
    return "/demo/captured-rows?page=0&size=1";
  }
  return path;
}

function setApiExplorerState(label, className = "", latency = "") {
  if (apiExplorerStatus) {
    apiExplorerStatus.textContent = label;
    apiExplorerStatus.className = `status-chip ${className}`.trim();
  }
  if (apiExplorerLatency) {
    apiExplorerLatency.textContent = latency;
  }
}

async function sendApiExplorerRequest() {
  if (!apiExplorerRequest || !apiExplorerResponse || state.apiExplorerSending) {
    return;
  }

  const method = apiExplorerMethod?.value || "GET";
  const path = normalizeExplorerPath(apiExplorerPath?.value);
  const startedAt = performance.now();

  state.apiExplorerSending = true;
  setApiExplorerState("Sending", "status-warn", "Calling endpoint…");
  apiExplorerResponse.textContent = "Waiting for CloudSight response…";

  try {
    const payload = await json(path, method === "GET" ? undefined : { method });
    const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));

    if (path.startsWith("/demo/captured-rows")) {
      if (!IS_STATIC_PREVIEW && (payload?.status!=="SUCCESS"||!Array.isArray(payload.rows)||payload.rows.some(row=>!row||typeof row!=="object"||Array.isArray(row)))) {
        state.capturedRows=[];state.capturedRowsLoaded=false;state.capturedRowsError=payload?.message||"CloudSight usage readback unavailable.";
        renderCapturedRowsTable();throw Error(state.capturedRowsError);
      }
      state.capturedRows = normalizeCapturedRows(payload.rows || []);
      state.capturedRowsError="";state.capturedRowsLoaded = true;
      renderCapturedRowsTable();
    }

    apiExplorerRequest.textContent = JSON.stringify({
      method,
      path,
      selectedProof: sampleRequestContract(getSelectedScenario() || {})
    }, null, 2);
    apiExplorerResponse.textContent = JSON.stringify(payload, null, 2);
    const bodyStatus=payload?.status||payload?.dispatch?.status||"";
    const label=IS_STATIC_PREVIEW?"Synthetic preview":/ERROR|RATE_LIMITED|PENDING|ACCEPTED|RUNNING/i.test(bodyStatus)?bodyStatus:"Request completed";
    setApiExplorerState(label, /ERROR/i.test(label)?"status-error":"status-warn",IS_STATIC_PREVIEW?"No live request":`${elapsedMs} ms`);
    renderRawJsonPanel();
  } catch (error) {
    apiExplorerResponse.textContent = error.stack || String(error);
    setApiExplorerState("Error", "status-error", "Request failed");
  } finally {
    state.apiExplorerSending = false;
  }
}

function providerTone(model) {
  if (model.setup?.configured) {
    return { label: "Live ready", className: "pill-ok" };
  }
  return { label: "Collector ready", className: "pill" };
}

function serviceFamilyLabel(item) {
  if (item && typeof item === "object") {
    return item.name || item.label || item.service || "Service family";
  }
  return item || "Service family";
}

function providerRegion(provider) {
  if (provider === "GCP") {
    return "us-central1";
  }
  if (provider === "AZURE") {
    return "eastus";
  }
  return "us-east-1";
}

function providerDisplayName(provider) {
  if (provider === "AZURE") {
    return "Azure Collector";
  }
  return `${provider} Collector`;
}

function renderProviderDirectory() {
  if (providerDirectoryOverview) {
    providerDirectoryOverview.innerHTML = state.models.map((model) => {
      const tone = providerTone(model);
      const familyCount = (model.catalog?.serviceFamilies || []).length;
      return `
        <div class="provider-directory-card">
          <div class="provider-topline">
            <strong>${escapeHtml(model.provider)}</strong>
            <span class="pill ${tone.className}">${escapeHtml(tone.label)}</span>
          </div>
          <div class="info-row">
            <strong>Primary proof</strong>
            <span>${escapeHtml(model.setup?.selectedService || "Not configured")}</span>
          </div>
          <div class="info-row">
            <strong>Modeled families</strong>
            <span>${escapeHtml(String(familyCount))}</span>
          </div>
          <div class="info-row">
            <strong>Collector</strong>
            <span>${escapeHtml(shortUrl(model.collector?.collectorUrl || "—"))}</span>
          </div>
          <div class="provider-tags">
            ${(model.catalog?.serviceFamilies || []).slice(0, 5).map((item) => `<span class="pill">${escapeHtml(serviceFamilyLabel(item))}</span>`).join("")}
          </div>
        </div>
      `;
    }).join("");
  }

  if (!providerDirectoryPage) {
    return;
  }

  const rows = state.models.map((model) => {
    const tone = providerTone(model);
    return `
      <div class="provider-table-row">
        <div>
          <strong>${escapeHtml(providerDisplayName(model.provider))}</strong>
          <span>${escapeHtml(model.collector?.collectorUrl ? shortUrl(model.collector.collectorUrl) : "Collector URL pending")}</span>
        </div>
        <span>${escapeHtml(model.provider === "AZURE" ? "Azure" : model.provider)}</span>
        <span>${escapeHtml(providerRegion(model.provider))}</span>
        <span class="status-chip ${model.setup?.configured ? "status-ok" : "status-warn"}">${escapeHtml(model.setup?.configured ? "Live" : "Replay")}</span>
        <span>${escapeHtml(model.setup?.configured ? "2s ago" : "5m ago")}</span>
        <span class="pill ${tone.className}">${escapeHtml(model.setup?.selectedService || tone.label)}</span>
      </div>
    `;
  }).join("");

  providerDirectoryPage.innerHTML = `
    <div class="provider-table">
      <div class="provider-table-head">
        <span>Collector</span>
        <span>Cloud</span>
        <span>Region</span>
        <span>Status</span>
        <span>Last heartbeat</span>
        <span>Primary proof</span>
      </div>
      ${rows}
      <div class="provider-table-row muted-row">
        <div>
          <strong>On-prem Collector</strong>
          <span>10.0.0.15</span>
        </div>
        <span>On-prem</span>
        <span>private</span>
        <span class="status-chip status-ok">Live</span>
        <span>5s ago</span>
        <span class="pill">Audit mirror</span>
      </div>
    </div>
  `;
}

function renderOverviewCloudChoices() {
  if (!overviewCloudChoices) {
    return;
  }

  overviewCloudChoices.innerHTML = state.models.map((model) => `
    <button
      class="cloud-choice ${model.provider === state.selectedProvider ? "active" : ""}"
      type="button"
      data-overview-provider="${escapeHtml(model.provider)}"
    >
      ${providerLogoMarkup(model.provider)}${escapeHtml(providerLabel(model.provider))}
    </button>
  `).join("");

  overviewCloudChoices.querySelectorAll("[data-overview-provider]").forEach((button) => {
    button.addEventListener("click", () => {
      selectProvider(button.dataset.overviewProvider, { preferLive: true });
    });
  });
}

function renderOverviewPopularTests() {
  if (!overviewPopularTests) {
    return;
  }

  const model = getSelectedModel();
  if (!model) {
    overviewPopularTests.innerHTML = "";
    return;
  }

  const items = scenariosForModel(model)
    .map((scenario) => ({
      provider: model.provider,
      configured: Boolean(model.setup?.configured),
      scenario
    }))
    .sort((left, right) => {
      const leftScore = left.scenario.executionMode === "live-provider-call" ? 0 : 1;
      const rightScore = right.scenario.executionMode === "live-provider-call" ? 0 : 1;
      return leftScore - rightScore || left.scenario.serviceFamily.localeCompare(right.scenario.serviceFamily);
    })
    .slice(0, 4);

  overviewPopularTests.innerHTML = items.map((item) => `
    <button class="overview-test-card compact ${item.scenario.id === state.selectedScenarioId ? "active" : ""}" data-overview-scenario="${escapeHtml(item.scenario.id)}">
      <div class="overview-test-topline">
        <strong>${providerLogoMarkup(item.provider)}${escapeHtml(item.scenario.title)}</strong>
        <span class="pill ${item.scenario.executionMode === "live-provider-call" && item.configured ? "pill-ok" : ""}">
          ${escapeHtml(item.scenario.executionMode === "live-provider-call" && item.configured ? "Live ready" : item.scenario.executionMode === "live-provider-call" ? "Needs creds" : "Collector")}
        </span>
      </div>
      <div class="overview-test-meta">
        <span>${escapeHtml(providerLabel(item.provider))}</span>
        <span>${escapeHtml(item.scenario.primaryEndpoint)}</span>
      </div>
    </button>
  `).join("");

  overviewPopularTests.querySelectorAll("[data-overview-scenario]").forEach((button) => {
    button.addEventListener("click", () => {
      selectScenario(button.dataset.overviewScenario);
    });
  });
}

function renderOverviewSelectedProof() {
  if (!overviewSelectedTestCard) {
    return;
  }

  const scenario = getSelectedScenario();
  const model = getSelectedModel();
  if (!scenario || !model) {
    overviewSelectedTestCard.innerHTML = "";
    return;
  }

  const isRunning = state.loadingScenarioId === scenario.id;
  const disabled = isRunning || (scenario.executionMode === "live-provider-call" && !model.setup?.configured);
  overviewSelectedTestCard.innerHTML = `
    <div class="tiny-label">Selected test</div>
    <h3>${escapeHtml(scenario.title)}</h3>
    <p>${escapeHtml(providerLabel(scenario.provider))} · ${escapeHtml(scenario.serviceFamily)}</p>
    <span class="status-chip ${model.setup?.configured ? "status-ok" : "status-warn"}">
      ${escapeHtml(scenario.executionMode === "live-provider-call" && model.setup?.configured ? "Live ready" : scenario.executionMode === "live-provider-call" ? "Needs credentials" : "Collector ready")}
    </span>
    <div class="thin-divider"></div>
    <div class="check-list">
      <span>${escapeHtml(scenario.executionMode === "live-provider-call" ? `Call the ${providerLabel(scenario.provider)} API` : "Generate collector payload")}</span>
      <span>Send to collector</span>
      <span>Inspect ingestion receipt</span>
      <span>Match independent readback where available</span>
    </div>
    <button
      class="toolbar-button primary full-width-button"
      type="button"
      data-overview-run-selected
      ${disabled ? "disabled" : ""}
    >
      ${escapeHtml(isRunning ? "Running proof..." : scenario.executionMode === "live-provider-call" ? "Run live test" : "Run collector test")}
    </button>
  `;

  const runButton = overviewSelectedTestCard.querySelector("[data-overview-run-selected]");
  if (runButton) {
    runButton.addEventListener("click", () => runSelected({ keepPage: true }));
  }
}

function overviewRowValue(row, scenario, key) {
  if (key === "time") {
    return row.timestamp || row.createdAt || row.recordedAt || "—";
  }
  if (key === "service") {
    return row.service || row.serviceFamily || "—";
  }
  if (key === "endpoint") {
    return row.inputEndpoint || row.primaryEndpoint || "—";
  }
  if (key === "object") {
    return row.objectName || row.bucketObject || row.bucket || row.resourceName || row.sourceReference || row.outputEndpoint || "—";
  }
  if (key === "cost") {
    return row.calculatedCost ?? row.estimatedCost ?? row.totalCost ?? "—";
  }
  return row.status || row.dispatchStatus || "—";
}

function renderOverviewResultPreview() {
  if (!overviewResultPreview) {
    return;
  }

  const scenario = getSelectedScenario();
  if (!scenario) {
    overviewResultPreview.innerHTML = "";
    return;
  }

  const isRunning = state.loadingScenarioId === scenario.id;
  const result = currentScenarioResult(scenario);

  if (!result && !isRunning) {
    overviewResultPreview.innerHTML = `
      <div class="success-note success-note-idle">
        <strong>Ready to run.</strong>
        <span>Select a proof and run it to see the captured row and audit trail here.</span>
      </div>
      <div class="compact-table-block">
        <div class="compact-table-head">
          <strong>Selected proof</strong>
          <a class="inline-link compact-link" href="#live-test" data-nav-page="live-test">Open live test</a>
        </div>
        <table class="mini-row-table">
          <tbody>
            <tr><th>Cloud</th><td>${escapeHtml(providerLabel(scenario.provider))}</td></tr>
            <tr><th>Service</th><td>${escapeHtml(scenario.serviceFamily)}</td></tr>
            <tr><th>Endpoint</th><td>${escapeHtml(scenario.primaryEndpoint)}</td></tr>
            <tr><th>Mode</th><td>${escapeHtml(scenario.executionMode)}</td></tr>
          </tbody>
        </table>
      </div>
    `;
    return;
  }

  if (!result && isRunning) {
    overviewResultPreview.innerHTML = `
      <div class="success-note success-note-running">
        <strong>Running ${escapeHtml(providerLabel(scenario.provider))} proof...</strong>
        <span>The provider call, collector dispatch, and CloudSight readback are in progress.</span>
      </div>
    `;
    return;
  }

  const liveStatus = result.liveCall?.status || (scenario.executionMode === "live-provider-call" ? "PENDING" : "SKIPPED");
  const dispatchStatus = result.dispatch?.status || result.status || "UNKNOWN";
  const verificationStatus = verificationLabel(result);
  const isSuccess = independentlyVerified(result);
  const rows = rowsForResult(result, scenario);
  const row = rows[0] || {};
  const runEvents = (state.auditEvents || []).filter((event) => event.runId && event.runId === result.runId).slice(0, 3);
  const auditRows = runEvents.length
    ? runEvents.map((event) => ({
      time: event.recordedAt || "—",
      title: auditStage(event),
      detail: auditMessage(event)
    }))
    : buildFlowItems(scenario, result).slice(0, 3).map((item) => ({
      time: "now",
      title: item.title,
      detail: item.body
    }));

  overviewResultPreview.innerHTML = `
    <div class="success-note ${isSuccess ? "" : "success-note-warn"}">
      <strong>${escapeHtml(evidenceMessage(result))}</strong>
      <span>Live call: ${escapeHtml(liveStatus)} · Collector: ${escapeHtml(dispatchStatus)} · Verification: ${escapeHtml(verificationStatus)}</span>
    </div>
    <div class="compact-table-block">
      <div class="compact-table-head">
        <strong>Captured row</strong>
        <a class="inline-link compact-link" href="#captured-rows" data-nav-page="captured-rows">View in CloudSight</a>
      </div>
      <table class="mini-row-table">
        <tbody>
          <tr><th>Time</th><td>${escapeHtml(overviewRowValue(row, scenario, "time"))}</td></tr>
          <tr><th>Service</th><td>${escapeHtml(overviewRowValue(row, scenario, "service"))}</td></tr>
          <tr><th>Endpoint</th><td>${escapeHtml(overviewRowValue(row, scenario, "endpoint"))}</td></tr>
          <tr><th>Bucket / Object</th><td>${escapeHtml(overviewRowValue(row, scenario, "object"))}</td></tr>
          <tr><th>Cost (est.)</th><td>${escapeHtml(String(overviewRowValue(row, scenario, "cost")))}</td></tr>
          <tr><th>Status</th><td><span class="status-dot"></span>${escapeHtml(overviewRowValue(row, scenario, "status"))}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="audit-preview">
      <div class="compact-table-head">
        <strong>Audit trail (live)</strong>
        <a class="inline-link compact-link" href="#audit-trail" data-nav-page="audit-trail">View full audit trail</a>
      </div>
      ${auditRows.map((event) => `
        <div class="audit-mini-row">
          <span>${escapeHtml(event.time)}</span>
          <strong>${escapeHtml(event.title)}</strong>
          <p>${escapeHtml(event.detail)}</p>
        </div>
      `).join("")}
    </div>
  `;
}

function sampleRequestContract(scenario) {
  return {
    provider: scenario.provider,
    serviceFamily: scenario.serviceFamily,
    executionMode: scenario.executionMode,
    primaryEndpoint: scenario.primaryEndpoint,
    secondaryEndpoint: scenario.secondaryEndpoint,
    signalType: scenario.signalType
  };
}

function renderApiExplorer(result, scenario) {
  if (!apiExplorerRequest || !apiExplorerResponse) {
    return;
  }

  const method = apiExplorerMethod?.value || "GET";
  const path = normalizeExplorerPath(apiExplorerPath?.value);

  if (!scenario) {
    apiExplorerRequest.textContent = JSON.stringify({ method, path }, null, 2);
    const rows = latestCapturedRows(5);
    apiExplorerResponse.textContent = rows.length
      ? JSON.stringify(explorerRowsPayload(rows), null, 2)
      : "Run a proof to inspect the latest collector result.";
    setApiExplorerState(rows.length ? "Usage preview" : "Idle", "", rows.length ? "workspace records (not run verification)" : "");
    return;
  }

  apiExplorerRequest.textContent = JSON.stringify({
    method,
    path,
    proofEndpoint: scenario.executionMode === "live-provider-call" ? `/demo/live/providers/${scenario.provider}/run` : `/demo/scenarios/${scenario.id}/run`,
    query: { verify: true },
    body: sampleRequestContract(scenario)
  }, null, 2);

  if (!result) {
    const rows = latestCapturedRows(5);
    apiExplorerResponse.textContent = rows.length
      ? JSON.stringify(explorerRowsPayload(rows), null, 2)
      : "Run a proof to inspect the latest collector result.";
    setApiExplorerState(rows.length ? "Usage preview" : "Ready", "", rows.length ? "workspace records (not run verification)" : "Waiting for run");
    return;
  }

  const label=verificationLabel(result);
  const outcome=runOutcome(result);
  setApiExplorerState(label,outcome.tone==="success"?"status-ok":"status-warn","Evidence status");
  apiExplorerResponse.textContent=JSON.stringify({
    source:"current-run-evidence",status:label,acknowledgedStored:confirmedStored(result),
    message:evidenceMessage(result),data:rowsForResult(result,scenario)
  },null,2);
}

function renderRunReadback(result, scenario) {
  const status=verificationLabel(result);
  const row=rowsForResult(result,scenario)[0]||{};
  const title=status==="INDEPENDENT_READBACK"?"Independent current-run readback":status==="RECEIPT_ONLY"?"Ingestion receipt only":status==="NO_NEW_ROWS"?"No newly stored rows":"Storage and readback unconfirmed";
  readbackNote.innerHTML=`<div class="readback-pill ${status==="INDEPENDENT_READBACK"?"ok":"warn"}">${escapeHtml(title)}</div><p>${escapeHtml(result?evidenceMessage(result):"Run a proof to obtain evidence.")}</p>`;
  const cards=[["Confirmation mode",title],["Matched endpoint",row.inputEndpoint||"—"],["Latest row cost",String(row.calculatedCost??row.estimatedCost??"—")],["Latest row time",String(row.timestamp||row.createdAt||"—")]];
  overviewGrid.innerHTML=cards.map(([label,value])=>`<div class="meta-card"><div class="label">${escapeHtml(label)}</div><div class="value">${escapeHtml(value)}</div></div>`).join("");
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

function auditIcon(event) {
  const http = Number(event.responseStatus);
  const body = event.responseBody && typeof event.responseBody === "object" ? event.responseBody : {};
  if (http === 202 || ["ACCEPTED","RUNNING","PENDING"].includes(body.state || body.status)) return "…";
  if (!(http >= 200 && http < 300) || ["ERROR","RATE_LIMITED"].includes(body.status) ||
      ["ERROR","RATE_LIMITED"].includes(body.result?.status)) return "!";
  return "o"; // HTTP exchange completed, not a verified usage row
}

function auditMessage(event) {
  if(IS_STATIC_PREVIEW)return "Synthetic audit sample; no request performed.";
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


function setBanner(text, tone = "idle") {
  runStatusBanner.className = `status-banner status-banner-${tone}`;
  runStatusBanner.textContent = text;
}

async function runSelected(options = {}) {
  const scenario = getSelectedScenario();
  if (!scenario) {
    return;
  }

  state.loadingScenarioId = scenario.id;
  state.lastRun=null; state.lastRunScenarioId=null; state.lastRunProvider=null;
  if (!options.keepPage) {
    setActivePage("live-test", { skipScroll: true });
  }
  syncScenarioSurfaces({ resetBanner: false });
  setBanner(
    scenario.executionMode === "live-provider-call"
      ? `Running a configured ${providerLabel(scenario.provider)} live test and forwarding the collector payload…`
      : `Running the ${providerLabel(scenario.provider)} collector replay for ${scenario.serviceFamily}…`,
    "running"
  );

  try {
    const result = scenario.executionMode === "live-provider-call"
      ? await json(`/demo/live/providers/${scenario.provider}/run?verify=true`, { method: "POST" })
      : await json(`/demo/scenarios/${scenario.id}/run?verify=true`, { method: "POST" });

    rememberRun(result, scenario);
    renderFlowExplanation(scenario, result);
    renderResultSummary(result, scenario);
    renderResultNarrative(result, scenario);
    renderUsageTable(result, scenario);
    resultPanel.textContent = JSON.stringify(result, null, 2);
    renderRunReadback(result, scenario);
    renderApiExplorer(result, scenario);
    await loadAudit();
    renderOverviewResultPreview();
    if (state.activePage === "captured-rows") {
      await loadCapturedRows({ force: true });
    }
    const outcome=runOutcome(result);
    setBanner(`${scenario.serviceFamily}: ${outcome.text}`,outcome.tone);
  } catch (error) {
    rememberRun({scenario:{id:scenario.id,provider:scenario.provider},status:"ERROR"},scenario);
    renderResultNarrative({ status: "ERROR" }, scenario);
    resultPanel.textContent = error.stack || String(error);
    renderUsageTable(null, scenario);
    renderApiExplorer(null, scenario);
    renderOverviewResultPreview();
    setBanner(`The ${scenario.serviceFamily} run failed before CloudSight could confirm it.`, "error");
  } finally {
    state.loadingScenarioId = null;
    syncScenarioSurfaces({ resetBanner: false });
  }
}

async function runRealtime() {
  const button = document.getElementById("runRealtime");
  state.runningAll = true;
  state.lastRun=null; state.lastRunScenarioId=null; state.lastRunProvider=null;
  setActivePage("live-test", { skipScroll: true });
  button.disabled = true;
  button.textContent = "Running demo set…";
  setBanner("Running configured AWS, GCP, and Azure live tests one by one.", "running");
  try {
    const providers = state.models
      .filter((model) => model.setup.configured && model.liveScenario)
      .map((model) => model.provider);
    const results = [];
    for (const provider of providers) {
      setBanner(`Running the configured ${provider} live test through the collector…`, "running");
      const result = await json(`/demo/live/providers/${provider}/run?verify=true`, { method: "POST" });
      const resultScenarioId = result?.scenario?.id || state.models.find((model) => model.provider === provider)?.liveScenario?.id || null;
      state.selectedProvider = provider;
      state.selectedScenarioId = resultScenarioId || state.selectedScenarioId;
      rememberRun(result, getSelectedScenario());
      results.push({
        provider,
        liveCall: result.liveCall?.status || "UNKNOWN",
        dispatch: result.dispatch?.status || result.status || "UNKNOWN",
        stored: confirmedStored(result),
        verification: verificationLabel(result),
        independentlyVerified: independentlyVerified(result)
      });
      syncScenarioSurfaces({ resetBanner: false });
    }
    const acknowledged=results.length>0&&results.every(item=>item.liveCall==="SUCCESS"&&item.dispatch==="SUCCESS"&&item.stored>0);
    const success=acknowledged&&results.every(item=>item.independentlyVerified);
    resultPanel.textContent = JSON.stringify({ mode: "demo-set", results }, null, 2);
    resultSummary.innerHTML = `
      <span class="pill ${success ? "pill-ok" : "pill-warn"}">${escapeHtml(success ? "SUCCESS" : "PARTIAL")}</span>
      <span class="pill">${escapeHtml("AWS + GCP + AZURE")}</span>
    `;
    renderResultNarrative({results}, getSelectedScenario() || { serviceFamily: "Live demo set", provider: "Multi-cloud" });
    const scenario = getSelectedScenario();
    if (scenario && state.lastRun) {
      renderFlowExplanation(scenario, state.lastRun);
      renderUsageTable(state.lastRun, scenario);
      renderRunReadback(state.lastRun, scenario);
      renderApiExplorer(state.lastRun, scenario);
      renderOverviewResultPreview();
    }
    await loadAll();
    if (state.activePage === "captured-rows") {
      await loadCapturedRows({ force: true });
    }
    setBanner(
      results.length===0?"No configured live providers to run; no storage or verification occurred.":success?"All selected provider proofs independently verified.":evidenceMessage({results}),
      success ? "success" : "warn"
    );
  } catch (error) {
    renderResultNarrative({ status: "ERROR" }, getSelectedScenario() || { serviceFamily: "Realtime collectors" });
    resultPanel.textContent = error.stack || String(error);
    setBanner("Running the AWS/GCP/Azure demo set failed. Please retry.", "error");
  } finally {
    state.runningAll = false;
    button.disabled = false;
    button.textContent = "Run demo set";
  }
}

function renderOverviewCards(overview) {
  const dashboard = overview.cloudSight?.dashboardOverview || {};
  const usage = overview.cloudSight?.usageSummary || {};
  const connections = overview.cloudSight?.connections?.summary || {};
  const authState = overview.cloudSight?.auth || "UNKNOWN";
  const mode = overview.cloudSight?.readbackMode || "UNAVAILABLE";
  const note = overview.cloudSight?.message || "";
  readbackNote.innerHTML = `
    <div class="readback-pill ${authState === "CONNECTED" ? "ok" : authState === "DEGRADED" ? "warn" : "neutral"}">
      ${escapeHtml(authState === "CONNECTED" ? "Live product readback" : authState === "DEGRADED" ? "Cached product snapshot" : "Collector-first demo mode")}
    </div>
    <p>${escapeHtml(note || `Readback mode: ${mode}`)}</p>
  `;
  const cards = [
    ["Demo mode", authState === "CONNECTED" ? "Live + workspace" : authState === "DEGRADED" ? "Workspace readback unavailable" : "Collector replay available"],
    ["Current spend", dashboard.currentSpend ?? "—"],
    ["Total requests", dashboard.totalRequests ?? usage.totalRequests ?? "—"],
    ["Providers connected", connections.providersConnected ?? "—"]
  ];
  overviewGrid.innerHTML = cards.map(([label, value]) => `
    <div class="meta-card">
      <div class="label">${label}</div>
      <div class="value">${escapeHtml(typeof value === "number" ? formatCount(value) : value)}</div>
    </div>
  `).join("");
}

function renderAudit(events) {
  const recent = (events || []).slice(0, 36);
  const runId = state.lastRun?.runId;
  const matched = runId ? recent.filter((event) => event.runId === runId) : [];
  const ordered = runId
    ? [...matched, ...recent.filter((event) => event.runId !== runId)]
    : recent;
  auditMatchSummary.textContent = runId
    ? `${matched.length} audit event${matched.length === 1 ? "" : "s"} from the current run are highlighted below.`
    : "Recent calls will appear here. Matching events from the current run are highlighted.";
  auditPanel.innerHTML = ordered.map((event) => {
    const status = Number(event.responseStatus || 0);
    const icon=auditIcon(event);
    const statusClass=icon==="!"?"status-error":icon==="…"?"status-warn":"status-ok";
    const isMatch = runId && event.runId === runId;
    const stage = auditStage(event);
    const detail=auditMessage(event);
    return `
      <div class="audit-item timeline-row ${isMatch ? "audit-item-match" : ""}">
        <div class="timeline-status ${statusClass}">${escapeHtml(icon)}</div>
        <div class="timeline-time">${escapeHtml(event.recordedAt || "—")}</div>
        <div class="timeline-content">
          <div class="timeline-title-row">
            <strong>${escapeHtml(stage)}</strong>
            <span class="status-chip ${statusClass}">${status || "—"}</span>
            ${isMatch ? '<span class="pill pill-ok">current run</span>' : ""}
          </div>
          <p>${escapeHtml(detail)}</p>
          <div class="audit-tags">
            <span class="audit-method">${escapeHtml(event.method || "CALL")}</span>
            ${event.provider ? `<span class="pill">${escapeHtml(event.provider)}</span>` : ""}
            ${event.serviceFamily ? `<span class="pill">${escapeHtml(event.serviceFamily)}</span>` : ""}
          </div>
          <div class="audit-url">${escapeHtml(event.url || "")}</div>
        </div>
      </div>
    `;
  }).join("");
}

function downloadAuditLog() {
  const payload = JSON.stringify({
    exportedAt: new Date().toISOString(),
    runId: state.lastRun?.runId || null,
    events: state.auditEvents || []
  }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cloudsight-audit-${state.lastRun?.runId || "latest"}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function loadAudit() {
  const audit = await json("/demo/audit");
  state.auditEvents = audit;
  renderAudit(audit);
}

async function refreshWorkspaceSnapshot() {
  try {
    const overview = await json("/demo/overview");
    renderHeroStats(overview);
    renderOverviewCards(overview);
  } catch (error) {
    readbackNote.innerHTML = `
      <div class="readback-pill neutral">Readback unavailable</div>
      <p>CloudSight readback is temporarily unavailable, but the provider run result above is still valid.</p>
    `;
  }
}

async function loadAll() {
  const [overview, scenarios, liveSetup, catalogs] = await Promise.all([
    json("/demo/overview"),
    json("/demo/scenarios"),
    json("/demo/live/setup"),
    json("/demo/catalogs")
  ]);

  state.models = buildModels({ overview, scenarios, liveSetup, catalogs });

  if ((!state.selectedProvider || !state.models.some((model) => model.provider === state.selectedProvider)) && state.models.length) {
    state.selectedProvider = state.models.find((model) => model.provider === "GCP")?.provider || state.models[0].provider;
  }

  const selectedModel = getSelectedModel();
  const validScenarioIds = [selectedModel?.liveScenario, ...(selectedModel?.serviceScenarios || [])].filter(Boolean).map((item) => item.id);
  if (!validScenarioIds.includes(state.selectedScenarioId)) {
    state.selectedScenarioId = selectedModel?.liveScenario?.id || selectedModel?.serviceScenarios?.[0]?.id || null;
  }

  if (IS_STATIC_PREVIEW && !state.lastRun) {
    state.selectedProvider = "GCP";
    state.selectedScenarioId = "gcp-storage-live";
    rememberRun(buildPreviewResult(getSelectedScenario() || LOCAL_PREVIEW_DATA.scenarios[0]), getSelectedScenario());
  }

  await loadCapturedRows({ force: true });

  renderHeroStats(overview);
  renderOverviewCards(overview);
  syncActivePage();
  renderProviderDirectory();
  renderSimulatorSelection();
  syncScenarioSurfaces({ resetBanner: false });
  await loadAudit();
  renderOverviewResultPreview();
}

bindPageNavigation();
syncActivePage();
window.scrollTo(0, 0);
window.addEventListener("load", () => {
  window.setTimeout(() => window.scrollTo(0, 0), 0);
  window.setTimeout(() => window.scrollTo(0, 0), 150);
});

loadAll().catch((error) => {
  resultPanel.textContent = error.stack || String(error);
});
