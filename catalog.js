// =========================================================================
// 目録（catalog.js）— 入口ページ index.html（ホーム）に並べるアプリの一覧
// =========================================================================
// 新しいアプリを足すときは、下の lessons に1行足すだけで一覧に出ます（core.js は直さない）。
//   kind  … 勉強の種類（kinds の name と同じにすると、そのグループに入る）
//   badge … カード左上の小さな見出し（教科名など）
//   title … ボタンに出す日本語の名前
//   href  … 開くHTMLファイル名（index.html と同じフォルダに置く）
//   note  … 小さく出す説明（なくてもよい）
//   hidden: true … ホームに出さない（使わなくなったアプリをしまう。ファイルも記録も消えない）
// 行の終わりの「,」を忘れないこと。
// ※ 2026-12-07（core.js v1.2.0）から、グループは「教科」ではなく「勉強の種類」。
//    古い書き方（subjects / subject）もそのまま使えます。
// ※ 2026-12-09 表示名を「Study Hub」に（title だけ。記録・キーは変わらない）。
// ※ 2026-12-09 ロゴを画像に（logoImage。ファイルは index.html と同じ場所の studyhub-logo.svg）。
// ※ 2026-12-07 初期の単体アプリ6本を hidden: true でしまった（一番下）。
// ※ 2026-12-11 数学を「数学トレーナー（1・2巻の抜け漏れチェック）」に。第1章の試作はしまった（ファイルも記録も残る。
//    試作の記録は数学トレーナーを最初に開いたときに引き継がれる）。
// ※ 2026-12-12 数学トレーナーに3巻（数式・関数編・論理・確率編）を追加。表示の文字だけ変更。
// ※ 2026-12-16 社会トレーナーに地理（chiri）・公民（koumin）を追加。
// ※ 2026-12-15 理科・社会・国語のトレーナーを追加（feature の機能が ⚙ でオンのときだけ出る。core.js v1.7.0 以降）。
// =========================================================================
window.CATALOG = {
  title: "Study Hub",
  subtitle: "やりたいものを選ぼう",
  logoText: "翼",                  // 画像が読めない古い core.js 用（残しておく）
  logoImage: "studyhub-logo.svg",  // ホーム左上のロゴ（core.js v1.4.1 以降）

  // 勉強の種類（この順に上から並ぶ）
  kinds: [
    { name: "暗記（どの教科でも）", icon: "🧠", color: "lime", note: "プリントやノートから問題を作って、くり返しおぼえる" },
    { name: "英語", icon: "🔤", color: "rose", note: "単語・文法・長文" },
    { name: "数学", icon: "📐", color: "sky", note: "解き方を練習する" },
    { name: "理科・社会・国語", icon: "📚", color: "amber", note: "計算・ならべかえ・古文漢文（⚙ の「新しい機能」でオンにしたものだけ出る）" }
  ],

  // アプリ一覧（1行 = 1つ）
  lessons: [
    { kind: "暗記（どの教科でも）", badge: "穴埋め", title: "じぶん穴埋めトレーナー", href: "じぶん穴埋めトレーナー.html", note: "写真や文字から問題を作れる・教科リストで整理" },
    { kind: "英語", badge: "英語の土台", title: "英語の土台トレーナー（単語・文法）", href: "英語の土台トレーナー.html", note: "Stage 3 は stage3 フォルダのパックを取り込む" },
    { kind: "英語", badge: "英語の長文", title: "英語の長文トレーナー（本文・スラッシュ・精読）", href: "英語の長文トレーナー.html", note: "Stage 3 は stage3 フォルダのパックを取り込む" },
    { kind: "英語", badge: "New Treasure 文法", title: "NEW TREASURE 文法総点検クエスト", href: "nt-grammar.html", note: "STAGE 1〜4 / 文法 303問" },
    { kind: "数学", badge: "数学 1〜5巻", title: "数学トレーナー（抜け漏れチェック）", href: "数学トレーナー.html", note: "1節3問の確認テスト・OK／要復習・学習順を切りかえ・証明のAI採点" },
    { kind: "理科・社会・国語", badge: "理科 計算", title: "理科トレーナー（計算問題）", href: "理科トレーナー.html", feature: "rika", note: "密度・濃度・電流・湿度など。毎回ちがう数・まちがえたら数を変えてもう1問" },
    { kind: "理科・社会・国語", badge: "国語", title: "国語トレーナー（古文・漢文・古典単語・現代文・読解）", href: "国語トレーナー.html", feature: ["kobun", "kanbun", "kotan", "gendai", "yomitoku"], note: "古文の活用・助動詞、漢文の返り点・句法、古典単語315、現代文の漢字・口語文法、読解・訳（Claude で採点）。⚙「新しい機能」でオンにした分だけ出る" },
    { kind: "理科・社会・国語", badge: "社会", title: "社会トレーナー（歴史・地理・公民）", href: "社会トレーナー.html", feature: ["jidai", "chiri", "koumin"], note: "歴史の時代順・何時代・何世紀、地理の時差・県庁所在地・雨温図・縮尺、公民の三権・人権・ドント式・為替。⚙「新しい機能」でオンにした分だけ出る" },

    // ---- しまったアプリ（ホームに出さない。ファイルと記録はそのまま残っている）----
    // また出したいときは、その行の「hidden: true, 」を消すだけ。
    { hidden: true, kind: "数学", badge: "体系数学1 代数", title: "第1章 正の数と負の数（試作）", href: "taikei_math_1_dai1sho_prototype.html", note: "数学トレーナーに引き継いだ試作（2026-12-11 しまった）" },
    { hidden: true, kind: "暗記（どの教科でも）", badge: "社会 中2歴史", title: "中2歴史 No.13・14 穴埋め＆弱点自動計測", href: "中2歴史_No13_14_完全穴埋め＆弱点自動計測.html", note: "No.13 十字軍・No.14 百年戦争 / 全19問" },
    { hidden: true, kind: "英語", badge: "New Treasure 単語・精読", title: "NT-Master L10：20分英語トレーナー", href: "nt_master_l10_20_fixed.html", note: "98語・36文 / Read：バイオミミクリー" },
    { hidden: true, kind: "英語", badge: "New Treasure 単語・精読", title: "NT-Master L11：20分英語トレーナー", href: "nt_master_l11_20_fixed.html", note: "67語・22文 / Read：黄金比の不思議" },
    { hidden: true, kind: "英語", badge: "New Treasure 単語・精読", title: "NT-Master L12：20分英語トレーナー", href: "nt_master_l12_20_fixed.html", note: "98語・26文 / Read：ヴェニスの商人" },
    { hidden: true, kind: "英語", badge: "基礎英語2", title: "基礎英語2 L111〜149 パターンA：重要フレーズ・文法穴埋め", href: "基礎英語2_L111-149_パターンA_重要フレーズ穴埋め.html", note: "例文暗記（Lesson 111〜149）" },
    { hidden: true, kind: "英語", badge: "基礎英語2", title: "基礎英語2 L111〜149 パターンB：例文全体ワイド穴埋め", href: "基礎英語2_L111-149_パターンB_例文全体ワイド穴埋め.html", note: "例文暗記（Lesson 111〜149）" },
  ]
};
