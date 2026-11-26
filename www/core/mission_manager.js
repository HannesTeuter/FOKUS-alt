/**
 * mission_manager.js – Multi-Einsatz-Verwaltung, Dynamisches Einsatz-Setup & System-Einstellungen
 * Kern-Schicht für THW FOKUS v4.0
 */

const MISSIONS_INDEX_KEY  = 'thw_missions_index_v1';
const ACTIVE_MISSION_KEY  = 'thw_active_mission_id_v1';
const SYSTEM_SETTINGS_KEY = 'thw_system_settings_v1';

// Alle einsatzbezogenen Schlüssel, die pro Einsatz gespeichert/umgeschaltet werden
const MISSION_SCOPED_KEYS = [
  'thw_etb_master_v1',
  'thw_etb_meta_v1',
  'thw_einsatz_meta',
  'thw_schadensstellen',
  'thw_units_v1',
  'thw_reg_logs_v1',
  'thw_cp_clean_v19',
  'thw_helfer_clean_v19',
  'thw_fzg_clean_v19',
  'thw_logs_clean_v19',
  'thw_logistik_clean_v19',
  'thw_custom_route',
  'thw_cfg_times',
  'thw_br_units_v1',
  'thw_br_slots_v1',
  'thw_br_infra_v1',
  'thw_br_meta_v1',
  'thw_agt_trupps_v1',
  'thw_agt_history_v1',
  'thw_agt_pool_v1',
  'thw_agt_material_v1',
  'thw_agt_meta_v1',
  'thw_kontakte_einsatz_v1',
  'thw_funkplan_rows_v1',
  'thw_funkplan_meta_v1',
  'thw_material_items_v1',
  'thw_wetter_logs_v1',
  'thw_objektplaene_v1',
  'thw_stab_tasks_v1',
  'thw_deleted_ids_v1',
  'thw_betriebsstoff_tracker_v1',
  'thw_betriebsstoff_log_v1',
  'thw_betriebsstoff_calc_v1'
];

// Globale Voreinstellungen (bleiben über alle Einsätze & Resets erhalten)
function getSystemSettings() {
  const defaults = {
    einheitName: 'THW OV Neustadt – Zugtrupp',
    defaultFunkrufname: 'Heros Neustadt 21/10',
    standardLat: 49.3536,
    standardLng: 8.1462,
    divera: {
      enabled: false,
      apiKey: '',
      baseUrl: 'https://app.divera247.com/api/v2/alarms',
      autoSyncEtb: true
    },
    agtDefaults: {
      flaschenVoll: 16,
      paGeraete: 8,
      vollmasken: 12,
      filterAbek: 12,
      regenerationMin: 30,
      audioAlarm: true
    },
    brDefaults: {
      defaultName: 'Bereitstellungsraum 1',
      defaultFzgTyp: 'gespann'
    }
  };
  const saved = JSON.parse(localStorage.getItem(SYSTEM_SETTINGS_KEY) || 'null');
  if (!saved) return defaults;
  return {
    ...defaults,
    ...saved,
    divera: { ...defaults.divera, ...(saved.divera || {}) },
    agtDefaults: { ...defaults.agtDefaults, ...(saved.agtDefaults || {}) },
    brDefaults: { ...defaults.brDefaults, ...(saved.brDefaults || {}) }
  };
}

function saveSystemSettings(settings) {
  localStorage.setItem(SYSTEM_SETTINGS_KEY, JSON.stringify(settings));
}

function getMissionsIndex() {
  return JSON.parse(localStorage.getItem(MISSIONS_INDEX_KEY) || '[]');
}

function saveMissionsIndex(list) {
  localStorage.setItem(MISSIONS_INDEX_KEY, JSON.stringify(list));
}

function getActiveMissionId() {
  return localStorage.getItem(ACTIVE_MISSION_KEY) || '';
}

function getActiveMissionRecord() {
  const id = getActiveMissionId();
  if (!id) return null;
  return getMissionsIndex().find(m => m.id === id) || null;
}

/**
 * Speichert den aktuellen Arbeitsspeicher in den Slot des aktiven Einsatzes
 */
function persistCurrentMissionSnapshot(forceEvenIfArchived = false) {
  const activeId = getActiveMissionId();
  if (!activeId) return;

  const indexCheck = getMissionsIndex();
  const activeRec = indexCheck.find(m => m.id === activeId);
  if (activeRec && activeRec.archived && !forceEvenIfArchived) {
    return; // Schreibschutz: Archivierte Einsätze werden niemals überschrieben
  }

  const snapshot = {};
  MISSION_SCOPED_KEYS.forEach(k => {
    const val = localStorage.getItem(k);
    if (val !== null) snapshot[k] = val;
  });

  localStorage.setItem(`thw_mission_slot_${activeId}`, JSON.stringify(snapshot));

  const index = getMissionsIndex();
  const entry = index.find(m => m.id === activeId);
  if (entry) {
    entry.updatedAt = new Date().toISOString();
    const etbList = JSON.parse(localStorage.getItem('thw_etb_master_v1') || '[]');
    entry.etbCount = etbList.length;
    saveMissionsIndex(index);
  }
}

/**
 * Lädt einen gespeicherten Einsatz in den aktiven Arbeitsspeicher
 */
function loadMissionIntoWorkspace(missionId) {
  // Zuerst aktuellen Einsatz sichern, falls einer aktiv ist
  const prevId = getActiveMissionId();
  if (prevId && prevId !== missionId) {
    persistCurrentMissionSnapshot();
  }

  const index = getMissionsIndex();
  const mission = index.find(m => m.id === missionId);
  if (!mission) return false;

  // Alte Einsatzdaten im Arbeitsspeicher bereinigen
  MISSION_SCOPED_KEYS.forEach(k => localStorage.removeItem(k));

  // Snapshot wiederherstellen
  const rawSnap = localStorage.getItem(`thw_mission_slot_${missionId}`);
  if (rawSnap) {
    const snap = JSON.parse(rawSnap);
    Object.keys(snap).forEach(k => {
      localStorage.setItem(k, snap[k]);
    });
  }

  localStorage.setItem(ACTIVE_MISSION_KEY, missionId);
  return true;
}

/**
 * Legt einen neuen Einsatz an, befüllt alle Modul-Kopfdaten und erzeugt den 1. ETB-Eintrag
 */
function createAndStartMission(setupData) {
  // Vorherigen Einsatz automatisch sichern (bleibt in der Liste erhalten!)
  persistCurrentMissionSnapshot();

  const sys = getSystemSettings();
  const missionId = 'm_' + Date.now();

  // Arbeitsspeicher für den neuen Einsatz sauber leeren
  MISSION_SCOPED_KEYS.forEach(k => localStorage.removeItem(k));

  const missionMeta = {
    id: missionId,
    stichwort: setupData.stichwort.trim(),
    einsatzNummer: setupData.einsatzNummer.trim(),
    einsatzArt: setupData.einsatzArt, // 'einsatz' | 'umzug' | 'br'
    ort: setupData.ort.trim(),
    lat: parseFloat(setupData.lat) || sys.standardLat,
    lng: parseFloat(setupData.lng) || sys.standardLng,
    datum: setupData.datum || new Date().toLocaleDateString('de-DE'),
    beginnZeit: setupData.beginnZeit || new Date().toTimeString().slice(0, 5),
    alarm: {
      durch: setupData.alarmDurch.trim(),
      zeit: setupData.alarmZeit.trim(),
      einheiten: setupData.alarmEinheiten.trim(),
      quelle: setupData.alarmQuelle || 'Manuell'
    },
    fuehrung: {
      einsatzleiter: setupData.einsatzleiter.trim(),
      zugtruppfuehrer: setupData.zugtruppfuehrer.trim(),
      etbFuehrer: setupData.etbFuehrer.trim(),
      fuehrungsstelle: setupData.fuehrungsstelle.trim() || sys.einheitName
    },
    spezifisch: setupData.spezifisch || {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    etbCount: 1
  };

  // 1. In Missions-Index eintragen
  const index = getMissionsIndex();
  index.unshift(missionMeta);
  saveMissionsIndex(index);
  localStorage.setItem(ACTIVE_MISSION_KEY, missionId);

  // 2. Kopfdaten an alle Fachmodule übergeben
  localStorage.setItem('thw_einsatz_meta', JSON.stringify({
    stichwort: missionMeta.stichwort,
    ort: missionMeta.ort,
    leiter: missionMeta.fuehrung.einsatzleiter,
    lat: missionMeta.lat,
    lng: missionMeta.lng
  }));

  localStorage.setItem('thw_etb_meta_v1', JSON.stringify({
    einsatzName: missionMeta.stichwort,
    einsatzOrt: missionMeta.ort,
    fuehrungsstelle: missionMeta.fuehrung.fuehrungsstelle,
    etbFuehrer: missionMeta.fuehrung.etbFuehrer
  }));

  localStorage.setItem('thw_br_meta_v1', JSON.stringify({
    name: missionMeta.spezifisch.brName || sys.brDefaults.defaultName,
    lat: missionMeta.lat,
    lng: missionMeta.lng,
    zoom: 18
  }));

  localStorage.setItem('thw_agt_meta_v1', JSON.stringify({
    einsatzName: missionMeta.stichwort,
    ort: missionMeta.ort,
    einsatzleiter: missionMeta.fuehrung.einsatzleiter,
    einsatzNummer: missionMeta.einsatzNummer,
    modus: 'Einsatz',
    asueName: '',
    asueFunktion: 'GrFü / ASÜ',
    nachweisName: missionMeta.fuehrung.etbFuehrer
  }));

  localStorage.setItem('thw_agt_material_v1', JSON.stringify({
    paGeraete: sys.agtDefaults.paGeraete,
    vollmasken: sys.agtDefaults.vollmasken,
    flaschenVoll: sys.agtDefaults.flaschenVoll,
    flaschenLeer: 0,
    filterAbek: sys.agtDefaults.filterAbek
  }));

  localStorage.setItem('thw_funkplan_meta_v1', JSON.stringify({
    einsatz: `${missionMeta.stichwort} (${missionMeta.ort})`,
    blatt: '1',
    anlage: 'Einsatzbefehl',
    gueltigAb: missionMeta.datum,
    zeitVon: missionMeta.beginnZeit,
    zeitBis: '',
    ausfertigungenGes: '2',
    ausfertigungNr: '1'
  }));

  if (missionMeta.einsatzArt === 'umzug' && missionMeta.spezifisch) {
    localStorage.setItem('thw_cfg_times', JSON.stringify({
      t1: missionMeta.spezifisch.t1 || '12:00',
      t2: missionMeta.spezifisch.t2 || '12:30',
      t3: missionMeta.spezifisch.t3 || '18:00'
    }));
  }

  // 3. Ersten offiziellen ETB-Eintrag (Lfd. Nr. 1) erzeugen
  if (typeof addCentralEtbEntry === 'function') {
    const alarmInfo = [
      missionMeta.alarm.durch ? `Alarmierung durch ${missionMeta.alarm.durch}` : 'Einsatzbeginn',
      missionMeta.alarm.zeit ? `um ${missionMeta.alarm.zeit} Uhr` : '',
      missionMeta.alarm.einheiten ? `– Alarmierte Kräfte: ${missionMeta.alarm.einheiten}` : ''
    ].filter(Boolean).join(' ');

    addCentralEtbEntry({
      quelle: 'Einsatzführung',
      text: `${alarmInfo}. Lage: ${missionMeta.stichwort} in ${missionMeta.ort}. EL: ${missionMeta.fuehrung.einsatzleiter || '-'}, ZTrFü: ${missionMeta.fuehrung.zugtruppfuehrer || '-'}, ETB-Führer: ${missionMeta.fuehrung.etbFuehrer || '-'}.`,
      veranlassung: 'Einsatzeröffnung',
      customTime: missionMeta.beginnZeit
    });
  }

  persistCurrentMissionSnapshot();
  return missionMeta;
}

/**
 * Löscht einen einzelnen Einsatz nach vorheriger ETB-Archivierung
 */
/**
 * Archiviert einen Einsatz dauerhaft schreibgeschützt in der Software + exportiert das ETB (Fb Fü 2 PDF + SHA-256)
 */
async function archiveMissionReadOnly(missionId) {
  const index = getMissionsIndex();
  const target = index.find(m => m.id === missionId);
  if (!target) return false;

  const currentActive = getActiveMissionId();
  if (currentActive === missionId) {
    persistCurrentMissionSnapshot();
  }

  loadMissionIntoWorkspace(missionId);

  const entries = typeof getCentralEtbEntries === 'function' ? getCentralEtbEntries() : [];
  if (entries.length > 0 && typeof createRevisionssicheresEtbArchiv === 'function') {
    await createRevisionssicheresEtbArchiv();
  }

  // Einsatz dauerhaft als archiviert / schreibgeschützt markieren
  const freshIndex = getMissionsIndex();
  const entry = freshIndex.find(m => m.id === missionId);
  if (entry) {
    entry.archived = true;
    entry.archivedAt = new Date().toISOString();
    saveMissionsIndex(freshIndex);
  }
  persistCurrentMissionSnapshot(true);

  // Falls Hotspot für diesen Einsatz aktiv war: Tablets informieren & Hotspot beenden
  if (window.electronAPI && typeof window.electronAPI.syncNotifyMissionClosed === 'function') {
    await window.electronAPI.syncNotifyMissionClosed({
      missionId,
      reason: `Der Einsatz "${target.stichwort}" wurde durch die Führungsstelle archiviert und abgeschlossen.`
    });
  }

  if (currentActive && currentActive !== missionId) {
    loadMissionIntoWorkspace(currentActive);
  }

  return true;
}

/**
 * Löscht einen Einsatz aus der Software – exportiert aber vorher zwingend das geschützte ETB-Archiv (PDF + SHA-256)
 */
async function deleteMissionWithArchive(missionId) {
  const index = getMissionsIndex();
  const target = index.find(m => m.id === missionId);
  if (!target) return false;

  const currentActive = getActiveMissionId();
  if (currentActive === missionId) {
    persistCurrentMissionSnapshot();
  }

  loadMissionIntoWorkspace(missionId);

  const entries = typeof getCentralEtbEntries === 'function' ? getCentralEtbEntries() : [];
  if (entries.length > 0 && typeof createRevisionssicheresEtbArchiv === 'function') {
    await createRevisionssicheresEtbArchiv();
  }

  if (window.electronAPI && typeof window.electronAPI.syncNotifyMissionClosed === 'function') {
    await window.electronAPI.syncNotifyMissionClosed({
      missionId,
      reason: `Der Einsatz "${target.stichwort}" wurde durch die Führungsstelle geschlossen und entfernt.`
    });
  }

  // Slot & Index-Eintrag entfernen
  localStorage.removeItem(`thw_mission_slot_${missionId}`);
  const updatedIndex = getMissionsIndex().filter(m => m.id !== missionId);
  saveMissionsIndex(updatedIndex);

  if (currentActive === missionId) {
    localStorage.removeItem(ACTIVE_MISSION_KEY);
    MISSION_SCOPED_KEYS.forEach(k => localStorage.removeItem(k));
  } else if (currentActive) {
    loadMissionIntoWorkspace(currentActive);
  }

  return true;
}

// Divera 24/7 Schnittstellen-Abruf (vorbereitet für API-Key)
async function fetchLatestDiveraAlarm() {
  const sys = getSystemSettings();
  if (!sys.divera || !sys.divera.apiKey) {
    return {
      success: false,
      message: 'Kein Divera 24/7 API-Key hinterlegt. Bitte unter „Einstellungen → Schnittstellen (Divera 24/7)“ eintragen.'
    };
  }

  try {
    const url = `${sys.divera.baseUrl}?accesskey=${encodeURIComponent(sys.divera.apiKey)}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = await resp.json();

    const items = json && json.data && json.data.items ? Object.values(json.data.items) : [];
    if (items.length === 0) {
      return { success: false, message: 'Keine aktiven Alarmierungen in Divera 24/7 gefunden.' };
    }

    // Neuesten Alarm auswählen
    items.sort((a, b) => (b.date || 0) - (a.date || 0));
    const latest = items[0];
    const alarmDate = latest.date ? new Date(latest.date * 1000) : new Date();

    return {
      success: true,
      data: {
        stichwort: latest.title || 'Divera Alarm',
        ort: latest.address || '',
        lat: latest.lat || sys.standardLat,
        lng: latest.lng || sys.standardLng,
        datum: alarmDate.toLocaleDateString('de-DE'),
        alarmZeit: alarmDate.toTimeString().slice(0, 5),
        alarmDurch: latest.author || 'Divera 24/7 Leitstelle',
        alarmEinheiten: latest.text || ''
      }
    };
  } catch (err) {
    return {
      success: false,
      message: `Divera-Abruf fehlgeschlagen (Offline oder API-Schlüssel ungültig): ${err.message}`
    };
  }
}

/**
 * Sichert beim Öffnen des Start-Hubs den aktiven Einsatz-Snapshot und migriert
 * vorhandene Einzel-Einsätze automatisch in die Missions-Liste.
 */
function ensureMissionsMigratedAndSaved() {
  const activeId = getActiveMissionId();
  let index = getMissionsIndex();

  if (activeId && index.some(m => m.id === activeId)) {
    persistCurrentMissionSnapshot();
    return;
  }

  // Falls noch alte Daten im Arbeitsspeicher liegen, aber kein Index-Eintrag existiert -> migrieren
  const legacyMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta') || 'null');
  const legacyEtb  = JSON.parse(localStorage.getItem('thw_etb_master_v1') || '[]');
  const legacyBr   = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');
  const legacyCp   = JSON.parse(localStorage.getItem('thw_cp_clean_v19') || '[]');

  if ((legacyMeta && legacyMeta.stichwort && legacyMeta.stichwort !== 'Keine Lage erfasst') || legacyEtb.length > 0 || legacyBr.length > 0 || legacyCp.length > 0) {
    const newId = 'm_' + Date.now();
    const detectedArt = legacyBr.length > 0 ? 'br' : (legacyCp.length > 0 ? 'umzug' : 'einsatz');
    const etbMeta = JSON.parse(localStorage.getItem('thw_etb_meta_v1') || '{}');

    const migrated = {
      id: newId,
      stichwort: (legacyMeta && legacyMeta.stichwort) || etbMeta.einsatzName || 'Gespeicherter Einsatz',
      einsatzNummer: '',
      einsatzArt: detectedArt,
      ort: (legacyMeta && legacyMeta.ort) || etbMeta.einsatzOrt || '-',
      lat: (legacyMeta && legacyMeta.lat) || 49.3536,
      lng: (legacyMeta && legacyMeta.lng) || 8.1462,
      datum: new Date().toLocaleDateString('de-DE'),
      beginnZeit: new Date().toTimeString().slice(0, 5),
      alarm: { durch: '', zeit: '', einheiten: '', quelle: 'Bestand' },
      fuehrung: {
        einsatzleiter: (legacyMeta && legacyMeta.leiter) || '',
        zugtruppfuehrer: '',
        etbFuehrer: etbMeta.etbFuehrer || '',
        fuehrungsstelle: etbMeta.fuehrungsstelle || ''
      },
      spezifisch: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      etbCount: legacyEtb.length
    };

    index.unshift(migrated);
    saveMissionsIndex(index);
    localStorage.setItem(ACTIVE_MISSION_KEY, newId);
    persistCurrentMissionSnapshot();
  }
}

function buildSyncPayloadForMission(missionId) {
  const index = getMissionsIndex();
  const mission = index.find(m => m.id === missionId) || index[0] || null;
  const payload = {
    thw_missions_index_v1: JSON.stringify(index),
    thw_kontakte_stamm_v1: localStorage.getItem('thw_kontakte_stamm_v1') || '[]'
  };

  if (!mission) return payload;

  payload.thw_active_mission_id_v1 = mission.id;

  const DEFAULT_ARRAY_KEYS = [
    'thw_etb_master_v1', 'thw_schadensstellen', 'thw_units_v1',
    'thw_cp_clean_v19', 'thw_helfer_clean_v19', 'thw_fzg_clean_v19', 'thw_logistik_clean_v19',
    'thw_br_units_v1', 'thw_br_slots_v1', 'thw_br_infra_v1',
    'thw_agt_trupps_v1', 'thw_agt_history_v1', 'thw_agt_pool_v1',
    'thw_kontakte_einsatz_v1', 'thw_funkplan_rows_v1', 'thw_deleted_ids_v1'
  ];

  // Wenn es der gerade aktive Einsatz ist, aktuellen Arbeitsspeicher nehmen – sonst den gespeicherten Slot
  if (getActiveMissionId() === mission.id) {
    persistCurrentMissionSnapshot();
    MISSION_SCOPED_KEYS.forEach(k => {
      const val = localStorage.getItem(k);
      if (val !== null) payload[k] = val;
    });
  } else {
    const rawSlot = localStorage.getItem(`thw_mission_slot_${mission.id}`);
    if (rawSlot) {
      const slotData = JSON.parse(rawSlot);
      Object.keys(slotData).forEach(k => {
        payload[k] = slotData[k];
      });
    }
  }

  DEFAULT_ARRAY_KEYS.forEach(k => {
    if (payload[k] === undefined || payload[k] === null) {
      payload[k] = '[]';
    }
  });
  return payload;
}

window.ensureMissionsMigratedAndSaved = ensureMissionsMigratedAndSaved;
window.buildSyncPayloadForMission = buildSyncPayloadForMission;

window.getSystemSettings = getSystemSettings;
window.saveSystemSettings = saveSystemSettings;
window.getMissionsIndex = getMissionsIndex;
window.getActiveMissionId = getActiveMissionId;
window.getActiveMissionRecord = getActiveMissionRecord;
window.persistCurrentMissionSnapshot = persistCurrentMissionSnapshot;
window.loadMissionIntoWorkspace = loadMissionIntoWorkspace;
window.createAndStartMission = createAndStartMission;
window.archiveMissionReadOnly = archiveMissionReadOnly;
window.deleteMissionWithArchive = deleteMissionWithArchive;
window.fetchLatestDiveraAlarm = fetchLatestDiveraAlarm;