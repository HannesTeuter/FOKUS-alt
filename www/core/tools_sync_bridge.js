/**
 * www/core/tools_sync_bridge.js
 * Zentrale Sync- & Bugfix-Brücke für die 11 neuen Werkzeuge + bestehende Fachmodule:
 * 1. Registriert alle neuen Storage-Keys automatisch in MISSION_SCOPED_KEYS & SYNC_KEYS.
 * 2. Behebt den Host-Race-Condition-Bug beim schnellen Seitenwechsel (sofortiger Delta-Push).
 * 3. Erweitert refreshActiveViewsAfterSync() um Live-Events ('thw-sync-updated') für alle
 *    Werkzeuge, Gefahrenzonen-Overlays sowie Material, Wetter, Nachschlagewerk & Stabsarbeit.
 */
(function () {
  if (window.__FOKUS_TOOLS_SYNC_BRIDGE__) return;
  window.__FOKUS_TOOLS_SYNC_BRIDGE__ = true;

  const TOOL_SYNC_KEYS = [
    'thw_coord_history_v1',
    'thw_schicht_plans_v1',
    'thw_marsch_plans_v1',
    'thw_pumpe_calc_v1',
    'thw_strom_state_v1',
    'thw_greifzug_calc_v1',
    'thw_abstuertz_calc_v1',
    'thw_gefahrenzonen_v1',
    'thw_pegel_logs_v1',
    'thw_pegel_meta_v1',
    'thw_qr_items_v1'
  ];

  // 1. Dynamisch in MISSION_SCOPED_KEYS & SYNC_KEYS registrieren (beide sind globale const-Arrays)
  try {
    if (typeof MISSION_SCOPED_KEYS !== 'undefined' && Array.isArray(MISSION_SCOPED_KEYS)) {
      TOOL_SYNC_KEYS.forEach(k => {
        if (!MISSION_SCOPED_KEYS.includes(k)) MISSION_SCOPED_KEYS.push(k);
      });
    }
  } catch (e) {}

  try {
    if (typeof SYNC_KEYS !== 'undefined' && Array.isArray(SYNC_KEYS)) {
      TOOL_SYNC_KEYS.forEach(k => {
        if (!SYNC_KEYS.includes(k)) SYNC_KEYS.push(k);
      });
    }
  } catch (e) {}

  // 2. Sofort-Push für Host (verhindert Datenverlust bei sofortigem Seitenwechsel nach Speichern!)
  window.fokusSyncPushKeys = function (keys) {
    try {
      if (!window.electronAPI || typeof window.electronAPI.syncHostPush !== 'function') return;
      const list = Array.isArray(keys) && keys.length > 0 ? keys : TOOL_SYNC_KEYS;
      const payload = {};
      list.forEach(k => {
        const val = localStorage.getItem(k);
        if (val !== null) payload[k] = val;
      });
      const delVal = localStorage.getItem('thw_deleted_ids_v1');
      if (delVal !== null) payload.thw_deleted_ids_v1 = delVal;
      if (Object.keys(payload).length > 0) {
        window.electronAPI.syncHostPush({ payload }).catch(() => {});
      }
    } catch (e) {}
  };

  // Beim Verlassen der Seite auf dem Electron-Host offene lokale Änderungen sofort pushen
  window.addEventListener('pagehide', () => {
    try {
      if (window.electronAPI && typeof window.electronAPI.syncHostPush === 'function' && typeof collectChangedSyncDelta === 'function') {
        const delta = collectChangedSyncDelta();
        if (delta) window.electronAPI.syncHostPush({ payload: delta }).catch(() => {});
      }
    } catch (e) {}
  });

  // 3. refreshActiveViewsAfterSync() erweitern, damit alle Fachmodule, Werkzeuge & Overlays live aktualisieren
  function wrapSyncRefresh() {
    if (typeof window.refreshActiveViewsAfterSync === 'function' && !window.refreshActiveViewsAfterSync.__fokusToolsWrapped) {
      const orig = window.refreshActiveViewsAfterSync;
      const wrapped = function (changedKeys = []) {
        orig(changedKeys);
        try {
          window.dispatchEvent(new CustomEvent('thw-sync-updated', { detail: { changedKeys } }));
          if (changedKeys.includes('thw_material_items_v1') && typeof initMaterialModul === 'function') initMaterialModul();
          if (changedKeys.includes('thw_wetter_logs_v1') && typeof initWetterModul === 'function') initWetterModul();
          if (changedKeys.includes('thw_objektplaene_v1') && typeof initNachschlagewerkModul === 'function') initNachschlagewerkModul();
          if (changedKeys.includes('thw_stab_tasks_v1') && typeof initStabModul === 'function') initStabModul();
          if (changedKeys.includes('thw_gefahrenzonen_v1') && typeof window.fokusRefreshHazardOverlays === 'function') {
            window.fokusRefreshHazardOverlays();
          }
        } catch (e) {}
      };
      wrapped.__fokusToolsWrapped = true;
      window.refreshActiveViewsAfterSync = wrapped;
    }
  }

  wrapSyncRefresh();
  document.addEventListener('DOMContentLoaded', wrapSyncRefresh);
})();
