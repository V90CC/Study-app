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
    return qNum(`次の式を展開したときの、${k === 1 ? X : sup(X, k)} の係数を求めなさい。`, ans, { expr: `${xpar(A)}${xpar(B)}`, idea: `全部展開しなくても、かけて ${k === 1 ? X : sup(X, k)} になる組だけを集めればよい。`, hint: `かけ合わせて ${k === 1 ? X : sup(X, k)} になる項の組を、もれなくさがそう。`,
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
      { expr, idea: '(a + b + c)² = a² + b² + c² + 2ab + 2bc + 2ca。2つずつかけた項を忘れない。', hint: '3つの項から2つずつえらんでかけた「2ab、2bc、2ca」の項が3つあるよ。',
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
      { expr: target.html(), idea: 'たすき掛け：x² の係数を a·c、定数項を b·d に分け、ad + bc が x の係数になる組をさがす。', hint: `${a * c} = ${a} × ${c}、${nstr(b * d)} を2つの数の積に分けて、たすきにかけた和が ${nstr(a * d + b * c)} になる組をさがそう。`,
        steps: [`${a} × ${par(d)} + ${par(b)} × ${c} = ${nstr(a * d + b * c)}（${X} の係数）`, `${target.html()} = ${right.html}`] });
  },
  () => {   // 複2次式 x⁴ − (p²+q²)x² + p²q²
    const p = ri(1, 3), q = ri(p + 1, 5), target = px(1, 0, -(p * p + q * q), 0, p * p * q * q);
    const right = fOpt([[P.lin(1, p), 1], [P.lin(1, -p), 1], [P.lin(1, q), 1], [P.lin(1, -q), 1]]);
    const wr = [fOpt([[P.lin(1, p), 1], [P.lin(1, -p), 1], [px(1, 0, q * q), 1]]), fOpt([[P.lin(1, -p), 2], [P.lin(1, -q), 2]]), fOpt([[px(1, 0, p * p), 1], [px(1, 0, -q * q), 1]]), fOpt([[P.lin(1, p), 2], [P.lin(1, q), 1], [P.lin(1, -q), 1]])];
    return chooseFac('次の式を因数分解しなさい。', right, wr, target,
      { expr: target.html(), idea: `${X}<sup>2</sup> = <i>X</i> とおくと、<i>X</i> の2次式になる。できた式がさらに因数分解できないか確かめる。`, hint: `${X}<sup>2</sup> を1つの文字（たとえば <i>X</i>）とみて因数分解してみよう。`,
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
      { idea: '割り算は「割られる式 = 割る式 × 商 + 余り」で、余りの次数は割る式より低い。筆算で次数の高い項から消していく。', hint: `まず ${A.terms()[0].v.n === 1 ? '' : nstr(A.terms()[0].v.n)}${X}<sup>3</sup> を消すには、${B.html()} に何をかければよいか考えよう。`,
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
  () => {   // 分数式のかけ算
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
  () => {   // 分数式のひき算
    const a = nz(-6, 6), b = nz(-6, 6); if (a === b) return null;
    const c = a - b, den = `(${px(1, -a).html()})(${px(1, -b).html()})`, D = px(1, -a).mul(px(1, -b));
    const f = x => { if (x.eq(F_(a)) || x.eq(F_(b))) return null; return F_(1).div(x.sub(F_(a))).sub(F_(1).div(x.sub(F_(b)))); };
    const right = ratOpt(px(c), D, fracHTML(nstr(c), den));
    const wr = [ratOpt(px(-c), D, fracHTML(nstr(-c), den)), ratOpt(px(2, -a - b), D, fracHTML(px(2, -a - b).html(), den)), ratOpt(px(1), D, fracHTML('1', den)), ratOpt(px(c), px(2, -a - b))];
    return qChoice('次の計算をしなさい。', right, wr,
      { expr: `${fracHTML(1, px(1, -a).html())} ${MINUS} ${fracHTML(1, px(1, -b).html())}`, idea: '分母を (x − a)(x − b) にそろえて（通分して）、分子どうしを計算する。', hint: '分母をかけ合わせた式で通分しよう。ひくほうの分子にはかっこをつけて。',
        steps: [`= ${fracHTML(`(${px(1, -b).html()}) ${MINUS} (${px(1, -a).html()})`, den)}`, `= ${right.html}`],
        verifyOpt: o => ratSame(o, f) });
  });

/** 分数 v を小数に直した最初の k けた（くり返しの確かめ用） */
function decDigits(v, k) { let r = v.n % v.d, s = ''; for (let i = 0; i < k; i++) { r *= 10; s += Math.floor(r / v.d); r %= v.d; } return s; }
gen('T3F-1-5',
  () => {   // 循環小数を分数に
    const t = ri(1, 3); let disp, val, pat, a = 0, b = 0;
    if (t === 1) { const ab = ri(10, 98); if (ab % 11 === 0) return null; val = F_(ab, 99); disp = `0.${String(ab).repeat(3)}…（${ab} がくり返す）`; pat = String(ab).repeat(6); }
    else if (t === 2) { const a = ri(1, 8); val = F_(a, 9); disp = `0.${String(a).repeat(4)}…（${a} がくり返す）`; pat = String(a).repeat(12); }
    else { a = ri(1, 9); b = ri(1, 8); if (a === b) return null; val = F_(10 * a + b - a, 90); disp = `0.${a}${String(b).repeat(4)}…（小数第2位から ${b} がくり返す）`; pat = String(a) + String(b).repeat(11); }
    const k = t === 1 ? 2 : 1;
    return qNum(`循環小数 ${disp} を分数で表しなさい。`, val, { idea: 'x = 循環小数 とおき、くり返しの長さだけ 10 倍・100 倍して引くと、くり返しの部分が消える。', hint: `x とおいて、${t === 1 ? '100' : '10'} 倍した式から x を引いてみよう。`,
      steps: t === 3 ? [`10x = ${a}.${String(b).repeat(3)}…，100x = ${a}${b}.${String(b).repeat(3)}… で、小数部分が同じになる`, `100x − 10x = ${10 * a + b} − ${a} より 90x = ${9 * a + b}`, `x = ${fh(val)}`] : [`${k === 2 ? '100' : '10'}x − x で、くり返しの部分が消える`, `${k === 2 ? 99 : 9}x = ${val.mul(F_(k === 2 ? 99 : 9)).n}`, `x = ${fh(val)}`],
      verify: v => v.n > 0 && v.n < v.d && decDigits(v, 12) === pat.slice(0, 12) });
  },
  () => {   // 分母の有理化 c/(√m − √n)
    const NS = [2, 3, 5, 6, 7, 10, 11]; const m = pick(NS), n = pick(NS.filter(z => z < m)); if (!n) return null;
    const d = m - n, kk = ri(1, 3), c = d * kk, target = c / (Math.sqrt(m) - Math.sqrt(n));
    const sm = `√${m} + √${n}`, df = `√${m} ${MINUS} √${n}`;
    const right = valOpt(kk === 1 ? sm : `${kk}(${sm})`, kk * (Math.sqrt(m) + Math.sqrt(n)));
    const wr = [valOpt(kk === 1 ? df : `${kk}(${df})`, kk * (Math.sqrt(m) - Math.sqrt(n))), valOpt(`${c}(${sm})`, c * (Math.sqrt(m) + Math.sqrt(n))), valOpt(fracHTML(kk === 1 ? sm : `${kk}(${sm})`, m + n), kk * (Math.sqrt(m) + Math.sqrt(n)) / (m + n)), valOpt(`${kk + 1}(${sm})`, (kk + 1) * (Math.sqrt(m) + Math.sqrt(n)))];
    return chooseVal('次の式の分母を有理化しなさい。', right, wr, target,
      { expr: fracHTML(c, df), idea: '分母が √m − √n のときは、分子と分母に √m + √n をかける。(√m − √n)(√m + √n) = m − n。', hint: `分子と分母に (${sm}) をかけてみよう。`,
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
      { expr: `√(${s} ${minus ? MINUS : '+'} 2√${t})`, idea: `たして ${s}、かけて ${t} になる2つの数 m，n（m > n）をさがすと、√(m + n ± 2√mn) = √m ± √n。ひくときは大きいほうを前に。`, hint: `たして ${s}、かけて ${t} になる2つの数は？`,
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
      { expr, idea: `文字式と同じように展開し、${II}<sup>2</sup> = −1 におきかえる。`, hint: `ふつうに展開して、${II}<sup>2</sup> が出てきたら −1 にしよう。`,
        steps: [`= ${z1[0].mul(z2[0]).n} ${MINUS} ${par(z1[0].mul(z2[1]).neg())}${II}`.replace(/.*/, `= ${nstr(z1[0].mul(z2[0]).n)} + ${par(z1[0].mul(z2[1]))}${II} + ${par(z1[1].mul(z2[0]))}${II} + ${par(z1[1].mul(z2[1]))}${II}<sup>2</sup>`), `${II}<sup>2</sup> = −1 より = ${cH(...w)}`],
        verify: ([a, b]) => { const q = cdivF([a, b], z2); return q[0].eq(z1[0]) && q[1].eq(z1[1]); } });
  },
  () => {   // 商
    const w = [F_(nz(-4, 4)), F_(ri(-4, 4))], z2 = [F_(nz(-3, 3)), F_(nz(-3, 3))], z1 = cmulF(w, z2), n = z2[0].mul(z2[0]).add(z2[1].mul(z2[1]));
    const conj = cH(z2[0], z2[1].neg());
    return qMulti(`次の計算をして、<i>a</i> + <i>b</i>${II} の形で表します。実部 <i>a</i> と虚部 <i>b</i> を答えなさい。`, [{ label: '実部 <i>a</i>', answer: w[0] }, { label: '虚部 <i>b</i>', answer: w[1] }],
      { expr: fracHTML(cH(...z1), cH(...z2)), idea: '分母と共役な複素数を、分子と分母にかける。分母は実数になる。', hint: `分子と分母に ${conj} をかけよう。分母は (a + bi)(a − bi) = a² + b² になる。`,
        steps: [`分子と分母に ${conj} をかける`, `分母：${n.n}、分子：${cH(...cmulF(z1, [z2[0], z2[1].neg()]))}`, `= ${cH(...w)}`],
        verify: ([a, b]) => { const q = cmulF([a, b], z2); return q[0].eq(z1[0]) && q[1].eq(z1[1]); } });
  },
  () => {   // iⁿ
    const n = ri(5, 40), opts = [['1', [1, 0]], [MINUS + '1', [-1, 0]], [II, [0, 1]], [MINUS + II, [0, -1]]].map(([h, c]) => ({ html: h, key: 'C' + h, c }));
    let z = [1, 0]; for (let i = 0; i < n; i++) z = cM(z, [0, 1]);
    const right = opts.find(o => o.c[0] === Math.round(z[0]) && o.c[1] === Math.round(z[1]));
    return qChoice(`${sup(II, n)} を計算しなさい。`, right, opts.filter(o => o !== right),
      { idea: `${II}<sup>4</sup> = 1 なので、${II} の累乗は4つごとにくり返す。指数を4で割った余りを見る。`, hint: `${II}<sup>2</sup> = −1、${II}<sup>3</sup> = −${II}、${II}<sup>4</sup> = 1。${n} を4で割った余りは？`,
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
      { idea: '剰余の定理：P(x) を x − a で割った余りは P(a)。', hint: `割らなくても、P(${nstr(a)}) を計算すれば余りがわかる。`,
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
      { idea: '因数定理で解を1つ見つけ（定数項の約数を代入）、x − a でくくる。残りは2次方程式。', hint: `${X} = ±1，±2，±3 … を代入して、0 になるものをさがそう。`,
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
      { pre: X + ' =', idea: '両辺に分母の積をかけて分母をはらう。最後に、分母が 0 にならないか確かめる。', hint: `両辺に (${px(1, -a).html()})(${px(1, -b).html()}) をかけよう。`,
        steps: [`${nstr(k)}(${px(1, -b).html()}) = ${nstr(m)}(${px(1, -a).html()})`, `${nstr(k - m)}${X} = ${nstr(k * b - m * a)}`, `${X} = ${fh(x0)}（分母は 0 にならない）`],
        verify: v => !v.eq(F_(a)) && !v.eq(F_(b)) && F_(k).div(v.sub(F_(a))).eq(F_(m).div(v.sub(F_(b)))) });
  },
  () => {   // 無理方程式 √(x + a) = x − b
    const t1 = ri(2, 5), b = ri(-4, 4), a = t1 * (t1 - 1) - b, x1 = t1 + b, x2 = 1 - t1 + b;
    return qNum(`方程式 √(${px(1, a).html()}) = ${px(1, -b).html()} を解きなさい。`, F_(x1),
      { pre: X + ' =', idea: '両辺を2乗して解き、もとの式に代入して確かめる。2乗すると、もとの式を満たさない解（無縁解）がまぎれこむことがある。', hint: '両辺を2乗して2次方程式を解き、出てきた解をもとの式に入れて確かめよう。',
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
      { idea: 'y = a(x − p)² + q の形（平方完成）にすると、頂点は (p, q)。', hint: `${a === 1 ? '' : nstr(a) + ' で x の項をくくってから、'}( )² の形をつくろう（平方完成）。`,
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
      { idea: `${X}<sup>2</sup> の係数で x の項をくくり、(x + ○)² − ○² を使って平方完成する。くくった係数をかけ忘れない。`, hint: '展開してもとの式にもどるか、確かめてみよう。',
        steps: [`<i>y</i> = ${f.html()}`, `= ${vfH(a, p, q)}`, `（確かめ：展開すると ${f.html()}）`] });
  });

gen('T3F-3-2',
  () => {   // 平行移動
    const a = nz(-2, 2), p = ri(-3, 3), q = ri(-4, 4), m = nz(-4, 4), n = nz(-4, 4), f = vfP(a, p, q);
    const right = vfOpt(a, p + m, q + n);
    const wr = [vfOpt(a, p - m, q + n), vfOpt(a, p + m, q - n), vfOpt(a, p - m, q - n), vfOpt(-a, p + m, q + n)];
    return chooseFn(`放物線 <i>y</i> = ${f.html()} を、${X} 軸方向に ${nstr(m)}，<i>y</i> 軸方向に ${nstr(n)} だけ平行移動した放物線の式はどれですか。`, right, wr, t => pfx(f, t - m) + n, SAMP_T,
      { idea: '平方完成して頂点を求め、頂点を移動する。（または x を x − m，y を y − n におきかえる）', hint: 'まず頂点を求めて、その頂点がどこに移るか考えよう。',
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
      { idea: 'x 軸に関して対称：y を −y に。y 軸に関して対称：x を −x に。原点に関して対称：x を −x，y を −y に。', hint: ['y を −y におきかえよう。', 'x を −x におきかえよう。', 'x を −x、y を −y におきかえよう。'][k],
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
      { idea: 'グラフをかいて、範囲の両はしと頂点の y 座標をくらべる。頂点が範囲に入るかどうかが大事。', hint: `平方完成すると <i>y</i> = ${vfH(a, p, q)}。頂点の ${X} = ${nstr(p)} は範囲に入っている？`,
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
    return qNum(`周の長さが ${L} m の長方形の${thing}をつくります。面積が最大になるときの面積を求めなさい。`, F_(w * w),
      { post: ' m²', idea: '縦を x m とすると横は (周 ÷ 2 − x) m。面積は x の2次関数になるので、平方完成して最大値を求める。', hint: `縦を x m とすると、横は (${L / 2} − x) m。面積 y = x(${L / 2} − x)。`,
        steps: [`<i>y</i> = ${X}(${L / 2} ${MINUS} ${X}) = ${px(-1, L / 2, 0).html()}`, `= ${vfH(-1, w, w * w)}`, `${X} = ${w} のとき最大値 ${w * w}（正方形）`],
        verify: v => { let best = 0; for (let x = 0; x <= L / 2; x += 0.01) best = Math.max(best, x * (L / 2 - x)); return v.toNumber() >= best - 1e-9 && v.toNumber() - best < 0.01 && near(v.toNumber(), (L / 4) * (L / 4)); } });
  });

gen('T3F-3-4',
  () => {   // 頂点と1点
    const a = nz(-3, 3), p = ri(-3, 3), q = ri(-5, 5), d = nz(-3, 3), x1 = p + d, y1 = a * d * d + q, f = vfP(a, p, q);
    return qMulti(`頂点が点 (${nstr(p)}, ${nstr(q)}) で、点 (${nstr(x1)}, ${nstr(y1)}) を通る放物線を <i>y</i> = <i>a</i>${X}<sup>2</sup> + <i>b</i>${X} + <i>c</i> と表すとき、<i>a</i>，<i>b</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: f.coef('x', 2) }, { label: '<i>b</i>', answer: f.coef('x', 1) }, { label: '<i>c</i>', answer: f.coef('x', 0) }],
      { idea: '頂点がわかっているときは y = a(x − p)² + q とおき、通る点を代入して a を求める。', hint: `<i>y</i> = ${lcH([[1, `<i>a</i>${p === 0 ? sup(X, 2) : sup(`(${px(1, -p).html()})`, 2)}`], [q, '']])} とおいて、(${nstr(x1)}, ${nstr(y1)}) を代入しよう。`,
        steps: [`<i>y</i> = ${lcH([[1, `<i>a</i>${p === 0 ? sup(X, 2) : sup(`(${px(1, -p).html()})`, 2)}`], [q, '']])} に代入：${nstr(y1)} = ${lcH([[d * d, '<i>a</i>'], [q, '']])}`, `<i>a</i> = ${nstr(a)}`, `<i>y</i> = ${vfH(a, p, q)} = ${f.html()}`],
        verify: ([A, B, C]) => { const g = px(A, B, C); return evX(g, x1).eq(F_(y1)) && evX(g, p).eq(F_(q)) && evX(g, p + 1).eq(evX(g, p - 1)); } });
  },
  () => {   // 3点
    const a = nz(-3, 3), b = ri(-5, 5), c = ri(-6, 6), f = px(a, b, c), xs = pick([[-1, 1, 2], [0, 1, -2], [-1, 0, 2], [1, 2, 3], [-2, -1, 1]]);
    const pts = xs.map(x => [x, evX(f, x).n]);
    return qMulti(`3点 ${pts.map(([x, y]) => `(${nstr(x)}, ${nstr(y)})`).join('，')} を通る放物線を <i>y</i> = <i>a</i>${X}<sup>2</sup> + <i>b</i>${X} + <i>c</i> と表すとき、<i>a</i>，<i>b</i>，<i>c</i> を求めなさい。`,
      [{ label: '<i>a</i>', answer: F_(a) }, { label: '<i>b</i>', answer: F_(b) }, { label: '<i>c</i>', answer: F_(c) }],
      { idea: '3点の座標を代入して、a，b，c の連立3元1次方程式を解く。', hint: '3つの点をそれぞれ代入して、式を3つつくろう。ひき算で c を消すと楽。',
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
      { idea: '共有点の x 座標は、2次方程式 ax² + bx + c = 0 の実数解。判別式 D の符号で個数がわかる。', hint: `D = b² − 4ac を計算しよう。`,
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
      { idea: '左辺を因数分解して、グラフ（放物線）が x 軸より上か下かで考える。' + (a < 0 ? 'x² の係数が負なら、両辺に −1 をかけて不等号の向きを変えると考えやすい。' : ''), hint: `${f.html()} = 0 の解は ${X} = ${nstr(r1)}，${nstr(r2)}。グラフをかいて、${rel === '&gt;' || rel === '≧' ? '上' : '下'}にある部分の ${X} の範囲を見よう。`,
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
      { idea: 'それぞれの不等式を解いて、数直線で共通部分をとる。', hint: `${f.html()} &lt; 0 の解は ${ivH(r1, r2, 'in')}。数直線にかいて、${lin} と重なる部分をさがそう。`,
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
      { idea: '重心の座標は、3つの頂点の座標の平均。((x₁ + x₂ + x₃)/3, (y₁ + y₂ + y₃)/3)', hint: '3つの x 座標をたして 3 で割ろう。y 座標も同じ。',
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
      { idea: '円の中心と直線の距離 d と半径 r をくらべる。d < r なら2個、d = r なら1個（接する）、d > r なら0個。', hint: `原点と直線の距離 d = |${nstr(-c)}| / √(${a * a} + ${b * b}) を求めよう。`,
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
      { idea: `領域（多角形）をかき、${lcH([[k, X], [l, Yi]])} = <i>k</i> とおいた直線を動かす。最大になるのは領域の頂点のどれか。`, hint: '領域の頂点を求めて、それぞれで値を計算してくらべよう。',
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
      { fig: triFig(pts, lens, {}, { right: ['A', 'C', 'B'] }), idea: 'sin A = 対辺/斜辺，cos A = 底辺/斜辺，tan A = 対辺/底辺（A から見て）。たりない辺は三平方の定理で求める。', hint: `A から見て、向かいの辺（対辺）は BC、斜辺は AB。${hide === 'c' ? 'AB' : hide === 'a' ? 'BC' : 'CA'} は三平方の定理で求めよう。`,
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
    return qNum(`${thing}の根もと B から ${base} m はなれた地点 A から、${thing}の先 C を見上げた角が ${d0}° でした。${thing}の高さ BC を求めなさい。（目の高さは考えない）`, coef,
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
      { idea: '半径1の半円をかき、sin なら y 座標、cos なら x 座標が等しい点をさがす。sin は2つ見つかることが多い。', hint: fn === 'sin' ? `${Yi} 座標が ${tvOf(v).html} になる半円上の点は、いくつある？` : fn === 'cos' ? `${X} 座標が ${tvOf(v).html} になる半円上の点をさがそう。` : '傾きが tan θ になる直線を考えよう。',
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
      { fig, idea: '2辺とその間の角がわかっているときは余弦定理 a² = b² + c² − 2bc cos A。', hint: `cos ${A}° = ${A === 60 ? '1/2' : '−1/2'}。a<sup>2</sup> = ${b}<sup>2</sup> + ${c}<sup>2</sup> − 2·${b}·${c}·cos ${A}°。`,
        steps: [`a<sup>2</sup> = ${b * b} + ${c * c} − 2·${b}·${c}·${A === 60 ? fracHTML(1, 2) : `(${MINUS}${fracHTML(1, 2)})`}`, `= ${a * a}`, `a &gt; 0 より a = ${a}`],
        verify: v => near(v.toNumber() ** 2, b * b + c * c - 2 * b * c * dcos(A)) && v.toNumber() > 0 });
  },
  () => {   // 3辺から角
    const A = pick([60, 120]), [b, c, a] = pick(A === 60 ? TRI60 : TRI120), P3 = triSSS(a, b, c);
    const fig = triFig(P3, { AB: [String(c), c], CA: [String(b), b], BC: [String(a), a] }, { A: ['A', A, { ans: true }] });
    return qNum(`△ABC で、a = ${a}，b = ${b}，c = ${c} のとき、角 A の大きさを求めなさい。`, F_(A),
      { post: '°', fig, idea: '3辺がわかっているときは cos A = (b² + c² − a²)/(2bc) を計算し、cos の値から角を求める。', hint: `cos A = ${fracHTML(`${b}<sup>2</sup> + ${c}<sup>2</sup> − ${a}<sup>2</sup>`, `2·${b}·${c}`)} を計算しよう。`,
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
      { post: '°', idea: 'π ラジアン = 180°。π を 180° におきかえればよい。', hint: 'π のところに 180° を入れて計算しよう。',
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
      { post: '°', idea: '360° 回ると同じ位置。θ + 360°×n はすべて同じ動径。', hint: `${d < 0 ? MINUS + (-d) : d}° に 360° を何回かたしたりひいたりして、0° 以上 360° 未満にしよう。`,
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
      { idea: `${fn} の値は −1 から 1 まで動く。a 倍して c をたす。`, hint: `−1 ≦ ${fn} ${k === 1 ? 'θ' : k + 'θ'} ≦ 1 から、y の範囲を考えよう。${a < 0 ? '負の数をかけると大小が入れかわる。' : ''}`,
        steps: [`−1 ≦ ${fn} ${k === 1 ? 'θ' : k + 'θ'} ≦ 1`, `${bot} ≦ y ≦ ${top}`],
        verify: ([M, m]) => { let mx = -1e9, mn = 1e9; for (let i = 0; i < 2000; i++) { const y = a * TRIG[fn](k * i * Math.PI / 1000) + c; mx = Math.max(mx, y); mn = Math.min(mn, y); } return near(M.toNumber(), mx) && near(m.toNumber(), mn); } });
  },
  () => {   // 平行移動の式
    const d = pick([30, 45, 60, 90, 120]), dir = pick([1, -1]), fn = pick(['sin', 'cos']);
    const f = t => TRIG[fn](t - dir * d2r(d)), sh = degPi(d);
    const opts = [[`y = ${fn}(θ − ${sh})`, t => TRIG[fn](t - d2r(d))], [`y = ${fn}(θ + ${sh})`, t => TRIG[fn](t + d2r(d))], [`y = ${fn} θ − ${sh}`, t => TRIG[fn](t) - d2r(d)], [`y = ${fn} θ + ${sh}`, t => TRIG[fn](t) + d2r(d)], [`y = ${fn}(${sh}θ)`, t => TRIG[fn](t * d2r(d))]].map(([h, g]) => fnOpt(h, g));
    const right = opts[dir > 0 ? 0 : 1];
    return chooseFn(`y = ${fn} θ のグラフを θ 軸方向に ${dir > 0 ? '' : MINUS}${sh} だけ平行移動したグラフの式はどれですか。`, right, opts.filter(o => o !== right), f, [0.3, 1.1, 2.2, 4],
      { idea: 'θ 軸方向に p だけ平行移動すると、θ を θ − p におきかえた式になる。', hint: `θ を θ − (${dir > 0 ? '' : MINUS}${sh}) におきかえよう。`,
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
      { idea: '単位円で、sin なら y 座標、cos なら x 座標、tan なら傾きが等しい点をさがす。1周の中に2つあることが多い。', hint: fn === 'tan' ? '直線 x = 1 の上の点 (1, tan θ) と原点を結ぶ直線を考えよう。' : `単位円の上で ${fn === 'sin' ? Yi : X} 座標が ${vh} の点をさがそう。`,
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
      { idea: 'まず等号の方程式を解き、単位円で条件を満たす弧の部分を読みとる。', hint: `${fn} θ = ${tvOf(v).html} となる θ を先に求め、単位円で${fn === 'sin' ? '上か下' : '右か左'}かを見よう。`,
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
      { idea: 'ド・モルガンの法則：「p かつ q」の否定は「p でない または q でない」、「p または q」の否定は「p でない かつ q でない」。&gt; の否定は ≦。', hint: '「かつ」と「または」が入れかわり、それぞれの条件が否定になる。',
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
      { idea: '「p ⇒ q」の逆は「q ⇒ p」、裏は「p でない ⇒ q でない」、対偶は「q でない ⇒ p でない」。対偶はもとの命題と真偽が一致する。', hint: kind === '逆' ? '前と後ろを入れかえる。' : kind === '裏' ? '前と後ろをそれぞれ否定する（入れかえない）。' : '入れかえて、さらに両方を否定する。',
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
      return qNum(`大小2個のさいころを投げるとき、目の和が ${m} の倍数になる場合は何通りありますか。`, F_(n), { post: ' 通り', idea: '和が ' + m + ' の倍数になるのは、和が ' + [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(s => s % m === 0).join('，') + ' のとき。それぞれの場合を数えてたす（和の法則）。', hint: `和が ${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(s => s % m === 0).join('，')} になる場合をそれぞれ数えよう。`,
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
    return qNum(`100円玉 ${x} 枚、50円玉 ${y} 枚、10円玉 ${z} 枚の一部または全部を使って、ちょうど支払える金額は何通りありますか。（0円はふくめない）`, F_(amts.size), { post: ' 通り', idea: '硬貨の枚数の組を数える（積の法則）。ただし 50円玉2枚と100円玉1枚のように、同じ金額になる組に気をつける。', hint: y >= 2 ? '50円玉2枚は100円玉1枚と同じ金額。50円玉2枚を100円玉にかえて考えよう。' : `各硬貨を何枚使うかの組は (${x} + 1)(${y} + 1)(${z} + 1) 通り。0円を1つ引く。`,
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
    return qNum(`0，1，2，…，${k} の ${k + 1} 枚のカードから ${len} 枚を並べて ${len} けたの整数をつくります。${even ? '偶数' : '整数'}は何個できますか。`, F_(ans),
      { post: ' 個', idea: '最高位に 0 は置けない。' + (even ? '偶数は一の位が 0 か、0 以外の偶数かで場合分けする。' : '最高位を先に決める。'), hint: even ? '一の位が 0 のときと、2・4…のときに分けて数えよう。' : `最高位は 0 以外の ${k} 通り。残りの位は残りのカードから並べる。`,
        steps: even ? [`一の位が 0：${PH(k, len - 1)} = ${nPr(k, len - 1)}`, `一の位が 0 以外の偶数（${Math.floor(k / 2)} 通り）：最高位 ${k - 1} 通り × 残り ${PH(k - 1, len - 2)}`, `合計 ${ans} 個`] : [`${k} × ${PH(k, len - 1)} = ${k} × ${nPr(k, len - 1)} = ${z}`],
        verify: v => { let c = 0; const lo = 10 ** (len - 1); for (let N = lo; N < lo * 10; N++) { const s = String(N).split('').map(Number); if (new Set(s).size === len && s.every(d => d <= k) && (!even || N % 2 === 0)) c++; } return v.eq(F_(c)); } });
  },
  () => {   // となり合う
    const m = ri(2, 3), w = ri(2, 3), lab = [...Array(m).fill(0).map((_, i) => 'B' + i), ...Array(w).fill(0).map((_, i) => 'G' + i)];
    const kind = pick(['となり', '両端']);
    const ok = p => { if (kind === 'となり') { const idx = p.map((x, i) => x[0] === 'G' ? i : -1).filter(i => i >= 0); return idx[idx.length - 1] - idx[0] === w - 1; } return p[0][0] === 'B' && p[p.length - 1][0] === 'B'; };
    const ans = kind === 'となり' ? fact(m + 1) * fact(w) : m * (m - 1) * fact(m + w - 2);
    if (kind === '両端' && m < 2) return null;
    return qNum(`男子 ${m} 人、女子 ${w} 人が一列に並びます。${kind === 'となり' ? '女子全員がとなり合う' : '両端が男子になる'}並び方は何通りありますか。`, F_(ans),
      { post: ' 通り', idea: kind === 'となり' ? 'となり合う人たちをひとまとめにして1人とみなし、あとでまとまりの中の並び方をかける。' : '両端を先に決め、残りの人を間に並べる。', hint: kind === 'となり' ? `女子 ${w} 人をひとまとめにすると、${m + 1} 人の並び方。` : `両端は男子 ${m} 人から2人を並べる。`,
        steps: kind === 'となり' ? [`まとめて ${m + 1} 人：${m + 1}! = ${fact(m + 1)}`, `女子の中の並び：${w}! = ${fact(w)}`, `${fact(m + 1)} × ${fact(w)} = ${ans}`] : [`両端：${PH(m, 2)} = ${m * (m - 1)}`, `間の ${m + w - 2} 人：${m + w - 2}! = ${fact(m + w - 2)}`, `${m * (m - 1)} × ${fact(m + w - 2)} = ${ans}`],
        verify: v => v.eq(F_(perms(lab, lab.length).filter(ok).length)) });
  },
  () => {   // 円順列・重複順列
    if (Math.random() < 0.5) { const n = ri(4, 6);
      return qNum(`${n} 人が円形のテーブルのまわりにすわります。すわり方は何通りありますか。（回して同じになるものは同じとみなす）`, F_(fact(n - 1)), { post: ' 通り', idea: '円順列は1人を固定して、残りを並べる：(n − 1)!。', hint: `1人の席を決めてしまうと、残り ${n - 1} 人の並び方になる。`,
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
    return qNum(`男子 ${m} 人、女子 ${w} 人から ${r} 人の委員を選びます。${kind === 'だけ' ? '選び方' : kind === '少なくとも1人' ? '女子が少なくとも1人ふくまれる選び方' : '男子2人・女子2人を選ぶ選び方'}は何通りありますか。`, F_(ans),
      { post: ' 通り', idea: kind === '少なくとも1人' ? '「少なくとも1人」は、全体から「1人もいない」場合を引く。' : `順番を考えずに選ぶのは組合せ ${CH('n', 'r')}。`, hint: kind === '少なくとも1人' ? `全体 ${CH(m + w, r)} から、男子だけの ${CH(m, r)} を引こう。` : kind === '男女2人ずつ' ? `男子から2人、女子から2人を選んでかける。` : `${CH(m + w, r)} を計算しよう。`,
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
  () => {   // 最短経路・同じものをふくむ順列
    const a = ri(2, 5), b = ri(2, 4);
    const F = Fig({ aria: '道の図' }); for (let i = 0; i <= a; i++) F.P('v' + i, i, 0, false).P('w' + i, i, b, false).seg('v' + i, 'w' + i); for (let j = 0; j <= b; j++) F.P('h' + j, 0, j, false).P('k' + j, a, j, false).seg('h' + j, 'k' + j);
    F.P('A', 0, 0, true, 225).P('B', a, b, true, 45);
    return qNum(`図のような道があります。A から B まで遠回りせずに行く道順は何通りありますか。`, F_(nCr(a + b, a)),
      { post: ' 通り', fig: F.done(), idea: '右へ ' + a + ' 回、上へ ' + b + ' 回進む。→ と ↑ の並べ方の数（同じものをふくむ順列）。', hint: `→ ${a} 個と ↑ ${b} 個の並べ方。${a + b} か所から → の場所を ${a} か所選ぶと考えよう。`,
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
      { idea: '全部で 6 × 6 = 36 通り。どれも同じ程度に起こる。あてはまる場合を数えて 36 でわる。', hint: '(大, 小) の表をかいて、あてはまるものに印をつけよう。',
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
    return qNum(`1 から ${N} までの数を1つずつ書いた ${N} 枚のカードから1枚ひくとき、${a} の倍数をひく確率を求めなさい。`, F_(n, N),
      { idea: '確率 = あてはまる場合の数 ÷ すべての場合の数。', hint: `${a} の倍数は何枚ある？`, steps: [`${a} の倍数：${n} 枚`, `${fracHTML(n, N)} = ${fh(F_(n, N))}`], verify: v => v.eq(F_(cnt(rng(N), x => x % a === 0), N)) });
  });

gen('T3L-2-6',
  () => {   // 玉を2個取り出す
    const r = ri(2, 6), w = ri(2, 5), kind = pick(['同じ色', '両方赤', '異なる色']), all = subsets(r + w, 2), red = i => i < r;
    const f = s => kind === '同じ色' ? red(s[0]) === red(s[1]) : kind === '両方赤' ? red(s[0]) && red(s[1]) : red(s[0]) !== red(s[1]);
    const num = kind === '同じ色' ? nCr(r, 2) + nCr(w, 2) : kind === '両方赤' ? nCr(r, 2) : r * w, pr = F_(num, nCr(r + w, 2));
    return qNum(`赤玉 ${r} 個、白玉 ${w} 個が入った袋から、同時に2個取り出すとき、${kind === '同じ色' ? '2個が同じ色' : kind === '両方赤' ? '2個とも赤玉' : '赤玉と白玉が1個ずつ'}である確率を求めなさい。`, pr,
      { idea: `玉を区別して考える。全部で ${CH(r + w, 2)} 通り。${kind === '同じ色' ? '「2個とも赤」と「2個とも白」は同時に起こらない（排反）のでたす。' : ''}`, hint: kind === '同じ色' ? `赤2個は ${CH(r, 2)}，白2個は ${CH(w, 2)}。` : kind === '両方赤' ? `赤2個の選び方は ${CH(r, 2)}。` : `赤1個と白1個の選び方は ${r} × ${w}。`,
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
    return qNum(`1 から ${N} までの数を1つずつ書いたカードから1枚ひくとき、${a} の倍数または ${b} の倍数をひく確率を求めなさい。`, pr,
      { idea: 'P(A ∪ B) = P(A) + P(B) − P(A ∩ B)。', hint: `${a} の倍数 ${nA} 枚、${b} の倍数 ${nB} 枚、両方（${lcm(a, b)} の倍数）${nAB} 枚。`,
        steps: [`${fracHTML(nA, N)} + ${fracHTML(nB, N)} − ${fracHTML(nAB, N)} = ${fracHTML(nA + nB - nAB, N)} = ${fh(pr)}`], verify: v => v.eq(F_(cnt(rng(N), x => x % a === 0 || x % b === 0), N)) });
  });

gen('T3L-2-7',
  () => {   // さいころと硬貨
    const k = ri(2, 5), sp = prodAll([D6, ['表', '裏']]), pr = F_(7 - k, 6).mul(F_(1, 2));
    return qNum(`1個のさいころと1枚の硬貨を同時に投げるとき、さいころは ${k} 以上の目、硬貨は表が出る確率を求めなさい。`, pr,
      { idea: '2つの試行がたがいに影響しないとき（独立）、それぞれの確率をかける。', hint: `さいころが ${k} 以上：${fracHTML(7 - k, 6)}，硬貨が表：${fracHTML(1, 2)}。`,
        steps: [`${fracHTML(7 - k, 6)} × ${fracHTML(1, 2)} = ${fh(pr)}`], verify: v => v.eq(F_(cnt(sp, ([d, c]) => d >= k && c === '表'), sp.length)) });
  },
  () => {   // 2つの袋
    const r1 = ri(1, 4), w1 = ri(1, 4), r2 = ri(1, 4), w2 = ri(1, 4), kind = pick(['同じ色', '赤が1個']);
    const bag1 = [...Array(r1).fill('赤'), ...Array(w1).fill('白')], bag2 = [...Array(r2).fill('赤'), ...Array(w2).fill('白')], sp = prodAll([bag1, bag2]);
    const pr = kind === '同じ色' ? F_(r1 * r2 + w1 * w2, (r1 + w1) * (r2 + w2)) : F_(r1 * w2 + w1 * r2, (r1 + w1) * (r2 + w2));
    return qNum(`袋 A には赤玉 ${r1} 個と白玉 ${w1} 個、袋 B には赤玉 ${r2} 個と白玉 ${w2} 個が入っています。それぞれの袋から1個ずつ取り出すとき、${kind === '同じ色' ? '2個が同じ色' : '赤玉がちょうど1個'}である確率を求めなさい。`, pr,
      { idea: 'A から取る・B から取るは独立。場合に分けて、それぞれ確率をかけてからたす。', hint: kind === '同じ色' ? '「両方赤」と「両方白」に分けよう。' : '「A が赤で B が白」と「A が白で B が赤」に分けよう。',
        steps: kind === '同じ色' ? [`両方赤：${fracHTML(r1, r1 + w1)} × ${fracHTML(r2, r2 + w2)}，両方白：${fracHTML(w1, r1 + w1)} × ${fracHTML(w2, r2 + w2)}`, `合計 ${fh(pr)}`] : [`A赤B白：${fracHTML(r1, r1 + w1)} × ${fracHTML(w2, r2 + w2)}，A白B赤：${fracHTML(w1, r1 + w1)} × ${fracHTML(r2, r2 + w2)}`, `合計 ${fh(pr)}`],
        verify: v => v.eq(F_(cnt(sp, ([a, b]) => kind === '同じ色' ? a === b : a !== b), sp.length)) });
  },
  () => {   // 命中率
    const p1 = pick([F_(1, 2), F_(2, 3), F_(3, 4), F_(3, 5), F_(4, 5)]), p2 = pick([F_(1, 2), F_(1, 3), F_(2, 5), F_(3, 4)]), kind = pick(['一方だけ', '少なくとも一方', '両方']);
    const q1 = F_(1).sub(p1), q2 = F_(1).sub(p2), pr = kind === '一方だけ' ? p1.mul(q2).add(q1.mul(p2)) : kind === '両方' ? p1.mul(p2) : F_(1).sub(q1.mul(q2));
    return qNum(`A さんがシュートを決める確率は ${fh(p1)}、B さんが決める確率は ${fh(p2)} です。2人が1回ずつシュートするとき、${kind === '一方だけ' ? 'どちらか一方だけが決める' : kind === '両方' ? '2人とも決める' : '少なくとも一方が決める'}確率を求めなさい。（2人の結果はたがいに影響しない）`, pr,
      { idea: '独立な試行の確率はかける。決めない確率は 1 − (決める確率)。', hint: kind === '少なくとも一方' ? '余事象「2人とも決めない」を使おう。' : kind === '一方だけ' ? '「A だけ」と「B だけ」に分けよう。' : `${fh(p1)} × ${fh(p2)}`,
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
      { idea: `「${k} 回以上」は ${k} 回、${k + 1} 回、…の場合に分けてたす。`, hint: `${Array.from({ length: n - k + 1 }, (_, i) => CH(n, k + i)).join(' + ')} を 2<sup>${n}</sup> でわる。`,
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
      { idea: 'P<sub>赤</sub>(A) = P(A かつ 赤) / P(赤)。P(赤) は A から赤と B から赤をたす。', hint: `A かつ 赤：${fracHTML(1, 2)} × ${fracHTML(rA, nA)}，B かつ 赤：${fracHTML(1, 2)} × ${fracHTML(rB, nB)}。`,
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
  () => {   // 独立な事象をえらぶ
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
    return qMulti(`変量 x の平均値が ${mx}、分散が ${vx} です。y = ${lcH([[a, X], [b, '']])} で変量 y をつくるとき、y の平均値と分散を求めなさい。`, [{ label: 'y の平均値', answer: F_(my) }, { label: 'y の分散', answer: F_(vy) }],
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
      { idea: `表が ${k}，…，${n} 回出る確率をたす。どれも ${CH(n, 'r')} ÷ 2<sup>${n}</sup>。`, hint: `${Array.from({ length: n - k + 1 }, (_, i) => CH(n, k + i)).join(' + ')} を 1024 でわる。`,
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
      { idea: '両辺に分母をかけて、分子どうしの恒等式にする。', hint: `${num.html()} = <i>a</i>${pw(q)} + <i>b</i>${pw(p)}。${X} = ${nstr(-p)} を入れてみよう。`,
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
      { idea: '条件式を使って文字を1つ消すか、a + b = −c などにおきかえる。', hint: '<i>b</i> + <i>c</i> = −<i>a</i>，<i>c</i> + <i>a</i> = −<i>b</i>，<i>a</i> + <i>b</i> = −<i>c</i> を使おう。', steps: [E[3], `値は ${nstr(E[2])}`],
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
    const items = [['<i>a</i> + <i>b</i> を 2 でわったもの', (a, b) => (a + b) / 2], ['√(<i>ab</i>)', (a, b) => Math.sqrt(a * b)], [fracHTML('2<i>ab</i>', '<i>a</i> + <i>b</i>'), (a, b) => 2 * a * b / (a + b)]];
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
    const rule = { 3: '各位の数の和が 3 の倍数', 9: '各位の数の和が 9 の倍数', 4: '下2けたが 4 の倍数', 8: '下3けたが 8 の倍数', 6: '2 の倍数（一の位が偶数）かつ 3 の倍数' }[m];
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
    return qNum(`${N} にできるだけ小さい自然数 <i>n</i> をかけて、ある自然数の2乗にしたい。<i>n</i> を求めなさい。`, F_(k), { idea: '素因数分解して、指数がすべて偶数になるようにする。', hint: `${N} = ${facStr(f)}。指数が奇数の素因数をさがそう。`,
      steps: [`${N} = ${facStr(f)}`, `指数が奇数：${f.filter(([, e]) => e % 2).map(t => t[0]).join('，')}`, `<i>n</i> = ${k}`], verify: v => { for (let n = 1; n < v.toNumber(); n++) if (Number.isInteger(Math.sqrt(N * n))) return false; return Number.isInteger(Math.sqrt(N * v.toNumber())); } });
  },
  () => {   // n! が 2 で何回わり切れるか
    const n = ri(8, 30), p = pick([2, 3, 5]); let e = 0, q = p; while (q <= n) { e += Math.floor(n / q); q *= p; }
    return qNum(`${n}! は ${p} で最大何回わり切れますか。（${n}! を素因数分解したときの ${p} の指数）`, F_(e), { post: ' 回', idea: `1 から ${n} までの ${p} の倍数の個数、${p}<sup>2</sup> の倍数の個数、…をたす。`, hint: `${n} ÷ ${p}，${n} ÷ ${p * p}，…の商をたそう。`,
      steps: [(() => { const r = []; let t = p; while (t <= n) { r.push(`${n} ÷ ${t === p ? p : sup(p, Math.round(Math.log(t) / Math.log(p)))} の商 ${Math.floor(n / t)}`); t *= p; } return r.join('，'); })(), `合計 ${e} 回`], verify: v => { let c = 0; for (let k = 2; k <= n; k++) { let x = k; while (x % p === 0) { x /= p; c++; } } return v.eq(F_(c)); } });
  });

gen('T3L-5-3',
  () => {   // 最大公約数と最小公倍数
    const g = ri(2, 12), a = g * ri(2, 9), b = g * ri(2, 9); if (a === b) return null; const G = gcd(a, b), L = a * b / G;
    return qMulti(`${a} と ${b} の最大公約数と最小公倍数を求めなさい。`, [{ label: '最大公約数', answer: F_(G) }, { label: '最小公倍数', answer: F_(L) }],
      { idea: '素因数分解して、共通する素因数の指数の小さいほう（最大公約数）・大きいほう（最小公倍数）をかける。', hint: `${a} = ${facStr(factorize(a))}，${b} = ${facStr(factorize(b))}。`,
        steps: [`${a} = ${facStr(factorize(a))}，${b} = ${facStr(factorize(b))}`, `最大公約数 ${G}，最小公倍数 ${L}`], verify: ([X1, X2]) => { let gg = 1; for (let d = 1; d <= Math.min(a, b); d++) if (a % d === 0 && b % d === 0) gg = d; let ll = Math.max(a, b); while (ll % a || ll % b) ll++; return X1.eq(F_(gg)) && X2.eq(F_(ll)); } });
  },
  () => {   // 最大公約数・最小公倍数ともう1つの数
    const g = ri(2, 15), x = ri(1, 9), y = pick([2, 3, 5, 7, 4, 9].filter(t => gcd(t, x) === 1 && t !== x)); const a = g * x, b = g * y, L = g * x * y;
    return qNum(`2つの自然数 ${a} と <i>n</i> の最大公約数が ${g}、最小公倍数が ${L} です。<i>n</i> を求めなさい。`, F_(b), { idea: '2数の積 = 最大公約数 × 最小公倍数。', hint: `${a} × <i>n</i> = ${g} × ${L}。`,
      steps: [`${a} × <i>n</i> = ${g} × ${L}`, `<i>n</i> = ${g * L} ÷ ${a} = ${b}`], verify: v => { const n = v.toNumber(); return Number.isInteger(n) && gcd(a, n) === g && a * n / gcd(a, n) === L; } });
  },
  () => {   // タイルで正方形
    const a = ri(2, 9) * pick([1, 2, 3]), b = ri(2, 9) * pick([1, 2, 3]); if (a === b) return null; const L = a * b / gcd(a, b);
    return qMulti(`縦 ${a} cm、横 ${b} cm の長方形のタイルを、同じ向きにすきまなく並べて、できるだけ小さい正方形をつくります。正方形の1辺の長さと、使うタイルの枚数を求めなさい。`, [{ label: '1辺', answer: F_(L), post: ' cm' }, { label: '枚数', answer: F_((L / a) * (L / b)), post: ' 枚' }],
      { idea: '正方形の1辺は、縦の長さと横の長さの公倍数。いちばん小さいのは最小公倍数。', hint: `${a} と ${b} の最小公倍数を求めよう。`,
        steps: [`1辺 = ${a} と ${b} の最小公倍数 = ${L} cm`, `枚数 = (${L} ÷ ${a}) × (${L} ÷ ${b}) = ${(L / a) * (L / b)}`], verify: ([S, N]) => { let s = 1; while (s % a || s % b) s++; return S.eq(F_(s)) && N.eq(F_((s / a) * (s / b))); } });
  });

gen('T3L-5-4',
  () => {   // 余りの計算
    const m = ri(5, 9), r1 = ri(1, m - 1), r2 = ri(1, m - 1), kind = pick(['和', '積', '2乗']);
    const ans = kind === '和' ? (r1 + r2) % m : kind === '積' ? (r1 * r2) % m : (r1 * r1) % m;
    return qNum(kind === '2乗' ? `整数 <i>a</i> を ${m} でわると ${r1} 余ります。<i>a</i><sup>2</sup> を ${m} でわった余りを求めなさい。` : `整数 <i>a</i>，<i>b</i> を ${m} でわると、余りはそれぞれ ${r1}，${r2} です。${kind === '和' ? '<i>a</i> + <i>b</i>' : '<i>ab</i>'} を ${m} でわった余りを求めなさい。`, F_(ans),
      { idea: '余りどうしで計算して、最後にもう一度わった余りを求めればよい。', hint: kind === '和' ? `${r1} + ${r2} を ${m} でわった余り。` : kind === '積' ? `${r1} × ${r2} を ${m} でわった余り。` : `${r1}<sup>2</sup> を ${m} でわった余り。`,
        steps: [kind === '和' ? `${r1} + ${r2} = ${r1 + r2}` : kind === '積' ? `${r1} × ${r2} = ${r1 * r2}` : `${r1}<sup>2</sup> = ${r1 * r1}`, `${m} でわった余り ${ans}`],
        verify: v => [3, 11, 25].every(q => { const a = m * q + r1, b = m * (q + 4) + r2; const val = kind === '和' ? a + b : kind === '積' ? a * b : a * a; return v.eq(F_(val % m)); }) });
  },
  () => {   // k^n を m でわった余り
    const k = pick([2, 3, 7, 5, 4]), n = ri(20, 100), m = pick([3, 5, 7, 9, 10].filter(t => t !== k));
    let r = 1; const seq = []; for (let i = 1; i <= n; i++) { r = (r * k) % m; if (i <= 8) seq.push(r); }
    return qNum(`${k}<sup>${n}</sup> を ${m} でわった余りを求めなさい。`, F_(r), { idea: `${k}<sup>1</sup>，${k}<sup>2</sup>，… を ${m} でわった余りを順に調べると、くり返しが見つかる。`, hint: `余り：${seq.join('，')}，… のくり返しを使おう。`,
      steps: [`余りの並び：${seq.join('，')}，…`, `${k}<sup>${n}</sup> を ${m} でわった余りは ${r}`], verify: v => v.eq(F_(Number(BigInt(k) ** BigInt(n) % BigInt(m)))) });
  },
  () => {   // m でわると r 余る最小の3けたの数
    const m = ri(6, 23), r = ri(1, m - 1); let x = 100; while (x % m !== r) x++;
    return qNum(`${m} でわると ${r} 余る3けたの自然数のうち、最も小さい数を求めなさい。`, F_(x), { idea: `${m}<i>k</i> + ${r} の形の数。100 以上になる最小の <i>k</i> をさがす。`, hint: `100 ÷ ${m} を計算して考えよう。`,
      steps: [`${m} × ${(x - r) / m} + ${r} = ${x}`], verify: v => { const n = v.toNumber(); if (n < 100 || n % m !== r) return false; for (let y = 100; y < n; y++) if (y % m === r) return false; return true; } });
  });

gen('T3L-5-5',
  () => {   // 互除法
    const g = ri(3, 30), a0 = ri(10, 60), b0 = ri(10, 60); if (gcd(a0, b0) !== 1) return null; const a = g * Math.max(a0, b0), b = g * Math.min(a0, b0); if (a === b) return null;
    const chain = []; let x = a, y = b; while (y) { chain.push(`${x} = ${y} × ${Math.floor(x / y)} + ${x % y}`); [x, y] = [y, x % y]; }
    return qNum(`互除法を使って、${a} と ${b} の最大公約数を求めなさい。`, F_(g), { idea: 'a を b でわった余りを r とすると、a と b の最大公約数 = b と r の最大公約数。余りが 0 になるまでくり返す。', hint: `${a} を ${b} でわった余りから始めよう。`,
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
    return qNum(`方程式 ${a}${X} + ${b}<i>y</i> = ${c} を満たす自然数の組 (${X}, <i>y</i>) は何組ありますか。`, F_(sols.length), { post: ' 組', idea: '<i>y</i> ≧ 1 となる範囲で、<i>x</i> を順に調べる（一般解を使ってもよい）。', hint: `${b}<i>y</i> = ${c} − ${a}${X} が ${b} の倍数で正になる ${X} をさがそう。`,
      steps: [`(${X}, <i>y</i>) = ${sols.map(([x, y]) => `(${x}, ${y})`).join('，')}`, `${sols.length} 組`], verify: v => { let k = 0; for (let x = 1; x <= c; x++) for (let y = 1; y <= c; y++) if (a * x + b * y === c) k++; return v.eq(F_(k)); } });
  },
  () => {   // 最小の正の x
    const a = ri(3, 17), b = ri(5, 23); if (gcd(a, b) !== 1 || a === b) return null; let x = 1; while ((1 - a * x) % b !== 0) x++;
    return qNum(`方程式 ${a}${X} + ${b}<i>y</i> = 1 を満たす整数 ${X}，<i>y</i> のうち、${X} が最小の正の数となるときの ${X} の値を求めなさい。`, F_(x), { idea: '互除法を逆にたどるか、x = 1，2，… と順に入れて (1 − ' + a + 'x) が ' + b + ' の倍数になるものをさがす。', hint: `${a}${X} を ${b} でわった余りが 1 になる ${X} をさがそう。`,
      steps: [`${a} × ${x} = ${a * x} = ${b} × ${(a * x - 1) / b} + 1`, `${X} = ${x}，<i>y</i> = ${nstr((1 - a * x) / b)}`], verify: v => { const n = v.toNumber(); if (n < 1 || (1 - a * n) % b !== 0) return false; for (let t = 1; t < n; t++) if ((1 - a * t) % b === 0) return false; return true; } });
  });

const SUB = n => `<sub>(${n})</sub>`;
gen('T3L-5-7',
  () => {   // n 進法 → 10進法
    const base = pick([2, 2, 3, 5, 4]), len = base === 2 ? ri(4, 7) : ri(3, 4); let s = String(ri(1, base - 1)); for (let i = 1; i < len; i++) s += ri(0, base - 1);
    const N = parseInt(s, base);
    return qNum(`${s}${SUB(base)} を10進法で表しなさい。`, F_(N), { idea: `${base} 進法では、右から 1 の位、${base} の位、${base}<sup>2</sup> の位、…。`, hint: `各けたの数 × ${base} の何乗かを計算してたそう。`,
      steps: [s.split('').map((d, i) => `${d}×${sup(base, len - 1 - i)}`).join(' + ') + ` = ${N}`], verify: v => v.eq(F_([...s].reduce((acc, d) => acc * base + Number(d), 0))) });
  },
  () => {   // 10進法 → n 進法
    const base = pick([2, 2, 3, 5]), N = base === 2 ? ri(9, 31) : ri(10, 120), s = N.toString(base);
    const divs = []; let x = N; while (x) { divs.push(`${x} ÷ ${base} = ${Math.floor(x / base)} 余り ${x % base}`); x = Math.floor(x / base); }
    return qNum(`10進法の ${N} を ${base} 進法で表しなさい。（数字だけ入力）`, F_(Number(s)), { post: SUB(base), idea: `${base} でわっていき、余りを下から順に並べる。`, hint: `${N} ÷ ${base} の余りから始めよう。`,
      steps: [...divs, `余りを下から読んで ${s}${SUB(base)}`], verify: v => { const t = String(v.toNumber()); return /^\d+$/.test(t) && [...t].every(d => Number(d) < base) && parseInt(t, base) === N; } });
  },
  () => {   // 2進法のたし算
    const a = ri(3, 16), b = ri(3, 15), sa = a.toString(2), sb = b.toString(2), s = (a + b).toString(2);
    return qNum(`2進法で計算しなさい。答えも2進法で表しなさい。（数字だけ入力）<br>${sa}${SUB(2)} + ${sb}${SUB(2)}`, F_(Number(s)), { post: SUB(2), idea: '2進法では 1 + 1 = 10 で、くり上がる。10進法になおして計算してから2進法にもどしてもよい。', hint: `10進法になおすと ${a} + ${b}。`,
      steps: [`${sa}${SUB(2)} = ${a}，${sb}${SUB(2)} = ${b}`, `${a} + ${b} = ${a + b} = ${s}${SUB(2)}`], verify: v => { const t = String(v.toNumber()); return /^[01]+$/.test(t) && parseInt(t, 2) === parseInt(sa, 2) + parseInt(sb, 2); } });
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
  version: '2.2.0',
  Fr, P, gcd, parseAnswer, valHTML, fracHTML, fh,
  genProblem, UNITS, UNIT_GENS,
  SEC, OUT, genSection, checkSet, judgeAnswer,
  hasSection: id => !!SEC[id], isOut: id => !!OUT[id],
};
root.MathEngine = MathEngine;
if (typeof module !== 'undefined' && module.exports) module.exports = MathEngine;
})(typeof window !== 'undefined' ? window : globalThis);
