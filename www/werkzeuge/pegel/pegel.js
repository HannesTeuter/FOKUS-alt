/**
 * pegel.js – Hochwasser-Pegeltrendrechner mit SVG-Verlaufsdiagramm, Prognose & Sandsack-Übergabe
 */
const PEGEL_LOGS_KEY = 'thw_pegel_logs_v1';
const PEGEL_META_KEY = 'thw_pegel_meta_v1';

let pegelLogs = [];
let pegelMeta = {
  station: 'Pegel Speyerbach / Einsatzabschnitt 1',
  warnCm: 300,
  criticalCm: 380,
  dikeCrestCm: 420
};

function escPg(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initPegelModul() {
  try { pegelLogs = JSON.parse(localStorage.getItem(PEGEL_LOGS_KEY) || '[]') || []; } catch (e) { pegelLogs = []; }
  try {
    const m = JSON.parse(localStorage.getItem(PEGEL_META_KEY) || 'null');
    if (m && typeof m === 'object') pegelMeta = { ...pegelMeta, ...m };
  } catch (e) {}
  pegelLogs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  renderPegelApp();
}

function savePegelData() {
  pegelLogs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  localStorage.setItem(PEGEL_LOGS_KEY, JSON.stringify(pegelLogs));
  localStorage.setItem(PEGEL_META_KEY, JSON.stringify(pegelMeta));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([PEGEL_LOGS_KEY, PEGEL_META_KEY]);
}

function analyzePegelTrend() {
  if (pegelLogs.length === 0) {
    return { latest: null, rateCmH: 0, trendLabel: 'Keine Messwerte', etaCritical: null, freeboardCm: null };
  }
  const latest = pegelLogs[pegelLogs.length - 1];
  let rateCmH = 0;

  if (pegelLogs.length >= 2) {
    // Lineare Regression über die letzten bis zu 4 Messungen für stabilen Trend (cm/h)
    const slice = pegelLogs.slice(-4);
    const t0 = slice[0].ts;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    slice.forEach(p => {
      const x = (p.ts - t0) / 3600000; // Stunden
      const y = Number(p.cm) || 0;
      sumX += x; sumY += y; sumXY += x * y; sumXX += x * x;
    });
    const n = slice.length;
    const denom = n * sumXX - sumX * sumX;
    if (Math.abs(denom) > 1e-6) {
      rateCmH = (n * sumXY - sumX * sumY) / denom;
    } else {
      const prev = pegelLogs[pegelLogs.length - 2];
      const dh = (latest.ts - prev.ts) / 3600000;
      if (dh > 0.005) rateCmH = (latest.cm - prev.cm) / dh;
    }
  }

  const trendLabel = rateCmH > 0.5 ? 'STEIGEND' : (rateCmH < -0.5 ? 'FALLEND' : 'STAGNIEREND');
  const crit = Number(pegelMeta.criticalCm) || 380;
  const crest = Number(pegelMeta.dikeCrestCm) || 420;
  const freeboardCm = crest - latest.cm;

  let etaCritical = null;
  if (latest.cm >= crit) {
    etaCritical = 'BEREITS ÜBERSCHRITTEN!';
  } else if (rateCmH > 0.5) {
    const hoursLeft = (crit - latest.cm) / rateCmH;
    if (hoursLeft <= 72) {
      const targetDate = new Date(latest.ts + hoursLeft * 3600000);
      etaCritical = `in ca. ${hoursLeft.toFixed(1)} h (${String(targetDate.getHours()).padStart(2, '0')}:${String(targetDate.getMinutes()).padStart(2, '0')} Uhr)`;
    } else {
      etaCritical = '> 72 Std.';
    }
  }

  return { latest, rateCmH, trendLabel, etaCritical, freeboardCm };
}

function renderPegelSvgChart(logs, meta) {
  if (logs.length === 0) {
    return `<div style="padding:26px; text-align:center; color:var(--text-muted); font-size:12.5px;">Erfasse mindestens 2 Messwerte, um die Pegelkurve &amp; Trendprognose anzuzeigen.</div>`;
  }
  const W = 620, H = 210, padL = 46, padR = 20, padT = 18, padB = 28;
  const vals = logs.map(l => Number(l.cm) || 0).concat([Number(meta.warnCm) || 0, Number(meta.criticalCm) || 0]);
  const minY = Math.max(0, Math.floor(Math.min(...vals) * 0.85));
  const maxY = Math.ceil(Math.max(...vals) * 1.12) || 100;
  const minT = logs[0].ts;
  const maxT = logs.length > 1 ? Math.max(logs[logs.length - 1].ts, minT + 60000) : minT + 3600000;

  const mapX = ts => padL + ((ts - minT) / (maxT - minT)) * (W - padL - padR);
  const mapY = cm => padT + (1 - (cm - minY) / Math.max(1, maxY - minY)) * (H - padT - padB);

  const pts = logs.map(l => `${mapX(l.ts).toFixed(1)},${mapY(l.cm).toFixed(1)}`).join(' ');
  const yWarn = mapY(Number(meta.warnCm) || 300);
  const yCrit = mapY(Number(meta.criticalCm) || 380);

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; background:#0b111e; border-radius:6px; border:1px solid #253654;">
      <line x1="${padL}" y1="${yWarn.toFixed(1)}" x2="${W - padR}" y2="${yWarn.toFixed(1)}" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="5,4"/>
      <text x="${W - padR - 4}" y="${(yWarn - 4).toFixed(1)}" text-anchor="end" fill="#fbbf24" font-size="10">Warnmarke ${meta.warnCm} cm</text>

      <line x1="${padL}" y1="${yCrit.toFixed(1)}" x2="${W - padR}" y2="${yCrit.toFixed(1)}" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="5,4"/>
      <text x="${W - padR - 4}" y="${(yCrit - 4).toFixed(1)}" text-anchor="end" fill="#f87171" font-size="10">Kritisch ${meta.criticalCm} cm</text>

      ${logs.length > 1 ? `<polyline fill="none" stroke="#3b82f6" stroke-width="3" points="${pts}"/>` : ''}
      ${logs.map(l => {
        const cx = mapX(l.ts).toFixed(1);
        const cy = mapY(l.cm).toFixed(1);
        return `
          <circle cx="${cx}" cy="${cy}" r="4.5" fill="#60a5fa" stroke="#fff" stroke-width="1.5"/>
          <text x="${cx}" y="${(Number(cy) - 8).toFixed(1)}" text-anchor="middle" fill="#e2e8f0" font-size="10">${l.cm}</text>
          <text x="${cx}" y="${H - 8}" text-anchor="middle" fill="#94a3b8" font-size="9.5">${escPg(l.timeLabel)}</text>
        `;
      }).join('')}
    </svg>
  `;
}

function renderPegelApp() {
  const root = document.getElementById('pegel-root');
  if (!root) return;
  const ana = analyzePegelTrend();
  const rateCol = ana.rateCmH > 0.5 ? '#f87171' : (ana.rateCmH < -0.5 ? '#34d399' : '#93c5fd');
  const needDammM = ana.latest && ana.latest.cm > (Number(pegelMeta.criticalCm) - 40)
    ? Math.max(0.3, (((Number(pegelMeta.criticalCm) + 50) - ana.latest.cm) / 100)).toFixed(1)
    : '0.6';

  root.innerHTML = `
    <div class="tool-kpis">
      <div class="tool-kpi" style="border-left-color:#3b82f6;">
        <div class="tool-kpi-lbl">Aktueller Pegelstand</div>
        <div class="tool-kpi-val">${ana.latest ? ana.latest.cm + ' cm' : '-'}</div>
        <div class="tool-kpi-sub">${ana.latest ? 'Messung ' + escPg(ana.latest.timeLabel) + ' Uhr' : 'Noch keine Messung'}</div>
      </div>
      <div class="tool-kpi" style="border-left-color:${rateCol};">
        <div class="tool-kpi-lbl">Pegeltrend (Rate)</div>
        <div class="tool-kpi-val" style="color:${rateCol};">${ana.rateCmH >= 0 ? '+' : ''}${ana.rateCmH.toFixed(1)} cm/h</div>
        <div class="tool-kpi-sub">${ana.trendLabel}</div>
      </div>
      <div class="tool-kpi" style="border-left-color:${ana.etaCritical ? '#ef4444' : '#10b981'};">
        <div class="tool-kpi-lbl">Prognose Kritische Marke (${pegelMeta.criticalCm} cm)</div>
        <div class="tool-kpi-val" style="font-size:16px;">${ana.etaCritical || 'Aktuell kein Anstieg zur Marke'}</div>
        <div class="tool-kpi-sub">Freibord bis Deichkrone: ${ana.freeboardCm !== null ? ana.freeboardCm + ' cm' : '-'}</div>
      </div>
    </div>

    <div class="tool-grid">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>1. Messstelle &amp; Alarmmarken</h3>
        <div><label class="tool-lbl">Gewässer / Messstelle</label><input type="text" id="pg-station" class="tool-inp" value="${escPg(pegelMeta.station)}" onchange="savePegelMetaFromUi()"></div>
        <div class="tool-row-3">
          <div><label class="tool-lbl">Warnmarke (cm)</label><input type="number" id="pg-warn" class="tool-inp" value="${pegelMeta.warnCm}" onchange="savePegelMetaFromUi()"></div>
          <div><label class="tool-lbl">Kritisch (cm)</label><input type="number" id="pg-crit" class="tool-inp" value="${pegelMeta.criticalCm}" onchange="savePegelMetaFromUi()"></div>
          <div><label class="tool-lbl">Deichkrone (cm)</label><input type="number" id="pg-crest" class="tool-inp" value="${pegelMeta.dikeCrestCm}" onchange="savePegelMetaFromUi()"></div>
        </div>

        <hr style="border:0; border-top:1px solid var(--border-color); margin:4px 0;">
        <h3 style="margin-bottom:2px;">2. Neuen Pegelstand erfassen</h3>
        <div class="tool-row-2">
          <div><label class="tool-lbl">Pegelstand (cm) *</label><input type="number" id="pg-val" class="tool-inp" placeholder="z. B. 342"></div>
          <div><label class="tool-lbl">Messzeit (HH:MM)</label><input type="time" id="pg-time" class="tool-inp" value="${new Date().toTimeString().slice(0, 5)}"></div>
        </div>
        <div><label class="tool-lbl">Beobachtung / Notiz</label><input type="text" id="pg-note" class="tool-inp" placeholder="z. B. Treibgut, Starkregen hält an"></div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="tool-btn tool-btn-success" style="flex:1;" onclick="addPegelMeasurement()">Messwert speichern &amp; ins ETB</button>
          <button type="button" class="tool-btn tool-btn-warn" onclick="openSandsackFromPegel('${needDammM}')">Sandsackrechner öffnen</button>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="tool-panel">
          <h3>Pegelverlauf &amp; Alarmmarken (${escPg(pegelMeta.station)})</h3>
          ${renderPegelSvgChart(pegelLogs, pegelMeta)}
        </div>
        <div class="tool-panel">
          <h3>Messprotokoll (${pegelLogs.length})</h3>
          <div class="tool-tbl-wrap">
            <table class="tool-tbl">
              <thead><tr><th>Uhrzeit</th><th>Pegel</th><th>Änderung</th><th>Notiz</th><th style="text-align:right;">Aktion</th></tr></thead>
              <tbody>
                ${pegelLogs.length === 0
                  ? '<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--text-muted);">Noch keine Messungen protokolliert.</td></tr>'
                  : pegelLogs.slice().reverse().map((l, rIdx, revArr) => {
                      const prev = revArr[rIdx + 1];
                      const diff = prev ? (l.cm - prev.cm) : null;
                      return `
                        <tr>
                          <td class="tool-mono">${escPg(l.dateLabel || '')} ${escPg(l.timeLabel)}</td>
                          <td class="tool-mono"><strong>${l.cm} cm</strong></td>
                          <td class="tool-mono" style="color:${diff > 0 ? '#f87171' : (diff < 0 ? '#34d399' : '#94a3b8')};">${diff === null ? '-' : ((diff >= 0 ? '+' : '') + diff + ' cm')}</td>
                          <td>${escPg(l.note || '-')}</td>
                          <td style="text-align:right;"><button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deletePegelLog('${escPg(l.id)}')">X</button></td>
                        </tr>
                      `;
                    }).join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

window.savePegelMetaFromUi = function () {
  pegelMeta.station = (document.getElementById('pg-station')?.value || '').trim() || 'Pegel';
  pegelMeta.warnCm = parseFloat(document.getElementById('pg-warn')?.value) || 300;
  pegelMeta.criticalCm = parseFloat(document.getElementById('pg-crit')?.value) || 380;
  pegelMeta.dikeCrestCm = parseFloat(document.getElementById('pg-crest')?.value) || 420;
  savePegelData();
  renderPegelApp();
};

window.addPegelMeasurement = function () {
  const cm = parseFloat(document.getElementById('pg-val')?.value);
  const tStr = document.getElementById('pg-time')?.value || new Date().toTimeString().slice(0, 5);
  const note = (document.getElementById('pg-note')?.value || '').trim();
  if (!isFinite(cm)) return alert('Bitte einen gültigen Pegelstand in cm eingeben.');

  const [hh, mm] = tStr.split(':').map(x => parseInt(x, 10) || 0);
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  // Verhindere Zeitkollision bei mehreren schnellen Eingaben in derselben Minute
  if (pegelLogs.length > 0 && d.getTime() <= pegelLogs[pegelLogs.length - 1].ts) {
    d.setTime(pegelLogs[pegelLogs.length - 1].ts + 60000);
  }

  pegelLogs.push({
    id: 'pg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    _syncTs: Date.now(),
    ts: d.getTime(),
    dateLabel: d.toLocaleDateString('de-DE').slice(0, 5),
    timeLabel: tStr,
    cm,
    note
  });
  savePegelData();
  const ana = analyzePegelTrend();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Pegel-Trend',
      absender: 'Zugtrupp',
      empfaenger: 'FüSt / Hochwasser',
      text: `Pegelstand ${pegelMeta.station}: ${cm} cm (${tStr} Uhr), Trend ${ana.rateCmH >= 0 ? '+' : ''}${ana.rateCmH.toFixed(1)} cm/h (${ana.trendLabel}).${ana.etaCritical ? ' Kritische Marke ' + pegelMeta.criticalCm + ' cm: ' + ana.etaCritical : ''}${note ? ' | ' + note : ''}`,
      kategorie: cm >= pegelMeta.criticalCm ? 'warnung' : 'meldung',
      veranlassung: cm >= pegelMeta.warnCm ? 'Hochwasserschutz prüfen' : 'Dokumentiert'
    });
  }
  renderPegelApp();
};

window.deletePegelLog = function (id) {
  pegelLogs = pegelLogs.filter(x => x.id !== id);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(PEGEL_LOGS_KEY, id);
  savePegelData();
  renderPegelApp();
};

window.openSandsackFromPegel = function (heightM) {
  window.location.href = `../sandsack/sandsack.html?height=${encodeURIComponent(heightM)}`;
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(PEGEL_LOGS_KEY) || keys.includes(PEGEL_META_KEY)) initPegelModul();
});
document.addEventListener('DOMContentLoaded', initPegelModul);
