/**
 * license_core.js – Ed25519 Lizenzprüfung, Hardware-ID & GitHub-Fernverwaltung (Kunden-EXE)
 * Enthält ausschließlich Prüf- & Aktivierungslogik (keinen Private Key, keinen Generator).
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');
const https = require('https');
const { execFileSync } = require('child_process');

// WICHTIG: Wird durch `node tools/license-manager.js keygen` oder `sync-pubkey` automatisch befüllt!
const PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAFV5mhR46ofJGmLnRUTyOcO6rAYQ7saYwS6saVis9u1k=
-----END PUBLIC KEY-----`;

// Kostenlose Fernverwaltung (primär ungecachte GitHub Contents API, Fallback auf raw.githubusercontent.com)
const REMOTE_REPO_OWNER = 'HannesTeuter';
const REMOTE_REPO_NAME  = 'FOKUS-Releases';
const REMOTE_REPO_BRANCH = 'main';
const REMOTE_REGISTRY_PATH = 'license-registry.json';

const REMOTE_REGISTRY_API_URL = `https://api.github.com/repos/${REMOTE_REPO_OWNER}/${REMOTE_REPO_NAME}/contents/${REMOTE_REGISTRY_PATH}?ref=${REMOTE_REPO_BRANCH}`;
const REMOTE_REGISTRY_RAW_URL = `https://raw.githubusercontent.com/${REMOTE_REPO_OWNER}/${REMOTE_REPO_NAME}/${REMOTE_REPO_BRANCH}/${REMOTE_REGISTRY_PATH}`;

// Öffentliche Bestell-/Registrierungsseite (GitHub Pages)
const LICENSE_SHOP_URL = `https://${REMOTE_REPO_OWNER.toLowerCase()}.github.io/${REMOTE_REPO_NAME}/buy.html`;

const GRACE_PERIOD_DAYS = 14;
const HWID_SALT = 'THW-FOKUS-HWID-V1';

let lastRemoteSyncInfo = {
  attempted: false,
  at: null,
  success: false,
  source: null,
  statusCode: null,
  reason: 'Noch kein Online-Abgleich durchgeführt.',
  registryUpdatedAt: null
};

const LICENSE_TIERS = {
  SINGLE_BASIC: {
    id: 'SINGLE_BASIC',
    label: 'Einzelplatz Basis (1 PC)',
    deviceBound: true,
    maxTablets: 1,
    handoverBundle: false,
    isAdmin: false,
    modules: ['dashboard', 'einsatz', 'umzug', 'kontakt', 'vordrucke', 'betriebsstoff', 'sandsack', 'licht', 'ericards', 'koordinaten', 'schicht', 'marsch', 'opta', 'pumpen', 'strom', 'greifzug', 'abstuertz', 'gefahrenzonen', 'pegel', 'qrcode']
  },
  SINGLE_PRO: {
    id: 'SINGLE_PRO',
    label: 'Einzelplatz Pro (1 PC)',
    deviceBound: true,
    maxTablets: 4,
    handoverBundle: true,
    isAdmin: false,
    modules: ['*']
  },
  OV_UNLIMITED: {
    id: 'OV_UNLIMITED',
    label: 'Ortsverband / FüSt (OV-weit)',
    deviceBound: false,
    maxTablets: 999,
    handoverBundle: true,
    isAdmin: false,
    modules: ['*']
  },
  ADMIN: {
    id: 'ADMIN',
    label: 'Administrator / Entwickler (Master)',
    deviceBound: false,
    maxTablets: 999,
    handoverBundle: true,
    isAdmin: true,
    modules: ['*']
  }
};

function getEffectivePublicKeyInfo() {
  if (PUBLIC_KEY_PEM && PUBLIC_KEY_PEM.includes('BEGIN PUBLIC KEY')) {
    return { pem: PUBLIC_KEY_PEM.trim(), embedded: true, source: 'embedded' };
  }
  // Lokaler Entwicklungs-Fallback: liest tools/keys/public.pem falls vorhanden
  try {
    const devPubPath = path.join(__dirname, 'tools', 'keys', 'public.pem');
    if (fs.existsSync(devPubPath)) {
      const pem = fs.readFileSync(devPubPath, 'utf8').trim();
      if (pem.includes('BEGIN PUBLIC KEY')) {
        return { pem, embedded: false, source: 'tools/keys/public.pem' };
      }
    }
  } catch (e) {}
  return { pem: '', embedded: false, source: 'missing' };
}

function isPublicKeyConfigured() {
  return Boolean(getEffectivePublicKeyInfo().pem);
}

function getWindowsMachineGuid() {
  if (process.platform !== 'win32') return '';
  try {
    const out = execFileSync(
      'reg',
      ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'],
      { encoding: 'utf8', timeout: 2500, windowsHide: true }
    );
    const match = out.match(/MachineGuid\s+REG_SZ\s+([^\r\n]+)/i);
    if (match && match[1]) return match[1].trim();
  } catch (e) {}
  return '';
}

let cachedDeviceId = null;

function getDeviceId() {
  if (cachedDeviceId) return cachedDeviceId;
  const guid = getWindowsMachineGuid();
  const cpuModel = (os.cpus() && os.cpus()[0] && os.cpus()[0].model) ? os.cpus()[0].model : '';
  const rawSeed = guid
    ? `${HWID_SALT}|WIN|${guid}`
    : `${HWID_SALT}|FALLBACK|${os.platform()}|${os.arch()}|${os.hostname()}|${cpuModel}`;
  const hash = crypto.createHash('sha256').update(rawSeed).digest('hex').toUpperCase();
  cachedDeviceId = `FOKUS-${hash.slice(0, 4)}-${hash.slice(4, 8)}-${hash.slice(8, 12)}`;
  return cachedDeviceId;
}

function b64UrlEncode(bufOrStr) {
  const buf = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlDecode(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  return Buffer.from(b64, 'base64');
}

function canonicalStringify(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(canonicalStringify).join(',') + ']';
  const keys = Object.keys(obj).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalStringify(obj[k])).join(',') + '}';
}

function parseLicenseKeyString(rawInput) {
  const cleaned = String(rawInput || '').trim();
  if (!cleaned) return { ok: false, error: 'Kein Lizenzschlüssel eingegeben.' };

  let keyStr = cleaned;
  if (cleaned.startsWith('{')) {
    try {
      const parsedObj = JSON.parse(cleaned);
      if (parsedObj.key && typeof parsedObj.key === 'string') {
        keyStr = parsedObj.key.trim();
      } else if (parsedObj.payload && parsedObj.signature) {
        return {
          ok: true,
          payloadStr: canonicalStringify(parsedObj.payload),
          payload: parsedObj.payload,
          signatureBuf: b64UrlDecode(parsedObj.signature),
          normalizedKey: `FOKUS-${b64UrlEncode(canonicalStringify(parsedObj.payload))}.${parsedObj.signature}`
        };
      }
    } catch (e) {
      return { ok: false, error: 'Lizenzdatei enthält ungültiges JSON.' };
    }
  }

  const normalized = keyStr.replace(/\s+/g, '');
  if (!normalized.startsWith('FOKUS-')) {
    return { ok: false, error: 'Ungültiges Format. Lizenzschlüssel müssen mit "FOKUS-" beginnen.' };
  }
  const body = normalized.slice('FOKUS-'.length);
  const parts = body.split('.');
  if (parts.length !== 2) {
    return { ok: false, error: 'Lizenzschlüssel ist unvollständig (Signatur fehlt).' };
  }

  try {
    const payloadStr = b64UrlDecode(parts[0]).toString('utf8');
    const payload = JSON.parse(payloadStr);
    const signatureBuf = b64UrlDecode(parts[1]);
    return { ok: true, payloadStr, payload, signatureBuf, normalizedKey: normalized };
  } catch (e) {
    return { ok: false, error: 'Lizenzschlüssel konnte nicht dekodiert werden.' };
  }
}

function verifySignatureRaw(dataStr, signatureBuf, pubKeyPem = null) {
  const pem = pubKeyPem || getEffectivePublicKeyInfo().pem;
  if (!pem || !pem.includes('BEGIN PUBLIC KEY')) return false;
  try {
    return crypto.verify(null, Buffer.from(dataStr, 'utf8'), pem, signatureBuf);
  } catch (e) {
    return false;
  }
}

function verifyRegistryObject(regObj, pubKeyPem = null) {
  if (!regObj || typeof regObj !== 'object' || !regObj.signature) return false;
  const clean = {
    v: regObj.v || 1,
    updatedAt: regObj.updatedAt || '',
    revoked: regObj.revoked || {},
    overrides: regObj.overrides || {}
  };
  return verifySignatureRaw(canonicalStringify(clean), b64UrlDecode(regObj.signature), pubKeyPem);
}

function getStoragePaths(userDataDir) {
  return {
    licenseFile: path.join(userDataDir, 'license.json'),
    registryCacheFile: path.join(userDataDir, 'license-registry-cache.json')
  };
}

function readCachedRegistry(userDataDir) {
  const { registryCacheFile } = getStoragePaths(userDataDir);
  if (!fs.existsSync(registryCacheFile)) return null;
  try {
    const obj = JSON.parse(fs.readFileSync(registryCacheFile, 'utf8'));
    if (verifyRegistryObject(obj)) return obj;
  } catch (e) {}
  return null;
}

function httpsGetText(url, extraHeaders = {}, maxRedirects = 3) {
  return new Promise((resolve) => {
    const req = https.get(url, {
      timeout: 7000,
      headers: {
        'User-Agent': 'THW-FOKUS-LicenseCheck/2.0',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        ...extraHeaders
      }
    }, (resp) => {
      if ([301, 302, 307, 308].includes(resp.statusCode) && resp.headers.location && maxRedirects > 0) {
        resp.resume();
        httpsGetText(resp.headers.location, extraHeaders, maxRedirects - 1).then(resolve);
        return;
      }
      const chunks = [];
      resp.on('data', c => chunks.push(c));
      resp.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        if (resp.statusCode !== 200) {
          resolve({ ok: false, statusCode: resp.statusCode, reason: `HTTP ${resp.statusCode}` });
          return;
        }
        resolve({ ok: true, statusCode: 200, body });
      });
    });
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, statusCode: 0, reason: 'Zeitüberschreitung (Timeout)' }); });
    req.on('error', (err) => resolve({ ok: false, statusCode: 0, reason: err.message }));
  });
}

function parseFetchedRegistryBody(body) {
  const parsed = JSON.parse(body);
  // Falls GitHub Contents API JSON-Wrapper mit Base64-Feld `content` liefert:
  if (parsed && typeof parsed.content === 'string' && parsed.encoding === 'base64') {
    const rawStr = Buffer.from(parsed.content.replace(/\s+/g, ''), 'base64').toString('utf8');
    return JSON.parse(rawStr);
  }
  return parsed;
}

async function fetchAndCacheRemoteRegistry(userDataDir) {
  const nowIso = new Date().toISOString();
  if (!isPublicKeyConfigured()) {
    lastRemoteSyncInfo = {
      attempted: true,
      at: nowIso,
      success: false,
      source: 'none',
      statusCode: 0,
      reason: 'Public Key nicht konfiguriert (bitte keygen oder sync-pubkey ausführen).',
      registryUpdatedAt: null
    };
    return lastRemoteSyncInfo;
  }

  // 1. Primär: Ungecachte GitHub Contents API (sofort aktuell nach 1-Klick-Push!)
  let usedSource = 'GitHub API (ungecacht)';
  let httpRes = await httpsGetText(
    `${REMOTE_REGISTRY_API_URL}&t=${Date.now()}`,
    { 'Accept': 'application/vnd.github.raw+json' }
  );

  // 2. Fallback: raw.githubusercontent.com (falls API-Rate-Limit 403/429 greift)
  if (!httpRes.ok) {
    const apiErr = httpRes.reason || `HTTP ${httpRes.statusCode}`;
    usedSource = 'GitHub Raw (Fallback)';
    const rawRes = await httpsGetText(`${REMOTE_REGISTRY_RAW_URL}?t=${Date.now()}`);
    if (rawRes.ok) {
      httpRes = rawRes;
    } else {
      lastRemoteSyncInfo = {
        attempted: true,
        at: nowIso,
        success: false,
        source: usedSource,
        statusCode: rawRes.statusCode || httpRes.statusCode || 0,
        reason: `Abruf fehlgeschlagen (API: ${apiErr} | Raw: ${rawRes.reason || rawRes.statusCode}).`,
        registryUpdatedAt: null
      };
      return lastRemoteSyncInfo;
    }
  }

  try {
    const obj = parseFetchedRegistryBody(httpRes.body);
    if (!verifyRegistryObject(obj)) {
      lastRemoteSyncInfo = {
        attempted: true,
        at: nowIso,
        success: false,
        source: usedSource,
        statusCode: 200,
        reason: 'Registry-Signatur ungültig! Der Public Key in license_core.js passt nicht zur private.pem im Admin-Portal.',
        registryUpdatedAt: obj && obj.updatedAt ? obj.updatedAt : null
      };
      return lastRemoteSyncInfo;
    }

    const { registryCacheFile } = getStoragePaths(userDataDir);
    fs.mkdirSync(path.dirname(registryCacheFile), { recursive: true });
    fs.writeFileSync(registryCacheFile, JSON.stringify(obj, null, 2), 'utf8');

    lastRemoteSyncInfo = {
      attempted: true,
      at: nowIso,
      success: true,
      source: usedSource,
      statusCode: 200,
      reason: 'OK',
      registryUpdatedAt: obj.updatedAt || null
    };
    return { ...lastRemoteSyncInfo, registry: obj };
  } catch (e) {
    lastRemoteSyncInfo = {
      attempted: true,
      at: nowIso,
      success: false,
      source: usedSource,
      statusCode: 200,
      reason: 'Ungültiges JSON in license-registry.json: ' + e.message,
      registryUpdatedAt: null
    };
    return lastRemoteSyncInfo;
  }
}

function evaluateLicenseKey(rawKey, userDataDir, simulatedTier = null) {
  const currentDeviceId = getDeviceId();
  const pubInfo = getEffectivePublicKeyInfo();
  const registry = userDataDir ? readCachedRegistry(userDataDir) : null;

  const baseInfo = {
    valid: false,
    status: 'missing',
    reason: '',
    deviceId: currentDeviceId,
    shopUrl: `${LICENSE_SHOP_URL}?device=${encodeURIComponent(currentDeviceId)}`,
    publicKeyReady: Boolean(pubInfo.pem),
    publicKeyEmbedded: pubInfo.embedded,
    publicKeySource: pubInfo.source,
    graceDaysLeft: 0,
    isAdmin: false,
    simulatedTier: null,
    license: null,
    effectiveTier: null,
    tierConfig: null,
    registryUpdatedAt: registry ? registry.updatedAt : null,
    registryCounts: registry ? {
      revoked: Object.keys(registry.revoked || {}).length,
      overrides: Object.keys(registry.overrides || {}).length
    } : { revoked: 0, overrides: 0 },
    remoteSync: { ...lastRemoteSyncInfo }
  };

  if (!pubInfo.pem) {
    return {
      ...baseInfo,
      status: 'unconfigured',
      reason: 'Lizenz-Public-Key noch nicht hinterlegt. Bitte "node tools/license-manager.js sync-pubkey" oder "keygen" ausführen.'
    };
  }

  if (!rawKey) {
    return {
      ...baseInfo,
      status: 'missing',
      reason: 'THW FOKUS ist auf diesem Gerät noch nicht aktiviert.'
    };
  }

  const parsed = parseLicenseKeyString(rawKey);
  if (!parsed.ok) {
    return { ...baseInfo, status: 'invalid', reason: parsed.error };
  }

  const sigOk = verifySignatureRaw(parsed.payloadStr, parsed.signatureBuf);
  if (!sigOk) {
    return {
      ...baseInfo,
      status: 'invalid',
      reason: 'Ungültige Lizenz-Signatur. Der Schlüssel wurde verändert oder passt nicht zum Public Key.'
    };
  }

  const lic = { ...parsed.payload };
  const baseTierId = LICENSE_TIERS[lic.tier] ? lic.tier : 'SINGLE_BASIC';
  const isRealAdmin = baseTierId === 'ADMIN';

  if (registry && !isRealAdmin && lic.id) {
    const revEntry = registry.revoked && registry.revoked[lic.id];
    if (revEntry) {
      return {
        ...baseInfo,
        status: 'revoked',
        license: lic,
        reason: `Diese Lizenz (${lic.id}) wurde aus der Ferne gesperrt: ${revEntry.reason || 'Widerrufen durch Administrator'}`
      };
    }
    const ov = registry.overrides && registry.overrides[lic.id];
    if (ov && typeof ov === 'object') {
      if (ov.expires) lic.expires = ov.expires;
      if (ov.tier && LICENSE_TIERS[ov.tier] && ov.tier !== 'ADMIN') lic.tier = ov.tier;
      if (typeof ov.maxTablets === 'number') lic.maxTablets = ov.maxTablets;
      if (ov.licensee) lic.licensee = ov.licensee;
    }
  }

  const tierCfgBase = LICENSE_TIERS[lic.tier] || LICENSE_TIERS.SINGLE_BASIC;

  if (!isRealAdmin && lic.deviceId && lic.deviceId !== '*') {
    if (String(lic.deviceId).toUpperCase() !== currentDeviceId.toUpperCase()) {
      return {
        ...baseInfo,
        status: 'wrong_device',
        license: lic,
        reason: `Diese Einzelplatz-Lizenz ist an ein anderes Gerät (${lic.deviceId}) gebunden. Deine Geräte-ID lautet: ${currentDeviceId}.`
      };
    }
  } else if (!isRealAdmin && tierCfgBase.deviceBound && (!lic.deviceId || lic.deviceId === '*')) {
    return {
      ...baseInfo,
      status: 'invalid',
      license: lic,
      reason: 'Einzelplatz-Lizenz enthält keine gültige Geräte-ID.'
    };
  }

  let status = 'valid';
  let graceDaysLeft = 0;
  let reason = 'Lizenz aktiv';

  if (!isRealAdmin && lic.expires && String(lic.expires).toUpperCase() !== 'NEVER') {
    const expDate = new Date(String(lic.expires) + 'T23:59:59');
    if (!isNaN(expDate.getTime())) {
      const diffMs = Date.now() - expDate.getTime();
      if (diffMs > 0) {
        const daysPast = diffMs / (1000 * 60 * 60 * 24);
        if (daysPast <= GRACE_PERIOD_DAYS) {
          status = 'grace';
          graceDaysLeft = Math.max(1, Math.ceil(GRACE_PERIOD_DAYS - daysPast));
          reason = `Lizenz am ${lic.expires} abgelaufen – Einsatz-Kulanzzeit aktiv (noch ${graceDaysLeft} Tage).`;
        } else {
          return {
            ...baseInfo,
            status: 'expired',
            license: lic,
            reason: `Diese Lizenz ist am ${lic.expires} abgelaufen (inkl. 14 Tage Einsatz-Kulanzzeit). Bitte Lizenz verlängern oder neuen Schlüssel eingeben.`
          };
        }
      }
    }
  }

  const effectiveTierId = (isRealAdmin && simulatedTier && LICENSE_TIERS[simulatedTier])
    ? simulatedTier
    : lic.tier;
  const effectiveCfg = {
    ...(LICENSE_TIERS[effectiveTierId] || LICENSE_TIERS.SINGLE_BASIC)
  };
  if (typeof lic.maxTablets === 'number' && !simulatedTier) {
    effectiveCfg.maxTablets = lic.maxTablets;
  }

  return {
    ...baseInfo,
    valid: true,
    status,
    reason,
    graceDaysLeft,
    isAdmin: isRealAdmin,
    simulatedTier: (isRealAdmin && simulatedTier && simulatedTier !== 'ADMIN') ? simulatedTier : null,
    license: lic,
    effectiveTier: effectiveTierId,
    tierConfig: effectiveCfg
  };
}

function loadSavedLicenseStatus(userDataDir, simulatedTier = null) {
  const { licenseFile } = getStoragePaths(userDataDir);
  let rawKey = '';
  if (fs.existsSync(licenseFile)) {
    try {
      const saved = JSON.parse(fs.readFileSync(licenseFile, 'utf8'));
      rawKey = saved.key || '';
    } catch (e) {}
  }
  return evaluateLicenseKey(rawKey, userDataDir, simulatedTier);
}

function saveLicenseKey(userDataDir, rawKey) {
  const check = evaluateLicenseKey(rawKey, userDataDir, null);
  if (!check.valid) return check;

  const parsed = parseLicenseKeyString(rawKey);
  const { licenseFile } = getStoragePaths(userDataDir);
  fs.mkdirSync(path.dirname(licenseFile), { recursive: true });
  fs.writeFileSync(licenseFile, JSON.stringify({
    key: parsed.normalizedKey,
    activatedAt: new Date().toISOString(),
    deviceId: getDeviceId()
  }, null, 2), 'utf8');
  return check;
}

function removeSavedLicense(userDataDir) {
  const { licenseFile } = getStoragePaths(userDataDir);
  if (fs.existsSync(licenseFile)) {
    fs.unlinkSync(licenseFile);
  }
  return true;
}

module.exports = {
  PUBLIC_KEY_PEM,
  REMOTE_REGISTRY_API_URL,
  REMOTE_REGISTRY_RAW_URL,
  LICENSE_SHOP_URL,
  GRACE_PERIOD_DAYS,
  LICENSE_TIERS,
  isPublicKeyConfigured,
  getEffectivePublicKeyInfo,
  getDeviceId,
  b64UrlEncode,
  b64UrlDecode,
  canonicalStringify,
  parseLicenseKeyString,
  verifyRegistryObject,
  readCachedRegistry,
  fetchAndCacheRemoteRegistry,
  evaluateLicenseKey,
  loadSavedLicenseStatus,
  saveLicenseKey,
  removeSavedLicense
};
