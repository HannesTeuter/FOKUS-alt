/**
 * pumpen.js – Pumpleistungs-, Schlauchstrecken- & Auspumpzeit-Rechner (THW FGr WP / Bergung)
 */
const PUMPE_KEY = 'thw_pumpe_calc_v1';

const THW_PUMP_PRESETS = [
  { id: 'tp4',      name: 'Mast TP 4-1 (Tauchpumpe 400 l/min)',      qMax: 450,   hMax: 14,   outBar: 1.4, hose: 'B' },
  { id: 'tp8',      name: 'Mast TP 8-1 (Tauchpumpe 800 l/min)',      qMax: 850,   hMax: 16,   outBar: 1.6, hose: 'B' },
  { id: 'chiemsee', name: 'Spechtenhauser Chiemsee B1500 (1.500 l/min)', qMax: 1500, hMax: 15, outBar: 1.5, hose: 'B' },
  { id: 'pfpn',     name: 'TS 8/8 / PFPN 10-1000 (Feuerlöschkreiselpumpe)', qMax: 1200, hMax: 100, outBar: 8.0, hose: 'B' },
  { id: 'hannibal', name: 'Hannibal / Dia Schmutzwasser 5.000 l/min (FGr WP)', qMax: 5000, hMax: 24, outBar: 2.4, hose: 'A' },
  { id: 'boerger5', name: 'Börger Drehkolbenpumpe 5.000 l/min (FGr WP)', qMax: 5000, hMax: 35, outBar: 3.5, hose: 'A' },
  { id: 'boerger15',name: 'Börger Großpumpe 15.000 l/min (FGr WP)',  qMax: 15000, hMax: 28,   outBar: 2.8, hose: 'F' },
  { id: 'custom',   name: 'Benutzerdefinierte Pumpe',                qMax: 1000,  hMax: 20,   outBar: 2.0, hose: 'B' }
];

// Reibungsbeiwert k (bar pro 100 m bei 1000 l/min, quadratisch mit Q skaliert: Δp_100m = k * (Q/1000)^2)
// Richtwerte aus Feuerwehr-/THW-Hydraulik (FwDV / THW FGr WP):
// C (52mm): ~12 bar/100m @ 1000 l/min | B (75mm): ~1.7 bar/100m @ 1000 l/min
// A (110mm): ~0.26 bar/100m @ 1000 l/min | F (150mm): ~0.06 bar/100m @ 1000 l/min
const HOSE_TYPES = {
  C: { label: 'C-Schlauch (52 mm)',  k1000: 12.0, maxBar: 16 },
  B: { label: 'B-Schlauch (75 mm)',  k1000: 1.70, maxBar: 16 },
  A: { label: 'A-Schlauch (110 mm)', k1000: 0.26, maxBar: 10 },
  F: { label: 'F-Schlauch (150 mm)', k1000: 0.06, maxBar: 8  }
};

let pumpState = {
  preset: 'hannibal',
  qMax: 5000,
  outBar: 2.4,
  geoHeightM: 5,
  hoseType: 'A',
  hoseLenM: 120,
  parallelLines: 2,
  fittingsBar: 0.3,
  volumeM3: 450,
  inflowLmin: 0
};

function initPumpenModul() {
  try {
    const saved = JSON.parse(localStorage.getItem(PUMPE_KEY) || 'null');
    if (saved && typeof saved === 'object') pumpState = { ...pumpState, ...saved };
  } catch (e) {}
  renderPumpenApp();
}

function savePumpState() {
  localStorage.setItem(PUMPE_KEY, JSON.stringify(pumpState));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([PUMPE_KEY]);
}

function solveHydraulicOperatingPoint(st) {
  const hose = HOSE_TYPES[st.hoseType] || HOSE_TYPES.B;
  const lines = Math.max(1, parseInt(st.parallelLines, 10) || 1);
  const pMax = Math.max(0.2, Number(st.outBar) || 2.0);
  const qMax = Math.max(50, Number(st.qMax) || 1000);
  const pGeo = (Number(st.geoHeightM) || 0) * 0.1; // 10 m WS = 1 bar
  const pFit = Math.max(0, Number(st.fittingsBar) || 0);
  const lenFactor = Math.max(0, Number(st.hoseLenM) || 0) / 100;

  // Statischer Mindestdruck (ohne Strömung)
  const pStatic = pGeo + pFit;
  if (pStatic >= pMax) {
    return {
      ok: false,
      qEffLmin: 0, qEffM3h: 0, pGeo, pFriction: 0, pTotalReq: pStatic, pAvail: pMax,
      needBooster: true,
      boosterAtM: Math.max(20, Math.floor(((pMax - pFit) / Math.max(0.1, pGeo)) * st.hoseLenM * 0.7)),
      pumpTimeMin: Infinity
    };
  }

  // Schnittpunkt Pumpenkennlinie p_pump(Q) = pMax * (1 - (Q/qMax)^2)
  // mit Anlagenkennlinie p_sys(Q) = pStatic + k_eff * (Q/1000)^2
  const kEff = (hose.k1000 * lenFactor) / (lines * lines);
  const denom = (pMax / (qMax * qMax)) + (kEff / 1000000);
  const qEff = Math.sqrt(Math.max(0, (pMax - pStatic) / denom));
  const qLine = qEff / lines;
  const pFriction = hose.k1000 * lenFactor * Math.pow(qLine / 1000, 2);
  const pPumpAtOp = pMax * (1 - Math.pow(qEff / qMax, 2));
  const qEffM3h = (qEff * 60) / 1000;

  // Empfehlung Verstärkerpumpe, wenn Förderleistung < 35 % von Q_max oder Reibungsverlust > 65 % des Pumpendrucks
  const needBooster = (qEff < qMax * 0.35) || (pFriction > pMax * 0.65);
  const boosterAtM = Math.max(20, Math.round(st.hoseLenM / 2));

  const netLmin = qEff - Math.max(0, Number(st.inflowLmin) || 0);
  const volL = Math.max(0, Number(st.volumeM3) || 0) * 1000;
  const pumpTimeMin = netLmin > 0 ? Math.ceil(volL / netLmin) : Infinity;

  return {
    ok: true,
    qEffLmin: Math.round(qEff),
    qEffM3h: Number(qEffM3h.toFixed(1)),
    pGeo: Number(pGeo.toFixed(2)),
    pFriction: Number(pFriction.toFixed(2)),
    pPumpAtOp: Number(pPumpAtOp.toFixed(2)),
    pAvail: pMax,
    utilizationPct: Math.round((qEff / qMax) * 100),
    needBooster,
    boosterAtM,
    netLmin: Math.round(netLmin),
    pumpTimeMin
  };
}

function renderPumpenApp() {
  const root = document.getElementById('pumpen-root');
  if (!root) return;
  root.innerHTML = `
    <div id="pmp-kpis" class="tool-kpis"></div>
    <div class="tool-grid">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>Pumpe &amp; Förderstrecke</h3>
        <div>
          <label class="tool-lbl">THW-Pumpenvorlage</label>
          <select id="pmp-preset" class="tool-sel" onchange="applyPumpPreset()">
            ${THW_PUMP_PRESETS.map(p => `<option value="${p.id}" ${pumpState.preset === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
          </select>
        </div>
        <div class="tool-row-2">
          <div><label class="tool-lbl">Nennleistung Q_max (l/min)</label><input type="number" id="pmp-qmax" class="tool-inp" value="${pumpState.qMax}" oninput="onPumpInput()"></div>
          <div><label class="tool-lbl">Max. Ausgangsdruck (bar)</label><input type="number" id="pmp-bar" class="tool-inp" step="0.1" value="${pumpState.outBar}" oninput="onPumpInput()"></div>
        </div>
        <div class="tool-row-3">
          <div>
            <label class="tool-lbl">Schlauchtyp</label>
            <select id="pmp-hose" class="tool-sel" onchange="onPumpInput()">
              ${Object.keys(HOSE_TYPES).map(k => `<option value="${k}" ${pumpState.hoseType === k ? 'selected' : ''}>${HOSE_TYPES[k].label}</option>`).join('')}
            </select>
          </div>
          <div><label class="tool-lbl">Schlauchlänge (m)</label><input type="number" id="pmp-len" class="tool-inp" min="0" value="${pumpState.hoseLenM}" oninput="onPumpInput()"></div>
          <div><label class="tool-lbl">Parallele Leitungen</label><input type="number" id="pmp-lines" class="tool-inp" min="1" max="6" value="${pumpState.parallelLines}" oninput="onPumpInput()"></div>
        </div>
        <div class="tool-row-2">
          <div><label class="tool-lbl">Geod. Förderhöhe Δh (m)</label><input type="number" id="pmp-geo" class="tool-inp" step="0.5" value="${pumpState.geoHeightM}" oninput="onPumpInput()"></div>
          <div><label class="tool-lbl">Armaturen / Verteiler (bar)</label><input type="number" id="pmp-fit" class="tool-inp" step="0.1" min="0" value="${pumpState.fittingsBar}" oninput="onPumpInput()"></div>
        </div>

        <hr style="border:0; border-top:1px solid var(--border-color); margin:4px 0;">
        <h3 style="margin-bottom:2px;">Auspumpzeit (Keller / Becken)</h3>
        <div class="tool-row-2">
          <div><label class="tool-lbl">Wasservolumen (m³)</label><input type="number" id="pmp-vol" class="tool-inp" min="0" value="${pumpState.volumeM3}" oninput="onPumpInput()"></div>
          <div><label class="tool-lbl">Geschätzter Zufluss (l/min)</label><input type="number" id="pmp-inflow" class="tool-inp" min="0" value="${pumpState.inflowLmin}" oninput="onPumpInput()"></div>
        </div>

        <button type="button" class="tool-btn tool-btn-success" onclick="logPumpCalcToEtb()">Berechnung ins ETB eintragen</button>
      </div>

      <div class="tool-panel" id="pmp-analysis"></div>
    </div>
  `;
  updatePumpView();
}

window.applyPumpPreset = function () {
  const id = document.getElementById('pmp-preset')?.value;
  const p = THW_PUMP_PRESETS.find(x => x.id === id);
  if (!p) return;
  pumpState.preset = id;
  if (id !== 'custom') {
    pumpState.qMax = p.qMax;
    pumpState.outBar = p.outBar;
    pumpState.hoseType = p.hose;
    document.getElementById('pmp-qmax').value = p.qMax;
    document.getElementById('pmp-bar').value = p.outBar;
    document.getElementById('pmp-hose').value = p.hose;
  }
  savePumpState();
  updatePumpView();
};

window.onPumpInput = function () {
  pumpState.qMax = parseFloat(document.getElementById('pmp-qmax')?.value) || 0;
  pumpState.outBar = parseFloat(document.getElementById('pmp-bar')?.value) || 0;
  pumpState.hoseType = document.getElementById('pmp-hose')?.value || 'B';
  pumpState.hoseLenM = parseFloat(document.getElementById('pmp-len')?.value) || 0;
  pumpState.parallelLines = parseInt(document.getElementById('pmp-lines')?.value, 10) || 1;
  pumpState.geoHeightM = parseFloat(document.getElementById('pmp-geo')?.value) || 0;
  pumpState.fittingsBar = parseFloat(document.getElementById('pmp-fit')?.value) || 0;
  pumpState.volumeM3 = parseFloat(document.getElementById('pmp-vol')?.value) || 0;
  pumpState.inflowLmin = parseFloat(document.getElementById('pmp-inflow')?.value) || 0;
  savePumpState();
  updatePumpView();
};

function updatePumpView() {
  const r = solveHydraulicOperatingPoint(pumpState);
  const kpis = document.getElementById('pmp-kpis');
  const durStr = !isFinite(r.pumpTimeMin)
    ? 'Nicht leerpumpbar (Zufluss ≥ Leistung)'
    : `${Math.floor(r.pumpTimeMin / 60)}h ${r.pumpTimeMin % 60}m`;

  if (kpis) {
    kpis.innerHTML = `
      <div class="tool-kpi" style="border-left-color:${r.ok && !r.needBooster ? '#10b981' : '#ef4444'};">
        <div class="tool-kpi-lbl">Reale Förderleistung</div>
        <div class="tool-kpi-val">${r.qEffLmin} l/min</div>
        <div class="tool-kpi-sub">${r.qEffM3h} m³/h (${r.utilizationPct || 0}% von Q_max)</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#3b82f6;">
        <div class="tool-kpi-lbl">Geodätischer Druckverlust</div>
        <div class="tool-kpi-val">${r.pGeo} bar</div>
        <div class="tool-kpi-sub">bei ${pumpState.geoHeightM} m Höhenunterschied</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#f59e0b;">
        <div class="tool-kpi-lbl">Schlauch-Reibungsverlust</div>
        <div class="tool-kpi-val">${r.pFriction} bar</div>
        <div class="tool-kpi-sub">${pumpState.parallelLines}× ${pumpState.hoseType}-Leitung (${pumpState.hoseLenM} m)</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#a855f7;">
        <div class="tool-kpi-lbl">Geschätzte Auspumpzeit</div>
        <div class="tool-kpi-val" style="font-size:17px;">${durStr}</div>
        <div class="tool-kpi-sub">${pumpState.volumeM3} m³ (Netto: ${r.netLmin || 0} l/min)</div>
      </div>
    `;
  }

  const ana = document.getElementById('pmp-analysis');
  if (ana) {
    const alertHtml = !r.ok
      ? `<div class="tool-alert tool-alert-err"><strong>KEINE FÖRDERUNG MÖGLICH!</strong> Die statische Förderhöhe (${r.pGeo} bar) plus Armaturen (${pumpState.fittingsBar} bar) übersteigt den maximalen Pumpendruck (${r.pAvail} bar). Verstärkerpumpe spätestens nach ca. <strong>${r.boosterAtM} m</strong> oder leistungsstärkere Pumpe einsetzen!</div>`
      : (r.needBooster
          ? `<div class="tool-alert tool-alert-warn"><strong>Verstärkerpumpe oder größere/parallele Schlauchleitung empfohlen!</strong> Reibungs- oder Höhenverluste drücken die Leistung auf ${r.utilizationPct}% von Q_max. Tipp: Parallele ${pumpState.hoseType}-Leitung verdoppeln, auf größeren Querschnitt wechseln oder Verstärkerpumpe bei ca. <strong>${r.boosterAtM} m</strong> einbinden.</div>`
          : `<div class="tool-alert tool-alert-ok"><strong>Hydraulik im optimalen Bereich.</strong> Förderstrecke ohne Verstärkerpumpe stabil betreibbar (Arbeitspunkt ${r.pPumpAtOp} bar, ${r.qEffLmin} l/min).</div>`
        );

    const hoseLenCount = Math.ceil(pumpState.hoseLenM / 20) * pumpState.parallelLines;
    ana.innerHTML = `
      <h3>Hydraulik-Bewertung &amp; Materialbedarf</h3>
      ${alertHtml}
      <div class="tool-tbl-wrap" style="margin-top:12px;">
        <table class="tool-tbl">
          <thead><tr><th>Kenngröße</th><th>Wert</th><th>Taktischer Hinweis</th></tr></thead>
          <tbody>
            <tr><td>Benötigte Schlauchlängen (à 20 m)</td><td class="tool-mono"><strong>${hoseLenCount}× ${pumpState.hoseType}-Schlauch</strong></td><td>inkl. ${pumpState.parallelLines} paralleler Leitung(en) + Reserve einplanen</td></tr>
            <tr><td>Strömungsanteil je Leitung</td><td class="tool-mono">${Math.round(r.qEffLmin / Math.max(1, pumpState.parallelLines))} l/min</td><td>Verdopplung der parallelen Leitungen viertelt den Reibungsverlust!</td></tr>
            <tr><td>Statischer Gegendruck</td><td class="tool-mono">${(r.pGeo + pumpState.fittingsBar).toFixed(2)} bar</td><td>Faustregel: 10 m Höhe = 1,0 bar</td></tr>
            <tr><td>Netto-Auspumpleistung</td><td class="tool-mono">${r.netLmin || 0} l/min</td><td>Fördermenge minus geschätzter Zufluss (${pumpState.inflowLmin} l/min)</td></tr>
          </tbody>
        </table>
      </div>
    `;
  }
}

window.logPumpCalcToEtb = function () {
  const r = solveHydraulicOperatingPoint(pumpState);
  const presetObj = THW_PUMP_PRESETS.find(x => x.id === pumpState.preset);
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Pumpenrechner',
      absender: 'Zugtrupp / FGr WP',
      empfaenger: 'FüSt',
      text: `Pumpstrecken-Berechnung (${presetObj ? presetObj.name : 'Pumpe'}): ${pumpState.parallelLines}× ${pumpState.hoseType}-Leitung (${pumpState.hoseLenM} m, Δh ${pumpState.geoHeightM} m) → ca. ${r.qEffLmin} l/min (${r.qEffM3h} m³/h). ${r.needBooster ? 'Verstärkerpumpe empfohlen!' : 'Ohne Verstärkerpumpe betreibbar.'}`,
      kategorie: 'logistik',
      veranlassung: 'Hydraulik geprüft'
    });
  }
  alert('Pumpenberechnung im ETB protokolliert!');
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(PUMPE_KEY)) initPumpenModul();
});
document.addEventListener('DOMContentLoaded', initPumpenModul);
