/**
 * bos_parser.js – Strukturierter BOS- & THW-Funkrufnamen-Generator
 * Filtert Organisationen und Fahrzeuge strikt nach Bundesland / Bund (BU)
 */

window.BOS_DATA = null;

function loadBosJsonData(callback) {
  if (window.BOS_DATA) {
    if (callback) callback(window.BOS_DATA);
    return;
  }

  const paths = ['../../core/BOS_Funkrufnamen.json', '../core/BOS_Funkrufnamen.json', 'core/BOS_Funkrufnamen.json'];
  let idx = 0;

  function tryLoad() {
    if (idx >= paths.length) return;
    const xhr = new XMLHttpRequest();
    xhr.open('GET', paths[idx++], true);
    xhr.onload = function() {
      if (this.status === 200 || (this.status === 0 && this.responseText)) {
        try {
          window.BOS_DATA = JSON.parse(this.responseText);
          if (callback) callback(window.BOS_DATA);
        } catch (e) {
          console.error('Fehler beim Parsen von BOS_Funkrufnamen.json:', e);
        }
      } else {
        tryLoad();
      }
    };
    xhr.onerror = tryLoad;
    xhr.send();
  }

  tryLoad();
}

// Liefert nur Organisationen, die im gewählten Bundesland/Bund auch Einträge besitzen
function getFilteredBosOrganizations(bundeslandCode) {
  if (!window.BOS_DATA) return [];

  const orgsWithEntries = new Set();
  (window.BOS_DATA.fahrzeuge || []).forEach(fz => {
    const kennung = fz.kennungen ? (fz.kennungen[bundeslandCode] || '').trim() : '';
    if (kennung && kennung !== '-') {
      (fz.organisationen || []).forEach(oid => orgsWithEntries.add(oid));
    }
  });

  const filtered = (window.BOS_DATA.organisationen || []).filter(org => orgsWithEntries.has(org.id));

  // THW ganz nach oben sortieren, falls vorhanden
  filtered.sort((a, b) => {
    if (a.id === 'THW') return -1;
    if (b.id === 'THW') return 1;
    return a.name.localeCompare(b.name, 'de');
  });

  return filtered;
}

// Für THW: Vordere 2 Ziffern (Taktische Einheit / Gruppe) aus der JSON holen
function getThwUnitsFromJson() {
  if (!window.BOS_DATA) return [];

  return (window.BOS_DATA.fahrzeuge || [])
    .filter(fz => Array.isArray(fz.organisationen) && fz.organisationen.includes('THW'))
    .map(fz => {
      const k = (fz.kennungen && fz.kennungen.BU) ? fz.kennungen.BU.trim() : '';
      const m = k.match(/^(\d{2})\/00$/);
      if (!m) return null;
      return {
        id: fz.id,
        code: m[1],
        kurz: fz.kurz,
        lang: fz.lang,
        stellplatz_typ: fz.stellplatz_typ || 'lkw'
      };
    })
    .filter(Boolean);
}

// Für THW: Hintere 2 Ziffern (Fahrzeug / Funktion) aus der JSON holen
function getThwVehiclesFromJson() {
  if (!window.BOS_DATA) return [];

  return (window.BOS_DATA.fahrzeuge || [])
    .filter(fz => Array.isArray(fz.organisationen) && fz.organisationen.includes('THW'))
    .map(fz => {
      const k = (fz.kennungen && fz.kennungen.BU) ? fz.kennungen.BU.trim() : '';
      const m = k.match(/^--\/(\d{2})$/);
      if (!m) return null;
      return {
        id: fz.id,
        code: m[1],
        kurz: fz.kurz,
        lang: fz.lang,
        stellplatz_typ: fz.stellplatz_typ || 'lkw'
      };
    })
    .filter(Boolean);
}

// Filtert Fahrzeuge nach gewähltem Bundesland/Bund und Organisation
function getFilteredBosVehicles(bundeslandCode, orgId) {
  if (!window.BOS_DATA || !orgId) return [];

  return (window.BOS_DATA.fahrzeuge || []).filter(fz => {
    if (!Array.isArray(fz.organisationen) || !fz.organisationen.includes(orgId)) {
      return false;
    }
    const kennung = fz.kennungen ? (fz.kennungen[bundeslandCode] || '').trim() : '';
    return kennung && kennung !== '-';
  });
}

// Baut den Funkrufnamen sauber zusammen (inkl. THW vordere/hintere 2 Ziffern)
function buildCompleteBosCallsign({
  bundeslandCode,
  orgId,
  vehicleId,
  ort,
  wache,
  ordnungsNr,
  thwEinheitCode,
  thwKfzCode
}) {
  if (!window.BOS_DATA) return '';

  const landObj = (window.BOS_DATA.bundeslaender || []).find(b => b.code === bundeslandCode);
  const orgObj = (window.BOS_DATA.organisationen || []).find(o => o.id === orgId);
  if (!orgObj) return '';

  const orgRufname = orgObj.rufname || '';
  const cleanOrt = (ort || '').trim();

  // Spezieller THW-Aufbau: Heros <Ort> <vordere 2 Ziffern>/<hintere 2 Ziffern>
  if (orgId === 'THW') {
    const front = (thwEinheitCode || '').trim();
    const back = (thwKfzCode || '').trim();
    let numPart = '';
    if (front && back) numPart = `${front}/${back}`;
    else if (front) numPart = `${front}/00`;
    else if (back) numPart = `--/${back}`;

    return [orgRufname, cleanOrt, numPart].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  const fzObj = (window.BOS_DATA.fahrzeuge || []).find(f => f.id === vehicleId);
  if (!fzObj) {
    return [orgRufname, cleanOrt].filter(Boolean).join(' ').trim();
  }

  const kennung = fzObj.kennungen ? (fzObj.kennungen[bundeslandCode] || '').trim() : '';

  if (orgId === 'LUFTRETTUNG') {
    return `${orgRufname} ${kennung}`.trim();
  }

  const cleanWache = (wache || '1').trim();
  const cleanNr = (ordnungsNr || '1').trim();
  const isNumericTkz = /^\d{2,4}$/.test(kennung);

  if (!isNumericTkz || bundeslandCode === 'BU' || bundeslandCode === 'BE') {
    return [orgRufname, cleanOrt, kennung].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  const pattern = landObj ? landObj.pattern : '{ORG} {ORT} {WACHE}/{KENNUNG}-{NR}';
  return pattern
    .replace('{ORG}', orgRufname)
    .replace('{ORT}', cleanOrt)
    .replace('{WACHE}', cleanWache)
    .replace('{KENNUNG}', kennung)
    .replace('{NR}', cleanNr)
    .replace(/\s+/g, ' ')
    .trim();
}

window.loadBosJsonData = loadBosJsonData;
window.getFilteredBosOrganizations = getFilteredBosOrganizations;
window.getThwUnitsFromJson = getThwUnitsFromJson;
window.getThwVehiclesFromJson = getThwVehiclesFromJson;
window.getFilteredBosVehicles = getFilteredBosVehicles;
window.buildCompleteBosCallsign = buildCompleteBosCallsign;