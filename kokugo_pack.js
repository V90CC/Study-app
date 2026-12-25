// =========================================================================
// kokugo_pack.js v1.1.0（2026-12-25 助動詞の活用表をスマホの幅に収める・ひらがなを漢字に）（1.0.0 2026-12-16）— 国語トレーナーの教材パック
//   古文（feature 'kobun'）：動詞の活用（活用表から毎回作る）・助動詞（接続・意味・活用・識別）
//   漢文（feature 'kanbun'）：返り点の読む順（毎回ちがう並びをコードで作る）・再読文字・句法
//  あとの段階で、古典単語（'kotan'）・現代文の漢字と口語文法（'gendai'）・読解と訳の採点（'yomitoku'）を足す。
//  例文はこのファイルのために作った短い文（教科書の文ではない）。
// =========================================================================
(function () {
  'use strict';
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** 正解1つ＋まちがい（重ならないように）で4択 */
  function choice4(ans, wrongs, n) {
    const ws = shuffle([...new Set(wrongs)].filter(w => w !== ans)).slice(0, (n || 4) - 1);
    const cs = shuffle([ans, ...ws]);
    return { choices: cs, ans: cs.indexOf(ans) };
  }

  // ================================================================ 古文：動詞
  const FORMS = ['未然形', '連用形', '終止形', '連体形', '已然形', '命令形'];
  const ROW = { カ: 'かきくけこ', ガ: 'がぎぐげご', サ: 'さしすせそ', ザ: 'ざじずぜぞ', タ: 'たちつてと', ダ: 'だぢづでど', ナ: 'なにぬねの', ハ: 'はひふへほ', バ: 'ばびぶべぼ', マ: 'まみむめも', ヤ: 'やいゆえよ', ラ: 'らりるれろ', ワ: 'わゐうゑを', ア: 'あいうえお' };
  const TYPE = {
    yodan: { name: '四段活用', end: ['a', 'i', 'u', 'u', 'e', 'e'] },
    kami1: { name: '上一段活用', end: ['i', 'i', 'iる', 'iる', 'iれ', 'iよ'] },
    kami2: { name: '上二段活用', end: ['i', 'i', 'u', 'uる', 'uれ', 'iよ'] },
    shimo1: { name: '下一段活用', end: ['e', 'e', 'eる', 'eる', 'eれ', 'eよ'] },
    shimo2: { name: '下二段活用', end: ['e', 'e', 'u', 'uる', 'uれ', 'eよ'] },
    ka: { name: 'カ行変格活用', fixed: ['こ', 'き', 'く', 'くる', 'くれ', 'こ'] },
    sa: { name: 'サ行変格活用', fixed: ['せ', 'し', 'す', 'する', 'すれ', 'せよ'] },
    na: { name: 'ナ行変格活用', end: ['a', 'i', 'u', 'uる', 'uれ', 'e'] },
    ra: { name: 'ラ行変格活用', end: ['a', 'i', 'i', 'u', 'e', 'e'] }
  };
  const V = 'aiueo';
  // k：漢字で書く部分、r：その読み（語幹）。r が '' の語（見る・得・来 など）は、漢字が最初の1音をあらわす
  const VERBS = [
    ['書', 'か', 'yodan', 'カ'], ['咲', 'さ', 'yodan', 'カ'], ['聞', 'き', 'yodan', 'カ'], ['行', 'ゆ', 'yodan', 'カ'], ['言', 'い', 'yodan', 'ハ'], ['思', 'おも', 'yodan', 'ハ'],
    ['会', 'あ', 'yodan', 'ハ'], ['住', 'す', 'yodan', 'マ'], ['読', 'よ', 'yodan', 'マ'], ['待', 'ま', 'yodan', 'タ'], ['持', 'も', 'yodan', 'タ'], ['知', 'し', 'yodan', 'ラ'],
    ['取', 'と', 'yodan', 'ラ'], ['散', 'ち', 'yodan', 'ラ'], ['騒', 'さわ', 'yodan', 'ガ'], ['遊', 'あそ', 'yodan', 'バ'], ['呼', 'よ', 'yodan', 'バ'], ['出だ', 'いだ', 'yodan', 'サ'], ['隠', 'かく', 'yodan', 'サ'],
    ['見', '', 'kami1', 'マ'], ['着', '', 'kami1', 'カ'], ['似', '', 'kami1', 'ナ'], ['煮', '', 'kami1', 'ナ'], ['干', '', 'kami1', 'ハ'], ['射', '', 'kami1', 'ヤ'], ['鋳', '', 'kami1', 'ヤ'],
    ['居', '', 'kami1', 'ワ'], ['率', '', 'kami1', 'ワ'], ['用', 'もち', 'kami1', 'ワ'], ['試', 'こころ', 'kami1', 'マ'], ['顧', 'かへり', 'kami1', 'マ'],
    ['起', 'お', 'kami2', 'カ'], ['尽', 'つ', 'kami2', 'カ'], ['過', 'す', 'kami2', 'ガ'], ['落', 'お', 'kami2', 'タ'], ['恋', 'こ', 'kami2', 'ハ'], ['報', 'むく', 'kami2', 'ヤ'],
    ['老', 'お', 'kami2', 'ヤ'], ['悔', 'く', 'kami2', 'ヤ'], ['閉', 'と', 'kami2', 'ダ'], ['怖', 'お', 'kami2', 'ダ'],
    ['蹴', '', 'shimo1', 'カ'],
    ['受', 'う', 'shimo2', 'カ'], ['捨', 'す', 'shimo2', 'タ'], ['求', 'もと', 'shimo2', 'マ'], ['見', 'み', 'shimo2', 'ヤ', '見ゆ'], ['教', 'をし', 'shimo2', 'ハ'], ['植', 'う', 'shimo2', 'ワ'],
    ['得', '', 'shimo2', 'ア'], ['寝', '', 'shimo2', 'ナ'], ['経', '', 'shimo2', 'ハ'], ['答', 'こた', 'shimo2', 'ハ'], ['出', 'い', 'shimo2', 'ダ'], ['述', 'の', 'shimo2', 'バ'],
    ['流', 'なが', 'shimo2', 'ラ'], ['越', 'こ', 'shimo2', 'ヤ'], ['聞こ', 'きこ', 'shimo2', 'ヤ'],
    ['来', '', 'ka', 'カ'], ['', '', 'sa', 'サ'], ['おは', 'おは', 'sa', 'サ'],
    ['死', 'し', 'na', 'ナ'], ['往', 'い', 'na', 'ナ'],
    ['あ', 'あ', 'ra', 'ラ'], ['を', 'を', 'ra', 'ラ'], ['はべ', 'はべ', 'ra', 'ラ'], ['いまそか', 'いまそか', 'ra', 'ラ']
  ].map(([k, r, t, g]) => ({ k, r, t, g }));
  /** 6つの活用形の読み（ひらがな）。命令形のカ変は「こ・こよ」 */
  function conj(v) {
    const T = TYPE[v.t];
    if (T.fixed) return T.fixed.map(e => v.r + e);
    const row = ROW[v.g];
    return T.end.map(e => v.r + row[V.indexOf(e[0])] + e.slice(1));
  }
  /** 読みを、漢字まじりの書き方に */
  function kanjiForm(v, reading) {
    if (!v.k || v.t === 'ka') return reading;   // 「来」は読みが分からないので、ひらがなで出す
    if (v.r === '') return reading.length === 1 ? `${v.k}（${reading}）` : v.k + reading.slice(1);   // 得（う）・見（み）のように読みもそえる
    return v.k + reading.slice(v.r.length);
  }
  const dict = v => v.t === 'ka' ? '来（く）' : kanjiForm(v, conj(v)[2]);
  const vkey = v => 'v:' + dict(v) + ':' + v.t;
  const typeNames = Object.values(TYPE).map(t => t.name);
  const KIND_HINT = '「ず」をつけて、すぐ上の音を見る：ア段→四段、イ段→上二段、エ段→下二段。<br>上一段は「ひ・い・き・に・み・ゐ（干る・射る・鋳る・着る・似る・煮る・見る・居る・率る）」と「用ゐる・試みる・顧みる」。下一段は「蹴る」だけ。カ変「来」、サ変「す・おはす」、ナ変「死ぬ・往ぬ（去ぬ）」、ラ変「あり・をり・はべり・いまそかり」。';
  function qVerbKind(ctx) {
    const v = ctx.pickItem(VERBS, vkey);
    const c = choice4(TYPE[v.t].name, typeNames);
    const f = conj(v);
    return { kind: 'choice', stem: `動詞「<b class="kbun">${esc(dict(v))}</b>」の活用の種類は？`, ...c, key: vkey(v), hint: KIND_HINT,
      steps: [`「ず」をつけると「${esc(kanjiForm(v, f[0]))}ず」`, `活用：${f.map((x, i) => `${FORMS[i].slice(0, 2)} ${esc(kanjiForm(v, x))}`).join('・')}`, `→ ${v.g}行${TYPE[v.t].name}`], short: `「${dict(v)}」の活用の種類`, chk: { t: 'vkind', v: dict(v), type: v.t } };
  }
  function qVerbForm(ctx) {
    const v = ctx.pickItem(VERBS, vkey);
    const f = conj(v), i = int(0, 5);
    const ans = [f[i], kanjiForm(v, f[i])];
    if (/（/.test(ans[1])) ans.push(v.k);   // 「見（み）」は「見」だけでもOK
    if (v.t === 'ka' && i === 5) ans.push('こよ');
    return { kind: 'text', kana: true, stem: `「<b class="kbun">${esc(dict(v))}</b>」（${v.g}行${TYPE[v.t].name}）の<b>${FORMS[i]}</b>は？`, ans, placeholder: 'ひらがなでも、漢字まじりでもOK', key: vkey(v),
      hint: `${TYPE[v.t].name}の活用：${TYPE[v.t].fixed ? TYPE[v.t].fixed.join('・') : TYPE[v.t].end.map(e => e.replace(/[aiueo]/, m => ({ a: 'ア段', i: 'イ段', u: 'ウ段', e: 'エ段', o: 'オ段' }[m]))).join('・')}`,
      steps: [`活用表：${f.map((x, k) => `${FORMS[k].slice(0, 2)} ${esc(kanjiForm(v, x))}`).join('・')}`], short: `「${dict(v)}」の${FORMS[i]}`, chk: { t: 'vform', v: dict(v), type: v.t, form: i } };
  }
  function qVerbIdent(ctx) {
    for (let tries = 0; tries < 50; tries++) {
      const v = ctx.pickItem(VERBS, vkey), f = conj(v), i = int(0, 5);
      if (f.filter(x => x === f[i]).length !== 1) continue;   // ほかの形と同じ形なら出さない
      const c = choice4(FORMS[i], FORMS.filter((_, k) => f[k] !== f[i]));
      const shown = kanjiForm(v, f[i]);
      return { kind: 'choice', stem: `「${esc(dict(v))}」（${v.g}行${TYPE[v.t].name}）が「<b class="kbun">${esc(shown)}</b>」の形になっています。活用形は？`, ...c, key: vkey(v),
        hint: '活用表を「ず・たり・。・とき・ども・。」の順に言ってみる。', steps: [`活用表：${f.map((x, k) => `${FORMS[k].slice(0, 2)} ${esc(kanjiForm(v, x))}`).join('・')}`, `「${esc(shown)}」は${FORMS[i]}`], short: `「${shown}」の活用形`, chk: { t: 'vident', v: dict(v), type: v.t, form: i } };
    }
    return null;
  }

  // ================================================================ 古文：助動詞
  const S_MI = '未然形', S_RY = '連用形', S_SY = '終止形（ラ変型には連体形）', S_TAI = '体言・連体形';
  // 名前, 活用表（未然〜命令。[] は形がない）, 接続, 意味
  const AUX = [
    ['る', [['れ'], ['れ'], ['る'], ['るる'], ['るれ'], ['れよ']], S_MI, ['受身', '尊敬', '自発', '可能']],
    ['らる', [['られ'], ['られ'], ['らる'], ['らるる'], ['らるれ'], ['られよ']], S_MI, ['受身', '尊敬', '自発', '可能']],
    ['す', [['せ'], ['せ'], ['す'], ['する'], ['すれ'], ['せよ']], S_MI, ['使役', '尊敬']],
    ['さす', [['させ'], ['させ'], ['さす'], ['さする'], ['さすれ'], ['させよ']], S_MI, ['使役', '尊敬']],
    ['しむ', [['しめ'], ['しめ'], ['しむ'], ['しむる'], ['しむれ'], ['しめよ']], S_MI, ['使役', '尊敬']],
    ['ず', [['ず', 'ざら'], ['ず', 'ざり'], ['ず'], ['ぬ', 'ざる'], ['ね', 'ざれ'], ['ざれ']], S_MI, ['打消']],
    ['き', [['せ'], [], ['き'], ['し'], ['しか'], []], S_RY, ['過去']],
    ['けり', [['けら'], [], ['けり'], ['ける'], ['けれ'], []], S_RY, ['過去', '詠嘆']],
    ['つ', [['て'], ['て'], ['つ'], ['つる'], ['つれ'], ['てよ']], S_RY, ['完了', '強意']],
    ['ぬ', [['な'], ['に'], ['ぬ'], ['ぬる'], ['ぬれ'], ['ね']], S_RY, ['完了', '強意']],
    ['たり（完了）', [['たら'], ['たり'], ['たり'], ['たる'], ['たれ'], ['たれ']], S_RY, ['完了', '存続']],
    ['り', [['ら'], ['り'], ['り'], ['る'], ['れ'], ['れ']], 'サ変の未然形・四段の已然形', ['完了', '存続']],
    ['む', [['ま'], [], ['む'], ['む'], ['め'], []], S_MI, ['推量', '意志', '適当', '勧誘', '婉曲', '仮定']],
    ['むず', [[], [], ['むず'], ['むずる'], ['むずれ'], []], S_MI, ['推量', '意志', '適当', '勧誘', '婉曲', '仮定']],
    ['けむ', [[], [], ['けむ'], ['けむ'], ['けめ'], []], S_RY, ['過去推量', '過去の原因推量', '過去の伝聞・婉曲']],
    ['らむ', [[], [], ['らむ'], ['らむ'], ['らめ'], []], S_SY, ['現在推量', '現在の原因推量', '現在の伝聞・婉曲']],
    ['べし', [['べく', 'べから'], ['べく', 'べかり'], ['べし'], ['べき', 'べかる'], ['べけれ'], []], S_SY, ['推量', '意志', '可能', '当然', '命令', '適当']],
    ['まじ', [['まじく', 'まじから'], ['まじく', 'まじかり'], ['まじ'], ['まじき', 'まじかる'], ['まじけれ'], []], S_SY, ['打消推量', '打消意志', '不可能', '打消当然', '禁止', '不適当']],
    ['じ', [[], [], ['じ'], ['じ'], ['じ'], []], S_MI, ['打消推量', '打消意志']],
    ['まし', [['ましか', 'ませ'], [], ['まし'], ['まし'], ['ましか'], []], S_MI, ['反実仮想', 'ためらいの意志']],
    ['めり', [[], ['めり'], ['めり'], ['める'], ['めれ'], []], S_SY, ['推定', '婉曲']],
    ['なり（伝聞・推定）', [[], ['なり'], ['なり'], ['なる'], ['なれ'], []], S_SY, ['伝聞', '推定']],
    ['らし', [[], [], ['らし'], ['らし'], ['らし'], []], S_SY, ['推定']],
    ['なり（断定）', [['なら'], ['なり', 'に'], ['なり'], ['なる'], ['なれ'], ['なれ']], S_TAI, ['断定', '存在']],
    ['たり（断定）', [['たら'], ['たり', 'と'], ['たり'], ['たる'], ['たれ'], ['たれ']], '体言', ['断定']],
    ['ごとし', [['ごとく'], ['ごとく'], ['ごとし'], ['ごとき'], [], []], '連体形・助詞「が」「の」', ['比況', '例示']],
    ['まほし', [['まほしく', 'まほしから'], ['まほしく', 'まほしかり'], ['まほし'], ['まほしき', 'まほしかる'], ['まほしけれ'], []], S_MI, ['希望']],
    ['たし', [['たく', 'たから'], ['たく', 'たかり'], ['たし'], ['たき', 'たかる'], ['たけれ'], []], S_RY, ['希望']]
  ].map(([n, tbl, s, m]) => ({ n, tbl, s, m }));
  const akey = (a, what) => 'a:' + a.n + ':' + what;
  const SETS = [...new Set(AUX.map(a => a.s))];
  const MEANS = [...new Set(AUX.flatMap(a => a.m))];
  const cut = (n, x) => /^(まほし|まじ)/.test(n) && x.length > 3 ? x.replace(/^(まほし|まじ)/, '$1<wbr>') : x;
  const auxTable = a => `<table class="htable aux"><tr>${FORMS.map(f => `<th>${f.slice(0, 2)}</th>`).join('')}</tr><tr>${a.tbl.map(c => `<td>${c.length ? c.map(x => `<span class="af">${cut(a.n, x)}</span>`).join('') : '○'}</td>`).join('')}</tr></table>`;
  function qAuxSetsu(ctx) {
    const a = ctx.pickItem(AUX, x => akey(x, 's'));
    const c = choice4(a.s, SETS);
    return { kind: 'choice', stem: `助動詞「<b class="kbun">${esc(a.n.replace(/（.*）/, ''))}</b>」${/（/.test(a.n) ? `（${esc(a.n.match(/（(.*)）/)[1])}）` : ''}の接続（上にくる形）は？`, ...c, key: akey(a, 's'),
      hint: '未然形：る・らる・す・さす・しむ・ず・む・むず・じ・まし・まほし／連用形：き・けり・つ・ぬ・たり・けむ・たし／終止形：らむ・べし・まじ・めり・なり・らし／「り」はサ未四已（さみしい）。',
      steps: [`「${esc(a.n)}」→ ${esc(a.s)}`], short: `「${a.n}」の接続`, chk: { t: 'aset', n: a.n } };
  }
  function qAuxImi(ctx) {
    const a = ctx.pickItem(AUX, x => akey(x, 'm'));
    const right = pick(a.m);
    const c = choice4(right, MEANS.filter(m => !a.m.includes(m)));
    return { kind: 'choice', stem: `助動詞「<b class="kbun">${esc(a.n)}</b>」の意味として正しいものは？`, ...c, key: akey(a, 'm'),
      hint: `「${esc(a.n)}」の意味は ${a.m.length} つ。`, steps: [`「${esc(a.n)}」の意味：${a.m.map(esc).join('・')}`], short: `「${a.n}」の意味`, chk: { t: 'aimi', n: a.n, ans: right } };
  }
  function qAuxForm(ctx) {
    const a = ctx.pickItem(AUX, x => akey(x, 'f'));
    const cells = a.tbl.map((c, i) => [c, i]).filter(x => x[0].length);
    const [cell, i] = pick(cells);
    return { kind: 'text', kana: true, stem: `助動詞「<b class="kbun">${esc(a.n)}</b>」の<b>${FORMS[i]}</b>は？`, ans: cell, placeholder: 'ひらがなで', key: akey(a, 'f'),
      hint: `「${esc(a.n)}」は ${a.tbl[2].join('')} で言い切る形。表の形を思い出そう。`, steps: [`活用表`, auxTable(a), cell.length > 1 ? `${FORMS[i]}は ${cell.join('・')}（どれでも○）` : ''].filter(Boolean),
      short: `「${a.n}」の${FORMS[i]}`, chk: { t: 'aform', n: a.n, form: i } };
  }
  // 識別（この教材のために作った短い文）
  const SHIKI = [
    ['風吹き<b>ぬ</b>。', ['完了「ぬ」の終止形', '打消「ず」の連体形', 'ナ変動詞の一部'], 0, '上の「吹き」は連用形。連用形について文が終わる「ぬ」は完了。'],
    ['花咲か<b>ぬ</b>里', ['完了「ぬ」の終止形', '打消「ず」の連体形', 'ナ変動詞の一部'], 1, '上の「咲か」は未然形、下に体言「里」。未然形につく「ぬ」は打消「ず」の連体形。'],
    ['鳥死<b>ぬ</b>。', ['完了「ぬ」の終止形', '打消「ず」の連体形', 'ナ変動詞の一部'], 2, '「死ぬ」で一つの動詞（ナ変）。「ぬ」は活用語尾。'],
    ['春は来<b>に</b>けり。', ['完了「ぬ」の連用形', '断定「なり」の連用形', '格助詞', 'ナ変動詞の一部'], 0, '連用形「来（き）」について、下に「けり」。→ 完了「ぬ」の連用形。'],
    ['これは夢<b>に</b>あらず。', ['完了「ぬ」の連用形', '断定「なり」の連用形', '格助詞', 'ナ変動詞の一部'], 1, '体言「夢」について、下に「あらず」。「〜にあり」の「に」は断定「なり」の連用形。'],
    ['舟にて京<b>に</b>上る。', ['完了「ぬ」の連用形', '断定「なり」の連用形', '格助詞', 'ナ変動詞の一部'], 2, '「京に」＝場所・行き先を表す格助詞。'],
    ['人みな去<b>に</b>けり。', ['完了「ぬ」の連用形', '断定「なり」の連用形', '格助詞', 'ナ変動詞の一部'], 3, '「去ぬ（いぬ）」はナ変動詞。「去に」はその連用形で、「に」は活用語尾。'],
    ['遠くに笛の音す<b>なり</b>。', ['伝聞・推定の「なり」', '断定の「なり」', '形容動詞の活用語尾'], 0, '終止形「す」について、音が聞こえる場面。→ 伝聞・推定。'],
    ['これは笛<b>なり</b>。', ['伝聞・推定の「なり」', '断定の「なり」', '形容動詞の活用語尾'], 1, '体言「笛」について「〜である」。→ 断定。'],
    ['月の光さやか<b>なり</b>。', ['伝聞・推定の「なり」', '断定の「なり」', '形容動詞の活用語尾'], 2, '「さやかなり」で一つの形容動詞（はっきりしている）。'],
    ['人に笑は<b>る</b>。', ['受身', '尊敬', '自発', '可能'], 0, '「人に」と、〜される相手がいる。→ 受身。'],
    ['昔のことぞ思ひ出で<b>らるる</b>。', ['受身', '尊敬', '自発', '可能'], 2, '「思ひ出づ」は心の動き。自然と思い出される。→ 自発。'],
    ['帝、この文を御覧ぜ<b>らる</b>。', ['受身', '尊敬', '自発', '可能'], 1, '主語が帝で、上に尊敬語「御覧ず」。→ 尊敬。'],
    ['夜もすがら、え寝<b>られ</b>ず。', ['受身', '尊敬', '自発', '可能'], 3, '「え〜ず」と打消が続く。→ 可能（〜できない）。'],
    ['梅の花咲け<b>る</b>庭', ['完了・存続の「り」の連体形', '受身・尊敬などの「る」の終止形', '動詞の活用語尾'], 0, '上の「咲け」は四段の已然形（命令形）。サ未四已の「り」。下に「庭」なので連体形「る」。'],
    ['人の心を知<b>る</b>。', ['完了・存続の「り」の連体形', '受身・尊敬などの「る」の終止形', '動詞の活用語尾'], 2, '「知る」で一つの動詞（ラ行四段）。「る」は活用語尾。'],
    ['夢の中にて人に追は<b>る</b>。', ['完了・存続の「り」の連体形', '受身・尊敬などの「る」の終止形', '動詞の活用語尾'], 1, '上の「追は」は四段の未然形。未然形につく「る」は受身など（ここは「人に」で受身）。'],
    ['今ごろ都は雪降る<b>らむ</b>。', ['現在推量の「らむ」', '完了「り」の未然形＋推量「む」', '動詞の一部＋推量「む」'], 0, '終止形「降る」について、目の前にない今のことを推し量る。→ 現在推量。'],
    ['花咲け<b>らむ</b>。', ['現在推量の「らむ」', '完了「り」の未然形＋推量「む」', '動詞の一部＋推量「む」'], 1, '上の「咲け」は已然形（e段）。e段＋ら＋む ＝「り」の未然形「ら」＋「む」。']
  ];
  function qShiki(ctx) {
    const list = SHIKI.map((s, i) => ({ s, key: 'sk:' + i }));
    const it = ctx.pickItem(list, x => x.key);
    const [txt, cs, ans, why] = it.s;
    return { kind: 'choice', stem: `「<span class="kbun">${txt}</span>」の下線の部分は？`, choices: cs, ans, key: it.key, hint: 'まず「上の語の形（何形か）」と「下に続く語」を見る。', steps: [why], short: txt.replace(/<[^>]*>/g, ''), chk: { t: 'shiki', i: list.indexOf(it) } };
  }

  // ================================================================ 漢文：返り点
  const KAN = '学人山水花月風雨雪天地心手目口日年道国王民子父母友師書言行見聞知思来帰去入出登読問答生死楽遠近高春秋夜朝馬鳥魚竹石門家城江海'.split('');
  /** 返り点つきの並びを作る。level 1：レ・一二（三）、level 2：上下（中）まで */
  function makeKaeri(level) {
    let toks = [], order = [];
    const add = (marks, ord) => { const base = toks.length; marks.forEach(m => toks.push({ m })); ord.forEach(i => order.push(base + i)); };
    const plain = () => ({ marks: [''], ord: [0] });
    const re = k => ({ marks: [...Array(k - 1).fill('レ'), ''], ord: Array.from({ length: k }, (_, i) => k - 1 - i) });
    const simple = () => Math.random() < 0.6 ? plain() : re(int(2, 3));
    // 二（三）…一：間の語を先に読み、一 → 二 → 三
    function ichini(n) {
      const marks = [], ord = [];
      const nums = n === 3 ? ['三', '二', '一'] : ['二', '一'];
      const heads = [];
      nums.forEach((num, k) => {
        heads.push(marks.length); marks.push(num);
        if (k < nums.length - 1) { const cnt = int(1, 2); for (let c = 0; c < cnt; c++) { const it = simple(); const b = marks.length; it.marks.forEach(m => marks.push(m)); it.ord.forEach(i => ord.push(b + i)); } }
      });
      for (let k = heads.length - 1; k >= 0; k--) ord.push(heads[k]);
      return { marks, ord };
    }
    function jouge() {
      const marks = ['下'], ord = [];
      const inner = shuffle([ichini(Math.random() < 0.25 ? 3 : 2), ...(Math.random() < 0.5 ? [simple()] : [])]);
      inner.forEach(it => { const b = marks.length; it.marks.forEach(m => marks.push(m)); it.ord.forEach(i => ord.push(b + i)); });
      const up = marks.length; marks.push('上'); ord.push(up, 0);
      return { marks, ord };
    }
    const parts = [];
    if (level >= 2) parts.push(jouge()); else parts.push(Math.random() < 0.5 ? ichini(Math.random() < 0.3 ? 3 : 2) : re(int(2, 3)));
    if (Math.random() < 0.7) parts.push(simple());
    if (level === 1 && Math.random() < 0.5) parts.push(Math.random() < 0.5 ? ichini(2) : re(2));
    if (Math.random() < 0.6) parts.unshift(plain());
    parts.forEach(p => add(p.marks, p.ord));
    const chars = shuffle(KAN).slice(0, toks.length);
    toks.forEach((t, i) => { t.c = chars[i]; });
    return { toks, order };
  }
  const kline = toks => `<span class="kline">${toks.map(t => `<span class="kt">${t.c}${t.m ? `<sub>${t.m}</sub>` : ''}</span>`).join('')}</span>`;
  function qKaeri(level) {
    return ctx => {
      const { toks, order } = makeKaeri(level);
      return { kind: 'order', stem: `返り点にしたがって、読む順に漢字を押そう。<div class="kbox">${kline(toks)}</div>`, items: order.map(i => toks[i].c), joiner: ' → ', key: 'kr' + level + ':' + toks.map(t => t.m || '・').join(''),
        orderNote: '読む順に押す（並んだ字を押すと戻せる）', hint: 'レ点：下の1字を読んでから返る。一・二点：一のついた字を読んだら二へ返る（三へ）。上・下点：一二点を挟んで、上を読んだら下へ。',
        steps: [`読む順：${order.map(i => toks[i].c).join(' → ')}`, kline(toks.map((t, i) => ({ c: t.c, m: String(order.indexOf(i) + 1) })))],
        short: toks.map(t => t.c + (t.m || '')).join(''), chk: { t: 'kaeri', marks: toks.map(t => t.m), order } };
    };
  }

  // ================================================================ 漢文：再読文字・句法
  const SAIDOKU = [
    ['未', 'いまだ〜ず', 'まだ〜ない'], ['将', 'まさに〜んとす', '今にも〜しようとする'], ['且', 'まさに〜んとす', '今にも〜しようとする'], ['当', 'まさに〜べし', '当然〜すべきだ'],
    ['応', 'まさに〜べし', 'きっと〜だろう'], ['宜', 'よろしく〜べし', '〜するのがよい'], ['須', 'すべからく〜べし', 'ぜひ〜する必要がある'], ['猶', 'なほ〜ごとし', 'ちょうど〜のようだ'], ['盍', 'なんぞ〜ざる', 'どうして〜しないのか']
  ];
  function qSaidoku(what) {
    return ctx => {
      const list = SAIDOKU.map(s => ({ s, key: 'sd:' + s[0] + ':' + what }));
      const it = ctx.pickItem(list, x => x.key);
      const [c, yomi, imi] = it.s;
      const k = what === 'yomi' ? 1 : 2;
      const ch = choice4(it.s[k], SAIDOKU.filter(x => x[k] !== it.s[k] && x[0] !== c).map(x => x[k]));
      return { kind: 'choice', stem: `再読文字「<b class="kbun">${c}</b>」の${what === 'yomi' ? '読み方（書き下し）' : '意味'}は？`, ...ch, key: it.key,
        hint: '再読文字は2回読む字。1回目は副詞のように、2回目は助動詞・動詞として読む。', steps: [`${c}：${yomi}（${imi}）`], short: `再読文字「${c}」`, chk: { t: 'saidoku', c, what } };
    };
  }
  // 句法：形、読み、意味、なかま
  const KUHO = [
    ['不〜', '〜ず', '〜しない', '否定'], ['非〜', '〜にあらず', '〜ではない', '否定'], ['無〜', '〜なし', '〜がない', '否定'],
    ['無不〜', '〜ざるはなし', '〜しないものはない', '二重否定'], ['非不〜', '〜ざるにあらず', '〜しないのではない', '二重否定'],
    ['不常〜', 'つねには〜ず', 'いつも〜するとは限らない', '部分否定'], ['常不〜', 'つねに〜ず', 'いつも〜しない', '全部否定'],
    ['不復〜', 'また〜ず', '二度とは〜しない', '部分否定'], ['復不〜', 'また〜ず', '今度もまた〜しない', '全部否定'],
    ['何〜', 'なんぞ〜', 'どうして〜か', '疑問'], ['豈〜哉', 'あに〜んや', 'どうして〜だろうか、いや〜ない', '反語'], ['安〜乎', 'いづくんぞ〜んや', 'どうして〜だろうか、いや〜ない', '反語'],
    ['使ＡＢ', 'ＡをしてＢしむ', 'ＡにＢさせる', '使役'], ['令ＡＢ', 'ＡをしてＢしむ', 'ＡにＢさせる', '使役'],
    ['見〜', '〜る・〜らる', '〜される', '受身'], ['為Ａ所Ｂ', 'ＡのＢするところとなる', 'ＡにＢされる', '受身'],
    ['Ａ不如Ｂ', 'ＡはＢにしかず', 'ＡはＢに及ばない', '比較'], ['莫若〜', '〜にしくはなし', '〜にこしたことはない', '比較'],
    ['唯〜耳', 'ただ〜のみ', 'ただ〜だけだ', '限定'], ['Ａ且Ｂ、況Ｃ乎', 'Ａすらかつ Ｂ、いはんやＣをや', 'ＡでさえＢだ、ましてＣはなおさらだ', '抑揚'],
    ['願〜', 'ねがはくは〜', 'どうか〜させてください', '願望'], ['如〜', 'もし〜ば', 'もし〜ならば', '仮定'], ['雖〜', '〜といへども', '〜だとしても', '仮定・逆接'],
    ['勿〜', '〜なかれ', '〜するな', '禁止'], ['嗚呼', 'ああ', '（嘆き・感動）ああ', '詠嘆']
  ];
  function qKuho(what) {
    return ctx => {
      const list = KUHO.map(s => ({ s, key: 'kh:' + s[0] + ':' + what }));
      const it = ctx.pickItem(list, x => x.key);
      const [form, yomi, imi, kind] = it.s;
      const k = what === 'yomi' ? 1 : 2;
      const ch = choice4(it.s[k], KUHO.filter(x => x[k] !== it.s[k]).map(x => x[k]));
      return { kind: 'choice', stem: `句法「<b class="kbun">${esc(form)}</b>」の${what === 'yomi' ? '読み方（書き下し）' : '意味'}は？`, ...ch, key: it.key,
        hint: `仲間：${kind}`, steps: [`${esc(form)}：${esc(yomi)}（${esc(imi)}）［${kind}］`], short: `句法「${form}」`, chk: { t: 'kuho', form, what } };
    };
  }

  const T = (id, name, gen, note) => ({ id, name, gen, note });
  const groups = [
    { id: 'kobun', name: '古文', icon: '📜', feature: 'kobun', note: '動詞の活用・助動詞（接続・意味・活用・識別）',
      sections: [{ name: '動詞', topics: ['vkind', 'vform', 'vident'] }, { name: '助動詞', topics: ['aset', 'aimi', 'aform', 'shiki'] }],
      topics: [T('vkind', '動詞の活用の種類', qVerbKind, '「ず」をつけて見分ける'), T('vform', '動詞の活用形を書く', qVerbForm, `${VERBS.length}語・6つの形`), T('vident', '動詞の活用形を見分ける', qVerbIdent, '形から何形か'),
        T('aset', '助動詞の接続', qAuxSetsu, `${AUX.length}の助動詞`), T('aimi', '助動詞の意味', qAuxImi, 'る・らる・べし・む…'), T('aform', '助動詞の活用', qAuxForm, '活用表の形'), T('shiki', '紛らわしい語の識別', qShiki, 'ぬ・に・なり・る・らむ')] },
    { id: 'kanbun', name: '漢文', icon: '🏯', feature: 'kanbun', note: '返り点の読む順・再読文字・句法',
      sections: [{ name: '返り点', topics: ['kaeri1', 'kaeri2'] }, { name: '再読文字', topics: ['sdyomi', 'sdimi'] }, { name: '句法', topics: ['khimi', 'khyomi'] }],
      topics: [T('kaeri1', '返り点（レ点・一二点）', qKaeri(1), '読む順に並べる'), T('kaeri2', '返り点（上下点まで）', qKaeri(2), '一二点を挟む'),
        T('sdyomi', '再読文字の読み方', qSaidoku('yomi'), '未・将・当・応・宜・須・猶・盍'), T('sdimi', '再読文字の意味', qSaidoku('imi'), '2回読む字'),
        T('khimi', '句法の意味', qKuho('imi'), '否定・反語・使役・受身・比較…'), T('khyomi', '句法の読み方', qKuho('yomi'), '書き下し')] }
  ];
  window.KOKUGO_PACK = { version: '1.1.0', groups, VERBS, TYPE, conj, kanjiForm, AUX, SHIKI, makeKaeri, SAIDOKU, KUHO, FORMS };
})();
