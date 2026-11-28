'use strict';
// Tulostaulu: Supabase, jos config.js on täytetty. Muuten vain laitteen omat ajat.
const Board = (() => {
  const cfg = window.PIKALUISTELU_CONFIG || {};
  const online = Boolean(cfg.supabaseUrl && cfg.supabaseKey);
  const base = online ? cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1' : '';
  const headers = { apikey: cfg.supabaseKey, 'Content-Type': 'application/json' };   // julkaistava avain kulkee apikey-otsakkeessa
  const key = d => 'pikaluistelu-v3-history-' + d;
  const NAME = /^[\p{L}\p{N} _.-]{2,16}$/u;

  function local(d) {
    try { const a = JSON.parse(localStorage.getItem(key(d))); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  function addLocal(d, ms) {
    const a = local(d);
    a.push({ ms, at: Date.now() });
    a.sort((x, y) => x.ms - y.ms);
    try { localStorage.setItem(key(d), JSON.stringify(a.slice(0, 10))); } catch {}
  }
  async function top(d) {
    const r = await fetch(`${base}/leaderboard?select=name,time_ms&distance=eq.${d}&order=time_ms.asc&limit=10`, { headers });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  // Pelin maailmanennätys: matkan nopein aika ja sen eteneminen haamua varten
  async function record(d) {
    const r = await fetch(`${base}/scores?select=name,time_ms,samples,created_at&distance=eq.${d}&order=time_ms.asc,created_at.asc&limit=1`, { headers });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json())[0] || null;
  }
  async function submit(d, ms, name, samples) {
    const r = await fetch(`${base}/scores`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({ name, distance: d, time_ms: ms, samples: samples ? samples.map(v => Math.round(v * 10) / 10) : null })
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
  }
  const validName = n => NAME.test(n.trim());
  return { online, local, addLocal, top, record, submit, validName };
})();
