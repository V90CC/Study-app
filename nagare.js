// =========================================================================
// nagare.js v1.9.0（2026-12-26 世界史探究の残り W19〜W48 を足した）／v1.8.0（2026-12-26 政治・経済 K01〜K24 を足した）／v1.7.0（2026-12-26 倫理 E01〜E22 を足した）／v1.6.0（2026-12-25 公共・中学公民 P01〜P20 を足した）／v1.5.0（2026-12-25 漢字・問題の地図の作り直しに合わせた版の数）／v1.4.1（2026-12-23 カードの「式・単位・例」に内部の印 《C:…》 が出ていたのを消した）／v1.4.0（2026-12-22 理科を物理・化学・生物・地学の大分類で選ぶ）／v1.3.0（2026-12-21 トレーナーの答え合わせで語を押すとカード）／v1.2.0（2026-12-21 まちがいの選択肢はその段の語だけ）／v1.1.0（2026-12-20）— 社会・理科の「流れで覚える」用語データの共通部品
// -------------------------------------------------------------------------
//  ・データ：nagare/index.js（単元の表・中学の順・旧用語の引き継ぎ表）は <script> で先に読む。
//    単元の中身 nagare/<単元>.js は、開くときに1つずつ読む（全部で約11MB。1単元は 30〜180KB）。
//    読むときは ?v=<データの版> をつけて、ブラウザに古いファイルが残っていても新しい方を読む。
//  ・画面の段（設定）：中学（A）／高校（A＋B＝共通テスト）／難関まで（A＋B＋C）
//      tsubasa-shakai:v1:settings.nview と tsubasa-rika:v1:settings.nview（同期される。両方に同じ値を書く）
//  ・練習（社会トレーナー・理科トレーナー。study_kit.js v1.3.0 以上）：機能 'nagare' がオンのとき、単元ごとの練習が出る。
//      単元の記録 tsubasa-<app>:v1:sec の 'nc:J01'（中学の画面）／'nk:J01'（高校・難関の画面）
//      語の記録   tsubasa-<app>:v1:items の 'n:<語id>'（画面に関係なく同じ語は同じ記録）、用意した問題は 'nq:<単元>-<問題id>'
//  ・v1.4.0：理科トレーナーの用語のグループを、大分類（物理・化学・生物・地学。単元の表の y）ごとに分けた（study_kit.js v1.4.0 の cat）。
//          単元の記録 ID（nc:R01 など）は変えないので、記録はそのまま。Nagare.RIKA_CATS・rikaCat(単元) で大分類を引ける。
//  ・v1.1.0：まちがいの選択肢を同じ仲間（同じ種類・同じ場面）の語だけにした。足りなければ3択
//  ・旧「社会の歴史用語」（yougo_pack.js、items の 'yg:用語'）の記録は、新しい語に記録がないときだけ写す（旧は消さない）
// =========================================================================
(function () {
  'use strict';
  if (window.Nagare) return;
  const VERSION = '1.9.0';
  const me = document.currentScript;
  const BASE = ((me && me.src) ? me.src.replace(/[^/]*$/, '') : '') + 'nagare/';
  const S = { units: {}, idx: null, terms: null, maps: {}, waits: {} };
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---------------------------------------------------------------- データの入れ物（データのファイルが呼ぶ）
  window.NagareData = {
    put(id, o) { S.units[id] = o; },
    index(o) { S.idx = o; },
    terms(rows) { const m = {}; for (const r of rows) m[r[0]] = { id: r[0], w: r[1], y: r[2], lv: r[3], u: r[0].split('-')[0] }; S.terms = m; },
    map(k, b) { S.maps[k] = b; }
  };
  const dataVer = () => (S.idx && S.idx.ver) || VERSION;
  function loadScript(name) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = BASE + name + '.js?v=' + encodeURIComponent(dataVer());
      s.onload = () => res(); s.onerror = () => rej(new Error('読み込めませんでした：nagare/' + name + '.js'));
      (document.head || document.documentElement).appendChild(s);
    });
  }
  function once(key, name, ready) {
    if (ready()) return Promise.resolve(ready());
    if (!S.waits[key]) S.waits[key] = loadScript(name).then(() => { const r = ready(); if (!r) throw new Error('データが空です：nagare/' + name + '.js'); return r; }).catch(e => { delete S.waits[key]; throw e; });
    return S.waits[key];
  }
  const loadUnit = id => once('u:' + id, id, () => S.units[id]);
  const loadTerms = () => once('terms', 'terms', () => S.terms);
  const loadMap = k => once('m:' + k, 'map_' + k, () => S.maps[k]);
  const unitMeta = id => S.idx ? S.idx.units.find(u => u.id === id) || null : null;

  // ---------------------------------------------------------------- 画面の段
  const VIEWS = { chu: { name: '中学', lv: ['A'], rec: 'nc', note: '中学の段だけ' }, ko: { name: '高校', lv: ['A', 'B'], rec: 'nk', note: '中学＋共通テストの段' }, nan: { name: '難関まで', lv: ['A', 'B', 'C'], rec: 'nk', note: '難関私大の段まで全部' } };
  const LVNAME = { A: '中学', B: '共テ', C: '難関' };
  function readSettings(app) { try { return obj(JSON.parse(localStorage.getItem(`tsubasa-${app}:v1:settings`) || 'null')) || {}; } catch (e) { return {}; } }
  function getView(app) { const v = readSettings(app || 'shakai').nview; return VIEWS[v] ? v : 'chu'; }
  function setView(v) {
    if (!VIEWS[v]) return false;
    let ok = true;
    for (const app of ['shakai', 'rika']) {
      const s = Object.assign(readSettings(app), { nview: v });
      try { localStorage.setItem(`tsubasa-${app}:v1:settings`, JSON.stringify(s)); } catch (e) { ok = false; }
    }
    return ok;
  }
  const appOf = uid => uid[0] === 'R' ? 'rika' : 'shakai';

  // ---------------------------------------------------------------- 文の印
  //  【表示|id】この文で覚える語 ／ 〔表示|id〕ほかの所の語 ／ 《S:id》統計 ／ 《C:id》定数 ／ 《L》理屈で出る値
  const TOK = /([【〔])([^|】〕]*)\|([^】〕]*)[】〕]/g;
  const plain = h => String(h == null ? '' : h).replace(TOK, '$2').replace(/《[SC]:[A-Za-z0-9_]+》|《L》/g, '');
  /** 文の中の語の印をさがす（id で） */
  function findTok(h, id) { TOK.lastIndex = 0; let m; while ((m = TOK.exec(h))) if (m[3] === id) return { label: m[2], index: m.index, len: m[0].length }; return null; }

  // ---------------------------------------------------------------- 練習の問題（study_kit の ctx を使う）
  const normW = s => String(s || '').normalize('NFKC').replace(/[\s・＝=（）()「」]/g, '');
  const baseW = s => String(s || '').replace(/（[^）]*）$/, '');
  function mask(text, t) {
    let h = text;
    const ws = [t.w, t.w0, baseW(t.w)].filter(w => w && w.length >= 2).sort((a, b) => b.length - a.length);
    for (const w of [...new Set(ws)]) h = h.split(w).join('〇〇');
    return h;
  }
  function sentenceOf(u, t) {
    for (const sid of (t.sn || [])) for (const sc of u.sc) for (const s of sc.ss) if (s.id === sid && findTok(s.h, t.id)) return s;
    for (const sc of u.sc) for (const s of sc.ss) if (findTok(s.h, t.id)) return s;
    return null;
  }
  // まちがいの選択肢は「同じ仲間」の語だけ（v1.1.0）：まぎらわしい語 → 同じ場面（見出し）で同じ種類 → 足りなければ同じ単元の同じ種類（理科はしない）。
  //   違う種類（植物の問題に動物、人物の問題に地名など）は混ぜない。2つしか集まらなければ3択、1つ以下ならこの形の問題は作らない
  const sceneOf = x => ((x.sn || [])[0] || '').split('-')[0];
  function others(u, t, n, needEx, L, avoidText) {
    const out = [], seen = new Set([normW(t.w), normW(baseW(t.w))]), seenEx = new Set([normW(plain(t.ex))]);
    const add = x => { if (out.length >= n || !x) return; const w = x.w || x; const k = normW(w); if (!k || seen.has(k)) return; if (avoidText && w.length >= 2 && avoidText.includes(w)) return; if (needEx && (!x.ex || seenEx.has(normW(plain(x.ex))))) return; seen.add(k); if (needEx) seenEx.add(normW(plain(x.ex))); out.push(x); };
    const byId = {}; u.terms.forEach(x => { byId[x.id] = x; });
    const inL = x => !L || L.includes(x.lv);   // v1.3.0：この段の語だけ（中学の画面に共テ・難関の語、高校の画面に難関の語を混ぜない）
    for (const c of shuffle((t.cf || []).slice())) { const x = c[1] && byId[c[1]], y = !x && c[1] && S.terms && S.terms[c[1]]; if (x) { if (inL(x)) add(x); } else if (y) { if (!needEx && inL(y) && c[0] && !/[（(]/.test(c[0])) add({ w: y.w, id: y.id }); } else if (!needEx && !c[1] && c[0] && c[0].length <= 14 && !/[（(]/.test(c[0])) add(c[0]); }
    const kin = u.terms.filter(x => x.id !== t.id && x.k === t.k);
    const sc = sceneOf(t);
    shuffle(kin.filter(x => inL(x) && sceneOf(x) === sc)).forEach(add);
    if (out.length < 2 && u.s !== 'R') shuffle(kin.filter(inL)).forEach(add);   // 理科は場面をまたぐと仲間が変わりやすい（植物と動物など）ので、ほかの場面からは取らない
    return out;
  }
  function readHref(u, extra) { return `流れで読む.html#u=${encodeURIComponent(u.id)}${extra || ''}`; }
  function termNote(u, t) {
    return `<b>${esc(t.w)}</b>${t.y && t.y !== t.w ? `（${esc(t.y)}）` : ''}　${esc(plain(t.ex))}<br><a class="nread" href="${readHref(u, '&t=' + encodeURIComponent(t.id))}">📖 流れの文とカードで読む</a>`;
  }
  /** 答え合わせの「ほかの選択肢」：押すとその語のカード（v1.3.0） */
  function othersLine(os, lead) {
    cardCss();
    const bs = os.map(x => x && x.id ? termBtn(x.id, x.w) : esc(x && x.w || x)).filter(Boolean);
    return bs.length ? `<div class="nother">${esc(lead || 'ほかの選択肢')}：${bs.join('・')}</div>` : '';
  }
  function choiceQ(stem, right, wrongs, extra) {
    const items = shuffle([{ h: right, ok: true }, ...wrongs.map(h => ({ h }))]);
    return Object.assign({ kind: 'choice', stem, choices: items.map(x => x.h), ans: items.findIndex(x => x.ok) }, extra);
  }
  function genTermQ(u, t, L) {
    const key = 'n:' + t.id, note = termNote(u, t), short = t.w;
    const s = sentenceOf(u, t);
    const r = Math.random();
    const head = (txt) => `<div class="sub">${txt}</div>`;
    const forms = {
      blank() {   // 文の空欄
        if (!s) return null;
        const tok = findTok(s.h, t.id);
        const label = tok.label || t.w;
        const before = plain(s.h.slice(0, tok.index)), after = plain(s.h.slice(tok.index + tok.len));
        const sent = esc(mask(before, t)) + '<b class="nblank">［　？　］</b>' + esc(mask(after, t));
        if (label.length <= 8 && r < 0.12) {
          const ans = [label, t.w, t.w0, baseW(t.w), t.y].filter(Boolean);
          return { kind: 'text', stem: head('［　？　］に入る語を書こう（ひらがなでもOK）') + sent, ans, kana: true, placeholder: 'ここに入れる', hint: `初めの字：「${esc(label[0])}」（${label.length}字）`, key, note, short };
        }
        const os = others(u, t, 3, false, L, before + after), ws = os.map(x => esc(x.w || x));
        return ws.length >= 2 ? choiceQ(head('［　？　］に入る語は？') + sent, esc(label), ws, { key, note: note + othersLine(os), short }) : null;
      },
      w2ex() {   // 語 → 説明
        const os = others(u, t, 3, true, L);
        if (os.length < 2) return null;
        const cut = x => { const p = mask(plain(x.ex), x); return esc(p.length > 90 ? p.slice(0, 88) + '…' : p); };
        return choiceQ(head('説明として正しいものは？') + `<div class="big" style="font-size:22px">${esc(t.w)}</div>`, cut(t), os.map(cut), { key, note: note + othersLine(os, '残りの説明は、この語のもの'), short });
      },
      ex2w() {   // 説明 → 語
        const os = others(u, t, 3, false, L, plain(t.ex)), ws = os.map(x => esc(x.w || x));
        return ws.length >= 2 ? choiceQ(head('この説明にあてはまる語は？') + esc(mask(plain(t.ex), t)), esc(t.w), ws, { key, note: note + othersLine(os), short }) : null;
      }
    };
    const order = r < 0.42 ? ['blank', 'ex2w', 'w2ex'] : r > 0.8 ? ['w2ex', 'ex2w', 'blank'] : ['ex2w', 'blank', 'w2ex'];
    for (const f of order) { const q = forms[f](); if (q) return q; }
    return null;
  }
  function genPrepQ(u, q) {
    const fig = q.fig && (u.figs || []).find(f => f.id === q.fig);
    const items = q.ch.map((c, i) => ({ h: esc(plain(c)), ok: i === q.a - 1 }));
    const back = q.back ? '&s=' + encodeURIComponent(q.back) : '';
    return { kind: 'choice', stem: `<div class="sub">${esc(q.ty || '問題')}（${LVNAME[q.lv] || ''}の段）</div>${esc(plain(q.q)).replace(/\n/g, '<br>')}`, fig: fig ? fig.svg : '',
      choices: items.map(x => x.h), ans: items.findIndex(x => x.ok), key: 'nq:' + u.id + '-' + q.id, short: plain(q.q).slice(0, 40),
      note: `${esc(plain(q.ex))}<br><a class="nread" href="${readHref(u, back)}">📖 流れの文で確かめる</a>` };
  }
  /** 単元 u・段 L で1問作る（ctx は study_kit の makeCtx） */
  function genQ(u, L, ctx, avoid) {
    const terms = u.terms.filter(t => L.includes(t.lv) && t.ex);
    const qs = (u.qs || []).filter(q => L.includes(q.lv) && q.ch && q.ch.length >= 2 && !q.map && q.a >= 1 && q.a <= q.ch.length);
    const pk = (list, kf) => ctx && ctx.pickItem ? ctx.pickItem(list, kf, avoid) : pick(list);
    if (qs.length && (!terms.length || Math.random() < 0.25)) return genPrepQ(u, pk(qs, x => 'nq:' + u.id + '-' + x.id));
    for (let i = 0; i < 6 && terms.length; i++) { const q = genTermQ(u, pk(terms, x => 'n:' + x.id), L); if (q) return q; }   // 仲間の語が足りない語は、ほかの語で作る
    return qs.length ? genPrepQ(u, pk(qs, x => 'nq:' + u.id + '-' + x.id)) : null;
  }

  // ---------------------------------------------------------------- 語のカード（トレーナーの答え合わせで押すと、その場に重ねて開く。v1.3.0）
  //  <button data-ntid="語id"> を押すとカード。<span data-nsum="語id"> には説明の最初の1文を小さく入れる（単元のファイルを読んでから）
  const unitOfId = id => String(id || '').split('-')[0];
  function termBtn(id, label) { return `<button type="button" class="nterm" data-ntid="${esc(id)}">${esc(label)}</button>`; }
  function firstSentence(ex) { const p = plain(ex); const m = p.match(/^.*?。/); const f = m ? m[0] : p; return f.length > 46 ? f.slice(0, 44) + '…' : f; }
  function findTerm(id) { const u = S.units[unitOfId(id)]; return u ? u.terms.find(x => x.id === id) || null : null; }
  let cardEl = null, cardHist = [], cardCur = '';
  function cardCss() {
    if (!document.getElementById || !document.createElement || document.getElementById('ncard-css')) return;
    const st = document.createElement('style'); st.id = 'ncard-css';
    st.textContent = `.nterm{all:unset;cursor:pointer;border-bottom:2px dotted currentColor;font-weight:600}.nterm:focus-visible{outline:2px solid var(--amber,#f59e0b);outline-offset:2px}
.nsum{display:block;font-size:13px;line-height:1.5;color:var(--sub,#94a3b8);margin:0 0 4px 4.6em}.nother{margin-top:8px;font-size:14px;color:var(--sub,#94a3b8)}.nother .nterm{color:var(--tx,inherit)}
#ncard{position:fixed;left:0;right:0;bottom:0;max-width:640px;margin:0 auto;z-index:60;max-height:76vh;overflow:auto;background:var(--card2,var(--card,#273449));color:var(--tx,inherit);border:1px solid var(--line,#334155);border-radius:16px 16px 0 0;box-shadow:0 -8px 30px #0009;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:none}
#ncard.on{display:block}#ncard h3{margin:0;font-size:22px}#ncard .ny{color:var(--sub,#94a3b8);font-size:14px}#ncard dl{margin:10px 0 0}#ncard dt{color:var(--sub,#94a3b8);font-size:13px;margin-top:8px}#ncard dd{margin:0;line-height:1.7}
#ncard .nbar{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#ncard .nbar button,#ncard .nbar a{font:inherit;font-size:15px;min-height:44px;padding:6px 14px;border-radius:10px;border:1px solid var(--line,#334155);background:var(--card,#1e293b);color:var(--tx,inherit);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
#ncard .ntag{display:inline-block;font-size:12px;padding:0 8px;border-radius:99px;border:1px solid var(--line,#334155);margin:6px 4px 0 0}`;
    (document.head || document.documentElement).appendChild(st);
  }
  function cardHtml(t, u) {
    const m = unitMeta(u.id) || {};
    const cfs = (t.cf || []).map(([w, id, info]) => (id && unitMeta(unitOfId(id)) ? termBtn(id, w) : esc(w)) + (info ? `<small>（${esc(info)}）</small>` : '')).join('　／　');
    const back = cardHist.length ? `<button type="button" data-ncback>← 前のカードに戻る</button>` : '';
    return `<h3>${esc(t.w)}</h3><div class="ny">${esc(t.y && t.y !== t.w ? t.y : '')}${t.yr ? '　' + esc(t.yr) + (/^\d+$/.test(t.yr) ? '年' : '') : ''}　（${esc(SUB[u.s] || '')} ${esc(u.id)} ${esc(m.t || u.t || '')}）</div>
      <span class="ntag">${esc(LVNAME[t.lv] || '')}の段</span>${t.k ? `<span class="ntag">${esc(t.k)}</span>` : ''}
      <dl><dt>説明</dt><dd>${esc(plain(t.ex))}</dd>${t.fm ? `<dt>式・単位・例</dt><dd>${esc(plain(t.fm))}</dd>` : ''}${cfs ? `<dt>紛らわしい語</dt><dd>${cfs}</dd>` : ''}</dl>
      <div class="nbar">${back}<a href="${esc(readHref(u, '&t=' + encodeURIComponent(t.id)))}">📖 「流れで読む」で開く</a><button type="button" data-ncclose>閉じる</button></div>`;
  }
  function showCard(id, from) {
    cardCss();
    if (!cardEl) { cardEl = document.createElement('div'); cardEl.id = 'ncard'; cardEl.setAttribute('role', 'dialog'); cardEl.setAttribute('aria-label', '用語のカード'); document.body.appendChild(cardEl); }
    if (from === 'card' && cardCur && cardCur !== id) cardHist.push(cardCur); else if (from !== 'back') cardHist = [];
    cardCur = id;
    const put = h => { cardEl.innerHTML = h; cardEl.classList.add('on'); cardEl.scrollTop = 0; const f = cardEl.querySelector('[data-ncclose]'); if (f && f.focus) f.focus({ preventScroll: true }); };
    const draw = () => { const t = findTerm(id); if (t) put(cardHtml(t, S.units[unitOfId(id)])); else put('<p>この語のカードが見つかりませんでした。</p><div class="nbar"><button type="button" data-ncclose>閉じる</button></div>'); };
    if (S.units[unitOfId(id)]) return draw();
    put('<p>読み込み中…</p><div class="nbar"><button type="button" data-ncclose>閉じる</button></div>');
    return loadUnit(unitOfId(id)).then(() => { if (cardCur === id) draw(); }).catch(() => { if (cardCur === id) put('<p>この語の単元のファイルが読み込めませんでした（nagare フォルダを確かめてください）。</p><div class="nbar"><button type="button" data-ncclose>閉じる</button></div>'); });
  }
  function closeCard() { if (cardEl) { cardEl.classList.remove('on'); cardEl.innerHTML = ''; } cardHist = []; cardCur = ''; }
  // 説明の最初の1文（data-nsum）を入れる。答え合わせの画面が描かれたら入れる
  function fillSums(root) {
    const els = (root || document).querySelectorAll ? (root || document).querySelectorAll('[data-nsum]:not([data-nsum-done])') : [];
    els.forEach(el => {
      const id = el.getAttribute('data-nsum'); el.setAttribute('data-nsum-done', '1');
      const set = () => { const t = findTerm(id); if (t && t.ex) el.textContent = firstSentence(t.ex); };
      if (S.units[unitOfId(id)]) set(); else loadUnit(unitOfId(id)).then(set).catch(() => { /* 読めなくても答え合わせはできる */ });
    });
  }
  if (document.addEventListener) {
    document.addEventListener('click', e => {
      const t = e.target && e.target.closest ? e.target : null; if (!t) return;
      const b = t.closest('[data-ntid]'); if (b) { e.preventDefault(); e.stopPropagation(); showCard(b.getAttribute('data-ntid'), b.closest('#ncard') ? 'card' : ''); return; }
      if (t.closest('[data-ncback]')) { if (cardHist.length) showCard(cardHist.pop(), 'back'); return; }
      if (t.closest('[data-ncclose]')) closeCard();
    }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && cardEl && cardEl.classList.contains('on')) closeCard(); });
    if (typeof MutationObserver === 'function') {
      const mo = new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.hasAttribute && n.hasAttribute('data-nsum')) fillSums(n.parentNode); else fillSums(n); } });
      const go = () => { if (document.body) mo.observe(document.body, { childList: true, subtree: true }); };
      if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    }
  }
  /** 答え合わせの1行：語のボタン（＋そのあとの文字 tailHtml）＋説明の最初の1文の入れ物（語idがないときは文字だけ） */
  function termLine(id, label, tailHtml) { cardCss(); return (id && S.idx && unitMeta(unitOfId(id)) ? termBtn(id, label) : esc(label)) + (tailHtml || '') + (id && S.idx && unitMeta(unitOfId(id)) ? `<span class="nsum" data-nsum="${esc(id)}"></span>` : ''); }

  // ---------------------------------------------------------------- 練習のグループ（社会トレーナー・理科トレーナーに足す）
  const SUB = { J: '日本史', W: '世界史', G: '地理', S: '歴史総合', R: '理科', P: '公共', E: '倫理', K: '政治・経済' };
  // 理科の大分類（単元の表の y が 物理・化学・生物・地学）
  const RIKA_CATS = [['物理', '🧲'], ['化学', '⚗️'], ['生物', '🌱'], ['地学', '🌏']];
  const rikaCat = id => { const m = unitMeta(id); return m && m.s === 'R' && RIKA_CATS.some(c => c[0] === m.y) ? m.y : ''; };
  function topicOf(m, view, prefix) {
    const L = VIEWS[view].lv;
    const n = L.reduce((a, l) => a + (m.n[l] || 0), 0);
    return {
      id: VIEWS[view].rec + ':' + m.id, name: `${prefix || ''}${m.t}`, unit: m.id,
      note: `${m.id}・${n}語${m.y && m.s !== 'R' ? '・' + m.y : ''}`,
      empty: n === 0,
      prepare: () => loadUnit(m.id), isReady: () => !!S.units[m.id],
      gen: (ctx, avoid) => { const u = S.units[m.id]; return u ? genQ(u, L, ctx, avoid) : null; }
    };
  }
  function sectionsBy(ms, keyFn) {
    const secs = [];
    ms.forEach(m => { const k = keyFn(m); let s = secs.find(x => x.name === k); if (!s) secs.push(s = { name: k, topics: [] }); s.topics.push(m); });
    return secs;
  }
  function headHtml(app) {
    const v = getView(app);
    return `<div class="card nview"><div class="row"><span class="sub grow">画面の段</span>${Object.entries(VIEWS).map(([k, x]) => `<button class="sel ${k === v ? 'on' : ''}" data-nview="${k}">${x.name}</button>`).join('')}</div>
      <div class="sub" style="margin-top:6px">${esc(VIEWS[v].note)}の語で出します。<a class="nread" href="流れで読む.html">📖 流れで読む（読んでから練習すると覚えやすい）</a></div></div>`;
  }
  function bindHead(el, rerender) {
    el.querySelectorAll('[data-nview]').forEach(b => { b.onclick = () => { setView(b.dataset.nview); rerender(); }; });
  }
  /** 社会トレーナー（app 'shakai'）・理科トレーナー（app 'rika'）のグループ */
  function groupsFor(app) {
    if (!S.idx) return [];
    const M = id => unitMeta(id), out = [];
    const mk = (id, view, icon, name, note, ms, secKey, prefixFn, extra) => {
      const secs = sectionsBy(ms, secKey);
      const topics = [];
      secs.forEach(s => s.topics.forEach(m => topics.push(topicOf(m, view, prefixFn ? prefixFn(m) : ''))));
      const ts = topics.filter(t => !t.empty);
      out.push(Object.assign({ id, icon, name, feature: 'nagare', note, when: () => (view === 'chu' ? getView(app) === 'chu' : getView(app) !== 'chu'),
        topics: ts, sections: secs.map(s => ({ name: s.name, topics: s.topics.map(m => VIEWS[view].rec + ':' + m.id).filter(i => ts.some(t => t.id === i)) })).filter(s => s.topics.length),
        head: () => headHtml(app), bindHead }, extra || {}));
    };
    const O = S.idx.orders;
    if (app === 'shakai') {
      mk('n-chu-reki', 'chu', '📜', '歴史（中学）', '日本史と世界史を、教科書の順に混ぜて並べています（中学の段の語）。', O.chu.rekishi.map(M), m => m.s === 'W' ? (m.e.split('〜')[0]) : m.e.replace('原始', '古代').split('〜')[0], m => m.s === 'W' ? '🌐 ' : '');
      mk('n-chu-chiri', 'chu', '🗺', '地理（中学）', '世界地理（中1）→ 日本地理（中2）の順です。', O.chu.chiri.map(M), m => /日本/.test(m.e) ? '日本の地理' : '世界の地理');
      if (O.chu.koumin) mk('n-chu-P', 'chu', '🏛', '公民（中学）', '中3の公民の範囲です（公共の単元の中学の段）。', O.chu.koumin.map(M), m => m.e);
      mk('n-ko-J', 'ko', '📜', '日本史', '日本史探究の順です。', O.ko.J.map(M), m => m.e.split('〜')[0]);
      mk('n-ko-W', 'ko', '🌐', '世界史', '世界史探究の範囲を、時代の順に並べています。中学の範囲の単元の間に、高校で増える単元が入ります。', O.ko.W.map(M), m => m.e.split('〜')[0]);
      mk('n-ko-G', 'ko', '🗺', '地理', '地理総合・地理探究の土台（世界 → 日本）。', O.ko.G.map(M), m => /日本/.test(m.e) ? '日本の地理' : '世界の地理');
      mk('n-ko-S', 'ko', '🔗', '歴史総合', '18世紀から今まで、日本と世界を一つの流れで。語は日本史・世界史と同じものです。', O.ko.S.map(M), m => m.e);
      if (O.ko.P) mk('n-ko-P', 'ko', '🏛', '公共', '社会の見方・憲法と人権・政治・経済・国際社会。中学の公民の範囲から続けて学べます。', O.ko.P.map(M), m => m.e);
      if (O.ko.E) mk('n-ko-E', 'ko', '🧭', '倫理', '心の仕組み・ギリシアの哲学・宗教・中国と日本の思想・西洋の近代と現代の思想・生命や環境の問い。', O.ko.E.map(M), m => m.e);
      if (O.ko.K) mk('n-ko-K', 'ko', '📈', '政治・経済', '政治体制と憲法・人権の裁判・経済学と市場・会社と金融・財政・日本経済の歩み・国際政治・貿易と為替・開発と環境。', O.ko.K.map(M), m => m.e);
    } else if (app === 'rika') {
      // v1.4.0 大分類ごと。中学の画面は中1〜中3、高校・難関の画面は中学の単元と「〇〇基礎」
      RIKA_CATS.forEach(([c, ic], i) => {
        const k = ['p', 'c', 'b', 'g'][i], ex = { cat: c, catIcon: ic, ord: 0 };
        mk('n-chu-R' + k, 'chu', '📖', '用語（中学）', `${c}の中1〜中3の単元です（中学の段の語）。`, O.chu.rika.map(M).filter(m => m.y === c), m => m.e, null, ex);
        mk('n-ko-R' + k, 'ko', '📖', '用語', `${c}：中学の単元と${c}基礎です。`, O.ko.R.map(M).filter(m => m.y === c), m => m.e, null, ex);
      });
    }
    return out;
  }

  // ---------------------------------------------------------------- 旧「歴史用語」の記録を写す
  function migrate(app) {
    if (app !== 'shakai' || !S.idx || !S.idx.mig) return 0;
    const K = 'tsubasa-shakai:v1:items';
    let items;
    try { items = obj(JSON.parse(localStorage.getItem(K) || 'null')) || {}; } catch (e) { return 0; }
    let n = 0;
    for (const [w, id] of Object.entries(S.idx.mig)) {
      const old = obj(items['yg:' + w]);
      if (old && !items['n:' + id]) { items['n:' + id] = Object.assign({}, old, { from: 'yg' }); n++; }
    }
    if (n) { try { localStorage.setItem(K, JSON.stringify(items)); } catch (e) { return 0; } }
    return n;
  }
  /** トレーナーの教材パックにグループを足す（機能オフのときは見えないだけ） */
  function attach(pack, app) {
    if (!pack || !Array.isArray(pack.groups) || !S.idx) return 0;
    const gs = groupsFor(app);
    pack.groups.push(...gs);
    try { migrate(app); } catch (e) { /* 写せなくても練習はできる */ }
    return gs.length;
  }

  window.Nagare = { VERSION, VIEWS, LVNAME, SUB, RIKA_CATS, rikaCat, getView, setView, appOf, loadUnit, loadTerms, loadMap, unitMeta, index: () => S.idx, unit: id => S.units[id] || null,
    term: id => S.terms && S.terms[id], allTerms: () => S.terms, map: k => S.maps[k], plain, findTok, genQ, groupsFor, attach, migrate, esc, readHref, headHtml, bindHead, showCard, closeCard, termBtn, termLine, fillSums, _S: S };
})();
