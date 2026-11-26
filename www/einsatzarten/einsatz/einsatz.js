let einsatzMeta = JSON.parse(localStorage.getItem('thw_einsatz_meta')) || { stichwort: "Keine Lage erfasst", ort: "", lat: 49.3530, lng: 8.1415 };
let schadensstellen = JSON.parse(localStorage.getItem('thw_schadensstellen')) || [];
let units = JSON.parse(localStorage.getItem('thw_units_v1')) || [];
let etbLogs = JSON.parse(localStorage.getItem('thw_reg_logs_v1')) || [];

function saveMeta() {
  localStorage.setItem('thw_einsatz_meta', JSON.stringify(einsatzMeta));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}
function saveSchaden() {
  localStorage.setItem('thw_schadensstellen', JSON.stringify(schadensstellen));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}
function saveUnits() {
  localStorage.setItem('thw_units_v1', JSON.stringify(units));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

const initLat = parseFloat(einsatzMeta.lat) || 49.3530;
const initLng = parseFloat(einsatzMeta.lng) || 8.1415;
const map = L.map('map', { zoomControl: true }).setView([initLat, initLng], 15);
createHybridOfflineTileLayer('osm', { maxZoom: 18 }).addTo(map);

map.pm.addControls({
  position: 'topleft',
  drawMarker: false,
  drawCircleMarker: false,
  drawPolyline: true,
  drawRectangle: true,
  drawPolygon: true,
  drawCircle: true,
  editMode: true,
  removalMode: true
});

const schadenMarkers = {};
function rebuildSchadenMarkers() {
  Object.keys(schadenMarkers).forEach(k => { if (schadenMarkers[k]) map.removeLayer(schadenMarkers[k]); delete schadenMarkers[k]; });
  schadensstellen.forEach(s => {
    if (!s.lat || !s.lng) return;
    const numOnly = s.nr.replace(/\D/g, '') || s.nr.substring(0, 2);
    const icon = L.divIcon({
      className: '',
      html: `<div class="pin-schaden-circle">${numOnly}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    const m = L.marker([s.lat, s.lng], {
      icon: icon,
      draggable: !s.locked
    }).addTo(map);

    m.on('dragend', function(e) {
      const pos = e.target.getLatLng();
      s.lat = parseFloat(pos.lat.toFixed(5));
      s.lng = parseFloat(pos.lng.toFixed(5));
      saveSchaden();
      addEtbLog(`Schadenskonto ${s.nr}: Position verschoben.`, 'schaden');
    });

    m.bindPopup(`
      <div style="font-size:12px; min-width:200px; color:#0f172a;">
        <b style="color:#dc2626; font-size:13px;">Schadenskonto ${s.nr}</b><br>
        <b>Ort:</b> ${s.ort}<br>
        <b>Lage:</b> ${s.lage}<br>
        <b>Kräfte:</b> ${s.units || 'Keine'}<br>
        <b>Auftrag:</b> ${s.auftrag || '-'}<br>
        <b>Fixiert:</b> ${s.locked ? 'Ja' : 'Nein'}
      </div>
    `);
    schadenMarkers[s.id] = m;
  });
}

function renderSchadensstellen() {
  const container = document.getElementById('schaden-cards-container');
  if (!container) return;
  container.innerHTML = '';

  if (schadensstellen.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-muted); font-size:0.85rem; grid-column:1/-1;">Keine Schadensstellen erfasst.</div>`;
    return;
  }

  schadensstellen.forEach(s => {
    const div = document.createElement('div');
    div.className = 'card';
    div.style.borderLeft = '4px solid #dc2626';
    div.innerHTML = `
      <div>
        <div class="card-title" style="color:var(--text-main);">
          Schadenskonto ${s.nr}
          ${s.locked ? '<span style="font-size:0.7rem; color:#f87171; font-weight:bold; margin-left:6px;">[Fixiert]</span>' : ''}
        </div>
        <div class="card-sub">Ort: ${s.ort}</div>
        <div class="card-desc">
          <strong>Lage:</strong> ${s.lage}<br>
          <strong>Zugeordnete Kräfte:</strong> ${s.units || 'Keine'}<br>
          <strong>Auftrag:</strong> ${s.auftrag || '-'}
        </div>
      </div>
      <div class="card-actions">
        <button class="btn-action" onclick="openEditSchadenModal('${s.id}')">Bearbeiten</button>
        ${s.lat && s.lng ? `<button class="btn-action" onclick="zoomToSchaden('${s.id}')">Karte</button>` : ''}
      </div>
    `;
    container.appendChild(div);
  });
}

function zoomToSchaden(id) {
  const s = schadensstellen.find(x => String(x.id) === String(id));
  if (s && s.lat && s.lng) {
    switchView('view-map', document.getElementById('nav-btn-map'));
    map.setView([s.lat, s.lng], 16);
    if (schadenMarkers[id]) schadenMarkers[id].openPopup();
  }
}

function renderUnitCheckboxes(selectedUnitsStr) {
  const container = document.getElementById('unit-selection-container');
  if (!container) return;
  container.innerHTML = '';
  const selectedList = selectedUnitsStr ? selectedUnitsStr.split(',').map(x => x.trim()) : [];

  if (units.length === 0) {
    container.innerHTML = '<span style="font-size:0.75rem; color:var(--text-muted);">Keine Kräfte disponiert.</span>';
    return;
  }

  units.forEach(u => {
    const isChecked = selectedList.includes(u.funk);
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.gap = '4px';
    label.style.fontSize = '0.75rem';
    label.style.cursor = 'pointer';
    label.style.padding = '2px 6px';
    label.style.borderRadius = '3px';
    label.style.border = '1px solid var(--border-color)';
    label.innerHTML = `
      <input type="checkbox" value="${u.funk}" class="unit-assign-check" ${isChecked ? 'checked' : ''}>
      ${u.funk} (${u.typ})
    `;
    container.appendChild(label);
  });
}

function getSelectedUnitsFromModal() {
  const checks = document.querySelectorAll('.unit-assign-check:checked');
  return Array.from(checks).map(c => c.value).join(', ');
}

function syncUnitsToSchadenskonto(skName, assignedUnitsStr) {
  const assignedList = assignedUnitsStr ? assignedUnitsStr.split(',').map(x => x.trim()) : [];
  units.forEach(u => {
    if (assignedList.includes(u.funk)) {
      u.auftrag = `SK ${skName}`;
    } else if (u.auftrag === `SK ${skName}`) {
      u.auftrag = '';
    }
  });
  saveUnits();
  renderUnits();
}

function openNewSchadenModal() {
  document.getElementById('schaden-modal-title').innerText = "Schadensstelle anlegen";
  document.getElementById('edit-schaden-id').value = "new";
  document.getElementById('edit-schaden-nr').value = `${schadensstellen.length + 1}`;
  document.getElementById('edit-schaden-ort').value = einsatzMeta.ort || "";
  document.getElementById('edit-schaden-lage').value = "";
  document.getElementById('edit-schaden-auftrag').value = "";

  const lockEl = document.getElementById('edit-schaden-locked');
  if (lockEl) lockEl.checked = false;

  const center = map.getCenter();
  document.getElementById('edit-schaden-lat').value = center.lat.toFixed(5);
  document.getElementById('edit-schaden-lng').value = center.lng.toFixed(5);
  document.getElementById('btn-delete-schaden').style.display = 'none';
  renderUnitCheckboxes("");
  document.getElementById('modal-schaden').style.display = 'flex';
}

function openEditSchadenModal(id) {
  const s = schadensstellen.find(x => String(x.id) === String(id));
  if (!s) return;
  document.getElementById('schaden-modal-title').innerText = `Schadenskonto ${s.nr} bearbeiten`;
  document.getElementById('edit-schaden-id').value = s.id;
  document.getElementById('edit-schaden-nr').value = s.nr;
  document.getElementById('edit-schaden-ort').value = s.ort;
  document.getElementById('edit-schaden-lage').value = s.lage;
  document.getElementById('edit-schaden-auftrag').value = s.auftrag || '';
  document.getElementById('edit-schaden-lat').value = s.lat || '';
  document.getElementById('edit-schaden-lng').value = s.lng || '';

  const lockEl = document.getElementById('edit-schaden-locked');
  if (lockEl) lockEl.checked = !!s.locked;

  document.getElementById('btn-delete-schaden').style.display = 'inline-flex';
  renderUnitCheckboxes(s.units || "");
  document.getElementById('modal-schaden').style.display = 'flex';
}

function saveSchadenData() {
  const idVal = document.getElementById('edit-schaden-id').value;
  const nr = document.getElementById('edit-schaden-nr').value.trim();
  const ort = document.getElementById('edit-schaden-ort').value.trim();
  const lage = document.getElementById('edit-schaden-lage').value.trim();
  const selectedUnits = getSelectedUnitsFromModal();
  const lockEl = document.getElementById('edit-schaden-locked');
  const locked = lockEl ? lockEl.checked : false;

  if (!nr || !ort) return alert("Kennung und Ort erforderlich.");

  const lat = parseFloat(document.getElementById('edit-schaden-lat').value) || null;
  const lng = parseFloat(document.getElementById('edit-schaden-lng').value) || null;

  if (idVal === 'new') {
    const nextId = 'sk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    schadensstellen.push({
      id: nextId,
      nr: nr,
      ort: ort,
      lage: lage,
      units: selectedUnits,
      auftrag: document.getElementById('edit-schaden-auftrag').value.trim(),
      lat: lat,
      lng: lng,
      locked: locked
    });
    addEtbLog(`Neues Schadenskonto eröffnet: ${nr} (${ort})`, 'schaden');
  } else {
    const s = schadensstellen.find(x => String(x.id) === String(idVal));
    if (s) {
      s.nr = nr;
      s.ort = ort;
      s.lage = lage;
      s.units = selectedUnits;
      s.auftrag = document.getElementById('edit-schaden-auftrag').value.trim();
      s.lat = lat;
      s.lng = lng;
      s.locked = locked;
      addEtbLog(`Schadenskonto aktualisiert: ${nr}`, 'schaden');
    }
  }
  syncUnitsToSchadenskonto(nr, selectedUnits);
  saveSchaden();
  renderSchadensstellen();
  rebuildSchadenMarkers();
  document.getElementById('modal-schaden').style.display = 'none';
}

function deleteCurrentSchaden() {
  const id = document.getElementById('edit-schaden-id').value;
  if (!id || id === 'new') return;
  if (confirm("Schadensstelle löschen?")) {
    schadensstellen = schadensstellen.filter(x => String(x.id) !== String(id));
    if (typeof window.markIdAsDeletedForSync === 'function') {
      window.markIdAsDeletedForSync('thw_schadensstellen', id);
    }
    saveSchaden();
    renderSchadensstellen();
    rebuildSchadenMarkers();
    document.getElementById('modal-schaden').style.display = 'none';
  }
}

// ---------------- FAHRZEUG- & KRÄFTEVERWALTUNG ----------------
let einsatzHelferList = JSON.parse(localStorage.getItem('thw_helfer_clean_v19') || '[]');
let kraefteActiveSubTab = 'units';

function saveEinsatzHelferList() {
  localStorage.setItem('thw_helfer_clean_v19', JSON.stringify(einsatzHelferList));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

window.switchKraefteSubTab = function(sub) {
  kraefteActiveSubTab = sub;
  const uView = document.getElementById('kraefte-subview-units');
  const hView = document.getElementById('kraefte-subview-helfer');
  const uBtn = document.getElementById('subtab-btn-units');
  const hBtn = document.getElementById('subtab-btn-helfer');
  if (uView) uView.style.display = sub === 'units' ? 'block' : 'none';
  if (hView) hView.style.display = sub === 'helfer' ? 'block' : 'none';
  if (uBtn) {
    uBtn.style.background = sub === 'units' ? 'var(--thw-blue)' : '';
    uBtn.style.color = sub === 'units' ? 'white' : '';
  }
  if (hBtn) {
    hBtn.style.background = sub === 'helfer' ? 'var(--thw-blue)' : '';
    hBtn.style.color = sub === 'helfer' ? 'white' : '';
  }
  if (sub === 'helfer') renderEinsatzHelfer();
  else renderUnits();
};

function updateUnitStaerkeSum() {
  const zf = parseInt(document.getElementById('edit-unit-st-zf')?.value, 10) || 0;
  const uf = parseInt(document.getElementById('edit-unit-st-uf')?.value, 10) || 0;
  const he = parseInt(document.getElementById('edit-unit-st-he')?.value, 10) || 0;
  const sumEl = document.getElementById('edit-unit-st-sum');
  if (sumEl) sumEl.innerText = (zf + uf + he);
}

function renderUnits() {
  einsatzHelferList = JSON.parse(localStorage.getItem('thw_helfer_clean_v19') || '[]');
  const countBadge = document.getElementById('helfer-tab-count');
  if (countBadge) countBadge.innerText = einsatzHelferList.length;

  const tbody = document.getElementById('units-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  let sCount = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  units.forEach(u => {
    if (sCount[u.status] !== undefined) sCount[u.status]++;
  });

  const q = (document.getElementById('units-search-inp')?.value || '').toLowerCase().trim();
  const stFilter = document.getElementById('units-status-filter')?.value || 'ALL';

  const filtered = units.filter(u => {
    if (stFilter === 'ACTIVE' && !['3', '4', '7', '8'].includes(String(u.status))) return false;
    if (stFilter === 'READY' && !['1', '2'].includes(String(u.status))) return false;
    if (stFilter !== 'ALL' && stFilter !== 'ACTIVE' && stFilter !== 'READY' && String(u.status) !== stFilter) return false;
    if (!q) return true;
    return (u.funk || '').toLowerCase().includes(q) ||
      (u.typ || u.name || '').toLowerCase().includes(q) ||
      (u.fzg || '').toLowerCase().includes(q) ||
      (u.fahrer || '').toLowerCase().includes(q) ||
      (u.leader || '').toLowerCase().includes(q) ||
      (u.auftrag || '').toLowerCase().includes(q);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:16px; color:var(--text-muted);">Keine passenden Einheiten / Fahrzeuge gefunden.</td></tr>`;
  } else {
    filtered.forEach(u => {
      const tankPct = u.tankPct !== undefined && u.tankPct !== '' ? parseInt(u.tankPct, 10) : 100;
      const tankColor = tankPct <= 20 ? '#ef4444' : (tankPct <= 40 ? '#f59e0b' : '#10b981');
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${u.funk}</strong></td>
        <td>
          <div>${u.typ || u.name || '-'}</div>
          ${u.fzg ? `<div style="font-size:11px; color:var(--text-muted);">Kz: <code>${u.fzg}</code></div>` : ''}
        </td>
        <td>
          <select class="status-badge-fms fms-${u.status}" onchange="changeUnitStatus('${u.id}', this.value)">
            <option value="1" ${u.status==='1'?'selected':''}>1</option>
            <option value="2" ${u.status==='2'?'selected':''}>2</option>
            <option value="3" ${u.status==='3'?'selected':''}>3</option>
            <option value="4" ${u.status==='4'?'selected':''}>4</option>
            <option value="5" ${u.status==='5'?'selected':''}>5</option>
            <option value="6" ${u.status==='6'?'selected':''}>6</option>
            <option value="7" ${u.status==='7'?'selected':''}>7</option>
            <option value="8" ${u.status==='8'?'selected':''}>8</option>
            <option value="9" ${u.status==='9'?'selected':''}>9</option>
          </select>
        </td>
        <td><code>${u.staerke || '-'}</code></td>
        <td style="font-size:12px;">
          <div>KF: <strong>${u.fahrer || '-'}</strong></div>
          <div style="color:var(--text-muted);">Fü: ${u.leader || '-'}${u.phone ? ` · <a href="tel:${u.phone}" style="color:#60a5fa;">${u.phone}</a>` : ''}</div>
        </td>
        <td style="font-size:12px;">
          <span style="color:${tankColor}; font-weight:700;">${tankPct}%</span> <span style="color:var(--text-muted);">(${u.fuel || 'Diesel'})</span>
        </td>
        <td>${u.auftrag || '-'}</td>
        <td style="text-align:right; white-space:nowrap;">
          <button class="btn-action" style="padding:3px 7px;" onclick="sendUnitToBetriebsstoff('${u.id}')" title="In Betriebsstoff-Überwachung übernehmen">⛽</button>
          <button class="btn-action" style="padding:3px 7px;" onclick="openEditUnitModal('${u.id}')">Bearbeiten</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  for (let i = 1; i <= 9; i++) {
    const el = document.getElementById(`kpi-s${i}`);
    if (el) el.innerText = sCount[i] || 0;
  }
  calculateOverallStaerke();
}

window.sendUnitToBetriebsstoff = function(unitId) {
  const u = units.find(x => String(x.id) === String(unitId));
  if (!u) return;
  const bsList = JSON.parse(localStorage.getItem('thw_betriebsstoff_tracker_v1') || '[]');
  const label = `${u.funk} (${u.typ || u.name || 'Fzg'})`;
  if (bsList.some(x => x.name === label)) {
    alert(`"${label}" ist bereits in der Betriebsstoff-Überwachung hinterlegt.`);
    return;
  }
  const tankPct = u.tankPct !== undefined && u.tankPct !== '' ? parseInt(u.tankPct, 10) : 100;
  const tankMax = 150;
  bsList.push({
    id: 'bs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    name: label,
    typ: u.fuel || 'Diesel',
    tankMax,
    aktuellLiter: Math.round((tankMax * tankPct) / 100),
    verbrauch: 8.5,
    running: ['3', '4', '7', '8'].includes(String(u.status)),
    lastStartTimestamp: ['3', '4', '7', '8'].includes(String(u.status)) ? Date.now() : null,
    laufzeitSek: 0
  });
  localStorage.setItem('thw_betriebsstoff_tracker_v1', JSON.stringify(bsList));
  alert(`"${label}" (Tankstand ${tankPct}%) wurde an das Werkzeug Betriebsstoff & Laufzeiten übergeben.`);
};

window.syncFromBrAndUmzugIntoEinsatz = function() {
  let addedUnits = 0;
  let addedHelfer = 0;
  const brUnits = JSON.parse(localStorage.getItem('thw_br_units_v1') || '[]');
  const umzugFzg = JSON.parse(localStorage.getItem('thw_fzg_clean_v19') || '[]');

  brUnits.forEach(bu => {
    const funk = (bu.furn || '').trim();
    if (!funk || units.some(u => (u.funk || '').toLowerCase() === funk.toLowerCase())) return;
    const zf = parseInt(bu.zf, 10) || 0;
    const uf = parseInt(bu.uf, 10) || 0;
    const he = parseInt(bu.he, 10) || 0;
    units.push({
      id: 'u_sync_' + Date.now() + '_' + addedUnits,
      funk,
      typ: `${bu.ov} – ${bu.einheit}`,
      fzg: bu.kz || '',
      fahrer: '',
      leader: '',
      phone: bu.tel || '',
      fuel: 'Diesel',
      tankPct: 100,
      staerke: `${zf}/${uf}/${he} = ${zf + uf + he}`,
      status: bu.status === 'im_einsatz' ? '4' : '2',
      auftrag: bu.einsatzOrt || 'Bereitstellungsraum'
    });
    addedUnits++;

    (bu.helfer || []).forEach(h => {
      if (!h.name || einsatzHelferList.some(x => (x.name || '').toLowerCase() === h.name.toLowerCase())) return;
      einsatzHelferList.push({
        id: 'hlf_sync_' + Date.now() + '_' + addedHelfer,
        name: h.name,
        qual: h.funktion === 'ZFü' ? 'ZF' : (['GrFü', 'TrFü'].includes(h.funktion) ? 'UF' : 'HE'),
        role: [h.funktion, h.zusatz].filter(Boolean).join(' / '),
        sp: funk,
        status: bu.status === 'im_einsatz' ? 'im_einsatz' : 'bereit',
        phone: ''
      });
      addedHelfer++;
    });
  });

  umzugFzg.forEach(uf => {
    const funk = (uf.funk || uf.name || '').trim();
    if (!funk || units.some(u => (u.funk || '').toLowerCase() === funk.toLowerCase())) return;
    units.push({
      id: 'u_umz_' + Date.now() + '_' + addedUnits,
      funk,
      typ: uf.typ || 'THW Fahrzeug',
      fzg: uf.kennzeichen || '',
      fahrer: uf.fahrer || '',
      leader: '',
      phone: '',
      fuel: 'Diesel',
      tankPct: 100,
      staerke: uf.staerke || uf.besatzung || '0/1/3 = 4',
      status: '4',
      auftrag: uf.ort || uf.standort || 'Streckendienst'
    });
    addedUnits++;
  });

  saveUnits();
  saveEinsatzHelferList();
  renderUnits();
  renderEinsatzHelfer();
  alert(`Abgleich abgeschlossen: ${addedUnits} Einheiten/Fahrzeuge und ${addedHelfer} Einsatzkräfte übernommen.`);
};

function changeUnitStatus(id, newStatus) {
  const u = units.find(x => String(x.id) === String(id));
  if (u) {
    u.status = newStatus;
    saveUnits();
    renderUnits();
    addEtbLog(`Statuswechsel: ${u.funk} auf Status ${newStatus}`, 'status');
  }
}

function openNewUnitModal() {
  document.getElementById('unit-modal-title').innerText = "Einheit / Fahrzeug disponieren";
  document.getElementById('edit-unit-id').value = "new";
  document.getElementById('edit-unit-funk').value = "Heros ";
  document.getElementById('edit-unit-typ').value = "";
  if (document.getElementById('edit-unit-fzg')) document.getElementById('edit-unit-fzg').value = "";
  if (document.getElementById('edit-unit-fahrer')) document.getElementById('edit-unit-fahrer').value = "";
  if (document.getElementById('edit-unit-leader')) document.getElementById('edit-unit-leader').value = "";
  if (document.getElementById('edit-unit-phone')) document.getElementById('edit-unit-phone').value = "";
  if (document.getElementById('edit-unit-fuel')) document.getElementById('edit-unit-fuel').value = "Diesel";
  if (document.getElementById('edit-unit-tank')) document.getElementById('edit-unit-tank').value = 100;

  if (document.getElementById('edit-unit-st-zf')) {
    document.getElementById('edit-unit-st-zf').value = 0;
    document.getElementById('edit-unit-st-uf').value = 1;
    document.getElementById('edit-unit-st-he').value = 8;
    updateUnitStaerkeSum();
  }

  document.getElementById('edit-unit-status').value = "3";
  document.getElementById('edit-unit-auftrag').value = "";
  document.getElementById('btn-delete-unit').style.display = 'none';
  document.getElementById('modal-unit').style.display = 'flex';
}

function openEditUnitModal(id) {
  const u = units.find(x => String(x.id) === String(id));
  if (!u) return;
  document.getElementById('unit-modal-title').innerText = `${u.funk} bearbeiten`;
  document.getElementById('edit-unit-id').value = u.id;
  document.getElementById('edit-unit-funk').value = u.funk;
  document.getElementById('edit-unit-typ').value = u.typ || u.name || '';
  if (document.getElementById('edit-unit-fzg')) document.getElementById('edit-unit-fzg').value = u.fzg || '';
  if (document.getElementById('edit-unit-fahrer')) document.getElementById('edit-unit-fahrer').value = u.fahrer || '';
  if (document.getElementById('edit-unit-leader')) document.getElementById('edit-unit-leader').value = u.leader || '';
  if (document.getElementById('edit-unit-phone')) document.getElementById('edit-unit-phone').value = u.phone || '';
  if (document.getElementById('edit-unit-fuel')) document.getElementById('edit-unit-fuel').value = u.fuel || 'Diesel';
  if (document.getElementById('edit-unit-tank')) document.getElementById('edit-unit-tank').value = u.tankPct !== undefined ? u.tankPct : 100;

  if (document.getElementById('edit-unit-st-zf')) {
    const m = (u.staerke || '').match(/(\d+)\/(\d+)\/(\d+)/);
    document.getElementById('edit-unit-st-zf').value = m ? m[1] : 0;
    document.getElementById('edit-unit-st-uf').value = m ? m[2] : 0;
    document.getElementById('edit-unit-st-he').value = m ? m[3] : 0;
    updateUnitStaerkeSum();
  }

  document.getElementById('edit-unit-status').value = u.status || '3';
  document.getElementById('edit-unit-auftrag').value = u.auftrag || '';
  document.getElementById('btn-delete-unit').style.display = 'inline-flex';
  document.getElementById('modal-unit').style.display = 'flex';
}

function saveUnitData() {
  const idVal = document.getElementById('edit-unit-id').value;
  const funk = document.getElementById('edit-unit-funk').value.trim();
  const typ = document.getElementById('edit-unit-typ').value.trim();
  if (!funk || !typ) return alert("Funkrufname und Typ erforderlich.");

  let staerkeStr = "0/1/8 = 9";
  if (document.getElementById('edit-unit-st-zf')) {
    const zf = parseInt(document.getElementById('edit-unit-st-zf').value, 10) || 0;
    const uf = parseInt(document.getElementById('edit-unit-st-uf').value, 10) || 0;
    const he = parseInt(document.getElementById('edit-unit-st-he').value, 10) || 0;
    const sum = zf + uf + he;
    staerkeStr = `${zf}/${uf}/${he} = ${sum}`;
  }

  const fzg     = document.getElementById('edit-unit-fzg')?.value.trim() || '';
  const fahrer  = document.getElementById('edit-unit-fahrer')?.value.trim() || '';
  const leader  = document.getElementById('edit-unit-leader')?.value.trim() || '';
  const phone   = document.getElementById('edit-unit-phone')?.value.trim() || '';
  const fuel    = document.getElementById('edit-unit-fuel')?.value || 'Diesel';
  const tankPct = Math.min(100, Math.max(0, parseInt(document.getElementById('edit-unit-tank')?.value, 10) || 0));
  const status  = document.getElementById('edit-unit-status').value;
  const auftrag = document.getElementById('edit-unit-auftrag').value.trim();

  if (idVal === 'new') {
    const nextId = 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    units.push({
      id: nextId,
      funk,
      typ,
      fzg,
      fahrer,
      leader,
      phone,
      fuel,
      tankPct,
      staerke: staerkeStr,
      status,
      auftrag
    });
    addEtbLog(`Einheit disponiert: ${funk} (${typ})`, 'vorkommnis');
  } else {
    const u = units.find(x => String(x.id) === String(idVal));
    if (u) {
      u.funk = funk;
      u.typ = typ;
      u.fzg = fzg;
      u.fahrer = fahrer;
      u.leader = leader;
      u.phone = phone;
      u.fuel = fuel;
      u.tankPct = tankPct;
      u.staerke = staerkeStr;
      u.status = status;
      u.auftrag = auftrag;
    }
  }
  saveUnits();
  renderUnits();
  document.getElementById('modal-unit').style.display = 'none';
}

function deleteCurrentUnit() {
  const id = document.getElementById('edit-unit-id').value;
  if (!id || id === 'new') return;
  if (confirm("Einheit aus Disposition entfernen?")) {
    units = units.filter(x => String(x.id) !== String(id));
    if (typeof window.markIdAsDeletedForSync === 'function') {
      window.markIdAsDeletedForSync('thw_units_v1', id);
    }
    saveUnits();
    renderUnits();
    document.getElementById('modal-unit').style.display = 'none';
  }
}

// ---------------- EINSATZKRÄFTE / HELFERVERWALTUNG ----------------
function renderEinsatzHelfer() {
  einsatzHelferList = JSON.parse(localStorage.getItem('thw_helfer_clean_v19') || '[]');
  const countBadge = document.getElementById('helfer-tab-count');
  if (countBadge) countBadge.innerText = einsatzHelferList.length;

  let zf = 0, uf = 0, he = 0, activeCnt = 0, agtCnt = 0, restCnt = 0;
  einsatzHelferList.forEach(h => {
    const q = (h.qual || 'HE').toUpperCase();
    if (q === 'ZF') zf++;
    else if (q === 'UF') uf++;
    else he++;
    if ((h.status || 'im_einsatz') === 'im_einsatz') activeCnt++;
    if ((h.status || '') === 'ruhe') restCnt++;
    if ((h.role || '').toUpperCase().includes('AGT')) agtCnt++;
  });

  if (document.getElementById('hlf-kpi-total')) document.getElementById('hlf-kpi-total').innerText = `${zf}/${uf}/${he} = ${zf + uf + he}`;
  if (document.getElementById('hlf-kpi-active')) document.getElementById('hlf-kpi-active').innerText = activeCnt;
  if (document.getElementById('hlf-kpi-agt')) document.getElementById('hlf-kpi-agt').innerText = agtCnt;
  if (document.getElementById('hlf-kpi-rest')) document.getElementById('hlf-kpi-rest').innerText = restCnt;

  const tbody = document.getElementById('einsatz-helfer-tbody');
  if (!tbody) return;

  const search = (document.getElementById('helfer-search-inp')?.value || '').toLowerCase().trim();
  const qFilter = document.getElementById('helfer-qual-filter')?.value || 'ALL';

  const filtered = einsatzHelferList.filter(h => {
    const qual = (h.qual || 'HE').toUpperCase();
    if (qFilter === 'AGT' && !(h.role || '').toUpperCase().includes('AGT')) return false;
    if (qFilter !== 'ALL' && qFilter !== 'AGT' && qual !== qFilter) return false;
    if (!search) return true;
    return (h.name || '').toLowerCase().includes(search) ||
      (h.role || '').toLowerCase().includes(search) ||
      (h.sp || '').toLowerCase().includes(search) ||
      (h.phone || '').toLowerCase().includes(search);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:16px; color:var(--text-muted);">Keine Einsatzkräfte erfasst.</td></tr>`;
    return;
  }

  const stLabels = { im_einsatz: 'Im Einsatz', bereit: 'Einsatzbereit', ruhe: 'Ruhezeit' };
  const stColors = { im_einsatz: '#10b981', bereit: '#60a5fa', ruhe: '#94a3b8' };

  tbody.innerHTML = filtered.map(h => {
    const st = h.status || 'im_einsatz';
    return `
      <tr>
        <td><strong>${h.name}</strong></td>
        <td><code>${(h.qual || 'HE').toUpperCase()}</code></td>
        <td>${h.role || '-'}</td>
        <td>${h.sp || '-'}</td>
        <td><span style="color:${stColors[st] || '#e2e8f0'}; font-weight:700;">${stLabels[st] || st}</span></td>
        <td>${h.phone ? `<a href="tel:${h.phone}" style="color:#60a5fa;">${h.phone}</a>` : '-'}</td>
        <td style="text-align:right;">
          <button class="btn-action" style="padding:3px 7px;" onclick="openEditEinsatzHelferModal('${h.id}')">Bearbeiten</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.openNewEinsatzHelferModal = function() {
  document.getElementById('eh-modal-title').innerText = 'Einsatzkraft / Helfer erfassen';
  document.getElementById('edit-eh-id').value = 'new';
  document.getElementById('edit-eh-name').value = '';
  document.getElementById('edit-eh-qual').value = 'HE';
  document.getElementById('edit-eh-role').value = '';
  document.getElementById('edit-eh-unit').value = units[0]?.funk || '';
  document.getElementById('edit-eh-status').value = 'im_einsatz';
  document.getElementById('edit-eh-phone').value = '';
  document.getElementById('btn-delete-eh').style.display = 'none';
  document.getElementById('modal-einsatz-helfer').style.display = 'flex';
};

window.openEditEinsatzHelferModal = function(id) {
  const h = einsatzHelferList.find(x => String(x.id) === String(id));
  if (!h) return;
  document.getElementById('eh-modal-title').innerText = `${h.name} bearbeiten`;
  document.getElementById('edit-eh-id').value = h.id;
  document.getElementById('edit-eh-name').value = h.name || '';
  document.getElementById('edit-eh-qual').value = (h.qual || 'HE').toUpperCase();
  document.getElementById('edit-eh-role').value = h.role || '';
  document.getElementById('edit-eh-unit').value = h.sp || '';
  document.getElementById('edit-eh-status').value = h.status || 'im_einsatz';
  document.getElementById('edit-eh-phone').value = h.phone || '';
  document.getElementById('btn-delete-eh').style.display = 'inline-flex';
  document.getElementById('modal-einsatz-helfer').style.display = 'flex';
};

window.saveEinsatzHelferData = function() {
  const idVal = document.getElementById('edit-eh-id').value;
  const name = document.getElementById('edit-eh-name').value.trim();
  if (!name) return alert('Bitte Name und Vorname eingeben.');

  const qual   = document.getElementById('edit-eh-qual').value;
  const role   = document.getElementById('edit-eh-role').value.trim();
  const sp     = document.getElementById('edit-eh-unit').value.trim();
  const status = document.getElementById('edit-eh-status').value;
  const phone  = document.getElementById('edit-eh-phone').value.trim();

  if (idVal === 'new') {
    einsatzHelferList.push({
      id: 'hlf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name,
      qual,
      role,
      sp,
      status,
      phone
    });
  } else {
    const h = einsatzHelferList.find(x => String(x.id) === String(idVal));
    if (h) {
      h.name = name;
      h.qual = qual;
      h.role = role;
      h.sp = sp;
      h.status = status;
      h.phone = phone;
    }
  }
  saveEinsatzHelferList();
  renderEinsatzHelfer();
  document.getElementById('modal-einsatz-helfer').style.display = 'none';
};

window.deleteCurrentEinsatzHelfer = function() {
  const id = document.getElementById('edit-eh-id').value;
  if (!id || id === 'new') return;
  if (confirm('Einsatzkraft aus der Liste entfernen?')) {
    einsatzHelferList = einsatzHelferList.filter(x => String(x.id) !== String(id));
    if (typeof window.markIdAsDeletedForSync === 'function') {
      window.markIdAsDeletedForSync('thw_helfer_clean_v19', id);
    }
    saveEinsatzHelferList();
    renderEinsatzHelfer();
    document.getElementById('modal-einsatz-helfer').style.display = 'none';
  }
};

function calculateOverallStaerke() {
  let zf = 0, uf = 0, he = 0;
  units.forEach(u => {
    if (!u.staerke) return;
    const match = u.staerke.match(/(\d+)\/(\d+)\/(\d+)/);
    if (match) {
      zf += parseInt(match[1], 10);
      uf += parseInt(match[2], 10);
      he += parseInt(match[3], 10);
    }
  });
  const sum = zf + uf + he;
  const el = document.getElementById('header-staerke');
  if (el) el.innerText = `${zf}/${uf}/${he} = ${sum}`;
}

// ---------------- ZENTRALES ETB ANBINDEN ----------------

function syncCentralToLocalEtb() {
  if (typeof getCentralEtbEntries === 'function') {
    const master = getCentralEtbEntries();
    etbLogs = master.slice().reverse().map(e => ({
      id: e.id,
      nr: String(e.nr),
      time: e.zeit,
      text: e.storniert ? `[GESTRICHEN: ${e.stornoGrund}] ${e.text}` : e.text,
      veranlassung: e.veranlassung || '',
      bemerkung: e.quelle || ''
    }));
  }
}

function addEtbLog(text, category = 'vorkommnis') {
  if (typeof addCentralEtbEntry === 'function') {
    addCentralEtbEntry({
      quelle: 'Einsatz',
      text: text,
      veranlassung: category
    });
  }
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  if (typeof renderEtbSideDrawerFeed === 'function') renderEtbSideDrawerFeed();
  if (document.getElementById('view-etb')?.classList.contains('active') && typeof renderEmbeddedEtbView === 'function') {
    renderEmbeddedEtbView('embedded-etb-root');
  }
}

function updateStichwortHeader() {
  const el = document.getElementById('stichwort-display');
  const active = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
  if (el) {
    const title = active ? `${active.stichwort} (${active.ort})` : einsatzMeta.stichwort;
    el.innerText = `Einsatz: ${title}`;
  }
}

function generateEinsatzReport(type) {
  syncCentralToLocalEtb();
  const area = document.getElementById('einsatz-export-output');
  if (!area) return;
  const now = new Date().toLocaleTimeString('de-DE');
  const today = new Date().toLocaleDateString('de-DE');
  let out = "";

  if (type === 'lagemeldung') {
    out += `LAGEMELDUNG\nEinsatz:      ${einsatzMeta.stichwort}\nZeit:         ${today} - ${now}\n\n`;
    out += `1. LAGE:\nSchadensstellen: ${schadensstellen.length}\n`;
    schadensstellen.forEach(s => {
      out += `   - SK ${s.nr} (${s.ort}): ${s.lage} | Kräfte: ${s.units || 'Keine'} | Auftrag: ${s.auftrag}\n`;
    });
    out += `\n2. EIGENE KRÄFTE:\nGesamtstärke: ${document.getElementById('header-staerke').innerText}\nEinheiten: ${units.length}\n`;
  } else if (type === 'gesamtlage') {
    out += `AUSFÜHRLICHER GESAMTLAGEBERICHT\n`;
    out += `Einsatzstichwort: ${einsatzMeta.stichwort}\n`;
    out += `Stand: ${today} - ${now}\n`;
    out += `Gesamtstärke THW: ${document.getElementById('header-staerke').innerText}\n\n`;
    out += `SCHADENSKONTEN:\n`;
    schadensstellen.forEach(s => {
      out += `[Schadenskonto ${s.nr}] ${s.ort}\n  Lage: ${s.lage}\n  Kräfte: ${s.units || '-'}\n  Auftrag: ${s.auftrag}\n\n`;
    });
    out += `KRÄFTEDISPOSITION:\n`;
    units.forEach(u => {
      out += `- ${u.funk.padEnd(24)} | Typ: ${u.typ.padEnd(16)} | Status: ${u.status} | Stärke: ${u.staerke} | Zuordnung: ${u.auftrag || '-'}\n`;
    });
    out += `\nEINSATZTAGEBUCH:\n`;
    etbLogs.slice().reverse().forEach(l => {
      out += `#${l.nr} [${l.time}] ${l.text}\n`;
    });
  } else if (type === 'kraefte') {
    out += `KRÄFTEÜBERSICHT\nStärke: ${document.getElementById('header-staerke').innerText}\n\n`;
    units.forEach(u => {
      out += `- ${u.funk.padEnd(24)} | ${u.typ.padEnd(16)} | Status: ${u.status} | Stärke: ${u.staerke} | Auftrag: ${u.auftrag}\n`;
    });
  }
  area.value = out;
}

function printEinsatzReport() {
  syncCentralToLocalEtb();
  const overlay = document.getElementById('print-overlay');
  const content = document.getElementById('print-content');
  const now = new Date().toLocaleString('de-DE');

  content.innerHTML = `
    <div style="font-family:sans-serif; line-height:1.45;">
      <h2 style="color:#003399; margin-bottom:4px;">THW EINSATZFÜHRUNG - LAGEBERICHT</h2>
      <div style="font-size:0.85rem; color:#64748b; margin-bottom:16px;">
        <strong>Lage:</strong> ${einsatzMeta.stichwort} | <strong>Stand:</strong> ${now} | <strong>Stärke:</strong> ${document.getElementById('header-staerke').innerText}
      </div>

      <h3 style="font-size:0.95rem; margin-top:16px; border-bottom:1px solid #003399; padding-bottom:4px;">1. Schadenskonten</h3>
      <table class="print-table">
        <thead>
          <tr><th>SK</th><th>Örtlichkeit</th><th>Lage</th><th>Kräfte</th><th>Auftrag</th></tr>
        </thead>
        <tbody>
          ${schadensstellen.map(s => `
            <tr>
              <td><b>${s.nr}</b></td>
              <td>${s.ort}</td>
              <td>${s.lage}</td>
              <td>${s.units || '-'}</td>
              <td>${s.auftrag || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h3 style="font-size:0.95rem; margin-top:16px; border-bottom:1px solid #003399; padding-bottom:4px;">2. Kräfteübersicht</h3>
      <table class="print-table">
        <thead>
          <tr><th>Funkrufname</th><th>Typ</th><th>Status</th><th>Stärke</th><th>Schadenskonto</th></tr>
        </thead>
        <tbody>
          ${units.map(u => `
            <tr>
              <td><b>${u.funk}</b></td>
              <td>${u.typ || u.name || '-'}</td>
              <td><b>Status ${u.status}</b></td>
              <td>${u.staerke}</td>
              <td>${u.auftrag || '-'}</td>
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

function copyExportText() {
  const txt = document.getElementById('einsatz-export-output').value;
  if (!txt) return alert("Bericht auswählen.");
  navigator.clipboard.writeText(txt).then(() => alert("Kopiert."));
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
  if (id === 'view-schaden') renderSchadensstellen();
  if (id === 'view-kraefte') { renderUnits(); renderEinsatzHelfer(); }
  if (id === 'view-export') generateEinsatzReport('lagemeldung');

  if (typeof updateModuleEtbDrawerForTab === 'function') {
    updateModuleEtbDrawerForTab(id === 'view-etb');
  }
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

setInterval(() => {
  const el = document.getElementById('clock-display');
  if (el) el.innerText = new Date().toLocaleTimeString('de-DE');
}, 1000);

window.addEventListener('DOMContentLoaded', () => {
  if (typeof initModuleEtbDrawer === 'function') initModuleEtbDrawer();
  if (typeof renderEmbeddedEtbView === 'function') renderEmbeddedEtbView('embedded-etb-root');
  if (typeof updateModuleEtbDrawerForTab === 'function') updateModuleEtbDrawerForTab(true);
});

updateStichwortHeader();
rebuildSchadenMarkers();
renderSchadensstellen();
renderUnits();
renderEinsatzHelfer();