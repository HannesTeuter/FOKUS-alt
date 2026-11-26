/**
 * marsch.js – Marschverband- & Kolonnenrechner (THW-DV / Marschberechnung)
 */
const MARSCH_KEY = 'thw_marsch_plans_v1';
let marschPlans = [];

function escMa(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initMarschModul() {
  try { marschPlans = JSON.parse(localStorage.getItem(MARSCH_KEY) || '[]') || []; } catch (e) { marschPlans = []; }
  renderMarschApp();
}

function saveMarschPlans() {
  localStorage.setItem(MARSCH_KEY, JSON.stringify(marschPlans));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([MARSCH_KEY, 'thw_etb_master_v1']);
}

function computeMarsch() {
  const title = (document.getElementById('ma-title')?.value || 'Verlegung TZ / Fachzug').trim();
  const count = Math.max(1, parseInt(document.getElementById('ma-count')?.value, 10) || 6);
  const vehLen = Math.max(4, parseFloat(document.getElementById('ma-vlen')?.value) || 9.5);
  const gap = Math.max(10, parseFloat(document.getElementById('ma-gap')?.value) || 50);
  const speed = Math.max(10, parseFloat(document.getElementById('ma-speed')?.value) || 60);
  const distKm = Math.max(1, parseFloat(document.getElementById('ma-dist')?.value) || 180);
  const stopEveryKm = Math.max(50, parseFloat(document.getElementById('ma-stop-km')?.value) || 150);
  const stopMin = Math.max(0, parseInt(document.getElementById('ma-stop-min')?.value, 10) || 30);
  const avgFuel100 = Math.max(5, parseFloat(document.getElementById('ma-fuel')?.value) || 26);
  const startStr = document.getElementById('ma-start')?.value || new Date().toTimeString().slice(0, 5);

  // Marschlänge in Metern: N * FzgLänge + (N - 1) * Abstand
  const colLenM = Math.round(count * vehLen + Math.max(0, count - 1) * gap);
  const colLenKm = colLenM / 1000;
  // Durchlaufzeit (Minuten) eines Punktes / Engstelle: (Marschlänge km / v km/h) * 60
  const passTimeMin = Math.ceil((colLenKm / speed) * 60);
  // Reine Fahrzeit Spitze (Minuten)
  const driveMin = Math.round((distKm / speed) * 60);
  const numStops = distKm > stopEveryKm ? Math.floor((distKm - 1) / stopEveryKm) : 0;
  const totalTipMin = driveMin + numStops * stopMin;
  const totalTailMin = totalTipMin + passTimeMin;
  const estFuelTotalL = Math.ceil((distKm / 100) * avgFuel100 * count);

  const [sh, sm] = startStr.split(':').map(x => parseInt(x, 10) || 0);
  const t0 = new Date();
  t0.setHours(sh, sm, 0, 0);
  const fmt = mins => {
    const d = new Date(t0.getTime() + mins * 60000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} Uhr`;
  };

  const checkpoints = [
    { label: 'Ablaufpunkt (AP) – Marschspitze ab', tip: fmt(0), tail: fmt(passTimeMin), km: 0 }
  ];
  for (let s = 1; s <= numStops; s++) {
    const kmMark = Math.round(s * stopEveryKm);
    const arriveM = Math.round((kmMark / speed) * 60) + (s - 1) * stopMin;
    checkpoints.push({
      label: `Technischer Halt / Tankstopp #${s} (${stopMin} Min.)`,
      tip: `${fmt(arriveM)} – ${fmt(arriveM + stopMin)}`,
      tail: fmt(arriveM + stopMin + passTimeMin),
      km: kmMark
    });
  }
  checkpoints.push({
    label: 'Entlassungspunkt (EP) / Zielort erreicht',
    tip: fmt(totalTipMin),
    tail: fmt(totalTailMin),
    km: distKm
  });

  return {
    title, count, vehLen, gap, speed, distKm, stopEveryKm, stopMin, avgFuel100, startStr,
    colLenM, colLenKm, passTimeMin, driveMin, numStops, totalTipMin, totalTailMin, estFuelTotalL, checkpoints
  };
}

function renderMarschApp() {
  const root = document.getElementById('marsch-root');
  if (!root) return;
  let unitCount = 6;
  try {
    const u = JSON.parse(localStorage.getItem('thw_units_v1') || '[]') || [];
    if (u.length > 0) unitCount = u.length;
  } catch (e) {}

  root.innerHTML = `
    <div id="ma-kpis" class="tool-kpis"></div>
    <div class="tool-grid">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>Marschparameter</h3>
        <div>
          <label class="tool-lbl">Marschbezeichnung / Ziel</label>
          <input type="text" id="ma-title" class="tool-inp" value="Verlegung Technischer Zug → Bereitstellungsraum">
        </div>
        <div class="tool-row-3">
          <div><label class="tool-lbl">Fahrzeuge (Anz.)</label><input type="number" id="ma-count" class="tool-inp" min="1" value="${unitCount}" oninput="updateMarschOutput()"></div>
          <div><label class="tool-lbl">Ø Fzg.-Länge (m)</label><input type="number" id="ma-vlen" class="tool-inp" step="0.5" value="9.5" oninput="updateMarschOutput()"></div>
          <div><label class="tool-lbl">Fzg.-Abstand (m)</label><input type="number" id="ma-gap" class="tool-inp" step="5" value="50" oninput="updateMarschOutput()"></div>
        </div>
        <div class="tool-row-3">
          <div><label class="tool-lbl">Marschgeschw. (km/h)</label><input type="number" id="ma-speed" class="tool-inp" min="10" max="100" value="60" oninput="updateMarschOutput()"></div>
          <div><label class="tool-lbl">Strecke (km)</label><input type="number" id="ma-dist" class="tool-inp" min="1" value="180" oninput="updateMarschOutput()"></div>
          <div><label class="tool-lbl">Abmarsch (AP)</label><input type="time" id="ma-start" class="tool-inp" value="${new Date().toTimeString().slice(0, 5)}" oninput="updateMarschOutput()"></div>
        </div>
        <div class="tool-row-3">
          <div><label class="tool-lbl">Halt alle (km)</label><input type="number" id="ma-stop-km" class="tool-inp" value="150" oninput="updateMarschOutput()"></div>
          <div><label class="tool-lbl">Haltdauer (Min.)</label><input type="number" id="ma-stop-min" class="tool-inp" value="30" oninput="updateMarschOutput()"></div>
          <div><label class="tool-lbl">Ø Diesel (l/100km)</label><input type="number" id="ma-fuel" class="tool-inp" value="26" oninput="updateMarschOutput()"></div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
          <button type="button" class="tool-btn tool-btn-success" onclick="saveMarschPlanAndLog()">Marschplan speichern &amp; ins ETB</button>
          <button type="button" class="tool-btn tool-btn-primary" onclick="copyMarschBefehl()">Marschbefehl kopieren</button>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="tool-panel">
          <h3>Zeitmarken &amp; Durchlaufzeiten (Marschspitze / Marschende)</h3>
          <div id="ma-cp-wrap" class="tool-tbl-wrap"></div>
        </div>
        <div class="tool-panel">
          <h3>Gespeicherte Marschpläne (${marschPlans.length})</h3>
          <div id="ma-saved-wrap" class="tool-tbl-wrap"></div>
        </div>
      </div>
    </div>
  `;
  updateMarschOutput();
  renderSavedMarsch();
}

window.updateMarschOutput = function () {
  const m = computeMarsch();
  const kpis = document.getElementById('ma-kpis');
  if (kpis) {
    kpis.innerHTML = `
      <div class="tool-kpi" style="border-left-color:#3b82f6;">
        <div class="tool-kpi-lbl">Marschlänge Kolonne</div>
        <div class="tool-kpi-val">${m.colLenM} m (${m.colLenKm.toFixed(2)} km)</div>
        <div class="tool-kpi-sub">${m.count} Fzg. · ${m.gap} m Abstand</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#f59e0b;">
        <div class="tool-kpi-lbl">Durchlaufzeit (Engstelle)</div>
        <div class="tool-kpi-val">${m.passTimeMin} Min.</div>
        <div class="tool-kpi-sub">bei ${m.speed} km/h Marschgeschwindigkeit</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#10b981;">
        <div class="tool-kpi-lbl">Gesamtmarschzeit (Ende am Ziel)</div>
        <div class="tool-kpi-val">${Math.floor(m.totalTailMin / 60)}h ${m.totalTailMin % 60}m</div>
        <div class="tool-kpi-sub">${m.numStops} Techn. Halt(e) à ${m.stopMin} Min.</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#ef4444;">
        <div class="tool-kpi-lbl">Kraftstoffbedarf gesamt (ca.)</div>
        <div class="tool-kpi-val">${m.estFuelTotalL} Liter</div>
        <div class="tool-kpi-sub">${m.distKm} km × ${m.count} Fzg.</div>
      </div>
    `;
  }
  const cp = document.getElementById('ma-cp-wrap');
  if (cp) {
    cp.innerHTML = `
      <table class="tool-tbl">
        <thead><tr><th>Kontrollpunkt / Ereignis</th><th>km</th><th>Marschspitze</th><th>Marschende</th></tr></thead>
        <tbody>
          ${m.checkpoints.map(c => `
            <tr>
              <td><strong>${escMa(c.label)}</strong></td>
              <td class="tool-mono">${c.km} km</td>
              <td class="tool-mono" style="color:#6ee7b7;">${c.tip}</td>
              <td class="tool-mono" style="color:#93c5fd;">${c.tail}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }
};

function renderSavedMarsch() {
  const box = document.getElementById('ma-saved-wrap');
  if (!box) return;
  box.innerHTML = `
    <table class="tool-tbl">
      <thead><tr><th>Marsch</th><th>Fzg. / Länge</th><th>Strecke</th><th>Ankunft Spitze / Ende</th><th style="text-align:right;">Aktion</th></tr></thead>
      <tbody>
        ${marschPlans.length === 0
          ? '<tr><td colspan="5" style="text-align:center; padding:14px; color:var(--text-muted);">Noch keine Marschpläne gespeichert.</td></tr>'
          : marschPlans.map(p => `
            <tr>
              <td><strong>${escMa(p.title)}</strong></td>
              <td class="tool-mono">${p.count} Fzg. · ${p.colLenM} m</td>
              <td>${p.distKm} km</td>
              <td class="tool-mono">${escMa(p.etaTip)} / ${escMa(p.etaTail)}</td>
              <td style="text-align:right;"><button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deleteMarschPlan('${escMa(p.id)}')">X</button></td>
            </tr>
          `).join('')
        }
      </tbody>
    </table>
  `;
}

window.saveMarschPlanAndLog = function () {
  const m = computeMarsch();
  const last = m.checkpoints[m.checkpoints.length - 1];
  marschPlans.unshift({
    id: 'ma_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    _syncTs: Date.now(),
    title: m.title,
    count: m.count,
    colLenM: m.colLenM,
    distKm: m.distKm,
    etaTip: last.tip,
    etaTail: last.tail
  });
  saveMarschPlans();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Marschverband',
      absender: 'Zugtrupp',
      empfaenger: 'Marschverband / FüSt',
      text: `Marschberechnung "${m.title}": ${m.count} Fzg., Länge ${m.colLenM} m, Durchlaufzeit ${m.passTimeMin} Min., Strecke ${m.distKm} km (v=${m.speed} km/h). Abmarsch ${m.startStr}, Ziel Spitze ${last.tip} / Ende ${last.tail}, Kraftstoff ca. ${m.estFuelTotalL} l.`,
      kategorie: 'vorkommnis',
      veranlassung: 'Marschbefehl ausgegeben'
    });
  }
  renderSavedMarsch();
  alert('Marschplan gespeichert und ins ETB eingetragen!');
};

window.deleteMarschPlan = function (id) {
  marschPlans = marschPlans.filter(x => x.id !== id);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(MARSCH_KEY, id);
  saveMarschPlans();
  renderSavedMarsch();
};

window.copyMarschBefehl = function () {
  const m = computeMarsch();
  const lines = [
    `MARSCHBERECHNUNG: ${m.title}`,
    `Fahrzeuge: ${m.count} | Abstand: ${m.gap} m | Marschlänge: ${m.colLenM} m | Durchlaufzeit: ${m.passTimeMin} Min.`,
    `Strecke: ${m.distKm} km | Marschgeschwindigkeit: ${m.speed} km/h | Kraftstoff ca.: ${m.estFuelTotalL} l`,
    ...m.checkpoints.map(c => ` - ${c.label} (${c.km} km): Spitze ${c.tip} | Ende ${c.tail}`)
  ];
  navigator.clipboard.writeText(lines.join('\n')).then(() => alert('Marschbefehl-Übersicht kopiert!'));
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(MARSCH_KEY)) initMarschModul();
});
document.addEventListener('DOMContentLoaded', initMarschModul);
