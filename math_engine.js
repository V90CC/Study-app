/* math_engine.js  v2.1.3  (2026-12-11)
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
      if ((ctx.side === 'R' || ctx.afterOp) && n.v.isNeg() && !n.signed) nd = { ...n, forceParen: true };   // 演算記号の直後の負の数は必ずかっこ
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
  sub: 'ひき算は、ひく数の符号を変えてたし算になおす（−(−3)=+3）',
  mulSame: '同符号のかけ算・わり算 → 答えは正（＋）',
  mulDiff: '異符号のかけ算・わり算 → 答えは負（−）',
  divFrac: '分数でわるときは、逆数をかける',
  powEven: '(負の数)の偶数乗 → 正',
  powOdd: '(負の数)の奇数乗 → 負',
  powNeg: '−3² は「3² に − をつけたもの」。(−3)² とは別物',
  order: '計算の順序：かっこの中 → 累乗 → ×÷ → +−',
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
        { steps: [`反対の意味のことがらは、符号を反対にして表します。${cat.p} が + なら、${cat.n} は −。`] });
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
      { steps: ['逆数 = かけて 1 になる数。分子と分母を入れかえます（符号は同じ）。整数は 分母が 1 の分数と考えます。'], meta: { type: 'recip', ascii: toAscii(node) } });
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
  { id: 'u2', no: 2, title: '加法と減法', sub: 'たし算・ひき算' },
  { id: 'u3', no: 3, title: '乗法と除法', sub: 'かけ算・わり算・累乗・逆数' },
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
const par = fr => (fr instanceof Fr ? fr : new Fr(fr)).isNeg() ? `(${fh(fr)})` : fh(fr);   // 負ならかっこ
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
function qNum(stem, answer, o = {}) {
  return Object.assign({ id: 'q' + (++_pid), kind: 'num', stem, exprHTML: o.expr || '', answer, answerHTML: (o.pre ? o.pre + ' ' : '') + fh(answer, o.style) + (o.post || ''),
    pre: o.pre || '', post: o.post || '', style: o.style || 'frac' }, deco(o), o.extra || {}, { verify: o.verify });
}
function qMulti(stem, fields, o = {}) {
  return Object.assign({ id: 'q' + (++_pid), kind: 'multi', stem, exprHTML: o.expr || '', fields,
    answerHTML: fields.map(f => `${f.label} = ${fh(f.answer)}${f.post || ''}`).join('，') }, deco(o), { verify: o.verify });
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
  F.ray = (a, b, k1 = 0.25, k2 = 0.25, st) => { F.cmds.push({ t: 'ray', a, b, k1, k2, st }); return F; };   // a→b を両側に少しのばした線
  F.poly = (ns, st) => { for (let i = 0; i < ns.length; i++) F.seg(ns[i], ns[(i + 1) % ns.length], st); return F; };
  F.fillPoly = (ns, color) => { F.cmds.unshift({ t: 'fill', ns, color }); return F; };
  F.circ = (c, r, st) => { F.cmds.push({ t: 'circ', c, r, st }); F.ext.push([F.pts[c][0] - r, F.pts[c][1] - r], [F.pts[c][0] + r, F.pts[c][1] + r]); return F; };
  F.ell = (c, rx, ry, st, half) => { F.cmds.push({ t: 'ell', c, rx, ry, st, half }); F.ext.push([F.pts[c][0] - rx, F.pts[c][1] - ry], [F.pts[c][0] + rx, F.pts[c][1] + ry]); return F; };
  F.sector = (c, r, a0, a1, st) => { F.cmds.unshift({ t: 'sector', c, r, a0, a1, st }); F.ext.push([F.pts[c][0] - r, F.pts[c][1] - r], [F.pts[c][0] + r, F.pts[c][1] + r]); return F; };
  /** 角の印。a-o-b の角（reflex なら大きいほう）。label：文字（'64°'・'x' など）。v：その角の大きさ（検算用） */
  F.ang = (a, o2, b, label, v, opt = {}) => { F.cmds.push({ t: 'ang', li: F.labels.length, a, o: o2, b, label, color: opt.color || (opt.ans ? FC.ask : FC.given), reflex: !!opt.reflex, r: opt.r }); if (label) lab(label, 'ang'); if (v !== undefined) F.claims.push({ k: 'ang', p: [a, o2, b], v, reflex: !!opt.reflex, ans: !!opt.ans, lab: label || '' }); return F; };
  F.right = (a, o2, b) => { F.cmds.push({ t: 'rt', a, o: o2, b }); F.claims.push({ k: 'ang', p: [a, o2, b], v: 90 }); return F; };
  /** 長さの文字。v：長さ（図の中で共通の縮尺。検算用）。side：+1/−1 で文字を置く側 */
  F.len = (a, b, label, v, opt = {}) => { if (label) { F.cmds.push({ t: 'len', li: F.labels.length, a, b, label, side: opt.side, away: opt.away, color: opt.color || (opt.ans ? FC.ask : FC.text) }); lab(label, 'len'); } if (v !== undefined) F.claims.push({ k: 'len', p: [a, b], v, ans: !!opt.ans, mul: opt.mul || 1, av: opt.av, lab: label || '', g: opt.g || 0 }); return F; };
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
const pn = v => v < 0 ? `(${MINUS}${-v})` : String(v);           // 負の数はかっこつき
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
  out.push(`ひいて ${ny} を消す：${P.v('x', kx).html().replace('<i>x</i>', nx)} = ${nstr(kr)}`);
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
        [P.v('x', c * n), P.v('x', -c, n), P.v('x', c, n + 1), P.v('x', c, n - 1)].map(polyOpt), { expr, idea: '同じ文字の積は、かけた個数を指数にして表す。', steps: [`数 ${par(c)} を前に出す`, `<i>x</i> を ${n} 個かける → <i>x</i><sup>${n}</sup>`, `= ${right.html()}`], verifyOpt: o => o.poly.eq(right) });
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
      { expr, idea: 'ひく式は、かっこをはずすと各項の符号が変わる。そのあと同類項をまとめる。', steps: eqs(expr, sumH([...termsOf(A), ...termsOf(Bp.neg())]), sumH([P.v('x', a), P.v('x', -c), P.c(b), P.c(-d)]), right.html()), verifyOpt: o => sameByEval(e => o.poly.eval(e), e => A.eval(e).sub(Bp.eval(e))) && o.poly.eq(right) });
  },
  () => {   // k(ax+by) + m(cx+dy)
    const k = nz(-4, 5), m = nz(-4, 5), A = linPoly2(), Bp = linPoly2();
    const right = A.scale(k).add(Bp.scale(m));
    if (right.m.size < 2) return null;
    const expr = `${k === 1 ? '' : k === -1 ? MINUS : nstr(k)}(${A.html()}) ${m < 0 ? MINUS : '+'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}(${Bp.html()})`;
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [A.scale(k).add(Bp.scale(-m)), A.scale(k).add(Bp), A.add(Bp.scale(m)), A.scale(k).add(Bp.scale(m)).add(P.v('y', 2 * sgn()))].map(polyOpt),
      { expr, idea: '分配法則でかっこをはずし、x どうし・y どうしをまとめる。', steps: eqs(expr, sumH([...termsOf(A.scale(k)), ...termsOf(Bp.scale(m))]), sumH([P.v('x', A.coef('x').mul(F_(k))), P.v('x', Bp.coef('x').mul(F_(m))), P.v('y', A.coef('y').mul(F_(k))), P.v('y', Bp.coef('y').mul(F_(m)))]), right.html()), verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(F_(k)).add(Bp.eval(e).mul(F_(m)))) });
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
      { expr, idea: `分母を ${L} にそろえる（通分）。ひく式の分子にはかっこをつけてから計算する。`, steps: eqs(expr, fracHTML(`${cpre(L / p)}(${A.html()}) ${MINUS} ${cpre(L / q)}(${Bp.html()})`, L), fracHTML(sumH([...termsOf(A.scale(L / p)), ...termsOf(Bp.scale(-L / q))]), L), fracHTML(A.scale(L / p).sub(Bp.scale(L / q)).html(), L), right.html()), verifyOpt: o => o.poly.eq(right) });
  });

// --- 単項式の乗法と除法 ---
gen('T1A-2-3',
  () => {   // (ax^m y)(bx y^n)
    const a = nz(-6, 6), b = nz(-6, 6);
    const A = P.v('x', a, ri(1, 2)).mul(P.v('y', 1, ri(0, 1) || 1)), Bp = P.v('x', b, 1).mul(P.v('y', 1, ri(1, 2)));
    const right = A.mul(Bp);
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [A.mul(Bp).scale(-1), A.add(Bp), P.v('x', a * b, 1).mul(P.v('y')), A.mul(Bp).mul(P.v('x'))].map(polyOpt),
      { expr: `${A.html()} × ${Bp.terms()[0].v.isNeg() ? '(' + Bp.html() + ')' : Bp.html()}`, idea: '係数どうし、文字どうしをかける。同じ文字は指数をたす。', steps: [`係数：${par(a)} × ${par(b)} = ${nstr(a * b)}`, `文字：同じ文字は指数をたす`, `= ${right.html()}`], verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(Bp.eval(e))) });
  },
  () => {   // ax^2y ÷ bx
    const b = nz(-5, 5), k = nz(-6, 6), a = b * k;
    const A = P.v('x', a, 2).mul(P.v('y')), D = P.v('x', b);
    const right = P.v('x', k).mul(P.v('y'));
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [P.v('x', -k).mul(P.v('y')), P.v('x', k, 2).mul(P.v('y')), P.v('y', k), P.v('x', a * b).mul(P.v('y'))].map(polyOpt),
      { expr: `${A.html()} ÷ ${b < 0 ? '(' + D.html() + ')' : D.html()}`, idea: 'わり算は分数の形にして、係数どうし・文字どうしで約分する。', steps: eqs(fracHTML(A.html(), D.html()), `${fh(F_(a, b))}<i>xy</i>`.replace(/^1<i>/, '<i>').replace(/^−1<i>/, MINUS + '<i>'), right.html()).slice(0, 1).concat([`係数：${nstr(a)} ÷ ${par(b)} = ${nstr(k)}、文字：<i>x</i><sup>2</sup><i>y</i> ÷ <i>x</i> = <i>xy</i>`, `= ${right.html()}`]), verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e).mul(D.eval(e)), e => A.eval(e)) });
  },
  () => {   // (−ax)^2
    const a = sgn() * ri(2, 5);
    const A = P.v('x', a);
    const right = A.mul(A);
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [P.v('x', -a * a, 2), P.v('x', 2 * a, 2), P.v('x', a, 2), P.v('x', 2 * a)].map(polyOpt),
      { expr: `(${A.html()})<sup>2</sup>`, idea: 'かっこの中を2回かける。係数も2乗する（負の数の2乗は正）。', steps: eqs(`(${A.html()}) × (${A.html()})`, `${par(a)}<sup>2</sup> × <i>x</i><sup>2</sup>`, right.html()), verifyOpt: o => o.poly.eq(right) });
  });

// --- 式の値 ---
gen('T1A-2-4',
  () => {
    const x = nz(-5, 5), a = nz(-4, 4), b = ri(-9, 9);
    const f = P.v('x', a, 2).add(P.v('x', nz(-5, 5))).add(P.c(b));
    const ans = f.eval({ x: F_(x) });
    return qNum(`<i>x</i> = ${nstr(x)} のとき、次の式の値を求めなさい。`, ans, { expr: f.html(),
      idea: 'x に数を代入する。負の数はかっこをつけて代入する。', steps: eqs(subst(f, { x: F_(x) }), sumH(f.terms().map(t => P.c(t.v.mul(F_(Math.pow(x, t.e[2])))))), fh(ans)), verify: v => v.eq([...f.m].reduce((s, [k, c]) => { const e = Number(k.split(',')[2]); return s.add(c.mul(F_(Math.pow(x, e)))); }, F_(0))) });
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
      { idea: 'y の項だけを左辺に残し（ほかは移項）、y の係数で両辺をわる。', steps: [`${lhs.html()} = ${nstr(c)}`, `${P.v('y', b).html()} = ${P.c(c).sub(P.v('x', a)).html()}　（${P.v('x', a).html()} を移項）`, `<i>y</i> = ${right.html()}　（両辺を ${nstr(b)} でわる）`], verifyOpt: o => { for (let i = 0; i < 4; i++) { const x = F_([-3, 1, 4, 7][i]); const y = o.poly.eval({ x });   /* x は決めた4つ（ランダムだと、まれに全部 0 になって別の式も通ってしまう） */ if (!F_(a).mul(x).add(F_(b).mul(y)).eq(F_(c))) return false; } return true; } });
  },
  () => {   // 連続する整数・偶数の表し方
    const t = ri(1, 3);
    if (t === 1) {
      const right = P.v('x', 3).add(P.c(3));   // n,n+1,n+2 → 3n+3 （x を n のかわりに）
      return qChoice('<i>n</i> を整数とするとき、連続する3つの整数 <i>n</i>，<i>n</i>+1，<i>n</i>+2 の和を表す式はどれですか。', txtOpt('3<i>n</i> + 3'),
        ['3<i>n</i>', '3<i>n</i> + 2', '<i>n</i> + 3', '3<i>n</i> + 1'].map(txtOpt), { idea: 'たし算して、同類項をまとめる。', steps: ['<i>n</i> + (<i>n</i> + 1) + (<i>n</i> + 2)', '= 3<i>n</i> + 3', '= 3(<i>n</i> + 1)　→ 3の倍数になる'], verifyOpt: o => o.key === 'T3<i>n</i> + 3' });
    }
    if (t === 2) return qChoice('<i>n</i> を整数とするとき、奇数を表す式はどれですか。', txtOpt('2<i>n</i> + 1'),
      ['2<i>n</i>', '<i>n</i> + 1', '3<i>n</i>', '<i>n</i><sup>2</sup>'].map(txtOpt), { idea: '2でわると1あまる数が奇数。', steps: ['偶数は 2<i>n</i>（2の倍数）', '奇数は 2<i>n</i> + 1（偶数より1大きい）'], verifyOpt: o => o.key === 'T2<i>n</i> + 1' });
    return qChoice('十の位の数が <i>a</i>，一の位の数が <i>b</i> の2けたの自然数を表す式はどれですか。', txtOpt('10<i>a</i> + <i>b</i>'),
      ['<i>ab</i>', '<i>a</i> + <i>b</i>', '10<i>b</i> + <i>a</i>', '10(<i>a</i> + <i>b</i>)'].map(txtOpt), { idea: '十の位の数は 10 が何個あるか、と考える。', steps: ['たとえば 47 = 10 × 4 + 7', '十の位 <i>a</i>，一の位 <i>b</i> なら 10 × <i>a</i> + <i>b</i> = 10<i>a</i> + <i>b</i>'], verifyOpt: o => o.key === 'T10<i>a</i> + <i>b</i>' });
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
    return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr, idea: 'かっこをはずしてから移項する。', steps: [`かっこをはずす：${L.html()} = ${R.html()}`, ...solveLin(L, R)], verify: eqCheck(L, R) });
  },
  () => {   // 分数の係数 (x+a)/p = (x−b)/q  → 解は整数
    for (let k = 0; k < 40; k++) {
      const p = pick([2, 3, 4, 5]), q = pick([2, 3, 4, 6].filter(z => z !== p)), a = nz(-6, 6);
      // (s+a)/p = (s−b)/q → b = s − q(s+a)/p
      const s = nz(-9, 9); if ((s + a) % p) continue;
      const b = s - q * (s + a) / p; if (b === 0 || Math.abs(b) > 15) continue;
      const L = P.lin(1, a).scale(F_(1, p)), R = P.lin(1, -b).scale(F_(1, q));
      return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr: `${fracHTML(P.lin(1, a).html(), p)} = ${fracHTML(P.lin(1, -b).html(), q)}`, idea: `両辺に ${lcm(p, q)} をかけて分母をはらう。`, steps: [`両辺に ${lcm(p, q)} をかける：${cpre(lcm(p, q) / p)}(${P.lin(1, a).html()}) = ${cpre(lcm(p, q) / q)}(${P.lin(1, -b).html()})`, `${L.scale(lcm(p, q)).html()} = ${R.scale(lcm(p, q)).html()}`, ...solveLin(L.scale(lcm(p, q)), R.scale(lcm(p, q)))], verify: eqCheck(L, R) });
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
    return qNum(`1個 ${p} ゴールドの${A}と、1個 ${q} ゴールドの${Bn}をあわせて ${n} 個買ったら、代金は ${total} ゴールドでした。${A}は何個買いましたか。`, F_(x),
      { post: ' 個', idea: `${A}の個数を x として、代金の合計で方程式をつくる。`,
        steps: [`${A}を x 個とすると、${Bn}は (${n} − x) 個`, `${p}x + ${q}(${n} − x) = ${total}`, `${p}x + ${q * n} − ${q}x = ${total}`, `${p - q}x = ${total - q * n}`, `x = ${x}`],
        hint: { text: `${A}を x 個とすると、${Bn}は (${n} − x) 個。表にして、代金の合計の式をつくろう。`, html: htable(['', A, Bn, '合計'], [['個数', 'x', `${n} − x`, n], ['代金', `${p}x`, `${q}(${n} − x)`, total]]) }, verify: v => v.isInt() && v.n >= 0 && v.n <= n && p * v.n + q * (n - v.n) === total });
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
    return qNum(`スライムのシールを何人かに配ります。1人に ${per1} 枚ずつ配ると ${over} 枚あまり、${per2} 枚ずつ配ると ${short} 枚たりません。人数は何人ですか。`, F_(n),
      { post: ' 人', idea: '人数を x として、シールの枚数を2通りに表して等しくする。',
        steps: [`人数を x 人とすると、シールの枚数は ${per1}x + ${over} とも ${per2}x − ${short} とも表せる`, `${per1}x + ${over} = ${per2}x − ${short}`, `${per1}x − ${per2}x = −${short} − ${over}`, `${nstr(per1 - per2)}x = ${nstr(-short - over)}`, `x = ${n}`],
        hint: Object.assign({ text: `シールの枚数を2通りに表そう。${per1}枚ずつ → ${per1}x + ${over}、${per2}枚ずつ → ${per2}x − ${short}` }, Bars([{ label: '全部', segs: [{ v: total, text: 'シールの枚数', color: FC.aux }] }, { label: `${per1}枚ずつ`, segs: [{ v: per1 * n, text: `${per1}×x` }, { v: over, text: `${over}`, color: FC.given }] }, { label: `${per2}枚ずつ`, segs: [{ v: per2 * n, text: `${per2}×x` }] }], { braces: [{ row: 1, from: per1 * n, to: total, text: `あまり${over}` }, { row: 2, from: total, to: per2 * n, text: `たりない${short}`, below: true, color: FC.hl }] })), verify: v => F_(per1).mul(v).add(F_(over)).eq(F_(per2).mul(v).sub(F_(short))) });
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
        { expr: `<div>${L1.html()} = ${nstr(r1)}</div><div>${L2.html()} = ${nstr(r2)}</div>`, idea: 'どちらかの文字の係数をそろえて、たすかひくかして消す（加減法）。', steps: ['上の式を①、下の式を②とする', ...elim(a, b, r1, c, d, r2)], verify: simulCheck([L1, P.c(r1)], [L2, P.c(r2)]) });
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
        { idea: `${A}1個を x 円、${Bn}1個を y 円として、代金の式を2つつくる。`,
          steps: [`① ${sumH([P.v('x', a1), P.v('y', b1)])} = ${t1}`, `② ${sumH([P.v('x', a2), P.v('y', b2)])} = ${t2}`, ...elim(a1, b1, t1, a2, b2, t2)],
          hint: { text: `${A}1個を x 円、${Bn}1個を y 円として、2つの買い方の代金をそれぞれ式にしよう。`, html: htable(['', A, Bn, '代金'], [['1つ目', `${a1} 個`, `${b1} 個`, `${t1} 円`], ['2つ目', `${a2} 個`, `${b2} 個`, `${t2} 円`]]) }, verify: ([x, y]) => F_(a1).mul(x).add(F_(b1).mul(y)).eq(F_(t1)) && F_(a2).mul(x).add(F_(b2).mul(y)).eq(F_(t2)) });
    }
    return null;
  },
  () => {   // 道のり（歩く・走る）
    for (let k = 0; k < 40; k++) {
      const v1 = pick([60, 70, 80]), v2 = pick([150, 160, 200]), t1 = ri(5, 20), t2 = ri(3, 15);
      const D = v1 * t1 + v2 * t2, T = t1 + t2;
      return qMulti(`家から ${D} m はなれた駅まで行くのに、はじめは分速 ${v1} m で歩き、とちゅうから分速 ${v2} m で走ったら、全部で ${T} 分かかりました。歩いた時間と走った時間を求めなさい。`,
        [{ label: '歩いた時間', answer: F_(t1), post: ' 分' }, { label: '走った時間', answer: F_(t2), post: ' 分' }],
        { idea: '時間の合計と、道のりの合計で式を2つつくる。道のり ＝ 速さ × 時間。',
          steps: [`歩いた時間を x 分、走った時間を y 分とする`, `① x + y = ${T}（時間）`, `② ${v1}x + ${v2}y = ${D}（道のり）`, ...elim(1, 1, T, v1, v2, D)],
          hint: Object.assign({ text: `時間：x + y = ${T}。道のり：(分速 × 時間) の合計が ${D} m。` }, Bars([{ label: '道のり', segs: [{ v: v1 * t1, text: `分速${v1}×x` }, { v: v2 * t2, text: `分速${v2}×y`, color: FC.given }] }], { braces: [{ row: 0, from: 0, to: D, text: `${D} m`, below: true }] })), verify: ([x, y]) => x.add(y).eq(F_(T)) && F_(v1).mul(x).add(F_(v2).mul(y)).eq(F_(D)) });
    }
    return null;
  });

// --- 不等式 ---
const ineqOpts = ['&lt;', '&gt;'];
gen('T1A-4-1',
  () => {
    const k = nz(-6, 6), c = nz(-9, 9), op = pick(['×', '÷', '+', '−']);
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
    return qChoice(`<i>a</i> &lt; <i>b</i> のとき、□ にあてはまる記号はどれですか。`, txtOpt(right), [txtOpt(right === '&lt;' ? '&gt;' : '&lt;'), txtOpt('='), txtOpt('どちらともいえない')], { expr: txt, idea: '同じ数をたす・ひく → 向きはそのまま。負の数をかける・わる → 向きが逆になる。', steps: (() => { const v1 = op === '÷' ? F_(1, k) : F_(f(1)), v2 = op === '÷' ? F_(2, k) : F_(f(2)); return [`たとえば <i>a</i> = 1，<i>b</i> = 2 で確かめる`, `${fh(v1)} と ${fh(v2)} → ${v1.sub(v2).isNeg() ? '&lt;' : '&gt;'}`, rev ? '負の数をかけた（わった）ので、向きが逆になる' : '向きはそのまま']; })(), verifyOpt });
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
      { expr: `${L.html()} ${dir} ${nstr(c)}`, idea: '方程式と同じように解く。ただし負の数でわるときは不等号の向きを変える。',
        steps: [`${P.v('x', a).html()} ${dir} ${nstr(c)} ${b < 0 ? '+ ' + (-b) : MINUS + ' ' + b}　（${nstr(b)} を移項）`.replace(/ [+−] 0　.*$/, ''), `${P.v('x', a).html()} ${dir} ${nstr(c - b)}`, `<i>x</i> ${rd} ${nstr(s)}　（両辺を ${nstr(a)} でわる${a < 0 ? '。負の数なので向きが逆' : ''}）`],
        verifyOpt: o => { const m = o.html.match(/(&gt;|&lt;|≧|≦) (.+)$/); const v = Number(m[2].replace(/<[^>]+>/g, '').replace(MINUS, '-')); for (let xx = -15; xx <= 15; xx++) { const orig = test(dir, c, a * xx + b); if (orig !== test(m[1], v, xx)) return false; } return true; } });
  });

gen('T1A-4-3',
  () => {   // いくつまで買える
    const p = pick([120, 150, 180, 200]), q = pick([60, 80, 90, 100]), base = ri(1, 3), budget = pick([1000, 1200, 1500, 2000]);
    // 本 base 冊(q円ずつ)と、p円のものを x 個。base*q + p x ≦ budget
    const ans = Math.floor((budget - base * q) / p);
    if (ans < 1) return null;
    return qNum(`${budget} 円以内で、${q} 円のノートを ${base} 冊と、1個 ${p} 円の変身ベルトのシールをできるだけ多く買います。シールは最大何個買えますか。`, F_(ans),
      { post: ' 個', idea: 'シールの個数を x として「代金 ≦ 予算」の不等式をつくり、あてはまるいちばん大きい整数を答える。',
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
    return qNum(`変数 <i>x</i> の変域が ${nstr(lo)} ≦ <i>x</i> ≦ ${hi} のとき、<i>x</i> がとる整数の値は何個ありますか。`, F_(hi - lo + 1), { post: ' 個', idea: '変域の両はしの数も入る（≦ なので）。', steps: [`${Array.from({ length: hi - lo + 1 }, (_, i) => nstr(lo + i)).join('，')}`, `${hi - lo + 1} 個`], verify: v => v.eq(F_(cnt)) });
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
    return qNum(`水が ${v0} L 入っている水そうに、毎分 ${r} L ずつ水を入れます。水の量が ${v0 + r * t} L になるのは、入れはじめてから何分後ですか。`, F_(t),
      { post: ' 分後', idea: 'x 分後の水の量 y を式で表してから、y に数を代入する。',
        steps: [`y = ${r}x + ${v0}`, `${v0 + r * t} = ${r}x + ${v0}`, `${r}x = ${r * t}`, `x = ${t}`],
        hint: { text: `1分ごとに ${r} L ずつふえる。x 分後は ${v0} + ${r} × x（L）。`, html: htable(['x（分）', 0, 1, 2, 3, '…', 'x'], [['水の量（L）', v0, v0 + r, v0 + 2 * r, v0 + 3 * r, '…', `${v0} + ${r}x`]]) }, verify: v => F_(r).mul(v).add(F_(v0)).eq(F_(v0 + r * t)) });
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
    return qNum(`半径 ${r} cm，弧の長さ ${arcCoef}π cm のおうぎ形の中心角を求めなさい。`, ang, { post: deg, fig: figSector(r, ang.n, { askAng: true, arc: `${arcCoef}π cm` }),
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
  () => {   // 回転体の体積（図形を直線 ℓ のまわりに1回転）
    const tri = ri(0, 1) === 1, r = ri(2, 6), h = ri(2, 9);
    const F = Fig({ aria: '回転させる図形の図', h: 200 });
    F.P('O', 0, 0, false).P('R', r, 0, false).P('T', 0, h, false).P('L1', 0, -0.9, false).P('L2', 0, h + 0.9, false);
    if (tri) F.fillPoly(['O', 'R', 'T']).poly(['O', 'R', 'T']); else { F.P('S', r, h, false).fillPoly(['O', 'R', 'S', 'T']).poly(['O', 'R', 'S', 'T']); }
    F.seg('L1', 'L2', 'dash').text(-0.5, h + 0.7, 'ℓ', FC.aux).right('R', 'O', 'T').len('O', 'R', `${r} cm`, r).len('O', 'T', `${h} cm`, h);
    const V = tri ? F_(r * r * h, 3) : F_(r * r * h);
    return qNum(`図の${tri ? '直角三角形' : '長方形'}を、直線 ℓ を軸として1回転させてできる立体の体積を求めなさい。（π の前の数を入力）`, V, { post: 'π cm<sup>3</sup>', fig: F.done(),
      idea: tri ? '直角三角形を、直角をはさむ辺のまわりに回すと円錐になる。' : '長方形を、1辺のまわりに回すと円柱になる。',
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
        steps: mark === 'ur' ? [`∠x は ${a}° の同位角`, `∠x = ${a}°`] : mark === 'dl' ? [`∠x は ${a}° の同位角の対頂角（${a}° の錯角と同じ大きさ）`, `∠x = ${a}°`] : [`${a}° の同位角は ${a}°`, `∠x は、その角ととなり合っていて、合わせて一直線（180°）`, `∠x = 180° − ${a}° = ${180 - a}°`],
        verify: v => { // 下の交点の4つの角：同位角 a，その対頂角 a，となり 180−a（直線の角を足して 360 になるかでも確かめる）
          const angs = { ur: a, dl: a, ul: 180 - a, dr: 180 - a }; return v.eq(F_(angs[mark])) && angs.ur + angs.ul + angs.dr + angs.dl === 360; } });
  },
  () => {   // 三角形の外角
    const a = ri(25, 80), b = ri(25, 80);
    const T = triASA(b, 180 - a - b), F = Fig({ aria: '三角形の外角の図', h: 190 });
    F.Q('A', T.A, false).Q('B', T.B, false).Q('C', T.C, false).Q('D', [1.45, 0], false).poly(['A', 'B', 'C']).seg('C', 'D');
    F.ang('B', 'A', 'C', a + deg, a).ang('C', 'B', 'A', b + deg, b).ang('A', 'C', 'D', 'x', a + b, { ans: true });
    return qNum(`三角形の2つの内角が ${a}${deg} と ${b}${deg} のとき、残りの角の外角は何度ですか。`, F_(a + b), { post: deg, fig: F.done(), idea: '三角形の外角は、そのとなりにない2つの内角の和に等しい。',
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
    if (what === '内角の和') { for (let i = 2; i < n - 1; i++) F.seg('V0', 'V' + i, 'dash'); hint = { text: `1つの頂点から対角線をひくと、三角形が ${n - 2} 個できる。`, html: F.svg(), data: { pts: F.pts, claims: [], labels: F.labels, geo: F.geo, ambig: !!F.ambig } }; }
    else { F.claim({ k: 'circ', c: 'Oc', p: [...Array(n)].map((_, i) => 'V' + i) }); F.P('Oc', 0, 0, false);
      if (what === '1つの内角') F.ang('V1', 'V0', 'V' + (n - 1), 'x', ans, { ans: true });
      else { F.Q('E', add2(V(0), mul2(add2(V(0), mul2(V(1), -1)), 0.7)), false).seg('V0', 'E', 'dash').ang('E', 'V0', 'V' + (n - 1), 'x', ans, { ans: true }); }
      fig = F.done(); }
    return qNum(`${what === '内角の和' ? '' : '正'}${nm}角形の${what}を求めなさい。`, F_(ans), { post: deg, fig, hint, idea: 'n角形の内角の和 ＝ 180° × (n − 2)。外角の和はいつも 360°。',
      steps: what === '内角の和' ? [`三角形 ${n - 2} 個分`, `180° × (${n} − 2) = ${180 * (n - 2)}°`] : what === '1つの内角' ? [`内角の和：180° × (${n} − 2) = ${180 * (n - 2)}°`, `正${nm}角形なので ${n} でわる：${180 * (n - 2)}° ÷ ${n} = ${ans}°`] : [`外角の和は 360°`, `正${nm}角形なので ${n} でわる：360° ÷ ${n} = ${ans}°`],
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
      [...CONG.filter((_, i) => i !== t), '3つの角がそれぞれ等しい'].map(txtOpt), { fig, idea: '三角形の合同条件は3つ：3組の辺／2組の辺とその間の角／1組の辺とその両端の角。', steps: [`わかっていること：${given}`, ['3組の辺がすべて等しい。', '2組の辺と、その2辺にはさまれた角（∠B と ∠E）が等しい。', '1組の辺（BC と EF）と、その両端の角が等しい。'][t], `→ ${CONG[t]}`], verifyOpt: o => o.key === 'T' + CONG[t] });
  },
  () => {   // 合同とはいえないもの
    return qChoice('次のうち、△ABC ≡ △DEF といえないものはどれですか。', txtOpt('∠A = ∠D，∠B = ∠E，∠C = ∠F'),
      ['AB = DE，BC = EF，CA = FD', 'AB = DE，∠A = ∠D，∠B = ∠E', 'AB = DE，AC = DF，∠A = ∠D'].map(txtOpt), { idea: '合同条件には、少なくとも1組の辺が等しいことが必要。', steps: ['3つの角が等しいだけでは、形は同じでも大きさがちがう（相似）かもしれない。'], verifyOpt: o => o.key === 'T∠A = ∠D，∠B = ∠E，∠C = ∠F' });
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
      steps: [`2つの底角の和：180° − ${top}° = ${180 - top}°`, `底角は等しいので 2 でわる：${180 - top}° ÷ 2 = ${b}°`], verify: v => v.mul(F_(2)).add(F_(top)).eq(F_(180)) }); }
    const base = ri(20, 80); return qNum(`底角が ${base}${deg} の二等辺三角形の頂角を求めなさい。`, F_(180 - 2 * base), { post: deg, fig: figIso(base, true), idea: '二等辺三角形の2つの底角は等しい。三角形の内角の和は 180°。',
      steps: [`底角は2つとも ${base}°`, `頂角 = 180° − ${base}° × 2 = ${180 - 2 * base}°`], verify: v => v.add(F_(2 * base)).eq(F_(180)) });
  },
  () => {   // 二等辺三角形の外角
    const base = ri(25, 75), top = 180 - 2 * base;
    const F = Fig({ aria: '二等辺三角形と外角の図', h: 190 });
    F.P('B', -1, 0).P('C', 1, 0).P('A', 0, Math.tan(d2r(base))).P('D', 1.7, 0, false).poly(['A', 'B', 'C']).seg('C', 'D').ticks('A', 'B').ticks('A', 'C');
    F.ang('B', 'A', 'C', top + '°', top).ang('A', 'C', 'D', 'x', 180 - base, { ans: true });
    F.claim({ k: 'len2', p: [['A', 'B'], ['A', 'C']] });
    return qNum(`AB = AC の二等辺三角形 ABC で、頂角 ∠A = ${top}${deg} です。辺 BC を C の側にのばしたときにできる外角 ∠<i>x</i> を求めなさい。`, F_(180 - base), { post: deg, fig: F.done(),
      idea: '底角は等しい。外角 ＝ となりの内角を 180° からひいた角（となりにない2つの内角の和）。',
      steps: [`底角：(180° − ${top}°) ÷ 2 = ${base}°`, `x = 180° − ${base}° = ${180 - base}°`, `（確かめ：${top}° + ${base}° = ${180 - base}°）`], verify: v => v.add(F_(base)).eq(F_(180)) });
  });
const RCONG = ['斜辺と1つの鋭角がそれぞれ等しい', '斜辺と他の1辺がそれぞれ等しい'];
gen('T1G-4-2',
  () => {
    const t = ri(0, 1);
    const given = t === 0 ? '∠C = ∠F = 90°，AB = DE，∠A = ∠D' : '∠C = ∠F = 90°，AB = DE，BC = EF';
    const fig = figTwoTri({ right: true, sides: t === 0 ? [['AB', 1], ['DE', 1]] : [['AB', 1], ['DE', 1], ['BC', 2], ['EF', 2]], angs: t === 0 ? [['A', 0], ['D', 0]] : [] });
    return qChoice(`△ABC と △DEF で、${given} のとき、使える直角三角形の合同条件はどれですか。`, txtOpt(RCONG[t]),
      [RCONG[1 - t], '2組の辺とその間の角がそれぞれ等しい', '3つの角がそれぞれ等しい'].map(txtOpt), { fig, idea: '直角三角形の合同条件：斜辺と1つの鋭角／斜辺と他の1辺。', steps: ['直角三角形では、斜辺（直角の向かいの辺）が等しいかをまず見る。', `わかっていること：${given}`, t === 0 ? '斜辺 AB = DE と、鋭角 ∠A = ∠D' : '斜辺 AB = DE と、他の1辺 BC = EF', `→ ${RCONG[t]}`], verifyOpt: o => o.key === 'T' + RCONG[t] });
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
    return qNum(`平行四辺形 ABCD で ∠A = ${A}${deg} のとき、${what} を求めなさい。`, F_(ans), { post: deg, fig: Fg.done(), idea: '平行四辺形の対角は等しく、となり合う角の和は 180°（AD // BC の同側内角）。',
      steps: what === '∠B' ? [`∠A と ∠B はとなり合う角`, `∠B = 180° − ${A}° = ${180 - A}°`] : [`∠A と ∠C は向かい合う角（対角）`, `∠C = ∠A = ${A}°`], verify: v => { const ang = { A, B: 180 - A, C: A, D: 180 - A }; return ang.A + ang.B + ang.C + ang.D === 360 && v.eq(F_(ang[what[1]])); } });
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
  F.text(3.3, 0.55, 'a ＋ b ＞ c', FC.given, 12).text(3.3, 0.2, '→ できる', FC.text, 12).text(3.3, y + 0.55, 'a ＋ b ≦ c', FC.given, 12).text(3.3, y + 0.2, '→ とどかない', FC.text, 12);
  return { text: 'いちばん長い辺 c と、残り2辺の和 a ＋ b をくらべよう。', html: F.svg(), data: { pts: F.pts, claims: [], labels: F.labels, geo: F.geo, ambig: !!F.ambig } };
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
      return qChoice('3つの線分の長さが次のとき、三角形をつくることができるのはどれですか。', txtOpt(shuffle(ok).join(' cm，') + ' cm'), ngs.map(s => txtOpt(shuffle(s).join(' cm，') + ' cm')),
        { hint: hintTriIneq(), idea: '3つの線分で三角形ができるのは、いちばん長い辺 ＜ 残り2辺の和 のとき。', steps: ['それぞれ、いちばん長い辺と残り2辺の和をくらべる。', (([p0, p1, p2]) => `${p0} + ${p1} = ${p0 + p1} ＞ ${p2} なので、${p0} cm，${p1} cm，${p2} cm は三角形ができる。`)([...ok].sort((p, q) => p - q))], verifyOpt: o => tri(o.html.replace(/ cm/g, '').split('，').map(Number)) });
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
      { expr: right.html(), idea: 'x² + px + q は、たして p、かけて q になる2つの数を探す。', steps: [`たして ${nstr(a + b)}、かけて ${nstr(a * b)} になる2つの数は ${nstr(a)} と ${nstr(b)}`, `${right.html()} = ${fac(a, b).html}`], verifyOpt: o => o.poly.eq(right) });
  },
  () => {   // 共通因数・平方の差
    const t = ri(1, 2);
    if (t === 1) { const k = ri(2, 6), a = nz(-6, 6); const right = P.v('x', k).mul(P.lin(1, a)); const f = (kk, p) => ({ html: `${kk}<i>x</i>(${P.lin(1, p).html()})`, key: 'F' + kk + ',' + p, poly: P.v('x', kk).mul(P.lin(1, p)) });
      return qChoice('次の式を因数分解しなさい。', f(k, a), [f(k, -a), f(1, a * k), f(k * 2, a), f(k, a * k)], { expr: right.html(), idea: '各項に共通な因数を、かっこの外にくくり出す。', steps: [`どの項にも ${k}<i>x</i> がある`, `${k}<i>x</i> × <i>x</i> + ${k}<i>x</i> × ${pn(a)}`, `= ${f(k, a).html}`], verifyOpt: o => o.poly.eq(right) }); }
    let a = ri(1, 4), b = ri(1, 9); if (gcd(a, b) !== 1) { a = 1; } const right = P.v('x', a * a, 2).sub(P.c(b * b));
    const f = (p, q, s) => ({ html: `(${P.lin(p, q).html()})(${P.lin(p, s).html()})`, key: 'F' + [p, q, s].join(','), poly: P.lin(p, q).mul(P.lin(p, s)) });
    return qChoice('次の式を因数分解しなさい。', f(a, b, -b), [f(a, -b, -b), f(a, b, b), f(a * a, b, -b), f(a, b * b, -1)], { expr: right.html(), idea: 'a² − b² ＝ (a + b)(a − b)', steps: [`${a === 1 ? '<i>x</i>' : `(${a}<i>x</i>)`}<sup>2</sup> − ${b}<sup>2</sup>`, `= ${f(a, b, -b).html}`], verifyOpt: o => o.poly.eq(right) });
  });

gen('T2A-1-3',
  () => {   // 工夫して計算
    const t = ri(1, 3), n = pick([10, 20, 30, 50, 100]), d = ri(1, 3);
    if (t === 1) return qNum('くふうして計算しなさい。', F_((n + d) * (n - d)), { expr: `${n + d} × ${n - d}`, idea: '(a + b)(a − b) ＝ a² − b² を使うと、暗算しやすい。', steps: [`${n + d} × ${n - d} = (${n} + ${d})(${n} − ${d})`, `= ${n}<sup>2</sup> − ${d}<sup>2</sup>`, `= ${n * n} − ${d * d} = ${n * n - d * d}`], verify: v => v.eq(F_(n * n - d * d)) });
    if (t === 2) return qNum('くふうして計算しなさい。', F_((n - d) * (n - d)), { expr: `${n - d}<sup>2</sup>`, idea: '(a − b)² ＝ a² − 2ab + b² を使うと、暗算しやすい。', steps: [`${n - d}<sup>2</sup> = (${n} − ${d})<sup>2</sup>`, `= ${n}<sup>2</sup> − 2 × ${n} × ${d} + ${d}<sup>2</sup>`, `= ${n * n} − ${2 * n * d} + ${d * d} = ${(n - d) ** 2}`], verify: v => v.eq(F_(n * n - 2 * n * d + d * d)) });
    const a = ri(51, 99), b = ri(1, 49);
    return qNum('くふうして計算しなさい。', F_(a * a - b * b), { expr: `${a}<sup>2</sup> − ${b}<sup>2</sup>`, idea: 'a² − b² ＝ (a + b)(a − b) を使うと、計算が楽になる。', steps: [`(${a} + ${b})(${a} − ${b})`, `= ${a + b} × ${a - b}`, `= ${(a + b) * (a - b)}`], verify: v => v.eq(F_((a + b) * (a - b))) });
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
    return qChoice(`${a} と √${b} では、どちらが大きいですか。`, txtOpt(big), [txtOpt(big === String(a) ? `√${b}` : String(a)), txtOpt('同じ'), txtOpt('くらべられない')], { idea: 'ふつうの数も √ の形に直して、ルートの中どうしをくらべる。', steps: [`${a} = √${a * a}`, `${a * a} と ${b} では ${Math.max(a * a, b)} のほうが大きい`, `だから ${big} のほうが大きい`], verifyOpt: o => o.key === 'T' + (b > a * a ? `√${b}` : String(a)) });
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
    return qNum(`次の数の分母を有理化し、□√${b} の形で答えなさい。（□ の数を入力）`, F_(m), { expr: fracHTML(k, '√' + b), post: `√${b}`, idea: '分母と分子に同じ √ をかけて、分母を √ のない数にする。', steps: [`${fracHTML(k + ' × √' + b, '√' + b + ' × √' + b)}`, `= ${fracHTML(k + '√' + b, b)}`, `= ${rad(m, b)}`], verify: v => Math.abs(v.toNumber() * Math.sqrt(b) - k / Math.sqrt(b)) < 1e-9 });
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
    return qChoice(`ある長さの測定値 ${n.toLocaleString('ja-JP').replace(/,/g, '')} m の有効数字が 3 けたのとき、正しい表し方はどれですか。`,
      txtOpt(`${s[0]}.${s.slice(1)} × 10<sup>${exp}</sup> m`), [`${s[0]}.${s.slice(1)} × 10<sup>${exp - 1}</sup> m`, `${s} × 10<sup>${exp}</sup> m`, `${s[0]}${s[1]}.${s[2]} × 10<sup>${exp}</sup> m`].map(txtOpt),
      { idea: '有効数字の数字を並べ、（整数部分が1けたの数）×（10 の累乗）の形で表す。', steps: [`有効数字 3 けた：${s[0]}，${s[1]}，${s[2]}`, `${n} = ${s[0]}.${s.slice(1)} × 10<sup>${exp}</sup>`], verifyOpt: o => { const m = o.html.match(/^([\d.]+) × 10<sup>(\d+)<\/sup>/); return Math.abs(Number(m[1]) * Math.pow(10, Number(m[2])) - n) < 1e-6 && Number(m[1]) >= 1 && Number(m[1]) < 10; } });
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
      { idea: '小さいほうを x として、大きいほうは x + 1。式をつくって解き、問題に合う解をえらぶ。',
        steps: [`<i>x</i><sup>2</sup> + (<i>x</i> + 1)<sup>2</sup> = ${n * n + (n + 1) ** 2}`, `2<i>x</i><sup>2</sup> + 2<i>x</i> + 1 = ${n * n + (n + 1) ** 2}`, `<i>x</i><sup>2</sup> + <i>x</i> − ${n * (n + 1)} = 0`, `(<i>x</i> − ${n})(<i>x</i> + ${n + 1}) = 0`, `<i>x</i> = ${n}，${MINUS}${n + 1}。正の整数なので ${n}`], verify: v => v.isInt() && v.n > 0 && v.n * v.n + (v.n + 1) ** 2 === n * n + (n + 1) * (n + 1) });
  },
  () => {   // 長方形の土地と道
    const w = ri(8, 20), h = ri(6, 16), x = ri(1, Math.min(w, h) - 3);
    const area = (w - x) * (h - x);
    return qNum(`縦 ${h} m，横 ${w} m の長方形の花だんに、同じはばの道を縦と横に1本ずつ通します。道をのぞいた花だんの面積が ${area} m<sup>2</sup> のとき、道のはばは何 m ですか。`, F_(x),
      { post: ' m', idea: '道を端に寄せても、残りの花だんの面積は変わらない。残りは縦 (h − x)、横 (w − x) の長方形。', hint: (() => { const F = Fig({ aria: '道を端に寄せた図', h: 170 }); F.P('A', 0, 0, false).P('B', w, 0, false).P('C', w, h, false).P('D', 0, h, false).P('E', w - x, 0, false).P('G', w - x, h - x, false).P('H', 0, h - x, false).P('I', w - x, h, false).P('J', w, h - x, false);
          F.fillPoly(['A', 'E', 'G', 'H']).poly(['A', 'B', 'C', 'D']).seg('E', 'I', 'thin').seg('H', 'J', 'thin').len('D', 'C', `${w} m`, w).len('B', 'C', `${h} m`, h).text(w - x / 2, -0.9, 'x', FC.ask).text(-0.9, h - x / 2, 'x', FC.ask);
          return { text: '道を右と上の端に寄せると、残りの花だんは1つの長方形になる。', html: F.svg(), data: null }; })(),
        steps: [`(${w} − <i>x</i>)(${h} − <i>x</i>) = ${area}`, `<i>x</i><sup>2</sup> − ${w + h}<i>x</i> + ${w * h - area} = 0`, `(<i>x</i> − ${x})(<i>x</i> − ${w + h - x}) = 0`, `<i>x</i> = ${x}，${w + h - x}。道のはばは ${Math.min(w, h)} m より小さいので ${x}`], verify: v => v.isInt() && v.n > 0 && v.n < Math.min(w, h) && (w - v.n) * (h - v.n) === area });
  });

gen('T2A-4-1',
  () => {
    const a = nz(-4, 4), x1 = nz(-4, 4), x2 = ri0(-5, 5, [0, x1]);
    return qNum(`<i>y</i> は <i>x</i> の2乗に比例し、<i>x</i> = ${nstr(x1)} のとき <i>y</i> = ${nstr(a * x1 * x1)} です。<i>x</i> = ${nstr(x2)} のときの <i>y</i> の値を求めなさい。`, F_(a * x2 * x2),
      { pre: '<i>y</i> =', idea: 'y ＝ ax² とおき、わかっている x と y を代入して a を求める。',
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
      { idea: 'グラフをかいて考える。x の変域が 0 をふくむときは、y ＝ 0 が最小（a ＜ 0 なら最大）になる。',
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
      idea: what === '平均値' ? '平均値 ＝ 合計 ÷ 個数' : '中央値は、小さい順に並べたときのまん中の値（偶数個なら、まん中2つの平均）。',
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
      idea: '四分位範囲 ＝ 第3四分位数（後半の中央値）− 第1四分位数（前半の中央値）。データが奇数個なら、まん中の値は前半にも後半にも入れない。',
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
    return qNum(stem, F_(ans), { post: ' 通り', idea: kind === '並べ' ? '1番目は n 通り、2番目は残りの n − 1 通り…と、かけ算で数える（樹形図で確かめられる）。' : '並べ方を数えてから、同じ組の並べ方の数でわる。',
      hint: { text: `1人目が「${names[0]}」のとき、2人目は ${names.slice(1).join('・')} の ${n - 1} 通り。ほかの人が1人目のときも同じだけある。`, html: htable(null, [[names[0], names.slice(1).map(x => '─ ' + x).join('<br>')]]) },
      steps: (() => { const f = [...Array(k)].map((_, i) => n - i); const perm = f.reduce((x, y) => x * y, 1); const kf = [...Array(k)].map((_, i) => k - i);
        return kind === '並べ' ? [`${f.join(' × ')} = ${ans}`] : [`並べ方：${f.join(' × ')} = ${perm} 通り`, `同じ ${k} 人の並べ方は ${kf.join(' × ')} = ${kf.reduce((x, y) => x * y, 1)} 通りずつ重なる`, `${perm} ÷ ${kf.reduce((x, y) => x * y, 1)} = ${ans}`]; })(),
      verify: v => { const ps = perms(names, k); const c = kind === '並べ' ? ps.length : new Set(ps.map(p => [...p].sort().join())).size; return v.eq(F_(c)); } });
  },
  () => {   // 硬貨・カードで整数
    const digits = pickN([0, 1, 2, 3, 4, 5], ri(3, 4)), k = 2;
    const ps = perms(digits, k).filter(p => p[0] !== 0);
    return qNum(`${digits.join('，')} の数字が1つずつ書かれたカードがあります。このうち2枚を並べて2けたの整数をつくるとき、全部で何通りできますか。`, F_(ps.length),
      { post: ' 通り', idea: '十の位から決める。十の位に 0 は使えない。', steps: [`十の位：0 以外の ${digits.filter(d => d !== 0).length} 通り`, `一の位：十の位で使ったカード以外の ${digits.length - 1} 通り`, `${digits.filter(d => d !== 0).length} × ${digits.length - 1} = ${ps.length}`], verify: v => { let c = 0; for (let t = 1; t <= 9; t++) for (let o = 0; o <= 9; o++) if (t !== o && digits.includes(t) && digits.includes(o)) c++; return v.eq(F_(c)); } });
  });
gen('T2A-6-2',
  () => {   // 起こりやすさ（相対度数）
    const n = pick([200, 400, 500, 1000]), f = ri(n / 10, n / 2);
    return qNum(`びんのふたを ${n} 回投げたら、表が ${f} 回出ました。表が出る確率はおよそいくつと考えられますか。（小数で）`, F_(f, n), { style: 'dec', idea: '多くの回数をくり返したときの相対度数を、確率と考える。', steps: [`${f} ÷ ${n} = ${F_(f, n).toNumber()}`], verify: v => v.mul(F_(n)).eq(F_(f)) });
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
      hint: { text: '表を○、裏を×として、出方を全部書き出そう。', html: htable(null, [[[...Array(1 << n)].map((_, m) => [...Array(n)].map((_, i) => (m >> (n - 1 - i)) & 1 ? '○' : '×').join('')).join('　')]]) },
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
    return qNum(`池の魚を ${marked} 匹つかまえて印をつけて戻しました。数日後に ${sample} 匹つかまえたら、印のついた魚が ${hit} 匹いました。池の魚はおよそ何匹と考えられますか。`, N,
      { post: ' 匹', idea: '池全体の印の割合 ＝ つかまえた魚（標本）の印の割合 と考える。', steps: [`池の魚を x 匹とすると x : ${marked} = ${sample} : ${hit}`, `${hit}x = ${marked} × ${sample} = ${marked * sample}`, `x = ${N.n}`], verify: v => F_(hit).mul(v).eq(F_(marked * sample)) });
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
    return qChoice(`△ABC と △DEF で ${given} のとき、使った相似条件はどれですか。`, txtOpt(SIM[t]), [...SIM.filter((_, i) => i !== t), '1組の辺とその両端の角がそれぞれ等しい'].map(txtOpt), { fig, idea: '三角形の相似条件は3つ：3組の辺の比／2組の辺の比とその間の角／2組の角。', steps: [`わかっていること：${given}`, ['3組の辺の比がすべて 1 : ' + k, '2組の辺の比が 1 : ' + k + ' で、その間の角 ∠A = ∠D', '2組の角が等しい（辺の長さはいらない）'][t], `→ ${SIM[t]}`], verifyOpt: o => o.key === 'T' + SIM[t] });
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
        idea: 'チェバの定理：△ABC の頂点から対辺へひいた3本の線が1点で交わるとき、(AR/RB) × (BP/PC) × (CQ/QA) ＝ 1。',
        steps: [`${fracHTML(a, b)} × <i>x</i> × ${fracHTML(c, d)} = 1`, `${fh(F_(a * c, b * d))} × <i>x</i> = 1`, `<i>x</i> = ${fh(r)}`], hint: 'A から出発して、A → R → B → P → C → Q → A と三角形を1周するように比をかけていく。', verify: v => F_(a, b).mul(v).mul(F_(c, d)).eq(F_(1)) });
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
        steps: [`${fracHTML(a, b)} × <i>x</i> × ${fracHTML(c, d)} = 1`, `${fh(F_(a * c, b * d))} × <i>x</i> = 1`, `<i>x</i> = ${fh(r)}`], hint: 'A → R → B → P → C → Q → A と、頂点と交点を交互にたどって比をかける。', verify: v => F_(a, b).mul(v).mul(F_(c, d)).eq(F_(1)) });
  });
const CENTERS = [['外心', '3辺の垂直二等分線'], ['内心', '3つの角の二等分線'], ['重心', '3本の中線'], ['垂心', '3つの頂点から対辺にひいた垂線']];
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
    return qNum(`円 O の点 A における接線 AT と弦 AB のつくる角 ∠BAT が ${a}${deg} のとき、弧 AB（∠BAT の内側にある弧）に対する円周角 ∠ACB を求めなさい。`, F_(a), { post: deg, fig: (() => { const F = Fig({ aria: '接線と弦のつくる角の図', h: 200 }); F.P('O', 0, 0, false).P('A', 0, -1, true, 270).P('T', 1.5, -1).P('S', -1.3, -1, false).Q('B', pol(1, 270 + 2 * a), true, 270 + 2 * a).Q('C', pol(1, 150), true, 150).circ('O', 1).seg('S', 'T').seg('A', 'B').seg('C', 'A').seg('C', 'B');
      F.ang('B', 'A', 'T', a + deg, a).ang('A', 'C', 'B', 'x', a, { ans: true }).claim({ k: 'circ', c: 'O', p: ['A', 'B', 'C'] }).claim({ k: 'ang', p: ['O', 'A', 'T'], v: 90 }); return F.done(); })(),
      idea: '接弦定理：接線と弦のつくる角は、その角の内側にある弧に対する円周角に等しい。', steps: ['∠BAT の内側にある弧は弧 AB', `その弧に対する円周角 ∠ACB = ∠BAT = ${a}°`], verify: v => v.eq(F_(a)) && a < 90 });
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
const REL = ['たがいに外部にある（はなれている）', '外接する', '2点で交わる', '内接する'];
/** 2つの円の位置関係のヒント図（4つの場合を並べる。r：大きい円の半径、r'：小さい円の半径、d：中心間の距離） */
function hintTwoCircles() {
  const F = Fig({ aria: '2つの円の位置関係の図', w: 300, h: 260 }), R1 = 0.5, R2 = 0.3;
  const cases = [['はなれている', 'd ＞ r ＋ r′', R1 + R2 + 0.28], ['外接する', 'd ＝ r ＋ r′', R1 + R2], ['2点で交わる', 'r − r′ ＜ d ＜ r ＋ r′', 0.55], ['内接する', 'd ＝ r − r′', R1 - R2]];
  cases.forEach(([nm, cond, d], i) => { const cx = (i % 2) * 2.7, cy = -Math.floor(i / 2) * 2.15, x0 = cx - d / 2;
    F.P('O' + i, x0, cy, false).P('Q' + i, x0 + d, cy, false).circ('O' + i, R1).circ('Q' + i, R2, 'thin');
    F.text(cx, cy - 0.78, nm, FC.text, 12).text(cx, cy - 1.08, cond, FC.given, 11); });
  return { text: '中心間の距離 d を、半径の和 r ＋ r′ と差 r − r′ とくらべよう。', html: F.svg(), data: { pts: F.pts, claims: [], labels: F.labels, geo: F.geo, ambig: !!F.ambig } };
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
    text = '点線は、頂点から向かいの辺に直角に交わるようにひいた線。この線を何という？';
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
      { hint: hintTwoCircles(), idea: '中心間の距離 d と、半径の和・差をくらべる。d ＞ 和：はなれている／d ＝ 和：外接／差 ＜ d ＜ 和：2点で交わる／d ＝ 差：内接。', steps: [`半径の和：${r1} + ${r2} = ${r1 + r2}、差：${r1} − ${r2} = ${r1 - r2}`, `d = ${d} は ${['和より大きい', '和と等しい', '差より大きく和より小さい', '差と等しい'][t]}`, `→ ${REL[t]}`], verifyOpt: o => REL.indexOf(o.html) === rel(d) });
  });

gen('T2G-4-1',
  () => {   // 整数の辺
    const [a, b, c] = pick(TRIPLES), what = pick(['斜辺', '他の辺']);
    const fig = ans => { const F = Fig({ aria: '直角三角形の図', h: 180 }); F.P('C', 0, 0).P('B', b, 0).P('A', 0, a).poly(['A', 'B', 'C']).right('B', 'C', 'A');
      if (ans === 'c') F.len('C', 'A', `${a}`, a).len('C', 'B', `${b}`, b).len('A', 'B', 'x', c, { ans: true }); else F.len('C', 'A', `${a}`, a).len('A', 'B', `${c}`, c).len('C', 'B', 'x', b, { ans: true }); return F.done(); };
    if (what === '斜辺') return qNum(`直角をはさむ2辺の長さが ${a} cm，${b} cm の直角三角形の斜辺の長さを求めなさい。`, F_(c), { post: ' cm', fig: fig('c'), idea: '三平方の定理：直角をはさむ2辺を a，b、斜辺を c とすると a² ＋ b² ＝ c²。',
      steps: [`<i>x</i><sup>2</sup> = ${a}<sup>2</sup> + ${b}<sup>2</sup> = ${a * a} + ${b * b} = ${c * c}`, `<i>x</i> ＞ 0 なので <i>x</i> = ${c}`], verify: v => v.mul(v).eq(F_(a * a + b * b)) && !v.isNeg() });
    return qNum(`斜辺の長さが ${c} cm，他の1辺の長さが ${a} cm の直角三角形の、残りの辺の長さを求めなさい。`, F_(b), { post: ' cm', fig: fig('b'), idea: '三平方の定理：a² ＋ b² ＝ c²（c が斜辺）。斜辺の2乗から、わかっている辺の2乗をひく。',
      steps: [`<i>x</i><sup>2</sup> = ${c}<sup>2</sup> − ${a}<sup>2</sup> = ${c * c} − ${a * a} = ${b * b}`, `<i>x</i> ＞ 0 なので <i>x</i> = ${b}`], verify: v => v.mul(v).add(F_(a * a)).eq(F_(c * c)) && !v.isNeg() });
  },
  () => {   // 根号の答え（□√□）
    for (let k = 0; k < 40; k++) {
      const a = ri(1, 9), b = ri(1, 9), [p, q] = sqrtSimp(a * a + b * b);
      if (q === 1 || p === 1) continue;
      return qNum(`直角をはさむ2辺の長さが ${a} cm，${b} cm の直角三角形の斜辺の長さは □√${q} cm です。□ にあてはまる数を求めなさい。`, F_(p), { post: `√${q} cm`, fig: (() => { const F = Fig({ aria: '直角三角形の図', h: 180 }); F.P('C', 0, 0).P('B', b, 0).P('A', 0, a).poly(['A', 'B', 'C']).right('B', 'C', 'A').len('C', 'A', `${a}`, a).len('C', 'B', `${b}`, b).len('A', 'B', '□√' + q, Math.hypot(a, b), { ans: true, av: p }); return F.done(); })(),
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
      idea: '2点を結ぶ線分を斜辺とする直角三角形をつくり、三平方の定理を使う。', steps: [`横の長さ：${nstr(x2)} − ${pn(x1)} = ${nstr(x2 - x1)}`, `たての長さ：${nstr(y2)} − ${pn(y1)} = ${nstr(y2 - y1)}`, `AB<sup>2</sup> = ${pn(x2 - x1)}<sup>2</sup> + ${pn(y2 - y1)}<sup>2</sup> = ${c * c}`, `AB = ${c}`], verify: v => v.mul(v).eq(F_((x2 - x1) ** 2 + (y2 - y1) ** 2)) && !v.isNeg() });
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
    const E = p.explain || (p.explain = {});
    E.idea = E.idea || IDEAS[id] || ''; E.steps = E.steps || []; E.rules = E.rules || [];
    if (!p.hint && HINTS[id]) p.hint = { text: HINTS[id], html: '', data: null };
    if (p.fig === undefined) { p.fig = ''; p.figData = null; }
    return p;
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
  version: '2.1.3',
  Fr, P, gcd, parseAnswer, valHTML, fracHTML, fh,
  genProblem, UNITS, UNIT_GENS,
  SEC, OUT, genSection, checkSet, judgeAnswer,
  hasSection: id => !!SEC[id], isOut: id => !!OUT[id],
};
root.MathEngine = MathEngine;
if (typeof module !== 'undefined' && module.exports) module.exports = MathEngine;
})(typeof window !== 'undefined' ? window : globalThis);
