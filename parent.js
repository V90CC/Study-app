/* =========================================================================
 * parent.js — おうちの人の画面（Study Hub の追加機能）
 *   v1.0.0 (2026-12-16) はじめての版。
 *   v1.1.0 (2026-12-16) 社会の地理・公民（shakai_more.js）の単元名も出す。
 *   v1.4.1 (2026-12-23) 理科の教材 rika_pack.js 1.3.0・用語データ 2026.12.23 を読む（?v= だけ）。
 *   v1.4.0 (2026-12-22) 息子の記録を、開くたび・画面に戻った時（1分以上たっていたら）・開いたままなら2分ごとに自動で受け取る
 *                      （前は「🔄 いまの記録を受け取る」を押すまで、最初に受け取った記録のままだった）。
 *   v1.3.2 (2026-12-22) rika_pack.js 1.2.0（高校の計算）を ?v=1.2.0 で読む。
 *   v1.3.1 (2026-12-22) 理科の名前に大分類（物理・化学・生物・地学）をつけ、流れで覚えるの理科は大分類ごとの小計も出す。
 *   v1.2.0 (2026-12-20) 流れで覚える（nagare.js・nagare/index.js）の単元名も出す。
 *   v1.3.0 (2026-12-22) 「覚えるものの進み具合」：英単語（英語の土台：教材・単元ごとの語数・仕分け・100語の合格・卒業）、
 *                      古典単語315、流れで覚える（社会・理科の用語：科目・単元・段ごと）の「全部でいくつ・どこまで覚えたか」。
 *                      英単語の「日ごとの量」（仕分け・100語・自由練習・新しく覚えた語）。教科ごとの時間に前の期間との差。
 *                      息子の記録は sync.js 1.10.0 以降なら英単語の仕分け・100語・自由練習の記録も読む。
 *
 * ・ホームの ⚙ で「追加機能」をオンにした端末だけに出る（📊 Log のとなり。index.html#parent）。
 * ・全部の教科の「何をどれだけやったか」「どこでつまずいたか」を、期間を選んで1枚で見る。
 *     英語の土台・英語の長文・穴埋め・数学・理科・国語・社会
 * ・記録は「読むだけ」。どのアプリの記録も書きかえない。
 * ・見る記録は2とおり：
 *     この端末の記録 … この端末の localStorage（穴埋めは IndexedDB も。sync.js があれば読む）
 *     息子の記録（読むだけ）… 同期（sync.js v1.9.0 以降）の「息子用」の棚を、息子の合言葉コードで受け取って見る。
 *         送らない・この端末の記録やドライブの写しには入れない（画面を閉じれば消える）。
 *         合言葉コードは、この端末だけに保存（tsubasa-local:v1:parent。同期しない。⚙ から消せる）。
 * ・単元の名前は math_units.js と各教材パック（rika_pack.js など）から読む（無ければ ID のまま出す）。
 * ========================================================================= */
(function () {
  'use strict';
  if (window.TsubasaParent) return;
  const VERSION = '1.4.1';
  const LKEY = 'tsubasa-local:v1:parent';
  const E = 'dokugaku-eigo:v1:', C = 'dokugaku-chobun:v1:', MA = 'tsubasa-math:v1:', KP = id => 'tsubasa-' + id + ':v1:';
  const KITS = [['rika', '理科'], ['kokugo', '国語'], ['shakai', '社会']];
  const RE = /^\d{4}-\d{2}-\d{2}$/;
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : null;
  const n0 = v => { v = Number(v); return isFinite(v) && v > 0 ? Math.min(Math.floor(v), 1e7) : 0; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const keyOfNum = t => { const d = new Date(t * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  const numOfKey = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const addDays = (k, n) => keyOfNum(numOfKey(k) + n);
  const todayKey = () => { const d = new Date(Date.now() - 3 * 3600e3); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const md = k => `${Number(k.slice(5, 7))}/${Number(k.slice(8))}`;
  const fmt = sec => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}時間${m % 60 ? (m % 60) + '分' : ''}` : `${m}分`; };
  const rate = (c, a) => (a > 0 && c != null) ? Math.round(c / a * 100) : null;

  const SUBJ = [
    { id: 'eigo', label: '英語の土台', color: '#38bdf8' },
    { id: 'chobun', label: '英語の長文', color: '#818cf8' },
    { id: 'anaume', label: '穴埋め', color: '#f472b6' },
    { id: 'math', label: '数学', color: '#f59e0b' },
    { id: 'rika', label: '理科', color: '#22c55e' },
    { id: 'kokugo', label: '国語', color: '#eab308' },
    { id: 'shakai', label: '社会', color: '#fb7185' }
  ];

  // ---------------------------------------------------------------- 記録を集める（読むだけ）
  // val … { キー: 値 }。キーは各アプリの localStorage と同じ名前（穴埋めは 'an:stats' 'an:questions' 'an:studylog'）
  const readLS = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  async function localVal() {
    const v = {};
    for (const k of [E + 'history', E + 'words', E + 'stats', E + 'sort', E + 'deck', C + 'history', MA + 'sec', MA + 'history']) v[k] = readLS(k);
    for (const [id] of KITS) for (const k of ['sec', 'items', 'history']) v[KP(id) + k] = readLS(KP(id) + k);
    // 穴埋め：本体（IndexedDB）が読めればそれ。読めなければホーム用の写し（学習時間だけ）
    let an = null;
    try { if (window.TsubasaSync && typeof window.TsubasaSync.anaLocal === 'function') an = await window.TsubasaSync.anaLocal(); } catch (e) { an = null; }
    if (an) { v['an:stats'] = an.stats; v['an:questions'] = an.questions; v['an:studylog'] = an.studylog; }
    if (!obj(v['an:studylog']) || !obj(v['an:studylog'].days)) {
      const r = typeof readAnaumeStudy === 'function' ? readAnaumeStudy() : null;
      const days = {};
      if (r && obj(r.days)) for (const [k, a] of Object.entries(r.days)) if (Array.isArray(a)) days[k] = { t: n0(a[0]), n: n0(a[1]) };
      v['an:studylog'] = { days };
    }
    return v;
  }

  // 日ごとの記録 → { 日: {t,a,c} }
  function daysOf(raw, f) {
    const out = {}, r = obj(raw) || {};
    for (const [k, e] of Object.entries(r)) if (RE.test(k) && obj(e)) { const d = f(e); out[k] = { t: Math.min(n0(d.t), 86400), a: n0(d.a), c: d.c == null ? null : Math.min(n0(d.c), n0(d.a)) }; }
    return out;
  }

  // ---------------------------------------------------------------- 名前（単元・問題）
  function names() {
    const m = { math: {}, kit: {} };
    const MU = window.MATH_UNITS;
    if (MU && Array.isArray(MU.units)) for (const u of MU.units) if (u && u.id) m.math[u.id] = `${(MU.books && MU.books[u.book]) || u.book} ${u.chapter_title || ''}「${u.title || ''}」`.replace(/\s+/g, ' ').trim();
    for (const [id, P] of [['rika', window.RIKA_PACK], ['kokugo', window.KOKUGO_PACK], ['shakai', window.SHAKAI_PACK]]) {
      const t = m.kit[id] = {};
      if (P && Array.isArray(P.groups)) for (const g of P.groups) for (const tp of (g && g.topics) || []) if (tp && tp.id) t[tp.id] = `${g.cat && g.cat !== g.name ? g.cat + '・' : ''}${g.name ? g.name + '：' : ''}${tp.name || tp.id}`;
    }
    const NI = window.Nagare && window.Nagare.index && window.Nagare.index();   // 流れで覚える（nc: 中学の画面、nk: 高校・難関の画面）
    if (NI && Array.isArray(NI.units)) for (const u of NI.units) {
      const t = m.kit[u.s === 'R' ? 'rika' : 'shakai'];
      const sj = (NI.subj && NI.subj[u.s]) || '';
      const sj2 = u.s === 'R' && u.y ? `${sj}（${u.y}）` : sj;
      t['nc:' + u.id] = `流れで覚える（中学）：${sj2} ${u.t}`; t['nk:' + u.id] = `流れで覚える（高校）：${sj2} ${u.t}`;
    }
    return m;
  }
  // [読みこんだかを見る名前, ファイル, このファイルの前に読んだばかりのはずのパック]（追加ぶんは、もとのパックをここで読んだときだけ）
  const SCRIPTS = [['MATH_UNITS', 'math_units.js'], ['RIKA_PACK', 'rika_pack.js'], ['KOKUGO_PACK', 'kokugo_pack.js'], [null, 'kokugo_more.js', 'KOKUGO_PACK'], [null, 'kokugo_ai.js', 'KOKUGO_PACK'],
    ['SHAKAI_PACK', 'shakai_pack.js'], ['SHAKAI_MORE', 'shakai_more.js', 'SHAKAI_PACK'], ['YOUGO_PACK', 'yougo_pack.js', 'SHAKAI_PACK'],
    ['Nagare', 'nagare.js'], [null, 'nagare/index.js', 'Nagare']];   // 流れで覚える：単元の名前だけ（単元の中身は読まない）
  // v1.3.1 古いファイルがブラウザに残らないように、版の変わったものは ?v= をつけて読む
  const VQ = { 'math_units.js': '2026.12.22', 'rika_pack.js': '1.3.0', 'nagare.js': '1.4.1', 'nagare/index.js': '2026.12.23' };
  let loading = null;
  function loadNames() {
    if (loading) return loading;
    loading = (async () => {
      const fresh = new Set();
      for (const [g, f, dep] of SCRIPTS) {
        if (g && window[g]) continue;
        if (dep && !fresh.has(dep)) continue;    // 追加ぶんは、もとのパックをここで読んだときだけ（二重に足さない）
        await new Promise(res => {
          try { const s = document.createElement('script'); s.src = f + (VQ[f] ? '?v=' + VQ[f] : ''); s.onload = () => res(); s.onerror = () => res(); document.head.appendChild(s); setTimeout(res, 8000); } catch (e) { res(); }
        });
        if (g && window[g]) fresh.add(g);
      }
      // 流れで覚える：語の一覧（段＝中学・共テ・難関を数えるため。単元の中身は読まない）
      try { if (window.Nagare && window.Nagare.loadTerms) await Promise.race([window.Nagare.loadTerms(), new Promise(r => setTimeout(r, 8000))]); } catch (e) { /* なくても見られる */ }
    })();
    return loading;
  }


  // ---------------------------------------------------------------- 覚えるものの進み具合（v1.3.0。読むだけ）
  //  英単語（英語の土台）：語の「覚えた」は、仕分けで「知ってる」・今日の100語の関門に合格・自由練習で卒業のどれか。
  //    「学習中」はどれでもないが、仕分け・100語・自由練習のどれかで出た語。「まだ」は一度も出ていない語。
  //  古典単語315・流れで覚える（社会・理科の用語）：問題のもとの記録（items）で、日をあけた復習を2回続けて正解（iv が2以上）を「覚えた」、
  //    記録があるがまだのものを「出た」。
  const natCmp = (a, b) => String(a).normalize('NFKC').localeCompare(String(b).normalize('NFKC'), 'ja', { numeric: true, sensitivity: 'base' });
  const MASTER_IV = 2;
  function wordProgress(val, dayList, t) {
    const words = Array.isArray(val[E + 'words']) ? val[E + 'words'].filter(w => obj(w) && typeof w.word === 'string') : [];
    if (!words.length) return null;
    const stats = obj(val[E + 'stats']) || {}, sort = obj(val[E + 'sort']) || {}, deck = obj(val[E + 'deck']) || {};
    const sw = obj(sort.words) || {}, dw = obj(deck.words) || {};
    const has = { stats: Object.keys(stats).length > 0, sort: Object.keys(sw).length > 0, deck: Object.keys(dw).length > 0 };
    const idOf = w => typeof w.id === 'string' && w.id ? w.id : String(w.word).trim().toLowerCase();
    const blank = () => ({ n: 0, sorted: 0, known: 0, pass: 0, grad: 0, learn: 0, todo: 0 });
    const add = (o, st) => { o.n++; if (st.sorted) o.sorted++; if (st.m === 'k') o.known++; else if (st.m === 'p') o.pass++; else if (st.m === 'g') o.grad++; else if (st.seen) o.learn++; else o.todo++; };
    const tot = blank(), books = new Map(), newBy = {};
    const inDays = new Set(dayList);
    for (const w of words) {
      const id = idOf(w), so = obj(sw[id]), de = obj(dw[id]), sa = obj(stats[id]);
      const st = { sorted: !!so, m: so && so.r === 'k' ? 'k' : de && de.s === 'p' ? 'p' : sa && sa.grad === true ? 'g' : '', seen: !!(so || (de && (n0(de.ok) + n0(de.ng) > 0 || de.s)) || (sa && sa.seen === true)) };
      add(tot, st);
      if (st.m === 'p' && typeof de.a === 'number' && de.a >= 0) { const k = keyOfNum(Math.floor(de.a)); if (inDays.has(k)) newBy[k] = (newBy[k] || 0) + 1; }
      const us = Array.isArray(w.units) && w.units.length ? w.units : [{ book: '未分類', unit: '単元なし' }];
      const seenB = new Set();
      for (const u of us) {
        const bk = String((u && u.book) || '未分類').slice(0, 60), un = String((u && u.unit) || '単元なし').slice(0, 60);
        const b = books.get(bk) || Object.assign(blank(), { name: bk, units: new Map() });
        if (!seenB.has(bk)) { add(b, st); seenB.add(bk); }
        const uu = b.units.get(un) || Object.assign(blank(), { name: un });
        add(uu, st); b.units.set(un, uu); books.set(bk, b);
      }
    }
    // 日ごとの量（その期間）
    const eh = obj(val[E + 'history']) || {}, sd = obj(sort.days) || {}, dd = obj(deck.days) || {};
    const days = dayList.map(k => { const h = obj(eh[k]) || {}, s1 = obj(sd[k]) || {}, d1 = obj(dd[k]) || {};
      return { k, sort: n0(s1.n), sortK: Math.min(n0(s1.k), n0(s1.n)), deck: n0(d1.n), deckOk: Math.min(n0(d1.ok), n0(d1.n)), free: n0(h.n), freeC: Math.min(n0(h.c), n0(h.n)), freeA: n0(h.a), got: newBy[k] || 0 }; });
    const sum = f => days.reduce((x, d) => x + d[f], 0);
    const period = { sort: sum('sort'), sortK: sum('sortK'), deck: sum('deck'), deckOk: sum('deckOk'), free: sum('free'), freeC: sum('freeC'), got: sum('got'), active: days.filter(d => d.sort || d.deck || d.free).length };
    const bl = [...books.values()].sort((a, b) => natCmp(a.name, b.name)).map(b => Object.assign(b, { units: [...b.units.values()].sort((x, y) => natCmp(x.name, y.name)) }));
    return { tot, books: bl, days, period, has };
  }
  const POSN = { 動: '動詞', 形: '形容詞', 形動: '形容動詞', 名: '名詞', 副: '副詞', 代: '代名詞' };
  function itemState(e) { if (!obj(e)) return 0; return (typeof e.iv === 'number' && e.iv >= MASTER_IV) ? 2 : 1; }
  function kotanProgress(val) {
    const K = window.KOTAN315; if (!Array.isArray(K) || !K.length) return null;
    const it = obj(val[KP('kokugo') + 'items']) || {};
    const by = new Map(), tot = { n: 0, seen: 0, ok: 0 };
    for (const [no, , pos] of K) {
      const s2 = itemState(it['kt:' + no]); const g = by.get(pos) || { name: POSN[pos] || pos, n: 0, seen: 0, ok: 0 };
      for (const o of [g, tot]) { o.n++; if (s2) o.seen++; if (s2 === 2) o.ok++; }
      by.set(pos, g);
    }
    return { tot, parts: [...by.values()] };
  }
  function nagareProgress(val) {
    const N = window.Nagare, T = N && N.allTerms && N.allTerms(), I = N && N.index && N.index();
    if (!T || !I) return null;
    const items = { R: obj(val[KP('rika') + 'items']) || {}, X: obj(val[KP('shakai') + 'items']) || {} };
    const meta = {}; I.units.forEach(u => { meta[u.id] = u; });
    const blank = () => ({ A: [0, 0, 0], B: [0, 0, 0], C: [0, 0, 0] });   // [全部, 出た, 覚えた]
    const units = {};
    for (const t of Object.values(T)) {
      const m = meta[t.u]; if (!m || !['A', 'B', 'C'].includes(t.lv)) continue;
      const s2 = itemState((m.s === 'R' ? items.R : items.X)['n:' + t.id]);
      const u = units[t.u] = units[t.u] || Object.assign(blank(), { id: t.u, s: m.s, t: m.t });
      u[t.lv][0]++; if (s2) u[t.lv][1]++; if (s2 === 2) u[t.lv][2]++;
    }
    const subj = ['J', 'W', 'G', 'S', 'R'].map(s => {
      const list = I.units.filter(m => m.s === s && units[m.id]).map(m => units[m.id]);
      const o = Object.assign(blank(), { s, name: (I.subj && I.subj[s]) || s, units: list });
      for (const u of list) for (const l of ['A', 'B', 'C']) for (let i = 0; i < 3; i++) o[l][i] += u[l][i];
      if (s === 'R') {   // v1.3.1 理科は大分類ごとの小計（単元の表の y）
        o.cats = ['物理', '化学', '生物', '地学'].map(c => { const us = list.filter(u => (meta[u.id] || {}).y === c); const x = Object.assign(blank(), { name: c, units: us }); for (const u of us) for (const l of ['A', 'B', 'C']) for (let i = 0; i < 3; i++) x[l][i] += u[l][i]; return x; }).filter(x => x.units.length);
      }
      return o;
    }).filter(o => o.units.length);
    let used = 0; for (const x of [items.R, items.X]) for (const k of Object.keys(x)) if (k.startsWith('n:')) used++;
    return { subj, used };
  }
  // 段ごとの数え方：中学＝A、高校＝A＋B、難関まで＝A＋B＋C
  const lvSum = (o, ls) => ls.reduce((a, l) => [a[0] + o[l][0], a[1] + o[l][1], a[2] + o[l][2]], [0, 0, 0]);

  // ---------------------------------------------------------------- 集計（画面と同じ計算。テストからも使う）
  function build(val, from, to, t) {
    t = t || todayKey();
    val = val || {};
    const H = {
      eigo: daysOf(val[E + 'history'], e => ({ t: e.t, a: e.a, c: e.c })),
      chobun: daysOf(val[C + 'history'], e => ({ t: e.t, a: e.q, c: e.qc })),
      anaume: daysOf(obj(val['an:studylog']) && val['an:studylog'].days, e => ({ t: e.t, a: e.n, c: null })),
      math: daysOf(val[MA + 'history'], e => ({ t: e.t, a: e.a, c: e.c }))
    };
    for (const [id] of KITS) H[id] = daysOf(val[KP(id) + 'history'], e => ({ t: e.t, a: e.a, c: e.c }));
    const chobunRead = {}; for (const [k, e] of Object.entries(obj(val[C + 'history']) || {})) if (RE.test(k) && obj(e)) chobunRead[k] = n0(e.r);

    const dayList = []; for (let k = from, g = 0; k <= to && g < 400; k = addDays(k, 1), g++) dayList.push(k);
    const subj = SUBJ.map(s => {
      const h = H[s.id] || {};
      let t2 = 0, a = 0, c = 0, cKnown = false, days = 0, last = '';
      for (const k of dayList) { const d = h[k]; if (!d) continue; t2 += d.t; a += d.a; if (d.c != null) { c += d.c; cKnown = true; } if (d.t >= 60 || d.a > 0) days++; }
      for (const [k, d] of Object.entries(h)) if (k <= t && (d.t >= 60 || d.a > 0) && k > last) last = k;
      const out = { id: s.id, label: s.label, color: s.color, t: t2, a, c: cKnown ? c : null, rate: cKnown ? rate(c, a) : null, days, last };
      if (s.id === 'chobun') out.read = dayList.reduce((x, k) => x + (chobunRead[k] || 0), 0);
      return out;
    });
    const perDay = dayList.map(k => ({ k, parts: SUBJ.map(s => ({ id: s.id, t: ((H[s.id] || {})[k] || {}).t || 0, a: ((H[s.id] || {})[k] || {}).a || 0 })) }));
    perDay.forEach(d => { d.t = d.parts.reduce((x, p) => x + p.t, 0); d.a = d.parts.reduce((x, p) => x + p.a, 0); d.active = d.t >= 60 || d.a > 0; });
    const tot = { t: 0, a: 0, c: 0, ca: 0 };
    for (const s of subj) { tot.t += s.t; tot.a += s.a; if (s.c != null) { tot.c += s.c; tot.ca += s.a; } }

    // つまずき（いま「要復習」のもの）と、復習の予定
    const nm = names();
    const t7 = addDays(t, 7);
    const secStuck = (raw, nameOf) => {
      const r = obj(raw) || {};
      const list = [], plan = { today: 0, week: 0, ok: 0, review: 0, tried: 0 };
      for (const [id, e] of Object.entries(r)) {
        if (!obj(e)) continue;
        if (e.s === 'ok' || e.s === 'review') plan.tried++;
        if (e.s === 'ok') plan.ok++;
        const due = typeof e.due === 'string' && RE.test(e.due) ? e.due : '';
        if (due && due <= t) plan.today++; else if (due && due <= t7) plan.week++;
        if (e.s !== 'review') continue;
        plan.review++;
        list.push({ id, name: nameOf(id) || id, r: typeof e.r === 'string' ? e.r.slice(0, 12) : '', last: n0(e.last), due });
      }
      const dn = e => !!(e.due && e.due <= t);
      list.sort((x, y) => (dn(x) === dn(y) ? y.last - x.last : dn(x) ? -1 : 1));
      return { list, plan };
    };
    const stuck = { math: secStuck(val[MA + 'sec'], id => nm.math[id]) };
    for (const [id] of KITS) {
      stuck[id] = secStuck(val[KP(id) + 'sec'], x => nm.kit[id][x]);
      const items = obj(val[KP(id) + 'items']) || {};
      let iDue = 0; for (const e of Object.values(items)) if (obj(e) && typeof e.due === 'string' && e.due && e.due <= t) iDue++;
      stuck[id].itemsDue = iDue;
    }
    // 穴埋め：前回まちがえた・正答率70%未満の問題を、問題セット（教科・単元）ごとに
    const stats = obj(val['an:stats']) || {};
    const qs = Array.isArray(val['an:questions']) ? val['an:questions'] : (obj(val['an:questions']) && Array.isArray(val['an:questions'].questions) ? val['an:questions'].questions : []);
    const qById = {}; for (const q of qs) if (obj(q) && typeof q.id === 'string') qById[q.id] = q;
    const sets = new Map(); let anDue = 0, anWeek = 0, anWeak = 0, anTried = 0;
    for (const [id, s] of Object.entries(stats)) {
      if (!obj(s) || !(n0(s.attempts) > 0)) continue;
      if (/^sample\d+$/.test(id)) continue;
      anTried++;
      const legacy = typeof s.iv !== 'number';
      const due = typeof s.due === 'string' && RE.test(s.due) ? s.due : (legacy && (s.lastResult === false || s.lastPeek === true) ? t : '');
      if (due && due <= t) anDue++; else if (due && due <= t7) anWeek++;
      const weak = s.lastResult === false || n0(s.correct) / n0(s.attempts) < 0.7;
      if (!weak) continue;
      anWeak++;
      const q = qById[id];
      const set = (q && typeof q.set === 'string' && q.set.trim()) ? q.set.trim().slice(0, 40) : '（問題セット不明）';
      const g = sets.get(set) || { set, n: 0, titles: [] };
      g.n++;
      const title = q ? String(q.title || String(q.text || '').replace(/\[\[([^\]|]*)(\|[^\]]*)?\]\]/g, '（$1）')).replace(/\s+/g, ' ').trim().slice(0, 30) : '';
      if (title && g.titles.length < 3) g.titles.push(title);
      sets.set(set, g);
    }
    stuck.anaume = { sets: [...sets.values()].sort((a, b) => b.n - a.n).slice(0, 8), plan: { today: anDue, week: anWeek, review: anWeak, tried: anTried }, known: Object.keys(stats).length > 0, named: qs.length > 0 };
    // 英語：期間中にまちがえた単語（まちがえた日数の多い順）
    const words = Array.isArray(val[E + 'words']) ? val[E + 'words'] : [];
    const wById = {}, wByKey = {};
    for (const w of words) if (obj(w) && typeof w.word === 'string') { if (typeof w.id === 'string') wById[w.id] = w; wByKey[w.word.trim().toLowerCase()] = w; }
    const ww = new Map();
    const eh = obj(val[E + 'history']) || {};
    for (const k of dayList) {
      const e = obj(eh[k]); if (!e || !Array.isArray(e.ww)) continue;
      for (const x of new Set(e.ww.filter(y => typeof y === 'string'))) {
        const w = wById[x] || wByKey[x.toLowerCase()];
        const en = w ? w.word : (/^[a-z][a-z' .-]{0,40}$/i.test(x) ? x : '');
        if (!en) continue;
        const ja = w && Array.isArray(w.meanings) ? w.meanings.map(m => m && m.ja).filter(Boolean).slice(0, 2).join('／') : '';
        const o = ww.get(en) || { en, ja: String(ja).slice(0, 40), days: 0 };
        o.days++; ww.set(en, o);
      }
    }
    stuck.eigo = { words: [...ww.values()].sort((a, b) => b.days - a.days || a.en.localeCompare(b.en)).slice(0, 8) };

    // 前の期間（同じ日数だけ前）の時間・答えた数（教科ごと）
    const pFrom = addDays(from, -dayList.length), pTo = addDays(from, -1);
    for (const s of subj) { const h = H[s.id] || {}; let pt = 0, pa = 0; for (let k = pFrom, g = 0; k <= pTo && g < 400; k = addDays(k, 1), g++) { const d = h[k]; if (d) { pt += d.t; pa += d.a; } } s.prevT = pt; s.prevA = pa; }
    const prog = { words: wordProgress(val, dayList, t), kotan: kotanProgress(val), nagare: nagareProgress(val) };
    return { from, to, today: t, nDays: dayList.length, active: perDay.filter(d => d.active).length, tot: { t: tot.t, a: tot.a, rate: rate(tot.c, tot.ca), ca: tot.ca }, subj, perDay, stuck, prog, prev: { from: pFrom, to: pTo } };
  }

  function range(kind, t) {
    t = t || todayKey();
    const [y, m] = t.split('-').map(Number);
    if (kind === 'month') return { from: `${y}-${pad(m)}-01`, to: t };
    if (kind === 'lastMonth') { const ly = m === 1 ? y - 1 : y, lm = m === 1 ? 12 : m - 1; return { from: `${ly}-${pad(lm)}-01`, to: addDays(`${y}-${pad(m)}-01`, -1) }; }
    if (kind === '30d') return { from: addDays(t, -29), to: t };
    return { from: addDays(t, -6), to: t };   // この7日
  }

  // ---------------------------------------------------------------- 相談用のまとめ（コピー）
  function summaryText(r, who) {
    const L = [];
    L.push('中学2年の子どもの家庭学習アプリの記録です。下の数字だけをもとに、');
    L.push('1) よくできている点を2つ 2) 本人へのひとことの例を2つ（責めない・短く） 3) 来週の提案を1つ を、短く書いてください。数字は書いてあるとおりに使い、書いていないことは作らないでください。');
    L.push('');
    L.push(`期間: ${r.from} 〜 ${r.to}（${r.nDays}日）${who ? '／' + who : ''}`);
    L.push(`学習した日: ${r.active}日　学習時間: ${fmt(r.tot.t)}　答えた数: ${r.tot.a}問${r.tot.rate != null ? `　正答率: ${r.tot.rate}%` : ''}`);
    L.push('教科ごと:');
    for (const s of r.subj) if (s.t || s.a) L.push(`- ${s.label}: ${s.days}日・${fmt(s.t)}・${s.a}問${s.rate != null ? `・正答率${s.rate}%` : ''}`);
    const st = r.stuck;
    const lines = [];
    if (st.math.list.length) lines.push(`- 数学（要復習 ${st.math.plan.review}節）: ${st.math.list.slice(0, 5).map(x => x.name).join('／')}`);
    for (const [id, lab] of KITS) if (st[id].list.length) lines.push(`- ${lab}（要復習 ${st[id].plan.review}単元）: ${st[id].list.slice(0, 5).map(x => x.name).join('／')}`);
    if (st.anaume.sets.length) lines.push(`- 穴埋め（要復習 ${st.anaume.plan.review}問）: ${st.anaume.sets.slice(0, 4).map(x => `${x.set} ${x.n}問`).join('／')}`);
    if (st.eigo.words.length) lines.push(`- 英単語（この期間にまちがえた）: ${st.eigo.words.slice(0, 6).map(w => w.en).join(', ')}`);
    L.push('つまずいているところ:');
    L.push(lines.length ? lines.join('\n') : '- （とくになし）');
    const P = r.prog || {};
    if (P.words) { const w = P.words.tot, d = P.words.period;
      L.push(`英単語（英語の土台）: 登録 ${w.n}語のうち覚えた ${w.known + w.pass + w.grad}語（仕分けで知ってる ${w.known}・100語で合格 ${w.pass}・自由練習で卒業 ${w.grad}）・学習中 ${w.learn}・まだ ${w.todo}`);
      L.push(`英単語のこの期間: 仕分け ${d.sort}語・今日の100語 ${d.deck}回答・自由練習 ${d.free}語・新しく覚えた ${d.got}語`); }
    if (P.kotan) L.push(`古典単語315: 出た ${P.kotan.tot.seen}語・覚えた ${P.kotan.tot.ok}語`);
    if (P.nagare && P.nagare.used) for (const x of P.nagare.subj) { const a = lvSum(x, ['A']), c = lvSum(x, ['A', 'B', 'C']); if (c[1]) L.push(`${x.name}の用語: 中学の語 ${a[0]}語のうち覚えた ${a[2]}・難関まで ${c[0]}語のうち覚えた ${c[2]}（出た ${c[1]}）`); }
    const due = [['数学', st.math.plan.today, '節'], ...KITS.map(([id, lab]) => [lab, st[id].plan.today, '単元']), ['穴埋め', st.anaume.plan.today, '問']].filter(x => x[1] > 0);
    L.push(`きょうの復習の予定: ${due.length ? due.map(x => `${x[0]} ${x[1]}${x[2]}`).join('、') : 'なし'}`);
    return L.join('\n');
  }

  // ---------------------------------------------------------------- 画面
  const CSS = `
  .par-tbl{width:100%;border-collapse:collapse;font-size:13px;color:#e2e8f0}
  .par-tbl th{font-size:11px;color:#94a3b8;font-weight:700;text-align:right;padding:4px 6px;border-bottom:1px solid #334155;white-space:nowrap}
  .par-tbl th:first-child,.par-tbl td:first-child{text-align:left}
  .par-tbl td{padding:6px;text-align:right;border-bottom:1px solid rgba(51,65,85,.6);white-space:nowrap}
  .par-tbl tr.zero td{color:#64748b}
  .par-dot{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
  .par-day{display:flex;align-items:center;gap:8px;font-size:12px;color:#cbd5e1;margin:3px 0}
  .par-day .d{width:44px;flex:none;text-align:right;color:#94a3b8}
  .par-day .bar{flex:1;height:14px;border-radius:6px;background:#1e293b;overflow:hidden;display:flex}
  .par-day .bar>span{height:100%}
  .par-day .m{width:64px;flex:none;color:#e2e8f0}
  .par-h3{font-size:13px;font-weight:900;color:#fde68a;margin:12px 0 4px}
  .par-li{font-size:13px;color:#e2e8f0;margin:3px 0 3px 1.1em;text-indent:-1.1em}
  .par-li .s{font-size:11px;color:#94a3b8}
  .par-tag{display:inline-block;font-size:11px;font-weight:800;border-radius:99px;padding:1px 8px;margin-left:4px;background:#78350f;color:#fde68a}
  .par-code{width:100%;box-sizing:border-box;margin-top:6px}
  .par-pg{display:flex;height:12px;border-radius:6px;background:#1e293b;overflow:hidden;min-width:80px}
  .par-pg>span{height:100%}
  .par-k{background:#22c55e}.par-p{background:#14b8a6}.par-g{background:#38bdf8}.par-l{background:#f59e0b}.par-o{background:#475569}
  .par-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;color:#94a3b8;margin:4px 0 8px}
  .par-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
  details.par-d{border-top:1px solid rgba(51,65,85,.6);padding:4px 0}
  details.par-d>summary{cursor:pointer;list-style:none;display:grid;grid-template-columns:minmax(0,1.6fr) minmax(90px,1fr) auto;gap:8px;align-items:center;font-size:13px;color:#e2e8f0;padding:4px 0}
  details.par-d>summary::-webkit-details-marker{display:none}
  details.par-d>summary .nm::before{content:'▸ ';color:#94a3b8}
  details.par-d[open]>summary .nm::before{content:'▾ '}
  details.par-d>summary .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  details.par-d>summary .ct{font-size:12px;color:#cbd5e1;white-space:nowrap;text-align:right}
  .par-u{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(90px,1fr) auto;gap:8px;align-items:center;font-size:12px;color:#cbd5e1;padding:3px 0 3px 14px}
  .par-u .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.par-u .ct{white-space:nowrap;text-align:right}
  .par-lv{display:inline-block;min-width:4.6em;text-align:right}
  .par-up{color:#4ade80}.par-dn{color:#f87171}
  `;
  const st = { src: 'me', kind: '7d', son: null, sonErr: '', busy: false, out: '' };
  const $ = id => document.getElementById(id);
  function conf() { const c = obj(readLS(LKEY)) || {}; return { code: typeof c.code === 'string' ? c.code : '', src: c.src === 'son' ? 'son' : 'me' }; }
  function setConf(p) { try { localStorage.setItem(LKEY, JSON.stringify(Object.assign(conf(), p))); } catch (e) { /* 保存できなくても見られる */ } }
  function ensureStyle() { if ($('par-style')) return; const el = document.createElement('style'); el.id = 'par-style'; el.textContent = CSS; document.head.appendChild(el); }
  function toast(msg) { const el = $('par-toast'); if (!el) return; el.textContent = msg; el.style.opacity = '1'; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, 2600); }


  // ---------------------------------------------------------------- 覚えるものの進み具合（画面）
  function prevCell(s) {
    if (!s.t && !s.prevT) return '—';
    const d = Math.round((s.t - s.prevT) / 60);
    return `${fmt(s.prevT)}${d ? ` <span class="${d > 0 ? 'par-up' : 'par-dn'}">${d > 0 ? '+' : '−'}${fmt(Math.abs(d) * 60)}</span>` : ''}`;
  }
  const pct = (a, n) => n ? Math.max(0, Math.min(100, a / n * 100)) : 0;
  function wbar(o) { const n = o.n || 1; return `<span class="par-pg" role="img" aria-label="覚えた ${o.known + o.pass + o.grad}語・学習中 ${o.learn}語・まだ ${o.todo}語"><span class="par-k" style="width:${pct(o.known, n)}%"></span><span class="par-p" style="width:${pct(o.pass, n)}%"></span><span class="par-g" style="width:${pct(o.grad, n)}%"></span><span class="par-l" style="width:${pct(o.learn, n)}%"></span></span>`; }
  const wct = o => `覚えた <b>${(o.known + o.pass + o.grad).toLocaleString('ja-JP')}</b> / ${o.n.toLocaleString('ja-JP')}語${o.learn ? `・学習中 ${o.learn}` : ''}`;
  function ibar(a) { const n = a[0] || 1; return `<span class="par-pg" role="img" aria-label="覚えた ${a[2]}・出た ${a[1]}・全部 ${a[0]}"><span class="par-k" style="width:${pct(a[2], n)}%"></span><span class="par-l" style="width:${pct(a[1] - a[2], n)}%"></span></span>`; }
  const ict = a => `覚えた <b>${a[2]}</b> / ${a[0]}語${a[1] > a[2] ? `・出た ${a[1] - a[2]}` : ''}`;
  function progHTML(r) {
    const P = r.prog || {}, out = [];
    const W = P.words;
    if (W) {
      const t = W.tot, d = W.period;
      const miss = [!W.has.sort && '仕分け', !W.has.deck && '今日の100語', !W.has.stats && '自由練習'].filter(Boolean);
      out.push(`<div class="hub-card">
        <p class="hub-h">🔤 英単語（英語の土台）の進み具合</p>
        <div class="hub-grid" style="margin:6px 0">
          <div class="hub-card"><div class="hub-lbl">登録している語</div><div class="hub-num">${t.n.toLocaleString('ja-JP')}<span class="text-sm">語</span></div><div class="hub-sub">${W.books.length}冊（教材）</div></div>
          <div class="hub-card"><div class="hub-lbl">覚えた語</div><div class="hub-num">${(t.known + t.pass + t.grad).toLocaleString('ja-JP')}<span class="text-sm">語</span></div><div class="hub-sub">知ってる ${t.known}・100語で合格 ${t.pass}・卒業 ${t.grad}</div></div>
          <div class="hub-card"><div class="hub-lbl">学習中</div><div class="hub-num">${t.learn.toLocaleString('ja-JP')}<span class="text-sm">語</span></div><div class="hub-sub">出たけれど、まだ覚えていない</div></div>
          <div class="hub-card"><div class="hub-lbl">仕分けした語</div><div class="hub-num">${t.sorted.toLocaleString('ja-JP')}<span class="text-sm">語</span></div><div class="hub-sub">まだ出ていない語 ${t.todo.toLocaleString('ja-JP')}</div></div>
        </div>
        <p class="par-h3">この期間（${r.nDays}日）にやった量</p>
        <div class="par-li">・🗂 仕分け <b>${d.sort}語</b>${d.sort ? `（知ってる ${d.sortK}）` : ''}　💯 今日の100語 <b>${d.deck}回答</b>${d.deck ? `（正解 ${rate(d.deckOk, d.deck)}%）` : ''}　🔁 自由練習 <b>${d.free}語</b>${d.free ? `（1回目で正解 ${rate(d.freeC, d.free)}%）` : ''}</div>
        <div class="par-li">・🎉 新しく覚えた語（100語の関門に合格）<b>${d.got}語</b>　単語をやった日 ${d.active}日</div>
        <p class="par-h3">教材（単語帳・教科書）ごと</p>
        <div class="par-leg"><span><i class="par-k"></i>仕分けで知ってる</span><span><i class="par-p"></i>100語で合格</span><span><i class="par-g"></i>自由練習で卒業</span><span><i class="par-l"></i>学習中</span><span><i class="par-o"></i>まだ</span></div>
        ${W.books.map(b => `<details class="par-d"><summary><span class="nm">${esc(b.name)}</span>${wbar(b)}<span class="ct">${wct(b)}</span></summary>
          ${b.units.map(u => `<div class="par-u"><span class="nm">${esc(u.name)}</span>${wbar(u)}<span class="ct">${wct(u)}${u.sorted ? `・仕分け ${u.sorted}` : ''}</span></div>`).join('')}</details>`).join('')}
        ${miss.length ? `<p class="hub-note">※ ${esc(miss.join('・'))}の記録が見つかりませんでした${st.src === 'son' ? '（息子の記録で出ないときは、この端末とホームの sync.js を新しくしてください）' : ''}。</p>` : ''}
      </div>
      <div class="hub-card">
        <p class="hub-h">🔤 英単語の日ごとの量</p>
        <div style="overflow-x:auto"><table class="par-tbl"><thead><tr><th>日</th><th>仕分け</th><th>100語</th><th>自由練習</th><th>覚えた</th></tr></thead><tbody>
        ${W.days.slice().reverse().map(x => `<tr class="${x.sort || x.deck || x.free ? '' : 'zero'}"><td>${esc(md(x.k))}</td><td>${x.sort ? `${x.sort}語` : '—'}</td><td>${x.deck ? `${x.deck}回（${rate(x.deckOk, x.deck)}%）` : '—'}</td><td>${x.free ? `${x.free}語（${rate(x.freeC, x.free)}%）` : '—'}</td><td>${x.got ? `+${x.got}` : '—'}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="hub-note">仕分け：その日に仕分けた語の数。100語：答えた回数と正解の割合。自由練習：その日に出た語の数と1回目で正解の割合。覚えた：その日に100語の関門に合格した語。</p>
      </div>`);
    }
    const K = P.kotan, NG = P.nagare;
    if ((K && K.tot.seen) || (NG && NG.used)) {
      out.push(`<div class="hub-card">
        <p class="hub-h">📚 覚える用語の進み具合（国語・社会・理科）</p>
        <div class="par-leg"><span><i class="par-k"></i>覚えた（日をあけて2回続けて正解）</span><span><i class="par-l"></i>出た</span><span><i class="par-o"></i>まだ</span></div>
        ${K && K.tot.seen ? `<details class="par-d"><summary><span class="nm">📖 古典単語315</span>${ibar([K.tot.n, K.tot.seen, K.tot.ok])}<span class="ct">${ict([K.tot.n, K.tot.seen, K.tot.ok])}</span></summary>
          ${K.parts.map(g => `<div class="par-u"><span class="nm">${esc(g.name)}</span>${ibar([g.n, g.seen, g.ok])}<span class="ct">${ict([g.n, g.seen, g.ok])}</span></div>`).join('')}</details>` : ''}
        ${NG && NG.used ? NG.subj.map(x => { const c = lvSum(x, ['A', 'B', 'C']); return c[1] || x.s !== 'S' ? `<details class="par-d"><summary><span class="nm">📖 ${esc(x.name)}（流れで覚える）</span>${ibar(lvSum(x, ['A']))}<span class="ct">${lvTxt(x)}</span></summary>
          ${(x.cats || [{ units: x.units }]).map(cg => (cg.name ? `<div class="par-u par-cat"><span class="nm"><b>${esc(cg.name)}</b></span>${ibar(lvSum(cg, ['A']))}<span class="ct">${lvTxt(cg)}</span></div>` : '') + cg.units.map(u => `<div class="par-u"><span class="nm">${esc(u.id)} ${esc(u.t)}</span>${ibar(lvSum(u, ['A']))}<span class="ct">${lvTxt(u)}</span></div>`).join('')).join('')}</details>` : ''; }).join('') : ''}
        ${NG && NG.used ? '<p class="hub-note">流れで覚えるの語は「中学の語」の棒と、段ごとの「覚えた／全部」（中学＝中学の語、高校＝共テまで、難関＝難関私大まで）。歴史総合は日本史・世界史の語を使うので、歴史総合だけの語を数えています。</p>' : ''}
      </div>`);
    }
    return out.join('');
  }
  const lvTxt = o => [['中学', ['A']], ['高校', ['A', 'B']], ['難関', ['A', 'B', 'C']]].map(([n, ls]) => { const a = lvSum(o, ls); return `<span class="par-lv">${n} <b>${a[2]}</b>/${a[0]}</span>`; }).join(' ');

  let box = null, onBack = null;
  async function render(el, back) {
    box = el; onBack = back || null;
    ensureStyle();
    const c = conf();
    st.src = c.src;
    el.innerHTML = '<p class="hub-note">記録を読んでいます…</p>';
    drawn = false;
    await loadNames();
    watch();
    if (needSon()) fetchSon(false);   // v1.4.0 開くたびに新しい記録を受け取る（受け取るまでは前の記録を見せる）
    await draw();
    drawn = true;
  }
  // v1.4.0 この画面を見ている間は新しい記録を取りに行く：開いた時・画面に戻った時（1分以上たっていたら）と、開いたままなら2分ごと
  const SON_FRESH = 60e3, SON_POLL = 120e3;
  let watching = false, drawn = false;
  const seeing = () => !!(box && box.isConnected !== false && $('par-back') && box.contains($('par-back')) && document.visibilityState !== 'hidden');
  function needSon(gap) { return st.src === 'son' && !!conf().code && !st.busy && Date.now() - (st.sonTry || 0) >= (st.son || gap ? (gap || SON_FRESH) : 0); }
  function watch() {
    if (watching) return; watching = true;
    document.addEventListener('visibilitychange', () => { if (seeing() && needSon()) fetchSon(false); });
    setInterval(() => { if (seeing() && needSon(SON_POLL)) fetchSon(false); }, 15e3);
  }
  async function fetchSon(show) {
    const c = conf();
    if (!c.code) { st.sonErr = '息子さんの合言葉コードを入れてください。'; return draw(); }
    if (!window.TsubasaSync || typeof window.TsubasaSync.peek !== 'function') { st.sonErr = '同期の部品（sync.js v1.9.0 以降）が見つかりません。sync.js を新しくしてください。'; return draw(); }
    st.busy = true; st.sonErr = ''; st.sonTry = Date.now(); if (show) draw();
    const before = st.son;
    try { const got = await window.TsubasaSync.peek(c.code); got.at = Date.now(); if (conf().code === c.code) st.son = got; }
    catch (e) { st.sonErr = (window.TsubasaSync.peekMessage ? window.TsubasaSync.peekMessage(e) : String(e && e.message || e)); }
    st.busy = false;
    if (drawn && !(box && box.querySelector('#par-back'))) return;   // もう別の画面に移っている
    // 自動で受け取った時に中身が同じなら、時刻だけ直す（開いている折りたたみや見ている位置を動かさない）
    const note = $('par-sonat');
    if (!show && !st.sonErr && note && !box.querySelector('.hub-banner') && before && st.son && before.savedAt && before.savedAt === st.son.savedAt) {
      note.textContent = sonAt();
      const b = $('par-fetch'); if (b) { b.disabled = false; b.textContent = '🔄 いまの記録を受け取る'; }
      return;
    }
    return draw(!show);
  }
  const sonAt = () => st.son ? `${new Date(st.son.at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })} に受け取った記録です（息子さんの端末が最後に同期したところまで${st.son.savedAt ? `：${new Date(st.son.savedAt).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}）。` : '';
  /** keep＝自動で受け取った時：開いている折りたたみと見ている位置をそのままにする */
  async function draw(keep) {
    if (!box) return;
    const dkey = d => { const n = d.querySelector('summary .nm'); return n ? n.textContent : ''; };
    const opened = keep ? new Set([...box.querySelectorAll('details[open]')].map(dkey)) : null, y = keep ? window.scrollY : 0;
    const c = conf();
    let val = null, who = '';
    if (st.src === 'son') { val = st.son ? st.son.val : null; who = '息子用の記録（同期の棚から読むだけ）'; }
    else { val = await localVal(); who = ''; }
    const t = todayKey();
    const R = range(st.kind, t);
    const r = val ? build(val, R.from, R.to, t) : null;
    st.last = r; st.who = who;
    const kinds = [['7d', 'この7日'], ['month', '今月'], ['lastMonth', '先月'], ['30d', '30日']];
    const card = (lbl, n, sub) => `<div class="hub-card"><div class="hub-lbl">${lbl}</div><div class="hub-num">${n}</div>${sub ? `<div class="hub-sub">${sub}</div>` : ''}</div>`;
    const srcHTML = `
        <div class="hub-card">
          <div class="hub-row">
            <button type="button" class="hub-btn small par-src ${st.src === 'me' ? 'on' : ''}" data-s="me">📱 この端末の記録</button>
            <button type="button" class="hub-btn small par-src ${st.src === 'son' ? 'on' : ''}" data-s="son">👦 息子の記録（読むだけ）</button>
          </div>
          ${st.src === 'son' ? (c.code ? `
          <div class="hub-row" style="margin-top:8px;align-items:center">
            <button type="button" id="par-fetch" class="hub-btn small" ${st.busy ? 'disabled' : ''}>${st.busy ? '受け取り中…' : '🔄 いまの記録を受け取る'}</button>
            <button type="button" id="par-forget" class="hub-btn small">合言葉をこの端末から消す</button>
          </div>
          <p class="hub-note" style="margin-top:6px"><span id="par-sonat">${esc(sonAt())}</span>読むだけです。息子さんの記録・この端末の記録は変わりません。</p>` : `
          <p class="hub-note" style="margin-top:8px">息子さんの合言葉コード（SH1.son. で始まる長い文字）を1回だけ入れてください。この端末だけに保存します（同期しません）。この端末で ☁ 同期がオンになっている必要があります（同じ Apps Script を使うため）。</p>
          <input id="par-code" class="hub-date par-code" placeholder="SH1.son.xxxxxxxx…" autocomplete="off" autocapitalize="off" spellcheck="false">
          <div class="hub-row" style="margin-top:8px"><button type="button" id="par-save" class="hub-btn small">保存して受け取る</button></div>`) : `<p class="hub-note" style="margin-top:6px">この端末に入っている記録です。息子さんの端末で見るか、「息子の記録」を選ぶと息子さんの分が見られます。</p>`}
          ${st.src === 'son' && st.sonErr ? `<div class="hub-banner" style="margin-top:8px">${esc(st.sonErr)}</div>` : ''}
        </div>`;
    let body = '';
    if (!r) body = st.src === 'son' && !st.busy && !st.sonErr && c.code ? '<p class="hub-note">「🔄 いまの記録を受け取る」を押してください。</p>' : '';
    else {
      const maxT = Math.max(60, ...r.perDay.map(d => d.t));
      const st2 = r.stuck;
      const secList = (x, unit, href) => x.list.length ? x.list.slice(0, 8).map(e => `<div class="par-li">・${esc(e.name)} <span class="s">${esc(e.r)}${e.last ? '・' + esc(new Date(e.last).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })) : ''}</span>${e.due && e.due <= r.today ? '<span class="par-tag">きょう復習</span>' : e.due ? `<span class="s">　つぎは ${esc(md(e.due))}</span>` : ''}</div>`).join('') + (x.list.length > 8 ? `<div class="hub-note">ほか ${x.list.length - 8}${unit}</div>` : '') : `<div class="hub-note">いま「要復習」の${unit}はありません${x.plan.tried ? `（確かめた ${x.plan.tried}${unit}・OK ${x.plan.ok}）` : ''}</div>`;
      const kitBlocks = KITS.map(([id, lab]) => (st2[id].plan.tried || st2[id].list.length) ? `<p class="par-h3">${lab}（要復習 ${st2[id].plan.review}単元）</p>${secList(st2[id], '単元')}` : '').join('');
      const an = st2.anaume;
      const anBlock = an.known ? `<p class="par-h3">穴埋め（要復習 ${an.plan.review}問）</p>${an.sets.length ? an.sets.map(g => `<div class="par-li">・${esc(g.set)} <b>${g.n}問</b>${g.titles.length ? ` <span class="s">${g.titles.map(esc).join('／')}</span>` : ''}</div>`).join('') : '<div class="hub-note">いま苦手な問題はありません</div>'}${an.named ? '' : '<div class="hub-note">※ 問題の名前が読めなかったので、問題セットごとにまとめられませんでした。</div>'}` : '';
      const wBlock = st2.eigo.words.length ? `<p class="par-h3">英単語（この期間にまちがえた）</p>${st2.eigo.words.map(w => `<div class="par-li">・<b>${esc(w.en)}</b>${w.ja ? `（${esc(w.ja)}）` : ''} <span class="s">${w.days}日</span></div>`).join('')}` : '';
      const plan = [['数学', st2.math.plan, '節'], ...KITS.map(([id, lab]) => [lab, st2[id].plan, '単元']), ['穴埋め', an.plan, '問']].filter(x => x[1].today || x[1].week);
      body = `
        <div class="hub-grid">
          ${card('学習した日', `${r.active}<span class="text-sm">日</span>`, `${r.nDays}日のうち`)}
          ${card('学習時間', fmt(r.tot.t), r.active ? `学習した日の平均 ${fmt(Math.round(r.tot.t / r.active))}` : '')}
          ${card('答えた数', `${r.tot.a.toLocaleString('ja-JP')}<span class="text-sm">問</span>`, '')}
          ${card('正答率', r.tot.rate == null ? '—' : `${r.tot.rate}<span class="text-sm">%</span>`, r.tot.ca ? `${r.tot.ca.toLocaleString('ja-JP')}問（穴埋めは数えない）` : '')}
        </div>
        <div class="hub-card" style="overflow-x:auto">
          <p class="hub-h">📚 教科ごと</p>
          <table class="par-tbl"><thead><tr><th>教科</th><th>日数</th><th>時間</th><th>答えた</th><th>正答率</th><th>最後</th><th title="${esc(r.prev.from)}〜${esc(r.prev.to)}">前の期間</th></tr></thead><tbody>
          ${r.subj.map(s => `<tr class="${s.t || s.a ? '' : 'zero'}"><td><span class="par-dot" style="background:${s.color}"></span>${esc(s.label)}</td><td>${s.days}日</td><td>${fmt(s.t)}</td><td>${s.a}${s.id === 'chobun' && s.read ? `<span class="hub-note">（${s.read}本）</span>` : ''}</td><td>${s.rate == null ? '—' : s.rate + '%'}</td><td>${s.last ? esc(md(s.last)) : '—'}</td><td>${prevCell(s)}</td></tr>`).join('')}
          </tbody></table>
        </div>
        ${progHTML(r)}
        <div class="hub-card">
          <p class="hub-h">📅 日ごと</p>
          ${r.perDay.slice().reverse().map(d => `<div class="par-day"><span class="d">${esc(md(d.k))}</span><span class="bar">${d.parts.filter(p => p.t > 0).map(p => `<span title="${esc((SUBJ.find(s => s.id === p.id) || {}).label)} ${fmt(p.t)}" style="width:${Math.max(1, p.t / maxT * 100)}%;background:${(SUBJ.find(s => s.id === p.id) || {}).color}"></span>`).join('')}</span><span class="m">${d.t ? fmt(d.t) : d.a ? d.a + '問' : '—'}</span></div>`).join('')}
          <div class="hub-row" style="margin-top:8px;gap:10px">${SUBJ.map(s => `<span class="hub-note"><span class="par-dot" style="background:${s.color}"></span>${esc(s.label)}</span>`).join('')}</div>
        </div>
        <div class="hub-card">
          <p class="hub-h">😵 つまずいているところ（いま「要復習」のもの）</p>
          <p class="par-h3">数学（要復習 ${st2.math.plan.review}節）</p>${secList(st2.math, '節')}
          ${kitBlocks}${anBlock}${wBlock}
        </div>
        <div class="hub-card">
          <p class="hub-h">🗓 復習の予定</p>
          ${plan.length ? plan.map(x => `<div class="par-li">・${x[0]}：きょう ${x[1].today}${x[2]}${x[1].week ? `・7日以内 ${x[1].week}${x[2]}` : ''}</div>`).join('') : '<p class="hub-note">いま予定はありません。</p>'}
        </div>
        <div class="hub-card">
          <p class="hub-h">📋 まとめをコピー（Claude などに相談するとき）</p>
          <button type="button" id="par-copy" class="hub-btn main">📋 まとめをコピー</button>
          <textarea id="par-out" class="hub-out" style="margin-top:10px" readonly placeholder="ボタンを押すと、ここにまとめが出てコピーされます">${esc(st.out)}</textarea>
          <p class="hub-note">名前やメールは入りません。数字と単元名だけです。</p>
        </div>
        <p class="hub-note">数え方：1日の区切りは朝3時。「学習した日」は合計1分以上か、1問以上答えた日。正答率は答えた数のうち正解の割合（穴埋めは正解の数が日ごとに残らないので入れていません）。「要復習」はアプリが「もう一度」と判定しているもの（数学・理科・国語・社会は単元ごと、穴埋めは前回まちがえたか正答率70%未満の問題）。英単語の「覚えた」は、仕分けで「知ってる」にした語・今日の100語の関門に合格した語・自由練習で卒業した語。用語（古典単語・流れで覚える）の「覚えた」は、日をあけた復習で2回続けて正解した語。「前の期間」は同じ日数だけ前の学習時間と、いまの期間との差。</p>`;
    }
    box.innerHTML = `
      <div class="space-y-4">
        <div class="hub-row" style="align-items:center;justify-content:space-between">
          <h2 class="text-lg font-extrabold text-white">👪 おうちの人の画面 <span class="text-xs font-normal text-slate-400">全部の教科をまとめて見る（読むだけ）</span></h2>
          <a href="#" id="par-back" class="hub-btn small">← ホーム</a>
        </div>
        ${srcHTML}
        <div class="hub-card">
          <div class="hub-row">${kinds.map(([k, l]) => `<button type="button" class="hub-btn small par-kind ${st.kind === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
          ${r ? `<p class="hub-note" style="margin-top:8px">期間：${esc(r.from)} 〜 ${esc(r.to)}（${r.nDays}日）</p>` : ''}
        </div>
        ${body}
        <div id="par-toast" style="position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#0f172a;border:1px solid #f59e0b;color:#fde68a;padding:10px 16px;border-radius:14px;font-size:13px;font-weight:800;opacity:0;transition:opacity .3s;pointer-events:none;z-index:60"></div>
      </div>`;
    if (opened && opened.size) box.querySelectorAll('details').forEach(d => { if (opened.has(dkey(d))) d.open = true; });
    bind();
    if (keep && y && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  }
  function bind() {
    const b = $('par-back'); if (b) b.addEventListener('click', ev => { ev.preventDefault(); if (onBack) onBack(); });
    box.querySelectorAll('.par-kind').forEach(x => x.addEventListener('click', () => { st.kind = x.dataset.k; st.out = ''; draw(); }));
    box.querySelectorAll('.par-src').forEach(x => x.addEventListener('click', () => {
      st.src = x.dataset.s; st.out = ''; setConf({ src: st.src });
      if (needSon()) { fetchSon(!st.son); if (!st.son) return; }
      draw();
    }));
    const sv = $('par-save');
    if (sv) sv.addEventListener('click', () => {
      const v = String(($('par-code') || {}).value || '').trim();
      if (!/^SH1\.son\.[0-9a-f]{40,128}$/i.test(v)) { st.sonErr = '息子さんの合言葉コード（SH1.son. で始まる長い文字）を全部コピーして貼ってください。'; draw(); return; }
      setConf({ code: v, src: 'son' }); st.src = 'son'; st.son = null; fetchSon(true);
    });
    const fe = $('par-fetch'); if (fe) fe.addEventListener('click', () => fetchSon(true));
    const fo = $('par-forget'); if (fo) fo.addEventListener('click', () => { setConf({ code: '' }); st.son = null; st.sonErr = ''; draw(); toast('この端末から合言葉を消しました'); });
    const cp = $('par-copy');
    if (cp) cp.addEventListener('click', async () => {
      const text = summaryText(st.last, st.who);
      st.out = text; const o = $('par-out'); if (o) o.value = text;
      let ok = false;
      try { if (navigator.clipboard && window.isSecureContext !== false) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { ok = false; }
      if (!ok) { try { o.focus(); o.select(); ok = document.execCommand('copy'); o.blur(); } catch (e) { ok = false; } }
      toast(ok ? 'まとめをコピーしました' : '下の枠を長押しして、手でコピーしてください');
    });
  }

  window.TsubasaParent = { VERSION, render, _t: { build, range, summaryText, localVal, names, loadNames, wordProgress, kotanProgress, nagareProgress, state: () => st, LKEY } };
})();
