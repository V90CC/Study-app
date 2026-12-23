/* math_app.js  v2.7.0  (2026-12-23)
 * 数学トレーナー（抜け漏れチェック）の画面と記録。
 *  ・問題は math_engine.js（MathEngine）、単元一覧は math_units.js（MATH_UNITS）。
 *  ・保存キーはすべて「tsubasa-math:v1:」で始まる（Study Hub の同期 sync.js v1.4.0 が送る・バックアップに入る）
 *      sec      … 節ごとの記録 { 節ID: { s:'ok'|'review', n:解いた数, c:正解数, last:最後に解いた時刻(ms), r:'2/3', due:'YYYY-MM-DD'|'' , iv:間隔の段 } }
 *      history  … 日ごとの学習 { 'YYYY-MM-DD': { t:秒, a:答えた数, c:正解数 } }（ホームの「きょうの勉強」が読む。1日の区切りは朝3時）
 *      practice … もっと練習のレベル { v:1, units:{ 節ID: { level, last:{1:[],2:[],3:[]}, attempts, correct, at } } }
 *      settings … { order:'taikei'|'shido'|'field', tab:{...}（この端末だけ） }
 *      legacy   … 試作（taikei_math_v1）の記録の写し。もとの記録も消さずに残す
 *      meta     … 引き継ぎの記録 / backup … 読み込みの前の控え
 *      testrange … テストモードで選んだ試験範囲 { v:1, ids:[節ID…], at }（v2.1 で追加。この端末だけ：同期・書き出しには入れない）
 *  ・v2.1：図（問題の数から作る）・💡ヒント（答える前に見られる。使っても判定は同じ）・📖解説（考え方と途中式。まちがえたら自動で開く）
 *          ・📝テストモード（試験範囲の節をまとめて選んで混ぜて出題。まちがえたら数字を変えた同じ型を2回まで。判定は1回目の答えだけ）
 *  ・v2.2：体系数学3巻（数式・関数編・論理・確率編）を追加。学習指導要領の順のタブは 数Ⅰ・A／数Ⅱ・B に分けた。
 *          ・要復習になった3巻の節は、結果の画面に「前にもどって確かめる」節（math_units.js の prereq）を出す。
 *          ・✍️ 証明を書く（math_proof.js）：答案を書いて AI 採点の文をコピー → 返事を貼ると点数を読む。自分で採点もできる。
 *            点は sec[節ID].pf = { 問題ID: [点, 満点, 時刻, 'ai'|'self', 最高点] } に入れる（同期される）。OK／要復習の判定には使わない。
 *            書きかけの答案は proofdraft（この端末だけ：同期・書き出しには入れない）。
 *  ・v2.3：体系数学4巻（47節）を追加。指導要領の順のタブに 数C・数Ⅲ（体積の節だけ）を足した。
 *          ・4巻の節にも「前にもどって確かめる」節（prereq）がある。✍️ に数学的帰納法の3題。
 *  ・v2.4：体系数学5巻（61節）を追加。指導要領の順では数Cに複素数平面・2次曲線、数Ⅲに関数〜積分の応用。
 *          指導要領にない5巻の節（極限・微分の発展、微分方程式）は数Ⅲのタブに入れる。5巻の節にも prereq がある。
 *  ・v2.5：ホームの「⏱ きょうの10分」から #t10=review（復習の節を2つまで）／#t10=next（つぎの節）で開くとすぐ始まる。
 *          終わったら「⏱ きょうの10分にもどる」（index.html#t10）。記録の形式は変えない。
 *  ・v2.6：学習の順番に「分野別」（数と式・関数・図形・データと確率）を足した。体系数学の順・指導要領の順はそのまま。
 *          分野は math_units.js の field（math/tools/add_field.py が章ごとに決めたもの。実行時には推測しない）。
 *          分野のタブの中は1〜5巻をまたいで学年順（中1 → 数Ⅲ）。タブに OK の数／対象の節の数を出す（抜け漏れの確かめ用）。
 *          「つづきから」は、分野別のときはいま開いている分野のまだの節から。記録の形式は変えない。
 *  ・v2.7：本物のブラウザで全部の節と画面を開いて確かめた直し（常用漢字、テストモードの点が多いときのはみ出し、スマホの表）。記録の形式は変えない。
 *  ・どの保存も「保存の直前に読み直して、変えるところだけ変える」ので、ほかのタブや同期で入った記録を消さない。
 */
(function () {
  'use strict';
  const ME = window.MathEngine, MU = window.MATH_UNITS, PF = window.MathProof || null;
  const APP_VERSION = '2.7.0';
  const MA = 'tsubasa-math:v1:';
  const LEGACY_KEY = 'taikei_math_v1';
  const DAY_START_HOUR = 3;
  const BOOKS_NOW = ['1A', '1G', '2A', '2G', '3F', '3L', '4', '5'];
  const INTERVALS = [1, 4, 14];     // 復習の間隔（日）：間違えた次の日 → 4日後 → 14日後 → 合格したら終わり
  const CHECK_N = 3, MORE_N = 5;
  const RETRY_MAX = 2;              // テストモード：間違えたとき、数字を変えた同じ型を出す回数
  const $app = document.getElementById('app');

  // ---------------------------------------------------------------- 保存
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem(MA + k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(MA + k, JSON.stringify(v)); return true; } catch (e) { toast('保存できませんでした（ブラウザの保存場所がいっぱいかもしれません）'); return false; } },
    raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  const pad = n => String(n).padStart(2, '0');
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => keyOf(new Date(Date.now() - DAY_START_HOUR * 3600e3));
  function addDays(k, n) { const [y, m, d] = k.split('-').map(Number); const x = new Date(y, m - 1, d); x.setDate(x.getDate() + n); return keyOf(x); }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function readSec() { return obj(LS.get('sec')) || {}; }
  function updateSec(id, fn) { const all = readSec(); const cur = obj(all[id]) || {}; all[id] = fn(Object.assign({}, cur)); LS.set('sec', all); return all[id]; }
  function addHistory(sec, a, c) {
    const h = obj(LS.get('history')) || {}; const k = todayKey(); const e = obj(h[k]) || { t: 0, a: 0, c: 0 };
    e.t = Math.min(86400, (Number(e.t) || 0) + Math.round(sec)); e.a = (Number(e.a) || 0) + a; e.c = (Number(e.c) || 0) + c;
    h[k] = e; LS.set('history', h);
  }
  function readSettings() { const s = obj(LS.get('settings')) || {}; return { order: s.order === 'shido' || s.order === 'field' ? s.order : 'taikei', tab: obj(s.tab) || {} }; }
  function updateSettings(fn) { const cur = obj(LS.get('settings')) || {}; LS.set('settings', fn(Object.assign({}, cur))); }
  function readPractice() { const p = obj(LS.get('practice')) || {}; return { v: 1, units: obj(p.units) || {} }; }
  function readTestRange() { const r = obj(LS.get('testrange')) || {}; const ids = Array.isArray(r.ids) ? r.ids.filter(id => typeof id === 'string' && BYID[id] && !ME.isOut(id)) : []; return { v: 1, ids: [...new Set(ids)], at: Number(r.at) || 0 }; }
  function writeTestRange(ids) { const set = new Set(ids); const list = UNITS.filter(u => set.has(u.id) && !ME.isOut(u.id)).map(u => u.id); LS.set('testrange', { v: 1, ids: list, at: Date.now() }); return list; }
  function updatePractice(id, fn) { const p = readPractice(); p.units[id] = fn(Object.assign({ level: 1, last: { 1: [], 2: [], 3: [] }, attempts: 0, correct: 0 }, obj(p.units[id]) || {})); LS.set('practice', p); }

  // ---------------------------------------------------------------- 試作（第1章）の記録の引き継ぎ
  // もとの記録（taikei_math_v1）は消さない。写しを legacy に置き、1回だけ新しい形に入れる。
  function migrate() {
    const meta = obj(LS.get('meta')) || {};
    if (meta.migrated) return meta;
    const raw = LS.raw(LEGACY_KEY);
    const out = { migrated: true, at: Date.now(), from: raw ? LEGACY_KEY : 'なし', app: APP_VERSION, moved: [] };
    if (raw) {
      let old = null; try { old = JSON.parse(raw); } catch (e) { old = null; }
      if (LS.raw(MA + 'legacy') === null) { try { localStorage.setItem(MA + 'legacy', raw); } catch (e) { /* 写しが置けなくても、もとは残っている */ } }
      if (old && obj(old.units)) {
        const map = { u1: 'T1A-1-1', u2: 'T1A-1-2', u3: 'T1A-1-3', u4: 'T1A-1-4' };
        const sec = readSec(), prac = readPractice(), t = todayKey();
        for (const [u, id] of Object.entries(map)) {
          const o = obj(old.units[u]); if (!o) continue;
          const attempts = Number(o.attempts) || 0, correct = Number(o.correct) || 0;
          const last = obj(o.last) || {};
          let stars = 0; for (let lv = 1; lv <= 3; lv++) { const a = Array.isArray(last[lv]) ? last[lv] : []; const sum = a.reduce((x, y) => x + (y ? 1 : 0), 0); if (a.length >= 4 && sum >= 4) stars = lv; else break; }
          if (!obj(prac.units[id])) prac.units[id] = { level: Math.min(3, Math.max(1, Number(o.level) || 1)), last: { 1: (last[1] || []).slice(-5), 2: (last[2] || []).slice(-5), 3: (last[3] || []).slice(-5) }, attempts, correct, at: Date.now() };
          if (!obj(sec[id]) && attempts > 0) {
            sec[id] = stars >= 2 ? { s: 'ok', n: attempts, c: correct, last: Date.now(), r: `★${stars}`, due: '', iv: 0, from: 'v1' }
              : { s: 'review', n: attempts, c: correct, last: Date.now(), r: `★${stars}`, due: t, iv: 0, from: 'v1' };
            out.moved.push(`${id}：${sec[id].s === 'ok' ? 'OK' : '要復習'}（★${stars}）`);
          }
        }
        LS.set('sec', sec); LS.set('practice', prac);
        // 試作の「解いた記録」を日ごとの答えた数として入れる（時間の記録は試作に無いので 0 秒）
        if (Array.isArray(old.history) && old.history.length) {
          const h = obj(LS.get('history')) || {};
          for (const r of old.history) {
            const m = String(r && r.date || '').match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/); if (!m) continue;
            const k = `${m[1]}-${pad(m[2])}-${pad(m[3])}`; const e = obj(h[k]) || { t: 0, a: 0, c: 0 };
            e.a = (Number(e.a) || 0) + (Number(r.total) || 0); e.c = (Number(e.c) || 0) + (Number(r.ok) || 0); h[k] = e;
          }
          LS.set('history', h);
        }
      }
    }
    LS.set('meta', out);
    return out;
  }

  // ---------------------------------------------------------------- 単元
  const UNITS = MU.units.filter(u => BOOKS_NOW.includes(u.book));
  const BYID = Object.fromEntries(UNITS.map(u => [u.id, u]));
  const BOOK_SHORT = { '1A': '1巻 代数', '1G': '1巻 幾何', '2A': '2巻 代数', '2G': '2巻 幾何', '3F': '3巻 数式・関数', '3L': '3巻 論理・確率', '4': '4巻', '5': '5巻' };
  const GRADE_TABS = [['中1', ['中1']], ['中2', ['中2']], ['中3', ['中3']], ['数Ⅰ・A', ['数Ⅰ', '数A']], ['数Ⅱ・B', ['数Ⅱ', '数B', '範囲外']], ['数C', ['数C']], ['数Ⅲ', ['数Ⅲ']]];   // 範囲外：指導要領にない節（3巻の「いろいろな方程式」）
  const FIELD_TABS = Array.isArray(MU.fields) && MU.fields.length ? MU.fields : ['数と式', '関数', '図形', 'データと確率'];   // v2.6 分野（節の field）
  const tabGrade = u => u.grade === '範囲外' && u.book === '5' ? '数Ⅲ' : u.grade;   // 5巻の範囲外（極限・微分の発展、微分方程式）は数Ⅲのタブ
  const chNo = u => String(u.chapter).replace(/[^0-9]/g, '');
  const label = u => `${chNo(u)}-${u.no} ${u.title}`;
  function ordered(order) { return UNITS.slice().sort((a, b) => order === 'shido' || order === 'field' ? (a.shido_order - b.shido_order) || (a.taikei_order - b.taikei_order) : a.taikei_order - b.taikei_order); }
  function statusOf(id, sec) { if (ME.isOut(id)) return 'out'; const r = obj((sec || readSec())[id]); return r && (r.s === 'ok' || r.s === 'review') ? r.s : 'todo'; }
  const isDue = (r, t) => r && r.due && r.due <= t;
  function dueList(sec, order) { const t = todayKey(); return ordered(order).filter(u => !ME.isOut(u.id) && isDue(obj(sec[u.id]), t)).sort((a, b) => (sec[a.id].due < sec[b.id].due ? -1 : sec[a.id].due > sec[b.id].due ? 1 : 0)); }
  function nextTodo(sec, order, after) {
    const list = ordered(order).filter(u => !ME.isOut(u.id));
    const start = after ? list.findIndex(u => u.id === after) + 1 : 0;
    return list.slice(start).find(u => statusOf(u.id, sec) === 'todo') || list.find(u => statusOf(u.id, sec) === 'todo') || null;
  }

  // ---------------------------------------------------------------- 小物
  function toast(msg) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2200); }
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const YAY = ['正解！', 'ナイス！', 'かいしんの いちげき！', 'その調子！', 'いいね！ 経験値アップ', 'スライムをたおした！'];
  const OOPS = ['惜しい！', 'ドンマイ！ ここで覚えればOK', '次で取り返そう'];
  const CHIP = { ok: ['OK', 'ok'], review: ['復習', 'rv'], todo: ['まだ', 'td'], out: ['対象外', 'out'] };
  const chip = s => `<span class="chip ${CHIP[s][1]}">${CHIP[s][0]}</span>`;

  // ---------------------------------------------------------------- ホーム
  let S = null;     // いまの出題
  function viewHome() {
    S = null; document.body.dataset.view = 'home';
    const st = readSettings(), sec = readSec(), order = st.order;
    const counts = { ok: 0, review: 0, todo: 0, out: 0 };
    UNITS.forEach(u => counts[statusOf(u.id, sec)]++);
    const target = UNITS.length - counts.out;
    const tabs = order === 'shido' ? GRADE_TABS.map(g => g[0]) : order === 'field' ? FIELD_TABS : BOOKS_NOW;
    let tab = st.tab[order]; if (!tabs.includes(tab)) tab = tabs[0];
    const inTab = u => order === 'shido' ? GRADE_TABS.find(g => g[0] === tab)[1].includes(tabGrade(u)) : order === 'field' ? u.field === tab : u.book === tab;
    const list = ordered(order).filter(inTab);
    const due = dueList(sec, order), nxt = (order === 'field' && list.find(u => statusOf(u.id, sec) === 'todo')) || nextTodo(sec, order);
    const fcount = f => { const us = UNITS.filter(u => u.field === f && !ME.isOut(u.id)); return [us.filter(u => statusOf(u.id, sec) === 'ok').length, us.length]; };
    let rows = '', lastHead = '';
    for (const u of list) {
      const head = order === 'shido' ? `${BOOK_SHORT[u.book]}　第${chNo(u)}章 ${u.chapter_title}` : order === 'field' ? `${tabGrade(u) === '範囲外' ? '発展' : tabGrade(u)}｜${BOOK_SHORT[u.book]}　第${chNo(u)}章 ${u.chapter_title}` : `第${chNo(u)}章 ${u.chapter_title}`;
      if (head !== lastHead) { rows += `<div class="chhead">${esc(head)}</div>`; lastHead = head; }
      const s = statusOf(u.id, sec), r = obj(sec[u.id]);
      const sub = s === 'out' ? esc(ME.OUT[u.id]) : r ? `${esc(r.r || '')}${r.last ? '・' + new Date(r.last).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' }) : ''}${isDue(r, todayKey()) ? '・<b class="due">きょう復習</b>' : r.due ? `・次は ${r.due.slice(5).replace('-', '/')}` : ''}` : '';
      rows += `<button class="srow ${s}" data-sec="${u.id}">${chip(s)}<span class="grow"><span class="stitle">${esc(label(u))}</span>${sub ? `<span class="sub">${sub}</span>` : ''}</span><span class="go">${s === 'out' ? '' : '›'}</span></button>`;
      if (PF && PF.has(u.id)) rows += `<button class="prow" data-proof="${u.id}">✍️ 証明を書く（AI採点）<span class="sub">　${esc(proofSummary(u.id, r))}</span></button>`;
    }
    const pct = target ? Math.round(counts.ok / target * 100) : 0;
    $app.innerHTML = `
    <div class="topbar"><a class="home-link" href="index.html" title="学習アプリのホーム（一覧）に戻る">🏠 ホーム</a>
      <div class="grow"><h1>📐 数学トレーナー</h1><div class="sub">1〜5巻の抜け漏れチェック　1節3問・すぐ終わる</div></div>
      <button class="btn ghost" id="toData" title="記録の書き出し・読み込み">💾</button></div>
    <div class="card">
      <div class="row counts"><span>${chip('ok')} ${counts.ok}</span><span>${chip('review')} ${counts.review}</span><span>${chip('todo')} ${counts.todo}</span><span class="sub">対象外 ${counts.out}</span><span class="grow"></span><b class="mono">${pct}%</b></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="actions">
        ${due.length ? `<button class="btn pri wide" id="goReview">🔁 きょうの復習（${due.length}節）</button>` : ''}
        ${nxt ? `<button class="btn ${due.length ? 'blue' : 'pri'} wide" id="goNext">▶ 続きから：${esc(label(nxt))}</button>` : `<div class="sub">まだの節はありません。すごい！</div>`}
        <button class="btn ghost wide" id="goTest">📝 テストモード（試験範囲をまとめて）${readTestRange().ids.length ? `<span class="sub">　前回の範囲 ${readTestRange().ids.length}節</span>` : ''}</button>
      </div>
    </div>
    <div class="row seg" role="group" aria-label="学習の順番">
      <button class="sel ${order === 'taikei' ? 'on' : ''}" data-order="taikei"><span>体系数学の順</span></button>
      <button class="sel ${order === 'shido' ? 'on' : ''}" data-order="shido"><span>学習指導要領の順</span><span>（学年順）</span></button>
      <button class="sel ${order === 'field' ? 'on' : ''}" data-order="field"><span>分野別</span></button>
    </div>
    <div class="row tabs">${tabs.map(t => `<button class="tab ${t === tab ? 'on' : ''}" data-tab="${esc(t)}">${esc(order === 'shido' || order === 'field' ? t : BOOK_SHORT[t])}${order === 'field' ? `<small class="fct"> OK ${fcount(t).join('/')}</small>` : ''}</button>`).join('')}</div>
    ${order === 'field' ? `<p class="sub">1〜5巻をまたいで、同じ分野の節を学年の順（中1 → 数Ⅲ）に並べています。抜けている節を見つけるのに使えます。</p>` : ''}
    <div class="list">${rows || '<div class="sub">この中に節はありません</div>'}</div>
    <p class="sub foot">証明の節（命題と証明・等式の証明・不等式の証明・数学的帰納法）は ✍️ で証明を書いて AI 採点もできます。作図・証明だけの節は「対象外」にしています。図形の問題には図がつきます。<br>問題はすべてこのアプリが毎回作る自作の問題です。　v${APP_VERSION}</p>`;
    $app.querySelectorAll('[data-order]').forEach(b => b.onclick = () => { updateSettings(s => Object.assign(s, { order: b.dataset.order })); viewHome(); });
    $app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { updateSettings(s => { const tb = obj(s.tab) || {}; tb[order] = b.dataset.tab; s.tab = tb; return s; }); viewHome(); });
    $app.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const id = b.dataset.sec; if (ME.isOut(id)) { toast('この節は対象外：' + ME.OUT[id]); return; } startCheck([id], 'check'); });
    $app.querySelectorAll('[data-proof]').forEach(b => b.onclick = () => viewProofList(b.dataset.proof));
    const g1 = document.getElementById('goReview'); if (g1) g1.onclick = () => startCheck(due.slice(0, 5).map(u => u.id), 'review');
    const g2 = document.getElementById('goNext'); if (g2) g2.onclick = () => startCheck([nxt.id], 'check');
    document.getElementById('toData').onclick = viewData;
    document.getElementById('goTest').onclick = () => viewTestSetup();
  }

  // ---------------------------------------------------------------- 出題
  function makeProblems(id, n, mode) {
    if (mode === 'more' && /^T1A-1-[1-4]$/.test(id)) {   // 第1章は v1 のレベル（1〜3）で練習
      const u = 'u' + id.slice(-1), lv = (readPractice().units[id] || {}).level || 1;
      return Array.from({ length: n }, () => ME.genProblem(u, lv));
    }
    if (mode === 'more') return Array.from({ length: n }, () => ME.genSection(id)).filter(Boolean);
    return ME.checkSet(id, n);
  }
  function startCheck(ids, mode) {
    S = { mode, ids, si: 0, results: [], per: {}, hints: 0 };
    beginSection();
  }
  function beginSection() {
    const id = S.ids[S.si];
    S.id = id; S.problems = makeProblems(id, S.mode === 'more' ? MORE_N : CHECK_N, S.mode); S.idx = 0; S.log = []; S.hinted = [];
    if (!S.problems.length) { toast('問題を作れませんでした'); viewHome(); return; }
    showQ();
  }
  function showQ() {
    document.body.dataset.view = 'q';
    const p = S.problems[S.idx];
    if (S.mode === 'test') S.id = p.sec;
    const u = BYID[S.id];
    S.answered = false; S.shownAt = Date.now();
    S.input = p.kind === 'multi' ? p.fields.map(() => '') : ''; S.field = 0;
    const total = S.problems.length;
    const dots = S.problems.map((_, i) => `<i class="${i < S.idx ? (S.log[i] ? 'o' : 'x') : i === S.idx ? 'now' : ''}"></i>`).join('');
    const modeName = S.mode === 'test' ? '📝 テスト' : S.mode === 'review' ? `🔁 復習 ${S.si + 1}/${S.ids.length}` : S.mode === 'more' ? '✏️ もっと練習' : '🔍 確認テスト';
    const hasHint = !!(hintHTML(p));
    let body = '';
    if (p.kind === 'choice') body = `<div class="choices">${p.choices.map((c, i) => `<button class="choice" data-i="${i}">${c}</button>`).join('')}</div>`;
    else body = `${answerBoxes(p)}${keypad()}`;
    $app.innerHTML = `
      <div class="topbar"><button class="btn ghost" id="quit">✕</button>
        <div class="grow"><div class="sub">${modeName}　${esc(label(u))}</div><div class="dots">${dots}</div></div><span class="mono sub">${S.idx + 1}/${total}</span></div>
      <div class="card qcard">
        ${p._try ? `<div class="retrytag">🔁 数字を変えた問題（${p._try}回目）。判定には入りません</div>` : ''}
        <div class="stem">${p.stem}</div>
        ${p.exprHTML ? `<div class="expr">${p.exprHTML}</div>` : ''}
        ${p.fig ? `<div class="fig">${p.fig}</div>` : ''}
        ${hasHint ? `<div class="hintrow"><button class="btn ghost" id="hintBtn">💡 ヒント</button></div><div id="hint" class="hintbox hidden"></div>` : ''}
        ${body}
        <div id="fb"></div>
      </div>`;
    document.getElementById('quit').onclick = () => { if (S.idx === 0 && !S.answered || confirm(S.mode === 'test' ? '途中でやめますか？（ここまでの答えは学習時間に入っています。テストの判定はつきません）' : '途中でやめますか？（ここまでの答えは学習時間に入っています。この節の判定はつきません）')) viewHome(); };
    if (hasHint) document.getElementById('hintBtn').onclick = showHint;
    if (p.kind === 'choice') $app.querySelectorAll('.choice').forEach(b => b.onclick = () => answer(Number(b.dataset.i)));
    else bindKeypad(p);
  }
  // 💡ヒント：線分図・面積図・表（hint）。ないときは考え方（explain.idea）。使っても判定は変わらない
  function hintHTML(p) {
    const h = p && p.hint;
    if (h && (h.text || h.html)) return `${h.text ? `<div class="htext">${h.text}</div>` : ''}${h.html ? `<div class="hfig">${h.html}</div>` : ''}`;
    const idea = p && p.explain && p.explain.idea;
    return idea ? `<div class="htext">🧭 ${idea}</div>` : '';
  }
  function showHint() {
    const box = document.getElementById('hint'); if (!box) return;
    const p = S.problems[S.idx];
    if (!S.hinted[S.idx]) { S.hinted[S.idx] = true; S.hints = (S.hints || 0) + 1; }
    box.innerHTML = hintHTML(p); box.classList.remove('hidden');
    const b = document.getElementById('hintBtn'); if (b) b.disabled = true;
  }
  // 📖解説：考え方（idea）・途中式（steps）・覚えておくこと（rules）
  function explainHTML(p) {
    const E = (p && p.explain) || {};
    const idea = E.idea ? `<div class="idea"><b>🧭 考え方</b><br>${E.idea}</div>` : '';
    const steps = (E.steps || []).filter(Boolean).map(t => `<div class="st">${t}</div>`).join('');
    const rules = (E.rules || []).filter(Boolean).map(r => `<div class="rule">💡 ${r}</div>`).join('');
    if (!idea && !steps && !rules) return '';
    return `${idea}${steps ? `<div class="sth">途中式</div>${steps}` : ''}${rules}`;
  }
  function answerBoxes(p) {
    if (p.kind === 'multi') return `<div class="multi">${p.fields.map((f, i) => `<div class="mrow"><span class="mlabel">${f.label}</span><span class="eq">=</span><button class="ansbox small ${i === 0 ? 'act' : ''}" data-f="${i}"><span class="ph">ここに入力</span></button>${f.post ? `<span class="post">${f.post}</span>` : ''}</div>`).join('')}</div>`;
    return `<div class="ansline">${p.pre ? `<span class="pre">${p.pre}</span>` : ''}<div class="ansbox" id="ansbox"><span class="ph">キーで入力（分数は 3/4）</span></div>${p.post ? `<span class="post">${p.post}</span>` : ''}</div>`;
  }
  function keypad() {
    const K = ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', '/', '0', '.', 'C', '確定'];
    return `<div class="keypad">${K.map(k => `<button class="key ${k === '確定' ? 'go' : '⌫−/C'.includes(k) ? 'act' : ''}" data-k="${k}">${k}</button>`).join('')}</div>`;
  }
  function curText() { return S.problems[S.idx].kind === 'multi' ? S.input[S.field] : S.input; }
  function setText(t) { if (S.problems[S.idx].kind === 'multi') S.input[S.field] = t; else S.input = t; paintInput(); }
  function paintInput() {
    const p = S.problems[S.idx];
    const show = t => t ? esc(t.replace(/-/g, '−')) : '<span class="ph">ここに入力</span>';
    if (p.kind === 'multi') $app.querySelectorAll('[data-f]').forEach(b => { const i = Number(b.dataset.f); b.innerHTML = show(S.input[i]); b.classList.toggle('act', i === S.field); });
    else { const b = document.getElementById('ansbox'); if (b) b.innerHTML = S.input ? show(S.input) : '<span class="ph">キーで入力（分数は 3/4）</span>'; }
  }
  function press(k) {
    if (S.answered) { if (k === '確定' || k === 'Enter') next(); return; }
    let t = curText();
    if (/^[0-9]$/.test(k)) t = (t + k).slice(0, 12);
    else if (k === '.') { if (!/[./]/.test(t.split('/').pop()) && !t.endsWith('.')) t += (t === '' || t === '-' || t.endsWith('/')) ? '0.' : '.'; }
    else if (k === '/') { if (t && !t.includes('/') && !t.includes('.') && /\d$/.test(t)) t += '/'; }
    else if (k === '−') t = t.startsWith('-') ? t.slice(1) : '-' + t;
    else if (k === '⌫') t = t.slice(0, -1);
    else if (k === 'C') t = '';
    else if (k === '確定') return submitInput();
    setText(t);
  }
  function bindKeypad(p) {
    $app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => press(b.dataset.k));
    if (p.kind === 'multi') $app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { if (S.answered) return; S.field = Number(b.dataset.f); paintInput(); });
  }
  function submitInput() {
    const p = S.problems[S.idx];
    if (p.kind === 'multi') {
      const vals = S.input.map(t => ME.parseAnswer(t));
      const empty = vals.findIndex(v => !v);
      if (empty >= 0) { if (S.field !== empty) { S.field = empty; paintInput(); } toast(S.input[empty] ? '数で入力してね（分数は 3/4 のように）' : 'もう1つの答えも入れてね'); return; }
      return answer(vals);
    }
    const v = ME.parseAnswer(S.input);
    if (!v) { toast(S.input ? '数で入力してね（分数は 3/4 のように）' : '答えを入れてね'); return; }
    answer(v);
  }
  function answer(input) {
    if (S.answered) return;
    const p = S.problems[S.idx];
    const ok = ME.judgeAnswer(p, input);
    S.answered = true; S.log.push(ok);
    addHistory(Math.min(180, (Date.now() - S.shownAt) / 1000), 1, ok ? 1 : 0);
    if (S.mode === 'more' && /^T1A-1-[1-4]$/.test(S.id) && p.level) {
      updatePractice(S.id, r => { r.attempts++; if (ok) r.correct++; const a = (r.last[p.level] = (r.last[p.level] || []).concat(ok ? 1 : 0).slice(-5)); if (a.length >= 4 && a.reduce((x, y) => x + y, 0) >= 4 && r.level < 3) r.level++; r.at = Date.now(); return r; });
    }
    if (p.kind === 'choice') $app.querySelectorAll('.choice').forEach(b => { const i = Number(b.dataset.i); b.disabled = true; if (i === p.correct) b.classList.add('ok'); else if (i === input) b.classList.add('ng'); });
    if (S.mode === 'test' && !p._try) { const t = S.tally[p.sec] || (S.tally[p.sec] = { ok: 0, total: 0 }); t.total++; if (ok) t.ok++; }
    if (S.mode === 'test' && p._try) { S.retry.total++; if (ok) S.retry.ok++; }
    const ex = explainHTML(p);
    const canRetry = S.mode === 'test' && !ok && (p._try || 0) < RETRY_MAX && typeof p.gi === 'number';
    const last = S.idx + 1 >= S.problems.length && !canRetry;
    document.getElementById('fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'ng'}">
      <div class="fbh">${ok ? '⭕ ' + pick(YAY) : '❌ ' + pick(OOPS)}</div>
      ${ok ? '' : `<div class="st">答え：<b>${p.answerHTML}</b></div>`}
      ${ex ? (ok ? `<button class="btn ghost" id="exBtn">📖 解説を見る</button><div id="expl" class="expl hidden">${ex}</div>` : `<div id="expl" class="expl">${ex}</div>`) : ''}
      ${canRetry ? `<button class="btn blue wide" id="retryBtn">🔁 数字を変えてもう一度（あと ${RETRY_MAX - (p._try || 0)} 回）</button>` : ''}
      <button class="btn ${canRetry ? 'ghost' : 'pri'} wide" id="nextBtn">${S.idx + 1 >= S.problems.length ? '結果を見る' : '次へ'} ▶</button></div>`;
    document.getElementById('nextBtn').onclick = next;
    const eb = document.getElementById('exBtn'); if (eb) eb.onclick = () => { const e = document.getElementById('expl'); e.classList.toggle('hidden'); eb.textContent = e.classList.contains('hidden') ? '📖 解説を見る' : '📖 解説を閉じる'; };
    const rb = document.getElementById('retryBtn'); if (rb) rb.onclick = retry;
    const kp = $app.querySelector('.keypad'); if (kp) kp.classList.add('done');
    document.getElementById('nextBtn').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function next() {
    if (!S || !S.answered) return;
    S.idx++;
    if (S.idx < S.problems.length) { showQ(); return; }
    if (S.mode === 'test') finishTest(); else finishSection();
  }
  // テストモード：まちがえた問題と同じ型（同じ生成器）で、数字を変えた問題をすぐあとに入れる
  function retry() {
    if (!S || !S.answered || S.mode !== 'test') return false;
    const p = S.problems[S.idx];
    if (S.log[S.idx] || (p._try || 0) >= RETRY_MAX || typeof p.gi !== 'number') return false;
    let q = null;
    const sig = x => [x.stem, x.exprHTML || '', x.fig || '', (x.choices || []).join('|')].join('#');   // 数が図や式の中だけにある問題もある
    for (let k = 0; k < 12 && !q; k++) { const c = ME.genSection(p.sec, p.gi); if (c && sig(c) !== sig(p)) q = c; }
    if (!q) { toast('違う数字の問題を作れませんでした'); return false; }
    q._try = (p._try || 0) + 1;
    S.problems.splice(S.idx + 1, 0, q);
    next();
    return true;
  }

  // ---------------------------------------------------------------- 判定（OK／要復習）と間隔復習
  function judge(id, okN, total, mode) {
    const t = todayKey();
    return updateSec(id, r => {
      r.n = (Number(r.n) || 0) + total; r.c = (Number(r.c) || 0) + okN; r.last = Date.now(); r.r = `${okN}/${total}`;
      const wasReview = r.s === 'review' || r.iv > 0 || !!r.due;
      if (mode === 'more') { if (!r.s) r.s = okN === total ? 'ok' : 'review'; if (r.s === 'review' && !r.due) r.due = addDays(t, 1); return r; }
      if (okN === total) {                     // 全問正解 → OK。間違えたことのある節は、間をあけてもう一度だけ確かめる
        r.s = 'ok';
        if (wasReview) { r.iv = Math.min((Number(r.iv) || 0) + 1, INTERVALS.length); r.due = r.iv < INTERVALS.length ? addDays(t, INTERVALS[r.iv]) : ''; }
        else { r.iv = 0; r.due = ''; }
      } else {                                 // 間違いあり → 要復習。明日（1日後）にもう一度
        r.s = 'review'; r.iv = 0; r.due = addDays(t, INTERVALS[0]);
      }
      return r;
    });
  }
  function finishSection() {
    const okN = S.log.filter(Boolean).length, total = S.log.length;
    const rec = judge(S.id, okN, total, S.mode);
    S.results.push({ id: S.id, okN, total, s: rec.s, due: rec.due });
    S.si++;
    if (S.si < S.ids.length) { beginSection(); return; }
    viewResult();
  }
  function viewResult() {
    document.body.dataset.view = 'result';
    const st = readSettings(), sec = readSec();
    const all = S.results.reduce((a, r) => a + r.okN, 0), tot = S.results.reduce((a, r) => a + r.total, 0);
    const perfect = all === tot;
    const msg = perfect ? pick(['パーフェクト！ レベルアップ！', '全問正解！ たのもしい！', 'クリア！ この調子']) : all * 2 >= tot ? 'あと少し！ 間違えたところは、明日もう一度だけ出ます' : '大丈夫。苦手が見つかったのが収穫！ 明日もう一度やろう';
    const rows = S.results.map(r => `<div class="res"><span>${chip(r.s)} ${esc(label(BYID[r.id]))}</span><b class="mono">${r.okN}/${r.total}</b></div>`).join('');
    const lastId = S.results[S.results.length - 1].id;
    const nxt = nextTodo(sec, st.order, lastId);
    const mode = S.mode;
    $app.innerHTML = `
      <div class="card center">
        <div class="big">${perfect ? '🎉' : '💪'} ${all} / ${tot}</div>
        <div class="msg">${msg}</div>
      </div>
      <div class="card">${rows}
        ${S.hints ? `<div class="sub" style="margin-top:6px">💡 ヒントを見た問題 ${S.hints}問（判定はそのまま）</div>` : ''}
        ${S.results.some(r => r.due) ? `<div class="sub" style="margin-top:6px">次の確認：${[...new Set(S.results.filter(r => r.due).map(r => r.due).sort())].map(d => d.slice(5).replace('-', '/')).join('・')}</div>` : ''}</div>
      ${prereqCard(S.results.filter(r => r.okN < r.total).map(r => r.id), sec)}
      ${PF && PF.has(lastId) && mode !== 'review' ? `<div class="card"><button class="btn blue wide" id="rProof">✍️ この節の証明を書いて AI 採点（${PF.ITEMS[lastId].length}題）</button></div>` : ''}
      <div class="actions">
        ${S.t10 ? `<a class="btn pri wide" id="rT10" href="index.html#t10" style="display:block;text-align:center;text-decoration:none">⏱ きょうの10分に戻る</a>` : ''}
        ${mode !== 'review' && nxt ? `<button class="btn ${S.t10 ? 'blue' : 'pri'} wide" id="rNext">▶ 次の節：${esc(label(nxt))}</button>` : ''}
        ${mode !== 'review' ? `<button class="btn blue wide" id="rMore">✏️ この節をもっと練習（${MORE_N}問）</button>` : ''}
        <button class="btn ghost wide" id="rHome">一覧に戻る</button>
      </div>`;
    const a = document.getElementById('rNext'); if (a) a.onclick = () => startCheck([nxt.id], 'check');
    const b = document.getElementById('rMore'); if (b) b.onclick = () => startCheck([lastId], 'more');
    const c = document.getElementById('rProof'); if (c) c.onclick = () => viewProofList(lastId);
    bindPrereq();
    document.getElementById('rHome').onclick = viewHome;
  }

  // ---------------------------------------------------------------- 🧭 前にもどって確かめる（prereq）
  // まちがえた節の「前に分かっていたい節」を出す。prereq があるのは3〜5巻の節。
  function prereqList(ids) {
    const wrong = new Set(ids), out = [];
    for (const id of ids) for (const p of ((BYID[id] && BYID[id].prereq) || [])) {
      if (!BYID[p] || ME.isOut(p) || wrong.has(p) || out.some(x => x.id === p)) continue;
      out.push({ id: p, from: id });
    }
    return out.slice(0, 6);
  }
  function prereqCard(ids, sec) {
    const list = prereqList(ids);
    if (!list.length) return '';
    const rows = list.map(x => { const u = BYID[x.id], s = statusOf(x.id, sec); return `<button class="srow ${s}" data-pre="${x.id}">${chip(s)}<span class="grow"><span class="stitle">${esc(label(u))}</span><span class="sub">${esc(BOOK_SHORT[u.book])}　「${esc(BYID[x.from].title)}」の土台</span></span><span class="go">›</span></button>`; }).join('');
    return `<div class="card"><h2>🧭 前に戻って確かめる</h2><div class="sub">間違えた節の土台になる節です。あやふやなら、先にこっちを3問だけ。</div>${rows}
      ${list.length > 1 ? `<button class="btn ghost wide" id="preAll" data-ids="${list.map(x => x.id).join(',')}" style="margin-top:6px">まとめて確かめる（${list.length}節）</button>` : ''}</div>`;
  }
  function bindPrereq() {
    $app.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => startCheck([b.dataset.pre], 'check'));
    const a = document.getElementById('preAll'); if (a) a.onclick = () => startCheck(a.dataset.ids.split(','), 'check');
  }

  // ---------------------------------------------------------------- ✍️ 証明を書く（AI 採点）
  // 点数は sec[節ID].pf に記録するだけ。OK／要復習は確認テスト（数で答える問題）だけで決める。
  function readDraft() { const d = obj(LS.get('proofdraft')) || {}; return { v: 1, items: obj(d.items) || {} }; }
  function saveDraft(itemId, text) { const d = readDraft(); d.items[itemId] = { t: String(text).slice(0, 4000), at: Date.now() }; LS.set('proofdraft', d); }
  function proofRec(r, itemId) { const pf = r && obj(r.pf); const a = pf && Array.isArray(pf[itemId]) ? pf[itemId] : null; return a ? { score: Number(a[0]) || 0, max: Number(a[1]) || 0, at: Number(a[2]) || 0, via: a[3] === 'ai' ? 'ai' : 'self', best: Math.max(Number(a[4]) || 0, Number(a[0]) || 0) } : null; }
  function proofSummary(id, r) {
    const items = PF.ITEMS[id] || [];
    const done = items.map(it => proofRec(r, it.id)).filter(Boolean);
    if (!done.length) return `${items.length}題`;
    const best = done.reduce((a, x) => a + x.best, 0), max = done.reduce((a, x) => a + x.max, 0);
    return `${items.length}題中 ${done.length}題に記録・最高 ${best}/${max}点`;
  }
  function viewProofList(id) {
    S = null; document.body.dataset.view = 'proof';
    const u = BYID[id], r = obj(readSec()[id]);
    const rows = (PF.ITEMS[id] || []).map(it => {
      const pr = proofRec(r, it.id);
      return `<button class="srow ${pr ? (pr.best >= pr.max ? 'ok' : 'review') : 'todo'}" data-pitem="${it.id}"><span class="grow"><span class="stitle">✍️ ${esc(it.title)}</span><span class="sub">${pr ? `前回 ${pr.score}/${pr.max}点（${pr.via === 'ai' ? 'AI採点' : '自分で採点'}・${new Date(pr.at).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })}）・最高 ${pr.best}点` : 'まだ'}</span></span><span class="go">›</span></button>`;
    }).join('');
    $app.innerHTML = `
      <div class="topbar"><button class="btn ghost" id="back">← 戻る</button><div class="grow"><h1>✍️ 証明を書く</h1><div class="sub">${esc(BOOK_SHORT[u.book])}　${esc(label(u))}</div></div></div>
      <div class="card"><div class="sub">ここに打っても、ノートに書いて写してもOK。書いたら「AI採点の文をコピー」して Claude に貼って送ると、採点基準どおりに採点してくれます。返事を貼り戻すと点数を記録します。AI を使わずに、模範解答を見て自分で採点することもできます。<br>この点数は記録だけで、OK／要復習の判定は確認テストで決まります。</div></div>
      <div class="list">${rows}</div>`;
    document.getElementById('back').onclick = viewHome;
    $app.querySelectorAll('[data-pitem]').forEach(b => b.onclick = () => viewProof(id, b.dataset.pitem));
  }
  const INS = ['²', '³', '√', '≧', '≦', '≠', '−', '×', '÷', '（', '）', '/'];
  function viewProof(id, itemId) {
    const it = PF.BYITEM[itemId]; if (!it) { viewProofList(id); return; }
    S = null; document.body.dataset.view = 'proof';
    const openedAt = Date.now(), max = PF.maxScore(it), pts = PF.parsePoints(it.points);
    const draft = (readDraft().items[itemId] || {}).t || '';
    $app.innerHTML = `
      <div class="topbar"><button class="btn ghost" id="back">← 戻る</button><div class="grow"><div class="sub">✍️ 証明（${max}点満点）</div><h1>${esc(it.title)}</h1></div></div>
      <div class="card qcard"><div class="stem">${esc(it.q)}</div></div>
      <div class="card"><h2>1. 証明を書く</h2>
        <textarea id="pAns" class="ptext" rows="9" placeholder="例）この命題の対偶「…」を証明する。&#10;n = 2k + 1（k は整数）とおくと…">${esc(draft)}</textarea>
        <div class="row ins">${INS.map(c => `<button class="key small" data-ins="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <div class="sub">書いたものはこの端末に自動で残ります（ほかのアプリに切り換えても消えません）。</div></div>
      <div class="card"><h2>2. AI で採点</h2>
        <button class="btn pri wide" id="pCopy">📋 AI採点の文をコピー</button>
        <div class="sub" style="margin:6px 0">Claude のアプリに貼りつけて送ってね。問題・採点基準・あなたの答案が入っています。</div>
        <details id="pDet"><summary class="sub">コピーできないときは、ここの文を長押ししてコピー</summary><textarea id="pPrompt" class="ptext" rows="6" readonly></textarea></details>
        <textarea id="pReply" class="ptext" rows="5" placeholder="AI の返事をここに貼りつける（「合計：○点／${max}点」の行があれば読み取れます）"></textarea>
        <button class="btn blue wide" id="pRead">点数を読み取って記録</button></div>
      <div class="card"><h2>AI を使わないとき</h2>
        <button class="btn ghost wide" id="pSelf">📖 模範解答を見て自分で採点</button>
        <div id="pSelfBox" class="hidden">
          <div class="expl"><div class="sth">模範解答</div>${it.model.map(t => `<div class="st">${esc(t)}</div>`).join('')}</div>
          <div class="sth" style="margin-top:8px">採点基準（できたものにチェック）</div>
          ${pts.map((p, i) => `<label class="pchk"><input type="checkbox" data-pt="${i}"> <span class="grow">${esc(p.text)}</span><b class="mono">${p.pt}点</b></label>`).join('')}
          <button class="btn blue wide" id="pSelfRec">この点で記録（<span id="pSelfSum">0</span>/${max}点）</button>
        </div></div>
      <div id="pRes"></div>`;
    const ans = document.getElementById('pAns');
    ans.oninput = () => saveDraft(itemId, ans.value);
    $app.querySelectorAll('[data-ins]').forEach(b => b.onclick = () => {
      const c = b.dataset.ins, a = ans.selectionStart != null ? ans.selectionStart : ans.value.length, z = ans.selectionEnd != null ? ans.selectionEnd : a;
      ans.value = ans.value.slice(0, a) + c + ans.value.slice(z); ans.focus(); try { ans.setSelectionRange(a + c.length, a + c.length); } catch (e) { /* */ } saveDraft(itemId, ans.value);
    });
    document.getElementById('back').onclick = () => viewProofList(id);
    document.getElementById('pCopy').onclick = async () => {
      if (!ans.value.trim()) { toast('先に証明を書いてね'); ans.focus(); return; }
      saveDraft(itemId, ans.value);
      const text = PF.buildPrompt(it, ans.value), box = document.getElementById('pPrompt');
      box.value = text;
      let ok = false;
      try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { ok = false; }
      if (!ok) { document.getElementById('pDet').open = true; box.focus(); box.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } }
      toast(ok ? 'コピーしました。Claude に貼りつけて送ってね' : 'コピーできませんでした。下の文を長押ししてコピーしてね');
    };
    document.getElementById('pRead').onclick = () => {
      const res = PF.parseScore(document.getElementById('pReply').value, it);
      if (!res) { toast('「合計：○点／' + max + '点」の行が見つかりませんでした'); return; }
      recordProof(id, it, res.score, res.max, 'ai', openedAt);
    };
    document.getElementById('pSelf').onclick = () => { document.getElementById('pSelfBox').classList.remove('hidden'); document.getElementById('pSelf').classList.add('hidden'); };
    const sum = () => pts.reduce((a, p, i) => a + ($app.querySelector(`[data-pt="${i}"]`).checked ? p.pt : 0), 0);
    $app.querySelectorAll('[data-pt]').forEach(c => c.onchange = () => { document.getElementById('pSelfSum').textContent = sum(); });
    document.getElementById('pSelfRec').onclick = () => recordProof(id, it, sum(), max, 'self', openedAt);
  }
  function recordProof(id, it, score, max, via, openedAt) {
    const before = proofRec(obj(readSec()[id]), it.id);
    updateSec(id, r => {
      const pf = Object.assign({}, obj(r.pf) || {}); const prev = proofRec(r, it.id);
      pf[it.id] = [score, max, Date.now(), via, Math.max(prev ? prev.best : 0, score)];
      r.pf = pf; r.last = Date.now(); return r;
    });
    addHistory(Math.min(1800, (Date.now() - openedAt) / 1000), 0, 0);
    const list = PF.ITEMS[id] || [], i = list.findIndex(x => x.id === it.id), nx = list[i + 1];
    const msg = score >= max ? pick(['満点！ 証明マスター！', 'パーフェクト！ かいしんの いちげき！']) : score * 2 >= max ? 'いい線いってる！ 直すところを見て、もう一度書くともっと上がるよ' : '大丈夫。模範解答の流れをまねして、もう一度書いてみよう';
    const best = Math.max(before ? before.best : 0, score);
    document.getElementById('pRes').innerHTML = `<div class="card center"><div class="big">${score >= max ? '🎉' : '✍️'} ${score} / ${max}点</div><div class="msg">${msg}</div>
      <div class="sub">${via === 'ai' ? 'AI採点' : '自分で採点'}で記録しました（この問題の最高 ${best}点）</div>
      <div class="actions">${nx ? `<button class="btn pri wide" id="pNext">▶ 次の証明：${esc(nx.title)}</button>` : ''}<button class="btn ghost wide" id="pList">証明の一覧へ</button></div></div>`;
    const a = document.getElementById('pNext'); if (a) a.onclick = () => viewProof(id, nx.id);
    document.getElementById('pList').onclick = () => viewProofList(id);
    document.getElementById('pRes').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // ---------------------------------------------------------------- 📝 テストモード（試験範囲をまとめて）
  // 範囲は本・章ごとに選ぶ（章のチェックでその章の節を全部）。選んだ範囲はこの端末に残す（testrange）。
  // 1回目の答えだけで節を判定する（judge の 'check' と同じ：全問正解で OK、まちがいがあれば要復習・あしたの復習に出る）。
  const perSection = n => n <= 5 ? 3 : n <= 10 ? 2 : 1;
  let setupBook = null;
  function viewTestSetup() {
    S = null; document.body.dataset.view = 'test';
    const sel = new Set(readTestRange().ids), sec = readSec();
    if (!setupBook) { const first = UNITS.find(u => sel.has(u.id)); setupBook = first ? first.book : BOOKS_NOW[0]; }
    const list = ordered('taikei').filter(u => u.book === setupBook);
    const chapters = [];
    for (const u of list) { const c = chapters.find(x => x.ch === chNo(u)); if (c) c.units.push(u); else chapters.push({ ch: chNo(u), title: u.chapter_title, units: [u] }); }
    let rows = '';
    for (const c of chapters) {
      const ins = c.units.filter(u => !ME.isOut(u.id)), on = ins.filter(u => sel.has(u.id)).length;
      rows += `<label class="tch"><input type="checkbox" data-tch="${esc(setupBook)}|${esc(c.ch)}" ${ins.length && on === ins.length ? 'checked' : ''} ${ins.length ? '' : 'disabled'}> 第${esc(c.ch)}章 ${esc(c.title)}<span class="sub">　${on}/${ins.length}</span></label>`;
      for (const u of c.units) {
        const out = ME.isOut(u.id), s = statusOf(u.id, sec);
        rows += `<label class="trow ${out ? 'out' : ''}"><input type="checkbox" data-tid="${u.id}" ${sel.has(u.id) ? 'checked' : ''} ${out ? 'disabled' : ''}>${chip(s)}<span class="grow">${esc(label(u))}</span></label>`;
      }
    }
    const n = sel.size, q = n * perSection(n);
    const perBook = b => UNITS.filter(u => u.book === b && sel.has(u.id)).length;
    $app.innerHTML = `
      <div class="topbar"><button class="btn ghost" id="back">← 戻る</button><div class="grow"><h1>📝 テストモード</h1><div class="sub">試験範囲の節を選ぶと、混ぜて出題します。間違えたら数字を変えて、もう2回まで。</div></div></div>
      <div class="card">
        <div class="row"><b class="grow">選んだ範囲：${n}節${n ? `（${q}問）` : ''}</b><button class="btn ghost" id="clr" ${n ? '' : 'disabled'}>全部外す</button></div>
        <button class="btn pri wide" id="goT" ${n ? '' : 'disabled'}>📝 テスト開始${n ? `（${q}問）` : ''}</button>
        <div class="sub" style="margin-top:6px">判定は1回目の答えだけ。間違えた節は「要復習」になり、ふだんの「きょうの復習」にも出ます。ヒント・解説は使ってOK。</div>
      </div>
      <div class="row tabs">${BOOKS_NOW.map(b => `<button class="tab ${b === setupBook ? 'on' : ''}" data-tbook="${b}">${esc(BOOK_SHORT[b])}${perBook(b) ? ` (${perBook(b)})` : ''}</button>`).join('')}</div>
      <div class="tlist">${rows}</div>`;
    document.getElementById('back').onclick = viewHome;
    document.getElementById('clr').onclick = () => { writeTestRange([]); viewTestSetup(); };
    document.getElementById('goT').onclick = () => startTest(readTestRange().ids);
    $app.querySelectorAll('[data-tbook]').forEach(b => b.onclick = () => { setupBook = b.dataset.tbook; viewTestSetup(); });
    $app.querySelectorAll('[data-tid]').forEach(c => c.onchange = () => { toggleRange([c.dataset.tid], c.checked); viewTestSetup(); });
    $app.querySelectorAll('[data-tch]').forEach(c => c.onchange = () => { const [b, ch] = c.dataset.tch.split('|'); toggleRange(UNITS.filter(u => u.book === b && chNo(u) === ch).map(u => u.id), c.checked); viewTestSetup(); });
  }
  function toggleRange(ids, on) {
    const sel = new Set(readTestRange().ids);
    for (const id of ids) { if (ME.isOut(id) || !BYID[id]) continue; if (on) sel.add(id); else sel.delete(id); }
    return writeTestRange([...sel]);
  }
  function startTest(ids) {
    ids = (ids || []).filter(id => BYID[id] && !ME.isOut(id) && ME.hasSection(id));
    if (!ids.length) { toast('範囲の節を選んでね'); return false; }
    const n = perSection(ids.length);
    const problems = [];
    for (const id of ids) for (const p of ME.checkSet(id, n)) problems.push(p);
    if (!problems.length) { toast('問題を作れませんでした'); return false; }
    S = { mode: 'test', ids, si: 0, results: [], per: {}, hints: 0, problems: shuffle(problems), idx: 0, log: [], hinted: [], tally: {}, retry: { ok: 0, total: 0 } };
    S.id = S.problems[0].sec;
    showQ();
    return true;
  }
  function finishTest() {
    S.results = [];
    for (const id of S.ids) {
      const t = S.tally[id]; if (!t || !t.total) continue;
      const rec = judge(id, t.ok, t.total, 'check');
      S.results.push({ id, okN: t.ok, total: t.total, s: rec.s, due: rec.due });
    }
    viewTestResult();
  }
  function viewTestResult() {
    document.body.dataset.view = 'result';
    const all = S.results.reduce((a, r) => a + r.okN, 0), tot = S.results.reduce((a, r) => a + r.total, 0);
    const pct = tot ? Math.round(all / tot * 100) : 0;
    const wrong = S.results.filter(r => r.okN < r.total);
    const sorted = S.results.slice().sort((a, b) => (a.okN / a.total) - (b.okN / b.total));
    const msg = !wrong.length ? pick(['パーフェクト！ 試験はばっちり！', '全問正解！ レベルアップ！']) : pct >= 80 ? 'あと少し！ 要復習の節をもう一度やれば仕上がる' : '大丈夫。テスト前に苦手が見つかったのが収穫！';
    const rows = sorted.map(r => `<div class="res"><span>${chip(r.s)} ${esc(label(BYID[r.id]))}</span><b class="mono">${r.okN}/${r.total}</b></div>`).join('');
    $app.innerHTML = `
      <div class="card center">
        <div class="sub">📝 テストの結果（1回目の答え）</div>
        <div class="big">${!wrong.length ? '🎉' : '💪'} ${all} / ${tot}　<span class="mono">${pct}%</span></div>
        <div class="msg">${msg}</div>
        ${S.retry.total ? `<div class="sub">🔁 数字を変えた再挑戦：${S.retry.total}問中 ${S.retry.ok}問正解</div>` : ''}
        ${S.hints ? `<div class="sub">💡 ヒントを見た問題 ${S.hints}問（判定はそのまま）</div>` : ''}
      </div>
      ${wrong.length ? `<div class="card"><h2>要復習になった節（${wrong.length}）</h2><div class="sub">明日の「きょうの復習」にも出ます。</div>${wrong.map(r => `<div class="res"><span>${chip('review')} ${esc(label(BYID[r.id]))}</span><b class="mono">${r.okN}/${r.total}</b></div>`).join('')}</div>` : ''}
      ${prereqCard(wrong.map(r => r.id), readSec())}
      <div class="card"><h2>節ごとの結果</h2>${rows}</div>
      <div class="actions">
        ${wrong.length ? `<button class="btn pri wide" id="tWrong">🔁 間違えた節だけもう一度（${wrong.length}節）</button>` : ''}
        <button class="btn blue wide" id="tAgain">📝 同じ範囲でもう一度</button>
        <button class="btn ghost wide" id="tRange">範囲を変える</button>
        <button class="btn ghost wide" id="tHome">一覧に戻る</button>
      </div>`;
    const ids = S.ids.slice(), wids = wrong.map(r => r.id);
    const a = document.getElementById('tWrong'); if (a) a.onclick = () => startTest(wids);
    document.getElementById('tAgain').onclick = () => startTest(ids);
    document.getElementById('tRange').onclick = () => viewTestSetup();
    bindPrereq();
    document.getElementById('tHome').onclick = viewHome;
  }

  // ---------------------------------------------------------------- 記録の書き出し・読み込み
  const KEYS = ['sec', 'history', 'practice', 'settings'];   // testrange（試験範囲）はこの端末だけのものなので入れない
  function viewData() {
    document.body.dataset.view = 'data';
    const meta = obj(LS.get('meta')) || {}, bk = obj(LS.get('backup'));
    const h = obj(LS.get('history')) || {}; const days = Object.keys(h).length;
    const answered = Object.values(h).reduce((a, e) => a + (Number(e && e.a) || 0), 0);
    $app.innerHTML = `
      <div class="topbar"><button class="btn ghost" id="back">← 戻る</button><div class="grow"><h1>💾 記録</h1></div></div>
      <div class="card"><h2>この端末の記録</h2>
        <div class="sub">勉強した日 ${days}日・答えた数 ${answered}問。記録はこのブラウザに保存されます。同期をオンにしている端末どうしでは、ホームを開いたときに合わさります。</div></div>
      <div class="card"><h2>書き出し（控えをファイルに）</h2>
        <button class="btn pri wide" id="exp">⬇ 記録を書き出す</button></div>
      <div class="card"><h2>読み込み</h2>
        <div class="sub">書き出したファイルから記録を戻します。いまの記録は先に控えを取り、節ごとに新しい方・日ごとに多い方を残します（消えません）。</div>
        <input type="file" id="imp" accept=".json,application/json" style="margin-top:8px">
        ${bk ? `<div class="sub" style="margin-top:6px">読み込み前の控え：${new Date(bk.at).toLocaleString('ja-JP')}　<button class="btn ghost" id="undo">控えに戻す</button></div>` : ''}</div>
      <div class="card"><h2>試作（第1章）の記録の引き継ぎ</h2>
        <div class="sub">${meta.from === LEGACY_KEY ? `引き継ぎ済み（${new Date(meta.at).toLocaleString('ja-JP')}）。${(meta.moved || []).map(esc).join('、') || '節の判定はなし'}。<br>もとの記録（${LEGACY_KEY}）も消さずに残しています。` : '試作の記録はありませんでした。'}</div></div>`;
    document.getElementById('back').onclick = viewHome;
    document.getElementById('exp').onclick = exportData;
    document.getElementById('imp').onchange = e => { const f = e.target.files && e.target.files[0]; if (f) importFile(f); };
    const u = document.getElementById('undo'); if (u) u.onclick = restoreBackup;
  }
  function snapshot() { const d = {}; for (const k of KEYS) d[k] = LS.get(k); return d; }
  function exportData() {
    const body = { app: 'study-hub-math', schema: 1, version: APP_VERSION, exportedAt: new Date().toISOString(), data: snapshot() };
    const blob = new Blob([JSON.stringify(body, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `数学トレーナー_記録_${todayKey()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('書き出しました');
  }
  function mergeData(cur, inc) {
    const out = Object.assign({}, cur);
    const sec = Object.assign({}, obj(cur.sec) || {});
    for (const [id, r] of Object.entries(obj(inc.sec) || {})) { if (!obj(r)) continue; const c = obj(sec[id]); if (!c || (Number(r.last) || 0) > (Number(c.last) || 0)) sec[id] = r; }
    out.sec = sec;
    const h = Object.assign({}, obj(cur.history) || {});
    for (const [k, e] of Object.entries(obj(inc.history) || {})) { if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !obj(e)) continue; const c = obj(h[k]) || {}; h[k] = { t: Math.max(Number(c.t) || 0, Number(e.t) || 0), a: Math.max(Number(c.a) || 0, Number(e.a) || 0), c: Math.max(Number(c.c) || 0, Number(e.c) || 0) }; }
    out.history = h;
    const pu = Object.assign({}, obj(cur.practice) && obj(cur.practice.units) || {});
    for (const [id, r] of Object.entries(obj(inc.practice) && obj(inc.practice.units) || {})) { if (!obj(r)) continue; const c = obj(pu[id]); if (!c || (Number(r.attempts) || 0) > (Number(c.attempts) || 0)) pu[id] = r; }
    out.practice = { v: 1, units: pu };
    out.settings = obj(cur.settings) || obj(inc.settings) || null;
    return out;
  }
  function importFile(f) {
    const rd = new FileReader();
    rd.onload = () => {
      let j = null; try { j = JSON.parse(rd.result); } catch (e) { j = null; }
      if (!j || j.app !== 'study-hub-math' || !obj(j.data)) { toast('数学トレーナーの記録ファイルではないようです'); return; }
      const n = Object.keys(obj(j.data.sec) || {}).length;
      if (!confirm(`節の記録 ${n}件を読み込みます。いまの記録は控えを取ってから合わせます（消えません）。よいですか？`)) return;
      const cur = snapshot();
      LS.set('backup', { at: Date.now(), data: cur });
      const m = mergeData(cur, j.data);
      for (const k of KEYS) if (m[k] !== null && m[k] !== undefined) LS.set(k, m[k]);
      toast('読み込みました'); viewHome();
    };
    rd.readAsText(f);
  }
  function restoreBackup() {
    const bk = obj(LS.get('backup')); if (!bk || !obj(bk.data)) return;
    if (!confirm('読み込む前の記録に戻しますか？')) return;
    for (const k of KEYS) { if (bk.data[k] === null || bk.data[k] === undefined) { try { localStorage.removeItem(MA + k); } catch (e) { /* */ } } else LS.set(k, bk.data[k]); }
    toast('戻しました'); viewHome();
  }

  // ---------------------------------------------------------------- キーボード（パソコン）
  document.addEventListener('keydown', e => {
    if (!S || document.body.dataset.view !== 'q' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const p = S.problems[S.idx]; const k = e.key;
    if (p.kind === 'choice') { if (!S.answered && /^[1-4]$/.test(k)) { e.preventDefault(); answer(Number(k) - 1); } else if (S.answered && k === 'Enter') { e.preventDefault(); next(); } return; }
    const map = { Backspace: '⌫', Delete: 'C', Escape: 'C', Enter: '確定', '-': '−', 'ー': '−', '/': '/', '.': '.' };
    if (p.kind === 'multi' && (k === 'Tab' || (k === 'Enter' && !S.answered && S.field < p.fields.length - 1 && S.input[S.field]))) { e.preventDefault(); S.field = (S.field + 1) % p.fields.length; paintInput(); return; }
    if (/^[0-9]$/.test(k)) { e.preventDefault(); press(k); } else if (map[k]) { e.preventDefault(); press(map[k]); }
  });
  // ほかのタブ・ホームの同期で記録が変わったら、一覧を新しくする
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith(MA) && document.body.dataset.view === 'home') viewHome(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.body.dataset.view === 'home') viewHome(); });

  // ---------------------------------------------------------------- v2.5 ⏱ きょうの10分から（#t10=review／#t10=next）
  function t10Start() {
    const m = /^#t10=(review|next)$/.exec(location.hash || '');
    if (!m) return false;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* なくても動く */ }
    const st = readSettings(), sec = readSec();
    if (m[1] === 'review') { const due = dueList(sec, st.order); if (due.length) { startCheck(due.slice(0, 2).map(u => u.id), 'review'); if (S) S.t10 = true; return true; } }
    const nxt = nextTodo(sec, st.order);
    if (nxt) { startCheck([nxt.id], 'check'); if (S) S.t10 = true; return true; }
    return false;
  }

  // ---------------------------------------------------------------- はじめ
  window.MathApp = { version: APP_VERSION, migrate, judge, mergeData, todayKey, addDays, readSec, statusOf, dueList, nextTodo, ordered, viewHome,
    readTestRange, writeTestRange,
    _t: { t10Start, startCheck, answer, next, press, submitInput, viewResult, viewData, showHint, retry, viewTestSetup, toggleRange, startTest, hintHTML, explainHTML, prereqList, viewProofList, viewProof, recordProof, proofRec, readDraft, get S() { return S; } } };   // _t は検算テスト用
  if (!ME || !MU) { $app.innerHTML = '<div class="card">math_engine.js と math_units.js が同じフォルダに必要です。</div>'; return; }
  try { migrate(); } catch (e) { console.error(e); }
  try { if (window.TsubasaCommon) window.TsubasaCommon.markOpened('数学トレーナー'); } catch (e) { /* 記録できなくても動く */ }
  viewHome();
  try { t10Start(); } catch (e) { console.error(e); }   // v2.5 きょうの10分
})();
