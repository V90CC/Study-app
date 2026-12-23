/* math_engine.js  v2.5.0  (2026-12-23)
 * Study Hub 数学：問題をつくる部分（画面には関係しない）。
 * もとは体系数学1第1章の試作の中に入っていた「core.js」です。Study Hub 共通の core.js と
 * 名前がぶつかるため、このファイル名に変え、中身を MathEngine の中に閉じこめました
 * （共通の core.js の関数と名前がぶつからない）。
 * ・第1章（正の数と負の数）の生成器は v1 のまま。
 * ・v2.0 で、1・2巻の各節の「確認テスト」用の生成器を追加。問題はすべて自作で、数はランダム。
 * ・答えは検算テスト（test_math.js）で、作り方と別の方法で確かめています。
 * ・v2.1 で、問題の数から作る図（fig）・ヒント（hint：線分図・面積図・表）・解説（explain：考え方 idea と途中式 steps）を追加。
 *   図の長さ・角・比・面積は test/figcheck.js が図の座標から測り直して、問題の数と合っているか確かめています。
 * ・v2.1.1：図の文字（A・5 cm・x など）を、ほかの文字・点と重ならない場所に置き、はみ出すときは枠を広げる。
 *   相似な2つの三角形は、描く大きさの比を 2.5 倍までにした（そのときは「大きさの比は図と同じではありません」と書く）。
 * ・v2.1.2：面積比・体積比の問題文（比が大きいほうを「小さいほう」と書いていた）を直し、相似な2つの図形・立体の図をつけた。
 *   合同条件・相似条件・直角三角形の合同条件・多面体の数・2つの円の位置関係・三角形の外心・内心・重心・垂心（ヒント）にも図をつけた。
 * ・v2.1.3：長さの文字は、その辺の中点から図形の外側に置き、ほかの辺のほうが近くなる所には置かない。角の文字も、その角の内側で
 *   ほかの角の印より近い所に置く（test/figcheck.js が全部確かめる）。紛らわしい図になったときは数を変えて作り直す。
 * ・v2.2：体系数学3巻（67節）の生成器を追加（元ファイルは math/src3/）。
 * ・v2.3：体系数学4巻（47節）の生成器を追加（元ファイルは math/src4/）。ベクトルの矢印の図（F.vec）、グラフの面積図、正規分布表。
 * ・v2.4：体系数学5巻（61節）の生成器を追加（元ファイルは math/src5/）。座標軸つきの図（axesFig：2次曲線・複素数平面など）。
 * ・v2.5：本物のブラウザで全部の節を開いて確かめた直し。式の書き方（1x・+ −3・半角の -）を最後にそろえる（tidyAll）、常用漢字（src5/kanji.js）、半円のグラフ、線分図の字の重なり。
 */
(function (root) {
'use strict';
// ===== 体系数学 基本クエスト：問題生成の中核（分数・式・生成器）=====
// このブロックは画面に依存しません（検算テストからも読み込みます）。

function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }

class Fr {
  constructor(n, d = 1) {
    if (d === 0) throw new Error("zero denominator");
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d) || 1;
    this.n = n / g; this.d = d / g;
  }
  add(o) { return new Fr(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Fr(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Fr(this.n * o.n, this.d * o.d); }
  div(o) { if (o.n === 0) throw new Error("div0"); return new Fr(this.n * o.d, this.d * o.n); }
  pow(k) { let r = new Fr(1); for (let i = 0; i < k; i++) r = r.mul(this); return r; }
  neg() { return new Fr(-this.n, this.d); }
  abs() { return new Fr(Math.abs(this.n), this.d); }
  eq(o) { return this.n === o.n && this.d === o.d; }
  cmp(o) { const x = this.n * o.d - o.n * this.d; return x < 0 ? -1 : x > 0 ? 1 : 0; }
  isInt() { return this.d === 1; }
  isNeg() { return this.n < 0; }
  toNumber() { return this.n / this.d; }
}

// ---- 乱数ヘルパー ----
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const sgn = () => (Math.random() < 0.5 ? -1 : 1);
const nz = (a, b) => { let x = 0; while (x === 0) x = ri(a, b); return x; };
const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- 式（木構造）----
// num: {t:'num', v:Fr, style:'int'|'frac'|'dec', dec:桁数, signed:bool}
// bin: {t:'bin', op:'+'|'-'|'*'|'/', l, r, paren:bool}
// pow: {t:'pow', b, e:int}      neg: {t:'neg', x}
// sum: {t:'sum', terms:[Fr], style, dec}  （例: −3+8−12）
const I = (v, o = {}) => ({ t: 'num', v: new Fr(v), style: 'int', ...o });
const F = (n, d, o = {}) => ({ t: 'num', v: new Fr(n, d), style: 'frac', ...o });
const D = (hundredths, dec, o = {}) => ({ t: 'num', v: new Fr(hundredths, Math.pow(10, dec)), style: 'dec', dec, ...o });
const B = (op, l, r, o = {}) => ({ t: 'bin', op, l, r, ...o });
const PW = (b, e) => ({ t: 'pow', b, e });
const NG = x => ({ t: 'neg', x });
const SUM = (terms, o = {}) => ({ t: 'sum', terms, style: 'int', ...o });

function evalN(n) {
  switch (n.t) {
    case 'num': return n.v;
    case 'neg': return evalN(n.x).neg();
    case 'pow': return evalN(n.b).pow(n.e);
    case 'sum': return n.terms.reduce((a, b) => a.add(b), new Fr(0));
    case 'bin': {
      const l = evalN(n.l), r = evalN(n.r);
      return n.op === '+' ? l.add(r) : n.op === '-' ? l.sub(r) : n.op === '*' ? l.mul(r) : l.div(r);
    }
  }
}

const PREC = { '+': 1, '-': 1, '*': 2, '/': 2 };
const OPSYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const nodePrec = n => (n.t === 'bin' ? PREC[n.op] : n.t === 'sum' ? 1 : 9);

function decStr(v, dec) {
  const a = v.abs(); const scaled = Math.round(a.toNumber() * Math.pow(10, dec));
  const s = String(scaled).padStart(dec + 1, '0');
  return s.slice(0, s.length - dec) + '.' + s.slice(s.length - dec);
}
function fracHTML(n, d) { return `<span class="fr"><span class="nu">${n}</span><span class="de">${d}</span></span>`; }

// 数の表示（html=true なら分数を縦書き）
function numText(nd, html) {
  const v = nd.v, neg = v.isNeg();
  let body;
  if (nd.style === 'frac' && !v.isInt()) body = html ? fracHTML(Math.abs(v.n), v.d) : `${Math.abs(v.n)}/${v.d}`;
  else if (nd.style === 'dec') body = decStr(v, nd.dec);
  else body = String(Math.abs(v.n)) + (v.isInt() ? '' : '');
  const sign = neg ? (html ? '−' : '-') : (nd.signed ? '+' : '');
  const inner = sign + body;
  const isFracNonInt = nd.style === 'frac' && !v.isInt();
  const wrap = nd.signed || (nd.paren && neg) || (neg && nd.forceParen) || (!html && isFracNonInt);
  return wrap ? '(' + inner + ')' : inner;
}

// side: 'L' | 'R' | null、parentOp: 親の演算子
function render(n, html, ctx = {}) {
  switch (n.t) {
    case 'num': {
      let nd = n;
      if ((ctx.side === 'R' || ctx.afterOp) && n.v.isNeg() && !n.signed) nd = { ...n, forceParen: true };   // 演算記号の直後の負の数は必ず括弧
      if (ctx.powBase && (n.v.isNeg() || (n.style === 'frac' && !n.v.isInt()))) nd = { ...n, forceParen: true, paren: true };
      return numText(nd, html);
    }
    case 'neg': return html ? '−' + render(n.x, html, {}) : '-(' + render(n.x, html, {}) + ')';
    case 'pow': {
      const b = n.b;
      const needParen = b.t !== 'num' || b.v.isNeg() || (b.style === 'frac' && !b.v.isInt());
      const baseStr = b.t === 'num' ? (needParen ? '(' + numText({ ...b, signed: false, paren: false, forceParen: false }, html).replace(/^\((.*)\)$/, '$1') + ')' : numText(b, html))
        : '(' + render(b, html) + ')';
      return html ? `${baseStr}<sup>${n.e}</sup>` : `${baseStr}^${n.e}`;
    }
    case 'sum': {
      let s = '';
      n.terms.forEach((t, i) => {
        const nd = { t: 'num', v: t.abs(), style: n.style, dec: n.dec };
        const body = numText(nd, html);
        if (i === 0) s += (t.isNeg() ? (html ? '−' : '-') : '') + body;
        else s += (t.isNeg() ? (html ? '−' : '-') : '+') + body;
      });
      return s;
    }
    case 'bin': {
      const p = PREC[n.op];
      const wrapChild = (c, side) => {
        let need = false;
        if (c.t === 'bin' || c.t === 'sum') {
          const cp = nodePrec(c);
          if (cp < p) need = true;
          else if (cp === p && side === 'R' && (n.op === '-' || n.op === '/')) need = true;
          if (c.paren) need = true;
        }
        const afterOp = side === 'L' ? (ctx.side === 'R' || !!ctx.afterOp) : false;
        if (c.t === 'neg' && (side === 'R' || afterOp)) need = true;
        const s = render(c, html, need ? { side: 'L', afterOp: false } : { side, afterOp });
        return need ? '(' + s + ')' : s;
      };
      const l = wrapChild(n.l, 'L'), r = wrapChild(n.r, 'R');
      const sp = html ? ' ' : '';
      return l + sp + (html ? OPSYM[n.op] : n.op) + sp + r;
    }
  }
}
const toHTML = n => render(n, true);
const toAscii = n => render(n, false);

// 値の表示（答え用）
function valHTML(v, style = 'int', dec = 0) {
  if (v.isInt()) return (v.isNeg() ? '−' : '') + Math.abs(v.n);
  if (style === 'dec') return (v.isNeg() ? '−' : '') + decStr(v, dec);
  return (v.isNeg() ? '−' : '') + fracHTML(Math.abs(v.n), v.d);
}
const valPlain = v => v.isInt() ? String(v.n).replace('-', '−') : `${String(v.n).replace('-', '−')}/${v.d}`;

// 途中計算の一覧（評価の順に）
function subSteps(n, styleInfo) {
  const out = [];
  (function walk(x) {
    if (x.t === 'num') return;
    if (x.t === 'neg') { walk(x.x); if (x.x.t !== 'num') out.push(x); return; }
    if (x.t === 'pow') { if (x.b.t !== 'num') walk(x.b); out.push(x); return; }
    if (x.t === 'sum') { out.push(x); return; }
    walk(x.l); walk(x.r); out.push(x);
  })(n);
  return out.map(x => ({ html: toHTML(x), val: evalN(x) }));
}

// 使ったルールの説明を集める
const RULES = {
  addSame: '同符号の和 → 絶対値の和に、共通の符号をつける',
  addDiff: '異符号の和 → 絶対値の大きい方から小さい方を引き、絶対値の大きい方の符号をつける',
  sub: '引き算は、引く数の符号を変えてたし算に直す（−(−3)=+3）',
  mulSame: '同符号の掛け算・割り算 → 答えは正（＋）',
  mulDiff: '異符号の掛け算・割り算 → 答えは負（−）',
  divFrac: '分数で割るときは、逆数を掛ける',
  powEven: '(負の数)の偶数乗 → 正',
  powOdd: '(負の数)の奇数乗 → 負',
  powNeg: '−3² は「3² に − をつけたもの」。(−3)² とは別物',
  order: '計算の順序：括弧の中 → 累乗 → ×÷ → +−',
  dist: '分配法則 a×(b+c)=a×b+a×c を使うと、計算が楽になる',
  sumTerms: '正の項どうし・負の項どうしをまとめてから計算する',
  abs: '絶対値 = 数直線上で、原点（0）からの距離（符号は考えない）',
  cmp: '数直線では右にあるほど大きい。負の数は、絶対値が大きいほど小さい',
};
function collectRules(n, set = new Set()) {
  const sgnOf = v => (v.isNeg() ? -1 : v.n === 0 ? 0 : 1);
  switch (n.t) {
    case 'num': break;
    case 'neg': collectRules(n.x, set); if (n.x.t === 'pow') set.add('powNeg'); break;
    case 'pow': collectRules(n.b, set); if (n.b.t === 'num' && n.b.v.isNeg()) set.add(n.e % 2 === 0 ? 'powEven' : 'powOdd'); break;
    case 'sum': set.add('sumTerms'); break;
    case 'bin': {
      collectRules(n.l, set); collectRules(n.r, set);
      const l = evalN(n.l), r = evalN(n.r);
      if (n.op === '+') { if (sgnOf(l) * sgnOf(r) < 0) set.add('addDiff'); else set.add('addSame'); }
      if (n.op === '-') set.add('sub');
      if (n.op === '*' || n.op === '/') {
        if (n.op === '/' && n.r.t === 'num' && n.r.style === 'frac' && !n.r.v.isInt()) set.add('divFrac');
        if (sgnOf(l) * sgnOf(r) < 0) set.add('mulDiff'); else if (sgnOf(l) * sgnOf(r) > 0 && (l.isNeg() || r.isNeg())) set.add('mulSame');
      }
      const hasMix = (x) => x.t === 'bin' && (x.op === '+' || x.op === '-') && ((x.l.t === 'bin') || (x.r.t === 'bin'));
      if (hasMix(n)) set.add('order');
      if (n.paren || (n.l.t === 'bin' && n.l.paren) || (n.r.t === 'bin' && n.r.paren)) set.add('order');
      break;
    }
  }
  return set;
}

// ---- 数の候補 ----
function randFrac(maxDen = 6, maxNum = null, allowInt = false) {
  for (;;) {
    const d = pick([2, 3, 4, 5, 6].filter(x => x <= maxDen));
    const n = ri(1, maxNum || d + 2) * sgn();
    if (n % d === 0 && !allowInt) continue;
    return new Fr(n, d);
  }
}
const fnode = (v, o = {}) => ({ t: 'num', v, style: 'frac', ...o });

// ---- 問題オブジェクトの作成 ----
let _pid = 0;
function mkInput(unit, level, stem, expr, extra = {}) {
  const ans = evalN(expr);
  let style = 'int', dec = 0;
  const scan = (x) => { if (x.t === 'num') { if (x.style === 'dec') { style = 'dec'; dec = Math.max(dec, x.dec); } } else if (x.t === 'bin') { scan(x.l); scan(x.r); } else if (x.t === 'pow') scan(x.b); else if (x.t === 'neg') scan(x.x); else if (x.t === 'sum' && x.style === 'dec') { style = 'dec'; dec = Math.max(dec, x.dec); } };
  scan(expr);
  const steps = subSteps(expr);
  const rules = [...collectRules(expr)].filter(r => RULES[r]);
  return {
    id: 'p' + (++_pid) + '_' + Date.now(), unit, level, kind: 'input', stem,
    exprHTML: toHTML(expr), ascii: toAscii(expr), answer: ans,
    answerHTML: valHTML(ans, style, dec),
    answerPlain: valPlain(ans),
    explain: { steps: steps.map(s => `${s.html} = <b>${valHTML(s.val, style, dec)}</b>`), rules: rules.map(r => RULES[r]) },
    ...extra,
  };
}
function mkSimple(unit, level, stem, ans, ruleKeys = [], extra = {}) {
  // ans: Fr
  return {
    id: 'p' + (++_pid) + '_' + Date.now(), unit, level, kind: 'input', stem, exprHTML: '', ascii: null,
    answer: ans, answerHTML: valHTML(ans), answerPlain: valPlain(ans),
    explain: { steps: extra.steps || [], rules: ruleKeys.map(r => RULES[r]) }, ...extra,
  };
}
function mkChoice(unit, level, stem, choiceHTMLs, correctIdx, ruleKeys = [], extra = {}) {
  return {
    id: 'p' + (++_pid) + '_' + Date.now(), unit, level, kind: 'choice', stem, exprHTML: '', ascii: null,
    choices: choiceHTMLs, correct: correctIdx, answerHTML: choiceHTMLs[correctIdx], answerPlain: String(correctIdx),
    explain: { steps: extra.steps || [], rules: ruleKeys.map(r => RULES[r]) }, ...extra,
  };
}
const sgnStr = v => (v < 0 ? '−' : '') + Math.abs(v);

// 候補値 → 表示ノード
function candNode(v) { // v: {fr:Fr, style, dec}
  return v.style === 'frac' ? fnode(v.fr) : v.style === 'dec' ? { t: 'num', v: v.fr, style: 'dec', dec: 1 } : I(v.fr.n);
}
function randCandidate() {
  const k = pick(['int', 'int', 'dec', 'frac']);
  if (k === 'int') return { fr: new Fr(ri(-6, 6)), style: 'int' };
  if (k === 'dec') return { fr: new Fr(ri(-59, 59), 10), style: 'dec', dec: 1 };
  const d = pick([2, 3, 4, 5]); let n = ri(-4 * d, 4 * d); if (n % d === 0) n += 1;
  return { fr: new Fr(n, d), style: 'frac' };
}

// ===== 単元ごとの生成器 =====
const UNIT_GENS = {};

// --- 第1節：正の数と負の数 ---
UNIT_GENS.u1 = {
  1() {
    const t = ri(1, 3);
    if (t === 1) {
      const cat = pick([{ p: '収入', n: '支出', u: '円' }, { p: '東へ進む', n: '西へ進む', u: 'm' }, { p: '体重が増える', n: '体重が減る', u: 'kg' }, { p: '標高が上がる', n: '標高が下がる', u: 'm' }]);
      const a = ri(2, 9) * (cat.u === '円' ? 100 : 1), b = ri(2, 9) * (cat.u === '円' ? 100 : 1);
      return mkSimple('u1', 1, `「${cat.p}${a}${cat.u}」を +${a} と表すとき、「${cat.n}${b}${cat.u}」は何と表せますか。（数だけを入力）`, new Fr(-b), [],
        { steps: [`反対の意味の事柄は、符号を反対にして表します。${cat.p} が + なら、${cat.n} は −。`] });
    }
    if (t === 2) {
      const b = ri(2, 12);
      return mkSimple('u1', 1, `0℃より ${b}℃ 低い温度を、負の数で表しなさい。（数だけを入力）`, new Fr(-b), [],
        { steps: ['0より小さい数は、負の符号 − をつけて表します。'] });
    }
    // 負の数はどれ
    const negv = -ri(1, 9); const others = new Set(); while (others.size < 3) others.add(ri(0, 9));
    const opts = shuffle([{ v: negv, neg: true }, ...[...others].map(v => ({ v, neg: false }))]);
    const labels = opts.map(o => (o.neg ? '−' : (Math.random() < 0.5 ? '+' : '')) + Math.abs(o.v));
    return mkChoice('u1', 1, '次の数のうち、負の数はどれですか。', labels, opts.findIndex(o => o.neg), [],
      { steps: ['負の数 = 0より小さい数（−がついた数）。0は正の数でも負の数でもありません。'], meta: { type: 'negcount', values: opts.map(o => String(o.neg ? o.v : o.v)) } });
  },
  2() {
    const t = ri(1, 3);
    if (t === 1) {
      const x = nz(-15, 15);
      return mkSimple('u1', 2, `次の値を求めなさい。<div class="big">|${sgnStr(x)}|</div>`, new Fr(Math.abs(x)), ['abs'],
        { steps: [`${sgnStr(x)} は原点から ${Math.abs(x)} の距離にあります。`] , meta: { type: 'abs', x } });
    }
    if (t === 2) {
      const a = ri(2, 9);
      const labels = [`+${a}`, `−${a}`, `+${a} と −${a}`, '0'];
      return mkChoice('u1', 2, `絶対値が ${a} である数を、すべて選びなさい。`, labels, 2, ['abs'],
        { steps: [`原点からの距離が ${a} の点は、右にも左にもあります。+${a} と −${a} の2つです。`], meta: { type: 'absroots', a } });
    }
    const a = ri(2, 9); const x = nz(-9, 9), y = nz(-9, 9);
    return mkSimple('u1', 2, `|${sgnStr(x)}| + |${sgnStr(y)}| の値を求めなさい。`, new Fr(Math.abs(x) + Math.abs(y)), ['abs'],
      { steps: [`|${sgnStr(x)}| = ${Math.abs(x)}、|${sgnStr(y)}| = ${Math.abs(y)} なので、${Math.abs(x)} + ${Math.abs(y)} = <b>${Math.abs(x) + Math.abs(y)}</b>`], meta: { type: 'abs2', x, y } });
  },
  3() {
    const t = ri(1, 4);
    if (t <= 2) {
      // 最小・最大・絶対値最大
      for (;;) {
        const cands = []; const seen = new Set();
        while (cands.length < 4) { const c = randCandidate(); const key = c.fr.n + '/' + c.fr.d; if (!seen.has(key)) { seen.add(key); cands.push(c); } }
        const mode = pick(['min', 'max', 'absmax']);
        const key = c => mode === 'absmax' ? c.fr.abs().toNumber() : c.fr.toNumber();
        const vals = cands.map(key);
        const target = mode === 'min' ? Math.min(...vals) : Math.max(...vals);
        if (vals.filter(v => Math.abs(v - target) < 1e-9).length !== 1) continue;
        const idx = vals.findIndex(v => Math.abs(v - target) < 1e-9);
        const word = mode === 'min' ? 'いちばん小さい数' : mode === 'max' ? 'いちばん大きい数' : '絶対値がいちばん大きい数';
        const labels = cands.map(c => toHTML(candNode(c)));
        return mkChoice('u1', 3, `次の4つの数のうち、${word}はどれですか。`, labels, idx, [mode === 'absmax' ? 'abs' : 'cmp'],
          { steps: mode === 'absmax' ? ['それぞれの絶対値（原点からの距離）を比べます。'] : ['数直線で考えます。右にあるほど大きく、左にあるほど小さい。負の数は絶対値が大きいほど小さい。'],
            meta: { type: mode, values: cands.map(c => toAscii(candNode(c))) } });
      }
    }
    if (t === 3) {
      const a = ri(2, 6), b = ri(2, 6);
      return mkSimple('u1', 3, `−${a} より大きく ${b} より小さい整数は、全部で何個ありますか。`, new Fr(a + b - 1), ['cmp'],
        { steps: [`整数を小さい順に並べると −${a - 1}, …, ${b - 1} です。`, `負の方に ${a - 1} 個、0 が 1 個、正の方に ${b - 1} 個。合計 <b>${a + b - 1}</b> 個。`], meta: { type: 'count', a, b } });
    }
    const a = ri(2, 8);
    return mkSimple('u1', 3, `絶対値が ${a} 以下の整数は、全部で何個ありますか。`, new Fr(2 * a + 1), ['abs'],
      { steps: [`−${a} から ${a} までの整数です。負の方に ${a} 個、0 が 1 個、正の方に ${a} 個。合計 <b>${2 * a + 1}</b> 個。`], meta: { type: 'count2', a } });
  },
};

// --- 第2節：加法と減法 ---
UNIT_GENS.u2 = {
  1() {
    const a = nz(-9, 9), b = nz(-9, 9); const op = pick(['+', '-']);
    return mkInput('u2', 1, '次の計算をしなさい。', B(op, I(a, { signed: true }), I(b, { signed: true })));
  },
  2() {
    if (Math.random() < 0.5) {
      const terms = [nz(-15, 15), nz(-15, 15), nz(-15, 15)];
      const e = SUM(terms.map(v => new Fr(v)));
      const pos = terms.filter(v => v > 0).reduce((a, b) => a + b, 0), neg = terms.filter(v => v < 0).reduce((a, b) => a + b, 0);
      const p = mkInput('u2', 2, '次の計算をしなさい。', e);
      p.explain.steps = [`正の項の和：${pos}`, `負の項の和：${sgnStr(neg)}`, `${pos} + (${sgnStr(neg)}) = <b>${sgnStr(pos + neg)}</b>`];
      return p;
    }
    const a = nz(-15, 15), b = nz(-15, 15), c = nz(-15, 15);
    return mkInput('u2', 2, '次の計算をしなさい。', B(pick(['+', '-']), B(pick(['+', '-']), I(a, { signed: true }), I(b, { signed: true })), I(c, { signed: true })));
  },
  3() {
    const t = ri(1, 3);
    if (t === 1) { // 小数
      const x = ri(-59, 59) || 7, y = ri(-59, 59) || -4, z = ri(-39, 39) || 3;
      if (Math.random() < 0.5) return mkInput('u2', 3, '次の計算をしなさい。', B(pick(['+', '-']), D(x, 1, { paren: true }), D(y, 1, { signed: true })));
      return mkInput('u2', 3, '次の計算をしなさい。', SUM([new Fr(x, 10), new Fr(y, 10), new Fr(z, 10)], { style: 'dec', dec: 1 }));
    }
    for (;;) { // 分数
      const f1 = randFrac(6), f2 = randFrac(6);
      const e = B(pick(['+', '-']), fnode(f1, { signed: true }), fnode(f2, { signed: true }));
      const v = evalN(e);
      if (v.d > 12 || Math.abs(v.toNumber()) > 6) continue;
      if (t === 3) {
        const f3 = randFrac(4); const e3 = B(pick(['+', '-']), e, fnode(f3, { signed: true }));
        const v3 = evalN(e3); if (v3.d > 12 || Math.abs(v3.toNumber()) > 6) continue;
        return mkInput('u2', 3, '次の計算をしなさい。（答えは約分して分数で）', e3);
      }
      return mkInput('u2', 3, '次の計算をしなさい。（答えは約分して分数で）', e);
    }
  },
};

// --- 第3節：乗法と除法 ---
UNIT_GENS.u3 = {
  1() {
    const a = nz(-9, 9), b = nz(-9, 9);
    if (Math.random() < 0.5) return mkInput('u3', 1, '次の計算をしなさい。', B('*', I(a, { signed: true }), I(b, { signed: true })));
    return mkInput('u3', 1, '次の計算をしなさい。', B('/', I(a * b, { signed: true }), I(b, { signed: true })));
  },
  2() {
    const t = ri(1, 4);
    if (t === 1) {
      const a = nz(-5, 5), b = nz(-5, 5), c = nz(-5, 5);
      return mkInput('u3', 2, '次の計算をしなさい。', B('*', B('*', I(a, { signed: true }), I(b, { signed: true })), I(c, { signed: true })));
    }
    if (t === 2) { const a = ri(2, 5), n = ri(2, 4); return mkInput('u3', 2, '次の計算をしなさい。', PW(I(-a), n)); }
    if (t === 3) { const a = ri(2, 6); return mkInput('u3', 2, '次の計算をしなさい。（−a² と (−a)² の違いに注意）', NG(PW(I(a), 2))); }
    // 逆数
    const kind = pick(['frac', 'int']);
    const v = kind === 'frac' ? randFrac(6, 7) : new Fr(nz(-9, 9));
    const node = kind === 'frac' ? fnode(v) : I(v.n);
    const ans = new Fr(v.d, v.n);
    return mkSimple('u3', 2, `次の数の逆数を答えなさい。<div class="big">${toHTML(node)}</div>`, ans, [],
      { steps: ['逆数 = 掛けて 1 になる数。分子と分母を入れ替えます（符号は同じ）。整数は 分母が 1 の分数と考えます。'], meta: { type: 'recip', ascii: toAscii(node) } });
  },
  3() {
    for (;;) {
      const t = ri(1, 4);
      let e;
      if (t === 1) e = B('*', fnode(randFrac(6, 8), { paren: true }), fnode(randFrac(6, 8), { paren: true }));
      else if (t === 2) e = B('/', fnode(randFrac(6, 8), { paren: true }), fnode(randFrac(6, 8), { paren: true }));
      else if (t === 3) e = PW(fnode(randFrac(4, 3), { paren: true }), pick([2, 3]));
      else e = B('/', PW(fnode(randFrac(4, 3), { paren: true }), 2), fnode(randFrac(6, 8), { paren: true }));
      const v = evalN(e);
      if (v.d > 30 || Math.abs(v.n) > 60 || Math.abs(v.toNumber()) > 20 || Math.abs(v.toNumber()) < 0.02) continue;
      return mkInput('u3', 3, '次の計算をしなさい。（答えは約分して）', e);
    }
  },
};

// --- 第4節：四則の混じった計算 ---
UNIT_GENS.u4 = {
  1() {
    const a = nz(-9, 9), b = nz(-9, 9), c = nz(-9, 9);
    const t = ri(1, 4);
    if (t === 1) return mkInput('u4', 1, '次の計算をしなさい。', B('+', I(a), B('*', I(b), I(c))));
    if (t === 2) return mkInput('u4', 1, '次の計算をしなさい。', B('-', I(a), B('*', I(b), I(c))));
    if (t === 3) return mkInput('u4', 1, '次の計算をしなさい。', B('+', B('*', I(a), I(b)), I(c)));
    const d = nz(-9, 9), q = nz(-9, 9);
    return mkInput('u4', 1, '次の計算をしなさい。', B(pick(['+', '-']), I(a), B('/', I(d * q), I(d))));
  },
  2() {
    const t = ri(1, 4);
    if (t === 1) { const a = ri(2, 5), d = nz(-4, 4), q = nz(-6, 6); return mkInput('u4', 2, '次の計算をしなさい。', B(pick(['+', '-']), PW(I(-a), 2), B('/', I(d * q), I(d)))); }
    if (t === 2) { let a = nz(-9, 9), b = nz(-9, 9); while (a + b === 0) b = nz(-9, 9); const c = nz(-6, 6); return mkInput('u4', 2, '次の計算をしなさい。', B('*', B('+', I(a), I(b), { paren: true }), I(c))); }
    if (t === 3) { const a = nz(-9, 9), b = nz(-9, 9), c = nz(-5, 5), d = nz(-5, 5); return mkInput('u4', 2, '次の計算をしなさい。', B('-', I(a), B('*', B('-', I(b), I(c), { paren: true }), I(d)))); }
    const a = ri(2, 4), b = nz(-5, 5), c = nz(-5, 5);
    return mkInput('u4', 2, '次の計算をしなさい。', B('+', NG(PW(I(a), 2)), B('*', I(b), I(c))));
  },
  3() {
    for (;;) {
      const t = ri(1, 3); let e;
      if (t === 1) { // 分配法則
        const m = pick([6, 12, 18, 24, 30]) * sgn();
        const d1 = pick([2, 3, 4, 6]), d2 = pick([2, 3, 4, 6]);
        e = B('*', I(m), B('-', fnode(new Fr(1, d1)), fnode(new Fr(1, d2)), { paren: true }));
      } else if (t === 2) { // 分数 ÷ + 累乗
        const f1 = randFrac(4, 3), f2 = randFrac(4, 3), f3 = randFrac(4, 3);
        e = B('+', B('/', B('+', fnode(f1), fnode(f2), { paren: true }), fnode(f3, { paren: true })), PW(I(-ri(2, 3)), 2));
      } else { // 累乗・括弧・除法
        const a = ri(2, 3), b = nz(-6, 6), c = nz(-4, 4), d = nz(-4, 4);
        e = B('-', B('*', NG(PW(I(a), 2)), I(b)), B('/', I(c * d), I(c)));
      }
      const v = evalN(e);
      if (v.d > 24 || Math.abs(v.toNumber()) > 80) continue;
      return mkInput('u4', 3, '次の計算をしなさい。', e);
    }
  },
};

const UNITS = [
  { id: 'u1', no: 1, title: '正の数と負の数', sub: '数の大小・絶対値' },
  { id: 'u2', no: 2, title: '加法と減法', sub: 'たし算・引き算' },
  { id: 'u3', no: 3, title: '乗法と除法', sub: '掛け算・割り算・累乗・逆数' },
  { id: 'u4', no: 4, title: '四則の混じった計算', sub: '計算の順序・分配法則' },
];
function genProblem(unitId, level) {
  for (let i = 0; i < 50; i++) {
    const p = UNIT_GENS[unitId][level]();
    if (p.kind === 'input') { const a = p.answer; if (a.d > 36 || Math.abs(a.n) > 400) continue; }
    return p;
  }
  return UNIT_GENS[unitId][level]();
}

// ---- 答えの読み取り ----
function parseAnswer(s) {
  if (s == null) return null;
  let t = String(s).trim().replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[−ー‐–—―－]/g, '-').replace(/[／]/g, '/').replace(/[．]/g, '.').replace(/\s+/g, '');
  if (!/^-?\d+(\.\d+)?(\/\d+)?$/.test(t)) return null;
  const neg = t[0] === '-'; if (neg) t = t.slice(1);
  let fr;
  if (t.includes('/')) { const [a, b] = t.split('/'); if (a.includes('.') || Number(b) === 0) return null; fr = new Fr(Number(a), Number(b)); }
  else if (t.includes('.')) { const [a, b] = t.split('.'); fr = new Fr(Number(a + b), Math.pow(10, b.length)); }
  else fr = new Fr(Number(t));
  return neg ? fr.neg() : fr;
}



// =========================================================================
// ここから v2.0：1・2巻の「確認テスト」の生成器（節ごと）
//  ・問題はすべて自作（教科書の問題は使わない）。数値は毎回ランダム。
//  ・答えは作り方と別の方法で確かめられるように、問題ごとに verify を持たせる
//    （方程式は代入、確率は全部数え上げ、式は数を入れて比べる など）。検算テストが使う。
// =========================================================================

// ---- 表示の小物 ----
const MINUS = '−';
const nstr = v => (v < 0 ? MINUS : '') + Math.abs(v);                 // 整数
function decPlaces(fr) { let d = fr.d, k = 0; while (d % 10 === 0 || d % 2 === 0 || d % 5 === 0) { if (d === 1) break; if (d % 10 === 0) d /= 10; else if (d % 2 === 0) d /= 2; else d /= 5; k++; } return d === 1 ? Math.min(Math.max(k, 1), 6) : -1; }
const fh = (fr, style) => { fr = fr instanceof Fr ? fr : new Fr(fr); if (style === 'dec' && !fr.isInt()) { const k = decPlaces(fr); if (k > 0) return valHTML(fr, 'dec', k); } return valHTML(fr, 'frac'); };   // 分数を縦書き（style 'dec' なら小数）
const par = fr => (fr instanceof Fr ? fr : new Fr(fr)).isNeg() ? `(${fh(fr)})` : fh(fr);   // 負なら括弧
const F_ = (n, d = 1) => new Fr(n, d);
const ri0 = (a, b, not) => { let x; do { x = ri(a, b); } while (not && not.includes(x)); return x; };
const pickN = (arr, k) => shuffle(arr).slice(0, k);
const lcm = (a, b) => a / gcd(a, b) * b;
const deg = '°';

// ---- 多項式（文字 a b x y・係数は分数）----
const VARS = ['a', 'b', 'x', 'y'];
class P {
  constructor(entries) { this.m = new Map(); if (entries) for (const [k, v] of entries) if (v.n !== 0) this.m.set(k, v); }
  static k(e) { return e.join(','); }
  static c(v) { const fr = v instanceof Fr ? v : new Fr(v); return new P([[P.k([0, 0, 0, 0]), fr]]); }
  static v(name, coef = 1, pow = 1) { const e = [0, 0, 0, 0]; e[VARS.indexOf(name)] = pow; return new P([[P.k(e), coef instanceof Fr ? coef : new Fr(coef)]]); }
  static lin(a, b, name = 'x') { return P.v(name, a).add(P.c(b)); }   // ax + b
  add(o) { const r = new Map(this.m); for (const [k, v] of o.m) { const c = r.has(k) ? r.get(k).add(v) : v; r.set(k, c); } return new P(r); }
  neg() { return new P([...this.m].map(([k, v]) => [k, v.neg()])); }
  sub(o) { return this.add(o.neg()); }
  scale(c) { const fr = c instanceof Fr ? c : new Fr(c); return new P([...this.m].map(([k, v]) => [k, v.mul(fr)])); }
  mul(o) {
    let r = new P();
    for (const [k1, v1] of this.m) for (const [k2, v2] of o.m) {
      const e1 = k1.split(',').map(Number), e2 = k2.split(',').map(Number);
      r = r.add(new P([[P.k(e1.map((x, i) => x + e2[i])), v1.mul(v2)]]));
    }
    return r;
  }
  pow(n) { let r = P.c(1); for (let i = 0; i < n; i++) r = r.mul(this); return r; }
  eq(o) { const d = this.sub(o); return d.m.size === 0; }
  isZero() { return this.m.size === 0; }
  eval(env) {
    let s = new Fr(0);
    for (const [k, v] of this.m) {
      let t = v; k.split(',').map(Number).forEach((e, i) => { for (let j = 0; j < e; j++) t = t.mul(env[VARS[i]]); });
      s = s.add(t);
    }
    return s;
  }
  coef(name, pow = 1) { const e = [0, 0, 0, 0]; if (name) e[VARS.indexOf(name)] = pow; return this.m.get(P.k(e)) || new Fr(0); }
  terms() {
    return [...this.m].map(([k, v]) => ({ e: k.split(',').map(Number), v }))
      .sort((p, q) => (q.e.reduce((a, b) => a + b, 0) - p.e.reduce((a, b) => a + b, 0)) || cmpE(q.e, p.e));
  }
  html() {
    const ts = this.terms(); if (!ts.length) return '0';
    return ts.map((t, i) => {
      const vars = t.e.map((e, j) => e ? VARS[j] + (e > 1 ? `<sup>${e}</sup>` : '') : '').join('');
      const a = t.v.abs();
      let c = vars ? (a.eq(new Fr(1)) ? '' : fh(a)) : fh(a);
      const body = `${c}${vars ? `<i>${vars}</i>` : ''}`;
      return (i === 0 ? (t.v.isNeg() ? MINUS : '') : (t.v.isNeg() ? ` ${MINUS} ` : ' + ')) + body;
    }).join('');
  }
}
function cmpE(a, b) { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
const pv = (n, d = 1) => new Fr(n, d);
const randEnv = () => ({ a: pv(ri(-9, 9), ri(1, 4)), b: pv(ri(-9, 9), ri(1, 4)), x: pv(ri(-9, 9), ri(1, 3)), y: pv(ri(-9, 9), ri(1, 3)) });
/** 2つの式が同じか（ランダムな数を5回入れて比べる。作り方と別の確かめ方） */
function sameByEval(f1, f2) { for (let i = 0; i < 5; i++) { const e = randEnv(); if (!f1(e).eq(f2(e))) return false; } return true; }

// ---- 問題オブジェクト（新しい形） ----
// kind:'num'   … 答えは数1つ。answer:Fr。pre/post は入力欄の前後の文字（例 'x =' / '°'）
// kind:'multi' … 答えが2つ以上（連立方程式など）。fields:[{label, answer:Fr}]
// kind:'choice'… 4択。choices:[HTML], correct:番号
// verify：検算用（テストだけが使う。答えを別の方法で確かめる）
// 共通の飾り：解説（idea＝考え方，steps＝途中式，rules）・図（fig）・ヒント（hint：{text, html, data}）
function deco(o) {
  const h = o.hint ? (typeof o.hint === 'string' ? { text: o.hint } : o.hint) : null;
  return { explain: { idea: o.idea || '', steps: o.steps || [], rules: o.rules || [] }, fig: o.fig ? o.fig.svg : '', figData: o.fig ? o.fig.data : null,
    hint: h ? { text: h.text || '', html: h.html || (h.svg || ''), data: h.data || null } : null };
}
/** 答えの表示：係数が ±1 でうしろが文字（√・π・e など）なら 1 を書かない（v2.4） */
function coefH(a, style, post) { post = post || ''; const sym = /^\s?(√|π|<i>|<span|e(?![a-z]))/.test(post); if (sym && a.isInt() && Math.abs(a.n) === 1) return (a.n < 0 ? MINUS : '') + post.replace(/^\s/, ''); return fh(a, style) + post; }
function qNum(stem, answer, o = {}) {
  return Object.assign({ id: 'q' + (++_pid), kind: 'num', stem, exprHTML: o.expr || '', answer, answerHTML: (o.pre ? o.pre + ' ' : '') + coefH(answer, o.style, o.post),
    pre: o.pre || '', post: o.post || '', style: o.style || 'frac' }, deco(o), o.extra || {}, { verify: o.verify });
}
function qMulti(stem, fields, o = {}) {
  return Object.assign({ id: 'q' + (++_pid), kind: 'multi', stem, exprHTML: o.expr || '', fields,
    answerHTML: fields.map(f => `${f.label} = ${coefH(f.answer, undefined, f.post)}`).join('，') }, deco(o), { verify: o.verify });
}
/** 4択。opts:[{html, ok:bool, key}]（key が同じものは1つにする）。正解は1つだけ */
function qChoice(stem, correct, wrongs, o = {}) {
  const seen = new Set([correct.key]); const ws = [];
  for (const w of wrongs) { if (ws.length >= 3) break; if (w && !seen.has(w.key)) { seen.add(w.key); ws.push(w); } }
  if (ws.length < 3) return null;   // 選択肢が足りない → 作り直し
  const all = shuffle([Object.assign({ right: true }, correct), ...ws]);
  return Object.assign({ id: 'q' + (++_pid), kind: 'choice', stem, exprHTML: o.expr || '', choices: all.map(x => x.html), correct: all.findIndex(x => x.right),
    answerHTML: correct.html }, deco(o),
  { verifyOpt: o.verifyOpt ? (i => o.verifyOpt(all[i])) : null, optRaw: all });
}
const polyOpt = p => ({ html: p.html(), key: 'P' + p.html(), poly: p });
const txtOpt = s => ({ html: s, key: 'T' + s });

// ---- 図（SVG）をつくる部品 ----
//  ・座標は数学の向き（y が上）。描くときに枠に合わせて拡大・縮小する。
//  ・図にかいた数（角・長さ・比・平行など）は claims に記録する。検算テストが、点の座標から
//    角度や長さを計算しなおして、問題の数と食いちがわないか（答えの角・長さも含めて）を確かめる。
//  ・図の文字（labels）は、問題文にある数か、x・? などだけ。答えの数は図に書かない。
const FC = { line: '#cbd5e1', text: '#e2e8f0', given: '#fbbf24', ask: '#38bdf8', aux: '#64748b', hl: '#f472b6', fill: 'rgba(56,189,248,.12)' };
const d2r = d => d * Math.PI / 180;
const fx = v => (Math.round(v * 10) / 10).toString();
// 文字の幅の見積もり（太字。半角は約0.6文字ぶん、全角は1文字ぶん）と、文字の箱・重なりの判定
function textW(s, size) { let w = 0; for (const ch of String(s).replace(/<[^>]+>/g, '')) w += ch === ' ' ? 0.32 : /[il.,:;'|!]/.test(ch) ? 0.36 : /[MWmw]/.test(ch) ? 0.88 : /[\x21-\x7e]/.test(ch) ? 0.64 : /[°′]/.test(ch) ? 0.45 : /[−√π×²³∠△]/.test(ch) ? 0.7 : 1.0; return w * size; }
function textBox(x, y, s, size, anchor) { const w = textW(s, size), h = 0.56 * size, x0 = anchor === 'end' ? x - w : anchor === 'start' ? x : x - w / 2; return [x0, y - h, x0 + w, y + h]; }
const boxHit = (a, b) => a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5;
const dotHit = (b, d) => d[0] > b[0] - 2.6 && d[0] < b[2] + 2.6 && d[1] > b[1] - 2.6 && d[1] < b[3] + 2.6;
/** 線分 p-q が箱 b（少し小さくする）を通るか */
/** 点 c と線分 pq のきょり */
function dPtSeg(c, p, q) { const dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy; let t = L2 ? ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(c[0] - p[0] - dx * t, c[1] - p[1] - dy * t); }
/** 文字の箱 b（[x0,y0,x1,y1]）と線分 pq のきょり（重なれば 0） */
function dBoxSeg(b, p, q) {
  let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1], cut = (pp, qq) => { if (pp === 0) return qq >= 0; const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
  if (cut(-dx, p[0] - b[0]) && cut(dx, b[2] - p[0]) && cut(-dy, p[1] - b[1]) && cut(dy, b[3] - p[1])) return 0;
  const dpb = c => Math.hypot(Math.max(b[0] - c[0], 0, c[0] - b[2]), Math.max(b[1] - c[1], 0, c[1] - b[3]));
  return Math.min(dpb(p), dpb(q), ...[[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(c => dPtSeg(c, p, q)));
}
function dBoxPoly(b, l) { let m = Infinity; for (let i = 0; i + 1 < l.length; i++) m = Math.min(m, dBoxSeg(b, l[i], l[i + 1])); return m; }
/** 2つの線分が同じ直線の上にあるか */
function colSeg(a, b) { const ux = a[1][0] - a[0][0], uy = a[1][1] - a[0][1], L = Math.hypot(ux, uy) || 1; const off = q => Math.abs((q[0] - a[0][0]) * uy - (q[1] - a[0][1]) * ux) / L; return off(b[0]) < 0.5 && off(b[1]) < 0.5; }
/** c が、頂点 o から角 ta〜ta+sw（数学の向き）の内側にあるか */
function inWedge(c, o, ta, sw) { let a = Math.atan2(-(c[1] - o[1]), c[0] - o[0]) - ta; if (sw >= 0) { while (a < 0) a += 2 * Math.PI; while (a >= 2 * Math.PI) a -= 2 * Math.PI; return a <= sw + 1e-9; } while (a > 0) a -= 2 * Math.PI; while (a <= -2 * Math.PI) a += 2 * Math.PI; return a >= sw - 1e-9; }
/** 長さの文字：いちばん近い線分がその辺か。角の文字：その角の内側で、いちばん近い角の印がその角か（test/figcheck.js も同じ考えで確かめる） */
function labelAmbig(L, c, b, segs, arcs) {   // c：文字の中心、b：文字の箱。近さは箱からはかる
  if (L.own) { const d0 = dBoxSeg(b, L.own[0], L.own[1]); for (const sg of segs) if (!colSeg(L.own, sg) && dBoxSeg(b, sg[0], sg[1]) < d0 - 1) return true; return false; }
  if (L.arc !== undefined) { const A = arcs[L.arc]; if (!inWedge(c, A.o, A.ta, A.sw)) return true; const d0 = dBoxPoly(b, A.pts); for (let i = 0; i < arcs.length; i++) if (i !== L.arc && dBoxPoly(b, arcs[i].pts) < d0 - 1) return true; }
  return false;
}
function segBox(p, q, b) { const x0 = b[0] + 1, y0 = b[1] + 1, x1 = b[2] - 1, y1 = b[3] - 1; let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [pp, qq] of [[-dx, p[0] - x0], [dx, x1 - p[0]], [-dy, p[1] - y0], [dy, y1 - p[1]]]) { if (pp === 0) { if (qq < 0) return false; } else { const r = qq / pp; if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } } } return true; }
function Fig(o = {}) {
  const F = { pts: {}, cmds: [], claims: [], labels: [], ext: [], W: o.w || 300, H: o.h || 210, pad: o.pad || 30, aria: o.aria || '図' };
  const lab = (text, kind) => { F.labels.push({ text: String(text), kind }); };
  F.P = (n, x, y, show = true, dir) => { F.pts[n] = [x, y]; if (show) { F.cmds.push({ t: 'pl', n, dir }); lab(n, 'pt'); } return F; };
  F.Q = (n, xy, show = true, dir) => F.P(n, xy[0], xy[1], show, dir);
  F.seg = (a, b, st) => { F.cmds.push({ t: 'seg', a, b, st }); return F; };
  F.ray = (a, b, k1 = 0.25, k2 = 0.25, st) => { F.cmds.push({ t: 'ray', a, b, k1, k2, st }); return F; };   // a→b を両側に少し延ばした線
  F.poly = (ns, st) => { for (let i = 0; i < ns.length; i++) F.seg(ns[i], ns[(i + 1) % ns.length], st); return F; };
  F.fillPoly = (ns, color) => { F.cmds.unshift({ t: 'fill', ns, color }); return F; };
  F.circ = (c, r, st) => { F.cmds.push({ t: 'circ', c, r, st }); F.ext.push([F.pts[c][0] - r, F.pts[c][1] - r], [F.pts[c][0] + r, F.pts[c][1] + r]); return F; };
  F.ell = (c, rx, ry, st, half) => { F.cmds.push({ t: 'ell', c, rx, ry, st, half }); F.ext.push([F.pts[c][0] - rx, F.pts[c][1] - ry], [F.pts[c][0] + rx, F.pts[c][1] + ry]); return F; };
  F.sector = (c, r, a0, a1, st) => { F.cmds.unshift({ t: 'sector', c, r, a0, a1, st }); for (let i = 0; i <= 24; i++) F.ext.push([F.pts[c][0] + r * Math.cos(d2r(a0 + (a1 - a0) * i / 24)), F.pts[c][1] + r * Math.sin(d2r(a0 + (a1 - a0) * i / 24))]); return F; };   // v2.5：おうぎ形のある所だけで大きさを決める（前は円全体ぶんの場所をとり、小さく見えた）
  /** 角の印。a-o-b の角（reflex なら大きいほう）。label：文字（'64°'・'x' など）。v：その角の大きさ（検算用） */
  F.ang = (a, o2, b, label, v, opt = {}) => { F.cmds.push({ t: 'ang', li: F.labels.length, a, o: o2, b, label, color: opt.color || (opt.ans ? FC.ask : FC.given), reflex: !!opt.reflex, r: opt.r }); if (label) lab(label, 'ang'); if (v !== undefined) F.claims.push({ k: 'ang', p: [a, o2, b], v, reflex: !!opt.reflex, ans: !!opt.ans, lab: label || '' }); return F; };
  F.right = (a, o2, b) => { F.cmds.push({ t: 'rt', a, o: o2, b }); F.claims.push({ k: 'ang', p: [a, o2, b], v: 90 }); return F; };
  /** 長さの文字。v：長さ（図の中で共通の縮尺。検算用）。side：+1/−1 で文字を置く側 */
  F.len = (a, b, label, v, opt = {}) => { if (label) { F.cmds.push({ t: 'len', li: F.labels.length, a, b, label, side: opt.side, away: opt.away, color: opt.color || (opt.ans ? FC.ask : FC.text) }); lab(label, 'len'); } if (v !== undefined) F.claims.push({ k: 'len', p: [a, b], v, ans: !!opt.ans, mul: opt.mul || 1, av: opt.av, lab: label || '', g: opt.g || 0 }); return F; };
  /** ベクトルの矢印（a から b へ。先に三角の矢じり）。v2.3 で追加 */
  F.vec = (a, b, st) => { F.cmds.push({ t: 'vec', a, b, st }); return F; };
  F.ticks = (a, b, n = 1) => { F.cmds.push({ t: 'tick', a, b, n }); return F; };
  F.arrows = (a, b, n = 1) => { F.cmds.push({ t: 'arw', a, b, n }); return F; };
  F.text = (x, y, s, color, size) => { F.cmds.push({ t: 'txt', x, y, s, color, size }); lab(s, 'txt'); return F; };
  F.claim = c => { F.claims.push(c); return F; };
  F.svg = () => {
    const xs = [], ys = [];
    for (const [x, y] of Object.values(F.pts).concat(F.ext)) { xs.push(x); ys.push(y); }
    for (const c of F.cmds) if (c.t === 'txt') { xs.push(c.x); ys.push(c.y); }
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    const pad = F.pad, W = F.W, Hmax = F.H;
    const s = Math.min((W - 2 * pad) / Math.max(maxx - minx, 1e-9), (Hmax - 2 * pad) / Math.max(maxy - miny, 1e-9));
    const H = Math.min(Hmax, (maxy - miny) * s + 2 * pad);
    const ox = (W - (maxx - minx) * s) / 2;
    const T = ([x, y]) => [ox + (x - minx) * s, pad + (maxy - y) * s];
    const cen = (() => { const v = Object.values(F.pts); return T([v.reduce((p, q) => p + q[0], 0) / v.length, v.reduce((p, q) => p + q[1], 0) / v.length]); })();
    const P = n => T(F.pts[n]);
    const stroke = st => st === 'dash' ? `stroke="${FC.aux}" stroke-width="1.6" stroke-dasharray="5 4"` : st === 'hl' ? `stroke="${FC.hl}" stroke-width="3"` : st === 'thin' ? `stroke="${FC.aux}" stroke-width="1.4"` : `stroke="${FC.line}" stroke-width="2"`;
    const text = (x, y, s2, color = FC.text, size = 14, anchor = 'middle') => `<text x="${fx(x)}" y="${fx(y)}" fill="${color}" font-size="${size}" font-weight="700" text-anchor="${anchor}" dominant-baseline="middle">${s2}</text>`;
    // 線・円・弧は折れ線（lines）にして、文字を置く場所えらびに使う
    const segs = [], arcs = [], lines = [], arcPts = (x, y, rx, ry, a0, a1, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [x + rx * Math.cos(t), y - ry * Math.sin(t)]; });
    let out = '';
    const labs = [];   // 置き場所を決める文字 { s, color, size, cands:[[x,y],…], pri }
    for (const c of F.cmds) {
      if (c.t === 'seg') { const [x1, y1] = P(c.a), [x2, y2] = P(c.b); lines.push([[x1, y1], [x2, y2]]); segs.push([[x1, y1], [x2, y2]]); out += `<line x1="${fx(x1)}" y1="${fx(y1)}" x2="${fx(x2)}" y2="${fx(y2)}" ${stroke(c.st)} stroke-linecap="round"/>`; }
      else if (c.t === 'ray') { const [x1, y1] = P(c.a), [x2, y2] = P(c.b), dx = x2 - x1, dy = y2 - y1; const a = [x1 - dx * c.k1, y1 - dy * c.k1], b = [x2 + dx * c.k2, y2 + dy * c.k2]; lines.push([a, b]); segs.push([a, b]); out += `<line x1="${fx(a[0])}" y1="${fx(a[1])}" x2="${fx(b[0])}" y2="${fx(b[1])}" ${stroke(c.st)}/>`; }
      else if (c.t === 'fill') out += `<polygon points="${c.ns.map(n => P(n).map(fx).join(',')).join(' ')}" fill="${c.color || FC.fill}" stroke="none"/>`;
      else if (c.t === 'circ') { const [x, y] = P(c.c); lines.push(arcPts(x, y, c.r * s, c.r * s, 0, 2 * Math.PI, 48)); out += `<circle cx="${fx(x)}" cy="${fx(y)}" r="${fx(c.r * s)}" fill="none" ${stroke(c.st)}/>`; }
      else if (c.t === 'ell') { const [x, y] = P(c.c), rx = c.rx * s, ry = c.ry * s; if (c.half) { const top = c.half === 'back'; lines.push(arcPts(x, y, rx, ry, 0, top ? Math.PI : -Math.PI, 24)); out += `<path d="M${fx(x - rx)},${fx(y)} A${fx(rx)},${fx(ry)} 0 0,${top ? 1 : 0} ${fx(x + rx)},${fx(y)}" fill="none" ${stroke(top ? 'dash' : c.st)}/>`; } else { lines.push(arcPts(x, y, rx, ry, 0, 2 * Math.PI, 48)); out += `<ellipse cx="${fx(x)}" cy="${fx(y)}" rx="${fx(rx)}" ry="${fx(ry)}" fill="none" ${stroke(c.st)}/>`; } }
      else if (c.t === 'sector') { const [x, y] = P(c.c), r = c.r * s; const pt = a => [x + r * Math.cos(d2r(a)), y - r * Math.sin(d2r(a))]; const [sx, sy] = pt(c.a0), [ex, ey] = pt(c.a1); const sweep = (c.a1 - c.a0 + 360) % 360, big = sweep > 180 ? 1 : 0; lines.push([[x, y], [sx, sy]], [[x, y], [ex, ey]], arcPts(x, y, r, r, d2r(c.a0), d2r(c.a0 + sweep), 32)); out += `<path d="M${fx(x)},${fx(y)} L${fx(sx)},${fx(sy)} A${fx(r)},${fx(r)} 0 ${big},0 ${fx(ex)},${fx(ey)} Z" fill="${FC.fill}" ${stroke(c.st)}/>`; }
      else if (c.t === 'ang') {
        const [ox2, oy2] = P(c.o), [ax, ay] = P(c.a), [bx, by] = P(c.b);
        let ta = Math.atan2(-(ay - oy2), ax - ox2), tb = Math.atan2(-(by - oy2), bx - ox2);   // 数学の向き
        let sw = tb - ta; while (sw <= -Math.PI) sw += 2 * Math.PI; while (sw > Math.PI) sw -= 2 * Math.PI;   // 小さいほう（−π〜π）
        if (c.reflex) sw = sw > 0 ? sw - 2 * Math.PI : sw + 2 * Math.PI;
        const deg2 = Math.abs(sw) * 180 / Math.PI;
        const r = c.r || (deg2 < 35 ? 30 : deg2 > 150 ? 16 : 20);
        const pts = arcPts(ox2, oy2, r, r, ta, ta + sw, 24); lines.push(pts); arcs.push({ o: [ox2, oy2], ta, sw, pts });
        out += `<path d="${pts.map((q, i) => (i ? 'L' : 'M') + fx(q[0]) + ',' + fx(q[1])).join('')}" fill="none" stroke="${c.color}" stroke-width="2.5"/>`;
        if (c.label) {
          const tm = ta + sw / 2, rl = r + (deg2 < 35 ? 16 : 14), cands = [];
          for (const dr of [0, 7, 14, 22, 30]) for (const dt of [0, 0.18, -0.18, 0.34, -0.34]) cands.push([ox2 + (rl + dr) * Math.cos(tm + sw * dt), oy2 - (rl + dr) * Math.sin(tm + sw * dt)]);
          labs.push({ s: c.label, color: c.color, size: 14, cands, pri: 2, arc: arcs.length - 1, li: c.li });
        }
      }
      else if (c.t === 'rt') { const [ox2, oy2] = P(c.o), [ax, ay] = P(c.a), [bx, by] = P(c.b); const ua = [(ax - ox2), (ay - oy2)], ub = [(bx - ox2), (by - oy2)]; const la = Math.hypot(...ua), lb = Math.hypot(...ub), k = 11; const p1 = [ox2 + ua[0] / la * k, oy2 + ua[1] / la * k], p3 = [ox2 + ub[0] / lb * k, oy2 + ub[1] / lb * k], p2 = [p1[0] + ub[0] / lb * k, p1[1] + ub[1] / lb * k]; lines.push([p1, p2, p3]); out += `<path d="M${fx(p1[0])},${fx(p1[1])} L${fx(p2[0])},${fx(p2[1])} L${fx(p3[0])},${fx(p3[1])}" fill="none" stroke="${FC.aux}" stroke-width="1.6"/>`; }
      else if (c.t === 'len') {
        const [x1, y1] = P(c.a), [x2, y2] = P(c.b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, L = Math.hypot(x2 - x1, y2 - y1) || 1;
        const nx = -(y2 - y1) / L, ny = (x2 - x1) / L, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
        // 文字は図形の外側へ：近くの点（線分の両端以外の2点）の平均から遠い側
        const near2 = Object.keys(F.pts).filter(n => n !== c.a && n !== c.b).map(n => P(n)).sort((p1, p2) => Math.hypot(p1[0] - mx, p1[1] - my) - Math.hypot(p2[0] - mx, p2[1] - my)).slice(0, 2);
        const lc = c.away ? P(c.away) : near2.length ? [near2.reduce((t, q) => t + q[0], 0) / near2.length, near2.reduce((t, q) => t + q[1], 0) / near2.length] : cen;
        // 外側（近くの点から遠い側）はいつも図から決める（side の指定は使わない：向きを取りちがえやすいため）
        const sd = ((mx + nx - lc[0]) ** 2 + (my + ny - lc[1]) ** 2) > ((mx - nx - lc[0]) ** 2 + (my - ny - lc[1]) ** 2) ? 1 : -1;
        const tw = textW(c.label, 13), off = 9 + Math.abs(nx) * tw / 2 + Math.abs(ny) * 7.2, cands = [];
        for (const d of [sd, -sd]) for (const e of [0, 7, 14, 24, 36, 50]) for (const t of [0, 0.22, -0.22, 0.34, -0.34, 0.42, -0.42]) cands.push([mx + ux * L * t + nx * d * (off + e), my + uy * L * t + ny * d * (off + e), d === sd ? 0 : 1]);
        labs.push({ s: c.label, color: c.color, size: 13, cands, pri: 3, own: [[x1, y1], [x2, y2]], li: c.li });
      }
      else if (c.t === 'vec') {
        const [x1, y1] = P(c.a), [x2, y2] = P(c.b), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, k = Math.min(11, L * 0.35);
        const bx = x2 - ux * k, by = y2 - uy * k, h1 = [bx - uy * k * 0.45, by + ux * k * 0.45], h2 = [bx + uy * k * 0.45, by - ux * k * 0.45];
        const col = c.st === 'hl' ? FC.hl : c.st === 'ask' ? FC.ask : c.st === 'given' ? FC.given : c.st === 'thin' ? FC.aux : FC.line;
        lines.push([[x1, y1], [x2, y2]], [h1, [x2, y2], h2]); segs.push([[x1, y1], [x2, y2]]);
        out += `<line x1="${fx(x1)}" y1="${fx(y1)}" x2="${fx(bx)}" y2="${fx(by)}" stroke="${col}" stroke-width="${c.st === 'thin' ? 1.4 : 2.2}" stroke-linecap="round"/><polygon points="${fx(x2)},${fx(y2)} ${fx(h1[0])},${fx(h1[1])} ${fx(h2[0])},${fx(h2[1])}" fill="${col}"/>`;
      }
      else if (c.t === 'tick' || c.t === 'arw') {
        const [x1, y1] = P(c.a), [x2, y2] = P(c.b), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
        for (let i = 0; i < c.n; i++) {
          const off = (i - (c.n - 1) / 2) * 6, mx = (x1 + x2) / 2 + ux * off, my = (y1 + y2) / 2 + uy * off;
          if (c.t === 'tick') out += `<line x1="${fx(mx + nx * 6)}" y1="${fx(my + ny * 6)}" x2="${fx(mx - nx * 6)}" y2="${fx(my - ny * 6)}" stroke="${FC.line}" stroke-width="1.8"/>`;
          else out += `<path d="M${fx(mx - ux * 5 + nx * 5)},${fx(my - uy * 5 + ny * 5)} L${fx(mx + ux * 2)},${fx(my + uy * 2)} L${fx(mx - ux * 5 - nx * 5)},${fx(my - uy * 5 - ny * 5)}" fill="none" stroke="${FC.line}" stroke-width="1.8"/>`;
        }
      }
      else if (c.t === 'txt') { const [x, y] = T([c.x, c.y]); labs.push({ s: c.s, color: c.color || FC.text, size: c.size || 13, cands: [[0, 0], [12, 0], [-12, 0], [0, -12], [0, 12], [12, -12], [-12, -12], [12, 12], [-12, 12]].map(([dx, dy]) => [x + dx, y + dy]), pri: 0 }); }
    }
    // 点の印と名前（A・B…）。名前は図の外側を向く方向から、空いている所をえらぶ
    const dots = [];
    for (const c of F.cmds) if (c.t === 'pl') {
      const [x, y] = P(c.n); let dx, dy;
      if (c.dir) { const a = d2r(c.dir); dx = Math.cos(a); dy = -Math.sin(a); } else { dx = x - cen[0]; dy = y - cen[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; if (!Math.hypot(x - cen[0], y - cen[1])) { dx = 0; dy = 1; } }
      dots.push([x, y]);
      const a0 = Math.atan2(dy, dx), cands = [];
      for (const r of [13, 18, 24]) for (const da of [0, 30, -30, 60, -60, 90, -90, 125, -125, 180]) cands.push([x + r * Math.cos(a0 + d2r(da)), y + r * Math.sin(a0 + d2r(da))]);
      labs.push({ s: c.n, color: FC.text, size: 14, cands, pri: 1, dot: dots.length - 1 });
    }
    // 文字の置き場所：ほかの文字・点と重ならない所を優先（線にかかる所はなるべく避ける）
    const placed = [], texts = [];
    const hitsLine = (b, l) => { for (let i = 0; i + 1 < l.length; i++) if (segBox(l[i], l[i + 1], b)) return true; return false; };
    for (const L of labs.slice().sort((a, b) => a.pri - b.pri)) {
      let best = null;
      L.cands.forEach(([x, y, wrong], i) => {
        const b = textBox(x, y, L.s, L.size, 'middle'); let pen = i * 0.1;
        if (wrong) pen += 200;   // 長さの文字は、図形の外側（その辺の、図形と反対の側）に置く
        const amb = labelAmbig(L, [x, y], b, segs, arcs); if (amb) pen += 500;   // ほかの辺・角の文字に見える所には置かない   // 前の候補ほど少し優先（線にかかる 20 よりずっと小さく）
        const bm = [b[0] - 2, b[1] - 1.5, b[2] + 2, b[3] + 1.5];   // 文字どうしは少しすき間をあける
        for (const q of placed) if (boxHit(bm, q)) pen += 1000;
        dots.forEach((d, j) => { if (j !== L.dot && dotHit(b, d)) pen += 1000; });
        for (const l of lines) if (hitsLine(b, l)) pen += 20;
        if (!best || pen < best.pen) best = { x, y, b, pen, amb };
      });
      placed.push(best.b); texts.push(text(best.x, best.y, L.s, L.color, L.size)); if (best.amb) F.ambig = true;
      if (L.li !== undefined && F.labels[L.li]) Object.assign(F.labels[L.li], { at: [best.x, best.y], own: L.own, arc: L.arc });
    }
    for (const [x, y] of dots) out += `<circle cx="${fx(x)}" cy="${fx(y)}" r="2.6" fill="${FC.text}"/>`;
    out += texts.join('');
    // 枠：文字が枠からはみ出さないように広げる
    let vx0 = 0, vy0 = 0, vx1 = W, vy1 = H;
    const grow = (x0, y0, x1, y1) => { vx0 = Math.min(vx0, x0 - 4); vy0 = Math.min(vy0, y0 - 4); vx1 = Math.max(vx1, x1 + 4); vy1 = Math.max(vy1, y1 + 4); };
    for (const b of placed) grow(...b);
    for (const l of lines) for (const [x, y] of l) grow(x, y, x, y);
    const vw = vx1 - vx0, vh = vy1 - vy0;
    F.geo = { segs, arcs: arcs.map(a => ({ o: a.o, ta: a.ta, sw: a.sw, pts: a.pts })) };
    return `<svg viewBox="${fx(vx0)} ${fx(vy0)} ${fx(vw)} ${fx(vh)}" width="100%" style="max-width:${Math.round(vw + 40)}px" role="img" aria-label="${F.aria}">${out}</svg>`;
  };
  F.done = () => { const svg = F.svg(); return { svg, data: { pts: F.pts, claims: F.claims, labels: F.labels, geo: F.geo, ambig: !!F.ambig } }; };
  return F;
}
const add2 = (p, q) => [p[0] + q[0], p[1] + q[1]];
const mul2 = (p, k) => [p[0] * k, p[1] * k];
const lerp2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const pol = (r, a) => [r * Math.cos(d2r(a)), r * Math.sin(d2r(a))];
/** 2直線 p1p2 と p3p4 の交点 */
function meet(p1, p2, p3, p4) { const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]); const a = p1[0] * p2[1] - p1[1] * p2[0], b = p3[0] * p4[1] - p3[1] * p4[0]; return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b) / d, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b) / d]; }
/** 3辺の長さから三角形の点（B を原点、C を x 軸上） */
function triSSS(a, b, c) { const x = (c * c + a * a - b * b) / (2 * a); return { B: [0, 0], C: [a, 0], A: [x, Math.sqrt(Math.max(c * c - x * x, 0))] }; }
/** 角 B，角 C から三角形（BC = 1） */
function triASA(B, C) { const A = 180 - B - C; const c = Math.sin(d2r(C)) / Math.sin(d2r(A)); return { B: [0, 0], C: [1, 0], A: pol(c, B) }; }

// ---- 線分図（ヒント用）：横向きの帯。長さは数に比例させる（検算テストが比を確かめる） ----
//  rows: [{ label, segs: [{ v, text, color, dash }] }]   braces: [{ row, from, to, text, below }]（from/to は数の位置）
function Bars(rows, o = {}) {
  const W = 300, left = o.left || 74, right = 14, rowH = o.rowH || 46, top = 26;
  const max = Math.max(...rows.map(r => (r.start || 0) + r.segs.reduce((a, s) => a + s.v, 0)), ...(o.braces || []).map(b => b.to));
  const k = (W - left - right) / max;
  const claims = [], labels = [], labs = [];
  let out = '';
  const text = (x, y, s, color = FC.text, size = 12, anchor = 'middle') => `<text x="${fx(x)}" y="${fx(y)}" fill="${color}" font-size="${size}" font-weight="700" text-anchor="${anchor}" dominant-baseline="middle">${s}</text>`;
  const lastBelow = (o.braces || []).some(b => b.below && b.row === rows.length - 1);
  rows.forEach((r, i) => {
    const y = top + i * rowH; let x = left + (r.start || 0) * k;
    labs.push({ s: r.label, size: 12, anchor: 'end', color: FC.text, cands: [[left - 8, y + 9]], pri: 0 }); labels.push({ text: r.label, kind: 'row' });
    for (const s of r.segs) {
      const w = s.v * k, col = s.color || FC.ask;
      out += `<rect x="${fx(x)}" y="${y}" width="${fx(Math.max(w, 1))}" height="18" rx="3" fill="${s.dash ? 'none' : col}" fill-opacity="${s.dash ? 0 : 0.28}" stroke="${col}" stroke-width="1.6" ${s.dash ? 'stroke-dasharray="4 3"' : ''}/>`;
      if (s.text) {   // 帯の中に入らないときは、帯の上（または下）に出す
        const tw = textW(s.text, 11), cx = x + w / 2, cl = Math.max(left + tw / 2, Math.min(W - right - tw / 2, cx)), cands = [];
        if (w >= tw + 4) cands.push([cx, y + 9]);
        cands.push([cl, y - 7], [cl, y + 26]);
        labs.push({ s: s.text, size: 11, anchor: 'middle', color: FC.text, cands, pri: 1 }); labels.push({ text: s.text, kind: 'seg' });
      }
      claims.push({ k: 'bar', row: i, x0: x, w, v: s.v });
      x += w;
    }
  });
  for (const b of o.braces || []) {
    const y = top + b.row * rowH + (b.below ? 24 : -6), x0 = left + b.from * k, x1 = left + b.to * k, d = b.below ? 1 : -1;
    out += `<path d="M${fx(x0)},${fx(y)} L${fx(x0)},${fx(y + 5 * d)} L${fx(x1)},${fx(y + 5 * d)} L${fx(x1)},${fx(y)}" fill="none" stroke="${FC.aux}" stroke-width="1.4"/>`;
    const tw = textW(b.text, 11), cx = (x0 + x1) / 2, cl = Math.max(tw / 2 + 2, Math.min(W - tw / 2 - 2, cx));
    labs.push({ s: b.text, size: 11, anchor: 'middle', color: b.color || FC.given, cands: [[cl, y + 13 * d], [cl, y + 22 * d]], pri: 2 });
    labels.push({ text: b.text, kind: 'brace' }); claims.push({ k: 'brace', x0, w: x1 - x0, v: b.to - b.from });
  }
  const placed = [];
  for (const L of labs.sort((a, b) => a.pri - b.pri)) {
    let best = null;
    L.cands.forEach(([x, y], i) => { const bx = textBox(x, y, L.s, L.size, L.anchor); let pen = i; for (const q of placed) if (boxHit(bx, q)) pen += 1000; if (!best || pen < best.pen) best = { x, y, bx, pen }; });
    placed.push(best.bx); out += text(best.x, best.y, L.s, L.color, L.size, L.anchor);
  }
  const H0 = top + rows.length * rowH + (lastBelow ? 14 : 0);
  let vx0 = 0, vy0 = 0, vx1 = W, vy1 = H0;
  for (const bx of placed) { vx0 = Math.min(vx0, bx[0] - 3); vy0 = Math.min(vy0, bx[1] - 3); vx1 = Math.max(vx1, bx[2] + 3); vy1 = Math.max(vy1, bx[3] + 3); }
  return { svg: `<svg viewBox="${fx(vx0)} ${fx(vy0)} ${fx(vx1 - vx0)} ${fx(vy1 - vy0)}" width="100%" style="max-width:${Math.round(vx1 - vx0 + 40)}px" role="img" aria-label="線分図">${out}</svg>`, data: { bars: claims, labels } };
}
/** 表（ヒント用）。head：見出し行、rows：行。セルは HTML */
function htable(head, rows) { return `<table class="htable">${head ? `<tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map((c, i) => i === 0 && head ? `<th>${c}</th>` : `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`; }
// ---- 途中式の小物 ----
const termsOf = p => p.terms().map(t => new P([[P.k(t.e), t.v]]));
/** 多項式の列を符号つきでつなぐ（3x − 2 + 5x …） */
function sumH(list) { list = list.filter(q => !q.isZero()); let s = ''; list.forEach((q, i) => { const h = q.html(); if (i === 0) s = h; else s += h.startsWith(MINUS) ? ` ${MINUS} ${h.slice(1)}` : ` + ${h}`; }); return s || '0'; }
const eqs = (...xs) => xs.map((x, i) => (i ? '= ' : '') + x);   // ["式", "= 式", …]
const pn = v => v < 0 ? `(${MINUS}${-v})` : String(v);           // 負の数は括弧つき
const cpre = n => n === 1 ? '' : n === -1 ? MINUS : nstr(n);       // 係数（1 は書かない）
/** 1次方程式 Lp = Rp（x の1次式）の解き方の途中式 */
function solveLin(Lp, Rp, v = 'x') {
  const a = Lp.coef(v), b = Lp.coef(null), c = Rp.coef(v), d = Rp.coef(null), k = a.sub(c), m = d.sub(b);
  const out = [];
  if (c.n !== 0 || b.n !== 0) out.push(`${sumH([P.v(v, a), P.v(v, c.neg())])} = ${sumH([P.c(d), P.c(b.neg())])}　（移項）`);
  out.push(`${P.v(v, k).html()} = ${fh(m)}`);
  if (!(k.n === 1 && k.d === 1)) out.push(`<i>${v}</i> = ${fh(m)} ÷ ${par(k)} = ${fh(m.div(k))}`);
  return out;
}
/** 連立方程式 ax+by=r1，cx+dy=r2（整数）を加減法で解く途中式 */
function elim(a, b, r1, c, d, r2, nx = '<i>x</i>', ny = '<i>y</i>') {
  const L = lcm(Math.abs(b), Math.abs(d)), m1 = L / b, m2 = L / d;
  const line = (p, q, r) => `${sumH([P.v('x', p), P.v('y', q)])} = ${nstr(r)}`.replace(/<i>x<\/i>/g, nx).replace(/<i>y<\/i>/g, ny);
  const out = [];
  if (m1 !== 1) out.push(`① × ${par(m1)}：${line(a * m1, b * m1, r1 * m1)}`);
  if (m2 !== 1) out.push(`② × ${par(m2)}：${line(c * m2, d * m2, r2 * m2)}`);
  const kx = a * m1 - c * m2, kr = r1 * m1 - r2 * m2, X = F_(kr, kx);
  out.push(`引いて ${ny} を消す：${P.v('x', kx).html().replace('<i>x</i>', nx)} = ${nstr(kr)}`);
  out.push(`${nx} = ${fh(X)}`);
  const Y = F_(r1).sub(F_(a).mul(X)).div(F_(b));
  out.push(`①に代入：${a === 1 ? par(X) : a === -1 ? MINUS + par(X) : nstr(a) + ' × ' + par(X)} + ${cpre(b) === '' ? '' : cpre(b) === MINUS ? MINUS : nstr(b) + ' × '}${ny} = ${nstr(r1)}　→　${ny} = ${fh(Y)}`);
  return out;
}
/** 式に数を代入したところ（3 × (−2)<sup>2</sup> − (−2) + 5 など） */
function subst(f, env) {
  return f.terms().map((t, i) => {
    const fac = []; t.e.forEach((e, j) => { if (e) { const v = env[VARS[j]]; fac.push(e > 1 ? `(${fh(v)})<sup>${e}</sup>` : par(v)); } });
    const a = t.v.abs(), body = fac.length ? ((a.n === 1 && a.d === 1) ? '' : fh(a) + ' × ') + fac.join(' × ') : fh(a);
    return (i === 0 ? (t.v.isNeg() ? MINUS : '') : (t.v.isNeg() ? ` ${MINUS} ` : ' + ')) + body;
  }).join('');
}

// ---- 節の一覧（生成器） ----
const SEC = {};        // id → { gens: [関数], label }
const OUT = {};        // id → 対象外の理由
function gen(id, ...fns) { SEC[id] = { gens: fns }; }
function out(id, why) { OUT[id] = why; }

// ======== 体系数学1 代数編 ========
// 第1章は v1 の生成器（u1〜u4）をそのまま使う
const lv12 = u => [() => genProblem(u, 1), () => genProblem(u, 2), () => genProblem(u, 2)];
gen('T1A-1-1', ...lv12('u1'));
gen('T1A-1-2', ...lv12('u2'));
gen('T1A-1-3', ...lv12('u3'));
gen('T1A-1-4', ...lv12('u4'));

// --- 文字式の表し方 ---
gen('T1A-2-1',
  () => {   // a×b×(−3) など
    const n = nz(-9, 9), v = pickN(['a', 'b', 'x', 'y'], 2).sort((p, q) => VARS.indexOf(p) - VARS.indexOf(q));
    const right = P.v(v[0], n).mul(P.v(v[1]));
    const expr = `<i>${v[1]}</i> × ${par(n)} × <i>${v[0]}</i>`;
    return qChoice('次の式を、×の記号を使わずに表しなさい。', polyOpt(right),
      [P.v(v[0], -n).mul(P.v(v[1])), P.v(v[0]).mul(P.v(v[1])).add(P.c(n)), P.v(v[0], n).add(P.v(v[1])), P.v(v[0], n, 2)].map(polyOpt),
      { expr, idea: '数を前に、文字はアルファベット順に並べて、× をはぶく。', steps: [`${expr} = ${par(n)} × <i>${v[0]}</i> × <i>${v[1]}</i>`, `= ${right.html()}`], verifyOpt: o => !!o.poly && o.poly.eq(right) });
  },
  () => {   // x×x×x → x³, a÷b
    const t = ri(1, 2);
    if (t === 1) {
      const n = ri(2, 4), c = nz(-5, 5);
      const right = P.v('x', c, n);
      const expr = `${Array(n).fill('x').join(' × ')} × ${par(c)}`;
      return qChoice('次の式を、×の記号を使わずに表しなさい。', polyOpt(right),
        [P.v('x', c * n), P.v('x', -c, n), P.v('x', c, n + 1), P.v('x', c, n - 1)].map(polyOpt), { expr, idea: '同じ文字の積は、掛けた個数を指数にして表す。', steps: [`数 ${par(c)} を前に出す`, `<i>x</i> を ${n} 個掛ける → <i>x</i><sup>${n}</sup>`, `= ${right.html()}`], verifyOpt: o => o.poly.eq(right) });
    }
    const a = ri(2, 9);
    const right = txtOpt(`${fracHTML('<i>x</i>', a)}`);
    return qChoice('次の式を、÷の記号を使わずに表しなさい。', right,
      [txtOpt(`${fracHTML(a, '<i>x</i>')}`), txtOpt(`${a}<i>x</i>`), txtOpt(`<i>x</i> − ${a}`), txtOpt(`${fracHTML(1, a * 2)}<i>x</i>`)],
      { expr: `<i>x</i> ÷ ${a}`, idea: '÷ は分数の形にする。わる数が分母。', steps: [`<i>x</i> ÷ ${a} = ${fracHTML('<i>x</i>', a)}`], verifyOpt: o => o.key === right.key });
  },
  () => {   // 代金を文字式で（50円のものを a 個と…）
    const p = pick([30, 50, 80, 120, 150]), q = pick([100, 200, 500, 1000]);
    const items = pick(['薬草', 'スライムのぬいぐるみ', 'ボカロのCD', '星のシール']);
    const right = P.c(q).sub(P.v('a', p));
    return qChoice(`1個 ${p} 円の${items}を <i>a</i> 個買って、${q} 円出したときのおつりを表す式はどれですか。`, polyOpt(right),
      [P.c(q).add(P.v('a', p)), P.v('a', p).sub(P.c(q)), P.c(q - p).sub(P.v('a')), P.v('a', q).sub(P.c(p))].map(polyOpt),
      { idea: 'おつり ＝ 出したお金 − 代金。代金 ＝ 1個の値段 × 個数。', steps: [`代金：${p} × <i>a</i> = ${p}<i>a</i>（円）`, `おつり：${q} ${MINUS} ${p}<i>a</i>（円）`], verifyOpt: o => o.poly.eq(right) });
  });

// --- 多項式の計算（同類項・かっこ）---
function linPoly2() { return P.v('x', nz(-9, 9)).add(P.v('y', nz(-9, 9))); }
gen('T1A-2-2',
  () => {   // (ax+b) − (cx+d)
    const a = nz(-9, 9), b = nz(-9, 9), c = nz(-9, 9), d = nz(-9, 9);
    const A = P.lin(a, b), Bp = P.lin(c, d);
    const right = A.sub(Bp);
    const expr = `(${A.html()}) ${MINUS} (${Bp.html()})`;
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [A.add(Bp), P.lin(a - c, b + d), P.lin(a + c, b - d), P.lin(a - c, d - b)].map(polyOpt),
      { expr, idea: '引く式は、括弧を外すと各項の符号が変わる。そのあと同類項をまとめる。', steps: eqs(expr, sumH([...termsOf(A), ...termsOf(Bp.neg())]), sumH([P.v('x', a), P.v('x', -c), P.c(b), P.c(-d)]), right.html()), verifyOpt: o => sameByEval(e => o.poly.eval(e), e => A.eval(e).sub(Bp.eval(e))) && o.poly.eq(right) });
  },
  () => {   // k(ax+by) + m(cx+dy)
    const k = nz(-4, 5), m = nz(-4, 5), A = linPoly2(), Bp = linPoly2();
    const right = A.scale(k).add(Bp.scale(m));
    if (right.m.size < 2) return null;
    const expr = `${k === 1 ? '' : k === -1 ? MINUS : nstr(k)}(${A.html()}) ${m < 0 ? MINUS : '+'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}(${Bp.html()})`;
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [A.scale(k).add(Bp.scale(-m)), A.scale(k).add(Bp), A.add(Bp.scale(m)), A.scale(k).add(Bp.scale(m)).add(P.v('y', 2 * sgn()))].map(polyOpt),
      { expr, idea: '分配法則で括弧を外し、x どうし・y どうしをまとめる。', steps: eqs(expr, sumH([...termsOf(A.scale(k)), ...termsOf(Bp.scale(m))]), sumH([P.v('x', A.coef('x').mul(F_(k))), P.v('x', Bp.coef('x').mul(F_(m))), P.v('y', A.coef('y').mul(F_(k))), P.v('y', Bp.coef('y').mul(F_(m)))]), right.html()), verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(F_(k)).add(Bp.eval(e).mul(F_(m)))) });
  },
  () => {   // 分数の式  (x+a)/p − (x−b)/q
    const p = pick([2, 3, 4]), q = pick([2, 3, 4, 6].filter(z => z !== p)), a = nz(-5, 5), b = nz(-5, 5);
    const A = P.lin(1, a), Bp = P.lin(1, b);
    const right = A.scale(F_(1, p)).sub(Bp.scale(F_(1, q)));
    const expr = `${fracHTML(A.html(), p)} ${MINUS} ${fracHTML(Bp.html(), q)}`;
    const L = lcm(p, q);
    const rightTxt = right; // 分数の係数で表示
    return qChoice('次の計算をしなさい。', polyOpt(rightTxt),
      [A.scale(F_(1, p)).add(Bp.scale(F_(1, q))), A.sub(Bp).scale(F_(1, L)), A.scale(F_(1, p)).sub(P.lin(1, -b).scale(F_(1, q))), A.scale(F_(q, L)).sub(Bp.scale(F_(1, L)))].map(polyOpt),
      { expr, idea: `分母を ${L} にそろえる（通分）。引く式の分子には括弧をつけてから計算する。`, steps: eqs(expr, fracHTML(`${cpre(L / p)}(${A.html()}) ${MINUS} ${cpre(L / q)}(${Bp.html()})`, L), fracHTML(sumH([...termsOf(A.scale(L / p)), ...termsOf(Bp.scale(-L / q))]), L), fracHTML(A.scale(L / p).sub(Bp.scale(L / q)).html(), L), right.html()), verifyOpt: o => o.poly.eq(right) });
  });

// --- 単項式の乗法と除法 ---
gen('T1A-2-3',
  () => {   // (ax^m y)(bx y^n)
    const a = nz(-6, 6), b = nz(-6, 6);
    const A = P.v('x', a, ri(1, 2)).mul(P.v('y', 1, ri(0, 1) || 1)), Bp = P.v('x', b, 1).mul(P.v('y', 1, ri(1, 2)));
    const right = A.mul(Bp);
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [A.mul(Bp).scale(-1), A.add(Bp), P.v('x', a * b, 1).mul(P.v('y')), A.mul(Bp).mul(P.v('x'))].map(polyOpt),
      { expr: `${A.html()} × ${Bp.terms()[0].v.isNeg() ? '(' + Bp.html() + ')' : Bp.html()}`, idea: '係数どうし、文字どうしを掛ける。同じ文字は指数を足す。', steps: [`係数：${par(a)} × ${par(b)} = ${nstr(a * b)}`, `文字：同じ文字は指数を足す`, `= ${right.html()}`], verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(Bp.eval(e))) });
  },
  () => {   // ax^2y ÷ bx
    const b = nz(-5, 5), k = nz(-6, 6), a = b * k;
    const A = P.v('x', a, 2).mul(P.v('y')), D = P.v('x', b);
    const right = P.v('x', k).mul(P.v('y'));
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [P.v('x', -k).mul(P.v('y')), P.v('x', k, 2).mul(P.v('y')), P.v('y', k), P.v('x', a * b).mul(P.v('y'))].map(polyOpt),
      { expr: `${A.html()} ÷ ${b < 0 ? '(' + D.html() + ')' : D.html()}`, idea: '割り算は分数の形にして、係数どうし・文字どうしで約分する。', steps: eqs(fracHTML(A.html(), D.html()), `${fh(F_(a, b))}<i>xy</i>`.replace(/^1<i>/, '<i>').replace(/^−1<i>/, MINUS + '<i>'), right.html()).slice(0, 1).concat([`係数：${nstr(a)} ÷ ${par(b)} = ${nstr(k)}、文字：<i>x</i><sup>2</sup><i>y</i> ÷ <i>x</i> = <i>xy</i>`, `= ${right.html()}`]), verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e).mul(D.eval(e)), e => A.eval(e)) });
  },
  () => {   // (−ax)^2
    const a = sgn() * ri(2, 5);
    const A = P.v('x', a);
    const right = A.mul(A);
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [P.v('x', -a * a, 2), P.v('x', 2 * a, 2), P.v('x', a, 2), P.v('x', 2 * a)].map(polyOpt),
      { expr: `(${A.html()})<sup>2</sup>`, idea: '括弧の中を2回掛ける。係数も2乗する（負の数の2乗は正）。', steps: eqs(`(${A.html()}) × (${A.html()})`, `${par(a)}<sup>2</sup> × <i>x</i><sup>2</sup>`, right.html()), verifyOpt: o => o.poly.eq(right) });
  });

// --- 式の値 ---
gen('T1A-2-4',
  () => {
    const x = nz(-5, 5), a = nz(-4, 4), b = ri(-9, 9);
    const f = P.v('x', a, 2).add(P.v('x', nz(-5, 5))).add(P.c(b));
    const ans = f.eval({ x: F_(x) });
    return qNum(`<i>x</i> = ${nstr(x)} のとき、次の式の値を求めなさい。`, ans, { expr: f.html(),
      idea: 'x に数を代入する。負の数は括弧をつけて代入する。', steps: eqs(subst(f, { x: F_(x) }), sumH(f.terms().map(t => P.c(t.v.mul(F_(Math.pow(x, t.e[2])))))), fh(ans)), verify: v => v.eq([...f.m].reduce((s, [k, c]) => { const e = Number(k.split(',')[2]); return s.add(c.mul(F_(Math.pow(x, e)))); }, F_(0))) });
  },
  () => {
    const x = nz(-4, 4), y = nz(-4, 4);
    const f = P.v('x', nz(-5, 5)).add(P.v('y', nz(-5, 5)));
    const g = P.v('x', nz(-3, 3)).sub(P.v('y', nz(-3, 3)));
    const ans = f.scale(2).sub(g).eval({ x: F_(x), y: F_(y) });
    return qNum(`<i>x</i> = ${nstr(x)}，<i>y</i> = ${nstr(y)} のとき、2(${f.html()}) ${MINUS} (${g.html()}) の値を求めなさい。`, ans,
      { idea: '先に式を簡単にしてから代入すると、計算が楽になる。', steps: [`2(${f.html()}) ${MINUS} (${g.html()}) = ${f.scale(2).sub(g).html()}`, `代入：${subst(f.scale(2).sub(g), { x: F_(x), y: F_(y) })}`, `= ${fh(ans)}`], verify: v => v.eq(f.eval({ x: F_(x), y: F_(y) }).mul(F_(2)).sub(g.eval({ x: F_(x), y: F_(y) }))) });
  });

// --- 文字式の利用（等式の変形・整数の表し方）---
gen('T1A-2-5',
  () => {   // ax + by = c を y について解く
    const a = nz(-6, 6), b = nz(-5, 5), c = nz(-12, 12);
    const right = P.c(F_(c, b)).sub(P.v('x', F_(a, b)));
    const lhs = P.v('x', a).add(P.v('y', b));
    return qChoice(`等式 ${lhs.html()} = ${nstr(c)} を <i>y</i> について解いたものはどれですか。`, { html: `<i>y</i> = ${right.html()}`, key: 'P' + right.html(), poly: right },
      [P.c(F_(c, b)).add(P.v('x', F_(a, b))), P.c(F_(c - a, b)), P.c(F_(-c, b)).sub(P.v('x', F_(a, b))), P.c(c).sub(P.v('x', a))].map(p => ({ html: `<i>y</i> = ${p.html()}`, key: 'P' + p.html(), poly: p })),
      { idea: 'y の項だけを左辺に残し（ほかは移項）、y の係数で両辺を割る。', steps: [`${lhs.html()} = ${nstr(c)}`, `${P.v('y', b).html()} = ${P.c(c).sub(P.v('x', a)).html()}　（${P.v('x', a).html()} を移項）`, `<i>y</i> = ${right.html()}　（両辺を ${nstr(b)} で割る）`], verifyOpt: o => { for (let i = 0; i < 4; i++) { const x = F_([-3, 1, 4, 7][i]); const y = o.poly.eval({ x });   /* x は決めた4つ（ランダムだと、まれに全部 0 になって別の式も通ってしまう） */ if (!F_(a).mul(x).add(F_(b).mul(y)).eq(F_(c))) return false; } return true; } });
  },
  () => {   // 連続する整数・偶数の表し方
    const t = ri(1, 3);
    if (t === 1) {
      const right = P.v('x', 3).add(P.c(3));   // n,n+1,n+2 → 3n+3 （x を n のかわりに）
      return qChoice('<i>n</i> を整数とするとき、連続する3つの整数 <i>n</i>，<i>n</i>+1，<i>n</i>+2 の和を表す式はどれですか。', txtOpt('3<i>n</i> + 3'),
        ['3<i>n</i>', '3<i>n</i> + 2', '<i>n</i> + 3', '3<i>n</i> + 1'].map(txtOpt), { idea: 'たし算して、同類項をまとめる。', steps: ['<i>n</i> + (<i>n</i> + 1) + (<i>n</i> + 2)', '= 3<i>n</i> + 3', '= 3(<i>n</i> + 1)　→ 3の倍数になる'], verifyOpt: o => o.key === 'T3<i>n</i> + 3' });
    }
    if (t === 2) return qChoice('<i>n</i> を整数とするとき、奇数を表す式はどれですか。', txtOpt('2<i>n</i> + 1'),
      ['2<i>n</i>', '<i>n</i> + 1', '3<i>n</i>', '<i>n</i><sup>2</sup>'].map(txtOpt), { idea: '2で割ると1余る数が奇数。', steps: ['偶数は 2<i>n</i>（2の倍数）', '奇数は 2<i>n</i> + 1（偶数より1大きい）'], verifyOpt: o => o.key === 'T2<i>n</i> + 1' });
    return qChoice('十の位の数が <i>a</i>，一の位の数が <i>b</i> の2桁の自然数を表す式はどれですか。', txtOpt('10<i>a</i> + <i>b</i>'),
      ['<i>ab</i>', '<i>a</i> + <i>b</i>', '10<i>b</i> + <i>a</i>', '10(<i>a</i> + <i>b</i>)'].map(txtOpt), { idea: '十の位の数は 10 が何個あるか、と考える。', steps: ['例えば 47 = 10 × 4 + 7', '十の位 <i>a</i>，一の位 <i>b</i> なら 10 × <i>a</i> + <i>b</i> = 10<i>a</i> + <i>b</i>'], verifyOpt: o => o.key === 'T10<i>a</i> + <i>b</i>' });
  });

// --- 方程式とその解 ---
gen('T1A-3-1',
  () => {
    const s = ri(-4, 5), a = nz(-5, 5), c = ri0(-5, 5, [a]), b = ri(-9, 9), d = (a - c) * s + b;
    const L = P.lin(a, b), R = P.lin(c, d);
    const opts = new Set([s]); while (opts.size < 4) opts.add(ri(-5, 6));
    const list = [...opts];
    return qChoice(`次の方程式の解はどれですか。`, txtOpt(`<i>x</i> = ${nstr(s)}`), list.filter(v => v !== s).map(v => txtOpt(`<i>x</i> = ${nstr(v)}`)),
      { expr: `${L.html()} = ${R.html()}`, idea: 'それぞれ代入して、左辺と右辺が等しくなるものが解。', steps: [`<i>x</i> = ${nstr(s)} を代入`, `左辺：${subst(L, { x: F_(s) })} = ${fh(L.eval({ x: F_(s) }))}`, `右辺：${subst(R, { x: F_(s) })} = ${fh(R.eval({ x: F_(s) }))}　→ 等しいので解`], verifyOpt: o => { const v = Number(o.html.replace(/<[^>]+>/g, '').replace('x = ', '').replace(MINUS, '-')); return L.eval({ x: F_(v) }).eq(R.eval({ x: F_(v) })); } });
  });

// --- １次方程式の解き方 ---
function eqCheck(L, R) { return v => L.eval({ x: v }).eq(R.eval({ x: v })); }
gen('T1A-3-2',
  () => {   // ax+b = cx+d
    const s = nz(-8, 8), a = nz(-7, 7), c = ri0(-7, 7, [a]), b = ri(-12, 12), d = (a - c) * s + b;
    const L = P.lin(a, b), R = P.lin(c, d);
    return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr: `${L.html()} = ${R.html()}`, idea: 'x の項を左辺に、数の項を右辺に移項してまとめる。', steps: solveLin(L, R), verify: eqCheck(L, R) });
  },
  () => {   // a(x+b) = c(x−d) + e
    const s = nz(-6, 6), a = nz(-5, 5), b = nz(-6, 6), c = ri0(-5, 5, [a, 0]), dd = nz(-6, 6);
    const L = P.lin(1, b).scale(a), Rr = P.lin(1, -dd).scale(c);
    const e = L.eval({ x: F_(s) }).sub(Rr.eval({ x: F_(s) }));
    const R = Rr.add(P.c(e));
    const expr = `${a === -1 ? MINUS : a === 1 ? '' : nstr(a)}(${P.lin(1, b).html()}) = ${c === -1 ? MINUS : c === 1 ? '' : nstr(c)}(${P.lin(1, -dd).html()})${e.n === 0 ? '' : (e.isNeg() ? ' ' + MINUS + ' ' : ' + ') + Math.abs(e.n)}`;
    return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr, idea: '括弧を外してから移項する。', steps: [`括弧を外す：${L.html()} = ${R.html()}`, ...solveLin(L, R)], verify: eqCheck(L, R) });
  },
  () => {   // 分数の係数 (x+a)/p = (x−b)/q  → 解は整数
    for (let k = 0; k < 40; k++) {
      const p = pick([2, 3, 4, 5]), q = pick([2, 3, 4, 6].filter(z => z !== p)), a = nz(-6, 6);
      // (s+a)/p = (s−b)/q → b = s − q(s+a)/p
      const s = nz(-9, 9); if ((s + a) % p) continue;
      const b = s - q * (s + a) / p; if (b === 0 || Math.abs(b) > 15) continue;
      const L = P.lin(1, a).scale(F_(1, p)), R = P.lin(1, -b).scale(F_(1, q));
      return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr: `${fracHTML(P.lin(1, a).html(), p)} = ${fracHTML(P.lin(1, -b).html(), q)}`, idea: `両辺に ${lcm(p, q)} を掛けて分母をはらう。`, steps: [`両辺に ${lcm(p, q)} を掛ける：${cpre(lcm(p, q) / p)}(${P.lin(1, a).html()}) = ${cpre(lcm(p, q) / q)}(${P.lin(1, -b).html()})`, `${L.scale(lcm(p, q)).html()} = ${R.scale(lcm(p, q)).html()}`, ...solveLin(L.scale(lcm(p, q)), R.scale(lcm(p, q)))], verify: eqCheck(L, R) });
    }
    return null;
  },
  () => {   // 小数の係数
    const s = nz(-6, 6), a = nz(-9, 9), c = ri0(-9, 9, [a]), b = ri(-20, 20);
    const d = (a - c) * s + b;   // 10倍した式: ax + b = cx + d
    const dec = v => (v < 0 ? MINUS : '') + (Math.abs(v) / 10).toFixed(1);
    const L = P.lin(F_(a, 10), F_(b, 10)), R = P.lin(F_(c, 10), F_(d, 10));
    const side = (k, m) => `${dec(k)}<i>x</i>${m === 0 ? '' : (m < 0 ? ' ' + MINUS + ' ' : ' + ') + (Math.abs(m) / 10).toFixed(1)}`;
    return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr: `${side(a, b)} = ${side(c, d)}`, idea: '両辺を10倍して、小数をなくしてから解く。', steps: [`両辺を10倍：${P.lin(a, b).html()} = ${P.lin(c, d).html()}`, ...solveLin(P.lin(a, b), P.lin(c, d))], verify: eqCheck(L, R) });
  });

// --- １次方程式の利用（文章題）---
gen('T1A-3-3',
  () => {   // 個数と代金
    const p = pick([80, 100, 120, 150]), q = pick([50, 60, 70, 90]), n = ri(8, 15), x = ri(2, n - 2);
    const total = p * x + q * (n - x);
    const A = pick(['ポーション', '星のかけら', 'メダル']), Bn = pick(['薬草', 'あめ', 'カード']);
    return qNum(`1個 ${p} ゴールドの${A}と、1個 ${q} ゴールドの${Bn}を合わせて ${n} 個買ったら、代金は ${total} ゴールドでした。${A}は何個買いましたか。`, F_(x),
      { post: ' 個', idea: `${A}の個数を x として、代金の合計で方程式を作る。`,
        steps: [`${A}を x 個とすると、${Bn}は (${n} − x) 個`, `${p}x + ${q}(${n} − x) = ${total}`, `${p}x + ${q * n} − ${q}x = ${total}`, `${p - q}x = ${total - q * n}`, `x = ${x}`],
        hint: { text: `${A}を x 個とすると、${Bn}は (${n} − x) 個。表にして、代金の合計の式を作ろう。`, html: htable(['', A, Bn, '合計'], [['個数', 'x', `${n} − x`, n], ['代金', `${p}x`, `${q}(${n} − x)`, total]]) }, verify: v => v.isInt() && v.n >= 0 && v.n <= n && p * v.n + q * (n - v.n) === total });
  },
  () => {   // 速さ（追いつく）
    const v1 = pick([60, 70, 80]), v2 = pick([180, 200, 240, 300]), t0 = pick([10, 12, 15, 20]);
    // 弟が分速 v1 で出発、t0 分後に兄が分速 v2 で追う。追いつくのは兄の出発から x 分後: v2 x = v1 (x + t0)
    if ((v1 * t0) % (v2 - v1)) return null;
    const x = v1 * t0 / (v2 - v1);
    return qNum(`ライダーの友だちが家を出て分速 ${v1} m で歩いていきました。その ${t0} 分後に、ライダーがバイクで分速 ${v2} m で追いかけました。ライダーは出発してから何分後に追いつきますか。`, F_(x),
      { post: ' 分後', idea: '追いついたとき、2人の進んだ道のりは同じ。道のり ＝ 速さ × 時間。',
        steps: [`x 分後に追いつくとすると、友だちは (x + ${t0}) 分歩いている`, `${v2}x = ${v1}(x + ${t0})`, `${v2}x = ${v1}x + ${v1 * t0}`, `${v2 - v1}x = ${v1 * t0}`, `x = ${x}`],
        hint: Object.assign({ text: '追いついたとき、2人の進んだ道のりは同じ。友だちは ライダーより ' + t0 + ' 分長く歩いている。' }, Bars([{ label: '友だち', segs: [{ v: v1 * t0, text: `${t0}分ぶん`, color: FC.given }, { v: v1 * x, text: 'x 分ぶん' }] }, { label: 'ライダー', segs: [{ v: v2 * x, text: `分速${v2} で x 分` }] }], { braces: [{ row: 1, from: 0, to: v2 * x, text: '同じ道のり', below: true }] })), verify: v => F_(v2).mul(v).eq(F_(v1).mul(v.add(F_(t0)))) });
  },
  () => {   // 年れい・配る（過不足）
    const per1 = ri(3, 5), per2 = per1 + ri(1, 2), n = ri(5, 12), over = ri(2, 9);
    const total = per1 * n + over, short = per2 * n - total;
    if (short <= 0) return null;
    return qNum(`スライムのシールを何人かに配ります。1人に ${per1} 枚ずつ配ると ${over} 枚余り、${per2} 枚ずつ配ると ${short} 枚足りません。人数は何人ですか。`, F_(n),
      { post: ' 人', idea: '人数を x として、シールの枚数を2通りに表して等しくする。',
        steps: [`人数を x 人とすると、シールの枚数は ${per1}x + ${over} とも ${per2}x − ${short} とも表せる`, `${per1}x + ${over} = ${per2}x − ${short}`, `${per1}x − ${per2}x = −${short} − ${over}`, `${nstr(per1 - per2)}x = ${nstr(-short - over)}`, `x = ${n}`],
        hint: Object.assign({ text: `シールの枚数を2通りに表そう。${per1}枚ずつ → ${per1}x + ${over}、${per2}枚ずつ → ${per2}x − ${short}` }, Bars([{ label: '全部', segs: [{ v: total, text: 'シールの枚数', color: FC.aux }] }, { label: `${per1}枚ずつ`, segs: [{ v: per1 * n, text: `${per1}×x` }, { v: over, color: FC.given }] }, { label: `${per2}枚ずつ`, segs: [{ v: per2 * n, text: `${per2}×x` }] }], { braces: [{ row: 1, from: per1 * n, to: total, text: `余り${over}` }, { row: 2, from: total, to: per2 * n, text: `足りない${short}`, below: true, color: FC.hl }] })), verify: v => F_(per1).mul(v).add(F_(over)).eq(F_(per2).mul(v).sub(F_(short))) });
  });

// --- 連立方程式 ---
function simulCheck(e1, e2) { return ([x, y]) => { const env = { x, y }; return e1[0].eval(env).eq(e1[1].eval(env)) && e2[0].eval(env).eq(e2[1].eval(env)); }; }
gen('T1A-3-4',
  () => {   // 加減法
    for (let k = 0; k < 30; k++) {
      const x = nz(-6, 6), y = nz(-6, 6), a = nz(-5, 5), b = nz(-5, 5), c = nz(-5, 5), d = nz(-5, 5);
      if (a * d - b * c === 0) continue;
      const L1 = P.v('x', a).add(P.v('y', b)), L2 = P.v('x', c).add(P.v('y', d));
      const r1 = a * x + b * y, r2 = c * x + d * y;
      return qMulti('次の連立方程式を解きなさい。', [{ label: '<i>x</i>', answer: F_(x) }, { label: '<i>y</i>', answer: F_(y) }],
        { expr: `<div>${L1.html()} = ${nstr(r1)}</div><div>${L2.html()} = ${nstr(r2)}</div>`, idea: 'どちらかの文字の係数をそろえて、たすか引くかして消す（加減法）。', steps: ['上の式を①、下の式を②とする', ...elim(a, b, r1, c, d, r2)], verify: simulCheck([L1, P.c(r1)], [L2, P.c(r2)]) });
    }
    return null;
  },
  () => {   // 代入法 y = ax + b
    for (let k = 0; k < 30; k++) {
      const x = nz(-5, 5), a = nz(-4, 4), b = ri(-8, 8), y = a * x + b, c = nz(-5, 5), d = nz(-5, 5);
      if (c + d * a === 0) continue;
      const r = c * x + d * y;
      const e1 = [P.v('y'), P.lin(a, b)], e2 = [P.v('x', c).add(P.v('y', d)), P.c(r)];
      return qMulti('次の連立方程式を解きなさい。', [{ label: '<i>x</i>', answer: F_(x) }, { label: '<i>y</i>', answer: F_(y) }],
        { expr: `<div><i>y</i> = ${P.lin(a, b).html()}</div><div>${e2[0].html()} = ${nstr(r)}</div>`, idea: '上の式（y ＝ …）を、下の式の y に代入して、x だけの式にする（代入法）。', steps: [`代入：${e2[0].coef('x').n === 0 ? '' : P.v('x', c).html() + ' + '}${cpre(d)}(${P.lin(a, b).html()}) = ${nstr(r)}`.replace('+ −', '− '), `${P.lin(c + d * a, d * b).html()} = ${nstr(r)}`, ...solveLin(P.lin(c + d * a, d * b), P.c(r)), `<i>y</i> = ${nstr(a)} × ${par(x)} ${b < 0 ? MINUS + ' ' + (-b) : '+ ' + b} = ${nstr(y)}`], verify: simulCheck(e1, e2) });
    }
    return null;
  });

gen('T1A-3-5',
  () => {   // 2種類の値段
    for (let k = 0; k < 30; k++) {
      const pa = pick([60, 80, 100, 120, 150]), pb = pick([90, 110, 130, 160, 200]), a1 = ri(1, 4), b1 = ri(1, 4), a2 = ri(1, 4), b2 = ri(1, 4);
      if (pa === pb || a1 * b2 - a2 * b1 === 0) continue;
      const t1 = a1 * pa + b1 * pb, t2 = a2 * pa + b2 * pb;
      const A = pick(['ゼリー', 'クッキー', 'グミ']), Bn = pick(['ジュース', 'プリン', 'アイス']);
      return qMulti(`${A} ${a1} 個と${Bn} ${b1} 個で ${t1} 円、${A} ${a2} 個と${Bn} ${b2} 個で ${t2} 円でした。${A}1個と${Bn}1個の値段を求めなさい。`,
        [{ label: A, answer: F_(pa), post: ' 円' }, { label: Bn, answer: F_(pb), post: ' 円' }],
        { idea: `${A}1個を x 円、${Bn}1個を y 円として、代金の式を2つ作る。`,
          steps: [`① ${sumH([P.v('x', a1), P.v('y', b1)])} = ${t1}`, `② ${sumH([P.v('x', a2), P.v('y', b2)])} = ${t2}`, ...elim(a1, b1, t1, a2, b2, t2)],
          hint: { text: `${A}1個を x 円、${Bn}1個を y 円として、2つの買い方の代金をそれぞれ式にしよう。`, html: htable(['', A, Bn, '代金'], [['1つ目', `${a1} 個`, `${b1} 個`, `${t1} 円`], ['2つ目', `${a2} 個`, `${b2} 個`, `${t2} 円`]]) }, verify: ([x, y]) => F_(a1).mul(x).add(F_(b1).mul(y)).eq(F_(t1)) && F_(a2).mul(x).add(F_(b2).mul(y)).eq(F_(t2)) });
    }
    return null;
  },
  () => {   // 道のり（歩く・走る）
    for (let k = 0; k < 40; k++) {
      const v1 = pick([60, 70, 80]), v2 = pick([150, 160, 200]), t1 = ri(5, 20), t2 = ri(3, 15);
      const D = v1 * t1 + v2 * t2, T = t1 + t2;
      return qMulti(`家から ${D} m 離れた駅まで行くのに、はじめは分速 ${v1} m で歩き、途中から分速 ${v2} m で走ったら、全部で ${T} 分かかりました。歩いた時間と走った時間を求めなさい。`,
        [{ label: '歩いた時間', answer: F_(t1), post: ' 分' }, { label: '走った時間', answer: F_(t2), post: ' 分' }],
        { idea: '時間の合計と、道のりの合計で式を2つ作る。道のり ＝ 速さ × 時間。',
          steps: [`歩いた時間を x 分、走った時間を y 分とする`, `① x + y = ${T}（時間）`, `② ${v1}x + ${v2}y = ${D}（道のり）`, ...elim(1, 1, T, v1, v2, D)],
          hint: Object.assign({ text: `時間：x + y = ${T}。道のり：(分速 × 時間) の合計が ${D} m。` }, Bars([{ label: '道のり', segs: [{ v: v1 * t1, text: `分速${v1}×x` }, { v: v2 * t2, text: `分速${v2}×y`, color: FC.given }] }], { braces: [{ row: 0, from: 0, to: D, text: `${D} m`, below: true }] })), verify: ([x, y]) => x.add(y).eq(F_(T)) && F_(v1).mul(x).add(F_(v2).mul(y)).eq(F_(D)) });
    }
    return null;
  });

// --- 不等式 ---
const ineqOpts = ['&lt;', '&gt;'];
gen('T1A-4-1',
  () => {
    const op = pick(['×', '÷', '+', '−']), c = nz(-9, 9); let k = nz(-6, 6); if (op === '÷' && Math.abs(k) === 1) k *= 2;   // ÷1 の分数（a/1）は出さない
    const co = v => v === 1 ? '' : v === -1 ? MINUS : nstr(v);
    let rev = false, txt;
    if (op === '×') { rev = k < 0; txt = `${co(k)}<i>a</i> □ ${co(k)}<i>b</i>`; }
    else if (op === '÷') { rev = k < 0; txt = `${fracHTML('<i>a</i>', nstr(k))} □ ${fracHTML('<i>b</i>', nstr(k))}`; }
    else if (op === '+') txt = c > 0 ? `<i>a</i> + ${c} □ <i>b</i> + ${c}` : `<i>a</i> ${MINUS} ${-c} □ <i>b</i> ${MINUS} ${-c}`;
    else txt = `<i>a</i> ${MINUS} ${Math.abs(c)} □ <i>b</i> ${MINUS} ${Math.abs(c)}`;
    const right = rev ? '&gt;' : '&lt;';
    const f = v => op === '×' ? v * k : op === '÷' ? v / k : op === '+' ? v + c : v - Math.abs(c);
    // 確かめ：a < b となる数の組をたくさん入れて、いつも成り立つ記号だけが正しい
    const verifyOpt = o => {
      const pairs = []; for (let i = 0; i < 40; i++) { const a = ri(-30, 30), b = a + ri(1, 15); pairs.push([f(a), f(b)]); }
      const always = { 'T&lt;': pairs.every(([x, y]) => x < y), 'T&gt;': pairs.every(([x, y]) => x > y), 'T=': pairs.every(([x, y]) => x === y) };
      if (o.key in always) return always[o.key];
      return !always['T&lt;'] && !always['T&gt;'] && !always['T='];
    };
    return qChoice(`<i>a</i> &lt; <i>b</i> のとき、□ にあてはまる記号はどれですか。`, txtOpt(right), [txtOpt(right === '&lt;' ? '&gt;' : '&lt;'), txtOpt('='), txtOpt('どちらともいえない')], { expr: txt, idea: '同じ数を足す・引く → 向きはそのまま。負の数を掛ける・わる → 向きが逆になる。', steps: (() => { const v1 = op === '÷' ? F_(1, k) : F_(f(1)), v2 = op === '÷' ? F_(2, k) : F_(f(2)); return [`例えば <i>a</i> = 1，<i>b</i> = 2 で確かめる`, `${fh(v1)} と ${fh(v2)} → ${v1.sub(v2).isNeg() ? '&lt;' : '&gt;'}`, rev ? '負の数を掛けた（わった）ので、向きが逆になる' : '向きはそのまま']; })(), verifyOpt });
  });

function ineqText(dir, v) { return `<i>x</i> ${dir} ${fh(v)}`; }
gen('T1A-4-2',
  () => {   // ax + b > c
    const a = nz(-6, 6), s = nz(-6, 6), b = ri(-9, 9), c = a * s + b, dir = pick(['&gt;', '&lt;', '≧', '≦']);
    const flip = { '&gt;': '&lt;', '&lt;': '&gt;', '≧': '≦', '≦': '≧' };
    const rd = a < 0 ? flip[dir] : dir;
    const L = P.lin(a, b);
    const right = txtOpt(ineqText(rd, F_(s)));
    const test = (d, v, xx) => d === '&gt;' ? xx > v : d === '&lt;' ? xx < v : d === '≧' ? xx >= v : xx <= v;
    return qChoice('次の不等式を解きなさい。', right, [txtOpt(ineqText(flip[rd], F_(s))), txtOpt(ineqText(rd, F_(-s))), txtOpt(ineqText(flip[rd], F_(-s))), txtOpt(ineqText(rd, F_(s + 1)))],
      { expr: `${L.html()} ${dir} ${nstr(c)}`, idea: '方程式と同じように解く。ただし負の数で割るときは不等号の向きを変える。',
        steps: [`${P.v('x', a).html()} ${dir} ${nstr(c)} ${b < 0 ? '+ ' + (-b) : MINUS + ' ' + b}　（${nstr(b)} を移項）`.replace(/ [+−] 0　.*$/, ''), `${P.v('x', a).html()} ${dir} ${nstr(c - b)}`, `<i>x</i> ${rd} ${nstr(s)}　（両辺を ${nstr(a)} で割る${a < 0 ? '。負の数なので向きが逆' : ''}）`],
        verifyOpt: o => { const m = o.html.match(/(&gt;|&lt;|≧|≦) (.+)$/); const v = Number(m[2].replace(/<[^>]+>/g, '').replace(MINUS, '-')); for (let xx = -15; xx <= 15; xx++) { const orig = test(dir, c, a * xx + b); if (orig !== test(m[1], v, xx)) return false; } return true; } });
  });

gen('T1A-4-3',
  () => {   // いくつまで買える
    const p = pick([120, 150, 180, 200]), q = pick([60, 80, 90, 100]), base = ri(1, 3), budget = pick([1000, 1200, 1500, 2000]);
    // 本 base 冊(q円ずつ)と、p円のものを x 個。base*q + p x ≦ budget
    const ans = Math.floor((budget - base * q) / p);
    if (ans < 1) return null;
    return qNum(`${budget} 円以内で、${q} 円のノートを ${base} 冊と、1個 ${p} 円の変身ベルトのシールをできるだけ多く買います。シールは最大何個買えますか。`, F_(ans),
      { post: ' 個', idea: 'シールの個数を x として「代金 ≦ 予算」の不等式を作り、あてはまるいちばん大きい整数を答える。',
        steps: [`${q} × ${base} + ${p}x ≦ ${budget}`, `${p}x ≦ ${budget - base * q}`, `x ≦ ${fh(F_(budget - base * q, p))}`, `いちばん大きい整数は ${ans}`],
        hint: Object.assign({ text: `ノート代とシール代の合計が ${budget} 円以内（≦）になればよい。` }, Bars([{ label: '代金', segs: [{ v: base * q, text: 'ノート', color: FC.given }, { v: p * ans, text: `${p}×x` }, { v: budget - base * q - p * ans, text: '', dash: true, color: FC.aux }] }], { braces: [{ row: 0, from: 0, to: budget, text: `${budget}円以内`, below: true }] })), verify: v => v.isInt() && base * q + p * v.n <= budget && base * q + p * (v.n + 1) > budget });
  });

gen('T1A-4-4',
  () => {   // 連立不等式の整数解の個数
    for (let k = 0; k < 40; k++) {
      const a1 = nz(-4, 5), s1 = ri(-6, 2), b1 = ri(-8, 8), c1 = a1 * s1 + b1;   // a1 x + b1 > c1 → x > s1 (a1>0) / x < s1 (a1<0)
      const a2 = nz(-4, 5), s2 = ri(s1 + 2, s1 + 8), b2 = ri(-8, 8), c2 = a2 * s2 + b2;
      const d1 = a1 > 0 ? '&gt;' : '&lt;', d2 = a2 > 0 ? '≦' : '≧';   // 解：x > s1 かつ x ≦ s2 になるように向きを決める
      const ok = x => (a1 > 0 ? a1 * x + b1 > c1 : a1 * x + b1 < c1) && (a2 > 0 ? a2 * x + b2 <= c2 : a2 * x + b2 >= c2);
      let cnt = 0; for (let x = -50; x <= 50; x++) if (ok(x)) cnt++;
      if (cnt < 1 || cnt > 9) continue;
      return qNum('次の連立不等式を満たす整数 <i>x</i> は、全部で何個ありますか。', F_(cnt),
        { post: ' 個', expr: `<div>${P.lin(a1, b1).html()} ${d1} ${nstr(c1)}</div><div>${P.lin(a2, b2).html()} ${d2} ${nstr(c2)}</div>`,
          idea: 'それぞれの不等式を解き、両方にあてはまる範囲（共通部分）の整数を数える。',
          steps: [`上の式：<i>x</i> &gt; ${nstr(s1)}`, `下の式：<i>x</i> ≦ ${nstr(s2)}`, `共通部分：${nstr(s1)} &lt; <i>x</i> ≦ ${nstr(s2)}`, `整数は ${Array.from({ length: s2 - s1 }, (_, i) => nstr(s1 + 1 + i)).join('，')} の ${cnt} 個`], verify: v => { let c = 0; for (let x = -100; x <= 100; x++) if (ok(x)) c++; return v.eq(F_(c)); } });
    }
    return null;
  });

// --- 関数 ---
gen('T1A-5-1',
  () => {
    const t = ri(1, 3);
    if (t === 1) {
      const a = ri(3, 9);
      return qChoice(`1辺が <i>x</i> cm の正${['', '', '', '三', '四', '五', '六', '七', '八', '九'][a]}角形の周の長さを <i>y</i> cm とします。<i>y</i> を <i>x</i> の式で表したものはどれですか。`, txtOpt(`<i>y</i> = ${a}<i>x</i>`),
        [`<i>y</i> = <i>x</i> + ${a}`, `<i>y</i> = ${fracHTML('<i>x</i>', a)}`, `<i>y</i> = <i>x</i><sup>${a}</sup>`, `<i>y</i> = ${fracHTML(a, '<i>x</i>')}`].map(txtOpt), { idea: '周の長さ ＝ 1辺 × 辺の数。', steps: [`周の長さ = 1辺 × ${a}`, `<i>y</i> = ${a}<i>x</i>`], verifyOpt: o => o.key === `T<i>y</i> = ${a}<i>x</i>` });
    }
    if (t === 2) return qChoice('次のうち、<i>y</i> が <i>x</i> の関数であるといえないものはどれですか。', txtOpt('身長 <i>x</i> cm の人の体重 <i>y</i> kg'),
      ['1本 <i>x</i> 円のペン3本の代金 <i>y</i> 円', '1辺 <i>x</i> cm の正方形の面積 <i>y</i> cm<sup>2</sup>', '分速 80 m で <i>x</i> 分歩いた道のり <i>y</i> m', '100 ページの本を <i>x</i> ページ読んだ残り <i>y</i> ページ'].map(txtOpt),
      { idea: 'x を決めると y がただ1つに決まるとき「y は x の関数」。', steps: ['身長が同じでも、体重は人によっていろいろ', '→ y がただ1つに決まらないので、関数ではない'], verifyOpt: o => o.key === 'T身長 <i>x</i> cm の人の体重 <i>y</i> kg' });
    const lo = ri(-5, 0), hi = ri(2, 7);
    let cnt = 0; for (let x = lo; x <= hi; x++) cnt++;
    return qNum(`変数 <i>x</i> の変域が ${nstr(lo)} ≦ <i>x</i> ≦ ${hi} のとき、<i>x</i> がとる整数の値は何個ありますか。`, F_(hi - lo + 1), { post: ' 個', idea: '変域の両端の数も入る（≦ なので）。', steps: [`${Array.from({ length: hi - lo + 1 }, (_, i) => nstr(lo + i)).join('，')}`, `${hi - lo + 1} 個`], verify: v => v.eq(F_(cnt)) });
  });

gen('T1A-5-2',
  () => {
    const a = nz(-6, 6), x1 = nz(-5, 5), x2 = ri0(-6, 6, [0, x1]);
    return qNum(`<i>y</i> は <i>x</i> に比例し、<i>x</i> = ${nstr(x1)} のとき <i>y</i> = ${nstr(a * x1)} です。<i>x</i> = ${nstr(x2)} のときの <i>y</i> の値を求めなさい。`, F_(a * x2),
      { pre: '<i>y</i> =', idea: 'y ＝ ax に代入して比例定数 a を求めてから、もう一度代入する。', steps: [`y = ax に代入：${nstr(a * x1)} = a × ${par(x1)}`, `a = ${nstr(a)}`, `y = ${cpre(a)}x に x = ${nstr(x2)} を代入`, `y = ${nstr(a)} × ${par(x2)} = ${nstr(a * x2)}`], verify: v => v.mul(F_(x1)).eq(F_(a * x1).mul(F_(x2))) });
  },
  () => {
    const n = nz(-4, 4), d = ri(1, 3); const a = F_(n, d);
    const px = d * nz(-3, 3), py = a.mul(F_(px));
    return qNum(`比例のグラフが点 (${nstr(px)}, ${fh(py)}) を通ります。比例定数を求めなさい。`, a, { pre: '比例定数', idea: '比例定数 ＝ y ÷ x。', steps: [`a = ${fh(py)} ÷ ${par(F_(px))} = ${fh(a)}`], verify: v => v.mul(F_(px)).eq(py) });
  });

gen('T1A-5-3',
  () => {
    const a = nz(-36, 36), divs = []; for (let x = 1; x <= Math.abs(a); x++) if (a % x === 0) divs.push(x, -x);
    if (divs.length < 4) return null;
    const x1 = pick(divs), x2 = pick(divs.filter(v => v !== x1));
    return qNum(`<i>y</i> は <i>x</i> に反比例し、<i>x</i> = ${nstr(x1)} のとき <i>y</i> = ${nstr(a / x1)} です。<i>x</i> = ${nstr(x2)} のときの <i>y</i> の値を求めなさい。`, F_(a / x2),
      { pre: '<i>y</i> =', idea: '反比例では x × y ＝ a（一定）。', steps: [`a = x × y = ${par(x1)} × ${par(a / x1)} = ${nstr(a)}`, `y = ${nstr(a)} ÷ ${par(x2)} = ${nstr(a / x2)}`], verify: v => v.mul(F_(x2)).eq(F_(x1 * (a / x1))) });
  });

gen('T1A-5-4',
  () => {   // 歯車（反比例）
    const t1 = pick([12, 16, 18, 20, 24, 30, 36]), r1 = pick([2, 3, 4, 5, 6]), t2 = pick([8, 9, 10, 12, 15, 18, 20, 24, 40, 45, 48]);
    if ((t1 * r1) % t2) return null;
    return qNum(`歯の数が ${t1} の歯車Aと、歯の数が ${t2} の歯車Bがかみ合っています。Aが毎秒 ${r1} 回転するとき、Bは毎秒何回転しますか。`, F_(t1 * r1, t2),
      { post: ' 回転', idea: '1秒間にかみ合う歯の数（歯の数 × 回転数）は、A と B で同じ。',
        steps: [`${t1} × ${r1} = ${t2} × x`, `x = ${t1 * r1} ÷ ${t2} = ${fh(F_(t1 * r1, t2))}`],
        hint: { text: '1秒間にかみ合う歯の数は、A と B で同じ。', html: htable(['', '歯の数', '毎秒の回転数', 'かみ合う歯の数'], [['A', t1, r1, `${t1} × ${r1}`], ['B', t2, 'x', `${t2} × x`]]) }, verify: v => v.mul(F_(t2)).eq(F_(t1 * r1)) });
  },
  () => {   // 比例：曲の長さ
    const bpm = pick([120, 150, 160, 180, 200]), beats = pick([240, 300, 360, 400, 480, 600]);
    if ((beats * 60) % bpm) return null;
    return qNum(`ボカロ曲のテンポが 1分間に ${bpm} 拍です。${beats} 拍ぶんの長さは何秒ですか。`, F_(beats * 60, bpm), { post: ' 秒', idea: '拍の数は時間に比例する。1拍が何秒かを先に求める。',
        steps: [`1拍 = 60 ÷ ${bpm} 秒`, `${beats} 拍 = ${beats} × 60 ÷ ${bpm} = ${fh(F_(beats * 60, bpm))} 秒`],
        hint: { text: '60秒で ' + bpm + ' 拍。時間と拍の数は比例する。', html: htable(['時間（秒）', '60', 'x'], [['拍の数', bpm, beats]]) }, verify: v => v.mul(F_(bpm)).eq(F_(beats * 60)) });
  });

gen('T1A-5-5',
  () => {   // 2点を通る直線の式
    for (let k = 0; k < 30; k++) {
      const a = nz(-4, 4), b = ri(-6, 6), x1 = ri(-4, 4), x2 = ri0(-4, 4, [x1]);
      const y1 = a * x1 + b, y2 = a * x2 + b;
      const right = P.lin(a, b), opt = p => ({ html: `<i>y</i> = ${p.html()}`, key: 'P' + p.html(), poly: p });
      return qChoice(`2点 (${nstr(x1)}, ${nstr(y1)})，(${nstr(x2)}, ${nstr(y2)}) を通る直線の式はどれですか。`, opt(right),
        [P.lin(-a, b), P.lin(a, -b), P.lin(b === 0 ? a + 1 : b, a), P.lin(a, b + (b === 0 ? 2 : -2 * Math.sign(b)))].map(opt),
        { idea: '傾き ＝ 変化の割合（y の増加量 ÷ x の増加量）。そのあと1点を代入して切片を求める。',
        steps: [`傾き = (${nstr(y2)} ${MINUS} ${par(y1)}) ÷ (${nstr(x2)} ${MINUS} ${par(x1)}) = ${nstr(y2 - y1)} ÷ ${par(x2 - x1)} = ${nstr(a)}`, `y = ${cpre(a)}x + b に (${nstr(x1)}, ${nstr(y1)}) を代入：${nstr(y1)} = ${nstr(a)} × ${par(x1)} + b`, `b = ${nstr(b)}`], verifyOpt: o => o.poly.eval({ x: F_(x1) }).eq(F_(y1)) && o.poly.eval({ x: F_(x2) }).eq(F_(y2)) });
    }
    return null;
  },
  () => {   // 変化の割合・yの増加量
    const n = nz(-5, 5), d = pick([1, 1, 2, 3]), a = F_(n, d), b = ri(-6, 6), dx = d * ri(1, 4);
    return qNum(`1次関数 <i>y</i> = ${P.lin(a, b).html()} で、<i>x</i> の値が ${dx} 増加するとき、<i>y</i> の増加量を求めなさい。`, a.mul(F_(dx)),
      { idea: 'y の増加量 ＝ 変化の割合（x の係数）× x の増加量。', steps: [`変化の割合は ${fh(a)}`, `${fh(a)} × ${dx} = ${fh(a.mul(F_(dx)))}`], verify: v => { const x0 = F_(ri(-5, 5)); const f = x => a.mul(x).add(F_(b)); return v.eq(f(x0.add(F_(dx))).sub(f(x0))); } });
  });

gen('T1A-5-6',
  () => {   // 2直線の交点
    for (let k = 0; k < 30; k++) {
      const x = ri(-5, 5), y = ri(-6, 6), a1 = nz(-4, 4), a2 = ri0(-4, 4, [a1]);
      const b1 = y - a1 * x, b2 = y - a2 * x;
      const l1 = P.lin(a1, b1), l2 = P.lin(a2, b2);
      return qMulti(`2直線 <i>y</i> = ${l1.html()} と <i>y</i> = ${l2.html()} の交点の座標を求めなさい。`, [{ label: '<i>x</i>座標', answer: F_(x) }, { label: '<i>y</i>座標', answer: F_(y) }],
        { idea: '交点は、2つの式を両方とも満たす点。連立方程式として解く。', steps: [`${l1.html()} = ${l2.html()}`, ...solveLin(l1, l2), `y = ${subst(l1, { x: F_(x) })} = ${nstr(y)}`], verify: ([X, Y]) => l1.eval({ x: X }).eq(Y) && l2.eval({ x: X }).eq(Y) });
    }
    return null;
  });

gen('T1A-5-7',
  () => {   // 水そう
    const v0 = pick([10, 20, 30, 40]), r = pick([2, 3, 4, 5]), t = ri(5, 20);
    return qNum(`水が ${v0} L 入っている水そうに、毎分 ${r} L ずつ水を入れます。水の量が ${v0 + r * t} L になるのは、入れ初めてから何分後ですか。`, F_(t),
      { post: ' 分後', idea: 'x 分後の水の量 y を式で表してから、y に数を代入する。',
        steps: [`y = ${r}x + ${v0}`, `${v0 + r * t} = ${r}x + ${v0}`, `${r}x = ${r * t}`, `x = ${t}`],
        hint: { text: `1分ごとに ${r} L ずつ増える。x 分後は ${v0} + ${r} × x（L）。`, html: htable(['x（分）', 0, 1, 2, 3, '…', 'x'], [['水の量（L）', v0, v0 + r, v0 + 2 * r, v0 + 3 * r, '…', `${v0} + ${r}x`]]) }, verify: v => F_(r).mul(v).add(F_(v0)).eq(F_(v0 + r * t)) });
  },
  () => {   // ろうそく
    const h = pick([18, 20, 24, 30]), r = pick([F_(1, 2), F_(2, 3), F_(1), F_(3, 2)]);
    const t = r.d * ri(2, 6), left = F_(h).sub(r.mul(F_(t)));
    if (left.isNeg() || left.n === 0) return null;
    return qNum(`長さ ${h} cm のろうそくが、火をつけると毎分 ${fh(r)} cm ずつ短くなります。火をつけてから ${t} 分後のろうそくの長さは何 cm ですか。`, left,
      { post: ' cm', idea: 'x 分後の長さ ＝ もとの長さ − 短くなる速さ × x。',
        steps: [`y = ${h} ${MINUS} ${fh(r)}x`, `x = ${t} のとき y = ${h} ${MINUS} ${fh(r)} × ${t} = ${h} ${MINUS} ${fh(r.mul(F_(t)))} = ${fh(left)}`],
        hint: { text: `1分ごとに ${fh(r)} cm ずつ短くなる。`, html: htable(['x（分）', 0, 1, 2, '…', 'x'], [['長さ（cm）', h, fh(F_(h).sub(r)), fh(F_(h).sub(r.mul(F_(2)))), '…', `${h} − ${fh(r)}x`]]) }, verify: v => v.add(r.mul(F_(t))).eq(F_(h)) });
  });

// ======== 体系数学1 幾何編 ========
out('T1G-1-1', '用語と記号の確認が中心のため（あとでAI採点で）');
out('T1G-1-2', '図形の移動は図を見て答えるため');
out('T1G-1-3', '作図のため');
function figSector(r, deg0, o = {}) {
  const s0 = 90 - deg0 / 2, F = Fig({ aria: 'おうぎ形の図' });
  F.P('O', 0, 0, false).Q('A', pol(r, s0), false).Q('B', pol(r, s0 + deg0), false).Q('M', pol(r * 1.22, s0 + deg0 / 2), false).Q('N', pol(r * 0.72, s0 + deg0 / 2), false);
  F.sector('O', r, s0, s0 + deg0).seg('O', 'A').seg('O', 'B');
  F.ang('A', 'O', 'B', o.askAng ? 'x' : `${deg0}°`, deg0, { reflex: deg0 > 180, ans: !!o.askAng, r: 16 });
  F.len('O', 'A', `${r} cm`, r);
  if (o.arc) F.text(F.pts.M[0], F.pts.M[1], o.arc, o.arc === '?' ? FC.ask : FC.text);
  if (o.area) F.text(F.pts.N[0], F.pts.N[1], o.area, FC.ask);
  F.claim({ k: 'circ', c: 'O', p: ['A', 'B'] });
  return F.done();
}
gen('T1G-1-4',
  () => {   // おうぎ形の弧の長さ（πの係数）
    const r = ri(2, 12), deg0 = pick([30, 45, 60, 72, 90, 120, 135, 150, 180, 210, 240, 270, 300]);
    const L = F_(2 * r * deg0, 360);
    return qNum(`半径 ${r} cm，中心角 ${deg0}${deg} のおうぎ形の弧の長さを求めなさい。（π の前の数を入力）`, L,
      { post: 'π cm', fig: figSector(r, deg0, { arc: '?' }), idea: '弧の長さ ＝ 2πr × 中心角/360（円周のうち、中心角のぶんだけ）。',
        steps: [`2π × ${r} × ${fracHTML(deg0, 360)}`, `= ${fh(L)}π`], verify: v => v.mul(F_(360)).eq(F_(2 * r * deg0)) });
  },
  () => {   // おうぎ形の面積
    const r = ri(2, 12), deg0 = pick([30, 45, 60, 90, 120, 135, 150, 180, 240, 270]);
    return qNum(`半径 ${r} cm，中心角 ${deg0}${deg} のおうぎ形の面積を求めなさい。（π の前の数を入力）`, F_(r * r * deg0, 360),
      { post: 'π cm<sup>2</sup>', fig: figSector(r, deg0, { area: '?' }), idea: '面積 ＝ πr² × 中心角/360（円の面積のうち、中心角のぶんだけ）。',
        steps: [`π × ${r}<sup>2</sup> × ${fracHTML(deg0, 360)}`, `= ${fh(F_(r * r * deg0, 360))}π`], verify: v => { const arc = F_(2 * r * deg0, 360); return v.eq(arc.mul(F_(r)).mul(F_(1, 2))); } });
  },
  () => {   // 中心角を求める
    const r = ri(3, 12), arcCoef = ri(1, 2 * r - 1);   // 弧 = arcCoef π
    const ang = F_(arcCoef * 360, 2 * r);
    if (!ang.isInt()) return null;
    return qNum(`半径 ${r} cm，弧の長さ ${arcCoef}π cm のおうぎ形の中心角を求めなさい。`, ang, { post: deg, fig: figSector(r, ang.n, { askAng: true, arc: `${arcCoef === 1 ? '' : arcCoef}π cm` }),
      idea: '中心角を x° として、弧の長さの式 2πr × x/360 に当てはめる。', steps: [`2π × ${r} × ${fracHTML('x', 360)} = ${arcCoef}π`, `x = ${arcCoef} × 360 ÷ ${2 * r} = ${fh(ang)}`], verify: v => F_(2 * r).mul(v).eq(F_(arcCoef * 360)) });
  });

/** 立体の見取図（V：3次元の頂点、faces：面ごとの頂点番号）。見えない辺は点線（hidden=false なら描かない） */
function figPoly3D(V, faces, aria, hidden = true) {
  const ay = d2r(24), ax = d2r(20), R = ([x, y, z]) => { const x1 = x * Math.cos(ay) + z * Math.sin(ay), z1 = -x * Math.sin(ay) + z * Math.cos(ay); return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), z1 * Math.cos(ax) + y * Math.sin(ax)]; };
  const W = V.map(R), F = Fig({ aria, h: 190 });
  W.forEach((q, i) => F.P('V' + i, q[0], q[1], false));
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cen0 = W.reduce((t, q) => [t[0] + q[0] / W.length, t[1] + q[1] / W.length, t[2] + q[2] / W.length], [0, 0, 0]);
  const vis = faces.map(f => { const c = f.reduce((t, i) => [t[0] + W[i][0] / f.length, t[1] + W[i][1] / f.length, t[2] + W[i][2] / f.length], [0, 0, 0]); let nv = crs(sub(W[f[1]], W[f[0]]), sub(W[f[2]], W[f[0]])); if (dot(nv, sub(c, cen0)) < 0) nv = nv.map(v => -v); return nv[2] > 1e-9; });
  const E = new Map();
  faces.forEach((f, fi) => f.forEach((a, j) => { const b = f[(j + 1) % f.length], key = Math.min(a, b) + '-' + Math.max(a, b); E.set(key, (E.get(key) || false) || vis[fi]); }));
  const keys = [...E.keys()].sort((p, q) => E.get(p) - E.get(q));   // 点線を先に描く
  for (const key of keys) { const [a, b] = key.split('-'); if (E.get(key)) F.seg('V' + a, 'V' + b); else if (hidden) F.seg('V' + a, 'V' + b, 'dash'); }
  return F.done();
}
/** 正多面体・角柱・角錐の見取図 */
function figSolidKind(kind, n) {
  const ph = (1 + Math.sqrt(5)) / 2;
  if (kind === '角柱' || kind === '角錐') {
    const h = 1.25, th = i => d2r(-90 + 180 / n + 360 * i / n), V = [], faces = [];
    for (let i = 0; i < n; i++) V.push([Math.cos(th(i)), -h / 2, Math.sin(th(i))]);
    faces.push([...Array(n).keys()]);
    if (kind === '角柱') { for (let i = 0; i < n; i++) V.push([Math.cos(th(i)), h / 2, Math.sin(th(i))]); faces.push([...Array(n).keys()].map(i => i + n)); for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, (i + 1) % n + n, i + n]); }
    else { V.push([0, h / 2 + 0.2, 0]); for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]); }
    return figPoly3D(V, faces, kind === '角柱' ? '角柱の見取図' : '角錐の見取図');
  }
  if (kind === '正四面体') { const th = i => d2r(-90 + 60 + 120 * i), V = [0, 1, 2].map(i => [Math.cos(th(i)), -0.35, Math.sin(th(i))]); V.push([0, Math.SQRT2 - 0.35, 0]); return figPoly3D(V, [[0, 1, 2], [0, 1, 3], [1, 2, 3], [2, 0, 3]], '正四面体の見取図'); }
  if (kind === '正六面体') { const V = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push([x, y, z]); return figPoly3D(V, [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]], '正六面体の見取図'); }
  if (kind === '正八面体') { const V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], faces = []; for (const a of [0, 1]) for (const b of [2, 3]) for (const c of [4, 5]) faces.push([a, b, c]); return figPoly3D(V, faces, '正八面体の見取図'); }
  // 正二十面体（とその双対の正十二面体）
  const I = []; for (const a of [-1, 1]) for (const b of [-ph, ph]) I.push([0, a, b], [a, b, 0], [b, 0, a]);
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), IF = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if ([d(I[i], I[j]), d(I[j], I[k]), d(I[i], I[k])].every(v => Math.abs(v - 2) < 1e-9)) IF.push([i, j, k]);
  if (kind === '正二十面体') return figPoly3D(I, IF, '正二十面体の見取図', false);
  const D = IF.map(f => f.reduce((t, i) => [t[0] + I[i][0] / 3, t[1] + I[i][1] / 3, t[2] + I[i][2] / 3], [0, 0, 0]));
  const DF = I.map((u, ui) => { const fs = IF.map((f, fi) => f.includes(ui) ? fi : -1).filter(x => x >= 0); const ux = Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const L = Math.hypot(...u), n0 = u.map(v => v / L);
    const e1 = (() => { const t = [ux[1] * n0[2] - ux[2] * n0[1], ux[2] * n0[0] - ux[0] * n0[2], ux[0] * n0[1] - ux[1] * n0[0]], l = Math.hypot(...t); return t.map(v => v / l); })(), e2 = [n0[1] * e1[2] - n0[2] * e1[1], n0[2] * e1[0] - n0[0] * e1[2], n0[0] * e1[1] - n0[1] * e1[0]];
    return fs.sort((a, b) => Math.atan2(D[a][0] * e2[0] + D[a][1] * e2[1] + D[a][2] * e2[2], D[a][0] * e1[0] + D[a][1] * e1[1] + D[a][2] * e1[2]) - Math.atan2(D[b][0] * e2[0] + D[b][1] * e2[1] + D[b][2] * e2[2], D[b][0] * e1[0] + D[b][1] * e1[1] + D[b][2] * e1[2])); });
  return figPoly3D(D, DF, '正十二面体の見取図', false);
}
gen('T1G-2-1',
  () => {   // 正多面体
    const S = [['正四面体', 4, 6, 4], ['正六面体', 6, 12, 8], ['正八面体', 8, 12, 6], ['正十二面体', 12, 30, 20], ['正二十面体', 20, 30, 12]];
    const [nm, f, e, v] = pick(S), what = pick(['辺', '頂点']);
    const ans = what === '辺' ? e : v;
    return qNum(`${nm}の${what}の数はいくつですか。`, F_(ans), { fig: figSolidKind(nm), idea: '面・辺・頂点の数は、面の形と1つの頂点に集まる面の数から数えられる。面 − 辺 + 頂点 ＝ 2。', steps: [`${nm}：面 ${f}・辺 ${e}・頂点 ${v}`, `確かめ：${f} − ${e} + ${v} = 2`], verify: x => { const V = what === '頂点' ? x.n : v, E = what === '辺' ? x.n : e; return x.isInt() && f - E + V === 2 && (what === '辺' ? (E === e) : (V === v)); } });
  },
  () => {   // 角柱・角錐
    const n = ri(3, 9), kind = pick(['角柱', '角錐']), what = pick(['面', '辺', '頂点']);
    const ans = kind === '角柱' ? { 面: n + 2, 辺: 3 * n, 頂点: 2 * n }[what] : { 面: n + 1, 辺: 2 * n, 頂点: n + 1 }[what];
    const nm = ['', '', '', '三', '四', '五', '六', '七', '八', '九'][n] + kind;
    const t3 = kind === '角柱' ? [n + 2, 3 * n, 2 * n] : [n + 1, 2 * n, n + 1];
    return qNum(`${nm}の${what}の数はいくつですか。`, F_(ans), { fig: figSolidKind(kind, n), idea: kind === '角柱' ? 'n角柱：面 n＋2（側面 n と底面2）、辺 3n、頂点 2n。' : 'n角錐：面 n＋1（側面 n と底面1）、辺 2n、頂点 n＋1。', steps: [`${nm}（n = ${n}）：面 ${t3[0]}・辺 ${t3[1]}・頂点 ${t3[2]}`, `確かめ：${t3[0]} − ${t3[1]} + ${t3[2]} = 2`], verify: x => { const t = kind === '角柱' ? [n + 2, 3 * n, 2 * n] : [n + 1, 2 * n, n + 1]; return t[0] - t[1] + t[2] === 2 && x.eq(F_(t[['面', '辺', '頂点'].indexOf(what)])); } });
  });
out('T1G-2-2', '空間での位置関係は図を見て答えるため');
gen('T1G-2-3',
  () => {   // 回転体の体積（図形を直線 ℓ の周りに1回転）
    const tri = ri(0, 1) === 1, r = ri(2, 6), h = ri(2, 9);
    const F = Fig({ aria: '回転させる図形の図', h: 200 });
    F.P('O', 0, 0, false).P('R', r, 0, false).P('T', 0, h, false).P('L1', 0, -0.9, false).P('L2', 0, h + 0.9, false);
    if (tri) F.fillPoly(['O', 'R', 'T']).poly(['O', 'R', 'T']); else { F.P('S', r, h, false).fillPoly(['O', 'R', 'S', 'T']).poly(['O', 'R', 'S', 'T']); }
    F.seg('L1', 'L2', 'dash').text(-0.5, h + 0.7, 'ℓ', FC.aux).right('R', 'O', 'T').len('O', 'R', `${r} cm`, r).len('O', 'T', `${h} cm`, h);
    const V = tri ? F_(r * r * h, 3) : F_(r * r * h);
    return qNum(`図の${tri ? '直角三角形' : '長方形'}を、直線 ℓ を軸として1回転させてできる立体の体積を求めなさい。（π の前の数を入力）`, V, { post: 'π cm<sup>3</sup>', fig: F.done(),
      idea: tri ? '直角三角形を、直角を挟む辺の周りに回すと円錐になる。' : '長方形を、1辺の周りに回すと円柱になる。',
      steps: tri ? [`底面の半径 ${r} cm、高さ ${h} cm の円錐`, `${fracHTML(1, 3)} × π × ${r}<sup>2</sup> × ${h} = ${fh(V)}π`] : [`底面の半径 ${r} cm、高さ ${h} cm の円柱`, `π × ${r}<sup>2</sup> × ${h} = ${r * r * h}π`],
      hint: '回したときに、軸からいちばん遠い点がえがく円が底面になる。', verify: v => v.mul(F_(tri ? 3 : 1)).eq(F_(r * r * h)) });
  });
function figSolid(kind, r, h, o = {}) {
  const F = Fig({ aria: kind + 'の図', h: 200 }), ry = r * 0.28;
  F.P('O', 0, 0, false).P('R', r, 0, false).P('L', -r, 0, false);
  if (kind === '球') {
    F.circ('O', r).ell('O', r, ry, 'thin', 'front').ell('O', r, ry, 'thin', 'back').seg('O', 'R', 'dash').len('O', 'R', o.rl || `${r} cm`, r, { side: 1 });
    F.claim({ k: 'circ', c: 'O', p: ['R', 'L'] }); return F.done();
  }
  F.P('T', 0, h, false);
  F.ell('O', r, ry, null, 'front').ell('O', r, ry, null, 'back');
  if (kind === '円柱') { F.P('TR', r, h, false).P('TL', -r, h, false).ell('T', r, ry).seg('L', 'TL').seg('R', 'TR'); }
  else F.seg('L', 'T').seg('R', 'T');
  F.seg('O', 'R', 'dash').seg('O', 'T', 'dash').right('R', 'O', 'T');
  F.len('O', 'R', o.rl || `${r} cm`, r, { side: -1 });
  // 高さの文字は図形の外に：円柱は左の側面（長さが高さと同じ）、円錐は左に高さの寸法線をひく
  if (kind === '円柱') F.len('L', 'TL', o.hl || `${h} cm`, h, { away: 'R', ans: !!o.hAns });
  else { const dx = -r - 0.12 * Math.max(r, h); F.P('HB', dx, 0, false).P('HT', dx, h, false).seg('HB', 'HT', 'thin').seg('T', 'HT', 'thin').len('HB', 'HT', o.hl || `${h} cm`, h, { away: 'O', ans: !!o.hAns }); }
  if (o.sl) F.len('T', 'R', o.sl, Math.hypot(r, h), { side: 1 });
  return F.done();
}
gen('T1G-2-4',
  () => {   // 円柱・円錐の体積
    const r = ri(2, 9), h = ri(3, 12), kind = pick(['円柱', '円錐']);
    const V = kind === '円柱' ? F_(r * r * h) : F_(r * r * h, 3);
    return qNum(`底面の半径 ${r} cm，高さ ${h} cm の${kind}の体積を求めなさい。（π の前の数を入力）`, V,
      { post: 'π cm<sup>3</sup>', fig: figSolid(kind, r, h), idea: kind === '円柱' ? '円柱の体積 ＝ 底面積 × 高さ。' : '円錐の体積 ＝ 1/3 × 底面積 × 高さ（同じ底面・高さの円柱の 1/3）。',
        steps: kind === '円柱' ? [`底面積：π × ${r}<sup>2</sup> = ${r * r}π`, `体積：${r * r}π × ${h} = ${r * r * h}π`] : [`底面積：π × ${r}<sup>2</sup> = ${r * r}π`, `体積：${fracHTML(1, 3)} × ${r * r}π × ${h} = ${fh(V)}π`], verify: v => v.mul(F_(kind === '円柱' ? 1 : 3)).eq(F_(r * r * h)) });
  },
  () => {   // 球
    const r = ri(1, 9), what = pick(['体積', '表面積']);
    const v = what === '体積' ? F_(4 * r * r * r, 3) : F_(4 * r * r);
    return qNum(`半径 ${r} cm の球の${what}を求めなさい。（π の前の数を入力）`, v,
      { post: what === '体積' ? 'π cm<sup>3</sup>' : 'π cm<sup>2</sup>', fig: figSolid('球', r), idea: what === '体積' ? '球の体積 ＝ 4/3 πr³' : '球の表面積 ＝ 4πr²',
        steps: what === '体積' ? [`${fracHTML(4, 3)} × π × ${r}<sup>3</sup> = ${fracHTML(4, 3)} × ${r ** 3}π`, `= ${fh(v)}π`] : [`4 × π × ${r}<sup>2</sup> = 4 × ${r * r === 1 ? "" : r * r}π`, `= ${4 * r * r}π`], verify: x => what === '体積' ? x.mul(F_(3)).eq(F_(4 * r ** 3)) : x.eq(F_(4 * r ** 2)) });
  },
  () => {   // 円柱の表面積
    const r = ri(2, 8), h = ri(2, 12);
    return qNum(`底面の半径 ${r} cm，高さ ${h} cm の円柱の表面積を求めなさい。（π の前の数を入力）`, F_(2 * r * r + 2 * r * h),
      { post: 'π cm<sup>2</sup>', fig: figSolid('円柱', r, h), idea: '表面積 ＝ 底面積 × 2 ＋ 側面積。側面は、縦が高さ、横が底面の円周の長方形。',
        steps: [`底面積 × 2：π × ${r}<sup>2</sup> × 2 = ${2 * r * r}π`, `側面積：${h} × (2π × ${r}) = ${2 * r * h}π`, `合計：${2 * r * r}π + ${2 * r * h}π = ${2 * r * r + 2 * r * h}π`], verify: x => x.eq(F_(2 * r * r).add(F_(2 * r).mul(F_(h)))) });
  });

// --- 平行線と角（図つき）---
function figParallel(a, mark, ans) {
  const F = Fig({ aria: '平行線と角の図', h: 190 }), d = pol(1, a), U = [0.3, 1], L = [0.3 - Math.cos(d2r(a)) / Math.sin(d2r(a)), 0];
  F.P('l1', -1.8, 1, false).P('l2', 2.2, 1, false).P('m1', -1.8, 0, false).P('m2', 2.2, 0, false);
  F.Q('U', U, false).Q('L', L, false).Q('t1', add2(U, mul2(d, 0.75)), false).Q('t2', add2(L, mul2(d, -0.75)), false);
  F.Q('Ur', add2(U, [0.6, 0]), false).Q('Uu', add2(U, mul2(d, 0.6)), false).Q('Lr', add2(L, [0.6, 0]), false).Q('Ll', add2(L, [-0.6, 0]), false).Q('Lu', add2(L, mul2(d, 0.6)), false).Q('Ld', add2(L, mul2(d, -0.6)), false);
  F.seg('l1', 'l2').seg('m1', 'm2').seg('t1', 't2').arrows('l1', 'l2').arrows('m1', 'm2');
  F.text(2.35, 1, 'ℓ', FC.aux).text(2.35, 0, 'm', FC.aux);
  F.ang('Ur', 'U', 'Uu', a + '°', a);
  const rays = { ur: ['Lr', 'Lu'], ul: ['Lu', 'Ll'], dr: ['Lr', 'Ld'], dl: ['Ll', 'Ld'] }[mark];
  F.ang(rays[0], 'L', rays[1], 'x', ans, { ans: true });
  F.claim({ k: 'par', p: [['l1', 'l2'], ['m1', 'm2']] });
  return F.done();
}
gen('T1G-3-1',
  () => {
    const a = pick([35, 40, 48, 55, 62, 70, 75, 110, 118, 125, 130, 140]), mark = pick(['ur', 'ul', 'dr', 'dl']);
    const ans = (mark === 'ur' || mark === 'dl') ? a : 180 - a;
    return qNum('図で ℓ // m のとき、∠<i>x</i> の大きさを求めなさい。', F_(ans),
      { fig: figParallel(a, mark, ans), post: deg, idea: '平行線では、同位角・錯角が等しい。一直線は 180°。',
        steps: mark === 'ur' ? [`∠x は ${a}° の同位角`, `∠x = ${a}°`] : mark === 'dl' ? [`∠x は ${a}° の同位角の対頂角（${a}° の錯角と同じ大きさ）`, `∠x = ${a}°`] : [`${a}° の同位角は ${a}°`, `∠x は、その角と隣り合っていて、合わせて一直線（180°）`, `∠x = 180° − ${a}° = ${180 - a}°`],
        verify: v => { // 下の交点の4つの角：同位角 a，その対頂角 a，となり 180−a（直線の角を足して 360 になるかでも確かめる）
          const angs = { ur: a, dl: a, ul: 180 - a, dr: 180 - a }; return v.eq(F_(angs[mark])) && angs.ur + angs.ul + angs.dr + angs.dl === 360; } });
  },
  () => {   // 三角形の外角
    const a = ri(25, 80), b = ri(25, 80);
    const T = triASA(b, 180 - a - b), F = Fig({ aria: '三角形の外角の図', h: 190 });
    F.Q('A', T.A, false).Q('B', T.B, false).Q('C', T.C, false).Q('D', [1.45, 0], false).poly(['A', 'B', 'C']).seg('C', 'D');
    F.ang('B', 'A', 'C', a + deg, a).ang('C', 'B', 'A', b + deg, b).ang('A', 'C', 'D', 'x', a + b, { ans: true });
    return qNum(`三角形の2つの内角が ${a}${deg} と ${b}${deg} のとき、残りの角の外角は何度ですか。`, F_(a + b), { post: deg, fig: F.done(), idea: '三角形の外角は、その隣にない2つの内角の和に等しい。',
      steps: [`x = ${a}° + ${b}° = ${a + b}°`, `（確かめ：残りの内角は 180° − ${a}° − ${b}° = ${180 - a - b}°、外角は 180° − ${180 - a - b}° = ${a + b}°）`], verify: v => F_(180).sub(F_(180 - a - b)).eq(v) });
  });

gen('T1G-3-2',
  () => {
    const n = ri(5, 12), what = pick(['内角の和', '1つの内角', '1つの外角']);
    if (what === '1つの内角' && (180 * (n - 2)) % n) return null;
    if (what === '1つの外角' && 360 % n) return null;
    const ans = what === '内角の和' ? 180 * (n - 2) : what === '1つの内角' ? 180 * (n - 2) / n : 360 / n;
    const nm = n <= 10 ? ['', '', '', '三', '四', '五', '六', '七', '八', '九', '十'][n] : String(n);
    const F = Fig({ aria: '多角形の図', h: 200 }), V = i => pol(1, 90 + 360 * i / n);
    for (let i = 0; i < n; i++) F.Q('V' + i, V(i), false);
    F.poly([...Array(n)].map((_, i) => 'V' + i));
    let fig = null, hint = null;
    if (what === '内角の和') { for (let i = 2; i < n - 1; i++) F.seg('V0', 'V' + i, 'dash'); hint = { text: `1つの頂点から対角線を引くと、三角形が ${n - 2} 個できる。`, html: F.svg(), data: { pts: F.pts, claims: [], labels: F.labels, geo: F.geo, ambig: !!F.ambig } }; }
    else { F.claim({ k: 'circ', c: 'Oc', p: [...Array(n)].map((_, i) => 'V' + i) }); F.P('Oc', 0, 0, false);
      if (what === '1つの内角') F.ang('V1', 'V0', 'V' + (n - 1), 'x', ans, { ans: true });
      else { F.Q('E', add2(V(0), mul2(add2(V(0), mul2(V(1), -1)), 0.7)), false).seg('V0', 'E', 'dash').ang('E', 'V0', 'V' + (n - 1), 'x', ans, { ans: true }); }
      fig = F.done(); }
    return qNum(`${what === '内角の和' ? '' : '正'}${nm}角形の${what}を求めなさい。`, F_(ans), { post: deg, fig, hint, idea: 'n角形の内角の和 ＝ 180° × (n − 2)。外角の和はいつも 360°。',
      steps: what === '内角の和' ? [`三角形 ${n - 2} 個分`, `180° × (${n} − 2) = ${180 * (n - 2)}°`] : what === '1つの内角' ? [`内角の和：180° × (${n} − 2) = ${180 * (n - 2)}°`, `正${nm}角形なので ${n} で割る：${180 * (n - 2)}° ÷ ${n} = ${ans}°`] : [`外角の和は 360°`, `正${nm}角形なので ${n} で割る：360° ÷ ${n} = ${ans}°`],
      verify: v => { const sumIn = 360 * n / 2 - 360; /* 三角形に分けた別の数え方：中の1点から n 個の三角形 − 中心の360° */ return what === '内角の和' ? v.eq(F_(sumIn)) : what === '1つの内角' ? v.eq(F_(sumIn, n)) : v.add(F_(sumIn, n)).eq(F_(180)); } });
  },
  () => {   // 内角の和から何角形か
    const n = ri(5, 14);
    return qNum(`内角の和が ${180 * (n - 2)}${deg} の多角形は何角形ですか。（数だけを入力）`, F_(n), { post: ' 角形', idea: 'n角形として、内角の和の式 180° × (n − 2) に当てはめる。', steps: [`180 × (n − 2) = ${180 * (n - 2)}`, `n − 2 = ${n - 2}`, `n = ${n}`], verify: v => F_(180).mul(v.sub(F_(2))).eq(F_(180 * (n - 2))) });
  });

/** 2つの三角形（△ABC と △DEF）を並べて、わかっていること（等しい辺・角、辺の比）を印で示す図。
 *  sides：[['AB', 印の本数], …]（合同の図のとき）／ labs：{ AB: 'a', DE: '2a', … }（相似の図で辺の比を文字で）
 *  angs：[['B', 0], …]（角の名前と色の番号。対応する角は同じ色）／ k：大きさの比（2.2 倍より大きいときは小さく描いて注意書き）
 *  right：C と F が直角の三角形 */
function figTwoTri({ sides = [], labs = {}, angs = [], k = 1, right = false }) {
  const T = right ? pick([{ A: [0, 1.0], C: [1.45, 0] }, { A: [0, 1.15], C: [1.3, 0] }]) : triShape();
  const kd = Math.min(k, 2.2), exact = kd === k, F = Fig({ aria: k === 1 ? '2つの三角形の図' : '相似な2つの三角形の図', h: 200 });
  const xs = [0, T.A[0], T.C[0]], w = Math.max(...xs) - Math.min(...xs), sh = w + 0.5 + 0.2 * kd;
  if (right) {   // 直角は C と F（C が原点、B は右）
    F.P('C', 0, 0).P('B', T.C[0], 0).P('A', T.A[0], T.A[1]).P('F', sh, 0).P('E', sh + T.C[0] * kd, 0).P('D', sh, T.A[1] * kd).right('A', 'C', 'B').right('D', 'F', 'E');
  } else F.P('B', 0, 0).Q('C', T.C).Q('A', T.A).P('E', sh, 0).P('F', sh + T.C[0] * kd, 0).P('D', sh + T.A[0] * kd, T.A[1] * kd);
  F.poly(['A', 'B', 'C']).poly(['D', 'E', 'F']);
  for (const [sd, n] of sides) F.ticks(sd[0], sd[1], n);
  const third = sd => 'ABCDEF'.split('').find(v => v !== sd[0] && v !== sd[1] && ('ABC'.includes(v) === 'ABC'.includes(sd[0])));
  for (const sd of Object.keys(labs)) F.len(sd[0], sd[1], labs[sd], undefined, { color: FC.given, away: third(sd) });
  const AV = { A: ['B', 'C'], B: ['A', 'C'], C: ['A', 'B'], D: ['E', 'F'], E: ['D', 'F'], F: ['D', 'E'] }, col = [FC.given, FC.hl, FC.ask];
  for (const [v, ci] of angs) F.ang(AV[v][0], v, AV[v][1], '', undefined, { color: col[ci], r: 16 + 5 * ci });
  if (k !== 1 && exact) F.claim({ k: 'ratio', p: [['A', 'B'], ['D', 'E']], v: 1 / k });
  if (!exact) F.text(sh / 2 + w * kd / 2, -0.58 * kd, '※ 大きさの比は図と同じではありません', FC.aux, 11);
  return F.done();
}
const CONG = ['3組の辺がそれぞれ等しい', '2組の辺とその間の角がそれぞれ等しい', '1組の辺とその両端の角がそれぞれ等しい'];
gen('T1G-3-3',
  () => {
    const t = ri(0, 2);
    const given = ['AB = DE，BC = EF，CA = FD', 'AB = DE，BC = EF，∠B = ∠E', 'BC = EF，∠B = ∠E，∠C = ∠F'][t];
    const fig = figTwoTri([{ sides: [['AB', 1], ['DE', 1], ['BC', 2], ['EF', 2], ['CA', 3], ['FD', 3]] }, { sides: [['AB', 1], ['DE', 1], ['BC', 2], ['EF', 2]], angs: [['B', 0], ['E', 0]] }, { sides: [['BC', 2], ['EF', 2]], angs: [['B', 0], ['E', 0], ['C', 1], ['F', 1]] }][t]);
    return qChoice(`△ABC と △DEF で、${given} のとき、2つの三角形は合同です。使った合同条件はどれですか。`, txtOpt(CONG[t]),
      [...CONG.filter((_, i) => i !== t), '3つの角がそれぞれ等しい'].map(txtOpt), { fig, idea: '三角形の合同条件は3つ：3組の辺／2組の辺とその間の角／1組の辺とその両端の角。', steps: [`分かっていること：${given}`, ['3組の辺がすべて等しい。', '2組の辺と、その2辺に挟まれた角（∠B と ∠E）が等しい。', '1組の辺（BC と EF）と、その両端の角が等しい。'][t], `→ ${CONG[t]}`], verifyOpt: o => o.key === 'T' + CONG[t] });
  },
  () => {   // 合同とはいえないもの
    return qChoice('次のうち、△ABC ≡ △DEF といえないものはどれですか。', txtOpt('∠A = ∠D，∠B = ∠E，∠C = ∠F'),
      ['AB = DE，BC = EF，CA = FD', 'AB = DE，∠A = ∠D，∠B = ∠E', 'AB = DE，AC = DF，∠A = ∠D'].map(txtOpt), { idea: '合同条件には、少なくとも1組の辺が等しいことが必要。', steps: ['3つの角が等しいだけでは、形は同じでも大きさが違う（相似）かもしれない。'], verifyOpt: o => o.key === 'T∠A = ∠D，∠B = ∠E，∠C = ∠F' });
  });
out('T1G-3-4', '証明を書く単元のため（あとでAI採点で）');

function figIso(base, askTop) {
  const F = Fig({ aria: '二等辺三角形の図', h: 190 });
  F.P('B', -1, 0).P('C', 1, 0).P('A', 0, Math.tan(d2r(base))).poly(['A', 'B', 'C']).ticks('A', 'B').ticks('A', 'C');
  if (askTop) { F.ang('A', 'B', 'C', base + '°', base).ang('B', 'A', 'C', 'x', 180 - 2 * base, { ans: true }); }
  else { F.ang('B', 'A', 'C', (180 - 2 * base) + '°', 180 - 2 * base).ang('A', 'B', 'C', 'x', base, { ans: true }); }
  F.claim({ k: 'len2', p: [['A', 'B'], ['A', 'C']] });
  return F.done();
}
gen('T1G-4-1',
  () => {
    const t = ri(1, 2);
    if (t === 1) { const top = 2 * ri(10, 70), b = (180 - top) / 2; return qNum(`頂角が ${top}${deg} の二等辺三角形の底角を求めなさい。`, F_(b), { post: deg, fig: figIso(b, false), idea: '二等辺三角形の2つの底角は等しい。三角形の内角の和は 180°。',
      steps: [`2つの底角の和：180° − ${top}° = ${180 - top}°`, `底角は等しいので 2 で割る：${180 - top}° ÷ 2 = ${b}°`], verify: v => v.mul(F_(2)).add(F_(top)).eq(F_(180)) }); }
    const base = ri(20, 80); return qNum(`底角が ${base}${deg} の二等辺三角形の頂角を求めなさい。`, F_(180 - 2 * base), { post: deg, fig: figIso(base, true), idea: '二等辺三角形の2つの底角は等しい。三角形の内角の和は 180°。',
      steps: [`底角は2つとも ${base}°`, `頂角 = 180° − ${base}° × 2 = ${180 - 2 * base}°`], verify: v => v.add(F_(2 * base)).eq(F_(180)) });
  },
  () => {   // 二等辺三角形の外角
    const base = ri(25, 75), top = 180 - 2 * base;
    const F = Fig({ aria: '二等辺三角形と外角の図', h: 190 });
    F.P('B', -1, 0).P('C', 1, 0).P('A', 0, Math.tan(d2r(base))).P('D', 1.7, 0, false).poly(['A', 'B', 'C']).seg('C', 'D').ticks('A', 'B').ticks('A', 'C');
    F.ang('B', 'A', 'C', top + '°', top).ang('A', 'C', 'D', 'x', 180 - base, { ans: true });
    F.claim({ k: 'len2', p: [['A', 'B'], ['A', 'C']] });
    return qNum(`AB = AC の二等辺三角形 ABC で、頂角 ∠A = ${top}${deg} です。辺 BC を C の側に延ばしたときにできる外角 ∠<i>x</i> を求めなさい。`, F_(180 - base), { post: deg, fig: F.done(),
      idea: '底角は等しい。外角 ＝ 隣の内角を 180° から引いた角（隣にない2つの内角の和）。',
      steps: [`底角：(180° − ${top}°) ÷ 2 = ${base}°`, `x = 180° − ${base}° = ${180 - base}°`, `（確かめ：${top}° + ${base}° = ${180 - base}°）`], verify: v => v.add(F_(base)).eq(F_(180)) });
  });
const RCONG = ['斜辺と1つの鋭角がそれぞれ等しい', '斜辺と他の1辺がそれぞれ等しい'];
gen('T1G-4-2',
  () => {
    const t = ri(0, 1);
    const given = t === 0 ? '∠C = ∠F = 90°，AB = DE，∠A = ∠D' : '∠C = ∠F = 90°，AB = DE，BC = EF';
    const fig = figTwoTri({ right: true, sides: t === 0 ? [['AB', 1], ['DE', 1]] : [['AB', 1], ['DE', 1], ['BC', 2], ['EF', 2]], angs: t === 0 ? [['A', 0], ['D', 0]] : [] });
    return qChoice(`△ABC と △DEF で、${given} のとき、使える直角三角形の合同条件はどれですか。`, txtOpt(RCONG[t]),
      [RCONG[1 - t], '2組の辺とその間の角がそれぞれ等しい', '3つの角がそれぞれ等しい'].map(txtOpt), { fig, idea: '直角三角形の合同条件：斜辺と1つの鋭角／斜辺と他の1辺。', steps: ['直角三角形では、斜辺（直角の向かいの辺）が等しいかをまず見る。', `分かっていること：${given}`, t === 0 ? '斜辺 AB = DE と、鋭角 ∠A = ∠D' : '斜辺 AB = DE と、他の1辺 BC = EF', `→ ${RCONG[t]}`], verifyOpt: o => o.key === 'T' + RCONG[t] });
  });
gen('T1G-4-3',
  () => {
    const A = ri(40, 140), what = pick(['∠B', '∠C']);
    const ans = what === '∠B' ? 180 - A : A;
    const Fg = Fig({ aria: '平行四辺形の図', h: 180 });
    Fg.P('B', 0, 0).P('C', 1.6, 0).Q('A', pol(1, 180 - A)).Q('D', add2(pol(1, 180 - A), [1.6, 0])).poly(['A', 'B', 'C', 'D']).arrows('A', 'D').arrows('B', 'C').arrows('A', 'B', 2).arrows('D', 'C', 2);
    Fg.ang('D', 'A', 'B', A + deg, A);
    if (what === '∠B') Fg.ang('A', 'B', 'C', 'x', ans, { ans: true }); else Fg.ang('B', 'C', 'D', 'x', ans, { ans: true });
    Fg.claim({ k: 'par', p: [['A', 'D'], ['B', 'C']] }).claim({ k: 'par', p: [['A', 'B'], ['D', 'C']] });
    return qNum(`平行四辺形 ABCD で ∠A = ${A}${deg} のとき、${what} を求めなさい。`, F_(ans), { post: deg, fig: Fg.done(), idea: '平行四辺形の対角は等しく、隣り合う角の和は 180°（AD // BC の同側内角）。',
      steps: what === '∠B' ? [`∠A と ∠B は隣り合う角`, `∠B = 180° − ${A}° = ${180 - A}°`] : [`∠A と ∠C は向かい合う角（対角）`, `∠C = ∠A = ${A}°`], verify: v => { const ang = { A, B: 180 - A, C: A, D: 180 - A }; return ang.A + ang.B + ang.C + ang.D === 360 && v.eq(F_(ang[what[1]])); } });
  },
  () => qChoice('四角形 ABCD が平行四辺形になるとは限らないものはどれですか。', txtOpt('AB // DC，AD = BC'),
    ['AB // DC，AB = DC', '2本の対角線がそれぞれの中点で交わる', 'AB = DC，AD = BC'].map(txtOpt), { idea: '平行四辺形になる条件：2組の対辺が平行／2組の対辺が等しい／2組の対角が等しい／対角線がそれぞれの中点で交わる／1組の対辺が平行で等しい。', steps: ['1組の辺が平行で、別の1組が等しいだけでは、台形（等脚台形）のこともある。'], verifyOpt: o => o.key === 'TAB // DC，AD = BC' }));
gen('T1G-4-4',
  () => {   // 台形の対角線：△ABC = △DBC を使う
    const [a, b] = pick([[2, 3], [1, 2], [3, 4], [2, 5], [3, 5], [1, 3]]), S1 = (a + b) * ri(2, 8), S2 = S1 * b / (a + b), ans = S1 - S2;
    const h = 1.2, sc = 1.8 / b, F = Fig({ aria: '台形と対角線の図', h: 190 }), x0 = 0.25;
    F.P('B', 0, 0).P('C', b * sc, 0).P('A', x0, h).P('D', x0 + a * sc, h);
    F.Q('O', meet(F.pts.A, F.pts.C, F.pts.B, F.pts.D), true, 270);
    F.fillPoly(['D', 'O', 'C']).poly(['A', 'B', 'C', 'D']).seg('A', 'C').seg('B', 'D').arrows('A', 'D').arrows('B', 'C');
    F.claim({ k: 'par', p: [['A', 'D'], ['B', 'C']] }).claim({ k: 'area', p: ['A', 'B', 'C'], v: S1 }).claim({ k: 'area', p: ['O', 'B', 'C'], v: S2 }).claim({ k: 'area', p: ['D', 'O', 'C'], v: ans, ans: true });
    return qNum(`AD // BC の台形 ABCD で、対角線の交点を O とします。△ABC = ${S1} cm<sup>2</sup>，△OBC = ${S2} cm<sup>2</sup> のとき、△DOC の面積を求めなさい。`, F_(ans), { post: ' cm<sup>2</sup>', fig: F.done(),
      idea: '底辺が同じで、高さが同じ（AD // BC）三角形は面積が等しい：△ABC = △DBC。',
      steps: ['△ABC と △DBC は、底辺 BC が共通で、AD // BC なので高さも等しい', `△DBC = △ABC = ${S1} cm<sup>2</sup>`, `△DOC = △DBC − △OBC = ${S1} − ${S2} = ${ans} cm<sup>2</sup>`],
      hint: '△ABC と同じ面積の三角形を、底辺 BC で探してみよう。', verify: v => v.add(F_(S2)).eq(F_(S1)) });
  },
  () => {   // 平行四辺形の中の三角形
    const w = ri(4, 12), hh = ri(3, 9), S = w * hh, t = pick([0.3, 0.45, 0.6, 0.75]), sk = pick([0.4, 0.7, 1]);
    const F = Fig({ aria: '平行四辺形と三角形の図', h: 180 }), k = 2 / w;
    F.P('B', 0, 0).P('C', w * k, 0).P('A', sk * hh * k * 0.6, hh * k).P('D', w * k + sk * hh * k * 0.6, hh * k);
    F.Q('P', lerp2(F.pts.A, F.pts.D, t), true, 90).fillPoly(['P', 'B', 'C']).poly(['A', 'B', 'C', 'D']).seg('P', 'B').seg('P', 'C');
    F.claim({ k: 'par', p: [['A', 'D'], ['B', 'C']] }).claim({ k: 'area', p: ['A', 'B', 'C', 'D'], v: S }).claim({ k: 'area', p: ['P', 'B', 'C'], v: S / 2, ans: true });
    return qNum(`面積が ${S} cm<sup>2</sup> の平行四辺形 ABCD があります。辺 AD 上に点 P をとるとき、△PBC の面積を求めなさい。`, F_(S, 2), { post: ' cm<sup>2</sup>', fig: F.done(),
      idea: 'P が AD 上のどこにあっても、AD // BC なので △PBC の高さは平行四辺形の高さと同じ。',
      steps: ['△PBC と平行四辺形は、底辺 BC と高さが同じ', '三角形の面積 ＝ 底辺 × 高さ ÷ 2 なので、平行四辺形の半分', `${S} ÷ 2 = ${fh(F_(S, 2))} cm<sup>2</sup>`],
      hint: 'P を A まで動かしても、△PBC の面積は変わらない。', verify: v => v.mul(F_(2)).eq(F_(S)) });
  },
  () => {   // 台形：高さが同じ三角形の面積の比 ＝ 底辺の比
    const [a, b] = pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 7], [4, 7]]), S = a * ri(2, 9), ans = S * b / a;
    const sc = 2 / b, F = Fig({ aria: '台形と三角形の図', h: 190 }), x0 = pick([0.15, 0.35, 0.5]) * (b - a) * sc;
    F.P('B', 0, 0).P('C', b * sc, 0).P('A', x0, 1.1).P('D', x0 + a * sc, 1.1);
    F.fillPoly(['A', 'B', 'D']).poly(['A', 'B', 'C', 'D']).seg('B', 'D').seg('A', 'C', 'dash').arrows('A', 'D').arrows('B', 'C');
    F.len('A', 'D', `${a} cm`, a).len('B', 'C', `${b} cm`, b);
    F.claim({ k: 'par', p: [['A', 'D'], ['B', 'C']] }).claim({ k: 'area', p: ['A', 'B', 'D'], v: S }).claim({ k: 'area', p: ['A', 'B', 'C'], v: ans, ans: true });
    return qNum(`AD // BC の台形 ABCD で、AD = ${a} cm，BC = ${b} cm です。△ABD = ${S} cm<sup>2</sup> のとき、△ABC の面積を求めなさい。`, F_(ans), { post: ' cm<sup>2</sup>', fig: F.done(),
      idea: 'AD // BC なので、△ABD（底辺 AD）と △ABC（底辺 BC）は高さが同じ。高さが同じなら、面積の比 ＝ 底辺の比。',
      steps: [`△ABD : △ABC = AD : BC = ${a} : ${b}`, `△ABC = ${S} × ${fracHTML(b, a)} = ${ans} cm<sup>2</sup>`], hint: '2つの三角形の高さは、どちらも台形の高さと同じ。', verify: v => v.mul(F_(a)).eq(F_(S * b)) });
  });
/** 3つの線分で三角形ができるかのヒント図（できる場合・できない場合を並べる） */
function hintTriIneq() {
  const F = Fig({ aria: '三角形ができる場合とできない場合の図', w: 300, h: 230 }), T = triSSS(2, 1.1, 1.3);
  F.Q('B', T.B, false).Q('C', T.C, false).Q('A', T.A, false).poly(['A', 'B', 'C']).len('B', 'A', 'a', undefined, { away: 'C' }).len('C', 'A', 'b', undefined, { away: 'B' }).len('B', 'C', 'c', undefined, { away: 'A' });
  const y = -1.75, L = [0, y], R = [2.2, y];
  F.Q('L', L, false).Q('R', R, false).Q('U', add2(L, pol(0.8, 40)), false).Q('V', add2(R, pol(0.9, 135)), false).seg('L', 'R').seg('L', 'U').seg('R', 'V');
  F.len('L', 'U', 'a', undefined, { away: 'R' }).len('R', 'V', 'b', undefined, { away: 'L' }).len('L', 'R', 'c', undefined, { away: 'U' });
  F.text(3.3, 0.55, 'a ＋ b ＞ c', FC.given, 12).text(3.3, 0.2, '→ できる', FC.text, 12).text(3.3, y + 0.55, 'a ＋ b ≦ c', FC.given, 12).text(3.3, y + 0.2, '→ 届かない', FC.text, 12);
  return { text: 'いちばん長い辺 c と、残り2辺の和 a ＋ b を比べよう。', html: F.svg(), data: { pts: F.pts, claims: [], labels: F.labels, geo: F.geo, ambig: !!F.ambig } };
}
gen('T1G-4-5',
  () => {   // 3辺で三角形ができるか
    for (let k = 0; k < 40; k++) {
      const sets = []; const okSet = () => { const a = ri(2, 12), b = ri(2, 12), c = ri(Math.abs(a - b) + 1, a + b - 1); return [a, b, c]; };
      const ngSet = () => { const a = ri(1, 8), b = ri(1, 8); return [a, b, a + b + ri(0, 3)]; };
      const ok = okSet(); const ngs = [ngSet(), ngSet(), ngSet()];
      const key = s => [...s].sort((p, q) => p - q).join(',');
      if (new Set([ok, ...ngs].map(key)).size < 4) continue;
      const tri = s => { const [a, b, c] = [...s].sort((p, q) => p - q); return a + b > c; };
      return qChoice('3つの線分の長さが次のとき、三角形を作ることができるのはどれですか。', txtOpt(shuffle(ok).join(' cm，') + ' cm'), ngs.map(s => txtOpt(shuffle(s).join(' cm，') + ' cm')),
        { hint: hintTriIneq(), idea: '3つの線分で三角形ができるのは、いちばん長い辺 ＜ 残り2辺の和 のとき。', steps: ['それぞれ、いちばん長い辺と残り2辺の和を比べる。', (([p0, p1, p2]) => `${p0} + ${p1} = ${p0 + p1} ＞ ${p2} なので、${p0} cm，${p1} cm，${p2} cm は三角形ができる。`)([...ok].sort((p, q) => p - q))], verifyOpt: o => tri(o.html.replace(/ cm/g, '').split('，').map(Number)) });
    }
    return null;
  });

// ======== 体系数学2 代数編 ========
gen('T2A-1-1',
  () => {   // (x+a)(x+b)
    const a = nz(-9, 9), b = nz(-9, 9), A = P.lin(1, a), Bp = P.lin(1, b), right = A.mul(Bp);
    return qChoice('次の式を展開しなさい。', polyOpt(right), [P.v('x', 1, 2).add(P.c(a * b)), P.v('x', 1, 2).add(P.v('x', a * b)).add(P.c(a + b)), A.mul(P.lin(1, -b)), P.v('x', 1, 2).add(P.v('x', a + b)).add(P.c(-a * b))].map(polyOpt),
      { expr: `(${A.html()})(${Bp.html()})`, idea: '(x + a)(x + b) ＝ x² + (a + b)x + ab', steps: [`<i>x</i><sup>2</sup> + {${nstr(a)} + ${pn(b)}}<i>x</i> + ${pn(a)} × ${pn(b)}`.replace(/[{]/g, '(').replace(/[}]/g, ')'), `= ${right.html()}`], verifyOpt: o => sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(Bp.eval(e))) });
  },
  () => {   // (ax+b)^2, (x+a)(x−a)
    const t = ri(1, 2), a = ri(1, 4), b = nz(-9, 9);
    const A = t === 1 ? P.lin(a, b) : P.lin(1, Math.abs(b)), Bp = t === 1 ? A : P.lin(1, -Math.abs(b));
    const right = A.mul(Bp);
    return qChoice('次の式を展開しなさい。', polyOpt(right), [P.v('x', a * a, 2).add(P.c(b * b)), P.v('x', a * a, 2).add(P.v('x', a * b)).add(P.c(b * b)), right.add(P.v('x', 2 * b)), P.v('x', 1, 2).add(P.c(b * b))].map(polyOpt),
      { expr: t === 1 ? `(${A.html()})<sup>2</sup>` : `(${A.html()})(${Bp.html()})`, idea: t === 1 ? '(a + b)² ＝ a² + 2ab + b²' : '(x + a)(x − a) ＝ x² − a²',
        steps: t === 1 ? [`${a === 1 ? '<i>x</i>' : `(${a}<i>x</i>)`}<sup>2</sup> + 2 × ${cpre(a)}<i>x</i> × ${pn(b)} + ${pn(b)}<sup>2</sup>`, `= ${right.html()}`] : [`<i>x</i><sup>2</sup> − ${Math.abs(b)}<sup>2</sup>`, `= ${right.html()}`], verifyOpt: o => sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(Bp.eval(e))) });
  });

gen('T2A-1-2',
  () => {   // x^2 + px + q を因数分解
    const a = nz(-9, 9), b = nz(-9, 9), right = P.lin(1, a).mul(P.lin(1, b));
    const fac = (p, q) => ({ html: `(${P.lin(1, p).html()})(${P.lin(1, q).html()})`, key: 'F' + [p, q].sort((m, n) => m - n).join(','), poly: P.lin(1, p).mul(P.lin(1, q)) });
    return qChoice('次の式を因数分解しなさい。', fac(a, b), [fac(-a, -b), fac(a, -b), fac(-a, b), fac(a + b, 1), fac(a * b, 1)],
      { expr: right.html(), idea: 'x² + px + q は、足して p、掛けて q になる2つの数を探す。', steps: [`足して ${nstr(a + b)}、掛けて ${nstr(a * b)} になる2つの数は ${nstr(a)} と ${nstr(b)}`, `${right.html()} = ${fac(a, b).html}`], verifyOpt: o => o.poly.eq(right) });
  },
  () => {   // 共通因数・平方の差
    const t = ri(1, 2);
    if (t === 1) { const k = ri(2, 6), a = nz(-6, 6); const right = P.v('x', k).mul(P.lin(1, a)); const f = (kk, p) => ({ html: `${kk}<i>x</i>(${P.lin(1, p).html()})`, key: 'F' + kk + ',' + p, poly: P.v('x', kk).mul(P.lin(1, p)) });
      return qChoice('次の式を因数分解しなさい。', f(k, a), [f(k, -a), f(1, a * k), f(k * 2, a), f(k, a * k)], { expr: right.html(), idea: '各項に共通な因数を、括弧の外にくくり出す。', steps: [`どの項にも ${k}<i>x</i> がある`, `${k}<i>x</i> × <i>x</i> + ${k}<i>x</i> × ${pn(a)}`, `= ${f(k, a).html}`], verifyOpt: o => o.poly.eq(right) }); }
    let a = ri(1, 4), b = ri(1, 9); if (gcd(a, b) !== 1) { a = 1; } const right = P.v('x', a * a, 2).sub(P.c(b * b));
    const f = (p, q, s) => ({ html: `(${P.lin(p, q).html()})(${P.lin(p, s).html()})`, key: 'F' + [p, q, s].join(','), poly: P.lin(p, q).mul(P.lin(p, s)) });
    return qChoice('次の式を因数分解しなさい。', f(a, b, -b), [f(a, -b, -b), f(a, b, b), f(a * a, b, -b), f(a, b * b, -1)], { expr: right.html(), idea: 'a² − b² ＝ (a + b)(a − b)', steps: [`${a === 1 ? '<i>x</i>' : `(${a}<i>x</i>)`}<sup>2</sup> − ${b}<sup>2</sup>`, `= ${f(a, b, -b).html}`], verifyOpt: o => o.poly.eq(right) });
  });

gen('T2A-1-3',
  () => {   // 工夫して計算
    const t = ri(1, 3), n = pick([10, 20, 30, 50, 100]), d = ri(1, 3);
    if (t === 1) return qNum('工夫して計算しなさい。', F_((n + d) * (n - d)), { expr: `${n + d} × ${n - d}`, idea: '(a + b)(a − b) ＝ a² − b² を使うと、暗算しやすい。', steps: [`${n + d} × ${n - d} = (${n} + ${d})(${n} − ${d})`, `= ${n}<sup>2</sup> − ${d}<sup>2</sup>`, `= ${n * n} − ${d * d} = ${n * n - d * d}`], verify: v => v.eq(F_(n * n - d * d)) });
    if (t === 2) return qNum('工夫して計算しなさい。', F_((n - d) * (n - d)), { expr: `${n - d}<sup>2</sup>`, idea: '(a − b)² ＝ a² − 2ab + b² を使うと、暗算しやすい。', steps: [`${n - d}<sup>2</sup> = (${n} − ${d})<sup>2</sup>`, `= ${n}<sup>2</sup> − 2 × ${n} × ${d} + ${d}<sup>2</sup>`, `= ${n * n} − ${2 * n * d} + ${d * d} = ${(n - d) ** 2}`], verify: v => v.eq(F_(n * n - 2 * n * d + d * d)) });
    const a = ri(51, 99), b = ri(1, 49);
    return qNum('工夫して計算しなさい。', F_(a * a - b * b), { expr: `${a}<sup>2</sup> − ${b}<sup>2</sup>`, idea: 'a² − b² ＝ (a + b)(a − b) を使うと、計算が楽になる。', steps: [`(${a} + ${b})(${a} − ${b})`, `= ${a + b} × ${a - b}`, `= ${(a + b) * (a - b)}`], verify: v => v.eq(F_((a + b) * (a - b))) });
  });

// ---- 根号（a√b の形） ----
function sqrtSimp(n) { let a = 1, b = n; for (let k = 2; k * k <= b; k++) while (b % (k * k) === 0) { b /= k * k; a *= k; } return [a, b]; }
const rad = (a, b) => b === 1 ? String(a) : `${a === 1 ? '' : a}√${b}`;
gen('T2A-2-1',
  () => {   // √a < n を満たす自然数の個数
    const n = ri(2, 6), m = ri(1, n - 1);
    // m < √a < n → m² < a < n²
    const cnt = n * n - m * m - 1;
    return qNum(`${m} &lt; √<i>a</i> &lt; ${n} を満たす自然数 <i>a</i> は何個ありますか。`, F_(cnt), { post: ' 個', idea: '正の数どうしなら、2乗しても大小は変わらない。', steps: [`それぞれ2乗して ${m}<sup>2</sup> &lt; <i>a</i> &lt; ${n}<sup>2</sup>`, `${m * m} &lt; <i>a</i> &lt; ${n * n}`, `<i>a</i> = ${m * m + 1}，…，${n * n - 1} の ${cnt} 個`], verify: v => { let c = 0; for (let a = 1; a < 200; a++) if (Math.sqrt(a) > m && Math.sqrt(a) < n) c++; return v.eq(F_(c)); } });
  },
  () => {   // 平方根の意味
    const k = ri(2, 15);
    return qChoice(`${k * k} の平方根はどれですか。`, txtOpt(`±${k}`), [`${k}`, `${MINUS}${k}`, `±${k * 2}`, `±√${k}`].map(txtOpt), { idea: '2乗すると a になる数が a の平方根。正の数の平方根は、正と負の2つある。', steps: [`${k}<sup>2</sup> = ${k * k}，(${MINUS}${k})<sup>2</sup> = ${k * k}`, `だから ${k * k} の平方根は ±${k}`], verifyOpt: o => o.key === `T±${k}` });
  },
  () => {   // 大小
    const a = ri(2, 9), b = a * a + pick([-2, -1, 1, 2]);
    const big = Math.sqrt(b) > a ? `√${b}` : String(a);
    return qChoice(`${a} と √${b} では、どちらが大きいですか。`, txtOpt(big), [txtOpt(big === String(a) ? `√${b}` : String(a)), txtOpt('同じ'), txtOpt('比べられない')], { idea: 'ふつうの数も √ の形に直して、ルートの中どうしを比べる。', steps: [`${a} = √${a * a}`, `${a * a} と ${b} では ${Math.max(a * a, b)} のほうが大きい`, `だから ${big} のほうが大きい`], verifyOpt: o => o.key === 'T' + (b > a * a ? `√${b}` : String(a)) });
  });

gen('T2A-2-2',
  () => {   // √m + √n = k√b （係数を答える）
    for (let k = 0; k < 40; k++) {
      const b = pick([2, 3, 5, 6, 7]), p = ri(1, 5), q = ri(1, 5), op = pick([1, -1]);
      if (op < 0 && p === q) continue;
      const m = p * p * b, n = q * q * b;
      const ans = p + op * q;
      return qNum(`次の計算をし、□√${b} の形で答えなさい。（□ の数を入力）`, F_(ans), { expr: `√${m} ${op > 0 ? '+' : MINUS} √${n}`, post: `√${b}`, idea: '√ の中をできるだけ小さい数にしてから、同じ √ どうしをまとめる。', steps: [`√${m} = √(${p * p} × ${b}) = ${rad(p, b) === String(p) ? p : rad(p, b)}`.replace('√(1 × ', '√(').replace(/√\((\d+)\)/, '√$1'), ...(q === 1 ? [] : [`√${n} = √(${q * q} × ${b}) = ${rad(q, b)}`]), `${rad(p, b)} ${op > 0 ? '+' : MINUS} ${rad(q, b)} = ${ans === 1 ? '' : ans === -1 ? MINUS : nstr(ans)}√${b}`],
        verify: v => Math.abs(v.toNumber() * Math.sqrt(b) - (Math.sqrt(m) + op * Math.sqrt(n))) < 1e-9 });
    }
    return null;
  },
  () => {   // √a × √b
    for (let k = 0; k < 40; k++) {
      const a = ri(2, 15), b = ri(2, 15), [c, d] = sqrtSimp(a * b);
      if (d === 1 || c === 1) continue;
      return qNum(`次の計算をし、□√${d} の形で答えなさい。（□ の数を入力）`, F_(c), { expr: `√${a} × √${b}`, post: `√${d}`, idea: '√a × √b ＝ √ab。そのあと √ の中の平方数を外に出す。', steps: [`√${a} × √${b} = √${a * b}`, `= √(${c * c} × ${d})`, `= ${rad(c, d)}`], verify: v => Math.abs(v.toNumber() * Math.sqrt(d) - Math.sqrt(a) * Math.sqrt(b)) < 1e-9 });
    }
    return null;
  },
  () => {   // 分母の有理化 k/√b
    const b = pick([2, 3, 5, 6, 7]), m = ri(1, 4), k = b * m;
    return qNum(`次の数の分母を有理化し、□√${b} の形で答えなさい。（□ の数を入力）`, F_(m), { expr: fracHTML(k, '√' + b), post: `√${b}`, idea: '分母と分子に同じ √ を掛けて、分母を √ のない数にする。', steps: [`${fracHTML(k + ' × √' + b, '√' + b + ' × √' + b)}`, `= ${fracHTML(k + '√' + b, b)}`, `= ${rad(m, b)}`], verify: v => Math.abs(v.toNumber() * Math.sqrt(b) - k / Math.sqrt(b)) < 1e-9 });
  });

gen('T2A-2-3',
  () => {
    const sq = ri(2, 12), nonSq = pick([2, 3, 5, 6, 7, 8, 10, 11]);
    const rationals = shuffle([`√${sq * sq}`, `${fracHTML(ri(1, 9), ri(2, 9))}`, `${MINUS}${ri(1, 20)}`, `0.${ri(1, 9)}`, `√${fracHTML(ri(1, 3) ** 2, ri(2, 3) ** 2)}`]).slice(0, 3);
    return qChoice('次の数のうち、無理数はどれですか。', txtOpt(`√${nonSq}`), rationals.map(txtOpt), { idea: '分数（整数 ÷ 整数）で表せない数が無理数。√ の中が平方数なら有理数。', steps: [`√${nonSq} は、${nonSq} が平方数ではないので分数で表せない → 無理数`, `√${sq * sq} = ${sq} のように、ほかは整数や分数で表せる`], verifyOpt: o => o.key === `T√${nonSq}` });
  });

gen('T2A-2-4',
  () => {   // 有効数字
    const digits = ri(100, 999), exp = ri(3, 5), n = digits * Math.pow(10, exp - 2);
    const s = String(digits);
    return qChoice(`ある長さの測定値 ${n.toLocaleString('ja-JP').replace(/,/g, '')} m の有効数字が 3 桁のとき、正しい表し方はどれですか。`,
      txtOpt(`${s[0]}.${s.slice(1)} × 10<sup>${exp}</sup> m`), [`${s[0]}.${s.slice(1)} × 10<sup>${exp - 1}</sup> m`, `${s} × 10<sup>${exp}</sup> m`, `${s[0]}${s[1]}.${s[2]} × 10<sup>${exp}</sup> m`].map(txtOpt),
      { idea: '有効数字の数字を並べ、（整数部分が1桁の数）×（10 の累乗）の形で表す。', steps: [`有効数字 3 桁：${s[0]}，${s[1]}，${s[2]}`, `${n} = ${s[0]}.${s.slice(1)} × 10<sup>${exp}</sup>`], verifyOpt: o => { const m = o.html.match(/^([\d.]+) × 10<sup>(\d+)<\/sup>/); return Math.abs(Number(m[1]) * Math.pow(10, Number(m[2])) - n) < 1e-6 && Number(m[1]) >= 1 && Number(m[1]) < 10; } });
  });

gen('T2A-3-1',
  () => {   // 因数分解で解く
    const a = nz(-9, 9), b = ri0(-9, 9, [a]);
    const f = P.lin(1, -a).mul(P.lin(1, -b));
    const sol = (p, q) => ({ html: `<i>x</i> = ${[p, q].sort((m, n) => m - n).map(nstr).join('，')}`, key: 'S' + [p, q].sort((m, n) => m - n).join(','), vals: [p, q] });
    return qChoice('次の２次方程式を解きなさい。', sol(a, b), [sol(-a, -b), sol(a, -b), sol(-a, b), sol(a + b, a * b)],
      { expr: `${f.html()} = 0`, idea: '左辺を因数分解して、AB ＝ 0 なら A ＝ 0 または B ＝ 0 を使う。', steps: [`(${P.lin(1, -a).html()})(${P.lin(1, -b).html()}) = 0`, `${P.lin(1, -a).html()} = 0 または ${P.lin(1, -b).html()} = 0`, sol(a, b).html], verifyOpt: o => o.vals.every(v => f.eval({ x: F_(v) }).n === 0) && o.vals[0] !== o.vals[1] });
  },
  () => {   // (x+a)^2 = k
    const a = nz(-6, 6), k = pick([2, 3, 5, 7]);
    const sol = (p, q) => ({ html: `<i>x</i> = ${nstr(p)} ± √${q}`, key: 'S' + p + ',' + q, p, q });
    return qChoice('次の２次方程式を解きなさい。', sol(-a, k), [sol(a, k), { html: `<i>x</i> = ${nstr(-a + k)}，${nstr(-a - k)}`, key: 'X' + a, p: null }, sol(-a, k * k), sol(a, k * k)],
      { expr: `(${P.lin(1, a).html()})<sup>2</sup> = ${k}`, idea: '(　)² ＝ k なら、(　) ＝ ±√k。', steps: [`${P.lin(1, a).html()} = ±√${k}`, sol(-a, k).html], verifyOpt: o => o.p !== null && o.p !== undefined && [1, -1].every(s => { const x = o.p + s * Math.sqrt(o.q); return Math.abs((x + a) * (x + a) - k) < 1e-9; }) });
  },
  () => {   // 解の公式
    for (let k = 0; k < 40; k++) {
      const a = ri(1, 3), b = nz(-7, 7), c = nz(-6, 6), D = b * b - 4 * a * c;
      if (D <= 0) continue; const [s, t] = sqrtSimp(D); if (t === 1) continue;
      // x = (−b ± s√t) / 2a を約分
      const g = gcd(gcd(Math.abs(b), s), 2 * a);
      const num = (bb, ss) => `${bb === 0 ? '' : nstr(bb)} ± ${ss === 1 ? '' : ss}√${t}`;
      const mk = (bb, ss, den) => ({ html: `<i>x</i> = ${den === 1 ? num(bb, ss) : fracHTML(num(bb, ss), den)}`, key: 'Q' + bb + ',' + ss + ',' + den, bb, ss, den });
      const right = mk(-b / g, s / g, 2 * a / g);
      const f = P.v('x', a, 2).add(P.v('x', b)).add(P.c(c));
      return qChoice('次の２次方程式を解きなさい。', right, [mk(b / g, s / g, 2 * a / g), mk(-b, s, a), mk(-b / g, s / g * 2, 2 * a / g), mk(-b, D, 2 * a)],
        { expr: `${f.html()} = 0`, idea: '因数分解できないときは、解の公式 x ＝ (−b ± √(b² − 4ac)) / 2a を使う。',
          steps: [`a = ${a}，b = ${nstr(b)}，c = ${nstr(c)}`, `<i>x</i> = ${fracHTML(`${nstr(-b)} ± √(${pn(b)}<sup>2</sup> − 4 × ${a} × ${pn(c)})`, `2 × ${a}`)}`, `= ${fracHTML(`${nstr(-b)} ± √${D}`, 2 * a)}`, `= ${fracHTML(`${nstr(-b)} ± ${s === 1 ? '' : s}√${t}`, 2 * a)}`, right.html], verifyOpt: o => [1, -1].every(sg => { const x = (o.bb + sg * o.ss * Math.sqrt(t)) / o.den; return Math.abs(a * x * x + b * x + c) < 1e-9; }) });
    }
    return null;
  });

gen('T2A-3-2',
  () => {   // 連続する整数
    const n = ri(3, 15);
    return qNum(`連続する2つの正の整数があります。それぞれを2乗した数の和が ${n * n + (n + 1) * (n + 1)} のとき、小さいほうの数を求めなさい。`, F_(n),
      { idea: '小さいほうを x として、大きいほうは x + 1。式を作って解き、問題に合う解を選ぶ。',
        steps: [`<i>x</i><sup>2</sup> + (<i>x</i> + 1)<sup>2</sup> = ${n * n + (n + 1) ** 2}`, `2<i>x</i><sup>2</sup> + 2<i>x</i> + 1 = ${n * n + (n + 1) ** 2}`, `<i>x</i><sup>2</sup> + <i>x</i> − ${n * (n + 1)} = 0`, `(<i>x</i> − ${n})(<i>x</i> + ${n + 1}) = 0`, `<i>x</i> = ${n}，${MINUS}${n + 1}。正の整数なので ${n}`], verify: v => v.isInt() && v.n > 0 && v.n * v.n + (v.n + 1) ** 2 === n * n + (n + 1) * (n + 1) });
  },
  () => {   // 長方形の土地と道
    const w = ri(8, 20), h = ri(6, 16), x = ri(1, Math.min(w, h) - 3);
    const area = (w - x) * (h - x);
    return qNum(`縦 ${h} m，横 ${w} m の長方形の花だんに、同じ幅の道を縦と横に1本ずつ通します。道を除いた花だんの面積が ${area} m<sup>2</sup> のとき、道の幅は何 m ですか。`, F_(x),
      { post: ' m', idea: '道を端に寄せても、残りの花だんの面積は変わらない。残りは縦 (h − x)、横 (w − x) の長方形。', hint: (() => { const F = Fig({ aria: '道を端に寄せた図', h: 170 }); F.P('A', 0, 0, false).P('B', w, 0, false).P('C', w, h, false).P('D', 0, h, false).P('E', w - x, 0, false).P('G', w - x, h - x, false).P('H', 0, h - x, false).P('I', w - x, h, false).P('J', w, h - x, false);
          F.fillPoly(['A', 'E', 'G', 'H']).poly(['A', 'B', 'C', 'D']).seg('E', 'I', 'thin').seg('H', 'J', 'thin').len('D', 'C', `${w} m`, w).len('B', 'C', `${h} m`, h).text(w - x / 2, -0.9, 'x', FC.ask).text(-0.9, h - x / 2, 'x', FC.ask);
          return { text: '道を右と上の端に寄せると、残りの花だんは1つの長方形になる。', html: F.svg(), data: null }; })(),
        steps: [`(${w} − <i>x</i>)(${h} − <i>x</i>) = ${area}`, `<i>x</i><sup>2</sup> − ${w + h}<i>x</i> + ${w * h - area} = 0`, `(<i>x</i> − ${x})(<i>x</i> − ${w + h - x}) = 0`, `<i>x</i> = ${x}，${w + h - x}。道の幅は ${Math.min(w, h)} m より小さいので ${x}`], verify: v => v.isInt() && v.n > 0 && v.n < Math.min(w, h) && (w - v.n) * (h - v.n) === area });
  });

gen('T2A-4-1',
  () => {
    const a = nz(-4, 4), x1 = nz(-4, 4), x2 = ri0(-5, 5, [0, x1]);
    return qNum(`<i>y</i> は <i>x</i> の2乗に比例し、<i>x</i> = ${nstr(x1)} のとき <i>y</i> = ${nstr(a * x1 * x1)} です。<i>x</i> = ${nstr(x2)} のときの <i>y</i> の値を求めなさい。`, F_(a * x2 * x2),
      { pre: '<i>y</i> =', idea: 'y ＝ ax² とおき、分かっている x と y を代入して a を求める。',
        steps: [`${nstr(a * x1 * x1)} = <i>a</i> × ${pn(x1)}<sup>2</sup> より <i>a</i> = ${nstr(a)}`, `<i>y</i> = ${P.v('x', a, 2).html()} に <i>x</i> = ${nstr(x2)} を代入`, `<i>y</i> = ${nstr(a)} × ${pn(x2)}<sup>2</sup> = ${nstr(a * x2 * x2)}`], verify: v => v.mul(F_(x1 * x1)).eq(F_(a * x1 * x1 * x2 * x2)) });
  });
gen('T2A-4-2',
  () => {
    const as = pickN([F_(2), F_(-1), F_(1, 2), F_(-3), F_(3), F_(-1, 3), F_(4), F_(-2, 3)], 4);
    const pos = pick(['下に開いている（上に凸の）', '開き方がいちばん小さい（いちばん細い）']);
    let idx;
    if (pos.startsWith('下')) { const neg = as.filter(a => a.isNeg()); if (neg.length !== 1) return null; idx = as.indexOf(neg[0]); }
    else { const mx = Math.max(...as.map(a => Math.abs(a.toNumber()))); if (as.filter(a => Math.abs(a.toNumber()) === mx).length !== 1) return null; idx = as.findIndex(a => Math.abs(a.toNumber()) === mx); }
    const opt = a => ({ html: `<i>y</i> = ${P.v('x', a, 2).html()}`, key: 'A' + a.n + '/' + a.d, a });
    return qChoice(`次の関数のうち、グラフが${pos}ものはどれですか。`, opt(as[idx]), as.filter((_, i) => i !== idx).map(opt),
      { idea: 'y ＝ ax² のグラフは、a ＜ 0 なら下に開く。a の絶対値が大きいほど開き方は小さい（細い）。', steps: [pos.startsWith('下') ? `a が負の数なのは ${opt(as[idx]).html}` : `a の絶対値がいちばん大きいのは ${opt(as[idx]).html}`], verifyOpt: o => pos.startsWith('下') ? o.a.isNeg() : as.every(b => Math.abs(b.toNumber()) <= Math.abs(o.a.toNumber())) });
  });
gen('T2A-4-3',
  () => {   // 変化の割合
    const a = nz(-4, 4), p = ri(-5, 4), q = ri(p + 1, 6);
    return qNum(`関数 <i>y</i> = ${P.v('x', a, 2).html()} で、<i>x</i> が ${nstr(p)} から ${nstr(q)} まで増加するときの変化の割合を求めなさい。`, F_(a * (p + q)),
      { idea: '変化の割合 ＝（y の増加量）÷（x の増加量）', steps: [`<i>x</i> = ${nstr(p)} のとき <i>y</i> = ${nstr(a * p * p)}、<i>x</i> = ${nstr(q)} のとき <i>y</i> = ${nstr(a * q * q)}`, `${fracHTML(`${nstr(a * q * q)} − ${pn(a * p * p)}`, `${nstr(q)} − ${pn(p)}`)} = ${fracHTML(nstr(a * q * q - a * p * p), q - p)} = ${nstr(a * (p + q))}`], verify: v => v.eq(F_(a * q * q - a * p * p, q - p)) });
  },
  () => {   // 変域
    const a = nz(-3, 3), p = ri(-4, 0), q = ri(1, 4), what = pick(['最大値', '最小値']);
    const vals = []; for (let x = p; x <= q; x++) vals.push(a * x * x);   // 整数点＋頂点0で十分（x² は区間の端か 0 で最大・最小）
    const ans = what === '最大値' ? Math.max(...vals) : Math.min(...vals);
    return qNum(`関数 <i>y</i> = ${P.v('x', a, 2).html()} で、<i>x</i> の変域が ${nstr(p)} ≦ <i>x</i> ≦ ${q} のとき、<i>y</i> の${what}を求めなさい。`, F_(ans),
      { idea: 'グラフをかいて考える。x の変域が 0 を含むときは、y ＝ 0 が最小（a ＜ 0 なら最大）になる。',
        steps: [`<i>x</i> = ${nstr(p)} のとき <i>y</i> = ${nstr(a * p * p)}、<i>x</i> = ${q} のとき <i>y</i> = ${nstr(a * q * q)}`, `<i>x</i> = 0 も変域に入るので、<i>x</i> = 0 のとき <i>y</i> = 0 も考える`, `${what}は ${nstr(ans)}`], verify: v => { // 別の確かめ方：①その値になる x が変域の中にある ②変域の中の細かい点すべてで、その値をこえない（下回らない）
        const r = v.toNumber() / a; if (r < 0) return false; const xs = [Math.sqrt(r), -Math.sqrt(r)]; if (!xs.some(x => x >= p - 1e-12 && x <= q + 1e-12)) return false;
        for (let i = 0; i <= 2000; i++) { const x = p + (q - p) * i / 2000, y = a * x * x; if (what === '最大値' ? y > v.toNumber() + 1e-9 : y < v.toNumber() - 1e-9) return false; } return true; } });
  });
gen('T2A-4-4',
  () => {   // 放物線と直線の交点
    for (let k = 0; k < 40; k++) {
      const a = pick([1, 2, F_(1, 2)].map(v => v instanceof Fr ? v : F_(v))), x1 = nz(-4, 4), x2 = ri0(-4, 4, [x1]);
      const y1 = a.mul(F_(x1 * x1)), y2 = a.mul(F_(x2 * x2));
      const m = y2.sub(y1).div(F_(x2 - x1)), b = y1.sub(m.mul(F_(x1)));
      if (!m.isInt() || !b.isInt()) continue;
      const big = Math.max(x1, x2);
      return qNum(`放物線 <i>y</i> = ${P.v('x', a, 2).html()} と直線 <i>y</i> = ${P.lin(m, b).html()} の交点のうち、<i>x</i> 座標が大きいほうの <i>x</i> 座標を求めなさい。`, F_(big),
        { idea: '交点は、2つの式を両方満たす点。y を消して x の２次方程式を解く。',
          steps: [`${P.v('x', a, 2).html()} = ${P.lin(m, b).html()}`, `${P.v('x', a, 2).sub(P.lin(m, b)).html()} = 0`, `<i>x</i> = ${nstr(Math.min(x1, x2))}，${nstr(big)}`, `大きいほうは ${nstr(big)}`], verify: v => a.mul(v).mul(v).eq(m.mul(v).add(b)) && [x1, x2].every(z => z <= v.toNumber()) });
    }
    return null;
  },
  () => {   // 落下（y = 5x²）
    const t = ri(1, 6);
    return qNum(`ボールを落とすと、落ち始めてから <i>x</i> 秒間に落ちる距離は約 <i>y</i> = 5<i>x</i><sup>2</sup> (m) です。${5 * t * t} m 落ちるのは何秒後ですか。`, F_(t), { post: ' 秒後', idea: 'y に数を入れて、x の方程式を解く。時間なので x ＞ 0。', steps: [`5<i>x</i><sup>2</sup> = ${5 * t * t}`, `<i>x</i><sup>2</sup> = ${t * t}`, `<i>x</i> ＞ 0 なので <i>x</i> = ${t}`], verify: v => v.n > 0 && F_(5).mul(v).mul(v).eq(F_(5 * t * t)) });
  });
out('T2A-4-5', 'いろいろな関数はグラフを見て考える問題が中心のため');

gen('T2A-5-1',
  () => {   // 相対度数
    const n = pick([20, 25, 40, 50]), f = ri(1, n / 2);
    const ans = F_(f, n);
    return qNum(`クラスの ${n} 人のうち、ある階級の度数が ${f} 人でした。この階級の相対度数を小数で求めなさい。`, ans, { style: 'dec', idea: '相対度数 ＝ その階級の度数 ÷ 度数の合計', steps: [`${f} ÷ ${n} = ${ans.toNumber()}`], verify: v => v.mul(F_(n)).eq(F_(f)) });
  });
gen('T2A-5-2',
  () => {
    const n = pick([5, 6, 7, 8]), data = Array.from({ length: n }, () => ri(1, 20)), what = pick(['平均値', '中央値']);
    const s = [...data].sort((p, q) => p - q);
    let ans;
    if (what === '平均値') { ans = F_(data.reduce((p, q) => p + q, 0), n); if (!(ans.d === 1 || ans.d === 2 || ans.d === 4 || ans.d === 5)) return null; }
    else ans = n % 2 ? F_(s[(n - 1) / 2]) : F_(s[n / 2 - 1] + s[n / 2], 2);
    return qNum(`次のデータの${what}を求めなさい。<div style="margin-top:6px;font-size:18px">${data.join('，')}</div>`, ans, { style: 'dec',
      idea: what === '平均値' ? '平均値 ＝ 合計 ÷ 個数' : '中央値は、小さい順に並べたときの真ん中の値（偶数個なら、真ん中2つの平均）。',
      steps: what === '平均値' ? [`合計：${data.join(' + ')} = ${data.reduce((p, q) => p + q, 0)}`, `${data.reduce((p, q) => p + q, 0)} ÷ ${n} = ${ans.toNumber()}`] : [`小さい順：${s.join('，')}`, n % 2 ? `${n} 個なので、${(n + 1) / 2} 番目の ${s[(n - 1) / 2]}` : `${n} 個なので、${n / 2} 番目と ${n / 2 + 1} 番目の平均：(${s[n / 2 - 1]} + ${s[n / 2]}) ÷ 2 = ${ans.toNumber()}`],
      verify: v => { if (what === '平均値') return v.mul(F_(n)).eq(F_(data.reduce((p, q) => p + q, 0))); const r = [...data].sort((p, q) => q - p); return v.mul(F_(2)).eq(F_(r[Math.floor((n - 1) / 2)] + r[Math.ceil((n - 1) / 2)])); } });
  },
  () => {   // 最頻値
    for (let k = 0; k < 30; k++) {
      const vals = Array.from({ length: 8 }, () => ri(1, 9)); const cnt = {}; vals.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
      const mx = Math.max(...Object.values(cnt)); const modes = Object.keys(cnt).filter(k2 => cnt[k2] === mx);
      if (modes.length !== 1 || mx < 2) continue;
      return qNum(`ボカロ曲のおすすめ度（10点満点）のデータです。最頻値を求めなさい。<div style="margin-top:6px;font-size:18px">${vals.join('，')}</div>`, F_(Number(modes[0])), { post: ' 点', idea: '最頻値は、データの中でいちばん多く出てくる値。', steps: [`数えると、${modes[0]} が ${mx} 回でいちばん多い`], verify: v => vals.filter(x => x === v.n).length === mx });
    }
    return null;
  });
gen('T2A-5-3',
  () => {   // 四分位範囲（データの個数は 8 か 9 か 10 か 11）
    const n = pick([8, 9, 10, 11]), data = Array.from({ length: n }, () => ri(1, 30)).sort((p, q) => p - q);
    const med = a => a.length % 2 ? F_(a[(a.length - 1) / 2]) : F_(a[a.length / 2 - 1] + a[a.length / 2], 2);
    const lo = data.slice(0, Math.floor(n / 2)), hi = data.slice(Math.ceil(n / 2));
    const iqr = med(hi).sub(med(lo));
    return qNum(`次のデータの四分位範囲を求めなさい。<div style="margin-top:6px;font-size:18px">${data.join('，')}</div>`, iqr, { style: 'dec',
      idea: '四分位範囲 ＝ 第3四分位数（後半の中央値）− 第1四分位数（前半の中央値）。データが奇数個なら、真ん中の値は前半にも後半にも入れない。',
      steps: [`前半：${lo.join('，')} → 第1四分位数 ${med(lo).toNumber()}`, `後半：${hi.join('，')} → 第3四分位数 ${med(hi).toNumber()}`, `${med(hi).toNumber()} − ${med(lo).toNumber()} = ${iqr.toNumber()}`],
      verify: v => { // 別の計算：位置で求める（n=8: (2,3番目の平均),(6,7番目の平均) など）
        const q1 = n % 2 === 0 ? (n / 2) % 2 === 0 ? (data[n / 4 - 1] + data[n / 4]) / 2 : data[(n / 2 - 1) / 2] : ((n - 1) / 2) % 2 === 0 ? (data[(n - 1) / 4 - 1] + data[(n - 1) / 4]) / 2 : data[((n - 1) / 2 - 1) / 2];
        const rev = [...data].reverse();
        const q3 = n % 2 === 0 ? (n / 2) % 2 === 0 ? (rev[n / 4 - 1] + rev[n / 4]) / 2 : rev[(n / 2 - 1) / 2] : ((n - 1) / 2) % 2 === 0 ? (rev[(n - 1) / 4 - 1] + rev[(n - 1) / 4]) / 2 : rev[((n - 1) / 2 - 1) / 2];
        return Math.abs(v.toNumber() - (q3 - q1)) < 1e-9; } });
  });

// ---- 場合の数・確率（全部数え上げて確かめる） ----
function perms(arr, k) { if (k === 0) return [[]]; const out = []; arr.forEach((v, i) => perms(arr.filter((_, j) => j !== i), k - 1).forEach(p => out.push([v, ...p]))); return out; }
gen('T2A-6-1',
  () => {   // 並べ方・選び方
    const n = ri(4, 6), k = ri(2, 3), kind = pick(['並べ', '選び']);
    const names = ['勇者', '戦士', '魔法使い', '僧侶', '商人', '遊び人'].slice(0, n);
    let ans = 1; for (let i = 0; i < k; i++) ans *= n - i; if (kind === '選び') { let f = 1; for (let i = 2; i <= k; i++) f *= i; ans /= f; }
    const stem = kind === '並べ' ? `${names.join('・')}の ${n} 人から ${k} 人を選んで、1列に並べます。並べ方は何通りありますか。` : `${names.join('・')}の ${n} 人から、パーティーのメンバーを ${k} 人選びます。選び方は何通りありますか。`;
    return qNum(stem, F_(ans), { post: ' 通り', idea: kind === '並べ' ? '1番目は n 通り、2番目は残りの n − 1 通り…と、掛け算で数える（樹形図で確かめられる）。' : '並べ方を数えてから、同じ組の並べ方の数で割る。',
      hint: { text: `1人目が「${names[0]}」のとき、2人目は ${names.slice(1).join('・')} の ${n - 1} 通り。ほかの人が1人目のときも同じだけある。`, html: htable(null, [[names[0], names.slice(1).map(x => '─ ' + x).join('<br>')]]) },
      steps: (() => { const f = [...Array(k)].map((_, i) => n - i); const perm = f.reduce((x, y) => x * y, 1); const kf = [...Array(k)].map((_, i) => k - i);
        return kind === '並べ' ? [`${f.join(' × ')} = ${ans}`] : [`並べ方：${f.join(' × ')} = ${perm} 通り`, `同じ ${k} 人の並べ方は ${kf.join(' × ')} = ${kf.reduce((x, y) => x * y, 1)} 通りずつ重なる`, `${perm} ÷ ${kf.reduce((x, y) => x * y, 1)} = ${ans}`]; })(),
      verify: v => { const ps = perms(names, k); const c = kind === '並べ' ? ps.length : new Set(ps.map(p => [...p].sort().join())).size; return v.eq(F_(c)); } });
  },
  () => {   // 硬貨・カードで整数
    const digits = pickN([0, 1, 2, 3, 4, 5], ri(3, 4)), k = 2;
    const ps = perms(digits, k).filter(p => p[0] !== 0);
    return qNum(`${digits.join('，')} の数字が1つずつ書かれたカードがあります。このうち2枚を並べて2桁の整数を作るとき、全部で何通りできますか。`, F_(ps.length),
      { post: ' 通り', idea: '十の位から決める。十の位に 0 は使えない。', steps: [`十の位：0 以外の ${digits.filter(d => d !== 0).length} 通り`, `一の位：十の位で使ったカード以外の ${digits.length - 1} 通り`, `${digits.filter(d => d !== 0).length} × ${digits.length - 1} = ${ps.length}`], verify: v => { let c = 0; for (let t = 1; t <= 9; t++) for (let o = 0; o <= 9; o++) if (t !== o && digits.includes(t) && digits.includes(o)) c++; return v.eq(F_(c)); } });
  });
gen('T2A-6-2',
  () => {   // 起こりやすさ（相対度数）
    const n = pick([200, 400, 500, 1000]), f = ri(n / 10, n / 2);
    return qNum(`びんのふたを ${n} 回投げたら、表が ${f} 回出ました。表が出る確率はおよそいくつと考えられますか。（小数で）`, F_(f, n), { style: 'dec', idea: '多くの回数を繰り返したときの相対度数を、確率と考える。', steps: [`${f} ÷ ${n} = ${F_(f, n).toNumber()}`], verify: v => v.mul(F_(n)).eq(F_(f)) });
  },
  () => {   // 1つのさいころ
    const cond = pick([['3の倍数', d => d % 3 === 0], ['偶数', d => d % 2 === 0], ['5以上', d => d >= 5], ['素数', d => [2, 3, 5].includes(d)], ['6の約数', d => 6 % d === 0]]);
    let c = 0; for (let d = 1; d <= 6; d++) if (cond[1](d)) c++;
    return qNum(`1つのさいころを投げるとき、${cond[0]}の目が出る確率を求めなさい。`, F_(c, 6), { idea: '確率 ＝（あてはまる場合の数）÷（全部の場合の数）', steps: [`${cond[0]}の目：${[1, 2, 3, 4, 5, 6].filter(cond[1]).join('，')} の ${c} 通り`, `${fracHTML(c, 6)}${c === 3 || c === 2 || c === 4 ? ' = ' + fh(F_(c, 6)) : ''}`], verify: v => { let k = 0; for (let d = 1; d <= 6; d++) if (cond[1](d)) k++; return v.mul(F_(6)).eq(F_(k)); } });
  });
gen('T2A-6-3',
  () => {   // 2つのさいころ
    const cond = pick([['出た目の和が7', (a, b) => a + b === 7], ['出た目の和が10以上', (a, b) => a + b >= 10], ['出た目の積が奇数', (a, b) => (a * b) % 2 === 1], ['同じ目', (a, b) => a === b], ['出た目の差が2', (a, b) => Math.abs(a - b) === 2], ['少なくとも1つは6の目', (a, b) => a === 6 || b === 6]]);
    let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (cond[1](a, b)) c++;
    return qNum(`2つのさいころを同時に投げるとき、${cond[0]}になる確率を求めなさい。`, F_(c, 36), { idea: '2つのさいころの目の出方は 6 × 6 ＝ 36 通り。表にして数える。',
      hint: (() => { const lab = cond[0]; const f = /和/.test(lab) ? (a, b) => a + b : /積/.test(lab) ? (a, b) => a * b : /差/.test(lab) ? (a, b) => Math.abs(a - b) : (a, b) => `${a},${b}`;
        const what = /和/.test(lab) ? '和' : /積/.test(lab) ? '積' : /差/.test(lab) ? '差' : '目の組';
        return { text: `表のマスは ${what}。あてはまるマスを数えよう（左が1つ目、上が2つ目のさいころ）。`, html: htable(['', 1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6].map(a => [a, ...[1, 2, 3, 4, 5, 6].map(b => f(a, b))])) }; })(),
      steps: ['全部で 6 × 6 = 36 通り', `${cond[0]}になるのは ${c} 通り`, `${fracHTML(c, 36)}${gcd(c, 36) > 1 ? ' = ' + fh(F_(c, 36)) : ''}`], verify: v => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (cond[1](a, b)) k++; return v.mul(F_(36)).eq(F_(k)); } });
  },
  () => {   // 硬貨
    const n = pick([2, 3]), k = ri(0, n), what = pick(['ちょうど', '少なくとも']);
    if (what === '少なくとも' && k === 0) return null;
    let c = 0; for (let m = 0; m < (1 << n); m++) { let h = 0; for (let i = 0; i < n; i++) if (m >> i & 1) h++; if (what === 'ちょうど' ? h === k : h >= k) c++; }
    return qNum(`${n} 枚の硬貨を同時に投げるとき、表が${what} ${k} 枚出る確率を求めなさい。`, F_(c, 1 << n), { idea: '表・裏の出方を全部書き出して数える。',
      hint: { text: '表を○、裏を×として、出方を全部書き出そう。', html: htable(null, [[[...Array(1 << n)].map((_, m) => [...Array(n)].map((_, i) => (m >> (n - 1 - i)) & 1 ? '○' : '×').join('')).reduce((t, x, i) => t + (i === 0 ? '' : i === 4 ? '<br>' : '　') + x, '')]]) },
      steps: [`全部で ${[...Array(n)].map(() => 2).join(' × ')} = ${1 << n} 通り`, `表が${what} ${k} 枚になるのは ${c} 通り`, `${fracHTML(c, 1 << n)}${gcd(c, 1 << n) > 1 ? ' = ' + fh(F_(c, 1 << n)) : ''}`], verify: v => { let cc = 0; for (let m = 0; m < (1 << n); m++) { const hs = [...Array(n)].map((_, i) => (m >> i) & 1).reduce((p, q) => p + q, 0); if (what === 'ちょうど' ? hs === k : hs >= k) cc++; } return v.mul(F_(1 << n)).eq(F_(cc)); } });
  },
  () => {   // 袋から玉
    const r = ri(1, 4), w = ri(1, 4), take = 2;
    const balls = [...Array(r)].map((_, i) => 'R' + i).concat([...Array(w)].map((_, i) => 'W' + i));
    const pairs = []; for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) pairs.push([balls[i], balls[j]]);
    const cond = pick([['2個とも赤', p => p.every(b => b[0] === 'R')], ['赤と白が1個ずつ', p => p[0][0] !== p[1][0]]]);
    if (r + w < 3) return null;
    const c = pairs.filter(cond[1]).length;
    if (c === 0) return null;
    return qNum(`赤玉 ${r} 個と白玉 ${w} 個が入った袋から、同時に ${take} 個取り出すとき、${cond[0]}である確率を求めなさい。`, F_(c, pairs.length), { idea: '同じ色の玉も区別して（赤1・赤2…）、取り出し方を全部数える。', hint: `赤玉を ${r === 1 ? '赤1' : '赤1〜赤' + r}、白玉を ${w === 1 ? '白1' : '白1〜白' + w} として、2個の組を全部書き出そう。`,
      steps: [`2個の取り出し方は全部で ${pairs.length} 通り`, `${cond[0]}になるのは ${c} 通り`, `${fracHTML(c, pairs.length)}${gcd(c, pairs.length) > 1 ? ' = ' + fh(F_(c, pairs.length)) : ''}`], verify: v => v.mul(F_(pairs.length)).eq(F_(pairs.filter(cond[1]).length)) });
  });
gen('T2A-6-4',
  () => {   // 標本調査（印をつけて戻す）
    const marked = pick([50, 60, 80, 100]), sample = pick([40, 50, 60, 80]), hit = ri(4, 20);
    const N = F_(marked * sample, hit);
    if (!N.isInt()) return null;
    return qNum(`池の魚を ${marked} 匹捕まえて印をつけて戻しました。数日後に ${sample} 匹捕まえたら、印のついた魚が ${hit} 匹いました。池の魚はおよそ何匹と考えられますか。`, N,
      { post: ' 匹', idea: '池全体の印の割合 ＝ 捕まえた魚（標本）の印の割合 と考える。', steps: [`池の魚を x 匹とすると x : ${marked} = ${sample} : ${hit}`, `${hit}x = ${marked} × ${sample} = ${marked * sample}`, `x = ${N.n}`], verify: v => F_(hit).mul(v).eq(F_(marked * sample)) });
  });

// ======== 体系数学2 幾何編 ========
/** ふつうの三角形（B が原点、C が x 軸上）。形は毎回少し変える */
const triShape = () => pick([{ A: [0.45, 1.1], C: [1.6, 0] }, { A: [0.3, 1.0], C: [1.7, 0] }, { A: [0.9, 1.2], C: [1.5, 0] }, { A: [0.6, 0.95], C: [1.8, 0] }]);
gen('T2G-1-1',
  () => {
    const m = ri(1, 4), n = ri0(2, 6, [m]); if (gcd(m, n) !== 1) return null;
    const a = m * ri(1, 5);
    return qNum(`△ABC ∽ △DEF で、相似比は ${m} : ${n} です。AB = ${a} cm のとき、DE の長さを求めなさい。`, F_(a * n, m), { post: ' cm', fig: (() => {   // 大きさの差が大きすぎると小さい方がつぶれるので、描く比は 2.5 倍までにする（そのときは「正確ではない」と書く）
        const T = triShape(), F = Fig({ aria: '相似な2つの三角形の図', h: 200 }), k0 = n / m, k = Math.min(2.5, Math.max(1 / 2.5, k0)), exact = k === k0;
        const sh = T.C[0] + 0.45 * T.C[0] * Math.max(1, k);
        F.P('B', 0, 0).Q('C', T.C).Q('A', T.A).P('E', sh, 0).P('F', sh + T.C[0] * k, 0).P('D', sh + T.A[0] * k, T.A[1] * k).poly(['A', 'B', 'C']).poly(['D', 'E', 'F']);
        F.len('A', 'B', `${a} cm`, a).len('D', 'E', 'x', a * n / m, { ans: true, av: a * n / m, g: exact ? 0 : 1 });
        if (exact) F.claim({ k: 'ratio', p: [['A', 'B'], ['D', 'E']], v: m / n }); else F.text((sh + T.C[0] * k) / 2, -0.32 * T.C[0] * Math.max(1, k), '※ 大きさの比は図と同じではありません', FC.aux, 11);
        return F.done(); })(),
      idea: '相似な図形では、対応する辺の比は相似比に等しい。', steps: [`AB : DE = ${m} : ${n}`, `${a} : <i>x</i> = ${m} : ${n}`, `${m === 1 ? '' : m}<i>x</i> = ${a * n}`, `<i>x</i> = ${fh(F_(a * n, m))}`], verify: v => v.mul(F_(m)).eq(F_(a * n)) });
  });
const SIM = ['3組の辺の比がすべて等しい', '2組の辺の比とその間の角がそれぞれ等しい', '2組の角がそれぞれ等しい'];
gen('T2G-1-2',
  () => {
    const t = ri(0, 2), k = ri(2, 3);
    const given = ['AB : DE = BC : EF = CA : FD = 1 : ' + k, `AB : DE = AC : DF = 1 : ${k}，∠A = ∠D`, '∠A = ∠D，∠B = ∠E'][t];
    const fig = figTwoTri([{ k, labs: { AB: 'a', BC: 'b', CA: 'c', DE: k + 'a', EF: k + 'b', FD: k + 'c' } }, { k, labs: { AB: 'a', CA: 'b', DE: k + 'a', FD: k + 'b' }, angs: [['A', 0], ['D', 0]] }, { k, angs: [['A', 0], ['D', 0], ['B', 1], ['E', 1]] }][t]);
    return qChoice(`△ABC と △DEF で ${given} のとき、使った相似条件はどれですか。`, txtOpt(SIM[t]), [...SIM.filter((_, i) => i !== t), '1組の辺とその両端の角がそれぞれ等しい'].map(txtOpt), { fig, idea: '三角形の相似条件は3つ：3組の辺の比／2組の辺の比とその間の角／2組の角。', steps: [`分かっていること：${given}`, ['3組の辺の比がすべて 1 : ' + k, '2組の辺の比が 1 : ' + k + ' で、その間の角 ∠A = ∠D', '2組の角が等しい（辺の長さはいらない）'][t], `→ ${SIM[t]}`], verifyOpt: o => o.key === 'T' + SIM[t] });
  });
gen('T2G-1-3',
  () => {   // DE // BC
    const ad = ri(2, 8), db = ri(1, 6), k = ri(1, 3), ae = ad * k, ec = db * k;
    const what = pick(['EC', 'AE']);
    return qNum(`△ABC の辺 AB 上に点 D，辺 AC 上に点 E があり、DE // BC です。AD = ${ad} cm，DB = ${db} cm，${what === 'EC' ? `AE = ${ae}` : `EC = ${ec}`} cm のとき、${what} の長さを求めなさい。`, F_(what === 'EC' ? ec : ae),
      { post: ' cm', fig: (() => { const F = Fig({ aria: '三角形と平行線の図', h: 200 }), AB = ad + db, AC = ae + ec, T = triSSS((AB + AC) * 0.7, AC, AB);
          F.Q('A', T.A, true, 90).Q('B', T.B).Q('C', T.C).Q('D', lerp2(T.A, T.B, ad / AB), true, 180).Q('E', lerp2(T.A, T.C, ae / AC), true, 0).poly(['A', 'B', 'C']).seg('D', 'E');
          F.len('A', 'D', `${ad}`, ad).len('D', 'B', `${db}`, db);
          if (what === 'EC') F.len('A', 'E', `${ae}`, ae).len('E', 'C', 'x', ec, { ans: true }); else F.len('E', 'C', `${ec}`, ec).len('A', 'E', 'x', ae, { ans: true });
          F.claim({ k: 'par', p: [['D', 'E'], ['B', 'C']] }); return F.done(); })(),
        idea: 'DE // BC なら AD : DB ＝ AE : EC（平行線と線分の比）。', steps: what === 'EC' ? [`AD : DB = AE : EC`, `${ad} : ${db} = ${ae} : <i>x</i>`, `${ad}<i>x</i> = ${db * ae}`, `<i>x</i> = ${ec}`] : [`AD : DB = AE : EC`, `${ad} : ${db} = <i>x</i> : ${ec}`, `${db === 1 ? '' : db}<i>x</i> = ${ad * ec}`, `<i>x</i> = ${ae}`], verify: v => what === 'EC' ? F_(ad).mul(v).eq(F_(db * ae)) : F_(db).mul(v).eq(F_(ad * ec)) });
  },
  () => {   // DE // BC で DE を求める
    const ad = ri(2, 6), db = ri(1, 6), bc = (ad + db) * ri(1, 3);
    return qNum(`△ABC で、辺 AB 上の点 D，辺 AC 上の点 E について DE // BC です。AD = ${ad} cm，DB = ${db} cm，BC = ${bc} cm のとき、DE の長さを求めなさい。`, F_(ad * bc, ad + db),
      { post: ' cm', fig: (() => { const AB = ad + db, T = triSSS(bc, (AB + bc) * 0.75, AB), F = Fig({ aria: '三角形と平行線の図', h: 200 });
          F.Q('B', T.B).Q('C', T.C).Q('A', T.A, true, 90).Q('D', lerp2(T.A, T.B, ad / AB), true, 180).Q('E', lerp2(T.A, T.C, ad / AB), true, 0).poly(['A', 'B', 'C']).seg('D', 'E');
          F.len('A', 'D', `${ad}`, ad).len('D', 'B', `${db}`, db).len('B', 'C', `${bc}`, bc, { side: -1 }).len('D', 'E', 'x', ad * bc / AB, { ans: true, av: ad * bc / AB }).claim({ k: 'par', p: [['D', 'E'], ['B', 'C']] }); return F.done(); })(),
        idea: 'DE // BC なら △ADE ∽ △ABC。AD : AB ＝ DE : BC（AB は AD + DB）。', steps: [`AB = ${ad} + ${db} = ${ad + db}`, `AD : AB = DE : BC`, `${ad} : ${ad + db} = <i>x</i> : ${bc}`, `${ad + db}<i>x</i> = ${ad * bc}`, `<i>x</i> = ${fh(F_(ad * bc, ad + db))}`], verify: v => v.mul(F_(ad + db)).eq(F_(ad * bc)) });
  });
gen('T2G-1-4',
  () => {
    const bc = ri(3, 15) * 2;
    return qNum(`△ABC で、辺 AB，AC の中点をそれぞれ M，N とします。BC = ${bc} cm のとき、MN の長さを求めなさい。`, F_(bc / 2), { post: ' cm', fig: (() => { const T = triShape(), F = Fig({ aria: '中点連結定理の図', h: 190 }), sc = bc / T.C[0];
      F.P('B', 0, 0).P('C', bc, 0).P('A', T.A[0] * sc, T.A[1] * sc, true, 90).Q('M', mul2(T.A, sc / 2), true, 180).Q('N', lerp2([T.A[0] * sc, T.A[1] * sc], [bc, 0], 0.5), true, 0).poly(['A', 'B', 'C']).seg('M', 'N');
      F.ticks('A', 'M').ticks('M', 'B').ticks('A', 'N', 2).ticks('N', 'C', 2).len('B', 'C', `${bc} cm`, bc, { side: -1 }).len('M', 'N', 'x', bc / 2, { ans: true }).claim({ k: 'par', p: [['M', 'N'], ['B', 'C']] }); return F.done(); })(),
      idea: '中点連結定理：2辺の中点を結ぶ線分は、残りの辺に平行で、長さはその半分。', steps: [`MN = ${fracHTML(1, 2)} BC`, `= ${fracHTML(1, 2)} × ${bc} = ${bc / 2}`], verify: v => v.mul(F_(2)).eq(F_(bc)) });
  });
/** 相似な2つの図形・立体の図（面積比・体積比）。描く大きさの比は 2.5 倍までにして、ちがうときは「図と同じではありません」と書く */
function figSimPair(m, n, solid, v1, unit) {
  const k0 = n / m, k = Math.min(2.5, Math.max(1 / 2.5, k0)), exact = k === k0;
  const F = Fig({ aria: solid ? '相似な2つの立体の図' : '相似な2つの図形の図', h: 200 });
  let shape, names;
  if (solid) {   // 直方体（見取図）
    const w = 1, h = 0.7, d = pick([0.45, 0.55]), ox = 0.42 * d, oy = 0.32 * d;
    shape = [[0, 0], [w, 0], [w, h], [0, h], [ox, oy], [w + ox, oy], [w + ox, h + oy], [ox, h + oy]];
  } else shape = pick([[[0, 0], [1, 0], [0.75, 0.8]], [[0, 0], [1.1, 0], [0.85, 0.65], [0.2, 0.65]], [[0, 0], [0.9, 0], [1.1, 0.5], [0.5, 0.85], [-0.1, 0.5]], [[0, 0], [1, 0], [1, 0.45], [0.45, 0.85], [0, 0.85]]]);
  const wid = Math.max(...shape.map(q => q[0])) - Math.min(...shape.map(q => q[0])), top = Math.max(...shape.map(q => q[1]));
  const sh = wid + 0.35 + 0.25 * Math.max(1, k);
  const A = shape.map((q, i) => 'P' + i), B = shape.map((q, i) => 'Q' + i);
  shape.forEach((q, i) => { F.P(A[i], q[0], q[1], false).P(B[i], sh + q[0] * k, q[1] * k, false); });
  if (solid) {
    for (const [X, s] of [[A, 1], [B, k]]) {
      F.poly([X[0], X[1], X[2], X[3]]).seg(X[1], X[5]).seg(X[5], X[6]).seg(X[6], X[7]).seg(X[7], X[3]).seg(X[2], X[6]);
      F.seg(X[0], X[4], 'dash').seg(X[4], X[5], 'dash').seg(X[4], X[7], 'dash');
    }
  } else { F.fillPoly(A).poly(A).fillPoly(B).poly(B); }
  const cx1 = wid / 2, cx2 = sh + wid * k / 2, u = unit, gap = 0.16 * Math.max(1, k);
  F.text(cx1, top + gap, `比 ${m}`, FC.given, 13).text(cx2, top * k + gap, `比 ${n}`, FC.given, 13);
  F.text(cx1, -gap, `${v1} ${u}`, FC.text, 13).text(cx2, -gap, `? ${u}`, FC.ask, 13);
  if (exact) F.claim({ k: 'ratio', p: [[A[0], A[1]], [B[0], B[1]]], v: m / n });
  else F.text((sh + wid * k) / 2, -gap - 0.3 * Math.max(1, k), '※ 大きさの比は図と同じではありません', FC.aux, 11);
  return F.done();
}
gen('T2G-1-5',
  () => {
    const m = ri(1, 4), n = ri0(1, 5, [m]), what = pick(['面積比', '体積比']);
    const e = what === '面積比' ? 2 : 3;
    const S1 = ri(2, 9) * m ** e;
    const ans = F_(S1 * n ** e, m ** e);
    // 比が m のほうが小さいか大きいかは m と n で決まる（m > n なら大きいほう）
    return qNum(`相似比が ${m} : ${n} の2つの${what === '面積比' ? '図形' : '立体'}があります。${m < n ? '小さいほう' : '大きいほう'}（比が ${m} のほう）の${what === '面積比' ? '面積が ' + S1 + ' cm<sup>2</sup>' : '体積が ' + S1 + ' cm<sup>3</sup>'} のとき、もう一方の${what === '面積比' ? '面積' : '体積'}を求めなさい。`, ans,
      { post: what === '面積比' ? ' cm<sup>2</sup>' : ' cm<sup>3</sup>', fig: figSimPair(m, n, e === 3, S1, e === 3 ? 'cm³' : 'cm²'), idea: '相似比が m : n なら、面積比は m² : n²、体積比は m³ : n³。',
        steps: [`${what}は ${m}<sup>${e}</sup> : ${n}<sup>${e}</sup> = ${m ** e} : ${n ** e}`, `${S1} : <i>x</i> = ${m ** e} : ${n ** e}`, `<i>x</i> = ${S1} × ${fracHTML(n ** e, m ** e)} = ${fh(ans)}`], verify: v => v.mul(F_(Math.pow(m, e))).eq(F_(S1 * Math.pow(n, e))) });
  });
gen('T2G-1-6',
  () => {   // かげの長さ
    const h = pick([1, 1.5, 2]), s = pick([2, 3, 4]), S = ri(3, 15);
    const H = F_(Math.round(h * 10) * S, s * 10);
    if (!H.isInt() && !(decPlaces(H) > 0 && decPlaces(H) <= 2)) return null;
    const fig = (() => { const F = Fig({ aria: '棒と木のかげの図', h: 180, pad: 40 }), x2 = s + 1.5;
      F.P('P', 0, 0, false).P('Q', 0, h, false).P('R', s, 0, false).P('T', x2, 0, false).P('U', x2, H.toNumber(), false).P('V', x2 + S, 0, false);
      F.poly(['P', 'Q', 'R'], 'thin').seg('P', 'Q', 'hl').seg('Q', 'R', 'dash').poly(['T', 'U', 'V'], 'thin').seg('T', 'U', 'hl').seg('U', 'V', 'dash').right('R', 'P', 'Q').right('V', 'T', 'U');
      F.len('P', 'Q', `${h} m`, h, { side: -1 }).len('P', 'R', `${s} m`, s, { side: 1 }).len('T', 'U', 'x', H.toNumber(), { ans: true, side: -1 }).len('T', 'V', `${S} m`, S, { side: 1 }).claim({ k: 'par', p: [['Q', 'R'], ['U', 'V']] }); return F.done(); })();
    return qNum(`高さ ${h} m の棒のかげの長さが ${s} m のとき、同じ時刻に、かげの長さが ${S} m の木の高さは何 m ですか。`, H, { style: 'dec', post: ' m', fig, idea: '同じ時刻なら、日光の角度が同じなので、棒とかげ・木とかげの三角形は相似。',
      steps: [`${h} : ${s} = <i>x</i> : ${S}`, `${s}<i>x</i> = ${h} × ${S}`, `<i>x</i> = ${h * S} ÷ ${s} = ${H.toNumber()}`], verify: v => v.mul(F_(s)).eq(F_(Math.round(h * 10), 10).mul(F_(S))) });
  });

gen('T2G-2-1',
  () => {
    const m = ri(2, 10) * 3;
    return qNum(`△ABC の重心を G，辺 BC の中点を M とします。AM = ${m} cm のとき、AG の長さを求めなさい。`, F_(2 * m / 3), { post: ' cm', fig: (() => { const T = triShape(), F = Fig({ aria: '重心の図', h: 190 }), sc = m / Math.hypot(T.A[0] - T.C[0] / 2, T.A[1]);
      const A = mul2(T.A, sc), C = [T.C[0] * sc, 0], M = [C[0] / 2, 0];
      F.P('B', 0, 0).Q('C', C).Q('A', A, true, 90).Q('M', M, true, 270).Q('G', lerp2(A, M, 2 / 3), true, 0).poly(['A', 'B', 'C']).seg('A', 'M').ticks('B', 'M').ticks('M', 'C');
      F.len('A', 'M', '', m).len('A', 'G', 'x', 2 * m / 3, { ans: true }).text(M[0], -0.2 * m, `AM = ${m} cm`, FC.text, 13); /* AM と AG は同じ直線上なので、AM の長さは図の下に「AM =」をつけて書く */ return F.done(); })(),
      idea: '重心は、中線をそれぞれ 2 : 1 に分ける（頂点の側が 2）。', steps: [`AG : GM = 2 : 1 なので AG = AM × ${fracHTML(2, 3)}`, `${m} × ${fracHTML(2, 3)} = ${2 * m / 3}`], verify: v => v.mul(F_(3)).eq(F_(2 * m)) });
  });
gen('T2G-2-2',
  () => {   // 高さが同じ三角形の面積比
    const p = ri(1, 5), q = ri(1, 5), S = (p + q) * ri(2, 6);
    return qNum(`△ABC の辺 BC 上に点 D があり、BD : DC = ${p} : ${q} です。△ABC の面積が ${S} cm<sup>2</sup> のとき、△ABD の面積を求めなさい。`, F_(S * p, p + q), { post: ' cm<sup>2</sup>', fig: (() => { const T = triShape(), F = Fig({ aria: '三角形と面積の比の図', h: 190 }), u = T.C[0] / (p + q);
      F.P('B', 0, 0).P('C', (p + q) * u, 0).Q('A', T.A, true, 90).P('D', p * u, 0, true, 270).fillPoly(['A', 'B', 'D']).poly(['A', 'B', 'C']).seg('A', 'D');
      F.claim({ k: 'ratio', p: [['B', 'D'], ['D', 'C']], v: p / q }).claim({ k: 'area', p: ['A', 'B', 'C'], v: S }).claim({ k: 'area', p: ['A', 'B', 'D'], v: S * p / (p + q), ans: true });
      F.text(p * u / 2, -0.13, String(p), FC.given).text(p * u + q * u / 2, -0.13, String(q), FC.given); return F.done(); })(),
      idea: '高さが同じ三角形の面積の比は、底辺の比に等しい。', steps: [`△ABD : △ABC = BD : BC = ${p} : ${p + q}`, `△ABD = ${S} × ${fracHTML(p, p + q)} = ${fh(F_(S * p, p + q))}`], verify: v => v.mul(F_(p + q)).eq(F_(S * p)) });
  });
gen('T2G-2-3',
  () => {   // チェバ  (AR/RB)(BP/PC)(CQ/QA)=1
    const a = ri(1, 5), b = ri(1, 5), c = ri(1, 5), d = ri(1, 5);
    // AR:RB = a:b, CQ:QA = c:d → BP:PC = (b d) : (a c)
    const r = F_(b * d, a * c);
    return qNum(`△ABC の内部の点 O を通る直線 AO，BO，CO が、辺 BC，CA，AB とそれぞれ P，Q，R で交わっています。AR : RB = ${a} : ${b}，CQ : QA = ${c} : ${d} のとき、BP/PC の値を求めなさい。`, r,
      { fig: (() => { const T = triShape(), F = Fig({ aria: 'チェバの定理の図', h: 200 }), A = T.A, B = [0, 0], C = T.C;
          const Rr = lerp2(A, B, a / (a + b)), Q = lerp2(C, A, c / (c + d)), O = meet(B, Q, C, Rr), Pp = meet(A, O, B, C);
          F.Q('A', A, true, 90).Q('B', B).Q('C', C).Q('R', Rr, true, 180).Q('Q', Q, true, 0).Q('O', O, true, 300).Q('P', Pp, true, 270).poly(['A', 'B', 'C']).seg('A', 'P').seg('B', 'Q').seg('C', 'R');
          F.len('A', 'R', String(a)).len('R', 'B', String(b)).len('C', 'Q', String(c)).len('Q', 'A', String(d));
          F.claim({ k: 'ratio', p: [['A', 'R'], ['R', 'B']], v: a / b }).claim({ k: 'ratio', p: [['C', 'Q'], ['Q', 'A']], v: c / d }).claim({ k: 'ratio', p: [['B', 'P'], ['P', 'C']], v: r.toNumber(), ans: true }).claim({ k: 'col', p: ['B', 'P', 'C'] }); return F.done(); })(),
        idea: 'チェバの定理：△ABC の頂点から対辺へ引いた3本の線が1点で交わるとき、(AR/RB) × (BP/PC) × (CQ/QA) ＝ 1。',
        steps: [`${fracHTML(a, b)} × <i>x</i> × ${fracHTML(c, d)} = 1`, `${fh(F_(a * c, b * d))} × <i>x</i> = 1`, `<i>x</i> = ${fh(r)}`], hint: 'A から出発して、A → R → B → P → C → Q → A と三角形を1周するように比を掛けていく。', verify: v => F_(a, b).mul(v).mul(F_(c, d)).eq(F_(1)) });
  });
gen('T2G-2-4',
  () => {   // メネラウス (AR/RB)(BP/PC)(CQ/QA)=1 （P は BC の延長上）
    // 図がきれいに描ける組だけから選ぶ：比はいちばん簡単な形、短い線分は長い線分の 1/3 以上、
    // P が遠すぎない（延長部分は BC の 1.2 倍まで）、延長線の側の短い線分（CQ または RB）は長いほう
    const ok = [];
    for (let a = 1; a <= 5; a++) for (let b = 1; b <= 5; b++) for (let c = 1; c <= 5; c++) for (let d = 1; d <= 5; d++) {
      const r = (b * d) / (a * c);
      if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || Math.max(a, b) > 3 * Math.min(a, b) || Math.max(c, d) > 3 * Math.min(c, d)) continue;
      if (r > 4 || r < 0.25 || (r > 0.55 && r < 1.8) || (r > 1 ? c < d : b < a)) continue;
      ok.push([a, b, c, d]);
    }
    const [a, b, c, d] = pick(ok), r = F_(b * d, a * c);
    return qNum(`△ABC で、ある直線が辺 AB，CA とそれぞれ R，Q で交わり、辺 BC の延長と P で交わっています。AR : RB = ${a} : ${b}，CQ : QA = ${c} : ${d} のとき、BP/PC の値を求めなさい。`, r,
      { fig: (() => { const T = triShape(), F = Fig({ aria: 'メネラウスの定理の図', w: 340, h: 220 }), A = T.A, B = [0, 0], C = T.C;
          const Rr = lerp2(A, B, a / (a + b)), Q = lerp2(C, A, c / (c + d)), Pp = meet(Rr, Q, B, C);
          F.Q('A', A, true, 90).Q('B', B).Q('C', C).Q('R', Rr, true, 180).Q('Q', Q, true, 30).Q('P', Pp, true, 270).poly(['A', 'B', 'C']).seg(Pp[0] > C[0] ? 'C' : 'B', 'P', 'dash').seg('R', 'P');
          F.len('A', 'R', String(a)).len('R', 'B', String(b)).len('C', 'Q', String(c)).len('Q', 'A', String(d));
          F.claim({ k: 'ratio', p: [['A', 'R'], ['R', 'B']], v: a / b }).claim({ k: 'ratio', p: [['C', 'Q'], ['Q', 'A']], v: c / d }).claim({ k: 'ratio', p: [['B', 'P'], ['P', 'C']], v: r.toNumber(), ans: true }).claim({ k: 'col', p: ['R', 'Q', 'P'] }).claim({ k: 'col', p: ['B', 'C', 'P'] }); return F.done(); })(),
        idea: 'メネラウスの定理：直線が △ABC の辺（またはその延長）と R，P，Q で交わるとき、(AR/RB) × (BP/PC) × (CQ/QA) ＝ 1。',
        steps: [`${fracHTML(a, b)} × <i>x</i> × ${fracHTML(c, d)} = 1`, `${fh(F_(a * c, b * d))} × <i>x</i> = 1`, `<i>x</i> = ${fh(r)}`], hint: 'A → R → B → P → C → Q → A と、頂点と交点を交互にたどって比を掛ける。', verify: v => F_(a, b).mul(v).mul(F_(c, d)).eq(F_(1)) });
  });
const CENTERS = [['外心', '3辺の垂直二等分線'], ['内心', '3つの角の二等分線'], ['重心', '3本の中線'], ['垂心', '3つの頂点から対辺に引いた垂線']];
gen('T2G-3-1',
  () => {
    const t = ri(0, 3);
    return qChoice(`三角形の${CENTERS[t][0]}は、何の交点ですか。`, txtOpt(CENTERS[t][1]), CENTERS.filter((_, i) => i !== t).map(c => txtOpt(c[1])), { hint: hintCenter(t), idea: '外心＝垂直二等分線、内心＝角の二等分線、重心＝中線、垂心＝垂線 の交点。', steps: [`${CENTERS[t][0]}は ${CENTERS[t][1]} の交点`], verifyOpt: o => o.key === 'T' + CENTERS[t][1] });
  });
gen('T2G-3-2',
  () => {
    const t = ri(1, 2);
    if (t === 1) { const c = 2 * ri(20, 160);
      const F = Fig({ aria: '中心角と円周角の図', h: 200 }); F.P('O', 0, 0, true, 0).Q('A', pol(1, 270 - c / 2)).Q('B', pol(1, 270 + c / 2)).Q('P', pol(1, 100), true, 100).circ('O', 1).seg('O', 'A').seg('O', 'B').seg('P', 'A').seg('P', 'B');
      F.ang('A', 'O', 'B', c + deg, c, { reflex: c > 180, r: 14 }).ang('A', 'P', 'B', 'x', c / 2, { ans: true }).claim({ k: 'circ', c: 'O', p: ['A', 'B', 'P'] });
      return qNum(`円 O で、弧 AB に対する中心角が ${c}${deg} のとき、弧 AB に対する円周角を求めなさい。`, F_(c / 2), { post: deg, fig: F.done(), idea: '円周角は、同じ弧に対する中心角の半分。', steps: [`${c}° ÷ 2 = ${c / 2}°`], verify: v => v.mul(F_(2)).eq(F_(c)) }); }
    const a = ri(20, 85); return qNum(`円周上に4点 A，B，C，D があり、∠ACB = ${a}${deg} です。同じ弧 AB に対する ∠ADB を求めなさい（C，D は弧 AB に対して同じ側）。`, F_(a), { post: deg, fig: (() => { const F = Fig({ aria: '円周角の図', h: 200 }); F.P('O', 0, 0, false).Q('A', pol(1, 270 - a)).Q('B', pol(1, 270 + a)).Q('C', pol(1, 125), true, 125).Q('D', pol(1, 60), true, 60).circ('O', 1).seg('C', 'A').seg('C', 'B').seg('D', 'A').seg('D', 'B');
      F.ang('A', 'C', 'B', a + deg, a).ang('A', 'D', 'B', 'x', a, { ans: true }).claim({ k: 'circ', c: 'O', p: ['A', 'B', 'C', 'D'] }); return F.done(); })(), idea: '同じ弧に対する円周角は等しい。', steps: [`∠ADB と ∠ACB は、どちらも弧 AB に対する円周角`, `∠ADB = ∠ACB = ${a}°`], verify: v => v.mul(F_(2)).eq(F_(2 * a)) });
  },
  () => {   // 直径に対する円周角
    const a = ri(20, 70);
    return qNum(`AB が円 O の直径で、点 C は円周上の点です。∠CAB = ${a}${deg} のとき、∠CBA を求めなさい。`, F_(90 - a), { post: deg, fig: (() => { const F = Fig({ aria: '直径と円周角の図', h: 190 }); F.P('O', 0, 0, true, 270).P('A', -1, 0).P('B', 1, 0).Q('C', pol(1, 2 * a), true, 2 * a).circ('O', 1).poly(['A', 'B', 'C']);
      F.ang('C', 'A', 'B', a + deg, a).ang('C', 'B', 'A', 'x', 90 - a, { ans: true }).right('A', 'C', 'B').claim({ k: 'circ', c: 'O', p: ['A', 'B', 'C'] }); return F.done(); })(),
      idea: '直径に対する円周角は 90°。三角形の内角の和は 180°。', steps: ['AB は直径なので ∠ACB = 90°', `∠CBA = 180° − 90° − ${a}° = ${90 - a}°`], verify: v => v.add(F_(a)).add(F_(90)).eq(F_(180)) });
  });
gen('T2G-3-3',
  () => {
    const A = ri(50, 130);
    return qNum(`円に内接する四角形 ABCD で、∠A = ${A}${deg} のとき、∠C を求めなさい。`, F_(180 - A), { post: deg, fig: (() => { const F = Fig({ aria: '円に内接する四角形の図', h: 200 }); F.P('O', 0, 0, false).Q('A', pol(1, 100), true, 100).Q('B', pol(1, 270 - A), true, 270 - A).Q('C', pol(1, 270), true, 270).Q('D', pol(1, 270 + A), true, 270 + A).circ('O', 1).poly(['A', 'B', 'C', 'D']);
      F.ang('D', 'A', 'B', A + deg, A).ang('B', 'C', 'D', 'x', 180 - A, { ans: true }).claim({ k: 'circ', c: 'O', p: ['A', 'B', 'C', 'D'] }); return F.done(); })(),
      idea: '円に内接する四角形の、向かい合う角（対角）の和は 180°。', steps: [`∠A + ∠C = 180°`, `∠C = 180° − ${A}° = ${180 - A}°`], verify: v => v.add(F_(A)).eq(F_(180)) });
  });
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25], [9, 12, 15]];
gen('T2G-3-4',
  () => {
    const [r, t, d] = pick(TRIPLES);
    return qNum(`半径 ${r} cm の円 O に、円の外の点 P から接線をひき、接点を A とします。PO = ${d} cm のとき、PA の長さを求めなさい。`, F_(t), { post: ' cm', fig: (() => { const F = Fig({ aria: '円の接線の図', h: 190 }), th = Math.acos(r / d) * 180 / Math.PI; F.P('O', 0, 0, true, 200).P('P', d, 0).Q('A', pol(r, th), true, th).circ('O', r).poly(['O', 'A', 'P']);
      F.right('O', 'A', 'P').len('O', 'A', `${r}`, r).len('O', 'P', `${d}`, d, { side: -1 }).len('A', 'P', 'x', t, { ans: true }).claim({ k: 'circ', c: 'O', p: ['A'] }); return F.done(); })(),
      idea: '円の接線は、接点を通る半径に垂直。直角三角形 OAP で三平方の定理を使う。', steps: ['OA ⊥ PA なので、△OAP は ∠A = 90° の直角三角形', `PA<sup>2</sup> = ${d}<sup>2</sup> − ${r}<sup>2</sup> = ${d * d} − ${r * r} = ${t * t}`, `PA = ${t}`], verify: v => v.mul(v).add(F_(r * r)).eq(F_(d * d)) });
  });
gen('T2G-3-5',
  () => {
    const a = ri(25, 80);
    return qNum(`円 O の点 A における接線 AT と弦 AB の作る角 ∠BAT が ${a}${deg} のとき、弧 AB（∠BAT の内側にある弧）に対する円周角 ∠ACB を求めなさい。`, F_(a), { post: deg, fig: (() => { const F = Fig({ aria: '接線と弦の作る角の図', h: 200 }); F.P('O', 0, 0, false).P('A', 0, -1, true, 270).P('T', 1.5, -1).P('S', -1.3, -1, false).Q('B', pol(1, 270 + 2 * a), true, 270 + 2 * a).Q('C', pol(1, 150), true, 150).circ('O', 1).seg('S', 'T').seg('A', 'B').seg('C', 'A').seg('C', 'B');
      F.ang('B', 'A', 'T', a + deg, a).ang('A', 'C', 'B', 'x', a, { ans: true }).claim({ k: 'circ', c: 'O', p: ['A', 'B', 'C'] }).claim({ k: 'ang', p: ['O', 'A', 'T'], v: 90 }); return F.done(); })(),
      idea: '接弦定理：接線と弦の作る角は、その角の内側にある弧に対する円周角に等しい。', steps: ['∠BAT の内側にある弧は弧 AB', `その弧に対する円周角 ∠ACB = ∠BAT = ${a}°`], verify: v => v.eq(F_(a)) && a < 90 });
  });
gen('T2G-3-6',
  () => {   // 方べき（2本の弦）
    for (let k = 0; k < 40; k++) {
      const pa = ri(2, 9), pb = ri(2, 9), pc = ri(2, 9); if ((pa * pb) % pc) continue;
      const pd = pa * pb / pc; if (Math.max(pa, pb, pc, pd) > 3 * Math.min(pa, pb, pc, pd)) continue;   // 短すぎる線分には数がきれいに置けない
      return qNum(`円の2つの弦 AB，CD が点 P で交わっています。PA = ${pa} cm，PB = ${pb} cm，PC = ${pc} cm のとき、PD の長さを求めなさい。`, F_(pd), { post: ' cm', fig: (() => { const u = pol(1, 15), w = pol(1, 105), A = mul2(u, pa), B = mul2(u, -pb), C = mul2(w, pc), D = mul2(w, -pd);
        const cc = (() => { const [ax, ay] = A, [bx, by] = B, [qx, qy] = C, dd = 2 * (ax * (by - qy) + bx * (qy - ay) + qx * (ay - by)); const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = qx * qx + qy * qy; return [(a2 * (by - qy) + b2 * (qy - ay) + c2 * (ay - by)) / dd, (a2 * (qx - bx) + b2 * (ax - qx) + c2 * (bx - ax)) / dd]; })();
        const F = Fig({ aria: '方べきの定理の図', h: 230 }); F.Q('O', cc, false).P('P', 0, 0, true, 60).Q('A', A, true, 15).Q('B', B, true, 195).Q('C', C, true, 105).Q('D', D, true, 285).circ('O', Math.hypot(A[0] - cc[0], A[1] - cc[1])).seg('A', 'B').seg('C', 'D');
        F.len('P', 'A', `${pa}`, pa).len('P', 'B', `${pb}`, pb).len('P', 'C', `${pc}`, pc).len('P', 'D', 'x', pd, { ans: true }).claim({ k: 'circ', c: 'O', p: ['A', 'B', 'C', 'D'] }); return F.done(); })(),
        idea: '方べきの定理：円の2つの弦 AB，CD が点 P で交わるとき、PA × PB ＝ PC × PD。', steps: [`${pa} × ${pb} = ${pc} × <i>x</i>`, `${pc}<i>x</i> = ${pa * pb}`, `<i>x</i> = ${pd}`], verify: v => v.mul(F_(pc)).eq(F_(pa * pb)) });
    }
    return null;
  });
const REL = ['互いに外部にある（離れている）', '外接する', '2点で交わる', '内接する'];
/** 2つの円の位置関係のヒント図（4つの場合を並べる。r：大きい円の半径、r'：小さい円の半径、d：中心間の距離） */
function hintTwoCircles() {
  const F = Fig({ aria: '2つの円の位置関係の図', w: 300, h: 260 }), R1 = 0.5, R2 = 0.3;
  const cases = [['離れている', 'd ＞ r ＋ r′', R1 + R2 + 0.28], ['外接する', 'd ＝ r ＋ r′', R1 + R2], ['2点で交わる', 'r − r′ ＜ d ＜ r ＋ r′', 0.55], ['内接する', 'd ＝ r − r′', R1 - R2]];
  cases.forEach(([nm, cond, d], i) => { const cx = (i % 2) * 2.7, cy = -Math.floor(i / 2) * 2.15, x0 = cx - d / 2;
    F.P('O' + i, x0, cy, false).P('Q' + i, x0 + d, cy, false).circ('O' + i, R1).circ('Q' + i, R2, 'thin');
    F.text(cx, cy - 0.78, nm, FC.text, 12).text(cx, cy - 1.08, cond, FC.given, 11); });
  return { text: '中心間の距離 d を、半径の和 r ＋ r′ と差 r − r′ と比べよう。', html: F.svg(), data: { pts: F.pts, claims: [], labels: F.labels, geo: F.geo, ambig: !!F.ambig } };
}
/** 三角形の外心・内心・重心・垂心のヒント図（t は CENTERS の番号） */
function hintCenter(t) {
  const A = [0.45, 1.25], B = [0, 0], C = [1.6, 0], F = Fig({ aria: '三角形の図', h: 200 });
  F.Q('A', A, true, 90).Q('B', B).Q('C', C).poly(['A', 'B', 'C']);
  const dd = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), foot = (P, U, V) => { const ux = V[0] - U[0], uy = V[1] - U[1], tt = ((P[0] - U[0]) * ux + (P[1] - U[1]) * uy) / (ux * ux + uy * uy); return [U[0] + ux * tt, U[1] + uy * tt]; };
  let text;
  if (t === 0) {   // 外心：外接円
    const d0 = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])), s2 = p => p[0] * p[0] + p[1] * p[1];
    const O = [(s2(A) * (B[1] - C[1]) + s2(B) * (C[1] - A[1]) + s2(C) * (A[1] - B[1])) / d0, (s2(A) * (C[0] - B[0]) + s2(B) * (A[0] - C[0]) + s2(C) * (B[0] - A[0])) / d0];
    F.Q('O', O).circ('O', dd(O, A), 'thin').seg('O', 'A', 'dash').seg('O', 'B', 'dash').seg('O', 'C', 'dash').ticks('O', 'A').ticks('O', 'B').ticks('O', 'C').claim({ k: 'circ', c: 'O', p: ['A', 'B', 'C'] });
    text = '外心 O は、3つの頂点 A，B，C から等しい距離にある点（外接円の中心）。O が AB の両端から等しい距離にあるとき、O はどんな線の上にある？';
  } else if (t === 1) {   // 内心：内接円
    const a = dd(B, C), b = dd(C, A), c = dd(A, B), I = [(a * A[0] + b * B[0] + c * C[0]) / (a + b + c), (a * A[1] + b * B[1] + c * C[1]) / (a + b + c)];
    F.Q('I', I, true, 0).Q('H1', foot(I, B, C), false).Q('H2', foot(I, C, A), false).Q('H3', foot(I, A, B), false).circ('I', dd(I, foot(I, B, C)), 'thin');
    for (const [h, v] of [['H1', 'C'], ['H2', 'A'], ['H3', 'B']]) F.seg('I', h, 'dash').right('I', h, v);
    text = '内心 I は、3つの辺から等しい距離にある点（内接円の中心）。角の2辺から等しい距離にある点は、どんな線の上にある？';
  } else if (t === 2) {   // 重心：各辺の中点
    F.Q('L', lerp2(B, C, 0.5), true, 270).Q('M', lerp2(C, A, 0.5), true, 30).Q('N', lerp2(A, B, 0.5), true, 150).ticks('B', 'L').ticks('L', 'C').ticks('C', 'M', 2).ticks('M', 'A', 2).ticks('A', 'N', 3).ticks('N', 'B', 3);
    F.Q('G', [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3], true, 300);
    text = 'L，M，N は各辺の中点。重心 G は、頂点と向かいの辺の中点を結んだ線の上にある。この線を何という？';
  } else {   // 垂心：対辺に垂直
    const H1 = foot(A, B, C), H2 = foot(B, C, A);
    F.Q('P1', H1, false).Q('P2', H2, false).seg('A', 'P1', 'dash').seg('B', 'P2', 'dash').right('A', 'P1', 'C').right('B', 'P2', 'C');
    const Hh = (() => { const ux = H2[0] - B[0], uy = H2[1] - B[1], tt = (H1[0] - B[0]) / ux; return [H1[0], B[1] + uy * tt]; })();
    F.Q('H', Hh, true, 20);
    text = '点線は、頂点から向かいの辺に直角に交わるように引いた線。この線を何という？';
  }
  return { text, html: F.svg(), data: { pts: F.pts, claims: F.claims, labels: F.labels, geo: F.geo, ambig: !!F.ambig } };
}
gen('T2G-3-7',
  () => {
    const r1 = ri(2, 8), r2 = ri(1, r1 - 1 || 1), t = ri(0, 3);
    if (r1 === r2) return null;
    const d = [r1 + r2 + ri(1, 4), r1 + r2, ri(r1 - r2 + 1, r1 + r2 - 1), r1 - r2][t];
    if (d <= 0) return null;
    const rel = dd => dd > r1 + r2 ? 0 : dd === r1 + r2 ? 1 : dd > r1 - r2 ? 2 : dd === r1 - r2 ? 3 : 4;
    return qChoice(`半径 ${r1} cm と ${r2} cm の2つの円の中心間の距離が ${d} cm のとき、2つの円の位置関係はどれですか。`, txtOpt(REL[t]), REL.filter((_, i) => i !== t).map(txtOpt),
      { hint: hintTwoCircles(), idea: '中心間の距離 d と、半径の和・差を比べる。d ＞ 和：離れている／d ＝ 和：外接／差 ＜ d ＜ 和：2点で交わる／d ＝ 差：内接。', steps: [`半径の和：${r1} + ${r2} = ${r1 + r2}、差：${r1} − ${r2} = ${r1 - r2}`, `d = ${d} は ${['和より大きい', '和と等しい', '差より大きく和より小さい', '差と等しい'][t]}`, `→ ${REL[t]}`], verifyOpt: o => REL.indexOf(o.html) === rel(d) });
  });

gen('T2G-4-1',
  () => {   // 整数の辺
    const [a, b, c] = pick(TRIPLES), what = pick(['斜辺', '他の辺']);
    const fig = ans => { const F = Fig({ aria: '直角三角形の図', h: 180 }); F.P('C', 0, 0).P('B', b, 0).P('A', 0, a).poly(['A', 'B', 'C']).right('B', 'C', 'A');
      if (ans === 'c') F.len('C', 'A', `${a}`, a).len('C', 'B', `${b}`, b).len('A', 'B', 'x', c, { ans: true }); else F.len('C', 'A', `${a}`, a).len('A', 'B', `${c}`, c).len('C', 'B', 'x', b, { ans: true }); return F.done(); };
    if (what === '斜辺') return qNum(`直角を挟む2辺の長さが ${a} cm，${b} cm の直角三角形の斜辺の長さを求めなさい。`, F_(c), { post: ' cm', fig: fig('c'), idea: '三平方の定理：直角を挟む2辺を a，b、斜辺を c とすると a² ＋ b² ＝ c²。',
      steps: [`<i>x</i><sup>2</sup> = ${a}<sup>2</sup> + ${b}<sup>2</sup> = ${a * a} + ${b * b} = ${c * c}`, `<i>x</i> ＞ 0 なので <i>x</i> = ${c}`], verify: v => v.mul(v).eq(F_(a * a + b * b)) && !v.isNeg() });
    return qNum(`斜辺の長さが ${c} cm，他の1辺の長さが ${a} cm の直角三角形の、残りの辺の長さを求めなさい。`, F_(b), { post: ' cm', fig: fig('b'), idea: '三平方の定理：a² ＋ b² ＝ c²（c が斜辺）。斜辺の2乗から、分かっている辺の2乗を引く。',
      steps: [`<i>x</i><sup>2</sup> = ${c}<sup>2</sup> − ${a}<sup>2</sup> = ${c * c} − ${a * a} = ${b * b}`, `<i>x</i> ＞ 0 なので <i>x</i> = ${b}`], verify: v => v.mul(v).add(F_(a * a)).eq(F_(c * c)) && !v.isNeg() });
  },
  () => {   // 根号の答え（□√□）
    for (let k = 0; k < 40; k++) {
      const a = ri(1, 9), b = ri(1, 9), [p, q] = sqrtSimp(a * a + b * b);
      if (q === 1 || p === 1) continue;
      return qNum(`直角を挟む2辺の長さが ${a} cm，${b} cm の直角三角形の斜辺の長さは □√${q} cm です。□ にあてはまる数を求めなさい。`, F_(p), { post: `√${q} cm`, fig: (() => { const F = Fig({ aria: '直角三角形の図', h: 180 }); F.P('C', 0, 0).P('B', b, 0).P('A', 0, a).poly(['A', 'B', 'C']).right('B', 'C', 'A').len('C', 'A', `${a}`, a).len('C', 'B', `${b}`, b).len('A', 'B', '□√' + q, Math.hypot(a, b), { ans: true, av: p }); return F.done(); })(),
        idea: '三平方の定理で斜辺の2乗を出し、√ の中の平方数を外に出す。', steps: [`斜辺<sup>2</sup> = ${a}<sup>2</sup> + ${b}<sup>2</sup> = ${a * a + b * b}`, `斜辺 = √${a * a + b * b} = √(${p * p} × ${q}) = ${p}√${q}`], verify: v => Math.abs(v.toNumber() ** 2 * q - (a * a + b * b)) < 1e-9 });
    }
    return null;
  });
gen('T2G-4-2',
  () => {   // 2点間の距離
    const [a, b, c] = pick(TRIPLES.slice(0, 4)), x1 = ri(-5, 5), y1 = ri(-5, 5), sx = sgn(), sy = sgn();
    const x2 = x1 + sx * a, y2 = y1 + sy * b;
    return qNum(`座標平面上の2点 A(${nstr(x1)}, ${nstr(y1)})，B(${nstr(x2)}, ${nstr(y2)}) の間の距離を求めなさい。`, F_(c), { fig: (() => { const F = Fig({ aria: '座標平面の2点の図', h: 200 }), xs = [x1, x2, 0], ys = [y1, y2, 0];
      F.P('O', 0, 0, true, 225).P('X1', Math.min(...xs) - 1, 0, false).P('X2', Math.max(...xs) + 1, 0, false).P('Y1', 0, Math.min(...ys) - 1, false).P('Y2', 0, Math.max(...ys) + 1, false).P('A', x1, y1).P('B', x2, y2).P('H', x2, y1, false);
      F.seg('X1', 'X2', 'thin').seg('Y1', 'Y2', 'thin').seg('A', 'H', 'dash').seg('H', 'B', 'dash').seg('A', 'B', 'hl').right('A', 'H', 'B').len('A', 'B', '?', c, { ans: true });
      F.text(Math.max(...xs) + 1.2, 0, 'x', FC.aux).text(0, Math.max(...ys) + 1.3, 'y', FC.aux); return F.done(); })(),
      idea: '2点を結ぶ線分を斜辺とする直角三角形を作り、三平方の定理を使う。', steps: [`横の長さ：${nstr(x2)} − ${pn(x1)} = ${nstr(x2 - x1)}`, `縦の長さ：${nstr(y2)} − ${pn(y1)} = ${nstr(y2 - y1)}`, `AB<sup>2</sup> = ${pn(x2 - x1)}<sup>2</sup> + ${pn(y2 - y1)}<sup>2</sup> = ${c * c}`, `AB = ${c}`], verify: v => v.mul(v).eq(F_((x2 - x1) ** 2 + (y2 - y1) ** 2)) && !v.isNeg() });
  },
  () => {   // 正三角形の高さ（□√3）
    const a = 2 * ri(1, 8);
    return qNum(`1辺が ${a} cm の正三角形の高さは □√3 cm です。□ にあてはまる数を求めなさい。`, F_(a / 2), { post: '√3 cm', fig: (() => { const F = Fig({ aria: '正三角形の高さの図', h: 190 }); F.P('B', 0, 0).P('C', a, 0).P('A', a / 2, a * Math.sqrt(3) / 2, true, 90).P('H', a / 2, 0, true, 270).poly(['A', 'B', 'C']).seg('A', 'H', 'dash').right('C', 'H', 'A');
      F.len('A', 'B', `${a}`, a).len('A', 'H', '□√3', a * Math.sqrt(3) / 2, { ans: true, av: a / 2 }).claim({ k: 'len2', p: [['B', 'H'], ['H', 'C']] }); return F.done(); })(),
      idea: '高さで2つに分けると、30°・60°・90° の直角三角形（辺の比 1 : 2 : √3）。三平方の定理でも求められる。', steps: [`BH = ${a} ÷ 2 = ${a / 2}`, `AH<sup>2</sup> = ${a}<sup>2</sup> − ${a / 2}<sup>2</sup> = ${a * a} − ${a * a / 4} = ${3 * a * a / 4}`, `AH = √${3 * a * a / 4} = ${a / 2 === 1 ? '' : a / 2}√3`], verify: v => Math.abs((v.toNumber() * Math.sqrt(3)) ** 2 + (a / 2) ** 2 - a * a) < 1e-9 });
  });
gen('T2G-4-3',
  () => {   // 直方体の対角線
    for (let k = 0; k < 60; k++) {
      const a = ri(1, 9), b = ri(1, 9), c = ri(1, 9), [p, q] = sqrtSimp(a * a + b * b + c * c);
      const isInt = q === 1;
      if (!isInt && (p === 1 || Math.random() < 0.5)) continue;
      return qNum(`縦 ${a} cm，横 ${b} cm，高さ ${c} cm の直方体の対角線の長さ${isInt ? 'を求めなさい。' : 'は □√' + q + ' cm です。□ にあてはまる数を求めなさい。'}`, F_(p),
        { post: isInt ? ' cm' : `√${q} cm`, fig: (() => { const F = Fig({ aria: '直方体の図（見取図）', h: 190 }), ca = 2 + a, cb = 2 + b, cc = 2 + c, dx = cb * 0.5, dy = cb * 0.32;   // 見取図なので長さは目安
            F.P('A', 0, 0, false).P('B', ca, 0, false).P('C', ca + dx, dy, false).P('D', dx, dy, false).P('E', 0, cc, false).P('F', ca, cc, false).P('G', ca + dx, cc + dy, false).P('H', dx, cc + dy, false);
            F.seg('A', 'B').seg('B', 'C').seg('A', 'D', 'dash').seg('D', 'C', 'dash').seg('D', 'H', 'dash').poly(['E', 'F', 'G', 'H']).seg('A', 'E').seg('B', 'F').seg('C', 'G').seg('A', 'G', 'hl');
            F.len('A', 'B', `${a}`).len('B', 'C', `${b}`).len('C', 'G', `${c}`); return F.done(); })(),
          idea: '直方体の対角線は、三平方の定理を2回使う。まとめると √(縦² ＋ 横² ＋ 高さ²)。', steps: [`底面の対角線<sup>2</sup> = ${a}<sup>2</sup> + ${b}<sup>2</sup> = ${a * a + b * b}`, `対角線<sup>2</sup> = ${a * a + b * b} + ${c}<sup>2</sup> = ${a * a + b * b + c * c}`, isInt ? `対角線 = ${p}` : `対角線 = √${a * a + b * b + c * c} = ${p}√${q}`], verify: v => Math.abs(v.toNumber() ** 2 * q - (a * a + b * b + c * c)) < 1e-9 });
    }
    return null;
  },
  () => {   // 円錐の高さ
    const [r, h, l] = pick(TRIPLES);
    return qNum(`底面の半径が ${r} cm，母線の長さが ${l} cm の円錐の高さを求めなさい。`, F_(h), { post: ' cm', fig: figSolid('円錐', r, h, { hl: 'x', hAns: true, rl: `${r}`, sl: `${l}` }), idea: '円錐を、頂点と底面の中心を通る面で切ると、高さ・半径・母線で直角三角形ができる。',
      steps: [`高さ<sup>2</sup> = ${l}<sup>2</sup> − ${r}<sup>2</sup> = ${l * l} − ${r * r} = ${h * h}`, `高さ = ${h}`], verify: v => v.mul(v).add(F_(r * r)).eq(F_(l * l)) && !v.isNeg() });
  });

// ---- 表示の手直し（全部の節。genSection が最後にかける。2026-12-23 v2.5）----
//  教科書では書かない形を、ふつうの書き方にする。数の意味は変えない。図（svg）の中は変えない。
//   1x → x、1(x − 2) → (x − 2)、1 log → log　／　5 + −3 → 5 − 3、5 − −3 → 5 + 3　／　3 + 0t → 3　／　半角の - → −（ABCD-EFGH はそのまま）
const ONE = /(^|[^\d.,\/₀-₉⁰¹²³⁴-⁹<a-zA-Z])1(?:·(?=log))?( ?log\b| ?(?:sin|cos|tan)\b|(?=<i>[a-zA-Zα-ωΔ]|[xy](?![a-z])|√|π|[α-ω]|<span class="vec">|\((?!cm|個|人|円)))/g;
function tidyText(s) {
  if (typeof s !== 'string' || !s) return s;
  return s.split(/(<svg[\s\S]*?<\/svg>)/).map(t => t.startsWith('<svg') ? t : t
    .split(/(<[^>]+>)/).map(u => u[0] === '<' ? u : u.replace(/-/g, (m, i, a) => /[A-Z]{2}$/.test(a.slice(0, i)) && /^[A-Z]{2}/.test(a.slice(i + 1)) ? '-' : MINUS)).join('')
    .replace(/([^\s(=，,＝→：]) \+ −(?=[\d√πα-ω]|<i>|<span class="(?:fr|vec)">)/g, '$1 − ').replace(/([^\s(=，,＝→：]) − −(?=[\d√πα-ω]|<i>|<span class="(?:fr|vec)">)/g, '$1 + ')
    .replace(ONE, (m, a, b) => a + (b || '').trimStart())
    .replace(/ [+−] 0<i>[a-z]<\/i>(?!<su|[<(\d′])/g, '')).join('');
}
function tidyAll(p) {
  for (const k of ['stem', 'exprHTML', 'answerHTML']) p[k] = tidyText(p[k]);
  if (Array.isArray(p.choices)) p.choices = p.choices.map(tidyText);
  if (Array.isArray(p.fields)) for (const f of p.fields) { f.label = tidyText(f.label); f.post = tidyText(f.post); }
  for (const k of ['pre', 'post']) if (p[k]) p[k] = tidyText(p[k]);
  if (p.hint) { p.hint.text = tidyText(p.hint.text); p.hint.html = tidyText(p.hint.html); }
  const E = p.explain; E.idea = tidyText(E.idea); E.steps = E.steps.map(tidyText); E.rules = E.rules.map(tidyText);
  return p;
}


// =========================================================================
//  体系数学3（数式・関数編 3F／論理・確率編 3L）  v2.2.0
//  ・1・2巻と同じく、問題はすべて自作。数はランダム。答えは別の方法で確かめる（verify）。
//  ・√ や 虚数 i、不等式の答えは 4択にする（入力はキーパッドの数だけなので）。
//    √ の係数だけを入れる問題は、入力欄のうしろに「√3」などを出す（post）。
// =========================================================================
const X = '<i>x</i>', TH = 'θ', II = '<i>i</i>';
const sup = (b, e) => `${b}<sup>${e}</sup>`;
const near = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
// x だけの多項式：係数を高い次数から並べて作る  px(1, -3, 2) = x² − 3x + 2
const px = (...cs) => cs.reduce((p, c, i) => p.add(P.v('x', c, cs.length - 1 - i)), new P());
const degX = p => Math.max(-1, ...p.terms().map(t => t.e[2]));
const xpar = p => p.m.size > 1 ? `(${p.html()})` : p.html();
// 複素数（小数）の計算：[実部, 虚部]
const cA = (a, b) => [a[0] + b[0], a[1] + b[1]];
const cM = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
/** 多項式 p（x だけ）に複素数 z を入れた値 */
function pfc(p, z) { let s = [0, 0]; for (const t of p.terms()) { let w = [t.v.toNumber(), 0]; for (let i = 0; i < t.e[2]; i++) w = cM(w, z); s = cA(s, w); } return s; }
const pfx = (p, x) => pfc(p, [x, 0])[0];
const cnear0 = z => Math.abs(z[0]) < 1e-6 && Math.abs(z[1]) < 1e-6;
/** a x² + b x + c = 0 の2つの解（複素数・小数） */
function quadRoots(a, b, c) { const D = b * b - 4 * a * c; if (D >= 0) return [[(-b + Math.sqrt(D)) / (2 * a), 0], [(-b - Math.sqrt(D)) / (2 * a), 0]]; return [[-b / (2 * a), Math.sqrt(-D) / (2 * a)], [-b / (2 * a), -Math.sqrt(-D) / (2 * a)]]; }
/** q√b（q は整数。b は √ の中を簡単にしてから） */
function rt(q, b) { const [a, c] = sqrtSimp(b); q *= a; if (c === 1) return nstr(q); return (q === 1 ? '' : q === -1 ? MINUS : nstr(q)) + '√' + c; }
/** (p + q√b) / d の HTML */
function surdH(p, q, b, d = 1) {
  const [a, c] = sqrtSimp(b); q *= a; b = c;
  if (b === 1) { p += q; q = 0; }
  if (d < 0) { p = -p; q = -q; d = -d; }
  const g = gcd(gcd(Math.abs(p), Math.abs(q)), d) || 1; p /= g; q /= g; d /= g;
  if (q === 0) return fh(F_(p, d));
  const qs = (Math.abs(q) === 1 ? '' : Math.abs(q)) + '√' + b;
  if (p === 0) { const body = d === 1 ? qs : fracHTML(qs, d); return (q < 0 ? MINUS : '') + body; }
  const num = `${nstr(p)} ${q < 0 ? MINUS : '+'} ${qs}`;
  if (d === 1) return num;
  if (p < 0 && q < 0) return MINUS + fracHTML(`${-p} + ${qs}`, d);
  return fracHTML(num, d);
}
const svOpt = (p, q, b, d = 1) => { const html = surdH(p, q, b, d); return { html, key: 'S' + html, val: (p + q * Math.sqrt(b)) / d }; };
const valOpt = (html, val) => ({ html, key: 'V' + html, val });
/** 数の値で正しさを決める4択（target は問題とは別の方法で計算した値） */
function chooseVal(stem, right, wrongs, target, o = {}) {
  return qChoice(stem, right, wrongs.filter(w => w && !near(w.val, target)), Object.assign({}, o, { verifyOpt: w => near(w.val, target) }));
}
/** 条件（不等式など）の4択。pred(t) が truth(t) とすべての試し点で一致するものが正解 */
const ivOpt = (html, pred) => ({ html, key: 'I' + html, pred });
function chooseIv(stem, right, wrongs, truth, pts, o = {}) {
  const same = w => pts.every(t => !!w.pred(t) === !!truth(t));
  return qChoice(stem, right, wrongs.filter(w => w && !same(w)), Object.assign({}, o, { verifyOpt: same }));
}
const GRID = (lo = -12, hi = 12, st = 0.25) => { const a = []; for (let t = lo; t <= hi + 1e-9; t += st) a.push(Math.round(t * 1000) / 1000); return a; };
/** 式（関数）の4択。いくつかの数を入れて値が同じものが正解 */
const fnOpt = (html, f) => ({ html, key: 'F' + html, f });
function chooseFn(stem, right, wrongs, truth, samples, o = {}) {
  const same = w => samples.every(t => near(w.f(t), truth(t)));
  return qChoice(stem, right, wrongs.filter(w => w && !same(w)), Object.assign({}, o, { verifyOpt: same }));
}
const SAMP_T = [0.37, 1.21, 2.03, -0.83, 4.4];
// 因数分解の形（[多項式, 指数] の並び）
function facH(list) { return list.map(([p, k]) => { const isC = degX(p) <= 0 && p.terms().every(t => t.e.every(e => e === 0)); const body = isC ? p.html() : xpar(p); return k > 1 ? sup(p.m.size > 1 ? body : `(${body})`, k) : body; }).join(''); }
const fOpt = list => { let pr = P.c(1); for (const [p, k] of list) pr = pr.mul(p.pow(k)); const html = facH(list); return { html, key: 'K' + html, prod: pr }; };
function chooseFac(stem, right, wrongs, target, o = {}) {
  return qChoice(stem, right, wrongs.filter(w => w && !w.prod.eq(target)), Object.assign({}, o, { verifyOpt: w => w.prod.eq(target) }));
}
/** 複素数 a + bi の HTML（a, b は Fr か整数） */
function cH(a, b) {
  a = a instanceof Fr ? a : F_(a); b = b instanceof Fr ? b : F_(b);
  const bi = b.abs().eq(F_(1)) ? II : fh(b.abs()) + II;
  if (b.n === 0) return fh(a);
  if (a.n === 0) return (b.isNeg() ? MINUS : '') + bi;
  return `${fh(a)} ${b.isNeg() ? MINUS : '+'} ${bi}`;
}
/** 解の組の HTML：[{r: 整数}] か [{h, q, s, i, d}]（(h ± q√s(i))/d） */
function rootsH(parts) {
  return X + ' = ' + parts.map(t => {
    if (t.r !== undefined) return nstr(t.r);
    const sq = t.s === 1 ? (t.i ? (t.q === 1 ? '' : t.q) + II : String(t.q)) : rt(t.q, t.s) + (t.i ? II : '');
    const num = (t.h ? nstr(t.h) + ' ' : '') + '± ' + sq;
    return t.d && t.d > 1 ? fracHTML(num, t.d) : num;
  }).join('，');
}
/** 解の組を数（複素数）の並びにする */
function rootsV(parts) {
  const out2 = [];
  for (const t of parts) {
    if (t.r !== undefined) { out2.push([t.r, 0]); continue; }
    const d = t.d || 1, v = t.q * Math.sqrt(t.s) / d;
    if (t.i) out2.push([t.h / d, v], [t.h / d, -v]); else out2.push([t.h / d + v, 0], [t.h / d - v, 0]);
  }
  return out2;
}
const rOpt = parts => { const html = rootsH(parts); return { html, key: 'R' + html, roots: rootsV(parts) }; };
/** 方程式 p = 0 の解がちょうどこの組か（すべて解で、ちがう解が次数の個数だけある） */
function rootsOk(p, roots, nDistinct) {
  if (!roots.every(z => cnear0(pfc(p, z)))) return false;
  const u = []; for (const z of roots) if (!u.some(w => Math.abs(w[0] - z[0]) < 1e-6 && Math.abs(w[1] - z[1]) < 1e-6)) u.push(z);
  return u.length === nDistinct && u.length === roots.length;
}
const fact = n => n <= 1 ? 1 : n * fact(n - 1);
const nCr = (n, r) => r < 0 || r > n ? 0 : Math.round(fact(n) / fact(r) / fact(n - r));
/** 0〜n−1 の部分集合で大きさ k のもの全部（数え上げの検算用） */
function subsets(n, k) { const out2 = []; for (let m = 0; m < (1 << n); m++) { let c = 0; for (let i = 0; i < n; i++) if (m >> i & 1) c++; if (c === k) { const s = []; for (let i = 0; i < n; i++) if (m >> i & 1) s.push(i); out2.push(s); } } return out2; }
/** 直積（さいころ2個など）の全部の組 */
function prodAll(lists) { return lists.reduce((acc, l) => { const r = []; for (const a of acc) for (const v of l) r.push(a.concat([v])); return r; }, [[]]); }
const D6 = [1, 2, 3, 4, 5, 6];
const frc = (k, n) => F_(k, n);
/** 係数と文字の組から式の HTML（1 や −1、0 をきれいに）  lcH([[2,'<i>a</i>'],[-1,'<i>b</i>'],[3,'']]) = 2a − b + 3 */
function lcH(pairs) {
  let s = '';
  for (const [c0, v] of pairs) {
    const c = c0 instanceof Fr ? c0 : F_(c0); if (c.n === 0) continue;
    const a = c.abs(), body = v ? (a.eq(F_(1)) ? v : fh(a) + v) : fh(a);
    s += s ? ` ${c.isNeg() ? MINUS : '+'} ${body}` : (c.isNeg() ? MINUS : '') + body;
  }
  return s || '0';
}
/** (x − r) の形（r = 0 なら x） */
const xr = r => r === 0 ? X : `(${px(1, -r).html()})`;

// ======== 体系数学3 数式・関数編 第1章 数と式 ========
gen('T3F-1-1',
  () => {   // (ax+b)³ の展開
    const a = pick([1, 1, 2, 3]), b = nz(-4, 4), L = P.lin(a, b), right = L.pow(3);
    const A3 = a ** 3, B3 = b ** 3;
    const expr = `${sup(`(${L.html()})`, 3)}`;
    return qChoice('次の式を展開しなさい。', polyOpt(right),
      [px(A3, a * a * b, a * b * b, B3), px(A3, 3 * a * a * b, -3 * a * b * b, B3), px(A3, 3 * a * a * b, 3 * a * b * b, -B3), px(A3, 0, 0, B3), px(A3, 2 * a * a * b, 2 * a * b * b, B3)].map(polyOpt),
      { expr, idea: '3乗の展開公式 (a + b)³ = a³ + 3a²b + 3ab² + b³ を使う。', hint: '(a + b)³ = a³ + 3a²b + 3ab² + b³。a に ' + (a === 1 ? 'x' : a + 'x') + '、b に ' + nstr(b) + ' を入れよう。',
        steps: [`${expr} = ${sup(`(${a === 1 ? '' : a}${X})`, 3)} + 3·${sup(`(${a === 1 ? '' : a}${X})`, 2)}·${par(b)} + 3·${a === 1 ? '' : a}${X}·${sup(par(b), 2)} + ${sup(par(b), 3)}`, `= ${right.html()}`],
        verifyOpt: o => !!o.poly && sameByEval(e => o.poly.eval(e), e => { const t = F_(a).mul(e.x).add(F_(b)); return t.mul(t).mul(t); }) });
  },
  () => {   // (x²+px+q)(x²+rx+s) の xᵏ の係数
    const p = nz(-5, 5), q = nz(-6, 6), r = nz(-5, 5), s = nz(-6, 6), k = pick([1, 2, 3]);
    const A = px(1, p, q), B = px(1, r, s), C = A.mul(B), ans = C.coef('x', k);
    const how = { 3: `${X}<sup>2</sup>·${par(r)}${X} と ${par(p)}${X}·${X}<sup>2</sup>`, 2: `${X}<sup>2</sup>·${par(s)}、${par(p)}${X}·${par(r)}${X}、${par(q)}·${X}<sup>2</sup>`, 1: `${par(p)}${X}·${par(s)} と ${par(q)}·${par(r)}${X}` }[k];
    return qNum(`次の式を展開したときの、${k === 1 ? X : sup(X, k)} の係数を求めなさい。`, ans, { expr: `${xpar(A)}${xpar(B)}`, idea: `全部展開しなくても、掛けて ${k === 1 ? X : sup(X, k)} になる組だけを集めればよい。`, hint: `掛け合わせて ${k === 1 ? X : sup(X, k)} になる項の組を、もれなく探そう。`,
      steps: [`${k === 1 ? X : sup(X, k)} になる組：${how}`, `係数の和 = ${nstr(ans.n)}`],
      verify: v => { const a = [1, p, q], b = [1, r, s], c = [0, 0, 0, 0, 0]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i + j] += a[i] * b[j]; return v.eq(F_(c[4 - k])); } });
  },
  () => {   // (x + ky + m)² の展開
    const k = nz(-3, 3), m = nz(-4, 4), A = P.v('x').add(P.v('y', k)).add(P.c(m)), right = A.pow(2);
    const expr = sup(`(${A.html()})`, 2);
    const w1 = P.v('x', 1, 2).add(P.v('y', k * k, 2)).add(P.c(m * m));
    const w2 = right.sub(P.v('x').mul(P.v('y', k)));
    const w3 = right.sub(P.v('y', 4 * k * m));
    const w4 = right.add(P.v('x', -4 * m));
    return qChoice('次の式を展開しなさい。', polyOpt(right), [w1, w2, w3, w4].map(polyOpt),
      { expr, idea: '(a + b + c)² = a² + b² + c² + 2ab + 2bc + 2ca。2つずつ掛けた項を忘れない。', hint: '3つの項から2つずつ選んで掛けた「2ab、2bc、2ca」の項が3つあるよ。',
        steps: [`${expr} = ${X}<sup>2</sup> + ${sup(`(${cpre(k)}<i>y</i>)`, 2)} + ${sup(par(m), 2)} + 2·${X}·${cpre(k)}<i>y</i> + 2·${cpre(k)}<i>y</i>·${par(m)} + 2·${par(m)}·${X}`, `= ${right.html()}`],
        verifyOpt: o => sameByEval(e => o.poly.eval(e), e => { const t = e.x.add(F_(k).mul(e.y)).add(F_(m)); return t.mul(t); }) });
  });

gen('T3F-1-2',
  () => {   // 3乗の和・差
    const k = pick([1, 1, 2]), m = ri(1, 4), s = sgn(), target = P.v('x', k ** 3, 3).add(P.c(s * m ** 3));
    const L = P.lin(k, s * m), Q = (mid) => px(k * k, mid, m * m);
    const right = fOpt([[L, 1], [Q(-s * k * m), 1]]);
    const wr = [fOpt([[L, 1], [Q(s * k * m), 1]]), fOpt([[P.lin(k, -s * m), 1], [Q(s * k * m), 1]]), fOpt([[L, 3]]), fOpt([[L, 1], [Q(-2 * s * k * m), 1]]), fOpt([[P.lin(k, -s * m), 1], [Q(-s * k * m), 1]])];
    return chooseFac('次の式を因数分解しなさい。', right, wr, target,
      { expr: target.html(), idea: s > 0 ? 'a³ + b³ = (a + b)(a² − ab + b²)' : 'a³ − b³ = (a − b)(a² + ab + b²)', hint: `${target.html()} = ${sup(k === 1 ? X : `(${k}${X})`, 3)} ${s > 0 ? '+' : MINUS} ${sup(m, 3)} とみて、3乗の公式を使おう。`,
        steps: [`${target.html()} = ${sup(k === 1 ? X : `(${k}${X})`, 3)} ${s > 0 ? '+' : MINUS} ${sup(m, 3)}`, `= ${right.html}`] });
  },
  () => {   // たすき掛け (ax+b)(cx+d)
    const a = pick([2, 3]), c = pick([1, 2, 3]); let b, d;
    do { b = nz(-5, 5); } while (gcd(a, b) !== 1);
    do { d = nz(-5, 5); } while (gcd(c, d) !== 1);
    const A = P.lin(a, b), B = P.lin(c, d), target = A.mul(B);
    if (target.m.size < 3) return null;
    const right = fOpt([[A, 1], [B, 1]]);
    const wr = [[P.lin(a, d), P.lin(c, b)], [P.lin(a, -b), P.lin(c, -d)], [P.lin(a, b), P.lin(c, -d)], [P.lin(a, -d), P.lin(c, -b)], [P.lin(a, -b), P.lin(c, d)]].map(([p, q]) => fOpt([[p, 1], [q, 1]]));
    return chooseFac('次の式を因数分解しなさい。', right, wr, target,
      { expr: target.html(), idea: 'たすき掛け：x² の係数を a·c、定数項を b·d に分け、ad + bc が x の係数になる組を探す。', hint: `${a * c} = ${a} × ${c}、${nstr(b * d)} を2つの数の積に分けて、たすきに掛けた和が ${nstr(a * d + b * c)} になる組を探そう。`,
        steps: [`${a} × ${par(d)} + ${par(b)} × ${c} = ${nstr(a * d + b * c)}（${X} の係数）`, `${target.html()} = ${right.html}`] });
  },
  () => {   // 複2次式 x⁴ − (p²+q²)x² + p²q²
    const p = ri(1, 3), q = ri(p + 1, 5), target = px(1, 0, -(p * p + q * q), 0, p * p * q * q);
    const right = fOpt([[P.lin(1, p), 1], [P.lin(1, -p), 1], [P.lin(1, q), 1], [P.lin(1, -q), 1]]);
    const wr = [fOpt([[P.lin(1, p), 1], [P.lin(1, -p), 1], [px(1, 0, q * q), 1]]), fOpt([[P.lin(1, -p), 2], [P.lin(1, -q), 2]]), fOpt([[px(1, 0, p * p), 1], [px(1, 0, -q * q), 1]]), fOpt([[P.lin(1, p), 2], [P.lin(1, q), 1], [P.lin(1, -q), 1]])];
    return chooseFac('次の式を因数分解しなさい。', right, wr, target,
      { expr: target.html(), idea: `${X}<sup>2</sup> = <i>X</i> とおくと、<i>X</i> の2次式になる。できた式がさらに因数分解できないか確かめる。`, hint: `${X}<sup>2</sup> を1つの文字（例えば <i>X</i>）とみて因数分解してみよう。`,
        steps: [`${X}<sup>2</sup> = <i>X</i> とおく：<i>X</i><sup>2</sup> ${MINUS} ${p * p + q * q}<i>X</i> + ${p * p * q * q} = (<i>X</i> ${MINUS} ${p * p})(<i>X</i> ${MINUS} ${q * q})`, `= (${X}<sup>2</sup> ${MINUS} ${p * p})(${X}<sup>2</sup> ${MINUS} ${q * q})`, `= ${right.html}`] });
  });

/** A − Q·B の x の次数が B より小さいか（割り算の商・余りの確かめ） */
const divOk = (A, B, Q, R) => Q.mul(B).add(R).eq(A) && degX(R) < degX(B);
gen('T3F-1-3',
  () => {   // 商と余り
    const linB = Math.random() < 0.5;
    const B = linB ? px(1, nz(-4, 4)) : px(1, ri(-3, 3), nz(-4, 4));
    const Q = linB ? px(nz(1, 3), nz(-5, 5), ri(-5, 5)) : px(nz(1, 3), ri(-5, 5));
    const R = linB ? px(nz(-9, 9)) : px(nz(-5, 5), ri(-6, 6));
    const A = Q.mul(B).add(R);
    if (degX(A) !== 3) return null;
    const mk = (q, r) => ({ html: `商 ${q.html()}，余り ${r.html()}`, key: 'D' + q.html() + '|' + r.html(), Q: q, R: r });
    const right = mk(Q, R);
    const wr = [mk(Q.add(P.c(1)), R.sub(B)), mk(Q.add(P.v('x', linB ? 1 : 0)).add(P.c(linB ? 0 : 1)), R), mk(Q, R.neg()), mk(Q.sub(P.c(1)), R.add(B)), mk(Q.scale(-1), R)];
    return qChoice(`${A.html()} を ${B.html()} で割ったときの商と余りはどれですか。`, right, wr,
      { idea: '割り算は「割られる式 = 割る式 × 商 + 余り」で、余りの次数は割る式より低い。筆算で次数の高い項から消していく。', hint: `まず ${A.terms()[0].v.n === 1 ? '' : nstr(A.terms()[0].v.n)}${X}<sup>3</sup> を消すには、${B.html()} に何を掛ければよいか考えよう。`,
        steps: [`筆算で、${sup(X, 3)} の項から順に消していく`, `商 ${Q.html()}，余り ${R.html()}`, `確かめ：(${B.html()})(${Q.html()}) + ${xpar(R)} = ${A.html()}`],
        verifyOpt: o => divOk(A, B, o.Q, o.R) });
  },
  () => {   // 2次式で割った余り（係数を答える）
    const p = ri(-3, 3), q = nz(-4, 4), B = px(1, p, q), Q = px(1, ri(-4, 4)), u = nz(-6, 6), w = ri(-6, 6);
    const R = px(u, w), A = Q.mul(B).add(R);
    if (degX(A) !== 3) return null;
    const roots = quadRoots(1, p, q);
    return qMulti(`${A.html()} を ${B.html()} で割ったときの余りを <i>a</i>${X} + <i>b</i> の形で表します。<i>a</i>，<i>b</i> を求めなさい。`, [{ label: '<i>a</i>', answer: F_(u) }, { label: '<i>b</i>', answer: F_(w) }],
      { idea: '筆算で割る。余りは割る式（2次）より次数が低いので1次以下。', hint: `筆算で、${sup(X, 3)} → ${sup(X, 2)} の順に消していこう。最後に残る1次式が余り。`,
        steps: [`商は ${Q.html()}`, `余りは ${R.html()}`],
        verify: ([a, b]) => roots.every(z => cnear0(cA(pfc(A, z), [-(a.toNumber() * z[0] + b.toNumber()), -(a.toNumber() * z[1])]))) });
  },
  () => {   // 割る式・商・余りから割られる式
    const B = px(1, nz(-4, 4)), Q = px(1, nz(-4, 4), ri(-4, 4)), r = nz(-8, 8), A = Q.mul(B).add(P.c(r));
    const wr = [Q.mul(B).sub(P.c(r)), Q.mul(B), Q.add(B).add(P.c(r)), Q.mul(px(1, -B.coef('x', 0).n)).add(P.c(r))];
    return qChoice(`ある式を ${B.html()} で割ると、商が ${Q.html()}，余りが ${nstr(r)} になりました。もとの式はどれですか。`, polyOpt(A), wr.map(polyOpt),
      { idea: '割られる式 = 割る式 × 商 + 余り。', hint: `(${B.html()})(${Q.html()}) + ${par(r)} を計算しよう。`,
        steps: [`(${B.html()})(${Q.html()}) + ${par(r)}`, `= ${A.html()}`],
        verifyOpt: o => { const root = -B.coef('x', 0).n; return o.poly.eval({ a: F_(0), b: F_(0), x: F_(root), y: F_(0) }).eq(F_(r)) && divOk(o.poly, B, Q, P.c(r)); } });
  });

// 分数式：値を何回か入れて比べる
const ratOpt = (n, d, html) => ({ html: html || fracHTML(n.html(), xpar(d)), key: 'Q' + (html || n.html() + '/' + d.html()), n, d });
function ratSame(o, f) { for (const x of [F_(7, 3), F_(-11, 4), F_(13, 5), F_(29, 7)]) { const e = { a: F_(0), b: F_(0), x, y: F_(0) }; const dv = o.d.eval(e); if (dv.n === 0) return false; const fv = f(x); if (!fv || !o.n.eval(e).div(dv).eq(fv)) return false; } return true; }
gen('T3F-1-4',
  () => {   // 分数式の掛け算
    const a = nz(-5, 5), b = nz(-5, 5); if (Math.abs(a) === Math.abs(b)) return null;
    const N1 = px(1, 0, -a * a), D1 = px(1, b, 0), N2 = px(1, 0), D2 = px(1, a);
    const f = x => { const v = [N1, D1, N2, D2].map(p => p.eval({ a: F_(0), b: F_(0), x, y: F_(0) })); if (v[1].n === 0 || v[3].n === 0) return null; return v[0].div(v[1]).mul(v[2].div(v[3])); };
    const right = ratOpt(px(1, -a), px(1, b));
    const wr = [ratOpt(px(1, a), px(1, b)), ratOpt(px(1, -a), px(1, -b)), ratOpt(px(1, -a), px(1, b, 0), fracHTML(px(1, -a).html(), `${X}(${px(1, b).html()})`)), ratOpt(px(1, -a, 0), px(1, b), fracHTML(`${X}(${px(1, -a).html()})`, px(1, b).html()))];
    const expr = `${fracHTML(N1.html(), D1.html())} × ${fracHTML(X, D2.html())}`;
    return qChoice('次の計算をしなさい。', right, wr,
      { expr, idea: '分子・分母をそれぞれ因数分解してから約分する。', hint: `${N1.html()} と ${D1.html()} を因数分解してみよう。`,
        steps: [`= ${fracHTML(`(${px(1, a).html()})(${px(1, -a).html()})`, `${X}(${px(1, b).html()})`)} × ${fracHTML(X, D2.html())}`, `= ${right.html}`],
        verifyOpt: o => ratSame(o, f) });
  },
  () => {   // 分数式の引き算
    const a = nz(-6, 6), b = nz(-6, 6); if (a === b) return null;
    const c = a - b, den = `(${px(1, -a).html()})(${px(1, -b).html()})`, D = px(1, -a).mul(px(1, -b));
    const f = x => { if (x.eq(F_(a)) || x.eq(F_(b))) return null; return F_(1).div(x.sub(F_(a))).sub(F_(1).div(x.sub(F_(b)))); };
    const right = ratOpt(px(c), D, fracHTML(nstr(c), den));
    const wr = [ratOpt(px(-c), D, fracHTML(nstr(-c), den)), ratOpt(px(2, -a - b), D, fracHTML(px(2, -a - b).html(), den)), ratOpt(px(1), D, fracHTML('1', den)), ratOpt(px(c), px(2, -a - b))];
    return qChoice('次の計算をしなさい。', right, wr,
      { expr: `${fracHTML(1, px(1, -a).html())} ${MINUS} ${fracHTML(1, px(1, -b).html())}`, idea: '分母を (x − a)(x − b) にそろえて（通分して）、分子どうしを計算する。', hint: '分母を掛け合わせた式で通分しよう。引くほうの分子には括弧をつけて。',
        steps: [`= ${fracHTML(`(${px(1, -b).html()}) ${MINUS} (${px(1, -a).html()})`, den)}`, `= ${right.html}`],
        verifyOpt: o => ratSame(o, f) });
  });

/** 分数 v を小数に直した最初の k けた（くり返しの確かめ用） */
function decDigits(v, k) { let r = v.n % v.d, s = ''; for (let i = 0; i < k; i++) { r *= 10; s += Math.floor(r / v.d); r %= v.d; } return s; }
gen('T3F-1-5',
  () => {   // 循環小数を分数に
    const t = ri(1, 3); let disp, val, pat, a = 0, b = 0;
    if (t === 1) { const ab = ri(10, 98); if (ab % 11 === 0) return null; val = F_(ab, 99); disp = `0.${String(ab).repeat(3)}…（${ab} が繰り返す）`; pat = String(ab).repeat(6); }
    else if (t === 2) { const a = ri(1, 8); val = F_(a, 9); disp = `0.${String(a).repeat(4)}…（${a} が繰り返す）`; pat = String(a).repeat(12); }
    else { a = ri(1, 9); b = ri(1, 8); if (a === b) return null; val = F_(10 * a + b - a, 90); disp = `0.${a}${String(b).repeat(4)}…（小数第2位から ${b} が繰り返す）`; pat = String(a) + String(b).repeat(11); }
    const k = t === 1 ? 2 : 1;
    return qNum(`循環小数 ${disp} を分数で表しなさい。`, val, { idea: 'x = 循環小数 とおき、繰り返しの長さだけ 10 倍・100 倍して引くと、繰り返しの部分が消える。', hint: `x とおいて、${t === 1 ? '100' : '10'} 倍した式から x を引いてみよう。`,
      steps: t === 3 ? [`10x = ${a}.${String(b).repeat(3)}…，100x = ${a}${b}.${String(b).repeat(3)}… で、小数部分が同じになる`, `100x − 10x = ${10 * a + b} − ${a} より 90x = ${9 * a + b}`, `x = ${fh(val)}`] : [`${k === 2 ? '100' : '10'}x − x で、繰り返しの部分が消える`, `${k === 2 ? 99 : 9}x = ${val.mul(F_(k === 2 ? 99 : 9)).n}`, `x = ${fh(val)}`],
      verify: v => v.n > 0 && v.n < v.d && decDigits(v, 12) === pat.slice(0, 12) });
  },
  () => {   // 分母の有理化 c/(√m − √n)
    const NS = [2, 3, 5, 6, 7, 10, 11]; const m = pick(NS), n = pick(NS.filter(z => z < m)); if (!n) return null;
    const d = m - n, kk = ri(1, 3), c = d * kk, target = c / (Math.sqrt(m) - Math.sqrt(n));
    const sm = `√${m} + √${n}`, df = `√${m} ${MINUS} √${n}`;
    const right = valOpt(kk === 1 ? sm : `${kk}(${sm})`, kk * (Math.sqrt(m) + Math.sqrt(n)));
    const wr = [valOpt(kk === 1 ? df : `${kk}(${df})`, kk * (Math.sqrt(m) - Math.sqrt(n))), valOpt(`${c}(${sm})`, c * (Math.sqrt(m) + Math.sqrt(n))), valOpt(fracHTML(kk === 1 ? sm : `${kk}(${sm})`, m + n), kk * (Math.sqrt(m) + Math.sqrt(n)) / (m + n)), valOpt(`${kk + 1}(${sm})`, (kk + 1) * (Math.sqrt(m) + Math.sqrt(n)))];
    return chooseVal('次の式の分母を有理化しなさい。', right, wr, target,
      { expr: fracHTML(c, df), idea: '分母が √m − √n のときは、分子と分母に √m + √n を掛ける。(√m − √n)(√m + √n) = m − n。', hint: `分子と分母に (${sm}) を掛けてみよう。`,
        steps: [`= ${fracHTML(`${c}(${sm})`, `(${df})(${sm})`)}`, `= ${fracHTML(`${c}(${sm})`, `${m} ${MINUS} ${n}`)}`, `= ${right.html}`] });
  },
  () => {   // 二重根号
    const n = ri(1, 6), m = ri(n + 1, 9); if ([1, 4, 9].includes(m) && [1, 4, 9].includes(n)) return null;
    const s = m + n, t = m * n, minus = Math.random() < 0.5; if (sqrtSimp(t)[0] !== 1) return null;
    const target = Math.sqrt(s + (minus ? -2 : 2) * Math.sqrt(t));
    const r = q => rt(1, q);
    const right = valOpt(`${r(m)} ${minus ? MINUS : '+'} ${r(n)}`, Math.sqrt(m) + (minus ? -1 : 1) * Math.sqrt(n));
    const wr = [valOpt(`${r(m)} ${minus ? '+' : MINUS} ${r(n)}`, Math.sqrt(m) - (minus ? -1 : 1) * Math.sqrt(n)), valOpt(`${r(n)} ${MINUS} ${r(m)}`, Math.sqrt(n) - Math.sqrt(m)), valOpt(`${r(s)} ${minus ? MINUS : '+'} ${r(2 * t)}`, Math.sqrt(s) + (minus ? -1 : 1) * Math.sqrt(2 * t)), valOpt(`${r(s)} ${minus ? MINUS : '+'} ${r(t)}`, Math.sqrt(s) + (minus ? -1 : 1) * Math.sqrt(t))];
    return chooseVal('次の式の二重根号をはずして簡単にしなさい。', right, wr, target,
      { expr: `√(${s} ${minus ? MINUS : '+'} 2√${t})`, idea: `足して ${s}、掛けて ${t} になる2つの数 m，n（m > n）を探すと、√(m + n ± 2√mn) = √m ± √n。引くときは大きいほうを前に。`, hint: `足して ${s}、掛けて ${t} になる2つの数は？`,
        steps: [`${m} + ${n} = ${s}，${m} × ${n} = ${t}`, `√(${s} ${minus ? MINUS : '+'} 2√${t}) = √(${sup(`(√${m} ${minus ? MINUS : '+'} √${n})`, 2)})`, `= √${m} ${minus ? MINUS : '+'} √${n}`, `= ${right.html}${minus ? '（√' + m + ' > √' + n + ' なので、この順にすると正の数）' : ''}`] });
  });

// ======== 体系数学3 数式・関数編 第2章 複素数と方程式 ========
const cmulF = ([a, b], [c, d]) => [a.mul(c).sub(b.mul(d)), a.mul(d).add(b.mul(c))];
const cdivF = ([a, b], [c, d]) => { const n = c.mul(c).add(d.mul(d)); return [a.mul(c).add(b.mul(d)).div(n), b.mul(c).sub(a.mul(d)).div(n)]; };
const RI = [{ label: '実部', answer: null }, { label: '虚部', answer: null }];
gen('T3F-2-1',
  () => {   // 積
    const z1 = [F_(nz(-5, 5)), F_(nz(-5, 5))], z2 = [F_(nz(-5, 5)), F_(nz(-5, 5))], w = cmulF(z1, z2);
    const expr = `(${cH(...z1)})(${cH(...z2)})`;
    return qMulti(`次の計算をして、<i>a</i> + <i>b</i>${II} の形で表します。実部 <i>a</i> と虚部 <i>b</i> を答えなさい。`, [{ label: '実部 <i>a</i>', answer: w[0] }, { label: '虚部 <i>b</i>', answer: w[1] }],
      { expr, idea: `文字式と同じように展開し、${II}<sup>2</sup> = −1 に置き換える。`, hint: `ふつうに展開して、${II}<sup>2</sup> が出てきたら −1 にしよう。`,
        steps: [`= ${z1[0].mul(z2[0]).n} ${MINUS} ${par(z1[0].mul(z2[1]).neg())}${II}`.replace(/.*/, `= ${nstr(z1[0].mul(z2[0]).n)} + ${par(z1[0].mul(z2[1]))}${II} + ${par(z1[1].mul(z2[0]))}${II} + ${par(z1[1].mul(z2[1]))}${II}<sup>2</sup>`), `${II}<sup>2</sup> = −1 より = ${cH(...w)}`],
        verify: ([a, b]) => { const q = cdivF([a, b], z2); return q[0].eq(z1[0]) && q[1].eq(z1[1]); } });
  },
  () => {   // 商
    const w = [F_(nz(-4, 4)), F_(ri(-4, 4))], z2 = [F_(nz(-3, 3)), F_(nz(-3, 3))], z1 = cmulF(w, z2), n = z2[0].mul(z2[0]).add(z2[1].mul(z2[1]));
    const conj = cH(z2[0], z2[1].neg());
    return qMulti(`次の計算をして、<i>a</i> + <i>b</i>${II} の形で表します。実部 <i>a</i> と虚部 <i>b</i> を答えなさい。`, [{ label: '実部 <i>a</i>', answer: w[0] }, { label: '虚部 <i>b</i>', answer: w[1] }],
      { expr: fracHTML(cH(...z1), cH(...z2)), idea: '分母と共役な複素数を、分子と分母に掛ける。分母は実数になる。', hint: `分子と分母に ${conj} を掛けよう。分母は (a + bi)(a − bi) = a² + b² になる。`,
        steps: [`分子と分母に ${conj} を掛ける`, `分母：${n.n}、分子：${cH(...cmulF(z1, [z2[0], z2[1].neg()]))}`, `= ${cH(...w)}`],
        verify: ([a, b]) => { const q = cmulF([a, b], z2); return q[0].eq(z1[0]) && q[1].eq(z1[1]); } });
  },
  () => {   // iⁿ
    const n = ri(5, 40), opts = [['1', [1, 0]], [MINUS + '1', [-1, 0]], [II, [0, 1]], [MINUS + II, [0, -1]]].map(([h, c]) => ({ html: h, key: 'C' + h, c }));
    let z = [1, 0]; for (let i = 0; i < n; i++) z = cM(z, [0, 1]);
    const right = opts.find(o => o.c[0] === Math.round(z[0]) && o.c[1] === Math.round(z[1]));
    return qChoice(`${sup(II, n)} を計算しなさい。`, right, opts.filter(o => o !== right),
      { idea: `${II}<sup>4</sup> = 1 なので、${II} の累乗は4つごとに繰り返す。指数を4で割った余りを見る。`, hint: `${II}<sup>2</sup> = −1、${II}<sup>3</sup> = −${II}、${II}<sup>4</sup> = 1。${n} を4で割った余りは？`,
        steps: [`${n} = 4 × ${Math.floor(n / 4)} + ${n % 4}`, n % 4 === 0 ? `${sup(II, n)} = ${sup(`(${II}<sup>4</sup>)`, n / 4)} = 1` : `${sup(II, n)} = ${n % 4 === 1 ? II : sup(II, n % 4)} = ${right.html}`],
        verifyOpt: o => { let w = [1, 0]; for (let i = 0; i < n; i++) w = [-w[1], w[0]]; return o.c[0] === w[0] && o.c[1] === w[1]; } });
  });

const KINDS3 = ['異なる2つの実数解', '重解', '異なる2つの虚数解', '解はない'];
gen('T3F-2-2',
  () => {   // 判別式で解の種類
    const a = nz(-3, 3), t = ri(0, 2); let b, c;
    if (t === 1) { const r = nz(-4, 4), k = a; b = -2 * k * r; c = k * r * r; }
    else { b = ri(-6, 6); c = nz(-8, 8); }
    const D = b * b - 4 * a * c, f = px(a, b, c);
    const opts = KINDS3.map(h => ({ html: h, key: 'T' + h }));
    const idx = D > 0 ? 0 : D === 0 ? 1 : 2;
    const vy = F_(c).sub(F_(b * b, 4 * a));   // 頂点の y 座標
    return qChoice(`2次方程式 ${f.html()} = 0 の解の種類はどれですか。`, opts[idx], opts.filter((_, i) => i !== idx),
      { idea: '判別式 D = b² − 4ac の符号で決まる。D > 0 なら異なる2つの実数解、D = 0 なら重解、D < 0 なら異なる2つの虚数解。', hint: `D = b² − 4ac を計算しよう。a = ${nstr(a)}，b = ${nstr(b)}，c = ${nstr(c)}。`,
        steps: [`D = ${sup(par(b), 2)} − 4·${par(a)}·${par(c)} = ${nstr(D)}`, `D ${D > 0 ? '> 0' : D === 0 ? '= 0' : '< 0'} より ${opts[idx].html}`],
        verifyOpt: o => { const s = vy.n === 0 ? 1 : (a > 0) === vy.isNeg() ? 0 : 2; return o.key === 'T' + KINDS3[s]; } });
  },
  () => {   // 重解をもつ k と重解
    const b = nz(-6, 6), k = b * b;
    return qMulti(`2次方程式 ${X}<sup>2</sup> ${b < 0 ? MINUS : '+'} ${Math.abs(2 * b) === 1 ? '' : Math.abs(2 * b)}${X} + <i>k</i> = 0 が重解をもつように、定数 <i>k</i> の値を定めなさい。また、そのときの重解を求めなさい。`, [{ label: '<i>k</i>', answer: F_(k) }, { label: '重解 ' + X, answer: F_(-b) }],
      { idea: '重解をもつ ⇔ 判別式 D = 0。重解は x = −b/(2a)。', hint: 'D = 0 になる k を求めよう。（b/2 を使うと D/4 = (b/2)² − ac で計算が楽）',
        steps: [`D/4 = ${sup(par(b), 2)} − <i>k</i> = 0 より <i>k</i> = ${k}`, `重解は ${X} = ${nstr(-b)}（${X}<sup>2</sup> ${b < 0 ? MINUS : '+'} ${Math.abs(2 * b)}${X} + ${k} = ${sup(`(${px(1, b).html()})`, 2)}）`],
        verify: ([kk, x0]) => { const f = F_(1).mul(x0).mul(x0).add(F_(2 * b).mul(x0)).add(kk); return f.n === 0 && F_(2).mul(x0).add(F_(2 * b)).n === 0; } });
  },
  () => {   // 虚数解
    const p = ri(-4, 4), m = ri(1, 3), s = pick([1, 1, 2, 3]), f = px(1, 2 * p, p * p + m * m * s);
    const mk = (h, q, s2, i) => rOpt([{ h, q, s: s2, i }]);
    const right = mk(-p, m, s, true);
    const wr = [mk(p || 1, m, s, true), mk(-p, m, s, false), mk(-p, 2 * m, s, true), mk(-p, m, s + 1, true), mk(-2 * p || 2, m, s, true)];
    const ok = o => rootsOk(f, o.roots, 2);
    return qChoice(`2次方程式 ${f.html()} = 0 を解きなさい。`, right, wr.filter(o => !ok(o)),
      { idea: `解の公式を使う。√ の中が負になったら、√(−a) = √a ${II}（a > 0）。`, hint: `解の公式 ${X} = (−b ± √(b² − 4ac))/2a。b が偶数なら ${X} = −b′ ± √(b′² − ac)（b = 2b′）も使える。`,
        steps: [`${X} = ${p === 0 ? '' : nstr(-p) + ' '}± √(${sup(par(p), 2)} − ${p * p + m * m * s})`, `= ${p === 0 ? '' : nstr(-p) + ' '}± √(${MINUS}${m * m * s})`, right.html],
        verifyOpt: ok });
  });

/** 2次方程式の係数から2つの解（複素数）を出して、式の値を計算（検算用） */
function vietaVal(a, b, c, f) { const [r1, r2] = quadRoots(a, b, c); const v = f(r1, r2); return v; }
const VIETA = [
  ['α<sup>2</sup> + β<sup>2</sup>', (S, Q) => S.mul(S).sub(Q.mul(F_(2))), (a, b) => cA(cM(a, a), cM(b, b)), (S, Q) => `(α + β)<sup>2</sup> − 2αβ = ${sup(par(S), 2)} − 2·${par(Q)}`],
  ['α<sup>3</sup> + β<sup>3</sup>', (S, Q) => S.pow(3).sub(F_(3).mul(Q).mul(S)), (a, b) => cA(cM(cM(a, a), a), cM(cM(b, b), b)), (S, Q) => `(α + β)<sup>3</sup> − 3αβ(α + β) = ${sup(par(S), 3)} − 3·${par(Q)}·${par(S)}`],
  ['(α − β)<sup>2</sup>', (S, Q) => S.mul(S).sub(Q.mul(F_(4))), (a, b) => { const d = [a[0] - b[0], a[1] - b[1]]; return cM(d, d); }, (S, Q) => `(α + β)<sup>2</sup> − 4αβ = ${sup(par(S), 2)} − 4·${par(Q)}`],
  ['α<sup>2</sup>β + αβ<sup>2</sup>', (S, Q) => S.mul(Q), (a, b) => cM(cM(a, b), cA(a, b)), (S, Q) => `αβ(α + β) = ${par(Q)}·${par(S)}`],
  [fracHTML(1, 'α') + ' + ' + fracHTML(1, 'β'), (S, Q) => S.div(Q), (a, b) => { const ab = cM(a, b), s = cA(a, b), n = ab[0] * ab[0] + ab[1] * ab[1]; return [(s[0] * ab[0] + s[1] * ab[1]) / n, (s[1] * ab[0] - s[0] * ab[1]) / n]; }, (S, Q) => `${fracHTML('α + β', 'αβ')} = ${fracHTML(fh(S), fh(Q))}`],
];
function vietaQ(a) {
  const b = ri(-7, 7), c = nz(-6, 6), S = F_(-b, a), Q = F_(c, a), [lab, fs, fn, st] = pick(VIETA), ans = fs(S, Q), f = px(a, b, c);
  return qNum(`2次方程式 ${f.html()} = 0 の2つの解を α，β とするとき、${lab} の値を求めなさい。`, ans,
    { idea: '解と係数の関係 α + β = −b/a，αβ = c/a を使い、求める式を α + β と αβ で表す。', hint: `α + β = ${fh(S)}，αβ = ${fh(Q)}。求める式を α + β と αβ だけで表してみよう。`,
      steps: [`α + β = ${fh(S)}，αβ = ${fh(Q)}`, `${lab} = ${st(S, Q)}`, `= ${fh(ans)}`],
      verify: v => { const z = vietaVal(a, b, c, fn); return Math.abs(z[1]) < 1e-6 && near(z[0], v.toNumber()); } });
}
gen('T3F-2-3',
  () => vietaQ(1),
  () => vietaQ(pick([2, 3])),
  () => {   // 2数を解とする2次方程式
    const m = nz(-4, 4), q = ri(1, 3), s = pick([2, 3, 5]), isI = Math.random() < 0.4;
    const S = 2 * m, Q = isI ? m * m + q * q * s : m * m - q * q * s, right = px(1, -S, Q);
    const r1 = isI ? `${nstr(m)} + ${rt(q, s)}${II}` : `${nstr(m)} + ${rt(q, s)}`, r2 = isI ? `${nstr(m)} ${MINUS} ${rt(q, s)}${II}` : `${nstr(m)} ${MINUS} ${rt(q, s)}`;
    const roots = rootsV([{ h: m, q, s, i: isI }]);
    const wr = [px(1, S, Q), px(1, -S, -Q), px(1, -m, Q), px(1, -S, isI ? m * m - q * q * s : m * m + q * q * s)];
    return qChoice(`${r1}，${r2} を解とする2次方程式はどれですか。`, polyOpt(right).html ? Object.assign(polyOpt(right), { html: right.html() + ' = 0' }) : null, wr.map(p => Object.assign(polyOpt(p), { html: p.html() + ' = 0' })),
      { idea: 'α，β を解とする2次方程式は x² − (α + β)x + αβ = 0。', hint: '2つの数の和と積を計算しよう。',
        steps: [`和 = ${S}，積 = ${sup(par(F_(m)), 2)} ${isI ? '+' : MINUS} ${sup(`(${rt(q, s)})`, 2)} = ${Q}`, `${right.html()} = 0`],
        verifyOpt: o => roots.every(z => cnear0(pfc(o.poly, z))) });
  });

/** 組み立て除法（係数の配列・高い次数から）で x − a で割った余り（検算用） */
function synRem(cs, a) { let r = 0; for (const c of cs) r = r * a + c; return r; }
gen('T3F-2-4',
  () => {   // 剰余の定理
    const cs = [nz(1, 3) * sgn(), ri(-5, 5), ri(-6, 6), ri(-9, 9)], a = nz(-3, 3), f = px(...cs), r = f.eval({ a: F_(0), b: F_(0), x: F_(a), y: F_(0) });
    return qNum(`${f.html()} を ${px(1, -a).html()} で割ったときの余りを求めなさい。`, r,
      { idea: '剰余の定理：P(x) を x − a で割った余りは P(a)。', hint: `割らなくても、P(${nstr(a)}) を計算すれば余りが分かる。`,
        steps: [`余り = P(${nstr(a)})`, `= ${par(cs[0])}·${sup(par(a), 3)} + ${par(cs[1])}·${sup(par(a), 2)} + ${par(cs[2])}·${par(a)} + ${par(cs[3])}`, `= ${nstr(r.n)}`],
        verify: v => v.eq(F_(synRem(cs, a))) });
  },
  () => {   // 因数定理で k
    const a = nz(-3, 3), k = ri(-5, 5), b = ri(-6, 6), c = -(a ** 3 + k * a * a + b * a);
    if (Math.abs(c) > 40) return null;
    const stem = `${X}<sup>3</sup> + <i>k</i>${X}<sup>2</sup> ${b < 0 ? MINUS : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${b === 0 ? '' : X} ${c < 0 ? MINUS : '+'} ${Math.abs(c)}`.replace(/ \+ \s*(?= )/, ' ').replace(/  +/g, ' ');
    const body = b === 0 ? `${X}<sup>3</sup> + <i>k</i>${X}<sup>2</sup> ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : stem;
    return qNum(`${body} が ${px(1, -a).html()} で割り切れるように、定数 <i>k</i> の値を定めなさい。`, F_(k),
      { idea: '因数定理：P(x) が x − a で割り切れる ⇔ P(a) = 0。', hint: `P(${nstr(a)}) = 0 になる k を求めよう。`,
        steps: [`P(${nstr(a)}) = ${sup(par(a), 3)} + <i>k</i>·${sup(par(a), 2)} + ${par(b)}·${par(a)} + ${par(c)} = 0`, `${a * a}<i>k</i> ${(a ** 3 + b * a + c) < 0 ? MINUS : '+'} ${Math.abs(a ** 3 + b * a + c)} = 0`, `<i>k</i> = ${nstr(k)}`],
        verify: v => v.isInt() && synRem([1, v.n, b, c], a) === 0 });
  },
  () => {   // (x−a)(x−b) で割った余り
    const a = nz(-3, 3), b = nz(-3, 3); if (a === b) return null;
    const p = nz(-5, 5), q = ri(-6, 6), r1 = p * a + q, r2 = p * b + q;
    return qMulti(`多項式 P(${X}) を ${px(1, -a).html()} で割ると余りが ${nstr(r1)}，${px(1, -b).html()} で割ると余りが ${nstr(r2)} です。P(${X}) を (${px(1, -a).html()})(${px(1, -b).html()}) で割ったときの余りを <i>a</i>${X} + <i>b</i> と表すとき、<i>a</i>，<i>b</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: F_(p) }, { label: '<i>b</i>', answer: F_(q) }],
      { idea: '2次式で割った余りは1次以下なので ax + b とおく。P(x) = (x − a)(x − b)Q(x) + ax + b に x = a，b を入れる。', hint: `P(${nstr(a)}) = ${nstr(r1)}，P(${nstr(b)}) = ${nstr(r2)}。余り ax + b に代入した式を2つ作ろう。`,
        steps: [`${cpre(a)}<i>a</i> + <i>b</i> = ${nstr(r1)}`, `${cpre(b)}<i>a</i> + <i>b</i> = ${nstr(r2)}`, `<i>a</i> = ${nstr(p)}，<i>b</i> = ${nstr(q)}`],
        verify: ([u, w]) => { const Pf = px(1, -a).mul(px(1, -b)).mul(px(1, 2)).add(px(u, w)); const e = x => Pf.eval({ a: F_(0), b: F_(0), x: F_(x), y: F_(0) }); return e(a).eq(F_(r1)) && e(b).eq(F_(r2)); } });
  });

gen('T3F-2-5',
  () => {   // (x − r)(2次式) = 0
    const r = nz(-3, 3), intQ = Math.random() < 0.4; let Q, quad;
    if (intQ) { const s = nz(-4, 4), t = nz(-4, 4); if (s === t || s === r || t === r) return null; Q = px(1, -s - t, s * t); quad = [{ r: s }, { r: t }].sort((u, v) => v.r - u.r); }
    else { const h = ri(-3, 3), q = ri(1, 3), sq = pick([1, 2, 3]), isI = Math.random() < 0.6; const c = isI ? h * h + q * q * sq : h * h - q * q * sq; if (!isI && sq === 1) return null; Q = px(1, -2 * h, c); quad = [{ h, q, s: sq, i: isI }]; }
    const f = px(1, -r).mul(Q);
    const right = rOpt([{ r }, ...quad]);
    const flip = quad.map(t => t.r !== undefined ? { r: -t.r } : Object.assign({}, t, { h: -t.h || 1 }));
    const wr = [rOpt([{ r: -r }, ...quad]), rOpt([{ r }, ...flip]), rOpt([{ r: -r }, ...flip]), rOpt([{ r }, ...quad.map(t => t.r !== undefined ? { r: t.r + 1 } : Object.assign({}, t, { i: !t.i }))])];
    const ok = o => rootsOk(f, o.roots, 3);
    return qChoice(`3次方程式 ${f.html()} = 0 を解きなさい。`, right, wr.filter(o => !ok(o)),
      { idea: '因数定理で解を1つ見つけ（定数項の約数を代入）、x − a でくくる。残りは2次方程式。', hint: `${X} = ±1，±2，±3 … を代入して、0 になるものを探そう。`,
        steps: [`P(${nstr(r)}) = 0 より ${px(1, -r).html()} を因数にもつ`, `${f.html()} = (${px(1, -r).html()})(${Q.html()})`, right.html],
        verifyOpt: ok });
  },
  () => {   // x³ = ±m³
    const m = ri(1, 3), s = sgn(), f = px(1, 0, 0, -s * m ** 3);
    const d = m % 2 === 0 ? 1 : 2, h = m % 2 === 0 ? s * m / 2 : s * m;
    const qq = m % 2 === 0 ? m / 2 : m;
    const right = rOpt([{ r: s * m }, { h: -h, q: qq, s: 3, i: true, d }]);
    const wr = [rOpt([{ r: s * m }, { h, q: qq, s: 3, i: true, d }]), rOpt([{ r: -s * m }, { h: -h, q: qq, s: 3, i: true, d }]), rOpt([{ r: s * m }, { h: -h, q: qq, s: 3, i: false, d }]), rOpt([{ r: s * m }, { r: -s * m }])];
    const ok = o => rootsOk(f, o.roots, 3);
    return qChoice(`方程式 ${X}<sup>3</sup> = ${nstr(s * m ** 3)} を解きなさい。`, right, wr.filter(o => !ok(o)),
      { idea: `${X}<sup>3</sup> ${s > 0 ? MINUS : '+'} ${m ** 3} = 0 を3乗の公式で因数分解する。`, hint: `${X}<sup>3</sup> ${s > 0 ? MINUS : '+'} ${m ** 3} = (${px(1, -s * m).html()})(…) と因数分解しよう。`,
        steps: [`(${px(1, -s * m).html()})(${px(1, s * m, m * m).html()}) = 0`, `${px(1, s * m, m * m).html()} = 0 を解の公式で解く`, right.html],
        verifyOpt: ok });
  },
  () => {   // 複2次方程式
    const u = pick([1, 2, 3, 4, 5, 9]), v = -pick([1, 2, 3, 4]); if (u === -v) return null;
    const f = px(1, 0, -(u + v), 0, u * v);
    const part = (w, i) => w === 1 || w === 4 || w === 9 ? (i ? { h: 0, q: Math.sqrt(w), s: 1, i: true } : { h: 0, q: Math.sqrt(w), s: 1, i: false }) : { h: 0, q: 1, s: w, i };
    const right = rOpt([part(u, false), part(-v, true)]);
    const wr = [rOpt([part(u, true), part(-v, false)]), rOpt([part(u, false), part(-v, false)]), rOpt([part(u, true), part(-v, true)]), rOpt([part(u + 1, false), part(-v, true)])];
    const ok = o => rootsOk(f, o.roots, 4);
    return qChoice(`4次方程式 ${f.html()} = 0 を解きなさい。`, right, wr.filter(o => !ok(o)),
      { idea: `${X}<sup>2</sup> = <i>X</i> とおくと2次方程式。<i>X</i> = 負の数 のときは虚数解になる。`, hint: `${X}<sup>2</sup> = <i>X</i> とおいて因数分解しよう。`,
        steps: [`(${X}<sup>2</sup> ${MINUS} ${u})(${X}<sup>2</sup> + ${-v}) = 0`, `${X}<sup>2</sup> = ${u}，${X}<sup>2</sup> = ${nstr(v)}`, right.html],
        verifyOpt: ok });
  });

gen('T3F-2-6',
  () => {   // 分数方程式 k/(x−a) = m/(x−b)
    const a = ri(-4, 4), b = ri(-4, 4), k = nz(-4, 4), m = nz(-4, 4); if (a === b || k === m) return null;
    const x0 = F_(k * b - m * a, k - m); if (x0.eq(F_(a)) || x0.eq(F_(b)) || x0.d > 6) return null;
    return qNum(`方程式 ${fracHTML(nstr(k), px(1, -a).html())} = ${fracHTML(nstr(m), px(1, -b).html())} を解きなさい。`, x0,
      { pre: X + ' =', idea: '両辺に分母の積を掛けて分母をはらう。最後に、分母が 0 にならないか確かめる。', hint: `両辺に (${px(1, -a).html()})(${px(1, -b).html()}) を掛けよう。`,
        steps: [`${nstr(k)}(${px(1, -b).html()}) = ${nstr(m)}(${px(1, -a).html()})`, `${nstr(k - m)}${X} = ${nstr(k * b - m * a)}`, `${X} = ${fh(x0)}（分母は 0 にならない）`],
        verify: v => !v.eq(F_(a)) && !v.eq(F_(b)) && F_(k).div(v.sub(F_(a))).eq(F_(m).div(v.sub(F_(b)))) });
  },
  () => {   // 無理方程式 √(x + a) = x − b
    const t1 = ri(2, 5), b = ri(-4, 4), a = t1 * (t1 - 1) - b, x1 = t1 + b, x2 = 1 - t1 + b;
    return qNum(`方程式 √(${px(1, a).html()}) = ${px(1, -b).html()} を解きなさい。`, F_(x1),
      { pre: X + ' =', idea: '両辺を2乗して解き、もとの式に代入して確かめる。2乗すると、もとの式を満たさない解（無縁解）が紛れ込むことがある。', hint: '両辺を2乗して2次方程式を解き、出てきた解をもとの式に入れて確かめよう。',
        steps: [`両辺を2乗：${px(1, a).html()} = ${sup(`(${px(1, -b).html()})`, 2)}`, `${px(1, -2 * b - 1, b * b - a).html()} = 0 より ${X} = ${nstr(x1)}，${nstr(x2)}`, `${X} = ${nstr(x2)} は右辺が ${nstr(x2 - b)}（負）になるので不適。${X} = ${nstr(x1)}`],
        verify: v => { if (!v.isInt()) return false; const L = v.n + a, R = v.n - b; return L >= 0 && R >= 0 && L === R * R; } });
  });

// ======== 体系数学3 数式・関数編 第3章 2次関数とグラフ ========
/** y = a(x − p)² + q の右辺の HTML */
function vfH(a, p, q) {
  a = a instanceof Fr ? a : F_(a); p = p instanceof Fr ? p : F_(p); q = q instanceof Fr ? q : F_(q);
  const co = a.eq(F_(1)) ? '' : a.eq(F_(-1)) ? MINUS : fh(a);
  const sq = p.n === 0 ? sup(X, 2) : sup(`(${X} ${p.isNeg() ? '+' : MINUS} ${fh(p.abs())})`, 2);
  return `${co}${sq}${q.n === 0 ? '' : ` ${q.isNeg() ? MINUS : '+'} ${fh(q.abs())}`}`;
}
const vfP = (a, p, q) => px(1, -p).pow(2).scale(a).add(P.c(q));
const evX = (p, x) => p.eval({ a: F_(0), b: F_(0), x: x instanceof Fr ? x : F_(x), y: F_(0) });
const vfOpt = (a, p, q) => ({ html: '<i>y</i> = ' + vfH(a, p, q), key: 'VF' + vfH(a, p, q), f: t => a * (t - p) ** 2 + q });
gen('T3F-3-1',
  () => {   // 頂点
    const a = nz(-3, 3), p = ri(-4, 4), q = ri(-6, 6), f = vfP(a, p, q);
    return qMulti(`放物線 <i>y</i> = ${f.html()} の頂点の座標を求めなさい。`, [{ label: '頂点の ' + X + ' 座標', answer: F_(p) }, { label: '頂点の <i>y</i> 座標', answer: F_(q) }],
      { idea: 'y = a(x − p)² + q の形（平方完成）にすると、頂点は (p, q)。', hint: `${a === 1 ? '' : nstr(a) + ' で x の項をくくってから、'}( )² の形を作ろう（平方完成）。`,
        steps: [`<i>y</i> = ${f.html()}`, a === 1 ? `= ${sup(`(${px(1, -p).html()})`, 2)} ${MINUS} ${sup(par(p), 2)} + ${par(f.coef('x', 0))}` : `= ${nstr(a)}(${px(1, -2 * p, 0).html()}) ${f.coef('x', 0).isNeg() ? MINUS : '+'} ${fh(f.coef('x', 0).abs())}`, `= ${vfH(a, p, q)}`, `頂点 (${nstr(p)}, ${nstr(q)})`],
        verify: ([u, w]) => [1, 2].every(h => evX(f, u.add(F_(h))).eq(evX(f, u.sub(F_(h))))) && evX(f, u).eq(w) });
  },
  () => {   // 平方完成（分数の頂点もあり）
    const a = pick([1, -1, 2, -2, 3]), half = a === 1 && Math.random() < 0.4;
    const p = half ? F_(2 * ri(-3, 3) + 1, 2) : F_(ri(-4, 4)), q = half ? F_(4 * ri(-4, 4) - 1, 4) : F_(ri(-6, 6));
    const f = px(1, 0).sub(P.c(p)).pow(2).scale(a).add(P.c(q));
    const c0 = f.coef('x', 0);
    const mk = (aa, pp, qq) => ({ html: '<i>y</i> = ' + vfH(aa, pp, qq), key: 'VF' + vfH(aa, pp, qq), f: t => aa * (t - pp.toNumber()) ** 2 + qq.toNumber() });
    const right = mk(a, p, q);
    const wr = [mk(a, p.neg(), q), mk(a, p, c0.sub(p.mul(p))), mk(a, p, q.neg()), mk(a, p.neg(), q.neg())];
    return chooseFn(`<i>y</i> = ${f.html()} を <i>y</i> = <i>a</i>(${X} − <i>p</i>)<sup>2</sup> + <i>q</i> の形に変形したものはどれですか。`, right, wr, t => pfx(f, t), SAMP_T,
      { idea: `${X}<sup>2</sup> の係数で x の項をくくり、(x + ○)² − ○² を使って平方完成する。くくった係数をかけ忘れない。`, hint: '展開してもとの式に戻るか、確かめてみよう。',
        steps: [`<i>y</i> = ${f.html()}`, `= ${vfH(a, p, q)}`, `（確かめ：展開すると ${f.html()}）`] });
  });

gen('T3F-3-2',
  () => {   // 平行移動
    const a = nz(-2, 2), p = ri(-3, 3), q = ri(-4, 4), m = nz(-4, 4), n = nz(-4, 4), f = vfP(a, p, q);
    const right = vfOpt(a, p + m, q + n);
    const wr = [vfOpt(a, p - m, q + n), vfOpt(a, p + m, q - n), vfOpt(a, p - m, q - n), vfOpt(-a, p + m, q + n)];
    return chooseFn(`放物線 <i>y</i> = ${f.html()} を、${X} 軸方向に ${nstr(m)}，<i>y</i> 軸方向に ${nstr(n)} だけ平行移動した放物線の式はどれですか。`, right, wr, t => pfx(f, t - m) + n, SAMP_T,
      { idea: '平方完成して頂点を求め、頂点を移動する。（または x を x − m，y を y − n に置き換える）', hint: 'まず頂点を求めて、その頂点がどこに移るか考えよう。',
        steps: [`<i>y</i> = ${vfH(a, p, q)} の頂点は (${nstr(p)}, ${nstr(q)})`, `移動後の頂点は (${nstr(p + m)}, ${nstr(q + n)})`, right.html] });
  },
  () => {   // 対称移動
    const a = nz(-2, 2), b = ri(-5, 5), c = nz(-6, 6), f = px(a, b, c), k = ri(0, 2);
    const name = ['<i>x</i> 軸', '<i>y</i> 軸', '原点'][k];
    const tr = [t => -pfx(f, t), t => pfx(f, -t), t => -pfx(f, -t)];
    const polys = [f.scale(-1), px(a, -b, c), px(-a, b, -c)];
    const opts = polys.map(p => ({ html: '<i>y</i> = ' + p.html(), key: 'P' + p.html(), f: t => pfx(p, t) }));
    const extra = { html: '<i>y</i> = ' + px(-a, -b, c).html(), key: 'P' + px(-a, -b, c).html(), f: t => pfx(px(-a, -b, c), t) };
    return chooseFn(`放物線 <i>y</i> = ${f.html()} を ${name} に関して対称移動した放物線の式はどれですか。`, opts[k], [...opts.filter((_, i) => i !== k), extra], tr[k], SAMP_T,
      { idea: 'x 軸に関して対称：y を −y に。y 軸に関して対称：x を −x に。原点に関して対称：x を −x，y を −y に。', hint: ['y を −y に置き換えよう。', 'x を −x に置き換えよう。', 'x を −x、y を −y に置き換えよう。'][k],
        steps: [['−<i>y</i> = ' + f.html(), '<i>y</i> = ' + f.html().replace(/<i>x<\/i>/g, '(−<i>x</i>)'), '−<i>y</i> = ' + f.html().replace(/<i>x<\/i>/g, '(−<i>x</i>)')][k], opts[k].html] });
  });

gen('T3F-3-3',
  () => {   // 範囲のある最大・最小
    const a = nz(-2, 2), p = ri(-3, 3), q = ri(-5, 5), f = vfP(a, p, q);
    const s = ri(-4, 3), t = ri(s + 1, s + 5);
    const vals = []; for (let x = s; x <= t; x++) vals.push(evX(f, x));
    let mx = vals[0], mn = vals[0]; for (const v of vals) { if (v.cmp(mx) > 0) mx = v; if (v.cmp(mn) < 0) mn = v; }
    const inside = p >= s && p <= t;
    return qMulti(`関数 <i>y</i> = ${f.html()}（${nstr(s)} ≦ ${X} ≦ ${nstr(t)}）の最大値と最小値を求めなさい。`, [{ label: '最大値', answer: mx }, { label: '最小値', answer: mn }],
      { idea: 'グラフをかいて、範囲の両端と頂点の y 座標を比べる。頂点が範囲に入るかどうかが大事。', hint: `平方完成すると <i>y</i> = ${vfH(a, p, q)}。頂点の ${X} = ${nstr(p)} は範囲に入っている？`,
        steps: [`<i>y</i> = ${vfH(a, p, q)}，頂点 (${nstr(p)}, ${nstr(q)})${inside ? '（範囲に入る）' : '（範囲の外）'}`, `${X} = ${nstr(s)} のとき <i>y</i> = ${nstr(evX(f, s).n)}，${X} = ${nstr(t)} のとき <i>y</i> = ${nstr(evX(f, t).n)}`, `最大値 ${nstr(mx.n)}，最小値 ${nstr(mn.n)}`],
        verify: ([M, m]) => { let hi = -Infinity, lo = Infinity; for (let x = s; x <= t + 1e-9; x += 0.125) { const y = a * (x - p) ** 2 + q; hi = Math.max(hi, y); lo = Math.min(lo, y); } return near(M.toNumber(), hi) && near(m.toNumber(), lo); } });
  },
  () => {   // 上に凸の最大値とそのときの x
    const a = -ri(1, 3), p = ri(-4, 4), q = ri(-6, 8), f = vfP(a, p, q);
    return qMulti(`関数 <i>y</i> = ${f.html()} の最大値と、そのときの ${X} の値を求めなさい。`, [{ label: '最大値', answer: F_(q) }, { label: X, answer: F_(p) }],
      { idea: 'x² の係数が負なので上に凸。頂点で最大になる。', hint: '平方完成して頂点を求めよう。',
        steps: [`<i>y</i> = ${vfH(a, p, q)}`, `${X} = ${nstr(p)} のとき最大値 ${nstr(q)}`],
        verify: ([M, x0]) => evX(f, x0).eq(M) && [0.5, 1, 3].every(h => a * (x0.toNumber() + h - p) ** 2 + q < M.toNumber() && a * (x0.toNumber() - h - p) ** 2 + q < M.toNumber()) });
  },
  () => {   // 周の長さが決まった長方形の面積の最大
    const L = 4 * ri(3, 12), w = L / 4;
    const thing = pick(['畑', '花だん', 'ポスター', '秘密基地の床']);
    return qNum(`周の長さが ${L} m の長方形の${thing}を作ります。面積が最大になるときの面積を求めなさい。`, F_(w * w),
      { post: ' m²', idea: '縦を x m とすると横は (周 ÷ 2 − x) m。面積は x の2次関数になるので、平方完成して最大値を求める。', hint: `縦を x m とすると、横は (${L / 2} − x) m。面積 y = x(${L / 2} − x)。`,
        steps: [`<i>y</i> = ${X}(${L / 2} ${MINUS} ${X}) = ${px(-1, L / 2, 0).html()}`, `= ${vfH(-1, w, w * w)}`, `${X} = ${w} のとき最大値 ${w * w}（正方形）`],
        verify: v => { let best = 0; for (let x = 0; x <= L / 2; x += 0.01) best = Math.max(best, x * (L / 2 - x)); return v.toNumber() >= best - 1e-9 && v.toNumber() - best < 0.01 && near(v.toNumber(), (L / 4) * (L / 4)); } });
  });

gen('T3F-3-4',
  () => {   // 頂点と1点
    const a = nz(-3, 3), p = ri(-3, 3), q = ri(-5, 5), d = nz(-3, 3), x1 = p + d, y1 = a * d * d + q, f = vfP(a, p, q);
    return qMulti(`頂点が点 (${nstr(p)}, ${nstr(q)}) で、点 (${nstr(x1)}, ${nstr(y1)}) を通る放物線を <i>y</i> = <i>a</i>${X}<sup>2</sup> + <i>b</i>${X} + <i>c</i> と表すとき、<i>a</i>，<i>b</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: f.coef('x', 2) }, { label: '<i>b</i>', answer: f.coef('x', 1) }, { label: '<i>c</i>', answer: f.coef('x', 0) }],
      { idea: '頂点が分かっているときは y = a(x − p)² + q とおき、通る点を代入して a を求める。', hint: `<i>y</i> = ${lcH([[1, `<i>a</i>${p === 0 ? sup(X, 2) : sup(`(${px(1, -p).html()})`, 2)}`], [q, '']])} とおいて、(${nstr(x1)}, ${nstr(y1)}) を代入しよう。`,
        steps: [`<i>y</i> = ${lcH([[1, `<i>a</i>${p === 0 ? sup(X, 2) : sup(`(${px(1, -p).html()})`, 2)}`], [q, '']])} に代入：${nstr(y1)} = ${lcH([[d * d, '<i>a</i>'], [q, '']])}`, `<i>a</i> = ${nstr(a)}`, `<i>y</i> = ${vfH(a, p, q)} = ${f.html()}`],
        verify: ([A, B, C]) => { const g = px(A, B, C); return evX(g, x1).eq(F_(y1)) && evX(g, p).eq(F_(q)) && evX(g, p + 1).eq(evX(g, p - 1)); } });
  },
  () => {   // 3点
    const a = nz(-3, 3), b = ri(-5, 5), c = ri(-6, 6), f = px(a, b, c), xs = pick([[-1, 1, 2], [0, 1, -2], [-1, 0, 2], [1, 2, 3], [-2, -1, 1]]);
    const pts = xs.map(x => [x, evX(f, x).n]);
    return qMulti(`3点 ${pts.map(([x, y]) => `(${nstr(x)}, ${nstr(y)})`).join('，')} を通る放物線を <i>y</i> = <i>a</i>${X}<sup>2</sup> + <i>b</i>${X} + <i>c</i> と表すとき、<i>a</i>，<i>b</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: F_(a) }, { label: '<i>b</i>', answer: F_(b) }, { label: '<i>c</i>', answer: F_(c) }],
      { idea: '3点の座標を代入して、a，b，c の連立3元1次方程式を解く。', hint: '3つの点をそれぞれ代入して、式を3つ作ろう。引き算で c を消すと楽。',
        steps: pts.map(([x, y]) => `${nstr(y)} = ${lcH([[x * x, '<i>a</i>'], [x, '<i>b</i>'], [1, '<i>c</i>']])}`).concat([`<i>a</i> = ${nstr(a)}，<i>b</i> = ${nstr(b)}，<i>c</i> = ${nstr(c)}`]),
        verify: ([A, B, C]) => pts.every(([x, y]) => A.mul(F_(x * x)).add(B.mul(F_(x))).add(C).eq(F_(y))) });
  });

const CNT = ['0個', '1個', '2個', '3個'].map(h => ({ html: h, key: 'N' + h }));
gen('T3F-3-5',
  () => {   // x 軸との共有点の個数
    const a = nz(-3, 3), t = ri(0, 2); let b, c;
    if (t === 0) { const r = nz(-4, 4); b = -2 * a * r; c = a * r * r; } else { b = ri(-7, 7); c = nz(-6, 6); }
    const f = px(a, b, c), D = b * b - 4 * a * c, k = D > 0 ? 2 : D === 0 ? 1 : 0;
    return qChoice(`放物線 <i>y</i> = ${f.html()} と ${X} 軸の共有点の個数はどれですか。`, CNT[k], CNT.filter((_, i) => i !== k),
      { idea: '共有点の x 座標は、2次方程式 ax² + bx + c = 0 の実数解。判別式 D の符号で個数が分かる。', hint: `D = b² − 4ac を計算しよう。`,
        steps: [`D = ${sup(par(b), 2)} − 4·${par(a)}·${par(c)} = ${nstr(D)}`, `D ${D > 0 ? '> 0' : D === 0 ? '= 0' : '< 0'} より ${CNT[k].html}`],
        verifyOpt: o => { const r = quadRoots(a, b, c); const real = Math.abs(r[0][1]) < 1e-9; const cnt = !real ? 0 : near(r[0][0], r[1][0]) ? 1 : 2; return o.key === CNT[cnt].key; } });
  },
  () => {   // x 軸から切り取る線分の長さ
    const a = nz(-2, 2), r1 = ri(-5, 4), r2 = ri(r1 + 1, 6), f = px(1, -r1).mul(px(1, -r2)).scale(a);
    return qNum(`放物線 <i>y</i> = ${f.html()} が ${X} 軸から切り取る線分の長さを求めなさい。`, F_(r2 - r1),
      { idea: 'y = 0 とおいた2次方程式の2つの解の差が、線分の長さ。', hint: `${f.html()} = 0 を解こう。`,
        steps: [`${f.html()} = 0`, `${a === 1 ? '' : a === -1 ? MINUS : nstr(a)}${xr(r1)}${xr(r2)} = 0 より ${X} = ${nstr(r1)}，${nstr(r2)}`, `長さ ${nstr(r2)} ${MINUS} ${par(r1)} = ${r2 - r1}`],
        verify: v => { const r = quadRoots(a, f.coef('x', 1).toNumber(), f.coef('x', 0).toNumber()); return near(Math.abs(r[0][0] - r[1][0]), v.toNumber()); } });
  },
  () => {   // 2点で交わる k の範囲
    const m = nz(-4, 4), c0 = m * m, kind = ri(0, 2);
    const ask = ['異なる2点で交わる', '接する', '共有点をもたない'][kind];
    const truth = [k => k - c0 < 0, k => k === c0, k => k - c0 > 0][kind];
    const all = [ivOpt(`<i>k</i> &lt; ${c0}`, k => k < c0), ivOpt(`<i>k</i> = ${c0}`, k => k === c0), ivOpt(`<i>k</i> &gt; ${c0}`, k => k > c0), ivOpt(`<i>k</i> ≦ ${c0}`, k => k <= c0), ivOpt(`<i>k</i> ≧ ${c0}`, k => k >= c0)];
    const right = all[kind];
    return chooseIv(`放物線 <i>y</i> = ${X}<sup>2</sup> ${m < 0 ? MINUS : '+'} ${Math.abs(2 * m)}${X} + <i>k</i> が ${X} 軸と${ask}ような、定数 <i>k</i> の値の範囲（または値）はどれですか。`, right, all.filter(o => o !== right),
      k => { const vy = k - m * m; return kind === 0 ? vy < 0 : kind === 1 ? vy === 0 : vy > 0; }, GRID(c0 - 8, c0 + 8, 0.5),
      { idea: '判別式 D で考える。2点で交わる ⇔ D > 0，接する ⇔ D = 0，共有点なし ⇔ D < 0。', hint: `D/4 = ${sup(par(m), 2)} − <i>k</i> の符号を考えよう。`,
        steps: [`D/4 = ${sup(par(m), 2)} − <i>k</i> = ${c0} − <i>k</i>`, `${c0} − <i>k</i> ${['&gt; 0', '= 0', '&lt; 0'][kind]} より ${right.html}`] });
  });

/** 不等式の解を区間で表す HTML（r1 < r2） */
function ivH(r1, r2, kind, v = X) {   // kind: 'in' (r1 < x < r2), 'inE', 'out', 'outE'
  const a = nstr(r1), b = nstr(r2);
  return { in: `${a} &lt; ${v} &lt; ${b}`, inE: `${a} ≦ ${v} ≦ ${b}`, out: `${v} &lt; ${a}，${b} &lt; ${v}`, outE: `${v} ≦ ${a}，${b} ≦ ${v}` }[kind];
}
const ivP = (r1, r2, kind) => ({ in: x => x > r1 && x < r2, inE: x => x >= r1 && x <= r2, out: x => x < r1 || x > r2, outE: x => x <= r1 || x >= r2 }[kind]);
gen('T3F-3-6',
  () => {   // (x−r1)(x−r2) の不等式
    const r1 = ri(-6, 4), r2 = ri(r1 + 1, 7), a = pick([1, 1, -1, 2]), f = px(1, -r1).mul(px(1, -r2)).scale(a);
    const rel = pick(['&gt;', '&lt;', '≧', '≦']), test = { '&gt;': y => y > 0, '&lt;': y => y < 0, '≧': y => y >= 0, '≦': y => y <= 0 }[rel];
    const pos = a > 0; const wantIn = (rel === '&lt;' || rel === '≦') === pos; const eqq = rel === '≧' || rel === '≦';
    const kind = (wantIn ? 'in' : 'out') + (eqq ? 'E' : '');
    const right = ivOpt(ivH(r1, r2, kind), ivP(r1, r2, kind));
    const wr = ['in', 'inE', 'out', 'outE'].filter(k => k !== kind).map(k => ivOpt(ivH(r1, r2, k), ivP(r1, r2, k))).concat([ivOpt(ivH(-r2, -r1, kind), ivP(-r2, -r1, kind))]);
    return chooseIv(`2次不等式 ${f.html()} ${rel} 0 を解きなさい。`, right, wr, x => test(pfx(f, x)), GRID(-9, 9, 0.5),
      { idea: '左辺を因数分解して、グラフ（放物線）が x 軸より上か下かで考える。' + (a < 0 ? 'x² の係数が負なら、両辺に −1 を掛けて不等号の向きを変えると考えやすい。' : ''), hint: `${f.html()} = 0 の解は ${X} = ${nstr(r1)}，${nstr(r2)}。グラフをかいて、${rel === '&gt;' || rel === '≧' ? '上' : '下'}にある部分の ${X} の範囲を見よう。`,
        steps: [`${f.html()} = ${a === 1 ? '' : a === -1 ? MINUS : nstr(a)}${xr(r1)}${xr(r2)}`, `グラフは ${X} = ${nstr(r1)}，${nstr(r2)} で ${X} 軸と交わる（${a > 0 ? '下に凸' : '上に凸'}）`, right.html] });
  },
  () => {   // 実数解のない2次不等式
    const p = ri(-3, 3), q = ri(1, 5), f = px(1, -2 * p, p * p + q);
    const rel = pick(['&gt;', '&lt;', '≧', '≦']), test = { '&gt;': y => y > 0, '&lt;': y => y < 0, '≧': y => y >= 0, '≦': y => y <= 0 }[rel];
    const ALL = ivOpt('すべての実数', () => true), NONE = ivOpt('解はない', () => false);
    const right = test(1) && test(pfx(f, p)) ? ALL : NONE;
    const wr = [right === ALL ? NONE : ALL, ivOpt(`${X} = ${nstr(p)}`, x => x === p), ivOpt(`${X} ≠ ${nstr(p)}`, x => x !== p), ivOpt(`${X} &gt; ${nstr(p)}`, x => x > p)];
    return chooseIv(`2次不等式 ${f.html()} ${rel} 0 を解きなさい。`, right, wr, x => test(pfx(f, x)), GRID(-9, 9, 0.5),
      { idea: '平方完成して、グラフが x 軸とどう交わるかを見る。x 軸と共有点がなければ、グラフ全体が x 軸の上（または下）にある。', hint: `平方完成すると ${vfH(1, p, q)}。いつも正？`,
        steps: [`${f.html()} = ${vfH(1, p, q)} &gt; 0（いつも正）`, right.html] });
  },
  () => {   // 重解型
    const p = nz(-5, 5), f = px(1, -2 * p, p * p), rel = pick(['&gt;', '&lt;', '≧', '≦']), test = { '&gt;': y => y > 0, '&lt;': y => y < 0, '≧': y => y >= 0, '≦': y => y <= 0 }[rel];
    const opts = [ivOpt('すべての実数', () => true), ivOpt('解はない', () => false), ivOpt(`${X} = ${nstr(p)}`, x => x === p), ivOpt(`${nstr(p)} 以外のすべての実数`, x => x !== p), ivOpt(`${X} &gt; ${nstr(p)}`, x => x > p)];
    const truth = x => test(pfx(f, x)), pts = GRID(-9, 9, 0.5);
    const right = opts.find(o => pts.every(t => !!o.pred(t) === !!truth(t)));
    return chooseIv(`2次不等式 ${f.html()} ${rel} 0 を解きなさい。`, right, opts.filter(o => o !== right), truth, pts,
      { idea: '(x − p)² は、x = p のとき 0、それ以外では正。', hint: `左辺は ${sup(`(${px(1, -p).html()})`, 2)} と表せる。`,
        steps: [`${f.html()} = ${sup(`(${px(1, -p).html()})`, 2)}`, right.html] });
  });

gen('T3F-3-7',
  () => {   // つねに成り立つ条件
    const c = pick([1, 4, 9, 16]), r = 2 * Math.sqrt(c), kind = Math.random() < 0.7 ? 0 : 1;
    const truth = kind === 0 ? k => c - k * k / 4 > 0 : k => c - k * k / 4 >= 0;
    const rel = kind === 0 ? '&gt;' : '≧';
    const right = kind === 0 ? ivOpt(`${nstr(-r)} &lt; <i>k</i> &lt; ${r}`, k => k > -r && k < r) : ivOpt(`${nstr(-r)} ≦ <i>k</i> ≦ ${r}`, k => k >= -r && k <= r);
    const wr = [ivOpt(`${nstr(-r)} &lt; <i>k</i> &lt; ${r}`, k => k > -r && k < r), ivOpt(`${nstr(-r)} ≦ <i>k</i> ≦ ${r}`, k => k >= -r && k <= r), ivOpt(`<i>k</i> &lt; ${nstr(-r)}，${r} &lt; <i>k</i>`, k => k < -r || k > r), ivOpt(`${nstr(-c)} &lt; <i>k</i> &lt; ${c}`, k => k > -c && k < c), ivOpt(`0 &lt; <i>k</i> &lt; ${r}`, k => k > 0 && k < r)];
    return chooseIv(`すべての実数 ${X} について、${X}<sup>2</sup> + <i>k</i>${X} + ${c} ${rel} 0 が成り立つような、定数 <i>k</i> の値の範囲はどれですか。`, right, wr, truth, GRID(-12, 12, 0.5),
      { idea: `x² の係数が正の2次式が、いつも ${kind === 0 ? '正' : '0 以上'} ⇔ 判別式 D ${kind === 0 ? '&lt;' : '≦'} 0。`, hint: `グラフが ${X} 軸より${kind === 0 ? '上にある（共有点がない）' : '下に出ない'}条件を、判別式で表そう。`,
        steps: [`D = <i>k</i><sup>2</sup> − ${4 * c} ${kind === 0 ? '&lt;' : '≦'} 0`, `(<i>k</i> + ${r})(<i>k</i> − ${r}) ${kind === 0 ? '&lt;' : '≦'} 0`, right.html] });
  },
  () => {   // 連立不等式
    const r1 = ri(-5, 2), r2 = ri(r1 + 2, 6), b = ri(r1 + 1, r2 - 1), up = Math.random() < 0.5;
    const f = px(1, -r1).mul(px(1, -r2));
    const lin = up ? `${X} &gt; ${nstr(b)}` : `${X} &lt; ${nstr(b)}`;
    const lo = up ? b : r1, hi = up ? r2 : b;
    const right = ivOpt(`${nstr(lo)} &lt; ${X} &lt; ${nstr(hi)}`, x => x > lo && x < hi);
    const wr = [ivOpt(ivH(r1, r2, 'in'), ivP(r1, r2, 'in')), ivOpt(`${nstr(up ? r1 : b)} &lt; ${X} &lt; ${nstr(up ? b : r2)}`, x => x > (up ? r1 : b) && x < (up ? b : r2)), ivOpt(`${nstr(lo)} ≦ ${X} ≦ ${nstr(hi)}`, x => x >= lo && x <= hi), ivOpt(up ? `${X} &gt; ${nstr(r2)}` : `${X} &lt; ${nstr(r1)}`, x => up ? x > r2 : x < r1)];
    return chooseIv(`連立不等式 { ${f.html()} &lt; 0，${lin} } を解きなさい。`, right, wr, x => pfx(f, x) < 0 && (up ? x > b : x < b), GRID(-9, 9, 0.5),
      { idea: 'それぞれの不等式を解いて、数直線で共通部分をとる。', hint: `${f.html()} &lt; 0 の解は ${ivH(r1, r2, 'in')}。数直線にかいて、${lin} と重なる部分を探そう。`,
        steps: [`${f.html()} &lt; 0 より ${ivH(r1, r2, 'in')}`, `${lin} との共通部分`, right.html] });
  });

// ======== 体系数学3 数式・関数編 第4章 図形と式 ========
/** y − y₁ = m(x − x₁) の HTML */
const pointSlope = (y1, m, x1) => `${y1 === 0 ? Yi : `${Yi} ${y1 < 0 ? '+' : MINUS} ${Math.abs(y1)}`} = ${m.eq(F_(1)) ? '' : m.eq(F_(-1)) ? MINUS : fh(m)}${x1 === 0 ? X : `(${px(1, -x1).html()})`}`;
const ptH = (x, y) => `(${fh(x instanceof Fr ? x : F_(x))}, ${fh(y instanceof Fr ? y : F_(y))})`;
const Yi = '<i>y</i>';
/** 直線 a x + b y = c の HTML と、その上の点（検算用） */
function lineO(a, b, c) { const g = gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(c)) || 1; let s = (a < 0 || (a === 0 && b < 0)) ? -1 : 1; a = a * s / g; b = b * s / g; c = c * s / g; const html = `${lcH([[a, X], [b, Yi]])} = ${nstr(c)}`; return { html, key: 'L' + html, a, b, c, on: (x, y) => near(a * x + b * y, c) }; }
/** 直線 y = m x + k（m, k は Fr）の HTML */
const slopeO = (m, k) => { const html = `${Yi} = ${lcH([[m, X], [k, '']])}`; return { html, key: 'Y' + html, m: m.toNumber(), k: k.toNumber() }; };
const sqH = (v, p) => p === 0 ? sup(v, 2) : sup(`(${v} ${p < 0 ? '+' : MINUS} ${Math.abs(p)})`, 2);
const circO = (p, q, R2) => { const html = `${sqH(X, p)} + ${sqH(Yi, q)} = ${R2}`; return { html, key: 'C' + html, p, q, R2 }; };
gen('T3F-4-1',
  () => {   // 数直線上の内分点
    const a = ri(-8, 4), b = ri(a + 2, 10), m = ri(1, 4), n = ri(1, 4); if ((m === n && Math.random() < 0.7) || gcd(m, n) !== 1) return null;
    const v = F_(n * a + m * b, m + n); if (v.d > 4) return null;
    return qNum(`数直線上の2点 A(${nstr(a)})，B(${nstr(b)}) を結ぶ線分 AB を ${m} : ${n} に内分する点 P の座標を求めなさい。`, v,
      { idea: 'm : n に内分する点は (n a + m b)/(m + n)。', hint: `AB の長さは ${b - a}。A から ${m}/${m + n} だけ進んだ点。`,
        steps: [`${fracHTML(`${n}·${par(a)} + ${m}·${par(b)}`, `${m} + ${n}`)}`, `= ${fh(v)}`],
        verify: x => x.cmp(F_(a)) > 0 && x.cmp(F_(b)) < 0 && x.sub(F_(a)).mul(F_(n)).eq(F_(b).sub(x).mul(F_(m))) });
  },
  () => {   // 外分点
    const a = ri(-6, 4), b = ri(a + 1, 8); let m = ri(1, 4), n = ri(1, 4); if (m === n || gcd(m, n) !== 1) return null;
    const v = F_(-n * a + m * b, m - n); if (v.d > 3 || Math.abs(v.toNumber()) > 40) return null;
    return qNum(`数直線上の2点 A(${nstr(a)})，B(${nstr(b)}) を結ぶ線分 AB を ${m} : ${n} に外分する点 Q の座標を求めなさい。`, v,
      { idea: 'm : n に外分する点は (−n a + m b)/(m − n)。（内分の式の n を −n にしたもの）', hint: m > n ? 'm > n なので、Q は B の外側（B より右）にある。' : 'm < n なので、Q は A の外側（A より左）にある。',
        steps: [`${fracHTML(`${MINUS}${n}·${par(a)} + ${m}·${par(b)}`, `${m} ${MINUS} ${n}`)}`, `= ${fh(v)}`],
        verify: x => (x.cmp(F_(b)) > 0 || x.cmp(F_(a)) < 0) && x.sub(F_(a)).abs().mul(F_(n)).eq(x.sub(F_(b)).abs().mul(F_(m))) });
  });

gen('T3F-4-2',
  () => {   // 2点間の距離
    const [p, q, r] = pick(TRIPLES.filter(t => t[2] <= 15)), x1 = ri(-5, 5), y1 = ri(-5, 5), sw = Math.random() < 0.5;
    const dx = (sw ? q : p) * sgn(), dy = (sw ? p : q) * sgn();
    return qNum(`2点 A${ptH(x1, y1)}，B${ptH(x1 + dx, y1 + dy)} の間の距離を求めなさい。`, F_(r),
      { idea: '2点間の距離 = √((x₂ − x₁)² + (y₂ − y₁)²)（三平方の定理）。', hint: `${X} 座標の差と ${Yi} 座標の差を求めて、三平方の定理を使おう。`,
        steps: [`AB = √(${sup(par(dx), 2)} + ${sup(par(dy), 2)})`, `= √${r * r} = ${r}`],
        verify: v => near(v.toNumber(), Math.hypot(dx, dy)) });
  },
  () => {   // 内分点の座標
    const m = ri(1, 3), n = ri(1, 3); if (gcd(m, n) !== 1) return null; const k = m + n, x1 = ri(-6, 6), y1 = ri(-6, 6), x2 = x1 + k * ri(-3, 3), y2 = y1 + k * nz(-3, 3);
    const px0 = (n * x1 + m * x2) / k, py0 = (n * y1 + m * y2) / k;
    return qMulti(`2点 A${ptH(x1, y1)}，B${ptH(x2, y2)} を結ぶ線分 AB を ${m} : ${n} に内分する点 P の座標を求めなさい。`, [{ label: 'P の ' + X + ' 座標', answer: F_(px0) }, { label: 'P の ' + Yi + ' 座標', answer: F_(py0) }],
      { idea: '内分点の公式を x 座標、y 座標それぞれに使う。((n x₁ + m x₂)/(m + n), (n y₁ + m y₂)/(m + n))', hint: `${X} 座標だけ、${Yi} 座標だけで、数直線の内分点と同じように計算しよう。`,
        steps: [`${X} = ${fracHTML(`${n}·${par(x1)} + ${m}·${par(x2)}`, k)} = ${nstr(px0)}`, `${Yi} = ${fracHTML(`${n}·${par(y1)} + ${m}·${par(y2)}`, k)} = ${nstr(py0)}`],
        verify: ([u, w]) => { const a = Math.hypot(u.toNumber() - x1, w.toNumber() - y1), b = Math.hypot(x2 - u.toNumber(), y2 - w.toNumber()); return near(a * n, b * m) && near(a + b, Math.hypot(x2 - x1, y2 - y1)); } });
  },
  () => {   // 重心
    const pts = [0, 1, 2].map(() => [ri(-6, 6), ri(-6, 6)]); const sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0);
    const area = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1]); if (area === 0) return null;
    const gx = F_(sx, 3), gy = F_(sy, 3); if (gx.d > 1 && gy.d > 1 && Math.random() < 0.5) return null;
    return qMulti(`3点 A${ptH(...pts[0])}，B${ptH(...pts[1])}，C${ptH(...pts[2])} を頂点とする △ABC の重心 G の座標を求めなさい。`, [{ label: 'G の ' + X + ' 座標', answer: gx }, { label: 'G の ' + Yi + ' 座標', answer: gy }],
      { idea: '重心の座標は、3つの頂点の座標の平均。((x₁ + x₂ + x₃)/3, (y₁ + y₂ + y₃)/3)', hint: '3つの x 座標を足して 3 で割ろう。y 座標も同じ。',
        steps: [`${X} = ${fracHTML(pts.map(p => par(p[0])).join(' + '), 3)} = ${fh(gx)}`, `${Yi} = ${fracHTML(pts.map(p => par(p[1])).join(' + '), 3)} = ${fh(gy)}`],
        verify: ([u, w]) => { const M = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2]; return near(u.toNumber(), pts[0][0] + (M[0] - pts[0][0]) * 2 / 3) && near(w.toNumber(), pts[0][1] + (M[1] - pts[0][1]) * 2 / 3); } });
  });

gen('T3F-4-3',
  () => {   // 2点を通る直線
    const x1 = ri(-5, 5), y1 = ri(-6, 6), dx = pick([1, 1, 2, -1, 3]), dy = nz(-6, 6), x2 = x1 + dx, y2 = y1 + dy;
    const m = F_(dy, dx), k = F_(y1).sub(m.mul(F_(x1)));
    const right = slopeO(m, k);
    const wr = [slopeO(m.neg(), k), slopeO(m, k.neg()), slopeO(F_(dx, dy), F_(y1).sub(F_(dx, dy).mul(F_(x1)))), slopeO(m, F_(y2).add(m.mul(F_(x1))))];
    return qChoice(`2点 ${ptH(x1, y1)}，${ptH(x2, y2)} を通る直線の方程式はどれですか。`, right, wr,
      { idea: '傾き m = (y₂ − y₁)/(x₂ − x₁) を求め、y − y₁ = m(x − x₁) に入れる。', hint: `まず傾き ${fracHTML(`${nstr(y2)} ${MINUS} ${par(y1)}`, `${nstr(x2)} ${MINUS} ${par(x1)}`)} を計算しよう。`,
        steps: [`傾き ${fh(m)}`, `${pointSlope(y1, m, x1)}`, right.html],
        verifyOpt: o => near(o.m * x1 + o.k, y1) && near(o.m * x2 + o.k, y2) });
  },
  () => {   // 垂直な直線
    const m = pick([F_(2), F_(-2), F_(3), F_(-3), F_(1, 2), F_(-1, 2), F_(1), F_(-1), F_(2, 3), F_(-3, 2)]), k0 = ri(-5, 5), x0 = ri(-4, 4), y0 = ri(-5, 5);
    const mm = F_(-1).div(m), kk = F_(y0).sub(mm.mul(F_(x0)));
    const right = slopeO(mm, kk);
    const wr = [slopeO(m, F_(y0).sub(m.mul(F_(x0)))), slopeO(mm.neg(), F_(y0).add(mm.mul(F_(x0)))), slopeO(mm, kk.add(F_(2))), slopeO(F_(1).div(m), F_(y0).sub(F_(1).div(m).mul(F_(x0))))];
    return qChoice(`点 ${ptH(x0, y0)} を通り、直線 ${Yi} = ${lcH([[m, X], [k0, '']])} に垂直な直線の方程式はどれですか。`, right, wr,
      { idea: '垂直な2直線の傾きの積は −1。', hint: `求める直線の傾きを <i>m</i> とすると、${fh(m)} × <i>m</i> = −1。`,
        steps: [`傾き ${fh(mm)}（${fh(m)} × ${par(mm)} = −1）`, `${pointSlope(y0, mm, x0)}`, right.html],
        verifyOpt: o => near(o.m * m.toNumber(), -1) && near(o.m * x0 + o.k, y0) });
  },
  () => {   // 点と直線の距離
    const [a, b] = pick([[3, 4], [4, 3], [5, 12], [12, 5], [6, 8]]).map(v => v * sgn()), c = ri(-12, 12), x0 = ri(-5, 5), y0 = ri(-5, 5), r = Math.hypot(a, b);
    const v = F_(Math.abs(a * x0 + b * y0 + c), r); if (v.n === 0) return null;
    return qNum(`点 ${ptH(x0, y0)} と直線 ${lcH([[a, X], [b, Yi], [c, '']])} = 0 の距離を求めなさい。`, v,
      { idea: '点 (x₁, y₁) と直線 ax + by + c = 0 の距離は |a x₁ + b y₁ + c| / √(a² + b²)。', hint: `分母は √(${sup(par(a), 2)} + ${sup(par(b), 2)}) = ${r}。`,
        steps: [`${fracHTML(`|${par(a)}·${par(x0)} + ${par(b)}·${par(y0)} + ${par(c)}|`, `√(${a * a} + ${b * b})`)}`, v.d === r ? `= ${fh(v)}` : `= ${fracHTML(Math.abs(a * x0 + b * y0 + c), r)} = ${fh(v)}`],
        verify: w => { const t = -(a * x0 + b * y0 + c) / (a * a + b * b); return near(w.toNumber(), Math.hypot(a * t, b * t)); } });
  });

gen('T3F-4-4',
  () => {   // 中心と半径
    const p = ri(-5, 5), q = ri(-5, 5), r = ri(1, 6), D = -2 * p, E = -2 * q, Fc = p * p + q * q - r * r;
    return qMulti(`円 ${lcH([[1, sup(X, 2)], [1, sup(Yi, 2)], [D, X], [E, Yi], [Fc, '']])} = 0 の中心の座標と半径を求めなさい。`, [{ label: '中心の ' + X + ' 座標', answer: F_(p) }, { label: '中心の ' + Yi + ' 座標', answer: F_(q) }, { label: '半径', answer: F_(r) }],
      { idea: 'x，y それぞれで平方完成して (x − a)² + (y − b)² = r² の形にする。', hint: `${X} の項、${Yi} の項をそれぞれ ( )² の形にまとめよう。`,
        steps: [`${sqH(X, p)} + ${sqH(Yi, q)} = ${r * r}`, `中心 ${ptH(p, q)}，半径 ${r}`],
        verify: ([u, w, rr]) => rr.toNumber() > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([s, t]) => { const x = u.toNumber() + s * rr.toNumber(), y = w.toNumber() + t * rr.toNumber(); return near(x * x + y * y + D * x + E * y + Fc, 0); }) });
  },
  () => {   // 中心と通る点
    const p = ri(-4, 4), q = ri(-4, 4), [s, t] = pick([[3, 4], [4, 3], [0, 5], [5, 12], [1, 2], [2, 1], [1, 1], [0, 3], [2, 2]]), x1 = p + s * sgn(), y1 = q + t * sgn(), R2 = s * s + t * t;
    const right = circO(p, q, R2);
    const wr = [circO(-p, -q, R2), circO(p, q, Math.round(Math.sqrt(R2)) === Math.sqrt(R2) ? Math.sqrt(R2) : R2 + 1), circO(x1, y1, R2), circO(p, q, R2 * 2), circO(-p, q, R2)];
    return qChoice(`中心が点 ${ptH(p, q)} で、点 ${ptH(x1, y1)} を通る円の方程式はどれですか。`, right, wr,
      { idea: '半径は、中心と通る点の距離。円の方程式は (x − a)² + (y − b)² = r²。', hint: '中心と通る点の距離の2乗が r² になるよ。',
        steps: [`r² = ${sup(par(x1 - p), 2)} + ${sup(par(y1 - q), 2)} = ${R2}`, right.html],
        verifyOpt: o => o.p === p && o.q === q && (x1 - o.p) ** 2 + (y1 - o.q) ** 2 === o.R2 });
  },
  () => {   // 直径の両端
    const cx = ri(-4, 4), cy = ri(-4, 4), [s, t] = pick([[3, 4], [4, 3], [0, 5], [1, 2], [2, 1], [1, 3], [2, 3]]), A = [cx - s, cy - t], B = [cx + s, cy + t], R2 = s * s + t * t;
    const right = circO(cx, cy, R2);
    const wr = [circO(cx, cy, 4 * R2), circO(-cx, -cy, R2), circO(A[0], A[1], 4 * R2), circO(cx, cy, R2 + 1)];
    return qChoice(`2点 A${ptH(...A)}，B${ptH(...B)} を直径の両端とする円の方程式はどれですか。`, right, wr,
      { idea: '中心は AB の中点、半径は AB の半分。', hint: 'まず AB の中点を求めよう。',
        steps: [`中心（中点）${ptH(cx, cy)}`, `r² = ${sup(par(s), 2)} + ${sup(par(t), 2)} = ${R2}`, right.html],
        verifyOpt: o => [A, B].every(([x, y]) => (x - o.p) ** 2 + (y - o.q) ** 2 === o.R2) && o.p * 2 === A[0] + B[0] && o.q * 2 === A[1] + B[1] });
  });

gen('T3F-4-5',
  () => {   // 円と直線の共有点の個数
    const r = ri(1, 4), [a, b] = pick([[3, 4], [4, 3]]), t = ri(0, 2), c = sgn() * (t === 1 ? 5 * r : t === 0 ? ri(0, 5 * r - 1) : ri(5 * r + 1, 5 * r + 8));
    const d = Math.abs(c) / 5, k = d < r ? 2 : d === r ? 1 : 0;
    return qChoice(`円 ${X}<sup>2</sup> + ${Yi}<sup>2</sup> = ${r * r} と直線 ${lcH([[a, X], [b, Yi]])} = ${nstr(c)} の共有点の個数はどれですか。`, CNT[k], CNT.filter((_, i) => i !== k),
      { idea: '円の中心と直線の距離 d と半径 r を比べる。d < r なら2個、d = r なら1個（接する）、d > r なら0個。', hint: `原点と直線の距離 d = |${nstr(-c)}| / √(${a * a} + ${b * b}) を求めよう。`,
        steps: [`d = ${fracHTML(Math.abs(c), 5)}${Math.abs(c) % 5 === 0 ? ' = ' + Math.abs(c) / 5 : ''}，r = ${r}`, `d ${k === 2 ? '&lt;' : k === 1 ? '=' : '&gt;'} r より ${CNT[k].html}`],
        verifyOpt: o => { const A2 = a * a + b * b, B2 = -2 * a * c, C2 = c * c - b * b * r * r; const D = B2 * B2 - 4 * A2 * C2; const n = D > 1e-9 ? 2 : Math.abs(D) <= 1e-9 ? 1 : 0; return o.key === CNT[n].key; } });
  },
  () => {   // 円上の点における接線
    const [s, t, rr] = pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [1, 2, 0], [2, 1, 0], [1, 1, 0], [0, 3, 3]]), x0 = s * sgn(), y0 = t * sgn(), R2 = x0 * x0 + y0 * y0;
    const right = lineO(x0, y0, R2);
    const wr = [lineO(y0, x0, R2), lineO(x0, -y0, R2), lineO(x0, y0, Math.round(Math.sqrt(R2)) ** 2 === R2 ? Math.sqrt(R2) : 2 * R2), lineO(-y0 || 1, x0, 0), lineO(x0, y0, -R2)];
    return qChoice(`円 ${X}<sup>2</sup> + ${Yi}<sup>2</sup> = ${R2} 上の点 ${ptH(x0, y0)} における接線の方程式はどれですか。`, right, wr.filter(o => o.key !== right.key),
      { idea: '円 x² + y² = r² 上の点 (x₁, y₁) における接線は x₁x + y₁y = r²。', hint: `公式 x₁${X} + y₁${Yi} = r² に x₁ = ${nstr(x0)}，y₁ = ${nstr(y0)} を入れよう。`,
        steps: [`${lcH([[x0, X], [y0, Yi]])} = ${R2}`, right.html],
        verifyOpt: o => o.on(x0, y0) && near(Math.abs(o.c) / Math.hypot(o.a, o.b), Math.sqrt(R2)) });
  },
  () => {   // 弦の長さ
    const [r, d, h] = pick([[5, 3, 4], [5, 4, 3], [10, 6, 8], [13, 5, 12], [13, 12, 5], [10, 8, 6]]), [a, b] = pick([[3, 4], [4, 3]]).map(v => v * sgn()), c = 5 * d * sgn();
    return qNum(`円 ${X}<sup>2</sup> + ${Yi}<sup>2</sup> = ${r * r} が直線 ${lcH([[a, X], [b, Yi]])} = ${nstr(c)} から切り取る線分（弦）の長さを求めなさい。`, F_(2 * h),
      { idea: '中心から直線までの距離 d を求め、半径 r と三平方の定理で弦の半分の長さを出す。', hint: `原点と直線の距離 d = ${fracHTML(Math.abs(c), 5)} = ${d}。弦の半分を ℓ とすると ℓ² + d² = r²。`,
        steps: [`d = ${fracHTML(Math.abs(c), 5)} = ${d}`, `弦の半分 = √(${r * r} ${MINUS} ${d * d}) = ${h}`, `弦の長さ = ${2 * h}`],
        verify: v => { const A2 = a * a + b * b, B2 = -2 * a * c, C2 = c * c - b * b * r * r, D = Math.sqrt(B2 * B2 - 4 * A2 * C2); const xs = [(-B2 + D) / (2 * A2), (-B2 - D) / (2 * A2)], ys = xs.map(x => (c - a * x) / b); return near(v.toNumber(), Math.hypot(xs[0] - xs[1], ys[0] - ys[1])); } });
  });

gen('T3F-4-6',
  () => {   // 2点から等しい距離にある点の軌跡
    const A = [ri(-5, 5), ri(-5, 5)], B = [A[0] + 2 * nz(-3, 3), A[1] + 2 * ri(-3, 3)];
    const a = B[0] - A[0], b = B[1] - A[1], c = (B[0] ** 2 + B[1] ** 2 - A[0] ** 2 - A[1] ** 2) / 2;
    const right = lineO(a, b, c);
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const wr = [lineO(b || 1, -a, b * M[0] - a * M[1]), lineO(a, b, c + a * a + b * b), lineO(a, -b, a * M[0] - b * M[1]), lineO(a, b, -c)];
    const pts = o => o.b !== 0 ? [[0, o.c / o.b], [1, (o.c - o.a) / o.b]] : [[o.c / o.a, 0], [o.c / o.a, 1]];
    return qChoice(`2点 A${ptH(...A)}，B${ptH(...B)} から等しい距離にある点 P の軌跡はどれですか。`, right, wr.filter(o => o.key !== right.key),
      { idea: 'P(x, y) とおき、AP² = BP² を式にして整理する。答えは線分 AB の垂直二等分線。', hint: `P(${X}, ${Yi}) とおいて、AP<sup>2</sup> = BP<sup>2</sup> を展開しよう。${X}<sup>2</sup> と ${Yi}<sup>2</sup> は消える。`,
        steps: [`${sqH(X, A[0])} + ${sqH(Yi, A[1])} = ${sqH(X, B[0])} + ${sqH(Yi, B[1])}`, `整理すると ${right.html}`, '（線分 AB の垂直二等分線）'],
        verifyOpt: o => pts(o).every(([x, y]) => near(Math.hypot(x - A[0], y - A[1]), Math.hypot(x - B[0], y - B[1]))) });
  },
  () => {   // アポロニウスの円
    const [m, n, dd] = pick([[2, 1, 3], [3, 1, 8], [1, 2, 3], [1, 3, 8], [3, 2, 5], [2, 3, 5]]), t = ri(1, 2), d = dd * t, a0 = ri(-3, 3);
    const A = [a0, 0], B = [a0 + d, 0];
    const cx = a0 + m * m * d / (m * m - n * n), r = Math.abs(m * n * d / (m * m - n * n));
    if (!Number.isInteger(cx) || !Number.isInteger(r)) return null;
    const right = circO(cx, 0, r * r);
    const wr = [circO(cx, 0, r), circO(-cx, 0, r * r), circO(2 * a0 + d - cx, 0, r * r), circO(cx, 0, (r + 1) ** 2)];
    return qChoice(`2点 A${ptH(...A)}，B${ptH(...B)} からの距離の比が AP : BP = ${m} : ${n} である点 P の軌跡はどれですか。`, right, wr.filter(o => o.key !== right.key),
      { idea: `P(x, y) とおき、${n}AP = ${m}BP の両辺を2乗した式を整理する。（アポロニウスの円）`, hint: `${n * n}AP<sup>2</sup> = ${m * m}BP<sup>2</sup> を、${X}，${Yi} の式にしよう。`,
        steps: [`${n === 1 ? '' : n * n}{${sqH(X, A[0])} + ${Yi}<sup>2</sup>} = ${m * m}{${sqH(X, B[0])} + ${Yi}<sup>2</sup>}`, `整理すると ${right.html}`],
        verifyOpt: o => [0, 1.3, 2.6, 4].every(th => { const x = o.p + Math.sqrt(o.R2) * Math.cos(th), y = o.q + Math.sqrt(o.R2) * Math.sin(th); return near(n * Math.hypot(x - A[0], y - A[1]), m * Math.hypot(x - B[0], y - B[1])); }) });
  });

gen('T3F-4-7',
  () => {   // 領域に入る点
    const t = ri(0, 1); let desc, test;
    if (t === 0) { const b = ri(-3, 3), c = ri(-3, 3), rel = pick(['&gt;', '&lt;']); desc = `${Yi} ${rel} ${px(1, b, c).html()}`; test = (x, y) => rel === '&gt;' ? y > x * x + b * x + c : y < x * x + b * x + c; }
    else { const r = ri(2, 5), rel = pick(['&gt;', '&lt;']); desc = `${X}<sup>2</sup> + ${Yi}<sup>2</sup> ${rel} ${r * r}`; test = (x, y) => rel === '&gt;' ? x * x + y * y > r * r : x * x + y * y < r * r; }
    const ins = [], outs = [];
    for (let k = 0; k < 200 && (ins.length < 1 || outs.length < 3); k++) { const x = ri(-5, 5), y = ri(-6, 6); const o = { html: ptH(x, y), key: 'P' + x + ',' + y, x, y }; if (test(x, y)) { if (!ins.length) ins.push(o); } else if (!outs.some(w => w.key === o.key) && outs.length < 3) outs.push(o); }
    if (!ins.length || outs.length < 3) return null;
    return qChoice(`次の点のうち、不等式 ${desc} の表す領域に含まれるものはどれですか。`, ins[0], outs,
      { idea: '点の座標を不等式に代入して、成り立つかどうかを調べる。', hint: '4つの点の座標を、それぞれ不等式に代入してみよう。',
        steps: [`${ins[0].html} を代入すると成り立つ`, '（ほかの点は成り立たない）'],
        verifyOpt: o => test(o.x, o.y) });
  },
  () => {   // 領域での最大値（線形計画）
    const p = ri(1, 4), q = ri(1, 4), sh = [[1, 2], [1, 3], [2, 3]], [s1, s2] = pick(sh); const a1 = 1, b1 = s1 === 1 ? pick([2, 3]) : 1, a2 = pick([2, 3]), b2 = 1;
    const c1 = a1 * p + b1 * q, c2 = a2 * p + b2 * q, k = ri(1, 3), l = ri(1, 3);
    const verts = [[0, 0], [Math.min(c1 / a1, c2 / a2), 0], [0, Math.min(c1 / b1, c2 / b2)], [p, q]];
    const feas = (x, y) => x >= -1e-9 && y >= -1e-9 && a1 * x + b1 * y <= c1 + 1e-9 && a2 * x + b2 * y <= c2 + 1e-9;
    if (!verts.every(v => feas(...v))) return null;
    let best = -Infinity, bv = null; for (const v of verts) { const z = k * v[0] + l * v[1]; if (z > best + 1e-9) { best = z; bv = v; } }
    const ans = F_(Math.round(best * 6), 6);
    return qNum(`${X}，${Yi} が4つの不等式 ${X} ≧ 0，${Yi} ≧ 0，${lcH([[a1, X], [b1, Yi]])} ≦ ${c1}，${lcH([[a2, X], [b2, Yi]])} ≦ ${c2} を満たすとき、${lcH([[k, X], [l, Yi]])} の最大値を求めなさい。`, ans,
      { idea: `領域（多角形）をかき、${lcH([[k, X], [l, Yi]])} = <i>k</i> とおいた直線を動かす。最大になるのは領域の頂点のどれか。`, hint: '領域の頂点を求めて、それぞれで値を計算して比べよう。',
        steps: [`頂点：${verts.map(v => ptH(F_(Math.round(v[0] * 6), 6), F_(Math.round(v[1] * 6), 6))).join('，')}`, `値：${verts.map(v => fh(F_(Math.round((k * v[0] + l * v[1]) * 6), 6))).join('，')}`, `最大値 ${fh(ans)}（${ptH(F_(Math.round(bv[0] * 6), 6), F_(Math.round(bv[1] * 6), 6))} のとき）`],
        verify: v => { let m = -Infinity; const X0 = Math.max(c1, c2); for (let i = 0; i <= X0 * 12; i++) for (let j = 0; j <= X0 * 12; j++) { const x = i / 12, y = j / 12; if (feas(x, y)) m = Math.max(m, k * x + l * y); } return near(m, v.toNumber()); } });
  });

// ======== 体系数学3 数式・関数編 第5章 三角比 ========
// よく使う三角比の値（4択の選択肢）。val は小数（検算は Math.sin などと比べる）
const TV = [['0', 0], ['1', 1], [MINUS + '1', -1], [fracHTML(1, 2), 0.5], [MINUS + fracHTML(1, 2), -0.5], [fracHTML('√2', 2), Math.SQRT2 / 2], [MINUS + fracHTML('√2', 2), -Math.SQRT2 / 2],
  [fracHTML('√3', 2), Math.sqrt(3) / 2], [MINUS + fracHTML('√3', 2), -Math.sqrt(3) / 2], ['√3', Math.sqrt(3)], [MINUS + '√3', -Math.sqrt(3)], [fracHTML(1, '√3'), 1 / Math.sqrt(3)], [MINUS + fracHTML(1, '√3'), -1 / Math.sqrt(3)]].map(([h, v]) => valOpt(h, v));
const tvOf = v => TV.find(o => near(o.val, v) || (Math.abs(v) < 1e-12 && o.val === 0));
/** 正しい値 v の選択肢と、まぎらわしい選択肢 */
function tvChoices(v) {
  const right = tvOf(v); if (!right) return null;
  const sw = { 0.5: Math.sqrt(3) / 2, [Math.sqrt(3) / 2]: 0.5 }, a = Math.abs(v);
  const pref = [tvOf(-v), tvOf(Math.sign(v || 1) * (near(a, 0.5) ? Math.sqrt(3) / 2 : near(a, Math.sqrt(3) / 2) ? 0.5 : near(a, Math.sqrt(3)) ? 1 / Math.sqrt(3) : near(a, 1 / Math.sqrt(3)) ? Math.sqrt(3) : near(a, Math.SQRT2 / 2) ? 0.5 : near(a, 1) ? Math.SQRT2 / 2 : 1)), tvOf(-Math.sign(v || 1) * (near(a, 0.5) ? Math.sqrt(3) / 2 : 0.5))].filter(Boolean);
  return { right, wrongs: [...pref, ...shuffle(TV)] };
}
const TRIG = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
const dsin = d => Math.sin(d2r(d)), dcos = d => Math.cos(d2r(d)), dtan = d => Math.tan(d2r(d));
/** 三角形の図（3辺 a = BC，b = CA，c = AB）。lens：{AB:[label, v, opt]}，angs：{A:[label, v, opt]} */
function triFig(pts, lens = {}, angs = {}, o = {}) {
  const F = Fig({ aria: o.aria || '三角形の図' }); F.P('A', ...pts.A).P('B', ...pts.B).P('C', ...pts.C).poly(['A', 'B', 'C']);
  for (const [k, [lab, v, op]] of Object.entries(lens)) F.len(k[0], k[1], lab, v, op || {});
  const other = { A: ['B', 'C'], B: ['A', 'C'], C: ['A', 'B'] };
  for (const [k, [lab, v, op]] of Object.entries(angs)) F.ang(other[k][0], k, other[k][1], lab, v, op || {});
  if (o.right) F.right(...o.right);
  return F.done();
}
gen('T3F-5-1',
  () => {   // 直角三角形の三角比
    const [p, q, r] = pick(TRIPLES), sw = Math.random() < 0.5, a = sw ? q : p, b = sw ? p : q, c = r;   // a = BC（A の向かい），b = CA，c = AB
    const fn = pick(['sin', 'cos', 'tan']), hide = pick(['a', 'b', 'c']);
    const val = { sin: F_(a, c), cos: F_(b, c), tan: F_(a, b) }[fn];
    const pts = { C: [0, 0], A: [b, 0], B: [0, a] };
    const lens = {}; if (hide !== 'c') lens.AB = [String(c), c]; if (hide !== 'a') lens.BC = [String(a), a]; if (hide !== 'b') lens.CA = [String(b), b];
    const given = [['AB', c, 'c'], ['BC', a, 'a'], ['CA', b, 'b']].filter(t => t[2] !== hide);
    return qNum(`∠C = 90° の直角三角形 ABC で、${given.map(t => `${t[0]} = ${t[1]}`).join('，')} のとき、${fn} A の値を求めなさい。`, val,
      { fig: triFig(pts, lens, {}, { right: ['A', 'C', 'B'] }), idea: 'sin A = 対辺/斜辺，cos A = 底辺/斜辺，tan A = 対辺/底辺（A から見て）。足りない辺は三平方の定理で求める。', hint: `A から見て、向かいの辺（対辺）は BC、斜辺は AB。${hide === 'c' ? 'AB' : hide === 'a' ? 'BC' : 'CA'} は三平方の定理で求めよう。`,
        steps: [`${hide === 'c' ? `AB = √(${a}<sup>2</sup> + ${b}<sup>2</sup>) = ${c}` : hide === 'a' ? `BC = √(${c}<sup>2</sup> − ${b}<sup>2</sup>) = ${a}` : `CA = √(${c}<sup>2</sup> − ${a}<sup>2</sup>) = ${b}`}`, `${fn} A = ${{ sin: fracHTML('BC', 'AB'), cos: fracHTML('CA', 'AB'), tan: fracHTML('BC', 'CA') }[fn]} = ${fh(val)}`],
        verify: v => near(v.toNumber(), TRIG[fn](Math.atan2(a, b))) });
  },
  () => {   // 30°・45°・60° の三角比
    const d = pick([30, 45, 60]), fn = pick(['sin', 'cos', 'tan']), v = TRIG[fn](d2r(d)), c = tvChoices(v);
    return chooseVal(`${fn} ${d}° の値はどれですか。`, c.right, c.wrongs, v,
      { idea: '30°・60°・90° の三角形（辺の比 1 : √3 : 2）と、45°・45°・90° の三角形（1 : 1 : √2）を思い出す。', hint: d === 45 ? '辺の比 1 : 1 : √2 の直角二等辺三角形で考えよう。' : '辺の比 1 : √3 : 2 の三角形で、角がどこにあるか考えよう。',
        steps: [d === 45 ? '辺の比 1 : 1 : √2' : '辺の比 1 : √3 : 2（30° の向かいが 1，60° の向かいが √3）', `${fn} ${d}° = ${c.right.html}`] });
  },
  () => {   // 木や塔の高さ（tan）
    const d0 = pick([30, 45, 60]), base = d0 === 30 ? 3 * ri(2, 8) : ri(4, 20);
    const coef = d0 === 45 ? F_(base) : d0 === 60 ? F_(base) : F_(base, 3), post = d0 === 45 ? ' m' : '√3 m', H = base * dtan(d0);
    const thing = pick(['木', '塔', '電波塔', 'ロケット']);
    const F = Fig({ aria: '高さを求める図' }); F.P('A', 0, 0).P('B', base, 0).P('C', base, H).poly(['A', 'B', 'C']).right('A', 'B', 'C').ang('B', 'A', 'C', `${d0}°`, d0).len('A', 'B', `${base} m`, base).len('B', 'C', 'x', H, { ans: true, av: coef.toNumber() });
    return qNum(`${thing}の根もと B から ${base} m 離れた地点 A から、${thing}の先 C を見上げた角が ${d0}° でした。${thing}の高さ BC を求めなさい。（目の高さは考えない）`, coef,
      { post, fig: F.done(), idea: 'tan A = BC/AB より、BC = AB × tan A。', hint: `tan ${d0}° = ${tvOf(dtan(d0)).html}。BC = ${base} × tan ${d0}°。`,
        steps: [`BC = ${base} × tan ${d0}° = ${base} × ${tvOf(dtan(d0)).html}`, `= ${fh(coef)}${post.trim()}`],
        verify: v => near(v.toNumber() * (d0 === 45 ? 1 : Math.sqrt(3)), H) });
  });

gen('T3F-5-2',
  () => {   // sin から cos，tan
    const [p, q, r] = pick(TRIPLES.filter(t => t[2] <= 25)), s = F_(p, r), c = F_(q, r), t = F_(p, q);
    return qMulti(`θ が鋭角で sin θ = ${fh(s)} のとき、cos θ と tan θ の値を求めなさい。`, [{ label: 'cos θ', answer: c }, { label: 'tan θ', answer: t }],
      { idea: 'sin²θ + cos²θ = 1 から cos θ を求め、tan θ = sin θ / cos θ。鋭角なら cos θ > 0。', hint: `cos<sup>2</sup>θ = 1 − ${sup(`(${fh(s)})`, 2)} を計算しよう。`,
        steps: [`cos<sup>2</sup>θ = 1 − ${sup(`(${fh(s)})`, 2)} = ${fh(c.mul(c))}`, `cos θ &gt; 0 より cos θ = ${fh(c)}`, `tan θ = ${fh(s)} ÷ ${fh(c)} = ${fh(t)}`],
        verify: ([C, T]) => C.toNumber() > 0 && s.mul(s).add(C.mul(C)).eq(F_(1)) && T.mul(C).eq(s) });
  },
  () => {   // 鈍角で cos から sin
    const [p, q, r] = pick(TRIPLES.filter(t => t[2] <= 25)), c = F_(-p, r), s = F_(q, r);
    return qNum(`θ が鈍角（90° &lt; θ &lt; 180°）で cos θ = ${fh(c)} のとき、sin θ の値を求めなさい。`, s,
      { idea: 'sin²θ + cos²θ = 1。0° < θ < 180° なら sin θ > 0。', hint: `sin<sup>2</sup>θ = 1 − ${sup(`(${fh(c)})`, 2)}。sin θ の符号は？`,
        steps: [`sin<sup>2</sup>θ = 1 − ${fh(c.mul(c))} = ${fh(s.mul(s))}`, `sin θ &gt; 0 より sin θ = ${fh(s)}`],
        verify: v => v.toNumber() > 0 && v.mul(v).add(c.mul(c)).eq(F_(1)) });
  },
  () => {   // tan から cos
    const [p, q, r] = pick(TRIPLES.filter(t => t[2] <= 25)), t = F_(p, q), c = F_(q, r);
    return qNum(`θ が鋭角で tan θ = ${fh(t)} のとき、cos θ の値を求めなさい。`, c,
      { idea: '1 + tan²θ = 1/cos²θ を使う。', hint: `1 + ${sup(`(${fh(t)})`, 2)} = ${fracHTML(1, 'cos<sup>2</sup>θ')}`,
        steps: [`${fracHTML(1, 'cos<sup>2</sup>θ')} = 1 + ${fh(t.mul(t))} = ${fh(F_(1).add(t.mul(t)))}`, `cos<sup>2</sup>θ = ${fh(c.mul(c))}，cos θ &gt; 0 より cos θ = ${fh(c)}`],
        verify: v => v.toNumber() > 0 && near(v.toNumber(), Math.cos(Math.atan(t.toNumber()))) });
  });

const DEG_SET = [0, 30, 45, 60, 90, 120, 135, 150, 180];
const angSetOpt = arr => { const html = arr.length ? 'θ = ' + arr.map(d => d + '°').join('，') : '解はない'; return { html, key: 'A' + html, arr }; };
gen('T3F-5-3',
  () => {   // 鈍角の三角比
    const d = pick([90, 120, 135, 150, 180, 0]), fn = d === 90 ? pick(['sin', 'cos']) : pick(['sin', 'cos', 'tan']), v = TRIG[fn](d2r(d)), c = tvChoices(v);
    if (!c) return null;
    return chooseVal(`${fn} ${d}° の値はどれですか。`, c.right, c.wrongs, v,
      { idea: '半径1の半円で、角 θ の点の座標が (cos θ, sin θ)。tan θ = sin θ / cos θ。', hint: `${d}° の点を半径1の半円の上にとって、${X} 座標・${Yi} 座標を考えよう。${d > 90 ? `180° − ${d}° = ${180 - d}° の三角比が使える。` : ''}`,
        steps: [d > 90 && d < 180 ? `${fn}(180° − θ) = ${fn === 'sin' ? 'sin θ' : '−' + fn + ' θ'} より ${fn} ${d}° = ${fn === 'sin' ? '' : '−'}${fn} ${180 - d}°` : `半径1の半円で、${d}° の点は (${fh(F_(Math.round(dcos(d))))}, ${fh(F_(Math.round(dsin(d))))})`, `= ${c.right.html}`] });
  },
  () => {   // 三角比の方程式（0° ≦ θ ≦ 180°）
    const fn = pick(['sin', 'sin', 'cos', 'tan']);
    const vals = fn === 'sin' ? [0.5, Math.sqrt(3) / 2, Math.SQRT2 / 2, 1, 0] : fn === 'cos' ? [0.5, -0.5, Math.SQRT2 / 2, -Math.SQRT2 / 2, Math.sqrt(3) / 2, -Math.sqrt(3) / 2, 0] : [1, -1, Math.sqrt(3), -Math.sqrt(3), 1 / Math.sqrt(3), -1 / Math.sqrt(3)];
    const v = pick(vals), sol = []; for (let d = 0; d <= 180; d++) { if (fn === 'tan' && d === 90) continue; if (near(TRIG[fn](d2r(d)), v) || (v === 0 && Math.abs(TRIG[fn](d2r(d))) < 1e-12)) sol.push(d); }
    const right = angSetOpt(sol);
    const cands = [[...sol].map(d => 180 - d).sort((a, b) => a - b), sol.slice(0, 1), [...new Set(sol.map(d => d <= 90 ? 90 - d : d))].sort((a, b) => a - b), sol.length === 1 ? [sol[0], 180 - sol[0]].sort((a, b) => a - b) : [sol[0]], DEG_SET.filter(d => !sol.includes(d) && (d !== 90 || fn !== 'tan')).slice(0, 2), [pick(DEG_SET.filter(d => !sol.includes(d)))]];
    const wr = cands.map(a => angSetOpt([...new Set(a)].sort((x, y) => x - y)));
    return qChoice(`0° ≦ θ ≦ 180° のとき、${fn} θ = ${tvOf(v).html} を満たす θ を求めなさい。`, right, wr,
      { idea: '半径1の半円をかき、sin なら y 座標、cos なら x 座標が等しい点を探す。sin は2つ見つかることが多い。', hint: fn === 'sin' ? `${Yi} 座標が ${tvOf(v).html} になる半円上の点は、いくつある？` : fn === 'cos' ? `${X} 座標が ${tvOf(v).html} になる半円上の点を探そう。` : '傾きが tan θ になる直線を考えよう。',
        steps: [`${fn} θ = ${tvOf(v).html}`, right.html],
        verifyOpt: o => { const ok = d => (fn !== 'tan' || d !== 90) && near(TRIG[fn](d2r(d)), v); for (let d = 0; d <= 180; d++) { if (ok(d) !== o.arr.includes(d)) return false; } return true; } });
  },
  () => {   // 180° − θ，90° − θ
    const k = pick([180, 90]), fn = pick(['sin', 'cos', 'tan']);
    const f = t => TRIG[fn](d2r(k) - t);
    const opts = [['sin θ', t => Math.sin(t)], [MINUS + 'sin θ', t => -Math.sin(t)], ['cos θ', t => Math.cos(t)], [MINUS + 'cos θ', t => -Math.cos(t)], ['tan θ', t => Math.tan(t)], [MINUS + 'tan θ', t => -Math.tan(t)], [fracHTML(1, 'tan θ'), t => 1 / Math.tan(t)]].map(([h, g]) => fnOpt(h, g));
    const samp = [0.31, 0.77, 1.12, 0.52];
    const right = opts.find(o => samp.every(t => near(o.f(t), f(t))));
    return chooseFn(`${fn}(${k}° − θ) と等しいものはどれですか。`, right, opts.filter(o => o !== right), f, samp,
      { idea: k === 180 ? 'sin(180° − θ) = sin θ，cos(180° − θ) = −cos θ，tan(180° − θ) = −tan θ' : 'sin(90° − θ) = cos θ，cos(90° − θ) = sin θ，tan(90° − θ) = 1/tan θ', hint: k === 180 ? '半円の上で、θ の点と 180° − θ の点は y 軸について対称。' : '直角三角形で、θ と 90° − θ はもう1つの鋭角どうし。',
        steps: [`${fn}(${k}° − θ) = ${right.html}`] });
  });

const TRI60 = [[3, 8, 7], [5, 8, 7], [8, 15, 13], [7, 15, 13], [5, 21, 19], [16, 21, 19]], TRI120 = [[3, 5, 7], [7, 8, 13], [5, 16, 19], [6, 10, 14], [3, 5, 7]];
gen('T3F-5-4',
  () => {   // 余弦定理で辺
    const A = pick([60, 120]), [b, c, a] = pick(A === 60 ? TRI60 : TRI120);
    const P3 = triSSS(a, b, c);
    const fig = triFig(P3, { AB: [String(c), c], CA: [String(b), b], BC: ['x', a, { ans: true }] }, { A: [`${A}°`, A] });
    return qNum(`△ABC で、b = CA = ${b}，c = AB = ${c}，A = ${A}° のとき、a = BC を求めなさい。`, F_(a),
      { fig, idea: '2辺とその間の角が分かっているときは余弦定理 a² = b² + c² − 2bc cos A。', hint: `cos ${A}° = ${A === 60 ? '1/2' : '−1/2'}。a<sup>2</sup> = ${b}<sup>2</sup> + ${c}<sup>2</sup> − 2·${b}·${c}·cos ${A}°。`,
        steps: [`a<sup>2</sup> = ${b * b} + ${c * c} − 2·${b}·${c}·${A === 60 ? fracHTML(1, 2) : `(${MINUS}${fracHTML(1, 2)})`}`, `= ${a * a}`, `a &gt; 0 より a = ${a}`],
        verify: v => near(v.toNumber() ** 2, b * b + c * c - 2 * b * c * dcos(A)) && v.toNumber() > 0 });
  },
  () => {   // 3辺から角
    const A = pick([60, 120]), [b, c, a] = pick(A === 60 ? TRI60 : TRI120), P3 = triSSS(a, b, c);
    const fig = triFig(P3, { AB: [String(c), c], CA: [String(b), b], BC: [String(a), a] }, { A: ['A', A, { ans: true }] });
    return qNum(`△ABC で、a = ${a}，b = ${b}，c = ${c} のとき、角 A の大きさを求めなさい。`, F_(A),
      { post: '°', fig, idea: '3辺が分かっているときは cos A = (b² + c² − a²)/(2bc) を計算し、cos の値から角を求める。', hint: `cos A = ${fracHTML(`${b}<sup>2</sup> + ${c}<sup>2</sup> − ${a}<sup>2</sup>`, `2·${b}·${c}`)} を計算しよう。`,
        steps: [`cos A = ${fracHTML(`${b * b} + ${c * c} − ${a * a}`, 2 * b * c)} = ${A === 60 ? fracHTML(1, 2) : MINUS + fracHTML(1, 2)}`, `A = ${A}°`],
        verify: v => near(v.toNumber(), Math.acos((b * b + c * c - a * a) / (2 * b * c)) * 180 / Math.PI) });
  },
  () => {   // 正弦定理で辺
    const [A, B, coefOf, sq] = pick([[45, 60, a => F_(a, 2), 6], [30, 45, a => F_(a), 2], [60, 45, a => F_(a, 3), 6], [45, 30, a => F_(a, 2), 2], [30, 60, a => F_(a), 3], [60, 30, a => F_(a, 3), 3]]);
    const a = (sq === 6 && A === 60) || (A === 60 && B === 30) ? 3 * ri(1, 4) : 2 * ri(1, 5), coef = coefOf(a), b = a * dsin(B) / dsin(A);
    const T = triASA(B, 180 - A - B); const k = a / 1;   // BC = 1 → a
    const pts = { A: mul2(T.A, k), B: mul2(T.B, k), C: mul2(T.C, k) };
    const fig = triFig(pts, { BC: [String(a), a], CA: ['x', b, { ans: true, av: coef.toNumber() }] }, { A: [`${A}°`, A], B: [`${B}°`, B] });
    return qNum(`△ABC で、a = BC = ${a}，A = ${A}°，B = ${B}° のとき、b = CA を求めなさい。`, coef,
      { post: '√' + sq, fig, idea: '正弦定理 a/sin A = b/sin B を使う。', hint: `${fracHTML(a, `sin ${A}°`)} = ${fracHTML('b', `sin ${B}°`)} から b を求めよう。`,
        steps: [`b = ${fracHTML(`${a} sin ${B}°`, `sin ${A}°`)} = ${a} × ${tvOf(dsin(B)).html} ÷ ${tvOf(dsin(A)).html}`, `= ${fh(coef)}√${sq}`],
        verify: v => near(v.toNumber() * Math.sqrt(sq), b) });
  },
  () => {   // 外接円の半径
    const A = pick([30, 150, 45, 135, 60, 120]), [mk, sq] = A === 30 || A === 150 ? [a => F_(a), 1] : A === 45 || A === 135 ? [a => F_(a, 2), 2] : [a => F_(a, 3), 3];
    const a = sq === 3 ? 3 * ri(1, 4) : sq === 2 ? 2 * ri(1, 6) : ri(2, 12), R = a / (2 * dsin(A)), coef = mk(a);
    return qNum(`△ABC で、a = ${a}，A = ${A}° のとき、外接円の半径 R を求めなさい。`, coef,
      { post: sq === 1 ? '' : '√' + sq, idea: '正弦定理 a/sin A = 2R。', hint: `2R = ${fracHTML(a, `sin ${A}°`)}。`,
        steps: [`2R = ${a} ÷ sin ${A}° = ${a} ÷ ${tvOf(dsin(A)).html}`, `R = ${fh(coef)}${sq === 1 ? '' : '√' + sq}`],
        verify: v => near(v.toNumber() * Math.sqrt(sq), R) });
  });

gen('T3F-5-5',
  () => {   // 2辺と間の角で面積
    const A = pick([30, 150, 60, 120, 45, 135]), b = ri(2, 12), c = ri(2, 12), sq = A === 30 || A === 150 ? 1 : A === 60 || A === 120 ? 3 : 2;
    const coef = F_(b * c, 4), S = 0.5 * b * c * dsin(A);
    let pts; { const P3 = { A: [0, 0], B: [c, 0], C: [b * dcos(A), b * dsin(A)] }; pts = P3; }
    const fig = triFig(pts, { AB: [String(c), c], CA: [String(b), b] }, { A: [`${A}°`, A] });
    return qNum(`△ABC で、b = CA = ${b}，c = AB = ${c}，A = ${A}° のとき、△ABC の面積 S を求めなさい。`, coef,
      { post: sq === 1 ? '' : '√' + sq, fig, idea: 'S = ½ bc sin A。', hint: `sin ${A}° = ${tvOf(dsin(A)).html}。`,
        steps: [`S = ${fracHTML(1, 2)} × ${b} × ${c} × sin ${A}° = ${fracHTML(1, 2)} × ${b * c} × ${tvOf(dsin(A)).html}`, `= ${fh(coef)}${sq === 1 ? '' : '√' + sq}`],
        verify: v => near(v.toNumber() * Math.sqrt(sq), S) });
  },
  () => {   // 3辺から面積
    const A = pick([60, 120]), [b, c, a] = pick(A === 60 ? TRI60 : TRI120), coef = F_(b * c, 4);
    const s = (a + b + c) / 2, heron = Math.sqrt(s * (s - a) * (s - b) * (s - c));
    return qNum(`3辺の長さが a = ${a}，b = ${b}，c = ${c} の △ABC の面積 S を求めなさい。`, coef,
      { post: '√3', idea: '余弦定理で cos A を求め、sin A を出してから S = ½ bc sin A。', hint: `まず cos A = ${fracHTML('b² + c² − a²', '2bc')} を計算しよう。`,
        steps: [`cos A = ${fracHTML(b * b + c * c - a * a, 2 * b * c)} = ${A === 60 ? '' : MINUS}${fracHTML(1, 2)}，sin A = ${fracHTML('√3', 2)}`, `S = ${fracHTML(1, 2)} × ${b} × ${c} × ${fracHTML('√3', 2)} = ${fh(coef)}√3`],
        verify: v => near(v.toNumber() * Math.sqrt(3), heron) });
  },
  () => {   // 内接円の半径
    const A = pick([60, 120]), [b, c, a] = pick(A === 60 ? TRI60 : TRI120), S = F_(b * c, 4), r = S.mul(F_(2)).div(F_(a + b + c));
    return qNum(`3辺の長さが a = ${a}，b = ${b}，c = ${c} の △ABC の面積は ${fh(S)}√3 です。内接円の半径 r を求めなさい。`, r,
      { post: '√3', idea: 'S = ½ r(a + b + c)（内心と3つの頂点で3つの三角形に分ける）。', hint: `${fh(S)}√3 = ${fracHTML(1, 2)} × r × ${a + b + c}。`,
        steps: [`${fh(S)}√3 = ${fracHTML(1, 2)} r × ${a + b + c}`, `r = ${fh(r)}√3`],
        verify: v => { const s = (a + b + c) / 2, area = Math.sqrt(s * (s - a) * (s - b) * (s - c)); return near(v.toNumber() * Math.sqrt(3), area / s); } });
  });

// ======== 体系数学3 数式・関数編 第6章 三角関数 ========
/** π の何倍かを HTML に（fr は Fr） */
function piH(fr) {
  if (fr.isZero ? fr.isZero() : fr.toNumber() === 0) return '0';
  const neg = fr.toNumber() < 0, a = neg ? fr.neg() : fr, n = a.n !== undefined ? a.n : Math.round(a.toNumber() * 1e6), d = a.d !== undefined ? a.d : 1;
  const top = n === 1 ? 'π' : n + 'π';
  return (neg ? MINUS : '') + (d === 1 ? top : fracHTML(top, d));
}
const degPi = d => piH(F_(d, 180));
const SPECIAL_DEG = [30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
/** 角の集合（度で持つ）を弧度法で表示 */
const radSetOpt = arr => { const html = arr.length ? 'θ = ' + arr.map(degPi).join('，') : '解はない'; return { html, key: 'R' + html, arr }; };
const solveDeg = (f, lo = 0, hi = 359) => { const s = []; for (let d = lo; d <= hi; d++) if (f(d)) s.push(d); return s; };

/** 0 ≦ θ < 2π で条件 w を満たす範囲を HTML に（境目は 15° の倍数） */
function arcIvH(w) {
  const el = [];   // [kind, i, val]：点 i（i×15°）と弧 i（i×15° と (i+1)×15° の間）
  for (let i = 0; i < 24; i++) { el.push(['p', i, w(d2r(i * 15))]); el.push(['a', i, w(d2r(i * 15 + 7.5))]); }
  const parts = []; let st = null;
  for (let j = 0; j <= el.length; j++) { const on = j < el.length && el[j][2]; if (on && st === null) st = j; if (!on && st !== null) { parts.push([el[st], el[j - 1]]); st = null; } }
  if (!parts.length) return '解はない';
  return parts.map(([s0, e0]) => {
    if (s0 === e0 && s0[0] === 'p') return `θ = ${degPi(s0[1] * 15)}`;
    const L = s0[0] === 'p' ? (s0[1] === 0 ? '0 ≦ ' : `${degPi(s0[1] * 15)} ≦ `) : `${degPi(s0[1] * 15)} &lt; `;
    const R = e0[0] === 'p' ? ` ≦ ${degPi(e0[1] * 15)}` : (e0[1] === 23 ? ' &lt; 2π' : ` &lt; ${degPi((e0[1] + 1) * 15)}`);
    return `${L}θ${R}`;
  }).join('，');
}
gen('T3F-6-1',
  () => {   // 度 → 弧度
    const d = pick([15, 30, 45, 60, 72, 90, 105, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330, 360, 36, 18]), v = F_(d, 180);
    return qNum(`${d}° を弧度法で表しなさい。`, v,
      { post: 'π', idea: '180° = π ラジアン。だから 1° = π/180。', hint: `${d}° = ${d} × ${fracHTML('π', 180)}`,
        steps: [`${d} × ${fracHTML('π', 180)} = ${degPi(d)}`], verify: x => near(x.toNumber() * Math.PI, d2r(d)) });
  },
  () => {   // 弧度 → 度
    const d = pick([30, 45, 60, 90, 120, 135, 150, 210, 225, 240, 300, 315, 330, 36, 72, 108, 20, 40]);
    return qNum(`${degPi(d)} を度で表しなさい。`, F_(d),
      { post: '°', idea: 'π ラジアン = 180°。π を 180° に置き換えればよい。', hint: 'π のところに 180° を入れて計算しよう。',
        steps: [`${degPi(d)} → π = 180° として ${d}°`], verify: x => near(d2r(x.toNumber()), d * Math.PI / 180) });
  },
  () => {   // おうぎ形の弧の長さ・面積
    const r = ri(2, 12), d = pick([30, 45, 60, 90, 120, 135, 150]), th = F_(d, 180), kind = pick(['弧の長さ', '面積']);
    const ans = kind === '弧の長さ' ? th.mul(F_(r)) : th.mul(F_(r * r, 2));
    const s0 = 90 - d / 2, F = Fig({ aria: 'おうぎ形の図' }), fr = F_(d, 180);
    F.P('O', 0, 0, false).Q('A', pol(r, s0), false).Q('B', pol(r, s0 + d), false);
    F.sector('O', r, s0, s0 + d).seg('O', 'A').seg('O', 'B').ang('A', 'O', 'B', (fr.n === 1 ? '' : fr.n) + 'π' + (fr.d === 1 ? '' : '/' + fr.d), d, { r: 16 }).len('O', 'A', String(r), r);
    F.claim({ k: 'circ', c: 'O', p: ['A', 'B'] });
    return qNum(`半径 ${r}，中心角 ${degPi(d)} のおうぎ形の${kind}を求めなさい。`, ans,
      { post: 'π', fig: F.done(), idea: '弧度法では、弧の長さ ℓ = rθ，面積 S = ½r²θ = ½rℓ。', hint: kind === '弧の長さ' ? `ℓ = ${r} × ${degPi(d)}` : `S = ${fracHTML(1, 2)} × ${r}<sup>2</sup> × ${degPi(d)}`,
        steps: [kind === '弧の長さ' ? `ℓ = ${r} × ${degPi(d)} = ${piH(ans)}` : `S = ${fracHTML(1, 2)} × ${r * r} × ${degPi(d)} = ${piH(ans)}`],
        verify: x => near(x.toNumber() * Math.PI, kind === '弧の長さ' ? r * d2r(d) : r * r * d2r(d) / 2) });
  },
  () => {   // 一般角
    const base = ri(1, 35) * 10, k = pick([1, 2, -1, -2]), d = base + 360 * k;
    return qNum(`${d < 0 ? MINUS + (-d) : d}° の動径と同じ位置にある角 θ を、0° ≦ θ &lt; 360° の範囲で求めなさい。`, F_(base),
      { post: '°', idea: '360° 回ると同じ位置。θ + 360°×n はすべて同じ動径。', hint: `${d < 0 ? MINUS + (-d) : d}° に 360° を何回か足したり引いたりして、0° 以上 360° 未満にしよう。`,
        steps: [`${d < 0 ? MINUS + (-d) : d}° = ${base}° ${k > 0 ? '+' : MINUS} 360° × ${Math.abs(k)}`, `θ = ${base}°`],
        verify: x => { const t = x.toNumber(); return t >= 0 && t < 360 && ((d - t) % 360 + 360) % 360 === 0; } });
  });

gen('T3F-6-2',
  () => {   // 弧度法の角の三角関数の値
    const d = pick(SPECIAL_DEG.concat([390, 420, -30, -60, -45, 405])), fn = d % 180 === 90 ? pick(['sin', 'cos']) : pick(['sin', 'cos', 'tan']);
    const v = TRIG[fn](d2r(d)), c = tvChoices(Math.abs(v) < 1e-12 ? 0 : v); if (!c) return null;
    return chooseVal(`${fn}(${degPi(d)}) の値はどれですか。`, c.right, c.wrongs, v,
      { idea: '単位円の上で、角 θ の動径と円の交点が (cos θ, sin θ)。tan θ = sin θ / cos θ。', hint: `${degPi(d)} は ${d}°。単位円で、その点の座標を考えよう。`,
        steps: [`${degPi(d)} = ${nstr(d)}°`, `${fn}(${nstr(d)}°) = ${c.right.html}`] });
  },
  () => {   // 象限と符号から cos，tan
    const [p, q, r] = pick(TRIPLES.filter(t => t[2] <= 25)), quad = pick([2, 3, 4]);
    const sS = quad <= 2 ? 1 : -1, cS = quad === 1 || quad === 4 ? 1 : -1;
    const s = F_(sS * p, r), c = F_(cS * q, r), t = s.div(c);
    const range = { 2: `${fracHTML('π', 2)} &lt; θ &lt; π`, 3: `π &lt; θ &lt; ${fracHTML('3π', 2)}`, 4: `${fracHTML('3π', 2)} &lt; θ &lt; 2π` }[quad];
    return qMulti(`${range} で sin θ = ${fh(s)} のとき、cos θ と tan θ の値を求めなさい。`, [{ label: 'cos θ', answer: c }, { label: 'tan θ', answer: t }],
      { idea: 'sin²θ + cos²θ = 1 で大きさを出し、θ がどの象限にあるかで符号を決める。', hint: `θ は第${quad}象限。そこでは cos θ は${cS > 0 ? '正' : '負'}。`,
        steps: [`cos<sup>2</sup>θ = 1 − ${fh(s.mul(s))} = ${fh(c.mul(c))}`, `第${quad}象限なので cos θ = ${fh(c)}`, `tan θ = ${fh(s)} ÷ (${fh(c)}) = ${fh(t)}`],
        verify: ([C, T]) => Math.sign(C.toNumber()) === cS && s.mul(s).add(C.mul(C)).eq(F_(1)) && T.mul(C).eq(s) });
  });

gen('T3F-6-3',
  () => {   // θ + π，−θ，π/2 − θ など
    const forms = [['θ + π', t => t + Math.PI], [MINUS + 'θ', t => -t], [`${fracHTML('π', 2)} − θ`, t => Math.PI / 2 - t], [`θ + ${fracHTML('π', 2)}`, t => t + Math.PI / 2], ['π − θ', t => Math.PI - t], ['θ + 2π', t => t + 2 * Math.PI]];
    const [fh2, g] = pick(forms), fn = pick(['sin', 'cos', 'tan']);
    const f = t => TRIG[fn](g(t));
    const opts = [['sin θ', t => Math.sin(t)], [MINUS + 'sin θ', t => -Math.sin(t)], ['cos θ', t => Math.cos(t)], [MINUS + 'cos θ', t => -Math.cos(t)], ['tan θ', t => Math.tan(t)], [MINUS + 'tan θ', t => -Math.tan(t)], [fracHTML(1, 'tan θ'), t => 1 / Math.tan(t)], [MINUS + fracHTML(1, 'tan θ'), t => -1 / Math.tan(t)]].map(([h, q]) => fnOpt(h, q));
    const samp = [0.31, 0.77, 1.12, 2.3, 4.1];
    const right = opts.find(o => samp.every(t => near(o.f(t), f(t)))); if (!right) return null;
    return chooseFn(`${fn}(${fh2}) と等しいものはどれですか。`, right, opts.filter(o => o !== right), f, samp,
      { idea: '単位円で、θ の点と移した角の点がどんな位置関係（原点対称・軸対称・直線 y = x 対称）か考える。', hint: '単位円に θ の点と、問題の角の点をかいて座標を比べよう。',
        steps: [`${fn}(${fh2}) = ${right.html}`] });
  },
  () => {   // sin θ + cos θ = k のとき sin θ cos θ
    const k = pick([F_(1, 2), F_(1, 3), F_(-1, 2), F_(2, 3), F_(-1, 3), F_(1, 4), F_(3, 4), F_(-3, 4)]), ans = k.mul(k).sub(F_(1)).div(F_(2));
    return qNum(`sin θ + cos θ = ${fh(k)} のとき、sin θ cos θ の値を求めなさい。`, ans,
      { idea: '両辺を2乗すると sin²θ + 2sin θ cos θ + cos²θ = k²。sin²θ + cos²θ = 1 を使う。', hint: `両辺を2乗しよう。1 + 2 sin θ cos θ = ${fh(k.mul(k))}。`,
        steps: [`(sin θ + cos θ)<sup>2</sup> = ${fh(k.mul(k))}`, `1 + 2 sin θ cos θ = ${fh(k.mul(k))}`, `sin θ cos θ = ${fh(ans)}`],
        verify: v => { const th = Math.asin(k.toNumber() / Math.SQRT2) - Math.PI / 4; return near(Math.sin(th) + Math.cos(th), k.toNumber()) && near(v.toNumber(), Math.sin(th) * Math.cos(th)); } });
  });

gen('T3F-6-4',
  () => {   // 周期
    const k = pick([2, 3, 4, 1 / 2]), fn = pick(['sin', 'cos', 'tan']), a = pick([1, 2, 3]);
    const kH = k === 0.5 ? fracHTML('θ', 2) : k + 'θ', per = fn === 'tan' ? (k === 0.5 ? F_(2) : F_(1, k)) : (k === 0.5 ? F_(4) : F_(2, k));
    return qNum(`y = ${a === 1 ? '' : a}${fn} ${kH} の周期を求めなさい。（正で最小のもの）`, per,
      { post: 'π', idea: `y = sin kθ，cos kθ の周期は 2π/k，y = tan kθ の周期は π/k。`, hint: `${fn} θ の周期は ${fn === 'tan' ? 'π' : '2π'}。θ が ${k === 0.5 ? '1/2' : k} 倍になると周期は ${k === 0.5 ? '2' : '1/' + k} 倍。`,
        steps: [`周期 = ${fn === 'tan' ? 'π' : '2π'} ÷ ${k === 0.5 ? fracHTML(1, 2) : k} = ${piH(per)}`],
        verify: v => { if (v.toNumber() <= 0) return false; const P = v.toNumber() * Math.PI, f = t => a * TRIG[fn](k * t); const sm = [0.2, 0.5, 0.9]; if (!sm.every(t => near(f(t + P), f(t)))) return false; for (let m = 2; m <= 8; m++) if (sm.every(t => near(f(t + P / m), f(t)))) return false; return true; } });
  },
  () => {   // 最大値・最小値
    const a = nz(-3, 3), c = ri(-3, 3), fn = pick(['sin', 'cos']), k = pick([1, 2, 3]);
    const top = Math.abs(a) + c, bot = -Math.abs(a) + c;
    return qMulti(`y = ${lcH([[a, fn + ' ' + (k === 1 ? 'θ' : k + 'θ')], [c, '']])} の最大値と最小値を求めなさい。`, [{ label: '最大値', answer: F_(top) }, { label: '最小値', answer: F_(bot) }],
      { idea: `${fn} の値は −1 から 1 まで動く。a 倍して c を足す。`, hint: `−1 ≦ ${fn} ${k === 1 ? 'θ' : k + 'θ'} ≦ 1 から、y の範囲を考えよう。${a < 0 ? '負の数を掛けると大小が入れ替わる。' : ''}`,
        steps: [`−1 ≦ ${fn} ${k === 1 ? 'θ' : k + 'θ'} ≦ 1`, `${bot} ≦ y ≦ ${top}`],
        verify: ([M, m]) => { let mx = -1e9, mn = 1e9; for (let i = 0; i < 2000; i++) { const y = a * TRIG[fn](k * i * Math.PI / 1000) + c; mx = Math.max(mx, y); mn = Math.min(mn, y); } return near(M.toNumber(), mx) && near(m.toNumber(), mn); } });
  },
  () => {   // 平行移動の式
    const d = pick([30, 45, 60, 90, 120]), dir = pick([1, -1]), fn = pick(['sin', 'cos']);
    const f = t => TRIG[fn](t - dir * d2r(d)), sh = degPi(d);
    const opts = [[`y = ${fn}(θ − ${sh})`, t => TRIG[fn](t - d2r(d))], [`y = ${fn}(θ + ${sh})`, t => TRIG[fn](t + d2r(d))], [`y = ${fn} θ − ${sh}`, t => TRIG[fn](t) - d2r(d)], [`y = ${fn} θ + ${sh}`, t => TRIG[fn](t) + d2r(d)], [`y = ${fn}(${sh}θ)`, t => TRIG[fn](t * d2r(d))]].map(([h, g]) => fnOpt(h, g));
    const right = opts[dir > 0 ? 0 : 1];
    return chooseFn(`y = ${fn} θ のグラフを θ 軸方向に ${dir > 0 ? '' : MINUS}${sh} だけ平行移動したグラフの式はどれですか。`, right, opts.filter(o => o !== right), f, [0.3, 1.1, 2.2, 4],
      { idea: 'θ 軸方向に p だけ平行移動すると、θ を θ − p に置き換えた式になる。', hint: `θ を θ − (${dir > 0 ? '' : MINUS}${sh}) に置き換えよう。`,
        steps: [`θ → θ − (${dir > 0 ? '' : MINUS}${sh})`, right.html] });
  });

gen('T3F-6-5',
  () => {   // 方程式 0 ≦ θ < 2π
    const fn = pick(['sin', 'cos', 'tan']), m = pick([1, 2]);
    const vals = fn === 'tan' ? [1, -1, Math.sqrt(3), -Math.sqrt(3), 1 / Math.sqrt(3)] : [0.5, -0.5, Math.SQRT2 / 2, -Math.SQRT2 / 2, Math.sqrt(3) / 2, -Math.sqrt(3) / 2, 1, -1, 0];
    const v = pick(vals); if (Math.abs(v) < 1e-12 && fn === 'tan') return null;
    const ok = d => (fn !== 'tan' || d % 180 !== 90) && near(TRIG[fn](d2r(d)), v) || (v === 0 && Math.abs(TRIG[fn](d2r(d))) < 1e-12);
    const sol = solveDeg(ok), right = radSetOpt(sol);
    // 2sinθ = √3 のような見せ方
    const vh = tvOf(v).html, lhs = m === 2 && /fracSlash|frac/.test(vh) && !/√3<\/span>?$/.test('') ? null : null;
    const wr = [sol.slice(0, 1), sol.map(d => (360 - d) % 360).sort((a, b) => a - b), sol.map(d => (180 - d + 360) % 360).sort((a, b) => a - b), sol.map(d => (d + 90) % 360).sort((a, b) => a - b), sol.concat([(sol[0] + 180) % 360]).sort((a, b) => a - b)].map(a => radSetOpt([...new Set(a)].sort((x, y) => x - y)));
    return qChoice(`0 ≦ θ &lt; 2π のとき、${fn} θ = ${vh} を解きなさい。`, right, wr,
      { idea: '単位円で、sin なら y 座標、cos なら x 座標、tan なら傾きが等しい点を探す。1周の中に2つあることが多い。', hint: fn === 'tan' ? '直線 x = 1 の上の点 (1, tan θ) と原点を結ぶ直線を考えよう。' : `単位円の上で ${fn === 'sin' ? Yi : X} 座標が ${vh} の点を探そう。`,
        steps: [`${fn} θ = ${vh}`, right.html],
        verifyOpt: o => { for (let d = 0; d < 360; d++) if (ok(d) !== o.arr.includes(d)) return false; return true; } });
  },
  () => {   // 不等式 0 ≦ θ < 2π
    const fn = pick(['sin', 'cos']), v = pick([0.5, -0.5, Math.SQRT2 / 2, Math.sqrt(3) / 2, 0, -Math.SQRT2 / 2]), ge = pick([true, false]);
    const truth = t => { const y = TRIG[fn](t), e = 1e-9; return ge ? y >= v - e : y < v - e; };
    const right = ivOpt(arcIvH(truth), truth);
    const wrongs = [t => !truth(t), t => truth(t + Math.PI), t => truth(Math.PI - t), t => truth(Math.PI / 2 - t), t => truth(-t)].map(w => ivOpt(arcIvH(w), w));
    const pts = []; for (let d = 0; d < 360; d += 2.5) pts.push(d2r(d)); for (let d = 0; d < 360; d += 15) pts.push(d2r(d));
    return chooseIv(`0 ≦ θ &lt; 2π のとき、${fn} θ ${ge ? '≧' : '&lt;'} ${tvOf(v).html} を解きなさい。`, right, wrongs, truth, pts,
      { idea: 'まず等号の方程式を解き、単位円で条件を満たす弧の部分を読み取る。', hint: `${fn} θ = ${tvOf(v).html} となる θ を先に求め、単位円で${fn === 'sin' ? '上か下' : '右か左'}かを見よう。`,
        steps: [`${fn} θ = ${tvOf(v).html} を解いて境目を求める`, right.html] });
  },
  () => {   // sin θ の2次式の最大・最小
    const p = pick([0, 1, -1, 2, -2, F_(1, 2), F_(-1, 2)]), P0 = p instanceof Object ? p : F_(p), c = ri(-2, 4);
    // y = sin²θ − 2p sinθ + c = (t − p)² + c − p²，−1 ≦ t ≦ 1
    const f = t => F_(1).mul(t.sub(P0)).mul(t.sub(P0)).add(F_(c)).sub(P0.mul(P0));
    const cands = [F_(-1), F_(1)]; if (P0.toNumber() > -1 && P0.toNumber() < 1) cands.push(P0);
    const vals = cands.map(f), M = vals.reduce((a, b) => a.cmp(b) >= 0 ? a : b), m = vals.reduce((a, b) => a.cmp(b) <= 0 ? a : b);
    const b1 = P0.mul(F_(-2)), expr = `sin<sup>2</sup>θ ${(b1.n === 0) ? '' : (b1.toNumber() < 0 ? '− ' : '+ ') + (b1.abs().eq(F_(1)) ? '' : fh(b1.abs())) + 'sin θ'} ${c === 0 ? '' : (c < 0 ? '− ' + (-c) : '+ ' + c)}`.replace(/\s+/g, ' ').trim();
    return qMulti(`0 ≦ θ &lt; 2π のとき、y = ${expr} の最大値と最小値を求めなさい。`, [{ label: '最大値', answer: M }, { label: '最小値', answer: m }],
      { idea: 'sin θ = t とおくと −1 ≦ t ≦ 1 の2次関数。平方完成して、軸と範囲の位置で考える。', hint: `t = sin θ とおくと y = (t ${P0.toNumber() < 0 ? '+ ' + fh(P0.neg()) : '− ' + fh(P0)})<sup>2</sup> + ${fh(F_(c).sub(P0.mul(P0)))}，−1 ≦ t ≦ 1。`,
        steps: [`t = sin θ（−1 ≦ t ≦ 1）`, `t = −1 のとき ${fh(f(F_(-1)))}，t = 1 のとき ${fh(f(F_(1)))}${cands.length > 2 ? `，t = ${fh(P0)} のとき ${fh(f(P0))}` : ''}`, `最大値 ${fh(M)}，最小値 ${fh(m)}`],
        verify: ([A, B]) => { let mx = -1e9, mn = 1e9; for (let i = -1200; i <= 1200; i++) { const s = i / 1200, y = s * s + b1.toNumber() * s + c; mx = Math.max(mx, y); mn = Math.min(mn, y); } return near(A.toNumber(), mx) && near(B.toNumber(), mn); } });
  });

const ADD_V = [['(√6 + √2)/4', (Math.sqrt(6) + Math.SQRT2) / 4, fracHTML('√6 + √2', 4)], ['(√6 − √2)/4', (Math.sqrt(6) - Math.SQRT2) / 4, fracHTML('√6 − √2', 4)], ['−(√6 + √2)/4', -(Math.sqrt(6) + Math.SQRT2) / 4, MINUS + fracHTML('√6 + √2', 4)], ['−(√6 − √2)/4', -(Math.sqrt(6) - Math.SQRT2) / 4, MINUS + fracHTML('√6 − √2', 4)], ['2 + √3', 2 + Math.sqrt(3), '2 + √3'], ['2 − √3', 2 - Math.sqrt(3), '2 − √3'], ['−2 − √3', -2 - Math.sqrt(3), MINUS + '2 − √3'], ['−2 + √3', -2 + Math.sqrt(3), MINUS + '2 + √3']].map(([, v, h]) => valOpt(h, v));
gen('T3F-6-6',
  () => {   // 75°，15°，105° などの値
    const d = pick([15, 75, 105, 165, 195, 255]), fn = pick(['sin', 'cos', 'tan']), v = TRIG[fn](d2r(d));
    const right = ADD_V.find(o => near(o.val, v)); if (!right) return null;
    const split = { 15: '45° − 30°', 75: '45° + 30°', 105: '60° + 45°', 165: '120° + 45°', 195: '150° + 45°', 255: '210° + 45°' }[d];
    return chooseVal(`${fn} ${d}° の値はどれですか。`, right, ADD_V.filter(o => o !== right), v,
      { idea: '知っている角の和や差に分けて、加法定理を使う。', hint: `${d}° = ${split} と考えよう。`,
        steps: [`${d}° = ${split}`, fn === 'sin' ? 'sin(α ± β) = sin α cos β ± cos α sin β' : fn === 'cos' ? 'cos(α ± β) = cos α cos β ∓ sin α sin β' : 'tan(α ± β) = (tan α ± tan β)/(1 ∓ tan α tan β)', `${fn} ${d}° = ${right.html}`] });
  },
  () => {   // sin α，cos β から sin(α ± β) など
    const T = TRIPLES.filter(t => t[2] <= 17), [p1, q1, r1] = pick(T), [p2, q2, r2] = pick(T);
    const sa = F_(p1, r1), ca = F_(q1, r1), sb = F_(p2, r2), cb = F_(q2, r2), fn = pick(['sin', 'cos']), sg = pick([1, -1]);
    const ans = fn === 'sin' ? (sg > 0 ? sa.mul(cb).add(ca.mul(sb)) : sa.mul(cb).sub(ca.mul(sb))) : (sg > 0 ? ca.mul(cb).sub(sa.mul(sb)) : ca.mul(cb).add(sa.mul(sb)));
    return qNum(`α，β は鋭角で、sin α = ${fh(sa)}，cos β = ${fh(cb)} のとき、${fn}(α ${sg > 0 ? '+' : '−'} β) の値を求めなさい。`, ans,
      { idea: 'まず cos α と sin β を求め（鋭角なので正）、加法定理に入れる。', hint: `cos α = ${fh(ca)}，sin β = ${fh(sb)}。${fn === 'sin' ? 'sin(α ± β) = sin α cos β ± cos α sin β' : 'cos(α ± β) = cos α cos β ∓ sin α sin β'}。`,
        steps: [`cos α = ${fh(ca)}，sin β = ${fh(sb)}`, fn === 'sin' ? `${fh(sa)}·${fh(cb)} ${sg > 0 ? '+' : '−'} ${fh(ca)}·${fh(sb)}` : `${fh(ca)}·${fh(cb)} ${sg > 0 ? '−' : '+'} ${fh(sa)}·${fh(sb)}`, `= ${fh(ans)}`],
        verify: v => { const a = Math.asin(sa.toNumber()), b = Math.acos(cb.toNumber()); return near(v.toNumber(), TRIG[fn](a + sg * b)); } });
  },
  () => {   // tan(α + β)
    const [ta, tb] = pick([[F_(1, 2), F_(1, 3)], [F_(2), F_(3)], [F_(1, 3), F_(1, 4)], [F_(1, 2), F_(1, 5)], [F_(3), F_(1, 2)], [F_(2, 3), F_(1, 5)], [F_(1, 4), F_(3, 5)]]);
    const ans = ta.add(tb).div(F_(1).sub(ta.mul(tb)));
    return qNum(`tan α = ${fh(ta)}，tan β = ${fh(tb)} のとき、tan(α + β) の値を求めなさい。`, ans,
      { idea: 'tan(α + β) = (tan α + tan β)/(1 − tan α tan β)。', hint: `分子は ${fh(ta)} + ${fh(tb)}、分母は 1 − ${fh(ta)}·${fh(tb)}。`,
        steps: [`分子：${fh(ta)} + ${fh(tb)} = ${fh(ta.add(tb))}`, `分母：1 − ${fh(ta)}·${fh(tb)} = ${fh(F_(1).sub(ta.mul(tb)))}`, `tan(α + β) = ${fh(ta.add(tb))} ÷ ${fh(F_(1).sub(ta.mul(tb)))} = ${fh(ans)}`],
        verify: v => near(v.toNumber(), Math.tan(Math.atan(ta.toNumber()) + Math.atan(tb.toNumber()))) });
  });

gen('T3F-6-7',
  () => {   // 2倍角
    const [p, q, r] = pick(TRIPLES.filter(t => t[2] <= 5).concat([[4, 3, 5]])), s = F_(p, r), c = F_(q, r);
    return qMulti(`α は鋭角で sin α = ${fh(s)} のとき、sin 2α と cos 2α の値を求めなさい。`, [{ label: 'sin 2α', answer: F_(2).mul(s).mul(c) }, { label: 'cos 2α', answer: F_(1).sub(F_(2).mul(s).mul(s)) }],
      { idea: 'sin 2α = 2 sin α cos α，cos 2α = 1 − 2sin²α（= 2cos²α − 1 = cos²α − sin²α）。', hint: `cos α = ${fh(c)} を先に求めよう。`,
        steps: [`cos α = ${fh(c)}`, `sin 2α = 2·${fh(s)}·${fh(c)} = ${fh(F_(2).mul(s).mul(c))}`, `cos 2α = 1 − 2·${fh(s.mul(s))} = ${fh(F_(1).sub(F_(2).mul(s).mul(s)))}`],
        verify: ([A, B]) => { const a = Math.asin(s.toNumber()); return near(A.toNumber(), Math.sin(2 * a)) && near(B.toNumber(), Math.cos(2 * a)); } });
  },
  () => {   // 半角
    const c = pick([F_(1, 3), F_(1, 4), F_(-1, 3), F_(3, 5), F_(-3, 5), F_(1, 9), F_(7, 25), F_(-7, 25)]), fn = pick(['sin', 'cos']);
    const ans = fn === 'sin' ? F_(1).sub(c).div(F_(2)) : F_(1).add(c).div(F_(2));
    return qNum(`cos α = ${fh(c)} のとき、${fn}<sup>2</sup>${fracHTML('α', 2)} の値を求めなさい。`, ans,
      { idea: `半角の公式 sin²(α/2) = (1 − cos α)/2，cos²(α/2) = (1 + cos α)/2。`, hint: `${fn}<sup>2</sup>${fracHTML('α', 2)} = ${fracHTML(`1 ${fn === 'sin' ? '−' : '+'} cos α`, 2)}`,
        steps: [`(1 ${fn === 'sin' ? '−' : '+'} (${fh(c)})) ÷ 2 = ${fh(ans)}`],
        verify: v => { const a = Math.acos(c.toNumber()); return near(v.toNumber(), TRIG[fn](a / 2) ** 2); } });
  },
  () => {   // 合成
    const [a, b, R, d] = pick([[1, 1, '√2', 45], [Math.sqrt(3), 1, '2', 30], [1, Math.sqrt(3), '2', 60], [1, -1, '√2', -45], [-1, Math.sqrt(3), '2', 120], [Math.sqrt(3), -1, '2', -30], [1, -Math.sqrt(3), '2', -60]]);
    const aH = near(a, 1) ? '' : near(a, -1) ? MINUS : near(a, Math.sqrt(3)) ? '√3 ' : '', bAbs = Math.abs(b), bH = near(bAbs, 1) ? '' : '√3 ';
    const stem = `${aH}sin θ ${b < 0 ? '−' : '+'} ${bH}cos θ`;
    const f = t => a * Math.sin(t) + b * Math.cos(t), Rv = Math.hypot(a, b);
    const ph = dd => dd === 0 ? 'θ' : `θ ${dd < 0 ? '−' : '+'} ${degPi(Math.abs(dd))}`;
    const mk = (r, dd) => fnOpt(`${r} sin(${ph(dd)})`, t => (r === '2' ? 2 : r === '√2' ? Math.SQRT2 : 1) * Math.sin(t + d2r(dd)));
    const right = mk(R, d), wr = [mk(R, -d), mk(R, 90 - d), mk(R === '2' ? '√2' : '2', d), mk(R, d + 180), mk(R === '2' ? '√3' : '√2', 90 - d)];
    return chooseFn(`${stem} を r sin(θ + α) の形にしたものはどれですか。（r &gt; 0，−π &lt; α ≦ π）`, right, wr, f, [0.2, 0.9, 1.7, 3.1, 5],
      { idea: 'a sin θ + b cos θ = r sin(θ + α)，r = √(a² + b²)，点 (a, b) の角が α。', hint: `点 (${near(a, Math.sqrt(3)) ? '√3' : near(a, -1) ? '−1' : 1}, ${near(b, Math.sqrt(3)) ? '√3' : near(b, -Math.sqrt(3)) ? '−√3' : b}) を座標平面にとり、原点からの距離と角を読もう。`,
        steps: [`r = ${R}`, `cos α = ${tvOf(a / Rv).html}，sin α = ${tvOf(b / Rv).html} より α = ${d < 0 ? MINUS : ''}${degPi(Math.abs(d))}`, right.html] });
  },
  () => {   // 合成で最大値
    const [p, q, r] = pick(TRIPLES.filter(t => t[2] <= 25)), sa = pick([1, -1]), sb = pick([1, -1]), a = sa * p, b = sb * q;
    return qMulti(`y = ${lcH([[a, 'sin θ'], [b, 'cos θ']])} の最大値と最小値を求めなさい。`, [{ label: '最大値', answer: F_(r) }, { label: '最小値', answer: F_(-r) }],
      { idea: '合成すると y = r sin(θ + α)，r = √(a² + b²)。sin は −1 から 1。', hint: `r = √(${p}<sup>2</sup> + ${q}<sup>2</sup>) を計算しよう。`,
        steps: [`r = √(${p * p} + ${q * q}) = ${r}`, `y = ${r} sin(θ + α) より 最大値 ${r}，最小値 ${MINUS}${r}`],
        verify: ([M, m]) => { let mx = -1e9, mn = 1e9; for (let i = 0; i < 4000; i++) { const t = i * Math.PI / 2000, y = a * Math.sin(t) + b * Math.cos(t); mx = Math.max(mx, y); mn = Math.min(mn, y); } const Mv = M.toNumber(); return Mv > 0 && M.mul(M).eq(F_(a * a + b * b)) && m.eq(M.neg()) && mx <= Mv + 1e-9 && mx > Mv - 1e-3 && mn >= -Mv - 1e-9; } });
  });

// ======== 体系数学3 論理・確率編 第1章 集合と論証 ========
const setH = arr => arr.length ? `{${[...arr].sort((a, b) => a - b).join(', ')}}` : '∅';
const setOpt = arr => { const s = [...new Set(arr)].sort((a, b) => a - b); return { html: setH(s), key: 'S' + s.join(','), set: s }; };
const sameSet = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
function chooseSet(stem, right, wrongs, truth, o = {}) {
  const t = [...new Set(truth)].sort((a, b) => a - b);
  return qChoice(stem, right, wrongs.filter(w => w && !sameSet(w.set, t)), Object.assign({}, o, { verifyOpt: w => sameSet(w.set, t) }));
}
const rng = n => Array.from({ length: n }, (_, i) => i + 1);

gen('T3L-1-1',
  () => {   // 共通部分・和集合・補集合
    const N = pick([10, 12, 15]), a = pick([2, 3]), b = pick([3, 4, 5].filter(x => x !== a)), U = rng(N);
    const A = U.filter(x => x % a === 0), B = U.filter(x => x % b === 0), notA = U.filter(x => !A.includes(x)), notB = U.filter(x => !B.includes(x));
    const ops = [['A ∩ B', A.filter(x => B.includes(x))], ['A ∪ B', [...A, ...B]], ['<span style="text-decoration:overline">A</span> ∩ B', B.filter(x => notA.includes(x))], ['A ∩ <span style="text-decoration:overline">B</span>', A.filter(x => notB.includes(x))], ['<span style="text-decoration:overline">A ∪ B</span>', U.filter(x => !A.includes(x) && !B.includes(x))]];
    const k = ri(0, ops.length - 1), [name, val] = ops[k];
    const wr = ops.filter((_, i) => i !== k).map(o => setOpt(o[1])).concat([setOpt(A), setOpt(B)]);
    // 検算は要素ごとに条件を調べなおす
    const truth = U.filter(x => { const inA = x % a === 0, inB = x % b === 0; return [inA && inB, inA || inB, !inA && inB, inA && !inB, !(inA || inB)][k]; });
    return chooseSet(`全体集合 U = {1, 2, …, ${N}} の部分集合 A = {${a} の倍数}，B = {${b} の倍数} について、${name} はどれですか。`, setOpt(val), wr, truth,
      { idea: 'A ∩ B は両方に入る要素、A ∪ B は少なくとも一方に入る要素、A の上の線（補集合）は U の中で A に入らない要素。', hint: `A = ${setH(A)}，B = ${setH(B)} を先に書き出そう。`,
        steps: [`A = ${setH(A)}`, `B = ${setH(B)}`, `${name} = ${setOpt(val).html}`] });
  },
  () => {   // 数直線の範囲の集合
    const a = ri(-5, 1), b = ri(a + 2, 6), c = ri(a + 1, b - 1), d = ri(b + 1, 8);
    const inA = x => a < x && x <= b, inB = x => c <= x && x < d, cap = pick([true, false]);
    const truth = x => cap ? inA(x) && inB(x) : inA(x) || inB(x);
    const iv = (l, lc, r, rc) => ivOpt(`{${X} | ${nstr(l)} ${lc ? '≦' : '&lt;'} ${X} ${rc ? '≦' : '&lt;'} ${nstr(r)}}`, x => (lc ? x >= l : x > l) && (rc ? x <= r : x < r));
    const right = cap ? iv(c, true, b, true) : iv(a, false, d, false);
    const wr = [iv(c, false, b, false), iv(a, false, d, true), iv(c, true, b, false), iv(a, true, d, false), iv(a, false, c, true), iv(b, false, d, false), cap ? iv(a, false, d, false) : iv(c, true, b, true)];
    return chooseIv(`A = {${X} | ${nstr(a)} &lt; ${X} ≦ ${b}}，B = {${X} | ${nstr(c)} ≦ ${X} &lt; ${d}} のとき、A ${cap ? '∩' : '∪'} B はどれですか。`, right, wr, truth, GRID(-8, 10, 0.5),
      { idea: '数直線に A と B をかき、重なる部分（∩）か、どちらかに入る部分（∪）を読む。端の点が入るか（≦）入らないか（&lt;）に気をつける。', hint: '数直線に2つの範囲をかいてみよう。端の点が ● か ○ かに注意。',
        steps: [`A：${nstr(a)} &lt; ${X} ≦ ${b}，B：${nstr(c)} ≦ ${X} &lt; ${d}`, right.html] });
  });

const NS = ['必要十分条件である', '必要条件であるが十分条件ではない', '十分条件であるが必要条件ではない', '必要条件でも十分条件でもない'];
const G1 = GRID(-10, 10, 0.25), G2 = (() => { const a = []; for (let x = -4; x <= 4; x += 0.5) for (let y = -4; y <= 4; y += 0.5) a.push([x, y]); return a; })();
/** p ⇒ q，q ⇒ p を試し点で調べる */
const implies = (p, q, pts) => pts.every(t => !p(t) || q(t));
function nsKind(p, q, pts) { const pq = implies(p, q, pts), qp = implies(q, p, pts); return pq && qp ? 0 : qp ? 1 : pq ? 2 : 3; }   // p は q であるための…
function condPair() {
  const a = ri(1, 5), b = ri(-3, a - 1);
  const T = [
    () => [[`${X} &gt; ${a}`, x => x > a], [`${X} &gt; ${nstr(b)}`, x => x > b], G1],
    () => [[`${X} = ${a}`, x => x === a], [`${sup(X, 2)} = ${a * a}`, x => near(x * x, a * a)], G1],
    () => [[`${X} ≧ ${a}`, x => x >= a], [`${sup(X, 2)} ≧ ${a * a}`, x => x * x >= a * a], G1],
    () => [[`${sup(X, 2)} &lt; ${a * a}`, x => x * x < a * a], [`${MINUS}${a} &lt; ${X} &lt; ${a}`, x => -a < x && x < a], G1],
    () => [[`<i>xy</i> = 0`, ([x, y]) => x * y === 0], [`${X} = 0`, ([x]) => x === 0], G2],
    () => [[`${sup(X, 2)} + ${sup('<i>y</i>', 2)} = 0`, ([x, y]) => x * x + y * y === 0], [`${X} = <i>y</i> = 0`, ([x, y]) => x === 0 && y === 0], G2],
    () => [[`${X} &gt; 1 かつ <i>y</i> &gt; 1`, ([x, y]) => x > 1 && y > 1], [`${X} + <i>y</i> &gt; 2`, ([x, y]) => x + y > 2], G2],
    () => [[`${X} &gt; ${nstr(b)}`, x => x > b], [`${X} &lt; ${a}`, x => x < a], G1],
    () => [[`<i>xy</i> &gt; 0`, ([x, y]) => x * y > 0], [`${X} &gt; 0 かつ <i>y</i> &gt; 0`, ([x, y]) => x > 0 && y > 0], G2],
  ];
  let [p, q, pts] = pick(T)(); if (Math.random() < 0.5) [p, q] = [q, p];
  return { p, q, pts };
}
const NEG = [
  () => { const a = ri(-3, 4), b = ri(-3, 4); const orig = ([x, y]) => x > a && y <= b;
    return { html: `${X} &gt; ${nstr(a)} かつ <i>y</i> ≦ ${nstr(b)}`, orig, opts: [[`${X} ≦ ${nstr(a)} または <i>y</i> &gt; ${nstr(b)}`, ([x, y]) => x <= a || y > b], [`${X} ≦ ${nstr(a)} かつ <i>y</i> &gt; ${nstr(b)}`, ([x, y]) => x <= a && y > b], [`${X} &lt; ${nstr(a)} または <i>y</i> ≧ ${nstr(b)}`, ([x, y]) => x < a || y >= b], [`${X} ≦ ${nstr(a)} または <i>y</i> ≦ ${nstr(b)}`, ([x, y]) => x <= a || y <= b], [`${X} &lt; ${nstr(a)} かつ <i>y</i> ≧ ${nstr(b)}`, ([x, y]) => x < a && y >= b]] }; },
  () => { const a = ri(-3, 4), b = ri(-3, 4); const orig = ([x, y]) => x === a || y === b;
    return { html: `${X} = ${nstr(a)} または <i>y</i> = ${nstr(b)}`, orig, opts: [[`${X} ≠ ${nstr(a)} かつ <i>y</i> ≠ ${nstr(b)}`, ([x, y]) => x !== a && y !== b], [`${X} ≠ ${nstr(a)} または <i>y</i> ≠ ${nstr(b)}`, ([x, y]) => x !== a || y !== b], [`${X} = ${nstr(a)} かつ <i>y</i> = ${nstr(b)}`, ([x, y]) => x === a && y === b], [`${X} ≠ ${nstr(a)} かつ <i>y</i> = ${nstr(b)}`, ([x, y]) => x !== a && y === b]] }; },
  () => { const a = ri(-4, 0), b = ri(1, 5); const orig = x => a <= x && x < b;
    return { html: `${nstr(a)} ≦ ${X} &lt; ${b}`, orig, one: true, opts: [[`${X} &lt; ${nstr(a)} または ${X} ≧ ${b}`, x => x < a || x >= b], [`${X} ≦ ${nstr(a)} または ${X} &gt; ${b}`, x => x <= a || x > b], [`${X} &lt; ${nstr(a)} かつ ${X} ≧ ${b}`, x => x < a && x >= b], [`${nstr(a)} &gt; ${X} ≧ ${b}`, x => a > x && x >= b], [`${X} &lt; ${nstr(a)} または ${X} &gt; ${b}`, x => x < a || x > b]] }; },
];
gen('T3L-1-2',
  () => {   // 必要条件・十分条件
    const { p, q, pts } = condPair(), k = nsKind(p[1], q[1], pts);
    const opts = NS.map((s, i) => Object.assign(txtOpt(s), { i }));
    return qChoice(`${p[0]} は、${q[0]} であるための何ですか。`, opts[k], opts.filter((_, i) => i !== k),
      { idea: '「p ⇒ q」が真なら p は q であるための十分条件、q は p であるための必要条件。両方真なら必要十分条件。', hint: `「${p[0]} ならば ${q[0]}」と「${q[0]} ならば ${p[0]}」が、それぞれ真か偽か調べよう。偽なら反例がある。`,
        steps: [`${p[0]} ⇒ ${q[0]}：${implies(p[1], q[1], pts) ? '真' : '偽'}`, `${q[0]} ⇒ ${p[0]}：${implies(q[1], p[1], pts) ? '真' : '偽'}`, `よって ${NS[k]}`],
        verifyOpt: o => o.i === nsKind(p[1], q[1], pts) });
  },
  () => {   // 否定
    const c = pick(NEG)(), pts = c.one ? G1 : G2.concat(G2.map(([x, y]) => [Math.round(x), Math.round(y)]));
    const truth = t => !c.orig(t), opts = c.opts.map(([h, f]) => ivOpt(h, f));
    const right = opts.find(o => pts.every(t => !!o.pred(t) === truth(t)));
    return chooseIv(`条件「${c.html}」の否定はどれですか。`, right, opts.filter(o => o !== right), truth, pts,
      { idea: 'ド・モルガンの法則：「p かつ q」の否定は「p でない または q でない」、「p または q」の否定は「p でない かつ q でない」。&gt; の否定は ≦。', hint: '「かつ」と「または」が入れ替わり、それぞれの条件が否定になる。',
        steps: [`「${c.html}」の否定`, right.html] });
  });

/** 命題の材料：前提 P，結論 Q と、その否定 */
function propBase() {
  const a = ri(1, 6), b = ri(-3, a - 1);
  return pick([
    { P: [`${X} = ${a}`, x => x === a], nP: [`${X} ≠ ${a}`, x => x !== a], Q: [`${sup(X, 2)} = ${a * a}`, x => near(x * x, a * a)], nQ: [`${sup(X, 2)} ≠ ${a * a}`, x => !near(x * x, a * a)] },
    { P: [`${X} &gt; ${a}`, x => x > a], nP: [`${X} ≦ ${a}`, x => x <= a], Q: [`${X} &gt; ${nstr(b)}`, x => x > b], nQ: [`${X} ≦ ${nstr(b)}`, x => x <= b] },
    { P: [`${X} ≧ ${a}`, x => x >= a], nP: [`${X} &lt; ${a}`, x => x < a], Q: [`${sup(X, 2)} ≧ ${a * a}`, x => x * x >= a * a], nQ: [`${sup(X, 2)} &lt; ${a * a}`, x => x * x < a * a] },
  ]);
}
const stOpt = (pr, co) => ({ html: `${pr[0]} ならば ${co[0]}`, key: 'T' + pr[0] + '|' + co[0], pr: pr[1], co: co[1] });
const COUNTER = [
  () => { const a = ri(1, 6); return { html: `${sup(X, 2)} = ${a * a} ならば ${X} = ${a}`, P: x => x * x === a * a, Q: x => x === a, right: -a, cand: [a, 0, a * a, -a * a, 2 * a, -1] }; },
  () => { const a = ri(1, 4); return { html: `${sup(X, 2)} &gt; ${a * a} ならば ${X} &gt; ${a}`, P: x => x * x > a * a, Q: x => x > a, right: -a - ri(1, 3), cand: [a + 1, -a, a, 0, a + 2, -a + 1] }; },
  () => { const a = ri(-2, 3), b = a + ri(2, 4); return { html: `${X} &gt; ${nstr(a)} ならば ${X} &gt; ${nstr(b)}`, P: x => x > a, Q: x => x > b, right: ri(a + 1, b), cand: [a, a - 1, b + 1, b + 3, a - 3] }; },
  () => { return { html: `${X} が素数ならば ${X} は奇数`, P: x => x > 1 && [...Array(Math.max(0, x - 2))].every((_, i) => x % (i + 2) !== 0), Q: x => Math.abs(x % 2) === 1, right: 2, cand: [3, 5, 7, 9, 1, 11] }; },
  () => { return { html: `${X} が4の約数ならば ${X} は偶数（${X} は自然数）`, P: x => x > 0 && 4 % x === 0, Q: x => x % 2 === 0, right: 1, cand: [2, 4, 6, 8, 3] }; },
];
gen('T3L-1-3',
  () => {   // 逆・裏・対偶
    const B = propBase(), kind = pick(['逆', '裏', '対偶']);
    const forms = { もと: stOpt(B.P, B.Q), 逆: stOpt(B.Q, B.P), 裏: stOpt(B.nP, B.nQ), 対偶: stOpt(B.nQ, B.nP) };
    const exp = { 逆: [B.Q[1], B.P[1]], 裏: [B.nP[1], B.nQ[1]], 対偶: [B.nQ[1], B.nP[1]] }[kind];
    const extra = stOpt(B.nP, B.Q);
    return qChoice(`命題「${B.P[0]} ならば ${B.Q[0]}」の${kind}はどれですか。`, forms[kind], [...Object.entries(forms).filter(([k]) => k !== kind).map(e => e[1]), extra],
      { idea: '「p ⇒ q」の逆は「q ⇒ p」、裏は「p でない ⇒ q でない」、対偶は「q でない ⇒ p でない」。対偶はもとの命題と真偽が一致する。', hint: kind === '逆' ? '前と後ろを入れ替える。' : kind === '裏' ? '前と後ろをそれぞれ否定する（入れ替えない）。' : '入れ替えて、さらに両方を否定する。',
        steps: [`${kind}：${forms[kind].html}`],
        verifyOpt: o => G1.every(t => !!o.pr(t) === !!exp[0](t) && !!o.co(t) === !!exp[1](t)) });
  },
  () => {   // 反例
    const c = pick(COUNTER)(), ws = shuffle(c.cand.filter(v => !(c.P(v) && !c.Q(v)))).slice(0, 3);
    const o = v => ({ html: `${X} = ${nstr(v)}`, key: 'N' + v, v });
    return qChoice(`命題「${c.html}」は偽です。反例はどれですか。`, o(c.right), ws.map(o),
      { idea: '反例は「仮定は満たすのに、結論は満たさない」例。1つあれば命題は偽。', hint: 'それぞれの数で、「ならば」の前は成り立つか、後ろは成り立たないかを調べよう。',
        steps: [`${X} = ${nstr(c.right)} は仮定を満たすが、結論を満たさない`], verifyOpt: w => c.P(w.v) && !c.Q(w.v) });
  });

gen('T3L-1-4',
  () => {   // a の倍数または b の倍数の個数
    const N = ri(5, 20) * 10, a = pick([2, 3, 4, 5]), b = pick([3, 5, 6, 7].filter(x => x !== a && x % a !== 0)), kind = pick(['または', 'どちらでもない', 'かつ']);
    const L = lcm(a, b), nA = Math.floor(N / a), nB = Math.floor(N / b), nAB = Math.floor(N / L);
    const ans = kind === 'または' ? nA + nB - nAB : kind === 'かつ' ? nAB : N - (nA + nB - nAB);
    const q = kind === 'または' ? `${a} の倍数または ${b} の倍数` : kind === 'かつ' ? `${a} の倍数でも ${b} の倍数でもある数` : `${a} の倍数でも ${b} の倍数でもない数`;
    return qNum(`1 から ${N} までの整数のうち、${q}は何個ありますか。`, F_(ans),
      { post: ' 個', idea: 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B)。A ∩ B は最小公倍数の倍数。', hint: `${a} の倍数は ${nA} 個、${b} の倍数は ${nB} 個。両方の倍数は ${L} の倍数。`,
        steps: [`n(A) = ${nA}，n(B) = ${nB}，n(A ∩ B) = ${nAB}（${L} の倍数）`, kind === 'かつ' ? `${nAB} 個` : `n(A ∪ B) = ${nA} + ${nB} − ${nAB} = ${nA + nB - nAB}`, ...(kind === 'どちらでもない' ? [`${N} − ${nA + nB - nAB} = ${ans}`] : [])],
        verify: v => { let c = 0; for (let x = 1; x <= N; x++) { const A = x % a === 0, B = x % b === 0; if (kind === 'または' ? A || B : kind === 'かつ' ? A && B : !A && !B) c++; } return v.eq(F_(c)); } });
  },
  () => {   // アンケート
    const U = ri(30, 50), nA = ri(10, U - 10), nB = ri(8, U - 12), lo = Math.max(0, nA + nB - U), nAB = ri(Math.max(lo, 2), Math.min(nA, nB) - 1);
    const which = pick(['少なくとも一方', 'どちらも'.length ? 'どちらでもない' : '', '一方だけ']);
    const ans = which === '少なくとも一方' ? nA + nB - nAB : which === 'どちらでもない' ? U - (nA + nB - nAB) : nA + nB - 2 * nAB;
    const thing = pick([['犬', 'ねこ', '好き'], ['数学', '英語', 'が得意'], ['電車', 'バス', 'を使う']]);
    const t1 = thing[2] === '好き' ? `${thing[0]}が好きな人` : `${thing[0]}${thing[2]}人`, t2 = thing[2] === '好き' ? `${thing[1]}が好きな人` : `${thing[1]}${thing[2]}人`;
    return qNum(`${U} 人のクラスで調べると、${t1}が ${nA} 人、${t2}が ${nB} 人、両方の人が ${nAB} 人でした。${which === '少なくとも一方' ? 'どちらか少なくとも一方にあてはまる人' : which === 'どちらでもない' ? 'どちらにもあてはまらない人' : 'どちらか一方だけにあてはまる人'}は何人ですか。`, F_(ans),
      { post: ' 人', idea: 'ベン図をかく。n(A ∪ B) = n(A) + n(B) − n(A ∩ B)。', hint: '2つの円が重なったベン図をかき、重なりに両方の人数を書きこもう。',
        steps: [`少なくとも一方：${nA} + ${nB} − ${nAB} = ${nA + nB - nAB}`, ...(which === 'どちらでもない' ? [`${U} − ${nA + nB - nAB} = ${ans}`] : which === '一方だけ' ? [`${nA + nB - nAB} − ${nAB} = ${ans}`] : [])],
        verify: v => { const people = []; for (let i = 0; i < U; i++) people.push([i < nA, i < nAB || (i >= nA && i < nA + nB - nAB)]); const c = people.filter(([A, B]) => which === '少なくとも一方' ? A || B : which === 'どちらでもない' ? !A && !B : A !== B).length; return people.filter(p => p[1]).length === nB && v.eq(F_(c)); } });
  });

// ======== 体系数学3 論理・確率編 第2章 場合の数と確率 ========
const cnt = (arr, f) => arr.reduce((s, x) => s + (f(x) ? 1 : 0), 0);
const dice2 = prodAll([D6, D6]), dice3 = prodAll([D6, D6, D6]);
const nPr = (n, r) => fact(n) / fact(n - r);
const CH = (n, r) => `<sub>${n}</sub>C<sub>${r}</sub>`, PH = (n, r) => `<sub>${n}</sub>P<sub>${r}</sub>`;
/** 重みつきの全事象（[[値], 重み Fr]）で確率を数えなおす */
function wsum(list, f) { return list.reduce((s, [v, w]) => f(v) ? s.add(w) : s, F_(0)); }
function bern(n, p) { return prodAll(Array.from({ length: n }, () => [1, 0])).map(seq => [seq, seq.reduce((w, b) => w.mul(b ? p : F_(1).sub(p)), F_(1))]); }

gen('T3L-2-1',
  () => {   // 2個のさいころ
    const kind = pick(['和', '和が倍数', '積']);
    if (kind === '和') { const s = ri(3, 11), n = cnt(dice2, ([a, b]) => a + b === s);
      return qNum(`大小2個のさいころを投げるとき、目の和が ${s} になる場合は何通りありますか。`, F_(n), { post: ' 通り', idea: '大小を区別して、(大, 小) の組を表に書き出す。', hint: `大の目が 1 のとき小は ${s - 1}、… と順に調べよう（小が 1〜6 におさまるものだけ）。`,
        steps: [`(大, 小) = ${dice2.filter(([a, b]) => a + b === s).map(([a, b]) => `(${a}, ${b})`).join('，')}`, `${n} 通り`], verify: v => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === s) c++; return v.eq(F_(c)); } }); }
    if (kind === '和が倍数') { const m = pick([3, 4, 5]), n = cnt(dice2, ([a, b]) => (a + b) % m === 0);
      return qNum(`大小2個のさいころを投げるとき、目の和が ${m} の倍数になる場合は何通りありますか。`, F_(n), { post: ' 通り', idea: '和が ' + m + ' の倍数になるのは、和が ' + [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(s => s % m === 0).join('，') + ' のとき。それぞれの場合を数えて足す（和の法則）。', hint: `和が ${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(s => s % m === 0).join('，')} になる場合をそれぞれ数えよう。`,
        steps: [[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(s => s % m === 0).map(s => `和 ${s}：${cnt(dice2, ([a, b]) => a + b === s)} 通り`).join('，'), `合計 ${n} 通り`], verify: v => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if ((a + b) % m === 0) c++; return v.eq(F_(c)); } }); }
    const odd = pick([true, false]), n = cnt(dice2, ([a, b]) => (a * b) % 2 === (odd ? 1 : 0));
    return qNum(`大小2個のさいころを投げるとき、目の積が${odd ? '奇数' : '偶数'}になる場合は何通りありますか。`, F_(n), { post: ' 通り', idea: '積が奇数になるのは、両方とも奇数のときだけ。偶数はその残り。', hint: `両方奇数は 3 × 3 = 9 通り。${odd ? '' : '全部で 36 通り。'}`,
      steps: [`積が奇数：3 × 3 = 9 通り`, ...(odd ? [] : [`積が偶数：36 − 9 = 27 通り`])], verify: v => v.eq(F_(cnt(prodAll([D6, D6]), ([a, b]) => (a * b) % 2 === (odd ? 1 : 0)))) });
  },
  () => {   // 約数の個数
    const a = ri(1, 4), b = ri(0, 3), c = ri(0, 2), N = 2 ** a * 3 ** b * 5 ** c; if (N > 2000 || N < 12) return null;
    const fac = [[2, a], [3, b], [5, c]].filter(t => t[1]).map(([p, k]) => k === 1 ? p : sup(p, k)).join(' × ');
    return qNum(`${N} の正の約数は何個ありますか。`, F_((a + 1) * (b + 1) * (c + 1)), { post: ' 個', idea: 'N = p<sup>a</sup> × q<sup>b</sup> × … なら、約数の個数は (a + 1)(b + 1)…（積の法則）。', hint: `${N} を素因数分解すると ${fac}。`,
      steps: [`${N} = ${fac}`, `(${[a, b, c].filter((k, i) => [a, b, c][i]).map(k => k + ' + 1').join(')(')}) = ${(a + 1) * (b + 1) * (c + 1)}`], verify: v => { let k = 0; for (let d = 1; d <= N; d++) if (N % d === 0) k++; return v.eq(F_(k)); } });
  },
  () => {   // 硬貨で払える金額
    const x = ri(1, 3), y = ri(1, 2), z = ri(1, 4), amts = new Set();
    for (let i = 0; i <= x; i++) for (let j = 0; j <= y; j++) for (let k = 0; k <= z; k++) if (i + j + k) amts.add(100 * i + 50 * j + 10 * k);
    return qNum(`100円玉 ${x} 枚、50円玉 ${y} 枚、10円玉 ${z} 枚の一部または全部を使って、ちょうど支払える金額は何通りありますか。（0円は含めない）`, F_(amts.size), { post: ' 通り', idea: '硬貨の枚数の組を数える（積の法則）。ただし 50円玉2枚と100円玉1枚のように、同じ金額になる組に気をつける。', hint: y >= 2 ? '50円玉2枚は100円玉1枚と同じ金額。50円玉2枚を100円玉にかえて考えよう。' : `各硬貨を何枚使うかの組は (${x} + 1)(${y} + 1)(${z} + 1) 通り。0円を1つ引く。`,
      steps: y >= 2 ? [`50円玉2枚を100円玉1枚とみなすと、100円玉 ${x + 1} 枚・50円玉 1 枚・10円玉 ${z} 枚`, `(${x + 1} + 1)(1 + 1)(${z} + 1) − 1 = ${amts.size}`] : [`(${x} + 1)(${y} + 1)(${z} + 1) − 1 = ${amts.size}`],
      verify: v => { const s = new Set(); prodAll([rng(x + 1).map(t => t - 1), rng(y + 1).map(t => t - 1), rng(z + 1).map(t => t - 1)]).forEach(([i, j, k]) => { if (i + j + k > 0) s.add(100 * i + 50 * j + 10 * k); }); return v.eq(F_(s.size)); } });
  });

gen('T3L-2-2',
  () => {   // nPr
    const n = ri(4, 7), r = ri(2, Math.min(4, n)), who = pick(['人を選んで一列に並べる', '人を選んで、委員長・副委員長…の順に役を決める']);
    return qNum(`${n} 人から ${r} ${who}方法は何通りありますか。${who.includes('役') ? `（役は ${r} 種類）` : ''}`, F_(nPr(n, r)), { post: ' 通り', idea: `異なる n 個から r 個取って並べる順列は ${PH('n', 'r')} = n(n − 1)…(n − r + 1)。`, hint: `1番目は ${n} 通り、2番目は ${n - 1} 通り、…と考えよう。`,
      steps: [`${PH(n, r)} = ${Array.from({ length: r }, (_, i) => n - i).join(' × ')} = ${nPr(n, r)}`], verify: v => v.eq(F_(perms(rng(n), r).length)) });
  },
  () => {   // 数字のカードで整数
    const k = ri(4, 6), digs = Array.from({ length: k + 1 }, (_, i) => i), len = pick([3, 3, 4]), even = pick([false, true]);
    const all = perms(digs, len).filter(p => p[0] !== 0 && (!even || p[len - 1] % 2 === 0)), ans = all.length;
    const z = (k) * nPr(k, len - 1);
    return qNum(`0，1，2，…，${k} の ${k + 1} 枚のカードから ${len} 枚を並べて ${len} 桁の整数を作ります。${even ? '偶数' : '整数'}は何個できますか。`, F_(ans),
      { post: ' 個', idea: '最高位に 0 は置けない。' + (even ? '偶数は一の位が 0 か、0 以外の偶数かで場合分けする。' : '最高位を先に決める。'), hint: even ? '一の位が 0 のときと、2・4…のときに分けて数えよう。' : `最高位は 0 以外の ${k} 通り。残りの位は残りのカードから並べる。`,
        steps: even ? [`一の位が 0：${PH(k, len - 1)} = ${nPr(k, len - 1)}`, `一の位が 0 以外の偶数（${Math.floor(k / 2)} 通り）：最高位 ${k - 1} 通り × 残り ${PH(k - 1, len - 2)}`, `合計 ${ans} 個`] : [`${k} × ${PH(k, len - 1)} = ${k} × ${nPr(k, len - 1)} = ${z}`],
        verify: v => { let c = 0; const lo = 10 ** (len - 1); for (let N = lo; N < lo * 10; N++) { const s = String(N).split('').map(Number); if (new Set(s).size === len && s.every(d => d <= k) && (!even || N % 2 === 0)) c++; } return v.eq(F_(c)); } });
  },
  () => {   // 隣り合う
    const m = ri(2, 3), w = ri(2, 3), lab = [...Array(m).fill(0).map((_, i) => 'B' + i), ...Array(w).fill(0).map((_, i) => 'G' + i)];
    const kind = pick(['となり', '両端']);
    const ok = p => { if (kind === 'となり') { const idx = p.map((x, i) => x[0] === 'G' ? i : -1).filter(i => i >= 0); return idx[idx.length - 1] - idx[0] === w - 1; } return p[0][0] === 'B' && p[p.length - 1][0] === 'B'; };
    const ans = kind === 'となり' ? fact(m + 1) * fact(w) : m * (m - 1) * fact(m + w - 2);
    if (kind === '両端' && m < 2) return null;
    return qNum(`男子 ${m} 人、女子 ${w} 人が一列に並びます。${kind === 'となり' ? '女子全員が隣り合う' : '両端が男子になる'}並び方は何通りありますか。`, F_(ans),
      { post: ' 通り', idea: kind === 'となり' ? '隣り合う人たちをひとまとめにして1人とみなし、あとでまとまりの中の並び方を掛ける。' : '両端を先に決め、残りの人を間に並べる。', hint: kind === 'となり' ? `女子 ${w} 人をひとまとめにすると、${m + 1} 人の並び方。` : `両端は男子 ${m} 人から2人を並べる。`,
        steps: kind === 'となり' ? [`まとめて ${m + 1} 人：${m + 1}! = ${fact(m + 1)}`, `女子の中の並び：${w}! = ${fact(w)}`, `${fact(m + 1)} × ${fact(w)} = ${ans}`] : [`両端：${PH(m, 2)} = ${m * (m - 1)}`, `間の ${m + w - 2} 人：${m + w - 2}! = ${fact(m + w - 2)}`, `${m * (m - 1)} × ${fact(m + w - 2)} = ${ans}`],
        verify: v => v.eq(F_(perms(lab, lab.length).filter(ok).length)) });
  },
  () => {   // 円順列・重複順列
    if (Math.random() < 0.5) { const n = ri(4, 6);
      return qNum(`${n} 人が円形のテーブルの周りに座ります。座り方は何通りありますか。（回して同じになるものは同じとみなす）`, F_(fact(n - 1)), { post: ' 通り', idea: '円順列は1人を固定して、残りを並べる：(n − 1)!。', hint: `1人の席を決めてしまうと、残り ${n - 1} 人の並び方になる。`,
        steps: [`(${n} − 1)! = ${n - 1}! = ${fact(n - 1)}`], verify: v => { const seen = new Set(); for (const p of perms(rng(n), n)) { const i = p.indexOf(1); seen.add(p.slice(i).concat(p.slice(0, i)).join()); } return v.eq(F_(seen.size)); } }); }
    const k = pick([2, 3]), r = ri(3, 6), what = k === 2 ? '○か×で答える問題' : 'A，B，C の3つから1つ選んで答える問題';
    return qNum(`${what}が ${r} 問あります。答え方は全部で何通りありますか。`, F_(k ** r), { post: ' 通り', idea: '同じものを何回使ってもよい並べ方（重複順列）は n<sup>r</sup>。', hint: `1問ごとに ${k} 通り。それが ${r} 問。`,
      steps: [`${sup(k, r)} = ${k ** r}`], verify: v => v.eq(F_(prodAll(Array.from({ length: r }, () => rng(k))).length)) });
  });

gen('T3L-2-3',
  () => {   // 委員を選ぶ
    const m = ri(3, 6), w = ri(3, 5), r = ri(2, 4), kind = pick(['だけ', '少なくとも1人', '男女2人ずつ']);
    if (kind === '男女2人ずつ' && (r !== 4 || m < 2 || w < 2)) return null;
    const all = subsets(m + w, r), isW = i => i >= m;
    const ans = kind === 'だけ' ? nCr(m + w, r) : kind === '少なくとも1人' ? nCr(m + w, r) - nCr(m, r) : nCr(m, 2) * nCr(w, 2);
    return qNum(`男子 ${m} 人、女子 ${w} 人から ${r} 人の委員を選びます。${kind === 'だけ' ? '選び方' : kind === '少なくとも1人' ? '女子が少なくとも1人含まれる選び方' : '男子2人・女子2人を選ぶ選び方'}は何通りありますか。`, F_(ans),
      { post: ' 通り', idea: kind === '少なくとも1人' ? '「少なくとも1人」は、全体から「1人もいない」場合を引く。' : `順番を考えずに選ぶのは組合せ ${CH('n', 'r')}。`, hint: kind === '少なくとも1人' ? `全体 ${CH(m + w, r)} から、男子だけの ${CH(m, r)} を引こう。` : kind === '男女2人ずつ' ? `男子から2人、女子から2人を選んで掛ける。` : `${CH(m + w, r)} を計算しよう。`,
        steps: kind === 'だけ' ? [`${CH(m + w, r)} = ${ans}`] : kind === '少なくとも1人' ? [`${CH(m + w, r)} − ${CH(m, r)} = ${nCr(m + w, r)} − ${nCr(m, r)} = ${ans}`] : [`${CH(m, 2)} × ${CH(w, 2)} = ${nCr(m, 2)} × ${nCr(w, 2)} = ${ans}`],
        verify: v => v.eq(F_(all.filter(s => kind === 'だけ' ? true : kind === '少なくとも1人' ? s.some(isW) : s.filter(isW).length === 2).length)) });
  },
  () => {   // 図形の個数
    const n = ri(5, 10), kind = pick(['三角形', '対角線']);
    const ans = kind === '三角形' ? nCr(n, 3) : n * (n - 3) / 2;
    return qNum(kind === '三角形' ? `円周上に ${n} 個の点があります。このうち3点を結んでできる三角形は何個ですか。` : `${n} 角形の対角線は何本ありますか。`, F_(ans),
      { post: kind === '三角形' ? ' 個' : ' 本', idea: kind === '三角形' ? '3点を選ぶと三角形が1つ決まる（円周上の点は一直線に並ばない）。' : '2頂点を結ぶ線分のうち、辺でないものが対角線。', hint: kind === '三角形' ? `${CH(n, 3)} を計算しよう。` : `2頂点の選び方 ${CH(n, 2)} から、辺の ${n} 本を引こう。`,
        steps: kind === '三角形' ? [`${CH(n, 3)} = ${ans}`] : [`${CH(n, 2)} − ${n} = ${nCr(n, 2)} − ${n} = ${ans}`],
        verify: v => v.eq(F_(subsets(n, kind === '三角形' ? 3 : 2).filter(s => kind === '三角形' || ((s[1] - s[0]) % n !== 1 && (s[1] - s[0]) !== n - 1)).length)) });
  },
  () => {   // 最短経路・同じものを含む順列
    const a = ri(2, 5), b = ri(2, 4);
    const F = Fig({ aria: '道の図' }); for (let i = 0; i <= a; i++) F.P('v' + i, i, 0, false).P('w' + i, i, b, false).seg('v' + i, 'w' + i); for (let j = 0; j <= b; j++) F.P('h' + j, 0, j, false).P('k' + j, a, j, false).seg('h' + j, 'k' + j);
    F.P('A', 0, 0, true, 225).P('B', a, b, true, 45);
    return qNum(`図のような道があります。A から B まで遠回りせずに行く道順は何通りありますか。`, F_(nCr(a + b, a)),
      { post: ' 通り', fig: F.done(), idea: '右へ ' + a + ' 回、上へ ' + b + ' 回進む。→ と ↑ の並べ方の数（同じものを含む順列）。', hint: `→ ${a} 個と ↑ ${b} 個の並べ方。${a + b} か所から → の場所を ${a} か所選ぶと考えよう。`,
        steps: [`${CH(a + b, a)} = ${fracHTML(`${a + b}!`, `${a}! ${b}!`)} = ${nCr(a + b, a)}`], verify: v => { let c = 0; for (let m = 0; m < 1 << (a + b); m++) { let k = 0; for (let i = 0; i < a + b; i++) if (m >> i & 1) k++; if (k === a) c++; } return v.eq(F_(c)); } });
  });

gen('T3L-2-4',
  () => {   // (ax + b)^n の係数
    const n = ri(4, 7), a = pick([1, 2, 3, -1, -2]), b = pick([1, 2, -1, -3, 3]), k = ri(1, n - 1);
    const coef = nCr(n, k) * a ** k * b ** (n - k);
    return qNum(`(${a === 1 ? '' : a === -1 ? MINUS : nstr(a)}${X} ${b < 0 ? '−' : '+'} ${Math.abs(b)})<sup>${n}</sup> を展開したときの ${k === 1 ? X : sup(X, k)} の係数を求めなさい。`, F_(coef),
      { idea: `二項定理：(a + b)<sup>n</sup> の一般項は ${CH('n', 'r')} a<sup>r</sup> b<sup>n−r</sup>。`, hint: `${k === 1 ? X : sup(X, k)} がでるのは (${a === 1 ? '' : nstr(a)}${X}) を ${k} 個選ぶとき。${CH(n, k)} × (${nstr(a)})<sup>${k}</sup> × (${nstr(b)})<sup>${n - k}</sup>。`,
        steps: [`${CH(n, k)} × (${nstr(a)})<sup>${k}</sup> × (${nstr(b)})<sup>${n - k}</sup>`, `= ${nCr(n, k)} × ${nstr(a ** k)} × ${nstr(b ** (n - k))} = ${nstr(coef)}`],
        verify: v => { let p = px(1); for (let i = 0; i < n; i++) p = p.mul(px(a, b)); return v.eq(p.coef('x', k)); } });
  },
  () => {   // (x + c/x)^n の定数項
    const n = pick([4, 6, 6, 8]), c = pick([1, 2, -1, -2, 3]), k = n / 2;
    const coef = nCr(n, k) * c ** k;
    return qNum(`(${X} ${c < 0 ? '−' : '+'} ${fracHTML(Math.abs(c), X)})<sup>${n}</sup> を展開したときの定数項を求めなさい。`, F_(coef),
      { idea: '一般項の x の指数が 0 になる r を見つける。', hint: `一般項は ${CH(n, 'r')} ${X}<sup>${n}−r</sup> (${nstr(c)}/${X})<sup>r</sup>。${X} の指数は ${n} − 2r。`,
        steps: [`${n} − 2r = 0 より r = ${k}`, `${CH(n, k)} × (${nstr(c)})<sup>${k}</sup> = ${nCr(n, k)} × ${nstr(c ** k)} = ${nstr(coef)}`],
        verify: v => { let poly = { 0: 1 }; for (let i = 0; i < n; i++) { const nx = {}; for (const [e, w] of Object.entries(poly)) { nx[+e + 1] = (nx[+e + 1] || 0) + w; nx[+e - 1] = (nx[+e - 1] || 0) + w * c; } poly = nx; } return v.eq(F_(poly[0] || 0)); } });
  });

gen('T3L-2-5',
  () => {   // 2個のさいころの確率
    const kind = pick(['和', '差', '積が奇数']);
    const f = kind === '和' ? (s => ([a, b]) => a + b === s)(ri(2, 12)) : kind === '差' ? (d => ([a, b]) => Math.abs(a - b) === d)(ri(0, 4)) : ([a, b]) => (a * b) % 2 === 1;
    const s = kind === '和' ? dice2.find(f) : null, n = cnt(dice2, f), pr = F_(n, 36);
    const label = kind === '和' ? `目の和が ${dice2.find(f)[0] + dice2.find(f)[1]}` : kind === '差' ? `目の差が ${Math.abs(dice2.find(f)[0] - dice2.find(f)[1])}` : '目の積が奇数';
    return qNum(`大小2個のさいころを投げるとき、${label}になる確率を求めなさい。`, pr,
      { idea: '全部で 6 × 6 = 36 通り。どれも同じ程度に起こる。あてはまる場合を数えて 36 で割る。', hint: '(大, 小) の表をかいて、あてはまるものに印をつけよう。',
        steps: [`あてはまる場合：${n} 通り`, `${fracHTML(n, 36)} = ${fh(pr)}`], verify: v => v.eq(F_(cnt(prodAll([D6, D6]), f), 36)) });
  },
  () => {   // 硬貨
    const n = ri(3, 5), k = ri(1, n - 1), seqs = prodAll(Array.from({ length: n }, () => [1, 0]));
    return qNum(`${n} 枚の硬貨を同時に投げるとき、表がちょうど ${k} 枚出る確率を求めなさい。`, F_(nCr(n, k), 2 ** n),
      { idea: `全部で 2<sup>${n}</sup> 通り。表が出る硬貨の選び方は ${CH(n, k)} 通り。`, hint: `${CH(n, k)} ÷ ${2 ** n}。`,
        steps: [`${CH(n, k)} = ${nCr(n, k)}`, `${fracHTML(nCr(n, k), 2 ** n)} = ${fh(F_(nCr(n, k), 2 ** n))}`], verify: v => v.eq(F_(cnt(seqs, s => s.reduce((a, b) => a + b) === k), seqs.length)) });
  },
  () => {   // カード
    const N = pick([10, 12, 15, 20, 30]), a = pick([3, 4, 5, 6]), n = Math.floor(N / a);
    return qNum(`1 から ${N} までの数を1つずつ書いた ${N} 枚のカードから1枚引くとき、${a} の倍数を引く確率を求めなさい。`, F_(n, N),
      { idea: '確率 = あてはまる場合の数 ÷ すべての場合の数。', hint: `${a} の倍数は何枚ある？`, steps: [`${a} の倍数：${n} 枚`, `${fracHTML(n, N)} = ${fh(F_(n, N))}`], verify: v => v.eq(F_(cnt(rng(N), x => x % a === 0), N)) });
  });

gen('T3L-2-6',
  () => {   // 玉を2個取り出す
    const r = ri(2, 6), w = ri(2, 5), kind = pick(['同じ色', '両方赤', '異なる色']), all = subsets(r + w, 2), red = i => i < r;
    const f = s => kind === '同じ色' ? red(s[0]) === red(s[1]) : kind === '両方赤' ? red(s[0]) && red(s[1]) : red(s[0]) !== red(s[1]);
    const num = kind === '同じ色' ? nCr(r, 2) + nCr(w, 2) : kind === '両方赤' ? nCr(r, 2) : r * w, pr = F_(num, nCr(r + w, 2));
    return qNum(`赤玉 ${r} 個、白玉 ${w} 個が入った袋から、同時に2個取り出すとき、${kind === '同じ色' ? '2個が同じ色' : kind === '両方赤' ? '2個とも赤玉' : '赤玉と白玉が1個ずつ'}である確率を求めなさい。`, pr,
      { idea: `玉を区別して考える。全部で ${CH(r + w, 2)} 通り。${kind === '同じ色' ? '「2個とも赤」と「2個とも白」は同時に起こらない（排反）ので足す。' : ''}`, hint: kind === '同じ色' ? `赤2個は ${CH(r, 2)}，白2個は ${CH(w, 2)}。` : kind === '両方赤' ? `赤2個の選び方は ${CH(r, 2)}。` : `赤1個と白1個の選び方は ${r} × ${w}。`,
        steps: [`全部で ${CH(r + w, 2)} = ${nCr(r + w, 2)} 通り`, kind === '同じ色' ? `${CH(r, 2)} + ${CH(w, 2)} = ${nCr(r, 2)} + ${nCr(w, 2)} = ${num}` : kind === '両方赤' ? `${CH(r, 2)} = ${num}` : `${r} × ${w} = ${num}`, `${fracHTML(num, nCr(r + w, 2))} = ${fh(pr)}`],
        verify: v => v.eq(F_(cnt(all, f), all.length)) });
  },
  () => {   // 少なくとも1つ（余事象）
    if (Math.random() < 0.5) { const n = ri(2, 3), D = n === 2 ? dice2 : dice3, k = ri(1, 6);
      return qNum(`${n} 個のさいころを同時に投げるとき、少なくとも1個は ${k} の目が出る確率を求めなさい。`, F_(6 ** n - 5 ** n, 6 ** n), { idea: '「少なくとも1個」は余事象「1個も出ない」を考えて、1 から引く。', hint: `1個も ${k} が出ない確率は ${sup(`(${fracHTML(5, 6)})`, n)}。`,
        steps: [`1個も出ない：${fracHTML(sup(5, n), sup(6, n))} = ${fracHTML(5 ** n, 6 ** n)}`, `1 − ${fracHTML(5 ** n, 6 ** n)} = ${fh(F_(6 ** n - 5 ** n, 6 ** n))}`], verify: v => v.eq(F_(cnt(D, t => t.includes(k)), D.length)) }); }
    const n = ri(3, 5), seqs = prodAll(Array.from({ length: n }, () => [1, 0]));
    return qNum(`${n} 枚の硬貨を投げるとき、少なくとも1枚は表が出る確率を求めなさい。`, F_(2 ** n - 1, 2 ** n), { idea: '余事象「全部裏」を考えて、1 から引く。', hint: `全部裏になる確率は ${fracHTML(1, 2 ** n)}。`,
      steps: [`全部裏：${fracHTML(1, 2 ** n)}`, `1 − ${fracHTML(1, 2 ** n)} = ${fh(F_(2 ** n - 1, 2 ** n))}`], verify: v => v.eq(F_(cnt(seqs, s => s.includes(1)), seqs.length)) });
  },
  () => {   // 和事象
    const N = pick([20, 30, 40, 50]), a = pick([2, 3, 4]), b = pick([3, 5, 7].filter(x => x !== a));
    const nA = Math.floor(N / a), nB = Math.floor(N / b), nAB = Math.floor(N / lcm(a, b)), pr = F_(nA + nB - nAB, N);
    return qNum(`1 から ${N} までの数を1つずつ書いたカードから1枚引くとき、${a} の倍数または ${b} の倍数を引く確率を求めなさい。`, pr,
      { idea: 'P(A ∪ B) = P(A) + P(B) − P(A ∩ B)。', hint: `${a} の倍数 ${nA} 枚、${b} の倍数 ${nB} 枚、両方（${lcm(a, b)} の倍数）${nAB} 枚。`,
        steps: [`${fracHTML(nA, N)} + ${fracHTML(nB, N)} − ${fracHTML(nAB, N)} = ${fracHTML(nA + nB - nAB, N)} = ${fh(pr)}`], verify: v => v.eq(F_(cnt(rng(N), x => x % a === 0 || x % b === 0), N)) });
  });

gen('T3L-2-7',
  () => {   // さいころと硬貨
    const k = ri(2, 5), sp = prodAll([D6, ['表', '裏']]), pr = F_(7 - k, 6).mul(F_(1, 2));
    return qNum(`1個のさいころと1枚の硬貨を同時に投げるとき、さいころは ${k} 以上の目、硬貨は表が出る確率を求めなさい。`, pr,
      { idea: '2つの試行が互いに影響しないとき（独立）、それぞれの確率を掛ける。', hint: `さいころが ${k} 以上：${fracHTML(7 - k, 6)}，硬貨が表：${fracHTML(1, 2)}。`,
        steps: [`${fracHTML(7 - k, 6)} × ${fracHTML(1, 2)} = ${fh(pr)}`], verify: v => v.eq(F_(cnt(sp, ([d, c]) => d >= k && c === '表'), sp.length)) });
  },
  () => {   // 2つの袋
    const r1 = ri(1, 4), w1 = ri(1, 4), r2 = ri(1, 4), w2 = ri(1, 4), kind = pick(['同じ色', '赤が1個']);
    const bag1 = [...Array(r1).fill('赤'), ...Array(w1).fill('白')], bag2 = [...Array(r2).fill('赤'), ...Array(w2).fill('白')], sp = prodAll([bag1, bag2]);
    const pr = kind === '同じ色' ? F_(r1 * r2 + w1 * w2, (r1 + w1) * (r2 + w2)) : F_(r1 * w2 + w1 * r2, (r1 + w1) * (r2 + w2));
    return qNum(`袋 A には赤玉 ${r1} 個と白玉 ${w1} 個、袋 B には赤玉 ${r2} 個と白玉 ${w2} 個が入っています。それぞれの袋から1個ずつ取り出すとき、${kind === '同じ色' ? '2個が同じ色' : '赤玉がちょうど1個'}である確率を求めなさい。`, pr,
      { idea: 'A から取る・B から取るは独立。場合に分けて、それぞれ確率を掛けてから足す。', hint: kind === '同じ色' ? '「両方赤」と「両方白」に分けよう。' : '「A が赤で B が白」と「A が白で B が赤」に分けよう。',
        steps: kind === '同じ色' ? [`両方赤：${fracHTML(r1, r1 + w1)} × ${fracHTML(r2, r2 + w2)}，両方白：${fracHTML(w1, r1 + w1)} × ${fracHTML(w2, r2 + w2)}`, `合計 ${fh(pr)}`] : [`A赤B白：${fracHTML(r1, r1 + w1)} × ${fracHTML(w2, r2 + w2)}，A白B赤：${fracHTML(w1, r1 + w1)} × ${fracHTML(r2, r2 + w2)}`, `合計 ${fh(pr)}`],
        verify: v => v.eq(F_(cnt(sp, ([a, b]) => kind === '同じ色' ? a === b : a !== b), sp.length)) });
  },
  () => {   // 命中率
    const p1 = pick([F_(1, 2), F_(2, 3), F_(3, 4), F_(3, 5), F_(4, 5)]), p2 = pick([F_(1, 2), F_(1, 3), F_(2, 5), F_(3, 4)]), kind = pick(['一方だけ', '少なくとも一方', '両方']);
    const q1 = F_(1).sub(p1), q2 = F_(1).sub(p2), pr = kind === '一方だけ' ? p1.mul(q2).add(q1.mul(p2)) : kind === '両方' ? p1.mul(p2) : F_(1).sub(q1.mul(q2));
    return qNum(`A さんがシュートを決める確率は ${fh(p1)}、B さんが決める確率は ${fh(p2)} です。2人が1回ずつシュートするとき、${kind === '一方だけ' ? 'どちらか一方だけが決める' : kind === '両方' ? '2人とも決める' : '少なくとも一方が決める'}確率を求めなさい。（2人の結果は互いに影響しない）`, pr,
      { idea: '独立な試行の確率は掛ける。決めない確率は 1 − (決める確率)。', hint: kind === '少なくとも一方' ? '余事象「2人とも決めない」を使おう。' : kind === '一方だけ' ? '「A だけ」と「B だけ」に分けよう。' : `${fh(p1)} × ${fh(p2)}`,
        steps: kind === '一方だけ' ? [`A だけ：${fh(p1)} × ${fh(q2)}，B だけ：${fh(q1)} × ${fh(p2)}`, `合計 ${fh(pr)}`] : kind === '両方' ? [`${fh(p1)} × ${fh(p2)} = ${fh(pr)}`] : [`2人とも決めない：${fh(q1)} × ${fh(q2)} = ${fh(q1.mul(q2))}`, `1 − ${fh(q1.mul(q2))} = ${fh(pr)}`],
        verify: v => { const sp = prodAll([[1, 0], [1, 0]]).map(([a, b]) => [[a, b], (a ? p1 : q1).mul(b ? p2 : q2)]); return v.eq(wsum(sp, ([a, b]) => kind === '一方だけ' ? a + b === 1 : kind === '両方' ? a && b : a || b)); } });
  });

gen('T3L-2-8',
  () => {   // さいころを n 回
    const m = pick([1, 2]), n = ri(3, m === 1 ? 4 : 5), k = ri(1, n - 1), p = F_(m, 6);
    const pr = F_(nCr(n, k)).mul(p.pow(k)).mul(F_(1).sub(p).pow(n - k));
    const ev = m === 1 ? '1 の目' : '1 または 2 の目';
    return qNum(`1個のさいころを ${n} 回投げるとき、${ev}がちょうど ${k} 回出る確率を求めなさい。`, pr,
      { idea: `反復試行：1回で起こる確率が p のとき、n 回中ちょうど r 回起こる確率は ${CH('n', 'r')} p<sup>r</sup>(1 − p)<sup>n−r</sup>。`, hint: `1回で${ev}が出る確率は ${fh(p)}。${CH(n, k)} × ${sup(`(${fh(p)})`, k)} × ${sup(`(${fh(F_(1).sub(p))})`, n - k)}。`,
        steps: [`${CH(n, k)} × ${sup(`(${fh(p)})`, k)} × ${sup(`(${fh(F_(1).sub(p))})`, n - k)}`, `= ${fh(pr)}`],
        verify: v => { const sp = prodAll(Array.from({ length: n }, () => D6)); return v.eq(F_(cnt(sp, s => s.filter(d => d <= m).length === k), sp.length)); } });
  },
  () => {   // 硬貨で k 回以上
    const n = ri(4, 6), k = ri(Math.ceil(n / 2), n - 1); let num = 0; for (let j = k; j <= n; j++) num += nCr(n, j);
    return qNum(`1枚の硬貨を ${n} 回投げるとき、表が ${k} 回以上出る確率を求めなさい。`, F_(num, 2 ** n),
      { idea: `「${k} 回以上」は ${k} 回、${k + 1} 回、…の場合に分けて足す。`, hint: `${Array.from({ length: n - k + 1 }, (_, i) => CH(n, k + i)).join(' + ')} を 2<sup>${n}</sup> で割る。`,
        steps: [`${Array.from({ length: n - k + 1 }, (_, i) => CH(n, k + i)).join(' + ')} = ${num}`, `${fracHTML(num, 2 ** n)} = ${fh(F_(num, 2 ** n))}`],
        verify: v => v.eq(wsum(bern(n, F_(1, 2)), s => s.reduce((a, b) => a + b) >= k)) });
  },
  () => {   // 勝つ確率 p のゲーム
    const p = pick([F_(1, 3), F_(2, 3), F_(1, 4), F_(3, 4), F_(2, 5)]), n = ri(3, 5), k = ri(1, n - 1), pr = F_(nCr(n, k)).mul(p.pow(k)).mul(F_(1).sub(p).pow(n - k));
    return qNum(`A さんが1回のゲームで勝つ確率は ${fh(p)} です。このゲームを ${n} 回するとき、A さんがちょうど ${k} 回勝つ確率を求めなさい。（引き分けはない）`, pr,
      { idea: `反復試行の確率 ${CH('n', 'r')} p<sup>r</sup>(1 − p)<sup>n−r</sup>。`, hint: `負ける確率は ${fh(F_(1).sub(p))}。どの回に勝つかの選び方は ${CH(n, k)} 通り。`,
        steps: [`${CH(n, k)} × ${sup(`(${fh(p)})`, k)} × ${sup(`(${fh(F_(1).sub(p))})`, n - k)} = ${fh(pr)}`], verify: v => v.eq(wsum(bern(n, p), s => s.reduce((a, b) => a + b) === k)) });
  });

gen('T3L-2-9',
  () => {   // 取り出した玉をもどさない
    const r = ri(2, 6), w = ri(2, 5), kind = pick(['条件', '両方']), balls = [...Array(r).fill(1), ...Array(w).fill(0)];
    const pairs = perms(balls.map((_, i) => i), 2), red = i => balls[i] === 1;
    const pr = kind === '条件' ? F_(r - 1, r + w - 1) : F_(r, r + w).mul(F_(r - 1, r + w - 1));
    return qNum(`赤玉 ${r} 個、白玉 ${w} 個が入った袋から、玉を1個ずつ2回取り出します（取り出した玉はもどさない）。${kind === '条件' ? '1回目に赤玉が出たとき、2回目も赤玉が出る条件付き確率' : '2回とも赤玉が出る確率'}を求めなさい。`, pr,
      { idea: kind === '条件' ? '1回目に赤が出たあとの袋の中身で考える。' : '乗法定理 P(A ∩ B) = P(A) × P<sub>A</sub>(B)。', hint: kind === '条件' ? `1回目のあと、袋には赤 ${r - 1} 個、白 ${w} 個。` : `1回目赤：${fracHTML(r, r + w)}，そのあと2回目赤：${fracHTML(r - 1, r + w - 1)}。`,
        steps: kind === '条件' ? [`残り：赤 ${r - 1} 個、全部で ${r + w - 1} 個`, `${fracHTML(r - 1, r + w - 1)} = ${fh(pr)}`] : [`${fracHTML(r, r + w)} × ${fracHTML(r - 1, r + w - 1)} = ${fh(pr)}`],
        verify: v => { const A = pairs.filter(([a]) => red(a)), AB = A.filter(([, b]) => red(b)); return kind === '条件' ? v.eq(F_(AB.length, A.length)) : v.eq(F_(AB.length, pairs.length)); } });
  },
  () => {   // 表から条件付き確率
    const a = ri(5, 15), b = ri(5, 15), c = ri(5, 15), d = ri(5, 15), [r1, r2, c1, c2] = pick([['男子', '女子', '自転車通学', 'それ以外'], ['1年', '2年', '運動部', '文化部']]);
    const which = pick([0, 1]), pr = which === 0 ? F_(a, a + b) : F_(a, a + c);
    const tbl = htable(['', c1, c2, '計'], [[r1, a, b, a + b], [r2, c, d, c + d], ['計', a + c, b + d, a + b + c + d]]);
    return qNum(`表は、ある学年の生徒を調べた結果です。1人を選ぶとき、${which === 0 ? `その人が${r1}であったときに${c1}である` : `その人が${c1}であったときに${r1}である`}確率を求めなさい。`, pr,
      { expr: tbl, idea: '条件付き確率 P<sub>A</sub>(B) = n(A ∩ B) / n(A)。条件の行（列）だけを全体とみなす。', hint: which === 0 ? `${r1}の行だけを見よう（${a + b} 人）。` : `${c1}の列だけを見よう（${a + c} 人）。`,
        steps: [`${fracHTML(a, which === 0 ? a + b : a + c)} = ${fh(pr)}`], verify: v => { const ppl = [...Array(a).fill([1, 1]), ...Array(b).fill([1, 0]), ...Array(c).fill([0, 1]), ...Array(d).fill([0, 0])]; const A = ppl.filter(p => which === 0 ? p[0] : p[1]); return v.eq(F_(A.filter(p => p[0] && p[1]).length, A.length)); } });
  },
  () => {   // 2つの箱（原因の確率）
    const rA = ri(1, 4), wA = ri(1, 4), rB = ri(1, 4), wB = ri(1, 4), nA = rA + wA, nB = rB + wB;
    const pRA = F_(1, 2).mul(F_(rA, nA)), pRB = F_(1, 2).mul(F_(rB, nB)), pr = pRA.div(pRA.add(pRB));
    return qNum(`箱 A には赤玉 ${rA} 個と白玉 ${wA} 個、箱 B には赤玉 ${rB} 個と白玉 ${wB} 個が入っています。硬貨を投げて表なら A、裏なら B の箱を選び、1個取り出します。取り出した玉が赤玉だったとき、それが箱 A の玉である確率を求めなさい。`, pr,
      { idea: 'P<sub>赤</sub>(A) = P(A かつ 赤) / P(赤)。P(赤) は A から赤と B から赤を足す。', hint: `A かつ 赤：${fracHTML(1, 2)} × ${fracHTML(rA, nA)}，B かつ 赤：${fracHTML(1, 2)} × ${fracHTML(rB, nB)}。`,
        steps: [`P(A かつ 赤) = ${fh(pRA)}，P(B かつ 赤) = ${fh(pRB)}`, `P(赤) = ${fh(pRA.add(pRB))}`, `${fh(pRA)} ÷ ${fh(pRA.add(pRB))} = ${fh(pr)}`],
        verify: v => { const sp = [...[...Array(rA).fill('赤'), ...Array(wA).fill('白')].map(c => [['A', c], F_(1, 2 * nA)]), ...[...Array(rB).fill('赤'), ...Array(wB).fill('白')].map(c => [['B', c], F_(1, 2 * nB)])]; return v.eq(wsum(sp, ([b, c]) => b === 'A' && c === '赤').div(wsum(sp, ([, c]) => c === '赤'))); } });
  });

gen('T3L-2-10',
  () => {   // 賞金の期待値
    const prizes = [[6, ri(3, 10) * 100], [5, ri(1, 5) * 100], [0, ri(0, 2) * 50]].map(([d, m]) => [d, m]);
    const k6 = prizes[0][1], k5 = prizes[1][1], k0 = prizes[2][1], E = F_(k6 + k5 + 4 * k0, 6);
    return qNum(`1個のさいころを投げて、6 の目なら ${k6} 円、5 の目なら ${k5} 円、それ以外なら ${k0} 円もらえるゲームがあります。もらえる金額の期待値を求めなさい。`, E,
      { post: ' 円', idea: '期待値 = (値 × その確率) の合計。', hint: `${k6} × ${fracHTML(1, 6)} + ${k5} × ${fracHTML(1, 6)} + ${k0} × ${fracHTML(4, 6)}`,
        steps: [`${k6} × ${fracHTML(1, 6)} + ${k5} × ${fracHTML(1, 6)} + ${k0} × ${fracHTML(4, 6)} = ${fh(E)}`], verify: v => v.eq(D6.reduce((s, d) => s.add(F_(d === 6 ? k6 : d === 5 ? k5 : k0, 6)), F_(0))) });
  },
  () => {   // 取り出す赤玉の個数の期待値
    const r = ri(2, 5), w = ri(2, 5), k = pick([2, 3]); if (r + w < k + 1) return null;
    const all = subsets(r + w, k), E = F_(k * r, r + w);
    return qNum(`赤玉 ${r} 個、白玉 ${w} 個の入った袋から同時に ${k} 個取り出すとき、取り出す赤玉の個数の期待値を求めなさい。`, E,
      { idea: '赤玉の個数ごとの確率を求め、(個数 × 確率) の合計を計算する。', hint: `赤玉が 0 個、1 個、…の確率をそれぞれ組合せ C を使って求めよう。全部で ${CH(r + w, k)} 通り。`,
        steps: [...Array.from({ length: k + 1 }, (_, j) => j).filter(j => j <= r && k - j <= w).map(j => `赤 ${j} 個：${fracHTML(nCr(r, j) * nCr(w, k - j), nCr(r + w, k))}`), `期待値 = ${fh(E)}`],
        verify: v => v.eq(F_(all.reduce((s, sub) => s + sub.filter(i => i < r).length, 0), all.length)) });
  },
  () => {   // 2個のさいころの大きいほうの目
    const kind = pick(['大きいほう', '和']), E = kind === '和' ? F_(7) : F_(161, 36);
    return qNum(`2個のさいころを投げるとき、${kind === '和' ? '目の和' : '出た目の大きいほう（同じならその目）'}の期待値を求めなさい。`, E,
      { idea: kind === '和' ? 'それぞれの和の確率を表にして、和 × 確率 を合計する（各さいころの期待値の和にもなる）。' : '大きいほうが k になる確率は (2k − 1)/36。', hint: kind === '和' ? '1個のさいころの目の期待値は 7/2。' : '大きいほうが 1，2，…，6 になる場合をそれぞれ数えよう（1，3，5，7，9，11 通り）。',
        steps: kind === '和' ? [`${fracHTML(7, 2)} + ${fracHTML(7, 2)} = 7`] : [`(1·1 + 2·3 + 3·5 + 4·7 + 5·9 + 6·11) ÷ 36 = ${fracHTML(161, 36)}`],
        verify: v => v.eq(F_(dice2.reduce((s, [a, b]) => s + (kind === '和' ? a + b : Math.max(a, b)), 0), 36)) });
  });

const EV6 = [['偶数の目', [2, 4, 6]], ['3 の倍数の目', [3, 6]], ['4 以下の目', [1, 2, 3, 4]], ['5 以上の目', [5, 6]], ['1 か 2 の目', [1, 2]], ['素数の目', [2, 3, 5]], ['6 の約数の目', [1, 2, 3, 6]], ['奇数の目', [1, 3, 5]], ['3 以下の目', [1, 2, 3]], ['1 か 6 の目', [1, 6]]];
const indep6 = (A, B) => F_(A.filter(x => B.includes(x)).length, 6).eq(F_(A.length, 6).mul(F_(B.length, 6)));
gen('T3L-2-11',
  () => {   // 独立な事象の確率
    const a = pick([F_(1, 2), F_(1, 3), F_(2, 5), F_(3, 4), F_(1, 4)]), b = pick([F_(1, 2), F_(2, 3), F_(1, 5), F_(3, 5)]);
    return qMulti(`事象 A，B は独立で、P(A) = ${fh(a)}，P(B) = ${fh(b)} です。P(A ∩ B) と P(A ∪ B) を求めなさい。`, [{ label: 'P(A ∩ B)', answer: a.mul(b) }, { label: 'P(A ∪ B)', answer: a.add(b).sub(a.mul(b)) }],
      { idea: 'A，B が独立 ⇔ P(A ∩ B) = P(A)P(B)。P(A ∪ B) = P(A) + P(B) − P(A ∩ B)。', hint: `P(A ∩ B) = ${fh(a)} × ${fh(b)}。`,
        steps: [`P(A ∩ B) = ${fh(a)} × ${fh(b)} = ${fh(a.mul(b))}`, `P(A ∪ B) = ${fh(a)} + ${fh(b)} − ${fh(a.mul(b))} = ${fh(a.add(b).sub(a.mul(b)))}`],
        verify: ([X1, X2]) => { const sp = prodAll([[1, 0], [1, 0]]).map(([x, y]) => [[x, y], (x ? a : F_(1).sub(a)).mul(y ? b : F_(1).sub(b))]); return X1.eq(wsum(sp, ([x, y]) => x && y)) && X2.eq(wsum(sp, ([x, y]) => x || y)); } });
  },
  () => {   // 独立な事象を選ぶ
    const [an, A] = pick(EV6.slice(0, 4)), others = EV6.filter(e => e[0] !== an && !sameSet([...e[1]], [...A]));
    const ind = others.filter(e => indep6(A, e[1])), dep = others.filter(e => !indep6(A, e[1]));
    if (!ind.length || dep.length < 3) return null;
    const o = e => ({ html: `B：${e[0]}が出る`, key: 'E' + e[0], set: e[1] });
    const right = pick(ind);
    return qChoice(`1個のさいころを投げる試行で、A を「${an}が出る」とします。A と独立な事象 B はどれですか。`, o(right), shuffle(dep).map(o),
      { idea: 'A と B が独立 ⇔ P(A ∩ B) = P(A) × P(B)。', hint: `P(A) = ${fh(F_(A.length, 6))}。それぞれの B で P(A ∩ B) と P(A)P(B) を比べよう。`,
        steps: [`P(A) = ${fh(F_(A.length, 6))}，P(B) = ${fh(F_(right[1].length, 6))}`, `P(A ∩ B) = ${fh(F_(A.filter(x => right[1].includes(x)).length, 6))} = P(A)P(B)`],
        verifyOpt: w => indep6(A, w.set) });
  });

// ======== 体系数学3 論理・確率編 第3章 データの分析 ========
const sum = a => a.reduce((s, x) => s + x, 0);
const srt = a => [...a].sort((x, y) => x - y);
const dataH = a => a.join('，');
/** 中央値（Fr） */
const medF = a => { const s = srt(a), n = s.length; return n % 2 ? F_(s[(n - 1) / 2]) : F_(s[n / 2 - 1] + s[n / 2], 2); };
/** 四分位数（中央値をのぞいて半分に分ける方法） */
const quart = a => { const s = srt(a), n = s.length, h = Math.floor(n / 2); return [medF(s.slice(0, h)), medF(s), medF(s.slice(n - h))]; };
/** 別の方法で四分位数を求めなおす（検算用：位置を数で計算） */
function quart2(a) { const s = srt(a), n = s.length; const at = pos => Number.isInteger(pos) ? F_(s[pos - 1]) : F_(s[Math.floor(pos) - 1] + s[Math.ceil(pos) - 1], 2); const m = (n + 1) / 2, h = Math.floor(n / 2); return [at((h + 1) / 2), at(m), at(n - h + (h + 1) / 2)]; }
gen('T3L-3-1',
  () => {   // 平均値
    const n = ri(5, 8), a = Array.from({ length: n }, () => ri(2, 20)), mean = F_(sum(a), n);
    if (![1, 2, 4, 5].includes(mean.d)) return null;
    return qNum(`次のデータの平均値を求めなさい。<br>${dataH(a)}`, mean, { style: 'dec', idea: '平均値 = データの合計 ÷ データの個数。', hint: `合計は ${sum(a)}、個数は ${n}。`,
      steps: [`(${a.join(' + ')}) ÷ ${n}`, `= ${sum(a)} ÷ ${n} = ${fh(mean, 'dec')}`], verify: v => near(v.toNumber() * n, a.reduce((s, x) => s + x, 0)) });
  },
  () => {   // 中央値
    const n = ri(6, 11), a = Array.from({ length: n }, () => ri(1, 30)), m = medF(a);
    return qNum(`次のデータの中央値を求めなさい。<br>${dataH(a)}`, m, { style: 'dec', idea: '小さい順に並べて真ん中の値。個数が偶数なら真ん中の2つの平均。', hint: '先に小さい順に並べかえよう。',
      steps: [`並べかえ：${dataH(srt(a))}`, n % 2 ? `${(n + 1) / 2} 番目の ${fh(m)}` : `${n / 2} 番目と ${n / 2 + 1} 番目の平均 = ${fh(m, 'dec')}`],
      verify: v => { const t = [...a]; while (t.length > 2) { t.splice(t.indexOf(Math.min(...t)), 1); t.splice(t.indexOf(Math.max(...t)), 1); } return near(v.toNumber(), sum(t) / t.length); } });
  },
  () => {   // 度数分布表の平均値・最頻値
    const vals = [1, 2, 3, 4, 5].map(k => k * pick([1, 2, 10])).filter((v, i, ar) => true), base = pick([[1, 2, 3, 4, 5], [0, 1, 2, 3, 4], [10, 20, 30, 40, 50]]);
    const fq = base.map(() => ri(1, 8)); const kind = pick(['平均', '最頻']);
    const mx = Math.max(...fq); if (kind === '最頻' && fq.filter(f => f === mx).length > 1) return null;
    const N = sum(fq), mean = F_(sum(base.map((v, i) => v * fq[i])), N); if (kind === '平均' && ![1, 2, 4, 5, 10].includes(mean.d)) return null;
    const ans = kind === '平均' ? mean : F_(base[fq.indexOf(mx)]);
    return qNum(`表は、${base[0] === 10 ? 'ある小テストの得点（点）' : 'ある生徒たちが1週間に読んだ本の冊数（冊）'}をまとめたものです。${kind === '平均' ? '平均値' : '最頻値（モード）'}を求めなさい。`, ans,
      { style: 'dec', expr: htable(['値', ...base], [['人数', ...fq]]), idea: kind === '平均' ? '平均値 = (値 × 人数) の合計 ÷ 人数の合計。' : '最頻値は、人数（度数）がいちばん多い値。', hint: kind === '平均' ? `人数の合計は ${N}。` : 'いちばん人数が多いのはどの値？',
        steps: kind === '平均' ? [`(${base.map((v, i) => `${v}×${fq[i]}`).join(' + ')}) ÷ ${N}`, `= ${fh(mean, 'dec')}`] : [`人数が最も多い（${mx} 人）値は ${base[fq.indexOf(mx)]}`],
        verify: v => kind === '平均' ? near(v.toNumber() * N, base.reduce((s, x, i) => s + x * fq[i], 0)) : fq[base.indexOf(v.toNumber())] === mx });
  });

gen('T3L-3-2',
  () => {   // 四分位数
    const n = ri(7, 11), a = Array.from({ length: n }, () => ri(1, 40)), q = quart(a);
    return qMulti(`次のデータの第1四分位数、第2四分位数、第3四分位数を求めなさい。<br>${dataH(a)}`, [{ label: '第1四分位数', answer: q[0] }, { label: '第2四分位数', answer: q[1] }, { label: '第3四分位数', answer: q[2] }],
      { idea: '小さい順に並べ、中央値（第2四分位数）で前半と後半に分ける（個数が奇数なら中央値はどちらにも入れない）。前半の中央値が第1、後半の中央値が第3四分位数。', hint: '並べかえて、まず中央値を見つけよう。',
        steps: [`並べかえ：${dataH(srt(a))}`, `Q<sub>2</sub> = ${fh(q[1], 'dec')}`, `前半 ${dataH(srt(a).slice(0, Math.floor(n / 2)))} → Q<sub>1</sub> = ${fh(q[0], 'dec')}`, `後半 ${dataH(srt(a).slice(n - Math.floor(n / 2)))} → Q<sub>3</sub> = ${fh(q[2], 'dec')}`],
        verify: ([A, B, C]) => { const t = quart2(a); return A.eq(t[0]) && B.eq(t[1]) && C.eq(t[2]); } });
  },
  () => {   // 四分位範囲
    const n = ri(8, 11), a = Array.from({ length: n }, () => ri(10, 60)), q = quart(a), iqr = q[2].sub(q[0]);
    return qNum(`次のデータの四分位範囲を求めなさい。<br>${dataH(a)}`, iqr, { style: 'dec', idea: '四分位範囲 = 第3四分位数 − 第1四分位数。', hint: '並べかえて Q<sub>1</sub> と Q<sub>3</sub> を求めよう。',
      steps: [`並べかえ：${dataH(srt(a))}`, `Q<sub>1</sub> = ${fh(q[0], 'dec')}，Q<sub>3</sub> = ${fh(q[2], 'dec')}`, `${fh(q[2], 'dec')} − ${fh(q[0], 'dec')} = ${fh(iqr, 'dec')}`],
      verify: v => { const t = quart2(a); return v.eq(t[2].sub(t[0])); } });
  },
  () => {   // 外れ値
    const n = ri(8, 10), a = Array.from({ length: n - 1 }, () => ri(20, 40)), big = pick([true, false]);
    const q0 = quart(a); const iq = q0[2].sub(q0[0]).toNumber(), out1 = big ? Math.ceil(q0[2].toNumber() + 1.5 * iq + ri(3, 15)) : Math.floor(q0[0].toNumber() - 1.5 * iq - ri(3, 15)); if (out1 < 0) return null;
    const d = a.concat([out1]), q = quart(d), I = q[2].sub(q[0]).toNumber(), lo = q[0].toNumber() - 1.5 * I, hi = q[2].toNumber() + 1.5 * I;
    const outs = d.filter(x => x < lo || x > hi); if (outs.length !== 1) return null;
    const o = x => ({ html: String(x), key: 'D' + x, x }), cands = shuffle([...new Set(d.filter(x => x !== outs[0]))]);
    const ws = [Math.max(...cands), Math.min(...cands), ...cands].map(o);
    return qChoice(`次のデータで、外れ値はどれですか。（Q<sub>1</sub> − 1.5 ×（四分位範囲）より小さいか、Q<sub>3</sub> + 1.5 ×（四分位範囲）より大きい値を外れ値とする）<br>${dataH(d)}`, o(outs[0]), ws,
      { idea: 'Q<sub>1</sub>，Q<sub>3</sub>，四分位範囲を求め、外れ値の境目を計算する。', hint: '並べかえて Q<sub>1</sub>，Q<sub>3</sub> を求めよう。',
        steps: [`Q<sub>1</sub> = ${fh(q[0], 'dec')}，Q<sub>3</sub> = ${fh(q[2], 'dec')}，四分位範囲 ${fh(q[2].sub(q[0]), 'dec')}`, `境目：${lo} より小さい、${hi} より大きい`, `外れ値は ${outs[0]}`],
        verifyOpt: w => { const t = quart2(d), J = t[2].sub(t[0]).toNumber(); return w.x < t[0].toNumber() - 1.5 * J || w.x > t[2].toNumber() + 1.5 * J; } });
  });

/** 平均が整数で、分散が整数（std が整数なら perfect）のデータを作る */
function mkData(n, wantSq) {
  for (let t = 0; t < 400; t++) { const m = ri(5, 30), dv = Array.from({ length: n - 1 }, () => ri(-6, 6)); const last = -sum(dv); if (Math.abs(last) > 8) continue; dv.push(last); const ss = sum(dv.map(x => x * x)); if (ss % n) continue; const v = ss / n; if (wantSq && !Number.isInteger(Math.sqrt(v))) continue; if (v === 0) continue; return dv.map(x => x + m); }
  return null;
}
gen('T3L-3-3',
  () => {   // 分散
    const n = pick([4, 5, 6]), a = mkData(n, false); if (!a) return null; const m = sum(a) / n, v = sum(a.map(x => (x - m) ** 2)) / n;
    return qNum(`次のデータの分散を求めなさい。<br>${dataH(a)}`, F_(v), { idea: '分散 = (偏差)² の平均。偏差 = 値 − 平均値。', hint: `平均値は ${m}。それぞれの値から ${m} を引いて2乗しよう。`,
      steps: [`平均値 ${m}`, `偏差：${a.map(x => nstr(x - m)).join('，')}`, `(${a.map(x => sup(`(${nstr(x - m)})`, 2)).join(' + ')}) ÷ ${n} = ${v}`], verify: w => w.eq(F_(sum(a.map(x => x * x)), n).sub(F_(sum(a), n).pow(2))) });
  },
  () => {   // 標準偏差
    const n = pick([4, 5]), a = mkData(n, true); if (!a) return null; const m = sum(a) / n, v = sum(a.map(x => (x - m) ** 2)) / n, s = Math.sqrt(v);
    return qNum(`次のデータの標準偏差を求めなさい。<br>${dataH(a)}`, F_(s), { idea: '標準偏差 = √分散。', hint: `平均値は ${m}。まず分散を求めよう。`,
      steps: [`平均値 ${m}`, `分散 = (${a.map(x => sup(`(${nstr(x - m)})`, 2)).join(' + ')}) ÷ ${n} = ${v}`, `標準偏差 = √${v} = ${s}`], verify: w => near(w.toNumber() ** 2, sum(a.map(x => x * x)) / n - (sum(a) / n) ** 2) && w.toNumber() >= 0 });
  },
  () => {   // 変量の変換
    const mx = ri(3, 20), vx = pick([4, 9, 16, 25, 2, 3, 5]), a = nz(-3, 4), b = ri(-20, 20);
    const my = a * mx + b, vy = a * a * vx;
    return qMulti(`変量 x の平均値が ${mx}、分散が ${vx} です。y = ${lcH([[a, X], [b, '']])} で変量 y を作るとき、y の平均値と分散を求めなさい。`, [{ label: 'y の平均値', answer: F_(my) }, { label: 'y の分散', answer: F_(vy) }],
      { idea: 'y = ax + b のとき、平均値は a × (x の平均) + b、分散は a² × (x の分散)。b は散らばりに影響しない。', hint: `分散は ${sup(`(${nstr(a)})`, 2)} 倍になる。`,
        steps: [`平均値：${nstr(a)} × ${mx} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${nstr(my)}`, `分散：${sup(`(${nstr(a)})`, 2)} × ${vx} = ${vy}`],
        verify: ([M, V]) => { const s = Math.sqrt(vx), d = [mx - s, mx + s].map(x => a * x + b), m2 = (d[0] + d[1]) / 2; return near(M.toNumber(), m2) && near(V.toNumber(), ((d[0] - m2) ** 2 + (d[1] - m2) ** 2) / 2); } });
  });

gen('T3L-3-4',
  () => {   // 共分散
    const n = 5, x = mkData(n, false), y = mkData(n, false); if (!x || !y) return null;
    const mx = sum(x) / n, my = sum(y) / n, c = F_(sum(x.map((v, i) => (v - mx) * (y[i] - my))), n);
    return qNum(`2つの変量 x，y のデータが表のようになっています。x と y の共分散を求めなさい。`, c,
      { style: 'dec', expr: htable(null, [['x', ...x], ['y', ...y]]), idea: '共分散 = (x の偏差 × y の偏差) の平均。', hint: `x の平均値は ${mx}、y の平均値は ${my}。`,
        steps: [`x の偏差：${x.map(v => nstr(v - mx)).join('，')}`, `y の偏差：${y.map(v => nstr(v - my)).join('，')}`, `積の合計 ${nstr(sum(x.map((v, i) => (v - mx) * (y[i] - my))))} ÷ ${n} = ${fh(c, 'dec')}`],
        verify: v => v.eq(F_(sum(x.map((a, i) => a * y[i])), n).sub(F_(sum(x), n).mul(F_(sum(y), n)))) });
  },
  () => {   // 相関係数
    const sx = ri(2, 8), sy = ri(2, 8), r = pick([F_(1, 2), F_(-1, 2), F_(3, 4), F_(-3, 4), F_(2, 5), F_(-4, 5), F_(1, 4), F_(3, 5)]), sxy = r.mul(F_(sx * sy));
    return qNum(`2つの変量 x，y の標準偏差がそれぞれ ${sx}，${sy}、共分散が ${fh(sxy, 'dec')} のとき、相関係数を求めなさい。`, r,
      { style: 'dec', idea: '相関係数 r = 共分散 ÷ (x の標準偏差 × y の標準偏差)。−1 ≦ r ≦ 1。', hint: `${fh(sxy, 'dec')} ÷ (${sx} × ${sy})。`,
        steps: [`r = ${fh(sxy, 'dec')} ÷ ${sx * sy} = ${fh(r, 'dec')}`], verify: v => near(v.toNumber() * sx * sy, sxy.toNumber()) && Math.abs(v.toNumber()) <= 1 });
  });

gen('T3L-3-5',
  () => {   // コインを10回：k 回以上の確率
    const n = 10, k = ri(7, 9); let num = 0; for (let j = k; j <= n; j++) num += nCr(n, j);
    return qNum(`公正なコインを ${n} 回投げるとき、表が ${k} 回以上出る確率を求めなさい。`, F_(num, 1024),
      { idea: `表が ${k}，…，${n} 回出る確率を足す。どれも ${CH(n, 'r')} ÷ 2<sup>${n}</sup>。`, hint: `${Array.from({ length: n - k + 1 }, (_, i) => CH(n, k + i)).join(' + ')} を 1024 で割る。`,
        steps: [`${Array.from({ length: n - k + 1 }, (_, i) => CH(n, k + i)).join(' + ')} = ${num}`, `${fracHTML(num, 1024)} = ${fh(F_(num, 1024))}`],
        verify: v => v.eq(wsum(bern(n, F_(1, 2)), s => s.reduce((a, b) => a + b) >= k)) });
  },
  () => {   // 判断
    const n = 10, k = ri(7, 9); let num = 0; for (let j = k; j <= n; j++) num += nCr(n, j); const p = num / 1024, sig = p < 0.05;
    const A = txtOpt('このコインは表が出やすいと判断してよい'), B = txtOpt('このコインは表が出やすいとは判断できない'), C = txtOpt('このコインは必ず公正である'), D = txtOpt('このコインは裏が出やすいと判断してよい');
    A.ok = true; B.ok = false;
    return qChoice(`あるコインを ${n} 回投げると、表が ${k} 回出ました。「このコインは公正である（表と裏が出る確率は等しい）」と仮定すると、表が ${k} 回以上出る確率は ${fracHTML(num, 1024)}（約 ${(p * 100).toFixed(1)}%）です。基準を 5% とするとき、正しい判断はどれですか。`, sig ? A : B, sig ? [B, C, D] : [A, C, D],
      { idea: '仮説のもとで起こる確率が基準（有意水準）より小さければ、仮説は正しくなかったと判断する。基準以上なら「正しくない」とはいえない（正しいと決まったわけではない）。', hint: `約 ${(p * 100).toFixed(1)}% は 5% より小さい？`,
        steps: [`${(p * 100).toFixed(1)}% ${sig ? '&lt;' : '≧'} 5%`, sig ? '仮説は正しくなかった → 表が出やすいと判断してよい' : '仮説を否定できない → 表が出やすいとは判断できない'],
        verifyOpt: w => w.ok === (wsum(bern(n, F_(1, 2)), s => s.reduce((a, b) => a + b) >= k).toNumber() < 0.05) });
  });

// ======== 体系数学3 論理・確率編 第4章 式と証明 ========
const XS = [-3, -1, 0.5, 2, 4.5, 7];
gen('T3L-4-1',
  () => {   // x の多項式を (x − p) の式に
    const p = nz(-3, 3), a = nz(-3, 3), b = ri(-6, 6), c = ri(-6, 6);
    const expd = px(a, -2 * a * p + b, a * p * p - b * p + c);
    const t = `(${px(1, -p).html()})`;
    return qMulti(`等式 ${expd.html()} = <i>a</i>${t}<sup>2</sup> + <i>b</i>${t} + <i>c</i> が ${X} についての恒等式となるように、定数 <i>a</i>，<i>b</i>，<i>c</i> の値を定めなさい。`, [{ label: 'a', answer: F_(a) }, { label: 'b', answer: F_(b) }, { label: 'c', answer: F_(c) }],
      { idea: '恒等式なら、x にどんな値を入れても成り立つ（係数比較法・数値代入法）。', hint: `${X} = ${nstr(p)} を入れると右辺は <i>c</i> だけになる。`,
        steps: [`${X} = ${nstr(p)} を代入：<i>c</i> = ${nstr(c)}`, `${sup(X, 2)} の係数を比べて <i>a</i> = ${nstr(a)}`, `残りから <i>b</i> = ${nstr(b)}`],
        verify: ([A, B, C]) => XS.every(x => near(pfx(expd, x), A.toNumber() * (x - p) ** 2 + B.toNumber() * (x - p) + C.toNumber())) });
  },
  () => {   // 部分分数
    let p = ri(-4, 4), q = ri(-4, 4); if (p === q) return null; const a = nz(-4, 4), b = nz(-4, 4);
    const num = px(a + b, a * q + b * p);   // a(x+q) + b(x+p)
    if (num.terms().length === 0) return null;
    const pw = t => t === 0 ? X : `(${px(1, t).html()})`, den = `${pw(p)}${pw(q)}`;
    return qMulti(`${fracHTML(num.html(), den)} = ${fracHTML('<i>a</i>', px(1, p).html())} + ${fracHTML('<i>b</i>', px(1, q).html())} が恒等式となるように、定数 <i>a</i>，<i>b</i> の値を定めなさい。`, [{ label: 'a', answer: F_(a) }, { label: 'b', answer: F_(b) }],
      { idea: '両辺に分母を掛けて、分子どうしの恒等式にする。', hint: `${num.html()} = <i>a</i>${pw(q)} + <i>b</i>${pw(p)}。${X} = ${nstr(-p)} を入れてみよう。`,
        steps: [`${num.html()} = <i>a</i>${pw(q)} + <i>b</i>${pw(p)}`, `${X} = ${nstr(-p)} を代入：<i>a</i> = ${nstr(a)}`, `${X} = ${nstr(-q)} を代入：<i>b</i> = ${nstr(b)}`],
        verify: ([A, B]) => XS.filter(x => x !== -p && x !== -q).every(x => near(pfx(num, x) / ((x + p) * (x + q)), A.toNumber() / (x + p) + B.toNumber() / (x + q))) });
  },
  () => {   // 係数比較
    const a = ri(-5, 5), b = ri(-5, 5), k1 = pick([1, 2]), k2 = pick([1, -1, 2, -2, 3]);
    if (k1 * (-1) - k2 * 1 === 0) return null;
    // (a + k1 b)x + (k2 a − b) = Kx + L
    const K = a + k1 * b, L = k2 * a - b;
    return qMulti(`等式 (<i>a</i> + ${k1 === 1 ? '' : k1}<i>b</i>)${X} + (${k2 === 1 ? '' : k2 === -1 ? MINUS : k2}<i>a</i> − <i>b</i>) = ${px(K, L).html() || '0'} が ${X} についての恒等式となるように、<i>a</i>，<i>b</i> の値を定めなさい。`, [{ label: 'a', answer: F_(a) }, { label: 'b', answer: F_(b) }],
      { idea: '恒等式なら、両辺の同じ次数の係数が等しい。', hint: `${X} の係数：<i>a</i> + ${k1 === 1 ? '' : k1}<i>b</i> = ${nstr(K)}，定数項：${k2 === 1 ? '' : k2 === -1 ? MINUS : k2}<i>a</i> − <i>b</i> = ${nstr(L)} の連立方程式を解こう。`,
        steps: [`<i>a</i> + ${k1 === 1 ? '' : k1}<i>b</i> = ${nstr(K)}，${k2 === 1 ? '' : k2 === -1 ? MINUS : k2}<i>a</i> − <i>b</i> = ${nstr(L)}`, `<i>a</i> = ${nstr(a)}，<i>b</i> = ${nstr(b)}`],
        verify: ([A, B]) => A.add(F_(k1).mul(B)).eq(F_(K)) && F_(k2).mul(A).sub(B).eq(F_(L)) });
  });

gen('T3L-4-2',
  () => {   // x + 1/x = k
    const k = pick([3, 4, 5, -3, -4, 6]);
    const x0 = (k + Math.sqrt(k * k - 4)) / 2;
    return qMulti(`${X} + ${fracHTML(1, X)} = ${nstr(k)} のとき、${sup(X, 2)} + ${fracHTML(1, sup(X, 2))} と ${sup(X, 3)} + ${fracHTML(1, sup(X, 3))} の値を求めなさい。`, [{ label: 'x² + 1/x²', answer: F_(k * k - 2) }, { label: 'x³ + 1/x³', answer: F_(k ** 3 - 3 * k) }],
      { idea: `${sup(X, 2)} + 1/${sup(X, 2)} = (x + 1/x)² − 2，${sup(X, 3)} + 1/${sup(X, 3)} = (x + 1/x)³ − 3(x + 1/x)。`, hint: `(${X} + ${fracHTML(1, X)})<sup>2</sup> を展開すると、真ん中に 2 がでる。`,
        steps: [`${sup(X, 2)} + ${fracHTML(1, sup(X, 2))} = ${sup(`(${nstr(k)})`, 2)} − 2 = ${k * k - 2}`, `${sup(X, 3)} + ${fracHTML(1, sup(X, 3))} = ${sup(`(${nstr(k)})`, 3)} − 3·(${nstr(k)}) = ${nstr(k ** 3 - 3 * k)}`],
        verify: ([A, B]) => near(A.toNumber(), x0 ** 2 + 1 / x0 ** 2) && near(B.toNumber(), x0 ** 3 + 1 / x0 ** 3) });
  },
  () => {   // 比例式
    const k = pick([F_(2), F_(3), F_(1, 2), F_(2, 3), F_(3, 4), F_(-2)]), m = ri(1, 4), n = ri(1, 4);
    return qNum(`${fracHTML('<i>a</i>', '<i>b</i>')} = ${fracHTML('<i>c</i>', '<i>d</i>')} = ${fh(k)} のとき、${fracHTML(`${m === 1 ? '' : m}<i>a</i> + ${n === 1 ? '' : n}<i>c</i>`, `${m === 1 ? '' : m}<i>b</i> + ${n === 1 ? '' : n}<i>d</i>`)} の値を求めなさい。（分母は 0 でない）`, k,
      { idea: '比の値を k とおいて、a = kb，c = kd を代入する。', hint: `<i>a</i> = ${fh(k)}<i>b</i>，<i>c</i> = ${fh(k)}<i>d</i> を分子に入れよう。`,
        steps: [`<i>a</i> = ${fh(k)}<i>b</i>，<i>c</i> = ${fh(k)}<i>d</i>`, `分子 = ${fh(k)}(${m === 1 ? '' : m}<i>b</i> + ${n === 1 ? '' : n}<i>d</i>)`, `値は ${fh(k)}`],
        verify: v => [[2, 5], [3, -1], [7, 4]].every(([b, d]) => { if (m * b + n * d === 0) return true; const a = k.toNumber() * b, c = k.toNumber() * d; return near(v.toNumber(), (m * a + n * c) / (m * b + n * d)); }) });
  },
  () => {   // a + b + c = 0 のとき
    const E = pick([
      ['(<i>a</i> + <i>b</i>)(<i>b</i> + <i>c</i>)(<i>c</i> + <i>a</i>) + <i>abc</i>', (a, b, c) => (a + b) * (b + c) * (c + a) + a * b * c, 0, 'a + b = −c などを代入すると (−c)(−a)(−b) + abc = 0。'],
      [fracHTML('<i>a</i><sup>3</sup> + <i>b</i><sup>3</sup> + <i>c</i><sup>3</sup>', '<i>abc</i>'), (a, b, c) => (a ** 3 + b ** 3 + c ** 3) / (a * b * c), 3, 'a + b + c = 0 なら a³ + b³ + c³ = 3abc。c = −(a + b) を代入して確かめられる。'],
      [`<i>a</i>(${fracHTML(1, '<i>b</i>')} + ${fracHTML(1, '<i>c</i>')}) + <i>b</i>(${fracHTML(1, '<i>c</i>')} + ${fracHTML(1, '<i>a</i>')}) + <i>c</i>(${fracHTML(1, '<i>a</i>')} + ${fracHTML(1, '<i>b</i>')})`, (a, b, c) => a * (1 / b + 1 / c) + b * (1 / c + 1 / a) + c * (1 / a + 1 / b), -3, '分母が同じものをまとめると (b + c)/a + (c + a)/b + (a + b)/c = (−a)/a + (−b)/b + (−c)/c。'],
      [`<i>a</i><sup>2</sup> − <i>bc</i> − (<i>b</i><sup>2</sup> − <i>ca</i>)`, (a, b, c) => a * a - b * c - (b * b - c * a), 0, 'a² − b² + ca − bc = (a − b)(a + b) + c(a − b) = (a − b)(a + b + c)。'],
    ]);
    return qNum(`<i>a</i> + <i>b</i> + <i>c</i> = 0（<i>abc</i> ≠ 0）のとき、${E[0]} の値を求めなさい。`, F_(E[2]),
      { idea: '条件式を使って文字を1つ消すか、a + b = −c などに置き換える。', hint: '<i>b</i> + <i>c</i> = −<i>a</i>，<i>c</i> + <i>a</i> = −<i>b</i>，<i>a</i> + <i>b</i> = −<i>c</i> を使おう。', steps: [E[3], `値は ${nstr(E[2])}`],
        verify: v => [[1, 2], [3, -5], [-2, 7], [4, 1]].every(([a, b]) => near(v.toNumber(), E[1](a, b, -a - b))) });
  });

gen('T3L-4-3',
  () => {   // x + k²/x の最小値
    const k = ri(1, 6), m = pick([1, 1, 2, 3]), K = k * k * m;   // m x + K/x ≧ 2√(mK) = 2km
    return qMulti(`${X} &gt; 0 のとき、${m === 1 ? '' : m}${X} + ${fracHTML(K, X)} の最小値と、そのときの ${X} の値を求めなさい。`, [{ label: '最小値', answer: F_(2 * k * m) }, { label: 'x', answer: F_(k) }],
      { idea: '相加平均と相乗平均の関係：a &gt; 0，b &gt; 0 のとき a + b ≧ 2√(ab)，等号は a = b のとき。', hint: `${m === 1 ? '' : m}${X} × ${fracHTML(K, X)} = ${m * K} で、${X} が消える。`,
        steps: [`${m === 1 ? '' : m}${X} + ${fracHTML(K, X)} ≧ 2√(${m === 1 ? '' : m}${X} · ${fracHTML(K, X)}) = 2√${m * K} = ${2 * k * m}`, `等号は ${m === 1 ? '' : m}${X} = ${fracHTML(K, X)}，つまり ${X} = ${k} のとき`],
        verify: ([M, x]) => { const f = t => m * t + K / t; let mn = 1e9; for (let t = 0.01; t < 60; t += 0.01) mn = Math.min(mn, f(t)); return near(f(x.toNumber()), M.toNumber()) && M.toNumber() <= mn + 1e-9 && x.toNumber() > 0; } });
  },
  () => {   // (a + p/b)(b + q/a) の最小値
    const [p, q] = pick([[1, 4], [4, 1], [1, 9], [2, 8], [1, 1], [9, 1], [4, 9], [3, 12]]), s = Math.sqrt(p * q), M = p + q + 2 * s;
    return qNum(`<i>a</i> &gt; 0，<i>b</i> &gt; 0 のとき、(<i>a</i> + ${fracHTML(p, '<i>b</i>')})(<i>b</i> + ${fracHTML(q, '<i>a</i>')}) の最小値を求めなさい。`, F_(M),
      { idea: '展開してから、ab と pq/(ab) の組に相加平均・相乗平均の関係を使う。', hint: `展開すると <i>ab</i> + ${p + q} + ${fracHTML(p * q, '<i>ab</i>')}。`,
        steps: [`展開：<i>ab</i> + ${q} + ${p} + ${fracHTML(p * q, '<i>ab</i>')}`, `<i>ab</i> + ${fracHTML(p * q, '<i>ab</i>')} ≧ 2√${p * q} = ${2 * s}`, `最小値 ${p + q} + ${2 * s} = ${M}（<i>ab</i> = ${s} のとき）`],
        verify: v => { let mn = 1e9; for (let t = 0.01; t < 50; t += 0.005) mn = Math.min(mn, t + p + q + p * q / t); return near(v.toNumber(), (s + p + q + p * q / s)) && v.toNumber() <= mn + 1e-9; } });
  },
  () => {   // 大小比較
    const items = [['<i>a</i> + <i>b</i> を 2 で割ったもの', (a, b) => (a + b) / 2], ['√(<i>ab</i>)', (a, b) => Math.sqrt(a * b)], [fracHTML('2<i>ab</i>', '<i>a</i> + <i>b</i>'), (a, b) => 2 * a * b / (a + b)]];
    const nm = [fracHTML('<i>a</i> + <i>b</i>', 2), '√(<i>ab</i>)', fracHTML('2<i>ab</i>', '<i>a</i> + <i>b</i>')];
    const ord = o => ({ html: o.map(i => nm[i]).join(' &lt; '), key: 'O' + o.join(''), o });
    const all = perms([0, 1, 2], 3).map(ord), right = all.find(x => x.o.join('') === '210');
    const samp = [[5, 1], [9, 2], [3, 2.5], [100, 1]];
    return qChoice(`<i>a</i> &gt; <i>b</i> &gt; 0 のとき、${nm.join('，')} の大小を正しく表したものはどれですか。`, right, shuffle(all.filter(x => x !== right)),
      { idea: '相加平均 ≧ 相乗平均 ≧ 調和平均。a ≠ b なら等号は成り立たない。', hint: '<i>a</i> = 4，<i>b</i> = 1 などの数で計算して比べてみよう。',
        steps: [`例：<i>a</i> = 4，<i>b</i> = 1 で ${fracHTML(5, 2)}，2，${fracHTML(8, 5)}`, right.html],
        verifyOpt: w => samp.every(([a, b]) => { const v = w.o.map(i => items[i][1](a, b)); return v[0] < v[1] && v[1] < v[2]; }) });
  });

// ======== 体系数学3 論理・確率編 第5章 整数の性質 ========
const isPrime = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const factorize = n => { const f = []; for (let p = 2; p * p <= n; p++) { let k = 0; while (n % p === 0) { n /= p; k++; } if (k) f.push([p, k]); } if (n > 1) f.push([n, 1]); return f; };
const facStr = f => f.map(([p, k]) => k === 1 ? String(p) : sup(p, k)).join(' × ');
gen('T3L-5-1',
  () => {   // 約数の総和
    const a = ri(1, 4), b = ri(0, 2), c = ri(0, 1), N = 2 ** a * 3 ** b * 5 ** c; if (N < 12) return null;
    let s = 0; for (let d = 1; d <= N; d++) if (N % d === 0) s += d;
    const parts = [[2, a], [3, b], [5, c]].filter(t => t[1]);
    return qNum(`${N} の正の約数の総和を求めなさい。`, F_(s), { idea: 'N = p<sup>a</sup> q<sup>b</sup> … の約数の総和は (1 + p + … + p<sup>a</sup>)(1 + q + … + q<sup>b</sup>)…。', hint: `${N} = ${facStr(parts)}。`,
      steps: [`${N} = ${facStr(parts)}`, parts.map(([p, k]) => `(${Array.from({ length: k + 1 }, (_, i) => p ** i).join(' + ')})`).join(''), `= ${s}`],
      verify: v => { let t = 0; const ds = []; for (let d = 1; d * d <= N; d++) if (N % d === 0) { ds.push(d); if (d * d !== N) ds.push(N / d); } t = ds.reduce((x, y) => x + y, 0); return v.eq(F_(t)); } });
  },
  () => {   // 範囲の中の倍数
    const a = ri(6, 19), L = ri(1, 9) * 100, R = L + ri(2, 9) * 100 - 1, c = Math.floor(R / a) - Math.floor((L - 1) / a);
    return qNum(`${L} 以上 ${R} 以下の整数のうち、${a} の倍数は何個ありますか。`, F_(c), { post: ' 個', idea: '1 から R までの倍数の個数から、1 から L − 1 までの倍数の個数を引く。', hint: `${R} ÷ ${a} と ${L - 1} ÷ ${a} の商を使おう。`,
      steps: [`1〜${R}：${Math.floor(R / a)} 個，1〜${L - 1}：${Math.floor((L - 1) / a)} 個`, `${Math.floor(R / a)} − ${Math.floor((L - 1) / a)} = ${c}`], verify: v => { let k = 0; for (let x = L; x <= R; x++) if (x % a === 0) k++; return v.eq(F_(k)); } });
  },
  () => {   // 倍数の判定
    const m = pick([3, 4, 9, 8, 6]), mk = ok => { for (let t = 0; t < 200; t++) { const x = ri(1000, 99999); if ((x % m === 0) === ok) return x; } return null; };
    const r = mk(true), ws = [mk(false), mk(false), mk(false), mk(false)];
    const rule = { 3: '各位の数の和が 3 の倍数', 9: '各位の数の和が 9 の倍数', 4: '下2桁が 4 の倍数', 8: '下3桁が 8 の倍数', 6: '2 の倍数（一の位が偶数）かつ 3 の倍数' }[m];
    const o = x => ({ html: String(x), key: 'N' + x, x });
    return qChoice(`次のうち、${m} の倍数はどれですか。`, o(r), ws.map(o), { idea: `${m} の倍数の見分け方：${rule}。`, hint: rule + 'かどうか調べよう。', steps: [`${r}：${rule}`], verifyOpt: w => w.x % m === 0 });
  });

gen('T3L-5-2',
  () => {   // 素因数分解
    const ps = pick([[2, 3], [2, 5], [2, 3, 5], [2, 7], [3, 5], [2, 3, 7], [3, 7]]), f = ps.map(p => [p, ri(1, 3)]), N = f.reduce((s, [p, k]) => s * p ** k, 1); if (N > 3000) return null;
    const o = g => ({ html: facStr(g), key: 'F' + facStr(g), g });
    const w1 = f.map(([p, k], i) => [p, i === 0 ? k + 1 : k]), w2 = f.map(([p, k], i) => [p, i === f.length - 1 ? Math.max(1, k - 1) + (k === 1 ? 1 : 0) : k]);
    const w3 = f[0][0] === 2 && f[0][1] >= 2 ? [[4, Math.floor(f[0][1] / 2)], ...(f[0][1] % 2 ? [[2, 1]] : []), ...f.slice(1)] : [[f[0][0] * f[1][0], 1], ...f.map(([p, k]) => [p, k - 1]).filter(t => t[1])];
    const w4 = f.map(([p, k]) => [p, k === 1 ? 2 : 1]);
    return qChoice(`${N} を素因数分解したものはどれですか。`, o(f), [w1, w2, w3, w4].map(o),
      { idea: '小さい素数から順にわっていく。', hint: `${N} を 2，3，5，7 で順にわってみよう。`, steps: [`${N} = ${facStr(f)}`],
        verifyOpt: w => w.g.every(([p]) => isPrime(p)) && w.g.reduce((s, [p, k]) => s * p ** k, 1) === N });
  },
  () => {   // 平方数にする
    const f = pick([[2, 3], [2, 5], [3, 5], [2, 7], [2, 3, 5]]).map(p => [p, ri(1, 3)]), N = f.reduce((s, [p, k]) => s * p ** k, 1); if (N > 5000 || N < 20) return null;
    const k = f.filter(([, e]) => e % 2).reduce((s, [p]) => s * p, 1); if (k === 1) return null;
    return qNum(`${N} にできるだけ小さい自然数 <i>n</i> を掛けて、ある自然数の2乗にしたい。<i>n</i> を求めなさい。`, F_(k), { idea: '素因数分解して、指数がすべて偶数になるようにする。', hint: `${N} = ${facStr(f)}。指数が奇数の素因数を探そう。`,
      steps: [`${N} = ${facStr(f)}`, `指数が奇数：${f.filter(([, e]) => e % 2).map(t => t[0]).join('，')}`, `<i>n</i> = ${k}`], verify: v => { for (let n = 1; n < v.toNumber(); n++) if (Number.isInteger(Math.sqrt(N * n))) return false; return Number.isInteger(Math.sqrt(N * v.toNumber())); } });
  },
  () => {   // n! が 2 で何回割り切れるか
    const n = ri(8, 30), p = pick([2, 3, 5]); let e = 0, q = p; while (q <= n) { e += Math.floor(n / q); q *= p; }
    return qNum(`${n}! は ${p} で最大何回割り切れますか。（${n}! を素因数分解したときの ${p} の指数）`, F_(e), { post: ' 回', idea: `1 から ${n} までの ${p} の倍数の個数、${p}<sup>2</sup> の倍数の個数、…を足す。`, hint: `${n} ÷ ${p}，${n} ÷ ${p * p}，…の商を足そう。`,
      steps: [(() => { const r = []; let t = p; while (t <= n) { r.push(`${n} ÷ ${t === p ? p : sup(p, Math.round(Math.log(t) / Math.log(p)))} の商 ${Math.floor(n / t)}`); t *= p; } return r.join('，'); })(), `合計 ${e} 回`], verify: v => { let c = 0; for (let k = 2; k <= n; k++) { let x = k; while (x % p === 0) { x /= p; c++; } } return v.eq(F_(c)); } });
  });

gen('T3L-5-3',
  () => {   // 最大公約数と最小公倍数
    const g = ri(2, 12), a = g * ri(2, 9), b = g * ri(2, 9); if (a === b) return null; const G = gcd(a, b), L = a * b / G;
    return qMulti(`${a} と ${b} の最大公約数と最小公倍数を求めなさい。`, [{ label: '最大公約数', answer: F_(G) }, { label: '最小公倍数', answer: F_(L) }],
      { idea: '素因数分解して、共通する素因数の指数の小さいほう（最大公約数）・大きいほう（最小公倍数）を掛ける。', hint: `${a} = ${facStr(factorize(a))}，${b} = ${facStr(factorize(b))}。`,
        steps: [`${a} = ${facStr(factorize(a))}，${b} = ${facStr(factorize(b))}`, `最大公約数 ${G}，最小公倍数 ${L}`], verify: ([X1, X2]) => { let gg = 1; for (let d = 1; d <= Math.min(a, b); d++) if (a % d === 0 && b % d === 0) gg = d; let ll = Math.max(a, b); while (ll % a || ll % b) ll++; return X1.eq(F_(gg)) && X2.eq(F_(ll)); } });
  },
  () => {   // 最大公約数・最小公倍数ともう1つの数
    const g = ri(2, 15), x = ri(1, 9), y = pick([2, 3, 5, 7, 4, 9].filter(t => gcd(t, x) === 1 && t !== x)); const a = g * x, b = g * y, L = g * x * y;
    return qNum(`2つの自然数 ${a} と <i>n</i> の最大公約数が ${g}、最小公倍数が ${L} です。<i>n</i> を求めなさい。`, F_(b), { idea: '2数の積 = 最大公約数 × 最小公倍数。', hint: `${a} × <i>n</i> = ${g} × ${L}。`,
      steps: [`${a} × <i>n</i> = ${g} × ${L}`, `<i>n</i> = ${g * L} ÷ ${a} = ${b}`], verify: v => { const n = v.toNumber(); return Number.isInteger(n) && gcd(a, n) === g && a * n / gcd(a, n) === L; } });
  },
  () => {   // タイルで正方形
    const a = ri(2, 9) * pick([1, 2, 3]), b = ri(2, 9) * pick([1, 2, 3]); if (a === b) return null; const L = a * b / gcd(a, b);
    return qMulti(`縦 ${a} cm、横 ${b} cm の長方形のタイルを、同じ向きにすきまなく並べて、できるだけ小さい正方形を作ります。正方形の1辺の長さと、使うタイルの枚数を求めなさい。`, [{ label: '1辺', answer: F_(L), post: ' cm' }, { label: '枚数', answer: F_((L / a) * (L / b)), post: ' 枚' }],
      { idea: '正方形の1辺は、縦の長さと横の長さの公倍数。いちばん小さいのは最小公倍数。', hint: `${a} と ${b} の最小公倍数を求めよう。`,
        steps: [`1辺 = ${a} と ${b} の最小公倍数 = ${L} cm`, `枚数 = (${L} ÷ ${a}) × (${L} ÷ ${b}) = ${(L / a) * (L / b)}`], verify: ([S, N]) => { let s = 1; while (s % a || s % b) s++; return S.eq(F_(s)) && N.eq(F_((s / a) * (s / b))); } });
  });

gen('T3L-5-4',
  () => {   // 余りの計算
    const m = ri(5, 9), r1 = ri(1, m - 1), r2 = ri(1, m - 1), kind = pick(['和', '積', '2乗']);
    const ans = kind === '和' ? (r1 + r2) % m : kind === '積' ? (r1 * r2) % m : (r1 * r1) % m;
    return qNum(kind === '2乗' ? `整数 <i>a</i> を ${m} で割ると ${r1} 余ります。<i>a</i><sup>2</sup> を ${m} で割った余りを求めなさい。` : `整数 <i>a</i>，<i>b</i> を ${m} で割ると、余りはそれぞれ ${r1}，${r2} です。${kind === '和' ? '<i>a</i> + <i>b</i>' : '<i>ab</i>'} を ${m} で割った余りを求めなさい。`, F_(ans),
      { idea: '余りどうしで計算して、最後にもう一度わった余りを求めればよい。', hint: kind === '和' ? `${r1} + ${r2} を ${m} で割った余り。` : kind === '積' ? `${r1} × ${r2} を ${m} で割った余り。` : `${r1}<sup>2</sup> を ${m} で割った余り。`,
        steps: [kind === '和' ? `${r1} + ${r2} = ${r1 + r2}` : kind === '積' ? `${r1} × ${r2} = ${r1 * r2}` : `${r1}<sup>2</sup> = ${r1 * r1}`, `${m} で割った余り ${ans}`],
        verify: v => [3, 11, 25].every(q => { const a = m * q + r1, b = m * (q + 4) + r2; const val = kind === '和' ? a + b : kind === '積' ? a * b : a * a; return v.eq(F_(val % m)); }) });
  },
  () => {   // k^n を m で割った余り
    const k = pick([2, 3, 7, 5, 4]), n = ri(20, 100), m = pick([3, 5, 7, 9, 10].filter(t => t !== k));
    let r = 1; const seq = []; for (let i = 1; i <= n; i++) { r = (r * k) % m; if (i <= 8) seq.push(r); }
    return qNum(`${k}<sup>${n}</sup> を ${m} で割った余りを求めなさい。`, F_(r), { idea: `${k}<sup>1</sup>，${k}<sup>2</sup>，… を ${m} で割った余りを順に調べると、繰り返しが見つかる。`, hint: `余り：${seq.join('，')}，… の繰り返しを使おう。`,
      steps: [`余りの並び：${seq.join('，')}，…`, `${k}<sup>${n}</sup> を ${m} で割った余りは ${r}`], verify: v => v.eq(F_(Number(BigInt(k) ** BigInt(n) % BigInt(m)))) });
  },
  () => {   // m で割ると r 余る最小の3桁の数
    const m = ri(6, 23), r = ri(1, m - 1); let x = 100; while (x % m !== r) x++;
    return qNum(`${m} で割ると ${r} 余る3桁の自然数のうち、最も小さい数を求めなさい。`, F_(x), { idea: `${m}<i>k</i> + ${r} の形の数。100 以上になる最小の <i>k</i> を探す。`, hint: `100 ÷ ${m} を計算して考えよう。`,
      steps: [`${m} × ${(x - r) / m} + ${r} = ${x}`], verify: v => { const n = v.toNumber(); if (n < 100 || n % m !== r) return false; for (let y = 100; y < n; y++) if (y % m === r) return false; return true; } });
  });

gen('T3L-5-5',
  () => {   // 互除法
    const g = ri(3, 30), a0 = ri(10, 60), b0 = ri(10, 60); if (gcd(a0, b0) !== 1) return null; const a = g * Math.max(a0, b0), b = g * Math.min(a0, b0); if (a === b) return null;
    const chain = []; let x = a, y = b; while (y) { chain.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; }
    return qNum(`互除法を使って、${a} と ${b} の最大公約数を求めなさい。`, F_(g), { idea: 'a を b で割った余りを r とすると、a と b の最大公約数 = b と r の最大公約数。余りが 0 になるまで繰り返す。', hint: `${a} を ${b} で割った余りから始めよう。`,
      steps: [...chain, `最大公約数 ${g}`], verify: v => { let gg = 1; for (let d = 1; d <= b; d++) if (a % d === 0 && b % d === 0) gg = d; return v.eq(F_(gg)); } });
  },
  () => {   // 互除法で最小公倍数
    const g = ri(3, 25), p = ri(5, 30), q = ri(5, 30); if (gcd(p, q) !== 1 || p === q) return null; const a = g * p, b = g * q, L = g * p * q; if (L > 100000) return null;
    return qNum(`${a} と ${b} の最小公倍数を求めなさい。`, F_(L), { idea: '最小公倍数 = 2数の積 ÷ 最大公約数。最大公約数は互除法で求める。', hint: `まず ${a} と ${b} の最大公約数を互除法で求めよう。`,
      steps: [`最大公約数 ${g}`, `${a} × ${b} ÷ ${g} = ${L}`], verify: v => { const n = v.toNumber(); if (n % a || n % b) return false; for (let k = Math.max(a, b); k < n; k += Math.max(a, b)) if (k % a === 0 && k % b === 0) return false; return true; } });
  });

gen('T3L-5-6',
  () => {   // 一般解
    const a = ri(2, 9), b = ri(2, 11); if (gcd(a, b) !== 1 || a === b) return null; const c = nz(-4, 9);
    let x0 = 0; while (((c - a * x0) % b + b) % b !== 0) x0++; const y0 = (c - a * x0) / b;
    const sol = (X0, dx, Y0, dy) => ({ html: `${X} = ${lcH([[dx, '<i>k</i>'], [X0, '']]) || '0'}，<i>y</i> = ${lcH([[dy, '<i>k</i>'], [Y0, '']]) || '0'}（<i>k</i> は整数）`, key: `G${X0},${dx},${Y0},${dy}`, X0, dx, Y0, dy });
    const right = sol(x0, b, y0, -a);
    const wr = [sol(x0, a, y0, -b), sol(x0, b, y0, a), sol(x0 + 1, b, y0, -a), sol(x0, 2 * b, y0, -2 * a), sol(y0, b, x0, -a)];
    return qChoice(`方程式 ${a}${X} + ${b}<i>y</i> = ${nstr(c)} のすべての整数解を表したものはどれですか。`, right, wr,
      { idea: '1組の解 (x<sub>0</sub>, y<sub>0</sub>) を見つけ、a(x − x<sub>0</sub>) = −b(y − y<sub>0</sub>) の形にする。a と b が互いに素なので x − x<sub>0</sub> は b の倍数。', hint: `まず ${X} = 0，1，2，…と入れて、<i>y</i> が整数になる組を1つ見つけよう。`,
        steps: [`1組の解：${X} = ${x0}，<i>y</i> = ${nstr(y0)}`, `${a}(${X} − ${x0}) = −${b}(<i>y</i> ${y0 < 0 ? '+ ' + (-y0) : '− ' + y0})`, right.html],
        verifyOpt: w => a * w.X0 + b * w.Y0 === c && a * w.dx + b * w.dy === 0 && Math.abs(w.dx) === b });
  },
  () => {   // 自然数の解の個数
    const a = ri(2, 7), b = ri(3, 9), c = ri(30, 90); if (a === b) return null;
    const sols = []; for (let x = 1; a * x < c; x++) if ((c - a * x) % b === 0 && (c - a * x) / b >= 1) sols.push([x, (c - a * x) / b]); if (!sols.length) return null;
    return qNum(`方程式 ${a}${X} + ${b}<i>y</i> = ${c} を満たす自然数の組 (${X}, <i>y</i>) は何組ありますか。`, F_(sols.length), { post: ' 組', idea: '<i>y</i> ≧ 1 となる範囲で、<i>x</i> を順に調べる（一般解を使ってもよい）。', hint: `${b}<i>y</i> = ${c} − ${a}${X} が ${b} の倍数で正になる ${X} を探そう。`,
      steps: [`(${X}, <i>y</i>) = ${sols.map(([x, y]) => `(${x}, ${y})`).join('，')}`, `${sols.length} 組`], verify: v => { let k = 0; for (let x = 1; x <= c; x++) for (let y = 1; y <= c; y++) if (a * x + b * y === c) k++; return v.eq(F_(k)); } });
  },
  () => {   // 最小の正の x
    const a = ri(3, 17), b = ri(5, 23); if (gcd(a, b) !== 1 || a === b) return null; let x = 1; while ((1 - a * x) % b !== 0) x++;
    return qNum(`方程式 ${a}${X} + ${b}<i>y</i> = 1 を満たす整数 ${X}，<i>y</i> のうち、${X} が最小の正の数となるときの ${X} の値を求めなさい。`, F_(x), { idea: '互除法を逆にたどるか、x = 1，2，… と順に入れて (1 − ' + a + 'x) が ' + b + ' の倍数になるものを探す。', hint: `${a}${X} を ${b} で割った余りが 1 になる ${X} を探そう。`,
      steps: [`${a} × ${x} = ${a * x} = ${b} × ${(a * x - 1) / b} + 1`, `${X} = ${x}，<i>y</i> = ${nstr((1 - a * x) / b)}`], verify: v => { const n = v.toNumber(); if (n < 1 || (1 - a * n) % b !== 0) return false; for (let t = 1; t < n; t++) if ((1 - a * t) % b === 0) return false; return true; } });
  });

const SUB = n => `<sub>(${n})</sub>`;
gen('T3L-5-7',
  () => {   // n 進法 → 10進法
    const base = pick([2, 2, 3, 5, 4]), len = base === 2 ? ri(4, 7) : ri(3, 4); let s = String(ri(1, base - 1)); for (let i = 1; i < len; i++) s += ri(0, base - 1);
    const N = parseInt(s, base);
    return qNum(`${s}${SUB(base)} を10進法で表しなさい。`, F_(N), { idea: `${base} 進法では、右から 1 の位、${base} の位、${base}<sup>2</sup> の位、…。`, hint: `各桁の数 × ${base} の何乗かを計算して足そう。`,
      steps: [s.split('').map((d, i) => `${d}×${sup(base, len - 1 - i)}`).join(' + ') + ` = ${N}`], verify: v => v.eq(F_([...s].reduce((acc, d) => acc * base + Number(d), 0))) });
  },
  () => {   // 10進法 → n 進法
    const base = pick([2, 2, 3, 5]), N = base === 2 ? ri(9, 31) : ri(10, 120), s = N.toString(base);
    const divs = []; let x = N; while (x) { divs.push(`${x} ÷ ${base} = ${Math.floor(x / base)} 余り ${x % base}`); x = Math.floor(x / base); }
    return qNum(`10進法の ${N} を ${base} 進法で表しなさい。（数字だけ入力）`, F_(Number(s)), { post: SUB(base), idea: `${base} で割っていき、余りを下から順に並べる。`, hint: `${N} ÷ ${base} の余りから始めよう。`,
      steps: [...divs, `余りを下から読んで ${s}${SUB(base)}`], verify: v => { const t = String(v.toNumber()); return /^\d+$/.test(t) && [...t].every(d => Number(d) < base) && parseInt(t, base) === N; } });
  },
  () => {   // 2進法のたし算
    const a = ri(3, 16), b = ri(3, 15), sa = a.toString(2), sb = b.toString(2), s = (a + b).toString(2);
    return qNum(`2進法で計算しなさい。答えも2進法で表しなさい。（数字だけ入力）<br>${sa}${SUB(2)} + ${sb}${SUB(2)}`, F_(Number(s)), { post: SUB(2), idea: '2進法では 1 + 1 = 10 で、くり上がる。10進法に直して計算してから2進法に戻してもよい。', hint: `10進法に直すと ${a} + ${b}。`,
      steps: [`${sa}${SUB(2)} = ${a}，${sb}${SUB(2)} = ${b}`, `${a} + ${b} = ${a + b} = ${s}${SUB(2)}`], verify: v => { const t = String(v.toNumber()); return /^[01]+$/.test(t) && parseInt(t, 2) === parseInt(sa, 2) + parseInt(sb, 2); } });
  });

// =========================================================================
//  体系数学4（指数・対数／微分・積分／数列／統計的な推測／平面・空間のベクトル）  v2.3.0
//  ・1〜3巻と同じく、問題はすべて自作。数はランダム。答えは別の方法で確かめる（verify）。
//  ・ベクトルは <span class="vec">AB</span>（数学トレーナー.html の .vec で上に矢印）。
//  ・図：グラフ（面積・体積）は plotFig、平面の図は Fig と F.vec（矢印）、空間は fig3。
//  ・正規分布表：P(0 ≦ Z ≦ z) を z = 0.00〜3.99 で小数第4位まで（NTAB）。印刷の表と同じ値。
// =========================================================================
const VEC = n => `<span class="vec">${n}</span>`;
const vA = VEC('<i>a</i>'), vB = VEC('<i>b</i>'), vC = VEC('<i>c</i>'), vP = VEC('<i>p</i>'), vN = VEC('<i>n</i>'), vX = VEC('<i>x</i>'), vD = VEC('<i>d</i>');
const Zi = '<i>z</i>', Ni = '<i>n</i>', Ki = '<i>k</i>', Ti = '<i>t</i>';
const cmp2 = (x, y) => `(${fh(x instanceof Fr ? x : F_(x))}, ${fh(y instanceof Fr ? y : F_(y))})`;
const cmp3 = (x, y, z) => `(${[x, y, z].map(v => fh(v instanceof Fr ? v : F_(v))).join(', ')})`;
const nearT = (a, b, t) => Math.abs(a - b) <= t;
/** シンプソン法の数値積分（検算用） */
function simp(f, a, b, n = 400) { if (a === b) return 0; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }
/** 数値微分（検算用） */
const dnum = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
/** 係数の列（高い次数から）→ 数の関数 */
const polyF = cs => t => cs.reduce((s, c) => s * t + (c instanceof Fr ? c.toNumber() : c), 0);
/** 係数の列 → 図に書く文字（x² など。HTML なし） */
function polyTxt(cs, v = 'x') {
  const SUPC = { 2: '²', 3: '³', 4: '⁴' }; const n = cs.length - 1; let s = '';
  cs.forEach((c0, i) => { const c = c0 instanceof Fr ? c0 : F_(c0); if (c.n === 0) return; const e = n - i, a = c.abs();
    const coef = e > 0 && a.eq(F_(1)) ? '' : (a.isInt() ? String(a.n) : `${a.n}/${a.d}`);
    const body = coef + (e === 0 ? '' : v + (e > 1 ? SUPC[e] : ''));
    s += s ? ` ${c.isNeg() ? '−' : '+'} ${body}` : (c.isNeg() ? '−' : '') + body; });
  return s || '0';
}
// ---- 正規分布表 ----
function phi0(z) {   // P(0 ≦ Z ≦ z) = erf(z/√2)/2（級数。z ≦ 4 で十分な精度）
  const x = z / Math.SQRT2; let term = x, s = x;
  for (let n = 1; n < 120; n++) { term *= -x * x / n; const add = term / (2 * n + 1); s += add; if (Math.abs(add) < 1e-17) break; }
  return s / Math.sqrt(Math.PI);
}
const NTAB = Array.from({ length: 400 }, (_, i) => Math.round(phi0(i / 100) * 1e4) / 1e4);
const ntab = z => NTAB[Math.round(Math.abs(z) * 100)];
const p4 = v => F_(Math.round(v * 1e4), 1e4);   // 小数第4位までの数を分数に
const z2 = v => (Math.round(v * 100) / 100).toFixed(2);
/** 正規分布表の一部（ヒント用）：z の行を表にする */
function ntabHTML(zs) {
  zs = [...new Set(zs.map(z => Math.round(Math.abs(z) * 100)))].sort((a, b) => a - b);
  return htable(['<i>z</i>', 'p(<i>z</i>)'], zs.map(k => [(k / 100).toFixed(2), NTAB[k].toFixed(4)])) + '<div class="sub" style="text-align:center">p(<i>z</i>) は P(0 ≦ <i>Z</i> ≦ <i>z</i>)（正規分布表の値）</div>';
}
/** 標準正規分布の密度を数値積分した確率（検算用。表とは別の方法） */
const normP = (a, b) => simp(t => Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI), a, b, 2000);
// ---- 2次元・3次元のベクトル（数） ----
const vadd = (p, q) => p.map((v, i) => v + q[i]), vsub = (p, q) => p.map((v, i) => v - q[i]), vsc = (p, k) => p.map(v => v * k);
const vdot = (p, q) => p.reduce((s, v, i) => s + v * q[i], 0), vlen = p => Math.sqrt(vdot(p, p));
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rvec = n => Array.from({ length: n }, () => Math.random() * 6 - 3);
const vnear = (p, q, t = 1e-7) => p.every((v, i) => Math.abs(v - q[i]) <= t * Math.max(1, Math.abs(q[i])));
/** 係数 s, t の組を「s a + t b」の形に（a, b はベクトルの HTML） */
function combH(cs, names) { return lcH(cs.map((c, i) => [c, ' ' + names[i]])).replace(/ <span/g, '<span').replace(/^ /, ''); }
/** √ を含む長さ：答えは係数、入力のうしろに √m（m = 1 なら何もなし） */
function rootAns(sq) { const [a, b] = sqrtSimp(sq); return { coef: F_(a), post: b === 1 ? '' : '√' + b, html: b === 1 ? String(a) : rad(a, b), m: b }; }
// ---- グラフの図（面積・体積） ----
//  o = { x0, x1, curves:[{ f, label }], fills:[{ lo, hi, a, b }], area（塗った部分の面積：検算用）, marks:[x…]（x 軸の上の点） }
//  縦の目もりだけ縮める／のばすことがある（ky）。塗った部分の面積は ky で割って、答えと等しいか図の中で確かめる（claim eq）。
function plotFig(o) {
  const F = Fig({ aria: o.aria || 'グラフ', w: 300, h: 230, pad: 24 });
  const X0 = Math.min(o.x0, 0), X1 = Math.max(o.x1, 0), N = 72;
  let ylo = 0, yhi = 0;
  for (const c of o.curves) for (let i = 0; i <= N; i++) { const x = o.x0 + (o.x1 - o.x0) * i / N, y = c.f(x); ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); }
  const ky = o.ky || Math.max(0.04, Math.min(4, 0.72 * (X1 - X0) / Math.max(yhi - ylo, 1e-9))), W = X1 - X0, Hh = (yhi - ylo) * ky;
  F.P('xa', X0 - 0.1 * W, 0, false).P('xb', X1 + 0.16 * W, 0, false).P('ya', 0, ylo * ky - 0.1 * Hh, false).P('yb', 0, yhi * ky + 0.16 * Hh, false);
  F.vec('xa', 'xb', 'thin').vec('ya', 'yb', 'thin');
  F.text(X1 + 0.16 * W, -0.07 * Hh, 'x', FC.aux).text(-0.06 * W, yhi * ky + 0.16 * Hh, 'y', FC.aux);
  let area2 = 0;
  (o.fills || []).forEach((r, k) => {
    const ns = [], M = 48;
    for (let i = 0; i <= M; i++) { const x = r.a + (r.b - r.a) * i / M; F.P(`h${k}_${i}`, x, r.hi(x) * ky, false); ns.push(`h${k}_${i}`); }
    for (let i = M; i >= 0; i--) { const x = r.a + (r.b - r.a) * i / M; F.P(`l${k}_${i}`, x, r.lo(x) * ky, false); ns.push(`l${k}_${i}`); }
    F.fillPoly(ns);
    const q = ns.map(n => F.pts[n]); let A = 0; for (let i = 0; i < q.length; i++) { const u = q[i], w = q[(i + 1) % q.length]; A += u[0] * w[1] - u[1] * w[0]; } area2 += Math.abs(A) / 2;
  });
  o.curves.forEach((c, k) => {   // c.x0・c.x1 があれば（半円など）その間だけをかく。端で急に立ち上がるので、端ほど細かく点をとる（2026-12-23 v2.5）
    const cx = i => c.x0 === undefined ? o.x0 + (o.x1 - o.x0) * i / N : (c.x0 + c.x1) / 2 - (c.x1 - c.x0) / 2 * Math.cos(Math.PI * i / N);
    for (let i = 0; i <= N; i++) { const x = cx(i); F.P(`c${k}_${i}`, x, c.f(x) * ky, false); if (i) F.seg(`c${k}_${i - 1}`, `c${k}_${i}`, k ? 'hl' : undefined); }
    if (c.label) { const t = c.at !== undefined ? c.at : (k ? 0.12 : 0.88), x = o.x0 + (o.x1 - o.x0) * t; F.text(x, c.f(x) * ky + (c.dy || 0.09) * Hh, c.label, k ? FC.hl : FC.text, 12); }
  });
  F.P('O', 0, 0, true, 225);
  (o.marks || []).forEach((m, i) => F.P(m.name, m.x, (m.y || 0) * ky, true, m.dir || 270));
  if (o.area !== undefined) F.claim({ k: 'eq', a: area2 / ky, b: o.area, what: '塗った部分の面積' });
  return F.done();
}
// ---- 空間の図：(x, y, z) → 斜めに見た平面の点（y が奥行き） ----
const prj3 = ([x, y, z]) => [x + 0.55 * y * Math.cos(d2r(35)), z + 0.55 * y * Math.sin(d2r(35))];
/** 直方体 ABCD-EFGH（A 手前左下、B 手前右下、C 奥右下、D 奥左下、E〜H はその上）。D に集まる辺は点線 */
function figBox(w, d, h, o = {}) {
  const V = { A: [0, 0, 0], B: [w, 0, 0], C: [w, d, 0], D: [0, d, 0], E: [0, 0, h], F: [w, 0, h], G: [w, d, h], H: [0, d, h] };
  const F = Fig({ aria: o.aria || '直方体の図', h: 200 });
  const dirs = { A: 225, B: 315, C: 0, D: 160, E: 180, F: 300, G: 45, H: 135 };
  for (const [n, p] of Object.entries(V)) F.Q(n, prj3(p), true, dirs[n]);
  for (const [a, b] of [['A', 'D'], ['C', 'D'], ['D', 'H']]) F.seg(a, b, 'dash');
  for (const [a, b] of [['A', 'B'], ['B', 'C'], ['A', 'E'], ['B', 'F'], ['C', 'G'], ['E', 'F'], ['F', 'G'], ['G', 'H'], ['H', 'E']]) F.seg(a, b);
  for (const [a, b, st] of (o.vecs || [])) F.vec(a, b, st);
  return { F, V };
}

// ======== 体系数学4 第1章 指数関数と対数関数 ========
const LG = (b, x) => `log<sub>${b}</sub> ${x}`;
const rootH = (n, inner) => n === 2 ? `√${inner}` : `<sup>${n}</sup>√${inner}`;
const expH = e => e.isInt() ? nstr(e.n) : `${e.isNeg() ? MINUS : ''}${Math.abs(e.n)}/${e.d}`;   // 肩の数（分数は 2/3 の形）
const powE = (b, e) => `${b}<sup>${expH(e)}</sup>`;
const L2 = 0.3010, L3 = 0.4771;
const bigDigits = n => n.toString().length;

gen('T4-1-1',
  () => {   // a^(m/n) の値
    const n = pick([2, 3, 4]), c = n === 4 ? pick([2, 3]) : n === 3 ? pick([2, 3, 4, 5]) : pick([2, 3, 4, 5, 6, 7]);
    let m; do { m = nz(-3, 3); } while (gcd(Math.abs(m), n) !== 1 || Math.abs(m) >= n + 2);
    const b = c ** n, e = F_(m, n), ans = m > 0 ? F_(c ** m) : F_(1, c ** -m);
    if (Math.abs(c ** Math.abs(m)) > 250) return null;
    return qNum('次の値を求めなさい。', ans, { expr: powE(b, e), idea: `a<sup>m/n</sup> = (<sup>n</sup>√a)<sup>m</sup>。${b} = ${c}<sup>${n}</sup> とみると計算しやすい。`,
      hint: `${b} = ${c}<sup>${n}</sup> だから、${powE(b, e)} = (${c}<sup>${n}</sup>)<sup>${expH(e)}</sup> = ${c}<sup>${nstr(m)}</sup>。${m < 0 ? '指数が負なら逆数になるよ。' : ''}`,
      steps: [`${powE(b, e)} = (${c}<sup>${n}</sup>)<sup>${expH(e)}</sup>`, `= ${c}<sup>${n} × (${expH(e)})</sup> = ${c}<sup>${nstr(m)}</sup>`, `= ${fh(ans)}`],
      verify: v => !v.isNeg() && v.n !== 0 && (m > 0 ? v.pow(n).eq(F_(b).pow(m)) : v.pow(n).mul(F_(b).pow(-m)).eq(F_(1))) });
  },
  () => {   // 指数法則：a^p × a^q ÷ a^r = a^□
    const E = [F_(1, 2), F_(1, 3), F_(2, 3), F_(1, 4), F_(3, 4), F_(1, 6), F_(5, 6), F_(3, 2), F_(4, 3)];
    const [p, q, r] = pickN(E, 3), a = pick(['<i>a</i>', '2', '3', '5']), num = a === '<i>a</i>' ? 2.7 : Number(a);
    const ans = p.add(q).sub(r);
    const show = e => Math.random() < 0.5 && e.n < e.d * 2 ? rootH(e.d, e.n === 1 ? a : `${a}<sup>${e.n}</sup>`) : powE(a, e);
    const expr = `${show(p)} × ${show(q)} ÷ ${show(r)}`;
    return qNum(`次の式を ${a}<sup>□</sup> の形で表すとき、□ に入る数を求めなさい。${a === '<i>a</i>' ? '（<i>a</i> &gt; 0）' : ''}`, ans, { expr,
      idea: '累乗根は指数に直す（<sup>n</sup>√a<sup>m</sup> = a<sup>m/n</sup>）。掛け算は指数のたし算、割り算は指数の引き算。',
      hint: `${rootH(3, a + '<sup>2</sup>')} = ${powE(a, F_(2, 3))} のように、まず全部を ${a}<sup>○</sup> の形にしよう。`,
      steps: [`${powE(a, p)} × ${powE(a, q)} ÷ ${powE(a, r)}`, `= ${a}<sup>${expH(p)} + ${expH(q)} − ${expH(r)}</sup>`, `= ${powE(a, ans)}`],
      verify: v => near(Math.pow(num, v.toNumber()), Math.pow(num, p.toNumber()) * Math.pow(num, q.toNumber()) / Math.pow(num, r.toNumber())) });
  },
  () => {   // 累乗根の掛け算 ⁿ√x × ⁿ√y
    const n = pick([2, 3, 3, 4]), k = n === 4 ? pick([2, 3, 6]) : n === 3 ? ri(2, 6) : ri(4, 15), N = k ** n;
    const ds = []; for (let d = 2; d < N; d++) if (N % d === 0) { const e = N / d; if (d <= e && Math.round(Math.pow(d, 1 / n)) ** n !== d) ds.push(d); }
    if (!ds.length) return null;
    const x = pick(ds), y = N / x, sw = Math.random() < 0.5;
    const expr = `${rootH(n, sw ? y : x)} × ${rootH(n, sw ? x : y)}`;
    return qNum('次の値を求めなさい。', F_(k), { expr, idea: `${rootH(n, 'a')} × ${rootH(n, 'b')} = ${rootH(n, 'ab')}。中を掛けて、${n}乗の形を探す。`,
      hint: `中の数を掛けると ${N}。${N} は何の ${n} 乗かな？`, steps: [`${expr} = ${rootH(n, `${x} × ${y}`)} = ${rootH(n, N)}`, `= ${rootH(n, `${k}<sup>${n}</sup>`)} = ${k}`],
      verify: v => !v.isNeg() && v.pow(n).eq(F_(x * y)) });
  });

gen('T4-1-2',
  () => {   // 累乗根の大小（いちばん大きい／小さい）
    const c = pick([2, 3]), E = c === 2 ? [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [3, 2], [4, 3], [5, 4], [2, 5], [3, 5], [4, 5]] : [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [3, 2], [4, 3], [2, 5]];
    const four = pickN(E, 4), big = Math.random() < 0.5;
    const opt = ([m, n]) => { const inner = c ** m, h = n === 1 ? String(inner) : rootH(n, inner); return valOpt(h, Math.pow(c, m / n)); };
    const os = four.map(opt), vals = os.map(o => o.val);
    if (new Set(vals.map(v => v.toFixed(6))).size < 4) return null;
    const t = big ? Math.max(...vals) : Math.min(...vals), right = os[vals.indexOf(t)];
    return chooseVal(`次の4つの数のうち、いちばん${big ? '大きい' : '小さい'}ものを選びなさい。`, right, os.filter(o => o !== right), t,
      { expr: os.map(o => o.html).join('，　'), idea: `どれも ${c}<sup>○</sup> の形に直せる。底 ${c} は 1 より大きいので、指数が大きいほど大きい。`,
        hint: `${rootH(3, c ** 2)} = ${c}<sup>2/3</sup> のように、全部を ${c}<sup>○</sup> にして指数を比べよう。`,
        steps: four.map(([m, n]) => `${n === 1 ? c ** m : rootH(n, c ** m)} = ${c}<sup>${m}/${n}</sup>`).concat([`指数がいちばん${big ? '大きい' : '小さい'}のは ${right.html}`]) });
  },
  () => {   // 指数方程式  (c^s)^(px+q) = c^t
    const c = pick([2, 3, 5]), s = c === 5 ? pick([1, 2]) : pick([1, 2, 3]), base = c ** s, t = ri(-3, c === 2 ? 6 : 4), p = pick([1, 1, 2]), q = ri(-2, 2);
    if (t === 0 && q === 0) return null;
    const rhs = t >= 0 ? F_(c ** t) : F_(1, c ** -t), ans = F_(t, s).sub(F_(q)).div(F_(p));
    const ex = P.lin(p, q).html();
    return qNum('次の方程式を解きなさい。', ans, { pre: X + ' =', expr: `${base}<sup>${ex}</sup> = ${fh(rhs)}`,
      idea: `両辺を同じ底 ${c} の累乗で表し、指数どうしを等しいとおく。`, hint: `${s > 1 ? base + ' = ' + c + '<sup>' + s + '</sup>、' : ''}${fh(rhs)} = ${c}<sup>${nstr(t)}</sup> と表そう。`,
      steps: [`${c}<sup>${s > 1 ? s + '(' + ex + ')' : ex}</sup> = ${c}<sup>${nstr(t)}</sup>`, `${s > 1 ? s + '(' + ex + ')' : ex} = ${nstr(t)}`, `${X} = ${fh(ans)}`],
      verify: v => near(Math.pow(base, p * v.toNumber() + q), rhs.toNumber()) });
  },
  () => {   // 指数不等式
    const b0 = pick([2, 3]), inv = Math.random() < 0.5, t = inv ? ri(-3, 1) : ri(-1, 4), q = ri(-2, 2), op = pick(['&gt;', '&lt;', '≧', '≦']);
    const base = inv ? `(${fracHTML(1, b0)})` : String(b0), bv = inv ? 1 / b0 : b0, rhs = inv ? (t <= 0 ? F_(b0 ** -t) : F_(1, b0 ** t)) : (t >= 0 ? F_(b0 ** t) : F_(1, b0 ** -t));
    const ex = q === 0 ? X : P.lin(1, q).html(), bound = t - q;
    const flip = { '&gt;': '&lt;', '&lt;': '&gt;', '≧': '≦', '≦': '≧' }, ans = inv ? flip[op] : op;
    const cmpF = { '&gt;': (a, b) => a > b, '&lt;': (a, b) => a < b, '≧': (a, b) => a >= b, '≦': (a, b) => a <= b };
    const truth = x => { const v = Math.pow(bv, x + q), r = rhs.toNumber(), eq = Math.abs(v - r) < 1e-9 * Math.max(1, r); return op === '&gt;' || op === '&lt;' ? !eq && cmpF[op](v, r) : eq || cmpF[op](v, r); };
    const o = (sym, k) => ivOpt(`${X} ${sym} ${nstr(k)}`, x => cmpF[sym](x, k));
    const right = o(ans, bound), wr = [o(flip[ans], bound), o(ans, t + q), o(flip[ans], t + q), o(ans, -bound)];
    return chooseIv('次の不等式を解きなさい。', right, wr, truth, GRID(-12, 12, 0.25),
      { expr: `${base}<sup>${ex}</sup> ${op} ${fh(rhs)}`, idea: inv ? '底が 1 より小さいときは、指数の大小と値の大小が逆になる（不等号の向きが変わる）。' : '底が 1 より大きいときは、指数の大小と値の大小が同じ。',
        hint: `右辺を ${base}<sup>${nstr(t)}</sup> と表して、指数を比べよう。${inv ? '底が 1 より小さいので不等号の向きに注意。' : ''}`,
        steps: [`${base}<sup>${ex}</sup> ${op} ${base}<sup>${nstr(t)}</sup>`, `底 ${inv ? '&lt; 1 なので向きが変わる' : '&gt; 1 なので向きはそのまま'}：${ex} ${ans} ${nstr(t)}`, right.html] });
  },
  () => {   // 置きかえ：4^x + (m − 2^k)·2^x − m·2^k = 0（t = 2^x > 0）
    const c = pick([2, 3]), k = ri(0, c === 2 ? 3 : 2), A = c ** k, m = ri(1, 6), B = m - A, C = -m * A;
    const big = `${c * c}<sup>${X}</sup>`, sm = `${c}<sup>${X}</sup>`;
    const expr = `${big} ${B === 0 ? '' : (B < 0 ? MINUS : '+') + ' ' + (Math.abs(B) === 1 ? '' : Math.abs(B) + '·') + sm} ${C < 0 ? MINUS : '+'} ${Math.abs(C)} = 0`;
    const f = x => Math.pow(c * c, x) + B * Math.pow(c, x) + C;
    return qNum('次の方程式を解きなさい。', F_(k), { pre: X + ' =', expr, idea: `${sm} = <i>t</i> とおくと <i>t</i> の2次方程式になる。<i>t</i> &gt; 0 に注意。`,
      hint: `${big} = (${sm})<sup>2</sup>。<i>t</i> = ${sm} とおいて因数分解しよう。`,
      steps: [`<i>t</i> = ${sm}（<i>t</i> &gt; 0）とおくと <i>t</i><sup>2</sup> ${B === 0 ? '' : (B < 0 ? MINUS : '+') + ' ' + (Math.abs(B) === 1 ? '' : Math.abs(B)) + '<i>t</i>'} ${C < 0 ? MINUS : '+'} ${Math.abs(C)} = 0`, `(<i>t</i> ${MINUS} ${A})(<i>t</i> + ${m}) = 0`, `<i>t</i> &gt; 0 より <i>t</i> = ${A}、つまり ${sm} = ${A}`, `${X} = ${k}`],
      verify: v => Math.abs(f(v.toNumber())) < 1e-9 });
  });

gen('T4-1-3',
  () => {   // log の値
    const c = pick([2, 3, 5]), s = c === 5 ? 1 : pick([1, 1, 2, 3]), inv = Math.random() < 0.25, t = ri(-3, c === 2 ? 6 : 4);
    if (s === 3 && c === 3) return null;
    const bH = inv ? `1/${c ** s}` : String(c ** s), bv = inv ? 1 / c ** s : c ** s;
    const arg = t >= 0 ? F_(c ** t) : F_(1, c ** -t), ans = F_(inv ? -t : t, s);
    return qNum('次の値を求めなさい。', ans, { expr: LG(bH, fh(arg)), idea: 'log<sub>a</sub> M = p ⇔ a<sup>p</sup> = M。底と真数を同じ数の累乗で表す。',
      hint: `${bH} を何乗すると ${fh(arg)} になるか考えよう。${s === 1 && !inv ? '' : bH + ' = ' + (inv ? c + '<sup>' + MINUS + s + '</sup>' : c + '<sup>' + s + '</sup>') + '、'}${fh(arg)} = ${c}<sup>${nstr(t)}</sup>。`,
      steps: [`${LG(bH, fh(arg))} = <i>p</i> とおくと (${bH})<sup><i>p</i></sup> = ${fh(arg)}`, `${c}<sup>${inv ? MINUS : ''}${s}<i>p</i></sup> = ${c}<sup>${nstr(t)}</sup>`, `<i>p</i> = ${fh(ans)}`],
      verify: v => near(Math.pow(bv, v.toNumber()), arg.toNumber()) });
  },
  () => {   // log の性質（和・差）
    const b = pick([2, 3, 5, 6, 10]), kind = pick(['add', 'sub', 'pow']);
    let expr, ans, st, val;
    if (kind === 'add') {
      const k = ri(1, b >= 6 ? 2 : 3), N = b ** k, ds = []; for (let d = 2; d < N; d++) if (N % d === 0 && d !== b && N / d !== b) ds.push(d);
      if (!ds.length) return null; const x = pick(ds), y = N / x;
      expr = `${LG(b, x)} + ${LG(b, y)}`; ans = F_(k); val = Math.log(x * y) / Math.log(b);
      st = [`= ${LG(b, `(${x} × ${y})`)} = ${LG(b, N)}`, `= ${LG(b, `${b}<sup>${k}</sup>`)} = ${k}`];
    } else if (kind === 'sub') {
      const k = ri(1, 3), y = pick([2, 3, 5, 7].filter(v => v !== b)), x = y * b ** k;
      if (x > 2000) return null;
      expr = `${LG(b, x)} ${MINUS} ${LG(b, y)}`; ans = F_(k); val = (Math.log(x) - Math.log(y)) / Math.log(b);
      st = [`= ${LG(b, fracHTML(x, y))} = ${LG(b, b ** k)} = ${k}`];
    } else {
      const k = ri(1, 3), m = pick([2, 3]), x = b ** k, y = pick([2, 3]);
      if (x ** m / (b ** (k * m)) !== 1) return null;
      const z = ri(1, 2), w = (b ** z);   // m log_b x − log_b w  … = mk − z
      expr = `${m}${LG(b, x)} ${MINUS} ${LG(b, w)}`; ans = F_(m * k - z); val = (m * Math.log(x) - Math.log(w)) / Math.log(b);
      st = [`= ${LG(b, `${x}<sup>${m}</sup>`)} ${MINUS} ${LG(b, w)} = ${LG(b, fracHTML(`${x}<sup>${m}</sup>`, w))}`, `= ${LG(b, `${b}<sup>${nstr(m * k - z)}</sup>`)} = ${fh(ans)}`];
      void y;
    }
    return qNum('次の式を計算しなさい。', ans, { expr, idea: 'log<sub>a</sub> M + log<sub>a</sub> N = log<sub>a</sub> MN，log<sub>a</sub> M − log<sub>a</sub> N = log<sub>a</sub> (M/N)，<i>r</i> log<sub>a</sub> M = log<sub>a</sub> M<sup><i>r</i></sup>。',
      hint: '1つの log にまとめて、真数が底の何乗かを考えよう。', steps: [expr].concat(st), verify: v => near(v.toNumber(), val) });
  },
  () => {   // 底の変換
    const kind = pick(['chain', 'mul', 'base']);
    let expr, ans, val, st;
    if (kind === 'chain') {
      const c = pick([2, 3]), q = pick([3, 5, 7].filter(v => v !== c)), s = ri(1, 2), t = ri(2, 4);
      const p = c ** s, r = c ** t; expr = `${LG(p, q)} × ${LG(q, r)}`; ans = F_(t, s); val = Math.log(q) / Math.log(p) * Math.log(r) / Math.log(q);
      st = [`= ${fracHTML(`log<sub>${c}</sub> ${q}`, `log<sub>${c}</sub> ${p}`)} × ${fracHTML(`log<sub>${c}</sub> ${r}`, `log<sub>${c}</sub> ${q}`)}`, `= ${fracHTML(t, s)} = ${fh(ans)}`];
    } else if (kind === 'mul') {
      const a = ri(2, 3), b = ri(2, 3); expr = `${LG(2, 3 ** a)} × ${LG(3, 2 ** b)}`; ans = F_(a * b); val = Math.log(3 ** a) / Math.log(2) * Math.log(2 ** b) / Math.log(3);
      st = [`= ${a}${LG(2, 3)} × ${b}${LG(3, 2)}`, `= ${a * b} × ${fracHTML('log<sub>10</sub> 3', 'log<sub>10</sub> 2')} × ${fracHTML('log<sub>10</sub> 2', 'log<sub>10</sub> 3')} = ${a * b}`];
    } else {
      const c = pick([2, 3]), s = ri(2, 3), t = ri(1, 5); if (t % s === 0) return null;
      const p = c ** s, r = c ** t; expr = LG(p, r); ans = F_(t, s); val = Math.log(r) / Math.log(p);
      st = [`= ${fracHTML(`log<sub>${c}</sub> ${r}`, `log<sub>${c}</sub> ${p}`)} = ${fracHTML(t, s)}`];
    }
    return qNum('次の値を求めなさい。', ans, { expr, idea: '底の変換公式 log<sub>a</sub> b = log<sub>c</sub> b ／ log<sub>c</sub> a。そろえやすい底（2 や 3）にそろえる。',
      hint: 'どの log も同じ底（例えば 2 や 10）の log の分数に直すと、約分できるよ。', steps: [expr].concat(st), verify: v => near(v.toNumber(), val) });
  });

gen('T4-1-4',
  () => {   // 対数方程式 log_b(x+p) + log_b(x+q) = n
    const b = pick([2, 3]), n = b === 2 ? ri(2, 5) : ri(1, 3), N = b ** n, pairs = [];
    for (let u = 1; u * u < N; u++) if (N % u === 0) pairs.push([u, N / u]);
    if (!pairs.length) return null;
    const [u, w] = pick(pairs), p = ri(-3, 3), x0 = u - p, q = w - x0;
    const A = P.lin(1, p), B = P.lin(1, q), expr = `${LG(b, `(${A.html()})`)} + ${LG(b, `(${B.html()})`)} = ${n}`;
    const other = -w - p;
    return qNum('次の方程式を解きなさい。', F_(x0), { pre: X + ' =', expr, idea: 'まず真数が正（真数条件）を確かめる。log をまとめて (真数) = 底<sup>n</sup> とし、条件に合う解だけ残す。',
      hint: `真数条件は ${A.html()} &gt; 0 かつ ${B.html()} &gt; 0。左辺は ${LG(b, `(${A.html()})(${B.html()})`)} にまとめられるよ。`,
      steps: [`真数条件：${X} &gt; ${nstr(Math.max(-p, -q))}`, `(${A.html()})(${B.html()}) = ${b}<sup>${n}</sup> = ${N}`, `${px(1, p + q, p * q - N).html()} = 0 → ${X} = ${x0}，${nstr(other)}`, `真数条件より ${X} = ${x0}`],
      verify: v => { const x = v.toNumber(); return x + p > 0 && x + q > 0 && near((Math.log(x + p) + Math.log(x + q)) / Math.log(b), n); } });
  },
  () => {   // log の大小
    const cand = [];
    for (const k of [3, 5, 6, 7]) cand.push([LG(2, k), Math.log2(k)]);
    for (const k of [5, 10, 15, 20, 30]) cand.push([LG(4, k), Math.log2(k) / 2]);
    for (const k of [20, 50, 60, 100]) cand.push([LG(8, k), Math.log2(k) / 3]);
    cand.push(['1', 1], ['2', 2], [fracHTML(3, 2), 1.5], [fracHTML(5, 2), 2.5]);
    const four = pickN(cand, 4), big = Math.random() < 0.5, vals = four.map(c => c[1]);
    const sorted = [...vals].sort((a, b) => a - b); for (let i = 1; i < 4; i++) if (sorted[i] - sorted[i - 1] < 0.02) return null;
    const os = four.map(([h, v]) => valOpt(h, v)), t = big ? Math.max(...vals) : Math.min(...vals), right = os[vals.indexOf(t)];
    return chooseVal(`次の4つの数のうち、いちばん${big ? '大きい' : '小さい'}ものを選びなさい。`, right, os.filter(o => o !== right), t,
      { expr: os.map(o => o.html).join('，　'), idea: '底を 2 にそろえる（log<sub>4</sub> M = ½ log<sub>2</sub> M = log<sub>2</sub> √M など）。底が 1 より大きいので、真数が大きいほど大きい。',
        hint: `log<sub>4</sub> M = log<sub>2</sub> √M、log<sub>8</sub> M = log<sub>2</sub> <sup>3</sup>√M、整数 <i>k</i> = log<sub>2</sub> 2<sup><i>k</i></sup> と直して比べよう。`,
        steps: [`底 2 にそろえて真数を比べる`, `いちばん${big ? '大きい' : '小さい'}のは ${right.html}`] });
  },
  () => {   // 対数不等式
    const b0 = pick([2, 3]), inv = Math.random() < 0.5, p = ri(-3, 3), k = inv ? ri(-3, -1) : ri(1, b0 === 2 ? 4 : 2), op = pick(['&gt;', '&lt;']);
    const bH = inv ? `1/${b0}` : String(b0), bv = inv ? 1 / b0 : b0, M = Math.round(Math.pow(bv, k)), A = P.lin(1, p);
    const truth = x => x + p > 0 && (op === '&gt;' ? Math.log(x + p) / Math.log(bv) > k + 1e-12 : Math.log(x + p) / Math.log(bv) < k - 1e-12);
    const big = (op === '&gt;') !== inv;   // x + p > M のほうか
    const lo = -p, hi = M - p;
    const half = h => ivOpt(`${X} &gt; ${nstr(h)}`, x => x > h), band = (a, b) => ivOpt(`${nstr(a)} &lt; ${X} &lt; ${nstr(b)}`, x => x > a && x < b), lower = h => ivOpt(`${X} &lt; ${nstr(h)}`, x => x < h);
    const right = big ? half(hi) : band(lo, hi);
    const wr = big ? [band(lo, hi), lower(hi), half(lo), half(M + p)] : [half(hi), lower(hi), band(lo, M + p), band(-hi, -lo)];
    return chooseIv('次の不等式を解きなさい。', right, wr, truth, GRID(-12, 20, 0.25),
      { expr: `${LG(bH, `(${A.html()})`)} ${op} ${nstr(k)}`, idea: '真数条件（真数 &gt; 0）を忘れずに。底が 1 より小さいときは不等号の向きが変わる。',
        hint: `右辺を ${LG(bH, M)} と表して、真数どうしを比べよう。真数条件は ${A.html()} &gt; 0。`,
        steps: [`真数条件：${A.html()} &gt; 0 → ${X} &gt; ${nstr(lo)}`, `${nstr(k)} = ${LG(bH, M)}`, `底 ${inv ? '&lt; 1 なので向きが変わる' : '&gt; 1 なので向きはそのまま'}：${A.html()} ${big ? '&gt;' : '&lt;'} ${M}`, right.html] });
  });

gen('T4-1-5',
  () => {   // 常用対数の値
    const a = ri(-1, 4), b = ri(0, 3), c = ri(-2, 1);
    if (a === 0 && b === 0) return null;
    const N = Math.pow(2, a) * Math.pow(3, b) * Math.pow(10, c);
    const s = String(+N.toPrecision(10)); if (s.includes('e') || s.replace('.', '').replace(/^0+/, '').length > 6) return null;
    const ans = F_(Math.round((a * L2 + b * L3 + c) * 1e4), 1e4);
    if (Math.abs(ans.toNumber()) >= 10) return null;
    return qNum(`log<sub>10</sub> 2 = 0.3010，log<sub>10</sub> 3 = 0.4771 として、次の値を求めなさい。`, ans, { style: 'dec', expr: `log<sub>10</sub> ${s}`,
      idea: '真数を 2，3，10 の積や商に分ける。log<sub>10</sub> 10 = 1，log<sub>10</sub> 5 = 1 − log<sub>10</sub> 2。',
      hint: `${s} = ${[a ? `2<sup>${nstr(a)}</sup>` : '', b ? `3<sup>${b}</sup>` : '', c ? `10<sup>${nstr(c)}</sup>` : ''].filter(Boolean).join(' × ').replace(/<sup>(−?\d+)<\/sup>/g, (m0, e) => e === '1' ? '' : m0)} と分けられるよ。`,
      steps: [`log<sub>10</sub> ${s} = ${[a ? `${a}·log<sub>10</sub> 2` : '', b ? `${b}·log<sub>10</sub> 3` : '', c ? `${c}·log<sub>10</sub> 10` : ''].filter(Boolean).join(' + ').replace(/\+ -/g, MINUS + ' ')}`, `= ${fh(ans, 'dec')}`],
      verify: v => Math.abs(v.toNumber() - Math.log10(N)) < 6e-4 && Number.isInteger(Math.round(v.toNumber() * 1e4)) && Math.abs(v.toNumber() * 1e4 - Math.round(v.toNumber() * 1e4)) < 1e-6 });
  },
  () => {   // 桁数
    const [b, L, Lh] = pick([[2, L2, '0.3010'], [3, L3, '0.4771'], [6, L2 + L3, '0.3010 + 0.4771']]), n = b === 2 ? ri(20, 70) : b === 3 ? ri(15, 45) : ri(10, 30);
    const dig = Math.floor(n * L + 1e-9) + 1, real = bigDigits(BigInt(b) ** BigInt(n));
    if (dig !== real) return null;
    return qNum(`log<sub>10</sub> 2 = 0.3010，log<sub>10</sub> 3 = 0.4771 として、${b}<sup>${n}</sup> は何桁の整数か求めなさい。`, F_(dig), { post: ' 桁',
      idea: 'N が k 桁 ⇔ 10<sup>k−1</sup> ≦ N &lt; 10<sup>k</sup> ⇔ k − 1 ≦ log<sub>10</sub> N &lt; k。',
      hint: `log<sub>10</sub> ${b}<sup>${n}</sup> = ${n} × ${b === 6 ? '(' + Lh + ')' : Lh} を計算して、整数部分に 1 を足そう。`,
      steps: [`log<sub>10</sub> ${b}<sup>${n}</sup> = ${n} × ${b === 6 ? '(' + Lh + ')' : Lh} = ${(n * L).toFixed(4)}`, `${dig - 1} ≦ log<sub>10</sub> ${b}<sup>${n}</sup> &lt; ${dig} より ${dig} 桁`],
      verify: v => v.eq(F_(bigDigits(BigInt(b) ** BigInt(n)))) });
  },
  () => {   // 小数第何位に初めて 0 でない数字
    const [num, den, Lh, L] = pick([[1, 2, `${MINUS}0.3010`, -L2], [1, 3, `${MINUS}0.4771`, -L3], [2, 3, `0.3010 ${MINUS} 0.4771`, L2 - L3]]), n = num === 2 ? ri(10, 40) : ri(8, 40);
    const lg = n * L, pos = Math.ceil(-lg - 1e-9);
    let k = 0, A = BigInt(num) ** BigInt(n), Bn = BigInt(den) ** BigInt(n); while (A * 10n ** BigInt(k) < Bn) k++;   // 10^k·x ≧ 1 となる最小の k
    if (pos !== k || Math.abs(-lg - Math.round(-lg)) < 0.002) return null;
    const base = `(${fracHTML(num, den)})<sup>${n}</sup>`;
    return qNum(`log<sub>10</sub> 2 = 0.3010，log<sub>10</sub> 3 = 0.4771 として、${base} を小数で表したとき、小数第何位に初めて 0 でない数字が現れるか求めなさい。`, F_(pos), { pre: '小数第', post: ' 位',
      idea: '小数第 k 位に初めて 0 でない数字 ⇔ 10<sup>−k</sup> ≦ x &lt; 10<sup>−k+1</sup> ⇔ −k ≦ log<sub>10</sub> x &lt; −k + 1。',
      hint: `log<sub>10</sub> ${base} = ${n} × (${Lh}) を計算しよう。`,
      steps: [`log<sub>10</sub> ${base} = ${n} × (${Lh}) = ${lg.toFixed(4).replace('-', MINUS)}`, `${MINUS}${pos} ≦ ${lg.toFixed(4).replace('-', MINUS)} &lt; ${MINUS}${pos - 1} より 小数第 ${pos} 位`],
      verify: v => { let j = 0, A2 = BigInt(num) ** BigInt(n), B2 = BigInt(den) ** BigInt(n); while (A2 * 10n ** BigInt(j) < B2) j++; return v.eq(F_(j)); } });
  });

gen('T4-1-X1',
  () => {   // y = 4^x − 2a·2^x + c の最小値（t = 2^x > 0）
    const c0 = pick([2, 3]), a = c0 === 2 ? pick([1, 2, 3, 4, 6, 8]) : pick([1, 2, 3, 6, 9]), c = ri(-5, 20), askX = Math.random() < 0.4 && Math.log(a) / Math.log(c0) % 1 === 0;
    const sm = `${c0}<sup>${X}</sup>`, f = x => Math.pow(c0 * c0, x) - 2 * a * Math.pow(c0, x) + c;
    const expr = `<i>y</i> = ${c0 * c0}<sup>${X}</sup> ${MINUS} ${2 * a}·${sm} ${c < 0 ? MINUS : '+'} ${Math.abs(c)}`;
    const k = Math.round(Math.log(a) / Math.log(c0)), mn = F_(c - a * a);
    const ans = askX ? F_(k) : mn;
    const gmin = () => { let m = Infinity, at = 0; for (let x = -6; x <= 6; x += 0.0005) { const y = f(x); if (y < m) { m = y; at = x; } } return [m, at]; };
    return qNum(askX ? `次の関数が最小値をとるときの ${X} の値を求めなさい。` : '次の関数の最小値を求めなさい。', ans, { pre: askX ? X + ' =' : '', expr,
      idea: `${sm} = <i>t</i> とおくと <i>t</i> &gt; 0 で、<i>y</i> は <i>t</i> の2次関数。平方完成して頂点を見る。`,
      hint: `<i>t</i> = ${sm} とおくと <i>y</i> = <i>t</i><sup>2</sup> ${MINUS} ${2 * a}<i>t</i> ${c < 0 ? MINUS : '+'} ${Math.abs(c)}（<i>t</i> &gt; 0）。`,
      steps: [`<i>y</i> = (<i>t</i> ${MINUS} ${a})<sup>2</sup> ${c - a * a < 0 ? MINUS : '+'} ${Math.abs(c - a * a)}（<i>t</i> &gt; 0）`, `<i>t</i> = ${a} のとき最小値 ${fh(mn)}`].concat(askX ? [`${sm} = ${a} より ${X} = ${k}`] : []),
      verify: v => { const [m, at] = gmin(); return askX ? Math.abs(v.toNumber() - at) < 0.01 : Math.abs(v.toNumber() - m) < 1e-3; } });
  },
  () => {   // y = (log_2 x)² − 2p log_2 x + q（2^l ≦ x ≦ 2^m）の最大値・最小値
    const l = ri(-2, 0), m = ri(2, 4), p = ri(l, m), q = ri(-3, 6), askMax = Math.random() < 0.5;
    const g = t => t * t - 2 * p * t + q, ans = askMax ? F_(Math.max(g(l), g(m))) : F_(g(p));
    const lo = l >= 0 ? String(2 ** l) : fracHTML(1, 2 ** -l), hi = String(2 ** m);
    const expr = `<i>y</i> = (log<sub>2</sub> ${X})<sup>2</sup> ${p === 0 ? '' : (p > 0 ? MINUS : '+') + ' ' + Math.abs(2 * p) + 'log<sub>2</sub> ' + X} ${q < 0 ? MINUS : '+'} ${Math.abs(q)}　（${lo} ≦ ${X} ≦ ${hi}）`;
    const grid = () => { const ys = []; for (let i = 0; i <= 6000; i++) { const t = l + (m - l) * i / 6000; ys.push(g(Math.log2(Math.pow(2, t)))); } return ys; };
    return qNum(`次の関数の${askMax ? '最大値' : '最小値'}を求めなさい。`, ans, { expr, idea: 'log<sub>2</sub> x = <i>t</i> とおくと、<i>t</i> の範囲は端の log の値の間。<i>t</i> の2次関数として最大・最小を考える。',
      hint: `<i>t</i> = log<sub>2</sub> ${X} とおくと ${l} ≦ <i>t</i> ≦ ${m}。`,
      steps: [`<i>t</i> = log<sub>2</sub> ${X}（${nstr(l)} ≦ <i>t</i> ≦ ${nstr(m)}）`, `<i>y</i> = (<i>t</i> ${p < 0 ? '+' : MINUS} ${Math.abs(p)})<sup>2</sup> ${q - p * p < 0 ? MINUS : '+'} ${Math.abs(q - p * p)}`, askMax ? `端の値：<i>t</i> = ${nstr(l)} で ${nstr(g(l))}、<i>t</i> = ${nstr(m)} で ${nstr(g(m))} → 最大値 ${fh(ans)}` : `<i>t</i> = ${nstr(p)}（${X} = ${2 ** p >= 1 ? 2 ** p : '1/' + 2 ** -p}）で最小値 ${fh(ans)}`],
      verify: v => { const ys = grid(); return Math.abs(v.toNumber() - (askMax ? Math.max(...ys) : Math.min(...ys))) < 1e-4; } });
  },
  () => {   // y = log_2 x + log_2 (k − x) の最大値
    const j = ri(2, 5), k = 2 ** j, ans = F_(2 * j - 2);
    const f = x => Math.log2(x) + Math.log2(k - x);
    return qNum('次の関数の最大値を求めなさい。', ans, { expr: `<i>y</i> = ${LG(2, X)} + ${LG(2, `(${k} ${MINUS} ${X})`)}`,
      idea: '真数条件で x の範囲を決め、log をまとめる。底 2 &gt; 1 なので、真数が最大のとき y も最大。',
      hint: `<i>y</i> = ${LG(2, `${X}(${k} ${MINUS} ${X})`)}。真数 ${X}(${k} ${MINUS} ${X}) の最大を考えよう（0 &lt; ${X} &lt; ${k}）。`,
      steps: [`真数条件：0 &lt; ${X} &lt; ${k}`, `${X}(${k} ${MINUS} ${X}) = ${MINUS}(${X} ${MINUS} ${k / 2})<sup>2</sup> + ${k * k / 4} → ${X} = ${k / 2} で最大 ${k * k / 4}`, `最大値 ${LG(2, k * k / 4)} = ${2 * j - 2}`],
      verify: v => { let m = -Infinity; for (let i = 1; i < 20000; i++) m = Math.max(m, f(k * i / 20000)); return Math.abs(v.toNumber() - m) < 1e-6; } });
  });

// ======== 体系数学4 第2章 微分法 ========
// 多項式は係数の列（高い次数から、整数か Fr）で持つ。
/** 許容誤差つきの比較（相対） */
const nr = (a, b, t = 1e-7) => Math.abs(a - b) <= t * Math.max(1, Math.abs(a), Math.abs(b));
/** (x − a)(x − b) の HTML。0 の根は x だけにして前に出す */
const fct = r => r === 0 ? X : '(' + P.lin(1, -r).html() + ')';
const fct2 = (a, b) => a === 0 ? X + fct(b) : b === 0 ? X + fct(a) : fct(a) + fct(b);
const toFr = c => c instanceof Fr ? c : F_(c);
const pH = cs => px(...cs.map(toFr)).html();
const pEv = (cs, x) => cs.reduce((s, c) => s.mul(toFr(x)).add(toFr(c)), F_(0));
const dCs = cs => cs.slice(0, -1).map((c, i) => toFr(c).mul(F_(cs.length - 1 - i)));
const fX = (cs, x) => `<i>f</i>(${nstr(x)})`;
/** 極値が整数の3次関数：f'(x) = 3L·s(x − α)(x − β) */
function cubicExt(o = {}) {
  let al, be; do { al = ri(o.lo ?? -3, o.hi ?? 3); be = ri(o.lo ?? -3, o.hi ?? 4); } while (be <= al || be - al > (o.maxGap || 4));
  const L = (al + be) % 2 === 0 ? 1 : 2, s = o.s || (Math.random() < 0.75 ? 1 : -1), c = o.c ?? ri(-6, 6);
  const cs = [s * L, -s * 3 * L * (al + be) / 2, s * 3 * L * al * be, c];
  return { al, be, s, cs, f: polyF(cs), vAl: pEv(cs, al), vBe: pEv(cs, be) };
}
/** 細かく調べた極大・極小の値（検算用） */
function localExt(f, lo, hi, step = 0.001) {
  const mx = [], mn = []; let prev = f(lo), cur = f(lo + step);
  for (let x = lo + step; x < hi; x += step) { const nx = f(x + step); if (cur > prev && cur >= nx) mx.push(cur); if (cur < prev && cur <= nx) mn.push(cur); prev = cur; cur = nx; }
  return { mx, mn };
}
const cubDisc = (a, b, c, d) => 18 * a * b * c * d - 4 * b ** 3 * d + b * b * c * c - 4 * a * c ** 3 - 27 * a * a * d * d;

gen('T4-2-1',
  () => {   // 平均変化率
    const a = nz(-3, 3), b = ri(-5, 5), c = ri(-6, 6), p = ri(-3, 2), q = ri(p + 1, 4), cs = [a, b, c];
    const ans = F_(a * (p + q) + b), f = polyF(cs);
    return qNum(`関数 <i>f</i>(${X}) = ${pH(cs)} について、${X} が ${nstr(p)} から ${nstr(q)} まで変わるときの平均変化率を求めなさい。`, ans,
      { idea: '平均変化率 = (y の増加量)/(x の増加量) = {f(b) − f(a)}/(b − a)。', hint: `<i>f</i>(${nstr(q)}) と <i>f</i>(${nstr(p)}) を計算して、${nstr(q)} ${MINUS} ${pn(p)} = ${q - p} で割ろう。`,
        steps: [`<i>f</i>(${nstr(q)}) = ${fh(pEv(cs, q))}，<i>f</i>(${nstr(p)}) = ${fh(pEv(cs, p))}`, `${fracHTML(`${fh(pEv(cs, q))} ${MINUS} ${pn(pEv(cs, p).toNumber())}`, `${nstr(q)} ${MINUS} ${pn(p)}`)} = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), (f(q) - f(p)) / (q - p)) });
  },
  () => {   // 定義にしたがって微分係数（2次）
    const a = nz(-3, 3), b = ri(-5, 5), c = ri(-5, 5), t = ri(-3, 3), cs = [a, b, c], ans = F_(2 * a * t + b);
    return qNum(`関数 <i>f</i>(${X}) = ${pH(cs)} の ${X} = ${nstr(t)} における微分係数 <i>f</i>′(${nstr(t)}) を、定義にしたがって求めなさい。`, ans,
      { idea: '<i>f</i>′(<i>a</i>) = lim<sub><i>h</i>→0</sub> {<i>f</i>(<i>a</i> + <i>h</i>) − <i>f</i>(<i>a</i>)}/<i>h</i>。分子を展開して <i>h</i> で約分してから <i>h</i> → 0。',
        hint: `<i>f</i>(${nstr(t)} + <i>h</i>) ${MINUS} <i>f</i>(${nstr(t)}) を展開すると <i>h</i> でくくれるよ。`,
        steps: [`<i>f</i>(${nstr(t)} + <i>h</i>) ${MINUS} <i>f</i>(${nstr(t)}) = ${lcH([[a, '<i>h</i><sup>2</sup>'], [2 * a * t + b, '<i>h</i>']])}`, `${fracHTML(lcH([[a, '<i>h</i><sup>2</sup>'], [2 * a * t + b, '<i>h</i>']]), '<i>h</i>')} = ${lcH([[a, '<i>h</i>'], [2 * a * t + b, '']])}`, `<i>h</i> → 0 で ${fh(ans)}`],
        verify: v => nr(v.toNumber(), dnum(polyF(cs), t), 1e-6) });
  },
  () => {   // lim (f(a+kh) − f(a))/h = k f'(a)
    const b = ri(-4, 4), t = ri(-2, 2), k = pick([2, 3, -1, -2]), cs = [1, 0, b, ri(-3, 3)], fd = 3 * t * t + b, ans = F_(k * fd), f = polyF(cs);
    const num = `<i>f</i>(${t === 0 ? '' : nstr(t) + ' '}${k > 0 ? (t === 0 ? '' : '+ ') : (t === 0 ? MINUS : MINUS + ' ')}${Math.abs(k) === 1 ? '' : Math.abs(k)}<i>h</i>) ${MINUS} <i>f</i>(${nstr(t)})`;
    return qNum(`関数 <i>f</i>(${X}) = ${pH(cs)} について、次の極限値を求めなさい。`, ans, { expr: `lim<sub><i>h</i>→0</sub> ${fracHTML(num, '<i>h</i>')}`,
      idea: `${Math.abs(k) === 1 ? '' : Math.abs(k)}<i>h</i> を1つの文字とみて、微分係数の定義の形にする。`, hint: `${fracHTML(num, '<i>h</i>')} = ${nstr(k)} × ${fracHTML(num, `${k < 0 ? '(' + MINUS : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}<i>h</i>${k < 0 ? ')' : ''}`)} と変形しよう。`,
      steps: [`= ${nstr(k)} <i>f</i>′(${nstr(t)})`, `<i>f</i>′(${X}) = ${pH(dCs(cs))} より <i>f</i>′(${nstr(t)}) = ${fd}`, `${nstr(k)} × ${pn(fd)} = ${fh(ans)}`],
      verify: v => nr(v.toNumber(), (f(t + k * 1e-5) - f(t - k * 1e-5)) / 2e-5, 1e-6) });
  });

gen('T4-2-2',
  () => {   // lim (x−a)(x+b)/(x−a)  または (x³ − a³)/(x − a)
    const a = nz(-4, 4);
    if (Math.random() < 0.5) {
      const b = nz(-5, 5), num = px(1, b - a, -a * b), ans = F_(a + b);
      return qNum('次の極限値を求めなさい。', ans, { expr: `lim<sub>${X}→${a}</sub> ${fracHTML(num.html(), P.lin(1, -a).html())}`,
        idea: '分母 → 0 のときは、分子を因数分解して約分してから x を近づける。', hint: `分子は (${P.lin(1, -a).html()})(${P.lin(1, b).html()}) と因数分解できるよ。`,
        steps: [`= lim<sub>${X}→${a}</sub> ${fracHTML(`(${P.lin(1, -a).html()})(${P.lin(1, b).html()})`, P.lin(1, -a).html())} = lim<sub>${X}→${a}</sub> (${P.lin(1, b).html()})`, `= ${a} + ${pn(b)} = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), polyF([1, b - a, -a * b])(a + 1e-7) / 1e-7, 1e-5) });
    }
    const A3 = a ** 3, ans = F_(3 * a * a);
    return qNum('次の極限値を求めなさい。', ans, { expr: `lim<sub>${X}→${a}</sub> ${fracHTML(px(1, 0, 0, -A3).html(), P.lin(1, -a).html())}`,
      idea: 'x³ − a³ = (x − a)(x² + ax + a²) と因数分解して約分する。', hint: `${X}<sup>3</sup> ${A3 < 0 ? '+' : MINUS} ${Math.abs(A3)} = ${X}<sup>3</sup> ${MINUS} ${pn(a)}<sup>3</sup> とみよう。`,
      steps: [`= lim<sub>${X}→${a}</sub> (${px(1, a, a * a).html()})`, `= ${pn(a)}<sup>2</sup> + ${pn(a)}·${pn(a)} + ${pn(a)}<sup>2</sup> = ${fh(ans)}`],
      verify: v => nr(v.toNumber(), polyF([1, 0, 0, -A3])(a + 1e-7) / 1e-7, 1e-5) });
  },
  () => {   // lim (x² + px + q)/(x − r) = L となる p, q
    const r = nz(-3, 3), L = ri(-6, 6), p = L - 2 * r, q = -r * r - p * r;
    return qMulti(`等式 lim<sub>${X}→${nstr(r)}</sub> ${fracHTML(`${X}<sup>2</sup> + <i>a</i>${X} + <i>b</i>`, P.lin(1, -r).html())} = ${nstr(L)} が成り立つように、定数 <i>a</i>，<i>b</i> の値を求めなさい。`,
      [{ label: '<i>a</i>', answer: F_(p) }, { label: '<i>b</i>', answer: F_(q) }],
      { idea: '分母 → 0 なので、極限が有限になるには分子 → 0 が必要。分子に x = r を入れて 0。そのあと約分して極限を計算する。',
        hint: `${X} = ${nstr(r)} のとき分子が 0 なので ${r * r} + ${r < 0 ? '(' + MINUS + Math.abs(r) + ')' : r}<i>a</i> + <i>b</i> = 0。これで <i>b</i> を <i>a</i> で表そう。`,
        steps: [`分子 → 0 より ${r * r} ${r < 0 ? MINUS : '+'} ${Math.abs(r) === 1 ? '' : Math.abs(r)}<i>a</i> + <i>b</i> = 0`, `分子 = (${P.lin(1, -r).html()})(${P.lin(1, r).html()} + <i>a</i>) なので 極限 = ${nstr(2 * r)} + <i>a</i> = ${nstr(L)}`, `<i>a</i> = ${nstr(p)}，<i>b</i> = ${nstr(q)}`],
        verify: ([A, B]) => { const g = x => (x * x + A.toNumber() * x + B.toNumber()) / (x - r); return Math.abs(r * r + A.toNumber() * r + B.toNumber()) < 1e-9 && nr(g(r + 1e-7), L, 1e-5); } });
  },
  () => {   // lim (x² − a²)/(x² − (a+b)x + ab)
    const a = nz(-4, 4); let b; do { b = nz(-4, 4); } while (b === a || b === -a);
    const ans = F_(2 * a, a - b), num = px(1, 0, -a * a), den = px(1, -(a + b), a * b);
    return qNum('次の極限値を求めなさい。', ans, { expr: `lim<sub>${X}→${a}</sub> ${fracHTML(num.html(), den.html())}`,
      idea: '分子・分母をどちらも因数分解して、0 になる因数 (x − a) を約分する。', hint: `分子 = (${P.lin(1, -a).html()})(${P.lin(1, a).html()})、分母 = ${fct2(a, b)}。`,
      steps: [`= lim<sub>${X}→${a}</sub> ${fracHTML(P.lin(1, a).html(), P.lin(1, -b).html())}`, `= ${fracHTML(`${a} + ${pn(a)}`, `${a} ${MINUS} ${pn(b)}`)} = ${fh(ans)}`],
      verify: v => { const x = a + 1e-7; return nr(v.toNumber(), (x * x - a * a) / (x * x - (a + b) * x + a * b), 1e-5); } });
  });

gen('T4-2-3',
  () => {   // 導関数を選ぶ
    const cs = [nz(-3, 3), ri(-5, 5), ri(-6, 6), ri(-8, 8)], d = dCs(cs).map(c => c.n);
    const opt = ds => fnOpt(`<i>f</i>′(${X}) = ${pH(ds)}`, polyF(ds));
    const right = opt(d), wr = [opt([cs[0], cs[1], cs[2]]), opt([3 * cs[0], 2 * cs[1], cs[2], cs[3]]), opt([3 * cs[0], cs[1], cs[2]]), opt([3 * cs[0], 2 * cs[1], 0]), opt([cs[0] * 2, cs[1] * 2, cs[2]])];
    return chooseFn(`関数 <i>f</i>(${X}) = ${pH(cs)} の導関数を選びなさい。`, right, wr, x => dnum(polyF(cs), x), SAMP_T,
      { idea: '(xⁿ)′ = n xⁿ⁻¹，定数の導関数は 0。項ごとに微分する。', hint: `${X}<sup>3</sup> → 3${X}<sup>2</sup>，${X}<sup>2</sup> → 2${X}，${X} → 1，定数 → 0。`,
        steps: [`(${X}<sup>3</sup>)′ = 3${X}<sup>2</sup>，(${X}<sup>2</sup>)′ = 2${X}，(${X})′ = 1，(定数)′ = 0 を項ごとに使う`, `<i>f</i>′(${X}) = ${pH(d)}`] });
  },
  () => {   // 積の形の関数の微分係数
    const p = pick([1, 2, 3]), q = nz(-4, 4), r = pick([1, 1, 2]), s = nz(-4, 4), t = ri(-3, 3);
    const cs = [p * r, p * s + q * r, q * s], fd = 2 * p * r * t + p * s + q * r;
    const expr = `<i>f</i>(${X}) = (${P.lin(p, q).html()})(${P.lin(r, s).html()})`;
    return qNum(`${expr} のとき、<i>f</i>′(${nstr(t)}) を求めなさい。`, F_(fd), { idea: '展開してから項ごとに微分する。', hint: `まず展開すると <i>f</i>(${X}) = ${pH(cs)}。`,
      steps: [`<i>f</i>(${X}) = ${pH(cs)}`, `<i>f</i>′(${X}) = ${pH(dCs(cs))}`, `<i>f</i>′(${nstr(t)}) = ${fd}`],
      verify: v => nr(v.toNumber(), dnum(x => (p * x + q) * (r * x + s), t), 1e-6) });
  },
  () => {   // f(x) = x³ + bx² + cx，f′(1) = u，f′(−1) = v から b, c
    const b = ri(-4, 4), c = ri(-6, 6), u = 3 + 2 * b + c, v = 3 - 2 * b + c;
    return qMulti(`関数 <i>f</i>(${X}) = ${X}<sup>3</sup> + <i>b</i>${X}<sup>2</sup> + <i>c</i>${X} が <i>f</i>′(1) = ${nstr(u)}，<i>f</i>′(${MINUS}1) = ${nstr(v)} を満たすとき、定数 <i>b</i>，<i>c</i> の値を求めなさい。`,
      [{ label: '<i>b</i>', answer: F_(b) }, { label: '<i>c</i>', answer: F_(c) }],
      { idea: 'まず <i>f</i>′(x) を求め、x = 1，−1 を代入して連立方程式を作る。', hint: `<i>f</i>′(${X}) = 3${X}<sup>2</sup> + 2<i>b</i>${X} + <i>c</i>。`,
        steps: [`<i>f</i>′(1) = 3 + 2<i>b</i> + <i>c</i> = ${nstr(u)}`, `<i>f</i>′(${MINUS}1) = 3 ${MINUS} 2<i>b</i> + <i>c</i> = ${nstr(v)}`, `引いて 4<i>b</i> = ${nstr(u - v)} → <i>b</i> = ${nstr(b)}，<i>c</i> = ${nstr(c)}`],
        verify: ([B, C]) => { const f = x => x ** 3 + B.toNumber() * x * x + C.toNumber() * x; return nr(dnum(f, 1), u, 1e-6) && nr(dnum(f, -1), v, 1e-6); } });
  },
  () => {   // 速度（t の関数の微分）
    const v0 = ri(15, 40), k = ri(1, 3), h0 = ri(0, 20), ans = F_(v0 - 10 * k);
    return qNum(`ボールを真上に投げ上げたとき、<i>t</i> 秒後の高さが <i>h</i> = ${h0 ? h0 + ' + ' : ''}${v0}<i>t</i> ${MINUS} 5<i>t</i><sup>2</sup>（m）で表されるとする。${k} 秒後の速さ（瞬間の速度）を求めなさい。`, ans,
      { post: ' m/秒', idea: '瞬間の速度は、高さ h を時間 t で微分した dh/dt の値。', hint: `<i>h</i> を <i>t</i> で微分すると ${v0} ${MINUS} 10<i>t</i>。`,
        steps: [`${fracHTML('<i>dh</i>', '<i>dt</i>')} = ${v0} ${MINUS} 10<i>t</i>`, `<i>t</i> = ${k} のとき ${v0} ${MINUS} ${10 * k} = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), dnum(t => h0 + v0 * t - 5 * t * t, k), 1e-6) });
  });

gen('T4-2-4',
  () => {   // 点 (a, f(a)) における接線
    const cub = Math.random() < 0.6, cs = cub ? [pick([1, 1, -1]), ri(-3, 3), ri(-4, 4), ri(-3, 3)] : [nz(-2, 2), ri(-4, 4), ri(-4, 4)], t = ri(-2, 2);
    const f = polyF(cs), y0 = pEv(cs, t), m = pEv(dCs(cs), t), k = y0.sub(m.mul(F_(t)));
    const fig = plotFig({ x0: Math.min(t - 2.2, -0.5), x1: Math.max(t + 2.2, 0.5), curves: [{ f }, { f: x => m.toNumber() * (x - t) + y0.toNumber() }], marks: [{ name: 'A', x: t, y: y0.toNumber(), dir: 90 }], aria: '曲線と接線の図' });
    return qMulti(`曲線 <i>y</i> = ${pH(cs)} 上の点 A(${nstr(t)}, ${fh(y0)}) における接線の方程式を <i>y</i> = <i>m</i>${X} + <i>k</i> の形で表すとき、<i>m</i>，<i>k</i> を求めなさい。`,
      [{ label: '<i>m</i>', answer: m }, { label: '<i>k</i>', answer: k }],
      { fig, idea: '点 (a, f(a)) における接線は y − f(a) = f′(a)(x − a)。傾きは微分係数 f′(a)。', hint: `<i>y</i>′ = ${pH(dCs(cs))}。${X} = ${nstr(t)} を入れると傾きが出るよ。`,
        steps: [`<i>y</i>′ = ${pH(dCs(cs))}，${X} = ${nstr(t)} のとき 傾き ${fh(m)}`, `<i>y</i> ${MINUS} ${pn(y0.toNumber())} = ${fh(m)}(${X} ${MINUS} ${pn(t)})`, `<i>y</i> = ${lcH([[m, X], [k, '']])}`],
        verify: ([M, K]) => nr(M.toNumber(), dnum(f, t), 1e-6) && nr(f(t), M.toNumber() * t + K.toNumber()) });
  },
  () => {   // 傾きが m の接線（放物線）
    const b = ri(-4, 4), c = ri(-4, 6), m = ri(-5, 5), x1 = F_(m - b, 2), k = pEv([1, b, c], x1).sub(F_(m).mul(x1));
    if (!x1.isInt() && Math.random() < 0.5) return null;
    return qNum(`放物線 <i>y</i> = ${pH([1, b, c])} の接線で、傾きが ${nstr(m)} のものを <i>y</i> = ${lcH([[m, X]])} + <i>k</i> と表すとき、<i>k</i> の値を求めなさい。`, k,
      { idea: '接点の x 座標を a とすると f′(a) = m。接点を求めてから接線の式を出す（または、連立した2次方程式の判別式 D = 0）。',
        hint: `<i>y</i>′ = 2${X} ${b < 0 ? MINUS : '+'} ${Math.abs(b)} = ${nstr(m)} となる ${X} が接点の ${X} 座標。`,
        steps: [`2<i>a</i> ${b < 0 ? MINUS : '+'} ${Math.abs(b)} = ${nstr(m)} → <i>a</i> = ${fh(x1)}`, `接点 (${fh(x1)}, ${fh(pEv([1, b, c], x1))})`, `<i>k</i> = ${fh(pEv([1, b, c], x1))} ${MINUS} ${pn(m)} × ${x1.isNeg() ? '(' + fh(x1) + ')' : fh(x1)} = ${fh(k)}`],
        verify: v => nr((b - m) ** 2, 4 * (c - v.toNumber())) });
  },
  () => {   // 曲線外の点 (p, q) から y = x² に引いた接線の傾き
    const p = ri(-2, 2), d = ri(1, 3), q = p * p - d * d, m1 = 2 * (p - d), m2 = 2 * (p + d);
    return qMulti(`点 (${nstr(p)}, ${nstr(q)}) から放物線 <i>y</i> = ${X}<sup>2</sup> に引いた2本の接線の傾きを求めなさい。`,
      [{ label: '傾き（小さいほう）', answer: F_(m1) }, { label: '傾き（大きいほう）', answer: F_(m2) }],
      { idea: '接点を (t, t²) とおいて接線の式を作り、それが点 (p, q) を通る条件から t を求める。',
        hint: `接点 (<i>t</i>, <i>t</i><sup>2</sup>) での接線は <i>y</i> = 2<i>t</i>${X} ${MINUS} <i>t</i><sup>2</sup>。これが (${nstr(p)}, ${nstr(q)}) を通るよ。`,
        steps: [`${nstr(q)} = 2<i>t</i>·${pn(p)} ${MINUS} <i>t</i><sup>2</sup> → <i>t</i><sup>2</sup> ${lcH([[-2 * p, '<i>t</i>'], [q, '']]).replace(/^([^−])/, '+ $1').replace(/^−/, MINUS + ' ')} = 0`, `<i>t</i> = ${nstr(p - d)}，${nstr(p + d)}`, `傾き 2<i>t</i> = ${nstr(m1)}，${nstr(m2)}`],
        verify: ([A, B]) => A.cmp(B) < 0 && [A, B].every(M => { const m = M.toNumber(); return nr(m * m, 4 * (m * p - q)); }) });
  });

gen('T4-2-5',
  () => {   // 極大値・極小値
    const C = cubicExt(), askMax = Math.random() < 0.5;
    const maxAt = C.s > 0 ? C.al : C.be, minAt = C.s > 0 ? C.be : C.al, at = askMax ? maxAt : minAt, ans = askMax ? (C.s > 0 ? C.vAl : C.vBe) : (C.s > 0 ? C.vBe : C.vAl);
    const d = dCs(C.cs);
    return qNum(`関数 <i>f</i>(${X}) = ${pH(C.cs)} の${askMax ? '極大値' : '極小値'}を求めなさい。`, ans,
      { idea: 'f′(x) = 0 となる x を求め、増減表で f′(x) の符号が + → − なら極大、− → + なら極小。', hint: `<i>f</i>′(${X}) = ${pH(d)} = ${nstr(d[0].n)}${fct2(C.al, C.be)}。`,
        steps: [`<i>f</i>′(${X}) = ${nstr(d[0].n)}${fct2(C.al, C.be)}`, `${X} = ${nstr(maxAt)} で極大、${X} = ${nstr(minAt)} で極小`, `${askMax ? '極大値' : '極小値'} <i>f</i>(${nstr(at)}) = ${fh(ans)}`],
        verify: v => { const e = localExt(C.f, C.al - 3, C.be + 3); const list = askMax ? e.mx : e.mn; return list.length === 1 && nr(list[0], v.toNumber(), 1e-6); } });
  },
  () => {   // 減少する範囲
    const C = cubicExt(), a = C.al, b = C.be;
    const band = (p, q) => ivOpt(`${nstr(p)} ≦ ${X} ≦ ${nstr(q)}`, x => x >= p && x <= q), outs = (p, q) => ivOpt(`${X} ≦ ${nstr(p)}，${nstr(q)} ≦ ${X}`, x => x <= p || x >= q);
    const right = C.s > 0 ? band(a, b) : outs(a, b), wr = C.s > 0 ? [outs(a, b), band(-b, -a), outs(-b, -a), band(a, b + 1)] : [band(a, b), outs(-b, -a), band(-b, -a), outs(a - 1, b)];
    return chooseIv(`関数 <i>f</i>(${X}) = ${pH(C.cs)} が減少する ${X} の値の範囲を選びなさい。`, right, wr, x => dnum(C.f, x) <= 1e-6, GRID(-10, 10, 0.25),
      { idea: 'f′(x) ≦ 0 となる範囲で減少する（両端も含める）。', hint: `<i>f</i>′(${X}) = ${nstr(dCs(C.cs)[0].n)}${fct2(a, b)} の符号を調べよう。`,
        steps: [`<i>f</i>′(${X}) = ${nstr(dCs(C.cs)[0].n)}${fct2(a, b)}`, `<i>f</i>′(${X}) ≦ 0 となるのは ${right.html}`] });
  },
  () => {   // x = α, β で極値 → a, b
    let al, be; do { al = ri(-3, 3); be = ri(-3, 4); } while (be <= al);
    const a = F_(-3 * (al + be), 2), b = F_(3 * al * be), c = ri(-5, 5);
    return qMulti(`関数 <i>f</i>(${X}) = ${X}<sup>3</sup> + <i>a</i>${X}<sup>2</sup> + <i>b</i>${X} ${c < 0 ? MINUS : '+'} ${Math.abs(c)} が ${X} = ${nstr(al)}，${X} = ${nstr(be)} で極値をとるとき、定数 <i>a</i>，<i>b</i> の値を求めなさい。`,
      [{ label: '<i>a</i>', answer: a }, { label: '<i>b</i>', answer: b }],
      { idea: '極値をとる x では f′(x) = 0。2つの x で f′ = 0 として連立する（3x² + 2ax + b = 3(x − α)(x − β) と比べてもよい）。',
        hint: `<i>f</i>′(${X}) = 3${X}<sup>2</sup> + 2<i>a</i>${X} + <i>b</i> が 3${fct2(al, be)} と等しい。`,
        steps: [`3${fct2(al, be)} = ${pH([3, -3 * (al + be), 3 * al * be])}`, `2<i>a</i> = ${nstr(-3 * (al + be))} → <i>a</i> = ${fh(a)}`, `<i>b</i> = ${fh(b)}`],
        verify: ([A, B]) => { const f = x => x ** 3 + A.toNumber() * x * x + B.toNumber() * x + c; return nr(dnum(f, al), 0, 1e-6) && nr(dnum(f, be), 0, 1e-6); } });
  });

gen('T4-2-6',
  () => {   // 区間での最大値・最小値
    const C = cubicExt({ s: 1, maxGap: 3 }), askMax = Math.random() < 0.5, p = ri(C.al - 2, C.al), q = ri(C.be, C.be + 2);
    if (q - p < 2) return null;
    const vals = [p, C.al, C.be, q].map(x => [x, pEv(C.cs, x)]), best = vals.reduce((m, v) => (askMax ? v[1].cmp(m[1]) > 0 : v[1].cmp(m[1]) < 0) ? v : m);
    return qNum(`関数 <i>f</i>(${X}) = ${pH(C.cs)}（${nstr(p)} ≦ ${X} ≦ ${nstr(q)}）の${askMax ? '最大値' : '最小値'}を求めなさい。`, best[1],
      { idea: '区間の中の極値と、区間の両端の値を比べる。', hint: `極値は ${X} = ${nstr(C.al)}，${nstr(C.be)} でとるよ。${[...new Set([p, C.al, C.be, q])].map(x => `<i>f</i>(${nstr(x)})`).join('，')} を比べよう。`,
        steps: [`<i>f</i>′(${X}) = ${nstr(dCs(C.cs)[0].n)}${fct2(C.al, C.be)}`, [...new Map(vals.map(v => [v[0], v])).values()].map(([x, v]) => `<i>f</i>(${nstr(x)}) = ${fh(v)}`).join('，'), `${askMax ? '最大値' : '最小値'} ${fh(best[1])}（${X} = ${nstr(best[0])}）`],
        verify: v => { const N = (q - p) * 1000; let m = askMax ? -Infinity : Infinity; for (let i = 0; i <= N; i++) { const y = C.f(p + (q - p) * i / N); m = askMax ? Math.max(m, y) : Math.min(m, y); } return nr(v.toNumber(), m, 1e-6); } });
  },
  () => {   // 箱の容積の最大
    const k = ri(1, 5), a = 6 * k, askX = Math.random() < 0.4, V = F_(16 * k ** 3);
    return qNum(`1辺 ${a} cm の正方形の紙の四すみから、1辺 ${X} cm の正方形を切り取り、ふたのない箱を作る。箱の容積が最大になるときの${askX ? ' ' + X + ' の値' : '容積'}を求めなさい。`, askX ? F_(k) : V,
      { pre: askX ? X + ' =' : '', post: askX ? '' : ' cm³', idea: '容積 V を x の式で表し、x の範囲（0 < x < 辺の半分）で増減を調べる。',
        hint: `<i>V</i> = ${X}(${a} ${MINUS} 2${X})<sup>2</sup>（0 &lt; ${X} &lt; ${a / 2}）。展開して微分しよう。`,
        steps: [`<i>V</i> = ${X}(${a} ${MINUS} 2${X})<sup>2</sup> = ${pH([4, -4 * a, a * a, 0])}`, `<i>V</i>′ = ${pH([12, -8 * a, a * a])} = 12(${X} ${MINUS} ${k})(${X} ${MINUS} ${3 * k})`, `0 &lt; ${X} &lt; ${3 * k} では ${X} = ${k} の前後で <i>V</i>′ が + から ${MINUS} に変わる`, `${X} = ${k} で最大、容積 ${fh(V)} cm<sup>3</sup>`],
        verify: v => { let m = -Infinity, at = 0; for (let i = 1; i < 30000; i++) { const x = a / 2 * i / 30000, y = x * (a - 2 * x) ** 2; if (y > m) { m = y; at = x; } } return askX ? Math.abs(v.toNumber() - at) < 0.002 : nr(v.toNumber(), m, 1e-6); } });
  });

gen('T4-2-7',
  () => {   // 方程式の実数解の個数
    const C = cubicExt({ s: 1, c: 0 }), M = C.vAl, m = C.vBe, pickK = pick(['max', 'min', 'mid', 'hi', 'lo']);
    let k;
    if (pickK === 'max') k = M; else if (pickK === 'min') k = m; else if (pickK === 'hi') k = M.add(F_(ri(1, 4))); else if (pickK === 'lo') k = m.sub(F_(ri(1, 4)));
    else { if (M.sub(m).toNumber() < 2) return null; const lo = Math.floor(m.toNumber()) + 1, hi = Math.ceil(M.toNumber()) - 1; if (hi < lo) return null; k = F_(ri(lo, hi)); }
    if (!k.isInt()) return null;
    const cs = C.cs.slice(0, 3).concat([k.neg()]), cnt = pickK === 'mid' ? 3 : pickK === 'max' || pickK === 'min' ? 2 : 1;
    const right = CNT[cnt], wrongs = CNT.filter(o => o !== right);
    const disc = () => { const D = cubDisc(...cs.map(c => toFr(c).toNumber())); return D > 1e-9 ? 3 : D < -1e-9 ? 1 : 2; };
    return qChoice(`方程式 ${pH(cs)} = 0 の異なる実数解の個数を選びなさい。`, right, wrongs,
      { idea: '定数を右辺に移して y = f(x) のグラフと直線 y = k の共有点の個数を数える。極大値・極小値と k を比べる。',
        hint: `${pH(C.cs.slice(0, 3).concat([0]))} = ${fh(k)} と変形しよう。左辺の極大値は ${fh(M)}、極小値は ${fh(m)}。`,
        steps: [`<i>f</i>(${X}) = ${pH(C.cs.slice(0, 3).concat([0]))} とおくと 極大値 ${fh(M)}（${X} = ${nstr(C.al)}），極小値 ${fh(m)}（${X} = ${nstr(C.be)}）`, `直線 <i>y</i> = ${fh(k)} との共有点は ${cnt} 個`],
        verifyOpt: o => o.key === 'N' + disc() + '個' });
  },
  () => {   // 異なる3つの実数解をもつ k の範囲
    const C = cubicExt({ s: 1, c: 0 }), M = C.vAl.toNumber(), m = C.vBe.toNumber(), base = C.cs.slice(0, 3);
    const K = '<i>k</i>', band = (p, q, eq) => ivOpt(`${nstr(p)} ${eq ? '≦' : '&lt;'} ${K} ${eq ? '≦' : '&lt;'} ${nstr(q)}`, k => eq ? k >= p && k <= q : k > p && k < q), outs = (p, q) => ivOpt(`${K} &lt; ${nstr(p)}，${nstr(q)} &lt; ${K}`, k => k < p || k > q);
    if (!Number.isInteger(M) || !Number.isInteger(m)) return null;
    const right = band(m, M), wr = [band(m, M, true), outs(m, M), band(-M, -m), band(m - 1, M + 1)];
    const truth = k => cubDisc(...base.map(c => toFr(c).toNumber()), -k) > 1e-9;
    return chooseIv(`方程式 ${pH(base.concat([0]))} = ${K} が異なる3つの実数解をもつような定数 ${K} の値の範囲を選びなさい。`, right, wr, truth, GRID(-60, 60, 0.25),
      { idea: 'y = f(x) のグラフと直線 y = k が3点で交わる範囲。極小値 < k < 極大値。', hint: `左辺を <i>f</i>(${X}) として、極大値と極小値を求めよう。`,
        steps: [`<i>f</i>′(${X}) = ${nstr(dCs(C.cs)[0].n)}${fct2(C.al, C.be)}`, `極大値 ${nstr(M)}，極小値 ${nstr(m)}`, right.html] });
  },
  () => {   // x ≧ 0 で x³ − 3a²x + k ≧ 0 となる k の最小値
    const a = ri(1, 3), A = 3 * a * a, ans = F_(2 * a ** 3);
    const f = x => x ** 3 - A * x;
    return qNum(`${X} ≧ 0 のとき、つねに ${X}<sup>3</sup> ${MINUS} ${A}${X} + <i>k</i> ≧ 0 が成り立つような定数 <i>k</i> の最小値を求めなさい。`, ans,
      { idea: '左辺を f(x) として、x ≧ 0 での f(x) の最小値が 0 以上になればよい。', hint: `<i>f</i>′(${X}) = 3${X}<sup>2</sup> ${MINUS} ${A} = 3(${X} + ${a})(${X} ${MINUS} ${a})。${X} ≧ 0 での最小は ${X} = ${a}。`,
        steps: [`${X} ≧ 0 での最小値 <i>f</i>(${a}) = ${a ** 3} ${MINUS} ${A * a} + <i>k</i> = <i>k</i> ${MINUS} ${2 * a ** 3}`, `<i>k</i> ${MINUS} ${2 * a ** 3} ≧ 0 → <i>k</i> ≧ ${2 * a ** 3}`],
        verify: v => { const k = v.toNumber(); let mn = Infinity; for (let i = 0; i <= 8000; i++) mn = Math.min(mn, f(i * 0.001) + k); return Math.abs(mn) < 1e-6; } });
  });

// ======== 体系数学4 第3章 積分法 ========
/** ∫ の上端・下端（CSS .lim で上下に重ねる） */
const limH = (a, b) => `<span class="lim"><sup>${b}</sup><sub>${a}</sub></span>`;
const intH = (a, b, body, v = 'x') => `∫${limH(nstr(a), nstr(b))} (${body}) <i>d${v}</i>`;
const brH = (body, a, b) => `[${body}]${limH(nstr(a), nstr(b))}`;
/** 不定積分の係数列（積分定数は0） */
const antiCs = cs => cs.map((c, i) => toFr(c).div(F_(cs.length - i))).concat([F_(0)]);
const defInt = (cs, a, b) => { const A = antiCs(cs); return pEv(A, b).sub(pEv(A, a)); };
/** 根 α < β の (x − α)(x − β) の係数 × k */
const rootCs = (k, al, be) => [k, -k * (al + be), k * al * be];

gen('T4-3-1',
  () => {   // 不定積分を選ぶ
    const cs = [3 * nz(-2, 2), 2 * ri(-3, 3), ri(-6, 6)], A = antiCs(cs).slice(0, 3);
    const opt = (ds, html) => fnOpt(`${html} + <i>C</i>`, x => dnum(polyF(ds.concat([0])), x));
    const H = ds => pH(ds.concat([0])).replace(/ ([+−]) 0$/, '');
    const r = opt(A, H(A)), w = [[cs[0], cs[1], cs[2]], [toFr(cs[0]).div(F_(2)), toFr(cs[1]), toFr(cs[2])], [toFr(cs[0]).mul(F_(3)), toFr(cs[1]).mul(F_(2)), toFr(cs[2])], [A[0], toFr(cs[1]), toFr(cs[2])]].map(d => opt(d, H(d)));
    return chooseFn(`不定積分 ∫(${pH(cs)}) <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, r, w, polyF(cs), SAMP_T,
      { idea: '∫xⁿ dx = xⁿ⁺¹/(n + 1) + C。項ごとに積分する。答えを微分してもとに戻るか確かめるとよい。', hint: `${X}<sup>2</sup> → ${fracHTML('1', '3')}${X}<sup>3</sup>，${X} → ${fracHTML('1', '2')}${X}<sup>2</sup>，定数 <i>k</i> → <i>k</i>${X}。`,
        steps: [`∫(${pH(cs)}) <i>dx</i> = ${H(A)} + <i>C</i>`, `（微分すると ${pH(cs)} に戻る）`] });
  },
  () => {   // F′(x) = f(x)，F(p) = q のとき F(r)
    const cs = [3 * nz(-2, 2), 2 * ri(-3, 3), ri(-5, 5)], p = ri(-2, 2), q = ri(-6, 6), r = ri(-2, 3);
    if (r === p) return null;
    const A = antiCs(cs), C = F_(q).sub(pEv(A, p)), ans = pEv(A, r).add(C);
    return qNum(`<i>F</i>′(${X}) = ${pH(cs)}，<i>F</i>(${nstr(p)}) = ${nstr(q)} を満たす関数 <i>F</i>(${X}) について、<i>F</i>(${nstr(r)}) の値を求めなさい。`, ans,
      { idea: 'F(x) は f(x) の不定積分。積分定数 C を条件 F(p) = q から決める。', hint: `<i>F</i>(${X}) = ${pH(A)} + <i>C</i> とおいて、${X} = ${nstr(p)} を代入しよう。`.replace(/ \+ 0 \+ <i>C<\/i>/, ' + <i>C</i>'),
        steps: [`<i>F</i>(${X}) = ${pH(A)} + <i>C</i>`.replace(/ \+ 0 \+/, ' +'), `<i>F</i>(${nstr(p)}) = ${fh(pEv(A, p))} + <i>C</i> = ${nstr(q)} → <i>C</i> = ${fh(C)}`, `<i>F</i>(${nstr(r)}) = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), q + simp(polyF(cs), p, r)) });
  },
  () => {   // 接線の傾きが f′ で点を通る曲線
    const a = nz(-2, 2), b = ri(-4, 4), x0 = ri(-2, 2), y0 = ri(-5, 5), cs = [2 * a, b], A = antiCs(cs), C = F_(y0).sub(pEv(A, x0));
    return qMulti(`曲線 <i>y</i> = <i>f</i>(${X}) 上の点 (${X}, <i>y</i>) における接線の傾きが ${pH(cs)} で、この曲線は点 (${nstr(x0)}, ${nstr(y0)}) を通る。<i>f</i>(${X}) = <i>a</i>${X}<sup>2</sup> + <i>b</i>${X} + <i>c</i> とするとき、<i>a</i>，<i>b</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: F_(a) }, { label: '<i>b</i>', answer: F_(b) }, { label: '<i>c</i>', answer: C }],
      { idea: '接線の傾き = f′(x)。f(x) は f′(x) の不定積分で、通る点から積分定数を決める。', hint: `<i>f</i>(${X}) = ∫(${pH(cs)}) <i>dx</i> = ${pH(A.slice(0, 2).concat([0])).replace(/ [+−] 0$/, '')} + <i>C</i>。`,
        steps: [`<i>f</i>(${X}) = ${pH(A.slice(0, 2).concat([0])).replace(/ [+−] 0$/, '')} + <i>C</i>`, `(${nstr(x0)}, ${nstr(y0)}) を通るので <i>C</i> = ${fh(C)}`],
        verify: ([P2, Q, R]) => nr(P2.toNumber() * 2, 2 * a) && nr(Q.toNumber(), b) && nr(P2.toNumber() * x0 * x0 + Q.toNumber() * x0 + R.toNumber(), y0) });
  });

gen('T4-3-2',
  () => {   // 定積分の計算
    const deg = pick([1, 2, 2, 2]), cs = deg === 1 ? [nz(-4, 4), ri(-5, 5)] : [3 * nz(-2, 2), ri(-4, 4), ri(-5, 5)];
    const a = ri(-2, 1), b = ri(a + 1, 3), ans = defInt(cs, a, b), A = antiCs(cs);
    return qNum('次の定積分を求めなさい。', ans, { expr: intH(a, b, pH(cs)),
      idea: '∫ₐᵇ f(x) dx = F(b) − F(a)（F は不定積分の1つ）。', hint: `不定積分は ${pH(A).replace(/ [+−] 0$/, '')}。上端 ${nstr(b)} と下端 ${nstr(a)} を入れて引こう。`,
      steps: [`= ${brH(pH(A).replace(/ [+−] 0$/, ''), a, b)}`, `= ${fh(pEv(A, b))} ${MINUS} ${par(pEv(A, a))} = ${fh(ans)}`],
      verify: v => nr(v.toNumber(), simp(polyF(cs), a, b)) });
  },
  () => {   // ∫(x − α)(x − β) dx = −(β − α)³/6
    let al, be; do { al = ri(-3, 2); be = ri(-2, 4); } while (be <= al);
    const cs = rootCs(1, al, be), ans = F_(-((be - al) ** 3), 6);
    return qNum('次の定積分を求めなさい。', ans, { expr: intH(al, be, pH(cs)),
      idea: '∫ₐᵝ (x − α)(x − β) dx = −(β − α)³/6 が使える（ふつうに計算してもよい）。', hint: `${pH(cs)} = ${fct2(al, be)}。上端と下端がちょうど2つの解になっているよ。`,
      steps: [`被積分関数 = ${fct2(al, be)}`, `= ${MINUS}${fracHTML(`(${nstr(be)} ${MINUS} ${pn(al)})<sup>3</sup>`, '6')} = ${MINUS}${fracHTML(`${(be - al) ** 3}`, '6')} = ${fh(ans)}`],
      verify: v => nr(v.toNumber(), simp(polyF(cs), al, be)) });
  },
  () => {   // ∫ₐˣ f(t) dt = x² + px + q  →  q と a
    const a = nz(-3, 3), p = ri(-5, 5), q = -a * a - p * a, c = ri(-3, 3);
    return qMulti(`等式 ∫${limH(nstr(a), X)} <i>f</i>(<i>t</i>) <i>dt</i> = ${X}<sup>2</sup> ${p ? (p < 0 ? MINUS : '+') + ' ' + (Math.abs(p) === 1 ? '' : Math.abs(p)) + X + ' ' : ''}+ <i>q</i> を満たす関数 <i>f</i>(${X}) と定数 <i>q</i> について、<i>q</i> の値と <i>f</i>(${nstr(c)}) の値を求めなさい。`,
      [{ label: '<i>q</i>', answer: F_(q) }, { label: `<i>f</i>(${nstr(c)})`, answer: F_(2 * c + p) }],
      { idea: '両辺を x で微分すると f(x) が出る（d/dx ∫ₐˣ f(t) dt = f(x)）。x = a を代入すると左辺は 0。', hint: `両辺を ${X} で微分すると <i>f</i>(${X}) = 2${X} ${p < 0 ? MINUS : '+'} ${Math.abs(p)}。${X} = ${nstr(a)} を代入すると左辺は 0 になるよ。`,
        steps: [`微分して <i>f</i>(${X}) = ${pH([2, p])}，<i>f</i>(${nstr(c)}) = ${2 * c + p < 0 ? MINUS + Math.abs(2 * c + p) : 2 * c + p}`, `${X} = ${nstr(a)} を代入：0 = ${a * a} ${p * a < 0 ? MINUS : '+'} ${Math.abs(p * a)} + <i>q</i> → <i>q</i> = ${nstr(q)}`],
        verify: ([Q, V]) => nr(Q.toNumber(), -(a * a + p * a)) && nr(V.toNumber(), dnum(x => x * x + p * x + Q.toNumber(), c)) });
  },
  () => {   // ∫₀ᵇ |x − a| dx
    const a = ri(1, 4), b = ri(a + 1, 6), ans = F_(a * a + (b - a) ** 2, 2);
    return qNum('次の定積分を求めなさい。', ans, { expr: intH(0, b, `|${P.lin(1, -a).html()}|`),
      idea: '絶対値は、中身の符号で区間を分けてはずす。グラフ（折れ線）と x 軸の間の面積として考えてもよい。', hint: `0 ≦ ${X} ≦ ${a} では |${P.lin(1, -a).html()}| = ${P.lin(-1, a).html()}，${a} ≦ ${X} ≦ ${b} では ${P.lin(1, -a).html()}。`,
      steps: [`= ${intH(0, a, P.lin(-1, a).html())} + ${intH(a, b, P.lin(1, -a).html())}`, `= ${fracHTML(String(a * a), '2')} + ${fracHTML(String((b - a) ** 2), '2')} = ${fh(ans)}`],
      verify: v => nr(v.toNumber(), simp(x => Math.abs(x - a), 0, a) + simp(x => Math.abs(x - a), a, b)) });
  });

gen('T4-3-3',
  () => {   // 放物線と x 軸で囲まれた部分
    let al, be; do { al = ri(-3, 2); be = ri(-2, 4); } while (be <= al || be - al > 5);
    const k = pick([1, 1, -1, 2, -2]), cs = rootCs(k, al, be), f = polyF(cs), S = F_(Math.abs(k) * (be - al) ** 3, 6);
    const fig = plotFig({ x0: Math.min(al - 0.8, -0.4), x1: Math.max(be + 0.8, 0.4), curves: [{ f }], fills: [{ lo: x => Math.min(0, f(x)), hi: x => Math.max(0, f(x)), a: al, b: be }], area: S.toNumber(), aria: '放物線と x 軸で囲まれた部分の図' });
    return qNum(`放物線 <i>y</i> = ${pH(cs)} と ${X} 軸で囲まれた部分の面積を求めなさい。`, S,
      { fig, idea: 'x 軸との交点を求め、その間で (上の式) − (下の式) を積分する。(x − α)(x − β) の形なら |a|(β − α)³/6。', hint: `${pH(cs)} = ${k === 1 ? '' : k === -1 ? MINUS : nstr(k)}${fct2(al, be)}。${X} 軸との交点は ${X} = ${nstr(al)}，${nstr(be)}。`,
        steps: [`交点 ${X} = ${nstr(al)}，${nstr(be)}，この間で放物線は ${X} 軸より${k > 0 ? '下' : '上'}`, `<i>S</i> = ${k > 0 ? MINUS : ''}${intH(al, be, pH(cs))}`, `= ${fracHTML(`${Math.abs(k) === 1 ? '' : Math.abs(k)}(${nstr(be)} ${MINUS} ${pn(al)})<sup>3</sup>`, '6')} = ${fh(S)}`],
        verify: v => nr(v.toNumber(), Math.abs(simp(f, al, be))) });
  },
  () => {   // 放物線と直線で囲まれた部分
    let al, be; do { al = ri(-3, 2); be = ri(-2, 4); } while (be <= al || be - al > 4);
    const m = ri(-2, 2), n = ri(-2, 3), pc = [1, -(al + be) + m, al * be + n], f = polyF(pc), g = x => m * x + n, S = F_((be - al) ** 3, 6);
    const fig = plotFig({ x0: Math.min(al - 0.8, -0.4), x1: Math.max(be + 0.8, 0.4), curves: [{ f }, { f: g }], fills: [{ lo: f, hi: g, a: al, b: be }], area: S.toNumber(), aria: '放物線と直線で囲まれた部分の図' });
    return qNum(`放物線 <i>y</i> = ${pH(pc)} と直線 <i>y</i> = ${pH([m, n]).replace(/^0x [+−] /, '') || '0'} で囲まれた部分の面積を求めなさい。`.replace('<i>y</i> = 0 で', '<i>y</i> = 0 で'), S,
      { fig, idea: '連立して交点の x 座標 α，β を求め、∫ₐᵝ{(上) − (下)} dx。差が −(x − α)(x − β) になるので (β − α)³/6。', hint: `(直線) ${MINUS} (放物線) = ${MINUS}(${pH(rootCs(1, al, be))}) = ${MINUS}${fct2(al, be)}。`,
        steps: [`交点の ${X} 座標：${pH(rootCs(1, al, be))} = 0 → ${X} = ${nstr(al)}，${nstr(be)}`, `<i>S</i> = ${intH(al, be, `${MINUS}${fct2(al, be)}`)}`, `= ${fracHTML(`(${nstr(be)} ${MINUS} ${pn(al)})<sup>3</sup>`, '6')} = ${fh(S)}`],
        verify: v => nr(v.toNumber(), simp(x => g(x) - f(x), al, be)) });
  },
  () => {   // y = 曲線，x 軸，x = p，x = q で囲まれた部分（曲線は x 軸より上）
    const c = ri(1, 4), cs = [1, 0, c], p = ri(-2, 1), q = ri(p + 1, 3), f = polyF(cs), S = defInt(cs, p, q);
    const fig = plotFig({ x0: Math.min(p - 0.7, -0.4), x1: Math.max(q + 0.7, 0.4), curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: p, b: q }], area: S.toNumber(), aria: '曲線と x 軸と2本の直線で囲まれた部分の図' });
    return qNum(`放物線 <i>y</i> = ${pH(cs)} と ${X} 軸、および2直線 ${X} = ${nstr(p)}，${X} = ${nstr(q)} で囲まれた部分の面積を求めなさい。`, S,
      { fig, idea: '曲線が x 軸より上にある区間では、面積 = ∫ₚᵠ f(x) dx。', hint: `${X}<sup>2</sup> + ${c} &gt; 0 なので、そのまま ${nstr(p)} から ${nstr(q)} まで積分すればよい。`,
        steps: [`<i>S</i> = ${intH(p, q, pH(cs))}`, `= ${brH(pH(antiCs(cs)).replace(/ [+−] 0$/, ''), p, q)} = ${fh(S)}`],
        verify: v => nr(v.toNumber(), simp(f, p, q)) });
  },
  () => {   // 2つの放物線で囲まれた部分
    let al, be; do { al = ri(-2, 1); be = ri(-1, 3); } while (be <= al);
    const k = pick([1, 2]), c0 = ri(-2, 2), g = [1, 0, c0], fcs = [1 + k, -k * (al + be), k * al * be + c0], S = F_(k * (be - al) ** 3, 6);
    const ff = polyF(fcs), gf = polyF(g);
    const fig = plotFig({ x0: Math.min(al - 0.7, -0.4), x1: Math.max(be + 0.7, 0.4), curves: [{ f: ff }, { f: gf }], fills: [{ lo: ff, hi: gf, a: al, b: be }], area: S.toNumber(), aria: '2つの放物線で囲まれた部分の図' });
    return qNum(`2つの放物線 <i>y</i> = ${pH(fcs)}，<i>y</i> = ${pH(g)} で囲まれた部分の面積を求めなさい。`, S,
      { fig, idea: '2つの式の差を考える。差が k(x − α)(x − β) の形なら、面積は |k|(β − α)³/6。', hint: `差をとると (${pH(fcs)}) ${MINUS} (${pH(g)}) = ${pH(rootCs(k, al, be))}。`,
        steps: [`差 = ${k === 1 ? '' : k}${fct2(al, be)}，交点 ${X} = ${nstr(al)}，${nstr(be)}`, `<i>S</i> = ${fracHTML(`${k === 1 ? '' : k}(${nstr(be)} ${MINUS} ${pn(al)})<sup>3</sup>`, '6')} = ${fh(S)}`],
        verify: v => nr(v.toNumber(), simp(x => gf(x) - ff(x), al, be)) });
  });

gen('T4-3-4',
  () => {   // 回転体の体積：y = kx (0 ≦ x ≦ h) → 円錐
    const k = ri(1, 3), h = ri(1, 4), V = F_(k * k * h ** 3, 3), f = x => k * x;
    const fig = plotFig({ x0: -0.4, x1: h + 0.6, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: h }], marks: [{ name: 'A', x: h, y: k * h, dir: 0 }], aria: 'x 軸の周りに回転させる部分の図' });
    return qNum(`直線 <i>y</i> = ${k === 1 ? '' : k}${X} と ${X} 軸、直線 ${X} = ${h} で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
      { post: 'π', fig, idea: 'x 軸の周りの回転体の体積は V = π∫ₐᵇ y² dx（数Ⅲの内容）。', hint: `<i>y</i><sup>2</sup> = ${k * k === 1 ? '' : k * k}${X}<sup>2</sup> を 0 から ${h} まで積分して π を掛けよう。（底面の半径 ${k * h}、高さ ${h} の円錐になるよ）`,
        steps: [`<i>V</i> = π${intH(0, h, `${k * k === 1 ? '' : k * k}${X}<sup>2</sup>`)}`, `= π${brH(`${fracHTML(String(k * k), '3')}${X}<sup>3</sup>`, 0, h)} = ${fh(V)}π`],
        verify: v => nr(v.toNumber(), simp(x => f(x) ** 2, 0, h)) });
  },
  () => {   // y = x² (0 ≦ x ≦ a) を x 軸の周りに
    const a = ri(1, 3), V = F_(a ** 5, 5), f = x => x * x;
    const fig = plotFig({ x0: -0.4, x1: a + 0.5, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: a }], aria: 'x 軸の周りに回転させる部分の図' });
    return qNum(`放物線 <i>y</i> = ${X}<sup>2</sup> と ${X} 軸、直線 ${X} = ${a} で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
      { post: 'π', fig, idea: 'V = π∫ₐᵇ y² dx。y² = x⁴ になる。', hint: `π${intH(0, a, `${X}<sup>4</sup>`)} を計算しよう。`,
        steps: [`<i>V</i> = π${intH(0, a, `${X}<sup>4</sup>`)} = π${brH(`${fracHTML('1', '5')}${X}<sup>5</sup>`, 0, a)}`, `= ${fh(V)}π`],
        verify: v => nr(v.toNumber(), simp(x => x ** 4, 0, a)) });
  },
  () => {   // y = c − x² と x 軸で囲まれた部分を x 軸の周りに
    const r = ri(1, 2), c = r * r, V = F_(16 * r ** 5, 15), f = x => c - x * x;
    const fig = plotFig({ x0: -r - 0.6, x1: r + 0.6, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: -r, b: r }], aria: 'x 軸の周りに回転させる部分の図' });
    return qNum(`放物線 <i>y</i> = ${c} ${MINUS} ${X}<sup>2</sup> と ${X} 軸で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
      { post: 'π', fig, idea: 'x 軸との交点が積分区間。y² を展開してから積分する。左右対称なので 2 × ∫₀ でもよい。', hint: `交点は ${X} = ±${r}。<i>y</i><sup>2</sup> = (${c} ${MINUS} ${X}<sup>2</sup>)<sup>2</sup> = ${pH([1, 0, -2 * c, 0, c * c])}。`,
        steps: [`<i>V</i> = π${intH(-r, r, pH([1, 0, -2 * c, 0, c * c]))}`, `= 2π${brH(`${fracHTML('1', '5')}${X}<sup>5</sup> ${MINUS} ${fracHTML(String(2 * c), '3')}${X}<sup>3</sup> + ${c * c}${X}`, 0, r)}`, `= ${fh(V)}π`],
        verify: v => nr(v.toNumber(), simp(x => f(x) ** 2, -r, r)) });
  },
  () => {   // 断面積から体積
    const h = ri(2, 6), a = ri(1, 3), V = F_(a * a * h, 3);
    return qNum(`ある立体を、底面から高さ ${X} の平面で切ったときの断面は、1辺が ${fracHTML(`${a}(${h} ${MINUS} ${X})`, String(h))} の正方形になる（0 ≦ ${X} ≦ ${h}）。この立体の体積を求めなさい。`, V,
      { idea: '断面積 S(x) が分かれば、体積は V = ∫ₐᵇ S(x) dx。', hint: `断面積 <i>S</i>(${X}) = ${fracHTML(`${a * a}(${h} ${MINUS} ${X})<sup>2</sup>`, String(h * h))}。0 から ${h} まで積分しよう（四角すいになるよ）。`,
        steps: [`<i>V</i> = ${intH(0, h, fracHTML(`${a * a}(${h} ${MINUS} ${X})<sup>2</sup>`, String(h * h)))}`, `= ${fracHTML(String(a * a), String(h * h))} × ${fracHTML(String(h ** 3), '3')} = ${fh(V)}`],
        verify: v => nr(v.toNumber(), simp(x => (a * (h - x) / h) ** 2, 0, h)) });
  });

// ======== 体系数学4 第4章 数列 ========
const an = (k = '<i>n</i>') => `<i>a</i><sub>${k}</sub>`;
const sigH = (body, top = '<i>n</i>', from = '<i>k</i>=1') => `Σ${limH(from, top).replace('<sup>', '<sup>').replace(/<sub>(.*?)<\/sub>/, (m, a) => `<sub>${a}</sub>`)} (${body})`;
/** n の多項式（係数の列）の HTML */
const nH = cs => pH(cs).replace(/<i>x(<sup>\d+<\/sup>)?<\/i>/g, '<i>n$1</i>');
const kH = cs => pH(cs).replace(/<i>x(<sup>\d+<\/sup>)?<\/i>/g, '<i>k$1</i>');
const SAMP_N = [1, 2, 3, 4, 5, 6, 7, 10];
/** 漸化式を順に計算（Fr） */
const iter = (a1, step, k) => { let a = F_(a1); for (let i = 1; i < k; i++) a = step(a, i); return a; };
const seqH = arr => arr.map(v => v instanceof Fr ? fh(v) : nstr(v)).join('，');

gen('T4-4-1',
  () => {   // 一般項から項の値
    const a = nz(-2, 3), b = ri(-5, 5), c = ri(-5, 5), k = ri(3, 10), cs = [a, b, c], ans = F_(a * k * k + b * k + c);
    return qNum(`一般項が ${an()} = ${nH(cs)} で表される数列の第 ${k} 項を求めなさい。`, ans,
      { idea: '第 k 項は、一般項の n に k を代入した値。', hint: `<i>n</i> = ${k} を代入しよう。`,
        steps: [`${an(k)} = ${a === 1 ? '' : a === -1 ? MINUS : nstr(a) + '·'}${k}<sup>2</sup> ${b < 0 ? MINUS : '+'} ${Math.abs(b)}·${k} ${c < 0 ? MINUS : '+'} ${Math.abs(c)} = ${fh(ans)}`],
        verify: v => v.toNumber() === a * k * k + b * k + c });
  },
  () => {   // 並びから一般項を選ぶ
    const kind = ri(0, 3), p = ri(2, 5), q = ri(-3, 3);
    const cands = [
      [`${an()} = ${nH([p, q])}`, n => p * n + q], [`${an()} = ${nH([1, 0, q])}`, n => n * n + q],
      [`${an()} = ${p}<sup><i>n</i></sup>`, n => p ** n], [`${an()} = (${MINUS}1)<sup><i>n</i></sup>·${p}<i>n</i>`, n => (-1) ** n * p * n],
      [`${an()} = ${nH([p, q + p])}`, n => p * n + q + p], [`${an()} = ${nH([1, 0, q + 1])}`, n => n * n + q + 1],
      [`${an()} = ${p}<sup><i>n</i>${MINUS}1</sup>`, n => p ** (n - 1)], [`${an()} = (${MINUS}1)<sup><i>n</i>+1</sup>·${p}<i>n</i>`, n => (-1) ** (n + 1) * p * n],
      [`${an()} = ${nH([p + 1, q])}`, n => (p + 1) * n + q], [`${an()} = ${nH([1, 1, q])}`, n => n * n + n + q]];
    const [h, f] = cands[kind], first = [1, 2, 3, 4, 5].map(f);
    const opts = cands.map(([hh, ff]) => fnOpt(hh, ff)), right = opts[kind], wr = shuffle(opts.filter((_, i) => i !== kind)).slice(0, 5);
    return chooseFn(`数列 ${seqH(first)}，… の一般項として正しいものを選びなさい。`, right, wr, f, SAMP_N,
      { idea: '隣りどうしの差や比を調べて、規則を見つける。選んだ式に n = 1，2，3 を入れて確かめる。', hint: kind === 0 ? `差がいつも ${p} だよ。` : kind === 1 ? '1，4，9，… との関係を見よう。' : kind === 2 ? `前の項の ${p} 倍になっているよ。` : '符号が交互に変わり、絶対値は一定ずつ増えるよ。',
        steps: [`${h}`, `<i>n</i> = 1，2，3 を入れると ${seqH(first.slice(0, 3))}`] });
  },
  () => {   // 分数の数列：第 k 項
    const p = ri(1, 3), q = ri(1, 4), k = ri(4, 12), ans = F_(k, p * k + q);
    const first = [1, 2, 3, 4].map(n => F_(n, p * n + q));
    return qNum(`数列 ${first.map(fh).join('，')}，… の第 ${k} 項を求めなさい（分子は 1，2，3，…，分母は一定の数ずつ増える）。`, ans,
      { idea: '分子と分母を別々の数列とみて、それぞれの一般項を求める。', hint: `分母は ${p * 1 + q}，${p * 2 + q}，${p * 3 + q}，… と ${p} ずつ増える。約分されている項に注意。`,
        steps: [`もとの分母は ${nH([p, q])}，分子は <i>n</i>`, `${an()} = ${fracHTML('<i>n</i>', nH([p, q]))}`, `${an(k)} = ${fracHTML(String(k), String(p * k + q))} = ${fh(ans)}`],
        verify: v => v.eq(F_(k, p * k + q)) && first.every((f, i) => f.eq(F_(i + 1, p * (i + 1) + q))) });
  });

gen('T4-4-2',
  () => {   // 等差数列の第 k 項
    const a = ri(-10, 10), d = nz(-5, 5), k = ri(8, 30), ans = F_(a + (k - 1) * d);
    return qNum(`初項 ${nstr(a)}，公差 ${nstr(d)} の等差数列の第 ${k} 項を求めなさい。`, ans,
      { idea: '等差数列の一般項 aₙ = a + (n − 1)d。', hint: `${an(k)} = ${nstr(a)} + (${k} ${MINUS} 1) × ${pn(d)}。`,
        steps: [`${an(k)} = ${nstr(a)} + ${k - 1} × ${pn(d)} = ${fh(ans)}`], verify: v => v.toNumber() === iter(a, x => x.add(F_(d)), k).toNumber() });
  },
  () => {   // 第 p 項と第 q 項から初項と公差
    const a = ri(-12, 12), d = nz(-4, 5), p = ri(2, 6), q = ri(p + 2, 15), ap = a + (p - 1) * d, aq = a + (q - 1) * d;
    return qMulti(`第 ${p} 項が ${nstr(ap)}，第 ${q} 項が ${nstr(aq)} である等差数列の初項と公差を求めなさい。`,
      [{ label: '初項', answer: F_(a) }, { label: '公差', answer: F_(d) }],
      { idea: 'a + (p − 1)d と a + (q − 1)d を連立する。2つの項の差は (q − p)d。', hint: `第 ${q} 項 ${MINUS} 第 ${p} 項 = ${q - p}<i>d</i> = ${nstr(aq - ap)}。`,
        steps: [`${q - p}<i>d</i> = ${nstr(aq - ap)} → <i>d</i> = ${nstr(d)}`, `<i>a</i> + ${p - 1} × ${pn(d)} = ${nstr(ap)} → <i>a</i> = ${nstr(a)}`],
        verify: ([A, D]) => A.toNumber() + (p - 1) * D.toNumber() === ap && A.toNumber() + (q - 1) * D.toNumber() === aq });
  },
  () => {   // 等差数列の和
    const a = ri(-10, 10), d = nz(-4, 4), n = ri(8, 25), l = a + (n - 1) * d, ans = F_(n * (a + l), 2);
    let s = 0; for (let i = 0; i < n; i++) s += a + i * d;
    return qNum(`初項 ${nstr(a)}，公差 ${nstr(d)} の等差数列の、初項から第 ${n} 項までの和を求めなさい。`, ans,
      { idea: 'Sₙ = n(a + l)/2（l は末項）= n{2a + (n − 1)d}/2。', hint: `末項は ${an(n)} = ${nstr(l)}。`,
        steps: [`末項 ${nstr(l)}`, `<i>S</i> = ${fracHTML(`${n}(${nstr(a)} + ${pn(l)})`, '2')} = ${fh(ans)}`], verify: v => v.toNumber() === s });
  },
  () => {   // 初めて負になる項
    const d = -ri(2, 5), a = ri(20, 80), n0 = Math.floor(a / -d) + 2;
    let n = 1; while (a + (n - 1) * d >= 0) n++;
    return qNum(`初項 ${a}，公差 ${nstr(d)} の等差数列で、初めて負の数になるのは第何項ですか。`, F_(n),
      { pre: '第', post: ' 項', idea: 'aₙ < 0 となる n の不等式を解き、それを満たす最小の自然数を答える。', hint: `${a} + (<i>n</i> ${MINUS} 1)(${MINUS}${-d}) &lt; 0 を解こう。`,
        steps: [`${a} ${MINUS} ${-d}(<i>n</i> ${MINUS} 1) &lt; 0 → <i>n</i> &gt; ${fh(F_(a, -d).add(F_(1)))}`, `最小の自然数は ${n}`],
        verify: v => { if (!v.isInt()) return false; const m = v.toNumber(); return a + (m - 1) * d < 0 && a + (m - 2) * d >= 0 && n0 > 0; } });
  });

gen('T4-4-3',
  () => {   // 等比数列の第 k 項
    const a = nz(-3, 3), r = pick([2, 3, -2, -3]), k = ri(4, 7), ans = F_(a * r ** (k - 1));
    return qNum(`初項 ${nstr(a)}，公比 ${nstr(r)} の等比数列の第 ${k} 項を求めなさい。`, ans,
      { idea: '等比数列の一般項 aₙ = arⁿ⁻¹。', hint: `${an(k)} = ${nstr(a)} × (${nstr(r)})<sup>${k - 1}</sup>。`,
        steps: [`${an(k)} = ${nstr(a)} × ${r < 0 ? '(' + nstr(r) + ')' : r}<sup>${k - 1}</sup> = ${nstr(a)} × ${pn(r ** (k - 1))} = ${fh(ans)}`], verify: v => v.eq(iter(a, x => x.mul(F_(r)), k)) });
  },
  () => {   // 第2項と第5項から公比と初項（実数）
    const a = nz(-3, 3), r = pick([2, 3, -2, -3, F_(1, 2)]), R = r instanceof Fr ? r : F_(r), a2 = F_(a).mul(R), a5 = F_(a).mul(R.pow(4));
    return qMulti(`第2項が ${fh(a2)}，第5項が ${fh(a5)} である等比数列（公比は実数）の初項と公比を求めなさい。`,
      [{ label: '初項', answer: F_(a) }, { label: '公比', answer: R }],
      { idea: 'ar = 第2項，ar⁴ = 第5項。割り算すると r³ が出る。', hint: `<i>r</i><sup>3</sup> = ${fh(a5)} ÷ ${par(a2)} = ${fh(a5.div(a2))}。`,
        steps: [`<i>r</i><sup>3</sup> = ${fh(R.pow(3))} → <i>r</i> = ${fh(R)}（実数）`, `<i>a</i> = ${fh(a2)} ÷ ${par(R)} = ${nstr(a)}`],
        verify: ([A, Q]) => A.mul(Q).eq(a2) && A.mul(Q.pow(4)).eq(a5) });
  },
  () => {   // 等比数列の和
    const a = nz(-3, 3), r = pick([2, 3, -2]), n = ri(4, 8), ans = F_(a * (r ** n - 1), r - 1);
    let s = 0; for (let i = 0; i < n; i++) s += a * r ** i;
    return qNum(`初項 ${nstr(a)}，公比 ${nstr(r)} の等比数列の、初項から第 ${n} 項までの和を求めなさい。`, ans,
      { idea: 'r ≠ 1 のとき Sₙ = a(rⁿ − 1)/(r − 1)。', hint: `${fracHTML(`${nstr(a)}{(${nstr(r)})<sup>${n}</sup> ${MINUS} 1}`, `${nstr(r)} ${MINUS} 1`)} を計算しよう。`,
        steps: [`(${nstr(r)})<sup>${n}</sup> = ${nstr(r ** n)}`, `<i>S</i> = ${fracHTML(`${nstr(a)} × ${pn(r ** n - 1)}`, nstr(r - 1))} = ${fh(ans)}`], verify: v => v.toNumber() === s });
  },
  () => {   // 3数が等比数列
    const a = ri(1, 4), r = ri(2, 4), b = a * r, c = a * r * r;
    return qNum(`3つの正の数 ${a}，<i>x</i>，${c} がこの順で等比数列になるとき、<i>x</i> の値を求めなさい。`, F_(b),
      { pre: '<i>x</i> =', idea: 'a，b，c がこの順に等比数列 ⇔ b² = ac（等比中項）。', hint: `<i>x</i><sup>2</sup> = ${a} × ${c}。<i>x</i> は正。`,
        steps: [`<i>x</i><sup>2</sup> = ${a * c}`, `<i>x</i> &gt; 0 より <i>x</i> = ${b}`], verify: v => v.toNumber() > 0 && v.toNumber() ** 2 === a * c });
  });

gen('T4-4-4',
  () => {   // Σ(pk + q)
    const p = nz(-3, 4), q = ri(-5, 5), n = ri(5, 20), ans = F_(p * n * (n + 1) / 2 + q * n);
    let s = 0; for (let k = 1; k <= n; k++) s += p * k + q;
    return qNum('次の和を求めなさい。', ans, { expr: sigH(kH([p, q]), n),
      idea: 'Σk = n(n + 1)/2，Σc = cn。Σ は項ごとに分けられる。', hint: `${nstr(p)}Σ<i>k</i> + Σ${pn(q)} と分けよう。`,
      steps: [`= ${nstr(p)} × ${fracHTML(`${n} × ${n + 1}`, '2')} + ${pn(q)} × ${n}`, `= ${fh(ans)}`], verify: v => v.toNumber() === s });
  },
  () => {   // Σk² ，Σk³
    const n = ri(5, 15), cube = Math.random() < 0.4, ans = F_(cube ? (n * (n + 1) / 2) ** 2 : n * (n + 1) * (2 * n + 1) / 6);
    let s = 0; for (let k = 1; k <= n; k++) s += cube ? k ** 3 : k * k;
    return qNum('次の和を求めなさい。', ans, { expr: `Σ${limH('<i>k</i>=1', n)} <i>k</i><sup>${cube ? 3 : 2}</sup>`,
      idea: cube ? 'Σk³ = {n(n + 1)/2}²。' : 'Σk² = n(n + 1)(2n + 1)/6。', hint: cube ? `{${fracHTML(`${n} × ${n + 1}`, '2')}}<sup>2</sup>。` : `${fracHTML(`${n} × ${n + 1} × ${2 * n + 1}`, '6')}。`,
      steps: [`= ${cube ? `${n * (n + 1) / 2}<sup>2</sup>` : fracHTML(`${n} × ${n + 1} × ${2 * n + 1}`, '6')} = ${fh(ans)}`], verify: v => v.toNumber() === s });
  },
  () => {   // Σ(k² + pk) を n の式で
    const p = nz(-3, 3), f = n => n * (n + 1) * (2 * n + 1) / 6 + p * n * (n + 1) / 2;
    // 正解：n(n+1)(2n+1+3p)/6
    const H = c => `${fracHTML('1', '6')}<i>n</i>(<i>n</i> + 1)(${nH([2, c])})`;
    const right = fnOpt(H(1 + 3 * p), f), wr = [fnOpt(H(1 + p), n => n * (n + 1) * (2 * n + 1 + p) / 6), fnOpt(H(1 + 3 * p + 3), n => n * (n + 1) * (2 * n + 4 + 3 * p) / 6), fnOpt(`${fracHTML('1', '6')}<i>n</i>(<i>n</i> ${MINUS} 1)(${nH([2, 1 + 3 * p])})`, n => n * (n - 1) * (2 * n + 1 + 3 * p) / 6), fnOpt(`${fracHTML('1', '3')}<i>n</i>(<i>n</i> + 1)(${nH([2, 1 + 3 * p])})`, n => n * (n + 1) * (2 * n + 1 + 3 * p) / 3)];
    let chk = n => { let s = 0; for (let k = 1; k <= n; k++) s += k * k + p * k; return s; };
    return chooseFn(`Σ${limH('<i>k</i>=1', '<i>n</i>')} (${kH([1, p, 0]).replace(/ [+−] 0$/, '')}) を計算した結果を選びなさい。`, right, wr, chk, SAMP_N,
      { idea: 'Σk² と Σk の公式を使い、共通因数 n(n + 1)/6 でくくる。', hint: `${fracHTML('1', '6')}<i>n</i>(<i>n</i> + 1)(2<i>n</i> + 1) ${p < 0 ? MINUS : '+'} ${Math.abs(p)} × ${fracHTML('1', '2')}<i>n</i>(<i>n</i> + 1)。`,
        steps: [`= ${fracHTML('1', '6')}<i>n</i>(<i>n</i> + 1){(2<i>n</i> + 1) ${p < 0 ? MINUS : '+'} ${Math.abs(3 * p)}}`, `= ${right.html}`] });
  },
  () => {   // Σ r^(k−1)
    const r = pick([2, 3]), n = ri(4, 9), c = ri(1, 3), ans = F_(c * (r ** n - 1), r - 1);
    let s = 0; for (let k = 1; k <= n; k++) s += c * r ** (k - 1);
    return qNum('次の和を求めなさい。', ans, { expr: `Σ${limH('<i>k</i>=1', n)} ${c === 1 ? '' : c + '·'}${r}<sup><i>k</i>${MINUS}1</sup>`,
      idea: '初項・公比を読み取って等比数列の和の公式を使う。', hint: `初項 ${c}，公比 ${r}，項数 ${n} の等比数列の和だよ。`,
      steps: [`= ${fracHTML(`${c}(${r}<sup>${n}</sup> ${MINUS} 1)`, `${r} ${MINUS} 1`)} = ${fh(ans)}`], verify: v => v.toNumber() === s });
  });

gen('T4-4-5',
  () => {   // 階差数列
    const a1 = ri(-3, 5), p = nz(-3, 4), q = ri(-3, 3), k = ri(5, 10);
    const seq = [a1]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + p * i + q);
    let ak = a1; for (let i = 1; i < k; i++) ak += p * i + q;
    return qNum(`数列 ${seqH(seq.slice(0, 5))}，… の第 ${k} 項を求めなさい（階差数列は等差数列）。`, F_(ak),
      { idea: '階差数列 bₙ を求め、aₙ = a₁ + Σ_{k=1}^{n−1} bₖ（n ≧ 2）。', hint: `階差は ${seqH(seq.slice(1, 5).map((v, i) => v - seq[i]))}，… と ${p} ずつ変わるよ。`,
        steps: [`階差 <i>b<sub>k</sub></i> = ${kH([p, q])}`, `${an(k)} = ${nstr(a1)} + Σ${limH('<i>k</i>=1', k - 1)} (${kH([p, q])}) = ${nstr(ak)}`],
        verify: v => { let x = a1; for (let i = 1; i < k; i++) x += seq[1] - seq[0] + p * (i - 1); return v.toNumber() === x; } });
  },
  () => {   // 部分分数分解の和
    const d = pick([1, 2]), n = ri(5, 20);
    let s = F_(0); for (let k = 1; k <= n; k++) s = s.add(F_(1, k * (k + d)));
    const H = d === 1 ? `${fracHTML('1', '1·2')} + ${fracHTML('1', '2·3')} + ${fracHTML('1', '3·4')} + … + ${fracHTML('1', `${n}·${n + 1}`)}` : `${fracHTML('1', '1·3')} + ${fracHTML('1', '2·4')} + ${fracHTML('1', '3·5')} + … + ${fracHTML('1', `${n}·${n + 2}`)}`;
    return qNum('次の和を求めなさい。', s, { expr: H,
      idea: `${fracHTML('1', `<i>k</i>(<i>k</i> + ${d})`)} = ${d === 1 ? '' : fracHTML('1', '2')}(${fracHTML('1', '<i>k</i>')} ${MINUS} ${fracHTML('1', `<i>k</i> + ${d}`)}) と分けると、途中が消える。`,
      hint: d === 1 ? '隣りどうしが打ち消し合って、最初と最後だけ残るよ。' : '打ち消し合ったあと、前の2つと後ろの2つが残るよ。',
      steps: [d === 1 ? `= 1 ${MINUS} ${fracHTML('1', String(n + 1))}` : `= ${fracHTML('1', '2')}(1 + ${fracHTML('1', '2')} ${MINUS} ${fracHTML('1', String(n + 1))} ${MINUS} ${fracHTML('1', String(n + 2))})`, `= ${fh(s)}`],
      verify: v => nr(v.toNumber(), (() => { let t = 0; for (let k = 1; k <= n; k++) t += 1 / (k * (k + d)); return t; })()) });
  },
  () => {   // 和 Sₙ から一般項
    const p = ri(-3, 3), q = ri(-3, 3), k = ri(4, 12), S = n => n * n + p * n + q;
    return qMulti(`初項から第 <i>n</i> 項までの和 <i>S<sub>n</sub></i> が <i>S<sub>n</sub></i> = ${nH([1, p, q])} で表される数列 {${an()}} について、${an(1)} と ${an(k)} を求めなさい。`,
      [{ label: an(1), answer: F_(S(1)) }, { label: an(k), answer: F_(S(k) - S(k - 1)) }],
      { idea: 'a₁ = S₁，n ≧ 2 のとき aₙ = Sₙ − Sₙ₋₁。', hint: `${an(k)} = <i>S</i><sub>${k}</sub> ${MINUS} <i>S</i><sub>${k - 1}</sub>。`,
        steps: [`${an(1)} = <i>S</i><sub>1</sub> = ${nstr(S(1))}`, `${an(k)} = ${nstr(S(k))} ${MINUS} ${pn(S(k - 1))} = ${nstr(S(k) - S(k - 1))}`],
        verify: ([A, B]) => A.toNumber() === 1 + p + q && B.toNumber() === 2 * k - 1 + p });
  });

gen('T4-4-6',
  () => {   // aₙ₊₁ = r aₙ + c の第 k 項
    const r = pick([2, 3, -2]), c = ri(-3, 3), a1 = ri(-2, 3), k = ri(4, 7), ans = iter(a1, x => x.mul(F_(r)).add(F_(c)), k);
    const al = F_(c, 1 - r), closed = F_(a1).sub(al).mul(F_(r).pow(k - 1)).add(al);
    return qNum(`${an(1)} = ${nstr(a1)}，${an('<i>n</i>+1')} = ${r}${an()} ${c < 0 ? MINUS : '+'} ${Math.abs(c)} で定められる数列の第 ${k} 項を求めなさい。`.replace(' + 0 で', ' で'), ans,
      { idea: 'α = rα + c を満たす α を使うと aₙ₊₁ − α = r(aₙ − α)。{aₙ − α} は公比 r の等比数列。順に計算してもよい。',
        hint: `α = ${r}α ${c < 0 ? MINUS : '+'} ${Math.abs(c)} から α = ${fh(al)}。${an()} ${MINUS} ${par(al)} が公比 ${nstr(r)} の等比数列。`,
        steps: [`${an()} ${MINUS} ${par(al)} = (${nstr(a1)} ${MINUS} ${par(al)}) × (${nstr(r)})<sup><i>n</i>${MINUS}1</sup>`, `<i>n</i> = ${k} として ${an(k)} = ${fh(ans)}`],
        verify: v => v.eq(closed) });
  },
  () => {   // aₙ₊₁ = aₙ + (pn + q)
    const a1 = ri(-3, 4), p = nz(-2, 3), q = ri(-3, 3), k = ri(5, 10), ans = iter(a1, (x, i) => x.add(F_(p * i + q)), k);
    return qNum(`${an(1)} = ${nstr(a1)}，${an('<i>n</i>+1')} = ${an()} + ${nH([p, q])}`.replace('+ −', MINUS + ' ') + ` で定められる数列の第 ${k} 項を求めなさい。`, ans,
      { idea: '{aₙ} の階差数列が pn + q。aₙ = a₁ + Σ_{k=1}^{n−1}(pk + q)。', hint: `${an(k)} = ${nstr(a1)} + Σ${limH('<i>k</i>=1', k - 1)} (${kH([p, q])})。`,
        steps: [`Σ${limH('<i>k</i>=1', k - 1)} (${kH([p, q])}) = ${nstr(p * (k - 1) * k / 2 + q * (k - 1))}`, `${an(k)} = ${fh(ans)}`],
        verify: v => v.toNumber() === a1 + p * (k - 1) * k / 2 + q * (k - 1) });
  },
  () => {   // 一般項を選ぶ（aₙ₊₁ = 2aₙ + c）
    const r = pick([2, 3]), c = ri(1, 3), a1 = ri(1, 3), al = c / (1 - r), A = a1 - al;  // aₙ = A rⁿ⁻¹ + al
    const f = n => A * r ** (n - 1) + al;
    const H = (m, e, cc) => fnOpt(`${an()} = ${m === 1 ? '' : m}·${r}<sup>${e}</sup> ${cc < 0 ? MINUS : '+'} ${Math.abs(cc)}`, n => m * r ** (e === '<i>n</i>' ? n : n - 1) + cc);
    const right = H(A, `<i>n</i>${MINUS}1`, al), wr = [H(A, '<i>n</i>', al), H(a1, `<i>n</i>${MINUS}1`, al), H(A, `<i>n</i>${MINUS}1`, -al), H(a1 + al, `<i>n</i>${MINUS}1`, al)];
    if (!Number.isInteger(al) || !Number.isInteger(A)) return null;
    return chooseFn(`${an(1)} = ${a1}，${an('<i>n</i>+1')} = ${r}${an()} + ${c} で定められる数列の一般項を選びなさい。`, right, wr, n => iter(a1, x => x.mul(F_(r)).add(F_(c)), n).toNumber(), SAMP_N.slice(0, 6),
      { idea: 'α = rα + c を解いて aₙ₊₁ − α = r(aₙ − α)。', hint: `α = ${r}α + ${c} → α = ${nstr(al)}。`,
        steps: [`${an('<i>n</i>+1')} + ${-al} = ${r}(${an()} + ${-al})`, `${an()} + ${-al} = ${A}·${r}<sup><i>n</i>${MINUS}1</sup>`, right.html] });
  });

const IND = [   // [式の html, 成り立つかどうか(n), 説明]
  ['2<sup><i>n</i></sup> &gt; <i>n</i><sup>2</sup>', n => 2n ** BigInt(n) > BigInt(n * n)],
  ['2<sup><i>n</i></sup> &gt; <i>n</i><sup>3</sup>', n => 2n ** BigInt(n) > BigInt(n) ** 3n],
  ['3<sup><i>n</i></sup> &gt; <i>n</i><sup>3</sup>', n => 3n ** BigInt(n) > BigInt(n) ** 3n],
  ['3<sup><i>n</i></sup> &gt; 5<i>n</i>', n => 3n ** BigInt(n) > BigInt(5 * n)],
  ['<i>n</i>! &gt; 2<sup><i>n</i></sup>', n => { let f = 1n; for (let i = 2; i <= n; i++) f *= BigInt(i); return f > 2n ** BigInt(n); }],
  ['<i>n</i>! &gt; 3<sup><i>n</i></sup>', n => { let f = 1n; for (let i = 2; i <= n; i++) f *= BigInt(i); return f > 3n ** BigInt(n); }]];
const indStart = ok => { let n0 = 80; while (n0 > 1 && ok(n0 - 1)) n0--; return n0; };
gen('T4-4-7',
  () => {   // 帰納法の k+1 の段階（和の公式）
    const which = ri(0, 2);
    const spec = [
      { s: `1 + 3 + 5 + … + (2<i>n</i> ${MINUS} 1) = <i>n</i><sup>2</sup>`, add: '(2<i>k</i> + 1)', f: k => (k + 1) ** 2, rh: '(<i>k</i> + 1)<sup>2</sup>', wr: [['<i>k</i><sup>2</sup> + 1', k => k * k + 1], ['(<i>k</i> + 2)<sup>2</sup>', k => (k + 2) ** 2], ['<i>k</i>(<i>k</i> + 1)', k => k * (k + 1)]] },
      { s: `1 + 2 + … + <i>n</i> = ${fracHTML('1', '2')}<i>n</i>(<i>n</i> + 1)`, add: '(<i>k</i> + 1)', f: k => (k + 1) * (k + 2) / 2, rh: `${fracHTML('1', '2')}(<i>k</i> + 1)(<i>k</i> + 2)`, wr: [[`${fracHTML('1', '2')}<i>k</i>(<i>k</i> + 2)`, k => k * (k + 2) / 2], [`${fracHTML('1', '2')}(<i>k</i> + 1)<sup>2</sup>`, k => (k + 1) ** 2 / 2], [`(<i>k</i> + 1)(<i>k</i> + 2)`, k => (k + 1) * (k + 2)]] },
      { s: `1<sup>2</sup> + 2<sup>2</sup> + … + <i>n</i><sup>2</sup> = ${fracHTML('1', '6')}<i>n</i>(<i>n</i> + 1)(2<i>n</i> + 1)`, add: '(<i>k</i> + 1)<sup>2</sup>', f: k => (k + 1) * (k + 2) * (2 * k + 3) / 6, rh: `${fracHTML('1', '6')}(<i>k</i> + 1)(<i>k</i> + 2)(2<i>k</i> + 3)`, wr: [[`${fracHTML('1', '6')}(<i>k</i> + 1)(<i>k</i> + 2)(2<i>k</i> + 1)`, k => (k + 1) * (k + 2) * (2 * k + 1) / 6], [`${fracHTML('1', '6')}<i>k</i>(<i>k</i> + 1)(2<i>k</i> + 3)`, k => k * (k + 1) * (2 * k + 3) / 6], [`${fracHTML('1', '6')}(<i>k</i> + 1)(<i>k</i> + 2)(2<i>k</i> + 2)`, k => (k + 1) * (k + 2) * (2 * k + 2) / 6]] }][which];
    const right = fnOpt(spec.rh, spec.f), wr = spec.wr.map(([h, f]) => fnOpt(h, f));
    return chooseFn(`等式 ${spec.s} を数学的帰納法で証明する。<i>n</i> = <i>k</i> のとき成り立つと仮定して、<i>n</i> = <i>k</i> + 1 のときを示すとき、左辺に ${spec.add} を加えた式が等しくなるべき式を選びなさい。`, right, wr, spec.f, SAMP_N,
      { idea: 'n = k + 1 のときの右辺は、もとの右辺の n に k + 1 を入れたもの。', hint: 'もとの式の右辺の <i>n</i> を <i>k</i> + 1 に置き換えよう。',
        steps: [`<i>n</i> = <i>k</i> + 1 のときの右辺：${spec.rh}`, '仮定の式に加えた結果がこれと等しくなることを示せば証明が完成する'] });
  },
  () => {   // 割り切れることの帰納法
    const a = pick([4, 5, 7, 9]), m = a - 1, c = pick([0, 0, 1]) ? 0 : null;
    if (c === 0) {   // aⁿ − 1 は a − 1 の倍数：a^(k+1) − 1 = a(aᵏ − 1) + □
      return qNum(`すべての自然数 <i>n</i> について ${a}<sup><i>n</i></sup> ${MINUS} 1 が ${m} の倍数であることを数学的帰納法で示す。${a}<sup><i>k</i>+1</sup> ${MINUS} 1 = ${a}(${a}<sup><i>k</i></sup> ${MINUS} 1) + □ と変形するとき、□ に入る数を求めなさい。`, F_(m),
        { idea: 'aᵏ − 1 が m の倍数という仮定を使える形に変形する。', hint: `${a}(${a}<sup><i>k</i></sup> ${MINUS} 1) = ${a}<sup><i>k</i>+1</sup> ${MINUS} ${a}。あと何を足せば ${a}<sup><i>k</i>+1</sup> ${MINUS} 1 になる？`,
          steps: [`${a}<sup><i>k</i>+1</sup> ${MINUS} 1 = ${a}(${a}<sup><i>k</i></sup> ${MINUS} 1) + ${m}`, `${a}<sup><i>k</i></sup> ${MINUS} 1 も ${m} も ${m} の倍数なので、${a}<sup><i>k</i>+1</sup> ${MINUS} 1 も ${m} の倍数`],
          verify: v => [1, 2, 3, 4].every(k => a ** (k + 1) - 1 === a * (a ** k - 1) + v.toNumber()) });
    }
    const b = pick([5, 3]), t = b === 5 ? 3 : 5, d = b === 5 ? 4 : 8, mm = b * t - t;   // 5ⁿ + 3 は 4 の倍数，3ⁿ + 5 は… 3+5=8，9+5=14 ×
    if (b === 3) return null;
    return qNum(`すべての自然数 <i>n</i> について ${b}<sup><i>n</i></sup> + ${t} が ${d} の倍数であることを数学的帰納法で示す。${b}<sup><i>k</i>+1</sup> + ${t} = ${b}(${b}<sup><i>k</i></sup> + ${t}) ${MINUS} □ と変形するとき、□ に入る数を求めなさい。`, F_(mm),
      { idea: '仮定の式 bᵏ + t を作り出して、残りが d の倍数になることを確かめる。', hint: `${b}(${b}<sup><i>k</i></sup> + ${t}) = ${b}<sup><i>k</i>+1</sup> + ${b * t}。`,
        steps: [`${b}<sup><i>k</i>+1</sup> + ${t} = ${b}(${b}<sup><i>k</i></sup> + ${t}) ${MINUS} ${mm}`, `${mm} = ${d} × ${mm / d} なので ${d} の倍数`],
        verify: v => [1, 2, 3, 4].every(k => b ** (k + 1) + t === b * (b ** k + t) - v.toNumber()) && (b + t) % d === 0 });
  },
  () => {   // 不等式が成り立つ最小の出発点
    const [h, ok] = pick(IND), n0 = indStart(ok);
    return qNum(`不等式 ${h} が、ある自然数 <i>n</i><sub>0</sub> 以上のすべての自然数 <i>n</i> で成り立ち、<i>n</i> = <i>n</i><sub>0</sub> ${MINUS} 1 では成り立たない。<i>n</i><sub>0</sub> を求めなさい。`, F_(n0),
      { pre: '<i>n</i><sub>0</sub> =', idea: '小さい n で順に調べて、成り立ち始める n を見つける（そこから先は数学的帰納法で示せる）。', hint: '<i>n</i> = 1，2，3，… と順に両辺を計算して比べよう。',
        steps: [`<i>n</i> = ${n0 - 1} では成り立たない`, `<i>n</i> = ${n0} で成り立ち、そこから先は帰納法で示せる`],
        verify: v => { if (!v.isInt() || v.toNumber() < 2) return false; const m = v.toNumber(); if (ok(m - 1)) return false; for (let n = m; n <= 80; n++) if (!ok(n)) return false; return true; } });
  });

// ======== 体系数学4 第5章 統計的な推測 ========
const dsum = (xs, ps) => xs.reduce((s, x, i) => s.add(F_(x).mul(ps[i])), F_(0));
const distTable = (xs, ps, name = '<i>X</i>') => htable([name, ...xs.map(nstr), '計'], [['<i>P</i>', ...ps.map(p => typeof p === 'string' ? p : fh(p)), '1']]);
const dec4 = v => p4(v);
/** 正規分布表の一部を問題文に出す（使う行＋まぎらわしい行） */
const ntabStem = zs => { const extra = zs.flatMap(z => [Math.abs(z) + 0.5, Math.abs(z) - 0.5]).filter(z => z > 0 && z < 3.9); return ntabHTML(zs.concat(extra.slice(0, 2))); };

gen('T4-5-1',
  () => {   // n 枚の硬貨の表の数
    const n = ri(3, 5), k = ri(0, n), ans = F_(nCr(n, k), 2 ** n);
    return qNum(`${n} 枚の硬貨を同時に投げて、表が出る枚数を <i>X</i> とする。<i>P</i>(<i>X</i> = ${k}) を求めなさい。`, ans,
      { idea: 'n 枚のうち k 枚が表になる出方は ₙCₖ 通り。全部で 2ⁿ 通り。', hint: `${n} 枚から表になる ${k} 枚を選ぶ方法は <sub>${n}</sub>C<sub>${k}</sub> 通り。`,
        steps: [`<sub>${n}</sub>C<sub>${k}</sub> = ${nCr(n, k)}，全部で 2<sup>${n}</sup> = ${2 ** n} 通り`, `<i>P</i> = ${fracHTML(String(nCr(n, k)), String(2 ** n))} = ${fh(ans)}`],
        verify: v => v.eq(wsum(bern(n, F_(1, 2)), s => s.reduce((a, b) => a + b) === k)) });
  },
  () => {   // 確率分布の表の空欄
    const den = pick([6, 8, 10, 12]), m = ri(3, 4), xs = Array.from({ length: m }, (_, i) => i), parts = [];
    let left = den; for (let i = 0; i < m - 1; i++) { const t = ri(1, left - (m - 1 - i)); parts.push(t); left -= t; } parts.push(left);
    if (parts.some(t => t < 1)) return null;
    const hole = ri(0, m - 1), ps = parts.map(t => F_(t, den)), ans = ps[hole];
    const shown = ps.map((p, i) => i === hole ? '<i>a</i>' : p);
    return qNum('確率変数 <i>X</i> の確率分布が次の表で与えられている。<i>a</i> の値を求めなさい。', ans,
      { pre: '<i>a</i> =', expr: distTable(xs, shown), idea: '確率の合計はかならず 1。', hint: '1 からほかの確率を引こう。',
        steps: [`<i>a</i> = 1 ${MINUS} (${ps.filter((_, i) => i !== hole).map(fh).join(' + ')}) = ${fh(ans)}`],
        verify: v => ps.reduce((s, p, i) => s.add(i === hole ? v : p), F_(0)).eq(F_(1)) && !v.isNeg() });
  },
  () => {   // 2個のさいころの大きいほう
    const k = ri(1, 6), ans = F_(2 * k - 1, 36);
    return qNum(`2個のさいころを投げて、出た目の大きいほう（同じならその目）を <i>X</i> とする。<i>P</i>(<i>X</i> = ${k}) を求めなさい。`, ans,
      { idea: 'X ≦ k となるのは2個とも k 以下。P(X = k) = P(X ≦ k) − P(X ≦ k − 1)。', hint: `2個とも ${k} 以下の出方は ${k}<sup>2</sup> 通り、2個とも ${k - 1} 以下は ${(k - 1) ** 2} 通り。`,
        steps: [`${k * k} ${MINUS} ${(k - 1) ** 2} = ${2 * k - 1} 通り`, `<i>P</i> = ${fracHTML(String(2 * k - 1), '36')}`],
        verify: v => { let c = 0; for (const a of D6) for (const b of D6) if (Math.max(a, b) === k) c++; return v.eq(F_(c, 36)); } });
  });

/** 期待値・分散の練習用の分布（小さい整数） */
function smallDist() {
  const den = pick([4, 5, 8, 10]), m = ri(3, 4), base = ri(-1, 2), step = pick([1, 2, 3]), xs = Array.from({ length: m }, (_, i) => base + i * step);
  const parts = []; let left = den; for (let i = 0; i < m - 1; i++) { const t = ri(1, Math.max(1, left - (m - 1 - i))); parts.push(t); left -= t; } parts.push(left);
  if (parts.some(t => t < 1)) return null;
  const ps = parts.map(t => F_(t, den)), E = dsum(xs, ps), E2 = dsum(xs.map(x => x * x), ps);
  return { xs, ps, E, V: E2.sub(E.mul(E)), E2 };
}
gen('T4-5-2',
  () => {   // 期待値
    const D = smallDist(); if (!D) return null;
    return qNum('確率変数 <i>X</i> の確率分布が次の表のとき、<i>X</i> の期待値 <i>E</i>(<i>X</i>) を求めなさい。', D.E,
      { expr: distTable(D.xs, D.ps), idea: 'E(X) = Σ xₖ pₖ（値 × 確率 を足す）。', hint: '各列で「値 × 確率」を計算して足そう。',
        steps: [`<i>E</i>(<i>X</i>) = ${D.xs.map((x, i) => `${pn(x)} × ${fh(D.ps[i])}`).join(' + ')}`, `= ${fh(D.E)}`],
        verify: v => nr(v.toNumber(), D.xs.reduce((s, x, i) => s + x * D.ps[i].toNumber(), 0)) });
  },
  () => {   // 分散
    const D = smallDist(); if (!D || D.E.d > 10) return null;
    return qNum('確率変数 <i>X</i> の確率分布が次の表のとき、<i>X</i> の分散 <i>V</i>(<i>X</i>) を求めなさい。', D.V,
      { expr: distTable(D.xs, D.ps), idea: 'V(X) = E(X²) − {E(X)}²（または Σ(x − m)²p）。', hint: `まず <i>E</i>(<i>X</i>) = ${fh(D.E)}。つぎに <i>E</i>(<i>X</i><sup>2</sup>) を求めよう。`,
        steps: [`<i>E</i>(<i>X</i>) = ${fh(D.E)}，<i>E</i>(<i>X</i><sup>2</sup>) = ${fh(D.E2)}`, `<i>V</i>(<i>X</i>) = ${fh(D.E2)} ${MINUS} (${fh(D.E)})<sup>2</sup> = ${fh(D.V)}`],
        verify: v => { const m = D.E.toNumber(); return nr(v.toNumber(), D.xs.reduce((s, x, i) => s + (x - m) ** 2 * D.ps[i].toNumber(), 0)); } });
  },
  () => {   // さいころの目の期待値・分散
    const sq = Math.random() < 0.5;
    return sq ? qNum('1個のさいころを投げて出る目を <i>X</i> とする。<i>X</i> の分散を求めなさい。', F_(35, 12),
      { idea: 'E(X) = 7/2，E(X²) = (1 + 4 + … + 36)/6 = 91/6。V = E(X²) − {E(X)}²。', hint: '<i>E</i>(<i>X</i><sup>2</sup>) = 91/6 だよ。',
        steps: [`<i>V</i> = ${fracHTML('91', '6')} ${MINUS} (${fracHTML('7', '2')})<sup>2</sup> = ${fracHTML('35', '12')}`], verify: v => nr(v.toNumber(), D6.reduce((s, x) => s + (x - 3.5) ** 2, 0) / 6) })
      : (() => { const a = ri(2, 5), b = ri(-10, 10), E = F_(7 * a, 2).add(F_(b)); return qNum(`1個のさいころを投げて出る目を <i>X</i> とし、得点を <i>Y</i> = ${a}<i>X</i> ${b < 0 ? MINUS : '+'} ${Math.abs(b)} とする。得点の期待値を求めなさい。`, E,
        { idea: 'E(aX + b) = aE(X) + b。さいころの目の期待値は 7/2。', hint: `<i>E</i>(<i>X</i>) = ${fracHTML('7', '2')}。`, steps: [`<i>E</i>(<i>Y</i>) = ${a} × ${fracHTML('7', '2')} ${b < 0 ? MINUS : '+'} ${Math.abs(b)} = ${fh(E)}`], verify: v => nr(v.toNumber(), D6.reduce((s, x) => s + a * x + b, 0) / 6) }); })();
  });

gen('T4-5-3',
  () => {   // E(aX + b)，V(aX + b)
    const m = ri(-5, 8), v = ri(1, 9), a = nz(-4, 4), b = nz(-10, 10);
    return qMulti(`確率変数 <i>X</i> の期待値が ${nstr(m)}，分散が ${v} のとき、<i>Y</i> = ${a === 1 ? '' : a === -1 ? MINUS : a}<i>X</i> ${b < 0 ? MINUS : '+'} ${Math.abs(b)} の期待値と分散を求めなさい。`,
      [{ label: '<i>E</i>(<i>Y</i>)', answer: F_(a * m + b) }, { label: '<i>V</i>(<i>Y</i>)', answer: F_(a * a * v) }],
      { idea: 'E(aX + b) = aE(X) + b，V(aX + b) = a²V(X)（b は分散に影響しない）。', hint: `分散は ${pn(a)}<sup>2</sup> 倍になるよ。`,
        steps: [`<i>E</i>(<i>Y</i>) = ${nstr(a)} × ${pn(m)} ${b < 0 ? MINUS : '+'} ${Math.abs(b)} = ${nstr(a * m + b)}`, `<i>V</i>(<i>Y</i>) = ${pn(a)}<sup>2</sup> × ${v} = ${a * a * v}`],
        verify: ([E, V]) => { const xs = [m - Math.sqrt(v), m + Math.sqrt(v)], ys = xs.map(x => a * x + b), me = (ys[0] + ys[1]) / 2; return nr(E.toNumber(), me) && nr(V.toNumber(), ((ys[0] - me) ** 2 + (ys[1] - me) ** 2) / 2); } });
  },
  () => {   // 独立な2つのさいころ：E(X + Y)，E(XY)
    const prod = Math.random() < 0.5, ans = prod ? F_(49, 4) : F_(7);
    return qNum(`大小2個のさいころを投げて、大きいさいころの目を <i>X</i>，小さいさいころの目を <i>Y</i> とする。<i>E</i>(${prod ? '<i>XY</i>' : '<i>X</i> + <i>Y</i>'}) を求めなさい。`, ans,
      { idea: prod ? 'X と Y が独立なら E(XY) = E(X)E(Y)。' : 'E(X + Y) = E(X) + E(Y)（独立でなくても成り立つ）。', hint: `<i>E</i>(<i>X</i>) = <i>E</i>(<i>Y</i>) = ${fracHTML('7', '2')}。`,
        steps: [prod ? `${fracHTML('7', '2')} × ${fracHTML('7', '2')} = ${fracHTML('49', '4')}` : `${fracHTML('7', '2')} + ${fracHTML('7', '2')} = 7`],
        verify: v => { let s = 0; for (const a of D6) for (const b of D6) s += prod ? a * b : a + b; return nr(v.toNumber(), s / 36); } });
  },
  () => {   // 独立なら V(aX + bY) = a²V(X) + b²V(Y)
    const vx = ri(1, 6), vy = ri(1, 6), a = nz(-3, 3), b = nz(-3, 3), ans = F_(a * a * vx + b * b * vy);
    return qNum(`確率変数 <i>X</i>，<i>Y</i> は互いに独立で、<i>V</i>(<i>X</i>) = ${vx}，<i>V</i>(<i>Y</i>) = ${vy} である。<i>V</i>(${a === 1 ? '' : a === -1 ? MINUS : a}<i>X</i> ${b < 0 ? MINUS : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}<i>Y</i>) を求めなさい。`, ans,
      { idea: 'X，Y が独立のとき V(aX + bY) = a²V(X) + b²V(Y)。引き算でも分散は足す。', hint: `${pn(a)}<sup>2</sup> × ${vx} + ${pn(b)}<sup>2</sup> × ${vy}。`,
        steps: [`= ${a * a} × ${vx} + ${b * b} × ${vy} = ${fh(ans)}`],
        verify: v => { const X2 = [-Math.sqrt(vx), Math.sqrt(vx)], Y2 = [-Math.sqrt(vy), Math.sqrt(vy)]; let s = 0; for (const x of X2) for (const y of Y2) s += (a * x + b * y) ** 2; return nr(v.toNumber(), s / 4); } });
  });

const BIN_NICE = [[100, F_(1, 2)], [400, F_(1, 2)], [100, F_(1, 5)], [900, F_(1, 10)], [64, F_(1, 2)], [36, F_(1, 2)], [225, F_(1, 5)], [1600, F_(1, 5)], [400, F_(1, 5)], [144, F_(1, 2)]];
gen('T4-5-4',
  () => {   // 二項分布の確率
    const p = pick([F_(1, 2), F_(1, 3), F_(1, 6), F_(2, 3)]), n = ri(3, p.d === 6 ? 4 : 6), k = ri(0, n), q = F_(1).sub(p), ans = F_(nCr(n, k)).mul(p.pow(k)).mul(q.pow(n - k));
    return qNum(`1回の試行で事象 A が起こる確率が ${fh(p)} である。この試行を ${n} 回繰り返すとき、A がちょうど ${k} 回起こる確率を求めなさい。`, ans,
      { idea: '反復試行の確率 ₙCₖ pᵏ (1 − p)ⁿ⁻ᵏ。A の回数 X は二項分布 B(n, p) に従う。', hint: `<sub>${n}</sub>C<sub>${k}</sub> × (${fh(p)})<sup>${k}</sup> × (${fh(q)})<sup>${n - k}</sup>。`,
        steps: [`<sub>${n}</sub>C<sub>${k}</sub> = ${nCr(n, k)}`, `${nCr(n, k)} × (${fh(p)})<sup>${k}</sup> × (${fh(q)})<sup>${n - k}</sup> = ${fh(ans)}`],
        verify: v => v.eq(wsum(bern(n, p), s => s.reduce((a, b) => a + b) === k)) });
  },
  () => {   // B(n, p) の期待値と分散
    const n = pick([10, 12, 18, 20, 30, 60, 90, 120]), p = pick([F_(1, 2), F_(1, 3), F_(1, 6), F_(2, 3), F_(1, 4)]), E = p.mul(F_(n)), V = E.mul(F_(1).sub(p));
    return qMulti(`さいころや硬貨のように、1回で起こる確率が ${fh(p)} の試行を ${n} 回繰り返す。起こる回数 <i>X</i> の期待値と分散を求めなさい。`,
      [{ label: '<i>E</i>(<i>X</i>)', answer: E }, { label: '<i>V</i>(<i>X</i>)', answer: V }],
      { idea: 'X が B(n, p) に従うとき E(X) = np，V(X) = np(1 − p)。', hint: `<i>n</i> = ${n}，<i>p</i> = ${fh(p)}。`,
        steps: [`<i>E</i>(<i>X</i>) = ${n} × ${fh(p)} = ${fh(E)}`, `<i>V</i>(<i>X</i>) = ${n} × ${fh(p)} × ${fh(F_(1).sub(p))} = ${fh(V)}`],
        verify: ([e, v]) => { if (n > 12) return e.eq(F_(n).mul(p)) && v.eq(F_(n).mul(p).mul(F_(1).sub(p))); const B = bern(n, p); const m = B.reduce((s, [sq, w]) => s.add(w.mul(F_(sq.reduce((a, b) => a + b)))), F_(0)); const m2 = B.reduce((s, [sq, w]) => s.add(w.mul(F_(sq.reduce((a, b) => a + b) ** 2))), F_(0)); return e.eq(m) && v.eq(m2.sub(m.mul(m))); } });
  },
  () => {   // 標準偏差
    const [n, p] = pick(BIN_NICE), V = F_(n).mul(p).mul(F_(1).sub(p)), s = Math.sqrt(V.toNumber());
    return qNum(`確率変数 <i>X</i> が二項分布 <i>B</i>(${n}, ${fh(p)}) に従うとき、<i>X</i> の標準偏差を求めなさい。`, F_(s),
      { idea: 'σ(X) = √V(X) = √{np(1 − p)}。', hint: `<i>V</i>(<i>X</i>) = ${n} × ${fh(p)} × ${fh(F_(1).sub(p))} = ${fh(V)}。`,
        steps: [`<i>V</i>(<i>X</i>) = ${fh(V)}`, `σ = √${fh(V)} = ${s}`], verify: v => nr(v.toNumber() ** 2, n * p.toNumber() * (1 - p.toNumber())) });
  });

gen('T4-5-5',
  () => {   // 標準正規分布の確率
    const a = ri(5, 250) / 100, kind = ri(0, 2), b = ri(5, 250) / 100;
    let ans, H, st, chk;
    if (kind === 0) { ans = ntab(a) + ntab(b); H = `<i>P</i>(${MINUS}${z2(a)} ≦ <i>Z</i> ≦ ${z2(b)})`; st = [`= p(${z2(a)}) + p(${z2(b)})`, `= ${ntab(a).toFixed(4)} + ${ntab(b).toFixed(4)}`]; chk = normP(-a, b); }
    else if (kind === 1) { ans = 0.5 - ntab(a); H = `<i>P</i>(<i>Z</i> ≧ ${z2(a)})`; st = [`= 0.5 ${MINUS} p(${z2(a)})`, `= 0.5 ${MINUS} ${ntab(a).toFixed(4)}`]; chk = 0.5 - normP(0, a); }
    else { if (a === b) return null; const lo = Math.min(a, b), hi = Math.max(a, b); ans = ntab(hi) - ntab(lo); H = `<i>P</i>(${z2(lo)} ≦ <i>Z</i> ≦ ${z2(hi)})`; st = [`= p(${z2(hi)}) ${MINUS} p(${z2(lo)})`, `= ${ntab(hi).toFixed(4)} ${MINUS} ${ntab(lo).toFixed(4)}`]; chk = normP(lo, hi); }
    const A = dec4(ans);
    return qNum(`確率変数 <i>Z</i> が標準正規分布 <i>N</i>(0, 1) に従うとき、${H} を正規分布表を使って求めなさい（小数第4位まで）。`, A,
      { style: 'dec', expr: ntabStem([a, b]), idea: 'p(z) = P(0 ≦ Z ≦ z)。グラフは y 軸について対称で、右半分の面積は 0.5。', hint: 'グラフをかいて、どの部分の面積かを考えよう。', steps: st.concat([`= ${A.toNumber()}`]),
        verify: v => Math.abs(v.toNumber() - chk) < 0.00025 });
  },
  () => {   // N(m, σ²) の確率
    const m = pick([50, 60, 65, 160, 170]), s = pick([4, 5, 10, 8]), z = pick([0.5, 1, 1.5, 2, 1.25, 0.75, 2.5]), up = Math.random() < 0.5, x = m + (up ? 1 : -1) * z * s;
    const ans = dec4(0.5 - ntab(z));
    return qNum(`確率変数 <i>X</i> が正規分布 <i>N</i>(${m}, ${s}<sup>2</sup>) に従うとき、<i>P</i>(<i>X</i> ${up ? '≧' : '≦'} ${x}) を求めなさい（小数第4位まで）。`, ans,
      { style: 'dec', expr: ntabStem([z]), idea: 'Z = (X − m)/σ と標準化すると Z は N(0, 1) に従う。', hint: `<i>Z</i> = ${fracHTML(`<i>X</i> ${MINUS} ${m}`, String(s))} とおくと、<i>X</i> = ${x} のとき <i>Z</i> = ${up ? '' : MINUS}${z2(z)}。`,
        steps: [`<i>P</i>(<i>X</i> ${up ? '≧' : '≦'} ${x}) = <i>P</i>(<i>Z</i> ${up ? '≧' : '≦'} ${up ? '' : MINUS}${z2(z)})`, `= 0.5 ${MINUS} p(${z2(z)}) = 0.5 ${MINUS} ${ntab(z).toFixed(4)} = ${ans.toNumber()}`],
        verify: v => Math.abs(v.toNumber() - (up ? normP((x - m) / s, 8) : normP(-8, (x - m) / s))) < 0.00025 });
  },
  () => {   // 二項分布の正規分布による近似
    const [n, p] = pick(BIN_NICE.filter(([n]) => n >= 100)), m = F_(n).mul(p).toNumber(), s = Math.sqrt(n * p.toNumber() * (1 - p.toNumber())), z = pick([1, 1.5, 2, 2.5]), k = m + z * s;
    if (!Number.isInteger(k)) return null;
    const ans = dec4(0.5 - ntab(z));
    return qNum(`確率変数 <i>X</i> が二項分布 <i>B</i>(${n}, ${fh(p)}) に従うとき、<i>P</i>(<i>X</i> ≧ ${k}) の近似値を、正規分布で近似して求めなさい（小数第4位まで）。`, ans,
      { style: 'dec', expr: ntabStem([z]), idea: 'n が大きいとき B(n, p) は N(np, np(1 − p)) で近似できる。平均 m と標準偏差 σ を出して標準化する。',
        hint: `<i>m</i> = ${m}，σ = √{${n} × ${fh(p)} × ${fh(F_(1).sub(p))}} = ${s}。`,
        steps: [`<i>m</i> = ${m}，σ = ${s}`, `<i>Z</i> = ${fracHTML(`${k} ${MINUS} ${m}`, String(s))} = ${z2(z)}`, `<i>P</i>(<i>Z</i> ≧ ${z2(z)}) = 0.5 ${MINUS} ${ntab(z).toFixed(4)} = ${ans.toNumber()}`],
        verify: v => Math.abs(v.toNumber() - normP((k - m) / s, 10)) < 0.00025 });
  });

gen('T4-5-6',
  () => {   // 標本平均の期待値と標準偏差
    const m = ri(20, 80), sg = pick([6, 8, 10, 12, 15, 20]), n = pick([4, 9, 16, 25, 36, 100]), sd = F_(sg, Math.sqrt(n));
    return qMulti(`母平均 ${m}，母標準偏差 ${sg} の母集団から、大きさ ${n} の無作為標本を復元抽出する。標本平均 <span style="text-decoration:overline"><i>X</i></span> の期待値と標準偏差を求めなさい。`,
      [{ label: '期待値', answer: F_(m) }, { label: '標準偏差', answer: sd }],
      { idea: 'E(X̄) = m，σ(X̄) = σ/√n。', hint: `標準偏差は ${fracHTML(String(sg), `√${n}`)}。`,
        steps: [`<i>E</i> = ${m}`, `σ = ${fracHTML(String(sg), String(Math.sqrt(n)))} = ${fh(sd)}`],
        verify: ([E, S]) => E.toNumber() === m && nr(S.toNumber() ** 2 * n, sg * sg) });
  },
  () => {   // 母集団分布の平均・分散（カード）
    const vals = [1, 2, 3, 4].map(() => ri(1, 5)), xs = [1, 2, 3, 4], N = vals.reduce((a, b) => a + b), ps = vals.map(c => F_(c, N));
    const E = dsum(xs, ps), V = dsum(xs.map(x => x * x), ps).sub(E.mul(E)), askV = Math.random() < 0.5;
    return qNum(`数字 1 のカードが ${vals[0]} 枚、2 が ${vals[1]} 枚、3 が ${vals[2]} 枚、4 が ${vals[3]} 枚ある。これを母集団として1枚とり出すとき、カードの数字の母${askV ? '分散' : '平均'}を求めなさい。`, askV ? V : E,
      { idea: '母集団分布は「値と、その値をとる割合」。期待値・分散と同じように計算する。', hint: `全部で ${N} 枚。数字 <i>k</i> の割合は (枚数)/${N}。`,
        steps: [`母平均 = ${fh(E)}`].concat(askV ? [`母分散 = ${fh(dsum(xs.map(x => x * x), ps))} ${MINUS} (${fh(E)})<sup>2</sup> = ${fh(V)}`] : []),
        verify: v => { const all = xs.flatMap((x, i) => Array(vals[i]).fill(x)), m = all.reduce((a, b) => a + b) / N; return nr(v.toNumber(), askV ? all.reduce((s, x) => s + (x - m) ** 2, 0) / N : m); } });
  },
  () => {   // 標本の大きさ
    const sg = pick([10, 12, 15, 20, 30]), c = pick([1, 2, 3, 5]).valueOf(), n = Math.ceil((sg / c) ** 2);
    if ((sg / c) % 1) return null;
    return qNum(`母標準偏差 ${sg} の母集団から大きさ <i>n</i> の標本をとる。標本平均の標準偏差を ${c} 以下にするには、<i>n</i> を少なくともいくつにすればよいですか。`, F_(n),
      { pre: '<i>n</i> =', idea: 'σ(X̄) = σ/√n ≦ c を n について解く。', hint: `${fracHTML(String(sg), '√<i>n</i>')} ≦ ${c} → √<i>n</i> ≧ ${sg / c}。`,
        steps: [`√<i>n</i> ≧ ${sg / c} → <i>n</i> ≧ ${n}`], verify: v => v.isInt() && sg / Math.sqrt(v.toNumber()) <= c + 1e-12 && sg / Math.sqrt(v.toNumber() - 1) > c });
  });

const CI_NICE = [[100, 10], [400, 20], [100, 5], [25, 5], [400, 10], [64, 8], [36, 12], [144, 12]];
gen('T4-5-7',
  () => {   // 母平均の信頼区間
    const [n, sg] = pick(CI_NICE), xb = ri(400, 700) / 10, w = 1.96 * sg / Math.sqrt(n), lower = Math.random() < 0.5;
    const ans = F_(Math.round((xb + (lower ? -w : w)) * 100), 100);
    return qNum(`ある母集団から大きさ ${n} の標本をとったところ、標本平均が ${xb} であった。母標準偏差を ${sg} として、母平均に対する信頼度 95% の信頼区間の${lower ? '下限' : '上限'}を求めなさい（小数第2位まで）。`, ans,
      { style: 'dec', idea: '母平均 m の信頼度 95% の信頼区間は [X̄ − 1.96σ/√n，X̄ + 1.96σ/√n]。', hint: `1.96 × ${fracHTML(String(sg), `√${n}`)} = ${Math.round(w * 10000) / 10000}。`,
        steps: [`1.96 × ${fracHTML(String(sg), String(Math.sqrt(n)))} = ${Math.round(w * 10000) / 10000}`, `${xb} ${lower ? MINUS : '+'} ${Math.round(w * 10000) / 10000} = ${ans.toNumber()}`],
        verify: v => Math.abs(v.toNumber() - (xb + (lower ? -1 : 1) * 1.96 * sg / Math.sqrt(n))) < 0.0051 });
  },
  () => {   // 母比率の信頼区間
    const n = pick([100, 400, 400, 2500]), pc = pick(n === 2500 ? [0.1, 0.2, 0.36, 0.5] : [0.2, 0.36, 0.5, 0.1]), sd = Math.round(Math.sqrt(pc * (1 - pc) / n) * 1e8) / 1e8, lower = Math.random() < 0.5;
    if (Math.abs(sd * 1e4 - Math.round(sd * 1e4)) > 1e-6) return null;
    const ans = dec4(pc + (lower ? -1 : 1) * 1.96 * sd), k = Math.round(pc * n);
    return qNum(`ある町で ${n} 人を無作為に選んで調べたところ、${k} 人がある意見に賛成であった。賛成の母比率に対する信頼度 95% の信頼区間の${lower ? '下限' : '上限'}を求めなさい（小数第4位まで）。`, ans,
      { style: 'dec', idea: '標本比率 R のとき、信頼度 95% の信頼区間は [R − 1.96√{R(1 − R)/n}，R + 1.96√{R(1 − R)/n}]。', hint: `<i>R</i> = ${fracHTML(String(k), String(n))} = ${pc}，√{${pc} × ${Math.round((1 - pc) * 100) / 100} ÷ ${n}} = ${sd}。`,
        steps: [`1.96 × ${sd} = ${Math.round(1.96 * sd * 1e4) / 1e4}`, `${pc} ${lower ? MINUS : '+'} ${Math.round(1.96 * sd * 1e4) / 1e4} = ${ans.toNumber()}`],
        verify: v => Math.abs(v.toNumber() - (k / n + (lower ? -1 : 1) * 1.96 * Math.sqrt(k / n * (1 - k / n) / n))) < 0.00006 });
  });

const HYP = { rej: { html: '帰無仮説は棄却される（かたよりがあると判断してよい）', key: 'rej' }, keep: { html: '帰無仮説は棄却されない（かたよりがあるとはいえない）', key: 'keep' },
  proveYes: { html: 'かたよりがあることが証明された（確率 100%）', key: 'pY' }, proveNo: { html: 'かたよりがないことが証明された', key: 'pN' } };
gen('T4-5-8',
  () => {   // 硬貨の検定（有意水準 5%，両側）
    const n = pick([100, 400, 64, 36, 144]), s = Math.sqrt(n) / 2, m = n / 2, z = pick([0.5, 1, 1.5, 2, 2.5, 3, -1, -2, -2.5]), k = m + z * s;
    if (!Number.isInteger(k)) return null;
    const rej = Math.abs(z) > 1.96;
    return qChoice(`1枚の硬貨を ${n} 回投げたところ、表が ${k} 回出た。この硬貨は表と裏の出やすさにかたよりがあるといえるか、有意水準 5%（両側検定）で判断したい。正しい結論を選びなさい。`, rej ? HYP.rej : HYP.keep, [rej ? HYP.keep : HYP.rej, HYP.proveYes, HYP.proveNo],
      { idea: '帰無仮説「表の出る確率は 1/2」のもとで、表の回数は近似的に N(n/2, n/4)。標準化した z が |z| > 1.96 なら棄却。', hint: `平均 ${m}，標準偏差 ${s}。<i>z</i> = ${fracHTML(`${k} ${MINUS} ${m}`, String(s))} を計算しよう。`,
        steps: [`<i>z</i> = ${fracHTML(`${k} ${MINUS} ${m}`, String(s))} = ${z < 0 ? MINUS : ''}${Math.abs(z)}`, `|<i>z</i>| ${rej ? '&gt;' : '≦'} 1.96 なので ${rej ? '棄却域に入る' : '棄却域に入らない'}`, rej ? HYP.rej.html : HYP.keep.html],
        verifyOpt: o => o.key === (Math.abs((k - n / 2) / (Math.sqrt(n) / 2)) > 1.96 ? 'rej' : 'keep') });
  },
  () => {   // 標準化した値
    const n = pick([100, 400, 64, 36, 144, 900]), s = Math.sqrt(n) / 2, m = n / 2, d = ri(1, Math.round(3 * s)), k = m + d, z = F_(d * 2, Math.sqrt(n));
    if (z.toNumber() * 100 % 1 > 1e-9) return null;
    return qNum(`「表の出る確率は ${fracHTML('1', '2')}」という仮説のもとで、硬貨を ${n} 回投げて表が ${k} 回出た。表の回数を標準化した値 <i>z</i> を求めなさい（正規分布で近似）。`, z,
      { style: 'dec', pre: '<i>z</i> =', idea: '表の回数 X は B(n, 1/2) に従い、近似的に N(n/2, (√n/2)²)。z = (X − m)/σ。', hint: `<i>m</i> = ${m}，σ = ${fracHTML(`√${n}`, '2')} = ${s}。`,
        steps: [`<i>z</i> = ${fracHTML(`${k} ${MINUS} ${m}`, String(s))} = ${z.toNumber()}`], verify: v => nr(v.toNumber(), (k - n * 0.5) / Math.sqrt(n * 0.25)) });
  },
  () => {   // 片側検定の棄却域の境目
    const n = pick([100, 400, 900]), s = Math.sqrt(n) / 2, m = n / 2, ans = Math.ceil(m + 1.645 * s - 1e-9) + (Number.isInteger(m + 1.645 * s) ? 1 : 0);
    return qNum(`硬貨を ${n} 回投げる。「表の出る確率は ${fracHTML('1', '2')}」を帰無仮説、「表が出やすい」を対立仮説として、有意水準 5% の片側検定を行う。表が少なくとも何回出れば帰無仮説が棄却されますか（正規分布で近似し、<i>P</i>(<i>Z</i> ≧ 1.645) = 0.05 とする）。`, F_(ans),
      { post: ' 回', idea: '片側検定の棄却域は z > 1.645（右側だけ）。X = m + zσ で回数に戻す。', hint: `<i>m</i> = ${m}，σ = ${s}。${m} + 1.645 × ${s} = ${Math.round((m + 1.645 * s) * 1000) / 1000}。`,
        steps: [`<i>X</i> &gt; ${Math.round((m + 1.645 * s) * 1000) / 1000} となる最小の整数`, `${ans} 回`],
        verify: v => v.isInt() && (v.toNumber() - m) / s > 1.645 && (v.toNumber() - 1 - m) / s <= 1.645 });
  });

// ======== 体系数学4 第6章 平面上のベクトル ========
const fr2 = v => v instanceof Fr ? v : F_(v);
/** 係数 s，t の「s a + t b」 */
const abH = (s, t, a = vA, b = vB) => combH([fr2(s), fr2(t)], [a, b]) || '0';
/** 点の名前つきの多角形の図。pts: {名前:[x,y]}、dirs で名前の向き */
function vecFig(pts, o = {}) {
  const F = Fig({ aria: o.aria || 'ベクトルの図', h: o.h || 200 });
  for (const [n, p] of Object.entries(pts)) F.Q(n, p, !(o.hide || []).includes(n), (o.dirs || {})[n]);
  for (const s of o.segs || []) F.seg(s[0], s[1], s[2]);
  for (const v of o.vecs || []) F.vec(v[0], v[1], v[2]);
  for (const t of o.texts || []) F.text(t[0], t[1], t[2], FC.hl, 13);
  for (const c of o.claims || []) F.claim(c);
  return F.done();
}
const HEX = (() => { const o = {}; 'ABCDEF'.split('').forEach((n, i) => { const t = (180 + 60 * i) * Math.PI / 180; o[n] = [Math.cos(t) * 2, -Math.sin(t) * 2]; }); o.O = [0, 0]; return o; })();
const HEXDIR = { A: 180, B: 120, C: 60, D: 0, E: 300, F: 240, O: 90 };

gen('T4-6-1',
  () => {   // 正六角形で等しいベクトル
    const names = Object.keys(HEX), pairs = []; for (const a of names) for (const b of names) if (a !== b) pairs.push(a + b);
    const vv = s => vsub(HEX[s[1]], HEX[s[0]]), same = (s, t) => vnear(vv(s), vv(t), 1e-9);
    const base = pick(['AB', 'BC', 'FA', 'AO', 'OB', 'CD', 'EF', 'OD']), opp = Math.random() < 0.35;
    const tgt = opp ? vsc(vv(base), -1) : vv(base);
    const goods = pairs.filter(s => s !== base && vnear(vv(s), tgt, 1e-9)), bads = pairs.filter(s => !vnear(vv(s), tgt, 1e-9) && Math.abs(vlen(vv(s)) - vlen(tgt)) < 1e-9);
    if (!goods.length || bads.length < 3) return null;
    const o = s => ({ html: VEC(s), key: s, s }), right = o(pick(goods)), wr = shuffle(bads).slice(0, 6).map(o);
    const fig = vecFig(HEX, { segs: 'ABCDEF'.split('').map((n, i) => [n, 'ABCDEF'[(i + 1) % 6]]).concat([['A', 'D', 'thin'], ['B', 'E', 'thin'], ['C', 'F', 'thin']]), dirs: HEXDIR, aria: '正六角形の図' });
    return qChoice(`正六角形 ABCDEF の中心を O とする。${VEC(base)} と${opp ? '大きさが等しく、向きが反対の' : '等しい'}ベクトルを選びなさい。`, right, wr,
      { fig, idea: '向きと大きさが同じなら、場所が違っても等しいベクトル。正六角形は合同な正三角形6つに分けられる。', hint: `${VEC(base)} と平行な辺や線分を探して、向きを確かめよう。`,
        steps: [`${VEC(base)} ${opp ? `と反対向き：${MINUS}${VEC(base)}` : ''} = ${VEC(right.s)}`], verifyOpt: w => vnear(vv(w.s), tgt, 1e-9) });
  },
  () => {   // 平行四辺形で式を簡単に
    const P4 = { A: [0, 0], B: [3, 0], C: [4, 2], D: [1, 2] }, vv = s => vsub(P4[s[1]], P4[s[0]]);
    const cases = [[['AB', 1], ['BC', 1]], [['AB', 1], ['AD', 1]], [['AB', 1], ['AC', -1]], [['AC', 1], ['DC', -1]], [['AB', 1], ['BC', 1], ['CD', 1]], [['DA', 1], ['AB', 1]], [['CB', 1], ['DC', -1]]];
    const cs = pick(cases), tgt = cs.reduce((s, [n, k]) => vadd(s, vsc(vv(n), k)), [0, 0]);
    const names = []; for (const a of 'ABCD') for (const b of 'ABCD') if (a !== b) names.push(a + b);
    const goods = names.filter(s => vnear(vv(s), tgt, 1e-9)); if (!goods.length) return null;
    const o = s => ({ html: VEC(s), key: s, s }), right = o(goods[0]), wr = names.filter(s => !vnear(vv(s), tgt, 1e-9)).map(o);
    const expr = cs.map(([n, k], i) => (i ? (k < 0 ? ` ${MINUS} ` : ' + ') : (k < 0 ? MINUS : '')) + VEC(n)).join('');
    const fig = vecFig(P4, { segs: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['A', 'C', 'thin'], ['B', 'D', 'thin']], dirs: { A: 225, B: 315, C: 45, D: 135 }, aria: '平行四辺形の図' });
    return qChoice(`平行四辺形 ABCD で、${expr} に等しいベクトルを選びなさい。`, right, shuffle(wr),
      { fig, idea: `${VEC('PQ')} + ${VEC('QR')} = ${VEC('PR')}（しりとり）。${MINUS}${VEC('PQ')} = ${VEC('QP')}。平行四辺形では ${VEC('AD')} = ${VEC('BC')}，${VEC('AB')} = ${VEC('DC')}。`,
        hint: '引き算は向きを逆にしてたし算にし、しりとりの形に並べ替えよう。', steps: [`${expr} = ${VEC(right.s)}`], verifyOpt: w => vnear(vv(w.s), tgt, 1e-9) });
  });

gen('T4-6-2',
  () => {   // 平行四辺形の中の点を a，b で表す
    const m = ri(1, 3), n = ri(1, 3), which = ri(0, 2), a = [3, 0], b = [1, 2.2];
    const P4 = { A: [0, 0], B: a, D: b, C: vadd(a, b) };
    let s, t, desc, Pp;
    if (which === 0) { s = F_(n, m + n); t = F_(1); desc = `辺 DC を ${m}:${n} に内分する点`; Pp = vadd(b, vsc(a, m / (m + n))); s = F_(m, m + n); }
    else if (which === 1) { s = F_(1); t = F_(m, m + n); desc = `辺 BC を ${m}:${n} に内分する点`; Pp = vadd(a, vsc(b, m / (m + n))); }
    else { s = F_(1, 2); t = F_(1, 2); desc = '対角線の交点'; Pp = vsc(vadd(a, b), 0.5); }
    P4.P = Pp;
    const fig = vecFig(P4, { segs: [['B', 'C'], ['C', 'D']].concat(which === 2 ? [['A', 'C', 'thin'], ['B', 'D', 'thin']] : []), vecs: [['A', 'B', 'hl'], ['A', 'D', 'hl'], ['A', 'P', 'ask']], texts: [[1.5, -0.38, 'a'], [0.15, 1.3, 'b']], dirs: { A: 225, B: 315, C: 45, D: 135, P: which === 1 ? 0 : 90 }, aria: '平行四辺形とベクトルの図',
      claims: which === 2 ? [] : [{ k: 'ratio', p: which === 0 ? [['D', 'P'], ['P', 'C']] : [['B', 'P'], ['P', 'C']], v: m / n }] });
    return qMulti(`平行四辺形 ABCD で、${VEC('AB')} = ${vA}，${VEC('AD')} = ${vB} とする。${desc}を P とするとき、${VEC('AP')} = <i>s</i>${vA} + <i>t</i>${vB} となる <i>s</i>，<i>t</i> を求めなさい。`,
      [{ label: '<i>s</i>', answer: s }, { label: '<i>t</i>', answer: t }],
      { fig, idea: 'A から P まで、平行四辺形の辺をたどる。DC は a と、BC は b と等しいベクトル。', hint: which === 0 ? `${VEC('AP')} = ${VEC('AD')} + ${VEC('DP')}，${VEC('DP')} = ${fracHTML(String(m), String(m + n))}${VEC('DC')}。` : which === 1 ? `${VEC('AP')} = ${VEC('AB')} + ${VEC('BP')}，${VEC('BP')} = ${fracHTML(String(m), String(m + n))}${VEC('BC')}。` : `対角線の交点は AC の中点。${VEC('AC')} = ${vA} + ${vB}。`,
        steps: [`${VEC('AP')} = ${abH(s, t)}`],
        verify: ([S, T]) => vnear(vadd(vsc(a, S.toNumber()), vsc(b, T.toNumber())), Pp) });
  },
  () => {   // ベクトルの方程式を解く
    const p = ri(2, 4), q = nz(-3, 3), r = nz(-3, 3);   // p(x − a) = x + q a + r b   → (p−1)x = (p+q) a + r b
    const s = F_(p + q, p - 1), t = F_(r, p - 1);
    return qMulti(`等式 ${p}(${vX} ${MINUS} ${vA}) = ${vX} ${q < 0 ? MINUS : '+'} ${Math.abs(q) === 1 ? '' : Math.abs(q)}${vA} ${r < 0 ? MINUS : '+'} ${Math.abs(r) === 1 ? '' : Math.abs(r)}${vB} を満たす ${vX} を ${vX} = <i>s</i>${vA} + <i>t</i>${vB} と表すとき、<i>s</i>，<i>t</i> を求めなさい。`,
      [{ label: '<i>s</i>', answer: s }, { label: '<i>t</i>', answer: t }],
      { idea: 'ベクトルの計算は、文字式と同じように移項・分配ができる。', hint: `展開して ${vX} を左辺に集めると ${p - 1}${vX} = …。`,
        steps: [`${p}${vX} ${MINUS} ${p}${vA} = ${vX} ${q < 0 ? MINUS : '+'} ${Math.abs(q)}${vA} ${r < 0 ? MINUS : '+'} ${Math.abs(r)}${vB}`, `${p - 1}${vX} = ${abH(p + q, r)}`, `${vX} = ${abH(s, t)}`],
        verify: ([S, T]) => { for (let i = 0; i < 3; i++) { const A = rvec(2), B = rvec(2), Xv = vadd(vsc(A, S.toNumber()), vsc(B, T.toNumber())); if (!vnear(vsc(vsub(Xv, A), p), vadd(Xv, vadd(vsc(A, q), vsc(B, r))), 1e-9)) return false; } return true; } });
  });

gen('T4-6-3',
  () => {   // 成分の計算
    const a = [ri(-4, 4), ri(-4, 4)], b = [ri(-4, 4), ri(-4, 4)], k = nz(-3, 3), l = nz(-3, 3), c = vadd(vsc(a, k), vsc(b, l));
    return qMulti(`${vA} = ${cmp2(...a)}，${vB} = ${cmp2(...b)} のとき、${abH(k, l)} を成分で表しなさい。`,
      [{ label: '<i>x</i> 成分', answer: F_(c[0]) }, { label: '<i>y</i> 成分', answer: F_(c[1]) }],
      { idea: '成分ごとに計算する。k(a₁, a₂) = (ka₁, ka₂)。', hint: `${nstr(k)}${vA} = ${cmp2(k * a[0], k * a[1])}，${nstr(l)}${vB} = ${cmp2(l * b[0], l * b[1])}。`,
        steps: [`= ${cmp2(k * a[0], k * a[1])} + ${cmp2(l * b[0], l * b[1])} = ${cmp2(...c)}`], verify: ([X, Y]) => X.toNumber() === k * a[0] + l * b[0] && Y.toNumber() === k * a[1] + l * b[1] });
  },
  () => {   // 大きさ
    let a; do { a = [ri(-6, 6), ri(-6, 6)]; } while (!a[0] && !a[1]);
    const sq = a[0] ** 2 + a[1] ** 2, R = rootAns(sq);
    return qNum(`${vA} = ${cmp2(...a)} の大きさ |${vA}| を求めなさい。`, R.coef,
      { post: R.post, idea: '|a| = √(a₁² + a₂²)。', hint: `${pn(a[0])}<sup>2</sup> + ${pn(a[1])}<sup>2</sup> = ${sq}。`, steps: [`|${vA}| = √${sq} = ${R.html}`],
        verify: v => nr((v.toNumber() ** 2) * R.m, sq) });
  },
  () => {   // 平行になる k
    const p = [nz(-3, 3), nz(-3, 3)], m = nz(-3, 3), q = vsc(p, m), which = ri(0, 1), k = q[which];
    const qs = which === 0 ? `(<i>k</i>, ${nstr(q[1])})` : `(${nstr(q[0])}, <i>k</i>)`;
    return qNum(`2つのベクトル ${vA} = ${cmp2(...p)}，${vB} = ${qs} が平行になるような <i>k</i> の値を求めなさい。`, F_(k),
      { pre: '<i>k</i> =', idea: 'a ∥ b ⇔ b = ma（m は実数）。成分で a₁b₂ − a₂b₁ = 0 でもよい。', hint: `${vB} = <i>m</i>${vA} とおいて、分かっている成分から <i>m</i> を求めよう。`,
        steps: [`<i>m</i> = ${nstr(m)}`, `<i>k</i> = ${nstr(k)}`], verify: v => { const b = which === 0 ? [v.toNumber(), q[1]] : [q[0], v.toNumber()]; return Math.abs(p[0] * b[1] - p[1] * b[0]) < 1e-9; } });
  },
  () => {   // c = s a + t b
    let a, b; do { a = [ri(-3, 3), ri(-3, 3)]; b = [ri(-3, 3), ri(-3, 3)]; } while (a[0] * b[1] - a[1] * b[0] === 0);
    const s = nz(-3, 3), t = nz(-3, 3), c = vadd(vsc(a, s), vsc(b, t));
    return qMulti(`${vA} = ${cmp2(...a)}，${vB} = ${cmp2(...b)}，${vC} = ${cmp2(...c)} のとき、${vC} = <i>s</i>${vA} + <i>t</i>${vB} となる <i>s</i>，<i>t</i> を求めなさい。`,
      [{ label: '<i>s</i>', answer: F_(s) }, { label: '<i>t</i>', answer: F_(t) }],
      { idea: '成分を比べて、s，t の連立方程式を作る。', hint: `<i>x</i> 成分：${lcH([[a[0], '<i>s</i>'], [b[0], '<i>t</i>']])} = ${nstr(c[0])}，<i>y</i> 成分：${lcH([[a[1], '<i>s</i>'], [b[1], '<i>t</i>']])} = ${nstr(c[1])}。`,
        steps: [`${lcH([[a[0], '<i>s</i>'], [b[0], '<i>t</i>']])} = ${nstr(c[0])}`, `${lcH([[a[1], '<i>s</i>'], [b[1], '<i>t</i>']])} = ${nstr(c[1])}`, `<i>s</i> = ${nstr(s)}，<i>t</i> = ${nstr(t)}`],
        verify: ([S, T]) => vnear(vadd(vsc(a, S.toNumber()), vsc(b, T.toNumber())), c) });
  });

const COSV = { 0: [1, 1, 1], 30: [1, 2, 3], 45: [1, 2, 2], 60: [1, 2, 1], 90: [0, 1, 1], 120: [-1, 2, 1], 135: [-1, 2, 2], 150: [-1, 2, 3], 180: [-1, 1, 1] };   // cos = s·√r / d
gen('T4-6-4',
  () => {   // 大きさとなす角から内積
    const th = pick([60, 120, 45, 135, 30, 150, 90]), [sg, d, r] = COSV[th], b = ri(1, 6), k = ri(1, 4);
    const aH = r === 1 ? String(k * d) : rad(k, r), aN = r === 1 ? k * d : k * Math.sqrt(r);
    const ans = r === 1 ? F_(sg * k * d * b, d) : F_(sg * k * b * r, d);
    return qNum(`|${vA}| = ${aH}，|${vB}| = ${b} で、${vA} と ${vB} のなす角が ${th}° のとき、内積 ${vA}·${vB} を求めなさい。`, ans,
      { idea: 'a·b = |a||b|cos θ。', hint: `cos ${th}° = ${th === 90 ? '0' : (sg < 0 ? MINUS : '') + fracHTML(r === 1 ? '1' : `√${r}`, String(d))}。`,
        steps: [`${vA}·${vB} = ${aH} × ${b} × cos ${th}°`, `= ${fh(ans)}`], verify: v => nr(v.toNumber(), aN * b * Math.cos(th * Math.PI / 180)) });
  },
  () => {   // 成分からなす角
    const TH = [45, 90, 135, 60, 120, 0, 180].map(t => t);
    const a = [ri(-4, 4), ri(-4, 4)], b = [ri(-4, 4), ri(-4, 4)];
    if (!vlen(a) || !vlen(b)) return null;
    const c = vdot(a, b) / vlen(a) / vlen(b), th = Math.round(Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI);
    if (!TH.includes(th) || th === 0 || th === 180 || Math.abs(Math.cos(th * Math.PI / 180) - c) > 1e-9) return null;
    return qNum(`${vA} = ${cmp2(...a)}，${vB} = ${cmp2(...b)} のなす角 θ（0° ≦ θ ≦ 180°）を求めなさい。`, F_(th),
      { pre: 'θ =', post: '°', idea: 'cos θ = a·b / (|a||b|)。内積は a₁b₁ + a₂b₂。', hint: `${vA}·${vB} = ${vdot(a, b)}，|${vA}| = √${vdot(a, a)}，|${vB}| = √${vdot(b, b)}。`,
        steps: [`cos θ = ${fracHTML(nstr(vdot(a, b)), `√${vdot(a, a)} × √${vdot(b, b)}`)}`, `θ = ${th}°`], verify: v => nr(Math.cos(v.toNumber() * Math.PI / 180), c) && v.toNumber() >= 0 && v.toNumber() <= 180 });
  },
  () => {   // 垂直になる k
    const p = [nz(-4, 4), nz(-4, 4)], m = nz(-3, 3), q = [-p[1] * m, p[0] * m], which = ri(0, 1), k = q[which];
    const qs = which === 0 ? `(<i>k</i>, ${nstr(q[1])})` : `(${nstr(q[0])}, <i>k</i>)`;
    return qNum(`2つのベクトル ${vA} = ${cmp2(...p)}，${vB} = ${qs} が垂直になるような <i>k</i> の値を求めなさい。`, F_(k),
      { pre: '<i>k</i> =', idea: 'a ⊥ b ⇔ a·b = 0（どちらも 0 でないとき）。', hint: `${vA}·${vB} = ${which === 0 ? `${nstr(p[0])}<i>k</i> + ${pn(p[1])} × ${pn(q[1])}` : `${nstr(p[0])} × ${pn(q[0])} + ${pn(p[1])}<i>k</i>`} = 0。`,
        steps: [`内積 = 0 から <i>k</i> = ${nstr(k)}`], verify: v => { const b = which === 0 ? [v.toNumber(), q[1]] : [q[0], v.toNumber()]; return Math.abs(vdot(p, b)) < 1e-9; } });
  },
  () => {   // |a + tb| など
    const a = ri(1, 5), b = ri(1, 5), d = ri(-a * b + 1, a * b - 1), s = pick([1, -1]), k = pick([1, 2]);   // |a + s k b|²
    const sq = a * a + 2 * s * k * d + k * k * b * b; if (sq <= 0) return null;
    const R = rootAns(sq);
    return qNum(`|${vA}| = ${a}，|${vB}| = ${b}，${vA}·${vB} = ${nstr(d)} のとき、|${vA} ${s < 0 ? MINUS : '+'} ${k === 1 ? '' : k}${vB}| を求めなさい。`, R.coef,
      { post: R.post, idea: '|p|² = p·p を使って2乗を展開する。|a + kb|² = |a|² + 2k a·b + k²|b|²。', hint: `|${vA} ${s < 0 ? MINUS : '+'} ${k === 1 ? '' : k}${vB}|<sup>2</sup> = ${a * a} ${s < 0 ? MINUS : '+'} ${2 * k} × ${pn(d)} + ${k * k * b * b}。`,
        steps: [`|${vA} ${s < 0 ? MINUS : '+'} ${k === 1 ? '' : k}${vB}|<sup>2</sup> = ${sq}`, `= ${R.html}`],
        verify: v => { const th = Math.acos(d / (a * b)), A = [a, 0], B = [b * Math.cos(th), b * Math.sin(th)]; return nr(v.toNumber() * Math.sqrt(R.m), vlen(vadd(A, vsc(B, s * k)))); } });
  });

gen('T4-6-X1',
  () => {   // ベクトルで三角形の面積
    let a, b; do { a = [ri(-4, 5), ri(-4, 5)]; b = [ri(-4, 5), ri(-4, 5)]; } while (a[0] * b[1] - a[1] * b[0] === 0);
    const S = F_(Math.abs(a[0] * b[1] - a[1] * b[0]), 2);
    const fig = vecFig({ O: [0, 0], A: a, B: b }, { segs: [['A', 'B']], vecs: [['O', 'A', 'hl'], ['O', 'B', 'hl']], dirs: { O: 225 }, aria: '三角形 OAB の図', claims: [{ k: 'area', p: ['O', 'A', 'B'], v: S.toNumber(), ans: true }] });
    return qNum(`${VEC('OA')} = ${cmp2(...a)}，${VEC('OB')} = ${cmp2(...b)} のとき、△OAB の面積を求めなさい。`, S,
      { fig, idea: '【発展】△OAB = ½√(|a|²|b|² − (a·b)²) = ½|a₁b₂ − a₂b₁|。', hint: `${nstr(a[0])} × ${pn(b[1])} ${MINUS} ${pn(a[1])} × ${pn(b[0])} を計算して、絶対値の半分。`,
        steps: [`|${nstr(a[0])} × ${pn(b[1])} ${MINUS} ${pn(a[1])} × ${pn(b[0])}| = ${Math.abs(a[0] * b[1] - a[1] * b[0])}`, `面積 = ${fh(S)}`],
        verify: v => nr(v.toNumber(), 0.5 * Math.sqrt(Math.max(0, vdot(a, a) * vdot(b, b) - vdot(a, b) ** 2))) });
  },
  () => {   // |a|，|b|，a·b から面積
    const a = ri(2, 6), b = ri(2, 6), d = ri(-a * b + 1, a * b - 1), sq = a * a * b * b - d * d, R = rootAns(sq);
    const ans = R.coef.div(F_(2));
    return qNum(`|${VEC('OA')}| = ${a}，|${VEC('OB')}| = ${b}，${VEC('OA')}·${VEC('OB')} = ${nstr(d)} のとき、△OAB の面積を求めなさい。`, ans,
      { post: R.post, idea: '【発展】△OAB = ½√(|a|²|b|² − (a·b)²)。', hint: `${a * a} × ${b * b} ${MINUS} ${pn(d)}<sup>2</sup> = ${sq}。`,
        steps: [`面積 = ${fracHTML('1', '2')}√${sq} = ${fracHTML('1', '2')} × ${R.html}`, `= ${fh(ans)}${R.post}`],
        verify: v => nr(v.toNumber() * Math.sqrt(R.m), 0.5 * a * b * Math.sin(Math.acos(d / (a * b)))) });
  });

gen('T4-6-5',
  () => {   // 内分点・外分点の位置ベクトル
    const m = ri(1, 4), n = ri(1, 4), ext = Math.random() < 0.35 && m !== n;
    const s = ext ? F_(-n, m - n) : F_(n, m + n), t = ext ? F_(m, m - n) : F_(m, m + n);
    const A = [0.4, 2], B = [3.2, 0.6], Pp = vadd(vsc(A, s.toNumber()), vsc(B, t.toNumber()));
    const pts = { O: [0, 0], A, B, P: Pp };
    const fig = ext ? null : vecFig(pts, { segs: [['A', 'B']], vecs: [['O', 'A', 'hl'], ['O', 'B', 'hl'], ['O', 'P', 'ask']], dirs: { O: 225, A: 120, B: 0, P: 60 }, aria: '内分点の位置ベクトルの図', claims: [{ k: 'ratio', p: [['A', 'P'], ['P', 'B']], v: m / n }] });
    return qMulti(`2点 A(${vA})，B(${vB}) を結ぶ線分 AB を ${m}:${n} に${ext ? '外分' : '内分'}する点 P の位置ベクトル ${vP} を ${vP} = <i>s</i>${vA} + <i>t</i>${vB} と表すとき、<i>s</i>，<i>t</i> を求めなさい。`,
      [{ label: '<i>s</i>', answer: s }, { label: '<i>t</i>', answer: t }],
      Object.assign(fig ? { fig } : {}, { idea: ext ? 'm:n に外分する点は (−na + mb)/(m − n)。' : 'm:n に内分する点は (na + mb)/(m + n)。', hint: ext ? `${fracHTML(`${MINUS}${n}${vA} + ${m}${vB}`, `${m} ${MINUS} ${n}`)}。` : `${fracHTML(`${n}${vA} + ${m}${vB}`, `${m} + ${n}`)}。`,
        steps: [`${vP} = ${abH(s, t)}`],
        verify: ([S, T]) => { const P2 = vadd(vsc(A, S.toNumber()), vsc(B, T.toNumber())), ap = vlen(vsub(P2, A)), pb = vlen(vsub(B, P2)); const col = Math.abs((B[0] - A[0]) * (P2[1] - A[1]) - (B[1] - A[1]) * (P2[0] - A[0])) < 1e-9; return col && nr(ap * n, pb * m) && nr(S.toNumber() + T.toNumber(), 1); } }));
  },
  () => {   // 重心の座標
    const A = [ri(-5, 5), ri(-5, 5)], B = [ri(-5, 5), ri(-5, 5)], C = [ri(-5, 5), ri(-5, 5)], G = vsc(vadd(vadd(A, B), C), 1 / 3);
    if ((A[0] - B[0]) * (C[1] - B[1]) === (A[1] - B[1]) * (C[0] - B[0])) return null;
    return qMulti(`3点 A${cmp2(...A)}，B${cmp2(...B)}，C${cmp2(...C)} を頂点とする △ABC の重心 G の座標を求めなさい。`,
      [{ label: '<i>x</i> 座標', answer: F_(A[0] + B[0] + C[0], 3) }, { label: '<i>y</i> 座標', answer: F_(A[1] + B[1] + C[1], 3) }],
      { idea: '重心の位置ベクトルは (a + b + c)/3。座標も3つの平均。', hint: '3つの <i>x</i> 座標の平均、<i>y</i> 座標の平均。',
        steps: [`<i>x</i> = ${fracHTML(`${nstr(A[0])} + ${pn(B[0])} + ${pn(C[0])}`, '3')}，<i>y</i> = ${fracHTML(`${nstr(A[1])} + ${pn(B[1])} + ${pn(C[1])}`, '3')}`],
        verify: ([X, Y]) => { const M = vsc(vadd(B, C), 0.5), Gp = [X.toNumber(), Y.toNumber()]; return nr(vlen(vsub(Gp, A)), 2 * vlen(vsub(M, Gp))) && vnear(Gp, G, 1e-9); } });
  },
  () => {   // 中点を結ぶベクトル
    const which = ri(0, 1);
    return which === 0 ? (() => { const s = F_(1, 2), t = F_(1, 2);
      return qMulti(`△OAB で、${VEC('OA')} = ${vA}，${VEC('OB')} = ${vB} とする。辺 AB の中点を M とするとき、${VEC('OM')} = <i>s</i>${vA} + <i>t</i>${vB} の <i>s</i>，<i>t</i> を求めなさい。`, [{ label: '<i>s</i>', answer: s }, { label: '<i>t</i>', answer: t }],
        { idea: '中点の位置ベクトルは (a + b)/2。', hint: '1:1 に内分する点だよ。', steps: [`${VEC('OM')} = ${abH(s, t)}`], verify: ([S, T]) => S.eq(F_(1, 2)) && T.eq(F_(1, 2)) }); })()
      : (() => { const m = ri(1, 3), n = ri(1, 3), s = F_(-1), t = F_(m, m + n);   // AP = OP − OA，P は OB を m:n
        return qMulti(`△OAB で、${VEC('OA')} = ${vA}，${VEC('OB')} = ${vB} とする。辺 OB を ${m}:${n} に内分する点を P とするとき、${VEC('AP')} = <i>s</i>${vA} + <i>t</i>${vB} の <i>s</i>，<i>t</i> を求めなさい。`, [{ label: '<i>s</i>', answer: s }, { label: '<i>t</i>', answer: t }],
          { idea: `${VEC('AP')} = ${VEC('OP')} ${MINUS} ${VEC('OA')}（終点 ${MINUS} 始点）。`, hint: `${VEC('OP')} = ${fracHTML(String(m), String(m + n))}${vB}。`, steps: [`${VEC('AP')} = ${fracHTML(String(m), String(m + n))}${vB} ${MINUS} ${vA}`],
            verify: ([S, T]) => { const A = [2, 0.3], B = [0.5, 2], P2 = vsc(B, m / (m + n)); return vnear(vadd(vsc(A, S.toNumber()), vsc(B, T.toNumber())), vsub(P2, A)); } }); })();
  });

gen('T4-6-6',
  () => {   // 2直線の交点（△OAB）
    const p = ri(1, 3), q = ri(1, 3), r = ri(1, 3), u = ri(1, 3);   // C: OA を p:q，D: OB を r:u。P = AD ∩ BC
    const c = p / (p + q), d = r / (r + u);
    // P = (1−x)A + x d B = (1−y) B + y c A → 係数比較：1 − x = y c，x d = 1 − y
    const X = (1 - c) / (1 - c * d);   // AP:AD の割合
    const cF = F_(p, p + q), dF = F_(r, r + u), XF = F_(1).sub(cF).div(F_(1).sub(cF.mul(dF))), sF = F_(1).sub(XF), tF = XF.mul(dF);
    const O = [0, 0], A = [3.4, 0], B = [1.1, 2.4], C = vsc(A, c), D = vsc(B, d), Pp = vadd(vsc(A, 1 - X), vsc(B, X * d));
    const fig = vecFig({ O, A, B, C, D, P: Pp }, { segs: [['O', 'A'], ['O', 'B'], ['A', 'B'], ['A', 'D'], ['B', 'C']], dirs: { O: 225, A: 315, B: 90, C: 270, D: 150, P: 75 }, aria: '三角形 OAB と2本の線分の交点の図',
      claims: [{ k: 'ratio', p: [['O', 'C'], ['C', 'A']], v: p / q }, { k: 'ratio', p: [['O', 'D'], ['D', 'B']], v: r / u }, { k: 'col', p: ['A', 'P', 'D'] }, { k: 'col', p: ['B', 'P', 'C'] }] });
    return qMulti(`△OAB で、辺 OA を ${p}:${q} に内分する点を C，辺 OB を ${r}:${u} に内分する点を D とし、線分 AD と BC の交点を P とする。${VEC('OA')} = ${vA}，${VEC('OB')} = ${vB} とするとき、${VEC('OP')} = <i>s</i>${vA} + <i>t</i>${vB} の <i>s</i>，<i>t</i> を求めなさい。`,
      [{ label: '<i>s</i>', answer: sF }, { label: '<i>t</i>', answer: tF }],
      { fig, idea: 'P は AD 上にも BC 上にもある。AP:PD = x:(1 − x)，BP:PC = y:(1 − y) とおいて2通りに表し、a，b の係数を比べる（a と b は平行でない）。',
        hint: `${VEC('OP')} = (1 ${MINUS} <i>x</i>)${vA} + ${fracHTML(String(r), String(r + u))}<i>x</i>${vB} = ${fracHTML(String(p), String(p + q))}<i>y</i>${vA} + (1 ${MINUS} <i>y</i>)${vB}。`,
        steps: [`係数を比べて 1 ${MINUS} <i>x</i> = ${fracHTML(String(p), String(p + q))}<i>y</i>，${fracHTML(String(r), String(r + u))}<i>x</i> = 1 ${MINUS} <i>y</i>`, `<i>x</i> = ${fh(XF)}`, `${VEC('OP')} = ${abH(sF, tF)}`],
        verify: ([S, T]) => { const P2 = vadd(vsc(A, S.toNumber()), vsc(B, T.toNumber())); const cr = (a, b, e) => (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]); return Math.abs(cr(A, D, P2)) < 1e-9 && Math.abs(cr(B, C, P2)) < 1e-9; } });
  },
  () => {   // 3点が一直線
    const A = [ri(-3, 3), ri(-3, 3)], d = [nz(-3, 3), nz(-3, 3)], t = nz(-2, 3), B = vadd(A, d), C = vadd(A, vsc(d, t)), which = ri(0, 1), k = C[which];
    const cs = which === 0 ? `(<i>k</i>, ${nstr(C[1])})` : `(${nstr(C[0])}, <i>k</i>)`;
    return qNum(`3点 A${cmp2(...A)}，B${cmp2(...B)}，C${cs} が一直線上にあるような <i>k</i> の値を求めなさい。`, F_(k),
      { pre: '<i>k</i> =', idea: `3点 A，B，C が一直線上 ⇔ ${VEC('AC')} = <i>t</i>${VEC('AB')} となる実数 <i>t</i> がある。`, hint: `${VEC('AB')} = ${cmp2(...d)}。${VEC('AC')} がこれの何倍かを、分かっている成分で調べよう。`,
        steps: [`${VEC('AC')} = ${nstr(t)}${VEC('AB')}`, `<i>k</i> = ${nstr(k)}`], verify: v => { const C2 = which === 0 ? [v.toNumber(), C[1]] : [C[0], v.toNumber()]; return Math.abs(d[0] * (C2[1] - A[1]) - d[1] * (C2[0] - A[0])) < 1e-9; } });
  },
  () => {   // 内積の符号で角 A が鋭角・直角・鈍角
    const A = [ri(-3, 3), ri(-3, 3)], B = [ri(-3, 4), ri(-3, 4)], C = [ri(-3, 4), ri(-3, 4)], u = vsub(B, A), w = vsub(C, A);
    if (Math.abs(u[0] * w[1] - u[1] * w[0]) < 1) return null;
    const dt = vdot(u, w), K = { a: { html: '鋭角', key: 'a' }, r: { html: '直角', key: 'r' }, o: { html: '鈍角', key: 'o' }, n: { html: 'これだけでは決まらない', key: 'n' } };
    const kind = dt > 0 ? 'a' : dt === 0 ? 'r' : 'o';
    if (kind !== 'r' && Math.random() < 0.4) return null;
    return qChoice(`3点 A${cmp2(...A)}，B${cmp2(...B)}，C${cmp2(...C)} を頂点とする △ABC で、∠BAC は鋭角・直角・鈍角のどれですか。`, K[kind], ['a', 'r', 'o', 'n'].filter(k => k !== kind).map(k => K[k]),
      { idea: `cos A は ${VEC('AB')}·${VEC('AC')} と同じ符号。内積が正なら鋭角、0 なら直角、負なら鈍角。`, hint: `${VEC('AB')} = ${cmp2(...u)}，${VEC('AC')} = ${cmp2(...w)} の内積を計算しよう。`,
        steps: [`${VEC('AB')}·${VEC('AC')} = ${nstr(dt)}`, `内積が${dt > 0 ? '正' : dt === 0 ? ' 0' : '負'}なので ${K[kind].html}`],
        verifyOpt: o => { const th = Math.acos(dt / vlen(u) / vlen(w)) * 180 / Math.PI; return o.key === (Math.abs(th - 90) < 1e-9 ? 'r' : th < 90 ? 'a' : 'o'); } });
  });

gen('T4-6-7',
  () => {   // 方向ベクトルの直線 → y = mx + c
    const A = [ri(-3, 3), ri(-3, 3)], d = [nz(-3, 3), ri(-4, 4)], m = F_(d[1], d[0]), c = F_(A[1]).sub(m.mul(F_(A[0])));
    return qMulti(`点 A${cmp2(...A)} を通り、${vD} = ${cmp2(...d)} に平行な直線を、<i>y</i> = <i>m</i>${X} + <i>c</i> の形で表すとき、<i>m</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>m</i>', answer: m }, { label: '<i>c</i>', answer: c }],
      { idea: `ベクトル方程式 ${vP} = ${VEC('OA')} + <i>t</i>${vD} を成分で書き、<i>t</i> を消去する。傾きは d₂/d₁。`, hint: `${X} = ${nstr(A[0])} + ${pn(d[0])}<i>t</i>，<i>y</i> = ${nstr(A[1])} + ${pn(d[1])}<i>t</i> から <i>t</i> を消そう。`,
        steps: [`傾き ${fracHTML(nstr(d[1]), nstr(d[0]))} = ${fh(m)}`, `<i>y</i> ${MINUS} ${pn(A[1])} = ${fh(m)}(${X} ${MINUS} ${pn(A[0])}) → <i>c</i> = ${fh(c)}`],
        verify: ([M, C]) => [0, 1, -2].every(t => nr(A[1] + d[1] * t, M.toNumber() * (A[0] + d[0] * t) + C.toNumber())) });
  },
  () => {   // 法線ベクトルの直線 ax + by + c = 0
    const A = [ri(-4, 4), ri(-4, 4)], n = [nz(-4, 4), nz(-4, 4)], c = -(n[0] * A[0] + n[1] * A[1]);
    return qNum(`点 A${cmp2(...A)} を通り、${vN} = ${cmp2(...n)} に垂直な直線の方程式を ${lcH([[n[0], X], [n[1], '<i>y</i>']])} + <i>c</i> = 0 と表すとき、<i>c</i> の値を求めなさい。`, F_(c),
      { pre: '<i>c</i> =', idea: `${vN}·(${vP} ${MINUS} ${VEC('OA')}) = 0。法線ベクトルが (a, b) なら直線は a(x − x₀) + b(y − y₀) = 0。`, hint: `${nstr(n[0])}(${X} ${MINUS} ${pn(A[0])}) + ${pn(n[1])}(<i>y</i> ${MINUS} ${pn(A[1])}) = 0 を展開しよう。`,
        steps: [`${nstr(n[0])}(${X} ${MINUS} ${pn(A[0])}) + ${pn(n[1])}(<i>y</i> ${MINUS} ${pn(A[1])}) = 0`, `<i>c</i> = ${nstr(c)}`], verify: v => n[0] * A[0] + n[1] * A[1] + v.toNumber() === 0 });
  },
  () => {   // 円のベクトル方程式
    const C = [ri(-4, 4), ri(-4, 4)], r = ri(1, 5);
    return qMulti(`中心 C${cmp2(...C)}，半径 ${r} の円のベクトル方程式 |${vP} ${MINUS} ${vC}| = ${r} を、${X}<sup>2</sup> + <i>y</i><sup>2</sup> + <i>l</i>${X} + <i>m</i><i>y</i> + <i>n</i> = 0 の形で表すとき、<i>l</i>，<i>m</i>，<i>n</i> を求めなさい。`,
      [{ label: '<i>l</i>', answer: F_(-2 * C[0]) }, { label: '<i>m</i>', answer: F_(-2 * C[1]) }, { label: '<i>n</i>', answer: F_(C[0] ** 2 + C[1] ** 2 - r * r) }],
      { idea: '|p − c| = r の両辺を2乗し、成分で書くと (x − x₀)² + (y − y₀)² = r²。展開する。', hint: `(${X} ${MINUS} ${pn(C[0])})<sup>2</sup> + (<i>y</i> ${MINUS} ${pn(C[1])})<sup>2</sup> = ${r * r} を展開しよう。`,
        steps: [`(${X} ${MINUS} ${pn(C[0])})<sup>2</sup> + (<i>y</i> ${MINUS} ${pn(C[1])})<sup>2</sup> = ${r * r}`, `<i>l</i> = ${nstr(-2 * C[0])}，<i>m</i> = ${nstr(-2 * C[1])}，<i>n</i> = ${nstr(C[0] ** 2 + C[1] ** 2 - r * r)}`],
        verify: ([L, M, N]) => [0, 1, 2, 3].every(i => { const t = i * 1.3, x = C[0] + r * Math.cos(t), y = C[1] + r * Math.sin(t); return Math.abs(x * x + y * y + L.toNumber() * x + M.toNumber() * y + N.toNumber()) < 1e-9; }) });
  });

// ======== 体系数学4 第7章 空間のベクトル ========
const p3 = () => [ri(-4, 4), ri(-4, 4), ri(-4, 4)];
const c3 = v => cmp3(...v);
/** 係数つきの文字（1 は書かない、−1 は − だけ） */
const kh = (k, v) => { k = fr2(k); return (k.eq(F_(1)) ? '' : k.eq(F_(-1)) ? MINUS : fh(k)) + v; };
/** (x − c)²（c = 0 なら x²） */
const sqT = (v, c) => c === 0 ? `${v}<sup>2</sup>` : `(${v} ${c < 0 ? '+' : MINUS} ${Math.abs(c)})<sup>2</sup>`;
const abcH = (s, t, u) => combH([fr2(s), fr2(t), fr2(u)], [vA, vB, vC]) || '0';
/** 直方体の図に a，b，c の矢印と文字 */
function boxABC(extra = [], o = {}) {
  const { F, V } = figBox(3, 2.2, 2, { vecs: [['A', 'B', 'hl'], ['A', 'D', 'hl'], ['A', 'E', 'hl']].concat(extra) });
  const tA = prj3([1.5, 0, 0]), tB = prj3([0, 1.1, 0]), tC = prj3([0, 0, 1]);
  F.text(tA[0], tA[1] - 0.32, 'a', FC.hl, 13).text(tB[0] + 0.28, tB[1] - 0.12, 'b', FC.hl, 13).text(tC[0] - 0.25, tC[1], 'c', FC.hl, 13);
  (o.claims || []).forEach(c => F.claim(c));
  return F.done();
}
const BOXV = { A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0], E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1] };   // a，b，c の係数

gen('T4-7-1',
  () => {   // 2点間の距離
    const A = p3(), B = p3(), sq = vdot(vsub(B, A), vsub(B, A)); if (!sq) return null;
    const R = rootAns(sq);
    return qNum(`2点 A${c3(A)}，B${c3(B)} の間の距離を求めなさい。`, R.coef,
      { post: R.post, idea: 'AB = √{(x₂ − x₁)² + (y₂ − y₁)² + (z₂ − z₁)²}。', hint: `差は ${c3(vsub(B, A))}。2乗して足すと ${sq}。`, steps: [`AB = √${sq}${R.html === '√' + sq ? '' : ' = ' + R.html}`],
        verify: v => nr(v.toNumber() * Math.sqrt(R.m), vlen(vsub(B, A))) });
  },
  () => {   // 対称な点
    const A = p3().map(v => v || 2), kinds = [['<i>xy</i> 平面', [1, 1, -1]], ['<i>yz</i> 平面', [-1, 1, 1]], ['<i>zx</i> 平面', [1, -1, 1]], ['<i>x</i> 軸', [1, -1, -1]], ['<i>y</i> 軸', [-1, 1, -1]], ['<i>z</i> 軸', [-1, -1, 1]], ['原点', [-1, -1, -1]]];
    const [name, sg] = pick(kinds), B = A.map((v, i) => v * sg[i]);
    return qMulti(`点 A${c3(A)} と ${name}に関して対称な点の座標を求めなさい。`,
      ['<i>x</i>', '<i>y</i>', '<i>z</i>'].map((l, i) => ({ label: l + ' 座標', answer: F_(B[i]) })),
      { idea: '平面に関して対称：その平面にない座標だけ符号が変わる。軸に関して対称：その軸以外の座標の符号が変わる。原点：すべて変わる。', hint: `${name}に関して対称だと、どの座標の符号が変わるかな。`,
        steps: [`${c3(B)}`], verify: Fs => { const P2 = Fs.map(f => f.toNumber()), M = vsc(vadd(A, P2), 0.5), d = vsub(P2, A); const onSet = name === '原点' ? vlen(M) < 1e-9 : name.includes('平面') ? Math.abs(M[sg.indexOf(-1)]) < 1e-9 && d.filter((v, i) => sg[i] === 1).every(v => v === 0) : M.filter((v, i) => sg[i] === -1).every(v => Math.abs(v) < 1e-9) && d.filter((v, i) => sg[i] === 1).every(v => v === 0); return onSet; } });
  },
  () => {   // x 軸上で2点から等距離
    const A = p3(), B = p3(); if (A[0] === B[0]) return null;
    const x = F_(vdot(B, B) - vdot(A, A), 2 * (B[0] - A[0]));
    return qNum(`2点 A${c3(A)}，B${c3(B)} から等しい距離にある <i>x</i> 軸上の点 P の <i>x</i> 座標を求めなさい。`, x,
      { idea: 'P(x, 0, 0) とおいて AP² = BP² を作る。2乗どうしなら √ がいらない。', hint: `${sqT('<i>x</i>', A[0])} + ${A[1] ** 2 + A[2] ** 2} = ${sqT('<i>x</i>', B[0])} + ${B[1] ** 2 + B[2] ** 2}。`,
        steps: [`展開すると <i>x</i><sup>2</sup> が消えて ${nstr(2 * (B[0] - A[0]))}<i>x</i> = ${nstr(vdot(B, B) - vdot(A, A))}`, `<i>x</i> = ${fh(x)}`],
        verify: v => { const P2 = [v.toNumber(), 0, 0]; return nr(vdot(vsub(P2, A), vsub(P2, A)), vdot(vsub(P2, B), vsub(P2, B))); } });
  });

gen('T4-7-2',
  () => {   // 直方体のベクトルを a，b，c で
    const pairs = ['AG', 'BH', 'CE', 'DF', 'AC', 'AF', 'AH', 'BG', 'EC', 'HB', 'FD', 'GA', 'EG', 'DG'];
    const s = pick(pairs), co = vsub(BOXV[s[1]], BOXV[s[0]]);
    const fig = boxABC([[s[0], s[1], 'ask']]);
    return qMulti(`直方体 ABCD-EFGH で、${VEC('AB')} = ${vA}，${VEC('AD')} = ${vB}，${VEC('AE')} = ${vC} とする。${VEC(s)} = <i>s</i>${vA} + <i>t</i>${vB} + <i>u</i>${vC} となる <i>s</i>，<i>t</i>，<i>u</i> を求めなさい。`,
      [{ label: '<i>s</i>', answer: F_(co[0]) }, { label: '<i>t</i>', answer: F_(co[1]) }, { label: '<i>u</i>', answer: F_(co[2]) }],
      { fig, idea: '始点から終点まで、辺にそってたどる。辺は a，b，c のどれかと等しいか、その逆向き。', hint: `${s[0]} から ${s[1]} まで、AB・AD・AE と平行な辺を順に進もう。`,
        steps: [`${VEC(s)} = ${abcH(...co)}`], verify: ([S, T, U]) => { const W = [3, 2.2, 2]; const want = vsub(BOXV[s[1]].map((v, i) => v * W[i]), BOXV[s[0]].map((v, i) => v * W[i])); return vnear([S.toNumber() * 3, T.toNumber() * 2.2, U.toNumber() * 2], want, 1e-9); } });
  },
  () => {   // 四面体で中点
    const which = ri(0, 2), co = which === 0 ? [F_(1, 2), F_(1, 2), F_(0)] : which === 1 ? [F_(0), F_(1, 2), F_(1, 2)] : [F_(1, 3), F_(1, 3), F_(1, 3)];
    const desc = which === 0 ? '辺 AB の中点 M ' : which === 1 ? '辺 BC の中点 M ' : '△ABC の重心 M ';
    return qMulti(`四面体 OABC で、${VEC('OA')} = ${vA}，${VEC('OB')} = ${vB}，${VEC('OC')} = ${vC} とする。${desc}について、${VEC('OM')} = <i>s</i>${vA} + <i>t</i>${vB} + <i>u</i>${vC} の <i>s</i>，<i>t</i>，<i>u</i> を求めなさい。`,
      co.map((v, i) => ({ label: ['<i>s</i>', '<i>t</i>', '<i>u</i>'][i], answer: v })),
      { idea: '中点は2つの和の半分、重心は3つの和の 1/3（平面と同じ）。', hint: which === 2 ? `${VEC('OM')} = ${fracHTML(`${vA} + ${vB} + ${vC}`, '3')}。` : '中点は (始点側 + 終点側)/2。',
        steps: [`${VEC('OM')} = ${abcH(...co)}`], verify: Fs => { const A = rvec(3), B = rvec(3), C = rvec(3), Mv = which === 0 ? vsc(vadd(A, B), 0.5) : which === 1 ? vsc(vadd(B, C), 0.5) : vsc(vadd(vadd(A, B), C), 1 / 3); return vnear(vadd(vadd(vsc(A, Fs[0].toNumber()), vsc(B, Fs[1].toNumber())), vsc(C, Fs[2].toNumber())), Mv); } });
  });

gen('T4-7-3',
  () => {   // 成分の計算
    const a = p3(), b = p3(), k = nz(-3, 3), l = nz(-3, 3), c = vadd(vsc(a, k), vsc(b, l));
    return qMulti(`${vA} = ${c3(a)}，${vB} = ${c3(b)} のとき、${abH(k, l)} を成分で表しなさい。`,
      c.map((v, i) => ({ label: ['<i>x</i>', '<i>y</i>', '<i>z</i>'][i] + ' 成分', answer: F_(v) })),
      { idea: '成分ごとに計算する。', hint: `${kh(k, vA)} = ${c3(vsc(a, k))}，${kh(l, vB)} = ${c3(vsc(b, l))}。`, steps: [`= ${c3(c)}`],
        verify: Fs => Fs.every((f, i) => f.toNumber() === k * a[i] + l * b[i]) });
  },
  () => {   // AB の成分と大きさ
    const A = p3(), B = p3(), d = vsub(B, A), sq = vdot(d, d); if (!sq) return null;
    const R = rootAns(sq);
    return qNum(`2点 A${c3(A)}，B${c3(B)} について、|${VEC('AB')}| を求めなさい。`, R.coef,
      { post: R.post, idea: `${VEC('AB')} = (B の座標) ${MINUS} (A の座標)。大きさは √(各成分の2乗の和)。`, hint: `${VEC('AB')} = ${c3(d)}。`, steps: [`|${VEC('AB')}| = √${sq}${R.html === '√' + sq ? '' : ' = ' + R.html}`],
        verify: v => nr(v.toNumber() * Math.sqrt(R.m), vlen(d)) });
  },
  () => {   // 平行になる条件
    const a = [nz(-3, 3), nz(-3, 3), nz(-3, 3)], m = nz(-3, 3), b = vsc(a, m), keep = ri(0, 2), idx = [0, 1, 2].filter(i => i !== keep);
    const bs = b.map((v, i) => i === keep ? nstr(v) : i === idx[0] ? '<i>p</i>' : '<i>q</i>');
    return qMulti(`2つのベクトル ${vA} = ${c3(a)}，${vB} = (${bs.join(', ')}) が平行になるように、<i>p</i>，<i>q</i> の値を定めなさい。`,
      [{ label: '<i>p</i>', answer: F_(b[idx[0]]) }, { label: '<i>q</i>', answer: F_(b[idx[1]]) }],
      { idea: 'a ∥ b ⇔ b = ka。分かっている成分から k を出す。', hint: `${vB} = <i>k</i>${vA} とすると、分かっている成分から <i>k</i> = ${nstr(m)}。`,
        steps: [`<i>k</i> = ${nstr(m)}`, `<i>p</i> = ${nstr(b[idx[0]])}，<i>q</i> = ${nstr(b[idx[1]])}`],
        verify: ([P2, Q]) => { const bb = b.slice(); bb[idx[0]] = P2.toNumber(); bb[idx[1]] = Q.toNumber(); return vlen(vcross(a, bb)) < 1e-9; } });
  });

gen('T4-7-4',
  () => {   // 成分で内積
    const a = p3(), b = p3();
    return qNum(`${vA} = ${c3(a)}，${vB} = ${c3(b)} の内積 ${vA}·${vB} を求めなさい。`, F_(vdot(a, b)),
      { idea: 'a·b = a₁b₁ + a₂b₂ + a₃b₃。', hint: '同じ成分どうしを掛けて足そう。', steps: [`= ${a.map((v, i) => `${pn(v)} × ${pn(b[i])}`).join(' + ')} = ${nstr(vdot(a, b))}`],
        verify: v => nr(v.toNumber(), vlen(a) * vlen(b) * Math.cos(Math.atan2(vlen(vcross(a, b)), vdot(a, b)))) });
  },
  () => {   // なす角
    const a = [ri(-2, 2), ri(-2, 2), ri(-2, 2)], b = [ri(-2, 2), ri(-2, 2), ri(-2, 2)]; if (!vlen(a) || !vlen(b)) return null;
    const c = vdot(a, b) / vlen(a) / vlen(b), th = Math.round(Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI);
    if (![30, 45, 60, 90, 120, 135, 150].includes(th) || Math.abs(Math.cos(th * Math.PI / 180) - c) > 1e-9 || (th === 90 && Math.random() < 0.6)) return null;
    return qNum(`${vA} = ${c3(a)}，${vB} = ${c3(b)} のなす角 θ（0° ≦ θ ≦ 180°）を求めなさい。`, F_(th),
      { pre: 'θ =', post: '°', idea: 'cos θ = a·b / (|a||b|)。', hint: `${vA}·${vB} = ${nstr(vdot(a, b))}，|${vA}| = √${vdot(a, a)}，|${vB}| = √${vdot(b, b)}。`,
        steps: [`cos θ = ${fracHTML(nstr(vdot(a, b)), `√${vdot(a, a)} × √${vdot(b, b)}`)}`, `θ = ${th}°`], verify: v => nr(Math.cos(v.toNumber() * Math.PI / 180), c) && v.toNumber() >= 0 && v.toNumber() <= 180 });
  },
  () => {   // 2つのベクトルに垂直なベクトル (1, y, z)
    let a, b, n; do { a = [ri(-3, 3), ri(-3, 3), ri(-3, 3)]; b = [ri(-3, 3), ri(-3, 3), ri(-3, 3)]; n = vcross(a, b); } while (!n[0] || vlen(n) === 0);
    const y = F_(n[1], n[0]), z = F_(n[2], n[0]);
    if (y.d > 12 || z.d > 12) return null;
    return qMulti(`2つのベクトル ${vA} = ${c3(a)}，${vB} = ${c3(b)} の両方に垂直なベクトル ${vN} = (1, <i>y</i>, <i>z</i>) の <i>y</i>，<i>z</i> を求めなさい。`,
      [{ label: '<i>y</i>', answer: y }, { label: '<i>z</i>', answer: z }],
      { idea: 'n·a = 0，n·b = 0 の連立方程式を作る。', hint: `${lcH([[a[0], ''], [a[1], '<i>y</i>'], [a[2], '<i>z</i>']])} = 0，${lcH([[b[0], ''], [b[1], '<i>y</i>'], [b[2], '<i>z</i>']])} = 0。`,
        steps: [`${lcH([[a[0], ''], [a[1], '<i>y</i>'], [a[2], '<i>z</i>']])} = 0`, `${lcH([[b[0], ''], [b[1], '<i>y</i>'], [b[2], '<i>z</i>']])} = 0`, `<i>y</i> = ${fh(y)}，<i>z</i> = ${fh(z)}`],
        verify: ([Y, Z]) => { const v = [1, Y.toNumber(), Z.toNumber()]; return Math.abs(vdot(v, a)) < 1e-9 && Math.abs(vdot(v, b)) < 1e-9; } });
  },
  () => {   // 立方体の内積
    const s = ri(1, 4), list = [['AB', 'AG'], ['AC', 'AF'], ['AB', 'AC'], ['AG', 'AC'], ['AE', 'AG'], ['AF', 'AH'], ['AB', 'EG'], ['AC', 'BD']];
    const [u, w] = pick(list), U = vsub(BOXV[u[1]], BOXV[u[0]]), W = vsub(BOXV[w[1]], BOXV[w[0]]), ans = F_(s * s * vdot(U, W));
    const { F } = figBox(2, 2, 2, { vecs: [[u[0], u[1], 'hl'], [w[0], w[1], 'ask']], aria: '立方体の図' });
    const fig = F.done();
    return qNum(`1辺の長さが ${s} の立方体 ABCD-EFGH で、内積 ${VEC(u)}·${VEC(w)} を求めなさい。`, ans,
      { fig, idea: '立方体の頂点 A を原点、AB，AD，AE を x，y，z 軸にとって成分で計算すると楽。', hint: `A(0, 0, 0)，B(${s}, 0, 0)，D(0, ${s}, 0)，E(0, 0, ${s}) とおこう。`,
        steps: [`${VEC(u)} = ${c3(vsc(U, s))}，${VEC(w)} = ${c3(vsc(W, s))}`, `内積 = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), vlen(vsc(U, s)) * vlen(vsc(W, s)) * Math.cos(Math.atan2(vlen(vcross(U, W)), vdot(U, W)))) });
  });

gen('T4-7-5',
  () => {   // 内分点・外分点の座標
    const A = p3(), m = ri(1, 3), n = ri(1, 3), ext = Math.random() < 0.3 && m !== n;
    let B = p3(); while (B.every((v, i) => v === A[i])) B = p3();   // v2.4：A と B が同じ点にならないように
    const P2 = ext ? [0, 1, 2].map(i => F_(-n * A[i] + m * B[i], m - n)) : [0, 1, 2].map(i => F_(n * A[i] + m * B[i], m + n));
    return qMulti(`2点 A${c3(A)}，B${c3(B)} を結ぶ線分 AB を ${m}:${n} に${ext ? '外分' : '内分'}する点の座標を求めなさい。`,
      P2.map((v, i) => ({ label: ['<i>x</i>', '<i>y</i>', '<i>z</i>'][i] + ' 座標', answer: v })),
      { idea: ext ? '外分点：(−n a + m b)/(m − n)。' : '内分点：(n a + m b)/(m + n)。成分ごとに計算する。', hint: ext ? `${fracHTML(`${kh(-n, 'A')} + ${kh(m, 'B')}`, `${m} ${MINUS} ${n}`)} を成分ごとに。` : `${fracHTML(`${kh(n, 'A')} + ${kh(m, 'B')}`, `${m} + ${n}`)} を成分ごとに。`,
        steps: [`(${P2.map(fh).join(', ')})`],
        verify: Fs => { const Q = Fs.map(f => f.toNumber()), ap = vlen(vsub(Q, A)), pb = vlen(vsub(B, Q)); return vlen(vcross(vsub(B, A), vsub(Q, A))) < 1e-9 && nr(ap * n, pb * m) && (ext ? vdot(vsub(Q, A), vsub(Q, B)) > 0 : vdot(vsub(Q, A), vsub(Q, B)) <= 0); } });
  },
  () => {   // 三角形の重心
    const A = p3(), B = p3(), C = p3(); if (vlen(vcross(vsub(B, A), vsub(C, A))) === 0) return null;
    const G = [0, 1, 2].map(i => F_(A[i] + B[i] + C[i], 3));
    return qMulti(`3点 A${c3(A)}，B${c3(B)}，C${c3(C)} を頂点とする △ABC の重心の座標を求めなさい。`,
      G.map((v, i) => ({ label: ['<i>x</i>', '<i>y</i>', '<i>z</i>'][i] + ' 座標', answer: v })),
      { idea: '重心は3つの頂点の座標の平均。', hint: '成分ごとに3つ足して3で割ろう。', steps: [`(${G.map(fh).join(', ')})`],
        verify: Fs => { const Q = Fs.map(f => f.toNumber()), M = vsc(vadd(B, C), 0.5); return vnear(vsub(Q, A), vsc(vsub(M, A), 2 / 3)); } });
  },
  () => {   // 直方体の対角線と三角形の交点
    const fig = boxABC([['A', 'G', 'ask']]);
    return qNum(`直方体 ABCD-EFGH で、対角線 AG と平面 BDE の交点を P とする。${VEC('AP')} = <i>k</i>${VEC('AG')} となる <i>k</i> の値を求めなさい。`, F_(1, 3),
      { pre: '<i>k</i> =', fig, idea: `${VEC('AP')} = <i>k</i>(${vA} + ${vB} + ${vC})。P が平面 BDE 上 ⇔ ${VEC('AP')} = <i>s</i>${vA} + <i>t</i>${vB} + <i>u</i>${vC} で <i>s</i> + <i>t</i> + <i>u</i> = 1。`,
        hint: `${VEC('AG')} = ${vA} + ${vB} + ${vC}。係数の和が 1 になる <i>k</i> を求めよう。`, steps: [`${VEC('AP')} = <i>k</i>${vA} + <i>k</i>${vB} + <i>k</i>${vC}`, `3<i>k</i> = 1 → <i>k</i> = ${fracHTML('1', '3')}`],
        verify: v => { const k = v.toNumber(), W = [3, 2.2, 2], P2 = W.map(x => x * k); return Math.abs(P2[0] / W[0] + P2[1] / W[1] + P2[2] / W[2] - 1) < 1e-9; } });
  });

gen('T4-7-6',
  () => {   // 辺上の3点を通る平面と対角線
    const R = [F_(1), F_(1, 2), F_(2, 3), F_(1, 3), F_(3, 4)], p = pick(R), q = pick(R), r = pick(R);
    const k = F_(1).div(F_(1).div(p).add(F_(1).div(q)).add(F_(1).div(r)));
    const name = (x, e) => x.eq(F_(1)) ? `頂点 ${e} ` : `辺 A${e} を ${x.n}:${x.d - x.n} に内分する点`;
    const fig = boxABC([['A', 'G', 'ask']]);
    return qNum(`直方体 ABCD-EFGH で、${VEC('AB')} = ${vA}，${VEC('AD')} = ${vB}，${VEC('AE')} = ${vC} とする。${name(p, 'B')}を P，${name(q, 'D')}を Q，${name(r, 'E')}を R とし、平面 PQR と対角線 AG の交点を X とする。${VEC('AX')} = <i>k</i>${VEC('AG')} の <i>k</i> を求めなさい。`, k,
      { pre: '<i>k</i> =', fig, idea: `${VEC('AX')} = <i>k</i>${vA} + <i>k</i>${vB} + <i>k</i>${vC} を ${VEC('AP')}，${VEC('AQ')}，${VEC('AR')} で表し、係数の和 = 1 の条件を使う。`,
        hint: `${VEC('AP')} = ${kh(p, vA)} より ${vA} = ${kh(F_(1).div(p), VEC('AP'))}。${vB}，${vC} も同じように ${VEC('AQ')}，${VEC('AR')} で表そう。`,
        steps: [`${VEC('AX')} = ${kh(F_(1).div(p), '<i>k</i>')}${VEC('AP')} + ${kh(F_(1).div(q), '<i>k</i>')}${VEC('AQ')} + ${kh(F_(1).div(r), '<i>k</i>')}${VEC('AR')}`, `<i>k</i>(${[p, q, r].map(x => fh(F_(1).div(x))).join(' + ')}) = 1`, `<i>k</i> = ${fh(k)}`],
        verify: v => { const W = [3, 2.2, 2], Pp = [p.toNumber() * W[0], 0, 0], Qp = [0, q.toNumber() * W[1], 0], Rp = [0, 0, r.toNumber() * W[2]], X2 = W.map(x => x * v.toNumber()); const n = vcross(vsub(Qp, Pp), vsub(Rp, Pp)); return Math.abs(vdot(n, vsub(X2, Pp))) < 1e-9; } });
  },
  () => {   // 4点が同じ平面上
    let A, B, C; do { A = p3(); B = p3(); C = p3(); } while (vlen(vcross(vsub(B, A), vsub(C, A))) === 0);
    const s = nz(-2, 2), t = nz(-2, 2), D = vadd(A, vadd(vsc(vsub(B, A), s), vsc(vsub(C, A), t))), keep = ri(0, 2), n = vcross(vsub(B, A), vsub(C, A));
    if (!n[keep]) return null;
    const ds = D.map((v, i) => i === keep ? '<i>k</i>' : nstr(v));
    return qNum(`4点 A${c3(A)}，B${c3(B)}，C${c3(C)}，D(${ds.join(', ')}) が同じ平面上にあるような <i>k</i> の値を求めなさい。`, F_(D[keep]),
      { pre: '<i>k</i> =', idea: `D が平面 ABC 上 ⇔ ${VEC('AD')} = <i>s</i>${VEC('AB')} + <i>t</i>${VEC('AC')} となる実数 <i>s</i>，<i>t</i> がある。`, hint: `${VEC('AB')} = ${c3(vsub(B, A))}，${VEC('AC')} = ${c3(vsub(C, A))}。分かっている2つの成分から <i>s</i>，<i>t</i> を求めよう。`,
        steps: [`<i>s</i> = ${nstr(s)}，<i>t</i> = ${nstr(t)}`, `<i>k</i> = ${nstr(D[keep])}`], verify: v => { const D2 = D.slice(); D2[keep] = v.toNumber(); return Math.abs(vdot(n, vsub(D2, A))) < 1e-9; } });
  },
  () => {   // 空間の三角形の面積
    const a = p3(), b = p3(), cr = vcross(a, b), sq = vdot(cr, cr); if (!sq) return null;
    const R = rootAns(sq), ans = R.coef.div(F_(2));
    return qNum(`${VEC('OA')} = ${c3(a)}，${VEC('OB')} = ${c3(b)} のとき、△OAB の面積を求めなさい。`, ans,
      { post: R.post, idea: '△OAB = ½√(|a|²|b|² − (a·b)²)。', hint: `|${vA}|<sup>2</sup> = ${vdot(a, a)}，|${vB}|<sup>2</sup> = ${vdot(b, b)}，${vA}·${vB} = ${nstr(vdot(a, b))}。`,
        steps: [`${vdot(a, a)} × ${vdot(b, b)} ${MINUS} ${pn(vdot(a, b))}<sup>2</sup> = ${sq}`, `面積 = ${fracHTML('1', '2')}√${sq} = ${ans.eq(F_(1)) && R.post ? '' : fh(ans)}${R.post}`],
        verify: v => nr(v.toNumber() * Math.sqrt(R.m), 0.5 * Math.sqrt(vdot(a, a) * vdot(b, b) - vdot(a, b) ** 2)) });
  });

gen('T4-7-7',
  () => {   // 球面の方程式から中心と半径
    const C = p3(), r = ri(1, 6), k = vdot(C, C) - r * r;
    const eq = `${X}<sup>2</sup> + <i>y</i><sup>2</sup> + <i>z</i><sup>2</sup> ${lcH([[-2 * C[0], X], [-2 * C[1], '<i>y</i>'], [-2 * C[2], '<i>z</i>'], [k, '']]).replace(/^([^−])/, '+ $1').replace(/^−/, MINUS + ' ')} = 0`;
    return qMulti(`球面 ${eq} の中心の座標と半径を求めなさい。`,
      [...C.map((v, i) => ({ label: '中心の ' + ['<i>x</i>', '<i>y</i>', '<i>z</i>'][i] + ' 座標', answer: F_(v) })), { label: '半径', answer: F_(r) }],
      { idea: 'x，y，z ごとに平方完成して (x − a)² + (y − b)² + (z − c)² = r² の形にする。', hint: `${X}，<i>y</i>，<i>z</i> それぞれで平方完成しよう。`,
        steps: [`${sqT(X, C[0])} + ${sqT('<i>y</i>', C[1])} + ${sqT('<i>z</i>', C[2])} = ${r * r}`, `中心 ${c3(C)}，半径 ${r}`],
        verify: Fs => { const c = Fs.slice(0, 3).map(f => f.toNumber()), rr = Fs[3].toNumber(); if (rr <= 0) return false; return [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.6, 0.8, 0]].every(u => { const P2 = vadd(c, vsc(u, rr)); return Math.abs(vdot(P2, P2) - 2 * vdot(C, P2) + k) < 1e-9; }); } });
  },
  () => {   // 点と法線ベクトルから平面
    const A = p3(), n = [nz(-3, 3), ri(-3, 3), nz(-3, 3)], d = -vdot(n, A);
    return qNum(`点 A${c3(A)} を通り、${vN} = ${c3(n)} に垂直な平面の方程式を ${lcH([[n[0], X], [n[1], '<i>y</i>'], [n[2], '<i>z</i>']])} + <i>d</i> = 0 と表すとき、<i>d</i> の値を求めなさい。`, F_(d),
      { pre: '<i>d</i> =', idea: '法線ベクトル (a, b, c)，点 (x₀, y₀, z₀) を通る平面は a(x − x₀) + b(y − y₀) + c(z − z₀) = 0。', hint: '点 A の座標を代入すると左辺が 0 になるように <i>d</i> を決めよう。',
        steps: [`${vdot(n, A) < 0 ? MINUS : ''}${Math.abs(vdot(n, A))} + <i>d</i> = 0 → <i>d</i> = ${nstr(d)}`], verify: v => vdot(n, A) + v.toNumber() === 0 });
  },
  () => {   // 直線と xy 平面の交点
    const A = [ri(-4, 4), ri(-4, 4), nz(-4, 4)], dv = [ri(-3, 3), ri(-3, 3), nz(-3, 3)], t = F_(-A[2], dv[2]), Q = [0, 1].map(i => F_(A[i]).add(t.mul(F_(dv[i]))));
    return qMulti(`点 A${c3(A)} を通り、${vD} = ${c3(dv)} に平行な直線が <i>xy</i> 平面と交わる点の <i>x</i> 座標と <i>y</i> 座標を求めなさい。`,
      [{ label: '<i>x</i> 座標', answer: Q[0] }, { label: '<i>y</i> 座標', answer: Q[1] }],
      { idea: `直線上の点は ${VEC('OA')} + <i>t</i>${vD}。<i>xy</i> 平面では <i>z</i> = 0。`, hint: `<i>z</i> 成分：${nstr(A[2])} + ${pn(dv[2])}<i>t</i> = 0 から <i>t</i> を求めよう。`,
        steps: [`<i>t</i> = ${fh(t)}`, `(${fh(Q[0])}, ${fh(Q[1])}, 0)`], verify: ([X2, Y2]) => { const P2 = [X2.toNumber(), Y2.toNumber(), 0]; return vlen(vcross(vsub(P2, A), dv)) < 1e-9; } });
  });

// =========================================================================
//  体系数学5（複素数平面／式と曲線／関数／極限／微分法／微分法の応用／積分法／積分法の応用）  v2.4.0
//  ・1〜4巻と同じく、問題はすべて自作。数はランダム。答えは別の方法で確かめる（verify）。
//  ・入力はキーパッドの数（整数・分数・小数）だけ。π・√・e・log・i・∞ を含む答えは次のどれかにする。
//    ① 1つの係数だけを入れる：qNum(…, k, { post: 'π' })（kπ）、rootAns（k√m）、{ pre: 'log' }（log k）など
//    ② 決まった形の空らんをうめる：qMulti で「a + b<i>i</i> の形」「aπ + b の形」「a<i>e</i> + b の形」など（a, b は分数でもよい）
//    ③ 4択：∞ に発散・振動、式やグラフ、命題など（chooseFn・chooseVal・qChoice）
//  ・図：座標軸つきの図は axesFig（縦横の目もりが同じ。だ円・双曲線・複素数平面の点など）、
//    y = f(x) の面積は 4巻の plotFig。
// =========================================================================
const EE = '<i>e</i>';
/** 有理数の複素数 [実部 Fr, 虚部 Fr]（3巻の cmulF・cdivF と同じ形） */
const zF = (a, b = 0) => [a instanceof Fr ? a : F_(a), b instanceof Fr ? b : F_(b)];
const zAdd = (p, q) => [p[0].add(q[0]), p[1].add(q[1])], zSub = (p, q) => [p[0].sub(q[0]), p[1].sub(q[1])];
const zConj = p => [p[0], p[1].neg()], zAbs2 = p => p[0].mul(p[0]).add(p[1].mul(p[1]));
const zPow = (p, k) => { let r = zF(1, 0); for (let i = 0; i < k; i++) r = cmulF(r, p); return r; };
const zEq = (p, q) => p[0].eq(q[0]) && p[1].eq(q[1]);
const zNum = p => [p[0].toNumber(), p[1].toNumber()];
const zHtml = p => cH(p[0], p[1]);
/** 小数の複素数 [x, y]：割り算・絶対値・偏角（度、0 ≦ θ < 360） */
const cDivN = (a, b) => { const n = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; };
const cAbsN = a => Math.hypot(a[0], a[1]);
const cArgD = a => { let t = Math.atan2(a[1], a[0]) * 180 / Math.PI; if (t < -1e-9) t += 360; return Math.abs(t - 360) < 1e-9 ? 0 : t; };
const cPolN = (r, deg) => [r * Math.cos(d2r(deg)), r * Math.sin(d2r(deg))];
const cnear = (a, b, t = 1e-7) => Math.abs(a[0] - b[0]) <= t * Math.max(1, Math.abs(b[0])) && Math.abs(a[1] - b[1]) <= t * Math.max(1, Math.abs(b[1]));
/** 角（度）→ 弧度の係数（π の何倍か） */
const piCoef = d => F_(d, 180);
/** 数の極限の見積もり（検算用）。x → a の両側から近づける */
const limTwo = (f, a, h = 1e-6) => [f(a - h), f(a + h)];
/** x → ∞ の見積もり：x が大きくなるときの値の列 */
const limInfSeq = (f, xs = [1e3, 1e4, 1e5, 1e6]) => xs.map(f);
/** 極限の4択で使う、収束しない場合の言い方 */
const DIV_INF = '∞ に発散する（正の無限大）', DIV_MINF = MINUS + '∞ に発散する（負の無限大）', DIV_OSC = '振動する（極限はない）';
/** 発散・振動・収束（値 v の HTML）を選ぶ4択。kind：'inf'|'minf'|'osc'|'conv'。value（conv のとき）：その値（小数）
 *  正解の判定は verifyOpt：選択肢の kind と値が truth と一致するものだけ。 */
const limOpt = (kind, html, val) => ({ html: kind === 'conv' ? html : kind === 'inf' ? DIV_INF : kind === 'minf' ? DIV_MINF : DIV_OSC, key: 'L' + kind + (kind === 'conv' ? html : ''), kind, val });
function chooseLim(stem, truth, wrongs, o = {}) {
  const right = truth, same = w => w.kind === truth.kind && (w.kind !== 'conv' || near(w.val, truth.val));
  return qChoice(stem, right, wrongs.filter(w => w && !same(w)), Object.assign({}, o, { verifyOpt: same }));
}
// ---- 座標軸つきの図（縦横の目もりが同じ） ----
//  o = { x0, x1, y0, y1（見せる範囲）, aria, xl, yl（軸の名前。複素数平面なら '実軸'・'虚軸'）, h, noO }
//  返す F には curve（媒介変数の曲線）・fn（y = f(x)）・pt（座標で点）を足してある。範囲の外は描かない。
function axesFig(o) {
  const F = Fig({ aria: o.aria || 'グラフ', w: o.w || 300, h: o.h || 230, pad: 24 });
  const x0 = Math.min(o.x0, 0), x1 = Math.max(o.x1, 0), y0 = Math.min(o.y0, 0), y1 = Math.max(o.y1, 0), W = x1 - x0, H = y1 - y0, M = Math.max(W, H);
  F.P('_xa', x0 - 0.05 * M, 0, false).P('_xb', x1 + 0.1 * M, 0, false).P('_ya', 0, y0 - 0.05 * M, false).P('_yb', 0, y1 + 0.1 * M, false);
  F.vec('_xa', '_xb', 'thin').vec('_ya', '_yb', 'thin');
  F.text(x1 + 0.1 * M, -0.07 * M, o.xl || 'x', FC.aux, o.xl && o.xl.length > 1 ? 11 : 13).text(-0.07 * M, y1 + 0.1 * M, o.yl || 'y', FC.aux, o.yl && o.yl.length > 1 ? 11 : 13);
  if (!o.noO) F.P('O', 0, 0, true, 225);
  let cnt = 0;
  const inBox = (x, y) => isFinite(x) && isFinite(y) && x >= x0 - 0.04 * M && x <= x1 + 0.04 * M && y >= y0 - 0.04 * M && y <= y1 + 0.04 * M;
  /** 媒介変数の曲線 (fx(t), fy(t))、t0 ≦ t ≦ t1。範囲の外・飛びのところで線を切る */
  F.curve = (fx, fy, t0, t1, st, n = 120) => {
    const k = cnt++; let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = t0 + (t1 - t0) * i / n, x = fx(t), y = fy(t), nm = `_c${k}_${i}`;
      if (!inBox(x, y)) { prev = null; continue; }
      F.P(nm, x, y, false);
      if (prev && Math.hypot(x - F.pts[prev][0], y - F.pts[prev][1]) < 0.25 * M) F.seg(prev, nm, st);
      prev = nm;
    }
    return F;
  };
  F.fn = (f, a, b, st, n) => F.curve(t => t, f, a, b, st, n);
  F.pt = (name, x, y, dir) => F.P(name, x, y, true, dir);
  return F;
}
// ---- 表示の手直し（5巻の問題だけ。genSection が最後にかける）----
//  分母が 1 の分数、「− −1」「+ −1」、肩の 1（x¹）、係数 1 の √・π（1√3・1π）、「= 0x」を、ふつうの書き方にする。数の意味は変えない。
const tidy5 = s => typeof s !== 'string' ? s : s
  .replace(/<span class="fr"><span class="nu">([^<]*(?:<i>[^<]*<\/i>[^<]*)*)<\/span><span class="de">1<\/span><\/span>/g, '$1')
  .replace(/([^\s(=,，＝]) − −(?=\d|<i>|π|√)/g, '$1 + ').replace(/ \+ −(?=\d|<i>|π|√)/g, ' − ')
  .replace(/(?<!class="lim">)<sup>1<\/sup>/g, '')
  .replace(/(^|[\s=(−，,>{：:])1(?=√|π|<i>f<\/i>′)/g, '$1')
  .replace(/(= )0<i>[a-z]<\/i>(?![<\w])/g, '$10');
function tidy5p(p) {
  for (const k of ['stem', 'exprHTML']) p[k] = tidy5(p[k]);
  if (p.explain) { p.explain.idea = tidy5(p.explain.idea); p.explain.steps = (p.explain.steps || []).map(tidy5); }
  if (p.hint) p.hint.text = tidy5(p.hint.text);
  if (Array.isArray(p.choices)) p.choices = p.choices.map(tidy5);
  return p;
}

// ======== 体系数学5 第1章 複素数平面（T5-1-1〜T5-1-4） ========
// 自分で決めたこと：
//  ・√ を含む複素数（1 + √3 i など）は、偏角が 30°・45°・60° の仲間のものだけを使う（極形式・ド・モアブルで値がきれいになる）。
//  ・答えに √ が残るもの（|z|・r）は係数だけを入れる（post に √m）。偏角は π の係数を入れる（0 ≦ θ < 2π）。
//  ・偏角が 0 や π になる問題（答えが「0π」「1π」と出る）は作らない。
//  ・ド・モアブルの累乗は、答えの絶対値が 64 以下になる指数だけ（負の指数も少し入れる）。
//  ・1 の n 乗根・z^n = α は、解の組を選ぶ4択と、「r といちばん小さい偏角」を入れる問題の2つにした。
//  ・三角形の形は (γ − α)/(β − α) の値から選ぶ4択（正三角形・直角二等辺三角形〔直角の位置3通り〕・直角三角形・頂角 120° の二等辺三角形）。
//  ・図（複素数平面）は T5-1-1（点・2点・平行四辺形）と T5-1-4（内分・外分、垂直二等分線、∠BAC）。答えの点は図にかかない。
{
const Z = '<i>z</i>', ZB = '<span style="text-decoration:overline"><i>z</i></span>';
const Z1 = `${Z}<sub>1</sub>`, Z2 = `${Z}<sub>2</sub>`;
/** p√q の HTML（q = 1 なら整数） */
const sqH = (p, q) => q === 1 ? nstr(p) : (p === 1 ? '' : p === -1 ? MINUS : nstr(p)) + '√' + q;
const sqV = ([p, q]) => p * Math.sqrt(q);
/** |p|√q i の HTML */
const imH = ([p, q]) => { const a = Math.abs(p); return (q === 1 ? (a === 1 ? '' : String(a)) : (a === 1 ? '' : a) + '√' + q) + II; };
/** (p1√q1) + (p2√q2)i の HTML */
const zsH = (a, b) => { if (b[0] === 0) return sqH(a[0], a[1]); if (a[0] === 0) return (b[0] < 0 ? MINUS : '') + imH(b); return `${sqH(a[0], a[1])} ${b[0] < 0 ? MINUS : '+'} ${imH(b)}`; };
const md = d => ((d % 360) + 360) % 360;
const piC = d => piH(piCoef(d));
/** r(cos θ + i sin θ) の HTML（r は文字列、θ は度） */
const polH = (rh, d) => rh === '1' ? `cos ${piC(d)} + ${II} sin ${piC(d)}` : `${rh}(cos ${piC(d)} + ${II} sin ${piC(d)})`;
const sg0 = v => Math.abs(v) < 1e-9 ? 0 : Math.sign(v);
/** 偏角 d（30°・45° の仲間）で、実部・虚部が p√q になる複素数。r = k（軸の上）・k√2（45°）・2k（30°・60°） */
function polPick(d, k) {
  const c = Math.cos(d2r(d)), s = Math.sin(d2r(d));
  if (d % 90 === 0) return { d, a: [Math.round(c) * k, 1], b: [Math.round(s) * k, 1], r: [k, 1] };
  if (d % 45 === 0) return { d, a: [sg0(c) * k, 1], b: [sg0(s) * k, 1], r: [k, 2] };
  return { d, a: [sg0(c) * k, Math.abs(c) > 0.7 ? 3 : 1], b: [sg0(s) * k, Math.abs(s) > 0.7 ? 3 : 1], r: [2 * k, 1] };
}
/** cos d・sin d の HTML（d は 30°・45° の仲間） */
function trigH(d, which) {
  const v = which === 'cos' ? Math.cos(d2r(d)) : Math.sin(d2r(d)), a = Math.abs(v), s = sg0(v);
  if (s === 0) return '0';
  if (Math.abs(a - 1) < 1e-9) return nstr(s);
  const top = Math.abs(a - 0.5) < 1e-9 ? '1' : Math.abs(a - Math.SQRT1_2) < 1e-9 ? '√2' : '√3';
  return (s < 0 ? MINUS : '') + fracHTML(top, 2);
}
const rStr = r => r[1] === 1 ? String(r[0]) : sqH(r[0], r[1]);
const rPost = r => r[1] === 1 ? '' : '√' + r[1];
/** 小数の複素数の n 乗（n は負でもよい）：かけ算をくり返す（検算用） */
function cPowN(z, n) { let w = [1, 0]; for (let i = 0; i < Math.abs(n); i++) w = cM(w, z); return n < 0 ? cDivN([1, 0], w) : w; }
const frN = p => [p[0].toNumber(), p[1].toNumber()];
/** z − α の HTML（α = a + bi、整数か Fr）。k は z の係数 */
function zMinusH(a, b, k = 1) {
  a = toFr(a); b = toFr(b);
  const base = (k === 1 ? '' : k) + Z;
  if (a.n === 0 && b.n === 0) return base;
  if (b.n === 0) return `${base} ${a.isNeg() ? '+' : MINUS} ${fh(a.abs())}`;
  if (a.n === 0) return `${base} ${b.isNeg() ? '+' : MINUS} ${b.abs().eq(F_(1)) ? '' : fh(b.abs())}${II}`;
  return `${base} ${MINUS} (${cH(a, b)})`;
}
/** 複素数平面の図：pts = [[名前, 実部, 虚部], …] */
function cplane(pts, aria) {
  const xs = pts.map(p => p[1]), ys = pts.map(p => p[2]);
  const F = axesFig({ x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, y0: Math.min(...ys) - 1, y1: Math.max(...ys) + 1, xl: '実軸', yl: '虚軸', aria: aria || '複素数平面' });
  for (const [n, x, y] of pts) F.pt(n, x, y);
  return F;
}
const farPts = (ps, d = 1.2) => ps.every((p, i) => ps.every((q, j) => i === j || Math.hypot(p[0] - q[0], p[1] - q[1]) >= d)) && ps.every(p => Math.hypot(p[0], p[1]) >= d);

// ---------------- T5-1-1 複素数平面 ----------------
gen('T5-1-1',
  () => {   // 絶対値
    const a = nz(-6, 6), b = nz(-6, 6), R = rootAns(a * a + b * b);
    const F = cplane([['A', a, b]]); F.seg('O', 'A', 'thin');
    return qNum(`複素数平面上の点 A(${Z}) で、${Z} = ${cH(a, b)} です。${Z} の絶対値 |${Z}| を求めなさい。`, R.coef,
      { post: R.post, fig: F.done(), idea: `|${Z}| は原点 O と点 ${Z} の距離。${Z} = <i>a</i> + <i>b</i>${II} なら |${Z}| = √(<i>a</i><sup>2</sup> + <i>b</i><sup>2</sup>)。`,
        hint: `三平方の定理を使おう。実部 ${nstr(a)}，虚部 ${nstr(b)}。`,
        steps: [`|${Z}| = √(${sup(pn(a), 2)} + ${sup(pn(b), 2)})`, `= √${a * a + b * b}${R.html !== '√' + (a * a + b * b) ? ' = ' + R.html : ''}`],
        verify: v => nr(v.toNumber() * Math.sqrt(R.m), cAbsN([a, b]), 1e-9) });
  },
  () => {   // 2点間の距離
    const a1 = ri(-5, 5), b1 = ri(-5, 5), a2 = ri(-5, 5), b2 = ri(-5, 5), dx = a2 - a1, dy = b2 - b1;
    if (dx === 0 || dy === 0) return null;
    if (!farPts([[a1, b1], [a2, b2]])) return null;
    const R = rootAns(dx * dx + dy * dy), F = cplane([['A', a1, b1], ['B', a2, b2]]); F.seg('A', 'B');
    return qNum(`複素数平面上の2点 A(α)，B(β) の間の距離を求めなさい。ただし α = ${cH(a1, b1)}，β = ${cH(a2, b2)} です。`, R.coef,
      { post: R.post, fig: F.done(), idea: '2点 A(α)，B(β) の間の距離は |β − α|。', hint: `β − α を計算してから、その絶対値を求めよう。`,
        steps: [`β − α = ${cH(dx, dy)}`, `AB = |β − α| = √(${sup(pn(dx), 2)} + ${sup(pn(dy), 2)}) = ${R.html}`],
        verify: v => nr(v.toNumber() * Math.sqrt(R.m), Math.hypot(a1 - a2, b1 - b2), 1e-9) });
  },
  () => {   // 共役・−z・iz などの図形的な意味
    const T = [
      ['実軸に関して対称移動した点', ([x, y]) => [x, -y]],
      ['原点に関して対称移動した点', ([x, y]) => [-x, -y]],
      ['虚軸に関して対称移動した点', ([x, y]) => [-x, y]],
      [`原点の周りに ${piH(F_(1, 2))} だけ回転した点`, ([x, y]) => [-y, x]],
      [`原点の周りに ${piH(F_(3, 2))} だけ回転した点`, ([x, y]) => [y, -x]],
      ['原点を中心として3倍に拡大した点', ([x, y]) => [3 * x, 3 * y]]];
    const opts = [[ZB, ([x, y]) => [x, -y]], [MINUS + Z, ([x, y]) => [-x, -y]], [MINUS + ZB, ([x, y]) => [-x, y]], [II + Z, ([x, y]) => [-y, x]],
      [MINUS + II + Z, ([x, y]) => [y, -x]], ['3' + Z, ([x, y]) => [3 * x, 3 * y]], [Z + ' + 3', ([x, y]) => [x + 3, y]], [II + ZB, ([x, y]) => [y, x]]].map(([h, f]) => ({ html: h, key: 'Z' + h, f }));
    const [desc, g] = pick(T), samp = [[1.3, 0.7], [-2.1, 1.9], [0.4, -3.3]];
    const same = o => samp.every(z => cnear(o.f(z), g(z), 1e-12));
    const right = opts.find(same);
    return qChoice(`複素数平面上で、点 P(${Z}) を${desc}を表す複素数はどれですか。`, right, shuffle(opts.filter(o => !same(o))),
      { idea: `${Z} = <i>x</i> + <i>y</i>${II} とすると、${ZB} = <i>x</i> − <i>y</i>${II}（実軸に関して対称）、−${Z} は原点に関して対称、${II}${Z} は原点の周りに ${piH(F_(1, 2))} 回転した点。`,
        hint: `${Z} = <i>x</i> + <i>y</i>${II}（点 (<i>x</i>, <i>y</i>)）として、移した点の座標を考えよう。`,
        steps: [`${Z} = <i>x</i> + <i>y</i>${II} → 点 (<i>x</i>, <i>y</i>)`, `${desc}は ${right.html}`],
        verifyOpt: same });
  },
  () => {   // 和・差と平行四辺形
    const a1 = nz(-4, 4), b1 = ri(-4, 4), a2 = ri(-4, 4), b2 = nz(-4, 4);
    if (a1 * b2 - a2 * b1 === 0) return null;
    if (Math.random() < 0.5) {   // 平行四辺形 OACB
      const g = [a1 + a2, b1 + b2];
      if (!farPts([[a1, b1], [a2, b2], g], 1.5)) return null;
      const F = cplane([['A', a1, b1], ['B', a2, b2]]); F.seg('O', 'A').seg('O', 'B');
      return qMulti(`複素数平面上に O(0)，A(α)，B(β) があり、α = ${cH(a1, b1)}，β = ${cH(a2, b2)} です。四角形 OACB が平行四辺形になるような点 C(γ) について、γ = <i>a</i> + <i>b</i>${II} の <i>a</i>，<i>b</i> を求めなさい。`,
        [{ label: '<i>a</i>', answer: F_(g[0]) }, { label: '<i>b</i>', answer: F_(g[1]) }],
        { fig: F.done(), idea: '複素数の和 α + β は、ベクトルの和と同じ。O，A，B と α + β の点は平行四辺形を作る。', hint: 'OACB が平行四辺形 ⇔ 対角線 OC と AB の中点が一致する。',
          steps: [`γ = α + β`, `= (${cH(a1, b1)}) + (${cH(a2, b2)}) = ${cH(...g)}`],
          verify: ([a, b]) => { const c = [a.toNumber(), b.toNumber()]; return cnear([c[0] - a2, c[1] - b2], [a1, b1], 1e-12) && cnear([c[0] - a1, c[1] - b1], [a2, b2], 1e-12); } });
    }
    const a3 = ri(-4, 4), b3 = ri(-4, 4), A = [a1, b1], B = [a1 + a2, b1 + b2], C = [a1 + a2 + a3, b1 + b2 + b3];
    if (a2 * b3 - a3 * b2 === 0) return null;
    const Dp = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]];
    if (!farPts([A, B, C, Dp], 1.5) || [A, B, C, Dp].some(p => Math.abs(p[0]) > 7 || Math.abs(p[1]) > 7)) return null;
    const F = cplane([['A', ...A], ['B', ...B], ['C', ...C]]); F.seg('A', 'B').seg('B', 'C');
    return qMulti(`複素数平面上に3点 A(α)，B(β)，C(γ) があり、α = ${cH(...A)}，β = ${cH(...B)}，γ = ${cH(...C)} です。四角形 ABCD が平行四辺形になるような点 D(δ) について、δ = <i>a</i> + <i>b</i>${II} の <i>a</i>，<i>b</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: F_(Dp[0]) }, { label: '<i>b</i>', answer: F_(Dp[1]) }],
      { fig: F.done(), idea: '平行四辺形 ABCD では、対角線 AC と BD の中点が一致する：(α + γ)/2 = (β + δ)/2。', hint: '対角線の中点が一致することから δ を求めよう。',
        steps: [`${fracHTML('α + γ', 2)} = ${fracHTML('β + δ', 2)} より δ = α + γ − β`, `= ${cH(...Dp)}`],
        verify: ([a, b]) => { const d = [a.toNumber(), b.toNumber()]; return cnear([B[0] - A[0], B[1] - A[1]], [C[0] - d[0], C[1] - d[1]], 1e-12) && cnear([d[0] - A[0], d[1] - A[1]], [C[0] - B[0], C[1] - B[1]], 1e-12); } });
  });

// ---------------- T5-1-2 複素数の極形式と乗法，除法 ----------------
const POLD = [30, 45, 60, 90, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330];
gen('T5-1-2',
  () => {   // 極形式で表す
    const d = pick(POLD), z = polPick(d, ri(1, 3)), zv = [sqV(z.a), sqV(z.b)];
    return qMulti(`複素数 ${Z} = ${zsH(z.a, z.b)} を極形式 <i>r</i>(cos θ + ${II} sin θ) で表すとき、<i>r</i> と θ を求めなさい。ただし <i>r</i> &gt; 0，0 ≦ θ &lt; 2π とします。`,
      [{ label: '<i>r</i>', answer: F_(z.r[0]), post: rPost(z.r) }, { label: 'θ', answer: piCoef(d), post: 'π' }],
      { idea: '<i>r</i> = |z|（絶対値）、θ は偏角。cos θ = (実部)/<i>r</i>，sin θ = (虚部)/<i>r</i> になる θ を探す。', hint: `まず <i>r</i> = |${Z}| を求め、cos θ = ${fracHTML('実部', '<i>r</i>')}，sin θ = ${fracHTML('虚部', '<i>r</i>')} を考えよう。`,
        steps: [`<i>r</i> = |${Z}| = ${rStr(z.r)}`, `cos θ = ${trigH(d, 'cos')}，sin θ = ${trigH(d, 'sin')}`, `θ = ${piC(d)}`, `${Z} = ${polH(rStr(z.r), d)}`],
        verify: ([r, t]) => { const tv = t.toNumber(); return tv >= 0 && tv < 2 && cnear(cPolN(r.toNumber() * Math.sqrt(z.r[1]), tv * 180), zv, 1e-9); } });
  },
  () => {   // 積・商の絶対値と偏角
    const ds = [30, 45, 60, 90, 120, 135, 150], d1 = pick(ds), d2 = pick(ds), r1 = ri(1, 4), r2 = ri(1, 4), mul = Math.random() < 0.5;
    const dd = md(mul ? d1 + d2 : d1 - d2); if (dd % 180 === 0) return null;
    const R = mul ? F_(r1 * r2) : F_(r1, r2), what = mul ? Z1 + Z2 : fracHTML(Z1, Z2);
    return qMulti(`${Z1} = ${polH(String(r1), d1)}，${Z2} = ${polH(String(r2), d2)} のとき、${what} の絶対値と偏角 θ（0 ≦ θ &lt; 2π）を求めなさい。`,
      [{ label: '絶対値', answer: R }, { label: '偏角 θ', answer: piCoef(dd), post: 'π' }],
      { idea: mul ? '積：絶対値は掛け算、偏角はたし算。|z₁z₂| = |z₁||z₂|，arg z₁z₂ = arg z₁ + arg z₂。' : '商：絶対値は割り算、偏角は引き算。|z₁/z₂| = |z₁|/|z₂|，arg(z₁/z₂) = arg z₁ − arg z₂。',
        hint: mul ? `絶対値は ${r1} × ${r2}、偏角は ${piC(d1)} + ${piC(d2)}。` : `絶対値は ${r1} ÷ ${r2}、偏角は ${piC(d1)} − ${piC(d2)}。0 ≦ θ &lt; 2π になるように 2π を足し引きしよう。`,
        steps: [`絶対値：${mul ? `${r1} × ${r2}` : `${r1} ÷ ${r2}`} = ${fh(R)}`, `偏角：${piC(d1)} ${mul ? '+' : MINUS} ${piC(d2)} = ${piH(piCoef(mul ? d1 + d2 : d1 - d2))}${(mul ? d1 + d2 : d1 - d2) !== dd ? ` → ${piC(dd)}` : ''}`],
        verify: ([r, t]) => { const tv = t.toNumber(); if (!(tv >= 0 && tv < 2)) return false; const w1 = cPolN(r1, d1), w2 = cPolN(r2, d2), w = mul ? cM(w1, w2) : cDivN(w1, w2); return cnear(cPolN(r.toNumber(), tv * 180), w, 1e-9); } });
  },
  () => {   // 原点の周りの回転
    const ops = [[`原点の周りに ${piH(F_(1, 2))} だけ回転した点`, [0, 1], 90, 1, II], [`原点の周りに π だけ回転した点`, [-1, 0], 180, 1, MINUS + '1'],
      [`原点の周りに ${MINUS}${piH(F_(1, 2))} だけ回転した点`, [0, -1], -90, 1, MINUS + II],
      [`原点の周りに ${piH(F_(1, 4))} だけ回転し、原点からの距離を √2 倍した点`, [1, 1], 45, Math.SQRT2, `1 + ${II}`],
      [`原点の周りに ${piH(F_(3, 4))} だけ回転し、原点からの距離を √2 倍した点`, [-1, 1], 135, Math.SQRT2, `${MINUS}1 + ${II}`],
      [`原点の周りに ${MINUS}${piH(F_(1, 4))} だけ回転し、原点からの距離を √2 倍した点`, [1, -1], -45, Math.SQRT2, `1 ${MINUS} ${II}`]];
    const [desc, u, deg, sc, uh] = pick(ops), z = zF(nz(-5, 5), nz(-5, 5)), w = cmulF(z, zF(...u));
    const rot = sc === 1 ? `cos(${piH(piCoef(deg))}) + ${II} sin(${piH(piCoef(deg))})` : `√2{cos(${piH(piCoef(deg))}) + ${II} sin(${piH(piCoef(deg))})}`;
    return qMulti(`複素数平面上で、点 ${Z} = ${zHtml(z)} を${desc}を表す複素数を <i>a</i> + <i>b</i>${II} の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: w[0] }, { label: '<i>b</i>', answer: w[1] }],
      { idea: '点 z を原点の周りに θ 回転し、距離を r 倍した点は、z × r(cos θ + i sin θ)。', hint: `${Z} に ${rot} = ${uh} を掛けよう。`,
        steps: [`${rot} = ${uh}`, `(${zHtml(z)})(${uh}) = ${zHtml(w)}`],
        verify: ([a, b]) => cnear(cDivN([a.toNumber(), b.toNumber()], zNum(z)), cPolN(sc, deg), 1e-9) });
  });

// ---------------- T5-1-3 ド・モアブルの定理 ----------------
/** (√2)^n・2^n の値の HTML */
function powRH(n, use45) {
  const e = Math.abs(n); let t;
  if (!use45) t = String(2 ** e); else { const w = 2 ** Math.floor(e / 2), odd = e % 2; t = (w === 1 && odd ? '' : String(w)) + (odd ? '√2' : ''); }
  return n < 0 ? fracHTML(1, t) : t;
}
/** z^n = α の α（極形式で） */
function rootAlpha(noZero) {
  const n = pick([2, 3, 4]), r = n === 2 ? ri(1, 3) : ri(1, 2), R = r ** n;
  const phis = (R % 2 === 0 ? [0, 90, 180, 270, 60, 120, 240, 300] : [0, 90, 180, 270]).filter(p => !noZero || p !== 0), phi = pick(phis);
  const c = Math.cos(d2r(phi)), s = Math.sin(d2r(phi));
  const html = phi % 90 === 0 ? cH(Math.round(R * c), Math.round(R * s)) : zsH([sg0(c) * R / 2, 1], [sg0(s) * R / 2, 3]);
  return { n, r, R, phi, html, v: cPolN(R, phi) };
}
/** θ の並び（Fr：π の係数）の HTML */
const thH = ths => ths.slice().sort((p, q) => p.toNumber() - q.toNumber()).map(piH).join('，');
gen('T5-1-3',
  () => {   // (a + bi)^n
    const use45 = Math.random() < 0.55, d = pick(use45 ? [45, 135, 225, 315] : [30, 60, 120, 150, 210, 240, 300, 330]), b0 = polPick(d, 1);
    const ns = (use45 ? [2, 3, 4, 5, 6, 7, 8, -2, -3, -4] : [3, 6, -3]).filter(n => (n * d) % 90 === 0); if (!ns.length) return null;
    const n = pick(ns), rv = use45 ? Math.SQRT2 : 2, Rn = rv ** n, den = 2 ** Math.abs(n), val = cPolN(Rn, n * d);
    const ans = val.map(x => F_(Math.round(x * den), den)), bh = zsH(b0.a, b0.b), rh = use45 ? '√2' : '2';
    const nd = md(n * d), rq = use45 ? '(√2)' : '2';
    return qMulti(`次の計算をして、<i>a</i> + <i>b</i>${II} の形で表します。<i>a</i>，<i>b</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: ans[0] }, { label: '<i>b</i>', answer: ans[1] }],
      { expr: sup(`(${bh})`, nstr(n)), idea: 'ド・モアブルの定理：(cos θ + i sin θ)<sup><i>n</i></sup> = cos <i>n</i>θ + i sin <i>n</i>θ。まず極形式に直してから <i>n</i> 乗する。',
        hint: `${bh} = ${polH(rh, d)} と極形式に直そう。`,
        steps: [`${bh} = ${polH(rh, d)}`, `${sup(`(${bh})`, nstr(n))} = ${sup(rq, nstr(n))}{cos(${piH(piCoef(n * d))}) + ${II} sin(${piH(piCoef(n * d))})}`,
          `${sup(rq, nstr(n))} = ${powRH(n, use45)}，cos(${piC(nd)}) = ${trigH(nd, 'cos')}，sin(${piC(nd)}) = ${trigH(nd, 'sin')}`,
          `= ${cH(...ans)}`],
        verify: ([a, b]) => cnear([a.toNumber(), b.toNumber()], cPowN([sqV(b0.a), sqV(b0.b)], n), 1e-9) });
  },
  () => {   // z^n = α の解（4択）
    const A = rootAlpha(false), { n, r, R, phi } = A;
    const mk = (rr, ths) => { const rh = String(rr); const html = `${Z} = ${rh === '1' ? '' : rh}(cos θ + ${II} sin θ)，θ = ${thH(ths)}`.replace(`${Z} = (cos θ + ${II} sin θ)`, `${Z} = cos θ + ${II} sin θ`); return { html, key: 'R' + html, rv: rr, ths }; };
    const ks = [...Array(n).keys()];
    const right = mk(r, ks.map(k => F_(phi + 360 * k, 180 * n)));
    const wr = [mk(R === r ? r + 1 : R, right.ths), mk(r, ks.map(k => F_(phi + 180 * k, 180 * n))), mk(r, ks.map(k => F_(md(phi + 360 * k / n * 1) * n, 180 * n))),
      mk(r, ks.map(k => F_(md(-phi) + 360 * k, 180 * n))), mk(2 * r, right.ths), mk(r, ks.map(k => F_(phi + 360 * k, 180 * n * 2)))];
    const ok = o => { const zs = o.ths.map(t => cPolN(o.rv, t.toNumber() * 180)); if (!zs.every(z => cnear(cPowN(z, n), A.v, 1e-7))) return false; return zs.every((z, i) => zs.every((w, j) => i === j || !cnear(z, w, 1e-6))) && zs.length === n; };
    return qChoice(`方程式 ${sup(Z, n)} = ${A.html} を解きなさい。（0 ≦ θ &lt; 2π）`, right, shuffle(wr.filter(o => !ok(o))),
      { idea: `${Z} = <i>r</i>(cos θ + ${II} sin θ) とおき、両辺を極形式で比べる。<i>r</i><sup>${n}</sup> = ${R}、${n}θ = ${piC(phi)} + 2<i>k</i>π。解は ${n} 個。`,
        hint: `${A.html} = ${polH(String(R), phi)} と極形式に直し、${Z} = <i>r</i>(cos θ + ${II} sin θ) とおこう。`,
        steps: [`${A.html} = ${polH(String(R), phi)}`, `<i>r</i><sup>${n}</sup> = ${R} より <i>r</i> = ${r}`, `${n}θ = ${phi === 0 ? '' : piC(phi) + ' + '}2<i>k</i>π より θ = ${phi === 0 ? '' : piH(F_(phi, 180 * n)) + ' + '}${fracHTML('2<i>k</i>π', n)}（<i>k</i> = 0, …, ${n - 1}）`, right.html],
        verifyOpt: ok });
  },
  () => {   // z^n = α：r といちばん小さい偏角
    const A = rootAlpha(true), { n, r, R, phi } = A, t0 = F_(phi, 180 * n);
    return qMulti(`方程式 ${sup(Z, n)} = ${A.html} の解を ${Z} = <i>r</i>(cos θ + ${II} sin θ)（<i>r</i> &gt; 0，0 ≦ θ &lt; 2π）と表します。<i>r</i> と、θ のうちいちばん小さい値を求めなさい。`,
      [{ label: '<i>r</i>', answer: F_(r) }, { label: 'いちばん小さい θ', answer: t0, post: 'π' }],
      { idea: `ド・モアブルの定理で ${sup(Z, n)} = <i>r</i><sup>${n}</sup>(cos ${n}θ + ${II} sin ${n}θ)。絶対値と偏角を比べる。`,
        hint: `${A.html} の絶対値は ${R}、偏角は ${piC(phi)}。`,
        steps: [`<i>r</i><sup>${n}</sup> = ${R} より <i>r</i> = ${r}`, `${n}θ = ${piC(phi)} + 2<i>k</i>π（<i>k</i> は整数）`, `<i>k</i> = 0 のとき θ = ${piH(t0)}（いちばん小さい）`],
        verify: ([rr, t]) => { const tv = t.toNumber(); return rr.toNumber() > 0 && tv >= 0 && tv < 2 / n - 1e-12 && cnear(cPowN(cPolN(rr.toNumber(), tv * 180), n), A.v, 1e-8); } });
  },
  () => {   // z^n が実数・純虚数になる最小の n
    const deg = pick([15, 18, 20, 30, 36, 40, 45, 72, 75, 105, 135, 150, 165]), kind = Math.random() < 0.5 ? 'real' : 'imag';
    let n0 = 0; for (let n = 1; n <= 40; n++) if ((n * deg) % 180 === (kind === 'real' ? 0 : 90)) { n0 = n; break; }
    if (n0 < 2) return null;
    const th = piCoef(deg);
    return qNum(`${Z} = cos ${piH(th)} + ${II} sin ${piH(th)} のとき、${sup(Z, '<i>n</i>')} が${kind === 'real' ? '実数' : '純虚数'}になる最小の自然数 <i>n</i> を求めなさい。`, F_(n0),
      { pre: '<i>n</i> =', idea: `ド・モアブルの定理で ${sup(Z, '<i>n</i>')} = cos <i>n</i>θ + ${II} sin <i>n</i>θ。${kind === 'real' ? '実数 ⇔ sin <i>n</i>θ = 0 ⇔ <i>n</i>θ が π の整数倍' : '純虚数 ⇔ cos <i>n</i>θ = 0 ⇔ <i>n</i>θ が π/2 + (π の整数倍)'}。`,
        hint: `${sup(Z, '<i>n</i>')} = cos ${fracHTML(`${th.n === 1 ? '' : th.n}<i>n</i>π`, th.d)} + ${II} sin ${fracHTML(`${th.n === 1 ? '' : th.n}<i>n</i>π`, th.d)}。<i>n</i> = 1, 2, 3, … と調べよう。`,
        steps: [`${sup(Z, '<i>n</i>')} = cos ${fracHTML(`${th.n === 1 ? '' : th.n}<i>n</i>π`, th.d)} + ${II} sin ${fracHTML(`${th.n === 1 ? '' : th.n}<i>n</i>π`, th.d)}`,
          kind === 'real' ? `${fracHTML(`${th.n === 1 ? '' : th.n}<i>n</i>`, th.d)} が整数になる最小の <i>n</i>` : `${fracHTML(`${th.n === 1 ? '' : th.n}<i>n</i>`, th.d)} = ${fracHTML(1, 2)} + (整数) になる最小の <i>n</i>`, `<i>n</i> = ${n0}（${n0}θ = ${piC(n0 * deg)}）`],
        verify: v => { if (!v.isInt() || v.n < 1 || v.n > 100) return false; const z = cPolN(1, deg); let w = [1, 0]; for (let k = 1; k <= v.n; k++) { w = cM(w, z); const hit = kind === 'real' ? Math.abs(w[1]) < 1e-9 : Math.abs(w[0]) < 1e-9; if (k < v.n && hit) return false; if (k === v.n) return hit; } return false; } });
  });

// ---------------- T5-1-4 複素数と図形 ----------------
const TRI_W = [   // (γ − α)/(β − α) = w と三角形の形
  { h: II, v: [0, 1] }, { h: MINUS + II, v: [0, -1] }, { h: fracHTML(`1 + √3${II}`, 2), v: [0.5, Math.sqrt(3) / 2] }, { h: fracHTML(`1 ${MINUS} √3${II}`, 2), v: [0.5, -Math.sqrt(3) / 2] },
  { h: `1 + ${II}`, v: [1, 1] }, { h: `1 ${MINUS} ${II}`, v: [1, -1] }, { h: fracHTML(`1 + ${II}`, 2), v: [0.5, 0.5] }, { h: fracHTML(`1 ${MINUS} ${II}`, 2), v: [0.5, -0.5] },
  { h: '2' + II, v: [0, 2] }, { h: MINUS + '3' + II, v: [0, -3] }, { h: fracHTML(II, 2), v: [0, 0.5] }, { h: fracHTML(`${MINUS}1 + √3${II}`, 2), v: [-0.5, Math.sqrt(3) / 2] }, { h: fracHTML(`${MINUS}1 ${MINUS} √3${II}`, 2), v: [-0.5, -Math.sqrt(3) / 2] }];
const triInfo = (A, B, C) => { const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), ang = (o, p, q) => { const u = [p[0] - o[0], p[1] - o[1]], w = [q[0] - o[0], q[1] - o[1]]; return Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
  return { a: d(B, C), b: d(C, A), c: d(A, B), A: ang(A, B, C), B: ang(B, C, A), C: ang(C, A, B) }; };
const eqv = (x, y) => Math.abs(x - y) < 1e-7 * Math.max(1, Math.abs(y));
const TRI_K = [
  ['正三角形', t => eqv(t.a, t.b) && eqv(t.b, t.c)],
  ['∠A = 90° の直角二等辺三角形', t => eqv(t.A, 90) && eqv(t.b, t.c)],
  ['∠B = 90° の直角二等辺三角形', t => eqv(t.B, 90) && eqv(t.a, t.c)],
  ['∠C = 90° の直角二等辺三角形', t => eqv(t.C, 90) && eqv(t.a, t.b)],
  ['∠A = 90° の直角三角形（二等辺三角形ではない）', t => eqv(t.A, 90) && !eqv(t.b, t.c)],
  ['∠A = 120° の二等辺三角形', t => eqv(t.A, 120) && eqv(t.b, t.c)]];
gen('T5-1-4',
  () => {   // 内分点・外分点
    const a1 = ri(-5, 5), b1 = ri(-5, 5), a2 = ri(-5, 5), b2 = ri(-5, 5); if (a1 === a2 && b1 === b2) return null;
    if (!farPts([[a1, b1], [a2, b2]], 1.5)) return null;
    let m = ri(1, 4), n = ri(1, 4); if (gcd(m, n) !== 1) return null;
    const ext = Math.random() < 0.4; if (ext && m === n) return null;
    const s = ext ? -1 : 1, den = ext ? m - n : m + n;
    const P = [F_(s * n * a1 + m * a2, den), F_(s * n * b1 + m * b2, den)];
    if (P.some(v => v.d > 6)) return null;
    const F = cplane([['A', a1, b1], ['B', a2, b2]]); F.seg('A', 'B');
    return qMulti(`複素数平面上の2点 A(α)，B(β) を結ぶ線分 AB を ${m} : ${n} に${ext ? '外' : '内'}分する点を P(${Z}) とします。α = ${cH(a1, b1)}，β = ${cH(a2, b2)} のとき、${Z} = <i>a</i> + <i>b</i>${II} の <i>a</i>，<i>b</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: P[0] }, { label: '<i>b</i>', answer: P[1] }],
      { fig: F.done(), idea: ext ? '<i>m</i> : <i>n</i> に外分する点は (−<i>n</i>α + <i>m</i>β)/(<i>m</i> − <i>n</i>)。' : '<i>m</i> : <i>n</i> に内分する点は (<i>n</i>α + <i>m</i>β)/(<i>m</i> + <i>n</i>)。',
        hint: ext ? `${Z} = ${fracHTML(`${MINUS}${n === 1 ? '' : n}α + ${m === 1 ? '' : m}β`, `${m} ${MINUS} ${n}`)} に代入しよう。` : `${Z} = ${fracHTML(`${n === 1 ? '' : n}α + ${m === 1 ? '' : m}β`, `${m} + ${n}`)} に代入しよう。`,
        steps: (() => { let ca = s * n, cb = m, dd = den; if (dd < 0) { ca = -ca; cb = -cb; dd = -dd; }
          const num = `${cpre(ca)}(${cH(a1, b1)}) ${cb < 0 ? MINUS : '+'} ${Math.abs(cb) === 1 ? '' : Math.abs(cb)}(${cH(a2, b2)})`, nh = cH(ca * a1 + cb * a2, ca * b1 + cb * b2);
          return dd === 1 ? [`${Z} = ${num}`, `= ${cH(...P)}`] : [`${Z} = ${fracHTML(num, dd)}`, `= ${fracHTML(nh, dd)} = ${cH(...P)}`]; })(),
        verify: ([a, b]) => { const p = [a.toNumber(), b.toNumber()], PA = Math.hypot(p[0] - a1, p[1] - b1), PB = Math.hypot(p[0] - a2, p[1] - b2), AB = Math.hypot(a1 - a2, b1 - b2);
          return nr(PA * n, PB * m, 1e-9) && (ext ? nr(Math.abs(PA - PB), AB, 1e-9) : nr(PA + PB, AB, 1e-9)); } });
  },
  () => {   // 円 |z − α| = r など
    const kind = pick([0, 0, 1, 2]); let eq, cx, cy, R, test, steps;
    if (kind === 0) {
      const a = ri(-5, 5), b = ri(-5, 5), r = ri(1, 6); if (a === 0 && b === 0) return null;
      cx = F_(a); cy = F_(b); R = F_(r); eq = `|${zMinusH(a, b)}| = ${r}`; test = p => nr(Math.hypot(p[0] - a, p[1] - b), r, 1e-9);
      steps = [`|${Z} − α| = <i>r</i> は、点 α を中心とする半径 <i>r</i> の円`, `α = ${cH(a, b)}，<i>r</i> = ${r}`];
    } else if (kind === 1) {
      const k = pick([2, 3]), a = ri(-6, 6), b = ri(-6, 6), r = ri(1, 6); if (a === 0 && b === 0) return null;
      cx = F_(a, k); cy = F_(b, k); R = F_(r, k); eq = `|${zMinusH(a, b, k)}| = ${r}`; test = p => nr(Math.hypot(k * p[0] - a, k * p[1] - b), r, 1e-9);
      steps = [`両辺を ${k} で割る：|${zMinusH(cx, cy)}| = ${fh(R)}`, `中心 ${cH(cx, cy)}，半径 ${fh(R)} の円`];
    } else {
      const [dx, dy] = pick([[3, 0], [0, 3], [3, 4], [4, 3], [-3, 4], [4, -3], [6, 0], [0, -6], [-5, 0]]), b1 = ri(-3, 3), b2 = ri(-3, 3), a1 = b1 + dx, a2 = b2 + dy;
      cx = F_(4 * b1 - a1, 3); cy = F_(4 * b2 - a2, 3); R = F_(2 * Math.hypot(dx, dy), 3);
      eq = `|${zMinusH(a1, a2)}| = 2|${zMinusH(b1, b2)}|`; test = p => nr(Math.hypot(p[0] - a1, p[1] - a2), 2 * Math.hypot(p[0] - b1, p[1] - b2), 1e-9);
      steps = [`${Z} = <i>x</i> + <i>y</i>${II} とおき、両辺を2乗：|${zMinusH(a1, a2)}|<sup>2</sup> = 4|${zMinusH(b1, b2)}|<sup>2</sup>`, `整理すると (<i>x</i> − <i>p</i>)<sup>2</sup> + (<i>y</i> − <i>q</i>)<sup>2</sup> = <i>r</i><sup>2</sup> の形`, `中心 ${cH(cx, cy)}，半径 ${fh(R)}`];
    }
    if ([cx, cy, R].some(v => v.d > 6)) return null;
    return qMulti(`複素数平面上で、等式 ${eq} を満たす点 ${Z} 全体は円になります。円の中心を表す複素数を <i>a</i> + <i>b</i>${II} とするときの <i>a</i>，<i>b</i> と、円の半径を求めなさい。`,
      [{ label: '中心の <i>a</i>', answer: cx }, { label: '中心の <i>b</i>', answer: cy }, { label: '半径', answer: R }],
      { idea: kind === 2 ? '|z − α| = k|z − β|（k ≠ 1）は円（アポロニウスの円）。z = x + yi とおいて計算する。' : '|z − α| = r は、点 α からの距離が r の点の集まり → 中心 α，半径 r の円。',
        hint: kind === 1 ? '左の絶対値の中を z の係数でくくり、|kz − α| = k|z − α/k| とする。' : kind === 2 ? `${Z} = <i>x</i> + <i>y</i>${II} とおいて、両辺を2乗しよう。` : `|${Z} − α| の形に直して、α を読みとろう。`,
        steps,
        verify: ([a, b, r]) => r.toNumber() > 0 && [0.4, 1.9, 4.2].every(t => test([a.toNumber() + r.toNumber() * Math.cos(t), b.toNumber() + r.toNumber() * Math.sin(t)])) });
  },
  () => {   // |z − α| = |z − β|：垂直二等分線
    const a1 = ri(-4, 4), b1 = ri(-4, 4), a2 = ri(-4, 4), b2 = ri(-4, 4); if (b1 === b2) return null;
    if (!farPts([[a1, b1], [a2, b2]], 1.5)) return null;
    const m = F_(-(a2 - a1), b2 - b1), mx = F_(a1 + a2, 2), my = F_(b1 + b2, 2), c = my.sub(m.mul(mx));
    if (m.d > 6 || c.d > 12) return null;
    const F = cplane([['A', a1, b1], ['B', a2, b2]]); F.seg('A', 'B');
    return qMulti(`複素数平面上で、等式 |${zMinusH(a1, b1)}| = |${zMinusH(a2, b2)}| を満たす点 ${Z} 全体は直線になります。${Z} = <i>x</i> + <i>y</i>${II} として、この直線の方程式を <i>y</i> = <i>m</i><i>x</i> + <i>c</i> の形で表すとき、<i>m</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>m</i>', answer: m }, { label: '<i>c</i>', answer: c }],
      { fig: F.done(), idea: '|z − α| = |z − β| は、2点 A(α)，B(β) から等しい距離にある点 → 線分 AB の垂直二等分線。', hint: `A(${cH(a1, b1)})，B(${cH(a2, b2)}) の中点を通り、AB に垂直な直線を求めよう。`,
        steps: [`AB の中点：(${fh(mx)}, ${fh(my)})`, a2 === a1 ? 'AB は虚軸に平行 → 垂直二等分線は実軸に平行（傾き 0）' : `AB の傾き ${fh(F_(b2 - b1, a2 - a1))} → 垂直な直線の傾きは ${fh(m)}`, `<i>y</i> = ${lcH([[m, X], [c, '']])}`],
        verify: ([mm, cc]) => [0, 1.7, -2.3].every(x => { const y = mm.toNumber() * x + cc.toNumber(); return nr(Math.hypot(x - a1, y - b1), Math.hypot(x - a2, y - b2), 1e-9); }) });
  },
  () => {   // ∠BAC
    const A = [ri(-3, 3), ri(-3, 3)], u = [nz(-3, 3), ri(-3, 3)], wv = pick([[0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [0, 2], [0, -2], [2, 2], [-2, 2]]);
    const v = [u[0] * wv[0] - u[1] * wv[1], u[0] * wv[1] + u[1] * wv[0]], B = [A[0] + u[0], A[1] + u[1]], C = [A[0] + v[0], A[1] + v[1]];
    if (!farPts([A, B, C], 1.5) || [B, C].some(p => Math.abs(p[0]) > 7 || Math.abs(p[1]) > 7)) return null;
    const ang = Math.abs(Math.round(Math.atan2(wv[1], wv[0]) * 180 / Math.PI)), wh = cH(...wv);
    const F = cplane([['A', ...A], ['B', ...B], ['C', ...C]]); F.seg('A', 'B').seg('A', 'C').ang('B', 'A', 'C', '');
    return qNum(`複素数平面上の3点 A(α)，B(β)，C(γ) について、∠BAC を求めなさい（0 ≦ ∠BAC ≦ π）。ただし α = ${cH(...A)}，β = ${cH(...B)}，γ = ${cH(...C)} です。`, piCoef(ang),
      { post: 'π', fig: F.done(), idea: '(γ − α)/(β − α) の偏角が、AB から AC へ回る角。その大きさが ∠BAC。', hint: `${fracHTML('γ − α', 'β − α')} を計算して、極形式に直そう。`,
        steps: [`${fracHTML('γ − α', 'β − α')} = ${fracHTML(cH(...v), cH(...u))} = ${wh}`, `${wh} の偏角は ${piH(F_(Math.round(Math.atan2(wv[1], wv[0]) * 180 / Math.PI), 180))}`, `∠BAC = ${piC(ang)}`],
        verify: t => { const dot = u[0] * v[0] + u[1] * v[1]; return nr(t.toNumber() * Math.PI, Math.acos(dot / Math.hypot(...u) / Math.hypot(...v)), 1e-9); } });
  },
  () => {   // 三角形の形
    const W = pick(TRI_W), A0 = [0.7, -1.3], B0 = [2.1, 0.4], sameK = (o, wv) => { const C0 = [A0[0] + (B0[0] - A0[0]) * wv[0] - (B0[1] - A0[1]) * wv[1], A0[1] + (B0[0] - A0[0]) * wv[1] + (B0[1] - A0[1]) * wv[0]]; return o.p(triInfo(A0, B0, C0)); };
    const opts = TRI_K.map(([h, p]) => ({ html: h, key: 'K' + h, p }));
    const right = opts.find(o => sameK(o, W.v)); if (!right) return null;
    const ab = Math.hypot(...W.v), argd = Math.round(Math.atan2(W.v[1], W.v[0]) * 180 / Math.PI);
    return qChoice(`異なる3点 A(α)，B(β)，C(γ) について、次の等式が成り立つとき、△ABC はどんな三角形ですか。`, right, shuffle(opts.filter(o => !sameK(o, W.v))),
      { expr: `${fracHTML('γ − α', 'β − α')} = ${W.h}`, idea: '(γ − α)/(β − α) の絶対値は AC/AB、偏角は ∠BAC（向きつき）。この2つから形が分かる。',
        hint: `${W.h} を極形式で表して、AC : AB と ∠BAC を読みとろう。`,
        steps: [`${W.h} の絶対値は ${ab === 1 ? '1' : Math.abs(ab - Math.SQRT2) < 1e-9 ? '√2' : Math.abs(ab - Math.SQRT1_2) < 1e-9 ? fracHTML('√2', 2) : fh(F_(Math.round(ab * 2), 2))}、偏角は ${piH(F_(argd, 180))}`,
          `AC/AB = ${ab === 1 ? '1' : Math.abs(ab - Math.SQRT2) < 1e-9 ? '√2' : Math.abs(ab - Math.SQRT1_2) < 1e-9 ? fracHTML('√2', 2) : fh(F_(Math.round(ab * 2), 2))}，∠BAC = ${piC(Math.abs(argd))}`, `△ABC は${right.html}`],
        verifyOpt: o => sameK(o, W.v) });
  });
// 型は4つまで：円（|z − α| = r など）と垂直二等分線（|z − α| = |z − β|）は1つの型にまとめる（どちらかを半々で出す）
{ const g = SEC['T5-1-4'].gens; SEC['T5-1-4'].gens = [g[0], () => (Math.random() < 0.5 ? g[1] : g[2])(), g[3], g[4]]; }
}

// ======== 体系数学5 第2章 式と曲線（T5-2-1〜T5-2-8） ========
// 自分で決めたこと：
//  ・焦点・頂点・中心などの座標は、1つずつ数を入れる（「焦点の x 座標（正のほう）」など）。√ が残るものは係数だけ（post に √m）。
//  ・方程式を答える問題は「x²/A + y²/B = 1 の A，B」「y = ax² + bx + c の a，b，c」のように、形を決めて係数を入れる。
//  ・平行移動（T5-2-4）は、展開した一般形 Ax² + By² + Cx + Dy + E = 0 から中心・焦点・頂点・漸近線の傾きを求める。
//  ・２次曲線と直線（T5-2-5）：共有点の個数（判別式）、曲線上の点での接線（y = mx + c の m，c）、弦の中点。
//    接線は px² ± qy² = r の形で出す（公式 x₁x/a² ± y₁y/b² = 1 と同じ：p x₁x ± q y₁y = r）。
//  ・離心率（T5-2-6）は、だ円・双曲線で値がきれいになるもの（c が整数）だけ。分類は「F からのきょりと直線からのきょりの比」の4択。
//  ・媒介変数（T5-2-7）：だ円・円・双曲線（1/cos θ, tan θ）の媒介変数表示から方程式、放物線の媒介変数の消去、サイクロイドの点（x は pπ + q の形）。
//  ・極座標（T5-2-8）：直交座標⇔極座標、極方程式 r = 2a cos θ + 2b sin θ（円）、r cos(θ − α) = d（直線、4択）。
//  ・図は axesFig で、問題の数値どおりに曲線をかく（放物線・だ円・双曲線・サイクロイド・極座標の点）。焦点などの答えの点はかかない。
{
const Y = '<i>y</i>', X2 = `${X}<sup>2</sup>`, Y2 = `${Y}<sup>2</sup>`;
/** (x − c)² の HTML（c = 0 なら x²） */
const sqT = (v, c) => { c = toFr(c); return c.n === 0 ? `<i>${v}</i><sup>2</sup>` : `(${P.lin(1, c.neg(), v).html()})<sup>2</sup>`; };
const ovr = (top, den) => { if (typeof den === 'string') return fracHTML(top, den); den = toFr(den); return den.eq(F_(1)) ? top : fracHTML(top, fh(den)); };
/** x²/A ± y²/B = rhs（中心 (cx, cy)） */
const conicH = (A, B, s, rhs = 1, cx = 0, cy = 0) => `${ovr(sqT('x', cx), A)} ${s > 0 ? '+' : MINUS} ${ovr(sqT('y', cy), B)} = ${nstr(rhs)}`;
/** Ax² + By² + Cx + Dy + E = 0 */
const genH = ([A, B, C, D, E]) => lcH([[A, X2], [B, Y2], [C, X], [D, Y], [E, '']]) + ' = 0';
const pqrH = (p, q, r) => `${lcH([[p, X2], [q, Y2]])} = ${nstr(r)}`;
const gcdAll = a => a.reduce((g, v) => gcd(g, v), 0) || 1;
const rq = (a, b, c) => { const D = b * b - 4 * a * c; if (D < 0) return []; const s = Math.sqrt(D); return [(-b + s) / (2 * a), (-b - s) / (2 * a)]; };
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const TP = 2 * Math.PI;
const dv = (t, n) => n === 1 ? t : fracHTML(t, n);
/** だ円の図 */
function ellFig(a, b, cx = 0, cy = 0, aria = 'だ円') {
  const F = axesFig({ x0: cx - a - 0.6, x1: cx + a + 0.6, y0: cy - b - 0.6, y1: cy + b + 0.6, aria });
  F.curve(t => cx + a * Math.cos(t), t => cy + b * Math.sin(t), 0, TP, undefined, 96);
  return F;
}
/** 双曲線の図（s = 1：x²/a² − y²/b² = 1、s = −1：= −1）。漸近線は点線 */
function hypFig(a, b, s, asym = true) {
  const k = 2.2, T = Math.acosh(k), W = s > 0 ? k * a : a * Math.sinh(T), H = s > 0 ? b * Math.sinh(T) : k * b;
  const F = axesFig({ x0: -W, x1: W, y0: -H, y1: H, aria: '双曲線' });
  if (s > 0) { F.curve(t => a * Math.cosh(t), t => b * Math.sinh(t), -T, T, undefined, 80); F.curve(t => -a * Math.cosh(t), t => b * Math.sinh(t), -T, T, undefined, 80); }
  else { F.curve(t => a * Math.sinh(t), t => b * Math.cosh(t), -T, T, undefined, 80); F.curve(t => a * Math.sinh(t), t => -b * Math.cosh(t), -T, T, undefined, 80); }
  if (asym) { F.fn(x => b / a * x, -W * 1.1, W * 1.1, 'dash', 40); F.fn(x => -b / a * x, -W * 1.1, W * 1.1, 'dash', 40); }
  return F;
}
/** 放物線 y² = kx（ax = 'y'）か x² = ky（ax = 'x'）の図 */
function parFig(k, ax, extra) {
  const Ym = Math.abs(k) / 2 + 1.5, Xm = Ym * Ym / k, p = k / 4;
  const box = ax === 'y' ? { x0: Math.min(0, Xm, -p), x1: Math.max(0, Xm, -p), y0: -Ym, y1: Ym } : { x0: -Ym, x1: Ym, y0: Math.min(0, Xm, -p), y1: Math.max(0, Xm, -p) };
  const F = axesFig(Object.assign(box, { aria: '放物線' }));
  if (ax === 'y') F.curve(t => t * t / k, t => t, -Ym, Ym, undefined, 80); else F.curve(t => t, t => t * t / k, -Ym, Ym, undefined, 80);
  return F;
}

// ---------------- T5-2-1 放物線 ----------------
gen('T5-2-1',
  () => {   // 焦点と準線
    const k = nz(-12, 12), ax = pick(['y', 'x']), p = F_(k, 4), v = ax === 'y' ? 'x' : 'y';
    if (Math.abs(k) < 2) return null;
    const eq = ax === 'y' ? `${Y2} = ${lcH([[k, X]])}` : `${X2} = ${lcH([[k, Y]])}`;
    return qMulti(`放物線 ${eq} の焦点の <i>${v}</i> 座標と、準線の方程式 <i>${v}</i> = <i>a</i> の <i>a</i> を求めなさい。`,
      [{ label: `焦点の <i>${v}</i> 座標`, answer: p }, { label: '準線の <i>a</i>', answer: p.neg() }],
      { fig: parFig(k, ax).done(), idea: `放物線 ${ax === 'y' ? `${Y2} = 4<i>p</i>${X}` : `${X2} = 4<i>p</i>${Y}`} の焦点は ${ax === 'y' ? '(<i>p</i>, 0)' : '(0, <i>p</i>)'}、準線は <i>${v}</i> = −<i>p</i>。`,
        hint: `${k} = 4<i>p</i> となる <i>p</i> を求めよう。`,
        steps: [`4<i>p</i> = ${nstr(k)} より <i>p</i> = ${fh(p)}`, `焦点 ${ax === 'y' ? `(${fh(p)}, 0)` : `(0, ${fh(p)})`}，準線 <i>${v}</i> = ${fh(p.neg())}`],
        verify: ([f, g]) => { const fv = f.toNumber(), gv = g.toNumber(); return [-3, 1, 2.5].every(t => { const P0 = [t * t / k, t], Q = ax === 'y' ? P0 : [P0[1], P0[0]]; const Fp = ax === 'y' ? [fv, 0] : [0, fv]; return nr(dist(Q, Fp), Math.abs((ax === 'y' ? Q[0] : Q[1]) - gv), 1e-9); }); } });
  },
  () => {   // 焦点と準線から方程式
    const p = pick([F_(1, 2), F_(1), F_(3, 2), F_(2), F_(3), F_(5, 2)]).mul(F_(sgn())), ax = pick(['y', 'x']), v = ax === 'y' ? 'x' : 'y', k = p.mul(F_(4));
    const F = parFig(k.toNumber(), ax), pv = p.toNumber(), Ym = Math.abs(k.toNumber()) / 2 + 1.5;
    if (ax === 'y') { F.pt('F', pv, 0, pv > 0 ? 300 : 240); F.P('_d1', -pv, -Ym, false).P('_d2', -pv, Ym, false).seg('_d1', '_d2', 'dash'); }
    else { F.pt('F', 0, pv, pv > 0 ? 30 : 330); F.P('_d1', -Ym, -pv, false).P('_d2', Ym, -pv, false).seg('_d1', '_d2', 'dash'); }
    const fp = ax === 'y' ? `(${fh(p)}, 0)` : `(0, ${fh(p)})`;
    return qNum(`焦点が F${fp}、準線が直線 <i>${v}</i> = ${fh(p.neg())} の放物線の方程式を求めなさい。`, k,
      { pre: ax === 'y' ? `${Y2} =` : `${X2} =`, post: ax === 'y' ? X : Y, fig: F.done(),
        idea: '放物線は「焦点からの距離 = 準線からの距離」となる点の集まり。焦点 (p, 0)・準線 x = −p なら y² = 4px。',
        hint: `点 P(${X}, ${Y}) で、PF = (準線までの距離) の式を2乗して整理しよう。`,
        steps: [ax === 'y' ? `√{(${X} ${p.isNeg() ? '+' : MINUS} ${fh(p.abs())})<sup>2</sup> + ${Y2}} = |${X} ${p.isNeg() ? MINUS : '+'} ${fh(p.abs())}|` : `√{${X2} + (${Y} ${p.isNeg() ? '+' : MINUS} ${fh(p.abs())})<sup>2</sup>} = |${Y} ${p.isNeg() ? MINUS : '+'} ${fh(p.abs())}|`,
          `両辺を2乗して整理：${ax === 'y' ? `${Y2} = ${lcH([[k, X]])}` : `${X2} = ${lcH([[k, Y]])}`}`],
        verify: c => { const cv = c.toNumber(); if (cv === 0) return false; return [-2, 1, 3.5].every(t => { const P0 = ax === 'y' ? [t * t / cv, t] : [t, t * t / cv]; const Fp = ax === 'y' ? [pv, 0] : [0, pv]; return nr(dist(P0, Fp), Math.abs((ax === 'y' ? P0[0] : P0[1]) + pv), 1e-9); }); } });
  },
  () => {   // 放物線上の点と焦点の距離
    const p = ri(1, 3) * sgn(), y0 = nz(-6, 6), k = 4 * p, x0 = F_(y0 * y0, k);
    const F = parFig(k, 'y'); F.pt('F', p, 0, p > 0 ? 300 : 240).pt('P', x0.toNumber(), y0).seg('P', 'F', 'hl');
    return qNum(`放物線 ${Y2} = ${lcH([[k, X]])} 上の点で、<i>y</i> 座標が ${nstr(y0)} の点を P とします。焦点を F とするとき、線分 PF の長さを求めなさい。`, x0.add(F_(p)).abs(),
      { fig: F.done(), idea: '放物線上の点では、焦点までの距離 = 準線までの距離。準線 x = −p までの距離は |x + p|。',
        hint: `まず P の <i>x</i> 座標を求めよう（${Y2} = ${k}${X} に <i>y</i> = ${nstr(y0)} を入れる）。`,
        steps: [`<i>p</i> = ${nstr(p)}：焦点 F(${nstr(p)}, 0)，準線 ${X} = ${nstr(-p)}`, `P の <i>x</i> 座標：${y0 * y0} = ${k}${X} より ${X} = ${fh(x0)}`, `PF = (準線までの距離) = |${fh(x0)} ${p > 0 ? '+' : MINUS} ${Math.abs(p)}| = ${fh(x0.add(F_(p)).abs())}`],
        verify: v => nr(v.toNumber(), Math.hypot(y0 * y0 / k - p, y0), 1e-9) });
  });

// ---------------- T5-2-2 楕円 ----------------
gen('T5-2-2',
  () => {   // 焦点・長軸・短軸
    const a = ri(2, 6), b = ri(1, 6); if (a === b) return null;
    const big = Math.max(a, b), sm = Math.min(a, b), xMaj = a > b, R = rootAns(big * big - sm * sm), v = xMaj ? 'x' : 'y';
    const L = a * a * b * b, form = Math.random() < 0.4;
    const eq = form ? pqrH(b * b, a * a, L) : conicH(a * a, b * b, 1);
    return qMulti(`だ円 ${eq} について、焦点の <i>${v}</i> 座標（正のほう）、長軸の長さ、短軸の長さを求めなさい。`,
      [{ label: `焦点の <i>${v}</i> 座標`, answer: R.coef, post: R.post }, { label: '長軸の長さ', answer: F_(2 * big) }, { label: '短軸の長さ', answer: F_(2 * sm) }],
      { fig: ellFig(a, b).done(), idea: `だ円 ${conicH('<i>a</i><sup>2</sup>', '<i>b</i><sup>2</sup>', 1)}（<i>a</i> &gt; <i>b</i> &gt; 0）の焦点は (±√(<i>a</i><sup>2</sup> − <i>b</i><sup>2</sup>), 0)、長軸 2<i>a</i>、短軸 2<i>b</i>。<i>b</i> &gt; <i>a</i> なら焦点は <i>y</i> 軸上。`,
        hint: (form ? `両辺を ${L} で割って ${conicH(a * a, b * b, 1)} の形にしよう。` : '') + `分母の大きいほうが長軸の向き。焦点は √(大きい分母 − 小さい分母)。`,
        steps: [form ? `両辺を ${L} で割る：${conicH(a * a, b * b, 1)}` : `<i>a</i> = ${a}，<i>b</i> = ${b}`, `${xMaj ? '<i>x</i>' : '<i>y</i>'} 軸方向が長い：焦点 ${xMaj ? `(±√(${big * big} − ${sm * sm}), 0)` : `(0, ±√(${big * big} − ${sm * sm}))`} = ${xMaj ? `(±${R.html}, 0)` : `(0, ±${R.html})`}`, `長軸 2 × ${big} = ${2 * big}，短軸 2 × ${sm} = ${2 * sm}`],
        verify: ([cc, Lg, Sh]) => { const c = cc.toNumber() * Math.sqrt(R.m), F1 = xMaj ? [c, 0] : [0, c], F2 = xMaj ? [-c, 0] : [0, -c];
          const okSum = [0.3, 1.4, 2.9, 4.4].every(t => { const P0 = [a * Math.cos(t), b * Math.sin(t)]; return nr(dist(P0, F1) + dist(P0, F2), Lg.toNumber(), 1e-9); });
          const h = Sh.toNumber() / 2, Q = xMaj ? [0, h] : [h, 0]; return okSum && h > 0 && nr(Q[0] * Q[0] / (a * a) + Q[1] * Q[1] / (b * b), 1, 1e-9); } });
  },
  () => {   // 焦点と距離の和から方程式
    const c = ri(1, 5), s = ri(c + 1, c + 3), xF = Math.random() < 0.6, A2 = s * s, B2 = s * s - c * c;
    const A = xF ? A2 : B2, B = xF ? B2 : A2;
    const F = ellFig(Math.sqrt(A), Math.sqrt(B)); if (xF) F.pt('F', c, 0, 270).pt('F′', -c, 0, 270); else F.pt('F', 0, c, 0).pt('F′', 0, -c, 0);
    return qMulti(`2点 F(${xF ? `${c}, 0` : `0, ${c}`})，F′(${xF ? `${MINUS}${c}, 0` : `0, ${MINUS}${c}`}) からの距離の和が ${2 * s} である点 P の軌跡は だ円です。その方程式を ${conicH('<i>A</i>', '<i>B</i>', 1)} と表すとき、<i>A</i>，<i>B</i> を求めなさい。`,
      [{ label: '<i>A</i>', answer: F_(A) }, { label: '<i>B</i>', answer: F_(B) }],
      { fig: F.done(), idea: `焦点が ${xF ? '(±c, 0)' : '(0, ±c)'}、距離の和が 2<i>a</i> のだ円は ${xF ? conicH('<i>a</i><sup>2</sup>', '<i>b</i><sup>2</sup>', 1) : conicH('<i>b</i><sup>2</sup>', '<i>a</i><sup>2</sup>', 1)}，<i>b</i><sup>2</sup> = <i>a</i><sup>2</sup> − <i>c</i><sup>2</sup>。`,
        hint: `距離の和 ${2 * s} = 2<i>a</i> から <i>a</i> を、<i>b</i><sup>2</sup> = <i>a</i><sup>2</sup> − <i>c</i><sup>2</sup> から <i>b</i><sup>2</sup> を求めよう。`,
        steps: [`2<i>a</i> = ${2 * s} より <i>a</i> = ${s}，<i>c</i> = ${c}`, `<i>b</i><sup>2</sup> = ${s * s} − ${c * c} = ${B2}`, conicH(A, B, 1)],
        verify: ([p, q]) => { const pv = p.toNumber(), qv = q.toNumber(); if (pv <= 0 || qv <= 0) return false; const F1 = xF ? [c, 0] : [0, c], F2 = xF ? [-c, 0] : [0, -c];
          return [0.2, 1.3, 2.6, 4.0].every(t => { const P0 = [Math.sqrt(pv) * Math.cos(t), Math.sqrt(qv) * Math.sin(t)]; return nr(dist(P0, F1) + dist(P0, F2), 2 * s, 1e-9); }); } });
  },
  () => {   // 円を縮小・拡大した曲線
    const a = ri(2, 6), k = pick([F_(1, 2), F_(1, 3), F_(2, 3), F_(3, 2), F_(2), F_(3)]), B = k.mul(k).mul(F_(a * a)), dir = pick(['y', 'x']);
    const A2 = F_(a * a), [A, Bq] = dir === 'y' ? [A2, B] : [B, A2];
    if (!A.isInt() || !Bq.isInt()) return null;
    return qMulti(`円 ${X2} + ${Y2} = ${a * a} を、${dir === 'y' ? '<i>x</i> 軸をもとにして <i>y</i> 軸方向' : '<i>y</i> 軸をもとにして <i>x</i> 軸方向'}に ${fh(k)} 倍した曲線の方程式を ${conicH('<i>A</i>', '<i>B</i>', 1)} と表すとき、<i>A</i>，<i>B</i> を求めなさい。`,
      [{ label: '<i>A</i>', answer: A }, { label: '<i>B</i>', answer: Bq }],
      { fig: ellFig(Math.sqrt(A.toNumber()), Math.sqrt(Bq.toNumber()), 0, 0, '円を縮小・拡大した だ円').done(),
        idea: `円上の点 (<i>s</i>, <i>t</i>) が点 (<i>x</i>, <i>y</i>) に移るとき、${dir === 'y' ? `<i>x</i> = <i>s</i>，<i>y</i> = ${fh(k)}<i>t</i>` : `<i>x</i> = ${fh(k)}<i>s</i>，<i>y</i> = <i>t</i>`}。<i>s</i>，<i>t</i> を消す。`,
        hint: `${dir === 'y' ? `<i>t</i> = ${fh(F_(1).div(k))}<i>y</i>` : `<i>s</i> = ${fh(F_(1).div(k))}<i>x</i>`} を <i>s</i><sup>2</sup> + <i>t</i><sup>2</sup> = ${a * a} に代入しよう。`,
        steps: [dir === 'y' ? `<i>s</i> = <i>x</i>，<i>t</i> = ${fh(F_(1).div(k))}<i>y</i>` : `<i>s</i> = ${fh(F_(1).div(k))}<i>x</i>，<i>t</i> = <i>y</i>`, `${conicH(A, Bq, 1)}`],
        verify: ([p, q]) => { const pv = p.toNumber(), qv = q.toNumber(), kv = k.toNumber(); if (pv <= 0 || qv <= 0) return false; return [0.5, 1.7, 3.3].every(t => { const P0 = dir === 'y' ? [a * Math.cos(t), kv * a * Math.sin(t)] : [kv * a * Math.cos(t), a * Math.sin(t)]; return nr(P0[0] ** 2 / pv + P0[1] ** 2 / qv, 1, 1e-9); }); } });
  });

// ---------------- T5-2-3 双曲線 ----------------
gen('T5-2-3',
  () => {   // 焦点と頂点
    const a = ri(1, 5), b = ri(1, 5), s = Math.random() < 0.65 ? 1 : -1, R = rootAns(a * a + b * b), v = s > 0 ? 'x' : 'y', vt = s > 0 ? a : b;
    return qMulti(`双曲線 ${conicH(a * a, b * b, -1, s)} について、焦点の <i>${v}</i> 座標（正のほう）と、頂点の <i>${v}</i> 座標（正のほう）を求めなさい。`,
      [{ label: `焦点の <i>${v}</i> 座標`, answer: R.coef, post: R.post }, { label: `頂点の <i>${v}</i> 座標`, answer: F_(vt) }],
      { fig: hypFig(a, b, s, false).done(), idea: `双曲線 ${conicH('<i>a</i><sup>2</sup>', '<i>b</i><sup>2</sup>', -1)} の焦点は (±√(<i>a</i><sup>2</sup> + <i>b</i><sup>2</sup>), 0)、頂点は (±<i>a</i>, 0)。右辺が −1 なら焦点・頂点は <i>y</i> 軸上（(0, ±√(<i>a</i><sup>2</sup> + <i>b</i><sup>2</sup>))，(0, ±<i>b</i>)）。`,
        hint: s > 0 ? '右辺が 1 なので、焦点・頂点は x 軸上。' : '右辺が −1 なので、焦点・頂点は y 軸上。',
        steps: [`焦点：√(${a * a} + ${b * b}) = ${R.html}`, `頂点：${s > 0 ? `<i>x</i> = ±${a}` : `<i>y</i> = ±${b}`}`],
        verify: ([cc, vv]) => { const c = cc.toNumber() * Math.sqrt(R.m), F1 = s > 0 ? [c, 0] : [0, c], F2 = s > 0 ? [-c, 0] : [0, -c];
          return [-1.2, 0.4, 1.5].every(t => { const P0 = s > 0 ? [a * Math.cosh(t), b * Math.sinh(t)] : [a * Math.sinh(t), b * Math.cosh(t)]; return nr(Math.abs(dist(P0, F1) - dist(P0, F2)), 2 * vv.toNumber(), 1e-9); }); } });
  },
  () => {   // 漸近線の傾き
    const a = ri(1, 6), b = ri(1, 6), s = Math.random() < 0.7 ? 1 : -1, form = Math.random() < 0.4;
    const eq = form ? `${lcH([[s * b * b, X2], [-s * a * a, Y2]])} = ${a * a * b * b}` : conicH(a * a, b * b, -1, s), slope = F_(b, a);
    return qNum(`双曲線 ${eq} の漸近線のうち、傾きが正のものの傾きを求めなさい。`, slope,
      { fig: hypFig(a, b, s).done(), idea: `双曲線 ${conicH('<i>a</i><sup>2</sup>', '<i>b</i><sup>2</sup>', -1)}（右辺が −1 でも同じ）の漸近線は <i>y</i> = ±${fracHTML('<i>b</i>', '<i>a</i>')}<i>x</i>。`,
        hint: (form ? `まず両辺を ${a * a * b * b} で割って標準形にしよう。` : '') + `右辺を 0 にした式 ${conicH(a * a, b * b, -1, 0)} を変形しよう。`,
        steps: [form ? `両辺を ${a * a * b * b} で割る：${conicH(a * a, b * b, -1, s)}` : `<i>a</i> = ${a}，<i>b</i> = ${b}`, `漸近線 <i>y</i> = ±${fh(slope)}<i>x</i>`],
        verify: m => { const x = 1e6 * a, y = b * Math.sqrt(x * x / (a * a) - s); return nr(m.toNumber(), y / x, 1e-7); } });
  },
  () => {   // 焦点と距離の差から方程式
    const s0 = ri(1, 4), c = ri(s0 + 1, s0 + 3), A = s0 * s0, B = c * c - s0 * s0;
    const F = hypFig(s0, Math.sqrt(B), 1, false); F.pt('F', c, 0, 270).pt('F′', -c, 0, 270);
    return qMulti(`2点 F(${c}, 0)，F′(${MINUS}${c}, 0) からの距離の差が ${2 * s0} である点 P の軌跡は双曲線です。その方程式を ${conicH('<i>A</i>', '<i>B</i>', -1)} と表すとき、<i>A</i>，<i>B</i> を求めなさい。`,
      [{ label: '<i>A</i>', answer: F_(A) }, { label: '<i>B</i>', answer: F_(B) }],
      { fig: F.done(), idea: `焦点 (±<i>c</i>, 0)、距離の差が 2<i>a</i> の双曲線は ${conicH('<i>a</i><sup>2</sup>', '<i>b</i><sup>2</sup>', -1)}，<i>b</i><sup>2</sup> = <i>c</i><sup>2</sup> − <i>a</i><sup>2</sup>。`,
        hint: `2<i>a</i> = ${2 * s0} から <i>a</i>、<i>b</i><sup>2</sup> = <i>c</i><sup>2</sup> − <i>a</i><sup>2</sup> から <i>b</i><sup>2</sup>。`,
        steps: [`2<i>a</i> = ${2 * s0} より <i>a</i> = ${s0}，<i>c</i> = ${c}`, `<i>b</i><sup>2</sup> = ${c * c} − ${s0 * s0} = ${B}`, conicH(A, B, -1)],
        verify: ([p, q]) => { const pv = p.toNumber(), qv = q.toNumber(); if (pv <= 0 || qv <= 0) return false; return [-1.1, 0.3, 1.6].every(t => { const P0 = [Math.sqrt(pv) * Math.cosh(t), Math.sqrt(qv) * Math.sinh(t)]; return nr(Math.abs(dist(P0, [c, 0]) - dist(P0, [-c, 0])), 2 * s0, 1e-9); }); } });
  });

// ---------------- T5-2-4 ２次曲線の平行移動 ----------------
/** 一般形の係数（gcd でわる） */
const redCo = cs => { const g = gcdAll(cs); const s = cs[0] < 0 ? -1 : 1; return cs.map(v => v / g * s); };
gen('T5-2-4',
  () => {   // だ円：中心と焦点
    const a = ri(2, 4), c = ri(1, a - 1), b2 = a * a - c * c, p = ri(-4, 4), q = ri(-4, 4), xMaj = Math.random() < 0.6;
    if (p === 0 && q === 0) return null;
    const Ax = xMaj ? b2 : a * a, Ay = xMaj ? a * a : b2, co = redCo([Ax, Ay, -2 * Ax * p, -2 * Ay * q, Ax * p * p + Ay * q * q - a * a * b2]), v = xMaj ? 'x' : 'y';
    const ctr = xMaj ? p : q, sx = xMaj ? a : Math.sqrt(b2);
    return qMulti(`方程式 ${genH(co)} が表すだ円の中心の座標と、2つの焦点の <i>${v}</i> 座標を求めなさい。`,
      [{ label: '中心の <i>x</i> 座標', answer: F_(p) }, { label: '中心の <i>y</i> 座標', answer: F_(q) }, { label: `焦点の <i>${v}</i> 座標（小さいほう）`, answer: F_(ctr - c) }, { label: `焦点の <i>${v}</i> 座標（大きいほう）`, answer: F_(ctr + c) }],
      { idea: '<i>x</i>，<i>y</i> それぞれで平方完成し、(x − p)²/A + (y − q)²/B = 1 の形にする。だ円 x²/A + y²/B = 1 を (p, q) だけ平行移動したもの。',
        hint: `${X} の項と ${Y} の項をまとめて平方完成しよう。`,
        steps: [`${conicH(xMaj ? a * a : b2, xMaj ? b2 : a * a, 1, 1, p, q)}`, `中心 (${nstr(p)}, ${nstr(q)})：${conicH(xMaj ? a * a : b2, xMaj ? b2 : a * a, 1)} を平行移動したもの`, `もとのだ円の焦点は ${xMaj ? `(±√(${a * a} − ${b2}), 0) = (±${c}, 0)` : `(0, ±√(${a * a} − ${b2})) = (0, ±${c})`} → ${v} 座標は ${nstr(ctr)} ± ${c}`],
        verify: ([u, w, f1, f2]) => { const [A, B, C, D, E] = co; if (!F_(2 * A).mul(u).add(F_(C)).eq(F_(0)) || !F_(2 * B).mul(w).add(F_(D)).eq(F_(0))) return false;
          const uv = u.toNumber(), wv = w.toNumber(), g1 = f1.toNumber(), g2 = f2.toNumber(); if (!(g1 < g2)) return false;
          const F1 = xMaj ? [g1, wv] : [uv, g1], F2 = xMaj ? [g2, wv] : [uv, g2], sums = [];
          for (const t of [0.2, -0.55, 0.8]) { const x = uv + t * sx; for (const y of rq(B, D, A * x * x + C * x + E)) sums.push(dist([x, y], F1) + dist([x, y], F2)); }
          return sums.length >= 4 && sums.every(d => nr(d, sums[0], 1e-9)); } });
  },
  () => {   // 放物線：頂点と焦点
    const p = ri(1, 3) * sgn(), h = ri(-4, 4), q = ri(-4, 4), yT = Math.random() < 0.6;
    // yT：(y − q)² = 4p(x − h)、そうでなければ (x − h)² = 4p(y − q)
    const co = yT ? [0, 1, -4 * p, -2 * q, q * q + 4 * p * h] : [1, 0, -2 * h, -4 * p, h * h + 4 * p * q];
    const v = yT ? 'x' : 'y', fAns = yT ? h + p : q + p;
    return qMulti(`方程式 ${genH(co)} が表す放物線の頂点の座標と、焦点の <i>${v}</i> 座標を求めなさい。`,
      [{ label: '頂点の <i>x</i> 座標', answer: F_(h) }, { label: '頂点の <i>y</i> 座標', answer: F_(q) }, { label: `焦点の <i>${v}</i> 座標`, answer: F_(fAns) }],
      { idea: `平方完成して ${yT ? '(y − q)² = 4p(x − h)' : '(x − h)² = 4p(y − q)'} の形にする。${yT ? 'y² = 4px' : 'x² = 4py'} を (h, q) だけ平行移動したもの。`,
        hint: `${yT ? Y : X} の項を平方完成して、残りを右辺に移そう。`,
        steps: [yT ? `${sqT('y', q)} = ${lcH([[4 * p, h === 0 ? X : `(${P.lin(1, -h, 'x').html()})`]])}` : `${sqT('x', h)} = ${lcH([[4 * p, q === 0 ? Y : `(${P.lin(1, -q, 'y').html()})`]])}`,
          `頂点 (${nstr(h)}, ${nstr(q)})，4<i>p</i> = ${nstr(4 * p)} より <i>p</i> = ${nstr(p)}`, `焦点：${yT ? `(${nstr(h)} ${p > 0 ? '+' : MINUS} ${Math.abs(p)}, ${nstr(q)}) = (${nstr(fAns)}, ${nstr(q)})` : `(${h}, ${q} ${p > 0 ? '+' : MINUS} ${Math.abs(p)}) = (${h}, ${fAns})`}`],
        verify: ([u, w, f]) => { const [A, B, C, D, E] = co, ev = (x, y) => F_(A).mul(x).mul(x).add(F_(B).mul(y).mul(y)).add(F_(C).mul(x)).add(F_(D).mul(y)).add(F_(E));
          if (!ev(u, w).eq(F_(0))) return false;
          if (yT ? !F_(2).mul(w).add(F_(D)).eq(F_(0)) : !F_(2).mul(u).add(F_(C)).eq(F_(0))) return false;
          const uv = u.toNumber(), wv = w.toNumber(), fv = f.toNumber();
          return [1, -2, 3.5].every(t => { if (yT) { const y = wv + t, x = -(B * y * y + D * y + E) / C; return nr(dist([x, y], [fv, wv]), Math.abs(x - (2 * uv - fv)), 1e-9); } const x = uv + t, y = -(A * x * x + C * x + E) / D; return nr(dist([x, y], [uv, fv]), Math.abs(y - (2 * wv - fv)), 1e-9); }); } });
  },
  () => {   // 双曲線：中心と漸近線の傾き
    const a = ri(1, 4), b = ri(1, 4), p = ri(-4, 4), q = ri(-4, 4); if (p === 0 && q === 0) return null;
    const co = redCo([b * b, -a * a, -2 * b * b * p, 2 * a * a * q, b * b * p * p - a * a * q * q - a * a * b * b]);
    return qMulti(`方程式 ${genH(co)} が表す双曲線の中心の座標と、漸近線のうち傾きが正のものの傾きを求めなさい。`,
      [{ label: '中心の <i>x</i> 座標', answer: F_(p) }, { label: '中心の <i>y</i> 座標', answer: F_(q) }, { label: '漸近線の傾き', answer: F_(b, a) }],
      { idea: '平方完成して (x − p)²/a² − (y − q)²/b² = 1 の形にする。中心 (p, q)，漸近線は傾き ±b/a で中心を通る直線。',
        hint: `${X} の項と ${Y} の項をそれぞれ平方完成しよう。`,
        steps: [conicH(a * a, b * b, -1, 1, p, q), `中心 (${nstr(p)}, ${nstr(q)})`, `漸近線の傾きは ±${fh(F_(b, a))}`],
        verify: ([u, w, m]) => { const [A, B, C, D, E] = co; if (!F_(2 * A).mul(u).add(F_(C)).eq(F_(0)) || !F_(2 * B).mul(w).add(F_(D)).eq(F_(0))) return false;
          const uv = u.toNumber(), wv = w.toNumber(), x = uv + 1e6, ys = rq(B, D, A * x * x + C * x + E); if (!ys.length) return false;
          const y = Math.max(...ys); return nr((y - wv) / (x - uv), m.toNumber(), 1e-7); } });
  });

// ---------------- T5-2-5 ２次曲線と直線 ----------------
gen('T5-2-5',
  () => {   // 共有点の個数
    let a, b, m, k;
    if (Math.random() < 0.35) { for (let i = 0; i < 40; i++) { a = ri(1, 5); b = ri(1, 5); m = ri(-3, 3); const t = a * a * m * m + b * b, r = Math.round(Math.sqrt(t)); if (a !== b && r * r === t) { k = r * sgn(); break; } } if (k === undefined) return null; }
    else { a = ri(1, 5); b = ri(1, 5); m = ri(-3, 3); k = ri(-6, 6); if (a === b) return null; }
    const A2 = a * a, B2 = b * b, qa = B2 + A2 * m * m, qb = A2 * m * k, qc = A2 * (k * k - B2), D4 = qb * qb - qa * qc;
    const cnt = D4 > 0 ? 2 : D4 === 0 ? 1 : 0;
    return qNum(`だ円 ${conicH(A2, B2, 1)} と直線 <i>y</i> = ${lcH([[m, X], [k, '']])} の共有点の個数を求めなさい。`, F_(cnt),
      { post: '個', idea: '直線の式をだ円の式に代入して <i>x</i> の2次方程式にする。判別式 D &gt; 0 なら2個、D = 0 なら1個（接する）、D &lt; 0 なら0個。',
        hint: `<i>y</i> = ${lcH([[m, X], [k, '']])} を代入し、両辺に ${A2 * B2} を掛けて整理しよう。`,
        steps: [`代入して整理：${lcH([[qa, X2], [2 * qb, X], [qc, '']])} = 0`, `D/4 = ${sup(pn(qb), 2)} − ${pn(qa)}·${pn(qc)} = ${nstr(D4)}`, `D ${D4 > 0 ? '&gt;' : D4 === 0 ? '=' : '&lt;'} 0 より ${cnt} 個`],
        verify: v => { const g = x => x * x / A2 + (m * x + k) ** 2 / B2 - 1, xs = -(m * k / B2) / (1 / A2 + m * m / B2), gm = g(xs); const n = Math.abs(gm) < 1e-9 ? 1 : gm < 0 ? 2 : 0; return v.eq(F_(n)); } });
  },
  () => {   // 曲線上の点における接線
    const s = Math.random() < 0.6 ? 1 : -1, x1 = nz(-3, 3), y1 = nz(-3, 3), p = ri(1, 4), q = ri(1, 4); if (s > 0 && p === q) return null;
    const r = p * x1 * x1 + s * q * y1 * y1; if (r === 0) return null;
    const m = F_(-p * x1, s * q * y1), c = F_(r, s * q * y1);
    const name = s > 0 ? 'だ円' : '双曲線', eq = `${lcH([[p, X2], [s * q, Y2]])} = ${nstr(r)}`;
    let F;
    if (s > 0) F = ellFig(Math.sqrt(r / p), Math.sqrt(r / q)); else F = r > 0 ? hypFig(Math.sqrt(r / p), Math.sqrt(r / q), 1, false) : hypFig(Math.sqrt(-r / p), Math.sqrt(-r / q), -1, false);
    F.pt('P', x1, y1);
    return qMulti(`${name} ${eq} 上の点 P(${nstr(x1)}, ${nstr(y1)}) における接線の方程式を <i>y</i> = <i>m</i><i>x</i> + <i>c</i> の形で表すとき、<i>m</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>m</i>', answer: m }, { label: '<i>c</i>', answer: c }],
      { fig: F.done(), idea: `${s > 0 ? 'だ円 x²/a² + y²/b² = 1' : '双曲線 x²/a² − y²/b² = 1'} 上の点 (x₁, y₁) での接線は ${s > 0 ? 'x₁x/a² + y₁y/b² = 1' : 'x₁x/a² − y₁y/b² = 1'}。<i>p</i>x² ${s > 0 ? '+' : '−'} <i>q</i>y² = <i>r</i> の形なら <i>p</i>x₁x ${s > 0 ? '+' : '−'} <i>q</i>y₁y = <i>r</i>。`,
        hint: `${X2} を ${cpre(x1)}${X}（x₁x）に、${Y2} を ${cpre(y1)}${Y}（y₁y）に置き換えよう。`,
        steps: [`接線：${lcH([[p * x1, X], [s * q * y1, Y]])} = ${nstr(r)}`, `<i>y</i> について解く：<i>y</i> = ${lcH([[m, X], [c, '']])}`],
        verify: ([mm, cc]) => { const mv = mm.toNumber(), cv = cc.toNumber(); if (!nr(mv * x1 + cv, y1, 1e-9)) return false;
          const A = p + s * q * mv * mv, B = 2 * s * q * mv * cv, C = s * q * cv * cv - r, D = B * B - 4 * A * C; return Math.abs(D) <= 1e-9 * Math.max(1, B * B, Math.abs(4 * A * C)); } });
  },
  () => {   // 弦の中点
    const p = ri(1, 4), q = ri(1, 4), r = ri(4, 30), m = nz(-3, 3), k = ri(-3, 3); if (p === q) return null;
    const A = p + q * m * m, B = 2 * q * m * k, C = q * k * k - r; if (B * B - 4 * A * C <= 0) return null;
    const mx = F_(-q * m * k, A), my = mx.mul(F_(m)).add(F_(k));
    if (mx.d > 40) return null;
    return qMulti(`だ円 ${pqrH(p, q, r)} と直線 <i>y</i> = ${lcH([[m, X], [k, '']])} は2点で交わります。この2つの交点を結ぶ線分の中点の座標を求めなさい。`,
      [{ label: '中点の <i>x</i> 座標', answer: mx }, { label: '中点の <i>y</i> 座標', answer: my }],
      { idea: '交点の <i>x</i> 座標は、代入してできる2次方程式の2つの解 α，β。中点の <i>x</i> 座標は (α + β)/2 で、解と係数の関係から求められる。',
        hint: `代入して ${X} の2次方程式を作り、2つの解の和を解と係数の関係で求めよう。`,
        steps: [`代入して整理：${lcH([[A, X2], [B, X], [C, '']])} = 0`, `α + β = ${fh(F_(-B, A))} より 中点の <i>x</i> 座標は ${fh(mx)}`, `<i>y</i> = ${lcH([[m, X], [k, '']])} に代入：${fh(my)}`],
        verify: ([u, w]) => { const xs = rq(p + q * m * m, 2 * q * m * k, q * k * k - r); if (xs.length < 2) return false; const ys = xs.map(x => m * x + k);
          return nr(u.toNumber(), (xs[0] + xs[1]) / 2, 1e-9) && nr(w.toNumber(), (ys[0] + ys[1]) / 2, 1e-9) && xs.every((x, i) => nr(p * x * x + q * ys[i] * ys[i], r, 1e-9)); } });
  });

// ---------------- T5-2-6 ２次曲線の離心率と準線 ----------------
/** だ円（c < a）・双曲線（c > a）の組。b2 は分母（整数） */
function ecPick() {
  const ell = Math.random() < 0.5;
  if (ell) { const a = ri(2, 7), c = ri(1, a - 1); return { ell, a, c, b2: a * a - c * c }; }
  const a = ri(1, 5), c = ri(a + 1, a + 4); return { ell, a, c, b2: c * c - a * a };
}
/** 曲線上の点（双曲線は両方の枝） */
const ecPts = E => E.ell ? [0.4, 1.1, 2.6, 3.7, 5.2].map(t => [E.a * Math.cos(t), Math.sqrt(E.b2) * Math.sin(t)]) : [[-1.1, 1], [0.5, 1], [0.8, -1], [-0.3, -1]].map(([t, g]) => [g * E.a * Math.cosh(t), Math.sqrt(E.b2) * Math.sinh(t)]);
gen('T5-2-6',
  () => {   // 離心率
    const E = ecPick(), e = F_(E.c, E.a), name = E.ell ? 'だ円' : '双曲線';
    return qNum(`${name} ${conicH(E.a * E.a, E.b2, E.ell ? 1 : -1)} の離心率 <i>e</i> を求めなさい。`, e,
      { pre: '<i>e</i> =', idea: `離心率 <i>e</i> = ${fracHTML('<i>c</i>', '<i>a</i>')}（<i>c</i> は原点から焦点までの距離）。だ円は 0 &lt; <i>e</i> &lt; 1、双曲線は <i>e</i> &gt; 1。`,
        hint: `焦点 (±<i>c</i>, 0) を求めよう：<i>c</i> = √(${E.a * E.a} ${E.ell ? MINUS : '+'} ${E.b2})。`,
        steps: [`<i>c</i> = √(${E.a * E.a} ${E.ell ? MINUS : '+'} ${E.b2}) = ${E.c}`, `<i>e</i> = ${fracHTML(E.c, E.a)}${e.d !== E.a ? ' = ' + fh(e) : ''}`],
        verify: v => { const ev = v.toNumber(); if (ev <= 0) return false; const Fp = [E.a * ev, 0], dx = E.a / ev; return ecPts(E).every(P0 => nr(dist(P0, Fp), ev * Math.abs(P0[0] - dx), 1e-9)); } });
  },
  () => {   // 準線
    const E = ecPick(), name = E.ell ? 'だ円' : '双曲線', d = F_(E.a * E.a, E.c);
    return qNum(`${name} ${conicH(E.a * E.a, E.b2, E.ell ? 1 : -1)} の焦点 F(${E.c}, 0) に対応する準線の方程式を <i>x</i> = <i>d</i> の形で表すとき、<i>d</i> を求めなさい。`, d,
      { pre: '<i>x</i> =', idea: `焦点 (<i>c</i>, 0) に対応する準線は <i>x</i> = ${fracHTML('<i>a</i><sup>2</sup>', '<i>c</i>')}（= <i>a</i>/<i>e</i>）。曲線上の点 P は PF = <i>e</i> × (準線までの距離)。`,
        hint: `<i>a</i><sup>2</sup> = ${E.a * E.a}，<i>c</i> = ${E.c}。`,
        steps: [`<i>a</i><sup>2</sup> = ${E.a * E.a}，<i>c</i> = ${E.c}`, `準線 <i>x</i> = ${E.c === 1 ? E.a * E.a : fracHTML(E.a * E.a, E.c) + (d.d !== E.c ? ' = ' + fh(d) : '')}`],
        verify: v => { const ev = Math.sqrt(E.a * E.a + (E.ell ? -1 : 1) * E.b2) / E.a, Fp = [E.c, 0], dv = v.toNumber(); return dv > 0 && ecPts(E).every(P0 => nr(dist(P0, Fp), ev * Math.abs(P0[0] - dv), 1e-9)); } });
  },
  () => {   // 比から曲線の種類
    const c = ri(1, 4) * sgn(), dd = ri(-4, 4); if (c === dd) return null;
    const [m, n] = pick([[1, 2], [1, 3], [2, 3], [1, 1], [1, 1], [2, 1], [3, 2], [3, 1], [3, 4]]), e = F_(m, n);
    const opts = ['だ円', '放物線', '双曲線', '円'].map(h => ({ html: h, key: 'C' + h }));
    const truth = () => { const A = 1 - (m / n) ** 2; return Math.abs(A) < 1e-12 ? '放物線' : A > 0 ? (Math.abs(A - 1) < 1e-12 ? '円' : 'だ円') : '双曲線'; };
    const right = opts.find(o => o.html === truth());
    return qChoice(`点 F(${nstr(c)}, 0) からの距離と、直線 <i>x</i> = ${nstr(dd)} からの距離の比が ${m} : ${n} である点 P の軌跡は、どんな曲線ですか。`, right, shuffle(opts.filter(o => o !== right)),
      { idea: '定点 F と定直線 ℓ からの距離の比 PF : PH = <i>e</i> : 1 が一定の点の軌跡は、0 &lt; <i>e</i> &lt; 1 ならだ円、<i>e</i> = 1 なら放物線、<i>e</i> &gt; 1 なら双曲線。',
        hint: `PF : PH = ${m} : ${n} より 離心率 <i>e</i> = ${fh(e)}。1 と比べよう。`,
        steps: [`<i>e</i> = ${n === 1 ? m : fracHTML(m, n) + (e.d !== n ? ' = ' + fh(e) : '')}`, `<i>e</i> ${m < n ? '&lt;' : m === n ? '=' : '&gt;'} 1 より ${right.html}`],
        verifyOpt: o => o.html === truth() });
  });

// ---------------- T5-2-7 曲線の媒介変数表示 ----------------
gen('T5-2-7',
  () => {   // だ円・円・双曲線の媒介変数表示 → 方程式
    const hyp = Math.random() < 0.3, a = ri(1, 5), b = hyp ? ri(1, 5) : (Math.random() < 0.25 ? a : ri(1, 5)), p = ri(-4, 4), q = ri(-4, 4);
    const tx = hyp ? `${a === 1 ? '' : a}/cos θ` : `${a === 1 ? '' : a}cos θ`, ty = hyp ? `${b === 1 ? '' : b}tan θ` : `${b === 1 ? '' : b}sin θ`;
    const xs = hyp ? (a === 1 ? fracHTML(1, 'cos θ') : fracHTML(a, 'cos θ')) : tx, ex = `${X} = ${xs}${p ? ` ${p > 0 ? '+' : MINUS} ${Math.abs(p)}` : ''}，${Y} = ${ty}${q ? ` ${q > 0 ? '+' : MINUS} ${Math.abs(q)}` : ''}`;
    const form = `${ovr(`(${X} − <i>p</i>)<sup>2</sup>`, '<i>A</i>')} ${hyp ? MINUS : '+'} ${ovr(`(${Y} − <i>q</i>)<sup>2</sup>`, '<i>B</i>')} = 1`;
    const F = hyp ? null : ellFig(a, b, p, q, a === b ? '円' : 'だ円');
    return qMulti(`媒介変数 θ を用いて ${ex} と表される曲線の方程式を ${form} の形で表すとき、<i>p</i>，<i>q</i>，<i>A</i>，<i>B</i> を求めなさい。`,
      [{ label: '<i>p</i>', answer: F_(p) }, { label: '<i>q</i>', answer: F_(q) }, { label: '<i>A</i>', answer: F_(a * a) }, { label: '<i>B</i>', answer: F_(b * b) }],
      { fig: F ? F.done() : undefined, idea: hyp ? '1/cos²θ − tan²θ = 1 を使って θ を消す。' : 'cos²θ + sin²θ = 1 を使って θ を消す。',
        hint: hyp ? `${fracHTML(1, 'cos θ')} = ${dv(`${X}${p ? ` ${p > 0 ? MINUS : '+'} ${Math.abs(p)}` : ''}`, a)}，tan θ = ${dv(`${Y}${q ? ` ${q > 0 ? MINUS : '+'} ${Math.abs(q)}` : ''}`, b)} として、1/cos²θ − tan²θ = 1 に入れよう。` : `cos θ = ${dv(`${X}${p ? ` ${p > 0 ? MINUS : '+'} ${Math.abs(p)}` : ''}`, a)}，sin θ = ${dv(`${Y}${q ? ` ${q > 0 ? MINUS : '+'} ${Math.abs(q)}` : ''}`, b)} として、cos²θ + sin²θ = 1 に入れよう。`,
        steps: [hyp ? `${fracHTML(1, 'cos θ')} = ${dv(`${X}${p ? ` ${p > 0 ? MINUS : '+'} ${Math.abs(p)}` : ''}`, a)}，tan θ = ${dv(`${Y}${q ? ` ${q > 0 ? MINUS : '+'} ${Math.abs(q)}` : ''}`, b)}` : `cos θ = ${dv(`${X}${p ? ` ${p > 0 ? MINUS : '+'} ${Math.abs(p)}` : ''}`, a)}，sin θ = ${dv(`${Y}${q ? ` ${q > 0 ? MINUS : '+'} ${Math.abs(q)}` : ''}`, b)}`,
          conicH(a * a, b * b, hyp ? -1 : 1, 1, p, q)],
        verify: ([pp, qq, A, B]) => { const av = A.toNumber(), bv = B.toNumber(); if (av <= 0 || bv <= 0) return false;
          return [0.3, 1.2, 2.4, 4.0, 5.5].every(t => { const x = hyp ? a / Math.cos(t) + p : a * Math.cos(t) + p, y = hyp ? b * Math.tan(t) + q : b * Math.sin(t) + q; return nr((x - pp.toNumber()) ** 2 / av + (hyp ? -1 : 1) * (y - qq.toNumber()) ** 2 / bv, 1, 1e-9); }); } });
  },
  () => {   // 媒介変数の消去（放物線）
    const k = pick([1, 2, -1, 3, -2]), p = ri(-3, 3), s = ri(-4, 4), u = ri(-4, 4);
    // x = kt + p，y = t² + st + u → t = (x − p)/k
    const a = F_(1, k * k), b = F_(-2 * p, k * k).add(F_(s, k)), c = F_(p * p, k * k).sub(F_(s * p, k)).add(F_(u));
    const xe = `${X} = ${lcH([[k, '<i>t</i>'], [p, '']])}`, ye = `${Y} = ${lcH([[1, '<i>t</i><sup>2</sup>'], [s, '<i>t</i>'], [u, '']])}`;
    return qMulti(`媒介変数 <i>t</i> を用いて ${xe}，${ye} と表される曲線の方程式を <i>y</i> = <i>a</i>${X2} + <i>b</i>${X} + <i>c</i> の形で表すとき、<i>a</i>，<i>b</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: a }, { label: '<i>b</i>', answer: b }, { label: '<i>c</i>', answer: c }],
      { idea: '一方の式を <i>t</i> について解き、もう一方に代入して <i>t</i> を消す。', hint: `${xe} を <i>t</i> について解こう：<i>t</i> = ${k === 1 ? lcH([[1, X], [-p, '']]) : fracHTML(lcH([[1, X], [-p, '']]), nstr(k))}。`,
        steps: [`<i>t</i> = ${k === 1 ? lcH([[1, X], [-p, '']]) : fracHTML(lcH([[1, X], [-p, '']]), nstr(k))}`, `${Y} に代入して整理：<i>y</i> = ${lcH([[a, X2], [b, X], [c, '']])}`],
        verify: ([A, B, C]) => [-1.3, 0.4, 2.2].every(t => { const x = k * t + p, y = t * t + s * t + u; return nr(A.toNumber() * x * x + B.toNumber() * x + C.toNumber(), y, 1e-9); }) });
  },
  () => {   // サイクロイドの点
    const a = ri(1, 4), th = pick([F_(1, 2), F_(1), F_(3, 2), F_(2)]), tv = th.toNumber() * Math.PI, sn = Math.round(Math.sin(tv)), cs = Math.round(Math.cos(tv));
    const P_ = F_(a).mul(th), Q_ = F_(-a * sn), Yv = F_(a * (1 - cs));
    const F = axesFig({ x0: 0, x1: 2 * Math.PI * a, y0: 0, y1: 2 * a + 0.3, aria: 'サイクロイド' });
    F.curve(t => a * (t - Math.sin(t)), t => a * (1 - Math.cos(t)), 0, TP, undefined, 90).pt('P', a * (tv - Math.sin(tv)), a * (1 - Math.cos(tv)), 90);
    const ac = a === 1 ? '' : a;
    return qMulti(`サイクロイド ${X} = ${ac}(θ − sin θ)，${Y} = ${ac}(1 − cos θ) 上で、θ = ${piH(th)} に対応する点 P の座標を求めなさい。<i>x</i> 座標は <i>p</i>π + <i>q</i>（<i>p</i>，<i>q</i> は有理数）の形で答えなさい。`,
      [{ label: '<i>x</i> 座標の <i>p</i>', answer: P_ }, { label: '<i>x</i> 座標の <i>q</i>', answer: Q_ }, { label: '<i>y</i> 座標', answer: Yv }],
      { fig: F.done(), idea: 'サイクロイドは、半径 a の円が x 軸の上をすべらずに転がるとき、円周上の1点がえがく曲線。θ を代入すればよい。',
        hint: `sin ${piH(th)} = ${sn}，cos ${piH(th)} = ${cs}。`,
        steps: [`${X} = ${ac}(${piH(th)} ${sn < 0 ? '+' : MINUS} ${Math.abs(sn)}) = ${lcH([[P_, 'π'], [Q_, '']])}`, `${Y} = ${ac}(1 ${cs < 0 ? '+' : MINUS} ${Math.abs(cs)}) = ${fh(Yv)}`],
        verify: ([pp, qq, yy]) => nr(pp.toNumber() * Math.PI + qq.toNumber(), a * (tv - Math.sin(tv)), 1e-9) && nr(yy.toNumber(), a * (1 - Math.cos(tv)), 1e-9) });
  });

// ---------------- T5-2-8 極座標と極方程式 ----------------
const PD = [30, 45, 60, 90, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330];
/** 偏角 d で、座標が p√q になる点（r = k・k√2・2k） */
function ppick(d, k) {
  const c = Math.cos(d2r(d)), s = Math.sin(d2r(d)), sg = v => Math.abs(v) < 1e-9 ? 0 : Math.sign(v);
  if (d % 90 === 0) return { x: [Math.round(c) * k, 1], y: [Math.round(s) * k, 1], r: [k, 1] };
  if (d % 45 === 0) return { x: [sg(c) * k, 1], y: [sg(s) * k, 1], r: [k, 2] };
  return { x: [sg(c) * k, Math.abs(c) > 0.7 ? 3 : 1], y: [sg(s) * k, Math.abs(s) > 0.7 ? 3 : 1], r: [2 * k, 1] };
}
const psH = ([p, q]) => q === 1 ? nstr(p) : (p === 1 ? '' : p === -1 ? MINUS : nstr(p)) + '√' + q;
const psV = ([p, q]) => p * Math.sqrt(q);
function polFig(x, y, d) {
  const F = axesFig({ x0: Math.min(x, 0) - 0.8, x1: Math.max(x, 0) + 0.8, y0: Math.min(y, 0) - 0.8, y1: Math.max(y, 0) + 0.8, aria: '極座標' });
  const R = Math.hypot(x, y);
  F.P('_e', R * 0.8, 0, false).pt('P', x, y).seg('O', 'P').ang('_e', 'O', 'P', 'θ', undefined, { reflex: d > 180 });
  return F;
}
gen('T5-2-8',
  () => {   // 直交座標 → 極座標
    const d = pick(PD), k = ri(1, 3), P0 = ppick(d, k), x = psV(P0.x), y = psV(P0.y);
    return qMulti(`直交座標が (${psH(P0.x)}, ${psH(P0.y)}) である点 P の極座標 (<i>r</i>, θ) を求めなさい。ただし <i>r</i> &gt; 0，0 ≦ θ &lt; 2π とします。`,
      [{ label: '<i>r</i>', answer: F_(P0.r[0]), post: P0.r[1] === 1 ? '' : '√' + P0.r[1] }, { label: 'θ', answer: piCoef(d), post: 'π' }],
      { fig: polFig(x, y, d).done(), idea: '<i>r</i> = √(x² + y²)（原点からの距離）、θ は x 軸の正の向きから測った角。x = r cos θ，y = r sin θ。',
        hint: `<i>r</i> = √(${X2} + ${Y2}) を計算し、cos θ = ${fracHTML(X, '<i>r</i>')}，sin θ = ${fracHTML(Y, '<i>r</i>')} から θ を求めよう。`,
        steps: [`<i>r</i> = √(${sup(`(${psH(P0.x)})`, 2)} + ${sup(`(${psH(P0.y)})`, 2)}) = ${psH(P0.r)}`, `θ = ${piH(piCoef(d))}`],
        verify: ([r, t]) => { const tv = t.toNumber(); return tv >= 0 && tv < 2 && cnear(cPolN(r.toNumber() * Math.sqrt(P0.r[1]), tv * 180), [x, y], 1e-9); } });
  },
  () => {   // 極座標 → 直交座標
    const d = pick(PD), k = ri(1, 3), P0 = ppick(d, k), x = psV(P0.x), y = psV(P0.y);
    const post = q => q === 1 ? '' : '√' + q;
    return qMulti(`極座標が (${psH(P0.r)}, ${piH(piCoef(d))}) である点 P の直交座標 (<i>x</i>, <i>y</i>) を求めなさい。`,
      [{ label: '<i>x</i>', answer: F_(P0.x[0]), post: P0.x[0] === 0 ? '' : post(P0.x[1]) }, { label: '<i>y</i>', answer: F_(P0.y[0]), post: P0.y[0] === 0 ? '' : post(P0.y[1]) }],
      { fig: polFig(x, y, d).done(), idea: '<i>x</i> = <i>r</i> cos θ，<i>y</i> = <i>r</i> sin θ。', hint: `cos ${piH(piCoef(d))} と sin ${piH(piCoef(d))} の値を使おう。`,
        steps: [`<i>x</i> = ${psH(P0.r)} × cos ${piH(piCoef(d))} = ${psH(P0.x)}`, `<i>y</i> = ${psH(P0.r)} × sin ${piH(piCoef(d))} = ${psH(P0.y)}`],
        verify: ([u, w]) => { const uv = u.toNumber() * (P0.x[0] === 0 ? 1 : Math.sqrt(P0.x[1])), wv = w.toNumber() * (P0.y[0] === 0 ? 1 : Math.sqrt(P0.y[1])); return nr(Math.hypot(uv, wv), psV(P0.r), 1e-9) && nr(Math.atan2(wv, uv), Math.atan2(Math.sin(d2r(d)), Math.cos(d2r(d))), 1e-9); } });
  },
  () => {   // 極方程式 → 円
    const a = ri(-4, 4), b = ri(-4, 4); if (a === 0 && b === 0) return null;
    const R = rootAns(a * a + b * b), eq = `<i>r</i> = ${lcH([[2 * a, 'cos θ'], [2 * b, 'sin θ']])}`;
    return qMulti(`極方程式 ${eq} が表す円の、中心の直交座標 (<i>x</i>, <i>y</i>) と半径を求めなさい。`,
      [{ label: '中心の <i>x</i>', answer: F_(a) }, { label: '中心の <i>y</i>', answer: F_(b) }, { label: '半径', answer: R.coef, post: R.post }],
      { idea: '両辺に <i>r</i> を掛けて、<i>r</i>² = x² + y²，<i>r</i> cos θ = x，<i>r</i> sin θ = y に置き換える。', hint: `両辺に <i>r</i> を掛けると <i>r</i><sup>2</sup> = ${lcH([[2 * a, '<i>r</i> cos θ'], [2 * b, '<i>r</i> sin θ']])}。`,
        steps: [`${X2} + ${Y2} = ${lcH([[2 * a, X], [2 * b, Y]])}`, `${sqT('x', a)} + ${sqT('y', b)} = ${a * a + b * b}`, `中心 (${nstr(a)}, ${nstr(b)})，半径 ${R.html}`],
        verify: ([u, w, rr]) => { const rv = rr.toNumber() * Math.sqrt(R.m); if (rv <= 0) return false; return [0.3, 1.1, 2.0, 2.9].every(t => { const r = 2 * a * Math.cos(t) + 2 * b * Math.sin(t); return nr(Math.hypot(r * Math.cos(t) - u.toNumber(), r * Math.sin(t) - w.toNumber()), rv, 1e-9); }); } });
  },
  () => {   // 極方程式 r cos(θ − α) = d → 直線
    const al = pick([30, 60, 120, 150, 45, 135]), dd = ri(1, 5);
    // 直線 cos α x + sin α y = d を、係数が簡単になるようにかけた形の4択
    const S3 = Math.sqrt(3), S2 = Math.SQRT2;
    const ln = (cx, hx, cy, hy, rhs, rh) => { const html = `${hx}${X} ${cy < 0 ? MINUS : '+'} ${hy}${Y} = ${rh}`; return { html, key: 'L' + html, co: [cx, cy, rhs] }; };
    const tab = { 30: [S3, '√3', 1, '', 2, '2'], 60: [1, '', S3, '√3', 2, '2'], 120: [-1, MINUS, S3, '√3', 2, '2'], 150: [-S3, MINUS + '√3', 1, '', 2, '2'], 45: [1, '', 1, '', S2, '√2'], 135: [-1, MINUS, 1, '', S2, '√2'] };
    const mk = ([cx, hx, cy, hy, k, kh], mul, mh) => ln(cx, hx, cy, hy, k * mul * dd, mh(kh));
    const right = mk(tab[al], 1, kh => kh === '2' ? String(2 * dd) : (dd === 1 ? '' : dd) + kh);
    const others = Object.keys(tab).filter(k => +k !== al).map(k => mk(tab[k], 1, kh => kh === '2' ? String(2 * dd) : (dd === 1 ? '' : dd) + kh));
    const [cx, hx, cy, hy, k, kh] = tab[al];
    const wr = [ln(cx, hx, cy, hy, dd, String(dd)), ln(cx, hx, -cy, hy, k * dd, right.html.split(' = ')[1]), ...others];
    const pts = [0, 0.4, -0.7].map(dl => { const t = d2r(al) + dl, r = dd / Math.cos(dl); return [r * Math.cos(t), r * Math.sin(t)]; });
    const ok = o => pts.every(([x, y]) => nr(o.co[0] * x + o.co[1] * y, o.co[2], 1e-9));
    return qChoice(`極方程式 <i>r</i> cos(θ − ${piH(piCoef(al))}) = ${dd} が表す直線を、直交座標の方程式で表したものはどれですか。`, right, shuffle(wr.filter(o => !ok(o))),
      { idea: '加法定理で cos(θ − α) = cos θ cos α + sin θ sin α と展開し、<i>r</i> cos θ = x，<i>r</i> sin θ = y に置き換える。',
        hint: `cos(θ − ${piH(piCoef(al))}) を加法定理で展開しよう。`,
        steps: [`<i>r</i> cos θ cos ${piH(piCoef(al))} + <i>r</i> sin θ sin ${piH(piCoef(al))} = ${dd}`, `${X} · (${al === 45 || al === 135 ? (al === 45 ? '' : MINUS) + fracHTML('√2', 2) : al === 30 ? fracHTML('√3', 2) : al === 150 ? MINUS + fracHTML('√3', 2) : al === 60 ? fracHTML(1, 2) : MINUS + fracHTML(1, 2)}) + ${Y} · (${al === 45 || al === 135 ? fracHTML('√2', 2) : al === 30 || al === 150 ? fracHTML(1, 2) : fracHTML('√3', 2)}) = ${dd}`, `両辺を ${al === 45 || al === 135 ? '√2 倍' : '2 倍'}：${right.html}`],
        verifyOpt: ok });
  });
}

// ======== 体系数学5 第3章 関数（分数関数・無理関数・逆関数と合成関数） ========
// 自分で決めたこと：
//  ・分数関数・無理関数のグラフは axesFig で問題の数どおりに描く（漸近線は点線）。答えの数は図に書かない（点の名前 A，B，P だけ）。
//  ・分数不等式・無理不等式の答えは区間の4択。正解は符号の変化から決め、検算は不等式そのものを細かい試し点で調べる（chooseIv）。
//  ・逆関数の式・値は「f(g(x)) = x になるか」「f(答え) が与えられた値になるか」を数で確かめる。
{
  /** k/(x − p) + q の HTML */
  const hypH = (k, p, q) => `${k < 0 ? MINUS : ''}${fracHTML(Math.abs(k), P.lin(1, -p).html())}${q ? ` ${q < 0 ? MINUS : '+'} ${Math.abs(q)}` : ''}`;
  const lineH = (a, b) => lcH([[a, X], [b, '']]);
  /** √(ax + b) の HTML */
  const sqH = (a, b) => a === 1 && b === 0 ? `√${X}` : `√(${P.lin(a, b).html()})`;
  /** 分数関数 y = k/(x − p) + q のグラフ（漸近線は点線）。o.line：[a, b]（直線 y = ax + b）、o.pts：[[名前, x, y, 向き]] */
  const hypFig = (k, p, q, o = {}) => {
    const f = x => k / (x - p) + q, pts = o.pts || [];
    const xs = [p - 4, p + 4, 0, ...pts.map(t => t[1])], ys = [q - 4, q + 4, 0, ...pts.map(t => t[2])];
    const x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5;
    const F = axesFig({ x0, x1, y0, y1, aria: '分数関数のグラフと漸近線' });
    F.P('_v0', p, y0, false).P('_v1', p, y1, false).seg('_v0', '_v1', 'dash');
    if (q !== 0) F.P('_h0', x0, q, false).P('_h1', x1, q, false).seg('_h0', '_h1', 'dash');
    F.fn(f, x0, p - 1e-3, undefined, 160).fn(f, p + 1e-3, x1, undefined, 160);
    if (o.line) F.fn(x => o.line[0] * x + o.line[1], x0, x1, 'hl', 40);
    for (const [n, x, y, dir] of pts) F.pt(n, x, y, dir);
    return F.done();
  };
  /** 無理関数 y = m√(ax + b) + c のグラフ。o.lo, o.hi：描く x の範囲、o.line、o.pts、o.hl：[x0, x1]（強調する部分） */
  const sqFig = (m, a, b, c, o) => {
    const f = x => { const u = a * x + b; return u < -1e-12 ? NaN : m * Math.sqrt(Math.max(0, u)) + c; };
    const xd = -b / a, pts = o.pts || [];
    const lo = Math.min(o.lo, 0), hi = Math.max(o.hi, 0), ys = [0, c];
    for (let i = 0; i <= 40; i++) { const v = f(lo + (hi - lo) * i / 40); if (Number.isFinite(v)) ys.push(v); }
    pts.forEach(t => ys.push(t[2]));
    const F = axesFig({ x0: lo, x1: hi, y0: Math.min(...ys) - 0.5, y1: Math.max(...ys) + 0.5, aria: '無理関数のグラフ' });
    const s = a > 0 ? Math.max(lo, xd) : lo, e = a > 0 ? hi : Math.min(hi, xd);
    F.fn(f, s, e, undefined, 120);
    if (o.hl) F.fn(f, o.hl[0], o.hl[1], 'hl', 40);
    if (o.line) F.fn(x => o.line[0] * x + o.line[1], lo, hi, 'hl', 40);
    for (const [n, x, y, dir] of pts) F.pt(n, x, y, dir);
    return F.done();
  };
  const ivS = (lo, hi, loC, hiC) => `${lo === null ? '' : `${fh(lo)} ${loC ? '≦' : '&lt;'} `}${X}${hi === null ? '' : ` ${hiC ? '≦' : '&lt;'} ${fh(hi)}`}`;
  /** 区間 [lo, hi]（null は限りなし、loC/hiC は端を含むか）の条件 */
  const ivP = (lo, hi, loC, hiC) => t => (lo === null || (loC ? t >= lo - 1e-12 : t > lo + 1e-12)) && (hi === null || (hiC ? t <= hi + 1e-12 : t < hi - 1e-12));
  const ivO = (...ps) => ivOpt(ps.map(p => ivS(...p)).join('，'), t => ps.some(p => ivP(...p)(t)));
  const ptsAround = cs => GRID(-12, 12, 0.25).concat(...cs.map(c => [c - 0.01, c, c + 0.01]));

  gen('T5-3-1',
    () => {   // 漸近線
      if (Math.random() < 0.5) {
        const p = ri(-5, 5), q = ri(-5, 5), k = nz(-6, 6), f = x => k / (x - p) + q;
        return qMulti(`分数関数 <i>y</i> = ${hypH(k, p, q)} のグラフの漸近線は、2直線 ${X} = <i>p</i>，<i>y</i> = <i>q</i> である。<i>p</i>，<i>q</i> を求めなさい。`,
          [{ label: '<i>p</i>', answer: F_(p) }, { label: '<i>q</i>', answer: F_(q) }],
          { idea: `<i>y</i> = ${fracHTML('<i>k</i>', X + ' − <i>p</i>')} + <i>q</i> のグラフは、<i>y</i> = ${fracHTML('<i>k</i>', X)} を ${X} 軸方向に <i>p</i>、<i>y</i> 軸方向に <i>q</i> だけ平行移動したもの。漸近線は ${X} = <i>p</i>，<i>y</i> = <i>q</i>。`,
            hint: `<i>y</i> = ${hypH(k, 0, 0)} の漸近線は ${X} 軸と <i>y</i> 軸（${X} = 0，<i>y</i> = 0）。それがどれだけ平行移動したかを考えよう。`,
            steps: [`<i>y</i> = ${hypH(k, 0, 0)} を ${X} 軸方向に ${nstr(p)}，<i>y</i> 軸方向に ${nstr(q)} だけ平行移動したグラフ`, `漸近線は ${X} = ${nstr(p)}，<i>y</i> = ${nstr(q)}`],
            verify: ([A, B]) => { const a = A.toNumber(); return Math.abs(f(a + 1e-7)) > 1e5 && Math.abs(f(a - 1e-7)) > 1e5 && nr(f(1e9), B.toNumber(), 1e-6); } });
      }
      const a = nz(-4, 4), d = nz(-6, 6), b = ri(-8, 8), k = b - a * d;
      if (k === 0) return null;
      const g = x => (a * x + b) / (x + d);
      return qMulti(`関数 <i>y</i> = ${fracHTML(lineH(a, b), P.lin(1, d).html())} のグラフの漸近線は、2直線 ${X} = <i>p</i>，<i>y</i> = <i>q</i> である。<i>p</i>，<i>q</i> を求めなさい。`,
        [{ label: '<i>p</i>', answer: F_(-d) }, { label: '<i>q</i>', answer: F_(a) }],
        { idea: '分子を分母で割って <i>y</i> = k/(x − p) + q の形（基本形）に直す。漸近線は x = p，y = q。',
          hint: `${lineH(a, b)} = ${nstr(a)}(${P.lin(1, d).html()}) ${k < 0 ? MINUS : '+'} ${Math.abs(k)} と変形しよう。`,
          steps: [`<i>y</i> = ${fracHTML(`${nstr(a)}(${P.lin(1, d).html()}) ${k < 0 ? MINUS : '+'} ${Math.abs(k)}`, P.lin(1, d).html())} = ${hypH(k, -d, a)}`, `漸近線は ${X} = ${nstr(-d)}，<i>y</i> = ${nstr(a)}`],
          verify: ([A, B]) => { const x = A.toNumber(); return Math.abs(g(x + 1e-7)) > 1e5 && Math.abs(g(x - 1e-7)) > 1e5 && nr(g(1e9), B.toNumber(), 1e-6); } });
    },
    () => {   // 分数関数のグラフと直線の共有点
      const p = ri(-3, 3), q = ri(-3, 3), a = pick([1, -1, 2, -2]);
      let r1, r2; do { r1 = ri(p - 4, p + 4); r2 = ri(p - 4, p + 4); } while (r1 >= r2 || r1 === p || r2 === p);
      const k = -a * (p - r1) * (p - r2), b = q + a * (p - r1 - r2);
      if (Math.abs(k) > 12) return null;
      const f = x => k / (x - p) + q, L = x => a * x + b;
      if (Math.abs(L(r1)) > 8 || Math.abs(L(r2)) > 8) return null;
      const fig = hypFig(k, p, q, { line: [a, b], pts: [['A', r1, L(r1)], ['B', r2, L(r2)]] });
      return qMulti(`分数関数 <i>y</i> = ${hypH(k, p, q)} のグラフと直線 <i>y</i> = ${lineH(a, b)} の共有点の ${X} 座標を求めなさい（${X}<sub>1</sub> &lt; ${X}<sub>2</sub>）。`,
        [{ label: `${X}<sub>1</sub>`, answer: F_(r1) }, { label: `${X}<sub>2</sub>`, answer: F_(r2) }],
        { fig, idea: '2つの式を = でつなぎ、両辺に分母を掛けて2次方程式にする。分母が 0 になる x は解にしない。',
          hint: `${hypH(k, p, q)} = ${lineH(a, b)} の両辺に (${P.lin(1, -p).html()}) を掛けよう。`,
          steps: [`${nstr(k)} ${q ? `${q < 0 ? MINUS : '+'} ${Math.abs(q)}(${P.lin(1, -p).html()})` : ''} = (${lineH(a, b)})(${P.lin(1, -p).html()})`,
            `整理して ${pH([a, b - q - a * p, (q - b) * p - k])} = 0`, `${a === 1 ? '' : a === -1 ? MINUS : nstr(a)}${fct2(r1, r2)} = 0 → ${X} = ${nstr(r1)}，${nstr(r2)}（どちらも ${X} ≠ ${nstr(p)}）`],
          verify: ([u, v]) => { const U = u.toNumber(), V = v.toNumber(); return U < V && U !== p && V !== p && nr(f(U), L(U), 1e-9) && nr(f(V), L(V), 1e-9); } });
    },
    () => {   // 分数不等式（区間の4択）
      const p = ri(-3, 3), q = ri(-3, 3), a = pick([1, -1, 2, -2]);
      let r1, r2; do { r1 = ri(p - 4, p + 4); r2 = ri(p - 4, p + 4); } while (r1 >= r2 || r1 === p || r2 === p);
      const k = -a * (p - r1) * (p - r2), b = q + a * (p - r1 - r2);
      if (Math.abs(k) > 12 || Math.abs(a * r1 + b) > 8 || Math.abs(a * r2 + b) > 8) return null;
      const gt = Math.random() < 0.5, f = x => k / (x - p) + q, L = x => a * x + b;
      const c = [r1, r2, p].sort((u, v) => u - v);
      const I = [[null, c[0]], [c[0], c[1]], [c[1], c[2]], [c[2], null]].map(([u, v]) => [u, v, false, false]);
      // 左辺 − 右辺 = −a(x − r1)(x − r2)/(x − p)：いちばん右の区間の符号は −a、そこから区間ごとに符号がかわる
      const pos = [0, 1, 2, 3].map(i => (-a > 0) === ((3 - i) % 2 === 0));
      const want = [0, 1, 2, 3].filter(i => pos[i] === gt);
      const pats = [[0, 2], [1, 3], [0, 3], [1, 2]], key = s => s.join(',');
      const right = ivO(...want.map(i => I[i])), wrongs = pats.filter(s => key(s) !== key(want)).map(s => ivO(...s.map(i => I[i])));
      const rel = gt ? '&gt;' : '&lt;', fig = hypFig(k, p, q, { line: [a, b] });
      const numH = `${-a === 1 ? '' : -a === -1 ? MINUS : nstr(-a)}${fct2(r1, r2)}`;
      return chooseIv('次の不等式を解きなさい。', right, wrongs, t => t !== p && (gt ? f(t) > L(t) : f(t) < L(t)), ptsAround(c),
        { expr: `${hypH(k, p, q)} ${rel} ${lineH(a, b)}`, fig,
          idea: '分母の符号が分からないので、両辺に分母を掛けてはいけない。左辺 − 右辺 を1つの分数にまとめて、分子・分母の符号を表で調べる。グラフで、曲線が直線より上（下）にある x の範囲を見てもよい。',
          hint: `左辺 − 右辺 を通分すると ${fracHTML(numH, P.lin(1, -p).html())} になるよ。`,
          steps: [`左辺 − 右辺 = ${fracHTML(numH, P.lin(1, -p).html())}`, `符号が変わる所は ${X} = ${c.map(nstr).join('，')}（${X} = ${nstr(p)} は分母が 0）`, `これが${gt ? '正' : '負'}になる範囲は ${right.html}`] });
    });

  gen('T5-3-2',
    () => {   // 定義域をかぎったときの値域
      const A = pick([1, 2, 3]), sg = pick([1, -1]), a = sg * A, s0 = ri(0, 3), s1 = ri(s0 + 1, s0 + 4), diff = s1 * s1 - s0 * s0;
      if (diff % A) return null;
      const w = diff / A; if (w > 10) return null;
      const x0 = ri(-5, 3), x1 = x0 + w, b = a > 0 ? s0 * s0 - a * x0 : s0 * s0 - a * x1, c = ri(-3, 3);
      const f = x => Math.sqrt(a * x + b) + c, lo = F_(s0 + c), hi = F_(s1 + c), xd = -b / a;
      const fig = sqFig(1, a, b, c, { lo: a > 0 ? Math.min(xd, x0) - 0.5 : x0 - 1, hi: a > 0 ? x1 + 1 : Math.max(xd, x1) + 0.5, hl: [x0, x1], pts: [['A', x0, f(x0)], ['B', x1, f(x1)]] });
      return qMulti(`関数 <i>y</i> = ${sqH(a, b)}${c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : ''}（${nstr(x0)} ≦ ${X} ≦ ${nstr(x1)}）の値域を <i>p</i> ≦ <i>y</i> ≦ <i>q</i> と表すとき、<i>p</i>，<i>q</i> を求めなさい。`,
        [{ label: '<i>p</i>', answer: lo }, { label: '<i>q</i>', answer: hi }],
        { fig, idea: `√ の中の ${X} の係数が${a > 0 ? '正なので、x が大きいほど y は大きい（増加）' : '負なので、x が大きいほど y は小さい（減少）'}。両端の値を調べればよい。`,
          hint: `${X} = ${nstr(x0)} と ${X} = ${nstr(x1)} のときの <i>y</i> の値を計算しよう。`,
          steps: [`${X} = ${nstr(x0)} のとき <i>y</i> = √${a * x0 + b}${c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : ''} = ${nstr(Math.round(f(x0)))}`, `${X} = ${nstr(x1)} のとき <i>y</i> = √${a * x1 + b}${c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : ''} = ${nstr(Math.round(f(x1)))}`, `${a > 0 ? '増加' : '減少'}するので ${fh(lo)} ≦ <i>y</i> ≦ ${fh(hi)}`],
          verify: ([P1, Q1]) => { let mn = Infinity, mx = -Infinity; for (let i = 0; i <= 400; i++) { const v = f(x0 + (x1 - x0) * i / 400); mn = Math.min(mn, v); mx = Math.max(mx, v); } return nr(P1.toNumber(), mn, 1e-9) && nr(Q1.toNumber(), mx, 1e-9); } });
    },
    () => {   // 定義域と値域（y = m√(ax + b) + c）
      const a = pick([1, 2, 3, -1, -2, -3]), m = pick([1, 2, -1, -2]), c = ri(-5, 5);
      let b; do { b = ri(-9, 9); } while (b % a !== 0 || b === 0);
      const d = F_(-b, a), f = x => m * Math.sqrt(a * x + b) + c;
      const body = `${m === 1 ? '' : m === -1 ? MINUS : nstr(m)}${sqH(a, b)}${c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : ''}`;
      return qMulti(`関数 <i>y</i> = ${body} の定義域を ${X} ${a > 0 ? '≧' : '≦'} <i>p</i>，値域を <i>y</i> ${m > 0 ? '≧' : '≦'} <i>q</i> と表すとき、<i>p</i>，<i>q</i> を求めなさい。`,
        [{ label: '<i>p</i>', answer: d }, { label: '<i>q</i>', answer: F_(c) }],
        { idea: '√ の中が 0 以上になる x の範囲が定義域。√ の値は 0 以上なので、y は √ が 0 のときがはし（' + (m > 0 ? '最小' : '最大') + '）。',
          hint: `${P.lin(a, b).html()} ≧ 0 を解こう。√ の部分は 0 以上だよ。`,
          steps: [`${P.lin(a, b).html()} ≧ 0 より ${X} ${a > 0 ? '≧' : '≦'} ${fh(d)}`, `${sqH(a, b)} ≧ 0 なので ${m === 1 ? '' : m === -1 ? MINUS : nstr(m)}${sqH(a, b)} ${m > 0 ? '≧' : '≦'} 0`, `<i>y</i> ${m > 0 ? '≧' : '≦'} ${nstr(c)}`],
          verify: ([P1, Q1]) => { const x = P1.toNumber(), s = a > 0 ? 1 : -1, q = Q1.toNumber(); if (!Number.isFinite(f(x)) || Number.isFinite(f(x - s * 1e-6))) return false;
            if (!nr(f(x), q, 1e-9)) return false; for (let i = 1; i <= 30; i++) { const v = f(x + s * i * 0.37); if (m > 0 ? v < q : v > q) return false; } return true; } });
    },
    () => {   // 無理方程式（解の吟味）
      let r1, r2, c, a, b, ok = false;
      for (let t = 0; t < 40 && !ok; t++) {
        c = ri(-4, 4); r1 = ri(-6, 6); r2 = ri(-6, 6);
        if (r1 === r2) continue;
        a = r1 + r2 + 2 * c; b = c * c - r1 * r2;
        ok = a !== 0 && Math.abs(a) <= 8 && Math.abs(b) <= 24 && ((r1 + c >= 0) !== (r2 + c >= 0));
      }
      if (!ok) return null;
      const rv = r1 + c >= 0 ? r1 : r2, re = rv === r1 ? r2 : r1, xd = -b / a;
      const fig = sqFig(1, a, b, 0, { lo: Math.min(xd, rv) - 1.5, hi: Math.max(xd, rv) + 1.5, line: [1, c], pts: [['P', rv, rv + c]] });
      return qNum('次の方程式を解きなさい。', F_(rv), { pre: `${X} =`, expr: `${sqH(a, b)} = ${P.lin(1, c).html()}`, fig,
        idea: '両辺を2乗して2次方程式を解く。2乗すると、もとの方程式の解でないもの（右辺が負になるもの）がまじるので、必ずもとの式に入れて確かめる。',
        hint: `両辺を2乗すると (${P.lin(1, c).html()})<sup>2</sup> = ${P.lin(a, b).html()}。出てきた解は、右辺 ${P.lin(1, c).html()} が 0 以上かどうかを確かめよう。`,
        steps: [`(${P.lin(1, c).html()})<sup>2</sup> = ${P.lin(a, b).html()} → ${pH([1, 2 * c - a, c * c - b])} = 0`, `${fct2(r1, r2)} = 0 → ${X} = ${nstr(Math.min(r1, r2))}，${nstr(Math.max(r1, r2))}`,
          `${X} = ${nstr(re)} のとき 右辺 = ${nstr(re + c)} &lt; 0 となり不適。${X} = ${nstr(rv)} のとき 左辺 = 右辺 = ${nstr(rv + c)}`],
        verify: v => { const x = v.toNumber(), u = a * x + b; return u >= 0 && nr(Math.sqrt(u), x + c, 1e-9); } });
    },
    () => {   // 無理不等式（区間の4択）
      let r1, r2, c, a, b, ok = false;
      for (let t = 0; t < 60 && !ok; t++) {
        c = ri(-3, 3); r1 = ri(-5, 5); r2 = ri(r1 + 1, r1 + 6);
        a = r1 + r2 + 2 * c; b = c * c - r1 * r2;
        ok = a >= 1 && a <= 4 && b % a === 0 && r1 + c < 0 && r2 + c >= 0 && -b / a < r1;
      }
      if (!ok) return null;
      const d = -b / a, gt = Math.random() < 0.5, f = x => Math.sqrt(a * x + b);
      const truth = t => a * t + b >= 0 && (gt ? f(t) > t + c : f(t) < t + c);
      const right = gt ? ivO([d, r2, true, false]) : ivO([r2, null, false, false]);
      const wrongs = [ivO([r1, r2, false, false]), ivO([null, r2, false, false]), ivO([d, r2, true, true]), ivO([r2, null, false, false]), ivO([d, r1, true, false]), ivO([d, null, true, false]), ivO([r2, null, true, false])];
      const fig = sqFig(1, a, b, 0, { lo: d - 1, hi: r2 + 2, line: [1, c] });
      return chooseIv('次の不等式を解きなさい。', right, wrongs, truth, ptsAround([d, r1, r2]),
        { expr: `${sqH(a, b)} ${gt ? '&gt;' : '&lt;'} ${P.lin(1, c).html()}`, fig,
          idea: 'グラフで考える。曲線 y = √(…) と直線の交点の x 座標を求め、曲線が直線より' + (gt ? '上' : '下') + 'にある範囲を読む。√ の中が 0 以上という条件も忘れずに。',
          hint: `交点は ${sqH(a, b)} = ${P.lin(1, c).html()} の解。両辺を2乗して解き、解の吟味をしよう。定義域は ${X} ≧ ${nstr(d)}。`,
          steps: [`定義域：${P.lin(a, b).html()} ≧ 0 → ${X} ≧ ${nstr(d)}`, `2乗して ${pH([1, 2 * c - a, c * c - b])} = 0 → ${X} = ${nstr(r1)}，${nstr(r2)}。${X} = ${nstr(r1)} は右辺が負で不適なので、交点は ${X} = ${nstr(r2)} だけ`,
            `グラフより ${right.html}`] });
    });

  gen('T5-3-3',
    () => {   // 逆関数の式（4択）
      const chooseInv = (stem, f, right, wrongs, samp, o) => {
        const ok = w => samp.every(t => { const y = w.f(t); return Number.isFinite(y) && nr(f(y), t, 1e-9); });
        return qChoice(stem, right, wrongs.filter(w => w && !ok(w)), Object.assign({}, o, { verifyOpt: ok }));
      };
      const ty = pick(['lin', 'frac', 'frac', 'exp']);
      if (ty === 'lin') {
        const a = pick([2, 3, -2, -3, 4, -1]), b = nz(-6, 6), f = x => a * x + b;
        const o = (p, q) => fnOpt(`<i>y</i> = ${lcH([[p, X], [q, '']])}`, x => p.toNumber() * x + q.toNumber());
        const right = o(F_(1, a), F_(-b, a));
        return chooseInv(`関数 <i>y</i> = ${lineH(a, b)} の逆関数を選びなさい。`, f, right, [o(F_(a), F_(-b)), o(F_(1, a), F_(b, a)), o(F_(1, a), F_(-b)), o(F_(-1, a), F_(b, a)), o(F_(a), F_(b))], SAMP_T,
          { idea: '<i>y</i> = <i>f</i>(<i>x</i>) を <i>x</i> について解き、<i>x</i> と <i>y</i> を入れ替える。', hint: `<i>y</i> = ${lineH(a, b)} を ${X} について解くと ${X} = ${fracHTML(`<i>y</i> ${b < 0 ? '+' : MINUS} ${Math.abs(b)}`, nstr(a))}。`,
            steps: [`${X} = ${fracHTML(`<i>y</i> ${b < 0 ? '+' : MINUS} ${Math.abs(b)}`, nstr(a))}`, `${X} と <i>y</i> を入れ替えて ${right.html}`] });
      }
      if (ty === 'frac') {
        const c = pick([1, 1, 2]), a = nz(-4, 4), d = nz(-5, 5), b = ri(-6, 6);
        if (a * d - b * c === 0) return null;
        const f = x => (a * x + b) / (c * x + d), fr = (p, q, r, s) => fnOpt(`<i>y</i> = ${fracHTML(lcH([[p, X], [q, '']]), lcH([[r, X], [s, '']]))}`, x => (p * x + q) / (r * x + s));
        const right = fr(-d, b, c, -a);
        return chooseInv(`関数 <i>y</i> = ${fracHTML(lineH(a, b), lineH(c, d))} の逆関数を選びなさい。`, f, right,
          [fr(d, b, c, -a), fr(-d, b, c, a), fr(c, d, a, b), fr(-d, -b, c, -a), fr(a, -b, c, d), fr(d, -b, c, a)], SAMP_T,
          { idea: '<i>y</i> = (ax + b)/(cx + d) の両辺に分母を掛けて x について解き、x と y を入れ替える。',
            hint: `<i>y</i>(${lineH(c, d)}) = ${lineH(a, b)} から、${X} を含む項を左辺に集めよう。`,
            steps: [`<i>y</i>(${lineH(c, d)}) = ${lineH(a, b)}`, `(${lcH([[c, '<i>y</i>'], [-a, '']])})${X} = ${lcH([[-d, '<i>y</i>'], [b, '']])}`, `${X} と <i>y</i> を入れ替えて ${right.html}`] });
      }
      const base = pick([2, 3]), p = ri(-3, 3), q = ri(-4, 4), f = x => Math.pow(base, x - p) + q;
      const eH = p === 0 ? X : P.lin(1, -p).html(), inner = q === 0 ? X : `(${P.lin(1, -q).html()})`;
      const lo = (u, v, w) => fnOpt(`<i>y</i> = ${LG(base, u === 0 ? X : `(${P.lin(1, -u).html()})`)}${v ? ` ${v < 0 ? MINUS : '+'} ${Math.abs(v)}` : ''}`, x => Math.log(x - u) / Math.log(base) + v);
      const right = lo(q, p);
      const wr = [lo(-q, p), lo(q, -p), lo(p, q), fnOpt(`<i>y</i> = ${base}<sup>${q === 0 ? X : P.lin(1, -q).html()}</sup>${p ? ` ${p < 0 ? MINUS : '+'} ${Math.abs(p)}` : ''}`, x => Math.pow(base, x - q) + p), lo(-q, -p)];
      return chooseInv(`関数 <i>y</i> = ${base}<sup>${eH}</sup>${q ? ` ${q < 0 ? MINUS : '+'} ${Math.abs(q)}` : ''} の逆関数を選びなさい。`, f, right, wr, SAMP_T.map(t => Math.abs(t) + q + 0.05),
        { idea: `<i>y</i> = ${base}<sup><i>x</i></sup> と <i>y</i> = ${LG(base, X)} は互いに逆関数。<i>y</i> = … を ${X} について解いて、${X} と <i>y</i> を入れ替える。`,
          hint: `${base}<sup>${eH}</sup> = <i>y</i>${q ? ` ${q < 0 ? '+' : MINUS} ${Math.abs(q)}` : ''} として、両辺の ${base} を底とする対数をとろう。`,
          steps: [`${base}<sup>${eH}</sup> = ${q === 0 ? '<i>y</i>' : lcH([[1, '<i>y</i>'], [-q, '']])}`, `${eH} = ${LG(base, q === 0 ? '<i>y</i>' : `(${lcH([[1, '<i>y</i>'], [-q, '']])})`)}`, `${X} と <i>y</i> を入れ替えて ${right.html}（${X} &gt; ${nstr(q)}）`] });
    },
    () => {   // 逆関数の値 f⁻¹(k)
      const ty = pick(['lin', 'frac', 'exp', 'sqrt']);
      const inv = `<i>f</i><sup>${MINUS}1</sup>`;
      let fH, f, k, m, hintS, stepS;
      if (ty === 'lin') { const a = nz(-4, 4), b = ri(-6, 6); m = ri(-5, 5); k = F_(a * m + b); f = x => a * x + b; fH = lineH(a, b); stepS = `${lineH(a, b).replace(/<i>x<\/i>/g, '<i>a</i>')} = ${fh(k)}`; }
      else if (ty === 'frac') { const a = nz(-3, 3), d = nz(-4, 4), b = ri(-5, 5); if (b === a * d) return null; m = ri(-4, 4); if (m + d === 0) return null; k = F_(a * m + b, m + d); f = x => (a * x + b) / (x + d); fH = fracHTML(lineH(a, b), P.lin(1, d).html()); stepS = `${fracHTML(lcH([[a, '<i>a</i>'], [b, '']]), lcH([[1, '<i>a</i>'], [d, '']]))} = ${fh(k)}`; }
      else if (ty === 'exp') { const base = pick([2, 3]), q = ri(-3, 3); m = ri(-2, 3); k = F_(q).add(m >= 0 ? F_(base ** m) : F_(1, base ** -m)); f = x => Math.pow(base, x) + q; fH = `${base}<sup><i>x</i></sup>${q ? ` ${q < 0 ? MINUS : '+'} ${Math.abs(q)}` : ''}`; stepS = `${base}<sup><i>a</i></sup> = ${fh(k.sub(F_(q)))}`; }
      else { const b = ri(-5, 5), s = ri(0, 5); m = s * s - b; k = F_(s); f = x => x + b < 0 ? NaN : Math.sqrt(x + b); fH = sqH(1, b); stepS = `${sqH(1, b).replace(/<i>x<\/i>/g, '<i>a</i>')} = ${s} → ${P.lin(1, b, 'a').html()} = ${s * s}`; }
      return qNum(`関数 <i>f</i>(${X}) = ${fH} の逆関数を ${inv}(${X}) とするとき、${inv}(${fh(k)}) の値を求めなさい。`, F_(m),
        { idea: `${inv}(<i>b</i>) = <i>a</i> ⇔ <i>f</i>(<i>a</i>) = <i>b</i>。逆関数の式を求めなくても、<i>f</i>(<i>a</i>) = ${fh(k)} となる <i>a</i> を探せばよい。`,
          hint: `${inv}(${fh(k)}) = <i>a</i> とおくと <i>f</i>(<i>a</i>) = ${fh(k)}。この方程式を解こう。`,
          steps: [`${inv}(${fh(k)}) = <i>a</i> とおくと <i>f</i>(<i>a</i>) = ${fh(k)}`, stepS, `<i>a</i> = ${nstr(m)}`],
          verify: v => { const y = f(v.toNumber()); return Number.isFinite(y) && nr(y, k.toNumber(), 1e-9); } });
    },
    () => {   // 合成関数の値
      const a = nz(-3, 3), b = ri(-5, 5), c = ri(-4, 4), t = ri(-3, 3);
      const f = x => a * x + b, g = x => x * x + c, gH = `${X}<sup>2</sup>${c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : ''}`;
      const ty = pick(['fg', 'gf', 'ff']);
      const [nm, val, inner, outer] = ty === 'fg' ? ['(<i>f</i> ∘ <i>g</i>)', f(g(t)), `<i>g</i>(${nstr(t)}) = ${nstr(g(t))}`, `<i>f</i>(${nstr(g(t))}) = ${nstr(f(g(t)))}`]
        : ty === 'gf' ? ['(<i>g</i> ∘ <i>f</i>)', g(f(t)), `<i>f</i>(${nstr(t)}) = ${nstr(f(t))}`, `<i>g</i>(${nstr(f(t))}) = ${nstr(g(f(t)))}`]
        : ['(<i>f</i> ∘ <i>f</i>)', f(f(t)), `<i>f</i>(${nstr(t)}) = ${nstr(f(t))}`, `<i>f</i>(${nstr(f(t))}) = ${nstr(f(f(t)))}`];
      if (Math.abs(val) > 400) return null;
      const exp = ty === 'fg' ? (x => a * (x * x + c) + b) : ty === 'gf' ? (x => (a * x + b) ** 2 + c) : (x => a * (a * x + b) + b);
      return qNum(`<i>f</i>(${X}) = ${lineH(a, b)}，<i>g</i>(${X}) = ${gH} のとき、${nm}(${nstr(t)}) の値を求めなさい。`, F_(val),
        { idea: '(f ∘ g)(x) = f(g(x))。右にある関数を先に計算して、その結果を左の関数に入れる。',
          hint: `${nm}(${nstr(t)}) = ${ty === 'fg' ? `<i>f</i>(<i>g</i>(${nstr(t)}))` : ty === 'gf' ? `<i>g</i>(<i>f</i>(${nstr(t)}))` : `<i>f</i>(<i>f</i>(${nstr(t)}))`}。内側から計算しよう。`,
          steps: [inner, outer], verify: v => nr(v.toNumber(), exp(t), 1e-12) });
    },
    () => {   // 合成関数の式（4択）
      const a = pick([1, 2, 3, -1, -2]), b = nz(-4, 4), c = nz(-4, 4), gf = Math.random() < 0.5;
      const f = x => a * x + b, g = x => x * x + c * x;
      const o = cs => fnOpt(pH(cs), polyF(cs));
      const GF = [a * a, 2 * a * b + c * a, b * b + c * b], FG = [a, a * c, b];
      const right = o(gf ? GF : FG);
      const wr = [o(gf ? FG : GF), o([a * a, 2 * a * b, b * b + c]), o([a, c, b]), o([a * a, c * a, b * b + c * b]), o([a, a * c, a * b]), o([1, c, b])];
      return chooseFn(`<i>f</i>(${X}) = ${lineH(a, b)}，<i>g</i>(${X}) = ${pH([1, c, 0])} のとき、(${gf ? '<i>g</i> ∘ <i>f</i>' : '<i>f</i> ∘ <i>g</i>'})(${X}) を表す式を選びなさい。`, right, wr, x => gf ? g(f(x)) : f(g(x)), SAMP_T,
        { idea: `(${gf ? 'g ∘ f' : 'f ∘ g'})(x) = ${gf ? 'g(f(x))' : 'f(g(x))'}。${gf ? 'g の式の x のところに f(x) を入れる' : 'f の式の x のところに g(x) を入れる'}。`,
          hint: gf ? `<i>g</i>(<i>f</i>(${X})) = (${lineH(a, b)})<sup>2</sup> ${c < 0 ? MINUS : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}(${lineH(a, b)}) を展開しよう。` : `<i>f</i>(<i>g</i>(${X})) = ${a === 1 ? '' : a === -1 ? MINUS : nstr(a)}(${pH([1, c, 0])}) ${b < 0 ? MINUS : '+'} ${Math.abs(b)} を展開しよう。`,
          steps: [gf ? `<i>g</i>(<i>f</i>(${X})) = (${lineH(a, b)})<sup>2</sup> ${c < 0 ? MINUS : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}(${lineH(a, b)})` : `<i>f</i>(<i>g</i>(${X})) = ${a === 1 ? '' : a === -1 ? MINUS : nstr(a)}(${pH([1, c, 0])}) ${b < 0 ? MINUS : '+'} ${Math.abs(b)}`, `= ${right.html}`] });
    });
}

// ======== 体系数学5 第4章 極限（数列の極限・無限級数・関数の極限・連続性） ========
// 自分で決めたこと：
//  ・【発展】T5-4-X1：漸化式 a(n+1) = p a(n) + q（|p| < 1）の極限、はさみうちの原理の応用（Σ の極限、(aⁿ + bⁿ)^(1/n) の極限）。
//  ・【発展】T5-4-X2：中間値の定理で、3次方程式の3つの解がある区間（n < x < n + 1）を見つける、2^x = ax + b の2つの解の区間、区間にある解の個数。
//  ・収束・発散の4択（∞ / −∞ / 振動 / 値）は、作り方で決めた正解を、数列・部分和・関数の値を大きな n や近い x で実際に計算して判定したもの（kindOf）と照らす。
//  ・関数の極限が「右側と左側で一致しない」ものは、選択肢「極限はない（右側極限と左側極限が一致しない）」にした。
//  ・極限値の検算は、数で近づけた値（必要ならリチャードソン補外で誤差を小さく）と比べる。
{
  const LN = `lim<sub>${Ni}→∞</sub>`;
  const LX = a => `lim<sub>${X}→${a}</sub>`;
  const SG = `(${MINUS}1)<sup>${Ni}</sup>`;
  const sgn = n => (n % 2 === 0 ? 1 : -1);
  /** n（または k）の多項式の HTML（係数は高い次数から） */
  const vPoly = (cs, v) => lcH(cs.map((c, i) => { const e = cs.length - 1 - i; return [c, e === 0 ? '' : e === 1 ? v : `${v}<sup>${e}</sup>`]; }));
  const nP = cs => vPoly(cs, Ni), kP = cs => vPoly(cs, Ki);
  const par = s => /[+−]/.test(s.replace(/^−/, '')) ? `(${s})` : s;
  const SIG = (from, top) => `Σ${limH(from, top)}`;
  // ---- 数で判定する極限（検算用） ----
  /** 6つの値（n, n+1, 4n, 4n+1, 16n, 16n+1 での値）から、収束・∞・−∞・振動を判定 */
  const kindOf = v => {
    const [p, q, r, s, t, u] = v, sc = Math.max(1, Math.abs(t));
    if (v.every(Number.isFinite) && Math.abs(t - u) < 1e-4 * sc && Math.abs(r - t) < 1e-2 * sc && Math.abs(s - u) < 1e-2 * sc) return { kind: 'conv', val: (t + u) / 2 };
    const lo = Math.min, hi = Math.max;
    if (lo(t, u) > hi(r, s) + 0.1 && lo(r, s) > hi(p, q) + 0.1 && lo(t, u) > 5) return { kind: 'inf' };
    if (hi(t, u) < lo(r, s) - 0.1 && hi(r, s) < lo(p, q) - 0.1 && hi(t, u) < -5) return { kind: 'minf' };
    return { kind: 'osc' };
  };
  const seqKind = (f, n0 = 1e4) => kindOf([n0, n0 + 1, 4 * n0, 4 * n0 + 1, 16 * n0, 16 * n0 + 1].map(f));
  /** 無限級数 Σ term(k)（k = 1, 2, …）の部分和を実際に足して判定 */
  const serKind = (term, n0 = 1e4) => {
    const at = [n0, n0 + 1, 4 * n0, 4 * n0 + 1, 16 * n0, 16 * n0 + 1], out = []; let s = 0;
    for (let k = 1; k <= 16 * n0 + 1; k++) { s += term(k); if (at.includes(k)) out.push(s); }
    return kindOf(out);
  };
  /** 4つの値（だんだん近づける）から判定 */
  const trend4 = v => {
    const [p, q, r, t] = v;
    if (v.every(Number.isFinite) && Math.abs(r - t) < 1e-4 * Math.max(1, Math.abs(t))) return { kind: 'conv', val: t };
    if (q > p && r > q && t > r && t > 1e4) return { kind: 'inf' };
    if (q < p && r < q && t < r && t < -1e4) return { kind: 'minf' };
    return { kind: 'osc' };
  };
  const fnSide = (f, a, s) => trend4([1e-3, 1e-4, 1e-5, 1e-6].map(h => f(a + s * h)));
  const fnLim = (f, a) => { const R = fnSide(f, a, 1), L = fnSide(f, a, -1); return R.kind === L.kind && (R.kind !== 'conv' || Math.abs(R.val - L.val) < 1e-3 * Math.max(1, Math.abs(R.val))) ? R : { kind: 'none' }; };
  const fnInf = (f, s) => trend4([1e3, 1e4, 1e5, 1e6].map(x => f(s * x)));
  const limMatch = (w, tr) => w.kind === tr.kind && (w.kind !== 'conv' || Math.abs(w.val - tr.val) < 2e-3 * Math.max(1, Math.abs(tr.val)));
  const chooseL = (stem, right, wrongs, tr, o = {}) => qChoice(stem, right, wrongs.filter(w => w && !limMatch(w, tr)), Object.assign({}, o, { verifyOpt: w => limMatch(w, tr) }));
  const cOpt = v => limOpt('conv', fh(v), v.toNumber());
  const INF = limOpt('inf'), MINF = limOpt('minf'), OSC = limOpt('osc');
  const NONE = { html: '極限はない（右側極限と左側極限が一致しない）', key: 'Lnone', kind: 'none' };
  /** リチャードソン補外：f(N) = L + C/N + … のとき L の見積もり */
  const rich = (f, N) => 2 * f(2 * N) - f(N);
  /** x → a の極限の見積もり（両側の平均＋補外。なめらかに近づくときだけ使う） */
  const rlim0 = (f, a = 0, h = 2e-3) => { const g = t => (f(a + t) + f(a - t)) / 2; return (4 * g(h / 2) - g(h)) / 3; };
  const ivS = (lo, hi, loC, hiC) => `${lo === null ? '' : `${fh(lo)} ${loC ? '≦' : '&lt;'} `}${X}${hi === null ? '' : ` ${hiC ? '≦' : '&lt;'} ${fh(hi)}`}`;
  const ivP = (lo, hi, loC, hiC) => t => (lo === null || (loC ? t >= lo - 1e-12 : t > lo + 1e-12)) && (hi === null || (hiC ? t <= hi + 1e-12 : t < hi - 1e-12));
  const memo = f => { const m = new Map(); return t => { if (!m.has(t)) m.set(t, f(t)); return m.get(t); }; };
  const sinH = (a, v = X) => `sin ${a === 1 ? '' : a}${v}`, cosH = (a, v = X) => `cos ${a === 1 ? '' : a}${v}`, tanH = (a, v = X) => `tan ${a === 1 ? '' : a}${v}`;
  const ax = a => a === 1 ? X : a === -1 ? MINUS + X : nstr(a) + X;
  const cst = c => c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : '';
  const sqx = (a, b) => `√(${P.lin(a, b).html()})`;
  const lineH4 = (a, b) => lcH([[a, X], [b, '']]);
  /** n/d を約分して表示（約分できるときだけ「= 約分した数」をつける） */
  /** ± v/den（v の符号を前に出す） */
  const pmf = (v, den) => v === 0 ? '' : `${v < 0 ? MINUS : '+'} ${fracHTML(Math.abs(v), den)}`;
  const qv = (n, d) => { const f = F_(n, d); return f.n === n && f.d === d ? fh(f) : `${fracHTML(nstr(n), nstr(d))} = ${fh(f)}`; };

  gen('T5-4-1',
    () => {   // 収束・発散の判定（4択）
      const ty = pick(['eq', 'up', 'down', 'osc', 'poly', 'alt0']);
      let html, f, cands, st, hint;
      if (ty === 'eq' || ty === 'up' || ty === 'down') {
        const a = nz(-5, 5), d = ri(1, 5), b = ri(-5, 5), c = ri(-5, 5), e = ri(1, 6);
        const num = ty === 'down' ? [a, b] : [a, b, c], den = ty === 'up' ? [d, e] : [d, 0, e];
        html = fracHTML(nP(num), nP(den)); f = n => polyF(num)(n) / polyF(den)(n);
        cands = ty === 'eq' ? [cOpt(F_(a, d)), INF, MINF, OSC, cOpt(F_(d, a)), cOpt(F_(0))]
          : ty === 'up' ? [a > 0 ? INF : MINF, a > 0 ? MINF : INF, cOpt(F_(a, d)), OSC, cOpt(F_(0))] : [cOpt(F_(0)), cOpt(F_(a, d)), INF, MINF, OSC];
        const dd = ty === 'up' ? Ni : `${Ni}<sup>2</sup>`;
        hint = `分子・分母を分母の最高次の項 ${dd} で割ってみよう。`;
        st = `分子・分母を ${dd} で割ると、${ty === 'eq' ? `分子 → ${nstr(a)}，分母 → ${d}` : ty === 'up' ? `分子 → ${a > 0 ? '' : MINUS}∞，分母 → ${d}` : `分子 → 0，分母 → ${d}`}`;
      } else if (ty === 'osc') {
        const a = nz(-4, 4), b = ri(-4, 4), d = ri(1, 4), e = ri(1, 5);
        html = `${SG}·${fracHTML(nP([a, b]), nP([d, e]))}`; f = n => sgn(n) * (a * n + b) / (d * n + e);
        cands = [OSC, cOpt(F_(a, d)), cOpt(F_(0)), INF, MINF];
        hint = `${SG} は 1 と ${MINUS}1 を繰り返す。残りの ${fracHTML(nP([a, b]), nP([d, e]))} の極限を調べよう。`;
        st = `${fracHTML(nP([a, b]), nP([d, e]))} → ${fh(F_(a, d))} なので、偶数番目は ${fh(F_(a, d))}，奇数番目は ${fh(F_(-a, d))} に近づく`;
      } else if (ty === 'poly') {
        const a = nz(-6, 6), b = nz(-3, 3), c = ri(-5, 5);
        html = lcH([[a, Ni], [-b, `${Ni}<sup>2</sup>`], [c, '']]); f = n => a * n - b * n * n + c;
        cands = [b > 0 ? MINF : INF, b > 0 ? INF : MINF, cOpt(F_(0)), OSC, cOpt(F_(a))];
        hint = `いちばん次数の高い ${Ni}<sup>2</sup> でくくってみよう。`;
        st = `<i>a</i><sub><i>n</i></sub> = ${Ni}<sup>2</sup>(${nstr(-b)} ${a < 0 ? MINUS : '+'} ${fracHTML(Math.abs(a), Ni)} …) で、括弧の中 → ${nstr(-b)}`;
      } else {
        const c = nz(-5, 5), d = ri(1, 3), e = ri(0, 4);
        html = `${c < 0 ? MINUS : ''}${fracHTML(`${Math.abs(c)}·${SG}`, nP([d, e]))}`; f = n => c * sgn(n) / (d * n + e);
        cands = [cOpt(F_(0)), OSC, cOpt(F_(c, d)), INF, MINF];
        hint = `${SG} は 1 と ${MINUS}1 を繰り返すけれど、分母はどんどん大きくなるね。`;
        st = `|<i>a</i><sub><i>n</i></sub>| = ${fracHTML(Math.abs(c), nP([d, e]))} → 0`;
      }
      const tr = seqKind(f), right = cands[0];
      return chooseL(`数列 {<i>a</i><sub><i>n</i></sub>} の一般項が <i>a</i><sub><i>n</i></sub> = ${html} のとき、極限を調べなさい。`, right, shuffle(cands.slice(1)), tr,
        { idea: '分数の形は、分母の最高次の項で分子・分母を割ってから n → ∞。(−1)ⁿ がつくと、偶数番目と奇数番目で近づく先が変わることがある。',
          hint, steps: [st, `答え：${right.html}`] });
    },
    () => {   // 分数式の極限
      const ty = pick(['rat', 'rat', 'prod', 'sqrt']);
      let expr, f, ans, hint, steps;
      if (ty === 'rat') {
        const deg = pick([1, 2, 2, 3]), num = [nz(-6, 6)], den = [ri(1, 5)];
        for (let i = 0; i < deg; i++) { num.push(ri(-6, 6)); den.push(ri(-6, 6)); }
        if (den.every((c, i) => i === 0 || c === 0) && Math.random() < 0.5) return null;
        if (polyF(den)(1e5) === 0) return null;
        ans = F_(num[0], den[0]); expr = fracHTML(nP(num), nP(den)); f = n => polyF(num)(n) / polyF(den)(n);
        hint = `分子・分母を ${deg === 1 ? Ni : `${Ni}<sup>${deg}</sup>`} で割ろう。`;
        steps = [`分子・分母を ${deg === 1 ? Ni : `${Ni}<sup>${deg}</sup>`} で割る`, `${fracHTML(1, Ni)} → 0 などを使うと ${qv(num[0], den[0])}`];
      } else if (ty === 'prod') {
        const p = nz(-3, 3), q = ri(-4, 4), r = ri(1, 3), s = ri(-4, 4), d = ri(1, 6), e = ri(1, 6);
        ans = F_(p * r, d); expr = fracHTML(`(${nP([p, q])})(${nP([r, s])})`, nP([d, 0, e]));
        f = n => (p * n + q) * (r * n + s) / (d * n * n + e);
        hint = `分子・分母を ${Ni}<sup>2</sup> で割る。分子は (${nstr(p)} ${pmf(q, Ni)})(${r} ${pmf(s, Ni)}) になるね。`;
        steps = [`= ${LN} ${fracHTML(`(${nstr(p)} ${pmf(q, Ni)})(${r} ${pmf(s, Ni)})`, `${d} + ${fracHTML(e, `${Ni}<sup>2</sup>`)}`)}`, `= ${fracHTML(`${nstr(p)} × ${r}`, d)} = ${fh(ans)}`];
      } else {
        const m = ri(1, 4), b = nz(-5, 5), c = nz(-4, 4), d = ri(1, 5), e = ri(0, 5);
        if (m + c === 0) return null;
        ans = F_(m + c, d); expr = fracHTML(`√(${nP([m * m, 0, b])}) ${c < 0 ? MINUS : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${Ni}`, nP([d, e]));
        f = n => (Math.sqrt(m * m * n * n + b) + c * n) / (d * n + e);
        hint = `分子・分母を ${Ni} で割る。√ の中は ${Ni}<sup>2</sup> で割ることになるよ。`;
        steps = [`分子・分母を ${Ni} で割ると ${fracHTML(`√(${m * m} ${pmf(b, `${Ni}<sup>2</sup>`)}) ${c < 0 ? MINUS : '+'} ${Math.abs(c)}`, `${d} + ${fracHTML(e, Ni)}`)}`, `→ ${fracHTML(`${m} ${c < 0 ? MINUS : '+'} ${Math.abs(c)}`, d)} = ${fh(ans)}`];
      }
      return qNum('次の極限を求めなさい。', ans, { expr: `${LN} ${expr}`, idea: '∞/∞ の形は、分母の最高次の項で分子・分母を割ってから n → ∞ にする（1/n → 0）。', hint, steps,
        verify: v => nr(v.toNumber(), rich(f, 1e5), 1e-6) });
    },
    () => {   // 和の公式を使う数列の極限
      const ty = pick(['k', 'k2', 'k3', 'lin']), c = ri(1, 4), d = ri(-3, 3);
      let expr, ans, sumF, steps, hint;
      if (ty === 'k') { ans = F_(1, 2 * c); expr = fracHTML(`1 + 2 + 3 + … + ${Ni}`, nP([c, 0, d])); sumF = N => { let s = 0; for (let k = 1; k <= N; k++) s += k; return s / (c * N * N + d); };
        hint = `1 + 2 + … + ${Ni} = ${fracHTML('1', '2')}${Ni}(${Ni} + 1)。`; steps = [`分子 = ${fracHTML('1', '2')}${Ni}(${Ni} + 1)`, `分子・分母を ${Ni}<sup>2</sup> で割ると → ${fracHTML(fracHTML(1, 2), c)} = ${fh(ans)}`]; }
      else if (ty === 'k2') { ans = F_(1, 3 * c); expr = fracHTML(`1<sup>2</sup> + 2<sup>2</sup> + … + ${Ni}<sup>2</sup>`, nP([c, 0, d, 0])); sumF = N => { let s = 0; for (let k = 1; k <= N; k++) s += k * k; return s / (c * N ** 3 + d * N); };
        hint = `1<sup>2</sup> + 2<sup>2</sup> + … + ${Ni}<sup>2</sup> = ${fracHTML('1', '6')}${Ni}(${Ni} + 1)(2${Ni} + 1)。`; steps = [`分子 = ${fracHTML('1', '6')}${Ni}(${Ni} + 1)(2${Ni} + 1)`, `分子・分母を ${Ni}<sup>3</sup> で割ると → ${fracHTML(fracHTML(2, 6), c)} = ${fh(ans)}`]; }
      else if (ty === 'k3') { ans = F_(1, 4 * c); expr = fracHTML(`1<sup>3</sup> + 2<sup>3</sup> + … + ${Ni}<sup>3</sup>`, nP([c, 0, 0, 0, d])); sumF = N => { let s = 0; for (let k = 1; k <= N; k++) s += k ** 3; return s / (c * N ** 4 + d); };
        hint = `1<sup>3</sup> + 2<sup>3</sup> + … + ${Ni}<sup>3</sup> = {${fracHTML('1', '2')}${Ni}(${Ni} + 1)}<sup>2</sup>。`; steps = [`分子 = ${fracHTML('1', '4')}${Ni}<sup>2</sup>(${Ni} + 1)<sup>2</sup>`, `分子・分母を ${Ni}<sup>4</sup> で割ると → ${fracHTML(fracHTML(1, 4), c)} = ${fh(ans)}`]; }
      else { const a = nz(-5, 5), b = ri(-5, 5); ans = F_(a, 2 * c); expr = `${fracHTML(1, nP([c, 0, 0]))} ${SIG('<i>k</i>=1', Ni)} (${kP([a, b])})`; sumF = N => { let s = 0; for (let k = 1; k <= N; k++) s += a * k + b; return s / (c * N * N); };
        hint = `${SIG('<i>k</i>=1', Ni)} <i>k</i> = ${fracHTML('1', '2')}${Ni}(${Ni} + 1)，${SIG('<i>k</i>=1', Ni)} 1 = ${Ni}。`; steps = [`${SIG('<i>k</i>=1', Ni)} (${kP([a, b])}) = ${fracHTML(nstr(a), 2)}${Ni}(${Ni} + 1) ${b < 0 ? MINUS : '+'} ${Math.abs(b)}${Ni}`, `${Ni}<sup>2</sup> の係数を比べて → ${fracHTML(fracHTML(nstr(a), 2), c)} = ${fh(ans)}`]; }
      return qNum('次の極限を求めなさい。', ans, { expr: `${LN} ${expr}`, idea: '和の公式（4巻：数列）で分子を n の式にしてから、分母の最高次の項で割る。', hint, steps,
        verify: v => nr(v.toNumber(), rich(sumF, 2000), 1e-5) });
    });

  gen('T5-4-2',
    () => {   // √ の差の極限（有理化）
      const ty = pick(['a', 'a', 'ab', 'n', 'inv']);
      let expr, f, ans, hint, steps;
      if (ty === 'a') {
        const p = pick([1, 1, 2, 3]), a = nz(-8, 8), b = ri(-5, 5);
        ans = F_(a, 2 * p); expr = `(√(${nP([p * p, a, b])}) ${MINUS} ${p === 1 ? '' : p}${Ni})`; f = n => Math.sqrt(p * p * n * n + a * n + b) - p * n;
        hint = `分子・分母に √(${nP([p * p, a, b])}) + ${p === 1 ? '' : p}${Ni} を掛けて有理化しよう。`;
        steps = [`= ${LN} ${fracHTML(nP([a, b]), `√(${nP([p * p, a, b])}) + ${p === 1 ? '' : p}${Ni}`)}`, `分子・分母を ${Ni} で割る → ${fracHTML(nstr(a), `${p} + ${p}`)} = ${fh(ans)}`];
      } else if (ty === 'ab') {
        const a = nz(-6, 6); let b; do { b = nz(-6, 6); } while (b === a);
        ans = F_(a - b, 2); expr = `{√(${nP([1, a, 0])}) ${MINUS} √(${nP([1, b, 0])})}`; f = n => Math.sqrt(n * n + a * n) - Math.sqrt(n * n + b * n);
        hint = `分子・分母に √(${nP([1, a, 0])}) + √(${nP([1, b, 0])}) を掛けよう。`;
        steps = [`= ${LN} ${fracHTML(nP([a - b, 0]), `√(${nP([1, a, 0])}) + √(${nP([1, b, 0])})`)}`, `分子・分母を ${Ni} で割る → ${fracHTML(nstr(a - b), '1 + 1')} = ${fh(ans)}`];
      } else if (ty === 'n') {
        const a = nz(-8, 8);
        ans = F_(a, 2); expr = `${Ni}(√(${nP([1, 0, a])}) ${MINUS} ${Ni})`; f = n => n * (Math.sqrt(n * n + a) - n);
        hint = `括弧の中を有理化すると ${fracHTML(nstr(a), `√(${nP([1, 0, a])}) + ${Ni}`)} になるよ。`;
        steps = [`= ${LN} ${fracHTML(nP([a, 0]), `√(${nP([1, 0, a])}) + ${Ni}`)}`, `分子・分母を ${Ni} で割る → ${fracHTML(nstr(a), '1 + 1')} = ${fh(ans)}`];
      } else {
        const a = nz(-8, 8);
        ans = F_(2, a); expr = fracHTML(1, `√(${nP([1, a, 0])}) ${MINUS} ${Ni}`); f = n => 1 / (Math.sqrt(n * n + a * n) - n);
        hint = `分子・分母に √(${nP([1, a, 0])}) + ${Ni} を掛けよう。`;
        steps = [`= ${LN} ${fracHTML(`√(${nP([1, a, 0])}) + ${Ni}`, nP([a, 0]))}`, `分子・分母を ${Ni} で割る → ${fracHTML('1 + 1', nstr(a))} = ${fh(ans)}`];
      }
      return qNum('次の極限を求めなさい。', ans, { expr: `${LN} ${expr}`, idea: '∞ − ∞ の形は、そのままでは決まらない。√ の差は「分子の有理化」をして分数の形にしてから考える。', hint, steps,
        verify: v => nr(v.toNumber(), rich(f, 1e4), 1e-6) });
    },
    () => {   // 挟みうちの原理
      const ty = pick(['sin', 'cos', 'alt', 'zero']), a = nz(-6, 6), b = ri(1, 5), c = ri(1, 4);
      let expr, f, ans, steps;
      const trig = ty === 'cos' ? `cos ${Ni}` : `sin ${Ni}`, tf = ty === 'cos' ? Math.cos : Math.sin;
      if (ty === 'zero') { ans = F_(0); expr = fracHTML(`${c === 1 ? '' : c}sin ${Ni}`, nP([b, 0])); f = n => c * Math.sin(n) / (b * n);
        steps = [`${MINUS}1 ≦ sin ${Ni} ≦ 1 より ${MINUS}${fracHTML(c, nP([b, 0]))} ≦ ${expr} ≦ ${fracHTML(c, nP([b, 0]))}`, `両端は 0 に収束するので、挟みうちの原理より 0`]; }
      else if (ty === 'alt') { const d = ri(1, 5); ans = F_(a, b); expr = fracHTML(`${nP([a, 0])} + ${c === 1 ? '' : c}${SG}`, nP([b, d])); f = n => (a * n + c * sgn(n)) / (b * n + d);
        steps = [`分子・分母を ${Ni} で割ると ${fracHTML(`${nstr(a)} + ${fracHTML(`${c === 1 ? '' : c}${SG}`, Ni)}`, `${b} + ${fracHTML(d, Ni)}`)}`, `|${fracHTML(`${c === 1 ? '' : c}${SG}`, Ni)}| ≦ ${fracHTML(c, Ni)} → 0（挟みうち）`, `極限は ${fracHTML(nstr(a), b)} = ${fh(ans)}`]; }
      else { const d = ri(1, 5); ans = F_(a, b); expr = fracHTML(`${nP([a, 0, 0])} + ${c === 1 ? '' : c}${Ni} ${trig}`, nP([b, 0, d])); f = n => (a * n * n + c * n * tf(n)) / (b * n * n + d);
        steps = [`分子・分母を ${Ni}<sup>2</sup> で割ると ${fracHTML(`${nstr(a)} + ${fracHTML(`${c === 1 ? '' : c}${trig}`, Ni)}`, `${b} + ${fracHTML(d, `${Ni}<sup>2</sup>`)}`)}`, `${MINUS}1 ≦ ${trig} ≦ 1 より |${fracHTML(`${c === 1 ? '' : c}${trig}`, Ni)}| ≦ ${fracHTML(c, Ni)} → 0（挟みうち）`, `極限は ${fracHTML(nstr(a), b)} = ${fh(ans)}`]; }
      return qNum('次の極限を求めなさい。', ans, { expr: `${LN} ${expr}`,
        idea: 'sin n・cos n・(−1)ⁿ は収束しないが、−1 以上 1 以下におさまる。両側を収束する式で挟む（挟みうちの原理）。', hint: `${ty === 'alt' ? SG : ty === 'cos' ? 'cos ' + Ni : 'sin ' + Ni} は ${MINUS}1 以上 1 以下。${ty === 'zero' ? '' : '分子・分母を分母の最高次の項で割ってから、'}挟みうちの原理を使おう。`, steps,
        verify: v => { const N = 1e7; return nr(v.toNumber(), (f(N) + f(N + 1)) / 2, 1e-5); } });
    },
    () => {   // 極限の性質（和・差・積・商）
      const al = nz(-4, 4); let be; do { be = nz(-4, 4); } while (be === al);
      const ty = pick(['lin', 'prod', 'quot', 'sq']), p = nz(-3, 3), q = nz(-3, 3), r = ri(-4, 4);
      const A = '<i>a</i><sub><i>n</i></sub>', B = '<i>b</i><sub><i>n</i></sub>';
      let expr, g, ans;
      if (ty === 'lin') { expr = lcH([[p, A], [q, B]]); g = (u, w) => p * u + q * w; ans = F_(p * al + q * be); }
      else if (ty === 'prod') { expr = `${A}${B}${cst(r)}`; g = (u, w) => u * w + r; ans = F_(al * be + r); }
      else if (ty === 'quot') { expr = fracHTML(`${A} + ${B}`, `${A} ${MINUS} ${B}`); g = (u, w) => (u + w) / (u - w); ans = F_(al + be, al - be); }
      else { if (be + r === 0) return null; expr = fracHTML(`${A}<sup>2</sup>`, `${B}${cst(r)}`); g = (u, w) => u * u / (w + r); ans = F_(al * al, be + r); }
      return qNum(`数列 {${A}}，{${B}} が ${LN} ${A} = ${nstr(al)}，${LN} ${B} = ${nstr(be)} を満たすとき、次の極限を求めなさい。`, ans, { expr: `${LN} ${expr}`,
        idea: '収束する数列どうしなら、和・差・定数倍・積・商（分母の極限が 0 でない）の極限は、極限値どうしの計算でよい。',
        hint: `${A} を ${nstr(al)}，${B} を ${nstr(be)} に置き換えて計算しよう。`,
        steps: [`${A} → ${nstr(al)}，${B} → ${nstr(be)}`, `${expr.replace(/<i>a<\/i><sub><i>n<\/i><\/sub>/g, `(${nstr(al)})`).replace(/<i>b<\/i><sub><i>n<\/i><\/sub>/g, `(${nstr(be)})`)} = ${fh(ans)}`],
        verify: v => { const n = 1e8; return nr(v.toNumber(), g(al + 1 / n, be - 2 / (n + 1)), 1e-6); } });
    });

  gen('T5-4-3',
    () => {   // c rⁿ + d の極限（4択）
      const R = pick([F_(2), F_(3, 2), F_(4, 3), F_(5, 4), F_(1), F_(2, 3), F_(1, 2), F_(3, 4), F_(-1, 2), F_(-2, 3), F_(-1), F_(-3, 2), F_(-2), F_(-4, 3)]);
      const c = nz(-3, 3), d = ri(-3, 3), r = R.toNumber();
      const rH = R.isInt() && !R.isNeg() ? `${R.n}` : `(${fh(R)})`;
      const term = `${c === 1 ? '' : c === -1 ? MINUS : nstr(c)}${rH}<sup>${Ni}</sup>`, html = `${term}${cst(d)}`;
      const f = n => c * Math.pow(r, n) + d, tr = seqKind(f, 25);
      const right = r > 1 ? (c > 0 ? INF : MINF) : r === 1 ? cOpt(F_(c + d)) : r <= -1 ? OSC : cOpt(F_(d));
      const wr = [cOpt(F_(d)), cOpt(F_(c + d)), INF, MINF, OSC, cOpt(F_(0))].filter(w => w.key !== right.key);
      const kindTxt = r > 1 ? `${fh(R)} &gt; 1 なので ${rH}<sup>${Ni}</sup> → ∞` : r === 1 ? `${rH}<sup>${Ni}</sup> = 1` : r <= -1 ? `${fh(R)} ≦ ${MINUS}1 なので ${rH}<sup>${Ni}</sup> は振動する` : `${MINUS}1 &lt; ${fh(R)} &lt; 1 なので ${rH}<sup>${Ni}</sup> → 0`;
      return chooseL(`数列 {${html}} の極限を調べなさい。`, right, shuffle(wr), tr,
        { idea: '無限等比数列 {rⁿ} は、r > 1 なら ∞ に発散、r = 1 なら 1 に収束、|r| < 1 なら 0 に収束、r ≦ −1 なら振動する。',
          hint: `公比 ${fh(R)} が 1 より大きいか、${MINUS}1 と 1 の間か、${MINUS}1 以下かを見よう。`, steps: [kindTxt, `答え：${right.html}`] });
    },
    () => {   // (α Aⁿ + β Bⁿ)/(γ Aⁿ + δ Bⁿ)
      let A, B; do { A = ri(2, 6); B = ri(1, 5); } while (B >= A);
      const tH = (c, b) => b === 1 ? `${Math.abs(c)}` : Math.abs(c) === b ? `${b}<sup>${Ni}+1</sup>` : Math.abs(c) === 1 ? `${b}<sup>${Ni}</sup>` : `${Math.abs(c)}·${b}<sup>${Ni}</sup>`;
      const two = (c1, b1, c2, b2) => `${c1 < 0 ? MINUS : ''}${tH(c1, b1)} ${c2 < 0 ? MINUS : '+'} ${tH(c2, b2)}`;
      const al = pick([A, 1, 2, -1, 3]), be = pick([B, 1, -1, 2, -B]), ga = pick([1, 2, A, -1]), de = pick([1, -1, B, 2]);
      const sw = Math.random() < 0.3, ans = F_(al, ga);
      const num = sw ? two(be, B, al, A) : two(al, A, be, B), den = two(ga, A, de, B);
      const f = n => (al * A ** n + be * B ** n) / (ga * A ** n + de * B ** n);
      return qNum('次の極限を求めなさい。', ans, { expr: `${LN} ${fracHTML(num, den)}`,
        idea: `いちばん大きい底 ${A} の ${A}<sup>${Ni}</sup> で分子・分母を割る。(${fracHTML(B, A)})<sup>${Ni}</sup> → 0 を使う。`,
        hint: `分子・分母を ${A}<sup>${Ni}</sup> で割ろう。${A}<sup>${Ni}+1</sup> = ${A}·${A}<sup>${Ni}</sup> だよ。`,
        steps: [`分子・分母を ${A}<sup>${Ni}</sup> で割る`, `(${fracHTML(B, A)})<sup>${Ni}</sup> → 0 より ${fracHTML(nstr(al), nstr(ga))} = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), f(150), 1e-9) });
    },
    () => {   // 無限等比数列が収束する x の範囲（4択）
      const c = pick([1, 1, 2]), b = ri(2, 5), a = ri(-4, 4), s = pick([1, -1]);
      if (c === 2 && a % 2 === b % 2 && Math.random() < 0.5) return null;
      const lo = F_(a - b, c), hi = F_(a + b, c), rv = t => s * (c * t - a) / b;
      const rH = `${s < 0 ? MINUS : ''}${fracHTML(P.lin(c, -a).html(), b)}`;
      const truth = memo(t => { const r = rv(t), u = Math.pow(r, 2000), w = Math.pow(r, 2001); return Number.isFinite(u) && Number.isFinite(w) && Math.abs(u - w) < 1e-6; });
      const o = (lC, hC) => ivOpt(ivS(lo, hi, lC, hC), ivP(lo.toNumber(), hi.toNumber(), lC, hC));
      const right = s > 0 ? o(false, true) : o(true, false);
      const pts = GRID(-12, 12, 0.25).concat([lo.toNumber(), hi.toNumber()]);
      return chooseIv(`無限等比数列 {(${rH})<sup>${Ni}</sup>} が収束するような ${X} の値の範囲を選びなさい。`, right, [o(false, false), o(true, true), o(false, true), o(true, false)], truth, pts,
        { idea: '{rⁿ} が収束する ⇔ −1 < r ≦ 1（r = 1 のときは 1 に収束、r = −1 のときは振動）。',
          hint: `${MINUS}1 &lt; ${rH} ≦ 1 を解こう。${s < 0 ? `${MINUS} がついているので、不等号の向きに気をつけて。` : ''}`,
          steps: [`${MINUS}1 &lt; ${rH} ≦ 1`, s > 0 ? `${nstr(-b)} &lt; ${P.lin(c, -a).html()} ≦ ${b}` : `${nstr(-b)} ≦ ${P.lin(c, -a).html()} &lt; ${b}`, `${right.html}`] });
    });

  gen('T5-4-4',
    () => {   // 部分分数分解で和を求める
      const a = pick([1, 1, 1, 2]), m = a === 1 ? pick([1, 1, 2]) : 1, b = a === 1 ? ri(0, 3) : pick([-1, 1]), c = pick([1, 1, 2, 3, 4, 6]);
      let S = F_(0); for (let j = 1; j <= m; j++) S = S.add(F_(1, a * j + b));
      const ans = F_(c, a * m).mul(S), d2 = b + a * m;
      const f1 = kP([a, b]), f2 = kP([a, d2]);
      const den = Math.random() < 0.4 ? kP([a * a, a * (b + d2), b * d2]) : `${par(f1)}${par(f2)}`;
      const term = k => c / ((a * k + b) * (a * k + d2));
      const cf = F_(c, a * m), pf = `${cf.eq(F_(1)) ? '' : fh(cf)}(${fracHTML(1, f1)} ${MINUS} ${fracHTML(1, f2)})`;
      return qNum('次の無限級数の和を求めなさい。', ans, { expr: `${SIG('<i>k</i>=1', '∞')} ${fracHTML(c, den)}`,
        idea: '部分分数に分けて部分和 Sₙ を求めると、隣り合う項が消し合う。そのあと n → ∞ の極限をとる。',
        hint: `${fracHTML(c, `${par(f1)}${par(f2)}`)} = ${pf} と分けよう。`,
        steps: [`${fracHTML(c, `${par(f1)}${par(f2)}`)} = ${pf}`, `部分和 <i>S</i><sub><i>n</i></sub> では、はじめの ${m === 1 ? '1つ' : m + 'つ'}（${Array.from({ length: m }, (_, j) => fracHTML(1, a * (j + 1) + b)).join('，')}）と、おわりの${m === 1 ? '1' : m}つの項だけが残る`,
          `${Ni} → ∞ でおわりの項は 0 に近づくので、和 = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), rich(N => { let s = 0; for (let k = 1; k <= N; k++) s += term(k); return s; }, 2000), 1e-5) });
    },
    () => {   // 部分和 Sₙ（4択）
      const p = ri(0, 3), c = pick([1, 1, 2, 3]), m1 = p + 1;
      const dH = (mm, add) => { const inner = add === 0 ? Ni : `${Ni} + ${add}`; return mm === 1 ? inner : `${mm}(${inner})`; };
      const o = (numH, den, f) => fnOpt(`<i>S</i><sub><i>n</i></sub> = ${fracHTML(numH, den)}`, f);
      const cn = `${c === 1 ? '' : c}${Ni}`;
      const right = o(cn, dH(m1, m1), n => c * n / (m1 * (n + m1)));
      const wr = [o(cn, dH(m1, p), n => c * n / (m1 * (n + p))), o(cn, dH(1, m1), n => c * n / (n + m1)), o(`${c === 1 ? '' : c}(${Ni} + 1)`, dH(m1, m1), n => c * (n + 1) / (m1 * (n + m1))),
        o(c, dH(m1, m1), n => c / (m1 * (n + m1))), o(cn, dH(m1, m1 + 1), n => c * n / (m1 * (n + m1 + 1)))];
      const f1 = kP([1, p]), f2 = kP([1, p + 1]);
      return chooseFn(`無限級数 ${SIG('<i>k</i>=1', '∞')} ${fracHTML(c, `${par(f1)}${par(f2)}`)} の第 ${Ni} 項までの部分和 <i>S</i><sub><i>n</i></sub> を選びなさい。`, right, wr,
        n => { let s = 0; for (let k = 1; k <= n; k++) s += c / ((k + p) * (k + p + 1)); return s; }, SAMP_N,
        { idea: '部分分数に分けて書き並べると、真ん中の項が消し合い、最初と最後だけが残る。',
          hint: `${fracHTML(c, `${par(f1)}${par(f2)}`)} = ${c === 1 ? '' : c}(${fracHTML(1, f1)} ${MINUS} ${fracHTML(1, f2)})。`,
          steps: [`<i>S</i><sub><i>n</i></sub> = ${c === 1 ? '' : c}{(${fracHTML(1, m1)} ${MINUS} ${fracHTML(1, m1 + 1)}) + (${fracHTML(1, m1 + 1)} ${MINUS} ${fracHTML(1, m1 + 2)}) + … + (${fracHTML(1, `${Ni} + ${p}`.replace(' + 0', ''))} ${MINUS} ${fracHTML(1, `${Ni} + ${m1}`)})}`,
            `= ${c === 1 ? '' : c}(${fracHTML(1, m1)} ${MINUS} ${fracHTML(1, `${Ni} + ${m1}`)}) = ${fracHTML(cn, dH(m1, m1))}`] });
    },
    () => {   // 収束・発散の判定（部分和で考える。4択）
      const ty = pick(['tel', 'sqrt', 'log', 'alt']);
      let body, term, cands, st;
      if (ty === 'tel') { const p = ri(0, 3), c = pick([1, 2, 3]); body = fracHTML(c, `${par(kP([1, p]))}${par(kP([1, p + 1]))}`); term = k => c / ((k + p) * (k + p + 1));
        cands = [cOpt(F_(c, p + 1)), INF, OSC, MINF, cOpt(F_(c, p + 2)), cOpt(F_(0))]; st = `<i>S</i><sub><i>n</i></sub> = ${c === 1 ? '' : c}(${fracHTML(1, p + 1)} ${MINUS} ${fracHTML(1, `${Ni} + ${p + 1}`)}) → ${fh(F_(c, p + 1))}`; }
      else if (ty === 'sqrt') { const p = ri(0, 3), neg = Math.random() < 0.3; body = neg ? `(√${p ? `(${kP([1, p])})` : Ki} ${MINUS} √(${kP([1, p + 1])}))` : `(√(${kP([1, p + 1])}) ${MINUS} √${p ? `(${kP([1, p])})` : Ki})`;
        term = k => (neg ? -1 : 1) * (Math.sqrt(k + p + 1) - Math.sqrt(k + p)); cands = [neg ? MINF : INF, cOpt(F_(0)), OSC, neg ? INF : MINF, cOpt(F_(1))];
        st = `<i>S</i><sub><i>n</i></sub> = ${neg ? MINUS : ''}(√(${Ni} + ${p + 1}) ${MINUS} √${p + 1}) → ${neg ? MINUS : ''}∞`; }
      else if (ty === 'log') { body = `log ${fracHTML(`${Ki} + 1`, Ki)}`; term = k => Math.log((k + 1) / k); cands = [INF, cOpt(F_(0)), OSC, MINF, cOpt(F_(1))];
        st = `<i>S</i><sub><i>n</i></sub> = log 2 − log 1 + log 3 − log 2 + … = log(${Ni} + 1) → ∞`; }
      else { const c = pick([1, 2, 3]); body = `${c === 1 ? '' : c}(${MINUS}1)<sup>${Ki}+1</sup>`; term = k => c * (k % 2 ? 1 : -1); cands = [OSC, cOpt(F_(c, 2)), cOpt(F_(0)), INF, cOpt(F_(c))];
        st = `<i>S</i><sub><i>n</i></sub> は ${c}，0，${c}，0，… を繰り返す`; }
      const tr = serKind(term), right = cands[0];
      return chooseL('次の無限級数の収束・発散を調べなさい。収束するときはその和を選びなさい。', right, shuffle(cands.slice(1)), tr, { expr: `${SIG('<i>k</i>=1', '∞')} ${body}`,
        idea: '無限級数は、部分和 Sₙ の極限で調べる。項が 0 に近づいても、和が収束するとはかぎらない。',
        hint: '第 n 項までの部分和 Sₙ を書き並べて、消し合う項を探そう。', steps: [st, `答え：${right.html}`] });
    });

  gen('T5-4-5',
    () => {   // 無限等比級数の和
      const r = pick([F_(1, 2), F_(-1, 2), F_(1, 3), F_(-1, 3), F_(2, 3), F_(-2, 3), F_(1, 4), F_(-1, 4), F_(3, 4), F_(-3, 4), F_(2, 5), F_(-2, 5), F_(3, 5), F_(1, 5)]);
      let a = nz(-9, 9); if (Math.random() < 0.5) a *= r.d;
      if (Math.abs(a) > 40) return null;
      const ans = F_(a).div(F_(1).sub(r)), t1 = F_(a).mul(r), t2 = t1.mul(r);
      const expr = Math.random() < 0.5 ? `${fh(F_(a))} ${t1.isNeg() ? MINUS : '+'} ${fh(t1.abs())} ${t2.isNeg() ? MINUS : '+'} ${fh(t2.abs())} + …`
        : `${SIG('<i>n</i>=1', '∞')} ${nstr(a)}(${fh(r)})<sup><i>n</i>${MINUS}1</sup>`;
      return qNum('次の無限等比級数の和を求めなさい。', ans, { expr,
        idea: '初項 a，公比 r の無限等比級数は、|r| < 1 のとき収束して、和は a/(1 − r)。', hint: `初項は ${nstr(a)}、公比は ${fh(r)}。|公比| &lt; 1 なので収束するよ。`,
        steps: [`初項 ${nstr(a)}，公比 ${fh(r)}（|${fh(r)}| &lt; 1 なので収束）`, `和 = ${fracHTML(nstr(a), `1 ${r.isNeg() ? '+' : MINUS} ${fh(r.abs())}`)} = ${fh(ans)}`],
        verify: v => { let s = 0, t = a; const rr = r.toNumber(); for (let i = 0; i < 4000; i++) { s += t; t *= rr; } return nr(v.toNumber(), s, 1e-9); } });
    },
    () => {   // 無限等比級数が収束する x の範囲（初項が 0 のときも含む）
      const b = ri(2, 4), c = ri(-3, 3);
      let a; do { a = ri(-8, 8); } while (a >= c - b && a <= c + b);
      const fst = P.lin(1, -a).html(), rH = `(${fracHTML(P.lin(1, -c).html(), b)})`;
      const truth = memo(t => { const f0 = t - a, r = (t - c) / b; let s = 0, u = f0, s1 = 0; for (let i = 0; i < 3001; i++) { if (i === 3000) s1 = s; s += u; u *= r; } return Number.isFinite(s) && Number.isFinite(s1) && Math.abs(s - s1) < 1e-7; });
      const lo = c - b, hi = c + b;
      const o = (withA, lC, hC) => { const iv = ivS(F_(lo), F_(hi), lC, hC), ih = withA ? (a < lo ? `${X} = ${nstr(a)}，または ${iv}` : `${iv}，または ${X} = ${nstr(a)}`) : iv;
        return ivOpt(ih, t => (withA && t === a) || ivP(lo, hi, lC, hC)(t)); };
      const right = o(true, false, false);
      return chooseIv('次の無限等比級数が収束するような x の値の範囲を選びなさい。'.replace('x', X), right, [o(false, false, false), o(true, true, true), o(true, false, true), o(true, true, false), o(false, true, true)], truth, GRID(-12, 12, 0.25),
        { expr: `(${fst}) + (${fst})${rH} + (${fst})${rH}<sup>2</sup> + …`,
          idea: '無限等比級数は「初項 = 0」または「−1 < 公比 < 1」のとき収束する。初項が 0 になる場合を忘れないように。',
          hint: `初項は ${fst}、公比は ${rH}。初項 = 0 のときと、${MINUS}1 &lt; 公比 &lt; 1 のときに分けよう。`,
          steps: [`初項 = 0：${X} = ${nstr(a)}（和は 0）`, `${MINUS}1 &lt; ${rH} &lt; 1 → ${nstr(lo)} &lt; ${X} &lt; ${nstr(hi)}`, `合わせて ${right.html}`] });
    },
    () => {   // 循環小数を分数に
      const I = pick([0, 0, 0, 1, 2]), L = pick([0, 0, 1]), R = pick([1, 2, 2, 3]);
      const dg = n => Array.from({ length: n }, () => ri(0, 9)).join('');
      const pre = dg(L); let rep = dg(R);
      if (/^0+$/.test(rep) || /^9+$/.test(rep) || (R > 1 && new Set(rep).size === 1)) return null;
      if (L && pre[L - 1] === rep[R - 1]) return null;
      const den = 10 ** L * (10 ** R - 1), num = Number(pre + rep) - Number(pre || '0');
      const v = F_(I).add(F_(num, den));
      if (v.d > 2000) return null;
      const shown = `${I}.${pre}${rep.repeat(R === 1 ? 5 : R === 2 ? 3 : 2)}…`;
      const want = (I + pre + rep.repeat(30)).slice(0, 24);
      const head = F_(Number(String(I) + pre), 10 ** L), first = F_(Number(rep), 10 ** (L + R));
      return qNum(`循環小数 ${shown}（${rep} が繰り返す）を分数で表しなさい。`, v, {
        idea: '繰り返す部分を、無限等比級数の和とみる。初項 = 繰り返す部分を小数にしたもの、公比 = 1/10<sup>(繰り返す桁数)</sup>。',
        hint: `${'0.' + '0'.repeat(L) + rep} + ${'0.' + '0'.repeat(L + R) + rep} + … の形に分けて、無限等比級数の和の公式を使おう。`,
        steps: [`${shown} = ${L || I ? fh(head) + ' + ' : ''}${fh(first)} + ${fh(first.div(F_(10 ** R)))} + …`,
          `初項 ${fh(first)}，公比 ${fh(F_(1, 10 ** R))} の無限等比級数の和は ${fracHTML(fh(first), `1 ${MINUS} ${fh(F_(1, 10 ** R))}`)} = ${fh(first.div(F_(1).sub(F_(1, 10 ** R))))}`,
          `合わせて ${fh(v)}`],
        verify: w => { if (w.isNeg()) return false; let n = w.n, d = w.d, s = String(Math.floor(n / d)); n %= d; while (s.length < 24) { n *= 10; s += Math.floor(n / d); n %= d; } return s === want; } });
    });

  gen('T5-4-6',
    () => {   // Σ (Pⁿ ± Qⁿ)/Mⁿ
      const M = ri(3, 6); let Pp, Q; do { Pp = ri(1, M - 1); Q = ri(1, M - 1); } while (Pp === Q);
      const sg = pick([1, -1]), neg = Math.random() < 0.25;
      const qb = neg ? -Q : Q, ans = F_(Pp, M - Pp).add(F_(sg * qb, M - qb));
      const pw = (b) => b === 1 ? '1' : b < 0 ? `(${MINUS}${-b})<sup><i>n</i></sup>` : `${b}<sup><i>n</i></sup>`;
      return qNum('次の無限級数の和を求めなさい。', ans, { expr: `${SIG('<i>n</i>=1', '∞')} ${fracHTML(`${pw(Pp)} ${sg < 0 ? MINUS : '+'} ${pw(qb)}`, `${M}<sup><i>n</i></sup>`)}`,
        idea: '2つの無限級数 Σaₙ，Σbₙ がどちらも収束するなら、Σ(aₙ ± bₙ) = Σaₙ ± Σbₙ。2つの無限等比級数に分ける。',
        hint: `${SIG('<i>n</i>=1', '∞')} (${fh(F_(Pp, M))})<sup><i>n</i></sup> ${sg < 0 ? MINUS : '+'} ${SIG('<i>n</i>=1', '∞')} (${fh(F_(qb, M))})<sup><i>n</i></sup> に分けよう。どちらも初項は公比と同じだよ。`,
        steps: [`${SIG('<i>n</i>=1', '∞')} (${fh(F_(Pp, M))})<sup><i>n</i></sup> = ${fracHTML(fh(F_(Pp, M)), `1 ${MINUS} ${fh(F_(Pp, M))}`)} = ${fh(F_(Pp, M - Pp))}`,
          `${SIG('<i>n</i>=1', '∞')} (${fh(F_(qb, M))})<sup><i>n</i></sup> = ${fracHTML(fh(F_(qb, M)), `1 ${qb < 0 ? '+' : MINUS} ${fh(F_(Q, M))}`)} = ${fh(F_(qb, M - qb))}`,
          `和 = ${fh(F_(Pp, M - Pp))} ${sg < 0 ? MINUS : '+'} ${F_(qb, M - qb).isNeg() ? '(' + fh(F_(qb, M - qb)) + ')' : fh(F_(qb, M - qb))} = ${fh(ans)}`],
        verify: v => { let s = 0; for (let n = 1; n <= 3000; n++) s += (Math.pow(Pp / M, n) + sg * Math.pow(qb / M, n)); return nr(v.toNumber(), s, 1e-9); } });
    },
    () => {   // 項が 0 に収束しない → 発散（4択）
      const ty = pick(['lin', 'lin', 'alt', 'geo']);
      let body, term, cands, st;
      if (ty === 'lin') { const a = nz(-4, 4), b = ri(-3, 3), c = ri(1, 3), d = ri(0, 4); body = fracHTML(nP([a, b]), nP([c, d])); term = n => (a * n + b) / (c * n + d);
        cands = [a > 0 ? INF : MINF, cOpt(F_(a, c)), OSC, a > 0 ? MINF : INF, cOpt(F_(0))]; st = `第 ${Ni} 項 → ${fh(F_(a, c))} ≠ 0 なので発散。項は ${a > 0 ? '正' : '負'}の数 ${fh(F_(a, c))} に近づくから、和は ${a > 0 ? '∞' : MINUS + '∞'}`; }
      else if (ty === 'alt') { const a = ri(1, 4), b = ri(1, 4); body = `${SG}${fracHTML(nP([a, 0]), nP([1, b]))}`; term = n => sgn(n) * a * n / (n + b);
        cands = [OSC, cOpt(F_(0)), cOpt(F_(a)), INF, MINF]; st = `|第 ${Ni} 項| → ${a} なので、項は 0 に収束しない → 発散。部分和は正の数と負の数を行ったり来たりして、振動する`; }
      else { const q = ri(3, 6), p = ri(1, q - 1); body = `(${fracHTML(p, q)})<sup><i>n</i></sup>`; term = n => Math.pow(p / q, n);
        cands = [cOpt(F_(p, q - p)), cOpt(F_(0)), INF, OSC, cOpt(F_(p, q))]; st = `公比 ${fracHTML(p, q)} の無限等比級数なので収束し、和は ${fracHTML(fracHTML(p, q), `1 ${MINUS} ${fracHTML(p, q)}`)} = ${fh(F_(p, q - p))}`; }
      const tr = serKind(term), right = cands[0];
      return chooseL('次の無限級数の収束・発散を調べなさい。収束するときはその和を選びなさい。', right, shuffle(cands.slice(1)), tr, { expr: `${SIG('<i>n</i>=1', '∞')} ${body}`,
        idea: '無限級数 Σaₙ が収束するなら aₙ → 0。だから、aₙ が 0 に収束しないなら Σaₙ は発散する（逆は成り立たない）。',
        hint: `まず第 ${Ni} 項の極限を調べよう。0 に近づかないなら発散だよ。`, steps: [st, `答え：${right.html}`] });
    },
    () => {   // Σ(a rⁿ + b/(n(n + m)))
      const r = pick([F_(1, 2), F_(-1, 2), F_(1, 3), F_(2, 3), F_(-1, 3), F_(1, 4), F_(3, 4)]), a = nz(-3, 3), b = nz(-4, 4), m = pick([1, 1, 2]);
      const g = r.div(F_(1).sub(r)), t = m === 1 ? F_(1) : F_(3, 4), ans = F_(a).mul(g).add(F_(b).mul(t));
      const rp = `(${fh(r)})<sup><i>n</i></sup>`;
      const dn = `<i>n</i>(<i>n</i> + ${m})`;
      return qNum('次の無限級数の和を求めなさい。', ans, { expr: `${SIG('<i>n</i>=1', '∞')} {${a === 1 ? '' : a === -1 ? MINUS : nstr(a)}${rp} ${b < 0 ? MINUS : '+'} ${fracHTML(Math.abs(b), dn)}}`,
        idea: 'どちらの無限級数も収束するので、別々に和を求めてから加える（無限級数の性質）。',
        hint: `${SIG('<i>n</i>=1', '∞')} ${rp} は無限等比級数、${SIG('<i>n</i>=1', '∞')} ${fracHTML(1, dn)} は部分分数に分けて求めよう。`,
        steps: [`${SIG('<i>n</i>=1', '∞')} ${rp} = ${fracHTML(fh(r), `1 ${r.isNeg() ? '+' : MINUS} ${fh(r.abs())}`)} = ${fh(g)}`,
          `${SIG('<i>n</i>=1', '∞')} ${fracHTML(1, dn)} = ${m === 1 ? `${SIG('<i>n</i>=1', '∞')} (${fracHTML(1, '<i>n</i>')} ${MINUS} ${fracHTML(1, '<i>n</i> + 1')}) = 1` : `${fracHTML(1, 2)}(1 + ${fracHTML(1, 2)}) = ${fracHTML(3, 4)}`}`,
          `和 = ${nstr(a)} × ${fh(g)} ${b < 0 ? MINUS : '+'} ${Math.abs(b)} × ${fh(t)} = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), rich(N => { let s = 0; const rr = r.toNumber(); for (let n = 1; n <= N; n++) s += a * Math.pow(rr, n) + b / (n * (n + m)); return s; }, 2000), 1e-5) });
    });

  gen('T5-4-X1',
    () => {   // 漸化式 a(n+1) = p a(n) + q の極限
      const p = pick([F_(1, 2), F_(1, 3), F_(2, 3), F_(-1, 2), F_(-1, 3), F_(1, 4), F_(3, 4), F_(-2, 3)]), q = nz(-6, 6), a1 = ri(-5, 5);
      const al = F_(q).div(F_(1).sub(p)), A = '<i>a</i>';
      return qNum(`<i>a</i><sub>1</sub> = ${nstr(a1)}，<i>a</i><sub><i>n</i>+1</sub> = ${lcH([[p, `${A}<sub><i>n</i></sub>`], [q, '']])} で定められる数列 {<i>a</i><sub><i>n</i></sub>} の極限値を求めなさい。`, al,
        { idea: 'α = pα + q を満たす α を使うと、aₙ₊₁ − α = p(aₙ − α)。{aₙ − α} は公比 p の等比数列で、|p| < 1 なので 0 に収束する。',
          hint: `α = ${lcH([[p, 'α'], [q, '']])} を解いて α を求め、<i>a</i><sub><i>n</i>+1</sub> ${MINUS} α = ${fh(p)}(<i>a</i><sub><i>n</i></sub> ${MINUS} α) と変形しよう。`,
          steps: [`α = ${lcH([[p, 'α'], [q, '']])} → α = ${fh(al)}`, `<i>a</i><sub><i>n</i></sub> ${MINUS} ${al.isNeg() ? '(' + fh(al) + ')' : fh(al)} = (${nstr(a1)} ${MINUS} ${al.isNeg() ? '(' + fh(al) + ')' : fh(al)})(${fh(p)})<sup><i>n</i>${MINUS}1</sup>`,
            `|${fh(p)}| &lt; 1 なので (${fh(p)})<sup><i>n</i>${MINUS}1</sup> → 0。よって極限値は ${fh(al)}`],
          verify: v => { let x = a1; const pp = p.toNumber(); for (let i = 0; i < 400; i++) x = pp * x + q; return nr(v.toNumber(), x, 1e-9); } });
    },
    () => {   // 挟みうち：Σ の極限
      const ty = pick(['rat', 'sqrt']);
      if (ty === 'rat') {
        const a = ri(1, 5), b = ri(1, 4), ans = F_(a, b), S = N => { let s = 0; for (let k = 1; k <= N; k++) s += a * N / (b * N * N + k); return s; };
        const tm = fracHTML(`${a === 1 ? '' : a}${Ni}`, `${b === 1 ? '' : b}${Ni}<sup>2</sup> + <i>k</i>`);
        return qNum('次の極限を求めなさい。', ans, { expr: `${LN} ${SIG('<i>k</i>=1', Ni)} ${tm}`,
          idea: '和のままでは計算できないので、いちばん小さい項・いちばん大きい項で挟む（挟みうちの原理）。',
          hint: `<i>k</i> = 1，2，…，${Ni} なので ${fracHTML(`${a === 1 ? '' : a}${Ni}`, `${b === 1 ? '' : b}${Ni}<sup>2</sup> + ${Ni}`)} ≦ ${tm} ≦ ${fracHTML(`${a === 1 ? '' : a}${Ni}`, `${b === 1 ? '' : b}${Ni}<sup>2</sup> + 1`)}。${Ni} 個たそう。`,
          steps: [`${fracHTML(`${a === 1 ? '' : a}${Ni}<sup>2</sup>`, `${b === 1 ? '' : b}${Ni}<sup>2</sup> + ${Ni}`)} ≦ ${SIG('<i>k</i>=1', Ni)} ${tm} ≦ ${fracHTML(`${a === 1 ? '' : a}${Ni}<sup>2</sup>`, `${b === 1 ? '' : b}${Ni}<sup>2</sup> + 1`)}`,
            `両端はどちらも ${fracHTML(a, b)} に収束する`, `挟みうちの原理より ${fh(ans)}`],
          verify: v => nr(v.toNumber(), rich(S, 2000), 1e-5) });
      }
      const b = ri(1, 4), c = ri(1, 5), ans = F_(c, b), S = N => { let s = 0; for (let k = 1; k <= N; k++) s += c / Math.sqrt(b * b * N * N + k); return s; };
      const tm = fracHTML(c, `√(${b * b === 1 ? '' : b * b}${Ni}<sup>2</sup> + <i>k</i>)`);
      return qNum('次の極限を求めなさい。', ans, { expr: `${LN} ${SIG('<i>k</i>=1', Ni)} ${tm}`,
        idea: '和のままでは計算できないので、いちばん小さい項・いちばん大きい項で挟む（挟みうちの原理）。',
        hint: `${fracHTML(c, `√(${b * b === 1 ? '' : b * b}${Ni}<sup>2</sup> + ${Ni})`)} ≦ ${tm} ≦ ${fracHTML(c, `√(${b * b === 1 ? '' : b * b}${Ni}<sup>2</sup> + 1)`)}。${Ni} 個たそう。`,
        steps: [`${fracHTML(`${c}${Ni}`, `√(${b * b === 1 ? '' : b * b}${Ni}<sup>2</sup> + ${Ni})`)} ≦ ${SIG('<i>k</i>=1', Ni)} ${tm} ≦ ${fracHTML(`${c}${Ni}`, `√(${b * b === 1 ? '' : b * b}${Ni}<sup>2</sup> + 1)`)}`,
          `両端はどちらも ${fracHTML(c, b)} に収束する`, `挟みうちの原理より ${fh(ans)}`],
        verify: v => nr(v.toNumber(), rich(S, 2000), 1e-5) });
    },
    () => {   // 挟みうち：(aⁿ + bⁿ (+ cⁿ))^(1/n)
      const k = pick([2, 2, 3]), bs = []; while (bs.length < k) { const t = ri(2, 7); if (!bs.includes(t)) bs.push(t); }
      const M = Math.max(...bs), inner = bs.map(b => `${b}<sup>${Ni}</sup>`).join(' + ');
      const est = (() => { const n = 1e6; return M * Math.exp(Math.log(bs.reduce((s, b) => s + Math.pow(b / M, n), 0)) / n); })();
      return qNum('次の極限を求めなさい。', F_(M), { expr: `${LN} (${inner})<sup>${fracHTML(1, Ni)}</sup>`,
        idea: `いちばん大きい ${M}<sup>${Ni}</sup> を使って挟む：${M}<sup>${Ni}</sup> ≦ ${inner} ≦ ${k} × ${M}<sup>${Ni}</sup>。`,
        hint: `${M}<sup>${Ni}</sup> ≦ ${inner} ≦ ${k}·${M}<sup>${Ni}</sup> の各辺を ${fracHTML(1, Ni)} 乗しよう。${k}<sup>${fracHTML(1, Ni)}</sup> → 1 だよ。`,
        steps: [`${M} ≦ (${inner})<sup>${fracHTML(1, Ni)}</sup> ≦ ${k}<sup>${fracHTML(1, Ni)}</sup> × ${M}`, `${k}<sup>${fracHTML(1, Ni)}</sup> → 1 なので、右端も ${M} に収束`, `挟みうちの原理より ${M}`],
        verify: v => nr(v.toNumber(), est, 1e-5) });
    });

  gen('T5-4-7',
    () => {   // x → a の極限（約分）
      const ty = pick(['q', 'r', 'cube', 'inv']), a = nz(-3, 3);
      let expr, f, ans, at, hint, steps;
      if (ty === 'q') { at = a; ans = F_(2, 3 * a); expr = fracHTML(px(1, 0, -a * a).html(), px(1, 0, 0, -(a ** 3)).html()); f = x => (x * x - a * a) / (x ** 3 - a ** 3);
        hint = `分子 = (${P.lin(1, -a).html()})(${P.lin(1, a).html()})，分母 = (${P.lin(1, -a).html()})(${px(1, a, a * a).html()})。`;
        steps = [`= ${LX(nstr(a))} ${fracHTML(P.lin(1, a).html(), px(1, a, a * a).html())}`, `= ${fracHTML(nstr(2 * a), 3 * a * a)} = ${fh(ans)}`]; }
      else if (ty === 'r') { let b; do { b = nz(-4, 4); } while (b === -a); at = a; ans = F_(a + b, 2 * a); expr = fracHTML(px(1, b - a, -a * b).html(), px(1, 0, -a * a).html()); f = x => (x * x + (b - a) * x - a * b) / (x * x - a * a);
        hint = `分子 = (${P.lin(1, -a).html()})(${P.lin(1, b).html()})，分母 = (${P.lin(1, -a).html()})(${P.lin(1, a).html()})。`;
        steps = [`= ${LX(nstr(a))} ${fracHTML(P.lin(1, b).html(), P.lin(1, a).html())}`, `= ${fracHTML(`${nstr(a)} + ${pn(b)}`, `${nstr(a)} + ${pn(a)}`)} = ${fh(ans)}`]; }
      else if (ty === 'cube') { at = 0; const A3 = a ** 3; ans = F_(3 * a * a); expr = fracHTML(`(${P.lin(1, a).html()})<sup>3</sup> ${A3 < 0 ? '+' : MINUS} ${Math.abs(A3)}`, X); f = x => ((x + a) ** 3 - A3) / x;
        hint = `分子を展開すると ${px(1, 3 * a, 3 * a * a, 0).html()} になるよ。`;
        steps = [`分子 = ${px(1, 3 * a, 3 * a * a, 0).html()} = ${X}(${px(1, 3 * a, 3 * a * a).html()})`, `= ${LX('0')} (${px(1, 3 * a, 3 * a * a).html()}) = ${fh(ans)}`]; }
      else { at = 0; ans = F_(-1, a * a); expr = fracHTML(`${fracHTML(1, P.lin(1, a).html())} ${a < 0 ? '+' : MINUS} ${fracHTML(1, Math.abs(a))}`, X); f = x => (1 / (x + a) - 1 / a) / x;
        hint = `分子を通分すると ${fracHTML(MINUS + X, `${pn(a)}(${P.lin(1, a).html()})`)} になるよ。`;
        steps = [`分子 = ${fracHTML(`${nstr(a)} ${MINUS} (${P.lin(1, a).html()})`, `${pn(a)}(${P.lin(1, a).html()})`)} = ${fracHTML(MINUS + X, `${pn(a)}(${P.lin(1, a).html()})`)}`, `= ${LX('0')} ${fracHTML(MINUS + '1', `${pn(a)}(${P.lin(1, a).html()})`)} = ${fh(ans)}`]; }
      return qNum('次の極限値を求めなさい。', ans, { expr: `${LX(nstr(at))} ${expr}`, idea: '0/0 の形は、因数分解・通分などで 0 になる因数を約分してから x を近づける。', hint, steps,
        verify: v => nr(v.toNumber(), rlim0(f, at), 1e-7) });
    },
    () => {   // x → a の極限（有理化）
      const q = ri(1, 5), r = ri(-3, 3), b = q * q - r, ty = pick(['n', 'd', 'two']);
      let expr, f, ans, at = r, steps;
      if (ty === 'n') { ans = F_(1, 2 * q); expr = fracHTML(`${sqx(1, b)} ${MINUS} ${q}`, P.lin(1, -r).html()); f = x => (Math.sqrt(x + b) - q) / (x - r);
        steps = [`分子・分母に ${sqx(1, b)} + ${q} を掛ける`, `= ${LX(nstr(r))} ${fracHTML(P.lin(1, -r).html(), `(${P.lin(1, -r).html()})(${sqx(1, b)} + ${q})`)} = ${LX(nstr(r))} ${fracHTML(1, `${sqx(1, b)} + ${q}`)}`, `= ${fracHTML(1, `${q} + ${q}`)} = ${fh(ans)}`]; }
      else if (ty === 'd') { ans = F_(2 * q); expr = fracHTML(P.lin(1, -r).html(), `${sqx(1, b)} ${MINUS} ${q}`); f = x => (x - r) / (Math.sqrt(x + b) - q);
        steps = [`分子・分母に ${sqx(1, b)} + ${q} を掛ける`, `= ${LX(nstr(r))} (${sqx(1, b)} + ${q})`, `= ${q} + ${q} = ${fh(ans)}`]; }
      else { at = 0; ans = F_(1, q); expr = fracHTML(`${sqx(1, q * q)} ${MINUS} ${sqx(-1, q * q)}`, X); f = x => (Math.sqrt(q * q + x) - Math.sqrt(q * q - x)) / x;
        steps = [`分子・分母に ${sqx(1, q * q)} + ${sqx(-1, q * q)} を掛けると 分子 = 2${X}`, `= ${LX('0')} ${fracHTML(2, `${sqx(1, q * q)} + ${sqx(-1, q * q)}`)}`, `= ${fracHTML(2, `${q} + ${q}`)} = ${fh(ans)}`]; }
      return qNum('次の極限値を求めなさい。', ans, { expr: `${LX(nstr(at))} ${expr}`, idea: '√ を含む 0/0 の形は、√ のある側を有理化して 0 になる因数を約分する。',
        hint: '(√A − B)(√A + B) = A − B² を使って、√ のある側を有理化しよう。', steps,
        verify: v => nr(v.toNumber(), rlim0(f, at), 1e-7) });
    },
    () => {   // 右側極限・左側極限（4択）
      const a = nz(-3, 3), c = nz(-4, 4), ty = pick(['side', 'sq', 'two', 'abs', 'absSide', 'step']), s = pick([1, -1]);
      const xa = P.lin(1, -a).html(), sideH = `${nstr(a)}${s > 0 ? '+' : MINUS}0`;
      let expr, lim, f, side, cands, st;
      if (ty === 'side') { f = x => c / (x - a); side = true; expr = `${c < 0 ? MINUS : ''}${fracHTML(Math.abs(c), xa)}`; cands = [c * s > 0 ? INF : MINF, c * s > 0 ? MINF : INF, NONE, cOpt(F_(0))];
        st = `${X} → ${sideH} のとき ${xa} は ${s > 0 ? '正' : '負'}の値をとって 0 に近づく`; }
      else if (ty === 'sq') { f = x => c / ((x - a) * (x - a)); side = false; expr = `${c < 0 ? MINUS : ''}${fracHTML(Math.abs(c), `(${xa})<sup>2</sup>`)}`; cands = [c > 0 ? INF : MINF, c > 0 ? MINF : INF, NONE, cOpt(F_(0))];
        st = `(${xa})<sup>2</sup> は右からでも左からでも正の値をとって 0 に近づく`; }
      else if (ty === 'two') { f = x => c / (x - a); side = false; expr = `${c < 0 ? MINUS : ''}${fracHTML(Math.abs(c), xa)}`; cands = [NONE, INF, MINF, cOpt(F_(0))];
        st = `右側極限は ${c > 0 ? '∞' : MINUS + '∞'}，左側極限は ${c > 0 ? MINUS + '∞' : '∞'} で一致しない`; }
      else if (ty === 'abs') { f = x => (x * x - a * a) / Math.abs(x - a); side = false; expr = fracHTML(px(1, 0, -a * a).html(), `|${xa}|`); cands = [NONE, cOpt(F_(2 * a)), cOpt(F_(-2 * a)), INF, cOpt(F_(0))];
        st = `右側では ${P.lin(1, a).html()} → ${2 * a}，左側では ${MINUS}(${P.lin(1, a).html()}) → ${nstr(-2 * a)} で一致しない`; }
      else if (ty === 'absSide') { f = x => (x * x - a * a) / Math.abs(x - a); side = true; expr = fracHTML(px(1, 0, -a * a).html(), `|${xa}|`); cands = [cOpt(F_(2 * a * s)), cOpt(F_(-2 * a * s)), NONE, INF, MINF];
        st = `${X} &gt; ${nstr(a)} では |${xa}| = ${xa}、${X} &lt; ${nstr(a)} では |${xa}| = ${MINUS}(${xa})。${s > 0 ? '右' : '左'}側なので ${s > 0 ? '' : MINUS + '('}${P.lin(1, a).html()}${s > 0 ? '' : ')'} → ${nstr(2 * a * s)}`; }
      else { f = x => c * Math.abs(x - a) / (x - a); side = true; expr = `${c < 0 ? MINUS : ''}${fracHTML(`${Math.abs(c) === 1 ? '' : Math.abs(c)}|${xa}|`, xa)}`; cands = [cOpt(F_(c * s)), cOpt(F_(-c * s)), NONE, INF, cOpt(F_(0))];
        st = `${X} ${s > 0 ? '&gt;' : '&lt;'} ${nstr(a)} では |${xa}| = ${s > 0 ? '' : MINUS + '('}${xa}${s > 0 ? '' : ')'} なので、値はつねに ${nstr(c * s)}`; }
      const tr = side ? fnSide(f, a, s) : fnLim(f, a), right = cands[0];
      return chooseL('次の極限を調べなさい。', right, shuffle(cands.slice(1)), tr, { expr: `${LX(side ? sideH : nstr(a))} ${expr}`,
        idea: 'x → a + 0 は右から、x → a − 0 は左から近づける。右側極限と左側極限が一致するときだけ、x → a の極限がある。分母 → 0、分子 → 0 でないときは ±∞ か、極限がない。',
        hint: side ? `${X} が ${nstr(a)} より少し${s > 0 ? '大きい' : '小さい'}とき、分母・分子の符号がどうなるかを考えよう。` : '右から近づけたときと、左から近づけたときを別々に考えよう。',
        steps: [st, `答え：${right.html}`] });
    },
    () => {   // 極限値が有限になる定数
      if (Math.random() < 0.5) {
        const q = ri(1, 5), r = ri(-3, 3), p = q * q - r, L = F_(1, 2 * q);
        return qMulti(`等式 ${LX(nstr(r))} ${fracHTML(`√(${X} + <i>a</i>) ${MINUS} <i>b</i>`, P.lin(1, -r).html())} = ${fh(L)} が成り立つように、定数 <i>a</i>，<i>b</i> の値を求めなさい。`,
          [{ label: '<i>a</i>', answer: F_(p) }, { label: '<i>b</i>', answer: F_(q) }],
          { idea: '分母 → 0 なので、極限が有限になるには分子 → 0 が必要（必要条件）。そこから a と b の関係を出し、極限を計算して決める。',
            hint: `分子 → 0 より √(${nstr(r)} + <i>a</i>) = <i>b</i>。このとき分子を有理化すると、極限は ${fracHTML(1, '2<i>b</i>')} になるよ。`,
            steps: [`分子 → 0 より √(${nstr(r)} + <i>a</i>) = <i>b</i>`, `有理化すると 極限 = ${LX(nstr(r))} ${fracHTML(1, `√(${X} + <i>a</i>) + <i>b</i>`)} = ${fracHTML(1, '2<i>b</i>')}`, `${fracHTML(1, '2<i>b</i>')} = ${fh(L)} → <i>b</i> = ${q}，<i>a</i> = ${q * q} ${MINUS} ${pn(r)} = ${p}`],
            verify: ([A, B]) => { const aa = A.toNumber(), bb = B.toNumber(); if (r + aa < 0 || Math.abs(Math.sqrt(r + aa) - bb) > 1e-9) return false; return nr(rlim0(x => (Math.sqrt(x + aa) - bb) / (x - r), r), L.toNumber(), 1e-6); } });
      }
      const q = ri(1, 4), L = F_(nz(-6, 6), pick([1, 1, 2])), aa = L.mul(F_(2 * q));
      if (!aa.isInt()) return null;
      return qMulti(`等式 ${LX('0')} ${fracHTML(`√(<i>a</i>${X} + <i>b</i>) ${MINUS} ${q}`, X)} = ${fh(L)} が成り立つように、定数 <i>a</i>，<i>b</i> の値を求めなさい。`,
        [{ label: '<i>a</i>', answer: aa }, { label: '<i>b</i>', answer: F_(q * q) }],
        { idea: '分母 → 0 なので、極限が有限になるには分子 → 0 が必要（必要条件）。そこから b を決め、有理化して極限を計算する。',
          hint: `${X} → 0 で分子 → 0 なので √<i>b</i> = ${q}。`,
          steps: [`分子 → 0 より √<i>b</i> = ${q} → <i>b</i> = ${q * q}`, `有理化すると 極限 = ${LX('0')} ${fracHTML('<i>a</i>', `√(<i>a</i>${X} + ${q * q}) + ${q}`)} = ${fracHTML('<i>a</i>', 2 * q)}`, `${fracHTML('<i>a</i>', 2 * q)} = ${fh(L)} → <i>a</i> = ${fh(aa)}`],
          verify: ([A, B]) => { const a1 = A.toNumber(), b1 = B.toNumber(); if (b1 < 0 || Math.abs(Math.sqrt(b1) - q) > 1e-9) return false; return nr(rlim0(x => (Math.sqrt(a1 * x + b1) - q) / x, 0, 1e-3), L.toNumber(), 1e-6); } });
    });

  gen('T5-4-8',
    () => {   // x → ±∞ の極限（分数式・√）
      const s = pick([1, -1]), inf = s > 0 ? '∞' : MINUS + '∞';
      if (Math.random() < 0.5) {
        const deg = pick([1, 2, 2, 3]), num = [nz(-6, 6)], den = [ri(1, 5)];
        for (let i = 0; i < deg; i++) { num.push(ri(-6, 6)); den.push(ri(-6, 6)); }
        const ans = F_(num[0], den[0]), f = x => polyF(num)(x) / polyF(den)(x);
        return qNum('次の極限を求めなさい。', ans, { expr: `${LX(inf)} ${fracHTML(pH(num), pH(den))}`,
          idea: '分母の最高次の項で分子・分母を割る。1/x → 0（x → ±∞）。', hint: `分子・分母を ${deg === 1 ? X : `${X}<sup>${deg}</sup>`} で割ろう。`,
          steps: [`分子・分母を ${deg === 1 ? X : `${X}<sup>${deg}</sup>`} で割る`, `→ ${qv(num[0], den[0])}`],
          verify: v => nr(v.toNumber(), rich(t => f(s * t), 1e5), 1e-6) });
      }
      const m = ri(1, 3), a = nz(-6, 6), b = ri(-5, 5), c = ri(1, 9), ans = F_(s * a, m);
      const f = x => (a * x + b) / Math.sqrt(m * m * x * x + c);
      return qNum('次の極限を求めなさい。', ans, { expr: `${LX(inf)} ${fracHTML(lineH4(a, b), `√(${pH([m * m, 0, c])})`)}`,
        idea: s > 0 ? '分子・分母を x で割る。x > 0 のとき √(x²) = x。' : 'x → −∞ では x < 0 なので √(x²) = −x。x = −t と置き換えると安全。',
        hint: s > 0 ? `分子・分母を ${X} で割ろう。√ の中は ${X}<sup>2</sup> で割ることになる。` : `${X} = ${MINUS}<i>t</i> とおくと、<i>t</i> → ∞ の極限になるよ。√(${X}<sup>2</sup>) = ${MINUS}${X} に注意。`,
        steps: s > 0 ? [`分子・分母を ${X} で割ると ${fracHTML(`${nstr(a)} ${pmf(b, X)}`, `√(${m * m} + ${fracHTML(c, `${X}<sup>2</sup>`)})`)}`, `→ ${qv(a, m)}`]
          : [`${X} = ${MINUS}<i>t</i> とおくと ${fracHTML(lcH([[-a, '<i>t</i>'], [b, '']]), `√(${lcH([[m * m, '<i>t</i><sup>2</sup>'], [c, '']])})`)}（<i>t</i> → ∞）`, `分子・分母を <i>t</i> で割る → ${qv(-a, m)}`],
        verify: v => nr(v.toNumber(), rich(t => f(s * t), 1e5), 1e-6) });
    },
    () => {   // √ の差（x → ±∞）
      const s = pick([1, -1]), m = pick([1, 1, 2, 3]), a = nz(-8, 8), b = ri(-5, 5);
      const f = x => Math.sqrt(m * m * x * x + a * x + b) - s * m * x;
      const expr = `${LX(s > 0 ? '∞' : MINUS + '∞')} (√(${pH([m * m, a, b])}) ${s > 0 ? MINUS : '+'} ${m === 1 ? '' : m}${X})`;
      const res = s > 0 ? F_(a, 2 * m) : F_(-a, 2 * m);   // x → −∞ では x = −t とおくと −a/(2m)
      return qNum('次の極限を求めなさい。', res, { expr,
        idea: '∞ − ∞ の形は、分子の有理化をして分数の形にする。x → −∞ のときは x = −t とおいて t → ∞ にすると間違えにくい。',
        hint: s > 0 ? `分子・分母に √(${pH([m * m, a, b])}) + ${m === 1 ? '' : m}${X} を掛けよう。` : `${X} = ${MINUS}<i>t</i> とおくと √(${lcH([[m * m, '<i>t</i><sup>2</sup>'], [-a, '<i>t</i>'], [b, '']])}) ${MINUS} ${m === 1 ? '' : m}<i>t</i>（<i>t</i> → ∞）になるよ。`,
        steps: s > 0 ? [`= ${LX('∞')} ${fracHTML(pH([a, b]), `√(${pH([m * m, a, b])}) + ${m === 1 ? '' : m}${X}`)}`, `分子・分母を ${X} で割る → ${fracHTML(nstr(a), `${m} + ${m}`)} = ${fh(res)}`]
          : [`${X} = ${MINUS}<i>t</i> とおくと ${LX('∞').replace(X, '<i>t</i>')} (√(${lcH([[m * m, '<i>t</i><sup>2</sup>'], [-a, '<i>t</i>'], [b, '']])}) ${MINUS} ${m === 1 ? '' : m}<i>t</i>)`, `有理化して <i>t</i> で割る → ${fracHTML(nstr(-a), `${m} + ${m}`)} = ${fh(res)}`],
        verify: v => nr(v.toNumber(), rich(t => f(s * t), 1e4), 1e-6) });
    },
    () => {   // 指数・対数の極限
      if (Math.random() < 0.55) {
        let A, B; do { A = ri(2, 5); B = ri(1, 4); } while (B >= A);
        const s = pick([1, -1]), tH = (c, b) => Math.abs(c) === b && b > 1 ? `${b}<sup>${X}+1</sup>` : Math.abs(c) === 1 ? (b === 1 ? '1' : `${b}<sup>${X}</sup>`) : b === 1 ? `${Math.abs(c)}` : `${Math.abs(c)}·${b}<sup>${X}</sup>`;
        const two = (c1, b1, c2, b2) => `${c1 < 0 ? MINUS : ''}${tH(c1, b1)} ${c2 < 0 ? MINUS : '+'} ${tH(c2, b2)}`;
        const al = pick([A, 1, 2, -1]), be = pick([B > 1 ? B : 2, 1, -1, 3]), ga = pick([1, 2, A, -1]), de = pick([1, 2, -1, B > 1 ? B : 3]);
        const ans = s > 0 ? F_(al, ga) : F_(be, de), f = x => (al * A ** x + be * B ** x) / (ga * A ** x + de * B ** x);
        if (!Number.isFinite(f(s * 150))) return null;
        const big = s > 0 ? A : B;
        return qNum('次の極限を求めなさい。', ans, { expr: `${LX(s > 0 ? '∞' : MINUS + '∞')} ${fracHTML(two(al, A, be, B), two(ga, A, de, B))}`,
          idea: s > 0 ? `${X} → ∞ では底の大きい ${A}<sup>${X}</sup> がいちばん大きくなる。分子・分母を ${A}<sup>${X}</sup> で割る。` : `${X} → ${MINUS}∞ では、底の小さい ${B === 1 ? '1（定数）' : B + '<sup>' + X + '</sup>'} のほうが ${A}<sup>${X}</sup> より大きい（${A}<sup>${X}</sup> のほうが速く 0 に近づく）。分子・分母をそれで割る。`,
          hint: s > 0 ? `分子・分母を ${A}<sup>${X}</sup> で割ると (${fracHTML(B, A)})<sup>${X}</sup> → 0 が使えるよ。` : `分子・分母を ${big === 1 ? '1' : big + '<sup>' + X + '</sup>'} で割ると (${fracHTML(A, B)})<sup>${X}</sup> → 0（${X} → ${MINUS}∞）が使えるよ。`,
          steps: [`分子・分母を ${big === 1 ? '1' : big + '<sup>' + X + '</sup>'} で割る`, `${s > 0 ? `(${fracHTML(B, A)})<sup>${X}</sup> → 0` : `(${fracHTML(A, B)})<sup>${X}</sup> → 0`} より ${fh(ans)}`],
          verify: v => nr(v.toNumber(), f(s * 150), 1e-9) });
      }
      const base = pick([2, 3]), k = ri(-2, 3); let a, c;
      if (k >= 0) { c = pick([1, 2, 3]); a = c * base ** k; } else { a = pick([1, 2, 3]); c = a * base ** -k; }
      if (a > 60 || c > 60) return null;
      const b = nz(-5, 5), d = ri(-5, 5), f = x => Math.log((a * x + b) / (c * x + d)) / Math.log(base);
      return qNum('次の極限を求めなさい。', F_(k), { expr: `${LX('∞')} {${LG(base, `(${lineH4(a, b)})`)} ${MINUS} ${LG(base, `(${lineH4(c, d)})`)}}`,
        idea: 'log の差は log の商にまとめる。中の分数の極限を求めてから log をとる（log は連続な関数）。',
        hint: `${LG(base, '<i>M</i>')} ${MINUS} ${LG(base, '<i>N</i>')} = ${LG(base, fracHTML('<i>M</i>', '<i>N</i>'))}。`,
        steps: [`= ${LX('∞')} ${LG(base, fracHTML(lineH4(a, b), lineH4(c, d)))}`, `${fracHTML(lineH4(a, b), lineH4(c, d))} → ${fh(F_(a, c))}`, `${LG(base, fh(F_(a, c)))} = ${nstr(k)}`],
        verify: v => nr(v.toNumber(), f(1e9), 1e-6) });
    },
    () => {   // x → ±∞ の極限（4択）
      const ty = pick(['poly', 'rat', 'osc', 'conv']), s = pick([1, -1]);
      let html, f, cands, at = s, st;
      if (ty === 'poly') { const a = nz(-3, 3), b = ri(-5, 5), c = ri(-5, 5); html = pH([a, b, 0, c]); f = x => a * x ** 3 + b * x * x + c; const pos = a * s > 0;
        cands = [pos ? INF : MINF, pos ? MINF : INF, OSC, cOpt(F_(0))]; st = `${X}<sup>3</sup> でくくると ${X}<sup>3</sup>(${nstr(a)} + …)。${X}<sup>3</sup> → ${s > 0 ? '∞' : MINUS + '∞'}`; }
      else if (ty === 'rat') { const a = nz(-4, 4), b = ri(1, 5), c = ri(1, 3), d = ri(-4, 4); html = fracHTML(pH([a, 0, b]), pH([c, d])); f = x => (a * x * x + b) / (c * x + d); const pos = a * s > 0;
        cands = [pos ? INF : MINF, pos ? MINF : INF, cOpt(F_(a, c)), OSC]; st = `分子・分母を ${X} で割ると ${fracHTML(`${nstr(a)}${X} + ${fracHTML(b, X)}`, `${c} ${pmf(d, X)}`)}。分子 → ${(a * s > 0) ? '' : MINUS}∞，分母 → ${c}`; }
      else if (ty === 'osc') { at = 1; const k = pick(['sin', 'cos', 'xsin']); html = k === 'sin' ? `sin ${X}` : k === 'cos' ? `cos ${X}` : `${X} sin ${X}`; f = k === 'sin' ? Math.sin : k === 'cos' ? Math.cos : (x => x * Math.sin(x));
        cands = [OSC, cOpt(F_(0)), INF, cOpt(F_(1))]; st = `${k === 'cos' ? 'cos' : 'sin'} ${X} は ${MINUS}1 と 1 の間を行ったり来たりして、一定の値に近づかない`; }
      else { const a = nz(-4, 4), c = ri(1, 3), k = pick(['sin', 'cos']); html = fracHTML(`${ax(a)} + ${c === 1 ? '' : c}${k} ${X}`, X); f = x => (a * x + c * (k === 'sin' ? Math.sin(x) : Math.cos(x))) / x;
        cands = [cOpt(F_(a)), OSC, INF, cOpt(F_(a + c)), cOpt(F_(0))]; st = `${fracHTML(`${c === 1 ? '' : c}${k} ${X}`, X)} は、|${k} ${X}| ≦ 1 より |…| ≦ ${fracHTML(c, `|${X}|`)} → 0（挟みうち）。極限は ${nstr(a)}`; }
      const tr = fnInf(f, at), right = cands[0], infH = at > 0 ? '∞' : MINUS + '∞';
      return chooseL('次の極限を調べなさい。', right, shuffle(cands.slice(1)), tr, { expr: `${LX(infH)} ${html}`,
        idea: '多項式はいちばん次数の高い項で決まる。sin x・cos x は振動するが、−1 以上 1 以下なので、x でわれば挟みうちで 0 に近づく。',
        hint: ty === 'osc' ? `${X} が大きくなるとき、グラフがどうなるかを考えよう。` : '最高次の項でくくったり、分子・分母を x で割ったりしよう。', steps: [st, `答え：${right.html}`] });
    });

  gen('T5-4-9',
    () => {   // sin ax/(bx) など
      const ty = pick(['ss', 'sx', 'tx', 'xs']), a = ri(1, 6); let b; do { b = ri(1, 6); } while (b === a && Math.random() < 0.7);
      let expr, f, ans, steps;
      if (ty === 'sx') { ans = F_(a, b); expr = fracHTML(sinH(a), ax(b)); f = x => Math.sin(a * x) / (b * x);
        steps = [`= ${LX('0')} ${fracHTML(sinH(a), ax(a))} × ${fracHTML(a, b)}`, `${fracHTML(sinH(a), ax(a))} → 1 なので ${fh(ans)}`]; }
      else if (ty === 'ss') { ans = F_(a, b); expr = fracHTML(sinH(a), sinH(b)); f = x => Math.sin(a * x) / Math.sin(b * x);
        steps = [`= ${LX('0')} ${fracHTML(sinH(a), ax(a))} × ${fracHTML(ax(b), sinH(b))} × ${fracHTML(a, b)}`, `→ 1 × 1 × ${fracHTML(a, b)} = ${fh(ans)}`]; }
      else if (ty === 'tx') { ans = F_(a, b); expr = fracHTML(tanH(a), ax(b)); f = x => Math.tan(a * x) / (b * x);
        steps = [`${tanH(a)} = ${fracHTML(sinH(a), cosH(a))} なので = ${LX('0')} ${fracHTML(sinH(a), ax(a))} × ${fracHTML(1, cosH(a))} × ${fracHTML(a, b)}`, `→ 1 × 1 × ${fracHTML(a, b)} = ${fh(ans)}`]; }
      else { ans = F_(b, a); expr = fracHTML(ax(b), sinH(a)); f = x => b * x / Math.sin(a * x);
        steps = [`= ${LX('0')} ${fracHTML(ax(a), sinH(a))} × ${fracHTML(b, a)}`, `${fracHTML(ax(a), sinH(a))} → 1 なので ${fh(ans)}`]; }
      return qNum('次の極限値を求めなさい。', ans, { expr: `${LX('0')} ${expr}`, idea: `${LX('0')} ${fracHTML(`sin ${X}`, X)} = 1 を使う。sin の中と分母を同じ形（${fracHTML('sin □', '□')}）にそろえる。`,
        hint: `${fracHTML(sinH(a), ax(a))} → 1 の形を作ろう。`, steps, verify: v => nr(v.toNumber(), rlim0(f, 0), 1e-7) });
    },
    () => {   // 1 − cos を含む極限
      const ty = pick(['x2', 'xs', 'inv']), a = ri(1, 5), b = ri(1, 4);
      let expr, f, ans, steps;
      const oc = `1 ${MINUS} ${cosH(a)}`, mul = `(1 + ${cosH(a)})`;
      if (ty === 'x2') { ans = F_(a * a, 2); expr = fracHTML(oc, `${X}<sup>2</sup>`); f = x => (1 - Math.cos(a * x)) / (x * x);
        steps = [`分子・分母に ${mul} を掛けると ${fracHTML(`sin<sup>2</sup> ${a === 1 ? '' : a}${X}`, `${X}<sup>2</sup>${mul}`)}`, `= (${fracHTML(sinH(a), ax(a))})<sup>2</sup> × ${fracHTML(a * a, mul)} → 1 × ${qv(a * a, 2)}`]; }
      else if (ty === 'xs') { ans = F_(a * a, 2 * b); expr = fracHTML(oc, `${X} ${sinH(b)}`); f = x => (1 - Math.cos(a * x)) / (x * Math.sin(b * x));
        steps = [`分子・分母に ${mul} を掛けると ${fracHTML(`sin<sup>2</sup> ${a === 1 ? '' : a}${X}`, `${X} ${sinH(b)}${mul}`)}`, `= (${fracHTML(sinH(a), ax(a))})<sup>2</sup> × ${fracHTML(ax(b), sinH(b))} × ${fracHTML(a * a, `${b}${mul}`)} → ${qv(a * a, 2 * b)}`]; }
      else { ans = F_(2 * a, b * b); expr = fracHTML(`${X} ${sinH(a)}`, `1 ${MINUS} ${cosH(b)}`); f = x => x * Math.sin(a * x) / (1 - Math.cos(b * x));
        steps = [`分子・分母に (1 + ${cosH(b)}) を掛けると ${fracHTML(`${X} ${sinH(a)}(1 + ${cosH(b)})`, `sin<sup>2</sup> ${b === 1 ? '' : b}${X}`)}`, `= ${fracHTML(sinH(a), ax(a))} × (${fracHTML(ax(b), sinH(b))})<sup>2</sup> × ${fracHTML(`${a}(1 + ${cosH(b)})`, b * b)} → ${qv(2 * a, b * b)}`]; }
      return qNum('次の極限値を求めなさい。', ans, { expr: `${LX('0')} ${expr}`,
        idea: '1 − cos θ は (1 + cos θ) を掛けて sin²θ にする（1 − cos²θ = sin²θ）。そのあと sin θ/θ → 1 を使う。',
        hint: `(1 ${MINUS} cos θ)(1 + cos θ) = sin<sup>2</sup> θ を使おう。`, steps, verify: v => nr(v.toNumber(), rlim0(f, 0), 1e-6) });
    },
    () => {   // いろいろな三角関数の極限
      const ty = pick(['xsin', 'x2cos', 'deg', 'sum']);
      if (ty === 'deg') {
        const k = pick([1, 2, 3, 5, 6, 9, 10, 12, 15, 18, 20, 30, 36, 45, 60, 90]), ans = F_(k, 180), f = x => Math.sin(k * x * Math.PI / 180) / x;
        return qNum(`次の極限値を求めなさい。ただし ${X}° は度数法の角である（答えは □π の □ を入れる）。`, ans, { post: 'π', expr: `${LX('0')} ${fracHTML(`sin ${k === 1 ? '' : k}${X}°`, X)}`,
          idea: 'sin x/x → 1 は弧度法（x がラジアン）のときの式。度数法の角は弧度法に直してから使う：1° = π/180。',
          hint: `${k === 1 ? '' : k}${X}° = ${fracHTML(`${k === 1 ? '' : k}π`, 180)}${X}（ラジアン）だよ。`,
          steps: [`${k === 1 ? '' : k}${X}° = ${fh(ans)}π${X}（弧度法）`, `= ${LX('0')} ${fracHTML(`sin ${fh(ans)}π${X}`, `${fh(ans)}π${X}`)} × ${fh(ans)}π`, `= ${fh(ans)}π`],
          verify: v => nr(v.toNumber() * Math.PI, rlim0(f, 0), 1e-7) });
      }
      const a = ri(1, 6), b = ri(1, 6), c = ri(1, 4);
      let expr, f, ans, steps, idea;
      if (ty === 'xsin') { ans = F_(a); expr = `${LX('∞')} ${X} sin ${fracHTML(a, X)}`; f = t => Math.sin(a * t) / t;
        idea = '1/x = t とおくと、x → ∞ のとき t → +0。sin at/t の形になる。';
        steps = [`${fracHTML(1, X)} = <i>t</i> とおくと ${LX('∞').replace(X, '<i>t</i>').replace('∞', '+0')} ${fracHTML(`sin ${a === 1 ? '' : a}<i>t</i>`, '<i>t</i>')}`, `= ${a} × 1 = ${a}`]; }
      else if (ty === 'x2cos') { ans = F_(a * a, 2); expr = `${LX('∞')} ${X}<sup>2</sup>(1 ${MINUS} cos ${fracHTML(a, X)})`; f = t => (1 - Math.cos(a * t)) / (t * t);
        idea = '1/x = t とおくと、x → ∞ のとき t → +0。(1 − cos at)/t² の形になる。';
        steps = [`${fracHTML(1, X)} = <i>t</i> とおくと ${fracHTML(`1 ${MINUS} cos ${a === 1 ? '' : a}<i>t</i>`, '<i>t</i><sup>2</sup>')}（<i>t</i> → +0）`, `(1 + cos ${a === 1 ? '' : a}<i>t</i>) を掛けて sin<sup>2</sup> にすると → ${qv(a * a, 2)}`]; }
      else { ans = F_(a + b, c); expr = `${LX('0')} ${fracHTML(`${sinH(a)} + ${sinH(b)}`, ax(c))}`; f = x => (Math.sin(a * x) + Math.sin(b * x)) / (c * x);
        idea = '分数を2つに分けて、それぞれ sin □/□ → 1 の形にする。';
        steps = [`= ${LX('0')} (${fracHTML(sinH(a), ax(c))} + ${fracHTML(sinH(b), ax(c))})`, `= ${fracHTML(a, c)} + ${fracHTML(b, c)} = ${fh(ans)}`]; }
      return qNum('次の極限値を求めなさい。', ans, { expr, idea, hint: ty === 'sum' ? `${fracHTML(sinH(a), ax(c))} = ${fracHTML(sinH(a), ax(a))} × ${fracHTML(a, c)} と変形しよう。` : `${fracHTML(1, X)} = <i>t</i> と置き換えよう。`, steps,
        verify: v => nr(v.toNumber(), rlim0(f, 0), 1e-6) });
    });

  gen('T5-4-10',
    () => {   // 連続になるような定数
      const ty = pick(['rat', 'sin', 'piece', 'sqrt']), A = '<i>a</i>';
      if (ty === 'piece') {
        const c = ri(-2, 2), b = ri(-4, 4), m = nz(-3, 3), ans = F_(c * c + b - m * c);
        const L = x => x * x + b, R = (x, aa) => m * x + aa;
        return qNum(`関数 <i>f</i>(${X}) = ${pH([1, 0, b])}（${X} ≦ ${nstr(c)}），<i>f</i>(${X}) = ${lcH([[m, X]])} + ${A}（${X} &gt; ${nstr(c)}）が ${X} = ${nstr(c)} で連続になるように、定数 ${A} の値を定めなさい。`, ans,
          { pre: `${A} =`, idea: 'x = c で連続 ⇔ 右側極限 = 左側極限 = f(c)。', hint: `${X} = ${nstr(c)} での左の式の値と、右の式の極限が等しくなるようにしよう。`,
            steps: [`<i>f</i>(${nstr(c)}) = ${pn(c)}<sup>2</sup> ${b < 0 ? MINUS : '+'} ${Math.abs(b)} = ${c * c + b}`, `右側極限 = ${nstr(m)} × ${pn(c)} + ${A} = ${nstr(m * c)} + ${A}`, `${nstr(m * c)} + ${A} = ${c * c + b} → ${A} = ${fh(ans)}`],
            verify: v => nr(R(c + 1e-9, v.toNumber()), L(c), 1e-7) });
      }
      let fx, g, at, ans, steps, hint;
      if (ty === 'rat') { const r = nz(-3, 3); let s; do { s = ri(-4, 4); } while (s === r); at = r; ans = F_(r - s); fx = fracHTML(px(1, -(r + s), r * s).html(), P.lin(1, -r).html()); g = x => (x * x - (r + s) * x + r * s) / (x - r);
        hint = `分子を因数分解すると ${fct2(r, s)}。`; steps = [`${LX(nstr(r))} <i>f</i>(${X}) = ${LX(nstr(r))} ${fct(s)} = ${nstr(r - s)}`, `連続になるには <i>f</i>(${nstr(r)}) = ${A} がこれと等しい`, `${A} = ${fh(ans)}`]; }
      else if (ty === 'sin') { const k = ri(2, 6); at = 0; ans = F_(k); fx = fracHTML(sinH(k), X); g = x => Math.sin(k * x) / x;
        hint = `${LX('0')} ${fracHTML(sinH(k), ax(k))} = 1 を使おう。`; steps = [`${LX('0')} ${fracHTML(sinH(k), X)} = ${LX('0')} ${fracHTML(sinH(k), ax(k))} × ${k} = ${k}`, `連続になるには <i>f</i>(0) = ${A} がこれと等しい`, `${A} = ${k}`]; }
      else { const q = ri(1, 4), r = ri(-3, 3), b = q * q - r; at = r; ans = F_(1, 2 * q); fx = fracHTML(`${sqx(1, b)} ${MINUS} ${q}`, P.lin(1, -r).html()); g = x => (Math.sqrt(x + b) - q) / (x - r);
        hint = '分子を有理化しよう。'; steps = [`有理化すると ${LX(nstr(r))} ${fracHTML(1, `${sqx(1, b)} + ${q}`)} = ${fh(ans)}`, `連続になるには <i>f</i>(${nstr(r)}) = ${A} がこれと等しい`, `${A} = ${fh(ans)}`]; }
      return qNum(`関数 <i>f</i>(${X}) = ${fx}（${X} ≠ ${nstr(at)}），<i>f</i>(${nstr(at)}) = ${A} が ${X} = ${nstr(at)} で連続になるように、定数 ${A} の値を定めなさい。`, ans,
        { pre: `${A} =`, idea: `x = ${nstr(at)} で連続 ⇔ ${LX(nstr(at))} f(x) = f(${nstr(at)})。極限値を求めて、それを ${A} にすればよい。`, hint, steps,
          verify: v => nr(rlim0(g, at), v.toNumber(), 1e-7) });
    },
    () => {   // ガウス記号の不連続点（4択）
      const ty = pick(['fl', 'fl2', 'frac', 'mfl']), lo = ri(-2, 1), hi = lo + ri(2, 4);
      const m = ri(lo + 1, hi);
      const G = `[${X}]`;
      const [fH, f, step] = ty === 'fl' ? [G, Math.floor, 1] : ty === 'fl2' ? [`[2${X}]`, x => Math.floor(2 * x), 0.5] : ty === 'frac' ? [`${X} ${MINUS} ${G}`, x => x - Math.floor(x), 1]
        : [`${m === 0 ? X : `(${P.lin(1, -m).html()})`}${G}`, x => (x - m) * Math.floor(x), 1];
      const disc = t => (t > lo && Math.abs(f(t - 1e-9) - f(t)) > 1e-6) || (t < hi && Math.abs(f(t + 1e-9) - f(t)) > 1e-6);
      const truthSet = []; for (let t = lo; t <= hi + 1e-9; t += 0.25) if (disc(t)) truthSet.push(t);
      const mk = arr => { const u = [...new Set(arr.map(v => Math.round(v * 4) / 4))].sort((p, q) => p - q); if (!u.length) return null;
        return { html: `${X} = ${u.map(v => fh(F_(Math.round(v * 2), 2))).join('，')}`, key: 'G' + u.join(','), set: u }; };
      const pts = []; for (let t = lo + step; t <= hi + 1e-9; t += step) pts.push(t);
      const S = ty === 'mfl' ? pts.filter(t => t !== m) : pts;
      const ints = S.filter(t => Number.isInteger(t));
      const right = mk(S), wr = [mk([lo, ...S]), mk(S.filter(t => t !== hi)), mk([lo, ...S.filter(t => t !== hi)]), ty === 'fl2' ? mk(ints) : null, ty === 'mfl' ? mk([...S, m]) : null, mk(S.filter(t => t !== S[0]))];
      const same = w => w.set.length === truthSet.length && w.set.every((v, i) => Math.abs(v - truthSet[i]) < 1e-9);
      return qChoice(`${nstr(lo)} ≦ ${X} ≦ ${nstr(hi)} で定義された関数 <i>f</i>(${X}) = ${fH} が不連続になる ${X} の値を、すべて選んだものはどれか。ただし、[${X}] は ${X} をこえない最大の整数を表す。`, right, shuffle(wr).filter(w => w && !same(w)),
        { verifyOpt: same, idea: '[x] は x が整数をこえるところでとびが生じる。そこで右側極限と左側極限（または f の値）が比べて等しいかを調べる。定義域の左端は右側だけ、右端は左側だけで考える。',
          hint: ty === 'fl2' ? `[2${X}] は 2${X} が整数になるところ、つまり ${X} = ${fracHTML(1, 2)} きざみでとびが生じるかもしれない。` : ty === 'mfl' ? `${X} = ${nstr(m)} では (${X} ${MINUS} ${nstr(m)}) が 0 になるので、とびが消えるかもしれないよ。` : `${X} が整数のところで、左から近づけた値と <i>f</i> の値を比べよう。`,
          steps: [`とびが生じうるのは ${ty === 'fl2' ? `2${X}` : X} が整数になるところ`, `左端 ${X} = ${nstr(lo)} では右側極限 = <i>f</i>(${nstr(lo)}) なので連続${ty === 'mfl' ? `。${X} = ${nstr(m)} では両側の極限が 0 = <i>f</i>(${nstr(m)}) で連続` : ''}`, `答え：${right.html}`] });
    },
    () => {   // 中間値の定理：解がある区間（4択）
      const ty = pick(['cub', 'cub', 'exp']);
      let f, fF, fH;
      if (ty === 'cub') { const b = pick([0, 1]), p = ri(1, 4), q = nz(-12, 12); const cs = [1, b, p, q]; f = polyF(cs); fF = x => pEv(cs, x); fH = pH(cs); }
      else { const c = ri(2, 12); f = x => 2 ** x + x - c; fF = x => (x >= 0 ? F_(2 ** x) : F_(1, 2 ** -x)).add(F_(x - c)); fH = `2<sup>${X}</sup> + ${X} ${MINUS} ${c}`; }
      let lo = -8, hi = 8; if (f(lo) * f(hi) >= 0) return null;
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid; }
      const k = Math.floor(lo); if (k < -4 || k > 4 || f(k) === 0 || f(k + 1) === 0) return null;
      const s = k - ri(0, 3), o = t => ({ html: `${nstr(t)} &lt; ${X} &lt; ${nstr(t + 1)}`, key: 'C' + t, lo: t, hi: t + 1 });
      const right = o(k), wr = [0, 1, 2, 3].map(i => o(s + i)).filter(w => w.lo !== k);
      return qChoice(`方程式 ${fH} = 0 はただ1つの実数解をもつ。その解がある区間を選びなさい。`, right, wr,
        { verifyOpt: w => f(w.lo) * f(w.hi) < 0, idea: '中間値の定理：f(x) が a ≦ x ≦ b で連続で、f(a) と f(b) の符号がちがえば、f(c) = 0 となる c が a と b の間に少なくとも1つある。',
          hint: `${X} = ${[0, 1, 2, 3, 4].map(i => nstr(s + i)).join('，')} での <i>f</i>(${X}) = ${fH} の値の符号を調べよう。`,
          steps: [htable([X, ...[0, 1, 2, 3, 4].map(i => nstr(s + i))], [['<i>f</i>(' + X + ')', ...[0, 1, 2, 3, 4].map(i => fh(fF(s + i)))]]), `<i>f</i>(${nstr(k)}) と <i>f</i>(${nstr(k + 1)}) の符号が違うので、中間値の定理より ${right.html} に解がある`] });
    });

  gen('T5-4-X2',
    () => {   // 3つの解がある区間
      let cs, ch = [];
      for (let t = 0; t < 200; t++) {
        cs = [1, ri(-3, 3), ri(-9, 2), ri(-6, 6)]; const f = polyF(cs); ch = [];
        let ok = true; for (let x = -5; x <= 5; x++) if (f(x) === 0) ok = false;
        if (!ok) continue;
        for (let x = -5; x < 5; x++) if (f(x) * f(x + 1) < 0) ch.push(x);
        if (ch.length === 3) break;
      }
      if (ch.length !== 3) return null;
      const f = polyF(cs), xs = []; for (let x = ch[0]; x <= ch[2] + 1; x++) xs.push(x);
      return qMulti(`方程式 ${pH(cs)} = 0 は3つの実数解をもち、それらは <i>n</i> &lt; ${X} &lt; <i>n</i> + 1（<i>n</i> は整数）の形の区間に1つずつある。3つの区間の <i>n</i> を小さい順に <i>n</i><sub>1</sub>，<i>n</i><sub>2</sub>，<i>n</i><sub>3</sub> とするとき、それぞれ求めなさい。`,
        [1, 2, 3].map((i, j) => ({ label: `<i>n</i><sub>${i}</sub>`, answer: F_(ch[j]) })),
        { idea: '中間値の定理：隣り合う整数で f(x) の符号が変われば、その間に解がある。3次方程式の解は3つまでなので、符号の変化が3回あれば、それで全部。',
          hint: `整数 ${X} = ${nstr(xs[0])}，${nstr(xs[1])}，… を代入して <i>f</i>(${X}) の符号の表を作ろう。`,
          steps: [htable([X, ...xs.map(nstr)], [['<i>f</i>(' + X + ')', ...xs.map(x => nstr(f(x)))]]), `符号が変わるのは ${ch.map(n => `${nstr(n)} と ${nstr(n + 1)}`).join('，')} の間`, `<i>n</i><sub>1</sub> = ${nstr(ch[0])}，<i>n</i><sub>2</sub> = ${nstr(ch[1])}，<i>n</i><sub>3</sub> = ${nstr(ch[2])}`],
          verify: ns => ns.every(n => n.isInt()) && ns[0].n < ns[1].n && ns[1].n < ns[2].n && ns.every(n => f(n.n) * f(n.n + 1) < 0) });
    },
    () => {   // 2^x = ax + b の2つの解
      const a = ri(2, 6), b = ri(-2, 3), f = x => 2 ** x - a * x - b;
      const ch = []; for (let x = -6; x < 12; x++) { if (f(x) === 0) return null; if (f(x) * f(x + 1) < 0) ch.push(x); }
      if (ch.length !== 2) return null;
      const big = Math.random() < 0.6, n = big ? ch[1] : ch[0], xs = []; for (let x = ch[0]; x <= ch[1] + 1; x++) xs.push(x);
      return qNum(`方程式 2<sup>${X}</sup> = ${lineH4(a, b)} は2つの実数解をもつ。${big ? '大きい' : '小さい'}ほうの解は <i>n</i> &lt; ${X} &lt; <i>n</i> + 1（<i>n</i> は整数）の範囲にある。<i>n</i> を求めなさい。`, F_(n),
        { pre: '<i>n</i> =', idea: 'f(x) = 2ˣ − (ax + b) とおき、整数での値の符号を調べる。符号が変わる2つの整数の間に解がある（中間値の定理）。',
          hint: `<i>f</i>(${X}) = 2<sup>${X}</sup> ${MINUS} (${lineH4(a, b)}) に ${X} = ${xs.slice(0, 3).map(nstr).join('，')}，… を入れて符号を調べよう。`,
          steps: [htable([X, ...xs.map(nstr)], [['<i>f</i>(' + X + ')', ...xs.map(x => fh((x >= 0 ? F_(2 ** x) : F_(1, 2 ** -x)).sub(F_(a * x + b))))]]),
            `符号が変わるのは ${nstr(ch[0])} と ${nstr(ch[0] + 1)} の間、${nstr(ch[1])} と ${nstr(ch[1] + 1)} の間`, `${big ? '大きい' : '小さい'}ほうの解は ${nstr(n)} &lt; ${X} &lt; ${nstr(n + 1)} → <i>n</i> = ${nstr(n)}`],
          verify: v => v.isInt() && f(v.n) * f(v.n + 1) < 0 && (big ? f(v.n) < 0 : f(v.n) > 0) });
    },
    () => {   // 区間にある実数解の個数
      let cs, ch = [];
      for (let t = 0; t < 200; t++) {
        cs = [1, ri(-3, 3), ri(-9, 2), ri(-6, 6)]; const f = polyF(cs); ch = [];
        let ok = true; for (let x = -5; x <= 5; x++) if (f(x) === 0) ok = false;
        if (!ok) continue;
        for (let x = -5; x < 5; x++) if (f(x) * f(x + 1) < 0) ch.push(x);
        if (ch.length === 3) break;
      }
      if (ch.length !== 3) return null;
      const f = polyF(cs), L = ri(ch[0] - 1, ch[2]), R = ri(L + 1, ch[2] + 2), cnt = ch.filter(n => n >= L && n + 1 <= R).length;
      const xs = []; for (let x = L; x <= R; x++) xs.push(x);
      return qNum(`方程式 ${pH(cs)} = 0 の実数解のうち、${nstr(L)} &lt; ${X} &lt; ${nstr(R)} の範囲にあるものの個数を求めなさい。`, F_(cnt),
        { post: ' 個', idea: '整数での値の符号を調べ、符号が変わる所の数を数える（中間値の定理）。3次方程式の解は3つまでなので、符号の変化が全体で3回あれば、それぞれの区間に1つずつ。',
          hint: `${X} = ${xs.map(nstr).join('，')} での値を計算しよう。範囲の外にも解があるかを確かめると、個数が決まるよ。`,
          steps: [htable([X, ...xs.map(nstr)], [['<i>f</i>(' + X + ')', ...xs.map(x => nstr(f(x)))]]), `全体では ${ch.map(n => `${nstr(n)} と ${nstr(n + 1)} の間`).join('，')} に1つずつ（3つで全部）`, `${nstr(L)} &lt; ${X} &lt; ${nstr(R)} にあるのは ${cnt} 個`],
          verify: v => { let c = 0, prev = f(L + 1e-9); for (let i = 1; i <= 4000; i++) { const x = L + (R - L) * i / 4000 - (i === 4000 ? 1e-9 : 0), y = f(x); if (prev * y < 0) c++; prev = y; } return nr(v.toNumber(), c, 1e-12); } });
    });
}

// =========================================================================
//  体系数学5 第5章 微分法（T5-5-1〜T5-5-7）
//  自分で決めたこと：
//   ・検算は作り方と別に、数値微分（dnum）や、高次導関数はコーシーの積分公式（複素数の円の上で
//     台形公式。誤差がとても小さい）で計算しなおす。逆関数は二分法で数値的に逆関数をつくって微分する。
//   ・答えに √3・e・log が出るときは「a + b√3 の形」「p + q log a の形」（qMulti）か、
//     入力欄のうしろに e<sup>m</sup>・√3・1/log a を出す形（qNum の post）にする。
//   ・関数の記号は y′ と f′(x)。三角関数の角は弧度法（π）で表す。
// =========================================================================
{
  // ---- 複素数（小数）：コーシーの積分公式による検算用 ----
  const za = (p, q) => [p[0] + q[0], p[1] + q[1]], zs = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const zm = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  const zd = (p, q) => { const n = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / n, (p[1] * q[0] - p[0] * q[1]) / n]; };
  const zk = c => [c, 0], zsc = (p, c) => [p[0] * c, p[1] * c];
  const zexp = p => { const r = Math.exp(p[0]); return [r * Math.cos(p[1]), r * Math.sin(p[1])]; };
  const zsin = p => [Math.sin(p[0]) * Math.cosh(p[1]), Math.cos(p[0]) * Math.sinh(p[1])];
  const zcos = p => [Math.cos(p[0]) * Math.cosh(p[1]), -Math.sin(p[0]) * Math.sinh(p[1])];
  const zpoly = cs => z => cs.reduce((s, c) => za(zm(s, z), zk(toFr(c).toNumber())), zk(0));
  /** n 階の微分係数 f⁽ⁿ⁾(x)（f は複素数 → 複素数。半径 r の円の内側に特異点がないこと） */
  const cauchy = (f, x, n, r = 0.4, N = 128) => {
    let s = 0;
    for (let k = 0; k < N; k++) { const th = 2 * Math.PI * k / N, w = f([x + r * Math.cos(th), r * Math.sin(th)]); s += w[0] * Math.cos(n * th) + w[1] * Math.sin(n * th); }
    return fact(n) * s / N / r ** n;
  };
  // ---- 表示 ----
  const Y = '<i>y</i>', Hh = '<i>h</i>', LOG = 'log';
  const fp = t => `<i>f</i>′(${t})`;
  const cf = c => c === 1 ? '' : c === -1 ? MINUS : nstr(c);   // 係数（1 と −1 は書かない）
  const kx = k => lcH([[k, X]]);                                 // 2x，−x など
  const ex = s => `${EE}<sup>${s}</sup>`;
  const ePost = m => m === 0 ? '' : m === 1 ? ' ' + EE : ` ${EE}<sup>${nstr(m)}</sup>`;
  const ang = d => piH(F_(d, 180));
  const derH = (n, v = '<i>f</i>') => n === 1 ? v + '′' : n === 2 ? v + '″' : n === 3 ? v + '‴' : `${v}<sup>(${n})</sup>`;
  const lin = a => P.lin(1, -a).html();                          // x − a
  const sqH = s => `√(${s})`;
  /** sin・cos の値（角は 30° の倍数）：[r, q] で r + q√3 */
  const s30 = d => { const t = ((d % 360) + 360) % 360, h = F_(1, 2), z = F_(0); return { 0: [z, z], 30: [h, z], 60: [z, h], 90: [F_(1), z], 120: [z, h], 150: [h, z], 180: [z, z], 210: [h.neg(), z], 240: [z, h.neg()], 270: [F_(-1), z], 300: [z, h.neg()], 330: [h.neg(), z] }[t]; };
  const c30 = d => s30(d + 90);
  const r3H = (r, q) => lcH([[r, ''], [q, '√3']]);

  gen('T5-5-1',
    () => {   // 定義にしたがって微分係数
      const ty = pick(['inv', 'sqrt', 'cube']);
      if (ty === 'inv') {
        const a = nz(-6, 6), t = pick([-3, -2, -1, 1, 2, 3]), ans = F_(-a, t * t), f = x => a / x;
        return qNum(`関数 <i>f</i>(${X}) = ${fracHTML(nstr(a), X)} の ${X} = ${nstr(t)} における微分係数を、定義にしたがって求めなさい。`, ans,
          { pre: fp(nstr(t)) + ' =', idea: '<i>f</i>′(<i>a</i>) = lim<sub><i>h</i>→0</sub> {<i>f</i>(<i>a</i> + <i>h</i>) − <i>f</i>(<i>a</i>)}/<i>h</i>。分数の式は通分して <i>h</i> で約分してから <i>h</i> → 0 とする。',
            hint: `${fracHTML(nstr(a), `${nstr(t)} + ${Hh}`)} ${MINUS} ${fracHTML(nstr(a), nstr(t))} を通分しよう。`,
            steps: [`<i>f</i>(${nstr(t)} + ${Hh}) ${MINUS} <i>f</i>(${nstr(t)}) = ${fracHTML(lcH([[-a, Hh]]), `${pn(t)}(${nstr(t)} + ${Hh})`)}`,
              `${Hh} で割ると ${fracHTML(nstr(-a), `${pn(t)}(${nstr(t)} + ${Hh})`)}`, `${Hh} → 0 として ${fracHTML(nstr(-a), `${pn(t)}<sup>2</sup>`)} = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
      }
      if (ty === 'sqrt') {
        const c = nz(-4, 4), s = ri(1, 4), t = s * s, ans = F_(c, 2 * s), f = x => c * Math.sqrt(x);
        return qNum(`関数 <i>f</i>(${X}) = ${cf(c)}√${X} の ${X} = ${t} における微分係数を、定義にしたがって求めなさい。`, ans,
          { pre: fp(t) + ' =', idea: '√ の差は、分子の有理化（√A − √B = (A − B)/(√A + √B)）をしてから <i>h</i> で約分する。',
            hint: `${fracHTML(`√(${t} + ${Hh}) ${MINUS} √${t}`, Hh)} の分子・分母に √(${t} + ${Hh}) + √${t} を掛けよう。`,
            steps: [`${fracHTML(`√(${t} + ${Hh}) ${MINUS} √${t}`, Hh)} = ${fracHTML('1', `√(${t} + ${Hh}) + √${t}`)}`, `${Hh} → 0 として ${fracHTML('1', `2√${t}`)} = ${fh(F_(1, 2 * s))}`, `<i>f</i>′(${t}) = ${nstr(c)} × ${fh(F_(1, 2 * s))} = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
      }
      const a = nz(-3, 3), b = ri(-5, 5), t = ri(-2, 2), cs = [a, 0, b, 0], ans = F_(3 * a * t * t + b), f = polyF(cs);
      return qNum(`関数 <i>f</i>(${X}) = ${pH(cs)} の ${X} = ${nstr(t)} における微分係数を、定義にしたがって求めなさい。`, ans,
        { pre: fp(nstr(t)) + ' =', idea: '(<i>a</i> + <i>h</i>)³ = <i>a</i>³ + 3<i>a</i>²<i>h</i> + 3<i>a</i><i>h</i>² + <i>h</i>³ と展開して、<i>h</i> で約分してから <i>h</i> → 0。',
          hint: `(${nstr(t)} + ${Hh})<sup>3</sup> ${MINUS} ${pn(t)}<sup>3</sup> = ${lcH([[3 * t * t, Hh], [3 * t, Hh + '<sup>2</sup>'], [1, Hh + '<sup>3</sup>']])}。`,
          steps: [`<i>f</i>(${nstr(t)} + ${Hh}) ${MINUS} <i>f</i>(${nstr(t)}) = ${lcH([[3 * a * t * t + b, Hh], [3 * a * t, Hh + '<sup>2</sup>'], [a, Hh + '<sup>3</sup>']])}`,
            `${Hh} で割って ${lcH([[3 * a * t * t + b, ''], [3 * a * t, Hh], [a, Hh + '<sup>2</sup>']])}`, `${Hh} → 0 として ${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
    },
    () => {   // 微分可能かどうか（4択）
      const a = ri(-3, 3), L = lin(a); let c; do { c = ri(-4, 4); } while (c === a);
      const o = (html, f) => ({ html: `${Y} = ${html}`, key: 'D' + html, f });
      const non = [o(`|${L}|`, x => Math.abs(x - a)), o(`|${px(1, -(a + c), a * c).html()}|`, x => Math.abs((x - a) * (x - c))), o(`|${L}| + ${X}<sup>2</sup>`, x => Math.abs(x - a) + x * x)];
      if (a !== 0) non.push(o(`|${px(1, 0, -a * a).html()}|`, x => Math.abs(x * x - a * a)));
      const k = ri(1, 4), dif = [o(`(${L})|${L}|`, x => (x - a) * Math.abs(x - a)), o(`|${lin(c)}|`, x => Math.abs(x - c)), o(`|${L}|<sup>3</sup>`, x => Math.abs(x - a) ** 3), o(`|${X}<sup>2</sup> + ${k}|`, x => Math.abs(x * x + k))];
      const nd = w => { const h = 1e-6, dR = (w.f(a + h) - w.f(a)) / h, dL = (w.f(a) - w.f(a - h)) / h; return Math.abs(dR - dL) > 1e-3; };
      const notMode = Math.random() < 0.6, right = notMode ? pick(non) : pick(dif), wr = shuffle(notMode ? dif : non);
      return qChoice(`次の関数のうち、${X} = ${nstr(a)} で微分可能${notMode ? 'でない' : 'である'}ものを選びなさい。`, right, wr,
        { idea: '|<i>x</i> − <i>a</i>| のグラフは <i>x</i> = <i>a</i> で折れ曲がる（とがる）ので、そこでは微分可能でない。右からと左からの {<i>f</i>(<i>a</i> + <i>h</i>) − <i>f</i>(<i>a</i>)}/<i>h</i> の極限が一致するかを調べる。',
          hint: `${X} = ${nstr(a)} の右と左で、グラフの傾きが同じかどうかを考えよう。`,
          steps: [`<i>y</i> = |${L}| は ${X} &gt; ${nstr(a)} で傾き 1、${X} &lt; ${nstr(a)} で傾き ${MINUS}1 → 右と左の極限が一致しない`, `(${L})|${L}| や |${L}|<sup>3</sup> は、右からも左からも極限が 0 で一致する`, `答え：${right.html}`],
          verifyOpt: w => notMode ? nd(w) : !nd(w) });
    },
    () => {   // lim {f(t + ph) − f(t + qh)}/h
      const ty = pick(['inv', 'sqrt']), p = pick([1, 2, 3]), q = pick([-1, -2, 0]);
      let t, f, fd, fH, dH;
      if (ty === 'inv') { const a = nz(-4, 4); t = pick([-2, -1, 1, 2]); f = x => a / x; fd = F_(-a, t * t); fH = fracHTML(nstr(a), X); dH = MINUS + fracHTML(nstr(a), X + '<sup>2</sup>'); if (a < 0) dH = fracHTML(nstr(-a), X + '<sup>2</sup>'); }
      else { const s = ri(1, 3); t = s * s; f = x => Math.sqrt(x); fd = F_(1, 2 * s); fH = '√' + X; dH = fracHTML('1', '2√' + X); }
      const ans = F_(p - q).mul(fd);
      const arg = k => k === 0 ? nstr(t) : `${nstr(t)} ${k > 0 ? '+' : MINUS} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${Hh}`;
      const num = `<i>f</i>(${arg(p)}) ${MINUS} <i>f</i>(${arg(q)})`;
      return qNum(`関数 <i>f</i>(${X}) = ${fH} について、次の極限値を求めなさい。`, ans,
        { expr: `lim<sub>${Hh}→0</sub> ${fracHTML(num, Hh)}`, idea: '分子に <i>f</i>(<i>a</i>) を引いて足し、微分係数の定義 lim {<i>f</i>(<i>a</i> + <i>kh</i>) − <i>f</i>(<i>a</i>)}/<i>h</i> = <i>k</i> <i>f</i>′(<i>a</i>) の形を2つ作る。',
          hint: `分子を {<i>f</i>(${arg(p)}) ${MINUS} <i>f</i>(${nstr(t)})} ${MINUS} {<i>f</i>(${arg(q)}) ${MINUS} <i>f</i>(${nstr(t)})} と分けよう。`,
          steps: [`= ${nstr(p)}${fp(nstr(t))} ${MINUS} ${pn(q)}${fp(nstr(t))} = ${p - q}${fp(nstr(t))}`, `<i>f</i>′(${X}) = ${dH} より ${fp(nstr(t))} = ${fh(fd)}`, `${p - q} × ${fd.isNeg() ? '(' + fh(fd) + ')' : fh(fd)} = ${fh(ans)}`],
          verify: v => { const h = 1e-5, L = ((f(t + p * h) - f(t + q * h)) / h + (f(t - p * h) - f(t - q * h)) / -h) / 2; return nr(v.toNumber(), L, 1e-6); } });
    });

  gen('T5-5-2',
    () => {   // 積の導関数
      const u = Math.random() < 0.5 ? [1, 0, nz(-4, 4)] : [nz(-3, 3), nz(-4, 4)], v = Math.random() < 0.5 ? [1, 0, nz(-3, 3), ri(-4, 4)] : [1, ri(-3, 3), nz(-4, 4)];
      const t = ri(-2, 2), du = dCs(u), dv = dCs(v), A = pEv(du, t), B = pEv(v, t), C = pEv(u, t), D = pEv(dv, t), ans = A.mul(B).add(C.mul(D));
      const pr = fr => fr.isNeg() ? '(' + fh(fr) + ')' : fh(fr);
      return qNum(`関数 <i>f</i>(${X}) = (${pH(u)})(${pH(v)}) について、${fp(nstr(t))} を求めなさい。`, ans,
        { idea: '積の導関数：{<i>f</i>(<i>x</i>)<i>g</i>(<i>x</i>)}′ = <i>f</i>′(<i>x</i>)<i>g</i>(<i>x</i>) + <i>f</i>(<i>x</i>)<i>g</i>′(<i>x</i>)。',
          hint: `(${pH(u)})′ = ${pH(du)}，(${pH(v)})′ = ${pH(dv)}。`,
          steps: [`<i>f</i>′(${X}) = (${pH(du)})(${pH(v)}) + (${pH(u)})(${pH(dv)})`, `${fp(nstr(t))} = ${pr(A)} × ${pr(B)} + ${pr(C)} × ${pr(D)} = ${fh(ans)}`],
          verify: w => nr(w.toNumber(), dnum(x => polyF(u)(x) * polyF(v)(x), t), 1e-6) });
    },
    () => {   // 商の導関数
      let u, v;
      if (Math.random() < 0.5) { u = [nz(-3, 3), ri(-4, 4)]; v = [1, 0, ri(1, 4)]; } else { u = [1, 0, ri(-4, 4)]; v = [1, nz(-3, 3)]; }
      const t = ri(-2, 2), V = pEv(v, t); if (V.n === 0) return null;
      const du = dCs(u), dv = dCs(v), U = pEv(u, t), dU = pEv(du, t), dV = pEv(dv, t), ans = dU.mul(V).sub(U.mul(dV)).div(V.mul(V));
      const pr = fr => fr.isNeg() ? '(' + fh(fr) + ')' : fh(fr);
      return qNum(`関数 <i>f</i>(${X}) = ${fracHTML(pH(u), pH(v))} について、${fp(nstr(t))} を求めなさい。`, ans,
        { idea: '商の導関数：{<i>f</i>(<i>x</i>)/<i>g</i>(<i>x</i>)}′ = {<i>f</i>′(<i>x</i>)<i>g</i>(<i>x</i>) − <i>f</i>(<i>x</i>)<i>g</i>′(<i>x</i>)}/{<i>g</i>(<i>x</i>)}²。',
          hint: `分子は (${pH(u)})′(${pH(v)}) ${MINUS} (${pH(u)})(${pH(v)})′、分母は (${pH(v)})<sup>2</sup>。`,
          steps: [`<i>f</i>′(${X}) = ${fracHTML(`(${pH(du)})(${pH(v)}) ${MINUS} (${pH(u)})(${pH(dv)})`, `(${pH(v)})<sup>2</sup>`)}`,
            `${fp(nstr(t))} = ${fracHTML(`${pr(dU)} × ${pr(V)} ${MINUS} ${pr(U)} × ${pr(dV)}`, `${pr(V)}<sup>2</sup>`)} = ${fh(ans)}`],
          verify: w => nr(w.toNumber(), dnum(x => polyF(u)(x) / polyF(v)(x), t), 1e-6) });
    },
    () => {   // xⁿ（n は負の整数・有理数）
      if (Math.random() < 0.45) {
        const n = pick([1, 2, 3]), a = nz(-4, 4), t = pick([-2, -1, 1, 2]), ans = F_(-n * a, t ** (n + 1)), f = x => a / x ** n;
        const fH = fracHTML(nstr(a), n === 1 ? X : X + `<sup>${n}</sup>`);
        return qNum(`関数 <i>f</i>(${X}) = ${fH} について、${fp(nstr(t))} を求めなさい。`, ans,
          { idea: '1/<i>x</i><sup><i>n</i></sup> = <i>x</i><sup>−<i>n</i></sup> とみて (<i>x</i><sup><i>r</i></sup>)′ = <i>r</i><i>x</i><sup><i>r</i>−1</sup> を使う（<i>r</i> は負の整数でもよい）。',
            hint: `<i>f</i>(${X}) = ${cf(a)}${X}<sup>${MINUS}${n}</sup> と書きかえよう。`,
            steps: [`<i>f</i>(${X}) = ${cf(a)}${X}<sup>${MINUS}${n}</sup>`, `<i>f</i>′(${X}) = ${nstr(-n * a)}${X}<sup>${MINUS}${n + 1}</sup> = ${fracHTML(nstr(-n * a), X + `<sup>${n + 1}</sup>`)}`, `${fp(nstr(t))} = ${fracHTML(nstr(-n * a), `${pn(t)}<sup>${n + 1}</sup>`)} = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
      }
      const nn = pick([2, 3]), m = pick(nn === 2 ? [1, 3, 5, -1] : [1, 2, 4, -1, -2]), k = nn === 3 ? 2 : pick([2, 3]), t = k ** nn, e = F_(m, nn);
      const ans = e.mul(m - nn >= 0 ? F_(k ** (m - nn)) : F_(1, k ** (nn - m))), f = x => Math.pow(x, m / nn);
      const fH = m > 0 && Math.random() < 0.5 ? (nn === 2 ? '√' : `<sup>${nn}</sup>√`) + (m === 1 ? X : `${X}<sup>${m}</sup>`) : `${X}<sup>${expH(e)}</sup>`;
      const e1 = e.sub(F_(1));
      return qNum(`関数 <i>f</i>(${X}) = ${fH}（${X} &gt; 0）について、${fp(t)} を求めなさい。`, ans,
        { idea: '(<i>x</i><sup><i>r</i></sup>)′ = <i>r</i><i>x</i><sup><i>r</i>−1</sup> は、<i>r</i> が有理数でも成り立つ。累乗根は分数の指数に直す。',
          hint: `<i>f</i>(${X}) = ${X}<sup>${expH(e)}</sup>。${t} = ${k}<sup>${nn}</sup> を使うと計算しやすい。`,
          steps: [`<i>f</i>′(${X}) = ${fh(e)}${X}<sup>${expH(e1)}</sup>`, `${t}<sup>${expH(e1)}</sup> = ${k}<sup>${nstr(m - nn)}</sup>`, `${fp(t)} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
    });

  gen('T5-5-3',
    () => {   // (ax + b)ⁿ
      const a = nz(-3, 3), t = ri(-2, 2), w = pick([-2, -1, 1, 2, 3]), b = w - a * t;
      const L = P.lin(a, b).html();
      if (Math.random() < 0.6) {
        const n = ri(2, 5), ans = F_(n * a * w ** (n - 1)), f = x => (a * x + b) ** n;
        return qNum(`関数 <i>f</i>(${X}) = (${L})<sup>${n}</sup> について、${fp(nstr(t))} を求めなさい。`, ans,
          { idea: '合成関数の導関数：<i>u</i> = <i>ax</i> + <i>b</i> とおくと {(<i>ax</i> + <i>b</i>)<sup><i>n</i></sup>}′ = <i>n</i>(<i>ax</i> + <i>b</i>)<sup><i>n</i>−1</sup> × <i>a</i>。',
            hint: `<i>u</i> = ${L} とおくと <i>y</i> = <i>u</i><sup>${n}</sup>、<i>du</i>/<i>dx</i> = ${nstr(a)}。`,
            steps: [`<i>f</i>′(${X}) = ${n}(${L})<sup>${n - 1}</sup> × ${pn(a)}`, `${X} = ${nstr(t)} のとき ${L} = ${nstr(w)}`, `${fp(nstr(t))} = ${n} × ${pn(w)}<sup>${n - 1}</sup> × ${pn(a)} = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
      }
      const n = ri(1, 3), ans = F_(-n * a, w ** (n + 1)), f = x => 1 / (a * x + b) ** n;
      return qNum(`関数 <i>f</i>(${X}) = ${fracHTML('1', n === 1 ? L : `(${L})<sup>${n}</sup>`)} について、${fp(nstr(t))} を求めなさい。`, ans,
        { idea: '1/(<i>ax</i> + <i>b</i>)<sup><i>n</i></sup> = (<i>ax</i> + <i>b</i>)<sup>−<i>n</i></sup> とみて、合成関数の微分を使う。',
          hint: `<i>f</i>(${X}) = (${L})<sup>${MINUS}${n}</sup>。外側を微分して、中身の微分 ${nstr(a)} を掛ける。`,
          steps: [`<i>f</i>′(${X}) = ${nstr(-n)}(${L})<sup>${MINUS}${n + 1}</sup> × ${pn(a)} = ${fracHTML(nstr(-n * a), `(${L})<sup>${n + 1}</sup>`)}`, `${X} = ${nstr(t)} のとき ${L} = ${nstr(w)}`, `${fp(nstr(t))} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
    },
    () => {   // √(x² + px + q)
      const t = ri(-2, 2), s = ri(1, 4), p = ri(-4, 4), q = s * s - t * t - p * t, cs = [1, p, q], ans = F_(2 * t + p, 2 * s), f = x => Math.sqrt(polyF(cs)(x));
      if (ans.n === 0) return null;
      return qNum(`関数 <i>f</i>(${X}) = ${sqH(pH(cs))} について、${fp(nstr(t))} を求めなさい。`, ans,
        { idea: '<i>u</i> = (中身) とおくと (√<i>u</i>)′ = <i>u</i>′/(2√<i>u</i>)。',
          hint: `<i>f</i>′(${X}) = ${fracHTML(pH(dCs(cs)), '2' + sqH(pH(cs)))}。`,
          steps: [`<i>f</i>′(${X}) = ${fracHTML(pH(dCs(cs)), '2' + sqH(pH(cs)))}`, `${X} = ${nstr(t)} のとき 中身 = ${s * s}，${pH(dCs(cs))} = ${nstr(2 * t + p)}`, `${fp(nstr(t))} = ${fracHTML(nstr(2 * t + p), `2 × ${s}`)} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
    },
    () => {   // 逆関数の微分
      const n = pick([3, 3, 5]), a = ri(1, 4), b = ri(-3, 3), t = ri(-2, 2), cs = n === 3 ? [1, 0, a, b] : [1, 0, 0, 0, a, b], f = polyF(cs), c = f(t);
      if (Math.abs(c) > 60) return null;
      const ans = F_(1, n * t ** (n - 1) + a);
      const g = y => { let lo = -10, hi = 10; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
      return qNum(`関数 <i>f</i>(${X}) = ${pH(cs)} の逆関数を <i>g</i>(${X}) とするとき、<i>g</i>′(${nstr(c)}) を求めなさい。`, ans,
        { idea: '逆関数の導関数：<i>y</i> = <i>g</i>(<i>x</i>) ⇔ <i>x</i> = <i>f</i>(<i>y</i>) なので <i>dy</i>/<i>dx</i> = 1/(<i>dx</i>/<i>dy</i>) = 1/<i>f</i>′(<i>y</i>)。',
          hint: `<i>g</i>(${nstr(c)}) は <i>f</i>(${Y}) = ${nstr(c)} となる ${Y}。${Y} = ${nstr(t)} を試してみよう。`,
          steps: [`<i>f</i>(${nstr(t)}) = ${nstr(c)} より <i>g</i>(${nstr(c)}) = ${nstr(t)}`, `<i>f</i>′(${X}) = ${pH(dCs(cs))}，<i>f</i>′(${nstr(t)}) = ${n * t ** (n - 1) + a}`, `<i>g</i>′(${nstr(c)}) = ${fracHTML('1', fp(nstr(t)))} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(g, c), 1e-6) });
    });

  gen('T5-5-4',
    () => {   // A sin kx + B cos kx の微分係数（a + b√3 の形）
      const k = pick([1, 2, 3]); let A, B; do { A = ri(-3, 3); B = ri(-3, 3); } while (!A || !B && Math.random() < 0.5 || (!A && !B));
      const ds = [15, 30, 45, 60, 90, 120, 135, 150, 210, 240, 300].filter(d => (d * k) % 30 === 0), d = pick(ds), th = d2r(d);
      const [cr, cq] = c30(d * k), [sr, sq] = s30(d * k);
      const a = F_(A * k).mul(cr).sub(F_(B * k).mul(sr)), b = F_(A * k).mul(cq).sub(F_(B * k).mul(sq));
      const ag = kx(k), fH = lcH([[A, `sin ${ag}`], [B, `cos ${ag}`]]), f = x => A * Math.sin(k * x) + B * Math.cos(k * x);
      return qMulti(`関数 <i>f</i>(${X}) = ${fH} について、${fp(ang(d))} を <i>a</i> + <i>b</i>√3（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`,
        [{ label: '<i>a</i>', answer: a }, { label: '<i>b</i>', answer: b }],
        { idea: '(sin <i>x</i>)′ = cos <i>x</i>，(cos <i>x</i>)′ = −sin <i>x</i>。sin <i>kx</i> は合成関数なので、さらに中身の微分 <i>k</i> を掛ける。',
          hint: `<i>f</i>′(${X}) = ${lcH([[A * k, `cos ${ag}`], [-B * k, `sin ${ag}`]])}。`,
          steps: [`<i>f</i>′(${X}) = ${lcH([[A * k, `cos ${ag}`], [-B * k, `sin ${ag}`]])}`, `${X} = ${ang(d)} のとき ${ag} = ${ang(d * k)}：cos ${ang(d * k)} = ${r3H(cr, cq)}，sin ${ang(d * k)} = ${r3H(sr, sq)}`, `${fp(ang(d))} = ${r3H(a, b)}`],
          verify: ([P1, Q1]) => nr(P1.toNumber() + Q1.toNumber() * Math.sqrt(3), dnum(f, th), 1e-7) });
    },
    () => {   // tan kx，sin²x・cos²x の微分係数
      if (Math.random() < 0.55) {
        const k = pick([1, 2, 3]), A = nz(-3, 3), phi = pick([0, 30, 45, 60, 120, 135, 150]), d = F_(phi, k);
        const c2 = { 0: F_(1), 30: F_(3, 4), 150: F_(3, 4), 45: F_(1, 2), 135: F_(1, 2), 60: F_(1, 4), 120: F_(1, 4) }[phi], ans = F_(A * k).div(c2), th = Math.PI * phi / 180 / k;
        const ag = kx(k), dH = piH(F_(phi, 180 * k)), f = x => A * Math.tan(k * x);
        return qNum(`関数 <i>f</i>(${X}) = ${cf(A)}tan ${ag} について、${fp(dH)} を求めなさい。`, ans,
          { idea: '(tan <i>x</i>)′ = 1/cos²<i>x</i>。tan <i>kx</i> はさらに中身の微分 <i>k</i> を掛ける。',
            hint: `<i>f</i>′(${X}) = ${fracHTML(nstr(A * k), `cos<sup>2</sup> ${ag}`)}。`,
            steps: [`<i>f</i>′(${X}) = ${fracHTML(nstr(A * k), `cos<sup>2</sup> ${ag}`)}`, `${X} = ${dH} のとき ${ag} = ${piH(F_(phi, 180))}，cos<sup>2</sup> ${piH(F_(phi, 180))} = ${fh(c2)}`, `${fp(dH)} = ${nstr(A * k)} ÷ ${fh(c2)} = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(f, th), 1e-6) });
      }
      const A = nz(-4, 4), isS = Math.random() < 0.5, d = pick([15, 45, 75, 105, 135, 165]), [sr] = s30(2 * d), ans = F_(isS ? A : -A).mul(sr), th = d2r(d);
      const f = x => A * (isS ? Math.sin(x) ** 2 : Math.cos(x) ** 2), fn = isS ? 'sin' : 'cos';
      return qNum(`関数 <i>f</i>(${X}) = ${cf(A)}${fn}<sup>2</sup> ${X} について、${fp(ang(d))} を求めなさい。`, ans,
        { idea: `${fn}<sup>2</sup> <i>x</i> = (${fn} <i>x</i>)<sup>2</sup> とみて合成関数の微分。2 sin <i>x</i> cos <i>x</i> = sin 2<i>x</i> を使うと計算が楽。`,
          hint: `<i>f</i>′(${X}) = ${nstr(isS ? 2 * A : -2 * A)} sin ${X} cos ${X} = ${cf(isS ? A : -A)}sin 2${X}。`,
          steps: [`<i>f</i>′(${X}) = ${nstr(A)} × 2${fn} ${X} × (${fn} ${X})′ = ${cf(isS ? A : -A)}sin 2${X}`, `${X} = ${ang(d)} のとき sin ${ang(2 * d)} = ${fh(sr)}`, `${fp(ang(d))} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(f, th), 1e-6) });
    },
    () => {   // 導関数を選ぶ（4択）
      const k = pick([2, 3]), S = Math.sin, C = Math.cos, T = Math.tan;
      const forms = [
        [`sin<sup>2</sup> ${X}`, x => S(x) ** 2, [[`2 sin ${X} cos ${X}`, x => 2 * S(x) * C(x)], [`2 sin ${X}`, x => 2 * S(x)], [`cos<sup>2</sup> ${X}`, x => C(x) ** 2], [`2 cos ${X}`, x => 2 * C(x)], [`${MINUS}2 sin ${X} cos ${X}`, x => -2 * S(x) * C(x)]]],
        [`cos(${X}<sup>2</sup>)`, x => C(x * x), [[`${MINUS}2${X} sin(${X}<sup>2</sup>)`, x => -2 * x * S(x * x)], [`${MINUS}sin(${X}<sup>2</sup>)`, x => -S(x * x)], [`2${X} sin(${X}<sup>2</sup>)`, x => 2 * x * S(x * x)], [`${MINUS}2${X} cos(${X}<sup>2</sup>)`, x => -2 * x * C(x * x)]]],
        [`tan ${k}${X}`, x => T(k * x), [[fracHTML(k, `cos<sup>2</sup> ${k}${X}`), x => k / C(k * x) ** 2], [fracHTML(1, `cos<sup>2</sup> ${k}${X}`), x => 1 / C(k * x) ** 2], [MINUS + fracHTML(k, `cos<sup>2</sup> ${k}${X}`), x => -k / C(k * x) ** 2], [fracHTML(k, `sin<sup>2</sup> ${k}${X}`), x => k / S(k * x) ** 2]]],
        [`${X} sin ${X}`, x => x * S(x), [[`sin ${X} + ${X} cos ${X}`, x => S(x) + x * C(x)], [`cos ${X}`, x => C(x)], [`${X} cos ${X}`, x => x * C(x)], [`sin ${X} ${MINUS} ${X} cos ${X}`, x => S(x) - x * C(x)]]],
        [fracHTML(`sin ${X}`, X), x => S(x) / x, [[fracHTML(`${X} cos ${X} ${MINUS} sin ${X}`, `${X}<sup>2</sup>`), x => (x * C(x) - S(x)) / x / x], [fracHTML(`sin ${X} ${MINUS} ${X} cos ${X}`, `${X}<sup>2</sup>`), x => (S(x) - x * C(x)) / x / x], [`cos ${X}`, x => C(x)], [fracHTML(`${X} cos ${X} + sin ${X}`, `${X}<sup>2</sup>`), x => (x * C(x) + S(x)) / x / x]]],
        [`cos<sup>3</sup> ${X}`, x => C(x) ** 3, [[`${MINUS}3 cos<sup>2</sup> ${X} sin ${X}`, x => -3 * C(x) ** 2 * S(x)], [`3 cos<sup>2</sup> ${X} sin ${X}`, x => 3 * C(x) ** 2 * S(x)], [`${MINUS}3 cos<sup>2</sup> ${X}`, x => -3 * C(x) ** 2], [`3 sin<sup>2</sup> ${X} cos ${X}`, x => 3 * S(x) ** 2 * C(x)], [`${MINUS}sin<sup>3</sup> ${X}`, x => -(S(x) ** 3)]]],
        [`sin(${k}${X} + 1)`, x => S(k * x + 1), [[`${k} cos(${k}${X} + 1)`, x => k * C(k * x + 1)], [`cos(${k}${X} + 1)`, x => C(k * x + 1)], [`${MINUS}${k} cos(${k}${X} + 1)`, x => -k * C(k * x + 1)], [`${k} sin(${k}${X} + 1)`, x => k * S(k * x + 1)]]]];
      const [fH, f, opts] = pick(forms), all = opts.map(([h, g]) => fnOpt(`${Y}′ = ${h}`, g));
      return chooseFn(`関数 ${Y} = ${fH} の導関数を選びなさい。`, all[0], all.slice(1), x => dnum(f, x), SAMP_T,
        { idea: '(sin <i>x</i>)′ = cos <i>x</i>，(cos <i>x</i>)′ = −sin <i>x</i>，(tan <i>x</i>)′ = 1/cos²<i>x</i>。中身が <i>x</i> でないときは合成関数の微分（中身の微分を掛ける）、積・商はそれぞれの公式。',
          hint: '外側の関数を微分してから、中身の微分を掛けるのを忘れないように。',
          steps: [`${Y} = ${fH}`, `${all[0].html}`] });
    });

  gen('T5-5-5',
    () => {   // log の微分係数
      const ty = pick(['abs', 'quad', 'base']);
      if (ty === 'abs') {
        const a = nz(-3, 3), b = ri(-4, 4), t = ri(-3, 3), w = a * t + b; if (!w) return null;
        const L = P.lin(a, b).html(), ans = F_(a, w), f = x => Math.log(Math.abs(a * x + b));
        return qNum(`関数 <i>f</i>(${X}) = ${LOG} |${L}| について、${fp(nstr(t))} を求めなさい。`, ans,
          { idea: '(log |<i>x</i>|)′ = 1/<i>x</i>。中身が1次式なら (log |<i>ax</i> + <i>b</i>|)′ = <i>a</i>/(<i>ax</i> + <i>b</i>)。',
            hint: `<i>f</i>′(${X}) = ${fracHTML(nstr(a), L)}。`, steps: [`<i>f</i>′(${X}) = ${fracHTML(`(${L})′`, L)} = ${fracHTML(nstr(a), L)}`, `${fp(nstr(t))} = ${fracHTML(nstr(a), nstr(w))} = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(f, t), 1e-6) });
      }
      const c = ri(1, 5), t = nz(-3, 3), cs = [1, 0, c], K = F_(2 * t, t * t + c), f0 = x => Math.log(x * x + c);
      if (ty === 'quad') {
        return qNum(`関数 <i>f</i>(${X}) = ${LOG}(${pH(cs)}) について、${fp(nstr(t))} を求めなさい。`, K,
          { idea: '(log <i>u</i>)′ = <i>u</i>′/<i>u</i>（<i>u</i> &gt; 0）。', hint: `<i>f</i>′(${X}) = ${fracHTML('2' + X, pH(cs))}。`,
            steps: [`<i>f</i>′(${X}) = ${fracHTML('2' + X, pH(cs))}`, `${fp(nstr(t))} = ${fracHTML(nstr(2 * t), nstr(t * t + c))} = ${fh(K)}`], verify: v => nr(v.toNumber(), dnum(f0, t), 1e-6) });
      }
      const a = pick([2, 3, 5, 10]);
      return qNum(`関数 <i>f</i>(${X}) = ${LG(a, `(${pH(cs)})`)} について、${fp(nstr(t))} を求めなさい。`, K,
        { post: ' × ' + fracHTML('1', `${LOG} ${a}`), idea: `底の変換で log<sub><i>a</i></sub> <i>u</i> = (log <i>u</i>)/(log <i>a</i>)。だから (log<sub><i>a</i></sub> <i>u</i>)′ = <i>u</i>′/(<i>u</i> log <i>a</i>)。`,
          hint: `<i>f</i>(${X}) = ${fracHTML(`${LOG}(${pH(cs)})`, `${LOG} ${a}`)} と書きかえよう。`,
          steps: [`<i>f</i>′(${X}) = ${fracHTML('2' + X, `(${pH(cs)}) ${LOG} ${a}`)}`, `${fp(nstr(t))} = ${fracHTML(nstr(2 * t), `${t * t + c} ${LOG} ${a}`)} = ${fh(K)} × ${fracHTML('1', `${LOG} ${a}`)}`],
          verify: v => nr(v.toNumber() / Math.log(a), dnum(x => Math.log(x * x + c) / Math.log(a), t), 1e-6) });
    },
    () => {   // 指数関数の積の微分係数（係数 × e^m）
      if (Math.random() < 0.5) {
        const p = ri(-3, 3), q = ri(-3, 3), t = ri(-1, 2), cs = [1, p, q], c = t * t + (p + 2) * t + p + q; if (!c) return null;
        const f = x => polyF(cs)(x) * Math.exp(x), ans = F_(c);
        return qNum(`関数 <i>f</i>(${X}) = (${pH(cs)})${ex(X)} について、${fp(nstr(t))} を求めなさい。`, ans,
          { post: ePost(t), idea: '(<i>e</i><sup><i>x</i></sup>)′ = <i>e</i><sup><i>x</i></sup>。積の導関数の公式を使い、<i>e</i><sup><i>x</i></sup> でくくる。',
            hint: `<i>f</i>′(${X}) = (${pH(dCs(cs))})${ex(X)} + (${pH(cs)})${ex(X)}。`,
            steps: [`<i>f</i>′(${X}) = (${pH([1, p + 2, p + q])})${ex(X)}`, `${fp(nstr(t))} = ${nstr(c)}${t === 0 ? '' : ePost(t)}`],
            verify: v => nr(v.toNumber() * Math.exp(t), dnum(f, t), 1e-7) });
      }
      const k = pick([2, 3, -1, -2]), p = ri(-3, 3), t = pick([0, 1, -1]), c = 1 + k * (t + p); if (!c) return null;
      const f = x => (x + p) * Math.exp(k * x), m = k * t;
      return qNum(`関数 <i>f</i>(${X}) = (${P.lin(1, p).html()})${ex(kx(k))} について、${fp(nstr(t))} を求めなさい。`, F_(c),
        { post: ePost(m), idea: '(<i>e</i><sup><i>kx</i></sup>)′ = <i>k</i><i>e</i><sup><i>kx</i></sup>（合成関数）。積の導関数の公式と合わせる。',
          hint: `(${ex(kx(k))})′ = ${cf(k)}${ex(kx(k))}。`,
          steps: [`<i>f</i>′(${X}) = ${ex(kx(k))} + (${P.lin(1, p).html()}) × ${cf(k)}${ex(kx(k))} = (${P.lin(k, 1 + k * p).html()})${ex(kx(k))}`, `${fp(nstr(t))} = ${nstr(c)}${ePost(m)}`],
          verify: v => nr(v.toNumber() * Math.exp(m), dnum(f, t), 1e-7) });
    },
    () => {   // aˣ の微分（p + q log a の形）
      const a = pick([2, 3, 5]);
      if (Math.random() < 0.6) {
        const c = ri(-2, 2), t = ri(0, 2), At = a ** t, p = F_(At), q = F_((t + c) * At), f = x => (x + c) * a ** x;
        return qMulti(`関数 <i>f</i>(${X}) = ${c ? `(${P.lin(1, c).html()})` : X}·${a}<sup>${X}</sup> について、${fp(t)} を <i>p</i> + <i>q</i> ${LOG} ${a}（<i>p</i>，<i>q</i> は有理数）の形で表すとき、<i>p</i>，<i>q</i> を求めなさい。`,
          [{ label: '<i>p</i>', answer: p }, { label: '<i>q</i>', answer: q }],
          { idea: '(<i>a</i><sup><i>x</i></sup>)′ = <i>a</i><sup><i>x</i></sup> log <i>a</i>。積の導関数の公式を使う。',
            hint: `<i>f</i>′(${X}) = ${a}<sup>${X}</sup> + ${c ? `(${P.lin(1, c).html()})` : X}·${a}<sup>${X}</sup> ${LOG} ${a}。`,
            steps: [`<i>f</i>′(${X}) = ${a}<sup>${X}</sup>{1 + ${c ? `(${P.lin(1, c).html()})` : X} ${LOG} ${a}}`, `${fp(t)} = ${At}(1 + ${pn(t + c)} ${LOG} ${a}) = ${lcH([[At, ''], [(t + c) * At, ' ' + LOG + ' ' + a]])}`],
            verify: ([P1, Q1]) => nr(P1.toNumber() + Q1.toNumber() * Math.log(a), dnum(f, t), 1e-7) });
      }
      const t = pick([1, -1, 2]); if (a === 5 && t === 2) return null;
      const At = a ** (t * t), q = F_(2 * t * At), f = x => a ** (x * x);
      return qMulti(`関数 <i>f</i>(${X}) = ${a}<sup>${X}<sup>2</sup></sup> について、${fp(nstr(t))} を <i>p</i> + <i>q</i> ${LOG} ${a}（<i>p</i>，<i>q</i> は有理数）の形で表すとき、<i>p</i>，<i>q</i> を求めなさい。`,
        [{ label: '<i>p</i>', answer: F_(0) }, { label: '<i>q</i>', answer: q }],
        { idea: '(<i>a</i><sup><i>u</i></sup>)′ = <i>a</i><sup><i>u</i></sup> log <i>a</i> × <i>u</i>′（合成関数）。', hint: `<i>u</i> = ${X}<sup>2</sup> とおくと <i>u</i>′ = 2${X}。`,
          steps: [`<i>f</i>′(${X}) = 2${X}·${a}<sup>${X}<sup>2</sup></sup> ${LOG} ${a}`, `${fp(nstr(t))} = ${nstr(2 * t)} × ${At} ${LOG} ${a} = ${nstr(2 * t * At)} ${LOG} ${a}`, `<i>p</i> = 0，<i>q</i> = ${nstr(2 * t * At)}`],
          verify: ([P1, Q1]) => nr(P1.toNumber() + Q1.toNumber() * Math.log(a), dnum(f, t), 1e-7) });
    },
    () => {   // 対数微分法
      if (Math.random() < 0.5) {
        const t = pick([2, 3]), T = t ** t, f = x => x ** x;
        return qMulti(`関数 ${Y} = ${X}<sup>${X}</sup>（${X} &gt; 0）について、${X} = ${t} における ${Y}′ の値を <i>p</i> + <i>q</i> ${LOG} ${t}（<i>p</i>，<i>q</i> は有理数）の形で表すとき、<i>p</i>，<i>q</i> を求めなさい。`,
          [{ label: '<i>p</i>', answer: F_(T) }, { label: '<i>q</i>', answer: F_(T) }],
          { idea: '対数微分法：両辺の対数をとって log <i>y</i> = <i>x</i> log <i>x</i>、両辺を <i>x</i> で微分すると <i>y</i>′/<i>y</i> = log <i>x</i> + 1。',
            hint: `${LOG} ${Y} = ${X} ${LOG} ${X} の両辺を ${X} で微分しよう。`,
            steps: [`${fracHTML(Y + '′', Y)} = ${LOG} ${X} + 1`, `${Y}′ = ${X}<sup>${X}</sup>(${LOG} ${X} + 1)`, `${X} = ${t}：${T}(${LOG} ${t} + 1) = ${T} + ${T} ${LOG} ${t}`],
            verify: ([P1, Q1]) => nr(P1.toNumber() + Q1.toNumber() * Math.log(t), dnum(f, t), 1e-7) });
      }
      const abc = shuffle([1, 2, 3]), [a, b, c] = abc, p = ri(1, 3), q = ri(1, 3), r = ri(1, 3);
      const y0 = F_(a ** p * b ** q, c ** r), ans = y0.mul(F_(p, a).add(F_(q, b)).sub(F_(r, c))), f = x => (x + a) ** p * (x + b) ** q / (x + c) ** r;
      const pw = (s, k) => k === 1 ? `(${s})` : `(${s})<sup>${k}</sup>`;
      return qNum(`関数 ${Y} = ${fracHTML(pw(P.lin(1, a).html(), p) + pw(P.lin(1, b).html(), q), pw(P.lin(1, c).html(), r))} について、${X} = 0 における ${Y}′ の値を求めなさい。`, ans,
        { idea: '積・商・累乗が多い式は、両辺の絶対値の対数をとってから微分する（対数微分法）。log|<i>y</i>| = (各因数の log の和・差)。',
          hint: `${LOG}|${Y}| = ${p === 1 ? '' : p}${LOG}|${P.lin(1, a).html()}| + ${q === 1 ? '' : q}${LOG}|${P.lin(1, b).html()}| ${MINUS} ${r === 1 ? '' : r}${LOG}|${P.lin(1, c).html()}|。`,
          steps: [`${fracHTML(Y + '′', Y)} = ${fracHTML(p, P.lin(1, a).html())} + ${fracHTML(q, P.lin(1, b).html())} ${MINUS} ${fracHTML(r, P.lin(1, c).html())}`, `${X} = 0 のとき ${Y} = ${fh(y0)}，${fracHTML(Y + '′', Y)} = ${fh(F_(p, a).add(F_(q, b)).sub(F_(r, c)))}`, `${Y}′ = ${fh(y0)} × ${F_(p, a).add(F_(q, b)).sub(F_(r, c)).isNeg() ? '(' + fh(F_(p, a).add(F_(q, b)).sub(F_(r, c))) + ')' : fh(F_(p, a).add(F_(q, b)).sub(F_(r, c)))} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(f, 0), 1e-6) });
    });

  gen('T5-5-6',
    () => {   // 第 n 次導関数の値
      const ty = pick(['inv', 'xe', 'sin']), n = ri(2, 4);
      if (ty === 'inv') {
        const a = ri(-3, 3), u = pick([-2, -1, 1, 2]), t = u - a, ans = F_((n % 2 ? -1 : 1) * fact(n), u ** (n + 1)), fc = z => zd(zk(1), za(z, zk(a)));
        return qNum(`関数 <i>f</i>(${X}) = ${fracHTML('1', P.lin(1, a).html())} について、${derH(n)}(${nstr(t)}) を求めなさい。`, ans,
          { idea: '何回か微分して規則を見つける。(<i>x</i> + <i>a</i>)<sup>−1</sup> を微分するたびに、指数が1つ下がり、係数に (指数) がかかる。',
            hint: `<i>f</i>(${X}) = (${P.lin(1, a).html()})<sup>${MINUS}1</sup>、<i>f</i>′(${X}) = ${MINUS}(${P.lin(1, a).html()})<sup>${MINUS}2</sup>，<i>f</i>″(${X}) = 2(${P.lin(1, a).html()})<sup>${MINUS}3</sup>，…`,
            steps: [`${derH(n)}(${X}) = ${n % 2 ? MINUS : ''}${fact(n)}(${P.lin(1, a).html()})<sup>${MINUS}${n + 1}</sup>`, `${X} = ${nstr(t)} のとき ${P.lin(1, a).html()} = ${nstr(u)}`, `${derH(n)}(${nstr(t)}) = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), cauchy(fc, t, n, 0.5), 1e-8) });
      }
      if (ty === 'xe') {
        const n2 = ri(2, 5), t = pick([0, 1, -1, 2]), c = t + n2; if (!c) return null;
        const fc = z => zm(z, zexp(z));
        return qNum(`関数 <i>f</i>(${X}) = ${X}${ex(X)} について、${derH(n2)}(${nstr(t)}) を求めなさい。`, F_(c),
          { post: ePost(t), idea: '1回微分するごとに <i>e</i><sup><i>x</i></sup> の前の1次式に 1 が足される：(<i>x</i>e<sup><i>x</i></sup>)⁽ⁿ⁾ = (<i>x</i> + <i>n</i>)<i>e</i><sup><i>x</i></sup>。',
            hint: `<i>f</i>′(${X}) = (${X} + 1)${ex(X)}，<i>f</i>″(${X}) = (${X} + 2)${ex(X)}，…`,
            steps: [`${derH(n2)}(${X}) = (${X} + ${n2})${ex(X)}`, `${derH(n2)}(${nstr(t)}) = ${nstr(c)}${ePost(t)}`],
            verify: v => nr(v.toNumber() * Math.exp(t), cauchy(fc, t, n2), 1e-8) });
      }
      const k = pick([1, 2, 3]), d = pick([0, 15, 30, 45, 60, 90, 120, 150]); if ((d * k) % 30) return null;
      const phi = d * k + 90 * n, [r, q] = s30(phi); if (q.n !== 0 || r.n === 0) return null;
      const ans = F_(k ** n).mul(r), fc = z => zsin(zsc(z, k));
      return qNum(`関数 <i>f</i>(${X}) = sin ${kx(k)} について、${derH(n)}(${ang(d)}) を求めなさい。`, ans,
        { idea: '(sin <i>x</i>)′ = cos <i>x</i> = sin(<i>x</i> + π/2)。だから sin <i>kx</i> を <i>n</i> 回微分すると <i>k</i><sup><i>n</i></sup> sin(<i>kx</i> + <i>n</i>π/2)。',
          hint: `<i>f</i>′(${X}) = ${cf(k)}cos ${kx(k)}，<i>f</i>″(${X}) = ${MINUS}${k * k === 1 ? '' : k * k}sin ${kx(k)}，… と微分していこう。`,
          steps: [`${derH(n)}(${X}) = ${k ** n === 1 ? '' : k ** n}sin(${kx(k)} + ${piH(F_(n, 2))})`, `${X} = ${ang(d)} のとき sin(${ang(d * k)} + ${piH(F_(n, 2))}) = ${fh(r)}`, `${derH(n)}(${ang(d)}) = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), cauchy(fc, d2r(d), n), 1e-8) });
    },
    () => {   // y″ + ay′ + by = 0 を満たす a, b
      const ty = pick(['ee', 'xe', 'es']); let yH, fc, a, b;
      if (ty === 'ee') {
        let p, q; do { p = nz(-3, 3); q = nz(-3, 3); } while (p === q);
        const A = pick([1, 2, 3, -1]), B = pick([1, 2, -1, -2]); yH = lcH([[A, ex(kx(p))], [B, ex(kx(q))]]); a = -(p + q); b = p * q;
        fc = z => za(zsc(zexp(zsc(z, p)), A), zsc(zexp(zsc(z, q)), B));
      } else if (ty === 'xe') {
        const p = nz(-3, 3), A = nz(-2, 2), B = ri(-3, 3); yH = `(${P.lin(A, B).html()})${ex(kx(p))}`; a = -2 * p; b = p * p;
        fc = z => zm(za(zsc(z, A), zk(B)), zexp(zsc(z, p)));
      } else {
        const p = ri(-2, 2), q = ri(1, 3); yH = `${p ? ex(kx(p)) + ' ' : ''}sin ${kx(q)}`; a = -2 * p; b = p * p + q * q;
        fc = z => zm(zexp(zsc(z, p)), zsin(zsc(z, q)));
      }
      return qMulti(`関数 ${Y} = ${yH} が、つねに ${Y}″ + <i>a</i>${Y}′ + <i>b</i>${Y} = 0 を満たすように、定数 <i>a</i>，<i>b</i> の値を求めなさい。`,
        [{ label: '<i>a</i>', answer: F_(a) }, { label: '<i>b</i>', answer: F_(b) }],
        { idea: `${Y}′，${Y}″ を計算して代入し、どんな <i>x</i> でも 0 になるように、同じ形の項（${ty === 'ee' ? '<i>e</i> の各項' : ty === 'xe' ? '<i>x</i><i>e</i><sup>…</sup> と <i>e</i><sup>…</sup>' : 'sin と cos'}）の係数を 0 にする。`,
          hint: ty === 'es' ? 'sin の項と cos の項の係数が、どちらも 0 になる条件を作ろう。' : `${Y}′，${Y}″ を求めて、${ex('…')} の項ごとに係数をまとめよう。`,
          steps: ty === 'ee' ? [`${ex('<i>px</i>')} は <i>p</i><sup>2</sup> + <i>ap</i> + <i>b</i> = 0 のとき方程式を満たす`, `<i>p</i> の2つの値が解になる2次方程式 → <i>a</i> = ${MINUS}(和)，<i>b</i> = (積)`, `<i>a</i> = ${nstr(a)}，<i>b</i> = ${nstr(b)}`]
            : [`${Y}′，${Y}″ を代入して、項ごとに係数を比べる`, `<i>a</i> = ${nstr(a)}，<i>b</i> = ${nstr(b)}`],
          verify: ([A1, B1]) => [0.31, -0.47, 0.83].every(x => { const y0 = cauchy(fc, x, 0), y1 = cauchy(fc, x, 1), y2 = cauchy(fc, x, 2); return Math.abs(y2 + A1.toNumber() * y1 + B1.toNumber() * y0) < 1e-8 * (1 + Math.abs(y2) + Math.abs(y1) + Math.abs(y0)); }) });
    },
    () => {   // 第 n 次導関数の式（4択）
      const N = '<i>n</i>', x0 = 1.3, k = pick([2, 3]);
      const sg = (e) => `(${MINUS}1)<sup>${e}</sup>`;
      const forms = [
        [`${X}${ex(X)}`, z => zm(z, zexp(z)), [[`(${X} + ${N})${ex(X)}`, n => (x0 + n) * Math.exp(x0)], [`(${X} ${MINUS} ${N})${ex(X)}`, n => (x0 - n) * Math.exp(x0)], [`${N}${X}${ex(X)}`, n => n * x0 * Math.exp(x0)], [`(${X} + 1)<sup>${N}</sup>${ex(X)}`, n => (x0 + 1) ** n * Math.exp(x0)], [`${X}${ex(X)} + ${N}`, n => x0 * Math.exp(x0) + n]]],
        [`sin ${X}`, z => zsin(z), [[`sin(${X} + ${fracHTML(N + 'π', 2)})`, n => Math.sin(x0 + n * Math.PI / 2)], [`cos(${X} + ${fracHTML(N + 'π', 2)})`, n => Math.cos(x0 + n * Math.PI / 2)], [`sin(${X} ${MINUS} ${fracHTML(N + 'π', 2)})`, n => Math.sin(x0 - n * Math.PI / 2)], [`${sg(N)} sin ${X}`, n => (-1) ** n * Math.sin(x0)], [`sin(${X} + ${N}π)`, n => Math.sin(x0 + n * Math.PI)]]],
        [fracHTML('1', X), z => zd(zk(1), z), [[fracHTML(`${sg(N)}${N}!`, `${X}<sup>${N}+1</sup>`), n => (-1) ** n * fact(n) / x0 ** (n + 1)], [fracHTML(`${sg(N)}${N}!`, `${X}<sup>${N}</sup>`), n => (-1) ** n * fact(n) / x0 ** n], [fracHTML(`${N}!`, `${X}<sup>${N}+1</sup>`), n => fact(n) / x0 ** (n + 1)], [fracHTML(`${sg(N + '+1')}${N}!`, `${X}<sup>${N}+1</sup>`), n => (-1) ** (n + 1) * fact(n) / x0 ** (n + 1)], [fracHTML(`${sg(N)}${N}`, `${X}<sup>${N}+1</sup>`), n => (-1) ** n * n / x0 ** (n + 1)]]],
        [`${LOG} ${X}`, z => [Math.log(Math.hypot(z[0], z[1])), Math.atan2(z[1], z[0])], [[fracHTML(`${sg(N + MINUS + '1')}(${N} ${MINUS} 1)!`, `${X}<sup>${N}</sup>`), n => (-1) ** (n - 1) * fact(n - 1) / x0 ** n], [fracHTML(`${sg(N)}(${N} ${MINUS} 1)!`, `${X}<sup>${N}</sup>`), n => (-1) ** n * fact(n - 1) / x0 ** n], [fracHTML(`${sg(N + MINUS + '1')}${N}!`, `${X}<sup>${N}+1</sup>`), n => (-1) ** (n - 1) * fact(n) / x0 ** (n + 1)], [fracHTML(`(${N} ${MINUS} 1)!`, `${X}<sup>${N}</sup>`), n => fact(n - 1) / x0 ** n]]],
        [ex(k + X), z => zexp(zsc(z, k)), [[`${k}<sup>${N}</sup>${ex(k + X)}`, n => k ** n * Math.exp(k * x0)], [`${k}${N}${ex(k + X)}`, n => k * n * Math.exp(k * x0)], [`${k}${ex(k + X)}`, n => k * Math.exp(k * x0)], [`${N}<sup>${k}</sup>${ex(k + X)}`, n => n ** k * Math.exp(k * x0)], [`${k}<sup>${N}</sup>${ex(X)}`, n => k ** n * Math.exp(x0)]]]];
      const [fH, fc, opts] = pick(forms), all = opts.map(([h, g]) => fnOpt(`${Y}<sup>(${N})</sup> = ${h}`, g));
      return chooseFn(`関数 ${Y} = ${fH} の第 ${N} 次導関数 ${Y}<sup>(${N})</sup> を表す式を選びなさい。`, all[0], all.slice(1), n => cauchy(fc, x0, n, 0.5), [1, 2, 3, 4, 5],
        { idea: '1回、2回、3回…と微分して並べ、規則を見つける。式が見つかったら <i>n</i> = 1, 2, 3 を入れて確かめる。',
          hint: `${Y}′，${Y}″，${Y}‴ を実際に計算して、${N} を使った式にまとめよう。`,
          steps: [`${Y} = ${fH} を何回か微分して規則を見る`, all[0].html] });
    });

  gen('T5-5-7',
    () => {   // 陰関数（円・だ円・双曲線）
      const ty = pick(['circ', 'ell', 'hyp']); let p, q, x0, y0, R, eqH, sgn;
      if (ty === 'circ') { const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 6, 10], [4, 3, 5]]); x0 = a * pick([1, -1]); y0 = b * pick([1, -1]); p = 1; q = 1; R = c * c; sgn = 1; eqH = `${X}<sup>2</sup> + ${Y}<sup>2</sup> = ${R}`; }
      else { p = ri(1, 4); q = ri(1, 4); if (p === q && ty === 'ell') return null; x0 = nz(-3, 3); y0 = nz(-3, 3); sgn = ty === 'ell' ? 1 : -1; R = p * x0 * x0 + sgn * q * y0 * y0; if (R <= 0) return null;
        eqH = `${cf(p)}${X}<sup>2</sup> ${sgn > 0 ? '+' : MINUS} ${q === 1 ? '' : q}${Y}<sup>2</sup> = ${R}`; }
      const ans = F_(-sgn * p * x0, q * y0), yf = x => Math.sign(y0) * Math.sqrt(sgn * (R - p * x * x) / q);
      return qNum(`${ty === 'circ' ? '円' : ty === 'ell' ? 'だ円' : '双曲線'} ${eqH} 上の点 (${nstr(x0)}, ${nstr(y0)}) における ${fracHTML('<i>dy</i>', '<i>dx</i>')} の値を求めなさい。`, ans,
        { idea: `${Y} を ${X} の関数とみて、両辺を ${X} で微分する。${Y}<sup>2</sup> の微分は 2${Y}·${Y}′（合成関数）。`,
          hint: `両辺を ${X} で微分すると ${nstr(2 * p)}${X} ${sgn > 0 ? '+' : MINUS} ${2 * q}${Y}${Y}′ = 0。`,
          steps: [`${nstr(2 * p)}${X} ${sgn > 0 ? '+' : MINUS} ${2 * q}${Y}${Y}′ = 0 より ${Y}′ = ${sgn > 0 ? MINUS : ''}${fracHTML(cf(p) + X, (q === 1 ? '' : q) + Y)}`, `(${nstr(x0)}, ${nstr(y0)}) を代入：${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(yf, x0, 1e-6), 1e-6) });
    },
    () => {   // 媒介変数表示
      const ty = pick(['poly', 'ell', 'cyc']), T = '<i>t</i>', TH2 = 'θ';
      if (ty === 'poly') {
        const a = ri(-3, 3), b = ri(-4, 4), c = ri(-3, 3), t = ri(-2, 2); if (2 * t + a === 0) return null;
        const ans = F_(3 * t * t + b, 2 * t + a), xf = s => s * s + a * s, yf = s => s ** 3 + b * s + c;
        const xH = px(1, a, 0).html().replace(/<i>x/g, '<i>t'), yH = px(1, 0, b, c).html().replace(/<i>x/g, '<i>t');
        return qNum(`媒介変数 ${T} で ${X} = ${xH}，${Y} = ${yH} と表される曲線について、${T} = ${nstr(t)} に対応する点における ${fracHTML('<i>dy</i>', '<i>dx</i>')} の値を求めなさい。`, ans,
          { idea: `${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fracHTML('<i>dy</i>/<i>dt</i>', '<i>dx</i>/<i>dt</i>')}。`, hint: `<i>dx</i>/<i>dt</i> = ${P.lin(2, a).html().replace(/<i>x/g, '<i>t')}，<i>dy</i>/<i>dt</i> = ${px(3, 0, b).html().replace(/<i>x/g, '<i>t')}。`,
            steps: [`${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fracHTML(px(3, 0, b).html().replace(/<i>x/g, '<i>t'), P.lin(2, a).html().replace(/<i>x/g, '<i>t'))}`, `${T} = ${nstr(t)} を代入：${fracHTML(nstr(3 * t * t + b), nstr(2 * t + a))} = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(yf, t) / dnum(xf, t), 1e-6) });
      }
      // cot の値：[r, 有理数か √3 の係数か]
      const cot = d => { const s = s30(d), c = c30(d); if (s[0].n === 0 && s[1].n === 0) return null; const sv = s[0].toNumber() + s[1].toNumber() * Math.sqrt(3), cv = c[0].toNumber() + c[1].toNumber() * Math.sqrt(3), v = cv / sv;
        const k = Math.round(v * 6), k3 = Math.round(v / Math.sqrt(3) * 6); return Math.abs(v - k / 6) < 1e-9 ? [F_(k, 6), 1] : [F_(k3, 6), 3]; };
      if (ty === 'ell') {
        const a = ri(1, 4), b = ri(1, 4), d = pick([30, 60, 120, 150, 210, 240, 300, 330]), [cv, m] = cot(d), ans = F_(-b, a).mul(cv), th = d2r(d);
        return qNum(`媒介変数 ${TH2} で ${X} = ${cf(a)}cos ${TH2}，${Y} = ${cf(b)}sin ${TH2} と表される曲線について、${TH2} = ${ang(d)} に対応する点における ${fracHTML('<i>dy</i>', '<i>dx</i>')} の値を求めなさい。`, ans,
          { post: m === 3 ? '√3' : '', idea: `${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fracHTML('<i>dy</i>/<i>d</i>θ', '<i>dx</i>/<i>d</i>θ')}。`, hint: `<i>dx</i>/<i>d</i>θ = ${MINUS}${cf(a)}sin θ，<i>dy</i>/<i>d</i>θ = ${cf(b)}cos θ。`,
            steps: [`${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fracHTML(cf(b) + 'cos θ', MINUS + cf(a) + 'sin θ')}`, `θ = ${ang(d)} のとき cos θ/sin θ = ${fh(cv)}${m === 3 ? '√3' : ''}`, `${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fh(ans)}${m === 3 ? '√3' : ''}`],
            verify: v => nr(v.toNumber() * Math.sqrt(m), dnum(s => b * Math.sin(s), th) / dnum(s => a * Math.cos(s), th), 1e-6) });
      }
      const a = ri(1, 3), d = pick([60, 120, 240, 300]), [cv, m] = cot(d / 2), th = d2r(d);
      return qNum(`媒介変数 ${TH2} で ${X} = ${a === 1 ? `θ ${MINUS} sin θ` : `${a}(θ ${MINUS} sin θ)`}，${Y} = ${a === 1 ? `1 ${MINUS} cos θ` : `${a}(1 ${MINUS} cos θ)`} と表される曲線（サイクロイド）について、${TH2} = ${ang(d)} に対応する点における ${fracHTML('<i>dy</i>', '<i>dx</i>')} の値を求めなさい。`, cv,
        { post: m === 3 ? '√3' : '', idea: `${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fracHTML('<i>dy</i>/<i>d</i>θ', '<i>dx</i>/<i>d</i>θ')}。`, hint: `<i>dx</i>/<i>d</i>θ = ${a === 1 ? '' : a}(1 ${MINUS} cos θ)，<i>dy</i>/<i>d</i>θ = ${cf(a)}sin θ。`,
          steps: [`${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fracHTML('sin θ', `1 ${MINUS} cos θ`)}`, `θ = ${ang(d)} を代入：${fh(cv)}${m === 3 ? '√3' : ''}`],
          verify: v => nr(v.toNumber() * Math.sqrt(m), dnum(s => a * (1 - Math.cos(s)), th) / dnum(s => a * (s - Math.sin(s)), th), 1e-6) });
    },
    () => {   // 陰関数（x² + cxy + y² = R，x³ + y³ = R）
      if (Math.random() < 0.6) {
        const c = pick([1, -1, 2, -2, 3]), x0 = nz(-3, 3), y0 = nz(-3, 3), R = x0 * x0 + c * x0 * y0 + y0 * y0, den = c * x0 + 2 * y0;
        if (R <= 0 || !den || c * c * x0 * x0 - 4 * (x0 * x0 - R) <= 0) return null;
        const ans = F_(-(2 * x0 + c * y0), den);
        const yf = x => { const D = c * c * x * x - 4 * (x * x - R), r1 = (-c * x + Math.sqrt(D)) / 2, r2 = (-c * x - Math.sqrt(D)) / 2; return Math.abs(r1 - y0) < Math.abs(r2 - y0) ? r1 : r2; };
        return qNum(`曲線 ${X}<sup>2</sup> ${c < 0 ? MINUS : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${X}${Y} + ${Y}<sup>2</sup> = ${R} 上の点 (${nstr(x0)}, ${nstr(y0)}) における ${fracHTML('<i>dy</i>', '<i>dx</i>')} の値を求めなさい。`, ans,
          { idea: `両辺を ${X} で微分する。${X}${Y} は積の微分で (${X}${Y})′ = ${Y} + ${X}${Y}′。`,
            hint: `両辺を ${X} で微分すると 2${X} ${c < 0 ? MINUS : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}(${Y} + ${X}${Y}′) + 2${Y}${Y}′ = 0。`,
            steps: [`(${lcH([[c, X], [2, Y]])})${Y}′ = ${MINUS}(${lcH([[2, X], [c, Y]])})`, `(${nstr(x0)}, ${nstr(y0)}) を代入：${nstr(den)}${Y}′ = ${nstr(-(2 * x0 + c * y0))}`, `${Y}′ = ${fh(ans)}`],
            verify: v => nr(v.toNumber(), dnum(yf, x0, 1e-6), 1e-6) });
      }
      const x0 = nz(-2, 2), y0 = nz(-3, 3), R = x0 ** 3 + y0 ** 3; if (!R) return null;
      const ans = F_(-x0 * x0, y0 * y0), yf = x => Math.cbrt(R - x ** 3);
      return qNum(`曲線 ${X}<sup>3</sup> + ${Y}<sup>3</sup> = ${nstr(R)} 上の点 (${nstr(x0)}, ${nstr(y0)}) における ${fracHTML('<i>dy</i>', '<i>dx</i>')} の値を求めなさい。`, ans,
        { idea: `両辺を ${X} で微分する。(${Y}<sup>3</sup>)′ = 3${Y}<sup>2</sup>${Y}′。`, hint: `3${X}<sup>2</sup> + 3${Y}<sup>2</sup>${Y}′ = 0。`,
          steps: [`${Y}′ = ${MINUS}${fracHTML(X + '<sup>2</sup>', Y + '<sup>2</sup>')}`, `(${nstr(x0)}, ${nstr(y0)}) を代入：${fh(ans)}`],
          verify: v => nr(v.toNumber(), dnum(yf, x0, 1e-6), 1e-6) });
    });
}

// =========================================================================
//  体系数学5 第6章 微分法の応用（T5-6-1〜T5-6-7，【発展】T5-6-X1）
//  自分で決めたこと：
//   ・【発展】T5-6-X1 は「ロピタルの定理」：0/0 の形（x → 0，x → 1）の極限値と、∞/∞・0×∞ の形の極限（4択）。
//   ・検算：極値・最大値・最小値は黄金分割法などで数値的に探しなおす。2階微分・変曲点・凹凸はコーシーの
//     積分公式（複素数）で計算しなおす。解の個数は細かい格子で符号の変化を数える。極限は両側の平均と
//     リチャードソン補外で数値的に求める。
//   ・答えに e・log・π・√3 が出るときは「aπ + b√3 の形」「p + q log k の形」（qMulti）か、
//     入力欄のうしろに e<sup>m</sup>・√m・π を出す形（qNum の post）。近似値は小数（style 'dec'）。
//   ・図：接線（T5-6-1 の3つの型すべて）、漸近線のグラフ（T5-6-4）。
// =========================================================================
{
  const za = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const zm = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  const zd = (p, q) => { const n = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / n, (p[1] * q[0] - p[0] * q[1]) / n]; };
  const zk = c => [c, 0], zsc = (p, c) => [p[0] * c, p[1] * c];
  const zexp = p => { const r = Math.exp(p[0]); return [r * Math.cos(p[1]), r * Math.sin(p[1])]; };
  const zsin = p => [Math.sin(p[0]) * Math.cosh(p[1]), Math.cos(p[0]) * Math.sinh(p[1])];
  const zcos = p => [Math.cos(p[0]) * Math.cosh(p[1]), -Math.sin(p[0]) * Math.sinh(p[1])];
  const zlog = p => [Math.log(Math.hypot(p[0], p[1])), Math.atan2(p[1], p[0])];
  const zpoly = cs => z => cs.reduce((s, c) => za(zm(s, z), zk(toFr(c).toNumber())), zk(0));
  /** n 階の微分係数（コーシーの積分公式。半径 r の円の内側に特異点がないこと） */
  const cauchy = (f, x, n, r = 0.4, N = 96) => {
    let s = 0;
    for (let k = 0; k < N; k++) { const th = 2 * Math.PI * k / N, w = f([x + r * Math.cos(th), r * Math.sin(th)]); s += w[0] * Math.cos(n * th) + w[1] * Math.sin(n * th); }
    return fact(n) * s / N / r ** n;
  };
  /** 黄金分割法：[a, b] での最小の点と値 */
  const gmin = (f, a, b) => {
    const g = (Math.sqrt(5) - 1) / 2; let c = b - g * (b - a), d = a + g * (b - a), fc = f(c), fd = f(d);
    for (let i = 0; i < 120; i++) { if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = f(c); } else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = f(d); } }
    const x = (a + b) / 2; return [x, f(x)];
  };
  /** [a, b] 全体での最小値（格子で探してから黄金分割法で細かく。両端も入れる） */
  const gminAll = (f, a, b, N = 3000) => {
    let bi = 0, bv = Infinity; for (let i = 0; i <= N; i++) { const v = f(a + (b - a) * i / N); if (v < bv) { bv = v; bi = i; } }
    const h = (b - a) / N, lo = Math.max(a, a + (bi - 1) * h), hi = Math.min(b, a + (bi + 1) * h), r = gmin(f, lo, hi);
    return Math.min(r[1], f(a), f(b));
  };
  /** x → a の極限の数値（両側の平均とリチャードソン補外） */
  const limN = (f, a, h = 0.01) => { const g = s => (f(a + s) + f(a - s)) / 2; return (4 * g(h / 2) - g(h)) / 3; };
  // ---- 表示 ----
  const Y = '<i>y</i>', T = '<i>t</i>', LOG = 'log';
  const fp = t => `<i>f</i>′(${t})`;
  const cf = c => c === 1 ? '' : c === -1 ? MINUS : nstr(c);
  const kx = k => lcH([[k, X]]);
  const ex = s => `${EE}<sup>${s}</sup>`;
  const ePost = m => m === 0 ? '' : m === 1 ? ' ' + EE : ` ${EE}<sup>${nstr(m)}</sup>`;
  const ang = d => piH(F_(d, 180));
  const lin = a => P.lin(1, -a).html();
  const s30 = d => { const t = ((d % 360) + 360) % 360, h = F_(1, 2), z = F_(0); return { 0: [z, z], 30: [h, z], 60: [z, h], 90: [F_(1), z], 120: [z, h], 150: [h, z], 180: [z, z], 210: [h.neg(), z], 240: [z, h.neg()], 270: [F_(-1), z], 300: [z, h.neg()], 330: [h.neg(), z] }[t]; };
  const c30 = d => s30(d + 90);
  const pr = fr => fr.isNeg() ? '(' + fh(fr) + ')' : fh(fr);
  const tH = cs => pH(cs).replace(/<i>x/g, '<i>t');
  /** 整数 n を 10^k でわった小数の文字（402, 2 → 4.02） */
  const dec = (n, k) => { const s = String(Math.abs(n)).padStart(k + 1, '0'); return (n < 0 ? MINUS : '') + s.slice(0, s.length - k) + '.' + s.slice(s.length - k); };

  gen('T5-6-1',
    () => {   // 接線・法線（いろいろな関数）
      const ty = pick(['frac', 'sqrt', 'log', 'exp', 'xexp']); let f, fH, dH, t, y0, d, lo, hi;
      if (ty === 'frac') {
        const p = nz(-3, 3), q = ri(-4, 4), r = nz(-3, 3); if (p * r - q === 0) return null;
        const u = pick([-2, -1, 1, 2]); t = u - r; y0 = F_(p * t + q, u); d = F_(p * r - q, u * u); f = x => (p * x + q) / (x + r);
        fH = fracHTML(P.lin(p, q).html(), P.lin(1, r).html()); dH = fracHTML(nstr(p * r - q), `(${P.lin(1, r).html()})<sup>2</sup>`);
        if (u > 0) { lo = -r + 0.45; hi = t + 2.5; } else { lo = t - 2.5; hi = -r - 0.45; }
      } else if (ty === 'sqrt') {
        const a = ri(1, 3), s = ri(1, 3); t = ri(-2, 3); const b = s * s - a * t; y0 = F_(s); d = F_(a, 2 * s); f = x => Math.sqrt(a * x + b);
        fH = `√(${P.lin(a, b).html()})`; dH = fracHTML(nstr(a), `2√(${P.lin(a, b).html()})`); lo = -b / a + 0.01; hi = t + 3;
      } else if (ty === 'log') {
        const a = ri(1, 3); t = ri(-2, 2); const b = 1 - a * t; y0 = F_(0); d = F_(a); f = x => Math.log(a * x + b);
        fH = `${LOG}(${P.lin(a, b).html()})`; dH = fracHTML(nstr(a), P.lin(a, b).html()); lo = t - 1 / a + 0.06; hi = t + 3;
      } else if (ty === 'exp') {
        const a = pick([1, 2, -1, -2]); t = ri(-2, 2); const b = -a * t; y0 = F_(1); d = F_(a); f = x => Math.exp(a * x + b);
        fH = ex(P.lin(a, b).html()); dH = `${cf(a)}${ex(P.lin(a, b).html())}`; lo = t - 2; hi = t + 2;
      } else {
        const c = ri(-3, 3); t = 0; y0 = F_(c); d = F_(c + 1); f = x => (x + c) * Math.exp(x);
        fH = `${c ? `(${P.lin(1, c).html()})` : X}${ex(X)}`; dH = `(${P.lin(1, c + 1).html()})${ex(X)}`; lo = -3; hi = 2;
      }
      if (t === 0 && y0.n === 0) return null;
      const normal = d.n !== 0 && Math.random() < 0.4, M = normal ? F_(-1).div(d) : d, K = y0.sub(M.mul(F_(t)));
      if (Math.abs(M.toNumber()) > 6) return null;
      const fig = plotFig({ x0: lo, x1: hi, curves: [{ f }, { f: x => M.toNumber() * x + K.toNumber() }], marks: [{ name: 'A', x: t, y: y0.toNumber(), dir: 90 }], aria: `曲線と${normal ? '法線' : '接線'}の図` });
      return qMulti(`曲線 ${Y} = ${fH} 上の点 A(${nstr(t)}, ${fh(y0)}) における${normal ? '法線' : '接線'}の方程式を ${Y} = <i>m</i>${X} + <i>k</i> の形で表すとき、<i>m</i>，<i>k</i> を求めなさい。`,
        [{ label: '<i>m</i>', answer: M }, { label: '<i>k</i>', answer: K }],
        { fig, idea: normal ? '法線は接線に垂直な直線。接線の傾きが <i>f</i>′(<i>a</i>) なら、法線の傾きは −1/<i>f</i>′(<i>a</i>)。' : '点 (<i>a</i>, <i>f</i>(<i>a</i>)) における接線は <i>y</i> − <i>f</i>(<i>a</i>) = <i>f</i>′(<i>a</i>)(<i>x</i> − <i>a</i>)。',
          hint: `${Y}′ = ${dH}。${X} = ${nstr(t)} を代入すると接線の傾き。`,
          steps: [`${Y}′ = ${dH}，${X} = ${nstr(t)} のとき 接線の傾き ${fh(d)}`, normal ? `法線の傾き ${MINUS}1 ÷ ${pr(d)} = ${fh(M)}` : `傾き ${fh(M)}`, `${Y} ${MINUS} ${pr(y0)} = ${fh(M)}${t ? `(${lin(t)})` : X} → ${Y} = ${lcH([[M, X], [K, '']])}`],
          verify: ([M1, K1]) => { const s = dnum(f, t), m = M1.toNumber(); return (normal ? nr(m * s, -1, 1e-6) : nr(m, s, 1e-6)) && nr(f(t), m * t + K1.toNumber(), 1e-9); } });
    },
    () => {   // 曲線の外の点から引いた接線
      if (Math.random() < 0.5) {
        const k = ri(1, 2), c = ri(1, 2), a = k * k, M = F_(c, 2 * k), Nn = F_(c * k, 2), x1 = 2 * a + 1.5;
        const F = axesFig({ x0: -a - 0.6, x1, y0: -0.6, y1: c * Math.sqrt(x1) + 0.4, aria: '曲線と接線の図' });
        F.fn(x => c * Math.sqrt(x), 0, x1).fn(x => M.toNumber() * x + Nn.toNumber(), -a - 0.6, x1, 'hl').pt('P', -a, 0, 270).pt('T', a, c * k, 120);
        return qMulti(`点 P(${nstr(-a)}, 0) から曲線 ${Y} = ${cf(c)}√${X} に接線を引く。接線の方程式を ${Y} = <i>m</i>${X} + <i>n</i> の形で表すとき、<i>m</i>，<i>n</i> を求めなさい。`,
          [{ label: '<i>m</i>', answer: M }, { label: '<i>n</i>', answer: Nn }],
          { fig: F.done(), idea: '接点を (<i>t</i>, <i>f</i>(<i>t</i>)) とおいて接線の方程式を作り、それが点 P を通る条件から <i>t</i> を求める。',
            hint: `接点 T(<i>t</i>, ${cf(c)}√<i>t</i>) での接線は ${Y} = ${fracHTML(nstr(c), '2√<i>t</i>')}(${X} ${MINUS} <i>t</i>) + ${cf(c)}√<i>t</i>。`,
            steps: [`点 P を通るので 0 = ${fracHTML(nstr(c), '2√<i>t</i>')}(${nstr(-a)} ${MINUS} <i>t</i>) + ${cf(c)}√<i>t</i>`, `両辺に 2√<i>t</i> を掛けて整理すると <i>t</i> = ${a}`, `接線 ${Y} = ${lcH([[M, X], [Nn, '']])}`],
            verify: ([M1, N1]) => { const m = M1.toNumber(), n = N1.toNumber(); return m > 0 && Math.abs(n - m * a) < 1e-9 && Math.abs(c * c - 4 * m * n) < 1e-9; } });
      }
      let t1, t2; do { t1 = nz(-3, 3); t2 = nz(-3, 3); } while (t1 >= t2 || ![1, 2, -1, -2].includes(t1 + t2));
      const q = 2 / (t1 + t2), p = q * t1 * t2, s1 = F_(-1, t1 * t1), s2 = F_(-1, t2 * t2), lo2 = s1.cmp(s2) < 0 ? s1 : s2, hi2 = s1.cmp(s2) < 0 ? s2 : s1;
      const xs = [p, t1, t2], ys = [q, 1 / t1, 1 / t2], x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 1;
      const F = axesFig({ x0, x1, y0, y1, aria: '曲線と接線の図' });
      F.fn(x => 1 / x, x0, -0.02).fn(x => 1 / x, 0.02, x1);
      for (const t of [t1, t2]) F.fn(x => -x / (t * t) + 2 / t, x0, x1, 'hl');
      F.pt('P', p, q, q > 0 ? 90 : 270);
      return qMulti(`点 P(${nstr(p)}, ${nstr(q)}) から曲線 ${Y} = ${fracHTML('1', X)} に引いた2本の接線の傾きを求めなさい。`,
        [{ label: '傾き（小さいほう）', answer: lo2 }, { label: '傾き（大きいほう）', answer: hi2 }],
        { fig: F.done(), idea: '接点を (<i>t</i>, 1/<i>t</i>) とおいて接線の方程式を作り、点 P を通る条件から <i>t</i> を求める。',
          hint: `接点 (<i>t</i>, ${fracHTML('1', '<i>t</i>')}) での接線は ${Y} = ${MINUS}${fracHTML('1', '<i>t</i><sup>2</sup>')}${X} + ${fracHTML('2', '<i>t</i>')}。`,
          steps: [`P を通るので ${nstr(q)} = ${MINUS}${fracHTML(nstr(p), '<i>t</i><sup>2</sup>')} + ${fracHTML('2', '<i>t</i>')} → ${lcH([[q, '<i>t</i><sup>2</sup>'], [-2, '<i>t</i>'], [p, '']])} = 0`, `<i>t</i> = ${nstr(t1)}，${nstr(t2)}`, `傾き ${MINUS}1/<i>t</i><sup>2</sup> は ${fh(lo2)}，${fh(hi2)}`],
          verify: ([A, B]) => A.cmp(B) < 0 && [A, B].every(M1 => { const m = M1.toNumber(); return m < 0 && Math.abs((q - m * p) ** 2 + 4 * m) < 1e-9; }) });
    },
    () => {   // 円の接線
      const [a, b, c] = pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]]), x0 = a * pick([1, -1]), y0 = b * pick([1, -1]), R = c * c;
      const M = F_(-x0, y0), K = F_(R, y0);
      const F = axesFig({ x0: -c - 1, x1: c + 1, y0: -c - 1, y1: c + 1, aria: '円と接線の図' });
      F.curve(s => c * Math.cos(s), s => c * Math.sin(s), 0, 2 * Math.PI).fn(x => M.toNumber() * x + K.toNumber(), -c - 1, c + 1, 'hl').pt('A', x0, y0, Math.atan2(y0, x0) * 180 / Math.PI);
      return qMulti(`円 ${X}<sup>2</sup> + ${Y}<sup>2</sup> = ${R} 上の点 A(${nstr(x0)}, ${nstr(y0)}) における接線の方程式を ${Y} = <i>m</i>${X} + <i>k</i> の形で表すとき、<i>m</i>，<i>k</i> を求めなさい。`,
        [{ label: '<i>m</i>', answer: M }, { label: '<i>k</i>', answer: K }],
        { fig: F.done(), idea: '両辺を x で微分して 2x + 2yy′ = 0 から接線の傾き −x/y を出す（公式 x₁x + y₁y = r² でもよい）。',
          hint: `点 A で ${Y}′ = ${MINUS}${fracHTML(X, Y)} = ${fh(M)}。`,
          steps: [`2${X} + 2${Y}${Y}′ = 0 → ${Y}′ = ${MINUS}${fracHTML(X, Y)}，A で ${fh(M)}`, `${Y} ${MINUS} ${pn(y0)} = ${fh(M)}(${lin(x0)})`, `${Y} = ${lcH([[M, X], [K, '']])}（${lcH([[x0, X], [y0, Y]])} = ${R} と同じ）`],
          verify: ([M1, K1]) => { const m = M1.toNumber(), k = K1.toNumber(); return nr(Math.abs(k) / Math.sqrt(1 + m * m), c, 1e-9) && nr(y0, m * x0 + k, 1e-9); } });
    });

  // 平均値の定理：x³ + kx で c がちょうど1つ有理数になる区間
  const CUB = []; for (let p = -4; p <= 4; p++) for (let q = p + 1; q <= 4; q++) {
    const s = F_(p * p + p * q + q * q, 3), rn = Math.round(Math.sqrt(s.n)), rd = Math.round(Math.sqrt(s.d));
    if (rn * rn !== s.n || rd * rd !== s.d || !rn) continue;
    const c = F_(rn, rd), ins = [c, c.neg()].filter(v => v.toNumber() > p && v.toNumber() < q);
    if (ins.length === 1) CUB.push([p, q, ins[0]]);
  }
  gen('T5-6-2',
    () => {   // 平均値の定理の c（有理数）
      const ty = pick(['quad', 'cub', 'sqrt', 'inv']); let f, fH, a, b, c, dH, fa, fb;
      if (ty === 'quad') { const A = nz(-3, 3), B = ri(-4, 4), C = ri(-4, 4); a = ri(-3, 2); b = ri(a + 1, 4); c = F_(a + b, 2); f = polyF([A, B, C]); fH = pH([A, B, C]); dH = pH([2 * A, B]); fa = pEv([A, B, C], a); fb = pEv([A, B, C], b); }
      else if (ty === 'cub') { const k = ri(-3, 3); [a, b, c] = pick(CUB); f = polyF([1, 0, k, 0]); fH = pH([1, 0, k, 0]); dH = pH([3, 0, k]); fa = pEv([1, 0, k, 0], a); fb = pEv([1, 0, k, 0], b); }
      else if (ty === 'sqrt') { const p = ri(0, 3), q = ri(p + 1, 4); a = p * p; b = q * q; c = F_((p + q) ** 2, 4); f = Math.sqrt; fH = '√' + X; dH = fracHTML('1', '2√' + X); fa = F_(p); fb = F_(q); }
      else { const k = nz(-3, 3); [a, b] = pick([[1, 4], [1, 9], [2, 8], [4, 9], [1, 16], [3, 12], [2, 18], [4, 16]]); c = F_(Math.round(Math.sqrt(a * b))); f = x => k / x; fH = fracHTML(nstr(k), X); dH = fracHTML(nstr(-k), X + '<sup>2</sup>'); fa = F_(k, a); fb = F_(k, b); }
      const slope = (f(b) - f(a)) / (b - a), sl = fb.sub(fa).div(F_(b - a));
      return qNum(`関数 <i>f</i>(${X}) = ${fH} と区間 ${nstr(a)} ≦ ${X} ≦ ${nstr(b)} について、平均値の定理 ${fracHTML(`<i>f</i>(${nstr(b)}) ${MINUS} <i>f</i>(${nstr(a)})`, `${nstr(b)} ${MINUS} ${pn(a)}`)} = ${fp('<i>c</i>')}，${nstr(a)} &lt; <i>c</i> &lt; ${nstr(b)} を満たす <i>c</i> の値を求めなさい。`, c,
        { pre: '<i>c</i> =', idea: '平均値の定理：区間の両端を結ぶ直線の傾きと、接線の傾きが等しくなる点 <i>c</i> が、区間の内側にある。',
          hint: `<i>f</i>′(${X}) = ${dH}。左辺の傾きを計算して <i>f</i>′(<i>c</i>) と等しくおこう。`,
          steps: [`左辺 = ${fracHTML(`${fh(fb)} ${MINUS} ${pr(fa)}`, nstr(b - a))} = ${fh(sl)}`, `${fp('<i>c</i>')} = ${dH.replace(/<i>x/g, '<i>c')} = ${fh(sl)}`, `${nstr(a)} &lt; <i>c</i> &lt; ${nstr(b)} より <i>c</i> = ${fh(c)}`],
          verify: v => { const x = v.toNumber(); return x > a && x < b && nr(dnum(f, x), slope, 1e-7); } });
    },
    () => {   // log の平均値の定理（c = pe + q）
      const a = ri(-3, 3), k = nz(-3, 3), m = ri(-2, 2), A = 1 - a, f = x => k * Math.log(x + a) + m * x;
      const fH = lcH([[k, `${LOG}(${a ? P.lin(1, a).html() : X})`], [m, X]]).replace(`${LOG}(${X})`, `${LOG} ${X}`);
      const bH = a === 0 ? EE : `${EE} ${a > 0 ? MINUS : '+'} ${Math.abs(a)}`;
      return qMulti(`関数 <i>f</i>(${X}) = ${fH} と区間 ${nstr(A)} ≦ ${X} ≦ ${bH} について、平均値の定理の <i>c</i>（${nstr(A)} &lt; <i>c</i> &lt; ${bH}）を <i>p</i>${EE} + <i>q</i>（<i>p</i>，<i>q</i> は有理数）の形で表すとき、<i>p</i>，<i>q</i> を求めなさい。`,
        [{ label: '<i>p</i>', answer: F_(1) }, { label: '<i>q</i>', answer: F_(-1 - a) }],
        { idea: '{<i>f</i>(<i>b</i>) − <i>f</i>(<i>a</i>)}/(<i>b</i> − <i>a</i>) = <i>f</i>′(<i>c</i>) を <i>c</i> について解く。log の中が 1 と <i>e</i> になる区間なので計算が簡単。',
          hint: `${X} = ${nstr(A)} で ${a ? P.lin(1, a).html() : X} = 1、${X} = ${bH} で ${a ? P.lin(1, a).html() : X} = ${EE}。`,
          steps: [`<i>f</i>(${bH}) ${MINUS} <i>f</i>(${nstr(A)}) = ${lcH([[k, ''], [m, `(${EE} ${MINUS} 1)`]])}`, `左辺 = ${fracHTML(nstr(k), `${EE} ${MINUS} 1`)}${m ? ` ${m < 0 ? MINUS : '+'} ${Math.abs(m)}` : ''}，${fp('<i>c</i>')} = ${fracHTML(nstr(k), `<i>c</i>${a ? ` ${a > 0 ? '+' : MINUS} ${Math.abs(a)}` : ''}`)}${m ? ` ${m < 0 ? MINUS : '+'} ${Math.abs(m)}` : ''}`, `<i>c</i>${a ? ` ${a > 0 ? '+' : MINUS} ${Math.abs(a)}` : ''} = ${EE} ${MINUS} 1 → <i>c</i> = ${lcH([[1, EE], [-1 - a, '']])}`],
          verify: ([P1, Q1]) => { const cc = P1.toNumber() * Math.E + Q1.toNumber(), lo = A, hi = Math.E - a; return cc > lo && cc < hi && nr(dnum(f, cc), (f(hi) - f(lo)) / (hi - lo), 1e-7); } });
    },
    () => {   // 平均値の定理から出る不等式（4択）
      const pts = [[0.5, 1], [1, 2], [1, 3], [2, 5], [0.2, 4], [3, 3.1], [0.1, 0.3], [5, 9]];
      const A = '<i>a</i>', B = '<i>b</i>', o = (html, pred) => ivOpt(html, pred), ty = pick(['log', 'exp', 'sqrt']);
      let right, wr, fH, d;
      if (ty === 'log') {
        fH = `${LOG} ${X}`; d = `${LOG} ${B} ${MINUS} ${LOG} ${A}`; const L = ([a, b]) => Math.log(b) - Math.log(a);
        right = o(`${fracHTML(`${B} ${MINUS} ${A}`, B)} &lt; ${d} &lt; ${fracHTML(`${B} ${MINUS} ${A}`, A)}`, ab => (ab[1] - ab[0]) / ab[1] < L(ab) && L(ab) < (ab[1] - ab[0]) / ab[0]);
        wr = [o(`${fracHTML(`${B} ${MINUS} ${A}`, A)} &lt; ${d} &lt; ${fracHTML(`${B} ${MINUS} ${A}`, B)}`, ab => (ab[1] - ab[0]) / ab[0] < L(ab) && L(ab) < (ab[1] - ab[0]) / ab[1]),
          o(`${d} &lt; ${fracHTML(`${B} ${MINUS} ${A}`, B)}`, ab => L(ab) < (ab[1] - ab[0]) / ab[1]), o(`${d} &gt; ${fracHTML(`${B} ${MINUS} ${A}`, A)}`, ab => L(ab) > (ab[1] - ab[0]) / ab[0]), o(`${d} &gt; ${B} ${MINUS} ${A}`, ab => L(ab) > ab[1] - ab[0])];
      } else if (ty === 'exp') {
        fH = ex(X); d = `${ex(B)} ${MINUS} ${ex(A)}`; const D = ([a, b]) => Math.exp(b) - Math.exp(a);
        right = o(`${ex(A)}(${B} ${MINUS} ${A}) &lt; ${d} &lt; ${ex(B)}(${B} ${MINUS} ${A})`, ([a, b]) => Math.exp(a) * (b - a) < D([a, b]) && D([a, b]) < Math.exp(b) * (b - a));
        wr = [o(`${ex(B)}(${B} ${MINUS} ${A}) &lt; ${d} &lt; ${ex(A)}(${B} ${MINUS} ${A})`, ([a, b]) => Math.exp(b) * (b - a) < D([a, b]) && D([a, b]) < Math.exp(a) * (b - a)),
          o(`${d} &lt; ${ex(A)}(${B} ${MINUS} ${A})`, ([a, b]) => D([a, b]) < Math.exp(a) * (b - a)), o(`${d} &gt; ${ex(B)}(${B} ${MINUS} ${A})`, ([a, b]) => D([a, b]) > Math.exp(b) * (b - a)), o(`${d} &lt; ${B} ${MINUS} ${A}`, ([a, b]) => D([a, b]) < b - a)];
      } else {
        fH = '√' + X; d = `√${B} ${MINUS} √${A}`; const D = ([a, b]) => Math.sqrt(b) - Math.sqrt(a);
        right = o(`${fracHTML(`${B} ${MINUS} ${A}`, `2√${B}`)} &lt; ${d} &lt; ${fracHTML(`${B} ${MINUS} ${A}`, `2√${A}`)}`, ([a, b]) => (b - a) / (2 * Math.sqrt(b)) < D([a, b]) && D([a, b]) < (b - a) / (2 * Math.sqrt(a)));
        wr = [o(`${fracHTML(`${B} ${MINUS} ${A}`, `2√${A}`)} &lt; ${d} &lt; ${fracHTML(`${B} ${MINUS} ${A}`, `2√${B}`)}`, ([a, b]) => (b - a) / (2 * Math.sqrt(a)) < D([a, b]) && D([a, b]) < (b - a) / (2 * Math.sqrt(b))),
          o(`${d} &lt; ${fracHTML(`${B} ${MINUS} ${A}`, `2√${B}`)}`, ([a, b]) => D([a, b]) < (b - a) / (2 * Math.sqrt(b))), o(`${d} &gt; ${fracHTML(`${B} ${MINUS} ${A}`, `2√${A}`)}`, ([a, b]) => D([a, b]) > (b - a) / (2 * Math.sqrt(a))), o(`${d} &gt; ${B} ${MINUS} ${A}`, ([a, b]) => D([a, b]) > b - a)];
      }
      return chooseIv(`0 &lt; ${A} &lt; ${B} のとき、<i>f</i>(${X}) = ${fH} に区間 ${A} ≦ ${X} ≦ ${B} で平均値の定理を使うと示される不等式を選びなさい。`, right, shuffle(wr), () => true, pts,
        { idea: '{<i>f</i>(<i>b</i>) − <i>f</i>(<i>a</i>)}/(<i>b</i> − <i>a</i>) = <i>f</i>′(<i>c</i>)（<i>a</i> &lt; <i>c</i> &lt; <i>b</i>）として、<i>f</i>′ が増加か減少かを使って <i>f</i>′(<i>c</i>) を挟む。',
          hint: `<i>f</i>′(${X}) は ${ty === 'exp' ? '増加' : '減少'}関数。<i>f</i>′(<i>b</i>) と <i>f</i>′(<i>a</i>) の間に <i>f</i>′(<i>c</i>) がある。`,
          steps: [`${d} = (${B} ${MINUS} ${A})${fp('<i>c</i>')}，${A} &lt; <i>c</i> &lt; ${B}`, `${fp(X)} は${ty === 'exp' ? '増加' : '減少'}するので ${ty === 'exp' ? `${fp(A)} &lt; ${fp('<i>c</i>')} &lt; ${fp(B)}` : `${fp(B)} &lt; ${fp('<i>c</i>')} &lt; ${fp(A)}`}`, right.html] });
    });

  gen('T5-6-X1',
    () => {   // ロピタルの定理（x → 0）
      const ty = ri(0, 5); let numH, denH, f, ans, st;
      if (ty === 0) { const a = nz(-3, 3), b = ri(1, 3); numH = `${ex(kx(a))} ${MINUS} 1`; denH = `sin ${kx(b)}`; f = x => (Math.exp(a * x) - 1) / Math.sin(b * x); ans = F_(a, b); st = [`= lim ${fracHTML(cf(a) + ex(kx(a)), `${b === 1 ? '' : b}cos ${kx(b)}`)}`, `= ${fh(ans)}`]; }
      else if (ty === 1) { const a = nz(-3, 3), b = nz(-3, 3); numH = `${LOG}(${lcH([[1, ''], [a, X]])})`; denH = `${ex(kx(b))} ${MINUS} 1`; f = x => Math.log(1 + a * x) / (Math.exp(b * x) - 1); ans = F_(a, b); st = [`= lim ${fracHTML(fracHTML(nstr(a), lcH([[1, ''], [a, X]])), cf(b) + ex(kx(b)))}`, `= ${fh(ans)}`]; }
      else if (ty === 2) { const a = ri(1, 4); numH = `1 ${MINUS} cos ${kx(a)}`; denH = `${X}<sup>2</sup>`; f = x => (1 - Math.cos(a * x)) / (x * x); ans = F_(a * a, 2); st = [`= lim ${fracHTML(`${cf(a)}sin ${kx(a)}`, '2' + X)}`, `= lim ${fracHTML(`${a * a === 1 ? '' : a * a}cos ${kx(a)}`, '2')} = ${fh(ans)}`]; }
      else if (ty === 3) { const a = nz(-3, 3); numH = `${ex(kx(a))} ${MINUS} 1 ${a < 0 ? '+' : MINUS} ${kx(Math.abs(a))}`; denH = `${X}<sup>2</sup>`; f = x => (Math.exp(a * x) - 1 - a * x) / (x * x); ans = F_(a * a, 2); st = [`= lim ${fracHTML(`${cf(a)}${ex(kx(a))} ${a < 0 ? '+' : MINUS} ${Math.abs(a)}`, '2' + X)}`, `= lim ${fracHTML(`${a * a === 1 ? '' : a * a}${ex(kx(a))}`, '2')} = ${fh(ans)}`]; }
      else if (ty === 4) { const a = ri(1, 3); numH = `${kx(a)} ${MINUS} sin ${kx(a)}`; denH = `${X}<sup>3</sup>`; f = x => (a * x - Math.sin(a * x)) / x ** 3; ans = F_(a ** 3, 6); st = [`= lim ${fracHTML(`${a} ${MINUS} ${cf(a)}cos ${kx(a)}`, `3${X}<sup>2</sup>`)} = lim ${fracHTML(`${a * a === 1 ? '' : a * a}sin ${kx(a)}`, `6${X}`)}`, `= lim ${fracHTML(`${a ** 3 === 1 ? '' : a ** 3}cos ${kx(a)}`, '6')} = ${fh(ans)}`]; }
      else { let a, b; do { a = nz(-3, 3); b = nz(-3, 3); } while (a === b); numH = `${ex(kx(a))} ${MINUS} ${ex(kx(b))}`; denH = X; f = x => (Math.exp(a * x) - Math.exp(b * x)) / x; ans = F_(a - b); st = [`= lim (${cf(a)}${ex(kx(a))} ${b < 0 ? '+' : MINUS} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${ex(kx(b))})`, `= ${nstr(a)} ${MINUS} ${pn(b)} = ${fh(ans)}`]; }
      return qNum('次の極限値を求めなさい。', ans,
        { expr: `lim<sub>${X}→0</sub> ${fracHTML(numH, denH)}`, idea: 'ロピタルの定理：0/0 の形の極限は、分子・分母をそれぞれ微分した式の極限と等しい（その極限があれば）。まだ 0/0 なら、もう一度微分する。',
          hint: '分子も分母も x → 0 で 0 になる。分子と分母を別々に微分してみよう。', steps: st,
          verify: v => nr(v.toNumber(), limN(f, 0), 1e-6) });
    },
    () => {   // ロピタルの定理（x → 1）
      const ty = ri(0, 3); let numH, denH, f, ans, st;
      if (ty === 0) { let p, q; do { p = ri(1, 6); q = ri(1, 6); } while (p === q); numH = `${X}<sup>${p}</sup> ${MINUS} 1`.replace('<sup>1</sup>', ''); denH = `${X}<sup>${q}</sup> ${MINUS} 1`.replace('<sup>1</sup>', ''); f = x => (x ** p - 1) / (x ** q - 1); ans = F_(p, q); st = [`= lim ${fracHTML(`${p === 1 ? '1' : p + X + (p > 2 ? `<sup>${p - 1}</sup>` : '')}`, `${q === 1 ? '1' : q + X + (q > 2 ? `<sup>${q - 1}</sup>` : '')}`)}`, `${X} = 1 を入れて ${fh(ans)}`]; }
      else if (ty === 1) { const m = ri(1, 5); numH = `${LOG} ${X}`; denH = `${X}<sup>${m}</sup> ${MINUS} 1`.replace('<sup>1</sup>', ''); f = x => Math.log(x) / (x ** m - 1); ans = F_(1, m); st = [`= lim ${fracHTML(fracHTML('1', X), m === 1 ? '1' : m + X + (m > 2 ? `<sup>${m - 1}</sup>` : ''))}`, `${X} = 1 を入れて ${fh(ans)}`]; }
      else if (ty === 2) { const n = ri(2, 6); numH = `${X}<sup>${n}</sup> ${MINUS} 1`; denH = `${LOG} ${X}`; f = x => (x ** n - 1) / Math.log(x); ans = F_(n); st = [`= lim ${fracHTML(n + X + (n > 2 ? `<sup>${n - 1}</sup>` : ''), fracHTML('1', X))} = lim ${n}${X}<sup>${n}</sup>`, `= ${n}`]; }
      else { const p = ri(3, 6), cs = [1].concat(Array(p - 2).fill(0), [-p, p - 1]); numH = pH(cs); denH = `(${lin(1)})<sup>2</sup>`; f = x => (x ** p - p * x + p - 1) / (x - 1) ** 2; ans = F_(p * (p - 1), 2); st = [`= lim ${fracHTML(`${p}${X}${p > 2 ? `<sup>${p - 1}</sup>` : ''} ${MINUS} ${p}`, `2(${lin(1)})`)}（まだ 0/0）`, `= lim ${fracHTML(`${p * (p - 1)}${p > 2 ? X + (p > 3 ? `<sup>${p - 2}</sup>` : '') : ''}`, '2')} = ${fh(ans)}`]; }
      return qNum('次の極限値を求めなさい。', ans,
        { expr: `lim<sub>${X}→1</sub> ${fracHTML(numH, denH)}`, idea: 'x = 1 で分子・分母がどちらも 0 になる（0/0 の形）。ロピタルの定理で、分子・分母を別々に微分してから x → 1 とする。',
          hint: '分子と分母をそれぞれ微分しよう（商の微分ではない）。', steps: st,
          verify: v => nr(v.toNumber(), limN(f, 1), 1e-6) });
    },
    () => {   // ∞/∞，0×∞ の形（4択）
      const n = ri(2, 4), a = ri(1, 4), b = ri(1, 4), k = ri(2, 5);
      const forms = [
        [`lim<sub>${X}→∞</sub> ${fracHTML(`${X}<sup>${n}</sup>`, ex(X))}`, limOpt('conv', '0', 0), `分子・分母を ${n} 回微分すると ${fracHTML(fact(n), ex(X))} → 0。`],
        [`lim<sub>${X}→∞</sub> ${fracHTML(ex(X), `${X}<sup>${n}</sup>`)}`, limOpt('inf'), `分子・分母を ${n} 回微分すると ${fracHTML(ex(X), fact(n))} → ∞。`],
        [`lim<sub>${X}→∞</sub> ${fracHTML(`(${LOG} ${X})<sup>2</sup>`, X)}`, limOpt('conv', '0', 0), `1回微分すると ${fracHTML(`2 ${LOG} ${X}`, X)}、もう1回で ${fracHTML('2', X)} → 0。`],
        [`lim<sub>${X}→+0</sub> ${X} ${LOG} ${X}`, limOpt('conv', '0', 0), `${X} ${LOG} ${X} = ${fracHTML(`${LOG} ${X}`, fracHTML('1', X))}（∞/∞ の形）。微分して ${fracHTML(fracHTML('1', X), MINUS + fracHTML('1', X + '<sup>2</sup>'))} = ${MINUS}${X} → 0。`],
        [`lim<sub>${X}→+0</sub> ${X}<sup>${X}</sup>`, limOpt('conv', '1', 1), `${LOG} ${X}<sup>${X}</sup> = ${X} ${LOG} ${X} → 0 なので、${X}<sup>${X}</sup> → ${EE}<sup>0</sup> = 1。`],
        [`lim<sub>${X}→∞</sub> ${fracHTML(`${a === 1 ? '' : a}${ex(X)} + ${X}`, `${b === 1 ? '' : b}${ex(X)} ${MINUS} ${X}<sup>2</sup>`)}`, limOpt('conv', fh(F_(a, b)), a / b), `分子・分母を何回か微分すると ${fracHTML((a === 1 ? '' : a) + ex(X), (b === 1 ? '' : b) + ex(X))} の形になり ${fh(F_(a, b))}。`],
        [`lim<sub>${X}→∞</sub> ${fracHTML(`${k}${X} + ${LOG} ${X}`, `${X} ${MINUS} ${LOG} ${X}`)}`, limOpt('conv', String(k), k), `微分して ${fracHTML(`${k} + ${fracHTML('1', X)}`, `1 ${MINUS} ${fracHTML('1', X)}`)} → ${k}。`],
        [`lim<sub>${X}→${MINUS}∞</sub> ${X}${ex(X)}`, limOpt('conv', '0', 0), `${X}${ex(X)} = ${fracHTML(X, ex(MINUS + X))}（∞/∞ の形）。微分して ${fracHTML('1', MINUS + ex(MINUS + X))} → 0。`],
        [`lim<sub>${X}→∞</sub> ${fracHTML(X, `${LOG} ${X}`)}`, limOpt('inf'), `微分して ${fracHTML('1', fracHTML('1', X))} = ${X} → ∞。`]];
      const [expr, truth, why] = pick(forms);
      const wr = [limOpt('conv', '0', 0), limOpt('conv', '1', 1), limOpt('inf'), limOpt('minf'), limOpt('conv', fh(F_(a, b)), a / b), limOpt('conv', String(k), k)];
      return chooseLim('次の極限を選びなさい。', truth, shuffle(wr), { expr, idea: '∞/∞ の形もロピタルの定理が使える。0 × ∞ の形は、分数の形（0/0 か ∞/∞）に直してから使う。<i>x</i><sup><i>x</i></sup> のような形は対数をとる。',
        hint: '分子・分母のどちらが速く大きくなるか（指数関数 ≫ 累乗 ≫ log）を考えよう。', steps: [why] });
    });

  gen('T5-6-3',
    () => {   // 極値（多項式 × e^{±x}）
      let al, be; do { al = ri(-3, 2); be = ri(-2, 3); } while (be <= al || be - al > 4);
      const s = Math.random() < 0.6 ? 1 : -1, p = s > 0 ? -(al + be) - 2 : 2 - al - be, q = s > 0 ? al * be - p : p + al * be, cs = [1, p, q];
      const askMax = Math.random() < 0.5, x0 = (s > 0) === askMax ? al : be, c = x0 * x0 + p * x0 + q, m = s * x0; if (!c) return null;
      const f = x => polyF(cs)(x) * Math.exp(s * x), eH = ex(s > 0 ? X : MINUS + X);
      const dq = s > 0 ? pH([1, p + 2, p + q]) : pH([-1, 2 - p, p - q]);
      return qNum(`関数 <i>f</i>(${X}) = (${pH(cs)})${eH} の${askMax ? '極大値' : '極小値'}を求めなさい。`, F_(c),
        { post: ePost(m), idea: '<i>f</i>′(<i>x</i>) = 0 となる <i>x</i> を求め、その前後で <i>f</i>′(<i>x</i>) の符号が + → − なら極大、− → + なら極小。<i>e</i><sup>…</sup> はつねに正なので、符号は多項式の部分で決まる。',
          hint: `<i>f</i>′(${X}) = (${dq})${eH}。`,
          steps: [`<i>f</i>′(${X}) = (${dq})${eH} = ${s > 0 ? '' : MINUS}${fct2(al, be)}${eH}`, `${X} = ${nstr(s > 0 ? al : be)} で極大、${X} = ${nstr(s > 0 ? be : al)} で極小`, `${askMax ? '極大値' : '極小値'} <i>f</i>(${nstr(x0)}) = ${nstr(c)}${ePost(m)}`],
          verify: v => { const r = gmin(x => (askMax ? -1 : 1) * f(x), x0 - 0.5, x0 + 0.5), ext = (askMax ? -1 : 1) * r[1]; return Math.abs(r[0] - x0) < 0.4 && nr(v.toNumber() * Math.exp(m), ext, 1e-9); } });
    },
    () => {   // 分数関数の極値
      const p = ri(-2, 2), sq = ri(1, 3), b = ri(-3, 3), c = sq * sq - p * p - b * p, askMax = Math.random() < 0.5;
      const x0 = askMax ? p - sq : p + sq, val = askMax ? 2 * p + b - 2 * sq : 2 * p + b + 2 * sq, f = x => (x * x + b * x + c) / (x - p);
      return qNum(`関数 <i>f</i>(${X}) = ${fracHTML(pH([1, b, c]), lin(p))} の${askMax ? '極大値' : '極小値'}を求めなさい。`, F_(val),
        { idea: '分子を分母で割って <i>f</i>(<i>x</i>) = (1次式) + (定数)/(<i>x</i> − <i>p</i>) の形にすると微分しやすい。この関数では、極大値のほうが極小値より小さい。',
          hint: `<i>f</i>(${X}) = ${lcH([[1, X], [b + p, '']])} + ${fracHTML(sq * sq, lin(p))} と変形しよう。`,
          steps: [`<i>f</i>′(${X}) = 1 ${MINUS} ${fracHTML(sq * sq, `(${lin(p)})<sup>2</sup>`)} = ${fracHTML(`(${lin(p - sq)})(${lin(p + sq)})`, `(${lin(p)})<sup>2</sup>`)}`, `${X} = ${nstr(p - sq)} で極大、${X} = ${nstr(p + sq)} で極小（${X} = ${nstr(p)} では定義されない）`, `${askMax ? '極大値' : '極小値'} <i>f</i>(${nstr(x0)}) = ${nstr(val)}`],
          verify: v => { const r = gmin(x => (askMax ? -1 : 1) * f(x), x0 - sq / 2, x0 + sq / 2), ext = (askMax ? -1 : 1) * r[1]; return Math.abs(r[0] - x0) < sq / 2 - 0.01 && nr(v.toNumber(), ext, 1e-9); } });
    },
    () => {   // 三角関数を含む関数の最大値・最小値（aπ + b√3 の形）
      const fn = pick(['cos', 'sin']), sc = pick([1, -1]), end = pick([180, 360]);
      const f = x => x + 2 * sc * (fn === 'cos' ? Math.cos(x) : Math.sin(x));
      const crit = fn === 'cos' ? (sc > 0 ? [30, 150] : [210, 330]) : (sc > 0 ? [120, 240] : [60, 300]);
      const cand = [0, end].map(d => { const tv = fn === 'cos' ? c30(d) : s30(d); return { d, a: F_(d, 180), b: F_(0), r: F_(2 * sc).mul(tv[0]) }; })
        .concat(crit.filter(d => d < end).map(d => { const tv = fn === 'cos' ? c30(d) : s30(d); return { d, a: F_(d, 180), b: F_(2 * sc).mul(tv[1]), r: F_(2 * sc).mul(tv[0]) }; }));
      const val = o => o.a.toNumber() * Math.PI + o.b.toNumber() * Math.sqrt(3) + o.r.toNumber();
      let askMax = Math.random() < 0.5, best = cand.reduce((m, o) => (askMax ? val(o) > val(m) : val(o) < val(m)) ? o : m);
      if (best.r.n !== 0) { askMax = !askMax; best = cand.reduce((m, o) => (askMax ? val(o) > val(m) : val(o) < val(m)) ? o : m); }
      if (best.r.n !== 0 || !crit.some(d => d < end)) return null;
      const fH = `${X} ${sc > 0 ? '+' : MINUS} 2 ${fn} ${X}`, dH = fn === 'cos' ? `1 ${sc > 0 ? MINUS : '+'} 2 sin ${X}` : `1 ${sc > 0 ? '+' : MINUS} 2 cos ${X}`;
      return qMulti(`関数 <i>f</i>(${X}) = ${fH}（0 ≦ ${X} ≦ ${ang(end)}）の${askMax ? '最大値' : '最小値'}を <i>a</i>π + <i>b</i>√3（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`,
        [{ label: '<i>a</i>', answer: best.a }, { label: '<i>b</i>', answer: best.b }],
        { idea: '区間の中の極値と、区間の両端の値を比べる。', hint: `<i>f</i>′(${X}) = ${dH}。<i>f</i>′(${X}) = 0 となる ${X} を求めよう。`,
          steps: [`<i>f</i>′(${X}) = ${dH} = 0 → ${X} = ${crit.filter(d => d < end).map(ang).join('，')}`, cand.map(o => `<i>f</i>(${ang(o.d)}) = ${lcH([[o.a, 'π'], [o.b, '√3'], [o.r, '']])}`).join('，'), `${askMax ? '最大値' : '最小値'} ${lcH([[best.a, 'π'], [best.b, '√3']])}（${X} = ${ang(best.d)}）`],
          verify: ([A1, B1]) => { const e = Math.PI * end / 180, w = (askMax ? -1 : 1) * gminAll(x => (askMax ? -1 : 1) * f(x), 0, e); return nr(A1.toNumber() * Math.PI + B1.toNumber() * Math.sqrt(3), w, 1e-9); } });
    },
    () => {   // 極値をもつ条件（4択）
      const A = '<i>a</i>', ty = pick(['log', 'exp', 'xlog']);
      const hasExt = (f, lo, hi, st = 0.01) => { let y0 = f(lo), y1 = f(lo + st); for (let x = lo + 2 * st; x <= hi; x += st) { const y2 = f(x); if ((y1 > y0 && y1 > y2) || (y1 < y0 && y1 < y2)) return true; y0 = y1; y1 = y2; } return false; };
      const band = (p, q, eq) => ivOpt(`${nstr(p)} ${eq ? '≦' : '&lt;'} ${A} ${eq ? '≦' : '&lt;'} ${nstr(q)}`, a => eq ? a >= p && a <= q : a > p && a < q);
      const outs = (p, q) => ivOpt(`${A} &lt; ${nstr(p)}，${nstr(q)} &lt; ${A}`, a => a < p || a > q);
      const lt = (p, eq) => ivOpt(`${A} ${eq ? '≦' : '&lt;'} ${nstr(p)}`, a => eq ? a <= p : a < p), gt = (p, eq) => ivOpt(`${A} ${eq ? '≧' : '&gt;'} ${nstr(p)}`, a => eq ? a >= p : a > p);
      let fH, right, wr, truth, st, hint;
      if (ty === 'log') {
        const k = ri(1, 3); fH = `${A}${X} + ${k === 1 ? '' : k}${LOG}(${X}<sup>2</sup> + 1)`; right = band(-k, k); wr = [band(-k, k, true), outs(-k, k), band(0, k), band(-2 * k, 2 * k)];
        truth = a => hasExt(x => a * x + k * Math.log(x * x + 1), -20, 20); hint = `<i>f</i>′(${X}) = ${A} + ${fracHTML(`${2 * k}${X}`, `${X}<sup>2</sup> + 1`)}。${fracHTML(`${2 * k}${X}`, `${X}<sup>2</sup> + 1`)} のとりうる値の範囲は ${MINUS}${k} 以上 ${k} 以下。`;
        st = [`<i>f</i>′(${X}) = 0 ⇔ ${MINUS}${A} = ${fracHTML(`${2 * k}${X}`, `${X}<sup>2</sup> + 1`)}`, `右辺は ${X} = ${MINUS}1 で最小値 ${MINUS}${k}、${X} = 1 で最大値 ${k}`, `符号が変わる（極値をもつ）のは ${MINUS}${k} &lt; ${A} &lt; ${k}（端では符号が変わらない）`];
      } else if (ty === 'exp') {
        const c = pick([-4, -2, 0, 2, 4]), K = c * c / 4 + 1, qH = `${lcH([[1, X + '<sup>2</sup>'], [c + 2, X]])} + ${A}${c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : ''}`; fH = `(${lcH([[1, X + '<sup>2</sup>'], [c, X]])} + ${A})${ex(X)}`; right = lt(K); wr = [lt(K, true), gt(K), gt(K, true), lt(K - 1)];
        truth = a => hasExt(x => (x * x + c * x + a) * Math.exp(x), -15, 15); hint = `<i>f</i>′(${X}) = (${qH})${ex(X)}。`;
        st = [`${ex(X)} &gt; 0 なので、2次式 ${qH} の符号が変わればよい`, `判別式 &gt; 0：${(c + 2) ** 2} ${MINUS} 4(${A}${c ? ` ${c < 0 ? MINUS : '+'} ${Math.abs(c)}` : ''}) &gt; 0`];
      } else {
        fH = `${A}${X} ${MINUS} ${LOG} ${X}`; right = gt(0); wr = [gt(0, true), lt(0), gt(1), lt(0, true)];
        truth = a => hasExt(x => a * x - Math.log(x), 0.001, 30); hint = `<i>f</i>′(${X}) = ${A} ${MINUS} ${fracHTML('1', X)}（${X} &gt; 0）。`;
        st = [`<i>f</i>′(${X}) = 0 ⇔ ${X} = ${fracHTML('1', A)}`, `${X} &gt; 0 の範囲にあるのは ${A} &gt; 0 のとき。その前後で符号が − → + に変わる`];
      }
      return chooseIv(`関数 <i>f</i>(${X}) = ${fH} が極値をもつような定数 ${A} の値の範囲を選びなさい。`, right, shuffle(wr), truth, GRID(-8, 8, 0.25),
        { idea: '極値をもつ ⇔ <i>f</i>′(<i>x</i>) の符号が変わる <i>x</i> がある。<i>f</i>′(<i>x</i>) = 0 となっても、前後で符号が変わらなければ極値ではない。', hint, steps: st.concat([right.html]) });
    });

  gen('T5-6-4',
    () => {   // 変曲点
      const larger = Math.random() < 0.5; let f, fc, fH, xs, st, hint;
      if (Math.random() < 0.6) {
        const p = ri(-2, 1), q = ri(p + 1, 2), c = ri(-3, 3), d = ri(-3, 3), cs = [1, -2 * (p + q), 6 * p * q, c, d];
        f = polyF(cs); fc = zpoly(cs); fH = pH(cs); xs = [p, q]; hint = `${Y}″ = ${pH([12, -12 * (p + q), 12 * p * q])} = 12${fct2(p, q)}。`;
        st = [`${Y}′ = ${pH(dCs(cs))}，${Y}″ = 12${fct2(p, q)}`, `${Y}″ は ${X} = ${nstr(p)}，${nstr(q)} の前後で符号が変わる`];
      } else {
        const m = ri(1, 2), k = pick([1, 2, 3, 4, 6, 8, 12, -2, -4]) * m * m; f = x => k / (x * x + 3 * m * m); fc = z => zd(zk(k), za(zm(z, z), zk(3 * m * m))); fH = fracHTML(nstr(k), `${X}<sup>2</sup> + ${3 * m * m}`); xs = [-m, m];
        hint = `${Y}″ = ${fracHTML(`${6 * k}(${X}<sup>2</sup> ${MINUS} ${m * m})`, `(${X}<sup>2</sup> + ${3 * m * m})<sup>3</sup>`)}。`;
        st = [`${Y}′ = ${fracHTML(nstr(-2 * k) + X, `(${X}<sup>2</sup> + ${3 * m * m})<sup>2</sup>`)}，${Y}″ = ${fracHTML(`${6 * k}(${X}<sup>2</sup> ${MINUS} ${m * m})`, `(${X}<sup>2</sup> + ${3 * m * m})<sup>3</sup>`)}`, `${Y}″ は ${X} = ${MINUS}${m}，${m} の前後で符号が変わる`];
      }
      const x0 = larger ? xs[1] : xs[0], y0 = F_(Math.round(f(x0) * 1e6), 1e6), yv = f(x0);
      if (Math.abs(yv - y0.toNumber()) > 1e-9) return null;
      return qMulti(`曲線 ${Y} = ${fH} の変曲点のうち、${X} 座標が${larger ? '大きい' : '小さい'}ほうの座標を求めなさい。`,
        [{ label: `${X} 座標`, answer: F_(x0) }, { label: `${Y} 座標`, answer: y0 }],
        { idea: '変曲点は、グラフの凹凸（上に凸・下に凸）が入れ替わる点。<i>y</i>″ = 0 となり、その前後で <i>y</i>″ の符号が変わる点を探す。', hint,
          steps: st.concat([`${X} = ${nstr(x0)} のとき ${Y} = ${fh(y0)}`, `変曲点 (${nstr(x0)}, ${fh(y0)})`]),
          verify: ([X1, Y1]) => {
            const d2 = x => cauchy(fc, x, 2, 0.4, 64), roots = [];
            let pv = d2(-6.013); for (let i = 1; i <= 240; i++) { const x = -6.013 + i * 0.05, v = d2(x); if (pv * v < 0) { let lo = x - 0.05, hi = x; for (let j = 0; j < 45; j++) { const mid = (lo + hi) / 2; if (d2(lo) * d2(mid) <= 0) hi = mid; else lo = mid; } roots.push((lo + hi) / 2); } pv = v; }
            if (roots.length !== 2) return false; const r = larger ? roots[1] : roots[0];
            return nr(X1.toNumber(), r, 1e-7) && nr(Y1.toNumber(), f(r), 1e-7);
          } });
    },
    () => {   // 凹凸（4択）
      const ty = pick(['xe', 'xem', 'log', 'quar', 'rat']), down = Math.random() < 0.6;
      const gtO = s => ivOpt(`${X} &gt; ${nstr(s)}`, x => x > s), ltO = s => ivOpt(`${X} &lt; ${nstr(s)}`, x => x < s);
      const band = (p, q) => ivOpt(`${nstr(p)} &lt; ${X} &lt; ${nstr(q)}`, x => x > p && x < q), outs = (p, q) => ivOpt(`${X} &lt; ${nstr(p)}，${nstr(q)} &lt; ${X}`, x => x < p || x > q);
      let fH, fc, r = 0.4, opts, d2H;
      if (ty === 'xe' || ty === 'xem') {
        const p = ri(-2, 2), sg = ty === 'xe' ? 1 : -1, s = p - 2 * sg; fH = `${p ? `(${lin(p)})` : X}${ex(sg > 0 ? X : MINUS + X)}`; fc = z => zm(za(z, zk(-p)), zexp(zsc(z, sg)));
        d2H = `${s ? `(${lin(s)})` : X}${ex(sg > 0 ? X : MINUS + X)}`; opts = [gtO(s), ltO(s), gtO(p), ltO(p), gtO(-s), ltO(-s)];
      } else if (ty === 'log') {
        const a = ri(1, 3); fH = `${LOG}(${X}<sup>2</sup> + ${a * a})`; fc = z => zlog(za(zm(z, z), zk(a * a))); r = a / 2;
        d2H = fracHTML(`2(${a * a} ${MINUS} ${X}<sup>2</sup>)`, `(${X}<sup>2</sup> + ${a * a})<sup>2</sup>`); opts = [band(-a, a), outs(-a, a), band(0, a), gtO(a), ltO(-a), band(-2 * a, 2 * a)];
      } else if (ty === 'quar') {
        const p = ri(-2, 1), q = ri(p + 1, 2), cs = [1, -2 * (p + q), 6 * p * q, 0, 0]; fH = pH(cs); fc = zpoly(cs);
        d2H = `12${fct2(p, q)}`; opts = [band(p, q), outs(p, q), gtO(q), ltO(p), band(p - 1, q + 1)];
      } else {
        const m = ri(1, 2), k = ri(1, 4) * m * m; fH = fracHTML(nstr(k), `${X}<sup>2</sup> + ${3 * m * m}`); fc = z => zd(zk(k), za(zm(z, z), zk(3 * m * m))); r = 0.5;
        d2H = fracHTML(`${6 * k}(${X}<sup>2</sup> ${MINUS} ${m * m})`, `(${X}<sup>2</sup> + ${3 * m * m})<sup>3</sup>`); opts = [band(-m, m), outs(-m, m), gtO(m), ltO(-m), band(0, m)];
      }
      const pts = []; for (let t = -9.875; t < 10; t += 0.25) pts.push(t);
      const truth = x => down ? cauchy(fc, x, 2, r) > 0 : cauchy(fc, x, 2, r) < 0, same = w => pts.every(t => !!w.pred(t) === !!truth(t));
      const right = opts.find(same); if (!right) return null;
      return chooseIv(`曲線 ${Y} = ${fH} が${down ? '下に凸' : '上に凸'}である ${X} の値の範囲を選びなさい。`, right, shuffle(opts.filter(o => o !== right)), truth, pts,
        { idea: '<i>y</i>″ &gt; 0 の範囲で下に凸、<i>y</i>″ &lt; 0 の範囲で上に凸。', hint: `${Y}″ = ${d2H}。この符号を調べよう。`,
          steps: [`${Y}″ = ${d2H}`, `${Y}″ ${down ? '&gt;' : '&lt;'} 0 となるのは ${right.html}`] });
    },
    () => {   // 漸近線
      const a = pick([1, -1, 2]), q = ri(-2, 2), k = pick([1, 2, 3, 4, -1, -2, -3, -4]), p = ri(-2, 2), num = [a, q - a * p, k - q * p];
      const f = x => (a * x * x + (q - a * p) * x + (k - q * p)) / (x - p), ym = a * p + q;
      const F = axesFig({ x0: p - 5, x1: p + 5, y0: ym - 6, y1: ym + 6, aria: '曲線と漸近線の図' });
      F.fn(f, p - 5, p - 0.01, undefined, 200).fn(f, p + 0.01, p + 5, undefined, 200).fn(x => a * x + q, p - 5, p + 5, 'dash').curve(() => p, s => s, ym - 6, ym + 6, 'dash', 20);
      return qMulti(`曲線 ${Y} = ${fracHTML(pH(num), lin(p))} の漸近線は、2直線 ${X} = <i>p</i>，${Y} = <i>m</i>${X} + <i>n</i> である。<i>p</i>，<i>m</i>，<i>n</i> の値を求めなさい。`,
        [{ label: '<i>p</i>', answer: F_(p) }, { label: '<i>m</i>', answer: F_(a) }, { label: '<i>n</i>', answer: F_(q) }],
        { fig: F.done(), idea: '分子を分母で割って (1次式) + (定数)/(<i>x</i> − <i>p</i>) の形にする。<i>x</i> → ±∞ で分数の部分 → 0 なので、1次式の直線が漸近線。分母 = 0 の <i>x</i> では <i>y</i> → ±∞。',
          hint: `${pH(num)} を ${lin(p)} で割ろう（商と余り）。`,
          steps: [`${Y} = ${lcH([[a, X], [q, '']])} ${k < 0 ? MINUS : '+'} ${fracHTML(Math.abs(k), lin(p))}`, `${X} → ${nstr(p)} で ${Y} → ±∞ なので ${X} = ${nstr(p)} が漸近線`, `${X} → ±∞ で ${fracHTML(nstr(k), lin(p))} → 0 なので ${Y} = ${lcH([[a, X], [q, '']])} が漸近線`],
          verify: ([P1, M1, N1]) => { const pp = P1.toNumber(), m = M1.toNumber(), n = N1.toNumber(), Xb = 1e6; return Math.abs(f(pp + 1e-7)) > 1e5 && Math.abs(f(Xb) - m * Xb - n) < 1e-3 && Math.abs(f(-Xb) + m * Xb - n) < 1e-3; } });
    });

  gen('T5-6-5',
    () => {   // 実数解の個数（定数を分離）
      const cnt = (g, pieces) => { let n = 0; for (const [lo, hi] of pieces) { const N = 30000; let ps = Math.sign(g(lo)); for (let i = 1; i <= N; i++) { const sg = Math.sign(g(lo + (hi - lo) * i / N)); if (sg && ps && sg !== ps) n++; if (sg) ps = sg; } } return n; };
      const ty = pick(['xe', 'lx', 'xk', 'ex']); let lhs, a, g, pieces, st, hint, kk = 0;
      if (ty === 'xe' || ty === 'lx') {
        a = pick([F_(-1), F_(-1, 2), F_(0), F_(1, 5), F_(1, 4), F_(1, 3), F_(2, 5), F_(1, 2), F_(1)]);
        if (ty === 'xe') { lhs = `${X}${ex(MINUS + X)}`; g = x => x * Math.exp(-x) - a.toNumber(); pieces = [[-30, 60]]; st = [`<i>f</i>(${X}) = ${X}${ex(MINUS + X)} とおくと <i>f</i>′(${X}) = (1 ${MINUS} ${X})${ex(MINUS + X)}`, `${X} = 1 で最大値 ${fracHTML('1', EE)}（≒ 0.37）。${X} → ${MINUS}∞ で ${MINUS}∞、${X} → ∞ で 0 に近づく（正のまま）`]; hint = `<i>f</i>(${X}) = ${X}${ex(MINUS + X)} のグラフと直線 ${Y} = ${fh(a)} の共有点を数えよう。`; }
        else { lhs = fracHTML(`${LOG} ${X}`, X); g = x => Math.log(x) / x - a.toNumber(); pieces = [[1e-6, 300]]; st = [`<i>f</i>(${X}) = ${fracHTML(`${LOG} ${X}`, X)}（${X} &gt; 0）とおくと <i>f</i>′(${X}) = ${fracHTML(`1 ${MINUS} ${LOG} ${X}`, `${X}<sup>2</sup>`)}`, `${X} = ${EE} で最大値 ${fracHTML('1', EE)}（≒ 0.37）。${X} → +0 で ${MINUS}∞、${X} → ∞ で 0 に近づく（正のまま）`]; hint = `<i>f</i>(${X}) = ${fracHTML(`${LOG} ${X}`, X)} のグラフと直線 ${Y} = ${fh(a)} の共有点を数えよう。`; }
      } else if (ty === 'xk') {
        const k = ri(1, 3); kk = k; let av; do { av = ri(-8, 8); } while (Math.abs(av) === 2 * k); a = F_(av);
        lhs = `${X} + ${fracHTML(k * k, X)}`; g = x => x + k * k / x - av; pieces = [[-60, -1e-4], [1e-4, 60]];
        st = [`<i>f</i>(${X}) = ${X} + ${fracHTML(k * k, X)} は ${X} = ${k} で極小値 ${2 * k}、${X} = ${MINUS}${k} で極大値 ${MINUS}${2 * k}`, `直線 ${Y} = ${nstr(av)} との共有点を数える`]; hint = `<i>f</i>′(${X}) = 1 ${MINUS} ${fracHTML(k * k, X + '<sup>2</sup>')}。極値を調べよう。`;
      } else {
        a = pick([F_(-2), F_(-1, 2), F_(0), F_(1), F_(2), F_(3), F_(4), F_(5, 2), F_(7, 2)]);
        lhs = fracHTML(ex(X), X); g = x => Math.exp(x) / x - a.toNumber(); pieces = [[-40, -1e-4], [1e-4, 40]];
        st = [`<i>f</i>(${X}) = ${fracHTML(ex(X), X)} とおくと <i>f</i>′(${X}) = ${fracHTML(`(${X} ${MINUS} 1)${ex(X)}`, X + '<sup>2</sup>')}`, `${X} &lt; 0 では負の値で減少、${X} &gt; 0 では ${X} = 1 で極小値 ${EE}（≒ 2.72）`]; hint = `<i>f</i>(${X}) = ${fracHTML(ex(X), X)} のグラフと直線 ${Y} = ${fh(a)} の共有点を数えよう。`;
      }
      const av = a.toNumber(), n = ty === 'xe' || ty === 'lx' ? (av <= 0 ? 1 : av < 1 / Math.E ? 2 : 0) : ty === 'xk' ? (Math.abs(av) > 2 * kk ? 2 : 0) : (av < 0 ? 1 : av < Math.E ? 0 : 2), right = CNT[n];
      return qChoice(`方程式 ${lhs} = ${fh(a)} の異なる実数解の個数を選びなさい。`, right, CNT.filter(o => o !== right),
        { idea: '定数を右辺に分離して、<i>y</i> = <i>f</i>(<i>x</i>) のグラフと直線 <i>y</i> = <i>a</i> の共有点の個数を数える。グラフは増減と、端（±∞ や定義されない点の近く）でのようすから描く。', hint,
          steps: st.concat([`直線 ${Y} = ${fh(a)} との共有点は ${n} 個`]), verifyOpt: o => o.key === 'N' + cnt(g, pieces) + '個' });
    },
    () => {   // e^{kx} ≧ ax，log x ≦ ax^k がつねに成り立つ a（e を含む）
      if (Math.random() < 0.55) {
        const k = pick([F_(1), F_(2), F_(3), F_(1, 2), F_(1, 3)]), kv = k.toNumber(), kH = k.isInt() ? kx(k.n) : `${X}/${k.d}`;
        return qNum(`${X} &gt; 0 のすべての ${X} で、不等式 ${ex(kH)} ≧ <i>a</i>${X} が成り立つような定数 <i>a</i> の最大値を求めなさい。`, k,
          { post: ' ' + EE, idea: '<i>x</i> &gt; 0 なので両辺を <i>x</i> で割って <i>a</i> ≦ <i>e</i><sup><i>kx</i></sup>/<i>x</i>。右辺の最小値が <i>a</i> の最大値。',
            hint: `<i>g</i>(${X}) = ${fracHTML(ex(kH), X)} の最小値を求めよう。<i>g</i>′(${X}) = ${fracHTML(`(${k.isInt() ? kx(k.n) : X + '/' + k.d} ${MINUS} 1)${ex(kH)}`, X + '<sup>2</sup>')}。`,
            steps: [`<i>a</i> ≦ ${fracHTML(ex(kH), X)} = <i>g</i>(${X})`, `<i>g</i>(${X}) は ${X} = ${fh(F_(1).div(k))} で最小値 ${k.eq(F_(1)) ? EE : `${fracHTML(EE, fh(F_(1).div(k)))} = ${fh(k)}${EE}`}`, `<i>a</i> の最大値 ${k.eq(F_(1)) ? '' : fh(k)}${EE}`],
            verify: v => nr(v.toNumber() * Math.E, gmin(x => Math.exp(kv * x) / x, 0.01, 20)[1], 1e-9) });
      }
      const k = ri(1, 3);
      return qNum(`${X} &gt; 0 のすべての ${X} で、不等式 ${LOG} ${X} ≦ <i>a</i>${X}${k > 1 ? `<sup>${k}</sup>` : ''} が成り立つような定数 <i>a</i> の最小値を求めなさい。`, F_(1, k),
        { post: ' × ' + fracHTML('1', EE), idea: '両辺を <i>x</i><sup><i>k</i></sup>（&gt; 0）で割って <i>a</i> ≧ (log <i>x</i>)/<i>x</i><sup><i>k</i></sup>。右辺の最大値が <i>a</i> の最小値。',
          hint: `<i>g</i>(${X}) = ${fracHTML(`${LOG} ${X}`, X + (k > 1 ? `<sup>${k}</sup>` : ''))} の最大値を求めよう。`,
          steps: [`<i>g</i>′(${X}) = ${fracHTML(`1 ${MINUS} ${k > 1 ? k : ''}${LOG} ${X}`, X + `<sup>${k + 1}</sup>`)}`, `${X} = ${k > 1 ? `${EE}<sup>1/${k}</sup>` : EE} で最大値 ${fracHTML('1', (k > 1 ? k : '') + EE)}`, `<i>a</i> の最小値 ${fracHTML('1', (k > 1 ? k : '') + EE)}`],
          verify: v => nr(v.toNumber() / Math.E, -gmin(x => -Math.log(x) / x ** k, 0.5, 20)[1], 1e-9) });
    },
    () => {   // x − k log x ≧ a など（p + q log k の形）
      const sq = Math.random() < 0.5, k = sq ? ri(2, 3) : ri(2, 5), fH = sq ? `${X}<sup>2</sup> ${MINUS} ${2 * k * k}${LOG} ${X}` : `${X} ${MINUS} ${k}${LOG} ${X}`;
      const g = sq ? x => x * x - 2 * k * k * Math.log(x) : x => x - k * Math.log(x), p = sq ? k * k : k, q = sq ? -2 * k * k : -k;
      return qMulti(`${X} &gt; 0 のすべての ${X} で、不等式 ${fH} ≧ <i>a</i> が成り立つような定数 <i>a</i> の最大値を <i>p</i> + <i>q</i> ${LOG} ${k}（<i>p</i>，<i>q</i> は有理数）の形で表すとき、<i>p</i>，<i>q</i> を求めなさい。`,
        [{ label: '<i>p</i>', answer: F_(p) }, { label: '<i>q</i>', answer: F_(q) }],
        { idea: '左辺を <i>f</i>(<i>x</i>) として、<i>x</i> &gt; 0 での最小値を求める。「つねに <i>f</i>(<i>x</i>) ≧ <i>a</i>」⇔「(最小値) ≧ <i>a</i>」。',
          hint: `<i>f</i>′(${X}) = ${sq ? `2${X} ${MINUS} ${fracHTML(2 * k * k, X)}` : `1 ${MINUS} ${fracHTML(k, X)}`}。`,
          steps: [`<i>f</i>′(${X}) = ${sq ? fracHTML(`2(${X} + ${k})(${X} ${MINUS} ${k})`, X) : fracHTML(`${X} ${MINUS} ${k}`, X)}`, `${X} = ${k} で最小値 <i>f</i>(${k}) = ${lcH([[p, ''], [q, ' ' + LOG + ' ' + k]])}`, `<i>a</i> の最大値 ${lcH([[p, ''], [q, ' ' + LOG + ' ' + k]])}`],
          verify: ([P1, Q1]) => nr(P1.toNumber() + Q1.toNumber() * Math.log(k), gmin(g, 0.05, 20)[1], 1e-9) });
    });

  gen('T5-6-6',
    () => {   // 直線上の運動：速度と加速度
      const t = ri(0, 3), u = t + 1; let xH, fc, v, al, vH, aH;
      if (Math.random() < 0.5) {
        const p = nz(-3, 3), q = nz(-4, 4); xH = `${lcH([[p, T + '<sup>2</sup>']])} ${q < 0 ? MINUS : '+'} ${fracHTML(Math.abs(q), `${T} + 1`)}`; fc = z => za(zsc(zm(z, z), p), zd(zk(q), za(z, zk(1))));
        v = F_(2 * p * t).sub(F_(q, u * u)); al = F_(2 * p).add(F_(2 * q, u ** 3));
        vH = `${lcH([[2 * p, T]])} ${q < 0 ? '+' : MINUS} ${fracHTML(Math.abs(q), `(${T} + 1)<sup>2</sup>`)}`; aH = `${nstr(2 * p)} ${q < 0 ? MINUS : '+'} ${fracHTML(2 * Math.abs(q), `(${T} + 1)<sup>3</sup>`)}`;
      } else {
        const a = nz(-3, 3), b = nz(-4, 4); xH = lcH([[a, T], [b, `${LOG}(${T} + 1)`]]); fc = z => za(zsc(z, a), zsc(zlog(za(z, zk(1))), b));
        v = F_(a).add(F_(b, u)); al = F_(-b, u * u); vH = `${nstr(a)} ${b < 0 ? MINUS : '+'} ${fracHTML(Math.abs(b), `${T} + 1`)}`; aH = `${b < 0 ? '' : MINUS}${fracHTML(Math.abs(b), `(${T} + 1)<sup>2</sup>`)}`;
      }
      return qMulti(`数直線上を動く点 P の、時刻 ${T} における座標 ${X} が ${X} = ${xH} で表される。${T} = ${t} における P の速度 <i>v</i> と加速度 α を求めなさい。`,
        [{ label: '<i>v</i>', answer: v }, { label: 'α', answer: al }],
        { idea: '速度 <i>v</i> = <i>dx</i>/<i>dt</i>，加速度 α = <i>dv</i>/<i>dt</i> = <i>d</i>²<i>x</i>/<i>dt</i>²。',
          hint: `<i>v</i> = ${vH}。これをもう一度 ${T} で微分すると α。`,
          steps: [`<i>v</i> = ${vH}`, `α = ${aH}`, `${T} = ${t} を代入：<i>v</i> = ${fh(v)}，α = ${fh(al)}`],
          verify: ([V1, A1]) => nr(V1.toNumber(), cauchy(fc, t, 1, 0.5), 1e-8) && nr(A1.toNumber(), cauchy(fc, t, 2, 0.5), 1e-8) });
    },
    () => {   // 平面上の運動（多項式）：速さ・加速度の大きさ
      const a = nz(-2, 2), c = ri(-3, 3), b = nz(-1, 1) * pick([1, 1, 2]), d = ri(-3, 3), t = pick([1, 2, -1]);
      const xc = [a, c, 0], yc = [b, 0, d, 0], vx = 2 * a * t + c, vy = 3 * b * t * t + d, ax = 2 * a, ay = 6 * b * t, askV = Math.random() < 0.55;
      const sq = askV ? vx * vx + vy * vy : ax * ax + ay * ay; if (!sq) return null;
      const R = rootAns(sq), cx = zpoly(xc), cy = zpoly(yc), n = askV ? 1 : 2;
      return qNum(`座標平面上を動く点 P の時刻 ${T} における座標 (${X}, ${Y}) が ${X} = ${tH(xc)}，${Y} = ${tH(yc)} で表される。${T} = ${nstr(t)} における P の${askV ? '速さ' : '加速度の大きさ'}を求めなさい。`, R.coef,
        { post: R.post, idea: askV ? '速度 (<i>dx</i>/<i>dt</i>, <i>dy</i>/<i>dt</i>)、速さはその大きさ √{(<i>dx</i>/<i>dt</i>)² + (<i>dy</i>/<i>dt</i>)²}。' : '加速度 (<i>d</i>²<i>x</i>/<i>dt</i>², <i>d</i>²<i>y</i>/<i>dt</i>²)、その大きさは √{(…)² + (…)²}。',
          hint: `<i>dx</i>/<i>dt</i> = ${tH(dCs(xc))}，<i>dy</i>/<i>dt</i> = ${tH(dCs(yc))}。`,
          steps: askV ? [`${T} = ${nstr(t)} で 速度 (${nstr(vx)}, ${nstr(vy)})`, `速さ √(${pn(vx)}<sup>2</sup> + ${pn(vy)}<sup>2</sup>) = √${sq} = ${R.html}`]
            : [`<i>d</i>²<i>x</i>/<i>dt</i>² = ${nstr(ax)}，<i>d</i>²<i>y</i>/<i>dt</i>² = ${tH(dCs(dCs(yc)))}`, `${T} = ${nstr(t)} で 加速度 (${nstr(ax)}, ${nstr(ay)})`, `大きさ √(${pn(ax)}<sup>2</sup> + ${pn(ay)}<sup>2</sup>) = √${sq} = ${R.html}`],
          verify: v => v.toNumber() > 0 && nr(v.toNumber() ** 2 * R.m, cauchy(cx, t, n) ** 2 + cauchy(cy, t, n) ** 2, 1e-8) });
    },
    () => {   // 平面上の運動（だ円・サイクロイド）
      const ty = pick(['ell', 'ell', 'cyc']);
      if (ty === 'ell') {
        const a = ri(1, 4), b = ri(1, 4), d = pick([30, 60, 90, 120, 150, 210, 240, 300, 330]), askV = Math.random() < 0.6;
        const s2 = F_(Math.round(Math.sin(d2r(d)) ** 2 * 4), 4), c2 = F_(1).sub(s2);
        const sq4 = askV ? F_(a * a).mul(s2).add(F_(b * b).mul(c2)).mul(F_(4)) : F_(a * a).mul(c2).add(F_(b * b).mul(s2)).mul(F_(4));
        const R = rootAns(sq4.n), ans = R.coef.div(F_(2)), n = askV ? 1 : 2, th = d2r(d);
        return qNum(`座標平面上を動く点 P の時刻 ${T} における座標が ${X} = ${cf(a)}cos ${T}，${Y} = ${cf(b)}sin ${T} で表される。${T} = ${ang(d)} における P の${askV ? '速さ' : '加速度の大きさ'}を求めなさい。`, ans,
          { post: R.post, idea: askV ? '速度 (−<i>a</i> sin <i>t</i>, <i>b</i> cos <i>t</i>) の大きさを求める。' : '加速度 (−<i>a</i> cos <i>t</i>, −<i>b</i> sin <i>t</i>) の大きさを求める。',
            hint: askV ? `速度は (${MINUS}${cf(a)}sin ${T}, ${cf(b)}cos ${T})。` : `加速度は (${MINUS}${cf(a)}cos ${T}, ${MINUS}${cf(b)}sin ${T})。`,
            steps: [askV ? `速さの2乗 = ${a * a}sin<sup>2</sup> ${T} + ${b * b}cos<sup>2</sup> ${T}` : `加速度の大きさの2乗 = ${a * a}cos<sup>2</sup> ${T} + ${b * b}sin<sup>2</sup> ${T}`, `${T} = ${ang(d)} で sin<sup>2</sup> ${T} = ${fh(s2)}，cos<sup>2</sup> ${T} = ${fh(c2)} → ${fh(sq4.div(F_(4)))}`, `√${fh(sq4.div(F_(4)))} = ${ans.eq(F_(1)) && R.post ? '' : fh(ans)}${R.post}`],
            verify: v => v.toNumber() > 0 && nr(v.toNumber() ** 2 * R.m, cauchy(z => zsc(zcos(z), a), th, n) ** 2 + cauchy(z => zsc(zsin(z), b), th, n) ** 2, 1e-8) });
      }
      const r = ri(1, 3), d = pick([60, 90, 120, 180, 240, 270, 300]), cv = c30(d)[0], sq4 = F_(8 * r * r).mul(F_(1).sub(cv)), R = rootAns(sq4.n), ans = R.coef.div(F_(2)), th = d2r(d);
      return qNum(`座標平面上を動く点 P の時刻 ${T} における座標が ${X} = ${r === 1 ? `${T} ${MINUS} sin ${T}` : `${r}(${T} ${MINUS} sin ${T})`}，${Y} = ${r === 1 ? `1 ${MINUS} cos ${T}` : `${r}(1 ${MINUS} cos ${T})`} で表される。${T} = ${ang(d)} における P の速さを求めなさい。`, ans,
        { post: R.post, idea: '速度 (<i>dx</i>/<i>dt</i>, <i>dy</i>/<i>dt</i>) の大きさを求める。sin² + cos² = 1 で式をまとめる。',
          hint: `速度は (${r === 1 ? '' : r}(1 ${MINUS} cos ${T}), ${cf(r)}sin ${T})。`,
          steps: [`速さの2乗 = ${r * r === 1 ? '' : r * r}{(1 ${MINUS} cos ${T})<sup>2</sup> + sin<sup>2</sup> ${T}} = ${2 * r * r}(1 ${MINUS} cos ${T})`, `${T} = ${ang(d)} で cos ${T} = ${fh(cv)} → ${fh(sq4.div(F_(4)))}`, `速さ ${ans.eq(F_(1)) && R.post ? '' : fh(ans)}${R.post}`],
          verify: v => v.toNumber() > 0 && nr(v.toNumber() ** 2 * R.m, cauchy(z => zsc(za(z, zsc(zsin(z), -1)), r), th, 1) ** 2 + cauchy(z => zsc(za(zk(1), zsc(zcos(z), -1)), r), th, 1) ** 2, 1e-8) });
    });

  gen('T5-6-7',
    () => {   // 1次の近似式で近似値
      const ty = pick(['sqrt', 'cbrt', 'sin', 'tan', 'exp', 'log']); let eH, ans, f, a0, dx, st;
      if (ty === 'sqrt') {
        const a = pick([1, 2, 4, 5, 10]), dd = nz(-20, 20), N = 100 * a * a + dd; eH = `√${dec(N, 2)}`; ans = F_(200 * a * a + dd, 200 * a); f = Math.sqrt; a0 = a * a; dx = dd / 100;
        st = [`<i>f</i>(${X}) = √${X} とすると <i>f</i>′(${X}) = ${fracHTML('1', '2√' + X)}`, `<i>f</i>(${a * a} + <i>h</i>) ≒ ${a} + ${fracHTML('<i>h</i>', 2 * a)}，<i>h</i> = ${dec(dd, 2)}`];
      } else if (ty === 'cbrt') {
        const a = pick([1, 2]), dd = 3 * nz(-4, 4), N = 100 * a ** 3 + dd; eH = `<sup>3</sup>√${dec(N, 2)}`; ans = F_(300 * a ** 3 + dd, 300 * a * a); f = Math.cbrt; a0 = a ** 3; dx = dd / 100;
        st = [`<i>f</i>(${X}) = <sup>3</sup>√${X} とすると <i>f</i>′(${X}) = ${fracHTML('1', `3<sup>3</sup>√${X}<sup>2</sup>`)}`, `<i>f</i>(${a ** 3} + <i>h</i>) ≒ ${a} + ${fracHTML('<i>h</i>', 3 * a * a)}，<i>h</i> = ${dec(dd, 2)}`];
      } else {
        const dd = nz(-9, 9); dx = dd / 100; a0 = 0;
        if (ty === 'sin' || ty === 'tan') { eH = `${ty} ${dec(dd, 2)}`; ans = F_(dd, 100); f = ty === 'sin' ? Math.sin : Math.tan; st = [`<i>h</i> が 0 に近いとき ${ty} <i>h</i> ≒ <i>h</i>（${ty} 0 = 0，(${ty} ${X})′ = 1（${X} = 0））`]; }
        else if (ty === 'exp') { eH = ex(dec(dd, 2)); ans = F_(100 + dd, 100); f = Math.exp; st = [`<i>h</i> が 0 に近いとき ${ex('<i>h</i>')} ≒ 1 + <i>h</i>`]; }
        else { eH = `${LOG} ${dec(100 + dd, 2)}`; ans = F_(dd, 100); f = x => Math.log(1 + x); st = [`<i>h</i> が 0 に近いとき ${LOG}(1 + <i>h</i>) ≒ <i>h</i>`]; }
      }
      return qNum(`1次の近似式を使って、${eH} の近似値を小数で求めなさい。`, ans,
        { style: 'dec', idea: '<i>h</i> が 0 に近いとき <i>f</i>(<i>a</i> + <i>h</i>) ≒ <i>f</i>(<i>a</i>) + <i>f</i>′(<i>a</i>)<i>h</i>（接線で近似する）。',
          hint: 'きりのよい数 <i>a</i> と、小さいずれ <i>h</i> に分けよう。', steps: st.concat([`≒ ${fh(ans, 'dec')}`]),
          verify: v => nr(v.toNumber(), f(a0) + dnum(f, a0) * dx, 1e-8) });
    },
    () => {   // (1 + x)^r ≒ 1 + rx
      const r = pick([F_(2), F_(3), F_(4), F_(5), F_(8), F_(10), F_(-1), F_(-2), F_(-3), F_(1, 2), F_(1, 3)]);
      let j = nz(-9, 9); if (r.eq(F_(1, 3))) j = 3 * nz(-3, 3);
      const x = F_(j, 1000), ans = F_(1).add(r.mul(x)), b = dec(1000 + j, 3);
      const eH = r.eq(F_(1, 2)) ? `√${b}` : r.eq(F_(1, 3)) ? `<sup>3</sup>√${b}` : r.isNeg() ? fracHTML('1', `${b}${r.n === -1 ? '' : `<sup>${-r.n}</sup>`}`) : `${b}<sup>${r.n}</sup>`;
      const g = s => Math.pow(1 + s, r.toNumber());
      return qNum(`1次の近似式 (1 + <i>h</i>)<sup><i>r</i></sup> ≒ 1 + <i>rh</i> を使って、${eH} の近似値を小数で求めなさい。`, ans,
        { style: 'dec', idea: '<i>h</i> が 0 に近いとき (1 + <i>h</i>)<sup><i>r</i></sup> ≒ 1 + <i>rh</i>（<i>f</i>(<i>h</i>) = (1 + <i>h</i>)<sup><i>r</i></sup> の <i>h</i> = 0 での1次近似）。',
          hint: `${eH} = (1 + <i>h</i>)<sup><i>r</i></sup> とみると <i>h</i> = ${fh(x, 'dec')}，<i>r</i> = ${fh(r)}。`,
          steps: [`<i>h</i> = ${fh(x, 'dec')}，<i>r</i> = ${fh(r)}`, `1 + ${fh(r)} × ${x.isNeg() ? '(' + fh(x, 'dec') + ')' : fh(x, 'dec')} = ${fh(ans, 'dec')}`],
          verify: v => nr(v.toNumber(), g(0) + dnum(g, 0) * x.toNumber(), 1e-8) });
    },
    () => {   // 増加量の近似 Δy ≒ y′Δx
      const ty = pick(['sv', 'ss', 'ca', 'cv']), dd = pick([1, 2, 5, 10]), dr = dd / 100;
      const r = ty === 'cv' ? ri(2, 10) : ri(1, 10), drH = fh(F_(dd, 100), 'dec');
      const T5 = { sv: ['球', '半径', '体積', x => 4 * x ** 3 / 3, F_(4 * r * r * dd, 100), 'π cm<sup>3</sup>', `<i>V</i> = ${fracHTML(4, 3)}π<i>r</i><sup>3</sup>，<i>V</i>′ = 4π<i>r</i><sup>2</sup>`, true],
        ss: ['球', '半径', '表面積', x => 4 * x * x, F_(8 * r * dd, 100), 'π cm<sup>2</sup>', `<i>S</i> = 4π<i>r</i><sup>2</sup>，<i>S</i>′ = 8π<i>r</i>`, true],
        ca: ['円', '半径', '面積', x => x * x, F_(2 * r * dd, 100), 'π cm<sup>2</sup>', `<i>S</i> = π<i>r</i><sup>2</sup>，<i>S</i>′ = 2π<i>r</i>`, true],
        cv: ['立方体', '1辺', '体積', x => x ** 3, F_(3 * r * r * dd, 100), ' cm<sup>3</sup>', `<i>V</i> = <i>a</i><sup>3</sup>，<i>V</i>′ = 3<i>a</i><sup>2</sup>`, false] }[ty];
      const [nm, side, qty, V, ans, post, fH, hasPi] = T5;
      return qNum(`${side} ${r} cm の${nm}の${side}が ${drH} cm だけ長くなるとき、${qty}の増加量の近似値を、1次の近似式を使って求めなさい。`, ans,
        { style: 'dec', post: ' ' + post, idea: '<i>y</i> = <i>f</i>(<i>x</i>) で <i>x</i> が Δ<i>x</i> だけ変わるとき、Δ<i>y</i> ≒ <i>f</i>′(<i>x</i>)Δ<i>x</i>。',
          hint: `${fH}。`, steps: [fH, `Δ ≒ (${side} ${r} での微分係数) × ${drH} = ${fh(ans, 'dec')}${post}`],
          verify: v => nr(v.toNumber() * (hasPi ? Math.PI : 1), dnum(x => (hasPi ? Math.PI : 1) * V(x), r) * dr, 1e-8) });
    });
}

// ======== 体系数学5 第7章 積分法 ========
// 自分で決めたこと：
//  ・【発展】T5-7-X1 は「∫₀^{π/2} sinⁿx dx（ウォリスの積分）」：漸化式 Iₙ = (n − 1)/n · Iₙ₋₂ を使って値を出す
//    （n が偶数なら kπ、奇数なら分数）。sinᵐx cos²x = sinᵐx − sinᵐ⁺²x の積分、漸化式の係数そのものも聞く。
//  ・【発展】T5-7-X2 は「定積分で和をはさむ」：Σ1/k・Σ1/√k・Σ1/k² を長方形の面積と定積分ではさむ不等式（4択）と、
//    Σ1/√k（k = 1〜N）の整数部分。
//  ・答えに log 2・e・√3・π が出る定積分は qMulti で「a + b log 2」「ae + b」「a√3 + b」「aπ + b」「aπ + b√3」の形（a, b は有理数）。
//    区分求積の答えが log のときは入力欄の前に log（{ pre: 'log' }）、π のときはうしろに π（{ post: 'π' }）。
//  ・不定積分の4択は「選択肢を数値微分して、もとの関数にもどるか」で判定（chooseFn）。
//  ・検算：定積分は数値積分（simp。√(a² − x²) は端のとがりを s² の変換でなくしてから）、F′ は数値微分、
//    区分求積は与えられた和そのものを大きな n で計算（2S(2N) − S(N) で 1/n の誤差を消す）。
//  ・図：T5-7-6（円の一部の面積）、T5-7-9（区分求積の長方形）、T5-7-X2（和と定積分をくらべる長方形）。
{
  const CC = ' + <i>C</i>', NN = '<i>n</i>', KK = '<i>k</i>';
  const eX = s => `${EE}<sup>${s}</sup>`;
  /** k x（k は整数。1 と −1 は係数を書かない） */
  const kv = (k, v = X) => k === 1 ? v : k === -1 ? MINUS + v : nstr(k) + v;
  /** 係数 c × 式 body（c = 0 なら空、±1 なら係数を書かない） */
  const cf = (c, body) => { c = toFr(c); return c.n === 0 ? '' : c.eq(F_(1)) ? body : c.eq(F_(-1)) ? MINUS + body : fh(c) + body; };
  /** c × 記号（√3・π など）。分数なら記号を分子に入れる（√3/2 のように） */
  const symC = (c, sym) => { c = toFr(c); if (c.n === 0) return ''; const a = c.abs(), top = (a.n === 1 ? '' : a.n) + sym; return (c.isNeg() ? MINUS : '') + (a.d === 1 ? top : fracHTML(top, a.d)); };
  /** 定数項 */
  const cs0 = c => { c = toFr(c); return c.n === 0 ? '' : fh(c); };
  /** c / den（符号は外に出す。分母の数は den の前に。par なら den をかっこでくくる） */
  const fracT = (c, den, par2) => { c = toFr(c); if (c.n === 0) return ''; const a = c.abs(); return (c.isNeg() ? MINUS : '') + fracHTML(String(a.n), a.d === 1 ? den : `${a.d}${par2 ? `(${den})` : den}`); };
  /** 項（HTML）を + − でつなぐ */
  const sumT = ts => ts.filter(t => t).reduce((s, t) => !s ? t : s + (t.startsWith(MINUS) ? ` ${MINUS} ${t.slice(MINUS.length)}` : ` + ${t}`), '') || '0';
  const xp = e => e === 0 ? '' : e === 1 ? X : `${X}<sup>${e}</sup>`;
  /** 係数の列（高い次数から）→ 多項式の HTML（0 の項は書かない） */
  const pl = cs => lcH(cs.map((c, i) => [c, xp(cs.length - 1 - i)]));
  const intS = (a, b, body, v = 'x') => `∫${limH(a, b)} ${body} <i>d${v}</i>`;
  const piT = fr => { fr = toFr(fr); if (fr.n === 0) return '0'; const a = fr.abs(); return (fr.isNeg() ? MINUS : '') + (a.n === 1 ? '' : a.n) + 'π' + (a.d === 1 ? '' : '/' + a.d); };
  const LIMN = `lim<sub>${NN}→∞</sub> `, SIGK = (top = NN) => `Σ${limH(`${KK}=1`, top)} `;
  /** 不定積分の選択肢：表示と、その関数 F（判定は F を数値微分した関数） */
  const op = (html, F) => fnOpt(html + CC, x => dnum(F, x));
  const SAMP_P = [0.37, 1.21, 2.03, 3.3, 4.4], SAMP_TR = [0.37, 0.93, 1.21, 2.03, 2.6];
  const L2 = Math.log(2), S3 = Math.sqrt(3);
  const xe = e => `${X}<sup>${expH(toFr(e))}</sup>`;
  /** x の (|e|) 乗の部分（√・∛ を使う） */
  const rootX = f => f.eq(F_(1, 2)) ? `√${X}` : f.eq(F_(1, 3)) ? `<sup>3</sup>√${X}` : `<sup>3</sup>√${X}<sup>2</sup>`;
  const monoX = e => { const q = Math.floor(e.n / e.d), f = e.sub(F_(q)); return xp(q) + (f.n === 0 ? '' : rootX(f)); };
  /** c xᵉ の HTML（e は負の数・分数でもよい。負なら分母に） */
  function cxe(c, e) {
    c = toFr(c); e = toFr(e);
    const a = c.abs(), m = monoX(e.abs());
    let num, den;
    if (e.isNeg()) { num = String(a.n); den = (a.d === 1 ? '' : a.d) + m; } else { num = (a.n === 1 && m ? '' : a.n) + m; den = a.d === 1 ? '' : String(a.d); }
    return (c.isNeg() ? MINUS : '') + (den ? fracHTML(num, den) : num);
  }
  /** c (inner)ᵐ の HTML（m は 0 でない整数か ±1/2・3/2） */
  function cpow(c, inner, m) {
    c = toFr(c); m = toFr(m);
    const P1 = `(${inner})`, sq = `√(${inner})`, am = m.abs();
    const body = am.eq(F_(1)) ? P1 : am.eq(F_(1, 2)) ? sq : am.eq(F_(3, 2)) ? P1 + sq : `${P1}<sup>${am.n}</sup>`;
    return m.isNeg() ? fracT(c, body) : cf(c, body);
  }
  /** 区分求積の検算：和 S(n) = Σ_{k=1}^{K(n)} term(k, n) を大きな n で計算し、2S(2N) − S(N) で 1/n の誤差を消す */
  const sumN = (term, n, K) => { let s = 0; for (let k = 1; k <= K; k++) s += term(k, n); return s; };
  const limSum = (term, m = 1, N = 20000) => 2 * sumN(term, 2 * N, 2 * m * N) - sumN(term, N, m * N);
  /** ∫ √(a² − x²) dx（端の √ のとがりを x = ±a ∓ s² の変換でなくしてから数値積分） */
  const circInt = (a, lo, hi) => {
    const g = x => Math.sqrt(Math.max(0, a * a - x * x)); let s = 0, l = lo, h = hi;
    if (l === -a) { s += simp(t => 2 * t * g(-a + t * t), 0, Math.sqrt(a), 2000); l = 0; }
    if (h === a) { s += simp(t => 2 * t * g(a - t * t), 0, Math.sqrt(a - l), 2000); h = l; }
    return s + simp(g, l, h, 2000);
  };
  /** 答えが kπ の問題：答えの表示を π/2・π のように（1π にしない） */
  const piAns = q => { if (q && q.post === 'π') q.answerHTML = symC(q.answer, 'π'); return q; };
  const genP = (id, ...fns) => gen(id, ...fns.map(f => () => piAns(f())));
  const ABmulti = (stem, a, b, o) => qMulti(stem, [{ label: '<i>a</i>', answer: a }, { label: '<i>b</i>', answer: b }], o);

  genP('T5-7-1',
    () => {   // ∫ k xʳ dx（r は負の数・分数）
      const r = pick([F_(-2), F_(-3), F_(1, 2), F_(-1, 2), F_(3, 2), F_(1, 3), F_(2, 3), F_(-1, 3)]);
      const K = F_(pick([1, 2, 3, 4, 5, 6, -1, -2, -3])), r1 = r.add(F_(1)), c = K.div(r1);
      const pw = (cc, e) => x => cc.toNumber() * Math.pow(x, e.toNumber());
      const o = (cc, e) => op(cxe(cc, e), pw(cc, e));
      const right = o(c, r1), wr = [o(K, r1), o(K.mul(r), r.sub(F_(1))), o(c.neg(), r1), o(K.mul(r1), r1)];
      return chooseFn(`不定積分 ∫ ${cxe(K, r)} <i>dx</i> を選びなさい（<i>C</i> は積分定数，${X} &gt; 0）。`, right, wr, pw(K, r), SAMP_P,
        { idea: 'まず xʳ の形に直してから、∫xʳ dx = xʳ⁺¹/(r + 1) + C（r ≠ −1）を使う。答えを微分して、もとの関数に戻るか確かめるとよい。',
          hint: `${cxe(K, r)} = ${cf(K, xe(r))} と、${X} の何乗かの形に直そう。`,
          steps: [`${cxe(K, r)} = ${cf(K, xe(r))}`, `∫ ${cf(K, xe(r))} <i>dx</i> = ${fh(K)} × ${fh(F_(1).div(r1))}${xe(r1)} + <i>C</i>`, `= ${cxe(c, r1)} + <i>C</i>`] });
    },
    () => {   // 1/x，eˣ，sin x，cos x の不定積分
      const a = nz(-5, 5), b = nz(-5, 5);
      if (Math.random() < 0.5) {
        const L = `log|${X}|`, E1 = eX(X), f = x => a / x + b * Math.exp(x);
        const mk = (p, q) => op(sumT([cf(p, L), cf(q, E1)]), x => p * Math.log(Math.abs(x)) + q * Math.exp(x));
        const wr = [op(sumT([cxe(-a, -2), cf(b, E1)]), x => -a / x / x + b * Math.exp(x)), mk(a, -b), mk(-a, b), op(sumT([cf(a, `${X} log|${X}|`), cf(b, E1)]), x => a * x * Math.log(Math.abs(x)) + b * Math.exp(x))];
        return chooseFn(`不定積分 ∫ (${sumT([fracT(a, X), cf(b, E1)])}) <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, mk(a, b), wr, f, SAMP_T,
          { idea: '∫ (1/x) dx = log|x| + C，∫ eˣ dx = eˣ + C。項ごとに積分する。', hint: `${fracHTML('1', X)} の不定積分は log|${X}|（${X}<sup>${MINUS}1</sup> は ${X}<sup>0</sup> にならないので別の公式）、${E1} は ${E1} のまま。`,
            steps: [`∫ ${fracHTML('1', X)} <i>dx</i> = log|${X}| + <i>C</i>，∫ ${E1} <i>dx</i> = ${E1} + <i>C</i>`, `与式 = ${sumT([cf(a, L), cf(b, E1)])} + <i>C</i>`] });
      }
      const S = `sin ${X}`, Co = `cos ${X}`, f = x => a * Math.sin(x) + b * Math.cos(x);
      const mk = (p, q) => op(sumT([cf(p, Co), cf(q, S)]), x => p * Math.cos(x) + q * Math.sin(x));
      return chooseFn(`不定積分 ∫ (${sumT([cf(a, S), cf(b, Co)])}) <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, mk(-a, b), [mk(a, b), mk(-a, -b), mk(a, -b)], f, SAMP_T,
        { idea: '∫ sin x dx = −cos x + C，∫ cos x dx = sin x + C。符号に注意（cos x を微分すると −sin x）。', hint: `(${MINUS}cos ${X})′ = sin ${X}，(sin ${X})′ = cos ${X} だよ。`,
          steps: [`∫ sin ${X} <i>dx</i> = ${MINUS}cos ${X} + <i>C</i>，∫ cos ${X} <i>dx</i> = sin ${X} + <i>C</i>`, `与式 = ${sumT([cf(-a, Co), cf(b, S)])} + <i>C</i>`] });
    },
    () => {   // F′(x) と F(p) = q から F(r) の値
      const t = ri(0, 3), q = ri(-5, 5);
      let fH, fx, p, pH0, rr, rH, FH, ans, F0;
      if (t === 0) {
        const a = pick([3, 6, -3, -6]), b = nz(-4, 4), n = pick([2, 3]);
        fH = sumT([cf(a, `√${X}`), cs0(b)]); fx = x => a * Math.sqrt(x) + b; p = 1; pH0 = '1'; rr = n * n; rH = String(n * n);
        FH = sumT([cf(F_(2 * a, 3), `${X}√${X}`), cf(b, X)]); F0 = F_(2 * a, 3).add(F_(b));
        ans = F_(2 * a * (n ** 3 - 1), 3).add(F_(b * (n * n - 1) + q));
      } else if (t === 1) {
        const a = nz(-5, 5), m = pick([2, 3, -1]);
        fH = fracT(a, X); fx = x => a / x; p = 1; pH0 = '1'; rr = Math.exp(m); rH = eX(nstr(m)); FH = cf(a, `log ${X}`); ans = F_(a * m + q); F0 = F_(0);
      } else if (t === 2) {
        const a = nz(-4, 4), m = pick([2, 3, 5]);
        fH = cf(a, eX(X)); fx = x => a * Math.exp(x); p = 0; pH0 = '0'; rr = Math.log(m); rH = `log ${m}`; FH = cf(a, eX(X)); ans = F_(a * (m - 1) + q); F0 = F_(a);
      } else {
        const a = nz(-4, 4), b = nz(-4, 4), half = Math.random() < 0.5;
        fH = sumT([cf(a, `cos ${X}`), cf(b, `sin ${X}`)]); fx = x => a * Math.cos(x) + b * Math.sin(x); p = 0; pH0 = '0';
        rr = half ? Math.PI / 2 : Math.PI; rH = half ? fracHTML('π', 2) : 'π'; FH = sumT([cf(a, `sin ${X}`), cf(-b, `cos ${X}`)]); ans = F_(half ? a + b + q : 2 * b + q); F0 = F_(-b);
      }
      return qNum(`関数 <i>F</i>(${X}) が <i>F</i>′(${X}) = ${fH}${t <= 1 ? `（${X} &gt; 0）` : ''}，<i>F</i>(${pH0}) = ${nstr(q)} を満たすとき、<i>F</i>(${rH}) の値を求めなさい。`, ans,
        { idea: 'F(x) は F′(x) の不定積分。積分定数 C を条件 F(p) = q で決めてから、値を代入する。', hint: `<i>F</i>(${X}) = ${FH} + <i>C</i> とおいて、${X} = ${pH0} を代入しよう。`,
          steps: [`<i>F</i>(${X}) = ${FH} + <i>C</i>`, `<i>F</i>(${pH0}) = ${sumT([cs0(F0), '<i>C</i>'])} = ${nstr(q)} → <i>C</i> = ${fh(F_(q).sub(F0))}`, `<i>F</i>(${rH}) = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), q + simp(fx, p, rr, 2000), 1e-7) });
    });

  genP('T5-7-2',
    () => {   // ∫ (ax + b)ⁿ dx
      const a = pick([2, 3, 4, -2, -3]), b = nz(-5, 5), n = pick([F_(2), F_(3), F_(4), F_(5), F_(-2), F_(-3), F_(1, 2), F_(-1, 2)]);
      const inner = pl([a, b]), n1 = n.add(F_(1)), A = F_(a), c = F_(1).div(A.mul(n1));
      const pf = (cc, m) => x => toFr(cc).toNumber() * Math.pow(a * x + b, m.toNumber());
      const o = cc => op(cpow(cc, inner, n1), pf(cc, n1));
      const samp = [0.6, 1.3, 2.1, 2.7, 3.4].map(t => (t - b) / a);
      return chooseFn(`不定積分 ∫ ${cpow(1, inner, n)} <i>dx</i> を選びなさい（<i>C</i> は積分定数${n.isInt() ? '' : `，${inner} &gt; 0`}）。`, o(c), [o(F_(1).div(n1)), o(A.div(n1)), o(c.neg()), o(F_(1).div(A.mul(n)))], pf(1, n), samp,
        { idea: 'ax + b = t とおくと dx = dt/a。∫(ax + b)ⁿ dx = (1/a)·(ax + b)ⁿ⁺¹/(n + 1) + C。1/a をかけ忘れないこと。',
          hint: `<i>t</i> = ${inner} とおくと <i>dt</i> = ${nstr(a)} <i>dx</i>、つまり <i>dx</i> = ${fh(F_(1, a))} <i>dt</i>。`,
          steps: [`<i>t</i> = ${inner} とおくと <i>dx</i> = ${fh(F_(1, a))} <i>dt</i>`, `∫ <i>t</i><sup>${expH(n)}</sup> × ${par(F_(1, a))} <i>dt</i> = ${fh(c)} <i>t</i><sup>${expH(n1)}</sup> + <i>C</i>`, `= ${cpow(c, inner, n1)} + <i>C</i>`] });
    },
    () => {   // ∫ f′(x)/f(x) dx = log|f(x)| + C
      const t = ri(0, 2), k = nz(-4, 4);
      if (t === 0) {
        const p = ri(-4, 4), q = Math.floor(p * p / 4) + ri(1, 4), quad = pl([1, p, q]), Q = x => x * x + p * x + q;
        const Lq = `log(${quad})`, mk = (c, html, F) => op(html, F);
        const right = mk(0, cf(k, Lq), x => k * Math.log(Q(x)));
        const wr = [mk(0, cf(k, `log|${pl([2, p])}|`), x => k * Math.log(Math.abs(2 * x + p))), mk(0, fracT(-k, quad, true), x => -k / Q(x)), mk(0, cf(F_(k, 2), Lq), x => k / 2 * Math.log(Q(x))), mk(0, cf(2 * k, Lq), x => 2 * k * Math.log(Q(x)))];
        return chooseFn(`不定積分 ∫ ${fracHTML(pl([2 * k, k * p]), quad)} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, right, wr, x => k * (2 * x + p) / Q(x), SAMP_T,
          { idea: '分子が分母の微分（の定数倍）になっているときは ∫ f′(x)/f(x) dx = log|f(x)| + C。', hint: `(${quad})′ = ${pl([2, p])}。分子は その ${nstr(k)} 倍になっているよ。`,
            steps: [`(${quad})′ = ${pl([2, p])}`, `与式 = ${nstr(k)} ∫ ${fracHTML(`(${quad})′`, quad)} <i>dx</i> = ${cf(k, `log|${quad}|`)} + <i>C</i>`, `${quad} &gt; 0 なので ${cf(k, Lq)} + <i>C</i>`] });
      }
      if (t === 1) {
        const c = ri(1, 6), inner = `${X}<sup>2</sup> + ${c}`, Lq = `log(${inner})`, Q = x => x * x + c;
        const num = kv(k), integ = num.startsWith(MINUS) ? MINUS + fracHTML(num.slice(1), inner) : fracHTML(num, inner);
        const wr = [op(cf(k, Lq), x => k * Math.log(Q(x))), op(cf(2 * k, Lq), x => 2 * k * Math.log(Q(x))), op(fracT(F_(-k, 2), inner, true), x => -k / 2 / Q(x)), op(cf(F_(k, 2), `log|${X}|`), x => k / 2 * Math.log(Math.abs(x)))];
        return chooseFn(`不定積分 ∫ ${integ} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, op(cf(F_(k, 2), Lq), x => k / 2 * Math.log(Q(x))), wr, x => k * x / Q(x), SAMP_T,
          { idea: '(x² + c)′ = 2x。分子を 2x の形にそろえると ∫ f′(x)/f(x) dx = log|f(x)| + C が使える。', hint: `分子 ${kv(k)} は (${X}<sup>2</sup> + ${c})′ = 2${X} の ${fh(F_(k, 2))} 倍だよ。`,
            steps: [`与式 = ${cf(F_(k, 2), `∫ ${fracHTML(`2${X}`, inner)} <i>dx</i>`)}`, `= ${cf(F_(k, 2), Lq)} + <i>C</i>（${inner} &gt; 0）`] });
      }
      const tan = Math.random() < 0.5, Lc = `log|cos ${X}|`, Ls = `log|sin ${X}|`;
      const lc = c => op(cf(c, Lc), x => c * Math.log(Math.abs(Math.cos(x)))), ls = c => op(cf(c, Ls), x => c * Math.log(Math.abs(Math.sin(x))));
      if (tan) return chooseFn(`不定積分 ∫ ${cf(k, `tan ${X}`)} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, lc(-k), [lc(k), ls(k), ls(-k), op(fracT(k, `cos<sup>2</sup> ${X}`), x => k / Math.cos(x) ** 2)], x => k * Math.tan(x), SAMP_TR,
        { idea: 'tan x = sin x / cos x。分子 sin x は分母 cos x の微分の −1 倍なので、∫ tan x dx = −log|cos x| + C。', hint: `tan ${X} = ${fracHTML(`sin ${X}`, `cos ${X}`)}，(cos ${X})′ = ${MINUS}sin ${X} だよ。`,
          steps: [`tan ${X} = ${MINUS}${fracHTML(`(cos ${X})′`, `cos ${X}`)}`, `与式 = ${cf(-k, Lc)} + <i>C</i>`] });
      return chooseFn(`不定積分 ∫ ${cf(k, fracHTML(`cos ${X}`, `sin ${X}`))} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, ls(k), [ls(-k), lc(k), lc(-k), op(fracT(-k, `sin<sup>2</sup> ${X}`), x => -k / Math.sin(x) ** 2)], x => k * Math.cos(x) / Math.sin(x), SAMP_TR,
        { idea: '分子 cos x は分母 sin x の微分。∫ f′(x)/f(x) dx = log|f(x)| + C を使う。', hint: `(sin ${X})′ = cos ${X} だから、分子は分母の微分になっているよ。`,
          steps: [`${fracHTML(`cos ${X}`, `sin ${X}`)} = ${fracHTML(`(sin ${X})′`, `sin ${X}`)}`, `与式 = ${cf(k, Ls)} + <i>C</i>`] });
    },
    () => {   // ∫ x(x² + c)ⁿ dx = k(x² + c)ᵐ + C
      const t = ri(0, 3), c = ri(1, 5), p = pick([1, 1, 2, 3, 4, 6]), deg = t === 1 ? 3 : 2;
      const inner = `${X}<sup>${deg}</sup> + ${c}`, outer = cf(p, deg === 2 ? X : `${X}<sup>2</sup>`), g = x => x ** deg + c;
      let n, body, K, Mm, f;
      if (t === 0 || t === 1) { n = t === 0 ? ri(2, 4) : ri(2, 3); body = `${outer}(${inner})<sup>${n}</sup>`; K = F_(p, deg * (n + 1)); Mm = F_(n + 1); f = x => p * x ** (deg - 1) * g(x) ** n; }
      else if (t === 2) { n = ri(2, 3); body = fracHTML(outer, `(${inner})<sup>${n}</sup>`); K = F_(-p, 2 * (n - 1)); Mm = F_(1 - n); f = x => p * x / g(x) ** n; }
      else { n = F_(1, 2); body = `${outer}√(${inner})`; K = F_(p, 3); Mm = F_(3, 2); f = x => p * x * Math.sqrt(g(x)); }
      const nE = t === 2 ? F_(-n) : t === 3 ? F_(1, 2) : F_(n), dx = deg === 2 ? `2${X} <i>dx</i>` : `3${X}<sup>2</sup> <i>dx</i>`;
      return qMulti('次の等式が成り立つように、定数 <i>k</i>，<i>m</i> の値を求めなさい（<i>C</i> は積分定数）。', [{ label: '<i>k</i>', answer: K }, { label: '<i>m</i>', answer: Mm }],
        { expr: `∫ ${body} <i>dx</i> = <i>k</i>(${inner})<sup><i>m</i></sup> + <i>C</i>`,
          idea: `中身 ${deg === 2 ? 'x² + c' : 'x³ + c'} を t とおく（置換積分）。dt = ${deg === 2 ? '2x dx' : '3x² dx'} なので、前の ${deg === 2 ? 'x' : 'x²'} が dt にまとまる。`,
          hint: `<i>t</i> = ${inner} とおくと <i>dt</i> = ${dx}。${outer} <i>dx</i> = ${fh(F_(p, deg))} <i>dt</i> になるよ。`,
          steps: [`<i>t</i> = ${inner} とおくと <i>dt</i> = ${dx}`, `与式 = ${cf(F_(p, deg), `∫ <i>t</i><sup>${expH(nE)}</sup> <i>dt</i>`)}`, `= ${cf(K, `<i>t</i><sup>${expH(Mm)}</sup>`)} + <i>C</i> → <i>k</i> = ${fh(K)}，<i>m</i> = ${fh(Mm)}`],
          verify: ([Kv, Mv]) => [0.4, 1.1, 1.7].every(x => nr(dnum(y => Kv.toNumber() * g(y) ** Mv.toNumber(), x), f(x), 1e-6)) });
    },
    () => {   // ∫ sinⁿx cos x dx = k sinᵐx + C
      const s = Math.random() < 0.5, n = ri(1, 4), p = nz(-4, 4);
      const F1 = s ? 'sin' : 'cos', F2 = s ? 'cos' : 'sin', pw = n === 1 ? `${F1} ${X}` : `${F1}<sup>${n}</sup> ${X}`;
      const K = F_(s ? p : -p, n + 1), Mm = F_(n + 1), base = x => s ? Math.sin(x) : Math.cos(x), f = x => p * base(x) ** n * (s ? Math.cos(x) : Math.sin(x));
      return qMulti('次の等式が成り立つように、定数 <i>k</i>，<i>m</i> の値を求めなさい（<i>C</i> は積分定数）。', [{ label: '<i>k</i>', answer: K }, { label: '<i>m</i>', answer: Mm }],
        { expr: `∫ ${cf(p, `${pw} ${F2} ${X}`)} <i>dx</i> = <i>k</i> ${F1}<sup><i>m</i></sup> ${X} + <i>C</i>`,
          idea: `${F1} x = t とおく。dt = ${s ? 'cos x dx' : '−sin x dx'} なので、残りの ${F2} x dx が dt にまとまる。`,
          hint: `<i>t</i> = ${F1} ${X} とおくと <i>dt</i> = ${s ? '' : MINUS}${F2} ${X} <i>dx</i>。`,
          steps: [`<i>t</i> = ${F1} ${X}，<i>dt</i> = ${s ? '' : MINUS}${F2} ${X} <i>dx</i>`, `与式 = ${cf(s ? p : -p, `∫ <i>t</i>${n === 1 ? '' : `<sup>${n}</sup>`} <i>dt</i>`)} = ${cf(K, `<i>t</i><sup>${n + 1}</sup>`)} + <i>C</i>`, `<i>k</i> = ${fh(K)}，<i>m</i> = ${n + 1}`],
          verify: ([Kv, Mv]) => [0.4, 0.9, 1.3].every(x => nr(dnum(y => Kv.toNumber() * base(y) ** Mv.toNumber(), x), f(x), 1e-6)) });
    });

  genP('T5-7-3',
    () => {   // ∫ x e^{ax} dx = (ax − 1)e^{ax}/a²
      const a = pick([1, 1, 2, 3, -1, -2]), E = eX(kv(a)), A2 = F_(1, a * a), ex = x => Math.exp(a * x);
      const o = (c, ln, F) => op(cf(c, `(${ln})${E}`), F);
      const right = o(A2, pl([a, -1]), x => (a * x - 1) * ex(x) / (a * a));
      const wr = [o(A2, pl([a, 1]), x => (a * x + 1) * ex(x) / (a * a)), op(cf(F_(1, a), `${X}${E}`), x => x * ex(x) / a), o(F_(1, a), pl([1, -1]), x => (x - 1) * ex(x) / a),
        op(cf(F_(1, 2 * a), `${X}<sup>2</sup>${E}`), x => x * x * ex(x) / (2 * a)), o(F_(1, a), pl([a, -1]), x => (a * x - 1) * ex(x) / a)];
      return chooseFn(`不定積分 ∫ ${X}${E} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, right, wr, x => x * ex(x), SAMP_T,
        { idea: '部分積分 ∫ f g′ dx = f g − ∫ f′ g dx。f = x（微分すると 1 になる）、g′ = e^{ax} とする。',
          hint: `<i>f</i> = ${X}，<i>g</i>′ = ${E} とすると <i>g</i> = ${cf(F_(1, a), E)}。`,
          steps: [`∫ ${X}${E} <i>dx</i> = ${cf(F_(1, a), `${X}${E}`)} ${MINUS} ∫ ${cf(F_(1, a), E)} <i>dx</i>`, `= ${sumT([cf(F_(1, a), `${X}${E}`), cf(F_(-1, a * a), E)])} + <i>C</i>`, `= ${cf(A2, `(${pl([a, -1])})${E}`)} + <i>C</i>`] });
    },
    () => {   // ∫ x sin ax dx，∫ x cos ax dx
      const a = pick([1, 1, 2, 3]), isSin = Math.random() < 0.5, S = `sin ${kv(a)}`, Co = `cos ${kv(a)}`;
      const sn = x => Math.sin(a * x), cs = x => Math.cos(a * x);
      // 正しい形：sin → −(1/a) x cos ax + (1/a²) sin ax ， cos → (1/a) x sin ax + (1/a²) cos ax
      const mk = (s1, s2) => isSin ? op(sumT([cf(F_(s1, a), `${X} ${Co}`), cf(F_(s2, a * a), S)]), x => s1 / a * x * cs(x) + s2 / (a * a) * sn(x))
        : op(sumT([cf(F_(s1, a), `${X} ${S}`), cf(F_(s2, a * a), Co)]), x => s1 / a * x * sn(x) + s2 / (a * a) * cs(x));
      const r = isSin ? [-1, 1] : [1, 1];
      const wr = [mk(-r[0], r[1]), mk(r[0], -r[1]), mk(-r[0], -r[1]), isSin ? op(sumT([cf(F_(1, a), `${X} ${S}`), cf(F_(1, a * a), Co)]), x => x * sn(x) / a + cs(x) / (a * a)) : op(sumT([cf(F_(-1, a), `${X} ${Co}`), cf(F_(1, a * a), S)]), x => -x * cs(x) / a + sn(x) / (a * a))];
      const gH = isSin ? cf(F_(-1, a), Co) : cf(F_(1, a), S);
      return chooseFn(`不定積分 ∫ ${X} ${isSin ? S : Co} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, mk(r[0], r[1]), wr, x => x * (isSin ? sn(x) : cs(x)), SAMP_T,
        { idea: '部分積分。f = x（微分すると 1）、g′ = 三角関数とすると、残りの積分が簡単になる。',
          hint: `<i>f</i> = ${X}，<i>g</i>′ = ${isSin ? S : Co} とすると <i>g</i> = ${gH}。`,
          steps: [`∫ ${X} ${isSin ? S : Co} <i>dx</i> = ${X} × ${isSin ? `(${gH})` : gH} ${MINUS} ∫ ${isSin ? `(${gH})` : gH} <i>dx</i>`, `= ${isSin ? sumT([cf(F_(-1, a), `${X} ${Co}`), cf(F_(1, a * a), S)]) : sumT([cf(F_(1, a), `${X} ${S}`), cf(F_(1, a * a), Co)])} + <i>C</i>`] });
    },
    () => {   // ∫ p xⁿ log x dx
      const n = ri(0, 3), p = pick([1, 1, 2, 3]), n1 = n + 1, L = `log ${X}`;
      const mk = (c1, e1, c2, e2) => op(sumT([cf(c1, `${xp(e1)} ${L}`), cf(c2, xp(e2))]), x => c1.toNumber() * x ** e1 * Math.log(x) + c2.toNumber() * x ** e2);
      const right = mk(F_(p, n1), n1, F_(-p, n1 * n1), n1);
      const wr = [mk(F_(p, n1), n1, F_(p, n1 * n1), n1), mk(F_(p, n1), n1, F_(-p, n1), n1), mk(F_(p, n1), n1, F_(0), n1), mk(F_(p, n1 + 1), n1 + 1, F_(-p, (n1 + 1) ** 2), n1 + 1)];
      const integ = cf(p, `${xp(n)}${n ? ' ' : ''}${L}`);
      return chooseFn(`不定積分 ∫ ${integ} <i>dx</i> を選びなさい（<i>C</i> は積分定数，${X} &gt; 0）。`, right, wr, x => p * x ** n * Math.log(x), SAMP_P,
        { idea: 'log x は積分しにくいが、微分すると 1/x になる。f = log x，g′ = xⁿ として部分積分する。',
          hint: `<i>f</i> = ${L}，<i>g</i>′ = ${n ? xp(n) : '1'} とすると <i>g</i> = ${cf(F_(1, n1), xp(n1))}，<i>f</i>′ = ${fracHTML('1', X)}。`,
          steps: [`∫ ${n ? xp(n) + ' ' : ''}${L} <i>dx</i> = ${cf(F_(1, n1), `${xp(n1)} ${L}`)} ${MINUS} ∫ ${cf(F_(1, n1), xp(n1))} × ${fracHTML('1', X)} <i>dx</i>`, `= ${sumT([cf(F_(1, n1), `${xp(n1)} ${L}`), cf(F_(-1, n1 * n1), xp(n1))])} + <i>C</i>`, p > 1 ? `${p} 倍して ${sumT([cf(F_(p, n1), `${xp(n1)} ${L}`), cf(F_(-p, n1 * n1), xp(n1))])} + <i>C</i>` : ''].filter(s => s) });
    });

  genP('T5-7-4',
    () => {   // 部分分数分解
      let al, be; do { al = ri(-4, 4); be = ri(-4, 4); } while (al >= be);
      const A = nz(-4, 4), B = nz(-4, 4), num = pl([A + B, -(A * be + B * al)]), den = fct2(al, be), La = `log|${pl([1, -al])}|`, Lb = `log|${pl([1, -be])}|`;
      const mk = (p, q) => op(sumT([cf(p, La), cf(q, Lb)]), x => p * Math.log(Math.abs(x - al)) + q * Math.log(Math.abs(x - be)));
      return chooseFn(`不定積分 ∫ ${fracHTML(num, den)} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, mk(A, B), [mk(B, A), mk(A, -B), mk(-A, B), mk(-A, -B), mk(1, 1)],
        x => (A + B) * x - (A * be + B * al) === 0 ? 0 : ((A + B) * x - (A * be + B * al)) / ((x - al) * (x - be)), SAMP_T,
        { idea: '分母が因数分解できる分数関数は、部分分数 A/(x − α) + B/(x − β) に分けてから積分する。',
          hint: `${fracHTML(num, den)} = ${fracHTML('<i>A</i>', pl([1, -al]))} + ${fracHTML('<i>B</i>', pl([1, -be]))} とおいて、分子を比べて <i>A</i>，<i>B</i> を求めよう。`,
          steps: [`${fracHTML(num, den)} = ${sumT([fracT(A, pl([1, -al])), fracT(B, pl([1, -be]))])}`, `与式 = ${sumT([cf(A, La), cf(B, Lb)])} + <i>C</i>`] });
    },
    () => {   // sin²ax，cos²ax（半角の公式）
      const a = pick([1, 1, 2, 3]), isSin = Math.random() < 0.5, s2 = `sin ${kv(2 * a)}`, f = x => isSin ? Math.sin(a * x) ** 2 : Math.cos(a * x) ** 2;
      const mk = (c1, c2) => op(sumT([cf(c1, X), cf(c2, s2)]), x => c1.toNumber() * x + c2.toNumber() * Math.sin(2 * a * x));
      const sg = isSin ? -1 : 1, F1 = isSin ? 'sin' : 'cos';
      const wr = [mk(F_(1, 2), F_(-sg, 4 * a)), mk(F_(1, 2), F_(sg, 2 * a)), mk(F_(1), F_(sg, 2 * a)), op(cf(F_(1, 3 * a), `${F1}<sup>3</sup> ${kv(a)}`), x => (isSin ? Math.sin(a * x) : Math.cos(a * x)) ** 3 / (3 * a))];
      return chooseFn(`不定積分 ∫ ${F1}<sup>2</sup> ${kv(a)} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, mk(F_(1, 2), F_(sg, 4 * a)), wr, f, SAMP_T,
        { idea: '2乗のままでは積分できないので、半角の公式で次数を下げる：sin²θ = (1 − cos 2θ)/2，cos²θ = (1 + cos 2θ)/2。',
          hint: `${F1}<sup>2</sup> ${kv(a)} = ${fracHTML(`1 ${isSin ? MINUS : '+'} cos ${kv(2 * a)}`, '2')} と変形しよう。`,
          steps: [`${F1}<sup>2</sup> ${kv(a)} = ${fracHTML(`1 ${isSin ? MINUS : '+'} cos ${kv(2 * a)}`, '2')}`, `∫ = ${sumT([cf(F_(1, 2), X), cf(F_(sg, 4 * a), s2)])} + <i>C</i>`] });
    },
    () => {   // 三角関数の積 → 和
      const m = ri(2, 5), n = ri(1, m - 1), t = ri(0, 2), P = m + n, Q = m - n;
      const fn = (nm, k) => x => nm === 'sin' ? Math.sin(k * x) : Math.cos(k * x);
      // 答えの2項：[係数, 関数名, 角]
      const terms = t === 0 ? [[F_(-1, 2 * P), 'cos', P], [F_(-1, 2 * Q), 'cos', Q]] : t === 1 ? [[F_(1, 2 * Q), 'sin', Q], [F_(-1, 2 * P), 'sin', P]] : [[F_(1, 2 * P), 'sin', P], [F_(1, 2 * Q), 'sin', Q]];
      const mk = (s1, s2) => op(sumT([cf(terms[0][0].mul(F_(s1)), `${terms[0][1]} ${kv(terms[0][2])}`), cf(terms[1][0].mul(F_(s2)), `${terms[1][1]} ${kv(terms[1][2])}`)]),
        x => s1 * terms[0][0].toNumber() * fn(terms[0][1], terms[0][2])(x) + s2 * terms[1][0].toNumber() * fn(terms[1][1], terms[1][2])(x));
      const sw = terms.map(([c, nm, k]) => [c, nm === 'sin' ? 'cos' : 'sin', k]);
      const wSwap = op(sumT(sw.map(([c, nm, k]) => cf(c, `${nm} ${kv(k)}`))), x => sw.reduce((s, [c, nm, k]) => s + c.toNumber() * fn(nm, k)(x), 0));
      const integ = t === 0 ? `sin ${kv(m)} cos ${kv(n)}` : t === 1 ? `sin ${kv(m)} sin ${kv(n)}` : `cos ${kv(m)} cos ${kv(n)}`;
      const f = t === 0 ? x => Math.sin(m * x) * Math.cos(n * x) : t === 1 ? x => Math.sin(m * x) * Math.sin(n * x) : x => Math.cos(m * x) * Math.cos(n * x);
      const prod = t === 0 ? `${fracHTML('1', 2)}(sin ${kv(P)} + sin ${kv(Q)})` : t === 1 ? `${fracHTML('1', 2)}(cos ${kv(Q)} ${MINUS} cos ${kv(P)})` : `${fracHTML('1', 2)}(cos ${kv(P)} + cos ${kv(Q)})`;
      return chooseFn(`不定積分 ∫ ${integ} <i>dx</i> を選びなさい（<i>C</i> は積分定数）。`, mk(1, 1), [mk(-1, 1), mk(1, -1), mk(-1, -1), wSwap], f, SAMP_T,
        { idea: '三角関数の積は、積を和に直す公式で和（差）に直してから積分する。', hint: `${integ} = ${prod} と変形しよう。`,
          steps: [`${integ} = ${prod}`, `∫ = ${sumT(terms.map(([c, nm, k]) => cf(c, `${nm} ${kv(k)}`)))} + <i>C</i>`] });
    });

  genP('T5-7-5',
    () => {   // a + b log 2 の形
      const Lo = pick([1, 2]), j = pick([1, 2]), U = Lo * 2 ** j;
      let integ, f, a, b, Fh;
      if (Math.random() < 0.5) {
        const p = ri(-4, 4), q = nz(-4, 4);
        integ = fracHTML(pl([1, p, q]), X); f = x => x + p + q / x;
        a = F_(U * U - Lo * Lo, 2).add(F_(p * (U - Lo))); b = F_(q * j);
        Fh = sumT([cf(F_(1, 2), xp(2)), cf(p, X), cf(q, `log ${X}`)]);
      } else {
        const q = nz(-3, 3);
        integ = fracHTML(`(${pl([1, q])})<sup>2</sup>`, `${X}<sup>2</sup>`); f = x => (x + q) ** 2 / (x * x);
        a = F_(U - Lo).add(F_(q * q).mul(F_(1, Lo).sub(F_(1, U)))); b = F_(2 * q * j);
        Fh = sumT([X, cf(2 * q, `log ${X}`), fracT(-q * q, X)]);
      }
      return ABmulti(`次の定積分の値を <i>a</i> + <i>b</i> log 2（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { expr: intS(Lo, U, integ), idea: '分数式は分子を分母で割って、項ごとに積分する。∫ (1/x) dx = log|x|。log U − log L = log(U/L)。',
          hint: `被積分関数を ${X} の何乗かの和に分けよう。log ${U} ${MINUS} log ${Lo} = log ${U / Lo}${j === 2 ? ' = 2 log 2' : ''}。`,
          steps: [`= [${Fh}]${limH(Lo, U)}`, U / Lo === 2 ? `log ${U} ${MINUS} log ${Lo} = log 2` : `log ${U} ${MINUS} log ${Lo} = log ${U / Lo} = 2 log 2`, `= ${sumT([cs0(a), cf(b, 'log 2')])}`],
          verify: ([A, B]) => nr(A.toNumber() + B.toNumber() * L2, simp(f, Lo, U, 2000), 1e-7) });
    },
    () => {   // ae + b の形
      const t = ri(0, 2);
      let lo, hi, integ, f, a, b, Fh;
      if (t === 0) { const p = nz(-4, 4), q = ri(-4, 4); lo = '0'; hi = '1'; integ = `(${sumT([cf(p, eX(X)), cf(q, X)])})`; f = x => p * Math.exp(x) + q * x; a = F_(p); b = F_(q, 2).sub(F_(p)); Fh = sumT([cf(p, eX(X)), cf(F_(q, 2), xp(2))]); }
      else if (t === 1) { const p = nz(-4, 4), q = ri(-3, 3); lo = '0'; hi = '1/2'; integ = q ? `(${sumT([cf(p, eX(`2${X}`)), cs0(q)])})` : cf(p, eX(`2${X}`)); f = x => p * Math.exp(2 * x) + q; a = F_(p, 2); b = F_(-p, 2).add(F_(q, 2)); Fh = sumT([cf(F_(p, 2), eX(`2${X}`)), cf(q, X)]); }
      else { const p = nz(-4, 4), q = nz(-3, 3); lo = '1'; hi = EE; integ = `(${sumT([fracT(p, X), cs0(q)])})`; f = x => p / x + q; a = F_(q); b = F_(p - q); Fh = sumT([cf(p, `log ${X}`), cf(q, X)]); }
      const hv = hi === EE ? Math.E : hi === '1' ? 1 : 0.5;
      return ABmulti(`次の定積分の値を <i>a</i>${EE} + <i>b</i>（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { expr: intS(lo, hi, integ), idea: '∫ eˣ dx = eˣ + C，∫ e^{kx} dx = (1/k)e^{kx} + C，∫ (1/x) dx = log|x| + C。e⁰ = 1，log e = 1，log 1 = 0。',
          hint: `不定積分は ${Fh}。上端 ${hi} と下端 ${lo} を入れて引こう。`,
          steps: [`= [${Fh}]${limH(lo, hi)}`, `= ${sumT([cf(a, EE), cs0(b)])}`],
          verify: ([A, B]) => nr(A.toNumber() * Math.E + B.toNumber(), simp(f, lo === '1' ? 1 : 0, hv, 2000), 1e-7) });
    },
    () => {   // a√3 + b の形（三角関数）
      const k = pick([1, 2, 4, 5]), U = F_(k, 6), p = nz(-4, 4), q = nz(-4, 4);
      // [cos U, sin U] を [有理部分, √3 の係数] で
      const T = { 1: [[0, F_(1, 2)], [F_(1, 2), 0]], 2: [[F_(1, 2), 0], [0, F_(1, 2)]], 4: [[F_(-1, 2), 0], [0, F_(1, 2)]], 5: [[0, F_(-1, 2)], [F_(1, 2), 0]] }[k].map(v => v.map(toFr));
      const [cU, sU] = T, b = F_(p).mul(F_(1).sub(cU[0])).add(F_(q).mul(sU[0])), a = F_(-p).mul(cU[1]).add(F_(q).mul(sU[1]));
      const f = x => p * Math.sin(x) + q * Math.cos(x), Fh = sumT([cf(-p, `cos ${X}`), cf(q, `sin ${X}`)]);
      return ABmulti(`次の定積分の値を <i>a</i>√3 + <i>b</i>（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { expr: intS('0', piT(U), `(${sumT([cf(p, `sin ${X}`), cf(q, `cos ${X}`)])})`),
          idea: '∫ sin x dx = −cos x + C，∫ cos x dx = sin x + C。上端の三角関数の値を代入する。', hint: `不定積分は ${Fh}。cos ${piT(U)}，sin ${piT(U)} の値を使おう。`,
          steps: [`= [${Fh}]${limH('0', piT(U))}`, `cos ${piT(U)} = ${sumT([cs0(cU[0]), symC(cU[1], '√3')])}，sin ${piT(U)} = ${sumT([cs0(sU[0]), symC(sU[1], '√3')])}`, `= ${sumT([symC(a, '√3'), cs0(b)])}`],
          verify: ([A, B]) => nr(A.toNumber() * S3 + B.toNumber(), simp(f, 0, U.toNumber() * Math.PI, 2000), 1e-7) });
    });

  genP('T5-7-6',
    () => {   // √(a² − x²)：x = a sin θ（円の一部の面積）
      const a = ri(1, 4), t = ri(0, 2), f = x => Math.sqrt(Math.max(0, a * a - x * x));
      const sq = `√(${a * a} ${MINUS} ${X}<sup>2</sup>)`;
      const lo = t === 1 ? -a : 0, hi = t === 2 ? F_(a, 2) : F_(a), hiH = t !== 2 ? String(a) : a % 2 ? `${a}/2` : String(a / 2), loH = nstr(lo);
      const val = t === 2 ? null : F_(a * a * (t === 1 ? 2 : 1), 4);
      const fig = plotFig({ ky: 1, x0: -a - 0.4, x1: a + 0.4, curves: [{ f, x0: -a, x1: a }], fills: [{ lo: () => 0, hi: f, a: lo, b: hi.toNumber() }], area: circInt(a, lo, hi.toNumber()), aria: '円の一部の面積の図' });
      const st0 = `${X} = ${a === 1 ? '' : a} sin θ とおくと <i>dx</i> = ${a === 1 ? '' : a}cos θ <i>d</i>θ，${sq} = ${a === 1 ? '' : a}cos θ`;
      if (t !== 2) return qNum('次の定積分を求めなさい。', val,
        { post: 'π', expr: intS(loH, hiH, sq), fig,
          idea: '√(a² − x²) は x = a sin θ とおく（半径 a の円の上半分の面積を考えてもよい）。', hint: `${st0}。${X} が ${loH} → ${a} のとき θ は ${t === 1 ? MINUS + 'π/2' : '0'} → π/2。`,
          steps: [st0, `= ${a * a === 1 ? '' : a * a}${intS(t === 1 ? MINUS + 'π/2' : '0', 'π/2', `cos<sup>2</sup> θ`, 'θ')} = ${a * a === 1 ? '' : a * a}${intS(t === 1 ? MINUS + 'π/2' : '0', 'π/2', fracHTML('1 + cos 2θ', 2), 'θ')}`, `= ${symC(val, 'π')}（半径 ${a} の円の ${t === 1 ? fracHTML('1', 2) : fracHTML('1', 4)}）`],
          verify: v => nr(v.toNumber() * Math.PI, circInt(a, lo, a), 1e-7) });
      const P = F_(a * a, 12), Q = F_(a * a, 8);
      return qMulti(`次の定積分の値を <i>a</i>π + <i>b</i>√3（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, [{ label: '<i>a</i>', answer: P }, { label: '<i>b</i>', answer: Q }],
        { expr: intS('0', hiH, sq), fig,
          idea: 'x = a sin θ とおく。x = a/2 のとき θ = π/6。cos²θ は半角の公式で次数を下げる。', hint: `${st0}。${X} が 0 → ${hiH} のとき θ は 0 → π/6。`,
          steps: [st0, `= ${a * a === 1 ? '' : a * a}${intS('0', 'π/6', fracHTML('1 + cos 2θ', 2), 'θ')} = ${a * a === 1 ? '' : a * a}[${fracHTML('θ', 2)} + ${fracHTML('sin 2θ', 4)}]${limH('0', 'π/6')}`, `= ${a * a === 1 ? '' : a * a}(${fracHTML('π', 12)} + ${fracHTML('√3', 8)}) = ${sumT([symC(P, 'π'), symC(Q, '√3')])}`],
          verify: ([A, B]) => nr(A.toNumber() * Math.PI + B.toNumber() * S3, circInt(a, 0, a / 2), 1e-7) });
    },
    () => {   // 1/(x² + a²)：x = a tan θ
      const a = ri(1, 3), k = pick([1, 2, 3, 4, 6]), t = ri(0, 2), f = x => k / (x * x + a * a);
      const [loH, hiH, lv, hv, th0, th1, ang] = t === 0 ? ['0', String(a), 0, a, '0', 'π/4', F_(1, 4)] : t === 1 ? ['0', rad(a, 3), 0, a * S3, '0', 'π/3', F_(1, 3)] : [nstr(-a), String(a), -a, a, MINUS + 'π/4', 'π/4', F_(1, 2)];
      const ans = F_(k, a).mul(ang), body = fracHTML(String(k), `${X}<sup>2</sup> + ${a * a}`);
      return qNum('次の定積分を求めなさい。', ans,
        { post: 'π', expr: intS(loH, hiH, body),
          idea: '1/(x² + a²) は x = a tan θ とおく。dx = a/cos²θ dθ，x² + a² = a²/cos²θ なので、被積分関数が定数になる。',
          hint: `${X} = ${a === 1 ? '' : a}tan θ とおくと <i>dx</i> = ${fracHTML(String(a), 'cos<sup>2</sup> θ')} <i>d</i>θ。${X} が ${loH} → ${hiH} のとき θ は ${th0} → ${th1}。`,
          steps: [`${X} = ${a === 1 ? '' : a}tan θ，${X}<sup>2</sup> + ${a * a} = ${fracHTML(String(a * a), 'cos<sup>2</sup> θ')}，<i>dx</i> = ${fracHTML(String(a), 'cos<sup>2</sup> θ')} <i>d</i>θ`, `= ${intS(th0, th1, fh(F_(k, a)), 'θ')} = ${fh(F_(k, a))} × ${piT(ang)}`, `= ${piT(ans)}`],
          verify: v => nr(v.toNumber() * Math.PI, simp(f, lv, hv, 2000), 1e-7) });
    },
    () => {   // 偶関数・奇関数
      const a = ri(1, 3), p = nz(-4, 4), q = nz(-3, 3), r = nz(-4, 4), s = ri(-5, 5), odd = pick([`sin ${X}`, `${X} cos ${X}`, `${X}<sup>5</sup>`]);
      const oddF = odd.startsWith('sin') ? Math.sin : odd.includes('cos') ? (x => x * Math.cos(x)) : (x => x ** 5);
      const f = x => p * x ** 3 + q * x * x + r * oddF(x) + s, ans = F_(2 * q * a ** 3, 3).add(F_(2 * s * a));
      return qNum('次の定積分を求めなさい。', ans,
        { expr: intS(nstr(-a), String(a), `(${sumT([cf(p, xp(3)), cf(q, xp(2)), cf(r, odd), cs0(s)])})`),
          idea: '区間が −a 〜 a のとき、奇関数（f(−x) = −f(x)）の積分は 0、偶関数（f(−x) = f(x)）の積分は 2∫₀ᵃ。',
          hint: `${X}<sup>3</sup>，${odd} は奇関数なので積分すると 0。残る ${sumT([cf(q, xp(2)), cs0(s)])} を 2∫${limH('0', a)} で計算しよう。`,
          steps: [`奇関数の部分 ${sumT([cf(p, xp(3)), cf(r, odd)])} の積分は 0`, `= 2${intS('0', String(a), `(${sumT([cf(q, xp(2)), cs0(s)])})`)}`, `= 2 × ${par(F_(q * a ** 3, 3).add(F_(s * a)))} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), simp(f, -a, a, 2000), 1e-7) });
    });

  genP('T5-7-7',
    () => {   // ∫₀¹ (px + q)e^{x}，e^{2x} dx → ae + b，ae² + b
      const two = Math.random() < 0.4, p = nz(-4, 4), q = ri(-4, 4), k = two ? 2 : 1, E = eX(kv(k));
      const a = two ? F_(p + 2 * q, 4) : F_(q + p).sub(F_(p)), b = two ? F_(p, 4).sub(F_(q, 2)) : F_(p - q);
      if (a.n === 0) return null;
      const lin = pl([p, q]), body = q ? `(${lin})${E}` : `${lin}${E}`, form = two ? `<i>a</i>${EE}<sup>2</sup> + <i>b</i>` : `<i>a</i>${EE} + <i>b</i>`;
      const Fh = two ? (2 * q - p ? cf(F_(1, 4), `(${pl([2 * p, 2 * q - p])})${E}`) : cf(F_(p, 2), `${X}${E}`)) : (q - p ? `(${pl([p, q - p])})${E}` : cf(p, `${X}${E}`));
      return ABmulti(`次の定積分の値を ${form}（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { expr: intS('0', '1', body),
          idea: '定積分の部分積分：∫ₐᵇ f g′ dx = [f g]ₐᵇ − ∫ₐᵇ f′ g dx。f = (1次式)，g′ = e^{kx} とする。',
          hint: `<i>f</i> = ${lin}，<i>g</i>′ = ${E} とすると <i>g</i> = ${cf(F_(1, k), E)}。`,
          steps: [`= [${cf(F_(1, k), `(${lin})${E}`)}]${limH('0', '1')} ${MINUS} ${intS('0', '1', p < 0 ? `(${cf(F_(p, k), E)})` : cf(F_(p, k), E))}`, `= [${Fh}]${limH('0', '1')}`, `= ${sumT([cf(a, two ? EE + '<sup>2</sup>' : EE), cs0(b)])}`],
          verify: ([A, B]) => nr(A.toNumber() * Math.exp(k) + B.toNumber(), simp(x => (p * x + q) * Math.exp(k * x), 0, 1, 2000), 1e-7) });
    },
    () => {   // ∫₁ᵉ xⁿ log x dx，∫₁ᵉ (log x)² dx
      const p = pick([1, 1, 2, 3, 4]);
      if (Math.random() < 0.3) {
        const a = F_(p), b = F_(-2 * p);
        return ABmulti(`次の定積分の値を <i>a</i>${EE} + <i>b</i>（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
          { expr: intS('1', EE, cf(p, `(log ${X})<sup>2</sup>`)),
            idea: '(log x)² = 1 × (log x)² とみて、g′ = 1 として部分積分する。(log x)′ = 1/x。2回目は ∫ log x dx = x log x − x。',
            hint: `∫(log ${X})<sup>2</sup> <i>dx</i> = ${X}(log ${X})<sup>2</sup> ${MINUS} ∫ ${X} × ${fracHTML(`2 log ${X}`, X)} <i>dx</i>。`,
            steps: [`∫(log ${X})<sup>2</sup> <i>dx</i> = ${X}(log ${X})<sup>2</sup> ${MINUS} 2∫ log ${X} <i>dx</i>`, `= ${X}(log ${X})<sup>2</sup> ${MINUS} 2${X} log ${X} + 2${X} + <i>C</i>`, `上端・下端を代入：(${EE} ${MINUS} 2${EE} + 2${EE}) ${MINUS} 2 = ${EE} ${MINUS} 2`, p > 1 ? `${p} 倍して ${sumT([cf(a, EE), cs0(b)])}` : ''].filter(s => s),
            verify: ([A, B]) => nr(A.toNumber() * Math.E + B.toNumber(), simp(x => p * Math.log(x) ** 2, 1, Math.E, 2000), 1e-7) });
      }
      const n = ri(1, 3), n1 = n + 1, a = F_(p * n, n1 * n1), b = F_(p, n1 * n1);
      return ABmulti(`次の定積分の値を <i>a</i>${EE}<sup>${n1}</sup> + <i>b</i>（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { expr: intS('1', EE, cf(p, `${xp(n)} log ${X}`)),
          idea: 'f = log x，g′ = xⁿ として部分積分する。log e = 1，log 1 = 0。',
          hint: `∫ ${xp(n)} log ${X} <i>dx</i> = ${cf(F_(1, n1), `${xp(n1)} log ${X}`)} ${MINUS} ∫ ${cf(F_(1, n1), xp(n))} <i>dx</i>。`,
          steps: [`∫ ${xp(n)} log ${X} <i>dx</i> = ${sumT([cf(F_(1, n1), `${xp(n1)} log ${X}`), cf(F_(-1, n1 * n1), xp(n1))])} + <i>C</i>`, `上端・下端を代入：${fracHTML(`${EE}<sup>${n1}</sup>`, n1)} ${MINUS} ${fracHTML(`${EE}<sup>${n1}</sup>`, n1 * n1)} + ${fracHTML('1', n1 * n1)}`, `${p > 1 ? p + ' 倍して ' : ''}${sumT([cf(a, `${EE}<sup>${n1}</sup>`), cs0(b)])}`],
          verify: ([A, B]) => nr(A.toNumber() * Math.exp(n1) + B.toNumber(), simp(x => p * x ** n * Math.log(x), 1, Math.E, 2000), 1e-7) });
    },
    () => {   // ∫ (px + q) sin x，cos x dx → aπ + b
      const t = ri(0, 2), p = nz(-4, 4), q = ri(-3, 3), lin = q ? `(${pl([p, q])})` : kv(p);
      const [fnm, hiH, hv, a, b, gH] = t === 0 ? [`cos ${X}`, 'π/2', Math.PI / 2, F_(p, 2), F_(q - p), `sin ${X}`]
        : t === 1 ? [`sin ${X}`, 'π', Math.PI, F_(p), F_(2 * q), `${MINUS}cos ${X}`] : [`sin 2${X}`, 'π/2', Math.PI / 2, F_(p, 4), F_(q), `${MINUS}${fracHTML('1', 2)}cos 2${X}`];
      const fx = t === 0 ? Math.cos : t === 1 ? Math.sin : (x => Math.sin(2 * x));
      return ABmulti(`次の定積分の値を <i>a</i>π + <i>b</i>（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { expr: intS('0', hiH, `${lin} ${fnm}`),
          idea: 'f = (1次式)，g′ = 三角関数として部分積分。[f g]ₐᵇ に上端の π が残る。',
          hint: `<i>f</i> = ${q ? pl([p, q]) : kv(p)}，<i>g</i>′ = ${fnm} とすると <i>g</i> = ${gH}。`,
          steps: [`= [${q ? `(${pl([p, q])})` : kv(p)}${t === 0 ? ` sin ${X}` : t === 1 ? `(${MINUS}cos ${X})` : `(${MINUS}${fracHTML('1', 2)}cos 2${X})`}]${limH('0', hiH)} ${MINUS} ${intS('0', hiH, `${nstr(p)}${t === 0 ? ` sin ${X}` : t === 1 ? `(${MINUS}cos ${X})` : `(${MINUS}${fracHTML('1', 2)}cos 2${X})`}`)}`, `= ${sumT([symC(a, 'π'), cs0(b)])}`],
          verify: ([A, B]) => nr(A.toNumber() * Math.PI + B.toNumber(), simp(x => (p * x + q) * fx(x), 0, hv, 2000), 1e-7) });
    });

  // 【発展】ウォリスの積分 Iₙ = ∫₀^{π/2} sinⁿx dx
  const wallis = n => { let r = F_(1); for (let k = n; k >= 2; k -= 2) r = r.mul(F_(k - 1, k)); return n % 2 === 0 ? r.mul(F_(1, 2)) : r; };   // 偶数なら π の係数
  const wallisChain = n => { const fs = []; for (let k = n; k >= 2; k -= 2) fs.push(fracHTML(k - 1, k)); return fs.join(' × ') + (n % 2 === 0 ? ` × ${fracHTML('π', 2)}` : ' × 1'); };
  const IN = n => `<i>I</i><sub>${n}</sub>`;
  genP('T5-7-X1',
    () => {   // n が偶数 → kπ
      const n = pick([2, 4, 4, 6, 6]), cos = Math.random() < 0.4, fnm = cos ? 'cos' : 'sin', ans = wallis(n);
      return qNum('次の定積分を求めなさい。', ans,
        { post: 'π', expr: intS('0', 'π/2', `${fnm}<sup>${n}</sup> ${X}`),
          idea: `<i>I</i><sub>n</sub> = ∫₀^{π/2} sinⁿx dx は、部分積分から <i>I</i><sub>n</sub> = (n − 1)/n × <i>I</i><sub>n−2</sub> が成り立つ。<i>I</i><sub>0</sub> = π/2，<i>I</i><sub>1</sub> = 1。${cos ? 'cosⁿx でも同じ値（x = π/2 − t とおくと sin になる）。' : ''}`,
          hint: `${IN(n)} = ${fracHTML(n - 1, n)} ${IN(n - 2)} を繰り返して、${IN(0)} = ${fracHTML('π', 2)} までおりよう。`,
          steps: [`${IN(n)} = ${wallisChain(n)}`, `= ${symC(ans, 'π')}`],
          verify: v => nr(v.toNumber() * Math.PI, simp(x => (cos ? Math.cos(x) : Math.sin(x)) ** n, 0, Math.PI / 2, 2000), 1e-7) });
    },
    () => {   // n が奇数 → 分数
      const n = pick([3, 5, 5, 7]), cos = Math.random() < 0.4, fnm = cos ? 'cos' : 'sin', ans = wallis(n);
      return qNum('次の定積分を求めなさい。', ans,
        { expr: intS('0', 'π/2', `${fnm}<sup>${n}</sup> ${X}`),
          idea: '漸化式 Iₙ = (n − 1)/n × Iₙ₋₂ を繰り返す。n が奇数なら最後は I₁ = ∫₀^{π/2} sin x dx = 1。',
          hint: `${IN(n)} = ${fracHTML(n - 1, n)} ${IN(n - 2)} を繰り返して、${IN(1)} = 1 までおりよう。`,
          steps: [`${IN(n)} = ${wallisChain(n)}`, `= ${fh(ans)}`],
          verify: v => nr(v.toNumber(), simp(x => (cos ? Math.cos(x) : Math.sin(x)) ** n, 0, Math.PI / 2, 2000), 1e-7) });
    },
    () => {   // ∫ sinᵐx cos²x dx = Iₘ − Iₘ₊₂ = Iₘ/(m + 2)
      const m = ri(1, 4), ev = m % 2 === 0, ans = wallis(m).mul(F_(1, m + 2)), sm = m === 1 ? `sin ${X}` : `sin<sup>${m}</sup> ${X}`;
      return qNum('次の定積分を求めなさい。', ans,
        { post: ev ? 'π' : '', expr: intS('0', 'π/2', `${sm} cos<sup>2</sup> ${X}`),
          idea: 'cos²x = 1 − sin²x として、Iₘ − Iₘ₊₂（Iₙ = ∫₀^{π/2} sinⁿx dx）に直す。Iₘ₊₂ = (m + 1)/(m + 2) × Iₘ。',
          hint: `与式 = ${IN(m)} ${MINUS} ${IN(m + 2)}，${IN(m + 2)} = ${fracHTML(m + 1, m + 2)} ${IN(m)} だよ。`,
          steps: [`与式 = ${IN(m)} ${MINUS} ${IN(m + 2)} = ${IN(m)} ${MINUS} ${fracHTML(m + 1, m + 2)} ${IN(m)} = ${fracHTML('1', m + 2)} ${IN(m)}`, `${IN(m)} = ${fh(wallis(m))}${ev ? 'π' : ''}`, `= ${fh(ans)}${ev ? 'π' : ''}`],
          verify: v => nr(v.toNumber() * (ev ? Math.PI : 1), simp(x => Math.sin(x) ** m * Math.cos(x) ** 2, 0, Math.PI / 2, 2000), 1e-7) });
    },
    () => {   // 漸化式の係数
      const n = ri(3, 9), ans = F_(n - 1, n);
      return qNum(`${IN('<i>n</i>')} = ${intS('0', 'π/2', `sin<sup><i>n</i></sup> ${X}`)} とする。${IN(n)} = <i>k</i> ${IN(n - 2)} となる定数 <i>k</i> の値を求めなさい。`, ans,
        { idea: 'sinⁿx = sinⁿ⁻¹x × sin x として部分積分すると、Iₙ = (n − 1)(Iₙ₋₂ − Iₙ) となり、Iₙ = (n − 1)/n × Iₙ₋₂。',
          hint: `sin<sup>${n}</sup> ${X} = sin<sup>${n - 1}</sup> ${X} × sin ${X} として、<i>g</i>′ = sin ${X} で部分積分しよう。cos<sup>2</sup> ${X} = 1 ${MINUS} sin<sup>2</sup> ${X} を使うよ。`,
          steps: [`${IN(n)} = [${MINUS}sin<sup>${n - 1}</sup> ${X} cos ${X}]${limH('0', 'π/2')} + ${n - 1}${intS('0', 'π/2', `sin<sup>${n - 2}</sup> ${X} cos<sup>2</sup> ${X}`)}`, `= ${n - 1}(${IN(n - 2)} ${MINUS} ${IN(n)})`, `${n}${IN(n)} = ${n - 1}${IN(n - 2)} より <i>k</i> = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), simp(x => Math.sin(x) ** n, 0, Math.PI / 2, 2000) / simp(x => Math.sin(x) ** (n - 2), 0, Math.PI / 2, 2000), 1e-7) });
    });

  genP('T5-7-8',
    () => {   // d/dx ∫ₐˣ f(t) dt，∫ₓ^{xᵐ} log t dt
      if (Math.random() < 0.5) {
        const [c, k, s] = pick([[1, 3, 2], [2, 5, 3], [1, 8, 3], [3, 7, 4], [4, 9, 5], [3, 16, 5], [2, 12, 4], [1, 15, 4], [4, 20, 6], [5, 11, 6]]), a = ri(0, 2), g = t => Math.sqrt(t * t + k);
        return qNum(`関数 <i>G</i>(${X}) = ${intS(String(a), X, `√(<i>t</i><sup>2</sup> + ${k})`, 't')} について、<i>G</i>′(${c}) の値を求めなさい。`, F_(s),
          { idea: 'd/dx ∫ₐˣ f(t) dt = f(x)（a は定数）。積分を計算しなくても微分できる。', hint: `<i>G</i>′(${X}) = √(${X}<sup>2</sup> + ${k}) だよ。`,
            steps: [`<i>G</i>′(${X}) = √(${X}<sup>2</sup> + ${k})`, `<i>G</i>′(${c}) = √${c * c + k} = ${s}`],
            verify: v => nr(v.toNumber(), dnum(x => simp(g, a, x, 400), c), 1e-6) });
      }
      const m = pick([2, 2, 3]), k = pick([1, 1, 2, 3]), a = F_(k * m * m), b = F_(-k);
      const G = x => simp(t => k * Math.log(t), x, x ** m, 400), up = `${X}<sup>${m}</sup>`;
      return ABmulti(`関数 <i>G</i>(${X}) = ${intS(X, up, cf(k, `log <i>t</i>`), 't')}（${X} &gt; 0）を微分すると、<i>G</i>′(${X}) = (<i>a</i>${xp(m - 1)} + <i>b</i>) log ${X} となる。定数 <i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { idea: 'd/dx ∫_{h(x)}^{g(x)} f(t) dt = f(g(x)) g′(x) − f(h(x)) h′(x)。F′ = f となる F を使って G(x) = F(g(x)) − F(h(x)) と考える。',
          hint: `<i>G</i>′(${X}) = ${cf(k, `log ${up}`)} × (${up})′ ${MINUS} ${cf(k, `log ${X}`)} × (${X})′。log ${up} = ${m} log ${X}。`,
          steps: [`<i>G</i>′(${X}) = ${cf(k, `log ${up}`)} × ${m}${xp(m - 1)} ${MINUS} ${cf(k, `log ${X}`)}`, `= (${sumT([cf(a, xp(m - 1)), cs0(b)])}) log ${X}`],
          verify: ([A, B]) => [1.7, 2.6].every(x => nr(dnum(G, x), (A.toNumber() * x ** (m - 1) + B.toNumber()) * Math.log(x), 1e-6)) });
    },
    () => {   // ∫ₐˣ f(t) dt = g(x) を満たす f と定数 a
      if (Math.random() < 0.5) {
        const k = pick([2, 4, 6]), s = ri(1, 4), m = k * s, c = ri(1, 4), aV = F_(s * s), fv = F_(k, 2 * c);
        const g = x => k * Math.sqrt(x) - m;
        return qMulti(`${X} &gt; 0 で定義された関数 <i>f</i>(${X}) と定数 <i>a</i> が、等式 ${intS('<i>a</i>', X, '<i>f</i>(<i>t</i>)', 't')} = ${k}√${X} ${MINUS} ${m} を満たす。<i>a</i> の値と <i>f</i>(${c * c}) の値を求めなさい。`,
          [{ label: '<i>a</i>', answer: aV }, { label: `<i>f</i>(${c * c})`, answer: fv }],
          { idea: '両辺を x で微分すると f(x) が分かる。x = a を代入すると左辺は 0 になるので、a が分かる。',
            hint: `両辺を ${X} で微分すると <i>f</i>(${X}) = ${fracHTML(k / 2, `√${X}`)}。${X} = <i>a</i> を代入すると 0 = ${k}√<i>a</i> ${MINUS} ${m}。`,
            steps: [`微分して <i>f</i>(${X}) = ${fracHTML(k / 2, `√${X}`)}，<i>f</i>(${c * c}) = ${fracHTML(k / 2, `√${c * c}`)} = ${fh(fv)}`, `${X} = <i>a</i> を代入：${k}√<i>a</i> = ${m} → √<i>a</i> = ${s} → <i>a</i> = ${s * s}`],
            verify: ([A, V]) => A.toNumber() > 0 && Math.abs(g(A.toNumber())) < 1e-9 && nr(V.toNumber(), dnum(g, c * c), 1e-6) });
      }
      const k = nz(-3, 3), sinF = Math.random() < 0.5, ri3 = ri(0, 2), rH = ['1', '√2', '√3'][ri3], rv = [1, Math.SQRT2, S3][ri3];
      // 2k sin x − k r = 0 → sin a = r/2 → a = π/6, π/4, π/3 ／ cos なら π/3, π/4, π/6
      const aV = sinF ? [F_(1, 6), F_(1, 4), F_(1, 3)][ri3] : [F_(1, 3), F_(1, 4), F_(1, 6)][ri3];
      const g = x => 2 * k * (sinF ? Math.sin(x) : Math.cos(x)) - k * rv, at = sinF ? F_(1, 3) : F_(1, 6), fv = F_(sinF ? k : -k);
      const gH = `${cf(2 * k, `${sinF ? 'sin' : 'cos'} ${X}`)} ${k > 0 ? MINUS : '+'} ${rH === '1' ? Math.abs(k) : (Math.abs(k) === 1 ? '' : Math.abs(k)) + rH}`;
      return qMulti(`関数 <i>f</i>(${X}) と定数 <i>a</i>（0 ≦ <i>a</i> ≦ ${fracHTML('π', 2)}）が、等式 ${intS('<i>a</i>', X, '<i>f</i>(<i>t</i>)', 't')} = ${gH} を満たす。<i>a</i> の値と <i>f</i>(${piT(at)}) の値を求めなさい。`,
        [{ label: '<i>a</i>', answer: aV, post: 'π' }, { label: `<i>f</i>(${piT(at)})`, answer: fv }],
        { idea: '両辺を x で微分すると f(x) が分かる。x = a を代入すると左辺は 0 になるので、三角方程式から a が分かる。',
          hint: `微分すると <i>f</i>(${X}) = ${cf(sinF ? 2 * k : -2 * k, `${sinF ? 'cos' : 'sin'} ${X}`)}。${X} = <i>a</i> を代入すると ${sinF ? 'sin' : 'cos'} <i>a</i> = ${fracHTML(rH, 2)}。`,
          steps: [`<i>f</i>(${X}) = ${cf(sinF ? 2 * k : -2 * k, `${sinF ? 'cos' : 'sin'} ${X}`)}，<i>f</i>(${piT(at)}) = ${fh(fv)}`, `${sinF ? 'sin' : 'cos'} <i>a</i> = ${fracHTML(rH, 2)}，0 ≦ <i>a</i> ≦ ${fracHTML('π', 2)} → <i>a</i> = ${piT(aV)}`],
          verify: ([A, V]) => { const av = A.toNumber() * Math.PI; return av >= -1e-12 && av <= Math.PI / 2 + 1e-12 && Math.abs(g(av)) < 1e-9 && nr(V.toNumber(), dnum(g, at.toNumber() * Math.PI), 1e-6); } });
    },
    () => {   // f(x) = (式) + k∫₀¹ f(t) dt
      if (Math.random() < 0.55) {
        const p = nz(-4, 4), q = ri(-4, 4), k = pick([2, 3, -1, -2, -3]), c = ri(-2, 3);
        if (p + 2 * q === 0) return null;
        const A = F_(p, 2).add(F_(q)).div(F_(1 - k)), ans = F_(p * c + q).add(A.mul(F_(k)));
        return qNum(`関数 <i>f</i>(${X}) が、等式 <i>f</i>(${X}) = ${sumT([cf(p, X), cs0(q)])} ${k < 0 ? MINUS : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${intS('0', '1', '<i>f</i>(<i>t</i>)', 't')} を満たすとき、<i>f</i>(${nstr(c)}) の値を求めなさい。`, ans,
          { idea: '∫₀¹ f(t) dt は定数なので A とおく。f(x) = (式) + kA を A の式に代入して、A の方程式を解く。',
            hint: `${intS('0', '1', '<i>f</i>(<i>t</i>)', 't')} = <i>A</i> とおくと <i>f</i>(${X}) = ${sumT([cf(p, X), cs0(q), cf(k, '<i>A</i>')])}。これを 0 から 1 まで積分すると <i>A</i> になるよ。`,
            steps: [`<i>A</i> = ${intS('0', '1', `(${sumT([cf(p, '<i>t</i>'), cs0(q), cf(k, '<i>A</i>')])})`, 't')} = ${sumT([cs0(F_(p, 2).add(F_(q))), cf(k, '<i>A</i>')])}`, `<i>A</i> = ${fh(A)}`, `<i>f</i>(${nstr(c)}) = ${fh(ans)}`],
            verify: v => { const kA = v.toNumber() - p * c - q; return nr(simp(x => p * x + q + kA, 0, 1) * k, kA, 1e-7); } });
      }
      const k = pick([2, 3, -1, -2, 1 / 2]), K = k === 0.5 ? F_(1, 2) : F_(k), a = F_(1).div(F_(1).sub(K)), b = a.neg();
      return ABmulti(`関数 <i>f</i>(${X}) が、等式 <i>f</i>(${X}) = ${eX(X)} ${K.isNeg() ? MINUS : '+'} ${cf(K.abs(), intS('0', '1', '<i>f</i>(<i>t</i>)', 't'))} を満たす。${intS('0', '1', '<i>f</i>(<i>t</i>)', 't')} の値を <i>a</i>${EE} + <i>b</i>（<i>a</i>，<i>b</i> は有理数）の形で表すとき、<i>a</i>，<i>b</i> を求めなさい。`, a, b,
        { idea: '∫₀¹ f(t) dt は定数なので A とおく。f(x) = eˣ + kA を 0 から 1 まで積分すると A の方程式になる。',
          hint: `<i>A</i> = ${intS('0', '1', '<i>f</i>(<i>t</i>)', 't')} とおくと <i>A</i> = ${intS('0', '1', `(${sumT([eX('<i>t</i>'), cf(K, '<i>A</i>')])})`, 't')}。`,
          steps: [`<i>A</i> = ${sumT([`(${EE} ${MINUS} 1)`, cf(K, '<i>A</i>')])}`, `${cf(F_(1).sub(K), '<i>A</i>')} = ${EE} ${MINUS} 1`, `<i>A</i> = ${sumT([cf(a, EE), cs0(b)])}`],
          verify: ([A, B]) => { const Av = A.toNumber() * Math.E + B.toNumber(); return nr(Av, simp(x => Math.exp(x) + K.toNumber() * Av, 0, 1, 2000), 1e-7); } });
    });

  /** 区分求積の長方形の図（右端の高さ、j = 1〜m） */
  const rectFig = (f, m, aria) => plotFig({ x0: 0, x1: 1.12, curves: [{ f }], fills: Array.from({ length: m }, (_, j) => ({ lo: () => 0, hi: () => f((j + 1) / m), a: j / m, b: (j + 1) / m })), aria });
  genP('T5-7-9',
    () => {   // lim (1/n^{p+1}) Σ (n + mk)^p
      const m = pick([0, 1, 1, 2]), p = ri(1, 3), ans = m === 0 ? F_(1, p + 1) : F_((1 + m) ** (p + 1) - 1, m * (p + 1));
      const body = m === 0 ? (p > 1 ? `${KK}<sup>${p}</sup>` : KK) : `(${NN} + ${kv(m, KK)})${p > 1 ? `<sup>${p}</sup>` : ''}`, fH = m === 0 ? xp(p) : `(1 + ${kv(m)})${p > 1 ? `<sup>${p}</sup>` : ''}`;
      const ff = x => m === 0 ? x ** p : (1 + m * x) ** p;
      return qNum('次の極限値を求めなさい。', ans,
        { expr: `${LIMN}${fracHTML('1', `${NN}<sup>${p + 1}</sup>`)} ${SIGK()}${body}`, fig: rectFig(ff, 6, '区分求積の長方形の図'),
          idea: 'lim (1/n) Σ f(k/n) = ∫₀¹ f(x) dx（区分求積法）。和の中を k/n の式にして、前に 1/n を1つ残す。',
          hint: `${fracHTML('1', `${NN}<sup>${p + 1}</sup>`)} ${SIGK()}${body} = ${fracHTML('1', NN)} ${SIGK()}${m === 0 ? `(${fracHTML(KK, NN)})<sup>${p}</sup>` : `(1 + ${m === 1 ? '' : m}${fracHTML(KK, NN)})${p > 1 ? `<sup>${p}</sup>` : ''}`} と変形しよう。`,
          steps: [`= ${LIMN}${fracHTML('1', NN)} ${SIGK()}${m === 0 ? `(${fracHTML(KK, NN)})<sup>${p}</sup>` : `(1 + ${m === 1 ? '' : m}${fracHTML(KK, NN)})${p > 1 ? `<sup>${p}</sup>` : ''}`}`, `= ${intS('0', '1', fH)}`, `= ${fh(ans)}`],
          verify: v => nr(v.toNumber(), limSum((k, n) => (m === 0 ? k : n + m * k) ** p / n ** (p + 1)), 1e-6) });
    },
    () => {   // 答えが log
      const t = ri(0, 2);
      let expr, ans, term, mm = 1, fH, step1, Fh;
      if (t === 0) { const m = ri(1, 5); ans = F_(1 + m); expr = `${SIGK()}${fracHTML(m, `${NN} + ${kv(m, KK)}`)}`; term = (k, n) => m / (n + m * k); Fh = `log(1 + ${kv(m)})`; fH = fracHTML(m, `1 + ${kv(m)}`); step1 = `${fracHTML('1', NN)} ${SIGK()}${fracHTML(m, `1 + ${m === 1 ? '' : m}${fracHTML(KK, NN)}`)}`; }
      else if (t === 1) { const m = ri(2, 4); mm = m; ans = F_(1 + m); expr = `${SIGK(`${m}${NN}`)}${fracHTML('1', `${NN} + ${KK}`)}`; term = (k, n) => 1 / (n + k); Fh = `log(1 + ${X})`; fH = fracHTML('1', `1 + ${X}`); step1 = `${fracHTML('1', NN)} ${SIGK(`${m}${NN}`)}${fracHTML('1', `1 + ${fracHTML(KK, NN)}`)}`; }
      else { const m = ri(1, 3); mm = m; ans = F_(1 + m * m); expr = `${SIGK(m === 1 ? NN : `${m}${NN}`)}${fracHTML(`2${KK}`, `${NN}<sup>2</sup> + ${KK}<sup>2</sup>`)}`; term = (k, n) => 2 * k / (n * n + k * k); Fh = `log(1 + ${X}<sup>2</sup>)`; fH = fracHTML(`2${X}`, `1 + ${X}<sup>2</sup>`); step1 = `${fracHTML('1', NN)} ${SIGK(m === 1 ? NN : `${m}${NN}`)}${fracHTML(`2 · ${fracHTML(KK, NN)}`, `1 + (${fracHTML(KK, NN)})<sup>2</sup>`)}`; }
      const top = t === 0 ? 1 : mm;
      return qNum('次の極限値を求めなさい。', ans,
        { pre: 'log', expr: `${LIMN}${expr}`,
          idea: `区分求積法：lim (1/n) Σ f(k/n) = ∫₀¹ f(x) dx。${t === 0 ? '' : 'k が 1 〜 mn まで動くと、k/n は 0 〜 m の区間を分けた点になるので ∫₀ᵐ。'}`,
          hint: `分母・分子を ${NN}${t === 2 ? '<sup>2</sup>' : ''} で割って、${fracHTML('1', NN)} × (${fracHTML(KK, NN)} の式) の形にしよう。`,
          steps: [`= ${LIMN}${step1}`, `= ${intS('0', String(top), fH)}`, `= [${Fh}]${limH('0', String(top))} = log ${ans.n}`],
          verify: v => v.toNumber() > 0 && nr(Math.log(v.toNumber()), limSum(term, top), 1e-6) });
    },
    () => {   // 答えが π
      const m = ri(1, 6), t = Math.random() < 0.55 ? 0 : 1;
      const expr = t === 0 ? `${SIGK()}${fracHTML(kv(m, NN), `${NN}<sup>2</sup> + ${KK}<sup>2</sup>`)}` : `${SIGK()}${fracHTML(m, `√(4${NN}<sup>2</sup> ${MINUS} ${KK}<sup>2</sup>)`)}`;
      const term = t === 0 ? (k, n) => m * n / (n * n + k * k) : (k, n) => m / Math.sqrt(4 * n * n - k * k);
      const ans = F_(m, t === 0 ? 4 : 6), fH = t === 0 ? fracHTML(m, `1 + ${X}<sup>2</sup>`) : fracHTML(m, `√(4 ${MINUS} ${X}<sup>2</sup>)`);
      return qNum('次の極限値を求めなさい。', ans,
        { post: 'π', expr: `${LIMN}${expr}`,
          idea: '区分求積法で定積分に直す。1/(1 + x²) は x = tan θ、1/√(4 − x²) は x = 2 sin θ とおいて積分する。',
          hint: t === 0 ? `分母・分子を ${NN}<sup>2</sup> で割ると ${fracHTML('1', NN)} × ${fracHTML(m, `1 + (${fracHTML(KK, NN)})<sup>2</sup>`)}。` : `√ の中を ${NN}<sup>2</sup> でくくると ${fracHTML('1', NN)} × ${fracHTML(m, `√(4 ${MINUS} (${fracHTML(KK, NN)})<sup>2</sup>)`)}。`,
          steps: [`= ${intS('0', '1', fH)}`, t === 0 ? `${X} = tan θ とおくと = ${intS('0', 'π/4', String(m), 'θ')}` : `${X} = 2 sin θ とおくと = ${intS('0', 'π/6', String(m), 'θ')}`, `= ${symC(ans, 'π')}`],
          verify: v => nr(v.toNumber() * Math.PI, limSum(term), 1e-6) });
    });

  genP('T5-7-10',
    () => {   // 定積分の大小
      const G = pick([
        { h: b => eX(b), f: t => Math.exp(t), inc: true, nm: `${EE}<sup><i>t</i></sup>` },
        { h: b => `√(1 + ${b})`, f: t => Math.sqrt(1 + t), inc: true, nm: '√(1 + <i>t</i>)' },
        { h: b => fracHTML('1', `1 + ${b}`), f: t => 1 / (1 + t), inc: false, nm: `${fracHTML('1', '1 + <i>t</i>')}` }]);
      const es = shuffle([1, 2, 3, 4]).slice(0, 3), names = ['A', 'B', 'C'];
      const vals = es.map(e => simp(x => G.f(x ** e), 0, 1, 2000));
      const defs = names.map((nm, i) => `<i>${nm}</i> = ${intS('0', '1', G.h(xp(es[i])))}`).join('，');
      const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      const pOpt = pm => ({ html: pm.map(i => `<i>${names[i]}</i>`).join(' &lt; '), key: 'O' + pm.join(''), pm });
      const ok = o => vals[o.pm[0]] < vals[o.pm[1]] && vals[o.pm[1]] < vals[o.pm[2]];
      const right = pOpt(perms.find(pm => ok({ pm })));
      const order = es.map((e, i) => [e, i]).sort((u, v) => v[0] - u[0]).map(u => xp(u[0])).join(' ≦ ');
      return qChoice(`3つの定積分 ${defs} の大小を正しく表しているものを選びなさい。`, right, shuffle(perms.map(pOpt).filter(o => !ok(o))),
        { verifyOpt: ok,
          idea: 'a ≦ x ≦ b でつねに f(x) ≦ g(x)（等号はいつもではない）なら ∫ₐᵇ f(x) dx < ∫ₐᵇ g(x) dx。0 ≦ x ≦ 1 では次数が高いほど xⁿ は小さい。',
          hint: `0 ≦ ${X} ≦ 1 では ${order}。${G.nm} は <i>t</i> が大きいほど${G.inc ? '大きく' : '小さく'}なるよ。`,
          steps: [`0 ≦ ${X} ≦ 1 で ${order}`, `${G.nm} は${G.inc ? '増加' : '減少'}関数なので、被積分関数の大小が分かる`, `${right.html}`] });
    },
    () => {   // 定積分の値の範囲
      const t = ri(0, 3), n = ri(2, 4), I0 = '<i>I</i>';
      const iv = (lo, hi, loH, hiH) => ({ html: `${loH} &lt; ${I0} &lt; ${hiH}`, key: 'R' + loH + hiH, lo, hi });
      const h2 = fracHTML('1', 2), h32 = fracHTML('3', 2);
      let body, f, opts, why;
      if (t === 0) { body = fracHTML('1', `1 + ${xp(n)}`); f = x => 1 / (1 + x ** n); opts = [iv(0, 0.5, '0', h2), iv(0.5, L2, h2, 'log 2'), iv(L2, 1, 'log 2', '1'), iv(1, 1.5, '1', h32)]; why = `0 ≦ ${X} ≦ 1 では ${xp(n)} ≦ ${X} なので ${fracHTML('1', `1 + ${X}`)} ≦ ${body} ≦ 1`; }
      else if (t === 1) { body = eX(xp(n)); f = x => Math.exp(x ** n); opts = [iv(0.5, 1, h2, '1'), iv(1, Math.E - 1, '1', `${EE} ${MINUS} 1`), iv(Math.E - 1, 2, `${EE} ${MINUS} 1`, '2'), iv(2, Math.E, '2', EE)]; why = `0 ≦ ${X} ≦ 1 では 0 ≦ ${xp(n)} ≦ ${X} なので 1 ≦ ${body} ≦ ${eX(X)}`; }
      else if (t === 2) { body = eX(`${MINUS}${xp(n)}`); f = x => Math.exp(-(x ** n)); const c = 1 - 1 / Math.E, cH = `1 ${MINUS} ${fracHTML('1', EE)}`; opts = [iv(0, 0.5, '0', h2), iv(0.5, c, h2, cH), iv(c, 1, cH, '1'), iv(1, 1.5, '1', h32)]; why = `0 ≦ ${X} ≦ 1 では ${xp(n)} ≦ ${X} なので ${eX(`${MINUS}${X}`)} ≦ ${body} ≦ 1`; }
      else { const m = ri(2, 6); body = fracHTML(xp(m), `1 + ${X}`); f = x => x ** m / (1 + x); const u = 1 / (m + 1); const U = k => fh(F_(k, 4 * (m + 1))); opts = [iv(u / 4, u / 2, U(1), U(2)), iv(u / 2, u, U(2), U(4)), iv(u, 2 * u, U(4), U(8)), iv(2 * u, 3 * u, U(8), U(12))]; why = `0 ≦ ${X} ≦ 1 では ${h2} ≦ ${fracHTML('1', `1 + ${X}`)} ≦ 1 なので ${fracHTML(xp(m), 2)} ≦ ${body} ≦ ${xp(m)}`; }
      const I = simp(f, 0, 1, 2000), okv = o => o.lo < I && I < o.hi, right = opts.find(okv);
      return qChoice(`${I0} = ${intS('0', '1', body)} とする。${I0} の値の範囲として正しいものを選びなさい。`, right, shuffle(opts.filter(o => o !== right)),
        { verifyOpt: okv,
          idea: '積分できない関数でも、0 ≦ x ≦ 1 で g(x) ≦ f(x) ≦ h(x) となる積分しやすい関数で挟むと、定積分の値の範囲が分かる。',
          hint: `${why}（等号はつねには成り立たない）。両側を 0 から 1 まで積分しよう。`,
          steps: [why, `両側を積分すると ${right.html}`] });
    });

  genP('T5-7-X2',
    () => {   // 和を定積分で挟む（不等式の4択）
      const fam = ri(0, 2), S = '<i>S</i><sub><i>n</i></sub>', N = 160, sums = [0];
      const term = fam === 0 ? (k => 1 / k) : fam === 1 ? (k => 1 / Math.sqrt(k)) : (k => 1 / (k * k));
      for (let k = 1; k <= N; k++) sums.push(sums[k - 1] + term(k));
      const pts = Array.from({ length: N - 1 }, (_, i) => i + 2), lg = Math.log, sq = Math.sqrt;
      const io = (html, pred) => ivOpt(`${S} ${html}`, pred);
      let fH, trues, wrongs, fig;
      if (fam === 0) {
        fH = fracHTML('1', KK);
        trues = [io(`&lt; 1 + log ${NN}`, n => sums[n] < 1 + lg(n)), io(`&gt; log(${NN} + 1)`, n => sums[n] > lg(n + 1))];
        wrongs = [io(`&gt; 1 + log ${NN}`, n => sums[n] > 1 + lg(n)), io(`&lt; log(${NN} + 1)`, n => sums[n] < lg(n + 1)), io(`&lt; log ${NN}`, n => sums[n] < lg(n)), io(`&gt; 2 + log ${NN}`, n => sums[n] > 2 + lg(n))];
      } else if (fam === 1) {
        fH = fracHTML('1', `√${KK}`);
        trues = [io(`&lt; 2√${NN} ${MINUS} 1`, n => sums[n] < 2 * sq(n) - 1), io(`&gt; 2√(${NN} + 1) ${MINUS} 2`, n => sums[n] > 2 * sq(n + 1) - 2)];
        wrongs = [io(`&gt; 2√${NN} ${MINUS} 1`, n => sums[n] > 2 * sq(n) - 1), io(`&lt; 2√(${NN} + 1) ${MINUS} 2`, n => sums[n] < 2 * sq(n + 1) - 2), io(`&lt; 2√${NN} ${MINUS} 2`, n => sums[n] < 2 * sq(n) - 2), io(`&gt; 2√${NN}`, n => sums[n] > 2 * sq(n))];
      } else {
        fH = fracHTML('1', `${KK}<sup>2</sup>`);
        trues = [io(`&lt; 2 ${MINUS} ${fracHTML('1', NN)}`, n => sums[n] < 2 - 1 / n), io(`&gt; ${fracHTML('3', 2)} ${MINUS} ${fracHTML('1', `${NN} + 1`)}`, n => sums[n] > 1.5 - 1 / (n + 1))];
        wrongs = [io(`&gt; 2 ${MINUS} ${fracHTML('1', NN)}`, n => sums[n] > 2 - 1 / n), io(`&lt; ${fracHTML('3', 2)} ${MINUS} ${fracHTML('1', `${NN} + 1`)}`, n => sums[n] < 1.5 - 1 / (n + 1)), io(`&lt; ${fracHTML('3', 2)}`, n => sums[n] < 1.5), io(`&lt; 1 + ${fracHTML('1', NN)}`, n => sums[n] < 1 + 1 / n)];
      }
      const ti = ri(0, 1), right = trues[ti], fx = fam === 0 ? (x => 1 / x) : fam === 1 ? (x => 1 / Math.sqrt(x)) : (x => 1 / (x * x));
      fig = plotFig({ x0: fam === 2 ? 0.75 : 0.6, x1: 6.4, curves: [{ f: fx }], fills: Array.from({ length: 5 }, (_, j) => ti === 0 ? { lo: () => 0, hi: () => fx(j + 2), a: j + 1, b: j + 2 } : { lo: () => 0, hi: () => fx(j + 1), a: j + 1, b: j + 2 }), aria: '曲線と長方形で和と定積分を比べる図' });
      const fN = fam === 0 ? fracHTML('1', X) : fam === 1 ? fracHTML('1', `√${X}`) : fracHTML('1', `${X}<sup>2</sup>`);
      return chooseIv(`${S} = ${SIGK()}${fH} とする。次の不等式のうち、2 以上のすべての自然数 ${NN} で成り立つものを選びなさい。`, right, wrongs, () => true, pts,
        { fig, idea: '曲線 y = f(x) が減少するとき、幅 1 の長方形の面積 f(k) と ∫ f(x) dx を比べる：∫ₖ^{k+1} f(x) dx < f(k) < ∫ₖ₋₁ᵏ f(x) dx。これを k について足す。',
          hint: ti === 0 ? `図のように、${X} = <i>k</i> − 1 〜 <i>k</i> の長方形（高さ ${fH}）は曲線 <i>y</i> = ${fN} の下にある。<i>k</i> = 2 〜 ${NN} で足して、1 項目を別にしよう。` : `図のように、${X} = <i>k</i> 〜 <i>k</i> + 1 の長方形（高さ ${fH}）は曲線 <i>y</i> = ${fN} の上にはみ出す。<i>k</i> = 1 〜 ${NN} で足そう。`,
          steps: ti === 0 ? [`${fH} &lt; ${intS('<i>k</i>−1', KK, fN)}（<i>k</i> ≧ 2）`, `${S} &lt; 1 + ${intS('1', NN, fN)}`, `よって ${right.html}`] : [`${fH} &gt; ${intS(KK, '<i>k</i>+1', fN)}`, `${S} &gt; ${intS('1', `${NN}+1`, fN)}`, `よって ${right.html}`] });
    },
    () => {   // Σ 1/√k の整数部分
      const m = ri(5, 30), N = Math.random() < 0.5 ? m * m : m * m + m;
      const lo = 2 * Math.sqrt(N + 1) - 2, hi = 2 * Math.sqrt(N) - 1;
      if (Math.floor(lo) !== Math.floor(hi - 1e-9)) return null;
      const tr2 = v => (Math.floor(v * 100) / 100).toFixed(2), ans = F_(Math.floor(lo)), S = `${SIGK(String(N))}${fracHTML('1', `√${KK}`)}`;
      return qNum(`定積分を利用して、${S} の整数部分を求めなさい。`, ans,
        { idea: 'y = 1/√x は減少するので、∫ₖ^{k+1} dx/√x < 1/√k < ∫ₖ₋₁ᵏ dx/√x。足し合わせて和を2つの定積分で挟む。',
          hint: `2√(${N} + 1) ${MINUS} 2 &lt; ${S} &lt; 2√${N} ${MINUS} 1 がいえる。両端の値を見積もろう。`,
          steps: [`${S} &gt; ${intS('1', String(N + 1), fracHTML('1', `√${X}`))} = 2√${N + 1} ${MINUS} 2`, `${S} &lt; 1 + ${intS('1', String(N), fracHTML('1', `√${X}`))} = 2√${N} ${MINUS} 1`, `${tr2(lo)}… &lt; ${S} &lt; ${Number.isInteger(hi) ? hi : tr2(hi) + '…'} より 整数部分は ${ans.n}`],
          verify: v => { let s = 0; for (let k = 1; k <= N; k++) s += 1 / Math.sqrt(k); return v.isInt() && v.n === Math.floor(s); } });
    });
}

// ======== 体系数学5 第8章 積分法の応用（面積／体積／【発展】y 軸のまわりの回転体／曲線の長さ／速度と道のり／微分方程式／微分方程式の解） ========
//  自分で決めたこと：
//  ・T5-8-X1【発展】は「y 軸のまわりの回転体の体積」（バウムクーヘン型 V = 2π∫x f(x) dx と、y で積分する円板の方法）。
//  ・e・log・√ を含む答えは「a e + b」「(a e² + b)π」「a log 2 + b」「a√2 + b」「aπ² + bπ」などの形の空らん（a, b は有理数）、
//    π だけ・π² だけ・√2 だけ・e だけのときは係数を入れる（post）。
//  ・検算：面積・体積は simp（数値積分）、曲線の長さ・平面上の道のりは折れ線の長さ（細かく分けてリチャードソン補外）、
//    微分方程式は数値微分で式を満たすか・ルンゲ＝クッタ法（rk4）で初期値から数で解いた値と比べる。
//  ・T5-8-5・T5-8-6（今の学習指導要領では範囲外）は、一般解の形・式を満たす関数・C を消してできる微分方程式の4択と、
//    初期条件つきの解の値（答えが有理数になるように x = log m などを使う）、冷却・増殖・半減期の文章題。
{
const cfF = q => q.eq(F_(1)) ? '' : q.eq(F_(-1)) ? MINUS : fh(q);   // 分数の係数
const cf = k => k === 1 ? '' : k === -1 ? MINUS : nstr(k);           // 係数（1・−1 は書かない）
const ex = (k, v = X) => `${EE}<sup>${cf(k)}${v}</sup>`;              // e^{kx}
const Y = '<i>y</i>', CC = '<i>C</i>', YP = '<i>y</i>′', AA = '<i>a</i>', BB = '<i>b</i>';
const intS = (lo, hi, body, v = 'x') => `∫${limH(lo, hi)} ${body} <i>d${v}</i>`;
const brS = (body, lo, hi) => `[${body}]${limH(lo, hi)}`;
const PI2 = 'π<sup>2</sup>';
const piF = (p, q = 1) => piH(F_(p, q));
const tH = cs => pH(cs).replace(/<i>x/g, '<i>t');
const ab = (a, b) => [{ label: AA, answer: a }, { label: BB, answer: b }];
const askForm = f => `${f}（${AA}，${BB} は有理数）の形で表すとき、${AA}，${BB} の値を求めなさい。`;
const frc2 = (n, d) => fh(F_(n, d));
/** 曲線の長さ（検算用）：折れ線の長さを細かく分けて、リチャードソン補外 */
const polyLen = (fx, fy, a, b, n) => { let s = 0, px0 = fx(a), py0 = fy(a); for (let i = 1; i <= n; i++) { const t = a + (b - a) * i / n, x = fx(t), y = fy(t); s += Math.hypot(x - px0, y - py0); px0 = x; py0 = y; } return s; };
const arcLen = (fx, fy, a, b, n = 3000) => (4 * polyLen(fx, fy, a, b, 2 * n) - polyLen(fx, fy, a, b, n)) / 3;
/** 微分方程式 y′ = f(x, y) を数で解く（4次のルンゲ＝クッタ法。検算用） */
function rk4(f, x0, y0, x1, n = 2000) {
  const h = (x1 - x0) / n; let x = x0, y = y0;
  for (let i = 0; i < n; i++) { const k1 = f(x, y), k2 = f(x + h / 2, y + h * k1 / 2), k3 = f(x + h / 2, y + h * k2 / 2), k4 = f(x + h, y + h * k3); y += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; x += h; }
  return y;
}
const d2num = (f, x, h = 1e-4) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
const mpow = (m, k) => k >= 0 ? F_(m ** k) : F_(1, m ** (-k));   // m^k（k は整数）
/** x^n の HTML（n は整数。係数 c の HTML を前に） */
const xpow = (n, c = '') => n === 0 ? (c || '1') : n === 1 ? c + X : n > 0 ? `${c}${X}<sup>${n}</sup>` : fracHTML(c || '1', n === -1 ? X : `${X}<sup>${-n}</sup>`);

// ---------------- T5-8-1 面積 ----------------
gen('T5-8-1',
  () => {   // y = k eˣ + m（0 ≦ x ≦ 1）／ y = k log x（1 ≦ x ≦ eⁿ）と x 軸
    if (Math.random() < 0.5) {
      const k = ri(1, 3), m = ri(0, 3), f = x => k * Math.exp(x) + m, S = k * Math.E + m - k;
      const fe = `${cf(k)}${ex(1)}${m ? ' + ' + m : ''}`, Fe = `${cf(k)}${ex(1)}${m ? ' + ' + cf(m) + X : ''}`;
      const fig = plotFig({ x0: -0.6, x1: 1.5, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: 1 }], area: S, aria: '曲線と x 軸・y 軸・直線 x = 1 で囲まれた部分の図' });
      return qMulti(`曲線 ${Y} = ${fe} と ${X} 軸、${Y} 軸、直線 ${X} = 1 で囲まれた部分の面積を ${askForm(`${AA}${EE} + ${BB}`)}`, ab(F_(k), F_(m - k)),
        { fig, idea: 'この区間で曲線は x 軸より上にあるので、面積は ∫₀¹ y dx。eˣ の不定積分は eˣ。', hint: `${intS('0', '1', `(${fe})`)} を計算しよう。${EE}<sup>0</sup> = 1 だよ。`,
          steps: [`<i>S</i> = ${intS('0', '1', `(${fe})`)}`, `= ${brS(Fe, '0', '1')}`, `= (${lcH([[k, EE], [m, '']])}) ${MINUS} ${k} = ${lcH([[k, EE], [m - k, '']])}`],
          verify: ([a, b]) => nr(a.toNumber() * Math.E + b.toNumber(), simp(f, 0, 1)) });
    }
    const k = ri(1, 3), n = pick([2, 3]), E = Math.exp(n), f = x => k * Math.log(x), S = k * ((n - 1) * E + 1);
    const fig = plotFig({ x0: 0.25, x1: E + 0.6, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 1, b: E }], area: S, aria: '曲線と x 軸・直線 x = eⁿ で囲まれた部分の図' });
    const en = `${EE}<sup>${n}</sup>`;
    return qMulti(`曲線 ${Y} = ${cf(k)}log ${X} と ${X} 軸、直線 ${X} = ${en} で囲まれた部分の面積を ${askForm(`${AA}${en} + ${BB}`)}`, ab(F_(k * (n - 1)), F_(k)),
      { fig, idea: 'log x は x = 1 で 0、1 < x で正。面積は ∫₁^(eⁿ) y dx。∫log x dx = x log x − x（部分積分）。', hint: `${X} 軸との交点は ${X} = 1。∫log ${X} <i>dx</i> = ${X} log ${X} ${MINUS} ${X} + ${CC} を使おう。`,
        steps: [`<i>S</i> = ${intS('1', en, `${cf(k)}log ${X}`)}`, `= ${cf(k)}${brS(`${X} log ${X} ${MINUS} ${X}`, '1', en)}`, `= ${k === 1 ? '' : k}${k === 1 ? '(' : '{('}${n}${en} ${MINUS} ${en}) ${MINUS} (0 ${MINUS} 1)${k === 1 ? '' : '}'} = ${lcH([[k * (n - 1), en], [k, '']])}`],
        verify: ([a, b]) => nr(a.toNumber() * E + b.toNumber(), simp(f, 1, E, 2000)) });
  },
  () => {   // 三角関数の面積
    const t = pick([0, 1, 2]), k = ri(1, 3);
    if (t === 0) {
      const m = ri(1, 3), f = x => k * Math.sin(m * x), S = F_(2 * k, m), b = Math.PI / m;
      const fig = plotFig({ x0: -0.3, x1: b + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b }], area: S.toNumber(), aria: 'sin のグラフと x 軸で囲まれた部分の図' });
      const body = `${cf(k)}sin ${cf(m)}${X}`;
      return qNum(`曲線 ${Y} = ${body}（0 ≦ ${X} ≦ ${piF(1, m)}）と ${X} 軸で囲まれた部分の面積を求めなさい。`, S,
        { fig, idea: '0 ≦ x ≦ π/m で sin mx ≧ 0。面積は ∫ y dx。∫sin mx dx = −(1/m)cos mx。', hint: `${intS('0', piF(1, m), body)} を計算しよう。cos ${cf(m)}${X} は ${X} = 0 で 1、${X} = ${piF(1, m)} で ${MINUS}1。`,
          steps: [`<i>S</i> = ${intS('0', piF(1, m), body)}`, `= ${brS(`${MINUS}${cfF(F_(k, m))}cos ${cf(m)}${X}`, '0', piF(1, m))}`, `= ${cfF(F_(k, m))}{1 ${MINUS} (${MINUS}1)} = ${fh(S)}`],
          verify: v => nr(v.toNumber(), simp(f, 0, b)) });
    }
    const s = x => k * Math.sin(x), c = x => k * Math.cos(x), SB = `${cf(k)}sin ${X}`, CB = `${cf(k)}cos ${X}`;
    if (t === 1) {
      const a = Math.PI / 4, b = 5 * Math.PI / 4, S = 2 * Math.SQRT2 * k;
      const fig = plotFig({ x0: -0.3, x1: b + 0.5, curves: [{ f: s }, { f: c }], fills: [{ lo: c, hi: s, a, b }], area: S, aria: 'sin と cos のグラフで囲まれた部分の図' });
      return qNum(`2曲線 ${Y} = ${SB}，${Y} = ${CB}（${piF(1, 4)} ≦ ${X} ≦ ${piF(5, 4)}）で囲まれた部分の面積を求めなさい。`, F_(2 * k),
        { post: '√2', fig, idea: '2曲線は x = π/4，5π/4 で交わり、その間では sin x ≧ cos x。面積は ∫(上 − 下) dx。', hint: `(${SB}) ${MINUS} (${CB}) を ${piF(1, 4)} から ${piF(5, 4)} まで積分しよう。sin ${piF(1, 4)} = cos ${piF(1, 4)} = ${fracHTML('√2', '2')}。`,
          steps: [`<i>S</i> = ${intS(piF(1, 4), piF(5, 4), `(${SB} ${MINUS} ${CB})`)}`, `= ${cf(k)}${brS(`${MINUS}cos ${X} ${MINUS} sin ${X}`, piF(1, 4), piF(5, 4))}`, `= ${cf(k)}{√2 ${MINUS} (${MINUS}√2)} = ${rad(2 * k, 2)}`],
          verify: v => nr(v.toNumber() * Math.SQRT2, simp(x => s(x) - c(x), a, b)) });
    }
    const b = Math.PI / 4, S = k * (Math.SQRT2 - 1);
    const fig = plotFig({ x0: -0.3, x1: b + 0.6, curves: [{ f: c }, { f: s }], fills: [{ lo: s, hi: c, a: 0, b }], area: S, aria: 'sin と cos のグラフと y 軸で囲まれた部分の図' });
    return qMulti(`2曲線 ${Y} = ${SB}，${Y} = ${CB} と ${Y} 軸で囲まれた部分（0 ≦ ${X} ≦ ${piF(1, 4)}）の面積を ${askForm(`${AA}√2 + ${BB}`)}`, ab(F_(k), F_(-k)),
      { fig, idea: '0 ≦ x ≦ π/4 では cos x ≧ sin x。面積は ∫₀^(π/4) (cos x − sin x) dx。', hint: `(${CB}) ${MINUS} (${SB}) を 0 から ${piF(1, 4)} まで積分しよう。`,
        steps: [`<i>S</i> = ${intS('0', piF(1, 4), `(${CB} ${MINUS} ${SB})`)}`, `= ${cf(k)}${brS(`sin ${X} + cos ${X}`, '0', piF(1, 4))}`, `= ${cf(k)}(√2 ${MINUS} 1) = ${lcH([[k, '√2'], [-k, '']])}`],
        verify: ([p, q]) => nr(p.toNumber() * Math.SQRT2 + q.toNumber(), simp(x => c(x) - s(x), 0, b)) });
  },
  () => {   // 2曲線の間：y = k/x と直線／ y = k√x と直線
    if (Math.random() < 0.55) {
      const k = ri(1, 3), m = pick([2, 3, 4]), L = m === 3 ? 3 : 2, c = m === 4 ? 2 : 1;
      const f = x => k / x, g = x => k * (m + 1 - x) / m, S = k * (m * m - 1) / (2 * m) - k * Math.log(m);
      const lineH = lcH([[F_(-k, m), X], [F_(k * (m + 1), m), '']]);
      const fig = plotFig({ x0: 0.35, x1: m + 0.6, curves: [{ f }, { f: g }], fills: [{ lo: f, hi: g, a: 1, b: m }], area: S, aria: '曲線 y = k/x と直線で囲まれた部分の図' });
      const kx = fracHTML(String(k), X);
      return qMulti(`曲線 ${Y} = ${kx} と直線 ${Y} = ${lineH} で囲まれた部分の面積を ${askForm(`${AA} log ${L} + ${BB}`)}`, ab(F_(-k * c), F_(k * (m * m - 1), 2 * m)),
        { fig, idea: '交点は x = 1 と x = m。その間では直線のほうが上。∫(1/x) dx = log x。', hint: `交点の ${X} 座標は 1 と ${m}。${intS('1', String(m), `{(${lineH}) ${MINUS} ${kx}}`)} を計算しよう。`,
          steps: [`交点：${X} = 1，${m}（この間で直線が上）`, `<i>S</i> = ${brS(`${lcH([[F_(-k, 2 * m), `${X}<sup>2</sup>`], [F_(k * (m + 1), m), X]])} ${MINUS} ${cf(k)}log ${X}`, '1', String(m))}`,
            `= ${fh(F_(k * (m * m - 1), 2 * m))} ${MINUS} ${cf(k)}log ${m}${m === 4 ? ` = ${fh(F_(k * (m * m - 1), 2 * m))} ${MINUS} ${2 * k}log 2` : ''}`],
          verify: ([a, b]) => nr(a.toNumber() * Math.log(L) + b.toNumber(), simp(x => g(x) - f(x), 1, m)) });
    }
    const k = ri(1, 2), c = ri(1, 3), f = x => k * Math.sqrt(x), g = x => k * x / c, S = F_(k * c ** 3, 6);
    const fig = plotFig({ x0: 0, x1: c * c + 0.5, curves: [{ f }, { f: g }], fills: [{ lo: g, hi: f, a: 0, b: c * c }], area: S.toNumber(), aria: '曲線 y = √x と直線で囲まれた部分の図' });
    const lineH = lcH([[F_(k, c), X]]), sq = `${cf(k)}√${X}`;
    return qNum(`曲線 ${Y} = ${sq} と直線 ${Y} = ${lineH} で囲まれた部分の面積を求めなさい。`, S,
      { fig, idea: '連立して交点を求める。その間では曲線 y = √x のほうが上。√x = x^(1/2) の不定積分は (2/3)x^(3/2)。', hint: `${sq} = ${lineH} を解くと ${X} = 0，${c * c}。${intS('0', String(c * c), `(${sq} ${MINUS} ${lineH})`)}。`,
        steps: [`交点：${X} = 0，${c * c}`, `<i>S</i> = ${brS(`${fh(F_(2 * k, 3))}${X}√${X} ${MINUS} ${fh(F_(k, 2 * c))}${X}<sup>2</sup>`, '0', String(c * c))}`, `= ${fh(F_(2 * k * c ** 3, 3))} ${MINUS} ${fh(F_(k * c ** 3, 2))} = ${fh(S)}`],
        verify: v => nr(v.toNumber(), simp(u => 2 * u * (f(u * u) - g(u * u)), 0, c)) });   // x = u² と置き換えて数値積分
  },
  () => {   // だ円の面積 πab（全体／上半分）
    let a, b; do { a = ri(1, 5); b = ri(1, 5); } while (a === b);
    const half = Math.random() < 0.4, S = F_(a * b, half ? 2 : 1), up = x => b * Math.sqrt(Math.max(0, 1 - x * x / (a * a))), lo = x => -up(x);
    const fig = plotFig({ x0: -a, x1: a, curves: [{ f: up }, { f: lo }], fills: [{ lo: half ? () => 0 : lo, hi: up, a: -a, b: a }], area: S.toNumber() * Math.PI, aria: 'だ円の図' });
    const eq = `${a === 1 ? `${X}<sup>2</sup>` : fracHTML(`${X}<sup>2</sup>`, a * a)} + ${b === 1 ? `${Y}<sup>2</sup>` : fracHTML(`${Y}<sup>2</sup>`, b * b)} = 1`;
    return qNum(half ? `だ円 ${eq} の ${Y} ≧ 0 の部分と ${X} 軸で囲まれた部分の面積を求めなさい。` : `だ円 ${eq} で囲まれた部分の面積を求めなさい。`, S,
      { post: 'π', fig, idea: 'y ≧ 0 の部分は y = (b/a)√(a² − x²)。∫₀ᵃ √(a² − x²) dx は半径 a の円の 1/4 の面積 πa²/4 なので、だ円の面積は πab。', hint: `${Y} = ${fh(F_(b, a))}√(${a * a} ${MINUS} ${X}<sup>2</sup>) と表せる。${intS('0', String(a), `√(${a * a} ${MINUS} ${X}<sup>2</sup>)`)} は半径 ${a} の四分円の面積だよ。`,
        steps: [`<i>S</i> = ${half ? 2 : 4} × ${fh(F_(b, a))}${intS('0', String(a), `√(${a * a} ${MINUS} ${X}<sup>2</sup>)`)}`, `= ${half ? 2 : 4} × ${fh(F_(b, a))} × ${piH(F_(a * a, 4))} = ${piH(S)}`],
        verify: v => nr(v.toNumber() * Math.PI, (half ? 1 : 2) * simp(t => a * b * Math.cos(t) ** 2, -Math.PI / 2, Math.PI / 2)) });
  });

// ---------------- T5-8-2 体積 ----------------
gen('T5-8-2',
  () => {   // 断面積から体積：底面が円、x 軸に垂直な切り口
    const r = ri(1, 3), t = pick(['sq', 'tri', 'iso', 'semi']), base = F_(4 * r ** 3, 3);
    const D = { sq: ['この円の弦を1辺とする正方形', `(2${Y})<sup>2</sup> = 4(${r * r} ${MINUS} ${X}<sup>2</sup>)`, F_(4), '', 1], tri: ['この円の弦を1辺とする正三角形', `${fracHTML('√3', '4')}(2${Y})<sup>2</sup> = √3(${r * r} ${MINUS} ${X}<sup>2</sup>)`, F_(1), '√3', Math.sqrt(3)],
      iso: ['この円の弦を斜辺とする直角二等辺三角形', `${fracHTML('1', '4')}(2${Y})<sup>2</sup> = ${r * r} ${MINUS} ${X}<sup>2</sup>`, F_(1), '', 1], semi: ['この円の弦を直径とする半円', `${fracHTML('π', '2')}${Y}<sup>2</sup> = ${fracHTML('π', '2')}(${r * r} ${MINUS} ${X}<sup>2</sup>)`, F_(1, 2), 'π', Math.PI] }[t];
    const V = base.mul(D[2]), S = x => (r * r - x * x) * D[2].toNumber() * D[4];
    return qNum(`座標平面上の円 ${X}<sup>2</sup> + ${Y}<sup>2</sup> = ${r * r} の内部を底面とする立体がある。この立体を ${X} 軸に垂直な平面で切ると、切り口はいつも${D[0]}になる。この立体の体積を求めなさい。`, V,
      { post: D[3], idea: '断面積 S(x) が分かれば、体積は V = ∫ S(x) dx。x のところの弦の長さは 2√(r² − x²)。', hint: `${X} のところで切ると、弦の長さは 2${Y} = 2√(${r * r} ${MINUS} ${X}<sup>2</sup>)。切り口の面積 <i>S</i>(${X}) を ${X} で表して、${MINUS}${r} から ${r} まで積分しよう。`,
        steps: [`<i>S</i>(${X}) = ${D[1]}`, `${intS(MINUS + r, String(r), `(${r * r} ${MINUS} ${X}<sup>2</sup>)`)} = ${fh(base)}`, `<i>V</i> = ${D[2].eq(F_(1)) ? '' : fh(D[2]) + ' × '}${D[3] ? D[3] + ' × ' : ''}${fh(base)} = ${fh(V)}${D[3]}`],
        verify: v => nr(v.toNumber() * D[4], simp(S, -r, r)) });
  },
  () => {   // x 軸の周り：y = k√x ／ y = √(cx) と y = x の間
    if (Math.random() < 0.5) {
      const k = ri(1, 2), a = ri(1, 4), f = x => k * Math.sqrt(x), V = F_(k * k * a * a, 2);
      const fig = plotFig({ x0: 0, x1: a + 0.5, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: a }], aria: 'x 軸の周りに回転させる部分の図' });
      return qNum(`曲線 ${Y} = ${cf(k)}√${X} と ${X} 軸、直線 ${X} = ${a} で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
        { post: 'π', fig, idea: 'x 軸の周りの回転体の体積は V = π∫ₐᵇ y² dx。', hint: `${Y}<sup>2</sup> = ${cf(k * k)}${X}。π${intS('0', String(a), `${cf(k * k)}${X}`)} を計算しよう。`,
          steps: [`<i>V</i> = π${intS('0', String(a), `${cf(k * k)}${X}`)}`, `= π${brS(`${fh(F_(k * k, 2))}${X}<sup>2</sup>`, '0', String(a))} = ${piH(V)}`],
          verify: v => nr(v.toNumber() * Math.PI, Math.PI * simp(x => f(x) ** 2, 0, a)) });
    }
    const c = ri(1, 4), f = x => Math.sqrt(c * x), g = x => x, V = F_(c ** 3, 6);
    const fig = plotFig({ x0: 0, x1: c + 0.4, curves: [{ f }, { f: g }], fills: [{ lo: g, hi: f, a: 0, b: c }], area: c * c / 6, aria: 'x 軸の周りに回転させる部分の図' });
    const sq = c === 1 ? `√${X}` : `√(${c}${X})`;
    return qNum(`曲線 ${Y} = ${sq} と直線 ${Y} = ${X} で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
      { post: 'π', fig, idea: '外側の曲線の回転体から、内側の直線の回転体（円錐）をくりぬいた形。V = π∫(外² − 内²) dx。', hint: `交点は ${X} = 0，${c}。π${intS('0', String(c), `{(${sq})<sup>2</sup> ${MINUS} ${X}<sup>2</sup>}`)}。`,
        steps: [`<i>V</i> = π${intS('0', String(c), `(${cf(c)}${X} ${MINUS} ${X}<sup>2</sup>)`)}`, `= π${brS(`${cfF(F_(c, 2))}${X}<sup>2</sup> ${MINUS} ${fracHTML('1', '3')}${X}<sup>3</sup>`, '0', String(c))}`, `= π(${fh(F_(c ** 3, 2))} ${MINUS} ${fh(F_(c ** 3, 3))}) = ${piH(V)}`],
        verify: v => nr(v.toNumber() * Math.PI, Math.PI * simp(x => f(x) ** 2 - g(x) ** 2, 0, c)) });
  },
  () => {   // y = k sin x ／ y = k cos x を x 軸の周りに（π² の係数）
    const k = ri(1, 3), sn = Math.random() < 0.5, b = sn ? Math.PI : Math.PI / 2, f = x => k * (sn ? Math.sin(x) : Math.cos(x)), V = F_(k * k, sn ? 2 : 4);
    const fig = plotFig({ x0: -0.3, x1: b + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b }], aria: 'x 軸の周りに回転させる部分の図' });
    const body = `${cf(k)}${sn ? 'sin' : 'cos'} ${X}`;
    return qNum(sn ? `曲線 ${Y} = ${body}（0 ≦ ${X} ≦ π）と ${X} 軸で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を求めなさい。`
      : `曲線 ${Y} = ${body}（0 ≦ ${X} ≦ ${piF(1, 2)}）と ${X} 軸、${Y} 軸で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
    { post: PI2, fig, idea: `V = π∫ y² dx。${sn ? 'sin² x = (1 − cos 2x)/2' : 'cos² x = (1 + cos 2x)/2'}（半角の公式）で次数を下げてから積分する。`,
      hint: `${Y}<sup>2</sup> = ${cf(k * k)}${sn ? 'sin' : 'cos'}<sup>2</sup> ${X} = ${fh(F_(k * k, 2))}(1 ${sn ? MINUS : '+'} cos 2${X})。`,
      steps: [`<i>V</i> = π${intS('0', piF(1, sn ? 1 : 2), `${cf(k * k)}${sn ? 'sin' : 'cos'}<sup>2</sup> ${X}`)}`, `= ${fh(F_(k * k, 2))}π${brS(`${X} ${sn ? MINUS : '+'} ${fracHTML('1', '2')}sin 2${X}`, '0', piF(1, sn ? 1 : 2))}`, `= ${fh(F_(k * k, 2))}π × ${piF(1, sn ? 1 : 2)} = ${cfF(V)}${PI2}`],
      verify: v => nr(v.toNumber() * Math.PI ** 2, Math.PI * simp(x => f(x) ** 2, 0, b)) });
  },
  () => {   // y = k eˣ（0 ≦ x ≦ 1）／ y = k log x（1 ≦ x ≦ e）を x 軸の周りに →（a e^n + b）π
    const k = ri(1, 2);
    if (Math.random() < 0.5) {
      const f = x => k * Math.exp(x), E2 = Math.exp(2);
      const fig = plotFig({ x0: -0.5, x1: 1.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: 1 }], aria: 'x 軸の周りに回転させる部分の図' });
      return qMulti(`曲線 ${Y} = ${cf(k)}${ex(1)} と ${X} 軸、${Y} 軸、直線 ${X} = 1 で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を ${askForm(`(${AA}${EE}<sup>2</sup> + ${BB})π`)}`, ab(F_(k * k, 2), F_(-k * k, 2)),
        { fig, idea: 'V = π∫ y² dx。(eˣ)² = e²ˣ、∫e²ˣ dx = (1/2)e²ˣ。', hint: `${Y}<sup>2</sup> = ${cf(k * k)}${ex(2)}。π${intS('0', '1', `${cf(k * k)}${ex(2)}`)} を計算しよう。`,
          steps: [`<i>V</i> = π${intS('0', '1', `${cf(k * k)}${ex(2)}`)}`, `= π${brS(`${fh(F_(k * k, 2))}${ex(2)}`, '0', '1')}`, `= (${lcH([[F_(k * k, 2), `${EE}<sup>2</sup>`], [F_(-k * k, 2), '']])})π`],
          verify: ([a, b]) => nr((a.toNumber() * E2 + b.toNumber()) * Math.PI, Math.PI * simp(x => f(x) ** 2, 0, 1)) });
    }
    const f = x => k * Math.log(x);
    const fig = plotFig({ x0: 0.3, x1: Math.E + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 1, b: Math.E }], aria: 'x 軸の周りに回転させる部分の図' });
    return qMulti(`曲線 ${Y} = ${cf(k)}log ${X} と ${X} 軸、直線 ${X} = ${EE} で囲まれた部分を、${X} 軸の周りに1回転させてできる立体の体積を ${askForm(`(${AA}${EE} + ${BB})π`)}`, ab(F_(k * k), F_(-2 * k * k)),
      { fig, idea: 'V = π∫₁ᵉ y² dx。∫(log x)² dx は部分積分を2回：x(log x)² − 2x log x + 2x。', hint: `${Y}<sup>2</sup> = ${cf(k * k)}(log ${X})<sup>2</sup>。∫(log ${X})<sup>2</sup> <i>dx</i> = ${X}(log ${X})<sup>2</sup> ${MINUS} 2${X} log ${X} + 2${X} + ${CC}。`,
        steps: [`<i>V</i> = ${cf(k * k)}π${intS('1', EE, `(log ${X})<sup>2</sup>`)}`, `= ${cf(k * k)}π${brS(`${X}(log ${X})<sup>2</sup> ${MINUS} 2${X} log ${X} + 2${X}`, '1', EE)}`, `= ${cf(k * k)}π{(${EE} ${MINUS} 2${EE} + 2${EE}) ${MINUS} 2} = (${lcH([[k * k, EE], [-2 * k * k, '']])})π`],
        verify: ([a, b]) => nr((a.toNumber() * Math.E + b.toNumber()) * Math.PI, Math.PI * simp(x => f(x) ** 2, 1, Math.E, 2000)) });
  });

// ---------------- T5-8-X1 【発展】y 軸のまわりの回転体の体積 ----------------
gen('T5-8-X1',
  () => {   // 多項式：バウムクーヘン型／ y で積分する円板
    const t = pick([0, 0, 1, 2]);
    if (t === 0) {   // y = k x(c − x) と x 軸
      const k = ri(1, 3), c = ri(1, 3), cs = [-k, k * c, 0], f = polyF(cs), V = F_(k * c ** 4, 6);
      const fig = plotFig({ x0: -0.4, x1: c + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: c }], area: F_(k * c ** 3, 6).toNumber(), aria: 'y 軸の周りに回転させる部分の図' });
      return qNum(`放物線 ${Y} = ${pH(cs)} と ${X} 軸で囲まれた部分を、${Y} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
        { post: 'π', fig, idea: 'y 軸の周りの回転体は、半径 x・高さ f(x)・厚さ dx の円筒（バウムクーヘン）を集めると考えて V = 2π∫ₐᵇ x f(x) dx。', hint: `${X} 軸との交点は ${X} = 0，${c}。2π${intS('0', String(c), `${X}(${pH(cs)})`)} を計算しよう。`,
          steps: [`<i>V</i> = 2π${intS('0', String(c), `(${pH([-k, k * c, 0, 0])})`)}`, `= 2π${brS(`${lcH([[F_(-k, 4), `${X}<sup>4</sup>`], [F_(k * c, 3), `${X}<sup>3</sup>`]])}`, '0', String(c))}`, `= 2π × ${fh(F_(k * c ** 4, 12))} = ${piH(V)}`],
          verify: v => nr(v.toNumber() * Math.PI, 2 * Math.PI * simp(x => x * f(x), 0, c)) });
    }
    if (t === 1) {   // y = x² と y 軸、直線 y = h（y で積分）
      const h = ri(1, 5), V = F_(h * h, 2), f = x => x * x, r = Math.sqrt(h);
      const fig = plotFig({ x0: -0.4, x1: r + 0.5, curves: [{ f }], fills: [{ lo: f, hi: () => h, a: 0, b: r }], area: 2 * h * r / 3, aria: 'y 軸の周りに回転させる部分の図' });
      return qNum(`放物線 ${Y} = ${X}<sup>2</sup> と ${Y} 軸、直線 ${Y} = ${h} で囲まれた部分（${X} ≧ 0）を、${Y} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
        { post: 'π', fig, idea: 'y 軸に垂直に切ると切り口は半径 x の円。x² = y なので V = π∫ x² dy = π∫₀ʰ y dy。', hint: `高さ ${Y} の切り口は半径 ${X} の円で、面積は π${X}<sup>2</sup> = π${Y}。0 から ${h} まで ${Y} で積分しよう。`,
          steps: [`<i>V</i> = π${intS('0', String(h), Y, 'y')}`, `= π${brS(`${fracHTML('1', '2')}${Y}<sup>2</sup>`, '0', String(h))} = ${piH(V)}`],
          verify: v => nr(v.toNumber() * Math.PI, 2 * Math.PI * simp(x => x * (h - x * x), 0, r)) });   // 別の方法（バウムクーヘン型）で確かめる
    }
    const a = ri(1, 3), V = F_(a ** 4, 2), f = x => x * x;   // y = x²，x 軸，x = a
    const fig = plotFig({ x0: -0.4, x1: a + 0.5, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: a }], area: a ** 3 / 3, aria: 'y 軸の周りに回転させる部分の図' });
    return qNum(`放物線 ${Y} = ${X}<sup>2</sup> と ${X} 軸、直線 ${X} = ${a} で囲まれた部分を、${Y} 軸の周りに1回転させてできる立体の体積を求めなさい。`, V,
      { post: 'π', fig, idea: 'V = 2π∫ₐᵇ x f(x) dx（バウムクーヘン型）。半径 x の円筒の側面積 2πx × 高さ f(x) を集める。', hint: `2π${intS('0', String(a), `${X} · ${X}<sup>2</sup>`)} を計算しよう。`,
        steps: [`<i>V</i> = 2π${intS('0', String(a), `${X}<sup>3</sup>`)}`, `= 2π${brS(`${fracHTML('1', '4')}${X}<sup>4</sup>`, '0', String(a))} = ${piH(V)}`],
        verify: v => nr(v.toNumber() * Math.PI, Math.PI * simp(y => a * a - y, 0, a * a)) });   // 別の方法（y で積分：外半径 a、内半径 √y）
  },
  () => {   // 三角関数を y 軸の周りに：y = k sin x（0〜π）→ 2kπ²、y = k cos x（0〜π/2）→ kπ² − 2kπ
    const k = ri(1, 3);
    if (Math.random() < 0.5) {
      const f = x => k * Math.sin(x);
      const fig = plotFig({ x0: -0.3, x1: Math.PI + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: Math.PI }], area: 2 * k, aria: 'y 軸の周りに回転させる部分の図' });
      return qNum(`曲線 ${Y} = ${cf(k)}sin ${X}（0 ≦ ${X} ≦ π）と ${X} 軸で囲まれた部分を、${Y} 軸の周りに1回転させてできる立体の体積を求めなさい。`, F_(2 * k),
        { post: PI2, fig, idea: 'V = 2π∫ x f(x) dx。∫x sin x dx は部分積分で −x cos x + sin x。', hint: `2π${intS('0', 'π', `${X} · ${cf(k)}sin ${X}`)}。∫${X} sin ${X} <i>dx</i> = ${MINUS}${X} cos ${X} + sin ${X} + ${CC}。`,
          steps: [`<i>V</i> = ${2 * k}π${intS('0', 'π', `${X} sin ${X}`)}`, `= ${2 * k}π${brS(`${MINUS}${X} cos ${X} + sin ${X}`, '0', 'π')} = ${2 * k}π × π`, `= ${2 * k}${PI2}`],
          verify: v => nr(v.toNumber() * Math.PI ** 2, 2 * Math.PI * simp(x => x * f(x), 0, Math.PI)) });
    }
    const f = x => k * Math.cos(x);
    const fig = plotFig({ x0: -0.3, x1: Math.PI / 2 + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: Math.PI / 2 }], area: k, aria: 'y 軸の周りに回転させる部分の図' });
    return qMulti(`曲線 ${Y} = ${cf(k)}cos ${X}（0 ≦ ${X} ≦ ${piF(1, 2)}）と ${X} 軸、${Y} 軸で囲まれた部分を、${Y} 軸の周りに1回転させてできる立体の体積を ${askForm(`${AA}${PI2} + ${BB}π`)}`, ab(F_(k), F_(-2 * k)),
      { fig, idea: 'V = 2π∫ x f(x) dx。∫x cos x dx は部分積分で x sin x + cos x。', hint: `2π${intS('0', piF(1, 2), `${X} · ${cf(k)}cos ${X}`)}。∫${X} cos ${X} <i>dx</i> = ${X} sin ${X} + cos ${X} + ${CC}。`,
        steps: [`<i>V</i> = ${2 * k}π${intS('0', piF(1, 2), `${X} cos ${X}`)}`, `= ${2 * k}π${brS(`${X} sin ${X} + cos ${X}`, '0', piF(1, 2))} = ${2 * k}π(${piF(1, 2)} ${MINUS} 1)`, `= ${lcH([[k, PI2], [-2 * k, 'π']])}`],
        verify: ([a, b]) => nr(a.toNumber() * Math.PI ** 2 + b.toNumber() * Math.PI, 2 * Math.PI * simp(x => x * f(x), 0, Math.PI / 2)) });
  },
  () => {   // y = k eˣ（0〜n）／ y = k log x（1〜e）を y 軸の周りに →（a eⁿ + b）π
    const k = ri(1, 2);
    if (Math.random() < 0.5) {
      const n = pick([2, 3]), E = Math.exp(n), f = x => k * Math.exp(x), en = `${EE}<sup>${n}</sup>`;
      const fig = plotFig({ x0: -0.5, x1: n + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 0, b: n }], area: k * (E - 1), aria: 'y 軸の周りに回転させる部分の図' });
      return qMulti(`曲線 ${Y} = ${cf(k)}${ex(1)} と ${X} 軸、${Y} 軸、直線 ${X} = ${n} で囲まれた部分を、${Y} 軸の周りに1回転させてできる立体の体積を ${askForm(`(${AA}${en} + ${BB})π`)}`, ab(F_(2 * k * (n - 1)), F_(2 * k)),
        { fig, idea: 'V = 2π∫ x f(x) dx。∫x eˣ dx は部分積分で (x − 1)eˣ。', hint: `2π${intS('0', String(n), `${X} · ${cf(k)}${ex(1)}`)}。∫${X}${ex(1)} <i>dx</i> = (${X} ${MINUS} 1)${ex(1)} + ${CC}。`,
          steps: [`<i>V</i> = ${2 * k}π${intS('0', String(n), `${X}${ex(1)}`)}`, `= ${2 * k}π${brS(`(${X} ${MINUS} 1)${ex(1)}`, '0', String(n))} = ${2 * k}π{${cf(n - 1)}${en} ${MINUS} (${MINUS}1)}`, `= (${lcH([[2 * k * (n - 1), en], [2 * k, '']])})π`],
          verify: ([a, b]) => nr((a.toNumber() * E + b.toNumber()) * Math.PI, 2 * Math.PI * simp(x => x * f(x), 0, n)) });
    }
    const f = x => k * Math.log(x);
    const fig = plotFig({ x0: 0.3, x1: Math.E + 0.4, curves: [{ f }], fills: [{ lo: () => 0, hi: f, a: 1, b: Math.E }], area: k, aria: 'y 軸の周りに回転させる部分の図' });
    return qMulti(`曲線 ${Y} = ${cf(k)}log ${X} と ${X} 軸、直線 ${X} = ${EE} で囲まれた部分を、${Y} 軸の周りに1回転させてできる立体の体積を ${askForm(`(${AA}${EE}<sup>2</sup> + ${BB})π`)}`, ab(F_(k, 2), F_(k, 2)),
      { fig, idea: 'V = 2π∫₁ᵉ x f(x) dx。∫x log x dx は部分積分で (x²/2)log x − x²/4。', hint: `2π${intS('1', EE, `${X} · ${cf(k)}log ${X}`)}。∫${X} log ${X} <i>dx</i> = ${fracHTML(`${X}<sup>2</sup>`, '2')}log ${X} ${MINUS} ${fracHTML(`${X}<sup>2</sup>`, '4')} + ${CC}。`,
        steps: [`<i>V</i> = ${2 * k}π${brS(`${fracHTML(`${X}<sup>2</sup>`, '2')}log ${X} ${MINUS} ${fracHTML(`${X}<sup>2</sup>`, '4')}`, '1', EE)}`, `= ${2 * k}π{(${fracHTML(`${EE}<sup>2</sup>`, '2')} ${MINUS} ${fracHTML(`${EE}<sup>2</sup>`, '4')}) ${MINUS} (0 ${MINUS} ${fracHTML('1', '4')})}`, `= (${lcH([[F_(k, 2), `${EE}<sup>2</sup>`], [F_(k, 2), '']])})π`],
        verify: ([a, b]) => nr((a.toNumber() * Math.exp(2) + b.toNumber()) * Math.PI, 2 * Math.PI * simp(x => x * f(x), 1, Math.E)) });
  });

// ---------------- T5-8-3 曲線の長さ ----------------
gen('T5-8-3',
  () => {   // y = f(x) の長さ
    const t = pick([0, 0, 1, 2]);
    if (t === 0) {   // y = (2/3)x√x、1 + x が平方数
      const ps = [0, 3, 8, 15, 24]; let i, j; do { i = ri(0, 3); j = ri(i + 1, 4); } while (j - i > 2);
      const p = ps[i], q = ps[j], L = F_(2 * ((i + 2) ** 3 - (i + 1) ** 3 + (j + 1) ** 3 - (i + 2) ** 3), 3);
      const sp = Math.sqrt(p), sq = Math.sqrt(q);
      return qNum(`曲線 ${Y} = ${fracHTML('2', '3')}${X}√${X} の ${p} ≦ ${X} ≦ ${q} の部分の長さを求めなさい。`, L,
        { idea: '曲線 y = f(x)（a ≦ x ≦ b）の長さは L = ∫ₐᵇ √(1 + {f′(x)}²) dx。', hint: `${Y} = ${fracHTML('2', '3')}${X}<sup>3/2</sup> なので ${YP} = √${X}。1 + (${YP})<sup>2</sup> = 1 + ${X}。`,
          steps: [`${YP} = √${X}，√(1 + ${YP}<sup>2</sup>) = √(1 + ${X})`, `<i>L</i> = ${intS(String(p), String(q), `√(1 + ${X})`)} = ${brS(`${fracHTML('2', '3')}(1 + ${X})√(1 + ${X})`, String(p), String(q))}`, `= ${fracHTML('2', '3')}(${(j + 1) ** 3} ${MINUS} ${(i + 1) ** 3}) = ${fh(L)}`],
          verify: v => nr(v.toNumber(), arcLen(u => u * u, u => 2 * u ** 3 / 3, sp, sq)) });   // x = u² とおいた折れ線で長さをはかる
    }
    if (t === 1) {   // y = x³/6 + 1/(2x)、1 ≦ x ≦ b
      const b = pick([2, 3]), L = F_(b ** 3 - 1, 6).add(F_(b - 1, 2 * b)), f = x => x ** 3 / 6 + 1 / (2 * x);
      return qNum(`曲線 ${Y} = ${fracHTML(`${X}<sup>3</sup>`, '6')} + ${fracHTML('1', `2${X}`)} の 1 ≦ ${X} ≦ ${b} の部分の長さを求めなさい。`, L,
        { idea: 'L = ∫ √(1 + y′²) dx。1 + y′² が (◯ + △)² の形になって、√ がはずれる。', hint: `${YP} = ${fracHTML(`${X}<sup>2</sup>`, '2')} ${MINUS} ${fracHTML('1', `2${X}<sup>2</sup>`)}。1 + ${YP}<sup>2</sup> = (${fracHTML(`${X}<sup>2</sup>`, '2')} + ${fracHTML('1', `2${X}<sup>2</sup>`)})<sup>2</sup> になるよ。`,
          steps: [`1 + ${YP}<sup>2</sup> = (${fracHTML(`${X}<sup>2</sup>`, '2')} + ${fracHTML('1', `2${X}<sup>2</sup>`)})<sup>2</sup>`, `<i>L</i> = ${brS(`${fracHTML(`${X}<sup>3</sup>`, '6')} ${MINUS} ${fracHTML('1', `2${X}`)}`, '1', String(b))}`, `= ${fh(F_(b ** 3 - 1, 6))} + ${fh(F_(b - 1, 2 * b))} = ${fh(L)}`],
          verify: v => nr(v.toNumber(), arcLen(u => u, f, 1, b)) });
    }
    const f = x => x * x / 4 - Math.log(x) / 2;   // y = x²/4 − (log x)/2、1 ≦ x ≦ e
    return qMulti(`曲線 ${Y} = ${fracHTML(`${X}<sup>2</sup>`, '4')} ${MINUS} ${fracHTML(`log ${X}`, '2')} の 1 ≦ ${X} ≦ ${EE} の部分の長さを ${askForm(`${AA}${EE}<sup>2</sup> + ${BB}`)}`, ab(F_(1, 4), F_(1, 4)),
      { idea: 'L = ∫ √(1 + y′²) dx。1 + y′² が (◯ + △)² の形になって、√ がはずれる。', hint: `${YP} = ${fracHTML(X, '2')} ${MINUS} ${fracHTML('1', `2${X}`)}。1 + ${YP}<sup>2</sup> = (${fracHTML(X, '2')} + ${fracHTML('1', `2${X}`)})<sup>2</sup> になるよ。`,
        steps: [`1 + ${YP}<sup>2</sup> = (${fracHTML(X, '2')} + ${fracHTML('1', `2${X}`)})<sup>2</sup>`, `<i>L</i> = ${brS(`${fracHTML(`${X}<sup>2</sup>`, '4')} + ${fracHTML(`log ${X}`, '2')}`, '1', EE)}`, `= (${fracHTML(`${EE}<sup>2</sup>`, '4')} + ${fracHTML('1', '2')}) ${MINUS} ${fracHTML('1', '4')} = ${lcH([[F_(1, 4), `${EE}<sup>2</sup>`], [F_(1, 4), '']])}`],
        verify: ([a, b]) => nr(a.toNumber() * Math.exp(2) + b.toNumber(), arcLen(u => u, f, 1, Math.E)) });
  },
  () => {   // 懸垂線 y = (eˣ + e⁻ˣ)/2
    const k = ri(2, 5), sym = Math.random() < 0.5, lo = sym ? -Math.log(k) : 0, hi = Math.log(k), L = F_(k * k - 1, sym ? k : 2 * k), f = x => (Math.exp(x) + Math.exp(-x)) / 2;
    const fig = plotFig({ x0: lo - 0.2, x1: hi + 0.2, curves: [{ f }], aria: '曲線 y = (eˣ + e⁻ˣ)/2 の図' });
    const lk = `log ${k}`, loH = sym ? `${MINUS}${lk}` : '0';
    return qNum(`曲線 ${Y} = ${fracHTML(`${ex(1)} + ${ex(-1)}`, '2')} の ${loH} ≦ ${X} ≦ ${lk} の部分の長さを求めなさい。`, L,
      { fig, idea: 'y′ = (eˣ − e⁻ˣ)/2 で、1 + y′² = {(eˣ + e⁻ˣ)/2}²。だから L = ∫(eˣ + e⁻ˣ)/2 dx。', hint: `1 + ${YP}<sup>2</sup> = (${fracHTML(`${ex(1)} + ${ex(-1)}`, '2')})<sup>2</sup>。${EE}<sup>log ${k}</sup> = ${k} を使おう。`,
        steps: [`√(1 + ${YP}<sup>2</sup>) = ${fracHTML(`${ex(1)} + ${ex(-1)}`, '2')}`, `<i>L</i> = ${brS(fracHTML(`${ex(1)} ${MINUS} ${ex(-1)}`, '2'), loH, lk)}`,
          sym ? `= ${fracHTML('1', '2')}(${k} ${MINUS} ${fracHTML('1', String(k))}) ${MINUS} ${fracHTML('1', '2')}(${fracHTML('1', String(k))} ${MINUS} ${k}) = ${fh(L)}` : `= ${fracHTML('1', '2')}(${k} ${MINUS} ${fracHTML('1', String(k))}) ${MINUS} 0 = ${fh(L)}`],
        verify: v => nr(v.toNumber(), arcLen(u => u, f, lo, hi)) });
  },
  () => {   // 媒介変数：サイクロイド・アステロイド
    const a = ri(1, 3);
    if (Math.random() < 0.55) {
      const [p, q] = pick([[2, 3], [1, 1], [4, 3], [2, 1]]), T = Math.PI * p / q, cosH = { '2/3': F_(1, 2), '1/1': F_(0), '4/3': F_(-1, 2), '2/1': F_(-1) }[`${p}/${q}`];
      const Lv = F_(4 * a).mul(F_(1).sub(cosH));
      const fx = t => a * (t - Math.sin(t)), fy = t => a * (1 - Math.cos(t));
      const F = axesFig({ x0: -0.3, x1: 2 * Math.PI * a + 0.3, y0: -0.3, y1: 2 * a + 0.3, aria: 'サイクロイドの図' });
      F.curve(fx, fy, 0, 2 * Math.PI, 'dash').curve(fx, fy, 0, T, 'hl');
      return qNum(`サイクロイド ${X} = ${a === 1 ? `<i>t</i> ${MINUS} sin <i>t</i>` : `${a}(<i>t</i> ${MINUS} sin <i>t</i>)`}，${Y} = ${a === 1 ? `1 ${MINUS} cos <i>t</i>` : `${a}(1 ${MINUS} cos <i>t</i>)`} の 0 ≦ <i>t</i> ≦ ${piF(p, q)} の部分の長さを求めなさい。`, Lv,
        { fig: F.done(), idea: '媒介変数 x = f(t)，y = g(t) の曲線の長さは L = ∫ √{(dx/dt)² + (dy/dt)²} dt。', hint: `(${fracHTML(`<i>dx</i>`, '<i>dt</i>')})<sup>2</sup> + (${fracHTML(`<i>dy</i>`, '<i>dt</i>')})<sup>2</sup> = ${2 * a * a}(1 ${MINUS} cos <i>t</i>) = ${4 * a * a}sin<sup>2</sup>${fracHTML('<i>t</i>', '2')}。`,
          steps: [`√{(<i>dx</i>/<i>dt</i>)<sup>2</sup> + (<i>dy</i>/<i>dt</i>)<sup>2</sup>} = ${2 * a}sin ${fracHTML('<i>t</i>', '2')}（≧ 0）`, `<i>L</i> = ${brS(`${MINUS}${4 * a}cos ${fracHTML('<i>t</i>', '2')}`, '0', piF(p, q))}`, `= ${4 * a}(1 ${MINUS} cos ${piF(p, 2 * q)}) = ${fh(Lv)}`],
          verify: v => nr(v.toNumber(), arcLen(fx, fy, 0, T)) });
    }
    const full = Math.random() < 0.5, T = full ? 2 * Math.PI : Math.PI / 2, Lv = F_(full ? 6 * a : 3 * a, full ? 1 : 2);
    const fx = t => a * Math.cos(t) ** 3, fy = t => a * Math.sin(t) ** 3;
    const F = axesFig({ x0: -a - 0.2, x1: a + 0.2, y0: -a - 0.2, y1: a + 0.2, aria: 'アステロイドの図' });
    if (!full) F.curve(fx, fy, 0, 2 * Math.PI, 'dash');
    F.curve(fx, fy, 0, T, 'hl');
    return qNum(`曲線 ${X} = ${a === 1 ? '' : a}cos<sup>3</sup> <i>t</i>，${Y} = ${a === 1 ? '' : a}sin<sup>3</sup> <i>t</i>（アステロイド）の${full ? '全体（0 ≦ <i>t</i> ≦ 2π）' : ` 0 ≦ <i>t</i> ≦ ${piF(1, 2)} の部分`}の長さを求めなさい。`, Lv,
      { fig: F.done(), idea: 'L = ∫ √{(dx/dt)² + (dy/dt)²} dt。全体は 0 ≦ t ≦ π/2 の部分の4つ分（対称）。', hint: `(<i>dx</i>/<i>dt</i>)<sup>2</sup> + (<i>dy</i>/<i>dt</i>)<sup>2</sup> = ${9 * a * a}sin<sup>2</sup><i>t</i> cos<sup>2</sup><i>t</i>。0 ≦ <i>t</i> ≦ ${piF(1, 2)} では √ をはずすと ${3 * a}sin <i>t</i> cos <i>t</i>。`,
        steps: [`0 ≦ <i>t</i> ≦ ${piF(1, 2)} の部分：${intS('0', piF(1, 2), `${3 * a}sin <i>t</i> cos <i>t</i>`, 't')} = ${brS(`${fh(F_(3 * a, 2))}sin<sup>2</sup> <i>t</i>`, '0', piF(1, 2))} = ${fh(F_(3 * a, 2))}`, full ? `全体はその4倍：<i>L</i> = ${fh(Lv)}` : `<i>L</i> = ${fh(Lv)}`],
        verify: v => nr(v.toNumber(), arcLen(fx, fy, 0, T, 4000), 1e-6) });
  },
  () => {   // 円の一部（kπ）／ 円のインボリュート（kπ²）
    if (Math.random() < 0.5) {
      const r = ri(1, 5), [p, q] = pick([[1, 3], [1, 2], [2, 3], [3, 4], [1, 1], [4, 3], [3, 2], [5, 3]]), L = F_(r * p, q), T = Math.PI * p / q;
      const fx = t => r * Math.cos(t), fy = t => r * Math.sin(t);
      const F = axesFig({ x0: -r - 0.3, x1: r + 0.3, y0: -r - 0.3, y1: r + 0.3, aria: '円の一部の図' });
      F.curve(fx, fy, 0, 2 * Math.PI, 'dash').curve(fx, fy, 0, T, 'hl');
      return qNum(`曲線 ${X} = ${r === 1 ? '' : r}cos <i>t</i>，${Y} = ${r === 1 ? '' : r}sin <i>t</i>（0 ≦ <i>t</i> ≦ ${piF(p, q)}）の長さを、媒介変数表示の曲線の長さの公式で求めなさい。`, L,
        { post: 'π', fig: F.done(), idea: 'L = ∫ √{(dx/dt)² + (dy/dt)²} dt。円では速さがいつも半径 r で、弧の長さ = rθ と一致する。', hint: `<i>dx</i>/<i>dt</i> = ${MINUS}${r === 1 ? '' : r}sin <i>t</i>，<i>dy</i>/<i>dt</i> = ${r === 1 ? '' : r}cos <i>t</i>。2乗して足すと ${r * r}。`,
          steps: [`√{(<i>dx</i>/<i>dt</i>)<sup>2</sup> + (<i>dy</i>/<i>dt</i>)<sup>2</sup>} = √{${r * r}(sin<sup>2</sup><i>t</i> + cos<sup>2</sup><i>t</i>)} = ${r}`, `<i>L</i> = ${intS('0', piF(p, q), String(r), 't')} = ${piH(L)}`],
          verify: v => nr(v.toNumber() * Math.PI, arcLen(fx, fy, 0, T)) });
    }
    const a = ri(1, 3), [p, q] = pick([[1, 2], [1, 1], [2, 1]]), T = Math.PI * p / q, L = F_(a * p * p, 2 * q * q);
    const fx = t => a * (Math.cos(t) + t * Math.sin(t)), fy = t => a * (Math.sin(t) - t * Math.cos(t));
    const R = a * Math.hypot(1, T) + 0.3, F = axesFig({ x0: -R, x1: R, y0: -R, y1: R, aria: '円のインボリュートの図' });
    F.curve(fx, fy, 0, T, 'hl', 160);
    const aa = a === 1 ? '' : a;
    return qNum(`曲線 ${X} = ${aa}(cos <i>t</i> + <i>t</i> sin <i>t</i>)，${Y} = ${aa}(sin <i>t</i> ${MINUS} <i>t</i> cos <i>t</i>) の 0 ≦ <i>t</i> ≦ ${piF(p, q)} の部分の長さを求めなさい。`, L,
      { post: PI2, fig: F.done(), idea: 'L = ∫ √{(dx/dt)² + (dy/dt)²} dt。微分すると項が打ち消し合って、速さが a t になる。', hint: `<i>dx</i>/<i>dt</i> = ${aa}<i>t</i> cos <i>t</i>，<i>dy</i>/<i>dt</i> = ${aa}<i>t</i> sin <i>t</i>。`,
        steps: [`√{(<i>dx</i>/<i>dt</i>)<sup>2</sup> + (<i>dy</i>/<i>dt</i>)<sup>2</sup>} = ${aa}<i>t</i>（<i>t</i> ≧ 0）`, `<i>L</i> = ${brS(`${fracHTML(`${aa}<i>t</i><sup>2</sup>`, '2')}`, '0', piF(p, q))} = ${fh(L)}${PI2}`],
        verify: v => nr(v.toNumber() * Math.PI ** 2, arcLen(fx, fy, 0, T)) });
  });

// ---------------- T5-8-4 速度と道のり ----------------
gen('T5-8-4',
  () => {   // 数直線上の位置
    const x0 = ri(-5, 5);
    if (Math.random() < 0.35) {   // v = k e^(−t)、t = log m のときの位置
      const k = pick([2, 3, 4, 6]), m = ri(2, 4), ans = F_(x0).add(F_(k).mul(F_(1).sub(F_(1, m))));
      return qNum(`数直線上を動く点 P の、時刻 ${Ti} における速度が <i>v</i>(${Ti}) = ${cf(k)}${ex(-1, Ti)} で、${Ti} = 0 のとき P の座標は ${nstr(x0)} である。${Ti} = log ${m} のときの P の座標を求めなさい。`, ans,
        { idea: '時刻 t の位置は x(t) = x(0) + ∫₀ᵗ v(t) dt。', hint: `${intS('0', `log ${m}`, `${cf(k)}${ex(-1, Ti)}`, 't')} を求めて、${nstr(x0)} にたそう。${EE}<sup>${MINUS}log ${m}</sup> = ${fracHTML('1', String(m))}。`,
          steps: [`${intS('0', `log ${m}`, `${cf(k)}${ex(-1, Ti)}`, 't')} = ${brS(`${MINUS}${cf(k)}${ex(-1, Ti)}`, '0', `log ${m}`)} = ${k}(1 ${MINUS} ${fracHTML('1', String(m))}) = ${fh(F_(k * (m - 1), m))}`, `座標 = ${nstr(x0)} + ${fh(F_(k * (m - 1), m))} = ${fh(ans)}`],
          verify: v => nr(v.toNumber(), rk4((t) => k * Math.exp(-t), 0, x0, Math.log(m))) });
    }
    const cs = Math.random() < 0.4 ? [nz(-4, 4), ri(-6, 6)] : [3 * nz(-2, 2), 2 * ri(-3, 3), ri(-5, 5)], T = ri(1, 4), ans = F_(x0).add(defInt(cs, 0, T)), A = antiCs(cs);
    return qNum(`数直線上を動く点 P の、時刻 ${Ti} における速度が <i>v</i>(${Ti}) = ${tH(cs)} で、${Ti} = 0 のとき P の座標は ${nstr(x0)} である。${Ti} = ${T} のときの P の座標を求めなさい。`, ans,
      { idea: '時刻 t の位置は x(t) = x(0) + ∫₀ᵗ v(t) dt（向きもこめた位置の変化を足す）。', hint: `${intS('0', String(T), `(${tH(cs)})`, 't')} が、0 から ${T} までの位置の変化。`,
        steps: [`${intS('0', String(T), `(${tH(cs)})`, 't')} = ${brS(tH(A).replace(/ [+−] 0$/, ''), '0', String(T))} = ${fh(defInt(cs, 0, T))}`, `座標 = ${nstr(x0)} + ${par(defInt(cs, 0, T))} = ${fh(ans)}`],
      verify: v => nr(v.toNumber(), x0 + simp(polyF(cs), 0, T)) });
  },
  () => {   // 向きが変わる運動：位置の変化と道のり
    let cs, roots, T;
    if (Math.random() < 0.4) {   // v = p − q t（投げ上げのような運動）
      const q = pick([2, 4, 6, 10]), s = ri(1, 3); T = ri(s + 1, s + 2); cs = [-q, q * s]; roots = [s];
    } else {
      const k = pick([1, 1, 2, -1]); let al, be;
      do { al = ri(0, 2); be = ri(al + 1, al + 3); T = ri(Math.max(al, 1), be + 2); } while (!(al > 0 && al < T) && !(be < T));
      cs = [k, -k * (al + be), k * al * be]; roots = [al, be];
    }
    const A = antiCs(cs), pts = [0, ...roots.filter(r => r > 0 && r < T), T];
    let dist = F_(0); for (let i = 0; i + 1 < pts.length; i++) dist = dist.add(pEv(A, pts[i + 1]).sub(pEv(A, pts[i])).abs());
    const disp = pEv(A, T).sub(pEv(A, 0)), vf = polyF(cs), inner = pts.slice(1, -1);
    const numRoots = cs.length === 2 ? [-cs[1] / cs[0]] : quadRoots(cs[0], cs[1], cs[2]).map(z => z[0]);
    const splits = [0, ...numRoots.filter(r => r > 1e-9 && r < T - 1e-9).sort((u, w) => u - w), T];
    return qMulti(`数直線上を動く点 P の、時刻 ${Ti} における速度が <i>v</i>(${Ti}) = ${tH(cs)} である。${Ti} = 0 から ${Ti} = ${T} までの、P の位置の変化量と、P が動いた道のりを求めなさい。`,
      [{ label: '位置の変化量', answer: disp }, { label: '道のり', answer: dist }],
      { idea: '位置の変化量は ∫ v dt（向きこみ）、道のりは ∫ |v| dt。v の符号が変わる時刻で区間を分ける。', hint: `<i>v</i>(${Ti}) = 0 となるのは ${Ti} = ${roots.map(nstr).join('，')}。${inner.length ? `${Ti} = ${inner.join('，')} で向きが変わるよ。` : ''}`,
        steps: [`位置の変化量 = ${intS('0', String(T), `(${tH(cs)})`, 't')} = ${fh(disp)}`, `道のり = ${pts.slice(0, -1).map((p, i) => `|${intS(String(p), String(pts[i + 1]), '<i>v</i>', 't')}|`).join(' + ')}`,
          `= ${pts.slice(0, -1).map((p, i) => fh(pEv(A, pts[i + 1]).sub(pEv(A, p)).abs())).join(' + ')} = ${fh(dist)}`],
        verify: ([d, L]) => { let s = 0; for (let i = 0; i + 1 < splits.length; i++) s += Math.abs(simp(vf, splits[i], splits[i + 1])); return nr(d.toNumber(), simp(vf, 0, T)) && nr(L.toNumber(), s); } });
  },
  () => {   // v = a sin t ／ a cos t：位置の変化量と道のり
    const a = ri(1, 4), sn = Math.random() < 0.5, n = sn ? ri(3, 6) : ri(2, 6), T = n * Math.PI / 2;
    const md = ((n % 4) + 4) % 4, disp = sn ? F_(a * (1 - [1, 0, -1, 0][md])) : F_(a * [0, 1, 0, -1][md]), dist = F_(a * n);
    const vf = t => a * (sn ? Math.sin(t) : Math.cos(t)), body = `${cf(a)}${sn ? 'sin' : 'cos'} ${Ti}`;
    return qMulti(`数直線上を動く点 P の、時刻 ${Ti} における速度が <i>v</i>(${Ti}) = ${body} である。${Ti} = 0 から ${Ti} = ${piF(n, 2)} までの、P の位置の変化量と、P が動いた道のりを求めなさい。`,
      [{ label: '位置の変化量', answer: disp }, { label: '道のり', answer: dist }],
      { idea: '位置の変化量は ∫ v dt、道のりは ∫ |v| dt。|sin t|・|cos t| のグラフは π/2 ごとに同じ形の山が繰り返し、1つの山の面積は 1。', hint: `${intS('0', piF(1, 2), `${sn ? 'sin' : 'cos'} ${Ti}`, 't')} = 1。0 から ${piF(n, 2)} までに、そのような部分が ${n} 個あるよ。`,
        steps: [`位置の変化量 = ${brS(`${sn ? MINUS : ''}${cf(a)}${sn ? 'cos' : 'sin'} ${Ti}`, '0', piF(n, 2))} = ${fh(disp)}`, `道のり = ${intS('0', piF(n, 2), `|${body}|`, 't')} = ${a} × ${n} = ${fh(dist)}`],
        verify: ([d, L]) => { let s = 0; for (let i = 0; i < n; i++) s += Math.abs(simp(vf, i * Math.PI / 2, (i + 1) * Math.PI / 2)); return nr(d.toNumber(), simp(vf, 0, T)) && nr(L.toNumber(), s); } });
  },
  () => {   // 平面上の運動の道のり
    if (Math.random() < 0.6) {   // x = k t²，y = k(t − t³/3) → 速さ k(1 + t²)
      const k = ri(1, 3), T = ri(1, 3), L = F_(k * T).add(F_(k * T ** 3, 3));
      const fx = t => k * t * t, fy = t => k * (t - t ** 3 / 3);
      const yH = lcH([[k, Ti], [F_(-k, 3), `${Ti}<sup>3</sup>`]]);
      return qNum(`座標平面上を動く点 P の、時刻 ${Ti} における座標が (${X}, ${Y}) = (${cf(k)}${Ti}<sup>2</sup>, ${yH}) である。${Ti} = 0 から ${Ti} = ${T} までに P が動いた道のりを求めなさい。`, L,
        { idea: '平面上の運動の速さは |v| = √{(dx/dt)² + (dy/dt)²}、道のりは ∫ |v| dt。', hint: `<i>dx</i>/<i>dt</i> = ${2 * k}${Ti}，<i>dy</i>/<i>dt</i> = ${cf(k)}(1 ${MINUS} ${Ti}<sup>2</sup>)。2乗して足すと ${cf(k * k)}(1 + ${Ti}<sup>2</sup>)<sup>2</sup> になるよ。`,
          steps: [`速さ = √{${4 * k * k}${Ti}<sup>2</sup> + ${cf(k * k)}(1 ${MINUS} ${Ti}<sup>2</sup>)<sup>2</sup>} = ${k === 1 ? '' : k + '('}1 + ${Ti}<sup>2</sup>${k === 1 ? '' : ')'}`, `道のり = ${intS('0', String(T), `${cf(k)}(1 + ${Ti}<sup>2</sup>)`, 't')} = ${brS(`${k === 1 ? '' : k + '('}${Ti} + ${fracHTML(`${Ti}<sup>3</sup>`, '3')}${k === 1 ? '' : ')'}`, '0', String(T))} = ${fh(L)}`],
          verify: v => nr(v.toNumber(), arcLen(fx, fy, 0, T)) });
    }
    const r = ri(1, 5), m = ri(2, 6), T = ri(1, 2 * m), L = F_(r * T, m);   // 円周上の等速運動
    const fx = t => r * Math.cos(Math.PI * t / m), fy = t => r * Math.sin(Math.PI * t / m), ang = `${fracHTML('π', String(m))}${Ti}`;
    return qNum(`座標平面上を動く点 P の、時刻 ${Ti} における座標が (${X}, ${Y}) = (${r === 1 ? '' : r}cos ${ang}, ${r === 1 ? '' : r}sin ${ang}) である。${Ti} = 0 から ${Ti} = ${T} までに P が動いた道のりを求めなさい。`, L,
      { post: 'π', idea: '速さ |v| = √{(dx/dt)² + (dy/dt)²} がいつも一定（等速円運動）。道のり = 速さ × 時間。', hint: `<i>dx</i>/<i>dt</i> = ${MINUS}${piH(F_(r, m))} sin ${ang}，<i>dy</i>/<i>dt</i> = ${piH(F_(r, m))} cos ${ang}。2乗して足そう。`,
        steps: [`速さ = √{(<i>dx</i>/<i>dt</i>)<sup>2</sup> + (<i>dy</i>/<i>dt</i>)<sup>2</sup>} = ${piH(F_(r, m))}（一定）`, `道のり = ${piH(F_(r, m))} × ${T} = ${piH(L)}`],
        verify: v => nr(v.toNumber() * Math.PI, arcLen(fx, fy, 0, T)) });
  });

// ---------------- T5-8-5 微分方程式 ----------------
const CS = [0.9, 2.3, -1.6], XS = [0.31, 0.77, 1.13];
/** 関数の族 f(C, x) が y′ = rhs(x, y) をみたすか（数値微分で確かめる） */
const famOk = (f, rhs) => CS.every(C => XS.every(x => { const g = u => f(C, u), d = dnum(g, x), r = rhs(x, g(x)); return isFinite(d) && Math.abs(d - r) <= 1e-6 * Math.max(1, Math.abs(r)); }));
const fam = (html, f) => ({ html: `${Y} = ${html}`, key: 'F' + html, f });
gen('T5-8-5',
  () => {   // 一般解を選ぶ
    const t = pick([0, 1, 2, 3, 4]); let ode, rhs, right, wr, hintH;
    if (t === 0) {   // y′ = ky
      const k = pick([2, 3, -2, -3, 4]); ode = `${YP} = ${cf(k)}${Y}`; rhs = (x, y) => k * y;
      right = fam(`${CC}${ex(k)}`, (C, x) => C * Math.exp(k * x)); hintH = `${fracHTML('<i>dy</i>', Y)} = ${cf(k)}<i>dx</i> と分けて両辺を積分すると log|${Y}| = ${cf(k)}${X} + (定数)。`;
      wr = [fam(`${ex(k)} + ${CC}`, (C, x) => Math.exp(k * x) + C), fam(`${CC}${ex(-k)}`, (C, x) => C * Math.exp(-k * x)), fam(`${CC}${X}<sup>${k}</sup>`, (C, x) => C * x ** k), fam(`${cf(k)}${X} + ${CC}`, (C, x) => k * x + C), fam(`${fracHTML('1', String(Math.abs(k)))}${k < 0 ? MINUS : ''}${CC}${ex(1)}`, (C, x) => C * Math.exp(x))];
    } else if (t === 1) {   // y′ = 2a x y
      const a = pick([1, 2, -1, 3]); ode = `${YP} = ${cf(2 * a)}${X}${Y}`; rhs = (x, y) => 2 * a * x * y;
      const ax2 = `${cf(a)}${X}<sup>2</sup>`;
      right = fam(`${CC}${EE}<sup>${ax2}</sup>`, (C, x) => C * Math.exp(a * x * x)); hintH = `${fracHTML('<i>dy</i>', Y)} = ${cf(2 * a)}${X} <i>dx</i> と分けて両辺を積分しよう。`;
      wr = [fam(`${EE}<sup>${ax2}</sup> + ${CC}`, (C, x) => Math.exp(a * x * x) + C), fam(`${CC}${ex(2 * a)}`, (C, x) => C * Math.exp(2 * a * x)), fam(`${CC}${X}${EE}<sup>${ax2}</sup>`, (C, x) => C * x * Math.exp(a * x * x)), fam(`${ax2} + ${CC}`, (C, x) => a * x * x + C)];
    } else if (t === 2) {   // x y′ = n y
      const n = pick([2, 3, -1, -2]); ode = `${X}${YP} = ${cf(n)}${Y}（${X} &gt; 0）`; rhs = (x, y) => n * y / x;
      right = fam(xpow(n, CC), (C, x) => C * x ** n); hintH = `${fracHTML('<i>dy</i>', Y)} = ${fracHTML(String(n).replace('-', MINUS), X)} <i>dx</i> と分けて積分すると log|${Y}| = ${cf(n)}log ${X} + (定数)。`;
      wr = [fam(`${xpow(n)} + ${CC}`, (C, x) => x ** n + C), fam(xpow(n + 1, CC), (C, x) => C * x ** (n + 1)), fam(`${CC}${ex(n)}`, (C, x) => C * Math.exp(n * x)), fam(`${cf(n)}${X} + ${CC}`, (C, x) => n * x + C)];
    } else if (t === 3) {   // y′ = ±y²
      const s = pick([1, -1]); ode = `${YP} = ${s < 0 ? MINUS : ''}${Y}<sup>2</sup>`; rhs = (x, y) => s * y * y;
      const H = sg => `${sg < 0 ? MINUS : ''}${fracHTML('1', `${X} + ${CC}`)}`;
      right = fam(H(-s), (C, x) => -s / (x + C)); hintH = `${fracHTML('<i>dy</i>', `${Y}<sup>2</sup>`)} = ${s < 0 ? MINUS : ''}<i>dx</i> と分けて積分しよう。∫${fracHTML('1', `${Y}<sup>2</sup>`)} <i>dy</i> = ${MINUS}${fracHTML('1', Y)}。`;
      wr = [fam(H(s), (C, x) => s / (x + C)), fam(`${s < 0 ? MINUS : ''}${fracHTML(`${X}<sup>3</sup>`, '3')} + ${CC}`, (C, x) => s * x ** 3 / 3 + C), fam(`${CC}${ex(s)}`, (C, x) => C * Math.exp(s * x)), fam(`${fracHTML(CC, X)}`, (C, x) => C / x)];
    } else {   // y′ = k(y − m)
      const k = pick([2, 3, -2, -1]), m = nz(-5, 5), mh = `${m < 0 ? '+' : MINUS} ${Math.abs(m)}`;
      ode = `${YP} = ${cf(k)}(${Y} ${mh})`; rhs = (x, y) => k * (y - m);
      right = fam(`${nstr(m)} + ${CC}${ex(k)}`, (C, x) => m + C * Math.exp(k * x)); hintH = `<i>z</i> = ${Y} ${mh} とおくと <i>z</i>′ = ${cf(k)}<i>z</i>。<i>z</i>′ = <i>kz</i> の解は <i>z</i> = ${CC}${EE}<sup><i>kx</i></sup>。`;
      wr = [fam(`${CC}${ex(k)} ${m < 0 ? '+' : MINUS} ${Math.abs(m)}`, (C, x) => C * Math.exp(k * x) - m), fam(`${nstr(m)} + ${ex(k)} + ${CC}`, (C, x) => m + Math.exp(k * x) + C), fam(`${CC}${ex(k)}`, (C, x) => C * Math.exp(k * x)), fam(`${nstr(m)}${X} + ${CC}${ex(k)}`, (C, x) => m * x + C * Math.exp(k * x))];
    }
    const ok = w => famOk(w.f, rhs);
    return qChoice(`微分方程式 ${ode} の一般解を選びなさい（${CC} は任意の定数）。`, right, shuffle(wr.filter(w => !ok(w))),
      { verifyOpt: ok, idea: '一般解は、任意の定数 C を含む「すべての解」の形。選んだ式を微分して、もとの方程式に代入して確かめるとよい。変数分離形は dy/y = (x の式) dx のように分けて両辺を積分する。',
        hint: hintH,
        steps: [`答え：${right.html}`, `確かめ：微分して ${ode.replace(/（.*）/, '')} に代入すると成り立つ`] });
  },
  () => {   // 微分方程式を満たす関数を選ぶ（2階も含む）
    const t = pick([0, 1, 2]), XT = [0.31, 0.77, 1.13, -0.52]; let ode, res, right, wr, hintB;
    const opt = (html, f) => ({ html: `${Y} = ${html}`, key: 'G' + html, f });
    if (t === 0) {   // y″ = −w²y
      const w = pick([2, 3]), A = nz(-3, 3), B = nz(-3, 3);
      ode = `${Y}″ = ${MINUS}${w * w}${Y}`; hintB = `それぞれ2回微分して、${Y}″ が ${MINUS}${w * w}${Y} になるか調べよう。(sin ${w}${X})″ = ${MINUS}${w * w}sin ${w}${X}。`; res = f => XT.every(x => { const r = -w * w * f(x); return Math.abs(d2num(f, x) - r) <= 1e-5 * Math.max(1, Math.abs(r)); });
      right = opt(lcH([[A, `sin ${w}${X}`], [B, `cos ${w}${X}`]]), x => A * Math.sin(w * x) + B * Math.cos(w * x));
      wr = [opt(`${cf(A)}sin ${w * w}${X}`, x => A * Math.sin(w * w * x)), opt(`${cf(A)}${ex(w)}`, x => A * Math.exp(w * x)), opt(lcH([[A, `sin ${X}`], [B, `cos ${X}`]]), x => A * Math.sin(x) + B * Math.cos(x)), opt(`${cf(A)}${X} sin ${w}${X}`, x => A * x * Math.sin(w * x))];
    } else if (t === 1) {   // y″ = w²y
      const w = pick([1, 2, 3]), A = nz(-3, 3), B = nz(-3, 3);
      ode = `${Y}″ = ${cf(w * w)}${Y}`; hintB = `それぞれ2回微分して、${Y}″ が ${cf(w * w)}${Y} になるか調べよう。(${ex(w)})″ = ${cf(w * w)}${ex(w)}。`; res = f => XT.every(x => { const r = w * w * f(x); return Math.abs(d2num(f, x) - r) <= 1e-5 * Math.max(1, Math.abs(r)); });
      right = opt(lcH([[A, ex(w)], [B, ex(-w)]]), x => A * Math.exp(w * x) + B * Math.exp(-w * x));
      wr = [opt(`${cf(A)}sin ${cf(w)}${X}`, x => A * Math.sin(w * x)), opt(`${cf(A)}${ex(w + 1)}`, x => A * Math.exp((w + 1) * x)), opt(`${cf(A)}${X}${ex(w)}`, x => A * x * Math.exp(w * x)), opt(lcH([[A, ex(w)], [B, '']]), x => A * Math.exp(w * x) + B)];
    } else {   // y′ + y = x
      const C0 = nz(-4, 4);
      ode = `${YP} + ${Y} = ${X}`; hintB = `それぞれ ${YP} を求めて、${YP} + ${Y} が ${X} になるか調べよう。`; res = f => XT.every(x => { const r = x - f(x); return Math.abs(dnum(f, x) - r) <= 1e-6 * Math.max(1, Math.abs(r)); });
      right = opt(lcH([[1, X], [-1, ''], [C0, ex(-1)]]), x => x - 1 + C0 * Math.exp(-x));
      wr = [opt(lcH([[1, X], [C0, ex(-1)]]), x => x + C0 * Math.exp(-x)), opt(lcH([[1, X], [-1, ''], [C0, ex(1)]]), x => x - 1 + C0 * Math.exp(x)), opt(lcH([[C0, `${X}${ex(-1)}`]]), x => C0 * x * Math.exp(-x)), opt(lcH([[1, X], [1, ''], [C0, ex(-1)]]), x => x + 1 + C0 * Math.exp(-x))];
    }
    const ok = o => res(o.f);
    return qChoice(`次の関数のうち、微分方程式 ${ode} を満たすものを選びなさい。`, right, shuffle(wr.filter(w => !ok(w))),
      { verifyOpt: ok, idea: '関数が微分方程式を満たすかは、実際に微分して代入し、すべての x で等式が成り立つかを確かめる。',
        hint: hintB,
        steps: [`答え：${right.html}`, `微分して代入すると ${ode} が成り立つ`] });
  },
  () => {   // 定数 C を消去してできる微分方程式を選ぶ
    const t = pick([0, 1, 2, 3, 4]); let famH, f;
    if (t === 0) { const k = pick([2, 3, -2, -1]); famH = `${CC}${ex(k)}`; f = (C, x) => C * Math.exp(k * x); }
    else if (t === 1) { const n = pick([2, 3, -1]); famH = xpow(n, CC); f = (C, x) => C * x ** n; }
    else if (t === 2) { const a = nz(-3, 3); famH = `${cf(a)}${X}<sup>2</sup> + ${CC}`; f = (C, x) => a * x * x + C; }
    else if (t === 3) { const a = pick([1, 2, -1]); famH = `${CC}${EE}<sup>${cf(a)}${X}<sup>2</sup></sup>`; f = (C, x) => C * Math.exp(a * x * x); }
    else { const k = pick([2, 3, -1]), m = nz(-4, 4); famH = `${CC}${ex(k)} ${m < 0 ? MINUS : '+'} ${Math.abs(m)}`; f = (C, x) => C * Math.exp(k * x) + m; }
    const c1 = nz(-3, 3), c2 = pick([2, 3]), c3 = nz(-4, 4);
    const pool = [
      [`${YP} = ${cf(c1)}${Y}`, (x, y) => c1 * y], [`${YP} = ${cf(-c1)}${Y}`, (x, y) => -c1 * y], [`${YP} = ${cf(c1)}${X}`, (x, y) => c1 * x], [`${YP} = ${cf(2 * c1)}${X}`, (x, y) => 2 * c1 * x],
      [`${YP} = ${Y} ${c3 < 0 ? MINUS : '+'} ${Math.abs(c3)}`, (x, y) => y + c3], [`${X}${YP} = ${cf(c2)}${Y}`, (x, y) => c2 * y / x], [`${X}${YP} = ${MINUS}${Y}`, (x, y) => -y / x], [`${YP} = ${cf(2 * c1)}${X}${Y}`, (x, y) => 2 * c1 * x * y],
      [`${YP} = ${cf(c1)}(${Y} ${c3 < 0 ? '+' : MINUS} ${Math.abs(c3)})`, (x, y) => c1 * (y - c3)], [`${YP} = ${Y}<sup>2</sup>`, (x, y) => y * y],
    ];
    // その族にちょうど合う式（正解）を作る
    let right;
    if (t === 0) { const k = Math.round(Math.log(f(1, 1))); right = [`${YP} = ${cf(k)}${Y}`, (x, y) => k * y]; }
    else if (t === 1) { const n = Math.round(Math.log(f(1, 2)) / Math.log(2)); right = [`${X}${YP} = ${cf(n)}${Y}`, (x, y) => n * y / x]; }
    else if (t === 2) { const a = f(0, 1); right = [`${YP} = ${cf(2 * a)}${X}`, (x, y) => 2 * a * x]; }
    else if (t === 3) { const a = Math.round(Math.log(f(1, 1))); right = [`${YP} = ${cf(2 * a)}${X}${Y}`, (x, y) => 2 * a * x * y]; }
    else { const m = f(0, 0), k = Math.round(Math.log(f(1, 1) - m)); right = [`${YP} = ${cf(k)}(${Y} ${m < 0 ? '+' : MINUS} ${Math.abs(m)})`, (x, y) => k * (y - m)]; }
    const mk = ([html, rhs]) => ({ html, key: 'D' + html, rhs }), ok = o => famOk(f, o.rhs);
    return qChoice(`${CC} を任意の定数とする関数 ${Y} = ${famH}${t === 1 ? `（${X} &gt; 0）` : ''} から、${CC} を消去してできる微分方程式を選びなさい。`, mk(right), shuffle(pool.map(mk).filter(o => !ok(o))),
      { verifyOpt: ok, idea: '両辺を x で微分し、もとの式と組み合わせて C を消す。その微分方程式の一般解がもとの関数になる。',
        hint: `${YP} を求めて、${CC} を含む部分を ${Y}${t === 2 ? ' に関係なく ' + X : ''} で表そう。`,
        steps: [`${YP} を計算して ${CC} を消すと ${right[0]}`] });
  });

// ---------------- T5-8-6 微分方程式の解 ----------------
gen('T5-8-6',
  () => {   // y′ = ky + c，y(0) = a → y(log m)
    const k = pick([1, 2, 3, -1, -2]), c = Math.random() < 0.4 ? 0 : nz(-6, 6), a = nz(-5, 5), m = pick(k === 3 ? [2] : [2, 3]);
    const h = F_(c, k), A0 = F_(a).add(h), ans = A0.mul(mpow(m, k)).sub(h);
    if (A0.n === 0) return null;
    const ode = `${YP} = ${lcH([[k, Y], [c, '']])}`, yh = h.isNeg() ? ` ${MINUS} ${fh(h.neg())}` : ` + ${fh(h)}`, mh = h.isNeg() ? ` + ${fh(h.neg())}` : ` ${MINUS} ${fh(h)}`;
    return qNum(`微分方程式 ${ode} の解で、${X} = 0 のとき ${Y} = ${nstr(a)} となるものを ${Y} = <i>f</i>(${X}) とする。<i>f</i>(log ${m}) の値を求めなさい。`, ans,
      { idea: c ? 'y′ = ky + c = k(y + c/k) と変形し、z = y + c/k とおくと z′ = kz。だから y + c/k = Ce^(kx)。初期条件で C を決める。' : 'y′ = ky の解は y = Ce^(kx)。初期条件で C を決める。',
        hint: `${c && k !== 1 ? `${YP} = ${cf(k)}(${Y}${yh}) と変形すると、` : ''}${Y}${c ? yh : ''} = ${CC}${ex(k)}。${X} = 0 を入れて ${CC} を決め、${EE}<sup>${cf(k)}log ${m}</sup> = ${fh(mpow(m, k))} を使おう。`,
        steps: [`${Y}${c ? yh : ''} = ${CC}${ex(k)}，${X} = 0 で ${CC} = ${fh(A0)}`, `<i>f</i>(${X}) = ${cfF(A0)}${ex(k)}${c ? mh : ''}`, `<i>f</i>(log ${m}) = ${fh(A0)} × ${fh(mpow(m, k))}${c ? mh : ''} = ${fh(ans)}`],
        verify: v => nr(v.toNumber(), rk4((x, y) => k * y + c, 0, a, Math.log(m))) });
  },
  () => {   // 変数分離形
    const t = pick([0, 1, 2, 3]);
    if (t <= 1) {   // dy/dx = ±x/y
      const [p, q, r] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]]), [u, w] = Math.random() < 0.5 ? [p, q] : [q, p];
      if (t === 0) {   // y = √(x² + a²)：a = u, x = w → r
        return qNum(`微分方程式 ${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${fracHTML(X, Y)} の解で、${X} = 0 のとき ${Y} = ${u} となるものについて、${X} = ${w} のときの ${Y} の値を求めなさい。`, F_(r),
          { idea: '変数分離形：y dy = x dx と分けて両辺を積分する。', hint: `${Y} <i>dy</i> = ${X} <i>dx</i> を積分すると ${fracHTML(`${Y}<sup>2</sup>`, '2')} = ${fracHTML(`${X}<sup>2</sup>`, '2')} + ${CC}。`,
            steps: [`${Y}<sup>2</sup> = ${X}<sup>2</sup> + 2${CC}，${X} = 0，${Y} = ${u} から ${Y}<sup>2</sup> = ${X}<sup>2</sup> + ${u * u}`, `${Y} &gt; 0 なので ${Y} = √(${X}<sup>2</sup> + ${u * u})，${X} = ${w} で ${Y} = √${r * r} = ${r}`],
            verify: v => nr(v.toNumber(), rk4((x, y) => x / y, 0, u, w)) });
      }
      return qNum(`微分方程式 ${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${MINUS}${fracHTML(X, Y)} の解で、${X} = 0 のとき ${Y} = ${r} となるものについて、${X} = ${w} のときの ${Y} の値を求めなさい。`, F_(u),
        { idea: '変数分離形：y dy = −x dx と分けて両辺を積分する。解の曲線は原点を中心とする円になる。', hint: `${Y} <i>dy</i> = ${MINUS}${X} <i>dx</i> を積分すると ${X}<sup>2</sup> + ${Y}<sup>2</sup> = (定数)。`,
          steps: [`${X}<sup>2</sup> + ${Y}<sup>2</sup> = ${CC}，${X} = 0，${Y} = ${r} から ${CC} = ${r * r}`, `${Y} &gt; 0 なので ${Y} = √(${r * r} ${MINUS} ${X}<sup>2</sup>)，${X} = ${w} で ${Y} = √${u * u} = ${u}`],
          verify: v => nr(v.toNumber(), rk4((x, y) => -x / y, 0, r, w)) });
    }
    if (t === 2) {   // dy/dx = y²，y(0) = 1/n → y = 1/(n − x)
      const n = ri(2, 5); let b; do { b = ri(-3, n - 1); } while (b === 0);
      return qNum(`微分方程式 ${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${Y}<sup>2</sup> の解で、${X} = 0 のとき ${Y} = ${fracHTML('1', String(n))} となるものについて、${X} = ${nstr(b)} のときの ${Y} の値を求めなさい。`, F_(1, n - b),
        { idea: '変数分離形：dy/y² = dx と分けて両辺を積分する。', hint: `∫${fracHTML('<i>dy</i>', `${Y}<sup>2</sup>`)} = ∫<i>dx</i> から ${MINUS}${fracHTML('1', Y)} = ${X} + ${CC}。`,
          steps: [`${MINUS}${fracHTML('1', Y)} = ${X} + ${CC}，${X} = 0 で ${CC} = ${MINUS}${n}`, `${Y} = ${fracHTML('1', `${n} ${MINUS} ${X}`)}，${X} = ${nstr(b)} で ${Y} = ${fh(F_(1, n - b))}`],
          verify: v => nr(v.toNumber(), rk4((x, y) => y * y, 0, 1 / n, b)) });
    }
    const a = nz(-5, 5), c = pick([1, 2]);   // dy/dx = 2c x y，y(0) = a → y(1) = a e^c
    return qNum(`微分方程式 ${fracHTML('<i>dy</i>', '<i>dx</i>')} = ${cf(2 * c)}${X}${Y} の解で、${X} = 0 のとき ${Y} = ${nstr(a)} となるものについて、${X} = 1 のときの ${Y} の値を求めなさい。`, F_(a),
      { post: c === 1 ? EE : `${EE}<sup>${c}</sup>`, idea: `変数分離形：dy/y = ${2 * c}x dx と分けて両辺を積分すると log|y| = ${c === 1 ? '' : c}x² + (定数)、y = Ce^(${c === 1 ? '' : c}x²)。`, hint: `${fracHTML('<i>dy</i>', Y)} = ${cf(2 * c)}${X} <i>dx</i> を積分しよう。`,
        steps: [`log|${Y}| = ${cf(c)}${X}<sup>2</sup> + (定数) → ${Y} = ${CC}${EE}<sup>${cf(c)}${X}<sup>2</sup></sup>`, `${X} = 0 で ${CC} = ${nstr(a)}，${X} = 1 で ${Y} = ${cf(a)}${c === 1 ? EE : `${EE}<sup>${c}</sup>`}`],
        verify: v => nr(v.toNumber() * Math.exp(c), rk4((x, y) => 2 * c * x * y, 0, a, 1)) });
  },
  () => {   // 文章題：冷却・増殖・半減期
    const t = pick([0, 1, 2]), askTime = Math.random() < 0.5;
    if (t === 0) {   // ニュートンの冷却
      const Aroom = pick([15, 20, 25]), [r, D] = pick([[F_(1, 2), 40], [F_(1, 2), 64], [F_(1, 2), 80], [F_(2, 3), 54], [F_(2, 3), 81], [F_(1, 3), 54], [F_(1, 3), 81]]);
      const t1 = pick([5, 10, 15, 20]), T0 = Aroom + D, T1 = F_(Aroom).add(r.mul(F_(D))), maxN = r.d === 2 ? (D === 40 ? 3 : 4) : 3;
      const n = ri(2, maxN), Tn = F_(Aroom).add(r.pow(n).mul(F_(D)));
      if (!Tn.isInt() || !T1.isInt()) return null;
      const k = -Math.log(r.toNumber()) / t1, sim = tt => rk4((s, T) => -k * (T - Aroom), 0, T0, tt);
      const stem = `室温 ${Aroom}℃ の部屋に ${T0}℃ の湯を置いた。湯の温度 <i>T</i>（℃）は、時刻 ${Ti}（分）について ${fracHTML('<i>dT</i>', '<i>dt</i>')} = ${MINUS}<i>k</i>(<i>T</i> ${MINUS} ${Aroom})（<i>k</i> は正の定数）に従って下がり、${t1} 分後に ${fh(T1)}℃ になった。`;
      const common = { idea: 'z = T − 室温 とおくと z′ = −kz なので、T − 室温 = (T₀ − 室温)e^(−kt)。同じ時間がたつごとに、室温との差が同じ割合で減る。',
        hint: `室温との差は ${D}℃ → ${fh(F_(D).mul(r))}℃ で、${t1} 分ごとに ${fh(r)} 倍になるよ。` };
      if (askTime) return qNum(`${stem}湯の温度が ${fh(Tn)}℃ になるのは、置いてから何分後か求めなさい。`, F_(n * t1),
        Object.assign({ post: ' 分後', steps: [`<i>T</i> ${MINUS} ${Aroom} = ${D}${EE}<sup>${MINUS}<i>kt</i></sup>，${EE}<sup>${MINUS}${t1}<i>k</i></sup> = ${fh(r)}`, `${fh(Tn)} ${MINUS} ${Aroom} = ${D} × (${fh(r)})<sup>${n}</sup> なので ${Ti} = ${t1} × ${n} = ${n * t1}`] }, common,
          { verify: v => nr(sim(v.toNumber()), Tn.toNumber()) }));
      return qNum(`${stem}置いてから ${n * t1} 分後の湯の温度を求めなさい。`, Tn,
        Object.assign({ post: '℃', steps: [`<i>T</i> ${MINUS} ${Aroom} = ${D}${EE}<sup>${MINUS}<i>kt</i></sup>，${EE}<sup>${MINUS}${t1}<i>k</i></sup> = ${fh(r)}`, `${Ti} = ${n * t1} で <i>T</i> = ${Aroom} + ${D} × (${fh(r)})<sup>${n}</sup> = ${fh(Tn)}`] }, common,
          { verify: v => nr(v.toNumber(), sim(n * t1)) }));
    }
    if (t === 1) {   // 細菌の増殖
      const N0 = pick([100, 200, 300, 500]), q = pick([2, 3]), t1 = pick([2, 3, 4, 5]), n = ri(2, 3), Nn = N0 * q ** n, k = Math.log(q) / t1, sim = tt => rk4((s, N) => k * N, 0, N0, tt);
      const stem = `ある細菌の数 <i>N</i> は、時刻 ${Ti}（時間）について ${fracHTML('<i>dN</i>', '<i>dt</i>')} = <i>kN</i>（<i>k</i> は正の定数）に従って増える。はじめ ${N0} 個で、${t1} 時間後に ${N0 * q} 個になった。`;
      const common = { idea: 'dN/dt = kN の解は N = N₀e^(kt)。同じ時間がたつごとに同じ倍率で増える。', hint: `${t1} 時間ごとに ${q} 倍になるよ（${EE}<sup>${t1}<i>k</i></sup> = ${q}）。` };
      if (askTime) return qNum(`${stem}細菌の数が ${Nn} 個になるのは何時間後か求めなさい。`, F_(n * t1),
        Object.assign({ post: ' 時間後', steps: [`<i>N</i> = ${N0}${EE}<sup><i>kt</i></sup>，${EE}<sup>${t1}<i>k</i></sup> = ${q}`, `${Nn} = ${N0} × ${q}<sup>${n}</sup> なので ${Ti} = ${t1} × ${n} = ${n * t1}`] }, common,
          { verify: v => nr(sim(v.toNumber()), Nn) }));
      return qNum(`${stem}${n * t1} 時間後の細菌の数を求めなさい。`, F_(Nn),
        Object.assign({ post: ' 個', steps: [`<i>N</i> = ${N0}${EE}<sup><i>kt</i></sup>，${EE}<sup>${t1}<i>k</i></sup> = ${q}`, `${Ti} = ${n * t1} で <i>N</i> = ${N0} × ${q}<sup>${n}</sup> = ${Nn}`] }, common,
          { verify: v => nr(v.toNumber(), sim(n * t1)) }));
    }
    const M0 = pick([80, 96, 160, 200, 240]), h = pick([5, 8, 10, 30]), n = ri(2, 4), Mn = F_(M0, 2 ** n), k = Math.log(2) / h, sim = tt => rk4((s, M) => -k * M, 0, M0, tt);   // 半減期
    const stem = `放射性物質の量 <i>M</i>（g）は、時刻 ${Ti}（年）について ${fracHTML('<i>dM</i>', '<i>dt</i>')} = ${MINUS}<i>kM</i>（<i>k</i> は正の定数）に従って減り、半減期（量が半分になるまでの時間）は ${h} 年である。はじめの量は ${M0} g である。`;
    const common = { idea: 'dM/dt = −kM の解は M = M₀e^(−kt)。半減期ごとに量は 1/2 倍になる。', hint: `${h} 年ごとに ${fracHTML('1', '2')} 倍になるよ（${EE}<sup>${MINUS}${h}<i>k</i></sup> = ${fracHTML('1', '2')}）。` };
    if (askTime) return qNum(`${stem}量が ${fh(Mn)} g になるのは何年後か求めなさい。`, F_(n * h),
      Object.assign({ post: ' 年後', steps: [`<i>M</i> = ${M0}${EE}<sup>${MINUS}<i>kt</i></sup>`, `${fh(Mn)} = ${M0} × (${fracHTML('1', '2')})<sup>${n}</sup> なので ${Ti} = ${h} × ${n} = ${n * h}`] }, common,
        { verify: v => nr(sim(v.toNumber()), Mn.toNumber()) }));
    return qNum(`${stem}${n * h} 年後の量を求めなさい。`, Mn,
      Object.assign({ post: ' g', steps: [`<i>M</i> = ${M0}${EE}<sup>${MINUS}<i>kt</i></sup>`, `${Ti} = ${n * h} で <i>M</i> = ${M0} × (${fracHTML('1', '2')})<sup>${n}</sup> = ${fh(Mn)}`] }, common,
        { verify: v => nr(v.toNumber(), sim(n * h)) }));
  });
}

// ---- 節の問題を1問つくる ----
/** 節ごとの「考え方」と「ヒント」の文（問題に専用のものがないときに使う） */
const IDEAS = {}, HINTS = {};
function genSection(id, idx) {
  const s = SEC[id]; if (!s) return null;
  for (let k = 0; k < 80; k++) {
    const g = typeof idx === 'number' ? s.gens[idx % s.gens.length] : pick(s.gens);
    const p = g();
    if (!p) continue;
    if (p.kind === 'input' && p.answer && (p.answer.d > 36 || Math.abs(p.answer.n) > 400)) continue;
    if (k < 60 && ((p.figData && p.figData.ambig) || (p.hint && p.hint.data && p.hint.data.ambig))) continue;   // 文字がどの辺・角のものか紛らわしい図になったら、数を変えて作り直す（めったにない）
    p.sec = id; p.gi = s.gens.indexOf(g);
    if (/^T5-/.test(id)) tidy5p(p);
    const E = p.explain || (p.explain = {});
    E.idea = E.idea || IDEAS[id] || ''; E.steps = E.steps || []; E.rules = E.rules || [];
    if (!p.hint && HINTS[id]) p.hint = { text: HINTS[id], html: '', data: null };
    if (p.fig === undefined) { p.fig = ''; p.figData = null; }
    return tidyAll(p);
  }
  return null;
}
/** 確認テスト：その節の問題を n 問（できるだけ種類をばらけさせる） */
function checkSet(id, n = 3) {
  const s = SEC[id]; if (!s) return [];
  const order = shuffle([...Array(s.gens.length).keys()]);
  const out2 = [];
  for (let i = 0; i < n; i++) { const p = genSection(id, order[i % order.length]); if (p) out2.push(p); }
  return out2;
}
/** 答え合わせ（新旧どちらの形の問題も） */
function judgeAnswer(p, input) {
  if (p.kind === 'choice') return input === p.correct;
  if (p.kind === 'multi') return Array.isArray(input) && input.length === p.fields.length && p.fields.every((f, i) => input[i] && input[i].eq(f.answer));
  return !!input && input.eq(p.answer);   // 'input'（v1）と 'num'
}

// ---- 外に出すもの ----
const MathEngine = {
  version: '2.5.0',
  Fr, P, gcd, parseAnswer, valHTML, fracHTML, fh,
  genProblem, UNITS, UNIT_GENS,
  SEC, OUT, genSection, checkSet, judgeAnswer,
  hasSection: id => !!SEC[id], isOut: id => !!OUT[id],
};
root.MathEngine = MathEngine;
if (typeof module !== 'undefined' && module.exports) module.exports = MathEngine;
})(typeof window !== 'undefined' ? window : globalThis);
