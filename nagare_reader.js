// =========================================================================
// nagare_reader.js v1.11.0（2026-12-26 用語カードに、説明を確かめた資料の名と場所を出す）／v1.10.0（2026-12-26 世界史の「出典」で、資料で確かめた年を出す）／v1.9.0（2026-12-26 政治・経済を足した）／v1.8.0（2026-12-26 倫理を足した）／v1.7.0（2026-12-25 公共・公民を足した）／v1.6.0（2026-12-25 本物のブラウザで全単元を見て直した：地図の点と字を画面の幅に合わせて読める大きさに・点の重なりをずらす・小さい図は「📊 図」で大きく・問いの答えの印・戻る文がこの段にない時・かっこの折り返し・漢字）／v1.5.1（2026-12-23 カードの「式・単位・例」に出ていた内部の印を消した）／v1.5.0（2026-12-22 理科は物理・化学・生物・地学の大分類で単元を選ぶ）／v1.4.0（2026-12-22 図を関係の深い文のそばに：広い画面は本文の右に見えたまま、狭い画面は文のすぐ後＋右下の「📊 図」・図の中の語を押すとカード）／v1.3.0（2026-12-21 出典の確認を画面の注に書く）／v1.2.0（2026-12-21 まぎらわしい語もカードへのリンク・どこからでも開ける地図）／v1.0.0（2026-12-20）— 「流れで読む」の画面（流れで読む.html から読む。nagare.js が先）
//  ・見た目と動きは、確認用の画面（日本史・世界史・地理・歴史総合・理科）と同じ型：流れの文 → 段つきの用語 → カード、なぜ？の箱、地図・図、問題
//  ・画面の段（中学／高校／難関まで）は Nagare.setView（同期される設定）。開いていた科目・単元・タブはこの端末だけ（tsubasa-local:v1:nagare）
//  ・この画面は記録を書かない。練習と記録は社会トレーナー・理科トレーナー（#topic=<単元の記録ID> で、その単元がすぐ始まる）
//  ・#u=<単元>&t=<語id>&s=<文id> で開くと、その単元・カード・文から始まる（トレーナーの「📖 流れの文とカードで読む」）
// =========================================================================
(function () {
  'use strict';
  const N = window.Nagare;
  const main = document.getElementById('main'), card = document.getElementById('card');
  if (!N || !N.index()) { main.innerHTML = '<div class="scene">nagare.js か nagare/index.js が読み込めませんでした。同じフォルダに nagare.js と nagare フォルダを置いてください。</div>'; return; }
  const IDX = N.index(), esc = N.esc, plain = N.plain;
  const LKEY = 'tsubasa-local:v1:nagare';
  const LVF = { A: '中学の土台', B: '共通テスト', C: '難関私大' }, LVS = { B: '共テ', C: '難関' };
  const SUBJ_OF = { J: '日本史', W: '世界史', G: '地理', S: '歴史総合', R: '理科', P: '公共', E: '倫理', K: '政治・経済' };
  const MAPKEY = { J: 'J', W: 'W', S: 'W', G: 'G' };
  const DK = { '背景': 1, '原因': 2, '結果': 3, '比べる': 4, '説が分かれる': 5 };
  const META = {}; IDX.units.forEach(m => { META[m.id] = m; });
  const unitOf = id => String(id || '').split('-')[0];

  // ---------------------------------------------------------------- 状態
  let st = { subj: '', unit: {}, bun: null, tab: 'flow', deep: false, pi: 0, show: false, deck: [], view: '', hl: '', q: '', mo: false, fo: false };
  try { const s = JSON.parse(localStorage.getItem(LKEY) || '{}'); if (s && typeof s === 'object') { if (typeof s.subj === 'string') st.subj = s.subj; if (s.unit && typeof s.unit === 'object') st.unit = s.unit; if (['flow', 'prac', 'map', 'qs'].includes(s.tab)) st.tab = s.tab; st.deep = s.deep === true; if (typeof s.bun === 'string') st.bun = s.bun; } } catch (e) { /* 初めて */ }
  const saveLocal = () => { try { localStorage.setItem(LKEY, JSON.stringify({ subj: st.subj, unit: st.unit, tab: st.tab, deep: st.deep, bun: st.bun || '' })); } catch (e) { /* 保存できなくても読める */ } };
  const view = () => N.getView('shakai');
  const L = () => N.VIEWS[view()].lv;
  const ok = lv => L().includes(lv);
  function subjects() {
    const O = IDX.orders;
    return view() === 'chu'
      ? [{ id: 'rekishi', name: '📜 歴史', list: O.chu.rekishi, grp: m => (m.s === 'W' ? '' : '') + m.e.replace('原始', '古代').split('〜')[0] }, { id: 'chiri', name: '🗺 地理', list: O.chu.chiri, grp: m => /日本/.test(m.e) ? '日本の地理（中2）' : '世界の地理（中1）' }, ...(O.chu.koumin ? [{ id: 'koumin', name: '🏛 公民', list: O.chu.koumin, grp: m => m.e }] : []), { id: 'rika', name: '🔬 理科', list: O.chu.rika, grp: m => m.e }]
      : [{ id: 'J', name: '📜 日本史', list: O.ko.J, grp: m => m.e.split('〜')[0] }, { id: 'W', name: '🌐 世界史', list: O.ko.W, grp: m => m.e.split('〜')[0] }, { id: 'G', name: '🗺 地理', list: O.ko.G, grp: m => /日本/.test(m.e) ? '日本の地理' : '世界の地理' }, { id: 'S', name: '🔗 歴史総合', list: O.ko.S, grp: m => m.e }, ...(O.ko.P ? [{ id: 'P', name: '🏛 公共', list: O.ko.P, grp: m => m.e }] : []), ...(O.ko.E ? [{ id: 'E', name: '🧭 倫理', list: O.ko.E, grp: m => m.e }] : []), ...(O.ko.K ? [{ id: 'K', name: '📈 政治・経済', list: O.ko.K, grp: m => m.e }] : []), { id: 'R', name: '🔬 理科', list: O.ko.R, grp: m => m.e }];
  }
  const curSubj = () => { const ss = subjects(); return ss.find(s => s.id === st.subj) || ss[0]; };
  // v1.5 理科の大分類（物理・化学・生物・地学。単元の表の y）。st.bun が '' なら学年順にぜんぶ
  const CATS = N.RIKA_CATS || [['物理', '🧲'], ['化学', '⚗️'], ['生物', '🌱'], ['地学', '🌏']];
  const isRika = s => s.id === 'rika' || s.id === 'R';
  const bunKey = s => s.id + '/' + st.bun;
  function listOf(s) { return isRika(s) && st.bun ? s.list.filter(id => META[id] && META[id].y === st.bun) : s.list; }
  // 単元：選んでいる科目（理科は大分類）の中で、最後に開いた単元（なければ最初）
  function curUnitId() {
    const s = curSubj();
    if (isRika(s) && st.bun === null) { const u0 = st.unit[s.id]; st.bun = (u0 && META[u0] && META[u0].y) || CATS[0][0]; }
    const L2 = listOf(s);
    if (isRika(s) && st.bun) { const ub = st.unit[bunKey(s)]; if (ub && L2.includes(ub)) return ub; const u = st.unit[s.id]; return u && L2.includes(u) ? u : L2[0] || s.list[0]; }
    const u = st.unit[s.id]; return u && META[u] ? u : s.list[0];
  }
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
    out += esc(s.slice(last));
    return out.replace(/([（「『〈]*)(<button class="t[^>]*>[^<]*<\/button>(?:<span class="up[^>]*>[^<]*<\/span>)*)([、。，．）」』〉]*)/g, (m, a, b, c) => a || c ? `<span class="nb">${a}${b}${c}</span>` : m);
  }


  // ---------------------------------------------------------------- 図（v1.4.0）
  //  図と文のつながり：図の中の文字（ラベル・題）と、文の中の語の重なりを数える。
  //  いちばん重なる文の半分以上重なる文のうち、最初の文の後に図を置く（まとめの表は、その話が始まる所から見える）
  function figAnchor(u, f, ss) {
    const lab = []; String(f.svg).replace(/<text[^>]*>([\s\S]*?)<\/text>/g, (m, x) => { lab.push(x.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ')); return m; });
    const lt = lab.join(' '), all = lt + ' ' + f.t, kw = new Set(), tw = new Set();
    lt.split(/[\s（）()：:、。・,，/→←↑↓＋+＝=「」『』〔〕[\]0-9０-９.%℃]+/).forEach(w => { w = w.trim(); if (w.length >= 2 && !/^[a-zA-Z]{1,2}$/.test(w)) kw.add(w); });
    (u.terms || []).forEach(t => [t.w, t.w0].forEach(w => { if (w && w.length >= 2 && all.includes(w)) tw.add(w); }));
    const sc = ss.map(s => { const p = plain(s.h); let k = 0; kw.forEach(w => { if (p.includes(w)) k++; }); tw.forEach(w => { if (p.includes(w)) k += 2; }); return k; });
    const best = Math.max(0, ...sc); if (!best) return 0;
    return sc.findIndex(x => x >= Math.max(1, best / 2));
  }
  //  図の中の語（その単元の、この段で出す用語と同じ文字）を押すとカード
  function figSvg(u, f) {
    const T = {}; (u.terms || []).forEach(t => { if (ok(t.lv)) [t.w, t.w0].forEach(w => { if (w && !T[w]) T[w] = t.id; }); });
    // 文の中でほかの単元の語として出てくる語（〔魚類|R01-035〕など）も
    (u.sc || []).forEach(sc => sc.ss.forEach(x => { if (!ok(x.lv)) return; String(x.h).replace(/〔([^|】〕]*)\|([^】〕]*)〕/g, (m, w, id) => { if (w && id && !T[w] && META[unitOf(id)]) T[w] = id; return m; }); }));
    return String(f.svg).replace(/<text([^>]*)>([^<]*)<\/text>/g, (m, a, x) => {
      const id = T[x.trim()]; if (!id || /data-tid/.test(a)) return m;
      const a2 = /\sclass="/.test(a) ? a.replace(/\sclass="([^"]*)"/, ' class="$1 tl"') : a + ' class="tl"';
      return `<text${a2} data-tid="${esc(id)}" role="button" tabindex="0"><title>${esc(x.trim())}のカード</title>${x}</text>`;
    });
  }
  function figHtml(u, f, extra) { return `<figure class="fig" data-fig="${esc(f.id)}"><h4>図：${esc(f.t)}</h4>${figSvg(u, f)}${f.note ? `<div class="fn">${rich(f.note, u)}</div>` : ''}${extra || ''}</figure>`; }

  // ---------------------------------------------------------------- 流れの文
  const hasDeep = u => !!((u.deep || []).length || (u.es || []).length);
  function deepBox(u, sid) {
    const d = (u.deep || []).find(x => x.sc === sid); if (!d) return '';
    return `<details class="deep"><summary><span class="why">なぜ？</span>${esc(d.q)}</summary>${d.it.map(([k, h]) => `<p class="di"><span class="dk k${DK[k] || 1}">${esc(k)}</span>${rich(h, u)}</p>`).join('')}</details>`;
  }
  function essays(u) {
    const es = (u.es || []).filter(e => ok(e.lv)); if (!es.length) return '';
    return `<section class="scene es"><h2>この単元の問い</h2><div class="yr">答えを書いてから「答えの見本」を開こう。</div>${es.map((e, i) => `<div class="eq"><div style="color:var(--sub);font-size:13px">論述・${LVF[e.lv]}</div><p style="margin:4px 0">${rich(e.q, u)}</p><p class="use">使う語：${e.use.map(([w, id]) => tbtn(id, w)).join('、')}</p><div class="bar" style="margin:6px 0"><button data-ess="${i}" aria-expanded="false">答えの見本</button></div><div class="ans" id="e${i}"><b>答えの見本</b><br>${rich(e.a, u)}<br>${e.pt && e.pt.length ? `<b>入れたい点</b><ul>${e.pt.map(p => `<li>${rich(p, u)}</li>`).join('')}</ul>` : ''}</div></div>`).join('')}</section>`;
  }
  function flow(u) {
    const dp = st.deep && hasDeep(u);
    let h = '';
    if (u.note) h += `<p style="margin:0 0 10px">${esc(u.note)}</p>`;
    h += u.sc.map(sc => {
      const ss = sc.ss.filter(s => ok(s.lv)); const figs = (u.figs || []).filter(f => f.sc === sc.id);
      if (!ss.length && !figs.length) return '';
      const n = (u.sn || {})[sc.id];
      const para = (s, i) => `<p class="s ${s.lv}" id="s-${esc(s.id)}"${figs.length ? ` style="grid-row:${i + 1}"` : ''}>${rich(s.h, u)}${s.lv !== 'A' ? `<small>${LVF[s.lv]}</small>` : ''}</p>`;
      let body;
      if (!figs.length) body = ss.map(para).join('');
      else {
        // 図は、いちばん関係の深い文のすぐ後に置く（広い画面では右の列に並べ、その文から場面の終わりまで見えたままにする）
        const at = {}; figs.forEach(f => { const i = ss.length ? figAnchor(u, f, ss) : 0; (at[i] = at[i] || []).push(f); });
        const starts = Object.keys(at).map(Number).sort((a, b) => a - b);
        const grp = i => { const k = starts.indexOf(i), end = k + 1 < starts.length ? starts[k + 1] : ss.length + 1; return `<div class="figc" style="grid-row:${i + 1} / ${end + 1}"><div class="figs">${at[i].map(f => figHtml(u, f)).join('')}</div></div>`; };
        body = `<div class="sgrid" style="grid-template-rows:repeat(${ss.length},auto) 1fr">${ss.map((s, i) => para(s, i) + (at[i] ? grp(i) : '')).join('')}${!ss.length ? grp(0) : ''}<div class="sfill" style="grid-row:${ss.length + 1}"></div></div>`;
      }
      return `<section class="scene${figs.length ? ' hasfig' : ''}" id="sc-${esc(sc.id)}"><h2>${esc(sc.t)}</h2><div class="yr">${sc.pl ? `<span class="plc">${esc(sc.pl)}</span>` : ''}${esc(sc.y || '')}</div>
        ${body}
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
      ${t.fm ? `<dt>式・単位・例</dt><dd>${esc(plain(t.fm))}</dd>` : ''}
      ${t.cf && t.cf.length ? `<dt>紛らわしい語</dt><dd class="cf">${t.cf.map(([w, id, info]) => `<span class="ot">${id && META[unitOf(id)] ? tbtn(id, w) : esc(w)}${info ? `<small>（${esc(info)}）</small>` : ''}</span>`).join('<span class="sep">／</span>')}</dd>` : ''}
      ${t.yk && t.yk.length ? `<dt>横のつながり</dt><dd>${t.yk.map(([w, id, note, s]) => `<div class="yk">${s === '←' ? '← ' : ''}${tbtn(id, w)}${s && s !== '←' ? `<small>（${esc(s)}）</small>` : ''}<small>　${esc(note)}</small></div>`).join('')}</dd>` : ''}
      ${view() !== 'chu' && u.s === 'J' ? `<dt>共通テストで字面通り出た回</dt><dd>${u.kc === false ? 'まだ調べていない' : t.kh && t.kh.length ? esc(t.kh.map(exName).join('、')) : 'なし（言い換えや因果で問われることがある）'}</dd>` : ''}
      ${lnk ? `<dt>外のページ（押すと別のタブで開く）</dt><dd class="lnk">${lnk.map(([ty, url, ti]) => `<div><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(ti || url)}</a> <small style="color:var(--sub)">${esc(ty === 'wikipedia' ? 'Wikipedia' : ty === 'emuseum' ? 'e国宝' : ty)}</small></div>`).join('')}</dd>` : ''}
      ${back ? `<dt>流れの文</dt><dd>${rich(back.h, u)}</dd>` : ''}
      ${t.sr && t.sr.length ? `<dt>説明を確かめた資料（押すと別のタブで開く）</dt><dd class="lnk" style="font-size:14px">${t.sr.filter(x => /^https:\/\//.test(x[1])).map(([n, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join('、')}</dd>` : ''}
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
    showCard('<div class="load">読み込み中…</div><div class="bar"><button data-close>閉じる</button></div>');
    N.loadUnit(unitOf(id)).then(() => { if (cur !== id) return; const r2 = termById(id); if (r2) showCard(cardHtml(r2.t, r2.u, !!r2.mini)); else showCard('<p>この語のカードが見つかりませんでした。</p><div class="bar"><button data-close>閉じる</button></div>'); })
      .catch(() => { if (cur !== id) return; if (r) showCard(cardHtml(r.t, r.u, true)); else showCard('<p>この語の単元のファイルが読み込めませんでした（nagare フォルダを確かめてください）。</p><div class="bar"><button data-close>閉じる</button></div>'); });
  }
  function closeCard() { card.classList.remove('on'); hist = []; cur = ''; }
  function statHtml(u, i) { const x = u.stats[i]; return `<div class="bar"><button data-close>閉じる</button></div><h3>${'PEKW'.includes(u.s) ? '確かめた内容' : '統計'}：${esc(x.what)}</h3><dl><dt>${'EKW'.includes(u.s) ? '資料で読んだこと' : '文に書いた言い方'}</dt><dd>${esc(x.value)}</dd>${x.fig ? `<dt>資料の値</dt><dd>${esc(x.fig)}</dd>` : ''}${x.year ? `<dt>${'PK'.includes(u.s) ? 'いつのもの' : '年'}</dt><dd>${esc(x.year)}</dd>` : ''}<dt>出典</dt><dd>${esc(x.src)}</dd>${x.check === '報道' ? '<dt>確かめ方</dt><dd>報道の記事で確かめた（公式の資料はまだ読んでいない）</dd>' : ''}${x.url ? `<dt>資料の場所</dt><dd class="lnk">${/^https:\/\//.test(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url)}</a>` : esc(x.url)}</dd>` : ''}</dl><p style="font-size:13px;color:var(--sub);margin:8px 0 0">${esc(u.stnote || '出典の表を開いて読んだ値です（2026年12月20日）。順位は資料の年のもので、年によって入れ替わることがあります。')}</p>`; }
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
  const qmapSvg = (x, i) => svg(x.map.view, { marks: x.map.marks || [], lines: x.map.lines || [], line_labels: x.map.line_labels, q: 'q' + i });
  function redrawQmaps(u) { const list = (u.qs || []).filter(q => ok(q.lv)); main.querySelectorAll('[data-qmap]').forEach(el => { const x = list[+el.dataset.qmap]; if (x && x.map && VW[x.map.view]) el.innerHTML = qmapSvg(x, +el.dataset.qmap); }); }
  function qs(u) {
    const list = (u.qs || []).filter(q => ok(q.lv)), msg = t => main.querySelectorAll('[data-qmap] .load').forEach(e => { e.textContent = t; });
    if (list.some(x => x.map && !VW[x.map.view]) && !BASEM && MAPKEY[u.s]) N.loadMap(MAPKEY[u.s]).then(() => { if (curUnitId() !== u.id || st.tab !== 'qs') return; setMap(u); redrawQmaps(u); }).catch(() => msg('地図のファイルが読み込めませんでした。'));
    return `<div class="qs">${list.map((x, i) => {
      const fig = x.fig && (u.figs || []).find(f => f.id === x.fig);
      const qm = x.map && VW[x.map.view] ? `<div class="qmap" data-qmap="${i}">${qmapSvg(x, i)}</div>` : x.map ? `<div class="qmap" data-qmap="${i}"><span class="load">地図を読み込み中…</span></div>` : '';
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
  // 地図が画面に出る幅（px）。測れないときは地図の元の幅
  function mapPx(q) {
    const h = st.mo ? ov.querySelector('.ovb') : main; if (!h || !h.clientWidth) return 0;
    const cs = getComputedStyle(h), w = h.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
    return q ? Math.min(520, w - 34) : w - 26;
  }
  // 番号の丸どうしが重ならないように少しずつずらす（元の場所は小さい点と線で示す）
  function spread(ps, R, v) {
    const a = ps.map(p => ({ x: p[0], y: p[1], x0: p[0], y0: p[1] })), D = R * 2.08;
    for (let k = 0; k < 120; k++) { let mv = false;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { let dx = a[j].x - a[i].x, dy = a[j].y - a[i].y, d = Math.hypot(dx, dy); if (d >= D) continue; mv = true; if (d < 0.01) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; } const m = (D - Math.min(d, D)) / 2 + 0.05; a[i].x -= dx / d * m; a[i].y -= dy / d * m; a[j].x += dx / d * m; a[j].y += dy / d * m; }
      a.forEach(p => { p.x = Math.min(v.w - R, Math.max(R, p.x)); p.y = Math.min(v.h - R, Math.max(R, p.y)); }); if (!mv) break; }
    return a;
  }
  const lead = (p, R, z) => Math.hypot(p.x - p.x0, p.y - p.y0) < R * 0.5 ? '' : `<line class="ld2" x1="${p.x0.toFixed(1)}" y1="${p.y0.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" style="stroke-width:${(1.5 * z).toFixed(2)}"/><circle class="o0" cx="${p.x0.toFixed(1)}" cy="${p.y0.toFixed(1)}" r="${(2.6 * z).toFixed(1)}"/>`;
  function svg(vid, o) {
    const v = VW[vid], P = prj(v), num = nums(v), px = mapPx(!!o.marks), z = px > 0 ? v.w / px : 1, f1 = x => (x * z).toFixed(1);   // z：画面の1px が地図の座標でいくつか
    let g = `<svg class="map" viewBox="0 0 ${v.w} ${v.h}" role="img" aria-label="${esc(v.name)}の地図（点はおおよその位置）"><defs>${['ai', 'shu'].map(c => `<marker id="ar-${c}-${vid}${o.q || ''}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--${c})"/></marker>`).join('')}</defs><path class="ld" d="${v.land}"/>`;
    let lls = '';
    const rts = o.marks ? (o.lines || []).map(i => RT[i]).filter(Boolean) : M.routes.filter(r => r.views.includes(vid));
    rts.forEach(r => {
      const pts = r.pts.map(q => P(q[0], q[1]).join(',')).join(' ');
      if (r.kind === 'wall') { g += `<polyline class="wall${o.hl && o.hl !== r.id ? ' dim' : ''}" style="stroke-width:${f1(o.marks ? 5 : 6)}" points="${pts}"/>`; return; }
      const c = 'rt ' + (r.style || 'ai'), col = c.includes('shu') ? 'shu' : 'ai';
      g += `<polyline class="${c}${o.hl && o.hl !== r.id ? ' dim' : ''}" style="stroke-width:${f1(2.5)}${c.includes('dash') ? ';stroke-dasharray:' + f1(7) + ' ' + f1(5) : ''}" points="${pts}" marker-end="url(#ar-${col}-${vid}${o.q || ''})"/>`;
      const lab = o.line_labels && o.line_labels[r.id];
      if (lab) { const q = r.pts.filter(q => inV(v, q[0], q[1])); const m = q[Math.floor(q.length / 2)] || r.pts[0]; const [x, y] = P(m[0], m[1]); lls += `<text class="ll" style="font-size:${f1(15)}px;stroke-width:${f1(4)}" x="${(+x + 8 * z).toFixed(1)}" y="${(+y - 8 * z).toFixed(1)}">${esc(lab)}</text>`; }
    });
    if (o.marks) {
      const R = 11 * z, ms = o.marks.filter(([id]) => PL[id]), at = spread(ms.map(([id]) => P(PL[id].lon, PL[id].lat).map(Number)), R, v);
      g += at.map(p => lead(p, R, z)).join('') + lls;
      ms.forEach(([id, l], i) => { const x = at[i].x.toFixed(1), y = at[i].y.toFixed(1); g += `<g class="mk"><circle cx="${x}" cy="${y}" r="${R.toFixed(1)}" style="stroke-width:${f1(2)}"/><text x="${x}" y="${y}" style="font-size:${f1(13)}px">${esc(l)}</text></g>`; });
    } else {
      const R = 9 * z, pn = [], sm = [];
      M.places.filter(p => p.views.includes(vid)).forEach(p => (num[p.id] ? pn : sm).push(p));
      sm.forEach(p => { const [x, y] = P(p.lon, p.lat); g += `<circle class="sm" cx="${x}" cy="${y}" r="${f1(3.5)}" style="stroke-width:${f1(1)}"/>`; });
      const at = spread(pn.map(p => P(p.lon, p.lat).map(Number)), R, v);
      g += at.map(p => lead(p, R, z)).join('') + lls;
      pn.map((p, i) => [p, at[i]]).sort((a, b) => (a[0].id === o.hl) - (b[0].id === o.hl)).forEach(([p, q]) => {
        const on = o.hl === p.id, x = q.x.toFixed(1), y = q.y.toFixed(1);
        g += `<g class="pt${on ? ' on' : ''}" data-pl="${esc(p.id)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${f1(on ? 11 : 9)}" style="stroke-width:${f1(1.2)}"/><text x="${x}" y="${y}" style="font-size:${f1(on ? 13 : 11)}px">${num[p.id]}</text></g>`;
      });
      // 選んだ場所の名前：右・左・上・下のうち、地図の中に収まって、ほかの番号をいちばん隠さない所。収まらないときは、かっこの前だけ
      const hi = pn.findIndex(p => p.id === o.hl);
      if (hi >= 0) {
        const q = at[hi], fs = 14 * z, W = t => [...t].reduce((n, c) => n + (/[\x20-\x7e]/.test(c) ? 0.62 : 1), 0) * fs + 6 * z, nm = pn[hi].name, sh = nm.replace(/（.*$/, '') || nm;
        const cand = [];
        [nm, sh].forEach((t, k) => { const w = W(t); [[q.x + 15 * z, q.y], [q.x - 15 * z - w, q.y], [q.x - w / 2, q.y - 22 * z], [q.x - w / 2, q.y + 22 * z]].forEach(([l, cy], n) => {
          const x0 = n > 1 ? Math.min(v.w - w, Math.max(4 * z, l)) : l; if (x0 < 0 || x0 + w > v.w || cy - fs * 0.6 < 0 || cy + fs * 0.6 > v.h) return;
          const hit = at.filter((a, i) => i !== hi && a.x + R > x0 && a.x - R < x0 + w && a.y + R > cy - fs * 0.6 && a.y - R < cy + fs * 0.6).length; cand.push([hit + (nm !== sh ? k * 0.9 : 0) + n * 0.1, t, x0, cy]); }); });
        const [, t, x, y0] = cand.sort((a, b) => a[0] - b[0])[0] || [0, sh, 0, q.y - 22 * z], y = y0 + 5 * z, an = 'start';
        g += `<text class="nm" style="font-size:${fs.toFixed(1)}px;stroke-width:${f1(4)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${an}">${esc(t)}</text>`;
      }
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
    if (!BASEM) { N.loadMap(MAPKEY[u.s]).then(() => { if (curUnitId() === u.id && (st.tab === 'map' || st.mo)) { setMap(u); if (BASEM) redrawMap(); } }).catch(() => { const h = mapHost(); if (h) h.innerHTML = '<div class="mapw">地図のファイル（nagare/map_' + MAPKEY[u.s] + '.js）が読み込めませんでした。</div>'; }); return '<div class="mapw load">地図を読み込み中…</div>'; }
    const v = VW[st.view] || VW[M.views[0].id]; if (!v) return '<div class="mapw">地図の範囲が見つかりません。</div>';
    st.view = v.id; const num = nums(v);
    const pl = M.places.filter(p => num[p.id] && p.views.includes(v.id)).map(p => `<button data-pl="${esc(p.id)}" aria-pressed="${st.hl === p.id}"><b>${num[p.id]}</b>${esc(p.name)}${p.year ? `<span style="color:var(--sub);font-size:12px"> ${esc(p.year)}</span>` : ''}</button>`).join('');
    const rl = M.routes.filter(r => r.views.includes(v.id)).map(r => { const s = r.style || 'ai'; const c = r.kind === 'wall' ? 'var(--shu);border-top-width:6px' : (s.includes('shu') ? 'var(--shu)' : 'var(--ai)') + (s.includes('dash') ? ';border-top-style:dashed' : ''); return `<button data-pl="${esc(r.id)}" aria-pressed="${st.hl === r.id}"><span class="sw" style="color:${c}"></span>${esc(r.name)}</button>`; }).join('');
    const vn = (M.view_notes || {})[v.id];
    return `<div class="mapw"><div class="bar" style="margin-top:0">${M.views.map(x => VW[x.id] ? `<button data-view="${esc(x.id)}" aria-pressed="${x.id === v.id}">${esc(x.name)}</button>` : '').join('')}</div>
      ${svg(v.id, { hl: st.hl })}<div style="font-size:13px;color:var(--sub);margin-top:6px">点はおおよその位置です（今の都市や遺跡の位置などから置いたもの）。線の道筋もおおよそです。今の海岸線で描いています。${vn ? esc(String(vn).replace(/点はおおよその位置です。?/, '')) : ''}</div><div class="pl">${pl}</div>${rl ? `<div class="pl">${rl}</div>` : ''}${info(u)}</div>`;
  }

  // ---------------------------------------------------------------- 画面
  function searchHits() {
    const q = (st.q || '').trim(); if (!q) return '';
    const T = N.allTerms(); if (!T) return '<div class="load">語の一覧を読み込み中…</div>';
    const k = q.normalize('NFKC');
    const all = Object.values(T).filter(t => t.w.includes(k) || (t.y && t.y.includes(k)));
    const hits = all.sort((a, b) => (a.w === k ? -1 : 0) - (b.w === k ? -1 : 0) || a.w.length - b.w.length).slice(0, 40);
    return `<div class="hits">${hits.map(t => `<button data-tid="${esc(t.id)}">${esc(t.w)}<small>${esc((SUBJ_OF[(META[t.u] || {}).s] || '') + ' ' + t.u)}${ok(t.lv) ? '' : '・' + (LVS[t.lv] || '')}</small></button>`).join('') || '<span style="color:var(--sub)">見つかりませんでした</span>'}${all.length > 40 ? `<span style="color:var(--sub);font-size:13px">ほか ${all.length - 40}語（もう少し長く入れると絞れます）</span>` : ''}</div>`;
  }
  function bunBar(s) {
    if (!isRika(s)) return '';
    return `<div class="bar bun" role="group" aria-label="理科の大分類"><span class="lbl">分野</span>${CATS.map(([c, ic]) => { const n = s.list.filter(id => META[id] && META[id].y === c).length; return `<button data-bun="${esc(c)}" aria-pressed="${st.bun === c}">${ic} ${esc(c)}<small> ${n}</small></button>`; }).join('')}<button data-bun="" aria-pressed="${!st.bun}">学年順（全部）</button></div>`;
  }
  function unitsList(s) {
    let h = '', g = null;
    listOf(s).forEach(id => { const m = META[id]; if (!m) return; const gg = s.grp(m); if (gg !== g) { g = gg; h += (h ? '</div>' : '') + `<div class="grp">${esc(g)}</div><div class="units">`; }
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
  function updFab() {
    fab.hidden = !(hasMap(N.unit(curUnitId())) && st.tab !== 'map' && !st.mo);
    ffab.hidden = !(st.tab === 'flow' && !st.fo && main.querySelector('#view figure[data-fig]'));
    ffab.classList.toggle('two', !fab.hidden);
  }
  function mapHost() { return st.mo ? ov.querySelector('.ovb') : st.tab === 'map' ? document.getElementById('view') : null; }
  // 画面の幅が変わった（スマホを横にした・窓の大きさを変えた）：地図だけ描き直す
  let rw = window.innerWidth, rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(window.innerWidth - rw) < 8) return; rw = window.innerWidth; const u = N.unit(curUnitId()); if (!u || !M || !BASEM) return;
    if (mapHost()) redrawMap(); if (st.tab === 'qs') redrawQmaps(u); }, 150); });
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

  // ---------------------------------------------------------------- どこからでも開ける図（v1.4.0）
  //  狭い画面では右下の「📊 図」で、読んでいる所に近い図から重ねて開く（広い画面では図は本文の右に出ているのでボタンは出さない）
  const ffab = document.createElement('button'); ffab.id = 'figfab'; ffab.type = 'button'; ffab.setAttribute('data-figopen', ''); ffab.textContent = '📊 図'; ffab.hidden = true;
  const fov = document.createElement('div'); fov.id = 'figov'; fov.setAttribute('role', 'dialog'); fov.setAttribute('aria-label', '図');
  document.body.appendChild(fov); document.body.appendChild(ffab);
  function readingEl() { for (const el of main.querySelectorAll('#view .s')) { if (el.getBoundingClientRect().bottom > 0) return el; } return null; }
  function openFigs(fid) {
    const u = N.unit(curUnitId()); if (!u) return;
    const list = [...main.querySelectorAll('#view .figc figure[data-fig]')]; if (!list.length) return;
    const anc = f => { const c = f.closest('.figc'), p = c && c.previousElementSibling; return p && p.classList.contains('s') ? p : null; };
    let tg = fid ? list.find(f => f.dataset.fig === fid) : null;
    if (!tg) { const r = readingEl(); tg = list[0]; if (r) list.forEach(f => { const a = anc(f); if (a && (a === r || (a.compareDocumentPosition(r) & 4))) tg = f; }); }
    st.fo = true;
    fov.innerHTML = `<div class="ovh"><b>📊 図</b><span>${esc(u.id)} ${esc(u.t)}（${list.length}枚）</span><button data-figclose>閉じる</button></div><div class="ovb">${list.map(el => {
      const f = (u.figs || []).find(x => x.id === el.dataset.fig); if (!f) return '';
      const a = anc(el), sc = (u.sc || []).find(x => x.id === f.sc);
      return `<div class="figsc">${esc(sc ? sc.t : '')}</div>` + figHtml(u, f, a ? `<div class="bar" style="margin-bottom:0"><button data-figgo="${esc(a.id)}">この図の文を読む</button></div>` : '');
    }).join('')}</div>`;
    fov.classList.add('on'); updFab();
    fov.querySelectorAll('figure.fig svg').forEach(g => {
      const fz = [...g.querySelectorAll('text')].map(x => parseFloat(x.getAttribute('font-size')) || 12), vb = (g.getAttribute('viewBox') || '').split(/[ ,]+/).map(Number), W = g.getBoundingClientRect ? g.getBoundingClientRect().width : 0;
      if (!fz.length || !(vb[2] > 0) || !W) return; const w = Math.round(vb[2] * 11 / Math.min(...fz)); if (w <= W + 4) return;
      const box = document.createElement('div'); box.className = 'figbig'; g.replaceWith(box); box.appendChild(g); g.style.width = w + 'px'; g.style.maxWidth = 'none';
      const p = document.createElement('div'); p.className = 'fn'; p.textContent = '↔ 図は横に動かして見られます'; box.after(p);
    });
    const t = fov.querySelector(`figure[data-fig="${tg.dataset.fig}"]`); if (t && t.previousElementSibling && t.previousElementSibling.scrollIntoView) t.previousElementSibling.scrollIntoView({ block: 'start' });
    const c = fov.querySelector('[data-figclose]'); if (c && c.focus) c.focus({ preventScroll: true });
  }
  function closeFigs() { if (!st.fo) return; st.fo = false; fov.classList.remove('on'); fov.innerHTML = ''; updFab(); }

  function draw(scrollTo) {
    const ss = subjects(), s = curSubj(), uid = curUnitId(), m = META[uid], u = N.unit(uid), v = view();
    st.subj = s.id; closeFigs();
    document.body.classList.toggle('figwide', st.tab === 'flow' && !!u && !!(u.figs || []).length);
    document.getElementById('ttl').textContent = m ? m.t : '流れで読む';
    document.getElementById('sub').textContent = m ? `${SUBJ_OF[m.s]} ${uid}　${m.s === 'R' ? m.e + '・' + m.y : m.e + '・' + m.y}　流れの文の中で用語を覚える` : '';
    document.title = (m ? m.t + ' ' : '') + '流れで読む';
    const app = N.appOf(uid), fo = featOn();
    const tr = app === 'rika' ? '理科トレーナー.html' : '社会トレーナー.html';
    const n = m ? L().reduce((a, l) => a + (m.n[l] || 0), 0) : 0;
    main.innerHTML = `
      <div class="bar"><span class="lbl">画面の段</span>${Object.entries(N.VIEWS).map(([k, x]) => `<button data-nview="${k}" aria-pressed="${k === v}">${esc(x.name)}</button>`).join('')}</div>
      <div class="bar"><span class="lbl">科目</span>${ss.map(x => `<button data-subj="${esc(x.id)}" aria-pressed="${x.id === s.id}">${esc(x.name)}</button>`).join('')}</div>
      ${bunBar(s)}
      <details class="pick" id="pick"><summary>単元を選ぶ（今：${esc(uid)} ${esc(m ? m.t : '')}）</summary>
        <div class="search"><input id="q" type="search" placeholder="用語を探す（例：ナウマンゾウ、こふん）" value="${esc(st.q)}" autocomplete="off"></div><div id="hits">${searchHits()}</div>
        ${unitsList(s)}</details>
      ${n ? (fo ? `<a class="go" href="${tr}#topic=${encodeURIComponent(recId(uid))}">▶ この単元を練習する（記録が残る・${esc(N.VIEWS[v].name)}の段）</a>` : `<div class="go off">練習して記録を残すには、ホームの ⚙「新しい機能」で「📖 流れで覚える」をオンにしてください（${tr.replace('.html', '')}に出ます）</div>`) : ''}
      <div class="bar" role="tablist"><span class="lbl">画面</span>
        <button data-tab="flow" aria-pressed="${st.tab === 'flow'}">流れの文</button><button data-tab="prac" aria-pressed="${st.tab === 'prac'}">カード練習</button>${u && u.map && u.map.views.length ? `<button data-tab="map" aria-pressed="${st.tab === 'map'}">地図</button>` : ''}<button data-tab="qs" aria-pressed="${st.tab === 'qs'}">問題</button></div>
      ${u && hasDeep(u) && st.tab === 'flow' ? `<div class="bar"><span class="lbl">深掘り</span><button data-deep="0" aria-pressed="${!st.deep}">流れだけ</button><button data-deep="1" aria-pressed="${st.deep}">なぜ？と問いも</button></div>` : ''}
      ${st.tab === 'flow' ? `<div class="legend"><span class="k" style="--k:var(--pan)">中学</span>${v !== 'chu' ? '<span class="k" style="--k:var(--b)">共テで足す文</span>' : ''}${v === 'nan' ? '<span class="k" style="--k:var(--c)">難関で足す文</span>' : ''}<span>下線の語を押すとカード</span><span>点線はほかの単元の語・赤は別の科目の語</span></div>` : ''}
      <div id="view">${u ? (st.tab === 'prac' ? prac(u) : st.tab === 'map' && u.map ? mapv(u) : st.tab === 'qs' ? qs(u) : flow(u)) : '<div class="load">読み込み中…</div>'}</div>
      <p class="note">${u ? esc(`この単元：${uid} 版${u.ver || ''}（${u.made || ''}）。データの版 ${IDX.ver}。`) : ''}説明・流れの文・なぜ？の箱は通説によるものです。年号・数字・人名は2026年12月に全体を見直し、主なものを公的な資料や百科事典で確かめました（すべての文を出典と照らしたわけではありません。統計と理科の数値は「出典」のボタンのものが確かめた値です）。地図の点はおおよその位置です。外のページは押したときだけ別のタブで開きます。</p>`;
    const qi = document.getElementById('q');
    if (qi) { qi.addEventListener('input', () => { st.q = qi.value; if (st.q.trim() && !N.allTerms()) N.loadTerms().then(() => { const h = document.getElementById('hits'); if (h) h.innerHTML = searchHits(); }).catch(() => {}); const h = document.getElementById('hits'); if (h) h.innerHTML = searchHits(); }); }
    if (st.q) document.getElementById('pick').open = true;
    updFab();
    if (!u) { N.loadUnit(uid).then(() => { if (curUnitId() === uid) { setMap(N.unit(uid)); draw(scrollTo); } }).catch(() => { const vw = document.getElementById('view'); if (vw) vw.innerHTML = `<div class="scene">単元のファイル nagare/${esc(uid)}.js が読み込めませんでした。nagare フォルダを全部入れたか確かめてください。</div>`; }); return; }
    updFab();
    if (scrollTo) { const el = document.getElementById(scrollTo); if (el && el.scrollIntoView) { el.classList.add('hl'); el.scrollIntoView({ block: 'center' }); }
      else { const sc = u.sc.find(x => x.ss.some(y => 's-' + y.id === scrollTo)), e2 = sc && document.getElementById('sc-' + sc.id); if (e2 && e2.scrollIntoView) e2.scrollIntoView({ block: 'start' }); } }   // 上の段の文は出ていないので、その場面の頭へ
  }
  function openUnit(uid, then) {
    if (!META[uid]) return;
    const sj = subjForUnit(uid);
    if (sj) st.subj = sj; else { const m = META[uid]; if (view() === 'chu' && m.s === 'S') { N.setView('ko'); st.subj = 'S'; } }
    if (META[uid].s === 'R') { if (st.bun && META[uid].y !== st.bun) st.bun = META[uid].y; if (st.bun) st.unit[st.subj + '/' + st.bun] = uid; }
    st.unit[st.subj] = uid; st.hl = ''; st.view = '';
    saveLocal(); closeCard(); closeMap(false);
    const go = () => { setMap(N.unit(uid)); draw(then && then.s ? 's-' + then.s : ''); if (then && then.t) openCard(then.t, ''); if (!(then && then.s)) window.scrollTo(0, 0); };
    if (N.unit(uid)) go(); else { draw(); N.loadUnit(uid).then(() => { if (curUnitId() === uid) go(); }).catch(() => draw()); }
  }

  // ---------------------------------------------------------------- 押したとき
  document.addEventListener('click', e => {
    const tl = e.target.closest && e.target.closest('text[data-tid]'); if (tl) { openCard(tl.getAttribute('data-tid'), tl.closest('#card') ? 'card' : ''); return; }
    const g = e.target.closest('g[data-pl]'); if (g) { st.hl = st.hl === g.dataset.pl ? '' : g.dataset.pl; redrawMap(); return; }
    const b = e.target.closest('button'); if (!b) return;
    const u = N.unit(curUnitId());
    if (b.hasAttribute('data-figopen')) openFigs();
    else if (b.hasAttribute('data-figclose')) closeFigs();
    else if (b.dataset.figgo) { const id = b.dataset.figgo; closeFigs(); const el = document.getElementById(id); if (el) { main.querySelectorAll('.s.hl').forEach(x => x.classList.remove('hl')); el.classList.add('hl'); if (el.scrollIntoView) el.scrollIntoView({ block: 'center' }); } }
    else if (b.hasAttribute('data-mapopen')) openMap();
    else if (b.hasAttribute('data-mapclose')) closeMap();
    else if (b.dataset.nview) { closeMap(false); const uid = curUnitId(); N.setView(b.dataset.nview); const sj = subjForUnit(uid); st.subj = sj || ''; if (sj) st.unit[sj] = uid; saveLocal(); closeCard(); draw(); }
    else if (b.dataset.bun !== undefined) { closeMap(false); st.bun = b.dataset.bun; st.hl = ''; st.view = ''; saveLocal(); closeCard(); const uid = curUnitId(); if (N.unit(uid)) setMap(N.unit(uid)); draw(); const pk2 = document.getElementById('pick'); if (pk2) pk2.open = true; }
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
  addEventListener('keydown', e => {
    const tl = e.target && e.target.closest && e.target.closest('text[data-tid]');
    if (tl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCard(tl.getAttribute('data-tid'), tl.closest('#card') ? 'card' : ''); return; }
    if (e.key !== 'Escape') return; if (card.classList.contains('on')) closeCard(); else if (st.fo) closeFigs(); else closeMap();
  });

  // ---------------------------------------------------------------- はじめ（#u=単元&t=語&s=文）
  const hp = {}; String(location.hash || '').replace(/^#/, '').split('&').forEach(kv => { const [k, v] = kv.split('='); if (k && v) { try { hp[k] = decodeURIComponent(v); } catch (e) { hp[k] = v; } } });
  if (hp.u && META[hp.u]) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* なくても動く */ } openUnit(hp.u, { t: hp.t, s: hp.s }); }
  else openUnit(curUnitId());
  window.__nagareReader = { draw, openUnit, openCard, openMap, closeMap, openFigs, closeFigs, figAnchor, state: () => st };
})();
