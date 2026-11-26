/**
 * cloudflare-worker-example.js – Optionales Vollautomatik-Backend (0 €/Monat Free Tier)
 *
 * Ablauf bei automatischem Kauf über Stripe oder Lemon Squeezy:
 *   1. Kunde wählt auf deiner GitHub-Pages-Seite (buy.html) Lizenztyp + Geräte-ID & bezahlt.
 *   2. Stripe / Lemon Squeezy sendet einen signierten Webhook (order_created / checkout.session.completed)
 *      an diesen Cloudflare Worker.
 *   3. Der Worker liest deinen GEHEIMEN `PRIVATE_KEY_PEM` aus Cloudflare Secrets (niemals im Browser!),
 *      signiert die FOKUS-Lizenz per WebCrypto Ed25519 und versendet den Key automatisch per E-Mail (z. B. Resend).
 *
 * Deployment:
 *   wrangler secret put PRIVATE_KEY_PEM
 *   wrangler secret put WEBHOOK_SECRET
 *   wrangler secret put RESEND_API_KEY
 *   wrangler deploy
 */

function canonicalStringify(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(canonicalStringify).join(',') + ']';
  const keys = Object.keys(obj).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalStringify(obj[k])).join(',') + '}';
}

function bytesToB64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToArrayBuffer(pem) {
  const clean = pem.replace(/-----BEGIN [^-]+-----/g, '').replace(/-----END [^-]+-----/g, '').replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

async function signLicensePayload(payload, privateKeyPem) {
  const key = await crypto.subtle.importKey('pkcs8', pemToArrayBuffer(privateKeyPem), { name: 'Ed25519' }, false, ['sign']);
  const canonical = canonicalStringify(payload);
  const sig = await crypto.subtle.sign('Ed25519', key, new TextEncoder().encode(canonical));
  return `FOKUS-${bytesToB64Url(new TextEncoder().encode(canonical))}.${bytesToB64Url(new Uint8Array(sig))}`;
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('THW FOKUS License Webhook active', { status: 200 });

    // WICHTIG: Vor dem Produktivbetrieb hier die Webhook-Signatur von Stripe / Lemon Squeezy gegen env.WEBHOOK_SECRET prüfen!
    const event = await request.json();
    const meta = event?.meta?.custom_data || event?.data?.object?.metadata || {};
    const customerEmail = event?.data?.attributes?.user_email || event?.data?.object?.customer_details?.email || '';

    const tier = ['SINGLE_BASIC', 'SINGLE_PRO', 'OV_UNLIMITED'].includes(meta.tier) ? meta.tier : 'SINGLE_PRO';
    const maxTabs = tier === 'SINGLE_BASIC' ? 1 : (tier === 'SINGLE_PRO' ? 4 : 999);
    const deviceId = tier === 'OV_UNLIMITED' ? '*' : String(meta.device_id || '').toUpperCase();
    const licensee = String(meta.licensee || customerEmail || 'THW Ortsverband').trim();

    const rand = Array.from(crypto.getRandomValues(new Uint8Array(3))).map(b => b.toString(16).padStart(2, '0')).join('');
    const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const payload = {
      v: 1,
      id: `lic_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${rand}`,
      tier,
      licensee,
      deviceId,
      maxTablets: maxTabs,
      issuedAt: new Date().toISOString().slice(0, 10),
      expires: nextYear
    };

    const licenseKey = await signLicensePayload(payload, env.PRIVATE_KEY_PEM);

    // Optionaler E-Mail-Versand via Resend (Free Tier: 3.000 Mails/Monat kostenlos)
    if (env.RESEND_API_KEY && customerEmail) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'THW FOKUS Lizenzservice <lizenz@deine-domain.de>',
          to: [customerEmail],
          subject: `Dein THW FOKUS Lizenzschlüssel (${payload.id})`,
          text: `Vielen Dank für deine Bestellung!\n\nLizenz-ID: ${payload.id}\nLizenztyp: ${tier}\nGeräte-ID: ${deviceId}\nGültig bis: ${nextYear}\n\nLizenzschlüssel:\n${licenseKey}`
        })
      });
    }

    return new Response(JSON.stringify({ ok: true, id: payload.id }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
