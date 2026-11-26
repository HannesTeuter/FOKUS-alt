/**
 * sync_client.js – Offline-Hotspot Synchronisation (Host & Tablet-Browser)
 * - Persistente Sync-Baseline (kein Überschreiben nach Offline-Reload!)
 * - Namespaced Tombstone-Löschung (window.markIdAsDeletedForSync(storageKey, id))
 * - Mission-ID-Guard (Host-Einsatzwechsel vermischt niemals laufenden Hotspot-Einsatz)
 * - Kein Überschreiben von getipptem Text im ETB oder Flackern der BR-Karte
 * - VS-Code Live-Preview Bypass (?local=1 oder localhost != Port 8080)
 */

const SYNC_KEYS = [
  'thw_missions_index_v1',
  'thw_active_mission_id_v1',
  'thw_etb_master_v1',
  'thw_etb_meta_v1',
  'thw_einsatz_meta',
  'thw_schadensstellen',
  'thw_units_v1',
  'thw_cp_clean_v19',
  'thw_helfer_clean_v19',
  'thw_fzg_clean_v19',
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
  'thw_kontakte_stamm_v1',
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

const SYNC_BASELINE_STORAGE_KEY = 'thw_sync_baseline_v1';

let syncLastRevision = 0;
let syncBaselineMap = {};
try {
  syncBaselineMap = JSON.parse(localStorage.getItem(SYNC_BASELINE_STORAGE_KEY) || '{}') || {};
} catch (e) {
  syncBaselineMap = {};
}
let syncChatMessages = [];
let syncCycleBusy = false;

function persistSyncBaseline() {
  try {
    localStorage.setItem(SYNC_BASELINE_STORAGE_KEY, JSON.stringify(syncBaselineMap));
  } catch (e) {}
}

window.markIdAsDeletedForSync = function(storageKeyOrId, maybeId) {
  let token = '';
  if (maybeId !== undefined && maybeId !== null && String(maybeId) !== '') {
    token = `${String(storageKeyOrId)}::${String(maybeId)}`;
  } else if (storageKeyOrId !== undefined && storageKeyOrId !== null && String(storageKeyOrId) !== '') {
    token = String(storageKeyOrId);
  }
  if (!token) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem('thw_deleted_ids_v1') || '[]'); } catch (e) {}
  if (!Array.isArray(list)) list = [];
  if (!list.includes(token)) {
    list.push(token);
    localStorage.setItem('thw_deleted_ids_v1', JSON.stringify(list));
  }
};

function isElectronHost() {
  return Boolean(window.electronAPI && typeof window.electronAPI.syncGetStatus === 'function');
}

function getTabletSyncSession() {
  try {
    return JSON.parse(localStorage.getItem('thw_tablet_sync_session_v2') || 'null');
  } catch (e) {
    return null;
  }
}

function saveTabletSyncSession(sess) {
  localStorage.setItem('thw_tablet_sync_session_v2', JSON.stringify(sess));
}

function clearTabletSyncSession() {
  localStorage.removeItem('thw_tablet_sync_session_v2');
}

function escapeSyncHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stampChangedArrayItems(key, oldRaw, newRaw) {
  try {
    const oldArr = JSON.parse(oldRaw || '[]');
    const newArr = JSON.parse(newRaw || '[]');
    if (!Array.isArray(oldArr) || !Array.isArray(newArr)) return newRaw;

    const oldMap = new Map();
    oldArr.forEach(item => {
      if (item && item.id !== undefined) oldMap.set(String(item.id), item);
    });

    const nowTs = Date.now();
    let modified = false;

    const stamped = newArr.map(item => {
      if (!item || item.id === undefined) return item;
      const prev = oldMap.get(String(item.id));
      if (!prev) {
        modified = true;
        return { ...item, _syncTs: item._syncTs || nowTs };
      }
      const prevClean = { ...prev }; delete prevClean._syncTs; delete prevClean.nr;
      const currClean = { ...item }; delete currClean._syncTs; delete currClean.nr;
      if (JSON.stringify(prevClean) !== JSON.stringify(currClean)) {
        modified = true;
        return { ...item, _syncTs: nowTs };
      }
      return { ...item, _syncTs: item._syncTs || prev._syncTs || 0 };
    });

    if (modified) {
      const resStr = JSON.stringify(stamped);
      localStorage.setItem(key, resStr);
      return resStr;
    }
    return newRaw;
  } catch (e) {
    return newRaw;
  }
}

function collectChangedSyncDelta() {
  const delta = {};
  let hasChanges = false;
  const baselineReady = isElectronHost() || Object.keys(syncBaselineMap).length > 0;

  SYNC_KEYS.forEach(k => {
    const val = localStorage.getItem(k);
    if (val === null) return;
    const baseVal = syncBaselineMap[k];
    if (baseVal !== val) {
      // Nur bei echtem Kaltstart (Baseline komplett leer auf Tablet) nicht blind Alt-Daten als neu stempeln
      if (!baselineReady) {
        syncBaselineMap[k] = val;
        return;
      }
      const stampedVal = stampChangedArrayItems(k, baseVal || '[]', val);
      delta[k] = stampedVal;
      syncBaselineMap[k] = stampedVal;
      hasChanges = true;
    }
  });

  if (hasChanges || !baselineReady) persistSyncBaseline();
  return hasChanges ? delta : null;
}

function collectLocalSyncPayload() {
  const payload = {};
  SYNC_KEYS.forEach(k => {
    const val = localStorage.getItem(k);
    if (val !== null) {
      payload[k] = val;
      syncBaselineMap[k] = val;
    }
  });
  persistSyncBaseline();
  return payload;
}

function applyRemoteSyncPayload(payload) {
  if (!payload || typeof payload !== 'object') return [];
  const changedKeys = [];
  SYNC_KEYS.forEach(k => {
    if (Object.prototype.hasOwnProperty.call(payload, k)) {
      const remoteVal = payload[k];
      syncBaselineMap[k] = remoteVal;
      if (localStorage.getItem(k) !== remoteVal) {
        localStorage.setItem(k, remoteVal);
        changedKeys.push(k);
      }
    } else if (syncBaselineMap[k] === undefined) {
      syncBaselineMap[k] = localStorage.getItem(k);
    }
  });
  persistSyncBaseline();
  return changedKeys;
}

function redirectTabletToActiveMission() {
  const path = window.location.pathname.replace(/\\/g, '/');
  const activeId = localStorage.getItem('thw_active_mission_id_v1') || '';
  const index = JSON.parse(localStorage.getItem('thw_missions_index_v1') || '[]');
  const activeMission = index.find(m => m.id === activeId) || index[0] || null;

  let target = 'einsatzarten/einsatz/einsatz.html';
  if (activeMission) {
    if (activeMission.einsatzArt === 'umzug') target = 'einsatzarten/umzug/umzug.html';
    else if (activeMission.einsatzArt === 'br') target = 'einsatzarten/br/br.html';
  }

  if (path.endsWith('/index.html') || path === '/' || (!path.includes('/einsatzarten/') && !path.includes('/fachmodule/') && !path.includes('/werkzeuge/'))) {
    window.location.replace(target);
  }
}

async function initHotspotSyncClient() {
  if (window.self !== window.top) {
    const syncIframeState = () => {
      if (typeof initKontaktModul === 'function') initKontaktModul();
      else if (typeof renderKontaktApp === 'function') renderKontaktApp();
      if (typeof initAgtModul === 'function') initAgtModul();
      else if (typeof renderAgtApp === 'function') renderAgtApp();
    };
    window.addEventListener('storage', syncIframeState);
    window.addEventListener('thw-sync-updated', syncIframeState);
    return;
  }

  if (isElectronHost()) {
    enforceHostArchivedMissionLock();
    collectLocalSyncPayload();
    await runHostSyncCycle();
    setInterval(runHostSyncCycle, 1200);
    return;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const isVsCodePreview = urlParams.get('local') === '1' ||
    ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '8080');
  if (isVsCodePreview) {
    return;
  }

  injectTabletBaseStyles();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  const urlPin = urlParams.get('pin');
  const existingSession = getTabletSyncSession();

  if (urlPin && (!existingSession || existingSession.pin !== urlPin)) {
    clearTabletSyncSession();
  }

  const session = getTabletSyncSession();
  if (!session || !session.pin) {
    renderTabletLoginOverlay();
    return;
  }

  await runTabletSyncCycle();
  redirectTabletToActiveMission();
  applyClientPermissionsToDom(session.role, session.perms);
  renderTabletFloatingBar(session);
  setInterval(runTabletSyncCycle, 1200);
}

function injectTabletBaseStyles() {
  if (document.getElementById('thw-tablet-base-css')) return;
  const st = document.createElement('style');
  st.id = 'thw-tablet-base-css';
  st.innerHTML = `
    button[onclick*="index.html"],
    a[href*="index.html"],
    .sidebar-toggle-btn,
    button[onclick*="toggleGlobalSidebar"] {
      display: none !important;
    }

    html, body {
      height: 100dvh !important;
      max-height: 100dvh !important;
      overflow: hidden !important;
    }
    header {
      flex-shrink: 0 !important;
      padding: 6px 10px !important;
      flex-wrap: wrap !important;
      gap: 6px !important;
    }
    nav {
      flex-shrink: 0 !important;
      min-height: 38px !important;
      display: flex !important;
      overflow-x: auto !important;
      -webkit-overflow-scrolling: touch !important;
      z-index: 1100 !important;
    }
    nav button {
      flex: 0 0 auto !important;
      padding: 9px 12px !important;
      font-size: 0.76rem !important;
    }
    main, .container {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      padding-bottom: 54px !important;
    }
  `;
  document.head.appendChild(st);
}


function enforceHostArchivedMissionLock() {
  try {
    const activeId = localStorage.getItem('thw_active_mission_id_v1') || '';
    const index = JSON.parse(localStorage.getItem('thw_missions_index_v1') || '[]');
    const active = index.find(m => m.id === activeId);
    let styleEl = document.getElementById('thw-host-archived-css');

    if (!active || !active.archived) {
      if (styleEl) styleEl.remove();
      document.getElementById('thw-host-archived-banner')?.remove();
      return;
    }

    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'thw-host-archived-css';
      styleEl.innerHTML = `
        button[onclick*="submitSharedEtb"],
        button[onclick*="submitModuleDrawerEtb"],
        button[onclick*="openSharedStorno"],
        button[onclick*="openNewSchadenModal"],
        button[onclick*="saveSchadenData"],
        button[onclick*="deleteCurrentSchaden"],
        button[onclick*="openNewUnitModal"],
        button[onclick*="saveUnitData"],
        button[onclick*="deleteCurrentUnit"],
        button[onclick*="openNewCpModal"],
        button[onclick*="setAllClose"],
        button[onclick*="cascadeReleaseNext"],
        button[onclick*="resetParadeProgress"],
        button[onclick*="openNewHelferModal"],
        button[onclick*="openNewFzgModal"],
        button[onclick*="openNewLogistikModal"],
        button[onclick*="registerBrUnit"],
        button[onclick*="dispatchUnitFromBr"],
        button[onclick*="returnUnitToBr"],
        button[onclick*="removeBrUnit"],
        button[onclick*="setBrEditorMode"],
        button[onclick*="startDrawInfraPolygon"],
        button[onclick*="clearAllBrSlots"],
        .map-floating-controls,
        #embedded-etb-root-in-text,
        #embedded-etb-root-in-bem,
        #embedded-etb-root-in-zeit,
        #mod-drawer-text,
        #mod-drawer-bem {
          display: none !important;
        }
        .leaflet-pm-toolbar,
        button[onclick*="openEditSchadenModal"],
        button[onclick*="openEditUnitModal"],
        button[onclick*="openEditModal"],
        button[onclick*="openEditHelferModal"],
        button[onclick*="openEditFzgModal"],
        button[onclick*="openEditLogistikModal"],
        button[onclick*="deleteLogistikItem"],
        button[onclick*="openEditBrUnitModal"],
        button[onclick*="openEditBrHelferModal"],
        button[onclick*="deleteBrHelfer"],
        button[onclick*="saveSlotProperties"],
        button[onclick*="deleteSingleSlot"],
        button[onclick*="assignUnitToSlot"],
        button[onclick*="unassignSlot"],
        button[onclick*="deleteInfraPolygon"],
        .br-drag-handle {
          display: none !important;
        }
        .status-badge-fms, .status-badge, .role-select, .btn-umzug,
        select[onchange*="changeBrUnitStatus"], .leaflet-marker-draggable {
          pointer-events: none !important;
          opacity: 0.65 !important;
        }
      `;
      document.head.appendChild(styleEl);
    }

    if (!document.getElementById('thw-host-archived-banner')) {
      const banner = document.createElement('div');
      banner.id = 'thw-host-archived-banner';
      banner.style.cssText = `
        position: fixed; bottom: 10px; right: 16px; z-index: 9400;
        background: #78350f; border: 1px solid #f59e0b; color: #fef3c7;
        padding: 6px 12px; border-radius: 6px; font-size: 11.5px; font-weight: 700;
        box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      `;
      banner.innerText = 'ARCHIVIERTER EINSATZ – Schreibschutz aktiv (Nur Lesen)';
      document.body.appendChild(banner);
    }

    // Auch eingebettete iFrames (Kontakte / Funkplan / ASÜ) auf Nur-Lesen setzen
    document.querySelectorAll('iframe').forEach(frame => {
      try {
        const fDoc = frame.contentDocument;
        if (!fDoc) return;
        let fStyle = fDoc.getElementById('thw-host-iframe-arch-css');
        if (!fStyle) {
          fStyle = fDoc.createElement('style');
          fStyle.id = 'thw-host-iframe-arch-css';
          fStyle.innerHTML = `
            .k-btn-danger, .k-btn-success, .agt-btn-danger, .agt-btn-success,
            button[onclick*="openEditKontaktModal"], button[onclick*="deleteKontakt"],
            button[onclick*="addFunkplanRow"], button[onclick*="openEditFunkRowModal"], button[onclick*="deleteFunkplanRow"],
            button[onclick*="startNewAgtTrupp"], button[onclick*="finishAgtTrupp"], button[onclick*="removeAgtPoolPerson"], button[onclick*="clearAgtHistory"] {
              display: none !important;
            }
          `;
          fDoc.head.appendChild(fStyle);
        }
      } catch (e) {}
    });
  } catch (e) {}
}

async function runHostSyncCycle() {
  enforceHostArchivedMissionLock();
  if (syncCycleBusy) return;
  syncCycleBusy = true;

  try {
    const status = await window.electronAPI.syncGetStatus();
    const activeMissionId = localStorage.getItem('thw_active_mission_id_v1') || '';
    const missionMismatch = Boolean(status && status.running && status.missionId && activeMissionId && status.missionId !== activeMissionId);

    renderHostFloatingBar(status, missionMismatch);
    if (!status || !status.running) return;

    if (missionMismatch) {
      if (status.chat) {
        syncChatMessages = status.chat;
        updateHotspotChatUi();
      }
      return;
    }

    const localDelta = collectChangedSyncDelta();
    if (localDelta) {
      await window.electronAPI.syncHostPush({ payload: localDelta });
    }

    const latestStatus = await window.electronAPI.syncGetStatus();
    if (latestStatus && latestStatus.revision > syncLastRevision) {
      const remote = await window.electronAPI.syncHostPull();
      if (remote && remote.payload) {
        const changedKeys = applyRemoteSyncPayload(remote.payload);
        syncLastRevision = remote.revision;
        if (changedKeys.length > 0) {
          if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
          refreshActiveViewsAfterSync(changedKeys);
        }
      }
    }

    if (latestStatus && latestStatus.chat) {
      syncChatMessages = latestStatus.chat;
      updateHotspotChatUi();
    }
  } catch (e) {
  } finally {
    syncCycleBusy = false;
  }
}

function renderHostFloatingBar(status, missionMismatch = false) {
  let pill = document.getElementById('thw-host-sync-pill');
  if (!status || !status.running) {
    if (pill) pill.remove();
    return;
  }
  if (!pill) {
    pill = document.createElement('div');
    pill.id = 'thw-host-sync-pill';
    pill.style.cssText = `
      position: fixed; bottom: 10px; left: 10px; z-index: 9500;
      background: #07162c; border: 1px solid #10b981; border-radius: 6px;
      padding: 6px 12px; font-size: 11.5px; color: #e2e8f0;
      display: flex; align-items: center; gap: 10px; box-shadow: 0 4px 16px rgba(0,0,0,0.5);
    `;
    document.body.appendChild(pill);
  }
  pill.style.borderColor = missionMismatch ? '#f59e0b' : '#10b981';
  const count = (status.clients || []).length;
  const chatCount = (status.chat || []).length;
  pill.innerHTML = `
    <span style="width:8px; height:8px; border-radius:50%; background:${missionMismatch ? '#f59e0b' : '#10b981'}; display:inline-block;"></span>
    <span>
      <strong>Hotspot aktiv</strong> · PIN: <strong style="color:#60a5fa;">${escapeSyncHtml(status.pin)}</strong> (${count} Geräte)
      ${missionMismatch ? '<span style="color:#fbbf24; margin-left:6px;">[Anderer Einsatz offen – Sync pausiert]</span>' : ''}
    </span>
    <button type="button" onclick="toggleHotspotChatModal()" style="background:#003399; color:#fff; border:none; border-radius:4px; padding:3px 9px; font-weight:700; cursor:pointer;">Kurzchat (${chatCount})</button>
  `;
}

let pendingTabletDelta = {};
try {
  pendingTabletDelta = JSON.parse(localStorage.getItem('thw_tablet_pending_delta_v1') || '{}') || {};
} catch (e) {
  pendingTabletDelta = {};
}

function savePendingTabletDelta() {
  try {
    localStorage.setItem('thw_tablet_pending_delta_v1', JSON.stringify(pendingTabletDelta));
  } catch (e) {}
}

async function runTabletSyncCycle() {
  if (syncCycleBusy) return;
  const session = getTabletSyncSession();
  if (!session) return;

  syncCycleBusy = true;

  const freshDelta = collectChangedSyncDelta();
  if (freshDelta) {
    Object.assign(pendingTabletDelta, freshDelta);
    savePendingTabletDelta();
  }

  const hasPending = Object.keys(pendingTabletDelta).length > 0;

  try {
    if (session.role === 'editor' && hasPending) {
      const pushResp = await fetch('/api/sync/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sync-Pin': session.pin
        },
        body: JSON.stringify({
          clientId: session.clientId,
          payload: pendingTabletDelta
        })
      });
      if (pushResp.ok) {
        pendingTabletDelta = {};
        savePendingTabletDelta();
        syncLastRevision = 0;
      }
    }

    const stateResp = await fetch(`/api/sync/state?pin=${encodeURIComponent(session.pin)}&clientId=${encodeURIComponent(session.clientId)}`);
    if (stateResp.status === 403) {
      session.role = 'blocked';
      saveTabletSyncSession(session);
      applyClientPermissionsToDom('blocked', {});
      updateTabletFloatingPillText(session, true, false);
      return;
    }
    if (stateResp.status === 401) {
      showTabletDisconnectedOverlay(
        'Hotspot-Sitzung beendet',
        'Der Hotspot-Server wurde neu gestartet oder die PIN ist nicht mehr gültig.'
      );
      return;
    }

    const stateData = await stateResp.json();
    if (stateData && stateData.success) {
      window._tabletConsecutiveErrors = 0;
      tabletOfflineOverlayDismissed = false;
      hideTabletDisconnectedOverlay();

      if (stateData.archived || stateData.hotspotStopped) {
        const heading = stateData.archived ? 'Einsatz beendet & archiviert' : 'Hotspot-Server deaktiviert';
        const msg = stateData.closedReason || (stateData.archived
          ? 'Der Einsatz wurde durch die Führungsstelle geschlossen und archiviert.'
          : 'Der Hotspot-Server auf dem Zugtrupp-Laptop wurde ausgeschaltet.');
        showTabletDisconnectedOverlay(heading, msg, false);
        return;
      }

      session.role = stateData.role || 'viewer';
      session.perms = stateData.perms || {};
      saveTabletSyncSession(session);
      applyClientPermissionsToDom(session.role, session.perms);
      updateTabletFloatingPillText(session, true, Object.keys(pendingTabletDelta).length > 0);

      if (stateData.revision > syncLastRevision || syncLastRevision === 0) {
        const changedKeys = applyRemoteSyncPayload(stateData.payload);
        syncLastRevision = stateData.revision;
        if (changedKeys.length > 0) {
          refreshActiveViewsAfterSync(changedKeys);
        }
      }
      if (stateData.chat) {
        syncChatMessages = stateData.chat;
        updateHotspotChatUi();
      }
    }
  } catch (e) {
    window._tabletConsecutiveErrors = (window._tabletConsecutiveErrors || 0) + 1;
    updateTabletFloatingPillText(session, false, Object.keys(pendingTabletDelta).length > 0);
    // Nach 3 fehlgeschlagenen Verbindungsversuchen (~3,6 Sek.) Hinweis-Screen mit PIN-Button anzeigen
    if (window._tabletConsecutiveErrors >= 3) {
      showTabletDisconnectedOverlay(
        'Hotspot nicht erreichbar / deaktiviert',
        'Der Hotspot-Server auf dem Zugtrupp-Laptop wurde deaktiviert oder das Tablet befindet sich außerhalb der WLAN-Reichweite.',
        true
      );
    }
  } finally {
    syncCycleBusy = false;
  }
}


let tabletOfflineOverlayDismissed = false;

function showTabletDisconnectedOverlay(title, message, allowOfflineContinue = false) {
  if (allowOfflineContinue && tabletOfflineOverlayDismissed) return;
  let ov = document.getElementById('thw-tablet-disconnected-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'thw-tablet-disconnected-overlay';
    ov.style.cssText = `
      position: fixed; inset: 0; background: rgba(7, 22, 44, 0.96); z-index: 99985;
      display: flex; justify-content: center; align-items: center; padding: 24px;
      font-family: system-ui, -apple-system, sans-serif; color: #f8fafc; text-align: center;
    `;
    document.body.appendChild(ov);
  }
  const hasBuffered = Object.keys(pendingTabletDelta || {}).length > 0;
  ov.innerHTML = `
    <div style="background: #131c2e; border: 2px solid #f59e0b; border-top: 5px solid #003399; border-radius: 10px; max-width: 440px; width: 100%; padding: 24px; box-shadow: 0 20px 50px rgba(0,0,0,0.75);">
      <div style="font-size: 11px; font-weight: 800; color: #fbbf24; text-transform: uppercase; letter-spacing: 1px;">THW FOKUS – VERBINDUNGSHINWEIS</div>
      <h2 style="margin: 6px 0 10px 0; font-size: 19px; color: #f8fafc;">${escapeSyncHtml(title)}</h2>
      <p style="font-size: 13px; color: #cbd5e1; line-height: 1.6; margin-bottom: 16px;">
        ${escapeSyncHtml(message)}
      </p>
      ${hasBuffered ? `<div style="background: rgba(245,158,11,0.16); border: 1px solid #f59e0b; color: #fcd34d; padding: 8px; border-radius: 6px; font-size: 11.5px; margin-bottom: 14px;">Hinweis: Nicht gesendete Offline-Änderungen sind lokal zwischengespeichert.</div>` : ''}
      <div style="display: flex; flex-direction: column; gap: 8px;">
        <button type="button" onclick="returnToTabletPinScreen()" style="width: 100%; padding: 12px; background: #003399; color: #fff; border: none; border-radius: 6px; font-weight: 800; font-size: 14px; cursor: pointer;">
          Zurück zur PIN-Eingabe
        </button>
        ${allowOfflineContinue ? `<button type="button" onclick="dismissOfflineOverlayForFieldwork()" style="width: 100%; padding: 9px; background: rgba(255,255,255,0.08); color: #cbd5e1; border: 1px solid #334155; border-radius: 6px; font-weight: 600; font-size: 12px; cursor: pointer;">Im Funkloch offline weiterarbeiten</button>` : ''}
      </div>
    </div>
  `;
}

window.dismissOfflineOverlayForFieldwork = function() {
  tabletOfflineOverlayDismissed = true;
  hideTabletDisconnectedOverlay();
};

function hideTabletDisconnectedOverlay() {
  document.getElementById('thw-tablet-disconnected-overlay')?.remove();
}

window.returnToTabletPinScreen = function() {
  window._tabletConsecutiveErrors = 0;
  hideTabletDisconnectedOverlay();
  clearTabletSyncSession();
  renderTabletLoginOverlay();
};

window.resetTabletAndReconnect = function() {
  clearTabletSyncSession();
  pendingTabletDelta = {};
  savePendingTabletDelta();
  document.getElementById('thw-tablet-blocked-overlay')?.remove();
  renderTabletLoginOverlay();
};

function renderTabletLoginOverlay(infoMsg = '') {
  if (document.getElementById('thw-tablet-login')) return;

  const urlParams = new URLSearchParams(window.location.search);
  const qrPin = urlParams.get('pin') || '';

  const overlay = document.createElement('div');
  overlay.id = 'thw-tablet-login';
  overlay.style.cssText = `
    position: fixed; inset: 0; background: #07162c; z-index: 99999;
    display: flex; justify-content: center; align-items: center; padding: 20px;
    font-family: system-ui, -apple-system, sans-serif; color: #f8fafc;
  `;

  overlay.innerHTML = `
    <div style="background: #131c2e; border: 1px solid #3b82f6; border-top: 5px solid #003399; border-radius: 10px; max-width: 420px; width: 100%; padding: 24px; box-shadow: 0 20px 50px rgba(0,0,0,0.7);">
      <div style="font-size: 11px; font-weight: 800; color: #60a5fa; text-transform: uppercase; letter-spacing: 1px;">THW FOKUS – OFFLINE HOTSPOT</div>
      <h2 style="margin: 4px 0 14px 0; font-size: 20px;">Einsatztablet anmelden</h2>

      ${infoMsg ? `<div style="background:rgba(245,158,11,0.18); border:1px solid #f59e0b; color:#fcd34d; padding:8px; border-radius:6px; font-size:12px; margin-bottom:12px;">${escapeSyncHtml(infoMsg)}</div>` : ''}

      <div style="margin-bottom: 12px;">
        <label style="display:block; font-size:12px; font-weight:700; color:#94a3b8; margin-bottom:4px;">Dein Name / Trupp-Bezeichnung *</label>
        <input type="text" id="tab-login-name" placeholder="z. B. Trupp 1 / GKW oder ZFü" style="width:100%; padding:10px; border-radius:6px; border:1px solid #2a3b5c; background:#0b111e; color:#fff; font-size:14px; box-sizing:border-box;">
      </div>

      <div style="margin-bottom: 16px;">
        <label style="display:block; font-size:12px; font-weight:700; color:#94a3b8; margin-bottom:4px;">4-stellige Einsatz-PIN ${qrPin ? '(per QR-Code erkannt)' : '(vom ZTr-Laptop)'} *</label>
        <input type="text" inputmode="numeric" id="tab-login-pin" maxlength="4" value="${escapeSyncHtml(qrPin)}" placeholder="••••" style="width:100%; padding:10px; border-radius:6px; border:1px solid #2a3b5c; background:#0b111e; color:#fff; font-size:20px; letter-spacing:6px; text-align:center; box-sizing:border-box;">
      </div>

      <div id="tab-login-err" style="color:#f87171; font-size:12px; margin-bottom:10px; display:none;"></div>

      <button type="button" onclick="submitTabletHotspotLogin()" style="width:100%; padding:12px; background:#003399; color:#fff; border:none; border-radius:6px; font-weight:800; font-size:14px; cursor:pointer;">
        Jetzt mit Einsatz verbinden
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  const nameInp = document.getElementById('tab-login-name');
  if (nameInp) nameInp.focus();
}

window.submitTabletHotspotLogin = async function() {
  const deviceName = document.getElementById('tab-login-name')?.value.trim();
  const pin = document.getElementById('tab-login-pin')?.value.trim() || '';
  const errEl = document.getElementById('tab-login-err');

  if (!deviceName) {
    if (errEl) { errEl.style.display = 'block'; errEl.innerText = 'Bitte einen Namen oder Trupp eingeben.'; }
    return;
  }

  const clientId = 'tab_' + Math.random().toString(36).slice(2, 9);

  try {
    const resp = await fetch('/api/sync/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId, deviceName, pin })
    });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      if (errEl) {
        errEl.style.display = 'block';
        errEl.innerText = data.error || 'PIN falsch oder Server nicht bereit.';
      }
      return;
    }

    pendingTabletDelta = {};
    savePendingTabletDelta();

    saveTabletSyncSession({
      clientId: data.clientId || clientId,
      deviceName: data.deviceName || deviceName,
      pin,
      role: data.role || 'viewer',
      perms: data.perms || {}
    });

    if (data.payload) {
      applyRemoteSyncPayload(data.payload);
      syncLastRevision = data.revision || 1;
    }

    document.getElementById('thw-tablet-login')?.remove();
    redirectTabletToActiveMission();
  } catch (e) {
    if (errEl) {
      errEl.style.display = 'block';
      errEl.innerText = 'Zugtrupp-Laptop nicht erreichbar. Bitte WLAN-Hotspot prüfen.';
    }
  }
};

function applyClientPermissionsToDom(role, perms = {}) {
  let blockedOverlay = document.getElementById('thw-tablet-blocked-overlay');

  if (role === 'blocked') {
    if (!blockedOverlay) {
      blockedOverlay = document.createElement('div');
      blockedOverlay.id = 'thw-tablet-blocked-overlay';
      blockedOverlay.style.cssText = `
        position: fixed; inset: 0; background: #07162c; z-index: 99990;
        display: flex; justify-content: center; align-items: center; padding: 24px;
        font-family: system-ui, -apple-system, sans-serif; color: #f8fafc; text-align: center;
      `;
      blockedOverlay.innerHTML = `
        <div style="background: #131c2e; border: 2px solid #ef4444; border-radius: 10px; max-width: 420px; padding: 24px;">
          <h2 style="color: #f87171; margin-top: 0;">Zugriff durch Führungsstelle gesperrt</h2>
          <p style="font-size: 13px; color: #cbd5e1; line-height: 1.6;">
            Dieses Gerät wurde von der Führungsstelle gesperrt. Eine erneute Anmeldung ist blockiert, bis der Zugtrupp das Gerät wieder freischaltet.
          </p>
        </div>
      `;
      document.body.appendChild(blockedOverlay);
    }
    return;
  } else if (blockedOverlay) {
    blockedOverlay.remove();
  }

  let styleEl = document.getElementById('thw-tablet-perm-css');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'thw-tablet-perm-css';
    document.head.appendChild(styleEl);
  }

  let rules = '';

  if (perms.viewEtb === false)      rules += `#nav-btn-etb, #nav-br-etb, #view-etb, #br-view-etb, #mod-etb-drawer, button[onclick*="toggleModuleEtbDrawer"] { display: none !important; }\n`;
  if (perms.viewMap === false)      rules += `#nav-btn-map, #nav-btn-schaden, #nav-btn-sperren, #nav-br-karte, #view-map, #view-schaden, #view-sperren { display: none !important; }\n`;
  if (perms.viewUnits === false)    rules += `#nav-btn-kraefte, #nav-br-meldekopf, #nav-br-abruf, #view-kraefte { display: none !important; }\n`;
  if (perms.viewKontakte === false) rules += `#nav-btn-kontakt, #nav-br-kontakt, #view-kontakt, #br-view-kontakt { display: none !important; }\n`;
  if (perms.viewAgt === false)      rules += `#nav-btn-asue, #view-asue { display: none !important; }\n`;
  if (perms.useChat === false)      rules += `#thw-btn-open-chat, #thw-hotspot-chat-box { display: none !important; }\n`;

  const isReadOnly = role === 'viewer';

  if (isReadOnly || perms.editEtb === false) {
    rules += `
      button[onclick*="submitSharedEtb"],
      button[onclick*="submitModuleDrawerEtb"],
      button[onclick*="openSharedStorno"],
      #embedded-etb-root-in-text,
      #embedded-etb-root-in-bem,
      #embedded-etb-root-in-zeit,
      #mod-drawer-text,
      #mod-drawer-bem {
        display: none !important;
      }
    `;
  }

  if (isReadOnly || perms.editMap === false) {
    rules += `
      button[onclick*="openNewSchadenModal"],
      button[onclick*="openEditSchadenModal"],
      button[onclick*="saveSchadenData"],
      button[onclick*="deleteCurrentSchaden"],
      button[onclick*="openNewCpModal"],
      button[onclick*="setAllClose"],
      button[onclick*="cascadeReleaseNext"],
      .map-floating-controls,
      button[onclick*="setBrEditorMode"],
      button[onclick*="startDrawInfraPolygon"],
      button[onclick*="clearAllBrSlots"] {
        display: none !important;
      }
    `;
  }

  if (isReadOnly || perms.editUnits === false) {
    rules += `
      button[onclick*="openNewUnitModal"],
      button[onclick*="openEditUnitModal"],
      button[onclick*="saveUnitData"],
      button[onclick*="deleteCurrentUnit"],
      button[onclick*="openNewHelferModal"],
      button[onclick*="openNewFzgModal"],
      button[onclick*="openNewLogistikModal"],
      button[onclick*="registerBrUnit"],
      button[onclick*="dispatchUnitFromBr"],
      button[onclick*="returnUnitToBr"],
      button[onclick*="removeBrUnit"],
      .status-badge-fms {
        pointer-events: none !important;
        opacity: 0.45 !important;
      }
    `;
  }

  styleEl.innerHTML = rules;

  document.querySelectorAll('iframe').forEach(frame => {
    try {
      const fDoc = frame.contentDocument;
      if (!fDoc) return;
      let fStyle = fDoc.getElementById('thw-iframe-perm-css');
      if (!fStyle) {
        fStyle = fDoc.createElement('style');
        fStyle.id = 'thw-iframe-perm-css';
        fDoc.head.appendChild(fStyle);
      }
      const isKontaktReadOnly = isReadOnly || perms.editKontakte === false;
      const isAgtReadOnly = isReadOnly || perms.editAgt === false;
      let fRules = '';
      if (isKontaktReadOnly) {
        fRules += `.k-btn-danger, .k-btn-success, button[onclick*="addNewKontakt"], button[onclick*="openEditKontaktModal"], button[onclick*="deleteKontakt"], button[onclick*="importContactsFromBrAndUmzug"], button[onclick*="addFunkplanRow"], button[onclick*="openEditFunkRowModal"], button[onclick*="deleteFunkplanRow"], button[onclick*="importUnitsIntoFunkplan"] { display: none !important; }\n`;
      }
      if (isAgtReadOnly) {
        fRules += `.agt-btn-danger, .agt-btn-success, button[onclick*="startNewAgtTrupp"], button[onclick*="finishAgtTrupp"], button[onclick*="removeAgtPoolPerson"], button[onclick*="clearAgtHistory"] { display: none !important; }\n`;
      }
      fStyle.innerHTML = fRules;
    } catch (e) {}
  });
}

function renderTabletFloatingBar(session) {
  if (document.getElementById('thw-tablet-sync-pill')) return;
  const pill = document.createElement('div');
  pill.id = 'thw-tablet-sync-pill';
  pill.style.cssText = `
    position: fixed; bottom: 8px; left: 8px; z-index: 9500;
    background: #07162c; border: 1px solid #3b82f6; border-radius: 6px;
    padding: 5px 10px; font-size: 11px; color: #e2e8f0;
    display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.5);
  `;
  pill.innerHTML = `
    <span style="width:8px; height:8px; border-radius:50%; background:#10b981; display:inline-block;"></span>
    <span id="thw-tablet-pill-label"></span>
    <button type="button" id="thw-btn-open-chat" onclick="toggleHotspotChatModal()" style="background:#003399; color:#fff; border:none; border-radius:4px; padding:3px 8px; font-weight:700; cursor:pointer;">Kurzchat</button>
    <button type="button" onclick="resetTabletAndReconnect()" style="background:rgba(255,255,255,0.1); color:#cbd5e1; border:none; border-radius:4px; padding:3px 7px; font-size:10.5px; cursor:pointer;" title="Neu verbinden">Trennen</button>
  `;
  document.body.appendChild(pill);
  updateTabletFloatingPillText(session);
}

function updateTabletFloatingPillText(session, isOnline = true, hasPendingChanges = false) {
  const lbl = document.getElementById('thw-tablet-pill-label');
  const dot = document.querySelector('#thw-tablet-sync-pill span');
  if (!lbl) return;

  const roleLabel = session.role === 'editor' ? 'Bearbeiter' : (session.role === 'blocked' ? 'Gesperrt' : 'Betrachter');
  if (isOnline) {
    if (dot) dot.style.background = '#10b981';
    lbl.innerHTML = `<strong>${escapeSyncHtml(session.deviceName)}</strong> (${roleLabel} · Live-Sync)`;
  } else {
    if (dot) dot.style.background = '#f59e0b';
    lbl.innerHTML = `<strong>${escapeSyncHtml(session.deviceName)}</strong> (Offline-Modus${hasPendingChanges ? ' · Änderungen gepuffert' : ''})`;
  }
}

window.toggleHotspotChatModal = function() {
  let box = document.getElementById('thw-hotspot-chat-box');
  if (box) {
    box.remove();
    return;
  }

  box = document.createElement('div');
  box.id = 'thw-hotspot-chat-box';
  box.style.cssText = `
    position: fixed; bottom: 48px; left: 8px; width: 330px; max-width: 92vw; height: 340px;
    background: #131c2e; border: 1px solid #3b82f6; border-radius: 8px;
    z-index: 9600; display: flex; flex-direction: column; box-shadow: 0 12px 30px rgba(0,0,0,0.65);
  `;
  box.innerHTML = `
    <div style="padding: 8px 12px; background: #07162c; border-bottom: 1px solid #20304c; display: flex; justify-content: space-between; align-items: center;">
      <strong style="font-size: 12.5px; color: #60a5fa;">Einsatz-Kurzchat (Offline-Hotspot)</strong>
      <button type="button" onclick="toggleHotspotChatModal()" style="background:none; border:none; color:#94a3b8; cursor:pointer; font-weight:bold;">X</button>
    </div>
    <div id="thw-hotspot-chat-feed" style="flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 6px; font-size: 12px;"></div>
    <div style="padding: 8px; border-top: 1px solid #20304c; display: flex; gap: 6px;">
      <input type="text" id="thw-hotspot-chat-input" placeholder="Nachricht an ZTr / Tablets..." style="flex: 1; padding: 6px 8px; border-radius: 4px; border: 1px solid #2a3b5c; background: #0b111e; color: #fff; font-size: 12px;" onkeydown="if(event.key==='Enter') sendHotspotChatMessage()">
      <button type="button" onclick="sendHotspotChatMessage()" style="background: #10b981; color: #fff; border: none; border-radius: 4px; padding: 6px 10px; font-weight: 700; cursor: pointer;">Senden</button>
    </div>
  `;
  document.body.appendChild(box);
  updateHotspotChatUi();
};

function updateHotspotChatUi() {
  const feed = document.getElementById('thw-hotspot-chat-feed');
  if (!feed) return;
  feed.innerHTML = syncChatMessages.length === 0
    ? `<div style="color:#64748b; text-align:center; padding:20px;">Noch keine Kurznachrichten.</div>`
    : syncChatMessages.map(m => `
        <div style="background:#0b111e; padding:6px 8px; border-radius:5px; border-left:3px solid #3b82f6;">
          <div style="font-size:10.5px; color:#93c5fd; font-weight:700;">${escapeSyncHtml(m.sender)} · ${escapeSyncHtml(m.time)} Uhr</div>
          <div style="color:#f8fafc; margin-top:2px;">${escapeSyncHtml(m.text)}</div>
        </div>
      `).join('');
  feed.scrollTop = feed.scrollHeight;
}

window.sendHotspotChatMessage = async function() {
  const inp = document.getElementById('thw-hotspot-chat-input');
  if (!inp || !inp.value.trim()) return;
  const text = inp.value.trim();
  inp.value = '';

  try {
    if (isElectronHost()) {
      const res = await window.electronAPI.syncHostChat({ sender: 'Zugtrupp (Host)', text });
      if (res && res.chat) {
        syncChatMessages = res.chat;
        updateHotspotChatUi();
      }
    } else {
      const session = getTabletSyncSession();
      if (!session) return;
      const resp = await fetch('/api/sync/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Sync-Pin': session.pin },
        body: JSON.stringify({ sender: session.deviceName, text })
      });
      const data = await resp.json();
      if (data && data.chat) {
        syncChatMessages = data.chat;
        updateHotspotChatUi();
      }
    }
  } catch (e) {}
};

function refreshActiveViewsAfterSync(changedKeys = []) {
  if (!changedKeys || changedKeys.length === 0) return;

  if (changedKeys.includes('thw_etb_master_v1') || changedKeys.includes('thw_etb_meta_v1')) {
    if (typeof renderEtbSideDrawerFeed === 'function') renderEtbSideDrawerFeed();
    const etbRoot = document.getElementById('embedded-etb-root');
    if (etbRoot && etbRoot.offsetParent !== null) {
      if (typeof refreshEmbeddedEtbTableOnly === 'function') {
        refreshEmbeddedEtbTableOnly('embedded-etb-root');
      } else if (typeof renderEmbeddedEtbView === 'function') {
        renderEmbeddedEtbView('embedded-etb-root');
      }
    }
  }

  if (changedKeys.includes('thw_schadensstellen')) {
    if (typeof schadensstellen !== 'undefined') {
      schadensstellen = JSON.parse(localStorage.getItem('thw_schadensstellen') || '[]');
    }
    if (typeof renderSchadensstellen === 'function') renderSchadensstellen();
    if (typeof rebuildSchadenMarkers === 'function') rebuildSchadenMarkers();
  }
  if (changedKeys.includes('thw_units_v1')) {
    if (typeof units !== 'undefined') {
      units = JSON.parse(localStorage.getItem('thw_units_v1') || '[]');
    }
    if (typeof renderUnits === 'function') renderUnits();
    if (typeof renderEinsatzHelfer === 'function') renderEinsatzHelfer();
  }

  if (changedKeys.includes('thw_cp_clean_v19') || changedKeys.includes('thw_helfer_clean_v19') || changedKeys.includes('thw_fzg_clean_v19') || changedKeys.includes('thw_logistik_clean_v19')) {
    if (typeof checkpoints !== 'undefined') checkpoints = JSON.parse(localStorage.getItem('thw_cp_clean_v19') || '[]');
    if (typeof helferList !== 'undefined') helferList = JSON.parse(localStorage.getItem('thw_helfer_clean_v19') || '[]');
    if (typeof fahrzeugeList !== 'undefined') fahrzeugeList = JSON.parse(localStorage.getItem('thw_fzg_clean_v19') || '[]');
    if (typeof logistikItems !== 'undefined') logistikItems = JSON.parse(localStorage.getItem('thw_logistik_clean_v19') || '[]');
    if (typeof rebuildMapMarkers === 'function') rebuildMapMarkers();
    if (typeof rebuildFzgMarkers === 'function') rebuildFzgMarkers();
    if (typeof renderList === 'function') renderList();
    if (typeof renderHelfer === 'function') renderHelfer();
    if (typeof renderEinsatzHelfer === 'function') renderEinsatzHelfer();
    if (typeof renderFahrzeuge === 'function') renderFahrzeuge();
    if (typeof renderLogistik === 'function') renderLogistik();
  }

  if (changedKeys.includes('thw_br_units_v1') || changedKeys.includes('thw_br_slots_v1') || changedKeys.includes('thw_br_infra_v1')) {
    if (typeof brUnits !== 'undefined') brUnits = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');
    if (typeof brSlots !== 'undefined') brSlots = JSON.parse(localStorage.getItem('thw_br_slots_v1') || '[]');
    if (typeof brInfra !== 'undefined') brInfra = JSON.parse(localStorage.getItem('thw_br_infra_v1') || '[]');
    if (typeof brActiveTab !== 'undefined' && brActiveTab === 'karte' && typeof drawAllBrMapElements === 'function') {
      drawAllBrMapElements();
      if (typeof updateBrKpis === 'function') updateBrKpis();
    } else if (typeof renderBrApp === 'function') {
      renderBrApp();
    }
  }

  if (changedKeys.includes('thw_betriebsstoff_tracker_v1') || changedKeys.includes('thw_betriebsstoff_log_v1') || changedKeys.includes('thw_betriebsstoff_calc_v1')) {
    if (typeof initBetriebsstoff === 'function') initBetriebsstoff();
  }

  const kontaktKeys = ['thw_kontakte_stamm_v1', 'thw_kontakte_einsatz_v1', 'thw_funkplan_rows_v1', 'thw_funkplan_meta_v1'];
  const agtKeys     = ['thw_agt_trupps_v1', 'thw_agt_history_v1', 'thw_agt_pool_v1', 'thw_agt_material_v1', 'thw_agt_meta_v1'];
  const kontaktChanged = changedKeys.some(k => kontaktKeys.includes(k));
  const agtChanged     = changedKeys.some(k => agtKeys.includes(k));

  if (kontaktChanged || agtChanged) {
    document.querySelectorAll('iframe').forEach(frame => {
      try {
        const src = frame.getAttribute('src') || '';
        const shouldNotify = (kontaktChanged && src.includes('kontakt')) || (agtChanged && src.includes('agt'));
        if (shouldNotify && frame.contentWindow) {
          frame.contentWindow.dispatchEvent(new Event('storage'));
          frame.contentWindow.dispatchEvent(new Event('thw-sync-updated'));
        }
      } catch (e) {}
    });
  }
}

window.collectLocalSyncPayload = collectLocalSyncPayload;
document.addEventListener('DOMContentLoaded', initHotspotSyncClient);
