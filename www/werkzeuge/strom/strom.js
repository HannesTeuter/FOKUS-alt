/**
 * strom.js – Stromerzeuger- & Phasenlast-Rechner (L1/L2/L3, Anlaufstrom, Schieflast, Kraftstoff)
 */
const STROM_KEY = 'thw_strom_state_v1';

const NEA_PRESETS = [
  { id: 'nea5',   name: '5 kVA Stromerzeuger (1~/3~)',      kva: 5,   cosphi: 0.8, fuelFullLh: 2.2,  tankL: 12  },
  { id: 'nea8',   name: '8 kVA Stromerzeuger (GKW / N)',    kva: 8,   cosphi: 0.8, fuelFullLh: 3.2,  tankL: 15  },
  { id: 'nea13',  name: '13 kVA Stromerzeuger (GKW 1)',     kva: 13,  cosphi: 0.8, fuelFullLh: 4.5,  tankL: 20  },
  { id: 'nea50',  name: '50 kVA NEA (FGr N / E)',           kva: 50,  cosphi: 0.8, fuelFullLh: 12.5, tankL: 140 },
  { id: 'nea100', name: '100 kVA NEA (FGr E)',              kva: 100, cosphi: 0.8, fuelFullLh: 24.0, tankL: 250 },
  { id: 'nea175', name: '175 kVA NEA (FGr E)',              kva: 175, cosphi: 0.8, fuelFullLh: 40.0, tankL: 400 },
  { id: 'nea200', name: '200 kVA NEA (FGr E Groß)',         kva: 200, cosphi: 0.8, fuelFullLh: 46.0, tankL: 450 }
];

const QUICK_LOADS = [
  { name: 'Powermoon / LED-Flutlicht', watts: 1000, phase: 'L1', cosphi: 0.95, startFactor: 1.0 },
  { name: 'Halogen-Lichtmast (2× 1000 W)', watts: 2000, phase: 'L2', cosphi: 1.0, startFactor: 1.1 },
  { name: 'FüSt / IT / Funk / Ladegeräte', watts: 1500, phase: 'L3', cosphi: 0.9, startFactor: 1.2 },
  { name: 'Tauchpumpe TP 4-1 (1~)', watts: 1500, phase: 'L1', cosphi: 0.8, startFactor: 3.5 },
  { name: 'Chiemsee B1500 (1~)', watts: 2400, phase: 'L2', cosphi: 0.8, startFactor: 4.0 },
  { name: 'Heizlüfter / Bauheizer 9 kW (3~)', watts: 9000, phase: '3P', cosphi: 1.0, startFactor: 1.0 },
  { name: 'Schmutzwasserpumpe 400V (3~)', watts: 7500, phase: '3P', cosphi: 0.8, startFactor: 3.5 }
];

let stromState = {
  neaPreset: 'nea50',
  neaName: '50 kVA NEA (FGr N / E)',
  neaKva: 50,
  neaCosPhi: 0.8,
  fuelFullLh: 12.5,
  tankL: 140,
  loads: [
    { id: 'ld_1', name: 'Powermoon Beleuchtung', watts: 1000, phase: 'L1', cosphi: 0.95, startFactor: 1.0, active: true },
    { id: 'ld_2', name: 'FüSt / IT / Funk', watts: 1500, phase: 'L2', cosphi: 0.90, startFactor: 1.2, active: true },
    { id: 'ld_3', name: 'Tauchpumpe TP 4-1', watts: 1500, phase: 'L3', cosphi: 0.80, startFactor: 3.5, active: true }
  ]
};

function escSt(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initStromModul() {
  try {
    const saved = JSON.parse(localStorage.getItem(STROM_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      stromState = { ...stromState, ...saved, loads: Array.isArray(saved.loads) ? saved.loads : stromState.loads };
    }
  } catch (e) {}
  renderStromApp();
}

function saveStromState() {
  localStorage.setItem(STROM_KEY, JSON.stringify(stromState));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([STROM_KEY]);
}

function calculatePhases() {
  const kvaMax = Math.max(1, Number(stromState.neaKva) || 50);
  const kwMax = kvaMax * (Number(stromState.neaCosPhi) || 0.8);
  const kvaPerPhaseMax = kvaMax / 3;
  const ampPerPhaseMax = (kvaPerPhaseMax * 1000) / 230;

  const phKva = { L1: 0, L2: 0, L3: 0 };
  const phKw  = { L1: 0, L2: 0, L3: 0 };
  let maxStartExtraKva = 0;
  let maxStartLoadName = '';

  (stromState.loads || []).filter(l => l.active !== false).forEach(l => {
    const w = Math.max(0, Number(l.watts) || 0);
    const cf = Math.min(1, Math.max(0.4, Number(l.cosphi) || 0.85));
    const sf = Math.max(1, Number(l.startFactor) || 1);
    const kw = w / 1000;
    const kva = kw / cf;
    const extraStart = kva * (sf - 1);
    if (extraStart > maxStartExtraKva) {
      maxStartExtraKva = extraStart;
      maxStartLoadName = l.name;
    }

    if (l.phase === '3P') {
      phKva.L1 += kva / 3; phKva.L2 += kva / 3; phKva.L3 += kva / 3;
      phKw.L1  += kw / 3;  phKw.L2  += kw / 3;  phKw.L3  += kw / 3;
    } else if (phKva[l.phase] !== undefined) {
      phKva[l.phase] += kva;
      phKw[l.phase]  += kw;
    }
  });

  const totalKva = phKva.L1 + phKva.L2 + phKva.L3;
  const totalKw  = phKw.L1 + phKw.L2 + phKw.L3;
  const loadPct  = (totalKva / kvaMax) * 100;
  const peakStartKva = totalKva + maxStartExtraKva;
  const peakStartPct = (peakStartKva / kvaMax) * 100;

  const pcts = {
    L1: (phKva.L1 / kvaPerPhaseMax) * 100,
    L2: (phKva.L2 / kvaPerPhaseMax) * 100,
    L3: (phKva.L3 / kvaPerPhaseMax) * 100
  };
  const amps = {
    L1: (phKva.L1 * 1000) / 230,
    L2: (phKva.L2 * 1000) / 230,
    L3: (phKva.L3 * 1000) / 230
  };
  const maxPhPct = Math.max(pcts.L1, pcts.L2, pcts.L3);
  const minPhPct = Math.min(pcts.L1, pcts.L2, pcts.L3);
  const asymmetryPct = maxPhPct - minPhPct;

  // Dieselverbrauch-Schätzung: ca. 22% Leerlaufanteil + 78% lastabhängig
  const fuelFull = Math.max(0.5, Number(stromState.fuelFullLh) || (kvaMax * 0.24));
  const estFuelLh = Number((fuelFull * (0.22 + 0.78 * Math.min(1.2, totalKva / kvaMax))).toFixed(2));
  const tankL = Math.max(5, Number(stromState.tankL) || 100);
  const estRuntimeH = Number((tankL / Math.max(0.2, estFuelLh)).toFixed(1));

  return {
    kvaMax, kwMax, kvaPerPhaseMax, ampPerPhaseMax,
    phKva, phKw, pcts, amps, totalKva, totalKw, loadPct,
    peakStartKva, peakStartPct, maxStartLoadName,
    maxPhPct, asymmetryPct, estFuelLh, estRuntimeH
  };
}

function renderStromApp() {
  const root = document.getElementById('strom-root');
  if (!root) return;
  const c = calculatePhases();
  const overload = c.loadPct > 95 || c.maxPhPct > 100;
  const skewWarn = c.asymmetryPct > 25;
  const startWarn = c.peakStartPct > 130;

  root.innerHTML = `
    <div class="tool-kpis">
      <div class="tool-kpi" style="border-left-color:${overload ? '#ef4444' : (c.loadPct > 80 ? '#f59e0b' : '#10b981')};">
        <div class="tool-kpi-lbl">Gesamt-Auslastung NEA</div>
        <div class="tool-kpi-val">${c.totalKva.toFixed(1)} / ${c.kvaMax} kVA (${Math.round(c.loadPct)}%)</div>
        <div class="tool-kpi-sub">Wirkleistung: ${c.totalKw.toFixed(1)} / ${c.kwMax.toFixed(1)} kW</div>
      </div>
      <div class="tool-kpi" style="border-left-color:${skewWarn ? '#f59e0b' : '#3b82f6'};">
        <div class="tool-kpi-lbl">Phasen-Schieflast (Δ max-min)</div>
        <div class="tool-kpi-val">${Math.round(c.asymmetryPct)} %</div>
        <div class="tool-kpi-sub">Max. Phase: ${Math.round(c.maxPhPct)}% (Limit 100%)</div>
      </div>
      <div class="tool-kpi" style="border-left-color:${startWarn ? '#ef4444' : '#a855f7'};">
        <div class="tool-kpi-lbl">Anlaufspitze (größter Motor)</div>
        <div class="tool-kpi-val">${c.peakStartKva.toFixed(1)} kVA (${Math.round(c.peakStartPct)}%)</div>
        <div class="tool-kpi-sub">${c.maxStartLoadName ? escSt(c.maxStartLoadName) : 'Kein erhöhter Anlaufstrom'}</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#06b6d4;">
        <div class="tool-kpi-lbl">Geschätzter Verbrauch / Laufzeit</div>
        <div class="tool-kpi-val">${c.estFuelLh} l/h · ca. ${c.estRuntimeH} h</div>
        <div class="tool-kpi-sub">Tank: ${stromState.tankL} l (bei ${Math.round(c.loadPct)}% Last)</div>
      </div>
    </div>

    <div class="tool-grid">
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="tool-panel" style="display:flex; flex-direction:column; gap:9px;">
          <h3>1. Aggregat / NEA konfigurieren</h3>
          <div>
            <label class="tool-lbl">THW-Aggregat Vorlage</label>
            <select id="st-nea-preset" class="tool-sel" onchange="applyNeaPreset()">
              ${NEA_PRESETS.map(p => `<option value="${p.id}" ${stromState.neaPreset === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
            </select>
          </div>
          <div class="tool-row-3">
            <div><label class="tool-lbl">Nennleistung (kVA)</label><input type="number" id="st-kva" class="tool-inp" min="1" value="${stromState.neaKva}" oninput="updateNeaManual()"></div>
            <div><label class="tool-lbl">Volllast (l/h)</label><input type="number" id="st-flh" class="tool-inp" step="0.5" min="0.5" value="${stromState.fuelFullLh}" oninput="updateNeaManual()"></div>
            <div><label class="tool-lbl">Tankinhalt (l)</label><input type="number" id="st-tank" class="tool-inp" min="5" value="${stromState.tankL}" oninput="updateNeaManual()"></div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
            <button type="button" class="tool-btn tool-btn-primary" onclick="autoBalancePhases()">Phasen automatisch symmetrieren</button>
            <button type="button" class="tool-btn tool-btn-success" onclick="transferNeaToBetriebsstoff()">An Betriebsstoffrechner übergeben</button>
          </div>
        </div>

        <div class="tool-panel" style="display:flex; flex-direction:column; gap:9px;">
          <h3>2. Verbraucher hinzufügen</h3>
          <div>
            <label class="tool-lbl">Bezeichnung *</label>
            <input type="text" id="ld-name" class="tool-inp" placeholder="z. B. Tauchpumpe Keller 2">
          </div>
          <div class="tool-row-2">
            <div><label class="tool-lbl">Leistung (Watt) *</label><input type="number" id="ld-watts" class="tool-inp" min="10" value="1500"></div>
            <div>
              <label class="tool-lbl">Anschluss / Phase</label>
              <select id="ld-phase" class="tool-sel">
                <option value="L1">1~ 230V – Phase L1</option>
                <option value="L2">1~ 230V – Phase L2</option>
                <option value="L3">1~ 230V – Phase L3</option>
                <option value="3P">3~ 400V Drehstrom (L1+L2+L3)</option>
              </select>
            </div>
          </div>
          <div class="tool-row-2">
            <div><label class="tool-lbl">cos φ (Leistungsfaktor)</label><input type="number" id="ld-cosphi" class="tool-inp" step="0.05" min="0.5" max="1" value="0.85"></div>
            <div><label class="tool-lbl">Anlaufstrom-Faktor (×)</label><input type="number" id="ld-sf" class="tool-inp" step="0.5" min="1" max="8" value="1.0"></div>
          </div>
          <button type="button" class="tool-btn tool-btn-success" onclick="addStromLoad()">+ Verbraucher hinzufügen</button>

          <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">Schnellauswahl THW-Geräte:</div>
          <div style="display:flex; gap:4px; flex-wrap:wrap;">
            ${QUICK_LOADS.map((q, idx) => `<button type="button" class="tool-btn tool-btn-ghost tool-btn-sm" onclick="addQuickLoad(${idx})">+ ${escSt(q.name)}</button>`).join('')}
          </div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="tool-panel">
          <h3>Phasenauslastung L1 / L2 / L3 (max. ${c.kvaPerPhaseMax.toFixed(1)} kVA / ${c.ampPerPhaseMax.toFixed(1)} A je Phase)</h3>
          <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:10px;">
            ${['L1', 'L2', 'L3'].map(ph => {
              const p = c.pcts[ph];
              const col = p > 100 ? '#ef4444' : (p > 80 ? '#f59e0b' : '#10b981');
              return `
                <div>
                  <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                    <strong>Phase ${ph}</strong>
                    <span class="tool-mono" style="color:${col}; font-weight:800;">${c.phKva[ph].toFixed(2)} kVA · ${c.amps[ph].toFixed(1)} A (${Math.round(p)}%)</span>
                  </div>
                  <div class="tool-bar-track"><div class="tool-bar-fill" style="width:${Math.min(100, p)}%; background:${col};"></div></div>
                </div>
              `;
            }).join('')}
          </div>

          ${overload ? `<div class="tool-alert tool-alert-err"><strong>ÜBERLASTUNG!</strong> Mindestens eine Phase oder die Gesamt-Nennleistung überschreitet 100 %. Verbraucher umschalten oder größeres Aggregat anfordern!</div>` : ''}
          ${skewWarn ? `<div class="tool-alert tool-alert-warn"><strong>Schieflast-Warnung (${Math.round(c.asymmetryPct)} % Differenz)!</strong> Nutze „Phasen automatisch symmetrieren“, um Neutralleiter und Generator gleichmäßig zu belasten.</div>` : ''}
          ${startWarn ? `<div class="tool-alert tool-alert-warn"><strong>Hoher Anlaufstrom (${Math.round(c.peakStartPct)} %)!</strong> Verbraucher „${escSt(c.maxStartLoadName)}“ zuerst bei geringer Grundlast einschalten (Sanftanlauf/Staffelung).</div>` : ''}
          ${!overload && !skewWarn && !startWarn ? `<div class="tool-alert tool-alert-ok"><strong>Phasenverteilung &amp; Auslastung im sicheren Betriebsbereich.</strong></div>` : ''}
        </div>

        <div class="tool-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h3 style="margin:0;">Angeschlossene Verbraucher (${(stromState.loads || []).length})</h3>
            <button type="button" class="tool-btn tool-btn-primary tool-btn-sm" onclick="logStromToEtb()">Lastplan ins ETB</button>
          </div>
          <div class="tool-tbl-wrap">
            <table class="tool-tbl">
              <thead><tr><th>Aktiv</th><th>Verbraucher</th><th>Phase</th><th>Leistung</th><th>Anlauf</th><th style="text-align:right;">Aktion</th></tr></thead>
              <tbody>
                ${(stromState.loads || []).length === 0
                  ? '<tr><td colspan="6" style="text-align:center; padding:16px; color:var(--text-muted);">Keine Verbraucher eingetragen.</td></tr>'
                  : (stromState.loads || []).map(l => `
                    <tr style="${l.active === false ? 'opacity:0.45;' : ''}">
                      <td><input type="checkbox" ${l.active !== false ? 'checked' : ''} onchange="toggleStromLoad('${escSt(l.id)}', this.checked)"></td>
                      <td><strong>${escSt(l.name)}</strong></td>
                      <td>
                        <select class="tool-sel" style="padding:3px 6px; width:auto; font-size:11.5px;" onchange="changeLoadPhase('${escSt(l.id)}', this.value)">
                          ${['L1', 'L2', 'L3', '3P'].map(p => `<option value="${p}" ${l.phase === p ? 'selected' : ''}>${p === '3P' ? '3~ 400V' : p}</option>`).join('')}
                        </select>
                      </td>
                      <td class="tool-mono">${l.watts} W (cos ${l.cosphi})</td>
                      <td class="tool-mono">${l.startFactor}×</td>
                      <td style="text-align:right;"><button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deleteStromLoad('${escSt(l.id)}')">X</button></td>
                    </tr>
                  `).join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

window.applyNeaPreset = function () {
  const id = document.getElementById('st-nea-preset')?.value;
  const p = NEA_PRESETS.find(x => x.id === id);
  if (!p) return;
  stromState.neaPreset = id;
  stromState.neaName = p.name;
  stromState.neaKva = p.kva;
  stromState.neaCosPhi = p.cosphi;
  stromState.fuelFullLh = p.fuelFullLh;
  stromState.tankL = p.tankL;
  saveStromState();
  renderStromApp();
};

window.updateNeaManual = function () {
  stromState.neaKva = parseFloat(document.getElementById('st-kva')?.value) || 50;
  stromState.fuelFullLh = parseFloat(document.getElementById('st-flh')?.value) || 10;
  stromState.tankL = parseFloat(document.getElementById('st-tank')?.value) || 100;
  saveStromState();
  renderStromApp();
};

window.addStromLoad = function () {
  const name = (document.getElementById('ld-name')?.value || '').trim();
  const watts = parseFloat(document.getElementById('ld-watts')?.value) || 0;
  const phase = document.getElementById('ld-phase')?.value || 'L1';
  const cosphi = parseFloat(document.getElementById('ld-cosphi')?.value) || 0.85;
  const startFactor = parseFloat(document.getElementById('ld-sf')?.value) || 1.0;
  if (!name || watts <= 0) return alert('Bitte Bezeichnung und gültige Watt-Leistung eingeben.');
  stromState.loads.push({
    id: 'ld_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    name, watts, phase, cosphi, startFactor, active: true
  });
  saveStromState();
  renderStromApp();
};

window.addQuickLoad = function (idx) {
  const q = QUICK_LOADS[idx];
  if (!q) return;
  stromState.loads.push({
    id: 'ld_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    ...q,
    active: true
  });
  saveStromState();
  renderStromApp();
};

window.toggleStromLoad = function (id, active) {
  const item = stromState.loads.find(x => x.id === id);
  if (item) item.active = Boolean(active);
  saveStromState();
  renderStromApp();
};

window.changeLoadPhase = function (id, phase) {
  const item = stromState.loads.find(x => x.id === id);
  if (item) item.phase = phase;
  saveStromState();
  renderStromApp();
};

window.deleteStromLoad = function (id) {
  stromState.loads = stromState.loads.filter(x => x.id !== id);
  saveStromState();
  renderStromApp();
};

window.autoBalancePhases = function () {
  const singlePhase = (stromState.loads || []).filter(l => l.active !== false && l.phase !== '3P');
  // Greedy Longest-Processing-Time-First auf L1/L2/L3 für optimale Symmetrie
  singlePhase.sort((a, b) => (b.watts / (b.cosphi || 0.85)) - (a.watts / (a.cosphi || 0.85)));
  const sums = { L1: 0, L2: 0, L3: 0 };
  singlePhase.forEach(l => {
    const minPh = Object.keys(sums).reduce((a, b) => sums[a] <= sums[b] ? a : b);
    l.phase = minPh;
    sums[minPh] += l.watts / (l.cosphi || 0.85);
  });
  saveStromState();
  renderStromApp();
};

window.transferNeaToBetriebsstoff = function () {
  const c = calculatePhases();
  let tracker = [];
  try { tracker = JSON.parse(localStorage.getItem('thw_betriebsstoff_tracker_v1') || '[]') || []; } catch (e) { tracker = []; }
  const id = 'bs_nea_' + Date.now();
  tracker.unshift({
    id,
    _syncTs: Date.now(),
    name: `${stromState.neaName} (${Math.round(c.loadPct)}% Last)`,
    fuel: 'Diesel',
    tankCap: Number(stromState.tankL) || 100,
    currentL: Number(stromState.tankL) || 100,
    rateLh: c.estFuelLh,
    running: true,
    lastUpdated: Date.now(),
    location: 'Aus Stromerzeuger-Rechner'
  });
  localStorage.setItem('thw_betriebsstoff_tracker_v1', JSON.stringify(tracker));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys(['thw_betriebsstoff_tracker_v1']);
  alert(`"${stromState.neaName}" mit ${c.estFuelLh} l/h Verbrauch (ca. ${c.estRuntimeH} h Laufzeit) an den Betriebsstoffrechner übergeben!`);
};

window.logStromToEtb = function () {
  const c = calculatePhases();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Stromerzeuger',
      absender: 'Zugtrupp / FGr E',
      empfaenger: 'FüSt',
      text: `NEA-Lastprüfung (${stromState.neaName}): ${c.totalKva.toFixed(1)}/${c.kvaMax} kVA (${Math.round(c.loadPct)}%), L1=${Math.round(c.pcts.L1)}% / L2=${Math.round(c.pcts.L2)}% / L3=${Math.round(c.pcts.L3)}%, Schieflast ${Math.round(c.asymmetryPct)}%, Verbrauch ca. ${c.estFuelLh} l/h.`,
      kategorie: 'logistik',
      veranlassung: 'Phasenlast dokumentiert'
    });
  }
  alert('Phasenlast-Berechnung im ETB eingetragen!');
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(STROM_KEY)) initStromModul();
});
document.addEventListener('DOMContentLoaded', initStromModul);
