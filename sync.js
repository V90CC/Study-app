// =========================================================================
// Study Hub 同期（sync.js）v1.13.1  2026-12-25
//  v1.13.1：前の版の土台・長文は「(be) rich in A」「get sick [ill]」のような見出しを読み飛ばして保存するので、その端末から届いた
//           「消した」印は使わない（ほかの端末の語と記録が消えないように）。新しい版で本当に消した時は、delw の印をいっしょに送る。
//           端末に残した数（キー wide）と合わない時も、消したことにしない。ほかの合わせ方・保存キーは変えていない
//  v1.13.0：英単語の意味。2台で別々に足した意味・単元は、どちらも残す（前は新しい方の語だけが残り、もう片方で足した分が消えた）。
//           前の版（意味は3つまで）の端末が4つ目からを切って送ってきても、こちらの意味を残す（手で減らした語は med の印で見分ける）。
//           増えた意味の記録（dokugaku-eigo:v1:newm）も送る。意味ごとに「確かめた」が残るように合わせる。ほかの合わせ方・保存キーは変えていない
//  v1.12.0：おうちの人の画面で、息子用の棚の英文法・長文（本文・記録・マイ単語帳）・数学のもっと練習・穴埋めの単元ごとの時間・機能のオンオフも読む
//           （peek だけ。どれも前から送っている記録。合わせ方・保存キー・送る中身は変えていない）
//  v1.11.0：学習を続けている間も記録を送る（前は「最後の保存から30秒」を毎回かけ直していたので、手が止まるまで一度も送られなかった）。
//           最初の変更から遅くとも PUSH_MAX_WAIT（2分）で送る。ほかの同期と重なった・途中で変わった時も予約し直す。
//           送れなかった時は 90秒→3分→5分 と間をあけてやり直し、つながったら（online）すぐ送る。
//           送る前に閉じた分は印（sync:pending:<アプリ>）を残し、次にそのアプリを開いた時に送る（ホームを開いた時は今までどおり全部送る）。
//           おうちの人の画面に「息子の端末が最後に送った時刻」が出なかったのも直した。合わせ方・送る中身・記録の保存キーは変えていない
//  v1.10.0：おうちの人の画面で、息子用の棚の英単語の仕分け・100語・自由練習の記録も読む（peek だけ。合わせ方・保存キー・送る中身は変えていない）
//  v1.9.0：おうちの人の画面（parent.js）用に、息子用の棚を「読むだけ」で受け取る peek と、この端末の穴埋めの記録を読む anaLocal。
//          受け取った棚は送らない・端末の記録にもドライブの写しにも入れない。合わせ方・保存キーは変えていない
//  v1.6.0：理科トレーナー（tsubasa-rika:v1:* の単元・問題のもと・学習時間・設定）も同期する。設定の tab は端末ごと
//  v1.7.0：国語トレーナー（kokugo）を同期に追加
//  v1.8.0：社会トレーナー（shakai）を同期に追加
//  v1.5.0：新しい機能のオン・オフ（tsubasa-common:v1:features）を共有の棚で同期する（Aki と息子で同じ設定）。
//          穴埋めの記録に足した due・iv（日をあけた復習）は、今までどおり問題ごとの記録といっしょに送られる
//  v1.4.0：数学トレーナー（数学トレーナー.html）の記録も同期する（節ごとの OK／要復習・練習のレベル・学習時間・設定）。
//          保存キーは「tsubasa-math:v1:*」。ほかのアプリの合わせ方・保存キーは変えていない
//  v1.3.1：取り込み待ちをホームに大きなボタンで出す（アプリごと）。押すとそのアプリが開き、すぐ取り込みの確認画面へ
//  v1.3.0：取り込み用フォルダ。ドライブの「取り込み（Aki用／息子用）」に教材パックの JSON を置くと、
//          アプリを開いたときに「📥 取り込む」が出て、いつもの取り込み画面（重複の確認つき）で入れられる
//  v1.2.0：同期しない方がいいもの以外は全部。勉強の設定・今日の100語の途中・関門・教材（例文・本文・語彙）・
//          穴埋め（問題・写真・正誤・学習時間・設定）。穴埋めの問題と写真は Aki と息子で共有（正誤は別々）。
//          教材を消したら、ほかの端末でも消える（記録は残す）。ドライブのデータは圧縮して送る・変わっていなければ受け取らない。
//  v1.1.0：土台の単語リストも同期 ／ v1.0.2：iPhone で「同期中…」のまま止まるのを直す ／ v1.0.1：控えは端末の中に
// -------------------------------------------------------------------------
// 端末どうしで学習の記録と教材を合わせる部品。Aki さんの Google ドライブ（Apps Script）を仲立ちにする。
//  ・初期はオフ。ホームの ⚙ で URL と合言葉コードを入れた端末だけが通信する。
//  ・ローカルファースト：画面はいつも端末の記録で動く。通信できなくても今までどおり。
//  ・棚は2つ。「人ごとの棚」（sync_aki.json / sync_son.json）と「共有の棚」（sync_shared.json）。
//      共有の棚 … 穴埋めの問題・写真の情報・教科リスト（Aki と息子のどちらの合言葉でも読み書き）
//      人ごとの棚 … それ以外全部（記録・設定・土台と長文の教材・穴埋めの正誤と学習時間）
//  ・合わせ方は「新しい方で全部上書き」ではなく、語ごと・本文ごと・問題ごと・日ごと・端末ごと。
//      語ごと   … 土台は「単語の見出し」で対応づける（端末ごとに id が違うため）
//      本文ごと … 長文・土台の本文は「本文の英語から作った指紋」で対応づける
//      日ごと   … 学習時間・回数は「端末ごとの持ち分」で持ち、足し算して見せる（二重に数えない）
//  ・端末ごとに残すもの（同期しない）：合言葉・端末名・Log のスイッチ・読み上げの速さ・日付ずらし・開いたときの画面・写真の受け取り方
//  ・各アプリの保存キー・形式は変えない。この部品の新しいキーは「tsubasa-common:v1:sync:*」、
//    「tsubasa-common:v1:studytime:anaume-others」（v1.2.0 からは空にするだけ）、IndexedDB「tsubasa-sync」だけ。
//  ・書きもどし（ほかの端末の分を端末に入れる）はホームでだけ行う。アプリの画面では送るだけ。
//    そのアプリがほかのタブで開いているあいだは、そのアプリには書きもどさない。
// 読みこみ方：ホームは core.js が読みこむ。土台・長文・穴埋め・数学は <script src="sync.js" data-app="eigo|chobun|anaume|math">
// =========================================================================
(function () {
  'use strict';
  if (window.TsubasaSync) return;

  const VERSION = '1.13.1';
  const CP = 'tsubasa-common:v1:';
  const CONF_KEY = CP + 'sync:conf';
  const STATE_KEY = CP + 'sync:state';
  const ALIVE = CP + 'sync:alive:';
  const RELOAD_KEY = CP + 'sync:reloaded';       // sessionStorage
  const ANAUME_OTHERS = CP + 'studytime:anaume-others';
  const ANAUME_COPY = CP + 'studytime:anaume';
  const E = 'dokugaku-eigo:v1:', C = 'dokugaku-chobun:v1:', A = 'dokugaku-anaume:v1:';
  const MA = 'tsubasa-math:v1:';   // v1.4.0 数学
  const KIT = {"rika": {"name": "理科", "file": "理科トレーナー.html"}, "kokugo": {"name": "国語", "file": "国語トレーナー.html"}, "shakai": {"name": "社会", "file": "社会トレーナー.html"}};   // v1.6.0 部品（study_kit.js）を使うトレーナー：キーは tsubasa-<id>:v1:*
  const KP = id => 'tsubasa-' + id + ':v1:';
  const ANA_DB = 'dokugaku-anaume-data';
  const ANA_KEYS = ['questions', 'stats', 'settings', 'sources', 'studylog'];                 // 同期で読む穴埋めのキー
  const ANA_ALL = ['questions', 'stats', 'settings', 'undo', 'sources', 'photobatch', 'studylog'];   // 穴埋めの全キー（初回の引っこし用）
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const PROFILES = { aki: 'Aki用', son: '息子用' };
  const LIM = Object.assign({ idb: 4000, anaIdb: 15000, fetch: 45000, total: 150000, lock: 170000, imgTime: 40000, imgBatch: 3e6 }, window.__tsyncLimits || {});
  const META_KEY = CP + 'sync:meta:';
  const LOCK_KEY = CP + 'sync:lock';
  const BACKUP_LS = CP + 'sync:backup';
  const PUSH_DELAY = 30e3, PUSH_MIN_GAP = 90e3, PUSH_MAX_WAIT = 120e3, PUSH_RETRY_MAX = 5 * 60e3, ALIVE_MS = 60e3, HOME_RESYNC = 60e3;
  const TOMB_MS = 180 * 864e5;        // 消した印を残す日数
  const APPS = ['eigo', 'chobun', 'anaume', 'math', ...Object.keys(KIT)];
  // 端末ごとに残す設定（同期しない）
  const DEVICE_LOCAL = { eigo: ['dayOffset', 'ttsRate', 'autoSpeak', 'startView'], chobun: ['dayOffset', 'lastBackup'], anaume: ['subjects', 'subjectsAt'], math: ['tab'], hub: ['extras'] };
  for (const id of Object.keys(KIT)) DEVICE_LOCAL[id] = ['tab'];
  const PHOTO = { all: '全部自動で受け取る', view: '見るときだけ受け取る', none: '受け取らない' };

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
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
  const pad = n => String(n).padStart(2, '0');
  function stamp() { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`; }
  function hhmm(t) { if (!t) return ''; const d = new Date(t); const now = new Date(); const same = d.toDateString() === now.toDateString(); return (same ? '' : `${d.getMonth() + 1}/${d.getDate()} `) + `${d.getHours()}:${pad(d.getMinutes())}`; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  // 土台と同じ見出しの正規化（a.m. と am は別の語のまま）
  function normWord(s) { return String(s || '').normalize('NFKC').replace(/[’‘`]/g, "'").replace(/〜/g, '~').replace(/\s+/g, ' ').trim(); }
  const wordKey = w => normWord(w).toLowerCase();
  const textKey = en => { en = String(en || '').replace(/\s+/g, ' ').trim(); return en ? 'h' + fnv(en) + '.' + en.length.toString(36) : ''; };
  const omit = (o, ks) => { const r = Object.assign({}, o); for (const k of ks) delete r[k]; return r; };
  const keep = (o, ks) => { const r = {}; if (o) for (const k of ks) if (k in o) r[k] = o[k]; return r; };
  /** 教材の1件を比べやすい形に（空の欄は持たない。アプリが空欄を足したり消したりしても「変わった」としない） */
  function tidy(o, drop) {
    const r = {};
    for (const [k, v] of Object.entries(o || {})) {
      if (drop && drop.includes(k)) continue;
      if (v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length)) continue;
      r[k] = v;
    }
    return r;
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // 圧縮（gzip）。ドライブとのやりとりを約1/10に。使えないブラウザでは圧縮しないで送る
  const canGz = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
  function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(t) { const s = atob(t); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
  async function gzip(str) { const buf = await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); return b64(new Uint8Array(buf)); }
  async function gunzip(t) { return new Response(new Blob([unb64(t)]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
  async function wire(doc) {
    if (!canGz) return doc;
    const body = Object.assign({}, doc); delete body.rev; delete body.savedAt;
    return { format: 'tsubasa-sync', v: 2, prof: doc.prof, enc: 'gz', z: await gzip(JSON.stringify(body)) };
  }
  async function unwire(w) {
    if (!obj(w)) return null;
    if (w.enc !== 'gz') return w;
    if (!canGz) throw err('no-gzip');
    const d = JSON.parse(await gunzip(w.z));
    d.rev = w.rev; d.savedAt = w.savedAt;
    return d;
  }
  // 写真（data:image/...;base64 の文字 ⇔ Blob）
  function blobToData(b) { return new Promise(res => { try { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.onerror = () => res(''); r.readAsDataURL(b); } catch (e) { res(''); } }); }
  function dataToBlob(d) {
    const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(String(d || ''));
    if (!m || !m[2]) return null;
    try { return new Blob([unb64(m[3])], { type: m[1] }); } catch (e) { return null; }
  }

  // ---------------------------------------------------------------------
  // 設定（端末ごと）
  // ---------------------------------------------------------------------
  function conf() {
    const c = obj(lsJSON(CONF_KEY)) || {};
    if (typeof c.dev !== 'string' || !c.dev) { c.dev = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); lsSet(CONF_KEY, c); }
    if (!PHOTO[c.photo]) c.photo = 'all';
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
  // IndexedDB「tsubasa-sync」（目印・控え・ドライブの写し）
  //  iPhone の Safari では IndexedDB が返事をしないことがある（WebKit の不具合）。そのときは LIM.idb で
  //  あきらめる（呼ぶ側は「わからない」として安全な方で続ける）。
  // ---------------------------------------------------------------------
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
      }), null).then(db => { if (!db) dbp = null; return db; });
      return dbp;
    }
    async function get(k) {
      const db = await open(); if (!db) return FAIL;
      return withTimeout(new Promise(res => { try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(FAIL); } catch (e) { res(FAIL); } }), FAIL);
    }
    async function set(k, v) {
      const db = await open(); if (!db) return false;
      return withTimeout(new Promise(res => { try { const tx = db.transaction('kv', 'readwrite'); if (v === undefined) tx.objectStore('kv').delete(k); else tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } }), false);
    }
    const FAIL = { __fail: true };
    const ok = v => !(v && v.__fail);
    return { get: async k => { const v = await get(k); return ok(v) ? v : undefined; }, getOrFail: get, set, ok };
  })();

  // ---------------------------------------------------------------------
  // 穴埋めの保存場所（IndexedDB「dokugaku-anaume-data」：kv＝保存キー→JSONの文字、srcimg・thumb＝写真）
  //  穴埋めと同じ形で開く（版1・3つの棚）。穴埋めを一度も開いていない端末でも、同じ形で作れば穴埋めはそのまま使える。
  // ---------------------------------------------------------------------
  const AnaDB = (() => {
    let dbp = null;
    const to = (p, d, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(d), ms || LIM.anaIdb))]);
    function open() {
      if (dbp) return dbp;
      dbp = to(new Promise(res => {
        try {
          if (typeof indexedDB === 'undefined') { res(null); return; }
          const r = indexedDB.open(ANA_DB, 1);
          r.onupgradeneeded = () => { const d = r.result; for (const n of ['kv', 'srcimg', 'thumb']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); };
          r.onsuccess = () => { const db = r.result; db.onversionchange = () => { try { db.close(); } catch (e) { /* */ } dbp = null; }; res(db); };
          r.onerror = () => res(null);
          r.onblocked = () => res(null);
        } catch (e) { res(null); }
      }), null, LIM.idb + 2000).then(db => { if (!db) dbp = null; return db; });
      return dbp;
    }
    async function run(stores, mode, fn) {
      const db = await open(); if (!db) return { ok: false };
      return to(new Promise(res => {
        try {
          const t = db.transaction(stores, mode); const box = {};
          fn(t, box);
          t.oncomplete = () => res({ ok: true, v: box.v });
          t.onerror = () => res({ ok: false }); t.onabort = () => res({ ok: false });
        } catch (e) { res({ ok: false }); }
      }), { ok: false });
    }
    async function kvAll() {
      const r = await run('kv', 'readonly', (t, box) => {
        const m = new Map(); box.v = m;
        const q = t.objectStore('kv').openCursor();
        q.onsuccess = () => { const c = q.result; if (c) { m.set(c.key, c.value); c.continue(); } };
      });
      return r.ok ? r.v : null;
    }
    async function kvPut(map) {
      const r = await run('kv', 'readwrite', t => { const st = t.objectStore('kv'); for (const [k, v] of map) { if (v === null) st.delete(k); else st.put(v, k); } });
      return r.ok;
    }
    async function keys(store) {
      const r = await run(store, 'readonly', (t, box) => { const q = t.objectStore(store).getAllKeys(); q.onsuccess = () => { box.v = new Set(q.result); }; });
      return r.ok ? r.v : null;
    }
    async function get(store, id) { const r = await run(store, 'readonly', (t, box) => { const q = t.objectStore(store).get(id); q.onsuccess = () => { box.v = q.result; }; }); return r.ok ? r.v : null; }
    async function put(store, id, blob) { return (await run(store, 'readwrite', t => { t.objectStore(store).put(blob, id); })).ok; }
    async function del(ids) { if (!ids.length) return true; return (await run(['srcimg', 'thumb'], 'readwrite', t => { for (const id of ids) { t.objectStore('srcimg').delete(id); t.objectStore('thumb').delete(id); } })).ok; }
    return { kvAll, kvPut, keys, get, put, del };
  })();

  // ---------------------------------------------------------------------
  // 端末の記録を読む（ホームは全部。アプリの画面ではそのアプリの分と共通の分だけ）
  // ---------------------------------------------------------------------
  const LS_KEYS = {
    eigo: ['words', 'stats', 'sort', 'deck', 'grammar', 'history', 'settings', 'plan', 'passages', 'newm', 'wide'].map(k => E + k),
    chobun: ['passages', 'rec', 'unknown', 'wrong', 'history', 'settings', 'vocab', 'extra', 'wide'].map(k => C + k),
    math: ['sec', 'practice', 'history', 'settings'].map(k => MA + k),
    common: [CP + 'subjects', CP + 'hub', CP + 'features']
  };
  for (const id of Object.keys(KIT)) LS_KEYS[id] = ['sec', 'items', 'history', 'settings'].map(k => KP(id) + k);
  async function readLocal(apps) {
    const want = a => a === 'common' || !apps || apps.includes(a);
    const x = { val: {}, broken: {}, raw: {}, skip: new Set(), blobDel: [], anaCopy: null, anaMigrate: false };
    for (const [app, keys] of Object.entries(LS_KEYS)) for (const k of keys) {
      if (!want(app)) { x.skip.add(k); continue; }
      const raw = lsGet(k); x.raw[k] = raw;
      if (raw === null) { x.val[k] = null; continue; }
      try { x.val[k] = JSON.parse(raw); } catch (e) { x.broken[k] = true; x.val[k] = null; }
    }
    if (want('anaume')) await readAna(x); else for (const k of ANA_KEYS) x.skip.add('an:' + k);
    buildWordMaps(x, x.val[E + 'words']);
    buildPassMaps(x, x.val[C + 'passages']);
    return x;
  }
  async function readAna(x) {
    const m = await AnaDB.kvAll();
    if (!m) { for (const k of ANA_KEYS) x.skip.add('an:' + k); return; }   // 読めない：穴埋めには触らない
    // まだ IndexedDB に引っこしていない（v1.17 以前の）端末は、localStorage の中身を読む（書くときに引っこしも済ませる）
    x.anaMigrate = !m.has('__migrated');
    if (x.anaMigrate) {
      x.anaCopy = new Map();
      for (const k of ANA_ALL) if (!m.has(k)) { const v = lsGet(A + k); if (typeof v === 'string') x.anaCopy.set(k, v); }
    }
    for (const k of ANA_KEYS) {
      const key = 'an:' + k;
      const raw = m.has(k) ? m.get(k) : (x.anaCopy && x.anaCopy.has(k) ? x.anaCopy.get(k) : null);
      x.raw[key] = raw;
      if (raw === null || typeof raw !== 'string') { x.val[key] = null; continue; }
      try { x.val[key] = JSON.parse(raw); } catch (e) { x.broken[key] = true; x.val[key] = null; }
    }
  }
  function buildWordMaps(x, words) {
    x.idToKey = {}; x.keyToIds = {};
    x.hasWords = !(x.broken[E + 'words'] || x.skip.has(E + 'words'));
    if (Array.isArray(words)) for (const w of words) {
      if (!w || typeof w.id !== 'string' || typeof w.word !== 'string') continue;
      const k = wordKey(w.word); if (!k) continue;
      x.idToKey[w.id] = k; (x.keyToIds[k] = x.keyToIds[k] || []).push(w.id);
    }
  }
  function buildPassMaps(x, ps) {
    x.pidToKey = {}; x.keyToPid = {};
    for (const p of Array.isArray(ps) ? ps : []) {
      if (!p || typeof p.id !== 'string' || typeof p.en !== 'string') continue;
      const k = textKey(p.en); if (!k) continue;
      x.pidToKey[p.id] = k; if (!x.keyToPid[k]) x.keyToPid[k] = p.id;
    }
  }
  const unread = (x, key) => !!(x.broken[key] || x.skip.has(key));
  const pidKey = (x, id) => x.pidToKey[id] || ('i' + id);       // 組みこみの本文は id がどの端末でも同じ
  const keyPid = (x, k) => k.charAt(0) === 'h' ? (x.keyToPid[k] || null) : k.slice(1);

  // 書きもどし用：保存キーごとの中身（1つのキーを複数の項目で直すので、まとめて最後に保存）
  function root(x, w, key, def) {
    if (!(key in w)) { const v = clone(x.val[key]); w[key] = (v === null || v === undefined) ? def() : v; }
    return w[key];
  }
  function sub(r, name) { if (!obj(r[name])) r[name] = {}; return r[name]; }

  // 単語の id ⇔ 見出し（100語の途中・計画は id で持っているので、送るときは見出しに直す）
  const WK = '\u0001w:';
  function idsToKeys(v, x) {
    if (typeof v === 'string') return x.idToKey[v] ? WK + x.idToKey[v] : v;
    if (Array.isArray(v)) return v.map(e => idsToKeys(e, x));
    if (obj(v)) { const o = {}; for (const [k, e] of Object.entries(v)) o[x.idToKey[k] ? WK + x.idToKey[k] : k] = idsToKeys(e, x); return o; }
    return v;
  }
  const DROP = { drop: 1 };
  function keysToIds(v, x) {
    const idOf = s => { const ids = x.keyToIds[s.slice(WK.length)]; return ids && ids[0] ? ids[0] : DROP; };
    if (typeof v === 'string') return v.startsWith(WK) ? idOf(v) : v;
    if (Array.isArray(v)) return v.map(e => keysToIds(e, x)).filter(e => e !== DROP);
    if (obj(v)) {
      const o = {};
      for (const [k, e] of Object.entries(v)) {
        const kk = k.startsWith(WK) ? idOf(k) : k; if (kk === DROP) continue;
        const ee = keysToIds(e, x); if (ee !== DROP) o[kk] = ee;
      }
      return o;
    }
    return v;
  }

  // ---------------------------------------------------------------------
  // 合わせる項目（key → 1件）
  //   shelf：'me'（人ごとの棚）/ 'shared'（共有の棚）  del：消したことを伝える（教材だけ）
  //   score：どちらの時刻もわからないとき（初めて合わせるとき）に「進んでいる方」を選ぶ物さし
  //   mid：ドライブ上の名前（中身の形を変えたときは名前を変えて、前の版の分と混ぜない）
  // ---------------------------------------------------------------------
  const statScore = r => [num(r && r.lastDay, -1), num(r && r.attempts)];
  const sizeScore = r => [Object.keys(r || {}).length, JSON.stringify(r || {}).length];
  // 配列で持つ教材（1件＝1つの key）
  function arrRead(x, key, keyOf, recOf, skip) {
    const v = x.val[key];
    const list = Array.isArray(v) ? v : (v === null || v === undefined ? [] : null);
    if (!list) return null;
    const out = {};
    for (const it of list) { if (!obj(it) || (skip && skip(it))) continue; const k = keyOf(it, x); if (!k || k in out) continue; out[k] = recOf(it); }
    return out;
  }
  function arrWrite(x, w, key, keyOf, win, dels, make, max) {
    const cur = root(x, w, key, () => []);
    let list = Array.isArray(cur) ? cur : [];
    const pos = {};
    list.forEach((it, i) => { if (obj(it)) { const k = keyOf(it, x); if (k) (pos[k] = pos[k] || []).push(i); } });
    const done = new Set();
    for (const [k, v] of Object.entries(win)) {
      if (pos[k]) { for (const i of pos[k]) list[i] = make(v, list[i]); done.add(k); continue; }
      if (max && list.length >= max) continue;
      const it = make(v, null); if (!it) continue;
      list.push(it); pos[k] = [list.length - 1]; done.add(k);
    }
    if (dels && dels.size) list = list.filter(it => !(obj(it) && dels.has(keyOf(it, x))));
    w[key] = list;
    return done;
  }
  // 記録（id → 1件）。土台は見出しで、長文は本文の指紋で対応づける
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
  function plainWrite(x, w, key, subName, win, def) {
    const r = root(x, w, key, def || (() => ({}))); const c = subName ? sub(r, subName) : r;
    for (const [k, v] of Object.entries(win)) c[k] = clone(v);
    return new Set(Object.keys(win));
  }
  // 1件だけの項目（設定など）。key は 'v' だけ
  function single(spec) {
    return Object.assign({ shelf: 'me', score: sizeScore,   // 初めて合わせるとき：設定が多い方（使いこんでいる方）
      read(x) { const v = spec.get(x); return (v === null || v === undefined) ? {} : { v }; },
      write(x, w, win) { if (!('v' in win)) return new Set(); spec.set(x, w, clone(win.v)); return new Set(['v']); } }, spec);
  }
  function settingsColl(id, app, key, local) {
    return single({ id, app, key,
      get: x => obj(x.val[key]) ? omit(x.val[key], local) : null,
      set: (x, w, v) => { const cur = obj(x.val[key]) || {}; w[key] = Object.assign(v, keep(cur, local)); } });
  }
  const deckProgress = v => { const c = v && v.cur; let p = 0; if (c) { p += (c.sets || []).filter(s => s && s.ph === 'done').length * 10 + num(c.old && c.old.i); } if (v && v.gate) p += num(v.gate.i) + (v.gate.ph === 'done' ? 1000 : 0); return p; };

  // v1.13.0 単語の意味：a の順のまま、b だけにある意味を後ろに足す
  const jaKey = m => String(m && m.ja || '').normalize('NFKC');
  function joinMeanings(a, b) {
    const out = [], seen = new Set();
    for (const m of [].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [])) { const k = jaKey(m); if (!k || seen.has(k)) continue; seen.add(k); out.push(m); }
    return out.slice(0, 30);
  }
  /** 片方が、もう片方の「はじめの3つ」だけになっているか（前の版の土台は、読むだけで4つ目からを捨てる） */
  function meaningsCut(a, b) {
    const x = Array.isArray(a.meanings) ? a.meanings : [], y = Array.isArray(b.meanings) ? b.meanings : [];
    const cut = (s, l, sv) => s.length === 3 && l.length > 3 && !sv.med && s.every((m, i) => jaKey(m) === jaKey(l[i]));
    return cut(x, y, a) || cut(y, x, b);
  }
  function newWordId() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function newPid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  // v1.13.1 前の版の土台（v1.9.0 まで）・長文（v1.5.2 まで）が読めない見出し。項目の名前（key）は「見出し」か「見出し＋教材＋単元」
  const HEAD_OLD = /^[A-Za-z~][A-Za-z0-9 '.,\-~()!?\/&]*$/;
  const wideHead = k => !HEAD_OLD.test(String(k).split('\u0001')[0]);
  const COLLS = [
    // ===== 教材（先に合わせて、増えた語・本文の記録も同じ回に入るようにする） =====
    { id: 'eigo.words', mid: 'eigo.words@2', shelf: 'me', app: 'eigo', key: E + 'words', del: true, wide: E + 'wide',
      score: r => [Array.isArray(r.units) ? r.units.length : 0, r.example ? 1 : 0, Array.isArray(r.meanings) ? r.meanings.length : 0],
      cutBy: meaningsCut,
      combine: (a, b) => { const units = [], seen = new Set(); for (const u of [].concat(a.units || [], b.units || [])) { const k = u && u.book + '\u0001' + u.unit; if (!u || seen.has(k)) continue; seen.add(k); units.push(u); } const r = Object.assign({}, a, { units: units.slice(0, 20), meanings: joinMeanings(a.meanings, b.meanings) }); for (const f of ['example', 'exampleJa', 'phonetic', 'hook', 'kind']) if (!r[f] && b[f]) r[f] = b[f]; return r; },
      read(x) { return arrRead(x, E + 'words', it => typeof it.word === 'string' ? wordKey(it.word) : '', it => tidy(it, ['id'])); },
      write(x, w, win, dels) {
        const cur = Array.isArray(x.val[E + 'words']) ? x.val[E + 'words'].length : 0;
        const done = arrWrite(x, w, E + 'words', it => typeof it.word === 'string' ? wordKey(it.word) : '', win, dels, (v, old) => {
          if (!old && !(Array.isArray(v.meanings) && v.meanings.length)) return null;   // 意味の無い語は土台が読めないので足さない
          return Object.assign({ id: old ? old.id : newWordId(), example: '', exampleJa: '' }, clone(v), { units: Array.isArray(v.units) && v.units.length ? clone(v.units) : [{ book: '未分類', unit: '単元なし' }] });
        }, Math.max(cur, 20000));
        buildWordMaps(x, w[E + 'words']);
        return done;
      } },
    { id: 'eigo.passages', shelf: 'me', app: 'eigo', key: E + 'passages', del: true, score: sizeScore,
      read(x) { return arrRead(x, E + 'passages', it => textKey(it.en), it => tidy(it)); },
      write(x, w, win, dels) { return arrWrite(x, w, E + 'passages', it => textKey(it.en), win, dels, v => clone(v), 300); } },
    { id: 'chobun.passages', shelf: 'me', app: 'chobun', key: C + 'passages', del: true, score: sizeScore,
      read(x) { return arrRead(x, C + 'passages', it => textKey(it.en), it => tidy(it, ['id'])); },
      write(x, w, win, dels) {
        const used = new Set((Array.isArray(x.val[C + 'passages']) ? x.val[C + 'passages'] : []).map(p => p && p.id));
        const done = arrWrite(x, w, C + 'passages', it => textKey(it.en), win, dels, (v, old) => {
          let id = old && old.id; if (!id) { do { id = newPid(); } while (used.has(id)); used.add(id); }
          return Object.assign({ id }, clone(v));
        }, 500);
        buildPassMaps(x, w[C + 'passages']);
        return done;
      } },
    { id: 'chobun.vocab', shelf: 'me', app: 'chobun', key: C + 'vocab', del: true, wide: C + 'wide', score: sizeScore,
      read(x) { return arrRead(x, C + 'vocab', it => typeof it.word === 'string' ? wordKey(it.word) + '\u0001' + it.book + '\u0001' + it.unit : '', it => tidy(it)); },
      write(x, w, win, dels) { return arrWrite(x, w, C + 'vocab', it => typeof it.word === 'string' ? wordKey(it.word) + '\u0001' + it.book + '\u0001' + it.unit : '', win, dels, v => clone(v), 20000); } },
    { id: 'chobun.extra', shelf: 'me', app: 'chobun', key: C + 'extra', del: true, score: r => [Array.isArray(r.l) ? r.l.length : 0],
      read(x) { const v = x.val[C + 'extra']; if (v !== null && !obj(v)) return null; const out = {}; for (const [b, l] of Object.entries(v || {})) if (Array.isArray(l)) out[b] = { l }; return out; },
      write(x, w, win, dels) { const r = root(x, w, C + 'extra', () => ({})); for (const [k, v] of Object.entries(win)) r[k] = clone(v.l || []); for (const k of dels) delete r[k]; return new Set(Object.keys(win)); } },
    // 穴埋め：問題と写真の情報は共有の棚（Aki と息子で同じ。サンプルの問題は送らない・とちゅうの取り込みは送らない）
    { id: 'an.q', shelf: 'shared', app: 'anaume', key: 'an:questions', del: true, score: sizeScore,
      read(x) {
        const v = x.val['an:questions'];
        const list = Array.isArray(v) ? v : obj(v) && Array.isArray(v.questions) ? v.questions : v == null ? [] : null;
        if (!list) return null;
        const out = {}; for (const q of list) if (obj(q) && typeof q.id === 'string' && !/^sample\d+$/.test(q.id) && !(q.id in out)) out[q.id] = tidy(q);
        return out;
      },
      write(x, w, win, dels) {
        const v = x.val['an:questions'];
        if (!('an:questions' in w) && obj(v) && Array.isArray(v.questions)) w['an:questions'] = clone(v.questions);
        return arrWrite(x, w, 'an:questions', it => typeof it.id === 'string' ? it.id : '', win, dels, val => clone(val), 20000);
      } },
    { id: 'an.src', shelf: 'shared', app: 'anaume', key: 'an:sources', del: true, score: sizeScore,
      read(x) { return arrRead(x, 'an:sources', it => typeof it.id === 'string' ? it.id : '', it => tidy(it, ['pending']), it => it.pending === true); },
      write(x, w, win, dels) { for (const k of dels) x.blobDel.push(k); return arrWrite(x, w, 'an:sources', it => typeof it.id === 'string' ? it.id : '', win, dels, v => clone(v), 5000); } },
    single({ id: 'common.subjects', mid: 'common.subjects@2', shelf: 'shared', app: 'common', key: CP + 'subjects', score: v => [num(v && v.at)],
      get: x => obj(x.val[CP + 'subjects']), set: (x, w, v) => { w[CP + 'subjects'] = v; } }),

    // ===== 記録（語ごと・本文ごと・問題ごと） =====
    { id: 'eigo.stats', shelf: 'me', app: 'eigo', key: E + 'stats', score: statScore,
      read(x) { return byWordRead.call(this, x, x.val[E + 'stats']); },
      write(x, w, win) { return byWordWrite(x, w, win, E + 'stats', null, () => ({})); } },
    { id: 'eigo.sort', shelf: 'me', app: 'eigo', key: E + 'sort', score: r => [num(r && r.d), r && r.r === 'k' ? 1 : 0],
      read(x) { return byWordRead.call(this, x, (obj(x.val[E + 'sort']) || {}).words); },
      write(x, w, win) { return byWordWrite(x, w, win, E + 'sort', 'words', () => ({ v: 1 })); } },
    { id: 'eigo.deck', shelf: 'me', app: 'eigo', key: E + 'deck', score: r => [num(r && r.ok) + num(r && r.ng), r && r.s === 'p' ? 1 : 0, num(r && r.a)],
      read(x) { return byWordRead.call(this, x, (obj(x.val[E + 'deck']) || {}).words); },
      write(x, w, win) { return byWordWrite(x, w, win, E + 'deck', 'words', () => ({ v: 1 })); } },
    // v1.13.0 覚えた後で増えた意味（語ごと。意味ごとに 0＝まだ、日＝確かめた）。どちらかで確かめていれば「確かめた」
    { id: 'eigo.newm', shelf: 'me', app: 'eigo', key: E + 'newm', score: r => [num(r && r.t)],
      join: (a, b) => { const m = Object.assign({}, obj(a.m)); for (const [k, v] of Object.entries(obj(b.m) || {})) m[k] = Math.max(num(m[k]), num(v)); return { t: Math.max(num(a.t), num(b.t)), m }; },
      read(x) { return byWordRead.call(this, x, (obj(x.val[E + 'newm']) || {}).words); },
      write(x, w, win) { return byWordWrite(x, w, win, E + 'newm', 'words', () => ({ v: 1 })); } },
    { id: 'eigo.gitem', shelf: 'me', app: 'eigo', key: E + 'grammar', score: r => [r && r.done ? 1 : 0, num(r && r.best), r && r.read ? 1 : 0],
      read(x) { const g = obj(x.val[E + 'grammar']); return Object.assign({}, obj(g && g.items) || {}); },
      write(x, w, win) { return plainWrite(x, w, E + 'grammar', 'items', win); } },
    { id: 'eigo.gq', shelf: 'me', app: 'eigo', key: E + 'grammar', score: statScore,
      read(x) { const g = obj(x.val[E + 'grammar']); return Object.assign({}, obj(g && g.q) || {}); },
      write(x, w, win) { return plainWrite(x, w, E + 'grammar', 'q', win); } },
    { id: 'chobun.rec', shelf: 'me', app: 'chobun', key: C + 'rec', score: r => [Array.isArray(r && r.reads) ? r.reads.length : 0, num(r && r.last), r && r.q ? num(r.q.n) : 0],
      read(x) { const out = {}; for (const [id, v] of Object.entries(obj(x.val[C + 'rec']) || {})) if (obj(v)) out[pidKey(x, id)] = v; return out; },
      write(x, w, win) { const c = root(x, w, C + 'rec', () => ({})), done = new Set(); for (const [k, v] of Object.entries(win)) { const id = keyPid(x, k); if (!id) continue; c[id] = clone(v); done.add(k); } return done; } },
    { id: 'chobun.wrong', shelf: 'me', app: 'chobun', key: C + 'wrong', score: r => [num(r && r.d)],
      read(x) { const out = {}; for (const [k, v] of Object.entries(obj(x.val[C + 'wrong']) || {})) { const i = k.indexOf('|'); if (i < 1 || !obj(v)) continue; out[pidKey(x, k.slice(0, i)) + k.slice(i)] = v; } return out; },
      write(x, w, win) { const c = root(x, w, C + 'wrong', () => ({})), done = new Set(); for (const [k, v] of Object.entries(win)) { const i = k.indexOf('|'); const id = keyPid(x, k.slice(0, i)); if (!id) continue; c[id + k.slice(i)] = clone(v); done.add(k); } return done; } },
    { id: 'chobun.unknown', mid: 'chobun.unknown@2', shelf: 'me', app: 'chobun', key: C + 'unknown', score: r => [num(r && r.rv), num(r && r.d), num(r && r.ok), r && r.sent ? 1 : 0, r && r.ex ? 1 : 0],
      read(x) { const out = {}; for (const u of Array.isArray(x.val[C + 'unknown']) ? x.val[C + 'unknown'] : []) { if (u && typeof u.key === 'string') out[u.key] = u; } return out; },
      write(x, w, win) {
        const arr = root(x, w, C + 'unknown', () => []); const list = Array.isArray(arr) ? arr : []; const pos = {};
        list.forEach((u, i) => { if (u && typeof u.key === 'string') pos[u.key] = i; });
        for (const [k, v] of Object.entries(win)) { if (k in pos) list[pos[k]] = clone(v); else list.push(clone(v)); }
        w[C + 'unknown'] = list; return new Set(Object.keys(win));
      } },
    // 数学：節ごとの確認テストの結果（新しく解いた方）と、第1章の練習のレベル（解いた数が多い方）
    { id: 'math.sec', shelf: 'me', app: 'math', key: MA + 'sec', score: r => [num(r && r.last), num(r && r.n)],
      read(x) { const v = x.val[MA + 'sec']; if (v !== null && !obj(v)) return null; const out = {}; for (const [k, e] of Object.entries(v || {})) if (obj(e)) out[k] = e; return out; },
      write(x, w, win) { return plainWrite(x, w, MA + 'sec', null, win); } },
    { id: 'math.practice', shelf: 'me', app: 'math', key: MA + 'practice', score: r => [num(r && r.attempts), num(r && r.at)],
      read(x) { const v = obj(x.val[MA + 'practice']); const out = {}; for (const [k, e] of Object.entries(obj(v && v.units) || {})) if (obj(e)) out[k] = e; return out; },
      write(x, w, win) { return plainWrite(x, w, MA + 'practice', 'units', win, () => ({ v: 1, units: {} })); } },
    // v1.6.0 部品のトレーナー：単元ごとの記録（新しく解いた方）・問題のもとごとの記録（新しく答えた方）
    ...Object.keys(KIT).flatMap(id => ['sec', 'items'].map(k => ({ id: id + '.' + k, shelf: 'me', app: id, key: KP(id) + k, score: r => [num(r && r.last), num(r && r.n)],
      read(x) { const v = x.val[KP(id) + k]; if (v !== null && !obj(v)) return null; const out = {}; for (const [kk, e] of Object.entries(v || {})) if (obj(e)) out[kk] = e; return out; },
      write(x, w, win) { return plainWrite(x, w, KP(id) + k, null, win); } }))),
    { id: 'an.stats', shelf: 'me', app: 'anaume', key: 'an:stats', score: r => [num(r && r.lastAt), num(r && r.attempts)],
      read(x) { const v = x.val['an:stats']; if (v !== null && !obj(v)) return null; return Object.assign({}, v || {}); },
      write(x, w, win) { return plainWrite(x, w, 'an:stats', null, win); } },

    // ===== 設定・とちゅう（1件ずつ。新しい方） =====
    settingsColl('eigo.settings', 'eigo', E + 'settings', DEVICE_LOCAL.eigo),
    settingsColl('chobun.settings', 'chobun', C + 'settings', DEVICE_LOCAL.chobun),
    settingsColl('an.settings', 'anaume', 'an:settings', DEVICE_LOCAL.anaume),
    settingsColl('math.settings', 'math', MA + 'settings', DEVICE_LOCAL.math),
    ...Object.keys(KIT).map(id => settingsColl(id + '.settings', id, KP(id) + 'settings', DEVICE_LOCAL[id])),
    settingsColl('hub.person', 'common', CP + 'hub', DEVICE_LOCAL.hub),
    // v1.5.0 新しい機能のオン・オフ（共有の棚：Aki と息子で同じ。ホームの ⚙ で変えた方）
    single({ id: 'common.features', shelf: 'shared', app: 'common', key: CP + 'features', score: v => [num(v && v.at)],
      get: x => obj(x.val[CP + 'features']), set: (x, w, v) => { w[CP + 'features'] = v; } }),
    single({ id: 'eigo.sortcfg', app: 'eigo', key: E + 'sort',
      get: x => { const d = obj(x.val[E + 'sort']); return d && (d.cfg || d.sel) ? tidy({ cfg: d.cfg, sel: d.sel }) : null; },
      set: (x, w, v) => { const r = root(x, w, E + 'sort', () => ({ v: 1 })); if (v.cfg) r.cfg = v.cfg; r.sel = v.sel || []; } }),
    single({ id: 'eigo.deckcfg', app: 'eigo', key: E + 'deck',
      get: x => { const d = obj(x.val[E + 'deck']); return d && (d.cfg || d.sel) ? tidy({ cfg: d.cfg, sel: d.sel }) : null; },
      set: (x, w, v) => { const r = root(x, w, E + 'deck', () => ({ v: 1 })); if (v.cfg) r.cfg = v.cfg; r.sel = v.sel || []; } }),
    // 今日の100語の途中と関門（id → 見出しに直して送る）
    Object.assign(single({ id: 'eigo.deckcur', app: 'eigo', key: E + 'words', score: v => [v && v.cur ? num(v.cur.d, -1) : -1, deckProgress(v)],
      get: x => { const d = obj(x.val[E + 'deck']); return d && (d.cur || d.gate) ? idsToKeys(tidy({ cur: d.cur, gate: d.gate }), x) : null; },
      set: (x, w, v) => { const r = root(x, w, E + 'deck', () => ({ v: 1 })); const b = keysToIds(v, x); r.cur = b.cur || null; r.gate = b.gate || null; } }), { keys: [E + 'words', E + 'deck'] }),
    Object.assign(single({ id: 'eigo.plan', app: 'eigo', key: E + 'plan', score: v => [num(v && v.day, -1), num(v && v.newCount)],
      get: x => obj(x.val[E + 'plan']) ? idsToKeys(x.val[E + 'plan'], x) : null,
      set: (x, w, v) => { w[E + 'plan'] = keysToIds(v, x); } }), { keys: [E + 'words', E + 'plan'] }),
    single({ id: 'eigo.gextra', app: 'eigo', key: E + 'grammar',
      get: x => { const g = obj(x.val[E + 'grammar']); return g ? tidy(keep(g, ['last', 'courses', 'course', 'user'])) : null; },
      set: (x, w, v) => { const r = root(x, w, E + 'grammar', () => ({})); for (const k of ['last', 'courses', 'course', 'user']) { if (k in v) r[k] = v[k]; else if (k === 'courses' || k === 'user') r[k] = []; } } })
  ];
  const keysOf = s => s.keys || [s.key];

  // ---------------------------------------------------------------------
  // 「日ごと」に合わせる項目（端末ごとの持ち分を足し算する。人ごとの棚）
  //   own（この端末の分）＝ 端末の記録 − 前回入れたほかの端末の分（base）
  //   dyn：欄の名前が決まっていない（穴埋めの単元ごとの時間）
  // ---------------------------------------------------------------------
  const US = '\u0001u\u0001';
  const DAYS = [
    { id: 'eigo.history', app: 'eigo', key: E + 'history', nums: ['a', 'n', 'c', 't', 'gs', 'gr', 'gc', 'fl', 'dk'], bools: ['done'], lists: ['ww', 'gw'] },
    { id: 'eigo.sortdays', app: 'eigo', key: E + 'sort', sub: 'days', nums: ['n', 'k', 'l', 'sec', 'extra'] },
    { id: 'eigo.deckdays', app: 'eigo', key: E + 'deck', sub: 'days', nums: ['sec', 'extra', 'n', 'ok', 'skim'] },
    { id: 'chobun.history', app: 'chobun', key: C + 'history', nums: ['t', 'r', 'q', 'qc'] },
    { id: 'math.history', app: 'math', key: MA + 'history', nums: ['t', 'a', 'c'] },
    ...Object.keys(KIT).map(id => ({ id: id + '.history', app: id, key: KP(id) + 'history', nums: ['t', 'a', 'c'] })),
    // 穴埋めの学習時間（本体の studylog に足す。v1.1 までの「anaume.time」は使わない）
    { id: 'an.log', app: 'anaume', key: 'an:studylog', sub: 'days', nums: ['t', 'n'], dyn: true }
  ];
  function fieldsOf(s, ...rs) {
    if (!s.dyn) return s.nums;
    const set = new Set(s.nums);
    for (const r of rs) if (r) for (const k of Object.keys(r)) if (k.startsWith(US)) set.add(k);
    return [...set];
  }
  function daysRead(x, s) {
    const r = obj(x.val[s.key]); if (!r) return {};
    const c = s.sub ? obj(r[s.sub]) || {} : r, out = {};
    for (const [day, e] of Object.entries(c)) {
      if (!DAY_RE.test(day) || !obj(e)) continue;
      const d = {};
      for (const f of s.nums) d[f] = num(e[f]);
      if (s.dyn) for (const [name, v] of Object.entries(obj(e.u) || {})) if (Array.isArray(v)) { d[US + name + '\u0001s'] = num(v[0]); d[US + name + '\u0001n'] = num(v[1]); }
      for (const f of s.bools || []) d[f] = e[f] === true;
      for (const f of s.lists || []) d[f] = Array.isArray(e[f]) ? e[f].map(id => x.idToKey[id]).filter(Boolean) : [];
      out[day] = d;
    }
    return out;
  }
  function zeroDay(s) { const d = {}; for (const f of s.nums) d[f] = 0; for (const f of s.bools || []) d[f] = false; for (const f of s.lists || []) d[f] = []; return d; }
  function addDay(s, a, b) {
    const d = zeroDay(s);
    for (const f of fieldsOf(s, a, b)) d[f] = num(a && a[f]) + num(b && b[f]);
    for (const f of s.bools || []) d[f] = !!(a && a[f]) || !!(b && b[f]);
    for (const f of s.lists || []) d[f] = [...new Set([].concat(a && Array.isArray(a[f]) ? a[f] : [], b && Array.isArray(b[f]) ? b[f] : []))].slice(0, 500);
    return d;
  }
  const numsEq = (s, a, b) => fieldsOf(s, a, b).every(f => num(a && a[f]) === num(b && b[f]));
  const isZero = (s, d) => fieldsOf(s, d).every(f => !num(d[f])) && (s.bools || []).every(f => !d[f]) && (s.lists || []).every(f => !d[f].length);
  function pickNums(s, o) { const r = {}; for (const f of fieldsOf(s, o)) if (num(o[f])) r[f] = num(o[f]); return r; }
  function writeDay(x, w, s, day, want, others) {
    const r = root(x, w, s.key, () => (s.key === 'an:studylog' ? { v: 1, since: day, days: {} } : {}));
    const c = s.sub ? sub(r, s.sub) : r;
    const e = obj(c[day]) ? c[day] : (c[day] = {});
    for (const f of s.nums) e[f] = want[f];
    if (s.dyn) {
      const u = {};
      for (const f of fieldsOf(s, want)) {
        if (!f.startsWith(US)) continue;
        const rest = f.slice(US.length), i = rest.lastIndexOf('\u0001'), name = rest.slice(0, i);
        const p = u[name] || (u[name] = [0, 0]); p[rest.slice(i + 1) === 's' ? 0 : 1] = num(want[f]);
      }
      e.u = u;
    }
    for (const f of s.bools || []) if (want[f]) e[f] = true;
    for (const f of s.lists || []) {
      const mine = Array.isArray(e[f]) ? e[f] : (e[f] = []);
      const have = new Set(mine.map(id => x.idToKey[id]).filter(Boolean));
      for (const k of others[f] || []) { if (have.has(k)) continue; const ids = x.keyToIds[k]; if (ids && ids[0]) { mine.push(ids[0]); have.add(k); } }
      if (mine.length > 500) e[f] = mine.slice(0, 500);
    }
  }

  // ---------------------------------------------------------------------
  // 合わせる（純粋な計算。通信・保存はしない）
  //   x：端末の記録 / meta：前回合わせたときの目印 / rdocs：{ me, shared } ドライブの中身 / opt.write：書きもどしてよいアプリか
  // ---------------------------------------------------------------------
  const OBSOLETE = { maps: ['eigo.words', 'chobun.unknown', 'common.subjects'], days: ['anaume.time'] };
  function prepDoc(r, shelf, prof) {
    const ok = obj(r) && r.format === 'tsubasa-sync';
    const doc = ok ? clone(r) : {};
    doc.format = 'tsubasa-sync'; doc.v = 2; doc.prof = shelf === 'shared' ? 'shared' : prof;
    delete doc.enc; delete doc.z;
    doc.maps = obj(doc.maps) || {}; doc.days = obj(doc.days) || {}; doc.devices = obj(doc.devices) || {}; doc.del = obj(doc.del) || {};
    if (shelf === 'shared') doc.img = obj(doc.img) || {};
    if (shelf === 'me') { for (const k of OBSOLETE.maps) delete doc.maps[k]; for (const k of OBSOLETE.days) delete doc.days[k]; }
    return doc;
  }
  function mergeAll(x, meta, rdocs, opt) {
    const now = opt.now || Date.now();
    const c = opt.conf;
    rdocs = rdocs || {};
    const docs = { me: prepDoc(rdocs.me, 'me', c.prof), shared: prepDoc(rdocs.shared, 'shared', c.prof) };
    meta = obj(meta) || {};
    const first = !meta.synced;
    const mapsFirst = first || !!meta.mapsUnknown;   // 語ごとの目印が読めないときも「時刻不明」として比べる
    const Mall = obj(meta.maps) || {};
    const nm = { synced: true, maps: {}, base: {} };
    const w = {};
    const stat = { got: 0, delSent: 0, delBlocked: 0, delGot: 0 };
    const imgDel = [];
    const canW = app => typeof opt.write === 'function' ? opt.write(app) : !!opt.write;

    for (const s of COLLS) {
      const mid = s.mid || s.id, doc = docs[s.shelf];
      const M = obj(Mall[mid]) || {};
      const collFirst = mapsFirst || !(mid in Mall);
      const R = obj(doc.maps[mid]) || {};
      const D = s.del ? (obj(doc.del[mid]) || {}) : null;
      if (D) for (const k of Object.keys(D)) if (typeof D[k] !== 'number' || now - D[k] > TOMB_MS) delete D[k];
      const DW = s.wide ? Object.assign({}, obj(obj(doc.delw) && doc.delw[mid])) : null;   // 新しい版で本当に消した印
      if (DW) for (const k of Object.keys(D)) if (wideHead(k) && DW[k] !== D[k]) delete D[k];
      const L = keysOf(s).some(k => unread(x, k)) ? null : s.read(x);
      if (L === null) { nm.maps[mid] = M; if (D) doc.del[mid] = D; continue; }   // 読めない・壊れている：触らない
      // この端末で消した教材（前回あったのに今は無い）→ 消した印をつける。一度にたくさん消えていたら伝えない（事故よけ）
      if (D && !collFirst) {
        const noted = s.wide && obj(x.val[s.wide]);
        const kept = s.wide && !(noted && num(noted.n) === Object.keys(L).filter(wideHead).length);   // 前の版が読み飛ばして保存した後
        const gone = Object.keys(M).filter(k => !(k in L) && !(kept && wideHead(k)) && Array.isArray(R[k]) && !(num(R[k][0]) > parseInt(String(M[k]).split('.')[1], 36)));
        if (gone.length > Math.max(20, Object.keys(M).length * 0.3)) stat.delBlocked += gone.length;
        else for (const k of gone) { D[k] = now; if (DW && wideHead(k)) DW[k] = now; stat.delSent++; if (s.id === 'an.src') imgDel.push(k); }
      }
      const out = {}, win = {}, mm = {}, cand = {}, dels = new Set();
      for (const k of new Set([...Object.keys(L), ...Object.keys(R)])) {
        let lc = null, rc = null, base = null;   // base：前に合わせた時の { h: 中身, t: 時刻 }
        if (k in L) {
          const cs = canon(L[k]), h = fnv(cs), m = typeof M[k] === 'string' ? M[k].split('.') : null;
          const t = (m && m[0] === h) ? parseInt(m[1], 36) : (collFirst ? 1 : now);
          lc = { t, v: L[k], c: cs, h };
          if (m && !collFirst) base = { h: m[0], t: parseInt(m[1], 36) };
        }
        if (D && k in D) {
          if (lc && lc.t > 1 && lc.t > D[k]) delete D[k];          // 消されたあとで、この端末で直した・入れ直した → 残す
          else { if (lc) { dels.add(k); mm[k] = lc.h + '.' + lc.t.toString(36); } continue; }
        }
        const rr = R[k];
        if (Array.isArray(rr) && rr.length === 2 && typeof rr[0] === 'number' && rr[1] && typeof rr[1] === 'object') { const cs = canon(rr[1]); rc = { t: rr[0], v: rr[1], c: cs, h: fnv(cs) }; }
        let win1 = pick(lc, rc, s.score);
        if (!win1) continue;
        // 初めて合わせるとき（どちらかの時刻が不明）は、両方の良いところを合わせる（例：同じ語の単元。NT1 と NT2）
        // v1.13.0 前に合わせたことがある語：片方だけが変わったならそちら、両方が変わったなら合わせる。前の版が意味を切ったときも合わせる
        let mix = false;
        if (s.combine && lc && rc && lc.c !== rc.c) {
          const mine = base && base.h !== lc.h, theirs = base && base.h !== rc.h && rc.t >= base.t;
          mix = !base || (mine && theirs) || !!(s.cutBy && s.cutBy(lc.v, rc.v));
          if (!mix && mine) win1 = lc; else if (!mix && theirs) win1 = rc;
        }
        if (mix) {
          const v = s.combine(win1.v, win1 === lc ? rc.v : lc.v), cs = canon(v);
          if (cs !== win1.c) win1 = { t: now, v, c: cs, h: fnv(cs) };
        }
        if (s.join && lc && rc && lc.c !== rc.c) {
          const v = s.join(lc.v, rc.v), cs = canon(v);
          win1 = cs === lc.c ? lc : cs === rc.c ? rc : { t: now, v, c: cs, h: fnv(cs) };
        }
        out[k] = [win1.t, win1.v];
        if (lc) mm[k] = lc.h + '.' + lc.t.toString(36);
        if (win1 !== lc && (!lc || win1.c !== lc.c)) { win[k] = win1.v; cand[k] = win1; }
      }
      doc.maps[mid] = out; if (D) doc.del[mid] = D;
      if (DW) {
        for (const k of Object.keys(DW)) if (DW[k] !== D[k]) delete DW[k];
        const all = obj(doc.delw) || {}; delete all[mid]; if (Object.keys(DW).length) all[mid] = DW;
        if (Object.keys(all).length) doc.delw = all; else delete doc.delw;
      }
      if ((Object.keys(win).length || dels.size) && canW(s.app)) {
        const done = s.write(x, w, win, dels);
        for (const k of done) { mm[k] = cand[k].h + '.' + cand[k].t.toString(36); stat.got++; }
        for (const k of dels) { delete mm[k]; stat.got++; stat.delGot++; }
      }
      if (s.wide && canW(s.app)) {   // 合わせた後の数にそろえる
        const n = Object.keys(s.key in w ? s.read({ val: { [s.key]: w[s.key] } }) || {} : L).filter(wideHead).length, was = obj(x.val[s.wide]);
        if (was ? num(was.n) !== n : n > 0) w[s.wide] = { n };
      }
      nm.maps[mid] = mm;
    }

    // 写真の情報（共有の棚）：この回に送った写真を足す。消したプリントの写真は外す
    const img = docs.shared.img;
    Object.assign(img, obj(opt.imgAdd) || {});
    const DS = obj(docs.shared.del['an.src']) || {};
    for (const sid of Object.keys(img)) if (sid in DS) delete img[sid];

    const dev = c.dev;
    for (const s of DAYS) {
      const doc = docs.me;
      const B = obj(obj(meta.base) && meta.base[s.id]) || {};
      const byDev = obj(doc.days[s.id]) || {};
      if (unread(x, s.key) || (s.lists && s.lists.length && !x.hasWords && x.val[s.key])) { nm.base[s.id] = B; doc.days[s.id] = byDev; continue; }
      const L = daysRead(x, s);
      const S = {};      // ほかの端末の分の合計
      for (const [d, days] of Object.entries(byDev)) {
        if (d === dev || !obj(days)) continue;
        for (const [day, rec] of Object.entries(days)) if (DAY_RE.test(day) && obj(rec)) S[day] = addDay(s, S[day], rec);
      }
      const own = {}, nb = {};
      const writable = canW(s.app);
      for (const day of new Set([...Object.keys(L), ...Object.keys(S), ...Object.keys(B)])) {
        const l = L[day] || zeroDay(s), b = B[day];
        // ほかの端末の分は減らさない（ドライブや読みこんだファイルに、前に受け取った端末の分が無くても消さない）
        const o = S[day] ? addDay(s, S[day], null) : zeroDay(s);
        if (b) for (const f of fieldsOf(s, o, b)) o[f] = Math.max(num(o[f]), num(b[f]));
        const d = zeroDay(s);
        for (const f of fieldsOf(s, l, b)) d[f] = Math.max(0, num(l[f]) - num(b && b[f]));
        for (const f of s.bools || []) d[f] = !!l[f];
        for (const f of s.lists || []) d[f] = l[f].slice();
        // 初めて合わせる端末で、記録がほかの端末の分とぴったり同じ日＝前に書き出し・読み込みで写した分 → 自分の分は0
        if (first && S[day] && L[day] && numsEq(s, l, o) && fieldsOf(s, o).some(f => num(o[f]) > 0)) for (const f of fieldsOf(s, d)) d[f] = 0;
        if (!isZero(s, d)) own[day] = pickDay(s, d);
        const want = addDay(s, d, o);
        const same = numsEq(s, want, l) && (s.bools || []).every(f => want[f] === l[f]) && (s.lists || []).every(f => want[f].every(k => l[f].includes(k)));
        if (same) { if (S[day] || b) nb[day] = pickNums(s, o); continue; }
        if (writable) { writeDay(x, w, s, day, want, o); nb[day] = pickNums(s, o); stat.got++; }
        else if (b) nb[day] = b;
      }
      byDev[dev] = own;
      doc.days[s.id] = byDev;
      nm.base[s.id] = nb;
    }
    // 穴埋めの学習時間の写し（ホーム用）を本体に合わせて作り直す。v1.1 までの「ほかの端末の分」は本体に入ったので空にする
    if (canW('anaume') && !unread(x, 'an:studylog')) {
      if ('an:studylog' in w) {
        const days = {}, all = obj(w['an:studylog'].days) || {};
        for (const k of Object.keys(all).sort().slice(-70)) { const e = all[k]; if (e && (e.t || e.n)) days[k] = [num(e.t), num(e.n)]; }
        w[ANAUME_COPY] = { v: 1, at: now, days };
      }
      const oth = obj(lsJSON(ANAUME_OTHERS));
      if (oth && obj(oth.days) && Object.keys(oth.days).length) w[ANAUME_OTHERS] = { v: 1, at: now, days: {} };
    }
    return { docs, meta: nm, writes: w, stat, imgDel };
  }
  function pickDay(s, d) {   // 送る形（0 の欄は省かない：今までの形のまま）
    if (!s.dyn) return d;
    const r = {}; for (const [k, v] of Object.entries(d)) if (!k.startsWith(US) || v) r[k] = v; return r;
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
  function dataOf(doc) { if (!obj(doc)) return ''; const d = Object.assign({}, doc); delete d.rev; delete d.savedAt; delete d.devices; delete d.enc; delete d.z; return canon(d); }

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
    'ana-write': '穴埋めの保存場所に書きこめませんでした。穴埋めを閉じてから「🔄 今すぐ同期」を押してください',
    server: 'Google 側でエラーが出ました。少しあとで自動でやり直します',
    timeout: '時間がかかりすぎたので止めました。電波のよいところで「🔄 今すぐ同期」を押してください',
    'old-server': 'Google 側（Apps Script）が古い版です。「同期のはじめかた.txt」の「v1.2 への更新」をしてください',
    'old-client': 'この画面の同期の部品が古い版です。ページを再読み込みしてください',
    'no-gzip': 'このブラウザは新しい同期の形が読めません。ブラウザを新しくしてください',
    'no-url': 'この端末で ☁ 同期をオンにしてから使ってください（同じ Apps Script の URL を使うため）',
    'peek-son': '息子さんの合言葉コード（SH1.son. で始まる長い文字）を入れてください'
  };
  const msgOf = e => MSG[e && e.code] || ('同期できませんでした：' + (e && e.message || e));

  const cacheKey = (c, f) => 'doc:' + fnv(c.url || '') + ':' + c.prof + ':' + f;
  /** 棚を受け取る。前回受け取った版と同じなら中身は送ってもらわない（端末の写しを使う） */
  async function pull(c, f) {
    const shelf = f === 'shared' ? 'shared' : c.prof;
    const cache = await IDB.get(cacheKey(c, f));
    const body = { op: 'pull', f };
    const useCache = obj(cache) && typeof cache.rev === 'number' && cache.rev > 0 && obj(cache.doc);
    if (useCache) body.haveRev = cache.rev;
    let r = await call(c, body);
    if (r.shelf !== shelf) throw err('old-server');
    if (r.same) {
      if (useCache) return { rev: r.rev, doc: cache.doc };
      delete body.haveRev; r = await call(c, body);
    }
    const doc = await unwire(r.doc);
    if (r.rev > 0 && doc) await IDB.set(cacheKey(c, f), { rev: r.rev, doc });
    return { rev: num(r.rev), doc };
  }

  // ---------------------------------------------------------------------
  // v1.9.0 おうちの人の画面：息子用の棚を「読むだけ」で受け取る（送らない・この端末の記録や写しには入れない）
  //   返すもの … { prof, savedAt, val:{ 各アプリの保存キーと同じ名前: 値 } }（日ごとの記録は端末ごとの持ち分を足したもの）
  // ---------------------------------------------------------------------
  async function peek(code) {
    const p = parseCode(code);
    if (!p || p.prof !== 'son') throw err('peek-son');
    const url = cleanUrl(conf().url);
    if (!url) throw err('no-url');
    const c = { url, prof: p.prof, key: p.key };
    const r = await call(c, { op: 'pull', f: 'me' });
    if (r.shelf !== p.prof) throw err('old-server');
    const dm = await unwire(r.doc);
    let ds = null;
    try { const r2 = await call(c, { op: 'pull', f: 'shared' }); if (r2.shelf === 'shared') ds = await unwire(r2.doc); } catch (e) { ds = null; }   // 問題の名前（無くても見られる）
    return Object.assign(peekView(dm, ds), { prof: p.prof });
  }
  function peekView(dm, ds) {
    const mapVals = (doc, mid) => { const m = obj(doc && doc.maps && doc.maps[mid]) || {}; const out = {}; for (const [k, v] of Object.entries(m)) if (Array.isArray(v) && v.length === 2 && obj(v[1])) out[k] = v[1]; return out; };
    const sumDays = id => {
      const byDev = obj(dm && dm.days && dm.days[id]) || {}, out = {};
      for (const days of Object.values(byDev)) if (obj(days)) for (const [day, rec] of Object.entries(days)) {
        if (!DAY_RE.test(day) || !obj(rec)) continue;
        const o = out[day] = out[day] || {};
        for (const [f, v] of Object.entries(rec)) { if (typeof v === 'number' && isFinite(v)) o[f] = (o[f] || 0) + v; else if (Array.isArray(v)) o[f] = [...new Set([].concat(o[f] || [], v))].slice(0, 500); }
      }
      return out;
    };
    const v = {};
    v[MA + 'sec'] = mapVals(dm, 'math.sec'); v[MA + 'history'] = sumDays('math.history');
    for (const id of Object.keys(KIT)) { v[KP(id) + 'sec'] = mapVals(dm, id + '.sec'); v[KP(id) + 'items'] = mapVals(dm, id + '.items'); v[KP(id) + 'history'] = sumDays(id + '.history'); }
    v[E + 'history'] = sumDays('eigo.history'); v[C + 'history'] = sumDays('chobun.history');
    // v1.10.0 英単語の仕分け・100語・自由練習の記録も（おうちの人の画面の「覚えるものの進み具合」）。棚では語は英語のつづり（小文字）で並ぶので、それを id にする
    v[E + 'words'] = Object.entries(mapVals(dm, 'eigo.words@2')).map(([k, w]) => Object.assign({}, w, { id: typeof w.id === 'string' && w.id ? w.id : k }));
    v[E + 'stats'] = mapVals(dm, 'eigo.stats');
    v[E + 'sort'] = { words: mapVals(dm, 'eigo.sort'), days: sumDays('eigo.sortdays') };
    v[E + 'deck'] = { words: mapVals(dm, 'eigo.deck'), days: sumDays('eigo.deckdays') };
    v['an:stats'] = mapVals(dm, 'an.stats'); v['an:studylog'] = { days: sumDays('an.log') };
    v['an:questions'] = Object.entries(mapVals(ds, 'an.q')).map(([id, q]) => Object.assign({}, q, { id }));
    // v1.12.0 英文法・長文・もっと練習・設定（どのタブを出しているか）・穴埋めの単元ごとの時間。本文の鍵は「h＋指紋」＝取り込んだ本文、「i＋番号」＝はじめからある本文
    const one = (doc, mid) => obj(mapVals(doc, mid).v), pid = k => k.charAt(0) === 'i' ? k.slice(1) : k;
    const keyed = (m, f) => { const o = {}; for (const [k, x] of Object.entries(m)) o[f(k)] = x; return o; };
    v[E + 'grammar'] = Object.assign({}, one(dm, 'eigo.gextra'), { items: mapVals(dm, 'eigo.gitem'), q: mapVals(dm, 'eigo.gq') });
    v[C + 'passages'] = Object.entries(mapVals(dm, 'chobun.passages')).map(([k, p]) => Object.assign({}, p, { id: k }));
    v[C + 'rec'] = keyed(mapVals(dm, 'chobun.rec'), pid); v[C + 'wrong'] = keyed(mapVals(dm, 'chobun.wrong'), pid);
    v[C + 'unknown'] = Object.values(mapVals(dm, 'chobun.unknown@2'));
    v[MA + 'practice'] = { v: 1, units: mapVals(dm, 'math.practice') };
    for (const id of Object.keys(KIT)) v[KP(id) + 'settings'] = one(dm, id + '.settings');
    v[CP + 'features'] = one(ds, 'common.features');
    for (const d of Object.values(v['an:studylog'].days)) { const u = {}; for (const f of Object.keys(d)) if (f.startsWith(US)) { const x = f.slice(US.length), i = x.lastIndexOf('\u0001'), n = x.slice(0, i); (u[n] || (u[n] = [0, 0]))[x.slice(i + 1) === 's' ? 0 : 1] = num(d[f]); delete d[f]; } d.u = u; }
    return { savedAt: num(dm && dm.savedAt) || Date.parse(dm && dm.savedAt) || 0, val: v };   // v1.11.0 ドライブの savedAt は文字（ISO）なので読みかえる（前は 0 になり、息子の端末が最後に送った時刻が出なかった）
  }
  const peekMessage = e => MSG[e && e.code] || ('受け取れませんでした：' + (e && e.message || e));
  /** この端末の穴埋めの記録（読むだけ）。IndexedDB が読めなければ古い localStorage を見る */
  async function anaLocal() {
    const x = { val: {}, broken: {}, raw: {}, skip: new Set(), anaCopy: null };
    await readAna(x);
    const get = k => { if (!x.skip.has('an:' + k)) return x.val['an:' + k]; try { return JSON.parse(lsGet(A + k) || 'null'); } catch (e) { return null; } };
    return { stats: get('stats'), questions: get('questions'), studylog: get('studylog') };
  }

  // ---------------------------------------------------------------------
  // 写真（穴埋めの「写真から問題」の元プリント）。1枚ずつ別のファイルでドライブの「画像」フォルダへ
  // ---------------------------------------------------------------------
  function anaSources(x, w) {
    const v = w && 'an:sources' in w ? w['an:sources'] : x.val['an:sources'];
    return (Array.isArray(v) ? v : []).filter(s => obj(s) && typeof s.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(s.id) && s.pending !== true);
  }
  async function imgUpload(c, x, sdoc, deadline) {
    if (unread(x, 'an:sources')) return { add: {}, left: 0 };
    const img = obj(sdoc && sdoc.img) || {}, D = obj(sdoc && sdoc.del && sdoc.del['an.src']) || {};
    const todo = anaSources(x).filter(s => !img[s.id] && !(s.id in D));
    const add = {}; let batch = [], pend = [], size = 0, left = todo.length;
    const flush = async () => {
      if (!batch.length) return;
      const r = await call(c, { op: 'imgPut', items: batch });
      for (const sid of pend) if (r.ids && r.ids[sid + '_i']) { add[sid] = { i: r.ids[sid + '_i'], t: r.ids[sid + '_t'] || '', at: Date.now() }; left--; }
      batch = []; pend = []; size = 0;
    };
    for (const s of todo) {
      if (Date.now() > deadline) break;
      const bi = await AnaDB.get('srcimg', s.id);
      if (!bi) { left--; continue; }      // この端末に写真が無い（ほかの端末から来たまま、まだ受け取っていない）
      const bt = await AnaDB.get('thumb', s.id);
      const di = await blobToData(bi), dt = bt ? await blobToData(bt) : '';
      if (!/^data:image\//.test(di)) { left--; continue; }
      batch.push({ name: s.id + '_i', data: di }); if (/^data:image\//.test(dt)) batch.push({ name: s.id + '_t', data: dt });
      pend.push(s.id); size += di.length + dt.length;
      if (size >= LIM.imgBatch) await flush();
    }
    await flush();
    return { add, left: Math.max(0, left) };
  }
  async function imgDownload(c, x, w, sdoc, deadline) {
    const img = obj(sdoc && sdoc.img) || {};
    const ids = anaSources(x, w).map(s => s.id).filter(id => img[id]);
    if (!ids.length) return { got: 0, left: 0 };
    const haveI = await AnaDB.keys('srcimg'), haveT = await AnaDB.keys('thumb');
    if (!haveI || !haveT) return { got: 0, left: 0 };
    const need = [];
    for (const id of ids) if (!haveT.has(id) && img[id].t) need.push({ name: id + '_t', fid: img[id].t, id, store: 'thumb' });   // 小さい方を先に
    for (const id of ids) if (!haveI.has(id)) need.push({ name: id + '_i', fid: img[id].i, id, store: 'srcimg' });
    let got = 0, i = 0;
    while (i < need.length && Date.now() < deadline) {
      const part = need.slice(i, i + 8);
      const r = await call(c, { op: 'imgGet', items: part.map(p => ({ name: p.name, fid: p.fid })) });
      const more = new Set(r.more || []);
      for (const p of part) {
        const d = r.data && r.data[p.name];
        if (!d) continue;
        const b = dataToBlob(d); if (b && await AnaDB.put(p.store, p.id, b)) got++;
      }
      const adv = part.length - part.filter(p => more.has(p.name)).length;   // 返しきれなかった分（後ろの方）は次にもう一度
      if (!adv) break;
      i += adv;
    }
    return { got, left: Math.max(0, need.length - i) };
  }
  // 「見るときだけ受け取る」端末（または、まだ受け取っていない写真）：穴埋めが写真を開くときに呼ぶ
  const imgWait = new Map(); let imgRunning = 0; const imgQueue = [];
  async function fetchImage(store, id) {
    const c = conf();
    if (!c.on || !c.url || !c.key || c.photo === 'none' || !/^[A-Za-z0-9_-]{1,40}$/.test(String(id))) return null;
    const name = id + (store === 'thumb' ? '_t' : '_i');
    if (imgWait.has(name)) return imgWait.get(name);
    const p = (async () => {
      if (imgRunning >= 3) await new Promise(r => imgQueue.push(r));     // 一度に3枚まで
      imgRunning++;
      try { const r = await call(c, { op: 'imgGet', items: [{ name }] }); return dataToBlob(r.data && r.data[name]); }
      catch (e) { return null; }
      finally { imgRunning--; const n = imgQueue.shift(); if (n) n(); }
    })();
    imgWait.set(name, p);
    const b = await p;
    if (!b) setTimeout(() => imgWait.delete(name), 60e3);   // 取れなかったら1分後にまた試せる
    return b;
  }


  // ---------------------------------------------------------------------
  // 取り込み用フォルダ（v1.3.0）。ドライブの「取り込み（Aki用／息子用）」に置いた教材パックを読み、
  // どのアプリのものか見分けて、そのアプリを開いたときに「📥 取り込む」を出す。
  // 取り込みそのものは各アプリのいつもの取り込み画面（重複の確認つき）で行う。渡したら印をつけ、
  // 取り込む先のアプリ全部に渡したら、ドライブの「取り込み済み」フォルダへ移す（ほかの端末で二重に取り込まない）。
  // ---------------------------------------------------------------------
  const APP_NAME = { eigo: '英語の土台', chobun: '英語の長文', anaume: '穴埋め', math: '数学' };
  const APP_FILE = { eigo: '英語の土台トレーナー.html', chobun: '英語の長文トレーナー.html', anaume: 'じぶん穴埋めトレーナー.html', math: '数学トレーナー.html' };
  for (const [id, k] of Object.entries(KIT)) { APP_NAME[id] = k.name; APP_FILE[id] = k.file; }
  const inboxKey = c => 'inbox:' + fnv(c.url || '') + ':' + c.prof;
  /** ファイルの中身から、取り込む先のアプリを見分ける。{ apps:[...], what } か { error } */
  function classify(text) {
    let t = String(text || '').replace(/^﻿/, '').trim();
    const fence = /```(?:json)?\s*([\s\S]*?)```/.exec(t); if (fence && !/^[\[{]/.test(t)) t = fence[1].trim();
    let j; try { j = JSON.parse(t); } catch (e) { return { error: 'JSON として読めません（AIの答えの前後の文字が入っていないか確かめてください）' }; }
    const f = obj(j) && typeof j.format === 'string' ? j.format : '';
    if (/-backup$/.test(f) || f === 'tsubasa-sync-backup' || f === 'tsubasa-sync-export' || f === 'tsubasa-sync') return { error: 'バックアップ・同期データは「置きかえ」になるので、自動では取り込みません。そのアプリの「バックアップから戻す」で読みこんでください' };
    if (f === 'dokugaku-anaume-photopack') return { apps: ['anaume'], what: '穴埋めの単元パック' };
    if (f === 'dokugaku-anaume' || (obj(j) && Array.isArray(j.questions) && !f)) return obj(j) && Array.isArray(j.questions) && j.questions.length ? { apps: ['anaume'], what: `穴埋めの問題 ${j.questions.length}問` } : { error: '問題が1問も入っていません' };
    const words = Array.isArray(j) ? j : obj(j) && Array.isArray(j.words) ? j.words : [];
    if (f === 'dokugaku-eigo-pack' || f === 'dokugaku-eigo-words' || (!f && (words.length || (obj(j) && (Array.isArray(j.passages) || Array.isArray(j.grammar)))))) {
      const ps = obj(j) && Array.isArray(j.passages) ? j.passages.length : 0, gs = obj(j) && Array.isArray(j.grammar) ? j.grammar.length : 0;
      const apps = [];
      if (words.length || gs) apps.push('eigo');
      if (ps) apps.push('chobun');
      if (!apps.length) return { error: '単語・文法・本文のどれも入っていません' };
      return { apps, what: [words.length ? `単語 ${words.length}語` : '', gs ? `文法 ${gs}項目` : '', ps ? `本文 ${ps}件` : ''].filter(Boolean).join('・') };
    }
    return { error: f ? `「${String(f).slice(0, 40)}」の形には対応していません` : 'どのアプリの教材パックか分かりませんでした' };
  }
  let inboxItems = null;
  async function inboxLoad(c) { if (inboxItems) return inboxItems; const v = await IDB.get(inboxKey(c)); inboxItems = obj(v) && Array.isArray(v.items) ? v.items : []; return inboxItems; }
  async function inboxRefresh(c, deadline) {
    const r = await call(c, { op: 'inboxList' });
    const files = Array.isArray(r.files) ? r.files : [];
    const byId = {}; for (const it of await inboxLoad(c)) byId[it.id] = it;
    const items = [];
    for (const f of files) {
      if (!obj(f) || typeof f.id !== 'string') continue;
      let it = byId[f.id];
      if (!it || it.size !== f.size || it.at !== f.at) {
        if (num(f.size) > 25e6) it = { error: 'ファイルが大きすぎます（25MBまで）' };
        else if (Date.now() > deadline) continue;           // 時間切れ：次の回に
        else {
          let g = null; try { g = await call(c, { op: 'inboxGet', id: f.id }); } catch (e) { if (e.code === 'offline') throw e; it = { error: '読めませんでした（' + e.code + '）' }; }
          if (g) { const cl = classify(g.text); it = cl.error ? cl : Object.assign(cl, { text: g.text }); }
        }
        it = Object.assign(it, { id: f.id, name: String(f.name || ''), size: f.size, at: f.at });
      }
      it.mark = obj(f.mark) || {};
      items.push(it);
    }
    inboxItems = items;
    await IDB.set(inboxKey(c), { items, at: Date.now() });
    return items;
  }
  const inboxFor = app => (inboxItems || []).filter(it => !it.error && Array.isArray(it.apps) && it.apps.includes(app) && !(it.mark && it.mark[app]));
  async function inboxMark(it, app) {
    const c = conf();
    it.mark = Object.assign({}, it.mark, { [app]: Date.now() });
    const all = it.apps.every(a => it.mark[a]);
    try { await call(c, { op: 'inboxMark', id: it.id, app, all }); } catch (e) { /* つながらない：次の同期でまた出るだけ */ }
    await IDB.set(inboxKey(c), { items: inboxItems, at: Date.now() });
  }
  /** アプリのいつもの取り込み画面に渡す（アプリの中の関数を使う。無ければ渡さない） */
  function handOff(app, items) {
    const g = window;
    const file = it => new File([it.text], it.name || 'pack.json', { type: 'application/json' });
    if (app === 'eigo' && typeof g.batchPickFiles === 'function' && typeof g.setView === 'function') {
      g.setView('add'); if (typeof g.setAddMode === 'function') g.setAddMode('file');
      g.batchPickFiles(items.map(file));
      setTimeout(() => { const el = document.getElementById('fileImportResult'); if (el) el.scrollIntoView({ block: 'start' }); }, 300);
      return items;
    }
    if (app === 'chobun' && typeof g.setView === 'function') {
      g.setView('add');
      const it = items[0];
      const inp = document.getElementById('pkFile');
      if (!inp || typeof DataTransfer === 'undefined') return [];
      const dt = new DataTransfer(); dt.items.add(file(it)); inp.files = dt.files;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      setTimeout(() => inp.scrollIntoView({ block: 'center' }), 300);
      return [it];
    }
    if (app === 'anaume') {
      const it = items[0];
      let j = null; try { j = JSON.parse(String(it.text).trim()); } catch (e) { /* 下で */ }
      if (j && j.format === 'dokugaku-anaume-photopack') {
        // eslint-disable-next-line no-undef
        if (typeof DataBox !== 'undefined' && DataBox.fromText) { DataBox.fromText(it.text); return [it]; }
        return [];
      }
      const area = document.getElementById('pasteArea');
      if (!area || typeof g.importFromPaste !== 'function' || typeof g.setView !== 'function') return [];
      g.setView('add'); area.value = String(it.text).trim();
      g.importFromPaste('merge');
      setTimeout(() => { const el = document.getElementById('validationResult'); if (el) el.scrollIntoView({ block: 'start' }); }, 300);
      return [it];
    }
    return [];
  }
  let bannerHidden = false;
  function banner() {
    if (!APPS.includes(APP)) return;
    let el = $('sync-inbox');
    const list = inboxFor(APP);
    if (!list.length || bannerHidden) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'sync-inbox';
      el.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9998;max-width:94vw;padding:10px 12px;border-radius:14px;background:#1e3a8a;color:#fff;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.4);display:flex;gap:8px;align-items:center;flex-wrap:wrap';
      document.body.appendChild(el);
    }
    const first = list[0];
    el.innerHTML = `<span>📥 ドライブに教材パックがあります：<b>${esc(first.name)}</b>${list.length > 1 ? `ほか${list.length - 1}つ` : ''}（${esc(first.what || '')}）</span>
      <button type="button" id="sync-inbox-go" style="background:#facc15;color:#111;border:0;border-radius:10px;padding:6px 12px;font-weight:700;cursor:pointer">取り込む</button>
      <button type="button" id="sync-inbox-later" style="background:transparent;color:#fff;border:1px solid #93c5fd;border-radius:10px;padding:6px 10px;cursor:pointer">あとで</button>`;
    $('sync-inbox-later').onclick = () => { bannerHidden = true; banner(); };
    $('sync-inbox-go').onclick = inboxGo;
  }
  async function inboxGo() {
    let done = [];
    try { done = handOff(APP, inboxFor(APP)); } catch (e) { done = []; }
    if (!done.length) { toast('取り込み画面を開けませんでした。アプリの「取り込む」から選んでください', true); return; }
    for (const it of done) await inboxMark(it, APP);
    banner();
  }
  // ホームの大きなボタンから来たとき：そのアプリですぐ取り込みの確認画面へ
  const OPEN_KEY = CP + 'sync:openInbox';
  function openedFromHome() {
    const o = obj(lsJSON(OPEN_KEY));
    if (!o || o.app !== APP || Date.now() - num(o.at) > 120e3) return false;
    lsDel(OPEN_KEY); return true;
  }
  /** ホームの「取り込み待ち」の大きな枠（待ちがあるアプリごとにボタン） */
  function homeCard() {
    if (APP) return;
    const line = $('sync-status'); if (!line || !line.parentNode) return;
    let card = $('sync-inbox-card');
    const c = conf();
    const apps = c.on ? APPS.filter(a => inboxFor(a).length) : [];
    const bad = c.on ? (inboxItems || []).filter(it => it.error).length : 0;
    if (!apps.length && !bad) { if (card) card.remove(); return; }
    if (!card) { card = document.createElement('div'); card.id = 'sync-inbox-card'; line.parentNode.insertBefore(card, line.nextSibling); }
    card.style.cssText = 'margin:0 0 16px;padding:16px;border-radius:18px;background:linear-gradient(135deg,#1e3a8a,#1e40af);border:2px solid #60a5fa;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.35)';
    const btns = apps.map(a => {
      const list = inboxFor(a);
      return `<a href="${esc(APP_FILE[a])}" data-app="${a}" class="sync-inbox-open" style="display:block;margin-top:10px;padding:14px 16px;border-radius:14px;background:#facc15;color:#111827;text-decoration:none;font-weight:800;font-size:18px;line-height:1.35">
        📥 ${esc(APP_NAME[a])}に取り込む（${list.length}つ）<span style="float:right">→</span>
        <span style="display:block;font-size:13px;font-weight:600;color:#374151;margin-top:2px">${esc(list.map(it => it.name).slice(0, 3).join('、'))}${list.length > 3 ? ' ほか' : ''}</span></a>`;
    }).join('');
    card.innerHTML = `<div style="font-size:19px;font-weight:800">📥 ドライブに新しい教材があります</div>
      ${apps.length ? '<div style="font-size:14px;color:#dbeafe;margin-top:4px">押すとアプリが開いて、取り込みの確認画面が出ます。「取り込む」を押せば完了です。</div>' : ''}
      ${btns}
      ${bad ? `<div style="margin-top:10px;font-size:14px;color:#fde68a">⚠ 取り込めないファイルが${bad}つあります（⚙ の「同期」の下に理由）</div>` : ''}`;
    card.querySelectorAll('.sync-inbox-open').forEach(el => el.addEventListener('click', () => { lsSet(OPEN_KEY, { app: el.dataset.app, at: Date.now() }); }));
  }

  // ---------------------------------------------------------------------
  // 1回の同期：受け取る → 写真を送る → 合わせる → 送る（ぶつかったらやり直す）→ 端末に書きもどす → 写真を受け取る
  // ---------------------------------------------------------------------
  let busy = null, lastInbox = 0;
  const INBOX_GAP = 10 * 60e3;
  function withLock(fn) {
    if (busy) return busy;
    busy = Promise.resolve().then(fn);
    return busy.finally(() => { busy = null; });
  }
  function aliveApps() {
    const out = {};
    for (const a of APPS) { const t = Number(lsGet(ALIVE + a)); out[a] = t && Date.now() - t < ALIVE_MS; }
    return out;
  }
  function writableFn(home) {
    if (!home) return () => false;
    const alive = aliveApps();
    return app => app === 'common' || !alive[app];
  }
  async function applyWrites(x, writes) {
    const lsKeys = [], anKeys = [];
    for (const k of Object.keys(writes)) {
      const isAn = k.startsWith('an:');
      const cur = isAn ? x.val[k] : (k in x.val ? x.val[k] : lsJSON(k));
      if (canon(writes[k]) === canon(cur)) continue;
      (isAn ? anKeys : lsKeys).push(k);
    }
    const done = [];
    const rollback = () => { for (const d of done) { if (x.raw[d] === null || x.raw[d] === undefined) lsDel(d); else lsSet(d, x.raw[d]); } };
    for (const k of lsKeys) {
      if (!x.raw.hasOwnProperty(k)) x.raw[k] = lsGet(k);
      if (!lsSet(k, writes[k])) { rollback(); throw err('quota'); }
      done.push(k);
    }
    if (anKeys.length) {
      const m = new Map();
      if (x.anaMigrate && x.anaCopy) {     // まだ引っこしていない端末：穴埋めと同じやり方で引っこしも済ませる
        for (const [k, v] of x.anaCopy) m.set(k, v);
        m.set('__migrated', JSON.stringify({ at: Date.now(), from: 'localStorage', app: 'sync ' + VERSION, keys: [...x.anaCopy.keys()] }));
      } else if (x.anaMigrate) m.set('__migrated', JSON.stringify({ at: Date.now(), from: 'sync ' + VERSION, keys: [] }));
      for (const k of anKeys) m.set(k.slice(3), JSON.stringify(writes[k]));
      if (!(await AnaDB.kvPut(m))) { rollback(); throw err('ana-write'); }
      if (x.anaMigrate) lsSet(A + 'storage', { where: 'idb', at: Date.now(), from: 'sync ' + VERSION });
      done.push(...anKeys);
    }
    if (x.blobDel.length) await AnaDB.del(x.blobDel);
    return done;
  }
  /** 前回合わせたときの目印を読む。日ごとの分（base）は localStorage、語ごとの目印（maps）は IndexedDB。
   *  maps が読めないときは mapsUnknown にして「どちらが新しいか不明」として比べる（端末の記録で上書きしない・消したことも伝えない） */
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
  async function resetMeta() {
    for (const p of Object.keys(PROFILES)) { lsDel(META_KEY + p); await IDB.set('maps:' + p, undefined); await IDB.set('meta:' + p, undefined); }
  }
  function takeLock() {
    const l = obj(lsJSON(LOCK_KEY));
    // アプリの画面が持っている鍵は、そのアプリがもう開いていなければ無視する（閉じたページの鍵が残ってホームを止めないように。
    // 重なっても、ドライブは版の番号で守られ、アプリの画面は端末に書きこまないので記録はこわれない）
    const stale = l && APPS.includes(l.app) && l.app !== APP && !aliveApps()[l.app];
    if (l && l.by !== conf().dev + APP && Date.now() - num(l.at) < LIM.lock && !stale) return false;
    lsSet(LOCK_KEY, { by: conf().dev + APP, app: APP, at: Date.now() }); return true;
  }
  function dropLock() { const l = obj(lsJSON(LOCK_KEY)); if (l && l.by === conf().dev + APP) lsDel(LOCK_KEY); }
  function saveState(p) { const s = Object.assign(obj(lsJSON(STATE_KEY)) || {}, p); lsSet(STATE_KEY, s); render(); return s; }

  async function syncOnce(o) {
    o = o || {};
    const c = conf();
    if (!c.on || !c.url || !c.key || !c.prof) return { skipped: true };
    return withLock(async () => {
      if (!takeLock()) return { skipped: true, busy: true };
      const step = name => saveState({ running: true, runAt: Date.now(), step: name });
      step('じゅんび');
      const seq0 = changeSeq, t0 = Date.now();
      const home = !!o.home && !APP;
      const apps = APP ? [APP] : null;
      let timer = null;
      const limit = new Promise((_, rej) => { timer = setTimeout(() => rej(err('timeout')), LIM.total); });
      try {
        return await Promise.race([limit, (async () => {
          const meta = await loadMeta(c.prof);
          step('受け取り');
          const pulled = { shared: await pull(c, 'shared'), me: await pull(c, 'me') };
          let x = await readLocal(apps);
          // 写真を送る（この端末で撮ってまだドライブに無い分。時間を決めて、残りは次の回）
          let up = { add: {}, left: 0 };
          if (!APP || APP === 'anaume') { step('写真を送る'); up = await imgUpload(c, x, pulled.shared.doc, Date.now() + LIM.imgTime); }
          step('合わせる');
          let result = null, pushed = false;
          for (let tries = 0; tries < 5; tries++) {
            if (tries) x = await readLocal(apps);
            result = mergeAll(x, meta, { me: pulled.me.doc, shared: pulled.shared.doc }, { conf: c, write: writableFn(home), imgAdd: up.add });
            result.x = x;
            let conflict = false;
            for (const f of ['shared', 'me']) {
              const d = result.docs[f];
              const changed = dataOf(d) !== dataOf(pulled[f].doc);
              const dv = d.devices[c.dev];
              const stale = f === 'me' && (!dv || Date.now() - num(dv.last) > 6 * 3600e3 || dv.name !== (c.name || '') || dv.v !== VERSION);
              if (!changed && !stale) continue;
              d.devices[c.dev] = { name: c.name || '', last: Date.now(), v: VERSION };
              step('送る');
              const r = await call(c, { op: 'push', f, baseRev: num(pulled[f].rev), doc: await wire(d) });
              if (r.error === 'conflict') { pulled[f] = { rev: num(r.rev), doc: await unwire(r.doc) }; conflict = true; break; }
              d.rev = r.rev; pulled[f] = { rev: r.rev, doc: d }; pushed = true;
              await IDB.set(cacheKey(c, f), { rev: r.rev, doc: d });
            }
            if (!conflict) break;
            result = null;
          }
          if (!result) throw err('conflict');
          step('書きこみ');
          const wrote = await applyWrites(result.x, result.writes);
          await saveMeta(c.prof, result.meta);
          if (APP && changeSeq === seq0) dirty = false;
          if (home) for (const a of APPS) { const p = Number(lsGet(PENDING + a)); if (p && p < t0 && !aliveApps()[a]) lsDel(PENDING + a); }
          // 消した教材の写真をドライブから片づける（ゴミ箱へ。30日は戻せる）
          if (result.imgDel.length) { try { await call(c, { op: 'imgDel', items: result.imgDel.flatMap(id => [id + '_i', id + '_t']) }); } catch (e) { /* 次はない。写真が残るだけ */ } }
          // 写真を受け取る（ホーム・「全部自動で受け取る」端末・穴埋めが開いていない）
          let down = { got: 0, left: 0 };
          if (home && c.photo === 'all' && !aliveApps().anaume && !unread(result.x, 'an:sources')) {
            step('写真を受け取る');
            const budget = Math.min(LIM.imgTime, LIM.total - (Date.now() - t0) - 15e3);
            if (budget > 3e3) { try { down = await imgDownload(c, result.x, result.writes, pulled.shared.doc, Date.now() + budget); } catch (e) { down = { got: 0, left: -1 }; } }
          }
          // 取り込み用フォルダを見る（古い Google 側では何もしない）
          let inboxErr = '';
          if (APP && Date.now() - lastInbox < INBOX_GAP) inboxErr = (obj(lsJSON(STATE_KEY)) || {}).inboxErr || '';   // v1.11.0 学習中は10分に1回だけ見る（回数を増やさない）
          else if (Date.now() - t0 < LIM.total - 20e3) {
            step('取り込み用フォルダ'); lastInbox = Date.now();
            try { await inboxRefresh(c, Date.now() + Math.min(30e3, LIM.total - (Date.now() - t0) - 15e3)); } catch (e) { inboxErr = e.code || 'server'; }
          }
          const st = saveState({ running: false, at: Date.now(), ok: true, error: '', step: '', inboxErr, got: wrote.length ? result.stat.got : 0, pushed, devices: result.docs.me.devices, dev: c.dev,
            imgUpLeft: up.left, imgDownLeft: down.left, imgGot: down.got, delBlocked: result.stat.delBlocked, delSent: result.stat.delSent, delGot: result.stat.delGot });
          banner();
          return { ok: true, wrote, pushed, stat: result.stat, img: { up: Object.keys(up.add).length, upLeft: up.left, got: down.got, left: down.left }, state: st };
        })()]);
      } catch (e) {
        const where = (obj(lsJSON(STATE_KEY)) || {}).step || '';
        saveState({ running: false, ok: false, error: e.code || 'server', errStep: where, errAt: Date.now() });
        return { ok: false, error: e.code || 'server', step: where, message: msgOf(e) + (e.code === 'timeout' && where ? `（「${where}」で止まりました）` : '') };
      } finally { clearTimeout(timer); dropLock(); }
    });
  }

  // ---------------------------------------------------------------------
  // 控え（同期を始める前の端末の記録。穴埋めの問題・記録も入れる。写真は入れない）
  // ---------------------------------------------------------------------
  async function snapshot() {
    const keys = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !(k.startsWith('dokugaku-') || k.startsWith('tsubasa-'))) continue;
        if (k.startsWith(CP + 'sync:')) continue;
        keys[k] = localStorage.getItem(k);
      }
    } catch (e) { /* 読めた分だけ */ }
    const snap = { format: 'tsubasa-sync-backup', v: 2, at: new Date().toISOString(), note: '同期を始める前の、この端末の記録（穴埋めの問題・記録も入っています。写真は入っていません）', keys };
    const m = await AnaDB.kvAll();
    if (m && m.size) { snap.anaume = {}; for (const [k, v] of m) if (k !== 'undo' && typeof v === 'string') snap.anaume[k] = v; }
    return snap;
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
  async function restoreSnapshot(snap) {
    if (!snap || snap.format !== 'tsubasa-sync-backup' || !obj(snap.keys)) throw new Error('控えのファイルではありません');
    setConf({ on: false });
    for (const [k, v] of Object.entries(snap.keys)) {
      if (typeof v !== 'string' || !(k.startsWith('dokugaku-') || k.startsWith('tsubasa-')) || k.startsWith(CP + 'sync:')) continue;
      if (!lsSet(k, v)) throw err('quota');
    }
    if (obj(snap.anaume)) {
      const m = new Map(); for (const [k, v] of Object.entries(snap.anaume)) if (typeof v === 'string') m.set(k, v);
      if (m.size && !(await AnaDB.kvPut(m))) throw new Error('穴埋めの保存場所に戻せませんでした（穴埋めを閉じてからもう一度）');
    }
    await resetMeta();   // 戻したあとで同期をはじめても「消した」と取りちがえないように、目印は捨てる
  }

  // ---------------------------------------------------------------------
  // 手動の書き出し・読み込み（同期データの形。読み込みは「合わせる」だけで、消さない）
  // ---------------------------------------------------------------------
  async function exportDoc() {
    const c = conf();
    const prof = c.prof || c.bound;
    if (!prof) throw new Error('まだだれの記録か決まっていません（先に同期を設定してください）');
    const meta = await loadMeta(prof);
    const r = mergeAll(await readLocal(null), meta, null, { conf: Object.assign({}, c, { prof }), write: false });
    r.docs.me.devices[c.dev] = { name: c.name || '', last: Date.now(), v: VERSION };
    return { format: 'tsubasa-sync-export', v: 2, prof, exportedAt: new Date().toISOString(), me: r.docs.me, shared: r.docs.shared };
  }
  async function importDoc(j) {
    const c = conf();
    if (!obj(j) || !(j.format === 'tsubasa-sync' || j.format === 'tsubasa-sync-export')) throw new Error('同期データのファイルではありません');
    const prof = c.prof || c.bound;
    if (!prof) throw new Error('先に同期を設定してください（だれの記録かを決めるため）');
    if (j.prof !== prof) throw new Error(`このファイルは「${PROFILES[j.prof] || j.prof}」の記録です。この端末（${PROFILES[prof]}）には読みこめません`);
    const rdocs = j.format === 'tsubasa-sync' ? { me: j, shared: null } : { me: j.me, shared: j.shared };
    return withLock(async () => {
      const meta = await loadMeta(prof);
      const x = await readLocal(null);
      const r = mergeAll(x, meta, rdocs, { conf: Object.assign({}, c, { prof }), write: writableFn(true) });
      const wrote = await applyWrites(x, r.writes);
      await saveMeta(prof, r.meta);
      return { wrote, got: r.stat.got };
    });
  }

  // ---------------------------------------------------------------------
  // アプリの画面（土台・長文・穴埋め）：変わったら少し待って送る。書きもどしはしない
  // ---------------------------------------------------------------------
  let dirty = false, timer = null, lastPush = 0, changeSeq = 0;
  let dirtyAt = 0, pushing = false, fails = 0;   // dirtyAt＝まだ送っていない変更のうち、いちばん古いものの時刻
  const PENDING = CP + 'sync:pending:';
  const WATCH = Object.assign({ eigo: E, chobun: C, math: MA }, Object.fromEntries(Object.keys(KIT).map(id => [id, KP(id)])))[APP];
  const IGNORE = /:(undo|autobackup|__test|storage|photobatch)$/;
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(pushNow, Math.max(0, ms)); }
  /** 次に送ってよい時刻（前に送ってから90秒。失敗が続いたら 90秒→3分→5分） */
  function nextOk() { return lastPush + Math.min(PUSH_MIN_GAP * Math.pow(2, Math.max(0, fails - 1)), PUSH_RETRY_MAX); }
  function touch(key) {      // 穴埋めは IndexedDB に保存するので、穴埋めの保存から直接呼んでもらう
    if (!APP || (typeof key === 'string' && IGNORE.test(':' + key))) return;
    const now = Date.now();
    changeSeq++;
    if (!dirty || !dirtyAt) { dirtyAt = now; if (conf().on) lsSet(PENDING + APP, String(now)); }
    dirty = true;
    // 手が止まって30秒 か、最初の変更から2分 の早い方（続けて答えていても必ず送る）
    schedule(Math.max(Math.min(now + PUSH_DELAY, dirtyAt + PUSH_MAX_WAIT), nextOk()) - now);
  }
  async function pushNow() {
    if (!dirty || !conf().on || pushing) return;   // 送っている最中なら、終わったところで予約し直す（下）
    const wait = nextOk() - Date.now();
    if (wait > 0 && document.visibilityState !== 'hidden') { schedule(wait); return; }
    clearTimeout(timer);
    pushing = true; lastPush = Date.now();
    const seq = changeSeq;
    let r = null;
    try { r = await syncOnce({ home: false }); } catch (e) { r = { ok: false }; }
    pushing = false;
    if (r && r.ok) fails = 0; else if (!(r && r.skipped)) fails++;
    if (r && r.ok && !dirty) { dirtyAt = 0; lsDel(PENDING + APP); return; }
    if (!conf().on) return;
    dirty = true;
    if (r && r.ok) { if (changeSeq !== seq) dirtyAt = lastPush; schedule(nextOk() - Date.now()); }   // 送っている間に変わった分
    else if (r && r.busy) { fails = 0; lastPush = Date.now() - PUSH_MIN_GAP + PUSH_DELAY; schedule(PUSH_DELAY); }   // ほかの画面の同期と重なった：30秒後にもう一度
    else schedule(nextOk() - Date.now());
  }
  function beat() { if (document.visibilityState !== 'hidden') lsSet(ALIVE + APP, String(Date.now())); }
  if (APPS.includes(APP)) {
    if (WATCH) {
      try {
        const orig = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          const r = orig.apply(this, arguments);
          try { if (this === window.localStorage && typeof k === 'string' && k.startsWith(WATCH) && !IGNORE.test(k)) touch(k); } catch (e) { /* 学習は止めない */ }
          return r;
        };
      } catch (e) { /* 見張れなくても学習は動く */ }
    }
    beat(); setInterval(beat, 20e3);
    setTimeout(async () => {
      const c = conf(); if (!(c.on && c.prof)) return;
      await inboxLoad(c);
      if (openedFromHome() && inboxFor(APP).length) inboxGo(); else banner();
    }, 1500);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { lsDel(ALIVE + APP); if (dirty) pushNow(); }
      else { beat(); if (dirty) schedule(Math.min(PUSH_DELAY, Math.max(0, nextOk() - Date.now()))); }
    });
    window.addEventListener('online', () => { if (dirty) { fails = 0; schedule(1000); } });
    // 前に閉じた時に送れなかった分があれば、開いて少ししてから送る
    if (lsGet(PENDING + APP) && conf().on) { dirty = true; dirtyAt = Date.now(); schedule(3000); }
    window.addEventListener('pagehide', () => { lsDel(ALIVE + APP); if (busy) dropLock(); });   // 閉じたページの鍵が残って、ホームの同期を止めないように
  }

  // ---------------------------------------------------------------------
  // ホーム：開いたら合わせる。端末の記録が変わったら1回だけ読み直して表示を新しくする
  // ---------------------------------------------------------------------
  let homeMounted = false, lastHomeSync = 0;
  async function homeSync(manual) {
    lastHomeSync = Date.now();
    const r = await syncOnce({ home: true });
    const warn = r && r.ok && r.stat && r.stat.delBlocked ? `この端末で教材がたくさん（${r.stat.delBlocked}件）消えていたので、ほかの端末には「消した」と伝えず、ドライブから戻しました` : '';
    if (r && r.ok && r.wrote && r.wrote.length) {
      let recent = 0; try { recent = Number(sessionStorage.getItem(RELOAD_KEY)) || 0; } catch (e) { /* */ }
      const logOpen = location.hash === '#log';
      if (!logOpen && Date.now() - recent > 20e3) {
        try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); if (warn) sessionStorage.setItem(RELOAD_KEY + ':warn', warn); } catch (e) { /* */ }
        location.reload(); return r;
      }
      toast(warn || ('ほかの端末の記録を受け取りました' + (logOpen ? '（ホームに戻ると数字に入ります）' : '')), !!warn);
    } else if (warn) toast(warn, true);
    else if (manual) toast(r && r.ok ? '同期しました' + (r.img && r.img.left > 0 ? `（写真はあと${r.img.left}枚。次の同期で受け取ります）` : '') : (r && r.message) || '同期できませんでした', !(r && r.ok));
    return r;
  }
  function home() {
    if (homeMounted || APP) return; homeMounted = true;
    render();
    if (conf().on && conf().prof) inboxLoad(conf()).then(render);
    try { const wmsg = sessionStorage.getItem(RELOAD_KEY + ':warn'); if (wmsg) { sessionStorage.removeItem(RELOAD_KEY + ':warn'); setTimeout(() => toast(wmsg, true), 500); } } catch (e) { /* */ }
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
    clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, warn ? 6000 : 3200);
  }
  function statusLine() {
    const c = conf(), s = obj(lsJSON(STATE_KEY)) || {};
    if (!c.on) return '';
    if (s.running && Date.now() - num(s.runAt) < LIM.total + 10e3) return '☁ 同期中…' + (s.step ? `（${s.step}）` : '');
    if (s.running) return '⚠ 前の同期が途中で止まりました' + (s.step ? `（「${s.step}」のところ）` : '') + '。「🔄 今すぐ同期」を押してください';
    if (s.ok === false && s.error) return (s.error === 'offline' ? '☁ ' : '⚠ ') + (MSG[s.error] || '同期できませんでした') + (s.error === 'timeout' && s.errStep ? `（「${s.errStep}」で止まりました）` : '');
    const img = [num(s.imgUpLeft) > 0 ? `送る写真あと${s.imgUpLeft}枚` : '', num(s.imgDownLeft) > 0 ? `受け取る写真あと${s.imgDownLeft}枚` : ''].filter(Boolean).join('・');
    const wait = APPS.map(a => [a, inboxFor(a).length]).filter(x => x[1]).map(([a, n]) => `${APP_NAME[a]}${n}`).join('・');
    const bad = (inboxItems || []).filter(it => it.error).length;
    const inb = (wait ? `　📥 取り込み待ち（${wait}）` : '') + (bad ? `　⚠ 取り込めないファイル${bad}つ` : '');
    if (s.at) return `☁ 同期ずみ ${hhmm(s.at)}（${PROFILES[c.prof] || ''}）` + (img ? `　📷 ${img}` : '') + (APP ? inb : '');
    return '☁ 同期はオンです（まだ合わせていません）';
  }
  function render() {
    const line = $('sync-status');
    if (line) { const t = statusLine(); line.textContent = t; line.style.display = t ? '' : 'none'; }
    homeCard();
    const box = $('sync-box'); if (!box) return;
    const c = conf(), s = obj(lsJSON(STATE_KEY)) || {};
    if (box.dataset.editing === '1') return;   // 入力中は描き直さない
    if (!c.on) {
      box.innerHTML = `
        <p class="hub-h" style="margin-top:14px">☁ 端末どうしの同期（Googleドライブ）</p>
        <p class="hub-note">オンにすると、この端末の学習記録・設定・教材を Aki さんの Google ドライブと合わせます。つながらないときは、今までどおりこの端末の記録だけで動きます。穴埋めの問題と写真は Aki と息子で共有します（正誤の記録は別々）。</p>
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
        .map(([id, d]) => `<li>${esc(d.name || '名前なし')}${id === c.dev ? '（この端末）' : ''} … ${esc(hhmm(d.last))}${d.v && d.v !== VERSION ? `（古い版 ${esc(d.v)}）` : ''}</li>`).join('');
      box.innerHTML = `
        <p class="hub-h" style="margin-top:14px">☁ 同期：オン（${esc(PROFILES[c.prof])}${c.prof === 'son' ? '・固定' : ''}）</p>
        <p class="hub-note">${esc(statusLine())}</p>
        ${devs ? `<p class="hub-note" style="margin-top:6px">合わせている端末</p><ul class="hub-ol" style="font-size:12px">${devs}</ul>` : ''}
        <div class="hub-row" style="margin-top:10px">
          <button type="button" class="hub-btn on" id="sync-now">🔄 今すぐ同期</button>
        </div>
        <label class="hub-note" style="display:block;margin-top:10px">📷 穴埋めの写真の受け取り方（この端末だけ）
          <select id="sync-photo" class="hub-date" style="display:block;margin-top:4px">
            ${Object.entries(PHOTO).map(([k, v]) => `<option value="${k}"${c.photo === k ? ' selected' : ''}>${v}</option>`).join('')}
          </select></label>
        <p class="hub-note" style="margin-top:4px">「見るときだけ」は、穴埋めで写真を開いたときにつながっていれば受け取ります（容量を節約）。オフラインで使う端末は「全部自動」がおすすめです。</p>
        <p class="hub-note" style="margin-top:6px">ホームを開いたときと、土台・長文・穴埋めで勉強したあと（30秒〜）に自動で合わせます。</p>
        ${inboxHTML(c)}
        ${moreHTML(c)}`;
      $('sync-now').addEventListener('click', () => homeSync(true));
      $('sync-photo').addEventListener('change', e => { setConf({ photo: e.target.value }); toast('写真の受け取り方：' + PHOTO[e.target.value]); if (e.target.value === 'all') homeSync(false); });
    }
    bindMore(c);
  }
  function inboxHTML(c) {
    const items = inboxItems || [];
    const rows = items.map(it => {
      if (it.error) return `<li>⚠ ${esc(it.name)} … 取り込めません：${esc(it.error)}</li>`;
      const left = it.apps.filter(a => !(it.mark && it.mark[a]));
      return `<li>📄 ${esc(it.name)}（${esc(it.what || '')}）… ${left.length ? left.map(a => `<a href="${esc(APP_FILE[a])}" style="color:#93c5fd">${esc(APP_NAME[a])}</a>`).join('・') + ' を開くと取り込めます' : '取り込み画面に渡しました'}</li>`;
    }).join('');
    return `<p class="hub-note" style="margin-top:10px">📥 取り込み用フォルダ（ドライブ「StudyHub同期」の「取り込み（${esc(PROFILES[c.prof] || '')}）」）</p>
      ${rows ? `<ul class="hub-ol" style="font-size:12px">${rows}</ul>` : '<p class="hub-note">いまは何もありません。教材パックの JSON をそこに置くと、ここに出ます。</p>'}`;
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
        <p class="hub-note" style="margin-top:6px">読みこみは「合わせる」だけで、この端末の記録は消えません（写真は入りません）。「控えに戻す」は同期をオフにして、始める前の状態にもどします。</p>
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
        try { await restoreSnapshot(snap); alertReload('控えに戻しました'); } catch (e) { toast(e.message, true); }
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
          await restoreSnapshot(j); alertReload('控えに戻しました');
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
    btn.disabled = true;
    // 1) 控え：この端末の中（IndexedDB）に保存して、読みもどせるか確かめる。
    //    iPhone はファイルを保存しようとするとプレビュー画面に変わって迷うので、ファイルは「こまったとき」から任意で
    say('控えをとっています…');
    const snap = await snapshot();
    await IDB.set('backup:last', snap);
    const back = await IDB.get('backup:last');
    let kept = !!back && back.at === snap.at;
    if (!kept) kept = lsSet(BACKUP_LS, snap);      // iPhone で IndexedDB が返事をしないときは localStorage に
    if (!kept) {
      if (!window.confirm('この端末の中に控えを保存できませんでした。控えをファイルに保存してから始めますか？（「キャンセル」で中止）')) { btn.disabled = false; return say('中止しました', true); }
      download(`StudyHub_同期前の控え_${name}_${stamp()}.json`, JSON.stringify(snap));
      await sleep(1500);
    }
    say('控えをこの端末の中に保存しました。');
    // 2) つながるか・合言葉が合うか・Google 側が新しい版か
    say('つないでいます…');
    try {
      const h = await call({ url, prof: code.prof, key: code.key }, { op: 'hello' });
      if (!(num(h.v) >= 2)) throw err('old-server');
    } catch (e) { btn.disabled = false; return say(msgOf(e), true); }
    // 3) 合わせる
    setConf({ on: true, url, prof: code.prof, key: code.key, name, bound: code.prof, since: Date.now() });
    const box = $('sync-box'); if (box) box.dataset.editing = '';
    say('合わせています…（写真があると少し時間がかかります）');
    const r = await homeSync(false);
    if (r && !r.ok) { say(r.message, true); toast(r.message, true); } else if (r && r.ok && !(r.wrote && r.wrote.length)) toast('同期をはじめました。ホームの上に「☁ 同期ずみ」と出ます');
    render();
  }

  window.TsubasaSync = {
    VERSION, home, render, syncOnce, exportDoc, importDoc, statusLine, fetchImage, touch, peek, peekMessage, anaLocal,
    _t: { peekView, homeCard, classify, inboxRefresh, inboxFor, banner, mergeAll, readLocal, pick, canon, fnv, wordKey, conf, setConf, parseCode, snapshot, restoreSnapshot, pushNow, IDB, AnaDB, isDirty: () => dirty, gzip, gunzip, idsToKeys, keysToIds, textKey }
  };
})();
