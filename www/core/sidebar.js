if (window.self !== window.top) {
  document.documentElement.classList.add('is-embedded');
}

function renderGlobalSidebar(activeModuleId) {
  const sidebarContainer = document.getElementById('global-sidebar');
  if (!sidebarContainer) return;

  const path = window.location.pathname.replace(/\\/g, '/');
  const isSubfolder = path.includes('/einsatzarten/') ||
                      path.includes('/fachmodule/') ||
                      path.includes('/werkzeuge/');
  const root = isSubfolder ? '../../' : '';

  const sections = [
    {
      title: 'ZENTRALE',
      items: [
        { id: 'dashboard', label: 'Einsatzwahl & Einstellungen', url: `${root}index.html` }
      ]
    },
    {
      title: 'EINSATZARTEN',
      items: [
        { id: 'einsatz', label: 'Realeinsatz / Technische Hilfe', url: `${root}einsatzarten/einsatz/einsatz.html` },
        { id: 'umzug', label: 'Umzüge & Streckendienst', url: `${root}einsatzarten/umzug/umzug.html` },
        { id: 'br', label: 'Bereitstellungsraum (BR)', url: `${root}einsatzarten/br/br.html` }
      ]
    },
    {
      title: 'FACHMODULE',
      items: [
        { id: 'kontakt', label: 'Kommunikation & Funkplan', url: `${root}fachmodule/kontakt/kontakt.html` },
        { id: 'agt', label: 'Atemschutz (AGT / ASÜ)', url: `${root}fachmodule/agt/agt.html` },
        { id: 'vordrucke', label: 'Vordrucke & Erfassungsbögen', url: `${root}fachmodule/vordrucke/vordrucke.html` },
        { id: 'material', label: 'Materialverwaltung', url: `${root}fachmodule/material/material.html` },
        { id: 'wetter', label: 'Wettererfassung', url: `${root}fachmodule/wetter/wetter.html` },
        { id: 'nachschlagewerk', label: 'Nachschlagewerk & Objektpläne', url: `${root}fachmodule/nachschlagewerk/nachschlagewerk.html` },
        { id: 'stab', label: 'Stabsarbeit (S1–S6)', url: `${root}fachmodule/stab/stab.html` }
      ]
    },
    {
      title: 'WERKZEUGE · FÜHRUNG & LAGE',
      items: [
        { id: 'koordinaten', label: 'Koordinaten (UTM / MGRS)', url: `${root}werkzeuge/koordinaten/koordinaten.html` },
        { id: 'schicht', label: 'Schicht & Verpflegung (Fb 42)', url: `${root}werkzeuge/schicht/schicht.html` },
        { id: 'marsch', label: 'Marschverband & Kolonne', url: `${root}werkzeuge/marsch/marsch.html` },
        { id: 'opta', label: 'BOS-OPTA & Funk-Decoder', url: `${root}werkzeuge/opta/opta.html` },
        { id: 'gefahrenzonen', label: 'Gefahrenzonen & Wind', url: `${root}werkzeuge/gefahrenzonen/gefahrenzonen.html` },
        { id: 'pegel', label: 'Hochwasser-Pegeltrend', url: `${root}werkzeuge/pegel/pegel.html` },
        { id: 'qrcode', label: 'QR-Code-Generator (BR/Hotspot)', url: `${root}werkzeuge/qrcode/qrcode.html` }
      ]
    },
    {
      title: 'WERKZEUGE · FACHTECHNIK',
      items: [
        { id: 'betriebsstoff', label: 'Betriebsstoff & Laufzeiten', url: `${root}werkzeuge/betriebsstoff/betriebsstoff.html` },
        { id: 'pumpen', label: 'Pumpen & Schlauchstrecken', url: `${root}werkzeuge/pumpen/pumpen.html` },
        { id: 'strom', label: 'Stromerzeuger & Phasenlast', url: `${root}werkzeuge/strom/strom.html` },
        { id: 'greifzug', label: 'Greifzug & Anschlagmittel', url: `${root}werkzeuge/greifzug/greifzug.html` },
        { id: 'abstuertz', label: 'Abstütz- & Trümmerlast', url: `${root}werkzeuge/abstuertz/abstuertz.html` },
        { id: 'sandsack', label: 'Sandsack-Rechner', url: `${root}werkzeuge/sandsack/sandsack.html` },
        { id: 'licht', label: 'Beleuchtungsplaner', url: `${root}werkzeuge/licht/licht.html` },
        { id: 'ericards', label: 'Gefahrgut / ERICards', url: `${root}werkzeuge/ericards/ericards.html` }
      ]
    }
  ];

  let html = `
    <div class="sidebar-header-row">
      <span class="sidebar-title">NAVIGATION</span>
      <button class="btn-sidebar-close" onclick="toggleGlobalSidebar()">Schließen</button>
    </div>
    <div class="sidebar-scroll-area">
  `;

  sections.forEach(sec => {
    html += `<div class="sidebar-section-title">${sec.title}</div>`;
    sec.items.forEach(item => {
      const isActive = item.id === activeModuleId ? 'active' : '';
      const allowed = (typeof window.isModuleAllowedByLicense === 'function') ? window.isModuleAllowedByLicense(item.id) : true;
      if (allowed) {
        html += `
          <a href="${item.url}" class="sidebar-nav-link ${isActive}">
            ${item.label}
          </a>
        `;
      } else {
        html += `
          <a href="#" onclick="event.preventDefault(); alert('Modul in aktueller Lizenz (Basis) nicht enthalten. Benötigt Pro- oder OV-Lizenz.');" class="sidebar-nav-link" style="opacity:0.45;" title="Benötigt Pro- oder OV-Lizenz">
            ${item.label} [Pro]
          </a>
        `;
      }
    });
  });

  html += `</div>`;
  sidebarContainer.innerHTML = html;
}

window.toggleGlobalSidebar = function(forceOpen) {
  const sb = document.getElementById('global-sidebar');
  if (!sb) return;
  if (typeof forceOpen === 'boolean') {
    sb.classList.toggle('collapsed', !forceOpen);
  } else {
    sb.classList.toggle('collapsed');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const currentModule = document.body.getAttribute('data-module') || '';
  renderGlobalSidebar(currentModule);
  const sb = document.getElementById('global-sidebar');
  if (sb) sb.classList.add('collapsed');
});