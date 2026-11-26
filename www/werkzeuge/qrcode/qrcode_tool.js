/**
 * qrcode_tool.js – Offline QR-Code-Generator für Hotspot-Zugang, WLAN, BR-Stellplätze & Materialboxen
 * Nutzt das lokal eingebundene ../../core/qrcode.min.js (0 Internet-Abhängigkeit)
 */
const QR_ITEMS_KEY = 'thw_qr_items_v1';
let qrItems = [];
let qrActiveMode = 'hotspot';

function escQr(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initQrToolModul() {
  try { qrItems = JSON.parse(localStorage.getItem(QR_ITEMS_KEY) || '[]') || []; } catch (e) { qrItems = []; }
  renderQrToolApp();
}

function saveQrItems() {
  localStorage.setItem(QR_ITEMS_KEY, JSON.stringify(qrItems));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys([QR_ITEMS_KEY]);
}

function renderQrIntoContainer(el, text, size = 160) {
  if (!el) return;
  el.innerHTML = '';
  if (typeof QRCode === 'undefined') {
    el.innerHTML = `<div style="color:#ef4444; font-size:11px; padding:8px;">qrcode.min.js nicht geladen</div>`;
    return;
  }
  try {
    new QRCode(el, {
      text: String(text || 'THW FOKUS'),
      width: size,
      height: size,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  } catch (e) {
    el.innerHTML = `<div style="color:#ef4444; font-size:11px;">QR-Text zu lang (${e.message})</div>`;
  }
}

async function renderQrToolApp() {
  const root = document.getElementById('qrcode-root');
  if (!root) return;

  let hotspotInfo = null;
  if (window.electronAPI && typeof window.electronAPI.syncGetStatus === 'function') {
    try { hotspotInfo = await window.electronAPI.syncGetStatus(); } catch (e) {}
  }

  const firstUrl = (hotspotInfo && hotspotInfo.running && hotspotInfo.urls && hotspotInfo.urls[0])
    ? `${hotspotInfo.urls[0]}/?pin=${hotspotInfo.pin}`
    : 'http://192.168.137.1:8080/?pin=1234';

  root.innerHTML = `
    <div class="tool-grid no-print">
      <div class="tool-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3>1. QR-Schild / Etikett erstellen</h3>
        <div style="display:flex; gap:5px; flex-wrap:wrap;">
          ${[
            ['hotspot', 'Hotspot & WLAN'],
            ['br', 'BR-Stellplätze'],
            ['material', 'Materialboxen'],
            ['custom', 'Freitext / Link']
          ].map(([id, lbl]) => `
            <button type="button" class="tool-btn ${qrActiveMode === id ? 'tool-btn-primary' : 'tool-btn-ghost'} tool-btn-sm" onclick="switchQrMode('${id}')">${lbl}</button>
          `).join('')}
        </div>

        <div id="qr-mode-form"></div>
      </div>

      <div class="tool-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <h3 style="margin:0;">Druckbogen &amp; Gespeicherte QR-Schilder (${qrItems.length})</h3>
          <div style="display:flex; gap:6px;">
            <button type="button" class="tool-btn tool-btn-primary tool-btn-sm" onclick="window.print()">Schilder drucken / PDF</button>
            ${qrItems.length > 0 ? `<button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="clearAllQrItems()">Alle leeren</button>` : ''}
          </div>
        </div>
        <div id="qr-cards-preview" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:12px;"></div>
      </div>
    </div>

    <!-- DRUCKANSICHT FÜR A4-SCHILDER -->
    <div id="qr-print-sheet" style="display:none;"></div>
  `;

  renderQrModeForm(firstUrl, hotspotInfo);
  renderQrCards();
}

function renderQrModeForm(firstUrl, hotspotInfo) {
  const box = document.getElementById('qr-mode-form');
  if (!box) return;

  if (qrActiveMode === 'hotspot') {
    const runningBadge = hotspotInfo && hotspotInfo.running
      ? `<div class="tool-alert tool-alert-ok" style="margin:0;">Hotspot läuft! PIN: <strong>${escQr(hotspotInfo.pin)}</strong> (${escQr(firstUrl)})</div>`
      : `<div class="tool-alert tool-alert-info" style="margin:0;">Hotspot-URL kann manuell angepasst oder bei laufendem Hotspot automatisch ausgelesen werden.</div>`;
    box.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${runningBadge}
        <div><label class="tool-lbl">Titel auf Aushang</label><input type="text" id="qr-hs-title" class="tool-inp" value="THW FOKUS Tablet-Zugang"></div>
        <div><label class="tool-lbl">Hotspot-URL inkl. PIN</label><input type="text" id="qr-hs-url" class="tool-inp tool-mono" value="${escQr(firstUrl)}"></div>
        <button type="button" class="tool-btn tool-btn-success" onclick="addHotspotQrCard()">+ Tablet-Zugangs-QR auf Druckbogen</button>

        <hr style="border:0; border-top:1px solid var(--border-color); margin:4px 0;">
        <div style="font-size:12px; font-weight:700; color:#93c5fd;">WLAN-Auto-Connect QR (für Kamera-Scan):</div>
        <div class="tool-row-2">
          <div><label class="tool-lbl">WLAN-Name (SSID)</label><input type="text" id="qr-wifi-ssid" class="tool-inp" value="THW-FOKUS-ZTr"></div>
          <div><label class="tool-lbl">WLAN-Passwort (WPA2)</label><input type="text" id="qr-wifi-pass" class="tool-inp" placeholder="Passwort"></div>
        </div>
        <button type="button" class="tool-btn tool-btn-primary" onclick="addWifiQrCard()">+ WLAN-QR-Code hinzufügen</button>
      </div>
    `;
  } else if (qrActiveMode === 'br') {
    let brSlots = [];
    try { brSlots = JSON.parse(localStorage.getItem('thw_br_slots_v1') || '[]') || []; } catch (e) {}
    box.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${brSlots.length > 0 ? `<button type="button" class="tool-btn tool-btn-primary" onclick="importAllBrSlotsToQr()">Alle ${brSlots.length} BR-Stellplätze aus BR-Modul übernehmen</button>` : ''}
        <div class="tool-row-3">
          <div><label class="tool-lbl">Sektor / Bereich</label><input type="text" id="qr-br-sec" class="tool-inp" value="Sektor A"></div>
          <div><label class="tool-lbl">Von Nr.</label><input type="number" id="qr-br-from" class="tool-inp" min="1" value="1"></div>
          <div><label class="tool-lbl">Bis Nr.</label><input type="number" id="qr-br-to" class="tool-inp" min="1" value="6"></div>
        </div>
        <button type="button" class="tool-btn tool-btn-success" onclick="generateBrSlotBatch()">+ Stellplatz-Schilder Serie erzeugen</button>
      </div>
    `;
  } else if (qrActiveMode === 'material') {
    let matItems = [];
    try { matItems = JSON.parse(localStorage.getItem('thw_material_items_v1') || '[]') || []; } catch (e) {}
    box.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${matItems.length > 0 ? `<button type="button" class="tool-btn tool-btn-primary" onclick="importMaterialItemsToQr()">Materialpositionen (${matItems.length}) als QR-Etiketten übernehmen</button>` : '<div class="tool-alert tool-alert-info" style="margin:0;">Noch kein Material im Materialmodul erfasst – oder manuell anlegen:</div>'}
        <div><label class="tool-lbl">Gerät / Box-Name</label><input type="text" id="qr-mat-name" class="tool-inp" placeholder="z. B. Kiste 04 – Tauchpumpe TP 4-1"></div>
        <div><label class="tool-lbl">Inventar- / Herkunftskennung</label><input type="text" id="qr-mat-code" class="tool-inp tool-mono" placeholder="z. B. OV-NW | GKW1 | INV-204"></div>
        <button type="button" class="tool-btn tool-btn-success" onclick="addSingleMaterialQr()">+ Material-Etikett hinzufügen</button>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div><label class="tool-lbl">Überschrift auf Schild</label><input type="text" id="qr-cust-title" class="tool-inp" placeholder="z. B. Sammelpunkt / Meldekopf"></div>
        <div><label class="tool-lbl">Untertitel (optional)</label><input type="text" id="qr-cust-sub" class="tool-inp" placeholder="z. B. Kanal 401 G / TEL"></div>
        <div><label class="tool-lbl">QR-Inhalt (URL, Text, Koordinate)</label><textarea id="qr-cust-val" class="tool-txt tool-mono" rows="3" placeholder="Text oder URL..."></textarea></div>
        <button type="button" class="tool-btn tool-btn-success" onclick="addCustomQrCard()">+ QR-Schild hinzufügen</button>
      </div>
    `;
  }
}

function renderQrCards() {
  const wrap = document.getElementById('qr-cards-preview');
  if (!wrap) return;
  if (qrItems.length === 0) {
    wrap.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:26px; color:var(--text-muted);">Noch keine QR-Schilder auf dem Druckbogen. Wähle links eine Kategorie.</div>`;
    return;
  }

  wrap.innerHTML = qrItems.map(item => `
    <div style="background:#ffffff; color:#0f172a; border:2px solid #003399; border-radius:8px; padding:12px; display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; break-inside:avoid;">
      <div style="font-size:10px; font-weight:800; background:#003399; color:#fff; padding:2px 8px; border-radius:4px; text-transform:uppercase;">${escQr(item.category || 'THW FOKUS')}</div>
      <div style="font-size:14px; font-weight:900; line-height:1.25;">${escQr(item.title)}</div>
      <div id="qr-canvas-${escQr(item.id)}" style="padding:6px; background:#fff;"></div>
      <div style="font-size:11px; color:#334155; word-break:break-all;">${escQr(item.subtitle || '')}</div>
      <div class="no-print" style="display:flex; gap:4px; margin-top:4px; width:100%;">
        <button type="button" class="tool-btn tool-btn-primary tool-btn-sm" style="flex:1;" onclick="downloadQrPng('${escQr(item.id)}')">PNG</button>
        <button type="button" class="tool-btn tool-btn-danger tool-btn-sm" onclick="deleteQrItem('${escQr(item.id)}')">X</button>
      </div>
    </div>
  `).join('');

  qrItems.forEach(item => {
    renderQrIntoContainer(document.getElementById(`qr-canvas-${item.id}`), item.payload, 150);
  });
}

window.switchQrMode = function (mode) {
  qrActiveMode = mode;
  renderQrToolApp();
};

function pushQrItem(category, title, subtitle, payload) {
  qrItems.unshift({
    id: 'qr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    _syncTs: Date.now(),
    category, title, subtitle, payload
  });
  saveQrItems();
  renderQrToolApp();
}

window.addHotspotQrCard = function () {
  const title = (document.getElementById('qr-hs-title')?.value || 'THW FOKUS Tablet-Zugang').trim();
  const url = (document.getElementById('qr-hs-url')?.value || '').trim();
  if (!url) return alert('Bitte eine URL eingeben.');
  pushQrItem('HOTSPOT-SYNC', title, url, url);
};

window.addWifiQrCard = function () {
  const ssid = (document.getElementById('qr-wifi-ssid')?.value || '').trim();
  const pass = (document.getElementById('qr-wifi-pass')?.value || '').trim();
  if (!ssid) return alert('Bitte eine WLAN-SSID eingeben.');
  const escW = s => s.replace(/([\\;,:"])/g, '\\$1');
  const payload = `WIFI:T:${pass ? 'WPA' : 'nopass'};S:${escW(ssid)};P:${escW(pass)};;`;
  pushQrItem('WLAN-ZUGANG', `WLAN: ${ssid}`, pass ? 'Mit Kamera scannen zum Verbinden' : 'Offenes WLAN', payload);
};

window.generateBrSlotBatch = function () {
  const sec = (document.getElementById('qr-br-sec')?.value || 'Sektor A').trim();
  const from = Math.max(1, parseInt(document.getElementById('qr-br-from')?.value, 10) || 1);
  const to = Math.min(from + 29, Math.max(from, parseInt(document.getElementById('qr-br-to')?.value, 10) || from));
  for (let i = to; i >= from; i--) {
    const label = `${sec} – Platz ${i}`;
    qrItems.unshift({
      id: 'qr_br_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2, 4),
      _syncTs: Date.now(),
      category: 'BEREITSTELLUNGSRAUM',
      title: label,
      subtitle: 'Stellplatz-Kennung BR',
      payload: `THW-FOKUS|BR|${label}`
    });
  }
  saveQrItems();
  renderQrToolApp();
};

window.importAllBrSlotsToQr = function () {
  let brSlots = [];
  try { brSlots = JSON.parse(localStorage.getItem('thw_br_slots_v1') || '[]') || []; } catch (e) {}
  brSlots.forEach((s, idx) => {
    const label = s.name || s.label || `Stellplatz ${idx + 1}`;
    qrItems.unshift({
      id: 'qr_brs_' + Date.now() + '_' + idx,
      _syncTs: Date.now(),
      category: 'BEREITSTELLUNGSRAUM',
      title: label,
      subtitle: s.type || s.sektor || 'BR-Stellplatz',
      payload: `THW-FOKUS|BR|${label}`
    });
  });
  saveQrItems();
  renderQrToolApp();
};

window.importMaterialItemsToQr = function () {
  let mat = [];
  try { mat = JSON.parse(localStorage.getItem('thw_material_items_v1') || '[]') || []; } catch (e) {}
  mat.slice(0, 30).forEach((m, idx) => {
    const title = m.bezeichnung || `Material ${idx + 1}`;
    const sub = `${m.kategorie || ''} | Menge: ${m.menge || 1} ${m.einheit || ''}`.trim();
    qrItems.unshift({
      id: 'qr_mat_' + Date.now() + '_' + idx,
      _syncTs: Date.now(),
      category: 'MATERIALBOX',
      title,
      subtitle: sub,
      payload: `THW-FOKUS|MAT|${m.id || idx}|${title}|${sub}`
    });
  });
  saveQrItems();
  renderQrToolApp();
};

window.addSingleMaterialQr = function () {
  const name = (document.getElementById('qr-mat-name')?.value || '').trim();
  const code = (document.getElementById('qr-mat-code')?.value || '').trim();
  if (!name) return alert('Bitte Geräte-/Boxnamen eingeben.');
  pushQrItem('MATERIALBOX', name, code || 'Inventar-Etikett', `THW-FOKUS|MAT|${name}|${code}`);
};

window.addCustomQrCard = function () {
  const title = (document.getElementById('qr-cust-title')?.value || 'THW FOKUS Info').trim();
  const sub = (document.getElementById('qr-cust-sub')?.value || '').trim();
  const val = (document.getElementById('qr-cust-val')?.value || '').trim();
  if (!val) return alert('Bitte einen QR-Inhalt eingeben.');
  pushQrItem('THW FOKUS', title, sub, val);
};

window.downloadQrPng = function (id) {
  const box = document.getElementById(`qr-canvas-${id}`);
  if (!box) return;
  const item = qrItems.find(x => x.id === id);
  const canvas = box.querySelector('canvas');
  const img = box.querySelector('img');
  const dataUrl = canvas ? canvas.toDataURL('image/png') : (img ? img.src : '');
  if (!dataUrl) return alert('QR-Grafik konnte nicht exportiert werden.');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `QR_${(item?.title || id).replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, '_')}.png`;
  a.click();
};

window.deleteQrItem = function (id) {
  qrItems = qrItems.filter(x => x.id !== id);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(QR_ITEMS_KEY, id);
  saveQrItems();
  renderQrToolApp();
};

window.clearAllQrItems = function () {
  if (!confirm('Alle QR-Schilder vom Druckbogen entfernen?')) return;
  qrItems.forEach(x => {
    if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(QR_ITEMS_KEY, x.id);
  });
  qrItems = [];
  saveQrItems();
  renderQrToolApp();
};

window.addEventListener('thw-sync-updated', (e) => {
  const keys = (e && e.detail && e.detail.changedKeys) || [];
  if (keys.length === 0 || keys.includes(QR_ITEMS_KEY)) initQrToolModul();
});
document.addEventListener('DOMContentLoaded', initQrToolModul);
