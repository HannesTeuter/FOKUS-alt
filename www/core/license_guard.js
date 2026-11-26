/**
 * license_guard.js – Lizenz-Durchsetzung, Kulanzzeit-Hinweis & Modul-Freigaben im Frontend
 * Hinweis: Tablets im Hotspot erben die Lizenz des Host-Laptops automatisch.
 */
(function() {
  if (window.__FOKUS_LICENSE_GUARD__) return;
  window.__FOKUS_LICENSE_GUARD__ = true;

  window.__FOKUS_LICENSE__ = null;

  window.isModuleAllowedByLicense = function(moduleId) {
    const st = window.__FOKUS_LICENSE__;
    if (!st || !st.valid || !st.tierConfig) return true;
    const mods = st.tierConfig.modules || ['*'];
    if (mods.includes('*')) return true;
    return mods.includes(moduleId);
  };

  function getRootPrefix() {
    const p = window.location.pathname.replace(/\\/g, '/');
    return (p.includes('/einsatzarten/') || p.includes('/fachmodule/') || p.includes('/werkzeuge/')) ? '../../' : '';
  }

  function renderGraceOrSimBanner(st) {
    document.getElementById('thw-license-banner')?.remove();

    if (st.simulatedTier) {
      const b = document.createElement('div');
      b.id = 'thw-license-banner';
      b.style.cssText = `
        position: fixed; top: 8px; right: 16px; z-index: 9800;
        background: #581c87; border: 1px solid #c084fc; color: #f3e8ff;
        padding: 5px 12px; border-radius: 6px; font-size: 11.5px; font-weight: 700;
        display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      `;
      b.innerHTML = `
        <span>ADMIN-SIMULATION: ${st.simulatedTier}</span>
        <button type="button" onclick="resetAdminSimulation()" style="background:#a855f7; color:#fff; border:none; border-radius:4px; padding:2px 7px; font-size:11px; font-weight:700; cursor:pointer;">Zurück zu ADMIN</button>
      `;
      document.body.appendChild(b);
      return;
    }

    if (st.status === 'grace') {
      const b = document.createElement('div');
      b.id = 'thw-license-banner';
      b.style.cssText = `
        position: fixed; bottom: 10px; right: 16px; z-index: 9700;
        background: #78350f; border: 1px solid #f59e0b; color: #fef3c7;
        padding: 6px 12px; border-radius: 6px; font-size: 11.5px; font-weight: 700;
        box-shadow: 0 4px 14px rgba(0,0,0,0.45);
      `;
      b.innerText = `Lizenz abgelaufen – Einsatz-Kulanzzeit noch ${st.graceDaysLeft} Tage aktiv`;
      document.body.appendChild(b);
    }
  }

  window.resetAdminSimulation = async function() {
    if (window.electronAPI && window.electronAPI.licenseAdminSetSimTier) {
      await window.electronAPI.licenseAdminSetSimTier({ tier: null });
      window.location.reload();
    }
  };

  function applyLicenseUiGuards(st) {
    if (!st || !st.valid) return;

    // Aktuelle Seite prüfen (falls gesperrtes Modul direkt geöffnet wurde)
    const modId = document.body?.getAttribute('data-module') || '';
    if (modId && modId !== 'dashboard' && !window.isModuleAllowedByLicense(modId)) {
      alert(`Das Modul "${modId.toUpperCase()}" ist in deiner aktuellen Lizenz (${st.tierConfig?.label || st.effectiveTier}) nicht enthalten.\n\nBenötigt: Einzelplatz Pro oder OV-Lizenz.`);
      window.location.replace(getRootPrefix() + 'index.html');
      return;
    }

    // Übergabepaket-Button in SINGLE_BASIC ausblenden
    if (st.tierConfig && st.tierConfig.handoverBundle === false) {
      let css = document.getElementById('thw-license-tier-css');
      if (!css) {
        css = document.createElement('style');
        css.id = 'thw-license-tier-css';
        document.head.appendChild(css);
      }
      css.innerHTML = `
        button[onclick*="exportCompleteMissionHandoverPackage"] { display: none !important; }
      `;
    }

    // Sidebar-Links für gesperrte Module markieren
    if (typeof renderGlobalSidebar === 'function') {
      renderGlobalSidebar(modId);
    }

    // OV-Branding im Dashboard-Header anzeigen, falls OV-Lizenz aktiv
    const missionTag = document.getElementById('current-mission-name');
    if (missionTag && st.license && st.license.licensee && !missionTag.dataset.licTagged) {
      missionTag.dataset.licTagged = '1';
      const badge = document.createElement('span');
      badge.style.cssText = 'margin-left:8px; font-size:10.5px; padding:2px 6px; border-radius:4px; background:rgba(59,130,246,0.2); color:#93c5fd; font-weight:700;';
      badge.innerText = st.isAdmin && !st.simulatedTier ? 'ADMIN' : st.license.licensee;
      missionTag.parentElement?.appendChild(badge);
    }

    renderGraceOrSimBanner(st);
  }

  async function initLicenseGuard() {
    // Nur auf dem Electron-Host prüfen (Tablets im Hotspot erben die Host-Lizenz)
    if (!window.electronAPI || typeof window.electronAPI.licenseGetStatus !== 'function') return;
    if (window.self !== window.top) return;

    const st = await window.electronAPI.licenseGetStatus();
    window.__FOKUS_LICENSE__ = st;

    if (!st || !st.valid) {
      const p = window.location.pathname.replace(/\\/g, '/');
      if (!p.endsWith('/activate.html')) {
        window.location.replace(getRootPrefix() + 'activate.html');
      }
      return;
    }

    applyLicenseUiGuards(st);

    if (typeof window.electronAPI.onLicenseStatusChanged === 'function') {
      window.electronAPI.onLicenseStatusChanged((nextSt) => {
        window.__FOKUS_LICENSE__ = nextSt;
        if (!nextSt || !nextSt.valid) {
          alert((nextSt && nextSt.reason) || 'Lizenz wurde gesperrt oder ist abgelaufen.');
          window.location.replace(getRootPrefix() + 'activate.html');
        } else {
          applyLicenseUiGuards(nextSt);
          if (typeof window.renderLicenseAndAdminSettings === 'function') {
            window.renderLicenseAndAdminSettings();
          }
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initLicenseGuard);
})();
