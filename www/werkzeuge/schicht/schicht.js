/**
 * schicht.js – Schicht-, Ablöse- & Verpflegungsrechner (mit Live-Stärke & Fb Fü 42 Vorlage)
 */
const SCHICHT_KEY = 'thw_schicht_plans_v1';
let schichtPlans = [];

function escSc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getLiveMissionStrength() {
  let zf = 0, uf = 0, he = 0;
  try {
    const units = JSON.parse(localStorage.getItem('thw_units_v1') || '[]') || [];
    units.forEach(u => {
      const m = String(u.staerke || '').match(/(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/);
      if (m) {
        zf += parseInt(m[1], 10) || 0;
        uf += parseInt(m[2], 10) || 0;
        he += parseInt(m[3], 10) || 0;
      }
    });
  } catch (e) {}
  if (zf + uf + he === 0) {
    try {
      const helfer = JSON.parse(localStorage.getItem('thw_helfer_clean_v19') || '[]') || [];
      helfer.forEach(h => {
        if (h.qual === 'ZF') zf++;
        else if (h.qual === 'UF') uf++;
        else he++;
      });
    } catch (e) {}
  }
  return { zf, uf, he, total: zf + uf + he };
}

function initSchichtModul() {
  try { schichtPlans = JSON.parse(localStorage.getItem(SCHICHT_KEY) || '[]') || []; } catch (e) { schichtPlans = []; }
  renderSchichtApp();
}

function saveSchichtPlans() {
  localStorage.setItem(SCHICHT_KEY, JSON.stringify(schichtPlans));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([SCHICHT_KEY, 'thw_etb_master_v1']);
}

function computeSchichtValues() {
  const zf = Math.max(0, parseInt(document.getElementById('sc-zf')?.value, 10) || 0);
  const uf = Math.max(0, parseInt(document.getElementById('sc-uf')?.value, 10) || 0);
  const he = Math.max(0, parseInt(document.getElementById('sc-he')?.value, 10) || 0);
  const perShift = Math.max(1, zf + uf + he);
  const shiftHours = Math.max(4, parseInt(document.getElementById('sc-shift-h')?.value, 10) || 8);
  const totalHours = Math.max(shiftHours, parseInt(document.getElementById('sc-total-h')?.value, 10) || 24);
  const reservePct = Math.max(0, parseFloat(document.getElementById('sc-res-pct')?.value) || 0);
  const waterPerPersonDay = Math.max(1, parseFloat(document.getElementById('sc-water-l')?.value) || 3.5);
  const vegPct = Math.min(100, Math.max(0, parseFloat(document.getElementById('sc-veg-pct')?.value) || 15));
  const startTimeStr = document.getElementById('sc-start')?.value || new Date().toTimeString().slice(0, 5);

  const shiftsNeededTotal = Math.ceil(totalHours / shiftHours);
  const rotationTeams = shiftHours <= 8 ? 3 : 2; // 8h = 3-Schicht-System, 12h = 2-Schicht-System
  const teamsUsed = Math.min(shiftsNeededTotal, rotationTeams);
  const personnelPool = Math.ceil(perShift * teamsUsed * (1 + reservePct / 100));

  const days = totalHours / 24;
  // Pro 24h pro im Einsatz befindlicher Person: 1x Frühstück, 1x Warm, 1x Kalt/Lunchpaket + Zwischenverpflegung
  const warmMeals = Math.ceil(perShift * Math.max(1, Math.round(totalHours / 12)));
  const coldPacks = Math.ceil(perShift * Math.max(1, Math.round(totalHours / 12)));
  const breakfasts = Math.ceil(perShift * Math.max(1, Math.ceil(days)));
  const warmVeg = Math.ceil(warmMeals * (vegPct / 100));
  const waterLitres = Math.ceil(perShift * days * waterPerPersonDay * 1.15); // +15% Sicherheitsreserve

  // Schichtwechsel-Zeitplan berechnen
  const [sh, sm] = startTimeStr.split(':').map(x => parseInt(x, 10) || 0);
  const baseDate = new Date();
  baseDate.setHours(sh, sm, 0, 0);
  const schedule = [];
  for (let i = 0; i < Math.min(shiftsNeededTotal, 18); i++) {
    const sStart = new Date(baseDate.getTime() + i * shiftHours * 3600000);
    const sEnd   = new Date(sStart.getTime() + shiftHours * 3600000);
    const handover = new Date(sEnd.getTime() - 30 * 60000); // 30 Min vorher Ablösung melden
    const fmt = d => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}. ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    schedule.push({
      nr: i + 1,
      team: `Schicht ${((i % rotationTeams) + 1)}`,
      start: fmt(sStart),
      end: fmt(sEnd),
      handoverAt: fmt(handover),
      staerke: `${zf}/${uf}/${he} = ${perShift}`
    });
  }

  return {
    zf, uf, he, perShift, shiftHours, totalHours, reservePct, waterPerPersonDay, vegPct, startTimeStr,
    shiftsNeededTotal, rotationTeams, teamsUsed, personnelPool,
    warmMeals, warmVeg, coldPacks, breakfasts, waterLitres, schedule
  };
}

function renderSchichtApp() {
  const root = document.getElementById('schicht-root');
  if (!root) return;
  const live = getLiveMissionStrength();
  const defZf = live.total > 0 ? live.zf : 1;
  const defUf = live.total > 0 ? live.uf : 3;
  const defHe = live.total > 0 ? live.he : 14;

  root.innerHTML = `
    <div id="sc-kpis" class="tool-kpis"></div>
    <div class="tool-grid">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <h3 style="margin:0;">Einsatzstärke &amp; Schichtmodell</h3>
          <button type="button" class="tool-btn tool-btn-ghost tool-btn-sm" onclick="loadLiveStrengthIntoSchicht()">Live-Stärke (${live.total})</button>
        </div>

        <div class="tool-row-3">
          <div><label class="tool-lbl">Führer (ZF)</label><input type="number" id="sc-zf" class="tool-inp" min="0" value="${defZf}" oninput="updateSchichtOutput()"></div>
          <div><label class="tool-lbl">Unterführer (UF)</label><input type="number" id="sc-uf" class="tool-inp" min="0" value="${defUf}" oninput="updateSchichtOutput()"></div>
          <div><label class="tool-lbl">Helfer (HE)</label><input type="number" id="sc-he" class="tool-inp" min="0" value="${defHe}" oninput="updateSchichtOutput()"></div>
        </div>

        <div class="tool-row-2">
          <div>
            <label class="tool-lbl">Schichtlänge</label>
            <select id="sc-shift-h" class="tool-sel" onchange="updateSchichtOutput()">
              <option value="6">6 Stunden (Starkbelastung / AGT)</option>
              <option value="8" selected>8 Stunden (Standard 3-Schicht)</option>
              <option value="12">12 Stunden (Dauerlage 2-Schicht)</option>
            </select>
          </div>
          <div>
            <label class="tool-lbl">Geplante Gesamtdauer (Std.)</label>
            <input type="number" id="sc-total-h" class="tool-inp" min="4" max="336" value="24" oninput="updateSchichtOutput()">
          </div>
        </div>

        <div class="tool-row-3">
          <div><label class="tool-lbl">Startzeit</label><input type="time" id="sc-start" class="tool-inp" value="${new Date().toTimeString().slice(0, 5)}" oninput="updateSchichtOutput()"></div>
          <div><label class="tool-lbl">Personalreserve (%)</label><input type="number" id="sc-res-pct" class="tool-inp" min="0" max="50" value="10" oninput="updateSchichtOutput()"></div>
          <div><label class="tool-lbl">Wasser (l/Pers./Tag)</label><input type="number" id="sc-water-l" class="tool-inp" step="0.5" min="1" value="3.5" oninput="updateSchichtOutput()"></div>
        </div>

        <div>
          <label class="tool-lbl">Anteil Vegetarisch / Sonderkost (%)</label>
          <input type="number" id="sc-veg-pct" class="tool-inp" min="0" max="100" value="15" oninput="updateSchichtOutput()">
        </div>

        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
          <button type="button" class="tool-btn tool-btn-success" onclick="saveCurrentSchichtPlan()">Plan speichern &amp; ins ETB</button>
          <button type="button" class="tool-btn tool-btn-primary" onclick="copyFbFue42Summary()">Fb Fü 42 Text kopieren</button>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="tool-panel">
          <h3>Schicht- &amp; Ablöseplan (inkl. 30 Min. Übergabe-Vorlauf)</h3>
          <div id="sc-schedule-wrap" class="tool-tbl-wrap"></div>
        </div>
        <div class="tool-panel">
          <h3>Gespeicherte Schicht- &amp; Verpflegungspläne (${schichtPlans.length})</h3>
          <div id="sc-saved-wrap" class="tool-tbl-wrap"></div>
        </div>
      </div>
    </div>
  `;
  updateSchichtOutput();
  renderSavedSchichtPlans();
}

window.loadLiveStrengthIntoSchicht = function () {
  const live = getLiveMissionStrength();
  if (live.total === 0) return alert('Im aktuellen Einsatz sind noch keine Einheiten oder Helfer mit Stärke erfasst.');
  document.getElementById('sc-zf').value = live.zf;
  document.getElementById('sc-uf').value = live.uf;
  document.getElementById('sc-he').value = live.he;
  updateSchichtOutput();
};

window.updateSchichtOutput = function () {
  const v = computeSchichtValues();
  const kpis = document.getElementById('sc-kpis');
  if (kpis) {
    kpis.innerHTML = `
      <div class="tool-kpi" style="border-left-color:#3b82f6;">
        <div class="tool-kpi-lbl">Stärke pro Schicht</div>
        <div class="tool-kpi-val">${v.zf}/${v.uf}/${v.he} = ${v.perShift}</div>
        <div class="tool-kpi-sub">${v.shiftsNeededTotal} Schichten à ${v.shiftHours} h</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#10b981;">
        <div class="tool-kpi-lbl">Gesamt-Personalpool (${v.teamsUsed} Züge)</div>
        <div class="tool-kpi-val">${v.personnelPool} Kräfte</div>
        <div class="tool-kpi-sub">inkl. ${v.reservePct}% Ausfallreserve</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#f59e0b;">
        <div class="tool-kpi-lbl">Verpflegung (Fb Fü 42)</div>
        <div class="tool-kpi-val">${v.warmMeals} Warm · ${v.coldPacks} Kalt</div>
        <div class="tool-kpi-sub">davon ca. ${v.warmVeg} vegetarisch · ${v.breakfasts}× Frühstück</div>
      </div>
      <div class="tool-kpi" style="border-left-color:#06b6d4;">
        <div class="tool-kpi-lbl">Trinkwasserbedarf (+15%)</div>
        <div class="tool-kpi-val">${v.waterLitres} Liter</div>
        <div class="tool-kpi-sub">ca. ${Math.ceil(v.waterLitres / 9)} Kisten (à 9 l)</div>
      </div>
    `;
  }
  const sw = document.getElementById('sc-schedule-wrap');
  if (sw) {
    sw.innerHTML = `
      <table class="tool-tbl">
        <thead><tr><th>Nr.</th><th>Schicht</th><th>Beginn</th><th>Ablösung anfordern</th><th>Ende</th><th>Stärke</th></tr></thead>
        <tbody>
          ${v.schedule.map(s => `
            <tr>
              <td>#${s.nr}</td>
              <td><strong>${s.team}</strong></td>
              <td class="tool-mono">${s.start}</td>
              <td class="tool-mono" style="color:#fcd34d;">${s.handoverAt}</td>
              <td class="tool-mono">${s.end}</td>
              <td class="tool-mono">${s.staerke}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }
};

function renderSavedSchichtPlans() {
  const box = document.getElementById('sc-saved-wrap');
  if (!box) return;
  box.innerHTML = `
    <table class="tool-tbl">
      <thead><tr><th>Zeitpunkt</th><th>Stärke/Schicht</th><th>Dauer</th><th>Pool</th><th>Verpflegung &amp; Wasser</th><th style="text-align:right;">Aktion</th></tr></thead>
      <tbody>
        ${schichtPlans.length === 0
          ? '<tr><td colspan="6" style="text-align:center; padding:14px; color:var(--text-muted);">Noch keine Schichtpläne archiviert.</td></tr>'
          : schichtPlans.map(p => `
            <tr>
              <td class="tool-mono">${escSc(p.createdAt)}</td>
              <td class="tool-mono">${escSc(p.staerke)} (${p.shiftHours}h)</td>
              <td>${p.totalHours} h</td>
              <td><strong>${p.personnelPool}</strong></td>
              <td>${p.warmMeals} Warm, ${p.coldPacks} Kalt, ${p.waterLitres} l Wasser</td>
              <td style="text-align:right;"><button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deleteSchichtPlan('${escSc(p.id)}')">X</button></td>
            </tr>
          `).join('')
        }
      </tbody>
    </table>
  `;
}

window.saveCurrentSchichtPlan = function () {
  const v = computeSchichtValues();
  const rec = {
    id: 'sc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    _syncTs: Date.now(),
    createdAt: new Date().toLocaleString('de-DE').slice(0, 16),
    staerke: `${v.zf}/${v.uf}/${v.he} = ${v.perShift}`,
    shiftHours: v.shiftHours,
    totalHours: v.totalHours,
    personnelPool: v.personnelPool,
    warmMeals: v.warmMeals,
    coldPacks: v.coldPacks,
    waterLitres: v.waterLitres
  };
  schichtPlans.unshift(rec);
  saveSchichtPlans();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Schicht/Verpflegung',
      absender: 'Zugtrupp / S1-S4',
      empfaenger: 'FüSt / Log-V',
      text: `Schicht- & Verpflegungsplanung (${v.totalHours}h, ${v.shiftHours}h-Schicht): Stärke ${rec.staerke}, Pool ${v.personnelPool} Kräfte. Bedarf Fb Fü 42: ${v.warmMeals} Warm (davon ${v.warmVeg} veg.), ${v.coldPacks} Kalt, ${v.breakfasts} Frühstück, ${v.waterLitres} l Trinkwasser.`,
      kategorie: 'logistik',
      veranlassung: 'Anforderung Fb Fü 42'
    });
  }
  renderSavedSchichtPlans();
  alert('Schicht- & Verpflegungsplan gespeichert und im ETB protokolliert!');
};

window.deleteSchichtPlan = function (id) {
  schichtPlans = schichtPlans.filter(x => x.id !== id);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(SCHICHT_KEY, id);
  saveSchichtPlans();
  renderSavedSchichtPlans();
};

window.copyFbFue42Summary = function () {
  const v = computeSchichtValues();
  const txt = [
    `ANFORDERUNG EINSATZVERPFLEGUNG (Fb Fü 42) & ABLÖSEPLAN`,
    `Stärke je Schicht: ${v.zf}/${v.uf}/${v.he} = ${v.perShift} | Schichtmodell: ${v.shiftHours} h | Gesamtdauer: ${v.totalHours} h`,
    `Gesamt-Personalpool inkl. ${v.reservePct}% Reserve: ${v.personnelPool} Einsatzkräfte`,
    `Warmverpflegung: ${v.warmMeals} Portionen (davon ${v.warmVeg} vegetarisch)`,
    `Kaltverpflegung / Lunchpakete: ${v.coldPacks} Portionen | Frühstück: ${v.breakfasts} Portionen`,
    `Trinkwasser (+15% Reserve): ${v.waterLitres} Liter (ca. ${Math.ceil(v.waterLitres / 9)} Kisten)`
  ].join('\n');
  navigator.clipboard.writeText(txt).then(() => alert('Fb Fü 42 Zusammenfassung kopiert!'));
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(SCHICHT_KEY)) initSchichtModul();
});
document.addEventListener('DOMContentLoaded', initSchichtModul);
