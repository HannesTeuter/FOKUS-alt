/**
 * greifzug.js – Greifzug-Zugkraftrechner (MZ 16 / MZ 32), Umlenkrollen & Anschlagmittel-Winkel
 */
const GREIFZUG_KEY = 'thw_greifzug_calc_v1';

const FRICTION_SURFACES = [
  { id: 'roll_asphalt', label: 'Rollendes Fahrzeug auf Asphalt / Beton (µ = 0,06)', mu: 0.06 },
  { id: 'roll_mud',     label: 'Rollendes Fahrzeug auf Wiese / Schotter (µ = 0,20)', mu: 0.20 },
  { id: 'slide_wood',   label: 'Gleiten: Stahl / Beton auf Holzbohlen (µ = 0,40)', mu: 0.40 },
  { id: 'slide_conc',   label: 'Gleiten: Beton auf Beton / Asphalt (µ = 0,65)', mu: 0.65 },
  { id: 'slide_earth',  label: 'Gleiten: Schweres Trümmerteil in Erde/Schlamm (µ = 0,85)', mu: 0.85 },
  { id: 'free_lift',    label: 'Senkrechtes Heben (freihängende Last)', mu: 1.0, pureLift: true }
];

const SLING_COLORS = [
  { color: 'Violett', hex: '#9333ea', wllT: 1.0 },
  { color: 'Grün',    hex: '#16a34a', wllT: 2.0 },
  { color: 'Gelb',    hex: '#eab308', wllT: 3.0 },
  { color: 'Grau',    hex: '#64748b', wllT: 4.0 },
  { color: 'Rot',     hex: '#dc2626', wllT: 5.0 },
  { color: 'Braun',   hex: '#92400e', wllT: 6.0 },
  { color: 'Blau',    hex: '#2563eb', wllT: 8.0 },
  { color: 'Orange',  hex: '#ea580c', wllT: 10.0 }
];

let gzState = {
  deviceKn: 16,     // 16 = MZ 16, 32 = MZ 32
  massKg: 3500,
  surface: 'slide_wood',
  slopeDeg: 15,
  safety: 1.25,
  pulleyRatio: 1,   // 1=Direktzug, 2=1 lose Rolle, 3=2 Rollen, 4=3 Rollen
  slingMassKg: 2500,
  slingLegs: 2,
  slingAngleBeta: 45 // Neigungswinkel β zur Senkrechten (0..60° erlaubt!)
};

function initGreifzugModul() {
  try {
    const saved = JSON.parse(localStorage.getItem(GREIFZUG_KEY) || 'null');
    if (saved && typeof saved === 'object') gzState = { ...gzState, ...saved };
  } catch (e) {}
  renderGreifzugApp();
}

function saveGzState() {
  localStorage.setItem(GREIFZUG_KEY, JSON.stringify(gzState));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([GREIFZUG_KEY]);
}

function calcGreifzug() {
  const g = 9.81;
  const m = Math.max(10, Number(gzState.massKg) || 1000);
  const weightKn = (m * g) / 1000;
  const surf = FRICTION_SURFACES.find(s => s.id === gzState.surface) || FRICTION_SURFACES[2];
  const alphaRad = (Math.min(90, Math.max(0, Number(gzState.slopeDeg) || 0)) * Math.PI) / 180;
  const safety = Math.max(1.0, Number(gzState.safety) || 1.25);

  // Zugkraft an der Last F_last = m*g*(sin α + µ*cos α) bzw. m*g beim freien Heben
  const rawLoadKn = surf.pureLift
    ? weightKn
    : weightKn * (Math.sin(alphaRad) + surf.mu * Math.cos(alphaRad));
  const reqLoadKn = rawLoadKn * safety;

  // Umlenkrollen-Wirkungsgrad: ~5% Reibungsverlust pro Umlenkrolle
  const ratio = Math.max(1, parseInt(gzState.pulleyRatio, 10) || 1);
  const pulleyEff = Math.pow(0.95, ratio - 1);
  const pullAtDeviceKn = reqLoadKn / (ratio * pulleyEff);
  const anchorForceKn = reqLoadKn + (ratio > 1 ? pullAtDeviceKn : 0);

  const devKn = Math.max(1, Number(gzState.deviceKn) || 16);
  const utilPct = (pullAtDeviceKn / devKn) * 100;
  const overload = pullAtDeviceKn > devKn;

  // Empfohlene Rollen-Untersetzung falls überlastet
  let recRatio = 1;
  while (recRatio < 6 && (reqLoadKn / (recRatio * Math.pow(0.95, recRatio - 1))) > devKn) recRatio++;

  // Teil B: Anschlagmittel (2-Strang / 4-Strang)
  const sm = Math.max(10, Number(gzState.slingMassKg) || 1000);
  const legs = parseInt(gzState.slingLegs, 10) || 2;
  const beta = Math.min(80, Math.max(0, Number(gzState.slingAngleBeta) || 0));
  const betaRad = (beta * Math.PI) / 180;
  // Bei 3-/4-Strang-Gehängen gelten nach DGUV Regel 109-017 nur 2 tragende Stränge (bzw. 3 bei symmetrisch starrer Last)!
  const effectiveLegs = legs >= 3 ? 2 : legs;
  const loadPerLegKg = (sm / effectiveLegs) / Math.max(0.1, Math.cos(betaRad));
  const loadPerLegT = loadPerLegKg / 1000;
  const angleForbidden = beta > 60;
  const recSling = SLING_COLORS.find(c => c.wllT >= loadPerLegT) || null;

  return {
    weightKn, rawLoadKn, reqLoadKn, pullAtDeviceKn, anchorForceKn,
    devKn, utilPct, overload, recRatio,
    effectiveLegs, beta, loadPerLegT, angleForbidden, recSling
  };
}

function renderGreifzugApp() {
  const root = document.getElementById('greifzug-root');
  if (!root) return;
  const r = calcGreifzug();

  root.innerHTML = `
    <div class="tool-kpis">
      <div class="tool-kpi" style="border-left-color:${r.overload ? '#ef4444' : '#10b981'};">
        <div class="tool-kpi-lbl">Zugkraft am Greifzug</div>
        <div class="tool-kpi-val">${r.pullAtDeviceKn.toFixed(1)} kN (${Math.round(r.utilPct)}%)</div>
        <div class="tool-kpi-sub">Nennkraft Gerät: ${r.devKn} kN (${(r.devKn / 10).toFixed(1)} t)</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#3b82f6;">
        <div class="tool-kpi-lbl">Erforderliche Kraft an Last</div>
        <div class="tool-kpi-val">${r.reqLoadKn.toFixed(1)} kN</div>
        <div class="tool-kpi-sub">inkl. Sicherheitsfaktor ${gzState.safety}×</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#f59e0b;">
        <div class="tool-kpi-lbl">Festpunkt- / Anschlagkraft (max.)</div>
        <div class="tool-kpi-val">${r.anchorForceKn.toFixed(1)} kN</div>
        <div class="tool-kpi-sub">Festpunkt entsprechend dimensionieren!</div>
      </div>
      <div class="tool-kpi" style="border-left-color:${r.angleForbidden ? '#ef4444' : '#a855f7'};">
        <div class="tool-kpi-lbl">Stranglast Anschlagmittel</div>
        <div class="tool-kpi-val">${r.loadPerLegT.toFixed(2)} t je Strang</div>
        <div class="tool-kpi-sub">bei β = ${r.beta}° (${r.effectiveLegs} tragende Stränge)</div>
      </div>
    </div>

    <div class="tool-grid-equal">
      <!-- PANEL A: GREIFZUG & UMLENKROLLEN -->
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>1. Greifzug &amp; Flaschenzug (Ziehen / Heben)</h3>
        <div class="tool-row-2">
          <div>
            <label class="tool-lbl">Zuggerät</label>
            <select id="gz-dev" class="tool-sel" onchange="onGzInput()">
              <option value="16" ${gzState.deviceKn == 16 ? 'selected' : ''}>Greifzug MZ 16 (16 kN / 1,6 t)</option>
              <option value="32" ${gzState.deviceKn == 32 ? 'selected' : ''}>Greifzug MZ 32 (32 kN / 3,2 t)</option>
              <option value="50" ${gzState.deviceKn == 50 ? 'selected' : ''}>Seilwinde GKW (50 kN / 5,0 t)</option>
            </select>
          </div>
          <div>
            <label class="tool-lbl">Masse der Last (kg)</label>
            <input type="number" id="gz-mass" class="tool-inp" min="50" step="100" value="${gzState.massKg}" oninput="onGzInput()">
          </div>
        </div>
        <div>
          <label class="tool-lbl">Untergrund / Reibung</label>
          <select id="gz-surf" class="tool-sel" onchange="onGzInput()">
            ${FRICTION_SURFACES.map(s => `<option value="${s.id}" ${gzState.surface === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
          </select>
        </div>
        <div class="tool-row-3">
          <div><label class="tool-lbl">Hangneigung (°)</label><input type="number" id="gz-slope" class="tool-inp" min="0" max="90" value="${gzState.slopeDeg}" oninput="onGzInput()"></div>
          <div><label class="tool-lbl">Sicherheitsfaktor</label><input type="number" id="gz-safe" class="tool-inp" step="0.05" min="1" max="2" value="${gzState.safety}" oninput="onGzInput()"></div>
          <div>
            <label class="tool-lbl">Umlenkrollen</label>
            <select id="gz-ratio" class="tool-sel" onchange="onGzInput()">
              <option value="1" ${gzState.pulleyRatio == 1 ? 'selected' : ''}>1:1 (Direktzug)</option>
              <option value="2" ${gzState.pulleyRatio == 2 ? 'selected' : ''}>2:1 (1 lose Rolle)</option>
              <option value="3" ${gzState.pulleyRatio == 3 ? 'selected' : ''}>3:1 (2 Rollen)</option>
              <option value="4" ${gzState.pulleyRatio == 4 ? 'selected' : ''}>4:1 (3 Rollen)</option>
            </select>
          </div>
        </div>

        ${r.overload
          ? `<div class="tool-alert tool-alert-err"><strong>ÜBERLAST (${r.pullAtDeviceKn.toFixed(1)} kN &gt; ${r.devKn} kN) – SCHERSTIFT-BRUCH!</strong> Mindestens Untersetzung <strong>${r.recRatio}:1</strong> (mit ${r.recRatio - 1} Umlenkrolle(n)) oder stärkeres Zuggerät verwenden!</div>`
          : `<div class="tool-alert tool-alert-ok"><strong>Zugaufbau zulässig.</strong> Auslastung am Gerät: ${Math.round(r.utilPct)} % (${r.pullAtDeviceKn.toFixed(1)} kN von ${r.devKn} kN). Festpunkt muss mind. <strong>${r.anchorForceKn.toFixed(1)} kN</strong> halten.</div>`
        }
        <button type="button" class="tool-btn tool-btn-primary" onclick="logGzToEtb()">Zugberechnung im ETB protokollieren</button>
      </div>

      <!-- PANEL B: ANSCHLAGMITTEL & NEIGUNGSWINKEL -->
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>2. Anschlagmittel &amp; Neigungswinkel β (DGUV / THW)</h3>
        <div class="tool-row-3">
          <div><label class="tool-lbl">Anzuhängende Last (kg)</label><input type="number" id="sl-mass" class="tool-inp" min="50" step="100" value="${gzState.slingMassKg}" oninput="onGzInput()"></div>
          <div>
            <label class="tool-lbl">Stranganzahl</label>
            <select id="sl-legs" class="tool-sel" onchange="onGzInput()">
              <option value="1" ${gzState.slingLegs == 1 ? 'selected' : ''}>1-Strang (direkt)</option>
              <option value="2" ${gzState.slingLegs == 2 ? 'selected' : ''}>2-Strang-Gehänge</option>
              <option value="4" ${gzState.slingLegs == 4 ? 'selected' : ''}>4-Strang (2 tragend!)</option>
            </select>
          </div>
          <div><label class="tool-lbl">Neigungswinkel β (°)</label><input type="number" id="sl-beta" class="tool-inp" min="0" max="80" value="${gzState.slingAngleBeta}" oninput="onGzInput()"></div>
        </div>

        ${r.angleForbidden
          ? `<div class="tool-alert tool-alert-err"><strong>VERBOTENER NEIGUNGSWINKEL (β = ${r.beta}° &gt; 60°)!</strong> Laut DGUV / THW-Ausbildung darf der Neigungswinkel β 60° (Spreizwinkel 120°) niemals überschreiten! Längere Anschlagmittel oder Traverse einsetzen.</div>`
          : `<div class="tool-alert tool-alert-ok"><strong>Zulässiger Neigungswinkel (β = ${r.beta}°).</strong> Belastung je tragendem Strang: <strong>${r.loadPerLegT.toFixed(2)} t</strong>.${r.recSling ? ` Empfohlene Rundschlinge (einfach direkt): <span class="tool-badge" style="background:${r.recSling.hex}; color:#fff;">${r.recSling.color} (${r.recSling.wllT} t WLL)</span>` : ' Benötigt Schwerlast-Gehänge (> 10 t)!'}</div>`
        }

        <div class="tool-tbl-wrap">
          <table class="tool-tbl">
            <thead><tr><th>Farbe Rundschlinge</th><th>WLL direkt (1:1)</th><th>Geschnürt (0,8×)</th><th>U-Form (2,0×)</th><th>Eignung</th></tr></thead>
            <tbody>
              ${SLING_COLORS.map(c => {
                const ok = !r.angleForbidden && c.wllT >= r.loadPerLegT;
                return `
                  <tr>
                    <td><span class="tool-badge" style="background:${c.hex}; color:#fff;">${c.color}</span></td>
                    <td class="tool-mono">${c.wllT.toFixed(1)} t</td>
                    <td class="tool-mono">${(c.wllT * 0.8).toFixed(1)} t</td>
                    <td class="tool-mono">${(c.wllT * 2).toFixed(1)} t</td>
                    <td style="color:${ok ? '#34d399' : '#64748b'}; font-weight:700;">${ok ? 'Ausreichend' : 'Zu schwach'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

window.onGzInput = function () {
  gzState.deviceKn = parseFloat(document.getElementById('gz-dev')?.value) || 16;
  gzState.massKg = parseFloat(document.getElementById('gz-mass')?.value) || 1000;
  gzState.surface = document.getElementById('gz-surf')?.value || 'slide_wood';
  gzState.slopeDeg = parseFloat(document.getElementById('gz-slope')?.value) || 0;
  gzState.safety = parseFloat(document.getElementById('gz-safe')?.value) || 1.25;
  gzState.pulleyRatio = parseInt(document.getElementById('gz-ratio')?.value, 10) || 1;
  gzState.slingMassKg = parseFloat(document.getElementById('sl-mass')?.value) || 1000;
  gzState.slingLegs = parseInt(document.getElementById('sl-legs')?.value, 10) || 2;
  gzState.slingAngleBeta = parseFloat(document.getElementById('sl-beta')?.value) || 45;
  saveGzState();
  renderGreifzugApp();
};

window.logGzToEtb = function () {
  const r = calcGreifzug();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Greifzug/Anschlag',
      absender: 'Zugtrupp / Bergung',
      empfaenger: 'FüSt',
      text: `Zugkraftberechnung (${gzState.massKg} kg, Neigung ${gzState.slopeDeg}°, Untersetzung ${gzState.pulleyRatio}:1): Last ${r.reqLoadKn.toFixed(1)} kN, Kraft am Gerät ${r.pullAtDeviceKn.toFixed(1)} kN (Gerät ${r.devKn} kN), Festpunkt ≥ ${r.anchorForceKn.toFixed(1)} kN.`,
      kategorie: 'vorkommnis',
      veranlassung: r.overload ? 'Umlenkrollen erforderlich!' : 'Zugaufbau freigegeben'
    });
  }
  alert('Greifzug-Berechnung ins ETB übernommen!');
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(GREIFZUG_KEY)) initGreifzugModul();
});
document.addEventListener('DOMContentLoaded', initGreifzugModul);
