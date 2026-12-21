// =========================================================================
// nagare_reader.js v1.3.0（2026-12-21 出典の確認を画面の注に書く）／v1.2.0（2026-12-21 まぎらわしい語もカードへのリンク・どこからでも開ける地図）／v1.0.0（2026-12-20）— 「流れで読む」の画面（流れで読む.html から読む。nagare.js が先）
//  ・見た目と動きは、確認用の画面（日本史・世界史・地理・歴史総合・理科）と同じ型：流れの文 → 段つきの用語 → カード、なぜ？の箱、地図・図、問題
//  ・画面の段（中学／高校／難関まで）は Nagare.setView（同期される設定）。開いていた科目・単元・タブはこの端末だけ（tsubasa-local:v1:nagare）
//  ・この画面は記録を書かない。練習と記録は社会トレーナー・理科トレーナー（#topic=<単元の記録ID> で、その単元がすぐ始まる）
//  ・#u=<単元>&t=<語id>&s=<文id> で開くと、その単元・カード・文から始まる（トレーナーの「📖 流れの文とカードで読む」）
// =========================================================================
(function () {
  'use strict';
  const N = window.Nagare;
  const main = document.getElementById('main'), card = document.getElementById('card');
  if (!N || !N.index()) { main.innerHTML = '<div class="scene">nagare.js か nagare/index.js が読みこめませんでした。同じフォルダに nagare.js と nagare フォルダを置いてください。</div>'; return; }
  const IDX = N.index(), esc = N.esc, plain = N.plain;
  const LKEY = 'tsubasa-local:v1:nagare';
  const LVF = { A: '中学の土台', B: '共通テスト', C: '難関私大' }, LVS = { B: '共テ', C: '難関' };
  const SUBJ_OF = { J: '日本史', W: '世界史', G: '地理', S: '歴史総合', R: '理科' };
  const MAPKEY = { J: 'J', W: 'W', S: 'W', G: 'G' };
  const DK = { '背景': 1, '原因': 2, '結果': 3, '比べる': 4, '説が分かれる': 5 };
  const META = {}; IDX.units.forEach(m => { META[m.id] = m; });
  const unitOf = id => String(id || '').split('-')[0];

  // ---------------------------------------------------------------- 状態
  let st = { subj: '', unit: {}, tab: 'flow', deep: false, pi: 0, show: false, deck: [], view: '', hl: '', q: '', mo: false };
  try { const s = JSON.parse(localStorage.getItem(LKEY) || '{}'); if (s && typeof s === 'object') { if (typeof s.subj === 'string') st.subj = s.subj; if (s.unit && typeof s.unit === 'object') st.unit = s.unit; if (['flow', 'prac', 'map', 'qs'].includes(s.tab)) st.tab = s.tab; st.deep = s.deep === true; } } catch (e) { /* はじめて */ }
  const saveLocal = () => { try { localStorage.setItem(LKEY, JSON.stringify({ subj: st.subj, unit: st.unit, tab: st.tab, deep: st.deep })); } catch (e) { /* 保存できなくても読める */ } };
  const view = () => N.getView('shakai');
  const L = () => N.VIEWS[view()].lv;
  const ok = lv => L().includes(lv);
  function subjects() {
    const O = IDX.orders;
    return view() === 'chu'
      ? [{ id: 'rekishi', name: '📜 歴史', list: O.chu.rekishi, grp: m => (m.s === 'W' ? '' : '') + m.e.replace('原始', '古代').split('〜')[0] }, { id: 'chiri', name: '🗺 地理', list: O.chu.chiri, grp: m => /日本/.test(m.e) ? '日本の地理（中2）' : '世界の地理（中1）' }, { id: 'rika', name: '🔬 理科', list: O.chu.rika, grp: m => m.e }]
      : [{ id: 'J', name: '📜 日本史', list: O.ko.J, grp: m => m.e.split('〜')[0] }, { id: 'W', name: '🌐 世界史', list: O.ko.W, grp: m => m.e.split('〜')[0] }, { id: 'G', name: '🗺 地理', list: O.ko.G, grp: m => /日本/.test(m.e) ? '日本の地理' : '世界の地理' }, { id: 'S', name: '🔗 歴史総合', list: O.ko.S, grp: m => m.e }, { id: 'R', name: '🔬 理科', list: O.ko.R, grp: m => m.e }];
  }
  const curSubj = () => { const ss = subjects(); return ss.find(s => s.id === st.subj) || ss[0]; };
  // 単元：選んでいる科目の中で、最後に開いた単元（なければ最初）
  function curUnitId() { const s = curSubj(); const u = st.unit[s.id]; return u && META[u] ? u : s.list[0]; }
  function subjForUnit(uid) { const ss = subjects(); return (ss.find(s => s.list.includes(uid)) || {}).id || ''; }

  // ---------------------------------------------------------------- 記録（読むだけ）
  function secOf(app) { try { const v = JSON.parse(localStorage.getItem(`tsubasa-${app}:v1:sec`) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function featOn() { try { const f = JSON.parse(localStorage.getItem('tsubasa-common:v1:features') || 'null'); return !!(f && f.on && f.on.nagare === true); } catch (e) { return false; } }
  const recId = uid => N.VIEWS[view()].rec + ':' + uid;
  function chipOf(uid) { const r = secOf(N.appOf(uid))[recId(uid)]; return r && r.s === 'ok' ? '<span class="chip ok">OK</span>' : r && r.s === 'review' ? '<span class="chip rv">復習</span>' : ''; }

  // ---------------------------------------------------------------- 語をさがす
  function termById(id) { const u = N.unit(unitOf(id)); if (u) { const t = u.terms.find(x => x.id === id); if (t) return { t, u }; } const cu = N.unit(curUnitId()); if (cu) { const t = cu.terms.find(x => x.id === id); if (t) return { t, u: cu, mini: true }; } return null; }
  function lightTerm(id) { const r = termById(id); if (r) return { w: r.t.w, lv: r.t.lv }; const x = N.term(id); return x ? { w: x.w, lv: x.lv } : null; }
  // 文の中の語のボタン
  function tbtn(id, label, key) {
    if (!id) return esc(label);
    const u = curUnitId(), lt = lightTerm(id), home = unitOf(id);
    const other = home !== u, os = META[home] && META[u] && META[home].s !== META[u].s;
    const lv = lt ? lt.lv : '';
    if (key && !other && lv && !ok(lv)) return esc(label);   // この段では出さない語（まだ習わない）
    const cls = 't' + (other ? ' r' : '') + (os ? (META[home].s === 'G' ? ' g' : ' j') : '');
    return `<button class="${cls}" data-tid="${esc(id)}">${esc(label)}</button>${lv && !ok(lv) ? `<span class="up ${lv}">${LVS[lv] || ''}</span>` : ''}${other ? `<span class="up${os ? ' J' : ''}">${esc(os ? SUBJ_OF[META[home].s] + ' ' : '')}${esc(home)}</span>` : ''}`;
  }
  // 文（印つき）を HTML に
  function rich(h, u) {
    const TOK = /([【〔])([^|】〕]*)\|([^】〕]*)[】〕]|《S:([A-Za-z0-9_]+)》|《C:([A-Za-z0-9_]+)》|(《L》)/g;
    let out = '', last = 0, m;
    const s = String(h == null ? '' : h);
    while ((m = TOK.exec(s))) {
      out += esc(s.slice(last, m.index)); last = TOK.lastIndex;
      if (m[1]) out += tbtn(m[3], m[2], m[1] === '【');
      else if (m[4]) out += u && u.stats && u.stats[m[4]] ? `<button class="st" data-stat="${esc(m[4])}" title="統計の出典">出典</button>` : '';
      else if (m[5]) out += u && u.consts && u.consts[m[5]] ? `<button class="st" data-const="${esc(m[5])}" title="数値の出典">出典</button>` : '';
      else if (m[6]) out += '<span class="lg" title="理屈や計算で出る値">理屈</span>';
    }
    return out + esc(s.slice(last));
  }

  // ---------------------------------------------------------------- 流れの文
  const hasDeep = u => !!((u.deep || []).length || (u.es || []).length);
  function deepBox(u, sid) {
    const d = (u.deep || []).find(x => x.sc === sid); if (!d) return '';
    return `<details class="deep"><summary><span class="why">なぜ？</span>${esc(d.q)}</summary>${d.it.map(([k, h]) => `<p class="di"><span class="dk k${DK[k] || 1}">${esc(k)}</span>${rich(h, u)}</p>`).join('')}</details>`;
  }
  function essays(u) {
    const es = (u.es || []).filter(e => ok(e.lv)); if (!es.length) return '';
    return `<section class="scene es"><h2>この単元の問い</h2><div class="yr">答えを書いてから「答えの見本」を開こう。</div>${es.map((e, i) => `<div class="eq"><div style="color:var(--sub);font-size:13px">論述・${LVF[e.lv]}</div><p style="margin:4px 0">${esc(e.q)}</p><p class="use">使う語：${e.use.map(([w, id]) => tbtn(id, w)).join('、')}</p><div class="bar" style="margin:6px 0"><button data-ess="${i}" aria-expanded="false">答えの見本</button></div><div class="ans" id="e${i}"><b>答えの見本</b><br>${esc(e.a)}<br>${e.pt && e.pt.length ? `<b>入れたい点</b><ul>${e.pt.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div></div>`).join('')}</section>`;
  }
  function flow(u) {
    const dp = st.deep && hasDeep(u);
    let h = '';
    if (u.note) h += `<p style="margin:0 0 10px">${esc(u.note)}</p>`;
    h += u.sc.map(sc => {
      const ss = sc.ss.filter(s => ok(s.lv)); const figs = (u.figs || []).filter(f => f.sc === sc.id);
      if (!ss.length && !figs.length) return '';
      const n = (u.sn || {})[sc.id];
      return `<section class="scene" id="sc-${esc(sc.id)}"><h2>${esc(sc.t)}</h2><div class="yr">${sc.pl ? `<span class="plc">${esc(sc.pl)}</span>` : ''}${esc(sc.y || '')}</div>
        ${ss.map(s => `<p class="s ${s.lv}" id="s-${esc(s.id)}">${rich(s.h, u)}${s.lv !== 'A' ? `<small>${LVF[s.lv]}</small>` : ''}</p>`).join('')}
        ${figs.map(f => `<figure class="fig"><h4>図：${esc(f.t)}</h4>${f.svg}${f.note ? `<div class="fn">${rich(f.note, u)}</div>` : ''}</figure>`).join('')}
        ${n ? `<p class="sn">説が分かれる点：${esc(n)}</p>` : ''}${dp ? deepBox(u, sc.id) : ''}</section>`;
    }).join('');
    if ((u.pairs || []).length) h += `<section class="scene"><h2>同じころの日本と世界</h2>${u.pairs.map(p => `<div class="pair"><b>${esc(p.yr)}</b>${tbtn(p.j[1], p.j[0])}　と　${tbtn(p.w[1], p.w[0])}<div style="color:var(--sub);font-size:14px">${esc(p.note)}</div></div>`).join('')}</section>`;
    return h + (dp ? essays(u) : '');
  }

  // ---------------------------------------------------------------- カード
  const exName = k => k === '試作' ? '試作問題' : String(k).replace(/^R(\d)/, (m, n) => (2018 + +n) + '年').replace('本旧B', '本試験（旧日本史B）').replace('追旧B', '追試験（旧日本史B）').replace(/本B$/, '本試験（日本史B）').replace(/追B$/, '追試験（日本史B）').replace(/本$/, '本試験').replace(/追$/, '追試験');
  let hist = [], cur = '';
  function sentText(u, sid) { for (const sc of u.sc) for (const s of sc.ss) if (s.id === sid) return s; return null; }
  function mapsOf(u, t) { if (!u.map || !N.map(MAPKEY[u.s])) return []; const ws = [t.w, t.w0].filter(Boolean); return [...u.map.routes, ...u.map.places].filter(x => (x.terms || []).some(w => ws.includes(w)) && x.views.length).slice(0, 3); }
  function cardHtml(t, u, mini) {
    const homeU = unitOf(t.id), other = homeU !== curUnitId();
    const m = META[homeU] || {};
    const back = (t.sn || []).map(id => sentText(u, id)).filter(Boolean)[0];
    const lnk = t.ln && t.ln.length ? t.ln : null;
    return `<h3>${esc(t.w)}</h3><div style="color:var(--sub);font-size:14px">${esc(t.y && t.y !== t.w ? t.y : '')}${t.yr ? '　' + esc(t.yr) + (/^\d+$/.test(t.yr) ? '年' : '') : ''}${other ? `　（${esc(SUBJ_OF[m.s] || '')} ${esc(homeU)} ${esc(m.t || '')}）` : ''}</div>
      <span class="tag ${t.lv}">${LVF[t.lv] || ''}</span>${t.k ? `<span class="tag">${esc(t.k)}</span>` : ''}${t.sure ? `<span class="tag">${esc(t.sure)}</span>` : ''}${(t.km || []).map(k => `<span class="tag">${esc(k)}</span>`).join('')}
      <dl><dt>説明</dt><dd>${rich(t.ex, u)}</dd>
      ${t.fm ? `<dt>式・単位・例</dt><dd>${esc(t.fm)}</dd>` : ''}
      ${t.cf && t.cf.length ? `<dt>まぎらわしい語</dt><dd class="cf">${t.cf.map(([w, id, info]) => `<span class="ot">${id && META[unitOf(id)] ? tbtn(id, w) : esc(w)}${info ? `<small>（${esc(info)}）</small>` : ''}</span>`).join('<span class="sep">／</span>')}</dd>` : ''}
      ${t.yk && t.yk.length ? `<dt>横のつながり</dt><dd>${t.yk.map(([w, id, note, s]) => `<div class="yk">${s === '←' ? '← ' : ''}${tbtn(id, w)}${s && s !== '←' ? `<small>（${esc(s)}）</small>` : ''}<small>　${esc(note)}</small></div>`).join('')}</dd>` : ''}
      ${view() !== 'chu' && u.s === 'J' ? `<dt>共通テストで字面通り出た回</dt><dd>${u.kc === false ? 'まだ調べていない' : t.kh && t.kh.length ? esc(t.kh.map(exName).join('、')) : 'なし（言い換えや因果で問われることがある）'}</dd>` : ''}
      ${lnk ? `<dt>外のページ（押すと別のタブで開く）</dt><dd class="lnk">${lnk.map(([ty, url, ti]) => `<div><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(ti || url)}</a> <small style="color:var(--sub)">${esc(ty === 'wikipedia' ? 'Wikipedia' : ty === 'emuseum' ? 'e国宝' : ty)}</small></div>`).join('')}</dd>` : ''}
      ${back ? `<dt>流れの文</dt><dd>${rich(back.h, u)}</dd>` : ''}
      ${mini ? `<dt></dt><dd style="color:var(--sub);font-size:13px">${esc(SUBJ_OF[m.s] || '')}の用語集から写した短いカードです。</dd>` : ''}</dl>
      <div class="bar" style="margin-bottom:0">${backBtn()}${other ? `<button data-unit="${esc(homeU)}" data-then="${esc(t.id)}">${esc(homeU)}の単元を開く</button>` : mapsOf(u, t).map(x => `<button data-go="${esc(x.id)}">地図：${esc(x.name)}</button>`).join('')}<button data-close>閉じる</button></div>`;
  }
  function backBtn() { if (!hist.length) return ''; const lt = lightTerm(hist[hist.length - 1]); return `<button data-back>← ${esc(lt ? lt.w : '前のカード')}に戻る</button>`; }
  function showCard(html) { card.innerHTML = html; card.classList.add('on'); card.scrollTop = 0; const f = card.querySelector('[data-back]') || card.querySelector('[data-close]'); if (f && f.focus) f.focus(); }
  function openCard(id, from) {
    if (from === 'card' && cur && cur !== id) hist.push(cur); else if (from !== 'back') hist = [];
    cur = id;
    const r = termById(id);
    if (r && !r.mini) { showCard(cardHtml(r.t, r.u, false)); return; }
    showCard('<div class="load">読みこみ中…</div><div class="bar"><button data-close>閉じる</button></div>');
    N.loadUnit(unitOf(id)).then(() => { if (cur !== id) return; const r2 = termById(id); if (r2) showCard(cardHtml(r2.t, r2.u, !!r2.mini)); else showCard('<p>この語のカードが見つかりませんでした。</p><div class="bar"><button data-close>閉じる</button></div>'); })
      .catch(() => { if (cur !== id) return; if (r) showCard(cardHtml(r.t, r.u, true)); else showCard('<p>この語の単元のファイルが読みこめませんでした（nagare フォルダを確かめてください）。</p><div class="bar"><button data-close>閉じる</button></div>'); });
  }
  function closeCard() { card.classList.remove('on'); hist = []; cur = ''; }
  function statHtml(u, i) { const x = u.stats[i]; return `<div class="bar"><button data-close>閉じる</button></div><h3>統計：${esc(x.what)}</h3><dl><dt>文に書いた言い方</dt><dd>${esc(x.value)}</dd><dt>資料の値</dt><dd>${esc(x.fig)}</dd><dt>年</dt><dd>${esc(x.year)}</dd><dt>出典</dt><dd>${esc(x.src)}</dd><dt>資料の場所</dt><dd class="lnk">${/^https:\/\//.test(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a>` : esc(x.url)}</dd></dl><p style="font-size:13px;color:var(--sub);margin:8px 0 0">出典の表を開いて読んだ値です（2026年12月20日）。順位は資料の年のもので、年によって入れかわることがあります。</p>`; }
  function constHtml(u, i) { const c = u.consts[i]; return `<div class="bar"><button data-close>閉じる</button></div><h3>数値：${esc(c.name)}</h3><dl><dt>文で使う値</dt><dd>${esc(c.use)}</dd><dt>出典の値</dt><dd>${esc(c.value)}</dd><dt>出典</dt><dd class="lnk">${/^https:\/\//.test(c.url) ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.src)}</a>` : esc(c.src)}</dd></dl>`; }

  // ---------------------------------------------------------------- カード練習・問題
  function deck(u) { st.deck = u.terms.filter(t => ok(t.lv) && t.ex).map(t => t.id).sort(() => Math.random() - 0.5); st.pi = 0; st.show = false; st.deckU = u.id + view(); }
  function prac(u) {
    if (!st.deck.length || st.deckU !== u.id + view()) deck(u);
    if (!st.deck.length) return '<div class="prac">この段の語はありません。上の「画面の段」を変えてみてください。</div>';
    const t = u.terms.find(x => x.id === st.deck[st.pi % st.deck.length]);
    return `<div class="prac"><div style="color:var(--sub);font-size:14px">${st.pi % st.deck.length + 1} / ${st.deck.length}　${LVF[t.lv]}　<span>（ここは自分で確かめるだけ。記録は「▶ この単元を練習する」で残ります）</span></div>
      <p style="font-size:17px">${esc(plain(t.ex))}</p>
      ${st.show ? `<div class="big">${esc(t.w)}</div><div style="text-align:center;color:var(--sub)">${esc(t.y && t.y !== t.w ? t.y : '')}</div>` : ''}
      <div class="bar">${st.show ? `<button data-next>次へ</button><button data-tid="${esc(t.id)}">カードと流れを見る</button>` : '<button data-reveal>答えを見る</button>'}</div></div>`;
  }
  function qs(u) {
    const list = (u.qs || []).filter(q => ok(q.lv));
    return `<div class="qs">${list.map((x, i) => {
      const fig = x.fig && (u.figs || []).find(f => f.id === x.fig);
      const qm = x.map && VW[x.map.view] ? `<div class="qmap">${svg(x.map.view, { marks: x.map.marks || [], lines: x.map.lines || [], line_labels: x.map.line_labels, q: 'q' + i })}</div>` : x.map ? '<div style="color:var(--sub);font-size:13px">（地図は「地図」の画面を一度開くと出ます）</div>' : '';
      const ans = x.ch ? `${x.a}　${plain(x.ch[x.a - 1] || '')}` : plain(String(x.a));
      return `<div class="q"><div style="color:var(--sub);font-size:13px">${esc(x.ty)}・${LVF[x.lv]}</div><p style="margin:4px 0;white-space:pre-line">${rich(x.q, u)}</p>${fig ? `<figure class="fig">${fig.svg}</figure>` : ''}${qm}${x.ch ? `<ol style="margin:4px 0 8px;padding-left:1.6em">${x.ch.map(c => `<li>${esc(plain(c))}</li>`).join('')}</ol>` : ''}<button data-ans="${i}">答えと解説</button><div class="ans" id="a${i}"><b>${esc(ans)}</b><br>${rich(x.ex, u)}${x.back ? `<br><button data-sent="${esc(x.back)}">流れの文に戻る</button>` : ''}</div></div>`;
    }).join('') || 'この段の問題はありません。'}</div>`;
  }

  // ---------------------------------------------------------------- 地図（確認用の画面と同じ描き方）
  let M = null, VW = {}, PL = {}, RT = {}, BASEM = null;
  function setMap(u) {
    M = u.map; VW = {}; PL = {}; RT = {}; BASEM = M ? N.map(MAPKEY[u.s]) : null;
    if (!M || !BASEM) return;
    M.views.forEach(v => { const b = BASEM.views[v.id]; if (b) VW[v.id] = { id: v.id, name: v.name, bbox: b.bbox, k: b.k, sc: b.scale, w: BASEM.width, h: b.height, land: b.land }; });
    M.places.forEach(p => { PL[p.id] = p; }); M.routes.forEach(r => { RT[r.id] = r; });
    if (!VW[st.view]) st.view = M.views.length ? M.views[0].id : '';
  }
  function prj(v) { const [x0, , , y1] = v.bbox; return (lon, lat) => [((lon - x0) * v.k * v.sc).toFixed(1), ((y1 - lat) * v.sc).toFixed(1)]; }
  function inV(v, lon, lat) { const [x0, y0, x1, y1] = v.bbox; return lon > x0 && lon < x1 && lat > y0 && lat < y1; }
  function nums(v) { let n = 0; const o = {}; M.places.forEach(p => { if (p.views.includes(v.id) && !(p.small_in || []).includes(v.id)) o[p.id] = ++n; }); return o; }
  function svg(vid, o) {
    const v = VW[vid], P = prj(v), num = nums(v);
    let g = `<svg class="map" viewBox="0 0 ${v.w} ${v.h}" role="img" aria-label="${esc(v.name)}の地図（点はおおよその位置）"><defs>${['ai', 'shu'].map(c => `<marker id="ar-${c}-${vid}${o.q || ''}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--${c})"/></marker>`).join('')}</defs><path class="ld" d="${v.land}"/>`;
    const rts = o.marks ? (o.lines || []).map(i => RT[i]).filter(Boolean) : M.routes.filter(r => r.views.includes(vid));
    rts.forEach(r => {
      const pts = r.pts.map(q => P(q[0], q[1]).join(',')).join(' ');
      if (r.kind === 'wall') { g += `<polyline class="wall${o.hl && o.hl !== r.id ? ' dim' : ''}" points="${pts}"/>`; return; }
      const c = 'rt ' + (r.style || 'ai'), col = c.includes('shu') ? 'shu' : 'ai';
      g += `<polyline class="${c}${o.hl && o.hl !== r.id ? ' dim' : ''}" points="${pts}" marker-end="url(#ar-${col}-${vid}${o.q || ''})"/>`;
      const lab = o.line_labels && o.line_labels[r.id];
      if (lab) { const q = r.pts.filter(q => inV(v, q[0], q[1])); const m = q[Math.floor(q.length / 2)] || r.pts[0]; const [x, y] = P(m[0], m[1]); g += `<text class="ll" x="${+x + 8}" y="${+y - 8}">${esc(lab)}</text>`; }
    });
    if (o.marks) { o.marks.forEach(([id, l]) => { const p = PL[id]; if (!p) return; const [x, y] = P(p.lon, p.lat); g += `<g class="mk"><circle cx="${x}" cy="${y}" r="11"/><text x="${x}" y="${y}">${esc(l)}</text></g>`; }); }
    else {
      M.places.filter(p => p.views.includes(vid)).forEach(p => {
        const [x, y] = P(p.lon, p.lat);
        if (!num[p.id]) { g += `<circle class="sm" cx="${x}" cy="${y}" r="3.5"/>`; return; }
        g += `<g class="pt${o.hl === p.id ? ' on' : ''}" data-pl="${esc(p.id)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${o.hl === p.id ? 11 : 8}"/><text x="${x}" y="${y}">${num[p.id]}</text></g>`;
      });
      const h = PL[o.hl]; if (h && num[h.id]) { const [x, y] = P(h.lon, h.lat); const left = +x > v.w * 0.7; g += `<text class="nm" x="${left ? +x - 15 : +x + 15}" y="${+y + 5}" text-anchor="${left ? 'end' : 'start'}">${esc(h.name)}</text>`; }
    }
    return g + '</svg>';
  }
  function info(u) {
    const p = PL[st.hl], r = RT[st.hl]; if (!p && !r) return '<div class="info" style="color:var(--sub)">番号か線の名前を押すと、その場所の説明と関係する用語が出ます。</div>';
    const x = p || r;
    const T = {}; u.terms.forEach(t => { T[t.w] = t; if (t.w0) T[t.w0] = t; });
    const tm = (x.terms || []).map(w => T[w] && ok(T[w].lv) ? `<button class="t" data-tid="${esc(T[w].id)}">${esc(w)}</button>` : esc(w)).join('、');
    const s = (x.sentences || []).map(id => sentText(u, id)).filter(f => f && ok(f.lv))[0];
    return `<div class="info"><h3>${esc(x.name)}${p && p.sub ? `<span style="font-size:15px;color:var(--sub)">（${esc(p.sub)}）</span>` : ''}</h3>${p && p.year ? `<div style="color:var(--sub);font-size:14px">${esc(p.year)}年</div>` : ''}
      <p style="margin:6px 0">${esc(x.note)}</p>${tm ? `<div>関係する用語：${tm}</div>` : ''}${s ? `<p style="margin:6px 0;font-size:14px;color:var(--sub)">流れの文：${esc(plain(s.h))}</p>` : ''}
      <div class="src">${p ? `位置：${esc(p.check || '')}${BASEM.checks && BASEM.checks[p.check] ? '（' + esc(BASEM.checks[p.check]) + '）' : ''}。${esc(p.src || '')}` : esc(r.src || '')}</div></div>`;
  }
  function mapv(u) {
    if (!u.map || !u.map.views.length) return '<div class="mapw">この単元には地図がありません。</div>';
    if (!BASEM) { N.loadMap(MAPKEY[u.s]).then(() => { if (curUnitId() === u.id && (st.tab === 'map' || st.mo)) { setMap(u); if (BASEM) redrawMap(); } }).catch(() => { const h = mapHost(); if (h) h.innerHTML = '<div class="mapw">地図のファイル（nagare/map_' + MAPKEY[u.s] + '.js）が読みこめませんでした。</div>'; }); return '<div class="mapw load">地図を読みこみ中…</div>'; }
    const v = VW[st.view] || VW[M.views[0].id]; if (!v) return '<div class="mapw">地図の範囲が見つかりません。</div>';
    st.view = v.id; const num = nums(v);
    const pl = M.places.filter(p => num[p.id] && p.views.includes(v.id)).map(p => `<button data-pl="${esc(p.id)}" aria-pressed="${st.hl === p.id}"><b>${num[p.id]}</b>${esc(p.name)}${p.year ? `<span style="color:var(--sub);font-size:12px"> ${esc(p.year)}</span>` : ''}</button>`).join('');
    const rl = M.routes.filter(r => r.views.includes(v.id)).map(r => { const s = r.style || 'ai'; const c = r.kind === 'wall' ? 'var(--shu);border-top-width:6px' : (s.includes('shu') ? 'var(--shu)' : 'var(--ai)') + (s.includes('dash') ? ';border-top-style:dashed' : ''); return `<button data-pl="${esc(r.id)}" aria-pressed="${st.hl === r.id}"><span class="sw" style="color:${c}"></span>${esc(r.name)}</button>`; }).join('');
    const vn = (M.view_notes || {})[v.id];
    return `<div class="mapw"><div class="bar" style="margin-top:0">${M.views.map(x => VW[x.id] ? `<button data-view="${esc(x.id)}" aria-pressed="${x.id === v.id}">${esc(x.name)}</button>` : '').join('')}</div>
      ${svg(v.id, { hl: st.hl })}<div style="font-size:13px;color:var(--sub);margin-top:6px">点はおおよその位置です（今の都市や遺跡の位置などから置いたもの）。線の道すじもおおよそです。今の海岸線で描いています。${vn ? esc(String(vn).replace(/点はおおよその位置です。?/, '')) : ''}</div><div class="pl">${pl}</div>${rl ? `<div class="pl">${rl}</div>` : ''}${info(u)}</div>`;
  }

  // ---------------------------------------------------------------- 画面
  function searchHits() {
    const q = (st.q || '').trim(); if (!q) return '';
    const T = N.allTerms(); if (!T) return '<div class="load">語の一覧を読みこみ中…</div>';
    const k = q.normalize('NFKC');
    const all = Object.values(T).filter(t => t.w.includes(k) || (t.y && t.y.includes(k)));
    const hits = all.sort((a, b) => (a.w === k ? -1 : 0) - (b.w === k ? -1 : 0) || a.w.length - b.w.length).slice(0, 40);
    return `<div class="hits">${hits.map(t => `<button data-tid="${esc(t.id)}">${esc(t.w)}<small>${esc((SUBJ_OF[(META[t.u] || {}).s] || '') + ' ' + t.u)}${ok(t.lv) ? '' : '・' + (LVS[t.lv] || '')}</small></button>`).join('') || '<span style="color:var(--sub)">見つかりませんでした</span>'}${all.length > 40 ? `<span style="color:var(--sub);font-size:13px">ほか ${all.length - 40}語（もう少し長く入れるとしぼれます）</span>` : ''}</div>`;
  }
  function unitsList(s) {
    let h = '', g = null;
    s.list.forEach(id => { const m = META[id]; if (!m) return; const gg = s.grp(m); if (gg !== g) { g = gg; h += (h ? '</div>' : '') + `<div class="grp">${esc(g)}</div><div class="units">`; }
      const n = L().reduce((a, l) => a + (m.n[l] || 0), 0);
      h += `<button data-unit="${esc(id)}" aria-pressed="${id === curUnitId()}">${chipOf(id)}${m.s === 'W' && s.id === 'rekishi' ? '🌐 ' : ''}${esc(m.t)}<small>${esc(id)}・${esc(m.s === 'R' ? m.e + '・' + m.y : m.y)}・${n}語</small></button>`; });
    return h + (h ? '</div>' : '');
  }
  // ---------------------------------------------------------------- どこからでも開ける地図（v1.2）
  //  右下の「🗺 地図」で、読んでいる所の上に地図を重ねて開く。閉じると読んでいた所のまま。
  //  横に広い画面（1100px 以上）では本文の右に地図を並べ、地図を開いたまま本文を読み進められる
  const fab = document.createElement('button'); fab.id = 'mapfab'; fab.type = 'button'; fab.setAttribute('data-mapopen', ''); fab.textContent = '🗺 地図'; fab.hidden = true;
  const ov = document.createElement('div'); ov.id = 'mapov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '地図');
  document.body.appendChild(ov); document.body.appendChild(fab);
  const hasMap = u => !!(u && u.map && u.map.views.length && MAPKEY[u.s]);
  function updFab() { fab.hidden = !(hasMap(N.unit(curUnitId())) && st.tab !== 'map' && !st.mo); }
  function mapHost() { return st.mo ? ov.querySelector('.ovb') : st.tab === 'map' ? document.getElementById('view') : null; }
  function redrawMap() { const u = N.unit(curUnitId()), h = mapHost(); if (u && h) h.innerHTML = mapv(u); }
  // 本文の幅が変わっても、読んでいた文が画面の同じ高さに来るようにする
  function keepPos(fn) {
    const els = main.querySelectorAll('#view .s, #view .scene h2, #view .q, #view .prac');
    let a = null, top = 0;
    for (const el of els) { const r = el.getBoundingClientRect(); if (r.bottom > 0) { a = el; top = r.top; break; } }
    fn();
    if (a && a.isConnected) { const d = a.getBoundingClientRect().top - top; if (d) window.scrollBy(0, d); }
  }
  function openMap(pid) {
    const u = N.unit(curUnitId()); if (!hasMap(u)) return;
    keepPos(() => {
      if (pid) { const x = PL[pid] || RT[pid]; if (x) { st.view = x.views[0]; st.hl = x.id; } }
      st.mo = true;
      ov.innerHTML = `<div class="ovh"><b>🗺 地図</b><span>${esc(u.id)} ${esc(u.t)}</span><button data-mapclose>閉じる</button></div><div class="ovb"></div>`;
      ov.classList.add('on'); document.body.classList.add('mapside');
      redrawMap(); updFab();
    });
    const c = ov.querySelector('[data-mapclose]'); if (c && c.focus) c.focus({ preventScroll: true });
  }
  function closeMap(keep) {
    if (!st.mo) return;
    const f = () => { st.mo = false; ov.classList.remove('on'); ov.innerHTML = ''; document.body.classList.remove('mapside'); updFab(); };
    if (keep === false) f(); else keepPos(f);
    if (!fab.hidden && fab.focus) fab.focus({ preventScroll: true });
  }

  function draw(scrollTo) {
    const ss = subjects(), s = curSubj(), uid = curUnitId(), m = META[uid], u = N.unit(uid), v = view();
    st.subj = s.id;
    document.getElementById('ttl').textContent = m ? m.t : '流れで読む';
    document.getElementById('sub').textContent = m ? `${SUBJ_OF[m.s]} ${uid}　${m.s === 'R' ? m.e + '・' + m.y : m.e + '・' + m.y}　流れの文の中で用語を覚える` : '';
    document.title = (m ? m.t + ' ' : '') + '流れで読む';
    const app = N.appOf(uid), fo = featOn();
    const tr = app === 'rika' ? '理科トレーナー.html' : '社会トレーナー.html';
    const n = m ? L().reduce((a, l) => a + (m.n[l] || 0), 0) : 0;
    main.innerHTML = `
      <div class="bar"><span class="lbl">画面の段</span>${Object.entries(N.VIEWS).map(([k, x]) => `<button data-nview="${k}" aria-pressed="${k === v}">${esc(x.name)}</button>`).join('')}</div>
      <div class="bar"><span class="lbl">科目</span>${ss.map(x => `<button data-subj="${esc(x.id)}" aria-pressed="${x.id === s.id}">${esc(x.name)}</button>`).join('')}</div>
      <details class="pick" id="pick"><summary>単元を選ぶ（いま：${esc(uid)} ${esc(m ? m.t : '')}）</summary>
        <div class="search"><input id="q" type="search" placeholder="用語をさがす（例：ナウマンゾウ、こふん）" value="${esc(st.q)}" autocomplete="off"></div><div id="hits">${searchHits()}</div>
        ${unitsList(s)}</details>
      ${n ? (fo ? `<a class="go" href="${tr}#topic=${encodeURIComponent(recId(uid))}">▶ この単元を練習する（記録が残る・${esc(N.VIEWS[v].name)}の段）</a>` : `<div class="go off">練習して記録を残すには、ホームの ⚙「新しい機能」で「📖 流れで覚える」をオンにしてください（${tr.replace('.html', '')}に出ます）</div>`) : ''}
      <div class="bar" role="tablist"><span class="lbl">画面</span>
        <button data-tab="flow" aria-pressed="${st.tab === 'flow'}">流れの文</button><button data-tab="prac" aria-pressed="${st.tab === 'prac'}">カード練習</button>${u && u.map && u.map.views.length ? `<button data-tab="map" aria-pressed="${st.tab === 'map'}">地図</button>` : ''}<button data-tab="qs" aria-pressed="${st.tab === 'qs'}">問題</button></div>
      ${u && hasDeep(u) && st.tab === 'flow' ? `<div class="bar"><span class="lbl">深掘り</span><button data-deep="0" aria-pressed="${!st.deep}">流れだけ</button><button data-deep="1" aria-pressed="${st.deep}">なぜ？と問いも</button></div>` : ''}
      ${st.tab === 'flow' ? `<div class="legend"><span style="--k:var(--pan);outline:1px solid var(--line)">中学</span>${v !== 'chu' ? '<span style="--k:var(--b)">共テで足す文</span>' : ''}${v === 'nan' ? '<span style="--k:var(--c)">難関で足す文</span>' : ''}<span>下線の語を押すとカード</span><span>点線はほかの単元の語・赤は別の科目の語</span></div>` : ''}
      <div id="view">${u ? (st.tab === 'prac' ? prac(u) : st.tab === 'map' && u.map ? mapv(u) : st.tab === 'qs' ? qs(u) : flow(u)) : '<div class="load">読みこみ中…</div>'}</div>
      <p class="note">${u ? esc(`この単元：${uid} 版${u.ver || ''}（${u.made || ''}）。データの版 ${IDX.ver}。`) : ''}説明・流れの文・なぜ？の箱は通説によるものです。年号・数字・人名は2026年12月に全体を見直し、主なものを公的な資料や百科事典で確かめました（すべての文を出典と照らしたわけではありません。統計と理科の数値は「出典」のボタンのものが確かめた値です）。地図の点はおおよその位置です。外のページは押したときだけ別のタブで開きます。</p>`;
    const qi = document.getElementById('q');
    if (qi) { qi.addEventListener('input', () => { st.q = qi.value; if (st.q.trim() && !N.allTerms()) N.loadTerms().then(() => { const h = document.getElementById('hits'); if (h) h.innerHTML = searchHits(); }).catch(() => {}); const h = document.getElementById('hits'); if (h) h.innerHTML = searchHits(); }); }
    if (st.q) document.getElementById('pick').open = true;
    if (!u) { N.loadUnit(uid).then(() => { if (curUnitId() === uid) { setMap(N.unit(uid)); draw(scrollTo); } }).catch(() => { document.getElementById('view').innerHTML = `<div class="scene">単元のファイル nagare/${esc(uid)}.js が読みこめませんでした。nagare フォルダを全部入れたか確かめてください。</div>`; }); return; }
    updFab();
    if (scrollTo) { const el = document.getElementById(scrollTo); if (el && el.scrollIntoView) { el.classList.add('hl'); el.scrollIntoView({ block: 'center' }); } }
  }
  function openUnit(uid, then) {
    if (!META[uid]) return;
    const sj = subjForUnit(uid);
    if (sj) st.subj = sj; else { const m = META[uid]; if (view() === 'chu' && m.s === 'S') { N.setView('ko'); st.subj = 'S'; } }
    st.unit[st.subj] = uid; st.hl = ''; st.view = '';
    saveLocal(); closeCard(); closeMap(false);
    const go = () => { setMap(N.unit(uid)); draw(then && then.s ? 's-' + then.s : ''); if (then && then.t) openCard(then.t, ''); if (!(then && then.s)) window.scrollTo(0, 0); };
    if (N.unit(uid)) go(); else { draw(); N.loadUnit(uid).then(() => { if (curUnitId() === uid) go(); }).catch(() => draw()); }
  }

  // ---------------------------------------------------------------- 押したとき
  document.addEventListener('click', e => {
    const g = e.target.closest('g[data-pl]'); if (g) { st.hl = st.hl === g.dataset.pl ? '' : g.dataset.pl; redrawMap(); return; }
    const b = e.target.closest('button'); if (!b) return;
    const u = N.unit(curUnitId());
    if (b.hasAttribute('data-mapopen')) openMap();
    else if (b.hasAttribute('data-mapclose')) closeMap();
    else if (b.dataset.nview) { closeMap(false); N.setView(b.dataset.nview); const uid = curUnitId(); const sj = subjForUnit(uid); st.subj = sj || ''; if (sj) st.unit[sj] = uid; saveLocal(); closeCard(); draw(); }
    else if (b.dataset.subj) { closeMap(false); st.subj = b.dataset.subj; st.hl = ''; st.view = ''; saveLocal(); closeCard(); const uid = curUnitId(); if (N.unit(uid)) setMap(N.unit(uid)); draw(); }
    else if (b.dataset.unit) { openUnit(b.dataset.unit, b.dataset.then ? { t: b.dataset.then } : null); }
    else if (b.dataset.tab) { if (b.dataset.tab === 'map') closeMap(false); st.tab = b.dataset.tab; saveLocal(); draw(); }
    else if (b.dataset.deep) { st.deep = b.dataset.deep === '1'; saveLocal(); draw(); }
    else if (b.dataset.ess) { const a = document.getElementById('e' + b.dataset.ess); a.classList.toggle('on'); b.setAttribute('aria-expanded', a.classList.contains('on')); }
    else if (b.dataset.sent) { closeMap(false); st.tab = 'flow'; saveLocal(); draw('s-' + b.dataset.sent); }
    else if (b.dataset.stat && u && u.stats) { hist = []; cur = ''; showCard(statHtml(u, b.dataset.stat)); }
    else if (b.dataset.const && u && u.consts) { hist = []; cur = ''; showCard(constHtml(u, b.dataset.const)); }
    else if (b.dataset.tid) openCard(b.dataset.tid, b.closest('#card') ? 'card' : '');
    else if (b.hasAttribute('data-back') && hist.length) openCard(hist.pop(), 'back');
    else if (b.dataset.view) { st.view = b.dataset.view; st.hl = ''; redrawMap(); }
    else if (b.dataset.pl) { st.hl = st.hl === b.dataset.pl ? '' : b.dataset.pl; redrawMap(); }
    else if (b.dataset.go) { const x = PL[b.dataset.go] || RT[b.dataset.go]; if (x) { closeCard(); if (st.tab === 'map') { st.view = x.views[0]; st.hl = x.id; redrawMap(); } else openMap(x.id); } }
    else if (b.hasAttribute('data-close')) closeCard();
    else if (b.hasAttribute('data-reveal')) { st.show = true; draw(); }
    else if (b.hasAttribute('data-next')) { st.pi++; st.show = false; draw(); }
    else if (b.dataset.ans) document.getElementById('a' + b.dataset.ans).classList.toggle('on');
  });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (card.classList.contains('on')) closeCard(); else closeMap(); });

  // ---------------------------------------------------------------- はじめ（#u=単元&t=語&s=文）
  const hp = {}; String(location.hash || '').replace(/^#/, '').split('&').forEach(kv => { const [k, v] = kv.split('='); if (k && v) { try { hp[k] = decodeURIComponent(v); } catch (e) { hp[k] = v; } } });
  if (hp.u && META[hp.u]) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* なくても動く */ } openUnit(hp.u, { t: hp.t, s: hp.s }); }
  else openUnit(curUnitId());
  window.__nagareReader = { draw, openUnit, openCard, openMap, closeMap, state: () => st };
})();
