// =========================================================================
// shakai_pack.js v1.1.0（2026-12-21 並べる問題を画面の段に合わせる）／v1.0.0（2026-12-16）— 社会トレーナーの教材パック（feature 'jidai'）
//   v1.1.0：「流れで覚える」がオンのときは、画面の段（中学／高校／難関まで）で並べるできごとの近さを変える。
//     中学＝同じか隣の時代、高校＝100年以内、難関まで＝50年以内（「時代をまたいで」は 中学 3つの時代・高校 150年・難関 80年、時代を1つはまたぐ）。
//     高校・難関の画面では「時代の名前の順」を出さない（中学で身につける順番なので）。「何時代？」の選択肢は、高校・難関では前後の近い時代だけ。
//   歴史：時代の名前の順、できごとを年代順にならべる（毎回ちがう組み合わせ）、できごと→何時代、何世紀
//   年は中学校の教科書でよく使う年（「〜が始まる」は始まった年）。
// =========================================================================
(function () {
  'use strict';
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const ERAS = ['旧石器時代', '縄文時代', '弥生時代', '古墳時代', '飛鳥時代', '奈良時代', '平安時代', '鎌倉時代', '室町時代', '安土桃山時代', '江戸時代', '明治時代', '大正時代', '昭和時代', '平成時代', '令和時代'];
  /** 年 → 時代（境め・どちらとも言える年は null：その問題には出さない） */
  function eraOf(y) {
    if (y >= 1 && y <= 250) return '弥生時代';
    if (y >= 593 && y <= 709) return '飛鳥時代';
    if (y >= 710 && y <= 793) return '奈良時代';
    if (y >= 794 && y <= 1184) return '平安時代';
    if (y >= 1186 && y <= 1332) return '鎌倉時代';
    if (y >= 1338 && y <= 1572) return '室町時代';
    if (y >= 1574 && y <= 1602) return '安土桃山時代';
    if (y >= 1603 && y <= 1867) return '江戸時代';
    if (y >= 1868 && y <= 1911) return '明治時代';
    if (y >= 1912 && y <= 1925) return '大正時代';
    if (y >= 1926 && y <= 1988) return '昭和時代';
    if (y >= 1990 && y <= 2018) return '平成時代';
    return null;
  }
  /** 年 → 時代の番号（境めの年も近いほうに入れる。並べる問題の「近さ」を測るだけに使う） */
  const ERA_START = [[-1e9, 2], [251, 3], [593, 4], [710, 5], [794, 6], [1186, 7], [1334, 8], [1574, 9], [1603, 10], [1868, 11], [1912, 12], [1926, 13], [1989, 14], [2019, 15]];
  function eraIx(y) { let k = 2; for (const [a, i] of ERA_START) if (y >= a) k = i; return k; }
  /** 画面の段（「流れで覚える」がオフ・読みこめないときは中学） */
  function view() { try { return window.StudyKit && StudyKit.featOn('nagare') && window.Nagare && Nagare.getView ? Nagare.getView('shakai') : 'chu'; } catch (e) { return 'chu'; } }
  // 並べるできごとの近さ：era＝時代の番号の幅、yr＝年の幅、cross＝時代を1つはまたぐ
  const SPAN = { chu: { era: 1 }, ko: { yr: 100 }, nan: { yr: 50 } };
  const SPAN_MIX = { chu: { era: 2, cross: true }, ko: { yr: 150, cross: true }, nan: { yr: 80, cross: true } };
  const spanOk = (evs, sp) => { const ys = evs.map(e => e.y), ix = evs.map(e => eraIx(e.y)); const de = Math.max(...ix) - Math.min(...ix);
    return (sp.era == null || de <= sp.era) && (sp.yr == null || Math.max(...ys) - Math.min(...ys) <= sp.yr) && (!sp.cross || de >= 1); };
  // [年, できごと]
  const JP = [
    [57, '奴国の王が漢に使いを送り、金印を受ける'], [239, '卑弥呼が魏に使いを送る'], [538, '百済から仏教が伝わる'],
    [593, '聖徳太子が推古天皇の摂政になる'], [603, '冠位十二階を定める'], [604, '十七条の憲法を定める'], [607, '小野妹子を隋に送る'], [630, '第1回の遣唐使を送る'],
    [645, '大化の改新が始まる'], [663, '白村江の戦い'], [672, '壬申の乱'], [701, '大宝律令ができる'], [710, '平城京に都を移す'], [743, '墾田永年私財法'], [752, '東大寺の大仏が完成する'],
    [794, '平安京に都を移す'], [894, '遣唐使を停止する'], [1016, '藤原道長が摂政になる'], [1053, '平等院鳳凰堂ができる'], [1086, '白河上皇が院政を始める'], [1156, '保元の乱'], [1159, '平治の乱'],
    [1167, '平清盛が太政大臣になる'], [1185, '壇ノ浦の戦いで平氏がほろびる'],
    [1192, '源頼朝が征夷大将軍になる'], [1221, '承久の乱'], [1232, '御成敗式目を定める'], [1274, '元が攻めてくる（文永の役）'], [1281, '元が再び攻めてくる（弘安の役）'], [1297, '永仁の徳政令'],
    [1333, '鎌倉幕府がほろびる'], [1334, '後醍醐天皇の建武の新政'], [1338, '足利尊氏が征夷大将軍になる'], [1392, '南北朝が一つになる'], [1404, '日明貿易（勘合貿易）が始まる'], [1428, '正長の土一揆'],
    [1467, '応仁の乱が始まる'], [1485, '山城国一揆'], [1488, '加賀の一向一揆'], [1543, '鉄砲が伝わる'], [1549, 'ザビエルがキリスト教を伝える'], [1560, '桶狭間の戦い'], [1573, '室町幕府がほろびる'],
    [1575, '長篠の戦い'], [1582, '本能寺の変'], [1588, '刀狩令'], [1590, '豊臣秀吉が全国を統一する'], [1592, '朝鮮に大軍を送る（文禄の役）'], [1600, '関ヶ原の戦い'],
    [1603, '徳川家康が征夷大将軍になる'], [1615, '武家諸法度を定める'], [1635, '参勤交代を制度にする'], [1637, '島原・天草一揆'], [1639, 'ポルトガル船の来航を禁止する'], [1641, 'オランダ商館を出島に移す'],
    [1716, '徳川吉宗が享保の改革を始める'], [1742, '公事方御定書を定める'], [1772, '田沼意次が老中になる'], [1787, '松平定信が寛政の改革を始める'], [1825, '異国船打払令'], [1837, '大塩平八郎の乱'],
    [1841, '水野忠邦が天保の改革を始める'], [1853, 'ペリーが浦賀に来る'], [1854, '日米和親条約'], [1858, '日米修好通商条約'], [1860, '桜田門外の変'], [1867, '大政奉還'],
    [1868, '五箇条の御誓文'], [1871, '廃藩置県'], [1872, '学制を公布する'], [1873, '地租改正が始まる'], [1874, '民撰議院設立の建白書を出す'], [1877, '西南戦争'], [1881, '国会開設の勅諭'],
    [1885, '内閣制度ができる'], [1889, '大日本帝国憲法の発布'], [1890, '第1回の帝国議会'], [1894, '日清戦争が始まる'], [1895, '下関条約'], [1902, '日英同盟'], [1904, '日露戦争が始まる'],
    [1905, 'ポーツマス条約'], [1910, '韓国併合'], [1911, '関税自主権を回復する'], [1914, '第一次世界大戦に参戦する'], [1918, '米騒動'], [1923, '関東大震災'], [1925, '普通選挙法'],
    [1931, '満州事変'], [1932, '五・一五事件'], [1933, '国際連盟を脱退する'], [1936, '二・二六事件'], [1937, '日中戦争が始まる'], [1941, '太平洋戦争が始まる'], [1945, 'ポツダム宣言を受け入れる'],
    [1946, '日本国憲法の公布'], [1950, '朝鮮戦争が始まる（特需景気）'], [1951, 'サンフランシスコ平和条約'], [1956, '日ソ共同宣言・国際連合に加盟'], [1960, '日米安全保障条約の改定'], [1964, '東京オリンピック'],
    [1965, '日韓基本条約'], [1972, '沖縄が日本に復帰する'], [1973, '石油危機'], [1978, '日中平和友好条約'], [1995, '阪神・淡路大震災'], [2011, '東日本大震災']
  ].map(([y, t]) => ({ y, t, w: false }));
  const WORLD = [
    [-221, '秦の始皇帝が中国を統一する'], [-27, 'ローマが帝政になる'], [1096, '十字軍の遠征が始まる'], [1206, 'チンギス・ハンがモンゴルを統一する'], [1271, 'フビライが国の名前を元とする'],
    [1492, 'コロンブスが西インド諸島に着く'], [1498, 'バスコ・ダ・ガマがインドに着く'], [1517, 'ルターが宗教改革を始める'], [1522, 'マゼランの船隊が世界一周をなしとげる'],
    [1688, 'イギリスで名誉革命'], [1689, 'イギリスで権利章典'], [1776, 'アメリカ独立宣言'], [1789, 'フランス革命・人権宣言'], [1804, 'ナポレオンが皇帝になる'], [1840, 'アヘン戦争が始まる'],
    [1842, '南京条約'], [1851, '太平天国の乱'], [1857, 'インド大反乱'], [1861, 'アメリカで南北戦争が始まる'], [1863, 'リンカンの奴隷解放宣言'], [1871, 'ドイツ帝国ができる'],
    [1911, '中国で辛亥革命'], [1917, 'ロシア革命'], [1919, 'ベルサイユ条約'], [1920, '国際連盟ができる'], [1929, '世界恐慌が始まる'], [1933, 'アメリカでニューディール政策'],
    [1939, '第二次世界大戦が始まる'], [1945, '国際連合ができる'], [1949, '中華人民共和国ができる'], [1989, 'ベルリンの壁がこわされる'], [1991, 'ソ連が解体する']
  ].map(([y, t]) => ({ y, t, w: true }));
  const ALL = [...JP, ...WORLD];
  const yearText = y => y < 0 ? `紀元前${-y}年` : `${y}年`;
  const evKey = e => 'ev:' + e.y + ':' + e.t;

  /** 年がぜんぶちがう n 個をえらぶ（minGap 年以上はなす）。sp があれば、その近さの中から（ひとつ選んで、その近くから残りを選ぶ） */
  function pickDistinct(list, n, minGap, sp) {
    const gapOk = s => { const ys = s.map(e => e.y).sort((a, b) => a - b); return ys.every((y, i) => i === 0 || y - ys[i - 1] >= (minGap || 1)); };
    for (let tries = 0; tries < 300; tries++) {
      let pool = list;
      if (sp) { const a = pick(list); pool = list.filter(e => e === a || (sp.yr != null ? Math.abs(e.y - a.y) <= sp.yr : Math.abs(eraIx(e.y) - eraIx(a.y)) <= sp.era)); if (pool.length < n) continue; }
      const s = shuffle(pool).slice(0, n);
      if (gapOk(s) && (!sp || spanOk(s, sp))) return s.sort((a, b) => a.y - b.y);
    }
    return null;
  }
  function orderQ(list, n, minGap, keyPart, label, mix) {
    const evs = pickDistinct(list, n, minGap, (mix ? SPAN_MIX : SPAN)[view()]);
    if (!evs) return null;
    const eraHint = evs.map(e => `・${e.t}${e.w ? '（世界）' : ''}${eraOf(e.y) && !e.w ? '：' + eraOf(e.y) : ''}`).join('<br>');
    return { kind: 'order', stem: `${label}を、<b>古い順</b>にならべよう。`, items: evs.map(e => e.t), joiner: ' → ', orderNote: '古いものから順におす（ならんだものをおすと もどせる）',
      key: 'od:' + keyPart + ':' + evs.map(e => e.y).join(','), hint: evs.some(e => !e.w && eraOf(e.y)) ? '何時代のできごとかを手がかりに：<br>' + eraHint : '何世紀ごろのできごとか思い出そう。',
      steps: evs.map(e => `${yearText(e.y)}　${e.t}`), short: label, chk: { t: 'order', ys: evs.map(e => e.y) } };
  }
  const inRange = (a, b) => JP.filter(e => e.y >= a && e.y <= b);
  function qEraOrder() {
    // 続いた6つの時代の中から4〜5つ（縄文と令和のように離れたものは並べない。離れていると順番を考えなくても分かるので）
    const n = int(4, 5), w0 = int(0, ERAS.length - 6);
    const idx = shuffle([0, 1, 2, 3, 4, 5].map(i => w0 + i)).slice(0, n).sort((a, b) => a - b);
    return { kind: 'order', stem: '日本の時代の名前を、<b>古い順</b>にならべよう。', items: idx.map(i => ERAS[i]), joiner: ' → ', key: 'era:' + idx.join(','),
      hint: '縄文→弥生→古墳→飛鳥→奈良→平安…の「…」の先を思い出そう。', steps: ['時代の順：' + ERAS.join(' → ')], short: '時代の名前の順', chk: { t: 'era', idx } };
  }
  function qWhichEra(ctx) {
    const list = JP.filter(e => eraOf(e.y));
    const e = ctx.pickItem(list, evKey);
    const right = eraOf(e.y), i = ERAS.indexOf(right);
    const v = view();
    const near = ERAS.filter((x, k) => x !== right && Math.abs(k - i) <= 3 && k >= 2);
    // 高校・難関の画面では、前後のいちばん近い時代だけ（遠い時代はすぐ消せてしまうので）
    const ws = v === 'chu' ? shuffle(near).slice(0, 3) : shuffle(near).sort((a, b) => Math.abs(ERAS.indexOf(a) - i) - Math.abs(ERAS.indexOf(b) - i)).slice(0, 3);
    const cs = shuffle([right, ...ws]);
    return { kind: 'choice', stem: `「<b>${e.t}</b>」は何時代のできごと？`, choices: cs, ans: cs.indexOf(right), key: evKey(e),
      hint: '時代の区切り：奈良710・平安794・鎌倉1185ごろ・室町1338・安土桃山1573・江戸1603・明治1868・大正1912・昭和1926・平成1989', steps: [`${yearText(e.y)}　${e.t} → ${right}`], short: e.t, chk: { t: 'which', y: e.y } };
  }
  const cent = y => Math.floor((y - 1) / 100) + 1;
  function qCentury() {
    if (Math.random() < 0.5) {
      const e = pick(ALL.filter(x => x.y > 0));
      return { kind: 'num', stem: `「${e.t}」は ${e.y}年。これは何世紀？`, fields: [{ exact: cent(e.y), dp: 0, unit: '世紀' }], key: 'c1:' + e.y,
        hint: '1〜100年が1世紀、101〜200年が2世紀。下2けたが00でなければ、上のけた＋1。', steps: [`${e.y}年 → ${cent(e.y)}世紀`], short: `${e.y}年は何世紀`, chk: { t: 'cent', y: e.y } };
    }
    const c = int(1, 21);
    return { kind: 'num', stem: `${c}世紀は、西暦何年から何年まで？`, fields: [{ exact: (c - 1) * 100 + 1, dp: 0, unit: '年から', pre: '' }, { exact: c * 100, dp: 0, unit: '年まで' }], key: 'c2:' + c,
      hint: '1世紀は1年〜100年。', steps: [`${c}世紀 ＝ ${(c - 1) * 100 + 1}年〜${c * 100}年`], short: `${c}世紀は何年から`, chk: { t: 'cent2', c } };
  }

  const T = (id, name, gen, note) => ({ id, name, gen, note });
  const groups = [
    { id: 'jidai', name: '歴史の順番', icon: '⏳', feature: 'jidai', note: '時代の順・できごとを年代順にならべる・何時代・何世紀',
      sections: [{ name: '時代', topics: ['eras', 'which', 'century'] }, { name: '日本のできごとを年代順に', topics: ['kodai', 'chusei', 'kinsei', 'kindai', 'gendai', 'mix'] }, { name: '世界', topics: ['world', 'jpworld'] }],
      topics: [
        T('eras', '時代の名前の順', qEraOrder, '縄文〜令和'), T('which', 'できごとは何時代？', qWhichEra, `${JP.filter(e => eraOf(e.y)).length}のできごと`), T('century', '何世紀？', qCentury, '年と世紀'),
        T('kodai', '古代（〜平安）', () => orderQ(inRange(1, 1185), 4, 1, 'kodai', '古代のできごと'), '金印〜壇ノ浦'),
        T('chusei', '中世（鎌倉〜安土桃山）', () => orderQ(inRange(1186, 1602), 4, 1, 'chusei', '鎌倉〜安土桃山時代のできごと'), '頼朝〜関ヶ原'),
        T('kinsei', '近世（江戸）', () => orderQ(inRange(1603, 1867), 4, 1, 'kinsei', '江戸時代のできごと'), '家康〜大政奉還'),
        T('kindai', '近代（明治〜終戦）', () => orderQ(inRange(1868, 1945), 4, 1, 'kindai', '明治〜昭和（戦前）のできごと'), '御誓文〜ポツダム宣言'),
        T('gendai', '現代（戦後）', () => orderQ(inRange(1946, 2030), 4, 1, 'gendai', '戦後のできごと'), '日本国憲法〜'),
        T('mix', '時代をまたいで', () => orderQ(JP, 5, { chu: 30, ko: 10, nan: 3 }[view()], 'mix', '日本のできごと', true), '5つをならべる'),
        T('world', '世界のできごと', () => orderQ(WORLD, 4, 1, 'world', '世界のできごと'), '十字軍・革命・大戦…'),
        T('jpworld', '日本と世界をまぜて', () => { const sp = SPAN[view()]; for (let k = 0; k < 60; k++) { const w = pickDistinct(WORLD.filter(e => e.y > 1000), 2, 1, sp); if (!w) continue; const near = JP.filter(e => e.y > 1000 && spanOk([...w, e], sp)); const s = pickDistinct(near, 2, 1); if (s && spanOk([...w, ...s], sp)) return orderQ([...s, ...w], 4, 1, 'jpw', '日本と世界のできごと'); } return null; }, '同じころに何があった？')
      ] }
  ];
  // 高校・難関の画面では「時代の名前の順」を出さない（単元の一覧も記録も同じ id のまま）
  const g0 = groups[0], ALLT = g0.topics, ALLS = g0.sections;
  Object.defineProperty(g0, 'topics', { get: () => view() === 'chu' ? ALLT : ALLT.filter(t => t.id !== 'eras'), enumerable: true });
  Object.defineProperty(g0, 'sections', { get: () => view() === 'chu' ? ALLS : ALLS.map(x => ({ name: x.name, topics: x.topics.filter(id => id !== 'eras') })), enumerable: true });
  // 「流れで覚える」がオンなら、このタブの上にも「画面の段」を出す（どの段の近さで出しているか分かるように）
  g0.head = () => (window.Nagare && Nagare.headHtml && window.StudyKit && StudyKit.featOn('nagare') ? Nagare.headHtml('shakai') : '');
  g0.bindHead = (el, re) => { if (window.Nagare && Nagare.bindHead) Nagare.bindHead(el, re); };
  window.SHAKAI_PACK = { version: '1.1.0', groups, ERAS, JP, WORLD, eraOf, eraIx, view, SPAN, SPAN_MIX, spanOk };
})();
