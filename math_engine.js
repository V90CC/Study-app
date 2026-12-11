/* math_engine.js  v2.0.0  (2026-12-11)
 * Study Hub 数学：問題をつくる部分（画面には関係しない）。
 * もとは体系数学1第1章の試作の中に入っていた「core.js」です。Study Hub 共通の core.js と
 * 名前がぶつかるため、このファイル名に変え、中身を MathEngine の中に閉じこめました
 * （共通の core.js の関数と名前がぶつからない）。
 * ・第1章（正の数と負の数）の生成器は v1 のまま。
 * ・v2.0 で、1・2巻の各節の「確認テスト」用の生成器を追加。問題はすべて自作で、数はランダム。
 * ・答えは検算テスト（test_math.js）で、作り方と別の方法で確かめています。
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
function qNum(stem, answer, o = {}) {
  return Object.assign({ id: 'q' + (++_pid), kind: 'num', stem, exprHTML: o.expr || '', answer, answerHTML: (o.pre ? o.pre + ' ' : '') + fh(answer, o.style) + (o.post || ''),
    explain: { steps: o.steps || [], rules: o.rules || [] }, pre: o.pre || '', post: o.post || '', hint: o.hint || '', style: o.style || 'frac' }, o.extra || {}, { verify: o.verify });
}
function qMulti(stem, fields, o = {}) {
  return Object.assign({ id: 'q' + (++_pid), kind: 'multi', stem, exprHTML: o.expr || '', fields,
    answerHTML: fields.map(f => `${f.label} = ${fh(f.answer)}${f.post || ''}`).join('，'),
    explain: { steps: o.steps || [], rules: o.rules || [] }, hint: o.hint || '' }, { verify: o.verify });
}
/** 4択。opts:[{html, ok:bool, key}]（key が同じものは1つにする）。正解は1つだけ */
function qChoice(stem, correct, wrongs, o = {}) {
  const seen = new Set([correct.key]); const ws = [];
  for (const w of wrongs) { if (ws.length >= 3) break; if (w && !seen.has(w.key)) { seen.add(w.key); ws.push(w); } }
  if (ws.length < 3) return null;   // 選択肢が足りない → 作り直し
  const all = shuffle([Object.assign({ right: true }, correct), ...ws]);
  return Object.assign({ id: 'q' + (++_pid), kind: 'choice', stem, exprHTML: o.expr || '', choices: all.map(x => x.html), correct: all.findIndex(x => x.right),
    answerHTML: correct.html, explain: { steps: o.steps || [], rules: o.rules || [] } },
  { verifyOpt: o.verifyOpt ? (i => o.verifyOpt(all[i])) : null, optRaw: all });
}
const polyOpt = p => ({ html: p.html(), key: 'P' + p.html(), poly: p });
const txtOpt = s => ({ html: s, key: 'T' + s });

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
      { expr, steps: ['数を前に、文字はアルファベット順に。1 は書かない。'], verifyOpt: o => !!o.poly && o.poly.eq(right) });
  },
  () => {   // x×x×x → x³, a÷b
    const t = ri(1, 2);
    if (t === 1) {
      const n = ri(2, 4), c = nz(-5, 5);
      const right = P.v('x', c, n);
      const expr = `${Array(n).fill('x').join(' × ')} × ${par(c)}`;
      return qChoice('次の式を、×の記号を使わずに表しなさい。', polyOpt(right),
        [P.v('x', c * n), P.v('x', -c, n), P.v('x', c, n + 1), P.v('x', c, n - 1)].map(polyOpt), { expr, steps: ['同じ文字の積は累乗の指数で表す。'], verifyOpt: o => o.poly.eq(right) });
    }
    const a = ri(2, 9);
    const right = txtOpt(`${fracHTML('<i>x</i>', a)}`);
    return qChoice('次の式を、÷の記号を使わずに表しなさい。', right,
      [txtOpt(`${fracHTML(a, '<i>x</i>')}`), txtOpt(`${a}<i>x</i>`), txtOpt(`<i>x</i> − ${a}`), txtOpt(`${fracHTML(1, a * 2)}<i>x</i>`)],
      { expr: `<i>x</i> ÷ ${a}`, steps: ['÷ は分数の形に。わる数が分母。'], verifyOpt: o => o.key === right.key });
  },
  () => {   // 代金を文字式で（50円のものを a 個と…）
    const p = pick([30, 50, 80, 120, 150]), q = pick([100, 200, 500, 1000]);
    const items = pick(['薬草', 'スライムのぬいぐるみ', 'ボカロのCD', '星のシール']);
    const right = P.c(q).sub(P.v('a', p));
    return qChoice(`1個 ${p} 円の${items}を <i>a</i> 個買って、${q} 円出したときのおつりを表す式はどれですか。`, polyOpt(right),
      [P.c(q).add(P.v('a', p)), P.v('a', p).sub(P.c(q)), P.c(q - p).sub(P.v('a')), P.v('a', q).sub(P.c(p))].map(polyOpt),
      { steps: [`代金は ${p}×a＝${p}a（円）。おつり＝出したお金 − 代金。`], verifyOpt: o => o.poly.eq(right) });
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
      { expr, steps: ['ひく式の各項の符号を変えてから、同類項をまとめる。'], verifyOpt: o => sameByEval(e => o.poly.eval(e), e => A.eval(e).sub(Bp.eval(e))) && o.poly.eq(right) });
  },
  () => {   // k(ax+by) + m(cx+dy)
    const k = nz(-4, 5), m = nz(-4, 5), A = linPoly2(), Bp = linPoly2();
    const right = A.scale(k).add(Bp.scale(m));
    if (right.m.size < 2) return null;
    const expr = `${k === 1 ? '' : k === -1 ? MINUS : nstr(k)}(${A.html()}) ${m < 0 ? MINUS : '+'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}(${Bp.html()})`;
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [A.scale(k).add(Bp.scale(-m)), A.scale(k).add(Bp), A.add(Bp.scale(m)), A.scale(k).add(Bp.scale(m)).add(P.v('y', 2 * sgn()))].map(polyOpt),
      { expr, steps: ['分配法則でかっこをはずし、同類項（x どうし・y どうし）をまとめる。'], verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(F_(k)).add(Bp.eval(e).mul(F_(m)))) });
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
      { expr, steps: [`通分（分母を ${L} に）してから分子を計算する。ひく式の分子にはかっこをつける。`], verifyOpt: o => o.poly.eq(right) });
  });

// --- 単項式の乗法と除法 ---
gen('T1A-2-3',
  () => {   // (ax^m y)(bx y^n)
    const a = nz(-6, 6), b = nz(-6, 6);
    const A = P.v('x', a, ri(1, 2)).mul(P.v('y', 1, ri(0, 1) || 1)), Bp = P.v('x', b, 1).mul(P.v('y', 1, ri(1, 2)));
    const right = A.mul(Bp);
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [A.mul(Bp).scale(-1), A.add(Bp), P.v('x', a * b, 1).mul(P.v('y')), A.mul(Bp).mul(P.v('x'))].map(polyOpt),
      { expr: `${A.html()} × ${Bp.coef('x').isNeg() ? '(' + Bp.html() + ')' : Bp.html()}`, steps: ['係数どうし、文字どうしをかける。同じ文字は指数をたす。'], verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(Bp.eval(e))) });
  },
  () => {   // ax^2y ÷ bx
    const b = nz(-5, 5), k = nz(-6, 6), a = b * k;
    const A = P.v('x', a, 2).mul(P.v('y')), D = P.v('x', b);
    const right = P.v('x', k).mul(P.v('y'));
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [P.v('x', -k).mul(P.v('y')), P.v('x', k, 2).mul(P.v('y')), P.v('y', k), P.v('x', a * b).mul(P.v('y'))].map(polyOpt),
      { expr: `${A.html()} ÷ ${b < 0 ? '(' + D.html() + ')' : D.html()}`, steps: ['わり算は分数の形にして約分する。'], verifyOpt: o => o.poly.eq(right) && sameByEval(e => o.poly.eval(e).mul(D.eval(e)), e => A.eval(e)) });
  },
  () => {   // (−ax)^2
    const a = sgn() * ri(2, 5);
    const A = P.v('x', a);
    const right = A.mul(A);
    return qChoice('次の計算をしなさい。', polyOpt(right),
      [P.v('x', -a * a, 2), P.v('x', 2 * a, 2), P.v('x', a, 2), P.v('x', 2 * a)].map(polyOpt),
      { expr: `(${A.html()})<sup>2</sup>`, steps: ['かっこの中を2回かける。係数も2乗する（負の数の2乗は正）。'], verifyOpt: o => o.poly.eq(right) });
  });

// --- 式の値 ---
gen('T1A-2-4',
  () => {
    const x = nz(-5, 5), a = nz(-4, 4), b = ri(-9, 9);
    const f = P.v('x', a, 2).add(P.v('x', nz(-5, 5))).add(P.c(b));
    const ans = f.eval({ x: F_(x) });
    return qNum(`<i>x</i> = ${nstr(x)} のとき、次の式の値を求めなさい。`, ans, { expr: f.html(),
      steps: [`x に (${nstr(x)}) を代入する。負の数を代入するときはかっこをつける。`], verify: v => v.eq([...f.m].reduce((s, [k, c]) => { const e = Number(k.split(',')[2]); return s.add(c.mul(F_(Math.pow(x, e)))); }, F_(0))) });
  },
  () => {
    const x = nz(-4, 4), y = nz(-4, 4);
    const f = P.v('x', nz(-5, 5)).add(P.v('y', nz(-5, 5)));
    const g = P.v('x', nz(-3, 3)).sub(P.v('y', nz(-3, 3)));
    const ans = f.scale(2).sub(g).eval({ x: F_(x), y: F_(y) });
    return qNum(`<i>x</i> = ${nstr(x)}，<i>y</i> = ${nstr(y)} のとき、2(${f.html()}) ${MINUS} (${g.html()}) の値を求めなさい。`, ans,
      { steps: ['先に式を簡単にしてから代入すると楽。'], verify: v => v.eq(f.eval({ x: F_(x), y: F_(y) }).mul(F_(2)).sub(g.eval({ x: F_(x), y: F_(y) }))) });
  });

// --- 文字式の利用（等式の変形・整数の表し方）---
gen('T1A-2-5',
  () => {   // ax + by = c を y について解く
    const a = nz(-6, 6), b = nz(-5, 5), c = nz(-12, 12);
    const right = P.c(F_(c, b)).sub(P.v('x', F_(a, b)));
    const lhs = P.v('x', a).add(P.v('y', b));
    return qChoice(`等式 ${lhs.html()} = ${nstr(c)} を <i>y</i> について解いたものはどれですか。`, { html: `<i>y</i> = ${right.html()}`, key: 'P' + right.html(), poly: right },
      [P.c(F_(c, b)).add(P.v('x', F_(a, b))), P.c(F_(c - a, b)), P.c(F_(-c, b)).sub(P.v('x', F_(a, b))), P.c(c).sub(P.v('x', a))].map(p => ({ html: `<i>y</i> = ${p.html()}`, key: 'P' + p.html(), poly: p })),
      { steps: [`${nstr(a)}x を移項して、両辺を ${nstr(b)} でわる。`], verifyOpt: o => { for (let i = 0; i < 4; i++) { const x = F_(ri(-9, 9)); const y = o.poly.eval({ x }); if (!F_(a).mul(x).add(F_(b).mul(y)).eq(F_(c))) return false; } return true; } });
  },
  () => {   // 連続する整数・偶数の表し方
    const t = ri(1, 3);
    if (t === 1) {
      const right = P.v('x', 3).add(P.c(3));   // n,n+1,n+2 → 3n+3 （x を n のかわりに）
      return qChoice('<i>n</i> を整数とするとき、連続する3つの整数 <i>n</i>，<i>n</i>+1，<i>n</i>+2 の和を表す式はどれですか。', txtOpt('3<i>n</i> + 3'),
        ['3<i>n</i>', '3<i>n</i> + 2', '<i>n</i> + 3', '3<i>n</i> + 1'].map(txtOpt), { steps: ['n + (n+1) + (n+2) = 3n + 3 ＝ 3(n+1)。だから3の倍数。'], verifyOpt: o => o.key === 'T3<i>n</i> + 3' });
    }
    if (t === 2) return qChoice('<i>n</i> を整数とするとき、奇数を表す式はどれですか。', txtOpt('2<i>n</i> + 1'),
      ['2<i>n</i>', '<i>n</i> + 1', '3<i>n</i>', '<i>n</i><sup>2</sup>'].map(txtOpt), { steps: ['偶数は 2n、奇数は 2n＋1（2でわると1あまる数）。'], verifyOpt: o => o.key === 'T2<i>n</i> + 1' });
    return qChoice('十の位の数が <i>a</i>，一の位の数が <i>b</i> の2けたの自然数を表す式はどれですか。', txtOpt('10<i>a</i> + <i>b</i>'),
      ['<i>ab</i>', '<i>a</i> + <i>b</i>', '10<i>b</i> + <i>a</i>', '10(<i>a</i> + <i>b</i>)'].map(txtOpt), { steps: ['たとえば 47 ＝ 10×4 ＋ 7。'], verifyOpt: o => o.key === 'T10<i>a</i> + <i>b</i>' });
  });

// --- 方程式とその解 ---
gen('T1A-3-1',
  () => {
    const s = ri(-4, 5), a = nz(-5, 5), c = ri0(-5, 5, [a]), b = ri(-9, 9), d = (a - c) * s + b;
    const L = P.lin(a, b), R = P.lin(c, d);
    const opts = new Set([s]); while (opts.size < 4) opts.add(ri(-5, 6));
    const list = [...opts];
    return qChoice(`次の方程式の解はどれですか。`, txtOpt(`<i>x</i> = ${nstr(s)}`), list.filter(v => v !== s).map(v => txtOpt(`<i>x</i> = ${nstr(v)}`)),
      { expr: `${L.html()} = ${R.html()}`, steps: ['それぞれ代入して、左辺と右辺が等しくなるものが解。'], verifyOpt: o => { const v = Number(o.html.replace(/<[^>]+>/g, '').replace('x = ', '').replace(MINUS, '-')); return L.eval({ x: F_(v) }).eq(R.eval({ x: F_(v) })); } });
  });

// --- １次方程式の解き方 ---
function eqCheck(L, R) { return v => L.eval({ x: v }).eq(R.eval({ x: v })); }
gen('T1A-3-2',
  () => {   // ax+b = cx+d
    const s = nz(-8, 8), a = nz(-7, 7), c = ri0(-7, 7, [a]), b = ri(-12, 12), d = (a - c) * s + b;
    const L = P.lin(a, b), R = P.lin(c, d);
    return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr: `${L.html()} = ${R.html()}`, steps: ['x の項を左辺に、数の項を右辺に移項してまとめる。'], verify: eqCheck(L, R) });
  },
  () => {   // a(x+b) = c(x−d) + e
    const s = nz(-6, 6), a = nz(-5, 5), b = nz(-6, 6), c = ri0(-5, 5, [a, 0]), dd = nz(-6, 6);
    const L = P.lin(1, b).scale(a), Rr = P.lin(1, -dd).scale(c);
    const e = L.eval({ x: F_(s) }).sub(Rr.eval({ x: F_(s) }));
    const R = Rr.add(P.c(e));
    const expr = `${a === -1 ? MINUS : a === 1 ? '' : nstr(a)}(${P.lin(1, b).html()}) = ${c === -1 ? MINUS : c === 1 ? '' : nstr(c)}(${P.lin(1, -dd).html()})${e.n === 0 ? '' : (e.isNeg() ? ' ' + MINUS + ' ' : ' + ') + Math.abs(e.n)}`;
    return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr, steps: ['かっこをはずしてから移項する。'], verify: eqCheck(L, R) });
  },
  () => {   // 分数の係数 (x+a)/p = (x−b)/q  → 解は整数
    for (let k = 0; k < 40; k++) {
      const p = pick([2, 3, 4, 5]), q = pick([2, 3, 4, 6].filter(z => z !== p)), a = nz(-6, 6);
      // (s+a)/p = (s−b)/q → b = s − q(s+a)/p
      const s = nz(-9, 9); if ((s + a) % p) continue;
      const b = s - q * (s + a) / p; if (b === 0 || Math.abs(b) > 15) continue;
      const L = P.lin(1, a).scale(F_(1, p)), R = P.lin(1, -b).scale(F_(1, q));
      return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr: `${fracHTML(P.lin(1, a).html(), p)} = ${fracHTML(P.lin(1, -b).html(), q)}`, steps: [`両辺に ${lcm(p, q)} をかけて分母をはらう。`], verify: eqCheck(L, R) });
    }
    return null;
  },
  () => {   // 小数の係数
    const s = nz(-6, 6), a = nz(-9, 9), c = ri0(-9, 9, [a]), b = ri(-20, 20);
    const d = (a - c) * s + b;   // 10倍した式: ax + b = cx + d
    const dec = v => (v < 0 ? MINUS : '') + (Math.abs(v) / 10).toFixed(1);
    const L = P.lin(F_(a, 10), F_(b, 10)), R = P.lin(F_(c, 10), F_(d, 10));
    const side = (k, m) => `${dec(k)}<i>x</i>${m === 0 ? '' : (m < 0 ? ' ' + MINUS + ' ' : ' + ') + (Math.abs(m) / 10).toFixed(1)}`;
    return qNum('次の方程式を解きなさい。', F_(s), { pre: '<i>x</i> =', expr: `${side(a, b)} = ${side(c, d)}`, steps: ['両辺を10倍して、小数をなくしてから解く。'], verify: eqCheck(L, R) });
  });

// --- １次方程式の利用（文章題）---
gen('T1A-3-3',
  () => {   // 個数と代金
    const p = pick([80, 100, 120, 150]), q = pick([50, 60, 70, 90]), n = ri(8, 15), x = ri(2, n - 2);
    const total = p * x + q * (n - x);
    const A = pick(['ポーション', '星のかけら', 'メダル']), Bn = pick(['薬草', 'あめ', 'カード']);
    return qNum(`1個 ${p} ゴールドの${A}と、1個 ${q} ゴールドの${Bn}をあわせて ${n} 個買ったら、代金は ${total} ゴールドでした。${A}は何個買いましたか。`, F_(x),
      { post: ' 個', steps: [`${A}を x 個とすると、${p}x + ${q}(${n} − x) = ${total}`], verify: v => v.isInt() && v.n >= 0 && v.n <= n && p * v.n + q * (n - v.n) === total });
  },
  () => {   // 速さ（追いつく）
    const v1 = pick([60, 70, 80]), v2 = pick([180, 200, 240, 300]), t0 = pick([10, 12, 15, 20]);
    // 弟が分速 v1 で出発、t0 分後に兄が分速 v2 で追う。追いつくのは兄の出発から x 分後: v2 x = v1 (x + t0)
    if ((v1 * t0) % (v2 - v1)) return null;
    const x = v1 * t0 / (v2 - v1);
    return qNum(`ライダーの友だちが家を出て分速 ${v1} m で歩いていきました。その ${t0} 分後に、ライダーがバイクで分速 ${v2} m で追いかけました。ライダーは出発してから何分後に追いつきますか。`, F_(x),
      { post: ' 分後', steps: [`x 分後に追いつくとすると、${v2}x = ${v1}(x + ${t0})`], verify: v => F_(v2).mul(v).eq(F_(v1).mul(v.add(F_(t0)))) });
  },
  () => {   // 年れい・配る（過不足）
    const per1 = ri(3, 5), per2 = per1 + ri(1, 2), n = ri(5, 12), over = ri(2, 9);
    const total = per1 * n + over, short = per2 * n - total;
    if (short <= 0) return null;
    return qNum(`スライムのシールを何人かに配ります。1人に ${per1} 枚ずつ配ると ${over} 枚あまり、${per2} 枚ずつ配ると ${short} 枚たりません。人数は何人ですか。`, F_(n),
      { post: ' 人', steps: [`人数を x 人とすると、${per1}x + ${over} = ${per2}x − ${short}`], verify: v => F_(per1).mul(v).add(F_(over)).eq(F_(per2).mul(v).sub(F_(short))) });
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
        { expr: `<div>${L1.html()} = ${nstr(r1)}</div><div>${L2.html()} = ${nstr(r2)}</div>`, steps: ['どちらかの文字の係数をそろえて、たすかひくかして消す。'], verify: simulCheck([L1, P.c(r1)], [L2, P.c(r2)]) });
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
        { expr: `<div><i>y</i> = ${P.lin(a, b).html()}</div><div>${e2[0].html()} = ${nstr(r)}</div>`, steps: ['上の式を下の式の y に代入する。'], verify: simulCheck(e1, e2) });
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
        { steps: [`${A}を x 円、${Bn}を y 円として、${a1}x + ${b1}y = ${t1}，${a2}x + ${b2}y = ${t2}`], verify: ([x, y]) => F_(a1).mul(x).add(F_(b1).mul(y)).eq(F_(t1)) && F_(a2).mul(x).add(F_(b2).mul(y)).eq(F_(t2)) });
    }
    return null;
  },
  () => {   // 道のり（歩く・走る）
    for (let k = 0; k < 40; k++) {
      const v1 = pick([60, 70, 80]), v2 = pick([150, 160, 200]), t1 = ri(5, 20), t2 = ri(3, 15);
      const D = v1 * t1 + v2 * t2, T = t1 + t2;
      return qMulti(`家から ${D} m はなれた駅まで行くのに、はじめは分速 ${v1} m で歩き、とちゅうから分速 ${v2} m で走ったら、全部で ${T} 分かかりました。歩いた時間と走った時間を求めなさい。`,
        [{ label: '歩いた時間', answer: F_(t1), post: ' 分' }, { label: '走った時間', answer: F_(t2), post: ' 分' }],
        { steps: [`歩いた時間を x 分、走った時間を y 分として、x + y = ${T}，${v1}x + ${v2}y = ${D}`], verify: ([x, y]) => x.add(y).eq(F_(T)) && F_(v1).mul(x).add(F_(v2).mul(y)).eq(F_(D)) });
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
    return qChoice(`<i>a</i> &lt; <i>b</i> のとき、□ にあてはまる記号はどれですか。`, txtOpt(right), [txtOpt(right === '&lt;' ? '&gt;' : '&lt;'), txtOpt('='), txtOpt('どちらともいえない')], { expr: txt, steps: ['両辺に同じ数をたしたり引いたりしても、不等号の向きは変わらない。負の数をかけたり、負の数でわったりすると、向きが変わる。'], verifyOpt });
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
      { expr: `${L.html()} ${dir} ${nstr(c)}`, steps: ['方程式と同じように解く。ただし負の数でわるときは不等号の向きを変える。'],
        verifyOpt: o => { const m = o.html.match(/(&gt;|&lt;|≧|≦) (.+)$/); const v = Number(m[2].replace(/<[^>]+>/g, '').replace(MINUS, '-')); for (let xx = -15; xx <= 15; xx++) { const orig = test(dir, c, a * xx + b); if (orig !== test(m[1], v, xx)) return false; } return true; } });
  });

gen('T1A-4-3',
  () => {   // いくつまで買える
    const p = pick([120, 150, 180, 200]), q = pick([60, 80, 90, 100]), base = ri(1, 3), budget = pick([1000, 1200, 1500, 2000]);
    // 本 base 冊(q円ずつ)と、p円のものを x 個。base*q + p x ≦ budget
    const ans = Math.floor((budget - base * q) / p);
    if (ans < 1) return null;
    return qNum(`${budget} 円以内で、${q} 円のノートを ${base} 冊と、1個 ${p} 円の変身ベルトのシールをできるだけ多く買います。シールは最大何個買えますか。`, F_(ans),
      { post: ' 個', steps: [`${q}×${base} + ${p}x ≦ ${budget} を解いて、あてはまる最大の整数。`], verify: v => v.isInt() && base * q + p * v.n <= budget && base * q + p * (v.n + 1) > budget });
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
          steps: ['それぞれの不等式を解き、共通する範囲を数直線で考える。'], verify: v => { let c = 0; for (let x = -100; x <= 100; x++) if (ok(x)) c++; return v.eq(F_(c)); } });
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
        [`<i>y</i> = <i>x</i> + ${a}`, `<i>y</i> = ${fracHTML('<i>x</i>', a)}`, `<i>y</i> = <i>x</i><sup>${a}</sup>`, `<i>y</i> = ${fracHTML(a, '<i>x</i>')}`].map(txtOpt), { steps: ['周の長さ＝1辺×辺の数。'], verifyOpt: o => o.key === `T<i>y</i> = ${a}<i>x</i>` });
    }
    if (t === 2) return qChoice('次のうち、<i>y</i> が <i>x</i> の関数であるといえないものはどれですか。', txtOpt('身長 <i>x</i> cm の人の体重 <i>y</i> kg'),
      ['1本 <i>x</i> 円のペン3本の代金 <i>y</i> 円', '1辺 <i>x</i> cm の正方形の面積 <i>y</i> cm<sup>2</sup>', '分速 80 m で <i>x</i> 分歩いた道のり <i>y</i> m', '100 ページの本を <i>x</i> ページ読んだ残り <i>y</i> ページ'].map(txtOpt),
      { steps: ['x を決めると y がただ1つに決まるとき「y は x の関数」。身長が同じでも体重はいろいろ。'], verifyOpt: o => o.key === 'T身長 <i>x</i> cm の人の体重 <i>y</i> kg' });
    const lo = ri(-5, 0), hi = ri(2, 7);
    let cnt = 0; for (let x = lo; x <= hi; x++) cnt++;
    return qNum(`変数 <i>x</i> の変域が ${nstr(lo)} ≦ <i>x</i> ≦ ${hi} のとき、<i>x</i> がとる整数の値は何個ありますか。`, F_(hi - lo + 1), { post: ' 個', verify: v => v.eq(F_(cnt)) });
  });

gen('T1A-5-2',
  () => {
    const a = nz(-6, 6), x1 = nz(-5, 5), x2 = ri0(-6, 6, [0, x1]);
    return qNum(`<i>y</i> は <i>x</i> に比例し、<i>x</i> = ${nstr(x1)} のとき <i>y</i> = ${nstr(a * x1)} です。<i>x</i> = ${nstr(x2)} のときの <i>y</i> の値を求めなさい。`, F_(a * x2),
      { pre: '<i>y</i> =', steps: ['y = ax に代入して a を求める。'], verify: v => v.mul(F_(x1)).eq(F_(a * x1).mul(F_(x2))) });
  },
  () => {
    const n = nz(-4, 4), d = ri(1, 3); const a = F_(n, d);
    const px = d * nz(-3, 3), py = a.mul(F_(px));
    return qNum(`比例のグラフが点 (${nstr(px)}, ${fh(py)}) を通ります。比例定数を求めなさい。`, a, { pre: '比例定数', verify: v => v.mul(F_(px)).eq(py) });
  });

gen('T1A-5-3',
  () => {
    const a = nz(-36, 36), divs = []; for (let x = 1; x <= Math.abs(a); x++) if (a % x === 0) divs.push(x, -x);
    if (divs.length < 4) return null;
    const x1 = pick(divs), x2 = pick(divs.filter(v => v !== x1));
    return qNum(`<i>y</i> は <i>x</i> に反比例し、<i>x</i> = ${nstr(x1)} のとき <i>y</i> = ${nstr(a / x1)} です。<i>x</i> = ${nstr(x2)} のときの <i>y</i> の値を求めなさい。`, F_(a / x2),
      { pre: '<i>y</i> =', steps: ['xy = a（一定）を使う。'], verify: v => v.mul(F_(x2)).eq(F_(x1 * (a / x1))) });
  });

gen('T1A-5-4',
  () => {   // 歯車（反比例）
    const t1 = pick([12, 16, 18, 20, 24, 30, 36]), r1 = pick([2, 3, 4, 5, 6]), t2 = pick([8, 9, 10, 12, 15, 18, 20, 24, 40, 45, 48]);
    if ((t1 * r1) % t2) return null;
    return qNum(`歯の数が ${t1} の歯車Aと、歯の数が ${t2} の歯車Bがかみ合っています。Aが毎秒 ${r1} 回転するとき、Bは毎秒何回転しますか。`, F_(t1 * r1, t2),
      { post: ' 回転', steps: ['（歯の数）×（回転数）はAとBで等しい。'], verify: v => v.mul(F_(t2)).eq(F_(t1 * r1)) });
  },
  () => {   // 比例：曲の長さ
    const bpm = pick([120, 150, 160, 180, 200]), beats = pick([240, 300, 360, 400, 480, 600]);
    if ((beats * 60) % bpm) return null;
    return qNum(`ボカロ曲のテンポが 1分間に ${bpm} 拍です。${beats} 拍ぶんの長さは何秒ですか。`, F_(beats * 60, bpm), { post: ' 秒', steps: ['拍の数は時間に比例する。'], verify: v => v.mul(F_(bpm)).eq(F_(beats * 60)) });
  });

gen('T1A-5-5',
  () => {   // 2点を通る直線の式
    for (let k = 0; k < 30; k++) {
      const a = nz(-4, 4), b = ri(-6, 6), x1 = ri(-4, 4), x2 = ri0(-4, 4, [x1]);
      const y1 = a * x1 + b, y2 = a * x2 + b;
      const right = P.lin(a, b), opt = p => ({ html: `<i>y</i> = ${p.html()}`, key: 'P' + p.html(), poly: p });
      return qChoice(`2点 (${nstr(x1)}, ${nstr(y1)})，(${nstr(x2)}, ${nstr(y2)}) を通る直線の式はどれですか。`, opt(right),
        [P.lin(-a, b), P.lin(a, -b), P.lin(b === 0 ? a + 1 : b, a), P.lin(a, b + (b === 0 ? 2 : -2 * Math.sign(b)))].map(opt),
        { steps: ['変化の割合（yの増加量÷xの増加量）で傾きを求め、1点を代入して切片を求める。'], verifyOpt: o => o.poly.eval({ x: F_(x1) }).eq(F_(y1)) && o.poly.eval({ x: F_(x2) }).eq(F_(y2)) });
    }
    return null;
  },
  () => {   // 変化の割合・yの増加量
    const n = nz(-5, 5), d = pick([1, 1, 2, 3]), a = F_(n, d), b = ri(-6, 6), dx = d * ri(1, 4);
    return qNum(`1次関数 <i>y</i> = ${P.lin(a, b).html()} で、<i>x</i> の値が ${dx} 増加するとき、<i>y</i> の増加量を求めなさい。`, a.mul(F_(dx)),
      { steps: ['yの増加量 ＝ 変化の割合 × xの増加量。'], verify: v => { const x0 = F_(ri(-5, 5)); const f = x => a.mul(x).add(F_(b)); return v.eq(f(x0.add(F_(dx))).sub(f(x0))); } });
  });

gen('T1A-5-6',
  () => {   // 2直線の交点
    for (let k = 0; k < 30; k++) {
      const x = ri(-5, 5), y = ri(-6, 6), a1 = nz(-4, 4), a2 = ri0(-4, 4, [a1]);
      const b1 = y - a1 * x, b2 = y - a2 * x;
      const l1 = P.lin(a1, b1), l2 = P.lin(a2, b2);
      return qMulti(`2直線 <i>y</i> = ${l1.html()} と <i>y</i> = ${l2.html()} の交点の座標を求めなさい。`, [{ label: '<i>x</i>座標', answer: F_(x) }, { label: '<i>y</i>座標', answer: F_(y) }],
        { steps: ['2つの式を連立方程式として解く。'], verify: ([X, Y]) => l1.eval({ x: X }).eq(Y) && l2.eval({ x: X }).eq(Y) });
    }
    return null;
  });

gen('T1A-5-7',
  () => {   // 水そう
    const v0 = pick([10, 20, 30, 40]), r = pick([2, 3, 4, 5]), t = ri(5, 20);
    return qNum(`水が ${v0} L 入っている水そうに、毎分 ${r} L ずつ水を入れます。水の量が ${v0 + r * t} L になるのは、入れはじめてから何分後ですか。`, F_(t),
      { post: ' 分後', steps: [`y = ${r}x + ${v0} に y = ${v0 + r * t} を代入する。`], verify: v => F_(r).mul(v).add(F_(v0)).eq(F_(v0 + r * t)) });
  },
  () => {   // ろうそく
    const h = pick([18, 20, 24, 30]), r = pick([F_(1, 2), F_(2, 3), F_(1), F_(3, 2)]);
    const t = r.d * ri(2, 6), left = F_(h).sub(r.mul(F_(t)));
    if (left.isNeg() || left.n === 0) return null;
    return qNum(`長さ ${h} cm のろうそくが、火をつけると毎分 ${fh(r)} cm ずつ短くなります。火をつけてから ${t} 分後のろうそくの長さは何 cm ですか。`, left,
      { post: ' cm', verify: v => v.add(r.mul(F_(t))).eq(F_(h)) });
  });

// ======== 体系数学1 幾何編 ========
out('T1G-1-1', '用語と記号の確認が中心のため（あとでAI採点で）');
out('T1G-1-2', '図形の移動は図を見て答えるため');
out('T1G-1-3', '作図のため');
gen('T1G-1-4',
  () => {   // おうぎ形の弧の長さ（πの係数）
    const r = ri(2, 12), deg0 = pick([30, 45, 60, 72, 90, 120, 135, 150, 180, 210, 240, 270, 300]);
    const L = F_(2 * r * deg0, 360);
    return qNum(`半径 ${r} cm，中心角 ${deg0}${deg} のおうぎ形の弧の長さを求めなさい。（π の前の数を入力）`, L,
      { post: 'π cm', steps: ['弧の長さ ＝ 2πr × 中心角/360'], verify: v => v.mul(F_(360)).eq(F_(2 * r * deg0)) });
  },
  () => {   // おうぎ形の面積
    const r = ri(2, 12), deg0 = pick([30, 45, 60, 90, 120, 135, 150, 180, 240, 270]);
    return qNum(`半径 ${r} cm，中心角 ${deg0}${deg} のおうぎ形の面積を求めなさい。（π の前の数を入力）`, F_(r * r * deg0, 360),
      { post: 'π cm<sup>2</sup>', steps: ['面積 ＝ πr² × 中心角/360（または 1/2 × 弧 × 半径）'], verify: v => { const arc = F_(2 * r * deg0, 360); return v.eq(arc.mul(F_(r)).mul(F_(1, 2))); } });
  },
  () => {   // 中心角を求める
    const r = ri(3, 12), arcCoef = ri(1, 2 * r - 1);   // 弧 = arcCoef π
    const ang = F_(arcCoef * 360, 2 * r);
    if (!ang.isInt()) return null;
    return qNum(`半径 ${r} cm，弧の長さ ${arcCoef}π cm のおうぎ形の中心角を求めなさい。`, ang, { post: deg, verify: v => F_(2 * r).mul(v).eq(F_(arcCoef * 360)) });
  });

gen('T1G-2-1',
  () => {   // 正多面体
    const S = [['正四面体', 4, 6, 4], ['正六面体', 6, 12, 8], ['正八面体', 8, 12, 6], ['正十二面体', 12, 30, 20], ['正二十面体', 20, 30, 12]];
    const [nm, f, e, v] = pick(S), what = pick(['辺', '頂点']);
    const ans = what === '辺' ? e : v;
    return qNum(`${nm}の${what}の数はいくつですか。`, F_(ans), { steps: [`${nm}：面 ${f}・辺 ${e}・頂点 ${v}（面 − 辺 + 頂点 ＝ 2）`], verify: x => { const V = what === '頂点' ? x.n : v, E = what === '辺' ? x.n : e; return x.isInt() && f - E + V === 2 && (what === '辺' ? (E === e) : (V === v)); } });
  },
  () => {   // 角柱・角錐
    const n = ri(3, 9), kind = pick(['角柱', '角錐']), what = pick(['面', '辺', '頂点']);
    const ans = kind === '角柱' ? { 面: n + 2, 辺: 3 * n, 頂点: 2 * n }[what] : { 面: n + 1, 辺: 2 * n, 頂点: n + 1 }[what];
    const nm = ['', '', '', '三', '四', '五', '六', '七', '八', '九'][n] + kind;
    return qNum(`${nm}の${what}の数はいくつですか。`, F_(ans), { verify: x => { const t = kind === '角柱' ? [n + 2, 3 * n, 2 * n] : [n + 1, 2 * n, n + 1]; return t[0] - t[1] + t[2] === 2 && x.eq(F_(t[['面', '辺', '頂点'].indexOf(what)])); } });
  });
out('T1G-2-2', '空間での位置関係は図を見て答えるため');
out('T1G-2-3', '投影図・回転体は図を見て答えるため');
gen('T1G-2-4',
  () => {   // 円柱・円錐の体積
    const r = ri(2, 9), h = ri(3, 12), kind = pick(['円柱', '円錐']);
    const V = kind === '円柱' ? F_(r * r * h) : F_(r * r * h, 3);
    return qNum(`底面の半径 ${r} cm，高さ ${h} cm の${kind}の体積を求めなさい。（π の前の数を入力）`, V,
      { post: 'π cm<sup>3</sup>', steps: [kind === '円柱' ? '体積 ＝ 底面積 × 高さ' : '体積 ＝ 1/3 × 底面積 × 高さ'], verify: v => v.mul(F_(kind === '円柱' ? 1 : 3)).eq(F_(r * r * h)) });
  },
  () => {   // 球
    const r = ri(1, 9), what = pick(['体積', '表面積']);
    const v = what === '体積' ? F_(4 * r * r * r, 3) : F_(4 * r * r);
    return qNum(`半径 ${r} cm の球の${what}を求めなさい。（π の前の数を入力）`, v,
      { post: what === '体積' ? 'π cm<sup>3</sup>' : 'π cm<sup>2</sup>', steps: [what === '体積' ? '球の体積 ＝ 4/3 πr³' : '球の表面積 ＝ 4πr²'], verify: x => what === '体積' ? x.mul(F_(3)).eq(F_(4 * r ** 3)) : x.eq(F_(4 * r ** 2)) });
  },
  () => {   // 円柱の表面積
    const r = ri(2, 8), h = ri(2, 12);
    return qNum(`底面の半径 ${r} cm，高さ ${h} cm の円柱の表面積を求めなさい。（π の前の数を入力）`, F_(2 * r * r + 2 * r * h),
      { post: 'π cm<sup>2</sup>', steps: ['表面積 ＝ 底面積×2 ＋ 側面積（側面は 縦 h，横 2πr の長方形）'], verify: x => x.eq(F_(2 * r * r).add(F_(2 * r).mul(F_(h)))) });
  });

// --- 平行線と角（図つき）---
function svgParallel(a, mark) {
  // 2本の平行線と1本の交わる直線。a＝上の交点の右上の角。mark＝下の交点の角の位置（'ur','ul','dr','dl'）
  const W = 300, H = 170, y1 = 50, y2 = 120;
  const t = Math.tan((90 - a) * Math.PI / 180);   // 傾き（x の進み/ y の進み）
  const cx = 150, x1 = cx + (H / 2 - y1) * t, x2 = cx + (H / 2 - y2) * t;
  const lx = cx + (H / 2 - 0) * t, rx = cx + (H / 2 - H) * t;
  const arc = (x, y, q, lab, color) => {
    const r = 18, ang = { ur: [-a, 0], ul: [-180, -a], dr: [0, 180 - a], dl: [180 - a, 180] }[q];
    const p = d => [x + r * Math.cos(d * Math.PI / 180), y + r * Math.sin(d * Math.PI / 180)];
    const [s, e] = ang, [sx, sy] = p(s), [ex, ey] = p(e), [mx, my] = p((s + e) / 2).map((v, i) => i ? y + (v - y) * 1.9 : x + (v - x) * 1.9);
    return `<path d="M${sx.toFixed(1)},${sy.toFixed(1)} A${r},${r} 0 0,1 ${ex.toFixed(1)},${ey.toFixed(1)}" fill="none" stroke="${color}" stroke-width="2.5"/><text x="${mx.toFixed(1)}" y="${(my + 5).toFixed(1)}" fill="${color}" font-size="15" font-weight="700" text-anchor="middle">${lab}</text>`;
  };
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:340px" role="img" aria-label="平行線と角の図">
    <line x1="10" y1="${y1}" x2="${W - 10}" y2="${y1}" stroke="#cbd5e1" stroke-width="2"/><line x1="10" y1="${y2}" x2="${W - 10}" y2="${y2}" stroke="#cbd5e1" stroke-width="2"/>
    <text x="${W - 14}" y="${y1 - 6}" fill="#94a3b8" font-size="12" text-anchor="end">ℓ</text><text x="${W - 14}" y="${y2 - 6}" fill="#94a3b8" font-size="12" text-anchor="end">m</text>
    <line x1="${lx.toFixed(1)}" y1="0" x2="${rx.toFixed(1)}" y2="${H}" stroke="#cbd5e1" stroke-width="2"/>
    ${arc(x1, y1, 'ur', a + '°', '#fbbf24')}${arc(x2, y2, mark, 'x', '#38bdf8')}</svg>`;
}
gen('T1G-3-1',
  () => {
    const a = pick([35, 40, 48, 55, 62, 70, 75, 110, 118, 125, 130, 140]), mark = pick(['ur', 'ul', 'dr', 'dl']);
    const ans = (mark === 'ur' || mark === 'dl') ? a : 180 - a;
    return qNum('図で ℓ // m のとき、∠<i>x</i> の大きさを求めなさい。', F_(ans),
      { expr: svgParallel(a, mark), post: deg, steps: [mark === 'ur' ? '同位角は等しい。' : mark === 'dl' ? '錯角（同位角の対頂角）は等しい。' : '一直線は 180°。となりの角は 180° − ' + a + '°。'],
        verify: v => { // 下の交点の4つの角：同位角 a，その対頂角 a，となり 180−a（直線の角を足して 360 になるかでも確かめる）
          const angs = { ur: a, dl: a, ul: 180 - a, dr: 180 - a }; return v.eq(F_(angs[mark])) && angs.ur + angs.ul + angs.dr + angs.dl === 360; } });
  },
  () => {   // 三角形の外角
    const a = ri(25, 80), b = ri(25, 80);
    return qNum(`三角形の2つの内角が ${a}${deg} と ${b}${deg} のとき、残りの角の外角は何度ですか。`, F_(a + b), { post: deg, steps: ['三角形の外角は、そのとなりにない2つの内角の和に等しい。'], verify: v => F_(180).sub(F_(180 - a - b)).eq(v) });
  });

gen('T1G-3-2',
  () => {
    const n = ri(5, 12), what = pick(['内角の和', '1つの内角', '1つの外角']);
    if (what === '1つの内角' && (180 * (n - 2)) % n) return null;
    if (what === '1つの外角' && 360 % n) return null;
    const ans = what === '内角の和' ? 180 * (n - 2) : what === '1つの内角' ? 180 * (n - 2) / n : 360 / n;
    const nm = n <= 10 ? ['', '', '', '三', '四', '五', '六', '七', '八', '九', '十'][n] : String(n);
    return qNum(`${what === '内角の和' ? '' : '正'}${nm}角形の${what}を求めなさい。`, F_(ans), { post: deg, steps: ['n角形の内角の和 ＝ 180°×(n − 2)。外角の和はいつも 360°。'],
      verify: v => { const sumIn = 360 * n / 2 - 360; /* 三角形に分けた別の数え方：中の1点から n 個の三角形 − 中心の360° */ return what === '内角の和' ? v.eq(F_(sumIn)) : what === '1つの内角' ? v.eq(F_(sumIn, n)) : v.add(F_(sumIn, n)).eq(F_(180)); } });
  },
  () => {   // 内角の和から何角形か
    const n = ri(5, 14);
    return qNum(`内角の和が ${180 * (n - 2)}${deg} の多角形は何角形ですか。（数だけを入力）`, F_(n), { post: ' 角形', verify: v => F_(180).mul(v.sub(F_(2))).eq(F_(180 * (n - 2))) });
  });

const CONG = ['3組の辺がそれぞれ等しい', '2組の辺とその間の角がそれぞれ等しい', '1組の辺とその両端の角がそれぞれ等しい'];
gen('T1G-3-3',
  () => {
    const t = ri(0, 2);
    const given = ['AB = DE，BC = EF，CA = FD', 'AB = DE，BC = EF，∠B = ∠E', 'BC = EF，∠B = ∠E，∠C = ∠F'][t];
    return qChoice(`△ABC と △DEF で、${given} のとき、2つの三角形は合同です。使った合同条件はどれですか。`, txtOpt(CONG[t]),
      [...CONG.filter((_, i) => i !== t), '3つの角がそれぞれ等しい'].map(txtOpt), { steps: ['等しい辺と角の組み合わせを確かめる。角は「間の角」「両端の角」に注意。'], verifyOpt: o => o.key === 'T' + CONG[t] });
  },
  () => {   // 合同とはいえないもの
    return qChoice('次のうち、△ABC ≡ △DEF といえないものはどれですか。', txtOpt('∠A = ∠D，∠B = ∠E，∠C = ∠F'),
      ['AB = DE，BC = EF，CA = FD', 'AB = DE，∠A = ∠D，∠B = ∠E', 'AB = DE，AC = DF，∠A = ∠D'].map(txtOpt), { steps: ['3つの角が等しいだけでは、大きさがちがう（相似）かもしれない。'], verifyOpt: o => o.key === 'T∠A = ∠D，∠B = ∠E，∠C = ∠F' });
  });
out('T1G-3-4', '証明を書く単元のため（あとでAI採点で）');

gen('T1G-4-1',
  () => {
    const t = ri(1, 2);
    if (t === 1) { const top = 2 * ri(10, 70); return qNum(`頂角が ${top}${deg} の二等辺三角形の底角を求めなさい。`, F_((180 - top) / 2), { post: deg, steps: ['二等辺三角形の底角は等しい。(180° − 頂角) ÷ 2'], verify: v => v.mul(F_(2)).add(F_(top)).eq(F_(180)) }); }
    const base = ri(20, 80); return qNum(`底角が ${base}${deg} の二等辺三角形の頂角を求めなさい。`, F_(180 - 2 * base), { post: deg, verify: v => v.add(F_(2 * base)).eq(F_(180)) });
  });
const RCONG = ['斜辺と1つの鋭角がそれぞれ等しい', '斜辺と他の1辺がそれぞれ等しい'];
gen('T1G-4-2',
  () => {
    const t = ri(0, 1);
    const given = t === 0 ? '∠C = ∠F = 90°，AB = DE，∠A = ∠D' : '∠C = ∠F = 90°，AB = DE，BC = EF';
    return qChoice(`△ABC と △DEF で、${given} のとき、使える直角三角形の合同条件はどれですか。`, txtOpt(RCONG[t]),
      [RCONG[1 - t], '2組の辺とその間の角がそれぞれ等しい', '3つの角がそれぞれ等しい'].map(txtOpt), { steps: ['直角三角形では、斜辺（直角の向かいの辺）が等しいかをまず見る。'], verifyOpt: o => o.key === 'T' + RCONG[t] });
  });
gen('T1G-4-3',
  () => {
    const A = ri(40, 140), what = pick(['∠B', '∠C']);
    const ans = what === '∠B' ? 180 - A : A;
    return qNum(`平行四辺形 ABCD で ∠A = ${A}${deg} のとき、${what} を求めなさい。`, F_(ans), { post: deg, steps: ['平行四辺形の対角は等しく、となり合う角の和は 180°。'], verify: v => { const ang = { A, B: 180 - A, C: A, D: 180 - A }; return ang.A + ang.B + ang.C + ang.D === 360 && v.eq(F_(ang[what[1]])); } });
  },
  () => qChoice('四角形 ABCD が平行四辺形になるとは限らないものはどれですか。', txtOpt('AB // DC，AD = BC'),
    ['AB // DC，AB = DC', '2本の対角線がそれぞれの中点で交わる', 'AB = DC，AD = BC'].map(txtOpt), { steps: ['1組の辺が平行で、別の1組が等しいだけでは、台形（等脚台形）のこともある。'], verifyOpt: o => o.key === 'TAB // DC，AD = BC' }));
out('T1G-4-4', '等積変形は図を見て考えるため');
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
        { steps: ['いちばん長い辺 ＜ 残り2辺の和 なら三角形ができる。'], verifyOpt: o => tri(o.html.replace(/ cm/g, '').split('，').map(Number)) });
    }
    return null;
  });

// ======== 体系数学2 代数編 ========
gen('T2A-1-1',
  () => {   // (x+a)(x+b)
    const a = nz(-9, 9), b = nz(-9, 9), A = P.lin(1, a), Bp = P.lin(1, b), right = A.mul(Bp);
    return qChoice('次の式を展開しなさい。', polyOpt(right), [P.v('x', 1, 2).add(P.c(a * b)), P.v('x', 1, 2).add(P.v('x', a * b)).add(P.c(a + b)), A.mul(P.lin(1, -b)), P.v('x', 1, 2).add(P.v('x', a + b)).add(P.c(-a * b))].map(polyOpt),
      { expr: `(${A.html()})(${Bp.html()})`, steps: ['(x + a)(x + b) ＝ x² + (a + b)x + ab'], verifyOpt: o => sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(Bp.eval(e))) });
  },
  () => {   // (ax+b)^2, (x+a)(x−a)
    const t = ri(1, 2), a = ri(1, 4), b = nz(-9, 9);
    const A = t === 1 ? P.lin(a, b) : P.lin(1, Math.abs(b)), Bp = t === 1 ? A : P.lin(1, -Math.abs(b));
    const right = A.mul(Bp);
    return qChoice('次の式を展開しなさい。', polyOpt(right), [P.v('x', a * a, 2).add(P.c(b * b)), P.v('x', a * a, 2).add(P.v('x', a * b)).add(P.c(b * b)), right.add(P.v('x', 2 * b)), P.v('x', 1, 2).add(P.c(b * b))].map(polyOpt),
      { expr: t === 1 ? `(${A.html()})<sup>2</sup>` : `(${A.html()})(${Bp.html()})`, steps: [t === 1 ? '(a + b)² ＝ a² + 2ab + b²' : '(x + a)(x − a) ＝ x² − a²'], verifyOpt: o => sameByEval(e => o.poly.eval(e), e => A.eval(e).mul(Bp.eval(e))) });
  });

gen('T2A-1-2',
  () => {   // x^2 + px + q を因数分解
    const a = nz(-9, 9), b = nz(-9, 9), right = P.lin(1, a).mul(P.lin(1, b));
    const fac = (p, q) => ({ html: `(${P.lin(1, p).html()})(${P.lin(1, q).html()})`, key: 'F' + [p, q].sort((m, n) => m - n).join(','), poly: P.lin(1, p).mul(P.lin(1, q)) });
    return qChoice('次の式を因数分解しなさい。', fac(a, b), [fac(-a, -b), fac(a, -b), fac(-a, b), fac(a + b, 1), fac(a * b, 1)],
      { expr: right.html(), steps: ['たして x の係数、かけて定数項になる2つの数を探す。'], verifyOpt: o => o.poly.eq(right) });
  },
  () => {   // 共通因数・平方の差
    const t = ri(1, 2);
    if (t === 1) { const k = ri(2, 6), a = nz(-6, 6); const right = P.v('x', k).mul(P.lin(1, a)); const f = (kk, p) => ({ html: `${kk}<i>x</i>(${P.lin(1, p).html()})`, key: 'F' + kk + ',' + p, poly: P.v('x', kk).mul(P.lin(1, p)) });
      return qChoice('次の式を因数分解しなさい。', f(k, a), [f(k, -a), f(1, a * k), f(k * 2, a), f(k, a * k)], { expr: right.html(), steps: ['共通な因数をかっこの外にくくり出す。'], verifyOpt: o => o.poly.eq(right) }); }
    let a = ri(1, 4), b = ri(1, 9); if (gcd(a, b) !== 1) { a = 1; } const right = P.v('x', a * a, 2).sub(P.c(b * b));
    const f = (p, q, s) => ({ html: `(${P.lin(p, q).html()})(${P.lin(p, s).html()})`, key: 'F' + [p, q, s].join(','), poly: P.lin(p, q).mul(P.lin(p, s)) });
    return qChoice('次の式を因数分解しなさい。', f(a, b, -b), [f(a, -b, -b), f(a, b, b), f(a * a, b, -b), f(a, b * b, -1)], { expr: right.html(), steps: ['a² − b² ＝ (a + b)(a − b)'], verifyOpt: o => o.poly.eq(right) });
  });

gen('T2A-1-3',
  () => {   // 工夫して計算
    const t = ri(1, 3), n = pick([10, 20, 30, 50, 100]), d = ri(1, 3);
    if (t === 1) return qNum('くふうして計算しなさい。', F_((n + d) * (n - d)), { expr: `${n + d} × ${n - d}`, steps: [`(${n} + ${d})(${n} − ${d}) ＝ ${n}² − ${d}²`], verify: v => v.eq(F_(n * n - d * d)) });
    if (t === 2) return qNum('くふうして計算しなさい。', F_((n - d) * (n - d)), { expr: `${n - d}<sup>2</sup>`, steps: [`(${n} − ${d})² ＝ ${n}² − 2×${n}×${d} + ${d}²`], verify: v => v.eq(F_(n * n - 2 * n * d + d * d)) });
    const a = ri(51, 99), b = ri(1, 49);
    return qNum('くふうして計算しなさい。', F_(a * a - b * b), { expr: `${a}<sup>2</sup> − ${b}<sup>2</sup>`, steps: [`(${a} + ${b})(${a} − ${b})`], verify: v => v.eq(F_((a + b) * (a - b))) });
  });

// ---- 根号（a√b の形） ----
function sqrtSimp(n) { let a = 1, b = n; for (let k = 2; k * k <= b; k++) while (b % (k * k) === 0) { b /= k * k; a *= k; } return [a, b]; }
const rad = (a, b) => b === 1 ? String(a) : `${a === 1 ? '' : a}√${b}`;
gen('T2A-2-1',
  () => {   // √a < n を満たす自然数の個数
    const n = ri(2, 6), m = ri(1, n - 1);
    // m < √a < n → m² < a < n²
    const cnt = n * n - m * m - 1;
    return qNum(`${m} &lt; √<i>a</i> &lt; ${n} を満たす自然数 <i>a</i> は何個ありますか。`, F_(cnt), { post: ' 個', steps: ['それぞれを2乗して、' + m * m + ' &lt; a &lt; ' + n * n], verify: v => { let c = 0; for (let a = 1; a < 200; a++) if (Math.sqrt(a) > m && Math.sqrt(a) < n) c++; return v.eq(F_(c)); } });
  },
  () => {   // 平方根の意味
    const k = ri(2, 15);
    return qChoice(`${k * k} の平方根はどれですか。`, txtOpt(`±${k}`), [`${k}`, `${MINUS}${k}`, `±${k * 2}`, `±√${k}`].map(txtOpt), { steps: ['正の数の平方根は、正と負の2つある。'], verifyOpt: o => o.key === `T±${k}` });
  },
  () => {   // 大小
    const a = ri(2, 9), b = a * a + pick([-2, -1, 1, 2]);
    const big = Math.sqrt(b) > a ? `√${b}` : String(a);
    return qChoice(`${a} と √${b} では、どちらが大きいですか。`, txtOpt(big), [txtOpt(big === String(a) ? `√${b}` : String(a)), txtOpt('同じ'), txtOpt('くらべられない')], { steps: [`${a} ＝ √${a * a} と考えて、ルートの中どうしをくらべる。`], verifyOpt: o => o.key === 'T' + (b > a * a ? `√${b}` : String(a)) });
  });

gen('T2A-2-2',
  () => {   // √m + √n = k√b （係数を答える）
    for (let k = 0; k < 40; k++) {
      const b = pick([2, 3, 5, 6, 7]), p = ri(1, 5), q = ri(1, 5), op = pick([1, -1]);
      if (op < 0 && p === q) continue;
      const m = p * p * b, n = q * q * b;
      const ans = p + op * q;
      return qNum(`次の計算をし、□√${b} の形で答えなさい。（□ の数を入力）`, F_(ans), { expr: `√${m} ${op > 0 ? '+' : MINUS} √${n}`, post: `√${b}`, steps: [`√${m} ＝ ${rad(p, b)}、√${n} ＝ ${rad(q, b)} に直してからまとめる。`],
        verify: v => Math.abs(v.toNumber() * Math.sqrt(b) - (Math.sqrt(m) + op * Math.sqrt(n))) < 1e-9 });
    }
    return null;
  },
  () => {   // √a × √b
    for (let k = 0; k < 40; k++) {
      const a = ri(2, 15), b = ri(2, 15), [c, d] = sqrtSimp(a * b);
      if (d === 1 || c === 1) continue;
      return qNum(`次の計算をし、□√${d} の形で答えなさい。（□ の数を入力）`, F_(c), { expr: `√${a} × √${b}`, post: `√${d}`, steps: [`√${a} × √${b} ＝ √${a * b} ＝ ${rad(c, d)}`], verify: v => Math.abs(v.toNumber() * Math.sqrt(d) - Math.sqrt(a) * Math.sqrt(b)) < 1e-9 });
    }
    return null;
  },
  () => {   // 分母の有理化 k/√b
    const b = pick([2, 3, 5, 6, 7]), m = ri(1, 4), k = b * m;
    return qNum(`次の数の分母を有理化し、□√${b} の形で答えなさい。（□ の数を入力）`, F_(m), { expr: fracHTML(k, '√' + b), post: `√${b}`, steps: [`分母と分子に √${b} をかける。`], verify: v => Math.abs(v.toNumber() * Math.sqrt(b) - k / Math.sqrt(b)) < 1e-9 });
  });

gen('T2A-2-3',
  () => {
    const sq = ri(2, 12), nonSq = pick([2, 3, 5, 6, 7, 8, 10, 11]);
    const rationals = shuffle([`√${sq * sq}`, `${fracHTML(ri(1, 9), ri(2, 9))}`, `${MINUS}${ri(1, 20)}`, `0.${ri(1, 9)}`, `√${fracHTML(ri(1, 3) ** 2, ri(2, 3) ** 2)}`]).slice(0, 3);
    return qChoice('次の数のうち、無理数はどれですか。', txtOpt(`√${nonSq}`), rationals.map(txtOpt), { steps: ['分数で表せない数が無理数。√ の中が平方数なら有理数。'], verifyOpt: o => o.key === `T√${nonSq}` });
  });

gen('T2A-2-4',
  () => {   // 有効数字
    const digits = ri(100, 999), exp = ri(3, 5), n = digits * Math.pow(10, exp - 2);
    const s = String(digits);
    return qChoice(`ある長さの測定値 ${n.toLocaleString('ja-JP').replace(/,/g, '')} m の有効数字が 3 けたのとき、正しい表し方はどれですか。`,
      txtOpt(`${s[0]}.${s.slice(1)} × 10<sup>${exp}</sup> m`), [`${s[0]}.${s.slice(1)} × 10<sup>${exp - 1}</sup> m`, `${s} × 10<sup>${exp}</sup> m`, `${s[0]}${s[1]}.${s[2]} × 10<sup>${exp}</sup> m`].map(txtOpt),
      { steps: ['（整数部分が1けたの数）×（10 の累乗）の形で表す。'], verifyOpt: o => { const m = o.html.match(/^([\d.]+) × 10<sup>(\d+)<\/sup>/); return Math.abs(Number(m[1]) * Math.pow(10, Number(m[2])) - n) < 1e-6 && Number(m[1]) >= 1 && Number(m[1]) < 10; } });
  });

gen('T2A-3-1',
  () => {   // 因数分解で解く
    const a = nz(-9, 9), b = ri0(-9, 9, [a]);
    const f = P.lin(1, -a).mul(P.lin(1, -b));
    const sol = (p, q) => ({ html: `<i>x</i> = ${[p, q].sort((m, n) => m - n).map(nstr).join('，')}`, key: 'S' + [p, q].sort((m, n) => m - n).join(','), vals: [p, q] });
    return qChoice('次の２次方程式を解きなさい。', sol(a, b), [sol(-a, -b), sol(a, -b), sol(-a, b), sol(a + b, a * b)],
      { expr: `${f.html()} = 0`, steps: ['左辺を因数分解して、(x − α)(x − β) ＝ 0 から x ＝ α，β'], verifyOpt: o => o.vals.every(v => f.eval({ x: F_(v) }).n === 0) && o.vals[0] !== o.vals[1] });
  },
  () => {   // (x+a)^2 = k
    const a = nz(-6, 6), k = pick([2, 3, 5, 7]);
    const sol = (p, q) => ({ html: `<i>x</i> = ${nstr(p)} ± √${q}`, key: 'S' + p + ',' + q, p, q });
    return qChoice('次の２次方程式を解きなさい。', sol(-a, k), [sol(a, k), { html: `<i>x</i> = ${nstr(-a + k)}，${nstr(-a - k)}`, key: 'X' + a, p: null }, sol(-a, k * k), sol(a, k * k)],
      { expr: `(${P.lin(1, a).html()})<sup>2</sup> = ${k}`, steps: ['x + a ＝ ±√k として、a を移項する。'], verifyOpt: o => o.p !== null && o.p !== undefined && [1, -1].every(s => { const x = o.p + s * Math.sqrt(o.q); return Math.abs((x + a) * (x + a) - k) < 1e-9; }) });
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
        { expr: `${f.html()} = 0`, steps: ['解の公式 x ＝ (−b ± √(b² − 4ac)) / 2a'], verifyOpt: o => [1, -1].every(sg => { const x = (o.bb + sg * o.ss * Math.sqrt(t)) / o.den; return Math.abs(a * x * x + b * x + c) < 1e-9; }) });
    }
    return null;
  });

gen('T2A-3-2',
  () => {   // 連続する整数
    const n = ri(3, 15);
    return qNum(`連続する2つの正の整数があります。それぞれを2乗した数の和が ${n * n + (n + 1) * (n + 1)} のとき、小さいほうの数を求めなさい。`, F_(n),
      { steps: [`小さいほうを x として x² + (x + 1)² ＝ ${n * n + (n + 1) * (n + 1)}。正の数のほうを答える。`], verify: v => v.isInt() && v.n > 0 && v.n * v.n + (v.n + 1) ** 2 === n * n + (n + 1) * (n + 1) });
  },
  () => {   // 長方形の土地と道
    const w = ri(8, 20), h = ri(6, 16), x = ri(1, Math.min(w, h) - 3);
    const area = (w - x) * (h - x);
    return qNum(`縦 ${h} m，横 ${w} m の長方形の花だんに、同じはばの道を縦と横に1本ずつ通します。道をのぞいた花だんの面積が ${area} m<sup>2</sup> のとき、道のはばは何 m ですか。`, F_(x),
      { post: ' m', steps: [`道を端に寄せて考えると、(${w} − x)(${h} − x) ＝ ${area}`], verify: v => v.isInt() && v.n > 0 && v.n < Math.min(w, h) && (w - v.n) * (h - v.n) === area });
  });

gen('T2A-4-1',
  () => {
    const a = nz(-4, 4), x1 = nz(-4, 4), x2 = ri0(-5, 5, [0, x1]);
    return qNum(`<i>y</i> は <i>x</i> の2乗に比例し、<i>x</i> = ${nstr(x1)} のとき <i>y</i> = ${nstr(a * x1 * x1)} です。<i>x</i> = ${nstr(x2)} のときの <i>y</i> の値を求めなさい。`, F_(a * x2 * x2),
      { pre: '<i>y</i> =', steps: ['y ＝ ax² に代入して a を求める。'], verify: v => v.mul(F_(x1 * x1)).eq(F_(a * x1 * x1 * x2 * x2)) });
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
      { steps: ['a ＜ 0 なら下に開く。|a| が大きいほど開き方は小さい。'], verifyOpt: o => pos.startsWith('下') ? o.a.isNeg() : as.every(b => Math.abs(b.toNumber()) <= Math.abs(o.a.toNumber())) });
  });
gen('T2A-4-3',
  () => {   // 変化の割合
    const a = nz(-4, 4), p = ri(-5, 4), q = ri(p + 1, 6);
    return qNum(`関数 <i>y</i> = ${P.v('x', a, 2).html()} で、<i>x</i> が ${nstr(p)} から ${nstr(q)} まで増加するときの変化の割合を求めなさい。`, F_(a * (p + q)),
      { steps: ['（yの増加量）÷（xの増加量）。a(p + q) でも求められる。'], verify: v => v.eq(F_(a * q * q - a * p * p, q - p)) });
  },
  () => {   // 変域
    const a = nz(-3, 3), p = ri(-4, 0), q = ri(1, 4), what = pick(['最大値', '最小値']);
    const vals = []; for (let x = p; x <= q; x++) vals.push(a * x * x);   // 整数点＋頂点0で十分（x² は区間の端か 0 で最大・最小）
    const ans = what === '最大値' ? Math.max(...vals) : Math.min(...vals);
    return qNum(`関数 <i>y</i> = ${P.v('x', a, 2).html()} で、<i>x</i> の変域が ${nstr(p)} ≦ <i>x</i> ≦ ${q} のとき、<i>y</i> の${what}を求めなさい。`, F_(ans),
      { steps: ['x ＝ 0 をふくむときは、y ＝ 0 が最小（または最大）になることに注意。'], verify: v => { // 別の確かめ方：①その値になる x が変域の中にある ②変域の中の細かい点すべてで、その値をこえない（下回らない）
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
        { steps: ['2つの式から y を消して、２次方程式を解く。'], verify: v => a.mul(v).mul(v).eq(m.mul(v).add(b)) && [x1, x2].every(z => z <= v.toNumber()) });
    }
    return null;
  },
  () => {   // 落下（y = 5x²）
    const t = ri(1, 6);
    return qNum(`ボールを落とすと、落ち始めてから <i>x</i> 秒間に落ちる距離は約 <i>y</i> = 5<i>x</i><sup>2</sup> (m) です。${5 * t * t} m 落ちるのは何秒後ですか。`, F_(t), { post: ' 秒後', verify: v => v.n > 0 && F_(5).mul(v).mul(v).eq(F_(5 * t * t)) });
  });
out('T2A-4-5', 'いろいろな関数はグラフを見て考える問題が中心のため');

gen('T2A-5-1',
  () => {   // 相対度数
    const n = pick([20, 25, 40, 50]), f = ri(1, n / 2);
    const ans = F_(f, n);
    return qNum(`クラスの ${n} 人のうち、ある階級の度数が ${f} 人でした。この階級の相対度数を小数で求めなさい。`, ans, { style: 'dec', steps: ['相対度数 ＝ その階級の度数 ÷ 度数の合計'], verify: v => v.mul(F_(n)).eq(F_(f)) });
  });
gen('T2A-5-2',
  () => {
    const n = pick([5, 6, 7, 8]), data = Array.from({ length: n }, () => ri(1, 20)), what = pick(['平均値', '中央値']);
    const s = [...data].sort((p, q) => p - q);
    let ans;
    if (what === '平均値') { ans = F_(data.reduce((p, q) => p + q, 0), n); if (!(ans.d === 1 || ans.d === 2 || ans.d === 4 || ans.d === 5)) return null; }
    else ans = n % 2 ? F_(s[(n - 1) / 2]) : F_(s[n / 2 - 1] + s[n / 2], 2);
    return qNum(`次のデータの${what}を求めなさい。<div style="margin-top:6px;font-size:18px">${data.join('，')}</div>`, ans, { style: 'dec',
      steps: [what === '平均値' ? '合計 ÷ 個数' : '小さい順に並べて、まん中の値（偶数個なら、まん中2つの平均）'],
      verify: v => { if (what === '平均値') return v.mul(F_(n)).eq(F_(data.reduce((p, q) => p + q, 0))); const r = [...data].sort((p, q) => q - p); return v.mul(F_(2)).eq(F_(r[Math.floor((n - 1) / 2)] + r[Math.ceil((n - 1) / 2)])); } });
  },
  () => {   // 最頻値
    for (let k = 0; k < 30; k++) {
      const vals = Array.from({ length: 8 }, () => ri(1, 9)); const cnt = {}; vals.forEach(v => { cnt[v] = (cnt[v] || 0) + 1; });
      const mx = Math.max(...Object.values(cnt)); const modes = Object.keys(cnt).filter(k2 => cnt[k2] === mx);
      if (modes.length !== 1 || mx < 2) continue;
      return qNum(`ボカロ曲のおすすめ度（10点満点）のデータです。最頻値を求めなさい。<div style="margin-top:6px;font-size:18px">${vals.join('，')}</div>`, F_(Number(modes[0])), { post: ' 点', verify: v => vals.filter(x => x === v.n).length === mx });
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
      steps: ['小さい順に並べ、前半の中央値（第1四分位数）と後半の中央値（第3四分位数）の差。'],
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
    return qNum(stem, F_(ans), { post: ' 通り', steps: [kind === '並べ' ? '樹形図、または かけ算で数える。' : '並べ方を数えてから、同じ組の重なりでわる。'],
      verify: v => { const ps = perms(names, k); const c = kind === '並べ' ? ps.length : new Set(ps.map(p => [...p].sort().join())).size; return v.eq(F_(c)); } });
  },
  () => {   // 硬貨・カードで整数
    const digits = pickN([0, 1, 2, 3, 4, 5], ri(3, 4)), k = 2;
    const ps = perms(digits, k).filter(p => p[0] !== 0);
    return qNum(`${digits.join('，')} の数字が1つずつ書かれたカードがあります。このうち2枚を並べて2けたの整数をつくるとき、全部で何通りできますか。`, F_(ps.length),
      { post: ' 通り', steps: ['十の位に 0 は使えないことに注意。'], verify: v => { let c = 0; for (let t = 1; t <= 9; t++) for (let o = 0; o <= 9; o++) if (t !== o && digits.includes(t) && digits.includes(o)) c++; return v.eq(F_(c)); } });
  });
gen('T2A-6-2',
  () => {   // 起こりやすさ（相対度数）
    const n = pick([200, 400, 500, 1000]), f = ri(n / 10, n / 2);
    return qNum(`びんのふたを ${n} 回投げたら、表が ${f} 回出ました。表が出る確率はおよそいくつと考えられますか。（小数で）`, F_(f, n), { style: 'dec', verify: v => v.mul(F_(n)).eq(F_(f)) });
  },
  () => {   // 1つのさいころ
    const cond = pick([['3の倍数', d => d % 3 === 0], ['偶数', d => d % 2 === 0], ['5以上', d => d >= 5], ['素数', d => [2, 3, 5].includes(d)], ['6の約数', d => 6 % d === 0]]);
    let c = 0; for (let d = 1; d <= 6; d++) if (cond[1](d)) c++;
    return qNum(`1つのさいころを投げるとき、${cond[0]}の目が出る確率を求めなさい。`, F_(c, 6), { verify: v => { let k = 0; for (let d = 1; d <= 6; d++) if (cond[1](d)) k++; return v.mul(F_(6)).eq(F_(k)); } });
  });
gen('T2A-6-3',
  () => {   // 2つのさいころ
    const cond = pick([['出た目の和が7', (a, b) => a + b === 7], ['出た目の和が10以上', (a, b) => a + b >= 10], ['出た目の積が奇数', (a, b) => (a * b) % 2 === 1], ['同じ目', (a, b) => a === b], ['出た目の差が2', (a, b) => Math.abs(a - b) === 2], ['少なくとも1つは6の目', (a, b) => a === 6 || b === 6]]);
    let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (cond[1](a, b)) c++;
    return qNum(`2つのさいころを同時に投げるとき、${cond[0]}になる確率を求めなさい。`, F_(c, 36), { steps: ['表（6×6＝36通り）をかいて数える。'], verify: v => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (cond[1](a, b)) k++; return v.mul(F_(36)).eq(F_(k)); } });
  },
  () => {   // 硬貨
    const n = pick([2, 3]), k = ri(0, n), what = pick(['ちょうど', '少なくとも']);
    if (what === '少なくとも' && k === 0) return null;
    let c = 0; for (let m = 0; m < (1 << n); m++) { let h = 0; for (let i = 0; i < n; i++) if (m >> i & 1) h++; if (what === 'ちょうど' ? h === k : h >= k) c++; }
    return qNum(`${n} 枚の硬貨を同時に投げるとき、表が${what} ${k} 枚出る確率を求めなさい。`, F_(c, 1 << n), { verify: v => { let cc = 0; for (let m = 0; m < (1 << n); m++) { const hs = [...Array(n)].map((_, i) => (m >> i) & 1).reduce((p, q) => p + q, 0); if (what === 'ちょうど' ? hs === k : hs >= k) cc++; } return v.mul(F_(1 << n)).eq(F_(cc)); } });
  },
  () => {   // 袋から玉
    const r = ri(1, 4), w = ri(1, 4), take = 2;
    const balls = [...Array(r)].map((_, i) => 'R' + i).concat([...Array(w)].map((_, i) => 'W' + i));
    const pairs = []; for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) pairs.push([balls[i], balls[j]]);
    const cond = pick([['2個とも赤', p => p.every(b => b[0] === 'R')], ['赤と白が1個ずつ', p => p[0][0] !== p[1][0]]]);
    if (r + w < 3) return null;
    const c = pairs.filter(cond[1]).length;
    if (c === 0) return null;
    return qNum(`赤玉 ${r} 個と白玉 ${w} 個が入った袋から、同時に ${take} 個取り出すとき、${cond[0]}である確率を求めなさい。`, F_(c, pairs.length), { steps: ['玉に番号をつけて、取り出し方を全部数える。'], verify: v => v.mul(F_(pairs.length)).eq(F_(pairs.filter(cond[1]).length)) });
  });
gen('T2A-6-4',
  () => {   // 標本調査（印をつけて戻す）
    const marked = pick([50, 60, 80, 100]), sample = pick([40, 50, 60, 80]), hit = ri(4, 20);
    const N = F_(marked * sample, hit);
    if (!N.isInt()) return null;
    return qNum(`池の魚を ${marked} 匹つかまえて印をつけて戻しました。数日後に ${sample} 匹つかまえたら、印のついた魚が ${hit} 匹いました。池の魚はおよそ何匹と考えられますか。`, N,
      { post: ' 匹', steps: [`池全体の印の割合 ＝ 標本の印の割合 として、x : ${marked} ＝ ${sample} : ${hit}`], verify: v => F_(hit).mul(v).eq(F_(marked * sample)) });
  });

// ======== 体系数学2 幾何編 ========
gen('T2G-1-1',
  () => {
    const m = ri(1, 4), n = ri0(2, 6, [m]); if (gcd(m, n) !== 1) return null;
    const a = m * ri(1, 5);
    return qNum(`△ABC ∽ △DEF で、相似比は ${m} : ${n} です。AB = ${a} cm のとき、DE の長さを求めなさい。`, F_(a * n, m), { post: ' cm', steps: ['対応する辺の比は相似比に等しい。AB : DE ＝ ' + m + ' : ' + n], verify: v => v.mul(F_(m)).eq(F_(a * n)) });
  });
const SIM = ['3組の辺の比がすべて等しい', '2組の辺の比とその間の角がそれぞれ等しい', '2組の角がそれぞれ等しい'];
gen('T2G-1-2',
  () => {
    const t = ri(0, 2), k = ri(2, 3);
    const given = ['AB : DE = BC : EF = CA : FD = 1 : ' + k, `AB : DE = AC : DF = 1 : ${k}，∠A = ∠D`, '∠A = ∠D，∠B = ∠E'][t];
    return qChoice(`△ABC と △DEF で ${given} のとき、使った相似条件はどれですか。`, txtOpt(SIM[t]), [...SIM.filter((_, i) => i !== t), '1組の辺とその両端の角がそれぞれ等しい'].map(txtOpt), { verifyOpt: o => o.key === 'T' + SIM[t] });
  });
gen('T2G-1-3',
  () => {   // DE // BC
    const ad = ri(2, 8), db = ri(1, 6), k = ri(1, 3), ae = ad * k, ec = db * k;
    const what = pick(['EC', 'AE']);
    return qNum(`△ABC の辺 AB 上に点 D，辺 AC 上に点 E があり、DE // BC です。AD = ${ad} cm，DB = ${db} cm，${what === 'EC' ? `AE = ${ae}` : `EC = ${ec}`} cm のとき、${what} の長さを求めなさい。`, F_(what === 'EC' ? ec : ae),
      { post: ' cm', steps: ['DE // BC なら AD : DB ＝ AE : EC'], verify: v => what === 'EC' ? F_(ad).mul(v).eq(F_(db * ae)) : F_(db).mul(v).eq(F_(ad * ec)) });
  },
  () => {   // DE // BC で DE を求める
    const ad = ri(2, 6), db = ri(1, 6), bc = (ad + db) * ri(1, 3);
    return qNum(`△ABC で、辺 AB 上の点 D，辺 AC 上の点 E について DE // BC です。AD = ${ad} cm，DB = ${db} cm，BC = ${bc} cm のとき、DE の長さを求めなさい。`, F_(ad * bc, ad + db),
      { post: ' cm', steps: ['AD : AB ＝ DE : BC'], verify: v => v.mul(F_(ad + db)).eq(F_(ad * bc)) });
  });
gen('T2G-1-4',
  () => {
    const bc = ri(3, 15) * 2;
    return qNum(`△ABC で、辺 AB，AC の中点をそれぞれ M，N とします。BC = ${bc} cm のとき、MN の長さを求めなさい。`, F_(bc / 2), { post: ' cm', steps: ['中点連結定理：MN // BC，MN ＝ 1/2 BC'], verify: v => v.mul(F_(2)).eq(F_(bc)) });
  });
gen('T2G-1-5',
  () => {
    const m = ri(1, 4), n = ri0(1, 5, [m]), what = pick(['面積比', '体積比']);
    const e = what === '面積比' ? 2 : 3;
    const S1 = ri(2, 9) * m ** e;
    const ans = F_(S1 * n ** e, m ** e);
    return qNum(`相似比が ${m} : ${n} の2つの${what === '面積比' ? '図形' : '立体'}があります。小さいほう（比が ${m} のほう）の${what === '面積比' ? '面積が ' + S1 + ' cm<sup>2</sup>' : '体積が ' + S1 + ' cm<sup>3</sup>'} のとき、もう一方の${what === '面積比' ? '面積' : '体積'}を求めなさい。`, ans,
      { post: what === '面積比' ? ' cm<sup>2</sup>' : ' cm<sup>3</sup>', steps: [`相似比 m : n なら、面積比は m² : n²、体積比は m³ : n³`], verify: v => v.mul(F_(Math.pow(m, e))).eq(F_(S1 * Math.pow(n, e))) });
  });
gen('T2G-1-6',
  () => {   // かげの長さ
    const h = pick([1, 1.5, 2]), s = pick([2, 3, 4]), S = ri(3, 15);
    const H = F_(Math.round(h * 10) * S, s * 10);
    if (!H.isInt() && !(decPlaces(H) > 0 && decPlaces(H) <= 2)) return null;
    return qNum(`高さ ${h} m の棒のかげの長さが ${s} m のとき、同じ時刻に、かげの長さが ${S} m の木の高さは何 m ですか。`, H, { style: 'dec', post: ' m', verify: v => v.mul(F_(s)).eq(F_(Math.round(h * 10), 10).mul(F_(S))) });
  });

gen('T2G-2-1',
  () => {
    const m = ri(2, 10) * 3;
    return qNum(`△ABC の重心を G，辺 BC の中点を M とします。AM = ${m} cm のとき、AG の長さを求めなさい。`, F_(2 * m / 3), { post: ' cm', steps: ['重心は中線を 2 : 1 に分ける。'], verify: v => v.mul(F_(3)).eq(F_(2 * m)) });
  });
gen('T2G-2-2',
  () => {   // 高さが同じ三角形の面積比
    const p = ri(1, 5), q = ri(1, 5), S = (p + q) * ri(2, 6);
    return qNum(`△ABC の辺 BC 上に点 D があり、BD : DC = ${p} : ${q} です。△ABC の面積が ${S} cm<sup>2</sup> のとき、△ABD の面積を求めなさい。`, F_(S * p, p + q), { post: ' cm<sup>2</sup>', steps: ['高さが同じ三角形の面積の比は、底辺の比に等しい。'], verify: v => v.mul(F_(p + q)).eq(F_(S * p)) });
  });
gen('T2G-2-3',
  () => {   // チェバ  (AR/RB)(BP/PC)(CQ/QA)=1
    const a = ri(1, 5), b = ri(1, 5), c = ri(1, 5), d = ri(1, 5);
    // AR:RB = a:b, CQ:QA = c:d → BP:PC = (b d) : (a c)
    const r = F_(b * d, a * c);
    return qNum(`△ABC の内部の点 O を通る直線 AO，BO，CO が、辺 BC，CA，AB とそれぞれ P，Q，R で交わっています。AR : RB = ${a} : ${b}，CQ : QA = ${c} : ${d} のとき、BP/PC の値を求めなさい。`, r,
      { steps: ['チェバの定理：(AR/RB)×(BP/PC)×(CQ/QA) ＝ 1'], verify: v => F_(a, b).mul(v).mul(F_(c, d)).eq(F_(1)) });
  });
gen('T2G-2-4',
  () => {   // メネラウス (AR/RB)(BP/PC)(CQ/QA)=1 （P は BC の延長上）
    const a = ri(1, 5), b = ri(1, 5), c = ri(1, 5), d = ri(1, 5);
    const r = F_(b * d, a * c);
    if (r.eq(F_(1))) return null;
    return qNum(`△ABC で、ある直線が辺 AB，CA とそれぞれ R，Q で交わり、辺 BC の延長と P で交わっています。AR : RB = ${a} : ${b}，CQ : QA = ${c} : ${d} のとき、BP/PC の値を求めなさい。`, r,
      { steps: ['メネラウスの定理：(AR/RB)×(BP/PC)×(CQ/QA) ＝ 1'], verify: v => F_(a, b).mul(v).mul(F_(c, d)).eq(F_(1)) });
  });
const CENTERS = [['外心', '3辺の垂直二等分線'], ['内心', '3つの角の二等分線'], ['重心', '3本の中線'], ['垂心', '3つの頂点から対辺にひいた垂線']];
gen('T2G-3-1',
  () => {
    const t = ri(0, 3);
    return qChoice(`三角形の${CENTERS[t][0]}は、何の交点ですか。`, txtOpt(CENTERS[t][1]), CENTERS.filter((_, i) => i !== t).map(c => txtOpt(c[1])), { verifyOpt: o => o.key === 'T' + CENTERS[t][1] });
  });
gen('T2G-3-2',
  () => {
    const t = ri(1, 2);
    if (t === 1) { const c = 2 * ri(20, 160); return qNum(`円 O で、弧 AB に対する中心角が ${c}${deg} のとき、弧 AB に対する円周角を求めなさい。`, F_(c / 2), { post: deg, steps: ['円周角は、同じ弧に対する中心角の半分。'], verify: v => v.mul(F_(2)).eq(F_(c)) }); }
    const a = ri(20, 85); return qNum(`円周上に4点 A，B，C，D があり、∠ACB = ${a}${deg} です。同じ弧 AB に対する ∠ADB を求めなさい（C，D は弧 AB に対して同じ側）。`, F_(a), { post: deg, steps: ['同じ弧に対する円周角は等しい。'], verify: v => v.mul(F_(2)).eq(F_(2 * a)) });
  },
  () => {   // 直径に対する円周角
    const a = ri(20, 70);
    return qNum(`AB が円 O の直径で、点 C は円周上の点です。∠CAB = ${a}${deg} のとき、∠CBA を求めなさい。`, F_(90 - a), { post: deg, steps: ['直径に対する円周角は 90°。'], verify: v => v.add(F_(a)).add(F_(90)).eq(F_(180)) });
  });
gen('T2G-3-3',
  () => {
    const A = ri(50, 130);
    return qNum(`円に内接する四角形 ABCD で、∠A = ${A}${deg} のとき、∠C を求めなさい。`, F_(180 - A), { post: deg, steps: ['円に内接する四角形の対角の和は 180°。'], verify: v => v.add(F_(A)).eq(F_(180)) });
  });
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25], [9, 12, 15]];
gen('T2G-3-4',
  () => {
    const [r, t, d] = pick(TRIPLES);
    return qNum(`半径 ${r} cm の円 O に、円の外の点 P から接線をひき、接点を A とします。PO = ${d} cm のとき、PA の長さを求めなさい。`, F_(t), { post: ' cm', steps: ['接線は接点を通る半径に垂直。三平方の定理で PA² ＝ PO² − OA²'], verify: v => v.mul(v).add(F_(r * r)).eq(F_(d * d)) });
  });
gen('T2G-3-5',
  () => {
    const a = ri(25, 80);
    return qNum(`円 O の点 A における接線 AT と弦 AB のつくる角 ∠BAT が ${a}${deg} のとき、弧 AB（∠BAT の内側にある弧）に対する円周角 ∠ACB を求めなさい。`, F_(a), { post: deg, steps: ['接弦定理：接線と弦のつくる角は、その角の内部にある弧に対する円周角に等しい。'], verify: v => v.eq(F_(a)) && a < 90 });
  });
gen('T2G-3-6',
  () => {   // 方べき（2本の弦）
    for (let k = 0; k < 40; k++) {
      const pa = ri(2, 9), pb = ri(2, 9), pc = ri(2, 9); if ((pa * pb) % pc) continue;
      const pd = pa * pb / pc;
      return qNum(`円の2つの弦 AB，CD が点 P で交わっています。PA = ${pa} cm，PB = ${pb} cm，PC = ${pc} cm のとき、PD の長さを求めなさい。`, F_(pd), { post: ' cm', steps: ['方べきの定理：PA×PB ＝ PC×PD'], verify: v => v.mul(F_(pc)).eq(F_(pa * pb)) });
    }
    return null;
  });
const REL = ['たがいに外部にある（はなれている）', '外接する', '2点で交わる', '内接する'];
gen('T2G-3-7',
  () => {
    const r1 = ri(2, 8), r2 = ri(1, r1 - 1 || 1), t = ri(0, 3);
    if (r1 === r2) return null;
    const d = [r1 + r2 + ri(1, 4), r1 + r2, ri(r1 - r2 + 1, r1 + r2 - 1), r1 - r2][t];
    if (d <= 0) return null;
    const rel = dd => dd > r1 + r2 ? 0 : dd === r1 + r2 ? 1 : dd > r1 - r2 ? 2 : dd === r1 - r2 ? 3 : 4;
    return qChoice(`半径 ${r1} cm と ${r2} cm の2つの円の中心間の距離が ${d} cm のとき、2つの円の位置関係はどれですか。`, txtOpt(REL[t]), REL.filter((_, i) => i !== t).map(txtOpt),
      { steps: ['中心間の距離 d と、半径の和・差をくらべる。'], verifyOpt: o => REL.indexOf(o.html) === rel(d) });
  });

gen('T2G-4-1',
  () => {   // 整数の辺
    const [a, b, c] = pick(TRIPLES), what = pick(['斜辺', '他の辺']);
    if (what === '斜辺') return qNum(`直角をはさむ2辺の長さが ${a} cm，${b} cm の直角三角形の斜辺の長さを求めなさい。`, F_(c), { post: ' cm', verify: v => v.mul(v).eq(F_(a * a + b * b)) && !v.isNeg() });
    return qNum(`斜辺の長さが ${c} cm，他の1辺の長さが ${a} cm の直角三角形の、残りの辺の長さを求めなさい。`, F_(b), { post: ' cm', verify: v => v.mul(v).add(F_(a * a)).eq(F_(c * c)) && !v.isNeg() });
  },
  () => {   // 根号の答え（□√□）
    for (let k = 0; k < 40; k++) {
      const a = ri(1, 9), b = ri(1, 9), [p, q] = sqrtSimp(a * a + b * b);
      if (q === 1 || p === 1) continue;
      return qNum(`直角をはさむ2辺の長さが ${a} cm，${b} cm の直角三角形の斜辺の長さは □√${q} cm です。□ にあてはまる数を求めなさい。`, F_(p), { post: `√${q} cm`, verify: v => Math.abs(v.toNumber() ** 2 * q - (a * a + b * b)) < 1e-9 });
    }
    return null;
  });
gen('T2G-4-2',
  () => {   // 2点間の距離
    const [a, b, c] = pick(TRIPLES.slice(0, 4)), x1 = ri(-5, 5), y1 = ri(-5, 5), sx = sgn(), sy = sgn();
    const x2 = x1 + sx * a, y2 = y1 + sy * b;
    return qNum(`座標平面上の2点 A(${nstr(x1)}, ${nstr(y1)})，B(${nstr(x2)}, ${nstr(y2)}) の間の距離を求めなさい。`, F_(c), { verify: v => v.mul(v).eq(F_((x2 - x1) ** 2 + (y2 - y1) ** 2)) && !v.isNeg() });
  },
  () => {   // 正三角形の高さ（□√3）
    const a = 2 * ri(1, 8);
    return qNum(`1辺が ${a} cm の正三角形の高さは □√3 cm です。□ にあてはまる数を求めなさい。`, F_(a / 2), { post: '√3 cm', steps: ['高さで2つに分けると、30°・60°・90° の直角三角形（辺の比 1 : 2 : √3）。'], verify: v => Math.abs((v.toNumber() * Math.sqrt(3)) ** 2 + (a / 2) ** 2 - a * a) < 1e-9 });
  });
gen('T2G-4-3',
  () => {   // 直方体の対角線
    for (let k = 0; k < 60; k++) {
      const a = ri(1, 9), b = ri(1, 9), c = ri(1, 9), [p, q] = sqrtSimp(a * a + b * b + c * c);
      const isInt = q === 1;
      if (!isInt && (p === 1 || Math.random() < 0.5)) continue;
      return qNum(`縦 ${a} cm，横 ${b} cm，高さ ${c} cm の直方体の対角線の長さ${isInt ? 'を求めなさい。' : 'は □√' + q + ' cm です。□ にあてはまる数を求めなさい。'}`, F_(p),
        { post: isInt ? ' cm' : `√${q} cm`, steps: ['対角線 ＝ √(a² + b² + c²)'], verify: v => Math.abs(v.toNumber() ** 2 * q - (a * a + b * b + c * c)) < 1e-9 });
    }
    return null;
  },
  () => {   // 円錐の高さ
    const [r, h, l] = pick(TRIPLES);
    return qNum(`底面の半径が ${r} cm，母線の長さが ${l} cm の円錐の高さを求めなさい。`, F_(h), { post: ' cm', verify: v => v.mul(v).add(F_(r * r)).eq(F_(l * l)) && !v.isNeg() });
  });

// ---- 節の問題を1問つくる ----
function genSection(id, idx) {
  const s = SEC[id]; if (!s) return null;
  for (let k = 0; k < 80; k++) {
    const g = typeof idx === 'number' ? s.gens[idx % s.gens.length] : pick(s.gens);
    const p = g();
    if (!p) continue;
    if (p.kind === 'input' && p.answer && (p.answer.d > 36 || Math.abs(p.answer.n) > 400)) continue;
    p.sec = id;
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
  version: '2.0.0',
  Fr, P, gcd, parseAnswer, valHTML, fracHTML, fh,
  genProblem, UNITS, UNIT_GENS,
  SEC, OUT, genSection, checkSet, judgeAnswer,
  hasSection: id => !!SEC[id], isOut: id => !!OUT[id],
};
root.MathEngine = MathEngine;
if (typeof module !== 'undefined' && module.exports) module.exports = MathEngine;
})(typeof window !== 'undefined' ? window : globalThis);
