// =========================================================================
// core.js — Study Hub 共通エンジン（旧名: 翼の学習アプリ）
// v1.4.1 (2026-12-09): ホームのロゴを画像に（catalog.logoImage があれば画像、なければ従来の logoText）
// =========================================================================
// 役割: 画面づくり・出題・採点・効果音・記録の保存／書き出し／読み込み。
// 中身（問題や要点）はレッスンごとのデータファイル（window.LESSON）が持ちます。
// 入口ページ（index.html）では、レッスンの代わりに目録 catalog.js（window.CATALOG）を
// 読み込むと、教科ごとのレッスン一覧（ホーム画面）を表示します。
// 使い方（HTML側）:
//   <link rel="stylesheet" href="core.css">
//   <script src="lesson_xxx.js"></script>   ← 先にデータ
//   <script src="core.js"></script>          ← 後にエンジン
//
// 版の履歴
//   v1.0.0 (2026-12-04) new_treasure_stage_1_4_fixed (2).html から切り出し。
//                        保存キーを「tsubasa-study:<レッスンID>:<項目>」に変更し、
//                        旧キーからの自動引き継ぎ・読み込み前の自動バックアップを追加。
//   v1.1.0 (2026-12-04) 入口ページ（index.html + catalog.js）のホーム画面を追加。
//                        各レッスンのヘッダーに「🏠 ホーム」ボタンを追加。
//                        保存データの形式・キーは変更なし（v1.0.0 の記録をそのまま使う）。
//   v1.2.0 (2026-12-07) ホームを「勉強の種類」ごとの一覧に（目録の kinds / kind。無ければ従来の
//                        subjects / subject）。「きょうの勉強」（穴埋め・土台・長文の合計）と
//                        「最近開いたもの」を追加。共有キー tsubasa-common:v1:recent を新しく使う。
//                        レッスンの記録（tsubasa-study:…）の形式・キーは変更なし。
//   v1.3.0 (2026-12-09) ホームに ⚙（この端末の設定）と、追加機能「📊 Log」（学習記録・月次レポート）を追加。
//                        追加機能は端末ごとのスイッチで初期はオフ。各アプリの記録は読むだけで、
//                        新しく書くのは共有キー tsubasa-common:v1:hub（設定・ひとことメモ・最後に書き出した日）だけ。
//                        レッスンの記録・ほかの共有キーの形式は変更なし。
//   v1.5.1 (2026-12-11) 「きょうの勉強」に数学（数学トレーナー.html の tsubasa-math:v1:history の日ごとの t・a）を足す。
//                        読むだけ。ほかの記録・キーの形式は変更なし（📊 Log の月次レポートにはまだ入れていない）。
//   v1.5.0 (2026-12-10) ホームの ⚙ に「🔊 英語の読み上げ」（tts.js を読みこむ。自動読み上げ ON/OFF・速さ・声。
//                        この端末だけの設定 tsubasa-common:v1:tts。tts.js が無くてもホームは今までどおり）。
//   v1.4.0 (2026-12-09) 端末どうしの同期（sync.js、Googleドライブ）。ホームが sync.js を読みこみ、
//                        ⚙ の中に「☁ 同期」を出す（初期はオフ）。穴埋めの学習時間は、この端末の分
//                        （studytime:anaume）とほかの端末の分（studytime:anaume-others）を足して見せる。
//                        レッスンの記録・ほかの共有キーの形式は変更なし。sync.js が無くてもホームは今までどおり。
//   v1.6.0 (2026-12-15) ⚙ に「🧪 新しい機能（使うものだけオン）」。社会・理科・国語の新しい機能を1つずつえらべる
//                        （共通キー tsubasa-common:v1:features。はじめはぜんぶオフ＝今までどおり。同期をオンにしていれば
//                        ほかの端末にも届く）。目録のレッスンに feature:"〜" があれば、その機能がオンのときだけ一覧に出す。
//                        「日をあけた復習」がオンなら、ホームに「📅 きょうの復習」（数学の節・穴埋めの問題の数）を出す（読むだけ）。
//   v1.7.0 (2026-12-15) 理科トレーナー（理科の計算問題。数は毎回コードで作る）を足す。⚙ の新しい機能に「🔬 理科の計算トレーナー」。目録の feature は配列でも書ける（どれか1つオンで出す）。きょうの勉強・きょうの復習に理科も入る。
//   v1.8.0 (2026-12-16) 国語トレーナー（古文の活用・助動詞、漢文の返り点・句法）を「新しい機能」に追加
//   v1.9.0 (2026-12-16) 社会トレーナー（時代順ならべかえ）を「新しい機能」に追加
//   v1.10.0 (2026-12-16) 国語トレーナーに古典単語315と現代文の漢字・口語文法を追加
//   v1.11.0 (2026-12-16) 段階6：国語「読解・訳（Claude で採点）」（yomitoku）を機能に追加
//   v1.12.0 (2026-12-16) 追加機能に「👪 おうちの人の画面」（parent.js を読みこむ。全教科の時間・答えた数・正答率・要復習を1枚で。
//                        息子用の同期の棚を読むだけで見ることもできる）。📊 Log の月次レポートに数学・理科・国語・社会を足す
//                        （書き出しJSONの days[日].sub。schema は 1 のまま。古いファイルも読める）。記録・キーの形式は変更なし。
//   v1.13.0 (2026-12-16) ⚙「新しい機能」に「⏱ きょうの10分」（today。はじめはオフ）。ホームの上に、期限が来た復習と
//                        まちがいから組んだ3〜4つのステップを出す（この端末だけのキー tsubasa-local:v1:today10。同期しない）。
//                        数学トレーナー・理科/国語/社会トレーナーは #t10=〜 で開くとすぐ始まり、終わると「きょうの10分にもどる」。
//   v1.14.0 (2026-12-16) ⚙「新しい機能」に「🗺 社会の地理」（chiri）と「🏛 社会の公民」（koumin）。どちらもはじめはオフ。
//                        社会トレーナー（shakai_more.js）にタブが増える。記録・キーの形式は変更なし（社会トレーナーのキーに入る）。
//   v1.15.0 (2026-12-16) ⚙「新しい機能」に「📚 社会の歴史用語」（yougo）。はじめはオフ。社会トレーナー（yougo_pack.js）にタブが増える。
//                        用語ごとの復習は社会トレーナーの items（key yg:用語）。記録・キーの形式は変更なし。
//   v1.16.0 (2026-12-20) ⚙「新しい機能」に「📖 流れで覚える」（nagare）。はじめはオフ。オンにすると、ホームに「流れで読む」が出て、
//                        社会トレーナー（日本史・世界史・地理・歴史総合）と理科トレーナー（理科の用語）にタブが増える。
//                        記録は各トレーナーのキーに入る（単元 nc:/nk:、語 n:）。ホームの数え方・記録の形式は変更なし。
//   v1.17.0 (2026-12-22) おうちの人の画面（parent.js 1.3.0）と同期（sync.js 1.10.0）を ?v= つきで読む（古いファイルがブラウザに残らないように）。
//                        記録・キーの形式は変更なし。
//   v1.25.0 (2026-12-26) 社会の「通説」の語を資料で確かめ、公共の浦和事件と三位一体の改革の年を直したのに合わせて、おうちの人の画面を ?v=1.5.6 で読む。
//                        記録・キーの形式は変更なし。
//   v1.24.0 (2026-12-26) 流れで覚えるに世界史探究の残りが増えたのに合わせて、おうちの人の画面を ?v=1.5.5 で読む。
//                        記録・キーの形式は変更なし。
//   v1.23.1 (2026-12-26) 公共と倫理の問題の正解の位置を散らし、公共の国民負担率を直したのに合わせて、おうちの人の画面を ?v=1.5.4 で読む。
//                        記録・キーの形式は変更なし。
//   v1.23.0 (2026-12-26) 流れで覚えるに「政治・経済」が増えたのに合わせて、⚙ の説明文を直し、おうちの人の画面を ?v=1.5.3 で読む。
//                        記録・キーの形式は変更なし。
//   v1.22.0 (2026-12-26) 流れで覚えるに「倫理」が増えたのに合わせて、⚙ の説明文を直し、おうちの人の画面を ?v=1.5.2 で読む。
//                        記録・キーの形式は変更なし。
//   v1.21.0 (2026-12-25) 流れで覚えるに「公共」（中学公民・高校公共）が増えたのに合わせて、⚙ の説明文を直し、おうちの人の画面を ?v=1.5.1 で読む。
//                        記録・キーの形式は変更なし。
//   v1.20.0 (2026-12-25) レッスンの画面（NEW TREASURE 文法総点検クエスト）を本物のブラウザで見て直した：答える前の「文法ポイント」の答えを伏せる、別の正しい答え（alt）、
//                        全角・文末のピリオド・日本語入力の Enter、次の問題へ進んだときの画面の位置、スマホの見出し・要点の窓。ホームとほかのアプリの動き、記録の形は変えていない。
//   v1.19.3 (2026-12-25) ホームと ⚙ の文のひらがなを漢字に（つぎの節・ぜんぶ・もどす など）。動き・記録・キーは変更なし。
//   v1.19.2 (2026-12-25) 同期（sync.js 1.13.1：( や [ ] の入った見出しの語を、前の版の端末が消さない）を ?v=1.13.1 で読む。記録・キーの形式は変更なし。
//   v1.19.1 (2026-12-25) 同期（sync.js 1.13.0：英単語の意味を2台で足しても消えない）を ?v=1.13.0 で読む。記録・キーの形式は変更なし。
//   v1.19.0 (2026-12-25) おうちの人の画面（parent.js 1.5.0：今日の時間を上に・全部の教科の進み具合・見る項目を選ぶ）と
//                        同期（sync.js 1.12.0：息子の記録の読み方だけ）を ?v= つきで読む。記録・キーの形式は変更なし。
//   v1.18.1 (2026-12-23) おうちの人の画面を parent.js?v=1.4.1 で読む（理科の教材の版だけ）。
//   v1.18.0 (2026-12-22) 同期（sync.js 1.11.0：学習を続けていても2分以内に送る）とおうちの人の画面（parent.js 1.4.0：自動で受け取り直す）を
//                        ?v= つきで読む。記録・キーの形式は変更なし。
//   v1.17.2 (2026-12-22) おうちの人の画面（parent.js 1.3.2：理科の高校の計算の名前）を ?v=1.3.2 で読む。
//   v1.17.1 (2026-12-22) おうちの人の画面（parent.js 1.3.1：理科に大分類）を ?v=1.3.1 で読む。
// =========================================================================

const CORE_VERSION = "1.25.0";
const APP_ID = "tsubasa-study";        // 保存キーの先頭に付くアプリ名
const SAVE_SCHEMA = 1;                 // 保存データの形式の版（変えるときは移行処理を書く）

const LESSON = window.LESSON || null;

// -------------------------------------------------------------------------
// 0. 色・テーマなどの共通設定（レッスン側で上書きできるもの）
// -------------------------------------------------------------------------
// ステージ色（core.css に含まれるクラスだけを使う）
const STAGE_COLOR_PRESETS = {
  rose: {
    tab: "bg-rose-600",
    badge: "bg-rose-500/20 text-rose-300 border border-rose-500/30",
    logo: "from-rose-500 to-amber-500 shadow-rose-500/20",
    diag: "bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400 text-white shadow-rose-500/20",
    tag: "text-rose-400"
  },
  lime: {
    tab: "bg-lime-600",
    badge: "bg-lime-500/20 text-lime-300 border border-lime-500/30",
    logo: "from-lime-500 to-emerald-600 shadow-lime-500/20",
    diag: "bg-gradient-to-r from-lime-500 to-emerald-500 hover:from-lime-400 hover:to-emerald-400 text-slate-950 shadow-lime-500/20",
    tag: "text-lime-400"
  },
  amber: {
    tab: "bg-amber-600",
    badge: "bg-amber-500/20 text-amber-300 border border-amber-500/30",
    logo: "from-amber-500 to-orange-600 shadow-amber-500/20",
    diag: "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/20",
    tag: "text-amber-400"
  },
  sky: {
    tab: "bg-sky-600",
    badge: "bg-sky-500/20 text-sky-300 border border-sky-500/30",
    logo: "from-sky-500 to-indigo-600 shadow-sky-500/20",
    diag: "bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white shadow-sky-500/20",
    tag: "text-sky-400"
  }
};

// 横断ガイドのタブ色とワープ演出の色
const GUIDE_COLOR_PRESETS = {
  amber:  { tab: "bg-amber-600 text-white shadow",  card: "border-amber-400 shadow-amber-500/30",   sub: "text-amber-300" },
  purple: { tab: "bg-purple-600 text-white shadow", card: "border-purple-400 shadow-purple-500/30", sub: "text-purple-300" },
  pink:   { tab: "bg-pink-600 text-white shadow",   card: "border-pink-400 shadow-pink-500/30",     sub: "text-pink-300" },
  sky:    { tab: "bg-sky-600 text-white shadow",    card: "border-sky-400 shadow-sky-500/30",       sub: "text-sky-300" }
};

// 例文の世界観（作品テーマ）。レッスン側で LESSON.themes を書けば差し替え可能
const DEFAULT_THEMES = [
  { key: "ドラクエ", icon: "⚔️" },
  { key: "JOJO", icon: "🔮" },
  { key: "カービィ", icon: "⭐" },
  { key: "仮面ライダー", icon: "🏍️", wide: true },
  { key: "ボカロ", icon: "🎵" }
];

function getThemes() {
  return (LESSON && LESSON.themes) || DEFAULT_THEMES;
}
function getStages() {
  return LESSON.stages;
}
function getStage(stageNum) {
  return LESSON.stages.find(s => s.num === stageNum) || null;
}
function getStageLessons(stageNum) {
  const st = getStage(stageNum) || LESSON.stages[0];
  return st.lessons;
}
function stageLabel(stageNum) {
  const st = getStage(stageNum);
  return (st && st.label) || `STAGE ${stageNum}`;
}
function stageColor(stageNum) {
  const st = getStage(stageNum);
  return STAGE_COLOR_PRESETS[(st && st.color) || "rose"] || STAGE_COLOR_PRESETS.rose;
}
function qStage(q) {
  return q.stage || LESSON.stages[0].num;
}
function allQuestions() {
  return LESSON.questions;
}

// -------------------------------------------------------------------------
// 1. 記録の保存（localStorage）と、旧キーからの引き継ぎ
// -------------------------------------------------------------------------
// キーは「アプリ名:レッスンID:項目」
//   tsubasa-study:<id>:settings … 選んだステージ・テーマ・解答方式・効果音
//   tsubasa-study:<id>:history  … 問題ごとの成績 { 問題ID: {attempts, correct, lastWrong} }
//   tsubasa-study:<id>:meta     … 保存形式の版・引き継ぎ元など
//   tsubasa-study:<id>:backup   … 読み込み・リセット直前の自動バックアップ（1つだけ）
function storageKey(item) {
  return `${APP_ID}:${LESSON.id}:${item}`;
}

const DEFAULT_SETTINGS = {
  activeStage: 1,
  selectedTheme: "ALL",     // 'ALL' または テーマ名
  inputMode: "choice",      // 'choice' | 'typing'
  soundEnabled: true
};

let appState = {
  ...DEFAULT_SETTINGS,
  history: {}
};

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn("読み込み失敗:", key, e);
    return null;
  }
}
function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.warn("保存失敗:", key, e);
    return false;
  }
}

// どんな形のデータが来ても、設定と履歴に分けて安全な値にそろえる
function splitStateObject(obj) {
  const settings = {};
  Object.keys(DEFAULT_SETTINGS).forEach(k => {
    if (obj && obj[k] !== undefined) settings[k] = obj[k];
  });
  const history = (obj && obj.history && typeof obj.history === "object") ? obj.history : {};
  return { settings, history };
}

function sanitizeState() {
  const stageNums = getStages().map(s => s.num);
  if (!stageNums.includes(appState.activeStage)) appState.activeStage = stageNums[0];
  if (appState.selectedTheme === "カービイ") appState.selectedTheme = "カービィ";
  const themeKeys = getThemes().map(t => t.key);
  if (appState.selectedTheme !== "ALL" && !themeKeys.includes(appState.selectedTheme)) appState.selectedTheme = "ALL";
  if (appState.inputMode !== "choice" && appState.inputMode !== "typing") appState.inputMode = "choice";
  appState.soundEnabled = appState.soundEnabled !== false;
  if (!appState.history || typeof appState.history !== "object") appState.history = {};
}

// 初回だけ: 新しいキーが空で、旧キーに記録があれば引き継ぐ（旧キーは消さずに残す）
function migrateFromLegacyIfNeeded() {
  const hasNew = localStorage.getItem(storageKey("history")) !== null ||
                 localStorage.getItem(storageKey("settings")) !== null;
  if (hasNew) return null;
  const legacyKeys = LESSON.legacyStorageKeys || [];
  for (const key of legacyKeys) {
    const old = readJSON(key);
    if (old && typeof old === "object") {
      const { settings, history } = splitStateObject(old);
      writeJSON(storageKey("settings"), settings);
      writeJSON(storageKey("history"), history);
      writeJSON(storageKey("meta"), {
        schema: SAVE_SCHEMA,
        migratedFrom: key,
        migratedAt: new Date().toISOString(),
        coreVersion: CORE_VERSION
      });
      return key;
    }
  }
  return null;
}

function loadStateFromStorage() {
  let migrated = null;
  try {
    migrated = migrateFromLegacyIfNeeded();
  } catch (e) {
    console.warn("引き継ぎ処理に失敗:", e);
  }
  const settings = readJSON(storageKey("settings")) || {};
  const history = readJSON(storageKey("history")) || {};
  appState = { ...DEFAULT_SETTINGS, ...splitStateObject(settings).settings, history };
  sanitizeState();
  if (!readJSON(storageKey("meta"))) {
    writeJSON(storageKey("meta"), { schema: SAVE_SCHEMA, coreVersion: CORE_VERSION, createdAt: new Date().toISOString() });
  }
  updateThemeButtonsUI();
  updateInputModeUI();
  updateSoundIconUI();
  if (migrated) {
    const n = Object.keys(appState.history).length;
    setTimeout(() => showToast(`📦 前のアプリの記録（${n}問分）を引き継ぎました`), 300);
  }
}

function saveStateToStorage() {
  const { settings, history } = splitStateObject(appState);
  writeJSON(storageKey("settings"), settings);
  writeJSON(storageKey("history"), history);
}

// 読み込み・リセットの直前に、今の記録を1つだけ控えておく
function backupCurrentState(reason) {
  const { settings, history } = splitStateObject(appState);
  writeJSON(storageKey("backup"), {
    reason,
    savedAt: new Date().toISOString(),
    settings,
    history
  });
}

// 書き出し用データ（この形を変えるときは SAVE_SCHEMA を上げ、importで旧形式も読めるようにする）
function buildExportData() {
  const { settings, history } = splitStateObject(appState);
  return {
    app: APP_ID,
    lesson: LESSON.id,
    lessonTitle: LESSON.title,
    schema: SAVE_SCHEMA,
    coreVersion: CORE_VERSION,
    exportedAt: new Date().toISOString(),
    settings,
    history
  };
}

// JSONファイルへの履歴エクスポート
function exportHistory() {
  try {
    const dataStr = JSON.stringify(buildExportData(), null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `${LESSON.exportFilePrefix || (APP_ID + "_" + LESSON.id)}_${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("💾 学習履歴をJSONファイルとして保存しました！");
  } catch (e) {
    showToast("❌ 保存に失敗しました", true);
  }
}

// 読み込んだJSONを解釈する（新形式・分割前の旧形式の両方に対応）
// 戻り値: { ok: true, settings, history } または { ok: false, message }
function parseImportedData(imported) {
  if (!imported || typeof imported !== "object") {
    return { ok: false, message: "❌ 無効な履歴ファイル形式です" };
  }
  // 新形式: { app, lesson, schema, settings, history }
  if (imported.app === APP_ID && imported.history && typeof imported.history === "object") {
    if (imported.lesson && imported.lesson !== LESSON.id) {
      return { ok: false, message: `❌ これは別のレッスン（${imported.lessonTitle || imported.lesson}）の履歴です` };
    }
    return { ok: true, settings: splitStateObject(imported.settings || {}).settings, history: imported.history };
  }
  // 旧形式（分割前のアプリが書き出したもの）: { activeStage, selectedTheme, ..., history }
  if (imported.history && typeof imported.history === "object") {
    const { settings, history } = splitStateObject(imported);
    return { ok: true, settings, history };
  }
  return { ok: false, message: "❌ 無効な履歴ファイル形式です" };
}

// JSONファイルからの履歴インポート
function importHistory(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const result = parseImportedData(JSON.parse(e.target.result));
      if (result.ok) {
        backupCurrentState("before-import");
        appState = { ...appState, ...result.settings, history: result.history };
        sanitizeState();
        saveStateToStorage();
        updateThemeButtonsUI();
        updateInputModeUI();
        updateSoundIconUI();
        selectStageTab(appState.activeStage);
        showToast("📂 学習履歴を読み込みました！");
      } else {
        showToast(result.message, true);
      }
    } catch (err) {
      showToast("❌ JSONの読み込みに失敗しました", true);
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

function confirmResetProgress() {
  document.getElementById("reset-modal").classList.remove("hidden");
}
function closeResetModal() {
  document.getElementById("reset-modal").classList.add("hidden");
}
function executeResetProgress() {
  backupCurrentState("before-reset");
  appState.history = {};
  saveStateToStorage();
  closeResetModal();
  renderDashboard();
  showToast("🔄 成績データをリセットしました");
}

// -------------------------------------------------------------------------
// 2. 効果音（Web Audio API。外部の音声ファイルは使わない）
// -------------------------------------------------------------------------
let audioCtx = null;
function playTone(type) {
  if (!appState.soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "correct") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (type === "wrong") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(130, now + 0.25);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === "clear") {
      osc.type = "sine";
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      });
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now);
      osc.stop(now + 0.66);
    } else if (type === "warp") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.45);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch (e) {
    // 音声再生エラーは無視
  }
}

function toggleSound() {
  appState.soundEnabled = !appState.soundEnabled;
  saveStateToStorage();
  updateSoundIconUI();
  if (appState.soundEnabled) playTone("correct");
}

function updateSoundIconUI() {
  const el = document.getElementById("sound-icon");
  if (el) el.textContent = appState.soundEnabled ? "🔊" : "🔇";
}

// -------------------------------------------------------------------------
// 3. 画面の骨組み（HTMLはここで作るので、レッスンごとのHTMLは薄くてよい）
// -------------------------------------------------------------------------
function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function buildStageTabsHTML() {
  return getStages().map(s => `
        <button id="tab-stage-${s.num}" onclick="selectStageTab(${s.num})" class="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:text-white transition">
          ${escapeHTML(stageLabel(s.num))}
        </button>`).join("");
}

function buildThemeButtonsHTML() {
  const base = "theme-btn py-1.5 px-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition";
  let html = `
                <button data-theme="ALL" onclick="setTheme('ALL')" class="theme-btn col-span-3 py-1.5 px-2 rounded-xl text-xs font-bold bg-indigo-600 text-white border border-indigo-400/40 transition">
                  🌟 全ジャンルミックス
                </button>`;
  getThemes().forEach(t => {
    const k = escapeHTML(t.key);
    html += `
                <button data-theme="${k}" onclick="setTheme(this.getAttribute('data-theme'))" class="${t.wide ? "col-span-2 " : ""}${base}">
                  ${escapeHTML(t.icon || "")} ${k}
                </button>`;
  });
  return html;
}

function buildCrossGuideTabsHTML() {
  const cg = LESSON.crossGuide;
  if (!cg) return "";
  return cg.tabs.map(t => `
        <button id="cguide-tab-${t.key}" onclick="switchCrossGuideTab('${t.key}')" class="py-2 px-3 rounded-xl text-xs font-extrabold bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition text-left">
          <div>${escapeHTML(t.name)}</div>
          <div class="text-[10px] font-normal opacity-80">${escapeHTML(t.sub || "")}</div>
        </button>`).join("");
}

function buildAppHTML() {
  const cg = LESSON.crossGuide;
  const singleStage = getStages().length <= 1;
  return `
  <style>
    /* v1.20.0：レッスンの画面だけの直し（ホームでは使わない） */
    @media (max-width: 639px) { header.sticky { position: static; } }
    #header-stage-badge, .lk-nowrap { white-space: nowrap; flex-shrink: 0; }
    [id^="tab-stage-"].bg-lime-600 { background-color: #4d7c0f; } [id^="tab-stage-"].bg-amber-600 { background-color: #b45309; } [id^="tab-stage-"].bg-sky-600 { background-color: #0369a1; }
    [id^="mode-"].bg-emerald-600 { background-color: #047857; } #res-retry-missed-btn { background-color: #be123c; }
    [id^="cguide-tab-"].bg-amber-600 { background-color: #b45309; }
    #lesson-guide-modal > div { max-height: 92vh; max-height: 92dvh; overflow-y: auto; }
  </style>
  <!-- ヘッダーバー -->
  <header class="sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800 backdrop-blur-md">
    <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <!-- ロゴ＆タイトル -->
      <div class="flex items-center gap-3 cursor-pointer" onclick="showDashboard()">
        <div id="header-logo-box" class="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20 font-black text-white text-lg">
          ${escapeHTML(LESSON.logoText || "")}
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="font-extrabold text-base sm:text-lg tracking-tight text-white">${escapeHTML(LESSON.title)}</h1>
            <span id="header-stage-badge" class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30"></span>
          </div>
          <p id="header-subtitle" class="text-xs text-slate-400 hidden sm:block"></p>
        </div>
      </div>

      <!-- ステージ切り替えタブ -->
      <div class="${singleStage ? "hidden " : ""}flex items-center bg-slate-800/90 p-1 rounded-xl border border-slate-700/70">
        ${buildStageTabsHTML()}
      </div>

      <!-- コントロール群（ホーム・音声・履歴保存/読込） -->
      <div class="flex items-center gap-2">
        <a id="home-link" href="${escapeHTML(LESSON.homeHref || "index.html")}" title="ホーム（レッスン一覧）に戻る" class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition">
          <span>🏠</span>
        </a>
        <button id="sound-toggle-btn" onclick="toggleSound()" title="効果音 ON/OFF" class="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition">
          <span id="sound-icon">🔊</span>
        </button>
        <button onclick="exportHistory()" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition flex items-center gap-1.5">
          <span>💾</span><span class="hidden md:inline">履歴保存</span>
        </button>
        <label class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition flex items-center gap-1.5 cursor-pointer">
          <span>📂</span><span class="hidden md:inline">履歴読込</span>
          <input type="file" id="import-file-input" accept=".json" class="hidden" onchange="importHistory(event)" />
        </label>
      </div>
    </div>
  </header>

  <!-- トースト通知エリア -->
  <div id="toast-container" class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none"></div>

  <!-- ワープ・オーダー演出オーバーレイ -->
  <div id="warp-overlay" class="hidden fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
    <div id="warp-card" class="rounded-3xl px-7 py-6 border-2 shadow-2xl text-center space-y-2 max-w-md w-full animate-warp bg-slate-900/95 border-amber-400">
      <div id="warp-icon" class="text-5xl">✨</div>
      <div id="warp-title" class="text-lg sm:text-xl font-black text-white tracking-wide"></div>
      <div id="warp-subtitle" class="text-xs sm:text-sm font-bold text-amber-300"></div>
    </div>
  </div>

  <!-- メインコンテンツ -->
  <main class="flex-1 max-w-6xl w-full mx-auto px-4 py-6">

    <!-- ==================== ダッシュボード画面 ==================== -->
    <div id="dashboard-view" class="space-y-6 animate-pop">

      <!-- ステータス＆クイックスタートパネル -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <!-- 左：全体進捗＆称号カード -->
        <div class="lg:col-span-5 glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span id="status-stage-label" class="text-xs font-bold uppercase tracking-wider text-slate-400"></span>
              <span id="rank-badge" class="text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                見習い冒険者 Lv.1
              </span>
            </div>
            <div class="flex items-end gap-3 mt-3">
              <div class="text-4xl font-black text-white" id="overall-accuracy">--%</div>
              <div class="text-xs text-slate-400 pb-1">
                総解答数: <span id="total-solved-count" class="text-slate-200 font-bold">0</span> 問 /
                苦手ストック: <span id="weak-pool-count" class="text-rose-400 font-bold">0</span> 問
              </div>
            </div>
            <!-- プログレスバー -->
            <div class="w-full h-3 bg-slate-800 rounded-full overflow-hidden mt-3 border border-slate-700/60">
              <div id="overall-progress-bar" class="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-500" style="width: 0%"></div>
            </div>
          </div>

          <!-- 判定凡例 -->
          <div class="mt-5 pt-4 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-slate-600"></span>未挑戦</div>
            <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>抜けあり(&lt;60%)</div>
            <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>要確認(60-84%)</div>
            <div class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>定着済(85%〜)</div>
          </div>
        </div>

        <!-- 右：出題設定＆スタートボタン -->
        <div class="lg:col-span-7 glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <!-- 作品テーマ選択 -->
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1.5">① 例文の世界観（作品テーマ）</label>
              <div class="grid grid-cols-3 gap-1.5" id="theme-selector">
                ${buildThemeButtonsHTML()}
              </div>
            </div>

            <!-- 解答方式＆出題モード -->
            <div class="flex flex-col justify-between">
              <div>
                <label class="block text-xs font-bold text-slate-300 mb-1.5">② 解答スタイル</label>
                <div class="grid grid-cols-2 gap-1.5 bg-slate-900/80 p-1 rounded-xl border border-slate-700/70">
                  <button id="mode-choice-btn" onclick="setInputMode('choice')" class="py-1.5 px-2 rounded-lg text-xs font-bold bg-emerald-600 text-white transition">
                    ⚡ 4択スピード
                  </button>
                  <button id="mode-typing-btn" onclick="setInputMode('typing')" class="py-1.5 px-2 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition">
                    ⌨️ タイピング
                  </button>
                </div>
              </div>

              <div class="mt-3">
                <label class="block text-xs font-bold text-slate-300 mb-1.5">③ クイック出題</label>
                <div class="grid grid-cols-3 gap-1.5">
                  <button id="diagnostic-start-btn" onclick="startDiagnosticQuiz()" class="btn-bounce py-2.5 px-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400 text-white font-extrabold text-[11px] sm:text-xs shadow-lg shadow-rose-500/20 flex items-center justify-center gap-1">
                    <span>🔍</span> 通し診断
                  </button>
                  <button id="theme-quest-start-btn" onclick="startThemeCrossQuiz()" class="btn-bounce py-2.5 px-2 rounded-xl bg-indigo-600/90 hover:bg-indigo-500 border border-indigo-400/50 text-white font-extrabold text-[11px] sm:text-xs flex items-center justify-center gap-1">
                    <span>⚔️</span> 作品別12問
                  </button>
                  <button onclick="startWeaknessQuiz()" class="btn-bounce py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-rose-500/40 text-rose-300 font-extrabold text-[11px] sm:text-xs flex items-center justify-center gap-1">
                    <span>🔥</span> 弱点特訓
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- レッスン別ヒートマップ -->
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <span id="map-heading-title"></span>
              <span class="text-xs font-normal text-slate-400">（カードをクリックするとその単元だけ演習できます）</span>
            </h2>
          </div>
          <div class="flex items-center gap-3">
            ${cg ? `<button onclick="openCrossGuide()" class="btn-bounce px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-indigo-500/20 hover:from-amber-500/30 hover:to-indigo-500/30 border border-amber-400/40 text-amber-200 font-extrabold text-xs flex items-center gap-1.5 shadow">
              <span>${escapeHTML(cg.buttonIcon || "🧭")}</span> ${escapeHTML(cg.buttonLabel || "横断攻略ガイド")}
            </button>` : ""}
            <button onclick="confirmResetProgress()" class="text-xs text-slate-400 hover:text-rose-400 underline transition">
              成績データをリセット
            </button>
          </div>
        </div>

        <div id="lesson-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <!-- JSでレッスン分のカードを生成 -->
        </div>
      </div>
    </div>

    <!-- ==================== クイズ演習画面 ==================== -->
    <div id="quiz-view" class="hidden max-w-3xl mx-auto space-y-5 animate-pop">
      <!-- クイズ上部ナビ＆ステータス -->
      <div class="flex items-center justify-between gap-3">
        <button onclick="showDashboard()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 transition flex items-center gap-1.5">
          <span>←</span> マップに戻る
        </button>

        <div class="flex items-center gap-3">
          <div id="quiz-mode-label" class="text-xs font-bold text-slate-400 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
            通し診断モード
          </div>
          <div id="combo-badge" class="hidden px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs shadow-md">
            🔥 0 COMBO
          </div>
        </div>
      </div>

      <!-- 進行バー -->
      <div class="space-y-1.5">
        <div class="flex justify-between text-xs font-bold text-slate-400">
          <span id="question-counter">Question 1 / 12</span>
          <span id="question-lesson-tag" class="text-rose-400"></span>
        </div>
        <div class="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
          <div id="quiz-progress-bar" class="h-full bg-rose-500 transition-all duration-300" style="width: 10%"></div>
        </div>
      </div>

      <!-- 問題カード -->
      <div id="question-card" class="glass-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
        <!-- 文法要点折りたたみバー -->
        <div class="rounded-2xl bg-slate-900/90 border border-amber-500/30 overflow-hidden">
          <button id="hint-toggle-btn" onclick="toggleHintCard()" class="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-800/80 transition">
            <span class="text-xs font-extrabold text-amber-300 flex items-center gap-2">
              <span>💡</span>
              <span id="hint-toggle-label">文法要点を見る (Hキー)</span>
            </span>
            <span id="hint-chevron" class="text-xs font-bold text-slate-400">▼ 開く</span>
          </button>
          <div id="hint-content-body" class="hidden px-4 pb-4 pt-2 border-t border-slate-800 space-y-2.5 text-xs animate-pop">
            <div class="flex flex-col sm:flex-row sm:items-start gap-1.5 bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/30">
              <span class="shrink-0 font-black text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10">表せること</span>
              <span id="hint-core" class="font-bold text-emerald-100 leading-relaxed"></span>
            </div>
            <div class="flex flex-col sm:flex-row sm:items-center gap-1.5 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
              <span class="shrink-0 font-black text-amber-400 px-2 py-0.5 rounded bg-amber-500/10">形の公式</span>
              <span id="hint-formula" class="font-bold text-white"></span>
            </div>
            <div class="flex flex-col sm:flex-row sm:items-start gap-1.5 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
              <span class="shrink-0 font-black text-rose-400 px-2 py-0.5 rounded bg-rose-500/10">見分け方</span>
              <span id="hint-trap" class="text-slate-200 leading-relaxed"></span>
            </div>
            <div class="bg-indigo-950/30 p-2.5 rounded-xl border border-indigo-500/20 space-y-0.5">
              <div class="text-[11px] font-bold text-indigo-300">代表例文</div>
              <div id="hint-example-en" class="font-extrabold text-white"></div>
              <div id="hint-example-jp" class="text-slate-400"></div>
            </div>
            <!-- 関連する横断攻略ガイドへのリンクボタン -->
            <div id="hint-cross-link-area" class="hidden pt-1">
              <button id="hint-cross-link-btn" type="button" class="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 font-extrabold text-xs flex items-center justify-between transition">
                <span id="hint-cross-link-label">🧭 横断攻略ガイドで比較する</span>
                <span class="lk-nowrap" style="padding-left:.5rem">開く →</span>
              </button>
            </div>
          </div>
        </div>

        <!-- テーマバッジ＆文法ポイント -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span id="q-theme-badge" class="text-xs font-extrabold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"></span>
          <span id="q-grammar-point" class="text-xs font-semibold text-slate-400 bg-slate-900/70 px-3 py-1 rounded-lg border border-slate-700/70"></span>
        </div>

        <!-- 日本文 -->
        <div class="space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span id="q-instruction" class="text-xs font-bold text-slate-400">次の日本文に合うように空所に適切な語を入れよう</span>
            <span class="text-[11px] text-sky-300/80 hidden sm:inline">💡 点線つきの英単語にカーソル/タップで意味表示</span>
          </div>
          <p id="q-japanese" class="text-lg sm:text-xl font-bold text-white leading-snug"></p>
        </div>

        <!-- 英文スロット表示 -->
        <div class="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-lg sm:text-2xl font-extrabold text-slate-100 leading-relaxed tracking-wide">
          <span id="q-en-before"></span><span id="q-blank-display" class="inline-block min-w-[110px] px-3 py-0.5 mx-1 text-center rounded-lg border-b-2 border-dashed border-amber-400 text-amber-300 bg-amber-500/10">
            ( ? )
          </span><span id="q-en-after"></span>
        </div>

        <!-- 解答入力エリア（4択モード） -->
        <div id="choices-container" class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <!-- JSで4択ボタン生成 -->
        </div>

        <!-- 解答入力エリア（タイピングモード） -->
        <div id="typing-container" class="hidden space-y-3 pt-1">
          <div class="flex flex-col sm:flex-row gap-2.5">
            <input type="text" id="typing-input" autocomplete="off" spellcheck="false" placeholder="ここに英語を入力して Enter..." class="flex-1 px-4 py-3.5 rounded-xl bg-slate-900 border-2 border-slate-600 focus:border-amber-400 focus:outline-none text-lg font-bold text-white placeholder-slate-500" />
            <button id="typing-submit-btn" onclick="submitTypingAnswer()" class="btn-bounce px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-lg">
              解答する (Enter)
            </button>
          </div>
          <p class="text-[11px] text-slate-400">※ 2語以上入る場合は半角スペースで区切って入力してください（例: <code class="text-slate-300">is playing</code>）</p>
        </div>

        <!-- 解答入力エリア（並べ替えモード：該当問題のみ） -->
        <div id="reorder-container" class="hidden space-y-3 pt-1">
          <p class="text-[11px] text-slate-400">単語をタップして英文を作ろう。間違えたら、作った文の単語をタップすると戻せます。</p>
          <div id="reorder-built" class="min-h-[52px] flex flex-wrap gap-2 p-3 rounded-xl bg-slate-900 border-2 border-dashed border-amber-400/60"></div>
          <div id="reorder-pool" class="flex flex-wrap gap-2"></div>
          <div class="flex gap-2.5">
            <button type="button" onclick="resetReorder()" class="px-4 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-sm">やり直す</button>
            <button type="button" onclick="submitReorder()" class="btn-bounce flex-1 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-lg">解答する (Enter)</button>
          </div>
        </div>

        <!-- 解説＆フィードバックパネル -->
        <div id="feedback-panel" class="hidden rounded-2xl p-4 sm:p-5 border space-y-3 animate-pop">
          <div class="flex items-center justify-between">
            <div id="feedback-header" class="font-black text-base sm:text-lg flex items-center gap-2"></div>
            <button id="next-question-btn" onclick="nextQuestion()" class="btn-bounce px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-200 font-black text-xs sm:text-sm shadow">
              次の問題へ (Enter) →
            </button>
          </div>
          <p id="feedback-explanation" class="text-sm text-slate-200 leading-relaxed"></p>
        </div>
      </div>

      <div class="text-center text-xs text-slate-400">
        キーボード操作対応: [1]〜[4]キーで選択 / [H]キーで文法要点開閉 / [Enter]で次へ進む
      </div>
    </div>

    <!-- ==================== セット完了リザルト画面 ==================== -->
    <div id="result-view" class="hidden max-w-2xl mx-auto glass-card rounded-3xl p-6 sm:p-8 text-center space-y-6 animate-pop">
      <div class="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-rose-500 text-4xl shadow-xl shadow-amber-500/20">
        🏆
      </div>
      <div>
        <div class="text-xs font-bold uppercase tracking-widest text-amber-400 mb-1">QUEST CLEAR!</div>
        <h2 class="text-2xl sm:text-3xl font-black text-white">演習セット完了！</h2>
      </div>

      <div class="grid grid-cols-3 gap-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
        <div>
          <div class="text-xs text-slate-400">今回の正答率</div>
          <div id="res-accuracy" class="text-2xl sm:text-3xl font-black text-emerald-400 mt-1">0%</div>
        </div>
        <div>
          <div class="text-xs text-slate-400">正解数</div>
          <div id="res-score" class="text-2xl sm:text-3xl font-black text-white mt-1">0 / 0</div>
        </div>
        <div>
          <div class="text-xs text-slate-400">最大コンボ</div>
          <div id="res-max-combo" class="text-2xl sm:text-3xl font-black text-amber-400 mt-1">0</div>
        </div>
      </div>

      <!-- 今回間違えた問題リスト -->
      <div id="res-missed-section" class="hidden text-left space-y-2">
        <h3 class="text-xs font-extrabold text-rose-400 uppercase tracking-wider">今回チェックがついた要復習ポイント</h3>
        <div id="res-missed-list" class="space-y-2 max-h-60 overflow-y-auto pr-1"></div>
      </div>

      <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button onclick="showDashboard()" class="btn-bounce px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-sm">
          🗺️ 弱点マップで成果を見る
        </button>
        <button id="res-retry-missed-btn" onclick="retrySessionMissed()" class="btn-bounce px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/20">
          🔥 間違えた問題だけ即リベンジ
        </button>
      </div>
    </div>

  </main>

  <!-- リセット確認モーダル（alert/confirm不使用） -->
  <div id="reset-modal" class="hidden fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="glass-card rounded-2xl p-6 max-w-sm w-full space-y-4 animate-pop border border-rose-500/30">
      <h3 class="text-lg font-black text-white">成績データをリセットしますか？</h3>
      <p class="text-xs text-slate-300 leading-relaxed">
        これまでの正答率や苦手ストックが全て初期化されます。必要であれば先に右上の「履歴保存」からJSONファイルを保存してください。
      </p>
      <div class="flex justify-end gap-2 pt-2">
        <button onclick="closeResetModal()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300">
          キャンセル
        </button>
        <button onclick="executeResetProgress()" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white">
          リセットする
        </button>
      </div>
    </div>
  </div>

  <!-- 単元文法要点プレビューモーダル（ダッシュボードの「📖 要点」ボタン用） -->
  <div id="lesson-guide-modal" class="hidden fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" onclick="if(event.target===this) closeLessonGuide()">
    <div class="glass-card rounded-3xl p-6 max-w-lg w-full space-y-4 animate-pop border border-amber-500/30 shadow-2xl">
      <div class="flex items-start justify-between gap-3">
        <div>
          <span id="guide-lesson-badge" class="text-xs font-black text-rose-400 tracking-wider"></span>
          <h3 id="guide-lesson-title" class="text-xl font-black text-white mt-0.5"></h3>
        </div>
        <button onclick="closeLessonGuide()" class="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm flex items-center justify-center">
          ✕
        </button>
      </div>

      <div class="space-y-3 text-xs sm:text-sm">
        <div class="bg-emerald-950/30 p-3.5 rounded-2xl border border-emerald-500/30 space-y-1">
          <div class="text-[11px] font-black text-emerald-400 uppercase tracking-wider">🎯 この単元で表せること（コアイメージ）</div>
          <div id="guide-core" class="font-bold text-emerald-100 leading-relaxed"></div>
        </div>

        <div class="bg-slate-900/90 p-3.5 rounded-2xl border border-slate-800 space-y-1">
          <div class="text-[11px] font-black text-amber-400 uppercase tracking-wider">📐 形の公式・コアルール</div>
          <div id="guide-formula" class="font-bold text-white leading-relaxed"></div>
        </div>

        <div class="bg-slate-900/90 p-3.5 rounded-2xl border border-slate-800 space-y-1">
          <div class="text-[11px] font-black text-rose-400 uppercase tracking-wider">⚠️ ひっかけ・見分け方ポイント</div>
          <div id="guide-trap" class="text-slate-200 leading-relaxed"></div>
        </div>

        <div class="bg-indigo-950/40 p-3.5 rounded-2xl border border-indigo-500/30 space-y-1">
          <div class="text-[11px] font-black text-indigo-300 uppercase tracking-wider">💬 代表例文</div>
          <div id="guide-example-en" class="font-extrabold text-white text-sm sm:text-base"></div>
          <div id="guide-example-jp" class="text-slate-300 text-xs"></div>
        </div>

        <!-- 関連する横断攻略ガイドへの直通リンク -->
        <div id="guide-cross-link-area" class="hidden">
          <button id="guide-cross-link-btn" type="button" class="w-full py-2.5 px-3.5 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 font-extrabold text-xs flex items-center justify-between transition">
            <span id="guide-cross-link-label">🧭 横断攻略ガイドで比較する</span>
            <span class="lk-nowrap" style="padding-left:.5rem">比較マップを開く →</span>
          </button>
        </div>
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <button onclick="closeLessonGuide()" class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300">
          閉じる
        </button>
        <button id="guide-start-lesson-btn" class="btn-bounce px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-extrabold text-white shadow-lg">
          この単元を演習する →
        </button>
      </div>
    </div>
  </div>

  ${cg ? `<!-- 横断攻略ガイドモーダル -->
  <div id="cross-guide-modal" class="hidden fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" onclick="if(event.target===this) closeCrossGuide()">
    <div class="glass-card rounded-3xl p-5 sm:p-6 max-w-4xl w-full max-h-[90vh] flex flex-col border border-amber-500/30 shadow-2xl animate-pop">
      <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <span class="text-[11px] font-black uppercase tracking-widest text-amber-400">CROSS-UNIT STRATEGY GUIDE</span>
          <h3 class="text-lg sm:text-xl font-black text-white mt-0.5">${escapeHTML(cg.heading || "🧭 単元横断攻略ガイド")}</h3>
        </div>
        <button onclick="closeCrossGuide()" class="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm flex items-center justify-center shrink-0">
          ✕
        </button>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3">
        ${buildCrossGuideTabsHTML()}
      </div>

      <div id="cross-guide-body" class="flex-1 overflow-y-auto pr-1 space-y-4 text-xs sm:text-sm"></div>

      <div class="pt-3 mt-3 border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-400">
        <span>${escapeHTML(cg.footerNote || "")}</span>
        <button onclick="closeCrossGuide()" class="lk-nowrap px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white">
          閉じる
        </button>
      </div>
    </div>
  </div>` : ""}
  `;
}

// -------------------------------------------------------------------------
// 4. 起動
// -------------------------------------------------------------------------
// 現在のクイズセッション状態
let currentSession = {
  stage: 1,
  modeTitle: "",
  questions: [],
  currentIndex: 0,
  score: 0,
  combo: 0,
  maxCombo: 0,
  answered: false,
  missedInSession: [],
  autoOpenHintForWeakLesson: false
};

function showFatalError(message) {
  document.body.innerHTML = `<div style="max-width:640px;margin:48px auto;padding:24px;border-radius:16px;background:#1e293b;color:#fecaca;font-family:sans-serif;line-height:1.7">
    <b>アプリを起動できませんでした</b><br>${escapeHTML(message)}</div>`;
}

// -------------------------------------------------------------------------
// 4-B. ホーム画面（index.html 用。目録 window.CATALOG を一覧にする）— v1.2.0
// -------------------------------------------------------------------------
// ・一覧は「勉強の種類」ごと。目録の kinds（無ければ subjects）の順に並べ、
//   各レッスンの kind（無ければ subject）でグループに入れる。新しいアプリは目録に1行足すだけ。
// ・「きょうの勉強」：穴埋め・英語の土台・英語の長文の学習時間を合計して出す（読むだけ）。
//     土台  dokugaku-eigo:v1:history   の日ごとの t（秒）
//     長文  dokugaku-chobun:v1:history の日ごとの t（秒）
//     穴埋め tsubasa-common:v1:studytime:anaume（穴埋め v1.21.0 以降が書く写し）
//   1日の区切りは朝3時（3本と同じ）。
// ・「最近開いたもの」：tsubasa-common:v1:recent（ホームで押したとき・各アプリを開いたときに記録）。
//   ホームが書くのはこの recent だけ。各アプリの記録には触らない。
const SUBJECT_COLOR_ORDER = ["rose", "sky", "lime", "amber"];
const COMMON_PREFIX = "tsubasa-common:v1:";
// v1.6.0 新しい機能のオン・オフ（共通キー tsubasa-common:v1:features。はじめはぜんぶオフ）
//   { v:1, at:時刻, on:{ 機能ID:true }, iv:'std'|'short'|'long'|'deep', seen:true（ホームのお知らせを閉じた） }
//   各アプリはこのキーを読むだけ。書くのはホームの ⚙ だけ。
const Features = (() => {
  const KEY = COMMON_PREFIX + "features";
  const LIST = [
    { id: "review", icon: "📅", name: "社会・理科の日をあけた復習・小テスト", note: "じぶん穴埋めトレーナーに「きょうの復習」と「小テスト」が出ます。間違えた・初めて正解した問題を、日を空けてもう一度出します。" },
    { id: "rika", icon: "🔬", name: "理科の計算トレーナー", note: "理科トレーナーがホームに出ます。密度・濃度・電流・湿度など20の単元を、毎回違う数で出します。間違えたら数を変えてもう1問。" },
    { id: "kobun", icon: "📜", name: "古文の活用・助動詞", note: "国語トレーナーに、動詞の活用（66語）・助動詞（28）の接続・意味・活用・まぎらわしい語の識別が出ます" },
    { id: "kanbun", icon: "🏯", name: "漢文の返り点・句法", note: "国語トレーナーに、返り点の読む順（毎回違う並び）・再読文字・句法が出ます" },
    { id: "jidai", icon: "⏳", name: "社会の時代順並べ替え", note: "社会トレーナーに、時代の名前の順・できごとを古い順に並べる問題（日本107・世界32のできごと、毎回違う組み合わせ）・何時代・何世紀が出ます" },
    { id: "chiri", icon: "🗺", name: "社会の地理", note: "社会トレーナーに、時差（経度の差・時刻）・県庁所在地・7地方区分・雨温図（日本の6つの気候、世界の気候帯）・地形図の縮尺と等高線が出ます" },
    { id: "yougo", icon: "📚", name: "社会の歴史用語", note: "社会トレーナーに、中学歴史の用語（学習指導要領の順・639語）の4択・穴埋め・〇✕が出ます。まぎらわしい語を見分ける練習と、日をあけた復習つき" },
    { id: "nagare", icon: "📖", name: "流れで覚える（社会・理科の新しい用語）", note: "日本史・世界史・地理・歴史総合・公共（中学公民）・倫理・政治・経済・理科を、流れの文 → 用語カードで読み（ホームに「流れで読む」が出ます）、社会トレーナー・理科トレーナーで単元ごとに練習します。中学／高校／難関まで の段を切り替え。古い歴史用語の記録は引き継ぎます" },
    { id: "koumin", icon: "🏛", name: "社会の公民", note: "社会トレーナーに、三権の仕事・三権の抑え合い・数で覚える政治の仕組み（任期・定数・年齢など）・基本的人権の分類・ドント式・為替（円高・円安）が出ます" },
    { id: "kotan", icon: "📖", name: "古典単語315", note: "国語トレーナーに、単語帳「古典単語315」の見出しと意味の4択が出ます（品詞ごと・番号50語ごと）" },
    { id: "gendai", icon: "✏️", name: "現代文の漢字・口語文法", note: "国語トレーナーに、漢字の読み・同音同訓の書き分け・品詞・文節・動詞の活用・まぎらわしい語の識別が出ます" },
    { id: "yomitoku", icon: "✍️", name: "読解・訳（Claude で採点）", note: "国語トレーナーに、現代文の記述と古文の現代語訳が出ます。書いた答えを Claude に貼って採点してもらうか、参考の答えで自分で採点します（1回1問）" },
    { id: "today", icon: "⏱", name: "きょうの10分", note: "ホームの一番上に、その日の復習と間違い（数学・理科・国語・社会・穴埋め）から組んだ3〜4つの短いセットが出ます。上から順に押すだけ。全部できたら 🎉 と連続クリアの日数" }
  ];
  const PRESETS = { std: { d: [1, 4, 14], name: "ふつう（1→4→14日）" }, short: { d: [1, 3, 7], name: "短め（1→3→7日）" }, long: { d: [2, 7, 21], name: "長め（2→7→21日）" }, deep: { d: [1, 3, 7, 14, 30], name: "しっかり（1→3→7→14→30日）" } };
  function get() {
    let r = null;
    try { r = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { r = null; }
    if (!r || typeof r !== "object" || Array.isArray(r)) r = {};
    const on = {};
    if (r.on && typeof r.on === "object") for (const [k, v] of Object.entries(r.on)) if (v === true && /^[a-z]{1,20}$/.test(k)) on[k] = true;
    return { v: 1, at: Number(r.at) || 0, on, iv: PRESETS[r.iv] ? r.iv : "std", seen: r.seen === true };
  }
  function set(patch) {
    const o = Object.assign(get(), patch || {}, { at: Date.now() });
    try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; }
  }
  const isOn = id => !!get().on[id];
  function toggle(id, v) { const f = get(); if (v) f.on[id] = true; else delete f.on[id]; return set({ on: f.on }); }
  return { KEY, LIST, PRESETS, get, set, isOn, toggle };
})();
// v1.7.0 部品（study_kit.js）を使うトレーナー：記録のキーは tsubasa-<id>:v1:（history・sec）。feats のどれかがオンのときだけ数える
const KIT_APPS = [{"id": "rika", "label": "理科", "file": "理科トレーナー.html", "feats": ["rika", "nagare"]}, {"id": "kokugo", "label": "国語", "file": "国語トレーナー.html", "feats": ["kobun", "kanbun", "kotan", "gendai", "yomitoku"]}, {"id": "shakai", "label": "社会", "file": "社会トレーナー.html", "feats": ["jidai", "chiri", "koumin", "yougo", "nagare"]}];
// v1.6.0 きょうの復習の数（読むだけ）：数学＝節の記録の due、穴埋め＝穴埋めが書く写し（この端末で開いたときの数）
function readReviewCounts(today) {
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const out = [];
  const sec = rd("tsubasa-math:v1:sec");
  if (sec && typeof sec === "object") {
    let n = 0; for (const r of Object.values(sec)) if (r && typeof r.due === "string" && r.due && r.due <= today) n++;
    out.push({ id: "math", label: "数学", unit: "節", n, href: "数学トレーナー.html" });
  }
  const an = rd(COMMON_PREFIX + "review:anaume");
  if (an && typeof an === "object") {
    let n = Number(an.now) || 0;
    if (an.by && typeof an.by === "object") for (const [d, c] of Object.entries(an.by)) if (d <= today) n += Number(c) || 0;
    out.push({ id: "anaume", label: "穴埋め", unit: "問", n, href: "じぶん穴埋めトレーナー.html#review" });
  }
  for (const a of KIT_APPS) {   // v1.7.0
    if (!a.feats.some(f => Features.isOn(f))) continue;
    const ks = rd("tsubasa-" + a.id + ":v1:sec");
    if (!ks || typeof ks !== "object") continue;
    let n = 0; for (const r of Object.values(ks)) if (r && typeof r.due === "string" && r.due && r.due <= today) n++;
    out.push({ id: a.id, label: a.label, unit: "単元", n, href: a.file });
  }
  return out;
}
// v1.4.0 穴埋めの学習時間＝この端末の分（穴埋めが書く写し）＋ほかの端末の分（同期が書く）。どちらも無ければ null
function readAnaumeStudy() {
  const rd = k => { try { return JSON.parse(localStorage.getItem(COMMON_PREFIX + k) || "null"); } catch (e) { return null; } };
  const a = rd("studytime:anaume"), b = rd("studytime:anaume-others");
  if (!a && !b) return null;
  const days = {};
  for (const src of [a, b]) {
    const d = src && src.days && typeof src.days === "object" ? src.days : {};
    for (const [k, v] of Object.entries(d)) if (Array.isArray(v)) { const c = days[k] || [0, 0]; days[k] = [c[0] + (Number(v[0]) || 0), c[1] + (Number(v[1]) || 0)]; }
  }
  return { v: 1, at: (a && a.at) || 0, days };
}

const HomeData = (() => {
  const DAY_START_HOUR = 3;
  const SOURCES = [
    { id: "anaume", label: "穴埋め", read: () => {
        const r = readAnaumeStudy();
        const m = {};
        if (r && r.days && typeof r.days === "object") for (const [k, v] of Object.entries(r.days)) if (Array.isArray(v)) m[k] = { t: num(v[0]), a: num(v[1]) };
        return m;
      } },
    { id: "eigo", label: "英語の土台", read: () => readHistory("dokugaku-eigo:v1:history") },
    { id: "chobun", label: "英語の長文", read: () => readHistory("dokugaku-chobun:v1:history") },
    { id: "math", label: "数学", read: () => readHistory("tsubasa-math:v1:history") },   // v1.5.1
    ...KIT_APPS.map(a => ({ id: a.id, label: a.label, read: () => readHistory("tsubasa-" + a.id + ":v1:history") }))   // v1.7.0
  ];
  function readJSON(key) { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } }
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.min(Math.floor(v), 86400) : 0; }
  function readHistory(key) {
    const raw = readJSON(key), m = {};
    if (raw && typeof raw === "object") for (const [k, e] of Object.entries(raw)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && e && typeof e === "object") m[k] = { t: num(e.t), a: num(e.a || e.q || 0) };
    }
    return m;
  }
  const pad = n => String(n).padStart(2, "0");
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => keyOf(new Date(Date.now() - DAY_START_HOUR * 3600e3));
  function addDays(k, n) { const [y, m, d] = k.split("-").map(Number); const x = new Date(y, m - 1, d); x.setDate(x.getDate() + n); return keyOf(x); }

  function studySummary() {
    const data = SOURCES.map(s => { let m = {}; try { m = s.read(); } catch (e) { m = {}; } return { ...s, m }; });
    const t = todayKey();
    const today = data.map(s => ({ id: s.id, label: s.label, t: (s.m[t] || {}).t || 0 }));
    let week = 0;
    for (let i = 0; i < 7; i++) { const k = addDays(t, -i); data.forEach(s => { week += (s.m[k] || {}).t || 0; }); }
    const active = k => data.reduce((a, s) => a + ((s.m[k] || {}).t || 0), 0) >= 60 || data.some(s => ((s.m[k] || {}).a || 0) > 0);
    let k = t, streak = 0;
    if (!active(k)) k = addDays(k, -1);           // 今日まだなら、きのうまでの連続
    while (active(k) && streak < 3650) { streak++; k = addDays(k, -1); }
    const anaumeKnown = !!readAnaumeStudy();
    return { today, total: today.reduce((a, x) => a + x.t, 0), week, streak, anaumeKnown };
  }
  function recent() {
    const r = readJSON(COMMON_PREFIX + "recent");
    return Array.isArray(r) ? r.filter(x => x && typeof x.href === "string" && x.href) : [];
  }
  function markOpened(href, title) {
    if (!href) return;
    try {
      const r = recent().filter(x => x.href !== href);
      r.unshift({ href: String(href), title: String(title || href).slice(0, 80), at: Date.now() });
      localStorage.setItem(COMMON_PREFIX + "recent", JSON.stringify(r.slice(0, 10)));
    } catch (e) { /* 記録できなくても開ける */ }
  }
  const fmt = sec => { const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}時間${m % 60 ? (m % 60) + "分" : ""}` : `${m}分`; };
  return { studySummary, recent, markOpened, fmt, todayKey };
})();

// v1.13.0 ⏱ きょうの10分（⚙「新しい機能」の today。はじめはオフ）
//   その日の最初にホームを開いたとき、期限が来た復習とまちがい（数学・理科・国語・社会・穴埋め）から
//   3〜4つの短いステップを組む。上から順に押すだけ。各アプリで答えた数が増えたら、そのステップはクリア。
//   この端末だけの記録 tsubasa-local:v1:today10 { v:1, day, at, steps:[{ id, icon, label, href, src, need, base, done }], clear:{ 'YYYY-MM-DD':1 } }
//   （同期しない。各アプリの記録は読むだけ）
const Today10 = (() => {
  const KEY = "tsubasa-local:v1:today10";
  const MAX = 4, MIN = 3;
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const obj = x => (x && typeof x === "object" && !Array.isArray(x)) ? x : null;
  const n0 = v => { v = Number(v); return isFinite(v) && v > 0 ? Math.floor(v) : 0; };
  // ステップの「答えた数」を読む（きょうの分）
  function metric(src, day) {
    if (src === "anaume") { const r = readAnaumeStudy(); const v = r && r.days && r.days[day]; return Array.isArray(v) ? n0(v[1]) : 0; }
    const key = src === "eigo" ? "dokugaku-eigo:v1:history" : src === "math" ? "tsubasa-math:v1:history" : "tsubasa-" + src + ":v1:history";
    const h = obj(rd(key)) || {}; const e = obj(h[day]) || {};
    return n0(e.a || e.q);
  }
  function load() {
    const r = obj(rd(KEY)) || {};
    const clear = {};
    if (obj(r.clear)) for (const [k, v] of Object.entries(r.clear)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v) clear[k] = 1;
    const steps = Array.isArray(r.steps) ? r.steps.filter(s => obj(s) && typeof s.href === "string" && typeof s.label === "string").map(s => ({
      id: String(s.id || ""), icon: String(s.icon || "▶").slice(0, 4), label: s.label.slice(0, 60), href: s.href.slice(0, 120), src: String(s.src || ""),
      need: Math.max(1, Math.min(n0(s.need) || 1, 50)), base: n0(s.base), done: s.done === true })) : [];
    return { v: 1, day: typeof r.day === "string" ? r.day : "", at: n0(r.at), steps, clear };
  }
  function save(o) {
    const keys = Object.keys(o.clear).sort().slice(-120); const c = {}; keys.forEach(k => { c[k] = 1; });
    try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, o, { clear: c }))); return true; } catch (e) { return false; }
  }
  // その日のステップを組む（復習・まちがい → 足りなければ「つづき」）
  function makeSteps(day) {
    const steps = [];
    const add = s => { if (steps.length < MAX && !steps.some(x => x.id === s.id)) steps.push(Object.assign({ base: metric(s.src, day), done: false }, s)); };
    const sec = obj(rd("tsubasa-math:v1:sec"));
    let mathDue = 0;
    if (sec) for (const r of Object.values(sec)) if (r && typeof r.due === "string" && r.due && r.due <= day) mathDue++;
    if (mathDue) { const k = Math.min(mathDue, 2); add({ id: "math-review", src: "math", icon: "🔁", label: `数学：復習 ${k}節`, href: "数学トレーナー.html#t10=review", need: k * 3 }); }
    const kits = KIT_APPS.filter(a => a.feats.some(f => Features.isOn(f)));
    for (const a of kits) {
      const ks = obj(rd("tsubasa-" + a.id + ":v1:sec")); let n = 0;
      if (ks) for (const r of Object.values(ks)) if (r && typeof r.due === "string" && r.due && r.due <= day) n++;
      if (n) add({ id: a.id + "-review", src: a.id, icon: "🔁", label: `${a.label}：復習 1単元`, href: a.file + "#t10=review", need: 3 });
    }
    if (Features.isOn("review")) {
      const an = obj(rd(COMMON_PREFIX + "review:anaume"));
      let n = 0;
      if (an) { n = n0(an.now); if (obj(an.by)) for (const [d, c] of Object.entries(an.by)) if (d <= day) n += n0(c); }
      if (n) { const k = Math.min(n, 10); add({ id: "anaume-review", src: "anaume", icon: "🔁", label: `穴埋め：復習 ${k}問`, href: "じぶん穴埋めトレーナー.html#review", need: k }); }
    }
    // 足りなければ「つづき」：数学のつぎの節 → 英語の土台 → 理科・国語・社会のまだの所
    if (steps.length < MIN) add({ id: "math-next", src: "math", icon: "▶", label: "数学：次の節を1つ", href: "数学トレーナー.html#t10=next", need: 3 });
    if (steps.length < MIN && (rd("dokugaku-eigo:v1:history") || rd("dokugaku-eigo:v1:words"))) add({ id: "eigo", src: "eigo", icon: "🔤", label: "英語の土台：単語 10問", href: "英語の土台トレーナー.html", need: 10 });
    for (const a of kits) if (steps.length < MIN) add({ id: a.id + "-pick", src: a.id, icon: "▶", label: `${a.label}：1単元`, href: a.file + "#t10=pick", need: 3 });
    return steps;
  }
  // 読むたびに、答えた数からクリアを決める
  function state(force) {
    const day = HomeData.todayKey();
    let o = load();
    if (force || o.day !== day || !o.steps.length) { o = Object.assign(o, { day, at: Date.now(), steps: makeSteps(day) }); save(o); }
    let changed = false;
    for (const s of o.steps) if (!s.done && metric(s.src, day) - s.base >= s.need) { s.done = true; changed = true; }
    const allDone = o.steps.length > 0 && o.steps.every(s => s.done);
    let justCleared = false;
    if (allDone && !o.clear[day]) { o.clear[day] = 1; changed = true; justCleared = true; }
    if (changed) save(o);
    return { day, steps: o.steps, allDone, justCleared, streak: streak(o.clear, day), total: Object.keys(o.clear).length };
  }
  function streak(clear, day) { let k = day, n = 0; if (!clear[k]) k = HubLogDay(k, -1); while (clear[k] && n < 3650) { n++; k = HubLogDay(k, -1); } return n; }
  function HubLogDay(k, n) { const [y, m, d] = k.split("-").map(Number); const x = new Date(y, m - 1, d); x.setDate(x.getDate() + n); const p = v => String(v).padStart(2, "0"); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; }
  function markDone(id) { const o = load(); const s = o.steps.find(x => x.id === id); if (!s) return false; s.done = true; save(o); return true; }
  const CHEERS = ["きょうの10分をクリアした！ けいけんちが あがった！", "クエスト達成！ この調子でいこう", "ミッション コンプリート！", "おつかれさま！ 小さな1歩が、一番強い"];
  function html() {
    const s = state(false);
    const doneN = s.steps.filter(x => x.done).length;
    const nextStep = s.steps.find(x => !x.done);
    const pct = s.steps.length ? Math.round(doneN / s.steps.length * 100) : 0;
    const rows = s.steps.map((x, i) => `
          <div class="flex items-center gap-2 py-1.5 ${i ? "border-t border-slate-700/60" : ""}">
            <span class="w-6 text-center">${x.done ? "✅" : escapeHTML(x.icon)}</span>
            ${x.done ? `<span class="grow text-sm text-slate-400 line-through">${escapeHTML(x.label)}</span>`
              : `<a href="${escapeHTML(x.href)}" class="t10-go grow text-sm font-bold text-white underline decoration-slate-600" data-title="${escapeHTML(x.label)}">${escapeHTML(x.label)}</a>
            <button type="button" class="t10-ok text-[11px] px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300" data-id="${escapeHTML(x.id)}" title="やり終えたのにチェックがつかないとき">✓ できた</button>`}
          </div>`).join("");
    return `
      <section id="t10-card" class="glass-card rounded-2xl p-4 border ${s.allDone ? "border-emerald-500/70" : "border-amber-500/60"}">
        <div class="flex flex-wrap items-center gap-3">
          <div class="text-base font-extrabold text-white">⏱ きょうの10分</div>
          <div class="text-xs text-slate-400">${doneN} / ${s.steps.length}</div>
          ${s.streak > 0 ? `<div class="text-sm font-bold text-amber-300">🔥 ${s.streak}日連続クリア</div>` : ""}
        </div>
        <div class="hub-bar" style="margin-top:8px"><div style="width:${pct}%"></div></div>
        ${s.allDone ? `<div id="t10-clear" class="mt-3 text-center"><div class="text-3xl">🎉</div><div class="text-sm font-bold text-emerald-300">${escapeHTML(CHEERS[(s.total + s.day.length) % CHEERS.length])}</div>
          <div class="text-[11px] text-slate-400 mt-1">ここからは自由に。明日はまた新しい10分ができます</div></div>`
          : `<a href="${escapeHTML(nextStep.href)}" id="t10-start" class="t10-go block text-center mt-3 py-3 rounded-xl font-black text-white" style="background:linear-gradient(135deg,#e11d48,#f59e0b)" data-title="${escapeHTML(nextStep.label)}">▶ ${doneN ? "続ける" : "始める"}：${escapeHTML(nextStep.label)}</a>`}
        <div class="mt-2">${rows}</div>
      </section>`;
  }
  function bind() {
    document.querySelectorAll("a.t10-go").forEach(a => a.addEventListener("click", () => HomeData.markOpened(a.getAttribute("href").split("#")[0], a.dataset.title)));
    document.querySelectorAll("button.t10-ok").forEach(b => b.addEventListener("click", () => { markDone(b.dataset.id); state(false); refresh(); }));
    if (location.hash === "#t10") { const c = document.getElementById("t10-card"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "start" }); try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* なくても動く */ } }
  }
  function refresh() { const c = document.getElementById("t10-card"); if (!c) return; c.outerHTML = html(); bind(); }
  return { KEY, state, html, bind, refresh, markDone, makeSteps, metric, load };
})();

function homeAgo(at) {
  const s = (Date.now() - at) / 1000;
  if (!(s >= 0)) return "";
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}分前`;
  if (s < 86400) return `${Math.round(s / 3600)}時間前`;
  const d = Math.round(s / 86400);
  return d === 1 ? "きのう" : `${d}日前`;
}

function buildHomeHTML(catalog) {
  const lessons = Array.isArray(catalog.lessons) ? catalog.lessons.filter(l => l && l.href && !l.hidden && (!l.feature || [].concat(l.feature).some(f => Features.isOn(f)))) : [];   // v1.6.0 feature はオンのときだけ
  const groupKey = l => l.kind || l.subject || "その他";
  const groups = (Array.isArray(catalog.kinds) ? catalog.kinds : Array.isArray(catalog.subjects) ? catalog.subjects : []).slice();
  // 目録の kinds に無い種類がレッスンにあれば、末尾に自動で追加
  lessons.forEach(l => { const name = groupKey(l); if (!groups.some(s => s.name === name)) groups.push({ name, icon: "📁" }); });
  const colorOf = name => {
    const i = groups.findIndex(g => g.name === name);
    const g = groups[i] || {};
    return STAGE_COLOR_PRESETS[g.color] || STAGE_COLOR_PRESETS[SUBJECT_COLOR_ORDER[Math.max(i, 0) % SUBJECT_COLOR_ORDER.length]];
  };
  const card = (l, extra) => `
          <a href="${escapeHTML(l.href)}" data-title="${escapeHTML(l.title || l.href)}" class="home-open btn-bounce text-left glass-card rounded-2xl p-4 border border-slate-700/80 hover:border-slate-500 transition flex flex-col justify-between gap-3 cursor-pointer">
            <div>
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="text-xs font-black ${colorOf(groupKey(l)).tag}">${escapeHTML(l.badge || groupKey(l))}</span>
                ${extra ? `<span class="text-[10px] text-slate-400">${escapeHTML(extra)}</span>` : ""}
              </div>
              <div class="font-extrabold text-sm text-white">${escapeHTML(l.title || l.href)}</div>
              ${l.note ? `<div class="text-[11px] text-slate-400 mt-1">${escapeHTML(l.note)}</div>` : ""}
            </div>
            <div class="flex justify-between text-[10px] text-slate-400">
              <span></span>
              <span class="text-slate-300 font-semibold">始める →</span>
            </div>
          </a>`;

  const groupsHTML = groups.map(g => {
    const items = lessons.filter(l => groupKey(l) === g.name);
    if (items.length === 0) return "";
    return `
      <section>
        <h2 class="text-base sm:text-lg font-extrabold text-white flex items-center gap-2 mb-1">
          <span>${escapeHTML(g.icon || "📁")} ${escapeHTML(g.name)}</span>
          <span class="text-xs font-normal text-slate-400">（${items.length}）</span>
        </h2>
        ${g.note ? `<p class="text-xs text-slate-400 mb-3">${escapeHTML(g.note)}</p>` : `<div class="mb-3"></div>`}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">${items.map(l => card(l)).join("")}
        </div>
      </section>`;
  }).join("");

  // 最近開いたもの（目録にあるものだけ。名前・説明は目録のものを使う）
  const recentItems = HomeData.recent().map(r => {
    const l = lessons.find(x => x.href === r.href);
    return l ? { l, at: r.at } : null;
  }).filter(Boolean).slice(0, 3);
  const recentHTML = recentItems.length ? `
      <section>
        <h2 class="text-base sm:text-lg font-extrabold text-white flex items-center gap-2 mb-3"><span>🕘 最近開いたもの</span></h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">${recentItems.map(x => card(x.l, homeAgo(x.at))).join("")}
        </div>
      </section>` : "";

  // v1.6.0 きょうの復習（「日をあけた復習」がオンのときだけ）
  let reviewHTML = "";
  if (Features.isOn("review") || KIT_APPS.some(a => a.feats.some(f => Features.isOn(f)))) {   // v1.7.0 理科などがオンでも出す
    const rc = readReviewCounts(HomeData.todayKey());
    const total = rc.reduce((a, x) => a + x.n, 0);
    reviewHTML = `<div id="home-review" class="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-700/70">
          <span class="text-sm font-bold ${total ? "text-amber-300" : "text-slate-300"}">📅 きょうの復習</span>
          ${rc.length ? rc.map(x => `<a href="${escapeHTML(x.href)}" class="home-open px-2.5 py-1 rounded-full ${x.n ? "bg-amber-500/20 border-amber-400/60 text-amber-100" : "bg-slate-800 border-slate-700 text-slate-400"} border text-xs" data-title="${escapeHTML(x.label)}">${escapeHTML(x.label)} <b>${x.n}${escapeHTML(x.unit)}</b></a>`).join("") : `<span class="text-xs text-slate-400">まだ記録がありません</span>`}
          ${total === 0 && rc.length ? `<span class="text-xs text-slate-400">きょうはありません 🎉</span>` : ""}
        </div>`;
  }
  // きょうの勉強
  const st = HomeData.studySummary();
  const chips = st.today.map(x => `<span class="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs text-slate-300">${escapeHTML(x.label)} <b class="text-white">${HomeData.fmt(x.t)}</b></span>`).join("");
  const studyHTML = `
      <section class="glass-card rounded-2xl p-4 border border-slate-700/80">
        <div class="flex flex-wrap items-end gap-4">
          <div class="text-sm text-slate-300">⏱ きょうの勉強 <b class="text-2xl font-black text-white">${HomeData.fmt(st.total)}</b></div>
          ${st.streak > 0 ? `<div class="text-sm font-bold text-amber-300">🔥 ${st.streak}日連続</div>` : ""}
          <div class="text-xs text-slate-400">この7日で ${HomeData.fmt(st.week)}</div>
        </div>
        <div class="flex flex-wrap gap-2 mt-3">${chips}</div>
        ${st.anaumeKnown ? "" : `<p class="text-[11px] text-slate-400 mt-3">※ 穴埋めの時間は、穴埋めトレーナー（v1.21.0 以降）を1回開くと出るようになります。</p>`}
        ${reviewHTML}
      </section>`;

  return `
  <header class="sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800 backdrop-blur-md">
    <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        ${catalog.logoImage
          ? `<img src="${escapeHTML(catalog.logoImage)}" alt="" width="40" height="40" class="w-10 h-10 rounded-xl border border-slate-700 shadow-lg" />`
          : `<div class="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20 font-black text-white text-lg">
          ${escapeHTML(catalog.logoText || "🏠")}
        </div>`}
        <div>
          <h1 class="font-extrabold text-base sm:text-lg tracking-tight text-white">${escapeHTML(catalog.title || "学習アプリ")}</h1>
          <p class="text-xs text-slate-400 hidden sm:block">${escapeHTML(catalog.subtitle || "")}</p>
        </div>
      </div>
      <button type="button" id="hub-gear" title="この端末の設定" aria-label="この端末の設定" class="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 text-lg flex items-center justify-center cursor-pointer">⚙</button>
    </div>
  </header>
  <main class="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
    <div id="home-view" class="space-y-6 animate-pop">
      ${Features.isOn("today") ? Today10.html() : ""}
      ${studyHTML}
      <div id="hub-slot"></div>
      ${recentHTML}
      ${groupsHTML || `<div class="glass-card rounded-2xl p-5 text-xs text-slate-300">目録（catalog.js）にレッスンがまだありません。</div>`}
    </div>
    <div id="hub-log-view" class="hidden"></div>
  </main>
  `;
}

// -------------------------------------------------------------------------
// 4-C. Study Hub の追加機能「Log」（学習記録・月次レポート）— v1.3.0
// -------------------------------------------------------------------------
// ・ホームの ⚙ で「追加機能」をオンにした端末だけに出る（初期はオフ。息子さんの端末は今までどおり）。
// ・各アプリの記録は「読むだけ」。書くのは共有キー tsubasa-common:v1:hub（この端末の設定・メモ・
//   最後に書き出した日）だけ。土台・長文・穴埋めの記録の形式やキーは変えない。
// ・読むもの（1日の区切りは朝3時。3本と同じ）
//     土台  dokugaku-eigo:v1:history  … 日ごとの t（秒）・a（答えた数）・c（正解）・n（初めて出た語）・ww（まちがえた語のID）
//           dokugaku-eigo:v1:deck     … 100語：words[id].s==='p' が関門合格＝「習得」、a がその日（日数）。days[日].n/ok
//           dokugaku-eigo:v1:sort     … 仕分けで「知ってる」(r:'k') にした語＝最初から知っていた語
//           dokugaku-eigo:v1:words    … IDを英語・意味に直すため
//     長文  dokugaku-chobun:v1:history … t・r（読んだ数）・q・qc
//     穴埋め tsubasa-common:v1:studytime:anaume … days{日:[秒, 答えた数]}
// ・書き出しJSON: { app:"study-hub-log", schema:1, range:{from,to}, days:{日付:{…}}, … }
//   単語と意味は入るが、教材の本文・例文は入れない。
const HubSettings = (() => {
  const KEY = COMMON_PREFIX + "hub";
  function get() {
    let r = null;
    try { r = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { r = null; }
    if (!r || typeof r !== "object" || Array.isArray(r)) r = {};
    const goal = Number(r.goal);
    const memo = {};
    if (r.memo && typeof r.memo === "object" && !Array.isArray(r.memo)) {
      for (const [k, v] of Object.entries(r.memo)) if (typeof v === "string" && k.length < 40) memo[k] = v.slice(0, 4000);
    }
    return {
      v: 1,
      extras: r.extras === true,
      goal: isFinite(goal) && goal >= 100 ? Math.min(Math.floor(goal), 100000) : 10000,
      lastExportTo: /^\d{4}-\d{2}-\d{2}$/.test(r.lastExportTo || "") ? r.lastExportTo : "",
      memo
    };
  }
  function set(patch) {
    const o = Object.assign(get(), patch || {});
    try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; }
  }
  return { get, set, KEY };
})();

const HubLog = (() => {
  const SCHEMA = 1;
  const RE = /^\d{4}-\d{2}-\d{2}$/;
  const E = "dokugaku-eigo:v1:", C = "dokugaku-chobun:v1:";
  const readJSON = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } };
  const obj = x => (x && typeof x === "object" && !Array.isArray(x)) ? x : null;
  const n0 = v => { v = Number(v); return isFinite(v) && v > 0 ? Math.min(Math.floor(v), 1e7) : 0; };
  const pad = n => String(n).padStart(2, "0");
  const keyOfNum = t => { const d = new Date(t * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  const numOfKey = k => { const [y, m, d] = k.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const addDays = (k, n) => keyOfNum(numOfKey(k) + n);
  const today = () => HomeData.todayKey();
  const str = (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);

  function wordInfo(w) {
    const ja = Array.isArray(w.meanings) ? w.meanings.map(m => m && m.ja).filter(Boolean).slice(0, 2).join("／") : "";
    const book = Array.isArray(w.units) && w.units[0] ? w.units[0].book : "";
    return { en: str(w.word, 60), ja: str(ja, 60), book: str(book, 40) };
  }
  // v1.12.0 英語・穴埋めのほかの教科（📊 Log に足す）
  const SUBS = [{ id: "math", label: "数学", key: "tsubasa-math:v1:history" }, ...KIT_APPS.map(a => ({ id: a.id, label: a.label, key: "tsubasa-" + a.id + ":v1:history" }))];
  function subDay(get) {
    const o = {};
    for (const x of SUBS) { const e = get(x.id) || {}; const a = n0(e.a); o[x.id] = { t: Math.min(n0(e.t), 86400), a, c: Math.min(n0(e.c), a) }; }
    return o;
  }
  function upto(sorted, k) { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= k) lo = m + 1; else hi = m; } return lo; }

  // この端末の記録から、期間の日ごとのデータを作る（読むだけ）
  function collect(from, to) {
    const hist = obj(readJSON(E + "history")) || {};
    const wl = readJSON(E + "words");
    const wmap = new Map();
    if (Array.isArray(wl)) for (const w of wl) if (w && typeof w.id === "string") wmap.set(w.id, w);
    const known = id => wmap.size === 0 || wmap.has(id);
    const info = id => { const w = wmap.get(id); return w ? wordInfo(w) : null; };
    const deck = obj(readJSON(E + "deck")) || {};
    const dw = obj(deck.words) || {}, dd = obj(deck.days) || {};
    const sort = obj(readJSON(E + "sort")) || {};
    const sw = obj(sort.words) || {};
    const ch = obj(readJSON(C + "history")) || {};
    const an = obj(readAnaumeStudy());
    const ad = (an && obj(an.days)) || {};
    // v1.12.0 数学・理科・国語・社会（日ごとの t・a・c）
    const subH = {};
    for (const x of SUBS) subH[x.id] = obj(readJSON(x.key)) || {};

    // 習得＝100語の関門に合格した日。最初から知っていた語＝仕分けで「知ってる」
    const passDay = new Map();
    for (const [id, e] of Object.entries(dw)) {
      if (e && e.s === "p" && typeof e.a === "number" && isFinite(e.a) && e.a >= 0 && known(id)) passDay.set(id, keyOfNum(Math.floor(e.a)));
    }
    const knownDay = new Map();
    for (const [id, e] of Object.entries(sw)) {
      if (e && e.r === "k" && !passDay.has(id) && known(id)) knownDay.set(id, (typeof e.d === "number" && e.d > 0) ? keyOfNum(Math.floor(e.d)) : "0000-00-00");
    }
    const passKeys = [...passDay.values()].sort(), knownKeys = [...knownDay.values()].sort();
    const passBy = {};
    for (const [id, k] of passDay) if (k >= from && k <= to) (passBy[k] = passBy[k] || []).push(id);

    const days = {};
    let k = from, guard = 0;
    while (k <= to && guard < 3700) {
      const h = obj(hist[k]) || {}, dk = obj(dd[k]) || {}, c = obj(ch[k]) || {};
      const a = Array.isArray(ad[k]) ? ad[k] : [];
      const ww = Array.isArray(h.ww) ? [...new Set(h.ww.filter(x => typeof x === "string"))] : [];
      days[k] = {
        sec: { eigo: Math.min(n0(h.t), 86400), chobun: Math.min(n0(c.t), 86400), anaume: Math.min(n0(a[0]), 86400) },
        words: { answered: n0(h.a), correct: Math.min(n0(h.c), n0(h.a)), new: n0(h.n) },
        deck: { answered: n0(dk.n), correct: Math.min(n0(dk.ok), n0(dk.n)) },
        chobun: { read: n0(c.r), q: n0(c.q), qc: Math.min(n0(c.qc), n0(c.q)) },
        anaume: { answered: n0(a[1]) },
        sub: subDay(id => obj(subH[id][k]) || {}),
        mastered: (passBy[k] || []).map(info).filter(Boolean),
        wrong: ww.map(info).filter(Boolean),
        total: { mastered: upto(passKeys, k), known: upto(knownKeys, k) }
      };
      k = addDays(k, 1); guard++;
    }
    // 100語のまちがい回数（日付が残らないので全期間の合計）
    const deckWrong = Object.entries(dw)
      .filter(([id, e]) => e && n0(e.ng) > 0 && wmap.has(id))
      .sort((x, y) => n0(y[1].ng) - n0(x[1].ng)).slice(0, 20)
      .map(([id, e]) => Object.assign(info(id), { ng: n0(e.ng) }));
    return { days, deckWrong };
  }

  function build(from, to, memo) {
    const s = HubSettings.get();
    const c = collect(from, to);
    return {
      app: "study-hub-log", schema: SCHEMA, coreVersion: CORE_VERSION,
      exportedAt: new Date().toISOString(), range: { from, to }, dayStartHour: 3,
      goal: s.goal, memo: typeof memo === "string" ? memo : "",
      days: c.days, deckWrongAllTime: c.deckWrong
    };
  }

  // 書き出したJSONを読み込むとき（PCで記事を書く用）。形がおかしいものは断る
  function sanitize(raw) {
    const o = obj(raw);
    if (!o || o.app !== "study-hub-log") throw new Error("Study Hub の Log で書き出したファイルではありません。");
    if (!(Number(o.schema) >= 1 && Number(o.schema) <= SCHEMA)) throw new Error("このファイルは新しい版の形式です。core.js を新しくしてください。");
    const wl = list => Array.isArray(list) ? list.filter(obj).slice(0, 2000).map(w => ({ en: str(w.en, 60), ja: str(w.ja, 60), book: str(w.book, 40) })).filter(w => w.en) : [];
    const days = {};
    const src = obj(o.days) || {};
    for (const k of Object.keys(src).filter(x => RE.test(x)).sort().slice(0, 3700)) {
      const d = obj(src[k]) || {};
      const g = x => obj(x) || {};
      days[k] = {
        sec: { eigo: n0(g(d.sec).eigo), chobun: n0(g(d.sec).chobun), anaume: n0(g(d.sec).anaume) },
        words: { answered: n0(g(d.words).answered), correct: n0(g(d.words).correct), new: n0(g(d.words).new) },
        deck: { answered: n0(g(d.deck).answered), correct: n0(g(d.deck).correct) },
        chobun: { read: n0(g(d.chobun).read), q: n0(g(d.chobun).q), qc: n0(g(d.chobun).qc) },
        anaume: { answered: n0(g(d.anaume).answered) },
        sub: subDay(id => g(g(d.sub)[id])),
        mastered: wl(d.mastered), wrong: wl(d.wrong),
        total: { mastered: n0(g(d.total).mastered), known: n0(g(d.total).known) }
      };
    }
    const keys = Object.keys(days);
    if (!keys.length) throw new Error("このファイルには日ごとの記録がありません。");
    const r = obj(o.range) || {};
    return {
      app: "study-hub-log", schema: SCHEMA, coreVersion: str(o.coreVersion, 20), exportedAt: str(o.exportedAt, 40),
      range: { from: RE.test(r.from) ? r.from : keys[0], to: RE.test(r.to) ? r.to : keys[keys.length - 1] }, dayStartHour: 3,
      goal: Number(o.goal) >= 100 ? Math.min(Math.floor(o.goal), 100000) : 10000,
      memo: typeof o.memo === "string" ? o.memo.slice(0, 4000) : "",
      days, deckWrongAllTime: Array.isArray(o.deckWrongAllTime) ? o.deckWrongAllTime.filter(obj).slice(0, 50).map(w => ({ en: str(w.en, 60), ja: str(w.ja, 60), book: str(w.book, 40), ng: n0(w.ng) })).filter(w => w.en) : []
    };
  }

  // 集計（この端末から作ったデータも、読み込んだファイルも同じ計算）
  function summarize(data) {
    const keys = Object.keys(data.days).sort();
    const s = { from: data.range.from, to: data.range.to, nDays: keys.length, active: 0,
      sec: { eigo: 0, chobun: 0, anaume: 0, all: 0 }, answered: 0, correct: 0, newWords: 0,
      deckAnswered: 0, deckCorrect: 0, read: 0, q: 0, qc: 0, anaumeAnswered: 0, mastered: 0, masteredList: [],
      goal: data.goal, worst: [], worstFromDeck: false, sub: {} };
    for (const x of SUBS) s.sub[x.id] = { label: x.label, t: 0, a: 0, c: 0, days: 0 };
    const wrong = new Map();
    for (const k of keys) {
      const d = data.days[k];
      const sub = obj(d.sub) || {};
      let subT = 0, subA = 0;
      for (const x of SUBS) { const e = obj(sub[x.id]) || {}; const q = s.sub[x.id]; q.t += n0(e.t); q.a += n0(e.a); q.c += n0(e.c); if (n0(e.t) >= 60 || n0(e.a) > 0) q.days++; subT += n0(e.t); subA += n0(e.a); }
      s.sec["sub"] = (s.sec["sub"] || 0) + subT;
      const sec = d.sec.eigo + d.sec.chobun + d.sec.anaume + subT;
      s.sec.eigo += d.sec.eigo; s.sec.chobun += d.sec.chobun; s.sec.anaume += d.sec.anaume; s.sec.all += sec;
      s.answered += d.words.answered; s.correct += d.words.correct; s.newWords += d.words.new;
      s.deckAnswered += d.deck.answered; s.deckCorrect += d.deck.correct;
      s.read += d.chobun.read; s.q += d.chobun.q; s.qc += d.chobun.qc; s.anaumeAnswered += d.anaume.answered;
      s.mastered += d.mastered.length; s.masteredList.push(...d.mastered);
      if (sec >= 60 || d.words.answered + d.deck.answered + d.chobun.q + d.anaume.answered + subA > 0) s.active++;
      for (const w of d.wrong) {
        const id = w.en + "\u0000" + w.ja;
        const x = wrong.get(id) || Object.assign({}, w, { days: 0 });
        x.days++; wrong.set(id, x);
      }
    }
    const last = keys.length ? data.days[keys[keys.length - 1]] : null;
    s.endMastered = last ? last.total.mastered : 0;
    s.endKnown = last ? last.total.known : 0;
    s.endTotal = s.endMastered + s.endKnown;
    s.startMastered = Math.max(0, s.endMastered - s.mastered);
    s.rate = s.goal ? Math.round(s.endTotal / s.goal * 1000) / 10 : 0;
    const allA = s.answered + s.deckAnswered, allC = s.correct + s.deckCorrect;
    s.allAnswered = allA;
    s.accuracy = allA ? Math.round(allC / allA * 100) : null;
    s.avgPerActive = s.active ? Math.round(s.sec.all / s.active) : 0;
    for (const x of SUBS) { const q = s.sub[x.id]; q.rate = q.a ? Math.round(q.c / q.a * 100) : null; }
    s.subList = SUBS.map(x => Object.assign({ id: x.id }, s.sub[x.id])).filter(q => q.t || q.a);
    s.worst = [...wrong.values()].sort((a, b) => b.days - a.days || a.en.localeCompare(b.en)).slice(0, 5);
    if (s.worst.length < 5 && Array.isArray(data.deckWrongAllTime)) {
      const have = new Set(s.worst.map(w => w.en + "\u0000" + w.ja));
      for (const w of data.deckWrongAllTime) {
        if (s.worst.length >= 5) break;
        if (have.has(w.en + "\u0000" + w.ja)) continue;
        s.worst.push(Object.assign({}, w, { fromDeck: true })); s.worstFromDeck = true;
      }
    }
    return s;
  }

  // 期間
  function firstDataKey() {
    const ks = [];
    const add = o => { if (o) for (const k of Object.keys(o)) if (RE.test(k)) ks.push(k); };
    add(obj(readJSON(E + "history"))); add(obj(readJSON(C + "history")));
    const an = obj(readAnaumeStudy()); add(an && obj(an.days));
    for (const x of SUBS) add(obj(readJSON(x.key)));   // v1.12.0
    ks.sort();
    return ks[0] || "";
  }
  function range(kind, a, b) {
    const t = today();
    const [y, m] = t.split("-").map(Number);
    if (kind === "today") return { from: t, to: t };
    if (kind === "week") {               // 月曜はじまり
      const dow = (new Date(numOfKey(t) * 864e5).getUTCDay() + 6) % 7;
      return { from: addDays(t, -dow), to: t };
    }
    if (kind === "lastMonth") {
      const ly = m === 1 ? y - 1 : y, lm = m === 1 ? 12 : m - 1;
      const from = `${ly}-${pad(lm)}-01`;
      return { from, to: addDays(`${y}-${pad(m)}-01`, -1) };
    }
    if (kind === "since") {
      const last = HubSettings.get().lastExportTo;
      let from = last ? addDays(last, 1) : (firstDataKey() || `${y}-${pad(m)}-01`);
      if (from > t) from = t;
      return { from, to: t };
    }
    if (kind === "custom" && RE.test(a || "") && RE.test(b || "")) {
      let from = a <= b ? a : b, to = a <= b ? b : a;
      if (numOfKey(to) - numOfKey(from) > 3660) from = addDays(to, -3660);
      return { from, to };
    }
    return { from: `${y}-${pad(m)}-01`, to: t };   // 今月
  }
  // 月まるごとなら "2026-12"、それ以外は "from_to"（ひとことメモの保存場所）
  function memoKey(from, to) {
    if (from.slice(8) === "01" && from.slice(0, 7) === to.slice(0, 7)) {
      const next = from.slice(5, 7) === "12" ? `${Number(from.slice(0, 4)) + 1}-01-01` : `${from.slice(0, 4)}-${pad(Number(from.slice(5, 7)) + 1)}-01`;
      if (to === addDays(next, -1) || (to === today() && to.slice(0, 7) === today().slice(0, 7))) return from.slice(0, 7);
    }
    return `${from}_${to}`;
  }

  // 文章づくり
  const num = v => Number(v || 0).toLocaleString("ja-JP");
  const md = d => { const [, m, dd] = d.split("-"); return `${Number(m)}/${Number(dd)}`; };
  function title(s) {
    if (s.from.slice(8) === "01" && s.from.slice(0, 7) === s.to.slice(0, 7)) return `${Number(s.from.slice(0, 4))}年${Number(s.from.slice(5, 7))}月の学習記録（${md(s.from)}〜${md(s.to)}）`;
    return s.from === s.to ? `${md(s.from)} の学習記録` : `学習記録（${s.from} 〜 ${s.to}）`;
  }
  function table(s) {
    const L = [];
    L.push("| 項目 | 数字 |", "|---|---|");
    L.push(`| 学習した日 | ${s.active}日 ／ ${s.nDays}日 |`);
    L.push(`| 学習時間 | ${HomeData.fmt(s.sec.all)}（学習した日の平均 ${HomeData.fmt(s.avgPerActive)}） |`);
    L.push(`| 時間の内訳 | 英語の土台 ${HomeData.fmt(s.sec.eigo)} ／ 英語の長文 ${HomeData.fmt(s.sec.chobun)} ／ 穴埋め ${HomeData.fmt(s.sec.anaume)}${(s.subList || []).map(q => ` ／ ${q.label} ${HomeData.fmt(q.t)}`).join("")} |`);
    L.push(`| この期間に習得（100語の関門に合格） | ${num(s.mastered)}語 |`);
    L.push(`| 累計の語数 | ${num(s.endTotal)}語（最初から知っていた ${num(s.endKnown)}語 ＋ 習得 ${num(s.endMastered)}語） |`);
    L.push(`| ${num(s.goal)}語までの達成率 | ${s.rate}% |`);
    L.push(`| 単語の正答率 | ${s.accuracy == null ? "—" : s.accuracy + "%"}（${num(s.allAnswered)}問） |`);
    if (s.read || s.q) L.push(`| 長文 | ${num(s.read)}本を読み、問題 ${num(s.q)}問中 ${num(s.qc)}問正解 |`);
    for (const q of s.subList || []) L.push(`| ${q.label} | ${q.days}日・${HomeData.fmt(q.t)}・${num(q.a)}問${q.rate == null ? "" : `（正答率 ${q.rate}%）`} |`);   // v1.12.0
    return L.join("\n");
  }
  function worstLines(s) {
    if (!s.worst.length) return "（この期間に間違えた単語はありません）";
    return s.worst.map((w, i) => `${i + 1}. ${w.en}（${w.ja || "—"}）… ${w.fromDeck ? `100語での間違い ${w.ng}回（全期間）` : `${w.days}日間違えた`}`).join("\n");
  }
  function markdown(s, memo) {
    return [`## ${title(s)}`, "", table(s), "", "### 苦手単語ワースト5", "", worstLines(s), "", "### ひとこと", "", (memo || "").trim() || "（ここに一言）", ""].join("\n");
  }
  function aiPrompt(s, memo) {
    return [
      "あなたは、学習の記録を読みやすい note 記事にする編集者です。",
      "下の「データ」と「ひとこと」だけをもとに、note 用の記事を 800〜1,200字 で書いてください。",
      "",
      "条件:",
      "- 連載「英検3級レベルから、自作アプリとAIで1万語へ」の月ごとの記録として書く",
      "- です・ます調。数字はデータのとおりに書き、増やしたり作ったりしない",
      "- 見出しは「今月の数字」「うまくいったこと・つまずいたこと」「苦手単語」「来月やること」の4つ",
      "- 「ひとこと」に書かれていない出来事や気持ちを作らない。足りないところは短くてよい",
      "- 苦手単語は、覚え方のコツを1つずつ添える",
      "- 数学・理科・国語・社会の行があれば、「今月の数字」の中で1〜2文だけふれる",
      "- 最後に、来月の目標を1行で",
      "",
      "データ:",
      `期間: ${s.from} 〜 ${s.to}`,
      table(s),
      "",
      "苦手単語ワースト5:",
      worstLines(s),
      "",
      "ひとこと:",
      (memo || "").trim() || "（なし）"
    ].join("\n");
  }
  function fileName(data) { return `学習ログ_${data.range.from}_${data.range.to}.json`; }

  return { build, collect, sanitize, summarize, range, memoKey, markdown, aiPrompt, title, fileName, today, _t: { keyOfNum, numOfKey, addDays } };
})();

// ---- 画面（ホームの ⚙ と、Log の画面） ----
const HubUI = (() => {
  const CSS = `
  .hub-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:8px 14px;border-radius:14px;border:1px solid #475569;background:#1e293b;color:#f1f5f9;font-weight:800;font-size:14px;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .hub-btn:active{transform:scale(.97)}
  .hub-btn.on{background:#0369a1;border-color:#38bdf8}
  .hub-btn.main{background:linear-gradient(135deg,#e11d48,#f59e0b);border-color:transparent;color:#fff}
  .hub-btn.small{min-height:36px;padding:4px 10px;font-size:12px}
  .hub-row{display:flex;flex-wrap:wrap;gap:8px}
  .hub-card{background:rgba(15,23,42,.78);border:1px solid rgba(71,85,105,.8);border-radius:18px;padding:14px}
  .hub-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  @media (min-width:700px){.hub-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
  .hub-num{font-size:24px;font-weight:900;color:#fff;line-height:1.2}
  .hub-lbl{font-size:11px;color:#94a3b8}
  .hub-sub{font-size:11px;color:#cbd5e1;margin-top:2px}
  .hub-bar{height:10px;border-radius:99px;background:#334155;overflow:hidden;margin-top:6px}
  .hub-bar>div{height:100%;background:linear-gradient(90deg,#22c55e,#facc15)}
  .hub-ta{width:100%;min-height:90px;border-radius:12px;border:1px solid #475569;background:#0f172a;color:#f1f5f9;padding:10px;font-size:16px;box-sizing:border-box}
  .hub-out{width:100%;min-height:160px;border-radius:12px;border:1px solid #334155;background:#020617;color:#cbd5e1;padding:10px;font-size:12px;font-family:ui-monospace,monospace;box-sizing:border-box}
  .hub-date{min-height:40px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#f1f5f9;padding:4px 8px;font-size:16px}
  .hub-ol{margin:0;padding-left:1.4em;font-size:14px;color:#e2e8f0}
  .hub-ol li{margin:3px 0}
  .hub-note{font-size:11px;color:#94a3b8}
  .hub-banner{background:#422006;border:1px solid #b45309;color:#fde68a;border-radius:12px;padding:8px 12px;font-size:12px}
  .hub-h{font-size:15px;font-weight:900;color:#fff;margin:0 0 8px}
  `;
  let st = { kind: "month", from: "", to: "", imported: null, out: "" };
  const $ = id => document.getElementById(id);

  function ensureStyle() {
    if ($("hub-style")) return;
    const el = document.createElement("style"); el.id = "hub-style"; el.textContent = CSS; document.head.appendChild(el);
  }
  function toast(msg, warn) { if (typeof showToast === "function" && $("toast-container")) showToast(msg, warn); else { const el = $("hub-toast"); if (el) { el.textContent = msg; el.style.opacity = "1"; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = "0"; }, 2600); } } }

  // v1.6.0 🧪 新しい機能（使うものだけオン）
  function featuresHTML() {
    const f = Features.get();
    const rows = Features.LIST.map(x => `
          <label style="display:flex;align-items:flex-start;gap:10px;font-size:14px;color:#e2e8f0;cursor:pointer;margin-top:8px">
            <input type="checkbox" class="feat-cb" data-feat="${x.id}" ${f.on[x.id] ? "checked" : ""} style="width:22px;height:22px;flex:none;margin-top:1px">
            <span><b>${x.icon} ${escapeHTML(x.name)}</b><br><span class="hub-note">${escapeHTML(x.note)}</span></span>
          </label>${x.id === "review" && f.on.review ? `
          <div style="display:flex;align-items:center;gap:8px;margin:6px 0 0 32px;font-size:13px;color:#cbd5e1">復習の間隔
            <select id="feat-iv" class="hub-date">${Object.entries(Features.PRESETS).map(([k, p]) => `<option value="${k}" ${f.iv === k ? "selected" : ""}>${escapeHTML(p.name)}</option>`).join("")}</select>
          </div>` : ""}`).join("");
    return `
        <div id="feat-box" style="margin-top:14px;padding-top:12px;border-top:1px solid #334155">
          <p class="hub-h">🧪 新しい機能（使うものだけオン）</p>
          <p class="hub-note">初めは全部オフです。オンにしたものだけ、アプリや一覧に出ます。記録は消えません（オフに戻すと見えなくなるだけ）。同期をオンにしていれば、ほかの端末にも同じ設定が届きます。数学トレーナーの復習の間隔は今までどおり（1→4→14日）です。</p>
          ${rows}
        </div>`;
  }
  // ホームの ⚙ パネルと「追加機能」の入口
  function renderSlot() {
    const slot = $("hub-slot"); if (!slot) return;
    const s = HubSettings.get();
    const fz = Features.get();
    slot.innerHTML = `
      ${!fz.seen && !Object.keys(fz.on).length ? `<div id="feat-hint" class="hub-banner" style="margin:0 0 10px;display:flex;flex-wrap:wrap;align-items:center;gap:8px">
        <span>🆕 新しい機能（社会・理科・国語、⏱ きょうの10分など）が入りました。右上の ⚙ の「🧪 新しい機能」から、使うものだけオンにできます（今は全部オフ）。</span>
        <button type="button" id="feat-hint-open" class="hub-btn small">⚙ 開く</button>
        <button type="button" id="feat-hint-close" class="hub-btn small">閉じる</button>
      </div>` : ""}
      <div id="sync-status" class="hub-note" style="margin:0 0 10px;display:none"></div>
      <div id="hub-panel" class="hub-card ${st.panel ? "" : "hidden"}" style="margin-bottom:12px">
        <p class="hub-h">⚙ この端末の設定</p>
        <label style="display:flex;align-items:center;gap:10px;font-size:14px;color:#e2e8f0;cursor:pointer">
          <input type="checkbox" id="hub-extras" ${s.extras ? "checked" : ""} style="width:22px;height:22px">
          追加機能（📊 Log：学習記録・月次レポート、👪 おうちの人の画面）を使う
        </label>
        <div style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;color:#cbd5e1">
          目標の語数 <input type="number" id="hub-goal" class="hub-date" style="width:110px" min="100" max="100000" step="100" value="${s.goal}"> 語
        </div>
        <p class="hub-note" style="margin-top:8px">この端末だけの設定です（ほかの端末や、息子さんの端末には影響しません）。学習の記録は変わりません。</p>
        ${featuresHTML()}
        <div id="sync-box"><p class="hub-note" style="margin-top:14px">☁ 同期：sync.js が見つかりません（index.html と同じ場所に置くと使えます）</p></div>
        <div id="tts-box" style="margin-top:14px"></div>
      </div>
      ${s.extras ? `
      <section>
        <h2 class="text-base sm:text-lg font-extrabold text-white flex items-center gap-2 mb-3"><span>🧰 追加機能</span></h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <a href="#log" id="hub-open-log" class="btn-bounce text-left glass-card rounded-2xl p-4 border border-slate-700/80 hover:border-slate-500 transition flex flex-col justify-between gap-3 cursor-pointer">
            <div>
              <div class="text-xs font-black text-sky-300 mb-1">Log</div>
              <div class="font-extrabold text-sm text-white">📊 学習記録・月次レポート</div>
              <div class="text-[11px] text-slate-400 mt-1">期間を選んで集計・記事のひな形とAI用の文をコピー・JSONで書き出し</div>
            </div>
            <div class="flex justify-between text-[10px] text-slate-400"><span></span><span class="text-slate-300 font-semibold">開く →</span></div>
          </a>
          <a href="#parent" id="hub-open-parent" class="btn-bounce text-left glass-card rounded-2xl p-4 border border-slate-700/80 hover:border-slate-500 transition flex flex-col justify-between gap-3 cursor-pointer">
            <div>
              <div class="text-xs font-black text-amber-300 mb-1">おうちの人</div>
              <div class="font-extrabold text-sm text-white">👪 おうちの人の画面</div>
              <div class="text-[11px] text-slate-400 mt-1">全部の教科の時間・答えた数・正答率と、いま「要復習」のところを1枚で（息子さんの記録も読むだけで見られる）</div>
            </div>
            <div class="flex justify-between text-[10px] text-slate-400"><span></span><span class="text-slate-300 font-semibold">開く →</span></div>
          </a>
        </div>
      </section>` : ""}`;
    const cb = $("hub-extras");
    cb.addEventListener("change", () => { HubSettings.set({ extras: cb.checked }); renderSlot(); });
    // v1.6.0 新しい機能：変えたらホームを作り直す（一覧・きょうの復習が変わるため）。⚙ は開いたまま
    const reopen = () => { try { sessionStorage.setItem("hub-panel-open", "1"); } catch (e) { /* なくても動く */ } location.reload(); };
    slot.querySelectorAll("input.feat-cb").forEach(el => el.addEventListener("change", () => { Features.toggle(el.dataset.feat, el.checked); Features.set({ seen: true }); reopen(); }));
    const fiv = $("feat-iv"); if (fiv) fiv.addEventListener("change", () => { Features.set({ iv: fiv.value }); toast("復習の間隔を「" + Features.PRESETS[fiv.value].name + "」にしました"); });
    const ho = $("feat-hint-open"); if (ho) ho.addEventListener("click", () => { Features.set({ seen: true }); st.panel = true; renderSlot(); const p = $("feat-box"); if (p && p.scrollIntoView) p.scrollIntoView({ block: "center" }); });
    const hc = $("feat-hint-close"); if (hc) hc.addEventListener("click", () => { Features.set({ seen: true }); renderSlot(); });
    const g = $("hub-goal");
    g.addEventListener("change", () => { const v = Math.floor(Number(g.value)); if (v >= 100 && v <= 100000) { HubSettings.set({ goal: v }); toast(`目標を ${v.toLocaleString("ja-JP")}語 にしました`); } else g.value = HubSettings.get().goal; });
    if (window.TsubasaSync) { try { window.TsubasaSync.render(); } catch (e) { console.error(e); } }   // v1.4.0 同期
    if (window.TsubasaTTS) { try { window.TsubasaTTS.renderSettings($("tts-box"), { dark: true }); } catch (e) { console.error(e); } }   // v1.5.0 読み上げ
  }
  function togglePanel() { st.panel = !st.panel; renderSlot(); }

  // Log の画面
  function currentData() {
    if (st.imported) return st.imported;
    const r = HubLog.range(st.kind, st.from, st.to);
    const memo = HubSettings.get().memo[HubLog.memoKey(r.from, r.to)] || "";
    return HubLog.build(r.from, r.to, memo);
  }
  function renderLog() {
    const v = $("hub-log-view"); if (!v) return;
    const data = currentData();
    const s = HubLog.summarize(data);
    const memoKey = HubLog.memoKey(data.range.from, data.range.to);
    const memo = st.imported ? data.memo : (HubSettings.get().memo[memoKey] || "");
    const kinds = [["month", "今月"], ["lastMonth", "先月"], ["week", "今週"], ["today", "今日"], ["since", "前回の書き出し以降"], ["custom", "期間を選ぶ"]];
    const last = HubSettings.get().lastExportTo;
    const card = (lbl, n, sub) => `<div class="hub-card"><div class="hub-lbl">${lbl}</div><div class="hub-num">${n}</div>${sub ? `<div class="hub-sub">${sub}</div>` : ""}</div>`;
    const num = x => Number(x || 0).toLocaleString("ja-JP");
    v.innerHTML = `
      <div class="space-y-4">
        <div class="hub-row" style="align-items:center;justify-content:space-between">
          <h2 class="text-lg font-extrabold text-white">📊 Log <span class="text-xs font-normal text-slate-400">学習記録・月次レポート</span></h2>
          <a href="#" id="hub-back" class="hub-btn small">← ホーム</a>
        </div>
        ${st.imported ? `<div class="hub-banner">📂 読み込んだファイル（${escapeHTML(data.range.from)}〜${escapeHTML(data.range.to)}）を表示しています。この端末の記録ではありません。 <button type="button" id="hub-unimport" class="hub-btn small" style="margin-left:6px">この端末の記録に戻す</button></div>` : `
        <div class="hub-card">
          <div class="hub-row">${kinds.map(([k, l]) => `<button type="button" class="hub-btn small hub-kind ${st.kind === k ? "on" : ""}" data-k="${k}">${l}</button>`).join("")}</div>
          ${st.kind === "custom" ? `<div class="hub-row" style="margin-top:10px;align-items:center;font-size:13px;color:#cbd5e1">
            <input type="date" id="hub-from" class="hub-date" value="${escapeHTML(data.range.from)}"> 〜 <input type="date" id="hub-to" class="hub-date" value="${escapeHTML(data.range.to)}">
          </div>` : ""}
          <p class="hub-note" style="margin-top:8px">期間：${escapeHTML(data.range.from)} 〜 ${escapeHTML(data.range.to)}（${s.nDays}日）${st.kind === "since" ? (last ? `／前回の書き出しは ${escapeHTML(last)} まで` : "／まだ書き出したことがないので、記録の最初から") : ""}</p>
        </div>`}
        <div class="hub-grid">
          ${card("学習した日", `${s.active}<span class="text-sm">日</span>`, `${s.nDays}日のうち`)}
          ${card("学習時間", HomeData.fmt(s.sec.all), `学習した日の平均 ${HomeData.fmt(s.avgPerActive)}`)}
          ${card("習得（関門に合格）", `${num(s.mastered)}<span class="text-sm">語</span>`, "この期間")}
          ${card("単語の正答率", s.accuracy == null ? "—" : `${s.accuracy}<span class="text-sm">%</span>`, `${num(s.allAnswered)}問`)}
        </div>
        <div class="hub-card">
          <div class="hub-lbl">累計（期間の最後の日）</div>
          <div class="hub-num">${num(s.endTotal)} <span class="text-sm">／ ${num(s.goal)}語（${s.rate}%）</span></div>
          <div class="hub-bar"><div style="width:${Math.min(100, s.rate)}%"></div></div>
          <div class="hub-sub">最初から知っていた ${num(s.endKnown)}語（仕分けで「知ってる」）＋ 習得 ${num(s.endMastered)}語（100語の関門に合格）</div>
          <div class="hub-sub">時間の内訳：英語の土台 ${HomeData.fmt(s.sec.eigo)} ／ 英語の長文 ${HomeData.fmt(s.sec.chobun)} ／ 穴埋め ${HomeData.fmt(s.sec.anaume)}${(s.subList || []).map(q => ` ／ ${escapeHTML(q.label)} ${HomeData.fmt(q.t)}`).join("")}${s.read || s.q ? `　長文 ${num(s.read)}本・問題 ${num(s.qc)}/${num(s.q)}` : ""}</div>
          ${(s.subList || []).length ? `<div class="hub-sub">${s.subList.map(q => `${escapeHTML(q.label)} ${q.days}日・${num(q.a)}問${q.rate == null ? "" : `・正答率 ${q.rate}%`}`).join(" ／ ")}</div>` : ""}
        </div>
        <div class="hub-card">
          <p class="hub-h">😵 苦手単語ワースト5</p>
          ${s.worst.length ? `<ol class="hub-ol">${s.worst.map(w => `<li><b>${escapeHTML(w.en)}</b>（${escapeHTML(w.ja || "—")}）<span class="hub-note"> … ${w.fromDeck ? `100語での間違い ${w.ng}回（全期間）` : `${w.days}日間違えた`}</span></li>`).join("")}</ol>` : `<p class="hub-note">この期間に間違えた単語はありません。</p>`}
          ${s.worstFromDeck ? `<p class="hub-note" style="margin-top:6px">※ 「今日の100語」の間違いは日付が残らないため、足りない分を全期間の回数で埋めています。</p>` : ""}
        </div>
        <div class="hub-card">
          <p class="hub-h">✏️ ひとこと（記事に入ります）</p>
          <textarea id="hub-memo" class="hub-ta" placeholder="今月がんばったこと、つまずいたこと、気づいたことなど" ${st.imported ? "readonly" : ""}>${escapeHTML(memo)}</textarea>
          ${st.imported ? "" : `<p class="hub-note">この端末に自動で保存されます（期間ごと）。</p>`}
        </div>
        <div class="hub-card">
          <p class="hub-h">📋 コピー・書き出し</p>
          <div>
            <div class="hub-row">
              <button type="button" id="hub-copy-md" class="hub-btn main">📝 記事のひな形をコピー</button>
              <button type="button" id="hub-copy-ai" class="hub-btn main">🤖 AIに頼む文をコピー</button>
            </div>
            <div class="hub-row" style="margin-top:8px">
              ${st.imported ? "" : `<button type="button" id="hub-export" class="hub-btn">💾 この期間をJSONで書き出す</button>`}
              <label class="hub-btn" style="cursor:pointer">📂 JSONを読み込んで見る<input type="file" id="hub-import" accept=".json,application/json" class="hidden"></label>
            </div>
          </div>
          <textarea id="hub-out" class="hub-out" style="margin-top:10px" readonly placeholder="上のボタンを押すと、ここに文章が出てコピーされます">${escapeHTML(st.out || "")}</textarea>
          <p class="hub-note">コピーできなかったときは、上の枠を長押しして全部選んでコピーしてください。</p>
        </div>
        <p class="hub-note">数え方：1日の区切りは朝3時。「学習した日」は、合計1分以上か、1問以上答えた日。「習得」は今日の100語の関門に合格した語（書けなくても、2秒で日本語が出ればよい）。累計は、関門の合格日と仕分けの日から数えています。</p>
        <div id="hub-toast" style="position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#0f172a;border:1px solid #f59e0b;color:#fde68a;padding:10px 16px;border-radius:14px;font-size:13px;font-weight:800;opacity:0;transition:opacity .3s;pointer-events:none;z-index:60"></div>
      </div>`;
    bindLog(s, data, memoKey);
  }
  function setOut(text) { st.out = text; const o = $("hub-out"); if (o) o.value = text; }
  async function copy(text) {
    setOut(text);
    try { if (navigator.clipboard && window.isSecureContext !== false) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* 下の方法へ */ }
    try { const o = $("hub-out"); o.focus(); o.select(); o.setSelectionRange(0, text.length); const ok = document.execCommand("copy"); o.blur(); return ok; } catch (e) { return false; }
  }
  function download(name, text) {
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function memoNow(data) { const m = $("hub-memo"); return m ? m.value : data.memo; }
  function bindLog(s, data, memoKey) {
    $("hub-back").addEventListener("click", ev => { ev.preventDefault(); close(); });
    document.querySelectorAll(".hub-kind").forEach(b => b.addEventListener("click", () => {
      st.kind = b.dataset.k; st.out = "";
      if (st.kind === "custom" && !st.from) { const r = HubLog.range("month"); st.from = r.from; st.to = r.to; }
      renderLog();
    }));
    const f = $("hub-from"), t = $("hub-to");
    const onDate = () => { st.from = f.value; st.to = t.value; st.out = ""; renderLog(); };
    if (f) f.addEventListener("change", onDate);
    if (t) t.addEventListener("change", onDate);
    const m = $("hub-memo");
    if (m && !st.imported) {
      let timer = null;
      const save = () => { const all = HubSettings.get().memo; if (m.value.trim()) all[memoKey] = m.value.slice(0, 4000); else delete all[memoKey]; HubSettings.set({ memo: all }); };
      m.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(save, 600); });
      m.addEventListener("blur", save);
    }
    $("hub-copy-md").addEventListener("click", async () => { const ok = await copy(HubLog.markdown(s, memoNow(data))); toast(ok ? "記事のひな形をコピーしました" : "下の枠から手でコピーしてください", !ok); });
    $("hub-copy-ai").addEventListener("click", async () => { const ok = await copy(HubLog.aiPrompt(s, memoNow(data))); toast(ok ? "AIに頼む文をコピーしました。Gemini や Claude に貼ってください" : "下の枠から手でコピーしてください", !ok); });
    const ex = $("hub-export");
    if (ex) ex.addEventListener("click", () => {
      const d = Object.assign({}, data, { memo: memoNow(data), exportedAt: new Date().toISOString() });
      download(HubLog.fileName(d), JSON.stringify(d, null, 1));
      const prev = HubSettings.get().lastExportTo;
      if (!prev || d.range.to > prev) HubSettings.set({ lastExportTo: d.range.to });
      toast("書き出しました（ファイルアプリ／ダウンロードに保存されます）");
    });
    $("hub-import").addEventListener("change", ev => {
      const file = ev.target.files && ev.target.files[0]; if (!file) return;
      const rd = new FileReader();
      rd.onload = () => {
        try { st.imported = HubLog.sanitize(JSON.parse(String(rd.result || ""))); st.out = ""; renderLog(); toast("読み込みました（この端末の記録は変わりません）"); }
        catch (e) { toast(e && e.message && /[ぁ-ん]/.test(e.message) ? e.message : "JSONとして読めませんでした", true); }
      };
      rd.readAsText(file);
    });
    const un = $("hub-unimport");
    if (un) un.addEventListener("click", () => { st.imported = null; st.out = ""; renderLog(); });
  }

  function open() {
    const home = $("home-view"), v = $("hub-log-view");
    if (!home || !v) return;
    if (!HubSettings.get().extras) { if (location.hash === "#log" || location.hash === "#parent") history.replaceState(null, "", location.pathname + location.search); return; }
    home.classList.add("hidden"); v.classList.remove("hidden");
    if (location.hash === "#parent") openParent(v); else renderLog();
    window.scrollTo(0, 0);
  }
  // v1.12.0 👪 おうちの人の画面（parent.js を読みこむ。無ければそう出す）
  function openParent(v) {
    const go = () => { try { window.TsubasaParent.render(v, close); } catch (e) { console.error(e); } };
    if (window.TsubasaParent) { go(); return; }
    v.innerHTML = `<div class="hub-card"><p class="hub-note">読み込み中…</p></div>`;
    const sc = document.createElement("script");
    sc.src = "parent.js?v=1.5.6";
    sc.onload = () => { if (location.hash === "#parent") go(); };
    sc.onerror = () => { v.innerHTML = `<div class="hub-card space-y-3"><p class="hub-note">parent.js が見つかりません。index.html と同じ場所に置くと、おうちの人の画面が使えます。</p><a href="#" id="hub-back" class="hub-btn small">← ホーム</a></div>`; const b = $("hub-back"); if (b) b.addEventListener("click", ev => { ev.preventDefault(); close(); }); };
    document.head.appendChild(sc);
  }
  function close() {
    const h = location.hash;
    if (h === "#log" || h === "#parent") { history.back(); setTimeout(() => { if (location.hash === h) { history.replaceState(null, "", location.pathname + location.search); show(); } }, 300); }
    else show();
  }
  function show() {
    const home = $("home-view"), v = $("hub-log-view");
    if (!home || !v) return;
    v.classList.add("hidden"); v.innerHTML = ""; home.classList.remove("hidden");
  }
  function route() { if (location.hash === "#log" || location.hash === "#parent") open(); else show(); }
  function mount() {
    ensureStyle();
    try { if (sessionStorage.getItem("hub-panel-open") === "1") { sessionStorage.removeItem("hub-panel-open"); st.panel = true; } } catch (e) { /* なくても動く */ }   // v1.6.0
    renderSlot();
    const gear = $("hub-gear");
    if (gear) gear.addEventListener("click", togglePanel);
    window.addEventListener("hashchange", route);
    route();
  }
  return { mount, renderLog, _state: () => st };
})();


function startHome() {
  const catalog = window.CATALOG;
  if (catalog.title) document.title = catalog.title;
  document.body.insertAdjacentHTML("afterbegin", buildHomeHTML(catalog));
  // 押したものを「最近開いたもの」に記録（リンクはそのまま開く）
  document.querySelectorAll("a.home-open").forEach(a => a.addEventListener("click", () => HomeData.markOpened(a.getAttribute("href"), a.dataset.title)));
  if (Features.isOn("today")) { try { Today10.bind(); } catch (e) { console.error(e); } }   // v1.13.0 きょうの10分
  try { HubUI.mount(); } catch (e) { console.error(e); }   // v1.3.0 ⚙ と追加機能（失敗してもホームは使える）
  // v1.4.0 端末どうしの同期（sync.js が無い・読めないときは何もしない）
  try {
    const sc = document.createElement("script");
    sc.src = "sync.js?v=1.13.1";
    sc.onload = () => { try { window.TsubasaSync.home(); } catch (e) { console.error(e); } };
    document.head.appendChild(sc);
  } catch (e) { console.error(e); }
  // v1.5.0 英語の読み上げの設定（tts.js が無い・読めないときは何もしない。ホームでは左下のボタンは出さない）
  try {
    const tt = document.createElement("script");
    tt.src = "tts.js";
    tt.setAttribute("data-tts-toggle", "off");
    tt.onload = () => { try { const b = document.getElementById("tts-box"); if (b) window.TsubasaTTS.renderSettings(b, { dark: true }); } catch (e) { console.error(e); } };
    document.head.appendChild(tt);
  } catch (e) { console.error(e); }
  // ほかのアプリから「戻る」で来たとき、表示を新しくする
  window.addEventListener("pageshow", ev => { if (ev.persisted) location.reload(); });
}

function startApp() {
  if (!LESSON && window.CATALOG) {
    startHome();
    return;
  }
  if (!LESSON || !Array.isArray(LESSON.stages) || !Array.isArray(LESSON.questions)) {
    showFatalError("レッスンデータ（lesson_〜.js）が読み込めていません。HTMLと同じフォルダに core.js・core.css・レッスンデータのファイルがそろっているか確認してください。");
    return;
  }
  if (LESSON.pageTitle || LESSON.title) document.title = LESSON.pageTitle || LESSON.title;
  document.body.insertAdjacentHTML("afterbegin", buildAppHTML());
  try { const f = decodeURIComponent((location.pathname || "").split("/").pop() || ""); if (f) HomeData.markOpened(f, LESSON.title || f); } catch (e) { /* 記録できなくても動く */ }
  loadStateFromStorage();
  setupKeyboardShortcuts();
  selectStageTab(appState.activeStage);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startApp);
} else {
  startApp();
}

// -------------------------------------------------------------------------
// 5. ダッシュボード＆設定UI制御
// -------------------------------------------------------------------------
function selectStageTab(stageNum) {
  const stage = getStage(stageNum);
  if (!stage) {
    showToast(`🚧 ${stageLabel(stageNum)} は現在準備中です`, true);
    return;
  }

  appState.activeStage = stageNum;
  saveStateToStorage();

  // タブのアクティブ見た目更新
  getStages().forEach(s => {
    const tabBtn = document.getElementById(`tab-stage-${s.num}`);
    if (!tabBtn) return;
    if (s.num === stageNum) {
      tabBtn.className = `px-3 py-1.5 rounded-lg text-xs font-bold ${stageColor(s.num).tab} text-white shadow transition`;
    } else {
      tabBtn.className = "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:text-white transition";
    }
  });

  // ヘッダーと診断ボタンのステージ別表示更新
  const col = stageColor(stageNum);
  const label = stageLabel(stageNum);
  const lessonCount = stage.lessons.length;
  const badgeEl = document.getElementById("header-stage-badge");
  badgeEl.textContent = label;
  badgeEl.className = `text-[11px] font-bold px-2 py-0.5 rounded-full ${col.badge}`;
  document.getElementById("header-logo-box").className =
    `w-10 h-10 rounded-xl bg-gradient-to-br ${col.logo} flex items-center justify-center shadow-lg font-black text-white text-lg`;
  document.getElementById("header-subtitle").textContent = stage.subtitle || "";
  document.getElementById("status-stage-label").textContent = `${label} 習得ステータス`;
  const diagBtn = document.getElementById("diagnostic-start-btn");
  diagBtn.innerHTML = `<span>🔍</span> 通し診断 (L1→${lessonCount})`;
  diagBtn.className = `btn-bounce py-2.5 px-3 rounded-xl ${col.diag} font-extrabold text-xs shadow-lg flex items-center justify-center gap-1.5`;

  showDashboard();
}

function setTheme(theme) {
  appState.selectedTheme = theme;
  saveStateToStorage();
  updateThemeButtonsUI();
}

function updateThemeButtonsUI() {
  document.querySelectorAll(".theme-btn").forEach(btn => {
    const t = btn.getAttribute("data-theme");
    if (t === appState.selectedTheme) {
      btn.className = btn.className
        .replace(/bg-slate-800|text-slate-300|hover:bg-slate-700|border-slate-700/g, "")
        .trim() + " bg-indigo-600 text-white border-indigo-400/50 shadow";
    } else {
      btn.className = btn.className
        .replace(/bg-indigo-600|text-white|border-indigo-400\/50|border-indigo-400\/40|shadow/g, "")
        .trim() + " bg-slate-800 text-slate-300 hover:bg-slate-700 border-slate-700";
    }
  });

  const themeQuestBtn = document.getElementById("theme-quest-start-btn");
  if (themeQuestBtn) {
    if (appState.selectedTheme === "ALL") {
      themeQuestBtn.innerHTML = `<span>🎲</span> ランダム12問`;
    } else {
      themeQuestBtn.innerHTML = `<span>⚔️</span> ${escapeHTML(appState.selectedTheme)}12問`;
    }
  }
}

function setInputMode(mode) {
  appState.inputMode = mode;
  saveStateToStorage();
  updateInputModeUI();
}

function updateInputModeUI() {
  const choiceBtn = document.getElementById("mode-choice-btn");
  const typingBtn = document.getElementById("mode-typing-btn");
  if (!choiceBtn || !typingBtn) return;

  if (appState.inputMode === "choice") {
    choiceBtn.className = "py-1.5 px-2 rounded-lg text-xs font-bold bg-emerald-600 text-white transition";
    typingBtn.className = "py-1.5 px-2 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition";
  } else {
    choiceBtn.className = "py-1.5 px-2 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition";
    typingBtn.className = "py-1.5 px-2 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 transition";
  }
}

function showDashboard() {
  document.getElementById("dashboard-view").classList.remove("hidden");
  document.getElementById("quiz-view").classList.add("hidden");
  document.getElementById("result-view").classList.add("hidden");
  renderDashboard();
  bringToTop();
}

function getLessonStats(stageNum, lessonId) {
  const qs = allQuestions().filter(q => qStage(q) === stageNum && q.lesson === lessonId);
  let attemptedQs = 0;
  let totalAttempts = 0;
  let totalCorrect = 0;

  qs.forEach(q => {
    const h = appState.history[q.id];
    if (h && h.attempts > 0) {
      attemptedQs++;
      totalAttempts += h.attempts;
      totalCorrect += h.correct;
    }
  });

  const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
  return {
    totalQs: qs.length,
    attemptedQs,
    accuracy
  };
}

function renderDashboard() {
  const stageNum = appState.activeStage;
  const lessonsList = getStageLessons(stageNum);
  const stageQuestions = allQuestions().filter(q => qStage(q) === stageNum);
  const label = stageLabel(stageNum);

  document.getElementById("map-heading-title").textContent = `🗺️ ${label} 全${lessonsList.length}レッスン 弱点マップ`;

  // アクティブステージの全体集計
  let totalAttempts = 0;
  let totalCorrect = 0;
  let weakCount = 0;

  stageQuestions.forEach(q => {
    const h = appState.history[q.id];
    if (h && h.attempts > 0) {
      totalAttempts += h.attempts;
      totalCorrect += h.correct;
      if (h.lastWrong || (h.correct / h.attempts) < 0.75) { // 弱点特訓に出る問題と同じ
        weakCount++;
      }
    }
  });

  const overallAcc = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
  document.getElementById("overall-accuracy").textContent = overallAcc !== null ? `${overallAcc}%` : "--%";
  document.getElementById("total-solved-count").textContent = totalAttempts;
  document.getElementById("weak-pool-count").textContent = weakCount;

  const progressBar = document.getElementById("overall-progress-bar");
  progressBar.style.width = overallAcc !== null ? `${overallAcc}%` : "0%";

  // ランク称号更新
  const rankBadge = document.getElementById("rank-badge");
  if (totalAttempts === 0) {
    rankBadge.textContent = "見習い冒険者 Lv.1";
  } else if (overallAcc >= 90 && totalAttempts >= 36) {
    rankBadge.textContent = `👑 ${label} マスター`;
  } else if (overallAcc >= 80) {
    rankBadge.textContent = "⚔️ 上級スタンド使い";
  } else if (overallAcc >= 60) {
    rankBadge.textContent = "🛡️ 歴戦のライダー";
  } else {
    rankBadge.textContent = "🔥 修行中の勇者";
  }

  // レッスンカード描画
  const grid = document.getElementById("lesson-grid");
  grid.innerHTML = "";
  const lessonTagColor = stageColor(stageNum).tag;

  lessonsList.forEach(lesson => {
    const stats = getLessonStats(stageNum, lesson.id);
    let statusBorder = "border-slate-700/80 hover:border-slate-500";
    let statusBadge = `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">未挑戦</span>`;
    let barColor = "bg-slate-700";
    let barWidth = "0%";

    if (stats.accuracy !== null) {
      barWidth = `${stats.accuracy}%`;
      if (stats.accuracy >= 85) {
        statusBorder = "border-emerald-500/40 hover:border-emerald-400";
        statusBadge = `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">定着 ${stats.accuracy}%</span>`;
        barColor = "bg-emerald-500";
      } else if (stats.accuracy >= 60) {
        statusBorder = "border-amber-400/50 hover:border-amber-300";
        statusBadge = `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">要確認 ${stats.accuracy}%</span>`;
        barColor = "bg-amber-400";
      } else {
        statusBorder = "border-rose-500/60 hover:border-rose-400";
        statusBadge = `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">抜けあり ${stats.accuracy}%</span>`;
        barColor = "bg-rose-500";
      }
    }

    const card = document.createElement("div");
    card.className = `btn-bounce text-left glass-card rounded-2xl p-4 border ${statusBorder} transition flex flex-col justify-between gap-3 cursor-pointer`;
    card.onclick = () => startLessonQuiz(stageNum, lesson.id);

    card.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-xs font-black ${lessonTagColor}">LESSON ${lesson.id}</span>
          <div class="flex items-center gap-1.5">
            <button type="button" onclick="event.stopPropagation(); openLessonGuide(${stageNum}, ${lesson.id})" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400/50 text-[11px] font-bold text-amber-300 transition">
              📖 要点
            </button>
            ${statusBadge}
          </div>
        </div>
        <div class="font-extrabold text-sm text-white">${lesson.title}</div>
        <div class="text-[11px] text-slate-400 mt-1 line-clamp-1">${lesson.topics}</div>
      </div>

      <div class="space-y-1.5">
        <div class="flex justify-between text-[10px] text-slate-400">
          <span>演習済: ${stats.attemptedQs} / ${stats.totalQs} 問</span>
          <span class="text-slate-300 font-semibold">クリックで特訓 →</span>
        </div>
        <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div class="h-full ${barColor} transition-all duration-500" style="width: ${barWidth}"></div>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// -------------------------------------------------------------------------
// 6. 出題ロジック（通し診断 / 単元別 / 作品別 / 弱点特訓）
// -------------------------------------------------------------------------
function filterBySelectedTheme(pool) {
  if (appState.selectedTheme === "ALL") return pool;
  const filtered = pool.filter(q => q.theme === appState.selectedTheme);
  return filtered.length > 0 ? filtered : pool;
}

// ① 通し診断（アクティブステージの全レッスンから1問ずつ出題）
function startDiagnosticQuiz() {
  const stageNum = appState.activeStage;
  const lessonsList = getStageLessons(stageNum);
  const selected = [];
  lessonsList.forEach(l => {
    const pool = filterBySelectedTheme(
      allQuestions().filter(q => qStage(q) === stageNum && q.lesson === l.id)
    );
    if (pool.length > 0) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      selected.push(picked);
    }
  });
  const themeTag = appState.selectedTheme === "ALL" ? "" : ` [${appState.selectedTheme}]`;
  launchQuizSession(stageNum, `🔍 ${stageLabel(stageNum)} 通し診断 (L1→L${lessonsList.length})${themeTag}`, selected, false);
}

// ② 単元別特訓（指定ステージ・レッスンの問題を出題：選択テーマを優先）
function startLessonQuiz(stageNum, lessonId) {
  const lessonsList = getStageLessons(stageNum);
  const lessonObj = lessonsList.find(l => l.id === lessonId);
  const basePool = allQuestions().filter(q => qStage(q) === stageNum && q.lesson === lessonId);
  let pool = [];

  if (appState.selectedTheme !== "ALL") {
    const themed = shuffleArray(basePool.filter(q => q.theme === appState.selectedTheme));
    const others = shuffleArray(basePool.filter(q => q.theme !== appState.selectedTheme));
    pool = [...themed, ...others];
  } else {
    pool = shuffleArray(basePool);
  }

  // 並べ替え問題がある単元は、穴埋め → 並べ替えの順に出して無理なく進める
  if (pool.some(q => q.type === "reorder")) {
    pool = [...pool.filter(q => q.type !== "reorder"), ...pool.filter(q => q.type === "reorder")];
  }

  // 苦手単元（正答率80%未満）の復習開始時は要点カードを自動で開く
  const stats = getLessonStats(stageNum, lessonId);
  const isWeakLesson = stats.accuracy !== null && stats.accuracy < 80;
  const themeTag = appState.selectedTheme === "ALL" ? "" : ` [${appState.selectedTheme}優先]`;
  launchQuizSession(stageNum, `📘 S${stageNum} L${lessonId}: ${lessonObj.title}${themeTag}`, pool, isWeakLesson);
}

// ②-B 作品別横断クエスト（選んだ作品テーマの問題だけで全ステージから12問連続出題）
function startThemeCrossQuiz() {
  const stageNum = appState.activeStage;
  if (appState.selectedTheme === "ALL") {
    const selected = shuffleArray([...allQuestions()]).slice(0, 12);
    launchQuizSession(stageNum, "🎲 全ステージ横断 ランダム12問", selected, false);
    return;
  }

  const themedAll = allQuestions().filter(q => q.theme === appState.selectedTheme);
  // アクティブステージの問題を優先しつつ、他ステージの同作品問題も混ぜて12問確保
  const currentStageThemed = shuffleArray(themedAll.filter(q => qStage(q) === stageNum));
  const otherStageThemed = shuffleArray(themedAll.filter(q => qStage(q) !== stageNum));
  const selected = [...currentStageThemed, ...otherStageThemed].slice(0, 12);

  launchQuizSession(stageNum, `⚔️ 作品別横断クエスト [${appState.selectedTheme} 12問]`, selected, false);
}

// ③ 弱点・ミス特訓（アクティブステージの間違えた問題・正答率が低い問題を優先出題）
function startWeaknessQuiz() {
  const stageNum = appState.activeStage;
  const stagePool = allQuestions().filter(q => qStage(q) === stageNum);
  let weakQs = stagePool.filter(q => {
    const h = appState.history[q.id];
    return h && h.attempts > 0 && (h.lastWrong || (h.correct / h.attempts) < 0.75);
  });

  if (weakQs.length === 0) {
    showToast(`✨ ${stageLabel(stageNum)} に苦手ストックはまだありません！まずは通し診断や単元演習に挑戦しよう`);
    return;
  }

  if (appState.selectedTheme !== "ALL") {
    const themedWeak = weakQs.filter(q => q.theme === appState.selectedTheme);
    if (themedWeak.length > 0) {
      weakQs = themedWeak;
    }
  }

  const selected = shuffleArray(weakQs).slice(0, 12);
  const themeTag = appState.selectedTheme === "ALL" ? "" : ` [${appState.selectedTheme}]`;
  launchQuizSession(stageNum, `🔥 ${stageLabel(stageNum)} 弱点・ミス集中リベンジ${themeTag}`, selected, true);
}

function retrySessionMissed() {
  if (currentSession.missedInSession.length === 0) return;
  const retryQs = shuffleArray([...currentSession.missedInSession]);
  launchQuizSession(currentSession.stage, "🔥 間違えた問題・即リベンジ", retryQs, true);
}

function launchQuizSession(stageNum, title, questions, autoOpenHint = false) {
  if (!questions || questions.length === 0) return;
  currentSession = {
    stage: stageNum,
    modeTitle: title,
    questions,
    currentIndex: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    answered: false,
    missedInSession: [],
    autoOpenHintForWeakLesson: autoOpenHint
  };

  document.getElementById("dashboard-view").classList.add("hidden");
  document.getElementById("result-view").classList.add("hidden");
  document.getElementById("quiz-view").classList.remove("hidden");
  document.getElementById("quiz-mode-label").textContent = title;
  updateComboUI();
  renderCurrentQuestion();
  bringToTop(document.getElementById("quiz-view"));
}

// -------------------------------------------------------------------------
// 7. 単元文法要点モーダル＆折りたたみバー + 横断攻略ガイド
// -------------------------------------------------------------------------
function getCrossLink(stageNum, lessonId) {
  const cg = LESSON.crossGuide;
  return (cg && cg.lessonLinks && cg.lessonLinks[`${stageNum}-${lessonId}`]) || null;
}

function openLessonGuide(stageNum, lessonId) {
  const lessonsList = getStageLessons(stageNum);
  const lessonObj = lessonsList.find(l => l.id === lessonId);
  if (!lessonObj) return;

  const badgeEl = document.getElementById("guide-lesson-badge");
  badgeEl.textContent = `${stageLabel(stageNum)} - LESSON ${lessonObj.id}`;
  badgeEl.className = `text-xs font-black ${stageColor(stageNum).tag} tracking-wider`;

  document.getElementById("guide-lesson-title").textContent = lessonObj.title;
  document.getElementById("guide-core").textContent = lessonObj.core;
  document.getElementById("guide-formula").textContent = lessonObj.formula;
  document.getElementById("guide-trap").textContent = lessonObj.trap;
  document.getElementById("guide-example-en").textContent = lessonObj.exampleEn;
  document.getElementById("guide-example-jp").textContent = lessonObj.exampleJp;

  // 関連する横断攻略ガイドへの直通リンク設定
  const crossArea = document.getElementById("guide-cross-link-area");
  const crossBtn = document.getElementById("guide-cross-link-btn");
  const crossLabel = document.getElementById("guide-cross-link-label");
  const mapping = getCrossLink(stageNum, lessonId);
  if (mapping) {
    crossArea.classList.remove("hidden");
    crossLabel.textContent = mapping.label;
    crossBtn.onclick = () => {
      closeLessonGuide();
      openCrossGuide(mapping.tab);
    };
  } else {
    crossArea.classList.add("hidden");
  }

  const startBtn = document.getElementById("guide-start-lesson-btn");
  startBtn.onclick = () => {
    closeLessonGuide();
    startLessonQuiz(stageNum, lessonId);
  };

  document.getElementById("lesson-guide-modal").classList.remove("hidden");
}

function closeLessonGuide() {
  const m = document.getElementById("lesson-guide-modal");
  if (m) m.classList.add("hidden");
}

function openCrossGuide(tabKey) {
  const cg = LESSON.crossGuide;
  if (!cg) return;
  document.getElementById("cross-guide-modal").classList.remove("hidden");
  switchCrossGuideTab(tabKey || cg.tabs[0].key);
}

function closeCrossGuide() {
  const m = document.getElementById("cross-guide-modal");
  if (m) m.classList.add("hidden");
}

function fillTemplate(str, vars) {
  return String(str || "").replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
}

function jumpToLessonFromCrossGuide(stageNum, lessonId, facilityKey) {
  closeCrossGuide();
  selectStageTab(stageNum);
  startLessonQuiz(stageNum, lessonId);

  // 施設ごとのワープ・オーダー演出オーバーレイと効果音を実行
  const lessonObj = getStageLessons(stageNum).find(l => l.id === lessonId);
  const lessonTitle = lessonObj ? lessonObj.title : `Lesson ${lessonId}`;
  const tabs = LESSON.crossGuide.tabs;
  const tab = tabs.find(t => t.key === facilityKey) || tabs[0];
  const colors = GUIDE_COLOR_PRESETS[tab.color] || GUIDE_COLOR_PRESETS.amber;
  const effect = tab.effect || { icon: "✨", title: "ワープ！", sub: "STAGE {stage} Lesson {lesson}（{title}）へ移動した！" };
  const vars = { stage: stageNum, lesson: lessonId, title: lessonTitle };

  playTone("warp");

  const overlay = document.getElementById("warp-overlay");
  const card = document.getElementById("warp-card");
  const iconEl = document.getElementById("warp-icon");
  const titleEl = document.getElementById("warp-title");
  const subEl = document.getElementById("warp-subtitle");

  if (overlay && card) {
    iconEl.textContent = effect.icon;
    titleEl.textContent = fillTemplate(effect.title, vars);
    subEl.textContent = fillTemplate(effect.sub, vars);
    subEl.className = `text-xs sm:text-sm font-bold ${colors.sub}`;
    card.className = `rounded-3xl px-7 py-6 border-2 shadow-2xl text-center space-y-2 max-w-md w-full animate-warp bg-slate-900/95 ${colors.card}`;

    overlay.classList.remove("hidden");
    setTimeout(() => {
      overlay.classList.add("hidden");
    }, 1050);
  }
}

function switchCrossGuideTab(tabKey) {
  const cg = LESSON.crossGuide;
  if (!cg) return;

  cg.tabs.forEach(t => {
    const btn = document.getElementById(`cguide-tab-${t.key}`);
    if (!btn) return;
    if (t.key === tabKey) {
      const colors = GUIDE_COLOR_PRESETS[t.color] || GUIDE_COLOR_PRESETS.amber;
      btn.className = `py-2 px-3 rounded-xl text-xs font-extrabold transition text-left ${colors.tab}`;
    } else {
      btn.className = "py-2 px-3 rounded-xl text-xs font-extrabold bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition text-left";
    }
  });

  const data = cg.data[tabKey];
  const body = document.getElementById("cross-guide-body");
  if (!data || !body) return;

  let html = `
    <div class="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 space-y-1.5">
      <h4 class="font-black text-base text-white">${data.title}</h4>
      <p class="text-xs text-slate-300 leading-relaxed">${data.intro}</p>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
  `;

  data.cards.forEach(c => {
    const linksHtml = (c.links && c.links.length > 0)
      ? `<div class="pt-2 flex flex-wrap gap-1.5">
          ${c.links.map(lk => `
            <button type="button" onclick="jumpToLessonFromCrossGuide(${lk.stage}, ${lk.lesson}, '${tabKey}')" class="btn-bounce px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 border border-slate-600 hover:border-indigo-400 text-[11px] font-extrabold text-amber-200 hover:text-white transition flex items-center gap-1">
              <span>${lk.travel || `🎯 ${lk.text} へ移動`}</span>
            </button>
          `).join("")}
        </div>`
      : "";

    html += `
      <div class="bg-slate-900/75 p-4 rounded-2xl border border-slate-700/80 flex flex-col justify-between space-y-2.5">
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">${c.badge}</span>
            <span class="text-[11px] font-bold text-emerald-400">${c.camera}</span>
          </div>
          <div class="font-black text-sm text-white">${c.name}</div>
          <p class="text-xs text-slate-300 leading-relaxed">${c.rule}</p>
        </div>
        <div class="space-y-1.5">
          <div class="pt-2 border-t border-slate-800/70 text-[11px] font-semibold text-indigo-200 bg-slate-950/50 p-2 rounded-xl">
            💬 ${c.example}
          </div>
          ${linksHtml}
        </div>
      </div>
    `;
  });

  html += `</div>`;
  body.innerHTML = html;
}

function setHintCardOpen(isOpen) {
  const body = document.getElementById("hint-content-body");
  const chevron = document.getElementById("hint-chevron");
  const label = document.getElementById("hint-toggle-label");
  if (!body || !chevron || !label) return;
  if (isOpen) {
    body.classList.remove("hidden");
    chevron.textContent = "▲ 閉じる";
    label.textContent = "文法要点を隠す (Hキー)";
  } else {
    body.classList.add("hidden");
    chevron.textContent = "▼ 開く";
    label.textContent = "文法要点を見る (Hキー)";
  }
}

function toggleHintCard() {
  const body = document.getElementById("hint-content-body");
  if (!body) return;
  const isCurrentlyHidden = body.classList.contains("hidden");
  setHintCardOpen(isCurrentlyHidden);
}

// -------------------------------------------------------------------------
// 8. クイズ描画・正誤判定・コンボ＆リザルト処理
// -------------------------------------------------------------------------
function renderCurrentQuestion() {
  const q = currentSession.questions[currentSession.currentIndex];
  if (!q) return;

  currentSession.answered = false;
  const stageNum = qStage(q);
  const lessonsList = getStageLessons(stageNum);
  const lessonObj = lessonsList.find(l => l.id === q.lesson) || lessonsList[0];

  // 進行バーとカウンター更新
  const total = currentSession.questions.length;
  const currentNum = currentSession.currentIndex + 1;
  document.getElementById("question-counter").textContent = `Question ${currentNum} / ${total}`;
  document.getElementById("question-lesson-tag").textContent = `S${stageNum} Lesson ${q.lesson}: ${lessonObj.title}`;
  document.getElementById("quiz-progress-bar").style.width = `${Math.round((currentNum / total) * 100)}%`;

  // 文法要点バーの内容セット
  document.getElementById("hint-core").textContent = lessonObj.core;
  document.getElementById("hint-formula").textContent = lessonObj.formula;
  document.getElementById("hint-trap").textContent = lessonObj.trap;
  document.getElementById("hint-example-en").textContent = lessonObj.exampleEn;
  document.getElementById("hint-example-jp").textContent = lessonObj.exampleJp;

  const crossArea = document.getElementById("hint-cross-link-area");
  const crossBtn = document.getElementById("hint-cross-link-btn");
  const crossLabel = document.getElementById("hint-cross-link-label");
  const mapping = getCrossLink(stageNum, q.lesson);
  if (mapping && crossArea && crossBtn && crossLabel) {
    crossArea.classList.remove("hidden");
    crossLabel.textContent = mapping.label;
    crossBtn.onclick = () => openCrossGuide(mapping.tab);
  } else if (crossArea) {
    crossArea.classList.add("hidden");
  }

  // 苦手単元復習モードの1問目だけ要点カードを自動オープン、それ以外は折りたたむ
  const shouldAutoOpen = currentSession.autoOpenHintForWeakLesson && currentSession.currentIndex === 0;
  setHintCardOpen(shouldAutoOpen);

  // テーマバッジ＆文法ポイント表示
  const themeObj = getThemes().find(t => t.key === q.theme);
  document.getElementById("q-theme-badge").textContent = themeObj ? `${themeObj.icon} ${themeObj.key}` : q.theme;
  document.getElementById("q-grammar-point").textContent = `文法ポイント: ${maskGrammarPoint(q)}`;

  // 問題文セット（難関英単語にミニ辞書ツールチップを自動付与）
  document.getElementById("q-japanese").textContent = q.jp;
  document.getElementById("q-en-before").innerHTML = annotateVocabulary(q.enBefore);
  document.getElementById("q-en-after").innerHTML = annotateVocabulary(q.enAfter);

  const blankDisplay = document.getElementById("q-blank-display");
  blankDisplay.textContent = "( ? )";
  blankDisplay.className = "inline-block min-w-[110px] px-3 py-0.5 mx-1 text-center rounded-lg border-b-2 border-dashed border-amber-400 text-amber-300 bg-amber-500/10";

  // フィードバックパネル隠す
  document.getElementById("feedback-panel").classList.add("hidden");

  // 入力モード別UI表示
  const choicesContainer = document.getElementById("choices-container");
  const typingContainer = document.getElementById("typing-container");
  const reorderContainer = document.getElementById("reorder-container");
  document.getElementById("q-instruction").textContent = q.type === "reorder" ? "次の日本文に合うように、単語を正しい順に並べよう" : "次の日本文に合うように空所に適切な語を入れよう";
  reorderContainer.classList.add("hidden");
  if (q.type === "reorder") {
    choicesContainer.classList.add("hidden");
    choicesContainer.innerHTML = "";
    typingContainer.classList.add("hidden");
    blankDisplay.textContent = "（並べ替えて英文を作ろう）";
    reorderContainer.classList.remove("hidden");
    setupReorder(q);
  } else if (appState.inputMode === "choice") {
    choicesContainer.classList.remove("hidden");
    typingContainer.classList.add("hidden");
    choicesContainer.innerHTML = "";

    const shuffledChoices = shuffleArray([...q.choices]);
    shuffledChoices.forEach((choiceText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn btn-bounce w-full text-left px-4 py-3.5 rounded-2xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600/80 text-white font-bold text-base flex items-center gap-3 transition";
      btn.setAttribute("data-choice", choiceText);
      btn.onclick = () => checkAnswer(choiceText);
      btn.innerHTML = `
        <span class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-600 text-xs font-black text-amber-300 flex items-center justify-center shrink-0">${idx + 1}</span>
        <span>${choiceText}</span>
      `;
      choicesContainer.appendChild(btn);
    });
  } else {
    choicesContainer.classList.add("hidden");
    typingContainer.classList.remove("hidden");
    const inputEl = document.getElementById("typing-input");
    inputEl.value = "";
    inputEl.disabled = false;
    setTimeout(() => inputEl.focus(), 50);
  }
}

// v1.20.0：文法ポイントに答えの語が入っていたら、答えるまで ＿＿ にしておく（答えた後は元の文に戻す）
function maskGrammarPoint(q) {
  let g = String(q.grammarPoint || "");
  if (q.type === "reorder") return g;
  const words = new Set();
  [q.answer, ...(q.alt || [])].forEach(a => {
    words.add(a); words.add(a.replace(/n't\b/, " not")); words.add(a.replace(/ not$/, "n't"));
    if (/^(can't|cannot)$/i.test(a)) { words.add("can't"); words.add("cannot"); }
  });
  [...words].sort((a, b) => b.length - a.length).forEach(w => {
    g = g.replace(new RegExp("(^|[^A-Za-z'])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z'])", "gi"), "$1＿＿");
  });
  return g;
}
// v1.20.0：画面の外に出ていたら、見える所まで動かす（上に貼り付く見出しの分だけ下げる）
function bringToTop(el) {
  try {
    const h = document.querySelector("header"), off = h && getComputedStyle(h).position === "sticky" ? h.offsetHeight : 0;
    const top = el ? el.getBoundingClientRect().top : -1;
    if (!el) window.scrollTo(0, 0);
    else if (top < off || top > window.innerHeight * 0.6) window.scrollTo(0, Math.max(0, window.scrollY + top - off - 12));
  } catch (e) { /* 動かせなくても使える */ }
}
function bringBottomIntoView(el) {
  try { const over = el.getBoundingClientRect().bottom - window.innerHeight + 12; if (over > 0) window.scrollBy(0, over); } catch (e) { /* 同じ */ }
}

function submitTypingAnswer() {
  if (currentSession.answered) return;
  const inputEl = document.getElementById("typing-input");
  const val = inputEl.value.trim();
  if (!val) return;
  checkAnswer(val);
}

// ---- 並べ替え問題 ----
let reorderState = { tokens: [], built: [] };
function setupReorder(q) {
  const words = q.answer.split(" ");
  let tokens = words.map((w, i) => ({ id: i, text: w }));
  let shuffled = shuffleArray(tokens);
  if (shuffled.map(t => t.id).join() === tokens.map(t => t.id).join()) shuffled = shuffleArray(tokens);
  reorderState = { tokens: shuffled, built: [] };
  renderReorder();
}
function renderReorder() {
  const pool = document.getElementById("reorder-pool");
  const built = document.getElementById("reorder-built");
  pool.innerHTML = ""; built.innerHTML = "";
  const used = new Set(reorderState.built.map(t => t.id));
  reorderState.tokens.forEach(t => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t.text;
    b.className = "px-3 py-2 rounded-xl border border-slate-500 bg-slate-800 hover:bg-slate-700 text-white font-bold text-base transition" + (used.has(t.id) ? " opacity-30 pointer-events-none" : "");
    b.onclick = () => { if (currentSession.answered) return; reorderState.built.push(t); renderReorder(); };
    pool.appendChild(b);
  });
  reorderState.built.forEach((t, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t.text;
    b.className = "px-3 py-2 rounded-xl border border-amber-400 bg-amber-500/20 text-amber-200 font-bold text-base";
    b.onclick = () => { if (currentSession.answered) return; reorderState.built.splice(i, 1); renderReorder(); };
    built.appendChild(b);
  });
}
function resetReorder() {
  if (currentSession.answered) return;
  reorderState.built = [];
  renderReorder();
}
function submitReorder() {
  if (currentSession.answered) return;
  if (reorderState.built.length === 0) { showToast("単語を並べてから解答しよう！", true); return; }
  checkAnswer(reorderState.built.map(t => t.text).join(" "));
}
function isCurrentReorder() {
  const q = currentSession.questions && currentSession.questions[currentSession.currentIndex];
  return !!(q && q.type === "reorder");
}
function normalizeSentenceStr(str) {
  return normalizeAnswerStr(str).replace(/[.,?!]/g, "").replace(/\s+/g, " ").trim();
}
function matchAnswer(q, userAnswer) { // 合った答え（別の答えなら、その文字）。なければ null
  const norm = q.type === "reorder" ? normalizeSentenceStr : normalizeAnswerStr;
  const hit = [q.answer, ...(q.alt || [])].find(a => norm(a) === norm(userAnswer));
  return hit === undefined ? null : hit;
}
function isAnswerCorrect(q, userAnswer) { return matchAnswer(q, userAnswer) !== null; }

function normalizeAnswerStr(str) {
  let t = String(str).normalize("NFKC").replace(/[.,!?\s]+$/, "").trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");
  // 短縮形と正式形を同じ答えとして扱う（isn't = is not など）
  t = t.replace(/\bcan't\b|\bcan not\b/g, "cannot").replace(/\bwon't\b/g, "will not")
       .replace(/\b(is|are|was|were|do|does|did|have|has|had|could|would|should)n't\b/g, "$1 not");
  return t;
}

function checkAnswer(userAnswer) {
  if (currentSession.answered) return;
  currentSession.answered = true;

  const q = currentSession.questions[currentSession.currentIndex];
  const matched = matchAnswer(q, userAnswer), isCorrect = matched !== null, other = isCorrect && matched !== q.answer;
  document.getElementById("q-grammar-point").textContent = `文法ポイント: ${q.grammarPoint}`;

  // 履歴更新
  if (!appState.history[q.id]) {
    appState.history[q.id] = { attempts: 0, correct: 0, lastWrong: false };
  }
  appState.history[q.id].attempts += 1;

  const blankDisplay = document.getElementById("q-blank-display");
  const feedbackPanel = document.getElementById("feedback-panel");
  const feedbackHeader = document.getElementById("feedback-header");
  const feedbackExplanation = document.getElementById("feedback-explanation");
  const questionCard = document.getElementById("question-card");

  if (isCorrect) {
    appState.history[q.id].correct += 1;
    appState.history[q.id].lastWrong = false;
    currentSession.score += 1;
    currentSession.combo += 1;
    if (currentSession.combo > currentSession.maxCombo) {
      currentSession.maxCombo = currentSession.combo;
    }
    playTone("correct");

    blankDisplay.textContent = matched;
    blankDisplay.className = "inline-block min-w-[110px] px-3 py-0.5 mx-1 text-center rounded-lg border-b-2 border-emerald-400 text-emerald-300 bg-emerald-500/20";

    feedbackPanel.className = "rounded-2xl p-4 sm:p-5 border border-emerald-500/40 bg-emerald-950/40 space-y-3 animate-pop";
    feedbackHeader.innerHTML = `<span class="text-emerald-400">⭕ 正解！ナイス！${other ? `<span class="block text-xs font-bold text-slate-300 mt-1">「${escapeHTML(q.answer)}」でも正解</span>` : ""}</span>`;
  } else {
    appState.history[q.id].lastWrong = true;
    currentSession.combo = 0;
    currentSession.missedInSession.push(q);
    playTone("wrong");

    // 不正解時は自動的に文法要点バーを開いて確認できるようにする
    setHintCardOpen(true);

    questionCard.classList.remove("animate-shake");
    void questionCard.offsetWidth;
    questionCard.classList.add("animate-shake");

    blankDisplay.textContent = q.answer;
    blankDisplay.className = "inline-block min-w-[110px] px-3 py-0.5 mx-1 text-center rounded-lg border-b-2 border-rose-400 text-rose-300 bg-rose-500/20";

    feedbackPanel.className = "rounded-2xl p-4 sm:p-5 border border-rose-500/50 bg-rose-950/40 space-y-3 animate-pop";
    feedbackHeader.innerHTML = `<span class="text-rose-400">❌ 惜しい！正解は「${q.answer}」</span>`;
  }

  saveStateToStorage();
  updateComboUI();

  // 4択ボタンの色分け更新
  if (appState.inputMode === "choice") {
    document.querySelectorAll(".choice-btn").forEach(btn => {
      btn.disabled = true;
      const choiceVal = btn.getAttribute("data-choice");
      if (normalizeAnswerStr(choiceVal) === normalizeAnswerStr(q.answer)) {
        btn.className = "choice-btn w-full text-left px-4 py-3.5 rounded-2xl bg-emerald-600/30 border-2 border-emerald-400 text-white font-extrabold text-base flex items-center gap-3";
      } else if (normalizeAnswerStr(choiceVal) === normalizeAnswerStr(userAnswer) && !isCorrect) {
        btn.className = "choice-btn w-full text-left px-4 py-3.5 rounded-2xl bg-rose-600/30 border-2 border-rose-400 text-rose-200 font-bold text-base flex items-center gap-3 opacity-85";
      } else {
        btn.className += " opacity-45";
      }
    });
  } else {
    document.getElementById("typing-input").disabled = true;
  }

  feedbackExplanation.textContent = q.explanation;
  feedbackPanel.classList.remove("hidden");
  bringBottomIntoView(feedbackPanel);
}

function updateComboUI() {
  const badge = document.getElementById("combo-badge");
  if (!badge) return;
  if (currentSession.combo >= 2) {
    badge.classList.remove("hidden");
    badge.textContent = `🔥 ${currentSession.combo} COMBO`;
  } else {
    badge.classList.add("hidden");
  }
}

function nextQuestion() {
  if (!currentSession.answered) return;
  currentSession.currentIndex += 1;
  if (currentSession.currentIndex < currentSession.questions.length) {
    renderCurrentQuestion();
    bringToTop(document.getElementById("quiz-view"));
  } else {
    finishQuizSession();
  }
}

function finishQuizSession() {
  playTone("clear");
  document.getElementById("quiz-view").classList.add("hidden");
  document.getElementById("result-view").classList.remove("hidden");
  bringToTop();

  const total = currentSession.questions.length;
  const score = currentSession.score;
  const acc = total > 0 ? Math.round((score / total) * 100) : 0;

  document.getElementById("res-accuracy").textContent = `${acc}%`;
  document.getElementById("res-score").textContent = `${score} / ${total}`;
  document.getElementById("res-max-combo").textContent = currentSession.maxCombo;

  const missedSection = document.getElementById("res-missed-section");
  const missedList = document.getElementById("res-missed-list");
  const retryBtn = document.getElementById("res-retry-missed-btn");

  if (currentSession.missedInSession.length > 0) {
    missedSection.classList.remove("hidden");
    retryBtn.classList.remove("hidden");
    missedList.innerHTML = "";
    currentSession.missedInSession.forEach(mq => {
      const item = document.createElement("div");
      item.className = "p-3 rounded-xl bg-slate-900/90 border border-rose-500/30 text-xs space-y-1";
      item.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="font-bold text-rose-300">S${mq.stage} L${mq.lesson} | ${mq.grammarPoint}</span>
          <span class="font-black text-emerald-400">正解: ${mq.answer}</span>
        </div>
        <div class="text-slate-200 font-semibold">${mq.enBefore}<span class="text-amber-300 underline">${mq.answer}</span>${mq.enAfter}</div>
        <div class="text-slate-400">${mq.explanation}</div>
      `;
      missedList.appendChild(item);
    });
  } else {
    missedSection.classList.add("hidden");
    retryBtn.classList.add("hidden");
  }
}

// -------------------------------------------------------------------------
// 9. ミニ英単語辞書（LESSON.vocab の語に意味ツールチップ）＆ショートカット
// -------------------------------------------------------------------------
function annotateVocabulary(text) {
  if (!text) return "";
  const dict = LESSON.vocab || {};
  return text.replace(/\b([A-Za-z]+)\b/g, (match) => {
    const meaning = dict[match.toLowerCase()];
    if (meaning) {
      return `<span class="vocab-tip" tabindex="0" onclick="this.classList.toggle('active-tip')" data-meaning="${meaning}">${match}</span>`;
    }
    return match;
  });
}

function setupKeyboardShortcuts() {
  document.addEventListener("keydown", function (e) {
    if (e.isComposing || e.keyCode === 229) return; // v1.20.0：日本語入力の変換を決める Enter で解答しない
    // モーダル表示中はEscで閉じる
    if (e.key === "Escape") {
      closeLessonGuide();
      closeCrossGuide();
      closeResetModal();
      return;
    }

    const quizView = document.getElementById("quiz-view");
    if (!quizView || quizView.classList.contains("hidden")) return;

    // Hキーで文法要点の開閉（タイピング入力中を除く）
    if ((e.key === "h" || e.key === "H") && document.activeElement.id !== "typing-input") {
      e.preventDefault();
      toggleHintCard();
      return;
    }

    // Enterキーで解答送信または次の問題へ進む
    if (e.key === "Enter") {
      if (currentSession.answered) {
        e.preventDefault();
        nextQuestion();
      } else if (isCurrentReorder()) {
        e.preventDefault();
        submitReorder();
      } else if (appState.inputMode === "typing") {
        e.preventDefault();
        submitTypingAnswer();
      }
      return;
    }

    // 4択モード中の 1〜4 キー選択
    if (appState.inputMode === "choice" && !currentSession.answered) {
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 4) {
        const btns = document.querySelectorAll(".choice-btn");
        if (btns[num - 1]) {
          e.preventDefault();
          btns[num - 1].click();
        }
      }
    }
  });
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function showToast(message, isWarning = false) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `px-4 py-3 rounded-2xl text-xs font-extrabold shadow-2xl border animate-pop ${
    isWarning
      ? "bg-rose-950/95 text-rose-200 border-rose-500/50"
      : "bg-slate-900/95 text-amber-200 border-amber-400/50"
  }`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}
