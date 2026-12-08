// =========================================================================
// core.js — 翼の学習アプリ 共通エンジン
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
// =========================================================================

const CORE_VERSION = "1.2.0";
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
                <span>開く →</span>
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
          <span id="q-en-before"></span>
          <span id="q-blank-display" class="inline-block min-w-[110px] px-3 py-0.5 mx-1 text-center rounded-lg border-b-2 border-dashed border-amber-400 text-amber-300 bg-amber-500/10">
            ( ? )
          </span>
          <span id="q-en-after"></span>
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

      <div class="text-center text-xs text-slate-500">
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
        これまでの正答率や苦手ストックがすべて初期化されます。必要であれば先に右上の「履歴保存」からJSONファイルを保存してください。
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
            <span>比較マップを開く →</span>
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
        <button onclick="closeCrossGuide()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white">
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

const HomeData = (() => {
  const DAY_START_HOUR = 3;
  const SOURCES = [
    { id: "anaume", label: "穴埋め", read: () => {
        const r = readJSON(COMMON_PREFIX + "studytime:anaume");
        const m = {};
        if (r && r.days && typeof r.days === "object") for (const [k, v] of Object.entries(r.days)) if (Array.isArray(v)) m[k] = { t: num(v[0]), a: num(v[1]) };
        return m;
      } },
    { id: "eigo", label: "英語の土台", read: () => readHistory("dokugaku-eigo:v1:history") },
    { id: "chobun", label: "英語の長文", read: () => readHistory("dokugaku-chobun:v1:history") }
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
    const anaumeKnown = !!readJSON(COMMON_PREFIX + "studytime:anaume");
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

function homeAgo(at) {
  const s = (Date.now() - at) / 1000;
  if (!(s >= 0)) return "";
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}分前`;
  if (s < 86400) return `${Math.round(s / 3600)}時間前`;
  const d = Math.round(s / 86400);
  return d === 1 ? "きのう" : `${d}日前`;
}

function buildHomeHTML(catalog) {
  const lessons = Array.isArray(catalog.lessons) ? catalog.lessons.filter(l => l && l.href && !l.hidden) : [];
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
              <span class="text-slate-300 font-semibold">はじめる →</span>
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
      </section>`;

  return `
  <header class="sticky top-0 z-30 bg-slate-900/95 border-b border-slate-800 backdrop-blur-md">
    <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20 font-black text-white text-lg">
          ${escapeHTML(catalog.logoText || "🏠")}
        </div>
        <div>
          <h1 class="font-extrabold text-base sm:text-lg tracking-tight text-white">${escapeHTML(catalog.title || "学習アプリ")}</h1>
          <p class="text-xs text-slate-400 hidden sm:block">${escapeHTML(catalog.subtitle || "")}</p>
        </div>
      </div>
    </div>
  </header>
  <main class="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
    <div id="home-view" class="space-y-6 animate-pop">
      ${studyHTML}
      ${recentHTML}
      ${groupsHTML || `<div class="glass-card rounded-2xl p-5 text-xs text-slate-300">目録（catalog.js）にレッスンがまだありません。</div>`}
    </div>
  </main>
  `;
}

function startHome() {
  const catalog = window.CATALOG;
  if (catalog.title) document.title = catalog.title;
  document.body.insertAdjacentHTML("afterbegin", buildHomeHTML(catalog));
  // 押したものを「最近開いたもの」に記録（リンクはそのまま開く）
  document.querySelectorAll("a.home-open").forEach(a => a.addEventListener("click", () => HomeData.markOpened(a.getAttribute("href"), a.dataset.title)));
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
      if (h.lastWrong || (h.correct / h.attempts) < 0.7) {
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
  document.getElementById("q-grammar-point").textContent = `文法ポイント: ${q.grammarPoint}`;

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
function isAnswerCorrect(q, userAnswer) {
  const norm = q.type === "reorder" ? normalizeSentenceStr : normalizeAnswerStr;
  return [q.answer, ...(q.alt || [])].some(a => norm(a) === norm(userAnswer));
}

function normalizeAnswerStr(str) {
  let t = str.trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");
  // 短縮形と正式形を同じ答えとして扱う（isn't = is not など）
  t = t.replace(/\bcan't\b|\bcan not\b/g, "cannot").replace(/\bwon't\b/g, "will not")
       .replace(/\b(is|are|was|were|do|does|did|have|has|had|could|would|should)n't\b/g, "$1 not");
  return t;
}

function checkAnswer(userAnswer) {
  if (currentSession.answered) return;
  currentSession.answered = true;

  const q = currentSession.questions[currentSession.currentIndex];
  const isCorrect = isAnswerCorrect(q, userAnswer);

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

    blankDisplay.textContent = q.answer;
    blankDisplay.className = "inline-block min-w-[110px] px-3 py-0.5 mx-1 text-center rounded-lg border-b-2 border-emerald-400 text-emerald-300 bg-emerald-500/20";

    feedbackPanel.className = "rounded-2xl p-4 sm:p-5 border border-emerald-500/40 bg-emerald-950/40 space-y-3 animate-pop";
    feedbackHeader.innerHTML = `<span class="text-emerald-400">⭕ 正解！ナイス！</span>`;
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
    feedbackHeader.innerHTML = `<span class="text-rose-400">❌ おしい！正解は「${q.answer}」</span>`;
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
  } else {
    finishQuizSession();
  }
}

function finishQuizSession() {
  playTone("clear");
  document.getElementById("quiz-view").classList.add("hidden");
  document.getElementById("result-view").classList.remove("hidden");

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
