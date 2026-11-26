/**
 * hub.js – Einsatz-Startzentrale, Dynamisches Einsatz-Setup & Modul-Einstellungen
 * Angepasst auf die Ordnerstruktur: core/, einsatzarten/, fachmodule/, werkzeuge/
 */

let hubMainTab = 'einsaetze'; // 'einsaetze' | 'neu' | 'einstellungen'
let hubSettingsSubTab = 'system'; // 'system' | 'divera' | 'kontakte' | 'agt_br'
let setupEinsatzArt = 'einsatz'; // 'einsatz' | 'umzug' | 'br'

function openModuleForMission(mission) {
  if (!mission) return;
  if (mission.einsatzArt === 'umzug') {
    window.location.href = 'einsatzarten/umzug/umzug.html';
  } else if (mission.einsatzArt === 'br') {
    window.location.href = 'einsatzarten/br/br.html';
  } else {
    window.location.href = 'einsatzarten/einsatz/einsatz.html';
  }
}

function initHub() {
  if (typeof ensureMissionsMigratedAndSaved === 'function') {
    ensureMissionsMigratedAndSaved();
  }
  const activeMission = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
  const tag = document.getElementById('current-mission-name');
  if (tag && activeMission) {
    tag.innerText = `Aktiver Einsatz: ${activeMission.stichwort}`;
  }
  renderHub();
}

function renderHub() {
  const root = document.getElementById('hub-root');
  if (!root) return;

  const missions = typeof getMissionsIndex === 'function' ? getMissionsIndex() : [];
  const activeId = typeof getActiveMissionId === 'function' ? getActiveMissionId() : '';

  root.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
      <div>
        <h1 style="margin: 0; font-size: 1.55rem; color: #f8fafc;">THW FOKUS – Einsatzleit-Zentrale</h1>
        <span style="font-size: 12.5px; color: var(--text-muted);">Einsatz anlegen, laufende Lagen fortführen oder System- &amp; Modul-Voreinstellungen verwalten</span>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="hub-btn hub-btn-success" onclick="switchHubMainTab('neu')">+ Neuen Einsatz anlegen</button>
        ${activeId ? `<button type="button" class="hub-btn hub-btn-primary" onclick="openCockpit()">Aktiven Einsatz fortsetzen</button>` : ''}
      </div>
    </div>

    <div class="hub-tabs">
      <button class="hub-tab-btn ${hubMainTab === 'einsaetze' ? 'active' : ''}" onclick="switchHubMainTab('einsaetze')">
        Einsätze &amp; Lagen (${missions.length})
      </button>
      <button class="hub-tab-btn ${hubMainTab === 'neu' ? 'active' : ''}" onclick="switchHubMainTab('neu')">
        Neuen Einsatz einrichten (Setup)
      </button>
      <button class="hub-tab-btn ${hubMainTab === 'einstellungen' ? 'active' : ''}" onclick="switchHubMainTab('einstellungen')">
        Einstellungen (System &amp; Module)
      </button>
    </div>

    <div id="hub-content"></div>
  `;

  if (hubMainTab === 'einsaetze') renderHubEinsaetzeTab();
  else if (hubMainTab === 'neu') renderHubNeuerEinsatzTab();
  else if (hubMainTab === 'einstellungen') renderHubEinstellungenTab();
}

window.switchHubMainTab = function(tab) {
  hubMainTab = tab;
  renderHub();
};

window.openCockpit = function() {
  openModuleForMission(getActiveMissionRecord());
};

// =========================================================================
// TAB 1: GESPEICHERTE EINSÄTZE FORTFÜHREN
// =========================================================================

function renderHubEinsaetzeTab() {
  const container = document.getElementById('hub-content');
  if (!container) return;

  const missions = getMissionsIndex();
  const activeId = getActiveMissionId();

  const artLabels = {
    einsatz: 'Realeinsatz / TH',
    umzug:   'Umzug / Streckendienst',
    br:      'Bereitstellungsraum (BR)'
  };

  container.innerHTML = `
    <div class="hub-panel">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; border-bottom: 1px solid var(--border-color); padding-bottom: 10px;">
        <h3 style="margin: 0; font-size: 15px; color: #60a5fa;">Gespeicherte &amp; laufende Einsätze</h3>
        <span style="font-size: 12px; color: var(--text-muted);">Beim Wechseln wird der vorherige Einsatz automatisch zwischengespeichert.</span>
      </div>

      ${missions.length === 0
        ? `<div style="text-align: center; padding: 36px; color: var(--text-muted);">
            Noch kein Einsatz angelegt. Klicke oben auf <strong>„+ Neuen Einsatz anlegen“</strong>, um die Einsatzdaten &amp; Alarmierung zu erfassen.
          </div>`
        : `<div style="display: flex; flex-direction: column; gap: 10px;">
            ${missions.map(m => {
              const isAct = m.id === activeId;
              const isArch = Boolean(m.archived);
              return `
                <div class="mission-card ${isAct ? 'is-active' : ''}" style="${isArch ? 'border-left: 4px solid #f59e0b; opacity: 0.92;' : ''}">
                  <div>
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                      <strong style="font-size: 15.5px; color: #f8fafc;">${escapeHubHtml(m.stichwort)}</strong>
                      <span class="art-badge">${artLabels[m.einsatzArt] || m.einsatzArt}</span>
                      ${isArch
                        ? `<span style="font-size: 11px; font-weight: 800; color: #fbbf24; background: rgba(245,158,11,0.18); padding: 2px 7px; border-radius: 4px;">ARCHIVIERT · SCHREIBGESCHÜTZT</span>`
                        : (isAct ? `<span style="font-size: 11px; font-weight: 700; color: #34d399;">[AKTIV IM SPEICHER]</span>` : '')
                      }
                    </div>
                    <div style="font-size: 12.5px; color: var(--text-muted); margin-top: 4px;">
                      Ort: <strong>${escapeHubHtml(m.ort || '-')}</strong> &nbsp;|&nbsp;
                      Beginn: ${escapeHubHtml(m.datum)} ${escapeHubHtml(m.beginnZeit)} Uhr &nbsp;|&nbsp;
                      EL: ${escapeHubHtml(m.fuehrung?.einsatzleiter || '-')} &nbsp;|&nbsp;
                      ETB-Einträge: <strong>${m.etbCount || 0}</strong>
                    </div>
                  </div>
                  <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button type="button" class="hub-btn hub-btn-primary" onclick="resumeMission('${m.id}')">
                      ${isArch ? 'Archiv ansehen (Nur Lesen)' : 'Einsatz öffnen'}
                    </button>
                    <button type="button" class="hub-btn hub-btn-success" onclick="exportCompleteMissionHandoverPackage('${m.id}')" title="ETB, Funkplan, ASÜ & Lagebericht als PDF-Paket exportieren">
                      Übergabepaket (PDF)
                    </button>
                    ${!isArch
                      ? `<button type="button" class="hub-btn hub-btn-ghost" style="border-color: #f59e0b; color: #fbbf24;" onclick="archiveOnlyMission('${m.id}', '${escapeHubHtml(m.stichwort)}')">Einsatz archivieren</button>`
                      : ''
                    }
                    <button type="button" class="hub-btn hub-btn-danger" onclick="deleteMissionPermanently('${m.id}', '${escapeHubHtml(m.stichwort)}')">Einsatz löschen</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>`
      }
    </div>
  `;
}

window.resumeMission = function(missionId) {
  if (loadMissionIntoWorkspace(missionId)) {
    openModuleForMission(getActiveMissionRecord());
  }
};

window.archiveOnlyMission = async function(missionId, title) {
  if (!confirm(`Einsatz "${title}" archivieren?\n\n• Das Einsatztagebuch (Fb Fü 2) wird als geschützte PDF-Urkunde & SHA-256 Prüfdatei exportiert.\n• Der Einsatz bleibt in THW FOKUS dauerhaft schreibgeschützt (Nur-Lesen) erhalten.`)) {
    return;
  }
  await archiveMissionReadOnly(missionId);
  renderHub();
};

window.deleteMissionPermanently = async function(missionId, title) {
  if (!confirm(`Einsatz "${title}" endgültig aus THW FOKUS löschen?\n\nVor dem Löschen wird das Einsatztagebuch (Fb Fü 2) automatisch mit SHA-256-Schutz als PDF & Prüfdatei exportiert.`)) {
    return;
  }
  await deleteMissionWithArchive(missionId);
  renderHub();
};

// =========================================================================
// TAB 2: NEUER EINSATZ (DYNAMISCH NACH EINSATZART + DIVERA 24/7)
// =========================================================================

function renderHubNeuerEinsatzTab() {
  const container = document.getElementById('hub-content');
  if (!container) return;

  const sys = getSystemSettings();
  const now = new Date();
  const todayStr = now.toLocaleDateString('de-DE');
  const timeStr = now.toTimeString().slice(0, 5);

  let spezifischHtml = '';
  if (setupEinsatzArt === 'einsatz') {
    spezifischHtml = `
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 10px;">
        <div>
          <label class="hub-lbl">Erste Lagemeldung / Schadensbild</label>
          <input type="text" id="set-sp-lage" class="hub-inp" placeholder="z. B. Keller unter Wasser nach Starkregen, 3 Einsatzstellen">
        </div>
        <div>
          <label class="hub-lbl">Wetter / Pegel (optional)</label>
          <input type="text" id="set-sp-wetter" class="hub-inp" placeholder="z. B. 12 °C, Wind W 3 Bft">
        </div>
      </div>
    `;
  } else if (setupEinsatzArt === 'umzug') {
    spezifischHtml = `
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
        <div>
          <label class="hub-lbl">Postenbezug (Uhrzeit)</label>
          <input type="time" id="set-sp-t1" class="hub-inp" value="12:00">
        </div>
        <div>
          <label class="hub-lbl">Vollsperrung ab (Uhrzeit)</label>
          <input type="time" id="set-sp-t2" class="hub-inp" value="12:30">
        </div>
        <div>
          <label class="hub-lbl">Geplante Freigabe (Uhrzeit)</label>
          <input type="time" id="set-sp-t3" class="hub-inp" value="18:00">
        </div>
      </div>
    `;
  } else if (setupEinsatzArt === 'br') {
    spezifischHtml = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
        <div>
          <label class="hub-lbl">Bezeichnung des Bereitstellungsraums *</label>
          <input type="text" id="set-sp-brname" class="hub-inp" value="${escapeHubHtml(sys.brDefaults.defaultName)}">
        </div>
        <div>
          <label class="hub-lbl">Meldekopf / Zufahrt-Hinweis</label>
          <input type="text" id="set-sp-brzufahrt" class="hub-inp" placeholder="z. B. Zufahrt über Nordtor / Industriestraße">
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="hub-panel" style="border-top: 4px solid #10b981;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 10px; margin-bottom: 14px; flex-wrap: wrap; gap: 8px;">
        <h3 style="margin: 0; font-size: 16px; color: #34d399;">Neuen Einsatz einrichten (Pflicht- &amp; Kopfdaten)</h3>
        <button type="button" class="hub-btn hub-btn-primary" onclick="importFromDiveraIntoSetup()">
          Alarmdaten aus Divera 24/7 abrufen
        </button>
      </div>

      <!-- 1. EINSATZART WÄHLEN -->
      <div style="margin-bottom: 14px;">
        <label class="hub-lbl">1. Einsatzart auswählen (bestimmt die geöffnete Einsatzansicht) *</label>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
          <button type="button" class="hub-btn ${setupEinsatzArt === 'einsatz' ? 'hub-btn-primary' : 'hub-btn-ghost'}" onclick="changeSetupEinsatzArt('einsatz')">
            Realeinsatz / Technische Hilfe
          </button>
          <button type="button" class="hub-btn ${setupEinsatzArt === 'umzug' ? 'hub-btn-primary' : 'hub-btn-ghost'}" onclick="changeSetupEinsatzArt('umzug')">
            Umzug / Streckendienst
          </button>
          <button type="button" class="hub-btn ${setupEinsatzArt === 'br' ? 'hub-btn-primary' : 'hub-btn-ghost'}" onclick="changeSetupEinsatzArt('br')">
            Bereitstellungsraum (BR)
          </button>
        </div>
      </div>

      <!-- 2. BASISDATEN EINSATZ -->
      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 10px; margin-bottom: 12px;">
        <div>
          <label class="hub-lbl">Einsatzstichwort / Lagebezeichnung *</label>
          <input type="text" id="set-stichwort" class="hub-inp" placeholder="z. B. Hochwasser / TH-Einsturz / Winzerfestzug">
        </div>
        <div>
          <label class="hub-lbl">Einsatznummer / Aktenzeichen</label>
          <input type="text" id="set-nr" class="hub-inp" placeholder="z. B. E-2026-041">
        </div>
        <div>
          <label class="hub-lbl">Datum *</label>
          <input type="text" id="set-datum" class="hub-inp" value="${todayStr}">
        </div>
        <div>
          <label class="hub-lbl">Einsatzbeginn (Uhrzeit) *</label>
          <input type="time" id="set-zeit" class="hub-inp" value="${timeStr}">
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: 10px; align-items: end; margin-bottom: 14px;">
        <div>
          <label class="hub-lbl">Einsatzort / Adresse *</label>
          <input type="text" id="set-ort" class="hub-inp" placeholder="Straße, Hausnummer, Ort">
        </div>
        <div>
          <label class="hub-lbl">Breitengrad (Lat)</label>
          <input type="text" id="set-lat" class="hub-inp" value="${sys.standardLat}">
        </div>
        <div>
          <label class="hub-lbl">Längengrad (Lng)</label>
          <input type="text" id="set-lng" class="hub-inp" value="${sys.standardLng}">
        </div>
        <button type="button" class="hub-btn hub-btn-ghost" onclick="geocodeSetupAddress()">Koordinaten suchen</button>
      </div>

      <!-- 3. ALARMIERUNG -->
      <div style="background: var(--bg-main, #0b111e); border: 1px solid var(--border-color, #2a3b5c); border-radius: 6px; padding: 12px; margin-bottom: 14px;">
        <div style="font-size: 12px; font-weight: 800; color: #60a5fa; margin-bottom: 8px; text-transform: uppercase;">Alarmierungsdaten</div>
        <div style="display: grid; grid-template-columns: 1.2fr 0.7fr 1.8fr; gap: 10px;">
          <div>
            <label class="hub-lbl">Alarmiert von / durch *</label>
            <input type="text" id="set-alarm-durch" class="hub-inp" placeholder="z. B. ILS / Regionalstelle / Polizei">
          </div>
          <div>
            <label class="hub-lbl">Alarmzeit *</label>
            <input type="time" id="set-alarm-zeit" class="hub-inp" value="${timeStr}">
          </div>
          <div>
            <label class="hub-lbl">Alarmierte Einheiten / Kräfte *</label>
            <input type="text" id="set-alarm-einheiten" class="hub-inp" placeholder="z. B. ZTr, 1. B, FGr N, FGr WP">
          </div>
        </div>
      </div>

      <!-- 4. FÜHRUNGSPERSONAL -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px;">
        <div>
          <label class="hub-lbl">Führungsstelle *</label>
          <input type="text" id="set-fst" class="hub-inp" value="${escapeHubHtml(sys.einheitName)}">
        </div>
        <div>
          <label class="hub-lbl">Einsatzleiter (EL)</label>
          <input type="text" id="set-el" class="hub-inp" placeholder="Name EL">
        </div>
        <div>
          <label class="hub-lbl">Zugtruppführer (ZTrFü)</label>
          <input type="text" id="set-ztr" class="hub-inp" placeholder="Name ZTrFü">
        </div>
        <div>
          <label class="hub-lbl">ETB-Führer *</label>
          <input type="text" id="set-etb" class="hub-inp" placeholder="Name ETB-Führer">
        </div>
      </div>

      <!-- 5. EINSATZART-SPEZIFISCHE FELDER -->
      <div style="background: var(--bg-main, #0b111e); border: 1px solid var(--border-color, #2a3b5c); border-radius: 6px; padding: 12px; margin-bottom: 16px;">
        <div style="font-size: 12px; font-weight: 800; color: #fbbf24; margin-bottom: 8px; text-transform: uppercase;">Spezifische Vorgaben für diese Einsatzart</div>
        ${spezifischHtml}
      </div>

      <button type="button" class="hub-btn hub-btn-success" style="width: 100%; padding: 12px; font-size: 14px;" onclick="submitMissionSetup()">
        Einsatz starten &amp; Hauptansicht (ETB) öffnen
      </button>
    </div>
  `;
}

window.changeSetupEinsatzArt = function(art) {
  setupEinsatzArt = art;
  renderHubNeuerEinsatzTab();
};

window.geocodeSetupAddress = async function() {
  const ort = document.getElementById('set-ort')?.value.trim();
  if (!ort) return alert('Bitte zuerst einen Ort oder eine Adresse eingeben.');

  try {
    const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(ort)}&limit=1`);
    const data = await resp.json();
    if (data && data.length > 0) {
      document.getElementById('set-lat').value = parseFloat(data[0].lat).toFixed(5);
      document.getElementById('set-lng').value = parseFloat(data[0].lon).toFixed(5);
    } else {
      alert('Adresse nicht gefunden.');
    }
  } catch (e) {
    alert('Koordinatensuche im Offline-Modus nicht erreichbar.');
  }
};

window.importFromDiveraIntoSetup = async function() {
  const res = await fetchLatestDiveraAlarm();
  if (!res.success) {
    alert(res.message);
    return;
  }
  const d = res.data;
  if (document.getElementById('set-stichwort')) document.getElementById('set-stichwort').value = d.stichwort;
  if (document.getElementById('set-ort')) document.getElementById('set-ort').value = d.ort;
  if (document.getElementById('set-lat')) document.getElementById('set-lat').value = d.lat;
  if (document.getElementById('set-lng')) document.getElementById('set-lng').value = d.lng;
  if (document.getElementById('set-datum')) document.getElementById('set-datum').value = d.datum;
  if (document.getElementById('set-alarm-zeit')) document.getElementById('set-alarm-zeit').value = d.alarmZeit;
  if (document.getElementById('set-alarm-durch')) document.getElementById('set-alarm-durch').value = d.alarmDurch;
  if (document.getElementById('set-alarm-einheiten')) document.getElementById('set-alarm-einheiten').value = d.alarmEinheiten;
  alert('Aktuelle Alarmierung aus Divera 24/7 übernommen!');
};

window.submitMissionSetup = function() {
  const stichwort = document.getElementById('set-stichwort')?.value.trim();
  const ort = document.getElementById('set-ort')?.value.trim();
  if (!stichwort || !ort) {
    alert('Bitte mindestens Einsatzstichwort und Einsatzort angeben.');
    return;
  }

  let spezifisch = {};
  if (setupEinsatzArt === 'einsatz') {
    spezifisch = {
      lage: document.getElementById('set-sp-lage')?.value.trim() || '',
      wetter: document.getElementById('set-sp-wetter')?.value.trim() || ''
    };
  } else if (setupEinsatzArt === 'umzug') {
    spezifisch = {
      t1: document.getElementById('set-sp-t1')?.value || '12:00',
      t2: document.getElementById('set-sp-t2')?.value || '12:30',
      t3: document.getElementById('set-sp-t3')?.value || '18:00'
    };
  } else if (setupEinsatzArt === 'br') {
    spezifisch = {
      brName: document.getElementById('set-sp-brname')?.value.trim() || 'Bereitstellungsraum 1',
      zufahrt: document.getElementById('set-sp-brzufahrt')?.value.trim() || ''
    };
  }

  const created = createAndStartMission({
    einsatzArt: setupEinsatzArt,
    stichwort,
    einsatzNummer: document.getElementById('set-nr')?.value.trim() || '',
    datum: document.getElementById('set-datum')?.value.trim() || '',
    beginnZeit: document.getElementById('set-zeit')?.value.trim() || '',
    ort,
    lat: document.getElementById('set-lat')?.value,
    lng: document.getElementById('set-lng')?.value,
    alarmDurch: document.getElementById('set-alarm-durch')?.value.trim() || '',
    alarmZeit: document.getElementById('set-alarm-zeit')?.value.trim() || '',
    alarmEinheiten: document.getElementById('set-alarm-einheiten')?.value.trim() || '',
    fuehrungsstelle: document.getElementById('set-fst')?.value.trim() || '',
    einsatzleiter: document.getElementById('set-el')?.value.trim() || '',
    zugtruppfuehrer: document.getElementById('set-ztr')?.value.trim() || '',
    etbFuehrer: document.getElementById('set-etb')?.value.trim() || '',
    spezifisch
  });

  openModuleForMission(created);
};

// =========================================================================
// TAB 3: EINSTELLUNGEN (GLOBAL & MODUL-UNTERGRUPPEN)
// =========================================================================

function renderHubEinstellungenTab() {
  const container = document.getElementById('hub-content');
  if (!container) return;

  const sys = getSystemSettings();

  container.innerHTML = `
    <div style="display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 16px; align-items: start; width: 100%;">
      <!-- UNTERGRUPPEN-NAVIGATION -->
      <div class="hub-panel" style="display: flex; flex-direction: column; gap: 6px; padding: 12px;">
        <div style="font-size: 11px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; padding: 4px 8px;">Globale Einstellungen</div>
        <button type="button" class="hub-btn ${hubSettingsSubTab === 'system' ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="text-align:left;" onclick="switchSettingsSubTab('system')">
          System, Backup &amp; Updates
        </button>
        <button type="button" class="hub-btn ${hubSettingsSubTab === 'divera' ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="text-align:left;" onclick="switchSettingsSubTab('divera')">
          Schnittstelle: Divera 24/7
        </button>
        <button type="button" class="hub-btn ${hubSettingsSubTab === 'hotspot' ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="text-align:left;" onclick="switchSettingsSubTab('hotspot')">
          Hotspot-Sync &amp; Tablet
        </button>
        <button type="button" class="hub-btn ${hubSettingsSubTab === 'offline_maps' ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="text-align:left;" onclick="switchSettingsSubTab('offline_maps')">
          Offline-Karten (Gebiet laden)
        </button>
        <button type="button" class="hub-btn ${hubSettingsSubTab === 'license' ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="text-align:left;" onclick="switchSettingsSubTab('license')">
          Lizenz &amp; Aktivierung
        </button>

        <div style="font-size: 11px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; padding: 10px 8px 4px 8px;">Modul-Voreinstellungen</div>
        <button type="button" class="hub-btn ${hubSettingsSubTab === 'kontakte' ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="text-align:left;" onclick="switchSettingsSubTab('kontakte')">
          Kontakt-Stammverzeichnis
        </button>
        <button type="button" class="hub-btn ${hubSettingsSubTab === 'agt_br' ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="text-align:left;" onclick="switchSettingsSubTab('agt_br')">
          Atemschutz (AGT) &amp; BR
        </button>
      </div>

      <!-- RECHTER EINSTELLUNGSBEREICH -->
      <div class="hub-panel" id="hub-settings-detail" style="width: 100%; min-width: 0; box-sizing: border-box;"></div>
    </div>
  `;

  const detail = document.getElementById('hub-settings-detail');
  if (!detail) return;

  if (hubSettingsSubTab === 'system') {
    detail.innerHTML = `
      <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Globale System-Einstellungen, Datensicherung &amp; Updates</h3>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
        <div>
          <label class="hub-lbl">Eigene Einheit / Standard-Führungsstelle</label>
          <input type="text" id="cfg-sys-einheit" class="hub-inp" value="${escapeHubHtml(sys.einheitName)}">
        </div>
        <div>
          <label class="hub-lbl">Eigener Standard-Funkrufname</label>
          <input type="text" id="cfg-sys-funk" class="hub-inp" value="${escapeHubHtml(sys.defaultFunkrufname)}">
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px;">
        <div>
          <label class="hub-lbl">Standard-Kartenmitte Breitengrad (Lat)</label>
          <input type="text" id="cfg-sys-lat" class="hub-inp" value="${sys.standardLat}">
        </div>
        <div>
          <label class="hub-lbl">Standard-Kartenmitte Längengrad (Lng)</label>
          <input type="text" id="cfg-sys-lng" class="hub-inp" value="${sys.standardLng}">
        </div>
      </div>

      <button type="button" class="hub-btn hub-btn-success" style="margin-bottom: 18px;" onclick="saveGeneralSystemSettings()">
        Stammdaten speichern
      </button>

      <hr style="border:0; border-top:1px solid var(--border-color); margin: 14px 0;">

      <h4 style="margin: 0 0 10px 0; color: #e2e8f0; font-size: 13.5px;">Datensicherung, Updates &amp; System-Reset</h4>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="hub-btn hub-btn-primary" onclick="exportCompleteSystemData()">Gesamtexport (JSON-Backup)</button>
        <button type="button" class="hub-btn hub-btn-ghost" onclick="triggerImportFileInput()">Gesamtimport</button>
        <button type="button" class="hub-btn hub-btn-ghost" id="btn-update-check" onclick="startUpdateFlow()">Nach App-Updates suchen</button>
        <button type="button" class="hub-btn hub-btn-danger" onclick="resetWholeApp()">System komplett zurücksetzen (mit ETB-Archiv)</button>
      </div>
    `;
  } else if (hubSettingsSubTab === 'divera') {
    detail.innerHTML = `
      <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Schnittstelle: Divera 24/7 Alarm-Übernahme</h3>
      <p style="font-size: 12.5px; color: var(--text-muted); line-height: 1.6;">
        Hinterlege hier deinen Divera 24/7 API-Zugriffsschlüssel (Einheits- oder Benutzer-Key). Beim Anlegen eines neuen Einsatzes können Stichwort, Adresse, Koordinaten und Alarmzeit dann per Klick übernommen werden.
      </p>

      <div style="display: flex; flex-direction: column; gap: 10px; max-width: 560px;">
        <div>
          <label class="hub-lbl">Divera 24/7 API-Key (Accesskey)</label>
          <input type="password" id="cfg-divera-key" class="hub-inp" value="${escapeHubHtml(sys.divera.apiKey)}" placeholder="API-Schlüssel hier einfügen...">
        </div>
        <div>
          <label class="hub-lbl">API-Endpunkt URL</label>
          <input type="text" id="cfg-divera-url" class="hub-inp" value="${escapeHubHtml(sys.divera.baseUrl)}">
        </div>
        <div style="display: flex; gap: 8px;">
          <button type="button" class="hub-btn hub-btn-success" onclick="saveDiveraSettings()">Divera-Einstellungen speichern</button>
          <button type="button" class="hub-btn hub-btn-primary" onclick="testDiveraConnection()">Verbindung testen</button>
        </div>
      </div>
    `;
  } else if (hubSettingsSubTab === 'kontakte') {
    const stamm = JSON.parse(localStorage.getItem('thw_kontakte_stamm_v1') || '[]');
    detail.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        <h3 style="margin:0; color:#60a5fa; font-size:15px;">Kontakt-Stammverzeichnis (${stamm.length} dauerhafte Kontakte)</h3>
        <button type="button" class="hub-btn hub-btn-primary" onclick="window.location.href='fachmodule/kontakt/kontakt.html'">Stammverzeichnis öffnen &amp; bearbeiten</button>
      </div>
      <p style="font-size: 12.5px; color: var(--text-muted); line-height: 1.6;">
        Kontakte im Stammverzeichnis (z. B. Ortsverband, Regionalstelle, Leitstelle, Bauhof, Stadtwerke) bleiben über alle Einsätze hinweg und auch beim System-Reset dauerhaft gespeichert.
      </p>
    `;
  } else if (hubSettingsSubTab === 'agt_br') {
    detail.innerHTML = `
      <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Voreinstellungen für Atemschutz (AGT) &amp; Bereitstellungsraum (BR)</h3>

      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 14px;">
        <div>
          <label class="hub-lbl">Standard volle 300-bar-Flaschen</label>
          <input type="number" id="cfg-agt-flaschen" class="hub-inp" value="${sys.agtDefaults.flaschenVoll}">
        </div>
        <div>
          <label class="hub-lbl">Standard PA-Geräte</label>
          <input type="number" id="cfg-agt-pa" class="hub-inp" value="${sys.agtDefaults.paGeraete}">
        </div>
        <div>
          <label class="hub-lbl">Standard Vollmasken</label>
          <input type="number" id="cfg-agt-masken" class="hub-inp" value="${sys.agtDefaults.vollmasken}">
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px;">
        <div>
          <label class="hub-lbl">Standard-Bezeichnung Bereitstellungsraum</label>
          <input type="text" id="cfg-br-name" class="hub-inp" value="${escapeHubHtml(sys.brDefaults.defaultName)}">
        </div>
        <div>
          <label class="hub-lbl">Regenerationszeit nach AGT-Einsatz (Min.)</label>
          <input type="number" id="cfg-agt-regen" class="hub-inp" value="${sys.agtDefaults.regenerationMin}">
        </div>
      </div>

      <button type="button" class="hub-btn hub-btn-success" onclick="saveModuleDefaultsSettings()">Modul-Voreinstellungen speichern</button>
    `;
  } else if (hubSettingsSubTab === 'hotspot') {
    const missions = typeof getMissionsIndex === 'function' ? getMissionsIndex() : [];
    const activeId = typeof getActiveMissionId === 'function' ? getActiveMissionId() : '';

    detail.innerHTML = `
      <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Offline-Hotspot &amp; Tablet-Synchronisation</h3>
      <p style="font-size: 12.5px; color: var(--text-muted); line-height: 1.6;">
        Wähle zuerst aus, welcher Einsatz für die Tablets freigegeben werden soll, und schalte dann den Hotspot-Server ein. Dabei wird automatisch eine neue 4-stellige Zufalls-PIN erzeugt.
      </p>

      <div style="margin-bottom: 12px; max-width: 520px;">
        <label class="hub-lbl">1. Einsatz für verbundene Tablets auswählen *</label>
        <select id="hotspot-target-mission" class="hub-inp">
          ${missions.filter(m => !m.archived).length === 0
            ? `<option value="">-- Kein offener Einsatz verfügbar (archivierte Einsätze sind schreibgeschützt) --</option>`
            : missions.filter(m => !m.archived).map(m => `<option value="${m.id}" ${m.id === activeId ? 'selected' : ''}>${escapeHubHtml(m.stichwort)} (${escapeHubHtml(m.ort)} – ${m.einsatzArt.toUpperCase()})</option>`).join('')
          }
        </select>
      </div>

      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px;">
        <button type="button" class="hub-btn hub-btn-success" onclick="toggleHotspotServerFromHub(true)">2. Hotspot-Server EINSCHALTEN</button>
        <button type="button" class="hub-btn hub-btn-danger" onclick="toggleHotspotServerFromHub(false)">Hotspot-Server AUSSCHALTEN</button>
        <button type="button" class="hub-btn hub-btn-primary" onclick="toggleHotspotChatModal()">Einsatz-Kurzchat öffnen</button>
      </div>

      <div id="hotspot-server-status-box" style="background: var(--bg-main, #0b111e); border: 1px solid var(--border-color); border-radius: 8px; padding: 14px;">
        Status wird geladen...
      </div>
    `;
    refreshHotspotStatusBox();
  } else if (hubSettingsSubTab === 'offline_maps') {
  const sys = getSystemSettings();
  const active = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
  const defLat = active ? active.lat : sys.standardLat;
  const defLng = active ? active.lng : sys.standardLng;
  const defOrt = active ? active.ort : '';

  detail.innerHTML = `
    <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Offline-Kartenkacheln für Einsatzgebiet vorladen</h3>
    <p style="font-size: 12.5px; color: var(--text-muted); line-height: 1.6;">
      Lädt Straßenkarte und optional Satellitenbilder (Zoomstufe 13–17) dauerhaft auf diesen Laptop herunter. Alle im Hotspot verbundenen Tablets beziehen die Kartenkacheln anschließend komplett ohne Internet direkt von diesem Rechner.
    </p>

    <div id="offline-tiles-stats" style="background: var(--bg-main, #0b111e); border: 1px solid var(--border-color); border-radius: 6px; padding: 10px 12px; margin-bottom: 14px; font-size: 12.5px;">
      Cache-Statistik wird geladen...
    </div>

    <div style="display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: 8px; align-items: end; margin-bottom: 12px;">
      <div>
        <label class="hub-lbl">Ort / Adresse suchen</label>
        <input type="text" id="tile-dl-ort" class="hub-inp" value="${escapeHubHtml(defOrt)}" placeholder="z. B. Neustadt an der Weinstraße">
      </div>
      <div>
        <label class="hub-lbl">Breitengrad (Lat)</label>
        <input type="text" id="tile-dl-lat" class="hub-inp" value="${defLat}">
      </div>
      <div>
        <label class="hub-lbl">Längengrad (Lng)</label>
        <input type="text" id="tile-dl-lng" class="hub-inp" value="${defLng}">
      </div>
      <button type="button" class="hub-btn hub-btn-ghost" onclick="geocodeTileDownloadAddress()">Koordinaten holen</button>
    </div>

    <div style="display: flex; gap: 14px; align-items: center; flex-wrap: wrap; margin-bottom: 14px;">
      <div>
        <label class="hub-lbl">Umkreis / Radius</label>
        <select id="tile-dl-radius" class="hub-inp" style="width: 180px;">
          <option value="2">2 km Umkreis (Ortskern)</option>
          <option value="4" selected>4 km Umkreis (Stadtgebiet)</option>
          <option value="8">8 km Umkreis (Landkreis-Ausschnitt)</option>
        </select>
      </div>
      <label style="display: flex; align-items: center; gap: 6px; font-size: 12.5px; margin-top: 16px; cursor: pointer;">
        <input type="checkbox" id="tile-dl-sat" checked>
        Auch Satellitenbilder für den Bereitstellungsraum (BR) laden
      </label>
    </div>

    <div id="tile-dl-progress-wrap" style="display: none; background: var(--bg-main); border: 1px solid #3b82f6; border-radius: 6px; padding: 10px; margin-bottom: 12px;">
      <div id="tile-dl-progress-text" style="font-size: 12px; font-weight: 700; color: #93c5fd; margin-bottom: 6px;">Download läuft...</div>
      <div style="width: 100%; height: 10px; background: #1e293b; border-radius: 5px; overflow: hidden;">
        <div id="tile-dl-progress-bar" style="width: 0%; height: 100%; background: #10b981; transition: width 0.2s;"></div>
      </div>
    </div>

    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
      <button type="button" class="hub-btn hub-btn-success" id="btn-start-tile-dl" onclick="startOfflineTileAreaDownload()">Kartengebiet jetzt offline sichern</button>
      <button type="button" class="hub-btn hub-btn-danger" onclick="clearOfflineTileCacheFromHub()">Kachel-Cache leeren</button>
    </div>
  `;
  refreshOfflineTileStats();
  } else if (hubSettingsSubTab === 'license') {
    detail.innerHTML = `<div id="hub-license-panel">Lade Lizenzinformationen...</div>`;
    renderLicenseAndAdminSettings();
  }
}

window.switchSettingsSubTab = function(sub) {
  hubSettingsSubTab = sub;
  renderHubEinstellungenTab();
};

window.saveGeneralSystemSettings = function() {
  const sys = getSystemSettings();
  sys.einheitName = document.getElementById('cfg-sys-einheit')?.value.trim() || sys.einheitName;
  sys.defaultFunkrufname = document.getElementById('cfg-sys-funk')?.value.trim() || sys.defaultFunkrufname;
  sys.standardLat = parseFloat(document.getElementById('cfg-sys-lat')?.value) || sys.standardLat;
  sys.standardLng = parseFloat(document.getElementById('cfg-sys-lng')?.value) || sys.standardLng;
  saveSystemSettings(sys);
  alert('System-Stammdaten gespeichert.');
};

window.saveDiveraSettings = function() {
  const sys = getSystemSettings();
  sys.divera.apiKey = document.getElementById('cfg-divera-key')?.value.trim() || '';
  sys.divera.baseUrl = document.getElementById('cfg-divera-url')?.value.trim() || sys.divera.baseUrl;
  saveSystemSettings(sys);
  alert('Divera 24/7 Einstellungen gespeichert.');
};

window.testDiveraConnection = async function() {
  const res = await fetchLatestDiveraAlarm();
  alert(res.success ? `Verbindung erfolgreich! Letzter Alarm: ${res.data.stichwort} (${res.data.ort})` : res.message);
};

window.saveModuleDefaultsSettings = function() {
  const sys = getSystemSettings();
  sys.agtDefaults.flaschenVoll = parseInt(document.getElementById('cfg-agt-flaschen')?.value, 10) || 16;
  sys.agtDefaults.paGeraete = parseInt(document.getElementById('cfg-agt-pa')?.value, 10) || 8;
  sys.agtDefaults.vollmasken = parseInt(document.getElementById('cfg-agt-masken')?.value, 10) || 12;
  sys.agtDefaults.regenerationMin = parseInt(document.getElementById('cfg-agt-regen')?.value, 10) || 30;
  sys.brDefaults.defaultName = document.getElementById('cfg-br-name')?.value.trim() || 'Bereitstellungsraum 1';
  saveSystemSettings(sys);
  alert('Modul-Voreinstellungen gespeichert.');
};

function escapeHubHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

let hotspotPollTimer = null;
let lastHotspotStatusSignature = '';

function ensureHotspotPollingActive() {
  if (hotspotPollTimer) clearInterval(hotspotPollTimer);
  hotspotPollTimer = setInterval(() => {
    if (hubMainTab === 'einstellungen' && hubSettingsSubTab === 'hotspot') {
      refreshHotspotStatusBox(false);
    }
  }, 2000);
}

window.toggleHotspotServerFromHub = async function(enable) {
  if (!window.electronAPI || !window.electronAPI.syncStartServer) {
    alert('Hotspot-Server steht nur in der Desktop-Anwendung (Electron) zur Verfügung.');
    return;
  }
  try {
    if (enable) {
      const selectedMissionId = document.getElementById('hotspot-target-mission')?.value || getActiveMissionId();
      const missions = typeof getMissionsIndex === 'function' ? getMissionsIndex() : [];
      const selectedMission = missions.find(m => m.id === selectedMissionId) || null;
      let initialPayload = {};
      if (selectedMissionId) {
        loadMissionIntoWorkspace(selectedMissionId);
        initialPayload = typeof buildSyncPayloadForMission === 'function'
          ? buildSyncPayloadForMission(selectedMissionId)
          : (typeof collectLocalSyncPayload === 'function' ? collectLocalSyncPayload() : {});
      } else if (typeof collectLocalSyncPayload === 'function') {
        initialPayload = collectLocalSyncPayload();
      }

      const startRes = await window.electronAPI.syncStartServer({
        port: 8080,
        initialPayload,
        missionId: selectedMissionId || '',
        missionTitle: selectedMission ? selectedMission.stichwort : ''
      });
      if (startRes && startRes.success === false) {
        alert('Hotspot-Server konnte nicht gestartet werden:\n' + (startRes.error || 'Unbekannter Fehler'));
        return;
      }
      ensureHotspotPollingActive();
    } else {
      if (hotspotPollTimer) {
        clearInterval(hotspotPollTimer);
        hotspotPollTimer = null;
      }
      await window.electronAPI.syncStopServer();
    }
    lastHotspotStatusSignature = '';
    await refreshHotspotStatusBox(true);
  } catch (err) {
    alert('Fehler beim Schalten des Hotspot-Servers: ' + err.message);
  }
};

// Rollenwechsel setzt sinnvolle Standard-Rechte (Bearbeiter hakt alle Schreibrechte an!)
window.updateConnectedTabletRole = async function(clientId) {
  if (!window.electronAPI || !window.electronAPI.syncUpdateClient) return;
  const role = document.getElementById(`tab-role-${clientId}`)?.value || 'viewer';
  await window.electronAPI.syncUpdateClient({ clientId, role });
  lastHotspotStatusSignature = '';
  await refreshHotspotStatusBox(true);
};

// Einzelne Rechte-Checkboxen ändern
window.updateConnectedTabletPermissions = async function(clientId) {
  if (!window.electronAPI || !window.electronAPI.syncUpdateClient) return;
  const role = document.getElementById(`tab-role-${clientId}`)?.value || 'viewer';
  const perms = {
    viewEtb:      !!document.getElementById(`perm-${clientId}-viewEtb`)?.checked,
    editEtb:      !!document.getElementById(`perm-${clientId}-editEtb`)?.checked,
    viewMap:      !!document.getElementById(`perm-${clientId}-viewMap`)?.checked,
    editMap:      !!document.getElementById(`perm-${clientId}-editMap`)?.checked,
    viewUnits:    !!document.getElementById(`perm-${clientId}-viewUnits`)?.checked,
    editUnits:    !!document.getElementById(`perm-${clientId}-editUnits`)?.checked,
    viewKontakte: !!document.getElementById(`perm-${clientId}-viewKontakte`)?.checked,
    editKontakte: !!document.getElementById(`perm-${clientId}-editKontakte`)?.checked,
    viewAgt:      !!document.getElementById(`perm-${clientId}-viewAgt`)?.checked,
    editAgt:      !!document.getElementById(`perm-${clientId}-editAgt`)?.checked,
    useChat:      !!document.getElementById(`perm-${clientId}-useChat`)?.checked
  };
  await window.electronAPI.syncUpdateClient({ clientId, role, perms });
  lastHotspotStatusSignature = '';
  await refreshHotspotStatusBox(true);
};

window.removeConnectedTablet = async function(clientId, name) {
  if (!window.electronAPI || !window.electronAPI.syncRemoveClient) return;
  if (!confirm(`Gerät "${name}" aus der Liste entfernen (hebt ggf. auch dessen Sperre auf)?`)) return;
  await window.electronAPI.syncRemoveClient({ clientId });
  lastHotspotStatusSignature = '';
  await refreshHotspotStatusBox(true);
};

window.refreshHotspotStatusBox = async function(forceRender = true) {
  const box = document.getElementById('hotspot-server-status-box');
  if (!box) return;
  if (!window.electronAPI || !window.electronAPI.syncGetStatus) {
    box.innerHTML = `<span style="color:#fbbf24;">Du bist über den Tablet-Browser verbunden.</span>`;
    return;
  }

  // Wenn der Bediener gerade ein Dropdown im Status-Kasten offen hat, automatisches Neuzeichnen überspringen!
  if (!forceRender && document.activeElement && box.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') {
    return;
  }

  const st = await window.electronAPI.syncGetStatus();
  if (st.running && !hotspotPollTimer) {
    ensureHotspotPollingActive();
  }

  const sig = JSON.stringify({
    running: st.running,
    pin: st.pin,
    port: st.port,
    missionTitle: st.missionTitle,
    urls: (st.urls || []).map(u => u.url),
    clients: (st.clients || []).map(c => ({ id: c.id, name: c.deviceName, ip: c.ip, role: c.role, online: c.online, perms: c.perms }))
  });
  if (!forceRender && sig === lastHotspotStatusSignature) {
    return;
  }
  lastHotspotStatusSignature = sig;

  if (!st.running) {
    box.innerHTML = `<strong style="color:#f87171;">Server ist AUSGESCHALTET.</strong><br><span style="font-size:12px; color:#94a3b8;">Beim Einschalten wird automatisch eine neue 4-stellige Zufalls-PIN erzeugt.</span>`;
    return;
  }

  const primaryUrl = (st.urls && st.urls.length > 0) ? st.urls[0].url : `http://192.168.137.1:${st.port}`;
  const qrTargetUrl = `${primaryUrl}/?pin=${st.pin}`;
  const urlList = (st.urls || []).map(u => `<div><strong>${escapeHubHtml(u.url)}</strong> <span style="color:#94a3b8;">(${escapeHubHtml(u.adapter)})</span></div>`).join('');

  const clients = st.clients || [];
  const clientsHtml = clients.length === 0
    ? `<div style="font-size:12px; color:#94a3b8; padding:10px 0;">Noch kein Tablet angemeldet. QR-Code mit dem Tablet scannen oder IP im Browser öffnen.</div>`
    : clients.map(c => {
        const p = c.perms || {};
        const statusDot = c.role === 'blocked'
          ? `<span style="color:#f87171; font-size:11px; font-weight:700;">[GESPERRT]</span>`
          : (c.online
              ? `<span style="color:#34d399; font-size:11px; font-weight:700;">● Online</span>`
              : `<span style="color:#fbbf24; font-size:11px; font-weight:700;">○ Offline / Funkloch</span>`);
        const isViewerOrBlocked = c.role !== 'editor';
        return `
          <div style="background:#131c2e; border:1px solid ${c.role === 'blocked' ? '#ef4444' : '#2a3b5c'}; border-radius:6px; padding:10px; margin-top:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <div>
                <strong style="color:#f8fafc; font-size:13.5px;">${escapeHubHtml(c.deviceName)}</strong>
                <span style="font-size:11px; color:#94a3b8; margin-left:6px;">(${escapeHubHtml(c.ip || 'IP unbekannt')})</span>
                <span style="margin-left:6px;">${statusDot}</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <label style="font-size:11px; color:#94a3b8;">Rolle:</label>
                <select id="tab-role-${c.id}" class="hub-inp" style="width:auto; padding:4px 8px;" onchange="updateConnectedTabletRole('${c.id}')">
                  <option value="viewer" ${c.role === 'viewer' ? 'selected' : ''}>Betrachter (Nur Lesen)</option>
                  <option value="editor" ${c.role === 'editor' ? 'selected' : ''}>Bearbeiter (Lesen &amp; Schreiben)</option>
                  <option value="blocked" ${c.role === 'blocked' ? 'selected' : ''}>Gesperrt</option>
                </select>
                <button type="button" class="hub-btn hub-btn-danger" style="padding:4px 8px; font-size:11px;" onclick="removeConnectedTablet('${c.id}', '${escapeHubHtml(c.deviceName)}')" title="Gerät entfernen">Entfernen</button>
              </div>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:6px; font-size:11.5px; color:#cbd5e1;">
              <label><input type="checkbox" id="perm-${c.id}-viewEtb" ${p.viewEtb !== false ? 'checked' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> ETB sehen</label>
              <label style="${isViewerOrBlocked ? 'opacity:0.5;' : ''}"><input type="checkbox" id="perm-${c.id}-editEtb" ${p.editEtb ? 'checked' : ''} ${isViewerOrBlocked ? 'disabled' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> ETB schreiben</label>
              <label><input type="checkbox" id="perm-${c.id}-viewMap" ${p.viewMap !== false ? 'checked' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Karte sehen</label>
              <label style="${isViewerOrBlocked ? 'opacity:0.5;' : ''}"><input type="checkbox" id="perm-${c.id}-editMap" ${p.editMap ? 'checked' : ''} ${isViewerOrBlocked ? 'disabled' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Karte &amp; Pins bearbeiten</label>
              <label><input type="checkbox" id="perm-${c.id}-viewUnits" ${p.viewUnits !== false ? 'checked' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Kräfte / BR sehen</label>
              <label style="${isViewerOrBlocked ? 'opacity:0.5;' : ''}"><input type="checkbox" id="perm-${c.id}-editUnits" ${p.editUnits ? 'checked' : ''} ${isViewerOrBlocked ? 'disabled' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Kräfte / BR ändern</label>
              <label><input type="checkbox" id="perm-${c.id}-viewKontakte" ${p.viewKontakte !== false ? 'checked' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Kontakte &amp; Funkplan sehen</label>
              <label style="${isViewerOrBlocked ? 'opacity:0.5;' : ''}"><input type="checkbox" id="perm-${c.id}-editKontakte" ${p.editKontakte ? 'checked' : ''} ${isViewerOrBlocked ? 'disabled' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Kontakte &amp; Funkplan ändern</label>
              <label><input type="checkbox" id="perm-${c.id}-viewAgt" ${p.viewAgt !== false ? 'checked' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Atemschutz (ASÜ) sehen</label>
              <label style="${isViewerOrBlocked ? 'opacity:0.5;' : ''}"><input type="checkbox" id="perm-${c.id}-editAgt" ${p.editAgt ? 'checked' : ''} ${isViewerOrBlocked ? 'disabled' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Atemschutz (ASÜ) ändern</label>
              <label><input type="checkbox" id="perm-${c.id}-useChat" ${p.useChat !== false ? 'checked' : ''} onchange="updateConnectedTabletPermissions('${c.id}')"> Kurzchat nutzen</label>
            </div>
          </div>
        `;
      }).join('');

  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; border-bottom:1px solid #20304c; padding-bottom:12px;">
      <div>
        <div style="color:#34d399; font-weight:800; font-size:14px;">HOTSPOT-SERVER AKTIV (Port ${st.port})${st.missionTitle ? ` · ${escapeHubHtml(st.missionTitle)}` : ''}</div>
        <div style="margin-top:6px; font-size:12.5px;">Browser-Adresse im Hotspot:<br>${urlList || primaryUrl}</div>
        <div style="margin-top:6px; font-size:11.5px; color:#93c5fd;">QR-Link (inkl. Auto-PIN): <code>${escapeHubHtml(qrTargetUrl)}</code></div>
      </div>
      <div style="display:flex; align-items:center; gap:12px;">
        <div id="hotspot-qr-container" style="background:#fff; padding:6px; border-radius:6px;"></div>
        <div style="background:#003399; color:#fff; padding:12px 18px; border-radius:8px; text-align:center;">
          <div style="font-size:10.5px; text-transform:uppercase; letter-spacing:1px;">Zufalls-PIN</div>
          <div style="font-size:28px; font-weight:900; letter-spacing:4px;">${escapeHubHtml(st.pin)}</div>
        </div>
      </div>
    </div>

    <div style="margin-top:10px;">
      <div style="font-size:12px; font-weight:800; color:#60a5fa; text-transform:uppercase;">Angemeldete Tablets &amp; Rechteverwaltung (${clients.length})</div>
      ${clientsHtml}
    </div>
  `;

  if (typeof QRCode !== 'undefined') {
    const qrEl = document.getElementById('hotspot-qr-container');
    if (qrEl) {
      new QRCode(qrEl, {
        text: qrTargetUrl,
        width: 112,
        height: 112
      });
    }
  }
};

window.refreshOfflineTileStats = async function() {
  const box = document.getElementById('offline-tiles-stats');
  if (!box || !window.electronAPI || !window.electronAPI.tilesGetStats) return;
  const st = await window.electronAPI.tilesGetStats();
  box.innerHTML = `Gespeicherte Offline-Kacheln: <strong>${st.count} Kacheln (${st.sizeMb} MB)</strong> &nbsp;|&nbsp; Speicherort: <code>${escapeHubHtml(st.dir)}</code>`;
};

window.geocodeTileDownloadAddress = async function() {
  const q = document.getElementById('tile-dl-ort')?.value.trim();
  if (!q) return;
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`);
    const d = await r.json();
    if (d && d.length > 0) {
      document.getElementById('tile-dl-lat').value = parseFloat(d[0].lat).toFixed(5);
      document.getElementById('tile-dl-lng').value = parseFloat(d[0].lon).toFixed(5);
    }
  } catch (e) {
    alert('Adresssuche nur mit aktiver Internetverbindung möglich.');
  }
};

window.startOfflineTileAreaDownload = async function() {
  if (!window.electronAPI || !window.electronAPI.tilesDownloadArea) return;
  const lat = document.getElementById('tile-dl-lat')?.value;
  const lng = document.getElementById('tile-dl-lng')?.value;
  const radiusKm = document.getElementById('tile-dl-radius')?.value || 4;
  const includeSat = !!document.getElementById('tile-dl-sat')?.checked;

  const btn = document.getElementById('btn-start-tile-dl');
  const wrap = document.getElementById('tile-dl-progress-wrap');
  const txt = document.getElementById('tile-dl-progress-text');
  const bar = document.getElementById('tile-dl-progress-bar');

  if (btn) btn.disabled = true;
  if (wrap) wrap.style.display = 'block';
  if (txt) txt.innerText = 'Berechne Kartenkacheln und starte Download...';

  window.electronAPI.onTilesDownloadProgress((p) => {
    const pct = p.total > 0 ? Math.round((p.done / p.total) * 100) : 0;
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.innerText = `Fortschritt: ${p.done} / ${p.total} Kacheln (${pct} %) – ${p.downloaded} neu heruntergeladen${p.failed ? ` (${p.failed} Fehler)` : ''}`;
  });

  const res = await window.electronAPI.tilesDownloadArea({ lat, lng, radiusKm, includeSat });
  if (btn) btn.disabled = false;
  if (res && res.success) {
    if (txt) txt.innerText = `Fertig! ${res.total} Kacheln für das Einsatzgebiet stehen ab sofort komplett offline bereit.`;
    refreshOfflineTileStats();
  } else if (res && res.error) {
    if (txt) txt.innerText = 'Fehler: ' + res.error;
  }
};

window.clearOfflineTileCacheFromHub = async function() {
  if (!confirm('Alle gespeicherten Offline-Kartenkacheln löschen?')) return;
  await window.electronAPI.tilesClearCache();
  refreshOfflineTileStats();
};

document.addEventListener('DOMContentLoaded', initHub);


// =========================================================================
// EINSTELLUNGEN -> LIZENZ & AKTIVIERUNG (REINE KUNDENANSICHT + SYNC-DIAGNOSE)
// =========================================================================

window.renderLicenseAndAdminSettings = async function() {
  const box = document.getElementById('hub-license-panel');
  if (!box) return;
  if (!window.electronAPI || !window.electronAPI.licenseGetStatus) {
    box.innerHTML = `<span style="color:#fbbf24;">Lizenzverwaltung ist nur auf dem Host-Laptop (Windows-Anwendung) verfügbar. Tablets erben die Host-Lizenz automatisch.</span>`;
    return;
  }

  const st = await window.electronAPI.licenseGetStatus();
  const lic = st.license || {};
  const cfg = st.tierConfig || {};
  const sync = st.remoteSync || {};
  const regCounts = st.registryCounts || { revoked: 0, overrides: 0 };

  const statusColor = st.status === 'grace' ? '#f59e0b' : (st.valid ? '#34d399' : '#f87171');
  const statusText = st.status === 'grace'
    ? `KULANZZEIT (${st.graceDaysLeft} Tage verbleibend)`
    : (st.valid ? 'AKTIV & GÜLTIG' : 'UNGÜLTIG');

  const regStand = st.registryUpdatedAt
    ? new Date(st.registryUpdatedAt).toLocaleString('de-DE')
    : 'Noch keine Registry lokal gecacht';
  const syncTimeStr = sync.at ? new Date(sync.at).toLocaleTimeString('de-DE') + ' Uhr' : 'Noch nicht geprüft';
  const syncColor = !sync.attempted ? '#94a3b8' : (sync.success ? '#34d399' : '#f87171');
  const syncSummary = !sync.attempted
    ? 'Noch kein Abgleich erfolgt'
    : (sync.success
        ? `Erfolgreich (${escapeHubHtml(sync.source || 'GitHub')}, ${syncTimeStr})`
        : `Fehlgeschlagen (${syncTimeStr}): ${escapeHubHtml(sync.reason || 'Unbekannt')}`);

  const pubWarnHtml = (!st.publicKeyEmbedded && st.publicKeyReady) ? `
    <div style="background:rgba(245,158,11,0.14); border:1px solid #f59e0b; color:#fde68a; border-radius:6px; padding:9px 12px; margin-bottom:12px; font-size:12px;">
      <strong>Entwicklungs-Hinweis:</strong> Der Public Key wird aktuell aus <code>tools/keys/public.pem</code> gelesen. Führe vor dem Bauen der Kunden-EXE einmal <code>node tools/license-manager.js sync-pubkey</code> aus.
    </div>
  ` : '';

  const simHtml = st.isAdmin ? `
    <div style="background:rgba(168,85,247,0.1); border:1px solid #a855f7; border-radius:6px; padding:10px 12px; margin-top:12px;">
      <div style="font-size:12px; font-weight:700; color:#e9d5ff; margin-bottom:6px;">
        ADMIN-Master-Lizenz aktiv – Kundenstufe lokal testen:
      </div>
      <div style="font-size:11.5px; color:#d8b4fe; margin-bottom:8px;">
        Hinweis: Deine ADMIN-Master-Lizenz ignoriert Fern-Sperren und Ablaufdaten aus GitHub absichtlich. Um eine Sperre oder Datumsänderung aus dem Admin-Portal zu testen, aktiviere kurz eine normale Kunden-Lizenz (z. B. SINGLE_PRO).
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        ${[
          ['ADMIN', 'Admin (Vollzugriff)'],
          ['SINGLE_BASIC', 'Test: Einzelplatz Basis'],
          ['SINGLE_PRO', 'Test: Einzelplatz Pro'],
          ['OV_UNLIMITED', 'Test: OV-Lizenz']
        ].map(([tid, tlbl]) => {
          const activeSim = (st.simulatedTier || 'ADMIN') === tid;
          return `<button type="button" class="hub-btn ${activeSim ? 'hub-btn-primary' : 'hub-btn-ghost'}" style="padding:5px 10px; font-size:11.5px;" onclick="adminSimulateTier('${tid}')">${tlbl}</button>`;
        }).join('')}
      </div>
    </div>
  ` : '';

  box.innerHTML = `
    <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Lizenzstatus &amp; Geräteaktivierung</h3>
    ${pubWarnHtml}
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-bottom:14px;">
      <div style="background:#0b111e; border:1px solid #2a3b5c; border-left:4px solid ${statusColor}; border-radius:6px; padding:10px 12px;">
        <div class="hub-lbl">Status</div>
        <div style="font-size:14px; font-weight:800; color:${statusColor};">${statusText}</div>
      </div>
      <div style="background:#0b111e; border:1px solid #2a3b5c; border-radius:6px; padding:10px 12px;">
        <div class="hub-lbl">Lizenznehmer</div>
        <div style="font-size:14px; font-weight:700; color:#f8fafc;">${escapeHubHtml(lic.licensee || '-')}</div>
      </div>
      <div style="background:#0b111e; border:1px solid #2a3b5c; border-radius:6px; padding:10px 12px;">
        <div class="hub-lbl">Lizenztyp &amp; Tablets</div>
        <div style="font-size:13.5px; font-weight:700; color:#93c5fd;">${escapeHubHtml(cfg.label || st.effectiveTier || '-')} (max. ${cfg.maxTablets >= 999 ? 'unbegrenzt' : cfg.maxTablets} Tablets)</div>
      </div>
      <div style="background:#0b111e; border:1px solid #2a3b5c; border-radius:6px; padding:10px 12px;">
        <div class="hub-lbl">Gültig bis / Lizenz-ID</div>
        <div style="font-size:13px; font-weight:700; color:#f8fafc;">${escapeHubHtml(lic.expires === 'NEVER' ? 'Unbefristet' : (lic.expires || '-'))} <span style="font-size:11px; color:#94a3b8;">(${escapeHubHtml(lic.id || '-')})</span></div>
      </div>
    </div>

    <div style="background:#0b111e; border:1px solid #2a3b5c; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px;">
      <div style="font-weight:700; color:#93c5fd; margin-bottom:4px;">Online-Fernverwaltung (GitHub-Registry)</div>
      <div>Letzter Abgleich: <strong style="color:${syncColor};">${syncSummary}</strong></div>
      <div style="color:#94a3b8; margin-top:2px;">
        Registry-Stand: <strong>${escapeHubHtml(regStand)}</strong> &nbsp;|&nbsp; Einträge: <strong>${regCounts.revoked}</strong> Sperre(n), <strong>${regCounts.overrides}</strong> Datums-/Override-Regel(n)
      </div>
    </div>

    <div style="background:#0b111e; border:1px solid #2a3b5c; border-radius:6px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <div>
        <span style="font-size:11.5px; color:#94a3b8;">Geräte-ID dieses Rechners:</span>
        <strong style="font-family:Consolas,monospace; color:#60a5fa; margin-left:6px;">${escapeHubHtml(st.deviceId || '-')}</strong>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button type="button" class="hub-btn hub-btn-ghost" onclick="navigator.clipboard.writeText('${escapeHubHtml(st.deviceId || '')}').then(() => alert('Geräte-ID kopiert.'))">Geräte-ID kopieren</button>
        <button type="button" class="hub-btn hub-btn-primary" onclick="refreshLicenseRemoteFromHub()">Online-Status abgleichen</button>
        <button type="button" class="hub-btn hub-btn-danger" onclick="deactivateLicenseFromHub()">Lizenz wechseln / entfernen</button>
      </div>
    </div>

    ${simHtml}
  `;
};

window.adminSimulateTier = async function(tier) {
  await window.electronAPI.licenseAdminSetSimTier({ tier });
  window.location.reload();
};

window.refreshLicenseRemoteFromHub = async function() {
  const res = await window.electronAPI.licenseRefreshRemote();
  const f = res && res.fetchRes ? res.fetchRes : {};
  const st = res && res.status ? res.status : {};
  if (f.success) {
    const expStr = st.license ? (st.license.expires === 'NEVER' ? 'Unbefristet' : st.license.expires) : '-';
    alert(
      `Online-Lizenzstatus erfolgreich abgeglichen!\n\n` +
      `Quelle: ${f.source || 'GitHub'}\n` +
      `Registry-Stand: ${f.registryUpdatedAt ? new Date(f.registryUpdatedAt).toLocaleString('de-DE') : '-'}\n` +
      `Aktuelle Laufzeit: ${expStr}\n` +
      `Status: ${st.reason || 'Aktiv'}`
    );
  } else {
    alert(
      `Online-Abgleich fehlgeschlagen:\n\n${f.reason || 'Keine Verbindung zu GitHub.'}\n\n` +
      `Lokale Offline-Lizenz bleibt unverändert aktiv.`
    );
  }
  if (st.valid) renderLicenseAndAdminSettings();
};

window.deactivateLicenseFromHub = async function() {
  if (!confirm('Gespeicherte Lizenz auf diesem Gerät wirklich entfernen? THW FOKUS wechselt anschließend zum Aktivierungs-Screen.')) return;
  await window.electronAPI.licenseRemove();
};
