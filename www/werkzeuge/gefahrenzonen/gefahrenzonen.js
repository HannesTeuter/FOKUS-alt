/**
 * gefahrenzonen.js – Gefahrenzonen- & Wind-Assistent (3 Kreise + Ausbreitungskeil auf Lagekarte)
 * Synchronisiert thw_gefahrenzonen_v1 direkt über den Hotspot auf alle Lagekarten (hazard_map_overlay.js)
 */
const HAZARD_KEY = 'thw_gefahrenzonen_v1';

const WIND_DIRS = [
  { code: 'N', deg: 0 },   { code: 'NO', deg: 45 },
  { code: 'O', deg: 90 },  { code: 'SO', deg: 135 },
  { code: 'S', deg: 180 }, { code: 'SW', deg: 225 },
  { code: 'W', deg: 270 }, { code: 'NW', deg: 315 }
];

const ZONE_PRESETS = [
  { label: 'GAMS Standard (50 / 100 / 300 m)',      r1: 50,  r2: 100, r3: 300 },
  { label: 'Flüssiggas / Brand (100 / 300 / 600 m)', r1: 100, r2: 300, r3: 600 },
  { label: 'Toxisches Gas / Chlor (150 / 500 / 1000 m)', r1: 150, r2: 500, r3: 1000 },
  { label: 'Trümmer / Einsturz (30 / 60 / 120 m)',  r1: 30,  r2: 60,  r3: 120 }
];

let hazardZones = [];

function escHz(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initGefahrenzonenModul() {
  try { hazardZones = JSON.parse(localStorage.getItem(HAZARD_KEY) || '[]') || []; } catch (e) { hazardZones = []; }
  renderGefahrenzonenApp();
}

function saveHazardZones() {
  localStorage.setItem(HAZARD_KEY, JSON.stringify(hazardZones));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([HAZARD_KEY]);
}

function getLatestWeatherWind() {
  try {
    const logs = JSON.parse(localStorage.getItem('thw_wetter_logs_v1') || '[]') || [];
    if (logs[0]) {
      return {
        windDir: logs[0].windDir || 'W',
        windSpeed: logs[0].windBft || ''
      };
    }
  } catch (e) {}
  return { windDir: 'W', windSpeed: '3 Bft' };
}

function getMissionDefaultCoords() {
  const params = new URLSearchParams(window.location.search);
  const pLat = parseFloat(params.get('lat'));
  const pLng = parseFloat(params.get('lng'));
  const pName = params.get('name') || '';
  if (isFinite(pLat) && isFinite(pLng)) return { lat: pLat, lng: pLng, name: pName };

  const active = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
  if (active && isFinite(Number(active.lat)) && isFinite(Number(active.lng))) {
    return { lat: Number(active.lat), lng: Number(active.lng), name: active.ort || '' };
  }
  const sys = typeof getSystemSettings === 'function' ? getSystemSettings() : null;
  return { lat: Number(sys?.standardLat) || 49.3536, lng: Number(sys?.standardLng) || 8.1462, name: '' };
}

function renderWindSvg(r1, r2, r3, windDeg) {
  const maxR = Math.max(10, r3);
  const px3 = 105;
  const px2 = Math.max(14, (r2 / maxR) * px3);
  const px1 = Math.max(8, (r1 / maxR) * px3);
  const downwind = (windDeg + 180) % 360;
  // Plume sector in SVG coords (0 deg = up/North)
  const radA = ((downwind - 22 - 90) * Math.PI) / 180;
  const radB = ((downwind + 22 - 90) * Math.PI) / 180;
  const len = 122;
  const cx = 140, cy = 140;
  const x1 = cx + Math.cos(radA) * len;
  const y1 = cy + Math.sin(radA) * len;
  const x2 = cx + Math.cos(radB) * len;
  const y2 = cy + Math.sin(radB) * len;
  const radM = ((downwind - 90) * Math.PI) / 180;
  const xm = cx + Math.cos(radM) * 90;
  const ym = cy + Math.sin(radM) * 90;

  return `
    <svg viewBox="0 0 280 280" style="width:100%; max-width:280px; display:block; margin:0 auto; background:#0b111e; border-radius:8px; border:1px solid #253654;">
      <text x="140" y="16" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="800">N</text>
      <text x="266" y="144" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="800">O</text>
      <text x="140" y="274" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="800">S</text>
      <text x="14" y="144" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="800">W</text>

      <circle cx="${cx}" cy="${cy}" r="${px3}" fill="rgba(234,179,8,0.12)" stroke="#eab308" stroke-width="2" stroke-dasharray="5,4"/>
      <circle cx="${cx}" cy="${cy}" r="${px2}" fill="rgba(249,115,22,0.18)" stroke="#f97316" stroke-width="2"/>
      <circle cx="${cx}" cy="${cy}" r="${px1}" fill="rgba(239,68,68,0.32)" stroke="#ef4444" stroke-width="2.5"/>

      <path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${len} ${len} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z"
            fill="rgba(168,85,247,0.28)" stroke="#a855f7" stroke-width="2" stroke-dasharray="4,3"/>
      <line x1="${cx}" y1="${cy}" x2="${xm.toFixed(1)}" y2="${ym.toFixed(1)}" stroke="#c084fc" stroke-width="3"/>
      <circle cx="${cx}" cy="${cy}" r="4" fill="#fff"/>
    </svg>
  `;
}

function renderGefahrenzonenApp() {
  const root = document.getElementById('gefahrenzonen-root');
  if (!root) return;
  const def = getMissionDefaultCoords();
  const wind = getLatestWeatherWind();
  let skList = [];
  try { skList = JSON.parse(localStorage.getItem('thw_schadensstellen') || '[]') || []; } catch (e) {}

  root.innerHTML = `
    <div class="tool-grid">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>Neue Gefahrenzone auf Lagekarte anlegen</h3>

        ${skList.length > 0 ? `
          <div>
            <label class="tool-lbl">Position von bestehendem Schadenskonto übernehmen</label>
            <select id="hz-sk-pick" class="tool-sel" onchange="pickSchadenskontoCoords()">
              <option value="">-- Optional Schadenskonto wählen --</option>
              ${skList.filter(s => s.lat && s.lng).map(s => `<option value="${s.lat},${s.lng}|SK ${escHz(s.nr)} ${escHz(s.ort)}">SK ${escHz(s.nr)} – ${escHz(s.ort)}</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div class="tool-row-2">
          <div><label class="tool-lbl">Bezeichnung *</label><input type="text" id="hz-name" class="tool-inp" value="${escHz(def.name || 'Gefahrgut-Austritt')}" placeholder="z. B. Kesselwagen Nord"></div>
          <div><label class="tool-lbl">Stoff / UN-Nr. (optional)</label><input type="text" id="hz-stoff" class="tool-inp" placeholder="z. B. UN 1017 Chlor"></div>
        </div>

        <div class="tool-row-2">
          <div><label class="tool-lbl">Breite (Lat)</label><input type="number" id="hz-lat" class="tool-inp tool-mono" step="0.00001" value="${def.lat.toFixed(5)}"></div>
          <div><label class="tool-lbl">Länge (Lng)</label><input type="number" id="hz-lng" class="tool-inp tool-mono" step="0.00001" value="${def.lng.toFixed(5)}"></div>
        </div>

        <div style="display:flex; gap:4px; flex-wrap:wrap;">
          ${ZONE_PRESETS.map((p, idx) => `<button type="button" class="tool-btn tool-btn-ghost tool-btn-sm" onclick="applyHazardPreset(${idx})">${p.label}</button>`).join('')}
        </div>

        <div class="tool-row-3">
          <div><label class="tool-lbl" style="color:#f87171;">Gefahr Rot (m)</label><input type="number" id="hz-r1" class="tool-inp" min="5" value="50" oninput="updateHazardPreview()"></div>
          <div><label class="tool-lbl" style="color:#fb923c;">Dekon Orange (m)</label><input type="number" id="hz-r2" class="tool-inp" min="10" value="100" oninput="updateHazardPreview()"></div>
          <div><label class="tool-lbl" style="color:#facc15;">Absperr. Gelb (m)</label><input type="number" id="hz-r3" class="tool-inp" min="20" value="300" oninput="updateHazardPreview()"></div>
        </div>

        <div class="tool-row-2">
          <div>
            <label class="tool-lbl">Windrichtung (weht AUS)</label>
            <select id="hz-wdir" class="tool-sel" onchange="updateHazardPreview()">
              ${WIND_DIRS.map(w => `<option value="${w.code}" ${wind.windDir === w.code ? 'selected' : ''}>Aus ${w.code} (${w.deg}° → zieht ${(w.deg + 180) % 360}°)</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="tool-lbl">Windstärke (aus Wettermodul)</label>
            <input type="text" id="hz-wspeed" class="tool-inp" value="${escHz(wind.windSpeed)}" placeholder="z. B. 4 Bft">
          </div>
        </div>

        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="tool-btn tool-btn-danger" style="flex:1;" onclick="createHazardZone()">Auf Lagekarte zeichnen &amp; ins ETB</button>
          <button type="button" class="tool-btn tool-btn-ghost" onclick="reloadWindFromWetter()">Wind aus Wetter laden</button>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="tool-panel">
          <h3>Vorschau (3 Schutzzonen + Wind-Ausbreitungssektor)</h3>
          <div id="hz-preview-box"></div>
        </div>

        <div class="tool-panel">
          <h3>Aktive Gefahrenzonen auf der Lagekarte (${hazardZones.length})</h3>
          <div class="tool-tbl-wrap">
            <table class="tool-tbl">
              <thead><tr><th>Sichtbar</th><th>Zone / Stoff</th><th>Radien (R/O/G)</th><th>Wind</th><th style="text-align:right;">Aktion</th></tr></thead>
              <tbody>
                ${hazardZones.length === 0
                  ? '<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--text-muted);">Noch keine Gefahrenzonen auf der Lagekarte.</td></tr>'
                  : hazardZones.map(z => `
                    <tr>
                      <td><input type="checkbox" ${z.active !== false ? 'checked' : ''} onchange="toggleHazardActive('${escHz(z.id)}', this.checked)"></td>
                      <td><strong>${escHz(z.name)}</strong><div style="font-size:11px; color:var(--text-muted);">${escHz(z.stoff || '')} (${Number(z.lat).toFixed(4)}, ${Number(z.lng).toFixed(4)})</div></td>
                      <td class="tool-mono">${z.r1} / ${z.r2} / ${z.r3} m</td>
                      <td class="tool-mono">aus ${escHz(z.windDir)} (${escHz(z.windSpeed || '-')})</td>
                      <td style="text-align:right;"><button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deleteHazardZone('${escHz(z.id)}')">X</button></td>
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
  updateHazardPreview();
}

window.pickSchadenskontoCoords = function () {
  const val = document.getElementById('hz-sk-pick')?.value || '';
  if (!val) return;
  const [coords, title] = val.split('|');
  const [lat, lng] = coords.split(',');
  if (lat && lng) {
    document.getElementById('hz-lat').value = Number(lat).toFixed(5);
    document.getElementById('hz-lng').value = Number(lng).toFixed(5);
  }
  if (title) document.getElementById('hz-name').value = title;
};

window.applyHazardPreset = function (idx) {
  const p = ZONE_PRESETS[idx];
  if (!p) return;
  document.getElementById('hz-r1').value = p.r1;
  document.getElementById('hz-r2').value = p.r2;
  document.getElementById('hz-r3').value = p.r3;
  updateHazardPreview();
};

window.reloadWindFromWetter = function () {
  const w = getLatestWeatherWind();
  const sel = document.getElementById('hz-wdir');
  if (sel) sel.value = w.windDir;
  const spd = document.getElementById('hz-wspeed');
  if (spd) spd.value = w.windSpeed;
  updateHazardPreview();
};

window.updateHazardPreview = function () {
  const box = document.getElementById('hz-preview-box');
  if (!box) return;
  const r1 = parseFloat(document.getElementById('hz-r1')?.value) || 50;
  const r2 = parseFloat(document.getElementById('hz-r2')?.value) || 100;
  const r3 = parseFloat(document.getElementById('hz-r3')?.value) || 300;
  const wCode = document.getElementById('hz-wdir')?.value || 'W';
  const wObj = WIND_DIRS.find(x => x.code === wCode) || WIND_DIRS[6];
  const downwind = (wObj.deg + 180) % 360;
  box.innerHTML = `
    ${renderWindSvg(r1, r2, r3, wObj.deg)}
    <div style="text-align:center; font-size:12px; color:#cbd5e1; margin-top:8px;">
      Wind aus <strong>${wCode} (${wObj.deg}°)</strong> → Gefährdungs- &amp; Ausbreitungsrichtung: <strong style="color:#c084fc;">${downwind}°</strong> (Anfahrt nur aus Windrichtung ${wCode}!)
    </div>
  `;
};

window.createHazardZone = function () {
  const name = (document.getElementById('hz-name')?.value || '').trim();
  const stoff = (document.getElementById('hz-stoff')?.value || '').trim();
  const lat = parseFloat(document.getElementById('hz-lat')?.value);
  const lng = parseFloat(document.getElementById('hz-lng')?.value);
  const r1 = Math.max(5, parseFloat(document.getElementById('hz-r1')?.value) || 50);
  const r2 = Math.max(r1, parseFloat(document.getElementById('hz-r2')?.value) || 100);
  const r3 = Math.max(r2, parseFloat(document.getElementById('hz-r3')?.value) || 300);
  const windDir = document.getElementById('hz-wdir')?.value || 'W';
  const windObj = WIND_DIRS.find(x => x.code === windDir) || WIND_DIRS[6];
  const windSpeed = (document.getElementById('hz-wspeed')?.value || '').trim();

  if (!name || !isFinite(lat) || !isFinite(lng)) return alert('Bitte Bezeichnung und gültige Koordinaten (Lat/Lng) angeben.');

  hazardZones.unshift({
    id: 'hz_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    _syncTs: Date.now(),
    active: true,
    name, stoff, lat, lng, r1, r2, r3,
    windDir, windDeg: windObj.deg, windSpeed,
    plumeLen: Math.round(r3 * 1.25)
  });
  saveHazardZones();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Gefahrenzonen',
      absender: 'Zugtrupp',
      empfaenger: 'Alle Kräfte / Lagekarte',
      text: `Gefahrenzone "${name}"${stoff ? ' (' + stoff + ')' : ''} auf Lagekarte eingerichtet: Gefahr ${r1} m, Dekon ${r2} m, Absperrung ${r3} m. Wind aus ${windDir} (${windSpeed || '-'}) – Anfahrt nur mit dem Wind!`,
      kategorie: 'warnung',
      veranlassung: 'Absperrgrenzen & Windrichtung beachten'
    });
  }
  renderGefahrenzonenApp();
  alert('Gefahrenzone gespeichert! Sie wird ab sofort auf allen Lagekarten (inkl. verbundener Tablets) live angezeigt.');
};

window.toggleHazardActive = function (id, active) {
  const z = hazardZones.find(x => x.id === id);
  if (z) { z.active = Boolean(active); z._syncTs = Date.now(); }
  saveHazardZones();
  renderGefahrenzonenApp();
};

window.deleteHazardZone = function (id) {
  hazardZones = hazardZones.filter(x => x.id !== id);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(HAZARD_KEY, id);
  saveHazardZones();
  renderGefahrenzonenApp();
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(HAZARD_KEY)) initGefahrenzonenModul();
});
document.addEventListener('DOMContentLoaded', initGefahrenzonenModul);
