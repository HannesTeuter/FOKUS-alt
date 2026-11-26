/**
 * abstuertz.js – Trümmerlast- & Deckenabstützungs-Rechner (THW Bergung / EGS / ASH)
 * Hinweis: Überschlägige Einsatzabschätzung – ersetzt keinen Baufachberater (BaufB)!
 */
const ABSTUERTZ_KEY = 'thw_abstuertz_calc_v1';

const MATERIALS = [
  { id: 'stbeton', label: 'Stahlbeton (25 kN/m³)',             knM3: 25.0 },
  { id: 'beton',   label: 'Unbewehrter Beton (22 kN/m³)',       knM3: 22.0 },
  { id: 'ziegel',  label: 'Mauerwerk Vollziegel (18 kN/m³)',    knM3: 18.0 },
  { id: 'ks',      label: 'Kalksandstein-Mauerwerk (20 kN/m³)', knM3: 20.0 },
  { id: 'holz',    label: 'Nadelholz / Dachstuhl (6 kN/m³)',    knM3: 6.0  },
  { id: 'wasser',  label: 'Wasser / Löschwasser (10 kN/m³)',    knM3: 10.0 },
  { id: 'schlamm', label: 'Nasser Boden / Schlamm (19 kN/m³)',  knM3: 19.0 },
  { id: 'schnee',  label: 'Nassschnee schwer (4 kN/m³)',        knM3: 4.0  },
  { id: 'stahl',   label: 'Baustahl massiv (78,5 kN/m³)',       knM3: 78.5 }
];

const PROP_SYSTEMS = [
  { id: 'bau20', name: 'Baustütze Typ B/D (ca. 20 kN bis 3,0 m)',  baseKn: 20, maxH: 3.5 },
  { id: 'bau30', name: 'Schwerlast-Baustütze (ca. 30 kN bis 3,5 m)', baseKn: 30, maxH: 4.0 },
  { id: 'egs40', name: 'THW EGS-Stiel vertikal (ca. 40 kN)',       baseKn: 40, maxH: 5.0 },
  { id: 'kh10',  name: 'Kantholz 10×10 cm (C24, knickreduziert)',  baseKn: 35, maxH: 3.0, timber: 10 },
  { id: 'kh12',  name: 'Kantholz 12×12 cm (C24, knickreduziert)',  baseKn: 55, maxH: 3.8, timber: 12 },
  { id: 'kh14',  name: 'Kantholz 14×14 cm (C24, knickreduziert)',  baseKn: 75, maxH: 4.5, timber: 14 }
];

let abState = {
  areaM2: 36,
  roomLenM: 6,
  roomWidM: 6,
  heightM: 2.8,
  propSystem: 'bau20',
  safetyFactor: 1.4,
  layers: [
    { id: 'ly_1', matId: 'stbeton', label: 'Stahlbetondecke (20 cm)', thicknessM: 0.20, areaM2: 36 },
    { id: 'ly_2', matId: 'ziegel',  label: 'Trümmerschutt / Mauerwerk (15 cm)', thicknessM: 0.15, areaM2: 36 }
  ]
};

function escAb(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initAbstuertzModul() {
  try {
    const saved = JSON.parse(localStorage.getItem(ABSTUERTZ_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      abState = { ...abState, ...saved, layers: Array.isArray(saved.layers) ? saved.layers : abState.layers };
    }
  } catch (e) {}
  renderAbstuertzApp();
}

function saveAbState() {
  localStorage.setItem(ABSTUERTZ_KEY, JSON.stringify(abState));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([ABSTUERTZ_KEY]);
}

function calcAbstuertz() {
  const area = Math.max(1, (Number(abState.roomLenM) || 6) * (Number(abState.roomWidM) || 6));
  const h = Math.max(1.0, Number(abState.heightM) || 2.8);
  const sf = Math.max(1.0, Number(abState.safetyFactor) || 1.4);

  let rawKn = 0;
  (abState.layers || []).forEach(l => {
    const mat = MATERIALS.find(m => m.id === l.matId) || MATERIALS[0];
    const vol = Math.max(0, Number(l.areaM2) || 0) * Math.max(0, Number(l.thicknessM) || 0);
    rawKn += vol * mat.knM3;
  });
  const designKn = rawKn * sf;
  const designT = designKn / 9.81;
  const knPerM2 = designKn / area;

  const prop = PROP_SYSTEMS.find(p => p.id === abState.propSystem) || PROP_SYSTEMS[0];
  // Konservative Knicksicherheits-Abminderung bei größeren Stützhöhen > 2,5 m
  let effPropKn = prop.baseKn;
  if (h > 2.5) {
    const excess = h - 2.5;
    effPropKn = prop.baseKn * Math.max(0.4, 1 - excess * 0.22);
  }
  const minPropsByLoad = Math.max(4, Math.ceil(designKn / Math.max(2, effPropKn)));
  // Rasterabstand (bei Deckenabstützung typisch max. 1,5 - 2,0 m Stützenabstand)
  const cols = Math.max(2, Math.ceil((Number(abState.roomLenM) || 6) / 1.8) + 1);
  const rows = Math.max(2, Math.ceil((Number(abState.roomWidM) || 6) / 1.8) + 1);
  const minPropsByGrid = cols * rows;
  const recommendedProps = Math.max(minPropsByLoad, minPropsByGrid);
  const rasterM = Math.sqrt(area / recommendedProps);

  // Überschlägiger Holzbedarf: 2 Joche/Schwellen pro Stützenreihe + Stiele + 2 Keile pro Stütze
  const jochMeters = Math.ceil(rows * (Number(abState.roomLenM) || 6) * 2); // Oben Joch + unten Schwelle
  const stielMeters = Math.ceil(recommendedProps * h);
  const keileCount = recommendedProps * 2;
  const heightWarn = h > prop.maxH;

  return {
    area, h, rawKn, designKn, designT, knPerM2,
    prop, effPropKn, minPropsByLoad, recommendedProps, rasterM,
    jochMeters, stielMeters, keileCount, heightWarn
  };
}

function renderAbstuertzApp() {
  const root = document.getElementById('abstuertz-root');
  if (!root) return;
  const r = calcAbstuertz();

  root.innerHTML = `
    <div class="tool-alert tool-alert-warn" style="margin-top:0;">
      <strong>Fachhinweis:</strong> Dies ist nur eine Vorabschätzung für die Führungsebene. Bei einsturzgefährdeten Gebäuden ist zwingend ein <strong>THW-Baufachberater</strong> bzw. Statiker hinzuzuziehen!
    </div>

    <div class="tool-kpis">
      <div class="tool-kpi" style="border-left-color:#ef4444;">
        <div class="tool-kpi-lbl">Gesamtlast inkl. Sicherheit (${abState.safetyFactor}×)</div>
        <div class="tool-kpi-val">${r.designKn.toFixed(0)} kN (${r.designT.toFixed(1)} t)</div>
        <div class="tool-kpi-sub">Rohgewicht: ${r.rawKn.toFixed(0)} kN · ${r.knPerM2.toFixed(1)} kN/m²</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#3b82f6;">
        <div class="tool-kpi-lbl">Empfohlene Stützenanzahl</div>
        <div class="tool-kpi-val">${r.recommendedProps} Stützen</div>
        <div class="tool-kpi-sub">Last-Minimum: ${r.minPropsByLoad} · Eff. Tragkraft: ${r.effPropKn.toFixed(1)} kN/Stütze</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#10b981;">
        <div class="tool-kpi-lbl">Stützenraster (ca.)</div>
        <div class="tool-kpi-val">${r.rasterM.toFixed(2)} m × ${r.rasterM.toFixed(2)} m</div>
        <div class="tool-kpi-sub">Abstützfläche: ${r.area.toFixed(1)} m² · Höhe: ${r.h} m</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#f59e0b;">
        <div class="tool-kpi-lbl">Richtwert Holz / Keile</div>
        <div class="tool-kpi-val">${r.jochMeters} lfm Joch/Schwelle</div>
        <div class="tool-kpi-sub">${r.keileCount} Holzkeile · ${r.prop.timber ? r.stielMeters + ' lfm Stiele' : 'Stahl/EGS-Stützen'}</div>
      </div>
    </div>

    <div class="tool-grid">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>1. Raumgeometrie &amp; Stützsystem</h3>
        <div class="tool-row-3">
          <div><label class="tool-lbl">Länge (m)</label><input type="number" id="ab-len" class="tool-inp" step="0.5" min="1" value="${abState.roomLenM}" oninput="onAbBaseInput()"></div>
          <div><label class="tool-lbl">Breite (m)</label><input type="number" id="ab-wid" class="tool-inp" step="0.5" min="1" value="${abState.roomWidM}" oninput="onAbBaseInput()"></div>
          <div><label class="tool-lbl">Stützhöhe (m)</label><input type="number" id="ab-h" class="tool-inp" step="0.1" min="1" value="${abState.heightM}" oninput="onAbBaseInput()"></div>
        </div>
        <div class="tool-row-2">
          <div>
            <label class="tool-lbl">Stützsystem</label>
            <select id="ab-prop" class="tool-sel" onchange="onAbBaseInput()">
              ${PROP_SYSTEMS.map(p => `<option value="${p.id}" ${abState.propSystem === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="tool-lbl">Sicherheitsfaktor</label>
            <input type="number" id="ab-sf" class="tool-inp" step="0.05" min="1" max="2" value="${abState.safetyFactor}" oninput="onAbBaseInput()">
          </div>
        </div>
        ${r.heightWarn ? `<div class="tool-alert tool-alert-err"><strong>Höhenlimit überschritten!</strong> Die Raumhöhe (${r.h} m) übersteigt den Standardbereich des gewählten Stützsystems (${r.prop.maxH} m). Kreuzverband / EGS-Stützturm oder BaufB erforderlich!</div>` : ''}

        <hr style="border:0; border-top:1px solid var(--border-color); margin:4px 0;">
        <h3 style="margin-bottom:2px;">2. Lastschicht / Trümmer hinzufügen</h3>
        <div>
          <label class="tool-lbl">Baustoff / Material</label>
          <select id="ab-new-mat" class="tool-sel">
            ${MATERIALS.map(m => `<option value="${m.id}">${m.label}</option>`).join('')}
          </select>
        </div>
        <div class="tool-row-2">
          <div><label class="tool-lbl">Fläche (m²)</label><input type="number" id="ab-new-area" class="tool-inp" min="0.5" value="${r.area}"></div>
          <div><label class="tool-lbl">Dicke / Höhe (m)</label><input type="number" id="ab-new-thick" class="tool-inp" step="0.05" min="0.02" value="0.20"></div>
        </div>
        <button type="button" class="tool-btn tool-btn-success" onclick="addAbLayer()">+ Lastschicht hinzufügen</button>
      </div>

      <div class="tool-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;">
          <h3 style="margin:0;">Angesetzte Lastschichten (${(abState.layers || []).length})</h3>
          <button type="button" class="tool-btn tool-btn-primary tool-btn-sm" onclick="logAbToEtb()">Abschätzung ins ETB</button>
        </div>
        <div class="tool-tbl-wrap">
          <table class="tool-tbl">
            <thead><tr><th>Schicht / Material</th><th>Fläche × Dicke</th><th>Volumen</th><th>Gewicht (roh)</th><th style="text-align:right;">Aktion</th></tr></thead>
            <tbody>
              ${(abState.layers || []).length === 0
                ? '<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--text-muted);">Keine Lastschichten erfasst.</td></tr>'
                : (abState.layers || []).map(l => {
                    const mat = MATERIALS.find(m => m.id === l.matId) || MATERIALS[0];
                    const vol = (Number(l.areaM2) || 0) * (Number(l.thicknessM) || 0);
                    const kn = vol * mat.knM3;
                    return `
                      <tr>
                        <td><strong>${escAb(l.label || mat.label)}</strong></td>
                        <td class="tool-mono">${l.areaM2} m² × ${l.thicknessM} m</td>
                        <td class="tool-mono">${vol.toFixed(2)} m³</td>
                        <td class="tool-mono"><strong>${kn.toFixed(1)} kN</strong> (${(kn / 9.81).toFixed(1)} t)</td>
                        <td style="text-align:right;"><button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deleteAbLayer('${escAb(l.id)}')">X</button></td>
                      </tr>
                    `;
                  }).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

window.onAbBaseInput = function () {
  abState.roomLenM = parseFloat(document.getElementById('ab-len')?.value) || 6;
  abState.roomWidM = parseFloat(document.getElementById('ab-wid')?.value) || 6;
  abState.heightM = parseFloat(document.getElementById('ab-h')?.value) || 2.8;
  abState.propSystem = document.getElementById('ab-prop')?.value || 'bau20';
  abState.safetyFactor = parseFloat(document.getElementById('ab-sf')?.value) || 1.4;
  saveAbState();
  renderAbstuertzApp();
};

window.addAbLayer = function () {
  const matId = document.getElementById('ab-new-mat')?.value || 'stbeton';
  const mat = MATERIALS.find(m => m.id === matId) || MATERIALS[0];
  const areaM2 = parseFloat(document.getElementById('ab-new-area')?.value) || 1;
  const thicknessM = parseFloat(document.getElementById('ab-new-thick')?.value) || 0.2;
  abState.layers.push({
    id: 'ly_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    matId,
    label: `${mat.label.split(' (')[0]} (${Math.round(thicknessM * 100)} cm)`,
    areaM2,
    thicknessM
  });
  saveAbState();
  renderAbstuertzApp();
};

window.deleteAbLayer = function (id) {
  abState.layers = abState.layers.filter(x => x.id !== id);
  saveAbState();
  renderAbstuertzApp();
};

window.logAbToEtb = function () {
  const r = calcAbstuertz();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Abstütz-Rechner',
      absender: 'Zugtrupp / Bergung',
      empfaenger: 'FüSt / BaufB',
      text: `Abstütz-Vorabschätzung (${r.area.toFixed(1)} m², Höhe ${r.h} m): Bemessungslast ${r.designKn.toFixed(0)} kN (${r.designT.toFixed(1)} t). Empfehlung: ${r.recommendedProps}× ${r.prop.name} (Raster ca. ${r.rasterM.toFixed(2)} m), ca. ${r.jochMeters} lfm Joch/Schwelle, ${r.keileCount} Keile. Hinweis: BaufB erforderlich.`,
      kategorie: 'logistik',
      veranlassung: 'Abstützmaterial disponieren'
    });
  }
  alert('Abstütz-Abschätzung im ETB protokolliert!');
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(ABSTUERTZ_KEY)) initAbstuertzModul();
});
document.addEventListener('DOMContentLoaded', initAbstuertzModul);
