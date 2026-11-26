/**
 * br.js – Bereitstellungsraum (Meldekopf, maßstabsgetreuer Satelliten-Parkplatz-Editor,
 *         strukturierte BOS/THW-Funkrufnamen-Auswahl, Bearbeitungs-Overlays & Laufzettel)
 * Modul für THW FOKUS
 */

const BR_UNITS_KEY       = 'thw_br_units_v1';
const BR_SLOTS_KEY       = 'thw_br_slots_v1';
const BR_INFRA_KEY       = 'thw_br_infra_v1';
const BR_META_KEY        = 'thw_br_meta_v1';
const BR_OFFLINE_IMG_KEY = 'thw_br_offline_img_v1';

// Reale Stellplatzmaße in Metern (inkl. Sicherheits-/Rangierabstand)
const FAHRZEUG_MASSE = {
  pkw:     { label: 'PKW / MTW (3,5 m × 6,5 m)',         breiteM: 3.5, laengeM: 6.5 },
  lkw:     { label: 'LKW / GKW / MzGW (4,0 m × 11,5 m)', breiteM: 4.0, laengeM: 11.5 },
  gespann: { label: 'LKW-Gespann (4,0 m × 19,5 m)',       breiteM: 4.0, laengeM: 19.5 }
};

// Infrastruktur-Flächenfarben
const INFRA_COLORS = {
  'Meldekopf':       '#2563eb',
  'Verpflegung':     '#10b981',
  'Tankpunkt':       '#f59e0b',
  'Sanitätsstelle':  '#ef4444',
  'Unterkunft':      '#8b5cf6'
};

const FALLBACK_BUNDESLAENDER = [
  { code: 'BU', name: 'Bund (THW / Bundeswehr / Bundesbehörden)', pattern: '{ORG} {ORT} {KENNUNG}' },
  { code: 'RP', name: 'Rheinland-Pfalz', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'BW', name: 'Baden-Württemberg', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'BY', name: 'Bayern', pattern: '{ORG} {ORT} {KENNUNG}/{NR}' },
  { code: 'BE', name: 'Berlin', pattern: '{ORG} {ORT} {KENNUNG}' },
  { code: 'BB', name: 'Brandenburg', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'HB', name: 'Bremen', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'HH', name: 'Hamburg', pattern: '{ORG} {ORT} {WACHE} {KENNUNG} {NR}' },
  { code: 'HE', name: 'Hessen', pattern: '{ORG} {ORT} {WACHE}-{KENNUNG}-{NR}' },
  { code: 'MV', name: 'Mecklenburg-Vorpommern', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'NI', name: 'Niedersachsen', pattern: '{ORG} {ORT} {WACHE}-{KENNUNG}-{NR}' },
  { code: 'NW', name: 'Nordrhein-Westfalen', pattern: '{ORG} {ORT} {WACHE} {KENNUNG} {NR}' },
  { code: 'SL', name: 'Saarland', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'SN', name: 'Sachsen', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'ST', name: 'Sachsen-Anhalt', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'SH', name: 'Schleswig-Holstein', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' },
  { code: 'TH', name: 'Thüringen', pattern: '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}' }
];

let brOfflineOverlay = null;
let brOfflineImageData = {
  dataUrl: '',
  widthMeters: 250,
  opacity: 0.9,
  aspectRatio: 0.75,
  centerLat: null,
  centerLng: null
};

let brActiveTab = 'meldekopf';
let brUnits = [];
let brSlots = [];
let brInfra = [];
let brMeta = {
  name: 'Bereitstellungsraum 1',
  lat: 49.3536,
  lng: 8.1462,
  zoom: 18
};

// Leaflet Instanzen
let brMap = null;
let brSlotLayers = {};
let brSlotDragMarkers = {};
let brInfraLayers = {};
let brEditorMode = 'select'; // 'select' | 'add_slot' | 'add_row' | 'draw_infra'
let brMapLayerMode = 'satellite';
let brCurrentTileLayer = null;

// Zwischenspeicher beim Zeichnen einer Infrastruktur-Fläche
let brDraftInfraPoints = [];
let brDraftInfraLayer = null;
let brDraftInfraMarkers = [];

// Temporäre Helferliste beim Check-in
let brTempHelfer = [];

// =========================================================================
// INITIALISIERUNG & DATENHALTUNG
// =========================================================================

function initBereitstellungsraum() {
  brUnits = JSON.parse(localStorage.getItem(BR_UNITS_KEY) || '[]');
  brSlots = JSON.parse(localStorage.getItem(BR_SLOTS_KEY) || '[]');
  brInfra = JSON.parse(localStorage.getItem(BR_INFRA_KEY) || '[]');

  const savedMeta = JSON.parse(localStorage.getItem(BR_META_KEY) || 'null');
  if (savedMeta) brMeta = Object.assign(brMeta, savedMeta);

  const savedOfflineImg = JSON.parse(localStorage.getItem(BR_OFFLINE_IMG_KEY) || 'null');
  if (savedOfflineImg) brOfflineImageData = Object.assign(brOfflineImageData, savedOfflineImg);

  const active = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
  const sub = document.getElementById('br-mission-sub');
  if (sub && active) sub.innerText = `${active.stichwort} – ${brMeta.name}`;

  updateBrKpis();

  if (typeof loadBosJsonData === 'function') {
    loadBosJsonData(() => {
      if (brActiveTab === 'meldekopf' && document.getElementById('br-root')?.style.display !== 'none') {
        renderMeldekopfTab();
      }
    });
  }

  if (typeof initModuleEtbDrawer === 'function') initModuleEtbDrawer();
  if (typeof renderEmbeddedEtbView === 'function') renderEmbeddedEtbView('embedded-etb-root');
  if (typeof updateModuleEtbDrawerForTab === 'function') updateModuleEtbDrawerForTab(true);
}

function saveBrUnits() { localStorage.setItem(BR_UNITS_KEY, JSON.stringify(brUnits)); if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot(); }
function saveBrSlots() { localStorage.setItem(BR_SLOTS_KEY, JSON.stringify(brSlots)); if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot(); }
function saveBrInfra() { localStorage.setItem(BR_INFRA_KEY, JSON.stringify(brInfra)); if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot(); }
function saveBrMeta()  { localStorage.setItem(BR_META_KEY, JSON.stringify(brMeta)); if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot(); }

// =========================================================================
// HAUPT-RENDERER & KPI-LEISTE
// =========================================================================

function renderBrApp() {
  const root = document.getElementById('br-root');
  if (!root) return;

  root.innerHTML = `
    <div class="br-container">
      <!-- KPI-LEISTE -->
      <div class="br-kpi-grid" id="br-kpi-area"></div>

      <!-- DIREKTER TAB-INHALT (OHNE DOPPELTE TAB-LEISTE) -->
      <div id="br-tab-content"></div>
    </div>
  `;

  updateBrKpis();

  if (brActiveTab === 'meldekopf') renderMeldekopfTab();
  else if (brActiveTab === 'karte') renderKarteTab();
  else if (brActiveTab === 'abruf') renderAbrufUndUebersichtTab();
  else if (brActiveTab === 'uebersicht') renderUebersichtTab();
}

function renderAbrufUndUebersichtTab() {
  const container = document.getElementById('br-tab-content');
  if (!container) return;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 18px;">
      <div id="br-sub-abruf"></div>
      <div id="br-sub-uebersicht"></div>
    </div>
  `;

  const origGetById = document.getElementById.bind(document);
  document.getElementById = function(id) {
    if (id === 'br-tab-content') return origGetById('br-sub-abruf');
    return origGetById(id);
  };
  if (typeof renderAbrufTab === 'function') renderAbrufTab();

  document.getElementById = function(id) {
    if (id === 'br-tab-content') return origGetById('br-sub-uebersicht');
    return origGetById(id);
  };
  if (typeof renderUebersichtTab === 'function') renderUebersichtTab();

  document.getElementById = origGetById;
}

window.switchBrTab = function(tabName) {
  brActiveTab = tabName;
  renderBrApp();
};

window.switchBrMainView = function(viewKey, btn) {
  document.querySelectorAll('nav .br-tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const etbView = document.getElementById('br-view-etb');
  const brRoot  = document.getElementById('br-root');
  const kView   = document.getElementById('br-view-kontakt');

  if (etbView) etbView.style.display = 'none';
  if (brRoot)  brRoot.style.display  = 'none';
  if (kView)   kView.style.display   = 'none';

  if (viewKey === 'etb') {
    if (etbView) etbView.style.display = 'block';
    if (typeof renderEmbeddedEtbView === 'function') renderEmbeddedEtbView('embedded-etb-root');
  } else if (viewKey === 'kontakt') {
    if (kView) kView.style.display = 'block';
  } else {
    if (brRoot) brRoot.style.display = 'block';
    brActiveTab = viewKey;
    renderBrApp();
  }

  if (typeof updateModuleEtbDrawerForTab === 'function') {
    updateModuleEtbDrawerForTab(viewKey === 'etb');
  }
};

function updateBrKpis() {
  const kpiArea = document.getElementById('br-kpi-area');
  const headerStaerke = document.getElementById('br-header-staerke');

  let sumZf = 0, sumUf = 0, sumHe = 0;
  let countBereit = 0, countVersorgung = 0, countRuhe = 0, countImEinsatz = 0;
  let sumVerpflegung = 0, sumVeg = 0;

  brUnits.forEach(u => {
    const zf = parseInt(u.zf, 10) || 0;
    const uf = parseInt(u.uf, 10) || 0;
    const he = parseInt(u.he, 10) || 0;

    if (u.status !== 'im_einsatz') {
      sumZf += zf;
      sumUf += uf;
      sumHe += he;
      sumVerpflegung += (zf + uf + he);
      sumVeg += parseInt(u.veg, 10) || 0;
    }

    if (u.status === 'bereit') countBereit++;
    else if (u.status === 'versorgung') countVersorgung++;
    else if (u.status === 'ruhe') countRuhe++;
    else if (u.status === 'im_einsatz') countImEinsatz++;
  });

  const gesamt = sumZf + sumUf + sumHe;
  if (headerStaerke) {
    headerStaerke.innerText = `Stärke vor Ort im BR: ${sumZf}/${sumUf}/${sumHe} = ${gesamt}`;
  }

  const belegtePlaetze = brSlots.filter(s => s.unitId).length;
  const freiePlaetze = brSlots.length - belegtePlaetze;

  if (!kpiArea) return;
  kpiArea.innerHTML = `
    <div class="br-kpi-card ready">
      <div class="br-kpi-title">Einsatzbereit im BR</div>
      <div class="br-kpi-val">${countBereit} Einheiten</div>
      <div class="br-kpi-sub">Stärke vor Ort: ${sumZf}/${sumUf}/${sumHe} = ${gesamt}</div>
    </div>
    <div class="br-kpi-card slots">
      <div class="br-kpi-title">Stellplätze (Frei / Gesamt)</div>
      <div class="br-kpi-val">${freiePlaetze} / ${brSlots.length}</div>
      <div class="br-kpi-sub">${belegtePlaetze} belegt | ${countImEinsatz} Einheiten ausgerückt</div>
    </div>
    <div class="br-kpi-card supply">
      <div class="br-kpi-title">Verpflegung vor Ort</div>
      <div class="br-kpi-val">${sumVerpflegung} Portionen</div>
      <div class="br-kpi-sub">Davon vegetarisch: ${sumVeg} | Versorgung: ${countVersorgung}</div>
    </div>
    <div class="br-kpi-card rest">
      <div class="br-kpi-title">Ruhezeit &amp; Ausgerückt</div>
      <div class="br-kpi-val">${countRuhe} Ruhe / ${countImEinsatz} Einsatz</div>
      <div class="br-kpi-sub">Stammdaten bleiben bei Abruf erhalten</div>
    </div>
  `;
}

// =========================================================================
// TAB 1: MELDEKOPF & KRÄFTEERFASSUNG
// =========================================================================

function renderMeldekopfTab() {
  const container = document.getElementById('br-tab-content');
  if (!container) return;

  const freieSlots = brSlots.filter(s => !s.unitId);
  const savedBl = localStorage.getItem('thw_bos_bundesland') || 'BU';
  const savedOrg = localStorage.getItem('thw_bos_last_org') || 'THW';

  const laenderList = (window.BOS_DATA && Array.isArray(window.BOS_DATA.bundeslaender) && window.BOS_DATA.bundeslaender.length > 0)
    ? window.BOS_DATA.bundeslaender
    : FALLBACK_BUNDESLAENDER;

  container.innerHTML = `
    <div class="br-split-layout">
      <!-- LINKE SPALTE: CHECK-IN FORMULAR -->
      <div class="br-panel">
        <div class="br-panel-header">
          <h3 class="br-panel-title">Meldekopf: Einheit registrieren</h3>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="br-lbl">1. Bundesland / Bund *</label>
            <select id="br-in-bl" class="br-inp" onchange="onBundeslandChanged()">
              ${laenderList.map(bl => `<option value="${bl.code}" ${savedBl === bl.code ? 'selected' : ''}>${bl.name}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="br-lbl">2. Organisation / Truppe *</label>
            <select id="br-in-org" class="br-inp" onchange="onOrganisationChanged()">
              <option value="">-- Organisation wählen --</option>
            </select>
          </div>
        </div>

        <div id="br-thw-selectors" style="display: none; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="br-lbl">3. Einheit (vordere 2 Ziffern) *</label>
            <select id="br-in-thw-unit" class="br-inp" onchange="onThwSelectionChanged()">
              <option value="">-- Einheit wählen --</option>
            </select>
          </div>
          <div>
            <label class="br-lbl">4. Fahrzeug / Kennung (hintere 2 Ziffern) *</label>
            <select id="br-in-thw-kfz" class="br-inp" onchange="onThwSelectionChanged()">
              <option value="">-- Fahrzeug wählen --</option>
            </select>
          </div>
        </div>

        <div id="br-bos-selectors" style="margin-bottom: 8px;">
          <label class="br-lbl">3. Fahrzeug / Taktische Einheit *</label>
          <select id="br-in-fz" class="br-inp" onchange="onBrVehicleSelected()">
            <option value="">-- Zuerst Bundesland &amp; Organisation wählen --</option>
          </select>
        </div>

        <div style="display: grid; grid-template-columns: 1.8fr 0.6fr 0.6fr; gap: 6px; margin-bottom: 8px;">
          <div id="br-ort-box">
            <label class="br-lbl" id="br-ort-label">4. Herkunftsort / Dienststelle *</label>
            <input type="text" id="br-in-ort" class="br-inp" placeholder="Ort eintippen..." oninput="updateLiveBosCallsign()">
          </div>
          <div id="br-wache-box">
            <label class="br-lbl">Wache</label>
            <input type="text" id="br-in-wache" class="br-inp" value="1" oninput="updateLiveBosCallsign()">
          </div>
          <div id="br-nr-box">
            <label class="br-lbl">Nr.</label>
            <input type="text" id="br-in-nr" class="br-inp" value="1" oninput="updateLiveBosCallsign()">
          </div>
        </div>

        <div style="margin-bottom: 8px; background: var(--bg-main, #0b111e); padding: 8px 10px; border-radius: 6px; border: 1px solid #2563eb;">
          <label class="br-lbl" style="color: #60a5fa;">Resultierender Funkrufname (anpassbar) *</label>
          <input type="text" id="br-in-furn" class="br-inp" style="font-weight: 700; font-size: 13px;" placeholder="Wird automatisch zusammengesetzt...">
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="br-lbl">Kennzeichen</label>
            <input type="text" id="br-in-kz" class="br-inp" placeholder="Kfz-Kennzeichen">
          </div>
          <div>
            <label class="br-lbl">Telefon Einheitsführer</label>
            <input type="text" id="br-in-tel" class="br-inp" placeholder="Mobilnummer">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="br-lbl">Stellplatzgröße</label>
            <select id="br-in-fzgtyp" class="br-inp">
              <option value="gespann">LKW-Gespann (4,0 m × 19,5 m)</option>
              <option value="lkw">LKW / GKW / MzGW (4,0 m × 11,5 m)</option>
              <option value="pkw">PKW / MTW (3,5 m × 6,5 m)</option>
            </select>
          </div>
          <div>
            <label class="br-lbl">Zugewiesener Stellplatz</label>
            <select id="br-in-slot" class="br-inp">
              <option value="">-- Kein fester Platz --</option>
              ${freieSlots.map(s => `<option value="${s.id}">Sektor ${s.sektor} – Platz ${s.nummer} (${s.typ.toUpperCase()})</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="br-lbl">ZF</label>
            <input type="number" min="0" id="br-in-zf" class="br-inp" value="0">
          </div>
          <div>
            <label class="br-lbl">UF</label>
            <input type="number" min="0" id="br-in-uf" class="br-inp" value="1">
          </div>
          <div>
            <label class="br-lbl">HE</label>
            <input type="number" min="0" id="br-in-he" class="br-inp" value="8">
          </div>
          <div>
            <label class="br-lbl">Davon Veg.</label>
            <input type="number" min="0" id="br-in-veg" class="br-inp" value="0">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="br-lbl">Status beim Meldekopf</label>
            <select id="br-in-status" class="br-inp">
              <option value="bereit">Einsatzbereit / Abmarschbereit</option>
              <option value="versorgung">Versorgung (Tanken / Verpflegung)</option>
              <option value="ruhe">Ruhezeit aktiv</option>
              <option value="zulauf">Im Zulauf (Voranmeldung)</option>
            </select>
          </div>
          <div>
            <label class="br-lbl">Sondergerät / Tankstand</label>
            <input type="text" id="br-in-bemerkung" class="br-inp" placeholder="z. B. 4x AGT, NEA 50 kVA">
          </div>
        </div>

        <!-- OPTIONALE EINZELHELFER (AUSKLAPPBAR) -->
        <div style="margin-bottom: 10px;">
          <button type="button" class="br-btn br-btn-ghost" style="width: 100%; text-align: left;" onclick="toggleBrHelferSection()">
            + Optionale Einzelhelfer erfassen (<span id="br-helfer-count">0</span> erfasst)
          </button>
          <div id="br-helfer-collapse" class="br-helfer-box" style="display: none;">
            <div style="display: grid; grid-template-columns: 75px 1fr 85px auto; gap: 6px; margin-bottom: 6px;">
              <select id="br-h-funk" class="br-inp">
                <option value="GrFü">GrFü</option>
                <option value="TrFü">TrFü</option>
                <option value="KF">KF</option>
                <option value="He" selected>He</option>
                <option value="AGT">AGT</option>
                <option value="Sani">Sani</option>
              </select>
              <input type="text" id="br-h-name" class="br-inp" placeholder="Name, Vorname">
              <input type="text" id="br-h-zusatz" class="br-inp" placeholder="Zusatz">
              <button type="button" class="br-btn br-btn-primary" onclick="addTempBrHelfer()">+</button>
            </div>
            <div id="br-temp-helfer-list" style="font-size: 11px; color: #cbd5e1;"></div>
          </div>
        </div>

        <button type="button" class="br-btn br-btn-success" style="width: 100%; padding: 10px;" onclick="registerBrUnit()">
          Einheit im BR einbuchen
        </button>
      </div>

      <!-- RECHTE SPALTE: AKTUELLE LISTE IM BR -->
      <div class="br-panel">
        <div class="br-panel-header">
          <h3 class="br-panel-title">Registrierte Einheiten im Bereitstellungsraum</h3>
          <input type="text" id="br-search-units" class="br-inp" style="width: 240px;" placeholder="Nach Ort, Einheit, Platz filtern..." oninput="renderBrUnitsTable()">
        </div>

        <div class="br-table-wrap">
          <table class="br-table">
            <thead>
              <tr>
                <th>Stellplatz</th>
                <th>Organisation &amp; Herkunft</th>
                <th>Funkrufname / Fahrzeug</th>
                <th>Stärke</th>
                <th>Status</th>
                <th>Aktionen</th>
              </tr>
            </thead>
            <tbody id="br-units-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  populateOrganizationsDropdown(savedBl, savedOrg);
  onOrganisationChanged();
  renderBrUnitsTable();
}

function populateOrganizationsDropdown(blCode, preferredOrgId) {
  const orgSelect = document.getElementById('br-in-org');
  if (!orgSelect) return;

  const orgs = typeof getFilteredBosOrganizations === 'function'
    ? getFilteredBosOrganizations(blCode)
    : ((window.BOS_DATA && window.BOS_DATA.organisationen) ? window.BOS_DATA.organisationen : []);

  if (orgs.length === 0) {
    orgSelect.innerHTML = `<option value="">-- Keine Organisationen für ${blCode} --</option>`;
    return;
  }

  const validPreferred = orgs.some(o => o.id === preferredOrgId) ? preferredOrgId : orgs[0].id;
  orgSelect.innerHTML = `<option value="">-- Organisation wählen --</option>` +
    orgs.map(o => `<option value="${o.id}" ${o.id === validPreferred ? 'selected' : ''}>${o.name} (${o.rufname})</option>`).join('');
}

window.onBundeslandChanged = function() {
  const bl = document.getElementById('br-in-bl')?.value || 'BU';
  const currentOrg = document.getElementById('br-in-org')?.value || '';
  localStorage.setItem('thw_bos_bundesland', bl);

  populateOrganizationsDropdown(bl, currentOrg);
  onOrganisationChanged();
};

window.onOrganisationChanged = function() {
  const bl = document.getElementById('br-in-bl')?.value || 'BU';
  const orgId = document.getElementById('br-in-org')?.value || '';
  if (orgId) localStorage.setItem('thw_bos_last_org', orgId);

  const thwSel = document.getElementById('br-thw-selectors');
  const bosSel = document.getElementById('br-bos-selectors');
  const wacheBox = document.getElementById('br-wache-box');
  const nrBox = document.getElementById('br-nr-box');
  const ortBox = document.getElementById('br-ort-box');
  const ortLabel = document.getElementById('br-ort-label');

  if (orgId === 'THW') {
    if (thwSel) thwSel.style.display = 'grid';
    if (bosSel) bosSel.style.display = 'none';
    if (wacheBox) wacheBox.style.display = 'none';
    if (nrBox) nrBox.style.display = 'none';
    if (ortBox) ortBox.style.display = 'block';
    if (ortLabel) ortLabel.innerText = '5. Herkunftsort (OV) *';

    populateThwDropdowns();
  } else {
    if (thwSel) thwSel.style.display = 'none';
    if (bosSel) bosSel.style.display = 'block';
    if (ortLabel) ortLabel.innerText = '4. Herkunftsort / Dienststelle *';

    if (orgId === 'LUFTRETTUNG') {
      if (ortBox) ortBox.style.display = 'none';
      if (wacheBox) wacheBox.style.display = 'none';
      if (nrBox) nrBox.style.display = 'none';
    } else {
      if (ortBox) ortBox.style.display = 'block';
      if (wacheBox) wacheBox.style.display = 'block';
      if (nrBox) nrBox.style.display = 'block';
    }

    const fzSelect = document.getElementById('br-in-fz');
    if (fzSelect) {
      const vehicles = typeof getFilteredBosVehicles === 'function' ? getFilteredBosVehicles(bl, orgId) : [];
      if (!orgId) {
        fzSelect.innerHTML = `<option value="">-- Zuerst Organisation auswählen --</option>`;
      } else if (vehicles.length === 0) {
        fzSelect.innerHTML = `<option value="">-- Keine Fahrzeuge für diese Auswahl hinterlegt --</option>`;
      } else {
        fzSelect.innerHTML = `<option value="">-- Fahrzeug / Einheit wählen (${vehicles.length} verfügbar) --</option>` +
          vehicles.map(v => {
            const k = v.kennungen ? (v.kennungen[bl] || '') : '';
            return `<option value="${v.id}">${v.kurz} [${k}] – ${v.lang}</option>`;
          }).join('');
      }
    }
  }

  updateLiveBosCallsign();
};

function populateThwDropdowns() {
  const unitSel = document.getElementById('br-in-thw-unit');
  const kfzSel = document.getElementById('br-in-thw-kfz');
  if (!unitSel || !kfzSel) return;

  const units = typeof getThwUnitsFromJson === 'function' ? getThwUnitsFromJson() : [];
  const vehicles = typeof getThwVehiclesFromJson === 'function' ? getThwVehiclesFromJson() : [];

  unitSel.innerHTML = `<option value="">-- Einheit (vordere 2) --</option>` +
    units.map(u => `<option value="${u.code}">${u.code} – ${u.kurz} (${u.lang})</option>`).join('');

  kfzSel.innerHTML = `<option value="">-- Fahrzeug (hintere 2) --</option>` +
    vehicles.map(v => `<option value="${v.code}" data-typ="${v.stellplatz_typ}">${v.code} – ${v.kurz}</option>`).join('');
}

window.onThwSelectionChanged = function() {
  const kfzSel = document.getElementById('br-in-thw-kfz');
  const typSel = document.getElementById('br-in-fzgtyp');
  if (kfzSel && typSel && kfzSel.selectedOptions.length > 0) {
    const suggestedTyp = kfzSel.selectedOptions[0].getAttribute('data-typ');
    if (suggestedTyp) typSel.value = suggestedTyp;
  }
  updateLiveBosCallsign();
};

window.onBrVehicleSelected = function() {
  const fzId = document.getElementById('br-in-fz')?.value;
  if (window.BOS_DATA && fzId) {
    const fzObj = window.BOS_DATA.fahrzeuge.find(f => f.id === fzId);
    const typSelect = document.getElementById('br-in-fzgtyp');
    if (fzObj && fzObj.stellplatz_typ && typSelect) {
      typSelect.value = fzObj.stellplatz_typ;
    }
  }
  updateLiveBosCallsign();
};

window.updateLiveBosCallsign = function() {
  const bl = document.getElementById('br-in-bl')?.value || 'BU';
  const orgId = document.getElementById('br-in-org')?.value || '';
  const vehicleId = document.getElementById('br-in-fz')?.value || '';
  const ort = document.getElementById('br-in-ort')?.value || '';
  const wache = document.getElementById('br-in-wache')?.value || '1';
  const ordnungsNr = document.getElementById('br-in-nr')?.value || '1';
  const thwEinheitCode = document.getElementById('br-in-thw-unit')?.value || '';
  const thwKfzCode = document.getElementById('br-in-thw-kfz')?.value || '';

  const furnField = document.getElementById('br-in-furn');
  if (!furnField || typeof buildCompleteBosCallsign !== 'function') return;

  furnField.value = buildCompleteBosCallsign({
    bundeslandCode: bl,
    orgId,
    vehicleId,
    ort,
    wache,
    ordnungsNr,
    thwEinheitCode,
    thwKfzCode
  });
};

window.toggleBrHelferSection = function() {
  const box = document.getElementById('br-helfer-collapse');
  if (!box) return;
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
};

window.addTempBrHelfer = function() {
  const funktion = document.getElementById('br-h-funk')?.value || 'He';
  const name = document.getElementById('br-h-name')?.value.trim();
  const zusatz = document.getElementById('br-h-zusatz')?.value.trim();
  if (!name) return;

  brTempHelfer.push({ funktion, name, zusatz });
  document.getElementById('br-h-name').value = '';
  document.getElementById('br-h-zusatz').value = '';
  document.getElementById('br-helfer-count').innerText = brTempHelfer.length;
  renderTempBrHelferList();
};

function renderTempBrHelferList() {
  const listEl = document.getElementById('br-temp-helfer-list');
  if (!listEl) return;
  listEl.innerHTML = brTempHelfer.map((h, i) => `
    <div style="display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px solid #1e293b;">
      <span><strong>[${h.funktion}]</strong> ${h.name} ${h.zusatz ? '(' + h.zusatz + ')' : ''}</span>
      <button type="button" onclick="removeTempBrHelfer(${i})" style="background:none; border:none; color:#ef4444; cursor:pointer;">X</button>
    </div>
  `).join('');
}

window.removeTempBrHelfer = function(idx) {
  brTempHelfer.splice(idx, 1);
  document.getElementById('br-helfer-count').innerText = brTempHelfer.length;
  renderTempBrHelferList();
};

window.registerBrUnit = function() {
  const bl = document.getElementById('br-in-bl')?.value || '';
  const orgId = document.getElementById('br-in-org')?.value || '';
  const ort = document.getElementById('br-in-ort')?.value.trim() || '';
  const furn = document.getElementById('br-in-furn')?.value.trim() || '';
  const kz = document.getElementById('br-in-kz')?.value.trim() || '';
  const fzgTyp = document.getElementById('br-in-fzgtyp')?.value || 'lkw';
  const slotId = document.getElementById('br-in-slot')?.value || '';
  const zf = parseInt(document.getElementById('br-in-zf')?.value, 10) || 0;
  const uf = parseInt(document.getElementById('br-in-uf')?.value, 10) || 0;
  const he = parseInt(document.getElementById('br-in-he')?.value, 10) || 0;
  const veg = parseInt(document.getElementById('br-in-veg')?.value, 10) || 0;
  const status = document.getElementById('br-in-status')?.value || 'bereit';
  const tel = document.getElementById('br-in-tel')?.value.trim() || '';
  const bemerkung = document.getElementById('br-in-bemerkung')?.value.trim() || '';

  const orgObj = (window.BOS_DATA && window.BOS_DATA.organisationen)
    ? window.BOS_DATA.organisationen.find(o => o.id === orgId)
    : null;

  let einheitLabel = '';
  if (orgId === 'THW') {
    const uCode = document.getElementById('br-in-thw-unit')?.value || '';
    const kCode = document.getElementById('br-in-thw-kfz')?.value || '';
    const uObj = (window.BOS_DATA && window.BOS_DATA.fahrzeuge)
      ? window.BOS_DATA.fahrzeuge.find(f => f.organisationen.includes('THW') && f.kennungen.BU === `${uCode}/00`)
      : null;
    const kObj = (window.BOS_DATA && window.BOS_DATA.fahrzeuge)
      ? window.BOS_DATA.fahrzeuge.find(f => f.organisationen.includes('THW') && f.kennungen.BU === `--/${kCode}`)
      : null;
    einheitLabel = [uObj ? uObj.kurz : uCode, kObj ? kObj.kurz : kCode].filter(Boolean).join(' / ') || furn;
  } else {
    const vehicleId = document.getElementById('br-in-fz')?.value || '';
    const fzObj = (window.BOS_DATA && window.BOS_DATA.fahrzeuge)
      ? window.BOS_DATA.fahrzeuge.find(f => f.id === vehicleId)
      : null;
    einheitLabel = fzObj ? `${fzObj.kurz} – ${fzObj.lang}` : furn;
  }

  const ovLabel = [orgObj ? orgObj.name : orgId, ort].filter(Boolean).join(' – ') || 'Einheit';

  if (!furn && !einheitLabel) {
    alert('Bitte mindestens eine Einheit/ein Fahrzeug oder einen Funkrufnamen angeben.');
    return;
  }

  const unitId = 'br_unit_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const ankunft = new Date().toTimeString().slice(0, 5) + ' Uhr';

  const newUnit = {
    id: unitId,
    bundesland: bl,
    orgId,
    ort,
    ov: ovLabel,
    einheit: einheitLabel,
    furn: furn || einheitLabel,
    kz,
    fzgTyp,
    slotId,
    zf,
    uf,
    he,
    veg,
    status,
    tel,
    bemerkung,
    ankunft,
    einsatzOrt: '',
    helfer: [...brTempHelfer]
  };

  brUnits.push(newUnit);

  if (typeof addCentralEtbEntry === 'function') {
  addCentralEtbEntry({
    quelle: 'Bereitstellungsraum',
    richtung: 'Eingang',
    vonAn: `${newUnit.furn} (${newUnit.ov})`,
    text: `Eintreffen im ${brMeta.name}: ${newUnit.ov} – ${newUnit.einheit} (${newUnit.furn}, Stärke ${zf}/${uf}/${he}/${zf + uf + he}) registriert.`,
    veranlassung: 'Meldekopf BR'
  });
}

  if (slotId) {
    const slot = brSlots.find(s => s.id === slotId);
    if (slot) slot.unitId = unitId;
  }

  brTempHelfer = [];
  saveBrUnits();
  saveBrSlots();
  if (typeof renderEtbSideDrawerFeed === 'function') renderEtbSideDrawerFeed();
  renderBrApp();
};

function renderBrUnitsTable() {
  const tbody = document.getElementById('br-units-tbody');
  if (!tbody) return;

  const query = (document.getElementById('br-search-units')?.value || '').toLowerCase().trim();
  const filtered = brUnits.filter(u => {
    const slot = brSlots.find(s => s.id === u.slotId);
    const slotStr = slot ? `sektor ${slot.sektor} platz ${slot.nummer}` : '';
    return !query ||
      u.ov.toLowerCase().includes(query) ||
      u.einheit.toLowerCase().includes(query) ||
      u.furn.toLowerCase().includes(query) ||
      slotStr.includes(query);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 24px; color: #64748b;">Keine Einheiten im Bereitstellungsraum erfasst.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(u => {
    const slot = brSlots.find(s => s.id === u.slotId);
    const isAusgerueckt = u.status === 'im_einsatz';
    const slotText = isAusgerueckt
      ? `<span class="br-status-pill st-einsatz">Ausgerückt (${u.einsatzOrt || 'Einsatz'})</span>`
      : (slot ? `Sektor ${slot.sektor} – Platz ${slot.nummer}` : 'Ohne Platz');

    const ges = (parseInt(u.zf, 10) || 0) + (parseInt(u.uf, 10) || 0) + (parseInt(u.he, 10) || 0);

    return `
      <tr style="${isAusgerueckt ? 'opacity: 0.85; background: rgba(168,85,247,0.06);' : ''}">
        <td style="font-weight: 700; color: #60a5fa;">${slotText}</td>
        <td>
          <strong style="color: var(--text-main, #f8fafc);">${u.ov}</strong><br>
          <span style="color: var(--text-muted, #94a3b8);">${u.einheit}</span>
        </td>
        <td>
          <span style="color: var(--text-main, #e2e8f0); font-weight: 600;">${u.furn}</span><br>
          <span style="font-size: 11px; color: #64748b;">${u.kz || '-'} | Ankunft: ${u.ankunft}</span>
        </td>
        <td style="font-weight: 700; font-variant-numeric: tabular-nums;">${u.zf}/${u.uf}/${u.he} = ${ges}</td>
        <td>
          ${isAusgerueckt
            ? `<button class="br-btn br-btn-sm br-btn-success" onclick="returnUnitToBr('${u.id}')">Wieder im BR einrücken</button>`
            : `<select class="br-inp" style="padding: 4px 6px; font-size: 11px;" onchange="changeBrUnitStatus('${u.id}', this.value)">
                <option value="bereit" ${u.status === 'bereit' ? 'selected' : ''}>Einsatzbereit</option>
                <option value="versorgung" ${u.status === 'versorgung' ? 'selected' : ''}>Versorgung</option>
                <option value="ruhe" ${u.status === 'ruhe' ? 'selected' : ''}>Ruhezeit</option>
                <option value="zulauf" ${u.status === 'zulauf' ? 'selected' : ''}>Im Zulauf</option>
              </select>`
          }
        </td>
        <td>
          <div style="display: flex; gap: 4px; flex-wrap: wrap;">
            <button class="br-btn br-btn-sm br-btn-ghost" onclick="openEditBrUnitModal('${u.id}')" title="Fahrzeug- & Einheitsdaten bearbeiten">Bearbeiten</button>
            <button class="br-btn br-btn-sm br-btn-primary" onclick="printWindschutzscheibenLaufzettel('${u.id}')">Laufzettel</button>
            <button class="br-btn br-btn-sm br-btn-danger" onclick="removeBrUnit('${u.id}')" title="Endgültig aus BR löschen">X</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.changeBrUnitStatus = function(unitId, newStatus) {
  const u = brUnits.find(x => x.id === unitId);
  if (!u) return;
  u.status = newStatus;
  saveBrUnits();
  updateBrKpis();
};

window.returnUnitToBr = function(unitId) {
  const u = brUnits.find(x => x.id === unitId);
  if (!u) return;

  u.status = 'bereit';
  u.ankunft = new Date().toTimeString().slice(0, 5) + ' Uhr (Rückkehr)';

  const freeSlot = brSlots.find(s => !s.unitId && s.typ === u.fzgTyp) || brSlots.find(s => !s.unitId);
  if (freeSlot) {
    freeSlot.unitId = u.id;
    u.slotId = freeSlot.id;
  }

  if (typeof addCentralEtbEntry === 'function') {
  addCentralEtbEntry({
    quelle: 'Bereitstellungsraum',
    richtung: 'Eingang',
    vonAn: `${u.furn} (${u.ov})`,
    text: `Rückkehr in ${brMeta.name}: ${u.ov} (${u.einheit}, ${u.furn}) wieder im Bereitstellungsraum eingetroffen.`,
    veranlassung: 'Meldekopf BR'
  });
}

  saveBrUnits();
  saveBrSlots();
  if (typeof renderEtbSideDrawerFeed === 'function') renderEtbSideDrawerFeed();
  renderBrApp();
};

window.removeBrUnit = function(unitId) {
  if (!confirm('Einheit endgültig aus der BR-Liste löschen?')) return;
  const u = brUnits.find(x => x.id === unitId);
  if (u && u.slotId) {
    const slot = brSlots.find(s => s.id === u.slotId);
    if (slot) slot.unitId = null;
  }
  brUnits = brUnits.filter(x => x.id !== unitId);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync('thw_br_units_v1', unitId);
  saveBrUnits();
  saveBrSlots();
  if (typeof renderEtbSideDrawerFeed === 'function') renderEtbSideDrawerFeed();
  renderBrApp();
};

// =========================================================================
// BEARBEITUNGS-OVERLAYS (EINHEITEN/FAHRZEUGE & EINZELHELFER)
// =========================================================================

window.closeBrModal = function() {
  const backdrop = document.getElementById('br-modal-backdrop');
  if (backdrop) backdrop.style.display = 'none';
};

window.closeBrModalOnBackdrop = function(event) {
  if (event.target && event.target.id === 'br-modal-backdrop') {
    closeBrModal();
  }
};

window.openEditBrUnitModal = function(unitId) {
  const u = brUnits.find(x => x.id === unitId);
  if (!u) return;

  const backdrop = document.getElementById('br-modal-backdrop');
  const content = document.getElementById('br-modal-content');
  if (!backdrop || !content) return;

  // Freie Stellplätze + der aktuell eigene Stellplatz
  const selectableSlots = brSlots.filter(s => !s.unitId || s.id === u.slotId);

  content.innerHTML = `
    <div class="br-modal-header">
      <h3 class="br-modal-title">Einheit / Fahrzeug bearbeiten</h3>
      <button type="button" class="br-btn br-btn-sm br-btn-ghost" onclick="closeBrModal()">Schließen</button>
    </div>

    <div style="display: flex; flex-direction: column; gap: 10px;">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
        <div>
          <label class="br-lbl">Funkrufname (FuRn) *</label>
          <input type="text" id="edit-u-furn" class="br-inp" value="${escapeHtmlAttr(u.furn)}">
        </div>
        <div>
          <label class="br-lbl">Kennzeichen</label>
          <input type="text" id="edit-u-kz" class="br-inp" value="${escapeHtmlAttr(u.kz || '')}">
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
        <div>
          <label class="br-lbl">Organisation / Herkunft *</label>
          <input type="text" id="edit-u-ov" class="br-inp" value="${escapeHtmlAttr(u.ov)}">
        </div>
        <div>
          <label class="br-lbl">Einheit / Fahrzeugtyp *</label>
          <input type="text" id="edit-u-einheit" class="br-inp" value="${escapeHtmlAttr(u.einheit)}">
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
        <div>
          <label class="br-lbl">Stellplatzgröße</label>
          <select id="edit-u-fzgtyp" class="br-inp">
            <option value="gespann" ${u.fzgTyp === 'gespann' ? 'selected' : ''}>LKW-Gespann (4,0 m × 19,5 m)</option>
            <option value="lkw" ${u.fzgTyp === 'lkw' ? 'selected' : ''}>LKW / GKW / MzGW (4,0 m × 11,5 m)</option>
            <option value="pkw" ${u.fzgTyp === 'pkw' ? 'selected' : ''}>PKW / MTW (3,5 m × 6,5 m)</option>
          </select>
        </div>
        <div>
          <label class="br-lbl">Zugewiesener Stellplatz</label>
          <select id="edit-u-slot" class="br-inp" ${u.status === 'im_einsatz' ? 'disabled' : ''}>
            <option value="">-- Kein fester Platz --</option>
            ${selectableSlots.map(s => `<option value="${s.id}" ${s.id === u.slotId ? 'selected' : ''}>Sektor ${s.sektor} – Platz ${s.nummer} (${s.typ.toUpperCase()})</option>`).join('')}
          </select>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px;">
        <div>
          <label class="br-lbl">ZF</label>
          <input type="number" min="0" id="edit-u-zf" class="br-inp" value="${u.zf || 0}">
        </div>
        <div>
          <label class="br-lbl">UF</label>
          <input type="number" min="0" id="edit-u-uf" class="br-inp" value="${u.uf || 0}">
        </div>
        <div>
          <label class="br-lbl">HE</label>
          <input type="number" min="0" id="edit-u-he" class="br-inp" value="${u.he || 0}">
        </div>
        <div>
          <label class="br-lbl">Davon Veg.</label>
          <input type="number" min="0" id="edit-u-veg" class="br-inp" value="${u.veg || 0}">
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
        <div>
          <label class="br-lbl">Status</label>
          <select id="edit-u-status" class="br-inp">
            <option value="bereit" ${u.status === 'bereit' ? 'selected' : ''}>Einsatzbereit / Abmarschbereit</option>
            <option value="versorgung" ${u.status === 'versorgung' ? 'selected' : ''}>Versorgung (Tanken / Verpflegung)</option>
            <option value="ruhe" ${u.status === 'ruhe' ? 'selected' : ''}>Ruhezeit aktiv</option>
            <option value="zulauf" ${u.status === 'zulauf' ? 'selected' : ''}>Im Zulauf (Voranmeldung)</option>
            <option value="im_einsatz" ${u.status === 'im_einsatz' ? 'selected' : ''}>Im Einsatz (ausgerückt)</option>
          </select>
        </div>
        <div>
          <label class="br-lbl">Telefon Einheitsführer</label>
          <input type="text" id="edit-u-tel" class="br-inp" value="${escapeHtmlAttr(u.tel || '')}">
        </div>
      </div>

      <div>
        <label class="br-lbl">Sondergerät / Besonderheiten / Tankstand</label>
        <input type="text" id="edit-u-bemerkung" class="br-inp" value="${escapeHtmlAttr(u.bemerkung || '')}">
      </div>

      <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px;">
        <button type="button" class="br-btn br-btn-ghost" onclick="closeBrModal()">Abbrechen</button>
        <button type="button" class="br-btn br-btn-success" onclick="saveEditedBrUnit('${u.id}')">Änderungen speichern</button>
      </div>
    </div>
  `;

  backdrop.style.display = 'flex';
};

window.saveEditedBrUnit = function(unitId) {
  const u = brUnits.find(x => x.id === unitId);
  if (!u) return;

  const newFurn = document.getElementById('edit-u-furn')?.value.trim();
  const newOv = document.getElementById('edit-u-ov')?.value.trim();
  const newEinheit = document.getElementById('edit-u-einheit')?.value.trim();

  if (!newFurn || !newOv) {
    alert('Bitte mindestens Funkrufname und Organisation/Herkunft angeben.');
    return;
  }

  const newStatus = document.getElementById('edit-u-status')?.value || u.status;
  const newSlotId = newStatus === 'im_einsatz' ? '' : (document.getElementById('edit-u-slot')?.value || '');

  // Alte Stellplatz-Zuordnung bereinigen
  if (u.slotId && u.slotId !== newSlotId) {
    const oldSlot = brSlots.find(s => s.id === u.slotId);
    if (oldSlot) oldSlot.unitId = null;
  }

  // Neuen Stellplatz belegen
  if (newSlotId) {
    const targetSlot = brSlots.find(s => s.id === newSlotId);
    if (targetSlot) targetSlot.unitId = u.id;
  }

  u.furn = newFurn;
  u.kz = document.getElementById('edit-u-kz')?.value.trim() || '';
  u.ov = newOv;
  u.einheit = newEinheit || u.einheit;
  u.fzgTyp = document.getElementById('edit-u-fzgtyp')?.value || u.fzgTyp;
  u.slotId = newSlotId;
  u.zf = parseInt(document.getElementById('edit-u-zf')?.value, 10) || 0;
  u.uf = parseInt(document.getElementById('edit-u-uf')?.value, 10) || 0;
  u.he = parseInt(document.getElementById('edit-u-he')?.value, 10) || 0;
  u.veg = parseInt(document.getElementById('edit-u-veg')?.value, 10) || 0;
  u.status = newStatus;
  u.tel = document.getElementById('edit-u-tel')?.value.trim() || '';
  u.bemerkung = document.getElementById('edit-u-bemerkung')?.value.trim() || '';

  saveBrUnits();
  saveBrSlots();
  closeBrModal();
  renderBrApp();
};

window.openEditBrHelferModal = function(unitId, helferIdx) {
  const u = brUnits.find(x => x.id === unitId);
  if (!u) return;

  const isNew = (helferIdx === null || helferIdx === undefined || helferIdx < 0);
  const h = isNew ? { funktion: 'He', name: '', zusatz: '' } : (u.helfer && u.helfer[helferIdx]);
  if (!h) return;

  const backdrop = document.getElementById('br-modal-backdrop');
  const content = document.getElementById('br-modal-content');
  if (!backdrop || !content) return;

  content.innerHTML = `
    <div class="br-modal-header">
      <h3 class="br-modal-title">${isNew ? 'Einzelhelfer hinzufügen' : 'Einzelhelfer bearbeiten'}</h3>
      <button type="button" class="br-btn br-btn-sm br-btn-ghost" onclick="closeBrModal()">Schließen</button>
    </div>

    <div style="display: flex; flex-direction: column; gap: 10px;">
      <div>
        <label class="br-lbl">Zugeordnete Einheit / Fahrzeug *</label>
        <select id="edit-h-unit" class="br-inp">
          ${brUnits.map(unit => `<option value="${unit.id}" ${unit.id === unitId ? 'selected' : ''}>${unit.furn} (${unit.ov})</option>`).join('')}
        </select>
      </div>

      <div style="display: grid; grid-template-columns: 110px 1fr; gap: 8px;">
        <div>
          <label class="br-lbl">Funktion</label>
          <select id="edit-h-funk" class="br-inp">
            ${['ZFü', 'GrFü', 'TrFü', 'KF', 'He', 'AGT', 'Sani', 'Sprechfunker'].map(fn =>
              `<option value="${fn}" ${h.funktion === fn ? 'selected' : ''}>${fn}</option>`
            ).join('')}
          </select>
        </div>
        <div>
          <label class="br-lbl">Name, Vorname *</label>
          <input type="text" id="edit-h-name" class="br-inp" value="${escapeHtmlAttr(h.name)}" placeholder="Mustermann, Max">
        </div>
      </div>

      <div>
        <label class="br-lbl">Zusatzqualifikation / Bemerkung</label>
        <input type="text" id="edit-h-zusatz" class="br-inp" value="${escapeHtmlAttr(h.zusatz || '')}" placeholder="z. B. AGT, CE-Führerschein, Kettensäge">
      </div>

      <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px;">
        <button type="button" class="br-btn br-btn-ghost" onclick="closeBrModal()">Abbrechen</button>
        <button type="button" class="br-btn br-btn-success" onclick="saveEditedBrHelfer('${unitId}', ${isNew ? -1 : helferIdx})">Speichern</button>
      </div>
    </div>
  `;

  backdrop.style.display = 'flex';
};

window.saveEditedBrHelfer = function(oldUnitId, helferIdx) {
  const name = document.getElementById('edit-h-name')?.value.trim();
  const funktion = document.getElementById('edit-h-funk')?.value || 'He';
  const zusatz = document.getElementById('edit-h-zusatz')?.value.trim() || '';
  const targetUnitId = document.getElementById('edit-h-unit')?.value || oldUnitId;

  if (!name) {
    alert('Bitte einen Namen eingeben.');
    return;
  }

  const oldUnit = brUnits.find(x => x.id === oldUnitId);
  const targetUnit = brUnits.find(x => x.id === targetUnitId);
  if (!targetUnit) return;
  if (!Array.isArray(targetUnit.helfer)) targetUnit.helfer = [];

  if (helferIdx >= 0 && oldUnit && Array.isArray(oldUnit.helfer)) {
    oldUnit.helfer.splice(helferIdx, 1);
  }

  targetUnit.helfer.push({ funktion, name, zusatz });

  saveBrUnits();
  closeBrModal();
  renderBrApp();
};

window.deleteBrHelfer = function(unitId, helferIdx) {
  if (!confirm('Diesen Einzelhelfer wirklich entfernen?')) return;
  const u = brUnits.find(x => x.id === unitId);
  if (!u || !Array.isArray(u.helfer)) return;
  u.helfer.splice(helferIdx, 1);
  saveBrUnits();
  renderBrApp();
};

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// =========================================================================
// WINDSCHUTZSCHEIBEN-LAUFZETTEL (DRUCKFUNKTION)
// =========================================================================

window.printWindschutzscheibenLaufzettel = function(unitId) {
  const u = brUnits.find(x => x.id === unitId);
  if (!u) return;

  const slot = brSlots.find(s => s.id === u.slotId);
  const platzTitel = slot ? `SEKTOR ${slot.sektor} – PLATZ ${slot.nummer}` : 'KEIN FESTER STELLPLATZ';
  const ges = (parseInt(u.zf, 10) || 0) + (parseInt(u.uf, 10) || 0) + (parseInt(u.he, 10) || 0);
  const typInfo = FAHRZEUG_MASSE[u.fzgTyp]?.label || u.fzgTyp;

  const sheet = document.getElementById('br-print-sheet');
  if (!sheet) return;

  sheet.innerHTML = `
    <div style="border: 4px solid #003399; padding: 24px; max-width: 780px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 16px;">
        <div>
          <div style="font-size: 14px; font-weight: bold; text-transform: uppercase;">Technisches Hilfswerk – Bereitstellungsraum</div>
          <div style="font-size: 22px; font-weight: 900; color: #003399;">FAHRZEUG-LAUFZETTEL (WINDSCHUTZSCHEIBE)</div>
        </div>
        <div style="text-align: right; font-size: 12px;">
          <strong>BR:</strong> ${brMeta.name}<br>
          <strong>Datum:</strong> ${new Date().toLocaleDateString('de-DE')}
        </div>
      </div>

      <div style="background: #003399; color: #ffffff; text-align: center; padding: 18px; margin-bottom: 20px; border-radius: 6px;">
        <div style="font-size: 13px; letter-spacing: 2px; text-transform: uppercase;">Zugewiesener Stellplatz</div>
        <div style="font-size: 38px; font-weight: 900; margin-top: 4px;">${platzTitel}</div>
      </div>

      <table style="width: 100%; border-collapse: collapse; font-size: 15px; margin-bottom: 20px;">
        <tr>
          <td style="border: 1px solid #000; padding: 10px; width: 35%; font-weight: bold; background: #f1f5f9;">Organisation / Herkunft:</td>
          <td style="border: 1px solid #000; padding: 10px; font-size: 18px; font-weight: bold;">${u.ov}</td>
        </tr>
        <tr>
          <td style="border: 1px solid #000; padding: 10px; font-weight: bold; background: #f1f5f9;">Funkrufname (FuRn):</td>
          <td style="border: 1px solid #000; padding: 10px; font-size: 18px; font-weight: bold;">${u.furn}</td>
        </tr>
        <tr>
          <td style="border: 1px solid #000; padding: 10px; font-weight: bold; background: #f1f5f9;">Fahrzeug / Kennzeichen:</td>
          <td style="border: 1px solid #000; padding: 10px;">${u.einheit} | Kz: ${u.kz || '-'} (${typInfo})</td>
        </tr>
        <tr>
          <td style="border: 1px solid #000; padding: 10px; font-weight: bold; background: #f1f5f9;">Ist-Stärke / Eintreffzeit:</td>
          <td style="border: 1px solid #000; padding: 10px;"><strong>${u.zf} / ${u.uf} / ${u.he} = ${ges}</strong> (Ankunft: ${u.ankunft})</td>
        </tr>
        <tr>
          <td style="border: 1px solid #000; padding: 10px; font-weight: bold; background: #f1f5f9;">Telefon Einheitsführer:</td>
          <td style="border: 1px solid #000; padding: 10px; font-weight: bold;">${u.tel || '__________________________'}</td>
        </tr>
        <tr>
          <td style="border: 1px solid #000; padding: 10px; font-weight: bold; background: #f1f5f9;">Besonderheiten / Gerät:</td>
          <td style="border: 1px solid #000; padding: 10px;">${u.bemerkung || '-'}</td>
        </tr>
      </table>

      <div style="border: 2px solid #000; padding: 14px; margin-bottom: 16px;">
        <div style="font-weight: bold; font-size: 14px; margin-bottom: 10px; text-transform: uppercase;">Hinweise &amp; Checkliste nach dem Einparken:</div>
        <div style="font-size: 13px; line-height: 1.8;">
          [ ] Dieser Zettel ist gut sichtbar hinter der Windschutzscheibe auszulegen.<br>
          [ ] Fahrzeug so abstellen, dass ein Ausfahren ohne Rangieren möglich ist.<br>
          [ ] Erfassungsbogen (EBB) am Meldekopf abgegeben.<br>
          [ ] Verpflegungs- und Betriebsstoffbedarf gemeldet.<br>
          [ ] Ständige Erreichbarkeit über Funk / Mobiltelefon sichergestellt.
        </div>
      </div>

      <div style="font-size: 11px; color: #475569; text-align: center;">
        Erstellt mit THW FOKUS – Bei Abruf aus dem Bereitstellungsraum am Meldekopf abmelden.
      </div>
    </div>
  `;

  window.print();
};

// =========================================================================
// TAB 3: FAHRZEUG- & PERSONALÜBERSICHT IM BR (MIT BEARBEITUNGS-BUTTONS)
// =========================================================================

function renderUebersichtTab() {
  const container = document.getElementById('br-tab-content');
  if (!container) return;

  const alleHelfer = [];
  brUnits.forEach(u => {
    (u.helfer || []).forEach((h, hIdx) => {
      alleHelfer.push({
        unitId: u.id,
        helferIdx: hIdx,
        ov: u.ov,
        einheit: u.einheit,
        furn: u.furn,
        status: u.status,
        funktion: h.funktion,
        name: h.name,
        zusatz: h.zusatz
      });
    });
  });

  container.innerHTML = `
    <div class="br-equal-split">
      <!-- FAHRZEUGÜBERSICHT -->
      <div class="br-panel">
        <div class="br-panel-header">
          <h3 class="br-panel-title">Fahrzeugübersicht (${brUnits.length} Fahrzeuge / Einheiten)</h3>
        </div>
        <div class="br-table-wrap">
          <table class="br-table">
            <thead>
              <tr>
                <th>Funkrufname</th>
                <th>Kennzeichen</th>
                <th>Organisation / Ort</th>
                <th>Typ</th>
                <th>Standort</th>
                <th>Aktion</th>
              </tr>
            </thead>
            <tbody>
              ${brUnits.length === 0
                ? `<tr><td colspan="6" style="padding: 20px; text-align: center; color: #64748b;">Keine Fahrzeuge registriert.</td></tr>`
                : brUnits.map(u => {
                    const slot = brSlots.find(s => s.id === u.slotId);
                    const ort = u.status === 'im_einsatz'
                      ? `Im Einsatz (${u.einsatzOrt || '-'})`
                      : (slot ? `BR Sektor ${slot.sektor} – Platz ${slot.nummer}` : 'BR ohne Platz');
                    return `
                      <tr>
                        <td style="font-weight: 700; color: #60a5fa;">${u.furn}</td>
                        <td>${u.kz || '-'}</td>
                        <td>
                          <strong>${u.ov}</strong><br>
                          <span style="font-size: 11px; color: var(--text-muted, #8fa0bc);">${u.einheit}</span>
                        </td>
                        <td style="text-transform: uppercase;">${u.fzgTyp}</td>
                        <td>${ort}</td>
                        <td>
                          <button class="br-btn br-btn-sm br-btn-ghost" onclick="openEditBrUnitModal('${u.id}')">Bearbeiten</button>
                        </td>
                      </tr>
                    `;
                  }).join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- PERSONALÜBERSICHT -->
      <div class="br-panel">
        <div class="br-panel-header">
          <h3 class="br-panel-title">Personal- &amp; Qualifikationsübersicht (${alleHelfer.length})</h3>
          ${brUnits.length > 0
            ? `<button class="br-btn br-btn-sm br-btn-primary" onclick="openEditBrHelferModal('${brUnits[0].id}', -1)">+ Helfer hinzufügen</button>`
            : ''
          }
        </div>
        <div class="br-table-wrap">
          <table class="br-table">
            <thead>
              <tr>
                <th>Name, Vorname</th>
                <th>Funktion</th>
                <th>Zusatzqualifikation</th>
                <th>Einheit / Ort</th>
                <th>Status</th>
                <th>Aktion</th>
              </tr>
            </thead>
            <tbody>
              ${alleHelfer.length === 0
                ? `<tr><td colspan="6" style="padding: 20px; text-align: center; color: #64748b;">Keine namentlichen Einzelhelfer beim Meldekopf hinterlegt.</td></tr>`
                : alleHelfer.map(h => `
                    <tr>
                      <td style="font-weight: 700; color: var(--text-main, #f8fafc);">${h.name}</td>
                      <td>${h.funktion}</td>
                      <td style="color: #fbbf24;">${h.zusatz || '-'}</td>
                      <td>
                        <strong>${h.furn}</strong><br>
                        <span style="font-size: 11px; color: var(--text-muted, #8fa0bc);">${h.ov}</span>
                      </td>
                      <td>${h.status === 'im_einsatz' ? 'Im Einsatz' : 'Im BR'}</td>
                      <td>
                        <div style="display: flex; gap: 4px;">
                          <button class="br-btn br-btn-sm br-btn-ghost" onclick="openEditBrHelferModal('${h.unitId}', ${h.helferIdx})">Bearbeiten</button>
                          <button class="br-btn br-btn-sm br-btn-danger" onclick="deleteBrHelfer('${h.unitId}', ${h.helferIdx})">X</button>
                        </div>
                      </td>
                    </tr>
                  `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// TAB 2: BR-KARTE (SATELLIT + OFFLINE) & INTERAKTIVER PARKPLATZ-EDITOR
// =========================================================================

function renderKarteTab() {
  const container = document.getElementById('br-tab-content');
  if (!container) return;

  container.innerHTML = `
    <div class="br-map-layout">
      <!-- LINKE WERKZEUGLEISTE -->
      <div class="br-panel" style="display: flex; flex-direction: column; gap: 10px;">
        <div class="br-panel-header" style="margin-bottom: 0;">
          <h3 class="br-panel-title">Parkplatz-Editor &amp; Flächen</h3>
        </div>

        <div>
          <label class="br-lbl">Kartenansicht / Offline-Modus:</label>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px;">
            <button type="button" class="br-btn ${brMapLayerMode === 'satellite' ? 'br-btn-primary' : 'br-btn-ghost'}" onclick="setBrMapLayer('satellite')">Satellit</button>
            <button type="button" class="br-btn ${brMapLayerMode === 'osm' ? 'br-btn-primary' : 'br-btn-ghost'}" onclick="setBrMapLayer('osm')">Karte</button>
            <button type="button" class="br-btn ${brMapLayerMode === 'offline' ? 'br-btn-warn' : 'br-btn-ghost'}" onclick="setBrMapLayer('offline')">Offline-Raster</button>
          </div>
        </div>

        <!-- OFFLINE-HINTERGRUNDBILD -->
        <div style="background: var(--bg-main, #0b111e); border: 1px solid var(--border-color, #334155); border-radius: 6px; padding: 8px; display: ${brMapLayerMode === 'offline' ? 'flex' : 'none'}; flex-direction: column; gap: 6px;">
          <label class="br-lbl" style="color: #fbbf24;">Offline-Hintergrundbild (Luftbild / Lageplan):</label>
          <input type="file" id="br-offline-img-input" accept="image/*" class="br-inp" style="padding: 4px;" onchange="handleOfflineBgImageUpload(event)">
          
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <div>
              <label class="br-lbl">Bildbreite real (Meter):</label>
              <input type="number" id="br-offline-width-m" class="br-inp" min="10" max="5000" step="5"
                     value="${brOfflineImageData.widthMeters || 250}" onchange="updateOfflineBgImageScale()">
            </div>
            <div>
              <label class="br-lbl">Deckkraft (%):</label>
              <input type="number" id="br-offline-opacity" class="br-inp" min="10" max="100" step="10"
                     value="${Math.round((brOfflineImageData.opacity || 0.9) * 100)}" onchange="updateOfflineBgImageScale()">
            </div>
          </div>

          ${brOfflineImageData.dataUrl
            ? `<button type="button" class="br-btn br-btn-danger" onclick="removeOfflineBgImage()">Hintergrundbild entfernen</button>`
            : `<span style="font-size: 10.5px; color: #94a3b8;">Drohnenfoto, Hallenplan oder Kartenscreenshot wählen.</span>`
          }
        </div>

        <div>
          <label class="br-lbl">BR-Standort zentrieren (Adresse / Ort):</label>
          <div style="display: flex; gap: 4px;">
            <input type="text" id="br-geo-search" class="br-inp" placeholder="Ort oder Adresse eingeben...">
            <button type="button" class="br-btn br-btn-primary" onclick="geocodeBrLocation()">Los</button>
          </div>
        </div>

        <hr class="br-section-divider" style="margin: 2px 0;">

        <div>
          <label class="br-lbl">Fahrzeug-Maßstab (Reale Größe):</label>
          <select id="br-ed-typ" class="br-inp">
            <option value="gespann">LKW-Gespann (4,0 m × 19,5 m)</option>
            <option value="lkw">LKW / GKW / MzGW (4,0 m × 11,5 m)</option>
            <option value="pkw">PKW / MTW (3,5 m × 6,5 m)</option>
          </select>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px;">
          <div>
            <label class="br-lbl">Sektor</label>
            <input type="text" id="br-ed-sektor" class="br-inp" value="A">
          </div>
          <div>
            <label class="br-lbl">Start-Nr.</label>
            <input type="number" id="br-ed-startnr" class="br-inp" value="${brSlots.length + 1}">
          </div>
          <div>
            <label class="br-lbl">Winkel (°)</label>
            <input type="number" id="br-ed-winkel" class="br-inp" value="0" step="15" min="0" max="360">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
          <div>
            <label class="br-lbl">Anzahl Reihe</label>
            <input type="number" id="br-ed-anzahl" class="br-inp" value="5" min="1" max="30">
          </div>
          <div>
            <label class="br-lbl">Abstand (m)</label>
            <input type="number" id="br-ed-abstand" class="br-inp" value="5.0" step="0.5">
          </div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 5px;">
          <button type="button" id="btn-mode-select" class="br-btn ${brEditorMode === 'select' ? 'br-btn-success' : 'br-btn-ghost'}" onclick="setBrEditorMode('select')">
            Modus: Auswählen / Verschieben / Bearbeiten
          </button>
          <button type="button" id="btn-mode-single" class="br-btn ${brEditorMode === 'add_slot' ? 'br-btn-warn' : 'br-btn-ghost'}" onclick="setBrEditorMode('add_slot')">
            Modus: 1 Stellplatz per Kartenklick setzen
          </button>
          <button type="button" id="btn-mode-row" class="br-btn ${brEditorMode === 'add_row' ? 'br-btn-warn' : 'br-btn-ghost'}" onclick="setBrEditorMode('add_row')">
            Modus: Parkreihe per Kartenklick setzen
          </button>
        </div>

        <hr class="br-section-divider" style="margin: 2px 0;">

        <!-- INFRASTRUKTUR ALS FLÄCHE ZEICHNEN -->
        <div>
          <label class="br-lbl">Infrastruktur-Fläche auf Karte zeichnen:</label>
          <div style="display: flex; gap: 4px; margin-bottom: 5px;">
            <select id="br-infra-typ" class="br-inp" onchange="syncInfraNameInput()">
              <option value="Meldekopf">Meldekopf (Ein-/Ausfahrt)</option>
              <option value="Verpflegung">Verpflegungsausgabe</option>
              <option value="Tankpunkt">Tankpunkt / Betriebsstoff</option>
              <option value="Sanitätsstelle">Sanitätsstelle</option>
              <option value="Unterkunft">Unterkunft / Ruhebereich</option>
            </select>
            <button type="button" id="btn-mode-infra" class="br-btn ${brEditorMode === 'draw_infra' ? 'br-btn-warn' : 'br-btn-primary'}" onclick="startDrawInfraPolygon()">Fläche</button>
          </div>
          <div id="br-infra-draw-actions" style="display: ${brEditorMode === 'draw_infra' ? 'flex' : 'none'}; flex-direction: column; gap: 5px; background: var(--bg-main, #0b111e); padding: 8px; border-radius: 5px; border: 1px solid #f59e0b;">
            <div id="br-infra-pts-count" style="font-size: 11px; color: #fbbf24; font-weight: 700;">Eckpunkte gesetzt: ${brDraftInfraPoints.length} (mind. 3)</div>
            <input type="text" id="br-infra-custom-name" class="br-inp" placeholder="Bezeichnung (z. B. Meldekopf Nord)">
            <div style="display: flex; gap: 4px;">
              <button type="button" class="br-btn br-btn-success" style="flex: 1;" onclick="finishDrawInfraPolygon()">Fläche speichern</button>
              <button type="button" class="br-btn br-btn-danger" onclick="cancelDrawInfraPolygon()">Abbruch</button>
            </div>
          </div>
        </div>

        <div style="margin-top: 4px; display: flex; gap: 6px;">
          <button type="button" class="br-btn br-btn-danger" style="flex: 1;" onclick="clearAllBrSlots()">Alle Stellplätze löschen</button>
        </div>
      </div>

      <!-- RECHTE SEITE: SATELLITENKARTE -->
      <div class="br-panel" style="padding: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 12px; flex-wrap: wrap; gap: 6px;">
          <span id="br-editor-hint" style="color: #93c5fd; font-weight: 600;">
            Ziehe den Mittelpunkt zum Verschieben eines Stellplatzes, oder klicke auf den Platz zum Drehen/Umbenennen.
          </span>
          <span style="color: #94a3b8;">Maßstab: 1:1 metergenau</span>
        </div>
        <div id="br-leaflet-map"></div>
      </div>
    </div>
  `;

  setTimeout(() => {
    initBrLeafletMap();
  }, 50);
}

// =========================================================================
// OFFLINE-KACHEL-LAYER & FIXIERTES HINTERGRUNDBILD
// =========================================================================

function createOfflineGridTileLayer() {
  const OfflineGridLayer = L.GridLayer.extend({
    createTile: function(coords) {
      const tile = document.createElement('canvas');
      const size = this.getTileSize();
      tile.width = size.x;
      tile.height = size.y;
      const ctx = tile.getContext('2d');

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, size.x, size.y);

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let i = 0; i <= size.x; i += 32) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size.x, i); ctx.stroke();
      }

      ctx.strokeStyle = '#334155';
      ctx.strokeRect(0, 0, size.x, size.y);
      ctx.fillStyle = '#475569';
      ctx.font = '10px sans-serif';
      ctx.fillText(`OFFLINE-RASTER Z${coords.z}`, 8, 16);

      return tile;
    }
  });
  return new OfflineGridLayer({ maxZoom: 22 });
}

window.handleOfflineBgImageUpload = function(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 2000;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      brOfflineImageData.dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      brOfflineImageData.aspectRatio = h / w;
      brOfflineImageData.centerLat = brMeta.lat;
      brOfflineImageData.centerLng = brMeta.lng;

      localStorage.setItem(BR_OFFLINE_IMG_KEY, JSON.stringify(brOfflineImageData));
      renderKarteTab();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

window.updateOfflineBgImageScale = function() {
  const wMeters = parseFloat(document.getElementById('br-offline-width-m')?.value) || 250;
  const opPct = parseFloat(document.getElementById('br-offline-opacity')?.value) || 90;

  brOfflineImageData.widthMeters = Math.max(10, wMeters);
  brOfflineImageData.opacity = Math.min(1, Math.max(0.1, opPct / 100));

  localStorage.setItem(BR_OFFLINE_IMG_KEY, JSON.stringify(brOfflineImageData));
  renderOfflineImageOverlay();
};

window.removeOfflineBgImage = function() {
  brOfflineImageData.dataUrl = '';
  brOfflineImageData.centerLat = null;
  brOfflineImageData.centerLng = null;
  localStorage.removeItem(BR_OFFLINE_IMG_KEY);
  if (brOfflineOverlay && brMap) {
    brMap.removeLayer(brOfflineOverlay);
    brOfflineOverlay = null;
  }
  renderKarteTab();
};

function renderOfflineImageOverlay() {
  if (!brMap) return;
  if (brOfflineOverlay) {
    brMap.removeLayer(brOfflineOverlay);
    brOfflineOverlay = null;
  }

  if (brMapLayerMode !== 'offline' || !brOfflineImageData.dataUrl) return;

  if (brOfflineImageData.centerLat === null || brOfflineImageData.centerLng === null) {
    brOfflineImageData.centerLat = brMeta.lat;
    brOfflineImageData.centerLng = brMeta.lng;
    localStorage.setItem(BR_OFFLINE_IMG_KEY, JSON.stringify(brOfflineImageData));
  }

  const anchorLat = brOfflineImageData.centerLat;
  const anchorLng = brOfflineImageData.centerLng;
  const widthM = brOfflineImageData.widthMeters || 250;
  const aspect = brOfflineImageData.aspectRatio || 0.75;
  const heightM = widthM * aspect;

  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((anchorLat * Math.PI) / 180);

  const halfLat = (heightM / 2) / metersPerDegLat;
  const halfLng = (widthM / 2) / metersPerDegLng;

  const bounds = [
    [anchorLat - halfLat, anchorLng - halfLng],
    [anchorLat + halfLat, anchorLng + halfLng]
  ];

  brOfflineOverlay = L.imageOverlay(brOfflineImageData.dataUrl, bounds, {
    opacity: brOfflineImageData.opacity || 0.9,
    interactive: false
  }).addTo(brMap);
}

function initBrLeafletMap() {
  const mapEl = document.getElementById('br-leaflet-map');
  if (!mapEl) return;

  if (brMap) {
    brMap.remove();
    brMap = null;
  }

  brMap = L.map('br-leaflet-map', {
    center: [brMeta.lat, brMeta.lng],
    zoom: brMeta.zoom,
    maxZoom: 22
  });

  L.control.scale({ imperial: false, metric: true }).addTo(brMap);
  applyBrTileLayer(brMapLayerMode);

  brMap.on('moveend', () => {
    const c = brMap.getCenter();
    brMeta.lat = c.lat;
    brMeta.lng = c.lng;
    brMeta.zoom = brMap.getZoom();
    saveBrMeta();
  });

  brMap.on('click', (e) => {
    if (brEditorMode === 'add_slot') {
      const typ = document.getElementById('br-ed-typ')?.value || 'lkw';
      const sektor = document.getElementById('br-ed-sektor')?.value.trim() || 'A';
      const nr = parseInt(document.getElementById('br-ed-startnr')?.value, 10) || (brSlots.length + 1);
      const winkel = parseFloat(document.getElementById('br-ed-winkel')?.value) || 0;

      brSlots.push({
        id: 'slot_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        sektor,
        nummer: nr,
        typ,
        lat: e.latlng.lat,
        lng: e.latlng.lng,
        winkel,
        unitId: null
      });

      saveBrSlots();
      drawAllBrMapElements();
      updateBrKpis();
      const startNrInp = document.getElementById('br-ed-startnr');
      if (startNrInp) startNrInp.value = nr + 1;
    } else if (brEditorMode === 'add_row') {
      const typ = document.getElementById('br-ed-typ')?.value || 'gespann';
      const sektor = document.getElementById('br-ed-sektor')?.value.trim() || 'A';
      const startNr = parseInt(document.getElementById('br-ed-startnr')?.value, 10) || (brSlots.length + 1);
      const anzahl = parseInt(document.getElementById('br-ed-anzahl')?.value, 10) || 5;
      const winkel = parseFloat(document.getElementById('br-ed-winkel')?.value) || 0;
      const abstand = parseFloat(document.getElementById('br-ed-abstand')?.value) || 5.0;

      generateSlotRowInternal(sektor, startNr, anzahl, e.latlng.lat, e.latlng.lng, typ, winkel, abstand);
      saveBrSlots();
      drawAllBrMapElements();
      updateBrKpis();
      setBrEditorMode('select');
    } else if (brEditorMode === 'draw_infra') {
      brDraftInfraPoints.push([e.latlng.lat, e.latlng.lng]);
      updateDraftInfraLayer();
    }
  });

  drawAllBrMapElements();
}

function applyBrTileLayer(mode) {
  if (!brMap) return;
  if (brCurrentTileLayer) {
    brMap.removeLayer(brCurrentTileLayer);
  }

  const badge = document.getElementById('br-map-mode-badge');

  if (mode === 'offline') {
    brCurrentTileLayer = createOfflineGridTileLayer();
    brCurrentTileLayer.addTo(brMap);
    if (badge) badge.innerText = 'Karte: Offline-Raster aktiv';
    renderOfflineImageOverlay();
    return;
  }

  const layer = typeof createHybridOfflineTileLayer === 'function'
    ? createHybridOfflineTileLayer(mode === 'satellite' ? 'sat' : 'osm', { maxZoom: 22 })
    : L.tileLayer(mode === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 22, maxNativeZoom: 19 });

  brCurrentTileLayer = layer;
  brCurrentTileLayer.addTo(brMap);
  if (badge) badge.innerText = mode === 'satellite' ? 'Karte: Satellitenansicht' : 'Karte: Straßenkarte';
  renderOfflineImageOverlay();
}

window.setBrMapLayer = function(mode) {
  brMapLayerMode = mode;
  renderKarteTab();
};

window.setBrEditorMode = function(mode) {
  brEditorMode = mode;
  const hint = document.getElementById('br-editor-hint');
  if (hint) {
    if (mode === 'add_slot') hint.innerText = 'Klicke auf die gewünschte Position in der Karte, um einen einzelnen Stellplatz zu platzieren.';
    else if (mode === 'add_row') hint.innerText = 'Klicke auf den Startpunkt in der Karte, um die gesamte Stellplatzreihe anzulegen.';
    else if (mode === 'draw_infra') hint.innerText = 'Klicke auf die Eckpunkte der Infrastruktur-Fläche und dann links auf "Fläche speichern".';
    else hint.innerText = 'Ziehe den Mittelpunkt zum Verschieben eines Stellplatzes, oder klicke auf den Platz zum Drehen/Umbenennen.';
  }

  const drawActions = document.getElementById('br-infra-draw-actions');
  if (drawActions) drawActions.style.display = mode === 'draw_infra' ? 'flex' : 'none';

  ['btn-mode-select', 'btn-mode-single', 'btn-mode-row'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.className = 'br-btn br-btn-ghost';
  });
  if (mode === 'select' && document.getElementById('btn-mode-select')) document.getElementById('btn-mode-select').className = 'br-btn br-btn-success';
  if (mode === 'add_slot' && document.getElementById('btn-mode-single')) document.getElementById('btn-mode-single').className = 'br-btn br-btn-warn';
  if (mode === 'add_row' && document.getElementById('btn-mode-row')) document.getElementById('btn-mode-row').className = 'br-btn br-btn-warn';
};

// =========================================================================
// INFRASTRUKTUR-FLÄCHEN ZEICHNEN
// =========================================================================

function clearDraftInfraVisuals() {
  if (brDraftInfraLayer && brMap) {
    brMap.removeLayer(brDraftInfraLayer);
    brDraftInfraLayer = null;
  }
  brDraftInfraMarkers.forEach(m => {
    if (brMap) brMap.removeLayer(m);
  });
  brDraftInfraMarkers = [];
}

window.startDrawInfraPolygon = function() {
  brDraftInfraPoints = [];
  clearDraftInfraVisuals();
  setBrEditorMode('draw_infra');
  const ptsLbl = document.getElementById('br-infra-pts-count');
  if (ptsLbl) ptsLbl.innerText = 'Eckpunkte gesetzt: 0 (mind. 3)';
};

function updateDraftInfraLayer() {
  if (!brMap) return;
  clearDraftInfraVisuals();

  const ptsLbl = document.getElementById('br-infra-pts-count');
  if (ptsLbl) ptsLbl.innerText = `Eckpunkte gesetzt: ${brDraftInfraPoints.length} (mind. 3)`;

  if (brDraftInfraPoints.length === 0) return;

  const infraTyp = document.getElementById('br-infra-typ')?.value || 'Meldekopf';
  const color = INFRA_COLORS[infraTyp] || '#2563eb';

  brDraftInfraPoints.forEach(pt => {
    const m = L.circleMarker(pt, {
      radius: 5,
      color: '#ffffff',
      weight: 2,
      fillColor: color,
      fillOpacity: 1
    }).addTo(brMap);
    brDraftInfraMarkers.push(m);
  });

  if (brDraftInfraPoints.length >= 2) {
    brDraftInfraLayer = L.polygon(brDraftInfraPoints, {
      color: color,
      weight: 2,
      dashArray: '5,5',
      fillColor: color,
      fillOpacity: 0.35
    }).addTo(brMap);
  }
}

window.syncInfraNameInput = function() {
  const typ = document.getElementById('br-infra-typ')?.value || 'Meldekopf';
  const nameInp = document.getElementById('br-infra-custom-name');
  if (nameInp && !nameInp.value.trim()) {
    nameInp.value = typ;
  }
};

window.finishDrawInfraPolygon = function() {
  if (brDraftInfraPoints.length < 3) {
    alert('Bitte mindestens 3 Eckpunkte für eine Fläche auf der Karte anklicken.');
    return;
  }
  const infraTyp = document.getElementById('br-infra-typ')?.value || 'Meldekopf';
  const customInput = document.getElementById('br-infra-custom-name')?.value.trim();

  brInfra.push({
    id: 'infra_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    typ: infraTyp,
    label: customInput || infraTyp,
    coords: [...brDraftInfraPoints]
  });

  brDraftInfraPoints = [];
  clearDraftInfraVisuals();
  saveBrInfra();
  drawAllBrMapElements();
  setBrEditorMode('select');
};

window.cancelDrawInfraPolygon = function() {
  brDraftInfraPoints = [];
  clearDraftInfraVisuals();
  setBrEditorMode('select');
};

// =========================================================================
// METERGENAUE GEOMETRIE, VERSCHIEBEN, DREHEN & UMBENENNEN
// =========================================================================

function computeSlotPolygonCoords(centerLat, centerLng, breiteM, laengeM, winkelDeg) {
  const rad = (winkelDeg * Math.PI) / 180;
  const halfW = breiteM / 2;
  const halfL = laengeM / 2;

  const corners = [
    { x: -halfW, y:  halfL },
    { x:  halfW, y:  halfL },
    { x:  halfW, y: -halfL },
    { x: -halfW, y: -halfL }
  ];

  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((centerLat * Math.PI) / 180);

  return corners.map(pt => {
    const rx = pt.x * Math.cos(rad) + pt.y * Math.sin(rad);
    const ry = -pt.x * Math.sin(rad) + pt.y * Math.cos(rad);
    return [
      centerLat + (ry / metersPerDegLat),
      centerLng + (rx / metersPerDegLng)
    ];
  });
}

function generateSlotRowInternal(sektor, startNr, anzahl, startLat, startLng, typ, winkelDeg, abstandM) {
  const rad = (winkelDeg * Math.PI) / 180;
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos((startLat * Math.PI) / 180);

  for (let i = 0; i < anzahl; i++) {
    const offsetMeters = i * abstandM;
    const dx = offsetMeters * Math.cos(rad);
    const dy = -offsetMeters * Math.sin(rad);

    brSlots.push({
      id: 'slot_' + Date.now() + '_' + i,
      sektor,
      nummer: startNr + i,
      typ,
      lat: startLat + (dy / metersPerDegLat),
      lng: startLng + (dx / metersPerDegLng),
      winkel: winkelDeg,
      unitId: null
    });
  }
}

function drawAllBrMapElements() {
  if (!brMap) return;

  Object.values(brSlotLayers).forEach(l => brMap.removeLayer(l));
  Object.values(brSlotDragMarkers).forEach(m => brMap.removeLayer(m));
  Object.values(brInfraLayers).forEach(l => brMap.removeLayer(l));
  brSlotLayers = {};
  brSlotDragMarkers = {};
  brInfraLayers = {};

  brInfra.forEach(inf => {
    if (!inf.coords || inf.coords.length < 3) return;
    const color = INFRA_COLORS[inf.typ] || '#2563eb';
    const poly = L.polygon(inf.coords, {
      color: color,
      weight: 2,
      fillColor: color,
      fillOpacity: 0.30
    }).addTo(brMap);

    poly.bindTooltip(inf.label || inf.typ, {
      permanent: true,
      direction: 'center',
      className: 'br-infra-label'
    });

    poly.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openInfraEditPopup(inf, poly);
    });

    brInfraLayers[inf.id] = poly;
  });

  brSlots.forEach(slot => {
    const masse = FAHRZEUG_MASSE[slot.typ] || FAHRZEUG_MASSE.lkw;
    const coords = computeSlotPolygonCoords(slot.lat, slot.lng, masse.breiteM, masse.laengeM, slot.winkel || 0);
    const assignedUnit = slot.unitId ? brUnits.find(u => u.id === slot.unitId && u.status !== 'im_einsatz') : null;

    let color = '#10b981';
    if (assignedUnit) {
      if (assignedUnit.status === 'ruhe') color = '#3b82f6';
      else if (assignedUnit.status === 'versorgung') color = '#f59e0b';
      else color = '#ef4444';
    }

    const poly = L.polygon(coords, {
      color: color,
      weight: 2,
      fillColor: color,
      fillOpacity: 0.45
    }).addTo(brMap);

    const labelText = assignedUnit
      ? `${slot.sektor}-${slot.nummer}: ${assignedUnit.furn}`
      : `${slot.sektor}-${slot.nummer} (${slot.typ.toUpperCase()})`;

    poly.bindTooltip(labelText, {
      permanent: true,
      direction: 'top',
      offset: [0, -6],
      className: 'br-slot-label'
    });

    poly.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openSlotEditPopup(slot, poly);
    });

    const dragIcon = L.divIcon({
      className: 'br-drag-handle',
      html: `<div style="width:12px; height:12px; background:#ffffff; border:2px solid #003399; border-radius:50%; cursor:move;" title="Ziehen zum Verschieben"></div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6]
    });

    const dragMarker = L.marker([slot.lat, slot.lng], {
      icon: dragIcon,
      draggable: true
    }).addTo(brMap);

    dragMarker.on('drag', (ev) => {
      const pos = ev.target.getLatLng();
      slot.lat = pos.lat;
      slot.lng = pos.lng;
      const newCoords = computeSlotPolygonCoords(slot.lat, slot.lng, masse.breiteM, masse.laengeM, slot.winkel || 0);
      poly.setLatLngs(newCoords);
    });

    dragMarker.on('dragend', () => {
      saveBrSlots();
    });

    dragMarker.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openSlotEditPopup(slot, poly);
    });

    brSlotLayers[slot.id] = poly;
    brSlotDragMarkers[slot.id] = dragMarker;
  });
}

function openInfraEditPopup(inf, layer) {
  const html = `
    <div style="min-width: 210px; color: #0f172a; font-size: 12px;">
      <div style="font-weight: 800; font-size: 13px; color: #003399; margin-bottom: 6px;">Infrastruktur-Fläche</div>
      <label style="font-weight: bold; display: block; margin-bottom: 3px;">Bezeichnung:</label>
      <input type="text" id="pop-inf-label" value="${escapeHtmlAttr(inf.label || inf.typ)}" style="width: 100%; padding: 4px; margin-bottom: 8px; box-sizing: border-box;">
      <button onclick="saveInfraEdit('${inf.id}')" style="width: 100%; padding: 5px; background: #003399; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer; margin-bottom: 4px;">Speichern</button>
      <button onclick="deleteInfraPolygon('${inf.id}')" style="width: 100%; padding: 4px; background: #ef4444; color: #fff; border: none; border-radius: 4px; font-size: 11px; cursor: pointer;">Fläche löschen</button>
    </div>
  `;
  layer.bindPopup(html).openPopup();
}

window.saveInfraEdit = function(infraId) {
  const inf = brInfra.find(x => x.id === infraId);
  if (!inf) return;
  const newLabel = document.getElementById('pop-inf-label')?.value.trim();
  if (newLabel) inf.label = newLabel;
  saveBrInfra();
  drawAllBrMapElements();
};

window.deleteInfraPolygon = function(infraId) {
  brInfra = brInfra.filter(x => x.id !== infraId);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync('thw_br_infra_v1', infraId);
  saveBrInfra();
  drawAllBrMapElements();
};

function openSlotEditPopup(slot, layer) {
  const assignedUnit = slot.unitId ? brUnits.find(u => u.id === slot.unitId && u.status !== 'im_einsatz') : null;
  const availableUnits = brUnits.filter(u => u.status !== 'im_einsatz' && (!u.slotId || u.slotId === slot.id));

  let html = `<div style="min-width: 245px; color: #0f172a; font-size: 12px;">`;
  html += `<div style="font-weight: 800; font-size: 14px; color: #003399; margin-bottom: 8px;">Stellplatz bearbeiten</div>`;

  html += `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px;">
      <div>
        <label style="font-weight:bold; display:block; font-size:11px;">Sektor:</label>
        <input type="text" id="pop-slot-sektor" value="${escapeHtmlAttr(slot.sektor)}" style="width:100%; padding:4px; box-sizing:border-box;">
      </div>
      <div>
        <label style="font-weight:bold; display:block; font-size:11px;">Platz-Nr.:</label>
        <input type="number" id="pop-slot-nr" value="${slot.nummer}" style="width:100%; padding:4px; box-sizing:border-box;">
      </div>
    </div>

    <div style="margin-bottom: 6px;">
      <label style="font-weight:bold; display:block; font-size:11px;">Größe / Typ:</label>
      <select id="pop-slot-typ" style="width:100%; padding:4px;">
        <option value="pkw" ${slot.typ === 'pkw' ? 'selected' : ''}>PKW / MTW (3,5 m × 6,5 m)</option>
        <option value="lkw" ${slot.typ === 'lkw' ? 'selected' : ''}>LKW / GKW (4,0 m × 11,5 m)</option>
        <option value="gespann" ${slot.typ === 'gespann' ? 'selected' : ''}>LKW-Gespann (4,0 m × 19,5 m)</option>
      </select>
    </div>

    <div style="margin-bottom: 8px;">
      <label style="font-weight:bold; display:block; font-size:11px;">Ausrichtung / Drehwinkel (${slot.winkel || 0}°):</label>
      <div style="display: flex; gap: 4px; align-items: center;">
        <button type="button" onclick="rotateSlotStep('${slot.id}', -15)" style="padding:3px 7px; cursor:pointer;">-15°</button>
        <input type="number" id="pop-slot-winkel" value="${slot.winkel || 0}" step="5" min="0" max="360" style="flex:1; padding:4px; text-align:center;">
        <button type="button" onclick="rotateSlotStep('${slot.id}', 15)" style="padding:3px 7px; cursor:pointer;">+15°</button>
      </div>
    </div>

    <button onclick="saveSlotProperties('${slot.id}')" style="width:100%; padding:5px; background:#10b981; color:#fff; border:none; border-radius:4px; font-weight:bold; cursor:pointer; margin-bottom:8px;">
      Änderungen übernehmen
    </button>
    <hr style="border:0; border-top:1px solid #cbd5e1; margin: 6px 0;">
  `;

  if (assignedUnit) {
    html += `<div style="background: #f1f5f9; padding: 6px; border-radius: 4px; margin-bottom: 6px;">
      <strong>Belegt durch:</strong><br>${assignedUnit.furn}<br><span style="font-size:11px;">${assignedUnit.ov}</span>
    </div>`;
    html += `<button onclick="unassignSlot('${slot.id}')" style="width:100%; padding:5px; background:#f59e0b; border:none; border-radius:4px; font-weight:bold; cursor:pointer; margin-bottom:4px;">Stellplatz freigeben</button>`;
  } else {
    html += `<label style="font-weight:bold; display:block; margin-bottom:4px; font-size:11px;">Einheit zuweisen:</label>`;
    html += `<select id="popup-assign-unit" style="width:100%; padding:4px; margin-bottom:6px;">
      <option value="">-- Einheit wählen --</option>
      ${availableUnits.map(u => `<option value="${u.id}">${u.furn} (${u.ov})</option>`).join('')}
    </select>`;
    html += `<button onclick="assignUnitToSlot('${slot.id}')" style="width:100%; padding:5px; background:#003399; color:#fff; border:none; border-radius:4px; font-weight:bold; cursor:pointer; margin-bottom:4px;">Einheit zuweisen</button>`;
  }

  html += `<button onclick="deleteSingleSlot('${slot.id}')" style="width:100%; padding:4px; background:#ef4444; color:#fff; border:none; border-radius:4px; font-size:11px; cursor:pointer;">Stellplatz löschen</button>`;
  html += `</div>`;

  layer.bindPopup(html).openPopup();
}

window.rotateSlotStep = function(slotId, deltaDeg) {
  const slot = brSlots.find(s => s.id === slotId);
  if (!slot) return;
  slot.winkel = ((slot.winkel || 0) + deltaDeg + 360) % 360;
  const inp = document.getElementById('pop-slot-winkel');
  if (inp) inp.value = slot.winkel;
  saveBrSlots();
  drawAllBrMapElements();
  if (brSlotLayers[slotId]) openSlotEditPopup(slot, brSlotLayers[slotId]);
};

window.saveSlotProperties = function(slotId) {
  const slot = brSlots.find(s => s.id === slotId);
  if (!slot) return;

  const sektor = document.getElementById('pop-slot-sektor')?.value.trim();
  const nr = parseInt(document.getElementById('pop-slot-nr')?.value, 10);
  const typ = document.getElementById('pop-slot-typ')?.value;
  const winkel = parseFloat(document.getElementById('pop-slot-winkel')?.value);

  if (sektor) slot.sektor = sektor;
  if (!isNaN(nr)) slot.nummer = nr;
  if (typ) slot.typ = typ;
  if (!isNaN(winkel)) slot.winkel = (winkel + 360) % 360;

  saveBrSlots();
  drawAllBrMapElements();
  updateBrKpis();
};

window.assignUnitToSlot = function(slotId) {
  const unitId = document.getElementById('popup-assign-unit')?.value;
  if (!unitId) return;

  const slot = brSlots.find(s => s.id === slotId);
  const unit = brUnits.find(u => u.id === unitId);
  if (!slot || !unit) return;

  if (unit.slotId) {
    const oldSlot = brSlots.find(s => s.id === unit.slotId);
    if (oldSlot) oldSlot.unitId = null;
  }

  slot.unitId = unit.id;
  unit.slotId = slot.id;
  saveBrSlots();
  saveBrUnits();
  drawAllBrMapElements();
  updateBrKpis();
};

window.unassignSlot = function(slotId) {
  const slot = brSlots.find(s => s.id === slotId);
  if (!slot) return;
  if (slot.unitId) {
    const unit = brUnits.find(u => u.id === slot.unitId);
    if (unit) unit.slotId = '';
  }
  slot.unitId = null;
  saveBrSlots();
  saveBrUnits();
  drawAllBrMapElements();
  updateBrKpis();
};

window.deleteSingleSlot = function(slotId) {
  unassignSlot(slotId);
  brSlots = brSlots.filter(s => s.id !== slotId);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync('thw_br_slots_v1', slotId);
  saveBrSlots();
  drawAllBrMapElements();
  updateBrKpis();
};

window.clearAllBrSlots = function() {
  if (!confirm('Alle eingezeichneten Stellplätze auf der Karte löschen?')) return;
  if (typeof window.markIdAsDeletedForSync === 'function') {
    brSlots.forEach(s => window.markIdAsDeletedForSync('thw_br_slots_v1', s.id));
  }
  brUnits.forEach(u => u.slotId = '');
  brSlots = [];
  saveBrUnits();
  saveBrSlots();
  drawAllBrMapElements();
  updateBrKpis();
};

window.geocodeBrLocation = async function() {
  const q = document.getElementById('br-geo-search')?.value.trim();
  if (!q) return;

  try {
    const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`);
    const results = await resp.json();
    if (results && results.length > 0) {
      const lat = parseFloat(results[0].lat);
      const lon = parseFloat(results[0].lon);
      brMeta.lat = lat;
      brMeta.lng = lon;
      brMeta.zoom = 18;
      saveBrMeta();
      if (brMap) brMap.setView([lat, lon], 18);
    } else {
      alert('Ort nicht gefunden.');
    }
  } catch (e) {
    alert('Ortssuche im Offline-Modus nicht verfügbar. Karte kann manuell verschoben werden.');
  }
};

// =========================================================================
// TAB 4: KRÄFTEABRUF & EINSATZAUFTRAG
// =========================================================================

function renderAbrufTab() {
  const container = document.getElementById('br-tab-content');
  if (!container) return;

  const bereiteEinheiten = brUnits.filter(u => u.status === 'bereit');

  container.innerHTML = `
    <div class="br-split-layout">
      <div class="br-panel">
        <div class="br-panel-header">
          <h3 class="br-panel-title">Einsatzauftrag aus dem BR erteilen</h3>
        </div>

        <div style="margin-bottom: 10px;">
          <label class="br-lbl">1. Einsatzbereite Einheit auswählen:</label>
          <select id="br-abruf-unit" class="br-inp">
            <option value="">-- Einsatzbereite Einheit wählen (${bereiteEinheiten.length} verfügbar) --</option>
            ${bereiteEinheiten.map(u => {
              const ges = (parseInt(u.zf, 10) || 0) + (parseInt(u.uf, 10) || 0) + (parseInt(u.he, 10) || 0);
              return `<option value="${u.id}">${u.furn} – ${u.ov} (Stärke: ${u.zf}/${u.uf}/${u.he} = ${ges})</option>`;
            }).join('')}
          </select>
        </div>

        <div style="margin-bottom: 10px;">
          <label class="br-lbl">2. Ziel-Einsatzabschnitt / Einsatzort:</label>
          <input type="text" id="br-abruf-ort" class="br-inp" placeholder="Ziel-Einsatzabschnitt oder Ort eingeben...">
        </div>

        <div style="margin-bottom: 10px;">
          <label class="br-lbl">3. Konkreter Einsatzauftrag:</label>
          <textarea id="br-abruf-auftrag" rows="4" class="br-inp" placeholder="Auftrag beschreiben..."></textarea>
        </div>

        <div style="margin-bottom: 12px;">
          <label class="br-lbl">4. Funkkanal / Meldeweg vor Ort:</label>
          <input type="text" id="br-abruf-funk" class="br-inp" value="TMO / DMO Einsatzabschnitt">
        </div>

        <button type="button" class="br-btn br-btn-primary" style="width: 100%; padding: 10px;" onclick="dispatchUnitFromBr()">
          Einheit in Einsatz abkommandieren
        </button>
      </div>

      <div class="br-panel">
        <div class="br-panel-header">
          <h3 class="br-panel-title">Ablauf bei Kräfteabruf &amp; Rückkehr</h3>
        </div>
        <div style="font-size: 13px; color: var(--text-main, #cbd5e1); line-height: 1.7;">
          <p style="margin-bottom: 10px;">Beim Abkommandieren einer Einheit aus dem Bereitstellungsraum führt THW FOKUS folgende Schritte durch:</p>
          <ul style="padding-left: 18px; display: flex; flex-direction: column; gap: 6px;">
            <li><strong>Stellplatz-Freigabe:</strong> Der Stellplatz auf der BR-Karte wird sofort wieder als <em>Frei</em> markiert.</li>
            <li><strong>Übergabe an das Einsatz-Modul:</strong> Die Einheit wird inklusive Stärke, Fahrzeug und Auftrag direkt in die Kräftedisposition (<code>thw_units_v1</code>) übertragen.</li>
            <li><strong>Verbleib in der BR-Stammliste:</strong> Die Einheit bleibt im BR mit dem Status <em>Im Einsatz (ausgerückt)</em> gelistet. Kehrt sie später zurück, kann sie per Klick auf <em>Wieder im BR einrücken</em> ohne Neueingabe wieder eingebucht werden.</li>
            <li><strong>Einsatztagebuch-Eintrag:</strong> Der Abmarsch aus dem BR wird automatisch protokolliert.</li>
          </ul>
        </div>
      </div>
    </div>
  `;
}

window.dispatchUnitFromBr = function() {
  const unitId = document.getElementById('br-abruf-unit')?.value;
  const ort = document.getElementById('br-abruf-ort')?.value.trim();
  const auftrag = document.getElementById('br-abruf-auftrag')?.value.trim();
  const funk = document.getElementById('br-abruf-funk')?.value.trim();

  if (!unitId) {
    alert('Bitte eine einsatzbereite Einheit auswählen.');
    return;
  }
  if (!ort) {
    alert('Bitte einen Ziel-Einsatzort oder Abschnitt angeben.');
    return;
  }

  const unit = brUnits.find(u => u.id === unitId);
  if (!unit) return;

  const ges = (parseInt(unit.zf, 10) || 0) + (parseInt(unit.uf, 10) || 0) + (parseInt(unit.he, 10) || 0);
  const staerkeStr = `${unit.zf}/${unit.uf}/${unit.he}/${ges}`;

  const einsatzUnits = JSON.parse(localStorage.getItem('thw_units_v1') || '[]');
  einsatzUnits.push({
    id: 'unit_br_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    name: `${unit.ov} – ${unit.einheit}`,
    funk: unit.furn,
    strength: staerkeStr,
    staerke: staerkeStr,
    status: '3',
    location: ort,
    fzg: unit.kz || '',
    task: `${auftrag} (${funk})`,
    updated: new Date().toISOString()
  });
  localStorage.setItem('thw_units_v1', JSON.stringify(einsatzUnits));

  if (typeof addCentralEtbEntry === 'function') {
  addCentralEtbEntry({
    quelle: 'Bereitstellungsraum',
    richtung: 'Ausgang',
    vonAn: `${unit.furn} (${unit.ov})`,
    text: `Abmarsch aus ${brMeta.name}: ${unit.ov} (${unit.einheit}, ${unit.furn}, Stärke ${staerkeStr}) verlegt nach "${ort}". Auftrag: ${auftrag || '-'}`,
    veranlassung: 'Meldekopf BR'
  });
  }

  if (unit.slotId) {
    const slot = brSlots.find(s => s.id === unit.slotId);
    if (slot) slot.unitId = null;
    unit.slotId = '';
  }
  unit.status = 'im_einsatz';
  unit.einsatzOrt = ort;

  saveBrUnits();
  saveBrSlots();
  if (typeof renderEtbSideDrawerFeed === 'function') renderEtbSideDrawerFeed();
  renderBrApp();
  alert(`Einheit ${unit.furn} wurde in den Einsatz abkommandiert. Sie bleibt für eine spätere Rückkehr im BR gelistet.`);
};

document.addEventListener('DOMContentLoaded', initBereitstellungsraum);

// Live-Uhr im BR-Header
setInterval(() => {
  const el = document.getElementById('br-clock');
  if (el) el.innerText = new Date().toLocaleTimeString('de-DE');
}, 1000);

// Einsatzübersicht (Fb Fü 5) für den Bereitstellungsraum drucken/exportieren
window.exportBrToFbFue5 = function() {
  const sheet = document.getElementById('br-print-sheet');
  if (!sheet) return;
  const nowStr = new Date().toLocaleString('de-DE');
  let sumZf = 0, sumUf = 0, sumHe = 0;
  brUnits.forEach(u => {
    sumZf += parseInt(u.zf, 10) || 0;
    sumUf += parseInt(u.uf, 10) || 0;
    sumHe += parseInt(u.he, 10) || 0;
  });
  const gesamt = sumZf + sumUf + sumHe;

  sheet.innerHTML = `
    <div style="font-family: Arial, sans-serif; color:#000; padding:16px;">
      <div style="display:flex; justify-content:space-between; border-bottom:2px solid #003399; padding-bottom:8px; margin-bottom:14px;">
        <div>
          <div style="font-size:12px; font-weight:bold; text-transform:uppercase;">Fb Fü 5 – Einsatzübersicht (Bereitstellungsraum)</div>
          <h2 style="margin:2px 0 0 0; color:#003399;">${escapeHtmlAttr(brMeta.name || 'Bereitstellungsraum')}</h2>
        </div>
        <div style="text-align:right; font-size:12px;">
          <strong>Stand:</strong> ${nowStr}<br>
          <strong>Gesamtstärke:</strong> ${sumZf}/${sumUf}/${sumHe} = ${gesamt}
        </div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:12px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #000; padding:6px;">Stellplatz</th>
            <th style="border:1px solid #000; padding:6px;">Organisation / Herkunft</th>
            <th style="border:1px solid #000; padding:6px;">Einheit / Funkrufname</th>
            <th style="border:1px solid #000; padding:6px;">Stärke</th>
            <th style="border:1px solid #000; padding:6px;">Status</th>
            <th style="border:1px solid #000; padding:6px;">Ankunft / Bemerkung</th>
          </tr>
        </thead>
        <tbody>
          ${brUnits.length === 0
            ? `<tr><td colspan="6" style="border:1px solid #000; padding:12px; text-align:center;">Keine Einheiten registriert.</td></tr>`
            : brUnits.map(u => {
                const slot = brSlots.find(s => s.id === u.slotId);
                const platz = u.status === 'im_einsatz' ? `Ausgerückt (${u.einsatzOrt || '-'})` : (slot ? `Sektor ${slot.sektor}-${slot.nummer}` : '-');
                const g = (parseInt(u.zf, 10) || 0) + (parseInt(u.uf, 10) || 0) + (parseInt(u.he, 10) || 0);
                return `<tr>
                  <td style="border:1px solid #000; padding:6px;">${escapeHtmlAttr(platz)}</td>
                  <td style="border:1px solid #000; padding:6px;">${escapeHtmlAttr(u.ov)}</td>
                  <td style="border:1px solid #000; padding:6px;"><strong>${escapeHtmlAttr(u.furn)}</strong><br>${escapeHtmlAttr(u.einheit)}</td>
                  <td style="border:1px solid #000; padding:6px; text-align:center;">${u.zf}/${u.uf}/${u.he} = ${g}</td>
                  <td style="border:1px solid #000; padding:6px;">${escapeHtmlAttr(u.status)}</td>
                  <td style="border:1px solid #000; padding:6px;">${escapeHtmlAttr(u.ankunft || '')} ${escapeHtmlAttr(u.bemerkung || '')}</td>
                </tr>`;
              }).join('')
          }
        </tbody>
      </table>
    </div>
  `;
  window.print();
};
