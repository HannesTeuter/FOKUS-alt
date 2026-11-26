/**
 * agt.js – Atemschutzüberwachung & Atemschutzsammelstelle
 * Inklusive THW-ASÜ-Vordruck-Generator im offiziellen Fb-Fü-2-Design (A4 Querformat)
 * Hinweis: Schreibt NICHT ins zentrale ETB, liest aber Einsatz-Metadaten aus.
 */

const AGT_TRUPPS_KEY   = 'thw_agt_trupps_v1';
const AGT_HISTORY_KEY  = 'thw_agt_history_v1';
const AGT_POOL_KEY     = 'thw_agt_pool_v1';
const AGT_MATERIAL_KEY = 'thw_agt_material_v1';
const AGT_META_KEY     = 'thw_agt_meta_v1';

// Originale THW-Grafiken aus Fb Fü 2 für einheitliches Behörden-Layout
const AGT_THW_LOGO_TEXT_B64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKgAAAAyCAIAAABH1AfGAAAAAXNSR0IArs4c6QAAAAlwSFlzAAAOxAAADsMB2mqY3AAABC1JREFUeF7tXNty6zAITPr//5x6qo6qAloWSXYcm8x5OTHisosAWZk+H4/XI/J5xcQjqn9kn0+5ZG+Lwuje5t4SoKbhK8xMLrgEAkn8JWiMB5HExzG7xIqto/417dLe2ibU+6aNvcqT3ZGR1z5Ux0gr1UPGnEtlSEkRxn4CkJkAeX96klPE6zkFB2zKt6DXmAUujCEho1O2GBKwuqMW8FkzZGozoeehEEnJQFGWYM8HS/2mtKfXfATk+d3mSoo6ZHroIm4WM9d0L8CQOWw6hLlr92tL2/qvF56QcZXidHNBJAUYN0hVjFgBwfwc4AljIlScBne8qM8mKNUPswAynYyxgjkzc5oBUeTumLdMPtUGpDHEfgLMza4nQggTbyo126cZdusu2ENiLYO7liFXMWJtnxbJpAGpChnNeuzQuE2a0M5vJsLE61mj7T3MvKNJxb2GhM/d+vz+69XzgUmF6aSisLl+CjcYfMqSNoFmia9eatVuACcXAB29V4QZDlZFXQE3O2nPShVeRvyqeE6lBxA5f2TYNVI8im7OJ/EO/qANkUPirgS7Da6XAc+Xyuo2HrdnM8UNzIO94Rn4QD7SQxO5EEekY+Gja10KOYNNkIkllPwjnmxdPT96zYbfGRvorg8hKy2LptumubLK5IZXovnQaqvMgJ+mNvCliGhBqe+NdctPNWRq7yF2wtFVTOkgatP5EeKZ8s7IRI8xezA6ozOU2VFA9KHXdZU3sUmOEF96FTCjH0Xl3SDfLiBiBAHi2PlAVpn4bQd6uONdScnPRWBwx39uwOl5QSCJv2kmJPFJ/E0RuGnYueOT+JsicNOwc8f/XlTz75WvkSnGJc1hgQGswWvt8vqofnq3Hcwt9ZLLj8Pgcg0xIVcl993xd9viIm/uS/zAy3B3z32QwDtLfYFp7D6bhDh07d3qBAtJ0wNi1Sh/3VIAZHqf8OeDiWdaGnOnXhGp8A0MH+ZaoBBcwLcMYbH68wVAfC+WLPVyZy7s/YwqLDPzFJecJB7hs+pGtWdjPjMGGkpZcjri689F3F+YDLOiF0Z/LqAv4815RTeR8k2vhRc39NOSH2Px9oI9HfHDKbzrwh4lM0bBVMsPd0w2mINOEo+4a8uPkCOnM2YCrdUCmDO9dPNDVM1WPomXkPbQdFvPzO4/YK2I63TE16LKFLED8JLHX/VHudr92mvqzBB3cCynI/7g+HsllGnqbqXFE19rWqS7/u88LCL5kngJqWi0A4UHJAToI/PUag3CXMt9Ej8F+ADHTDvgz7Su9z3u3/nKduDNaHsO7i0voYKnYwsZwlr3TB/AFgQUgojw4aI+1SHnjnf3zD8Bt6+3AkJYr3W1bbYZmVgMP9JJ/ABoK5dgXlexrvW8s9SvxC91BRHIHR8E7CriSfxVmAzGkcQHAbuKeBJ/FSaDcXwDPvdg7dwjqLEAAAAASUVORK5CYII=";
const AGT_THW_LOGO_GEAR_B64 = "data:image/png;base64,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";

// Gerätetypen mit Richtzeiten & Druckschwellen
const AGT_GERAETE_TYPEN = {
  pa_300: {
    label: 'PA 300 bar (Standard – 30 Min.)',
    maxMin: 30,
    sollBar: 300,
    minStartBar: 270,
    drittel1Min: 10,
    drittel2Min: 20,
    rueckzugBar: 110,
    warnBar: 60
  },
  pa_twin: {
    label: 'Langzeit-PA / Twinpack 2×300 bar (60 Min.)',
    maxMin: 60,
    sollBar: 300,
    minStartBar: 270,
    drittel1Min: 20,
    drittel2Min: 40,
    rueckzugBar: 110,
    warnBar: 60
  },
  csa: {
    label: 'Chemikalienschutzanzug / CSA (20 Min.)',
    maxMin: 20,
    sollBar: 300,
    minStartBar: 270,
    drittel1Min: 7,
    drittel2Min: 13,
    rueckzugBar: 120,
    warnBar: 60
  }
};

let agtActiveTab = 'ueberwachung';
let agtTrupps = [];
let agtHistory = [];
let agtPersonalPool = [];
let agtMaterial = {
  paGeraete: 8,
  vollmasken: 12,
  flaschenVoll: 16,
  flaschenLeer: 0,
  filterAbek: 12
};

let agtMeta = {
  einsatzName: '',
  ort: '',
  einsatzleiter: '',
  einsatzNummer: '',
  modus: 'Einsatz', // 'Einsatz' | 'Übung'
  asueName: '',
  asueFunktion: 'GrFü / ASÜ',
  nachweisName: ''
};

let agtAudioEnabled = true;
let agtLastBeepTimestamp = 0;

// =========================================================================
// INITIALISIERUNG & DATENHALTUNG
// =========================================================================

function initAgtModul() {
  agtTrupps       = JSON.parse(localStorage.getItem(AGT_TRUPPS_KEY) || '[]');
  agtHistory      = JSON.parse(localStorage.getItem(AGT_HISTORY_KEY) || '[]');
  agtPersonalPool = JSON.parse(localStorage.getItem(AGT_POOL_KEY) || '[]');

  const savedMat = JSON.parse(localStorage.getItem(AGT_MATERIAL_KEY) || 'null');
  if (savedMat) agtMaterial = Object.assign(agtMaterial, savedMat);

  // Metadaten aus Einsatz-Modul übernehmen, falls im AGT-Modul noch leer
  const einsatzMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta') || 'null');
  const savedAgtMeta = JSON.parse(localStorage.getItem(AGT_META_KEY) || 'null');
  if (savedAgtMeta) agtMeta = Object.assign(agtMeta, savedAgtMeta);
  if (!agtMeta.einsatzName && einsatzMeta && einsatzMeta.stichwort && einsatzMeta.stichwort !== 'Keine Lage erfasst') {
    agtMeta.einsatzName = einsatzMeta.stichwort;
  }
  if (!agtMeta.ort && einsatzMeta && einsatzMeta.ort) {
    agtMeta.ort = einsatzMeta.ort;
  }

  renderAgtApp();

  if (window._agtTickTimer) clearInterval(window._agtTickTimer);
  window._agtTickTimer = setInterval(() => {
    if (agtActiveTab === 'ueberwachung') {
      updateLiveTruppTimers();
    } else if (agtActiveTab === 'sammelstelle') {
      updateLiveRegenerationTimers();
    }
    updateAgtKpisAndAlarm();
  }, 1000);
}

function saveAgtTrupps()   { localStorage.setItem(AGT_TRUPPS_KEY, JSON.stringify(agtTrupps)); }
function saveAgtHistory()  { localStorage.setItem(AGT_HISTORY_KEY, JSON.stringify(agtHistory)); }
function saveAgtPool()     { localStorage.setItem(AGT_POOL_KEY, JSON.stringify(agtPersonalPool)); }
function saveAgtMaterial() { localStorage.setItem(AGT_MATERIAL_KEY, JSON.stringify(agtMaterial)); }
function saveAgtMeta()     { localStorage.setItem(AGT_META_KEY, JSON.stringify(agtMeta)); }

// =========================================================================
// AKUSTISCHER SIGNALTON (OFFLINE PER WEB AUDIO API)
// =========================================================================

window.toggleAgtAudioAlarm = function() {
  agtAudioEnabled = !agtAudioEnabled;
  const btn = document.getElementById('agt-btn-sound');
  if (btn) {
    btn.innerText = agtAudioEnabled ? 'Akustik-Alarm: EIN' : 'Akustik-Alarm: AUS';
  }
  if (agtAudioEnabled) playAgtBeep(660, 120);
};

function playAgtBeep(freq = 880, durationMs = 220) {
  if (!agtAudioEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch (e) {}
}

// =========================================================================
// BERECHNUNG DER TRUPP-ZEITEN & MEILENSTEINE
// =========================================================================

function getTruppMetrics(t) {
  const cfg = AGT_GERAETE_TYPEN[t.geraetTyp] || AGT_GERAETE_TYPEN.pa_300;
  const startBar = Math.min(
    parseInt(t.tfDruck, 10) || 300,
    parseInt(t.tm1Druck, 10) || 300,
    t.tm2Name ? (parseInt(t.tm2Druck, 10) || 300) : 999
  );
  const aktuellMinBar = t.aktuellDruck !== null && t.aktuellDruck !== undefined
    ? parseInt(t.aktuellDruck, 10)
    : startBar;

  if (t.status === 'standby') {
    return {
      cfg,
      startBar,
      aktuellMinBar,
      elapsedSec: 0,
      restSec: cfg.maxMin * 60,
      progressPct: 0,
      ampel: 'standby',
      hinweis: 'Sicherheitstrupp einsatzbereit in Bereitstellung'
    };
  }

  const elapsedSec = Math.max(0, Math.floor((Date.now() - t.startTimestamp) / 1000));
  const maxSec = cfg.maxMin * 60;
  const restSec = maxSec - elapsedSec;
  const elapsedMin = elapsedSec / 60;
  const progressPct = Math.min(100, Math.max(0, (elapsedSec / maxSec) * 100));

  let ampel = 'ok';
  let hinweis = 'Regelbetrieb läuft';

  if (restSec <= 0 || aktuellMinBar <= cfg.warnBar) {
    ampel = 'crit';
    hinweis = restSec <= 0
      ? 'MAXIMALE EINSATZZEIT ABGELAUFEN – SOFORTIGER RÜCKZUG!'
      : `KRITISCHER RESTDRUCK (${aktuellMinBar} bar) – SOFORTIGER RÜCKZUG!`;
  } else if (elapsedMin >= cfg.drittel2Min && !t.check2Drittel) {
    ampel = 'crit';
    hinweis = `2. KONTROLLE / RÜCKZUG FÄLLIG (ab ${cfg.drittel2Min}. Min.)`;
  } else if (aktuellMinBar <= cfg.rueckzugBar && t.phase !== 'rueckzug') {
    ampel = 'warn';
    hinweis = `Rückzugsdruck erreicht (${aktuellMinBar} bar) – Rückweg antreten`;
  } else if (elapsedMin >= cfg.drittel1Min && !t.check1Drittel) {
    ampel = 'warn';
    hinweis = `1. KONTROLLE FÄLLIG (ab ${cfg.drittel1Min}. Min.)`;
  } else if (t.phase === 'rueckzug') {
    hinweis = 'Trupp auf dem Rückweg zum Ausgang';
  }

  return {
    cfg,
    startBar,
    aktuellMinBar,
    elapsedSec,
    restSec,
    progressPct,
    ampel,
    hinweis
  };
}

function formatMinSec(totalSeconds) {
  const neg = totalSeconds < 0;
  const abs = Math.abs(totalSeconds);
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${neg ? '-' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function addMinutesToTimeStr(baseTimestamp, addMinutes) {
  const d = new Date((baseTimestamp || Date.now()) + addMinutes * 60000);
  return d.toTimeString().slice(0, 5);
}

// =========================================================================
// HAUPT-RENDERER & KPI-LEISTE
// =========================================================================

function renderAgtApp() {
  const root = document.getElementById('agt-root');
  if (!root) return;

  const imEinsatzCount = agtTrupps.filter(t => t.status === 'active').length;
  const standbyCount   = agtTrupps.filter(t => t.status === 'standby').length;
  const bereitPersonal = agtPersonalPool.filter(p => p.status === 'bereit').length;

  root.innerHTML = `
    <div class="agt-container">
      <!-- KPI-LEISTE -->
      <div class="agt-kpi-grid" id="agt-kpi-area"></div>

      <!-- NAVIGATIONSTABS -->
      <div class="agt-tabs">
        <button class="agt-tab-btn ${agtActiveTab === 'ueberwachung' ? 'active' : ''}" onclick="switchAgtTab('ueberwachung')">
          Atemschutzüberwachung (${imEinsatzCount} aktiv / ${standbyCount} Sicherheitstrupp)
        </button>
        <button class="agt-tab-btn ${agtActiveTab === 'sammelstelle' ? 'active' : ''}" onclick="switchAgtTab('sammelstelle')">
          Atemschutzsammelstelle (${bereitPersonal} AGT bereit / ${agtMaterial.flaschenVoll} Flaschen voll)
        </button>
        <button class="agt-tab-btn ${agtActiveTab === 'protokoll' ? 'active' : ''}" onclick="switchAgtTab('protokoll')">
          ASÜ-Formular &amp; Nachweis (${agtHistory.length} abgeschlossen)
        </button>
      </div>

      <!-- TAB-INHALT -->
      <div id="agt-tab-content"></div>
    </div>
  `;

  updateAgtKpisAndAlarm();

  if (agtActiveTab === 'ueberwachung') renderUeberwachungTab();
  else if (agtActiveTab === 'sammelstelle') renderSammelstelleTab();
  else if (agtActiveTab === 'protokoll') renderProtokollTab();
}

window.switchAgtTab = function(tabName) {
  agtActiveTab = tabName;
  renderAgtApp();
};

function updateAgtKpisAndAlarm() {
  const kpiArea = document.getElementById('agt-kpi-area');
  const statusBadge = document.getElementById('agt-global-status');

  let aktiveTrupps = 0;
  let sicherheitsTrupps = 0;
  let warnungen = 0;
  let kritisch = 0;

  agtTrupps.forEach(t => {
    const m = getTruppMetrics(t);
    if (t.status === 'active') aktiveTrupps++;
    if (t.status === 'standby') sicherheitsTrupps++;
    if (m.ampel === 'warn') warnungen++;
    if (m.ampel === 'crit') kritisch++;
  });

  if ((kritisch > 0 || warnungen > 0) && Date.now() - agtLastBeepTimestamp > 15000) {
    agtLastBeepTimestamp = Date.now();
    playAgtBeep(kritisch > 0 ? 960 : 720, kritisch > 0 ? 320 : 180);
  }

  if (statusBadge) {
    if (kritisch > 0) {
      statusBadge.className = 'agt-badge-alert';
      statusBadge.innerText = `ALARM: ${kritisch} Trupp(s) mit kritischer Zeit / 2. Kontrolle!`;
    } else if (warnungen > 0) {
      statusBadge.className = 'agt-badge-alert';
      statusBadge.innerText = `HINWEIS: ${warnungen} Trupp(s) – Druckabfrage fällig`;
    } else {
      statusBadge.className = 'agt-badge-ok';
      statusBadge.innerText = `Überwachung aktiv – Keine offenen Warnungen`;
    }
  }

  const moeglicheTrupps = Math.floor(agtMaterial.flaschenVoll / 2);
  const bereitAgt = agtPersonalPool.filter(p => p.status === 'bereit').length;

  if (!kpiArea) return;
  kpiArea.innerHTML = `
    <div class="agt-kpi-card active-trupps">
      <div class="agt-kpi-title">Trupps im Gefahrenbereich</div>
      <div class="agt-kpi-val">${aktiveTrupps} Trupps aktiv</div>
      <div class="agt-kpi-sub">Überwachung</div>
    </div>
    <div class="agt-kpi-card sicherheit">
      <div class="agt-kpi-title">Sicherheitstrupps (Bereitstellung)</div>
      <div class="agt-kpi-val">${sicherheitsTrupps} bereit</div>
      <div class="agt-kpi-sub">${aktiveTrupps > 0 && sicherheitsTrupps === 0 ? 'Achtung: Sicherheitstrupp stellen!' : 'Sicherung abgedeckt'}</div>
    </div>
    <div class="agt-kpi-card flaschen">
      <div class="agt-kpi-title">Sammelstelle (Luft &amp; Personal)</div>
      <div class="agt-kpi-val">${agtMaterial.flaschenVoll} Flaschen / ${bereitAgt} AGT</div>
      <div class="agt-kpi-sub">Reicht für ca. ${moeglicheTrupps} weitere 2er-Trupps</div>
    </div>
    <div class="agt-kpi-card ${kritisch + warnungen > 0 ? 'warn' : ''}">
      <div class="agt-kpi-title">Offene Kontrollen / Alarme</div>
      <div class="agt-kpi-val" style="color: ${kritisch > 0 ? '#ef4444' : (warnungen > 0 ? '#f59e0b' : '#10b981')};">${kritisch + warnungen}</div>
      <div class="agt-kpi-sub">${kritisch} kritisch | ${warnungen} Hinweise</div>
    </div>
  `;
}

// =========================================================================
// TAB 1: ATEMSCHUTZÜBERWACHUNG (TRUPP-ANLAGE & LIVE-TAFEL)
// =========================================================================

function renderUeberwachungTab() {
  const container = document.getElementById('agt-tab-content');
  if (!container) return;

  const freieAgt = agtPersonalPool.filter(p => p.status === 'bereit');
  const datalistHtml = freieAgt.map(p => `<option value="${escapeHtmlAgt(p.name)} (${escapeHtmlAgt(p.ov)})">`).join('');

  container.innerHTML = `
    <div class="agt-split-layout">
      <!-- LINKE SPALTE: NEUEN TRUPP ANLEGEN & STARTEN -->
      <div class="agt-panel">
        <div class="agt-panel-header">
          <h3 class="agt-panel-title">Neuen Atemschutztrupp registrieren</h3>
        </div>

        <datalist id="agt-free-personnel-list">${datalistHtml}</datalist>

        <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="agt-lbl">Trupp-Bezeichnung / Funkrufname *</label>
            <input type="text" id="agt-in-name" class="agt-inp" placeholder="z. B. 1. Trupp / Angriffstrupp B">
          </div>
          <div>
            <label class="agt-lbl">Einsatzrolle *</label>
            <select id="agt-in-rolle" class="agt-inp">
              <option value="angriff">Angriffs- / Arbeitstrupp (Sofort starten)</option>
              <option value="sicherheit">Sicherheitstrupp (Bereitstellung)</option>
            </select>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="agt-lbl">Gerätetyp / Einsatzzeit *</label>
            <select id="agt-in-geraet" class="agt-inp">
              <option value="pa_300">PA 300 bar (30 Min.)</option>
              <option value="pa_twin">Langzeit-PA / Twinpack (60 Min.)</option>
              <option value="csa">Chemikalienschutzanzug / CSA (20 Min.)</option>
            </select>
          </div>
          <div>
            <label class="agt-lbl">Einsatzort / Abschnitt *</label>
            <input type="text" id="agt-in-ort" class="agt-inp" value="${escapeHtmlAgt(agtMeta.ort)}" placeholder="z. B. Keller Gebäude B">
          </div>
        </div>

        <div style="margin-bottom: 8px;">
          <label class="agt-lbl">Einsatzziel / Auftrag</label>
          <input type="text" id="agt-in-auftrag" class="agt-inp" placeholder="z. B. Erkundung &amp; Personensuche, Absperrschieber schließen">
        </div>

        <!-- TRUPPMITGLIEDER INKL. MASK.-/GERÄTE-NR. FÜR ASÜ-VORDRUCK -->
        <div style="display: grid; grid-template-columns: 1.4fr 0.6fr 0.6fr 0.65fr; gap: 5px; margin-bottom: 6px;">
          <div>
            <label class="agt-lbl">Truppführer (TF) *</label>
            <input type="text" id="agt-in-tf" list="agt-free-personnel-list" class="agt-inp" placeholder="Name TF">
          </div>
          <div>
            <label class="agt-lbl">Maske-Nr.</label>
            <input type="text" id="agt-in-tf-maske" class="agt-inp" placeholder="AA">
          </div>
          <div>
            <label class="agt-lbl">Gerät-Nr.</label>
            <input type="text" id="agt-in-tf-pa" class="agt-inp" placeholder="PA">
          </div>
          <div>
            <label class="agt-lbl">Druck (bar)</label>
            <input type="number" id="agt-in-tf-bar" class="agt-inp" value="300" min="100" max="330">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1.4fr 0.6fr 0.6fr 0.65fr; gap: 5px; margin-bottom: 6px;">
          <div>
            <label class="agt-lbl">Truppmann 1 (TM 1) *</label>
            <input type="text" id="agt-in-tm1" list="agt-free-personnel-list" class="agt-inp" placeholder="Name TM 1">
          </div>
          <div>
            <label class="agt-lbl">Maske-Nr.</label>
            <input type="text" id="agt-in-tm1-maske" class="agt-inp" placeholder="AA">
          </div>
          <div>
            <label class="agt-lbl">Gerät-Nr.</label>
            <input type="text" id="agt-in-tm1-pa" class="agt-inp" placeholder="PA">
          </div>
          <div>
            <label class="agt-lbl">Druck (bar)</label>
            <input type="number" id="agt-in-tm1-bar" class="agt-inp" value="300" min="100" max="330">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1.4fr 0.6fr 0.6fr 0.65fr; gap: 5px; margin-bottom: 10px;">
          <div>
            <label class="agt-lbl">Truppmann 2 (optional)</label>
            <input type="text" id="agt-in-tm2" list="agt-free-personnel-list" class="agt-inp" placeholder="Optional">
          </div>
          <div>
            <label class="agt-lbl">Maske-Nr.</label>
            <input type="text" id="agt-in-tm2-maske" class="agt-inp" placeholder="AA">
          </div>
          <div>
            <label class="agt-lbl">Gerät-Nr.</label>
            <input type="text" id="agt-in-tm2-pa" class="agt-inp" placeholder="PA">
          </div>
          <div>
            <label class="agt-lbl">Druck (bar)</label>
            <input type="number" id="agt-in-tm2-bar" class="agt-inp" value="300" min="100" max="330">
          </div>
        </div>

        <!-- TOTMANNWARNER & KURZCHECK VOR DEM VORGEHEN -->
        <div class="agt-check-box" style="margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 11px; font-weight: 800; color: #60a5fa; text-transform: uppercase;">Kurzcheck &amp; Totmannwarner vor Vorgehen</span>
            <button type="button" class="agt-btn agt-btn-sm agt-btn-ghost" onclick="checkAllAgtStartBoxes()">Alle Checks OK</button>
          </div>
          <label class="agt-check-row">
            <input type="checkbox" id="agt-chk-totmann">
            <span>Totmannwarner / Bewegungslosmelder aktiviert &amp; geprüft</span>
          </label>
          <label class="agt-check-row">
            <input type="checkbox" id="agt-chk-druck">
            <span>Flaschenventil voll offen &amp; Fülldruck mindestens 90 % (270 bar)</span>
          </label>
          <label class="agt-check-row">
            <input type="checkbox" id="agt-chk-maske">
            <span>Maskendichtprobe &amp; Funkverbindung geprüft</span>
          </label>
        </div>

        <button type="button" class="agt-btn agt-btn-success" style="width: 100%; padding: 10px;" onclick="startNewAgtTrupp()">
          Trupp einbuchen &amp; Überwachung starten
        </button>
      </div>

      <!-- RECHTE SPALTE: AKTIVE TRUPP-KARTEN + DIREKT-DRUCK ASÜ-TAFEL -->
      <div>
        <div style="display: flex; justify-content: flex-end; margin-bottom: 10px;">
          <button type="button" class="agt-btn agt-btn-primary" onclick="printThwAsuSheet(true)">
            Aktuelle ASÜ-Tafel drucken / als PDF speichern (A4 Querformat)
          </button>
        </div>
        <div class="agt-trupp-grid" id="agt-trupp-cards-area"></div>
      </div>
    </div>
  `;

  updateLiveTruppTimers();
}

window.checkAllAgtStartBoxes = function() {
  ['agt-chk-totmann', 'agt-chk-druck', 'agt-chk-maske'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.checked = true;
  });
};

window.startNewAgtTrupp = function() {
  const name = document.getElementById('agt-in-name')?.value.trim();
  const rolle = document.getElementById('agt-in-rolle')?.value || 'angriff';
  const geraetTyp = document.getElementById('agt-in-geraet')?.value || 'pa_300';
  const ort = document.getElementById('agt-in-ort')?.value.trim();
  const auftrag = document.getElementById('agt-in-auftrag')?.value.trim();

  const tfName = document.getElementById('agt-in-tf')?.value.trim();
  const tfMaske = document.getElementById('agt-in-tf-maske')?.value.trim() || '';
  const tfPa = document.getElementById('agt-in-tf-pa')?.value.trim() || '';
  const tfBar = parseInt(document.getElementById('agt-in-tf-bar')?.value, 10) || 300;

  const tm1Name = document.getElementById('agt-in-tm1')?.value.trim();
  const tm1Maske = document.getElementById('agt-in-tm1-maske')?.value.trim() || '';
  const tm1Pa = document.getElementById('agt-in-tm1-pa')?.value.trim() || '';
  const tm1Bar = parseInt(document.getElementById('agt-in-tm1-bar')?.value, 10) || 300;

  const tm2Name = document.getElementById('agt-in-tm2')?.value.trim();
  const tm2Maske = document.getElementById('agt-in-tm2-maske')?.value.trim() || '';
  const tm2Pa = document.getElementById('agt-in-tm2-pa')?.value.trim() || '';
  const tm2Bar = parseInt(document.getElementById('agt-in-tm2-bar')?.value, 10) || 300;

  const chkTotmann = document.getElementById('agt-chk-totmann')?.checked;
  const chkDruck   = document.getElementById('agt-chk-druck')?.checked;
  const chkMaske   = document.getElementById('agt-chk-maske')?.checked;

  if (!name || !tfName || !tm1Name) {
    alert('Bitte Trupp-Bezeichnung, Truppführer und Truppmann 1 angeben.');
    return;
  }

  const cfg = AGT_GERAETE_TYPEN[geraetTyp] || AGT_GERAETE_TYPEN.pa_300;
  const minBar = Math.min(tfBar, tm1Bar, tm2Name ? tm2Bar : 999);
  if (minBar < cfg.minStartBar) {
    if (!confirm(`Warnung: Niedrigster Anfangsdruck beträgt ${minBar} bar (unter 90 % Sollwert von ${cfg.minStartBar} bar). Trotzdem starten?`)) {
      return;
    }
  }

  if (!chkTotmann || !chkDruck || !chkMaske) {
    if (!confirm('Hinweis: Nicht alle Punkte der Start-Checkliste (Totmannwarner / Druck / Maske) wurden abgehakt. Trupp trotzdem einbuchen?')) {
      return;
    }
  }

  const isStandby = rolle === 'sicherheit';
  const nowTs = Date.now();
  const nowStr = new Date(nowTs).toTimeString().slice(0, 5);
  const truppId = 'trupp_' + nowTs;

  const newTrupp = {
    id: truppId,
    datum: new Date().toLocaleDateString('de-DE'),
    name,
    rolle,
    geraetTyp,
    geraetLabel: cfg.label,
    ort: ort || 'Einsatzstelle',
    auftrag: auftrag || '-',
    tfName, tfMaske, tfPa, tfDruck: tfBar,
    tm1Name, tm1Maske, tm1Pa, tm1Druck: tm1Bar,
    tm2Name, tm2Maske, tm2Pa, tm2Druck: tm2Name ? tm2Bar : null,
    aktuellDruck: minBar,
    status: isStandby ? 'standby' : 'active',
    phase: isStandby ? 'bereitstellung' : 'vorgehen',
    startTimestamp: isStandby ? null : nowTs,
    startZeitStr: isStandby ? 'Bereitstellung' : nowStr,
    rueckzugSpaetestensZeit: isStandby ? '' : addMinutesToTimeStr(nowTs, cfg.drittel2Min),
    totmannGeprueft: !!chkTotmann,
    check1Drittel: false,
    check2Drittel: false,
    notfall: false,
    // Strukturierte ASÜ-Meilensteine für das THW-Formular
    asuMilestones: {
      anfang:      { tf: tfBar, tm1: tm1Bar, tm2: tm2Name ? tm2Bar : '', zeit: isStandby ? '' : nowStr },
      einsatzziel: { tf: '', tm1: '', tm2: '', zeit: '' },
      rueckzugPlan:{ tf: cfg.rueckzugBar, tm1: cfg.rueckzugBar, tm2: tm2Name ? cfg.rueckzugBar : '', zeit: isStandby ? '' : addMinutesToTimeStr(nowTs, cfg.drittel2Min) },
      kontrolle1:  { tf: '', tm1: '', tm2: '', zeit: '' },
      kontrolle2:  { tf: '', tm1: '', tm2: '', zeit: '' },
      einsatzende: { tf: '', tm1: '', tm2: '', zeit: '' }
    },
    events: [
      {
        zeit: nowStr,
        text: isStandby
          ? `Sicherheitstrupp in Bereitstellung (Startdruck: ${minBar} bar, Totmannwarner: ${chkTotmann ? 'OK' : 'offen'})`
          : `Vorgehen gestartet (Startdruck: ${minBar} bar, Totmannwarner: ${chkTotmann ? 'OK' : 'offen'})`
      }
    ]
  };

  agtTrupps.push(newTrupp);

  const anzahlHelfer = tm2Name ? 3 : 2;
  [tfName, tm1Name, tm2Name].filter(Boolean).forEach(rawName => {
    const cleanName = rawName.replace(/\s*\([^)]*\)$/, '').trim();
    const poolPerson = agtPersonalPool.find(p => p.name.toLowerCase() === cleanName.toLowerCase());
    if (poolPerson) {
      poolPerson.status = 'im_einsatz';
      poolPerson.aktuellerTrupp = name;
    }
  });

  if (agtMaterial.flaschenVoll >= anzahlHelfer) {
    agtMaterial.flaschenVoll -= anzahlHelfer;
  }

  saveAgtTrupps();
  saveAgtPool();
  saveAgtMaterial();
  renderAgtApp();
};

function updateLiveTruppTimers() {
  const area = document.getElementById('agt-trupp-cards-area');
  if (!area) return;

  if (agtTrupps.length === 0) {
    area.innerHTML = `
      <div class="agt-panel" style="grid-column: 1/-1; text-align: center; padding: 42px; color: var(--text-muted, #8fa0bc);">
        Aktuell keine Atemschutztrupps in der Überwachung. Links einen Trupp anlegen und starten.
      </div>
    `;
    return;
  }

  area.innerHTML = agtTrupps.map(t => {
    const m = getTruppMetrics(t);
    let cardClass = 'agt-trupp-card state-' + m.ampel;
    if (t.notfall) cardClass = 'agt-trupp-card state-crit';

    let barColor = '#10b981';
    if (m.ampel === 'standby') barColor = '#3b82f6';
    else if (m.ampel === 'warn') barColor = '#f59e0b';
    else if (m.ampel === 'crit' || t.notfall) barColor = '#ef4444';

    let pillClass = 'pill-angriff';
    let pillText = 'Angriffstrupp';
    if (t.geraetTyp === 'csa') { pillClass = 'pill-csa'; pillText = 'CSA-Trupp'; }
    else if (t.status === 'standby' || t.rolle === 'sicherheit') { pillClass = 'pill-sicherheit'; pillText = 'Sicherheitstrupp'; }

    return `
      <div class="${cardClass}">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
          <div>
            <div style="font-weight: 800; font-size: 15px; color: var(--text-main, #f8fafc);">${escapeHtmlAgt(t.name)}</div>
            <div style="font-size: 11.5px; color: var(--text-muted, #8fa0bc); margin-top: 2px;">
              Ort: <strong>${escapeHtmlAgt(t.ort)}</strong> | Spät. Rückzug: <strong>${t.rueckzugSpaetestensZeit || '-'} Uhr</strong>
            </div>
          </div>
          <span class="agt-pill ${pillClass}">${pillText}</span>
        </div>

        <div style="background: var(--bg-main, #0b111e); border-left: 3px solid ${barColor}; padding: 6px 9px; border-radius: 4px; font-size: 11.5px; font-weight: 700; color: ${barColor};">
          ${t.notfall ? 'MAYDAY / ATEMSCHUTZNOTFALL AUSGELÖST!' : m.hinweis}
        </div>

        <div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; font-variant-numeric: tabular-nums;">
            <span>Einsatzzeit: <strong>${formatMinSec(m.elapsedSec)}</strong> (Start: ${t.startZeitStr})</span>
            <span style="color: ${barColor}; font-weight: 800;">Restzeit: ${formatMinSec(m.restSec)}</span>
          </div>
          <div class="agt-progress-bg">
            <div class="agt-progress-fill" style="width: ${m.progressPct}%; background: ${barColor};"></div>
          </div>
        </div>

        <div style="background: var(--bg-main, #0b111e); padding: 8px 10px; border-radius: 6px; font-size: 12px; display: flex; flex-direction: column; gap: 3px;">
          <div style="display: flex; justify-content: space-between;">
            <span><strong>TF:</strong> ${escapeHtmlAgt(t.tfName)} ${t.tfPa ? `(PA ${escapeHtmlAgt(t.tfPa)})` : ''}</span>
            <span>Start: ${t.tfDruck} bar</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span><strong>TM 1:</strong> ${escapeHtmlAgt(t.tm1Name)} ${t.tm1Pa ? `(PA ${escapeHtmlAgt(t.tm1Pa)})` : ''}</span>
            <span>Start: ${t.tm1Druck} bar</span>
          </div>
          ${t.tm2Name ? `
            <div style="display: flex; justify-content: space-between;">
              <span><strong>TM 2:</strong> ${escapeHtmlAgt(t.tm2Name)} ${t.tm2Pa ? `(PA ${escapeHtmlAgt(t.tm2Pa)})` : ''}</span>
              <span>Start: ${t.tm2Druck} bar</span>
            </div>
          ` : ''}
          <div style="border-top: 1px solid var(--border-color, #20304c); margin-top: 4px; padding-top: 4px; display: flex; justify-content: space-between; font-weight: 700;">
            <span>Niedrigster gemeldeter Druck:</span>
            <span style="color: ${barColor};">${m.aktuellMinBar} bar</span>
          </div>
        </div>

        ${t.status === 'standby'
          ? `<div style="display: flex; gap: 6px;">
              <button class="agt-btn agt-btn-success" style="flex: 1;" onclick="activateStandbyTrupp('${t.id}')">Sicherheitstrupp jetzt einsetzen (Timer starten)</button>
              <button class="agt-btn agt-btn-ghost" onclick="finishAgtTrupp('${t.id}')">Auflösen</button>
            </div>`
          : `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px;">
              <button class="agt-btn agt-btn-sm ${t.check1Drittel ? 'agt-btn-ghost' : 'agt-btn-warn'}" onclick="openDruckMeldungModal('${t.id}', '1. Kontrolle (10 Min.)')">
                ${t.check1Drittel ? '1. Kontrolle OK' : '1. Kontrolle (10 Min.)'}
              </button>
              <button class="agt-btn agt-btn-sm agt-btn-primary" onclick="openDruckMeldungModal('${t.id}', 'Einsatzziel erreicht')">
                Einsatzziel / Druck
              </button>
              <button class="agt-btn agt-btn-sm ${t.check2Drittel ? 'agt-btn-ghost' : 'agt-btn-warn'}" onclick="openDruckMeldungModal('${t.id}', '2. Kontrolle (20 Min.) / Rückzug')">
                ${t.check2Drittel ? '2. Kontrolle OK' : '2. Kontrolle (20 Min.)'}
              </button>
              <button class="agt-btn agt-btn-sm agt-btn-success" onclick="finishAgtTrupp('${t.id}')">
                Einsatzende / Trupp raus
              </button>
            </div>
            <div style="display: flex; gap: 5px; margin-top: 2px;">
              <button class="agt-btn agt-btn-sm agt-btn-ghost" style="flex: 1;" onclick="openTruppLogModal('${t.id}')">Einsatzverlauf (${t.events.length})</button>
              <button class="agt-btn agt-btn-sm agt-btn-danger" onclick="triggerAgtMayday('${t.id}')">MAYDAY / Notfall</button>
            </div>`
        }
      </div>
    `;
  }).join('');
}

window.activateStandbyTrupp = function(truppId) {
  const t = agtTrupps.find(x => x.id === truppId);
  if (!t) return;
  const nowTs = Date.now();
  const nowStr = new Date(nowTs).toTimeString().slice(0, 5);
  const cfg = AGT_GERAETE_TYPEN[t.geraetTyp] || AGT_GERAETE_TYPEN.pa_300;

  t.status = 'active';
  t.phase = 'vorgehen';
  t.startTimestamp = nowTs;
  t.startZeitStr = nowStr;
  t.rueckzugSpaetestensZeit = addMinutesToTimeStr(nowTs, cfg.drittel2Min);

  if (t.asuMilestones) {
    t.asuMilestones.anfang.zeit = nowStr;
    t.asuMilestones.rueckzugPlan.zeit = t.rueckzugSpaetestensZeit;
  }

  t.events.push({ zeit: nowStr, text: 'Sicherheitstrupp in den Einsatz vorgegangen (Timer gestartet).' });
  saveAgtTrupps();
  renderAgtApp();
};

window.openDruckMeldungModal = function(truppId, meilensteinLabel) {
  const t = agtTrupps.find(x => x.id === truppId);
  if (!t) return;

  const backdrop = document.getElementById('agt-modal-backdrop');
  const content = document.getElementById('agt-modal-content');
  if (!backdrop || !content) return;

  const m = getTruppMetrics(t);

  content.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color, #20304c); padding-bottom: 10px; margin-bottom: 12px;">
      <h3 style="margin: 0; font-size: 15px; color: #60a5fa;">${escapeHtmlAgt(meilensteinLabel)} – ${escapeHtmlAgt(t.name)}</h3>
      <button type="button" class="agt-btn agt-btn-sm agt-btn-ghost" onclick="closeAgtModal()">Schließen</button>
    </div>

    <div style="display: flex; flex-direction: column; gap: 10px;">
      <div style="display: grid; grid-template-columns: ${t.tm2Name ? '1fr 1fr 1fr' : '1fr 1fr'}; gap: 8px;">
        <div>
          <label class="agt-lbl">Druck TF (bar) *</label>
          <input type="number" id="agt-mod-druck-tf" class="agt-inp" value="${m.aktuellMinBar}" min="0" max="330">
        </div>
        <div>
          <label class="agt-lbl">Druck TM 1 (bar) *</label>
          <input type="number" id="agt-mod-druck-tm1" class="agt-inp" value="${m.aktuellMinBar}" min="0" max="330">
        </div>
        ${t.tm2Name ? `
          <div>
            <label class="agt-lbl">Druck TM 2 (bar)</label>
            <input type="number" id="agt-mod-druck-tm2" class="agt-inp" value="${m.aktuellMinBar}" min="0" max="330">
          </div>
        ` : ''}
      </div>
      <div>
        <label class="agt-lbl">Einsatzweg / Standort / Meldung des Trupps</label>
        <input type="text" id="agt-mod-notiz" class="agt-inp" placeholder="z. B. 1. OG erreicht, keine Sicht, Rückweg angetreten">
      </div>
      <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px;">
        <button type="button" class="agt-btn agt-btn-ghost" onclick="closeAgtModal()">Abbrechen</button>
        <button type="button" class="agt-btn agt-btn-success" onclick="saveDruckMeldung('${t.id}', '${escapeHtmlAgt(meilensteinLabel)}')">Meldung speichern</button>
      </div>
    </div>
  `;

  backdrop.style.display = 'flex';
};

window.saveDruckMeldung = function(truppId, meilensteinLabel) {
  const t = agtTrupps.find(x => x.id === truppId);
  if (!t) return;

  const dTf = parseInt(document.getElementById('agt-mod-druck-tf')?.value, 10);
  const dTm1 = parseInt(document.getElementById('agt-mod-druck-tm1')?.value, 10);
  const dTm2 = t.tm2Name ? parseInt(document.getElementById('agt-mod-druck-tm2')?.value, 10) : null;
  const notiz = document.getElementById('agt-mod-notiz')?.value.trim();
  const nowStr = new Date().toTimeString().slice(0, 5);

  const validVals = [dTf, dTm1, dTm2].filter(v => typeof v === 'number' && !isNaN(v));
  if (validVals.length > 0) {
    t.aktuellDruck = Math.min(...validVals);
  }

  if (!t.asuMilestones) {
    t.asuMilestones = {
      anfang: { tf: t.tfDruck, tm1: t.tm1Druck, tm2: t.tm2Druck || '', zeit: t.startZeitStr },
      einsatzziel: { tf: '', tm1: '', tm2: '', zeit: '' },
      rueckzugPlan: { tf: '', tm1: '', tm2: '', zeit: t.rueckzugSpaetestensZeit || '' },
      kontrolle1: { tf: '', tm1: '', tm2: '', zeit: '' },
      kontrolle2: { tf: '', tm1: '', tm2: '', zeit: '' },
      einsatzende: { tf: '', tm1: '', tm2: '', zeit: '' }
    };
  }

  const entryData = {
    tf: !isNaN(dTf) ? dTf : '',
    tm1: !isNaN(dTm1) ? dTm1 : '',
    tm2: (dTm2 !== null && !isNaN(dTm2)) ? dTm2 : '',
    zeit: nowStr
  };

  if (meilensteinLabel.includes('1. Kontrolle')) {
    t.check1Drittel = true;
    t.asuMilestones.kontrolle1 = entryData;
  } else if (meilensteinLabel.includes('Einsatzziel')) {
    t.asuMilestones.einsatzziel = entryData;
  } else if (meilensteinLabel.includes('2. Kontrolle')) {
    t.check2Drittel = true;
    t.phase = 'rueckzug';
    t.asuMilestones.kontrolle2 = entryData;
  }

  t.events.push({
    zeit: nowStr,
    text: `${meilensteinLabel}: TF ${entryData.tf} bar / TM1 ${entryData.tm1} bar${notiz ? ' – ' + notiz : ''}`
  });

  saveAgtTrupps();
  closeAgtModal();
  renderAgtApp();
};

window.openTruppLogModal = function(truppId) {
  const t = agtTrupps.find(x => x.id === truppId);
  if (!t) return;

  const backdrop = document.getElementById('agt-modal-backdrop');
  const content = document.getElementById('agt-modal-content');
  if (!backdrop || !content) return;

  content.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color, #20304c); padding-bottom: 10px; margin-bottom: 12px;">
      <h3 style="margin: 0; font-size: 15px; color: #60a5fa;">Einsatzverlauf – ${escapeHtmlAgt(t.name)}</h3>
      <button type="button" class="agt-btn agt-btn-sm agt-btn-ghost" onclick="closeAgtModal()">Schließen</button>
    </div>
    <div style="display: flex; flex-direction: column; gap: 6px; max-height: 320px; overflow-y: auto;">
      ${t.events.map(ev => `
        <div style="background: var(--bg-main, #0b111e); padding: 7px 10px; border-radius: 5px; font-size: 12px; border-left: 3px solid #3b82f6;">
          <strong>${ev.zeit} Uhr:</strong> ${escapeHtmlAgt(ev.text)}
        </div>
      `).join('')}
    </div>
  `;

  backdrop.style.display = 'flex';
};

window.triggerAgtMayday = function(truppId) {
  const t = agtTrupps.find(x => x.id === truppId);
  if (!t) return;

  if (!confirm(`ACHTUNG: Atemschutznotfall (MAYDAY) für "${t.name}" auslösen?`)) return;

  const nowStr = new Date().toTimeString().slice(0, 5);
  t.notfall = true;
  t.events.push({ zeit: nowStr, text: 'MAYDAY / ATEMSCHUTZNOTFALL AUSGELÖST!' });
  playAgtBeep(1050, 500);

  saveAgtTrupps();
  renderAgtApp();
};

window.finishAgtTrupp = function(truppId) {
  const t = agtTrupps.find(x => x.id === truppId);
  if (!t) return;

  const m = getTruppMetrics(t);
  const nowStr = new Date().toTimeString().slice(0, 5);
  const dauerMin = Math.max(1, Math.round(m.elapsedSec / 60));

  if (t.asuMilestones) {
    t.asuMilestones.einsatzende = {
      tf: m.aktuellMinBar,
      tm1: m.aktuellMinBar,
      tm2: t.tm2Name ? m.aktuellMinBar : '',
      zeit: nowStr
    };
  }

  t.events.push({
    zeit: nowStr,
    text: `Einsatzende / Trupp aus Gefahrenbereich zurück (Dauer: ${dauerMin} Min., Enddruck: ${m.aktuellMinBar} bar).`
  });

  agtHistory.unshift({
    ...t,
    endZeit: nowStr,
    dauerMin: t.status === 'standby' ? 0 : dauerMin,
    startBar: m.startBar,
    endBar: m.aktuellMinBar
  });

  const anzahlHelfer = t.tm2Name ? 3 : 2;
  [t.tfName, t.tm1Name, t.tm2Name].filter(Boolean).forEach(rawName => {
    const cleanName = rawName.replace(/\s*\([^)]*\)$/, '').trim();
    const poolPerson = agtPersonalPool.find(p => p.name.toLowerCase() === cleanName.toLowerCase());
    if (poolPerson) {
      poolPerson.status = t.status === 'standby' ? 'bereit' : 'regeneration';
      poolPerson.aktuellerTrupp = '';
      poolPerson.regenerationBis = t.status === 'standby' ? null : (Date.now() + 30 * 60 * 1000);
    }
  });

  if (t.status === 'active') {
    agtMaterial.flaschenLeer += anzahlHelfer;
  } else {
    agtMaterial.flaschenVoll += anzahlHelfer;
  }

  agtTrupps = agtTrupps.filter(x => x.id !== truppId);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(AGT_TRUPPS_KEY, truppId);

  saveAgtTrupps();
  saveAgtHistory();
  saveAgtPool();
  saveAgtMaterial();
  renderAgtApp();
};

window.closeAgtModal = function() {
  const backdrop = document.getElementById('agt-modal-backdrop');
  if (backdrop) backdrop.style.display = 'none';
};

window.closeAgtModalOnBackdrop = function(e) {
  if (e.target && e.target.id === 'agt-modal-backdrop') closeAgtModal();
};

// =========================================================================
// TAB 2: ATEMSCHUTZSAMMELSTELLE (PERSONALPOOL & FLASCHENLOGISTIK)
// =========================================================================

function renderSammelstelleTab() {
  const container = document.getElementById('agt-tab-content');
  if (!container) return;

  container.innerHTML = `
    <div class="agt-equal-split">
      <!-- LINKE SPALTE: AGT-PERSONALPOOL -->
      <div class="agt-panel">
        <div class="agt-panel-header">
          <h3 class="agt-panel-title">Personalpool Atemschutzgeräteträger (${agtPersonalPool.length})</h3>
          <button type="button" class="agt-btn agt-btn-sm agt-btn-primary" onclick="importAgtPersonnelFromBr()">
            AGT-Träger aus BR übernehmen
          </button>
        </div>

        <div style="display: grid; grid-template-columns: 1.5fr 1.2fr auto; gap: 6px; margin-bottom: 12px;">
          <input type="text" id="agt-pool-name" class="agt-inp" placeholder="Name, Vorname">
          <input type="text" id="agt-pool-ov" class="agt-inp" placeholder="OV / Einheit">
          <button type="button" class="agt-btn agt-btn-success" onclick="addAgtPoolPerson()">Hinzufügen</button>
        </div>

        <div class="agt-table-wrap">
          <table class="agt-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>OV / Einheit</th>
                <th>Status / Regeneration</th>
                <th>Aktion</th>
              </tr>
            </thead>
            <tbody id="agt-pool-tbody"></tbody>
          </table>
        </div>
      </div>

      <!-- RECHTE SPALTE: GERÄTE-, MASKEN- & FLASCHENPOOL -->
      <div class="agt-panel">
        <div class="agt-panel-header">
          <h3 class="agt-panel-title">Geräte-, Masken- &amp; Flaschenbestand</h3>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px;">
          <div style="background: var(--bg-main, #0b111e); padding: 12px; border-radius: 6px; border-left: 4px solid #10b981;">
            <div style="font-size: 11px; color: var(--text-muted, #8fa0bc); font-weight: 700;">VOLLE ATEMLUFTFLASCHEN (300 BAR)</div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; gap: 6px; flex-wrap: wrap;">
              <strong style="font-size: 22px; color: #34d399;">${agtMaterial.flaschenVoll}</strong>
              <div style="display: flex; gap: 4px;">
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('flaschenVoll', -1)">-1</button>
                <button class="agt-btn agt-btn-sm agt-btn-success" onclick="adjustAgtMat('flaschenVoll', 1)">+1</button>
              </div>
            </div>
          </div>

          <div style="background: var(--bg-main, #0b111e); padding: 12px; border-radius: 6px; border-left: 4px solid #ef4444;">
            <div style="font-size: 11px; color: var(--text-muted, #8fa0bc); font-weight: 700;">LEERE FLASCHEN (ZUM FÜLLEN)</div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; gap: 6px; flex-wrap: wrap;">
              <strong style="font-size: 22px; color: #f87171;">${agtMaterial.flaschenLeer}</strong>
              <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('flaschenLeer', -1)">-1</button>
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('flaschenLeer', 1)">+1</button>
                <button class="agt-btn agt-btn-sm agt-btn-primary" onclick="refillAllEmptyBottles()">Alle gefüllt</button>
              </div>
            </div>
          </div>

          <div style="background: var(--bg-main, #0b111e); padding: 12px; border-radius: 6px; border-left: 4px solid #3b82f6;">
            <div style="font-size: 11px; color: var(--text-muted, #8fa0bc); font-weight: 700;">PRESSLUFTATMER (TRAGEGESTELLE)</div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px;">
              <strong style="font-size: 22px;">${agtMaterial.paGeraete}</strong>
              <div style="display: flex; gap: 4px;">
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('paGeraete', -1)">-1</button>
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('paGeraete', 1)">+1</button>
              </div>
            </div>
          </div>

          <div style="background: var(--bg-main, #0b111e); padding: 12px; border-radius: 6px; border-left: 4px solid #f59e0b;">
            <div style="font-size: 11px; color: var(--text-muted, #8fa0bc); font-weight: 700;">VOLLMASKEN / ABEK-FILTER</div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; gap: 6px; flex-wrap: wrap;">
              <strong style="font-size: 20px;">${agtMaterial.vollmasken} M / ${agtMaterial.filterAbek} F</strong>
              <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('vollmasken', -1)">-Maske</button>
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('vollmasken', 1)">+Maske</button>
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('filterAbek', -1)">-Filter</button>
                <button class="agt-btn agt-btn-sm agt-btn-ghost" onclick="adjustAgtMat('filterAbek', 1)">+Filter</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  updateLiveRegenerationTimers();
}

window.addAgtPoolPerson = function() {
  const name = document.getElementById('agt-pool-name')?.value.trim();
  const ov = document.getElementById('agt-pool-ov')?.value.trim() || 'THW';
  if (!name) return;

  agtPersonalPool.push({
    id: 'agt_p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    name,
    ov,
    status: 'bereit',
    aktuellerTrupp: '',
    regenerationBis: null
  });

  saveAgtPool();
  renderSammelstelleTab();
  updateAgtKpisAndAlarm();
};

window.importAgtPersonnelFromBr = function() {
  const brUnits = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');
  let added = 0;

  brUnits.forEach(u => {
    (u.helfer || []).forEach(h => {
      const isAgt = (h.funktion || '').toUpperCase() === 'AGT' || (h.zusatz || '').toUpperCase().includes('AGT');
      if (!isAgt) return;
      if (agtPersonalPool.some(p => p.name.toLowerCase() === h.name.toLowerCase())) return;

      agtPersonalPool.push({
        id: 'agt_p_' + Date.now() + '_' + added,
        name: h.name,
        ov: u.ov,
        status: 'bereit',
        aktuellerTrupp: '',
        regenerationBis: null
      });
      added++;
    });
  });

  saveAgtPool();
  renderSammelstelleTab();
  updateAgtKpisAndAlarm();
  alert(`${added} Atemschutzgeräteträger aus dem Bereitstellungsraum übernommen.`);
};

function updateLiveRegenerationTimers() {
  const tbody = document.getElementById('agt-pool-tbody');
  if (!tbody) return;

  if (agtPersonalPool.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 20px; color: #64748b;">Noch keine AGT-Träger an der Sammelstelle erfasst.</td></tr>`;
    return;
  }

  tbody.innerHTML = agtPersonalPool.map((p, idx) => {
    let statusHtml = `<span style="color: #34d399; font-weight: 700;">Einsatzbereit</span>`;
    if (p.status === 'im_einsatz') {
      statusHtml = `<span style="color: #fbbf24; font-weight: 700;">Im Einsatz (${escapeHtmlAgt(p.aktuellerTrupp)})</span>`;
    } else if (p.status === 'regeneration') {
      const restSec = p.regenerationBis ? Math.floor((p.regenerationBis - Date.now()) / 1000) : 0;
      if (restSec > 0) {
        statusHtml = `<span style="color: #60a5fa; font-weight: 700;">Regeneration (${formatMinSec(restSec)})</span>`;
      } else {
        p.status = 'bereit';
        p.regenerationBis = null;
        saveAgtPool();
      }
    }

    return `
      <tr>
        <td style="font-weight: 700;">${escapeHtmlAgt(p.name)}</td>
        <td>${escapeHtmlAgt(p.ov)}</td>
        <td>${statusHtml}</td>
        <td>
          <div style="display: flex; gap: 4px;">
            ${p.status === 'regeneration'
              ? `<button class="agt-btn agt-btn-sm agt-btn-success" onclick="setAgtPersonReady(${idx})">Freigeben</button>`
              : ''
            }
            <button class="agt-btn agt-btn-sm agt-btn-danger" onclick="removeAgtPoolPerson(${idx})">X</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.setAgtPersonReady = function(idx) {
  if (!agtPersonalPool[idx]) return;
  agtPersonalPool[idx].status = 'bereit';
  agtPersonalPool[idx].regenerationBis = null;
  saveAgtPool();
  renderSammelstelleTab();
  updateAgtKpisAndAlarm();
};

window.removeAgtPoolPerson = function(idx) {
  const removed = agtPersonalPool[idx];
  if (removed && removed.id && typeof window.markIdAsDeletedForSync === 'function') {
    window.markIdAsDeletedForSync(AGT_POOL_KEY, removed.id);
  }
  agtPersonalPool.splice(idx, 1);
  saveAgtPool();
  renderSammelstelleTab();
  updateAgtKpisAndAlarm();
};

window.adjustAgtMat = function(key, delta) {
  agtMaterial[key] = Math.max(0, (agtMaterial[key] || 0) + delta);
  saveAgtMaterial();
  renderSammelstelleTab();
  updateAgtKpisAndAlarm();
};

window.refillAllEmptyBottles = function() {
  agtMaterial.flaschenVoll += agtMaterial.flaschenLeer;
  agtMaterial.flaschenLeer = 0;
  saveAgtMaterial();
  renderSammelstelleTab();
  updateAgtKpisAndAlarm();
};

// =========================================================================
// TAB 3: GENERIERTES THW-ASÜ-FORMULAR (FB FÜ 2 STIL) & NACHWEIS
// =========================================================================

window.updateAgtFormMeta = function() {
  agtMeta.einsatzName   = document.getElementById('asu-meta-einsatz')?.value.trim() || '';
  agtMeta.ort           = document.getElementById('asu-meta-ort')?.value.trim() || '';
  agtMeta.einsatzleiter = document.getElementById('asu-meta-el')?.value.trim() || '';
  agtMeta.einsatzNummer = document.getElementById('asu-meta-nr')?.value.trim() || '';
  agtMeta.modus         = document.getElementById('asu-meta-modus')?.value || 'Einsatz';
  agtMeta.asueName      = document.getElementById('asu-meta-asue')?.value.trim() || '';
  agtMeta.asueFunktion  = document.getElementById('asu-meta-asue-funk')?.value.trim() || '';
  agtMeta.nachweisName  = document.getElementById('asu-meta-nachweis')?.value.trim() || '';
  saveAgtMeta();
};

function renderProtokollTab() {
  const container = document.getElementById('agt-tab-content');
  if (!container) return;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 14px;">
      <!-- KOPFDATEN FÜR DAS ASÜ-FORMULAR -->
      <div class="agt-panel" style="border-top: 4px solid #003399;">
        <div class="agt-panel-header">
          <h3 class="agt-panel-title">Kopfdaten für THW-Atemschutzüberwachungs-Nachweis (ASÜ)</h3>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="agt-btn agt-btn-primary" onclick="printThwAsuSheet(false)">ASÜ-Formular als PDF / Drucken (A4 Querformat)</button>
            <button type="button" class="agt-btn agt-btn-danger" onclick="clearAgtHistory()">Verlauf löschen</button>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="agt-lbl">Einsatzstichwort / -nummer</label>
            <input type="text" id="asu-meta-einsatz" class="agt-inp" value="${escapeHtmlAgt(agtMeta.einsatzName)}" onchange="updateAgtFormMeta()">
          </div>
          <div>
            <label class="agt-lbl">Ort / Abschnitt</label>
            <input type="text" id="asu-meta-ort" class="agt-inp" value="${escapeHtmlAgt(agtMeta.ort)}" onchange="updateAgtFormMeta()">
          </div>
          <div>
            <label class="agt-lbl">Einsatzleiter</label>
            <input type="text" id="asu-meta-el" class="agt-inp" value="${escapeHtmlAgt(agtMeta.einsatzleiter)}" onchange="updateAgtFormMeta()">
          </div>
          <div>
            <label class="agt-lbl">Art</label>
            <select id="asu-meta-modus" class="agt-inp" onchange="updateAgtFormMeta()">
              <option value="Einsatz" ${agtMeta.modus === 'Einsatz' ? 'selected' : ''}>Einsatz</option>
              <option value="Übung" ${agtMeta.modus === 'Übung' ? 'selected' : ''}>Übung</option>
            </select>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px;">
          <div>
            <label class="agt-lbl">ASÜ durchgeführt von (Name)</label>
            <input type="text" id="asu-meta-asue" class="agt-inp" value="${escapeHtmlAgt(agtMeta.asueName)}" placeholder="Name Atemschutzüberwacher" onchange="updateAgtFormMeta()">
          </div>
          <div>
            <label class="agt-lbl">Funktion ASÜ</label>
            <input type="text" id="asu-meta-asue-funk" class="agt-inp" value="${escapeHtmlAgt(agtMeta.asueFunktion)}" placeholder="z. B. GrFü / ASÜ" onchange="updateAgtFormMeta()">
          </div>
          <div>
            <label class="agt-lbl">Dokumentation Atemschutznachweis (Name)</label>
            <input type="text" id="asu-meta-nachweis" class="agt-inp" value="${escapeHtmlAgt(agtMeta.nachweisName)}" placeholder="Name Dokumentationsführer" onchange="updateAgtFormMeta()">
          </div>
        </div>
      </div>

      <!-- TABELLENÜBERSICHT ABGESCHLOSSENER TRUPPS -->
      <div class="agt-panel">
        <div class="agt-panel-header">
          <h3 class="agt-panel-title">Abgeschlossene Atemschutztrupps (${agtHistory.length})</h3>
        </div>
        <div class="agt-table-wrap">
          <table class="agt-table">
            <thead>
              <tr>
                <th>Datum</th>
                <th>Trupp</th>
                <th>Truppmitglieder (AA / PA)</th>
                <th>Einsatzort / Auftrag</th>
                <th>Zeitraum (Dauer)</th>
                <th>Druck (Start / Ende)</th>
              </tr>
            </thead>
            <tbody>
              ${agtHistory.length === 0
                ? `<tr><td colspan="6" style="text-align: center; padding: 24px; color: #64748b;">Noch keine abgeschlossenen Trupps protokolliert.</td></tr>`
                : agtHistory.map(h => `
                    <tr>
                      <td>${h.datum}</td>
                      <td style="font-weight: 700; color: #60a5fa;">${escapeHtmlAgt(h.name)}</td>
                      <td>
                        TF: ${escapeHtmlAgt(h.tfName)} ${h.tfPa ? `[PA ${escapeHtmlAgt(h.tfPa)}]` : ''}<br>
                        TM1: ${escapeHtmlAgt(h.tm1Name)} ${h.tm1Pa ? `[PA ${escapeHtmlAgt(h.tm1Pa)}]` : ''}
                        ${h.tm2Name ? `<br>TM2: ${escapeHtmlAgt(h.tm2Name)} ${h.tm2Pa ? `[PA ${escapeHtmlAgt(h.tm2Pa)}]` : ''}` : ''}
                      </td>
                      <td><strong>${escapeHtmlAgt(h.ort)}</strong><br><span style="font-size: 11px; color: #94a3b8;">${escapeHtmlAgt(h.auftrag)}</span></td>
                      <td>${h.startZeitStr} – ${h.endZeit} Uhr (<strong>${h.dauerMin} Min.</strong>)</td>
                      <td>${h.startBar} bar / ${h.endBar} bar</td>
                    </tr>
                  `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

/**
 * Generiert das offizielle THW-ASÜ-Formular (3-Trupp-Spalten-Tafel im Fb-Fü-2-Design)
 * Passend zu allen 3er-Gruppen (aktive + abgeschlossene Trupps)
 */
window.printThwAsuSheet = function(includeActiveFirst = false) {
  const sheet = document.getElementById('agt-print-sheet');
  if (!sheet) return;

  const combined = includeActiveFirst
    ? [...agtTrupps, ...agtHistory]
    : [...agtHistory, ...agtTrupps];

  if (combined.length === 0) {
    alert('Keine Truppdaten für das ASÜ-Formular vorhanden.');
    return;
  }

  // In 3er-Blöcke aufteilen (je 3 Trupps pro A4-Querformat-Blatt)
  const pages = [];
  for (let i = 0; i < combined.length; i += 3) {
    pages.push([
      combined[i] || null,
      combined[i + 1] || null,
      combined[i + 2] || null
    ]);
  }

  const colColors = ['#fde8e8', '#fef9c3', '#e0f2fe'];

  const pagesHtml = pages.map((trio, pageIdx) => {
    const truppNumOffset = pageIdx * 3;

    const renderPersonCell = (trupp, nameKey, maskeKey, paKey, roleLabel, bg) => {
      if (!trupp) {
        return `<td colspan="4" style="border:1px solid #000; background:${bg}; padding:4px; height:36px;">
          <div style="font-size:10px; color:#555;">${roleLabel}</div>
        </td>`;
      }
      const pName = trupp[nameKey] || '';
      const pMaske = trupp[maskeKey] || '-';
      const pPa = trupp[paKey] || '-';
      return `
        <td colspan="3" style="border:1px solid #000; background:${bg}; padding:4px 6px; font-size:11px; vertical-align:middle;">
          <div style="font-size:9.5px; color:#475569; font-weight:bold;">${roleLabel}</div>
          <div style="font-weight:bold; font-size:12px;">${escapeHtmlAgt(pName)}</div>
        </td>
        <td style="border:1px solid #000; background:${bg}; padding:2px 4px; font-size:9.5px; vertical-align:middle;">
          <div style="border-bottom:1px dotted #666; padding-bottom:1px;">AA: <strong>${escapeHtmlAgt(pMaske)}</strong></div>
          <div style="padding-top:1px;">PA: <strong>${escapeHtmlAgt(pPa)}</strong></div>
        </td>
      `;
    };

    const renderMilestoneRow = (label, sublabel, key) => {
      const cells = trio.map((trupp, idx) => {
        const bg = colColors[idx];
        const ms = trupp && trupp.asuMilestones ? trupp.asuMilestones[key] : null;
        return `
          <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:11px;">${ms && ms.tf !== '' ? ms.tf : ''}</td>
          <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:11px;">${ms && ms.tm1 !== '' ? ms.tm1 : ''}</td>
          <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:11px;">${ms && ms.tm2 !== '' ? ms.tm2 : ''}</td>
          <td style="border:1px solid #000; background:${bg}; padding:4px; text-align:center; font-size:11px; font-weight:bold;">${ms && ms.zeit ? ms.zeit : ':'}</td>
        `;
      }).join('');

      return `
        <tr>
          <td style="border:1px solid #000; padding:4px 6px; text-align:center; background:#f8fafc;">
            <strong style="font-size:10.5px;">${label}</strong>
            ${sublabel ? `<div style="font-size:8.5px; color:#475569;">${sublabel}</div>` : ''}
          </td>
          ${cells}
        </tr>
      `;
    };

    return `
      <div style="page-break-after: ${pageIdx < pages.length - 1 ? 'always' : 'auto'}; font-family: Arial, Helvetica, sans-serif; color: #000;">
        <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; table-layout: fixed;">
          <!-- KOPF IM FB FÜ 2 DESIGN -->
          <tr>
            <th style="border: 1px solid #000; padding: 6px; width: 145px; text-align: left; font-size: 12px; background: #ffffff !important;">ASÜ</th>
            <th colspan="10" style="border: 1px solid #000; padding: 6px; background-color: #0000FF !important; color: #ffffff !important; text-align: center; font-size: 16px; letter-spacing: 0.5px;">
              Atemschutzüberwachung
            </th>
            <th colspan="2" style="border: 1px solid #000; padding: 3px 6px; text-align: center; background: #ffffff !important;">
              <div style="display: inline-flex; align-items: center; justify-content: center; gap: 5px;">
                <img src="${AGT_THW_LOGO_TEXT_B64}" alt="Technisches Hilfswerk" style="height: 20px; width: auto;">
                <img src="${AGT_THW_LOGO_GEAR_B64}" alt="THW" style="height: 24px; width: auto;">
              </div>
            </th>
          </tr>

          <!-- EINSATZ-METADATEN -->
          <tr style="background: #f2f2f2 !important; font-size: 11px;">
            <td colspan="3" style="border: 1px solid #000; padding: 5px 6px;"><strong>Datum/Uhrzeit:</strong> ${new Date().toLocaleString('de-DE')}</td>
            <td colspan="3" style="border: 1px solid #000; padding: 5px 6px;"><strong>Ort:</strong> ${escapeHtmlAgt(agtMeta.ort || '-')}</td>
            <td colspan="3" style="border: 1px solid #000; padding: 5px 6px;"><strong>Einsatzleiter:</strong> ${escapeHtmlAgt(agtMeta.einsatzleiter || '-')}</td>
            <td colspan="2" style="border: 1px solid #000; padding: 5px 6px;"><strong>Einsatz:</strong> ${escapeHtmlAgt(agtMeta.einsatzName || '-')}</td>
            <td colspan="2" style="border: 1px solid #000; padding: 5px 6px; text-align: center;">
              <strong>[${agtMeta.modus === 'Einsatz' ? 'X' : ' '}] Einsatz &nbsp; [${agtMeta.modus === 'Übung' ? 'X' : ' '}] Übung</strong>
            </td>
          </tr>

          <!-- TRUPP-ÜBERSCHRIFTEN (1. / 2. / 3. TRUPP) -->
          <tr>
            <th style="border: 1px solid #000; padding: 5px; background: #e2e8f0 !important; font-size: 11px;">Trupp-Nr.</th>
            <th colspan="4" style="border: 1px solid #000; padding: 5px; background: ${colColors[0]} !important; font-size: 12px;">${truppNumOffset + 1}. Trupp</th>
            <th colspan="4" style="border: 1px solid #000; padding: 5px; background: ${colColors[1]} !important; font-size: 12px;">${truppNumOffset + 2}. Trupp</th>
            <th colspan="4" style="border: 1px solid #000; padding: 5px; background: ${colColors[2]} !important; font-size: 12px;">${truppNumOffset + 3}. Trupp</th>
          </tr>

          <!-- FUNKRUFNAME / FUNKTION -->
          <tr>
            <td style="border: 1px solid #000; padding: 5px; font-weight: bold; font-size: 10.5px; text-align: center; background: #f8fafc;">Funkrufname / Funktion</td>
            ${trio.map((trupp, idx) => `
              <td colspan="4" style="border: 1px solid #000; padding: 5px 6px; background: ${colColors[idx]}; font-weight: bold; font-size: 11.5px;">
                ${trupp ? `${escapeHtmlAgt(trupp.name)} (${trupp.rolle === 'sicherheit' ? 'Sicherheitstrupp' : 'Angriffstrupp'})` : ''}
              </td>
            `).join('')}
          </tr>

          <!-- NAMEN / NUMMERN (TF, TM1, TM2) -->
          <tr>
            <td rowspan="3" style="border: 1px solid #000; padding: 5px; font-weight: bold; font-size: 10.5px; text-align: center; background: #f8fafc;">Namen / Nummern</td>
            ${trio.map((trupp, idx) => renderPersonCell(trupp, 'tfName', 'tfMaske', 'tfPa', 'Truppführer (TF)', colColors[idx])).join('')}
          </tr>
          <tr>
            ${trio.map((trupp, idx) => renderPersonCell(trupp, 'tm1Name', 'tm1Maske', 'tm1Pa', 'Truppmann (TM 1)', colColors[idx])).join('')}
          </tr>
          <tr>
            ${trio.map((trupp, idx) => renderPersonCell(trupp, 'tm2Name', 'tm2Maske', 'tm2Pa', 'Truppmann (TM 2)', colColors[idx])).join('')}
          </tr>

          <!-- SPALTENKÖPFE FÜR DRUCKWERTE -->
          <tr style="background: #f1f5f9 !important; font-size: 10.5px; font-weight: bold;">
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">Kontrollpunkte</td>
            ${[0, 1, 2].map(() => `
              <td style="border: 1px solid #000; padding: 3px; text-align: center;">TF</td>
              <td style="border: 1px solid #000; padding: 3px; text-align: center;">TM1</td>
              <td style="border: 1px solid #000; padding: 3px; text-align: center;">TM2</td>
              <td style="border: 1px solid #000; padding: 3px; text-align: center; width: 48px;">Uhrzeit</td>
            `).join('')}
          </tr>

          <!-- DRUCK- & ZEITZEILEN -->
          ${renderMilestoneRow('Anfangsdruck', 'bei Einsatzbeginn', 'anfang')}
          ${renderMilestoneRow('Einsatzziel', 'Druck', 'einsatzziel')}
          ${renderMilestoneRow('Rückzug spätestens', 'Richtwert / Druck', 'rueckzugPlan')}
          ${renderMilestoneRow('1. Kontrolle', 'nach 10 Minuten', 'kontrolle1')}
          ${renderMilestoneRow('2. Kontrolle', 'nach 20 Minuten', 'kontrolle2')}
          ${renderMilestoneRow('Einsatzende', 'Druck', 'einsatzende')}

          <!-- EINSATZZIEL -->
          <tr>
            <td style="border: 1px solid #000; padding: 5px; font-weight: bold; font-size: 10.5px; text-align: center; background: #f8fafc;">Einsatzziel</td>
            ${trio.map((trupp, idx) => `
              <td colspan="4" style="border: 1px solid #000; padding: 5px 6px; background: ${colColors[idx]}; font-size: 11px;">
                ${trupp ? `${escapeHtmlAgt(trupp.ort)} – ${escapeHtmlAgt(trupp.auftrag)}` : ''}
              </td>
            `).join('')}
          </tr>

          <!-- EINSATZWEG / EINSATZVERLAUF -->
          <tr>
            <td style="border: 1px solid #000; padding: 5px; font-weight: bold; font-size: 10.5px; text-align: center; background: #f8fafc; height: 62px;">Einsatzweg / Einsatzverlauf</td>
            ${trio.map((trupp, idx) => `
              <td colspan="4" style="border: 1px solid #000; padding: 4px 6px; background: ${colColors[idx]}; font-size: 9.5px; vertical-align: top;">
                ${trupp ? trupp.events.map(ev => `${ev.zeit}: ${escapeHtmlAgt(ev.text)}`).join('<br>') : ''}
              </td>
            `).join('')}
          </tr>

          <!-- BEMERKUNG / BESONDERHEIT -->
          <tr>
            <td style="border: 1px solid #000; padding: 5px; font-weight: bold; font-size: 10.5px; text-align: center; background: #f8fafc;">Bemerkung / Besonderheit</td>
            ${trio.map((trupp, idx) => `
              <td colspan="4" style="border: 1px solid #000; padding: 4px 6px; background: ${colColors[idx]}; font-size: 10px;">
                ${trupp ? `Gerät: ${escapeHtmlAgt(trupp.geraetLabel)} | Totmannwarner: ${trupp.totmannGeprueft ? 'Geprüft (OK)' : 'Offen'}` : ''}
              </td>
            `).join('')}
          </tr>

          <!-- FUSSZEILE -->
          <tr style="background: #f8fafc !important; font-size: 11px;">
            <td colspan="2" style="border: 1px solid #000; padding: 6px; font-weight: bold;">Atemschutzüberwachung durchgeführt von:</td>
            <td colspan="4" style="border: 1px solid #000; padding: 6px;">${escapeHtmlAgt(agtMeta.asueName || '')}</td>
            <td colspan="3" style="border: 1px solid #000; padding: 6px;"><strong>Funktion:</strong> ${escapeHtmlAgt(agtMeta.asueFunktion || '')}</td>
            <td colspan="2" style="border: 1px solid #000; padding: 6px; font-weight: bold;">Dokumentation Atemschutznachweis:</td>
            <td colspan="2" style="border: 1px solid #000; padding: 6px;">${escapeHtmlAgt(agtMeta.nachweisName || '')}</td>
          </tr>
        </table>
      </div>
    `;
  }).join('');

  sheet.innerHTML = pagesHtml;

  setTimeout(() => {
    window.print();
  }, 150);
};

window.clearAgtHistory = function() {
  if (!confirm('Protokoll der abgeschlossenen Atemschutzeinsätze wirklich löschen?')) return;
  if (typeof window.markIdAsDeletedForSync === 'function') {
    agtHistory.forEach(h => { if (h && h.id) window.markIdAsDeletedForSync(AGT_HISTORY_KEY, h.id); });
  }
  agtHistory = [];
  saveAgtHistory();
  renderProtokollTab();
};

function escapeHtmlAgt(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

document.addEventListener('DOMContentLoaded', initAgtModul);