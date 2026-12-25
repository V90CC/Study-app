// =========================================================================
// shakai_more.js v1.2.0（2026-12-25 タブの名前を「公民の基本」に・解説から「流れで読む」の公共へ・変わる予定の制度を解説に）／v1.1.0（2026-12-25 雨温図の文字の重なり・解説に答えの数・ひらがなを漢字に）（1.0.0 2026-12-16）— 社会トレーナーの教材パック（追加分：地理・公民）
//   地理（feature 'chiri'）：時差（経度の差・時刻）、県庁所在地、7地方区分、日本の気候（雨温図）、世界の気候帯（雨温図）、地形図の縮尺・等高線
//   公民（feature 'koumin'）：三権のしごと、三権のおさえあい、数で覚える政治のしくみ、基本的人権の分類、ドント式、為替（円高・円安）
//  shakai_pack.js のあとに読みこむ（SHAKAI_PACK.groups に足す）。答えはすべてコードで決まる問題だけ。
//  雨温図の数は、気候の特ちょうがわかるように作った形（実在の都市の平年値そのものではない）。
//  定数・年齢などは 2026年12月現在の制度（衆議院465人・参議院248人・選挙権18歳）。
// =========================================================================
(function () {
  'use strict';
  if (!window.SHAKAI_PACK) return;
  const P = window.SHAKAI_PACK;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const T = (id, name, gen, note) => ({ id, name, gen, note });
  const choiceQ = (stem, right, wrongs, extra) => { const cs = shuffle([right, ...shuffle(wrongs.filter(w => w !== right)).slice(0, 3)]); return Object.assign({ kind: 'choice', stem, choices: cs, ans: cs.indexOf(right) }, extra); };

  // ================================================================ 地理：時差
  // 標準時子午線（サマータイムは考えない）。東経は＋、西経は－
  const CITIES = [['東京', 135], ['ロンドン', 0], ['パリ', 15], ['カイロ', 30], ['モスクワ', 45], ['バンコク', 105], ['ペキン', 120], ['シドニー', 150], ['ウェリントン', 180],
    ['ニューヨーク', -75], ['ロサンゼルス', -120], ['リオデジャネイロ', -45], ['ホノルル', -150]];
  const lonText = l => l === 0 ? '経度0度' : l === 180 ? '経度180度' : (l > 0 ? `東経${l}度` : `西経${-l}度`);
  function qJisa() {
    if (Math.random() < 0.5) {   // 経度だけ
      let a, b; do { a = int(-11, 12) * 15; b = int(-11, 12) * 15; } while (a === b);   // 西経180度は経度180度と同じなので出さない
      const d = Math.abs(a - b) / 15;
      return { kind: 'num', stem: `${lonText(a)}の経線と、${lonText(b)}の経線を標準時子午線とする2つの地点の時差は何時間？`, fields: [{ exact: d, dp: 0, unit: '時間' }], key: 'js:' + [a, b].sort((x, y) => x - y).join(','),
        hint: '経度15度で1時間。東経と西経なら足す、同じ側なら引く。', steps: [`経度の差 ${Math.abs(a - b)}度 ÷ 15度 ＝ ${d}時間`], short: `${lonText(a)}と${lonText(b)}の時差`, chk: { t: 'lon', a, b } };
    }
    const [n1, a] = pick(CITIES.filter(c => c[0] !== '東京')); const b = 135;
    const d = Math.abs(a - b) / 15;
    return { kind: 'num', stem: `東京（${lonText(b)}）と${n1}（${lonText(a)}を標準時子午線とする）の時差は何時間？`, fields: [{ exact: d, dp: 0, unit: '時間' }], key: 'js:' + n1,
      hint: '経度15度で1時間。東経と西経なら足す、同じ側なら引く。', steps: [`経度の差 ${Math.abs(a - b)}度 ÷ 15度 ＝ ${d}時間（${n1}は東京より${a < b ? '遅れている' : '進んでいる'}）`], short: `東京と${n1}の時差`, chk: { t: 'lon', a, b } };
  }
  function qJikoku() {
    const [name, lon] = pick(CITIES.filter(c => c[0] !== '東京'));
    const diff = (135 - lon) / 15;   // 東京が何時間進んでいるか
    const fromJp = Math.random() < 0.6;
    const d0 = int(5, 25), h0 = int(0, 23);
    const t0 = d0 * 24 + h0, t1 = fromJp ? t0 - diff : t0 + diff;
    const d1 = Math.floor(t1 / 24), h1 = ((t1 % 24) + 24) % 24;
    const src = fromJp ? '東京' : name, dst = fromJp ? name : '東京';
    return { kind: 'num', stem: `${src}が <b>1月${d0}日 ${h0}時</b> のとき、${dst}は何日の何時？（24時制。${name}は${lonText(lon)}、東京は東経135度を標準時子午線とする）`,
      fields: [{ exact: d1, dp: 0, unit: '日', pre: '1月' }, { exact: h1, dp: 0, unit: '時' }], key: 'jk:' + name,
      hint: '時差＝経度の差÷15。東にある方が時刻が進んでいる。日付をまたぐときは24時間を足し引き。',
      steps: [`時差 ${Math.abs(135 - lon)}÷15＝${Math.abs(diff)}時間。${name}は東京より${diff > 0 ? `${diff}時間遅れている` : diff < 0 ? `${-diff}時間進んでいる` : '同じ'}`, `${src} 1月${d0}日${h0}時 → ${dst} 1月${d1}日${h1}時`],
      short: `${src}→${dst}の時刻`, chk: { t: 'time', lon, fromJp, d0, h0 } };
  }

  // ================================================================ 地理：都道府県
  const REG = ['北海道地方', '東北地方', '関東地方', '中部地方', '近畿地方', '中国・四国地方', '九州地方'];
  // [都道府県, 県庁所在地, 地方の番号]
  const PREF = [['北海道', '札幌市', 0], ['青森県', '青森市', 1], ['岩手県', '盛岡市', 1], ['宮城県', '仙台市', 1], ['秋田県', '秋田市', 1], ['山形県', '山形市', 1], ['福島県', '福島市', 1],
    ['茨城県', '水戸市', 2], ['栃木県', '宇都宮市', 2], ['群馬県', '前橋市', 2], ['埼玉県', 'さいたま市', 2], ['千葉県', '千葉市', 2], ['東京都', '東京（新宿区）', 2], ['神奈川県', '横浜市', 2],
    ['新潟県', '新潟市', 3], ['富山県', '富山市', 3], ['石川県', '金沢市', 3], ['福井県', '福井市', 3], ['山梨県', '甲府市', 3], ['長野県', '長野市', 3], ['岐阜県', '岐阜市', 3], ['静岡県', '静岡市', 3], ['愛知県', '名古屋市', 3],
    ['三重県', '津市', 4], ['滋賀県', '大津市', 4], ['京都府', '京都市', 4], ['大阪府', '大阪市', 4], ['兵庫県', '神戸市', 4], ['奈良県', '奈良市', 4], ['和歌山県', '和歌山市', 4],
    ['鳥取県', '鳥取市', 5], ['島根県', '松江市', 5], ['岡山県', '岡山市', 5], ['広島県', '広島市', 5], ['山口県', '山口市', 5], ['徳島県', '徳島市', 5], ['香川県', '高松市', 5], ['愛媛県', '松山市', 5], ['高知県', '高知市', 5],
    ['福岡県', '福岡市', 6], ['佐賀県', '佐賀市', 6], ['長崎県', '長崎市', 6], ['熊本県', '熊本市', 6], ['大分県', '大分市', 6], ['宮崎県', '宮崎市', 6], ['鹿児島県', '鹿児島市', 6], ['沖縄県', '那覇市', 6]
  ].map(([p, c, r]) => ({ p, c, r }));
  const base = p => p.replace(/[都道府県]$/, '');
  const cbase = c => c.replace(/市$/, '');
  const DIFF = PREF.filter(x => x.p !== '東京都' && base(x.p) !== cbase(x.c));   // 県名と県庁所在地の名前がちがう18
  function qKencho(ctx) {
    const x = ctx.pickItem(DIFF, x => 'kc:' + x.p);
    const near = DIFF.filter(y => y !== x && Math.abs(y.r - x.r) <= 1);
    const pool = (near.length >= 3 ? near : DIFF.filter(y => y !== x));
    const hint = `${REG[x.r]}の都道府県です。`;
    if (Math.random() < 0.5) return choiceQ(`<b>${x.p}</b>の県庁所在地は？`, x.c, pool.map(y => y.c), { key: 'kc:' + x.p, hint, steps: [`${x.p} → ${x.c}`], short: `${x.p}の県庁所在地`, chk: { t: 'kc', p: x.p } });
    return choiceQ(`県庁所在地が<b>${x.c}</b>の都道府県は？`, x.p, pool.map(y => y.p), { key: 'kc:' + x.p, hint, steps: [`${x.c} → ${x.p}`], short: `${x.c}はどこの県庁所在地`, chk: { t: 'kc', p: x.p } });
  }
  function qChiho(ctx) {
    const list = PREF.filter(x => x.r !== 0);
    const x = ctx.pickItem(list, x => 'ch:' + x.p);
    const wr = REG.map((r, i) => [r, Math.abs(i - x.r) + Math.random() * 0.5]).filter(([r]) => r !== REG[x.r]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(a => a[0]);
    return choiceQ(`<b>${x.p}</b>は、7地方区分で何地方？`, REG[x.r], wr, { key: 'ch:' + x.p, hint: '北から：北海道・東北・関東・中部・近畿・中国・四国・九州。三重県は近畿、山梨・長野・静岡は中部。',
      steps: [`${x.p} → ${REG[x.r]}（${PREF.filter(y => y.r === x.r).map(y => base(y.p)).join('・')}）`], short: `${x.p}は何地方`, chk: { t: 'ch', p: x.p } });
  }

  // ================================================================ 地理：雨温図（日本・世界）
  // 特ちょうがわかるように作った月ごとの気温（℃）と降水量（mm）。出すたびに少しだけゆらす
  const JCLIM = {
    hokkaido: { name: '北海道の気候', t: [-4, -3, 1, 7, 12, 16, 20, 22, 18, 12, 5, -1], p: [100, 85, 75, 60, 60, 65, 95, 120, 130, 105, 105, 105], why: '冬の寒さが厳しく（1月は0℃より下）、梅雨がないので6月の降水量が少ない。' },
    nihonkai: { name: '日本海側の気候', t: [3, 3, 6, 12, 17, 21, 25, 27, 23, 17, 11, 6], p: [270, 170, 150, 110, 110, 160, 220, 150, 210, 180, 250, 300], why: '冬（12・1月）の降水量（雪）が多い。北西の季節風が日本海で水分を含み、山地にぶつかるため。' },
    taiheiyo: { name: '太平洋側の気候', t: [5, 6, 9, 14, 19, 22, 26, 27, 24, 18, 13, 8], p: [50, 60, 115, 130, 140, 170, 155, 170, 210, 200, 95, 55], why: '夏から秋に降水量が多く（梅雨・台風・南東の季節風）、冬は晴れて乾燥する。' },
    chuo: { name: '中央高地（内陸）の気候', t: [0, 1, 4, 10, 16, 20, 24, 25, 20, 13, 7, 2], p: [35, 45, 80, 75, 100, 130, 135, 95, 125, 100, 55, 30], why: '一年中降水量が少なく、夏と冬の気温の差が大きい。冬は0℃近くまで下がる。' },
    setouchi: { name: '瀬戸内の気候', t: [5, 6, 9, 15, 20, 23, 27, 29, 24, 18, 12, 7], p: [35, 50, 85, 90, 115, 170, 180, 90, 140, 80, 55, 35], why: '一年中降水量が少なく、冬もおだやか（5℃くらい）。中国山地と四国山地が季節風を遮るため。' },
    nansei: { name: '南西諸島の気候', t: [17, 17, 19, 21, 24, 27, 29, 29, 27, 25, 22, 19], p: [100, 115, 140, 165, 230, 250, 140, 240, 260, 150, 110, 100], why: '一年中暖かく（1月でも15℃以上）、降水量が多い（梅雨・台風）。' }
  };
  const WCLIM = {
    nettai: { name: '熱帯', t: [26, 27, 27, 28, 28, 27, 27, 27, 27, 27, 27, 26], p: [240, 220, 250, 260, 200, 170, 160, 180, 170, 200, 250, 260], why: '一番寒い月でも18℃以上。一年中暑い。' },
    kansou: { name: '乾燥帯', t: [14, 16, 20, 25, 30, 33, 34, 34, 31, 26, 20, 15], p: [8, 6, 5, 3, 1, 0, 0, 0, 0, 2, 5, 8], why: '一年中雨がほとんど降らない（年降水量がとても少ない）。' },
    ontai: { name: '温帯', t: [4, 6, 10, 15, 20, 25, 28, 28, 24, 18, 12, 6], p: [50, 60, 90, 100, 110, 170, 150, 140, 110, 60, 50, 40], why: '四季があり、一番寒い月も－3℃より上。日本の多くの地域と同じ。' },
    reitai: { name: '冷帯（亜寒帯）', t: [-9, -8, -2, 6, 13, 17, 19, 17, 11, 5, -1, -6], p: [50, 40, 35, 40, 50, 80, 90, 80, 70, 65, 55, 50], why: '冬はとても寒い（－3℃より下）が、夏は10℃より上になる。タイガ（針葉樹林）が広がる。' },
    kantai: { name: '寒帯', t: [-26, -27, -26, -18, -6, 2, 5, 4, 0, -9, -18, -23], p: [5, 5, 5, 5, 5, 8, 20, 25, 15, 12, 7, 5], why: '一番暖かい月でも10℃より下。' }
  };
  const r1 = x => Math.round(x * 10) / 10;
  function wiggle(c) { const dt = (Math.random() - 0.5) * 1.6; return { t: c.t.map(v => r1(v + dt + (Math.random() - 0.5) * 0.4)), p: c.p.map(v => Math.max(0, Math.round(v * (0.93 + Math.random() * 0.14)))) }; }
  /** 雨温図（棒：降水量、線：気温）。数はゆらした値 */
  function uonSVG(d) {
    const W = 320, H = 224, L = 38, R = 40, Tp = 28, B = 30, w = W - L - R, h = H - Tp - B;
    const tmin = -30, tmax = 40, pmax = 400;
    const ty = v => Tp + h * (tmax - v) / (tmax - tmin), py = v => Tp + h * (1 - Math.min(v, pmax) / pmax);
    const bx = i => L + w * (i + 0.15) / 12, bw = w * 0.7 / 12, cx = i => L + w * (i + 0.5) / 12;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" style="max-width:100%" role="img" aria-label="雨温図"><rect x="${L}" y="${Tp}" width="${w}" height="${h}" fill="none" stroke="#475569"/>`;
    for (let v = tmin; v <= tmax; v += 10) { const y = ty(v); s += `<line x1="${L}" y1="${y}" x2="${L + w}" y2="${y}" stroke="#334155" stroke-width="0.6"/><text x="${L - 4}" y="${y + 4}" font-size="10" text-anchor="end" fill="#fca5a5">${v}</text>`; }
    for (let v = 0; v <= pmax; v += 100) s += `<text x="${L + w + 4}" y="${py(v) + 4}" font-size="10" fill="#7dd3fc">${v}</text>`;
    d.p.forEach((v, i) => { s += `<rect x="${bx(i)}" y="${py(v)}" width="${bw}" height="${Tp + h - py(v)}" fill="#38bdf8" opacity="0.8"/>`; });
    s += `<polyline fill="none" stroke="#f87171" stroke-width="2.2" points="${d.t.map((v, i) => `${cx(i)},${ty(v)}`).join(' ')}"/>`;
    d.t.forEach((v, i) => { s += `<circle cx="${cx(i)}" cy="${ty(v)}" r="2.4" fill="#f87171"/>`; });
    for (let i = 0; i < 12; i++) s += `<text x="${cx(i)}" y="${H - B + 13}" font-size="10" text-anchor="middle" fill="#cbd5e1">${i + 1}</text>`;
    s += `<text x="4" y="13" font-size="11" fill="#fca5a5">気温（℃）</text><text x="${W - 4}" y="13" font-size="11" text-anchor="end" fill="#7dd3fc">降水量（mm）</text><text x="${L + w / 2}" y="${H - 3}" font-size="10" text-anchor="middle" fill="#94a3b8">月</text></svg>`;
    return s;
  }
  const sum = a => a.reduce((x, y) => x + y, 0);
  function climQ(table, key, label, hint) {
    const ids = Object.keys(table), id = pick(ids), c = table[id], d = wiggle(c);
    const yearT = r1(sum(d.t) / 12), yearP = sum(d.p);
    const q = choiceQ(`この雨温図は、どの気候？`, c.name, ids.filter(x => x !== id).map(x => table[x].name), {
      fig: uonSVG(d) + `<div class="sub">年平均気温 約${yearT}℃・年降水量 約${yearP}mm</div>`,
      key: key + id, hint, steps: [`${c.name}：${c.why}`], short: `雨温図（${c.name}）`, chk: { t: key, id, d } });
    return q;
  }
  const qUon = () => climQ(JCLIM, 'uj:', '日本の気候', '①1月が15℃以上 → 南西諸島 ②1月が0℃よりずっと下 → 北海道 ③冬の降水量が夏より多い → 日本海側 ④一年中少なくて冬が0℃近く → 中央高地 ⑤一年中少なくて冬がおだやか → 瀬戸内 ⑥夏に多く冬に少ない → 太平洋側');
  const qSekai = () => climQ(WCLIM, 'uw:', '世界の気候帯', '①一番暖かい月が10℃より下 → 寒帯 ②一番寒い月が18℃以上 → 熱帯 ③雨がほとんど降らない → 乾燥帯 ④冬が－3℃より下 → 冷帯 ⑤どれでもない → 温帯');

  // ================================================================ 地理：地形図
  const SCALES = [[25000, '2万5千分の1'], [50000, '5万分の1']];
  function qShuku() {
    const r = Math.random();
    const [S, sn] = pick(SCALES);
    if (r < 0.2) {
      const iv = S === 25000 ? 10 : 20;
      return { kind: 'num', stem: `${sn}の地形図で、主曲線（細い等高線）は何mごとに引かれている？`, fields: [{ exact: iv, dp: 0, unit: 'm' }], key: 'tk:' + S,
        hint: '2万5千分の1は10mごと、5万分の1は20mごと（計曲線はその5倍）。', steps: [`${sn} → 主曲線 ${iv}mごと、計曲線 ${iv * 5}mごと`], short: `${sn}の主曲線`, chk: { t: 'iv', S } };
    }
    if (r < 0.6) {
      const cm = int(1, 16) / 2;   // 0.5cm きざみ
      const m = cm * S / 100;
      return { kind: 'num', stem: `${sn}の地形図で、地図上の長さが <b>${cm}cm</b>。実際の距離は何m？`, fields: [{ exact: m, dp: 0, unit: 'm' }], key: 'sk:' + S,
        hint: '実際の距離 ＝ 地図上の長さ × 縮尺の分母。cm を m にするには 100 で割る。', steps: [`${cm}cm × ${S} ＝ ${cm * S}cm ＝ ${m}m`], short: `${sn}で${cm}cm`, chk: { t: 'm', S, cm } };
    }
    const cm = int(1, 16) / 2, m = cm * S / 100;
    return { kind: 'num', stem: `実際の距離が <b>${m >= 1000 ? (m / 1000) + 'km' : m + 'm'}</b> のとき、${sn}の地形図では何cm？`, fields: [{ exact: cm, dp: 1, unit: 'cm' }], key: 'sk:' + S,
      hint: '地図上の長さ ＝ 実際の距離 ÷ 縮尺の分母。m を cm にすると 100倍。', steps: [`${m}m ＝ ${m * 100}cm、${m * 100} ÷ ${S} ＝ ${cm}cm`], short: `${sn}で${m}m`, chk: { t: 'cm', S, m } };
  }

  // ================================================================ 公民：三権
  const BR = ['国会', '内閣', '裁判所'];
  // v1.2.0：解説に「流れで読む」の公共の単元へのリンク（公共のデータがあるときだけ）。問題文・答え・記録のキーは変えていない
  const hasP = () => { try { return !!(window.Nagare && window.Nagare.unitMeta && window.Nagare.unitMeta('P01')); } catch (e) { return false; } };
  const readP = (q, uid, sid) => { if (q && hasP()) q.note = `${q.note ? q.note + '<br>' : ''}<a class="nread" href="流れで読む.html#u=${uid}${sid ? '&s=' + sid : ''}">📖 流れで読む（公共 ${uid}）</a>`; return q; };
  const numUnit = q => /憲法改正|生存権/.test(q) ? (/生存権/.test(q) ? 'P06' : 'P04') : /戦争の放棄|施行された/.test(q) ? 'P04' : /地方自治/.test(q) ? 'P10' : /裁判員|最高裁判所/.test(q) ? 'P09' : /選挙権|立候補/.test(q) ? 'P07' : 'P08';
  const disp = x => x.replace('もとづいて', '基づいて').replace('あたえる', '与える').replace('ふくめて', '含めて').replace('使われはじめた', '使われ始めた');   // WORK の文と NUMS の問いは記録のキーなので、見た目だけ変える
  const WORK = [
    ['法律を制定する', 0], ['予算を議決する', 0], ['内閣総理大臣を指名する', 0], ['条約を承認する', 0], ['弾劾裁判所を設置する', 0], ['憲法改正を発議する', 0], ['国政調査権を使って政治を調べる', 0],
    ['法律にもとづいて政治を行う（行政）', 1], ['予算を作成して国会に出す', 1], ['外国と条約を締結する', 1], ['最高裁判所の長官を指名する', 1], ['最高裁判所の長官以外の裁判官を任命する', 1], ['政令を定める', 1], ['天皇の国事行為に助言と承認をあたえる', 1],
    ['争いごとや犯罪について裁判をする', 2], ['法律が憲法に違反していないか、具体的な事件の裁判で判断する', 2]
  ].map(([w, b]) => ({ w, b }));
  function qSanken(ctx) {
    const x = ctx.pickItem(WORK, x => 'sw:' + x.w);
    const cs = BR.slice();
    return { kind: 'choice', stem: `「<b>${disp(x.w)}</b>」のは、どこ？`, choices: cs, ans: x.b, key: 'sw:' + x.w,
      hint: '国会＝法律をつくる（立法）、内閣＝法律に基づいて行う（行政）、裁判所＝裁く（司法）。「指名」「承認」「議決」は国会が多い。', steps: [`${disp(x.w)} → ${BR[x.b]}`], short: disp(x.w), chk: { t: 'sw', w: x.w } };
  }
  // おさえあい：[から, へ, 内容]（国民も入れる）
  const ARROW = [['国会', '内閣', '内閣不信任の決議'], ['内閣', '国会', '衆議院の解散'], ['国会', '裁判所', '弾劾裁判（裁判官をやめさせるかの裁判）'], ['裁判所', '国会', '違憲立法審査（法律が憲法に違反していないかの審査）'],
    ['内閣', '裁判所', '最高裁判所の長官の指名・その他の裁判官の任命'], ['裁判所', '内閣', '命令・規則・処分が憲法に違反していないかの審査'], ['国民', '国会', '選挙'], ['国民', '内閣', '世論'], ['国民', '裁判所', '最高裁判所の裁判官の国民審査']];
  function qYokusei(ctx) {
    const x = ctx.pickItem(ARROW, x => 'ar:' + x[0] + x[1]);
    const arrow = a => `${a[0]} → ${a[1]}`;
    if (Math.random() < 0.5) return choiceQ(`三権分立の図で、<b>${arrow(x)}</b> の矢印にあてはまるのは？`, x[2], ARROW.filter(y => y !== x).map(y => y[2]), { key: 'ar:' + x[0] + x[1],
      hint: '「どこが、どこに、何をする」で考える。国会は内閣を信任しない、内閣は衆議院を解散できる…', steps: [`${arrow(x)}：${x[2]}`], short: arrow(x), chk: { t: 'ar', i: ARROW.indexOf(x) } });
    return choiceQ(`「<b>${x[2]}</b>」は、どこからどこへの働きかけ？`, arrow(x), ARROW.filter(y => y !== x).map(arrow), { key: 'ar:' + x[0] + x[1],
      hint: '「どこが、どこに、何をする」で考える。', steps: [`${x[2]}：${arrow(x)}`], short: x[2], chk: { t: 'ar', i: ARROW.indexOf(x) } });
  }
  // 数で覚える政治のしくみ [問い, 答え, 単位, 説明]
  const NUMS = [
    ['衆議院議員の任期は何年？', 4, '年', '衆議院 4年（解散あり）、参議院 6年（解散なし）'], ['参議院議員の任期は何年？', 6, '年', '参議院 6年。3年ごとに半数を選ぶ'], ['参議院は何年ごとに議員の半数を選挙する？', 3, '年', '任期6年、3年ごとに半数改選'],
    ['衆議院の議員の定数は何人？（2026年現在）', 465, '人', '衆議院 465人（小選挙区289・比例代表176）。2026年12月に、比例代表を31減らして434人にする法律が成立した（2027年の夏以降に始まる見込み。それまでは465人）'], ['参議院の議員の定数は何人？（2026年現在）', 248, '人', '参議院 248人（選挙区148・比例代表100）'],
    ['選挙権は何歳以上？', 18, '歳', '2016年から18歳以上'], ['衆議院議員に立候補できる（被選挙権）のは何歳以上？', 25, '歳', '衆議院・市町村長・地方議員は25歳以上、参議院・知事は30歳以上'],
    ['参議院議員に立候補できるのは何歳以上？', 30, '歳', '参議院と都道府県知事は30歳以上'], ['都道府県知事に立候補できるのは何歳以上？', 30, '歳', '参議院と都道府県知事は30歳以上'], ['市町村長に立候補できるのは何歳以上？', 25, '歳', '市町村長・地方議会の議員・衆議院は25歳以上'],
    ['衆議院が解散されると、解散の日から何日以内に総選挙を行う？', 40, '日', '解散 → 40日以内に総選挙 → 30日以内に特別会'], ['衆議院の総選挙の日から何日以内に特別会（特別国会）を開く？', 30, '日', '特別会では内閣総理大臣を指名する'],
    ['常会（通常国会）の会期は何日間？', 150, '日', '毎年1月に召集、150日間'], ['衆議院で内閣不信任の決議が可決されたら、内閣は何日以内に衆議院を解散しないと総辞職？', 10, '日', '10日以内に解散か総辞職'],
    ['参議院が予算を受け取ってから何日以内に議決しないと、衆議院の議決が国会の議決になる？', 30, '日', '予算・条約は30日、内閣総理大臣の指名は10日'], ['内閣総理大臣の指名で、衆議院の議決のあと参議院が何日以内に議決しないと、衆議院の議決が国会の議決になる？', 10, '日', '予算・条約は30日、首相の指名は10日'],
    ['参議院が否決した法律案は、衆議院が出席議員の何分の2以上で再び可決すると法律になる？（□分の2の□）', 3, '', '出席議員の3分の2以上で再可決'], ['憲法改正の発議には、各議院の総議員の何分の2以上の賛成が必要？（□分の2の□）', 3, '', '各議院の総議員の3分の2以上 → 国民投票で過半数'],
    ['地方自治で、条例の制定・改廃を求める直接請求に必要な署名は、有権者の何分の1以上？（□分の1の□）', 50, '', '条例の制定・改廃と監査は50分の1以上、首長・議員の解職と議会の解散は原則3分の1以上'],
    ['地方自治で、首長や議員の解職（リコール）を求める直接請求に必要な署名は、原則として有権者の何分の1以上？（□分の1の□）', 3, '', '解職・解散は原則3分の1以上（選挙管理委員会へ）'],
    ['裁判員裁判は、裁判官3人と裁判員何人で行う？（原則）', 6, '人', '裁判官3人＋裁判員6人。重い犯罪の刑事裁判の第一審'], ['最高裁判所の裁判官は、長官をふくめて何人？', 15, '人', '長官1人＋裁判官14人'],
    ['生存権（健康で文化的な最低限度の生活を営む権利）は、日本国憲法の第何条？', 25, '条', '第25条 生存権'], ['戦争の放棄（平和主義）を定めているのは、日本国憲法の第何条？', 9, '条', '第9条 戦争の放棄'],
    ['日本国憲法が施行された（使われはじめた）のは西暦何年？', 1947, '年', '1946年11月3日公布、1947年5月3日施行']
  ].map(([q, a, u, why]) => ({ q, a, u, why }));
  function qSuji(ctx) {
    const x = ctx.pickItem(NUMS, x => 'nm:' + x.q);
    return { kind: 'num', stem: disp(x.q), fields: [{ exact: x.a, dp: 0, unit: x.u }], key: 'nm:' + x.q, hint: '数字は組で覚えると楽：衆4・参6・半数3、解散40・特別会30、予算30・首相指名10。', steps: [x.why.includes(String(x.a)) ? x.why : `${x.a}${x.u}。${x.why}`], short: (t => t.length > 34 ? t.slice(0, 33) + '…' : t)(disp(x.q).replace(/（.*?）/g, '')), chk: { t: 'nm', q: x.q } };
  }
  // 基本的人権
  const RIGHTS = [
    ['思想・良心の自由', '自由権', '精神の自由'], ['信教の自由', '自由権', '精神の自由'], ['集会・結社・表現の自由', '自由権', '精神の自由'], ['学問の自由', '自由権', '精神の自由'],
    ['奴隷的拘束・苦役からの自由', '自由権', '身体の自由'], ['法律の定める手続きによらなければ刑罰を受けない', '自由権', '身体の自由'], ['令状がなければ逮捕されない', '自由権', '身体の自由'],
    ['居住・移転・職業選択の自由', '自由権', '経済活動の自由'], ['財産権', '自由権', '経済活動の自由'],
    ['生存権', '社会権'], ['教育を受ける権利', '社会権'], ['勤労の権利', '社会権'], ['団結権・団体交渉権・団体行動権（労働基本権）', '社会権'],
    ['法の下の平等', '平等権'], ['両性の本質的平等', '平等権'],
    ['選挙権', '参政権'], ['被選挙権', '参政権'], ['最高裁判所の裁判官の国民審査', '参政権'], ['憲法改正の国民投票', '参政権'],
    ['裁判を受ける権利', '請求権'], ['国家賠償請求権', '請求権'], ['刑事補償請求権', '請求権'],
    ['環境権', '新しい人権'], ['知る権利', '新しい人権'], ['プライバシーの権利', '新しい人権'], ['自己決定権', '新しい人権']
  ].map(([r, c, s]) => ({ r, c, s }));
  const RCLS = ['自由権', '社会権', '平等権', '参政権', '請求権', '新しい人権'];
  function qJinken(ctx) {
    const free = RIGHTS.filter(x => x.s);
    if (Math.random() < 0.25) {
      const x = ctx.pickItem(free, x => 'jk:' + x.r);
      return { kind: 'choice', stem: `「<b>${x.r}</b>」は、自由権のうちのどれ？`, choices: ['精神の自由', '身体の自由', '経済活動の自由'], ans: ['精神の自由', '身体の自由', '経済活動の自由'].indexOf(x.s), key: 'jk:' + x.r,
        hint: '心の中・考えを外に出す自由 → 精神、体を不当にしばられない → 身体、住む所・仕事・財産 → 経済活動', steps: [`${x.r} → ${x.s}`], short: x.r, chk: { t: 'jf', r: x.r } };
    }
    const x = ctx.pickItem(RIGHTS, x => 'jk:' + x.r);
    return choiceQ(`「<b>${x.r}</b>」は、基本的人権のどれにあたる？`, x.c, RCLS, { key: 'jk:' + x.r,
      hint: '国から自由 → 自由権、人間らしい生活を国に求める → 社会権、政治に参加 → 参政権、人権が侵されたときに国に求める → 請求権、憲法に書かれていないが新しく主張 → 新しい人権', steps: [`${x.r} → ${x.c}${x.s ? '（' + x.s + '）' : ''}`], short: x.r, chk: { t: 'jk', r: x.r } });
  }
  // ドント式
  const PARTY = ['A党', 'B党', 'C党', 'D党'];
  function dhondt(votes, seats) {
    const qs = [];
    votes.forEach((v, i) => { for (let k = 1; k <= seats; k++) qs.push({ i, q: v / k }); });
    qs.sort((a, b) => b.q - a.q);
    const out = votes.map(() => 0); qs.slice(0, seats).forEach(x => out[x.i]++);
    return { out, last: qs[seats - 1].q, next: qs[seats].q, qs };
  }
  function qDonto() {
    for (let tries = 0; tries < 100; tries++) {
      const np = int(3, 4), seats = int(4, 7);
      const votes = Array.from({ length: np }, () => int(2, 60) * 100).sort((a, b) => b - a);
      if (new Set(votes).size < np) continue;
      const r = dhondt(votes, seats);
      if (Math.abs(r.last - r.next) < 1e-9) continue;   // 同じ数で分けられないものは出さない
      const ask = int(0, np - 1);
      const table = `<table class="htable"><tr><th></th>${votes.map((_, i) => `<th>${PARTY[i]}</th>`).join('')}</tr><tr><td>得票数</td>${votes.map(v => `<td>${v.toLocaleString('ja-JP')}</td>`).join('')}</tr></table>`;
      const rows = [1, 2, 3].map(k => `÷${k}：${votes.map((v, i) => `${PARTY[i]} ${Math.round(v / k * 10) / 10}`).join('、')}`);
      return { kind: 'num', stem: `比例代表で定数 <b>${seats}人</b>。ドント式で議席を分けると、<b>${PARTY[ask]}</b>は何議席？${table}`, fields: [{ exact: r.out[ask], dp: 0, unit: '議席' }], key: 'dh:' + seats,
        hint: '各党の得票数を 1・2・3…で割り、大きい数から順に定数の数だけ議席を与える。', steps: [...rows, `大きい順に${seats}つ → ${PARTY.slice(0, np).map((p, i) => `${p} ${r.out[i]}`).join('、')}`, '衆議院の比例代表は、2027年の夏以降に別の分け方（修正サンラグ式）に変わる見込み。参議院の比例代表は、ドント式のまま'], short: `ドント式（定数${seats}）`, chk: { t: 'dh', votes, seats, ask } };
    }
    return null;
  }
  // 為替
  function qKawase() {
    const r = Math.random();
    if (r < 0.3) {
      const a = int(8, 15) * 10; let b; do { b = int(8, 15) * 10; } while (b === a);
      const right = b < a ? '円高' : '円安';
      return { kind: 'choice', stem: `1ドル＝${a}円 から 1ドル＝${b}円 になった。これは円高？円安？`, choices: ['円高', '円安'], ans: right === '円高' ? 0 : 1, key: 'kw:dir',
        hint: '1ドルを買うのに必要な円が少なくなる ＝ 円の値打ちが上がった ＝ 円高。', steps: [`1ドルが${a}円→${b}円：${b < a ? '少ない円で1ドルが買える' : '多くの円が必要'} → ${right}`], short: `${a}円→${b}円`, chk: { t: 'dir', a, b } };
    }
    if (r < 0.5) {
      const it = pick([['輸出が中心の会社（日本で作って外国で売る）', 1], ['輸入が中心の会社（外国から買って日本で売る）', 0], ['外国へ旅行する日本人', 0], ['日本へ旅行に来る外国人', 1]]);
      const up = Math.random() < 0.5;
      const good = up ? it[1] === 0 : it[1] === 1;   // 円高で有利なのは輸入・日本人の海外旅行
      return { kind: 'choice', stem: `<b>${up ? '円高' : '円安'}</b>になると、${it[0]}にとって、ふつうは有利？不利？`, choices: ['有利', '不利'], ans: good ? 0 : 1, key: 'kw:eff',
        hint: '円高 ＝ 円が強い。外国のものが安く買える（輸入・海外旅行に有利）、日本のものは外国で高くなる（輸出に不利）。円安はその反対。', steps: [`${up ? '円高' : '円安'} → ${it[0]}は${good ? '有利' : '不利'}`], short: `${up ? '円高' : '円安'}と${it[0].replace(/（.*?）/, '')}`, chk: { t: 'eff', i: it[0], up } };
    }
    const rate = int(8, 16) * 10;
    if (r < 0.75) {
      const usd = int(2, 50) * 10;
      return { kind: 'num', stem: `1ドル＝${rate}円のとき、${usd}ドルの品物は何円？`, fields: [{ exact: usd * rate, dp: 0, unit: '円' }], key: 'kw:yen', hint: 'ドル × 1ドルあたりの円', steps: [`${usd} × ${rate} ＝ ${usd * rate}円`], short: `${usd}ドルは何円`, chk: { t: 'yen', rate, usd } };
    }
    const usd = int(2, 50) * 10, yen = usd * rate;
    return { kind: 'num', stem: `1ドル＝${rate}円のとき、${yen.toLocaleString('ja-JP')}円は何ドル？`, fields: [{ exact: usd, dp: 0, unit: 'ドル' }], key: 'kw:usd', hint: '円 ÷ 1ドルあたりの円', steps: [`${yen} ÷ ${rate} ＝ ${usd}ドル`], short: `${yen}円は何ドル`, chk: { t: 'usd', rate, yen } };
  }

  P.groups.push(
    { id: 'chiri', name: '地理の基本', icon: '🗺', feature: 'chiri', note: '時差・都道府県と地方・雨温図（日本の気候と世界の気候帯）・地形図の縮尺',
      sections: [{ name: '時差', topics: ['jisa', 'jikoku'] }, { name: '日本の都道府県', topics: ['kencho', 'chiho'] }, { name: '気候（雨温図）', topics: ['uon', 'sekai'] }, { name: '地形図', topics: ['shuku'] }],
      topics: [
        T('jisa', '時差は何時間？', qJisa, '経度15度で1時間'), T('jikoku', '時差で時刻を求める', qJikoku, `${CITIES.length - 1}の都市`),
        T('kencho', '県庁所在地', qKencho, `県名と違う${DIFF.length}`), T('chiho', '7地方区分', qChiho, '46都府県'),
        T('uon', '日本の気候（雨温図）', qUon, '6つの気候'), T('sekai', '世界の気候帯（雨温図）', qSekai, '熱帯〜寒帯'),
        T('shuku', '縮尺と等高線', qShuku, '2万5千分の1・5万分の1')
      ] },
    { id: 'koumin', name: '公民の基本', icon: '🏛', feature: 'koumin', note: '三権分立・数で覚える政治のしくみ・基本的人権・選挙（ドント式）・為替',
      sections: [{ name: '政治のしくみ', topics: ['sanken', 'yokusei', 'suji'] }, { name: '人権', topics: ['jinken'] }, { name: '選挙・経済', topics: ['donto', 'kawase'] }],
      topics: [
        T('sanken', '三権の仕事', c => readP(qSanken(c), 'P09'), `${WORK.length}の仕事`), T('yokusei', '三権の抑え合い', c => readP(qYokusei(c), 'P09'), '国民も含めて9本の矢印'), T('suji', '数で覚える政治のしくみ', c => { const q = qSuji(c); return readP(q, numUnit(q && q.chk && q.chk.q || '')); }, `${NUMS.length}問`),
        T('jinken', '基本的人権の分類', c => readP(qJinken(c), 'P05'), `${RIGHTS.length}の権利`), T('donto', 'ドント式', c => readP(qDonto(c), 'P07', 'S2-b2'), '議席の分け方'), T('kawase', '為替（円高・円安）', c => readP(qKawase(c), 'P19', 'S2-a2'), '円高・円安と計算')
      ] }
  );
  window.SHAKAI_MORE = { version: '1.2.0', CITIES, PREF, DIFF, REG, JCLIM, WCLIM, WORK, BR, ARROW, NUMS, RIGHTS, RCLS, dhondt, disp };
})();
