const FULL_THRESHOLD = 60;
const BIN_IDS = [1, 2, 3, 4];
const REFRESH_MS = 20_000;

const state = {
  latestByBin: new Map(),
  connected: false,
  timer: null,
  firstLoad: true,
};

const el = {
  channelId: document.getElementById("channelId"),
  readApiKey: document.getElementById("readApiKey"),
  connectBtn: document.getElementById("connectBtn"),
  errorMessage: document.getElementById("errorMessage"),
  connectionDot: document.getElementById("connectionDot"),
  connectionText: document.getElementById("connectionText"),
  reportingCount: document.getElementById("reportingCount"),
  fullCount: document.getElementById("fullCount"),
  lastSync: document.getElementById("lastSync"),
  binGrid: document.getElementById("binGrid"),
};

function padBin(id) {
  return `BIN ${String(id).padStart(2, "0")}`;
}

function clampPercent(value) {
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, value));
}

function formatTimestamp(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function setConnection(mode, text) {
  el.connectionDot.classList.remove("connected", "error");
  if (mode) el.connectionDot.classList.add(mode);
  el.connectionText.textContent = text;
}

function renderCards() {
  el.binGrid.innerHTML = "";

  let reporting = 0;
  let full = 0;

  for (const id of BIN_IDS) {
    const entry = state.latestByBin.get(id);
    const fill = entry ? clampPercent(Number(entry.field2)) : null;
    const distance = entry && Number.isFinite(Number(entry.field1))
      ? Number(entry.field1).toFixed(1)
      : null;

    const hasData = fill !== null;
    const isFull = hasData && fill >= FULL_THRESHOLD;

    if (hasData) reporting += 1;
    if (isFull) full += 1;

    const card = document.createElement("article");
    card.className = `bin-card ${!hasData ? "no-data" : isFull ? "full" : ""}`;

    const statusText = !hasData ? "NO DATA" : isFull ? "FULL" : "NOT FULL";
    const badgeClass = !hasData ? "no-data" : isFull ? "full" : "";
    const fillText = hasData ? `${Math.round(fill)}%` : "—";
    const distanceText = distance !== null ? `${distance} cm` : "—";
    const progress = hasData ? fill : 0;

    card.innerHTML = `
      <div class="card-top">
        <div>
          <p class="eyebrow">SMART WASTE UNIT</p>
          <h3 class="bin-name">${padBin(id)}</h3>
        </div>
        <span class="status-badge ${badgeClass}">${statusText}</span>
      </div>

      <div class="fill-row">
        <strong class="fill-percent">${fillText}</strong>
        <div class="distance">
          <div>Sensor distance</div>
          <strong>${distanceText}</strong>
        </div>
      </div>

      <div class="progress-track" aria-label="${padBin(id)} fill level">
        <div class="progress-fill" style="width:${progress}%"></div>
      </div>

      <div class="card-bottom">
        <span>Threshold: ${FULL_THRESHOLD}%</span>
        <span>Updated: ${entry ? formatTimestamp(entry.created_at) : "No reading yet"}</span>
      </div>
    `;

    el.binGrid.appendChild(card);
  }

  el.reportingCount.textContent = String(reporting);
  el.fullCount.textContent = String(full);
}

function mergeFeeds(feeds) {
  for (const feed of feeds) {
    const id = Number.parseInt(feed.field3, 10);
    if (!BIN_IDS.includes(id)) continue;

    const current = state.latestByBin.get(id);
    if (!current || new Date(feed.created_at) > new Date(current.created_at)) {
      state.latestByBin.set(id, feed);
    }
  }
}

async function fetchThingSpeak() {
  const channelId = el.channelId.value.trim();
  const apiKey = el.readApiKey.value.trim();

  if (!channelId) {
    throw new Error("Enter a ThingSpeak Channel ID.");
  }

  // On first load fetch enough history to find the most recent record for each
  // simulated Bin ID. Later refreshes fetch only recent entries and merge them.
  const results = state.firstLoad ? 8000 : 100;

  const url = new URL(`https://api.thingspeak.com/channels/${encodeURIComponent(channelId)}/feeds.json`);
  url.searchParams.set("results", String(results));
  if (apiKey) url.searchParams.set("api_key", apiKey);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: { "Accept": "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("ThingSpeak rejected the request. Check your private Read API Key.");
    }
    throw new Error(`ThingSpeak request failed (HTTP ${response.status}).`);
  }

  const payload = await response.json();

  if (!payload || !Array.isArray(payload.feeds)) {
    throw new Error("ThingSpeak returned an unexpected response.");
  }

  mergeFeeds(payload.feeds);
  state.firstLoad = false;
}

async function refreshDashboard() {
  el.errorMessage.textContent = "";
  el.connectBtn.disabled = true;
  el.connectBtn.textContent = "Refreshing…";
  setConnection("", "Connecting…");

  try {
    await fetchThingSpeak();
    renderCards();

    state.connected = true;
    setConnection("connected", "ThingSpeak connected");
    el.lastSync.textContent = `Last sync: ${new Date().toLocaleTimeString()}`;

    // Keep the private key only for this browser tab/session, never in source.
    sessionStorage.setItem("iotBinChannelId", el.channelId.value.trim());
    sessionStorage.setItem("iotBinReadApiKey", el.readApiKey.value.trim());

    if (state.timer) clearInterval(state.timer);
    state.timer = setInterval(backgroundRefresh, REFRESH_MS);
  } catch (error) {
    state.connected = false;
    setConnection("error", "Connection failed");
    el.errorMessage.textContent = error.message;
  } finally {
    el.connectBtn.disabled = false;
    el.connectBtn.textContent = "Connect / Refresh";
  }
}

async function backgroundRefresh() {
  if (!state.connected) return;

  try {
    await fetchThingSpeak();
    renderCards();
    setConnection("connected", "ThingSpeak connected");
    el.lastSync.textContent = `Last sync: ${new Date().toLocaleTimeString()}`;
    el.errorMessage.textContent = "";
  } catch (error) {
    setConnection("error", "Refresh failed");
    el.errorMessage.textContent = error.message;
  }
}

function restoreSession() {
  const savedChannel = sessionStorage.getItem("iotBinChannelId");
  const savedKey = sessionStorage.getItem("iotBinReadApiKey");

  if (savedChannel) el.channelId.value = savedChannel;
  if (savedKey) el.readApiKey.value = savedKey;
}

el.connectBtn.addEventListener("click", refreshDashboard);
el.readApiKey.addEventListener("keydown", (event) => {
  if (event.key === "Enter") refreshDashboard();
});

restoreSession();
renderCards();
