/**
 * www/core/hazard_map_overlay.js
 * Zeichnet synchronisierte Gefahrenzonen (thw_gefahrenzonen_v1) inkl. 3 Schutzkreisen
 * und Wind-Ausbreitungssektor automatisch auf jeder Leaflet-Lagekarte.
 */
(function () {
  if (window.__FOKUS_HAZARD_OVERLAY__) return;
  window.__FOKUS_HAZARD_OVERLAY__ = true;

  const HAZARD_KEY = 'thw_gefahrenzonen_v1';
  const trackedMaps = [];
  const layerGroups = new WeakMap();

  const DIR_TO_DEG = {
    N: 0, NNO: 22.5, NO: 45, ONO: 67.5,
    O: 90, OSO: 112.5, SO: 135, SSO: 157.5,
    S: 180, SSW: 202.5, SW: 225, WSW: 247.5,
    W: 270, WNW: 292.5, NW: 315, NNW: 337.5
  };

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Destination point given start lat/lng, bearing (deg from North), distance (meters)
  function destPoint(lat, lng, bearingDeg, distMeters) {
    const R = 6371000;
    const brng = (bearingDeg * Math.PI) / 180;
    const lat1 = (lat * Math.PI) / 180;
    const lng1 = (lng * Math.PI) / 180;
    const dR = distMeters / R;
    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(dR) + Math.cos(lat1) * Math.sin(dR) * Math.cos(brng)
    );
    const lng2 = lng1 + Math.atan2(
      Math.sin(brng) * Math.sin(dR) * Math.cos(lat1),
      Math.cos(dR) - Math.sin(lat1) * Math.sin(lat2)
    );
    return [(lat2 * 180) / Math.PI, (lng2 * 180) / Math.PI];
  }

  function buildPlumeSector(lat, lng, windFromDeg, lengthMeters, halfAngleDeg = 22) {
    // Meteorologische Windrichtung = "aus" -> Ausbreitung in Gegenrichtung (+180°)
    const downwind = (windFromDeg + 180) % 360;
    const pts = [[lat, lng]];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = downwind - halfAngleDeg + (2 * halfAngleDeg * i) / steps;
      pts.push(destPoint(lat, lng, (a + 360) % 360, lengthMeters));
    }
    pts.push([lat, lng]);
    return { pts, downwind };
  }

  function renderHazardZonesOnMap(map) {
    if (!map || typeof L === 'undefined') return;
    let group = layerGroups.get(map);
    if (!group) {
      group = L.layerGroup().addTo(map);
      layerGroups.set(map, group);
    }
    group.clearLayers();

    let zones = [];
    try {
      zones = JSON.parse(localStorage.getItem(HAZARD_KEY) || '[]') || [];
    } catch (e) {
      zones = [];
    }
    if (!Array.isArray(zones)) return;

    zones.filter(z => z && z.active !== false && isFinite(Number(z.lat)) && isFinite(Number(z.lng))).forEach(z => {
      const lat = Number(z.lat);
      const lng = Number(z.lng);
      const r1 = Math.max(5, Number(z.r1) || 50);
      const r2 = Math.max(r1, Number(z.r2) || 100);
      const r3 = Math.max(r2, Number(z.r3) || 300);
      const windFrom = typeof z.windDeg === 'number' && !isNaN(z.windDeg)
        ? z.windDeg
        : (DIR_TO_DEG[String(z.windDir || 'W').toUpperCase()] ?? 270);

      // 3 konzentrische Zonen (außen nach innen zeichnen für Klickbarkeit)
      L.circle([lat, lng], {
        radius: r3, color: '#eab308', weight: 2, dashArray: '6,6', fillColor: '#eab308', fillOpacity: 0.08
      }).bindTooltip(`Äußere Absperrung (${r3} m) – ${z.name || 'Gefahrenzone'}`).addTo(group);

      L.circle([lat, lng], {
        radius: r2, color: '#f97316', weight: 2, fillColor: '#f97316', fillOpacity: 0.14
      }).bindTooltip(`Absperr-/Dekon-Bereich (${r2} m) – ${z.name || 'Gefahrenzone'}`).addTo(group);

      L.circle([lat, lng], {
        radius: r1, color: '#ef4444', weight: 2.5, fillColor: '#ef4444', fillOpacity: 0.24
      }).bindPopup(`
        <div style="font-size:12px; color:#0f172a; min-width:200px;">
          <strong style="color:#dc2626;">Gefahrenzone: ${esc(z.name || 'Unbenannt')}</strong><br>
          <b>Gefahrenbereich (Rot):</b> ${r1} m<br>
          <b>Dekon-/Arbeitsbereich (Orange):</b> ${r2} m<br>
          <b>Äußere Absperrung (Gelb):</b> ${r3} m<br>
          <b>Wind:</b> aus ${esc(z.windDir || '-')} (${windFrom}°) ${z.windSpeed ? '· ' + esc(z.windSpeed) : ''}<br>
          ${z.stoff ? `<b>Stoff/Lage:</b> ${esc(z.stoff)}` : ''}
        </div>
      `).addTo(group);

      // Ausbreitungskeil in Windabströmrichtung
      const plumeLen = Math.max(r3 * 1.25, Number(z.plumeLen) || r3 * 1.25);
      const { pts, downwind } = buildPlumeSector(lat, lng, windFrom, plumeLen, 22);
      L.polygon(pts, {
        color: '#a855f7', weight: 2, dashArray: '5,4', fillColor: '#a855f7', fillOpacity: 0.18
      }).bindTooltip(`Ausbreitungssektor (Wind aus ${z.windDir || windFrom + '°'} → Richtung ${Math.round(downwind)}°)`).addTo(group);

      // Windrichtungspfeil am Zentrum
      const arrowEnd = destPoint(lat, lng, downwind, Math.max(r2 * 0.9, 60));
      L.polyline([[lat, lng], arrowEnd], { color: '#9333ea', weight: 3 }).addTo(group);
      const arrowIcon = L.divIcon({
        className: '',
        html: `<div style="transform:rotate(${downwind}deg); width:22px; height:22px; display:flex; align-items:center; justify-content:center; color:#7e22ce; font-weight:900; font-size:16px; text-shadow:0 0 4px #fff;">▲</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });
      L.marker(arrowEnd, { icon: arrowIcon, interactive: false }).addTo(group);
    });
  }

  window.fokusRefreshHazardOverlays = function () {
    trackedMaps.forEach(m => renderHazardZonesOnMap(m));
  };

  if (typeof L !== 'undefined' && L.Map && typeof L.Map.addInitHook === 'function') {
    L.Map.addInitHook(function () {
      trackedMaps.push(this);
      setTimeout(() => renderHazardZonesOnMap(this), 150);
    });
  }

  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === HAZARD_KEY) window.fokusRefreshHazardOverlays();
  });
  window.addEventListener('thw-sync-updated', (e) => {
    const keys = (e && e.detail && e.detail.changedKeys) || [];
    if (keys.length === 0 || keys.includes(HAZARD_KEY)) {
      window.fokusRefreshHazardOverlays();
    }
  });
})();
