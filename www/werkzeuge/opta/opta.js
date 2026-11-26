/**
 * opta.js – BOS-OPTA- & Funkrufnamen-Decoder mit 1-Klick-Übernahme in thw_units_v1 (numeric ID!)
 */
const BOS_PREFIXES = {
  heros:    { org: 'THW (Technisches Hilfswerk)', color: '#2563eb' },
  florian:  { org: 'Feuerwehr (kommunal / Werkfeuerwehr)', color: '#dc2626' },
  rotkreuz: { org: 'Deutsches Rotes Kreuz (DRK / BRK)', color: '#ea580c' },
  akkon:    { org: 'Johanniter-Unfall-Hilfe (JUH)', color: '#ea580c' },
  johannes: { org: 'Malteser Hilfsdienst (MHD)', color: '#ea580c' },
  sama:     { org: 'Arbeiter-Samariter-Bund (ASB)', color: '#ea580c' },
  pelikan:  { org: 'DLRG (Wasserrettung)', color: '#eab308' },
  kater:    { org: 'Katastrophenschutz / Regieeinheit', color: '#0284c7' },
  adler:    { org: 'Polizei / Bundespolizei', color: '#0369a1' }
};

const THW_VEHICLES = [
  { code: '10', typ: 'MTW ZTr (Mannschaftstransportwagen Zugtrupp)', zf: 1, uf: 1, he: 2 },
  { code: '11', typ: 'FüKW (Führungskraftwagen FGr FK)', zf: 1, uf: 1, he: 2 },
  { code: '12', typ: 'FüKomKW (Führungs- und Kommunikationskraftwagen)', zf: 0, uf: 1, he: 3 },
  { code: '13', typ: 'FmKW (Fernmeldekraftwagen)', zf: 0, uf: 1, he: 5 },
  { code: '17', typ: 'MastKW (Mastkraftwagen)', zf: 0, uf: 0, he: 2 },
  { code: '21', typ: 'PKW OV / Stab (1.)', zf: 0, uf: 1, he: 3 },
  { code: '25', typ: 'MTW OV (Mannschaftstransportwagen OV)', zf: 0, uf: 1, he: 7 },
  { code: '26', typ: 'MTW TZ / FGr', zf: 0, uf: 1, he: 7 },
  { code: '31', typ: 'LKW-K (LKW-Kipper 7t / 9t)', zf: 0, uf: 1, he: 2 },
  { code: '33', typ: 'LKW-K Lkr (LKW-Kipper mit Ladekran)', zf: 0, uf: 1, he: 2 },
  { code: '34', typ: 'MLW 2 (Mannschaftslastwagen Typ II)', zf: 0, uf: 1, he: 5 },
  { code: '35', typ: 'MLW 4 (Mannschaftslastwagen Typ IV)', zf: 0, uf: 1, he: 6 },
  { code: '36', typ: 'MLW 5 (Mannschaftslastwagen Typ V)', zf: 0, uf: 1, he: 5 },
  { code: '41', typ: 'LKW Lbw / Ladebordwand (FGr WP / N)', zf: 0, uf: 1, he: 2 },
  { code: '43', typ: 'LKW 7t Lbw (Logistik / E / WP)', zf: 0, uf: 1, he: 2 },
  { code: '45', typ: 'LKW-Lkr (FGr E / BrB / W)', zf: 0, uf: 1, he: 2 },
  { code: '51', typ: 'GKW 1 (Gerätekraftwagen Bergungsgruppe)', zf: 0, uf: 1, he: 8 },
  { code: '54', typ: 'MzGW (Mehrzweckgerätewagen FGr N)', zf: 0, uf: 1, he: 8 },
  { code: '55', typ: 'MzKW (Mehrzweckkraftwagen)', zf: 0, uf: 1, he: 5 },
  { code: '58', typ: 'BrmG R (Bergungsräumgerät Radlader)', zf: 0, uf: 0, he: 2 },
  { code: '59', typ: 'BrmG B / Teleskoplader / Bagger', zf: 0, uf: 0, he: 2 },
  { code: '61', typ: 'LKW Wechselbrücke / WLF', zf: 0, uf: 0, he: 2 },
  { code: '64', typ: 'Gabelstapler / FGr Log-M', zf: 0, uf: 0, he: 2 },
  { code: '71', typ: 'MzAB / Boot (FGr Wassergefahren)', zf: 0, uf: 1, he: 4 },
  { code: '74', typ: 'FGr TW / Trinkwasseraufbereitung', zf: 0, uf: 1, he: 5 },
  { code: '81', typ: 'NEA 50 / 175 / 200 kVA (Netzersatzanlage)', zf: 0, uf: 0, he: 2 },
  { code: '86', typ: 'Anhänger / Tieflader / Sondertechnik', zf: 0, uf: 0, he: 0 }
];

const THW_ZUG_CODES = {
  '10': 'THW-FüSt (TEL / EAL)',
  '16': 'Fachzug Führung/Kommunikation (FZ FK)',
  '17': 'Fachgruppe Führung (FGr F)',
  '18': 'Fachgruppe Kommunikation (FGr K)',
  '21': '1. Technischer Zug – Zugtrupp (ZTr)',
  '22': '1. Technischer Zug – Bergungsgruppe (B)',
  '24': '1. Technischer Zug – FGr Notversorgung (N)',
  '25': '2. Technischer Zug – Zugtrupp',
  '26': '2. Technischer Zug – Bergungsgruppe',
  '31': 'FGr Räumen (FGr R)',
  '34': 'FGr Infrastruktur (FGr I)',
  '36': 'FGr Elektroversorgung (FGr E)',
  '38': 'FGr Wasserschaden/Pumpen (FGr WP)',
  '41': 'FGr Wassergefahren (FGr W)',
  '42': 'FGr Ortung (FGr O)',
  '46': 'FGr Brückenbau (FGr BrB)',
  '48': 'FGr Schwere Bergung (FGr SB)',
  '62': 'Fachzug Logistik – Verpflegung (Log-V)',
  '64': 'Fachzug Logistik – Materialwirtschaft (Log-M)',
  '86': 'OV-Stab / Ortsverband'
};

const FW_VEHICLES = {
  '10': 'KdoW (Kommandowagen)',
  '11': 'ELW 1 (Einsatzleitwagen 1)',
  '12': 'ELW 2 (Einsatzleitwagen 2)',
  '19': 'MTF / MTW (Mannschaftstransportfahrzeug)',
  '23': 'TLF 3000 (Tanklöschfahrzeug)',
  '24': 'TLF 4000 (Tanklöschfahrzeug)',
  '33': 'DLK 23/12 (Drehleiter)',
  '42': 'LF 10 (Löschgruppenfahrzeug)',
  '44': 'LF 20 / HLF 10',
  '46': 'HLF 20 (Hilfeleistungslöschgruppenfahrzeug)',
  '51': 'RW 1 (Rüstwagen)',
  '52': 'RW 2 (Rüstwagen)',
  '65': 'WLF (Wechselladerfahrzeug)',
  '74': 'GW-L2 (Gerätewagen Logistik)',
  '83': 'RTW (Rettungswagen)',
  '82': 'NEF (Notarzteinsatzfahrzeug)',
  '85': 'KTW (Krankentransportwagen)'
};

const OPTA_BUNDESLAENDER = {
  'BY': 'Bayern', 'BW': 'Baden-Württemberg', 'BE': 'Berlin', 'BB': 'Brandenburg',
  'HB': 'Bremen', 'HH': 'Hamburg', 'HE': 'Hessen', 'MV': 'Mecklenburg-Vorpommern',
  'NI': 'Niedersachsen', 'NW': 'Nordrhein-Westfalen', 'RP': 'Rheinland-Pfalz',
  'SL': 'Saarland', 'SN': 'Sachsen', 'ST': 'Sachsen-Anhalt', 'SH': 'Schleswig-Holstein',
  'TH': 'Thüringen', 'BU': 'Bund (THW / BPOL / Bw)'
};

let lastDecoded = null;

function escOp(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function decodeBosString(raw) {
  const input = String(raw || '').trim();
  if (!input) return null;

  // 1. Prüfung auf 24-stellige Digitalfunk-OPTA (z. B. "RP NW  THW 21/10   FZG01" oder "BU  THW NW  2251 ...")
  const compact = input.toUpperCase();
  const landPrefix = compact.slice(0, 2);
  if (compact.length >= 16 && OPTA_BUNDESLAENDER[landPrefix] && !compact.includes('HEROS') && !compact.includes('FLORIAN')) {
    const bosCode = compact.slice(2, 6).trim() || compact.slice(6, 10).trim();
    const numMatch = compact.match(/(\d{2})[\/\-]?(\d{2})/);
    const zug = numMatch ? numMatch[1] : '';
    const fzg = numMatch ? numMatch[2] : '';
    const thwVeh = THW_VEHICLES.find(v => v.code === fzg);
    return {
      mode: 'OPTA (Digitalfunk-Kennung)',
      org: compact.includes('THW') ? 'THW (Bund)' : (compact.includes('FW') ? 'Feuerwehr' : (compact.includes('POL') ? 'Polizei' : 'BOS')),
      color: compact.includes('THW') ? '#2563eb' : '#0284c7',
      funkrufname: input,
      ort: `${OPTA_BUNDESLAENDER[landPrefix]} (${landPrefix})`,
      einheit: THW_ZUG_CODES[zug] || (zug ? `Einheit/Wache ${zug}` : 'Digitalfunk-Teilnehmer'),
      fahrzeug: thwVeh ? thwVeh.typ : (FW_VEHICLES[fzg] || `Takt. Kennzahl /${fzg || '??'}`),
      zf: thwVeh ? thwVeh.zf : 0,
      uf: thwVeh ? thwVeh.uf : 1,
      he: thwVeh ? thwVeh.he : 3
    };
  }

  // 2. Klassischer BOS-Funkrufname (z. B. "Heros Neustadt 22/51" oder "Florian Neustadt 1/46-1")
  const tokens = input.split(/\s+/);
  const firstLow = (tokens[0] || '').toLowerCase();
  const prefixInfo = BOS_PREFIXES[firstLow] || { org: 'Unbekannte BOS-Organisation', color: '#64748b' };
  const slashMatch = input.match(/(\d{1,2})\s*\/\s*(\d{2})(?:\s*-\s*(\d+))?/);

  let ort = tokens.length > 2 ? tokens.slice(1, tokens.length - 1).join(' ') : (tokens[1] || '-');
  if (slashMatch && ort.includes('/')) ort = '-';

  const partA = slashMatch ? slashMatch[1].padStart(2, '0') : '';
  const partB = slashMatch ? slashMatch[2] : '';
  const subNr = slashMatch && slashMatch[3] ? ` (Nr. ${slashMatch[3]})` : '';

  let einheit = partA ? `Einheit / Wache ${partA}` : 'Nicht eindeutig';
  let fahrzeug = partB ? `Kennzahl /${partB}${subNr}` : 'Kein Fahrzeugcode erkannt';
  let zf = 0, uf = 1, he = 5;

  if (firstLow === 'heros' || input.toLowerCase().includes('thw')) {
    if (THW_ZUG_CODES[partA]) einheit = THW_ZUG_CODES[partA];
    const veh = THW_VEHICLES.find(v => v.code === partB);
    if (veh) {
      fahrzeug = veh.typ + subNr;
      zf = veh.zf; uf = veh.uf; he = veh.he;
    }
  } else if (FW_VEHICLES[partB]) {
    fahrzeug = FW_VEHICLES[partB] + subNr;
    zf = partB === '10' || partB === '11' ? 1 : 0;
    uf = 1;
    he = ['42', '44', '46'].includes(partB) ? 7 : 2;
  }

  return {
    mode: 'BOS-Funkrufname',
    org: prefixInfo.org,
    color: prefixInfo.color,
    funkrufname: input,
    ort,
    einheit,
    fahrzeug,
    zf, uf, he
  };
}

function initOptaModul() {
  renderOptaApp();
}

function renderOptaApp() {
  const root = document.getElementById('opta-root');
  if (!root) return;
  root.innerHTML = `
    <div class="tool-panel">
      <h3>Funkrufname oder 24-stellige OPTA eingeben</h3>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <input type="text" id="opta-input" class="tool-inp tool-mono" style="flex:1; min-width:260px;" placeholder="z. B. Heros Neustadt 22/51  oder  Florian Neustadt 1/46-1  oder  BU THW NW 21/10" oninput="runOptaDecode()">
        <button type="button" class="tool-btn tool-btn-ghost" onclick="setOptaExample('Heros Neustadt 21/10')">Bsp: ZTr</button>
        <button type="button" class="tool-btn tool-btn-ghost" onclick="setOptaExample('Heros Neustadt 22/51')">Bsp: GKW 1</button>
        <button type="button" class="tool-btn tool-btn-ghost" onclick="setOptaExample('Heros Neustadt 24/54')">Bsp: MzGW</button>
        <button type="button" class="tool-btn tool-btn-ghost" onclick="setOptaExample('Florian Neustadt 1/46-1')">Bsp: FW HLF</button>
      </div>
      <div id="opta-result-box"></div>
    </div>

    <div class="tool-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <h3 style="margin:0;">THW-Fahrzeug- &amp; Taktische Kennzahlen (Nachschlagetabelle)</h3>
        <input type="text" id="opta-ref-search" class="tool-inp" style="max-width:280px;" placeholder="Kennzahl oder Fahrzeug filtern..." oninput="renderOptaRefTable()">
      </div>
      <div id="opta-ref-wrap" class="tool-tbl-wrap"></div>
    </div>
  `;
  renderOptaRefTable();
  setOptaExample('Heros Neustadt 22/51');
}

window.setOptaExample = function (txt) {
  const inp = document.getElementById('opta-input');
  if (inp) inp.value = txt;
  runOptaDecode();
};

window.runOptaDecode = function () {
  const box = document.getElementById('opta-result-box');
  if (!box) return;
  const raw = document.getElementById('opta-input')?.value || '';
  lastDecoded = decodeBosString(raw);
  if (!lastDecoded) {
    box.innerHTML = `<div class="tool-alert tool-alert-info">Gib einen BOS-Funkrufnamen (z. B. <code>Heros Neustadt 22/51</code>) oder eine Digitalfunk-OPTA ein.</div>`;
    return;
  }
  const d = lastDecoded;
  const stStr = `${d.zf}/${d.uf}/${d.he} = ${d.zf + d.uf + d.he}`;
  box.innerHTML = `
    <div style="background:var(--bg-main,#0b111e); border:1px solid var(--border-color,#253654); border-left:5px solid ${d.color}; border-radius:8px; padding:14px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <div>
          <span class="tool-badge" style="background:${d.color}; color:#fff;">${escOp(d.mode)}</span>
          <strong style="font-size:17px; margin-left:8px;">${escOp(d.funkrufname)}</strong>
        </div>
        <button type="button" class="tool-btn tool-btn-success" onclick="addDecodedUnitToMission()">+ Direkt in Kräfteverwaltung anlegen</button>
      </div>
      <div class="tool-kpis">
        <div class="tool-kpi" style="border-left-color:${d.color};"><div class="tool-kpi-lbl">Organisation</div><div class="tool-kpi-val" style="font-size:15px;">${escOp(d.org)}</div></div>
        <div class="tool-kpi"><div class="tool-kpi-lbl">Ort / Bereich</div><div class="tool-kpi-val" style="font-size:15px;">${escOp(d.ort)}</div></div>
        <div class="tool-kpi"><div class="tool-kpi-lbl">Einheit / Zug</div><div class="tool-kpi-val" style="font-size:15px;">${escOp(d.einheit)}</div></div>
        <div class="tool-kpi" style="border-left-color:#10b981;"><div class="tool-kpi-lbl">Fahrzeugtyp &amp; Regelstärke</div><div class="tool-kpi-val" style="font-size:14px;">${escOp(d.fahrzeug)}</div><div class="tool-kpi-sub tool-mono">Soll-Stärke: ${stStr}</div></div>
      </div>
    </div>
  `;
};

window.addDecodedUnitToMission = function () {
  if (!lastDecoded) return;
  const d = lastDecoded;
  let units = [];
  try { units = JSON.parse(localStorage.getItem('thw_units_v1') || '[]') || []; } catch (e) { units = []; }
  if (units.some(u => String(u.funk || '').toLowerCase() === d.funkrufname.toLowerCase())) {
    if (!confirm(`"${d.funkrufname}" existiert bereits in der Kräfteliste. Trotzdem erneut anlegen?`)) return;
  }
  // Numerische Integer-ID für volle einsatz.js-Kompatibilität!
  const nextId = units.length > 0 ? Math.max(...units.map(x => Number(x.id) || 0)) + 1 : 1;
  const staerkeStr = `${d.zf}/${d.uf}/${d.he} = ${d.zf + d.uf + d.he}`;
  units.push({
    id: nextId,
    _syncTs: Date.now(),
    funk: d.funkrufname,
    typ: `${d.einheit} / ${d.fahrzeug}`.slice(0, 70),
    fzg: '',
    fahrer: '',
    leader: '',
    phone: '',
    fuel: 'Diesel',
    tank: 100,
    staerke: staerkeStr,
    status: '3',
    auftrag: ''
  });
  localStorage.setItem('thw_units_v1', JSON.stringify(units));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof window.fokusSyncPushKeys === 'function') window.fokusSyncPushKeys(['thw_units_v1', 'thw_etb_master_v1']);
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'OPTA-Decoder',
      absender: 'Zugtrupp',
      empfaenger: d.funkrufname,
      text: `Einheit aus BOS-Decoder übernommen: ${d.funkrufname} (${d.fahrzeug}, Stärke ${staerkeStr}, Status 3).`,
      kategorie: 'vorkommnis',
      veranlassung: 'In Kräfteverwaltung disponiert'
    });
  }
  alert(`"${d.funkrufname}" wurde mit Stärke ${staerkeStr} in die Kräfteverwaltung übernommen!`);
};

window.renderOptaRefTable = function () {
  const wrap = document.getElementById('opta-ref-wrap');
  if (!wrap) return;
  const q = (document.getElementById('opta-ref-search')?.value || '').toLowerCase().trim();
  const rows = THW_VEHICLES.filter(v => !q || v.code.includes(q) || v.typ.toLowerCase().includes(q));
  wrap.innerHTML = `
    <table class="tool-tbl">
      <thead><tr><th>Kennzahl</th><th>THW Fahrzeug / Ausstattung</th><th>Regelstärke</th><th style="text-align:right;">Test</th></tr></thead>
      <tbody>
        ${rows.map(v => `
          <tr>
            <td class="tool-mono"><strong>--/${v.code}</strong></td>
            <td>${escOp(v.typ)}</td>
            <td class="tool-mono">${v.zf}/${v.uf}/${v.he} = ${v.zf + v.uf + v.he}</td>
            <td style="text-align:right;"><button type="button" class="tool-btn tool-btn-ghost tool-btn-sm" onclick="setOptaExample('Heros OV 22/${v.code}')">Dekodieren</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
};

document.addEventListener('DOMContentLoaded', initOptaModul);
