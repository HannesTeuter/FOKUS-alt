/**
 * nachschlagewerk.js – THW-Nachschlagewerk (DV/FwDV/Kennzahlen) & Objektpläne
 */
const OBJ_PLANS_KEY = 'thw_objektplaene_v1';

const NACHSCHLAGE_EINTRÄGE = [
  {
    kat: 'Führung & Meldewesen',
    titel: 'Stärkemeldung (ZF / UF / HE = Gesamt)',
    kurz: 'Taktische Gliederung & Personenstärke im THW',
    details: 'ZF = Zugführer/Führer · UF = Unterführer (GrFü/TrFü) · HE = Helfer/Mannschaft. Beispiel: 0/1/8 = 9 (eine Gruppe unter Unterführer). Bei Bereitstellungsraum & Vordrucken zusätzlich Verpflegungs- & Vegetarierzahl erfassen.'
  },
  {
    kat: 'Führung & Meldewesen',
    titel: 'Führungsvordrucke Fb Fü (1, 2, 3, 4, 5, 38, 45)',
    kurz: 'Standardvordrucke im Zugtrupp / FüSt',
    details: 'Fb Fü 1: Allgemeiner Meldevordruck · Fb Fü 2: Einsatztagebuch (lückenlos, Streichungen mit Grund & Zeit) · Fb Fü 3: Einsatzauftrag · Fb Fü 4: Überwachungsliste · Fb Fü 5: Einsatzübersicht · Fb Fü 38: Nachrichtenvordruck · Fb Fü 45: Funkplan.'
  },
  {
    kat: 'Gefahrgut & Schutz',
    titel: 'GAMS-Regel & Absperrabstände',
    kurz: 'Sofortmaßnahmen bei gefährlichen Stoffen / Gefahrstoffen',
    details: 'G = Gefahr erkennen (UN-Nummer, Gefahrzettel, Windrichtung) · A = Absperren (Erstabsperrung z. B. 50 m / bei Explosiv-/CBRN-Gefahr deutlich erhöhen, Windrichtung beachten) · M = Menschenrettung (unter Eigenschutz, ggf. AGT/CSA) · S = Spezialkräfte anfordern (Fachberater, TUIS, ABC/CBRN, Feuerwehr).'
  },
  {
    kat: 'Atemschutz (AGT)',
    titel: 'Atemschutzüberwachung & Sammelstelle (FwDV 7)',
    kurz: 'Einsatzzeit, Druckkontrollen & Regeneration',
    details: 'Sicherheitstrupp bereithalten, bevor Trupps im Gefahrenbereich vorgehen. Druck- und Zeitkontrollen protokollieren, Rückzugszeit rechtzeitig einplanen und nach Atemschutzeinsatz Regenerationszeit sowie Flaschenwechsel an der Sammelstelle dokumentieren.'
  },
  {
    kat: 'Wasser & Hochwasser',
    titel: 'Sandsack- & Pumpen-Faustwerte',
    kurz: 'Dammbau, Sichern & Wasserförderung',
    details: 'Sandsäcke typisch zu ca. 1/2 bis 2/3 füllen (ca. 12–15 kg Gewicht, besser stapelbar und dichtend). Bei Pumpenleistung stets Förderhöhe, Schlauchlänge/Reibungsverluste und Schmutz-/Schlammanteil berücksichtigen.'
  },
  {
    kat: 'Strom & Beleuchtung',
    titel: 'NEA / Stromerzeuger & Beleuchtung',
    kurz: 'Schieflast, Erdung, Kraftstoff & Ausleuchtung',
    details: 'Auf gleichmäßige Phasenbelastung (Schieflast begrenzen), ordnungsgemäße Erdung/Schutzmaßnahmen und ausreichenden Sicherheitsabstand von Abgasen achten. Kraftstoffverbrauch steigt bei hoher Last – Tankstopps frühzeitig einplanen.'
  }
];

let nachTab = 'vorschriften';
let nachQuery = '';
let objPlans = [];
let selectedObjId = '';

function escNach(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function initNachschlagewerk() {
  try {
    objPlans = JSON.parse(localStorage.getItem(OBJ_PLANS_KEY) || '[]') || [];
  } catch (e) {
    objPlans = [];
  }
  if (objPlans.length > 0 && !selectedObjId) selectedObjId = objPlans[0].id;
  renderNachschlageApp();
}

function saveObjPlans() {
  localStorage.setItem(OBJ_PLANS_KEY, JSON.stringify(objPlans));
  if (typeof persistCurrentMissionSnapshot === 'function') persistCurrentMissionSnapshot();
}

function renderNachschlageApp() {
  const root = document.getElementById('nachschlage-root');
  if (!root) return;

  root.innerHTML = `
    <div style="display:flex; gap:8px; background:var(--bg-card,#131c2e); border:1px solid var(--border-color,#20304c); border-radius:8px; padding:6px; flex-wrap:wrap;">
      <button type="button" class="btn-action" style="${nachTab === 'vorschriften' ? 'background:#003399; color:#fff; font-weight:700;' : ''}" onclick="switchNachTab('vorschriften')">Nachschlagewerk &amp; Einsatzhilfen (${NACHSCHLAGE_EINTRÄGE.length})</button>
      <button type="button" class="btn-action" style="${nachTab === 'objektplaene' ? 'background:#003399; color:#fff; font-weight:700;' : ''}" onclick="switchNachTab('objektplaene')">Objekt- &amp; Gebäudepläne (${objPlans.length})</button>
    </div>
    <div id="nach-content"></div>
  `;

  if (nachTab === 'vorschriften') renderVorschriftenView();
  else renderObjektplaeneView();
}

window.switchNachTab = function(t) { nachTab = t; renderNachschlageApp(); };

function renderVorschriftenView() {
  const box = document.getElementById('nach-content');
  if (!box) return;
  const q = nachQuery.toLowerCase().trim();
  const list = NACHSCHLAGE_EINTRÄGE.filter(item =>
    !q || item.titel.toLowerCase().includes(q) || item.kat.toLowerCase().includes(q) || item.kurz.toLowerCase().includes(q) || item.details.toLowerCase().includes(q)
  );

  box.innerHTML = `
    <div class="nach-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <h3 style="margin:0; font-size:15px; color:#60a5fa;">Einsatz-Nachschlagewerk (Offline verfügbar)</h3>
        <input type="text" class="nach-inp" style="width:280px;" placeholder="Stichwort, DV, GAMS, AGT, Pumpen suchen..." value="${escNach(nachQuery)}" oninput="onNachSearch(this.value)">
      </div>
      <div class="nach-cards">
        ${list.map(item => `
          <div class="nach-card">
            <div style="font-size:10.5px; font-weight:800; color:#60a5fa; text-transform:uppercase;">${escNach(item.kat)}</div>
            <div style="font-size:14.5px; font-weight:800; color:#f8fafc;">${escNach(item.titel)}</div>
            <div style="font-size:12px; color:#93c5fd; font-weight:600;">${escNach(item.kurz)}</div>
            <div style="font-size:12px; color:#cbd5e1; line-height:1.5; margin-top:4px;">${escNach(item.details)}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

window.onNachSearch = function(v) { nachQuery = v; renderVorschriftenView(); };

function renderObjektplaeneView() {
  const box = document.getElementById('nach-content');
  if (!box) return;
  const activePlan = objPlans.find(p => p.id === selectedObjId) || objPlans[0] || null;

  box.innerHTML = `
    <div class="obj-grid">
      <div class="nach-panel" style="display:flex; flex-direction:column; gap:10px;">
        <h3 style="margin:0; font-size:15px; color:#60a5fa;">Objektplan erfassen / hochladen</h3>
        <div>
          <label class="nach-lbl">Objektname / Gebäude *</label>
          <input type="text" id="obj-in-name" class="nach-inp" placeholder="z. B. Rathaus / Krankenhaus / Lagerhalle Nord">
        </div>
        <div>
          <label class="nach-lbl">Adresse / Zufahrt</label>
          <input type="text" id="obj-in-addr" class="nach-inp" placeholder="Straße, Zufahrtstor, Ansprechpartner">
        </div>
        <div>
          <label class="nach-lbl">Plan-Bild / Skizze (optional)</label>
          <input type="file" id="obj-in-file" accept="image/*" class="nach-inp" style="padding:4px;">
        </div>
        <div>
          <label class="nach-lbl">Objekthinweise (Gefahren, Hydranten, Einspeisung, Zugänge)</label>
          <textarea id="obj-in-notes" rows="4" class="nach-inp" placeholder="z. B. Einspeisestelle Ostseite, Keller mit Trafo, Wasserentnahme 120 m nördlich..."></textarea>
        </div>
        <button type="button" class="btn-action" style="background:#10b981; color:#fff; padding:9px; font-weight:700;" onclick="addObjektPlan()">Objektplan speichern</button>

        <hr style="border:0; border-top:1px solid var(--border-color,#20304c); margin:4px 0;">
        <div class="nach-lbl">Gespeicherte Objektpläne (${objPlans.length})</div>
        <div style="display:flex; flex-direction:column; gap:6px; max-height:260px; overflow-y:auto;">
          ${objPlans.length === 0
            ? `<div style="font-size:12px; color:var(--text-muted);">Noch keine Objektpläne hinterlegt.</div>`
            : objPlans.map(p => `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; padding:8px 10px; border-radius:6px; background:var(--bg-main,#0b111e); border:1px solid ${activePlan && activePlan.id === p.id ? '#3b82f6' : '#2a3b5c'};">
                  <button type="button" style="background:none; border:none; color:#f8fafc; text-align:left; cursor:pointer; flex:1; font-weight:700; font-size:12.5px;" onclick="selectObjektPlan('${p.id}')">
                    ${escNach(p.name)}
                    <div style="font-size:10.5px; color:var(--text-muted); font-weight:400;">${escNach(p.adresse || '')}</div>
                  </button>
                  <button type="button" class="btn-action btn-danger" style="padding:2px 7px; font-size:11px;" onclick="deleteObjektPlan('${p.id}')">X</button>
                </div>
              `).join('')
          }
        </div>
      </div>

      <div class="nach-panel">
        ${!activePlan
          ? `<div style="text-align:center; padding:48px; color:var(--text-muted);">Wähle links einen Objektplan aus oder lege einen neuen Gebäude-/Objektplan an.</div>`
          : `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap; border-bottom:1px solid var(--border-color,#20304c); padding-bottom:10px; margin-bottom:12px;">
              <div>
                <h3 style="margin:0; font-size:16px; color:#f8fafc;">${escNach(activePlan.name)}</h3>
                <div style="font-size:12px; color:#93c5fd; margin-top:2px;">${escNach(activePlan.adresse || 'Keine Adresse angegeben')}</div>
              </div>
              <span style="font-size:11px; color:var(--text-muted);">Erfasst: ${escNach(activePlan.erstellt || '-')}</span>
            </div>
            <div style="background:var(--bg-main,#0b111e); border:1px solid var(--border-color,#2a3b5c); border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12.5px; line-height:1.55;">
              <strong>Einsatz- &amp; Gebäudehinweise:</strong><br>
              ${escNach(activePlan.hinweise || 'Keine besonderen Hinweise eingetragen.')}
            </div>
            ${activePlan.imageData
              ? `<div style="text-align:center; background:#0b111e; padding:10px; border-radius:6px; border:1px solid #2a3b5c;">
                   <img src="${activePlan.imageData}" alt="${escNach(activePlan.name)}" style="max-width:100%; max-height:540px; object-fit:contain; border-radius:4px;">
                 </div>`
              : `<div style="padding:28px; text-align:center; background:#0b111e; border-radius:6px; border:1px dashed #334155; color:var(--text-muted); font-size:12.5px;">Für diesen Objektplan wurde kein Bild hochgeladen (nur Text- &amp; Zufahrtshinweise).</div>`
            }
          `
        }
      </div>
    </div>
  `;
}

window.selectObjektPlan = function(id) { selectedObjId = id; renderObjektplaeneView(); };

window.addObjektPlan = function() {
  const name = document.getElementById('obj-in-name')?.value.trim();
  if (!name) return alert('Bitte einen Objektnamen angeben.');
  const adresse = document.getElementById('obj-in-addr')?.value.trim() || '';
  const hinweise = document.getElementById('obj-in-notes')?.value.trim() || '';
  const fileInput = document.getElementById('obj-in-file');
  const file = fileInput && fileInput.files && fileInput.files[0];

  const finishSave = (imageData = '') => {
    const newPlan = {
      id: 'obj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name,
      adresse,
      hinweise,
      imageData,
      erstellt: new Date().toLocaleString('de-DE'),
      _syncTs: Date.now()
    };
    objPlans.unshift(newPlan);
    selectedObjId = newPlan.id;
    saveObjPlans();
    renderObjektplaeneView();
  };

  if (file) {
    const reader = new FileReader();
    reader.onload = function(ev) {
      const img = new Image();
      img.onload = function() {
        const maxW = 1400;
        let w = img.width, h = img.height;
        if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
        const cvs = document.createElement('canvas');
        cvs.width = w; cvs.height = h;
        cvs.getContext('2d').drawImage(img, 0, 0, w, h);
        finishSave(cvs.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => finishSave('');
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  } else {
    finishSave('');
  }
};

window.deleteObjektPlan = function(id) {
  if (!confirm('Objektplan löschen?')) return;
  objPlans = objPlans.filter(x => String(x.id) !== String(id));
  if (typeof window.markIdAsDeletedForSync === 'function') window.markIdAsDeletedForSync(OBJ_PLANS_KEY, id);
  if (selectedObjId === id) selectedObjId = objPlans[0]?.id || '';
  saveObjPlans();
  renderObjektplaeneView();
};

document.addEventListener('DOMContentLoaded', initNachschlagewerk);
