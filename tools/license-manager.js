#!/usr/bin/env node
/**
 * tools/license-manager.js – Admin-CLI für THW FOKUS Lizenz- & Fernverwaltung
 * BLEIBT STRENG LOKAL / IM PRIVATEN REPO (wird NICHT in die .exe gepackt!)
 *
 * Befehle:
 *   node tools/license-manager.js keygen
 *     -> Erzeugt Ed25519 Schlüsselpaar, schreibt Public Key in license_core.js,
 *        erstellt deine erste ADMIN-Master-Lizenz & initiale license-registry.json.
 *
 *   node tools/license-manager.js issue
 *     -> Interaktiver Assistent zum Ausstellen von SINGLE_BASIC / SINGLE_PRO / OV_UNLIMITED / ADMIN Lizenzen.
 *
 *   node tools/license-manager.js revoke <lic_id> "<Grund>"
 *     -> Sperrt eine Lizenz aus der Ferne und erzeugt signierte tools/out/license-registry.json.
 *
 *   node tools/license-manager.js unrevoke <lic_id>
 *     -> Hebt die Sperre einer Lizenz wieder auf und signiert tools/out/license-registry.json neu.
 *
 *   node tools/license-manager.js extend <lic_id> <YYYY-MM-DD>
 *     -> Verlängert das Ablaufdatum einer Lizenz aus der Ferne (ohne neuen Key beim Kunden!).
 *
 *   node tools/license-manager.js list
 *     -> Zeigt alle ausgestellten Lizenzen und aktuellen Sperr-/Override-Status an.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const ROOT_DIR = path.resolve(__dirname, '..');
const KEYS_DIR = path.join(__dirname, 'keys');
const OUT_DIR  = path.join(__dirname, 'out');
const PRIV_PATH = path.join(KEYS_DIR, 'private.pem');
const PUB_PATH  = path.join(KEYS_DIR, 'public.pem');
const DB_PATH   = path.join(KEYS_DIR, 'registry-db.json');
const CORE_PATH = path.join(ROOT_DIR, 'license_core.js');

const licCore = require(CORE_PATH);

function signLicensePayloadLocal(payload, privateKeyPem) {
  const payloadStr = licCore.canonicalStringify(payload);
  const sig = crypto.sign(null, Buffer.from(payloadStr, 'utf8'), privateKeyPem);
  return `FOKUS-${licCore.b64UrlEncode(payloadStr)}.${licCore.b64UrlEncode(sig)}`;
}

function signRegistryObjectLocal(registryData, privateKeyPem) {
  const clean = {
    v: 1,
    updatedAt: registryData.updatedAt || new Date().toISOString(),
    revoked: registryData.revoked || {},
    overrides: registryData.overrides || {}
  };
  const sig = crypto.sign(null, Buffer.from(licCore.canonicalStringify(clean), 'utf8'), privateKeyPem);
  return { ...clean, signature: licCore.b64UrlEncode(sig) };
}

function ensureDirs() {
  fs.mkdirSync(KEYS_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    return { issued: [], revoked: {}, overrides: {} };
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function saveDb(db) {
  ensureDirs();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function readPrivateKey() {
  if (!fs.existsSync(PRIV_PATH)) {
    console.error('FEHLER: Kein Private Key gefunden! Bitte zuerst "node tools/license-manager.js keygen" ausführen.');
    process.exit(1);
  }
  return fs.readFileSync(PRIV_PATH, 'utf8');
}

function writeSignedRegistry(db, privPem) {
  const signed = signRegistryObjectLocal({
    updatedAt: new Date().toISOString(),
    revoked: db.revoked || {},
    overrides: db.overrides || {}
  }, privPem);
  const outPath = path.join(OUT_DIR, 'license-registry.json');
  fs.writeFileSync(outPath, JSON.stringify(signed, null, 2), 'utf8');
  console.log(`\nSignierte Fernverwaltungs-Datei erstellt:\n  -> ${outPath}`);
  console.log('Lade diese Datei einfach in dein öffentliches GitHub-Repo (HannesTeuter/FOKUS-Releases) in den Branch "main" hoch.');
}

function cmdKeygen() {
  ensureDirs();
  if (fs.existsSync(PRIV_PATH) && !process.argv.includes('--force')) {
    console.log('ACHTUNG: Es existiert bereits ein Private Key unter tools/keys/private.pem!');
    console.log('Wenn du wirklich ein NEUES Schlüsselpaar erzeugen willst (macht alle bisherigen Keys ungültig), nutze: --force');
    return;
  }

  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });

  fs.writeFileSync(PRIV_PATH, privateKey, { mode: 0o600 });
  fs.writeFileSync(PUB_PATH, publicKey, 'utf8');

  // Public Key direkt in license_core.js eintragen
  let coreSrc = fs.readFileSync(CORE_PATH, 'utf8');
  const pubTrim = publicKey.trim();
  const replaced = coreSrc.replace(
    /const PUBLIC_KEY_PEM = `[\s\S]*?`;/,
    'const PUBLIC_KEY_PEM = `' + pubTrim + '`;'
  );
  fs.writeFileSync(CORE_PATH, replaced, 'utf8');

  // Direkt erste ADMIN-Master-Lizenz ausstellen
  const adminId = 'lic_admin_' + Date.now().toString(36);
  const adminPayload = {
    v: 1,
    id: adminId,
    tier: 'ADMIN',
    licensee: 'THW FOKUS Administrator (Master)',
    deviceId: '*',
    maxTablets: 999,
    issuedAt: new Date().toISOString().slice(0, 10),
    expires: 'NEVER'
  };
  const adminKey = signLicensePayloadLocal(adminPayload, privateKey);

  const db = loadDb();
  db.issued.unshift({ ...adminPayload, key: adminKey });
  saveDb(db);

  const adminLicFile = path.join(OUT_DIR, 'ADMIN_MASTER.lic');
  fs.writeFileSync(adminLicFile, JSON.stringify({ key: adminKey, info: adminPayload }, null, 2), 'utf8');
  writeSignedRegistry(db, privateKey);

  console.log('\n==============================================================');
  console.log('  ERFOLGREICH INITIALISIERT (Ed25519)');
  console.log('==============================================================');
  console.log('1. Private Key (GEHEIM HALTEN, nie auf GitHub pushen!):');
  console.log('   ' + PRIV_PATH);
  console.log('2. Public Key wurde automatisch in license_core.js eingetragen.');
  console.log('3. Dein persönlicher ADMIN-Master-Lizenzschlüssel:');
  console.log('\n' + adminKey + '\n');
  console.log('   Auch gespeichert als Datei: ' + adminLicFile);
  console.log('==============================================================\n');
}

function ask(rl, q, def = '') {
  return new Promise(resolve => {
    rl.question(def ? `${q} [${def}]: ` : `${q}: `, ans => {
      const v = ans.trim();
      resolve(v || def);
    });
  });
}

async function cmdIssue() {
  const privPem = readPrivateKey();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log('\n--- Neue THW FOKUS Lizenz ausstellen ---');
    console.log('Verfügbare Lizenztypen:');
    console.log('  1) SINGLE_BASIC  (1 PC, 1 Tablet, Basis-Module)');
    console.log('  2) SINGLE_PRO    (1 PC, bis 4 Tablets, Alle Module + Übergabe-Paket)');
    console.log('  3) OV_UNLIMITED  (OV-weit ohne PC-Bindung, Unbegrenzt Tablets, Alle Module)');
    console.log('  4) ADMIN         (Master-Admin-Zugang)');

    const tierChoice = await ask(rl, 'Lizenztyp (1-4)', '2');
    const tierMap = { '1': 'SINGLE_BASIC', '2': 'SINGLE_PRO', '3': 'OV_UNLIMITED', '4': 'ADMIN' };
    const tier = tierMap[tierChoice] || (licCore.LICENSE_TIERS[tierChoice] ? tierChoice : 'SINGLE_PRO');
    const cfg = licCore.LICENSE_TIERS[tier];

    const licensee = await ask(rl, 'Lizenznehmer (z. B. THW OV Neustadt)', 'THW Ortsverband');
    let deviceId = '*';
    if (cfg.deviceBound) {
      deviceId = (await ask(rl, 'Geräte-ID des Ziel-PCs (z. B. FOKUS-XXXX-XXXX-XXXX)')).toUpperCase();
      if (!deviceId || deviceId === '*') {
        console.error('Abbruch: Einzelplatz-Lizenzen erfordern eine gültige Geräte-ID!');
        return;
      }
    }

    const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const expires = await ask(rl, 'Gültig bis (YYYY-MM-DD oder NEVER)', tier === 'ADMIN' ? 'NEVER' : nextYear);
    const maxTablets = parseInt(await ask(rl, 'Max. gleichzeitige Tablets', String(cfg.maxTablets)), 10) || cfg.maxTablets;

    const id = 'lic_' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '_' + crypto.randomBytes(3).toString('hex');
    const payload = {
      v: 1,
      id,
      tier,
      licensee,
      deviceId,
      maxTablets,
      issuedAt: new Date().toISOString().slice(0, 10),
      expires
    };

    const key = signLicensePayloadLocal(payload, privPem);
    const db = loadDb();
    db.issued.unshift({ ...payload, key });
    saveDb(db);

    const safeName = licensee.replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, '_');
    const licFilePath = path.join(OUT_DIR, `${id}_${tier}_${safeName}.lic`);
    fs.writeFileSync(licFilePath, JSON.stringify({ key, info: payload }, null, 2), 'utf8');

    console.log('\n==============================================================');
    console.log(`Lizenz erstellt: ${id} (${tier})`);
    console.log(`Lizenznehmer:    ${licensee}`);
    console.log(`Geräte-ID:       ${deviceId}`);
    console.log(`Gültig bis:      ${expires} (+ 14 Tage Einsatz-Kulanzzeit)`);
    console.log('\nLizenzschlüssel zum Kopieren:\n');
    console.log(key);
    console.log('\nGespeichert als Datei: ' + licFilePath);
    console.log('==============================================================\n');
  } finally {
    rl.close();
  }
}

function cmdRevoke(licId, reason) {
  if (!licId) return console.error('Verwendung: node tools/license-manager.js revoke <lic_id> "<Grund>"');
  const privPem = readPrivateKey();
  const db = loadDb();
  db.revoked[licId] = { reason: reason || 'Lizenz gesperrt', at: new Date().toISOString() };
  saveDb(db);
  writeSignedRegistry(db, privPem);
}

function cmdUnrevoke(licId) {
  if (!licId) return console.error('Verwendung: node tools/license-manager.js unrevoke <lic_id>');
  const privPem = readPrivateKey();
  const db = loadDb();
  delete db.revoked[licId];
  saveDb(db);
  writeSignedRegistry(db, privPem);
}

function cmdExtend(licId, newExpires) {
  if (!licId || !newExpires) return console.error('Verwendung: node tools/license-manager.js extend <lic_id> <YYYY-MM-DD|NEVER>');
  const privPem = readPrivateKey();
  const db = loadDb();
  db.overrides[licId] = { ...(db.overrides[licId] || {}), expires: newExpires };
  saveDb(db);
  writeSignedRegistry(db, privPem);
}

function cmdList() {
  const db = loadDb();
  console.log(`\nAusgestellte Lizenzen (${db.issued.length}):`);
  db.issued.forEach(l => {
    const rev = db.revoked[l.id] ? ` [GESPERRT: ${db.revoked[l.id].reason}]` : '';
    const ov = db.overrides[l.id] ? ` [Override: ${JSON.stringify(db.overrides[l.id])}]` : '';
    console.log(`  - ${l.id} | ${l.tier.padEnd(12)} | ${l.licensee} | Dev: ${l.deviceId} | bis: ${l.expires}${rev}${ov}`);
  });
}

function cmdSyncPubkey() {
  if (!fs.existsSync(PUB_PATH)) {
    console.error('FEHLER: Keine tools/keys/public.pem gefunden! Bitte zuerst "keygen" ausführen.');
    process.exit(1);
  }
  const pubPem = fs.readFileSync(PUB_PATH, 'utf8').trim();
  const coreSrc = fs.readFileSync(CORE_PATH, 'utf8');
  const replaced = coreSrc.replace(
    /const PUBLIC_KEY_PEM = `[\s\S]*?`;/,
    'const PUBLIC_KEY_PEM = `' + pubPem + '`;'
  );
  fs.writeFileSync(CORE_PATH, replaced, 'utf8');
  console.log('OK: Public Key aus tools/keys/public.pem wurde erfolgreich in license_core.js eingetragen!');
}

const cmd = (process.argv[2] || '').toLowerCase();
if (cmd === 'keygen') cmdKeygen();
else if (cmd === 'sync-pubkey') cmdSyncPubkey();
else if (cmd === 'issue') cmdIssue();
else if (cmd === 'revoke') cmdRevoke(process.argv[3], process.argv.slice(4).join(' '));
else if (cmd === 'unrevoke') cmdUnrevoke(process.argv[3]);
else if (cmd === 'extend') cmdExtend(process.argv[3], process.argv[4]);
else if (cmd === 'list') cmdList();
else {
  console.log('THW FOKUS Lizenz-Manager');
  console.log('  node tools/license-manager.js keygen');
  console.log('  node tools/license-manager.js issue');
  console.log('  node tools/license-manager.js revoke <lic_id> "<Grund>"');
  console.log('  node tools/license-manager.js unrevoke <lic_id>');
  console.log('  node tools/license-manager.js extend <lic_id> <YYYY-MM-DD|NEVER>');
  console.log('  node tools/license-manager.js list');
}
