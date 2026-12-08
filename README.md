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

core.js v1.2.0（2026-12-07）
