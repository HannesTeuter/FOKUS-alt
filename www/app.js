let currentActiveModule = 'dashboard';
let selectedCmdIndex = 0;
let currentFilteredModules = [];

function toggleSidebar() {
  const sidebar = document.getElementById('app-sidebar');
  if (sidebar) sidebar.classList.toggle('collapsed');
}

async function resetWholeApp() {
  const entries = typeof getCentralEtbEntries === 'function' ? getCentralEtbEntries() : [];

  if (entries.length > 0) {
    const proceed = confirm(
      `ACHTUNG: Im Einsatztagebuch befinden sich ${entries.length} Einträge.\n\n` +
      `Gemäß Vorschrift wird das Einsatztagebuch jetzt zunächst als unveränderbare PDF-Urkunde & SHA-256 Prüfdatei gesichert, bevor alle Einsatzdaten zurückgesetzt werden.\n\n` +
      `Jetzt archivieren und System zurücksetzen?`
    );
    if (!proceed) return;

    const archiv = await createRevisionssicheresEtbArchiv();
    alert(`ETB erfolgreich archiviert (${archiv.count} Einträge, SHA-256: ${archiv.sha256.slice(0, 16)}...).\nDas System wird jetzt zurückgesetzt.`);
  } else {
    if (!confirm('Alle Einsatzdaten komplett zurücksetzen? (Stammkontakte & System-Einstellungen bleiben erhalten)')) return;
  }

  const savedStammKontakte = localStorage.getItem('thw_kontakte_stamm_v1');
  const savedSysSettings   = localStorage.getItem('thw_system_settings_v1');
  const savedTheme         = localStorage.getItem('thw_theme_mode');

  localStorage.clear();

  if (savedStammKontakte) localStorage.setItem('thw_kontakte_stamm_v1', savedStammKontakte);
  if (savedSysSettings)   localStorage.setItem('thw_system_settings_v1', savedSysSettings);
  if (savedTheme)         localStorage.setItem('thw_theme_mode', savedTheme);

  window.location.href = 'index.html';
}

function switchModule(moduleId) {
  if (typeof window.isModuleAllowedByLicense === 'function' && !window.isModuleAllowedByLicense(moduleId)) {
    alert('Dieses Modul ist in deiner aktuellen Lizenzstufe (Einzelplatz Basis) nicht freigeschaltet.\nBenötigt: Einzelplatz Pro oder OV-Lizenz.');
    return;
  }
  currentActiveModule = moduleId;

  if (moduleId === 'dashboard') {
    window.location.href = 'index.html';
  } else if (moduleId === 'einsatz') {
    window.location.href = 'einsatzarten/einsatz/einsatz.html';
  } else if (moduleId === 'umzug') {
    window.location.href = 'einsatzarten/umzug/umzug.html';
  } else if (moduleId === 'br') {
    window.location.href = 'einsatzarten/br/br.html';
  } else if (moduleId === 'kontakt') {
    window.location.href = 'fachmodule/kontakt/kontakt.html';
  } else if (moduleId === 'agt') {
    window.location.href = 'fachmodule/agt/agt.html';
  } else if (moduleId === 'vordrucke') {
    window.location.href = 'fachmodule/vordrucke/vordrucke.html';
  } else if (moduleId === 'material') {
    window.location.href = 'fachmodule/material/material.html';
  } else if (moduleId === 'wetter') {
    window.location.href = 'fachmodule/wetter/wetter.html';
  } else if (moduleId === 'nachschlagewerk') {
    window.location.href = 'fachmodule/nachschlagewerk/nachschlagewerk.html';
  } else if (moduleId === 'stab') {
    window.location.href = 'fachmodule/stab/stab.html';
  } else if (moduleId === 'betriebsstoff') {
    window.location.href = 'werkzeuge/betriebsstoff/betriebsstoff.html';
  } else if (moduleId === 'sandsack') {
    window.location.href = 'werkzeuge/sandsack/sandsack.html';
  } else if (moduleId === 'licht') {
    window.location.href = 'werkzeuge/licht/licht.html';
  } else if (moduleId === 'ericards') {
    window.location.href = 'werkzeuge/ericards/ericards.html';
  } else if (moduleId === 'koordinaten') {
    window.location.href = 'werkzeuge/koordinaten/koordinaten.html';
  } else if (moduleId === 'schicht') {
    window.location.href = 'werkzeuge/schicht/schicht.html';
  } else if (moduleId === 'marsch') {
    window.location.href = 'werkzeuge/marsch/marsch.html';
  } else if (moduleId === 'opta') {
    window.location.href = 'werkzeuge/opta/opta.html';
  } else if (moduleId === 'pumpen') {
    window.location.href = 'werkzeuge/pumpen/pumpen.html';
  } else if (moduleId === 'strom') {
    window.location.href = 'werkzeuge/strom/strom.html';
  } else if (moduleId === 'greifzug') {
    window.location.href = 'werkzeuge/greifzug/greifzug.html';
  } else if (moduleId === 'abstuertz') {
    window.location.href = 'werkzeuge/abstuertz/abstuertz.html';
  } else if (moduleId === 'gefahrenzonen') {
    window.location.href = 'werkzeuge/gefahrenzonen/gefahrenzonen.html';
  } else if (moduleId === 'pegel') {
    window.location.href = 'werkzeuge/pegel/pegel.html';
  } else if (moduleId === 'qrcode') {
    window.location.href = 'werkzeuge/qrcode/qrcode.html';
  }
}

function openExternal(url) {
  window.open(url, '_blank', 'width=1400,height=900');
}

function popoutCurrentModule() {
  if (currentActiveModule === 'einsatz') {
    openExternal('einsatzarten/einsatz/einsatz.html');
  } else if (currentActiveModule === 'umzug') {
    openExternal('einsatzarten/umzug/umzug.html');
  } else if (currentActiveModule === 'br') {
    openExternal('einsatzarten/br/br.html');
  } else if (currentActiveModule === 'kontakt') {
    openExternal('fachmodule/kontakt/kontakt.html');
  } else if (currentActiveModule === 'agt') {
    openExternal('fachmodule/agt/agt.html');
  } else if (currentActiveModule === 'vordrucke') {
    openExternal('fachmodule/vordrucke/vordrucke.html');
  } else if (currentActiveModule === 'betriebsstoff') {
    openExternal('werkzeuge/betriebsstoff/betriebsstoff.html');
  } else if (currentActiveModule === 'sandsack') {
    openExternal('werkzeuge/sandsack/sandsack.html');
  } else if (currentActiveModule === 'licht') {
    openExternal('werkzeuge/licht/licht.html');
  } else if (currentActiveModule === 'ericards') {
    openExternal('werkzeuge/ericards/ericards.html');
  } else if (['koordinaten','schicht','marsch','opta','pumpen','strom','greifzug','abstuertz','gefahrenzonen','pegel','qrcode'].includes(currentActiveModule)) {
    openExternal(`werkzeuge/${currentActiveModule}/${currentActiveModule}.html`);
  } else {
    // Vom Dashboard aus direkt den aktiven Einsatz (ETB-Ansicht) auf Monitor 2 öffnen
    const active = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;
    if (active && active.einsatzArt === 'umzug') {
      openExternal('einsatzarten/umzug/umzug.html');
    } else if (active && active.einsatzArt === 'br') {
      openExternal('einsatzarten/br/br.html');
    } else {
      openExternal('einsatzarten/einsatz/einsatz.html');
    }
  }
}

// ---------------- STRG + K SUCHE MIT PFEILTASTEN UND ENTER ----------------
window.addEventListener('keydown', (e) => {
  const backdrop = document.getElementById('cmd-backdrop');
  const isOpen = backdrop && backdrop.classList.contains('open');

  if (e.ctrlKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    toggleCommandPalette();
    return;
  }

  if (isOpen) {
    if (e.key === 'Escape') {
      closeCmdPalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (currentFilteredModules.length > 0) {
        selectedCmdIndex = (selectedCmdIndex + 1) % currentFilteredModules.length;
        highlightCmdItem();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (currentFilteredModules.length > 0) {
        selectedCmdIndex = (selectedCmdIndex - 1 + currentFilteredModules.length) % currentFilteredModules.length;
        highlightCmdItem();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (currentFilteredModules[selectedCmdIndex]) {
        switchModule(currentFilteredModules[selectedCmdIndex].id);
        closeCmdPalette();
      }
    }
  }
});

function toggleCommandPalette() {
  const backdrop = document.getElementById('cmd-backdrop');
  const input = document.getElementById('cmd-input');
  if (!backdrop) return;

  const isOpen = backdrop.style.display === 'flex' || backdrop.classList.contains('open');

  if (!isOpen) {
    backdrop.style.display = 'flex';
    backdrop.classList.add('open');
    if (input) {
      input.value = '';
      input.focus();
    }
    selectedCmdIndex = 0;
    renderCommandList('');
  } else {
    backdrop.style.display = 'none';
    backdrop.classList.remove('open');
  }
}

function closeCmdPalette(e) {
  const backdrop = document.getElementById('cmd-backdrop');
  if (!e || e.target.id === 'cmd-backdrop') {
    if (backdrop) {
      backdrop.style.display = 'none';
      backdrop.classList.remove('open');
    }
  }
}

const allModules = [
  { id: 'dashboard',     name: 'Einsatzwahl & Einstellungen' },
  { id: 'einsatz',       name: 'Realeinsatz / Technische Hilfe (ETB & Lage)' },
  { id: 'umzug',         name: 'Umzüge & Streckendienst' },
  { id: 'br',            name: 'Bereitstellungsraum (BR)' },
  { id: 'kontakt',       name: 'Kommunikation, Funkplan & Kontakte' },
  { id: 'agt',           name: 'Atemschutzüberwachung & Sammelstelle (ASÜ)' },
  { id: 'vordrucke',       name: 'Vordrucke und Formulare' },
  { id: 'material',        name: 'Materialverwaltung' },
  { id: 'wetter',          name: 'Wettererfassung & Lagebedingungen' },
  { id: 'nachschlagewerk', name: 'Nachschlagewerk & Objektpläne' },
  { id: 'stab',            name: 'Stabsarbeit (S1–S6)' },
  { id: 'betriebsstoff', name: 'Betriebsstoff & Laufzeiten' },
  { id: 'sandsack',      name: 'Sandsack-Rechner' },
  { id: 'licht',         name: 'Beleuchtungsplaner' },
  { id: 'ericards',      name: 'Gefahrgut / ERICards' },
  { id: 'koordinaten',   name: 'Koordinaten-Umrechner (UTM / MGRS / GPS)' },
  { id: 'schicht',       name: 'Schicht-, Ablöse- & Verpflegungsrechner (Fb Fü 42)' },
  { id: 'marsch',        name: 'Marschverband- & Kolonnenrechner' },
  { id: 'opta',          name: 'BOS-OPTA- & Funkrufnamen-Decoder' },
  { id: 'pumpen',        name: 'Pumpleistungs- & Schlauchstreckenrechner (FGr WP)' },
  { id: 'strom',         name: 'Stromerzeuger- & Phasenlast-Rechner (NEA / L1-L3)' },
  { id: 'greifzug',      name: 'Greifzug- & Anschlagmittel-Rechner (MZ 16 / MZ 32)' },
  { id: 'abstuertz',     name: 'Abstütz- & Trümmerlast-Rechner (ASH / EGS)' },
  { id: 'gefahrenzonen', name: 'Gefahrenzonen- & Wind-Assistent (Lagekarte)' },
  { id: 'pegel',         name: 'Hochwasser-Pegeltrendrechner' },
  { id: 'qrcode',        name: 'QR-Code-Generator (BR, Material & Hotspot)' }
];

function renderCommandList(query) {
  const list = document.getElementById('cmd-results');
  if (!list) return;

  const q = query.toLowerCase().trim();
  currentFilteredModules = allModules.filter(m => m.name.toLowerCase().includes(q));
  selectedCmdIndex = 0;

  if (currentFilteredModules.length === 0) {
    list.innerHTML = `<li style="padding:12px; color:var(--text-muted); font-size:12px; text-align:center;">Kein Modul gefunden</li>`;
    return;
  }

  list.innerHTML = currentFilteredModules.map((m, index) => `
    <li class="cmd-item ${index === 0 ? 'selected' : ''}" id="cmd-opt-${index}" onclick="switchModule('${m.id}'); closeCmdPalette();">
      <span>${m.name}</span>
      <span style="font-size: 11px; opacity: 0.6;">Auswählen</span>
    </li>
  `).join('');
}

function highlightCmdItem() {
  document.querySelectorAll('.cmd-item').forEach((el, idx) => {
    if (idx === selectedCmdIndex) {
      el.classList.add('selected');
      el.scrollIntoView({ block: 'nearest' });
    } else {
      el.classList.remove('selected');
    }
  });
}

function filterCommands() {
  const input = document.getElementById('cmd-input');
  if (input) renderCommandList(input.value);
}

// ---------------- GLOBALER IMPORT & EXPORT ----------------
function exportCompleteSystemData() {
  if (typeof persistCurrentMissionSnapshot === 'function') {
    persistCurrentMissionSnapshot();
  }

  const allSlots = {};
  const missionsIndex = JSON.parse(localStorage.getItem('thw_missions_index_v1') || '[]');
  missionsIndex.forEach(m => {
    const raw = localStorage.getItem(`thw_mission_slot_${m.id}`);
    if (raw) allSlots[m.id] = JSON.parse(raw);
  });

  const backup = {
    version: "4.0.0",
    exportDate: new Date().toISOString(),
    systemSettings: JSON.parse(localStorage.getItem('thw_system_settings_v1') || 'null'),
    stammKontakte: JSON.parse(localStorage.getItem('thw_kontakte_stamm_v1') || '[]'),
    missionsIndex,
    activeMissionId: localStorage.getItem('thw_active_mission_id_v1') || '',
    missionSlots: allSlots,
    etbMaster: {
      meta: JSON.parse(localStorage.getItem('thw_etb_meta_v1')) || {},
      entries: typeof getCentralEtbEntries === 'function' ? getCentralEtbEntries() : []
    }
  };

  const jsonStr = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `THW_FOKUS_Gesamtexport_${Date.now()}.json`;
  a.click();
}

function triggerImportFileInput() {
  const input = document.getElementById('global-import-input');
  if (input) input.click();
}

function importCompleteSystemData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (!confirm("Achtung: Dies überschreibt vorhandene Daten im System. Fortfahren?")) return;

      if (data.version && data.version.startsWith("4.")) {
        if (data.systemSettings) localStorage.setItem('thw_system_settings_v1', JSON.stringify(data.systemSettings));
        if (data.stammKontakte) localStorage.setItem('thw_kontakte_stamm_v1', JSON.stringify(data.stammKontakte));
        if (data.missionsIndex) localStorage.setItem('thw_missions_index_v1', JSON.stringify(data.missionsIndex));
        if (data.missionSlots) {
          Object.keys(data.missionSlots).forEach(id => {
            localStorage.setItem(`thw_mission_slot_${id}`, JSON.stringify(data.missionSlots[id]));
          });
        }
        if (data.activeMissionId && typeof loadMissionIntoWorkspace === 'function') {
          loadMissionIntoWorkspace(data.activeMissionId);
        }
      } else {
        // Ältere Backup-Versionen abwärtskompatibel importieren
        if (data.etbMaster) {
          localStorage.setItem('thw_etb_meta_v1', JSON.stringify(data.etbMaster.meta || {}));
          localStorage.setItem('thw_etb_master_v1', JSON.stringify(data.etbMaster.entries || []));
        }
        if (data.einsatz) {
          localStorage.setItem('thw_einsatz_meta', JSON.stringify(data.einsatz.meta || {}));
          localStorage.setItem('thw_schadensstellen', JSON.stringify(data.einsatz.schadensstellen || []));
          localStorage.setItem('thw_units_v1', JSON.stringify(data.einsatz.units || []));
        }
      }

      alert("Daten erfolgreich importiert.");
      window.location.reload();
    } catch (err) {
      alert("Fehler beim Import: " + err.message);
    }
  };
  reader.readAsText(file);
}

// ---------------- UPDATER-FLOW ----------------
let updateState = 'idle';

if (window.electronAPI) {
  window.electronAPI.onUpdateStatus((data) => {
    const btn = document.getElementById('btn-update-check');
    const progText = document.getElementById('update-progress-text');
    if (!btn) return;

    if (data.status === 'available') {
      updateState = 'available';
      btn.innerText = `Version ${data.version} laden`;
      btn.style.background = 'var(--thw-blue)';
      btn.style.color = 'white';
    } else if (data.status === 'not-available') {
      updateState = 'idle';
      btn.innerText = "App ist aktuell";
      setTimeout(() => btn.innerText = "Update suchen", 3000);
    } else if (data.status === 'ready') {
      updateState = 'ready';
      if (progText) progText.style.display = 'none';
      btn.innerText = "Jetzt neustarten & installieren";
      btn.style.background = '#10b981';
    }
  });

  window.electronAPI.onUpdateProgress((percent) => {
    const btn = document.getElementById('btn-update-check');
    const progText = document.getElementById('update-progress-text');
    if (btn) {
      btn.innerText = "Wird geladen...";
      btn.disabled = true;
    }
    if (progText) {
      progText.style.display = 'inline';
      progText.innerText = `${Math.round(percent)}%`;
    }
  });
}

async function startUpdateFlow() {
  const btn = document.getElementById('btn-update-check');

  if (!window.electronAPI) {
    return alert("In-App-Updates sind nur in der installierten Windows-Anwendung aktiv.");
  }

  if (updateState === 'idle') {
    if (btn) btn.innerText = "Suche...";
    await window.electronAPI.checkForUpdates();
  } else if (updateState === 'available') {
    updateState = 'downloading';
    window.electronAPI.downloadUpdate();
  } else if (updateState === 'ready') {
    window.electronAPI.installUpdate();
  }
}

// Theme
let hubTheme = localStorage.getItem('thw_theme_mode') || 'dark';
function applyHubTheme() {
  document.body.classList.remove('light', 'oled');
  const btn = document.getElementById('btn-theme-toggle');
  if (hubTheme === 'light') {
    document.body.classList.add('light');
    if (btn) btn.innerText = "Ansicht: Tag";
  } else if (hubTheme === 'oled') {
    document.body.classList.add('oled');
    if (btn) btn.innerText = "Ansicht: OLED";
  } else {
    if (btn) btn.innerText = "Ansicht: Nacht";
  }
  localStorage.setItem('thw_theme_mode', hubTheme);
}

function cycleHubTheme() {
  if (hubTheme === 'dark') hubTheme = 'oled';
  else if (hubTheme === 'oled') hubTheme = 'light';
  else hubTheme = 'dark';
  applyHubTheme();
}

window.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const targetModule = urlParams.get('modul');
  if (targetModule === 'vordrucke') {
    switchModule('vordrucke');
  }
});
applyHubTheme();