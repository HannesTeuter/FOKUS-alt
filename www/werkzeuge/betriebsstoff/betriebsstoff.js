/**
 * betriebsstoff.js – Betriebsstoffbedarfsrechner, Tankprognose & Live-Laufzeiten
 * Modul für THW FOKUS
 */

const BS_STORAGE_KEY = 'thw_betriebsstoff_tracker_v1';
const BS_LOG_KEY     = 'thw_betriebsstoff_log_v1';
const BS_CALC_KEY    = 'thw_betriebsstoff_calc_v1';

// THW Standard-Verbraucher-Katalog (Richtwerte unter Volllast / Einsatzbetrieb)
const THW_VERBRAUCHER_VORLAGEN = [
  { id: 'gkw',      name: 'GKW (Gerätekraftwagen)',            typ: 'Diesel',  tank: 150, verbrauch: 8.5 },
  { id: 'mzgw',     name: 'MzGW (Mehrzweckgerätewagen)',       typ: 'Diesel',  tank: 150, verbrauch: 8.0 },
  { id: 'mtw',      name: 'MTW ZTr / OV',                      typ: 'Diesel',  tank: 80,  verbrauch: 4.5 },
  { id: 'lkw_kran', name: 'LKW Ladekran / Kipper',             typ: 'Diesel',  tank: 200, verbrauch: 11.0 },
  { id: 'radlader', name: 'Radlader / Teleskoplader (FGr R)',  typ: 'Diesel',  tank: 140, verbrauch: 12.5 },
  { id: 'nea_50',   name: 'NEA 50 kVA (Stromerzeuger)',        typ: 'Diesel',  tank: 160, verbrauch: 11.5 },
  { id: 'nea_200',  name: 'NEA 200 kVA (FGr E)',               typ: 'Diesel',  tank: 450, verbrauch: 38.0 },
  { id: 'lima',     name: 'Lichtmastanhänger (LiMa)',          typ: 'Diesel',  tank: 90,  verbrauch: 3.2 },
  { id: 'pumpe_wp', name: 'Großpumpe Hannibal / Börger (WP)',  typ: 'Diesel',  tank: 180, verbrauch: 16.0 },
  { id: 'strom_5',  name: 'Stromerzeuger tragbar 5–8 kVA',     typ: 'Benzin',  tank: 15,  verbrauch: 2.4 },
  { id: 'strom_13', name: 'Stromerzeuger tragbar 13 kVA',      typ: 'Benzin',  tank: 20,  verbrauch: 3.8 },
  { id: 'trenn',    name: 'Motorkettensäge / Trennschleifer',  typ: 'Gemisch', tank: 0.8, verbrauch: 1.2 }
];

let bsActiveTab = 'tracker';
let bsTrackerList = [];
let bsTankLogs = [];
let bsCalcItems = [];
let bsCalcStunden = 24;
let bsCalcReserveProzent = 20;

// =========================================================================
// INITIALISIERUNG & DATENHALTUNG
// =========================================================================

function initBetriebsstoff() {
  bsTrackerList = JSON.parse(localStorage.getItem(BS_STORAGE_KEY) || '[]');
  bsTankLogs    = JSON.parse(localStorage.getItem(BS_LOG_KEY) || '[]');

  const savedCalc = JSON.parse(localStorage.getItem(BS_CALC_KEY) || 'null');
  if (savedCalc) {
    bsCalcItems = savedCalc.items || [];
    bsCalcStunden = savedCalc.stunden || 24;
    bsCalcReserveProzent = savedCalc.reserve !== undefined ? savedCalc.reserve : 20;
  } else {
    bsCalcItems = [
      { vorlageId: 'gkw',    anzahl: 1 },
      { vorlageId: 'nea_50', anzahl: 1 },
      { vorlageId: 'strom_5', anzahl: 2 }
    ];
  }

  renderBetriebsstoffApp();

  // Live-Ticker alle 5 Sekunden aktualisieren
  setInterval(() => {
    if (bsActiveTab === 'tracker') {
      updateLiveTrackerCards();
    }
    updateGlobalKpisAndStatus();
  }, 5000);
}

function saveTrackerState() {
  localStorage.setItem(BS_STORAGE_KEY, JSON.stringify(bsTrackerList));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

function saveTankLogs() {
  localStorage.setItem(BS_LOG_KEY, JSON.stringify(bsTankLogs));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

function saveCalcState() {
  localStorage.setItem(BS_CALC_KEY, JSON.stringify({
    items: bsCalcItems,
    stunden: bsCalcStunden,
    reserve: bsCalcReserveProzent
  }));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

// =========================================================================
// ECHTZEIT-BERECHNUNGEN FÜR LAUFZEIT & RESTMENGE
// =========================================================================

function getLiveUnitMetrics(unit) {
  let aktuelleLiter = parseFloat(unit.aktuellLiter) || 0;
  let gesamtLaufzeitSek = parseFloat(unit.laufzeitSek) || 0;

  if (unit.running && unit.lastStartTimestamp) {
    const verstricheneSek = Math.max(0, (Date.now() - unit.lastStartTimestamp) / 1000);
    gesamtLaufzeitSek += verstricheneSek;
    const verbrauchtSeitStart = (verstricheneSek / 3600) * (parseFloat(unit.verbrauch) || 0);
    aktuelleLiter = Math.max(0, aktuelleLiter - verbrauchtSeitStart);
  }

  const tankMax = Math.max(0.1, parseFloat(unit.tankMax) || 1);
  const prozent = Math.min(100, Math.max(0, (aktuelleLiter / tankMax) * 100));
  const verbrauchProStunde = parseFloat(unit.verbrauch) || 0;

  let restStunden = verbrauchProStunde > 0 ? (aktuelleLiter / verbrauchProStunde) : 999;
  const restMinuten = Math.floor(restStunden * 60);

  // Uhrzeit des voraussichtlichen Tankstopps
  let leerUhrzeit = '--:--';
  if (verbrauchProStunde > 0 && aktuelleLiter > 0) {
    const leerDate = new Date(Date.now() + restStunden * 3600 * 1000);
    leerUhrzeit = leerDate.toTimeString().slice(0, 5) + ' Uhr';
  } else if (aktuelleLiter <= 0) {
    leerUhrzeit = 'TANK LEER!';
  }

  // Statusstufe ermitteln
  let ampel = 'ok';
  if (aktuelleLiter <= 0 || (unit.running && restMinuten <= 30)) {
    ampel = 'crit';
  } else if (unit.running && restMinuten <= 60) {
    ampel = 'warn';
  }

  return {
    aktuelleLiter,
    prozent,
    gesamtLaufzeitSek,
    restMinuten,
    leerUhrzeit,
    ampel
  };
}

function formatDuration(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

function formatRestzeit(restMinuten) {
  if (restMinuten <= 0) return '00h 00m (LEER)';
  if (restMinuten > 5999) return '> 99h';
  const h = Math.floor(restMinuten / 60);
  const m = restMinuten % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
}

// =========================================================================
// HAUPT-RENDERER
// =========================================================================

function renderBetriebsstoffApp() {
  const root = document.getElementById('betriebsstoff-root');
  if (!root) return;

  root.innerHTML = `
    <div class="bs-container">
      <!-- KPI-LEISTE -->
      <div class="bs-kpi-grid" id="bs-kpi-area"></div>

      <!-- NAVIGATIONSTABS -->
      <div class="bs-tabs">
        <button class="bs-tab-btn ${bsActiveTab === 'tracker' ? 'active' : ''}" onclick="switchBsTab('tracker')">
          Live-Laufzeiten & Tanküberwachung (${bsTrackerList.length})
        </button>
        <button class="bs-tab-btn ${bsActiveTab === 'rechner' ? 'active' : ''}" onclick="switchBsTab('rechner')">
          Einsatz-Betriebsstoffrechner (Bedarfsprognose)
        </button>
        <button class="bs-tab-btn ${bsActiveTab === 'log' ? 'active' : ''}" onclick="switchBsTab('log')">
          Tank- & Nachweisbuch (${bsTankLogs.length})
        </button>
      </div>

      <!-- TAB-INHALT -->
      <div id="bs-tab-content"></div>
    </div>
  `;

  updateGlobalKpisAndStatus();

  if (bsActiveTab === 'tracker') renderTrackerTab();
  else if (bsActiveTab === 'rechner') renderRechnerTab();
  else if (bsActiveTab === 'log') renderLogTab();
}

window.switchBsTab = function(tabName) {
  bsActiveTab = tabName;
  renderBetriebsstoffApp();
};

function updateGlobalKpisAndStatus() {
  const kpiArea = document.getElementById('bs-kpi-area');
  const statusBadge = document.getElementById('bs-global-status');
  if (!kpiArea) return;

  let aktivCount = 0;
  let kritischCount = 0;
  let verbrauchStundeDiesel = 0;
  let verbrauchStundeBenzin = 0;
  let verbrauchStundeGemisch = 0;

  bsTrackerList.forEach(u => {
    const m = getLiveUnitMetrics(u);
    if (u.running) {
      aktivCount++;
      if (u.typ === 'Diesel') verbrauchStundeDiesel += parseFloat(u.verbrauch) || 0;
      if (u.typ === 'Benzin') verbrauchStundeBenzin += parseFloat(u.verbrauch) || 0;
      if (u.typ === 'Gemisch') verbrauchStundeGemisch += parseFloat(u.verbrauch) || 0;
    }
    if (m.ampel === 'crit' || m.ampel === 'warn') {
      kritischCount++;
    }
  });

  if (statusBadge) {
    if (kritischCount > 0) {
      statusBadge.className = 'badge-alert';
      statusBadge.innerText = `${kritischCount} Verbraucher mit niedrigem Tankstand!`;
    } else {
      statusBadge.className = 'badge-ok';
      statusBadge.innerText = `✓ Alle Verbraucher im grünen Bereich (${aktivCount} aktiv)`;
    }
  }

  kpiArea.innerHTML = `
    <div class="bs-kpi-card">
      <div class="bs-kpi-title">Aktive Verbraucher</div>
      <div class="bs-kpi-val">${aktivCount} / ${bsTrackerList.length}</div>
      <div class="bs-kpi-sub">Aggregate, Pumpen & Fahrzeuge in Betrieb</div>
    </div>
    <div class="bs-kpi-card diesel">
      <div class="bs-kpi-title">Aktueller Verbrauch Diesel</div>
      <div class="bs-kpi-val">${verbrauchStundeDiesel.toFixed(1)} l/h</div>
      <div class="bs-kpi-sub">Hochrechnung 24h: ${(verbrauchStundeDiesel * 24).toFixed(0)} Liter</div>
    </div>
    <div class="bs-kpi-card benzin">
      <div class="bs-kpi-title">Aktueller Verbrauch Benzin / Gemisch</div>
      <div class="bs-kpi-val">${(verbrauchStundeBenzin + verbrauchStundeGemisch).toFixed(1)} l/h</div>
      <div class="bs-kpi-sub">Benzin: ${verbrauchStundeBenzin.toFixed(1)} l/h | Gemisch: ${verbrauchStundeGemisch.toFixed(1)} l/h</div>
    </div>
    <div class="bs-kpi-card ${kritischCount > 0 ? 'warnung' : ''}">
      <div class="bs-kpi-title">Tank-Warnungen (&lt; 60 Min)</div>
      <div class="bs-kpi-val" style="color: ${kritischCount > 0 ? '#ef4444' : '#10b981'};">${kritischCount}</div>
      <div class="bs-kpi-sub">${kritischCount > 0 ? 'Nachtanken zeitnah einplanen!' : 'Keine akuten Tankstopps nötig'}</div>
    </div>
  `;
}

// =========================================================================
// TAB 1: LIVE-LAUFZEITEN & TANKÜBERWACHUNG
// =========================================================================

function renderTrackerTab() {
  const container = document.getElementById('bs-tab-content');
  if (!container) return;

  container.innerHTML = `
    <!-- SCHNELL-HINZUFÜGEN LEISTE -->
    <div style="background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
      <div style="font-weight: 700; font-size: 13px; color: #60a5fa; margin-bottom: 10px;">+ Verbraucher / Aggregat / Fahrzeug in Überwachung aufnehmen</div>
      <div style="display: grid; grid-template-columns: 2fr 1.5fr 1fr 1fr 1fr auto; gap: 10px; align-items: end;">
        <div>
          <label class="bs-lbl">Vorlage wählen (oder frei benennen):</label>
          <select id="bs-add-vorlage" class="bs-inp" onchange="applyBsVorlage()">
            <option value="">-- Eigener Eintrag --</option>
            ${THW_VERBRAUCHER_VORLAGEN.map(v => `<option value="${v.id}">${v.name} (${v.typ}, ${v.verbrauch} l/h)</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="bs-lbl">Bezeichnung / Funkrufname:</label>
          <input type="text" id="bs-add-name" class="bs-inp" placeholder="z. B. NEA 50 kVA">
        </div>
        <div>
          <label class="bs-lbl">Kraftstoff:</label>
          <select id="bs-add-typ" class="bs-inp">
            <option value="Diesel">Diesel</option>
            <option value="Benzin">Benzin</option>
            <option value="Gemisch">Gemisch (1:50)</option>
          </select>
        </div>
        <div>
          <label class="bs-lbl">Tankinhalt (Liter):</label>
          <input type="number" step="0.5" id="bs-add-tank" class="bs-inp" value="150">
        </div>
        <div>
          <label class="bs-lbl">Verbrauch (l/h):</label>
          <input type="number" step="0.1" id="bs-add-verbrauch" class="bs-inp" value="10.0">
        </div>
        <div>
          <button class="bs-btn bs-btn-primary" style="padding: 9px 16px;" onclick="addTrackerUnit()">Hinzufügen</button>
        </div>
      </div>
      <div style="margin-top: 10px; display: flex; gap: 8px;">
        <button class="bs-btn bs-btn-ghost" onclick="importUnitsFromEinsatz()">🔄 Fahrzeuge aus Einsatz-/Umzugsmodul übernehmen</button>
      </div>
    </div>

    <!-- KARTEN-GRID -->
    <div class="bs-tracker-grid" id="bs-tracker-cards"></div>
  `;

  updateLiveTrackerCards();
}

window.applyBsVorlage = function() {
  const sel = document.getElementById('bs-add-vorlage')?.value;
  const vorlage = THW_VERBRAUCHER_VORLAGEN.find(v => v.id === sel);
  if (!vorlage) return;
  document.getElementById('bs-add-name').value = vorlage.name;
  document.getElementById('bs-add-typ').value = vorlage.typ;
  document.getElementById('bs-add-tank').value = vorlage.tank;
  document.getElementById('bs-add-verbrauch').value = vorlage.verbrauch;
};

window.addTrackerUnit = function() {
  const name = document.getElementById('bs-add-name')?.value.trim();
  const typ = document.getElementById('bs-add-typ')?.value || 'Diesel';
  const tankMax = parseFloat(document.getElementById('bs-add-tank')?.value) || 50;
  const verbrauch = parseFloat(document.getElementById('bs-add-verbrauch')?.value) || 5;

  if (!name) {
    alert('Bitte eine Bezeichnung für das Aggregat oder Fahrzeug eingeben.');
    return;
  }

  bsTrackerList.push({
    id: 'bs_' + Date.now(),
    name,
    typ,
    tankMax,
    aktuellLiter: tankMax,
    verbrauch,
    running: false,
    lastStartTimestamp: null,
    laufzeitSek: 0
  });

  saveTrackerState();
  renderBetriebsstoffApp();
};

window.importUnitsFromEinsatz = function() {
  const einsatzUnits = JSON.parse(localStorage.getItem('thw_units_v1') || '[]');
  const umzugFzg = JSON.parse(localStorage.getItem('thw_fzg_clean_v19') || '[]');
  const brUnits = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');

  let added = 0;
  const checkAndAdd = (name) => {
    if (!name) return;
    if (bsTrackerList.some(u => u.name.toLowerCase() === name.toLowerCase())) return;
    bsTrackerList.push({
      id: 'bs_' + Date.now() + '_' + added,
      name: name,
      typ: 'Diesel',
      tankMax: 150,
      aktuellLiter: 150,
      verbrauch: 8.0,
      running: false,
      lastStartTimestamp: null,
      laufzeitSek: 0
    });
    added++;
  };

  einsatzUnits.forEach(u => checkAndAdd(u.name || u.funk));
  umzugFzg.forEach(f => checkAndAdd(f.funk || f.name));
  brUnits.forEach(b => checkAndAdd(b.furn));

  saveTrackerState();
  renderBetriebsstoffApp();
  alert(`${added} neue Fahrzeuge aus dem laufenden Einsatz übernommen.`);
};

function updateLiveTrackerCards() {
  const grid = document.getElementById('bs-tracker-cards');
  if (!grid) return;

  if (bsTrackerList.length === 0) {
    grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #64748b; background: #1e293b; border-radius: 8px; border: 1px dashed #334155;">Noch keine Aggregate oder Fahrzeuge in der Laufzeitüberwachung. Füge oben einen Verbraucher hinzu.</div>`;
    return;
  }

  grid.innerHTML = bsTrackerList.map((u, idx) => {
    const m = getLiveUnitMetrics(u);
    let cardClass = 'bs-unit-card';
    if (m.ampel === 'crit') cardClass += ' status-crit';
    else if (m.ampel === 'warn') cardClass += ' status-warn';
    else if (u.running) cardClass += ' status-running';

    let barColor = '#10b981';
    if (m.prozent <= 15 || m.ampel === 'crit') barColor = '#ef4444';
    else if (m.prozent <= 30 || m.ampel === 'warn') barColor = '#f59e0b';

    return `
      <div class="${cardClass}">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
          <div>
            <div style="font-weight: 800; font-size: 15px; color: #f8fafc;">${u.name}</div>
            <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">Verbrauch: <strong>${u.verbrauch} l/h</strong> | Tank: <strong>${u.tankMax} l</strong></div>
          </div>
          <span class="bs-badge ${u.typ}">${u.typ}</span>
        </div>

        <!-- TANKBALKEN -->
        <div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
            <span style="color: #cbd5e1; font-weight: 700;">Restmenge: ${m.aktuelleLiter.toFixed(1)} l (${m.prozent.toFixed(0)}%)</span>
            <span style="color: ${barColor}; font-weight: 800;">Restzeit: ${formatRestzeit(m.restMinuten)}</span>
          </div>
          <div class="bs-tank-bar-bg">
            <div class="bs-tank-bar-fill" style="width: ${m.prozent}%; background: ${barColor};"></div>
          </div>
        </div>

        <!-- LAUFZEIT & PROGNOSE -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #0f172a; padding: 8px 10px; border-radius: 6px; font-size: 12px;">
          <div>
            <span style="color: #64748b; display: block; font-size: 10px;">BETRIEBSSTUNDEN</span>
            <strong style="color: #e2e8f0;">${formatDuration(m.gesamtLaufzeitSek)}</strong>
          </div>
          <div>
            <span style="color: #64748b; display: block; font-size: 10px;">TANKSTOPP SPÄTESTENS</span>
            <strong style="color: ${m.ampel === 'crit' ? '#ef4444' : '#60a5fa'};">${u.running ? m.leerUhrzeit : 'Pausiert'}</strong>
          </div>
        </div>

        <!-- STEUERUNG -->
        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: auto;">
          ${u.running
            ? `<button class="bs-btn bs-btn-warn" style="flex: 1;" onclick="toggleTrackerUnit(${idx})">⏸ Pause</button>`
            : `<button class="bs-btn bs-btn-success" style="flex: 1;" onclick="toggleTrackerUnit(${idx})">▶ Betrieb starten</button>`
          }
          <button class="bs-btn bs-btn-primary" onclick="refuelTrackerUnit(${idx})" title="Volltanken oder Liter nachtanken">⛽ Tanken</button>
          <button class="bs-btn bs-btn-danger" onclick="deleteTrackerUnit(${idx})" title="Verbraucher entfernen">✕</button>
        </div>
      </div>
    `;
  }).join('');
}

window.toggleTrackerUnit = function(idx) {
  const u = bsTrackerList[idx];
  if (!u) return;

  if (u.running) {
    // Laufzeit bis jetzt einfrieren
    const m = getLiveUnitMetrics(u);
    u.aktuellLiter = m.aktuelleLiter;
    u.laufzeitSek = m.gesamtLaufzeitSek;
    u.running = false;
    u.lastStartTimestamp = null;
  } else {
    u.running = true;
    u.lastStartTimestamp = Date.now();
  }

  saveTrackerState();
  renderBetriebsstoffApp();
};

window.refuelTrackerUnit = function(idx) {
  const u = bsTrackerList[idx];
  if (!u) return;

  const m = getLiveUnitMetrics(u);
  const fehlendeLiter = Math.max(0, u.tankMax - m.aktuelleLiter);
  const eingabe = prompt(
    `Nachtanken für: ${u.name}\nAktueller Stand: ${m.aktuelleLiter.toFixed(1)} l / ${u.tankMax} l\n\nWie viele Liter wurden nachgetankt? (Leer lassen = Volltanken mit ${fehlendeLiter.toFixed(1)} l)`,
    fehlendeLiter.toFixed(1)
  );

  if (eingabe === null) return;
  const getankteMenge = parseFloat(eingabe.replace(',', '.')) || 0;
  if (getankteMenge <= 0) return;

  // Laufzeit-Stand aktualisieren und neuen Tankstand setzen
  u.laufzeitSek = m.gesamtLaufzeitSek;
  u.aktuellLiter = Math.min(u.tankMax, m.aktuelleLiter + getankteMenge);
  if (u.running) {
    u.lastStartTimestamp = Date.now();
  }

  // Eintrag ins Tank- und Nachweisbuch schreiben
  bsTankLogs.unshift({
    id: Date.now(),
    zeit: new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    geraet: u.name,
    typ: u.typ,
    menge: getankteMenge.toFixed(1),
    betriebsstunden: formatDuration(u.laufzeitSek)
  });

  saveTrackerState();
  saveTankLogs();
  renderBetriebsstoffApp();
};

window.deleteTrackerUnit = function(idx) {
  if (!confirm('Verbraucher wirklich aus der Überwachung löschen?')) return;
  const rem = bsTrackerList[idx];
  if (rem && rem.id && typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(BS_STORAGE_KEY, rem.id);
  bsTrackerList.splice(idx, 1);
  saveTrackerState();
  renderBetriebsstoffApp();
};

// =========================================================================
// TAB 2: EINSATZ-BETRIEBSSTOFFRECHNER (BEDARFSPROGNOSE)
// =========================================================================

function renderRechnerTab() {
  const container = document.getElementById('bs-tab-content');
  if (!container) return;

  // Gesamtsummen berechnen
  let sumDiesel = 0;
  let sumBenzin = 0;
  let sumGemisch = 0;

  const rowsHtml = bsCalcItems.map((item, idx) => {
    const v = THW_VERBRAUCHER_VORLAGEN.find(x => x.id === item.vorlageId) || THW_VERBRAUCHER_VORLAGEN[0];
    const anzahl = parseInt(item.anzahl, 10) || 0;
    const gesamtVerbrauch = anzahl * v.verbrauch * bsCalcStunden;

    if (v.typ === 'Diesel') sumDiesel += gesamtVerbrauch;
    else if (v.typ === 'Benzin') sumBenzin += gesamtVerbrauch;
    else if (v.typ === 'Gemisch') sumGemisch += gesamtVerbrauch;

    return `
      <tr style="border-bottom: 1px solid #334155;">
        <td style="padding: 8px;">
          <select class="bs-inp" onchange="updateCalcRow(${idx}, 'vorlageId', this.value)">
            ${THW_VERBRAUCHER_VORLAGEN.map(vor => `<option value="${vor.id}" ${vor.id === item.vorlageId ? 'selected' : ''}>${vor.name}</option>`).join('')}
          </select>
        </td>
        <td style="padding: 8px; width: 100px;">
          <input type="number" min="0" class="bs-inp" value="${anzahl}" onchange="updateCalcRow(${idx}, 'anzahl', this.value)">
        </td>
        <td style="padding: 8px;"><span class="bs-badge ${v.typ}">${v.typ}</span></td>
        <td style="padding: 8px; color: #cbd5e1;">${v.verbrauch.toFixed(1)} l/h</td>
        <td style="padding: 8px; font-weight: 700; color: #f8fafc;">${gesamtVerbrauch.toFixed(1)} Liter</td>
        <td style="padding: 8px; text-align: center; width: 40px;">
          <button class="bs-btn bs-btn-danger" onclick="removeCalcRow(${idx})">✕</button>
        </td>
      </tr>
    `;
  }).join('');

  const faktor = 1 + (bsCalcReserveProzent / 100);
  const resDiesel  = Math.ceil(sumDiesel * faktor);
  const resBenzin  = Math.ceil(sumBenzin * faktor);
  const resGemisch = Math.ceil(sumGemisch * faktor);

  container.innerHTML = `
    <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 16px; align-items: start;">
      <!-- LINKE SEITE: EINGABETABELLE -->
      <div style="background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
          <h3 style="margin: 0; font-size: 15px; color: #f8fafc;">Verbraucher & Einsatzdauer</h3>
          <div style="display: flex; gap: 10px; align-items: center;">
            <div>
              <label class="bs-lbl">Einsatzdauer (Std.):</label>
              <input type="number" min="1" class="bs-inp" style="width: 90px;" value="${bsCalcStunden}" onchange="updateCalcParams('stunden', this.value)">
            </div>
            <div>
              <label class="bs-lbl">Reserve (%):</label>
              <input type="number" min="0" max="100" class="bs-inp" style="width: 80px;" value="${bsCalcReserveProzent}" onchange="updateCalcParams('reserve', this.value)">
            </div>
          </div>
        </div>

        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
            <thead>
              <tr style="background: #0f172a; color: #94a3b8; border-bottom: 1px solid #334155;">
                <th style="padding: 8px;">Gerät / Fahrzeug</th>
                <th style="padding: 8px;">Anzahl</th>
                <th style="padding: 8px;">Kraftstoff</th>
                <th style="padding: 8px;">Verbrauch/h</th>
                <th style="padding: 8px;">Bedarf (${bsCalcStunden}h)</th>
                <th style="padding: 8px;"></th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>

        <div style="margin-top: 12px;">
          <button class="bs-btn bs-btn-primary" onclick="addCalcRow()">+ Weiteren Verbraucher hinzufügen</button>
        </div>
      </div>

      <!-- RECHTE SEITE: ERGEBNIS & ANFORDERUNG -->
      <div style="background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 16px; border-top: 4px solid #003399;">
        <h3 style="margin: 0 0 12px 0; font-size: 15px; color: #60a5fa;">Gesamtbedarf inkl. ${bsCalcReserveProzent}% Reserve</h3>

        <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px;">
          <div style="background: #0f172a; padding: 12px; border-radius: 6px; border-left: 4px solid #f59e0b;">
            <div style="font-size: 11px; color: #94a3b8; font-weight: 700;">DIESEL GESAMT</div>
            <div style="font-size: 22px; font-weight: 800; color: #fbbf24;">${resDiesel} Liter</div>
            <div style="font-size: 11px; color: #64748b;">Netto: ${sumDiesel.toFixed(1)} l | ≈ ${Math.ceil(resDiesel / 20)} × 20l-Kanister</div>
          </div>

          <div style="background: #0f172a; padding: 12px; border-radius: 6px; border-left: 4px solid #10b981;">
            <div style="font-size: 11px; color: #94a3b8; font-weight: 700;">BENZIN GESAMT</div>
            <div style="font-size: 22px; font-weight: 800; color: #34d399;">${resBenzin} Liter</div>
            <div style="font-size: 11px; color: #64748b;">Netto: ${sumBenzin.toFixed(1)} l | ≈ ${Math.ceil(resBenzin / 20)} × 20l-Kanister</div>
          </div>

          <div style="background: #0f172a; padding: 12px; border-radius: 6px; border-left: 4px solid #a855f7;">
            <div style="font-size: 11px; color: #94a3b8; font-weight: 700;">2-TAKT-GEMISCH GESAMT</div>
            <div style="font-size: 22px; font-weight: 800; color: #c084fc;">${resGemisch} Liter</div>
            <div style="font-size: 11px; color: #64748b;">Netto: ${sumGemisch.toFixed(1)} l | ≈ ${Math.ceil(resGemisch / 5)} × 5l-Kanister</div>
          </div>
        </div>

        <button class="bs-btn bs-btn-success" style="width: 100%; padding: 10px;" onclick="exportBedarfToEinsatzLog(${resDiesel}, ${resBenzin}, ${resGemisch})">
          📤 Bedarf ins Einsatztagebuch / EBB-Speicher übernehmen
        </button>
      </div>
    </div>
  `;
}

window.updateCalcRow = function(idx, field, val) {
  if (!bsCalcItems[idx]) return;
  bsCalcItems[idx][field] = field === 'anzahl' ? parseInt(val, 10) || 0 : val;
  saveCalcState();
  renderRechnerTab();
};

window.addCalcRow = function() {
  bsCalcItems.push({ vorlageId: 'strom_5', anzahl: 1 });
  saveCalcState();
  renderRechnerTab();
};

window.removeCalcRow = function(idx) {
  bsCalcItems.splice(idx, 1);
  saveCalcState();
  renderRechnerTab();
};

window.updateCalcParams = function(param, val) {
  if (param === 'stunden') bsCalcStunden = Math.max(1, parseInt(val, 10) || 24);
  if (param === 'reserve') bsCalcReserveProzent = Math.max(0, parseInt(val, 10) || 0);
  saveCalcState();
  renderRechnerTab();
};

window.exportBedarfToEinsatzLog = function(diesel, benzin, gemisch) {
  // 1. Für Vordrucke/EBBs hinterlegen
  localStorage.setItem('thw_last_betriebsstoff_bedarf', JSON.stringify({
    sprit_diesel: diesel,
    sprit_benzin: benzin,
    sprit_gemisch: gemisch,
    stunden: bsCalcStunden
  }));

  // 2. Direkt in das zentrale Einsatztagebuch (Fb Fü 2) schreiben
  const msgText = `Betriebsstoffbedarf für ${bsCalcStunden}h ermittelt (inkl. ${bsCalcReserveProzent}% Reserve): ${diesel} l Diesel, ${benzin} l Benzin, ${gemisch} l Gemisch.`;
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Betriebsstoff',
      text: msgText,
      veranlassung: 'S4 / Logistik'
    });
  } else {
    const logs = JSON.parse(localStorage.getItem('thw_reg_logs_v1') || '[]');
    logs.unshift({
      id: Date.now(),
      nr: (logs.length + 1).toString(),
      time: new Date().toTimeString().slice(0, 5),
      text: msgText,
      veranlassung: 'S4 / Logistik',
      bemerkung: 'Modul Betriebsstoff'
    });
    localStorage.setItem('thw_reg_logs_v1', JSON.stringify(logs));
  }
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();

  alert(`Bedarf (${diesel} l Diesel, ${benzin} l Benzin, ${gemisch} l Gemisch) wurde gespeichert und im Einsatztagebuch protokolliert!`);
};

// =========================================================================
// TAB 3: TANK- & NACHWEISBUCH
// =========================================================================

function renderLogTab() {
  const container = document.getElementById('bs-tab-content');
  if (!container) return;

  const totalDiesel = bsTankLogs.filter(l => l.typ === 'Diesel').reduce((s, l) => s + parseFloat(l.menge), 0);
  const totalBenzin = bsTankLogs.filter(l => l.typ === 'Benzin').reduce((s, l) => s + parseFloat(l.menge), 0);
  const totalGemisch = bsTankLogs.filter(l => l.typ === 'Gemisch').reduce((s, l) => s + parseFloat(l.menge), 0);

  container.innerHTML = `
    <div style="background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 16px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;">
        <div>
          <h3 style="margin: 0; font-size: 15px; color: #f8fafc;">Protokollierte Betankungen</h3>
          <span style="font-size: 12px; color: #94a3b8;">
            Gesamt ausgegeben: <strong>${totalDiesel.toFixed(1)} l Diesel</strong> | <strong>${totalBenzin.toFixed(1)} l Benzin</strong> | <strong>${totalGemisch.toFixed(1)} l Gemisch</strong>
          </span>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="bs-btn bs-btn-primary" onclick="exportTankLogsCsv()">📥 CSV-Export (Abrechnung)</button>
          <button class="bs-btn bs-btn-danger" onclick="clearTankLogs()">Protokoll leeren</button>
        </div>
      </div>

      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
          <thead>
            <tr style="background: #0f172a; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 8px;">Datum / Uhrzeit</th>
              <th style="padding: 8px;">Verbraucher / Fahrzeug</th>
              <th style="padding: 8px;">Kraftstoffart</th>
              <th style="padding: 8px;">Menge (Liter)</th>
              <th style="padding: 8px;">Betriebsstundenstand</th>
            </tr>
          </thead>
          <tbody>
            ${bsTankLogs.length === 0
              ? `<tr><td colspan="5" style="text-align: center; padding: 24px; color: #64748b;">Noch keine Betankungen dokumentiert.</td></tr>`
              : bsTankLogs.map(l => `
                <tr style="border-bottom: 1px solid #334155;">
                  <td style="padding: 8px; color: #cbd5e1;">${l.zeit}</td>
                  <td style="padding: 8px; font-weight: 700; color: #f8fafc;">${l.geraet}</td>
                  <td style="padding: 8px;"><span class="bs-badge ${l.typ}">${l.typ}</span></td>
                  <td style="padding: 8px; font-weight: 700; color: #60a5fa;">${l.menge} l</td>
                  <td style="padding: 8px; color: #94a3b8;">${l.betriebsstunden}</td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

window.exportTankLogsCsv = function() {
  if (bsTankLogs.length === 0) {
    alert('Keine Einträge zum Exportieren vorhanden.');
    return;
  }
  const header = 'Datum_Uhrzeit;Verbraucher;Kraftstoff;Menge_Liter;Betriebsstunden\n';
  const rows = bsTankLogs.map(l => `${l.zeit};"${l.geraet}";${l.typ};${l.menge.replace('.', ',')};${l.betriebsstunden}`).join('\n');
  const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `THW_Betriebsstoffnachweis_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

window.clearTankLogs = function() {
  if (!confirm('Alle Einträge im Tank-Nachweisbuch löschen?')) return;
  bsTankLogs = [];
  saveTankLogs();
  renderLogTab();
};

document.addEventListener('DOMContentLoaded', initBetriebsstoff);