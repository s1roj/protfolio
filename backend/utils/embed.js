// Sayt boshqa sayt ichida (iframe) ochilishga ruxsat beradimi — javob sarlavhalari bo'yicha.
// CSP frame-ancestors bo'lsa, brauzerlar X-Frame-Options'ni e'tiborsiz qoldiradi.

function defaultPort(protocol) {
  return protocol === 'https:' ? '443' : protocol === 'http:' ? '80' : '';
}

function sourceMatches(source, origin) {
  const s = source.toLowerCase();
  if (s === '*') return true;
  if (!origin) return false;
  if (/^[a-z][a-z0-9+.-]*:$/.test(s)) return s === origin.protocol || (s === 'http:' && origin.protocol === 'https:');
  if (s.startsWith("'")) return false; // 'self', 'none' — boshqa origin uchun mos emas

  const m = s.match(/^(?:([a-z][a-z0-9+.-]*):\/\/)?(\*\.|)([^:/]+)(?::(\d+|\*))?(?:\/.*)?$/);
  if (!m) return false;
  const [, scheme, wildcard, host, port] = m;
  if (scheme) {
    const want = scheme + ':';
    if (want !== origin.protocol && !(want === 'http:' && origin.protocol === 'https:')) return false;
  }
  const oh = origin.hostname;
  if (wildcard ? !oh.endsWith('.' + host) : oh !== host) return false;
  if (port && port !== '*' && port !== (origin.port || defaultPort(origin.protocol))) return false;
  return true;
}

function frameAncestors(cspHeader) {
  if (!cspHeader) return null;
  const lists = [];
  for (const policy of String(cspHeader).split(/[\n,]/)) {
    for (const directive of policy.split(';')) {
      const parts = directive.trim().split(/\s+/);
      if (parts[0].toLowerCase() === 'frame-ancestors') lists.push(parts.slice(1));
    }
  }
  return lists.length ? lists : null;
}

function canEmbed(headers, siteOrigin) {
  const h = {};
  for (const [k, v] of Object.entries(headers || {})) h[k.toLowerCase()] = v;
  let origin = null;
  try { origin = siteOrigin ? new URL(siteOrigin) : null; } catch { origin = null; }

  const fa = frameAncestors(h['content-security-policy']);
  if (fa) return fa.every((sources) => sources.some((s) => sourceMatches(s, origin)));

  const xfo = String(h['x-frame-options'] || '').toLowerCase();
  return !/\b(deny|sameorigin)\b/.test(xfo);
}

module.exports = { canEmbed };
