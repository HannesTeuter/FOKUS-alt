const defaultCheckpoints = [];
const defaultHelfer = [];
const defaultFahrzeuge = [];


let checkpoints = JSON.parse(localStorage.getItem('thw_cp_clean_v19')) || defaultCheckpoints;
let helferList = JSON.parse(localStorage.getItem('thw_helfer_clean_v19')) || defaultHelfer;
let fahrzeugeList = JSON.parse(localStorage.getItem('thw_fzg_clean_v19')) || defaultFahrzeuge;
let logs = JSON.parse(localStorage.getItem('thw_logs_clean_v19')) || [];
let logistikItems = JSON.parse(localStorage.getItem('thw_logistik_clean_v19')) || [];
let customRouteCoords = JSON.parse(localStorage.getItem('thw_custom_route')) || [];

let isMapLocked = localStorage.getItem('thw_map_locked') === '1';

let etbConfig = JSON.parse(localStorage.getItem('thw_etb_cfg')) || {
  status: true,
  funk: true,
  umzug: true,
  route: false,
  pinmove: false,
  stammdaten: false
};

let currentFilter = 'all';
let currentLogFilter = 'all';
let currentLogistikFilter = 'all';
let currentExportType = 'tel';
let isMapPicking = false;
let isFzgMapPicking = false;

let configTimes = JSON.parse(localStorage.getItem('thw_cfg_times')) || { t1: "12:00", t2: "12:30", t3: "18:00" };

function saveCheckpoints() { if (typeof persistCurrentMissionSnapshot === 'function') setTimeout(persistCurrentMissionSnapshot, 10); localStorage.setItem('thw_cp_clean_v19', JSON.stringify(checkpoints)); }
function saveHelfer() { if (typeof persistCurrentMissionSnapshot === 'function') setTimeout(persistCurrentMissionSnapshot, 10); localStorage.setItem('thw_helfer_clean_v19', JSON.stringify(helferList)); }
function saveFahrzeuge() { if (typeof persistCurrentMissionSnapshot === 'function') setTimeout(persistCurrentMissionSnapshot, 10); localStorage.setItem('thw_fzg_clean_v19', JSON.stringify(fahrzeugeList)); }
function saveLogs() { if (typeof persistCurrentMissionSnapshot === 'function') setTimeout(persistCurrentMissionSnapshot, 10); localStorage.setItem('thw_logs_clean_v19', JSON.stringify(logs)); }
function saveLogistik() { if (typeof persistCurrentMissionSnapshot === 'function') setTimeout(persistCurrentMissionSnapshot, 10); localStorage.setItem('thw_logistik_clean_v19', JSON.stringify(logistikItems)); }
function saveCustomRoute() { if (typeof persistCurrentMissionSnapshot === 'function') setTimeout(persistCurrentMissionSnapshot, 10); localStorage.setItem('thw_custom_route', JSON.stringify(customRouteCoords)); }

const eMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta') || 'null');
const uLat = (eMeta && parseFloat(eMeta.lat)) || 49.3540;
const uLng = (eMeta && parseFloat(eMeta.lng)) || 8.1460;
const map = L.map('map', { zoomControl: true }).setView([uLat, uLng], 15);
if (typeof createHybridOfflineTileLayer === 'function') {
  createHybridOfflineTileLayer('osm', { maxZoom: 18 }).addTo(map);
} else {
  L.tileLayer('https://{s}.tile.openstreetmap.de/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
}

function updateLockUi() {
  const btn = document.getElementById('btn-toggle-lock');
  if (!btn) return;
  if (isMapLocked) {
    btn.innerText = "Pins fixiert";
    btn.classList.add('locked');
  } else {
    btn.innerText = "Pins verschiebbar";
    btn.classList.remove('locked');
  }
}

function toggleMapLock() {
  isMapLocked = !isMapLocked;
  localStorage.setItem('thw_map_locked', isMapLocked ? '1' : '0');
  updateLockUi();
  rebuildMapMarkers();
  rebuildFzgMarkers();
}
updateLockUi();

map.pm.addControls({
  position: 'topleft',
  drawMarker: false,
  drawCircleMarker: false,
  drawPolyline: true,
  drawRectangle: true,
  drawPolygon: true,
  drawCircle: true,
  editMode: true,
  dragMode: false,
  cutPolygon: false,
  removalMode: true
});

let currentRouteLayer = null;

if (customRouteCoords && customRouteCoords.length > 0) {
  currentRouteLayer = L.polyline(customRouteCoords, {
    color: '#0047AB',
    weight: 6,
    opacity: 0.9,
    dashArray: '8, 8'
  }).addTo(map);
  attachRouteEvents(currentRouteLayer);
}

function attachRouteEvents(layer) {
  layer.on('pm:edit', function() {
    customRouteCoords = layer.getLatLngs().map(ll => [ll.lat, ll.lng]);
    saveCustomRoute();
    addLog("Umzugsstrecke angepasst.", 'status', 'route');
  });
}

map.pm.setPathOptions({
  color: '#0047AB',
  weight: 6,
  opacity: 0.9,
  dashArray: '8, 8'
});

map.on('pm:create', (e) => {
  if (e.layer instanceof L.Polyline && !(e.layer instanceof L.Polygon)) {
    if (currentRouteLayer) map.removeLayer(currentRouteLayer);
    currentRouteLayer = e.layer;
    currentRouteLayer.setStyle({ color: '#0047AB', weight: 6, opacity: 0.9, dashArray: '8, 8' });
    customRouteCoords = currentRouteLayer.getLatLngs().map(ll => [ll.lat, ll.lng]);
    saveCustomRoute();
    attachRouteEvents(currentRouteLayer);
    addLog("Umzugsstrecke angelegt.", 'status', 'route');
  }
});

map.on('pm:remove', (e) => {
  if (e.layer === currentRouteLayer) {
    currentRouteLayer = null;
    customRouteCoords = [];
    saveCustomRoute();
    addLog("Umzugsstrecke entfernt.", 'status', 'route');
  }
});

function getStatusColor(s) {
  if (s === 'Dicht') return 'var(--c-dicht)';
  if (s === 'Besetzt') return 'var(--c-besetzt)';
  if (s === 'Offen') return 'var(--c-offen)';
  return 'var(--c-aufg)';
}

function createPin(checkpoint, statusColor) {
  let ringClass = 'ring-warten';
  if (checkpoint.umzug === 'hier') ringClass = 'ring-hier';
  else if (checkpoint.umzug === 'durch') ringClass = 'ring-durch';

  const numMatch = checkpoint.name.match(/\d+/);
  const displayLabel = numMatch ? numMatch[0] : checkpoint.id;

  return L.divIcon({
    className: '',
    html: `
      <div class="pin-container">
        <div class="umzug-ring ${ringClass}"></div>
        <div class="pin-core" style="background:${statusColor}">${displayLabel}</div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17]
  });
}

function createFzgPin(fzg) {
  const label = fzg.typ ? fzg.typ.substring(0, 4) : 'KFZ';
  return L.divIcon({
    className: '',
    html: `<div class="fzg-pin" title="${fzg.funk}">${label}</div>`,
    iconSize: [32, 24],
    iconAnchor: [16, 12]
  });
}

const markers = {};
function rebuildMapMarkers() {
  Object.keys(markers).forEach(k => { if (markers[k]) map.removeLayer(markers[k]); delete markers[k]; });
  checkpoints.forEach(c => {
    // Pin ist beweglich, sofern die Karte global nicht gelockt ist und der Pin nicht individuell fixiert wurde
    const isDraggable = (!isMapLocked) && (!c.locked);

    const m = L.marker([c.lat, c.lng], { 
      icon: createPin(c, getStatusColor(c.status)), 
      draggable: isDraggable 
    }).addTo(map);

    m.on('dragend', function(e) {
      const pos = e.target.getLatLng();
      c.lat = parseFloat(pos.lat.toFixed(5));
      c.lng = parseFloat(pos.lng.toFixed(5));
      saveCheckpoints();
      addLog(`${c.name}: Position verschoben.`, 'status', 'pinmove');
    });
    updateMarkerPopup(c, m);
    markers[c.id] = m;
  });
}

const fzgMarkers = {};
function rebuildFzgMarkers() {
  Object.keys(fzgMarkers).forEach(k => { if (fzgMarkers[k]) map.removeLayer(fzgMarkers[k]); delete fzgMarkers[k]; });
  fahrzeugeList.forEach(f => {
    if (!f.lat || !f.lng) return;
    const fm = L.marker([f.lat, f.lng], {
      icon: createFzgPin(f),
      draggable: !isMapLocked
    }).addTo(map);

    fm.on('dragend', function(e) {
      const pos = e.target.getLatLng();
      f.lat = parseFloat(pos.lat.toFixed(5));
      f.lng = parseFloat(pos.lng.toFixed(5));
      saveFahrzeuge();
      renderFahrzeuge();
      addLog(`${f.typ} (${f.funk}): Standort verschoben.`, 'status', 'pinmove');
    });

    fm.bindPopup(`
      <div style="font-size:12px; min-width:200px; color:#0f172a;">
        <b style="color:#003399; font-size:13px;">${f.typ}</b><br>
        <b>Funk:</b> ${f.funk}<br>
        <b>Fahrer:</b> ${f.fahrer || '-'}<br>
        <b>Stärke:</b> ${f.staerke || '-'}<br>
        <b>Standort:</b> ${f.ort || '-'}<br>
        <div style="margin-top:8px;">
          <button class="btn-action" style="width:100%; justify-content:center;" onclick="openEditFzgModal('${f.id}')">Bearbeiten</button>
        </div>
      </div>
    `);
    fzgMarkers[f.id] = fm;
  });
}

function updateMarkerPopup(c, m) {
  const st = getStaerkeForCheckpoint(c.name);
  m.bindPopup(`
    <div style="font-size:12px; min-width:220px; color:#0f172a;">
      <b style="font-size:14px; color:#003399;">${c.name}</b><br>
      <b>Ort:</b> ${c.ort}<br>
      <b>Stärke:</b> ${st.zf}/${st.uf}/${st.he} = ${st.total}<br>
      <b>Posten:</b> ${c.fuehrer} | <b>Fzg:</b> ${c.fzg}<br>
      <b>Fixiert:</b> ${c.locked ? 'Ja' : 'Nein'}<br>
      <div style="margin: 6px 0;">
        <b>Verlauf:</b> 
        <span>${c.umzug==='hier'?'Vor Ort':(c.umzug==='durch'?'Durch':'Warten')}</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <b>Status:</b>
        <select style="font-size:11px; padding:3px 6px;" onchange="changeStatus('${c.id}', this.value)">
          <option value="Offen" ${c.status === 'Offen' ? 'selected':''}>Offen</option>
          <option value="Besetzt" ${c.status === 'Besetzt' ? 'selected':''}>Besetzt</option>
          <option value="Dicht" ${c.status === 'Dicht' ? 'selected':''}>Dicht</option>
          <option value="Aufgehoben" ${c.status === 'Aufgehoben' ? 'selected':''}>Aufgehoben</option>
        </select>
      </div>
      <button class="btn-action" style="width:100%; justify-content:center; background:#003399; color:white;" onclick="openQuickFunk('${c.id}')">Funkkontakt</button>
    </div>
  `);
}

map.on('click', function(e) {
  if (isMapPicking) {
    document.getElementById('edit-lat').value = e.latlng.lat.toFixed(5);
    document.getElementById('edit-lng').value = e.latlng.lng.toFixed(5);
    document.getElementById('modal-edit').style.display = 'flex';
    isMapPicking = false;
    map.getContainer().style.cursor = '';
  } else if (isFzgMapPicking) {
    document.getElementById('edit-fzg-lat').value = e.latlng.lat.toFixed(5);
    document.getElementById('edit-fzg-lng').value = e.latlng.lng.toFixed(5);
    document.getElementById('modal-fzg').style.display = 'flex';
    isFzgMapPicking = false;
    map.getContainer().style.cursor = '';
  }
});

function enableMapPickMode() {
  isMapPicking = true;
  document.getElementById('modal-edit').style.display = 'none';
  switchView('view-map', document.getElementById('nav-btn-map'));
  map.getContainer().style.cursor = 'crosshair';
}

function enableFzgMapPickMode() {
  isFzgMapPicking = true;
  document.getElementById('modal-fzg').style.display = 'none';
  switchView('view-map', document.getElementById('nav-btn-map'));
  map.getContainer().style.cursor = 'crosshair';
}

function getStaerkeForCheckpoint(cpName) {
  let zf = 0, uf = 0, he = 0;
  helferList.filter(h => h.sp && h.sp.toLowerCase().includes(cpName.toLowerCase())).forEach(h => {
    if (h.qual === 'ZF') zf++;
    else if (h.qual === 'UF') uf++;
    else he++;
  });
  return { zf, uf, he, total: zf + uf + he };
}

function calculateTotalStaerke() {
  let zf = 0, uf = 0, he = 0;
  helferList.forEach(h => {
    if (h.qual === 'ZF') zf++;
    else if (h.qual === 'UF') uf++;
    else he++;
  });
  let sum = zf + uf + he;
  const pill = document.getElementById('header-staerke');
  if (pill) pill.innerText = `${zf}/${uf}/${he} = ${sum}`;

  const infoBox = document.getElementById('info-staerke-details');
  if (infoBox) {
    infoBox.innerHTML = `
      <strong>Gesamtstärke THW:</strong> ${zf} / ${uf} / ${he} = <strong>${sum} Kräfte</strong><br>
      (Führung: ${zf} | Unterführung: ${uf} | Helfer: ${he})<br>
      <strong>Disponierte Fahrzeuge:</strong> ${fahrzeugeList.length}
    `;
  }
}

function switchHelferSubTab(tab) {
  if (tab === 'helfer') {
    document.getElementById('subview-helfer').style.display = 'block';
    document.getElementById('subview-fzg').style.display = 'none';
    document.getElementById('tab-helfer-btn').classList.add('active');
    document.getElementById('tab-fzg-btn').classList.remove('active');
  } else {
    document.getElementById('subview-helfer').style.display = 'none';
    document.getElementById('subview-fzg').style.display = 'block';
    document.getElementById('tab-helfer-btn').classList.remove('active');
    document.getElementById('tab-fzg-btn').classList.add('active');
    renderFahrzeuge();
  }
}

function renderHelferAssignCheckboxes(cpName) {
  const container = document.getElementById('helfer-assign-container');
  if (!container) return;
  container.innerHTML = '';

  if (helferList.length === 0) {
    container.innerHTML = '<span style="font-size:0.75rem; color:var(--text-muted);">Kein Personal im Bestand.</span>';
    return;
  }

  helferList.forEach(h => {
    const isAssigned = h.sp && cpName && h.sp.toLowerCase() === cpName.toLowerCase();
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.gap = '4px';
    label.style.fontSize = '0.75rem';
    label.style.cursor = 'pointer';
    label.style.padding = '2px 4px';
    label.innerHTML = `
      <input type="checkbox" value="${h.id}" class="helfer-assign-check" ${isAssigned ? 'checked' : ''}>
      ${h.name} (${h.qual})
    `;
    container.appendChild(label);
  });
}

function renderFzgSelectOptions(selectedFzg) {
  const sel = document.getElementById('edit-fzg-select');
  if (!sel) return;
  sel.innerHTML = '<option value="-">Kein Fahrzeug</option>';
  fahrzeugeList.forEach(f => {
    const opt = document.createElement('option');
    opt.value = `${f.typ} (${f.funk})`;
    if (selectedFzg && selectedFzg.includes(f.funk)) opt.selected = true;
    opt.innerText = `${f.typ} - ${f.funk}`;
    sel.appendChild(opt);
  });
}

function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll('#cp-filter-bar .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderList();
}

function renderList() {
  const container = document.getElementById('cards-container');
  if (!container) return;
  const q = (document.getElementById('search-box')?.value || '').toLowerCase();
  container.innerHTML = '';

  let stats = { Besetzt: 0, Dicht: 0, Offen: 0, Aufgehoben: 0 };
  const now = Date.now();

  if (checkpoints.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-muted); font-size:0.85rem; grid-column:1/-1;">Keine Sperrstellen erfasst.</div>`;
    if (document.getElementById('kpi-besetzt')) document.getElementById('kpi-besetzt').innerText = 0;
    if (document.getElementById('kpi-dicht')) document.getElementById('kpi-dicht').innerText = 0;
    if (document.getElementById('kpi-offen')) document.getElementById('kpi-offen').innerText = 0;
    if (document.getElementById('kpi-aufg')) document.getElementById('kpi-aufg').innerText = 0;
    if (document.getElementById('kpi-total')) document.getElementById('kpi-total').innerText = 0;
    if (document.getElementById('kpi-closed')) document.getElementById('kpi-closed').innerText = 0;
    if (document.getElementById('kpi-open')) document.getElementById('kpi-open').innerText = 0;
    calculateTotalStaerke();
    return;
  }

  checkpoints.forEach(c => {
    if (stats[c.status] !== undefined) stats[c.status]++;

    if (currentFilter === 'dicht' && c.status !== 'Dicht') return;
    if (currentFilter === 'besetzt' && c.status !== 'Besetzt') return;
    if (currentFilter === 'offen' && c.status !== 'Offen') return;
    if (currentFilter === 'not-dicht' && c.status === 'Dicht') return;
    if (currentFilter === 'passing' && c.umzug !== 'hier') return;

    if (q && !c.name.toLowerCase().includes(q) && !c.ort.toLowerCase().includes(q) && !c.fuehrer.toLowerCase().includes(q) && !c.fzg.toLowerCase().includes(q)) return;

    let diffMin = c.lastContact ? Math.round((now - c.lastContact) / 60000) : null;
    let diffText = diffMin === null ? "Kein Kontakt" : `Vor ${diffMin} min`;
    let st = getStaerkeForCheckpoint(c.name);

    const card = document.createElement('div');
    card.className = 'card';
    card.style.borderLeft = `5px solid ${getStatusColor(c.status)}`;
    card.innerHTML = `
      <div>
        <div class="card-head">
          <div>
            <span class="card-title">${c.name}</span>
            <span class="last-seen">| ${diffText}</span>
            ${c.locked ? '<span style="font-size:0.7rem; color:#f87171; font-weight:bold; margin-left:6px;">[Fixiert]</span>' : ''}
          </div>
          <select class="status-badge" style="background:${getStatusColor(c.status)}" onchange="changeStatus('${c.id}', this.value)">
            <option value="Offen" ${c.status === 'Offen' ? 'selected':''}>Offen</option>
            <option value="Besetzt" ${c.status === 'Besetzt' ? 'selected':''}>Besetzt</option>
            <option value="Dicht" ${c.status === 'Dicht' ? 'selected':''}>Dicht</option>
            <option value="Aufgehoben" ${c.status === 'Aufgehoben' ? 'selected':''}>Aufgehoben</option>
          </select>
        </div>
        <div class="card-sub">Ort: ${c.ort} | Stärke: ${st.zf}/${st.uf}/${st.he} = ${st.total}</div>
        <div class="card-desc">
          <strong>Posten:</strong> ${c.fuehrer} ${c.personal !== '-' ? ' | Personal: ' + c.personal : ''}<br>
          <strong>Fahrzeug:</strong> ${c.fzg} (Kraftfahrer: ${c.kfz_fahrer || c.fuehrer})<br>
          <strong>Material:</strong> ${c.mittel}<br>
          <strong>Auftrag:</strong> ${c.auftrag}
        </div>

        <div style="margin-top:10px;">
          <div style="font-size:0.7rem; font-weight:700; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">Fortschritt:</div>
          <div class="umzug-group">
            <button class="btn-umzug ${c.umzug==='warten'?'active-warten':''}" onclick="setUmzugStatus('${c.id}', 'warten')">Warten</button>
            <button class="btn-umzug ${c.umzug==='hier'?'active-hier':''}" onclick="setUmzugStatus('${c.id}', 'hier')">Vor Ort</button>
            <button class="btn-umzug ${c.umzug==='durch'?'active-durch':''}" onclick="setUmzugStatus('${c.id}', 'durch')">Durch</button>
          </div>
        </div>
      </div>

      <div class="card-actions">
        ${c.phone ? `<a href="tel:${c.phone}" class="btn-action btn-call">Tel: ${c.phone}</a>` : ''}
        <button class="btn-action" style="background:var(--thw-blue); color:white;" onclick="openQuickFunk('${c.id}')">Funk</button>
        <button class="btn-action" onclick="openEditModal('${c.id}')">Bearbeiten</button>
        <button class="btn-action" onclick="zoomToPin('${c.id}')">Karte</button>
      </div>
    `;
    container.appendChild(card);
  });

  if (document.getElementById('kpi-besetzt')) document.getElementById('kpi-besetzt').innerText = stats.Besetzt;
  if (document.getElementById('kpi-dicht')) document.getElementById('kpi-dicht').innerText = stats.Dicht;
  if (document.getElementById('kpi-offen')) document.getElementById('kpi-offen').innerText = stats.Offen;
  if (document.getElementById('kpi-aufg')) document.getElementById('kpi-aufg').innerText = stats.Aufgehoben;
  if (document.getElementById('kpi-total')) document.getElementById('kpi-total').innerText = checkpoints.length;
  if (document.getElementById('kpi-closed')) document.getElementById('kpi-closed').innerText = stats.Dicht;
  if (document.getElementById('kpi-open')) document.getElementById('kpi-open').innerText = stats.Offen + stats.Aufgehoben;
  calculateTotalStaerke();
}

function bulkCloseAllCheckpoints() {
  if (checkpoints.length === 0) return alert("Keine Sperrstellen vorhanden.");
  if (!confirm("Befehl: Alle offenen Sperrstellen auf 'Dicht' setzen?")) return;
  let count = 0;
  checkpoints.forEach(c => {
    if (c.status !== 'Dicht' && c.status !== 'Aufgehoben') {
      c.status = 'Dicht';
      c.lastContact = Date.now();
      count++;
      if (markers[c.id]) markers[c.id].setIcon(createPin(c, getStatusColor('Dicht')));
    }
  });
  saveCheckpoints();
  addLog(`BEFEHL: ${count} Sperrstellen geschlossen (Dicht).`, 'status', 'status');
  renderList();
}

function cascadeReleaseNext() {
  const nextCandidate = checkpoints.find(c => c.status === 'Dicht' && c.umzug === 'durch');
  if (!nextCandidate) {
    const fallback = checkpoints.find(c => c.status === 'Dicht');
    if (!fallback) return alert("Keine geschlossenen Sperren vorhanden.");
    if (confirm(`Sperre aufheben: ${fallback.name} (${fallback.ort})?`)) changeStatus(fallback.id, 'Aufgehoben');
    return;
  }
  if (confirm(`Folgesperre nach Durchlauf aufheben:\n${nextCandidate.name} (${nextCandidate.ort})?`)) {
    changeStatus(nextCandidate.id, 'Aufgehoben');
  }
}

// ---------------- SPERRSTELLEN MODAL & SPEICHERN ----------------
function openNewCheckpointModal() {
  document.getElementById('edit-modal-title').innerText = "Neue Sperrstelle anlegen";
  document.getElementById('edit-id').value = "new";
  document.getElementById('edit-name').value = `Sperrstelle ${checkpoints.length + 1}`;
  document.getElementById('edit-ort').value = "";
  document.getElementById('edit-fuehrer').value = "";
  document.getElementById('edit-phone').value = "";
  document.getElementById('edit-mittel').value = "Baken, Schrankenzaun";
  document.getElementById('edit-auftrag').value = "Zufahrt sperren";
  
  const lockEl = document.getElementById('edit-locked');
  if (lockEl) lockEl.checked = false;

  const cCenter = map.getCenter();
  document.getElementById('edit-lat').value = cCenter.lat.toFixed(5);
  document.getElementById('edit-lng').value = cCenter.lng.toFixed(5);
  document.getElementById('btn-delete-checkpoint').style.display = 'none';

  renderHelferAssignCheckboxes("");
  renderFzgSelectOptions("");
  document.getElementById('modal-edit').style.display = 'flex';
}

function openEditModal(id) {
  const c = checkpoints.find(x => String(x.id) === String(id));
  if (!c) return;
  document.getElementById('edit-modal-title').innerText = `${c.name} bearbeiten`;
  document.getElementById('edit-id').value = c.id;
  document.getElementById('edit-name').value = c.name;
  document.getElementById('edit-ort').value = c.ort;
  document.getElementById('edit-fuehrer').value = c.fuehrer;
  document.getElementById('edit-phone').value = c.phone || '';
  document.getElementById('edit-mittel').value = c.mittel || 'Baken, Schrankenzaun';
  document.getElementById('edit-auftrag').value = c.auftrag || 'Zufahrt sperren';
  document.getElementById('edit-lat').value = c.lat;
  document.getElementById('edit-lng').value = c.lng;

  const lockEl = document.getElementById('edit-locked');
  if (lockEl) lockEl.checked = !!c.locked;

  document.getElementById('btn-delete-checkpoint').style.display = 'inline-flex';

  renderHelferAssignCheckboxes(c.name);
  renderFzgSelectOptions(c.fzg);
  document.getElementById('modal-edit').style.display = 'flex';
}

function saveEditCheckpoint() {
  const idVal = document.getElementById('edit-id').value;
  const name = document.getElementById('edit-name').value.trim() || `Sperrstelle ${checkpoints.length + 1}`;
  const ort = document.getElementById('edit-ort').value.trim() || "Bereich";
  const lat = parseFloat(document.getElementById('edit-lat').value) || map.getCenter().lat;
  const lng = parseFloat(document.getElementById('edit-lng').value) || map.getCenter().lng;
  const fzgVal = document.getElementById('edit-fzg-select') ? document.getElementById('edit-fzg-select').value : "-";
  const lockEl = document.getElementById('edit-locked');
  const locked = lockEl ? lockEl.checked : false;

  if (idVal === "new") {
    const nextId = 'cp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const newCp = {
      id: nextId,
      name: name,
      lat: lat,
      lng: lng,
      ort: ort,
      fuehrer: document.getElementById('edit-fuehrer').value.trim() || "-",
      phone: document.getElementById('edit-phone').value.trim() || "",
      personal: "-",
      kfz_fahrer: document.getElementById('edit-fuehrer').value.trim() || "-",
      fzg: fzgVal,
      mittel: document.getElementById('edit-mittel').value.trim() || "Absperrmaterial",
      auftrag: document.getElementById('edit-auftrag').value.trim() || "Zufahrt sperren",
      status: "Offen",
      umzug: "warten",
      locked: locked,
      lastContact: null
    };
    checkpoints.push(newCp);
    addLog(`Sperrstelle angelegt: ${newCp.name}`, 'status', 'stammdaten');
  } else {
    const c = checkpoints.find(x => String(x.id) === String(idVal));
    if (c) {
      c.name = name;
      c.ort = ort;
      c.lat = lat;
      c.lng = lng;
      c.fuehrer = document.getElementById('edit-fuehrer').value.trim();
      c.phone = document.getElementById('edit-phone').value.trim();
      c.fzg = fzgVal;
      c.mittel = document.getElementById('edit-mittel').value.trim();
      c.auftrag = document.getElementById('edit-auftrag').value.trim();
      c.locked = locked;
      addLog(`${c.name}: Stammdaten geändert.`, 'status', 'stammdaten');
    }
  }

  // Zugeordnete Kräfte synchronisieren
  const checkedHelfers = Array.from(document.querySelectorAll('.helfer-assign-check:checked')).map(c => String(c.value));
  helferList.forEach(h => {
    if (checkedHelfers.includes(String(h.id))) {
      h.sp = name;
    } else if (h.sp && h.sp.toLowerCase() === name.toLowerCase()) {
      h.sp = '';
    }
  });

  saveHelfer();
  saveCheckpoints();
  rebuildMapMarkers();
  renderList();
  renderHelfer();
  document.getElementById('modal-edit').style.display = 'none';
}

function deleteCurrentCheckpoint() {
  const id = document.getElementById('edit-id').value;
  const c = checkpoints.find(x => String(x.id) === String(id));
  if (!c) return;
  if (confirm(`Sperrstelle '${c.name}' löschen?`)) {
    checkpoints = checkpoints.filter(x => String(x.id) !== String(id));
    if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync('thw_cp_clean_v19', id);
    if (markers[c.id]) { map.removeLayer(markers[c.id]); delete markers[c.id]; }
    saveCheckpoints();
    rebuildMapMarkers();
    renderList();
    addLog(`Sperrstelle entfernt: ${c.name}`, 'status', 'stammdaten');
    document.getElementById('modal-edit').style.display = 'none';
  }
}

function setUmzugStatus(id, state) {
  const c = checkpoints.find(x => String(x.id) === String(id));
  if (c) {
    c.umzug = state;
    c.lastContact = Date.now();
    saveCheckpoints();
    if (markers[id]) {
      markers[id].setIcon(createPin(c, getStatusColor(c.status)));
      updateMarkerPopup(c, markers[id]);
    }
    let txt = state === 'hier' ? 'Vor Ort eingetroffen' : (state === 'durch' ? 'Vollständig durchgelaufen' : 'Status: Warten');
    addLog(`${c.name}: ${txt}`, 'umzug', 'umzug');
    renderList();
  }
}

function changeStatus(id, newStatus) {
  const c = checkpoints.find(x => String(x.id) === String(id));
  if (c) {
    c.status = newStatus;
    c.lastContact = Date.now();
    saveCheckpoints();
    if (markers[id]) {
      markers[id].setIcon(createPin(c, getStatusColor(newStatus)));
      updateMarkerPopup(c, markers[id]);
    }
    addLog(`${c.name}: Status "${newStatus}"`, 'status', 'status');
    renderList();
  }
}

function openQuickFunk(id) {
  const c = checkpoints.find(x => String(x.id) === String(id));
  if (!c) return;
  document.getElementById('quick-funk-id').value = c.id;
  document.getElementById('quick-funk-title').innerText = `Funk: ${c.name} (${c.fuehrer})`;
  document.getElementById('quick-custom-text').value = '';
  document.getElementById('modal-quick-funk').style.display = 'flex';
  setTimeout(() => document.getElementById('quick-custom-text').focus(), 150);
}

function selectQuickTemplate(textTemplate) {
  const txtArea = document.getElementById('quick-custom-text');
  txtArea.value = textTemplate;
  txtArea.focus();
  txtArea.selectionStart = txtArea.selectionEnd = txtArea.value.length;
}

function submitCustomQuickFunk() {
  const id = document.getElementById('quick-funk-id').value;
  const c = checkpoints.find(x => String(x.id) === String(id));
  const customTxt = document.getElementById('quick-custom-text').value.trim();
  if (!customTxt) return alert("Meldungstext erforderlich.");

  if (c) {
    c.lastContact = Date.now();
    saveCheckpoints();
    if (markers[id]) updateMarkerPopup(c, markers[id]);

    if (customTxt.toLowerCase().includes('materialnachforderung:')) {
      const rawItems = customTxt.split(/materialnachforderung:/i)[1];
      if (rawItems && rawItems.trim()) {
        rawItems.split(',').map(s => s.trim()).filter(s => s.length > 0).forEach(mat => {
          logistikItems.unshift({ id: Date.now() + Math.random(), checkpointName: c.name, text: mat, status: 'Offen', timestamp: Date.now() });
        });
        saveLogistik();
      }
    }
    addLog(`Funk ${c.name} (${c.fuehrer}): ${customTxt}`, 'funk', 'funk');
    document.getElementById('modal-quick-funk').style.display = 'none';
    renderList();
    renderLogistik();
  }
}

function addManualLog() {
  const inp = document.getElementById('log-input');
  if (inp.value.trim()) { addLog(inp.value.trim(), 'allg'); inp.value = ''; }
}

function sortLogsChronologically() {
  logs.sort((a, b) => {
    const timeA = (a.time || "00:00").padStart(8, '0');
    const timeB = (b.time || "00:00").padStart(8, '0');
    if (timeA === timeB) return (b.id || 0) - (a.id || 0);
    return timeB.localeCompare(timeA);
  });
}

function setLogFilter(f, btn) {
  currentLogFilter = f;
  document.querySelectorAll('#etb-filter-bar .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderLogs();
}

function renderLogs() {
  const list = document.getElementById('log-list');
  if (!list) return;
  const search = (document.getElementById('log-search-box')?.value || '').toLowerCase();
  list.innerHTML = '';

  sortLogsChronologically();

  const filtered = logs.filter(l => {
    if (currentLogFilter === 'funk' && l.type !== 'funk') return false;
    if (currentLogFilter === 'umzug' && l.type !== 'umzug') return false;
    if (currentLogFilter === 'status' && l.type !== 'status') return false;
    if (currentLogFilter === 'alarm' && l.type !== 'alarm') return false;
    if (search && !l.text.toLowerCase().includes(search) && !l.time.toLowerCase().includes(search)) return false;
    return true;
  });

  if (!filtered.length) {
    list.innerHTML = `<div style="text-align:center; padding:15px; color:var(--text-muted); font-size:0.85rem;">Keine ETB-Einträge erfasst.</div>`;
    return;
  }

  filtered.forEach(l => {
    const item = document.createElement('div');
    item.className = 'log-item';
    if (l.type === 'alarm') item.style.borderLeftColor = '#dc2626';
    else if (l.type === 'umzug') item.style.borderLeftColor = '#eab308';
    else if (l.type === 'status') item.style.borderLeftColor = '#f59e0b';
    item.innerHTML = `
      <div style="flex:1;"><span class="log-time">${l.time}</span><span>${l.text}</span></div>
    `;
    list.appendChild(item);
  });
}

function addManualLogistikItem() {
  const inp = document.getElementById('logistik-input');
  if (!inp.value.trim()) return;
  logistikItems.unshift({ id: Date.now(), checkpointName: 'Manuell', text: inp.value.trim(), status: 'Offen', timestamp: Date.now() });
  saveLogistik();
  inp.value = '';
  renderLogistik();
}

function setLogistikFilter(f, btn) {
  currentLogistikFilter = f;
  document.querySelectorAll('#logistik-filter-bar .filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderLogistik();
}

function renderLogistik() {
  const container = document.getElementById('logistik-list');
  if (!container) return;
  const sort = document.getElementById('logistik-sort') ? document.getElementById('logistik-sort').value : 'newest';
  container.innerHTML = '';

  let openCount = logistikItems.filter(i => i.status === 'Offen').length;
  const navBtn = document.getElementById('nav-btn-logistik');
  if (navBtn) navBtn.innerHTML = openCount > 0 ? `Logistik <span class="nav-badge" style="background:#ef4444; color:white; border-radius:10px; padding:1px 6px; font-size:0.65rem; margin-left:4px;">${openCount}</span>` : 'Logistik';

  let items = [...logistikItems];
  if (currentLogistikFilter !== 'all') items = items.filter(i => i.status === currentLogistikFilter);

  if (sort === 'newest') items.sort((a,b) => b.timestamp - a.timestamp);
  else if (sort === 'oldest') items.sort((a,b) => a.timestamp - b.timestamp);
  else if (sort === 'sp') items.sort((a,b) => (a.checkpointName || '').localeCompare(b.checkpointName || ''));

  if (items.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:15px; color:var(--text-muted); font-size:0.85rem; grid-column: 1 / -1;">Keine Anforderungen vorhanden.</div>`;
    return;
  }

  items.forEach(item => {
    const div = document.createElement('div');
    div.className = 'card';
    div.style.borderLeft = `5px solid ${item.status === 'Erledigt' ? '#10b981' : (item.status === 'Bauhof informiert' ? '#f59e0b' : '#ef4444')}`;
    div.innerHTML = `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <span style="font-size:0.75rem; font-weight:bold; color:var(--thw-blue-light); margin-right:4px;">[${item.checkpointName || 'Allgemein'}]</span>
            <span style="font-weight:700; font-size:0.85rem;">${item.text}</span>
          </div>
          <button class="btn-action" style="font-size:0.75rem; padding:4px 8px;" onclick="cycleLogistikStatus('${item.id}')">${item.status}</button>
        </div>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:6px; margin-top:10px;">
        <button class="btn-action" style="padding:4px 7px;" onclick="openEditLogistikModal('${item.id}')">Bearbeiten</button>
        <button class="btn-action btn-danger" style="padding:4px 7px;" onclick="deleteLogistikItem('${item.id}')">Löschen</button>
      </div>
    `;
    container.appendChild(div);
  });
}

function cycleLogistikStatus(id) {
  const item = logistikItems.find(x => String(x.id) === String(id));
  if (item) {
    if (item.status === 'Offen') item.status = 'Bauhof informiert';
    else if (item.status === 'Bauhof informiert') item.status = 'Erledigt';
    else item.status = 'Offen';
    saveLogistik();
    renderLogistik();
  }
}

function openEditLogistikModal(id) {
  const item = logistikItems.find(x => String(x.id) === String(id));
  if (!item) return;
  document.getElementById('edit-logistik-id').value = item.id;
  document.getElementById('edit-logistik-text').value = item.text;
  document.getElementById('edit-logistik-status').value = item.status;
  document.getElementById('modal-edit-logistik').style.display = 'flex';
}

function saveEditLogistik() {
  const id = document.getElementById('edit-logistik-id').value;
  const item = logistikItems.find(x => String(x.id) === String(id));
  if (item) {
    item.text = document.getElementById('edit-logistik-text').value.trim();
    item.status = document.getElementById('edit-logistik-status').value;
    saveLogistik();
    renderLogistik();
    document.getElementById('modal-edit-logistik').style.display = 'none';
  }
}

function deleteLogistikItem(id) {
  if (confirm("Anforderung löschen?")) {
    logistikItems = logistikItems.filter(x => String(x.id) !== String(id));
    if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync('thw_logistik_clean_v19', id);
    saveLogistik();
    renderLogistik();
  }
}

function saveAll() {
  localStorage.setItem('thw_cp_clean_v19', JSON.stringify(checkpoints));
  localStorage.setItem('thw_helfer_clean_v19', JSON.stringify(helferList));
  localStorage.setItem('thw_fzg_clean_v19', JSON.stringify(fahrzeugeList));
  localStorage.setItem('thw_logistik_clean_v19', JSON.stringify(logistikItems));
  localStorage.setItem('thw_custom_route', JSON.stringify(customRouteCoords));
  localStorage.setItem('thw_cfg_times', JSON.stringify(configTimes));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

function addLog(text, type = 'info') {
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Umzug',
      text: text,
      veranlassung: type === 'alarm' ? 'CODE 666' : 'Streckendienst'
    });
  }
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof renderEtbSideDrawerFeed === 'function') renderEtbSideDrawerFeed();
  if (document.getElementById('view-etb')?.classList.contains('active') && typeof renderEmbeddedEtbView === 'function') {
    renderEmbeddedEtbView('embedded-etb-root');
  }
}

function generateReport(type) {
  currentExportType = type;
  const txtArea = document.getElementById('export-output');
  let out = "";
  const now = new Date().toLocaleTimeString('de-DE');
  const today = new Date().toLocaleDateString('de-DE');

  if (type === 'tel') {
    const dicht = checkpoints.filter(c => c.status === 'Dicht').length;
    const passing = checkpoints.filter(c => c.umzug === 'hier').map(c => c.name).join(', ') || 'Keine';
    const done = checkpoints.filter(c => c.umzug === 'durch').map(c => c.name).join(', ') || 'Keine';
    const openMat = logistikItems.filter(i => i.status === 'Offen').map(i => `${i.checkpointName}: ${i.text}`).join('; ') || 'Keine Bedarfe';

    out += `LAGEMELDUNG SPERRDIENST\n`;
    out += `Meldungszeit: ${today} - ${now}\n\n`;
    out += `1. EIGENE LAGE:\n   - Sperrstellen: ${dicht}/${checkpoints.length} Dicht\n   - Stärke: ${document.getElementById('header-staerke').innerText}\n\n`;
    out += `2. VERLAUF:\n   - Aktuell vor Ort bei: ${passing}\n   - Durchgelaufen bei: ${done}\n\n`;
    out += `3. MATERIAL / LOGISTIK:\n   - Bedarfe: ${openMat}\n`;
  } else if (type === 'helfer') {
    out += `PERSONALÜBERSICHT (${today} - ${now})\nStärke: ${document.getElementById('header-staerke').innerText}\n\n`;
    helferList.forEach(h => {
      out += `- ${h.name.padEnd(20)} | Qual: ${h.qual.padEnd(3)} | ${(h.sp||'-').padEnd(18)} | ${h.role || '-'} ${h.phone ? '('+h.phone+')':''}\n`;
    });
  } else if (type === 'fzg') {
    out += `FAHRZEUGÜBERSICHT (${today} - ${now})\n\n`;
    fahrzeugeList.forEach(f => {
      out += `- ${f.typ.padEnd(14)} | ${f.funk.padEnd(24)} | Stärke: ${(f.staerke||'-').padEnd(10)} | Fahrer: ${(f.fahrer||'-').padEnd(18)} | Ort: ${f.ort||'-'}\n`;
    });
  } else if (type === 'lage') {
    const dicht = checkpoints.filter(c => c.status === 'Dicht').length;
    out += `LAGEÜBERSICHT SPERREN (${today} - ${now})\nStatus: ${dicht}/${checkpoints.length} Dicht\n\n`;
    checkpoints.forEach(c => {
      out += `- ${c.name.padEnd(16)} | Status: ${c.status.padEnd(10)} | Ablauf: ${c.umzug} | Ort: ${c.ort} (${c.fuehrer})\n`;
    });
  } else if (type === 'etb') {
    out += `EINSATZTAGEBUCH (${today} - ${now})\n\n`;
    sortLogsChronologically();
    logs.slice().reverse().forEach(l => { out += `[${l.time}] (${l.type.toUpperCase()}) ${l.text}\n`; });
  } else if (type === 'postenplan') {
    out += `POSTENPLAN\n\n`;
    checkpoints.forEach(c => {
      let st = getStaerkeForCheckpoint(c.name);
      out += `[${c.name}] ${c.ort}\n  Stärke: ${st.zf}/${st.uf}/${st.he} = ${st.total} | Postenführer: ${c.fuehrer}\n  Personal: ${c.personal}\n  Fahrzeug: ${c.fzg} (${c.kfz_fahrer || c.fuehrer})\n  Material: ${c.mittel}\n  Status: ${c.status} | Ablauf: ${c.umzug}\n\n`;
    });
  } else if (type === 'backup') {
    out += `Kennung;Ort;Status;Verlauf;Postenführer;Telefon;Personal;Fahrzeug;Kraftfahrer;Ausstattung;Auftrag\n`;
    checkpoints.forEach(c => {
      out += `"${c.name}";"${c.ort}";"${c.status}";"${c.umzug}";"${c.fuehrer}";"${c.phone||''}";"${c.personal}";"${c.fzg}";"${c.kfz_fahrer || c.fuehrer}";"${c.mittel}";"${c.auftrag}"\n`;
    });
  }
  txtArea.value = out;
}

function copyExportText() {
  const txt = document.getElementById('export-output').value;
  if (!txt) return alert("Bericht auswählen.");
  navigator.clipboard.writeText(txt).then(() => alert("Kopiert."));
}

function downloadExportFile() {
  const txt = document.getElementById('export-output').value;
  if (!txt) return alert("Bericht auswählen.");
  let fn = currentExportType === 'backup' ? `Sperren_Daten_${Date.now()}.csv` : `Lagemeldung_${Date.now()}.txt`;
  let mime = currentExportType === 'backup' ? 'text/csv;charset=utf-8;' : 'text/plain;charset=utf-8';
  let content = currentExportType === 'backup' ? "\uFEFF" + txt : txt;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = fn;
  a.click();
}

function printFullReport() {
  const overlay = document.getElementById('print-overlay');
  const content = document.getElementById('print-content');
  const now = new Date().toLocaleString('de-DE');

  content.innerHTML = `
    <div style="font-family:sans-serif; line-height:1.45;">
      <h2 style="color:#003399; margin-bottom:4px;">THW EINSATZABSCHNITTSLEITUNG SPERRDIENST</h2>
      <div style="font-size:0.8rem; color:#64748b; margin-bottom:16px;">Stand: ${now} | Stärke: ${document.getElementById('header-staerke').innerText}</div>

      <h3 style="font-size:0.95rem; margin-top:16px; border-bottom:1px solid #003399; padding-bottom:4px;">1. Sperrstellen</h3>
      <table class="print-table">
        <thead>
          <tr><th>Nr.</th><th>Ort</th><th>Stärke</th><th>Status</th><th>Ablauf</th><th>Postenführer</th><th>Fahrzeug</th></tr>
        </thead>
        <tbody>
          ${checkpoints.map(c => {
            let st = getStaerkeForCheckpoint(c.name);
            return `<tr>
              <td><b>${c.name}</b></td>
              <td>${c.ort}</td>
              <td>${st.zf}/${st.uf}/${st.he}</td>
              <td><b>${c.status}</b></td>
              <td>${c.umzug}</td>
              <td>${c.fuehrer}${c.phone ? '(' + c.phone + ')' : ''}</td>
              <td>${c.fzg}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>

      <h3 style="font-size:0.95rem; margin-top:16px; border-bottom:1px solid #003399; padding-bottom:4px;">2. Fahrzeuge</h3>
      <table class="print-table">
        <thead>
          <tr><th>Typ</th><th>Funkrufname</th><th>Fahrer</th><th>Stärke</th><th>Standort</th></tr>
        </thead>
        <tbody>
          ${fahrzeugeList.map(f => `
            <tr>
              <td><b>${f.typ}</b></td>
              <td>${f.funk}</td>
              <td>${f.fahrer || '-'}</td>
              <td>${f.staerke || '-'}</td>
              <td>${f.ort || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  overlay.style.display = 'block';
}

function closePrintReport() {
  document.getElementById('print-overlay').style.display = 'none';
}

function parseTodayTime(timeStr) {
  const parts = timeStr.split(':');
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), parseInt(parts[0], 10), parseInt(parts[1], 10), 0);
}

function updateTimeLabels() {
  if (document.getElementById('lbl-time-1')) document.getElementById('lbl-time-1').innerText = configTimes.t1;
  if (document.getElementById('lbl-time-2')) document.getElementById('lbl-time-2').innerText = configTimes.t2;
  if (document.getElementById('lbl-time-3')) document.getElementById('lbl-time-3').innerText = configTimes.t3;
}

function openTimeModal() {
  document.getElementById('time-cfg-1').value = configTimes.t1;
  document.getElementById('time-cfg-2').value = configTimes.t2;
  document.getElementById('time-cfg-3').value = configTimes.t3;
  document.getElementById('modal-times').style.display = 'flex';
}

function closeTimeModal(save) {
  if (save) {
    configTimes = {
      t1: document.getElementById('time-cfg-1').value || "12:00",
      t2: document.getElementById('time-cfg-2').value || "12:30",
      t3: document.getElementById('time-cfg-3').value || "18:00"
    };
    localStorage.setItem('thw_cfg_times', JSON.stringify(configTimes));
    updateTimeLabels();
    addLog(`Zeitplan: Bezug ${configTimes.t1} | Dicht ${configTimes.t2} | Freigabe ${configTimes.t3}`, 'status', 'stammdaten');
  }
  document.getElementById('modal-times').style.display = 'none';
  updateClockAndTimer();
}

function updateClockAndTimer() {
  const now = new Date();
  document.getElementById('clock-display').innerText = now.toLocaleTimeString('de-DE');

  const target1 = parseTodayTime(configTimes.t1);
  const target2 = parseTodayTime(configTimes.t2);
  const target3 = parseTodayTime(configTimes.t3);

  let txt = "";
  if (now < target1) {
    let diffMin = Math.round((target1 - now) / 60000);
    txt = `Noch ${diffMin} min bis Postenbezug (${configTimes.t1})`;
  } else if (now < target2) {
    let diffMin = Math.round((target2 - now) / 60000);
    txt = `Noch ${diffMin} min bis Vollsperrung (${configTimes.t2})`;
  } else if (now < target3) {
    let diffMin = Math.round((target3 - now) / 60000);
    txt = `Noch ${diffMin} min bis Freigabe (${configTimes.t3})`;
  } else {
    txt = "Phasen abgeschlossen";
  }
  if (document.getElementById('countdown-text')) document.getElementById('countdown-text').innerText = txt;
}
setInterval(updateClockAndTimer, 1000);
updateClockAndTimer();

// ---------------- LIVE-SUMME FAHRZEUGE ----------------
function updateFzgStaerkeSum() {
  const zf = parseInt(document.getElementById('edit-fzg-st-zf')?.value, 10) || 0;
  const uf = parseInt(document.getElementById('edit-fzg-st-uf')?.value, 10) || 0;
  const he = parseInt(document.getElementById('edit-fzg-st-he')?.value, 10) || 0;
  const sumEl = document.getElementById('edit-fzg-st-sum');
  if (sumEl) sumEl.innerText = (zf + uf + he);
}

function renderFahrzeuge() {
  const tbody = document.getElementById('fzg-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (fahrzeugeList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:16px; color:var(--text-muted);">Keine Fahrzeuge erfasst.</td></tr>`;
    return;
  }

  fahrzeugeList.forEach(f => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${f.typ}</strong></td>
      <td><code>${f.funk}</code></td>
      <td>${f.fahrer || '-'}</td>
      <td>${f.staerke || '-'}</td>
      <td>${f.ort || '-'}</td>
      <td style="text-align:right; white-space:nowrap;">
        ${f.lat && f.lng ? `<button class="btn-action" style="padding:3px 7px; margin-right:4px;" onclick="zoomToFzg('${f.id}')">Karte</button>` : ''}
        <button class="btn-action" style="padding:3px 7px;" onclick="openEditFzgModal('${f.id}')">Bearbeiten</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function zoomToFzg(id) {
  const f = fahrzeugeList.find(x => String(x.id) === String(id));
  if (f && f.lat && f.lng) {
    switchView('view-map', document.getElementById('nav-btn-map'));
    map.setView([f.lat, f.lng], 17);
    if (fzgMarkers[id]) fzgMarkers[id].openPopup();
  }
}

function openNewFzgModal() {
  document.getElementById('fzg-modal-title').innerText = "Fahrzeug erfassen";
  document.getElementById('edit-fzg-id').value = "new";
  document.getElementById('edit-fzg-typ').value = "";
  document.getElementById('edit-fzg-funk').value = "Heros ";
  document.getElementById('edit-fzg-fahrer').value = "";
  
  if (document.getElementById('edit-fzg-st-zf')) {
    document.getElementById('edit-fzg-st-zf').value = 0;
    document.getElementById('edit-fzg-st-uf').value = 1;
    document.getElementById('edit-fzg-st-he').value = 1;
    updateFzgStaerkeSum();
  } else if (document.getElementById('edit-fzg-staerke')) {
    document.getElementById('edit-fzg-staerke').value = "0/1/1 = 2";
  }

  document.getElementById('edit-fzg-ort').value = "";
  const center = map.getCenter();
  document.getElementById('edit-fzg-lat').value = center.lat.toFixed(5);
  document.getElementById('edit-fzg-lng').value = center.lng.toFixed(5);
  document.getElementById('btn-delete-fzg').style.display = 'none';
  document.getElementById('modal-fzg').style.display = 'flex';
}

function openEditFzgModal(id) {
  const f = fahrzeugeList.find(x => String(x.id) === String(id));
  if (!f) return;
  document.getElementById('fzg-modal-title').innerText = `${f.typ} bearbeiten`;
  document.getElementById('edit-fzg-id').value = f.id;
  document.getElementById('edit-fzg-typ').value = f.typ;
  document.getElementById('edit-fzg-funk').value = f.funk;
  document.getElementById('edit-fzg-fahrer').value = f.fahrer || "";

  if (document.getElementById('edit-fzg-st-zf')) {
    const m = (f.staerke || '').match(/(\d+)\/(\d+)\/(\d+)/);
    document.getElementById('edit-fzg-st-zf').value = m ? m[1] : 0;
    document.getElementById('edit-fzg-st-uf').value = m ? m[2] : 0;
    document.getElementById('edit-fzg-st-he').value = m ? m[3] : 0;
    updateFzgStaerkeSum();
  } else if (document.getElementById('edit-fzg-staerke')) {
    document.getElementById('edit-fzg-staerke').value = f.staerke || "";
  }

  document.getElementById('edit-fzg-ort').value = f.ort || "";
  document.getElementById('edit-fzg-lat').value = f.lat || "";
  document.getElementById('edit-fzg-lng').value = f.lng || "";
  document.getElementById('btn-delete-fzg').style.display = 'inline-flex';
  document.getElementById('modal-fzg').style.display = 'flex';
}

function saveFzgData() {
  const idVal = document.getElementById('edit-fzg-id').value;
  const typ = document.getElementById('edit-fzg-typ').value.trim();
  const funk = document.getElementById('edit-fzg-funk').value.trim();
  if (!typ || !funk) return alert("Typ und Funkrufname erforderlich.");

  let staerkeStr = "0/1/1 = 2";
  if (document.getElementById('edit-fzg-st-zf')) {
    const zf = parseInt(document.getElementById('edit-fzg-st-zf').value, 10) || 0;
    const uf = parseInt(document.getElementById('edit-fzg-st-uf').value, 10) || 0;
    const he = parseInt(document.getElementById('edit-fzg-st-he').value, 10) || 0;
    const sum = zf + uf + he;
    staerkeStr = `${zf}/${uf}/${he} = ${sum}`;
  } else if (document.getElementById('edit-fzg-staerke')) {
    staerkeStr = document.getElementById('edit-fzg-staerke').value.trim();
  }

  const lat = parseFloat(document.getElementById('edit-fzg-lat').value) || null;
  const lng = parseFloat(document.getElementById('edit-fzg-lng').value) || null;

  if (idVal === "new") {
    const nextId = 'fzg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    fahrzeugeList.push({
      id: nextId,
      typ: typ,
      funk: funk,
      fahrer: document.getElementById('edit-fzg-fahrer').value.trim(),
      staerke: staerkeStr,
      ort: document.getElementById('edit-fzg-ort').value.trim(),
      lat: lat,
      lng: lng
    });
  } else {
    const f = fahrzeugeList.find(x => String(x.id) === String(idVal));
    if (f) {
      f.typ = typ;
      f.funk = funk;
      f.fahrer = document.getElementById('edit-fzg-fahrer').value.trim();
      f.staerke = staerkeStr;
      f.ort = document.getElementById('edit-fzg-ort').value.trim();
      f.lat = lat;
      f.lng = lng;
    }
  }
  saveFahrzeuge();
  renderFahrzeuge();
  rebuildFzgMarkers();
  document.getElementById('modal-fzg').style.display = 'none';
  addLog(`Fahrzeugbestand geändert: ${typ} (${funk})`, 'status', 'stammdaten');
}

function deleteCurrentFzg() {
  const id = document.getElementById('edit-fzg-id').value;
  if (confirm("Fahrzeug entfernen?")) {
    fahrzeugeList = fahrzeugeList.filter(x => String(x.id) !== String(id));
    if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync('thw_fzg_clean_v19', id);
    saveFahrzeuge();
    renderFahrzeuge();
    rebuildFzgMarkers();
    document.getElementById('modal-fzg').style.display = 'none';
  }
}

function renderHelfer() {
  const tbody = document.getElementById('helfer-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (helferList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:16px; color:var(--text-muted);">Kein Personal erfasst.</td></tr>`;
    calculateTotalStaerke();
    return;
  }

  helferList.forEach(h => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${h.name}</strong></td>
      <td>${h.sp || '-'}</td>
      <td>
        <select class="role-select" onchange="updateHelferQual('${h.id}', this.value)">
          <option value="H" ${h.qual==='H'?'selected':''}>Helfer (H)</option>
          <option value="UF" ${h.qual==='UF'?'selected':''}>Unterführer (UF)</option>
          <option value="ZF" ${h.qual==='ZF'?'selected':''}>Führer (ZF)</option>
        </select>
      </td>
      <td>${h.role || '-'}</td>
      <td>${h.phone ? `<a href="tel:${h.phone}" style="color:var(--text-main);">${h.phone}</a>` : '-'}</td>
      <td style="text-align:right;">
        <button class="btn-action" style="padding:3px 7px;" onclick="openEditHelferModal('${h.id}')">Bearbeiten</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  calculateTotalStaerke();
}

function updateHelferQual(id, newQual) {
  const h = helferList.find(x => String(x.id) === String(id));
  if (h) {
    h.qual = newQual;
    saveHelfer();
    calculateTotalStaerke();
    renderList();
    rebuildMapMarkers();
    addLog(`${h.name}: Qualifikation auf ${newQual} geändert.`, 'status', 'stammdaten');
  }
}

function openNewHelferModal() {
  document.getElementById('helfer-modal-title').innerText = "Helfer erfassen";
  document.getElementById('edit-helfer-id').value = "new";
  document.getElementById('edit-helfer-name').value = "";
  document.getElementById('edit-helfer-qual').value = "H";
  document.getElementById('edit-helfer-sp').value = "";
  document.getElementById('edit-helfer-role').value = "Helfer";
  document.getElementById('edit-helfer-phone').value = "";
  document.getElementById('btn-delete-helfer').style.display = 'none';
  document.getElementById('modal-helfer').style.display = 'flex';
}

function openEditHelferModal(id) {
  const h = helferList.find(x => String(x.id) === String(id));
  if (!h) return;
  document.getElementById('helfer-modal-title').innerText = `${h.name} bearbeiten`;
  document.getElementById('edit-helfer-id').value = h.id;
  document.getElementById('edit-helfer-name').value = h.name;
  document.getElementById('edit-helfer-qual').value = h.qual || "H";
  document.getElementById('edit-helfer-sp').value = h.sp || "";
  document.getElementById('edit-helfer-role').value = h.role || "";
  document.getElementById('edit-helfer-phone').value = h.phone || "";
  document.getElementById('btn-delete-helfer').style.display = 'inline-flex';
  document.getElementById('modal-helfer').style.display = 'flex';
}

function saveHelferData() {
  const idVal = document.getElementById('edit-helfer-id').value;
  const name = document.getElementById('edit-helfer-name').value.trim();
  if (!name) return alert("Name erforderlich.");

  if (idVal === "new") {
    const nextId = 'hlf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    helferList.push({
      id: nextId,
      name: name,
      qual: document.getElementById('edit-helfer-qual').value,
      sp: document.getElementById('edit-helfer-sp').value.trim(),
      role: document.getElementById('edit-helfer-role').value.trim(),
      phone: document.getElementById('edit-helfer-phone').value.trim()
    });
  } else {
    const h = helferList.find(x => String(x.id) === String(idVal));
    if (h) {
      h.name = name;
      h.qual = document.getElementById('edit-helfer-qual').value;
      h.sp = document.getElementById('edit-helfer-sp').value.trim();
      h.role = document.getElementById('edit-helfer-role').value.trim();
      h.phone = document.getElementById('edit-helfer-phone').value.trim();
    }
  }
  saveHelfer();
  renderHelfer();
  renderList();
  rebuildMapMarkers();
  document.getElementById('modal-helfer').style.display = 'none';
}

function deleteCurrentHelfer() {
  const id = document.getElementById('edit-helfer-id').value;
  if (confirm("Helfer aus Liste entfernen?")) {
    helferList = helferList.filter(x => String(x.id) !== String(id));
    if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync('thw_helfer_clean_v19', id);
    saveHelfer();
    renderHelfer();
    renderList();
    rebuildMapMarkers();
    document.getElementById('modal-helfer').style.display = 'none';
  }
}

function openEtbConfigModal() {
  document.getElementById('cfg-log-status').checked = etbConfig.status;
  document.getElementById('cfg-log-funk').checked = etbConfig.funk;
  document.getElementById('cfg-log-umzug').checked = etbConfig.umzug;
  document.getElementById('cfg-log-route').checked = etbConfig.route;
  document.getElementById('cfg-log-pinmove').checked = etbConfig.pinmove;
  document.getElementById('cfg-log-stammdaten').checked = etbConfig.stammdaten;
  document.getElementById('modal-etb-cfg').style.display = 'flex';
}

function saveEtbConfig() {
  etbConfig = {
    status: document.getElementById('cfg-log-status').checked,
    funk: document.getElementById('cfg-log-funk').checked,
    umzug: document.getElementById('cfg-log-umzug').checked,
    route: document.getElementById('cfg-log-route').checked,
    pinmove: document.getElementById('cfg-log-pinmove').checked,
    stammdaten: document.getElementById('cfg-log-stammdaten').checked
  };
  localStorage.setItem('thw_etb_cfg', JSON.stringify(etbConfig));
  document.getElementById('modal-etb-cfg').style.display = 'none';
}

let currentThemeMode = localStorage.getItem('thw_theme_mode') || 'dark';
function applyTheme() {
  document.body.classList.remove('light', 'oled');
  const btn = document.getElementById('btn-theme-toggle');
  if (currentThemeMode === 'light') {
    document.body.classList.add('light');
    if (btn) btn.innerText = "Ansicht: Tag";
  } else if (currentThemeMode === 'oled') {
    document.body.classList.add('oled');
    if (btn) btn.innerText = "Ansicht: OLED";
  } else {
    if (btn) btn.innerText = "Ansicht: Nacht";
  }
  localStorage.setItem('thw_theme_mode', currentThemeMode);
}

function cycleTheme() {
  if (currentThemeMode === 'dark') currentThemeMode = 'oled';
  else if (currentThemeMode === 'oled') currentThemeMode = 'light';
  else currentThemeMode = 'dark';
  applyTheme();
}
applyTheme();

function resetAllDataForDeployment() {
  if (!confirm("Einsatzdaten für Sperrdienst vollständig leeren?")) return;

  checkpoints = [];
  helferList = [];
  fahrzeugeList = [];
  logs = [];
  logistikItems = [];
  customRouteCoords = [];

  if (currentRouteLayer) {
    map.removeLayer(currentRouteLayer);
    currentRouteLayer = null;
  }

  saveCheckpoints();
  saveHelfer();
  saveFahrzeuge();
  saveLogs();
  saveLogistik();
  saveCustomRoute();

  rebuildMapMarkers();
  rebuildFzgMarkers();
  renderList();
  renderHelfer();
  renderFahrzeuge();
  renderLogs();
  renderLogistik();
  updateClockAndTimer();

  alert("Daten geleert.");
}

function zoomToPin(id) {
  const c = checkpoints.find(x => String(x.id) === String(id));
  if (c) {
    switchView('view-map', document.getElementById('nav-btn-map'));
    map.setView([c.lat, c.lng], 17);
    if (markers[id]) markers[id].openPopup();
  }
}

function showAlarm() {
  document.getElementById('modal-alarm').style.display = 'flex';
  addLog("ALARM: CODE 666 ausgelöst", 'alarm');
}

function switchView(id, btn) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');

  if (id === 'view-etb' && typeof renderEmbeddedEtbView === 'function') {
    renderEmbeddedEtbView('embedded-etb-root');
  }
  if (id === 'view-map') setTimeout(() => map.invalidateSize(), 200);
  if (id === 'view-sperren') renderList();
  if (id === 'view-kraefte') { renderHelfer(); renderFahrzeuge(); renderLogistik(); }

  if (typeof updateModuleEtbDrawerForTab === 'function') {
    updateModuleEtbDrawerForTab(id === 'view-etb');
  }
}

window.renderCheckpoints = renderList;
window.renderFzg = renderFahrzeuge;
window.openNewCpModal = openNewCheckpointModal;
window.setAllClose = bulkCloseAllCheckpoints;
window.resetParadeProgress = resetAllDataForDeployment;
window.triggerCode666 = showAlarm;
window.confirmCode666 = function() {
  const m = document.getElementById('modal-code666') || document.getElementById('modal-alarm');
  if (m) m.style.display = 'none';
  addLog('CODE 666 durch Zugtrupp bestätigt und an alle Posten durchgegeben.', 'alarm');
};
window.toggleDrawRouteMode = function() {
  if (map && map.pm) map.pm.enableDraw('Line');
  const b1 = document.getElementById('btn-draw-route');
  const b2 = document.getElementById('btn-finish-route');
  if (b1) b1.style.display = 'none';
  if (b2) b2.style.display = 'inline-flex';
};
window.finishDrawRoute = function() {
  if (map && map.pm) map.pm.disableDraw();
  const b1 = document.getElementById('btn-draw-route');
  const b2 = document.getElementById('btn-finish-route');
  if (b1) b1.style.display = 'inline-flex';
  if (b2) b2.style.display = 'none';
};
window.clearCustomRoute = function() {
  if (currentRouteLayer) { map.removeLayer(currentRouteLayer); currentRouteLayer = null; }
  customRouteCoords = [];
  saveCustomRoute();
};

window.addEventListener('DOMContentLoaded', () => {
  const active = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
  const sub = document.getElementById('umzug-mission-sub');
  if (sub && active) sub.innerText = `${active.stichwort} (${active.ort})`;

  const kpiT = document.getElementById('kpi-times');
  if (kpiT) kpiT.innerText = `${configTimes.t1} / ${configTimes.t2} / ${configTimes.t3}`;

  if (typeof initModuleEtbDrawer === 'function') initModuleEtbDrawer();
  if (typeof renderEmbeddedEtbView === 'function') renderEmbeddedEtbView('embedded-etb-root');
  if (typeof updateModuleEtbDrawerForTab === 'function') updateModuleEtbDrawerForTab(true);
});

updateTimeLabels();
renderList();
renderHelfer();
renderFahrzeuge();
renderLogs();
renderLogistik();

window.openNewLogistikModal = function() {
  const itemEl = document.getElementById('new-log-item');
  const qtyEl = document.getElementById('new-log-qty');
  const ortEl = document.getElementById('new-log-ort');
  if (itemEl) itemEl.value = '';
  if (qtyEl) qtyEl.value = '1';
  if (ortEl) ortEl.value = '';
  const modal = document.getElementById('modal-logistik');
  if (modal) modal.style.display = 'flex';
};

window.saveLogistikData = function() {
  const itemText = document.getElementById('new-log-item')?.value.trim();
  const qty = document.getElementById('new-log-qty')?.value.trim() || '1';
  const ort = document.getElementById('new-log-ort')?.value.trim() || 'Allgemein';
  if (!itemText) return alert('Bitte Material / Bezeichnung eingeben.');
  logistikItems.unshift({
    id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    checkpointName: ort,
    text: qty && qty !== '1' ? `${qty}x ${itemText}` : itemText,
    status: 'Offen',
    timestamp: Date.now()
  });
  saveLogistik();
  renderLogistik();
  addLog(`Materialanforderung (${ort}): ${qty}x ${itemText}`, 'status');
  const modal = document.getElementById('modal-logistik');
  if (modal) modal.style.display = 'none';
};

rebuildMapMarkers();
rebuildFzgMarkers();
