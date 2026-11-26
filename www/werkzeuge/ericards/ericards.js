let ericardsDb = { cards: {}, substances: [] };
let currentFiltered = [];
let selectedStoff = null;
let displayedLimit = 100;
let ADR_STOFFE = [];

window.addEventListener('DOMContentLoaded', async () => {
  // Beide Datenbanken parallel initialisieren
  await Promise.all([
    loadEricardsDatabase(),
    loadAdrDatabase()
  ]);

  // Suchfeld anbinden
  const searchInput = document.getElementById('ericard-search');
  searchInput?.addEventListener('input', (e) => {
    handleSearch(e.target.value);
  });

  // Infinite Scroll auf der Liste
  const listContainer = document.getElementById('stoff-list');
  listContainer?.addEventListener('scroll', () => {
    if (listContainer.scrollTop + listContainer.clientHeight >= listContainer.scrollHeight - 60) {
      if (displayedLimit < currentFiltered.length) {
        displayedLimit += 100;
        appendMoreItems();
      }
    }
  });
});

// Lokales Laden der ADR-Stoffe via XHR
function loadAdrDatabase() {
  return new Promise((resolve) => {
    const possiblePaths = ['data/adr_stoffe.json', '../ericards/adr_stoffe.json', 'adr_stoffe.json'];
    let loaded = false;

    function tryNext(index) {
      if (index >= possiblePaths.length) {
        console.warn("adr_stoffe.json konnte nicht gefunden werden – verwende Standard-Substanzen.");
        resolve();
        return;
      }

      const xhr = new XMLHttpRequest();
      xhr.open('GET', possiblePaths[index], true);
      xhr.responseType = 'json';
      xhr.onload = function() {
        if (this.status === 200 || (this.status === 0 && this.response)) {
          ADR_STOFFE = this.response || [];
          console.log(`ADR-Datenbank geladen: ${ADR_STOFFE.length} Stoffe.`);
          loaded = true;
          // Falls noch keine Liste gerendert ist oder ERICards leer war = sofort aktualisieren
          if (currentFiltered.length === 0) {
            currentFiltered = ADR_STOFFE;
            renderSidebarList();
            if (currentFiltered.length > 0) selectStoff(currentFiltered[0]);
          }
          resolve();
        } else {
          tryNext(index + 1);
        }
      };
      xhr.onerror = function() {
        tryNext(index + 1);
      };
      xhr.send();
    }

    tryNext(0);
  });
}

async function loadEricardsDatabase() {
  const countEl = document.getElementById('result-count');
  const possiblePaths = ['data/ericards.json', 'ericards/data/ericards.json'];
  let loaded = false;

  for (const path of possiblePaths) {
    try {
      const res = await fetch(path);
      if (res.ok) {
        ericardsDb = await res.json();
        loaded = true;
        break;
      }
    } catch (e) {
      // Nächsten Pfad versuchen
    }
  }

  // Bevorzugt die vollständige ADR-Stoffdatenbank verwenden, Fallback auf ericardsDb.substances
  currentFiltered = ADR_STOFFE.length > 0 ? ADR_STOFFE : (ericardsDb.substances || []);
  displayedLimit = 100;
  renderSidebarList();
  if (currentFiltered.length > 0) {
    selectStoff(currentFiltered[0]);
  }

  if (!loaded && countEl) {
    console.warn("Hinweis: ericards.json konnte nicht geladen werden, ADR-Stoffe werden geladen.");
  }
}

function handleSearch(query) {
  const q = query.trim().toLowerCase();
  displayedLimit = 100;

  // Suche über die komplette ADR-Liste (oder Fallback auf ericardsDb.substances)
  const sourceList = ADR_STOFFE.length > 0 ? ADR_STOFFE : (ericardsDb.substances || []);

  if (!q) {
    currentFiltered = sourceList;
  } else {
    currentFiltered = sourceList.filter(item => {
      const unStr = String(item.un || '').toLowerCase();
      const nameStr = String(item.name || '').toLowerCase();
      const kemlerStr = String(item.kemler || '').toLowerCase();
      const cardStr = String(item.cardId || item.ericard || '').toLowerCase();

      return (
        unStr.includes(q) ||
        nameStr.includes(q) ||
        kemlerStr === q ||
        kemlerStr.includes(q) ||
        cardStr.includes(q)
      );
    });
  }

  renderSidebarList();
  if (currentFiltered.length > 0) {
    selectStoff(currentFiltered[0]);
  } else {
    showEmptyState();
  }
}

window.clearSearch = function() {
  const inp = document.getElementById('ericard-search');
  if (inp) inp.value = '';
  handleSearch('');
};

window.quickFilter = function(unNum) {
  const inp = document.getElementById('ericard-search');
  if (inp) inp.value = unNum;
  handleSearch(unNum);
};

function createStoffItemElement(item) {
  const div = document.createElement('div');
  div.className = `stoff-item ${selectedStoff && selectedStoff.un === item.un ? 'active' : ''}`;
  div.setAttribute('data-un', item.un);
  div.onclick = () => selectStoff(item);

  const cardNr = item.cardId || item.ericard || '-';

  div.innerHTML = `
    <div class="item-un">UN ${item.un}</div>
    <div class="item-name">${item.name}</div>
    <div class="item-sub">
      <span>Gefahr-Nr: ${item.kemler || '-'}</span>
      <span>ERICard ${cardNr}</span>
    </div>
  `;
  return div;
}

function renderSidebarList() {
  const container = document.getElementById('stoff-list');
  const countEl = document.getElementById('result-count');
  if (!container) return;

  if (countEl) countEl.innerText = `${currentFiltered.length} Stoffe geladen`;
  container.innerHTML = '';

  const toDisplay = currentFiltered.slice(0, displayedLimit);
  toDisplay.forEach(item => {
    container.appendChild(createStoffItemElement(item));
  });
}

function appendMoreItems() {
  const container = document.getElementById('stoff-list');
  if (!container) return;

  const currentCount = container.children.length;
  const nextSlice = currentFiltered.slice(currentCount, displayedLimit);
  nextSlice.forEach(item => {
    container.appendChild(createStoffItemElement(item));
  });
}

function selectStoff(item) {
  selectedStoff = item;

  // Aktive Markierung in der linken Spalte setzen
  document.querySelectorAll('#stoff-list .stoff-item').forEach(el => {
    if (el.getAttribute('data-un') === item.un) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  const cardId = item.cardId || item.ericard || '-';
  const card = (ericardsDb.cards && ericardsDb.cards[cardId]) || {
    ericard: cardId,
    klasse: item.klasse || "-",
    gefahr: "Gefahrgut nach ADR. Nähere Gefahrenmerkmale siehe Kennzeichnung.",
    schutzkleidung: "Standard-Feuerwehrschutzkleidung, umluftunabhängiger Atemschutz.",
    absperrung: 50,
    massnahmen_allgemein: "Bereich absperren, Zündquellen fernhalten.",
    massnahmen_austritt: "Ausgetretenen Stoff binden oder eindämmen.",
    brand: "Löschmittel auf Umgebungsbrand abstimmen.",
    erste_hilfe: "Personen aus dem Gefahrenbereich retten, Notarzt rufen.",
    nach_einsatz: "Geräte und Schutzausrüstung reinigen."
  };

  const display = document.getElementById('card-display');
  if (!display) return;

  display.innerHTML = `
    <!-- HEADER BAR MIT WARNTAFEL & DETAILS -->
    <div class="card-header-bar" style="display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; border-bottom:1px solid #1e293b; padding-bottom:14px; margin-bottom:14px;">
      
      <div style="display:flex; gap:16px; align-items:center;">
        <!-- Optische Orange Warntafel nach ADR -->
        <div style="background:#ea580c; border:3px solid #000; border-radius:4px; width:100px; height:75px; display:flex; flex-direction:column; justify-content:center; align-items:center; color:#000; font-family:monospace; font-weight:900; box-shadow:0 4px 6px rgba(0,0,0,0.3); flex-shrink:0;">
          <div style="font-size:22px; line-height:1; border-bottom:3px solid #000; width:100%; text-align:center; padding-bottom:2px;">
            ${item.kemler || '&nbsp;'}
          </div>
          <div style="font-size:22px; line-height:1; width:100%; text-align:center; padding-top:2px;">
            ${item.un}
          </div>
        </div>

        <div class="card-title-group">
          <h2 style="margin:0 0 6px 0; font-size:1.2rem; color:#fff;">${item.name}</h2>
          <div class="badge-row" style="display:flex; gap:6px; flex-wrap:wrap;">
            <span class="badge-orange" title="Kemler-Zahl / Gefahrnummer">Gefahr: ${item.kemler || '-'}</span>
            <span class="badge-orange" title="UN-Nummer">UN ${item.un}</span>
            <span class="badge-blue" title="ERICard Nummer">ERICard ${card.ericard}</span>
            <span class="badge-blue" title="Gefahrgutklasse">Klasse ${item.klasse || card.klasse}</span>
          </div>
        </div>
      </div>

      <div class="card-action-bar" style="display:flex; gap:8px;">
        <button class="btn-card-action btn-etb" onclick="uebernehmeInEtb()">➔ In ETB erfassen</button>
        <button class="btn-card-action btn-map" onclick="setzeAbsperrRadius(${card.absperrung || 50})">⚠️ Absperrung (${card.absperrung || 50} m)</button>
      </div>
    </div>

    <!-- ADR TRANSPORT-DATEN -->
    <div class="card-sec" style="background:rgba(255,255,255,0.02); border:1px solid #1e293b; padding:12px; border-radius:6px; margin-bottom:12px;">
      <div class="sec-title" style="color:#60a5fa; font-size:0.9rem; font-weight:bold; margin-bottom:6px;">ADR Transport- & Freigrenzen-Details</div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:10px; font-size:0.85rem; color:#94a3b8;">
        <div><strong>Klasse / Code:</strong> ${item.klasse || '-'} (${item.code || '-'})</div>
        <div><strong>Verpackungsgruppe:</strong> ${item.vg || '-'}</div>
        <div><strong>Tunnelbeschränkung:</strong> (${item.tunnel || '-'})</div>
        <div><strong>Beförderungskat.:</strong> ${item.kat !== undefined ? item.kat : '-'} (Faktor: ${item.faktor || '-'})</div>
      </div>
    </div>

    <!-- ERICARD EINSATZ-ABSCHNITTE -->
    <div class="card-sec sec-gefahr">
      <div class="sec-title" style="color:#ef4444; font-weight:bold;">Gefahrenmerkmale & Eigenschaften</div>
      <div class="sec-text" style="color:#cbd5e1; font-size:0.9rem; line-height:1.4;">${card.gefahr}</div>
    </div>

    <div class="card-sec sec-schutz">
      <div class="sec-title" style="color:#60a5fa; font-weight:bold;">Persönliche Schutzkleidung (PSA)</div>
      <div class="sec-text" style="color:#cbd5e1; font-size:0.9rem; line-height:1.4;">${card.schutzkleidung}</div>
    </div>

    <div class="card-sec sec-massnahme">
      <div class="sec-title" style="color:#f59e0b; font-weight:bold;">Allgemeine Maßnahmen & Absperrung</div>
      <div class="sec-text" style="color:#cbd5e1; font-size:0.9rem; line-height:1.4;">
        <strong>Empfohlene Mindestabsperrgrenze: ${card.absperrung || 50} Meter.</strong><br>
        ${card.massnahmen_allgemein}
      </div>
    </div>

    <div class="card-sec sec-massnahme">
      <div class="sec-title" style="color:#f59e0b; font-weight:bold;">Maßnahmen bei Stoffaustritt</div>
      <div class="sec-text" style="color:#cbd5e1; font-size:0.9rem; line-height:1.4;">${card.massnahmen_austritt}</div>
    </div>

    <div class="card-sec sec-brand">
      <div class="sec-title" style="color:#f97316; font-weight:bold;">Brandbekämpfung & Löschmittel</div>
      <div class="sec-text" style="color:#cbd5e1; font-size:0.9rem; line-height:1.4;">${card.brand}</div>
    </div>

    <div class="card-sec sec-hilfe">
      <div class="sec-title" style="color:#10b981; font-weight:bold;">Erste Hilfe</div>
      <div class="sec-text" style="color:#cbd5e1; font-size:0.9rem; line-height:1.4;">${card.erste_hilfe}</div>
    </div>

    <div class="card-sec">
      <div class="sec-title" style="color:#94a3b8; font-weight:bold;">Maßnahmen nach dem Einsatz / Dekontamination</div>
      <div class="sec-text" style="color:#cbd5e1; font-size:0.9rem; line-height:1.4;">${card.nach_einsatz}</div>
    </div>
  `;
}

function showEmptyState() {
  selectedStoff = null;
  const display = document.getElementById('card-display');
  if (display) {
    display.innerHTML = `
      <div class="empty-state" style="text-align:center; padding:40px; color:#64748b;">
        <h3>Keine Treffer</h3>
        <p>Zu diesem Suchbegriff wurde keine passende UN-Nummer, Gefahrnummer oder ERICard gefunden.</p>
      </div>
    `;
  }
}

window.uebernehmeInEtb = function() {
  if (!selectedStoff) return;
  const cardId = selectedStoff.cardId || selectedStoff.ericard || '-';
  const card = (ericardsDb.cards && ericardsDb.cards[cardId]) || {};

  const now = new Date();
  const timeStr = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const text = `[GEFAHRGUT] UN ${selectedStoff.un} (${selectedStoff.name}). Kemler: ${selectedStoff.kemler || '-'}. ERICard: ${cardId}. Mindestabsperrung: ${card.absperrung || 50} m. PSA: ${card.schutzkleidung || 'Standard'}`;

  const logs = JSON.parse(localStorage.getItem('thw_reg_logs_v1') || "[]");
  const nextNr = logs.length > 0 ? Math.max(...logs.map(l => parseInt(l.nr || 0, 10))) + 1 : 1;

  logs.unshift({
    id: Date.now(),
    nr: nextNr.toString(),
    time: timeStr,
    actualCreatedAt: timeStr,
    isNachtrag: false,
    text: text,
    veranlassung: `Absperrgrenze ${card.absperrung || 50} m befohlen`,
    bemerkung: `ERICard ${cardId}`,
    category: 'vorkommnis'
  });

  localStorage.setItem('thw_reg_logs_v1', JSON.stringify(logs));
  alert(`Erfolgreich ins ETB übernommen:\nUN ${selectedStoff.un} (${selectedStoff.name})`);
};

window.setzeAbsperrRadius = function(meter) {
  if (!selectedStoff) return;
  const dangerZone = {
    un: selectedStoff.un,
    name: selectedStoff.name,
    radiusMeter: meter,
    timestamp: Date.now()
  };
  localStorage.setItem('thw_active_danger_zone', JSON.stringify(dangerZone));

  if (confirm(`Absperrradius von ${meter} m für UN ${selectedStoff.un} hinterlegt.\n\nJetzt zur Lagekarte wechseln?`)) {
    window.location.href = '../einsatz/einsatz.html';
  }
};