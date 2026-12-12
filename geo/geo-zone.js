'use strict';
window.GeoZone = function(cfg){
let HOST, SR, ROUTE = 'home';
// עולם – גיאוגרפיה. One app, two profiles (roni / yael). Progress: localStorage 'geoOlam.v1'.
const KEY = 'geoOlam.v1'; // legacy standalone app key: read once for migration, never written
let W, CT, S, V = {};
const $ = s => SR.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const flag = iso => iso.toUpperCase().replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0)));
const DAY = 864e5, INT = [0, 5 * 6e4, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
function load(){ const st = cfg.get(); st.lessons = st.lessons || {}; st.ctry = st.ctry || {}; S = {cur: cfg.profile, p: {[cfg.profile]: st}};
  if (!st.mig){ st.mig = 1; try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); const o = old && old.p && old.p[cfg.profile];
      if (o && (Object.keys(o.lessons || {}).length || Object.keys(o.ctry || {}).length)){ Object.assign(st.lessons, o.lessons || {}); Object.assign(st.ctry, o.ctry || {}); if (o.unlockAll) st.unlockAll = true; st.migratedAt = Date.now(); } } catch(e){}
    cfg.save(); } }
function save(){ cfg.save(); }
const P = () => S.p[S.cur];
const isY = () => S.cur === 'yael';
const D = () => CT[S.cur];
// ---------- audio ----------
const AU = {tok: 0, queue: []};
let AEL; function au(){ return AEL || (AEL = new Audio()); }
function say(ids){ ids = (Array.isArray(ids) ? ids : [ids]).filter(Boolean); AU.tok++; const tok = AU.tok; const el = au(); try { el.pause(); } catch(e){} if (window.speechSynthesis) speechSynthesis.cancel();
  const next = () => { if (tok !== AU.tok || !ids.length) return; const id = ids.shift(); el.onended = () => setTimeout(next, 200); el.onerror = () => { fallback(id); };
    el.src = cfg.audio + id + '.mp3'; const pr = el.play(); if (pr && pr.catch) pr.catch(() => fallback(id)); };
  const fallback = id => { const t = TXT[id]; if (!t || !window.speechSynthesis) return setTimeout(next, 100); const u = new SpeechSynthesisUtterance(t); u.lang = 'he-IL'; u.rate = .9; u.onend = () => setTimeout(next, 200); speechSynthesis.speak(u); };
  next(); }
const TXT = {};
function idx(o){ if (o && typeof o === 'object'){ if (o.a && o.t) TXT[o.a] = o.t; Object.values(o).forEach(idx); } }
const G = k => CT.gen[k];
const nm = id => CT.names[id];
const nameTxt = id => isY() ? nm(id).nn : nm(id).n;
// ---------- info button ----------
function info(html){ return '<span class="infowrap"><button class="info-btn" data-info="' + esc(html) + '" aria-label="איך זה עובד">?</button></span>'; }
let popEl;
function showInfo(btn, html){ if (!popEl){ popEl = document.createElement('div'); popEl.className = 'info-pop'; popEl.hidden = true; SR.appendChild(popEl); }
  popEl.innerHTML = '<button class="info-x" aria-label="סגור">✕</button><div class="info-body">' + html + '</div>'; popEl.hidden = false;
  const r = btn.getBoundingClientRect(), w = popEl.offsetWidth, h = popEl.offsetHeight;
  let x = Math.min(Math.max(8, r.right - w), innerWidth - w - 8), y = r.bottom + 8; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
  popEl.style.left = x + 'px'; popEl.style.top = y + 'px'; SR.querySelectorAll('.infowrap.open').forEach(e => e.classList.remove('open')); btn.parentNode.classList.add('open'); }
function hideInfo(){ if (popEl) popEl.hidden = true; SR.querySelectorAll('.infowrap.open').forEach(e => e.classList.remove('open')); }
let hovT = 0; function wireInfo(){ SR.addEventListener('mouseover', e => { const b = e.target.closest && e.target.closest('.info-btn'); if (b && matchMedia('(hover:hover)').matches && !b.parentNode.classList.contains('open')){ hovT = Date.now(); showInfo(b, b.dataset.info); } });
SR.addEventListener('click', e => { const b = e.target.closest('.info-btn'); if (b){ e.stopPropagation(); if (b.parentNode.classList.contains('open') && popEl && !popEl.hidden && Date.now() - hovT > 700) hideInfo(); else showInfo(b, b.dataset.info); return; }
  if (popEl && !popEl.hidden && !e.target.closest('.info-pop')) hideInfo(); else if (e.target.closest('.info-x')) hideInfo(); }, true); }
// ---------- map ----------
const CONTS = ['asia', 'europe', 'africa', 'namer', 'samer', 'oceania', 'antarctica'];
function vb(region, ids){ let r;
  if (region && region.startsWith('focus:')){ const c = W.byId[region.slice(6)].c; r = [c[0] - 60, c[1] - 38, c[0] + 60, c[1] + 38]; }
  else if (region === 'fit' && ids){ const cs = ids.map(i => W.byId[i]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; cs.forEach(c => { x0 = Math.min(x0, c.bb[0]); y0 = Math.min(y0, c.bb[1]); x1 = Math.max(x1, c.bb[2]); y1 = Math.max(y1, c.bb[3]); }); r = [x0, y0, x1, y1]; }
  else r = W.regions[region] || W.regions.world;
  let [x0, y0, x1, y1] = r, w = x1 - x0, h = y1 - y0; const pad = region === 'world' ? 0 : Math.max(w, h) * .08; x0 -= pad; y0 -= pad; w += 2 * pad; h += 2 * pad;
  const asp = region === 'israel' ? 0.8 : 1.6; if (w / h < asp){ const nw = h * asp; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / asp; y0 -= (nh - h) / 2; h = nh; }
  return [x0, y0, w, h].map(v => Math.round(v * 10) / 10); }
// opts: {region, ids (highlight), cls: fn(id)->class, labels:[ids], tiny:true, detail:bool, contMode}
function mapSVG(o){ const v = o.vb || vb(o.region || 'world', o.ids); const det = o.region === 'israel' || o.region === 'mideast';
  let h = '<svg class="map" viewBox="' + v.join(' ') + '" xmlns="http://www.w3.org/2000/svg" data-vbw="' + v[2] + '"><rect class="water" data-water="1" x="' + (v[0] - 50) + '" y="' + (v[1] - 50) + '" width="' + (v[2] + 100) + '" height="' + (v[3] + 100) + '"/>';
  W.other.forEach(f => { if (f.a3 === 'PSX') h += '<path class="cty ilx ' + (o.cls ? o.cls('IL') : '') + '" data-c="IL" d="' + (det && W.det.PSX || f.d) + '"/>'; else h += '<path class="oth" ' + (f.cont === 'antarctica' ? 'data-ct="antarctica" ' : '') + 'd="' + f.d + '"/>'; });
  W.countries.forEach(c => { const a3 = {IL: 'ISR', JO: 'JOR', LB: 'LBN', SY: 'SYR', EG: 'EGY', CY: 'CYP', SA: 'SAU'}[c.id]; const d = det && a3 && W.det[a3] || c.d;
    h += '<path class="cty ' + (o.cls ? o.cls(c.id) : '') + ((o.ids || []).includes(c.id) && o.hl !== false ? ' hl' : '') + '" data-c="' + c.id + '" data-ct="' + c.cont + '" d="' + d + '"/>'; });
  if (o.tiny !== false) W.countries.forEach(c => { if (c.tiny && (!o.only || o.only.includes(c.id))) h += '<circle class="tinyc ' + (o.cls ? o.cls(c.id) : '') + ((o.ids || []).includes(c.id) ? ' hl' : '') + '" data-c="' + c.id + '" data-ct="' + c.cont + '" cx="' + c.c[0] + '" cy="' + c.c[1] + '" r="4"/>'; });
  if (o.extra) h += o.extra(v);
  return h + '</svg>'; }
function fixMap(root){ (root || document).querySelectorAll('svg.map').forEach(s => { const vw = +s.dataset.vbw, pw = s.getBoundingClientRect().width || 600, k = vw / pw;
  s.querySelectorAll('.tinyc').forEach(c => c.setAttribute('r', (14 * k).toFixed(2))); s.querySelectorAll('.lbl').forEach(t => t.style.fontSize = (16 * k) + 'px'); s.querySelectorAll('.lblb').forEach(t => t.style.fontSize = (22 * k) + 'px'); }); }
function svgPoint(svg, e){ const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal, k = Math.min(r.width / v.width, r.height / v.height), ox = r.left + (r.width - v.width * k) / 2, oy = r.top + (r.height - v.height * k) / 2;
  return {x: v.x + (e.clientX - ox) / k, y: v.y + (e.clientY - oy) / k}; }
function hitAt(e, target){ const els = (SR.elementsFromPoint ? SR.elementsFromPoint(e.clientX, e.clientY) : document.elementsFromPoint(e.clientX, e.clientY)).filter(x => x.dataset && x.dataset.c); if (els.some(x => x.dataset.c === target)) return target; return els.length ? els[0].dataset.c : null; }
function nearestOcean(x, y){ let best = null, bd = 1e18; for (const k in W.oceans) W.oceans[k].forEach(p => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd){ bd = d; best = k; } }); return best; }
function dirKey(from, to){ const dx = to[0] - from[0], dy = to[1] - from[1], ax = Math.abs(dx), ay = Math.abs(dy); let k = '';
  if (ay > ax * .5) k += dy < 0 ? 'N' : 'S'; if (ax > ay * .5) k += dx > 0 ? 'E' : 'W'; return 'dir' + k; }
// ---------- progress ----------
const stOf = id => P().lessons[id] || {upto: 0, i: 0};
const lstate = l => { const s = stOf(l.id); return s.upto >= l.steps.length ? 'done' : (s.upto > 0 || s.i > 0) ? 'prog' : 'new'; };
function unlocked(l){ if (P().unlockAll) return true; const L = D().lessons, i = L.indexOf(l); if (i === 0) return true;
  if (!isY()){ const late = ['a', 'e', 'af', 'na', 'sa', 'o']; if (late.includes(l.unit)){ const r13 = L.find(x => x.id === 'R13'); const prev = L[i - 1]; return lstate(r13) === 'done' && (prev.unit !== l.unit || lstate(prev) === 'done'); } }
  return lstate(L[i - 1]) === 'done'; }
function cRec(id){ return P().ctry[id] || (P().ctry[id] = {s: 0, due: 0, n: 0, w: 0, seen: 0}); }
function markSeen(id){ const r = cRec(id); if (!r.seen) r.seen = Date.now(); save(); }
function grade(id, firstTry){ const r = cRec(id); r.n++; r.seen = r.seen || Date.now(); const now = Date.now();
  if (firstTry){ if (now >= r.due || r.s === 0){ r.s = Math.min(5, r.s + 1); } r.due = now + INT[r.s]; } else { r.w++; r.s = Math.max(0, r.s - 1); r.due = now; } save(); }
const mastered = id => (P().ctry[id] || {}).s >= 3;
const poolAll = () => isY() ? CT.yael.set : W.countries.map(c => c.id);
// ---------- router ----------
function go(h){ ROUTE = h; render(); try { HOST.scrollIntoView({block: 'start'}); } catch(e){} }
function render(){ hideInfo(); const h = ROUTE || 'home'; $('#app').classList.toggle('y', isY());
  if (!S.cur) return viewPick(); const [v, a] = h.split('/');
  if (v === 'lesson') return viewLesson(a); if (v === 'practice') return viewPractice(); if (v === 'mymap') return viewMyMap(); if (v === 'parent') return viewParent(); if (v === 'pick') return viewPick();
  return viewHome(); }
function setProfile(p){ V = {}; go('home'); }
function viewPick(){ go('home'); return;
  $('#app').innerHTML = '<div class="hero"><div style="font-size:70px">🌍</div><h1>עוֹלָם – גיאוגרפיה</h1><p class="say">מִי מְשַׂחֶקֶת הַיּוֹם?</p></div>' +
    '<div class="pick"><button class="prof r" data-p="roni"><span class="av">👧🏻</span>רוֹנִי</button><button class="prof yy" data-p="yael"><span class="av">🐰</span>יָעֵל</button></div>';
  SR.querySelectorAll('.prof').forEach(b => b.onclick = () => setProfile(b.dataset.p)); say(G('pickp').a); }
const I_PROG = '<b class="ih">איך נמדדת ההתקדמות? 📊</b><p>כל מדינה מקבלת <b>נקודה</b> כשמוצאים אותה נכון <b>בניסיון הראשון</b>. אחרי <b>3 נקודות</b> היא נצבעת ירוק במפה ונחשבת "מוכרת".</p><p>הנקודה הבאה נספרת רק אחרי הפסקה: 5 דקות, אחר כך יום, אחר כך 3 ימים. כך הזיכרון נהיה חזק (שיטה שנקראת <b>חזרה מרווחת</b>).</p><p>טעות מורידה נקודה, והמדינה חוזרת מהר יותר בתרגול.</p>';
function counts(){ const all = poolAll(); return {m: all.filter(mastered).length, n: all.length, seen: all.filter(i => (P().ctry[i] || {}).seen).length}; }
function viewHome(){ const y = isY(), d = D(), c = counts();
  let h = '<div class="top"><button class="btn sm" id="exit" aria-label="בית">🏠</button><span class="rab">' + cfg.companion + '</span><h1>' + (y ? 'עוֹלָם 🌍' : 'גיאוגרפיה 🌍') + ' <small style="font-size:16px;font-weight:500">' + (y ? 'מַפּוֹת וּמְדִינוֹת' : 'מפות, יבשות וכל המדינות') + '</small></h1>' + info(I_PROG) + '</div>';
  h += '<div class="tiles"><button class="tile" id="tpr"><span class="ic">🎯</span><span>' + (y ? 'מִשְׂחַק מַפָּה' : 'תרגול: מצאי את המדינה') + '<small>' + (y ? 'שׁוֹמְעִים וְנוֹגְעִים' : c.seen + ' מדינות בתרגול · מדינות שקשה לך חוזרות יותר') + '</small></span></button>' +
       '<button class="tile" id="tmm"><span class="ic">🗺️</span><span>' + (y ? 'הַמַּפָּה שֶׁלִּי' : 'המפה שלי') + '<small class="count" style="font-size:20px">' + c.m + '/' + c.n + ' ' + (y ? 'מְדִינוֹת' : 'מדינות') + '</small></span></button></div>';
  d.units.forEach(([u, t, e]) => { const ls = d.lessons.filter(l => l.unit === u); if (!ls.length) return; const nd = ls.filter(l => lstate(l) === 'done').length;
    h += '<div class="unit"><span>' + e + '</span><b>' + t + '</b><small>' + nd + '/' + ls.length + '</small></div><div class="lgrid">';
    ls.forEach(l => { const st = lstate(l), un = unlocked(l); h += '<button class="lc ' + (st === 'done' ? 'done' : st === 'prog' ? 'prog' : '') + (un ? '' : ' lock') + '" data-l="' + l.id + '"' + (un ? '' : ' aria-disabled="true"') + '><span class="e">' + (un ? l.emoji : '🔒') + '</span>' + esc(y ? (l.title_n || l.title) : l.title) + (y ? '' : '<small>' + esc(l.sub) + '</small>') + (st === 'done' ? '<span>✅</span>' : '') + '</button>'; });
    h += '</div>'; });
  $('#app').innerHTML = h;
  $('#exit').onclick = () => { stop(); cfg.exit(); }; $('#tpr').onclick = () => go('practice'); $('#tmm').onclick = () => go('mymap');
  SR.querySelectorAll('.lc').forEach(b => b.onclick = () => { const l = d.lessons.find(x => x.id === b.dataset.l); if (!unlocked(l)){ say(CT.gen.tryagain.a); return; } if (y) say(l.ta); V = {}; go('lesson/' + l.id); });
  if (!V.greeted){ V.greeted = 1; say(G(y ? 'helloY' : 'helloR').a); } }
// ---------- lesson engine ----------
function viewLesson(id){ const l = D().lessons.find(x => x.id === id); if (!l || !unlocked(l)) return go('home');
  const x = P().lessons[id] || (P().lessons[id] = {upto: 0, i: 0}); if (V.id !== id){ V = {id, i: Math.min(x.i, l.steps.length - 1)}; if (x.upto >= l.steps.length) V.i = 0; }
  const s = l.steps[V.i], n = l.steps.length; V.w = V.w || {tries: 0, ok: false};
  const done = s.k === 'scene' || s.k === 'why' || s.k === 'learn' || V.i < x.upto || V.w.ok;
  let vis = '', pan = '';
  if (s.k === 'scene'){ vis = sceneSVG(s.scene, s.cfg || {}); pan = '<div class="say">' + esc(s.t.t) + '</div>'; }
  else if (s.k === 'why'){ vis = '<div class="why card"><div class="we pop">' + s.emoji + '</div><h3>' + (isY() ? 'הַיָּדַעַתְּ? 🤔' : 'הַיָּדַעַתְּ? 🤔') + '</h3></div>'; pan = '<div class="say">' + esc(s.t.t) + '</div>'; }
  else if (s.k === 'learn'){ markSeen(s.id); const c = W.byId[s.id]; const reg = c.tiny ? 'focus:' + s.id : regionFor(c);
    vis = mapSVG({region: reg, ids: [s.id]}); pan = '<div class="card lcard"><span class="flag">' + flag(s.id) + '</span>' + (s.cue ? '<span class="cue pop">' + s.cue + '</span>' : '') + '<h2>' + esc(nameTxt(s.id)) + '</h2></div><div class="say">' + esc(s.t.t) + '</div>'; }
  else if (s.k === 'pick'){ if (s.show) vis = mapSVG({region: s.show.region, ids: [s.show.id], cls: () => ''}); else vis = '';
    pan = '<div class="say">' + esc(s.q.t) + '</div><div class="opts n' + s.opts.length + '">' + s.opts.map(o => '<button class="opt ' + (V.w.pick === o.id ? (o.id === s.ok ? 'right' : 'wrong') : (V.w.ok && o.id === s.ok ? 'right' : '')) + '" data-o="' + o.id + '"><span class="oe">' + (o.emoji.startsWith('flag:') ? flag(o.emoji.slice(5)) : o.emoji) + '</span>' + esc(o.label || '') + '</button>').join('') + '</div>'; }
  else if (s.k === 'map'){ const cls = id => (V.w.ok && (s.mode === 'country' ? id === s.target : false)) ? 'right' : V.w.bad === id ? 'wrong' : (V.w.tries >= 2 && !V.w.ok && s.mode === 'country' && id === s.target) ? 'hint' : '';
    vis = mapSVG({region: s.mode === 'country' && W.byId[s.target].tiny ? 'focus:' + s.target : s.region, cls, tiny: s.mode === 'country', extra: v => mapExtra(s, v)}); pan = '<div class="say">' + esc(s.q.t) + '</div>'; }
  else if (s.k === 'place'){ vis = boardSVG(s.board, s, V.w); pan = '<div class="say">' + esc(s.q.t) + '</div>' + (V.w.ok ? '' : '<div class="tray"><span class="tok" id="tok">' + s.token + '</span><span>' + (isY() ? 'גִּרְרִי אוֹתִי, אוֹ גְּעִי בַּמָּקוֹם' : 'גררי, או געי במקום הנכון') + '</span></div>'); }
  if (V.w.msg) pan += '<div class="fb ' + V.w.msg[0] + '">' + esc(V.w.msg[1]) + '</div>';
  const last = V.i === n - 1;
  $('#app').innerHTML = '<div class="top"><button class="btn sm" id="home">🏠</button><div class="prog"><i style="width:' + Math.round(100 * (V.i + (done ? 1 : 0)) / n) + '%"></i></div><b>' + (isY() ? (l.title_n || l.title) : l.title) + '</b>' + info(s.info || l.info) + '</div>' +
    '<div class="stage"><div class="vis" id="vis">' + vis + '</div><div class="panel">' + pan + '<div class="row"><button class="btn" id="rep">🔊 ' + (isY() ? '' : 'שוב') + '</button>' + (s.k === 'scene' ? '<button class="btn" id="replay">↺ ' + (isY() ? '' : 'הפעל שוב') + '</button>' : '') +
    '<span style="flex:1"></span>' + (V.i > 0 ? '<button class="btn" id="back">→</button>' : '') + '<button class="btn pri" id="next" ' + (done ? '' : 'disabled') + '>' + (last ? '🎉 ' + (isY() ? 'סִיַּמְתִּי' : 'סיום') : '←') + '</button></div></div></div>';
  if (!vis) $('#vis').style.display = 'none';
  fixMap(); wire(l, s, x);
  if (!V.silent){ const a = s.k === 'learn' ? [nm(s.id).a, s.t.a] : s.t ? s.t.a : s.q.a; say(a); } V.silent = false; }
function regionFor(c){ if (c.id === 'IL' || ['JO', 'LB', 'SY'].includes(c.id)) return 'mideast'; if (c.cont === 'namer' && !['US', 'CA', 'MX'].includes(c.id)) return 'carib'; if (c.id === 'RU') return 'world'; return c.cont; }
function stepDone(l, x){ x.upto = Math.max(x.upto, V.i + 1); save(); }
function wire(l, s, x){
  $('#home').onclick = () => go('home');
  $('#rep').onclick = () => { const a = s.k === 'learn' ? [nm(s.id).a, s.t.a] : (s.t ? s.t.a : s.q.a); say(V.w.ok && s.why ? s.why.a : a); };
  if ($('#replay')) $('#replay').onclick = () => { $('#vis').innerHTML = sceneSVG(s.scene, s.cfg || {}); fixMap(); say(s.t.a); };
  if ($('#back')) $('#back').onclick = () => { V.i--; V.w = null; x.i = V.i; save(); render(); };
  $('#next').onclick = () => { if (s.k !== 'pick' && s.k !== 'map' && s.k !== 'place') stepDone(l, x);
    if (V.i === l.steps.length - 1){ x.doneAt = Date.now(); x.i = 0; save(); say(G('lessonDone').a); V = {}; go('home'); return; }
    V.i++; V.w = null; x.i = V.i; save(); render(); };
  if (s.k === 'pick') SR.querySelectorAll('.opt').forEach(b => b.onclick = () => { if (V.w.ok) return; const o = b.dataset.o;
    if (o === s.ok){ V.w.ok = true; V.w.pick = o; V.w.msg = ['good', s.why.t]; stepDone(l, x); if (s.show) grade(s.show.id, V.w.tries === 0); V.silent = true; render(); say(s.why.a); }
    else { V.w.tries++; V.w.pick = o; const f = s.fb[o]; const useHint = V.w.tries >= 2 || !f; V.w.msg = useHint ? ['hint', s.hint.t] : ['bad', f.t]; V.silent = true; render(); say(useHint ? s.hint.a : f.a); } });
  if (s.k === 'map' && !V.w.ok) $('#vis svg').addEventListener('click', e => mapTap(e, l, s, x));
  if (s.k === 'place' && !V.w.ok) wirePlace(l, s, x);
}
function mapTap(e, l, s, x){ const svg = e.currentTarget, t = e.target, p = svgPoint(svg, e); let hit;
  if (s.mode === 'ocean'){ if (!t.dataset.water) return wrongTap(s, 'land'); hit = nearestOcean(p.x, p.y); }
  else if (s.mode === 'continent'){ hit = t.dataset && t.dataset.ct; if (!hit) return; }
  else { hit = hitAt(e, s.target); if (!hit) return; }
  if (hit === s.target){ V.w.ok = true; V.w.bad = null; V.w.msg = ['good', s.why.t]; if (s.mode === 'country') grade(s.target, V.w.tries === 0); stepDone(l, x); V.silent = true; render();
    if (s.mode === 'continent') SR.querySelectorAll('#vis [data-ct="' + s.target + '"]').forEach(e => e.classList.add('right'));
    say(s.why.a); return; }
  wrongTap(s, hit, p); }
function wrongTap(s, hit, p){ V.w.tries++; let ids = [], msg;
  if (s.mode === 'country'){ const c = W.byId[hit], tg = W.byId[s.target]; V.w.bad = hit; const near = tg.nb.includes(hit);
    const dk = dirKey(c.c, tg.c); ids = [nm(hit).a, near ? G('near').a : null, V.w.tries >= 2 ? s.hint.a : G(dk).a]; msg = ['bad', 'זאת ' + nameTxt(hit) + '. ' + (near ? G('near').t + ' ' : '') + (V.w.tries >= 2 ? s.hint.t : G(dk).t)];
    if (V.w.tries >= 3){ msg = ['hint', s.hint.t + ' (היא מהבהבת בכתום)']; } }
  else if (s.mode === 'continent'){ ids = [G('ct_' + hit).a, s.hint.a]; msg = ['bad', G('ct_' + hit).t + '. ' + s.hint.t]; SR.querySelectorAll('#vis [data-ct="' + hit + '"]').forEach(e => e.classList.add('wrong')); }
  else { if (hit === 'land') { ids = [s.hint.a]; msg = ['hint', s.hint.t]; } else { ids = [G('oc_' + hit).a, s.hint.a]; msg = ['bad', G('oc_' + hit).t + '. ' + s.hint.t]; } }
  V.w.msg = msg; V.silent = true; const keep = s.mode === 'continent' ? hit : null; render(); if (keep) SR.querySelectorAll('#vis [data-ct="' + keep + '"]').forEach(e => e.classList.add('wrong')); say(ids); }
function mapExtra(s, v){ let h = ''; if (s.mode === 'ocean' && V.w.ok){ const p = W.oceans[s.target][0]; h += '<text class="lbl lblb" x="' + p[0] + '" y="' + p[1] + '">' + esc(G('oc_' + s.target).t) + '</text>'; }
  if (s.mode === 'continent' && V.w.ok){ const p = W.clab[s.target]; h += '<text class="lbl lblb" x="' + p[0] + '" y="' + p[1] + '">' + esc(G('ct_' + s.target).t) + '</text>'; }
  if (s.mode === 'country' && V.w.ok){ const c = W.byId[s.target]; h += '<text class="lbl" x="' + c.c[0] + '" y="' + c.c[1] + '">' + esc(nameTxt(s.target)) + '</text>'; }
  return h; }
// ---------- place boards ----------
const BOARDS = {
  compass: {vb: '0 0 600 420', slots: {n: [300, 70], s: [300, 350], e: [470, 210], w: [130, 210]}, r: 46,
    draw: () => '<rect width="600" height="420" fill="#f0f9ff"/><circle cx="300" cy="210" r="120" fill="#fff" stroke="#94a3b8" stroke-width="4"/><path d="M300 110 L320 210 L300 310 L280 210Z" fill="#cbd5e1"/><path d="M200 210 L300 190 L400 210 L300 230Z" fill="#e2e8f0"/><circle cx="300" cy="210" r="10" fill="#334155"/>'},
  landscape: {vb: '0 0 600 420', slots: {top: [150, 95], val: [255, 225], sea: [455, 300], isl: [530, 375], des: [90, 330]}, r: 38,
    draw: () => '<rect width="600" height="420" fill="#e0f2fe"/><path d="M0 260 L150 70 L255 230 L340 90 L470 260 Z" fill="#a8a29e"/><path d="M118 110 L150 70 L182 110 Z" fill="#fff"/><path d="M0 260 L600 260 L600 420 L0 420Z" fill="#bbf7d0"/><path d="M360 260 Q420 250 600 270 L600 420 L380 420 Q340 330 360 260Z" fill="#60a5fa"/><path d="M0 290 L200 290 L200 420 L0 420Z" fill="#fde68a"/><path d="M255 232 Q240 300 300 330 Q350 350 380 330" stroke="#3b82f6" stroke-width="10" fill="none" opacity=".35"/>'},
  israel: {slots: null, r: 0}
};
function boardSVG(b, s, w){ const B = BOARDS[b]; let h, slots, r, vbs;
  if (b === 'israel'){ const v = vb('israel'); vbs = v.join(' '); r = v[2] * .045; slots = {}; ['hermon', 'kinneret', 'deadsea', 'negev', 'jerusalem'].forEach(k => slots[k] = W.pts[k]);
    h = '<svg class="map" viewBox="' + vbs + '" data-vbw="' + v[2] + '"><rect class="water" x="' + v[0] + '" y="' + v[1] + '" width="' + v[2] + '" height="' + v[3] + '"/>' + ['EGY', 'JOR', 'LBN', 'SYR', 'SAU'].map(k => '<path class="oth" d="' + W.det[k] + '"/>').join('') + '<path class="cty" d="' + W.det.ISR + '"/><path class="cty ilx" d="' + W.det.PSX + '"/>' + israelWater(); }
  else { vbs = B.vb; slots = B.slots; r = B.r; h = '<svg viewBox="' + vbs + '">' + B.draw(); }
  for (const k in slots){ const [x, y] = slots[k]; const cl = w.slot === k ? (w.ok ? 'right' : 'wrong') : ''; h += '<circle class="slot ' + cl + '" data-slot="' + k + '" cx="' + x + '" cy="' + y + '" r="' + r + '" stroke-width="' + (b === 'israel' ? r * .12 : 3) + '"/>';
    if (w.slot === k) h += '<text x="' + x + '" y="' + (y + r * .38) + '" font-size="' + (r * 1.1) + '" text-anchor="middle">' + s.token + '</text>';
    if (b === 'compass') h += '<text class="lbl" style="font-size:26px" x="' + x + '" y="' + (y + (k === 'n' ? -54 : k === 's' ? 76 : 8)) + '" ' + (k === 'e' ? 'dx="96"' : k === 'w' ? 'dx="-96"' : '') + '>' + G('pl_' + k).t + '</text>'; }
  return h + '</svg>'; }
function israelWater(){ const p = W.pts, v = vb('israel'), k = v[2] * .012; return '<ellipse cx="' + p.kinneret[0] + '" cy="' + p.kinneret[1] + '" rx="' + k * .9 + '" ry="' + k * 1.4 + '" fill="#60a5fa"/><ellipse cx="' + p.deadsea[0] + '" cy="' + p.deadsea[1] + '" rx="' + k * .8 + '" ry="' + k * 2.6 + '" fill="#60a5fa"/><path d="M' + p.jordanN.join(' ') + ' L' + p.kinneret.join(' ') + ' L' + p.jordanS.join(' ') + '" stroke="#3b82f6" stroke-width="' + k * .35 + '" fill="none"/>'; }
function wirePlace(l, s, x){ const svg = $('#vis svg');
  const drop = k => { if (!k || V.w.ok) return; V.w.slot = k; if (k === s.ok){ V.w.ok = true; V.w.msg = ['good', s.why.t]; stepDone(l, x); V.silent = true; render(); say(s.why.a); }
    else { V.w.tries++; const f = s.fb[k]; const uh = V.w.tries >= 2 || !f; V.w.msg = uh ? ['hint', s.hint.t] : ['bad', f.t]; V.silent = true; render(); say(uh ? s.hint.a : f.a); } };
  svg.querySelectorAll('.slot').forEach(c => c.addEventListener('click', () => drop(c.dataset.slot)));
  const tok = $('#tok'); if (!tok) return; let g = null;
  tok.addEventListener('pointerdown', e => { e.preventDefault(); g = tok.cloneNode(true); g.classList.add('drag'); SR.appendChild(g); mv(e); tok.style.opacity = .3; try { tok.setPointerCapture(e.pointerId); } catch(_){} });
  const mv = e => { if (!g) return; g.style.left = (e.clientX - 42) + 'px'; g.style.top = (e.clientY - 42) + 'px'; };
  tok.addEventListener('pointermove', mv);
  tok.addEventListener('pointerup', e => { if (!g) return; g.remove(); g = null; tok.style.opacity = 1; let best = null, bd = 1e9;
    svg.querySelectorAll('.slot').forEach(c => { const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.hypot(cx - e.clientX, cy - e.clientY); if (d < Math.max(60, r.width) && d < bd){ bd = d; best = c.dataset.slot; } });
    drop(best); }); }
// ---------- scenes ----------
function worldInner(cls){ return W.other.map(f => '<path class="' + (f.a3 === 'PSX' ? 'cty ilx' : 'oth') + '" d="' + f.d + '"/>').join('') + W.countries.map(c => '<path class="cty ' + (cls ? cls(c) : '') + '" d="' + c.d + '"/>').join(''); }
function sceneSVG(id, cfg){ const Wd = W.W, Hd = W.H;
  if (id === 'globe' || id === 'flatten'){ const g = '<defs><clipPath id="gc"><circle cx="0" cy="0" r="300"/></clipPath><radialGradient id="gs" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient></defs>' +
      '<g clip-path="url(#gc)"><rect x="-300" y="-300" width="600" height="600" class="water"/><g transform="translate(-300,-' + (Hd / 2) + ')"><g class="sw-anim">' + '<g>' + worldInner() + '</g><g transform="translate(' + Wd + ',0)">' + worldInner() + '</g></g></g></g><circle r="300" fill="url(#gs)"/><circle r="300" fill="none" stroke="#0369a1" stroke-width="6"/>';
    if (id === 'globe') return '<svg viewBox="-420 -330 840 660"><rect x="-420" y="-330" width="840" height="660" fill="#0b1e3f"/>' + stars() + g + '</svg>';
    return '<svg viewBox="0 0 2200 1100"><rect width="2200" height="1100" fill="#f0f9ff"/><g transform="translate(1800,420) scale(.9)">' + g + '</g><text x="1800" y="860" class="lbl" style="font-size:70px">גלובוס</text><path d="M1440 420 L1250 420" stroke="#0ea5e9" stroke-width="16" marker-end="url(#ar)"/><defs><marker id="ar" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill="#0ea5e9"/></marker></defs>' +
      '<g class="ctl" style="animation-delay:1.5s" transform="translate(20,220) scale(.6)"><rect width="' + Wd + '" height="' + Hd + '" class="water"/>' + worldInner() + '</g><text x="620" y="920" class="lbl ctl" style="font-size:70px;animation-delay:1.5s">מפה</text></svg>'; }
  if (id === 'what'){ const em = ['⛰️', '🌊', '🏙️', '🏜️', '🗺️', '🌋', '🏝️', '🧭']; return '<svg viewBox="0 0 600 420"><rect width="600" height="420" fill="#ecfeff"/><text x="300" y="250" font-size="140" text-anchor="middle" class="pop">🌍</text>' + em.map((e, i) => { const a = i / em.length * 6.283, x = 300 + Math.cos(a) * 220, y = 210 + Math.sin(a) * 160; return '<text class="pop" style="animation-delay:' + (0.5 + i * .4) + 's" x="' + x + '" y="' + (y + 20) + '" font-size="54" text-anchor="middle">' + e + '</text>'; }).join('') + '</svg>'; }
  if (id === 'compass') return '<svg viewBox="0 0 600 420"><rect width="600" height="420" fill="#f0f9ff"/><g class="sun"><text x="300" y="80" font-size="50" text-anchor="middle">☀️</text></g><circle cx="300" cy="240" r="110" fill="#fff" stroke="#94a3b8" stroke-width="4"/><path d="M300 140 L322 240 L300 340 L278 240Z" fill="#ef4444"/><path d="M300 240 L322 240 L300 340 L278 240Z" fill="#94a3b8"/><path d="M200 240 L300 220 L400 240 L300 260Z" fill="#cbd5e1" opacity=".8"/>' +
    [['צפון', 300, 125], ['דרום', 300, 378], ['מזרח', 470, 248], ['מערב', 130, 248]].map(([t, x, y], i) => '<text class="lbl pop" style="font-size:30px;animation-delay:' + (i * .7) + 's" x="' + x + '" y="' + y + '">' + t + '</text>').join('') + '</svg>';
  if (id === 'landwater') return '<div>' + '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '"><rect width="' + Wd + '" height="' + Hd + '" class="water"><animate attributeName="fill" values="#bfdbfe;#60a5fa;#bfdbfe" dur="2.4s" repeatCount="3"/></rect>' + worldInner() + '</svg><div style="padding:10px 14px"><div style="background:#d9f99d;border-radius:10px;height:34px;overflow:hidden"><div class="fill71" style="background:#3b82f6;height:100%;color:#fff;font-weight:800;padding:4px 10px">💧 71% מים</div></div></div></div>';
  if (id === 'oceans'){ let h = '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" class="map" data-vbw="' + Wd + '"><rect width="' + Wd + '" height="' + Hd + '" class="water"/>' + worldInner(); let i = 0; for (const k in W.oceans){ const p = W.oceans[k][0]; h += '<text class="lbl lblb ctl" style="animation-delay:' + (i++ * 1.3) + 's" x="' + p[0] + '" y="' + p[1] + '">' + esc(G('oc_' + k).t) + '</text>'; } return h + '</svg>'; }
  if (id === 'continents'){ const col = {asia: '#fca5a5', europe: '#c4b5fd', africa: '#fcd34d', namer: '#86efac', samer: '#5eead4', oceania: '#f9a8d4', antarctica: '#e0f2fe'};
    let h = '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" class="map" data-vbw="' + Wd + '"><style>' + CONTS.map((k, i) => '.c-' + k + '{animation:cfill' + i + ' 1s ' + (i * 1.1) + 's both}@keyframes cfill' + i + '{from{fill:#d9f99d}to{fill:' + col[k] + '}}').join('') + '</style><rect width="' + Wd + '" height="' + Hd + '" class="water"/>';
    h += W.other.map(f => '<path class="' + (f.cont === 'antarctica' ? 'cty c-antarctica' : 'oth') + '" d="' + f.d + '"/>').join('') + W.countries.map(c => '<path class="cty c-' + c.cont + '" d="' + c.d + '"/>').join('');
    CONTS.forEach((k, i) => { const p = W.clab[k]; h += '<text class="lbl lblb ctl" style="animation-delay:' + (i * 1.1) + 's" x="' + p[0] + '" y="' + p[1] + '">' + esc(G('ct_' + k).t) + '</text>'; }); return h + '</svg>'; }
  if (id === 'region'){ const ids = cfg.ids || []; return mapSVG({region: cfg.region, ids, extra: () => ids.map((i, n) => { const c = W.byId[i]; return '<text class="lbl ctl" style="animation-delay:' + (n * .8) + 's" x="' + c.c[0] + '" y="' + c.c[1] + '">' + esc(nameTxt(i)) + '</text>'; }).join('')}); }
  if (id === 'israel'){ const v = vb('israel'), p = W.pts, k = v[2]; const lm = [['hermon', '🏔️'], ['kinneret', '💧'], ['jerusalem', '🕍'], ['deadsea', '🧂'], ['negev', '🐪'], ['eilat', '🐠'], ['telaviv', '🏙️']];
    return '<svg class="map" viewBox="' + v.join(' ') + '" data-vbw="' + k + '"><rect class="water" x="' + v[0] + '" y="' + v[1] + '" width="' + v[2] + '" height="' + v[3] + '"/>' + ['EGY', 'JOR', 'LBN', 'SYR', 'SAU'].map(a => '<path class="oth" d="' + W.det[a] + '"/>').join('') + '<path class="cty" d="' + W.det.ISR + '"/><path class="cty ilx" d="' + W.det.PSX + '"/>' + israelWater() +
      lm.map(([n, e], i) => '<text class="pop" style="animation-delay:' + (i * .9) + 's" x="' + p[n][0] + '" y="' + (p[n][1] + k * .02) + '" font-size="' + (k * .07) + '" text-anchor="middle">' + e + '</text>').join('') + '</svg>'; }
  if (id === 'landform') return landform(cfg.f);
  if (id === 'landscape') return boardSVG('landscape', {token: ''}, {});
  return '<svg viewBox="0 0 600 420"></svg>'; }
function stars(){ let h = ''; for (let i = 0; i < 60; i++){ const x = (i * 137) % 840 - 420, y = (i * 89) % 660 - 330; h += '<circle cx="' + x + '" cy="' + y + '" r="' + (1 + i % 3) + '" fill="#fff" opacity=".7"/>'; } return h; }
function landform(f){ const sky = '<rect width="600" height="420" fill="#e0f2fe"/>', grass = '<rect y="300" width="600" height="120" fill="#86efac"/>', sun = '<circle class="bob" cx="520" cy="70" r="34" fill="#facc15"/>';
  const lab = t => '<text class="lbl" style="font-size:34px" x="300" y="400">' + t + '</text>';
  const A = {
    mountain: sky + sun + grass + '<path class="pop" d="M60 320 L250 70 L440 320Z" fill="#a8a29e"/><path d="M205 130 L250 70 L295 130 L270 120 L250 135 L228 118Z" fill="#fff"/><path class="pop" style="animation-delay:.5s" d="M330 320 L460 150 L590 320Z" fill="#78716c"/>' + lab('הַר ⛰️'),
    valley: sky + sun + '<path d="M0 320 L0 110 L170 60 L260 320Z" fill="#a8a29e"/><path d="M600 320 L600 110 L430 60 L340 320Z" fill="#a8a29e"/><path d="M150 320 Q300 230 450 320Z" fill="#86efac"/>' + grass + '<path class="flow" d="M300 250 Q280 330 310 420" stroke="#3b82f6" stroke-width="16" fill="none"/>' + lab('עֵמֶק 🏞️'),
    river: sky + grass + '<path d="M0 300 L120 120 L240 300Z" fill="#a8a29e"/><path class="flow" d="M120 160 Q160 260 260 300 T470 360 T600 380" stroke="#3b82f6" stroke-width="22" fill="none"/>' + lab('נָהָר 〰️'),
    lake: sky + sun + grass + '<ellipse cx="300" cy="340" rx="200" ry="56" fill="#3b82f6"/><path class="wave" d="M170 335 q20 -10 40 0 t40 0 M330 350 q20 -10 40 0 t40 0" stroke="#bfdbfe" stroke-width="5" fill="none"/>' + lab('אֲגַם 💧'),
    sea: sky + sun + '<rect y="240" width="600" height="180" fill="#2563eb"/><path class="wave" d="M-20 260 q30 -20 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" stroke="#bfdbfe" stroke-width="6" fill="none"/><text class="bob" x="400" y="250" font-size="60">⛵</text>' + lab('יָם 🌊'),
    desert: '<rect width="600" height="420" fill="#fef3c7"/><circle class="bob" cx="500" cy="80" r="44" fill="#f97316"/><path d="M0 300 Q150 220 300 300 T600 290 L600 420 L0 420Z" fill="#fcd34d"/><text class="bob" x="150" y="300" font-size="80">🐪</text><text x="400" y="320" font-size="60">🌵</text>' + lab('מִדְבָּר 🏜️'),
    island: '<rect width="600" height="420" fill="#e0f2fe"/>' + sun + '<rect y="220" width="600" height="200" fill="#3b82f6"/><ellipse class="pop" cx="300" cy="290" rx="130" ry="40" fill="#fde68a"/><text x="270" y="280" font-size="80">🌴</text><path class="wave" d="M40 360 q20 -10 40 0 t40 0 M440 380 q20 -10 40 0 t40 0" stroke="#bfdbfe" stroke-width="5" fill="none"/>' + lab('אִי 🏝️'),
    peninsula: '<rect width="600" height="420" fill="#3b82f6"/><path class="pop" d="M0 0 L600 0 L600 120 L380 120 Q360 260 300 330 Q240 260 220 120 L0 120Z" fill="#86efac"/><text x="300" y="80" text-anchor="middle" font-size="28" class="lbl">יַבָּשָׁה</text><text x="110" y="260" font-size="26" class="lbl">מַיִם</text><text x="490" y="260" font-size="26" class="lbl">מַיִם</text>' + lab('חֲצִי אִי'),
    forest: sky + sun + grass + [60, 140, 220, 300, 380, 460, 540].map((x, i) => '<text class="pop" style="animation-delay:' + (i * .2) + 's" x="' + x + '" y="' + (300 + (i % 2) * 30) + '" font-size="80" text-anchor="middle">🌲</text>').join('') + lab('יַעַר 🌲'),
    plain: sky + sun + '<rect y="200" width="600" height="220" fill="#bef264"/>' + [0, 1, 2, 3, 4].map(i => '<rect y="' + (220 + i * 30) + '" width="600" height="12" fill="#a3e635"/>').join('') + '<text x="440" y="250" font-size="60">🚜</text>' + lab('מִישׁוֹר 🌾')};
  return '<svg viewBox="0 0 600 420">' + (A[f] || sky) + '</svg>'; }
// ---------- practice ----------
const I_PRAC = '<b class="ih">איך בוחרים את השאלות? 🎯</b><p>בתרגול מופיעות רק מדינות שכבר פגשת בשיעורים.</p><p>קודם באות מדינות ש<b>הגיע הזמן שלהן</b>: כאלה שטעית בהן, או שעבר מספיק זמן מאז שענית נכון. מדינה שקשה לך תחזור יותר, ומדינה שאת יודעת טוב תחזור לאט יותר.</p><p>כל סבב: 10 שאלות.</p>';
function buildRound(){ const now = Date.now(); let pool = poolAll().filter(i => (P().ctry[i] || {}).seen);
  pool.sort((a, b) => { const A = P().ctry[a], B = P().ctry[b]; const da = A.due <= now ? 0 : 1, db = B.due <= now ? 0 : 1; return da - db || A.s - B.s || A.due - B.due || Math.random() - .5; });
  const qs = pool.slice(0, 10); for (let i = qs.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
  return qs.map((id, n) => { const c = W.byId[id]; const big = c.area > 400 || !isY(); const t = (isY() ? (big && n % 2 === 0) : n % 2 === 0) ? 'find' : 'name'; return {id, t}; }); }
function viewPractice(){ if (!V.round){ V.round = buildRound(); V.qi = 0; V.score = 0; V.w = {tries: 0}; }
  const R = V.round, y = isY();
  if (R.length < 3){ $('#app').innerHTML = '<div class="top"><button class="btn sm" id="home">🏠</button><h1>' + (y ? 'מִשְׂחַק מַפָּה' : 'תרגול') + '</h1>' + info(I_PRAC) + '</div><div class="card say">' + (y ? 'קֹדֶם נִלְמַד כַּמָּה מְדִינוֹת בַּשִּׁעוּרִים, וְאָז נְשַׂחֵק! 🐰' : 'קודם צריך לפגוש לפחות 3 מדינות בשיעורים, ואז אפשר לתרגל.') + '</div>'; $('#home').onclick = () => { V = {}; go('home'); }; return; }
  if (V.qi >= R.length){ $('#app').innerHTML = '<div class="top"><button class="btn sm" id="home">🏠</button><h1>' + (y ? 'כָּל הַכָּבוֹד!' : 'סיימת סבב!') + '</h1></div><div class="card why"><div class="we">🏆</div><h2>' + V.score + '/' + R.length + '</h2><p class="say">' + esc(G(y ? 'roundY' : 'roundR').t) + '</p><div class="row" style="justify-content:center"><button class="btn pri" id="again">' + (y ? 'עוֹד סִבּוּב' : 'עוד סבב') + '</button><button class="btn" id="mm">🗺️</button></div></div>';
    say(G(y ? 'roundY' : 'roundR').a); $('#home').onclick = () => { V = {}; go('home'); }; $('#again').onclick = () => { V = {}; render(); }; $('#mm').onclick = () => { V = {}; go('mymap'); }; return; }
  const q = R[V.qi], c = W.byId[q.id], reg = c.tiny ? 'focus:' + q.id : regionFor(c), w = V.w;
  let vis, pan;
  if (q.t === 'find'){ const cls = id => w.ok && id === q.id ? 'right' : w.bad === id ? 'wrong' : (w.tries >= 2 && id === q.id && !w.ok) ? 'hint' : '';
    vis = mapSVG({region: reg, cls, extra: () => w.ok ? '<text class="lbl" x="' + c.c[0] + '" y="' + c.c[1] + '">' + esc(nameTxt(q.id)) + '</text>' : ''}); pan = '<div class="say">' + esc(G(y ? 'yfind' : 'pfind').t) + ' <b style="font-size:30px">' + esc(nameTxt(q.id)) + '</b> ' + (y ? '' : flag(q.id)) + '</div>'; }
  else { if (!q.opts){ const near = W.countries.filter(x => x.id !== q.id && (y ? CT.yael.set.includes(x.id) : x.cont === c.cont)).map(x => x.id); const o = [q.id]; while (o.length < 3 && near.length){ const k = near.splice(Math.floor(Math.random() * near.length), 1)[0]; o.push(k); } q.opts = o.sort(() => Math.random() - .5); }
    vis = mapSVG({region: reg, ids: [q.id]});
    pan = '<div class="say">' + esc(G(y ? 'ypic' : 'pname').t) + '</div><div class="opts n' + q.opts.length + '">' + q.opts.map(o => '<button class="opt ' + (w.pick === o ? (o === q.id ? 'right' : 'wrong') : (w.ok && o === q.id ? 'right' : '')) + '" data-o="' + o + '"><span class="oe">' + (y ? (CT.ycue[o] || flag(o)) : flag(o)) + '</span>' + (y ? '' : esc(nm(o).n)) + '</button>').join('') + '</div>'; }
  if (w.msg) pan += '<div class="fb ' + w.msg[0] + '">' + esc(w.msg[1]) + '</div>';
  $('#app').innerHTML = '<div class="top"><button class="btn sm" id="home">🏠</button><div class="prog"><i style="width:' + Math.round(100 * V.qi / R.length) + '%"></i></div><b>' + (V.qi + 1) + '/' + R.length + '</b>' + info(I_PRAC) + '</div><div class="stage"><div class="vis" id="vis">' + vis + '</div><div class="panel">' + pan +
    '<div class="row"><button class="btn" id="rep">🔊</button><span style="flex:1"></span><button class="btn pri" id="next" ' + (w.ok ? '' : 'disabled') + '>←</button></div></div></div>';
  fixMap();
  const prompt = () => q.t === 'find' ? say([G(y ? 'yfind' : 'pfind').a, nm(q.id).a]) : say(y ? [nm(q.id).a, G('ypic').a] : G('pname').a);
  $('#home').onclick = () => { V = {}; go('home'); }; $('#rep').onclick = prompt; $('#next').onclick = () => { V.qi++; V.w = {tries: 0}; render(); };
  const right = () => { w.bad = null; if (w.tries === 0) V.score++; grade(q.id, w.tries === 0); w.ok = true; w.msg = ['good', G('great').t + ' ' + nameTxt(q.id) + (y ? '' : ' ' + flag(q.id))]; V.silent = 1; render(); say(y && CT.gen['ycue_' + q.id] ? [G('great').a, CT.gen['ycue_' + q.id].a] : [G('great').a, nm(q.id).a]); };
  if (!w.ok && q.t === 'find') $('#vis svg').addEventListener('click', e => { const hit = hitAt(e, q.id); if (!hit) return; if (hit === q.id) return right();
    w.tries++; w.bad = hit; const tg = c, h = W.byId[hit], near = tg.nb.includes(hit), dk = dirKey(h.c, tg.c); w.msg = ['bad', 'זאת ' + nameTxt(hit) + '. ' + (near ? G('near').t + ' ' : '') + G(dk).t]; if (w.tries === 1) grade(q.id, false); V.silent = 1; render(); say([nm(hit).a, near ? G('near').a : null, G(dk).a]); });
  if (!w.ok && q.t === 'name') SR.querySelectorAll('.opt').forEach(b => b.onclick = () => { const o = b.dataset.o; if (o === q.id) { w.pick = o; return right(); } w.tries++; w.pick = o; if (w.tries === 1) grade(q.id, false); w.msg = ['bad', 'זאת ' + nameTxt(o) + '. ' + G('tryagain').t]; V.silent = 1; render(); say([nm(o).a, G('tryagain').a]); });
  if (!V.silent) prompt(); V.silent = 0; }
// ---------- my map ----------
const I_MM = '<b class="ih">המפה שלי 🗺️</b><p><b style="color:#16a34a">ירוק</b> = מוכרת (3 נקודות). <b style="color:#ca8a04">צהוב</b> = בדרך (1–2 נקודות). <b style="color:#ea580c">כתום</b> = פגשת אבל עוד אין נקודות. <b style="color:#64748b">אפור</b> = עוד לא למדת.</p><p>המספר למעלה סופר מדינות ירוקות מתוך כל המדינות (193 החברות באו״ם ועוד הוותיקן). געי במדינה כדי לשמוע את השם שלה.</p>';
function viewMyMap(){ const y = isY(), c = counts(), set = poolAll();
  const cls = id => { if (!set.includes(id)) return 'm-none'; const r = P().ctry[id]; if (!r || !r.seen) return 'm-none'; return r.s >= 3 ? 'm-mast' : r.s >= 1 ? 'm-lrn' : 'm-seen'; };
  const reg = V.mmr || 'world';
  $('#app').innerHTML = '<div class="top"><button class="btn sm" id="home">🏠</button><h1>' + (y ? 'הַמַּפָּה שֶׁלִּי' : 'המפה שלי') + ' <span class="count">' + c.m + '/' + c.n + '</span></h1>' + info(I_MM) + '</div><div class="row" style="margin-bottom:8px">' +
    ['world', 'europe', 'asia', 'africa', 'namer', 'carib', 'samer', 'oceania', 'mideast'].map(r => '<button class="btn sm' + (r === reg ? ' pri' : '') + '" data-r="' + r + '">' + ({world: '🌍', europe: 'אירופה', asia: 'אסיה', africa: 'אפריקה', namer: 'צפון אמריקה', carib: 'מרכז אמריקה', samer: 'דרום אמריקה', oceania: 'אוקיאניה', mideast: 'ישראל'})[r] + '</button>').join('') + '</div>' +
    '<div class="vis" id="vis">' + mapSVG({region: reg, cls}) + '</div><div class="legend" style="margin-top:8px"><span><i style="background:#22c55e"></i>מוכרת ' + c.m + '</span><span><i style="background:#facc15"></i>בדרך</span><span><i style="background:#fdba74"></i>פגשתי</span><span><i style="background:#e2e8f0"></i>עוד לא</span><span id="mmn" style="font-weight:800"></span></div>';
  fixMap(); $('#home').onclick = () => go('home');
  SR.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { V.mmr = b.dataset.r; render(); });
  $('#vis svg').addEventListener('click', e => { const id = e.target.dataset && e.target.dataset.c; if (!id) return; $('#mmn').textContent = flag(id) + ' ' + nameTxt(id); say(nm(id).a); });
  if (!V.mmsaid){ V.mmsaid = 1; say(G('mymap').a); } }
// ---------- parent area ----------
function viewParent(){ if (!V.gate && !cfg.noGate){ const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    $('#app').innerHTML = '<div class="top"><button class="btn sm" id="home">🏠</button><h1>🔒 אזור הורים</h1></div><div class="card"><p class="say">כמה זה ' + a + ' × ' + b + '?</p><input id="ans" inputmode="numeric" style="font-size:26px;width:140px;padding:8px;border-radius:12px;border:2px solid #cbd5e1"> <button class="btn pri" id="go">כניסה</button></div>';
    $('#home').onclick = () => go('home'); $('#go').onclick = () => { if (+$('#ans').value === a * b){ V.gate = 1; render(); } else $('#ans').value = ''; }; return; }
  const pr = S.cur, d = D(), c = counts();
  let h = '<div class="top"><button class="btn sm" id="home">🏠</button><h1>⚙️ אזור הורים – ' + (pr === 'roni' ? 'רוני' : 'יעל') + '</h1>' + info('<b class="ih">אזור הורים</b><p>הגדרות הגיאוגרפיה של האפליקציה הזאת. ההתקדמות נשמרת במכשיר, בתוך השמירה של האפליקציה הזאת.</p><p>"פתח הכל" מאפשר לדלג לכל שיעור בלי למחוק התקדמות.</p>') + '</div>';
  h += '<div class="card">' +
    '<p>שיעורים שהושלמו: ' + d.lessons.filter(l => lstate(l) === 'done').length + '/' + d.lessons.length + ' · מדינות מוכרות: ' + c.m + '/' + c.n + ' · פגשה: ' + c.seen + '</p>' +
    '<div class="row"><label style="font-size:18px"><input type="checkbox" id="ua" ' + (P().unlockAll ? 'checked' : '') + ' style="width:24px;height:24px"> פתח את כל השיעורים</label></div>' +
    '<div class="row" style="margin-top:8px"><button class="btn sm" id="rmap">איפוס המפה והתרגול</button><button class="btn sm" id="rall" style="background:#fee2e2">איפוס כל ההתקדמות של ' + (pr === 'roni' ? 'רוני' : 'יעל') + '</button></div></div>';
  h += '<div class="card" style="margin-top:12px"><b>איפוס שיעור בודד</b><table class="ptable">' + d.lessons.map(l => '<tr><td>' + l.emoji + ' ' + esc(l.title) + '</td><td>' + ({done: '✅', prog: '…', new: ''})[lstate(l)] + '</td><td><button class="btn sm" data-rl="' + l.id + '">איפוס</button></td></tr>').join('') + '</table></div>';
  $('#app').innerHTML = h; $('#home').onclick = () => go('home');

  $('#ua').onchange = e => { P().unlockAll = e.target.checked; save(); };
  $('#rmap').onclick = () => { if (confirm('לאפס את המפה והתרגול?')){ P().ctry = {}; save(); render(); } };
  $('#rall').onclick = () => { if (confirm('לאפס את כל ההתקדמות של הפרופיל הזה?')){ const st = P(); Object.keys(st).forEach(k => { if (k !== 'mig') delete st[k]; }); st.lessons = {}; st.ctry = {}; save(); render(); } };
  SR.querySelectorAll('[data-rl]').forEach(b => b.onclick = () => { delete P().lessons[b.dataset.rl]; save(); render(); }); }
// ---------- mount ----------
let BOOTED = null;
function stop(){ AU.tok++; try { au().pause(); } catch(e){} if (window.speechSynthesis) speechSynthesis.cancel(); hideInfo(); }
async function mount(host, sub){
  HOST = host; SR = host.shadowRoot || host.attachShadow({mode: 'open'});
  if (!SR.querySelector('#app')){ SR.innerHTML = '<style>' + CSS + '</style><div id="app"><p style="text-align:center;font-size:24px">טוֹעֵן… 🌍</p></div>'; popEl = null; wireInfo(); }
  if (!BOOTED){ BOOTED = Promise.all([fetch(cfg.base + 'world.json').then(r => r.json()), fetch(cfg.base + 'content-' + cfg.profile + '.json').then(r => r.json())]).then(([w, c]) => {
      W = w; CT = c; W.byId = {}; W.countries.forEach(x => W.byId[x.id] = x); idx(CT); Object.values(CT.names).forEach(n => TXT[n.a] = n.n); }); addEventListener('resize', () => SR && fixMap()); }
  load(); await BOOTED; V = {}; if (sub === 'parent') V.gate = 1; ROUTE = sub || 'home'; render(); }
const CSS = "*{box-sizing:border-box}:host{display:block}\n#app{font-family:inherit;background:linear-gradient(170deg,#e0f2fe,#f0fdf4 60%,#fefce8);color:#1e293b;direction:rtl;-webkit-tap-highlight-color:transparent}\n#app.y{background:linear-gradient(170deg,#fff1eb,#ffe4d6 55%,#fff7ed);color:#4a2c22}\n#app{max-width:1180px;margin:0 auto;padding:12px 16px 40px;min-height:100vh;border-radius:0}\nbutton{font-family:inherit}\n.top{display:flex;align-items:center;gap:10px;margin-bottom:10px}\n.top h1{font-size:26px;margin:0;flex:1}\n.btn{border:none;border-radius:16px;padding:10px 18px;font-size:18px;font-weight:700;cursor:pointer;background:#fff;color:#0f172a;box-shadow:0 2px 6px #0002;min-height:48px}\n.btn.pri{background:#0ea5e9;color:#fff}.y .btn.pri{background:#fb7185}\n.btn.ok{background:#22c55e;color:#fff}.btn:disabled{opacity:.45;cursor:default}\n.btn.sm{font-size:15px;padding:6px 12px;min-height:38px}\n.card{background:#fff;border-radius:22px;box-shadow:0 4px 14px #0f172a14;padding:16px}\n.pick{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:30px}\n.prof{border:4px solid transparent;border-radius:28px;padding:30px 10px;font-size:34px;font-weight:800;cursor:pointer;background:#fff;display:flex;flex-direction:column;align-items:center;gap:10px}\n.prof .av{font-size:96px;line-height:1}.prof.r{border-color:#7dd3fc}.prof.yy{border-color:#fdba74;background:#fff7ed}\n.hero{text-align:center}.hero h1{font-size:40px;margin:10px 0 0}\n.tiles{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:12px 0}\n.tile{display:flex;align-items:center;gap:14px;border:3px solid #bae6fd;border-radius:22px;background:#fff;padding:14px;cursor:pointer;font-size:22px;font-weight:800;text-align:start}\n.y .tile{border-color:#fecdd3}.tile .ic{font-size:48px}.tile small{display:block;font-size:15px;font-weight:600;color:#475569}\n.unit{margin:18px 0 6px;font-size:22px;display:flex;align-items:center;gap:8px}\n.lgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}\n@media (max-width:900px){.lgrid{grid-template-columns:repeat(3,1fr)}}@media (max-width:600px){.lgrid{grid-template-columns:1fr 1fr}.tiles{grid-template-columns:1fr}}\n.lc{border:3px solid #e2e8f0;border-radius:18px;background:#fff;padding:10px 8px;cursor:pointer;text-align:center;font-weight:700;font-size:17px;min-height:110px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}\n.lc .e{font-size:34px}.lc small{font-weight:500;font-size:12px;color:#64748b;display:block;overflow:hidden;max-height:32px}\n.lc.done{border-color:#86efac;background:#f0fdf4}.lc.prog{border-color:#fde047}.lc.lock{opacity:.5;cursor:default}\n.y .lgrid{grid-template-columns:repeat(3,1fr)}.y .lc{min-height:150px;font-size:22px}.y .lc .e{font-size:60px}\n.stage{display:grid;grid-template-columns:1.35fr 1fr;gap:14px;align-items:start}\n@media (orientation:portrait),(max-width:900px){.stage{grid-template-columns:1fr}}\n.vis{background:#fff;border-radius:22px;box-shadow:0 4px 14px #0f172a14;overflow:hidden;position:relative}\n.vis svg{display:block;width:100%;height:auto;max-height:62vh;touch-action:manipulation}\n.panel{display:flex;flex-direction:column;gap:10px}\n.say{font-size:21px;line-height:1.6}.y .say{font-size:24px}\n.prog{height:10px;background:#e2e8f0;border-radius:6px;overflow:hidden;flex:1}.prog i{display:block;height:100%;background:#0ea5e9}.y .prog i{background:#fb7185}\n.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}\n.fb{border-radius:16px;padding:10px 14px;font-size:19px;line-height:1.5}.fb.good{background:#dcfce7;color:#14532d}.fb.bad{background:#fee2e2;color:#7f1d1d}.fb.hint{background:#fef9c3;color:#713f12}\n.opts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.opts.n2{grid-template-columns:1fr 1fr}.opts.n4{grid-template-columns:1fr 1fr}\n.opt{border:3px solid #e2e8f0;border-radius:18px;background:#fff;padding:12px 6px;font-size:18px;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:96px;justify-content:center}\n.opt .oe{font-size:48px;line-height:1.1}.y .opt{min-height:140px}.y .opt .oe{font-size:80px}\n.opt.right{border-color:#22c55e;background:#f0fdf4}.opt.wrong{border-color:#ef4444;background:#fef2f2;animation:shake .4s}\n@keyframes shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}\n.why{text-align:center}.why .we{font-size:80px}.why h3{margin:4px 0;color:#0369a1}.y .why h3{color:#be123c}\n.lcard{display:flex;align-items:center;gap:14px}.lcard .flag{font-size:78px;line-height:1}.lcard h2{margin:0;font-size:34px}.lcard .cue{font-size:70px}\n/* map */\n.cty{fill:#d9f99d;stroke:#fff;stroke-width:.6;vector-effect:non-scaling-stroke;cursor:pointer;transition:fill .2s}\n.y .cty{fill:#fed7aa}\n.cty:hover{fill:#bef264}.oth{fill:#e5e7eb;stroke:#fff;stroke-width:.5;vector-effect:non-scaling-stroke}\n.ilx{fill:#d9f99d;stroke:#64748b;stroke-dasharray:2 2;stroke-width:.8;vector-effect:non-scaling-stroke}\n.water{fill:#bfdbfe}.hl{fill:#fb923c!important;animation:pulse 1.2s ease-in-out infinite}\n@keyframes pulse{50%{fill:#fdba74}}\n.cty.right,.ct-right .cty{fill:#22c55e!important}.cty.wrong{fill:#f87171!important}.cty.hint{stroke:#f97316;stroke-width:3;animation:pulse 1s infinite}\n.tinyc{fill:#fb923c33;stroke:#ea580c;stroke-width:1.2;stroke-dasharray:3 2;vector-effect:non-scaling-stroke;cursor:pointer}\n.tinyc.right{fill:#22c55e}.tinyc.wrong{fill:#f87171}\n.m-mast{fill:#22c55e}.m-lrn{fill:#facc15}.m-seen{fill:#fdba74}.m-none{fill:#e2e8f0}\n.lbl{font-weight:800;paint-order:stroke;stroke:#fff;stroke-width:3px;fill:#0f172a;pointer-events:none;text-anchor:middle}\n.ctl{animation:ctin .6s both}@keyframes ctin{from{opacity:0}to{opacity:1}}\n.pop{animation:popin .5s both;transform-box:fill-box;transform-origin:center}@keyframes popin{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}\n.slot{fill:#ffffffcc;stroke:#0ea5e9;stroke-width:3;stroke-dasharray:6 4;cursor:pointer}.slot.right{fill:#bbf7d0;stroke:#16a34a}.slot.wrong{fill:#fecaca;stroke:#dc2626}\n.tray{display:flex;align-items:center;gap:10px}.tok{font-size:56px;cursor:grab;touch-action:none;user-select:none;background:#fff;border-radius:50%;width:84px;height:84px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px #0003}\n.tok.drag{position:fixed;z-index:50;pointer-events:none}\n/* info */\n.infowrap{display:inline-flex;position:relative;vertical-align:middle}\n.info-btn{width:34px;height:34px;border-radius:50%;border:2px solid #d97706;background:#fff;color:#b45309;font-weight:900;font-size:19px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;font-family:inherit}\n.info-btn:hover,.infowrap.open .info-btn{background:#f59e0b;color:#fff}\n.info-pop{position:fixed;z-index:1000;width:min(380px,calc(100vw - 16px));background:#fff;border:2px solid #fcd9a6;border-radius:16px;box-shadow:0 10px 30px #0003;padding:14px 16px 12px;text-align:right;direction:rtl;color:#3f2a12;font-size:16px;line-height:1.5}\n.info-pop[hidden]{display:none}.info-pop .info-x{position:absolute;left:8px;top:6px;border:none;background:transparent;font-size:18px;cursor:pointer}\n.info-pop b.ih{display:block;font-size:18px;color:#9a3412;margin-bottom:6px}.info-pop p{margin:6px 0}.info-pop .ismall{font-size:13px;color:#92400e}\n.count{font-size:30px;font-weight:900;color:#15803d}\n.legend{display:flex;gap:12px;flex-wrap:wrap;font-size:15px}.legend i{display:inline-block;width:14px;height:14px;border-radius:4px;margin-inline-end:4px;vertical-align:middle}\n.ptable{width:100%;border-collapse:collapse;font-size:15px}.ptable td{padding:5px;border-bottom:1px solid #e2e8f0}\n.rab{font-size:64px}\n.sw-anim{animation:spin 18s linear infinite}@keyframes spin{from{transform:translateX(0)}to{transform:translateX(-2000px)}}\n.sun{animation:sunarc 6s ease-in-out infinite}@keyframes sunarc{0%{transform:translate(170px,20px)}50%{transform:translate(0,-60px)}100%{transform:translate(-170px,20px)}}\n.flow{stroke-dasharray:14 10;animation:flow 1.2s linear infinite}@keyframes flow{to{stroke-dashoffset:-48}}\n.wave{animation:wave 2.4s ease-in-out infinite}@keyframes wave{50%{transform:translateX(-14px)}}\n.bob{animation:bob 2.4s ease-in-out infinite;transform-box:fill-box}@keyframes bob{50%{transform:translateY(-6px)}}\n.fill71{animation:fill71 2.5s 1s both}@keyframes fill71{from{width:0}to{width:71%}}\n.rab svg{width:70px;height:auto;display:block}.btn,.opt,.lc,.tile{font-family:inherit}\n";
const api = {mount, stop, get V(){ return V; }, set V(v){ V = v; }, get S(){ return S; }, get W(){ return W; }, get CT(){ return CT; }, render, save, go, get root(){ return SR; }};
return api;
};
