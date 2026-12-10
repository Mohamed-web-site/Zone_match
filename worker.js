// MATCHZONE proxy — Cloudflare Worker (free plan is enough)
// Forwards only whitelisted sports APIs, adds CORS, and caches responses at the edge.
const ALLOW = ['site.api.espn.com','site.web.api.espn.com','sports.core.api.espn.com','cdn.espn.com','www.thesportsdb.com','api.openligadb.de','prod-public-api.livescore.com','prod-cdn-public-api.livescore.com','api.football-data.org'];
const CORS = {'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'*'};

function ttlFor(t){
  const p = t.pathname;
  if (t.hostname.includes('thesportsdb')) return /eventsround|eventsseason|lookuptable|all_leagues|search_all|lookupleague/.test(p) ? 1800 : 300;
  if (t.hostname.includes('livescore')) return 20;
  if (t.hostname.includes('football-data')) return 60;
  if (/scoreboard/.test(p)) return /dates=\d{8}-\d{8}/.test(t.search) ? 600 : 20;   // live scores stay fresh
  if (/summary|plays|situation/.test(p)) return 15;
  if (/standings|leaders|news/.test(p)) return 300;
  if (/schedule|teams/.test(p)) return 600;
  return 60;
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, {headers: CORS});
    const u = new URL(req.url), target = u.searchParams.get('url');
    if (!target) return new Response('MATCHZONE proxy is running', {headers: CORS});
    let t; try { t = new URL(target); } catch { return new Response('bad url', {status: 400, headers: CORS}); }
    if (t.protocol !== 'https:' || !ALLOW.includes(t.hostname)) return new Response('host not allowed', {status: 403, headers: CORS});

    const tok = req.headers.get('x-auth-token');            // football-data.org key (never cached)
    const ttl = ttlFor(t), cache = caches.default, key = new Request(t.toString(), {method: 'GET'});
    let res = tok ? null : await cache.match(key);
    if (!res) {
      const hdr = {'User-Agent': 'Mozilla/5.0 MATCHZONE', 'Accept': 'application/json'};
      if (tok) hdr['X-Auth-Token'] = tok;
      const up = await fetch(t.toString(), {headers: hdr});
      res = new Response(up.body, {status: up.status, headers: {'content-type': up.headers.get('content-type') || 'application/json', 'cache-control': 'public, max-age=' + ttl}});
      if (up.ok && !tok) ctx.waitUntil(cache.put(key, res.clone()));
    }
    const out = new Response(res.body, res);
    Object.entries(CORS).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  }
};
