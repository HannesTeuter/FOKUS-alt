/**
 * vordrucke.js - Individuelle THW Vordruck-Erfassung & DOCX-Befuellung
 * System THW FOKUS
 */

const VORDRUCKE_KATALOG = [
  // FUEHRUNGSVORDRUCKE
  { id: "fuehrung-01", schema: "meldevordruck", kategorie: "Führung", nr: "01", titel: "01 Allgemeiner Meldevordruck (Fb Fu 1)", dateiname: "01_allgemeiner_meldevordruck.doc (Fb Fu 1)(3).docx", pfad: "vordrucke/templates/fuehrung/01_allgemeiner_meldevordruck.doc (Fb Fu 1)(3).docx", typ: "docx" },
  { id: "fuehrung-02", schema: "etb", kategorie: "Führung", nr: "02", titel: "02 Einsatztagebuch (Fb Fu 2)", dateiname: "02_einsatztagebuch.doc (Fb Fu 2).docx", pfad: "vordrucke/templates/fuehrung/02_einsatztagebuch.doc (Fb Fu 2).docx", typ: "docx" },
  { id: "fuehrung-03", schema: "auftrag", kategorie: "Führung", nr: "03", titel: "03 Einsatzauftrag", dateiname: "03_einsatzauftrag.docx", pfad: "vordrucke/templates/fuehrung/03_einsatzauftrag.docx", typ: "docx" },
  { id: "fuehrung-04", schema: "ueberwachung", kategorie: "Führung", nr: "04", titel: "04 Überwachungsliste", dateiname: "04_ueberwachungsliste.docx", pfad: "vordrucke/templates/fuehrung/04_ueberwachungsliste.docx", typ: "docx" },
  { id: "fuehrung-05", schema: "uebersicht", kategorie: "Führung", nr: "05", titel: "05 Einsatzübersicht", dateiname: "05_einsatzuebersicht.docx", pfad: "vordrucke/templates/fuehrung/05_einsatzuebersicht.docx", typ: "docx" },
  { id: "fuehrung-38", schema: "nachricht", kategorie: "Führung", nr: "38", titel: "38 Nachrichtenvordruck", dateiname: "38._nachrichtenvordruck.docx", pfad: "vordrucke/templates/fuehrung/38._nachrichtenvordruck.docx", typ: "docx" },

  // EINHEITENVORDRUCKE
  { id: "einheiten-39", schema: "anforderung", kategorie: "Einheiten", nr: "39", titel: "39 Übersicht angeforderte Kräfte", dateiname: "39. uebersicht_angeforderte_kraefte.docx", pfad: "vordrucke/templates/einheiten/39. uebersicht_angeforderte_kraefte.docx", typ: "docx" },
  { id: "einheiten-40", schema: "schadensmeldung", kategorie: "Einheiten", nr: "40", titel: "40 Schadensmeldung", dateiname: "40_schadensmeldung(1).docx", pfad: "vordrucke/templates/einheiten/40_schadensmeldung(1).docx", typ: "docx" },
  { id: "einheiten-41", schema: "erkundung", kategorie: "Einheiten", nr: "41", titel: "41 Erkundung Infrastrukturschäden Gebäude", dateiname: "41_erkundung_infrastrukturschaeden_gebaude.docx", pfad: "vordrucke/templates/einheiten/41_erkundung_infrastrukturschaeden_gebaude.docx", typ: "docx" },
  { id: "einheiten-42", schema: "verpflegung", kategorie: "Einheiten", nr: "42", titel: "42 Anforderung Einsatzverpflegung", dateiname: "42_anforderung_einsatzverpflegung.docx", pfad: "vordrucke/templates/einheiten/42_anforderung_einsatzverpflegung.docx", typ: "docx" },
  { id: "einheiten-43", schema: "abschlussmeldung", kategorie: "Einheiten", nr: "43", titel: "43 Einsatzabschlussmeldung", dateiname: "43_einsatzabschlussmeldung.docx", pfad: "vordrucke/templates/einheiten/43_einsatzabschlussmeldung.docx", typ: "docx" },
  { id: "einheiten-44", schema: "betriebsbuch", kategorie: "Einheiten", nr: "44", titel: "44 Technisches Betriebsbuch", dateiname: "44_technisches_betriebsbuch.docx", pfad: "vordrucke/templates/einheiten/44_technisches_betriebsbuch.docx", typ: "docx" },
  { id: "einheiten-45", schema: "funkplan", kategorie: "Einheiten", nr: "45", titel: "45 Funkplan", dateiname: "45_funkplan(1).docx", pfad: "vordrucke/templates/einheiten/45_funkplan(1).docx", typ: "docx" },
  { id: "einheiten-46", schema: "gespraechsliste", kategorie: "Einheiten", nr: "46", titel: "46 Gesprächsliste", dateiname: "46_gespraechsliste.docx", pfad: "vordrucke/templates/einheiten/46_gespraechsliste.docx", typ: "docx" }
];

const EBB_TYPEN = [
  ["01", "B_ASH", "Bergungsgruppe ASH"],
  ["02", "B", "Bergungsgruppe (B)"],
  ["03", "BrB", "Brückenbau"],
  ["04", "BT", "Bergungstauchen"],
  ["05", "E", "Elektroversorgung"],
  ["06", "ENT", "Einsatznachsorgeteam (ENT)"],
  ["07", "ESS", "Trupp Einsatzstellensicherung (ESS)"],
  ["08", "F", "Fachgruppe Führungsunterstützung"],
  ["09", "I", "Infrastruktur"],
  ["10", "K_A", "Kran Typ A"],
  ["11", "K_B", "Kran Typ B"],
  ["12", "Log-M", "Fachgruppe Logistik-Materialwirtschaft"],
  ["13", "Log-TL", "Trupp Logistik-Tanklogistik"],
  ["14", "Log-TS", "Trupp Schwerer Transport"],
  ["15", "Log-V", "Trupp Logistik-Verbrauchsgüterversorgung"],
  ["16", "Log-VG", "Fachgruppe Logistik-Verpflegung"],
  ["17", "MHP", "Mobile Hochwasserpumpe"],
  ["18", "MT", "Messtrupp"],
  ["19", "N", "Notversorgung und Notinstandsetzung"],
  ["20", "O_A", "Ortung Typ A"],
  ["21", "O_B", "Ortung Typ B"],
  ["22", "O_C", "Ortung Typ C"],
  ["23", "Oel_A", "Ölschaden Typ A"],
  ["24", "Oel_B", "Ölschaden Typ B"],
  ["25", "Oel_C", "Ölschaden Typ C"],
  ["26", "R_A_Kette", "Räumen Typ A (Kette)"],
  ["27", "R_A_Rad", "Räumen Typ A (Rad)"],
  ["28", "R_B", "Räumen Typ B"],
  ["29", "R_C", "Räumen Typ C"],
  ["30", "SB_A", "Schwere Bergung Typ A (SB A)"],
  ["31", "SB_B", "Schwere Bergung Typ B (SB B)"],
  ["32", "Sonst", "Sonstige Einheiten"],
  ["33", "Sp", "Sprengen"],
  ["34", "Stab", "Stab"],
  ["35", "TW", "Trinkwasserversorgung"],
  ["36", "UL", "Trupp Unbemannte Luftfahrtsysteme (Drohnen)"],
  ["37", "W_A", "Wassergefahren Typ A"],
  ["38", "W_B", "Wassergefahren Typ B"],
  ["39", "WP_A", "Wasserschaden/Pumpen Typ A"],
  ["40", "WP_B", "Wasserschaden/Pumpen Typ B"],
  ["41", "WP_C", "Wasserschaden/Pumpen Typ C"],
  ["42", "ZTr_FZ_FK", "Zugtrupp Fachzug Führung/Kommunikation (ZTr FZ FK)"],
  ["43", "ZTr_FZ_Log", "Zugtrupp Fachzug Logistik (ZTr FZ Log)"],
  ["44", "ZTr_TZ", "Zugtrupp Technischer Zug (ZTr TZ)"]
];

EBB_TYPEN.forEach(([nr, code, name]) => {
  // B_ASH ist eine .docx Datei, alle anderen sind noch .dotx
  const dateiEndung = (code === "B_ASH") ? "docx" : "dotx";
  const dateiname = `06-${code}_Erfassungsbogen.${dateiEndung}`;

  VORDRUCKE_KATALOG.push({
    id: `ebb-${nr}`,
    schema: "ebb",
    kategorie: "EBB",
    nr: "06",
    titel: `06-${code} Erfassungsbogen (${name})`,
    dateiname: dateiname,
    pfad: `templates/ebb/${dateiname}`,
    typ: dateiEndung
  });
});

let aktiverVordruckFilter = "Alle";
let vordruckSuchbegriff = "";
let aktivesVordruckItem = null;

window._tmpUebersichtZeilen = [];
window._tmpUeberwachungZeilen = [];
window._tmpKraefteZeilen = [];
window._tmpTbbZeilen = [];
window._tmpFunkZeilen = [];
window._tmpGespraechZeilen = [];

// SYSTEM-SYNCHRONISATION (ZWEI-WEGE ZU EINSATZ- UND UMZUGS-MODUL)
function getSystemMeta() {
  // Prüfe zuerst Einsatz-Meta, dann Umzug/Sperrdienst-Zeiten
  const einsatzMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta') || "{}");
  const umzugTimes = JSON.parse(localStorage.getItem('thw_cfg_times') || "{}");

  const einsatzName = einsatzMeta.stichwort || einsatzMeta.einsatzName || (umzugTimes.eventName ? `Umzug/Absicherung: ${umzugTimes.eventName}` : "Einsatz THW");
  const ort = einsatzMeta.ort || umzugTimes.eventLocation || "";

  return {
    einsatzName: einsatzName,
    stichwort: einsatzName,
    ort: ort,
    leiter: einsatzMeta.leiter || umzugTimes.leiter || ""
  };
}

function getSystemUnits() {
  let combinedUnits = [];

  // Einheiten aus dem Einsatzmodul laden
  const einsatzUnits = JSON.parse(localStorage.getItem('thw_units_v1') || "[]");
  einsatzUnits.forEach(u => {
    combinedUnits.push({
      id: u.id,
      name: u.name || u.funk,
      strength: u.strength || u.staerke || "0/1/8/9",
      status: u.status || "4",
      location: u.location || u.auftrag || "",
      fzg: u.fzg || "",
      source: "einsatz"
    });
  });

  // Fahrzeuge & Einheiten aus dem Umzugsmodul laden (thw_fzg_clean_v19)
  const umzugFzg = JSON.parse(localStorage.getItem('thw_fzg_clean_v19') || "[]");
  umzugFzg.forEach(f => {
    // Prüfen, ob nicht bereits unter Einsatz-Einheiten vorhanden
    const exists = combinedUnits.some(u => u.name.toLowerCase() === (f.funk || f.name || "").toLowerCase());
    if (!exists && (f.funk || f.name)) {
      combinedUnits.push({
        id: f.id || `umzug_fzg_${Date.now()}`,
        name: f.funk || f.name,
        strength: f.besatzung || f.staerke || "0/1/3/4",
        status: f.status || "2",
        location: f.standort || f.posten || "Strecke",
        fzg: f.kennzeichen || f.typ || "",
        source: "umzug"
      });
    }
  });

  return combinedUnits;
}

function getSystemLogs() {
  // Lädt die Logs aus dem Einsatzmodul oder dem Umzugsmodul
  const einsatzLogs = JSON.parse(localStorage.getItem('thw_reg_logs_v1') || "[]");
  const umzugLogs = JSON.parse(localStorage.getItem('thw_logs_clean_v19') || "[]");

  // Wenn Einsatzlogs vorhanden sind, diese nutzen; sonst die Umzugslogs
  if (einsatzLogs.length > 0) {
    return einsatzLogs;
  }

  // Umzugslogs auf das einheitliche Format abbilden
  return umzugLogs.map((l, idx) => ({
    id: l.id || Date.now() + idx,
    nr: (l.nr || idx + 1).toString(),
    time: l.time || l.uhrzeit || "",
    actualCreatedAt: l.actualCreatedAt || l.time || "",
    isNachtrag: !!l.isNachtrag,
    text: l.text || l.meldung || l.inhalt || "",
    veranlassung: l.veranlassung || l.massnahme || "-",
    bemerkung: l.bemerkung || (l.isNachtrag ? `[Nachtrag]` : ""),
    zeichen: l.zeichen || ""
  }));
}

function syncUnitToSystem(unitData) {
  if (!unitData || !unitData.name || unitData.name.trim() === '') return;
  const cleanName = unitData.name.trim();

  // In Einsatz-Modul spiegeln (thw_units_v1)
  const units = JSON.parse(localStorage.getItem('thw_units_v1') || "[]");
  const existingIdx = units.findIndex(u => (u.name || u.funk || '').toLowerCase() === cleanName.toLowerCase());

  const unitObj = {
    id: unitData.id || (existingIdx >= 0 ? units[existingIdx].id : `unit_${Date.now()}`),
    name: cleanName,
    funk: cleanName,
    strength: unitData.strength || "0/1/8/9",
    staerke: unitData.strength || "0/1/8/9",
    status: unitData.status || "4",
    location: unitData.location || "",
    fzg: unitData.fzg || "",
    task: unitData.task || "",
    updated: new Date().toISOString()
  };

  if (existingIdx >= 0) {
    units[existingIdx] = Object.assign(units[existingIdx], unitObj);
  } else {
    units.push(unitObj);
  }
  localStorage.setItem('thw_units_v1', JSON.stringify(units));

  // Zusätzlich in Umzugs-Fahrzeuge (thw_fzg_clean_v19) spiegeln
  const fzgList = JSON.parse(localStorage.getItem('thw_fzg_clean_v19') || "[]");
  const fzgIdx = fzgList.findIndex(f => (f.funk || f.name || '').toLowerCase() === cleanName.toLowerCase());
  const fzgObj = {
    id: fzgIdx >= 0 ? fzgList[fzgIdx].id : `fzg_${Date.now()}`,
    funk: cleanName,
    name: cleanName,
    typ: unitData.fzg || "THW",
    status: unitData.status || "2",
    standort: unitData.location || ""
  };

  if (fzgIdx >= 0) {
    fzgList[fzgIdx] = Object.assign(fzgList[fzgIdx], fzgObj);
  } else {
    fzgList.push(fzgObj);
  }
  localStorage.setItem('thw_fzg_clean_v19', JSON.stringify(fzgList));
}


// ----- TABELLEN-ZEILEN RENDERER ------

// EINSATZUEBERSICHT (FB FU 5)
function renderUebersichtRowsHtml(zeilen) {
  if (!zeilen || !Array.isArray(zeilen) || zeilen.length === 0) {
    zeilen = [{ einheit: '', alarmstufe: '1', marsch: '', staerke: '', eintreffen: '', einsatz_seit: '', auftrag: '', einsatzort: '', ende_vor: '', ende_real: '' }];
  }
  return zeilen.map((z, idx) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="einheit" value="${z.einheit || ''}" placeholder="Einheit / FGr"></td>
      <td style="padding: 4px;">
        <select class="vf-inp-sm" data-idx="${idx}" data-field="alarmstufe">
          <option value="1" ${z.alarmstufe === '1' ? 'selected' : ''}>1</option>
          <option value="2" ${z.alarmstufe === '2' ? 'selected' : ''}>2</option>
        </select>
      </td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="marsch" value="${z.marsch || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="staerke" value="${z.staerke || ''}" placeholder="0/1/8/9"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="eintreffen" value="${z.eintreffen || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="einsatz_seit" value="${z.einsatz_seit || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="auftrag" value="${z.auftrag || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="einsatzort" value="${z.einsatzort || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="ende_vor" value="${z.ende_vor || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="ende_real" value="${z.ende_real || ''}"></td>
      <td style="padding: 4px; text-align: center;">
        <button type="button" onclick="removeUebersichtZeile(${idx})" style="background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer; font-size: 14px;">X</button>
      </td>
    </tr>
  `).join('');
}
window.addUebersichtZeile = function() {
  saveCurrentUebersichtTableInputs();
  window._tmpUebersichtZeilen.push({ einheit: '', alarmstufe: '1', marsch: '', staerke: '', eintreffen: '', einsatz_seit: '', auftrag: '', einsatzort: '', ende_vor: '', ende_real: '' });
  const container = document.getElementById("tbl-uebersicht-rows");
  if (container) container.innerHTML = renderUebersichtRowsHtml(window._tmpUebersichtZeilen);
};
window.removeUebersichtZeile = function(idx) {
  saveCurrentUebersichtTableInputs();
  if (window._tmpUebersichtZeilen.length > 1) {
    window._tmpUebersichtZeilen.splice(idx, 1);
    const container = document.getElementById("tbl-uebersicht-rows");
    if (container) container.innerHTML = renderUebersichtRowsHtml(window._tmpUebersichtZeilen);
  }
};
function saveCurrentUebersichtTableInputs() {
  document.querySelectorAll("#tbl-uebersicht-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"));
    const field = inp.getAttribute("data-field");
    if (window._tmpUebersichtZeilen[idx]) window._tmpUebersichtZeilen[idx][field] = inp.value;
  });
}

// UEBERWACHUNGSLISTE (FB FU 4)
function renderUeberwachungRowsHtml(zeilen) {
  if (!zeilen || !Array.isArray(zeilen) || zeilen.length === 0) {
    zeilen = [{ lfd_nr: '1', zeit: '', auftraggeber: '', inhalt: '', erledigt: '' }];
  }
  return zeilen.map((z, idx) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 4px; width: 50px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="lfd_nr" value="${z.lfd_nr || (idx + 1)}"></td>
      <td style="padding: 4px; width: 120px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="zeit" value="${z.zeit || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="auftraggeber" value="${z.auftraggeber || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="inhalt" value="${z.inhalt || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="erledigt" value="${z.erledigt || ''}"></td>
      <td style="padding: 4px; text-align: center; width: 30px;">
        <button type="button" onclick="removeUeberwachungZeile(${idx})" style="background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer; font-size: 14px;">X</button>
      </td>
    </tr>
  `).join('');
}
window.addUeberwachungZeile = function() {
  saveCurrentUeberwachungTableInputs();
  window._tmpUeberwachungZeilen.push({
    lfd_nr: String(window._tmpUeberwachungZeilen.length + 1),
    zeit: '',
    auftraggeber: '',
    inhalt: '',
    erledigt: ''
  });
  const container = document.getElementById("tbl-ueberwachung-rows");
  if (container) container.innerHTML = renderUeberwachungRowsHtml(window._tmpUeberwachungZeilen);
};

window.removeUeberwachungZeile = function(idx) {
  saveCurrentUeberwachungTableInputs();
  if (window._tmpUeberwachungZeilen.length > 1) {
    window._tmpUeberwachungZeilen.splice(idx, 1);
    const container = document.getElementById("tbl-ueberwachung-rows");
    if (container) container.innerHTML = renderUeberwachungRowsHtml(window._tmpUeberwachungZeilen);
  }
};

function saveCurrentUeberwachungTableInputs() {
  document.querySelectorAll("#tbl-ueberwachung-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"), 10);
    const field = inp.getAttribute("data-field");
    if (window._tmpUeberwachungZeilen[idx]) window._tmpUeberwachungZeilen[idx][field] = inp.value;
  });
}

window.addFunkZeile = function() {
  saveCurrentFunkInputs();
  window._tmpFunkZeilen.push({ lfd_nr: (window._tmpFunkZeilen.length + 1).toString(), einheit: '', rufname: '', kanal: '', verkehrsform: '', bemerkung: '' });
  const container = document.getElementById("tbl-funk-rows");
  if (container) container.innerHTML = renderFunkRowsHtml(window._tmpFunkZeilen);
};

window.removeFunkZeile = function(idx) {
  saveCurrentFunkInputs();
  if (window._tmpFunkZeilen.length > 1) {
    window._tmpFunkZeilen.splice(idx, 1);
    const container = document.getElementById("tbl-funk-rows");
    if (container) container.innerHTML = renderFunkRowsHtml(window._tmpFunkZeilen);
  }
};

function saveCurrentFunkInputs() {
  document.querySelectorAll("#tbl-funk-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"), 10);
    const field = inp.getAttribute("data-field");
    if (window._tmpFunkZeilen[idx]) window._tmpFunkZeilen[idx][field] = inp.value;
  });
}


// EBB HELFER-TABELLE (DYNAMISCH IM FOKUS-DESIGN)
window._tmpEbbHelferZeilen = [];

function renderEbbHelferRowsHtml(helferListe = []) {
  const list = helferListe.length > 0 ? helferListe : [
    { name: '', funktion: 'He', zusatz: '', ov: '', mobil: '' }
  ];

  return list.map((h, idx) => `
    <tr class="ebb-helfer-row" data-idx="${idx}" style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 4px; width: 90px;">
        <select class="vf-inp-sm ebb-h-funktion" data-idx="${idx}">
          <option value="He" ${h.funktion === 'He' ? 'selected' : ''}>He</option>
          <option value="KF" ${h.funktion === 'KF' ? 'selected' : ''}>KF</option>
          <option value="Kö" ${h.funktion === 'Kö' ? 'selected' : ''}>Kö</option>
          <option value="Sani" ${h.funktion === 'Sani' ? 'selected' : ''}>Sani</option>
          <option value="Sonst" ${h.funktion === 'Sonst' ? 'selected' : ''}>Sonst</option>
        </select>
      </td>
      <td style="padding: 4px; width: 120px;">
        <input type="text" class="vf-inp-sm ebb-h-zusatz" data-idx="${idx}" placeholder="z. B. AGT, Masch." value="${h.zusatz || ''}">
      </td>
      <td style="padding: 4px;">
        <input type="text" class="vf-inp-sm ebb-h-name" data-idx="${idx}" placeholder="Name, Vorname" value="${h.name || ''}">
      </td>
      <td style="padding: 4px; width: 140px;">
        <input type="text" class="vf-inp-sm ebb-h-ov" data-idx="${idx}" placeholder="OV" value="${h.ov || ''}">
      </td>
      <td style="padding: 4px; width: 160px;">
        <input type="text" class="vf-inp-sm ebb-h-mobil" data-idx="${idx}" placeholder="Mobil / Funk" value="${h.mobil || ''}">
      </td>
      <td style="padding: 4px; text-align: center; width: 32px;">
        <button type="button" onclick="removeEbbHelferZeile(${idx})" style="background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer; font-size: 14px;" title="Helfer entfernen">✕</button>
      </td>
    </tr>
  `).join('');
}

window.addEbbHelferZeile = function() {
  saveCurrentEbbHelferInputs();
  window._tmpEbbHelferZeilen.push({ name: '', funktion: 'He', zusatz: '', ov: '', mobil: '' });
  const tbody = document.getElementById("tbl-ebb-helfer-rows");
  if (tbody) tbody.innerHTML = renderEbbHelferRowsHtml(window._tmpEbbHelferZeilen);
};

window.removeEbbHelferZeile = function(idx) {
  saveCurrentEbbHelferInputs();
  if (window._tmpEbbHelferZeilen.length > 1) {
    window._tmpEbbHelferZeilen.splice(idx, 1);
  } else {
    window._tmpEbbHelferZeilen = [{ name: '', funktion: 'He', zusatz: '', ov: '', mobil: '' }];
  }
  const tbody = document.getElementById("tbl-ebb-helfer-rows");
  if (tbody) tbody.innerHTML = renderEbbHelferRowsHtml(window._tmpEbbHelferZeilen);
};

function saveCurrentEbbHelferInputs() {
  document.querySelectorAll("#tbl-ebb-helfer-rows tr.ebb-helfer-row").forEach(row => {
    const idx = parseInt(row.getAttribute("data-idx"), 10);
    if (!window._tmpEbbHelferZeilen[idx]) return;
    window._tmpEbbHelferZeilen[idx] = {
      funktion: row.querySelector('.ebb-h-funktion')?.value || 'He',
      zusatz: row.querySelector('.ebb-h-zusatz')?.value || '',
      name: row.querySelector('.ebb-h-name')?.value || '',
      ov: row.querySelector('.ebb-h-ov')?.value || '',
      mobil: row.querySelector('.ebb-h-mobil')?.value || ''
    };
  });
}
window.addKraefteZeile = function() {
  saveCurrentKraefteTableInputs();
  window._tmpKraefteZeilen.push({ kraefte: '', ort: '', angefordert: '', zugesagt: '', staerke: '', ende: '', bemerkung: '' });
  const container = document.getElementById("tbl-kraefte-rows");
  if (container) container.innerHTML = renderKraefteRowsHtml(window._tmpKraefteZeilen);
};
window.removeKraefteZeile = function(idx) {
  saveCurrentKraefteTableInputs();
  if (window._tmpKraefteZeilen.length > 1) {
    window._tmpKraefteZeilen.splice(idx, 1);
    const container = document.getElementById("tbl-kraefte-rows");
    if (container) container.innerHTML = renderKraefteRowsHtml(window._tmpKraefteZeilen);
  }
};
function saveCurrentKraefteTableInputs() {
  document.querySelectorAll("#tbl-kraefte-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"));
    const field = inp.getAttribute("data-field");
    if (window._tmpKraefteZeilen[idx]) window._tmpKraefteZeilen[idx][field] = inp.value;
  });
}

// TECHNISCHES BETRIEBSBUCH (FB FU 44)
function renderTbbRowsHtml(zeilen) {
  if (!zeilen || !Array.isArray(zeilen) || zeilen.length === 0) {
    zeilen = [{ lfd_nr: '1', zeit: '', personal_dienst: '', kanal: '', an_von: '', vorgang: '', quittung: '' }];
  }
  return zeilen.map((z, idx) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 4px; width: 40px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="lfd_nr" value="${z.lfd_nr || (idx + 1)}"></td>
      <td style="padding: 4px; width: 110px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="zeit" value="${z.zeit || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="personal_dienst" value="${z.personal_dienst || ''}"></td>
      <td style="padding: 4px; width: 90px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="kanal" value="${z.kanal || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="an_von" value="${z.an_von || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="vorgang" value="${z.vorgang || ''}"></td>
      <td style="padding: 4px; width: 80px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="quittung" value="${z.quittung || ''}"></td>
      <td style="padding: 4px; text-align: center; width: 30px;"><button type="button" onclick="removeTbbZeile(${idx})" style="background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer;">X</button></td>
    </tr>
  `).join('');
}
window.addTbbZeile = function() {
  saveCurrentTbbInputs();
  window._tmpTbbZeilen.push({ lfd_nr: (window._tmpTbbZeilen.length + 1).toString(), zeit: '', personal_dienst: '', kanal: '', an_von: '', vorgang: '', quittung: '' });
  const container = document.getElementById("tbl-tbb-rows");
  if (container) container.innerHTML = renderTbbRowsHtml(window._tmpTbbZeilen);
};
window.removeTbbZeile = function(idx) {
  saveCurrentTbbInputs();
  if (window._tmpTbbZeilen.length > 1) {
    window._tmpTbbZeilen.splice(idx, 1);
    const container = document.getElementById("tbl-tbb-rows");
    if (container) container.innerHTML = renderTbbRowsHtml(window._tmpTbbZeilen);
  }
};
function saveCurrentTbbInputs() {
  document.querySelectorAll("#tbl-tbb-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"));
    const field = inp.getAttribute("data-field");
    if (window._tmpTbbZeilen[idx]) window._tmpTbbZeilen[idx][field] = inp.value;
  });
}

// FUNKPLAN (FB FU 45)
function renderFunkRowsHtml(zeilen) {
  if (!zeilen || !Array.isArray(zeilen) || zeilen.length === 0) {
    zeilen = [{ lfd_nr: '1', einheit: '', rufname: '', kanal: '', verkehrsform: '', bemerkung: '' }];
  }
  return zeilen.map((z, idx) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 4px; width: 40px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="lfd_nr" value="${z.lfd_nr || (idx + 1)}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="einheit" value="${z.einheit || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="rufname" value="${z.rufname || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="kanal" value="${z.kanal || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="verkehrsform" value="${z.verkehrsform || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="bemerkung" value="${z.bemerkung || ''}"></td>
      <td style="padding: 4px; text-align: center; width: 30px;"><button type="button" onclick="removeFunkZeile(${idx})" style="background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer;">X</button></td>
    </tr>
  `).join('');
}
window.addFunkZeile = function() {
  saveCurrentFunkInputs();
  window._tmpFunkZeilen.push({ lfd_nr: (window._tmpFunkZeilen.length + 1).toString(), einheit: '', rufname: '', kanal: '', verkehrsform: '', bemerkung: '' });
  const container = document.getElementById("tbl-funk-rows");
  if (container) container.innerHTML = renderFunkRowsHtml(window._tmpFunkZeilen);
  window.removeFunkZeile = function(idx) {
    saveCurrentFunkInputs();
  if (window._tmpFunkZeilen.length > 1) {
    window._tmpFunkZeilen.splice(idx, 1);
    const container = document.getElementById("tbl-funk-rows");
    if (container) container.innerHTML = renderFunkRowsHtml(window._tmpFunkZeilen);
  }
};
function saveCurrentFunkInputs() {
  document.querySelectorAll("#tbl-funk-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"));
    const field = inp.getAttribute("data-field");
    if (window._tmpFunkZeilen[idx]) window._tmpFunkZeilen[idx][field] = inp.value;
  });
}

// GESPRAECHSLISTE (FB FU 46)
function renderGespraechRowsHtml(zeilen) {
  if (!zeilen || !Array.isArray(zeilen) || zeilen.length === 0) {
    zeilen = [{ lfd_nr: '1', teilnehmer: '', ziel_nummer: '', dauer_sek: '' }];
  }
  return zeilen.map((z, idx) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 4px; width: 50px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="lfd_nr" value="${z.lfd_nr || (idx + 1)}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="teilnehmer" value="${z.teilnehmer || ''}"></td>
      <td style="padding: 4px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="ziel_nummer" value="${z.ziel_nummer || ''}"></td>
      <td style="padding: 4px; width: 130px;"><input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="dauer_sek" value="${z.dauer_sek || ''}"></td>
      <td style="padding: 4px; text-align: center; width: 30px;"><button type="button" onclick="removeGespraechZeile(${idx})" style="background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer;">X</button></td>
    </tr>
  `).join('');
}
window.addGespraechZeile = function() {
  saveCurrentGespraechInputs();
  window._tmpGespraechZeilen.push({ lfd_nr: (window._tmpGespraechZeilen.length + 1).toString(), teilnehmer: '', ziel_nummer: '', dauer_sek: '' });
  const container = document.getElementById("tbl-gespraech-rows");
  if (container) container.innerHTML = renderGespraechRowsHtml(window._tmpGespraechZeilen);
};
window.removeGespraechZeile = function(idx) {
  saveCurrentGespraechInputs();
  if (window._tmpGespraechZeilen.length > 1) {
    window._tmpGespraechZeilen.splice(idx, 1);
    const container = document.getElementById("tbl-gespraech-rows");
    if (container) container.innerHTML = renderGespraechRowsHtml(window._tmpGespraechZeilen);
  }
};
function saveCurrentGespraechInputs() {
  document.querySelectorAll("#tbl-gespraech-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"));
    const field = inp.getAttribute("data-field");
    if (window._tmpGespraechZeilen[idx]) window._tmpGespraechZeilen[idx][field] = inp.value;
  });
}

// EBB HELFER-TABELLE (DYNAMISCH AB HELFER 3)
window._tmpEbbHelferZeilen = [];

function renderEbbHelferRowsHtml(zeilen) {
  if (!zeilen || zeilen.length === 0) {
    return `<tr><td colspan="5" style="text-align:center; padding:10px; color:#64748b;">Keine weiteren Helfer hinzugefügt. Klicke auf "+ Helfer hinzufügen".</td></tr>`;
  }

  return zeilen.map((z, idx) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
      <td style="padding: 4px; width: 100px;">
        <input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="zusatz" value="${z.zusatz || ''}" placeholder="Zusatzfkt.">
      </td>
      <td style="padding: 4px;">
        <input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="name" value="${z.name || ''}" placeholder="Name, Vorname">
      </td>
      <td style="padding: 4px; width: 140px;">
        <input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="ov" value="${z.ov || ''}" placeholder="OV">
      </td>
      <td style="padding: 4px; width: 150px;">
        <input type="text" class="vf-inp-sm" data-idx="${idx}" data-field="mobil" value="${z.mobil || ''}" placeholder="Mobil (D / P)">
      </td>
      <td style="padding: 4px; text-align: center; width: 30px;">
        <button type="button" onclick="removeEbbHelferZeile(${idx})" style="background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer; font-size: 14px;">X</button>
      </td>
    </tr>
  `).join('');
}

window.addEbbHelferZeile = function() {
  saveCurrentEbbHelferInputs();
  const currentOv = document.getElementById("f_ov")?.value || "";
  window._tmpEbbHelferZeilen.push({ zusatz: '', name: '', ov: currentOv, mobil: '' });
  const container = document.getElementById("tbl-ebb-helfer-rows");
  };
  if (container) container.innerHTML = renderEbbHelferRowsHtml(window._tmpEbbHelferZeilen);
};

window.removeEbbHelferZeile = function(idx) {
  saveCurrentEbbHelferInputs();
  window._tmpEbbHelferZeilen.splice(idx, 1);
  const container = document.getElementById("tbl-ebb-helfer-rows");
  if (container) container.innerHTML = renderEbbHelferRowsHtml(window._tmpEbbHelferZeilen);
};

function saveCurrentEbbHelferInputs() {
  document.querySelectorAll("#tbl-ebb-helfer-rows [data-field]").forEach(inp => {
    const idx = parseInt(inp.getAttribute("data-idx"), 10);
    const field = inp.getAttribute("data-field");
    if (window._tmpEbbHelferZeilen[idx]) {
      window._tmpEbbHelferZeilen[idx][field] = inp.value;
    }
  });
}


// HAUPT-INITIALISIERUNG & LISTE
function initVordrucke() {
  const bodyEl = document.querySelector('.module-body');
  if (!bodyEl) return;

  bodyEl.innerHTML = `
    <div style="width: 100%; max-width: 1400px; margin: 0 auto; padding: 10px;">
      
      <div style="background: rgba(255,255,255,0.05); padding: 16px; border-radius: 8px; margin-bottom: 20px; border: 1px solid var(--border-color, rgba(255,255,255,0.1));">
        <div style="display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap;">
          <input type="text" id="vordrucke-search" placeholder="Vordruck nach Nummer, Einheit oder Titel durchsuchen..." 
                 style="flex: 1; min-width: 280px; padding: 10px 14px; border-radius: 6px; border: 1px solid var(--border-color, #444); background: var(--bg-card, #1a2234); color: var(--text-main, #fff); font-size: 14px;">
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;" id="vordrucke-filter-tabs">
          <button class="filter-btn active" data-kat="Alle" style="padding: 8px 16px; border-radius: 6px; border: none; cursor: pointer; background: var(--thw-blue, #003399); color: #fff; font-weight: bold;">Alle (${VORDRUCKE_KATALOG.length})</button>
          <button class="filter-btn" data-kat="Führung" style="padding: 8px 16px; border-radius: 6px; border: none; cursor: pointer; background: rgba(255,255,255,0.1); color: #ccc;">Führung (6)</button>
          <button class="filter-btn" data-kat="Einheiten" style="padding: 8px 16px; border-radius: 6px; border: none; cursor: pointer; background: rgba(255,255,255,0.1); color: #ccc;">Einheiten (8)</button>
          <button class="filter-btn" data-kat="EBB" style="padding: 8px 16px; border-radius: 6px; border: none; cursor: pointer; background: rgba(255,255,255,0.1); color: #ccc;">EBB-Kräfte (44)</button>
        </div>
      </div>

      <div id="vordrucke-liste" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 14px;"></div>
    </div>

    <!-- MODAL FUER DAS SPEZIFISCHE AUSFUELLEN -->
    <div id="vordruck-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.85); z-index: 9999; align-items: center; justify-content: center; backdrop-filter: blur(4px);">
      <div style="background: var(--bg-main, #0f172a); border: 1px solid var(--border-color, #334155); width: 94%; max-width: 950px; max-height: 92vh; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 15px 30px rgba(0,0,0,0.6);">
        
        <div style="padding: 16px 20px; background: var(--thw-blue, #003399); color: #fff; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h3 id="modal-vordruck-titel" style="margin: 0; font-size: 1.15rem; font-weight: bold;">Vordruck ausfüllen</h3>
            <span id="modal-vordruck-subtitle" style="font-size: 11px; opacity: 0.85;">Individuelle Felder</span>
          </div>
          <button onclick="schliesseVordruckModal()" style="background: none; border: none; color: #fff; font-size: 1.6rem; cursor: pointer;">&times;</button>
        </div>

        <div id="modal-vordruck-form" style="padding: 20px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 14px;"></div>

        <div style="padding: 14px 20px; background: rgba(255,255,255,0.03); border-top: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
          <button onclick="generiereWordDokument()" style="padding: 8px 16px; background: var(--thw-blue, #003399); color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">
            Word-Dokument erstellen und herunterladen
          </button>
          <button onclick="speichereLokaleFormulardaten()" style="padding: 8px 14px; background: #10b981; color: #fff; border: none; border-radius: 6px; cursor: pointer;">
            Zwischenspeichern
          </button>
          <button onclick="schliesseVordruckModal()" style="padding: 8px 14px; background: #64748b; color: #fff; border: none; border-radius: 6px; cursor: pointer;">
            Abbrechen
          </button>
        </div>

      </div>
    </div>
  `;

  const searchInput = document.getElementById("vordrucke-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      vordruckSuchbegriff = e.target.value.toLowerCase();
      renderVordruckeListe();
    });
  }

  const filterTabs = document.querySelectorAll("#vordrucke-filter-tabs .filter-btn");
  filterTabs.forEach(btn => {
    btn.addEventListener("click", () => {
      filterTabs.forEach(b => {
        b.style.background = "rgba(255,255,255,0.1)";
        b.style.color = "#ccc";
        b.style.fontWeight = "normal";
      });
      btn.style.background = "var(--thw-blue, #003399)";
      btn.style.color = "#fff";
      btn.style.fontWeight = "bold";
      aktiverVordruckFilter = btn.getAttribute("data-kat");
      renderVordruckeListe();
    });
  });

  renderVordruckeListe();
}

function renderVordruckeListe() {
  const listContainer = document.getElementById("vordrucke-liste");
  if (!listContainer) return;

  const gefiltert = VORDRUCKE_KATALOG.filter(item => {
    const passtKategorie = aktiverVordruckFilter === "Alle" || item.kategorie === aktiverVordruckFilter;
    const passtSuche = !vordruckSuchbegriff || 
      item.titel.toLowerCase().includes(vordruckSuchbegriff) || 
      item.dateiname.toLowerCase().includes(vordruckSuchbegriff);
    return passtKategorie && passtSuche;
  });

  if (gefiltert.length === 0) {
    listContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #888;">Keine Vordrucke gefunden.</div>`;
    return;
  }

  let html = "";
  for (let i = 0; i < gefiltert.length; i++) {
    const item = gefiltert[i];
    html += `
      <div style="background: #ffffff; color: #1e293b; border-radius: 8px; padding: 14px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.2); display: flex; flex-direction: column; justify-content: space-between; border-left: 5px solid #003399;">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span style="font-size: 11px; text-transform: uppercase; font-weight: bold; color: #003399; letter-spacing: 0.5px;">${item.kategorie}</span>
            <span style="font-size: 11px; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-weight: bold; color: #475569;">${item.typ.toUpperCase()}</span>
          </div>
          <div style="font-weight: 700; font-size: 14px; line-height: 1.3; margin-bottom: 12px; color: #0f172a;">
            ${item.titel}
          </div>
        </div>
        <div style="display: flex; gap: 8px; margin-top: 10px;">
          <button onclick="oeffneAusfuellModal('${item.id}')" 
                  style="flex: 1; padding: 8px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">
            Ausfüllen
          </button>
          <button onclick="downloadOriginalVorlage('${item.pfad}', '${item.dateiname}')" 
                  title="Leere Vorlage herunterladen"
                  style="padding: 8px 12px; background: #e2e8f0; color: #1e293b; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">
            Vorlage
          </button>
        </div>
      </div>
    `;
  }

  listContainer.innerHTML = html;
}


// MASKEN-GENERIERUNG (OEFFNEN DES MODALS)


function oeffneAusfuellModal(vordruckId) {
  const item = VORDRUCKE_KATALOG.find(v => v.id === vordruckId);
  if (!item) return;

  aktivesVordruckItem = item;
  const modal = document.getElementById("vordruck-modal");
  const titel = document.getElementById("modal-vordruck-titel");
  const sub = document.getElementById("modal-vordruck-subtitle");
  const form = document.getElementById("modal-vordruck-form");

  titel.innerText = item.titel;
  sub.innerText = `Vorlage: ${item.dateiname} (${item.pfad})`;

  const saved = JSON.parse(localStorage.getItem(`thw_vordruck_${item.id}`) || "{}");
  const meta = getSystemMeta();
  const defaultEinsatz = meta.einsatzName || "Einsatz THW";
  const defaultDatum = new Date().toISOString().slice(0, 10);
  const defaultZeit = new Date().toTimeString().slice(0, 5);

  let formHtml = "";

  
  // HILFSFUNKTION: EBB LIVE-SUMME
  
  window.updateEbbSumme = function() {
    const zf = parseInt(document.getElementById("f_st_zf")?.value, 10) || 0;
    const uf = parseInt(document.getElementById("f_st_uf")?.value, 10) || 0;
    const he = parseInt(document.getElementById("f_st_he")?.value, 10) || 0;
    const sum = zf + uf + he;
    const lbl = document.getElementById("f_st_ges_lbl");
    const hid = document.getElementById("f_st_ges");
    const vpf = document.getElementById("f_vpf_ges");

    if (lbl) lbl.innerText = sum;
    if (hid) hid.value = sum;
    // Automatisch Verpflegungsbedarf mit Gesamtzahl synchronisieren falls noch leer oder Standard
    if (vpf && (!vpf.value || vpf.value == "0")) {
      vpf.value = sum;
    }
  };

  // ALLGEMEINER MELDEVORDRUCK (Fb Fu 1)
  if (item.schema === "meldevordruck") {
    formHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Einsatz:</label><input type="text" id="f_einsatz" value="${saved.einsatz || defaultEinsatz}" class="vf-inp"></div>
        <div><label class="vf-lbl">Lfd. Nr.:</label><input type="text" id="f_nr" value="${saved.nr || '1'}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum / Zeit:</label><input type="text" id="f_zeit" value="${saved.zeit || `${defaultDatum}${defaultZeit}`}" class="vf-inp"></div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Gegenstelle (An):</label><input type="text" id="f_an" value="${saved.an || ''}" placeholder="Leitstelle / EL" class="vf-inp"></div>
        <div><label class="vf-lbl">Absender (Von):</label><input type="text" id="f_von" value="${saved.von || 'THW Zugtrupp'}" class="vf-inp"></div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div>
          <label class="vf-lbl">Beförderungsweg:</label>
          <select id="f_weg" class="vf-inp">
            <option ${saved.weg === 'Funk' ? 'selected' : ''}>Funk</option>
            <option ${saved.weg === 'Telefon' ? 'selected' : ''}>Telefon</option>
            <option ${saved.weg === 'Melder' ? 'selected' : ''}>Melder</option>
            <option ${saved.weg === 'E-Mail' ? 'selected' : ''}>E-Mail</option>
          </select>
        </div>
        <div><label class="vf-lbl">Gesprächsnotiz / Betreff:</label><input type="text" id="f_betreff" value="${saved.betreff || ''}" class="vf-inp"></div>
      </div>
      <div><label class="vf-lbl">Inhalt der Meldung:</label><textarea id="f_text" rows="6" class="vf-inp">${saved.text || ''}</textarea></div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Aufgenommen/Abgesetzt von:</label><input type="text" id="f_zeichen" value="${saved.zeichen || meta.leiter || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Vermerke:</label><input type="text" id="f_vermerk" value="${saved.vermerk || ''}" class="vf-inp"></div>
      </div>
    `;
  }
  // EINSATZAUFTRAG (Fb Fu 3)
  else if (item.schema === "auftrag") {
    formHtml = `
      <div style="background: rgba(0,51,153,0.15); border: 1px solid #003399; padding: 12px; border-radius: 6px; margin-bottom: 12px;">
        <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 10px; margin-bottom: 10px;">
          <div><label class="vf-lbl">Absender:</label><input type="text" id="f_von" value="${saved.von || 'THW Zugtrupp'}" class="vf-inp"></div>
          <div><label class="vf-lbl">Für den Einsatz:</label><input type="text" id="f_einsatz" value="${saved.einsatz || defaultEinsatz}" class="vf-inp"></div>
          <div><label class="vf-lbl">Lfd. Nr.:</label><input type="text" id="f_auftragsnr" value="${saved.auftragsnr || '1'}" class="vf-inp"></div>
        </div>
        <div><label class="vf-lbl">Empfänger:</label><input type="text" id="f_an" value="${saved.an || ''}" placeholder="Einheit / Führer" class="vf-inp"></div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">1. Lage</h4>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div><label class="vf-lbl">1a: Gefahren- / Schadenlage:</label><textarea id="f_lage_1a" rows="2" class="vf-inp">${saved.lage_1a || ''}</textarea></div>
          <div><label class="vf-lbl">1b: Eigene Lage:</label><textarea id="f_lage_1b" rows="2" class="vf-inp">${saved.lage_1b || ''}</textarea></div>
          <div><label class="vf-lbl">1c: Unterstellung und Abgabe von Kräften:</label><textarea id="f_lage_1c" rows="2" class="vf-inp">${saved.lage_1c || ''}</textarea></div>
        </div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">2. Auftrag</h4>
        <textarea id="f_auftrag_text" rows="3" class="vf-inp">${saved.auftrag_text || ''}</textarea>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">3. Durchführung</h4>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div><label class="vf-lbl">3a: Schwerpunkt, eigene Absicht:</label><textarea id="f_durchfuehrung_3a" rows="2" class="vf-inp">${saved.durchfuehrung_3a || ''}</textarea></div>
          <div><label class="vf-lbl">3b: Einzelaufträge:</label><textarea id="f_durchfuehrung_3b" rows="2" class="vf-inp">${saved.durchfuehrung_3b || ''}</textarea></div>
          <div><label class="vf-lbl">3c: Zusammenarbeit, Koordinierung, Schutzmaßnahmen:</label><textarea id="f_durchfuehrung_3c" rows="2" class="vf-inp">${saved.durchfuehrung_3c || ''}</textarea></div>
        </div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">4. Logistik</h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
          <div><label class="vf-lbl">4a: Verpflegung:</label><input type="text" id="f_log_4a" value="${saved.log_4a || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">4b: Verbrauchsgüter:</label><input type="text" id="f_log_4b" value="${saved.log_4b || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">4c: Betriebsstoff:</label><input type="text" id="f_log_4c" value="${saved.log_4c || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">4d: Instandsetzung:</label><input type="text" id="f_log_4d" value="${saved.log_4d || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">4e: Medizinische Versorgung:</label><input type="text" id="f_log_4e" value="${saved.log_4e || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">4f: Unterbringung:</label><input type="text" id="f_log_4f" value="${saved.log_4f || ''}" class="vf-inp"></div>
          <div style="grid-column: 1 / -1;"><label class="vf-lbl">4g: Haushalt, Handkasse, Abrechnung:</label><input type="text" id="f_log_4g" value="${saved.log_4g || ''}" class="vf-inp"></div>
        </div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">5. Führung und Verbindung</h4>
        <textarea id="f_fuehrung_5" rows="3" class="vf-inp">${saved.fuehrung_5 || ''}</textarea>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Ort, Datum:</label><input type="text" id="f_abschluss_ort_datum" value="${saved.abschluss_ort_datum || defaultDatum}" class="vf-inp"></div>
        <div><label class="vf-lbl">Unterschrift (Name):</label><input type="text" id="f_abschluss_unterschrift" value="${saved.abschluss_unterschrift || meta.leiter || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Dienststellung:</label><input type="text" id="f_abschluss_dienststellung" value="${saved.abschluss_dienststellung || 'Zugführer'}" class="vf-inp"></div>
      </div>
      <div style="border-top: 1px dashed #334155; padding-top: 10px; margin-top: 8px; display: grid; grid-template-columns: 1fr 1fr 2fr; gap: 10px;">
        <div><label class="vf-lbl">Abgesandt am:</label><input type="text" id="f_abgesandt_am" value="${saved.abgesandt_am || defaultDatum}" class="vf-inp"></div>
        <div><label class="vf-lbl">um (Uhrzeit):</label><input type="text" id="f_abgesandt_um" value="${saved.abgesandt_um || defaultZeit}" class="vf-inp"></div>
        <div><label class="vf-lbl">von (Funktion):</label><input type="text" id="f_abgesandt_von" value="${saved.abgesandt_von || meta.leiter || ''}" class="vf-inp"></div>
      </div>
    `;
  }
  // EINSATZUEBERSICHT (Fb Fu 5)
  else if (item.schema === "uebersicht") {
    let zeilen = saved.zeilen;
    if (!zeilen || zeilen.length === 0) {
      const units = getSystemUnits();
      if (units.length > 0) {
        zeilen = units.map(u => ({
          einheit: u.name || '',
          alarmstufe: u.status === '1' ? '1' : '2',
          marsch: '',
          staerke: u.strength || '0/1/8/9',
          eintreffen: '',
          einsatz_seit: defaultZeit,
          auftrag: u.task || '',
          einsatzort: u.location || '',
          ende_vor: '',
          ende_real: ''
        }));
      } else {
        zeilen = [{ einheit: '', alarmstufe: '1', marsch: '', staerke: '', eintreffen: '', einsatz_seit: '', auftrag: '', einsatzort: '', ende_vor: '', ende_real: '' }];
      }
    }
    window._tmpUebersichtZeilen = zeilen;

    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 15px;">
        <div><label class="vf-lbl">Einsatz:</label><input type="text" id="f_einsatz" value="${saved.einsatz || defaultEinsatz}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum:</label><input type="text" id="f_datum" value="${saved.datum || defaultDatum}" class="vf-inp"></div>
        <div><label class="vf-lbl">Zeit von:</label><input type="text" id="f_zeit_von" value="${saved.zeit_von || defaultZeit}" class="vf-inp"></div>
        <div><label class="vf-lbl">Zeit bis:</label><input type="text" id="f_zeit_bis" value="${saved.zeit_bis || ''}" placeholder="Uhr" class="vf-inp"></div>
        <div><label class="vf-lbl">Seite:</label><input type="text" id="f_seite" value="${saved.seite || '1'}" class="vf-inp"></div>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: bold; font-size: 13px; color: #60a5fa;">Kräfte & Einheiten Übersicht (Tabelle):</span>
        <button type="button" onclick="addUebersichtZeile()" style="padding: 4px 10px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; cursor: pointer;">+ Zeile hinzufügen</button>
      </div>
      <div style="overflow-x: auto; max-height: 400px; border: 1px solid #334155; border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;" id="tbl-uebersicht-body">
          <thead>
            <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 6px;">Einheit/Teileinheit</th>
              <th style="padding: 6px; width: 60px;">Alarm</th>
              <th style="padding: 6px;">Marsch</th>
              <th style="padding: 6px;">Stärke (F/U/H/G)</th>
              <th style="padding: 6px;">Eintreffen</th>
              <th style="padding: 6px;">Im Einsatz seit</th>
              <th style="padding: 6px;">Auftrag</th>
              <th style="padding: 6px;">Einsatzort</th>
              <th style="padding: 6px;">Ende (Vor.)</th>
              <th style="padding: 6px;">Ende (Real)</th>
              <th style="padding: 6px; width: 30px;"></th>
            </tr>
          </thead>
          <tbody id="tbl-uebersicht-rows">${renderUebersichtRowsHtml(zeilen)}</tbody>
        </table>
      </div>
    `;
  }
  // UEBERWACHUNGSLISTE (Fb Fu 4)
  else if (item.schema === "ueberwachung") {
    const zeilen = (saved && saved.zeilen_ueberwachung && saved.zeilen_ueberwachung.length > 0)
      ? saved.zeilen_ueberwachung
      : [{ lfd_nr: '1', zeit: `${defaultDatum} ${defaultZeit}`, auftraggeber: '', inhalt: '', erledigt: '' }];
    window._tmpUeberwachungZeilen = zeilen;

    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 2fr 1fr; gap: 10px; margin-bottom: 15px;">
        <div><label class="vf-lbl">Sachgebiet:</label><input type="text" id="f_sachgebiet" value="${saved.sachgebiet || 'Zugtrupp'}" class="vf-inp"></div>
        <div><label class="vf-lbl">Bearbeiter:</label><input type="text" id="f_bearbeiter" value="${saved.bearbeiter || meta.leiter || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Blatt Nr.:</label><input type="text" id="f_blatt_nr" value="${saved.blatt_nr || '1'}" class="vf-inp"></div>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: bold; font-size: 13px; color: #60a5fa;">Überwachung Aufträge / Anträge (Tabelle):</span>
        <button type="button" onclick="addUeberwachungZeile()" style="padding: 4px 10px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; cursor: pointer;">+ Zeile hinzufügen</button>
      </div>
      <div style="overflow-x: auto; max-height: 400px; border: 1px solid #334155; border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;" id="tbl-ueberwachung-body">
          <thead>
            <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 6px; width: 50px;">Lfd. Nr.</th>
              <th style="padding: 6px; width: 120px;">Datum / Uhrzeit</th>
              <th style="padding: 6px;">Auftraggeber / Antragsteller</th>
              <th style="padding: 6px;">Auftrag / Antrag / Anfrage (Stichworte)</th>
              <th style="padding: 6px;">Erledigungsvermerk</th>
              <th style="padding: 6px; width: 30px;"></th>
            </tr>
          </thead>
          <tbody id="tbl-ueberwachung-rows">${renderUeberwachungRowsHtml(zeilen)}</tbody>
        </table>
      </div>
    `;
  }
  // UEBERSICHT ANGEFORDERTE KRAEFTE (Fb Fu 39)
  else if (item.schema === "anforderung") {
    let zeilen = saved.zeilen_kraefte;
    if (!zeilen || zeilen.length === 0) {
      const units = getSystemUnits();
      if (units.length > 0) {
        zeilen = units.map(u => ({
          kraefte: u.name || '',
          ort: u.location || '',
          angefordert: defaultDatum,
          zugesagt: defaultZeit,
          staerke: u.strength || '0/1/8/9',
          ende: '',
          bemerkung: u.fzg || ''
        }));
      } else {
        zeilen = [{ kraefte: '', ort: '', angefordert: '', zugesagt: '', staerke: '', ende: '', bemerkung: '' }];
      }
    }
    window._tmpKraefteZeilen = zeilen;

    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 15px;">
        <div><label class="vf-lbl">Einsatzstelle:</label><input type="text" id="f_einsatzstelle" value="${saved.einsatzstelle || defaultEinsatz}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum:</label><input type="text" id="f_datum" value="${saved.datum || defaultDatum}" class="vf-inp"></div>
        <div><label class="vf-lbl">Zeit von:</label><input type="text" id="f_zeit_von" value="${saved.zeit_von || defaultZeit}" class="vf-inp"></div>
        <div><label class="vf-lbl">Zeit bis:</label><input type="text" id="f_zeit_bis" value="${saved.zeit_bis || ''}" placeholder="Uhr" class="vf-inp"></div>
        <div><label class="vf-lbl">Seite:</label><input type="text" id="f_seite" value="${saved.seite || '1'}" class="vf-inp"></div>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: bold; font-size: 13px; color: #60a5fa;">Angeforderte Kräfte & Mittel (Tabelle):</span>
        <button type="button" onclick="addKraefteZeile()" style="padding: 4px 10px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; cursor: pointer;">+ Zeile hinzufügen</button>
      </div>
      <div style="overflow-x: auto; max-height: 400px; border: 1px solid #334155; border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;" id="tbl-kraefte-body">
          <thead>
            <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 6px;">Kräfte / Mittel</th>
              <th style="padding: 6px;">Vorgesehene Einsatzstelle</th>
              <th style="padding: 6px;">Angefordert bei / um / am</th>
              <th style="padding: 6px;">Zugesagt um</th>
              <th style="padding: 6px;">Ist-Stärke (F/U/H/G)</th>
              <th style="padding: 6px;">Einsatzende am / um</th>
              <th style="padding: 6px;">Bemerkung</th>
              <th style="padding: 6px; width: 30px;"></th>
            </tr>
          </thead>
          <tbody id="tbl-kraefte-rows">${renderKraefteRowsHtml(zeilen)}</tbody>
        </table>
      </div>
    `;
  }
  // SCHADENSMELDUNG (Fb Fu 40)
  else if (item.schema === "schadensmeldung") {
    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Ort der Erkundung:</label><input type="text" id="f_f_ort_erkundung" value="${saved.f_ort_erkundung || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Hausnummer:</label><input type="text" id="f_f_hausnummer" value="${saved.f_hausnummer || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Abfassungszeit:</label><input type="text" id="f_f_abfassungszeit" value="${saved.f_abfassungszeit || defaultZeit}" class="vf-inp"></div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">Schadensausmaß (Buchstabenschlüssel A - Z)</h4>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px;">
          <div><label class="vf-lbl">A (Personen betroffen):</label><input type="text" id="f_s_a" value="${saved.s_a || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">B (Personen verletzt):</label><input type="text" id="f_s_b" value="${saved.s_b || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">C (Personen verschüttet):</label><input type="text" id="f_s_c" value="${saved.s_c || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">D (Personen vermisst):</label><input type="text" id="f_s_d" value="${saved.s_d || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">E (Personen tot):</label><input type="text" id="f_s_e" value="${saved.s_e || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">F (Personen gerettet):</label><input type="text" id="f_s_f" value="${saved.s_f || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">I (Gebäude angeschlagen):</label><input type="text" id="f_s_i" value="${saved.s_i || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">J (Gebäude teilzerstört):</label><input type="text" id="f_s_j" value="${saved.s_j || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">K (Gebäude zerstört):</label><input type="text" id="f_s_k" value="${saved.s_k || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">L (Weg teilblockiert):</label><input type="text" id="f_s_l" value="${saved.s_l || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">M (Weg blockiert):</label><input type="text" id="f_s_m" value="${saved.s_m || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">N / O / P (Brände):</label><input type="text" id="f_s_n" value="${saved.s_n || ''}" placeholder="Brandstadium" class="vf-inp"></div>
          <div><label class="vf-lbl">Q (Gefahrstoffe GS):</label><input type="text" id="f_s_q" value="${saved.s_q || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">S (Wassereinbruch):</label><input type="text" id="f_s_s" value="${saved.s_s || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">X (Akute Gefahr):</label><input type="text" id="f_s_x" value="${saved.s_x || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">Z (Kräfteanforderung):</label><input type="text" id="f_s_z" value="${saved.s_z || ''}" class="vf-inp"></div>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Absender:</label><input type="text" id="f_f_absender" value="${saved.f_absender || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Einheit / Zeichen:</label><input type="text" id="f_f_einheit" value="${saved.f_einheit || ''}" class="vf-inp"></div>
      </div>
    `;
  }
  // ERKUNDUNG INFRASTRUKTURSCHAEDEN GEBAEUDE (Fb Fü 41)
  else if (item.schema === "erkundung") {
    formHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Straße / Hausnr:</label><input type="text" id="f_f_strasse" value="${saved.f_strasse || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Ort:</label><input type="text" id="f_f_ort" value="${saved.f_ort || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum:</label><input type="text" id="f_f_datum" value="${saved.f_datum || defaultDatum}" class="vf-inp"></div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">Gebäudestruktur & Bauart</h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
          <div><label class="vf-lbl">Haustyp:</label><input type="text" id="f_f_haustyp" value="${saved.f_haustyp || 'Massivhaus, fertig'}" class="vf-inp"></div>
          <div><label class="vf-lbl">Keller:</label><input type="text" id="f_f_keller" value="${saved.f_keller || 'Ja'}" class="vf-inp"></div>
          <div><label class="vf-lbl">Festgestellte Schäden:</label><input type="text" id="f_f_gewerke" value="${saved.f_gewerke || ''}" class="vf-inp"></div>
        </div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">Gewerke</h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          <div><label class="vf-lbl">Elektroversorgung Schäden & Maßnahmen:</label><textarea id="f_f_el_massnahmen" rows="2" class="vf-inp">${saved.f_el_massnahmen || ''}</textarea></div>
          <div><label class="vf-lbl">Wasserversorgung Schäden & Maßnahmen:</label><textarea id="f_f_w_armaturen" rows="2" class="vf-inp">${saved.f_w_armaturen || ''}</textarea></div>
          <div><label class="vf-lbl">Abwasserentsorgung Maßnahmen:</label><textarea id="f_f_aw_massnahmen" rows="2" class="vf-inp">${saved.f_aw_massnahmen || ''}</textarea></div>
          <div><label class="vf-lbl">Heizung / Tank Zustand:</label><textarea id="f_f_hz_massnahmen" rows="2" class="vf-inp">${saved.f_hz_massnahmen || ''}</textarea></div>
        </div>
      </div>
      <div><label class="vf-lbl">Nach Erkundung Meldung an:</label><input type="text" id="f_f_meldung_an" value="${saved.f_meldung_an || 'Zugtrupp'}" class="vf-inp"></div>
    `;
  }
  // ANFORDERUNG EINSATZVERPFLEGUNG (Fb Fü 42)
  else if (item.schema === "verpflegung") {
    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">An den S 4 der THW-FüSt:</label><input type="text" id="f_f_an_s4" value="${saved.f_an_s4 || 'THW-FüSt'}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum:</label><input type="text" id="f_f_datum" value="${saved.f_datum || defaultDatum}" class="vf-inp"></div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Angefordert von (Einheit):</label><input type="text" id="f_f_angefordert_von" value="${saved.f_angefordert_von || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Lieferung nach / Selbstabholung:</label><input type="text" id="f_f_lieferung_nach" value="${saved.f_lieferung_nach || 'Einsatzstelle'}" class="vf-inp"></div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">Verpflegungsbedarf (Portionen)</h4>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;">
          <div><label class="vf-lbl">Frühstück:</label><input type="text" id="f_v_frueh_portionen" value="${saved.v_frueh_portionen || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">Mittagessen:</label><input type="text" id="f_v_mittag_portionen" value="${saved.v_mittag_portionen || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">Abendbrot:</label><input type="text" id="f_v_abend_portionen" value="${saved.v_abend_portionen || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">Nachtverpflegung:</label><input type="text" id="f_v_nacht_portionen" value="${saved.v_nacht_portionen || ''}" class="vf-inp"></div>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Getränke (Kalt/Warm):</label><textarea id="f_f_getraenke_text" rows="2" class="vf-inp">${saved.f_getraenke_text || 'Wasser, Kaffee'}</textarea></div>
        <div><label class="vf-lbl">Geschirr / Sonstiges:</label><textarea id="f_f_material_text" rows="2" class="vf-inp">${saved.f_material_text || ''}</textarea></div>
      </div>
      <div><label class="vf-lbl">Unterschrift / Dienststellung:</label><input type="text" id="f_f_unterschrift" value="${saved.f_unterschrift || meta.leiter || ''}" class="vf-inp"></div>
    `;
  }
  // EINSATZABSCHLUSSMELDUNG (Fb Fü 43)
  else if (item.schema === "abschlussmeldung") {
    formHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">THW-OV:</label><input type="text" id="f_f_ov" value="${saved.f_ov || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Lfd-Nr:</label><input type="text" id="f_f_lfd_nr" value="${saved.f_lfd_nr || '1'}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum:</label><input type="text" id="f_f_datum" value="${saved.f_datum || defaultDatum}" class="vf-inp"></div>
        <div><label class="vf-lbl">Uhrzeit:</label><input type="text" id="f_f_uhrzeit" value="${saved.f_uhrzeit || defaultZeit}" class="vf-inp"></div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">1. Einsatzergebnis & 2. Anforderung</h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          <div><label class="vf-lbl">Ereignis / Schadenart:</label><input type="text" id="f_f_schadenart" value="${saved.f_schadenart || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">Ort / Raum:</label><input type="text" id="f_f_ort" value="${saved.f_ort || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">Anforderung durch / Bedarfsträger:</label><input type="text" id="f_f_anforderer" value="${saved.f_anforderer || ''}" class="vf-inp"></div>
          <div><label class="vf-lbl">THW-Einsatzaufgaben:</label><input type="text" id="f_f_aufgaben" value="${saved.f_aufgaben || ''}" class="vf-inp"></div>
        </div>
      </div>
      <div class="vf-section">
        <h4 style="margin: 0 0 8px 0; color: #60a5fa;">3. Durchführung & Kräfte</h4>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          <div><label class="vf-lbl">Eingesetzte Einheiten & Stärke:</label><textarea id="f_f_einheiten_staerke" rows="3" class="vf-inp">${saved.f_einheiten_staerke || ''}</textarea></div>
          <div><label class="vf-lbl">Materialzustand & Einsatzbereitschaft:</label><textarea id="f_f_material_status" rows="3" class="vf-inp">${saved.f_material_status || ''}</textarea></div>
        </div>
      </div>
      <div><label class="vf-lbl">Berichterstatter & Unterschrift:</label><input type="text" id="f_f_berichterstatter" value="${saved.f_berichterstatter || meta.leiter || ''}" class="vf-inp"></div>
    `;
  }
  // TECHNISCHES BETRIEBSBUCH (Fb Fü 44)
  else if (item.schema === "betriebsbuch") {
    const zeilen = (saved && saved.tbb_zeilen && saved.tbb_zeilen.length > 0)
      ? saved.tbb_zeilen
      : [{ lfd_nr: '1', zeit: `${defaultDatum} ${defaultZeit}`, personal_dienst: '', kanal: '', an_von: '', vorgang: '', quittung: '' }];
    window._tmpTbbZeilen = zeilen;

    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 10px; margin-bottom: 12px;">
        <div><label class="vf-lbl">Fernmeldebetriebsstelle:</label><input type="text" id="f_f_stelle" value="${saved.f_stelle || 'FüSt THW'}" class="vf-inp"></div>
        <div><label class="vf-lbl">Arbeitsplatz:</label><input type="text" id="f_f_arbeitsplatz" value="${saved.f_arbeitsplatz || 'Fm-1'}" class="vf-inp"></div>
        <div><label class="vf-lbl">Seite:</label><input type="text" id="f_f_seite" value="${saved.f_seite || '1'}" class="vf-inp"></div>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: bold; font-size: 13px; color: #60a5fa;">Betriebsbuch-Einträge:</span>
        <button type="button" onclick="addTbbZeile()" style="padding: 4px 10px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; cursor: pointer;">+ Zeile hinzufügen</button>
      </div>
      <div style="overflow-x: auto; max-height: 400px; border: 1px solid #334155; border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;" id="tbl-tbb-body">
          <thead>
            <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 6px; width: 40px;">Nr.</th>
              <th style="padding: 6px; width: 110px;">Datum/Zeit</th>
              <th style="padding: 6px;">Personal / Dienst</th>
              <th style="padding: 6px; width: 90px;">Kanal</th>
              <th style="padding: 6px;">Nachricht an/von</th>
              <th style="padding: 6px;">Vorgang / Störung</th>
              <th style="padding: 6px; width: 80px;">Quittung</th>
              <th style="padding: 6px; width: 30px;"></th>
            </tr>
          </thead>
          <tbody id="tbl-tbb-rows">${renderTbbRowsHtml(zeilen)}</tbody>
        </table>
      </div>
    `;
  }
  // FUNKPLAN (Fb Fü 45)
  else if (item.schema === "funkplan") {
    let zeilen = saved.funk_zeilen;
    if (!zeilen || zeilen.length === 0) {
      const units = getSystemUnits();
      if (units.length > 0) {
        zeilen = units.map((u, i) => ({
          lfd_nr: (i + 1).toString(),
          einheit: u.name || '',
          rufname: `Heros ...`,
          kanal: 'DMO 310 *',
          verkehrsform: 'Sprechfunk',
          bemerkung: u.fzg || ''
        }));
      } else {
        zeilen = [{ lfd_nr: '1', einheit: '', rufname: '', kanal: '', verkehrsform: '', bemerkung: '' }];
      }
    }
    window._tmpFunkZeilen = zeilen;

    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 12px;">
        <div><label class="vf-lbl">Funkplan für Einsatz:</label><input type="text" id="f_f_einsatz" value="${saved.f_einsatz || defaultEinsatz}" class="vf-inp"></div>
        <div><label class="vf-lbl">Gültig ab:</label><input type="text" id="f_f_gueltig_ab" value="${saved.f_gueltig_ab || defaultDatum}" class="vf-inp"></div>
        <div><label class="vf-lbl">Zeit von:</label><input type="text" id="f_f_zeit_von" value="${saved.f_zeit_von || defaultZeit}" class="vf-inp"></div>
        <div><label class="vf-lbl">Zeit bis:</label><input type="text" id="f_f_zeit_bis" value="${saved.f_zeit_bis || ''}" placeholder="Uhr" class="vf-inp"></div>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: bold; font-size: 13px; color: #60a5fa;">Sprechfunkverkehrskreise:</span>
        <button type="button" onclick="addFunkZeile()" style="padding: 4px 10px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; cursor: pointer;">+ Zeile hinzufügen</button>
      </div>
      <div style="overflow-x: auto; max-height: 400px; border: 1px solid #334155; border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;" id="tbl-funk-body">
          <thead>
            <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 6px; width: 40px;">Nr.</th>
              <th style="padding: 6px;">Einheit</th>
              <th style="padding: 6px;">Rufname</th>
              <th style="padding: 6px;">Kanal / Bedingung</th>
              <th style="padding: 6px;">Verkehrsform</th>
              <th style="padding: 6px;">Bemerkungen</th>
              <th style="padding: 6px; width: 30px;"></th>
            </tr>
          </thead>
          <tbody id="tbl-funk-rows">${renderFunkRowsHtml(zeilen)}</tbody>
        </table>
      </div>
    `;
  }
  // ESPRAECHSLISTE (Fb Fü 46)
  else if (item.schema === "gespraechsliste") {
    const zeilen = (saved && saved.gespraech_zeilen && saved.gespraech_zeilen.length > 0)
      ? saved.gespraech_zeilen
      : [{ lfd_nr: '1', teilnehmer: '', ziel_nummer: '', dauer_sek: '' }];
    window._tmpGespraechZeilen = zeilen;

    formHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 12px;">
        <div><label class="vf-lbl">Telefonanschluss Vorwahl:</label><input type="text" id="f_f_vorwahl" value="${saved.f_vorwahl || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Rufnummer:</label><input type="text" id="f_f_rufnummer" value="${saved.f_rufnummer || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Anschlussinhaber:</label><input type="text" id="f_f_inhaber" value="${saved.f_inhaber || ''}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum:</label><input type="text" id="f_f_datum" value="${saved.f_datum || defaultDatum}" class="vf-inp"></div>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: bold; font-size: 13px; color: #60a5fa;">Geführte Telefongespräche:</span>
        <button type="button" onclick="addGespraechZeile()" style="padding: 4px 10px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; cursor: pointer;">+ Zeile hinzufügen</button>
      </div>
      <div style="overflow-x: auto; max-height: 400px; border: 1px solid #334155; border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;" id="tbl-gespraech-body">
          <thead>
            <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 6px; width: 50px;">Lfd. Nr.</th>
              <th style="padding: 6px;">Teilnehmer (Name / Einheit)</th>
              <th style="padding: 6px;">Ziel Ortsnetz / Rufnummer</th>
              <th style="padding: 6px; width: 130px;">Dauer (Sekunden)</th>
              <th style="padding: 6px; width: 30px;"></th>
            </tr>
          </thead>
          <tbody id="tbl-gespraech-rows">${renderGespraechRowsHtml(zeilen)}</tbody>
        </table>
      </div>
    `;
  }


// EBB

  else if (item.schema === "ebb") {
    const activeUnits = getSystemUnits();
    const cleanTitel = item.titel.replace(/^06-/, '').replace(/ Erfassungsbogen.*$/, '');
    const matchedUnit = activeUnits.find(u => u.name && u.name.toLowerCase().includes(cleanTitel.toLowerCase())) || {};

    const stZf = saved.st_zf !== undefined ? saved.st_zf : (matchedUnit.strength ? (matchedUnit.strength.split('/')[0] || '0') : '0');
    const stUf = saved.st_uf !== undefined ? saved.st_uf : (matchedUnit.strength ? (matchedUnit.strength.split('/')[1] || '1') : '1');
    const stHe = saved.st_he !== undefined ? saved.st_he : (matchedUnit.strength ? (matchedUnit.strength.split('/')[2] || '8') : '8');
    const stGes = parseInt(stZf, 10) + parseInt(stUf, 10) + parseInt(stHe, 10);

    formHtml = `
      <!-- 1. KOPFZEILE & STÄRKE -->
      <div class="vf-section" style="border-left: 4px solid var(--thw-blue, #003399);">
        <div style="display: grid; grid-template-columns: auto 1fr 1fr; gap: 12px; align-items: end; margin-bottom: 12px;">
          <div>
            <label class="vf-lbl">Stärke (ZF / UF / HE = Gesamt):</label>
            <div style="display: flex; gap: 6px; align-items: center;">
              <input type="number" min="0" id="f_st_zf" value="${stZf}" class="vf-inp" style="width: 60px; text-align: center; font-weight: bold;" oninput="updateEbbSumme()">
              <span style="font-weight: bold; color: #94a3b8;">/</span>
              <input type="number" min="0" id="f_st_uf" value="${stUf}" class="vf-inp" style="width: 60px; text-align: center; font-weight: bold;" oninput="updateEbbSumme()">
              <span style="font-weight: bold; color: #94a3b8;">/</span>
              <input type="number" min="0" id="f_st_he" value="${stHe}" class="vf-inp" style="width: 60px; text-align: center; font-weight: bold;" oninput="updateEbbSumme()">
              <span style="font-weight: bold; color: #94a3b8;">=</span>
              <span id="f_st_ges_lbl" style="font-size: 15px; font-weight: 900; color: #60a5fa; min-width: 30px; text-align: center;">${stGes}</span>
              <input type="hidden" id="f_st_ges" value="${stGes}">
            </div>
          </div>
          <div>
            <label class="vf-lbl">Vorgesehener Einsatzzeitraum:</label>
            <input type="text" id="f_zeitraum" value="${saved.zeitraum || defaultDatum}" class="vf-inp">
          </div>
          <div>
            <label class="vf-lbl">Einsatzort / Auftrag:</label>
            <input type="text" id="f_auftrag_ort" value="${saved.auftrag_ort || meta.ort || meta.einsatzName || ''}" class="vf-inp">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          <div><label class="vf-lbl">Einsatzbeginn:</label><input type="text" id="f_beginn" value="${saved.beginn || defaultZeit}" class="vf-inp"></div>
          <div><label class="vf-lbl">Einsatzende:</label><input type="text" id="f_ende" value="${saved.ende || ''}" placeholder="Datum / Uhrzeit" class="vf-inp"></div>
        </div>
      </div>

      <!-- 2. DIENSTSTELLEN & ERREICHBARKEITEN (OV, RB, LV) -->
      <div class="vf-section">
        <h4 style="margin: 0 0 10px 0; color: #60a5fa;">Dienststellen & Erreichbarkeiten</h4>
        
        <!-- OV -->
        <div style="display: grid; grid-template-columns: 1.5fr 1fr 1fr 1.5fr; gap: 8px; margin-bottom: 8px;">
          <div><label class="vf-lbl">Ortsverband (OV):</label><input type="text" id="f_ov" value="${saved.ov || ''}" placeholder="z. B. Neustadt" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">OV Telefon:</label><input type="text" id="f_ov_tel" value="${saved.ov_tel || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">OV Fax:</label><input type="text" id="f_ov_fax" value="${saved.ov_fax || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">OV E-Mail:</label><input type="text" id="f_ov_mail" value="${saved.ov_mail || ''}" placeholder="@thw.de" class="vf-inp-sm"></div>
        </div>

        <!-- RB -->
        <div style="display: grid; grid-template-columns: 1.5fr 1fr 1fr 1.5fr; gap: 8px; margin-bottom: 8px;">
          <div><label class="vf-lbl">Regionalbereich (RB):</label><input type="text" id="f_rb" value="${saved.rb || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">RB Telefon:</label><input type="text" id="f_rb_tel" value="${saved.rb_tel || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">RB Fax:</label><input type="text" id="f_rb_fax" value="${saved.rb_fax || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">RB E-Mail:</label><input type="text" id="f_rb_mail" value="${saved.rb_mail || ''}" placeholder="@thw.de" class="vf-inp-sm"></div>
        </div>

        <!-- LV -->
        <div style="display: grid; grid-template-columns: 1.5fr 1fr 1fr 1.5fr; gap: 8px;">
          <div><label class="vf-lbl">Landesverband (LV):</label><input type="text" id="f_lv" value="${saved.lv || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">LV Telefon:</label><input type="text" id="f_lv_tel" value="${saved.lv_tel || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">LV Fax:</label><input type="text" id="f_lv_fax" value="${saved.lv_fax || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">LV E-Mail:</label><input type="text" id="f_lv_mail" value="${saved.lv_mail || ''}" placeholder="@thw.de" class="vf-inp-sm"></div>
        </div>
      </div>

      <!-- 3. FAHRZEUGE 1 BIS 5 -->
      <div class="vf-section">
        <h4 style="margin: 0 0 10px 0; color: #60a5fa;">Fahrzeuge & Anhänger (1 bis 5)</h4>
        <div style="display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 0.8fr 2fr; gap: 6px; margin-bottom: 6px; font-weight: bold; font-size: 11px; color: #94a3b8;">
          <span>Bezeichnung</span>
          <span>THW-Kennzeichen</span>
          <span>Funkrufname (FuRn)</span>
          <span>StAN</span>
          <span>Änderungen / Sondergerät</span>
        </div>

        <!-- Fzg 1 -->
        <div style="display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 0.8fr 2fr; gap: 6px; margin-bottom: 6px;">
          <input type="text" id="f_fzg1_bez" value="${saved.fzg1_bez || 'GKW / MLW / MzGW'}" class="vf-inp-sm">
          <input type="text" id="f_fzg1_thw" value="${saved.fzg1_thw || (matchedUnit.fzg || '')}" placeholder="THW-" class="vf-inp-sm">
          <input type="text" id="f_fzg1_furn" value="${saved.fzg1_furn || (matchedUnit.name || '')}" placeholder="Heros..." class="vf-inp-sm">
          <select id="f_fzg1_stan" class="vf-inp-sm">
            <option value="ja" ${saved.fzg1_stan !== 'nein' ? 'selected' : ''}>ja</option>
            <option value="nein" ${saved.fzg1_stan === 'nein' ? 'selected' : ''}>nein</option>
          </select>
          <input type="text" id="f_fzg1_sonder" value="${saved.fzg1_sonder || ''}" class="vf-inp-sm">
        </div>

        <!-- Fzg 2 -->
        <div style="display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 0.8fr 2fr; gap: 6px; margin-bottom: 6px;">
          <input type="text" id="f_fzg2_bez" value="${saved.fzg2_bez || 'Anhänger / 2. Fahrzeug'}" class="vf-inp-sm">
          <input type="text" id="f_fzg2_thw" value="${saved.fzg2_thw || ''}" placeholder="THW-" class="vf-inp-sm">
          <input type="text" id="f_fzg2_furn" value="${saved.fzg2_furn || ''}" class="vf-inp-sm">
          <select id="f_fzg2_stan" class="vf-inp-sm">
            <option value="ja" ${saved.fzg2_stan !== 'nein' ? 'selected' : ''}>ja</option>
            <option value="nein" ${saved.fzg2_stan === 'nein' ? 'selected' : ''}>nein</option>
          </select>
          <input type="text" id="f_fzg2_sonder" value="${saved.fzg2_sonder || ''}" class="vf-inp-sm">
        </div>

        <!-- Fzg 3 -->
        <div style="display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 0.8fr 2fr; gap: 6px; margin-bottom: 6px;">
          <input type="text" id="f_fzg3_bez" value="${saved.fzg3_bez || 'Anhänger Ru / Pf / Zusatz'}" class="vf-inp-sm">
          <input type="text" id="f_fzg3_thw" value="${saved.fzg3_thw || ''}" placeholder="THW-" class="vf-inp-sm">
          <input type="text" id="f_fzg3_furn" value="${saved.fzg3_furn || ''}" class="vf-inp-sm">
          <select id="f_fzg3_stan" class="vf-inp-sm">
            <option value="ja" ${saved.fzg3_stan !== 'nein' ? 'selected' : ''}>ja</option>
            <option value="nein" ${saved.fzg3_stan === 'nein' ? 'selected' : ''}>nein</option>
          </select>
          <input type="text" id="f_fzg3_sonder" value="${saved.fzg3_sonder || ''}" class="vf-inp-sm">
        </div>

        <!-- Fzg 4 -->
        <div style="display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 0.8fr 2fr; gap: 6px; margin-bottom: 6px;">
          <input type="text" id="f_fzg4_bez" value="${saved.fzg4_bez || 'Fahrzeug 4'}" class="vf-inp-sm" placeholder="Typ / Bezeichnung">
          <input type="text" id="f_fzg4_thw" value="${saved.fzg4_thw || ''}" placeholder="THW-" class="vf-inp-sm">
          <input type="text" id="f_fzg4_furn" value="${saved.fzg4_furn || ''}" class="vf-inp-sm">
          <select id="f_fzg4_stan" class="vf-inp-sm">
            <option value="ja" ${saved.fzg4_stan !== 'nein' ? 'selected' : ''}>ja</option>
            <option value="nein" ${saved.fzg4_stan === 'nein' ? 'selected' : ''}>nein</option>
          </select>
          <input type="text" id="f_fzg4_sonder" value="${saved.fzg4_sonder || ''}" class="vf-inp-sm">
        </div>

        <!-- Fzg 5 -->
        <div style="display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 0.8fr 2fr; gap: 6px;">
          <input type="text" id="f_fzg5_bez" value="${saved.fzg5_bez || 'Fahrzeug 5'}" class="vf-inp-sm" placeholder="Typ / Bezeichnung">
          <input type="text" id="f_fzg5_thw" value="${saved.fzg5_thw || ''}" placeholder="THW-" class="vf-inp-sm">
          <input type="text" id="f_fzg5_furn" value="${saved.fzg5_furn || ''}" class="vf-inp-sm">
          <select id="f_fzg5_stan" class="vf-inp-sm">
            <option value="ja" ${saved.fzg5_stan !== 'nein' ? 'selected' : ''}>ja</option>
            <option value="nein" ${saved.fzg5_stan === 'nein' ? 'selected' : ''}>nein</option>
          </select>
          <input type="text" id="f_fzg5_sonder" value="${saved.fzg5_sonder || ''}" class="vf-inp-sm">
        </div>
      </div>

<!-- 4. SOFORTBEDARF & LOGISTIK -->
      <div class="vf-section">
        <h4 style="margin: 0 0 10px 0; color: #60a5fa;">Sofortbedarf & Logistik</h4>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px;">
          <div><label class="vf-lbl">Verpflegung Personen:</label><input type="number" id="f_vpf_ges" value="${saved.vpf_ges || stGes}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">davon vegetarisch:</label><input type="number" id="f_vpf_veg" value="${saved.vpf_veg || '0'}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Diesel (Liter):</label><input type="number" id="f_sprit_diesel" value="${saved.sprit_diesel || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Benzin (Liter):</label><input type="number" id="f_sprit_benzin" value="${saved.sprit_benzin || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Gemisch (Liter):</label><input type="number" id="f_sprit_gemisch" value="${saved.sprit_gemisch || ''}" class="vf-inp-sm"></div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed #334155;">
          <div>
            <label class="vf-lbl">Ruhezeit erforderlich:</label>
            <select id="f_bed_ruhe" class="vf-inp-sm">
              <option value="nein" ${saved.bed_ruhe === 'nein' ? 'selected' : ''}>nein</option>
              <option value="ja" ${saved.bed_ruhe === 'ja' ? 'selected' : ''}>ja</option>
            </select>
          </div>
          <div>
            <label class="vf-lbl">Unterbringung erforderlich:</label>
            <select id="f_bed_unterkunft" class="vf-inp-sm">
              <option value="nein" ${saved.bed_unterkunft === 'nein' ? 'selected' : ''}>nein</option>
              <option value="ja" ${saved.bed_unterkunft === 'ja' ? 'selected' : ''}>ja</option>
            </select>
          </div>
          <div><label class="vf-lbl">Unterkunft M (Männlich):</label><input type="number" id="f_unt_m" value="${saved.unt_m || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Unterkunft W (Weiblich):</label><input type="number" id="f_unt_w" value="${saved.unt_w || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Unterkunft D (Divers):</label><input type="number" id="f_unt_d" value="${saved.unt_d || ''}" class="vf-inp-sm"></div>
        </div>
      </div>

      <!-- FESTE FÜHRUNGSKRÄFTE (OBERHALB DER LINIE) -->
      <div class="vf-section">
        <h4 style="margin: 0 0 10px 0; color: #60a5fa;">Führungskräfte (Feste Plätze)</h4>
        
        <!-- GrFü -->
        <div style="display: grid; grid-template-columns: 0.8fr 2fr 1.2fr 1.5fr 1.8fr; gap: 6px; margin-bottom: 8px;">
          <div><label class="vf-lbl">Funktion</label><input type="text" value="GrFü" class="vf-inp-sm" readonly></div>
          <div><label class="vf-lbl">Name, Vorname</label><input type="text" id="f_h1_name" value="${saved.h1_name || saved.grfue_name || meta.leiter || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">OV</label><input type="text" id="f_h1_ov" value="${saved.h1_ov || saved.ov || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Mobiltelefon</label><input type="text" id="f_h1_mobil" value="${saved.h1_mobil || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">E-Mail</label><input type="text" id="f_h1_mail" value="${saved.h1_mail || ''}" placeholder="@thw.de" class="vf-inp-sm"></div>
        </div>

        <!-- TrFü -->
        <div style="display: grid; grid-template-columns: 0.8fr 2fr 1.2fr 1.5fr 1.8fr; gap: 6px;">
          <div><label class="vf-lbl">Funktion</label><input type="text" value="TrFü" class="vf-inp-sm" readonly></div>
          <div><label class="vf-lbl">Name, Vorname</label><input type="text" id="f_h2_name" value="${saved.h2_name || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">OV</label><input type="text" id="f_h2_ov" value="${saved.h2_ov || saved.ov || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Mobiltelefon</label><input type="text" id="f_h2_mobil" value="${saved.h2_mobil || ''}" class="vf-inp-sm"></div>
          <div><label class="vf-lbl">Zusatz</label><input type="text" id="f_h2_zusatz" value="${saved.h2_zusatz || ''}" placeholder="z. B. AGT" class="vf-inp-sm"></div>
        </div>
      </div>

      <!-- DYNAMISCHE HELFER (UNTERHALB DER LINIE) -->
      <div class="vf-section">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <h4 style="margin: 0; color: #60a5fa;">Weitere Helfer/-innen</h4>
          <button type="button" onclick="addEbbHelferZeile()" style="padding: 4px 10px; background: #003399; color: #fff; border: none; border-radius: 4px; font-size: 12px; cursor: pointer; font-weight: bold;">
            + Helfer hinzufügen
          </button>
        </div>

        <div style="overflow-x: auto; max-height: 280px; border: 1px solid #334155; border-radius: 6px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
            <thead>
              <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
                <th style="padding: 6px; width: 100px;">Zusatzfunktion</th>
                <th style="padding: 6px;">Name, Vorname</th>
                <th style="padding: 6px; width: 140px;">OV</th>
                <th style="padding: 6px; width: 150px;">Mobiltelefon (D / P)</th>
                <th style="padding: 6px; width: 30px;"></th>
              </tr>
            </thead>
            <tbody id="tbl-ebb-helfer-rows">
              ${renderEbbHelferRowsHtml(window._tmpEbbHelferZeilen)}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 7. ZUSATZQUALIFIKATIONEN -->
      <div class="vf-section">
        <h4 style="margin: 0 0 10px 0; color: #60a5fa;">Weitere Qualifikationen obiger Helfer/-innen</h4>
        <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 6px; margin-bottom: 6px; font-weight: bold; font-size: 11px; color: #94a3b8;">
          <span>Name, Vorname</span>
          <span>Qualifikation (z. B. AGT, Maschinist, Sanitäter, Schweißen...)</span>
        </div>
        ${[1, 2, 3, 4].map(qNum => `
          <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 6px; margin-bottom: 4px;">
            <input type="text" id="f_q${qNum}_name" value="${saved[`q${qNum}_name`] || ''}" placeholder="Name" class="vf-inp-sm">
            <input type="text" id="f_q${qNum}_text" value="${saved[`q${qNum}_text`] || ''}" placeholder="Qualifikation" class="vf-inp-sm">
          </div>
        `).join('')}
      </div>
    `;
  }

  // SPEZIALMASKE FUER DAS EINSATZTAGEBUCH (Fb Fu 2)
  else if (item.schema === "etb") {
    // Logs aus dem Einsatzmodul laden
    const logs = getSystemLogs(); 
    const stichwort = meta.stichwort || meta.einsatzName || "Einsatz THW";
    const ort = meta.ort ? ` | Ort/Adresse: ${meta.ort}` : "";
    const einsatzKopf = `${stichwort}${ort}`;

    formHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 10px; margin-bottom: 12px;">
        <div>
          <label class="vf-lbl">Einsatz & Adresse:</label>
          <input type="text" id="f_einsatz_mit_ort" value="${einsatzKopf}" class="vf-inp">
        </div>
        <div>
          <label class="vf-lbl">Datum:</label>
          <input type="text" id="f_datum" value="${defaultDatum}" class="vf-inp">
        </div>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-weight: bold; font-size: 13px; color: #60a5fa;">Einsatztagebuch-Einträge (${logs.length} vorhanden):</span>
        <span style="font-size: 11px; color: #94a3b8;">Werden chronologisch in die Word-Vorlage exportiert</span>
      </div>

      <div style="overflow-x: auto; max-height: 420px; border: 1px solid #334155; border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
          <thead>
            <tr style="background: #1e293b; color: #94a3b8; border-bottom: 1px solid #334155;">
              <th style="padding: 6px; width: 40px;">Nr.</th>
              <th style="padding: 6px; width: 90px;">Uhrzeit</th>
              <th style="padding: 6px;">Darstellung der Ereignisse</th>
              <th style="padding: 6px; width: 180px;">Bemerkungen / Nachträge</th>
            </tr>
          </thead>
          <tbody>
            ${logs.length === 0 ? `<tr><td colspan="4" style="text-align:center; padding:20px; color:#64748b;">Noch keine Einträge im Einsatzmodul vorhanden.</td></tr>` : ''}
            ${[...logs].reverse().map((l, idx) => {
              const bemerkung = l.isNachtrag ? `[Nachtrag um ${l.actualCreatedAt} Uhr]${l.bemerkung || ''}`.trim() : (l.bemerkung || '-');
              return `
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                  <td style="padding: 6px; font-weight:bold;">${l.nr || (idx + 1)}</td>
                  <td style="padding: 6px; color:#60a5fa;">${l.time}</td>
                  <td style="padding: 6px;">${l.text}</td>
                  <td style="padding: 6px; color:#cbd5e1;">${bemerkung}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // STANDARD FALLBACK
  else {
    formHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Einsatz:</label><input type="text" id="f_einsatz" value="${saved.einsatz || defaultEinsatz}" class="vf-inp"></div>
        <div><label class="vf-lbl">Datum / Stand:</label><input type="text" id="f_datum" value="${saved.datum || defaultDatum}" class="vf-inp"></div>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div><label class="vf-lbl">Einheit / Absender:</label><input type="text" id="f_einheit" value="${saved.einheit || item.titel}" class="vf-inp"></div>
        <div><label class="vf-lbl">Verantwortlicher / Bearbeiter:</label><input type="text" id="f_bearbeiter" value="${saved.bearbeiter || meta.leiter || ''}" class="vf-inp"></div>
      </div>
      <div><label class="vf-lbl">Inhalt / Tabellendaten / Freitext:</label><textarea id="f_text" rows="6" class="vf-inp">${saved.text || ''}</textarea></div>
    `;
  }

  form.innerHTML = `
    <style>
      .vf-lbl { font-size: 11px; font-weight: 600; color: #94a3b8; display: block; margin-bottom: 3px; }
      .vf-inp { width: 100%; padding: 8px 10px; border-radius: 4px; border: 1px solid #334155; background: #1e293b; color: #fff; font-size: 12px; box-sizing: border-box; }
      .vf-inp-sm { width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid #334155; background: #0f172a; color: #fff; font-size: 11px; box-sizing: border-box; }
      .vf-section { background: rgba(255,255,255,0.02); border: 1px solid #1e293b; padding: 10px; border-radius: 6px; margin-bottom: 10px; }
    </style>
    ${formHtml}
  `;

  modal.style.display = "flex";
}

function schliesseVordruckModal() {
  const modal = document.getElementById("vordruck-modal");
  if (modal) modal.style.display = "none";
  aktivesVordruckItem = null;
}


// DATEN EXTRAKTION & DOCX BEFUELLUNG


function sammleFormulardaten() {
  if (!aktivesVordruckItem) return {};

  const schema = aktivesVordruckItem.schema;

  if (schema === "uebersicht") {
    saveCurrentUebersichtTableInputs();
    const rows = window._tmpUebersichtZeilen || [];
    rows.forEach(r => {
      if (r.einheit) {
        syncUnitToSystem({
          name: r.einheit,
          strength: r.staerke || '0/1/8/9',
          status: r.alarmstufe === '2' ? '2' : '4',
          location: r.einsatzort || '',
          task: r.auftrag || ''
        });
      }
    });
    return {
      einsatz: document.getElementById("f_einsatz")?.value || '',
      datum: document.getElementById("f_datum")?.value || '',
      zeit_von: document.getElementById("f_zeit_von")?.value || '',
      zeit_bis: document.getElementById("f_zeit_bis")?.value || '',
      seite: document.getElementById("f_seite")?.value || '1',
      zeilen: rows
    };
  }

  if (schema === "ueberwachung") {
    saveCurrentUeberwachungTableInputs();
    return {
      sachgebiet: document.getElementById("f_sachgebiet")?.value || '',
      bearbeiter: document.getElementById("f_bearbeiter")?.value || '',
      blatt_nr: document.getElementById("f_blatt_nr")?.value || '1',
      zeilen_ueberwachung: window._tmpUeberwachungZeilen || []
    };
  }

  if (schema === "anforderung") {
    saveCurrentKraefteTableInputs();
    const rows = window._tmpKraefteZeilen || [];
    rows.forEach(z => {
      if (z.kraefte) {
        syncUnitToSystem({
          name: z.kraefte,
          location: z.ort || '',
          strength: z.staerke || '0/1/8/9',
          status: z.zugesagt ? '4' : '1',
          task: z.bemerkung || ''
        });
      }
    });
    return {
      einsatzstelle: document.getElementById("f_einsatzstelle")?.value || '',
      datum: document.getElementById("f_datum")?.value || '',
      zeit_von: document.getElementById("f_zeit_von")?.value || '',
      zeit_bis: document.getElementById("f_zeit_bis")?.value || '',
      seite: document.getElementById("f_seite")?.value || '1',
      zeilen_kraefte: rows
    };
  }

  if (schema === "betriebsbuch") {
    saveCurrentTbbInputs();
    return {
      f_stelle: document.getElementById("f_f_stelle")?.value || '',
      f_arbeitsplatz: document.getElementById("f_f_arbeitsplatz")?.value || '',
      f_seite: document.getElementById("f_f_seite")?.value || '1',
      tbb_zeilen: window._tmpTbbZeilen || []
    };
  }

  if (schema === "funkplan") {
    saveCurrentFunkInputs();
    const rows = window._tmpFunkZeilen || [];
    rows.forEach(f => {
      if (f.einheit) {
        syncUnitToSystem({
          name: f.einheit,
          task: f.bemerkung || '',
          status: '2'
        });
      }
    });
    return {
      f_einsatz: document.getElementById("f_f_einsatz")?.value || '',
      f_gueltig_ab: document.getElementById("f_f_gueltig_ab")?.value || '',
      f_zeit_von: document.getElementById("f_f_zeit_von")?.value || '',
      f_zeit_bis: document.getElementById("f_f_zeit_bis")?.value || '',
      funk_zeilen: rows
    };
  }

  if (schema === "gespraechsliste") {
    saveCurrentGespraechInputs();
    return {
      f_vorwahl: document.getElementById("f_f_vorwahl")?.value || '',
      f_rufnummer: document.getElementById("f_f_rufnummer")?.value || '',
      f_inhaber: document.getElementById("f_f_inhaber")?.value || '',
      f_datum: document.getElementById("f_f_datum")?.value || '',
      gespraech_zeilen: window._tmpGespraechZeilen || []
    };
  }

  if (schema === "ebb") {
    // Aktuelle Eingaben der Helfer-Tabelle sichern
    saveCurrentEbbHelferInputs();

    const data = {};
    document.querySelectorAll("#modal-vordruck-form input, #modal-vordruck-form textarea, #modal-vordruck-form select").forEach(inp => {
      if (inp.id && inp.id.startsWith("f_")) {
        data[inp.id.replace("f_", "")] = inp.value;
      }
    });

    // Feste Führungsdaten sicherstellen (über der roten Linie)
    data.h1_name = data.h1_name || data.grfue_name || "";
    data.grfue_name = data.h1_name;
    data.trfue_name = data.h2_name || "";

    // Dynamische Helferliste für die Word-Schleife {#weitere_helfer} (unter der roten Linie)
    data.weitere_helfer = (window._tmpEbbHelferZeilen || []).map(h => ({
      zusatz: h.zusatz ? `/ ${h.zusatz}` : '',
      name: h.name || '',
      ov: h.ov || data.ov || '',
      mobil: h.mobil || ''
    }));

    // Automatische Rückspiegelung in Einsatz & Umzug
    const unitName = data.fzg1_furn || data.fzg1_bez || (aktivesVordruckItem ? aktivesVordruckItem.titel.replace(/^06-/, '').replace(/ Erfassungsbogen.*$/, '') : "Einheit");
    const staerkeStr = `${data.st_zf || 0}/${data.st_uf || 0}/${data.st_he || 0} = ${data.st_ges || 0}`;

    syncUnitToSystem({
      name: unitName,
      strength: staerkeStr,
      location: data.auftrag_ort || "",
      fzg: data.fzg1_thw || "",
      task: data.auftrag_ort || "",
      status: "4"
    });

    return data;
  }

  if (schema === "etb") {
    const logs = getSystemLogs();
    const sortedLogs = [...logs].reverse(); // Chronologische Reihenfolge

    const etbZeilen = sortedLogs.map((l, idx) => {
      let bemerkungsText = l.bemerkung || "";
      if (l.isNachtrag && !bemerkungsText.includes("Nachtrag")) {
        bemerkungsText = `[Nachtrag um ${l.actualCreatedAt} Uhr] ${bemerkungsText}`.trim();
      }

      return {
        lfdNr: l.nr || (idx + 1).toString(),
        zeit: l.time || "",
        darstellung: l.text || "",
        bemerkung: bemerkungsText
      };
    });

    return {
      einsatz_mit_ort: document.getElementById("f_einsatz_mit_ort")?.value || "Einsatz THW",
      datum: document.getElementById("f_datum")?.value || new Date().toLocaleDateString('de-DE'),
      seite: "1",
      seiten_ges: "1",
      etb_zeilen: etbZeilen
    };
  }

  // Generisch
  const inputs = document.querySelectorAll("#modal-vordruck-form input, #modal-vordruck-form textarea, #modal-vordruck-form select");
  const data = {};
  inputs.forEach(inp => {
    if (inp.id && inp.id.startsWith("f_")) {
      data[inp.id.replace("f_", "")] = inp.value;
    }
  });
  return data;
}

function speichereLokaleFormulardaten() {
  if (!aktivesVordruckItem) return;
  const data = sammleFormulardaten();
  localStorage.setItem(`thw_vordruck_${aktivesVordruckItem.id}`, JSON.stringify(data));
  alert("Eingaben für diesen Vordruck wurden zwischengespeichert.");
}

async function generiereWordDokument() {
  if (!aktivesVordruckItem) return;

  if (typeof window.PizZip === "undefined" || typeof window.docxtemplater === "undefined") {
    alert("Fehler: Word-Engine-Bibliotheken (PizZip/docxtemplater) sind nicht geladen.");
    return;
  }
;
  const data = sammleFormulardaten();
  
  // Basispfad ohne Endung ermitteln (.docx oder .dotx)
  const basePfad = aktivesVordruckItem.pfad.replace(/\.(dotx|docx)$/i, '');
  const relPfad = basePfad.replace(/^vordrucke\//, '');

  // Alle sinnvollen Pfadkombinationen (bevorzugt .docx, Fallback .dotx)
  const testPfade = [
    `${relPfad}.docx`,
    `${basePfad}.docx`,
    `../${basePfad}.docx`,
    `${relPfad}.dotx`,
    `${basePfad}.dotx`,
    `../${basePfad}.dotx`
  ];

  // Hilfsfunktion: Binärdaten laden (kompatibel mit file:/// und Browser)
  function ladeDateiAlsArrayBuffer(url) {
    return new Promise((resolve, reject) => {
      if (window.electronAPI && typeof window.electronAPI.readFile === 'function') {
        window.electronAPI.readFile(url).then(resolve).catch(reject);
        return;
      }
      
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.responseType = 'arraybuffer';
      xhr.onload = function() {
        if (this.status === 200 || (this.status === 0 && this.response && this.response.byteLength > 0)) {
          resolve(this.response);
        } else {
          reject(new Error(`Status ${this.status}`));
        }
      };
      xhr.onerror = function() {
        reject(new Error("Netzwerk-/Dateifehler"));
      };
      xhr.send();
    });
  }

  let fileContent = null;
  let erfolgreicherPfad = "";

  for (const pfad of testPfade) {
    try {
      fileContent = await ladeDateiAlsArrayBuffer(pfad);
      if (fileContent && fileContent.byteLength > 0) {
        erfolgreicherPfad = pfad;
        break;
      }
    } catch (e) {
      // Nächsten Pfad testen
    }
  }

  if (!fileContent) {
    alert(`Fehler: Vorlage konnte nicht geladen werden.\n\nGetestete Pfade:\n- ${testPfade.join('\n- ')}`);
    return;
  }

  try {
    const zip = new window.PizZip(fileContent);
    const doc = new window.docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => ""
    });

    doc.render(data);

    const out = doc.getZip().generate({
      type: "blob",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    });

    const saubererName = aktivesVordruckItem.dateiname.replace('.dotx', '.docx');
    const zielDateiname = `${data.einsatz || data.einsatzstelle || data.f_einsatz || 'Einsatz'}_${saubererName}`;

    if (typeof window.saveAs !== "undefined") {
      window.saveAs(out, zielDateiname);
    } else {
      const url = URL.createObjectURL(out);
      const a = document.createElement("a");
      a.href = url;
      a.download = zielDateiname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

  } catch (err) {
    console.error("Befüllungsfehler:", err);
    alert(`Fehler beim Verarbeiten der Word-Vorlage:\n${err.message}`);
  }
}

function downloadOriginalVorlage(relPfad, dateiname) {
  const downloadLink = document.createElement("a");
  downloadLink.href = relPfad;
  downloadLink.download = dateiname;
  downloadLink.target = "_blank";
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
}

// Global verfügbar machen
window.initVordrucke = initVordrucke;
window.downloadOriginalVorlage = downloadOriginalVorlage;
window.oeffneAusfuellModal = oeffneAusfuellModal;
window.schliesseVordruckModal = schliesseVordruckModal;
window.speichereLokaleFormulardaten = speichereLokaleFormulardaten;
window.generiereWordDokument = generiereWordDokument;