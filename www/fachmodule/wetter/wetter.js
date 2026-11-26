/**
 * wetter.js – Wettererfassung & Lagebedingungen am Einsatzort
 */
const WET_STORAGE_KEY = 'thw_wetter_logs_v1';
let wetLogs = [];

function escWet(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initWetterModul() {
  try {
    wetLogs = JSON.parse(localStorage.getItem(WET_STORAGE_KEY) || '[]') || [];
  } catch (e) {
    wetLogs = [];
  }
  renderWetterApp();
}

function saveWetLogs() {
  localStorage.setItem(WET_STORAGE_KEY, JSON.stringify(wetLogs));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

function renderWetterApp() {
  const root = document.getElementById('wetter-root');
  if (!root) return;

  const latest = wetLogs[0] || {};
  const warnCount = wetLogs.filter(w => w.warnstufe && w.warnstufe !== 'Keine Warnung').length;

  root.innerHTML = `
    <div class="wet-kpis">
      <div class="wet-kpi"><div class="wet-kpi-lbl">Aktuelle Temperatur</div><div class="wet-kpi-val">${latest.temp ? escWet(latest.temp) + ' °C' : '-'}</div></div>
      <div class="wet-kpi" style="border-left-color:#a78bfa;"><div class="wet-kpi-lbl">Wind / Ausbreitung</div><div class="wet-kpi-val">${latest.windDir ? escWet(latest.windDir) + ' · ' + escWet(latest.windBft || '') : '-'}</div></div>
      <div class="wet-kpi" style="border-left-color:#34d399;"><div class="wet-kpi-lbl">Pegel / Niederschlag</div><div class="wet-kpi-val">${latest.pegel ? escWet(latest.pegel) : (latest.niederschlag ? escWet(latest.niederschlag) : '-')}</div></div>
      <div class="wet-kpi" style="border-left-color:${warnCount > 0 ? '#ef4444' : '#10b981'};"><div class="wet-kpi-lbl">Warnlagen protokolliert</div><div class="wet-kpi-val" style="color:${warnCount > 0 ? '#f87171' : '#34d399'};">${warnCount}</div></div>
    </div>

    <div class="wet-grid">
      <div class="wet-panel">
        <h3 style="margin:0 0 12px 0; font-size:15px; color:#60a5fa;">Neue Wetter- / Lagebeobachtung</h3>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="wet-lbl">Temperatur (°C)</label>
              <input type="text" id="wet-in-temp" class="wet-inp" placeholder="z. B. 8.5">
            </div>
            <div>
              <label class="wet-lbl">Wetterlage</label>
              <select id="wet-in-lage" class="wet-inp">
                <option value="Dauerregen / Starkregen">Dauerregen / Starkregen</option>
                <option value="Leichter Regen / Schauer">Leichter Regen / Schauer</option>
                <option value="Bedeckt / Trocken">Bedeckt / Trocken</option>
                <option value="Klar / Sonnig">Klar / Sonnig</option>
                <option value="Sturm / Gewitter">Sturm / Gewitter</option>
                <option value="Frost / Glätte / Nebel">Frost / Glätte / Nebel</option>
              </select>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="wet-lbl">Windrichtung (aus)</label>
              <select id="wet-in-wdir" class="wet-inp">
                <option value="N">Nord (N)</option>
                <option value="NO">Nordost (NO)</option>
                <option value="O">Ost (O)</option>
                <option value="SO">Südost (SO)</option>
                <option value="S">Süd (S)</option>
                <option value="SW">Südwest (SW)</option>
                <option value="W">West (W)</option>
                <option value="NW">Nordwest (NW)</option>
              </select>
            </div>
            <div>
              <label class="wet-lbl">Windstärke (Bft / km/h)</label>
              <input type="text" id="wet-in-wbft" class="wet-inp" placeholder="z. B. 4 Bft (25 km/h)">
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="wet-lbl">Niederschlag</label>
              <input type="text" id="wet-in-regen" class="wet-inp" placeholder="z. B. 18 mm/h">
            </div>
            <div>
              <label class="wet-lbl">Gewässerpegel / Stand</label>
              <input type="text" id="wet-in-pegel" class="wet-inp" placeholder="z. B. 345 cm (steigend)">
            </div>
          </div>

          <div>
            <label class="wet-lbl">Amtliche Warnung / Hinweis</label>
            <select id="wet-in-warn" class="wet-inp">
              <option value="Keine Warnung">Keine Warnung</option>
              <option value="Markante Wetterwarnung">Markante Wetterwarnung</option>
              <option value="Unwetterwarnung">Unwetterwarnung</option>
              <option value="Hochwasser-Warnstufe">Hochwasser-Warnstufe</option>
            </select>
          </div>

          <div>
            <label class="wet-lbl">Auswirkung auf Einsatz / CBRN-Ausbreitung</label>
            <input type="text" id="wet-in-hinweis" class="wet-inp" placeholder="z. B. Ausbreitung Richtung Nordost, Pumpen auf Volllast">
          </div>

          <label style="display:flex; align-items:center; gap:6px; font-size:12px; color:#cbd5e1; cursor:pointer;">
            <input type="checkbox" id="wet-in-etb" checked>
            Meldung ins Einsatztagebuch (Fb Fü 2) übernehmen
          </label>

          <button type="button" class="btn-action" style="background:#10b981; color:#fff; padding:9px; font-weight:700;" onclick="addWetterEntry()">Beobachtung speichern</button>
        </div>
      </div>

      <div class="wet-panel">
        <h3 style="margin:0 0 12px 0; font-size:15px; color:#60a5fa;">Wetter- &amp; Pegelprotokoll (${wetLogs.length})</h3>
        <div class="wet-tbl-wrap">
          <table class="wet-tbl">
            <thead>
              <tr>
                <th>Zeit</th>
                <th>Lage &amp; Temp.</th>
                <th>Wind &amp; Pegel</th>
                <th>Warnung &amp; Hinweis</th>
                <th style="text-align:right;">Aktion</th>
              </tr>
            </thead>
            <tbody>
              ${wetLogs.length === 0
                ? `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">Noch keine Wetterdaten erfasst.</td></tr>`
                : wetLogs.map(w => `<tr>
                    <td><strong>${escWet(w.zeit)}</strong></td>
                    <td>
                      <div>${escWet(w.lage)}</div>
                      <div style="font-size:11.5px; color:#38bdf8; font-weight:700;">${w.temp ? escWet(w.temp) + ' °C' : ''} ${w.niederschlag ? '· ' + escWet(w.niederschlag) : ''}</div>
                    </td>
                    <td>
                      <div>Wind aus <strong>${escWet(w.windDir || '-')}</strong> ${escWet(w.windBft || '')}</div>
                      <div style="font-size:11.5px; color:var(--text-muted);">${w.pegel ? 'Pegel: ' + escWet(w.pegel) : ''}</div>
                    </td>
                    <td>
                      ${w.warnstufe && w.warnstufe !== 'Keine Warnung' ? `<div style="color:#f87171; font-weight:700;">${escWet(w.warnstufe)}</div>` : `<div style="color:#34d399; font-size:11.5px;">Keine Warnung</div>`}
                      <div style="font-size:11.5px; color:var(--text-muted);">${escWet(w.hinweis || '-')}</div>
                    </td>
                    <td style="text-align:right;">
                      <button type="button" class="btn-action btn-danger" style="padding:3px 8px;" onclick="deleteWetterEntry('${w.id}')">X</button>
                    </td>
                  </tr>`).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

window.addWetterEntry = function() {
  const temp = document.getElementById('wet-in-temp')?.value.trim() || '';
  const lage = document.getElementById('wet-in-lage')?.value || 'Bedeckt / Trocken';
  const windDir = document.getElementById('wet-in-wdir')?.value || '';
  const windBft = document.getElementById('wet-in-wbft')?.value.trim() || '';
  const niederschlag = document.getElementById('wet-in-regen')?.value.trim() || '';
  const pegel = document.getElementById('wet-in-pegel')?.value.trim() || '';
  const warnstufe = document.getElementById('wet-in-warn')?.value || 'Keine Warnung';
  const hinweis = document.getElementById('wet-in-hinweis')?.value.trim() || '';
  const logEtb = !!document.getElementById('wet-in-etb')?.checked;

  const nowStr = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  wetLogs.unshift({
    id: 'wet_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    zeit: nowStr,
    temp,
    lage,
    windDir,
    windBft,
    niederschlag,
    pegel,
    warnstufe,
    hinweis,
    _syncTs: Date.now()
  });
  saveWetLogs();

  if (logEtb && typeof addCentralEtbEntry === 'function') {
    const parts = [lage];
    if (temp) parts.push(`${temp} °C`);
    if (windDir || windBft) parts.push(`Wind aus ${windDir} ${windBft}`.trim());
    if (pegel) parts.push(`Pegel: ${pegel}`);
    if (warnstufe !== 'Keine Warnung') parts.push(`Warnung: ${warnstufe}`);
    if (hinweis) parts.push(hinweis);
    addCentralEtbEntry({
      quelle: 'Wettererfassung',
      text: `Wetter-/Lagemeldung: ${parts.join(' | ')}.`,
      veranlassung: 'Lage / Wetter'
    });
  }
  renderWetterApp();
};

window.deleteWetterEntry = function(id) {
  wetLogs = wetLogs.filter(x => String(x.id) !== String(id));
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(WET_STORAGE_KEY, id);
  saveWetLogs();
  renderWetterApp();
};

document.addEventListener('DOMContentLoaded', initWetterModul);
