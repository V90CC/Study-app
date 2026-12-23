// =========================================================================
// rika_pack.js v1.3.0（2026-12-23 解説の最後に答えの位まで丸めた数を足した・列の多い表をスマホの幅に・文字を漢字に）／v1.2.1（2026-12-23 波のグラフの目盛りの数字が波の線に重ならないようにした）／v1.2.0（2026-12-22 高校 物理基礎・化学基礎の計算を「計算（高校）」タブに追加）／v1.1.0（2026-12-22 物理・化学・生物・地学の大分類に組みかえ）／v1.0.0（2026-12-15）— 理科トレーナーの教材パック（計算問題。数は毎回コードで作る）
//  各問題は chk（問題に出した数）を持つ。test/test_rika.js が、chk から別の計算で答えを確かめる。
//  数の答えは exact（正確な値）と dp（小数第何位まで）。四捨五入して合えば○（study_kit.js）。
// =========================================================================
(function () {
  'use strict';
  const R = (x, dp) => { const m = Math.pow(10, dp || 0); return Math.round((x + 1e-9) * m) / m; };
  const F = x => String(R(x, 6));                       // 数を文字に（余分な0を出さない）
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const dpNote = dp => dp === 1 ? '（小数第2位を四捨五入して、小数第1位まで）' : dp === 2 ? '（小数第3位を四捨五入して、小数第2位まで）' : dp === 0 ? '（小数第1位を四捨五入して、整数で）' : '';
  // 解説が細かい数で終わっているとき（＝ 1.667 N）、答えの位まで丸めた数（→ 1.7 N）を足す
  function endStep(q) {
    const f = q && q.kind === 'num' && q.fields.length === 1 ? q.fields[0] : null;
    if (!f || f.sig || f.e != null || typeof f.exact !== 'number' || !q.steps || !q.steps.length) return q;
    const v = R(f.exact, f.dp || 0), all = q.steps.join(' ').replace(/<[^>]+>/g, '');
    const has = x => all.split(x).some((p, i, a) => i < a.length - 1 && !/[\d.]$/.test(p) && !/^[\d.]/.test(a[i + 1]));
    if (Math.abs(v - f.exact) < 1e-9 || has(String(v)) || has(v.toFixed(f.dp || 0))) return q;
    q.steps = q.steps.slice(0, -1).concat(`${q.steps[q.steps.length - 1]} → ${v.toFixed(f.dp || 0)}${f.unit ? ' ' + f.unit : ''}`);
    return q;
  }
  const Q = (o) => Object.assign({ kind: 'num' }, o);
  const fld = (exact, unit, dp, pre) => ({ exact, unit, dp: dp || 0, pre });
  const tbl = (head, rows) => `<table class="htable${head.length > 6 ? ' wide' : ''}"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

  // ---------------------------------------------------------------- 中1 身のまわりの物質
  const MATS = [['アルミニウム', 2.70], ['鉄', 7.87], ['銅', 8.96], ['水', 1.00], ['エタノール', 0.79], ['氷', 0.92], ['金', 19.3], ['ガラス', 2.5]];
  function density() {
    const v = pick(['rho', 'rho', 'm', 'V', 'which']);
    if (v === 'rho') {
      const V = int(2, 40) * 5, m = int(20, 2000) / 10 * 5;   // 質量は 0.5g きざみ
      return Q({ stem: `体積 ${V} cm³、質量 ${F(m)} g の物質の密度は何 g/cm³ ですか。${dpNote(2)}`, fields: [fld(m / V, 'g/cm³', 2)],
        hint: '密度 ＝ 質量 ÷ 体積（1cm³ あたりの質量）', idea: '密度は「1cm³ あたり何 g か」。', steps: [`密度 ＝ ${F(m)} ÷ ${V}`, `＝ ${F(R(m / V, 4))}… → ${F(R(m / V, 2))} g/cm³`], chk: { t: 'density', want: 'rho', m, V } });
    }
    const [name, rho] = pick(MATS.slice(0, 6));
    if (v === 'm') {
      const V = int(2, 60);
      return Q({ stem: `${name}（密度 ${rho.toFixed(2)} g/cm³）${V} cm³ の質量は何 g ですか。${dpNote(1)}`, fields: [fld(rho * V, 'g', 1)],
        hint: '質量 ＝ 密度 × 体積', steps: [`質量 ＝ ${rho.toFixed(2)} × ${V}`, `＝ ${F(R(rho * V, 2))} → ${F(R(rho * V, 1))} g`], chk: { t: 'density', want: 'm', rho, V } });
    }
    if (v === 'V') {
      const V = int(2, 50), m = R(rho * V, 2);
      return Q({ stem: `${name}（密度 ${rho.toFixed(2)} g/cm³）が ${F(m)} g あります。体積は何 cm³ ですか。${dpNote(1)}`, fields: [fld(m / rho, 'cm³', 1)],
        hint: '体積 ＝ 質量 ÷ 密度', steps: [`体積 ＝ ${F(m)} ÷ ${rho.toFixed(2)}`, `＝ ${F(R(m / rho, 2))} → ${F(R(m / rho, 1))} cm³`], chk: { t: 'density', want: 'V', rho, m } });
    }
    // どの物質か
    const cand = [MATS[0], MATS[1], MATS[2], MATS[7]];
    const ans = int(0, cand.length - 1);
    const V = int(2, 20) * 2, m = R(cand[ans][1] * V, 1);
    return { kind: 'choice', stem: `ある金属の塊は、体積 ${V} cm³、質量 ${F(m)} g でした。下の表から、この物質はどれと考えられますか。${tbl(['物質', '密度（g/cm³）'], cand.map(c => [c[0], c[1].toFixed(2)]))}`,
      choices: cand.map(c => c[0]), ans, hint: 'まず密度（質量 ÷ 体積）を計算して、表と比べる。', steps: [`密度 ＝ ${F(m)} ÷ ${V} ＝ ${F(R(m / V, 2))} g/cm³`, `表で近いのは ${cand[ans][0]}（${cand[ans][1].toFixed(2)}）`], chk: { t: 'which', m, V, list: cand.map(c => c[1]) } };
  }
  function concentration() {
    const v = pick(['pct', 'solute', 'water', 'dilute']);
    if (v === 'pct') {
      const s = int(1, 12) * 5, w = int(4, 30) * 5;
      return Q({ stem: `水 ${w} g に食塩 ${s} g を溶かしました。この食塩水の質量パーセント濃度は何％ですか。${dpNote(1)}`, fields: [fld(s / (s + w) * 100, '％', 1)],
        hint: '濃度 ＝ 溶質 ÷（溶質 ＋ 溶媒）× 100。分母は「溶液全体」。', idea: '水だけで割らないのがポイント。', steps: [`溶液の質量 ＝ ${s} ＋ ${w} ＝ ${s + w} g`, `濃度 ＝ ${s} ÷ ${s + w} × 100 ＝ ${F(R(s / (s + w) * 100, 2))} → ${F(R(s / (s + w) * 100, 1))} ％`], chk: { t: 'conc', want: 'pct', s, w } });
    }
    if (v === 'solute') {
      const tot = int(2, 20) * 20, p = pick([2, 4, 5, 8, 10, 12, 15, 20, 25]);
      return Q({ stem: `${p}％の砂糖水 ${tot} g には、砂糖が何 g 溶けていますか。`, fields: [fld(tot * p / 100, 'g', 1)],
        hint: '溶質 ＝ 溶液 × 濃度 ÷ 100', steps: [`${tot} × ${p} ÷ 100 ＝ ${F(tot * p / 100)} g`], chk: { t: 'conc', want: 'solute', tot, p } });
    }
    if (v === 'water') {
      const p = pick([5, 10, 20, 25]), s = int(1, 10) * p / 5 * 1;
      const tot = s * 100 / p;
      return Q({ stem: `食塩 ${F(s)} g を使って ${p}％の食塩水を作ります。水は何 g 必要ですか。`, fields: [fld(tot - s, 'g', 1)],
        hint: 'まず「食塩水全体」が何 g になるかを求める（食塩 ÷ 濃度 × 100）。', steps: [`食塩水全体 ＝ ${F(s)} ÷ ${p} × 100 ＝ ${F(tot)} g`, `水 ＝ ${F(tot)} − ${F(s)} ＝ ${F(tot - s)} g`], chk: { t: 'conc', want: 'water', s, p } });
    }
    const p1 = pick([10, 12, 15, 20]), tot = int(2, 10) * 50, add = int(1, 8) * 50;
    return Q({ stem: `${p1}％の食塩水 ${tot} g に水 ${add} g を加えると、濃度は何％になりますか。${dpNote(1)}`, fields: [fld(tot * p1 / 100 / (tot + add) * 100, '％', 1)],
      hint: '水を加えても、溶けている食塩の量は変わらない。', steps: [`食塩 ＝ ${tot} × ${p1} ÷ 100 ＝ ${F(tot * p1 / 100)} g`, `全体 ＝ ${tot} ＋ ${add} ＝ ${tot + add} g`, `${F(tot * p1 / 100)} ÷ ${tot + add} × 100 ＝ ${F(R(tot * p1 / (tot + add), 2))} → ${F(R(tot * p1 / (tot + add), 1))} ％`], chk: { t: 'conc', want: 'dilute', p1, tot, add } });
  }
  const SOL = { '硝酸カリウム': { 20: 31.6, 40: 63.9, 60: 109.2 }, 'ミョウバン': { 20: 11.4, 40: 23.8, 60: 57.4 }, '塩化ナトリウム': { 20: 35.8, 40: 36.3, 60: 37.1 } };
  function solubility() {
    const name = pick(['硝酸カリウム', '硝酸カリウム', 'ミョウバン', '塩化ナトリウム']), s = SOL[name];
    const [hi, lo] = pick([[60, 20], [60, 40], [40, 20]]);
    const w = pick([50, 100, 100, 200]);
    const v = pick(['cool', 'max']);
    const table = tbl(['水の温度', '20℃', '40℃', '60℃'], [['100g の水に溶ける量（g）', s[20], s[40], s[60]]]);
    if (v === 'max') {
      return Q({ stem: `${hi}℃の水 ${w} g に、${name}は最大で何 g 溶けますか。${Math.abs(R(s[hi] * w / 100, 1) - s[hi] * w / 100) > 1e-9 ? dpNote(1) : ''}${table}`, fields: [fld(s[hi] * w / 100, 'g', 1)],
        hint: '表は「水100g」のときの量。水の量に合わせて比で考える。', steps: [`${s[hi]} × ${w} ÷ 100 ＝ ${F(R(s[hi] * w / 100, 2))} g`], chk: { t: 'sol', want: 'max', S1: s[hi], w } });
    }
    const out = (s[hi] - s[lo]) * w / 100;
    return Q({ stem: `${hi}℃の水 ${w} g に${name}を溶けるだけ溶かし、${lo}℃まで冷やしました。出てくる結晶は何 g ですか。${dpNote(1)}${table}`, fields: [fld(out, 'g', 1)],
      hint: `溶けていた量（${hi}℃）− 溶けていられる量（${lo}℃）。水が ${w} g なら表の ${w / 100} 倍。`, idea: '冷やすと、溶けきれなくなった分が結晶になる（再結晶）。',
      steps: [`水100g なら ${s[hi]} − ${s[lo]} ＝ ${F(R(s[hi] - s[lo], 1))} g`, `水 ${w} g なので × ${w / 100} → ${F(R(out, 2))} g`], chk: { t: 'sol', want: 'cool', S1: s[hi], S2: s[lo], w } });
  }

  // ---------------------------------------------------------------- 中1 光・音・力
  function sound() {
    const v = pick(['thunder', 'echo', 'speed']);
    if (v === 'thunder') {
      const t = int(2, 12) + pick([0, 0.5]);
      return Q({ stem: `いなずまが光ってから ${F(t)} 秒後に雷の音が聞こえました。雷が落ちた場所までの距離は何 m ですか。音の速さは 340 m/s とします。`, fields: [fld(340 * t, 'm')],
        hint: '距離 ＝ 速さ × 時間（光はすぐ届くと考える）', steps: [`340 × ${F(t)} ＝ ${F(340 * t)} m`], chk: { t: 'sound', want: 'thunder', tt: t } });
    }
    if (v === 'echo') {
      const t = int(2, 10) * 0.5 + 0.5 * pick([0, 1]);
      return Q({ stem: `山に向かって大きな声を出すと、${F(t)} 秒後にこだまが聞こえました。山までの距離は何 m ですか。音の速さは 340 m/s とします。`, fields: [fld(340 * t / 2, 'm')],
        hint: '音は「行って帰ってくる」。片道はその半分。', steps: [`往復 ＝ 340 × ${F(t)} ＝ ${F(340 * t)} m`, `片道 ＝ ${F(340 * t)} ÷ 2 ＝ ${F(340 * t / 2)} m`], chk: { t: 'sound', want: 'echo', tt: t } });
    }
    const sp = pick([330, 335, 340, 345, 1500]), t = pick([2, 3, 4, 5, 6]), d = sp * t;
    return Q({ stem: `${d} m 離れた場所で鳴らした音が、${t} 秒後に聞こえました。音の速さは何 m/s ですか。`, fields: [fld(d / t, 'm/s')],
      hint: '速さ ＝ 距離 ÷ 時間', steps: [`${d} ÷ ${t} ＝ ${F(d / t)} m/s`], chk: { t: 'sound', want: 'speed', d, tt: t } });
  }
  function hooke() {
    const k = pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);   // 1N で何 cm 伸びるか
    const v = pick(['len', 'force', 'total']);
    const f1 = pick([0.2, 0.4, 0.5, 1, 2]), x1 = R(k * f1, 2);
    if (v === 'len') {
      const f2 = pick([0.3, 0.6, 0.8, 1.2, 1.5, 2.5, 3]);
      return Q({ stem: `ばねに ${F(f1)} N の力を加えると ${F(x1)} cm 伸びました。${F(f2)} N の力を加えると何 cm 伸びますか。`, fields: [fld(k * f2, 'cm', 1)],
        hint: 'ばねの伸びは、加えた力に比例する（フックの法則）。', steps: [`1N あたり ${F(x1)} ÷ ${F(f1)} ＝ ${F(k)} cm`, `${F(k)} × ${F(f2)} ＝ ${F(R(k * f2, 2))} cm`], chk: { t: 'hooke', want: 'len', f1, x1, f2 } });
    }
    if (v === 'force') {
      const x2 = R(k * pick([0.3, 0.6, 1.2, 1.5, 2.5, 3]), 2);
      return Q({ stem: `ばねに ${F(f1)} N の力を加えると ${F(x1)} cm 伸びました。このばねを ${F(x2)} cm 伸ばすには、何 N の力が必要ですか。`, fields: [fld(x2 / k, 'N', 1)],
        hint: '伸びと力は比例。1N で何 cm 伸びるかを先に。', steps: [`1N あたり ${F(k)} cm`, `${F(x2)} ÷ ${F(k)} ＝ ${F(R(x2 / k, 2))} N`], chk: { t: 'hooke', want: 'force', f1, x1, x2 } });
    }
    const L0 = int(6, 20), g = pick([50, 100, 150, 200, 300]);   // おもり g（100g = 1N）
    return Q({ stem: `自然の長さが ${L0} cm のばねに、100 g のおもりをつるすと ${F(k)} cm 伸びます。${g} g のおもりをつるすと、ばね全体の長さは何 cm になりますか。`, fields: [fld(L0 + k * g / 100, 'cm', 1)],
      hint: 'まず「伸び」を求めて、自然の長さに足す。', steps: [`伸び ＝ ${F(k)} × ${g / 100} ＝ ${F(R(k * g / 100, 2))} cm`, `長さ ＝ ${L0} ＋ ${F(R(k * g / 100, 2))} ＝ ${F(R(L0 + k * g / 100, 2))} cm`], chk: { t: 'hooke', want: 'total', L0, k, g } });
  }
  function pressure() {
    const v = pick(['block', 'block', 'find']);
    const a = int(2, 10) * 2, b = int(2, 10) * 2, c = int(2, 10) * 2;
    const massG = pick([400, 600, 800, 1000, 1200, 1600, 2000, 2400, 3000]);
    if (v === 'block') {
      const [p, q] = pick([[a, b], [b, c], [a, c]]);
      const area = p * q / 10000, N = massG / 100;
      return Q({ stem: `質量 ${massG} g の直方体（${a} cm × ${b} cm × ${c} cm）を、${p} cm × ${q} cm の面を下にして置きました。床が受ける圧力は何 Pa ですか。100 g の物体に働く重力を 1 N とします。${dpNote(0)}`, fields: [fld(N / area, 'Pa', 0)],
        hint: '圧力（Pa）＝ 力（N）÷ 面積（m²）。cm² は 10000 で割ると m²。', idea: '単位を N と m² にそろえるのが大事。',
        steps: [`力 ＝ ${massG} ÷ 100 ＝ ${F(N)} N`, `面積 ＝ ${p} × ${q} ＝ ${p * q} cm² ＝ ${F(area)} m²`, `圧力 ＝ ${F(N)} ÷ ${F(area)} ＝ ${F(R(N / area, 2))} → ${F(R(N / area, 0))} Pa`], chk: { t: 'press', want: 'p', massG, p, q } });
    }
    const area = pick([0.01, 0.02, 0.04, 0.05, 0.1, 0.2]), P = pick([500, 1000, 1500, 2000, 2500, 3000]);
    return Q({ stem: `${F(area)} m² の面に ${P} Pa の圧力がかかっています。面を押す力は何 N ですか。`, fields: [fld(P * area, 'N', 1)],
      hint: '力 ＝ 圧力 × 面積', steps: [`${P} × ${F(area)} ＝ ${F(R(P * area, 3))} N`], chk: { t: 'press', want: 'f', P, area } });
  }

  // ---------------------------------------------------------------- 中1 大地の変化（地震）
  function quake() {
    const vp = pick([5, 6, 6, 7, 8]), vs = pick([3, 3.5, 4].filter(x => x < vp));
    const v = pick(['ps', 'dist', 'arrive', 'origin']);
    if (v === 'ps') {
      const dd = vs * vp * int(1, 6) * (vs === 3.5 ? 2 : 1);
      return Q({ stem: `P波の速さ ${vp} km/s、S波の速さ ${F(vs)} km/s とします。震源から ${F(dd)} km の地点の初期微動継続時間は何秒ですか。`, fields: [fld(dd / vs - dd / vp, '秒', 1)],
        hint: '初期微動継続時間 ＝ S波が届く時間 − P波が届く時間', steps: [`P波：${F(dd)} ÷ ${vp} ＝ ${F(R(dd / vp, 2))} 秒`, `S波：${F(dd)} ÷ ${F(vs)} ＝ ${F(R(dd / vs, 2))} 秒`, `差 ＝ ${F(R(dd / vs - dd / vp, 2))} 秒`], chk: { t: 'quake', want: 'ps', vp, vs, d: dd } });
    }
    if (v === 'dist') {
      const k = pick([6, 7, 7.5, 8, 8.5]), sec = int(4, 20);
      return Q({ stem: `ある地震では、初期微動継続時間が 1 秒長くなるごとに、震源からの距離が ${F(k)} km ずつ遠くなっていました（初期微動継続時間は震源からの距離に比例）。初期微動継続時間が ${sec} 秒の地点は、震源から何 km ですか。${dpNote(0)}`, fields: [fld(sec * k, 'km', 0)],
        hint: '「1秒 で何 km 分か」を考える（比例）。', steps: [`1秒あたり ${F(k)} km`, `${sec} × ${F(k)} ＝ ${F(R(sec * k, 2))} km`], chk: { t: 'quake', want: 'dist', k, sec } });
    }
    const h0 = int(5, 22), m0 = int(0, 50), s0 = int(0, 50);
    const toT = sec => { const tot = h0 * 3600 + m0 * 60 + s0 + sec; return [Math.floor(tot / 3600) % 24, Math.floor(tot / 60) % 60, Math.round(tot % 60)]; };
    const fmtT = a => `${a[0]}時${a[1]}分${a[2]}秒`;
    const dd = vp * int(2, 12) * (Number.isInteger(vs) ? vs : 7);   // P波・S波とも整数秒で届く距離
    const tP = dd / vp;
    if (v === 'arrive') {
      const tS = dd / vs;
      const a = toT(tS);
      return Q({ stem: `地震が ${h0}時${m0}分${s0}秒 に発生しました。S波の速さを ${F(vs)} km/s とすると、震源から ${dd} km の地点にS波が届くのは何時何分何秒ですか。`,
        fields: [fld(a[0], '時'), fld(a[1], '分'), fld(a[2], '秒')],
        hint: '届くまでの時間 ＝ 距離 ÷ 速さ。それを発生時刻に足す。', steps: [`${dd} ÷ ${F(vs)} ＝ ${F(R(tS, 2))} 秒`, `${h0}時${m0}分${s0}秒 ＋ ${F(R(tS, 0))} 秒 ＝ ${fmtT(a)}`], chk: { t: 'quake', want: 'arrive', h0, m0, s0, d: dd, v: vs } });
    }
    const a = toT(tP);
    return Q({ stem: `震源から ${dd} km の地点に、P波が ${fmtT(a)} に届きました。P波の速さを ${vp} km/s とすると、地震が発生したのは何時何分何秒ですか。`,
      fields: [fld(h0, '時'), fld(m0, '分'), fld(s0, '秒')], hint: 'P波が届くまでにかかった時間を、届いた時刻から引く。', steps: [`${dd} ÷ ${vp} ＝ ${F(tP)} 秒`, `${fmtT(a)} − ${F(tP)} 秒 ＝ ${h0}時${m0}分${s0}秒`], chk: { t: 'quake', want: 'origin', a, d: dd, v: vp } });
  }

  // ---------------------------------------------------------------- 中2 化学変化と原子・分子
  const OX = { cu: { name: '銅', ox: '酸化銅', m: 4, o: 1 }, mg: { name: 'マグネシウム', ox: '酸化マグネシウム', m: 3, o: 2 } };
  function oxide() {
    const k = pick(['cu', 'mg']), X = OX[k];
    const v = pick(['ox', 'o2', 'metal', 'left']);
    const unit = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.2]);   // 1「比の1」あたり
    const metal = R(X.m * unit, 2), oxy = R(X.o * unit, 2), oxm = R(metal + oxy, 2);
    const ratio = `${X.name}：酸素 ＝ ${X.m}：${X.o}`;
    if (v === 'ox') return Q({ stem: `${X.name} ${F(metal)} g を完全に酸化させると、${X.ox}は何 g できますか。（${ratio} の質量の比で結びつく）`, fields: [fld(oxm, 'g', 2)],
      hint: `${X.name}：${X.ox} ＝ ${X.m}：${X.m + X.o}`, steps: [`${X.name}：${X.ox} ＝ ${X.m}：${X.m + X.o}`, `${F(metal)} × ${X.m + X.o} ÷ ${X.m} ＝ ${F(oxm)} g`], chk: { t: 'ox', want: 'ox', k, metal } });
    if (v === 'o2') return Q({ stem: `${X.name} ${F(metal)} g を完全に酸化させました。結びついた酸素は何 g ですか。（${ratio}）`, fields: [fld(oxy, 'g', 2)],
      hint: '比を使う：酸素 ＝ 金属 × （酸素の比 ÷ 金属の比）', steps: [`${F(metal)} × ${X.o} ÷ ${X.m} ＝ ${F(oxy)} g`], chk: { t: 'ox', want: 'o2', k, metal } });
    if (v === 'metal') return Q({ stem: `${X.ox}を ${F(oxm)} g 作るには、${X.name}が何 g 必要ですか。（${ratio}）`, fields: [fld(metal, 'g', 2)],
      hint: `${X.name}：${X.ox} ＝ ${X.m}：${X.m + X.o}`, steps: [`${F(oxm)} × ${X.m} ÷ ${X.m + X.o} ＝ ${F(metal)} g`], chk: { t: 'ox', want: 'metal', k, oxm } });
    // 一部だけ反応
    const total = R(metal + X.m * pick([0.1, 0.2, 0.3, 0.4]), 2);
    const after = R(total + oxy, 2);
    return Q({ stem: `${X.name}の粉末 ${F(total)} g を加熱したところ、質量が ${F(after)} g になりました。まだ酸素と結びついていない${X.name}は何 g ですか。（${ratio}）`, fields: [fld(total - metal, 'g', 2)],
      hint: '増えた質量 ＝ 結びついた酸素。そこから反応した金属を求める。', idea: '反応しなかった分 ＝ 最初の金属 − 反応した金属',
      steps: [`結びついた酸素 ＝ ${F(after)} − ${F(total)} ＝ ${F(oxy)} g`, `反応した${X.name} ＝ ${F(oxy)} × ${X.m} ÷ ${X.o} ＝ ${F(metal)} g`, `残り ＝ ${F(total)} − ${F(metal)} ＝ ${F(R(total - metal, 2))} g`], chk: { t: 'ox', want: 'left', k, total, after } });
  }
  function massLaw() {
    const v = pick(['co2', 'fes']);
    if (v === 'co2') {
      const before = R(int(600, 1200) / 10, 1), gas = R(int(3, 30) / 10 * pick([1, 0.5]) + 0.2, 1);
      return Q({ stem: `炭酸水素ナトリウムと薄い塩酸を、ふたをしない容器で反応させました。反応前の全体の質量は ${F(before)} g、反応後は ${F(R(before - gas, 1))} g でした。発生して空気中に出ていった二酸化炭素は何 g ですか。`, fields: [fld(gas, 'g', 1)],
        hint: '質量保存の法則：減った分 ＝ 出ていった気体', steps: [`${F(before)} − ${F(R(before - gas, 1))} ＝ ${F(gas)} g`], chk: { t: 'mass', want: 'co2', before, after: R(before - gas, 1) } });
    }
    const u = pick([0.5, 1, 1.5, 2, 2.5, 3]), fe = R(7 * u, 1);
    return Q({ stem: `鉄と硫黄は 7：4 の質量の比で結びついて硫化鉄になります。鉄 ${F(fe)} g と過不足なく反応する硫黄は何 g ですか。`, fields: [fld(4 * u, 'g', 1)],
      hint: '鉄：硫黄 ＝ 7：4', steps: [`${F(fe)} × 4 ÷ 7 ＝ ${F(R(4 * u, 2))} g`], chk: { t: 'mass', want: 'fes', fe } });
  }

  // ---------------------------------------------------------------- 中2 電流
  const svg = (w, hgt, body) => `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" style="max-width:100%"><g stroke="#e2e8f0" stroke-width="2" fill="none">${body}</g></svg>`;
  const res = (x, y, label, vert) => vert ? `<rect x="${x - 8}" y="${y}" width="16" height="40" fill="#0b1220"/><text x="${x + 14}" y="${y + 25}" fill="#fde68a" stroke="none" font-size="14">${label}</text>` : `<rect x="${x}" y="${y - 8}" width="44" height="16" fill="#0b1220"/><text x="${x + 22}" y="${y - 14}" fill="#fde68a" stroke="none" font-size="14" text-anchor="middle">${label}</text>`;
  const batt = (x, y, label) => `<line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 14}"/><line x1="${x + 8}" y1="${y - 7}" x2="${x + 8}" y2="${y + 7}" stroke-width="4"/><text x="${x + 4}" y="${y + 30}" fill="#a5f3fc" stroke="none" font-size="13" text-anchor="middle">${label}</text>`;
  function figSeries(r1, r2, V) { return svg(260, 150, `<polyline points="30,30 230,30 230,110 134,110"/><polyline points="126,110 30,110 30,30"/>${res(55, 30, r1 + 'Ω')}${res(150, 30, r2 + 'Ω')}${batt(126, 110, V + 'V')}`); }
  function figParallel(r1, r2, V) { return svg(260, 190, `<polyline points="30,30 230,30"/><polyline points="30,90 230,90"/><polyline points="30,30 30,150 126,150"/><polyline points="134,150 230,150 230,30"/>${res(108, 30, r1 + 'Ω')}${res(108, 90, r2 + 'Ω')}<line x1="230" y1="30" x2="230" y2="90"/><line x1="30" y1="30" x2="30" y2="90"/>${batt(126, 150, V + 'V')}`); }
  function ohm() {
    const v = pick(['V', 'I', 'R', 'mA']);
    const R0 = pick([2, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50]), I = pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.5, 2]);
    const V = R(R0 * I, 2);
    if (v === 'V') return Q({ stem: `${R0} Ω の抵抗に ${F(I)} A の電流が流れています。抵抗にかかる電圧は何 V ですか。`, fields: [fld(V, 'V', 2)], hint: '電圧 ＝ 抵抗 × 電流（V ＝ R × I）', steps: [`${R0} × ${F(I)} ＝ ${F(V)} V`], chk: { t: 'ohm', want: 'V', R: R0, I } });
    if (v === 'I') return Q({ stem: `${R0} Ω の抵抗に ${F(V)} V の電圧をかけました。流れる電流は何 A ですか。`, fields: [fld(I, 'A', 2)], hint: '電流 ＝ 電圧 ÷ 抵抗（I ＝ V ÷ R）', steps: [`${F(V)} ÷ ${R0} ＝ ${F(I)} A`], chk: { t: 'ohm', want: 'I', R: R0, V } });
    if (v === 'R') return Q({ stem: `ある抵抗に ${F(V)} V の電圧をかけると、${F(I)} A の電流が流れました。抵抗は何 Ω ですか。`, fields: [fld(R0, 'Ω', 1)], hint: '抵抗 ＝ 電圧 ÷ 電流（R ＝ V ÷ I）', steps: [`${F(V)} ÷ ${F(I)} ＝ ${R0} Ω`], chk: { t: 'ohm', want: 'R', V, I } });
    const mA = Math.round(I * 1000);
    return Q({ stem: `ある抵抗に ${F(V)} V の電圧をかけると、${mA} mA の電流が流れました。抵抗は何 Ω ですか。`, fields: [fld(R0, 'Ω', 1)], hint: 'mA は 1000 で割って A にしてから計算。', steps: [`${mA} mA ＝ ${F(I)} A`, `${F(V)} ÷ ${F(I)} ＝ ${R0} Ω`], chk: { t: 'ohm', want: 'R', V, I: mA / 1000 } });
  }
  function series() {
    const r1 = pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]), r2 = pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30]);
    const I = pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 1]), V = R((r1 + r2) * I, 2);
    const v = pick(['Rt', 'I', 'V1']);
    const fig = figSeries(r1, r2, F(V));
    if (v === 'Rt') return Q({ stem: `${r1} Ω と ${r2} Ω の抵抗を直列につなぎました。全体の抵抗は何 Ω ですか。`, fig, fields: [fld(r1 + r2, 'Ω')], hint: '直列：全体の抵抗 ＝ たし算', steps: [`${r1} ＋ ${r2} ＝ ${r1 + r2} Ω`], chk: { t: 'ser', want: 'Rt', r1, r2 } });
    if (v === 'I') return Q({ stem: `図のように ${r1} Ω と ${r2} Ω の抵抗を直列につなぎ、${F(V)} V の電源につなぎました。回路に流れる電流は何 A ですか。`, fig, fields: [fld(I, 'A', 2)], hint: '全体の抵抗を出してから、I ＝ V ÷ R。直列では電流はどこも同じ。', steps: [`全体の抵抗 ＝ ${r1} ＋ ${r2} ＝ ${r1 + r2} Ω`, `${F(V)} ÷ ${r1 + r2} ＝ ${F(I)} A`], chk: { t: 'ser', want: 'I', r1, r2, V } });
    return Q({ stem: `図の回路（${r1} Ω と ${r2} Ω の直列、電源 ${F(V)} V）で、${r1} Ω の抵抗にかかる電圧は何 V ですか。`, fig, fields: [fld(r1 * I, 'V', 2)], hint: '電流を出してから、その抵抗だけで V ＝ R × I。', steps: [`電流 ＝ ${F(V)} ÷ ${r1 + r2} ＝ ${F(I)} A`, `${r1} × ${F(I)} ＝ ${F(R(r1 * I, 2))} V`], chk: { t: 'ser', want: 'V1', r1, r2, V } });
  }
  const PAIRS = [[2, 2], [3, 6], [4, 4], [4, 12], [5, 20], [6, 3], [6, 6], [6, 12], [10, 10], [10, 15], [12, 4], [12, 6], [20, 5], [20, 20], [30, 15], [30, 60], [20, 30], [8, 24], [10, 40]];
  function parallel() {
    const [r1, r2] = pick(PAIRS), V = pick([3, 6, 6, 12, 1.5, 9, 4.5]);
    const v = pick(['It', 'I1', 'Rt']);
    const fig = figParallel(r1, r2, F(V));
    const Rt = r1 * r2 / (r1 + r2);
    if (v === 'I1') return Q({ stem: `図のように ${r1} Ω と ${r2} Ω の抵抗を並列につなぎ、${F(V)} V の電源につなぎました。${r1} Ω の抵抗に流れる電流は何 A ですか。${dpNote(2)}`, fig, fields: [fld(V / r1, 'A', 2)], hint: '並列では、どの抵抗にも電源と同じ電圧がかかる。', steps: [`${r1} Ω にかかる電圧は ${F(V)} V`, `${F(V)} ÷ ${r1} ＝ ${F(R(V / r1, 3))} A`], chk: { t: 'par', want: 'I1', r1, r2, V } });
    if (v === 'It') return Q({ stem: `図の回路（${r1} Ω と ${r2} Ω の並列、電源 ${F(V)} V）で、電源から流れ出る電流は何 A ですか。${dpNote(2)}`, fig, fields: [fld(V / r1 + V / r2, 'A', 2)], hint: 'それぞれの抵抗の電流を出して、たす。', steps: [`${F(V)} ÷ ${r1} ＝ ${F(R(V / r1, 3))} A`, `${F(V)} ÷ ${r2} ＝ ${F(R(V / r2, 3))} A`, `合計 ${F(R(V / r1 + V / r2, 3))} A`], chk: { t: 'par', want: 'It', r1, r2, V } });
    return Q({ stem: `${r1} Ω と ${r2} Ω の抵抗を並列につなぎました。全体の抵抗は何 Ω ですか。${dpNote(1)}`, fig, fields: [fld(Rt, 'Ω', 1)], hint: '並列：全体の抵抗 ＝ （かけ算）÷（たし算）。どちらの抵抗よりも小さくなる。', steps: [`${r1} × ${r2} ÷ （${r1} ＋ ${r2}）`, `＝ ${r1 * r2} ÷ ${r1 + r2} ＝ ${F(R(Rt, 2))} Ω`], chk: { t: 'par', want: 'Rt', r1, r2 } });
  }
  function power() {
    const v = pick(['P', 'I', 'Wh', 'J']);
    if (v === 'P') { const V = pick([1.5, 3, 6, 12, 100]), I = pick([0.2, 0.5, 1, 1.5, 2, 3, 4]); return Q({ stem: `${F(V)} V の電圧をかけると ${F(I)} A の電流が流れる電熱線の電力は何 W ですか。`, fields: [fld(V * I, 'W', 1)], hint: '電力（W）＝ 電圧（V）× 電流（A）', steps: [`${F(V)} × ${F(I)} ＝ ${F(R(V * I, 2))} W`], chk: { t: 'pow', want: 'P', V, I } }); }
    if (v === 'I') { const P = pick([100, 200, 400, 600, 800, 1000, 1200]); return Q({ stem: `「100 V ${P} W」と書かれた電気器具を 100 V で使いました。流れる電流は何 A ですか。`, fields: [fld(P / 100, 'A', 1)], hint: '電流 ＝ 電力 ÷ 電圧', steps: [`${P} ÷ 100 ＝ ${F(P / 100)} A`], chk: { t: 'pow', want: 'I', P, V: 100 } }); }
    if (v === 'Wh') { const P = pick([40, 60, 100, 600, 800, 1200]), h = pick([0.5, 1, 1.5, 2, 3, 5]); return Q({ stem: `${P} W の電気器具を ${F(h)} 時間使いました。電力量は何 Wh ですか。`, fields: [fld(P * h, 'Wh')], hint: '電力量（Wh）＝ 電力（W）× 時間（h）', steps: [`${P} × ${F(h)} ＝ ${F(P * h)} Wh`], chk: { t: 'pow', want: 'Wh', P, h } }); }
    const P = pick([2, 3, 4, 5, 6, 8, 9, 12]), m = pick([1, 2, 3, 5, 10]);
    return Q({ stem: `${P} W の電熱線に ${m} 分間電流を流しました。発生した熱量は何 J ですか。`, fields: [fld(P * m * 60, 'J')], hint: '熱量（J）＝ 電力（W）× 時間（秒）。分は 60 倍して秒に。', steps: [`${m} 分 ＝ ${m * 60} 秒`, `${P} × ${m * 60} ＝ ${P * m * 60} J`], chk: { t: 'pow', want: 'J', P, min: m } });
  }
  function heat() {
    const v = pick(['dT', 'J', 'W']);
    const g = pick([50, 100, 100, 150, 200]), dT = pick([1, 2, 3, 4, 5, 6, 8, 10]);
    const J = 4.2 * g * dT;
    if (v === 'dT') { const P = pick([2, 3, 4, 5, 6, 8, 10, 12]), sec = pick([210, 300, 420, 600, 840]), JJ = P * sec; return Q({ stem: `${P} W の電熱線で水 ${g} g を ${sec} 秒温めました。水の温度は何℃上がりますか。発生した熱はすべて水を温めるのに使われ、水 1 g を 1℃上げるのに 4.2 J 必要とします。${dpNote(1)}`, fields: [fld(JJ / (4.2 * g), '℃', 1)], hint: 'まず熱量（J ＝ W × 秒）、それを「4.2 × 水の g」で割る。', steps: [`熱量 ＝ ${P} × ${sec} ＝ ${JJ} J`, `上がる温度 ＝ ${JJ} ÷ （4.2 × ${g}）＝ ${F(R(JJ / (4.2 * g), 2))} ℃`], chk: { t: 'heat', want: 'dT', P, sec, g } }); }
    if (v === 'J') return Q({ stem: `水 ${g} g の温度を ${dT}℃上げるのに必要な熱量は何 J ですか。水 1 g を 1℃上げるのに 4.2 J 必要とします。`, fields: [fld(J, 'J', 1)], hint: '熱量 ＝ 4.2 × 水の g × 上がった温度', steps: [`4.2 × ${g} × ${dT} ＝ ${F(R(J, 2))} J`], chk: { t: 'heat', want: 'J', g, dT } });
    const sec = pick([210, 300, 420, 600, 840]);
    return Q({ stem: `ある電熱線で水 ${g} g を ${sec} 秒温めると、温度が ${dT}℃上がりました。電熱線の電力は何 W ですか。熱はすべて水に使われ、水 1 g を 1℃上げるのに 4.2 J とします。${dpNote(1)}`, fields: [fld(J / sec, 'W', 1)], hint: '水がもらった熱量（J）÷ 時間（秒）＝ 電力（W）', steps: [`熱量 ＝ 4.2 × ${g} × ${dT} ＝ ${F(R(J, 2))} J`, `${F(R(J, 2))} ÷ ${sec} ＝ ${F(R(J / sec, 3))} W`], chk: { t: 'heat', want: 'W', g, dT, sec } });
  }

  // ---------------------------------------------------------------- 中2 天気
  const SAT = { 0: 4.8, 5: 6.8, 10: 9.4, 15: 12.8, 20: 17.3, 25: 23.1, 30: 30.4 };
  const satTable = () => tbl(['気温（℃）', ...Object.keys(SAT)], [['飽和水蒸気量（g/m³）', ...Object.values(SAT)]]);
  function humidity() {
    const temps = Object.keys(SAT).map(Number);
    const v = pick(['hum', 'vap', 'dew', 'drop']);
    if (v === 'hum') { const T = pick(temps.slice(2)), lo = pick(temps.filter(x => x < T)); const vap = SAT[lo]; return Q({ stem: `気温 ${T}℃ の空気 1 m³ に、水蒸気が ${vap} g 含まれています。湿度は何％ですか。${dpNote(0)}${satTable()}`, fields: [fld(vap / SAT[T] * 100, '％', 0)], hint: '湿度 ＝ 含まれる水蒸気量 ÷ その気温の飽和水蒸気量 × 100', steps: [`${vap} ÷ ${SAT[T]} × 100 ＝ ${F(R(vap / SAT[T] * 100, 2))} → ${F(R(vap / SAT[T] * 100, 0))} ％`], chk: { t: 'hum', want: 'hum', T, vap } }); }
    if (v === 'vap') { const T = pick(temps.slice(1)), h = pick([40, 50, 60, 70, 80]); return Q({ stem: `気温 ${T}℃、湿度 ${h}％ の空気 1 m³ には、何 g の水蒸気が含まれていますか。${dpNote(1)}${satTable()}`, fields: [fld(SAT[T] * h / 100, 'g', 1)], hint: '水蒸気量 ＝ 飽和水蒸気量 × 湿度 ÷ 100', steps: [`${SAT[T]} × ${h} ÷ 100 ＝ ${F(R(SAT[T] * h / 100, 2))} g`], chk: { t: 'hum', want: 'vap', T, h } }); }
    if (v === 'dew') { const T = pick(temps.slice(2)), lo = pick(temps.filter(x => x < T)); return { kind: 'choice', stem: `気温 ${T}℃ の空気 1 m³ に ${SAT[lo]} g の水蒸気が含まれています。この空気の露点は何℃ですか。${satTable()}`, choices: temps.filter(x => x <= T).map(x => x + '℃'), ans: temps.filter(x => x <= T).indexOf(lo), hint: '露点：含まれる水蒸気量が「ちょうど飽和水蒸気量」になる温度。表で同じ数をさがす。', steps: [`${SAT[lo]} g/m³ が飽和水蒸気量になるのは ${lo}℃`], chk: { t: 'hum', want: 'dew', vap: SAT[lo] } }; }
    const T = pick(temps.slice(3)), lo = pick(temps.filter(x => x < T - 5)), vapT = pick(temps.filter(x => x > lo && x <= T)), V = pick([1, 2, 5, 10, 50, 100]);
    return Q({ stem: `気温 ${T}℃、1 m³ あたり ${SAT[vapT]} g の水蒸気を含む空気 ${V} m³ を ${lo}℃ まで冷やしました。水滴になって出てくる水は何 g ですか。${dpNote(1)}${satTable()}`, fields: [fld((SAT[vapT] - SAT[lo]) * V, 'g', 1)], hint: '1 m³ あたり「含まれる量 − 冷やした温度の飽和水蒸気量」が水滴になる。', steps: [`1 m³ あたり ${SAT[vapT]} − ${SAT[lo]} ＝ ${F(R(SAT[vapT] - SAT[lo], 1))} g`, `${V} m³ で ${F(R((SAT[vapT] - SAT[lo]) * V, 2))} g`], chk: { t: 'hum', want: 'drop', vap: SAT[vapT], lo, V } });
  }

  // ---------------------------------------------------------------- 中3 運動とエネルギー
  function speed() {
    const v = pick(['avg', 'kmh', 'tape']);
    if (v === 'avg') { const d = pick([100, 150, 200, 300, 400, 1500]), t = pick([8, 10, 12.5, 16, 20, 25, 40, 50, 300]); return Q({ stem: `${d} m を ${F(t)} 秒で走りました。平均の速さは何 m/s ですか。${dpNote(1)}`, fields: [fld(d / t, 'm/s', 1)], hint: '速さ ＝ 距離 ÷ 時間', steps: [`${d} ÷ ${F(t)} ＝ ${F(R(d / t, 2))} m/s`], chk: { t: 'spd', want: 'avg', d, tt: t } }); }
    if (v === 'kmh') { const kmh = pick([18, 36, 54, 72, 90, 108, 3.6, 7.2]); return Q({ stem: `時速 ${F(kmh)} km は、秒速何 m ですか。`, fields: [fld(kmh / 3.6, 'm/s', 1)], hint: '1 km ＝ 1000 m、1 時間 ＝ 3600 秒。km/h を 3.6 で割ると m/s。', steps: [`${F(kmh)} × 1000 ÷ 3600 ＝ ${F(R(kmh / 3.6, 2))} m/s`], chk: { t: 'spd', want: 'kmh', kmh } }); }
    const hz = pick([50, 60]), dots = pick([5, 6, 10]), len = R(int(5, 80) / 10, 1);
    const dt = dots / hz;
    return Q({ stem: `1 秒間に ${hz} 回打点する記録タイマーで台車の運動を記録しました。${dots} 打点ごとに区切ったテープの長さが ${F(len)} cm でした。この区間の平均の速さは何 cm/s ですか。${dpNote(0)}`, fields: [fld(len / dt, 'cm/s', 0)], hint: `${dots} 打点にかかる時間 ＝ ${dots} ÷ ${hz} 秒`, steps: [`時間 ＝ ${dots} ÷ ${hz} ＝ ${F(R(dt, 4))} 秒`, `${F(len)} ÷ ${F(R(dt, 4))} ＝ ${F(R(len / dt, 2))} cm/s`], chk: { t: 'spd', want: 'tape', hz, dots, len } });
  }
  function work() {
    const v = pick(['W', 'P', 'pulley', 'slope']);
    const g = pick([200, 500, 1000, 1500, 2000, 3000, 5000]), N = g / 100, h = pick([0.5, 1, 1.2, 1.5, 2, 3]);
    if (v === 'W') return Q({ stem: `${g} g の物体を、ゆっくり ${F(h)} m 真上に持ち上げました。手がした仕事は何 J ですか。100 g の物体に働く重力を 1 N とします。`, fields: [fld(N * h, 'J', 1)], hint: '仕事（J）＝ 力（N）× 力の向きに動いた距離（m）', steps: [`力 ＝ ${F(N)} N`, `${F(N)} × ${F(h)} ＝ ${F(R(N * h, 2))} J`], chk: { t: 'work', want: 'W', g, h } });
    if (v === 'P') { const t = pick([2, 4, 5, 10, 20]); return Q({ stem: `${g} g の物体を ${F(h)} m 持ち上げるのに ${t} 秒かかりました。仕事率は何 W ですか。${dpNote(1)}`, fields: [fld(N * h / t, 'W', 1)], hint: '仕事率（W）＝ 仕事（J）÷ 時間（秒）', steps: [`仕事 ＝ ${F(N)} × ${F(h)} ＝ ${F(R(N * h, 2))} J`, `${F(R(N * h, 2))} ÷ ${t} ＝ ${F(R(N * h / t, 3))} W`], chk: { t: 'work', want: 'P', g, h, tt: t } }); }
    if (v === 'pulley') return Q({ stem: `動滑車を1つ使って、${g} g の物体を ${F(h)} m 持ち上げます。ひもを引く力は何 N で、ひもを何 m 引けばよいですか。滑車とひもの重さ・まさつは考えません。`, fields: [fld(N / 2, 'N', 1, '力'), fld(h * 2, 'm', 1, '引く長さ')], hint: '動滑車：力は半分、引く長さは2倍（仕事の大きさは同じ）。', steps: [`力 ＝ ${F(N)} ÷ 2 ＝ ${F(N / 2)} N`, `引く長さ ＝ ${F(h)} × 2 ＝ ${F(h * 2)} m`], chk: { t: 'work', want: 'pulley', g, h } });
    const L = h * pick([2, 2.5, 3, 4, 5]);
    return Q({ stem: `高さ ${F(h)} m、長さ ${F(L)} m のなめらかな斜面を使って、${g} g の物体をゆっくり引き上げます。斜面にそって引く力は何 N ですか。まさつは考えません。${dpNote(1)}`, fields: [fld(N * h / L, 'N', 1)], hint: '仕事の原理：真上に持ち上げる仕事 ＝ 斜面で引く仕事', steps: [`真上の仕事 ＝ ${F(N)} × ${F(h)} ＝ ${F(R(N * h, 2))} J`, `力 ＝ ${F(R(N * h, 2))} ÷ ${F(L)} ＝ ${F(R(N * h / L, 3))} N`], chk: { t: 'work', want: 'slope', g, h, L } });
  }

  // ---------------------------------------------------------------- 中3 化学・生命
  function neutral() {
    const a = pick([5, 10, 10, 15, 20]), b = pick([4, 6, 8, 10, 12, 15, 20, 25]);
    const v = pick(['need', 'scale']);
    if (v === 'need') { const a2 = pick([10, 15, 20, 25, 30, 40, 50]); return Q({ stem: `薄い塩酸 ${a} cm³ を中性にするのに、水酸化ナトリウム水溶液が ${b} cm³ 必要でした。同じ塩酸 ${a2} cm³ を中性にするには、同じ水酸化ナトリウム水溶液が何 cm³ 必要ですか。${dpNote(1)}`, fields: [fld(b * a2 / a, 'cm³', 1)], hint: '必要な量は、塩酸の量に比例する。', steps: [`${b} × ${a2} ÷ ${a} ＝ ${F(R(b * a2 / a, 2))} cm³`], chk: { t: 'neu', want: 'need', a, b, a2 } }); }
    const k = pick([2, 3]);
    return Q({ stem: `薄い塩酸 ${a} cm³ と水酸化ナトリウム水溶液 ${b} cm³ でちょうど中性になります。塩酸の濃さを ${k} 倍にしたものを ${a} cm³ 用意しました。中性にするのに同じ水酸化ナトリウム水溶液は何 cm³ 必要ですか。`, fields: [fld(b * k, 'cm³', 1)], hint: '塩酸が濃い ＝ 水素イオンが多い → 必要な水酸化ナトリウムも同じ倍率。', steps: [`${b} × ${k} ＝ ${b * k} cm³`], chk: { t: 'neu', want: 'scale', b, k } });
  }
  function genetics() {
    const v = pick(['f2', 'f2n', 'test']);
    const traits = pick([['丸い種子', 'しわのある種子', 'A', 'a'], ['黄色の子葉', '緑色の子葉', 'B', 'b'], ['背が高い', '背が低い', 'T', 't']]);
    const [dom, rec, D, d] = traits;
    if (v === 'f2') return { kind: 'choice', stem: `${dom}（${D}${D}）と${rec}（${d}${d}）をかけ合わせて子（${D}${d}）を作り、その子どうしをかけ合わせて孫を作りました。孫の「${dom}：${rec}」の数の比はどれに近くなりますか。`, choices: ['3：1', '1：1', '1：3', '2：1'], ans: 0, hint: `${D}${d} × ${D}${d} → ${D}${D}：${D}${d}：${d}${d} ＝ 1：2：1`, steps: [`${D}${D}：${D}${d}：${d}${d} ＝ 1：2：1`, `${D} があれば${dom}なので、${dom}：${rec} ＝ (1＋2)：1 ＝ 3：1`], chk: { t: 'gen', want: 'f2' } };
    if (v === 'f2n') { const n = pick([400, 800, 1200, 2000, 3000, 6000]); return Q({ stem: `子（${D}${d}）どうしをかけ合わせて孫が ${n} 個できました。このうち${rec}は、およそ何個と考えられますか。`, fields: [fld(n / 4, '個')], hint: `孫の比は ${dom}：${rec} ＝ 3：1`, steps: [`${rec}は全体の 1/4`, `${n} ÷ 4 ＝ ${n / 4} 個`], chk: { t: 'gen', want: 'f2n', n } }); }
    const n = pick([200, 400, 600, 1000]);
    return Q({ stem: `${D}${d} の個体と ${d}${d} の個体をかけ合わせて、子が ${n} 個できました。このうち${dom}は、およそ何個と考えられますか。`, fields: [fld(n / 2, '個')], hint: `${D}${d} × ${d}${d} → ${D}${d}：${d}${d} ＝ 1：1`, steps: [`${D}${d}：${d}${d} ＝ 1：1`, `${n} ÷ 2 ＝ ${n / 2} 個`], chk: { t: 'gen', want: 'test', n } });
  }

  // ---------------------------------------------------------------- 中3 地球と宇宙
  function stars() {
    const v = pick(['hour', 'month', 'both', 'combo', 'combo']);
    if (v === 'combo') {
      const m = int(1, 4), t0 = int(20, 23), d = int(1, Math.min(2 * m - 1, t0 - 19)), t1 = t0 - d;
      return Q({ stem: `ある星が、午後${t0 - 12}時に真南に見えました。${m} か月後の午後${t1 - 12}時には、この星は真南から西へ何度の位置に見えますか。`, fields: [fld(30 * m - 15 * d, '度')],
        hint: '1か月後の同じ時刻なら西へ 30°。時刻が1時間早いと、そこから東へ 15° 戻る。', steps: [`${m} か月後の午後${t0 - 12}時なら 30 × ${m} ＝ ${30 * m}° 西`, `${d} 時間早いので 15 × ${d} ＝ ${15 * d}° 戻る`, `${30 * m} − ${15 * d} ＝ ${30 * m - 15 * d}°`], chk: { t: 'star', want: 'combo', m, d } });
    }
    if (v === 'hour') { const h = pick([1, 2, 3, 4, 5, 6, 7, 8]); return Q({ stem: `北の空の星は、北極星を中心に反時計回りに動いて見えます。${h} 時間で何度動きますか。`, fields: [fld(15 * h, '度')], hint: '1日（24時間）で 360°。1時間では 360 ÷ 24 ＝ 15°。', steps: [`15 × ${h} ＝ ${15 * h} 度`], chk: { t: 'star', want: 'hour', h } }); }
    if (v === 'month') { const m = pick([1, 2, 3, 4, 6]); return Q({ stem: `同じ時刻に見える星の位置は、${m} か月後には何度動いていますか（年周運動）。`, fields: [fld(30 * m, '度')], hint: '1年（12か月）で 360°。1か月で 30°。', steps: [`30 × ${m} ＝ ${30 * m} 度`], chk: { t: 'star', want: 'month', m } }); }
    const m = pick([1, 2]), t0 = pick([21, 22, 23, 24]), ans = t0 - 2 * m;
    const say = t => t === 24 ? '午前0時' : `午後${t - 12}時`;
    return Q({ stem: `ある星が、${say(t0)}に真南に見えました。${m} か月後、この星が真南に見えるのは何時ですか（24時間制で答える。午後8時なら 20）。`, fields: [fld(ans, '時')], hint: '1か月で、同じ時刻に西へ 30° 進む ＝ 2時間早く同じ位置に来る。', steps: [`1か月で 2 時間早くなる`, `${t0} − 2 × ${m} ＝ ${ans} 時（${say(ans)}）`], chk: { t: 'star', want: 'both', m, t0 } });
  }

  // =======================================================================
  // v1.2.0（2026-12-22）高校 物理基礎・化学基礎の計算。
  //  有効数字：q.sig を持つ問題は「有効数字○桁」。欄は sf() で作る（dp は有効数字から決める。大きい・小さい数は □×10ⁿ の □ を答える：欄の e が指数）。
  //  答え合わせは今までと同じ（四捨五入して合えば○。くわしい数を入れても○）。
  //  定数は study/yougo2/rika/tools/consts.py の use の値だけ：g＝9.8 m/s²（gn）、N_A＝6.0×10²³ /mol（na）、22.4 L/mol（vm）、
  //  原子量（aw）、水の比熱 4.2 J/(g·K)（water_c）、水の密度 1.0 g/cm³（water_rho）、音の速さ 340 m/s（sound）、電気素量 1.6×10⁻¹⁹ C（e）、T＝t＋273（kelvin）、Kw（kw）。
  // =======================================================================
  const G9 = 9.8, NA = 6.0e23, VM = 22.4, CW = 4.2, QE = 1.6e-19, VS = 340;
  const SUPC = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  const sup = n => String(n).split('').map(c => SUPC[c] || c).join('');
  const sub = s => String(s).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const SQ3 = 1.73, SQ2 = 1.41;
  function expOf(x, n) {   // 有効数字 n 桁に丸めたときの 10 の指数
    let e = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
    const m = Math.round(Math.abs(x) / Math.pow(10, e - n + 1));
    if (m >= Math.pow(10, n)) e++;
    return e;
  }
  const isSci = (e, n) => e >= n || e < -3;
  /** 有効数字 n 桁の欄 */
  function sf(x, unit, n, pre) {
    const e = expOf(x, n);
    if (isSci(e, n)) return { exact: x / Math.pow(10, e), unit: `× 10${sup(e)}${unit ? ' ' + unit : ''}`, dp: n - 1, pre, e, sig: n };
    return { exact: x, unit, dp: Math.max(0, n - 1 - e), pre, sig: n };
  }
  /** 有効数字 n 桁の文字（2.0、0.50、1.3 × 10⁴ など） */
  function sg(x, n) {
    const e = expOf(x, n);
    if (isSci(e, n)) return `${(Math.abs(x) / Math.pow(10, e) * Math.sign(x)).toFixed(n - 1)} × 10${sup(e)}`;
    const dp = Math.max(0, n - 1 - e);
    return R(x, dp).toFixed(dp);
  }
  /** 途中の数（4桁くらいまで） */
  function nm(x) {
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e6 || a < 1e-4) { const e = Math.floor(Math.log10(a) + 1e-12); return `${Number((x / Math.pow(10, e)).toPrecision(4))} × 10${sup(e)}`; }
    return String(Number(x.toPrecision(4)));
  }
  /** 「19.6 ≒ 20」のように、計算の値と答え（有効数字 n 桁）をつなぐ */
  const ap = (x, n, unit) => { const a = nm(x), b = sg(x, n); return (a === b ? b : `${a} ≒ ${b}`) + (unit ? ' ' + unit : ''); };
  const QS = (o, n) => Object.assign({ kind: 'num', sig: n }, o);
  const gNote = '重力加速度の大きさは 9.8 m/s² とします。';

  // ---------------------------------------------------------------- 物理基礎 運動の表し方
  function hsUam() {
    const v = pick(['v', 'x', 'stop', 'a', 'kmh', 'vx']);
    const idea = '等加速度直線運動の3つの式：v ＝ v₀ ＋ at、x ＝ v₀t ＋ ½at²、v² − v₀² ＝ 2ax';
    if (v === 'v' || v === 'x') {
      const v0 = int(0, 15), a = pick([0.5, 1, 1.5, 2, 2.5, 3, 4]), t = int(2, 10);
      const start = v0 ? `一直線上を速さ ${v0} m/s で進んでいた物体が、` : '静止していた物体が、';
      if (v === 'v') { const ans = v0 + a * t;
        return Q({ stem: `${start}一定の加速度 ${F(a)} m/s² で加速しました。${t} 秒後の速さは何 m/s ですか。`, fields: [fld(ans, 'm/s')], hint: 'v ＝ v₀ ＋ at', idea,
          steps: [`v ＝ v₀ ＋ at ＝ ${v0} ＋ ${F(a)} × ${t}`, `＝ ${F(ans)} m/s`], chk: { t: 'uam', want: 'v', v0, a, tt: t } }); }
      const ans = v0 * t + a * t * t / 2;
      return Q({ stem: `${start}一定の加速度 ${F(a)} m/s² で加速しました。加速し始めてから ${t} 秒間に進んだ距離は何 m ですか。`, fields: [fld(ans, 'm')], hint: 'x ＝ v₀t ＋ ½at²', idea,
        steps: [`x ＝ v₀t ＋ ½at² ＝ ${v0} × ${t} ＋ ½ × ${F(a)} × ${t}²`, `＝ ${F(v0 * t)} ＋ ${F(a * t * t / 2)} ＝ ${F(ans)} m`], chk: { t: 'uam', want: 'x', v0, a, tt: t } });
    }
    if (v === 'stop' || v === 'kmh') {
      const kmh = v === 'kmh' ? pick([36, 54, 72, 90, 108]) : 0;
      const v0 = kmh ? kmh / 3.6 : pick([10, 12, 14, 15, 16, 18, 20, 24, 25, 30]), a = pick([2, 2.5, 4, 5]);
      const t = v0 / a, x = v0 * v0 / (2 * a);
      const lead = kmh ? `時速 ${kmh} km で走っていた車が` : `速さ ${v0} m/s で走っていた車が`;
      return Q({ stem: `${lead}、ブレーキをかけて一定の加速度（大きさ ${F(a)} m/s²）で減速し、止まりました。ブレーキをかけてから止まるまでの時間と距離を求めてください。`,
        fields: [fld(t, '秒', 0, '時間'), fld(x, 'm', 0, '距離')], hint: kmh ? 'まず km/h を m/s に直す（3.6 で割る）。止まる＝v ＝ 0。' : '止まる＝v ＝ 0。v ＝ v₀ − at と v² − v₀² ＝ −2ax を使う。', idea,
        steps: [...(kmh ? [`${kmh} km/h ＝ ${kmh} × 1000 ÷ 3600 ＝ ${F(v0)} m/s`] : []), `時間：0 ＝ ${F(v0)} − ${F(a)} × t より t ＝ ${F(R(t, 4))} 秒`, `距離：0² − ${F(v0)}² ＝ −2 × ${F(a)} × x より x ＝ ${F(v0 * v0)} ÷ ${F(2 * a)} ＝ ${F(R(x, 4))} m`],
        chk: { t: 'uam', want: 'stop', v0, a, kmh } });
    }
    if (v === 'a') {
      const v0 = int(0, 12), a = pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]), t = int(2, 8), v1 = v0 + a * t;
      return Q({ stem: `一直線上を進む物体の速さが、${t} 秒間で ${v0} m/s から ${F(v1)} m/s に一様に増えました。加速度の大きさは何 m/s² ですか。`, fields: [fld(a, 'm/s²')], hint: '加速度 ＝ 速度の変化 ÷ かかった時間', idea,
        steps: [`a ＝ (v − v₀) ÷ t ＝ (${F(v1)} − ${v0}) ÷ ${t}`, `＝ ${F(a)} m/s²`], chk: { t: 'uam', want: 'a', v0, v1, tt: t } });
    }
    const a = pick([1, 2, 4, 5]), v0 = int(0, 10), v1 = v0 + int(2, 12);
    const x = (v1 * v1 - v0 * v0) / (2 * a);
    return Q({ stem: `一定の加速度 ${a} m/s² で加速している物体の速さが、${v0} m/s から ${v1} m/s になりました。この間に進んだ距離は何 m ですか。`, fields: [fld(x, 'm')], hint: '時間がわからないときは v² − v₀² ＝ 2ax', idea,
      steps: [`${v1}² − ${v0}² ＝ 2 × ${a} × x`, `${v1 * v1 - v0 * v0} ＝ ${2 * a}x より x ＝ ${F(R(x, 4))} m`], chk: { t: 'uam', want: 'vx', v0, v1, a } });
  }
  function hsRel() {
    const v = pick(['river', 'river', 'same', 'opp', 'rain']);
    if (v === 'river') {
      const u = pick([0.5, 1, 1.5, 2]), vb = u + pick([1, 1.5, 2, 2.5, 3, 4]), d = pick([60, 90, 120, 150, 180, 240, 300]);
      return Q({ stem: `静水に対して ${F(vb)} m/s で進む船が、流れの速さ ${F(u)} m/s の川を進みます。川岸から見た、下るときの速さと、上るときの速さを求めてください。さらに、上りで ${d} m 進むのにかかる時間も求めてください。`,
        fields: [fld(vb + u, 'm/s', 0, '下り'), fld(vb - u, 'm/s', 0, '上り'), fld(d / (vb - u), '秒', 0, '上りの時間')], hint: '下りは「船の速さ ＋ 流れ」、上りは「船の速さ − 流れ」。', idea: '速度の合成：同じ向きは足し、逆向きは引く。',
        steps: [`下り：${F(vb)} ＋ ${F(u)} ＝ ${F(vb + u)} m/s`, `上り：${F(vb)} − ${F(u)} ＝ ${F(vb - u)} m/s`, `時間：${d} ÷ ${F(vb - u)} ＝ ${F(R(d / (vb - u), 4))} 秒`], chk: { t: 'rel', want: 'river', vb, u, d } });
    }
    if (v === 'same' || v === 'opp') {
      const va = int(10, 25), vb = v === 'same' ? va + int(3, 15) : int(10, 25);
      const ans = v === 'same' ? vb - va : va + vb;
      return Q({ stem: `車Aが東向きに ${va} m/s、車Bが${v === 'same' ? '東' : '西'}向きに ${vb} m/s で走っています。Aから見たBの速さは何 m/s ですか。`, fields: [fld(ans, 'm/s')],
        hint: '相対速度 ＝ 相手の速度 − 自分の速度（向きに＋−をつけて計算する）。', idea: 'Aから見たBの速度 v_AB ＝ v_B − v_A',
        steps: v === 'same' ? [`東向きを＋とすると v_AB ＝ ${vb} − ${va} ＝ ${ans} m/s（東向き）`] : [`東向きを＋とすると v_B ＝ −${vb}`, `v_AB ＝ −${vb} − ${va} ＝ −${ans} → 西向きに ${ans} m/s`],
        chk: { t: 'rel', want: v, va, vb } });
    }
    const k = pick([1, 2, 3, 4, 5]), tri = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]);
    const vr = tri[0] * k / (tri[0] > 5 ? 2 : 1), vt = tri[1] * k / (tri[0] > 5 ? 2 : 1), ans = tri[2] * k / (tri[0] > 5 ? 2 : 1);
    return Q({ stem: `雨がまっすぐ下に ${F(vr)} m/s で降っています。水平に ${F(vt)} m/s で走る電車の中から見た、雨の速さは何 m/s ですか。`, fields: [fld(ans, 'm/s')],
      hint: '電車から見ると、雨は「下向き ${vr}」と「電車と逆向き ${vt}」の合成。直角三角形の斜辺。'.replace('${vr}', F(vr)).replace('${vt}', F(vt)), idea: '速度は矢印（ベクトル）。直角に組み合わせたら三平方の定理。',
      steps: [`√(${F(vr)}² ＋ ${F(vt)}²) ＝ √${F(vr * vr + vt * vt)}`, `＝ ${F(ans)} m/s`], chk: { t: 'rel', want: 'rain', vr, vt } });
  }
  function hsFall() {
    const v = pick(['free', 'drop', 'up', 'up2', 'down', 'hv']);
    const idea = '落下運動は、加速度 g（9.8 m/s²）の等加速度直線運動。';
    if (v === 'free') {
      const t = pick([1, 1.5, 2, 2.5, 3, 4, 5]);
      return QS({ stem: `高い所から物体を静かに放しました（自由落下）。${gNote}放してから ${sg(t, 2)} 秒後の速さと、それまでに落ちた距離を求めてください。`,
        fields: [sf(G9 * t, 'm/s', 2, '速さ'), sf(G9 * t * t / 2, 'm', 2, '距離')], hint: 'v ＝ gt、y ＝ ½gt²', idea,
        steps: [`v ＝ 9.8 × ${F(t)} ＝ ${ap(G9 * t, 2, 'm/s')}`, `y ＝ ½ × 9.8 × ${F(t)}² ＝ ${ap(G9 * t * t / 2, 2, 'm')}`], chk: { t: 'fall', want: 'free', tt: t } }, 2);
    }
    if (v === 'drop') {
      const t = pick([1, 2, 3, 4, 5]), h = G9 * t * t / 2;
      return QS({ stem: `高さ ${F(R(h, 3))} m の所から物体を静かに放しました。${gNote}地面に着くまでの時間と、着く直前の速さを求めてください。`,
        fields: [sf(t, '秒', 2, '時間'), sf(G9 * t, 'm/s', 2, '速さ')], hint: '½gt² ＝ h から t を出し、v ＝ gt', idea,
        steps: [`½ × 9.8 × t² ＝ ${F(R(h, 3))} より t² ＝ ${F(t * t)}、t ＝ ${sg(t, 2)} 秒`, `v ＝ 9.8 × ${t} ＝ ${ap(G9 * t, 2, 'm/s')}`], chk: { t: 'fall', want: 'drop', h } }, 2);
    }
    if (v === 'up') {
      const k = pick([1, 1.5, 2, 2.5, 3]), v0 = R(G9 * k, 2);
      return QS({ stem: `物体を真上に ${F(v0)} m/s で投げ上げました。${gNote}最高点に達するまでの時間と、最高点の高さ（投げた所から）を求めてください。`,
        fields: [sf(v0 / G9, '秒', 2, '時間'), sf(v0 * v0 / (2 * G9), 'm', 2, '高さ')], hint: '最高点では速さが 0。0 ＝ v₀ − gt、0 − v₀² ＝ −2gh', idea: '投げ上げは、上向きを正とすると加速度 −g の等加速度運動。',
        steps: [`0 ＝ ${F(v0)} − 9.8t より t ＝ ${ap(v0 / G9, 2, '秒')}`, `h ＝ v₀² ÷ 2g ＝ ${F(R(v0 * v0, 4))} ÷ 19.6 ＝ ${ap(v0 * v0 / (2 * G9), 2, 'm')}`], chk: { t: 'fall', want: 'up', v0 } }, 2);
    }
    if (v === 'up2') {
      const v0 = pick([10, 12, 14, 15, 20, 25, 30]);
      return QS({ stem: `物体を真上に ${v0} m/s で投げ上げました。${gNote}最高点の高さ（投げた所から）と、投げてから同じ高さに戻るまでの時間を求めてください。`,
        fields: [sf(v0 * v0 / (2 * G9), 'm', 2, '高さ'), sf(2 * v0 / G9, '秒', 2, '時間')], hint: '上りと下りは同じ時間。戻るまで ＝ 最高点までの時間 × 2', idea: '投げ上げは、上向きを正とすると加速度 −g の等加速度運動。',
        steps: [`h ＝ ${v0}² ÷ (2 × 9.8) ＝ ${ap(v0 * v0 / (2 * G9), 2, 'm')}`, `最高点まで ${v0} ÷ 9.8 秒、戻るまで その2倍 ＝ ${ap(2 * v0 / G9, 2, '秒')}`], chk: { t: 'fall', want: 'up2', v0 } }, 2);
    }
    if (v === 'down') {
      const v0 = pick([2, 3, 4, 5, 6, 8, 10]), t = pick([1, 2, 3]);
      return QS({ stem: `高い所から物体を真下に ${sg(v0, 2)} m/s で投げ下ろしました。${gNote}${sg(t, 2)} 秒後の速さと、それまでに落ちた距離を求めてください。`,
        fields: [sf(v0 + G9 * t, 'm/s', 2, '速さ'), sf(v0 * t + G9 * t * t / 2, 'm', 2, '距離')], hint: 'v ＝ v₀ ＋ gt、y ＝ v₀t ＋ ½gt²', idea,
        steps: [`v ＝ ${v0} ＋ 9.8 × ${t} ＝ ${ap(v0 + G9 * t, 2, 'm/s')}`, `y ＝ ${v0} × ${t} ＋ ½ × 9.8 × ${t}² ＝ ${ap(v0 * t + G9 * t * t / 2, 2, 'm')}`], chk: { t: 'fall', want: 'down', v0, tt: t } }, 2);
    }
    const vv = pick([7, 14, 21, 28]), h = vv * vv / (2 * G9);
    return QS({ stem: `高さ ${F(R(h, 3))} m の所から物体を静かに放しました。${gNote}地面に着く直前の速さは何 m/s ですか。`, fields: [sf(Math.sqrt(2 * G9 * h), 'm/s', 2)],
      hint: '時間がわからないときは v² ＝ 2gh', idea,
      steps: [`v² ＝ 2 × 9.8 × ${F(R(h, 3))} ＝ ${F(R(2 * G9 * h, 3))}`, `v ＝ ${ap(Math.sqrt(2 * G9 * h), 2, 'm/s')}`], chk: { t: 'fall', want: 'hv', h } }, 2);
  }

  // ---------------------------------------------------------------- 物理基礎 力と運動
  const TRIG = { 30: { s: 0.5, c: SQ3 / 2, sT: '1/2', cT: '√3/2' }, 45: { s: SQ2 / 2, c: SQ2 / 2, sT: '√2/2', cT: '√2/2' }, 60: { s: SQ3 / 2, c: 0.5, sT: '√3/2', cT: '1/2' } };
  const rootNote = '√2 ＝ 1.41、√3 ＝ 1.73 とします。';
  function hsForce() {
    const v = pick(['weight', 'spring', 'springF', 'slope', 'fric', 'buoy', 'two']);
    const m = pick([0.5, 1, 1.5, 2, 3, 4, 5]);
    if (v === 'weight') {
      const mm = pick([0.5, 1.5, 2, 3, 5, 12, 25, 60]);
      return QS({ stem: `質量 ${sg(mm, 2)} kg の物体に働く重力の大きさは何 N ですか。${gNote}`, fields: [sf(mm * G9, 'N', 2)], hint: 'W ＝ mg', idea: '質量（kg）と重さ（N）は違う量。',
        steps: [`W ＝ ${F(mm)} × 9.8 ＝ ${ap(mm * G9, 2, 'N')}`], chk: { t: 'force', want: 'weight', m: mm } }, 2);
    }
    if (v === 'spring') {
      const k = pick([20, 25, 40, 50, 80, 100, 200]), mm = pick([0.1, 0.2, 0.25, 0.5, 1]);
      const x = mm * G9 / k * 100;
      return QS({ stem: `ばね定数 ${k} N/m のばねに、質量 ${sg(mm, 2)} kg のおもりをつるして静止させました。ばねの伸びは何 cm ですか。${gNote}`, fields: [sf(x, 'cm', 2)],
        hint: 'つり合い：kx ＝ mg。x は m で出てくるので cm に直す。', idea: 'フックの法則 F ＝ kx（x は m 単位）。',
        steps: [`${k} × x ＝ ${F(mm)} × 9.8 ＝ ${F(R(mm * G9, 3))}`, `x ＝ ${F(R(mm * G9 / k, 5))} m ＝ ${ap(x, 2, 'cm')}`], chk: { t: 'force', want: 'spring', k, m: mm } }, 2);
    }
    if (v === 'springF') {
      const k = pick([10, 20, 25, 40, 50, 80, 100, 200, 250]), xc = pick([2, 4, 5, 8, 10, 12, 15, 20]);
      const f = k * xc / 100;
      return Q({ stem: `あるばねを ${F(f)} N の力で引くと、${xc} cm 伸びました。このばねのばね定数は何 N/m ですか。`, fields: [fld(k, 'N/m')], hint: 'k ＝ F ÷ x（x は m に直す）', idea: 'フックの法則 F ＝ kx。',
        steps: [`${xc} cm ＝ ${F(xc / 100)} m`, `k ＝ ${F(f)} ÷ ${F(xc / 100)} ＝ ${k} N/m`], chk: { t: 'force', want: 'springF', f, xc } });
    }
    if (v === 'slope') {
      const th = pick([30, 60, 45]), T = TRIG[th], W = m * G9;
      return QS({ stem: `傾きの角 ${th}° のなめらかな斜面の上に、質量 ${sg(m, 2)} kg の物体を置き、斜面にそった力で支えて静止させました。支える力の大きさと、斜面から受ける垂直抗力の大きさを求めてください。${gNote}${rootNote}`,
        fields: [sf(W * T.s, 'N', 2, '支える力'), sf(W * T.c, 'N', 2, '垂直抗力')], hint: '重力 mg を「斜面にそった向き（mg sinθ）」と「斜面に垂直な向き（mg cosθ）」に分ける。', idea: `sin${th}° ＝ ${T.sT}、cos${th}° ＝ ${T.cT}`,
        steps: [`重力 ＝ ${F(m)} × 9.8 ＝ ${F(R(W, 3))} N`, `支える力 ＝ mg sin${th}° ＝ ${F(R(W, 3))} × ${T.sT} ＝ ${ap(W * T.s, 2, 'N')}`, `垂直抗力 ＝ mg cos${th}° ＝ ${F(R(W, 3))} × ${T.cT} ＝ ${ap(W * T.c, 2, 'N')}`],
        chk: { t: 'force', want: 'slope', m, th } }, 2);
    }
    if (v === 'fric') {
      const mu = pick([0.2, 0.25, 0.3, 0.4, 0.5, 0.6]);
      return QS({ stem: `あらい水平面に置いた質量 ${sg(m, 2)} kg の物体を、水平に引く力を少しずつ大きくしていきます。静止摩擦係数を ${sg(mu, 2)} とすると、物体が動き出す直前の引く力は何 N ですか。${gNote}`, fields: [sf(mu * m * G9, 'N', 2)],
        hint: '最大摩擦力 F₀ ＝ μN。水平面では N ＝ mg。', idea: '動き出す直前は、引く力 ＝ 最大摩擦力。',
        steps: [`N ＝ ${F(m)} × 9.8 ＝ ${F(R(m * G9, 3))} N`, `F₀ ＝ ${F(mu)} × ${F(R(m * G9, 3))} ＝ ${ap(mu * m * G9, 2, 'N')}`], chk: { t: 'force', want: 'fric', m, mu } }, 2);
    }
    if (v === 'buoy') {
      const V = pick([100, 200, 250, 400, 500, 800, 1000]), hang = Math.random() < 0.5, mm = pick([0.5, 1, 1.5, 2, 3].filter(x => x * 1000 / V >= 1.5));
      if (mm === undefined) return hsForce();
      const fb = 1000 * V * 1e-6 * G9;
      if (!hang) return QS({ stem: `体積 ${V} cm³ の物体を、水の中に全部しずめました。物体が受ける浮力の大きさは何 N ですか。水の密度は 1.0 × 10³ kg/m³、${gNote}`, fields: [sf(fb, 'N', 2)],
        hint: '浮力 ＝ ρVg（物体が押しのけた水の重さ）。体積は m³ に直す。', idea: 'アルキメデスの原理：浮力は、押しのけた液体の重さに等しい。',
        steps: [`${V} cm³ ＝ ${V} × 10⁻⁶ m³`, `F ＝ 1.0 × 10³ × ${V} × 10⁻⁶ × 9.8 ＝ ${ap(fb, 2, 'N')}`], chk: { t: 'force', want: 'buoy', V } }, 2);
      return QS({ stem: `質量 ${sg(mm, 2)} kg、体積 ${V} cm³ の物体を糸でつるし、水の中に全部しずめて静止させました。糸が引く力は何 N ですか。水の密度は 1.0 × 10³ kg/m³、${gNote}`, fields: [sf(mm * G9 - fb, 'N', 2)],
        hint: 'つり合い：糸の力 ＋ 浮力 ＝ 重力', idea: '浮力 ＝ ρVg。',
        steps: [`重力 ＝ ${F(mm)} × 9.8 ＝ ${F(R(mm * G9, 3))} N`, `浮力 ＝ 1.0 × 10³ × ${V} × 10⁻⁶ × 9.8 ＝ ${F(R(fb, 4))} N`, `糸の力 ＝ ${F(R(mm * G9, 3))} − ${F(R(fb, 4))} ＝ ${ap(mm * G9 - fb, 2, 'N')}`], chk: { t: 'force', want: 'buoyT', V, m: mm } }, 2);
    }
    const W = pick([10, 12, 20, 24, 30, 40, 50]), al = pick([30, 45, 60]), T = TRIG[al];
    return QS({ stem: `重さ ${W} N の物体を、2本の糸でつるしました。2本の糸は、どちらも鉛直（真下の向き）から ${al}° かたむいています。糸1本が引く力は何 N ですか。${rootNote}`, fields: [sf(W / (2 * T.c), 'N', 2)],
      hint: '糸の力の鉛直方向の成分 T cos' + al + '° が2本分で重さとつり合う。', idea: `cos${al}° ＝ ${T.cT}`,
      steps: [`2 × T × cos${al}° ＝ ${W}`, `T ＝ ${W} ÷ (2 × ${T.cT}) ＝ ${ap(W / (2 * T.c), 2, 'N')}`], chk: { t: 'force', want: 'two', W, al } }, 2);
  }
  function hsEom() {
    const v = pick(['a', 'F', 'fric', 'push', 'lift', 'stop']);
    const idea = '運動方程式 ma ＝ F（F は物体に働く力の合力）。';
    if (v === 'a' || v === 'F') {
      const m = pick([0.5, 1, 2, 4, 5, 8, 10]), a = pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]), f = m * a;
      if (v === 'a') return Q({ stem: `なめらかな水平面上で、質量 ${F(m)} kg の物体に水平に ${F(f)} N の力を加え続けました。物体の加速度の大きさは何 m/s² ですか。`, fields: [fld(a, 'm/s²')], hint: 'a ＝ F ÷ m', idea,
        steps: [`${F(m)} × a ＝ ${F(f)}`, `a ＝ ${F(a)} m/s²`], chk: { t: 'eom', want: 'a', m, f } });
      return Q({ stem: `質量 ${F(m)} kg の物体を、なめらかな水平面上で ${F(a)} m/s² の加速度で動かすには、水平に何 N の力を加えればよいですか。`, fields: [fld(f, 'N')], hint: 'F ＝ ma', idea,
        steps: [`F ＝ ${F(m)} × ${F(a)} ＝ ${F(f)} N`], chk: { t: 'eom', want: 'F', m, a } });
    }
    if (v === 'fric') {
      const m = pick([1, 2, 4, 5]), mu = pick([0.1, 0.2, 0.25, 0.3, 0.4]), f = R(mu * m * G9 + m * pick([0.5, 1, 1.5, 2, 3]), 0) + pick([0, 1, 2]);
      return QS({ stem: `あらい水平面上で、質量 ${sg(m, 2)} kg の物体に水平に ${f} N の力を加えて動かしています。動摩擦係数を ${sg(mu, 2)} とすると、物体の加速度の大きさは何 m/s² ですか。${gNote}`, fields: [sf((f - mu * m * G9) / m, 'm/s²', 2)],
        hint: '動摩擦力 μ′mg は運動と逆向き。合力 ＝ 引く力 − 動摩擦力。', idea,
        steps: [`動摩擦力 ＝ ${F(mu)} × ${m} × 9.8 ＝ ${F(R(mu * m * G9, 3))} N`, `${m} × a ＝ ${f} − ${F(R(mu * m * G9, 3))}`, `a ＝ ${ap((f - mu * m * G9) / m, 2, 'm/s²')}`], chk: { t: 'eom', want: 'fric', m, mu, f } }, 2);
    }
    if (v === 'push') {
      const ma = pick([1, 2, 3, 4, 5]), mb = pick([1, 2, 3, 4, 6]), a = pick([0.5, 1, 1.5, 2, 3]), f = (ma + mb) * a;
      return Q({ stem: `なめらかな水平面上に、質量 ${ma} kg の物体Aと ${mb} kg の物体Bをくっつけて置き、Aを水平に ${F(f)} N の力で押しました。AとBの加速度の大きさと、AがBを押す力の大きさを求めてください。`,
        fields: [fld(a, 'm/s²', 0, '加速度'), fld(mb * a, 'N', 0, 'AがBを押す力')], hint: 'まずAとBを1つの物体（質量 ' + (ma + mb) + ' kg）と考える。次にBだけの運動方程式。', idea,
        steps: [`全体：(${ma} ＋ ${mb}) × a ＝ ${F(f)} より a ＝ ${F(a)} m/s²`, `Bだけ：${mb} × ${F(a)} ＝ ${F(mb * a)} N（これがAがBを押す力）`], chk: { t: 'eom', want: 'push', ma, mb, f } });
    }
    if (v === 'lift') {
      const m = pick([0.5, 1, 2, 3, 5]), a = pick([0.2, 0.5, 1, 1.2, 2]), up = Math.random() < 0.6;
      const T = m * (up ? G9 + a : G9 - a);
      return QS({ stem: `質量 ${sg(m, 2)} kg の物体を糸でつるし、${up ? '上' : '下'}向きに ${sg(a, 2)} m/s² の加速度で動かしています。糸が引く力は何 N ですか。${gNote}`, fields: [sf(T, 'N', 2)],
        hint: up ? '上向きを正：ma ＝ T − mg' : '下向きを正：ma ＝ mg − T', idea,
        steps: up ? [`${F(m)} × ${F(a)} ＝ T − ${F(m)} × 9.8`, `T ＝ ${F(m)} × (9.8 ＋ ${F(a)}) ＝ ${ap(T, 2, 'N')}`] : [`${F(m)} × ${F(a)} ＝ ${F(m)} × 9.8 − T`, `T ＝ ${F(m)} × (9.8 − ${F(a)}) ＝ ${ap(T, 2, 'N')}`],
        chk: { t: 'eom', want: up ? 'up' : 'down', m, a } }, 2);
    }
    const v0 = pick([2, 3, 4, 5, 6, 7, 8, 10]), mu = pick([0.1, 0.2, 0.25, 0.4, 0.5]);
    const a = mu * G9, x = v0 * v0 / (2 * a);
    return QS({ stem: `あらい水平面上を ${sg(v0, 2)} m/s で滑り出した物体が、やがて止まりました。動摩擦係数を ${sg(mu, 2)} とすると、止まるまでにすべった距離は何 m ですか。${gNote}`, fields: [sf(x, 'm', 2)],
      hint: '運動方程式から減速の加速度 a ＝ μ′g（質量は消える）。次に v² − v₀² ＝ −2ax。', idea,
      steps: [`ma ＝ μ′mg より a ＝ ${F(mu)} × 9.8 ＝ ${F(R(a, 3))} m/s²（減速）`, `0 − ${v0}² ＝ −2 × ${F(R(a, 3))} × x`, `x ＝ ${ap(x, 2, 'm')}`], chk: { t: 'eom', want: 'stop', v0, mu } }, 2);
  }

  // ---------------------------------------------------------------- 物理基礎 エネルギー
  function hsEnergy() {
    const v = pick(['work', 'power', 'ke', 'pe', 'cons', 'spring', 'wke']);
    if (v === 'work') {
      const f = pick([4, 5, 6, 8, 10, 12, 15, 20]), x = pick([2, 3, 4, 5, 6, 8, 10]), th = pick([0, 60, 60]);
      const W = f * x * (th ? 0.5 : 1);
      return Q({ stem: th ? `物体に、水平から ${th}° 上向きに ${f} N の力を加えながら、水平に ${x} m 動かしました。この力がした仕事は何 J ですか。` : `物体に、動く向きに ${f} N の力を加えながら ${x} m 動かしました。この力がした仕事は何 J ですか。`,
        fields: [fld(W, 'J')], hint: 'W ＝ Fx cosθ（θ は力と動く向きの角）', idea: '仕事は「動く向きの力 × 動いた距離」。cos60° ＝ 1/2',
        steps: th ? [`W ＝ ${f} × ${x} × cos60° ＝ ${f} × ${x} × 1/2`, `＝ ${F(W)} J`] : [`W ＝ ${f} × ${x} ＝ ${W} J`], chk: { t: 'energy', want: 'work', f, x, th } });
    }
    if (v === 'power') {
      const f = pick([10, 20, 30, 40, 50, 60, 100]), x = pick([2, 3, 4, 5, 6]), t = pick([2, 4, 5, 8, 10]);
      return Q({ stem: `${f} N の力で物体をゆっくり ${x} m 持ち上げるのに ${t} 秒かかりました。このときの仕事率は何 W ですか。`, fields: [fld(f * x / t, 'W')], hint: '仕事率 P ＝ W ÷ t（1秒あたりの仕事）', idea: '1 W ＝ 1 J/s',
        steps: [`W ＝ ${f} × ${x} ＝ ${f * x} J`, `P ＝ ${f * x} ÷ ${t} ＝ ${F(R(f * x / t, 4))} W`], chk: { t: 'energy', want: 'power', f, x, tt: t } });
    }
    if (v === 'ke') {
      const m = pick([0.2, 0.5, 1, 2, 3, 4, 5, 10, 50]), vv = pick([2, 3, 4, 5, 6, 8, 10, 12, 20]);
      return Q({ stem: `質量 ${F(m)} kg の物体が ${vv} m/s で動いています。運動エネルギーは何 J ですか。`, fields: [fld(m * vv * vv / 2, 'J')], hint: 'K ＝ ½mv²', idea: '速さが2倍になると運動エネルギーは4倍。',
        steps: [`K ＝ ½ × ${F(m)} × ${vv}² ＝ ${F(m * vv * vv / 2)} J`], chk: { t: 'energy', want: 'ke', m, v: vv } });
    }
    if (v === 'pe') {
      const m = pick([0.5, 1, 2, 3, 5, 10]), h = pick([1.5, 2, 3, 5, 8, 10, 20]);
      return QS({ stem: `質量 ${sg(m, 2)} kg の物体が、床から ${sg(h, 2)} m の高さにあります。床を基準にした重力による位置エネルギーは何 J ですか。${gNote}`, fields: [sf(m * G9 * h, 'J', 2)], hint: 'U ＝ mgh', idea: '高さは基準面から測る。',
        steps: [`U ＝ ${F(m)} × 9.8 × ${F(h)} ＝ ${ap(m * G9 * h, 2, 'J')}`], chk: { t: 'energy', want: 'pe', m, h } }, 2);
    }
    if (v === 'cons') {
      const vv = pick([7, 14, 21, 2.8, 4.2, 5.6, 9.8]), h = R(vv * vv / (2 * G9), 3), up = Math.random() < 0.4;
      if (up) return QS({ stem: `なめらかな面の下で、物体が ${F(vv)} m/s で動いています。この物体がなめらかな斜面を上ると、何 m の高さまで上がりますか。${gNote}`, fields: [sf(vv * vv / (2 * G9), 'm', 2)],
        hint: '力学的エネルギー保存：½mv² ＝ mgh（質量は消える）', idea: '摩擦がなければ、運動エネルギー ＋ 位置エネルギー は一定。',
        steps: [`½ × ${F(vv)}² ＝ 9.8 × h`, `h ＝ ${F(R(vv * vv, 4))} ÷ 19.6 ＝ ${ap(vv * vv / (2 * G9), 2, 'm')}`], chk: { t: 'energy', want: 'consUp', v: vv } }, 2);
      return QS({ stem: `高さ ${F(h)} m の所から、物体がなめらかな斜面を滑り下りました。いちばん下での速さは何 m/s ですか。${gNote}`, fields: [sf(Math.sqrt(2 * G9 * h), 'm/s', 2)],
        hint: '力学的エネルギー保存：mgh ＝ ½mv²（質量は消える）', idea: '摩擦がなければ、運動エネルギー ＋ 位置エネルギー は一定。',
        steps: [`9.8 × ${F(h)} ＝ ½ v²`, `v² ＝ ${F(R(2 * G9 * h, 4))}、v ＝ ${ap(Math.sqrt(2 * G9 * h), 2, 'm/s')}`], chk: { t: 'energy', want: 'cons', h } }, 2);
    }
    if (v === 'spring') {
      const k = pick([20, 40, 50, 100, 200, 400, 500]), xc = pick([2, 4, 5, 10, 20]), m = pick([0.25, 0.5, 1, 2, 4]);
      const E = k * (xc / 100) * (xc / 100) / 2;
      if (Math.random() < 0.5 || !Number.isInteger(Math.sqrt(k / m) * xc)) return Q({ stem: `ばね定数 ${k} N/m のばねを ${xc} cm 縮めました。ばねに蓄えられた弾性エネルギーは何 J ですか。`, fields: [fld(E, 'J')], hint: 'U ＝ ½kx²（x は m）', idea: '弾性エネルギーは縮み（のび）の2乗に比例。',
        steps: [`${xc} cm ＝ ${F(xc / 100)} m`, `U ＝ ½ × ${k} × ${F(xc / 100)}² ＝ ${F(R(E, 5))} J`], chk: { t: 'energy', want: 'spring', k, xc } });
      return Q({ stem: `なめらかな水平面上で、ばね定数 ${k} N/m のばねに質量 ${F(m)} kg の物体を押し付け、ばねを ${xc} cm 縮めてから静かに放しました。ばねから離れた後の物体の速さは何 m/s ですか。`, fields: [fld(xc / 100 * Math.sqrt(k / m), 'm/s')],
        hint: '½kx² ＝ ½mv²', idea: 'ばねの弾性エネルギーが、そのまま運動エネルギーになる。',
        steps: [`½ × ${k} × ${F(xc / 100)}² ＝ ½ × ${F(m)} × v²`, `v² ＝ ${F(R(k * xc * xc / 1e4 / m, 6))}、v ＝ ${F(R(xc / 100 * Math.sqrt(k / m), 4))} m/s`], chk: { t: 'energy', want: 'springV', k, xc, m } });
    }
    let m, vv, x, f;
    for (;;) { m = pick([1, 2, 4, 5]); vv = int(2, 10); x = pick([1, 2, 4, 5, 8, 10]); f = m * vv * vv / (2 * x); if (Math.abs(R(f, 2) - f) < 1e-9) break; }
    return Q({ stem: `なめらかな水平面上に静止している質量 ${m} kg の物体に、水平に ${F(f)} N の力を加え続けて ${x} m 動かしました。このときの物体の速さは何 m/s ですか。`, fields: [fld(vv, 'm/s')],
      hint: '仕事と運動エネルギーの関係：された仕事 ＝ 運動エネルギーの変化', idea: 'Fx ＝ ½mv² − ½mv₀²',
      steps: [`仕事 ＝ ${F(f)} × ${x} ＝ ${F(f * x)} J`, `½ × ${m} × v² ＝ ${F(f * x)} より v² ＝ ${vv * vv}`, `v ＝ ${vv} m/s`], chk: { t: 'energy', want: 'wke', m, f, x } });
  }

  // ---------------------------------------------------------------- 物理基礎 熱
  function hsHeat() {
    const v = pick(['Q', 'c', 'C', 'K', 'eff']);
    if (v === 'Q') {
      const m = pick([50, 100, 150, 200, 250, 300, 400, 500]), dT = int(5, 40), Qj = CW * m * dT;
      return QS({ stem: `水 ${m} g の温度を ${dT} K 上げるのに必要な熱量は何 J ですか。水の比熱は 4.2 J/(g·K) とします。`, fields: [sf(Qj, 'J', 2)], hint: 'Q ＝ mcΔT', idea: '温度の差は ℃ でも K でも同じ数。',
        steps: [`Q ＝ ${m} × 4.2 × ${dT} ＝ ${ap(Qj, 2, 'J')}`], chk: { t: 'hheatq', want: 'Q', m, dT } }, 2);
    }
    if (v === 'c') {
      const c = pick([0.13, 0.24, 0.38, 0.45, 0.9]), m = pick([50, 100, 200, 250, 400]), dT = pick([10, 20, 25, 30, 40]), Qj = R(c * m * dT, 3);
      return QS({ stem: `ある金属 ${m} g に ${F(Qj)} J の熱を加えたところ、温度が ${dT} K 上がりました。この金属の比熱は何 J/(g·K) ですか。`, fields: [sf(Qj / (m * dT), 'J/(g·K)', 2)], hint: 'c ＝ Q ÷ (mΔT)', idea: '比熱：1 g を 1 K 上げるのに必要な熱量。',
        steps: [`c ＝ ${F(Qj)} ÷ (${m} × ${dT})`, `＝ ${ap(Qj / (m * dT), 2, 'J/(g·K)')}`], chk: { t: 'hheatq', want: 'c', Qj, m, dT } }, 2);
    }
    if (v === 'C') {
      const c = pick([0.38, 0.45, 0.9, 2.4]), m = pick([100, 200, 250, 400, 500]), Qj = pick([1200, 1800, 2400, 3000, 3600, 4500, 6000]);
      const Cc = c * m;
      return QS({ stem: `比熱 ${sg(c, 2)} J/(g·K) の物質 ${m} g があります。この物体の熱容量と、${Qj} J の熱を加えたときの温度の上がり方を求めてください。`, fields: [sf(Cc, 'J/K', 2, '熱容量'), sf(Qj / Cc, 'K', 2, '上がる温度')],
        hint: '熱容量 C ＝ mc（物体全体を 1 K 上げる熱量）。ΔT ＝ Q ÷ C', idea: '比熱は物質1gあたり、熱容量は物体全体。',
        steps: [`C ＝ ${m} × ${F(c)} ＝ ${ap(Cc, 2, 'J/K')}`, `ΔT ＝ ${Qj} ÷ ${F(R(Cc, 3))} ＝ ${ap(Qj / Cc, 2, 'K')}`], chk: { t: 'hheatq', want: 'C', c, m, Qj } }, 2);
    }
    if (v === 'K') {
      const toK = Math.random() < 0.6, t = toK ? int(-50, 120) : int(150, 400);
      return Q({ stem: toK ? `${t} ℃ は、絶対温度で何 K ですか。` : `${t} K は、セルシウス温度で何 ℃ ですか（負のときは − をつける）。`, fields: [fld(toK ? t + 273 : t - 273, toK ? 'K' : '℃')],
        hint: 'T〔K〕＝ t〔℃〕＋ 273', idea: '絶対零度（0 K）は約 −273 ℃。',
        steps: toK ? [`T ＝ ${t} ＋ 273 ＝ ${t + 273} K`] : [`t ＝ ${t} − 273 ＝ ${t - 273} ℃`], chk: { t: 'hheatq', want: toK ? 'toK' : 'toC', tc: t, neg: true } });
    }
    const Q1 = pick([1000, 2000, 2500, 4000, 5000, 8000, 10000]), e = pick([0.1, 0.2, 0.25, 0.3, 0.4]), W = Q1 * e;
    return Q({ stem: `ある熱機関が、高温の物体から ${Q1} J の熱を受け取り、${F(W)} J の仕事をしました。熱効率と、低温の物体に捨てた熱量を求めてください。`, fields: [fld(e, '', 0, '熱効率'), fld(Q1 - W, 'J', 0, '捨てた熱')],
      hint: '熱効率 e ＝ W ÷ Q₁、捨てた熱 Q₂ ＝ Q₁ − W', idea: '熱効率は1より小さい（受け取った熱を全部は仕事にできない）。',
      steps: [`e ＝ ${F(W)} ÷ ${Q1} ＝ ${F(e)}`, `Q₂ ＝ ${Q1} − ${F(W)} ＝ ${F(Q1 - W)} J`], chk: { t: 'hheatq', want: 'eff', Q1, W } });
  }

  // ---------------------------------------------------------------- 物理基礎 波
  function waveFig(lam, A, nLam) {
    const W = 300, H = 150, x0 = 30, y0 = 75, sx = (W - 72) / (nLam * lam), sy = 45 / A;
    const pts = []; for (let i = 0; i <= 120; i++) { const x = nLam * lam * i / 120; pts.push(`${(x0 + x * sx).toFixed(1)},${(y0 - A * Math.sin(2 * Math.PI * x / lam) * sy).toFixed(1)}`); }
    // 目盛りの数字は波の線が通らない側に置く：線が下がりながら横切る所（k が奇数）は左下、上がりながら横切る所（k が偶数）は右下
    const ticks = []; for (let k = 1; k <= nLam * 2; k++) { const x = x0 + k * lam / 2 * sx; ticks.push(`<line x1="${x.toFixed(1)}" y1="${y0 - 4}" x2="${x.toFixed(1)}" y2="${y0 + 4}" stroke="#64748b"/><text x="${(x + (k % 2 ? -3 : 3)).toFixed(1)}" y="${y0 + 15}" text-anchor="${k % 2 ? 'end' : 'start'}" font-size="11" fill="#475569">${F(R(k * lam / 2, 3))}</text>`); }
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:360px" role="img" aria-label="波の形">
      <line x1="${x0}" y1="${y0}" x2="${W - 12}" y2="${y0}" stroke="#64748b"/><line x1="${x0}" y1="14" x2="${x0}" y2="${H - 14}" stroke="#64748b"/>
      <line x1="${x0 - 3}" y1="${y0 - 45}" x2="${W - 12}" y2="${y0 - 45}" stroke="#cbd5e1" stroke-dasharray="3 3"/><line x1="${x0 - 3}" y1="${y0 + 45}" x2="${W - 12}" y2="${y0 + 45}" stroke="#cbd5e1" stroke-dasharray="3 3"/>
      <text x="16" y="${y0 - 41}" text-anchor="middle" font-size="11" fill="#475569">${F(A)}</text><text x="17" y="${y0 + 49}" text-anchor="middle" font-size="11" fill="#475569">−${F(A)}</text>
      <text x="16" y="${y0 + 4}" text-anchor="middle" font-size="11" fill="#475569">0</text>
      <polyline points="${pts.join(' ')}" fill="none" stroke="#60a5fa" stroke-width="2"/>${ticks.join('')}
      <text x="${W - 28}" y="${y0 - 6}" text-anchor="middle" font-size="11" fill="#475569">x〔m〕</text><text x="${x0 + 22}" y="14" text-anchor="middle" font-size="11" fill="#475569">y〔cm〕</text></svg>`;
  }
  function hsWave() {
    const v = pick(['v', 'lam', 'T', 'graph', 'string', 'pipe', 'beat']);
    if (v === 'v' || v === 'lam') {
      const f = pick([2, 4, 5, 10, 20, 50, 100, 170, 200, 340, 425, 680]), lam = pick([0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 4]);
      if (v === 'v') return Q({ stem: `振動数 ${f} Hz、波長 ${F(lam)} m の波の速さは何 m/s ですか。`, fields: [fld(f * lam, 'm/s')], hint: 'v ＝ fλ', idea: '1秒間に f 個の波が出て、1個の長さが λ。',
        steps: [`v ＝ ${f} × ${F(lam)} ＝ ${F(f * lam)} m/s`], chk: { t: 'wave', want: 'v', f, lam } });
      const vv = f * lam;
      return Q({ stem: `速さ ${F(vv)} m/s、振動数 ${f} Hz の波の波長は何 m ですか。`, fields: [fld(lam, 'm')], hint: 'λ ＝ v ÷ f', idea: 'v ＝ fλ を λ について解く。',
        steps: [`λ ＝ ${F(vv)} ÷ ${f} ＝ ${F(lam)} m`], chk: { t: 'wave', want: 'lam', vv, f } });
    }
    if (v === 'T') {
      const f = pick([2, 4, 5, 10, 20, 25, 50]);
      return Q({ stem: `振動数 ${f} Hz の波の周期は何秒ですか。`, fields: [fld(1 / f, '秒')], hint: 'T ＝ 1 ÷ f', idea: '周期（1回の振動の時間）と振動数（1秒の振動の回数）は逆数。',
        steps: [`T ＝ 1 ÷ ${f} ＝ ${F(1 / f)} 秒`], chk: { t: 'wave', want: 'T', f } });
    }
    if (v === 'graph') {
      const lam = pick([0.4, 0.8, 1.2, 2, 4]), A = pick([2, 3, 4, 5]), f = pick([2, 5, 10, 25]);
      return Q({ stem: `下の図は、x 軸の正の向きに進む波の、ある時刻の形です。この波の振動数が ${f} Hz のとき、振幅と波の速さを求めてください。`, fig: waveFig(lam, A, 2),
        fields: [fld(A, 'cm', 0, '振幅'), fld(f * lam, 'm/s', 0, '速さ')], hint: '振幅は山の高さ。波長は山から次の山まで（図の目もりで読む）。v ＝ fλ', idea: '波のグラフ（y-x 図）から 振幅 A と波長 λ を読む。',
        steps: [`振幅 ＝ ${A} cm`, `波長：山から次の山まで ${F(lam)} m`, `v ＝ ${f} × ${F(lam)} ＝ ${F(f * lam)} m/s`], chk: { t: 'wave', want: 'graph', A, lam, f } });
    }
    if (v === 'string') {
      let L, vv, n, f;
      for (;;) { L = pick([0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1, 1.2]); vv = pick([120, 150, 180, 200, 240, 300, 360]); n = pick([1, 1, 2, 3]); f = n * vv / (2 * L); if (Math.abs(R(f, 1) - f) < 1e-9) break; }
      const nm2 = n === 1 ? '基本振動（腹が1つ）' : `${n}倍振動（腹が${n}つ）`;
      return Q({ stem: `長さ ${F(L)} m の弦の両端を固定してはじくと、弦を伝わる波の速さは ${vv} m/s でした。この弦が${nm2}をするときの振動数は何 Hz ですか。`, fields: [fld(f, 'Hz')],
        hint: '両端が節。腹が n 個のとき、弦の長さ ＝ 半波長 × n。', idea: 'λ ＝ 2L/n、f ＝ v/λ ＝ nv/(2L)',
        steps: [`λ ＝ 2 × ${F(L)} ÷ ${n} ＝ ${F(R(2 * L / n, 4))} m`, `f ＝ ${vv} ÷ ${F(R(2 * L / n, 4))} ＝ ${F(R(f, 2))} Hz`], chk: { t: 'wave', want: 'string', L, vv, n } });
    }
    if (v === 'pipe') {
      const closed = Math.random() < 0.6, L = pick([0.17, 0.25, 0.34, 0.5, 0.68, 0.85]);
      const f = closed ? VS / (4 * L) : VS / (2 * L);
      return Q({ stem: `長さ ${F(L)} m の${closed ? '閉管（一方の端が閉じた管）' : '開管（両端が開いた管）'}の基本振動の振動数は何 Hz ですか。音の速さは 340 m/s とし、開口端補正は考えません。`, fields: [fld(f, 'Hz')],
        hint: closed ? '閉じた端は節、開いた端は腹。基本振動では 管の長さ ＝ λ/4。' : '両端が腹。基本振動では 管の長さ ＝ λ/2。', idea: closed ? '閉管の基本振動：λ ＝ 4L' : '開管の基本振動：λ ＝ 2L',
        steps: [`λ ＝ ${closed ? 4 : 2} × ${F(L)} ＝ ${F(R((closed ? 4 : 2) * L, 4))} m`, `f ＝ 340 ÷ ${F(R((closed ? 4 : 2) * L, 4))} ＝ ${F(R(f, 2))} Hz`], chk: { t: 'wave', want: closed ? 'closed' : 'open', L } });
    }
    const f1 = pick([256, 300, 400, 440, 500, 512]), d = int(2, 8), hi = Math.random() < 0.5;
    if (Math.random() < 0.5) return Q({ stem: `振動数 ${f1} Hz と ${f1 + d} Hz の音さを同時に鳴らしました。1秒間に聞こえるうなりの回数は何回ですか。`, fields: [fld(d, '回')], hint: 'うなりの回数 ＝ 振動数の差', idea: '少しだけ違う振動数の音を重ねると、強弱が繰り返す。',
      steps: [`${f1 + d} − ${f1} ＝ ${d} 回`], chk: { t: 'wave', want: 'beat', f1, f2: f1 + d } });
    return Q({ stem: `振動数 ${f1} Hz の音さAと、振動数のわからない音さBを同時に鳴らすと、1秒間に ${d} 回のうなりが聞こえました。Bのほうが${hi ? '高い' : '低い'}音だと分かっているとき、Bの振動数は何 Hz ですか。`, fields: [fld(hi ? f1 + d : f1 - d, 'Hz')],
      hint: 'うなりの回数 ＝ |f_A − f_B|', idea: 'うなりの回数だけでは高いか低いかはわからない。',
      steps: [`|${f1} − f_B| ＝ ${d}`, `Bのほうが${hi ? '高い' : '低い'}ので f_B ＝ ${f1} ${hi ? '＋' : '−'} ${d} ＝ ${hi ? f1 + d : f1 - d} Hz`], chk: { t: 'wave', want: hi ? 'beatHi' : 'beatLo', f1, d } });
  }

  // ---------------------------------------------------------------- 物理基礎 電気
  function hsElec() {
    const v = pick(['I', 'ne', 'rho', 'comb', 'P', 'kwh', 'J', 'trans']);
    if (v === 'I') {
      const I = pick([0.2, 0.5, 1, 1.5, 2, 2.5, 3, 4]), t = pick([2, 4, 5, 10, 20, 30, 60]);
      return Q({ stem: `導線のある断面を、${t} 秒間に ${F(I * t)} C の電気量が通りました。電流は何 A ですか。`, fields: [fld(I, 'A')], hint: 'I ＝ q ÷ t（1秒あたりに通る電気量）', idea: '1 A ＝ 1 C/s',
        steps: [`I ＝ ${F(I * t)} ÷ ${t} ＝ ${F(I)} A`], chk: { t: 'elec', want: 'I', q: I * t, tt: t } });
    }
    if (v === 'ne') {
      const I = pick([0.16, 0.32, 0.8, 1.6, 2, 3.2, 4.8]), t = pick([1, 2, 5, 10]);
      const N = I * t / QE;
      return QS({ stem: `${F(I)} A の電流が ${t} 秒間流れました。導線の断面を通った電子の数はいくつですか。電気素量は 1.6 × 10⁻¹⁹ C とします。`, fields: [sf(N, '個', 2)], hint: '通った電気量 q ＝ It。電子1個の電気量が e なので、数 ＝ q ÷ e', idea: '電流の正体は電子の流れ（電子は電流と逆向きに動く）。',
        steps: [`q ＝ ${F(I)} × ${t} ＝ ${F(R(I * t, 4))} C`, `N ＝ ${F(R(I * t, 4))} ÷ (1.6 × 10⁻¹⁹) ＝ ${ap(N, 2, '個')}`], chk: { t: 'elec', want: 'ne', I, tt: t } }, 2);
    }
    if (v === 'rho') {
      const a = pick([1.6, 2, 2.4, 5, 7.2]), L = pick([10, 20, 50, 100, 200]), S = pick([0.2, 0.5, 1, 2]);
      const Rr = a * 1e-8 * L / (S * 1e-6);
      return QS({ stem: `抵抗率 ${sg(a, 2)} × 10⁻⁸ Ω·m の金属でできた、長さ ${L} m、断面積 ${sg(S, 2)} mm² の導線の抵抗は何 Ω ですか。`, fields: [sf(Rr, 'Ω', 2)], hint: 'R ＝ ρL ÷ S。断面積は m² に直す（1 mm² ＝ 10⁻⁶ m²）。', idea: '抵抗は長さに比例し、断面積に反比例する。',
        steps: [`S ＝ ${F(S)} × 10⁻⁶ m²`, `R ＝ ${F(a)} × 10⁻⁸ × ${L} ÷ (${F(S)} × 10⁻⁶) ＝ ${ap(Rr, 2, 'Ω')}`], chk: { t: 'elec', want: 'rho', a, L, S } }, 2);
    }
    if (v === 'comb') {
      const [r2, r3] = pick([[2, 2], [3, 6], [4, 4], [6, 12], [10, 10], [12, 6], [20, 30], [6, 3], [4, 12], [30, 60]]), r1 = pick([1, 2, 3, 4, 5, 6, 8, 10]);
      const rp = r2 * r3 / (r2 + r3), Rt = r1 + rp, I = pick([0.5, 1, 1.5, 2, 3]), V = Rt * I;
      return Q({ stem: `抵抗 R₁ ＝ ${r1} Ω に、R₂ ＝ ${r2} Ω と R₃ ＝ ${r3} Ω を並列につないだものを直列につなぎ、${F(V)} V の電源につなぎました。全体の合成抵抗と、R₁ を流れる電流を求めてください。`,
        fields: [fld(Rt, 'Ω', 0, '合成抵抗'), fld(I, 'A', 0, 'R₁ の電流')], hint: '並列部分：1/R ＝ 1/R₂ ＋ 1/R₃。直列は足す。', idea: '直列は R₁ ＋ R₂、並列は 1/R ＝ 1/R₁ ＋ 1/R₂。',
        steps: [`並列部分：1/R ＝ 1/${r2} ＋ 1/${r3} より R ＝ ${F(rp)} Ω`, `合成抵抗 ＝ ${r1} ＋ ${F(rp)} ＝ ${F(Rt)} Ω`, `I ＝ ${F(V)} ÷ ${F(Rt)} ＝ ${F(I)} A（R₁ には全体の電流が流れる）`], chk: { t: 'elec', want: 'comb', r1, r2, r3, V } });
    }
    if (v === 'P') {
      const byV = Math.random() < 0.5;
      if (byV) { const Rr = pick([2, 4, 5, 10, 20, 25, 50, 100]), V = pick([10, 20, 50, 100]);
        return Q({ stem: `${Rr} Ω の抵抗に ${V} V の電圧を加えました。消費電力は何 W ですか。`, fields: [fld(V * V / Rr, 'W')], hint: 'P ＝ VI ＝ V² ÷ R', idea: 'オームの法則 V ＝ RI と P ＝ VI を組み合わせる。',
          steps: [`P ＝ ${V}² ÷ ${Rr} ＝ ${F(R(V * V / Rr, 4))} W`], chk: { t: 'elec', want: 'PV', R: Rr, V } }); }
      const Rr = pick([2, 4, 5, 10, 20, 50]), I = pick([0.5, 1, 1.5, 2, 3]);
      return Q({ stem: `${Rr} Ω の抵抗に ${F(I)} A の電流が流れています。消費電力は何 W ですか。`, fields: [fld(I * I * Rr, 'W')], hint: 'P ＝ VI ＝ I²R', idea: 'オームの法則 V ＝ RI と P ＝ VI を組み合わせる。',
        steps: [`P ＝ ${F(I)}² × ${Rr} ＝ ${F(I * I * Rr)} W`], chk: { t: 'elec', want: 'PI', R: Rr, I } });
    }
    if (v === 'kwh') {
      const P = pick([100, 200, 500, 600, 800, 1000, 1200, 1500]), h = pick([0.5, 1, 1.5, 2, 3, 4, 5]);
      return Q({ stem: `消費電力 ${P} W の電気器具を ${F(h)} 時間使いました。電力量は何 kWh ですか。`, fields: [fld(P * h / 1000, 'kWh')], hint: 'kW × 時間 ＝ kWh', idea: '1 kWh は 1 kW を 1 時間使ったときの電力量。',
        steps: [`${P} W ＝ ${F(P / 1000)} kW`, `${F(P / 1000)} × ${F(h)} ＝ ${F(P * h / 1000)} kWh`], chk: { t: 'elec', want: 'kwh', P, h } });
    }
    if (v === 'J') {
      const P = pick([20, 40, 60, 100, 500, 1000, 1200]), mins = pick([1, 2, 5, 10, 15, 30]);
      return QS({ stem: `消費電力 ${P} W の電気器具を ${mins} 分間使いました。電力量（発生するジュール熱）は何 J ですか。`, fields: [sf(P * mins * 60, 'J', 2)], hint: 'W ＝ Pt（t は秒）', idea: '1 J ＝ 1 W × 1 s',
        steps: [`${mins} 分 ＝ ${mins * 60} 秒`, `W ＝ ${P} × ${mins * 60} ＝ ${ap(P * mins * 60, 2, 'J')}`], chk: { t: 'elec', want: 'J', P, mins } }, 2);
    }
    const N1 = pick([100, 200, 400, 500, 1000, 2000]), N2 = pick([50, 100, 200, 400, 1000, 4000]), V1 = pick([100, 200, 6600]);
    const V2 = V1 * N2 / N1;
    if (N1 === N2 || Math.abs(R(V2, 1) - V2) > 1e-9) return hsElec();
    return Q({ stem: `1次コイルの巻数 ${N1}、2次コイルの巻数 ${N2} の変圧器の1次コイルに、${V1} V の交流電圧を加えました。2次コイルに出る電圧は何 V ですか。`, fields: [fld(V2, 'V')], hint: '電圧の比 ＝ 巻数の比：V₁ : V₂ ＝ N₁ : N₂', idea: '変圧器は交流の電圧を変える（直流では使えない）。',
      steps: [`V₂ ＝ ${V1} × ${N2} ÷ ${N1} ＝ ${F(V2)} V`], chk: { t: 'elec', want: 'trans', N1, N2, V1 } });
  }

  // ---------------------------------------------------------------- 物理基礎 難関（組み合わせ）
  const SL = '斜面の傾きの角を θ とし、sinθ ＝ 0.60、cosθ ＝ 0.80 とします。';
  function hkSlope() {
    const v = pick(['down', 'up', 'hold']);
    const m = pick([1, 2, 3, 4, 5]);
    if (v === 'down') {
      const mu = pick([0.25, 0.5]), a = G9 * (0.6 - 0.8 * mu), t = pick([1, 2, 3]);
      return QS({ stem: `あらい斜面の上に物体を置いて静かに放すと、滑り下り始めました。${SL}動摩擦係数を ${sg(mu, 2)}、${gNote}物体の加速度の大きさと、放してから ${t} 秒後の速さを求めてください。`,
        fields: [sf(a, 'm/s²', 2, '加速度'), sf(a * t, 'm/s', 2, '速さ')], hint: '斜面にそった向き：ma ＝ mg sinθ − μ′mg cosθ（垂直抗力は mg cosθ）', idea: '斜面の問題は、力を「斜面にそった向き」と「垂直な向き」に分ける。',
        steps: [`a ＝ g(sinθ − μ′cosθ) ＝ 9.8 × (0.60 − ${F(mu)} × 0.80)`, `＝ 9.8 × ${F(R(0.6 - 0.8 * mu, 3))} ＝ ${ap(a, 2, 'm/s²')}`, `v ＝ at ＝ ${F(R(a, 3))} × ${t} ＝ ${ap(a * t, 2, 'm/s')}`], chk: { t: 'hslope', want: 'down', mu, tt: t } }, 2);
    }
    if (v === 'up') {
      const mu = pick([0.25, 0.5]), v0 = pick([4, 5, 6, 7, 8, 10]), a = G9 * (0.6 + 0.8 * mu);
      return QS({ stem: `あらい斜面の下から、斜面にそって上向きに ${sg(v0, 2)} m/s で物体をすべらせました。${SL}動摩擦係数を ${sg(mu, 2)}、${gNote}物体が止まるまでに斜面にそって進む距離は何 m ですか。`,
        fields: [sf(v0 * v0 / (2 * a), 'm', 2)], hint: '上るときは、重力の成分も摩擦力も下向き。a ＝ g(sinθ ＋ μ′cosθ) で減速。', idea: '摩擦力はいつも運動と逆向き。',
        steps: [`減速の加速度 ＝ 9.8 × (0.60 ＋ ${F(mu)} × 0.80) ＝ ${F(R(a, 3))} m/s²`, `0 − ${v0}² ＝ −2 × ${F(R(a, 3))} × x`, `x ＝ ${ap(v0 * v0 / (2 * a), 2, 'm')}`], chk: { t: 'hslope', want: 'up', mu, v0 } }, 2);
    }
    const mu = pick([0.2, 0.25, 0.3, 0.4, 0.5]), lo = Math.random() < 0.5;
    const f = m * G9 * (lo ? 0.6 - 0.8 * mu : 0.6 + 0.8 * mu);
    return QS({ stem: `あらい斜面の上の質量 ${sg(m, 2)} kg の物体を、斜面にそって上向きの力で引いて静止させます。${SL}静止摩擦係数を ${sg(mu, 2)}、${gNote}物体が${lo ? '滑り下りない最小の力' : '滑り上がらない最大の力'}は何 N ですか。`,
      fields: [sf(f, 'N', 2)], hint: lo ? '最小の力のとき、物体は滑り下りそう → 摩擦力は上向きで最大。' : '最大の力のとき、物体は滑り上がりそう → 摩擦力は下向きで最大。', idea: '最大摩擦力 ＝ μN、N ＝ mg cosθ',
      steps: [`mg sinθ ＝ ${F(m)} × 9.8 × 0.60 ＝ ${F(R(m * G9 * 0.6, 3))} N、最大摩擦力 ＝ ${F(mu)} × ${F(m)} × 9.8 × 0.80 ＝ ${F(R(mu * m * G9 * 0.8, 3))} N`, lo ? `F ＝ ${F(R(m * G9 * 0.6, 3))} − ${F(R(mu * m * G9 * 0.8, 3))} ＝ ${ap(f, 2, 'N')}` : `F ＝ ${F(R(m * G9 * 0.6, 3))} ＋ ${F(R(mu * m * G9 * 0.8, 3))} ＝ ${ap(f, 2, 'N')}`],
      chk: { t: 'hslope', want: lo ? 'holdLo' : 'holdHi', m, mu } }, 2);
  }
  function hkPulley() {
    const v = pick(['atwood', 'table', 'tablef']);
    if (v === 'atwood') {
      const m2 = pick([1, 2, 3, 4]), m1 = m2 + pick([1, 2, 3]);
      const a = (m1 - m2) * G9 / (m1 + m2), T = 2 * m1 * m2 * G9 / (m1 + m2);
      return QS({ stem: `軽い定滑車に軽い糸をかけ、両端に質量 ${sg(m1, 2)} kg の物体Aと ${sg(m2, 2)} kg の物体Bをつるして静かに放しました。${gNote}加速度の大きさと、糸が引く力の大きさを求めてください。`,
        fields: [sf(a, 'm/s²', 2, '加速度'), sf(T, 'N', 2, '糸の力')], hint: 'Aは下向き、Bは上向きに同じ大きさ a で動く。A：m₁a ＝ m₁g − T、B：m₂a ＝ T − m₂g', idea: '2つの物体は、それぞれ運動方程式を立てて連立する。',
        steps: [`A：${m1}a ＝ ${m1} × 9.8 − T、B：${m2}a ＝ T − ${m2} × 9.8`, `足して ${m1 + m2}a ＝ ${m1 - m2} × 9.8 より a ＝ ${ap(a, 2, 'm/s²')}`, `T ＝ ${m2} × (9.8 ＋ a) ＝ ${ap(T, 2, 'N')}`], chk: { t: 'pulley', want: 'atwood', m1, m2 } }, 2);
    }
    const M = pick([2, 3, 4, 5, 6]), m = pick([1, 2, 3, 4]);
    const mu = v === 'tablef' ? pick([0.1, 0.2, 0.25]) : 0;
    if (mu && m <= mu * M) return hkPulley();
    const a = (m - mu * M) * G9 / (M + m), T = M * (a + mu * G9);
    return QS({ stem: `${mu ? 'あらい' : 'なめらかな'}水平な台の上の質量 ${sg(M, 2)} kg の物体Aに糸をつけ、台の端の軽い滑車を通して、質量 ${sg(m, 2)} kg の物体Bをつるしました。静かに放すと動き始めました。${mu ? `Aと台の動摩擦係数を ${sg(mu, 2)}、` : ''}${gNote}加速度の大きさと、糸が引く力の大きさを求めてください。`,
      fields: [sf(a, 'm/s²', 2, '加速度'), sf(T, 'N', 2, '糸の力')], hint: mu ? `A：Ma ＝ T − μ′Mg、B：ma ＝ mg − T` : 'A：Ma ＝ T、B：ma ＝ mg − T', idea: '2つの物体は、それぞれ運動方程式を立てて連立する。',
      steps: mu ? [`A：${M}a ＝ T − ${F(mu)} × ${M} × 9.8、B：${m}a ＝ ${m} × 9.8 − T`, `足して ${M + m}a ＝ (${m} − ${F(mu * M)}) × 9.8 より a ＝ ${ap(a, 2, 'm/s²')}`, `T ＝ ${M} × (a ＋ ${F(mu)} × 9.8) ＝ ${ap(T, 2, 'N')}`]
        : [`A：${M}a ＝ T、B：${m}a ＝ ${m} × 9.8 − T`, `足して ${M + m}a ＝ ${m} × 9.8 より a ＝ ${ap(a, 2, 'm/s²')}`, `T ＝ ${M} × a ＝ ${ap(T, 2, 'N')}`],
      chk: { t: 'pulley', want: mu ? 'tablef' : 'table', M, m, mu } }, 2);
  }
  function hkEnergy() {
    const v = pick(['slide', 'spring', 'after', 'heat']);
    if (v === 'slide') {
      const h = pick([0.5, 1, 1.5, 2, 2.5, 3]), mu = pick([0.2, 0.25, 0.4, 0.5]);
      return QS({ stem: `高さ ${sg(h, 2)} m の所から、なめらかな斜面を滑り下りた物体が、そのままあらい水平面に入り、やがて止まりました。水平面との動摩擦係数を ${sg(mu, 2)} とすると、水平面をすべった距離は何 m ですか。`,
        fields: [sf(h / mu, 'm', 2)], hint: '最初の位置エネルギー mgh が、全部 摩擦力のする仕事（μ′mg × 距離）で失われる。', idea: '摩擦があると力学的エネルギーは減る。減った分 ＝ 摩擦力がした（負の）仕事。',
        steps: [`mgh ＝ μ′mg × d`, `d ＝ h ÷ μ′ ＝ ${F(h)} ÷ ${F(mu)} ＝ ${ap(h / mu, 2, 'm')}（質量にも g にもよらない）`], chk: { t: 'henergy', want: 'slide', h, mu } }, 2);
    }
    if (v === 'spring') {
      const k = pick([100, 200, 400, 500]), xc = pick([5, 10, 20]), m = pick([0.5, 1, 2]), mu = pick([0.2, 0.25, 0.5]);
      const d = k * (xc / 100) ** 2 / 2 / (mu * m * G9);
      return QS({ stem: `ばね定数 ${k} N/m のばねに質量 ${sg(m, 2)} kg の物体を押し付け、${xc} cm 縮めてから静かに放しました。物体はばねから離れたあと、あらい水平面をすべって止まりました。動摩擦係数を ${sg(mu, 2)}、${gNote}ばねから離れたあとにすべった距離は何 m ですか（ばねがある所の床はなめらかとします）。`,
        fields: [sf(d, 'm', 2)], hint: '弾性エネルギー ½kx² が、摩擦力の仕事 μ′mg × d で全部なくなる。', idea: 'エネルギーの変化 ＝ 摩擦力がした仕事',
        steps: [`½kx² ＝ ½ × ${k} × ${F(xc / 100)}² ＝ ${F(R(k * (xc / 100) ** 2 / 2, 4))} J`, `${F(R(k * (xc / 100) ** 2 / 2, 4))} ＝ ${F(mu)} × ${F(m)} × 9.8 × d`, `d ＝ ${ap(d, 2, 'm')}`], chk: { t: 'henergy', want: 'spring', k, xc, m, mu } }, 2);
    }
    if (v === 'after') {
      const h = pick([2, 2.5, 3, 4, 5]), mu = pick([0.2, 0.25, 0.4, 0.5]), L = pick([1, 1.5, 2, 2.5]);
      if (mu * L >= h) return hkEnergy();
      const vv = Math.sqrt(2 * G9 * (h - mu * L));
      return QS({ stem: `高さ ${sg(h, 2)} m の所から、なめらかな斜面を滑り下りた物体が、長さ ${sg(L, 2)} m のあらい水平面（動摩擦係数 ${sg(mu, 2)}）を通りぬけました。${gNote}通りぬけた直後の速さは何 m/s ですか。`,
        fields: [sf(vv, 'm/s', 2)], hint: '½mv² ＝ mgh − μ′mgL', idea: 'エネルギーの変化 ＝ 摩擦力がした仕事',
        steps: [`½v² ＝ 9.8 × ${F(h)} − ${F(mu)} × 9.8 × ${F(L)} ＝ ${F(R(G9 * (h - mu * L), 4))}`, `v ＝ ${ap(vv, 2, 'm/s')}`], chk: { t: 'henergy', want: 'after', h, mu, L } }, 2);
    }
    const m = pick([0.5, 1, 2, 4, 5]), v0 = pick([4, 6, 8, 10, 12]), v1 = pick([0, 2, 3]);
    if (v1 >= v0) return hkEnergy();
    const Qj = m * (v0 * v0 - v1 * v1) / 2;
    return Q({ stem: `質量 ${F(m)} kg の物体が、あらい水平面上を ${v0} m/s で滑り出し、しばらくすると速さが ${v1} m/s になりました。この間に摩擦によって発生した熱は何 J ですか。`, fields: [fld(Qj, 'J')],
      hint: '減った運動エネルギーが熱になる。', idea: 'エネルギーは形を変えても全体では保存される。',
      steps: [`½ × ${F(m)} × ${v0}² − ½ × ${F(m)} × ${v1}²`, `＝ ${F(m * v0 * v0 / 2)} − ${F(m * v1 * v1 / 2)} ＝ ${F(Qj)} J`], chk: { t: 'henergy', want: 'heat', m, v0, v1 } });
  }
  function hkHeatmix() {
    const v = pick(['water', 'metal', 'findc']);
    if (v === 'water') {
      let m1, m2, T1, T2, T;
      for (;;) { m1 = pick([50, 100, 150, 200, 300]); m2 = pick([50, 100, 150, 200, 300]); T1 = int(10, 30); T2 = int(50, 90); T = (m1 * T1 + m2 * T2) / (m1 + m2); if (Math.abs(R(T, 1) - T) < 1e-9) break; }
      return Q({ stem: `${T1} ℃ の水 ${m1} g と ${T2} ℃ の水 ${m2} g を混ぜました。熱は外へにげないものとすると、混ぜたあとの温度は何 ℃ ですか。`, fields: [fld(T, '℃')],
        hint: '高温の水が失った熱 ＝ 低温の水が得た熱（熱量の保存）', idea: 'm₂c(T₂ − T) ＝ m₁c(T − T₁)',
        steps: [`${m2} × 4.2 × (${T2} − T) ＝ ${m1} × 4.2 × (T − ${T1})`, `${m2 * T2} − ${m2}T ＝ ${m1}T − ${m1 * T1}`, `T ＝ ${m1 * T1 + m2 * T2} ÷ ${m1 + m2} ＝ ${F(T)} ℃`], chk: { t: 'hheat', want: 'water', m1, m2, T1, T2 } });
    }
    const c = pick([0.38, 0.45, 0.9]), mm = pick([100, 200, 300, 500]), Tm = pick([80, 90, 100]), mw = pick([100, 200, 300, 500]), Tw = int(10, 25);
    const T = (c * mm * Tm + CW * mw * Tw) / (c * mm + CW * mw);
    if (v === 'metal') return QS({ stem: `${Tm} ℃ に温めた比熱 ${sg(c, 2)} J/(g·K) の金属 ${mm} g を、${Tw} ℃ の水 ${mw} g に入れました。熱は外へにげず、容器の熱も考えないものとすると、全体の温度は何 ℃ になりますか。水の比熱は 4.2 J/(g·K) とします。`,
      fields: [sf(T, '℃', 2)], hint: '金属が失った熱 ＝ 水が得た熱', idea: '熱量の保存：c₁m₁(T₁ − T) ＝ c₂m₂(T − T₂)',
      steps: [`${F(c)} × ${mm} × (${Tm} − T) ＝ 4.2 × ${mw} × (T − ${Tw})`, `${F(R(c * mm, 3))}(${Tm} − T) ＝ ${F(CW * mw)}(T − ${Tw})`, `T ＝ (${F(R(c * mm * Tm, 3))} ＋ ${F(R(CW * mw * Tw, 3))}) ÷ (${F(R(c * mm, 3))} ＋ ${F(CW * mw)}) ＝ ${ap(T, 2, '℃')}`], chk: { t: 'hheat', want: 'metal', c, mm, Tm, mw, Tw } }, 2);
    const Tf = R(T, 1);
    return QS({ stem: `${Tm} ℃ に温めたある金属 ${mm} g を、${Tw} ℃ の水 ${mw} g に入れると、全体の温度は ${F(Tf)} ℃ になりました。熱は外へにげず、容器の熱も考えないものとすると、この金属の比熱は何 J/(g·K) ですか。水の比熱は 4.2 J/(g·K) とします。`,
      fields: [sf(CW * mw * (Tf - Tw) / (mm * (Tm - Tf)), 'J/(g·K)', 2)], hint: '金属が失った熱 ＝ 水が得た熱。わからないのは金属の比熱 c。', idea: 'c × m₁ × (T₁ − T) ＝ 4.2 × m₂ × (T − T₂)',
      steps: [`水が得た熱 ＝ 4.2 × ${mw} × (${F(Tf)} − ${Tw}) ＝ ${F(R(CW * mw * (Tf - Tw), 3))} J`, `c × ${mm} × (${Tm} − ${F(Tf)}) ＝ ${F(R(CW * mw * (Tf - Tw), 3))}`, `c ＝ ${ap(CW * mw * (Tf - Tw) / (mm * (Tm - Tf)), 2, 'J/(g·K)')}`], chk: { t: 'hheat', want: 'findc', mm, Tm, mw, Tw, Tf } }, 2);
  }

  // ---------------------------------------------------------------- 化学基礎（原子量は consts.py aw の use の値）
  const AW = { H: 1.0, C: 12, N: 14, O: 16, Na: 23, Mg: 24, Al: 27, S: 32, Cl: 35.5, K: 39, Ca: 40, Fe: 56, Cu: 63.5, Zn: 65, Ag: 108 };
  const AWORD = Object.keys(AW);
  /** 化学式の中の元素と数（かっこ1段・水和水「·5H2O」まで） */
  function atoms(f) {
    const out = {};
    const add = (s, k) => { for (const m of s.matchAll(/([A-Z][a-z]?)(\d*)/g)) out[m[1]] = (out[m[1]] || 0) + (Number(m[2]) || 1) * k; };
    f.split('·').forEach(part => {
      const mm = part.match(/^(\d+)(.*)$/); let k = 1, s = part; if (mm) { k = Number(mm[1]); s = mm[2]; }
      s = s.replace(/\(([^)]+)\)(\d*)/g, (_, inner, n) => { add(inner, k * (Number(n) || 1)); return ''; });
      add(s, k);
    });
    return out;
  }
  const molar = f => R(Object.entries(atoms(f)).reduce((a, [el, n]) => a + AW[el] * n, 0), 3);
  const fd = f => f.replace(/([A-Za-z)])(\d+)/g, (_, a, d) => a + sub(d));
  const awNote = fs => { const s = new Set(); fs.forEach(f => Object.keys(atoms(f)).forEach(e => s.add(e))); return `原子量は ${AWORD.filter(e => s.has(e)).map(e => `${e}＝${AW[e] === 1 ? '1.0' : AW[e]}`).join('、')} とします。`; };
  const STD = '0℃、1.013 × 10⁵ Pa（標準状態）で、気体 1 mol の体積は 22.4 L とします。';
  const NAN = 'アボガドロ定数は 6.0 × 10²³ /mol とします。';
  const COMP = [['水', 'H2O', 18, 'l'], ['二酸化炭素', 'CO2', 44, 'g'], ['酸素', 'O2', 32, 'g'], ['窒素', 'N2', 28, 'g'], ['水素', 'H2', 2, 'g'], ['アンモニア', 'NH3', 17, 'g'], ['メタン', 'CH4', 16, 'g'],
    ['プロパン', 'C3H8', 44, 'g'], ['二酸化硫黄', 'SO2', 64, 'g'], ['塩化ナトリウム', 'NaCl', 58.5, 's'], ['水酸化ナトリウム', 'NaOH', 40, 's'], ['炭酸カルシウム', 'CaCO3', 100, 's'], ['グルコース', 'C6H12O6', 180, 's'],
    ['エタノール', 'C2H5OH', 46, 'l'], ['酸化銅(Ⅱ)', 'CuO', 79.5, 's'], ['酸化マグネシウム', 'MgO', 40, 's'], ['酸化アルミニウム', 'Al2O3', 102, 's'], ['酸化鉄(Ⅲ)', 'Fe2O3', 160, 's'], ['塩化カリウム', 'KCl', 74.5, 's'],
    ['水酸化カルシウム', 'Ca(OH)2', 74, 's'], ['硝酸', 'HNO3', 63, 'l'], ['酢酸', 'CH3COOH', 60, 'l'], ['硫酸', 'H2SO4', 98, 'l'], ['硝酸銀', 'AgNO3', 170, 's']];
  const cn = c => `${c[0]}（${fd(c[1])}）`;
  const NICE = [0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 1.5, 2, 2.5, 3];
  function hcMol() {
    const v = pick(['m2n', 'n2N', 'N2n', 'V2m', 'm2V', 'M', 'atoms', 'm2N']);
    const idea = '物質量 n〔mol〕＝ 質量 ÷ モル質量 ＝ 粒子の数 ÷ 6.0×10²³ ＝ 気体の体積（標準状態）÷ 22.4';
    if (v === 'M') {
      const c = pick(COMP.slice(1));
      const at = atoms(c[1]);
      return Q({ stem: `${cn(c)} の${/[A-Z].*[A-Z]/.test(c[1]) && c[3] !== 's' ? '分子量' : c[3] === 's' && /Na|K|Ca|Mg|Al|Fe|Cu|Ag/.test(c[1]) ? '式量' : '分子量'}を求めてください。${awNote([c[1]])}`, fields: [fld(c[2], '')],
        hint: '化学式に含まれる原子の原子量を全部足す。', idea: '分子量・式量に単位はない（モル質量は同じ数に g/mol をつける）。',
        steps: [Object.entries(at).map(([e, n]) => `${AW[e]} × ${n}`).join(' ＋ '), `＝ ${F(c[2])}`], chk: { t: 'mol', want: 'M', f: c[1] } });
    }
    if (v === 'm2n' || v === 'm2V' || v === 'm2N') {
      const c = pick(v === 'm2V' ? COMP.filter(x => x[3] === 'g') : COMP), n = pick(NICE), mv = Number(sg(n * c[2], 3));
      if (v === 'm2n') return QS({ stem: `${cn(c)} ${sg(mv, 3)} g は何 mol ですか。${awNote([c[1]])}`, fields: [sf(mv / c[2], 'mol', 2)], hint: 'n ＝ 質量 ÷ モル質量', idea,
        steps: [`モル質量 ＝ ${F(c[2])} g/mol`, `n ＝ ${F(mv)} ÷ ${F(c[2])} ＝ ${ap(mv / c[2], 2, 'mol')}`], chk: { t: 'mol', want: 'm2n', f: c[1], m: mv, M: c[2] } }, 2);
      if (v === 'm2V') return QS({ stem: `${cn(c)} ${sg(mv, 3)} g は、標準状態で何 L ですか。${awNote([c[1]])}${STD}`, fields: [sf(mv / c[2] * VM, 'L', 2)], hint: 'まず物質量 n ＝ 質量 ÷ モル質量、体積 ＝ n × 22.4', idea,
        steps: [`n ＝ ${F(mv)} ÷ ${F(c[2])} ＝ ${nm(mv / c[2])} mol`, `V ＝ ${nm(mv / c[2])} × 22.4 ＝ ${ap(mv / c[2] * VM, 2, 'L')}`], chk: { t: 'mol', want: 'm2V', f: c[1], m: mv, M: c[2] } }, 2);
      return QS({ stem: `${cn(c)} ${sg(mv, 3)} g に含まれる${c[3] === 's' && /Na|K|Ca|Mg|Al|Fe|Cu|Ag/.test(c[1]) ? '組成式の単位（粒子）' : '分子'}の数はいくつですか。${awNote([c[1]])}${NAN}`, fields: [sf(mv / c[2] * NA, '個', 2)],
        hint: 'まず物質量 n、粒子の数 ＝ n × 6.0×10²³', idea,
        steps: [`n ＝ ${F(mv)} ÷ ${F(c[2])} ＝ ${nm(mv / c[2])} mol`, `N ＝ ${nm(mv / c[2])} × 6.0 × 10²³ ＝ ${ap(mv / c[2] * NA, 2, '個')}`], chk: { t: 'mol', want: 'm2N', f: c[1], m: mv, M: c[2] } }, 2);
    }
    if (v === 'n2N') {
      const n = pick([0.1, 0.2, 0.25, 0.5, 1.5, 2, 2.5, 3, 4, 0.04, 0.02]), c = pick(COMP.filter(x => x[3] !== 's'));
      return QS({ stem: `${cn(c)} ${sg(n, 2)} mol に含まれる分子の数はいくつですか。${NAN}`, fields: [sf(n * NA, '個', 2)], hint: 'N ＝ n × 6.0×10²³', idea,
        steps: [`N ＝ ${F(n)} × 6.0 × 10²³ ＝ ${ap(n * NA, 2, '個')}`], chk: { t: 'mol', want: 'n2N', n } }, 2);
    }
    if (v === 'N2n') {
      const a = pick([1.2, 1.5, 1.8, 2.4, 3, 4.8, 6, 9]), e = pick([22, 23, 24]), c = pick(COMP.filter(x => x[3] !== 's'));
      return QS({ stem: `${cn(c)} の分子 ${sg(a, 2)} × 10${sup(e)} 個は何 mol ですか。${NAN}`, fields: [sf(a * Math.pow(10, e) / NA, 'mol', 2)], hint: 'n ＝ N ÷ 6.0×10²³', idea,
        steps: [`n ＝ ${F(a)} × 10${sup(e)} ÷ (6.0 × 10²³) ＝ ${ap(a * Math.pow(10, e) / NA, 2, 'mol')}`], chk: { t: 'mol', want: 'N2n', a, e } }, 2);
    }
    if (v === 'V2m') {
      const c = pick(COMP.filter(x => x[3] === 'g')), V = pick([1.12, 2.24, 4.48, 5.6, 6.72, 11.2, 22.4, 33.6, 44.8]);
      return QS({ stem: `標準状態で ${F(V)} L の${cn(c)}の質量は何 g ですか。${awNote([c[1]])}${STD}`, fields: [sf(V / VM * c[2], 'g', 2)], hint: 'n ＝ 体積 ÷ 22.4、質量 ＝ n × モル質量', idea,
        steps: [`n ＝ ${F(V)} ÷ 22.4 ＝ ${nm(V / VM)} mol`, `m ＝ ${nm(V / VM)} × ${F(c[2])} ＝ ${ap(V / VM * c[2], 2, 'g')}`], chk: { t: 'mol', want: 'V2m', f: c[1], V, M: c[2] } }, 2);
    }
    const c = pick([['水', 'H2O', 'H'], ['二酸化炭素', 'CO2', 'O'], ['アンモニア', 'NH3', 'H'], ['メタン', 'CH4', 'H'], ['グルコース', 'C6H12O6', 'C'], ['硫酸', 'H2SO4', 'O'], ['プロパン', 'C3H8', 'H'], ['エタノール', 'C2H5OH', 'H']]);
    const n = pick([0.1, 0.2, 0.25, 0.5, 1.5, 2]), k = atoms(c[1])[c[2]];
    return QS({ stem: `${c[0]}（${fd(c[1])}）${sg(n, 2)} mol に含まれる ${c[2]} 原子の数はいくつですか。${NAN}`, fields: [sf(n * k * NA, '個', 2)], hint: `${fd(c[1])} 1分子に ${c[2]} 原子は ${k} 個。`, idea,
      steps: [`${c[2]} 原子の物質量 ＝ ${F(n)} × ${k} ＝ ${F(R(n * k, 4))} mol`, `N ＝ ${F(R(n * k, 4))} × 6.0 × 10²³ ＝ ${ap(n * k * NA, 2, '個')}`], chk: { t: 'mol', want: 'atoms', f: c[1], el: c[2], n } }, 2);
  }
  const SOLID = [['塩化ナトリウム', 'NaCl', 58.5], ['水酸化ナトリウム', 'NaOH', 40], ['グルコース', 'C6H12O6', 180], ['塩化カリウム', 'KCl', 74.5], ['硝酸銀', 'AgNO3', 170]];
  function hcConc() {
    const v = pick(['molar', 'need', 'dilute', 'dilV', 'pct2M', 'M2pct']);
    const idea = 'モル濃度〔mol/L〕＝ 溶質の物質量〔mol〕÷ 溶液の体積〔L〕（溶媒の体積ではない）';
    if (v === 'molar' || v === 'need') {
      const s = pick(SOLID), c = pick([0.05, 0.1, 0.2, 0.25, 0.5, 1]), V = pick([100, 200, 250, 500, 1000]), m = Number(sg(c * V / 1000 * s[2], 3));
      if (v === 'molar') return QS({ stem: `${cn(s)} ${sg(m, 3)} g を水に溶かして、全体を ${V} mL にしました。この水溶液のモル濃度は何 mol/L ですか。${awNote([s[1]])}`, fields: [sf(m / s[2] / (V / 1000), 'mol/L', 2)],
        hint: 'まず溶質の物質量、次に体積を L に直して割る。', idea,
        steps: [`n ＝ ${F(m)} ÷ ${F(s[2])} ＝ ${nm(m / s[2])} mol`, `${V} mL ＝ ${F(V / 1000)} L`, `c ＝ ${nm(m / s[2])} ÷ ${F(V / 1000)} ＝ ${ap(m / s[2] / (V / 1000), 2, 'mol/L')}`], chk: { t: 'mconc', want: 'molar', f: s[1], m, V, M: s[2] } }, 2);
      return QS({ stem: `${sg(c, 2)} mol/L の${s[0]}水溶液を ${V} mL 作るには、${s[0]}（${fd(s[1])}）が何 g 必要ですか。${awNote([s[1]])}`, fields: [sf(c * V / 1000 * s[2], 'g', 2)],
        hint: '必要な物質量 ＝ モル濃度 × 体積〔L〕、質量 ＝ 物質量 × モル質量', idea,
        steps: [`n ＝ ${F(c)} × ${F(V / 1000)} ＝ ${nm(c * V / 1000)} mol`, `m ＝ ${nm(c * V / 1000)} × ${F(s[2])} ＝ ${ap(c * V / 1000 * s[2], 2, 'g')}`], chk: { t: 'mconc', want: 'need', c, V, M: s[2], f: s[1] } }, 2);
    }
    if (v === 'dilute') {
      const c1 = pick([0.1, 0.5, 1, 2, 6]), V1 = pick([10, 20, 25, 50]), V2 = pick([100, 250, 500, 1000]);
      return QS({ stem: `${sg(c1, 2)} mol/L の塩酸 ${V1} mL に水を加えて、全体を ${V2} mL にしました。薄めた塩酸のモル濃度は何 mol/L ですか。`, fields: [sf(c1 * V1 / V2, 'mol/L', 2)],
        hint: '薄めても溶質の物質量は変わらない。', idea: 'c₁V₁ ＝ c₂V₂（溶質の物質量が同じ）',
        steps: [`溶質 ＝ ${F(c1)} × ${F(V1 / 1000)} ＝ ${nm(c1 * V1 / 1000)} mol`, `c ＝ ${nm(c1 * V1 / 1000)} ÷ ${F(V2 / 1000)} ＝ ${ap(c1 * V1 / V2, 2, 'mol/L')}`], chk: { t: 'mconc', want: 'dilute', c1, V1, V2 } }, 2);
    }
    if (v === 'dilV') {
      const c1 = pick([1, 2, 5, 6, 10]), c2 = pick([0.1, 0.2, 0.5]), V2 = pick([100, 250, 500, 1000]);
      return QS({ stem: `${sg(c1, 2)} mol/L の水酸化ナトリウム水溶液を薄めて、${sg(c2, 2)} mol/L の水溶液を ${V2} mL 作ります。もとの水溶液は何 mL 必要ですか。`, fields: [sf(c2 * V2 / c1, 'mL', 2)],
        hint: '作りたい水溶液に含まれる溶質の物質量を先に求める。', idea: 'c₁V₁ ＝ c₂V₂',
        steps: [`必要な溶質 ＝ ${F(c2)} × ${F(V2 / 1000)} ＝ ${nm(c2 * V2 / 1000)} mol`, `V₁ ＝ ${nm(c2 * V2 / 1000)} ÷ ${F(c1)} ＝ ${nm(c2 * V2 / 1000 / c1)} L ＝ ${ap(c2 * V2 / c1, 2, 'mL')}`], chk: { t: 'mconc', want: 'dilV', c1, c2, V2 } }, 2);
    }
    const s = pick([['水酸化ナトリウム', 'NaOH', 40], ['塩化水素', 'HCl', 36.5], ['硫酸', 'H2SO4', 98], ['硝酸', 'HNO3', 63], ['塩化ナトリウム', 'NaCl', 58.5]]);
    const d = pick([1.05, 1.1, 1.2, 1.3, 1.5]), w = pick([5, 10, 15, 20, 25, 30, 40]);
    const c = 1000 * d * w / 100 / s[2];
    if (v === 'pct2M') return QS({ stem: `質量パーセント濃度 ${w}％、密度 ${F(d)} g/cm³ の${s[0]}水溶液のモル濃度は何 mol/L ですか。${awNote([s[1]])}`, fields: [sf(c, 'mol/L', 2)],
      hint: '水溶液 1 L（1000 cm³）で考える：質量 ＝ 1000 × 密度、溶質 ＝ その ' + w + '％', idea: '「1 L あたり」で考えると、％とmol/Lを行き来できる。',
      steps: [`1 L の質量 ＝ 1000 × ${F(d)} ＝ ${F(1000 * d)} g`, `溶質 ＝ ${F(1000 * d)} × ${w}/100 ＝ ${F(R(10 * d * w, 3))} g ＝ ${F(R(10 * d * w, 3))} ÷ ${F(s[2])} ＝ ${nm(c)} mol`, `モル濃度 ＝ ${ap(c, 2, 'mol/L')}`], chk: { t: 'mconc', want: 'pct2M', f: s[1], d, w, M: s[2] } }, 2);
    const cc = Number(sg(c, 2));
    return QS({ stem: `${sg(cc, 2)} mol/L、密度 ${F(d)} g/cm³ の${s[0]}水溶液の質量パーセント濃度は何％ですか。${awNote([s[1]])}`, fields: [sf(cc * s[2] / (10 * d), '％', 2)],
      hint: '水溶液 1 L で考える：溶質の質量 ＝ ' + F(cc) + ' × モル質量、水溶液の質量 ＝ 1000 × 密度', idea: '「1 L あたり」で考えると、％とmol/Lを行き来できる。',
      steps: [`溶質 ＝ ${F(cc)} × ${F(s[2])} ＝ ${F(R(cc * s[2], 3))} g`, `水溶液 ＝ 1000 × ${F(d)} ＝ ${F(1000 * d)} g`, `${F(R(cc * s[2], 3))} ÷ ${F(1000 * d)} × 100 ＝ ${ap(cc * s[2] / (10 * d), 2, '％')}`], chk: { t: 'mconc', want: 'M2pct', f: s[1], c: cc, d, M: s[2] } }, 2);
  }

  const RX = [
    { id: 'h2o', l: [[2, 'H2', '水素', 'g'], [1, 'O2', '酸素', 'g']], r: [[2, 'H2O', '水', 'l']] },
    { id: 'ch4', l: [[1, 'CH4', 'メタン', 'g'], [2, 'O2', '酸素', 'g']], r: [[1, 'CO2', '二酸化炭素', 'g'], [2, 'H2O', '水', 'l']] },
    { id: 'c3h8', l: [[1, 'C3H8', 'プロパン', 'g'], [5, 'O2', '酸素', 'g']], r: [[3, 'CO2', '二酸化炭素', 'g'], [4, 'H2O', '水', 'l']] },
    { id: 'mgo', l: [[2, 'Mg', 'マグネシウム', 's'], [1, 'O2', '酸素', 'g']], r: [[2, 'MgO', '酸化マグネシウム', 's']] },
    { id: 'cuo', l: [[2, 'Cu', '銅', 's'], [1, 'O2', '酸素', 'g']], r: [[2, 'CuO', '酸化銅(Ⅱ)', 's']] },
    { id: 'al', l: [[4, 'Al', 'アルミニウム', 's'], [3, 'O2', '酸素', 'g']], r: [[2, 'Al2O3', '酸化アルミニウム', 's']] },
    { id: 'caco3', l: [[1, 'CaCO3', '炭酸カルシウム', 's'], [2, 'HCl', '塩化水素', 'aq']], r: [[1, 'CaCl2', '塩化カルシウム', 'aq'], [1, 'H2O', '水', 'l'], [1, 'CO2', '二酸化炭素', 'g']] },
    { id: 'zn', l: [[1, 'Zn', '亜鉛', 's'], [2, 'HCl', '塩化水素', 'aq']], r: [[1, 'ZnCl2', '塩化亜鉛', 'aq'], [1, 'H2', '水素', 'g']] },
    { id: 'h2o2', l: [[2, 'H2O2', '過酸化水素', 'aq']], r: [[2, 'H2O', '水', 'l'], [1, 'O2', '酸素', 'g']] },
    { id: 'nh3', l: [[1, 'N2', '窒素', 'g'], [3, 'H2', '水素', 'g']], r: [[2, 'NH3', 'アンモニア', 'g']] }
  ];
  const rxStr = rx => [rx.l, rx.r].map(side => side.map(([c, f]) => (c === 1 ? '' : c) + fd(f)).join(' ＋ ')).join(' → ');
  function hcReact() {
    const rx = pick(RX), sp = [...rx.l.map(x => x.concat('l')), ...rx.r.map(x => x.concat('r'))];
    const A = pick(sp.filter(x => x[3] !== 'aq')), B = pick(sp.filter(x => x !== A && x[3] !== 'aq'));
    const MA = molar(A[1]), MB = molar(B[1]);
    const gasA = A[3] === 'g', gasB = B[3] === 'g';
    const vv = gasA && gasB && Math.random() < 0.3;
    const verb = B[4] === 'r' ? (A[4] === 'r' ? '生じましたか' : '生じますか') : (A[4] === 'r' ? '反応しましたか' : '必要ですか');
    const idea = '化学反応式の係数の比 ＝ 物質量（mol）の比（気体なら同温・同圧での体積の比）。';
    if (vv) {
      const VA = A[0] * pick([1, 2, 3, 4, 5, 10, 20]);
      const VB = VA * B[0] / A[0];
      return Q({ stem: `反応式 ${rxStr(rx)} で、${A[2]}が ${VA} L ${A[4] === 'r' ? '生じた' : '完全に反応した'}とき、${B[2]}は同じ温度・圧力で何 L ${verb}。`, fields: [fld(VB, 'L')],
        hint: '気体どうしなら、同温・同圧での体積の比 ＝ 係数の比。', idea,
        steps: [`係数の比 ${fd(A[1])} : ${fd(B[1])} ＝ ${A[0]} : ${B[0]}`, `${VA} × ${B[0]}/${A[0]} ＝ ${F(R(VB, 4))} L`], chk: { t: 'react', want: 'vratio', rx: rx.id, A: A[1], B: B[1], VA } });
    }
    const nA = pick([0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 1, 1.5, 2]);
    const giveV = gasA && Math.random() < 0.5;
    const xA = giveV ? Number(sg(nA * VM, 3)) : Number(sg(nA * MA, 3));
    const nAA = giveV ? xA / VM : xA / MA, nB = nAA * B[0] / A[0];
    const askV = gasB && Math.random() < 0.5;
    const ans = askV ? nB * VM : nB * MB;
    const fs = [A[1], B[1]];
    return QS({ stem: `反応式 ${rxStr(rx)} で、${A[2]}（${fd(A[1])}）が${giveV ? `標準状態で ${sg(xA, 3)} L ` : `${sg(xA, 3)} g `}${A[4] === 'r' ? '生じた' : '完全に反応した'}とき、${B[2]}（${fd(B[1])}）は${askV ? '標準状態で何 L' : '何 g'} ${verb}。${!giveV || !askV ? awNote(fs.filter((f, i) => (i === 0 ? !giveV : !askV))) : ''}${giveV || askV ? STD : ''}`,
      fields: [sf(ans, askV ? 'L' : 'g', 2)], hint: '① 与えられた量を mol に直す → ② 係数の比で相手の mol → ③ 聞かれた量（g や L）に直す', idea,
      steps: [`${fd(A[1])}：${giveV ? `${F(xA)} ÷ 22.4` : `${F(xA)} ÷ ${F(MA)}`} ＝ ${nm(nAA)} mol`, `係数の比 ${fd(A[1])} : ${fd(B[1])} ＝ ${A[0]} : ${B[0]} より ${fd(B[1])} は ${nm(nAA)} × ${B[0]}/${A[0]} ＝ ${nm(nB)} mol`,
        askV ? `${nm(nB)} × 22.4 ＝ ${ap(ans, 2, 'L')}` : `${nm(nB)} × ${F(MB)} ＝ ${ap(ans, 2, 'g')}`],
      chk: { t: 'react', want: (giveV ? 'V' : 'm') + (askV ? 'V' : 'm'), rx: rx.id, A: A[1], B: B[1], x: xA } }, 2);
  }

  const ACID = [['塩酸', 'HCl', 1], ['硫酸', 'H2SO4', 2], ['酢酸水溶液', 'CH3COOH', 1], ['シュウ酸水溶液', '(COOH)2', 2]];
  const BASE = [['水酸化ナトリウム水溶液', 'NaOH', 1], ['水酸化カリウム水溶液', 'KOH', 1], ['水酸化カルシウム水溶液', 'Ca(OH)2', 2], ['水酸化バリウム水溶液', 'Ba(OH)2', 2], ['アンモニア水', 'NH3', 1]];
  const NEUT = '中和：酸の価数 × 酸の物質量 ＝ 塩基の価数 × 塩基の物質量（ちょうど中和したとき）';
  const s3 = x => sg(x, 3);
  function hcNeut() {
    const v = pick(['ca', 'cb', 'vb', 'vinegar', 'solid']);
    const A = pick(ACID), B = pick(BASE);
    if (v === 'ca' || v === 'cb') {
      const known = pick([0.1, 0.2, 0.05]), Vu = pick([10, 20, 25]), Vt = int(60, 300) / 10;
      const ua = v === 'ca';
      const c = ua ? B[2] * known * Vt / (A[2] * Vu) : A[2] * known * Vt / (B[2] * Vu);
      return QS({ stem: ua ? `濃度のわからない${A[0]}（${fd(A[1])}）${F(Vu)}.0 mL を、${s3(known)} mol/L の${B[0]}（${fd(B[1])}）で滴定すると、${Vt.toFixed(1)} mL でちょうど中和しました。${A[0].replace(/水溶液$|水$/, '')}のモル濃度は何 mol/L ですか。`
        : `濃度のわからない${B[0]}（${fd(B[1])}）${F(Vu)}.0 mL を、${s3(known)} mol/L の${A[0]}（${fd(A[1])}）で滴定すると、${Vt.toFixed(1)} mL でちょうど中和しました。${B[0].replace(/水溶液$|水$/, '')}のモル濃度は何 mol/L ですか。`,
        fields: [sf(c, 'mol/L', 3)], hint: `${fd(A[1])} は ${A[2]} 価の酸、${fd(B[1])} は ${B[2]} 価の塩基。`, idea: NEUT,
        steps: ua ? [`${A[2]} × c × ${F(Vu)}/1000 ＝ ${B[2]} × ${s3(known)} × ${Vt.toFixed(1)}/1000`, `c ＝ ${ap(c, 3, 'mol/L')}`] : [`${A[2]} × ${s3(known)} × ${Vt.toFixed(1)}/1000 ＝ ${B[2]} × c × ${F(Vu)}/1000`, `c ＝ ${ap(c, 3, 'mol/L')}`],
        chk: { t: 'neut', want: v, A: A[1], B: B[1], known, Vu, Vt } }, 3);
    }
    if (v === 'vb') {
      const ca = pick([0.1, 0.15, 0.2, 0.05, 0.25]), Va = pick([10, 20, 25]), cb = pick([0.1, 0.2, 0.05]);
      const Vb = A[2] * ca * Va / (B[2] * cb);
      return QS({ stem: `${s3(ca)} mol/L の${A[0]}（${fd(A[1])}）${F(Va)}.0 mL をちょうど中和するには、${s3(cb)} mol/L の${B[0]}（${fd(B[1])}）が何 mL 必要ですか。`, fields: [sf(Vb, 'mL', 3)],
        hint: `${fd(A[1])} は ${A[2]} 価、${fd(B[1])} は ${B[2]} 価。`, idea: NEUT,
        steps: [`${A[2]} × ${s3(ca)} × ${F(Va)}/1000 ＝ ${B[2]} × ${s3(cb)} × V/1000`, `V ＝ ${ap(Vb, 3, 'mL')}`], chk: { t: 'neut', want: 'vb', A: A[1], B: B[1], ca, Va, cb } }, 3);
    }
    if (v === 'vinegar') {
      const Vt = int(60, 90) / 10;
      const c = 10 * 0.1 * Vt / 10;
      return QS({ stem: `食酢を水で正確に10倍に薄め、その 10.0 mL を 0.100 mol/L の水酸化ナトリウム水溶液で滴定すると、${Vt.toFixed(1)} mL でちょうど中和しました。もとの食酢に含まれる酢酸（CH₃COOH）のモル濃度は何 mol/L ですか（食酢の酸は酢酸だけとします）。`, fields: [sf(c, 'mol/L', 3)],
        hint: 'まず薄めた液の濃度を求め、それを10倍する。酢酸は1価、NaOHも1価。', idea: NEUT,
        steps: [`薄めた液：1 × c′ × 10.0 ＝ 1 × 0.100 × ${Vt.toFixed(1)} より c′ ＝ ${nm(0.1 * Vt / 10)} mol/L`, `もとの食酢 ＝ ${nm(0.1 * Vt / 10)} × 10 ＝ ${ap(c, 3, 'mol/L')}`], chk: { t: 'neut', want: 'vinegar', Vt } }, 3);
    }
    const a = pick([ACID[0], ACID[1]]), ca = pick([0.1, 0.2, 0.5]), Va = pick([50, 100, 200, 250]);
    const m = a[2] * ca * Va / 1000 * 40;
    return QS({ stem: `${sg(ca, 2)} mol/L の${a[0]}（${fd(a[1])}）${Va} mL をちょうど中和するには、水酸化ナトリウム（NaOH）の固体が何 g 必要ですか。${awNote(['NaOH'])}`, fields: [sf(m, 'g', 2)],
      hint: `${fd(a[1])} は ${a[2]} 価の酸、NaOH は 1 価の塩基。NaOH の物質量を出してから g に直す。`, idea: NEUT,
      steps: [`${a[2]} × ${F(ca)} × ${F(Va / 1000)} ＝ 1 × n より n ＝ ${nm(a[2] * ca * Va / 1000)} mol`, `m ＝ ${nm(a[2] * ca * Va / 1000)} × 40 ＝ ${ap(m, 2, 'g')}`], chk: { t: 'neut', want: 'solid', A: a[1], ca, Va } }, 2);
  }
  const ex10 = k => `1.0 × 10${sup(-k)}`;
  function hcPh() {
    const v = pick(['acid', 'h2so4', 'base', 'baoh', 'weak', 'dil', 'times']);
    const idea = 'pH ＝ −log₁₀[H⁺]。[H⁺] ＝ 1.0 × 10⁻ⁿ mol/L なら pH ＝ n。25℃では [H⁺][OH⁻] ＝ 1.0 × 10⁻¹⁴。';
    if (v === 'acid') {
      const k = int(1, 4), dec = Math.random() < 0.4;
      return Q({ stem: `${dec ? F(Math.pow(10, -k)) : ex10(k)} mol/L の塩酸の pH を求めてください。塩化水素は完全に電離するものとします。`, fields: [fld(k, '')], hint: 'HCl → H⁺ ＋ Cl⁻。[H⁺] ＝ 塩酸の濃度', idea,
        steps: [`[H⁺] ＝ ${ex10(k)} mol/L`, `pH ＝ ${k}`], chk: { t: 'ph', want: 'acid', k } });
    }
    if (v === 'h2so4') {
      const k = int(1, 3);
      return Q({ stem: `5.0 × 10${sup(-k - 1)} mol/L の硫酸の pH を求めてください。硫酸は完全に電離するものとします。`, fields: [fld(k, '')], hint: 'H₂SO₄ → 2H⁺ ＋ SO₄²⁻。[H⁺] は硫酸の濃度の2倍。', idea,
        steps: [`[H⁺] ＝ 2 × 5.0 × 10${sup(-k - 1)} ＝ ${ex10(k)} mol/L`, `pH ＝ ${k}`], chk: { t: 'ph', want: 'h2so4', c: 5 * Math.pow(10, -k - 1) } });
    }
    if (v === 'base' || v === 'baoh') {
      const k = int(1, 4), ba = v === 'baoh';
      return Q({ stem: ba ? `5.0 × 10${sup(-k - 1)} mol/L の水酸化バリウム水溶液の pH を求めてください。完全に電離するものとし、水のイオン積は 1.0 × 10⁻¹⁴ (mol/L)² とします。` : `${ex10(k)} mol/L の水酸化ナトリウム水溶液の pH を求めてください。完全に電離するものとし、水のイオン積は 1.0 × 10⁻¹⁴ (mol/L)² とします。`,
        fields: [fld(14 - k, '')], hint: ba ? 'Ba(OH)₂ → Ba²⁺ ＋ 2OH⁻。まず [OH⁻]、次に [H⁺] ＝ 10⁻¹⁴ ÷ [OH⁻]' : 'まず [OH⁻]、次に [H⁺] ＝ 10⁻¹⁴ ÷ [OH⁻]', idea,
        steps: [`[OH⁻] ＝ ${ba ? `2 × 5.0 × 10${sup(-k - 1)} ＝ ` : ''}${ex10(k)} mol/L`, `[H⁺] ＝ 1.0 × 10⁻¹⁴ ÷ ${ex10(k)} ＝ ${ex10(14 - k)} mol/L`, `pH ＝ ${14 - k}`], chk: { t: 'ph', want: ba ? 'baoh' : 'base', c: (ba ? 5 : 1) * Math.pow(10, -k - (ba ? 1 : 0)) } });
    }
    if (v === 'weak') {
      const a = int(0, 2), b = int(1, 3);
      const c = Math.pow(10, -a), al = Math.pow(10, -b);
      return Q({ stem: `${sg(c, 2)} mol/L の酢酸水溶液の電離度が ${sg(al, 2)} のとき、pH を求めてください。`, fields: [fld(a + b, '')], hint: '[H⁺] ＝ 濃度 × 電離度', idea: '電離度：溶けた酸のうち、電離したものの割合。酢酸は弱酸なので電離度が小さい。',
        steps: [`[H⁺] ＝ ${F(c)} × ${F(al)} ＝ ${ex10(a + b)} mol/L`, `pH ＝ ${a + b}`], chk: { t: 'ph', want: 'weak', c, al } });
    }
    if (v === 'dil') {
      const acid = Math.random() < 0.6, p = acid ? int(1, 3) : int(11, 13), k = int(1, 3);
      const q = acid ? p + k : p - k;
      if (acid ? q > 6 : q < 8) return hcPh();
      return Q({ stem: `pH ${p} の${acid ? '塩酸' : '水酸化ナトリウム水溶液'}を、水で ${Math.pow(10, k)} 倍に薄めました。pH はいくつになりますか。`, fields: [fld(q, '')],
        hint: acid ? '[H⁺] が 1/10 になるごとに pH は 1 大きくなる。' : '[OH⁻] が 1/10 になるごとに pH は 1 小さくなる（7 に近づく）。', idea: '薄めると pH は 7 に近づく（7 はこえない）。',
        steps: acid ? [`[H⁺] は 1/${Math.pow(10, k)} → pH は ${k} 大きくなる`, `pH ＝ ${p} ＋ ${k} ＝ ${q}`] : [`[OH⁻] は 1/${Math.pow(10, k)} → pOH は ${k} 大きくなり、pH は ${k} 小さくなる`, `pH ＝ ${p} − ${k} ＝ ${q}`], chk: { t: 'ph', want: acid ? 'dilA' : 'dilB', p, k } });
    }
    const p1 = int(1, 3), p2 = p1 + int(1, 3);
    return Q({ stem: `pH ${p1} の塩酸を水で薄めて pH ${p2} にするには、何倍に薄めればよいですか。`, fields: [fld(Math.pow(10, p2 - p1), '倍')], hint: 'pH が 1 大きくなる ＝ [H⁺] が 1/10', idea,
      steps: [`[H⁺]：${ex10(p1)} → ${ex10(p2)}`, `${Math.pow(10, p2 - p1)} 倍`], chk: { t: 'ph', want: 'times', p1, p2 } });
  }
  const OXN = [['KMnO4', 'Mn', 7], ['MnO2', 'Mn', 4], ['K2Cr2O7', 'Cr', 6], ['H2SO4', 'S', 6], ['SO2', 'S', 4], ['H2S', 'S', -2], ['HNO3', 'N', 5], ['NH3', 'N', -3], ['NO2', 'N', 4], ['CO2', 'C', 4],
    ['CH4', 'C', -4], ['H2O2', 'O', -1], ['Fe2O3', 'Fe', 3], ['CuO', 'Cu', 2], ['Cu2O', 'Cu', 1], ['NaClO', 'Cl', 1], ['HCl', 'Cl', -1], ['Cl2', 'Cl', 0], ['SO4', 'S', 6, -2], ['MnO4', 'Mn', 7, -1], ['NH4', 'N', -3, 1],
    ['Cr2O7', 'Cr', 6, -2], ['NO3', 'N', 5, -1], ['Fe3O4', 'Fe', null]];
  const chgS = z => z ? (Math.abs(z) === 1 ? '' : sup(Math.abs(z))) + (z > 0 ? '⁺' : '⁻') : '';
  const OXI = [['過マンガン酸カリウム', 'KMnO4', 5, 'MnO₄⁻ ＋ 8H⁺ ＋ 5e⁻ → Mn²⁺ ＋ 4H₂O'], ['二クロム酸カリウム', 'K2Cr2O7', 6, 'Cr₂O₇²⁻ ＋ 14H⁺ ＋ 6e⁻ → 2Cr³⁺ ＋ 7H₂O']];
  const RED = [['過酸化水素', 'H2O2', 2, 'H₂O₂ → O₂ ＋ 2H⁺ ＋ 2e⁻'], ['シュウ酸', '(COOH)2', 2, '(COOH)₂ → 2CO₂ ＋ 2H⁺ ＋ 2e⁻'], ['硫酸鉄(Ⅱ)', 'FeSO4', 1, 'Fe²⁺ → Fe³⁺ ＋ e⁻']];
  function hcRedox() {
    const v = pick(['ox', 'ox', 'tit', 'tit', 'ratio']);
    if (v === 'ox') {
      const o = pick(OXN.filter(x => x[2] != null)), z = o[3] || 0;
      return Q({ stem: `${z ? 'イオン ' : ''}${fd(o[0])}${chgS(z)} の中の ${o[1]} 原子の酸化数を求めてください（負のときは − をつける。＋はつけなくてもよい）。`, fields: [fld(o[2], '')],
        hint: '化合物では酸化数の合計 ＝ 0、イオンでは合計 ＝ イオンの電荷。H は ＋1、O は −2（H₂O₂ の O は −1）、アルカリ金属（Na・K）は ＋1。単体は 0。', idea: '酸化数が増える ＝ 酸化された、減る ＝ 還元された。',
        steps: [o[0] === 'Cl2' ? '単体なので 0' : o[0] === 'H2O2' ? 'H が ＋1 × 2 ＝ ＋2。合計 0 なので O 2個で −2 → O は −1' : `合計が ${z} になるように ${o[1]} の酸化数 x を決める`, `${o[1]} の酸化数 ＝ ${o[2] > 0 ? '＋' : ''}${o[2]}`], chk: { t: 'redox', want: 'ox', f: o[0], el: o[1], z, neg: true } });
    }
    const O = pick(OXI), Rd = pick(RED);
    if (v === 'ratio') {
      const nO = pick([0.01, 0.02, 0.05, 0.1, 1]);
      return Q({ stem: `酸性の水溶液中で、${O[0]}（${fd(O[1])}）${sg(nO, 2)} mol と過不足なく反応する${Rd[0]}（${fd(Rd[1])}）は何 mol ですか。半反応式は ${O[3]}、${Rd[3]} です。`, fields: [fld(nO * O[2] / Rd[2], 'mol')],
        hint: '酸化剤が受け取る電子の数 ＝ 還元剤が出す電子の数', idea: '酸化還元：やりとりする電子の物質量が等しい。',
        steps: [`${fd(O[1])} が受け取る電子 ＝ ${F(nO)} × ${O[2]} ＝ ${F(R(nO * O[2], 4))} mol`, `${fd(Rd[1])} は1 mol で電子 ${Rd[2]} mol を出すので ${F(R(nO * O[2], 4))} ÷ ${Rd[2]} ＝ ${F(R(nO * O[2] / Rd[2], 4))} mol`], chk: { t: 'redox', want: 'ratio', O: O[1], Rd: Rd[1], nO } });
    }
    const cO = pick([0.01, 0.02, 0.05]), Vr = pick([10, 20, 25]), VO = int(80, 250) / 10;
    const cR = O[2] * cO * VO / (Rd[2] * Vr);
    return QS({ stem: `濃度のわからない${Rd[0]}水溶液 ${F(Vr)}.0 mL に硫酸を加えて酸性にし、${s3(cO)} mol/L の${O[0]}（${fd(O[1])}）水溶液で滴定すると、${VO.toFixed(1)} mL でちょうど反応しました。${Rd[0]}水溶液のモル濃度は何 mol/L ですか。半反応式は ${O[3]}、${Rd[3]} です。`,
      fields: [sf(cR, 'mol/L', 3)], hint: '受け取る電子の物質量 ＝ 出す電子の物質量', idea: '酸化剤の e⁻ の数 × 物質量 ＝ 還元剤の e⁻ の数 × 物質量',
      steps: [`${O[2]} × ${s3(cO)} × ${VO.toFixed(1)}/1000 ＝ ${Rd[2]} × c × ${F(Vr)}/1000`, `c ＝ ${ap(cR, 3, 'mol/L')}`], chk: { t: 'redox', want: 'tit', O: O[1], Rd: Rd[1], cO, VO, Vr } }, 3);
  }

  // ---------------------------------------------------------------- 化学基礎 難関（組み合わせ）
  function kcExcess() {
    const v = pick(['h2', 'rem', 'gas', 'ch4']);
    if (v === 'h2' || v === 'rem') {
      let nMg, c, V, nH;
      for (;;) { nMg = pick([0.01, 0.02, 0.025, 0.05]); c = pick([0.5, 1, 2]); V = pick([10, 20, 25, 40, 50, 100]); nH = c * V / 1000; if (Math.abs(nMg - nH / 2) > 1e-9) break; }
      const mg = Number(sg(nMg * 24, 2)), n2 = Math.min(nMg, nH / 2), mgEx = nMg > nH / 2;
      const head = `マグネシウム ${sg(mg, 2)} g に ${sg(c, 2)} mol/L の塩酸 ${V} mL を加えて、反応が終わるまでおきました（Mg ＋ 2HCl → MgCl₂ ＋ H₂）。`;
      const steps0 = [`Mg ＝ ${F(mg)} ÷ 24 ＝ ${nm(nMg)} mol、HCl ＝ ${F(c)} × ${F(V / 1000)} ＝ ${nm(nH)} mol`, `Mg ${nm(nMg)} mol と反応する HCl は ${nm(2 * nMg)} mol → ${mgEx ? '塩酸が足りない（マグネシウムが余る）' : 'マグネシウムが全部反応する（塩酸が余る）'}`];
      if (v === 'h2') return QS({ stem: `${head}発生した水素は、標準状態で何 mL ですか。${awNote(['Mg'])}${STD}`, fields: [sf(n2 * VM * 1000, 'mL', 2)],
        hint: 'どちらかが余る。足りないほう（全部反応するほう）で生じる量が決まる。', idea: '過不足のある反応：少ないほう（限定する物質）を基準に計算する。',
        steps: [...steps0, `H₂ ＝ ${nm(n2)} mol → ${nm(n2)} × 22.4 × 1000 ＝ ${ap(n2 * VM * 1000, 2, 'mL')}`], chk: { t: 'kex', want: 'h2', mg, c, V } }, 2);
      return QS({ stem: `${head}${mgEx ? '反応しないで余ったマグネシウムは何 g ですか。' : '反応しないで余った塩化水素は何 mol ですか。'}${awNote(['Mg'])}`, fields: [sf(mgEx ? (nMg - nH / 2) * 24 : nH - 2 * nMg, mgEx ? 'g' : 'mol', 2)],
        hint: 'まず両方を mol に直し、係数の比 1 : 2 と比べる。', idea: '過不足のある反応：少ないほう（限定する物質）を基準に計算する。',
        steps: [...steps0, mgEx ? `余る Mg ＝ ${nm(nMg)} − ${nm(nH / 2)} ＝ ${nm(nMg - nH / 2)} mol → × 24 ＝ ${ap((nMg - nH / 2) * 24, 2, 'g')}` : `余る HCl ＝ ${nm(nH)} − ${nm(2 * nMg)} ＝ ${ap(nH - 2 * nMg, 2, 'mol')}`], chk: { t: 'kex', want: mgEx ? 'remMg' : 'remHCl', mg, c, V } }, 2);
    }
    if (v === 'gas') {
      let a, b; for (;;) { a = pick([10, 20, 30, 40, 50, 60]); b = pick([10, 20, 30, 40]); if (a !== 2 * b) break; }
      const rem = a > 2 * b ? a - 2 * b : b - a / 2, which = a > 2 * b ? '水素' : '酸素';
      return Q({ stem: `水素 ${a} mL と酸素 ${b} mL を混ぜて点火し、完全に反応させました（2H₂ ＋ O₂ → 2H₂O）。もとの温度・圧力に戻したとき、残った気体は何 mL ですか。生じた水は液体で、体積は考えません。`, fields: [fld(rem, 'mL')],
        hint: '同温・同圧では、体積の比 ＝ 物質量の比。H₂ : O₂ ＝ 2 : 1 で反応する。', idea: '過不足のある反応：少ないほうを基準に計算する。',
        steps: [`${b} mL の O₂ と反応する H₂ は ${2 * b} mL`, a > 2 * b ? `H₂ が余る：${a} − ${2 * b} ＝ ${rem} mL（残るのは${which}）` : `O₂ が余る：H₂ ${a} mL と反応する O₂ は ${a / 2} mL、${b} − ${a / 2} ＝ ${F(rem)} mL（残るのは${which}）`], chk: { t: 'kex', want: 'gas', a, b } });
    }
    const a = pick([10, 20, 30, 50]), b = 2 * a + pick([10, 20, 30, 40, 50]);
    return Q({ stem: `メタン ${a} mL と酸素 ${b} mL を混ぜて点火し、メタンを完全に燃やしました（CH₄ ＋ 2O₂ → CO₂ ＋ 2H₂O）。もとの温度・圧力に戻したとき、気体は全部で何 mL ですか。生じた水は液体で、体積は考えません。`, fields: [fld(a + b - 2 * a, 'mL')],
      hint: '残るのは、生じた CO₂ と、余った O₂。', idea: '同温・同圧では、体積の比 ＝ 係数の比。',
      steps: [`使われる O₂ ＝ ${2 * a} mL、余る O₂ ＝ ${b} − ${2 * a} ＝ ${b - 2 * a} mL`, `生じる CO₂ ＝ ${a} mL`, `合計 ${a} ＋ ${b - 2 * a} ＝ ${b - a} mL`], chk: { t: 'kex', want: 'ch4', a, b } });
  }
  function kcBack() {
    const v = pick(['nh3', 'co2', 'mix']);
    if (v === 'mix') {
      const c1 = pick([0.1, 0.2]), V1 = pick([10, 20, 25]), c2 = pick([0.05, 0.1]), V2 = pick([10, 20]), c3 = pick([0.1, 0.2]);
      const V3 = (c1 * V1 + 2 * c2 * V2) / c3;
      return QS({ stem: `${s3(c1)} mol/L の塩酸 ${V1}.0 mL と、${s3(c2)} mol/L の硫酸 ${V2}.0 mL を混ぜた水溶液を、${s3(c3)} mol/L の水酸化ナトリウム水溶液で中和するには、何 mL 必要ですか。`, fields: [sf(V3, 'mL', 3)],
        hint: '酸が2種類あるときは、出す H⁺ の物質量を足す（硫酸は2価）。', idea: '中和：H⁺ の物質量の合計 ＝ OH⁻ の物質量の合計',
        steps: [`H⁺ ＝ ${s3(c1)} × ${V1}/1000 ＋ 2 × ${s3(c2)} × ${V2}/1000 ＝ ${nm((c1 * V1 + 2 * c2 * V2) / 1000)} mol`, `V ＝ ${nm((c1 * V1 + 2 * c2 * V2) / 1000)} ÷ ${s3(c3)} × 1000 ＝ ${ap(V3, 3, 'mL')}`], chk: { t: 'kback', want: 'mix', c1, V1, c2, V2, c3 } }, 3);
    }
    const nh = v === 'nh3';
    let c1, V1, c2, V2, n;
    for (;;) {
      c1 = pick([0.05, 0.1]); V1 = pick([20, 25, 50]); c2 = pick([0.1, 0.2]); V2 = int(40, 300) / 10;
      n = nh ? (2 * c1 * V1 - c2 * V2) / 1000 : (2 * c1 * V1 - c2 * V2) / 2000;
      if (n > 0.0005) break;
    }
    if (nh) return QS({ stem: `ある量のアンモニアを、${s3(c1)} mol/L の硫酸 ${V1}.0 mL（多め）にすべて吸収させました。残った硫酸を ${s3(c2)} mol/L の水酸化ナトリウム水溶液で滴定すると、${V2.toFixed(1)} mL でちょうど中和しました。吸収させたアンモニアは、標準状態で何 mL ですか。${STD}`,
      fields: [sf(n * VM * 1000, 'mL', 3)], hint: '硫酸（2価）が出す H⁺ ＝ アンモニアが受け取った分 ＋ NaOH が受け取った分', idea: '逆滴定：多めの酸に塩基を吸収させ、残りの酸を滴定して、差から求める。',
      steps: [`H⁺ ＝ 2 × ${s3(c1)} × ${V1}/1000 ＝ ${nm(2 * c1 * V1 / 1000)} mol`, `NaOH が中和した分 ＝ ${s3(c2)} × ${V2.toFixed(1)}/1000 ＝ ${nm(c2 * V2 / 1000)} mol`, `NH₃ ＝ ${nm(2 * c1 * V1 / 1000)} − ${nm(c2 * V2 / 1000)} ＝ ${nm(n)} mol → × 22.4 × 1000 ＝ ${ap(n * VM * 1000, 3, 'mL')}`],
      chk: { t: 'kback', want: 'nh3', c1, V1, c2, V2 } }, 3);
    return QS({ stem: `ある量の二酸化炭素を、${s3(c1)} mol/L の水酸化バリウム水溶液 ${V1}.0 mL（多め）にすべて吸収させました（Ba(OH)₂ ＋ CO₂ → BaCO₃ ＋ H₂O）。残った水酸化バリウムを ${s3(c2)} mol/L の塩酸で滴定すると、${V2.toFixed(1)} mL でちょうど中和しました。吸収させた二酸化炭素は、標準状態で何 mL ですか。${STD}`,
      fields: [sf(n * VM * 1000, 'mL', 3)], hint: 'Ba(OH)₂ は2価の塩基。CO₂ 1 mol は Ba(OH)₂ 1 mol（OH⁻ 2 mol）と反応する。', idea: '逆滴定：多めの塩基に吸収させ、残りを酸で滴定して、差から求める。',
      steps: [`OH⁻ ＝ 2 × ${s3(c1)} × ${V1}/1000 ＝ ${nm(2 * c1 * V1 / 1000)} mol`, `塩酸が中和した分 ＝ ${s3(c2)} × ${V2.toFixed(1)}/1000 ＝ ${nm(c2 * V2 / 1000)} mol`, `CO₂ が使った OH⁻ ＝ ${nm(2 * c1 * V1 / 1000 - c2 * V2 / 1000)} mol → CO₂ ＝ その半分 ＝ ${nm(n)} mol`, `${nm(n)} × 22.4 × 1000 ＝ ${ap(n * VM * 1000, 3, 'mL')}`],
      chk: { t: 'kback', want: 'co2', c1, V1, c2, V2 } }, 3);
  }
  function kcNeutmix() {
    let acid, k, Vt, c, diff, Va, Vb;
    for (;;) {
      acid = Math.random() < 0.6; k = int(1, 3); Vt = pick([100, 200, 500, 1000]); c = pick([0.05, 0.1, 0.2]);
      diff = Math.pow(10, -k) * Vt / c; Va = R(acid ? (Vt + diff) / 2 : (Vt - diff) / 2, 6); Vb = R(Vt - Va, 6);
      if (Math.abs(R(Va, 1) - Va) < 1e-9 && Va >= 5 && Vb >= 5) break;
    }
    const cs = sg(c, 2);
    return Q({ stem: `${cs} mol/L の塩酸 ${F(Va)} mL と ${cs} mol/L の水酸化ナトリウム水溶液 ${F(Vb)} mL を混ぜました。混ぜた水溶液の pH を求めてください（体積は足し算でよい。水のイオン積は 1.0 × 10⁻¹⁴ (mol/L)²）。`, fields: [fld(acid ? k : 14 - k, '')],
      hint: '余った H⁺（または OH⁻）の物質量 ÷ 全体の体積 で濃度を出す。', idea: '中和しても余ったほうが pH を決める。',
      steps: [`H⁺ ＝ ${cs} × ${F(Va / 1000)} ＝ ${nm(c * Va / 1000)} mol、OH⁻ ＝ ${cs} × ${F(Vb / 1000)} ＝ ${nm(c * Vb / 1000)} mol`, `余る ${acid ? 'H⁺' : 'OH⁻'} ＝ ${nm(c * Math.abs(Va - Vb) / 1000)} mol、全体 ${F(Vt / 1000)} L → ${ex10(k)} mol/L`,
        acid ? `pH ＝ ${k}` : `[H⁺] ＝ ${ex10(14 - k)} mol/L、pH ＝ ${14 - k}`], chk: { t: 'kmix', want: acid ? 'acid' : 'base', Va, Vb, c } });
  }
  const HYD = [['硫酸銅(Ⅱ)五水和物', 'CuSO4·5H2O', 'CuSO4', '硫酸銅(Ⅱ)'], ['炭酸ナトリウム十水和物', 'Na2CO3·10H2O', 'Na2CO3', '炭酸ナトリウム']];
  function kcHydrate() {
    const v = pick(['make', 'anh', 'pct', 'avg', 'frac']);
    if (v === 'avg' || v === 'frac') {
      const pairs = [['窒素', 'N2', '酸素', 'O2'], ['水素', 'H2', '窒素', 'N2'], ['メタン', 'CH4', '二酸化炭素', 'CO2'], ['酸素', 'O2', '二酸化炭素', 'CO2'], ['窒素', 'N2', 'アルゴン', 'Ar']];
      const p = pick(pairs.slice(0, 4)), M1 = molar(p[1]), M2 = molar(p[3]);
      if (v === 'avg') {
        const [a, b] = pick([[4, 1], [1, 1], [3, 1], [1, 3], [2, 3], [3, 2]]);
        const Mav = (a * M1 + b * M2) / (a + b);
        return Q({ stem: `${p[0]}と${p[2]}を、物質量の比 ${a} : ${b} で混ぜた気体の平均分子量を求めてください。${awNote([p[1], p[3]])}`, fields: [fld(Mav, '')],
          hint: '平均分子量 ＝ 各成分の分子量 × その割合（mol の割合）の合計', idea: '空気（N₂ : O₂ ≒ 4 : 1）の平均分子量は約29。',
          steps: [`${fd(p[1])} ＝ ${F(M1)}、${fd(p[3])} ＝ ${F(M2)}`, `${F(M1)} × ${a}/${a + b} ＋ ${F(M2)} × ${b}/${a + b} ＝ ${F(R(Mav, 4))}`], chk: { t: 'khyd', want: 'avg', f1: p[1], f2: p[3], a, b } });
      }
      const x = pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8]), Mav = x * M1 + (1 - x) * M2;
      if (Math.abs(R(Mav, 2) - Mav) > 1e-9) return kcHydrate();
      return Q({ stem: `${p[0]}と${p[2]}の混合気体の平均分子量は ${F(R(Mav, 2))} でした。この混合気体に含まれる${p[0]}は、物質量で何％ですか。${awNote([p[1], p[3]])}`, fields: [fld(x * 100, '％')],
        hint: `${p[0]}の割合を x とすると、${F(M1)}x ＋ ${F(M2)}(1 − x) ＝ ${F(R(Mav, 2))}`, idea: '平均分子量 ＝ 各成分の分子量 × mol の割合 の合計',
        steps: [`${F(M1)}x ＋ ${F(M2)}(1 − x) ＝ ${F(R(Mav, 2))}`, `x ＝ (${F(R(Mav, 2))} − ${F(M2)}) ÷ (${F(M1)} − ${F(M2)}) ＝ ${F(x)} → ${F(x * 100)} ％`], chk: { t: 'khyd', want: 'frac', f1: p[1], f2: p[3], Mav: R(Mav, 2) } });
    }
    const h = pick(HYD), Mh = molar(h[1]), Ma = molar(h[2]);
    if (v === 'make') {
      const c = pick([0.05, 0.1, 0.2]), V = pick([100, 200, 250, 500]);
      return QS({ stem: `${h[0]}（${fd(h[1])}）を使って、${sg(c, 2)} mol/L の${h[3]}水溶液を ${V} mL 作ります。${h[0]}は何 g 必要ですか。${awNote([h[1]])}`, fields: [sf(c * V / 1000 * Mh, 'g', 2)],
        hint: `水和物 1 mol から ${fd(h[2])} が 1 mol できる。水和物の式量は水和水も含める。`, idea: '水和物を溶かすと、水和水は溶媒（水）の一部になる。',
        steps: [`必要な ${fd(h[2])} ＝ ${F(c)} × ${F(V / 1000)} ＝ ${nm(c * V / 1000)} mol ＝ 水和物の物質量`, `${fd(h[1])} の式量 ＝ ${F(Mh)}`, `${nm(c * V / 1000)} × ${F(Mh)} ＝ ${ap(c * V / 1000 * Mh, 2, 'g')}`], chk: { t: 'khyd', want: 'make', f: h[1], c, V } }, 2);
    }
    const n = pick([0.02, 0.04, 0.05, 0.1, 0.2]), m = Number(sg(n * Mh, 3));
    if (v === 'anh') return QS({ stem: `${h[0]}（${fd(h[1])}）${sg(m, 3)} g を加熱して、水和水を全部取り除きました。残った${h[3]}（${fd(h[2])}）は何 g ですか。${awNote([h[1]])}`, fields: [sf(m * Ma / Mh, 'g', 2)],
      hint: '物質量は変わらない：水和物 1 mol → 無水物 1 mol', idea: '質量の比 ＝ 式量の比（' + F(Ma) + ' : ' + F(Mh) + '）',
      steps: [`n ＝ ${F(m)} ÷ ${F(Mh)} ＝ ${nm(m / Mh)} mol`, `${nm(m / Mh)} × ${F(Ma)} ＝ ${ap(m * Ma / Mh, 2, 'g')}`], chk: { t: 'khyd', want: 'anh', f: h[1], fa: h[2], m } }, 2);
    const w = pick([50, 75, 100, 150, 200]);
    const pct = m * Ma / Mh / (m + w) * 100;
    return QS({ stem: `${h[0]}（${fd(h[1])}）${sg(m, 3)} g を水 ${w} g に溶かしました。この水溶液の、${h[3]}（${fd(h[2])}）としての質量パーセント濃度は何％ですか。${awNote([h[1]])}`, fields: [sf(pct, '％', 2)],
      hint: '溶質は無水物の部分だけ。水和水は溶媒になる。溶液の質量は 水和物 ＋ 水。', idea: '水和物の中の無水物の質量 ＝ 水和物の質量 × 無水物の式量 ÷ 水和物の式量',
      steps: [`溶質 ＝ ${F(m)} × ${F(Ma)} ÷ ${F(Mh)} ＝ ${nm(m * Ma / Mh)} g`, `溶液 ＝ ${F(m)} ＋ ${w} ＝ ${F(R(m + w, 3))} g`, `${nm(m * Ma / Mh)} ÷ ${F(R(m + w, 3))} × 100 ＝ ${ap(pct, 2, '％')}`], chk: { t: 'khyd', want: 'pct', f: h[1], fa: h[2], m, w } }, 2);
  }

  // 有効数字の注意を文に足す（有効数字のない問題は、割り切れる位まで。4位までで割り切れないときは有効数字3桁にする）
  function fixHS(q) {
    if (!q || q.kind !== 'num') return q;
    if (!q.sig) {
      let bad = false;
      q.fields.forEach(f => { let ok = false; for (let d = 0; d <= 4; d++) if (Math.abs(R(f.exact, d) - f.exact) < 1e-9) { f.dp = d; f.exact = R(f.exact, d); ok = true; break; } if (!ok) bad = true; });
      if (!bad) return q;
      q.sig = 3; q.fields = q.fields.map(f => sf(f.exact, f.unit, 3, f.pre));
    }
    if (!/有効数字/.test(q.stem)) {
      const n = `（有効数字${q.sig}桁で答える${q.fields.some(f => f.e != null) ? '。「× 10ⁿ」の前の数を入れる' : ''}）`;
      const i = q.stem.search(/<table|<svg/); q.stem = i < 0 ? q.stem + n : q.stem.slice(0, i) + n + q.stem.slice(i);
    }
    return q;
  }
  const TH = (id, name, gen, note) => ({ id, name, gen: (c, a) => fixHS(gen(c, a)), note });
  const TPH = {
    'hp-uam': TH('hp-uam', '等加速度直線運動', hsUam, 'v＝v₀＋at・x＝v₀t＋½at²'), 'hp-rel': TH('hp-rel', '速度の合成・相対速度', hsRel, '川の流れ・相対速度'), 'hp-fall': TH('hp-fall', '落下運動', hsFall, '自由落下・投げ上げ'),
    'hp-force': TH('hp-force', '力のつり合い', hsForce, '重力・ばね・斜面・摩擦・浮力'), 'hp-eom': TH('hp-eom', '運動方程式', hsEom, 'ma＝F'),
    'hp-energy': TH('hp-energy', '仕事と力学的エネルギー', hsEnergy, '仕事・仕事率・エネルギー保存'), 'hp-heat': TH('hp-heat', '熱量と比熱', hsHeat, 'Q＝mcΔT・熱効率'),
    'hp-wave': TH('hp-wave', '波・弦・気柱', hsWave, 'v＝fλ・固有振動・うなり'), 'hp-elec': TH('hp-elec', '電流と電力', hsElec, '抵抗率・合成抵抗・電力量・変圧器'),
    'kp-slope': TH('kp-slope', '摩擦のある斜面', hkSlope, '斜面の運動方程式'), 'kp-pulley': TH('kp-pulley', '2物体の運動', hkPulley, '滑車でつながった物体'),
    'kp-energy': TH('kp-energy', '摩擦とエネルギー', hkEnergy, 'エネルギーの変化＝摩擦の仕事'), 'kp-heatmix': TH('kp-heatmix', '熱量の保存', hkHeatmix, '混ぜたあとの温度・比熱'),
    'hc-mol': TH('hc-mol', '物質量', hcMol, 'mol・質量・粒子数・気体の体積'), 'hc-conc': TH('hc-conc', 'モル濃度と換算', hcConc, 'mol/L・希釈・％との換算'),
    'hc-react': TH('hc-react', '化学反応式の量的関係', hcReact, '係数の比＝mol の比'), 'hc-neut': TH('hc-neut', '中和滴定', hcNeut, '価数×物質量'), 'hc-ph': TH('hc-ph', 'pH', hcPh, '[H⁺]＝1.0×10⁻ⁿ → pH＝n'),
    'hc-redox': TH('hc-redox', '酸化数と酸化還元滴定', hcRedox, '電子の物質量が等しい'),
    'kc-excess': TH('kc-excess', '過不足のある反応', kcExcess, '少ないほうを基準に'), 'kc-back': TH('kc-back', '逆滴定・混合酸', kcBack, '差から求める'),
    'kc-neutmix': TH('kc-neutmix', '中和後の pH', kcNeutmix, '余ったほうで決まる'), 'kc-hydrate': TH('kc-hydrate', '水和物・平均分子量', kcHydrate, '水和水は溶媒に')
  };

  // 答えの位を整える：割り切れる答え（小数第2位まで）はそのまま正確に。割り切れないときだけ「四捨五入して〜まで」を文に足す
  function fixDp(q) {
    if (!q || q.kind !== 'num' || /四捨五入/.test(q.stem)) return q;
    let need = -1;
    q.fields.forEach(f => {
      for (let d = f.dp || 0; d <= 2; d++) if (Math.abs(R(f.exact, d) - f.exact) < 1e-9) { f.dp = d; return; }
      need = Math.max(need, f.dp || 0);
    });
    if (need >= 0) { const i = q.stem.search(/<table|<svg/); const n = dpNote(need); q.stem = i < 0 ? q.stem + n : q.stem.slice(0, i) + n + q.stem.slice(i); }
    return q;
  }
  const T = (id, name, gen, note) => ({ id, name, gen: (c, a) => endStep(fixDp(gen(c, a))), note });
  // v1.1.0（2026-12-22）：中1・中2・中3 のタブを、大分類（物理・化学・生物・地学）ごとの「計算」に組みかえた。
  //   単元の id（density など）は前と同じなので、記録はそのまま。前の版のタブ（r1〜r3）を開いていた設定は、最初の大分類を開く。
  const CATS = [['物理', '🧲'], ['化学', '⚗️'], ['生物', '🌱'], ['地学', '🌏']];
  const CI = Object.fromEntries(CATS);
  const TP = {
    density: T('density', '密度', density, '質量 ÷ 体積'), conc: T('conc', '質量パーセント濃度', concentration, '溶質 ÷ 溶液 × 100'), sol: T('sol', '溶解度と再結晶', solubility, '冷やすと出てくる結晶'),
    sound: T('sound', '音の速さ', sound, '雷・こだま'), hooke: T('hooke', 'ばねの伸び', hooke, 'フックの法則'), press: T('press', '圧力', pressure, 'N ÷ m²'), quake: T('quake', '地震の計算', quake, 'P波・S波・初期微動継続時間'),
    oxide: T('oxide', '酸化と質量の比', oxide, '銅 4：1、マグネシウム 3：2'), masslaw: T('masslaw', '質量保存・結びつく比', massLaw, '出ていった気体・鉄と硫黄'),
    ohm: T('ohm', 'オームの法則', ohm, 'V ＝ R × I'), series: T('series', '直列回路', series, '電流はどこも同じ'), parallel: T('parallel', '並列回路', parallel, '電圧はどこも同じ'), power: T('power', '電力・電力量・熱量', power, 'W ＝ V × A'), heat: T('heat', '水の温度上昇', heat, '4.2 J で 1g を 1℃'),
    humid: T('humid', '湿度・露点', humidity, '飽和水蒸気量の表'),
    speed: T('speed', '速さ・記録タイマー', speed, '距離 ÷ 時間'), work: T('work', '仕事・仕事率・滑車・斜面', work, '仕事の原理'),
    neutral: T('neutral', '中和の量', neutral, '比例で考える'), genetics: T('genetics', '遺伝の比', genetics, '3：1・1：1'), stars: T('stars', '星の動き', stars, '1時間で15°・1か月で30°')
  };
  const G = (id, cat, note, sections) => ({ id, name: '計算', icon: '🧮', cat, catIcon: CI[cat], ord: 1, feature: 'rika', note, sections,
    topics: sections.flatMap(x => x.topics).map(k => TP[k]) });
  const groups = [
    G('rk-phys', '物理', '光・音・力、電流、運動とエネルギーの計算', [
      { name: '中1 光・音・力', topics: ['sound', 'hooke', 'press'] }, { name: '中2 電流', topics: ['ohm', 'series', 'parallel', 'power', 'heat'] }, { name: '中3 運動とエネルギー', topics: ['speed', 'work'] }]),
    G('rk-chem', '化学', '身の回りの物質、化学変化、中和の計算', [
      { name: '中1 身の回りの物質', topics: ['density', 'conc', 'sol'] }, { name: '中2 化学変化と原子・分子', topics: ['oxide', 'masslaw'] }, { name: '中3 化学変化とイオン', topics: ['neutral'] }]),
    G('rk-bio', '生物', '遺伝の比の計算', [
      { name: '中3 生命の連続性', topics: ['genetics'] }]),
    G('rk-geo', '地学', '地震、天気、星の動きの計算', [
      { name: '中1 大地の変化', topics: ['quake'] }, { name: '中2 天気', topics: ['humid'] }, { name: '中3 地球と宇宙', topics: ['stars'] }])
  ];
  // v1.2.0：高校（物理基礎・化学基礎）の計算を、物理・化学の大分類に「計算（高校）」のタブとして足した。中学の「計算」の記録・設定はそのまま。
  const GH = (id, cat, note, sections) => ({ id, name: '計算（高校）', icon: '🧮', cat, catIcon: CI[cat], ord: 2, feature: 'rika', note, sections,
    topics: sections.flatMap(x => x.topics).map(k => TPH[k]) });
  groups.push(
    GH('rk-phys-hs', '物理', '物理基礎の計算。数は毎回変わります。有効数字の指示がある問題は、その桁に丸めて答えます（詳しい数を入れても○）', [
      { name: '物理基礎 運動の表し方', topics: ['hp-uam', 'hp-rel', 'hp-fall'] }, { name: '物理基礎 力と運動', topics: ['hp-force', 'hp-eom'] },
      { name: '物理基礎 エネルギーと熱', topics: ['hp-energy', 'hp-heat'] }, { name: '物理基礎 波', topics: ['hp-wave'] }, { name: '物理基礎 電気', topics: ['hp-elec'] },
      { name: '難関 組み合わせ', topics: ['kp-slope', 'kp-pulley', 'kp-energy', 'kp-heatmix'] }]),
    GH('rk-chem-hs', '化学', '化学基礎の計算。数は毎回変わります。有効数字の指示がある問題は、その桁に丸めて答えます（詳しい数を入れても○）', [
      { name: '化学基礎 物質量と濃度', topics: ['hc-mol', 'hc-conc'] }, { name: '化学基礎 化学反応式の量的関係', topics: ['hc-react'] },
      { name: '化学基礎 酸と塩基', topics: ['hc-neut', 'hc-ph'] }, { name: '化学基礎 酸化還元', topics: ['hc-redox'] },
      { name: '難関 組み合わせ', topics: ['kc-excess', 'kc-back', 'kc-neutmix', 'kc-hydrate'] }]));
  window.RIKA_PACK = { version: '1.3.0', groups, CATS, SAT, SOL, OX, AW, molar, atoms, sf, expOf };
})();
