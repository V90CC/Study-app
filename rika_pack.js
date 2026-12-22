// =========================================================================
// rika_pack.js v1.1.0（2026-12-22 物理・化学・生物・地学の大分類に組みかえ）／v1.0.0（2026-12-15）— 理科トレーナーの教材パック（計算問題。数は毎回コードで作る）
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
  const Q = (o) => Object.assign({ kind: 'num' }, o);
  const fld = (exact, unit, dp, pre) => ({ exact, unit, dp: dp || 0, pre });
  const tbl = (head, rows) => `<table class="htable"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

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
    return { kind: 'choice', stem: `ある金属のかたまりは、体積 ${V} cm³、質量 ${F(m)} g でした。下の表から、この物質はどれと考えられますか。${tbl(['物質', '密度（g/cm³）'], cand.map(c => [c[0], c[1].toFixed(2)]))}`,
      choices: cand.map(c => c[0]), ans, hint: 'まず密度（質量 ÷ 体積）を計算して、表とくらべる。', steps: [`密度 ＝ ${F(m)} ÷ ${V} ＝ ${F(R(m / V, 2))} g/cm³`, `表で近いのは ${cand[ans][0]}（${cand[ans][1].toFixed(2)}）`], chk: { t: 'which', m, V, list: cand.map(c => c[1]) } };
  }
  function concentration() {
    const v = pick(['pct', 'solute', 'water', 'dilute']);
    if (v === 'pct') {
      const s = int(1, 12) * 5, w = int(4, 30) * 5;
      return Q({ stem: `水 ${w} g に食塩 ${s} g をとかしました。この食塩水の質量パーセント濃度は何％ですか。${dpNote(1)}`, fields: [fld(s / (s + w) * 100, '％', 1)],
        hint: '濃度 ＝ 溶質 ÷（溶質 ＋ 溶媒）× 100。分母は「溶液全体」。', idea: '水だけで割らないのがポイント。', steps: [`溶液の質量 ＝ ${s} ＋ ${w} ＝ ${s + w} g`, `濃度 ＝ ${s} ÷ ${s + w} × 100 ＝ ${F(R(s / (s + w) * 100, 2))} → ${F(R(s / (s + w) * 100, 1))} ％`], chk: { t: 'conc', want: 'pct', s, w } });
    }
    if (v === 'solute') {
      const tot = int(2, 20) * 20, p = pick([2, 4, 5, 8, 10, 12, 15, 20, 25]);
      return Q({ stem: `${p}％の砂糖水 ${tot} g には、砂糖が何 g とけていますか。`, fields: [fld(tot * p / 100, 'g', 1)],
        hint: '溶質 ＝ 溶液 × 濃度 ÷ 100', steps: [`${tot} × ${p} ÷ 100 ＝ ${F(tot * p / 100)} g`], chk: { t: 'conc', want: 'solute', tot, p } });
    }
    if (v === 'water') {
      const p = pick([5, 10, 20, 25]), s = int(1, 10) * p / 5 * 1;
      const tot = s * 100 / p;
      return Q({ stem: `食塩 ${F(s)} g を使って ${p}％の食塩水をつくります。水は何 g 必要ですか。`, fields: [fld(tot - s, 'g', 1)],
        hint: 'まず「食塩水全体」が何 g になるかを求める（食塩 ÷ 濃度 × 100）。', steps: [`食塩水全体 ＝ ${F(s)} ÷ ${p} × 100 ＝ ${F(tot)} g`, `水 ＝ ${F(tot)} − ${F(s)} ＝ ${F(tot - s)} g`], chk: { t: 'conc', want: 'water', s, p } });
    }
    const p1 = pick([10, 12, 15, 20]), tot = int(2, 10) * 50, add = int(1, 8) * 50;
    return Q({ stem: `${p1}％の食塩水 ${tot} g に水 ${add} g を加えると、濃度は何％になりますか。${dpNote(1)}`, fields: [fld(tot * p1 / 100 / (tot + add) * 100, '％', 1)],
      hint: '水を加えても、とけている食塩の量は変わらない。', steps: [`食塩 ＝ ${tot} × ${p1} ÷ 100 ＝ ${F(tot * p1 / 100)} g`, `全体 ＝ ${tot} ＋ ${add} ＝ ${tot + add} g`, `${F(tot * p1 / 100)} ÷ ${tot + add} × 100 ＝ ${F(R(tot * p1 / (tot + add), 2))} → ${F(R(tot * p1 / (tot + add), 1))} ％`], chk: { t: 'conc', want: 'dilute', p1, tot, add } });
  }
  const SOL = { '硝酸カリウム': { 20: 31.6, 40: 63.9, 60: 109.2 }, 'ミョウバン': { 20: 11.4, 40: 23.8, 60: 57.4 }, '塩化ナトリウム': { 20: 35.8, 40: 36.3, 60: 37.1 } };
  function solubility() {
    const name = pick(['硝酸カリウム', '硝酸カリウム', 'ミョウバン', '塩化ナトリウム']), s = SOL[name];
    const [hi, lo] = pick([[60, 20], [60, 40], [40, 20]]);
    const w = pick([50, 100, 100, 200]);
    const v = pick(['cool', 'max']);
    const table = tbl(['水の温度', '20℃', '40℃', '60℃'], [['100g の水にとける量（g）', s[20], s[40], s[60]]]);
    if (v === 'max') {
      return Q({ stem: `${hi}℃の水 ${w} g に、${name}は最大で何 g とけますか。${Math.abs(R(s[hi] * w / 100, 1) - s[hi] * w / 100) > 1e-9 ? dpNote(1) : ''}${table}`, fields: [fld(s[hi] * w / 100, 'g', 1)],
        hint: '表は「水100g」のときの量。水の量に合わせて比で考える。', steps: [`${s[hi]} × ${w} ÷ 100 ＝ ${F(R(s[hi] * w / 100, 2))} g`], chk: { t: 'sol', want: 'max', S1: s[hi], w } });
    }
    const out = (s[hi] - s[lo]) * w / 100;
    return Q({ stem: `${hi}℃の水 ${w} g に${name}をとけるだけとかし、${lo}℃まで冷やしました。出てくる結晶は何 g ですか。${dpNote(1)}${table}`, fields: [fld(out, 'g', 1)],
      hint: `とけていた量（${hi}℃）− とけていられる量（${lo}℃）。水が ${w} g なら表の ${w / 100} 倍。`, idea: '冷やすと、とけきれなくなった分が結晶になる（再結晶）。',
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
    return Q({ stem: `${d} m はなれた場所で鳴らした音が、${t} 秒後に聞こえました。音の速さは何 m/s ですか。`, fields: [fld(d / t, 'm/s')],
      hint: '速さ ＝ 距離 ÷ 時間', steps: [`${d} ÷ ${t} ＝ ${F(d / t)} m/s`], chk: { t: 'sound', want: 'speed', d, tt: t } });
  }
  function hooke() {
    const k = pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]);   // 1N で何 cm のびるか
    const v = pick(['len', 'force', 'total']);
    const f1 = pick([0.2, 0.4, 0.5, 1, 2]), x1 = R(k * f1, 2);
    if (v === 'len') {
      const f2 = pick([0.3, 0.6, 0.8, 1.2, 1.5, 2.5, 3]);
      return Q({ stem: `ばねに ${F(f1)} N の力を加えると ${F(x1)} cm のびました。${F(f2)} N の力を加えると何 cm のびますか。`, fields: [fld(k * f2, 'cm', 1)],
        hint: 'ばねののびは、加えた力に比例する（フックの法則）。', steps: [`1N あたり ${F(x1)} ÷ ${F(f1)} ＝ ${F(k)} cm`, `${F(k)} × ${F(f2)} ＝ ${F(R(k * f2, 2))} cm`], chk: { t: 'hooke', want: 'len', f1, x1, f2 } });
    }
    if (v === 'force') {
      const x2 = R(k * pick([0.3, 0.6, 1.2, 1.5, 2.5, 3]), 2);
      return Q({ stem: `ばねに ${F(f1)} N の力を加えると ${F(x1)} cm のびました。このばねを ${F(x2)} cm のばすには、何 N の力が必要ですか。`, fields: [fld(x2 / k, 'N', 1)],
        hint: 'のびと力は比例。1N で何 cm のびるかを先に。', steps: [`1N あたり ${F(k)} cm`, `${F(x2)} ÷ ${F(k)} ＝ ${F(R(x2 / k, 2))} N`], chk: { t: 'hooke', want: 'force', f1, x1, x2 } });
    }
    const L0 = int(6, 20), g = pick([50, 100, 150, 200, 300]);   // おもり g（100g = 1N）
    return Q({ stem: `自然の長さが ${L0} cm のばねに、100 g のおもりをつるすと ${F(k)} cm のびます。${g} g のおもりをつるすと、ばね全体の長さは何 cm になりますか。`, fields: [fld(L0 + k * g / 100, 'cm', 1)],
      hint: 'まず「のび」を求めて、自然の長さに足す。', steps: [`のび ＝ ${F(k)} × ${g / 100} ＝ ${F(R(k * g / 100, 2))} cm`, `長さ ＝ ${L0} ＋ ${F(R(k * g / 100, 2))} ＝ ${F(R(L0 + k * g / 100, 2))} cm`], chk: { t: 'hooke', want: 'total', L0, k, g } });
  }
  function pressure() {
    const v = pick(['block', 'block', 'find']);
    const a = int(2, 10) * 2, b = int(2, 10) * 2, c = int(2, 10) * 2;
    const massG = pick([400, 600, 800, 1000, 1200, 1600, 2000, 2400, 3000]);
    if (v === 'block') {
      const [p, q] = pick([[a, b], [b, c], [a, c]]);
      const area = p * q / 10000, N = massG / 100;
      return Q({ stem: `質量 ${massG} g の直方体（${a} cm × ${b} cm × ${c} cm）を、${p} cm × ${q} cm の面を下にして置きました。床が受ける圧力は何 Pa ですか。100 g の物体にはたらく重力を 1 N とします。${dpNote(0)}`, fields: [fld(N / area, 'Pa', 0)],
        hint: '圧力（Pa）＝ 力（N）÷ 面積（m²）。cm² は 10000 で割ると m²。', idea: '単位を N と m² にそろえるのが大事。',
        steps: [`力 ＝ ${massG} ÷ 100 ＝ ${F(N)} N`, `面積 ＝ ${p} × ${q} ＝ ${p * q} cm² ＝ ${F(area)} m²`, `圧力 ＝ ${F(N)} ÷ ${F(area)} ＝ ${F(R(N / area, 2))} → ${F(R(N / area, 0))} Pa`], chk: { t: 'press', want: 'p', massG, p, q } });
    }
    const area = pick([0.01, 0.02, 0.04, 0.05, 0.1, 0.2]), P = pick([500, 1000, 1500, 2000, 2500, 3000]);
    return Q({ stem: `${F(area)} m² の面に ${P} Pa の圧力がかかっています。面をおす力は何 N ですか。`, fields: [fld(P * area, 'N', 1)],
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
    if (v === 'metal') return Q({ stem: `${X.ox}を ${F(oxm)} g つくるには、${X.name}が何 g 必要ですか。（${ratio}）`, fields: [fld(metal, 'g', 2)],
      hint: `${X.name}：${X.ox} ＝ ${X.m}：${X.m + X.o}`, steps: [`${F(oxm)} × ${X.m} ÷ ${X.m + X.o} ＝ ${F(metal)} g`], chk: { t: 'ox', want: 'metal', k, oxm } });
    // 一部だけ反応
    const total = R(metal + X.m * pick([0.1, 0.2, 0.3, 0.4]), 2);
    const after = R(total + oxy, 2);
    return Q({ stem: `${X.name}の粉末 ${F(total)} g を加熱したところ、質量が ${F(after)} g になりました。まだ酸素と結びついていない${X.name}は何 g ですか。（${ratio}）`, fields: [fld(total - metal, 'g', 2)],
      hint: 'ふえた質量 ＝ 結びついた酸素。そこから反応した金属を求める。', idea: '反応しなかった分 ＝ はじめの金属 − 反応した金属',
      steps: [`結びついた酸素 ＝ ${F(after)} − ${F(total)} ＝ ${F(oxy)} g`, `反応した${X.name} ＝ ${F(oxy)} × ${X.m} ÷ ${X.o} ＝ ${F(metal)} g`, `残り ＝ ${F(total)} − ${F(metal)} ＝ ${F(R(total - metal, 2))} g`], chk: { t: 'ox', want: 'left', k, total, after } });
  }
  function massLaw() {
    const v = pick(['co2', 'fes']);
    if (v === 'co2') {
      const before = R(int(600, 1200) / 10, 1), gas = R(int(3, 30) / 10 * pick([1, 0.5]) + 0.2, 1);
      return Q({ stem: `炭酸水素ナトリウムとうすい塩酸を、ふたをしない容器で反応させました。反応前の全体の質量は ${F(before)} g、反応後は ${F(R(before - gas, 1))} g でした。発生して空気中に出ていった二酸化炭素は何 g ですか。`, fields: [fld(gas, 'g', 1)],
        hint: '質量保存の法則：へった分 ＝ 出ていった気体', steps: [`${F(before)} − ${F(R(before - gas, 1))} ＝ ${F(gas)} g`], chk: { t: 'mass', want: 'co2', before, after: R(before - gas, 1) } });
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
    if (v === 'dT') { const P = pick([2, 3, 4, 5, 6, 8, 10, 12]), sec = pick([210, 300, 420, 600, 840]), JJ = P * sec; return Q({ stem: `${P} W の電熱線で水 ${g} g を ${sec} 秒あたためました。水の温度は何℃上がりますか。発生した熱はすべて水をあたためるのに使われ、水 1 g を 1℃上げるのに 4.2 J 必要とします。${dpNote(1)}`, fields: [fld(JJ / (4.2 * g), '℃', 1)], hint: 'まず熱量（J ＝ W × 秒）、それを「4.2 × 水の g」で割る。', steps: [`熱量 ＝ ${P} × ${sec} ＝ ${JJ} J`, `上がる温度 ＝ ${JJ} ÷ （4.2 × ${g}）＝ ${F(R(JJ / (4.2 * g), 2))} ℃`], chk: { t: 'heat', want: 'dT', P, sec, g } }); }
    if (v === 'J') return Q({ stem: `水 ${g} g の温度を ${dT}℃上げるのに必要な熱量は何 J ですか。水 1 g を 1℃上げるのに 4.2 J 必要とします。`, fields: [fld(J, 'J', 1)], hint: '熱量 ＝ 4.2 × 水の g × 上がった温度', steps: [`4.2 × ${g} × ${dT} ＝ ${F(R(J, 2))} J`], chk: { t: 'heat', want: 'J', g, dT } });
    const sec = pick([210, 300, 420, 600, 840]);
    return Q({ stem: `ある電熱線で水 ${g} g を ${sec} 秒あたためると、温度が ${dT}℃上がりました。電熱線の電力は何 W ですか。熱はすべて水に使われ、水 1 g を 1℃上げるのに 4.2 J とします。${dpNote(1)}`, fields: [fld(J / sec, 'W', 1)], hint: '水がもらった熱量（J）÷ 時間（秒）＝ 電力（W）', steps: [`熱量 ＝ 4.2 × ${g} × ${dT} ＝ ${F(R(J, 2))} J`, `${F(R(J, 2))} ÷ ${sec} ＝ ${F(R(J / sec, 3))} W`], chk: { t: 'heat', want: 'W', g, dT, sec } });
  }

  // ---------------------------------------------------------------- 中2 天気
  const SAT = { 0: 4.8, 5: 6.8, 10: 9.4, 15: 12.8, 20: 17.3, 25: 23.1, 30: 30.4 };
  const satTable = () => tbl(['気温（℃）', ...Object.keys(SAT)], [['飽和水蒸気量（g/m³）', ...Object.values(SAT)]]);
  function humidity() {
    const temps = Object.keys(SAT).map(Number);
    const v = pick(['hum', 'vap', 'dew', 'drop']);
    if (v === 'hum') { const T = pick(temps.slice(2)), lo = pick(temps.filter(x => x < T)); const vap = SAT[lo]; return Q({ stem: `気温 ${T}℃ の空気 1 m³ に、水蒸気が ${vap} g ふくまれています。湿度は何％ですか。${dpNote(0)}${satTable()}`, fields: [fld(vap / SAT[T] * 100, '％', 0)], hint: '湿度 ＝ ふくまれる水蒸気量 ÷ その気温の飽和水蒸気量 × 100', steps: [`${vap} ÷ ${SAT[T]} × 100 ＝ ${F(R(vap / SAT[T] * 100, 2))} → ${F(R(vap / SAT[T] * 100, 0))} ％`], chk: { t: 'hum', want: 'hum', T, vap } }); }
    if (v === 'vap') { const T = pick(temps.slice(1)), h = pick([40, 50, 60, 70, 80]); return Q({ stem: `気温 ${T}℃、湿度 ${h}％ の空気 1 m³ には、何 g の水蒸気がふくまれていますか。${dpNote(1)}${satTable()}`, fields: [fld(SAT[T] * h / 100, 'g', 1)], hint: '水蒸気量 ＝ 飽和水蒸気量 × 湿度 ÷ 100', steps: [`${SAT[T]} × ${h} ÷ 100 ＝ ${F(R(SAT[T] * h / 100, 2))} g`], chk: { t: 'hum', want: 'vap', T, h } }); }
    if (v === 'dew') { const T = pick(temps.slice(2)), lo = pick(temps.filter(x => x < T)); return { kind: 'choice', stem: `気温 ${T}℃ の空気 1 m³ に ${SAT[lo]} g の水蒸気がふくまれています。この空気の露点は何℃ですか。${satTable()}`, choices: temps.filter(x => x <= T).map(x => x + '℃'), ans: temps.filter(x => x <= T).indexOf(lo), hint: '露点：ふくまれる水蒸気量が「ちょうど飽和水蒸気量」になる温度。表で同じ数をさがす。', steps: [`${SAT[lo]} g/m³ が飽和水蒸気量になるのは ${lo}℃`], chk: { t: 'hum', want: 'dew', vap: SAT[lo] } }; }
    const T = pick(temps.slice(3)), lo = pick(temps.filter(x => x < T - 5)), vapT = pick(temps.filter(x => x > lo && x <= T)), V = pick([1, 2, 5, 10, 50, 100]);
    return Q({ stem: `気温 ${T}℃、1 m³ あたり ${SAT[vapT]} g の水蒸気をふくむ空気 ${V} m³ を ${lo}℃ まで冷やしました。水滴になって出てくる水は何 g ですか。${dpNote(1)}${satTable()}`, fields: [fld((SAT[vapT] - SAT[lo]) * V, 'g', 1)], hint: '1 m³ あたり「ふくまれる量 − 冷やした温度の飽和水蒸気量」が水滴になる。', steps: [`1 m³ あたり ${SAT[vapT]} − ${SAT[lo]} ＝ ${F(R(SAT[vapT] - SAT[lo], 1))} g`, `${V} m³ で ${F(R((SAT[vapT] - SAT[lo]) * V, 2))} g`], chk: { t: 'hum', want: 'drop', vap: SAT[vapT], lo, V } });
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
    if (v === 'W') return Q({ stem: `${g} g の物体を、ゆっくり ${F(h)} m 真上に持ち上げました。手がした仕事は何 J ですか。100 g の物体にはたらく重力を 1 N とします。`, fields: [fld(N * h, 'J', 1)], hint: '仕事（J）＝ 力（N）× 力の向きに動いた距離（m）', steps: [`力 ＝ ${F(N)} N`, `${F(N)} × ${F(h)} ＝ ${F(R(N * h, 2))} J`], chk: { t: 'work', want: 'W', g, h } });
    if (v === 'P') { const t = pick([2, 4, 5, 10, 20]); return Q({ stem: `${g} g の物体を ${F(h)} m 持ち上げるのに ${t} 秒かかりました。仕事率は何 W ですか。${dpNote(1)}`, fields: [fld(N * h / t, 'W', 1)], hint: '仕事率（W）＝ 仕事（J）÷ 時間（秒）', steps: [`仕事 ＝ ${F(N)} × ${F(h)} ＝ ${F(R(N * h, 2))} J`, `${F(R(N * h, 2))} ÷ ${t} ＝ ${F(R(N * h / t, 3))} W`], chk: { t: 'work', want: 'P', g, h, tt: t } }); }
    if (v === 'pulley') return Q({ stem: `動滑車を1つ使って、${g} g の物体を ${F(h)} m 持ち上げます。ひもを引く力は何 N で、ひもを何 m 引けばよいですか。滑車とひもの重さ・まさつは考えません。`, fields: [fld(N / 2, 'N', 1, '力'), fld(h * 2, 'm', 1, '引く長さ')], hint: '動滑車：力は半分、引く長さは2倍（仕事の大きさは同じ）。', steps: [`力 ＝ ${F(N)} ÷ 2 ＝ ${F(N / 2)} N`, `引く長さ ＝ ${F(h)} × 2 ＝ ${F(h * 2)} m`], chk: { t: 'work', want: 'pulley', g, h } });
    const L = h * pick([2, 2.5, 3, 4, 5]);
    return Q({ stem: `高さ ${F(h)} m、長さ ${F(L)} m のなめらかな斜面を使って、${g} g の物体をゆっくり引き上げます。斜面にそって引く力は何 N ですか。まさつは考えません。${dpNote(1)}`, fields: [fld(N * h / L, 'N', 1)], hint: '仕事の原理：真上に持ち上げる仕事 ＝ 斜面で引く仕事', steps: [`真上の仕事 ＝ ${F(N)} × ${F(h)} ＝ ${F(R(N * h, 2))} J`, `力 ＝ ${F(R(N * h, 2))} ÷ ${F(L)} ＝ ${F(R(N * h / L, 3))} N`], chk: { t: 'work', want: 'slope', g, h, L } });
  }

  // ---------------------------------------------------------------- 中3 化学・生命
  function neutral() {
    const a = pick([5, 10, 10, 15, 20]), b = pick([4, 6, 8, 10, 12, 15, 20, 25]);
    const v = pick(['need', 'scale']);
    if (v === 'need') { const a2 = pick([10, 15, 20, 25, 30, 40, 50]); return Q({ stem: `うすい塩酸 ${a} cm³ を中性にするのに、水酸化ナトリウム水溶液が ${b} cm³ 必要でした。同じ塩酸 ${a2} cm³ を中性にするには、同じ水酸化ナトリウム水溶液が何 cm³ 必要ですか。${dpNote(1)}`, fields: [fld(b * a2 / a, 'cm³', 1)], hint: '必要な量は、塩酸の量に比例する。', steps: [`${b} × ${a2} ÷ ${a} ＝ ${F(R(b * a2 / a, 2))} cm³`], chk: { t: 'neu', want: 'need', a, b, a2 } }); }
    const k = pick([2, 3]);
    return Q({ stem: `うすい塩酸 ${a} cm³ と水酸化ナトリウム水溶液 ${b} cm³ でちょうど中性になります。塩酸の濃さを ${k} 倍にしたものを ${a} cm³ 用意しました。中性にするのに同じ水酸化ナトリウム水溶液は何 cm³ 必要ですか。`, fields: [fld(b * k, 'cm³', 1)], hint: '塩酸が濃い ＝ 水素イオンが多い → 必要な水酸化ナトリウムも同じ倍率。', steps: [`${b} × ${k} ＝ ${b * k} cm³`], chk: { t: 'neu', want: 'scale', b, k } });
  }
  function genetics() {
    const v = pick(['f2', 'f2n', 'test']);
    const traits = pick([['丸い種子', 'しわのある種子', 'A', 'a'], ['黄色の子葉', '緑色の子葉', 'B', 'b'], ['背が高い', '背が低い', 'T', 't']]);
    const [dom, rec, D, d] = traits;
    if (v === 'f2') return { kind: 'choice', stem: `${dom}（${D}${D}）と${rec}（${d}${d}）をかけ合わせて子（${D}${d}）をつくり、その子どうしをかけ合わせて孫をつくりました。孫の「${dom}：${rec}」の数の比はどれに近くなりますか。`, choices: ['3：1', '1：1', '1：3', '2：1'], ans: 0, hint: `${D}${d} × ${D}${d} → ${D}${D}：${D}${d}：${d}${d} ＝ 1：2：1`, steps: [`${D}${D}：${D}${d}：${d}${d} ＝ 1：2：1`, `${D} があれば${dom}なので、${dom}：${rec} ＝ (1＋2)：1 ＝ 3：1`], chk: { t: 'gen', want: 'f2' } };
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
        hint: '1か月後の同じ時刻なら西へ 30°。時刻が1時間早いと、そこから東へ 15° もどる。', steps: [`${m} か月後の午後${t0 - 12}時なら 30 × ${m} ＝ ${30 * m}° 西`, `${d} 時間早いので 15 × ${d} ＝ ${15 * d}° もどる`, `${30 * m} − ${15 * d} ＝ ${30 * m - 15 * d}°`], chk: { t: 'star', want: 'combo', m, d } });
    }
    if (v === 'hour') { const h = pick([1, 2, 3, 4, 5, 6, 7, 8]); return Q({ stem: `北の空の星は、北極星を中心に反時計回りに動いて見えます。${h} 時間で何度動きますか。`, fields: [fld(15 * h, '度')], hint: '1日（24時間）で 360°。1時間では 360 ÷ 24 ＝ 15°。', steps: [`15 × ${h} ＝ ${15 * h} 度`], chk: { t: 'star', want: 'hour', h } }); }
    if (v === 'month') { const m = pick([1, 2, 3, 4, 6]); return Q({ stem: `同じ時刻に見える星の位置は、${m} か月後には何度動いていますか（年周運動）。`, fields: [fld(30 * m, '度')], hint: '1年（12か月）で 360°。1か月で 30°。', steps: [`30 × ${m} ＝ ${30 * m} 度`], chk: { t: 'star', want: 'month', m } }); }
    const m = pick([1, 2]), t0 = pick([21, 22, 23, 24]), ans = t0 - 2 * m;
    const say = t => t === 24 ? '午前0時' : `午後${t - 12}時`;
    return Q({ stem: `ある星が、${say(t0)}に真南に見えました。${m} か月後、この星が真南に見えるのは何時ですか（24時間制で答える。午後8時なら 20）。`, fields: [fld(ans, '時')], hint: '1か月で、同じ時刻に西へ 30° 進む ＝ 2時間早く同じ位置に来る。', steps: [`1か月で 2 時間早くなる`, `${t0} − 2 × ${m} ＝ ${ans} 時（${say(ans)}）`], chk: { t: 'star', want: 'both', m, t0 } });
  }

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
  const T = (id, name, gen, note) => ({ id, name, gen: (c, a) => fixDp(gen(c, a)), note });
  // v1.1.0（2026-12-22）：中1・中2・中3 のタブを、大分類（物理・化学・生物・地学）ごとの「計算」に組みかえた。
  //   単元の id（density など）は前と同じなので、記録はそのまま。前の版のタブ（r1〜r3）を開いていた設定は、最初の大分類を開く。
  const CATS = [['物理', '🧲'], ['化学', '⚗️'], ['生物', '🌱'], ['地学', '🌏']];
  const CI = Object.fromEntries(CATS);
  const TP = {
    density: T('density', '密度', density, '質量 ÷ 体積'), conc: T('conc', '質量パーセント濃度', concentration, '溶質 ÷ 溶液 × 100'), sol: T('sol', '溶解度と再結晶', solubility, '冷やすと出てくる結晶'),
    sound: T('sound', '音の速さ', sound, '雷・こだま'), hooke: T('hooke', 'ばねののび', hooke, 'フックの法則'), press: T('press', '圧力', pressure, 'N ÷ m²'), quake: T('quake', '地震の計算', quake, 'P波・S波・初期微動継続時間'),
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
    G('rk-chem', '化学', '身のまわりの物質、化学変化、中和の計算', [
      { name: '中1 身のまわりの物質', topics: ['density', 'conc', 'sol'] }, { name: '中2 化学変化と原子・分子', topics: ['oxide', 'masslaw'] }, { name: '中3 化学変化とイオン', topics: ['neutral'] }]),
    G('rk-bio', '生物', '遺伝の比の計算', [
      { name: '中3 生命の連続性', topics: ['genetics'] }]),
    G('rk-geo', '地学', '地震、天気、星の動きの計算', [
      { name: '中1 大地の変化', topics: ['quake'] }, { name: '中2 天気', topics: ['humid'] }, { name: '中3 地球と宇宙', topics: ['stars'] }])
  ];
  window.RIKA_PACK = { version: '1.1.0', groups, CATS, SAT, SOL, OX };
})();
