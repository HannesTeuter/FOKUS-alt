/**
 * koordinaten.js – Präziser WGS84 <-> UTM <-> MGRS <-> DMS Koordinaten-Umrechner
 * + Direkte Übernahme als Schadenskonto (numeric ID!) oder Gefahrenzone + Sync
 */
const COORD_HIST_KEY = 'thw_coord_history_v1';

// WGS84 Ellipsoid-Konstanten
const WGS84_A = 6378137.0;
const WGS84_F = 1 / 298.257223563;
const WGS84_E2 = 2 * WGS84_F - WGS84_F * WGS84_F;
const WGS84_EP2 = WGS84_E2 / (1 - WGS84_E2);
const UTM_K0 = 0.9996;

const MGRS_LAT_BANDS = 'CDEFGHJKLMNPQRSTUVWX';
const SET_ORIGIN_COL_LETTERS = 'AJSAJS';
const SET_ORIGIN_ROW_LETTERS = 'AFAFAF';
const COL_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // 24 letters (no I, O)
const ROW_LETTERS = 'ABCDEFGHJKLMNPQRSTUV';     // 20 letters (no I, O, W, X, Y, Z)

let coordHistory = [];
let currentLat = 49.3536;
let currentLng = 8.1462;

function escC(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getUtmLatBand(lat) {
  if (lat < -80 || lat > 84) return '';
  if (lat >= 72) return 'X';
  const idx = Math.floor((lat + 80) / 8);
  return MGRS_LAT_BANDS[idx] || '';
}

function getUtmZone(lat, lng) {
  let zone = Math.floor((lng + 180) / 6) + 1;
  // Norwegen & Spitzbergen Sonderzonen
  if (lat >= 56 && lat < 64 && lng >= 3 && lng < 12) zone = 32;
  if (lat >= 72 && lat < 84) {
    if (lng >= 0 && lng < 9) zone = 31;
    else if (lng >= 9 && lng < 21) zone = 33;
    else if (lng >= 21 && lng < 33) zone = 35;
    else if (lng >= 33 && lng < 42) zone = 37;
  }
  return zone;
}

function wgs84ToUtm(lat, lng) {
  if (!isFinite(lat) || !isFinite(lng) || lat < -80 || lat > 84 || lng < -180 || lng > 180) return null;
  const zone = getUtmZone(lat, lng);
  const band = getUtmLatBand(lat);
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  const lngOriginRad = (((zone - 1) * 6 - 180 + 3) * Math.PI) / 180;

  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const tanLat = Math.tan(latRad);

  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinLat * sinLat);
  const T = tanLat * tanLat;
  const C = WGS84_EP2 * cosLat * cosLat;
  const A = cosLat * (lngRad - lngOriginRad);

  const e4 = WGS84_E2 * WGS84_E2;
  const e6 = e4 * WGS84_E2;
  const M = WGS84_A * (
    (1 - WGS84_E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * latRad -
    ((3 * WGS84_E2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * latRad) +
    ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * latRad) -
    ((35 * e6) / 3072) * Math.sin(6 * latRad)
  );

  const easting = UTM_K0 * N * (
    A +
    ((1 - T + C) * Math.pow(A, 3)) / 6 +
    ((5 - 18 * T + T * T + 72 * C - 58 * WGS84_EP2) * Math.pow(A, 5)) / 120
  ) + 500000.0;

  let northing = UTM_K0 * (
    M + N * tanLat * (
      (A * A) / 2 +
      ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
      ((61 - 58 * T + T * T + 600 * C - 330 * WGS84_EP2) * Math.pow(A, 6)) / 720
    )
  );
  if (lat < 0) northing += 10000000.0;

  return {
    zone,
    band,
    hemi: lat >= 0 ? 'N' : 'S',
    easting: Math.round(easting),
    northing: Math.round(northing)
  };
}

function utmToWgs84(zone, hemiOrBand, easting, northing) {
  const z = parseInt(zone, 10);
  const e = Number(easting);
  const nRaw = Number(northing);
  if (!isFinite(z) || z < 1 || z > 60 || !isFinite(e) || !isFinite(nRaw)) return null;

  const h = String(hemiOrBand || 'N').trim().toUpperCase();
  const isSouth = h === 'S' || (h.length === 1 && MGRS_LAT_BANDS.includes(h) && MGRS_LAT_BANDS.indexOf(h) < MGRS_LAT_BANDS.indexOf('N'));

  const x = e - 500000.0;
  const y = isSouth ? nRaw - 10000000.0 : nRaw;
  const e1 = (1 - Math.sqrt(1 - WGS84_E2)) / (1 + Math.sqrt(1 - WGS84_E2));
  const e4 = WGS84_E2 * WGS84_E2;
  const e6 = e4 * WGS84_E2;

  const M = y / UTM_K0;
  const mu = M / (WGS84_A * (1 - WGS84_E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));
  const phi1 = mu +
    ((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
    ((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu) +
    ((1097 * Math.pow(e1, 4)) / 512) * Math.sin(8 * mu);

  const sinP = Math.sin(phi1);
  const cosP = Math.cos(phi1);
  const tanP = Math.tan(phi1);
  const N1 = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinP * sinP);
  const T1 = tanP * tanP;
  const C1 = WGS84_EP2 * cosP * cosP;
  const R1 = (WGS84_A * (1 - WGS84_E2)) / Math.pow(1 - WGS84_E2 * sinP * sinP, 1.5);
  const D = x / (N1 * UTM_K0);

  const latRad = phi1 - ((N1 * tanP) / R1) * (
    (D * D) / 2 -
    ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * WGS84_EP2) * Math.pow(D, 4)) / 24 +
    ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * WGS84_EP2 - 3 * C1 * C1) * Math.pow(D, 6)) / 720
  );
  const lngOrigin = (z - 1) * 6 - 180 + 3;
  const lngRad = (
    D -
    ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6 +
    ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * WGS84_EP2 + 24 * T1 * T1) * Math.pow(D, 5)) / 120
  ) / cosP;

  const lat = (latRad * 180) / Math.PI;
  const lng = lngOrigin + (lngRad * 180) / Math.PI;
  if (!isFinite(lat) || !isFinite(lng)) return null;
  return { lat, lng };
}

function utmToMgrs(utm) {
  if (!utm) return '';
  const setIdx = ((utm.zone - 1) % 6);
  const colOrigin = COL_LETTERS.indexOf(SET_ORIGIN_COL_LETTERS[setIdx]);
  const rowOrigin = ROW_LETTERS.indexOf(SET_ORIGIN_ROW_LETTERS[setIdx]);

  const col100k = Math.floor(utm.easting / 100000);
  const row100k = Math.floor(utm.northing / 100000) % 20;

  const colLetter = COL_LETTERS[(colOrigin + col100k - 1 + 24) % 24];
  const rowLetter = ROW_LETTERS[(rowOrigin + row100k) % 20];

  const eRem = String(Math.floor(utm.easting % 100000)).padStart(5, '0');
  const nRem = String(Math.floor(utm.northing % 100000)).padStart(5, '0');
  return `${utm.zone}${utm.band} ${colLetter}${rowLetter} ${eRem} ${nRem}`;
}

function mgrsToWgs84(mgrsStr) {
  const clean = String(mgrsStr || '').toUpperCase().replace(/\s+/g, '');
  const m = clean.match(/^(\d{1,2})([C-HJ-NP-X])([A-HJ-NP-Z])([A-HJ-NP-V])(\d{2,10})$/);
  if (!m) return null;

  const zone = parseInt(m[1], 10);
  const band = m[2];
  const colL = m[3];
  const rowL = m[4];
  const digits = m[5];
  if (digits.length % 2 !== 0) return null;

  const half = digits.length / 2;
  const scale = Math.pow(10, 5 - half);
  const eLocal = parseInt(digits.slice(0, half), 10) * scale + (scale > 1 ? scale / 2 : 0);
  const nLocal = parseInt(digits.slice(half), 10) * scale + (scale > 1 ? scale / 2 : 0);

  const setIdx = (zone - 1) % 6;
  const colOrigin = COL_LETTERS.indexOf(SET_ORIGIN_COL_LETTERS[setIdx]);
  const rowOrigin = ROW_LETTERS.indexOf(SET_ORIGIN_ROW_LETTERS[setIdx]);
  const colPos = COL_LETTERS.indexOf(colL);
  const rowPos = ROW_LETTERS.indexOf(rowL);
  if (colPos < 0 || rowPos < 0) return null;

  let col100k = ((colPos - colOrigin + 24) % 24) + 1;
  if (col100k > 8) return null;
  const easting = col100k * 100000 + eLocal;

  // Min Northing für das Breitenband schätzen
  const bandIdx = MGRS_LAT_BANDS.indexOf(band);
  const minLat = -80 + bandIdx * 8;
  const approxMinN = (wgs84ToUtm(minLat, (zone - 1) * 6 - 180 + 3)?.northing || 0);
  const row100kBase = (rowPos - rowOrigin + 20) % 20;
  let northing = Math.floor(approxMinN / 2000000) * 2000000 + row100kBase * 100000 + nLocal;
  if (northing < approxMinN - 100000) northing += 2000000;

  return utmToWgs84(zone, band, easting, northing);
}

function decToDms(val, isLat) {
  const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
  const abs = Math.abs(val);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = ((mFloat - m) * 60).toFixed(2);
  return `${d}° ${String(m).padStart(2, '0')}' ${String(s).padStart(5, '0')}" ${dir}`;
}

function decToDdm(val, isLat) {
  const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
  const abs = Math.abs(val);
  const d = Math.floor(abs);
  const m = ((abs - d) * 60).toFixed(4);
  return `${d}° ${m}' ${dir}`;
}

function parseDmsString(str) {
  const s = String(str || '').trim().toUpperCase().replace(/,/g, '.');
  const parts = s.match(/([+-]?\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)?(?:\D+(\d+(?:\.\d+)?))?\s*([NSEWO])?/);
  if (!parts) return NaN;
  const deg = parseFloat(parts[1]);
  const min = parseFloat(parts[2] || '0');
  const sec = parseFloat(parts[3] || '0');
  const dir = parts[4] || '';
  let val = Math.abs(deg) + min / 60 + sec / 3600;
  if (deg < 0 || dir === 'S' || dir === 'W') val = -val;
  return val;
}

function initKoordinatenModul() {
  try {
    coordHistory = JSON.parse(localStorage.getItem(COORD_HIST_KEY) || '[]') || [];
  } catch (e) { coordHistory = []; }

  const active = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
  const sys = typeof getSystemSettings === 'function' ? getSystemSettings() : null;
  if (active && isFinite(Number(active.lat)) && isFinite(Number(active.lng))) {
    currentLat = Number(active.lat);
    currentLng = Number(active.lng);
  } else if (sys && isFinite(Number(sys.standardLat))) {
    currentLat = Number(sys.standardLat);
    currentLng = Number(sys.standardLng);
  }
  renderKoordinatenApp();
}

function saveCoordHistory() {
  localStorage.setItem(COORD_HIST_KEY, JSON.stringify(coordHistory));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([COORD_HIST_KEY]);
}

function renderKoordinatenApp() {
  const root = document.getElementById('koordinaten-root');
  if (!root) return;

  const utm = wgs84ToUtm(currentLat, currentLng);
  const mgrs = utm ? utmToMgrs(utm) : '-';
  const dmsLat = decToDms(currentLat, true);
  const dmsLng = decToDms(currentLng, false);
  const ddmStr = `${decToDdm(currentLat, true)}, ${decToDdm(currentLng, false)}`;

  root.innerHTML = `
    <div class="tool-kpis">
      <div class="tool-kpi" style="border-left-color:#3b82f6;">
        <div class="tool-kpi-lbl">WGS84 (Dezimalgrad)</div>
        <div class="tool-kpi-val tool-mono" style="font-size:17px;">${currentLat.toFixed(6)}, ${currentLng.toFixed(6)}</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#10b981;">
        <div class="tool-kpi-lbl">UTM (ETRS89 / WGS84)</div>
        <div class="tool-kpi-val tool-mono" style="font-size:17px;">${utm ? `${utm.zone}${utm.band} ${utm.easting} ${utm.northing}` : '-'}</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#f59e0b;">
        <div class="tool-kpi-lbl">MGRS / UTMREF (Bundeswehr / BOS)</div>
        <div class="tool-kpi-val tool-mono" style="font-size:17px;">${escC(mgrs)}</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#a855f7;">
        <div class="tool-kpi-lbl">Grad / Minuten / Sekunden</div>
        <div class="tool-kpi-val tool-mono" style="font-size:14.5px;">${escC(dmsLat)} · ${escC(dmsLng)}</div>
        <div class="tool-kpi-sub tool-mono">DDM: ${escC(ddmStr)}</div>
      </div>
    </div>

    <div class="tool-grid">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:12px;">
        <h3>1. Eingabeformat wählen &amp; umrechnen</h3>

        <div style="background:var(--bg-main,#0b111e); border:1px solid var(--border-color,#253654); border-radius:6px; padding:10px;">
          <label class="tool-lbl" style="color:#93c5fd;">Aus UTM (z. B. 32U 437950 5467220)</label>
          <div class="tool-row-3" style="margin-bottom:6px;">
            <input type="text" id="in-utm-zone" class="tool-inp tool-mono" value="${utm ? utm.zone + utm.band : '32U'}" placeholder="32U">
            <input type="number" id="in-utm-e" class="tool-inp tool-mono" value="${utm ? utm.easting : ''}" placeholder="Ostwert (E)">
            <input type="number" id="in-utm-n" class="tool-inp tool-mono" value="${utm ? utm.northing : ''}" placeholder="Nordwert (N)">
          </div>
          <button type="button" class="tool-btn tool-btn-primary tool-btn-sm" onclick="convertFromUtm()">UTM → GPS / MGRS berechnen</button>
        </div>

        <div style="background:var(--bg-main,#0b111e); border:1px solid var(--border-color,#253654); border-radius:6px; padding:10px;">
          <label class="tool-lbl" style="color:#fcd34d;">Aus MGRS / UTMREF (z. B. 32U MV 37950 67220)</label>
          <div style="display:flex; gap:6px;">
            <input type="text" id="in-mgrs" class="tool-inp tool-mono" value="${escC(mgrs)}" placeholder="32U MV 37950 67220">
            <button type="button" class="tool-btn tool-btn-warn tool-btn-sm" onclick="convertFromMgrs()">Umrechnen</button>
          </div>
        </div>

        <div style="background:var(--bg-main,#0b111e); border:1px solid var(--border-color,#253654); border-radius:6px; padding:10px;">
          <label class="tool-lbl" style="color:#6ee7b7;">Aus WGS84 Dezimalgrad oder DMS</label>
          <div class="tool-row-2" style="margin-bottom:6px;">
            <input type="text" id="in-lat" class="tool-inp tool-mono" value="${currentLat.toFixed(6)}" placeholder="Breite (Lat / DMS)">
            <input type="text" id="in-lng" class="tool-inp tool-mono" value="${currentLng.toFixed(6)}" placeholder="Länge (Lng / DMS)">
          </div>
          <button type="button" class="tool-btn tool-btn-success tool-btn-sm" onclick="convertFromLatLng()">GPS / DMS → UTM / MGRS</button>
        </div>

        <div id="coord-msg-box"></div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="tool-panel">
          <h3>2. Direktübergabe an Lagekarte, Gefahrenzone &amp; ETB</h3>
          <div class="tool-row-2" style="margin-bottom:8px;">
            <div>
              <label class="tool-lbl">Bezeichnung / Örtlichkeit / Adresse</label>
              <input type="text" id="coord-label" class="tool-inp" placeholder="z. B. Schadensstelle Brücke Nord">
            </div>
            <div>
              <label class="tool-lbl">Kurzlage / Hinweis (optional)</label>
              <input type="text" id="coord-lage" class="tool-inp" placeholder="z. B. Aus Leitstelle per UTM übermittelt">
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="tool-btn tool-btn-danger" onclick="createSchadenskontoFromCoord()">Als Schadenskonto auf Lagekarte setzen</button>
            <button type="button" class="tool-btn tool-btn-warn" onclick="openInHazardTool()">In Gefahrenzonen-Assistent öffnen</button>
            <button type="button" class="tool-btn tool-btn-primary" onclick="saveCoordToHistory()">In Punktliste merken</button>
            <button type="button" class="tool-btn tool-btn-ghost" onclick="copyAllCoordFormats()">Alle Formate kopieren</button>
          </div>
        </div>

        <div class="tool-panel">
          <h3>Gespeicherte Einsatz-Koordinaten (${coordHistory.length})</h3>
          <div class="tool-tbl-wrap">
            <table class="tool-tbl">
              <thead>
                <tr><th>Bezeichnung</th><th>WGS84</th><th>UTM</th><th>MGRS</th><th style="text-align:right;">Aktion</th></tr>
              </thead>
              <tbody>
                ${coordHistory.length === 0
                  ? '<tr><td colspan="5" style="text-align:center; padding:18px; color:var(--text-muted);">Noch keine Koordinatenpunkte gespeichert.</td></tr>'
                  : coordHistory.map(c => `
                    <tr>
                      <td><strong>${escC(c.label)}</strong><div style="font-size:11px; color:var(--text-muted);">${escC(c.time || '')}</div></td>
                      <td class="tool-mono">${Number(c.lat).toFixed(5)}, ${Number(c.lng).toFixed(5)}</td>
                      <td class="tool-mono">${escC(c.utm)}</td>
                      <td class="tool-mono">${escC(c.mgrs)}</td>
                      <td style="text-align:right; white-space:nowrap;">
                        <button type="button" class="tool-btn tool-btn-ghost tool-btn-sm" onclick="loadCoordItem('${escC(c.id)}')">Laden</button>
                        <button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deleteCoordItem('${escC(c.id)}')">X</button>
                      </td>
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

function showCoordMsg(type, txt) {
  const b = document.getElementById('coord-msg-box');
  if (!b) return;
  b.innerHTML = `<div class="tool-alert tool-alert-${type}">${escC(txt)}</div>`;
}

window.convertFromUtm = function () {
  const zRaw = (document.getElementById('in-utm-zone')?.value || '').trim().toUpperCase();
  const zm = zRaw.match(/^(\d{1,2})\s*([A-Z])?$/);
  const e = parseFloat(document.getElementById('in-utm-e')?.value);
  const n = parseFloat(document.getElementById('in-utm-n')?.value);
  if (!zm || !isFinite(e) || !isFinite(n)) {
    return showCoordMsg('err', 'Bitte gültige UTM-Zone (z. B. 32U), Ostwert und Nordwert eingeben.');
  }
  const res = utmToWgs84(zm[1], zm[2] || 'N', e, n);
  if (!res) return showCoordMsg('err', 'UTM-Koordinate liegt außerhalb des gültigen Bereichs.');
  currentLat = res.lat;
  currentLng = res.lng;
  renderKoordinatenApp();
  showCoordMsg('ok', `UTM erfolgreich umgerechnet: ${currentLat.toFixed(6)}, ${currentLng.toFixed(6)}`);
};

window.convertFromMgrs = function () {
  const raw = document.getElementById('in-mgrs')?.value || '';
  const res = mgrsToWgs84(raw);
  if (!res) return showCoordMsg('err', 'Ungültiges MGRS-Format. Beispiel: 32U MV 37950 67220 (gerade Stellenanzahl 2–10 Ziffern).');
  currentLat = res.lat;
  currentLng = res.lng;
  renderKoordinatenApp();
  showCoordMsg('ok', `MGRS erfolgreich umgerechnet: ${currentLat.toFixed(6)}, ${currentLng.toFixed(6)}`);
};

window.convertFromLatLng = function () {
  const latStr = document.getElementById('in-lat')?.value || '';
  const lngStr = document.getElementById('in-lng')?.value || '';
  const lat = /[°'"]/.test(latStr) ? parseDmsString(latStr) : parseFloat(latStr.replace(',', '.'));
  const lng = /[°'"]/.test(lngStr) ? parseDmsString(lngStr) : parseFloat(lngStr.replace(',', '.'));
  if (!isFinite(lat) || !isFinite(lng) || lat < -80 || lat > 84 || lng < -180 || lng > 180) {
    return showCoordMsg('err', 'Ungültige Breiten-/Längengrad-Angabe (Lat -80..84, Lng -180..180).');
  }
  currentLat = lat;
  currentLng = lng;
  renderKoordinatenApp();
  showCoordMsg('ok', 'WGS84 / DMS erfolgreich in UTM & MGRS umgerechnet.');
};

window.saveCoordToHistory = function () {
  const label = (document.getElementById('coord-label')?.value || '').trim() || `Koordinatenpunkt ${coordHistory.length + 1}`;
  const utm = wgs84ToUtm(currentLat, currentLng);
  coordHistory.unshift({
    id: 'coord_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    _syncTs: Date.now(),
    time: new Date().toTimeString().slice(0, 5) + ' Uhr',
    label,
    lat: Number(currentLat.toFixed(6)),
    lng: Number(currentLng.toFixed(6)),
    utm: utm ? `${utm.zone}${utm.band} ${utm.easting} ${utm.northing}` : '-',
    mgrs: utm ? utmToMgrs(utm) : '-'
  });
  saveCoordHistory();
  renderKoordinatenApp();
  showCoordMsg('ok', `Punkt "${label}" gespeichert (wird im Hotspot synchronisiert).`);
};

window.loadCoordItem = function (id) {
  const item = coordHistory.find(x => x.id === id);
  if (!item) return;
  currentLat = Number(item.lat);
  currentLng = Number(item.lng);
  renderKoordinatenApp();
  const lbl = document.getElementById('coord-label');
  if (lbl) lbl.value = item.label || '';
};

window.deleteCoordItem = function (id) {
  coordHistory = coordHistory.filter(x => x.id !== id);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(COORD_HIST_KEY, id);
  saveCoordHistory();
  renderKoordinatenApp();
};

window.createSchadenskontoFromCoord = function () {
  const ort = (document.getElementById('coord-label')?.value || '').trim() || `Koordinate ${currentLat.toFixed(5)}, ${currentLng.toFixed(5)}`;
  const lage = (document.getElementById('coord-lage')?.value || '').trim() || 'Über Koordinaten-Umrechner angelegt';
  const utm = wgs84ToUtm(currentLat, currentLng);
  const mgrs = utm ? utmToMgrs(utm) : '';

  let list = [];
  try { list = JSON.parse(localStorage.getItem('thw_schadensstellen') || '[]') || []; } catch (e) { list = []; }
  // WICHTIG: Numerische Integer-ID für 100 % Kompatibilität mit einsatz.js!
  const nextId = list.length > 0 ? Math.max(...list.map(x => Number(x.id) || 0)) + 1 : 1;
  const nr = String(list.length + 1);

  list.push({
    id: nextId,
    _syncTs: Date.now(),
    nr,
    ort,
    lage: `${lage} [MGRS: ${mgrs}]`,
    units: '',
    auftrag: '',
    lat: Number(currentLat.toFixed(5)),
    lng: Number(currentLng.toFixed(5)),
    locked: false
  });
  localStorage.setItem('thw_schadensstellen', JSON.stringify(list));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys(['thw_schadensstellen', 'thw_etb_master_v1']);

  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Koordinaten',
      absender: 'Zugtrupp',
      empfaenger: 'Lagekarte',
      text: `Schadenskonto SK ${nr} (${ort}) über Koordinaten-Umrechner gesetzt: WGS84 ${currentLat.toFixed(5)}, ${currentLng.toFixed(5)} | MGRS ${mgrs}`,
      kategorie: 'schaden',
      veranlassung: 'Auf Lagekarte markiert'
    });
  }
  showCoordMsg('ok', `Schadenskonto SK ${nr} ("${ort}") wurde auf der Lagekarte angelegt und ins ETB eingetragen!`);
};

window.openInHazardTool = function () {
  const lbl = encodeURIComponent((document.getElementById('coord-label')?.value || '').trim());
  window.location.href = `../gefahrenzonen/gefahrenzonen.html?lat=${currentLat.toFixed(6)}&lng=${currentLng.toFixed(6)}&name=${lbl}`;
};

window.copyAllCoordFormats = function () {
  const utm = wgs84ToUtm(currentLat, currentLng);
  const txt = [
    `WGS84: ${currentLat.toFixed(6)}, ${currentLng.toFixed(6)}`,
    `UTM:   ${utm ? `${utm.zone}${utm.band} ${utm.easting} ${utm.northing}` : '-'}`,
    `MGRS:  ${utm ? utmToMgrs(utm) : '-'}`,
    `DMS:   ${decToDms(currentLat, true)} | ${decToDms(currentLng, false)}`
  ].join('\n');
  navigator.clipboard.writeText(txt).then(() => showCoordMsg('ok', 'Alle Koordinatenformate in die Zwischenablage kopiert.'));
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(COORD_HIST_KEY)) initKoordinatenModul();
});
document.addEventListener('DOMContentLoaded', initKoordinatenModul);
