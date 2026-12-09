# 翼の学習アプリ（3層構成）

| ファイル | 役割 | 直す頻度 |
|---|---|---|
| `index.html` | ホーム（勉強の種類ごとの一覧・きょうの勉強時間・最近開いたもの）。ふだんはここを開く | 直さない |
| `catalog.js` | 目録。一覧に出すアプリを1行ずつ書く（kind＝勉強の種類） | アプリを足すとき |
| `core.js` | 動き（画面・出題・採点・効果音・記録の保存／書き出し／読み込み） | 改良するときだけ |
| `core.css` | 見た目（全レッスン共通） | ほぼ直さない |
| `lesson_nt-grammar.js` | 中身（NEW TREASURE STAGE 1〜4 の要点・問題303問・横断ガイド・単語辞書） | 問題を足すとき |
| `nt-grammar.html` | 上の3つを読み込むだけの入口 | 直さない |

## 使い方
全ファイルを**同じフォルダ**に入れて、`index.html` をブラウザで開く。インターネット不要。
各レッスンの右上の 🏠 ボタンで一覧に戻る。

## 記録（localStorage）
- キー: `tsubasa-study:nt-grammar:settings` / `:history` / `:meta` / `:backup`
- 初回起動時、分割前のアプリのキー `nt_grammar_quest_v2` から自動で引き継ぐ（旧キーは消さない）。
- 「履歴読込」とリセットの直前に、その時点の記録を `:backup` に1つ控える。
- 「履歴保存」で書き出したJSONは、新しい形式・分割前の旧形式のどちらも「履歴読込」で読める。
  別レッスンのJSONは読み込みを断る。

## 新しいレッスンを足すとき
`lesson_nt-grammar.js` をまねて `lesson_<id>.js`（`window.LESSON = {...}`）を作り、
HTMLの `<script src="lesson_...js">` だけを差し替えたHTMLを用意する。`id` は記録の保存先になるので、一度決めたら変えない。
最後に `catalog.js` の `lessons` に1行足す（例）:

    { kind: "数学", badge: "体系数学1 代数", title: "体系数学 1次関数", href: "math-linear.html", note: "グラフと式" },

ホームは各アプリの記録を読むだけで、書くのは「最近開いたもの」だけなので、目録を書き換えても学習履歴には影響しない。

## アプリ間で共有する保存（2026-12-07〜、接頭辞 `tsubasa-common:v1:`）
- `recent` … 最近開いたもの `[{href,title,at}]`（ホームで押したとき・穴埋め/土台/長文/core.jsのレッスンを開いたとき）
- `subjects` … 教科リスト `{v:1, at, from, list:[{big, subs[]}]}`。穴埋め v1.21.0 が書く。at が新しいほうが勝つ（穴埋めは起動時に新しければ取りこむ）
- `studytime:anaume` … 穴埋めの学習時間の写し `{v:1, at, days:{日付:[秒, 答えた数]}}`（穴埋めの本体は IndexedDB でホームから読みにくいため）
- 土台・長文の時間は、それぞれの `dokugaku-eigo:v1:history` / `dokugaku-chobun:v1:history` の t をホームが直接読む（1日の区切りは朝3時）

## Study Hub の追加機能（2026-12-09〜、core.js v1.3.0）
- 表示名は catalog.js の title（"Study Hub"）。保存キー（tsubasa-*／dokugaku-*）は変えていない。
- ホーム右上の ⚙ で「追加機能」をオンにした端末だけに「📊 Log（学習記録・月次レポート）」が出る。初期はオフ。
- Log は各アプリの記録を読むだけ。書くのは `tsubasa-common:v1:hub` = `{v:1, extras, goal, lastExportTo, memo:{期間:文}}` だけ。
- 習得＝土台の「今日の100語」の関門に合格した語（deck.words[id].s==='p'、a が合格日）。最初から知っていた語＝仕分けで r:'k'。
- 書き出しJSON: `{app:"study-hub-log", schema:1, range:{from,to}, goal, memo, days:{日付:{sec,words,deck,chobun,anaume,mastered[],wrong[],total}}, deckWrongAllTime[]}`。単語と意味は入るが例文・本文は入れない。

core.js v1.3.0（2026-12-09）

## 端末どうしの同期（2026-12-09〜、core.js v1.4.0 ＋ sync.js v1.0.0）
- 仕組み：Aki さんの Google ドライブに置いた Apps Script（StudyHub同期_GAS.txt）を仲立ちにして、`StudyHub同期/sync_aki.json`・`sync_son.json` に記録を合わせる。初期はオフ（ホームの ⚙ で設定した端末だけ通信）。手順は「同期のはじめかた.txt」。
- `sync.js` を index.html と同じ場所に置く。ホームは core.js が読みこむ。土台（v1.6.2）・長文（v1.4.2）は `<script src="sync.js" data-app="…">` の1行と、安全の決まり（CSP）に「Google Apps Script への通信だけ」を足した。保存キー・形式は変えていない。
- 合わせ方：土台の記録は単語の見出しで、長文の記録は本文の英語の指紋で対応づける（端末ごとに id が違うため）。日ごとの時間・回数は端末ごとの持ち分を足す（二重に数えない・減らさない）。初めて合わせる語は「進んでいる方」、そのあとは「あとから変えた方」。
- 送らないもの：例文・本文・訳・画像（教材）、穴埋めの問題と正誤（穴埋めは今までどおり 💾 単元の書き出し）、各アプリの設定、今日の100語の途中の並び。
- 新しいキー：`tsubasa-common:v1:sync:conf`（URL・合言葉・端末名）/ `sync:state`（最後の結果）/ `sync:alive:<アプリ>`（開いている目印）/ `studytime:anaume-others`（穴埋めのほかの端末の分。ホームと Log が足して見せる）。IndexedDB `tsubasa-sync`（前回合わせた目印・始める前の控え）。
