/**
 * offline_tiles.js – Kombinierter Offline- & Online-Kachel-Layer für Leaflet
 * - Auf dem Host (Electron): Nutzt fokus-tile:// (lädt zuerst von Festplatte, cached online automatisch nach – auch wenn Hotspot AUS ist!)
 * - Auf dem Tablet (HTTP-Hotspot): Lädt über /tiles/... vom Host-Server (zusätzlich durch sw.js auf dem Tablet gecacht)
 */

function createHybridOfflineTileLayer(type = 'osm', options = {}) {
  const maxZoom = options.maxZoom || 19;
  const safeType = type === 'sat' ? 'sat' : 'osm';
  const isElectron = Boolean(window.electronAPI && typeof window.electronAPI.tilesGetStats === 'function');

  const OfflineHybridLayer = L.TileLayer.extend({
    getTileUrl: function(coords) {
      const z = coords.z;
      const x = coords.x;
      const y = coords.y;

      if (isElectron) {
        return `fokus-tile://${safeType}/${z}/${x}/${y}.png`;
      }

      if (window.location.protocol.startsWith('http')) {
        return `/tiles/${safeType}/${z}/${x}/${y}.png`;
      }

      return safeType === 'sat'
        ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
        : `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`;
    }
  });

  return new OfflineHybridLayer('', {
    maxZoom,
    attribution: safeType === 'sat' ? 'Esri World Imagery / Offline-Cache' : 'Esri World Street Map / Offline-Cache'
  });
}

window.createHybridOfflineTileLayer = createHybridOfflineTileLayer;
