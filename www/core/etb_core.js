/**
 * etb_core.js – Zentrales, synchronisiertes Einsatztagebuch (Fb Fü 2 / THW-DV 1-100)
 * Mit direkter PDF-Archivierung & SHA-256-Integritätskette
 */

const ETB_MASTER_KEY = 'thw_etb_master_v1';
const ETB_META_KEY   = 'thw_etb_meta_v1';

function ensureEtbMigrated() {
  const existing = JSON.parse(localStorage.getItem(ETB_MASTER_KEY) || 'null');
  if (Array.isArray(existing)) return existing;

  const migrated = [];
  const legacyEinsatz = JSON.parse(localStorage.getItem('thw_reg_logs_v1') || '[]');
  const legacyUmzug   = JSON.parse(localStorage.getItem('thw_logs_clean_v19') || '[]');

  const combined = [
    ...legacyEinsatz.slice().reverse().map(x => ({
      quelle: x.bemerkung && x.bemerkung.includes('Bereitstellungsraum') ? 'Bereitstellungsraum' : 'Einsatz',
      text: x.text || '',
      bemerkung: x.veranlassung || '',
      zeit: x.time || new Date().toTimeString().slice(0, 5),
      datum: new Date().toLocaleDateString('de-DE')
    })),
    ...legacyUmzug.slice().reverse().map(x => ({
      quelle: 'Umzug',
      text: x.text || '',
      bemerkung: x.veranlassung || '',
      zeit: x.time || new Date().toTimeString().slice(0, 5),
      datum: new Date().toLocaleDateString('de-DE')
    }))
  ];

  let prevHash = 'GENESIS_THW_FOKUS_ETB';
  combined.forEach((item, index) => {
    if (!item.text.trim()) return;
    const nr = index + 1;
    const entry = {
      id: 'etb_' + Date.now() + '_' + nr,
      nr,
      datum: item.datum,
      zeit: item.zeit,
      quelle: item.quelle,
      text: item.text,
      veranlassung: item.bemerkung,
      storniert: false,
      stornoGrund: '',
      stornoZeit: '',
      prevHash
    };
    entry.hash = computeSyncFingerprint(JSON.stringify(entry));
    prevHash = entry.hash;
    migrated.push(entry);
  });

  localStorage.setItem(ETB_MASTER_KEY, JSON.stringify(migrated));
  return migrated;
}

function computeSyncFingerprint(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0').toUpperCase();
}

async function computeSha256Hex(text) {
  if (window.crypto && window.crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  return computeSyncFingerprint(text);
}

function getCentralEtbEntries() {
  return ensureEtbMigrated();
}

function getCentralEtbMeta() {
  const einsatzMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta') || 'null');
  const def = {
    einsatzName: (einsatzMeta && einsatzMeta.stichwort && einsatzMeta.stichwort !== 'Keine Lage erfasst')
      ? einsatzMeta.stichwort
      : 'Einsatz / Lage',
    einsatzOrt: (einsatzMeta && einsatzMeta.ort) ? einsatzMeta.ort : '',
    fuehrungsstelle: 'Zugtrupp THW',
    etbFuehrer: ''
  };
  const saved = JSON.parse(localStorage.getItem(ETB_META_KEY) || 'null');
  return saved ? Object.assign(def, saved) : def;
}

function saveCentralEtbMeta(meta) {
  localStorage.setItem(ETB_META_KEY, JSON.stringify(meta));
}

function isCurrentMissionArchived() {
  try {
    const activeId = localStorage.getItem('thw_active_mission_id_v1') || '';
    if (!activeId) return false;
    const index = JSON.parse(localStorage.getItem('thw_missions_index_v1') || '[]');
    const rec = index.find(m => m.id === activeId);
    return Boolean(rec && rec.archived);
  } catch (e) {
    return false;
  }
}

function addCentralEtbEntry({ quelle = 'Manuell', text = '', veranlassung = '', customTime = '' }) {
  if (isCurrentMissionArchived()) return null;
  const cleanText = (text || '').trim();
  if (!cleanText) return null;

  const list = ensureEtbMigrated();
  const prevEntry = list.length > 0 ? list[list.length - 1] : null;
  const prevHash = prevEntry ? prevEntry.hash : 'GENESIS_THW_FOKUS_ETB';
  const nr = list.length + 1;

  const now = new Date();
  const sysTime = now.toTimeString().slice(0, 5);
  const eventTime = (customTime && customTime.trim()) ? customTime.trim() : sysTime;
  const isNachtrag = eventTime < sysTime;

  const randId = Math.random().toString(36).slice(2, 7);
  const entry = {
    id: 'etb_' + now.getTime() + '_' + randId,
    timestamp: now.getTime(),
    _syncTs: now.getTime(),
    nr,
    datum: now.toLocaleDateString('de-DE'),
    zeit: eventTime,
    sysTime,
    isNachtrag,
    quelle: quelle || 'Manuell',
    text: cleanText,
    veranlassung: (veranlassung || '').trim(),
    storniert: false,
    stornoGrund: '',
    stornoZeit: '',
    prevHash
  };

  entry.hash = computeSyncFingerprint(
    `${entry.nr}|${entry.datum}|${entry.zeit}|${entry.quelle}|${entry.text}|${entry.veranlassung}|${entry.prevHash}`
  );

  list.push(entry);
  localStorage.setItem(ETB_MASTER_KEY, JSON.stringify(list));

  const legacyMirror = list.slice().reverse().map(e => ({
    id: e.id,
    nr: String(e.nr),
    time: e.zeit,
    text: e.storniert ? `[GESTRICHEN: ${e.stornoGrund}] ${e.text}` : e.text,
    veranlassung: e.veranlassung,
    bemerkung: e.quelle
  }));
  localStorage.setItem('thw_reg_logs_v1', JSON.stringify(legacyMirror));

  return entry;
}

function stornoCentralEtbEntry(entryId, grund) {
  if (isCurrentMissionArchived()) return false;
  const list = ensureEtbMigrated();
  const entry = list.find(e => e.id === entryId);
  if (!entry || entry.storniert) return false;

  const cleanGrund = (grund || '').trim();
  if (!cleanGrund) return false;

  entry.storniert = true;
  entry.stornoGrund = cleanGrund;
  entry.stornoZeit = new Date().toTimeString().slice(0, 5) + ' Uhr';
  entry._syncTs = Date.now();

  localStorage.setItem(ETB_MASTER_KEY, JSON.stringify(list));

  const legacyMirror = list.slice().reverse().map(e => ({
    id: e.id,
    nr: String(e.nr),
    time: e.zeit,
    text: e.storniert ? `[GESTRICHEN: ${e.stornoGrund}] ${e.text}` : e.text,
    veranlassung: e.veranlassung,
    bemerkung: e.quelle
  }));
  localStorage.setItem('thw_reg_logs_v1', JSON.stringify(legacyMirror));
  return true;
}

// Erzeugt das druckfertige Fb Fü 2 HTML mit blauer Kopfzeile & THW-Logo
const FB_FUE_2_LOGO_TEXT_B64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKgAAAAyCAIAAABH1AfGAAAAAXNSR0IArs4c6QAAAAlwSFlzAAAOxAAADsMB2mqY3AAABC1JREFUeF7tXNty6zAITPr//5x6qo6qAloWSXYcm8x5OTHisosAWZk+H4/XI/J5xcQjqn9kn0+5ZG+Lwuje5t4SoKbhK8xMLrgEAkn8JWiMB5HExzG7xIqto/417dLe2ibU+6aNvcqT3ZGR1z5Ux0gr1UPGnEtlSEkRxn4CkJkAeX96klPE6zkFB2zKt6DXmAUujCEho1O2GBKwuqMW8FkzZGozoeehEEnJQFGWYM8HS/2mtKfXfATk+d3mSoo6ZHroIm4WM9d0L8CQOWw6hLlr92tL2/qvF56QcZXidHNBJAUYN0hVjFgBwfwc4AljIlScBne8qM8mKNUPswAynYyxgjkzc5oBUeTumLdMPtUGpDHEfgLMza4nQggTbyo126cZdusu2ENiLYO7liFXMWJtnxbJpAGpChnNeuzQuE2a0M5vJsLE61mj7T3MvKNJxb2GhM/d+vz+69XzgUmF6aSisLl+CjcYfMqSNoFmia9eatVuACcXAB29V4QZDlZFXQE3O2nPShVeRvyqeE6lBxA5f2TYNVI8im7OJ/EO/qANkUPirgS7Da6XAc+Xyuo2HrdnM8UNzIO94Rn4QD7SQxO5EEekY+Gja10KOYNNkIkllPwjnmxdPT96zYbfGRvorg8hKy2LptumubLK5IZXovnQaqvMgJ+mNvCliGhBqe+NdctPNWRq7yF2wtFVTOkgatP5EeKZ8s7IRI8xezA6ozOU2VFA9KHXdZU3sUmOEF96FTCjH0Xl3SDfLiBiBAHi2PlAVpn4bQd6uONdScnPRWBwx39uwOl5QSCJv2kmJPFJ/E0RuGnYueOT+JsicNOwc8f/XlTz75WvkSnGJc1hgQGswWvt8vqofnq3Hcwt9ZLLj8Pgcg0xIVcl993xd9viIm/uS/zAy3B3z32QwDtLfYFp7D6bhDh07d3qBAtJ0wNi1Sh/3VIAZHqf8OeDiWdaGnOnXhGp8A0MH+ZaoBBcwLcMYbH68wVAfC+WLPVyZy7s/YwqLDPzFJecJB7hs+pGtWdjPjMGGkpZcjri689F3F+YDLOiF0Z/LqAv4815RTeR8k2vhRc39NOSH2Px9oI9HfHDKbzrwh4lM0bBVMsPd0w2mINOEo+4a8uPkCOnM2YCrdUCmDO9dPNDVM1WPomXkPbQdFvPzO4/YK2I63TE16LKFLED8JLHX/VHudr92mvqzBB3cCynI/7g+HsllGnqbqXFE19rWqS7/u88LCL5kngJqWi0A4UHJAToI/PUag3CXMt9Ej8F+ADHTDvgz7Su9z3u3/nKduDNaHsO7i0voYKnYwsZwlr3TB/AFgQUgojw4aI+1SHnjnf3zD8Bt6+3AkJYr3W1bbYZmVgMP9JJ/ABoK5dgXlexrvW8s9SvxC91BRHIHR8E7CriSfxVmAzGkcQHAbuKeBJ/FSaDcXwDPvdg7dwjqLEAAAAASUVORK5CYII=";
const FB_FUE_2_LOGO_GEAR_B64 = "data:image/png;base64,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";

function buildFbFu2PrintableHtml(entries, meta, sha256Seal = '') {
  const einsatzMitOrt = [meta.einsatzName, meta.einsatzOrt].filter(Boolean).join(' – ');

  const rowsHtml = entries.map(e => {
    const darst = e.storniert
      ? `<del>${escapeEtbHtml(e.text)}</del><br><strong style="color:#b91c1c;">[GESTRICHEN am ${e.stornoZeit}: ${escapeEtbHtml(e.stornoGrund)}]</strong>`
      : escapeEtbHtml(e.text);

    const bemParts = [];
    if (e.veranlassung) bemParts.push(escapeEtbHtml(e.veranlassung));
    if (e.quelle && e.quelle !== 'Manuell') bemParts.push(`Modul: ${escapeEtbHtml(e.quelle)}`);
    if (e.isNachtrag) bemParts.push(`Nachtrag (${e.sysTime})`);

    return `
      <tr>
        <td style="border-left: 1px solid #000; border-right: 1px solid #000; border-bottom: 1px dotted #444; padding: 6px 4px; text-align: center; font-weight: bold; font-size: 11.5px;">${e.nr}</td>
        <td style="border-left: 1px solid #000; border-right: 1px solid #000; border-bottom: 1px dotted #444; padding: 6px 4px; text-align: center; font-weight: bold; font-size: 11px; white-space: nowrap;">${e.datum}<br>${e.zeit}</td>
        <td style="border-left: 1px solid #000; border-right: 1px solid #000; border-bottom: 1px dotted #444; padding: 6px 8px; font-size: 11.5px;">${darst}</td>
        <td style="border-left: 1px solid #000; border-right: 1px solid #000; border-bottom: 1px dotted #444; padding: 6px 6px; font-size: 10.5px;">${bemParts.join(' | ')}</td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <title>Fb Fü 2 – Einsatztagebuch</title>
  <style>
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      font-family: Arial, Helvetica, sans-serif;
      color: #000000;
      background: #ffffff;
      margin: 0;
      padding: 8px;
    }
    table.fbfue2 {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #000000;
    }
    .fbfue2-blue {
      background-color: #0000FF !important;
      color: #ffffff !important;
    }
    .fbfue2-gray {
      background-color: #f2f2f2 !important;
    }
  </style>
</head>
<body>
  <table class="fbfue2">
    <thead>
      <tr>
        <th style="border: 1px solid #000; padding: 6px 8px; width: 78px; text-align: left; font-size: 13px; font-weight: bold; background: #ffffff !important;">Fb Fü 2</th>
        <th colspan="2" class="fbfue2-blue" style="border: 1px solid #000; padding: 7px; text-align: center; font-size: 16px; font-weight: bold; background-color: #0000FF !important; color: #ffffff !important;">Einsatztagebuch</th>
        <th style="border: 1px solid #000; padding: 4px 6px; width: 175px; text-align: center; vertical-align: middle; background: #ffffff !important;">
          <div style="display: inline-flex; align-items: center; justify-content: center; gap: 6px;">
            <img src="${FB_FUE_2_LOGO_TEXT_B64}" alt="Technisches Hilfswerk" style="height: 22px; width: auto;">
            <img src="${FB_FUE_2_LOGO_GEAR_B64}" alt="THW" style="height: 26px; width: auto;">
          </div>
        </th>
      </tr>
      <tr class="fbfue2-gray">
        <td colspan="3" style="border: 1px solid #000; padding: 6px 8px; font-size: 11.5px; vertical-align: top; background-color: #f2f2f2 !important;">
          <strong>Einsatz:</strong> ${escapeEtbHtml(einsatzMitOrt)}<br>
          <span style="font-size: 10.5px;"><strong>Führungsstelle:</strong> ${escapeEtbHtml(meta.fuehrungsstelle || 'Zugtrupp THW')} &nbsp;|&nbsp; <strong>ETB-Führer:</strong> ${escapeEtbHtml(meta.etbFuehrer || '-')}</span>
        </td>
        <td style="border: 1px solid #000; padding: 6px 8px; font-size: 11.5px; vertical-align: top; background-color: #f2f2f2 !important;">
          <strong>Datum:</strong> ${new Date().toLocaleDateString('de-DE')}<br>
          <strong>Seite:</strong> 1 &nbsp; <strong>von:</strong> 1
        </td>
      </tr>
      <tr class="fbfue2-gray">
        <th style="border: 1px solid #000; padding: 6px 4px; text-align: center; font-size: 11.5px; background-color: #f2f2f2 !important;">Lfd. Nr</th>
        <th style="border: 1px solid #000; padding: 6px 4px; text-align: center; font-size: 11.5px; width: 120px; background-color: #f2f2f2 !important;">Datum / Uhrzeit</th>
        <th style="border: 1px solid #000; padding: 6px 8px; text-align: center; font-size: 11.5px; background-color: #f2f2f2 !important;">Darstellung der Ereignisse</th>
        <th style="border: 1px solid #000; padding: 6px 6px; text-align: center; font-size: 11.5px; width: 175px; background-color: #f2f2f2 !important;">Bemerkungen</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  ${sha256Seal ? `
    <div style="margin-top: 10px; border: 1.5px solid #000; padding: 7px 10px; background: #f8fafc !important; font-family: monospace; font-size: 10px;">
      <strong>REVISIONS-SIEGEL (SHA-256):</strong> ${sha256Seal}
    </div>
  ` : ''}
</body>
</html>`;
}

// Logo als Base64-DataURL laden, damit es sowohl im PDF-Export als auch im Druckdialog sichtbar ist
function loadLogoAsDataUrl() {
  return new Promise((resolve) => {
    const path = window.location.pathname.replace(/\\/g, '/');
    const isSub = path.includes('/etb/') || path.includes('/einsatz/') || path.includes('/br/') || path.includes('/umzug/') || path.includes('/agt/');
    const logoPath = `${isSub ? '../' : ''}assets/logo.png`;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function() {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (e) {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = logoPath;
  });
}

/**
 * Erstellt das revisionssichere PDF-Archiv (Fb Fü 2) + SHA-256 Prüfsummendatei (.etb.json)
 */
async function createRevisionssicheresEtbArchiv() {
  const entries = ensureEtbMigrated();
  const meta = getCentralEtbMeta();
  const exportTimestamp = new Date().toISOString();

  const payloadCore = {
    standard: 'THW-FOKUS-ETB-ARCHIV-V1',
    vorschrift: 'THW-DV 1-100 / FwDV 100 – Unveränderbarer Einsatznachweis',
    erstelltAm: exportTimestamp,
    meta,
    anzahlEintraege: entries.length,
    eintraege: entries
  };

  const sha256 = await computeSha256Hex(JSON.stringify(payloadCore));

  const archiveObject = {
    ...payloadCore,
    integritaet: {
      algorithmus: 'SHA-256',
      pruefsumme: sha256,
      hinweis: 'Jede nachträgliche Änderung an dieser Datei führt zu einer abweichenden Prüfsumme.'
    }
  };

  const safeTitle = (meta.einsatzName || 'Einsatz').replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, '_');
  const dateStamp = new Date().toISOString().slice(0, 10);
  const baseFilename = `ETB_${dateStamp}_${safeTitle}`;
  const jsonContent = JSON.stringify(archiveObject, null, 2);
  const logoDataUrl = '';
  const htmlContent = buildFbFu2PrintableHtml(entries, meta, sha256, logoDataUrl);

  // In Electron: Direkt fertige PDF + schreibgeschützte .etb.json speichern
  if (window.electronAPI && typeof window.electronAPI.saveEtbPdfArchive === 'function') {
    await window.electronAPI.saveEtbPdfArchive({
      baseFilename,
      htmlContent,
      jsonContent
    });
  } else {
    // Im Browser: .etb.json laden & Druckdialog ("Als PDF speichern") mit Farben und Logo öffnen
    triggerTextDownload(`${baseFilename}.etb.json`, jsonContent, 'application/json');
    if (typeof window.printFbFu2Sheet === 'function') {
      window.printFbFu2Sheet(sha256, logoDataUrl);
    }
  }

  return {
    baseFilename,
    sha256,
    count: entries.length
  };
}

function triggerTextDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeEtbHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

window.getCentralEtbEntries = getCentralEtbEntries;
window.getCentralEtbMeta = getCentralEtbMeta;
window.saveCentralEtbMeta = saveCentralEtbMeta;
window.addCentralEtbEntry = addCentralEtbEntry;
window.stornoCentralEtbEntry = stornoCentralEtbEntry;
window.buildFbFu2PrintableHtml = buildFbFu2PrintableHtml;
window.loadLogoAsDataUrl = loadLogoAsDataUrl;
window.createRevisionssicheresEtbArchiv = createRevisionssicheresEtbArchiv;
window.computeSha256Hex = computeSha256Hex;