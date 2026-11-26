/**
 * etb_ui.js – Wiederverwendbare Fb-Fü-2 ETB-Hauptansicht & Live-Schnellleiste
 * Zentrale UI-Komponente für alle Einsatzarten (Realeinsatz, Umzug, Bereitstellungsraum)
 */

let sharedEtbSubTab = 'journal';
let sharedEtbSearch = '';
let sharedEtbStornoId = null;
let sharedDrawerManual = null;

/**
 * Rendert das vollständige Einsatztagebuch (Fb Fü 2) als ersten Hauptreiter
 */
function renderEmbeddedEtbView(targetId = 'embedded-etb-root') {
  const root = document.getElementById(targetId);
  if (!root || typeof getCentralEtbEntries !== 'function') return;

  const entries = getCentralEtbEntries();
  const meta = getCentralEtbMeta();
  const activeMission = typeof getActiveMissionRecord === 'function' ? getActiveMissionRecord() : null;

  const stichwort = activeMission ? activeMission.stichwort : meta.einsatzName;
  const ort       = activeMission ? activeMission.ort : (meta.einsatzOrt || '-');
  const fst       = activeMission ? activeMission.fuehrung.fuehrungsstelle : meta.fuehrungsstelle;
  const elName    = activeMission ? (activeMission.fuehrung.einsatzleiter || '-') : '-';
  const ztrName   = activeMission ? (activeMission.fuehrung.zugtruppfuehrer || '-') : '-';
  const etbName   = activeMission ? (activeMission.fuehrung.etbFuehrer || '-') : (meta.etbFuehrer || '-');
  const datumStr  = activeMission ? activeMission.datum : new Date().toLocaleDateString('de-DE');

  root.innerHTML = `
    <div style="max-width: 1620px; margin: 0 auto; padding: 14px 18px 36px 18px; display: flex; flex-direction: column; gap: 14px;">
      <!-- SCHREIBGESCHÜTZTER FB FÜ 2 KOPFBOGEN -->
      <div style="background: var(--bg-card, #131c2e); border: 1px solid var(--border-color, #20304c); border-top: 4px solid #003399; border-radius: 8px; padding: 14px 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color, #20304c); padding-bottom: 8px; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="background: #003399; color: #fff; font-weight: 800; padding: 3px 9px; border-radius: 4px; font-size: 12px;">Fb Fü 2</span>
            <strong style="font-size: 15px; color: var(--text-main, #f8fafc);">Einsatztagebuch – Festgeschriebene Einsatzdaten</strong>
            <span style="font-size: 11px; color: #94a3b8; background: rgba(255,255,255,0.06); padding: 2px 8px; border-radius: 4px;">Schreibgeschützt</span>
          </div>
          <div style="font-size: 12px; color: var(--text-muted, #8fa0bc);">
            Datum: <strong>${escEtbUi(datumStr)}</strong> &nbsp;|&nbsp; Einträge: <strong>${entries.length}</strong>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; font-size: 12.5px;">
          <div style="background: var(--bg-main, #0b111e); padding: 8px 10px; border-radius: 5px; border: 1px solid var(--border-color, #20304c);">
            <div style="font-size: 10.5px; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Einsatz / Stichwort</div>
            <div style="font-weight: 800; color: var(--text-main, #f8fafc); margin-top: 2px;">${escEtbUi(stichwort)}</div>
          </div>
          <div style="background: var(--bg-main, #0b111e); padding: 8px 10px; border-radius: 5px; border: 1px solid var(--border-color, #20304c);">
            <div style="font-size: 10.5px; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Einsatzort / Adresse</div>
            <div style="font-weight: 700; color: var(--text-main, #e2e8f0); margin-top: 2px;">${escEtbUi(ort)}</div>
          </div>
          <div style="background: var(--bg-main, #0b111e); padding: 8px 10px; border-radius: 5px; border: 1px solid var(--border-color, #20304c);">
            <div style="font-size: 10.5px; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">Führungsstelle</div>
            <div style="font-weight: 700; color: var(--text-main, #e2e8f0); margin-top: 2px;">${escEtbUi(fst)}</div>
          </div>
          <div style="background: var(--bg-main, #0b111e); padding: 8px 10px; border-radius: 5px; border: 1px solid var(--border-color, #20304c);">
            <div style="font-size: 10.5px; color: var(--text-muted); font-weight: 700; text-transform: uppercase;">EL / ZTrFü / ETB-Führer</div>
            <div style="font-weight: 700; color: #60a5fa; margin-top: 2px;">EL: ${escEtbUi(elName)} · ZTrFü: ${escEtbUi(ztrName)} · ETB: ${escEtbUi(etbName)}</div>
          </div>
        </div>
      </div>

      <!-- SUB-TABS (JOURNAL & REVISIONS-ARCHIV) -->
      <div style="display: flex; gap: 8px; background: var(--bg-card, #131c2e); border: 1px solid var(--border-color, #20304c); border-radius: 8px; padding: 6px; flex-wrap: wrap;">
        <button type="button" class="btn-action" style="${sharedEtbSubTab === 'journal' ? 'background:#003399; color:#fff; font-weight:700;' : ''}" onclick="switchSharedEtbSubTab('journal', '${targetId}')">
          Einsatztagebuch Fb Fü 2 (${entries.length})
        </button>
        <button type="button" class="btn-action" style="${sharedEtbSubTab === 'archiv' ? 'background:#003399; color:#fff; font-weight:700;' : ''}" onclick="switchSharedEtbSubTab('archiv', '${targetId}')">
          Revisions-Archiv &amp; Echtheitsprüfung (SHA-256)
        </button>
      </div>

      <div id="${targetId}-body"></div>
    </div>
  `;

  if (sharedEtbSubTab === 'journal') renderSharedEtbJournal(`${targetId}-body`, targetId);
  else renderSharedEtbArchiv(`${targetId}-body`);
}

window.switchSharedEtbSubTab = function(sub, targetId) {
  sharedEtbSubTab = sub;
  renderEmbeddedEtbView(targetId);
};

function renderSharedEtbJournal(bodyId, rootId) {
  const box = document.getElementById(bodyId);
  if (!box) return;

  const entries = getCentralEtbEntries();
  const q = sharedEtbSearch.toLowerCase().trim();
  const filtered = entries.slice().reverse().filter(e =>
    !q || String(e.nr).includes(q) || e.text.toLowerCase().includes(q) || (e.veranlassung || '').toLowerCase().includes(q)
  );

  box.innerHTML = `
    <!-- SCHNELLERFASSUNG (1:1 SPALTEN FB FÜ 2) -->
    <div style="background: var(--bg-card, #131c2e); border: 1px solid var(--border-color, #20304c); border-radius: 8px; padding: 14px; margin-bottom: 14px;">
      <div style="font-size: 13px; font-weight: 800; color: #60a5fa; margin-bottom: 8px;">
        Neuen Eintrag erfassen (Lfd. Nr. <span id="${rootId}-next-nr">${entries.length + 1}</span>)
      </div>
      <div style="display: grid; grid-template-columns: 115px 1fr 240px auto; gap: 8px; align-items: end;">
        <div>
          <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">Zeit (optional)</label>
          <input type="time" id="${rootId}-in-zeit" style="width:100%; padding:7px; border-radius:5px; border:1px solid var(--border-color); background:var(--bg-main); color:var(--text-main);">
        </div>
        <div>
          <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">Darstellung der Ereignisse *</label>
          <input type="text" id="${rootId}-in-text" placeholder="Ereignis / Meldung eingeben..." style="width:100%; padding:7px 9px; border-radius:5px; border:1px solid var(--border-color); background:var(--bg-main); color:var(--text-main);" onkeydown="if(event.key==='Enter') submitSharedEtb('${rootId}')">
        </div>
        <div>
          <label style="display:block; font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:3px;">Bemerkungen</label>
          <input type="text" id="${rootId}-in-bem" placeholder="Veranlassung / Maßnahme" style="width:100%; padding:7px 9px; border-radius:5px; border:1px solid var(--border-color); background:var(--bg-main); color:var(--text-main);" onkeydown="if(event.key==='Enter') submitSharedEtb('${rootId}')">
        </div>
        <button type="button" class="btn-action" style="background:#10b981; color:#fff; padding:8px 16px; font-weight:700;" onclick="submitSharedEtb('${rootId}')">Eintragen</button>
      </div>
    </div>

    <!-- INLINE-STORNO-LEISTE -->
    <div id="${rootId}-storno-bar" style="display:none; background:rgba(220,38,38,0.12); border:1px solid #ef4444; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
      <div id="${rootId}-storno-title" style="font-size:13px; font-weight:800; color:#fca5a5; margin-bottom:8px;">Eintrag streichen</div>
      <div style="display:grid; grid-template-columns: 1fr auto auto; gap:8px;">
        <input type="text" id="${rootId}-storno-reason" placeholder="Begründung für die Streichung (Pflichtfeld nach THW-DV 1-100)..." style="padding:7px 9px; border-radius:5px; border:1px solid #ef4444; background:var(--bg-main); color:var(--text-main);" onkeydown="if(event.key==='Enter') confirmSharedStorno('${rootId}')">
        <button type="button" class="btn-action btn-danger" onclick="confirmSharedStorno('${rootId}')">Streichung bestätigen</button>
        <button type="button" class="btn-action" onclick="cancelSharedStorno('${rootId}')">Abbrechen</button>
      </div>
    </div>

    <!-- FB FÜ 2 TABELLE -->
    <div style="background: var(--bg-card, #131c2e); border: 1px solid var(--border-color, #20304c); border-radius: 8px; padding: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
        <input type="text" placeholder="Im ETB suchen..." value="${escEtbUi(sharedEtbSearch)}" oninput="onSharedEtbSearch(this.value, '${rootId}')" style="width: 260px; padding: 7px 9px; border-radius: 5px; border: 1px solid var(--border-color); background: var(--bg-main); color: var(--text-main);">
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button type="button" class="btn-action" style="background:#003399; color:#fff; font-weight:700;" onclick="printSharedFbFu2Pdf()">PDF / Drucken (Fb Fü 2)</button>
          <button type="button" class="btn-action" onclick="triggerSharedEtbArchive()">Revisions-Archiv sichern (SHA-256)</button>
        </div>
      </div>

      <div style="overflow-x: auto; border: 1px solid var(--border-color, #20304c); border-radius: 6px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; text-align: left;">
          <thead>
            <tr style="background: var(--bg-main, #0b111e); color: var(--text-muted); border-bottom: 1px solid var(--border-color);">
              <th style="padding: 9px 10px; width: 75px;">Lfd. Nr.</th>
              <th style="padding: 9px 10px; width: 130px;">Datum / Uhrzeit</th>
              <th style="padding: 9px 10px;">Darstellung der Ereignisse</th>
              <th style="padding: 9px 10px; width: 230px;">Bemerkungen</th>
              <th style="padding: 9px 10px; width: 95px;">Korrektur</th>
            </tr>
          </thead>
          <tbody id="${rootId}-etb-tbody">
            ${filtered.length === 0
              ? `<tr><td colspan="5" style="text-align:center; padding:24px; color:#64748b;">Keine Einträge vorhanden.</td></tr>`
              : filtered.map(e => {
                  const bemText = [
                    e.veranlassung ? escEtbUi(e.veranlassung) : '',
                    e.isNachtrag ? `Nachtrag (${e.sysTime})` : ''
                  ].filter(Boolean).join(' · ');
                  return `
                    <tr style="border-bottom: 1px solid var(--border-color); ${e.storniert ? 'opacity:0.65; background:rgba(220,38,38,0.08);' : ''}">
                      <td style="padding: 9px 10px; font-weight: 800; color: #60a5fa; text-align: center;">${e.nr}</td>
                      <td style="padding: 9px 10px;"><strong>${e.datum}</strong><br>${e.zeit} Uhr</td>
                      <td style="padding: 9px 10px;">
                        ${e.storniert
                          ? `<del>${escEtbUi(e.text)}</del><div style="color:#f87171; font-size:11px; font-weight:700; margin-top:3px;">[GESTRICHEN um ${e.stornoZeit}: ${escEtbUi(e.stornoGrund)}]</div>`
                          : escEtbUi(e.text)
                        }
                      </td>
                      <td style="padding: 9px 10px; font-size: 12px; color: var(--text-muted);">${bemText || '-'}</td>
                      <td style="padding: 9px 10px;">
                        ${e.storniert
                          ? `<span style="font-size:11px; color:#94a3b8;">Gestrichen</span>`
                          : `<button type="button" class="btn-action btn-danger" style="padding:4px 8px; font-size:11px;" onclick="openSharedStorno('${e.id}', ${e.nr}, '${rootId}')">Streichen</button>`
                        }
                      </td>
                    </tr>
                  `;
                }).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

window.submitSharedEtb = function(rootId) {
  const zeit = document.getElementById(`${rootId}-in-zeit`)?.value || '';
  const text = document.getElementById(`${rootId}-in-text`)?.value.trim();
  const bem  = document.getElementById(`${rootId}-in-bem`)?.value.trim();
  if (!text) return;

  addCentralEtbEntry({ quelle: 'Manuell', text, veranlassung: bem, customTime: zeit });
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  renderEmbeddedEtbView(rootId);
  renderEtbSideDrawerFeed();
};

window.onSharedEtbSearch = function(val, rootId) {
  sharedEtbSearch = val;
  renderSharedEtbJournal(`${rootId}-body`, rootId);
};

window.openSharedStorno = function(entryId, nr, rootId) {
  sharedEtbStornoId = entryId;
  const bar = document.getElementById(`${rootId}-storno-bar`);
  const title = document.getElementById(`${rootId}-storno-title`);
  const inp = document.getElementById(`${rootId}-storno-reason`);
  if (!bar || !inp) return;
  if (title) title.innerText = `Lfd. Nr. ${nr} streichen (Eintrag bleibt durchgestrichen dokumentiert):`;
  inp.value = '';
  bar.style.display = 'block';
  inp.focus();
};

window.confirmSharedStorno = function(rootId) {
  if (!sharedEtbStornoId) return;
  const grund = document.getElementById(`${rootId}-storno-reason`)?.value.trim();
  if (!grund) return alert('Bitte eine Begründung angeben.');
  stornoCentralEtbEntry(sharedEtbStornoId, grund);
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
  sharedEtbStornoId = null;
  renderEmbeddedEtbView(rootId);
  renderEtbSideDrawerFeed();
};

window.cancelSharedStorno = function(rootId) {
  sharedEtbStornoId = null;
  const bar = document.getElementById(`${rootId}-storno-bar`);
  if (bar) bar.style.display = 'none';
};

window.printSharedFbFu2Pdf = async function() {
  const entries = getCentralEtbEntries();
  const meta = getCentralEtbMeta();
  const seal = typeof computeSha256Hex === 'function' ? await computeSha256Hex(JSON.stringify({ meta, entries })) : '';
  const fullHtml = buildFbFu2PrintableHtml(entries, meta, seal);

  // Eigenes sauberes Druckfenster öffnen – garantiert ohne schwarzen Rand oder überlagerte UI-Elemente
  const printWin = window.open('', '_blank', 'width=1000,height=800');
  if (!printWin) {
    alert('Bitte Pop-ups für die Druckvorschau erlauben.');
    return;
  }
  printWin.document.open();
  printWin.document.write(fullHtml);
  printWin.document.close();

  setTimeout(() => {
    printWin.focus();
    printWin.print();
  }, 250);
};

window.triggerSharedEtbArchive = async function() {
  const res = await createRevisionssicheresEtbArchiv();
  alert(`Revisionssicheres PDF-Archiv (Fb Fü 2) & Prüfdatei erstellt (${res.count} Einträge).\nSHA-256 Prüfsumme:\n${res.sha256}`);
};

function renderSharedEtbArchiv(bodyId) {
  const box = document.getElementById(bodyId);
  if (!box) return;

  box.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px;">
      <div style="background: var(--bg-card, #131c2e); border: 1px solid var(--border-color); border-radius: 8px; padding: 16px;">
        <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Revisionssicheres PDF-Archiv (Fb Fü 2)</h3>
        <p style="font-size:13px; line-height:1.6; color:var(--text-main);">
          Erstellt die unveränderbare <strong>Fb Fü 2 PDF-Urkunde</strong> mit originalem THW-Logo sowie die mit <strong>SHA-256</strong> versiegelte Prüfdatei (<code>.etb.json</code>).
        </p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-action" style="background:#003399; color:#fff; font-weight:700;" onclick="triggerSharedEtbArchive()">PDF-Archiv &amp; SHA-256 sichern</button>
          <button type="button" class="btn-action" onclick="printSharedFbFu2Pdf()">Vordruck Fb Fü 2 drucken</button>
        </div>
      </div>

      <div style="background: var(--bg-card, #131c2e); border: 1px solid var(--border-color); border-radius: 8px; padding: 16px;">
        <h3 style="margin-top:0; color:#60a5fa; font-size:15px;">Archivdatei auf Unveränderbarkeit prüfen</h3>
        <p style="font-size:13px; line-height:1.6; color:var(--text-muted);">
          Wähle eine gespeicherte <code>.etb.json</code>-Datei aus, um die SHA-256-Prüfsumme zu prüfen:
        </p>
        <input type="file" accept=".json" onchange="verifySharedEtbFile(event)" style="margin-bottom: 10px;">
        <div id="shared-etb-verify-res"></div>
      </div>
    </div>
  `;
}

window.verifySharedEtbFile = function(event) {
  const file = event.target.files && event.target.files[0];
  const resBox = document.getElementById('shared-etb-verify-res');
  if (!file || !resBox) return;

  const reader = new FileReader();
  reader.onload = async function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed.integritaet || !parsed.integritaet.pruefsumme) {
        resBox.innerHTML = `<div style="padding:10px; background:rgba(220,38,38,0.2); border:1px solid #ef4444; border-radius:6px; color:#fca5a5;">Keine SHA-256-Signatur enthalten.</div>`;
        return;
      }
      const savedHash = parsed.integritaet.pruefsumme;
      const copy = { ...parsed };
      delete copy.integritaet;
      const recalc = await computeSha256Hex(JSON.stringify(copy));
      resBox.innerHTML = recalc === savedHash
        ? `<div style="padding:10px; background:rgba(16,185,129,0.18); border:1px solid #10b981; border-radius:6px; color:#34d399;"><strong>ECHTHEIT BESTÄTIGT – UNVERÄNDERT</strong><br><small>SHA-256: ${recalc}</small></div>`
        : `<div style="padding:10px; background:rgba(220,38,38,0.22); border:1px solid #ef4444; border-radius:6px; color:#fca5a5;"><strong>WARNUNG: MANIPULATION ERKANNT!</strong></div>`;
    } catch (err) {
      resBox.innerHTML = `<div style="padding:10px; color:#fca5a5;">Datei konnte nicht gelesen werden.</div>`;
    }
  };
  reader.readAsText(file);
};

// =========================================================================
// RECHTE EINKLAPPBARE LIVE-ETB SCHNELLLEISTE (FÜR ALLE NICHT-ETB REITER)
// =========================================================================

function initModuleEtbDrawer() {
  if (document.getElementById('mod-etb-drawer')) return;

  const drawer = document.createElement('aside');
  drawer.id = 'mod-etb-drawer';
  drawer.style.cssText = `
    position: fixed;
    right: 0;
    top: 92px;
    bottom: 44px;
    width: 330px;
    max-width: 90vw;
    background: var(--bg-card, #131c2e);
    border-left: 1px solid var(--border-color, #20304c);
    z-index: 900;
    display: none;
    flex-direction: column;
    box-shadow: -6px 0 20px rgba(0,0,0,0.4);
  `;

  drawer.innerHTML = `
    <div style="padding: 10px 12px; background: #07162c; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center;">
      <strong style="font-size: 13px; color: #60a5fa;">Live-ETB Schnellleiste</strong>
      <button type="button" class="btn-header" style="padding: 2px 8px; font-size: 11px;" onclick="toggleModuleEtbDrawer(false)">Ausblenden</button>
    </div>
    <div id="mod-etb-drawer-feed" style="flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px;"></div>
    <div style="padding: 10px; border-top: 1px solid var(--border-color); background: var(--bg-main, #0b111e); display: flex; flex-direction: column; gap: 6px;">
      <input type="text" id="mod-drawer-text" placeholder="Schnelleintrag ins ETB (Enter)..." style="width:100%; padding:7px 9px; border-radius:5px; border:1px solid #2a3b5c; background:#131c2e; color:#f8fafc; font-size:12px; box-sizing:border-box;" onkeydown="if(event.key==='Enter') submitModuleDrawerEtb()">
      <div style="display: flex; gap: 6px;">
        <input type="text" id="mod-drawer-bem" placeholder="Bemerkung..." style="flex:1; padding:7px 9px; border-radius:5px; border:1px solid #2a3b5c; background:#131c2e; color:#f8fafc; font-size:12px;" onkeydown="if(event.key==='Enter') submitModuleDrawerEtb()">
        <button type="button" class="btn-action" style="background:#10b981; color:#fff; font-weight:700;" onclick="submitModuleDrawerEtb()">+</button>
      </div>
    </div>
  `;

  document.body.appendChild(drawer);
  renderEtbSideDrawerFeed();
}

window.updateModuleEtbDrawerForTab = function(isEtbMainTab) {
  const drawer = document.getElementById('mod-etb-drawer');
  if (!drawer) return;

  if (sharedDrawerManual !== null) {
    drawer.style.display = sharedDrawerManual ? 'flex' : 'none';
    if (sharedDrawerManual) renderEtbSideDrawerFeed();
    return;
  }

  drawer.style.display = isEtbMainTab ? 'none' : 'flex';
  if (!isEtbMainTab) renderEtbSideDrawerFeed();
};

window.toggleModuleEtbDrawer = function(forceVal) {
  const drawer = document.getElementById('mod-etb-drawer');
  if (!drawer) return;
  if (typeof forceVal === 'boolean') {
    sharedDrawerManual = forceVal;
  } else {
    sharedDrawerManual = drawer.style.display === 'none';
  }
  drawer.style.display = sharedDrawerManual ? 'flex' : 'none';
  if (sharedDrawerManual) renderEtbSideDrawerFeed();
};

function renderEtbSideDrawerFeed() {
  const feed = document.getElementById('mod-etb-drawer-feed');
  if (!feed || typeof getCentralEtbEntries !== 'function') return;

  const list = getCentralEtbEntries().slice().reverse().slice(0, 15);
  feed.innerHTML = list.length === 0
    ? `<div style="text-align:center; color:#64748b; font-size:12px; padding:18px;">Noch keine ETB-Einträge.</div>`
    : list.map(e => `
        <div style="background: var(--bg-main, #0b111e); border-left: 3px solid ${e.storniert ? '#ef4444' : '#3b82f6'}; padding: 7px 9px; border-radius: 4px; font-size: 12px; ${e.storniert ? 'opacity: 0.65;' : ''}">
          <div style="font-size: 11px; color: ${e.storniert ? '#fca5a5' : '#93c5fd'}; font-weight: 700; margin-bottom: 2px;">
            #${e.nr} · ${e.zeit} Uhr ${e.storniert ? '· [GESTRICHEN]' : ''}
          </div>
          <div style="color: #f8fafc;">
            ${e.storniert
              ? `<del style="color:#94a3b8;">${escEtbUi(e.text)}</del><div style="color:#f87171; font-size:10.5px; margin-top:2px;">Grund: ${escEtbUi(e.stornoGrund)}</div>`
              : escEtbUi(e.text)}
          </div>
        </div>
      `).join('');
}

window.submitModuleDrawerEtb = function() {
  const txt = document.getElementById('mod-drawer-text')?.value.trim();
  const bem = document.getElementById('mod-drawer-bem')?.value.trim();
  if (!txt) return;

  addCentralEtbEntry({ quelle: 'Manuell', text: txt, veranlassung: bem });
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();

  document.getElementById('mod-drawer-text').value = '';
  document.getElementById('mod-drawer-bem').value = '';
  renderEtbSideDrawerFeed();
};

function escEtbUi(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

window.renderEmbeddedEtbView = renderEmbeddedEtbView;
window.initModuleEtbDrawer = initModuleEtbDrawer;
window.renderEtbSideDrawerFeed = renderEtbSideDrawerFeed;

/**
 * Aktualisiert bei einem Live-Sync NUR den Tabellenkörper & die nächste Lfd. Nr.,
 * damit ein gerade getippter Text oder eine offene Storno-Eingabe niemals verloren geht!
 */
window.refreshEmbeddedEtbTableOnly = function(rootId = 'embedded-etb-root') {
  const tbody = document.getElementById(`${rootId}-etb-tbody`);
  if (!tbody || typeof getCentralEtbEntries !== 'function') {
    renderEmbeddedEtbView(rootId);
    return;
  }
  const entries = getCentralEtbEntries();
  const nextNrEl = document.getElementById(`${rootId}-next-nr`);
  if (nextNrEl) nextNrEl.innerText = String(entries.length + 1);

  const q = sharedEtbSearch.toLowerCase().trim();
  const filtered = entries.slice().reverse().filter(e =>
    !q || String(e.nr).includes(q) || e.text.toLowerCase().includes(q) || (e.veranlassung || '').toLowerCase().includes(q)
  );

  tbody.innerHTML = filtered.length === 0
    ? `<tr><td colspan="5" style="text-align:center; padding:24px; color:#64748b;">Keine Einträge vorhanden.</td></tr>`
    : filtered.map(e => {
        const bemText = [
          e.veranlassung ? escEtbUi(e.veranlassung) : '',
          e.isNachtrag ? `Nachtrag (${e.sysTime})` : ''
        ].filter(Boolean).join(' · ');
        return `
          <tr style="border-bottom: 1px solid var(--border-color); ${e.storniert ? 'opacity:0.65; background:rgba(220,38,38,0.08);' : ''}">
            <td style="padding: 9px 10px; font-weight: 800; color: #60a5fa; text-align: center;">${e.nr}</td>
            <td style="padding: 9px 10px;"><strong>${e.datum}</strong><br>${e.zeit} Uhr</td>
            <td style="padding: 9px 10px;">
              ${e.storniert
                ? `<del>${escEtbUi(e.text)}</del><div style="color:#f87171; font-size:11px; font-weight:700; margin-top:3px;">[GESTRICHEN um ${e.stornoZeit}: ${escEtbUi(e.stornoGrund)}]</div>`
                : escEtbUi(e.text)
              }
            </td>
            <td style="padding: 9px 10px; font-size: 12px; color: var(--text-muted);">${bemText || '-'}</td>
            <td style="padding: 9px 10px;">
              ${e.storniert
                ? `<span style="font-size:11px; color:#94a3b8;">Gestrichen</span>`
                : `<button type="button" class="btn-action btn-danger" style="padding:4px 8px; font-size:11px;" onclick="openSharedStorno('${e.id}', ${e.nr}, '${rootId}')">Streichen</button>`
              }
            </td>
          </tr>
        `;
      }).join('');
};
