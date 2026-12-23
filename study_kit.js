// =========================================================================
// study_kit.js v1.5.0（2026-12-23 スマホの幅で横にはみ出さない・文字を漢字に）／v1.4.1（2026-12-22 有効数字の答えは 2.0 のように0も出す）／v1.4.0（2026-12-22 大分類）／v1.3.0（2026-12-20）— 理科・社会・国語トレーナーの共通部品（画面・記録・復習・テスト・同期のつなぎ）
// -------------------------------------------------------------------------
//  各アプリ（理科トレーナー.html など）は「教材パック」（単元のならびと、問題を作る関数）を渡すだけ。
//    StudyKit.start({ app:'rika', title, icon, groups:[{ id, name, icon, feature, note, topics:[{ id, name, note, gen(ctx) }] }] })
//  ・保存キー（この端末の中だけ。sync.js があれば同期）
//      tsubasa-<app>:v1:sec      単元ごと { 単元ID: { s:'ok'|'review', n, c, last, r:'4/5', due:'YYYY-MM-DD'|'', iv } }
//      tsubasa-<app>:v1:items    問題のもと（語・できごとなど）ごと { key: { n, c, last, due, iv } }（ない教材もある）
//      tsubasa-<app>:v1:history  日ごと { 'YYYY-MM-DD': { t:秒, a:答えた数, c:正解 } }（1日の区切りは朝3時）
//      tsubasa-<app>:v1:settings { len:1回の問題数, tab:開いていたグループ（端末ごと） }
//  ・見せるグループは、ホームの ⚙「新しい機能」でオンにしたもの（tsubasa-common:v1:features の on）だけ。
//  ・復習の間隔は ⚙ の「復習の間隔」（ふつう 1→4→14日）。単元は数学トレーナーと同じ考え方：
//      まちがいが多い（4問以上なら2問以上、3問以下なら1問でも） → 要復習・あした ／ 合格 → OK。
//      要復習だった単元の合格は、間をあけてもう一度（4日後 → 14日後）。
//    問題のもと（items）は穴埋めの「日をあけた復習」と同じ：× → あした、○ → 次の段（予定日前の○は変えない）。
//  ・まちがえたら、数・語を変えた問題をもう1問（点には数えない）。
//  ・v1.1：単元に len（1回の問題数の上限。書いて採点する単元は1問）と noTest（テストの範囲に出さない）を足せるようにした。
//  ・v1.2：ホームの「⏱ きょうの10分」から #t10=review（期限の来た単元を1つ）／#t10=pick（復習・まだの単元を1つ）で開くとすぐ始まる。
//          終わったら「⏱ きょうの10分にもどる」。記録の形式は変えない。
//  ・v1.3：グループに when()（見せる条件）・head()／bindHead(el, 描き直し)（タブの上に出す部品）、単元に prepare()（教材を読みこむ Promise。
//          isReady() が true なら待たない）を足せるようにした。#topic=<単元ID> で開くと、その単元の練習がすぐ始まる。記録の形式は変えない。
//  ・v1.4：グループに cat（大分類の名前。例 '物理'）・catIcon・ord（大分類の中のならび。小さいほど先）を足せるようにした。
//          cat のあるグループがあると、ホームは「大分類 → その中のグループ（タブ）→ 単元」の2段で選ぶ。cat のないグループは自分の名前の大分類になる。
//          settings に cat（選んでいた大分類）・ctab（大分類ごとに最後に開いたグループ）を足す（端末ごとの見た目だけ。記録の形式は変えない）。
//          前の版の tab（例 理科の 'r1'）が今のグループにないときは、最初の大分類の最初のグループを開く。
//  ・v1.5：問題の画面の部品の幅（問題の数の点・コンボ・単位・図・表・長い選択肢）をスマホでもはみ出さないようにした（kitCss。どのトレーナーでも効く）。
//          画面の文字を常用漢字にした（答える・次へ・結果・間違い など）。記録の形式は変えない。
//  ・問題の形 kind：num（数を入れる）／choice（えらぶ）／order（ならべる）／text（ことばを入れる）／self（自分で○×）／ai（Claude で採点）
// =========================================================================
(function () {
  'use strict';
  if (window.StudyKit) return;
  const KIT_VERSION = '1.5.0';
  const CP = 'tsubasa-common:v1:';
  const PRESETS = { std: [1, 4, 14], short: [1, 3, 7], long: [2, 7, 21], deep: [1, 3, 7, 14, 30] };
  const pad = n => String(n).padStart(2, '0');
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => keyOf(new Date(Date.now() - 3 * 3600e3));
  function addDays(k, n) { const [y, m, d] = k.split('-').map(Number); const x = new Date(y, m - 1, d); x.setDate(x.getDate() + n); return keyOf(x); }
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function features() { try { const f = JSON.parse(localStorage.getItem(CP + 'features') || 'null'); return obj(f) || {}; } catch (e) { return {}; } }
  const featOn = id => { const f = features(); return !!(obj(f.on) && f.on[id] === true); };
  const intervals = () => PRESETS[features().iv] || PRESETS.std;

  // ---------------------------------------------------------------- 答え合わせ（画面なしでも使う。テストからも呼ぶ）
  /** 全角→半角・カンマ・空白を直して数にする。読めなければ NaN */
  function parseNum(s) {
    let t = String(s == null ? '' : s).normalize('NFKC').replace(/[,\s]/g, '').replace(/[−ー―‐]/g, '-').replace(/^\+/, '');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
    return Number(t);
  }
  /** 数の答え：exact（正確な値）と dp（小数第何位まで答えるか）。四捨五入して同じになれば○ */
  function judgeNum(input, f) {
    const x = parseNum(input);
    if (!isFinite(x)) return { ok: false, empty: String(input || '').trim() === '' };
    const dp = typeof f.dp === 'number' ? f.dp : 0;
    const exact = typeof f.exact === 'number' ? f.exact : f.ans;
    const tol = f.tol != null ? f.tol : 0.5 * Math.pow(10, -dp) + 1e-9;
    return { ok: Math.abs(x - exact) <= tol + 1e-9 * Math.max(1, Math.abs(exact)) };
  }
  const kata2hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  /** ことばの答え：全角半角・空白・句読点・カタカナ/ひらがな（kana:true のとき）をそろえてくらべる */
  function normText(s, kana) {
    let t = String(s == null ? '' : s).normalize('NFKC').replace(/[\s、。，．・,.「」『』（）()〔〕［］\[\]]/g, '');
    if (kana) t = kata2hira(t);
    return t;
  }
  function judge(q, ans) {
    switch (q.kind) {
      case 'num': {
        const fs = q.fields || [];
        const res = fs.map((f, i) => judgeNum((ans || [])[i], f));
        return { ok: res.length > 0 && res.every(r => r.ok), each: res, empty: res.every(r => r.empty) };
      }
      case 'choice': return { ok: Number(ans) === q.ans };
      case 'order': { const a = (ans || []).map(Number); return { ok: a.length === q.items.length && a.every((v, i) => (q.same ? q.items[v] === q.items[i] : v === i)) }; }
      case 'text': { const n = normText(ans, q.kana); return { ok: !!n && (q.ans || []).some(x => normText(x, q.kana) === n), empty: !n }; }
      case 'self': return { ok: ans === true };
      case 'ai': return { ok: ans && typeof ans.score === 'number' && ans.score >= (q.pass != null ? q.pass : Math.ceil((q.max || 10) * 0.7)), score: ans && ans.score };
    }
    return { ok: false };
  }
  /** 答えを人が読める形に */
  function answerText(q) {
    switch (q.kind) {
      case 'num': return (q.fields || []).map(f => `${f.pre ? f.pre + ' ' : ''}${f.sig && f.exact != null && f.dp != null ? round(f.exact, f.dp).toFixed(f.dp) : fmtNum(f.exact != null && f.dp != null ? round(f.exact, f.dp) : f.ans != null ? f.ans : f.exact)}${f.unit ? ' ' + f.unit : ''}`).join('、');   // v1.4.1 有効数字（f.sig）の答えは末尾の0も出す
      case 'choice': return q.choices[q.ans];
      case 'order': return q.items.join(q.joiner != null ? q.joiner : ' → ');
      case 'text': return (q.ans || [])[0] || '';
      case 'self': return q.answer || '';
      case 'ai': return '';
    }
    return '';
  }
  const round = (x, dp) => { const m = Math.pow(10, dp); return Math.round((x + (x >= 0 ? 1e-9 : -1e-9)) * m) / m; };
  function fmtNum(x) { if (typeof x !== 'number' || !isFinite(x)) return String(x); const s = String(Math.round(x * 1e9) / 1e9); return s; }

  // ---------------------------------------------------------------- 間隔復習（純粋な計算）
  /** 単元の記録を決める（数学トレーナーと同じ考え方） */
  function judgeTopic(r, okN, total, L, t) {
    r = Object.assign({}, obj(r) || {});
    L = L || intervals(); t = t || todayKey();
    r.n = (Number(r.n) || 0) + total; r.c = (Number(r.c) || 0) + okN; r.last = Date.now(); r.r = `${okN}/${total}`;
    const wasReview = r.s === 'review' || r.iv > 0 || !!r.due;
    const pass = total > 0 && (total <= 3 ? okN === total : okN >= total - 1);
    if (pass) {
      r.s = 'ok';
      if (wasReview) { r.iv = Math.min((Number(r.iv) || 0) + 1, L.length); r.due = r.iv < L.length ? addDays(t, L[r.iv]) : ''; }
      else { r.iv = 0; r.due = ''; }
    } else { r.s = 'review'; r.iv = 0; r.due = addDays(t, L[0]); }
    r.best = Math.max(Number(r.best) || 0, total ? Math.round(okN / total * 100) : 0);
    return r;
  }
  /** 問題のもと（語など）の記録（穴埋めの日をあけた復習と同じ） */
  function judgeItem(r, ok, L, t) {
    r = Object.assign({ n: 0, c: 0 }, obj(r) || {});
    L = L || intervals(); t = t || todayKey();
    r.n++; if (ok) r.c++; r.last = Date.now();
    if (!ok) { r.iv = 0; r.due = addDays(t, L[0]); return r; }
    const iv = typeof r.iv === 'number' ? r.iv : 0;
    if (r.due && r.due > t) return r;
    if (typeof r.iv === 'number' && !r.due && iv >= L.length) return r;
    const n = Math.min(iv + 1, L.length);
    r.iv = n; r.due = n < L.length ? addDays(t, L[n]) : '';
    return r;
  }

  // ---------------------------------------------------------------- アプリ本体
  function start(cfg) {
    const P = `tsubasa-${cfg.app}:v1:`;
    const LS = {
      get(k, d) { try { const v = JSON.parse(localStorage.getItem(P + k) || 'null'); return v == null ? d : v; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { toast('この端末に保存できませんでした（容量・プライベートモード）'); return false; } }
    };
    const readSec = () => obj(LS.get('sec', {})) || {};
    const readItems = () => obj(LS.get('items', {})) || {};
    function readSettings() { const s = obj(LS.get('settings', {})) || {}; return { len: [3, 4, 5, 8, 10].includes(s.len) ? s.len : (cfg.len || 5), tab: typeof s.tab === 'string' ? s.tab : '', cat: typeof s.cat === 'string' ? s.cat : '', ctab: obj(s.ctab) || {} }; }
    function saveSettings(p) { const s = Object.assign(obj(LS.get('settings', {})) || {}, p); LS.set('settings', s); }
    // 記録（答えるたび）
    function addHistory(sec, ok) {
      const h = obj(LS.get('history', {})) || {}, k = todayKey();
      const e = obj(h[k]) || { t: 0, a: 0, c: 0 };
      e.t = (Number(e.t) || 0) + Math.max(0, Math.min(Math.round(sec), 300)); e.a = (Number(e.a) || 0) + 1; if (ok) e.c = (Number(e.c) || 0) + 1;
      h[k] = e; LS.set('history', h);
    }
    function saveItem(key, ok) { if (!key) return; const it = readItems(); it[key] = judgeItem(it[key], ok); LS.set('items', it); }
    function saveTopic(id, okN, total) { const sec = readSec(); sec[id] = judgeTopic(sec[id], okN, total); LS.set('sec', sec); return sec[id]; }

    // 見せるグループ・単元
    const groups = () => cfg.groups.filter(g => (!g.feature || featOn(g.feature)) && (!g.when || g.when()));
    // v1.4 大分類：cat のあるグループがあるときだけ2段にする
    const catOf = g => g.cat || g.name;
    function catList(gs) {
      if (!gs.some(g => g.cat)) return null;
      const out = [];
      gs.forEach(g => { const c = catOf(g); let x = out.find(y => y.name === c); if (!x) out.push(x = { name: c, icon: g.cat ? (g.catIcon || '') : (g.icon || ''), gs: [] }); x.gs.push(g); });
      out.forEach(x => x.gs.sort((a, b) => (a.ord || 0) - (b.ord || 0)));
      return out;
    }
    const gname = g => (g.cat && g.cat !== g.name ? g.cat + '・' : '') + g.name;
    const allTopics = () => groups().flatMap(g => g.topics.map(t => Object.assign({ group: g }, t)));
    const topicById = id => allTopics().find(t => t.id === id) || null;
    const statusOf = (id, sec) => { const r = obj((sec || readSec())[id]); return r && (r.s === 'ok' || r.s === 'review') ? r.s : 'todo'; };
    const isDue = (r, t) => !!(r && r.due && r.due <= t);
    function dueTopics() { const sec = readSec(), t = todayKey(); return allTopics().filter(x => isDue(obj(sec[x.id]), t)).sort((a, b) => (sec[a.id].due < sec[b.id].due ? -1 : sec[a.id].due > sec[b.id].due ? 1 : 0)); }

    // 問題を作る道具（ctx）
    function makeCtx(topic) {
      const items = readItems(), t = todayKey();
      return {
        int: rint, pick, shuffle, round, fmt: fmtNum, esc,
        /** 問題のもと（key）のうち、復習の日が来たもの・まちがえたものを先に。なければくじ */
        pickItem(list, keyOf2, avoid) {
          const k = keyOf2 || (x => x.key);
          const pool = list.filter(x => !(avoid && avoid.has(k(x))));
          const src = pool.length ? pool : list;
          const due = src.filter(x => { const r = obj(items[k(x)]); return r && r.due && r.due <= t; });
          if (due.length && Math.random() < 0.7) return pick(due);
          const fresh = src.filter(x => !items[k(x)]);
          if (fresh.length && Math.random() < 0.5) return pick(fresh);
          return pick(src);
        },
        items, today: t, topic
      };
    }
    function genQ(topic, avoid) {
      for (let i = 0; i < 30; i++) {
        let q = null;
        try { q = topic.gen(makeCtx(topic), avoid); } catch (e) { console.error(e); }
        if (q && (!q.key || !avoid || !avoid.has(q.key) || i > 20)) { q.topic = topic.id; return q; }
      }
      return null;
    }

    // ---------------------------------------------------------------- 画面
    const app = document.getElementById('app');
    function toast(msg) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2400); }
    const YAY = ['正解！', 'ナイス！', 'クリティカルヒット！', 'その調子！', 'いいね！ 経験値アップ', 'お見事！'];
    const OOPS = ['惜しい！', 'ドンマイ！ ここで覚えればOK', '次で取り返そう'];
    const CHIP = { ok: ['OK', 'ok'], review: ['復習', 'rv'], todo: ['まだ', 'td'] };
    const chip = s => `<span class="chip ${CHIP[s][1]}">${CHIP[s][0]}</span>`;
    let S = null;

    function viewHome() {
      S = null; document.body.dataset.view = 'home';
      const gs = groups(), st = readSettings(), sec = readSec();
      if (!gs.length) {
        app.innerHTML = `${header()}<div class="card"><h2>${esc(cfg.icon || '')} ${esc(cfg.title)}</h2>
          <p>このトレーナーの機能が、今は全部オフです。</p>
          <p class="sub">ホーム（index.html）の右上 ⚙ →「🧪 新しい機能」で、使うものをオンにしてください。${cfg.offNote ? esc(cfg.offNote) : ''}</p>
          <a class="btn pri" href="index.html">🏠 ホームへ</a></div>`;
        return;
      }
      let tab = gs.some(g => g.id === st.tab) ? st.tab : gs[0].id;
      const cats = catList(gs);
      let cat = null;
      if (cats) {
        cat = cats.find(c => c.gs.some(x => x.id === st.tab)) || cats.find(c => c.name === st.cat) || cats[0];
        if (!cat.gs.some(x => x.id === st.tab)) { const r = st.ctab[cat.name]; tab = cat.gs.some(x => x.id === r) ? r : cat.gs[0].id; }
      }
      const g = gs.find(x => x.id === tab);
      const counts = { ok: 0, review: 0, todo: 0 };
      allTopics().forEach(x => counts[statusOf(x.id, sec)]++);
      const due = dueTopics();
      const t = todayKey();
      const rows = (g.sections || [{ name: '', topics: g.topics.map(x => x.id) }]).map(secn => {
        const list = secn.topics.map(id => g.topics.find(x => x.id === id)).filter(Boolean);
        return `${secn.name ? `<div class="chhead">${esc(secn.name)}</div>` : ''}${list.map(x => {
          const r = obj(sec[x.id]), s = statusOf(x.id, sec);
          const sub = r ? `${esc(r.r || '')}${r.last ? '・' + new Date(r.last).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' }) : ''}${isDue(r, t) ? '・<b class="due">きょう復習</b>' : r.due ? `・次は ${r.due.slice(5).replace('-', '/')}` : ''}` : esc(x.note || '');
          return `<button class="srow" data-topic="${esc(x.id)}">${chip(s)}<span class="grow"><span class="stitle">${esc(x.name)}</span><span class="sub">${sub}</span></span><span class="go">›</span></button>`;
        }).join('')}`;
      }).join('');
      app.innerHTML = `${header()}
        <div class="card">
          <div class="row counts"><span>${chip('ok')} ${counts.ok}</span><span>${chip('review')} ${counts.review}</span><span>${chip('todo')} ${counts.todo}</span></div>
          ${due.length ? `<button class="btn pri wide" id="goReview">🔁 きょうの復習（${due.length}単元）</button>` : `<div class="sub">きょうの復習はありません。</div>`}
          <button class="btn blue wide" id="goTest">📝 テスト（範囲を選んで ${cfg.testLen || 10}問）</button>
        </div>
        ${cats ? `${cats.length > 1 ? `<div class="row tabs cats" role="group" aria-label="大分類">${cats.map(c => `<button class="tab cat ${c === cat ? 'on' : ''}" data-cat="${esc(c.name)}">${esc(c.icon)} ${esc(c.name)}</button>`).join('')}</div>` : ''}
          ${cat.gs.length > 1 ? `<div class="row tabs subtabs">${cat.gs.map(x => `<button class="tab ${x.id === tab ? 'on' : ''}" data-tab="${esc(x.id)}">${esc(x.icon || '')} ${esc(x.name)}</button>`).join('')}</div>` : ''}`
        : gs.length > 1 ? `<div class="row tabs">${gs.map(x => `<button class="tab ${x.id === tab ? 'on' : ''}" data-tab="${esc(x.id)}">${esc(x.icon || '')} ${esc(x.name)}</button>`).join('')}</div>` : ''}
        ${g.head ? g.head() : ''}
        ${g.note ? `<p class="sub">${esc(g.note)}</p>` : ''}
        ${rows}
        <div class="card foot">
          <div class="row"><span class="sub grow">1回の問題数</span>${[3, 5, 8].map(n => `<button class="sel ${st.len === n ? 'on' : ''}" data-len="${n}">${n}問</button>`).join('')}</div>
          <details class="use"><summary class="sub">使い方</summary>${cfg.help || ''}
            <h3>記録と復習</h3><ul>
            <li>単元を押すと ${st.len}問。間違いが少なければ「OK」、多ければ「復習」になり、明日もう一度出ます。</li>
            <li>復習だった単元に合格すると、${intervals().slice(1).join('日後 → ')}日後 に もう一度だけ確かめます。</li>
            <li>間違えたら、数や言葉を変えた問題がもう1問出ます（点には数えません）。</li>
            <li>記録はこの端末の中だけ（同期をオンにしていれば、ほかの端末とも合わせます）。</li></ul></details>
          <div class="sub" style="margin-top:6px">${esc(cfg.title)} v${esc(cfg.version || '')} ／ 部品 v${KIT_VERSION}</div>
        </div>`;
      bindHome(cat);
      if (g.bindHead) { try { g.bindHead(app, viewHome); } catch (e) { console.error(e); } }
    }
    function header() {
      return `<div class="topbar"><a class="home-link" href="index.html">🏠 ホーム</a><h1 class="grow">${esc(cfg.icon || '')} ${esc(cfg.title)}</h1></div>`;
    }
    // v1.5 問題の画面の幅：スマホ（390px など）で横にはみ出さない。各 HTML の <style> のあとに入るので、どのトレーナーでも効く
    function kitCss() {
      if (document.getElementById('kit-css')) return;
      const st = document.createElement('style'); st.id = 'kit-css';
      st.textContent = '.topbar>.grow{min-width:0}.topbar .combo{white-space:nowrap;flex:none}.dots{flex-wrap:wrap}.dots i{flex:0 1 22px;min-width:8px}.post{white-space:nowrap}.choice{min-width:0;overflow-wrap:anywhere}.stem .htable{max-width:100%}' +
        '.btn.wide.center{text-align:center}.toast{width:max-content;pointer-events:none}.res{gap:10px}.res>b{max-width:55%;overflow-wrap:anywhere}.dots i.r{outline-width:1px;outline-style:solid}' +
        '@media (max-width:480px){.multi .mlabel{min-width:0;white-space:nowrap}.numin{flex:0 1 8.5em;min-width:4em}.dots i{flex-basis:14px}.stem .htable th,.stem .htable td{padding:5px 4px}.stem .htable.wide{font-size:11px}.stem .htable.wide th,.stem .htable.wide td{padding:4px 2px}.stem .htable.wide th:first-child,.stem .htable.wide td:first-child{white-space:normal}.qcard .fig{margin-left:-10px;margin-right:-10px;padding:8px 2px}}';
      (document.head || document.documentElement).appendChild(st);
    }
    function catCss() {
      if (document.getElementById('kit-cat-css')) return;
      const st = document.createElement('style'); st.id = 'kit-cat-css';
      st.textContent = '.tabs.cats{margin:10px 0 4px}.tabs.cats .tab{font-size:15px;padding:9px 16px}.tabs.subtabs{margin:4px 0 8px;padding-left:6px;border-left:3px solid var(--blue,#5ad)}.tabs.subtabs .tab{font-size:13px}';
      (document.head || document.documentElement).appendChild(st);
    }
    function bindHome(cat) {
      if (cat) catCss();
      app.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { const c = b.dataset.cat, st = readSettings(); const c2 = (catList(groups()) || []).find(x => x.name === c); if (!c2) return; const r = st.ctab[c]; saveSettings({ cat: c, tab: c2.gs.some(x => x.id === r) ? r : c2.gs[0].id }); viewHome(); });
      app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { const p = { tab: b.dataset.tab }; if (cat) { const ct = Object.assign({}, readSettings().ctab); ct[cat.name] = b.dataset.tab; p.ctab = ct; p.cat = cat.name; } saveSettings(p); viewHome(); });
      app.querySelectorAll('[data-len]').forEach(b => b.onclick = () => { saveSettings({ len: Number(b.dataset.len) }); viewHome(); });
      app.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => startRun([b.dataset.topic], 'practice'));
      const r = document.getElementById('goReview'); if (r) r.onclick = () => startRun(dueTopics().slice(0, 5).map(x => x.id), 'review');
      const tb = document.getElementById('goTest'); if (tb) tb.onclick = viewTestPick;
    }

    // ---------------------------------------------------------------- テストの範囲えらび
    function viewTestPick() {
      document.body.dataset.view = 'testpick';
      const gs = groups().filter(g => g.topics.some(x => !x.noTest));
      const saved = LS.get('testrange', null);
      const on = new Set(Array.isArray(saved) ? saved : []);
      app.innerHTML = `${header()}<div class="card"><h2>📝 テストの範囲</h2><p class="sub">出したい単元にチェック。点は最初の答えだけで数えます（記録はふだんどおり残ります）。</p>
        ${(catList(gs) || [{ gs }]).flatMap(c => c.gs).map(g => `<label class="tch"><input type="checkbox" data-g="${esc(g.id)}"> ${esc(g.icon || '')} ${esc(gname(g))}</label>
          ${g.topics.filter(x => !x.noTest).map(x => `<label class="trow"><input type="checkbox" class="tt" data-g="${esc(g.id)}" value="${esc(x.id)}" ${on.has(x.id) ? 'checked' : ''}> ${esc(x.name)}</label>`).join('')}`).join('')}
        <div class="row" style="margin-top:10px">${[10, 20].map(n => `<button class="btn pri" data-n="${n}">${n}問で始める</button>`).join('')}<button class="btn ghost" id="back">戻る</button></div></div>`;
      app.querySelectorAll('input[data-g]:not(.tt)').forEach(c => c.onchange = () => app.querySelectorAll(`input.tt[data-g="${c.dataset.g}"]`).forEach(x => { x.checked = c.checked; }));
      document.getElementById('back').onclick = viewHome;
      app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
        const ids = [...app.querySelectorAll('input.tt:checked')].map(x => x.value);
        if (!ids.length) { toast('単元を1つ以上選んでください'); return; }
        try { localStorage.setItem(P + 'testrange', JSON.stringify(ids)); } catch (e) { /* 保存できなくてもテストはできる */ }
        startRun(ids, 'test', Number(b.dataset.n));
      });
    }

    // ---------------------------------------------------------------- 出題
    function startRun(ids, mode, testN, opt) {
      const topics = ids.map(topicById).filter(Boolean);
      if (!topics.length) return viewHome();
      // v1.3 教材を先に読みこむ単元（読みこみ中は「読みこみ中…」）
      const wait = topics.filter(t => t.prepare && !(t.isReady && t.isReady()));
      if (wait.length && !(opt && opt.ready)) {
        S = null; document.body.dataset.view = 'loading';
        app.innerHTML = `${header()}<div class="card center">読みこみ中…</div>`;
        Promise.all(wait.map(t => t.prepare())).then(() => startRun(ids, mode, testN, Object.assign({}, opt, { ready: true })),
          e => { console.error(e); viewHome(); toast('教材を読みこめませんでした（ファイルが足りないかもしれません）'); });
        return;
      }
      const lenOf = tp => tp.len ? Math.min(tp.len, readSettings().len) : readSettings().len;
      const len = lenOf(topics[0]);
      S = { mode, topics, ti: 0, qs: [], i: 0, log: [], results: [], combo: 0, used: new Set(), t0: Date.now(), t10: !!(opt && opt.t10) };
      if (mode === 'test') {
        const tt = topics.filter(t => !t.noTest); if (!tt.length) return viewHome(); topics.splice(0, topics.length, ...tt);
        const order = []; const n = testN || 10;
        for (let i = 0; i < n; i++) order.push(topics[i % topics.length]);
        shuffle(order);
        S.qs = order.map(t => genQ(t, S.used)).filter(Boolean);
        S.qs.forEach(q => q.key && S.used.add(q.key));
      } else {
        S.qs = []; for (let i = 0; i < len; i++) { const q = genQ(topics[0], S.used); if (q) { S.qs.push(q); if (q.key) S.used.add(q.key); } }
      }
      S.total = S.qs.length;
      showQ();
    }
    function curTopic() { return S.mode === 'test' ? topicById(S.qs[S.i].topic) : S.topics[S.ti]; }
    function dots() { return `<div class="dots">${S.qs.map((q, i) => `<i class="${q._retry ? 'r ' : ''}${i === S.i ? 'now' : q._res === true ? 'o' : q._res === false ? 'x' : ''}"></i>`).join('')}</div>`; }
    function showQ() {
      const q = S.qs[S.i], tp = curTopic();
      document.body.dataset.view = 'q';
      S.answered = false; S.qt0 = Date.now(); S.hint = false; S.sel = [];
      app.innerHTML = `<div class="topbar"><button class="btn ghost" id="quit">✕</button><div class="grow">${dots()}</div>${S.combo >= 2 ? `<span class="combo">🔥${S.combo}コンボ</span>` : ''}</div>
        <div class="card qcard">
          <div class="sub">${S.mode === 'test' ? '📝 テスト・' : S.mode === 'review' ? '🔁 復習・' : ''}${esc(tp ? tp.name : '')}${q._retry ? ' <span class="retrytag">🔁 数・言葉を変えてもう1問（点には入りません）</span>' : ''}</div>
          <div class="stem">${q.stem || ''}</div>
          ${q.fig ? `<div class="fig">${q.fig}</div>` : ''}
          <div id="ansArea">${answerUI(q)}</div>
          ${q.hint ? `<div class="hintrow"><button class="btn ghost" id="hintBtn">💡 ヒント</button></div><div id="hintBox" class="hintbox hidden">${q.hint}</div>` : ''}
          <div id="fb"></div>
        </div>`;
      document.getElementById('quit').onclick = () => { if (confirm('途中でやめますか？（ここまでの答えは記録に残ります）')) finishRun(true); };
      const hb = document.getElementById('hintBtn'); if (hb) hb.onclick = () => { document.getElementById('hintBox').classList.remove('hidden'); S.hint = true; hb.remove(); };
      bindAnswer(q);
    }
    function answerUI(q) {
      switch (q.kind) {
        case 'num': return `<div class="multi">${q.fields.map((f, i) => `<div class="mrow"><span class="mlabel">${f.pre || ''}</span><input class="numin" data-i="${i}" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="${esc(f.pre || '答え')}"><span class="post">${f.unit || ''}</span></div>`).join('')}
          ${q.fields.some(f => f.dp) ? '' : ''}</div><button class="btn pri wide center" id="submit">答える</button>`;
        case 'choice': return `<div class="choices">${q.choices.map((c, i) => `<button class="choice" data-c="${i}">${c}</button>`).join('')}</div>`;
        case 'order': {
          if (!q._shuf) { q._shuf = q.items.map((_, i) => i); if (q.items.length > 1) { let tries = 0; do { shuffle(q._shuf); tries++; } while (q._shuf.every((v, i) => v === i) && tries < 20); } }
          return `<div class="sub">${esc(q.orderNote || '押す順に下へ並びます。並んだものを押すと 戻せます。')}</div>
            <div class="ordbox" id="ordAns"></div><div class="ordpool" id="ordPool">${q._shuf.map(i => `<button class="ochip" data-o="${i}">${q.items[i]}</button>`).join('')}</div>
            <button class="btn pri wide center" id="submit" disabled>答える</button>`;
        }
        case 'text': return `<input class="ptext tin" id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(q.placeholder || 'ここに入れる')}"><button class="btn pri wide center" id="submit">答える</button>`;
        case 'self': return `<button class="btn blue wide center" id="reveal">答えを見る</button><div id="selfArea" class="hidden"><div class="expl">${q.answer || ''}</div><div class="row"><button class="btn pri grow" id="selfOk">⭕ 合っていた</button><button class="btn grow" id="selfNg">❌ 違った</button></div></div>`;
        case 'ai': return cfg.aiUI ? cfg.aiUI(q) : '<div class="sub">この問題はまだ使えません</div>';
      }
      return '';
    }
    function bindAnswer(q) {
      const sub = document.getElementById('submit');
      if (q.kind === 'num') {
        const ins = [...app.querySelectorAll('.numin')];
        ins.forEach((el, i) => el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (i < ins.length - 1) ins[i + 1].focus(); else submit(q, ins.map(x => x.value)); } }));
        sub.onclick = () => submit(q, ins.map(x => x.value));
        if (ins[0] && ins[0].focus) try { ins[0].focus({ preventScroll: true }); } catch (e) { /* */ }
      } else if (q.kind === 'choice') {
        app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => submit(q, Number(b.dataset.c)));
      } else if (q.kind === 'order') {
        const draw = () => {
          document.getElementById('ordAns').innerHTML = S.sel.map((i, k) => `<button class="ochip on" data-k="${k}">${q.items[i]}</button>`).join('') || '<span class="sub">ここに並びます</span>';
          app.querySelectorAll('#ordPool .ochip').forEach(b => { b.disabled = S.sel.includes(Number(b.dataset.o)); });
          app.querySelectorAll('#ordAns [data-k]').forEach(b => b.onclick = () => { if (S.answered) return; S.sel.splice(Number(b.dataset.k), 1); draw(); });
          sub.disabled = S.sel.length !== q.items.length;
        };
        app.querySelectorAll('#ordPool .ochip').forEach(b => b.onclick = () => { if (S.answered) return; const i = Number(b.dataset.o); if (!S.sel.includes(i)) S.sel.push(i); draw(); });
        sub.onclick = () => submit(q, S.sel.slice());
        draw();
      } else if (q.kind === 'text') {
        const tin = document.getElementById('tin');
        tin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(q, tin.value); } });
        sub.onclick = () => submit(q, tin.value);
      } else if (q.kind === 'self') {
        document.getElementById('reveal').onclick = () => { document.getElementById('reveal').remove(); document.getElementById('selfArea').classList.remove('hidden'); };
        document.getElementById('selfOk').onclick = () => submit(q, true);
        document.getElementById('selfNg').onclick = () => submit(q, false);
      } else if (q.kind === 'ai' && cfg.aiBind) {
        cfg.aiBind(q, ans => submit(q, ans), { toast, esc });
      }
    }
    function submit(q, ans) {
      if (S.answered) return;
      const j = judge(q, ans);
      if (j.empty && q.kind !== 'self') { toast('答えを入れてください'); return; }
      S.answered = true;
      const sec = (Date.now() - S.qt0) / 1000;
      q._res = j.ok;
      if (!q._retry) { S.log.push({ q, ok: j.ok }); addHistory(sec, j.ok); saveItem(q.key, j.ok); }
      S.combo = j.ok ? S.combo + 1 : 0;
      // 画面
      if (q.kind === 'choice') app.querySelectorAll('[data-c]').forEach(b => { const i = Number(b.dataset.c); b.disabled = true; if (i === q.ans) b.classList.add('ok'); else if (i === Number(ans)) b.classList.add('ng'); });
      if (q.kind === 'num') app.querySelectorAll('.numin').forEach((el, i) => { el.disabled = true; el.classList.add(j.each[i] && j.each[i].ok ? 'ok' : 'ng'); });
      if (q.kind === 'text') { const t = document.getElementById('tin'); if (t) t.disabled = true; }
      const sb = document.getElementById('submit'); if (sb) sb.remove();
      const last = S.i >= S.qs.length - 1;
      const canRetry = !j.ok && !q._retry && S.mode !== 'test' && q.kind !== 'self' && q.kind !== 'ai';
      const fb = document.getElementById('fb');
      fb.innerHTML = `<div class="fb ${j.ok ? 'ok' : 'ng'}"><div class="fbh">${j.ok ? '⭕ ' + pick(YAY) : '❌ ' + pick(OOPS)}</div>
        ${j.ok && q.kind !== 'self' ? '' : q.kind === 'self' || q.kind === 'ai' ? '' : `<div class="st">答え：<b>${answerText(q)}</b></div>`}
        ${q.note ? `<div class="rule">${q.note}</div>` : ''}
        ${q.steps && q.steps.length ? `<button class="btn ghost" id="exBtn">📖 解説</button><div id="ex" class="expl ${j.ok ? 'hidden' : ''}">${q.idea ? `<div class="idea">${q.idea}</div>` : ''}${q.steps.map(s => `<div class="st">${s}</div>`).join('')}</div>` : ''}
        <div class="row actions">${canRetry ? `<button class="btn blue grow" id="retry">🔁 数・言葉を変えてもう1問</button>` : ''}<button class="btn pri grow" id="next">${last ? '結果を見る' : '次へ'} →</button></div></div>`;
      const ex = document.getElementById('exBtn'); if (ex) ex.onclick = () => document.getElementById('ex').classList.toggle('hidden');
      document.getElementById('next').onclick = next;
      const rt = document.getElementById('retry'); if (rt) rt.onclick = () => { const tp = topicById(q.topic); const nq = tp && genQ(tp, new Set([q.key])); if (!nq) { next(); return; } nq._retry = true; S.qs.splice(S.i + 1, 0, nq); next(); };
      try { document.getElementById('next').focus({ preventScroll: true }); } catch (e) { /* */ }
    }
    function next() {
      if (S.i < S.qs.length - 1) { S.i++; showQ(); return; }
      if (S.mode !== 'test') {
        const tp = S.topics[S.ti];
        const okN = S.log.filter(x => x.ok).length, total = S.log.length;
        const rec = saveTopic(tp.id, okN, total);
        S.results.push({ topic: tp, okN, total, rec });
        if (S.ti < S.topics.length - 1) {   // 復習：つぎの単元
          S.ti++; S.log = []; S.qs = []; S.i = 0; S.used = new Set();
          const tpn = S.topics[S.ti], len = tpn.len ? Math.min(tpn.len, readSettings().len) : readSettings().len;
          for (let i = 0; i < len; i++) { const q = genQ(S.topics[S.ti], S.used); if (q) { S.qs.push(q); if (q.key) S.used.add(q.key); } }
          toast(`${tp.name}：${okN}/${total} → 次は ${S.topics[S.ti].name}`);
          showQ(); return;
        }
      }
      finishRun(false);
    }
    function finishRun(quit) {
      if (quit && S.mode !== 'test' && S.log.length >= 1) {
        const tp = S.topics[S.ti]; const okN = S.log.filter(x => x.ok).length;
        if (S.log.length >= Math.min(3, S.total)) { const rec = saveTopic(tp.id, okN, S.log.length); S.results.push({ topic: tp, okN, total: S.log.length, rec }); }
      }
      document.body.dataset.view = 'result';
      let html = '';
      if (S.mode === 'test') {
        const okN = S.log.filter(x => x.ok).length, n = S.log.length;
        const pct = n ? Math.round(okN / n * 100) : 0;
        const by = {};
        S.log.forEach(x => { const b = by[x.q.topic] || (by[x.q.topic] = { ok: 0, n: 0 }); b.n++; if (x.ok) b.ok++; });
        html = `<div class="card center"><h2>📝 テストの結果</h2><div class="big">${okN} / ${n}問（${pct}点）</div>
          <div class="msg">${pct >= 90 ? '🏆 すばらしい！' : pct >= 70 ? '✨ いい調子！' : pct >= 40 ? '💪 もう少し！' : '🌱 ここから伸びる！'}</div></div>
          <div class="card">${Object.entries(by).map(([id, b]) => `<div class="res"><span>${esc((topicById(id) || {}).name || id)}</span><b class="mono">${b.ok}/${b.n}</b></div>`).join('')}</div>
          ${S.log.some(x => !x.ok) ? `<div class="card"><div class="sub">間違えた問題</div>${S.log.filter(x => !x.ok).map(x => `<div class="res"><span class="grow">${wrongLine(x.q)}</span><b>${answerText(x.q)}</b></div>`).join('')}</div>` : ''}`;
      } else {
        html = `<div class="card center"><h2>${S.mode === 'review' ? '🔁 復習の結果' : '結果'}</h2></div>
          <div class="card">${S.results.map(r => `<div class="res" style="border:0;padding-bottom:2px"><span class="grow">${chip(r.rec.s)} ${esc(r.topic.name)}</span><b class="mono">${r.okN}/${r.total}</b></div>
            <div class="sub" style="padding:0 0 8px">${r.rec.s === 'ok' ? (r.rec.due ? `合格！ ${r.rec.due.slice(5).replace('-', '/')} にもう一度だけ確かめます` : '合格！') : `明日（${r.rec.due.slice(5).replace('-', '/')}）にもう一度`}</div>`).join('') || '<div class="sub">記録はありません</div>'}</div>`;
      }
      const again = S.mode === 'practice' && S.topics[0] ? S.topics[0].id : null;
      app.innerHTML = `${header()}${html}${S.t10 ? '<a class="btn pri wide" href="index.html#t10" id="t10back" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px">⏱ きょうの10分に戻る</a>' : ''}<div class="row"><button class="btn ${S.t10 ? '' : 'pri '}grow" id="home">一覧へ</button>${again ? '<button class="btn grow" id="again">もう一度</button>' : ''}</div>`;
      document.getElementById('home').onclick = viewHome;
      const ag = document.getElementById('again'); if (ag) ag.onclick = () => startRun([again], 'practice');
    }
    /** テストの結果の「間違えた問題」の1行。short が答えそのもの（用語の問題）のときは、問題の文を出す（v1.5） */
    const wrongLine = q => q.short && q.short !== answerText(q) ? q.short : esc(unesc(stripTags(String(q.stem || '').replace(/<div class="sub">.*?<\/div>/, ''))).trim().slice(0, 40));
    const unesc = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (m, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[c]));
    const stripTags = s => String(s || '').replace(/<[^>]*>/g, '');

    try { const k = 'tsubasa-common:v1:recent'; let r = JSON.parse(localStorage.getItem(k) || '[]'); if (!Array.isArray(r)) r = []; const f = decodeURIComponent((location.pathname || '').split('/').pop() || ''); if (f) { r = r.filter(x => x && x.href !== f); r.unshift({ href: f, title: cfg.title, at: Date.now() }); localStorage.setItem(k, JSON.stringify(r.slice(0, 10))); } } catch (e) { /* 記録できなくても動く */ }
    // v1.2 ⏱ きょうの10分から（#t10=review／#t10=pick）。期限の来た単元がなければ、復習→まだの単元の順に1つ
    function t10Start() {
      const tm = /^#topic=(.+)$/.exec(location.hash || '');   // v1.3 ほかの画面から単元を指定して開く
      if (tm) {
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* なくても動く */ }
        let id = ''; try { id = decodeURIComponent(tm[1]); } catch (e) { id = tm[1]; }
        if (!topicById(id)) return false;
        startRun([id], 'practice');
        return true;
      }
      const m = /^#t10=(review|pick)$/.exec(location.hash || '');
      if (!m) return false;
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* なくても動く */ }
      if (!groups().length) return false;
      const quick = x => !(x.len === 1);   // 書いて採点する単元（1問）はきょうの10分には入れない
      let ids = m[1] === 'review' ? dueTopics().filter(quick).slice(0, 1).map(x => x.id) : [];
      let mode = 'review';
      if (!ids.length) {
        const sec = readSec(), all = allTopics().filter(quick);
        const pickT = all.find(x => statusOf(x.id, sec) === 'review') || all.find(x => statusOf(x.id, sec) === 'todo') || all.slice().sort((a, b) => ((obj(sec[a.id]) || {}).last || 0) - ((obj(sec[b.id]) || {}).last || 0))[0];
        if (pickT) { ids = [pickT.id]; mode = 'practice'; }
      }
      if (!ids.length) return false;
      startRun(ids, mode, undefined, { t10: true });
      return true;
    }
    kitCss();
    viewHome();
    try { t10Start(); } catch (e) { console.error(e); }
    return { viewHome, startRun, t10Start, _state: () => S, readSec, readItems, dueTopics, groups, topicById, LS };
  }
  window.StudyKit = { VERSION: KIT_VERSION, start, judge, judgeNum, parseNum, normText, answerText, judgeTopic, judgeItem, todayKey, addDays, intervals, featOn, round, fmtNum, esc, shuffle, PRESETS };
})();
