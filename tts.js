/* =========================================================================
 * tts.js — 英語の読み上げ（Study Hub 共通部品）
 *   v1.0.0 (2026-12-10) はじめての版。
 *
 * ・ブラウザに入っている読み上げ機能（Web Speech API の speechSynthesis）だけを使う。
 *   外部のライブラリ・ネット通信は使わない。声は端末（Chromebook / iPhone / PC）に入っているもの。
 * ・設定はこの端末だけ：localStorage「tsubasa-common:v1:tts」= { v:1, on, rate, voice }
 *     on    … true なら、英語が出たときに自動で読み上げる（初期 true）。
 *             false でも 🔊 ボタンを押したときは読む（押したのは本人なので）。
 *     rate  … 速さ（0.6〜1.15、初期 0.9）。はじめて使う端末では、土台トレーナーの
 *             古い設定（dokugaku-eigo:v1:settings の ttsRate）があれば、その速さを引きつぐ。
 *     voice … 声の名前（空ならおまかせ：オフラインで使える英語の声を優先）。
 *   同期（sync.js）では送らない。端末ごとに声も音量の事情もちがうため。
 * ・このファイルが無い・読み上げに対応していないブラウザでも、各アプリは今までどおり動く。
 *
 * 使い方（アプリ側）：
 *   TsubasaTTS.say(text)            … 今すぐ読む（ON/OFF に関係なく。🔊 ボタン用）
 *   TsubasaTTS.auto(key, text)      … ON のときだけ読む。同じ key では2回読まない（画面の描き直し対策）
 *   TsubasaTTS.button(text|fn, title) … 🔊 ボタン（DOM）を返す。読めない端末では null
 *   TsubasaTTS.player(items, label) … 「▶ 本文を聞く」ボタン。items = [{ text, el }] を順に読み、el に印をつける
 *   TsubasaTTS.mountToggle()        … 画面の左下に「🔊 自動読み上げ ON/OFF」の小さなボタンを出す
 *   TsubasaTTS.renderSettings(box)  … 設定（ON/OFF・速さ・声・ためしに聞く）を box の中に描く
 *   TsubasaTTS.isEnglish(text) / englishOf(text) … 英語の問題かどうか／英語の部分だけ取り出す
 * ========================================================================= */
(function () {
  'use strict';
  if (window.TsubasaTTS) return;
  var VERSION = '1.0.0';
  var KEY = 'tsubasa-common:v1:tts';
  var OLD_DODAI = 'dokugaku-eigo:v1:settings';
  var RATES = [[0.6, 'ゆっくり'], [0.75, 'やや遅い'], [0.9, 'ふつう'], [1, '速い'], [1.15, 'とても速い']];
  var synth = null;
  try {
    if ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined') synth = window.speechSynthesis;
  } catch (e) { synth = null; }

  // ---------------- 設定 ----------------
  function rateOk(r) { for (var i = 0; i < RATES.length; i++) if (RATES[i][0] === r) return true; return false; }
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function load() {
    var d = { v: 1, on: true, rate: 0.9, voice: '' };
    var raw = readJSON(KEY);
    if (!raw || typeof raw !== 'object') {
      // はじめての端末：土台トレーナーの古い速さを引きつぐ（古い設定は消さない）
      var old = readJSON(OLD_DODAI);
      if (old && rateOk(old.ttsRate)) d.rate = old.ttsRate;
      return d;
    }
    if (typeof raw.on === 'boolean') d.on = raw.on;
    if (rateOk(raw.rate)) d.rate = raw.rate;
    if (typeof raw.voice === 'string') d.voice = raw.voice.slice(0, 200);
    return d;
  }
  var conf = load();
  var listeners = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(conf)); } catch (e) { /* 保存できなくても読み上げは使える */ } notify(); }
  function notify() { for (var i = 0; i < listeners.length; i++) { try { listeners[i](conf); } catch (e) { /* なし */ } } refreshUI(); }
  window.addEventListener('storage', function (ev) { if (ev.key === KEY) { conf = load(); notify(); } });

  // ---------------- 声 ----------------
  var voices = [];
  function refreshVoices() {
    if (!synth) return;
    try { voices = (synth.getVoices() || []).filter(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); }); } catch (e) { voices = []; }
  }
  if (synth) {
    refreshVoices();
    try { synth.addEventListener('voiceschanged', function () { refreshVoices(); refreshUI(); }); }
    catch (e) { try { synth.onvoiceschanged = function () { refreshVoices(); refreshUI(); }; } catch (e2) { /* なし */ } }
  }
  function voiceScore(v) {
    var s = 0;
    if (v.localService) s += 8;                       // オフラインで鳴る声を優先
    if (/^en[-_]US/i.test(v.lang)) s += 3; else if (/^en[-_]GB/i.test(v.lang)) s += 2; else s += 1;
    if (/espeak/i.test(v.name)) s -= 6;               // 機械的な声は最後
    if (/natural|enhanced|premium|samantha|chrome ?os/i.test(v.name)) s += 1;
    return s;
  }
  function sortedVoices() { return voices.slice().sort(function (a, b) { return voiceScore(b) - voiceScore(a); }); }
  function pickVoice() {
    if (!voices.length) refreshVoices();
    if (conf.voice) { for (var i = 0; i < voices.length; i++) if (voices[i].name === conf.voice) return voices[i]; }
    return sortedVoices()[0] || null;
  }

  // ---------------- 文字の下ごしらえ ----------------
  var CJK = /[　-〿぀-ヿ㐀-鿿＀-･]/;
  function clean(t) {
    return String(t == null ? '' : t)
      .replace(/\[\[([^\]|]*)(\|[^\]]*)?\]\]/g, '$1')   // 穴埋めの [[答え|別解]] → 答え
      .replace(/\*\*/g, '')
      .replace(/[~〜]/g, ' ')
      .replace(/\s*[／\/]\s*/g, ' ')                     // スラッシュの区切り
      .replace(/_{2,}|（\s*）|\(\s*\)/g, ', ')           // 空欄
      .replace(/\b(sb|sth)\b/g, function (m) { return m === 'sb' ? 'someone' : 'something'; })
      .replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
      .replace(/\s+/g, ' ').trim();
  }
  function counts(t) {
    var s = String(t || ''), L = (s.match(/[A-Za-z]/g) || []).length, J = 0;
    for (var i = 0; i < s.length; i++) if (CJK.test(s[i])) J++;
    return { L: L, J: J };
  }
  /** 英語の問題・文か（英字が6字以上あり、日本語の字より多い） */
  function isEnglish(t) { var c = counts(t); return c.L >= 6 && c.L >= c.J; }
  /** 日本語の部分を外して、英語の部分だけにする */
  function englishOf(t) {
    var s = clean(t);
    if (!CJK.test(s)) return s;
    var parts = s.split(/[　-〿぀-ヿ㐀-鿿＀-･]+/);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].replace(/^[\s,.;:!?()\-"']+|[\s,;:(\-]+$/g, '').trim();
      if ((p.match(/[A-Za-z]/g) || []).length >= 2) out.push(p);
    }
    return out.join('. ');
  }
  /** 長い文章を1文ずつに（Chrome のネット音声は長いと途中で止まることがあるため） */
  function sentences(t) {
    var s = clean(t);
    if (!s) return [];
    // a.m. / Mr. などの点では切らない（いったん別の字にしておき、あとで戻す）
    s = s.replace(/\b([ap])\.m\./gi, '$1\u2024m\u2024').replace(/\b(Mr|Mrs|Ms|Dr|St|e\.g|i\.e|etc|vs)\./g, function (m, a) { return a.replace(/\./g, '\u2024') + '\u2024'; })
      .replace(/(\d)\.(\d)/g, '$1\u2024$2');
    var list = s.match(/[^.!?]+(?:[.!?]+["')\]]*|$)\s*/g) || [s];
    var out = [], buf = '';
    for (var i = 0; i < list.length; i++) {
      var x = list[i].trim(); if (!x) continue;
      // Mr. / a.m. などで切れすぎないように、短すぎるかけらは次とつなぐ
      if ((buf + ' ' + x).trim().length < 4) { buf = (buf + ' ' + x).trim(); continue; }
      out.push((buf + ' ' + x).trim()); buf = '';
    }
    if (buf) out.push(buf);
    // それでも長いもの（200字超）は , で分ける
    var res = [];
    for (var j = 0; j < out.length; j++) {
      if (out[j].length <= 200) { res.push(out[j]); continue; }
      var cut = out[j].split(/,\s+/), cur = '';
      for (var k = 0; k < cut.length; k++) { if ((cur + ', ' + cut[k]).length > 200 && cur) { res.push(cur); cur = cut[k]; } else cur = cur ? cur + ', ' + cut[k] : cut[k]; }
      if (cur) res.push(cur);
    }
    return res.map(function (x) { return x.replace(/\u2024/g, '.'); });
  }

  // ---------------- 読む ----------------
  var gen = 0, current = null, lastAutoKey = '';
  function stop() {
    gen++;
    var c = current; current = null;
    if (c && c.onstop) { try { c.onstop(); } catch (e) { /* なし */ } }
    if (synth) { try { synth.cancel(); } catch (e) { /* なし */ } }
  }
  /**
   * items: 文字 または 文字の配列。opts: { onpart(i), onend(), onstop(), english(true=日本語を外す) }
   * 戻り値: 読みはじめたら true
   */
  function speak(items, opts) {
    opts = opts || {};
    if (!synth) return false;
    var arr = Array.isArray(items) ? items : [items];
    var parts = [];   // { t, i: 元の何番目か }
    for (var i = 0; i < arr.length; i++) {
      var raw = arr[i];
      var t = opts.english === false ? clean(raw) : englishOf(raw);
      var ss = sentences(t);
      for (var j = 0; j < ss.length; j++) parts.push({ t: ss[j], i: i });
    }
    if (!parts.length) return false;
    stop();
    var my = ++gen;
    current = { onstop: opts.onstop || null };
    var v = pickVoice(), n = 0, lastI = -1;
    var next = function () {
      if (my !== gen) return;
      if (n >= parts.length) { current = null; if (opts.onend) { try { opts.onend(); } catch (e) { /* なし */ } } return; }
      var p = parts[n];
      if (p.i !== lastI) { lastI = p.i; if (opts.onpart) { try { opts.onpart(p.i); } catch (e) { /* なし */ } } }
      var u;
      try { u = new window.SpeechSynthesisUtterance(p.t); } catch (e) { return; }
      u.lang = v ? v.lang : 'en-US';
      if (v) u.voice = v;
      u.rate = conf.rate || 0.9;
      var done = false;
      var go = function () { if (done) return; done = true; if (my !== gen) return; n++; next(); };
      u.onend = go; u.onerror = go;
      try { if (synth.paused) synth.resume(); synth.speak(u); } catch (e) { go(); }
    };
    next();   // iPhone は「押した流れ」の中で speak しないと鳴らないので、すぐに読む
    return true;
  }
  function say(text, opts) { return speak(text, opts); }
  function auto(key, text, opts) {
    if (!conf.on || !synth) return false;
    if (key && key === lastAutoKey) return false;
    lastAutoKey = key || '';
    return speak(text, opts);
  }
  function resetAuto() { lastAutoKey = ''; }

  // ページを離れる・隠れるときは止める
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  window.addEventListener('pagehide', function () { stop(); });

  // ---------------- 見た目 ----------------
  var CSS = [
    '.tts-btn{border:1px solid #c7d2fe;background:#eef2ff;color:#3730a3;border-radius:999px;padding:1px 9px;font-size:0.95rem;line-height:1.5;cursor:pointer;vertical-align:middle;margin-left:6px}',
    '.tts-btn:hover{background:#e0e7ff}',
    '.tts-play{border:1px solid #a5b4fc;background:#eef2ff;color:#312e81;border-radius:10px;padding:6px 12px;font-weight:700;cursor:pointer;font-size:0.95rem}',
    '.tts-play.on{background:#4338ca;color:#fff;border-color:#4338ca}',
    '.tts-now{background:rgba(250,204,21,0.28)!important;border-radius:4px;transition:background .2s}',
    '#tts-fab{position:fixed;left:10px;bottom:10px;z-index:9000;display:flex;gap:4px;align-items:center;font-family:inherit}',
    '#tts-fab button{border:1px solid rgba(148,163,184,.6);background:rgba(15,23,42,.88);color:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)}',
    '#tts-fab button.off{background:rgba(71,85,105,.88);color:#e2e8f0}',
    '#tts-fab .tts-gear{padding:6px 9px}',
    '#tts-pop{position:fixed;left:10px;bottom:52px;z-index:9001;width:min(330px,calc(100vw - 20px));background:#fff;color:#1e293b;border:1px solid #cbd5e1;border-radius:14px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:14px}',
    '.tts-set h4{margin:0 0 8px;font-size:15px}',
    '.tts-set label{display:flex;align-items:center;gap:8px;margin:6px 0;cursor:pointer}',
    '.tts-set select{max-width:100%;font-size:13px;padding:3px 4px}',
    '.tts-set .tts-note{font-size:12px;color:#64748b;margin:6px 0 0;line-height:1.5}',
    '.tts-set .tts-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0}',
    '.tts-set button{border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:4px 10px;cursor:pointer}',
    '.tts-dark{color:#e2e8f0}.tts-dark .tts-note{color:#94a3b8}.tts-dark select{color:#0f172a}.tts-dark button{color:#0f172a}'
  ].join('\n');
  function ensureCSS() {
    if (document.getElementById('tts-style')) return;
    var st = document.createElement('style'); st.id = 'tts-style'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k) || attrs[k] == null || attrs[k] === false) continue;
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k] === true ? '' : String(attrs[k]));
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  /** 🔊 ボタン（押すと、ON/OFF に関係なく読む） */
  function button(text, title) {
    if (!synth) return null;
    ensureCSS();
    var t = title || '英語を読み上げる';
    return el('button', { type: 'button', class: 'tts-btn', title: t, 'aria-label': t, onclick: function (ev) {
      ev.stopPropagation(); ev.preventDefault();
      var s = typeof text === 'function' ? text() : text;
      say(s);
    } }, ['🔊']);
  }

  /** 「▶ 本文を聞く」：items = [{ text, el }]（el は読んでいる間に黄色い印） */
  function player(items, label) {
    if (!synth) return null;
    ensureCSS();
    var lab = label || '▶ 本文を聞く';
    var b = el('button', { type: 'button', class: 'tts-play' }, [lab]);
    var playing = false, marked = null;
    var unmark = function () { if (marked) { marked.classList.remove('tts-now'); marked = null; } };
    var reset = function () { playing = false; unmark(); b.textContent = lab; b.classList.remove('on'); };
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (playing) { stop(); reset(); return; }
      var list = (typeof items === 'function' ? items() : items) || [];
      var ok = say(list.map(function (x) { return x.text; }), {
        onpart: function (i) { unmark(); var e = list[i] && list[i].el; if (e && e.classList) { e.classList.add('tts-now'); marked = e; try { e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (er) { /* なし */ } } },
        onend: reset, onstop: reset
      });
      if (ok) { playing = true; b.textContent = '■ 止める'; b.classList.add('on'); }
    });
    return b;
  }

  // ---------------- 設定の画面 ----------------
  var boxes = [];
  function voiceLabel(v) { return v.name + '（' + v.lang + '）' + (v.localService ? '・オフライン可' : '・ネットが必要'); }
  function renderSettings(box, opt) {
    if (!box) return;
    ensureCSS();
    opt = opt || {};
    if (boxes.indexOf(box) < 0) boxes.push(box);
    box.textContent = '';
    var wrap = el('div', { class: 'tts-set' + (opt.dark ? ' tts-dark' : '') });
    wrap.appendChild(el('h4', { text: '🔊 英語の読み上げ（この端末）' }));
    if (!synth) {
      wrap.appendChild(el('p', { class: 'tts-note', text: 'このブラウザは読み上げに対応していません。Chrome か Safari で開くと使えます。' }));
      box.appendChild(wrap); return;
    }
    var cb = el('input', { type: 'checkbox', style: 'width:20px;height:20px' });
    cb.checked = conf.on;
    cb.addEventListener('change', function () { setOn(cb.checked); });
    wrap.appendChild(el('label', null, [cb, '英語が出たら、自動で読み上げる']));
    var rs = el('select', { 'aria-label': '読み上げの速さ' });
    RATES.forEach(function (r) { var o = el('option', { value: String(r[0]) }, [r[1]]); if (r[0] === conf.rate) o.selected = true; rs.appendChild(o); });
    rs.addEventListener('change', function () { setRate(Number(rs.value)); });
    wrap.appendChild(el('div', { class: 'tts-row' }, ['速さ', rs]));
    var vs = el('select', { 'aria-label': '声' });
    var list = sortedVoices();
    var o0 = el('option', { value: '' }, ['おまかせ（オフラインで使える声を優先）']); vs.appendChild(o0);
    list.forEach(function (v) { var o = el('option', { value: v.name }, [voiceLabel(v)]); if (v.name === conf.voice) o.selected = true; vs.appendChild(o); });
    if (!conf.voice) o0.selected = true;
    vs.addEventListener('change', function () { conf.voice = vs.value; save(); say('Hello. Let\'s read English together.'); });
    wrap.appendChild(el('div', { class: 'tts-row' }, ['声', vs]));
    wrap.appendChild(el('div', { class: 'tts-row' }, [
      el('button', { type: 'button', onclick: function () { say('Hello. This is a test. I am a student.'); } }, ['▶ ためしに聞く']),
      el('button', { type: 'button', onclick: function () { stop(); } }, ['■ 止める'])]));
    var pv = pickVoice();
    var msg;
    if (!list.length) msg = '英語の声がまだ見つかりません（読みこみ中のこともあります）。鳴らないときは、端末の設定で「テキスト読み上げ」の英語（アメリカ）の声を追加してください。';
    else if (pv && !pv.localService) msg = 'いまの声はネットが必要な声です。オフラインでも鳴らすには「・オフライン可」の声を選んでください（無ければ端末の設定で英語の声を追加）。';
    else msg = 'いまの声：' + (pv ? pv.name : '') + '。オフラインでも鳴ります。';
    wrap.appendChild(el('p', { class: 'tts-note', text: msg }));
    wrap.appendChild(el('p', { class: 'tts-note', text: '自動をオフにしても、🔊 ボタンを押せば読みます。この設定は、この端末の英語アプリ（土台・長文・穴埋め）すべてに効きます。' }));
    box.appendChild(wrap);
  }

  // ---------------- 左下の ON/OFF ----------------
  var fab = null, pop = null;
  function mountToggle() {
    if (!synth || fab || !document.body) return;
    ensureCSS();
    var main = el('button', { type: 'button', id: 'tts-fab-main', title: '英語の自動読み上げを ON/OFF', onclick: function () { setOn(!conf.on); } });
    var gear = el('button', { type: 'button', class: 'tts-gear', title: '読み上げの速さ・声', 'aria-label': '読み上げの設定', onclick: function (ev) { ev.stopPropagation(); togglePop(); } }, ['⚙']);
    fab = el('div', { id: 'tts-fab' }, [main, gear]);
    document.body.appendChild(fab);
    document.addEventListener('click', function (ev) { if (pop && !pop.contains(ev.target) && !fab.contains(ev.target)) closePop(); });
    refreshUI();
  }
  function togglePop() {
    if (pop) { closePop(); return; }
    pop = el('div', { id: 'tts-pop' });
    document.body.appendChild(pop);
    renderSettings(pop);
  }
  function closePop() { if (pop) { var i = boxes.indexOf(pop); if (i >= 0) boxes.splice(i, 1); pop.remove(); pop = null; } }
  function refreshUI() {
    var m = document.getElementById('tts-fab-main');
    if (m) { m.textContent = conf.on ? '🔊 読み上げ ON' : '🔇 読み上げ OFF'; m.classList.toggle('off', !conf.on); m.setAttribute('aria-pressed', conf.on ? 'true' : 'false'); }
    boxes = boxes.filter(function (b) { return b && b.isConnected; });
    boxes.forEach(function (b) {
      var cb = b.querySelector('input[type=checkbox]'); if (cb) cb.checked = conf.on;
      var rs = b.querySelector('select[aria-label="読み上げの速さ"]'); if (rs) rs.value = String(conf.rate);
      var vs = b.querySelector('select[aria-label="声"]'); if (vs && vs.options.length !== sortedVoices().length + 1) renderSettings(b, { dark: b.firstChild && /tts-dark/.test(b.firstChild.className) });
    });
  }

  function setOn(v) { conf.on = !!v; if (!conf.on) stop(); save(); }
  function setRate(r) { if (rateOk(r)) { conf.rate = r; save(); } }

  window.TsubasaTTS = {
    version: VERSION, KEY: KEY, RATES: RATES,
    available: function () { return !!synth; },
    isOn: function () { return !!conf.on; },
    setOn: setOn,
    rate: function () { return conf.rate; },
    setRate: setRate,
    voices: function () { return sortedVoices(); },
    currentVoice: pickVoice,
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    say: say, auto: auto, resetAuto: resetAuto, stop: stop,
    button: button, player: player,
    renderSettings: renderSettings, mountToggle: mountToggle,
    isEnglish: isEnglish, englishOf: englishOf, clean: clean, sentences: sentences
  };
  // アプリの画面ができたら左下のボタンを出す（data-tts-toggle="off" の script では出さない）
  var me = document.currentScript;
  var wantFab = !(me && me.getAttribute('data-tts-toggle') === 'off');
  if (wantFab) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountToggle);
    else mountToggle();
  }
})();
