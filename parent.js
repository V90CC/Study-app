/* =========================================================================
 * parent.js — おうちの人の画面（Study Hub の追加機能）
 *   v1.0.0 (2026-12-16) はじめての版。
 *   v1.1.0 (2026-12-16) 社会の地理・公民（shakai_more.js）の単元名も出す。
 *   v1.5.6 (2026-12-26) 用語データの版を 2026.12.26e にした（社会の「通説」の語を資料で確かめ、公共の浦和事件と三位一体の改革の年を直した）。
 *   v1.5.5 (2026-12-26) 流れで覚えるの用語に、世界史探究の残り（W19〜W48）を足した。
 *   v1.5.4 (2026-12-26) 用語データの版を 2026.12.26c にした（公共と倫理の問題の正解の位置を散らし、公共の国民負担率を直した）。
 *   v1.5.3 (2026-12-26) 流れで覚えるの用語に「政治・経済」を足した。
 *   v1.5.2 (2026-12-26) 流れで覚えるの用語に「倫理」を足した。
 *   v1.5.1 (2026-12-25) 流れで覚えるの用語に「公共」（中学公民・高校公共）を足した。
 *   v1.5.0 (2026-12-25) 今日の勉強時間をいちばん上に。息子の画面で見られる記録を全部の教科で足した
 *                      （英文法・長文・数学の節・理科／国語／社会の単元・穴埋めの単元と問題・単語の一覧・続けた日）。
 *                      「つまずき」の日付がいつも 1/1 になっていたのを直した（時刻を1000万で切っていた。新しい順のならびも直る）。
 *                      見る項目を選べる（各項目の「隠す」、上の「👁 見る項目を選ぶ」）。隠した項目・期間・開いた一覧は、この端末に覚えて次も同じ形で開く。
 *                      息子の記録で文法・長文などを見るには sync.js 1.12.0 以降（受け取った棚の読み方だけ。送る中身は同じ）。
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
  const VERSION = '1.5.6';
  const LKEY = 'tsubasa-local:v1:parent';
  const E = 'dokugaku-eigo:v1:', C = 'dokugaku-chobun:v1:', MA = 'tsubasa-math:v1:', CP = 'tsubasa-common:v1:', KP = id => 'tsubasa-' + id + ':v1:';
  const KITS = [['rika', '理科'], ['kokugo', '国語'], ['shakai', '社会']];
  const RE = /^\d{4}-\d{2}-\d{2}$/;
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : null;
  const n0 = v => { v = Number(v); return isFinite(v) && v > 0 ? Math.min(Math.floor(v), 1e7) : 0; };
  const msOf = v => { v = Number(v); return isFinite(v) && v > 0 && v < 1e14 ? Math.floor(v) : 0; };   // 時刻（ミリ秒）。n0 は 1000万までなので時刻には使えない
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

  // <名前の表>（src/make_parent_names.js が作る。手で直さない）
  const GRAM = [
    ["g00","はじめに","はじめの一歩：主語・動詞・目的語・補語・修飾語",9],
    ["g01","中1","be動詞（am / is / are）",7],
    ["g02","中1","一般動詞（現在形）",6],
    ["g19","中1","代名詞（I・my・me・mine）",6],
    ["g03","中1","3人称単数現在の s",6],
    ["g04","中1","疑問詞（what / who / where など）",6],
    ["g05","中1","現在進行形",6],
    ["g28","中1","前置詞（in / on / at など）",6],
    ["g06","中1","助動詞 can",6],
    ["g18","中1","命令文・Let's",6],
    ["g07","中1","過去形（一般動詞・be動詞）",6],
    ["g20","中2","過去進行形",6],
    ["g21","中2","There is / There are（〜がある・いる）",6],
    ["g08","中2","未来の表し方（will / be going to）",6],
    ["g09","中2","助動詞 must / have to / should / may",6],
    ["g10","中2","不定詞（to＋動詞の原形）",6],
    ["g11","中2","動名詞（〜ing＝〜すること）",6],
    ["g12","中2","接続詞（when / if / because / that）",6],
    ["g13","中2","比較（比較級・最上級・as 〜 as）",6],
    ["g14","中2","受け身（be動詞＋過去分詞）",6],
    ["g15","中3","現在完了（have＋過去分詞）",6],
    ["g23","中3","現在完了進行形",6],
    ["g16","中3","関係代名詞（who / which / that）",7],
    ["g24","中3","分詞で名詞を説明する（〜ing／過去分詞）",6],
    ["g22","中3","不定詞の発展（疑問詞＋to・It is 〜 to・want 人 to）",6],
    ["g25","中3","間接疑問（文の中に入った疑問文）",6],
    ["g26","中3","原形不定詞（make / let / help ＋人＋動詞の原形）",6],
    ["g27","中3","仮定法（If I were 〜・I wish 〜）",6],
    ["g17","高校①","文の骨組み：5つの文型",13],
    ["g30","高校①","過去完了（had＋過去分詞）",6],
    ["g31","高校①","未来進行形・未来完了",6],
    ["g32","高校①","助動詞＋have＋過去分詞（過去の推量・後悔）",6],
    ["g33","高校①","受け身の発展（いろいろな受け身）",6],
    ["g34","高校①","不定詞の発展（too 〜 to・enough to・seem to など）",6],
    ["g35","高校①","動名詞の発展（意味上の主語・to と ing で意味が変わる動詞）",6],
    ["g36","高校①","分詞の発展（感情の分詞・S V O C の分詞）",6],
    ["g37","高校①","関係代名詞 what（〜すること・〜するもの）",6],
    ["g38","高校①","関係副詞（where / when / why / how）",6],
    ["g39","高校①","関係詞の発展（, which の用法・前置詞＋関係代名詞）",6],
    ["g40","高校①","名詞のかたまりをつくる節（that・whether・同格の that）",6],
    ["g41","高校②","分詞構文",6],
    ["g42","高校②","仮定法過去完了（もし〜だったら…だったのに）",6],
    ["g43","高校②","仮定法の発展（as if・without・It is time）",6],
    ["g44","高校②","比較の発展（倍数・the 比較級, the 比較級）",6],
    ["g45","高校②","最上級の意味を表す表現・比較の慣用表現",6],
    ["g46","高校②","接続詞の発展（although・unless・so that・so 〜 that）",6],
    ["g47","高校②","否定の表現（部分否定・not until など）",6],
    ["g48","高校②","強調構文（It is 〜 that …）",6],
    ["g49","高校②","倒置（語順が入れかわる文）",6],
    ["g50","高校②","無生物主語（ものが主語の文の読み方）",6],
    ["g51","高校②","複合関係詞（whatever・whoever・however など）",6]
  ];   // 文法 [番号, 段, 名前, 問題の数]
  const EIKEN_ORDER = [
    ["5級の目安",["g00","g01","g02","g19","g03","g04","g05","g06","g18","g28"]],
    ["4級の目安",["g07","g20","g08","g09","g21","g10","g11","g12","g13"]],
    ["3級の目安",["g14","g15","g23","g22","g24","g16","g25","g26","g27","g17"]],
    ["準2級の目安",["g30","g31","g32","g33","g34","g35","g36","g37","g38","g40"]],
    ["2級の目安",["g39","g41","g42","g43","g44","g45","g46","g47","g48","g49","g50","g51"]]
  ];   // 文法の「英検の級ごと」の順
  const READ = [
    ["n01","入門","This Is My Room",33,3,0],
    ["n02","入門","Momo the Cat",43,3,0],
    ["n04","入門","My Family",50,3,0],
    ["n03","入門","At the Shop",52,3,0],
    ["s01","入門","Sunday Is My Day",56,3,0],
    ["m01","中1","A Day at the Zoo",62,3,0],
    ["s02","中1","A New Friend from Canada",65,3,0],
    ["m02","中1","Our School Festival",65,3,0],
    ["m03","中1","What Are You Doing?",68,3,0],
    ["m04","中1","My Dream",71,3,0],
    ["s03","中2","The Library Cat",94,3,0],
    ["t01","中2","An Email to My Host Family",95,3,0],
    ["s04","中2","Two Ways to School",99,3,0],
    ["t02","中2","The Tallest Trees in the World",99,3,0],
    ["t03","中2","Planning a Surprise Party",113,3,0],
    ["x01","中2","The Bicycle Repair Shop",154,5,1],
    ["s06","中3","Grandma's Seeds",91,3,0],
    ["s05","中3","The Robot at the Station",98,3,0],
    ["s07","中3","Why Do We Yawn?",98,3,0],
    ["u02","中3","Join the Beach Cleanup!",116,4,0],
    ["u01","中3","The Lost Wallet",119,4,0],
    ["x02","中3","Why Do Leaves Change Color?",183,5,1],
    ["s10","高校①","The Courage to Make Mistakes",112,3,0],
    ["s09","高校①","Nature's Engineers",114,3,0],
    ["s08","高校①","The Five-Minute Rule",122,3,0],
    ["h02","高校①","Should School Start Later?",128,4,0],
    ["h01","高校①","The Town That Turned Off Its Lights",150,4,0],
    ["x03","高校①","A Cookbook of Memories",266,5,1],
    ["s12","高校②","Sleep and Memory",128,3,0],
    ["s11","高校②","Too Many Choices",149,3,0],
    ["k02","高校②","Is Local Food Always Better?",172,4,0],
    ["k01","高校②","The Hidden Value of Boredom",196,4,0],
    ["k03","高校②","Why We Forget, and How to Remember",214,4,0],
    ["x04","高校②","Why Smart People Believe False Information",253,5,1],
    ["x05","高校②","Farms on City Rooftops",362,6,1]
  ];   // 長文のサンプル [番号, レベル, 題, 語数, 問題の数, じっくり]
  const MATH_OUT = ["T1G-1-1","T1G-1-2","T1G-1-3","T1G-2-2","T1G-3-4","T2A-4-5"];   // 数学の対象外の節
  const MATH_PROOF = [
    ["T3L-1-3",[["L13a","√2 は無理数（背理法）"],["L13b","n² が偶数なら n は偶数（対偶）"],["L13c","n² が3の倍数なら n は3の倍数（対偶）"]]],
    ["T3L-4-2",[["L42a","a + b + c = 0 のときの等式"],["L42b","比例式の等式"],["L42c","恒等式の証明"]]],
    ["T3L-4-3",[["L43a","a² + b² ≧ 2ab"],["L43b","a + 4/a ≧ 4（相加平均と相乗平均）"],["L43c","x² + y² ≧ 2(x + y) − 2"]]],
    ["T4-4-7",[["X47a","1 + 3 + … + (2n − 1) = n²"],["X47b","4ⁿ − 1 は 3 の倍数"],["X47c","n ≧ 5 のとき 2ⁿ > n²"]]]
  ];   // 証明を書く題 [節, [[題の番号, 題]]]
  // </名前の表>

  // ---------------------------------------------------------------- 記録を集める（読むだけ）
  // val … { キー: 値 }。キーは各アプリの localStorage と同じ名前（穴埋めは 'an:stats' 'an:questions' 'an:studylog'）
  const readLS = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  async function localVal() {
    const v = {};
    for (const k of [E + 'history', E + 'words', E + 'stats', E + 'sort', E + 'deck', E + 'grammar', C + 'history', C + 'passages', C + 'rec', C + 'unknown', C + 'wrong', MA + 'sec', MA + 'history', MA + 'practice', CP + 'features']) v[k] = readLS(k);
    for (const [id] of KITS) for (const k of ['sec', 'items', 'history', 'settings']) v[KP(id) + k] = readLS(KP(id) + k);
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
  const VQ = { 'math_units.js': '2026.12.22', 'rika_pack.js': '1.3.0', 'nagare.js': '1.9.0', 'nagare/index.js': '2026.12.26e', 'shakai_more.js': '1.2.0' };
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
    const tot = blank(), books = new Map(), newBy = {}, stage = [0, 0, 0, 0, 0, 0, 0], all = { a: 0, c: 0 };   // stage：自由練習の段階（まだ・1日後…30日後・卒業）
    const inDays = new Set(dayList);
    for (const w of words) {
      const id = idOf(w), so = obj(sw[id]), de = obj(dw[id]), sa = obj(stats[id]);
      const st = { sorted: !!so, m: so && so.r === 'k' ? 'k' : de && de.s === 'p' ? 'p' : sa && sa.grad === true ? 'g' : '', seen: !!(so || (de && (n0(de.ok) + n0(de.ng) > 0 || de.s)) || (sa && sa.seen === true)) };
      add(tot, st);
      if (sa && sa.seen === true) { stage[sa.grad === true ? 6 : Math.min(Math.max(n0(sa.stage), 1), 5)]++; all.a += n0(sa.attempts); all.c += Math.min(n0(sa.correct), n0(sa.attempts)); } else stage[0]++;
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
    return { tot, books: bl, days, period, has, stage, all };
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
    const subj = ['J', 'W', 'G', 'S', 'P', 'E', 'K', 'R'].map(s => {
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

  // ---------------------------------------------------------------- 息子の画面で見られる進み具合（v1.5.0。読むだけ）
  const str = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n || 80) : '';
  /** 英文法（英語の土台の「📘 文法」と同じ数え方）：項目ごとの 解説・問題・精読・定着、復習中の問題 */
  function gramProgress(val, dayList, t) {
    const g = obj(val[E + 'grammar']) || {}, items = obj(g.items) || {}, q = obj(g.q) || {}, tn = numOfKey(t);
    const mine = (Array.isArray(g.user) ? g.user : []).filter(x => obj(x) && typeof x.id === 'string').map(x => [x.id, str(x.level, 40) || '自分の教材', str(x.title) || x.id, Array.isArray(x.questions) ? x.questions.length : 0]);
    const list = GRAM.concat(mine).map(([id, level, title, qn]) => {
      const s = obj(items[id]) || {}, o = { id, level, title, qn, read: s.read === true, done: s.done === true, parsed: s.parsed === true, fixed: s.fixed === true, best: s.best == null ? null : n0(s.best), last: s.last == null ? null : n0(s.last), a: 0, c: 0, review: 0, due: 0, week: 0 };
      for (let i = 1; i <= qn; i++) {
        const x = obj(q[`${id}-${i}`]); if (!x) continue;
        o.a += n0(x.attempts); o.c += Math.min(n0(x.correct), n0(x.attempts));
        if (x.seen === true && x.grad !== true && typeof x.due === 'number') { o.review++; if (x.due <= tn) o.due++; else if (x.due <= tn + 7) o.week++; }
      }
      o.st = o.fixed ? 'fix' : o.done ? 'ok' : o.read ? 'read' : o.a || o.parsed ? 'part' : 'todo';
      return o;
    });
    const by = {}; list.forEach(o => { by[o.id] = o; });
    // 息子が選んでいる「学ぶ順番」（標準・英検の級ごと・自分のコース）
    const own = (Array.isArray(g.courses) ? g.courses : []).find(c => obj(c) && c.id === g.course && Array.isArray(c.units));
    const std = [...new Set(list.map(o => o.level))].map(l => [l, list.filter(o => o.level === l).map(o => o.id)]);
    const src = own ? own.units.filter(obj).map(u => [str(u.name, 40) || '単元', Array.isArray(u.items) ? u.items : []]) : g.course === 'eiken' ? EIKEN_ORDER : std;
    const seen = new Set(), units = src.map(([name, ids]) => ({ name, items: [...new Set(ids)].map(id => by[id]).filter(Boolean) })).filter(u => u.items.length);
    units.forEach(u => u.items.forEach(o => seen.add(o.id)));
    const rest = list.filter(o => !seen.has(o.id)); if (rest.length) units.push({ name: 'この順番に入っていない項目', items: rest, rest: true });
    const eh = obj(val[E + 'history']) || {}, period = { gs: 0, gr: 0, gc: 0 };
    for (const k of dayList) { const e = obj(eh[k]); if (e) for (const f of ['gs', 'gr', 'gc']) period[f] += n0(e[f]); }
    const cnt = f => list.filter(f).length, sum = f => list.reduce((a, o) => a + o[f], 0), nx = units.flatMap(u => u.items).find(o => !o.done);
    const done = cnt(o => o.done), a = sum('a');
    return { n: list.length, done, readOnly: cnt(o => o.read && !o.done), read: cnt(o => o.read), parsed: cnt(o => o.parsed), fixed: cnt(o => o.fixed), a, c: sum('c'), review: sum('review'), dueToday: sum('due'), dueWeek: sum('week'),
      next: nx ? nx.title : '', nextLevel: nx ? nx.level : '', course: own ? str(own.name, 40) : g.course === 'eiken' ? '英検の級ごと（目安）' : '', units, period, used: a > 0 || cnt(o => o.st !== 'todo') > 0 };
  }

  /** 英語の長文：本文ごとの 読んだ回数・速さ・内容問題・区切り、マイ単語帳、テスト前で間違えた問題 */
  const LEVELS = ['入門', '中1', '中2', '中3', '高校①', '高校②'], CARD_DONE = 3;
  function readProgress(val, dayList, t) {
    const rec = obj(val[C + 'rec']) || {}, inDays = new Set(dayList);
    const wc = en => (String(en || '').match(/[A-Za-z0-9]+(?:['’][A-Za-z]+)*/g) || []).length;
    const mk = (id, title, words, qn, long) => {
      const r = obj(rec[id]) || {}, reads = (Array.isArray(r.reads) ? r.reads : []).filter(x => obj(x) && isFinite(x.wpm) && isFinite(x.d)), q = obj(r.q);
      return { id, title, words, qn, long: !!long, done: r.done === true, reads: reads.map(x => ({ d: Math.floor(x.d), wpm: Math.round(x.wpm), again: x.again === true })), best: reads.length ? Math.round(Math.max(...reads.map(x => x.wpm))) : 0, q: q ? { best: n0(q.best), n: qn || n0(q.n) } : null, cut: Math.min(100, n0(r.cut)), last: n0(r.last) };
    };
    const groups = [], user = (Array.isArray(val[C + 'passages']) ? val[C + 'passages'] : []).filter(p => obj(p) && typeof p.id === 'string');
    const gm = new Map();
    for (const p of user) { const k = (str(p.book, 40) || '自分の教材') + ' ／ ' + (str(p.unit, 40) || '単元なし'); if (!gm.has(k)) gm.set(k, []); gm.get(k).push(mk(p.id, str(p.title) || '本文', wc(p.en), Array.isArray(p.questions) ? p.questions.length : 0)); }
    for (const k of [...gm.keys()].sort(natCmp)) groups.push({ name: k, items: gm.get(k), mine: true });
    for (const lv of LEVELS) groups.push({ name: 'サンプル長文 ' + lv, items: READ.filter(x => x[1] === lv).map(x => mk(x[0], x[2], x[3], x[4], x[5])) });
    const all = groups.flatMap(g => g.items), known = new Set(all.map(x => x.id));
    const gone = Object.keys(rec).filter(id => !known.has(id)).map(id => mk(id, '（削除した本文）', 0, 0));
    const hist = all.concat(gone).flatMap(p => p.reads.map(x => Object.assign({ title: p.title }, x))).sort((a, b) => b.d - a.d);
    const avg = l => l.length ? Math.round(l.reduce((a, x) => a + x.wpm, 0) / l.length) : 0;
    const ch = obj(val[C + 'history']) || {}, tot = { t: 0, r: 0, q: 0, qc: 0 }, period = { r: 0, q: 0, qc: 0 };
    for (const [k, e] of Object.entries(ch)) if (RE.test(k) && obj(e)) { tot.t += n0(e.t); tot.r += n0(e.r); tot.q += n0(e.q); tot.qc += n0(e.qc); if (inDays.has(k)) { period.r += n0(e.r); period.q += n0(e.q); period.qc += n0(e.qc); } }
    period.wpm = avg(hist.filter(x => inDays.has(keyOfNum(x.d))));
    const qs = all.filter(p => p.q && p.q.n), unk = (Array.isArray(val[C + 'unknown']) ? val[C + 'unknown'] : []).filter(u => obj(u) && typeof u.word === 'string')
      .map(u => ({ w: str(u.word, 60), ja: (Array.isArray(u.meanings) ? u.meanings : []).map(m => str(m && m.ja, 40)).filter(Boolean).join('／'), title: str(u.title), ok: n0(u.ok) >= CARD_DONE, d: n0(u.d) })).sort((a, b) => b.d - a.d);
    const wrong = Object.keys(obj(val[C + 'wrong']) || {}).length;
    return { n: all.length, done: all.filter(p => p.done).length, groups, hist, wpm5: avg(hist.slice(0, 5)), tot, period, q: { c: qs.reduce((a, p) => a + Math.min(p.q.best, p.q.n), 0), n: qs.reduce((a, p) => a + p.q.n, 0) }, unk, wrong, used: hist.length > 0 || tot.t > 0 || unk.length > 0 || all.some(p => p.done || p.q) };
  }

  // 節・単元の記録（数学・理科・国語・社会は同じ形）
  function unitRec(e, t) {
    e = obj(e); if (!e) return { st: 'todo' };
    const due = typeof e.due === 'string' && RE.test(e.due) ? e.due : '';
    return { st: e.s === 'ok' ? 'ok' : e.s === 'review' ? 'review' : 'todo', r: str(e.r, 12), n: n0(e.n), c: Math.min(n0(e.c), n0(e.n)), last: msOf(e.last), due, now: !!due && due <= t };
  }
  const tally = l => { const o = { n: 0, ok: 0, review: 0, todo: 0, out: 0 }; for (const x of l) { if (x.st === 'out') { o.out++; continue; } o.n++; o[x.st]++; } return o; };
  const recent = l => l.filter(x => x.last).sort((a, b) => b.last - a.last).slice(0, 3);
  function mathProgress(val, t) {
    const MU = window.MATH_UNITS; if (!MU || !Array.isArray(MU.units)) return null;
    const sec = obj(val[MA + 'sec']) || {}, pr = obj(val[MA + 'practice']) || {}, pu = obj(pr.units) || {}, out = new Set(MATH_OUT), pf = new Map(MATH_PROOF);
    const list = MU.units.filter(u => u && u.id).slice().sort((a, b) => a.taikei_order - b.taikei_order).map(u => {
      const o = Object.assign({ id: u.id, book: u.book, field: u.field, ch: `第${String(u.chapter).replace(/[^0-9]/g, '')}章 ${u.chapter_title}`, name: `${String(u.chapter).replace(/[^0-9]/g, '')}-${u.no} ${u.title}` }, unitRec(sec[u.id], t));
      if (out.has(u.id)) o.st = 'out';
      const p = obj(pu[u.id]); if (p && n0(p.attempts)) o.more = { a: n0(p.attempts), lv: n0(p.level) };
      if (pf.has(u.id)) { const rp = obj((obj(sec[u.id]) || {}).pf) || {}; o.proof = pf.get(u.id).map(([id, title]) => { const x = Array.isArray(rp[id]) ? rp[id] : null; return { title, best: x ? Math.max(n0(x[4]), n0(x[0])) : null, max: x ? n0(x[1]) : 0 }; }); }
      return o;
    });
    const books = (MU.book_order || []).map(b => { const us = list.filter(u => u.book === b); return Object.assign({ id: b, name: (MU.books && MU.books[b]) || b, units: us }, tally(us)); }).filter(b => b.units.length);
    const fields = (MU.fields || []).map(f => Object.assign({ name: f }, tally(list.filter(u => u.field === f))));
    return Object.assign({ books, fields, recent: recent(list), used: list.some(u => u.last || u.st === 'ok' || u.st === 'review') }, tally(list));
  }
  /** 理科・国語・社会：トレーナーのホームと同じ「タブ → 単元」。オンになっている機能のタブと、記録のあるタブだけ */
  function kitProgress(id, val, t) {
    const P = { rika: window.RIKA_PACK, kokugo: window.KOKUGO_PACK, shakai: window.SHAKAI_PACK }[id], N = window.Nagare;
    if (!P || !Array.isArray(P.groups)) return null;
    const sec = obj(val[KP(id) + 'sec']) || {}, f = obj(val[CP + 'features']), on = f && obj(f.on), set = obj(val[KP(id) + 'settings']) || {}, chu = !['ko', 'nan'].includes(set.nview);
    let gs = P.groups.filter(g => g.feature !== 'nagare');
    try { if (N && N.groupsFor) gs = gs.concat(N.groupsFor(id)); } catch (e) { /* 用語の表が無ければ、もとの単元だけ */ }
    const groups = gs.map((g, i) => {
      const topics = (g.topics || []).map(x => Object.assign({ id: x.id, name: x.name }, unitRec(sec[x.id], t))), has = topics.some(x => x.last || x.st !== 'todo');
      const wrongView = g.feature === 'nagare' && /^n-(chu|ko)/.test(g.id) && (/^n-chu/.test(g.id) !== chu);
      return Object.assign({ id: g.id, i, cat: g.cat || '', ord: g.ord || 0, name: (g.cat && g.cat !== g.name ? g.cat + '・' : '') + g.name + (g.feature === 'nagare' && !/用語/.test(g.name) ? '（流れで覚える）' : ''), secs: Array.isArray(g.sections) ? g.sections : [], topics, show: has || !!(on && on[g.feature] === true && !wrongView) }, tally(topics));
    }).filter(g => g.show && g.topics.length);
    const cats = [...new Set(groups.map(g => g.cat))]; groups.sort((a, b) => cats.indexOf(a.cat) - cats.indexOf(b.cat) || a.ord - b.ord || a.i - b.i);
    const all = groups.flatMap(g => g.topics.map(x => Object.assign({ g: g.name }, x)));
    return Object.assign({ groups, recent: recent(all), used: all.some(x => x.last || x.st !== 'todo') }, tally(all));
  }

  /** 穴埋め：単元（問題セット）ごとの 定着・要復習・まだ と、1問ごとの記録、単元ごとの時間（この期間） */
  function anaProgress(val, dayList, t) {
    const raw = val['an:questions'], qs = Array.isArray(raw) ? raw : obj(raw) && Array.isArray(raw.questions) ? raw.questions : [], stats = obj(val['an:stats']) || {};
    const sets = new Map(), tot = { n: 0, mastered: 0, weak: 0, untried: 0, learn: 0, a: 0, c: 0 };
    const plain = q => str(String(q.title || '') || String(q.text || '').replace(/\[\[([^\]|]*)(\|[^\]]*)?\]\]/g, '（$1）'), 60);
    for (const q of qs) {
      if (!obj(q) || typeof q.id !== 'string' || /^sample\d+$/.test(q.id) || /^サンプル/.test(q.set || '')) continue;
      const s = obj(stats[q.id]) || {}, a = n0(s.attempts), c = Math.min(n0(s.correct), a);
      const st = !a ? 'untried' : n0(s.streak) >= 2 ? 'mastered' : s.lastPeek === true || s.lastResult === false || c / a < 0.7 ? 'weak' : 'learn';
      const name = str(q.set, 60) || '（単元名なし）', g = sets.get(name) || { name, n: 0, mastered: 0, weak: 0, untried: 0, learn: 0, a: 0, c: 0, qs: [] };
      for (const o of [g, tot]) { o.n++; o[st]++; o.a += a; o.c += c; }
      g.qs.push({ name: plain(q) || '（題名なし）', st, a, c, last: msOf(s.lastAt), due: typeof s.due === 'string' && RE.test(s.due) ? s.due : '' });
      sets.set(name, g);
    }
    // 教科（単元名の最初の空白まで）でまとめる。穴埋めの出題範囲と同じ
    const gm = new Map();
    for (const name of [...sets.keys()].sort(natCmp)) { const m = name.match(/^(\S+)[ \u3000]+\S/), k = m ? m[1] : 'その他', g = gm.get(k) || { name: k, n: 0, mastered: 0, weak: 0, untried: 0, learn: 0, sets: [] }; const x = sets.get(name); g.sets.push(x); for (const f of ['n', 'mastered', 'weak', 'untried', 'learn']) g[f] += x[f]; gm.set(k, g); }
    const lg = obj(obj(val['an:studylog']) && val['an:studylog'].days) || {}, time = new Map();
    for (const k of dayList) { const u = obj(obj(lg[k]) && lg[k].u); if (u) for (const [name, v] of Object.entries(u)) if (Array.isArray(v)) { const x = time.get(name) || { name: str(name, 60), t: 0, n: 0 }; x.t += n0(v[0]); x.n += n0(v[1]); time.set(name, x); } }
    return Object.assign(tot, { groups: [...gm.values()], time: [...time.values()].filter(x => x.t >= 30 || x.n).sort((a, b) => b.t - a.t), used: tot.a > 0, known: tot.n > 0 });
  }

  /** 今日（朝3時から）の合計・教科ごと・やったこと。続けた日数はホームと同じ数え方 */
  function dayOf(val, H, t) {
    const at = k => SUBJ.reduce((o, s) => { const d = (H[s.id] || {})[k]; if (d) { o.t += d.t; o.a += d.a; } return o; }, { t: 0, a: 0 }), on = k => { const x = at(k); return x.t >= 60 || x.a > 0; };
    const parts = SUBJ.map(s => { const d = (H[s.id] || {})[t] || { t: 0, a: 0, c: null }; return { id: s.id, label: s.label, color: s.color, t: d.t, a: d.a, rate: rate(d.c, d.a) }; }).filter(p => p.t || p.a);
    let k = on(t) ? t : addDays(t, -1), streak = 0; while (streak < 3650 && on(k)) { streak++; k = addDays(k, -1); }
    let week = 0; for (let i = 0; i < 7; i++) week += at(addDays(t, -i)).t;
    const hd = (key, f) => { const h = obj(val[key]) || {}, e = obj((f ? obj(h[f]) || {} : h)[t]); return e || {}; };
    const e = hd(E + 'history'), did = [], push = (n, s) => { if (n) did.push(s); };
    push(n0(hd(E + 'sort', 'days').n), `仕分け ${n0(hd(E + 'sort', 'days').n)}語`); push(n0(hd(E + 'deck', 'days').n), `今日の100語 ${n0(hd(E + 'deck', 'days').n)}回答`); push(n0(e.n), `自由練習 ${n0(e.n)}語`);
    push(n0(e.gs), `文法 ${n0(e.gs)}段階`); push(n0(e.gr), `文法の復習 ${n0(e.gr)}問`); push(n0(e.gc), `文法の定着確認 ${n0(e.gc)}回`); push(n0(hd(C + 'history').r), `長文 ${n0(hd(C + 'history').r)}回`);
    return Object.assign(at(t), { k: t, parts, did, streak, week, yday: at(addDays(t, -1)).t });
  }
  /** 続けた日（12週間。日曜はじまり） */
  function calOf(H, t) {
    const tn = numOfKey(t), start = tn - new Date(tn * 864e5).getUTCDay() - 77, out = [];
    for (let d = start; d < start + 84; d++) { const k = keyOfNum(d), x = SUBJ.reduce((o, s) => { const e = (H[s.id] || {})[k]; if (e) { o.t += e.t; o.a += e.a; } return o; }, { t: 0, a: 0 }); out.push({ k, t: x.t, a: x.a, future: d > tn }); }
    return out;
  }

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
        list.push({ id, name: nameOf(id) || id, r: typeof e.r === 'string' ? e.r.slice(0, 12) : '', last: msOf(e.last), due });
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
    const prog = { words: wordProgress(val, dayList, t), kotan: kotanProgress(val), nagare: nagareProgress(val), gram: gramProgress(val, dayList, t), read: readProgress(val, dayList, t), math: mathProgress(val, t), ana: anaProgress(val, dayList, t) };
    for (const [id] of KITS) prog[id] = kitProgress(id, val, t);
    return { from, to, today: t, nDays: dayList.length, active: perDay.filter(d => d.active).length, tot: { t: tot.t, a: tot.a, rate: rate(tot.c, tot.ca), ca: tot.ca }, subj, perDay, stuck, prog, day: dayOf(val, H, t), cal: calOf(H, t), prev: { from: pFrom, to: pTo } };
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
    { const d = r.day; L.push(`今日（${md(r.today)}）: ${fmt(d.t)}${d.parts.length ? `（${d.parts.map(p => `${p.label} ${fmt(p.t)}`).join('・')}）` : ''}　続けた日数: ${d.streak}日`); }
    L.push('教科ごと:');
    for (const s of r.subj) if (s.t || s.a) L.push(`- ${s.label}: ${s.days}日・${fmt(s.t)}・${s.a}問${s.rate != null ? `・正答率${s.rate}%` : ''}`);
    const st = r.stuck;
    const lines = [];
    if (st.math.list.length) lines.push(`- 数学（要復習 ${st.math.plan.review}節）: ${st.math.list.slice(0, 5).map(x => x.name).join('／')}`);
    for (const [id, lab] of KITS) if (st[id].list.length) lines.push(`- ${lab}（要復習 ${st[id].plan.review}単元）: ${st[id].list.slice(0, 5).map(x => x.name).join('／')}`);
    if (st.anaume.sets.length) lines.push(`- 穴埋め（要復習 ${st.anaume.plan.review}問）: ${st.anaume.sets.slice(0, 4).map(x => `${x.set} ${x.n}問`).join('／')}`);
    if (st.eigo.words.length) lines.push(`- 英単語（この期間に間違えた）: ${st.eigo.words.slice(0, 6).map(w => w.en).join(', ')}`);
    L.push('つまずいているところ:');
    L.push(lines.length ? lines.join('\n') : '- （とくになし）');
    const P = r.prog || {};
    if (P.words) { const w = P.words.tot, d = P.words.period;
      L.push(`英単語（英語の土台）: 登録 ${w.n}語のうち覚えた ${w.known + w.pass + w.grad}語（仕分けで知ってる ${w.known}・100語で合格 ${w.pass}・自由練習で卒業 ${w.grad}）・学習中 ${w.learn}・まだ ${w.todo}`);
      L.push(`英単語のこの期間: 仕分け ${d.sort}語・今日の100語 ${d.deck}回答・自由練習 ${d.free}語・新しく覚えた ${d.got}語`); }
    if (P.gram && P.gram.used) { const g = P.gram; L.push(`英文法: ${g.n}項目のうち終えた ${g.done}・解説だけ読んだ ${g.readOnly}・定着 ${g.fixed}${g.next ? `／次は「${g.next}」` : ''}${g.review ? `／間違えて復習中 ${g.review}問` : ''}`); }
    if (P.read && P.read.used) { const c = P.read; L.push(`英語の長文: 読み終えた ${c.done}本（全部で ${c.n}本）・この期間に ${c.period.r}回${c.wpm5 ? `・最近5回の速さ 1分に${c.wpm5}語` : ''}${c.q.n ? `・内容問題 ${rate(c.q.c, c.q.n)}%` : ''}`); }
    if (P.math && P.math.used) { const m = P.math; L.push(`数学: ${m.n}節のうち OK ${m.ok}・復習 ${m.review}・まだ ${m.todo}`); }
    for (const [id, lab] of KITS) if (P[id] && P[id].used) L.push(`${lab}の単元: ${P[id].n}単元のうち OK ${P[id].ok}・復習 ${P[id].review}・まだ ${P[id].todo}`);
    if (P.ana && P.ana.used) L.push(`穴埋め: ${P.ana.n}問のうち定着 ${P.ana.mastered}・要復習 ${P.ana.weak}・まだ ${P.ana.untried}`);
    if (P.kotan) L.push(`古典単語315: 出た ${P.kotan.tot.seen}語・覚えた ${P.kotan.tot.ok}語`);
    if (P.nagare && P.nagare.used) for (const x of P.nagare.subj) { const a = lvSum(x, ['A']), c = lvSum(x, ['A', 'B', 'C']); if (c[1]) L.push(`${x.name}の用語: ${a[0] ? `中学の語 ${a[0]}語のうち覚えた ${a[2]}・` : ''}難関まで ${c[0]}語のうち覚えた ${c[2]}（出た ${c[1]}）`); }
    const due = [['英文法', P.gram ? P.gram.dueToday : 0, '問'], ['数学', st.math.plan.today, '節'], ...KITS.map(([id, lab]) => [lab, st[id].plan.today, '単元']), ['穴埋め', st.anaume.plan.today, '問']].filter(x => x[1] > 0);
    L.push(`今日の復習の予定: ${due.length ? due.map(x => `${x[0]} ${x[1]}${x[2]}`).join('、') : 'なし'}`);
    return L.join('\n');
  }

  // ---------------------------------------------------------------- 画面
  const CSS = `
  .par-tbl{width:100%;border-collapse:collapse;font-size:13px;color:#e2e8f0}
  .par-tbl th{font-size:11px;color:#94a3b8;font-weight:700;text-align:right;padding:4px 6px;border-bottom:1px solid #334155;white-space:nowrap}
  .par-tbl th:first-child,.par-tbl td:first-child{text-align:left}
  .par-tbl td{padding:6px;text-align:right;border-bottom:1px solid rgba(51,65,85,.6);white-space:nowrap}
  .par-tbl tr.zero td{color:#8595ab}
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
  details.par-d.nb>summary{grid-template-columns:minmax(0,1fr) auto!important}details.par-d.nb>summary .nm{grid-column:1!important}
  .par-head{margin-bottom:6px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
  .par-head>.hub-h{flex:1;min-width:0}
  .par-hide{flex:none;min-height:32px;padding:2px 12px;border-radius:99px;border:1px solid #475569;background:transparent;color:#cbd5e1;font-size:12px;font-weight:700;cursor:pointer}
  .par-big{font-size:36px;font-weight:900;color:#fff;line-height:1.15}
  .par-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .par-chips>span{border:1px solid #334155;background:#1e293b;border-radius:99px;padding:3px 10px;font-size:12px;color:#cbd5e1}
  .par-chips b{color:#fff}
  .par-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:2px 12px;margin-top:8px}
  .par-pick label{display:flex;align-items:center;gap:8px;min-height:40px;font-size:14px;color:#e2e8f0;cursor:pointer}
  .par-pick input{width:22px;height:22px;flex:none}
  .par-pick .no{color:#94a3b8}
  .par-chip{display:inline-block;box-sizing:border-box;min-width:5em;text-align:center;font-size:11px;font-weight:800;border-radius:99px;padding:1px 6px;background:#334155;color:#cbd5e1}
  .par-chip.ok{background:#14532d;color:#bbf7d0}.par-chip.fix{background:#164e63;color:#a5f3fc}.par-chip.review{background:#78350f;color:#fde68a}.par-chip.read{background:#1e3a8a;color:#bfdbfe}
  .par-r{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 8px;align-items:start;font-size:13px;color:#e2e8f0;padding:5px 0 5px 14px;border-top:1px solid rgba(51,65,85,.35)}
  .par-r .s{font-size:12px;color:#94a3b8}
  .par-r .s b{color:#fde68a}
  .par-ch{font-size:12px;font-weight:800;color:#93c5fd;margin:8px 0 2px 14px}
  .par-in{margin-left:12px}
  .hub-grid.par-g3{grid-template-columns:repeat(3,minmax(0,1fr))}
  .par-cal{display:grid;grid-template-rows:repeat(7,1fr);grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:3px;max-width:440px}
  .par-cal>button{aspect-ratio:1;border-radius:4px;border:0;padding:0;background:#1e293b;min-width:0}
  .par-cal>button.f{visibility:hidden}.par-cal>button.t{outline:2px solid #fde68a;outline-offset:-1px}
  .par-c1{background:#164e63!important}.par-c2{background:#0e7490!important}.par-c3{background:#22d3ee!important}
  .par-sel{min-height:40px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#f1f5f9;padding:4px 8px;font-size:16px;max-width:100%}
  @media (max-width:640px){
    details.par-d>summary,.par-u{grid-template-columns:minmax(0,1fr) auto}
    details.par-d>summary .nm,.par-u .nm{grid-column:1/-1;white-space:normal}
    details.par-d>summary .ct,.par-u .ct{white-space:normal}
    .par-tbl th,.par-tbl td{padding-left:4px;padding-right:4px}
  }
  `;
  const st = { src: 'me', kind: '7d', son: null, sonErr: '', busy: false, out: '', pick: false, val: null, wl: { book: '', state: 'all', q: '' } };
  const $ = id => document.getElementById(id);
  // この端末だけの設定（同期しない）：合言葉・見る記録・期間・隠した項目・開いた一覧。前の版の設定（code と src だけ）もそのまま読める
  const KINDS = [['7d', 'この7日'], ['month', '今月'], ['lastMonth', '先月'], ['30d', '30日']];
  const strs = (a, n) => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && x.length < 120))].slice(0, n) : [];
  function conf() {
    const c = obj(readLS(LKEY)) || {};
    return { code: typeof c.code === 'string' ? c.code : '', src: c.src === 'son' ? 'son' : 'me', kind: KINDS.some(k => k[0] === c.kind) ? c.kind : '7d', hide: strs(c.hide, 60).filter(id => SECS.some(x => x[0] === id)), open: strs(c.open, 200) };
  }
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
  // v1.5.0 画面の項目（この順にならぶ。隠した項目は conf().hide に番号で覚える）
  const SECS = [['today', '今日の勉強'], ['sum', '期間のまとめ'], ['subj', '教科ごと'], ['gram', '英文法'], ['words', '英単語'], ['wdays', '英単語の日ごとの量'], ['wlist', '英単語の一覧'], ['read', '英語の長文'], ['math', '数学'], ['rika', '理科'], ['kokugo', '国語'], ['shakai', '社会'], ['terms', '覚える用語'], ['ana', '穴埋め'], ['days', '日ごと'], ['cal', '続けた日'], ['stuck', 'つまずき'], ['plan', '復習の予定'], ['copy', 'まとめをコピー']];
  const secName = id => (SECS.find(x => x[0] === id) || [id, id])[1];
  let LAZY = {};
  const num = n => n.toLocaleString('ja-JP');
  const mdOf = ms => new Date(ms).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
  /** 1項目のカード（右上に「隠す」） */
  const cardOf = (id, title, html, style) => `<section class="hub-card" data-sec="${id}"${style ? ` style="${style}"` : ''}><div class="par-head"><p class="hub-h">${title}</p><button type="button" class="par-hide" data-h="${id}" aria-label="${esc(secName(id))}を隠す">隠す</button></div>${html}</section>`;
  const CHIP = { ok: 'OK', review: '復習', todo: 'まだ', out: '対象外', fix: '定着', read: '解説まで', part: '途中' };
  const chip = (st, label) => `<span class="par-chip ${st}">${label || CHIP[st] || st}</span>`;
  /** 開け閉めする一覧。k は覚えておくための名前、body は文字か関数（関数は開いた時に作る） */
  function fold(k, name, bar, ct, body) {
    if (typeof body === 'function') { LAZY[k] = body; body = '<div class="par-lz"></div>'; }
    return `<details class="par-d${bar ? '' : ' nb'}" data-k="${esc(k)}"><summary><span class="nm">${esc(name)}</span>${bar || ''}<span class="ct">${ct}</span></summary>${body}</details>`;
  }
  const tile = (l, n, u, s) => `<div class="hub-card"><div class="hub-lbl">${l}</div><div class="hub-num">${n}<span class="text-sm">${u}</span></div>${s ? `<div class="hub-sub">${s}</div>` : ''}</div>`;
  const tiles = l => `<div class="hub-grid" style="margin:6px 0">${l.join('')}</div>`;
  const bar3 = (a, b, n, label) => `<span class="par-pg" role="img" aria-label="${esc(label)}"><span class="par-k" style="width:${pct(a, n)}%"></span><span class="par-l" style="width:${pct(b, n)}%"></span></span>`;
  const row = (c, name, sub) => `<div class="par-r">${c}<div>${esc(name)}${sub ? `<div class="s">${sub}</div>` : ''}</div></div>`;
  const LEG_OK = '<div class="par-leg"><span><i class="par-k"></i>OK</span><span><i class="par-l"></i>復習</span><span><i class="par-o"></i>まだ</span></div>';

  function todayHTML(r) {
    const d = r.day;
    return cardOf('today', `⏱ 今日の勉強 <span class="hub-note">${esc(md(d.k))}（朝3時から）</span>`, `
      <div class="hub-row" style="align-items:flex-end;gap:6px 16px"><span class="par-big">${fmt(d.t)}</span><span style="font-size:14px;color:#e2e8f0">${num(d.a)}問</span>${d.streak ? `<span style="font-size:14px;font-weight:800;color:#fcd34d">🔥 ${d.streak}日連続</span>` : ''}</div>
      ${d.parts.length ? `<div class="par-chips">${d.parts.map(p => `<span><i class="par-dot" style="background:${p.color}"></i>${esc(p.label)} <b>${fmt(p.t)}</b>${p.a ? `・${num(p.a)}問` : ''}${p.rate != null ? `・${p.rate}%` : ''}</span>`).join('')}</div>` : '<p class="hub-note" style="margin-top:6px">今日の記録はまだありません。</p>'}
      ${d.did.length ? `<p class="hub-note" style="margin-top:8px">英語でやったこと：${d.did.map(esc).join('・')}</p>` : ''}
      <p class="hub-note" style="margin-top:4px">昨日 ${fmt(d.yday)}・この7日の合計 ${fmt(d.week)}</p>`);
  }
  function gramHTML(r) {
    const G = r.prog.gram; if (!G || !G.used) return '';
    const sub = o => { const l = [];
      if (o.done) l.push(`問題 前回${o.last == null ? '—' : o.last + '%'}・最高${o.best == null ? '—' : o.best + '%'}`); else if (o.read) l.push('解説を読んだ・問題はまだ');
      if (o.a) l.push(`通算 ${rate(o.c, o.a)}%（${o.c}/${o.a}）`); if (o.parsed) l.push('精読 済み'); if (o.review) l.push(`<b>復習中 ${o.review}問${o.due ? `（今日 ${o.due}問）` : ''}</b>`); return l.join('・'); };
    const name = o => o.st === 'fix' || o.st === 'ok' || o.st === 'read' || o.st === 'part' ? chip(o.st, o.st === 'ok' ? '終えた' : '') : chip('todo');
    return cardOf('gram', '📘 英文法（英語の土台）の進み具合', `
      ${tiles([tile('終えた項目', G.done, `/${G.n}`, `うち定着 ${G.fixed}`), tile('解説だけ読んだ', G.readOnly, '項目', `解説を読んだ ${G.read}・精読 ${G.parsed}`), tile('問題の正答率', G.a ? rate(G.c, G.a) : '—', G.a ? '%' : '', G.a ? `${G.c}/${G.a}（通算）` : ''), tile('間違えて復習中', G.review, '問', G.dueToday ? `今日の復習 ${G.dueToday}問` : '今日の復習はなし')])}
      <div class="par-li">・この期間（${r.nDays}日）：進めた段階 <b>${G.period.gs}</b>・復習 <b>${G.period.gr}</b>問・定着の確認 <b>${G.period.gc}</b>回</div>
      ${G.next ? `<div class="par-li">・次の項目：<b>${esc(G.next)}</b><span class="s">（${esc(G.nextLevel)}）</span></div>` : '<div class="par-li">・全部の項目を終えました 🎉</div>'}
      ${G.course ? `<div class="par-li">・学ぶ順番：${esc(G.course)}</div>` : ''}
      <div class="par-leg" style="margin-top:8px"><span><i class="par-k"></i>終えた</span><span><i class="par-g"></i>解説だけ読んだ</span><span><i class="par-o"></i>まだ</span></div>
      ${G.units.map(u => { const n = u.items.length, a = u.items.filter(o => o.done).length, b = u.items.filter(o => o.read && !o.done).length;
        return fold('gram:' + u.name, u.name, `<span class="par-pg" role="img" aria-label="終えた ${a}・解説だけ ${b}・全部 ${n}"><span class="par-k" style="width:${pct(a, n)}%"></span><span class="par-g" style="width:${pct(b, n)}%"></span></span>`, `終えた <b>${a}</b> / ${n}項目`, u.items.map(o => row(name(o), o.title, sub(o))).join('')); }).join('')}
      <p class="hub-note">「終えた」は問題を最後まで解いた項目。「定着」は終えたあと、7日後と30日後の確認に合格した項目。</p>`);
  }
  const STAGE = ['まだ', '1日後', '3日後', '7日後', '14日後', '30日後', '卒業'], STAGE_C = ['#475569', '#fca5a5', '#fdba74', '#fde047', '#93c5fd', '#a5b4fc', '#22c55e'];
  function wordsHTML(r) {
    const W = r.prog.words; if (!W) return '';
    const t = W.tot, d = W.period, seen = W.stage.slice(1).reduce((a, x) => a + x, 0);
    const miss = [!W.has.sort && '仕分け', !W.has.deck && '今日の100語', !W.has.stats && '自由練習'].filter(Boolean);
    return cardOf('words', '🔤 英単語（英語の土台）の進み具合', `
        ${tiles([tile('登録している語', num(t.n), '語', `${W.books.length}冊（教材）`), tile('覚えた語', num(t.known + t.pass + t.grad), '語', `知ってる ${t.known}・100語で合格 ${t.pass}・卒業 ${t.grad}`), tile('学習中', num(t.learn), '語', '出たけれど、まだ覚えていない'), tile('仕分けした語', num(t.sorted), '語', `まだ出ていない語 ${num(t.todo)}`)])}
        <p class="par-h3">この期間（${r.nDays}日）にやった量</p>
        <div class="par-li">・🗂 仕分け <b>${d.sort}語</b>${d.sort ? `（知ってる ${d.sortK}）` : ''}　💯 今日の100語 <b>${d.deck}回答</b>${d.deck ? `（正解 ${rate(d.deckOk, d.deck)}%）` : ''}　🔁 自由練習 <b>${d.free}語</b>${d.free ? `（1回目で正解 ${rate(d.freeC, d.free)}%）` : ''}</div>
        <div class="par-li">・🎉 新しく覚えた語（100語の関門に合格）<b>${d.got}語</b>　単語をやった日 ${d.active}日</div>
        ${seen ? `<p class="par-h3">自由練習の段階（次に出る日）</p><span class="par-pg" role="img" aria-label="${esc(STAGE.map((n, i) => `${n} ${W.stage[i]}語`).slice(1).join('・'))}">${W.stage.map((n, i) => i && n ? `<span style="width:${pct(n, seen)}%;background:${STAGE_C[i]}"></span>` : '').join('')}</span>
        <div class="par-leg">${W.stage.map((n, i) => i ? `<span><i style="background:${STAGE_C[i]}"></i>${STAGE[i]} ${n}</span>` : '').join('')}${W.all.a ? `<span>通算の正答率 ${rate(W.all.c, W.all.a)}%</span>` : ''}</div>` : ''}
        <p class="par-h3">教材（単語帳・教科書）ごと</p>
        <div class="par-leg"><span><i class="par-k"></i>仕分けで知ってる</span><span><i class="par-p"></i>100語で合格</span><span><i class="par-g"></i>自由練習で卒業</span><span><i class="par-l"></i>学習中</span><span><i class="par-o"></i>まだ</span></div>
        ${W.books.map(b => fold('book:' + b.name, b.name, wbar(b), wct(b), b.units.map(u => `<div class="par-u"><span class="nm">${esc(u.name)}</span>${wbar(u)}<span class="ct">${wct(u)}${u.sorted ? `・仕分け ${u.sorted}` : ''}</span></div>`).join(''))).join('')}
        ${miss.length ? `<p class="hub-note">※ ${esc(miss.join('・'))}の記録が見つかりませんでした${st.src === 'son' ? '（息子の記録で出ないときは、この端末とホームの sync.js を新しくしてください）' : ''}。</p>` : ''}`);
  }
  function wdaysHTML(r) {
    const W = r.prog.words; if (!W) return '';
    return cardOf('wdays', '🔤 英単語の日ごとの量', `
        <div style="overflow-x:auto" data-scroll><table class="par-tbl"><thead><tr><th>日</th><th>仕分け</th><th>100語</th><th>自由練習</th><th>覚えた</th></tr></thead><tbody>
        ${W.days.slice().reverse().map(x => `<tr class="${x.sort || x.deck || x.free ? '' : 'zero'}"><td>${esc(md(x.k))}</td><td>${x.sort ? `${x.sort}語` : '—'}</td><td>${x.deck ? `${x.deck}回（${rate(x.deckOk, x.deck)}%）` : '—'}</td><td>${x.free ? `${x.free}語（${rate(x.freeC, x.free)}%）` : '—'}</td><td>${x.got ? `+${x.got}` : '—'}</td></tr>`).join('')}
        </tbody></table></div>
        <p class="hub-note">仕分け：その日に仕分けた語の数。100語：答えた回数と正解の割合。自由練習：その日に出た語の数と1回目で正解の割合。覚えた：その日に100語の関門に合格した語。</p>`);
  }
  // 英単語の一覧（検索・教材・状態でしぼる。100語まで）
  function wordRows(val) {
    const S = obj(val[E + 'stats']) || {}, so = obj((obj(val[E + 'sort']) || {}).words) || {}, de = obj((obj(val[E + 'deck']) || {}).words) || {}, f = st.wl, q = f.q.trim().toLowerCase();
    let l = (Array.isArray(val[E + 'words']) ? val[E + 'words'] : []).filter(w => obj(w) && typeof w.word === 'string').map(w => {
      const id = typeof w.id === 'string' && w.id ? w.id : w.word.trim().toLowerCase(), a = obj(S[id]) || {}, b = obj(de[id]) || {}, c = obj(so[id]);
      const state = c && c.r === 'k' ? 'k' : b.s === 'p' ? 'p' : a.seen === true && a.grad === true ? 'g' : c || a.seen === true || n0(b.ok) + n0(b.ng) || b.s ? 'l' : 'o';
      const ok = n0(a.correct) + n0(b.ok), ng = Math.max(0, n0(a.attempts) - n0(a.correct)) + n0(b.ng);
      return { w: w.word, ja: (Array.isArray(w.meanings) ? w.meanings : []).map(m => str(m && m.ja, 40)).filter(Boolean).slice(0, 2).join('／'), books: (Array.isArray(w.units) ? w.units : []).map(u => str(u && u.book, 60)), state, ok, ng, due: a.seen === true && a.grad !== true && typeof a.due === 'number' ? keyOfNum(a.due) : '' };
    });
    if (f.book) l = l.filter(w => w.books.includes(f.book));
    if (q) l = l.filter(w => w.w.toLowerCase().includes(q) || w.ja.includes(q));
    if (f.state === 'miss') l = l.filter(w => w.ng).sort((a, b) => b.ng - a.ng); else if (f.state === 'done') l = l.filter(w => 'kpg'.includes(w.state)); else if (f.state !== 'all') l = l.filter(w => w.state === f.state);
    const N = { k: ['ok', '知ってる'], p: ['ok', '合格'], g: ['ok', '卒業'], l: ['review', '学習中'], o: ['todo', 'まだ'] };
    return `${l.slice(0, 100).map(w => row(chip(...N[w.state]), w.w, [esc(w.ja), w.ok + w.ng ? `正解 ${w.ok}/${w.ok + w.ng}` : '', w.due ? `次は ${md(w.due)}` : ''].filter(Boolean).join('・'))).join('')}<p class="hub-note" style="margin-top:6px">${l.length > 100 ? `${num(l.length)}語のうち、はじめの100語です。教材や言葉でしぼれます。` : `${num(l.length)}語`}</p>`;
  }
  function wlistHTML(r) {
    const W = r.prog.words; if (!W) return '';
    if (st.wl.book && !W.books.some(b => b.name === st.wl.book)) st.wl.book = '';
    const ST = [['all', '全部'], ['miss', '間違いの多い順'], ['l', '学習中'], ['done', '覚えた'], ['o', 'まだ']];
    return cardOf('wlist', '🔎 英単語の一覧', fold('wlist', '1語ずつ見る', '', `${num(W.tot.n)}語`, `
      <div class="hub-row" style="margin:6px 0"><select id="par-wb" class="par-sel" aria-label="教材"><option value="">全部の教材</option>${W.books.map(b => `<option ${st.wl.book === b.name ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
      <select id="par-ws" class="par-sel" aria-label="状態">${ST.map(([k, n]) => `<option value="${k}" ${st.wl.state === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <input id="par-wq" class="par-sel" type="search" placeholder="単語・意味で探す" aria-label="単語・意味で探す" value="${esc(st.wl.q)}" style="flex:1;min-width:150px"></div><div id="par-wl"></div>`));
  }
  function readHTML(r) {
    const c = r.prog.read; if (!c || !c.used) return '';
    const sub = p => [p.reads.length ? `${p.reads.length}回読んだ・最高 1分に${p.best}語` : '', p.q && p.q.n ? `問題 ${Math.min(p.q.best, p.q.n)}/${p.q.n}` : '', p.cut ? `区切り ${p.cut}%` : '', p.last ? `最後 ${md(keyOfNum(p.last))}` : '', `${p.words}語の文${p.long ? '（じっくり長文）' : ''}`].filter(Boolean).join('・');
    const h = Math.floor(c.tot.t / 60);
    return cardOf('read', '📖 英語の長文の進み具合', `
      ${tiles([tile('読み終えた本文', c.done, `/${c.n}本`, `読んだ回数 ${c.tot.r}回・${h >= 60 ? `${Math.floor(h / 60)}時間${h % 60}分` : h + '分'}`), tile('読む速さ', c.wpm5 || '—', c.wpm5 ? '語/分' : '', '最近5回の平均'), tile('内容問題', c.q.n ? rate(c.q.c, c.q.n) : '—', c.q.n ? '%' : '', c.q.n ? `最高の点の合計 ${c.q.c}/${c.q.n}` : ''), tile('マイ単語帳', c.unk.length, '語', `覚えた ${c.unk.filter(u => u.ok).length}語`)])}
      <div class="par-li">・この期間（${r.nDays}日）：読んだ <b>${c.period.r}回</b>${c.period.wpm ? `・平均 1分に${c.period.wpm}語` : ''}・問題 <b>${c.period.q}問</b>${c.period.q ? `（正解 ${rate(c.period.qc, c.period.q)}%）` : ''}</div>
      ${c.wrong ? `<div class="par-li">・テスト前モードで間違えたまま：<b>${c.wrong}問</b></div>` : ''}
      <p class="par-h3">教材・レベルごと</p>
      ${c.groups.map(g => { const a = g.items.filter(p => p.done).length, b = g.items.filter(p => !p.done && (p.reads.length || p.q)).length, n = g.items.length;
        return fold('read:' + g.name, g.name, bar3(a, b, n, `読み終えた ${a}・途中 ${b}・全部 ${n}`), `読み終えた <b>${a}</b> / ${n}本`, () => g.items.map(p => row(p.done ? chip('ok', '済み') : p.reads.length || p.q ? chip('part') : chip('todo'), p.title, sub(p))).join('')); }).join('')}
      ${c.hist.length ? fold('read-speed', '⏱ 読む速さの記録（新しい順）', '', `${c.hist.length}回`, () => `<div class="par-in">${c.hist.slice(0, 40).map(x => `<div class="par-u"><span class="nm">${esc(md(keyOfNum(x.d)))} ${esc(x.title)}${x.again ? '（読み直し）' : ''}</span><span class="par-pg"><span class="par-g" style="width:${pct(x.wpm, Math.max(150, ...c.hist.map(y => y.wpm)))}%"></span></span><span class="ct">${x.wpm}語/分</span></div>`).join('')}</div>`) : ''}
      ${c.unk.length ? fold('read-unk', '📒 マイ単語帳（本文で入れた単語）', '', `${c.unk.length}語`, () => c.unk.slice(0, 200).map(u => row(u.ok ? chip('ok', '覚えた') : chip('todo'), u.w, [esc(u.ja) || '（意味なし）', esc(u.title)].filter(Boolean).join('・'))).join('')) : ''}`);
  }
  const unitSub = x => [x.r ? `前回 ${esc(x.r)}` : '', x.n ? `通算 ${rate(x.c, x.n)}%（${x.c}/${x.n}）` : '', x.last ? esc(mdOf(x.last)) : '', x.now ? '<b>今日復習</b>' : x.due ? `次は ${esc(md(x.due))}` : ''].filter(Boolean).join('・');
  const counts = (o, unit) => tiles([tile('OK', o.ok, `/${o.n}`, `${Math.round(pct(o.ok, o.n))}%`), tile('復習', o.review, unit, '間違えて、もう一度やるもの'), tile('まだ', o.todo, unit, 'まだ解いていない')]).replace('hub-grid"', 'hub-grid par-g3"');
  const recentHTML = l => l.length ? `<div class="par-li">・最近解いた所：${l.map(x => `${x.g ? esc(x.g) + ' ' : ''}<b>${esc(x.name)}</b> <span class="s">${esc(mdOf(x.last))}</span>`).join('、')}</div>` : '';
  const okCt = (o, unit) => `OK <b>${o.ok}</b> / ${o.n}${unit}${o.review ? `・復習 ${o.review}` : ''}`;
  function mathHTML(r) {
    const M = r.prog.math; if (!M || !M.used) return '';
    const rows = us => { let ch = ''; return us.map(u => { const hd = u.ch !== ch ? `<div class="par-ch">${esc(ch = u.ch)}</div>` : ''; const s = [u.st === 'out' ? '作図・証明だけの節' : unitSub(u), u.more ? `もっと練習 ${u.more.a}問${u.more.lv ? `・レベル${u.more.lv}` : ''}` : '', u.proof && u.proof.some(p => p.best != null) ? '証明：' + u.proof.filter(p => p.best != null).map(p => `${esc(p.title)} ${p.best}/${p.max}点`).join('、') : ''].filter(Boolean).join('・'); return hd + row(chip(u.st), u.name, s); }).join(''); };
    return cardOf('math', '📐 数学の進み具合', `${counts(M, '節')}${recentHTML(M.recent)}
      <p class="par-h3">分野ごと</p>${LEG_OK}${M.fields.map(f => `<div class="par-u"><span class="nm">${esc(f.name)}</span>${bar3(f.ok, f.review, f.n, okCt(f, '節').replace(/<[^>]+>/g, ''))}<span class="ct">${okCt(f, '節')}</span></div>`).join('')}
      <p class="par-h3">体系数学の巻ごと</p>${M.books.map(b => fold('math:' + b.id, b.name, bar3(b.ok, b.review, b.n, okCt(b, '節').replace(/<[^>]+>/g, '')), okCt(b, '節'), () => rows(b.units))).join('')}`);
  }
  function kitHTML(r, id, lab, icon) {
    const K = r.prog[id]; if (!K || !K.used) return '';
    const rows = g => { const by = {}; g.topics.forEach(x => { by[x.id] = x; }); const used = new Set(); let h = '';
      for (const s of g.secs) { const l = (s.topics || []).map(i => by[i]).filter(x => x && !used.has(x.id)); l.forEach(x => used.add(x.id)); if (l.length) h += `${s.name ? `<div class="par-ch">${esc(s.name)}</div>` : ''}${l.map(x => row(chip(x.st), x.name, unitSub(x))).join('')}`; }
      return h + g.topics.filter(x => !used.has(x.id)).map(x => row(chip(x.st), x.name, unitSub(x))).join(''); };
    return cardOf(id, `${icon} ${lab}の進み具合`, `${counts(K, '単元')}${recentHTML(K.recent)}<p class="par-h3">単元</p>${LEG_OK}
      ${K.groups.map(g => fold(`${id}:${g.id}`, g.name, bar3(g.ok, g.review, g.n, okCt(g, '単元').replace(/<[^>]+>/g, '')), okCt(g, '単元'), () => rows(g))).join('')}`);
  }
  function termsHTML(r) {
    const K = r.prog.kotan, NG = r.prog.nagare;
    if (!((K && K.tot.seen) || (NG && NG.used))) return '';
    return cardOf('terms', '📚 覚える用語の進み具合（国語・社会・理科）', `
        <div class="par-leg"><span><i class="par-k"></i>覚えた（日をあけて2回続けて正解）</span><span><i class="par-l"></i>出た</span><span><i class="par-o"></i>まだ</span></div>
        ${K && K.tot.seen ? fold('kotan', '📖 古典単語315', ibar([K.tot.n, K.tot.seen, K.tot.ok]), ict([K.tot.n, K.tot.seen, K.tot.ok]), K.parts.map(g => `<div class="par-u"><span class="nm">${esc(g.name)}</span>${ibar([g.n, g.seen, g.ok])}<span class="ct">${ict([g.n, g.seen, g.ok])}</span></div>`).join('')) : ''}
        ${NG && NG.used ? NG.subj.map(x => { const c = lvSum(x, ['A', 'B', 'C']); return c[1] || x.s !== 'S' ? fold('terms:' + x.s, `📖 ${x.name}（流れで覚える）`, ibar(lvSum(x, barLv(x))), lvTxt(x),
          () => (x.cats || [{ units: x.units }]).map(cg => (cg.name ? `<div class="par-u par-cat"><span class="nm"><b>${esc(cg.name)}</b></span>${ibar(lvSum(cg, barLv(cg)))}<span class="ct">${lvTxt(cg)}</span></div>` : '') + cg.units.map(u => `<div class="par-u"><span class="nm">${esc(u.id)} ${esc(u.t)}</span>${ibar(lvSum(u, barLv(u)))}<span class="ct">${lvTxt(u)}</span></div>`).join('')).join('')) : ''; }).join('') : ''}
        ${NG && NG.used ? '<p class="hub-note">流れで覚えるの語は「中学の語」の棒（倫理、政治・経済と、中学の語がない単元は「高校の語」の棒）と、段ごとの「覚えた／全部」（中学＝中学の語、高校＝共テまで、難関＝難関私大まで）。歴史総合は日本史・世界史の語を使うので、歴史総合だけの語を数えています。</p>' : ''}`);
  }
  function anaHTML(r) {
    const A = r.prog.ana; if (!A || !(A.used || A.time.length)) return '';
    const Q = { mastered: ['ok', '定着'], weak: ['review', '要復習'], learn: ['read', '学習中'], untried: ['todo', 'まだ'] }, O = { weak: 0, learn: 1, untried: 2, mastered: 3 };
    const ct = o => `定着 <b>${o.mastered}</b> / ${o.n}問${o.weak ? `・要復習 ${o.weak}` : ''}`, b = o => bar3(o.mastered, o.weak, o.n, ct(o).replace(/<[^>]+>/g, ''));
    return cardOf('ana', '✏️ 穴埋めの進み具合', `
      ${A.known ? tiles([tile('定着', A.mastered, `/${A.n}問`, '2回続けて正解'), tile('要復習', A.weak, '問', '前回間違えた・正答率70%未満'), tile('まだ', A.untried, '問', `解いた ${A.n - A.untried}問`), tile('正答率', A.a ? rate(A.c, A.a) : '—', A.a ? '%' : '', A.a ? `${A.c}/${A.a}（通算）` : '')]) : '<p class="hub-note">問題の一覧が読めなかったので、時間だけ出しています。</p>'}
      ${A.known ? `<p class="par-h3">教科・単元ごと</p><div class="par-leg"><span><i class="par-k"></i>定着</span><span><i class="par-l"></i>要復習</span><span><i class="par-o"></i>学習中・まだ</span></div>` : ''}
      ${A.groups.map(g => fold('ana:' + g.name, g.name, b(g), ct(g), () => `<div class="par-in">${g.sets.map(s => fold('anas:' + s.name, s.name, b(s), ct(s), () => s.qs.slice().sort((x, y) => O[x.st] - O[y.st]).map(q => row(chip(...Q[q.st]), q.name, [q.a ? `正解 ${q.c}/${q.a}回` : '', q.last ? esc(mdOf(q.last)) : '', q.due ? (q.due <= r.today ? '<b>今日復習</b>' : `次は ${esc(md(q.due))}`) : ''].filter(Boolean).join('・'))).join(''))).join('')}</div>`)).join('')}
      ${A.time.length ? fold('ana-time', `⏱ この期間（${r.nDays}日）の単元ごとの時間`, '', `${A.time.length}単元`, () => A.time.map(x => `<div class="par-u"><span class="nm">${esc(x.name)}</span><span class="par-pg"><span class="par-g" style="width:${pct(x.t, A.time[0].t)}%"></span></span><span class="ct">${fmt(x.t)}・${x.n}問</span></div>`).join('')) : ''}`);
  }
  function calHTML(r) {
    const lv = d => d.t >= 3600 ? 'par-c3' : d.t >= 1200 ? 'par-c2' : d.t >= 60 || d.a ? 'par-c1' : '', on = r.cal.filter(d => !d.future && lv(d)).length;
    return cardOf('cal', '🔥 続けた日（12週間）', `
      <div class="par-cal">${r.cal.map(d => `<button type="button" class="${d.future ? 'f' : lv(d)}${d.k === r.today ? ' t' : ''}" ${d.future ? 'tabindex="-1" aria-hidden="true"' : `data-cal="${esc(`${md(d.k)}：${d.t || d.a ? `${fmt(d.t)}・${num(d.a)}問` : '記録なし'}`)}" aria-label="${esc(md(d.k))} ${fmt(d.t)}"`}></button>`).join('')}</div>
      <div class="par-leg" style="margin-top:8px"><span><i class="par-c1"></i>20分まで</span><span><i class="par-c2"></i>20分から</span><span><i class="par-c3"></i>1時間から</span></div>
      <p class="hub-note"><span id="par-calt">ますを押すと、その日の時間が出ます。</span>（縦が日曜から土曜、右端が今週）</p>
      <div class="par-li">・続けた日数 <b>${r.day.streak}日</b>・12週間のうち勉強した日 <b>${on}日</b></div>`);
  }
  const barLv = o => o.A[0] ? ['A'] : ['A', 'B'];   // v1.5.2 中学の語がない科目（倫理）は高校の語で
  const lvTxt = o => [...(o.A[0] ? [['中学', ['A']]] : []), ['高校', ['A', 'B']], ['難関', ['A', 'B', 'C']]].map(([n, ls]) => { const a = lvSum(o, ls); return `<span class="par-lv">${n} <b>${a[2]}</b>/${a[0]}</span>`; }).join(' ');

  let box = null, onBack = null;
  async function render(el, back) {
    box = el; onBack = back || null;
    ensureStyle();
    const c = conf();
    st.src = c.src; st.kind = c.kind;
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
  /** keep＝自動で受け取った時・項目を隠した時など：開いている折りたたみと見ている位置をそのままにする */
  async function draw(keep) {
    if (!box) return;
    keepOpen();
    const y = keep ? window.scrollY : 0;
    const c = conf(), hid = new Set(c.hide);
    let val = null, who = '';
    if (st.src === 'son') { val = st.son ? st.son.val : null; who = '息子用の記録（同期の棚から読むだけ）'; }
    else { val = await localVal(); who = ''; }
    const t = todayKey();
    const R = range(st.kind, t);
    const r = val ? build(val, R.from, R.to, t) : null;
    st.last = r; st.who = who; st.val = val; LAZY = {};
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
    const H = {};   // 項目 → 中身（記録が無ければ ''）
    if (r) {
      const maxT = Math.max(60, ...r.perDay.map(d => d.t));
      const st2 = r.stuck, gram = r.prog.gram;
      const secList = (x, unit) => x.list.length ? x.list.slice(0, 8).map(e => `<div class="par-li">・${esc(e.name)} <span class="s">${esc(e.r)}${e.last ? '・' + esc(mdOf(e.last)) : ''}</span>${e.due && e.due <= r.today ? '<span class="par-tag">今日復習</span>' : e.due ? `<span class="s">　次は ${esc(md(e.due))}</span>` : ''}</div>`).join('') + (x.list.length > 8 ? `<div class="hub-note">ほか ${x.list.length - 8}${unit}</div>` : '') : `<div class="hub-note">いま「要復習」の${unit}はありません${x.plan.tried ? `（確かめた ${x.plan.tried}${unit}・OK ${x.plan.ok}）` : ''}</div>`;
      const kitBlocks = KITS.map(([id, lab]) => (st2[id].plan.tried || st2[id].list.length) ? `<p class="par-h3">${lab}（要復習 ${st2[id].plan.review}単元）</p>${secList(st2[id], '単元')}` : '').join('');
      const an = st2.anaume;
      const anBlock = an.known ? `<p class="par-h3">穴埋め（要復習 ${an.plan.review}問）</p>${an.sets.length ? an.sets.map(g => `<div class="par-li">・${esc(g.set)} <b>${g.n}問</b>${g.titles.length ? ` <span class="s">${g.titles.map(esc).join('／')}</span>` : ''}</div>`).join('') : '<div class="hub-note">いま苦手な問題はありません</div>'}${an.named ? '' : '<div class="hub-note">※ 問題の名前が読めなかったので、問題セットごとにまとめられませんでした。</div>'}` : '';
      const wBlock = st2.eigo.words.length ? `<p class="par-h3">英単語（この期間に間違えた）</p>${st2.eigo.words.map(w => `<div class="par-li">・<b>${esc(w.en)}</b>${w.ja ? `（${esc(w.ja)}）` : ''} <span class="s">${w.days}日</span></div>`).join('')}` : '';
      const gl = gram.units.flatMap(u => u.items).filter(o => o.review).sort((a, b) => b.review - a.review);
      const gBlock = gl.length ? `<p class="par-h3">英文法（復習中 ${gram.review}問）</p>${gl.slice(0, 8).map(o => `<div class="par-li">・${esc(o.title)} <b>${o.review}問</b>${o.due ? '<span class="par-tag">今日復習</span>' : ''}</div>`).join('')}${gl.length > 8 ? `<div class="hub-note">ほか ${gl.length - 8}項目</div>` : ''}` : '';
      const plan = [['英文法', { today: gram.dueToday, week: gram.dueWeek }, '問'], ['数学', st2.math.plan, '節'], ...KITS.map(([id, lab]) => [lab, st2[id].plan, '単元']), ['穴埋め', an.plan, '問']].filter(x => x[1].today || x[1].week);
      H.today = todayHTML(r);
      H.sum = cardOf('sum', '📊 期間のまとめ', `<div class="hub-grid">
          ${card('学習した日', `${r.active}<span class="text-sm">日</span>`, `${r.nDays}日のうち`)}
          ${card('学習時間', fmt(r.tot.t), r.active ? `学習した日の平均 ${fmt(Math.round(r.tot.t / r.active))}` : '')}
          ${card('答えた数', `${num(r.tot.a)}<span class="text-sm">問</span>`, '')}
          ${card('正答率', r.tot.rate == null ? '—' : `${r.tot.rate}<span class="text-sm">%</span>`, r.tot.ca ? `${num(r.tot.ca)}問（穴埋めは数えない）` : '')}
        </div>`);
      H.subj = cardOf('subj', '📚 教科ごと', `<div style="overflow-x:auto" data-scroll>
          <table class="par-tbl" id="par-subj"><thead><tr><th>教科</th><th>今日</th><th>期間の時間</th><th>日数</th><th>答えた</th><th>正答率</th><th>最後</th><th title="${esc(r.prev.from)}〜${esc(r.prev.to)}">前の期間</th></tr></thead><tbody>
          ${r.subj.map(s => { const td = r.day.parts.find(p => p.id === s.id); return `<tr class="${s.t || s.a || td ? '' : 'zero'}"><td><span class="par-dot" style="background:${s.color}"></span>${esc(s.label)}</td><td>${td ? `<b>${fmt(td.t)}</b>` : '—'}</td><td>${fmt(s.t)}</td><td>${s.days}日</td><td>${s.a}${s.id === 'chobun' && s.read ? `<span class="hub-note">（${s.read}本）</span>` : ''}</td><td>${s.rate == null ? '—' : s.rate + '%'}</td><td>${s.last ? esc(md(s.last)) : '—'}</td><td>${prevCell(s)}</td></tr>`; }).join('')}
          </tbody></table></div>`);
      H.gram = gramHTML(r); H.words = wordsHTML(r); H.wdays = wdaysHTML(r); H.wlist = wlistHTML(r); H.read = readHTML(r); H.math = mathHTML(r);
      H.rika = kitHTML(r, 'rika', '理科', '🔬'); H.kokugo = kitHTML(r, 'kokugo', '国語', '📜'); H.shakai = kitHTML(r, 'shakai', '社会', '🌏');
      H.terms = termsHTML(r); H.ana = anaHTML(r); H.cal = calHTML(r);
      H.days = cardOf('days', '📅 日ごと', `
          ${r.perDay.slice().reverse().map(d => `<div class="par-day"><span class="d">${esc(md(d.k))}</span><span class="bar">${d.parts.filter(p => p.t > 0).map(p => `<span title="${esc((SUBJ.find(s => s.id === p.id) || {}).label)} ${fmt(p.t)}" style="width:${Math.max(1, p.t / maxT * 100)}%;background:${(SUBJ.find(s => s.id === p.id) || {}).color}"></span>`).join('')}</span><span class="m">${d.t ? fmt(d.t) : d.a ? d.a + '問' : '—'}</span></div>`).join('')}
          <div class="hub-row" style="margin-top:8px;gap:10px">${SUBJ.map(s => `<span class="hub-note"><span class="par-dot" style="background:${s.color}"></span>${esc(s.label)}</span>`).join('')}</div>`);
      H.stuck = cardOf('stuck', '😵 つまずいているところ（いま「要復習」のもの）', `${gBlock}${st2.math.plan.tried || st2.math.list.length || !(gBlock || kitBlocks || anBlock || wBlock) ? `<p class="par-h3">数学（要復習 ${st2.math.plan.review}節）</p>${secList(st2.math, '節')}` : ''}${kitBlocks}${anBlock}${wBlock}`);
      H.plan = cardOf('plan', '🗓 復習の予定', plan.length ? plan.map(x => `<div class="par-li">・${x[0]}：今日 ${x[1].today}${x[2]}${x[1].week ? `・7日以内 ${x[1].week}${x[2]}` : ''}</div>`).join('') : '<p class="hub-note">いま予定はありません。</p>');
      H.copy = cardOf('copy', '📋 まとめをコピー（Claude などに相談するとき）', `
          <button type="button" id="par-copy" class="hub-btn main">📋 まとめをコピー</button>
          <textarea id="par-out" class="hub-out" style="margin-top:10px" readonly aria-label="まとめの文" placeholder="ボタンを押すと、ここにまとめが出てコピーされます">${esc(st.out)}</textarea>
          <p class="hub-note">名前やメールは入りません。数字と単元名だけです。隠した項目の数字も入ります。</p>`);
    }
    const showOf = id => (r && !hid.has(id) ? H[id] || '' : '');
    const hidN = SECS.filter(x => hid.has(x[0]));
    const pickHTML = `
        <div class="hub-card" id="par-pickbox">
          <div class="hub-row"><button type="button" id="par-all" class="hub-btn small">全部見る</button><button type="button" id="par-none" class="hub-btn small">全部外す</button></div>
          <div class="par-pick">${SECS.map(([id, n]) => `<label><input type="checkbox" class="par-cb" data-h="${id}" ${hid.has(id) ? '' : 'checked'}><span class="${r && !H[id] ? 'no' : ''}">${esc(n)}${r && !H[id] ? '（記録なし）' : ''}</span></label>`).join('')}</div>
          <p class="hub-note">チェックを外した項目は出なくなります。この端末に覚えて、次に開いた時も同じです。記録は消えません。</p><button type="button" id="par-pickx" class="hub-btn small" style="margin-top:8px">閉じる</button>
        </div>`;
    const rest = SECS.map(x => x[0]).filter(id => id !== 'today').map(showOf).join('');
    let body = '';
    if (!r) body = st.src === 'son' && !st.busy && !st.sonErr && c.code ? '<p class="hub-note">「🔄 いまの記録を受け取る」を押してください。</p>' : '';
    else body = `
        ${showOf('today')}
        <div class="hub-card">
          <div class="hub-row">${KINDS.map(([k, l]) => `<button type="button" class="hub-btn small par-kind ${st.kind === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
          <p class="hub-note" style="margin-top:8px">ここから下の期間：${esc(r.from)} 〜 ${esc(r.to)}（${r.nDays}日）</p>
        </div>
        ${rest}
        ${hidN.length ? `<div class="hub-card" id="par-hidden"><p class="hub-note">隠している項目（押すと戻ります）</p><div class="hub-row" style="margin-top:6px">${hidN.map(([id, n]) => `<button type="button" class="hub-btn small par-back1" data-h="${id}">＋ ${esc(n)}</button>`).join('')}</div></div>` : ''}
        <p class="hub-note">数え方：1日の区切りは朝3時。「学習した日」は合計1分以上か、1問以上答えた日。正答率は答えた数のうち正解の割合（穴埋めは正解の数が日ごとに残らないので入れていません）。「要復習」はアプリが「もう一度」と判定しているもの（数学・理科・国語・社会は単元ごと、穴埋めは前回間違えたか正答率70%未満の問題）。英単語の「覚えた」は、仕分けで「知ってる」にした語・今日の100語の関門に合格した語・自由練習で卒業した語。用語（古典単語・流れで覚える）の「覚えた」は、日をあけた復習で2回続けて正解した語。「前の期間」は同じ日数だけ前の学習時間と、いまの期間との差。</p>`;
    box.innerHTML = `
      <div class="space-y-4">
        <div class="hub-row" style="align-items:center;justify-content:space-between">
          <h2 class="text-lg font-extrabold text-white">👪 おうちの人の画面 <span class="text-xs font-normal text-slate-400">全部の教科をまとめて見る（読むだけ）</span></h2>
          <span class="hub-row">${r ? `<button type="button" id="par-pick" class="hub-btn small${st.pick ? ' on' : ''}" aria-expanded="${st.pick}">👁 見る項目を選ぶ${hidN.length ? `（${hidN.length}個を隠し中）` : ''}</button>` : ''}<a href="#" id="par-back" class="hub-btn small">← ホーム</a></span>
        </div>
        ${r && st.pick ? pickHTML : ''}
        ${srcHTML}
        ${body}
        <div id="par-toast" style="position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:92vw;background:#0f172a;border:1px solid #f59e0b;color:#fde68a;padding:10px 16px;border-radius:14px;font-size:13px;font-weight:800;opacity:0;transition:opacity .3s;pointer-events:none;z-index:60"></div>
      </div>`;
    openAgain(new Set(conf().open));
    bind();
    if (keep && y && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  }
  // 開いた一覧を覚える（この端末だけ。次に開いた時も同じ形）
  function keepOpen() {
    const ds = box ? [...box.querySelectorAll('details[data-k]')] : []; if (!ds.length) return;
    const o = new Set(conf().open), before = [...o].join('\n');
    ds.forEach(d => { if (d.open) o.add(d.dataset.k); else o.delete(d.dataset.k); });
    if ([...o].join('\n') !== before) setConf({ open: [...o].slice(-200) });
  }
  function fill(d) {
    const z = d.querySelector(':scope > .par-lz'); if (z && !z.dataset.ok && LAZY[d.dataset.k]) { z.dataset.ok = '1'; z.innerHTML = LAZY[d.dataset.k](); }
    if (d.dataset.k === 'wlist') { const w = $('par-wl'); if (w && !w.dataset.ok) { w.dataset.ok = '1'; w.innerHTML = wordRows(st.val || {}); } }
  }
  function openAgain(set) {
    for (let i = 0; i < 3; i++) { let n = 0; box.querySelectorAll('details[data-k]').forEach(d => { if (!d.open && set.has(d.dataset.k)) { d.open = true; fill(d); n++; } }); if (!n) break; }   // 一覧の中の一覧（穴埋め）は、外を開いてから
  }
  function hide(ids, on) {
    const h = new Set(conf().hide); ids.forEach(id => { if (on) h.add(id); else h.delete(id); });
    setConf({ hide: SECS.map(x => x[0]).filter(id => h.has(id)) });
    return draw(true);
  }
  function bind() {
    const b = $('par-back'); if (b) b.addEventListener('click', ev => { ev.preventDefault(); keepOpen(); if (onBack) onBack(); });
    const on = (id, ev, f) => { const x = $(id); if (x) x.addEventListener(ev, f); };
    box.querySelectorAll('.par-hide').forEach(x => x.addEventListener('click', async () => { const n = secName(x.dataset.h); await hide([x.dataset.h], true); toast(`「${n}」を隠しました。上の「👁 見る項目を選ぶ」で戻せます`); }));
    box.querySelectorAll('.par-back1').forEach(x => x.addEventListener('click', async () => { const id = x.dataset.h; await hide([id], false); const s = box.querySelector(`[data-sec="${id}"]`); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); }));
    box.querySelectorAll('.par-cb').forEach(x => x.addEventListener('change', async () => { const id = x.dataset.h; await hide([id], !x.checked); const y = box.querySelector(`.par-cb[data-h="${id}"]`); if (y) y.focus(); }));
    on('par-pick', 'click', () => { st.pick = !st.pick; draw(true); });
    on('par-pickx', 'click', () => { st.pick = false; draw(true); });
    on('par-all', 'click', () => hide(SECS.map(x => x[0]), false));
    on('par-none', 'click', () => hide(SECS.map(x => x[0]), true));
    box.querySelectorAll('details[data-k]').forEach(d => bindFold(d));
    box.querySelectorAll('[data-cal]').forEach(x => x.addEventListener('click', () => { const o = $('par-calt'); if (o) o.textContent = x.dataset.cal; }));
    const wl = () => { st.wl = { book: ($('par-wb') || {}).value || '', state: ($('par-ws') || {}).value || 'all', q: ($('par-wq') || {}).value || '' }; const w = $('par-wl'); if (w) w.innerHTML = wordRows(st.val || {}); };
    on('par-wb', 'change', wl); on('par-ws', 'change', wl); on('par-wq', 'input', wl);
    box.querySelectorAll('.par-kind').forEach(x => x.addEventListener('click', () => { st.kind = x.dataset.k; st.out = ''; setConf({ kind: st.kind }); draw(true); }));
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
  function bindFold(d) {
    if (d.dataset.b) return; d.dataset.b = '1';
    d.addEventListener('toggle', ev => { if (ev.target !== d) return; if (d.open) fill(d); d.querySelectorAll('details[data-k]').forEach(bindFold); keepOpen(); });
  }

  window.TsubasaParent = { VERSION, render, _t: { build, range, summaryText, localVal, names, loadNames, wordProgress, kotanProgress, nagareProgress, gramProgress, readProgress, mathProgress, kitProgress, anaProgress, SECS, conf, state: () => st, LKEY } };
})();
