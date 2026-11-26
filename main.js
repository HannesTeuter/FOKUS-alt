const { app, BrowserWindow, Menu, shell, ipcMain, protocol, dialog } = require('electron');
const licenseCore = require('./license_core');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const { autoUpdater } = require('electron-updater');

// Eigenes Protokoll für lokale & gecachte Kartenkacheln auf dem Host (funktioniert auch wenn Hotspot AUS ist!)
protocol.registerSchemesAsPrivileged([
  { scheme: 'fokus-tile', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
]);

let mainWindow = null;
let splashWin = null;
let splashTimeout = null;
let adminSimulatedTier = null;

function getCurrentLicenseStatus() {
  return licenseCore.loadSavedLicenseStatus(app.getPath('userData'), adminSimulatedTier);
}

const EMPTY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

// --- OFFLINE HOTSPOT SYNC SERVER STATE ---
let syncHttpServer = null;
let syncShutdownTimer = null;
let syncState = {
  running: false,
  stopped: false,
  port: 8080,
  pin: '',
  missionId: '',
  missionTitle: '',
  archived: false,
  closedReason: '',
  revision: 1,
  payload: {},
  chat: [],
  clients: {},
  blockedIps: {}
};

function getClientIp(req) {
  const raw = req.socket?.remoteAddress || req.connection?.remoteAddress || 'unknown';
  return String(raw).replace(/^::ffff:/, '');
}

// Standard-Rechte für neu beigetretene Tablets (bis Host Rolle/Checkboxen anpasst)
function getDefaultClientPermissions(role = 'viewer') {
  if (role === 'editor') {
    return {
      viewEtb: true, editEtb: true,
      viewMap: true, editMap: true,
      viewUnits: true, editUnits: true,
      viewKontakte: true, editKontakte: true,
      viewAgt: true, editAgt: true,
      useChat: true
    };
  }
  return {
    viewEtb: true, editEtb: false,
    viewMap: true, editMap: false,
    viewUnits: true, editUnits: false,
    viewKontakte: true, editKontakte: false,
    viewAgt: true, editAgt: false,
    useChat: true
  };
}

// Sortiert lokale Netzwerkadapter so, dass Windows-Hotspot (192.168.137.1) & WLAN ganz oben stehen
function getLocalNetworkUrls(port) {
  const interfaces = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        const lower = name.toLowerCase();
        let score = 50;
        if (iface.address === '192.168.137.1') score = 100;
        else if (iface.address.startsWith('192.168.137.')) score = 95;
        else if (lower.includes('wi-fi') || lower.includes('wlan') || lower.includes('local area connection*')) score = 85;
        else if (iface.address.startsWith('192.168.')) score = 70;
        if (lower.includes('vethernet') || lower.includes('wsl') || lower.includes('virtual') || lower.includes('vmware') || lower.includes('docker') || lower.includes('tailscale') || lower.includes('zerotier')) {
          score -= 60;
        }
        urls.push({
          adapter: name,
          ip: iface.address,
          url: `http://${iface.address}:${port}`,
          score
        });
      }
    }
  }
  urls.sort((a, b) => b.score - a.score);
  return urls.map(({ adapter, ip, url }) => ({ adapter, ip, url }));
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.mp4':  'video/mp4',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

// Prüft, ob eine ID für einen bestimmten Storage-Key gelöscht wurde (namespaced: "key::id")
function isItemDeleted(storageKey, itemId, deletedSet) {
  const idStr = String(itemId);
  if (deletedSet.has(`${storageKey}::${idStr}`)) return true;
  if (!/^\d+$/.test(idStr) && deletedSet.has(idStr)) return true;
  return false;
}

function mergeJsonArraysById(storageKey, hostJsonStr, incomingJsonStr, isEtb = false, deletedIdsSet = new Set()) {
  try {
    const hostArr = JSON.parse(hostJsonStr || '[]');
    const incArr = JSON.parse(incomingJsonStr || '[]');
    if (!Array.isArray(hostArr) || !Array.isArray(incArr)) return incomingJsonStr;

    const map = new Map();
    hostArr.forEach(item => {
      if (item && item.id !== undefined && !isItemDeleted(storageKey, item.id, deletedIdsSet)) {
        map.set(String(item.id), item);
      }
    });

    incArr.forEach(item => {
      if (!item || item.id === undefined) return;
      const key = String(item.id);
      if (isItemDeleted(storageKey, key, deletedIdsSet)) return;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, item);
      } else if (isEtb) {
        if (item.storniert && !existing.storniert) {
          map.set(key, {
            ...existing,
            storniert: true,
            stornoGrund: item.stornoGrund,
            stornoZeit: item.stornoZeit,
            _syncTs: Math.max(item._syncTs || 0, existing._syncTs || 0)
          });
        } else if (existing.storniert && !item.storniert) {
          map.set(key, existing);
        } else if ((item._syncTs || 0) > (existing._syncTs || 0)) {
          map.set(key, item);
        }
      } else {
        const tHost = existing._syncTs || new Date(existing.updated || existing.updatedAt || 0).getTime() || 0;
        const tInc  = item._syncTs || new Date(item.updated || item.updatedAt || 0).getTime() || 0;
        if (tInc > tHost) {
          map.set(key, item);
        }
      }
    });

    const merged = Array.from(map.values()).filter(item => !isItemDeleted(storageKey, item.id, deletedIdsSet));
    if (isEtb) {
      merged.sort((a, b) => {
        const ta = a.timestamp || parseInt(String(a.id).split('_')[1], 10) || 0;
        const tb = b.timestamp || parseInt(String(b.id).split('_')[1], 10) || 0;
        if (ta !== tb) return ta - tb;
        return String(a.id).localeCompare(String(b.id));
      });
      merged.forEach((entry, idx) => { entry.nr = idx + 1; });
    }
    return JSON.stringify(merged);
  } catch (e) {
    return incomingJsonStr;
  }
}

const ARRAY_MERGE_KEYS = [
  'thw_etb_master_v1',
  'thw_schadensstellen',
  'thw_units_v1',
  'thw_cp_clean_v19',
  'thw_helfer_clean_v19',
  'thw_fzg_clean_v19',
  'thw_logistik_clean_v19',
  'thw_br_units_v1',
  'thw_br_slots_v1',
  'thw_br_infra_v1',
  'thw_agt_trupps_v1',
  'thw_agt_history_v1',
  'thw_agt_pool_v1',
  'thw_kontakte_stamm_v1',
  'thw_kontakte_einsatz_v1',
  'thw_funkplan_rows_v1',
  'thw_material_items_v1',
  'thw_wetter_logs_v1',
  'thw_objektplaene_v1',
  'thw_stab_tasks_v1',
  'thw_betriebsstoff_tracker_v1',
  'thw_betriebsstoff_log_v1',
  'thw_coord_history_v1',
  'thw_schicht_plans_v1',
  'thw_marsch_plans_v1',
  'thw_gefahrenzonen_v1',
  'thw_pegel_logs_v1',
  'thw_qr_items_v1'
];

// Serverseitige Prüfung, welche Keys ein Tablet je nach Checkbox-Rechten schreiben darf
function filterPayloadByClientPermissions(incomingObj, perms = {}) {
  const allowed = {};
  const canEtb = perms.editEtb !== false;
  const canMap = perms.editMap !== false;
  const canUnits = perms.editUnits !== false;
  const canKontakte = perms.editKontakte !== false;
  const canAgt = perms.editAgt !== false;

  const keyGroups = {
    etb: ['thw_etb_master_v1', 'thw_etb_meta_v1'],
    map: ['thw_schadensstellen', 'thw_cp_clean_v19', 'thw_custom_route', 'thw_br_slots_v1', 'thw_br_infra_v1', 'thw_br_meta_v1', 'thw_coord_history_v1', 'thw_gefahrenzonen_v1'],
    units: ['thw_units_v1', 'thw_helfer_clean_v19', 'thw_fzg_clean_v19', 'thw_logistik_clean_v19', 'thw_br_units_v1', 'thw_cfg_times', 'thw_betriebsstoff_tracker_v1', 'thw_betriebsstoff_log_v1', 'thw_betriebsstoff_calc_v1', 'thw_schicht_plans_v1', 'thw_marsch_plans_v1', 'thw_pumpe_calc_v1', 'thw_strom_state_v1', 'thw_greifzug_calc_v1', 'thw_abstuertz_calc_v1'],
    kontakte: ['thw_kontakte_einsatz_v1', 'thw_funkplan_rows_v1', 'thw_funkplan_meta_v1', 'thw_material_items_v1', 'thw_wetter_logs_v1', 'thw_objektplaene_v1', 'thw_stab_tasks_v1', 'thw_pegel_logs_v1', 'thw_pegel_meta_v1', 'thw_qr_items_v1'],
    agt: ['thw_agt_trupps_v1', 'thw_agt_history_v1', 'thw_agt_pool_v1', 'thw_agt_material_v1', 'thw_agt_meta_v1']
  };

  Object.keys(incomingObj || {}).forEach(k => {
    if (k === 'thw_missions_index_v1' || k === 'thw_active_mission_id_v1' || k === 'thw_einsatz_meta') return;
    if (k === 'thw_deleted_ids_v1') {
      allowed[k] = incomingObj[k];
      return;
    }
    if (keyGroups.etb.includes(k) && canEtb) allowed[k] = incomingObj[k];
    else if (keyGroups.map.includes(k) && canMap) allowed[k] = incomingObj[k];
    else if (keyGroups.units.includes(k) && canUnits) allowed[k] = incomingObj[k];
    else if (keyGroups.kontakte.includes(k) && canKontakte) allowed[k] = incomingObj[k];
    else if (keyGroups.agt.includes(k) && canAgt) allowed[k] = incomingObj[k];
  });

  return allowed;
}

function applyMergedPayload(targetObj, incomingObj) {
  if (!incomingObj || typeof incomingObj !== 'object') return false;
  let changed = false;

  let hostDel = [];
  let incDel = [];
  try { hostDel = JSON.parse(targetObj.thw_deleted_ids_v1 || '[]'); } catch (e) {}
  try { incDel = JSON.parse(incomingObj.thw_deleted_ids_v1 || '[]'); } catch (e) {}
  const mergedDeleted = Array.from(new Set([...(Array.isArray(hostDel) ? hostDel : []), ...(Array.isArray(incDel) ? incDel : [])].map(String)));
  const mergedDelJson = JSON.stringify(mergedDeleted);
  if (targetObj.thw_deleted_ids_v1 !== mergedDelJson) {
    targetObj.thw_deleted_ids_v1 = mergedDelJson;
    changed = true;
  }
  const deletedSet = new Set(mergedDeleted);

  Object.keys(incomingObj).forEach(k => {
    if (k === 'thw_deleted_ids_v1') return;
    if (ARRAY_MERGE_KEYS.includes(k)) {
      const nextVal = mergeJsonArraysById(k, targetObj[k] || '[]', incomingObj[k], k === 'thw_etb_master_v1', deletedSet);
      if (targetObj[k] !== nextVal) {
        targetObj[k] = nextVal;
        changed = true;
      }
    } else if (targetObj[k] !== incomingObj[k]) {
      targetObj[k] = incomingObj[k];
      changed = true;
    }
  });

  if (mergedDeleted.length > 0) {
    ARRAY_MERGE_KEYS.forEach(k => {
      if (!targetObj[k]) return;
      try {
        const arr = JSON.parse(targetObj[k]);
        if (Array.isArray(arr)) {
          const filtered = arr.filter(item => !item || item.id === undefined || !isItemDeleted(k, item.id, deletedSet));
          if (filtered.length !== arr.length) {
            targetObj[k] = JSON.stringify(filtered);
            changed = true;
          }
        }
      } catch (e) {}
    });
  }

  return changed;
}

function fetchOrReadTileBuffer(tilesBaseDir, layerType, z, x, y) {
  return new Promise((resolve) => {
    const safeLayer = layerType === 'sat' ? 'sat' : 'osm';
    const sz = String(parseInt(z, 10));
    const sx = String(parseInt(x, 10));
    const sy = String(parseInt(String(y).replace('.png', ''), 10));
    if (sz === 'NaN' || sx === 'NaN' || sy === 'NaN') {
      resolve(EMPTY_PNG);
      return;
    }

    const localTilePath = path.join(tilesBaseDir, safeLayer, sz, sx, `${sy}.png`);
    if (fs.existsSync(localTilePath)) {
      try {
        const stat = fs.statSync(localTilePath);
        if (stat.isFile() && stat.size > 100) {
          resolve(fs.readFileSync(localTilePath));
          return;
        }
      } catch (e) {}
    }

    const remoteUrl = safeLayer === 'sat'
      ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${sz}/${sy}/${sx}`
      : `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${sz}/${sy}/${sx}`;

    const req = https.get(remoteUrl, {
      timeout: 6000,
      headers: { 'User-Agent': 'THW-FOKUS-Einsatzsoftware/4.5' }
    }, (remoteResp) => {
      if (remoteResp.statusCode !== 200) {
        remoteResp.resume();
        resolve(EMPTY_PNG);
        return;
      }
      const chunks = [];
      remoteResp.on('data', c => chunks.push(c));
      remoteResp.on('end', () => {
        const buf = Buffer.concat(chunks);
        if (buf.length > 100) {
          try {
            fs.mkdirSync(path.dirname(localTilePath), { recursive: true });
            fs.writeFileSync(localTilePath, buf);
          } catch (e) {}
          resolve(buf);
        } else {
          resolve(EMPTY_PNG);
        }
      });
    });

    req.on('timeout', () => { req.destroy(); resolve(EMPTY_PNG); });
    req.on('error', () => resolve(EMPTY_PNG));
  });
}

function readJsonBody(req, maxBytes = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Anfrage zu groß'));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (e) {
        reject(new Error('Ungültiges JSON'));
      }
    });
    req.on('error', reject);
  });
}

function startOfflineSyncServer(customPort = 8080, initialPayload = null, missionMeta = {}) {
  return new Promise((resolve) => {
    const licSt = getCurrentLicenseStatus();
    if (!licSt || !licSt.valid) {
      resolve({ success: false, running: false, error: 'Hotspot-Server benötigt eine gültige THW FOKUS Lizenz.' });
      return;
    }
    const freshPin = String(Math.floor(1000 + Math.random() * 9000));
    const targetPort = parseInt(customPort, 10) || 8080;

    if (syncShutdownTimer) {
      clearTimeout(syncShutdownTimer);
      syncShutdownTimer = null;
    }
    syncState.pin = freshPin;
    syncState.port = targetPort;
    syncState.clients = {};
    syncState.stopped = false;
    syncState.archived = Boolean(missionMeta.archived);
    syncState.closedReason = '';
    syncState.missionId = missionMeta.missionId || (initialPayload && initialPayload.thw_active_mission_id_v1) || '';
    syncState.missionTitle = missionMeta.missionTitle || '';

    if (initialPayload && typeof initialPayload === 'object') {
      syncState.payload = { ...initialPayload };
      syncState.revision++;
    }

    if (syncHttpServer && syncHttpServer.listening) {
      syncState.running = true;
      resolve({
        success: true,
        running: true,
        port: syncState.port,
        pin: syncState.pin,
        missionId: syncState.missionId,
        missionTitle: syncState.missionTitle,
        urls: getLocalNetworkUrls(syncState.port)
      });
      return;
    }

    const wwwRoot = path.resolve(__dirname, 'www');
    const offlineTilesRoot = path.join(app.getPath('documents'), 'THW_FOKUS_Offline_Tiles');

    const server = http.createServer(async (req, res) => {
      let reqUrl;
      try {
        reqUrl = new URL(req.url, `http://localhost:${syncState.port}`);
      } catch (e) {
        res.writeHead(400);
        res.end('Bad Request');
        return;
      }
      const pathname = reqUrl.pathname;

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Sync-Pin');
      res.setHeader('Cache-Control', 'no-store');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (pathname.startsWith('/tiles/') && req.method === 'GET') {
        const relTile = pathname.replace(/^\/tiles\//, '').replace(/\.\./g, '');
        const parts = relTile.split('/');
        const buf = await fetchOrReadTileBuffer(offlineTilesRoot, parts[0], parts[1], parts[2], parts[3]);
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000' });
        res.end(buf);
        return;
      }

      if (pathname === '/api/sync/auth' && req.method === 'POST') {
        if (syncState.stopped || syncState.archived) {
          res.writeHead(410, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: syncState.closedReason || 'Hotspot-Server wurde deaktiviert.' }));
          return;
        }
        try {
          const data = await readJsonBody(req);
          const clientIp = getClientIp(req);

          if (syncState.blockedIps[clientIp]) {
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              success: false,
              blocked: true,
              error: `Dieses Gerät (IP ${clientIp}) wurde von der Führungsstelle gesperrt.`
            }));
            return;
          }

          if (String(data.pin || '').trim() !== syncState.pin) {
            res.writeHead(401, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, error: 'Falsche Einsatz-PIN' }));
            return;
          }

          const existingEntry = Object.entries(syncState.clients).find(([, c]) => c.ip === clientIp);
          if (existingEntry) {
            const [existingId, existingClient] = existingEntry;
            if (existingClient.role === 'blocked') {
              syncState.blockedIps[clientIp] = true;
              res.writeHead(403, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                success: false,
                blocked: true,
                error: 'Dieses Gerät wurde von der Führungsstelle gesperrt.'
              }));
              return;
            }
            existingClient.lastSeen = Date.now();
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              success: true,
              clientId: existingId,
              deviceName: existingClient.deviceName,
              role: existingClient.role,
              perms: existingClient.perms,
              missionId: syncState.missionId,
              revision: syncState.revision,
              payload: syncState.payload,
              chat: syncState.chat.slice(-40)
            }));
            return;
          }

          const licStAuth = getCurrentLicenseStatus();
          const maxTabs = (licStAuth && licStAuth.tierConfig && licStAuth.tierConfig.maxTablets) ? licStAuth.tierConfig.maxTablets : 1;
          const activeNonBlockedCount = Object.values(syncState.clients).filter(c => c.role !== 'blocked' && (Date.now() - c.lastSeen < 180000)).length;
          if (activeNonBlockedCount >= maxTabs) {
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              success: false,
              error: `Maximale Tablet-Anzahl (${maxTabs}) für diese Lizenz (${licStAuth?.tierConfig?.label || ''}) erreicht.`
            }));
            return;
          }

          const clientId = 'tab_' + clientIp.replace(/[^a-zA-Z0-9]/g, '_') + '_' + Date.now();
          const deviceName = String(data.deviceName || 'Einsatztablet').trim().slice(0, 40) || 'Einsatztablet';

          syncState.clients[clientId] = {
            deviceName,
            ip: clientIp,
            role: 'viewer',
            perms: getDefaultClientPermissions('viewer'),
            lastSeen: Date.now()
          };

          const clientInfo = syncState.clients[clientId];
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: true,
            clientId,
            deviceName: clientInfo.deviceName,
            role: clientInfo.role,
            perms: clientInfo.perms,
            missionId: syncState.missionId,
            revision: syncState.revision,
            payload: syncState.payload,
            chat: syncState.chat.slice(-40)
          }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: e.message }));
        }
        return;
      }

      if (pathname === '/api/sync/state' && req.method === 'GET') {
        const pin = req.headers['x-sync-pin'] || reqUrl.searchParams.get('pin') || '';
        const clientIp = getClientIp(req);

        if (syncState.blockedIps[clientIp]) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, role: 'blocked', error: 'Dieses Gerät wurde von der Führungsstelle gesperrt.' }));
          return;
        }
        if (pin !== syncState.pin) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'PIN ungültig oder Server neu gestartet' }));
          return;
        }

        const clientId = reqUrl.searchParams.get('clientId') || '';
        let clientInfo = syncState.clients[clientId];

        if (!clientInfo) {
          const byIp = Object.values(syncState.clients).find(c => c.ip === clientIp);
          if (byIp) {
            clientInfo = byIp;
          } else if (clientId) {
            clientInfo = {
              deviceName: 'Tablet',
              ip: clientIp,
              role: 'viewer',
              perms: getDefaultClientPermissions('viewer'),
              lastSeen: Date.now()
            };
            syncState.clients[clientId] = clientInfo;
          }
        }
        if (clientInfo) {
          clientInfo.ip = clientInfo.ip || clientIp;
          clientInfo.lastSeen = Date.now();
          if (clientInfo.role === 'blocked') {
            syncState.blockedIps[clientIp] = true;
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, role: 'blocked', error: 'Gesperrt' }));
            return;
          }
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          role: (syncState.archived || syncState.stopped) ? 'viewer' : (clientInfo ? clientInfo.role : 'viewer'),
          perms: clientInfo ? clientInfo.perms : getDefaultClientPermissions('viewer'),
          missionId: syncState.missionId,
          archived: syncState.archived,
          hotspotStopped: syncState.stopped,
          closedReason: syncState.closedReason,
          revision: syncState.revision,
          payload: syncState.payload,
          chat: syncState.chat.slice(-40)
        }));
        return;
      }

      if (pathname === '/api/sync/push' && req.method === 'POST') {
        const clientIp = getClientIp(req);
        if (syncState.blockedIps[clientIp]) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, blocked: true, error: 'Gerät gesperrt' }));
          return;
        }
        const pin = req.headers['x-sync-pin'] || '';
        if (pin !== syncState.pin) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'Nicht autorisiert' }));
          return;
        }
        try {
          const data = await readJsonBody(req);
          const client = syncState.clients[data.clientId] || Object.values(syncState.clients).find(c => c.ip === clientIp);
          if (client) client.lastSeen = Date.now();

          if (syncState.stopped || syncState.archived || !client || client.role === 'blocked' || client.role === 'viewer') {
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, error: 'Keine Schreibberechtigung (Betrachter)' }));
            return;
          }

          if (data.payload && typeof data.payload === 'object') {
            const filtered = filterPayloadByClientPermissions(data.payload, client.perms || {});
            if (Object.keys(filtered).length > 0) {
              const changed = applyMergedPayload(syncState.payload, filtered);
              if (changed) syncState.revision++;
            }
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, revision: syncState.revision }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: e.message }));
        }
        return;
      }

      if (pathname === '/api/sync/chat' && req.method === 'POST') {
        const clientIp = getClientIp(req);
        if (syncState.blockedIps[clientIp]) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'Gerät gesperrt' }));
          return;
        }
        const pin = req.headers['x-sync-pin'] || '';
        if (pin !== syncState.pin) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'Nicht autorisiert' }));
          return;
        }
        try {
          const data = await readJsonBody(req);
          const client = Object.values(syncState.clients).find(c => c.ip === clientIp);
          if (client && client.perms && client.perms.useChat === false) {
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, error: 'Chat für dieses Gerät deaktiviert' }));
            return;
          }
          if (data.text) {
            syncState.chat.push({
              id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
              sender: String(data.sender || 'Tablet').slice(0, 35),
              time: new Date().toTimeString().slice(0, 5),
              text: String(data.text).slice(0, 400)
            });
            if (syncState.chat.length > 100) syncState.chat = syncState.chat.slice(-100);
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, chat: syncState.chat.slice(-40) }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: e.message }));
        }
        return;
      }

      let safePath;
      try {
        safePath = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
      } catch (e) {
        res.writeHead(400);
        res.end('Ungültiger Pfad');
        return;
      }
      const filePath = path.resolve(wwwRoot, '.' + safePath);
      if (!filePath.startsWith(wwwRoot)) {
        res.writeHead(403);
        res.end('Zugriff verweigert');
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Datei nicht gefunden');
      }
    });

    server.once('error', (err) => {
      syncHttpServer = null;
      syncState.running = false;
      resolve({
        success: false,
        running: false,
        error: err.code === 'EADDRINUSE'
          ? `Port ${targetPort} ist bereits belegt. Bitte anderes Programm schließen oder Port wechseln.`
          : err.message
      });
    });

    server.listen(targetPort, '0.0.0.0', () => {
      syncHttpServer = server;
      syncState.running = true;
      resolve({
        success: true,
        running: true,
        port: syncState.port,
        pin: syncState.pin,
        missionId: syncState.missionId,
        missionTitle: syncState.missionTitle,
        urls: getLocalNetworkUrls(syncState.port)
      });
    });
  });
}

function stopOfflineSyncServer(gracefulReason = '') {
  if (syncShutdownTimer) {
    clearTimeout(syncShutdownTimer);
    syncShutdownTimer = null;
  }

  if (gracefulReason && syncHttpServer && syncHttpServer.listening) {
    syncState.running = false;
    syncState.stopped = true;
    syncState.closedReason = gracefulReason;
    syncState.revision++;
    syncShutdownTimer = setTimeout(() => {
      syncShutdownTimer = null;
      if (syncState.stopped) {
        stopOfflineSyncServer('');
      }
    }, 2400);
    return { success: true, running: false };
  }

  if (syncHttpServer) {
    try {
      if (typeof syncHttpServer.closeAllConnections === 'function') {
        syncHttpServer.closeAllConnections();
      }
      syncHttpServer.close();
    } catch (e) {}
    syncHttpServer = null;
  }
  syncState.running = false;
  syncState.stopped = false;
  syncState.clients = {};
  return { success: true, running: false };
}

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

const appIcon = path.join(__dirname, 'logo.ico');

function createWindows() {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#0b111e',
    icon: appIcon,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webSecurity: true
    }
  });

  const initialLic = getCurrentLicenseStatus();
  const startHtml = (initialLic && initialLic.valid) ? 'index.html' : 'activate.html';
  mainWindow.loadFile(path.join(__dirname, 'www', startHtml));

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    const curLic = getCurrentLicenseStatus();
    if ((!curLic || !curLic.valid) && !targetUrl.endsWith('activate.html')) {
      event.preventDefault();
      mainWindow.loadFile(path.join(__dirname, 'www', 'activate.html'));
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.focus();
      mainWindow.webContents.focus();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('file://') || url === 'about:blank' || url === '') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1280,
          height: 800,
          backgroundColor: '#0b111e',
          icon: appIcon,
          webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
          }
        }
      };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('focus', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.focus();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  splashWin = new BrowserWindow({
    width: 800,
    height: 450,
    frame: false,
    alwaysOnTop: true,
    center: true,
    transparent: false,
    resizable: false,
    backgroundColor: '#000000',
    icon: appIcon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  splashWin.loadFile(path.join(__dirname, 'www', 'splash.html'));

  const closeSplashAndShowMain = () => {
    if (splashTimeout) {
      clearTimeout(splashTimeout);
      splashTimeout = null;
    }
    if (splashWin && !splashWin.isDestroyed()) {
      splashWin.destroy();
      splashWin = null;
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (!mainWindow.isVisible()) {
        mainWindow.maximize();
        mainWindow.show();
      }
      mainWindow.focus();
      mainWindow.webContents.focus();
    }
  };

  ipcMain.once('splash-finished', closeSplashAndShowMain);
  splashTimeout = setTimeout(closeSplashAndShowMain, 7000);
}

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('de.thw.fokus');
  }

  const tilesBaseDir = path.join(app.getPath('documents'), 'THW_FOKUS_Offline_Tiles');

  protocol.handle('fokus-tile', async (request) => {
    try {
      const u = new URL(request.url);
      const layerType = u.hostname === 'sat' ? 'sat' : 'osm';
      const segs = u.pathname.replace(/^\/+/, '').split('/');
      const buf = await fetchOrReadTileBuffer(tilesBaseDir, layerType, segs[0], segs[1], segs[2]);
      return new Response(buf, {
        status: 200,
        headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000' }
      });
    } catch (e) {
      return new Response(EMPTY_PNG, { status: 200, headers: { 'Content-Type': 'image/png' } });
    }
  });

  createWindows();

  function downloadSingleTile(layerType, z, x, y) {
    return new Promise((resolve) => {
      const safeLayer = layerType === 'sat' ? 'sat' : 'osm';
      const targetDir = path.join(tilesBaseDir, safeLayer, String(z), String(x));
      const targetFile = path.join(targetDir, `${y}.png`);

      if (fs.existsSync(targetFile)) {
        try {
          if (fs.statSync(targetFile).size > 100) {
            resolve({ status: 'cached' });
            return;
          }
        } catch (e) {}
      }

      fs.mkdirSync(targetDir, { recursive: true });

      const url = safeLayer === 'sat'
        ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
        : `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`;

      const req = https.get(url, {
        timeout: 8000,
        headers: { 'User-Agent': 'THW-FOKUS-Einsatzsoftware/4.5 (Offline-Katastrophenschutz)' }
      }, (resp) => {
        if (resp.statusCode !== 200) {
          resp.resume();
          resolve({ status: 'error' });
          return;
        }
        const chunks = [];
        resp.on('data', chunk => chunks.push(chunk));
        resp.on('end', () => {
          try {
            const buf = Buffer.concat(chunks);
            if (buf.length > 100) {
              fs.writeFileSync(targetFile, buf);
              resolve({ status: 'downloaded' });
            } else {
              resolve({ status: 'error' });
            }
          } catch (e) {
            resolve({ status: 'error' });
          }
        });
      });

      req.on('timeout', () => { req.destroy(); resolve({ status: 'error' }); });
      req.on('error', () => resolve({ status: 'error' }));
    });
  }

  ipcMain.handle('tiles-download-area', async (event, { lat, lng, radiusKm, includeSat }) => {
    const centerLat = parseFloat(lat);
    const centerLng = parseFloat(lng);
    if (isNaN(centerLat) || isNaN(centerLng)) {
      return { success: false, error: 'Ungültige Koordinaten (Lat/Lng).' };
    }
    const radKm = Math.min(12, Math.max(0.5, parseFloat(radiusKm) || 3));

    const latDelta = radKm / 111.32;
    const lngDelta = radKm / (111.32 * Math.max(0.1, Math.cos((centerLat * Math.PI) / 180)));

    const minLat = centerLat - latDelta;
    const maxLat = centerLat + latDelta;
    const minLng = centerLng - lngDelta;
    const maxLng = centerLng + lngDelta;

    const lat2tile = (la, z) => Math.floor((1 - Math.log(Math.tan(la * Math.PI / 180) + 1 / Math.cos(la * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, z));
    const lng2tile = (lo, z) => Math.floor((lo + 180) / 360 * Math.pow(2, z));

    const tasks = [];
    const zoomLevels = radKm >= 6 ? [13, 14, 15, 16] : [13, 14, 15, 16, 17];
    const layers = includeSat ? ['osm', 'sat'] : ['osm'];

    for (const z of zoomLevels) {
      for (const layer of layers) {
        const x1 = lng2tile(minLng, z);
        const x2 = lng2tile(maxLng, z);
        const y1 = lat2tile(maxLat, z);
        const y2 = lat2tile(minLat, z);
        for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
          for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
            tasks.push({ layer, z, x, y });
          }
        }
      }
    }

    const limitedTasks = tasks.slice(0, 3000);
    let done = 0;
    let downloaded = 0;
    let failed = 0;

    const concurrency = 6;
    let cursor = 0;

    async function worker() {
      while (cursor < limitedTasks.length) {
        const idx = cursor++;
        const t = limitedTasks[idx];
        const res = await downloadSingleTile(t.layer, t.z, t.x, t.y);
        done++;
        if (res.status === 'downloaded') downloaded++;
        else if (res.status === 'error') failed++;
        if (done % 15 === 0 || done === limitedTasks.length) {
          if (!event.sender.isDestroyed()) {
            event.sender.send('tiles-download-progress', {
              done,
              total: limitedTasks.length,
              downloaded,
              failed
            });
          }
        }
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    return { success: true, total: limitedTasks.length, downloaded, failed, dir: tilesBaseDir };
  });

  ipcMain.handle('tiles-get-stats', () => {
    if (!fs.existsSync(tilesBaseDir)) return { count: 0, sizeMb: '0.0', dir: tilesBaseDir };
    let count = 0;
    let bytes = 0;
    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.png')) {
          count++;
          try { bytes += fs.statSync(full).size; } catch (e) {}
        }
      }
    }
    walk(tilesBaseDir);
    return { count, sizeMb: (bytes / (1024 * 1024)).toFixed(1), dir: tilesBaseDir };
  });

  ipcMain.handle('tiles-clear-cache', () => {
    if (fs.existsSync(tilesBaseDir)) {
      fs.rmSync(tilesBaseDir, { recursive: true, force: true });
    }
    return { success: true };
  });

  ipcMain.handle('get-app-version', () => app.getVersion());

  ipcMain.handle('sync-start-server', (_e, { port, initialPayload, missionId, missionTitle }) =>
    startOfflineSyncServer(port, initialPayload, { missionId, missionTitle })
  );
  ipcMain.handle('sync-stop-server', () =>
    stopOfflineSyncServer('Der Hotspot-Server wurde durch die Führungsstelle deaktiviert.')
  );
  ipcMain.handle('sync-notify-mission-closed', (_e, { missionId, reason }) => {
    if (syncState.running && (!missionId || syncState.missionId === missionId)) {
      syncState.archived = true;
      stopOfflineSyncServer(reason || 'Der Einsatz wurde durch die Führungsstelle beendet und archiviert.');
    }
    return { success: true };
  });
  ipcMain.handle('sync-get-status', () => {
    const now = Date.now();
    const activeClients = Object.entries(syncState.clients)
      .filter(([, c]) => c.role === 'blocked' || (now - c.lastSeen < 180000))
      .map(([id, c]) => ({
        id,
        ...c,
        online: (now - c.lastSeen) < 15000
      }));
    return {
      running: syncState.running,
      port: syncState.port,
      pin: syncState.pin,
      missionId: syncState.missionId,
      missionTitle: syncState.missionTitle,
      revision: syncState.revision,
      urls: getLocalNetworkUrls(syncState.port),
      clients: activeClients,
      chat: syncState.chat.slice(-40)
    };
  });

  ipcMain.handle('sync-remove-client', (_e, { clientId }) => {
    if (clientId && syncState.clients[clientId]) {
      const ip = syncState.clients[clientId].ip;
      if (ip) delete syncState.blockedIps[ip];
      delete syncState.clients[clientId];
    }
    return { success: true };
  });

  ipcMain.handle('sync-update-client', (_e, { clientId, role, perms }) => {
    const c = syncState.clients[clientId];
    if (!c) return { success: false };
    if (role) {
      c.role = role;
      if (c.ip) {
        if (role === 'blocked') syncState.blockedIps[c.ip] = true;
        else delete syncState.blockedIps[c.ip];
      }
      if (!perms) c.perms = getDefaultClientPermissions(role);
    }
    if (perms) {
      c.perms = { ...c.perms, ...perms };
    }
    return { success: true };
  });

  ipcMain.handle('sync-host-push', (_e, { payload }) => {
    if (payload && typeof payload === 'object') {
      const changed = applyMergedPayload(syncState.payload, payload);
      if (changed) syncState.revision++;
    }
    return { success: true, revision: syncState.revision };
  });

  ipcMain.handle('sync-host-pull', () => ({
    missionId: syncState.missionId,
    revision: syncState.revision,
    payload: syncState.payload,
    chat: syncState.chat.slice(-40)
  }));

  ipcMain.handle('sync-host-chat', (_e, { sender, text }) => {
    if (text) {
      syncState.chat.push({
        id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        sender: sender || 'Zugtrupp (Host)',
        time: new Date().toTimeString().slice(0, 5),
        text: String(text).slice(0, 400)
      });
      if (syncState.chat.length > 100) syncState.chat = syncState.chat.slice(-100);
    }
    return { success: true, chat: syncState.chat.slice(-40) };
  });


  ipcMain.handle('export-mission-handover-bundle', async (_event, payload) => {
    try {
      const {
        folderName,
        etbHtml,
        etbJson,
        funkplanHtml,
        asueHtml,
        lageberichtHtml,
        missionBackupJson,
        manifestText
      } = payload || {};

      const baseRoot = path.join(app.getPath('documents'), 'THW_FOKUS_Uebergabe');
      const safeFolder = String(folderName || ('Uebergabe_' + Date.now())).replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, '_');
      const targetDir = path.join(baseRoot, safeFolder);
      fs.mkdirSync(targetDir, { recursive: true });

      async function renderHtmlToPdfFile(htmlStr, outFilePath, landscape = false) {
        if (!htmlStr) return;
        const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
        try {
          await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(htmlStr));
          const pdfBuf = await win.webContents.printToPDF({
            printBackground: true,
            pageSize: 'A4',
            landscape: Boolean(landscape),
            margins: { top: 0.35, bottom: 0.35, left: 0.35, right: 0.35 }
          });
          fs.writeFileSync(outFilePath, pdfBuf);
        } finally {
          if (!win.isDestroyed()) win.destroy();
        }
      }

      const filesCreated = [];

      // 1. ETB (Fb Fü 2) PDF + schreibgeschützte SHA-256 Prüfdatei
      if (etbHtml) {
        const p = path.join(targetDir, '01_Einsatztagebuch_Fb_Fue_2.pdf');
        await renderHtmlToPdfFile(etbHtml, p, false);
        try { fs.chmodSync(p, 0o444); } catch (e) {}
        filesCreated.push('01_Einsatztagebuch_Fb_Fue_2.pdf');
      }
      if (etbJson) {
        const p = path.join(targetDir, '01_Einsatztagebuch_Fb_Fue_2.etb.json');
        fs.writeFileSync(p, etbJson, 'utf-8');
        try { fs.chmodSync(p, 0o444); } catch (e) {}
        filesCreated.push('01_Einsatztagebuch_Fb_Fue_2.etb.json');
      }

      // 2. Funkplan (Fb Fü 45)
      if (funkplanHtml) {
        const p = path.join(targetDir, '02_Funkplan_Fb_Fue_45.pdf');
        await renderHtmlToPdfFile(funkplanHtml, p, false);
        filesCreated.push('02_Funkplan_Fb_Fue_45.pdf');
      }

      // 3. Atemschutzüberwachung (ASÜ) im Querformat
      if (asueHtml) {
        const p = path.join(targetDir, '03_Atemschutzueberwachung_ASUe.pdf');
        await renderHtmlToPdfFile(asueHtml, p, true);
        filesCreated.push('03_Atemschutzueberwachung_ASUe.pdf');
      }

      // 4. Gesamtlagebericht & Kräfte-/Schadensübersicht
      if (lageberichtHtml) {
        const p = path.join(targetDir, '04_Gesamtlagebericht_und_Uebersicht.pdf');
        await renderHtmlToPdfFile(lageberichtHtml, p, false);
        filesCreated.push('04_Gesamtlagebericht_und_Uebersicht.pdf');
      }

      // 5. Komplettsicherung des Einsatzes (JSON)
      if (missionBackupJson) {
        const p = path.join(targetDir, '05_Einsatz_Komplettsicherung.json');
        fs.writeFileSync(p, missionBackupJson, 'utf-8');
        filesCreated.push('05_Einsatz_Komplettsicherung.json');
      }

      // 6. Inhaltsverzeichnis & Prüfsummen-Nachweis
      if (manifestText) {
        const p = path.join(targetDir, '00_Uebergabe_Inhaltsverzeichnis.txt');
        fs.writeFileSync(p, manifestText, 'utf-8');
        filesCreated.push('00_Uebergabe_Inhaltsverzeichnis.txt');
      }

      shell.openPath(targetDir);
      return { success: true, targetDir, filesCreated };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('save-etb-pdf-archive', async (_event, { baseFilename, htmlContent, jsonContent }) => {
    try {
      const archiveDir = path.join(app.getPath('documents'), 'THW_FOKUS_ETB_Archiv');
      if (!fs.existsSync(archiveDir)) {
        fs.mkdirSync(archiveDir, { recursive: true });
      }

      const pdfWin = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
      await pdfWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(htmlContent));
      const pdfBuffer = await pdfWin.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 }
      });
      pdfWin.destroy();

      const pdfPath = path.join(archiveDir, `${baseFilename}_Fb_Fue_2.pdf`);
      const jsonPath = path.join(archiveDir, `${baseFilename}.etb.json`);

      fs.writeFileSync(pdfPath, pdfBuffer);
      fs.writeFileSync(jsonPath, jsonContent, 'utf-8');

      fs.chmodSync(pdfPath, 0o444);
      fs.chmodSync(jsonPath, 0o444);

      shell.showItemInFolder(pdfPath);
      return { success: true, pdfPath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('check-for-updates', async () => {
    try {
      const result = await autoUpdater.checkForUpdates();
      return { success: true, info: result?.updateInfo };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.on('download-update', () => autoUpdater.downloadUpdate());
  ipcMain.on('install-update', () => autoUpdater.quitAndInstall());
  ipcMain.on('toggle-fullscreen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  ipcMain.on('refocus-main-window', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
    if (win && !win.isDestroyed()) {
      win.blur();
      win.focus();
      win.webContents.focus();
    }
  });

  // --- LIZENZ- & ADMIN-IPC-SCHNITTSTELLEN ---
  ipcMain.handle('license-get-status', () => getCurrentLicenseStatus());

  ipcMain.handle('license-activate', (_e, { key }) => {
    adminSimulatedTier = null;
    const res = licenseCore.saveLicenseKey(app.getPath('userData'), key);
    return res;
  });

  ipcMain.handle('license-import-file', async () => {
    const pick = await dialog.showOpenDialog(mainWindow, {
      title: 'THW FOKUS Lizenzdatei (.lic) auswählen',
      filters: [{ name: 'THW FOKUS Lizenz', extensions: ['lic', 'txt', 'json'] }],
      properties: ['openFile']
    });
    if (pick.canceled || !pick.filePaths || !pick.filePaths[0]) {
      return { canceled: true };
    }
    try {
      const raw = fs.readFileSync(pick.filePaths[0], 'utf8');
      adminSimulatedTier = null;
      return licenseCore.saveLicenseKey(app.getPath('userData'), raw);
    } catch (err) {
      return { valid: false, reason: 'Datei konnte nicht gelesen werden: ' + err.message };
    }
  });

  ipcMain.handle('license-remove', () => {
    adminSimulatedTier = null;
    stopOfflineSyncServer('Lizenz wurde auf dem Host-Laptop zurückgesetzt.');
    licenseCore.removeSavedLicense(app.getPath('userData'));
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadFile(path.join(__dirname, 'www', 'activate.html'));
    }
    return { success: true };
  });

  async function syncRemoteLicenseRegistryAndEnforce() {
    const fetchRes = await licenseCore.fetchAndCacheRemoteRegistry(app.getPath('userData'));
    const st = getCurrentLicenseStatus();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('license-status-changed', st);
      const curUrl = mainWindow.webContents.getURL() || '';
      if (!st.valid) {
        stopOfflineSyncServer(st.reason || 'Lizenz wurde aus der Ferne gesperrt oder ist abgelaufen.');
        if (!curUrl.endsWith('activate.html')) {
          mainWindow.loadFile(path.join(__dirname, 'www', 'activate.html'));
        }
      } else if (st.valid && curUrl.endsWith('activate.html')) {
        mainWindow.loadFile(path.join(__dirname, 'www', 'index.html'));
      }
    }
    return { fetchRes, status: st };
  }

  ipcMain.handle('license-refresh-remote', async () => {
    return await syncRemoteLicenseRegistryAndEnforce();
  });

  // ADMIN-ONLY IPC: Tier-Simulation (zum Testen aller Kundenstufen)
  ipcMain.handle('license-admin-set-sim-tier', (_e, { tier }) => {
    const realSt = licenseCore.loadSavedLicenseStatus(app.getPath('userData'), null);
    if (!realSt.valid || !realSt.isAdmin) {
      return { success: false, error: 'Nur mit gültiger ADMIN-Master-Lizenz erlaubt.' };
    }
    adminSimulatedTier = (tier && tier !== 'ADMIN' && licenseCore.LICENSE_TIERS[tier]) ? tier : null;
    return { success: true, status: getCurrentLicenseStatus() };
  });

  ipcMain.handle('open-external-url', (_e, { url }) => {
    if (url && /^https?:\/\//i.test(String(url))) {
      shell.openExternal(String(url));
      return { success: true };
    }
    return { success: false };
  });

  // Hintergrund-Check der signierten GitHub-Registry beim Start + alle 2 Minuten (blockiert niemals Offline-Start!)
  setTimeout(() => {
    syncRemoteLicenseRegistryAndEnforce().catch(() => {});
  }, 2500);
  setInterval(() => {
    syncRemoteLicenseRegistryAndEnforce().catch(() => {});
  }, 120000);
  ipcMain.on('app-quit', () => {
    stopOfflineSyncServer();
    app.quit();
  });

  autoUpdater.on('update-available', (info) => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('update-status', { status: 'available', version: info.version });
  });
  autoUpdater.on('update-not-available', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('update-status', { status: 'not-available' });
  });
  autoUpdater.on('download-progress', (progressObj) => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('update-progress', progressObj.percent);
  });
  autoUpdater.on('update-downloaded', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('update-status', { status: 'ready' });
  });
});

app.on('before-quit', () => {
  stopOfflineSyncServer();
});

app.on('window-all-closed', () => {
  stopOfflineSyncServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
