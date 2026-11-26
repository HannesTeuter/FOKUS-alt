/**
 * stab.js – Stabsarbeit für THW-Führungsstäbe / Zugtrupp (S1–S6)
 */
const STAB_STORAGE_KEY = 'thw_stab_tasks_v1';

const SACHGEBIETE = [
  { code: 'ALL', label: 'Alle Sachgebiete' },
  { code: 'S1',  label: 'S1 – Personal / Innerer Dienst' },
  { code: 'S2',  label: 'S2 – Lage / Aufklärung / Wetter' },
  { code: 'S3',  label: 'S3 – Einsatz / Operation / Kräfte' },
  { code: 'S4',  label: 'S4 – Versorgung / Logistik / Betrieb' },
  { code: 'S5',  label: 'S5 – Presse- & Öffentlichkeitsarbeit' },
  { code: 'S6',  label: 'S6 – Information & Kommunikation (IuK)' }
];

let stabTasks = [];
let stabFilterSg = 'ALL';

function escStab(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initStabModul() {
  try {
    stabTasks = JSON.parse(localStorage.getItem(STAB_STORAGE_KEY) || '[]') || [];
  } catch (e) {
    stabTasks = [];
  }
  renderStabApp();
}

function saveStabTasks() {
  localStorage.setItem(STAB_STORAGE_KEY, JSON.stringify(stabTasks));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

function renderStabApp() {
  const root = document.getElementById('stab-root');
  if (!root) return;

  const openCnt = stabTasks.filter(t => t.status !== 'erledigt').length;
  const doneCnt = stabTasks.filter(t => t.status === 'erledigt').length;

  const list = stabTasks.filter(t => stabFilterSg === 'ALL' || t.sg === stabFilterSg);

  root.innerHTML = `
    <div class="stab-sg-bar">
      ${SACHGEBIETE.map(sg => `
        <button type="button" class="btn-action" style="${stabFilterSg === sg.code ? 'background:#003399; color:#fff; font-weight:700;' : ''}" onclick="setStabFilter('${sg.code}')">${escStab(sg.label)}</button>
      `).join('')}
      <span style="margin-left:auto; font-size:12px; color:var(--text-muted); align-self:center;">Offen: <strong>${openCnt}</strong> · Erledigt: <strong>${doneCnt}</strong></span>
    </div>

    <div class="stab-grid">
      <div class="stab-panel">
        <h3 style="margin:0 0 12px 0; font-size:15px; color:#60a5fa;">Stabsauftrag / Lagefeststellung erfassen</h3>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="stab-lbl">Sachgebiet</label>
              <select id="stab-in-sg" class="stab-inp">
                ${SACHGEBIETE.filter(x => x.code !== 'ALL').map(sg => `<option value="${sg.code}">${escStab(sg.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="stab-lbl">Priorität</label>
              <select id="stab-in-prio" class="stab-inp">
                <option value="Normal">Normal</option>
                <option value="Hoch">Hoch / Dringend</option>
                <option value="Sofort">Sofort</option>
              </select>
            </div>
          </div>

          <div>
            <label class="stab-lbl">Auftrag / Lagefeststellung / Maßnahme *</label>
            <textarea id="stab-in-text" rows="3" class="stab-inp" placeholder="z. B. Schichtwechsel S3/S4 für 20:00 Uhr planen, Kraftstoffreserve prüfen..."></textarea>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="stab-lbl">Verantwortlich / Bearbeiter</label>
              <input type="text" id="stab-in-owner" class="stab-inp" placeholder="Name oder Funktion">
            </div>
            <div>
              <label class="stab-lbl">Frist / Uhrzeit</label>
              <input type="text" id="stab-in-due" class="stab-inp" placeholder="z. B. 18:30 Uhr">
            </div>
          </div>

          <label style="display:flex; align-items:center; gap:6px; font-size:12px; color:#cbd5e1; cursor:pointer;">
            <input type="checkbox" id="stab-in-etb">
            Stabsauftrag im Einsatztagebuch (Fb Fü 2) dokumentieren
          </label>

          <button type="button" class="btn-action" style="background:#10b981; color:#fff; padding:9px; font-weight:700;" onclick="addStabTask()">Auftrag / Eintrag anlegen</button>
        </div>
      </div>

      <div class="stab-panel">
        <h3 style="margin:0 0 12px 0; font-size:15px; color:#60a5fa;">Stabsboard (${list.length} Einträge)</h3>
        ${list.length === 0
          ? `<div style="text-align:center; padding:28px; color:var(--text-muted);">Keine Stabsaufträge oder Einträge in diesem Sachgebiet.</div>`
          : list.map(t => {
              const prioColor = t.prio === 'Sofort' ? '#ef4444' : (t.prio === 'Hoch' ? '#f59e0b' : '#3b82f6');
              const isDone = t.status === 'erledigt';
              return `<div class="stab-task" style="border-left-color:${isDone ? '#10b981' : prioColor}; opacity:${isDone ? '0.7' : '1'};">
                <div>
                  <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                    <span style="background:#003399; color:#fff; font-size:11px; font-weight:800; padding:2px 7px; border-radius:4px;">${escStab(t.sg)}</span>
                    <span style="font-size:11px; font-weight:700; color:${prioColor};">${escStab(t.prio || 'Normal')}</span>
                    ${t.due ? `<span style="font-size:11px; color:#93c5fd;">Frist: ${escStab(t.due)}</span>` : ''}
                    <span style="font-size:11px; color:var(--text-muted);">${escStab(t.zeit || '')}</span>
                  </div>
                  <div style="font-size:13px; font-weight:700; color:#f8fafc; margin-top:6px; ${isDone ? 'text-decoration:line-through;' : ''}">${escStab(t.text)}</div>
                  <div style="font-size:11.5px; color:var(--text-muted); margin-top:3px;">Bearbeiter: <strong>${escStab(t.owner || '-')}</strong></div>
                </div>
                <div style="display:flex; gap:5px; flex-shrink:0;">
                  <button type="button" class="btn-action" style="padding:4px 8px;" onclick="toggleStabTaskStatus('${t.id}')">${isDone ? 'Wieder öffnen' : 'Erledigt'}</button>
                  <button type="button" class="btn-action btn-danger" style="padding:4px 8px;" onclick="deleteStabTask('${t.id}')">X</button>
                </div>
              </div>`;
            }).join('')
        }
      </div>
    </div>
  `;
}

window.setStabFilter = function(code) { stabFilterSg = code; renderStabApp(); };

window.addStabTask = function() {
  const text = document.getElementById('stab-in-text')?.value.trim();
  if (!text) return alert('Bitte einen Auftrag oder eine Lagefeststellung eingeben.');
  const sg = document.getElementById('stab-in-sg')?.value || 'S3';
  const prio = document.getElementById('stab-in-prio')?.value || 'Normal';
  const owner = document.getElementById('stab-in-owner')?.value.trim() || '';
  const due = document.getElementById('stab-in-due')?.value.trim() || '';
  const logEtb = !!document.getElementById('stab-in-etb')?.checked;

  stabTasks.unshift({
    id: 'stab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    sg,
    prio,
    text,
    owner,
    due,
    status: 'offen',
    zeit: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr',
    _syncTs: Date.now()
  });
  saveStabTasks();

  if (logEtb && typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: `Stab (${sg})`,
      text: `[${sg} · ${prio}] ${text}${owner ? ' (Bearbeiter: ' + owner + ')' : ''}`,
      veranlassung: 'Stabsarbeit'
    });
  }
  renderStabApp();
};

window.toggleStabTaskStatus = function(id) {
  const t = stabTasks.find(x => String(x.id) === String(id));
  if (!t) return;
  t.status = t.status === 'erledigt' ? 'offen' : 'erledigt';
  t._syncTs = Date.now();
  saveStabTasks();
  renderStabApp();
};

window.deleteStabTask = function(id) {
  stabTasks = stabTasks.filter(x => String(x.id) !== String(id));
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(STAB_STORAGE_KEY, id);
  saveStabTasks();
  renderStabApp();
};

document.addEventListener('DOMContentLoaded', initStabModul);
