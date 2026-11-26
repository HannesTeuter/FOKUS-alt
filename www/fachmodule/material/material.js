/**
 * material.js – Materialverwaltung (Geräte, Pumpen, Stromerzeuger, Absperr- & Verbrauchsmaterial)
 */
const MAT_STORAGE_KEY = 'thw_material_items_v1';
let matItems = [];
let matFilterStatus = 'ALL';
let matSearch = '';

function escMat(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initMaterialModul() {
  try {
    matItems = JSON.parse(localStorage.getItem(MAT_STORAGE_KEY) || '[]') || [];
  } catch (e) {
    matItems = [];
  }
  renderMaterialApp();
}

function saveMatItems() {
  localStorage.setItem(MAT_STORAGE_KEY, JSON.stringify(matItems));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

function renderMaterialApp() {
  const root = document.getElementById('material-root');
  if (!root) return;

  const totalPos = matItems.length;
  const issuedPos = matItems.filter(i => i.status === 'ausgegeben').length;
  const defectPos = matItems.filter(i => i.status === 'defekt').length;
  const totalQty = matItems.reduce((acc, i) => acc + (parseFloat(i.menge) || 0), 0);

  const q = matSearch.toLowerCase().trim();
  const filtered = matItems.filter(i => {
    if (matFilterStatus !== 'ALL' && i.status !== matFilterStatus) return false;
    if (!q) return true;
    return (i.bezeichnung || '').toLowerCase().includes(q) ||
      (i.kategorie || '').toLowerCase().includes(q) ||
      (i.empfaenger || '').toLowerCase().includes(q) ||
      (i.abschnitt || '').toLowerCase().includes(q) ||
      (i.notiz || '').toLowerCase().includes(q);
  });

  const badgeMap = {
    lager: ['Im Bestand / Lager', 'mat-st-lager'],
    ausgegeben: ['Ausgegeben', 'mat-st-ausgegeben'],
    verbrauch: ['Verbrauchsmaterial', 'mat-st-verbrauch'],
    defekt: ['Defekt / Wartung', 'mat-st-defekt']
  };

  root.innerHTML = `
    <div class="mat-kpis">
      <div class="mat-kpi" style="border-left-color:#3b82f6;"><div class="mat-kpi-lbl">Positionen gesamt</div><div class="mat-kpi-val">${totalPos}</div></div>
      <div class="mat-kpi" style="border-left-color:#10b981;"><div class="mat-kpi-lbl">Gesamtstückzahl / Einheiten</div><div class="mat-kpi-val">${totalQty}</div></div>
      <div class="mat-kpi" style="border-left-color:#60a5fa;"><div class="mat-kpi-lbl">Aktuell ausgegeben</div><div class="mat-kpi-val">${issuedPos}</div></div>
      <div class="mat-kpi" style="border-left-color:#ef4444;"><div class="mat-kpi-lbl">Defekt / Prüfbedarf</div><div class="mat-kpi-val" style="color:${defectPos > 0 ? '#f87171' : '#34d399'};">${defectPos}</div></div>
    </div>

    <div class="mat-grid">
      <div class="mat-panel">
        <h3 style="margin:0 0 12px 0; font-size:15px; color:#60a5fa;">Material / Gerät erfassen oder ausgeben</h3>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div>
            <label class="mat-lbl">Bezeichnung / Gerät *</label>
            <input type="text" id="mat-in-bez" class="mat-inp" placeholder="z. B. Tauchpumpe TP 8/1, NEA 50 kVA, Schmutzwasserpumpe">
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="mat-lbl">Kategorie</label>
              <select id="mat-in-kat" class="mat-inp">
                <option value="Pumpen & Wasser">Pumpen &amp; Wasser</option>
                <option value="Strom & Licht">Strom &amp; Licht</option>
                <option value="Bergung & Abstützen">Bergung &amp; Abstützen</option>
                <option value="Absperrung & Verkehr">Absperrung &amp; Verkehr</option>
                <option value="Verbrauchsmaterial">Verbrauchsmaterial</option>
                <option value="Sonstiges">Sonstiges</option>
              </select>
            </div>
            <div>
              <label class="mat-lbl">Status</label>
              <select id="mat-in-status" class="mat-inp">
                <option value="ausgegeben">Ausgegeben</option>
                <option value="lager">Im Bestand / Lager</option>
                <option value="verbrauch">Verbrauchsmaterial</option>
                <option value="defekt">Defekt / Wartung</option>
              </select>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="mat-lbl">Menge</label>
              <input type="number" min="0" step="0.5" id="mat-in-menge" class="mat-inp" value="1">
            </div>
            <div>
              <label class="mat-lbl">Einheit</label>
              <input type="text" id="mat-in-einheit" class="mat-inp" value="Stück">
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <label class="mat-lbl">Empfänger / Einheit / Trupp</label>
              <input type="text" id="mat-in-empf" class="mat-inp" placeholder="z. B. 1. B / SK 2">
            </div>
            <div>
              <label class="mat-lbl">Einsatzstelle / Abschnitt</label>
              <input type="text" id="mat-in-absch" class="mat-inp" placeholder="z. B. Mühlweg 21">
            </div>
          </div>
          <div>
            <label class="mat-lbl">Seriennr. / Bemerkung</label>
            <input type="text" id="mat-in-notiz" class="mat-inp" placeholder="Optional">
          </div>
          <label style="display:flex; align-items:center; gap:6px; font-size:12px; color:#cbd5e1; cursor:pointer;">
            <input type="checkbox" id="mat-in-etb" checked>
            Ausgabe im Einsatztagebuch (Fb Fü 2) protokollieren
          </label>
          <button type="button" class="btn-action" style="background:#10b981; color:#fff; padding:9px; font-weight:700;" onclick="addMaterialItem()">Material speichern</button>
        </div>
      </div>

      <div class="mat-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${[
              ['ALL', 'Alle'],
              ['ausgegeben', 'Ausgegeben'],
              ['lager', 'Bestand'],
              ['verbrauch', 'Verbrauch'],
              ['defekt', 'Defekt']
            ].map(([k, lbl]) => `<button type="button" class="btn-action" style="${matFilterStatus === k ? 'background:#003399; color:#fff; font-weight:700;' : ''}" onclick="setMatFilter('${k}')">${lbl}</button>`).join('')}
          </div>
          <input type="text" class="mat-inp" style="width:240px;" placeholder="Material, Empfänger, Ort suchen..." value="${escMat(matSearch)}" oninput="onMatSearch(this.value)">
        </div>

        <div class="mat-tbl-wrap">
          <table class="mat-tbl">
            <thead>
              <tr>
                <th>Material / Gerät</th>
                <th>Menge</th>
                <th>Empfänger / Abschnitt</th>
                <th>Status</th>
                <th style="text-align:right;">Aktionen</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0
                ? `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">Kein Material erfasst.</td></tr>`
                : filtered.map(item => {
                    const [bTxt, bCls] = badgeMap[item.status] || [item.status, 'mat-st-lager'];
                    return `<tr>
                      <td>
                        <strong>${escMat(item.bezeichnung)}</strong>
                        <div style="font-size:11px; color:var(--text-muted);">${escMat(item.kategorie)}${item.notiz ? ' · ' + escMat(item.notiz) : ''}</div>
                      </td>
                      <td><strong>${escMat(item.menge)}</strong> ${escMat(item.einheit || 'Stück')}</td>
                      <td>
                        <div>${escMat(item.empfaenger || '-')}</div>
                        <div style="font-size:11px; color:var(--text-muted);">${escMat(item.abschnitt || '')} ${item.updatedTime ? '· ' + escMat(item.updatedTime) : ''}</div>
                      </td>
                      <td><span class="mat-badge ${bCls}">${bTxt}</span></td>
                      <td style="text-align:right; white-space:nowrap;">
                        ${item.status === 'ausgegeben'
                          ? `<button type="button" class="btn-action" style="padding:3px 8px; background:#10b981; color:#fff;" onclick="returnMaterialItem('${item.id}')">Rücknahme</button>`
                          : `<button type="button" class="btn-action" style="padding:3px 8px;" onclick="issueMaterialItem('${item.id}')">Ausgeben</button>`
                        }
                        <button type="button" class="btn-action" style="padding:3px 8px;" onclick="markMaterialDefect('${item.id}')">Defekt</button>
                        <button type="button" class="btn-action btn-danger" style="padding:3px 8px;" onclick="deleteMaterialItem('${item.id}')">X</button>
                      </td>
                    </tr>`;
                  }).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

window.setMatFilter = function(f) { matFilterStatus = f; renderMaterialApp(); };
window.onMatSearch = function(v) { matSearch = v; renderMaterialApp(); };

window.addMaterialItem = function() {
  const bez = document.getElementById('mat-in-bez')?.value.trim();
  if (!bez) return alert('Bitte eine Material- oder Gerätebezeichnung eingeben.');
  const kat = document.getElementById('mat-in-kat')?.value || 'Sonstiges';
  const status = document.getElementById('mat-in-status')?.value || 'ausgegeben';
  const menge = parseFloat(document.getElementById('mat-in-menge')?.value) || 1;
  const einheit = document.getElementById('mat-in-einheit')?.value.trim() || 'Stück';
  const empfaenger = document.getElementById('mat-in-empf')?.value.trim() || '';
  const abschnitt = document.getElementById('mat-in-absch')?.value.trim() || '';
  const notiz = document.getElementById('mat-in-notiz')?.value.trim() || '';
  const logEtb = !!document.getElementById('mat-in-etb')?.checked;

  const nowTime = new Date().toTimeString().slice(0, 5) + ' Uhr';
  matItems.unshift({
    id: 'mat_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    bezeichnung: bez,
    kategorie: kat,
    status,
    menge,
    einheit,
    empfaenger,
    abschnitt,
    notiz,
    updatedTime: nowTime,
    _syncTs: Date.now()
  });
  saveMatItems();

  if (logEtb && typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Materialverwaltung',
      text: `Material (${status}): ${menge} ${einheit} "${bez}"${empfaenger ? ' -> ' + empfaenger : ''}${abschnitt ? ' (' + abschnitt + ')' : ''}.`,
      veranlassung: 'S4 / Logistik'
    });
  }
  renderMaterialApp();
};

window.returnMaterialItem = function(id) {
  const item = matItems.find(x => String(x.id) === String(id));
  if (!item) return;
  item.status = 'lager';
  item.updatedTime = new Date().toTimeString().slice(0, 5) + ' Uhr';
  item._syncTs = Date.now();
  saveMatItems();
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Materialverwaltung',
      text: `Materialrücknahme: ${item.menge} ${item.einheit || 'Stück'} "${item.bezeichnung}" wieder im Bestand.`,
      veranlassung: 'S4 / Logistik'
    });
  }
  renderMaterialApp();
};

window.issueMaterialItem = function(id) {
  const item = matItems.find(x => String(x.id) === String(id));
  if (!item) return;
  const empf = prompt('Ausgabe an Einheit / Trupp / Abschnitt:', item.empfaenger || '');
  if (empf === null) return;
  if (empf.trim()) item.empfaenger = empf.trim();
  item.status = 'ausgegeben';
  item.updatedTime = new Date().toTimeString().slice(0, 5) + ' Uhr';
  item._syncTs = Date.now();
  saveMatItems();
  renderMaterialApp();
};

window.markMaterialDefect = function(id) {
  const item = matItems.find(x => String(x.id) === String(id));
  if (!item) return;
  item.status = 'defekt';
  item.updatedTime = new Date().toTimeString().slice(0, 5) + ' Uhr';
  item._syncTs = Date.now();
  saveMatItems();
  renderMaterialApp();
};

window.deleteMaterialItem = function(id) {
  if (!confirm('Materialposition wirklich löschen?')) return;
  matItems = matItems.filter(x => String(x.id) !== String(id));
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(MAT_STORAGE_KEY, id);
  saveMatItems();
  renderMaterialApp();
};

window.exportMaterialCsv = function() {
  if (matItems.length === 0) return alert('Keine Materialdaten vorhanden.');
  const header = 'Bezeichnung;Kategorie;Menge;Einheit;Status;Empfaenger;Abschnitt;Stand;Bemerkung\n';
  const rows = matItems.map(i =>
    `"${(i.bezeichnung || '').replace(/"/g, '""')}";"${(i.kategorie || '').replace(/"/g, '""')}";${i.menge};"${(i.einheit || '').replace(/"/g, '""')}";${i.status};"${(i.empfaenger || '').replace(/"/g, '""')}";"${(i.abschnitt || '').replace(/"/g, '""')}";"${i.updatedTime || ''}";"${(i.notiz || '').replace(/"/g, '""')}"`
  ).join('\n');
  const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `THW_Materialnachweis_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

document.addEventListener('DOMContentLoaded', initMaterialModul);
