// =========================================================================
// Study Hub 同期（sync.js）v1.0.2  2026-12-09（v1.0.2：iPhone で「同期中…」のまま止まるのを直す。保存場所(IndexedDB)が返事をしないときは待たない・全体に時間切れ・どこで止まったかを表示 ／ v1.0.1：始める前の控えは端末の中に保存）
// -------------------------------------------------------------------------
// 端末どうしで「学習の記録」を合わせる部品。Aki さんの Google ドライブ（Apps Script）を仲立ちにする。
//  ・初期はオフ。ホームの ⚙ で URL と合言葉コードを入れた端末だけが通信する。
//  ・ローカルファースト：画面はいつも端末の記録（localStorage）で動く。通信できなくても今までどおり。
//  ・「新しい方で全部上書き」はしない。語ごと・本文ごと・日ごと・端末ごとに合わせる。
//      語ごと   … 土台の記録（stats・仕分け・100語）を「単語の見出し」で対応づける（端末ごとに id が違うため）
//      本文ごと … 長文の記録を「本文の英語から作った指紋」で対応づける（本文そのものは送らない）
//      日ごと   … 学習時間・回数は「端末ごとの持ち分」で持ち、足し算して見せる（二重に数えない）
//  ・送るのは記録だけ。教材（単語の例文・本文・訳・画像）は送らない。
//  ・各アプリの保存キー・形式は変えない。この部品の新しいキーは「tsubasa-common:v1:sync:*」と
//    「tsubasa-common:v1:studytime:anaume-others」、IndexedDB「tsubasa-sync」だけ。
//  ・書きもどし（ほかの端末の分を端末の記録に入れる）はホームでだけ行う。アプリの画面では送るだけ。
//    そのアプリがほかのタブで開いているあいだは、そのアプリの記録には書きもどさない。
// 読みこみ方：ホームは core.js が読みこむ。土台・長文は <script src="sync.js" data-app="eigo|chobun">
// =========================================================================
(function () {
  'use strict';
  if (window.TsubasaSync) return;

  const VERSION = '1.0.2';
  const CP = 'tsubasa-common:v1:';
  const CONF_KEY = CP + 'sync:conf';
  const STATE_KEY = CP + 'sync:state';           // 最後に合わせた時刻・結果（表示用）
  const ALIVE = CP + 'sync:alive:';
  const RELOAD_KEY = CP + 'sync:reloaded';       // sessionStorage
  const ANAUME_OTHERS = CP + 'studytime:anaume-others';
  const E = 'dokugaku-eigo:v1:', C = 'dokugaku-chobun:v1:';
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const PROFILES = { aki: 'Aki用', son: '息子用' };
  const LIM = Object.assign({ idb: 4000, fetch: 30000, total: 90000, lock: 120000 }, window.__tsyncLimits || {});   // 待つ時間の上限（ミリ秒）
  const META_KEY = CP + 'sync:meta:';            // 日ごとの目印（小さい・正しさに必要なのでこちら）
  const LOCK_KEY = CP + 'sync:lock';
  const BACKUP_LS = CP + 'sync:backup';           // IndexedDB が使えないときの控えの置き場所
  const PUSH_DELAY = 30e3, PUSH_MIN_GAP = 90e3, ALIVE_MS = 60e3, HOME_RESYNC = 60e3;

  const me = document.currentScript;
  const APP = (me && me.dataset && me.dataset.app) || '';   // '' = ホーム

  // ---------------------------------------------------------------------
  // 小さな道具
  // ---------------------------------------------------------------------
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
  const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : (d === undefined ? 0 : d);
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
  function cmpArr(a, b) { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = num(a[i]) - num(b[i]); if (d) return d; } return 0; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } }
  const pad = n => String(n).padStart(2, '0');
  function stamp() { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`; }
  function hhmm(t) { if (!t) return ''; const d = new Date(t); const now = new Date(); const same = d.toDateString() === now.toDateString(); return (same ? '' : `${d.getMonth() + 1}/${d.getDate()} `) + `${d.getHours()}:${pad(d.getMinutes())}`; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  // 土台と同じ見出しの正規化（a.m. と am は別の語のまま）
  function normWord(s) { return String(s || '').normalize('NFKC').replace(/[’‘`]/g, "'").replace(/〜/g, '~').replace(/\s+/g, ' ').trim(); }
  const wordKey = w => normWord(w).toLowerCase();

  // ---------------------------------------------------------------------
  // 設定（端末ごと）
  // ---------------------------------------------------------------------
  function conf() {
    const c = obj(lsJSON(CONF_KEY)) || {};
    if (typeof c.dev !== 'string' || !c.dev) { c.dev = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); lsSet(CONF_KEY, c); }
    return c;
  }
  function setConf(patch) { const c = Object.assign(conf(), patch); lsSet(CONF_KEY, c); return c; }
  function parseCode(code) {
    const m = String(code || '').trim().match(/^SH1\.(aki|son)\.([0-9a-f]{40,128})$/i);
    return m ? { prof: m[1].toLowerCase(), key: m[2].toLowerCase() } : null;
  }
  function cleanUrl(u) {
    u = String(u || '').trim();
    return /^https:\/\/script\.google(usercontent)?\.com\/[^\s]+$/.test(u) ? u : '';
  }

  // ---------------------------------------------------------------------
  // IndexedDB（合わせた時点の目印・控え。localStorage を圧迫しないようにこちらへ）
  // ---------------------------------------------------------------------
  //  iPhone の Safari では、IndexedDB が返事をしないことがある（WebKit の不具合）。そのときは LIM.idb で
  //  あきらめて null を返す（呼ぶ側は「わからない」として安全な方で続ける）。
  const IDB = (() => {
    let dbp = null;
    const withTimeout = (p, d) => Promise.race([p, new Promise(r => setTimeout(() => r(d), LIM.idb))]);
    function open() {
      if (dbp) return dbp;
      dbp = withTimeout(new Promise(res => {
        try {
          const r = indexedDB.open('tsubasa-sync', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('kv');
          r.onsuccess = () => res(r.result);
          r.onerror = () => res(null);
          r.onblocked = () => res(null);
        } catch (e) { res(null); }
      }), null).then(db => { if (!db) dbp = null; return db; });   // だめなら次の回にやり直す
      return dbp;
    }
    async function get(k) {
      const db = await open(); if (!db) return FAIL;   // メモリの写しは閉じると消えるので「読めた」とはしない
      return withTimeout(new Promise(res => { try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(FAIL); } catch (e) { res(FAIL); } }), FAIL);
    }
    async function set(k, v) {
      const db = await open(); if (!db) return false;
      return withTimeout(new Promise(res => { try { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } }), false);
    }
    const FAIL = { __fail: true };
    const ok = v => !(v && v.__fail);
    return { get: async k => { const v = await get(k); return ok(v) ? v : undefined; }, getOrFail: get, set, ok };
  })();

  // ---------------------------------------------------------------------
  // 端末の記録を読む
  // ---------------------------------------------------------------------
  const READ_KEYS = [E + 'words', E + 'stats', E + 'sort', E + 'deck', E + 'grammar', E + 'history',
    C + 'passages', C + 'rec', C + 'unknown', C + 'wrong', C + 'history', CP + 'subjects', CP + 'studytime:anaume'];
  function readLocal() {
    const x = { val: {}, broken: {}, raw: {} };
    for (const k of READ_KEYS) {
      const raw = lsGet(k); x.raw[k] = raw;
      if (raw === null) { x.val[k] = null; continue; }
      try { x.val[k] = JSON.parse(raw); } catch (e) { x.broken[k] = true; x.val[k] = null; }
    }
    // 土台：id → 見出し
    x.idToKey = {}; x.keyToIds = {};
    const words = Array.isArray(x.val[E + 'words']) ? x.val[E + 'words'] : null;
    x.hasWords = !!words;
    if (words) for (const w of words) {
      if (!w || typeof w.id !== 'string' || typeof w.word !== 'string') continue;
      const k = wordKey(w.word); if (!k) continue;
      x.idToKey[w.id] = k; (x.keyToIds[k] = x.keyToIds[k] || []).push(w.id);
    }
    // 長文：本文 id → 指紋（本文の英語から作る。本文そのものは送らない）
    x.pidToKey = {}; x.keyToPid = {};
    const ps = Array.isArray(x.val[C + 'passages']) ? x.val[C + 'passages'] : [];
    for (const p of ps) {
      if (!p || typeof p.id !== 'string' || typeof p.en !== 'string') continue;
      const en = p.en.replace(/\s+/g, ' ').trim();
      const k = 'h' + fnv(en) + '.' + en.length.toString(36);
      x.pidToKey[p.id] = k; if (!x.keyToPid[k]) x.keyToPid[k] = p.id;
    }
    return x;
  }
  const pidKey = (x, id) => x.pidToKey[id] || ('i' + id);       // 組みこみの本文は id がどの端末でも同じ
  const keyPid = (x, k) => k.charAt(0) === 'h' ? (x.keyToPid[k] || null) : k.slice(1);

  // 書きもどし用：保存キーごとの中身（1つのキーを複数の項目で直すので、まとめて最後に保存）
  function root(x, w, key, def) {
    if (!(key in w)) { const v = clone(x.val[key]); w[key] = (v === null || v === undefined) ? def() : v; }
    return w[key];
  }
  function sub(r, name) { if (!obj(r[name])) r[name] = {}; return r[name]; }

  // ---------------------------------------------------------------------
  // 「語ごと・本文ごと」に合わせる項目（key → 記録）
  //   score：どちらの時刻もわからないとき（初めて合わせるとき）に「進んでいる方」を選ぶ物さし
  // ---------------------------------------------------------------------
  const statScore = r => [num(r && r.lastDay, -1), num(r && r.attempts)];
  function byWordRead(x, container) {
    if (!x.hasWords) return null;
    const c = obj(container) || {}, out = {};
    for (const [id, rec] of Object.entries(c)) {
      const k = x.idToKey[id]; if (!k || !rec || typeof rec !== 'object') continue;
      if (!out[k] || cmpArr(this.score(rec), this.score(out[k])) > 0) out[k] = rec;
    }
    return out;
  }
  function byWordWrite(x, w, win, key, subName, def) {
    if (!x.hasWords) return new Set();
    const r = root(x, w, key, def), c = subName ? sub(r, subName) : r, done = new Set();
    for (const [k, v] of Object.entries(win)) {
      const ids = x.keyToIds[k]; if (!ids) continue;
      for (const id of ids) if (canon(c[id]) !== canon(v)) c[id] = clone(v);
      done.add(k);
    }
    return done;
  }
  const MAPS = [
    { id: 'eigo.stats', app: 'eigo', key: E + 'stats', score: statScore,
      read(x) { return byWordRead.call(this, x, x.val[E + 'stats']); },
      write(x, w, win) { return byWordWrite(x, w, win, E + 'stats', null, () => ({})); } },
    { id: 'eigo.sort', app: 'eigo', key: E + 'sort', score: r => [num(r && r.d), r && r.r === 'k' ? 1 : 0],
      read(x) { return byWordRead.call(this, x, (obj(x.val[E + 'sort']) || {}).words); },
      write(x, w, win) { return byWordWrite(x, w, win, E + 'sort', 'words', () => ({ v: 1 })); } },
    { id: 'eigo.deck', app: 'eigo', key: E + 'deck', score: r => [num(r && r.ok) + num(r && r.ng), r && r.s === 'p' ? 1 : 0, num(r && r.a)],
      read(x) { return byWordRead.call(this, x, (obj(x.val[E + 'deck']) || {}).words); },
      write(x, w, win) { return byWordWrite(x, w, win, E + 'deck', 'words', () => ({ v: 1 })); } },
    { id: 'eigo.gitem', app: 'eigo', key: E + 'grammar', score: r => [r && r.done ? 1 : 0, num(r && r.best), r && r.read ? 1 : 0],
      read(x) { const g = obj(x.val[E + 'grammar']); return g ? Object.assign({}, obj(g.items) || {}) : {}; },
      write(x, w, win) { const c = sub(root(x, w, E + 'grammar', () => ({})), 'items'); for (const [k, v] of Object.entries(win)) c[k] = clone(v); return new Set(Object.keys(win)); } },
    { id: 'eigo.gq', app: 'eigo', key: E + 'grammar', score: statScore,
      read(x) { const g = obj(x.val[E + 'grammar']); return g ? Object.assign({}, obj(g.q) || {}) : {}; },
      write(x, w, win) { const c = sub(root(x, w, E + 'grammar', () => ({})), 'q'); for (const [k, v] of Object.entries(win)) c[k] = clone(v); return new Set(Object.keys(win)); } },
    { id: 'chobun.rec', app: 'chobun', key: C + 'rec', score: r => [Array.isArray(r && r.reads) ? r.reads.length : 0, num(r && r.last), r && r.q ? num(r.q.n) : 0],
      read(x) { const out = {}; for (const [id, v] of Object.entries(obj(x.val[C + 'rec']) || {})) if (obj(v)) out[pidKey(x, id)] = v; return out; },
      write(x, w, win) { const c = root(x, w, C + 'rec', () => ({})), done = new Set(); for (const [k, v] of Object.entries(win)) { const id = keyPid(x, k); if (!id) continue; c[id] = clone(v); done.add(k); } return done; } },
    { id: 'chobun.wrong', app: 'chobun', key: C + 'wrong', score: r => [num(r && r.d)],
      read(x) { const out = {}; for (const [k, v] of Object.entries(obj(x.val[C + 'wrong']) || {})) { const i = k.indexOf('|'); if (i < 1 || !obj(v)) continue; out[pidKey(x, k.slice(0, i)) + k.slice(i)] = v; } return out; },
      write(x, w, win) { const c = root(x, w, C + 'wrong', () => ({})), done = new Set(); for (const [k, v] of Object.entries(win)) { const i = k.indexOf('|'); const id = keyPid(x, k.slice(0, i)); if (!id) continue; c[id + k.slice(i)] = clone(v); done.add(k); } return done; } },
    { id: 'chobun.unknown', app: 'chobun', key: C + 'unknown', score: r => [num(r && r.rv), num(r && r.d), num(r && r.ok), r && r.sent ? 1 : 0],
      read(x) {   // 例文（ex）は教材の一部なので送らない
        const out = {}; for (const u of Array.isArray(x.val[C + 'unknown']) ? x.val[C + 'unknown'] : []) { if (!u || typeof u.key !== 'string') continue; const v = Object.assign({}, u); delete v.ex; out[u.key] = v; } return out;
      },
      write(x, w, win) {
        const arr = root(x, w, C + 'unknown', () => []); const list = Array.isArray(arr) ? arr : []; const pos = {};
        list.forEach((u, i) => { if (u && typeof u.key === 'string') pos[u.key] = i; });
        for (const [k, v] of Object.entries(win)) {
          if (k in pos) { const ex = list[pos[k]].ex; list[pos[k]] = Object.assign(clone(v), ex ? { ex } : {}); }
          else list.push(clone(v));
        }
        w[C + 'unknown'] = list; return new Set(Object.keys(win));
      } },
    { id: 'common.subjects', app: 'common', key: CP + 'subjects', score: r => [num(r && r.at)],
      read(x) { const s = obj(x.val[CP + 'subjects']); return s ? { subjects: s } : {}; },
      write(x, w, win) { if (win.subjects) w[CP + 'subjects'] = clone(win.subjects); return new Set(Object.keys(win)); } }
  ];

  // ---------------------------------------------------------------------
  // 「日ごと」に合わせる項目（端末ごとの持ち分を足し算する）
  //   own（この端末の分）＝ 端末の記録 − 前回入れたほかの端末の分（base）
  // ---------------------------------------------------------------------
  const DAYS = [
    { id: 'eigo.history', app: 'eigo', key: E + 'history', nums: ['a', 'n', 'c', 't', 'gs', 'gr', 'gc', 'fl', 'dk'], bools: ['done'], lists: ['ww', 'gw'] },
    { id: 'eigo.sortdays', app: 'eigo', key: E + 'sort', sub: 'days', nums: ['n', 'k', 'l', 'sec', 'extra'] },
    { id: 'eigo.deckdays', app: 'eigo', key: E + 'deck', sub: 'days', nums: ['sec', 'extra', 'n', 'ok', 'skim'] },
    { id: 'chobun.history', app: 'chobun', key: C + 'history', nums: ['t', 'r', 'q', 'qc'] },
    // 穴埋めは本体が IndexedDB で、写し（studytime:anaume）を穴埋め自身が毎回書き直すため、
    // ほかの端末の分は別のキーに入れる（ホームと Log が足して見せる）
    { id: 'anaume.time', app: 'common', key: CP + 'studytime:anaume', sub: 'days', nums: ['t', 'a'], pair: true, othersKey: ANAUME_OTHERS }
  ];
  function daysRead(x, s) {
    const r = obj(x.val[s.key]); if (!r) return {};
    const c = s.sub ? obj(r[s.sub]) || {} : r, out = {};
    for (const [day, e] of Object.entries(c)) {
      if (!DAY_RE.test(day)) continue;
      if (s.pair) { if (Array.isArray(e)) out[day] = { t: num(e[0]), a: num(e[1]) }; continue; }
      if (!obj(e)) continue;
      const d = {};
      for (const f of s.nums) d[f] = num(e[f]);
      for (const f of s.bools || []) d[f] = e[f] === true;
      for (const f of s.lists || []) d[f] = Array.isArray(e[f]) ? e[f].map(id => x.idToKey[id]).filter(Boolean) : [];
      out[day] = d;
    }
    return out;
  }
  function zeroDay(s) { const d = {}; for (const f of s.nums) d[f] = 0; for (const f of s.bools || []) d[f] = false; for (const f of s.lists || []) d[f] = []; return d; }
  function addDay(s, a, b) {
    const d = zeroDay(s);
    for (const f of s.nums) d[f] = num(a && a[f]) + num(b && b[f]);
    for (const f of s.bools || []) d[f] = !!(a && a[f]) || !!(b && b[f]);
    for (const f of s.lists || []) d[f] = [...new Set([].concat(a && Array.isArray(a[f]) ? a[f] : [], b && Array.isArray(b[f]) ? b[f] : []))].slice(0, 500);
    return d;
  }
  const numsEq = (s, a, b) => s.nums.every(f => num(a && a[f]) === num(b && b[f]));
  const isZero = (s, d) => s.nums.every(f => !num(d[f])) && (s.bools || []).every(f => !d[f]) && (s.lists || []).every(f => !d[f].length);

  // ---------------------------------------------------------------------
  // 合わせる（純粋な計算。通信・保存はしない）
  //   x：端末の記録 / meta：前回合わせたときの目印 / rdoc：ドライブの中身 / opt.write：書きもどしてよい項目か
  // ---------------------------------------------------------------------
  function mergeAll(x, meta, rdoc, opt) {
    const now = opt.now || Date.now();
    const c = opt.conf;
    const doc = (obj(rdoc) && rdoc.format === 'tsubasa-sync') ? clone(rdoc) : { format: 'tsubasa-sync', v: 1, prof: c.prof };
    doc.format = 'tsubasa-sync'; doc.v = 1; doc.prof = c.prof;
    doc.maps = obj(doc.maps) || {}; doc.days = obj(doc.days) || {}; doc.devices = obj(doc.devices) || {};
    meta = obj(meta) || {};
    const first = !meta.synced;
    const mapsFirst = first || !!meta.mapsUnknown;   // 語ごとの目印が読めないときも「時刻不明」として比べる
    const nm = { synced: true, maps: {}, base: {} };
    const w = {};                        // 書きもどす保存キー → 中身
    const stat = { got: 0 };
    const canW = app => typeof opt.write === 'function' ? opt.write(app) : !!opt.write;

    for (const s of MAPS) {
      const M = obj(obj(meta.maps) && meta.maps[s.id]) || {};
      const L = x.broken[s.key] ? null : s.read(x);
      const R = obj(doc.maps[s.id]) || {};
      if (L === null) { nm.maps[s.id] = M; continue; }       // 読めない（壊れている・まだ使っていない）ときは触らない
      const out = {}, win = {}, mm = {}, cand = {};
      for (const k of new Set([...Object.keys(L), ...Object.keys(R)])) {
        let lc = null, rc = null;
        if (k in L) {
          const cs = canon(L[k]), h = fnv(cs), m = typeof M[k] === 'string' ? M[k].split('.') : null;
          const t = (m && m[0] === h) ? parseInt(m[1], 36) : (mapsFirst ? 1 : now);
          lc = { t, v: L[k], c: cs, h };
        }
        const rr = R[k];
        if (Array.isArray(rr) && rr.length === 2 && typeof rr[0] === 'number' && rr[1] && typeof rr[1] === 'object') { const cs = canon(rr[1]); rc = { t: rr[0], v: rr[1], c: cs, h: fnv(cs) }; }
        const win1 = pick(lc, rc, s.score);
        out[k] = [win1.t, win1.v];
        if (lc) mm[k] = lc.h + '.' + lc.t.toString(36);
        if (win1 === rc && (!lc || rc.c !== lc.c)) { win[k] = rc.v; cand[k] = rc; }
      }
      doc.maps[s.id] = out;
      if (Object.keys(win).length && canW(s.app)) {
        const done = s.write(x, w, win);
        for (const k of done) { mm[k] = cand[k].h + '.' + cand[k].t.toString(36); stat.got++; }
      }
      nm.maps[s.id] = mm;
    }

    const dev = c.dev;
    for (const s of DAYS) {
      const B = obj(obj(meta.base) && meta.base[s.id]) || {};
      const byDev = obj(doc.days[s.id]) || {};
      if (x.broken[s.key] || (s.lists && s.lists.length && !x.hasWords && x.val[s.key])) { nm.base[s.id] = B; doc.days[s.id] = byDev; continue; }
      const L = daysRead(x, s);
      // ほかの端末の分の合計
      const S = {};
      for (const [d, days] of Object.entries(byDev)) {
        if (d === dev || !obj(days)) continue;
        for (const [day, rec] of Object.entries(days)) if (DAY_RE.test(day) && obj(rec)) S[day] = addDay(s, S[day], rec);
      }
      const own = {}, nb = {};
      const writable = canW(s.app);
      for (const day of new Set([...Object.keys(L), ...Object.keys(S), ...Object.keys(B)])) {
        const l = L[day] || zeroDay(s), b = s.othersKey ? null : B[day];
        // ほかの端末の分は減らさない（ドライブや読みこんだファイルに、前に受け取った端末の分が無くても消さない）
        const o = S[day] ? addDay(s, S[day], null) : zeroDay(s);
        if (b) for (const f of s.nums) o[f] = Math.max(num(o[f]), num(b[f]));
        const d = zeroDay(s);
        for (const f of s.nums) d[f] = Math.max(0, num(l[f]) - num(b && b[f]));
        for (const f of s.bools || []) d[f] = !!l[f];
        for (const f of s.lists || []) d[f] = l[f].slice();
        // 初めて合わせる端末で、記録がほかの端末の分とぴったり同じ日＝前に書き出し・読み込みで写した分 → 自分の分は0
        if (first && !s.othersKey && S[day] && L[day] && numsEq(s, l, o) && s.nums.some(f => num(o[f]) > 0)) for (const f of s.nums) d[f] = 0;
        if (!isZero(s, d)) own[day] = d;
        if (s.othersKey) continue;
        const want = addDay(s, d, o);
        const same = numsEq(s, want, l) && (s.bools || []).every(f => want[f] === l[f]) && (s.lists || []).every(f => want[f].every(k => l[f].includes(k)));
        if (same) { if (S[day] || b) nb[day] = pickNums(s, o); continue; }
        if (writable) { writeDay(x, w, s, day, want, o); nb[day] = pickNums(s, o); stat.got++; }
        else if (b) nb[day] = b;
      }
      if (s.othersKey && writable) {
        const cur = obj(lsJSON(s.othersKey)) || {};
        const days = {};   // ここでも減らさない（前に受け取った分より少なければ前の分）
        for (const [day, v] of Object.entries(obj(cur.days) || {})) if (DAY_RE.test(day) && Array.isArray(v)) days[day] = [num(v[0]), num(v[1])];
        for (const [day, o] of Object.entries(S)) { const p = days[day] || [0, 0]; days[day] = [Math.max(p[0], o.t), Math.max(p[1], o.a)]; }
        if (canon(cur.days || {}) !== canon(days)) { w[s.othersKey] = { v: 1, at: now, days }; }
      }
      byDev[dev] = own;
      doc.days[s.id] = byDev;
      nm.base[s.id] = nb;
    }
    return { doc, meta: nm, writes: w, stat };
  }
  function pickNums(s, o) { const r = {}; for (const f of s.nums) if (num(o[f])) r[f] = num(o[f]); return r; }
  function writeDay(x, w, s, day, want, others) {
    const r = root(x, w, s.key, () => ({}));
    const c = s.sub ? sub(r, s.sub) : r;
    const e = obj(c[day]) ? c[day] : (c[day] = {});
    for (const f of s.nums) e[f] = want[f];
    for (const f of s.bools || []) if (want[f]) e[f] = true;
    for (const f of s.lists || []) {
      const mine = Array.isArray(e[f]) ? e[f] : (e[f] = []);
      const have = new Set(mine.map(id => x.idToKey[id]).filter(Boolean));
      for (const k of others[f] || []) { if (have.has(k)) continue; const ids = x.keyToIds[k]; if (ids && ids[0]) { mine.push(ids[0]); have.add(k); } }
      if (mine.length > 500) e[f] = mine.slice(0, 500);
    }
  }
  /** どちらを残すか。時刻が両方わかれば新しい方。どちらかが「いつか不明（初回）」なら進んでいる方 */
  function pick(a, b, score) {
    if (!a) return b; if (!b) return a;
    if (a.c === b.c) return a.t >= b.t ? a : b;
    let r;
    const sc = cmpArr(score(a.v), score(b.v));
    if (a.t > 1 && b.t > 1) r = (a.t - b.t) || sc; else r = sc || (a.t - b.t);
    if (!r) r = a.c < b.c ? -1 : 1;     // それでも同じなら文字の順（どの端末でも同じ答えになるように）
    return r > 0 ? a : b;
  }
  function dataOf(doc) { if (!obj(doc)) return ''; const d = Object.assign({}, doc); delete d.rev; delete d.savedAt; delete d.devices; return canon(d); }

  // ---------------------------------------------------------------------
  // 通信（Apps Script のウェブアプリ。text/plain の POST なので事前確認（CORS）なしで届く）
  // ---------------------------------------------------------------------
  async function call(c, body) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw err('offline');
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tm = setTimeout(() => { if (ctl) ctl.abort(); }, LIM.fetch);
    let res, text;
    try {
      res = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ p: c.prof, k: c.key }, body)), redirect: 'follow', cache: 'no-store', signal: ctl ? ctl.signal : undefined });
      text = await res.text();
    } catch (e) { throw err('offline'); } finally { clearTimeout(tm); }
    let j; try { j = JSON.parse(text); } catch (e) { throw err('not-json'); }
    if (!j || j.ok !== true) { if (j && j.error === 'conflict') return j; throw err((j && j.error) || 'server'); }
    return j;
  }
  function err(code) { const e = new Error(code); e.code = code; return e; }
  const MSG = {
    offline: 'つながらないので、この端末の記録で動いています（つながったら自動で合わせます）',
    'not-json': 'URL の返事が読めません。Apps Script の「アクセスできるユーザー：全員」と、URL（…/exec）を確かめてください',
    key: '合言葉コードが合いません。⚙ でコードを入れ直してください',
    busy: 'ほかの端末が同期中でした。少しあとで自動でやり直します',
    'bad-doc': '送ったデータの形が違うと言われました（開発者に連絡）',
    'too-big': '記録が大きすぎて送れませんでした（開発者に連絡）',
    conflict: 'ほかの端末と同時に書きこもうとしました。あとでやり直します',
    quota: 'この端末の保存容量がいっぱいで、受け取った記録を入れられませんでした',
    server: 'Google 側でエラーが出ました。少しあとで自動でやり直します',
    timeout: '時間がかかりすぎたので止めました。電波のよいところで「🔄 今すぐ同期」を押してください'
  };
  const msgOf = e => MSG[e && e.code] || ('同期できませんでした：' + (e && e.message || e));

  // ---------------------------------------------------------------------
  // 1回の同期：受け取る → 合わせる → 送る（ぶつかったらやり直す）→ 端末に書きもどす
  // ---------------------------------------------------------------------
  let busy = null;
  function withLock(fn) {
    if (busy) return busy;
    // （v1.0.2）navigator.locks は、止まったページが鍵を持ったままだと永久に待つことがあるのでやめた
    busy = Promise.resolve().then(fn);
    return busy.finally(() => { busy = null; });
  }
  function aliveApps() {
    const out = {};
    for (const a of ['eigo', 'chobun']) { const t = Number(lsGet(ALIVE + a)); out[a] = t && Date.now() - t < ALIVE_MS; }
    return out;
  }
  function writableFn(home) {
    if (!home) return () => false;
    const alive = aliveApps();
    return app => app === 'common' || !alive[app];
  }
  function applyWrites(x, writes) {
    const keys = Object.keys(writes).filter(k => canon(writes[k]) !== canon(k in x.val ? x.val[k] : lsJSON(k)));
    const done = [];
    for (const k of keys) {
      if (!lsSet(k, writes[k])) {     // 満杯：入れたものを元に戻して止める
        for (const d of done) { if (x.raw[d] === null || x.raw[d] === undefined) { try { localStorage.removeItem(d); } catch (e) { /* */ } } else lsSet(d, x.raw[d]); }
        throw err('quota');
      }
      done.push(k);
    }
    return done;
  }
  /** 前回合わせたときの目印を読む。日ごとの分（base）は localStorage、語ごとの目印（maps）は IndexedDB。
   *  maps が読めないときは mapsUnknown にして「どちらが新しいか不明」として比べる（端末の記録で上書きしない） */
  async function loadMeta(prof) {
    let small = obj(lsJSON(META_KEY + prof));
    const mapsV = await IDB.getOrFail('maps:' + prof);
    let maps = IDB.ok(mapsV) ? mapsV : null, mapsUnknown = !IDB.ok(mapsV);
    if (!small) {   // v1.0.0〜1.0.1 は全部を IndexedDB の meta:<人> に入れていた → 引きつぐ
      const old = await IDB.getOrFail('meta:' + prof);
      if (IDB.ok(old) && obj(old)) { small = { synced: !!old.synced, base: obj(old.base) || {} }; if (!maps) { maps = obj(old.maps) || {}; mapsUnknown = false; } }
      else if (!IDB.ok(old)) mapsUnknown = true;
    }
    if (!small) small = { synced: false, base: {} };
    return { synced: !!small.synced, base: obj(small.base) || {}, maps: obj(maps) || {}, mapsUnknown: mapsUnknown && !!small.synced };
  }
  async function saveMeta(prof, m) {
    lsSet(META_KEY + prof, { synced: true, base: m.base, at: Date.now() });
    await IDB.set('maps:' + prof, m.maps);
  }
  function takeLock() {
    const l = obj(lsJSON(LOCK_KEY));
    if (l && l.by !== conf().dev + APP && Date.now() - num(l.at) < LIM.lock) return false;
    lsSet(LOCK_KEY, { by: conf().dev + APP, at: Date.now() }); return true;
  }
  function dropLock() { const l = obj(lsJSON(LOCK_KEY)); if (l && l.by === conf().dev + APP) try { localStorage.removeItem(LOCK_KEY); } catch (e) { /* */ } }
  function saveState(p) { const s = Object.assign(obj(lsJSON(STATE_KEY)) || {}, p); lsSet(STATE_KEY, s); render(); return s; }

  async function syncOnce(o) {
    o = o || {};
    const c = conf();
    if (!c.on || !c.url || !c.key || !c.prof) return { skipped: true };
    return withLock(async () => {
      if (!takeLock()) return { skipped: true, busy: true };
      const step = name => saveState({ running: true, runAt: Date.now(), step: name });
      step('じゅんび');
      const seq0 = changeSeq;
      let timer = null;
      const limit = new Promise((_, rej) => { timer = setTimeout(() => rej(err('timeout')), LIM.total); });
      try {
        return await Promise.race([limit, (async () => {
        let meta = await loadMeta(c.prof);
        step('受け取り');
        let pulled = await call(c, { op: 'pull' });
        step('合わせる');
        let result = null, pushed = false;
        for (let tries = 0; tries < 4; tries++) {
          const x = readLocal();
          const home = !!o.home && !APP;
          result = mergeAll(x, meta, pulled.doc, { conf: c, write: writableFn(home) });
          result.x = x;
          const dev = result.doc.devices[c.dev];
          const changed = dataOf(result.doc) !== dataOf(pulled.doc);
          const stale = !dev || Date.now() - num(dev.last) > 6 * 3600e3 || dev.name !== (c.name || '');
          if (!changed && !stale) break;
          result.doc.devices[c.dev] = { name: c.name || '', last: Date.now(), v: VERSION };
          step('送る');
          const r = await call(c, { op: 'push', baseRev: num(pulled.rev), doc: result.doc });
          if (r.error === 'conflict') { pulled = { rev: r.rev, doc: r.doc }; result = null; continue; }
          pushed = true; result.doc.rev = r.rev; break;
        }
        if (!result) throw err('conflict');
        step('書きこみ');
        const wrote = applyWrites(result.x, result.writes);
        await saveMeta(c.prof, result.meta);
        if (APP && changeSeq === seq0) dirty = false;
        const st = saveState({ running: false, at: Date.now(), ok: true, error: '', step: '', got: wrote.length ? result.stat.got : 0, pushed, devices: result.doc.devices, dev: c.dev });
        return { ok: true, wrote, pushed, stat: result.stat, state: st };
        })()]);
      } catch (e) {
        const where = (obj(lsJSON(STATE_KEY)) || {}).step || '';
        saveState({ running: false, ok: false, error: e.code || 'server', errStep: where, errAt: Date.now() });
        return { ok: false, error: e.code || 'server', step: where, message: msgOf(e) + (e.code === 'timeout' && where ? `（「${where}」で止まりました）` : '') };
      } finally { clearTimeout(timer); dropLock(); }
    });
  }

  // ---------------------------------------------------------------------
  // 控え（同期を始める前の端末の記録を、ファイルと IndexedDB に残す）
  // ---------------------------------------------------------------------
  function snapshot() {
    const keys = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !(k.startsWith('dokugaku-') || k.startsWith('tsubasa-'))) continue;
        if (k.startsWith(CP + 'sync:')) continue;
        keys[k] = localStorage.getItem(k);
      }
    } catch (e) { /* 読めた分だけ */ }
    return { format: 'tsubasa-sync-backup', v: 1, at: new Date().toISOString(), note: '同期を始める前の、この端末の記録（穴埋めの問題本体は入っていません。穴埋めは穴埋めの「書き出し」で控えてください）', keys };
  }
  function download(name, text) {
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
      return true;
    } catch (e) { return false; }
  }
  function restoreSnapshot(snap) {
    if (!snap || snap.format !== 'tsubasa-sync-backup' || !obj(snap.keys)) throw new Error('控えのファイルではありません');
    setConf({ on: false });
    for (const [k, v] of Object.entries(snap.keys)) {
      if (typeof v !== 'string' || !(k.startsWith('dokugaku-') || k.startsWith('tsubasa-')) || k.startsWith(CP + 'sync:')) continue;
      if (!lsSet(k, v)) throw err('quota');
    }
  }

  // ---------------------------------------------------------------------
  // 手動の書き出し・読み込み（同期データの形。読み込みは「合わせる」だけで、消さない）
  // ---------------------------------------------------------------------
  async function exportDoc() {
    const c = conf();
    const prof = c.prof || c.bound;
    if (!prof) throw new Error('まだだれの記録か決まっていません（先に同期を設定してください）');
    const meta = await loadMeta(prof);
    const r = mergeAll(readLocal(), meta, null, { conf: Object.assign({}, c, { prof }), write: false });
    r.doc.devices[c.dev] = { name: c.name || '', last: Date.now(), v: VERSION };
    r.doc.exportedAt = new Date().toISOString();
    return r.doc;
  }
  async function importDoc(doc) {
    const c = conf();
    if (!obj(doc) || doc.format !== 'tsubasa-sync') throw new Error('同期データのファイルではありません');
    const prof = c.prof || c.bound;
    if (!prof) throw new Error('先に同期を設定してください（だれの記録かを決めるため）');
    if (doc.prof !== prof) throw new Error(`このファイルは「${PROFILES[doc.prof] || doc.prof}」の記録です。この端末（${PROFILES[prof]}）には読みこめません`);
    return withLock(async () => {
      const meta = await loadMeta(prof);
      const x = readLocal();
      const r = mergeAll(x, meta, doc, { conf: Object.assign({}, c, { prof }), write: writableFn(true) });
      const wrote = applyWrites(x, r.writes);
      await saveMeta(prof, r.meta);
      return { wrote, got: r.stat.got };
    });
  }

  // ---------------------------------------------------------------------
  // アプリの画面（土台・長文）：変わったら少し待って送る。書きもどしはしない
  // ---------------------------------------------------------------------
  let dirty = false, timer = null, lastPush = 0, changeSeq = 0;
  const WATCH = { eigo: E, chobun: C }[APP];
  const IGNORE = /:(undo|autobackup|settings|__test)$/;
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(pushNow, ms); }
  async function pushNow() {
    if (!dirty || !conf().on) return;
    const wait = PUSH_MIN_GAP - (Date.now() - lastPush);
    if (wait > 0 && document.visibilityState !== 'hidden') { schedule(wait); return; }
    lastPush = Date.now();
    const r = await syncOnce({ home: false });
    if (r && !r.ok && !r.skipped) { dirty = true; schedule(5 * 60e3); }
  }
  function beat() { if (document.visibilityState !== 'hidden') lsSet(ALIVE + APP, String(Date.now())); }
  if (WATCH) {
    try {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        const r = orig.apply(this, arguments);
        try { if (this === window.localStorage && typeof k === 'string' && k.startsWith(WATCH) && !IGNORE.test(k)) { dirty = true; changeSeq++; schedule(PUSH_DELAY); } } catch (e) { /* 学習は止めない */ }
        return r;
      };
    } catch (e) { /* 見張れなくても学習は動く */ }
    beat(); setInterval(beat, 20e3);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { try { localStorage.removeItem(ALIVE + APP); } catch (e) { /* */ } if (dirty) pushNow(); }
      else beat();
    });
    window.addEventListener('pagehide', () => { try { localStorage.removeItem(ALIVE + APP); } catch (e) { /* */ } });
  }

  // ---------------------------------------------------------------------
  // ホーム：開いたら合わせる。端末の記録が変わったら1回だけ読み直して表示を新しくする
  // ---------------------------------------------------------------------
  let homeMounted = false, lastHomeSync = 0;
  async function homeSync(manual) {
    lastHomeSync = Date.now();
    const r = await syncOnce({ home: true });
    if (r && r.ok && r.wrote && r.wrote.length) {
      let recent = 0; try { recent = Number(sessionStorage.getItem(RELOAD_KEY)) || 0; } catch (e) { /* */ }
      const logOpen = location.hash === '#log';
      if (!logOpen && Date.now() - recent > 20e3) {
        try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); } catch (e) { /* */ }
        location.reload(); return r;
      }
      toast('ほかの端末の記録を受け取りました' + (logOpen ? '（ホームに戻ると数字に入ります）' : ''));
    } else if (manual) toast(r && r.ok ? '同期しました' : (r && r.message) || '同期できませんでした', !(r && r.ok));
    return r;
  }
  function home() {
    if (homeMounted || APP) return; homeMounted = true;
    render();
    if (conf().on) homeSync(false);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && conf().on && Date.now() - lastHomeSync > HOME_RESYNC) homeSync(false); });
    window.addEventListener('online', () => { if (conf().on) homeSync(false); });
  }

  // ---------------------------------------------------------------------
  // 画面（ホームの ⚙ の中の「☁ 同期」と、ホームの上の1行）
  // ---------------------------------------------------------------------
  const $ = id => document.getElementById(id);
  function toast(msg, warn) {
    let el = $('sync-toast');
    if (!el) { el = document.createElement('div'); el.id = 'sync-toast'; el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;max-width:92vw;padding:10px 16px;border-radius:14px;font-size:14px;font-weight:700;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.4);transition:opacity .3s;opacity:0;pointer-events:none'; document.body.appendChild(el); }
    el.style.background = warn ? '#b45309' : '#0f766e'; el.textContent = msg; el.style.opacity = '1';
    clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, 3200);
  }
  function statusLine() {
    const c = conf(), s = obj(lsJSON(STATE_KEY)) || {};
    if (!c.on) return '';
    if (s.running && Date.now() - num(s.runAt) < LIM.total + 10e3) return '☁ 同期中…' + (s.step ? `（${s.step}）` : '');
    if (s.running) return '⚠ 前の同期が途中で止まりました' + (s.step ? `（「${s.step}」のところ）` : '') + '。「🔄 今すぐ同期」を押してください';
    if (s.ok === false && s.error) return (s.error === 'offline' ? '☁ ' : '⚠ ') + (MSG[s.error] || '同期できませんでした') + (s.error === 'timeout' && s.errStep ? `（「${s.errStep}」で止まりました）` : '');
    if (s.at) return `☁ 同期ずみ ${hhmm(s.at)}（${PROFILES[c.prof] || ''}）`;
    return '☁ 同期はオンです（まだ合わせていません）';
  }
  function render() {
    const line = $('sync-status');
    if (line) { const t = statusLine(); line.textContent = t; line.style.display = t ? '' : 'none'; }
    const box = $('sync-box'); if (!box) return;
    const c = conf(), s = obj(lsJSON(STATE_KEY)) || {};
    if (box.dataset.editing === '1') return;   // 入力中は描き直さない
    if (!c.on) {
      box.innerHTML = `
        <p class="hub-h" style="margin-top:14px">☁ 端末どうしの同期（Googleドライブ）</p>
        <p class="hub-note">オンにすると、この端末の学習記録を Aki さんの Google ドライブと合わせます。つながらないときは、今までどおりこの端末の記録だけで動きます。送るのは記録だけで、教材（例文・本文・画像）は送りません。</p>
        ${c.bound ? `<p class="hub-note" style="color:#fde68a">この端末は「${esc(PROFILES[c.bound])}」で使っていました。ほかの人の記録とは混ぜられません。</p>` : ''}
        <div style="display:grid;gap:8px;margin-top:8px">
          <label class="hub-note">ウェブアプリの URL（…/exec）<input id="sync-url" class="hub-date" style="width:100%;box-sizing:border-box" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(c.url || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
          <label class="hub-note">合言葉コード（SH1. で始まる長い文字）<input id="sync-code" class="hub-date" style="width:100%;box-sizing:border-box" placeholder="SH1.son.xxxxxxxx…" value="" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
          <label class="hub-note">この端末の名前<input id="sync-name" class="hub-date" style="width:100%;box-sizing:border-box" maxlength="30" placeholder="例：息子のChromebook" value="${esc(c.name || '')}"></label>
        </div>
        <div class="hub-row" style="margin-top:10px">
          <button type="button" class="hub-btn main" id="sync-start">☁ 控えをとって同期をはじめる</button>
        </div>
        <p class="hub-note" id="sync-msg" style="margin-top:6px"></p>
        ${moreHTML(c)}`;
      box.querySelectorAll('input').forEach(i => { i.addEventListener('focus', () => { box.dataset.editing = '1'; }); i.addEventListener('blur', () => { box.dataset.editing = ''; }); });
      $('sync-start').addEventListener('click', start);
    } else {
      const devs = Object.entries(obj(s.devices) || {}).sort((a, b) => num(b[1].last) - num(a[1].last)).slice(0, 6)
        .map(([id, d]) => `<li>${esc(d.name || '名前なし')}${id === c.dev ? '（この端末）' : ''} … ${esc(hhmm(d.last))}</li>`).join('');
      box.innerHTML = `
        <p class="hub-h" style="margin-top:14px">☁ 同期：オン（${esc(PROFILES[c.prof])}${c.prof === 'son' ? '・固定' : ''}）</p>
        <p class="hub-note">${esc(statusLine())}</p>
        ${devs ? `<p class="hub-note" style="margin-top:6px">合わせている端末</p><ul class="hub-ol" style="font-size:12px">${devs}</ul>` : ''}
        <div class="hub-row" style="margin-top:10px">
          <button type="button" class="hub-btn on" id="sync-now">🔄 今すぐ同期</button>
        </div>
        <p class="hub-note" style="margin-top:6px">ホームを開いたときと、土台・長文で勉強したあと（30秒〜）に自動で合わせます。</p>
        ${moreHTML(c)}`;
      $('sync-now').addEventListener('click', () => homeSync(true));
    }
    bindMore(c);
  }
  function moreHTML(c) {
    const can = c.prof || c.bound;
    return `
      <details style="margin-top:10px"><summary class="hub-note" style="cursor:pointer">こまったとき・手動の書き出し</summary>
        <div class="hub-row" style="margin-top:8px">
          ${can ? '<button type="button" class="hub-btn small" id="sync-export">📤 同期データを書き出す</button><button type="button" class="hub-btn small" id="sync-import">📥 同期データを読みこんで合わせる</button>' : ''}
          <button type="button" class="hub-btn small" id="sync-backup-file">📄 始める前の控えをファイルに保存</button>
          <button type="button" class="hub-btn small" id="sync-restore">↩ 同期を始める前の控えに戻す</button>
          ${c.on ? '<button type="button" class="hub-btn small" id="sync-off">⏸ 同期をやめる</button>' : ''}
        </div>
        <p class="hub-note" style="margin-top:6px">読みこみは「合わせる」だけで、この端末の記録は消えません。「控えに戻す」は同期をオフにして、始める前の状態にもどします。</p>
        <input type="file" id="sync-file" accept=".json,application/json" style="display:none">
      </details>`;
  }
  function bindMore(c) {
    const f = $('sync-file'); let mode = '';
    const pickFile = m => { mode = m; f.value = ''; f.click(); };
    const ex = $('sync-export');
    if (ex) ex.addEventListener('click', async () => {
      try { const d = await exportDoc(); download(`StudyHub_同期データ_${PROFILES[d.prof]}_${stamp()}.json`, JSON.stringify(d)); toast('書き出しました'); }
      catch (e) { toast(e.message, true); }
    });
    const im = $('sync-import'); if (im) im.addEventListener('click', () => pickFile('import'));
    $('sync-backup-file').addEventListener('click', async () => {
      const snap = (await IDB.get('backup:last')) || obj(lsJSON(BACKUP_LS));
      if (!snap) return toast('まだ控えがありません（同期をはじめるときに作ります）', true);
      download(`StudyHub_同期前の控え_${conf().name || 'この端末'}_${String(snap.at).slice(0, 10)}.json`, JSON.stringify(snap));
      toast('iPhone は開いた画面の共有ボタン（□↑）→「ファイルに保存」で保存できます');
    });
    $('sync-restore').addEventListener('click', async () => {
      const snap = (await IDB.get('backup:last')) || obj(lsJSON(BACKUP_LS));
      if (snap && window.confirm(`同期を始める前の控え（${String(snap.at).slice(0, 16).replace('T', ' ')}）に戻します。同期はオフになります。よろしいですか？\n（「キャンセル」を押すと、控えのファイルを選べます）`)) {
        try { restoreSnapshot(snap); alertReload('控えに戻しました'); } catch (e) { toast(e.message, true); }
      } else if (window.confirm('控えのファイル（StudyHub_同期前の控え_….json）を選んで戻しますか？')) pickFile('restore');
    });
    const off = $('sync-off');
    if (off) off.addEventListener('click', () => {
      if (!window.confirm('この端末の同期をやめます。この端末の記録はそのまま残ります。よろしいですか？')) return;
      setConf({ on: false }); render(); toast('同期をやめました');
    });
    f.addEventListener('change', async () => {
      const file = f.files && f.files[0]; if (!file) return;
      try {
        const j = JSON.parse(await file.text());
        if (mode === 'restore') {
          if (!window.confirm('このファイルの内容に戻します。同期はオフになります。よろしいですか？')) return;
          restoreSnapshot(j); alertReload('控えに戻しました');
        } else {
          const r = await importDoc(j);
          if (r.wrote.length) alertReload('読みこんで合わせました');
          else toast('読みこみました（新しい記録はありませんでした）');
          if (conf().on) homeSync(false);
        }
      } catch (e) { toast(e.message || '読みこめませんでした', true); }
    });
  }
  function alertReload(msg) { toast(msg); setTimeout(() => location.reload(), 900); }

  async function start() {
    const msg = $('sync-msg'), btn = $('sync-start');
    const say = (t, warn) => { msg.textContent = t; msg.style.color = warn ? '#fca5a5' : '#94a3b8'; };
    const url = cleanUrl($('sync-url').value), code = parseCode($('sync-code').value), name = $('sync-name').value.trim().slice(0, 30);
    if (!url) return say('URL は https://script.google.com/macros/s/…/exec の形で入れてください', true);
    if (!code) return say('合言葉コードは「SH1.aki.」か「SH1.son.」で始まる長い文字です。全部コピーして貼ってください', true);
    if (!name) return say('この端末の名前を入れてください（どの端末の記録かを見分けるため）', true);
    const c0 = conf();
    if (c0.bound && c0.bound !== code.prof) return say(`この端末は「${PROFILES[c0.bound]}」で使っていたので、「${PROFILES[code.prof]}」には切りかえられません（記録が混ざるのを防ぐため）`, true);
    // 1) 控え：この端末の中（IndexedDB）に保存して、読みもどせるか確かめる。
    //    iPhone はファイルを保存しようとするとプレビュー画面に変わって迷うので、ファイルは「こまったとき」から任意で
    const snap = snapshot();
    await IDB.set('backup:last', snap);
    const back = await IDB.get('backup:last');
    let kept = !!back && back.at === snap.at;
    if (!kept) kept = lsSet(BACKUP_LS, snap);      // iPhone で IndexedDB が返事をしないときは localStorage に
    if (!kept) {
      if (!window.confirm('この端末の中に控えを保存できませんでした。控えをファイルに保存してから始めますか？（「キャンセル」で中止）')) return say('中止しました', true);
      download(`StudyHub_同期前の控え_${name}_${stamp()}.json`, JSON.stringify(snap));
      await new Promise(r => setTimeout(r, 1500));
    }
    say('控えをこの端末の中に保存しました。');
    // 2) つながるか・合言葉が合うか
    btn.disabled = true; say('つないでいます…');
    try { await call({ url, prof: code.prof, key: code.key }, { op: 'hello' }); }
    catch (e) { btn.disabled = false; return say(msgOf(e), true); }
    // 3) 合わせる
    setConf({ on: true, url, prof: code.prof, key: code.key, name, bound: code.prof, since: Date.now() });
    const box = $('sync-box'); if (box) box.dataset.editing = '';
    say('合わせています…');
    const r = await homeSync(false);
    if (r && !r.ok) { say(r.message, true); toast(r.message, true); } else if (r && r.ok && !(r.wrote && r.wrote.length)) toast('同期をはじめました。ホームの上に「☁ 同期ずみ」と出ます');
    render();
  }

  window.TsubasaSync = {
    VERSION, home, render, syncOnce, exportDoc, importDoc, statusLine,
    _t: { mergeAll, readLocal, pick, canon, fnv, wordKey, conf, setConf, parseCode, snapshot, restoreSnapshot, pushNow, IDB, isDirty: () => dirty }
  };
})();
