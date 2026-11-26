function isTabletBrowserClient() {
  return !Boolean(window.electronAPI && typeof window.electronAPI.syncGetStatus === 'function') &&
         !Boolean(window.parent && window.parent.electronAPI && typeof window.parent.electronAPI.syncGetStatus === 'function');
}

/**
 * kontakt.js – Einsatz- & Stammkontaktverzeichnis, Kommunikationsskizze & Funkplan (Fb Fü 45)
 * Modul für THW FOKUS
 */

const KONTAKTE_STAMM_KEY   = 'thw_kontakte_stamm_v1';
const KONTAKTE_EINSATZ_KEY = 'thw_kontakte_einsatz_v1';
const FUNKPLAN_ROWS_KEY    = 'thw_funkplan_rows_v1';
const FUNKPLAN_META_KEY    = 'thw_funkplan_meta_v1';

// Originale THW-Grafiken für das Fb Fü 45 Druck- & PDF-Formular
const FBFUE45_LOGO_TEXT_B64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKgAAAAyCAIAAABH1AfGAAAAAXNSR0IArs4c6QAAAAlwSFlzAAAOxAAADsMB2mqY3AAABC1JREFUeF7tXNty6zAITPr//5x6qo6qAloWSXYcm8x5OTHisosAWZk+H4/XI/J5xcQjqn9kn0+5ZG+Lwuje5t4SoKbhK8xMLrgEAkn8JWiMB5HExzG7xIqto/417dLe2ibU+6aNvcqT3ZGR1z5Ux0gr1UPGnEtlSEkRxn4CkJkAeX96klPE6zkFB2zKt6DXmAUujCEho1O2GBKwuqMW8FkzZGozoeehEEnJQFGWYM8HS/2mtKfXfATk+d3mSoo6ZHroIm4WM9d0L8CQOWw6hLlr92tL2/qvF56QcZXidHNBJAUYN0hVjFgBwfwc4AljIlScBne8qM8mKNUPswAynYyxgjkzc5oBUeTumLdMPtUGpDHEfgLMza4nQggTbyo126cZdusu2ENiLYO7liFXMWJtnxbJpAGpChnNeuzQuE2a0M5vJsLE61mj7T3MvKNJxb2GhM/d+vz+69XzgUmF6aSisLl+CjcYfMqSNoFmia9eatVuACcXAB29V4QZDlZFXQE3O2nPShVeRvyqeE6lBxA5f2TYNVI8im7OJ/EO/qANkUPirgS7Da6XAc+Xyuo2HrdnM8UNzIO94Rn4QD7SQxO5EEekY+Gja10KOYNNkIkllPwjnmxdPT96zYbfGRvorg8hKy2LptumubLK5IZXovnQaqvMgJ+mNvCliGhBqe+NdctPNWRq7yF2wtFVTOkgatP5EeKZ8s7IRI8xezA6ozOU2VFA9KHXdZU3sUmOEF96FTCjH0Xl3SDfLiBiBAHi2PlAVpn4bQd6uONdScnPRWBwx39uwOl5QSCJv2kmJPFJ/E0RuGnYueOT+JsicNOwc8f/XlTz75WvkSnGJc1hgQGswWvt8vqofnq3Hcwt9ZLLj8Pgcg0xIVcl993xd9viIm/uS/zAy3B3z32QwDtLfYFp7D6bhDh07d3qBAtJ0wNi1Sh/3VIAZHqf8OeDiWdaGnOnXhGp8A0MH+ZaoBBcwLcMYbH68wVAfC+WLPVyZy7s/YwqLDPzFJecJB7hs+pGtWdjPjMGGkpZcjri689F3F+YDLOiF0Z/LqAv4815RTeR8k2vhRc39NOSH2Px9oI9HfHDKbzrwh4lM0bBVMsPd0w2mINOEo+4a8uPkCOnM2YCrdUCmDO9dPNDVM1WPomXkPbQdFvPzO4/YK2I63TE16LKFLED8JLHX/VHudr92mvqzBB3cCynI/7g+HsllGnqbqXFE19rWqS7/u88LCL5kngJqWi0A4UHJAToI/PUag3CXMt9Ej8F+ADHTDvgz7Su9z3u3/nKduDNaHsO7i0voYKnYwsZwlr3TB/AFgQUgojw4aI+1SHnjnf3zD8Bt6+3AkJYr3W1bbYZmVgMP9JJ/ABoK5dgXlexrvW8s9SvxC91BRHIHR8E7CriSfxVmAzGkcQHAbuKeBJ/FSaDcXwDPvdg7dwjqLEAAAAASUVORK5CYII=";
const FBFUE45_LOGO_GEAR_B64 = "data:image/png;base64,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";

let kActiveTab = 'kontakte';
let kFilterKat = 'ALLE';
let kSearchQuery = '';

let kontakteStamm = [];
let kontakteEinsatz = [];
let funkplanRows = [];
let funkplanMeta = {
  einsatz: '',
  blatt: '1',
  anlage: 'Einsatzbefehl',
  gueltigAb: new Date().toLocaleDateString('de-DE'),
  zeitVon: '08:00',
  zeitBis: '20:00',
  ausfertigungenGes: '2',
  ausfertigungNr: '1'
};

// =========================================================================
// INITIALISIERUNG & DATENHALTUNG
// =========================================================================

function initKontaktModul() {
  kontakteStamm   = JSON.parse(localStorage.getItem(KONTAKTE_STAMM_KEY) || '[]');
  kontakteEinsatz = JSON.parse(localStorage.getItem(KONTAKTE_EINSATZ_KEY) || '[]');
  funkplanRows    = JSON.parse(localStorage.getItem(FUNKPLAN_ROWS_KEY) || '[]');

  const savedMeta = JSON.parse(localStorage.getItem(FUNKPLAN_META_KEY) || 'null');
  if (savedMeta) funkplanMeta = Object.assign(funkplanMeta, savedMeta);

  // Einsatzstichwort übernehmen, falls noch leer
  if (!funkplanMeta.einsatz) {
    const eMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta') || 'null');
    if (eMeta && eMeta.stichwort && eMeta.stichwort !== 'Keine Lage erfasst') {
      funkplanMeta.einsatz = eMeta.stichwort;
    }
  }

  // Standard-Rufgruppen nur anlegen, wenn Funkplan noch nie initialisiert wurde (nicht nach absichtlichem Löschen!)
  const rawFunkRows = localStorage.getItem(FUNKPLAN_ROWS_KEY);
  if (rawFunkRows === null && funkplanRows.length === 0) {
    funkplanRows = [
      { id: 'fp_1', ebene: 'fuehrung', einheit: 'Einsatzleitung / FüSt', rufname: 'Florian / Heros FüSt', kanal: 'TMO Einsatzleitung', verkehrsform: 'Wechselsprechen', bemerkung: 'Übergeordnete Führung' },
      { id: 'fp_2', ebene: 'zugtrupp', einheit: 'Zugtrupp THW', rufname: 'Heros 21/10', kanal: 'DMO 310 F / TMO', verkehrsform: 'Wechselsprechen', bemerkung: 'Zugführung vor Ort' },
      { id: 'fp_3', ebene: 'einheit', einheit: 'Bergungsgruppe / Fachgruppen', rufname: 'Heros 22/51, 24/54', kanal: 'DMO 310 F', verkehrsform: 'Wechselsprechen', bemerkung: 'Einsatzabschnitt' }
    ];
    saveFunkplanRows();
  }

  renderKontaktApp();
}

function saveKontakteStamm()   { localStorage.setItem(KONTAKTE_STAMM_KEY, JSON.stringify(kontakteStamm)); }
function saveKontakteEinsatz() { localStorage.setItem(KONTAKTE_EINSATZ_KEY, JSON.stringify(kontakteEinsatz)); }
function saveFunkplanRows()    { localStorage.setItem(FUNKPLAN_ROWS_KEY, JSON.stringify(funkplanRows)); }
function saveFunkplanMeta()    { localStorage.setItem(FUNKPLAN_META_KEY, JSON.stringify(funkplanMeta)); }

// =========================================================================
// HAUPT-RENDERER & KPI-LEISTE
// =========================================================================

function renderKontaktApp() {
  const root = document.getElementById('kontakt-root');
  if (!root) return;

  const gesamtKontakte = kontakteStamm.length + kontakteEinsatz.length;

  root.innerHTML = `
    <div class="k-container">
      <!-- KPI-LEISTE -->
      <div class="k-kpi-grid">
        <div class="k-kpi-card" style="border-left-color: #10b981;">
          <div class="k-kpi-title">Stammverzeichnis (Dauerhaft)</div>
          <div class="k-kpi-val">${kontakteStamm.length} Kontakte</div>
          <div class="k-kpi-sub">Bleibt beim System-Reset erhalten</div>
        </div>
        <div class="k-kpi-card" style="border-left-color: #3b82f6;">
          <div class="k-kpi-title">Einsatzkontakte (Aktuelle Lage)</div>
          <div class="k-kpi-val">${kontakteEinsatz.length} Kontakte</div>
          <div class="k-kpi-sub">Wird bei Einsatzende zurückgesetzt</div>
        </div>
        <div class="k-kpi-card" style="border-left-color: #f59e0b;">
          <div class="k-kpi-title">Funkplan (Fb Fü 45)</div>
          <div class="k-kpi-val">${funkplanRows.length} Teilnehmer / Kreise</div>
          <div class="k-kpi-sub">Bereit für Vordruck-Export &amp; Skizze</div>
        </div>
      </div>

      <!-- NAVIGATIONSTABS -->
      <div class="k-tabs">
        <button class="k-tab-btn ${kActiveTab === 'kontakte' ? 'active' : ''}" onclick="switchKontaktTab('kontakte')">
          Kontaktverzeichnis (${gesamtKontakte})
        </button>
        <button class="k-tab-btn ${kActiveTab === 'funkplan' ? 'active' : ''}" onclick="switchKontaktTab('funkplan')">
          Funkplan (Fb Fü 45) &amp; Kommunikationsskizze
        </button>
      </div>

      <div id="kontakt-tab-content"></div>
    </div>
  `;

  if (kActiveTab === 'kontakte') renderKontakteTab();
  else renderFunkplanTab();
}

window.switchKontaktTab = function(tab) {
  kActiveTab = tab;
  renderKontaktApp();
};

// =========================================================================
// TAB 1: KONTAKTVERZEICHNIS (STAMMDATEN + EINSATZKONTAKTE)
// =========================================================================

function renderKontakteTab() {
  const container = document.getElementById('kontakt-tab-content');
  if (!container) return;

  const alleKontakte = [
    ...kontakteStamm.map(c => ({ ...c, speicherTyp: 'stamm' })),
    ...kontakteEinsatz.map(c => ({ ...c, speicherTyp: 'einsatz' }))
  ];

  const q = kSearchQuery.toLowerCase().trim();
  const filtered = alleKontakte.filter(c => {
    const matchKat = kFilterKat === 'ALLE' ||
      (kFilterKat === 'STAMM' && c.speicherTyp === 'stamm') ||
      (kFilterKat === 'EINSATZ' && c.speicherTyp === 'einsatz') ||
      c.kategorie === kFilterKat;

    const matchSearch = !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.org || '').toLowerCase().includes(q) ||
      (c.funk || '').toLowerCase().includes(q) ||
      (c.tel || '').toLowerCase().includes(q) ||
      (c.mobil || '').toLowerCase().includes(q) ||
      (c.notiz || '').toLowerCase().includes(q);

    return matchKat && matchSearch;
  });

  container.innerHTML = `
    <div class="k-split-layout">
      <!-- LINKE SPALTE: NEUEN KONTAKT ANLEGEN -->
      <div class="k-panel">
        <div class="k-panel-header">
          <h3 class="k-panel-title">Neuen Kontakt erfassen</h3>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="k-lbl">Speicherort *</label>
            <select id="k-in-typ" class="k-inp">
              ${isTabletBrowserClient()
                ? `<option value="einsatz" selected>Einsatzkontakt (wird mit ZTr synchronisiert)</option>`
                : `<option value="stamm">Stammverzeichnis (bleibt bei Reset erhalten)</option>
                   <option value="einsatz">Einsatzkontakt (nur für aktuelle Lage)</option>`
              }
            </select>
          </div>
          <div>
            <label class="k-lbl">Kategorie *</label>
            <select id="k-in-kat" class="k-inp">
              <option value="THW Intern">THW Intern (OV / RSt / LV)</option>
              <option value="Führung & Leitstelle">Führung &amp; Leitstellen (FüSt / ILS)</option>
              <option value="Fachberater & Kommune">Fachberater &amp; Kommune (Bauhof / Stadtwerke)</option>
              <option value="Sonstige">Sonstige</option>
            </select>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
          <div>
            <label class="k-lbl">Name / Ansprechpartner *</label>
            <input type="text" id="k-in-name" class="k-inp" placeholder="Name oder Funktion">
          </div>
          <div>
            <label class="k-lbl">Organisation / Dienststelle *</label>
            <input type="text" id="k-in-org" class="k-inp" placeholder="z. B. OV Neustadt / ILS / Bauhof">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; margin-bottom: 8px;">
          <div>
            <label class="k-lbl">BOS-Funkrufname</label>
            <input type="text" id="k-in-funk" class="k-inp" placeholder="z. B. Heros 21/10">
          </div>
          <div>
            <label class="k-lbl">Telefon (Festnetz)</label>
            <input type="text" id="k-in-tel" class="k-inp" placeholder="06321 ...">
          </div>
          <div>
            <label class="k-lbl">Mobilnummer</label>
            <input type="text" id="k-in-mobil" class="k-inp" placeholder="0171 ...">
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;">
          <div>
            <label class="k-lbl">E-Mail</label>
            <input type="email" id="k-in-mail" class="k-inp" placeholder="kontakt@ov-beispiel.de">
          </div>
          <div>
            <label class="k-lbl">Erreichbarkeit / Bemerkung</label>
            <input type="text" id="k-in-notiz" class="k-inp" placeholder="z. B. 24/7 Rufbereitschaft">
          </div>
        </div>

        <button type="button" class="k-btn k-btn-success" style="width: 100%; padding: 10px; margin-bottom: 8px;" onclick="addNewKontakt()">
          Kontakt speichern
        </button>

        <hr style="border: 0; border-top: 1px solid var(--border-color); margin: 8px 0;">

        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button type="button" class="k-btn k-btn-primary" style="flex: 1;" onclick="importContactsFromBrAndUmzug()">
            Kontakte aus BR &amp; Sperrdienst importieren
          </button>
          <button type="button" class="k-btn k-btn-ghost" onclick="exportStammkontakteJson()" title="Stammverzeichnis als Datei sichern">
            Stamm-Backup
          </button>
        </div>
      </div>

      <!-- RECHTE SPALTE: KONTAKTLISTE -->
      <div class="k-panel">
        <div class="k-panel-header">
          <div style="display: flex; gap: 5px; flex-wrap: wrap;">
            ${[
              { id: 'ALLE', label: 'Alle' },
              { id: 'STAMM', label: 'Stammverzeichnis' },
              { id: 'EINSATZ', label: 'Einsatzkontakte' },
              { id: 'THW Intern', label: 'THW' },
              { id: 'Führung & Leitstelle', label: 'FüSt / ILS' },
              { id: 'Fachberater & Kommune', label: 'Kommune / Fachberater' }
            ].map(f => `
              <button type="button" class="k-btn k-btn-sm ${kFilterKat === f.id ? 'k-btn-primary' : 'k-btn-ghost'}" onclick="setKontaktFilter('${f.id}')">${f.label}</button>
            `).join('')}
          </div>
          <input type="text" class="k-inp" style="width: 230px;" placeholder="Name, Ort, Funk, Nummer suchen..." value="${escapeHtmlK(kSearchQuery)}" oninput="onKontaktSearch(this.value)">
        </div>

        <div class="k-table-wrap">
          <table class="k-table">
            <thead>
              <tr>
                <th>Typ / Kategorie</th>
                <th>Name &amp; Organisation</th>
                <th>Funkrufname</th>
                <th>Telefon / Mobil</th>
                <th>Bemerkung</th>
                <th>Aktionen</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0
                ? `<tr><td colspan="6" style="text-align:center; padding:24px; color:#64748b;">Keine Kontakte gefunden.</td></tr>`
                : filtered.map(c => `
                    <tr>
                      <td>
                        <span class="${c.speicherTyp === 'stamm' ? 'k-badge-stamm' : 'k-badge-einsatz'}">
                          ${c.speicherTyp === 'stamm' ? 'Stamm' : 'Einsatz'}
                        </span>
                        <div style="font-size: 11px; color: var(--text-muted); margin-top: 3px;">${escapeHtmlK(c.kategorie)}</div>
                      </td>
                      <td>
                        <strong style="color: var(--text-main);">${escapeHtmlK(c.name)}</strong><br>
                        <span style="font-size: 11.5px; color: var(--text-muted);">${escapeHtmlK(c.org)}</span>
                      </td>
                      <td style="font-weight: 700; color: #60a5fa;">${escapeHtmlK(c.funk || '-')}</td>
                      <td>
                        ${c.tel ? `<div>Tel: <a href="tel:${escapeHtmlK(c.tel)}" style="color: #93c5fd;">${escapeHtmlK(c.tel)}</a></div>` : ''}
                        ${c.mobil ? `<div>Mobil: <a href="tel:${escapeHtmlK(c.mobil)}" style="color: #34d399; font-weight:700;">${escapeHtmlK(c.mobil)}</a></div>` : ''}
                        ${(!c.tel && !c.mobil) ? '-' : ''}
                      </td>
                      <td style="font-size: 11.5px; color: var(--text-muted);">
                        ${escapeHtmlK(c.notiz || '-')}
                        ${c.mail ? `<br><a href="mailto:${escapeHtmlK(c.mail)}" style="color:#93c5fd;">${escapeHtmlK(c.mail)}</a>` : ''}
                      </td>
                      <td>
                        ${(c.speicherTyp === 'stamm' && isTabletBrowserClient())
                          ? `<span style="font-size:11px; color:#94a3b8;">Stamm (Nur ZTr)</span>`
                          : `<div style="display: flex; gap: 4px;">
                              <button type="button" class="k-btn k-btn-sm k-btn-ghost" onclick="openEditKontaktModal('${c.speicherTyp}', '${c.id}')">Bearbeiten</button>
                              <button type="button" class="k-btn k-btn-sm k-btn-danger" onclick="deleteKontakt('${c.speicherTyp}', '${c.id}')">X</button>
                            </div>`
                        }
                      </td>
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

window.addNewKontakt = function() {
  const typ = isTabletBrowserClient() ? 'einsatz' : (document.getElementById('k-in-typ')?.value || 'stamm');
  const kategorie = document.getElementById('k-in-kat')?.value || 'THW Intern';
  const name = document.getElementById('k-in-name')?.value.trim();
  const org = document.getElementById('k-in-org')?.value.trim();
  const funk = document.getElementById('k-in-funk')?.value.trim();
  const tel = document.getElementById('k-in-tel')?.value.trim();
  const mobil = document.getElementById('k-in-mobil')?.value.trim();
  const mail = document.getElementById('k-in-mail')?.value.trim();
  const notiz = document.getElementById('k-in-notiz')?.value.trim();

  if (!name || !org) {
    alert('Bitte mindestens Name/Ansprechpartner und Organisation angeben.');
    return;
  }

  const item = {
    id: 'k_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    kategorie,
    name,
    org,
    funk,
    tel,
    mobil,
    mail,
    notiz
  };

  if (typ === 'stamm') {
    kontakteStamm.push(item);
    saveKontakteStamm();
  } else {
    kontakteEinsatz.push(item);
    saveKontakteEinsatz();
  }

  renderKontaktApp();
};

window.setKontaktFilter = function(kat) {
  kFilterKat = kat;
  renderKontakteTab();
};

window.onKontaktSearch = function(val) {
  kSearchQuery = val;
  renderKontakteTab();
};

window.openEditKontaktModal = function(speicherTyp, id) {
  if (speicherTyp === 'stamm' && isTabletBrowserClient()) {
    alert('Stammkontakte können nur auf dem Zugtrupp-Laptop bearbeitet werden.');
    return;
  }
  const list = speicherTyp === 'stamm' ? kontakteStamm : kontakteEinsatz;
  const c = list.find(x => x.id === id);
  if (!c) return;

  const backdrop = document.getElementById('kontakt-modal-backdrop');
  const content = document.getElementById('kontakt-modal-content');
  if (!backdrop || !content) return;

  content.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-bottom:12px;">
      <h3 style="margin:0; font-size:15px; color:#60a5fa;">Kontakt bearbeiten</h3>
      <button type="button" class="k-btn k-btn-sm k-btn-ghost" onclick="closeKontaktModal()">Schließen</button>
    </div>

    <div style="display:flex; flex-direction:column; gap:10px;">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label class="k-lbl">Speicherort</label>
          <select id="edit-k-typ" class="k-inp">
            ${isTabletBrowserClient()
              ? `<option value="einsatz" selected>Einsatzkontakt (Aktuelle Lage)</option>`
              : `<option value="stamm" ${speicherTyp === 'stamm' ? 'selected' : ''}>Stammverzeichnis (Dauerhaft)</option>
                 <option value="einsatz" ${speicherTyp === 'einsatz' ? 'selected' : ''}>Einsatzkontakt (Aktuelle Lage)</option>`
            }
          </select>
        </div>
        <div>
          <label class="k-lbl">Kategorie</label>
          <select id="edit-k-kat" class="k-inp">
            ${['THW Intern', 'Führung & Leitstelle', 'Fachberater & Kommune', 'Sonstige'].map(cat =>
              `<option value="${cat}" ${c.kategorie === cat ? 'selected' : ''}>${cat}</option>`
            ).join('')}
          </select>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label class="k-lbl">Name / Ansprechpartner *</label>
          <input type="text" id="edit-k-name" class="k-inp" value="${escapeHtmlK(c.name)}">
        </div>
        <div>
          <label class="k-lbl">Organisation *</label>
          <input type="text" id="edit-k-org" class="k-inp" value="${escapeHtmlK(c.org)}">
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px;">
        <div>
          <label class="k-lbl">Funkrufname</label>
          <input type="text" id="edit-k-funk" class="k-inp" value="${escapeHtmlK(c.funk || '')}">
        </div>
        <div>
          <label class="k-lbl">Telefon</label>
          <input type="text" id="edit-k-tel" class="k-inp" value="${escapeHtmlK(c.tel || '')}">
        </div>
        <div>
          <label class="k-lbl">Mobil</label>
          <input type="text" id="edit-k-mobil" class="k-inp" value="${escapeHtmlK(c.mobil || '')}">
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label class="k-lbl">E-Mail</label>
          <input type="email" id="edit-k-mail" class="k-inp" value="${escapeHtmlK(c.mail || '')}">
        </div>
        <div>
          <label class="k-lbl">Bemerkung</label>
          <input type="text" id="edit-k-notiz" class="k-inp" value="${escapeHtmlK(c.notiz || '')}">
        </div>
      </div>

      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:4px;">
        <button type="button" class="k-btn k-btn-ghost" onclick="closeKontaktModal()">Abbrechen</button>
        <button type="button" class="k-btn k-btn-success" onclick="saveEditedKontakt('${speicherTyp}', '${c.id}')">Speichern</button>
      </div>
    </div>
  `;

  backdrop.style.display = 'flex';
};

window.saveEditedKontakt = function(oldTyp, id) {
  if (oldTyp === 'stamm' && isTabletBrowserClient()) return;
  const newTyp = isTabletBrowserClient() ? 'einsatz' : (document.getElementById('edit-k-typ')?.value || oldTyp);
  const name = document.getElementById('edit-k-name')?.value.trim();
  const org = document.getElementById('edit-k-org')?.value.trim();
  if (!name || !org) return alert('Name und Organisation sind Pflichtfelder.');

  const oldList = oldTyp === 'stamm' ? kontakteStamm : kontakteEinsatz;
  const idx = oldList.findIndex(x => x.id === id);
  if (idx === -1) return;

  const updated = {
    id,
    kategorie: document.getElementById('edit-k-kat')?.value || 'THW Intern',
    name,
    org,
    funk: document.getElementById('edit-k-funk')?.value.trim() || '',
    tel: document.getElementById('edit-k-tel')?.value.trim() || '',
    mobil: document.getElementById('edit-k-mobil')?.value.trim() || '',
    mail: document.getElementById('edit-k-mail')?.value.trim() || '',
    notiz: document.getElementById('edit-k-notiz')?.value.trim() || ''
  };

  if (oldTyp === newTyp) {
    oldList[idx] = updated;
  } else {
    oldList.splice(idx, 1);
    const targetList = newTyp === 'stamm' ? kontakteStamm : kontakteEinsatz;
    targetList.push(updated);
  }

  saveKontakteStamm();
  saveKontakteEinsatz();
  closeKontaktModal();
  renderKontaktApp();
};

window.deleteKontakt = function(speicherTyp, id) {
  if (speicherTyp === 'stamm' && isTabletBrowserClient()) {
    alert('Stammkontakte können nur auf dem Zugtrupp-Laptop gelöscht werden.');
    return;
  }
  if (!confirm('Diesen Kontakt wirklich löschen?')) return;
  if (speicherTyp === 'stamm') {
    kontakteStamm = kontakteStamm.filter(x => x.id !== id);
    if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(KONTAKTE_STAMM_KEY, id);
    saveKontakteStamm();
  } else {
    kontakteEinsatz = kontakteEinsatz.filter(x => x.id !== id);
    if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(KONTAKTE_EINSATZ_KEY, id);
    saveKontakteEinsatz();
  }
  renderKontaktApp();
};

window.importContactsFromBrAndUmzug = function() {
  let added = 0;
  const brUnits = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');
  brUnits.forEach(u => {
    if (!u.tel && !u.furn) return;
    if (kontakteEinsatz.some(c => c.funk === u.furn)) return;
    kontakteEinsatz.push({
      id: 'k_br_' + Date.now() + '_' + added,
      kategorie: 'THW Intern',
      name: `Einheitsführer ${u.einheit}`,
      org: u.ov,
      funk: u.furn,
      tel: '',
      mobil: u.tel || '',
      mail: '',
      notiz: 'Importiert aus Bereitstellungsraum'
    });
    added++;
  });

  const cpList = JSON.parse(localStorage.getItem('thw_cp_clean_v19') || '[]');
  cpList.forEach(cp => {
    if (!cp.phone) return;
    if (kontakteEinsatz.some(c => c.mobil === cp.phone && c.name === cp.fuehrer)) return;
    kontakteEinsatz.push({
      id: 'k_cp_' + Date.now() + '_' + added,
      kategorie: 'THW Intern',
      name: cp.fuehrer || cp.name,
      org: `Sperrstelle ${cp.name} (${cp.ort})`,
      funk: cp.fzg || '',
      tel: '',
      mobil: cp.phone,
      mail: '',
      notiz: 'Importiert aus Streckendienst'
    });
    added++;
  });

  saveKontakteEinsatz();
  renderKontaktApp();
  alert(`${added} Einsatzkontakte aus BR und Streckendienst übernommen.`);
};

window.exportStammkontakteJson = function() {
  const blob = new Blob([JSON.stringify(kontakteStamm, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `THW_FOKUS_Stammkontakte_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

// =========================================================================
// TAB 2: FUNKPLAN (FB FÜ 45) & VISUELLE KOMMUNIKATIONSSKIZZE
// =========================================================================

window.updateFunkplanMeta = function() {
  funkplanMeta.einsatz           = document.getElementById('fp-m-einsatz')?.value.trim() || '';
  funkplanMeta.blatt             = document.getElementById('fp-m-blatt')?.value.trim() || '1';
  funkplanMeta.anlage            = document.getElementById('fp-m-anlage')?.value.trim() || '';
  funkplanMeta.gueltigAb         = document.getElementById('fp-m-gueltig')?.value.trim() || '';
  funkplanMeta.zeitVon           = document.getElementById('fp-m-von')?.value.trim() || '';
  funkplanMeta.zeitBis           = document.getElementById('fp-m-bis')?.value.trim() || '';
  funkplanMeta.ausfertigungenGes = document.getElementById('fp-m-ausf-ges')?.value.trim() || '2';
  funkplanMeta.ausfertigungNr    = document.getElementById('fp-m-ausf-nr')?.value.trim() || '1';
  saveFunkplanMeta();
};

function renderFunkplanTab() {
  const container = document.getElementById('kontakt-tab-content');
  if (!container) return;

  const leadNodes = funkplanRows.filter(r => r.ebene === 'fuehrung');
  const ztrNodes  = funkplanRows.filter(r => r.ebene === 'zugtrupp');
  const unitNodes = funkplanRows.filter(r => r.ebene !== 'fuehrung' && r.ebene !== 'zugtrupp');

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 14px;">
      <!-- KOPFDATEN FB FÜ 45 -->
      <div class="k-panel" style="border-top: 4px solid #003399;">
        <div class="k-panel-header">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="background:#003399; color:#fff; font-weight:800; padding:3px 9px; border-radius:4px; font-size:12px;">Fb Fü 45</span>
            <h3 class="k-panel-title">Funkplan-Kopfbogen</h3>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="k-btn k-btn-sm k-btn-ghost" onclick="importUnitsIntoFunkplan()">Einheiten aus Einsatz &amp; BR übernehmen</button>
            <button type="button" class="k-btn k-btn-sm k-btn-primary" onclick="exportFbFue45Docx()">Word-Vorlage (Fb Fü 45)</button>
            <button type="button" class="k-btn k-btn-sm k-btn-ghost" onclick="printFbFue45Sheet()">PDF / Drucken</button>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px;">
          <div style="grid-column: span 2;">
            <label class="k-lbl">Funkplan für (Einsatz)</label>
            <input type="text" id="fp-m-einsatz" class="k-inp" value="${escapeHtmlK(funkplanMeta.einsatz)}" onchange="updateFunkplanMeta()">
          </div>
          <div>
            <label class="k-lbl">Anlage zu</label>
            <input type="text" id="fp-m-anlage" class="k-inp" value="${escapeHtmlK(funkplanMeta.anlage)}" onchange="updateFunkplanMeta()">
          </div>
          <div>
            <label class="k-lbl">Gültig ab</label>
            <input type="text" id="fp-m-gueltig" class="k-inp" value="${escapeHtmlK(funkplanMeta.gueltigAb)}" onchange="updateFunkplanMeta()">
          </div>
          <div>
            <label class="k-lbl">Von (Uhr)</label>
            <input type="text" id="fp-m-von" class="k-inp" value="${escapeHtmlK(funkplanMeta.zeitVon)}" onchange="updateFunkplanMeta()">
          </div>
          <div>
            <label class="k-lbl">Bis (Uhr)</label>
            <input type="text" id="fp-m-bis" class="k-inp" value="${escapeHtmlK(funkplanMeta.zeitBis)}" onchange="updateFunkplanMeta()">
          </div>
          <div>
            <label class="k-lbl">Blatt / Ausf.</label>
            <div style="display:flex; gap:4px;">
              <input type="text" id="fp-m-blatt" class="k-inp" value="${escapeHtmlK(funkplanMeta.blatt)}" title="Blatt" onchange="updateFunkplanMeta()">
              <input type="text" id="fp-m-ausf-nr" class="k-inp" value="${escapeHtmlK(funkplanMeta.ausfertigungNr)}" title="Ausfertigung Nr." onchange="updateFunkplanMeta()">
              <input type="text" id="fp-m-ausf-ges" class="k-inp" value="${escapeHtmlK(funkplanMeta.ausfertigungenGes)}" title="Ausfertigungen Gesamt" onchange="updateFunkplanMeta()">
            </div>
          </div>
        </div>
      </div>

      <!-- VISUELLE KOMMUNIKATIONSSKIZZE -->
      <div class="k-panel">
        <div class="k-panel-header">
          <h3 class="k-panel-title">Visuelle Kommunikationsskizze (Melde- &amp; Befehlswege)</h3>
        </div>
        <div class="k-sketch-board">
          <div class="k-sketch-tier">
            <div class="k-sketch-tier-label">Ebene 1: Übergeordnete Führung / Leitstelle</div>
            <div class="k-sketch-nodes">
              ${leadNodes.length === 0
                ? `<div style="font-size:12px; color:#64748b;">Keine übergeordnete Führungsstelle im Funkplan eingetragen.</div>`
                : leadNodes.map(n => `
                    <div class="k-sketch-node tier-lead">
                      <div style="font-weight:800; font-size:13px; color:#fbbf24;">${escapeHtmlK(n.rufname)}</div>
                      <div style="font-size:12px; font-weight:700;">${escapeHtmlK(n.einheit)}</div>
                      <div style="font-size:11px; color:#93c5fd; margin-top:4px;">Kanal: <strong>${escapeHtmlK(n.kanal)}</strong> (${escapeHtmlK(n.verkehrsform)})</div>
                    </div>
                  `).join('')
              }
            </div>
          </div>

          <div class="k-sketch-connector">TMO / Führungsfunk-Verbindung</div>

          <div class="k-sketch-tier">
            <div class="k-sketch-tier-label">Ebene 2: Taktische Einsatzführung (Zugtrupp / EAL)</div>
            <div class="k-sketch-nodes">
              ${ztrNodes.length === 0
                ? `<div style="font-size:12px; color:#64748b;">Kein Zugtrupp im Funkplan eingetragen.</div>`
                : ztrNodes.map(n => `
                    <div class="k-sketch-node tier-ztr">
                      <div style="font-weight:800; font-size:13px; color:#34d399;">${escapeHtmlK(n.rufname)}</div>
                      <div style="font-size:12px; font-weight:700;">${escapeHtmlK(n.einheit)}</div>
                      <div style="font-size:11px; color:#93c5fd; margin-top:4px;">Kanal: <strong>${escapeHtmlK(n.kanal)}</strong> (${escapeHtmlK(n.verkehrsform)})</div>
                    </div>
                  `).join('')
              }
            </div>
          </div>

          <div class="k-sketch-connector">DMO / Einsatzstellenfunk-Verbindung</div>

          <div class="k-sketch-tier">
            <div class="k-sketch-tier-label">Ebene 3: Eingesetzte Einheiten, Trupps &amp; Bereitstellungsraum</div>
            <div class="k-sketch-nodes">
              ${unitNodes.length === 0
                ? `<div style="font-size:12px; color:#64748b;">Keine Einheiten im Funkplan eingetragen.</div>`
                : unitNodes.map(n => `
                    <div class="k-sketch-node tier-unit">
                      <div style="font-weight:800; font-size:13px; color:#60a5fa;">${escapeHtmlK(n.rufname)}</div>
                      <div style="font-size:12px; font-weight:700;">${escapeHtmlK(n.einheit)}</div>
                      <div style="font-size:11px; color:#cbd5e1; margin-top:4px;">Kanal: <strong>${escapeHtmlK(n.kanal)}</strong></div>
                      ${n.bemerkung ? `<div style="font-size:10.5px; color:#94a3b8; margin-top:2px;">${escapeHtmlK(n.bemerkung)}</div>` : ''}
                    </div>
                  `).join('')
              }
            </div>
          </div>
        </div>
      </div>

      <!-- TABELLE FUNKPLAN FB FÜ 45 -->
      <div class="k-panel">
        <div class="k-panel-header">
          <h3 class="k-panel-title">Funkplan-Tabelle (Fb Fü 45)</h3>
        </div>

        <div style="display: grid; grid-template-columns: 140px 1.2fr 1.2fr 1.2fr 140px 1.2fr auto; gap: 6px; align-items: end; margin-bottom: 12px;">
          <div>
            <label class="k-lbl">Skizzen-Ebene</label>
            <select id="fp-in-ebene" class="k-inp">
              <option value="fuehrung">Führung / ILS</option>
              <option value="zugtrupp">Zugtrupp / EAL</option>
              <option value="einheit" selected>Einheit / Trupp</option>
            </select>
          </div>
          <div>
            <label class="k-lbl">Einheit *</label>
            <input type="text" id="fp-in-einheit" class="k-inp" placeholder="z. B. B 1 / FGr N">
          </div>
          <div>
            <label class="k-lbl">Rufname *</label>
            <input type="text" id="fp-in-rufname" class="k-inp" placeholder="z. B. Heros 22/51">
          </div>
          <div>
            <label class="k-lbl">Kanal / Bedingung *</label>
            <input type="text" id="fp-in-kanal" class="k-inp" placeholder="z. B. DMO 310 F">
          </div>
          <div>
            <label class="k-lbl">Verkehrsform</label>
            <select id="fp-in-vf" class="k-inp">
              <option value="Wechselsprechen">Wechselsprechen</option>
              <option value="Gegensprechen">Gegensprechen</option>
              <option value="Direktbetrieb">Direktbetrieb</option>
            </select>
          </div>
          <div>
            <label class="k-lbl">Bemerkungen</label>
            <input type="text" id="fp-in-bem" class="k-inp" placeholder="Abschnitt / Hinweis">
          </div>
          <button type="button" class="k-btn k-btn-success" onclick="addFunkplanRow()">+</button>
        </div>

        <div class="k-table-wrap">
          <table class="k-table">
            <thead>
              <tr>
                <th style="width: 65px;">Lfd. Nr.</th>
                <th>Einheit</th>
                <th>Rufname</th>
                <th>Kanal / Bedingung</th>
                <th>Verkehrsform</th>
                <th>Bemerkungen</th>
                <th style="width: 110px;">Aktion</th>
              </tr>
            </thead>
            <tbody>
              ${funkplanRows.map((r, idx) => `
                <tr>
                  <td style="font-weight: 800; color: #60a5fa;">${idx + 1}</td>
                  <td><strong>${escapeHtmlK(r.einheit)}</strong></td>
                  <td style="color: #93c5fd; font-weight: 700;">${escapeHtmlK(r.rufname)}</td>
                  <td>${escapeHtmlK(r.kanal)}</td>
                  <td>${escapeHtmlK(r.verkehrsform)}</td>
                  <td>${escapeHtmlK(r.bemerkung || '-')}</td>
                  <td>
                    <div style="display:flex; gap:4px;">
                      <button type="button" class="k-btn k-btn-sm k-btn-ghost" onclick="openEditFunkRowModal('${r.id}')">Bearbeiten</button>
                      <button type="button" class="k-btn k-btn-sm k-btn-danger" onclick="deleteFunkplanRow('${r.id}')">X</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

window.addFunkplanRow = function() {
  const ebene = document.getElementById('fp-in-ebene')?.value || 'einheit';
  const einheit = document.getElementById('fp-in-einheit')?.value.trim();
  const rufname = document.getElementById('fp-in-rufname')?.value.trim();
  const kanal = document.getElementById('fp-in-kanal')?.value.trim();
  const verkehrsform = document.getElementById('fp-in-vf')?.value || 'Wechselsprechen';
  const bemerkung = document.getElementById('fp-in-bem')?.value.trim();

  if (!einheit || !rufname || !kanal) {
    alert('Bitte Einheit, Rufname und Kanal/Bedingung angeben.');
    return;
  }

  funkplanRows.push({
    id: 'fp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    ebene,
    einheit,
    rufname,
    kanal,
    verkehrsform,
    bemerkung
  });

  saveFunkplanRows();
  renderFunkplanTab();
};

window.openEditFunkRowModal = function(rowId) {
  const r = funkplanRows.find(x => x.id === rowId);
  if (!r) return;

  const backdrop = document.getElementById('kontakt-modal-backdrop');
  const content = document.getElementById('kontakt-modal-content');
  if (!backdrop || !content) return;

  content.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:10px; margin-bottom:12px;">
      <h3 style="margin:0; font-size:15px; color:#60a5fa;">Funkplan-Zeile bearbeiten</h3>
      <button type="button" class="k-btn k-btn-sm k-btn-ghost" onclick="closeKontaktModal()">Schließen</button>
    </div>

    <div style="display:flex; flex-direction:column; gap:10px;">
      <div>
        <label class="k-lbl">Ebene in Kommunikationsskizze</label>
        <select id="edit-fp-ebene" class="k-inp">
          <option value="fuehrung" ${r.ebene === 'fuehrung' ? 'selected' : ''}>Ebene 1: Führung / ILS</option>
          <option value="zugtrupp" ${r.ebene === 'zugtrupp' ? 'selected' : ''}>Ebene 2: Zugtrupp / EAL</option>
          <option value="einheit" ${r.ebene === 'einheit' ? 'selected' : ''}>Ebene 3: Einheit / Trupp</option>
        </select>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label class="k-lbl">Einheit *</label>
          <input type="text" id="edit-fp-einheit" class="k-inp" value="${escapeHtmlK(r.einheit)}">
        </div>
        <div>
          <label class="k-lbl">Rufname *</label>
          <input type="text" id="edit-fp-rufname" class="k-inp" value="${escapeHtmlK(r.rufname)}">
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div>
          <label class="k-lbl">Kanal / Bedingung *</label>
          <input type="text" id="edit-fp-kanal" class="k-inp" value="${escapeHtmlK(r.kanal)}">
        </div>
        <div>
          <label class="k-lbl">Verkehrsform</label>
          <input type="text" id="edit-fp-vf" class="k-inp" value="${escapeHtmlK(r.verkehrsform)}">
        </div>
      </div>
      <div>
        <label class="k-lbl">Bemerkungen</label>
        <input type="text" id="edit-fp-bem" class="k-inp" value="${escapeHtmlK(r.bemerkung || '')}">
      </div>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button type="button" class="k-btn k-btn-ghost" onclick="closeKontaktModal()">Abbrechen</button>
        <button type="button" class="k-btn k-btn-success" onclick="saveEditedFunkRow('${r.id}')">Speichern</button>
      </div>
    </div>
  `;

  backdrop.style.display = 'flex';
};

window.saveEditedFunkRow = function(rowId) {
  const r = funkplanRows.find(x => x.id === rowId);
  if (!r) return;

  r.ebene = document.getElementById('edit-fp-ebene')?.value || 'einheit';
  r.einheit = document.getElementById('edit-fp-einheit')?.value.trim() || r.einheit;
  r.rufname = document.getElementById('edit-fp-rufname')?.value.trim() || r.rufname;
  r.kanal = document.getElementById('edit-fp-kanal')?.value.trim() || r.kanal;
  r.verkehrsform = document.getElementById('edit-fp-vf')?.value.trim() || r.verkehrsform;
  r.bemerkung = document.getElementById('edit-fp-bem')?.value.trim() || '';

  saveFunkplanRows();
  closeKontaktModal();
  renderFunkplanTab();
};

window.deleteFunkplanRow = function(rowId) {
  funkplanRows = funkplanRows.filter(x => x.id !== rowId);
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(FUNKPLAN_ROWS_KEY, rowId);
  saveFunkplanRows();
  renderFunkplanTab();
};

window.importUnitsIntoFunkplan = function() {
  let added = 0;
  const einsatzUnits = JSON.parse(localStorage.getItem('thw_units_v1') || '[]');
  einsatzUnits.forEach(u => {
    if (!u.funk || funkplanRows.some(r => r.rufname === u.funk)) return;
    funkplanRows.push({
      id: 'fp_u_' + Date.now() + '_' + added,
      ebene: 'einheit',
      einheit: u.typ || u.name || 'Einheit',
      rufname: u.funk,
      kanal: 'DMO 310 F',
      verkehrsform: 'Wechselsprechen',
      bemerkung: u.auftrag || 'Einsatz'
    });
    added++;
  });

  const brUnits = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');
  brUnits.forEach(u => {
    if (!u.furn || funkplanRows.some(r => r.rufname === u.furn)) return;
    funkplanRows.push({
      id: 'fp_br_' + Date.now() + '_' + added,
      ebene: 'einheit',
      einheit: `${u.ov} (${u.einheit})`,
      rufname: u.furn,
      kanal: 'DMO BR',
      verkehrsform: 'Wechselsprechen',
      bemerkung: 'Bereitstellungsraum'
    });
    added++;
  });

  saveFunkplanRows();
  renderFunkplanTab();
  alert(`${added} Einheiten in den Funkplan übernommen.`);
};

// =========================================================================
// EXPORT IN VORDRUCK 45_funkplan(1).docx & PDF-DRUCK
// =========================================================================

window.exportFbFue45Docx = async function() {
  if (typeof window.PizZip === 'undefined' || typeof window.docxtemplater === 'undefined') {
    alert('Word-Engine nicht verfügbar. Bitte "PDF / Drucken (Fb Fü 45)" nutzen.');
    return;
  }

  const templateUrl = '../vordrucke/templates/einheiten/45_funkplan(1).docx';
  const funkZeilen = funkplanRows.map((r, i) => ({
    lfd_nr: String(i + 1),
    einheit: r.einheit,
    rufname: r.rufname,
    kanal: r.kanal,
    verkehrsform: r.verkehrsform,
    bemerkung: r.bemerkung || ''
  }));

  try {
    const resp = await fetch(templateUrl);
    if (!resp.ok) throw new Error('Vorlage 45_funkplan(1).docx nicht gefunden.');
    const buf = await resp.arrayBuffer();
    const zip = new PizZip(buf);
    const doc = new window.docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => ''
    });

    doc.render({
      f_einsatz: funkplanMeta.einsatz || 'Einsatz THW',
      f_blatt: funkplanMeta.blatt || '1',
      f_anlage: funkplanMeta.anlage || '',
      f_gueltig_ab: funkplanMeta.gueltigAb || new Date().toLocaleDateString('de-DE'),
      f_zeit_von: funkplanMeta.zeitVon || '',
      f_zeit_bis: funkplanMeta.zeitBis || '',
      f_ausfertigungen_ges: funkplanMeta.ausfertigungenGes || '2',
      f_ausfertigung_nr: funkplanMeta.ausfertigungNr || '1',
      funk_zeilen: funkZeilen
    });

    const outBlob = doc.getZip().generate({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });

    const fn = `Funkplan_Fb_Fue_45_${new Date().toISOString().slice(0, 10)}.docx`;
    if (typeof window.saveAs !== 'undefined') {
      window.saveAs(outBlob, fn);
    } else {
      const url = URL.createObjectURL(outBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fn;
      a.click();
      URL.revokeObjectURL(url);
    }
  } catch (err) {
    alert('Fehler beim Ausfüllen der Word-Vorlage:\n' + err.message);
  }
};

window.printFbFue45Sheet = function() {
  const sheet = document.getElementById('kontakt-print-sheet');
  if (!sheet) return;

  sheet.innerHTML = `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #000;">
      <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #000;">
        <thead>
          <tr>
            <th style="border: 1px solid #000; padding: 6px 8px; width: 90px; text-align: left; font-size: 13px;">Fb Fü 45</th>
            <th colspan="4" style="border: 1px solid #000; padding: 7px; background-color: #0000FF !important; color: #ffffff !important; text-align: center; font-size: 16px;">
              Funkplan
            </th>
            <th style="border: 1px solid #000; padding: 4px 6px; width: 170px; text-align: center;">
              <div style="display: inline-flex; align-items: center; justify-content: center; gap: 5px;">
                <img src="${FBFUE45_LOGO_TEXT_B64}" alt="Technisches Hilfswerk" style="height: 20px; width: auto;">
                <img src="${FBFUE45_LOGO_GEAR_B64}" alt="THW" style="height: 24px; width: auto;">
              </div>
            </th>
          </tr>
          <tr style="background: #f2f2f2 !important; font-size: 11px;">
            <td colspan="4" style="border: 1px solid #000; padding: 6px;">
              <em>Nur für den Dienstgebrauch</em><br>
              <strong>Funkplan für:</strong> ${escapeHtmlK(funkplanMeta.einsatz || 'Einsatz THW')}
            </td>
            <td colspan="2" style="border: 1px solid #000; padding: 6px;">
              <strong>Blatt:</strong> ${escapeHtmlK(funkplanMeta.blatt)}<br>
              <strong>Anlage zu:</strong> ${escapeHtmlK(funkplanMeta.anlage)}
            </td>
          </tr>
          <tr style="background: #f2f2f2 !important; font-size: 11px;">
            <td colspan="2" style="border: 1px solid #000; padding: 5px;"><strong>Gültig ab:</strong> ${escapeHtmlK(funkplanMeta.gueltigAb)}</td>
            <td colspan="2" style="border: 1px solid #000; padding: 5px;"><strong>von:</strong> ${escapeHtmlK(funkplanMeta.zeitVon)} &nbsp; <strong>bis:</strong> ${escapeHtmlK(funkplanMeta.zeitBis)} Uhr</td>
            <td style="border: 1px solid #000; padding: 5px;"><strong>${escapeHtmlK(funkplanMeta.ausfertigungenGes)}</strong> Ausfertigungen</td>
            <td style="border: 1px solid #000; padding: 5px;"><strong>${escapeHtmlK(funkplanMeta.ausfertigungNr)}.</strong> Ausfertigung</td>
          </tr>
          <tr style="background: #e2e8f0 !important; font-size: 11.5px;">
            <th style="border: 1px solid #000; padding: 6px; text-align: center; width: 65px;">Lfd. Nr.</th>
            <th style="border: 1px solid #000; padding: 6px;">Einheit</th>
            <th style="border: 1px solid #000; padding: 6px;">Rufname</th>
            <th style="border: 1px solid #000; padding: 6px;">Kanal / Bedingung</th>
            <th style="border: 1px solid #000; padding: 6px;">Verkehrsform</th>
            <th style="border: 1px solid #000; padding: 6px;">Bemerkungen</th>
          </tr>
        </thead>
        <tbody>
          ${funkplanRows.map((r, idx) => `
            <tr>
              <td style="border: 1px solid #000; padding: 6px; text-align: center; font-weight: bold;">${idx + 1}</td>
              <td style="border: 1px solid #000; padding: 6px;">${escapeHtmlK(r.einheit)}</td>
              <td style="border: 1px solid #000; padding: 6px; font-weight: bold;">${escapeHtmlK(r.rufname)}</td>
              <td style="border: 1px solid #000; padding: 6px;">${escapeHtmlK(r.kanal)}</td>
              <td style="border: 1px solid #000; padding: 6px;">${escapeHtmlK(r.verkehrsform)}</td>
              <td style="border: 1px solid #000; padding: 6px;">${escapeHtmlK(r.bemerkung || '')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  setTimeout(() => window.print(), 150);
};

window.closeKontaktModal = function() {
  const backdrop = document.getElementById('kontakt-modal-backdrop');
  if (backdrop) backdrop.style.display = 'none';
};

window.closeKontaktModalOnBackdrop = function(e) {
  if (e.target && e.target.id === 'kontakt-modal-backdrop') closeKontaktModal();
};

function escapeHtmlK(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

document.addEventListener('DOMContentLoaded', initKontaktModul);