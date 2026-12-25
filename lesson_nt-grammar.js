// =========================================================================
// レッスンデータ: NEW TREASURE 文法総点検クエスト (STAGE 1〜4)
// このファイルは「中身（問題・要点・ガイド）」だけを持ちます。
// 動き（画面・採点・保存）は core.js が担当します。
// v1.20（2026-12-25）：303問を読み直し、別の正しい答え（alt）を足した。答えが2つあった4択・日本文と英文のずれ・説明を直した。id・問題の数・順番は変えていない。
// ※ 元ファイル new_treasure_stage_1_4_fixed (2).html から内容をそのまま移しました。
// =========================================================================
window.LESSON = {
  format: 1,                       // このデータ形式の版（core.js が読み方を判断するため）
  id: "nt-grammar",                // 保存キーに使う名前（変えると記録が別扱いになるので変えない）
  subject: "英語",
  title: "NEW TREASURE 文法総点検クエスト",
  pageTitle: "NEW TREASURE 文法総点検クエスト (STAGE 1〜4)",
  logoText: "NT",
  exportFilePrefix: "nt_grammar_quest_history",
  // 分割前のアプリが使っていた保存キー（初回起動時にここから記録を引き継ぐ）
  legacyStorageKeys: ["nt_grammar_quest_v2"],

  // ---------------------------------------------------------------------
  // ステージとレッスン（文法要点カード付き）
  // ---------------------------------------------------------------------
  stages: [
    {
      num: 1,
      color: "rose",
      subtitle: "中学英文法の土台をスキャンして抜けを完全攻略しよう",
      lessons: [
        {
          id: 1,
          title: "be動詞の文 1",
          topics: "I am / You are / This(That) is / a, an",
          core: "「A ＝ B（イコール）」の関係を表す。「私は〜です」「これは〜です」と、自分の正体や目の前のモノを紹介できる。",
          formula: "I am ~ / You are ~ / This (That) is ~（否定は be動詞 + not）",
          trap: "Are you ~? の答えは Yes, I am.、Is this ~? の答えは Yes, it is. と代名詞 it に言い換える。また母音（a, i, u, e, o の音）で始まる単数名詞の前は a ではなく an にする。",
          exampleEn: "This is an Invincible Candy, and I am a hero.",
          exampleJp: "これは無敵キャンディで、私は勇者です。"
        },
        {
          id: 2,
          title: "be動詞の文 2",
          topics: "He(She) is / What is~? / 形容詞 / Who is~?",
          core: "相手やモノの「特徴・状態」を説明したり、「誰？」「何？」と正体を尋ねたりできる。",
          formula: "He (She) is ~ / 複数主語 + are / What is ~?（何）/ Who is ~?（誰）",
          trap: "popular（人気がある）や tall（背が高い）などの形容詞は動詞ではないので、必ず be動詞（is / are）とセットで使う。人なら Who、モノなら What。",
          exampleEn: "Who is that tall man? — He is a Stand user.",
          exampleJp: "あの背の高い男性は誰ですか？ — 彼はスタンド使いです。"
        },
        {
          id: 3,
          title: "一般動詞の文 1",
          topics: "一般動詞 / What do you...? / 複数形 / 指示代名詞 / 目的格",
          core: "「〜する」という具体的な動きや普段の習慣を表す。動作の対象（誰を・何を）もセットで伝えられる。",
          formula: "主語 + 一般動詞 / 疑問文: Do you + 原形? / 否定文: don't + 原形",
          trap: "動詞や前置詞（to / for / with 等）の後ろには目的格（me / him / her / them / us）を置く。また This の複数形は These、That の複数形は Those。",
          exampleEn: "I love Rin and Len. I listen to them every day.",
          exampleJp: "私はリンとレンが大好きで、毎日彼らの曲を聴きます。"
        },
        {
          id: 4,
          title: "一般動詞の文 2・疑問詞 1",
          topics: "3人称単数現在(s/es) / Where...? / When...?",
          core: "自分や相手以外の「第3者（彼・彼女・キャラなど）」の普段の行動や、「どこで・いつ」という場面を伝えられる。",
          formula: "3単現主語 + 動詞s(es) / 疑問文: Does + 主語 + 原形? / 否定: doesn't + 原形",
          trap: "Does や doesn't を使ったら、後ろの動詞は必ず原形に戻す（has → have, flies → fly）。場所を聞くなら Where、時を聞くなら When。",
          exampleEn: "Where does Meta Knight fly? — He flies in the night sky.",
          exampleJp: "メタナイトはどこを飛びますか？ — 彼は夜空を飛びます。"
        },
        {
          id: 5,
          title: "所有代名詞・疑問詞 2",
          topics: "所有代名詞(mine/yours等) / Whose...? / How+形容詞 / Which",
          core: "「誰のものか（持ち主）」をスッキリ1語で言い換えたり、「いくつ・どれくらい・どっち」と詳しく質問したりできる。",
          formula: "所有代名詞（mine / yours / his / hers / ours / theirs）/ Whose + 名詞 ~?",
          trap: "「my + 名詞」を1語にしたものが所有代名詞（mine = 私のもの）。数の多さは How many + 複数名詞、選択肢から選ぶときは Which を使う。",
          exampleEn: "Whose Fullbottle is this? — It's mine, not yours.",
          exampleJp: "これは誰のフルボトルですか？ — あなたのではなく、私のものです。"
        },
        {
          id: 6,
          title: "命令文・canを用いた文",
          topics: "命令文 / Don't... / Let's... / canを用いた文",
          core: "相手に「〜しろ！／〜しよう！」と行動をうながす表現と、「〜できる（能力・可能性）」を表す表現。",
          formula: "動詞の原形 ~.（命令）/ Don't + 原形 / Let's + 原形 / 主語 + can + 原形",
          trap: "助動詞 can の後ろは、主語が3人称単数でも必ず動詞の原形！形容詞（careful 等）で命令文を作るときは文頭に Be を置く。",
          exampleEn: "Be careful! Kirby can inhale any enemy.",
          exampleJp: "気をつけろ！カービィはどんな敵でも吸い込むことができます。"
        },
        {
          id: 7,
          title: "現在進行形",
          topics: "現在進行形(be + -ing) / 現在形と進行形の使い分け",
          core: "普段の習慣ではなく、「今まさに〜している最中！」という目の前のライブ感・臨場感を表す。",
          formula: "be動詞(am / is / are) + 動詞のing形（否定は be + not + -ing）",
          trap: "be動詞を抜け落とさないこと！また now（今）の動作なら進行形、usually / every day（普段の習慣）なら現在形（3単現のs）を使う。",
          exampleEn: "Miku is singing on the stage now, and she usually practices hard.",
          exampleJp: "ミクは今ステージで歌っていて、普段は熱心に練習しています。"
        },
        {
          id: 8,
          title: "一般動詞の過去形",
          topics: "規則動詞(-ed) / 不規則動詞の過去形 / did / didn't",
          core: "今の話ではなく、「昨日〜した」「昔〜した」と過去の出来事・ストーリーを語れる。",
          formula: "主語 + 動詞の過去形 / 疑問文: Did + 主語 + 原形? / 否定: didn't + 原形",
          trap: "Did や didn't を使ったら後ろの動詞は原形に戻す！また fight → fought、write → wrote、go → went などの不規則変化は声に出して覚えよう。",
          exampleEn: "The heroes fought the powerful dragon yesterday, but they didn't lose.",
          exampleJp: "勇者たちは昨日その強力なドラゴンと戦いましたが、負けませんでした。"
        },
        {
          id: 9,
          title: "be動詞の過去形 / 過去進行形 / 特別用法のit",
          topics: "was / were / 過去進行形(was/were + -ing) / 天気・時刻のit",
          core: "「昔どんな状態だったか」や、「その時ちょうど〜していた最中だった」という過去のワンシーンを切り取れる。",
          formula: "was(were) ~ / 過去進行形: was(were) + -ing / 天気・時刻の主語は It",
          trap: "単数なら was、複数・you なら were。天気（It was rainy.）や時刻（What time was it?）の主語には必ず It を使う。",
          exampleEn: "It was rainy at that time, and Zi-O was thinking about his future.",
          exampleJp: "その時雨降りで、ジオウは自分の未来について考えていました。"
        },
        {
          id: 10,
          title: "be going to / 助動詞",
          topics: "be going to + 原形 / will / may / must / Why...? / How...?",
          core: "これからの「未来の予定」や、「〜しなければならない（義務）」「〜してもよい（許可）」など話し手の気持ちを動詞にプラスできる。",
          formula: "be going to + 原形 / will(must, may) + 動詞の原形 / Why...? — Because ~",
          trap: "will / must / may などの助動詞の後ろも常に動詞の原形！Why（なぜ）で聞かれたら Because（〜だから）で答える。",
          exampleEn: "We must defeat the Demon Lord, and we are going to leave tomorrow.",
          exampleJp: "私たちは魔王を倒さなければならず、明日出発する予定です。"
        },
        {
          id: 11,
          title: "There is (are) ~ の文 / 数や量の表現",
          topics: "There is(are) ~ / many / much / some / any",
          core: "新しい話題として「（ある場所に）〜がいる・ある」と存在を知らせる表現と、数や量の多さ・少なさを表す。",
          formula: "There is + 単数(不可算)名詞 / There are + 複数名詞",
          trap: "数えられる複数名詞なら many、water や gold など数えられない名詞なら much を使う。疑問文・否定文の「いくつかの」は some ではなく any！",
          exampleEn: "There are three treasure chests, but there isn't any gold inside.",
          exampleJp: "3つの宝箱がありますが、中にはゴールドがまったく入っていません。"
        },
        {
          id: 12,
          title: "比較",
          topics: "原級(as ~ as) / 比較級(-er than / more) / 最上級(the -est / most)",
          core: "2つのものを比べて「〜よりすごい（比較級）」「同じくらい（原級）」と言ったり、グループの中で「一番〜だ（最上級）」とナンバーワンを決めたりできる。",
          formula: "as + 原級 + as / 比較級 + than / the + 最上級 + in(of) ~",
          trap: "as ~ as の間は必ず「原級」！最上級には the をつけ、good → better → best のような不規則変化もセットで押さえよう。",
          exampleEn: "Star Platinum is faster than Crazy Diamond, and Loto's sword is the strongest.",
          exampleJp: "スタープラチナはクレイジー・ダイヤモンドより速く、ロトのつるぎは最強です。"
        }
      ]
    },
    {
      num: 2,
      color: "lime",
      subtitle: "不定詞・動名詞・受動態・現在完了・関係代名詞など中学後半を一気に固めよう",
      lessons: [
        {
          id: 1,
          title: "接続詞 1 / 感嘆文",
          topics: "等位接続詞 / 命令文, and(or) / 時を表す接続詞 / 感嘆文",
          core: "2つの文を「〜のとき」「〜する前に・後で」と時間的につないだり、「なんて〜なんだ！」と感情を込めて叫んだりできる。",
          formula: "when / before / after + S + V / 命令文, and(or) ~ / What + 名詞 + S + V! / How + 形容詞(副詞) + S + V!",
          trap: "時を表す接続詞（when / before / after）の節の中では、未来のことでも will を使わず現在形にする！感嘆文は名詞があれば What、形容詞・副詞だけなら How。",
          exampleEn: "What a powerful Stand it is! Call me when you are ready.",
          exampleJp: "なんて強力なスタンドなんだ！準備ができたら私を呼んで。"
        },
        {
          id: 2,
          title: "接続詞 2 / 助動詞表現",
          topics: "if / because / though / that節 / Shall I(we) / Will you / have to",
          core: "「もし〜なら」「〜だけれども」と条件や理由をつけて論理的に話したり、相手に丁寧な申し出・依頼をしたりできる。",
          formula: "if / because / though + S + V / I think (that) S + V / have to + 原形",
          trap: "if（もし〜なら）の節の中も未来のことは現在形！また must not（〜してはいけない）と don't have to（〜しなくてよい）の意味の違いは超頻出。",
          exampleEn: "If you use this item, you don't have to fight alone.",
          exampleJp: "もしこのアイテムを使えば、あなたは一人で戦う必要はありません。"
        },
        {
          id: 3,
          title: "文型 (SV / SVC / SVO / SVOO / SVOC)",
          topics: "第1〜第5文型 / 授与動詞の書き換え / call A B, make A B",
          core: "英語の語順の5つの設計図（文型）を理解し、「AにBをあげる」「AをBの状態にする」と複雑な動きをスッキリ表せる。",
          formula: "SVOO（人にモノを）＝ SVO + to/for + 人 / SVOC（O＝Cの状態にする・呼ぶ）",
          trap: "give / show / teach は to 人、buy / make / cook は for 人に書き換える。SVOCでは O と C にイコール関係（make him happy = 彼が幸せ）が成り立つ。",
          exampleEn: "Miku's songs always make us happy, and people call her a diva.",
          exampleJp: "ミクの歌はいつも私たちを幸せにし、人々は彼女を歌姫と呼びます。"
        },
        {
          id: 4,
          title: "不定詞 (名詞用法・副詞用法・形容詞用法)",
          topics: "to + 動詞の原形（〜すること / 〜するために / 〜するための）",
          core: "動詞の前に to をつけることで、「〜すること（名詞）」「〜するために（目的）」「〜するための（名詞説明）」の3つの役割に変身させられる。",
          formula: "to + 動詞の原形（名詞用法：主語・目的語・補語 / 副詞用法：目的・感情の原因 / 形容詞用法：名詞の後ろ）",
          trap: "名詞を後ろから説明する形容詞用法の語順に注意（something cold to drink＝何か冷たい飲み物）。感情の形容詞（glad / surprised）の後ろの to は「〜して（原因）」。",
          exampleEn: "Kirby went to the kitchen to find something sweet to eat.",
          exampleJp: "カービィは何か甘い食べ物を探すために台所へ行きました。"
        },
        {
          id: 5,
          title: "動名詞",
          topics: "動詞のing形（〜すること）/ 不定詞と動名詞の使い分け / 慣用表現",
          core: "動詞を -ing 形にして名詞化し、「〜すること」という行為そのものを主語や目的語にできる。",
          formula: "動詞のing形（enjoy / finish / stop + ~ing / 前置詞 + ~ing）",
          trap: "enjoy / finish / stop / practice は後ろに動名詞（~ing）しかとれない！逆に want / hope / decide は to不定詞のみ。前置詞（in / at / for / without）の後ろも必ず ~ing。",
          exampleEn: "Sento enjoys inventing new gadgets without taking a break.",
          exampleJp: "戦兎は休憩をとらずに新しいガジェットを発明することを楽しみます。"
        },
        {
          id: 6,
          title: "受動態 (受け身)",
          topics: "be動詞 + 過去分詞 / by以外の前置詞 / SVOO・SVOCの受動態",
          core: "「〜する」ではなく「〜される」と、動作を受ける側を主役にして客観的な事実や状態を表現できる。",
          formula: "be動詞 + 過去分詞 (+ by 行為者)",
          trap: "過去分詞のスペル（written / spoken / built / known）と時制（is か was か）に注意！be interested in / be known to(for) / be filled with など by 以外を使う熟語も頻出。",
          exampleEn: "This legendary sword was forged by a great blacksmith.",
          exampleJp: "この伝説の剣は偉大な鍛冶屋によって鍛えられました。"
        },
        {
          id: 7,
          title: "現在完了・現在完了進行形",
          topics: "have(has) + 過去分詞（完了・結果 / 経験 / 継続）/ have been ~ing",
          core: "過去と現在を矢印でつなぎ、「ちょうど〜したところだ」「今まで〜したことがある」「ずっと〜し続けている」を表現できる。",
          formula: "have (has) + 過去分詞 / 継続の動作は have (has) been + ~ing",
          trap: "yesterday / ago / When ~? など「過去の1点」を表す語句とは一緒に使えない！for（〜の間＝期間）と since（〜以来＝起点）の使い分けも重要。",
          exampleEn: "Jotaro has protected his friends since the journey began.",
          exampleJp: "承太郎は旅が始まって以来、ずっと仲間たちを守り続けています。"
        },
        {
          id: 8,
          title: "名詞・不定代名詞・再帰代名詞",
          topics: "数えられる名詞・数えられない名詞 / one, another, the other / ~self",
          core: "漠然と「どれか1つ」「別のもう1つ」と指し示したり、「自分自身を」と主語と目的語が同じであることを表したりできる。",
          formula: "one（不特定の1つ）/ another（別のもう1つ）/ the other（残りの1つ）/ myself, yourself, himself...",
          trap: "2つあるときの1つ目は one、残りのもう1つは the other！3つ以上あるときの「別の1つ」は another。enjoy oneself（楽しく過ごす）などの再帰代名詞熟語も押さえよう。",
          exampleEn: "I have two Fullbottles. One is Rabbit, and the other is Tank.",
          exampleJp: "私はフルボトルを2本持っています。1つはラビットで、もう1つはタンクです。"
        },
        {
          id: 9,
          title: "後置修飾・分詞による修飾",
          topics: "現在分詞(~ing)と過去分詞による名詞の後ろからの修飾",
          core: "「〜している人」「〜されたモノ」のように、2語以上のまとまりを名詞の後ろに置いて詳しく説明できる。",
          formula: "名詞 + 現在分詞(~ing)（〜している…）/ 名詞 + 過去分詞（〜された…）",
          trap: "修飾される名詞との関係が「能動（〜している）」なら ~ing、「受動（〜される・された）」なら過去分詞！1語だけなら名詞の前に置く（a sleeping cat）。",
          exampleEn: "Look at the boy wearing a green hat and the sword found in the cave.",
          exampleJp: "緑の帽子をかぶっている少年と、洞窟で見つかった剣を見てごらん。"
        },
        {
          id: 10,
          title: "関係代名詞 (主格・目的格)",
          topics: "who / which / that（主格・目的格の使い分けと省略）",
          core: "2つの文を関係代名詞という接着剤でつなぎ、「〜する人」「私が〜したモノ」と名詞を文レベルで詳しく修飾できる。",
          formula: "先行詞(人) + who(that) + V ~ / 先行詞(モノ) + which(that) + V ~ / 先行詞 + (関係代名詞省略) + S + V",
          trap: "関係代名詞の後ろにすぐ動詞が来れば主格（省略不可）、後ろに「主語＋動詞」が来れば目的格（省略可）！先行詞が人なら who、モノなら which。",
          exampleEn: "The song (which) Miku sang yesterday is a masterpiece that everyone loves.",
          exampleJp: "ミクが昨日歌った曲は、誰もが愛する名曲です。"
        },
        {
          id: 11,
          title: "不定詞の発展的用法",
          topics: "形式主語 It ~ to / SVO + to / 疑問詞 + to / too ~ to / 原形不定詞",
          core: "「〜することは大切だ」「彼に〜するよう頼む」「何をするべきか」「〜すぎてできない」「〜させる」と表現の幅を一気に広げられる。",
          formula: "It is 形容詞 (for 人) to ~ / tell(ask, want) + 人 + to ~ / what(how) to ~ / too ~ to ~ / let(help) + 人 + 原形",
          trap: "make / let / have（使役動詞）や see / hear（知覚動詞）の後ろは to をつけない「原形不定詞」！too ~ to ... は「…するには〜すぎる（＝〜すぎて…できない）」。",
          exampleEn: "It is important for a hero to know how to use every skill.",
          exampleJp: "勇者にとって、全てのスキルの使い方を知っていることは重要です。"
        },
        {
          id: 12,
          title: "間接疑問・付加疑問・仮定法の基礎",
          topics: "疑問詞 + S + V（間接疑問）/ 付加疑問 / 仮定法過去 (If S + 過去形, S would ~) / wish",
          core: "疑問文を文の一部に組み込んだり、「〜だよね？」と念押ししたり、「もし今〜なら…なのに」と現実とは違う妄想・願望を語ったりできる。",
          formula: "間接疑問: 疑問詞 + S + V / 仮定法過去: If + S + 過去形(were), S + would(could) + 原形 / I wish + S + 過去形",
          trap: "間接疑問の語順は「疑問詞 + 主語 + 動詞」（× where is he → ○ where he is）！仮定法過去は「現在の事実に反する仮定」を表すため、動詞を過去形（be動詞は原則 were）にする。",
          exampleEn: "If I were a Stand user, I could see your Stand right now.",
          exampleJp: "もし私がスタンド使いなら、今すぐあなたのスタンドが見えるのに。"
        }
      ]
    },
    {
      num: 3,
      color: "amber",
      subtitle: "過去完了・関係副詞・分詞構文・仮定法など高校基礎の核心を突破しよう",
      lessons: [
        {
          id: 1,
          title: "時制・完了形 (過去完了・過去完了進行形)",
          topics: "時制復習 / 過去完了 (had + 過去分詞) / 過去完了進行形",
          core: "過去のある基準点よりも「さらに前の出来事（大過去）」や、その時点までずっと続いていた動作を時間軸の前後関係をハッキリさせて表現できる。",
          formula: "過去完了: had + 過去分詞 / 過去完了進行形: had been + ~ing",
          trap: "「私が駅に着いたとき、電車はすでに出発していた」のように、過去の2つの出来事の『先に行われた方』に had + 過去分詞を使う！",
          exampleEn: "When the hero reached the castle, the Demon Lord had already disappeared.",
          exampleJp: "勇者が城に着いたとき、魔王はすでに姿を消していました。"
        },
        {
          id: 2,
          title: "助動詞の発展的用法",
          topics: "推量を表す助動詞 (must / may / can't) / 助動詞 + have + 過去分詞",
          core: "現在の確信・推量だけでなく、「〜したに違いない」「〜したかもしれない」「〜すべきだったのに（後悔）」と過去の出来事に対する話し手の推量や後悔を表せる。",
          formula: "must have 過去分詞（〜したに違いない）/ may have 過去分詞（〜したかもしれない）/ should have 過去分詞（〜すべきだったのに）",
          trap: "「〜だったはずがない（過去の強い否定推量）」は mustn't have ではなく can't [couldn't] have + 過去分詞を使う！",
          exampleEn: "Dio can't have survived that attack, yet Jotaro stayed alert.",
          exampleJp: "ディオがあの攻撃を生き延びたはずがないが、それでも承太郎は警戒を解かなかった。"
        },
        {
          id: 3,
          title: "不定詞の発展 (it of to / seem to / 知覚動詞 / 完了不定詞)",
          topics: "it ~ of 人 to / 不定詞の否定形 (not to) / seem to / 知覚動詞 / 受動態・進行形・完了不定詞",
          core: "人の性質を評価したり、「〜のようだ」「（主節より前に）〜したようだ」と時間差や受け身・進行の意味を不定詞に込めたりできる。",
          formula: "It is 人の性質 of 人 to ~ / not to + 原形 / seem to have 過去分詞 / see + O + 原形(~ing)",
          trap: "kind / nice / wise / careless など『人の性格・性質』を表す形容詞のときは for ではなく of 人！また不定詞の否定は to の直前に not を置く。",
          exampleEn: "It was brave of Kirby to face the giant boss alone.",
          exampleJp: "一人で巨大なボスに立ち向かうとは、カービィは勇敢でした。"
        },
        {
          id: 4,
          title: "受動態の発展的用法",
          topics: "助動詞を含む受動態 / 進行形・完了形の受動態 / 句動詞・使役・知覚動詞の受動態",
          core: "「〜されている最中だ」「〜されてしまった」と時制と受け身を合体させたり、群動詞（look after 等）や使役・知覚動詞を受動態に転換したりできる。",
          formula: "進行形受動態: be being 過去分詞 / 完了形受動態: have been 過去分詞 / 使役・知覚の受動態: be made(seen) to 原形",
          trap: "能動態の make / see + O + 原形（toなし）を受動態にするときは、隠れていた to が復活して「be made [seen] to + 原形」になる！",
          exampleEn: "The new Kamen Rider was seen to transform on the rooftop.",
          exampleJp: "その新しい仮面ライダーが屋上で変身するのが目撃されました。"
        },
        {
          id: 5,
          title: "副詞節 (相関接続詞・多様な接続詞)",
          topics: "both A and B / not only A but also B / as soon as / so ~ that / unless",
          core: "「AだけでなくBも」「〜するとすぐに」「とても〜なので…」と、2つの文の論理関係（理由・目的・結果・条件・譲歩）を精密につなげる。",
          formula: "not only A but also B / as soon as S + V / so + 形容詞(副詞) + that S + V / unless (= if ~ not)",
          trap: "not only A but also B が主語になるとき、動詞は B に合わせる！また unless（〜しない限り）自体に否定の意味があるので後ろに not を重ねない。",
          exampleEn: "As soon as Miku started singing, the whole audience cheered.",
          exampleJp: "ミクが歌い始めるとすぐに、観客全員が歓声を上げました。"
        },
        {
          id: 6,
          title: "関係代名詞 (whose / what / 非制限用法)",
          topics: "所有格 whose / 先行詞を含む what / コンマつきの非制限用法",
          core: "「〜の（所有）」「〜するもの（こと）」と表現の幅を広げ、さらにコンマ（,）を使って補足情報を後ろからスマートに付け足せる。",
          formula: "先行詞 + whose + 名詞 / what (= the thing which) / 先行詞, who(which) ~",
          trap: "what はそれ自体に先行詞を含むため、前に名詞を置かない！また非制限用法（コンマあり）では関係代名詞 that は使えない。",
          exampleEn: "Giorno, whose dream is to become a gang-star, never gives up.",
          exampleJp: "ジョルノは、ギャングスターになることが夢なのだが、決してあきらめません。"
        },
        {
          id: 7,
          title: "関係副詞 (where / when / why / how)",
          topics: "前置詞 + 関係代名詞 / 関係副詞 where, when, why, how / 非制限用法",
          core: "場所・時・理由・方法を表す名詞の後ろに「完全な文」をつなげて、「〜する場所」「〜した日」と詳しく描写できる。",
          formula: "場所 + where + 完全な文 / 時 + when + 完全な文 / the reason why / the way (how)",
          trap: "関係代名詞（which）の後ろは主語や目的語が欠けた『不完全な文』、関係副詞（where / when）の後ろは『完全な文』になる！the way と how は同時に並べない。",
          exampleEn: "This is the village where the legendary hero was born.",
          exampleJp: "ここは、その伝説の勇者が生まれた村です。"
        },
        {
          id: 8,
          title: "名詞節 (疑問詞節・if/whether・It ~ that)",
          topics: "疑問詞に導かれた名詞節 / 名詞節を導く if, whether / 形式主語 It ~ that...",
          core: "「〜かどうか」「〜ということ」という文のカタマリを、主語や目的語として大きな文の中に組み込める。",
          formula: "whether (if) + S + V（〜かどうか）/ It is 形容詞 that + S + V",
          trap: "主語の位置や前置詞の後ろで「〜かどうか」を表すときは if ではなく whether を使う！語順は必ず「S + V」の平叙文順。",
          exampleEn: "I don't know whether this Ride Chemy Card will work or not.",
          exampleJp: "私はこのライドケミートレカが機能するかどうか分かりません。"
        },
        {
          id: 9,
          title: "分詞・分詞構文",
          topics: "SVC(=分詞) / SVOC(=分詞) / 分詞構文（時・理由・付帯状況）",
          core: "「〜された状態になる」「Oが〜しているのを見る」と補語に分詞を使い、さらに接続詞＋主語を省略した「分詞構文」で文をスッキリ洗練させられる。",
          formula: "keep(leave) + O + ~ing(過去分詞) / 分詞構文: ~ing(過去分詞) ~, S + V",
          trap: "分詞構文の意味上の主語は主節の主語と一致する！主語が「〜する側」なら ~ing、「〜される側」なら過去分詞で始める（否定は Not ~ing）。",
          exampleEn: "Hearing the melody, everyone remembered their childhood.",
          exampleJp: "そのメロディを聞いて、みんな子供時代を思い出しました。"
        },
        {
          id: 10,
          title: "さまざまな比較表現",
          topics: "比較級の強調 (much / far) / the 比較級, the 比較級 / no more than / 最上級表現",
          core: "「ずっと〜だ」「〜すればするほどますます…」「〜にすぎない」「他のどれよりも〜だ」など、細かなニュアンスを込めた比較ができる。",
          formula: "much(far) + 比較級 / The + 比較級 ~, the + 比較級 ... / 比較級 + than any other + 単数名詞",
          trap: "比較級の強調に very は使えない（much / far / even を使う）！また than any other の後ろは『単数名詞』にする。",
          exampleEn: "The more battles the hero wins, the stronger he becomes.",
          exampleJp: "その勇者が戦いに勝てば勝つほど、彼はますます強くなります。"
        },
        {
          id: 11,
          title: "仮定法 (仮定法過去・仮定法過去完了・wish / as if)",
          topics: "仮定法過去 / 仮定法過去完了 / I wish + 仮定法 / as if + 仮定法",
          core: "現在の妄想（仮定法過去）に加えて、「もしあの時〜していたら、…だったのに」と過去の事実と逆のタラレバ（仮定法過去完了）を表現できる。",
          formula: "仮定法過去完了: If + S + had 過去分詞, S + would(could) have 過去分詞 / as if + S + 過去形(had 過去分詞)",
          trap: "『現在の話』なら過去形、『過去の話』なら過去完了形（had + 過去分詞）と、時制を1つずつ過去にズラすのが仮定法の鉄則！",
          exampleEn: "If Jotaro had arrived a minute later, they would have lost the battle.",
          exampleJp: "もし承太郎が1分遅く到着していたら、彼らは戦いに負けていたでしょう。"
        },
        {
          id: 12,
          title: "さまざまな表現 (強調・否定・倒置)",
          topics: "強調構文 (It is ~ that...) / 部分否定 (not all / not always) / 否定語句の倒置",
          core: "文の特定の要素をスポットライトのように強調したり、「いつも〜とは限らない（部分否定）」と言ったり、否定語を文頭に出して語順を倒置させたりできる。",
          formula: "強調構文: It is(was) + 強調語句 + that ~ / 部分否定: not + all(every, always) / 倒置: Never + 疑問文の語順",
          trap: "not all / not every / not always は「全て〜ない（全体否定）」ではなく『全てが〜というわけではない（部分否定）』！否定語（Never / Seldom）が文頭に出たら後ろは疑問文の語順になる。",
          exampleEn: "It was Kirby that saved Dream Land from the dark matter.",
          exampleJp: "ダークマターからプププランドを救ったのは、まさにカービィでした。"
        }
      ]
    },
    {
      num: 4,
      color: "sky",
      subtitle: "未来完了・独立分詞構文・複合関係詞・混合仮定法など高校全範囲を完成させよう",
      lessons: [
        {
          id: 1,
          title: "時制・時制の一致",
          topics: "未来進行形 / 未来完了 / 過去完了 / 時制の一致の例外",
          core: "「未来のある時点でちょうど〜しているだろう」「未来のその時までに〜し終えているだろう」と、未来の基準点にカメラを置いて時間軸を精密に描き分けられる。",
          formula: "未来進行形: will be + ~ing / 未来完了: will have + 過去分詞 / 時制の一致: 主節が過去なら従属節も過去",
          trap: "by the time ~（〜する頃までには）などの未来の期限と一緒に使うときは未来完了（will have + 過去分詞）！また『不変の真理・現在の習慣』は主節が過去でも現在形のままにする。",
          exampleEn: "By next month, the heroes will have completed their training.",
          exampleJp: "来月までには、勇者たちは修行を終えているでしょう。"
        },
        {
          id: 2,
          title: "助動詞 (need / 慣用表現 / 提案・要求のshould)",
          topics: "助動詞 need / cannot help ~ing / may well / used to / that節のshould",
          core: "「〜せざるを得ない」「〜するのももっともだ」といった洗練された感情表現や、「〜することを提案・要求する」という強い意志を正確に伝えられる。",
          formula: "cannot help ~ing（〜せずにはいられない）/ may well + 原形（〜するのももっともだ）/ suggest(insist, demand) that S (should) + 原形",
          trap: "suggest / demand / require などの後ろの that節では、主語が3人称単数でも時制が過去でも、動詞は「(should) + 原形」になる超頻出ルールに注意！",
          exampleEn: "Jotaro suggested that they (should) attack the enemy at dawn.",
          exampleJp: "承太郎は夜明けに敵を攻撃すべきだと提案しました。"
        },
        {
          id: 3,
          title: "不定詞 1 (形式目的語・結果・慣用表現)",
          topics: "make / find / think it 形容詞 to ~ / only to ~ / 独立不定詞",
          core: "「〜することを可能・困難にする」と目的語の位置に不定詞をスッキリ収めたり、「…したが結局〜した（結果）」とストーリーの結末を語ったりできる。",
          formula: "make(find, think) + it + 形容詞(名詞) + (for 人) + to ~ / only to + 原形（〜したが結局…）",
          trap: "SVOCのOに長い to不定詞を直接置くことはできないため、必ず仮の目的語 it を置いて後ろへ逃がす！",
          exampleEn: "Sento's invention made it possible for them to travel between worlds.",
          exampleJp: "戦兎の発明によって、彼らが世界間を移動することが可能になりました。"
        },
        {
          id: 4,
          title: "不定詞 2 (自動詞+to / be to構文 / 代不定詞)",
          topics: "seem to / happen to / turn out to / be to構文 / 代不定詞",
          core: "「たまたま〜する」「〜だと判明する」といった偶然や結果、さらには「〜する予定・運命だ（be to）」という硬めの表現まで使いこなせる。",
          formula: "happen to + 原形（たまたま〜する）/ turn out (to be) ~（〜だと判明する）/ be + to 原形（予定・義務・可能・運命・意図）",
          trap: "前に出た動詞句の繰り返しを避けるとき、to だけ残して後ろを省略できる（代不定詞：You can use it if you want to.）。",
          exampleEn: "The mysterious stranger turned out to be a legendary Kamen Rider.",
          exampleJp: "その謎の人物は、伝説の仮面ライダーであることが判明しました。"
        },
        {
          id: 5,
          title: "動名詞 (意味上の主語・完了形・受動態・慣用表現)",
          topics: "所有格・目的格 + ~ing / having + 過去分詞 / being + 過去分詞 / 慣用表現",
          core: "「誰が〜することか（意味上の主語）」を明示したり、「〜されたこと（受動）」「以前〜したこと（完了）」と時間差・受け身を動名詞に込めたりできる。",
          formula: "意味上の主語: 所有格(目的格) + ~ing / 完了動名詞: having + 過去分詞 / 受動動名詞: being + 過去分詞",
          trap: "look forward to ~ing / be used to ~ing / object to ~ing の to は不定詞ではなく『前置詞』なので、後ろには必ず ~ing を置く！",
          exampleEn: "Kirby is proud of having defeated the nightmare monster.",
          exampleJp: "カービィは悪夢の怪物を倒したことを誇りに思っています。"
        },
        {
          id: 6,
          title: "分詞 (独立分詞構文・慣用表現・付帯状況のwith)",
          topics: "条件・譲歩の分詞構文 / 独立分詞構文 / generally speaking / with + O + 分詞",
          core: "主節と主語が異なる場合の「独立分詞構文」や、「〜しながら・〜された状態で（with + O + 分詞）」を使って情景を映画のワンシーンのように描写できる。",
          formula: "独立分詞構文: 意味上の主語 + ~ing(過去分詞) / 付帯状況: with + O + ~ing(能動) / 過去分詞(受動)",
          trap: "with + O + 分詞では、O と分詞の関係が「Oが〜している」なら ~ing、「Oが〜された（腕を組んで＝with his arms folded）」なら過去分詞を選ぶ！",
          exampleEn: "Jotaro stood silently with his arms folded, watching the enemy.",
          exampleJp: "承太郎は腕を組んだまま静かに立ち、敵を見つめていました。"
        },
        {
          id: 7,
          title: "関係詞 (whatの慣用・関係形容詞・複合関係詞)",
          topics: "what is more / what S is / 複合関係代名詞 (whoever/whatever) / 複合関係副詞 (wherever/however)",
          core: "「〜する人は誰でも」「たとえ何が〜しようとも」「どこへ行こうとも」と、譲歩や全称のニュアンスを1語の関係詞で力強く表現できる。",
          formula: "whoever（〜する人は誰でも）/ whatever（〜するものは何でも・たとえ何が〜でも）/ however + 形容詞(副詞) + S + V（たとえどんなに〜でも）",
          trap: "however が「たとえどんなに〜でも」の譲歩を表すときは、直後に必ず形容詞または副詞が来る（However hard he tries, ...）！",
          exampleEn: "No matter how strong the boss is (= However strong the boss is), we won't lose.",
          exampleJp: "たとえそのボスがどんなに強くても、私たちは負けません。"
        },
        {
          id: 8,
          title: "比較 (特別な用法・慣用表現・否定+比較級)",
          topics: "the 比較級 of the two / no more ~ than / not so much A as B / 否定 + 比較級",
          core: "「2人のうちより〜な方」「AというよりむしろB」「〜ほど…なものはいない（最上級相当）」など、入試レベルの高度な比較表現を使いこなせる。",
          formula: "the + 比較級 + of the two / not so much A as B（AというよりむしろB）/ 否定語 + 比較級（〜ほど…なものはない）",
          trap: "2つを比べて「より〜な方」と特定するときは、比較級なのに前に定冠詞 the をつける（the stronger of the two）！",
          exampleEn: "Nothing is more precious than true friendship in an adventure.",
          exampleJp: "冒険において、真の友情ほど大切なものはありません。"
        },
        {
          id: 9,
          title: "仮定法 (混合仮定法・ifの省略・ifに代わる表現)",
          topics: "If S + had 過去分詞, S + would 原形(now) / Were I ~ / Had I ~ / Without ~ / Otherwise",
          core: "「もしあの時〜していたら、今ごろ…なのに（混合仮定法）」と過去と現在をつないだり、if を省略して倒置させたり、Without 1語で仮定を表したりできる。",
          formula: "混合仮定法: If + S + had 過去分詞, S + would + 原形 (now) / if省略倒置: Were I ~ / Had S + 過去分詞",
          trap: "帰結節に now / today があるときは「あの時〜していれば、今〜なのに」という混合仮定法になるため、後半は would have 過去分詞ではなく「would + 原形」にする！",
          exampleEn: "Had it not been for Miku's song, I wouldn't be here today.",
          exampleJp: "もしミクの歌がなかったら、私は今日ここにいないでしょう。"
        },
        {
          id: 10,
          title: "話法・倒置・同格・挿入",
          topics: "直接話法と間接話法の転換 / 否定語・場所の倒置 / 同格のthat / 句や節の挿入",
          core: "他人の発言を自分の言葉として伝えたり（間接話法）、名詞の内容を「〜という事実（同格）」で詳しく説明したり、複雑な長文の構造を見抜いたりできる。",
          formula: "間接話法: tell + 人 + that + S + V（時制の一致）/ 同格: the fact(news, idea) that + 完全な文",
          trap: "関係代名詞の that の後ろは『不完全な文』だが、同格の that（the fact that ~）の後ろは主語も目的語も欠けていない『完全な文』が続く！",
          exampleEn: "We cannot ignore the fact that the Demon Lord has revived.",
          exampleJp: "私たちは、魔王が復活したという事実を無視することはできません。"
        }
      ]
    }
  ],

  // ---------------------------------------------------------------------
  // 問題データベース（STAGE 1〜2: 各72問 ＋ STAGE 3: 99問 ＋ STAGE 4: 60問 ＝ 計303問）
  //   5テーマ：ドラクエ / JOJO / カービィ / 仮面ライダー / ボカロ
  //   type: "reorder" の問題は並べ替え問題（answer を空白で区切った単語を並べる）
  // ---------------------------------------------------------------------
  questions: [
    // ==================== STAGE 1 ====================
    // --- Lesson 1: be動詞の文 1 (I am / You are / This is / a, an) ---
    {
      id: "S1L1-1", stage: 1, lesson: 1, theme: "ドラクエ",
      grammarPoint: "I am ~ / 冠詞 a",
      jp: "私はアリアハン出身の勇者です。",
      enBefore: "I ", enAfter: " a hero from Aliahan.",
      answer: "am", choices: ["am", "is", "are", "do"],
      explanation: "主語が I（私）のときのbe動詞は am を使います。"
    },
    {
      id: "S1L1-2", stage: 1, lesson: 1, theme: "カービィ",
      grammarPoint: "This is ~ / 冠詞 an",
      jp: "これは無敵キャンディです。",
      enBefore: "This is ", enAfter: " Invincible Candy.",
      answer: "an", choices: ["an", "a", "am", "are"],
      explanation: "後ろの単語 Invincible が母音（アイウエオの音）で始まるので、a ではなく an を使います。"
    },
    {
      id: "S1L1-3", stage: 1, lesson: 1, theme: "JOJO",
      grammarPoint: "Are you ~? とその答え方",
      jp: "「あなたはスタンド使いですか？」「はい、そうです。」",
      enBefore: "Are you a Stand user? — Yes, I ", enAfter: ".",
      answer: "am", choices: ["am", "do", "is", "are"],
      explanation: "Are you ~? で聞かれたら、I am（または I'm not）で答えます。Yes, I do. にしないよう注意！"
    },
    {
      id: "S1L1-4", stage: 1, lesson: 1, theme: "仮面ライダー",
      grammarPoint: "That is not ~ (否定文)",
      jp: "あれはただのベルトではありません。変身ドライバーです！",
      enBefore: "That ", enAfter: " just a belt. It is a transformation driver!",
      answer: "is not", choices: ["is not", "am not", "are not", "do not"],
      explanation: "That（あれは）は単数扱いなので、be動詞の否定形は is not（isn't）を使います。"
    },
    {
      id: "S1L1-5", stage: 1, lesson: 1, theme: "ボカロ",
      grammarPoint: "You are ~",
      jp: "あなたは素晴らしいボカロP（音楽プロデューサー）です。",
      enBefore: "You ", enAfter: " a great Vocaloid producer.",
      answer: "are", choices: ["are", "is", "am", "does"],
      explanation: "主語が You（あなた）のときのbe動詞は、単数でも複数でも常に are です。"
    },
    {
      id: "S1L1-6", stage: 1, lesson: 1, theme: "ドラクエ",
      grammarPoint: "Is this ~? の答え方",
      jp: "「これはロトの剣ですか？」「いいえ、違います。」",
      enBefore: "Is this Loto's sword? — No, ", enAfter: " isn't.",
      answer: "it", choices: ["it", "this", "that", "he"],
      explanation: "Is this ~? や Is that ~? で聞かれたとき、答えの主語は代名詞の it に置き換えます。"
    },

    // --- Lesson 2: be動詞の文 2 (He/She is / What is~? / 形容詞 / Who is~?) ---
    {
      id: "S1L2-1", stage: 1, lesson: 2, theme: "JOJO",
      grammarPoint: "Who is ~? (人を尋ねる疑問詞)",
      jp: "あの帽子をかぶった背の高い男性は誰ですか？",
      enBefore: "", enAfter: " is that tall man with the hat?",
      answer: "Who", choices: ["Who", "What", "Where", "Whose"],
      explanation: "人について「誰ですか？」と尋ねるときは疑問詞 Who を使います。"
    },
    {
      id: "S1L2-2", stage: 1, lesson: 2, theme: "ボカロ",
      grammarPoint: "She is ~ / 形容詞",
      jp: "初音ミクは世界中でとても人気があります。",
      enBefore: "Hatsune Miku ", enAfter: " very popular all over the world.",
      answer: "is", choices: ["is", "are", "does", "am"],
      explanation: "popular（人気がある）は形容詞なので、一般動詞ではなく be動詞（is）とセットで使います。"
    },
    {
      id: "S1L2-3", stage: 1, lesson: 2, theme: "カービィ",
      grammarPoint: "What is ~? (ものを尋ねる疑問詞)",
      jp: "デデデ大王の手の中にあるあれは何ですか？",
      enBefore: "", enAfter: " is that in King Dedede's hand?",
      answer: "What", choices: ["What", "Who", "How", "When"],
      explanation: "モノや事柄について「何ですか？」と尋ねるときは What を使います。"
    },
    {
      id: "S1L2-4", stage: 1, lesson: 2, theme: "仮面ライダー",
      grammarPoint: "He is not ~",
      jp: "彼は敵ではありません。私たちの味方です。",
      enBefore: "He ", enAfter: " an enemy. He is our ally.",
      answer: "isn't", choices: ["isn't", "aren't", "doesn't", "don't"],
      explanation: "主語が He（彼）のときのbe動詞の否定形は is not（短縮形 isn't）です。"
    },
    {
      id: "S1L2-5", stage: 1, lesson: 2, theme: "ドラクエ",
      grammarPoint: "複数形の主語 + are",
      jp: "メタルスライムたちはとても素早いです。",
      enBefore: "Metal Slimes ", enAfter: " very fast.",
      answer: "are", choices: ["are", "is", "am", "do"],
      explanation: "主語が Metal Slimes と複数形になっているので、be動詞は are を使います。"
    },
    {
      id: "S1L2-6", stage: 1, lesson: 2, theme: "JOJO",
      grammarPoint: "形容詞の位置（名詞の前）",
      jp: "それは黄金の夢です。",
      enBefore: "It is a ", enAfter: " dream.",
      answer: "golden", choices: ["golden", "goldly", "is golden", "very"],
      explanation: "形容詞（golden）は名詞（dream）のすぐ前に置いて修飾します。"
    },

    // --- Lesson 3: 一般動詞の文 1 ---
    {
      id: "S1L3-1", stage: 1, lesson: 3, theme: "カービィ",
      grammarPoint: "What do you ~?",
      jp: "「あなたは朝食に何を食べますか？」「マキシムトマトを食べます。」",
      enBefore: "What ", enAfter: " you eat for breakfast? — I eat a Maxim Tomato.",
      answer: "do", choices: ["do", "are", "does", "is"],
      explanation: "一般動詞（eat）の疑問文で主語が you のときは、前に do を置きます。"
    },
    {
      id: "S1L3-2", stage: 1, lesson: 3, theme: "ボカロ",
      grammarPoint: "代名詞の目的格 (them)",
      jp: "私は鏡音リンとレンが大好きです。毎日彼らの曲を聴きます。",
      enBefore: "I love Kagamine Rin and Len. I listen to ", enAfter: " every day.",
      answer: "them", choices: ["them", "they", "their", "theirs"],
      explanation: "前置詞 to の後ろ（目的語の位置）なので、they の目的格 them を使います。"
    },
    {
      id: "S1L3-3", stage: 1, lesson: 3, theme: "仮面ライダー",
      grammarPoint: "指示代名詞の複数形 (These / Those)",
      jp: "これらは新しいライドケミートレカです。",
      enBefore: "", enAfter: " are new Ride Chemy Cards.",
      answer: "These", choices: ["These", "This", "That", "It"],
      explanation: "後ろが are と複数形（Cards）なので、This の複数形 These（これらは）を選びます。"
    },
    {
      id: "S1L3-4", stage: 1, lesson: 3, theme: "ドラクエ",
      grammarPoint: "不規則な複数形 (people)",
      jp: "多くの人々がその酒場で勇者を待っています。",
      enBefore: "Many ", enAfter: " wait for the hero at the tavern.",
      answer: "people", choices: ["people", "peoples", "person", "a person"],
      explanation: "people は s をつけなくても「人々」という複数の意味になる重要な単語です（1人なら a person）。"
    },
    {
      id: "S1L3-5", stage: 1, lesson: 3, theme: "JOJO",
      grammarPoint: "代名詞の目的格 (him)",
      jp: "承太郎は強いスタンドを持っています。ディオは彼を知っています。",
      enBefore: "Jotaro has a strong Stand. Dio knows ", enAfter: ".",
      answer: "him", choices: ["him", "he", "his", "himself"],
      explanation: "動詞 knows（〜を知っている）の目的語なので、he の目的格 him を使います。"
    },
    {
      id: "S1L3-6", stage: 1, lesson: 3, theme: "カービィ",
      grammarPoint: "一般動詞の否定文 (don't)",
      jp: "ワドルディたちはその武器を使いません。",
      enBefore: "Waddle Dees ", enAfter: " use that weapon.",
      answer: "don't", choices: ["don't", "aren't", "doesn't", "not"],
      explanation: "一般動詞 use の否定文で主語が複数（Waddle Dees）のときは don't（do not）を使います。"
    },

    // --- Lesson 4: 一般動詞の文 2 / 疑問詞 1 ---
    {
      id: "S1L4-1", stage: 1, lesson: 4, theme: "JOJO",
      grammarPoint: "3人称単数現在の s (has)",
      jp: "仗助は「クレイジー・ダイヤモンド」というスタンドを持っています。",
      enBefore: "Josuke ", enAfter: " a Stand named Crazy Diamond.",
      answer: "has", choices: ["has", "have", "is have", "having"],
      explanation: "主語が Josuke（3人称単数）で現在の文なので、have は不規則に変化して has になります。"
    },
    {
      id: "S1L4-2", stage: 1, lesson: 4, theme: "ボカロ",
      grammarPoint: "3人称単数現在の疑問文 (Does)",
      jp: "巡音ルカは英語と日本語を話しますか？",
      enBefore: "", enAfter: " Megurine Luka speak English and Japanese?",
      answer: "Does", choices: ["Does", "Do", "Is", "Has"],
      explanation: "一般動詞 speak の疑問文で主語が3人称単数（Megurine Luka）のときは、文頭に Does を置きます。"
    },
    {
      id: "S1L4-3", stage: 1, lesson: 4, theme: "ドラクエ",
      grammarPoint: "疑問詞 Where (場所を尋ねる)",
      jp: "「あなたはどこでそのはがねのつるぎを買いますか？」「次の町でです。」",
      enBefore: "", enAfter: " do you buy the steel sword? — In the next town.",
      answer: "Where", choices: ["Where", "When", "Who", "Which"],
      explanation: "答えが In the next town（次の町で）と場所を表しているので、Where（どこで）を使います。"
    },
    {
      id: "S1L4-4", stage: 1, lesson: 4, theme: "仮面ライダー",
      grammarPoint: "3人称単数現在の s (gives)",
      jp: "仮面ライダーギーツは決してあきらめません。",
      enBefore: "Kamen Rider Geats never ", enAfter: " up.",
      answer: "gives", choices: ["gives", "give", "giving", "is give"],
      explanation: "never は否定の意味を持ちますが doesn't と違い動詞の原形には戻さないため、3単現の s をつけて gives にします。"
    },
    {
      id: "S1L4-5", stage: 1, lesson: 4, theme: "カービィ",
      grammarPoint: "3人称単数現在の es (flies)",
      jp: "メタナイトはよく夜空を飛びます。",
      enBefore: "Meta Knight often ", enAfter: " in the night sky.",
      answer: "flies", choices: ["flies", "flys", "fly", "is fly"],
      explanation: "子音字＋y で終わる動詞 fly に3単現の s をつけるときは、y を i に変えて es（flies）にします。"
    },
    {
      id: "S1L4-6", stage: 1, lesson: 4, theme: "ボカロ",
      grammarPoint: "疑問詞 When (時を尋ねる)",
      jp: "「マジカルミライのコンサートはいつ始まりますか？」「7月にです。」",
      enBefore: "", enAfter: " does the Magical Mirai concert start? — In July.",
      answer: "When", choices: ["When", "Where", "What", "Whose"],
      explanation: "答えが In July（7月に）と時を表しているので、When（いつ）を使います。"
    },

    // --- Lesson 5: 所有代名詞 / 疑問詞 2 ---
    {
      id: "S1L5-1", stage: 1, lesson: 5, theme: "仮面ライダー",
      grammarPoint: "疑問詞 Whose (誰のもの)",
      jp: "「これは誰のフルボトルですか？」「戦兎のものです。」",
      enBefore: "", enAfter: " Fullbottle is this? — It's Sento's.",
      answer: "Whose", choices: ["Whose", "Who", "Which", "What"],
      explanation: "「誰の〜」と所有者を尋ねるときは Whose + 名詞 の語順にします。"
    },
    {
      id: "S1L5-2", stage: 1, lesson: 5, theme: "ドラクエ",
      grammarPoint: "所有代名詞 (mine)",
      jp: "このやくそうは私のです。あなたのはその袋の中にあります。",
      enBefore: "This medicinal herb is ", enAfter: ". Yours is in that bag.",
      answer: "mine", choices: ["mine", "my", "me", "I"],
      explanation: "後ろに名詞を伴わず「私のもの」と1語で表すときは所有代名詞 mine を使います。"
    },
    {
      id: "S1L5-3", stage: 1, lesson: 5, theme: "カービィ",
      grammarPoint: "How many + 複数名詞",
      jp: "カービィはいくつのコピー能力を持っていますか？",
      enBefore: "How ", enAfter: " Copy Abilities does Kirby have?",
      answer: "many", choices: ["many", "much", "old", "tall"],
      explanation: "Copy Abilities のように数えられる名詞の「いくつ」を尋ねるときは How many を使います。"
    },
    {
      id: "S1L5-4", stage: 1, lesson: 5, theme: "JOJO",
      grammarPoint: "疑問詞 Which (どちら・どれ)",
      jp: "「どちらがあなたのスタンドですか、スタープラチナそれともザ・ワールド？」「スタープラチナです。」",
      enBefore: "", enAfter: " is your Stand, Star Platinum or The World? — Star Platinum.",
      answer: "Which", choices: ["Which", "What", "Who", "Where"],
      explanation: "2つ以上の選択肢から「どちら・どれ」と選ばせるときは Which を使います。"
    },
    {
      id: "S1L5-5", stage: 1, lesson: 5, theme: "ボカロ",
      grammarPoint: "How long (期間・長さ)",
      jp: "「そのボカロ曲はどのくらいの長さですか？」「約4分です。」",
      enBefore: "How ", enAfter: " is that Vocaloid song? — It's about four minutes long.",
      answer: "long", choices: ["long", "many", "much", "old"],
      explanation: "時間や物の「長さ」を尋ねるときは How long を使います。"
    },
    {
      id: "S1L5-6", stage: 1, lesson: 5, theme: "仮面ライダー",
      grammarPoint: "所有代名詞 (his)",
      jp: "これは彼のバイクではありません。彼のはあちらにあります。",
      enBefore: "This isn't his bike. ", enAfter: " is over there.",
      answer: "His", choices: ["His", "He", "Him", "He's"],
      explanation: "he の所有格（彼の）と所有代名詞（彼のもの）はどちらも同じ形の his です。"
    },

    // --- Lesson 6: 命令文 / Let's... / canを用いた文 ---
    {
      id: "S1L6-1", stage: 1, lesson: 6, theme: "ドラクエ",
      grammarPoint: "Let's + 動詞の原形",
      jp: "一緒に次のダンジョンを探検しましょう！",
      enBefore: "", enAfter: " explore the next dungeon together!",
      answer: "Let's", choices: ["Let's", "Let", "We let", "Lets"],
      explanation: "「〜しましょう」と誘うときは Let's（Let us の短縮形）＋動詞の原形を使います。"
    },
    {
      id: "S1L6-2", stage: 1, lesson: 6, theme: "JOJO",
      grammarPoint: "否定の命令文 (Don't + 原形)",
      jp: "その矢に触るな！それはとても危険だ。",
      enBefore: "", enAfter: " touch that arrow! It is very dangerous.",
      answer: "Don't", choices: ["Don't", "Not", "Doesn't", "No"],
      explanation: "「〜するな」と禁止を表す否定の命令文は、文頭に Don't + 動詞の原形を置きます。"
    },
    {
      id: "S1L6-3", stage: 1, lesson: 6, theme: "カービィ",
      grammarPoint: "can + 動詞の原形",
      jp: "カービィはどんな敵でも吸い込むことができます。",
      enBefore: "Kirby ", enAfter: " inhale any enemy.",
      answer: "can", choices: ["can", "cans", "is can", "can to"],
      explanation: "助動詞 can の後ろは、主語が3人称単数（Kirby）であっても動詞の原形（inhale）が来ます。"
    },
    {
      id: "S1L6-4", stage: 1, lesson: 6, theme: "仮面ライダー",
      grammarPoint: "be動詞の命令文 (Be + 形容詞)",
      jp: "気をつけろ！アナザーライダーが近づいているぞ。",
      enBefore: "", enAfter: " careful! Another Rider is coming.",
      answer: "Be", choices: ["Be", "Are", "Is", "Do"],
      explanation: "careful（注意深い）は形容詞なので、命令文にするときは原形の Be を文頭に置きます。"
    },
    {
      id: "S1L6-5", stage: 1, lesson: 6, theme: "ボカロ",
      grammarPoint: "Can you ~?",
      jp: "「あなたはその高い音を歌えますか？」「はい、歌えます。」",
      enBefore: "", enAfter: " you sing that high note? — Yes, I can.",
      answer: "Can", choices: ["Can", "Do", "Are", "Does"],
      explanation: "答えが Yes, I can. なので、助動詞 Can を文頭に出した疑問文にします。"
    },
    {
      id: "S1L6-6", stage: 1, lesson: 6, theme: "ドラクエ",
      grammarPoint: "can't + 動詞の原形",
      jp: "MPが足りないので、彼は今メラゾーマを唱えられません。",
      enBefore: "He ", enAfter: " cast Merazoma now because he doesn't have enough MP.",
      answer: "can't", choices: ["can't", "don't can", "isn't can", "not can"],
      explanation: "can の否定文は can't（cannot）を使い、後ろに動詞の原形（cast）を続けます。"
    },

    // --- Lesson 7: 現在進行形 ---
    {
      id: "S1L7-1", stage: 1, lesson: 7, theme: "ボカロ",
      grammarPoint: "現在進行形 (is + -ing)",
      jp: "ミクは今ステージの上で新しい歌を歌っています。",
      enBefore: "Miku ", enAfter: " a new song on the stage now.",
      answer: "is singing", choices: ["is singing", "singing", "sings", "are singing"],
      explanation: "now（今）がある現在の進行中の動作は「be動詞 + 動詞のing形」で表します。be動詞を忘れないこと！"
    },
    {
      id: "S1L7-2", stage: 1, lesson: 7, theme: "カービィ",
      grammarPoint: "ing形のつづり (running)",
      jp: "見て！カービィがワドルディと一緒に走っています。",
      enBefore: "Look! Kirby is ", enAfter: " with Waddle Dee.",
      answer: "running", choices: ["running", "runing", "runs", "run"],
      explanation: "短母音＋子音字で終わる run を ing形にするときは、最後の n を重ねて running にします。"
    },
    {
      id: "S1L7-3", stage: 1, lesson: 7, theme: "JOJO",
      grammarPoint: "現在進行形の疑問文 (What are you doing?)",
      jp: "「あなたはそこで何をしているのですか？」「この街の地図を見ています。」",
      enBefore: "What ", enAfter: " you doing there? — I'm looking at a map of this town.",
      answer: "are", choices: ["are", "do", "is", "am"],
      explanation: "doing（-ing形）とセットになるのは do ではなく be動詞の are です。"
    },
    {
      id: "S1L7-4", stage: 1, lesson: 7, theme: "仮面ライダー",
      grammarPoint: "eをとってing (making)",
      jp: "桐生戦兎は今、新しいアイテムを作っています。",
      enBefore: "Sento Kiryu is ", enAfter: " a new item now.",
      answer: "making", choices: ["making", "makeing", "makes", "make"],
      explanation: "発音しない e で終わる動詞 make に ing をつけるときは、e をとって making にします。"
    },
    {
      id: "S1L7-5", stage: 1, lesson: 7, theme: "ドラクエ",
      grammarPoint: "現在形（習慣）と現在進行形（今）の区別",
      jp: "その商人は普段この村で道具を売っています。",
      enBefore: "The merchant usually ", enAfter: " items in this village.",
      answer: "sells", choices: ["sells", "is selling", "sell", "selling"],
      explanation: "usually（普段は）のように日頃の習慣を表すときは進行形ではなく現在形（3単現の sells）を使います。"
    },
    {
      id: "S1L7-6", stage: 1, lesson: 7, theme: "JOJO",
      grammarPoint: "現在進行形の否定文",
      jp: "彼らは今戦っていません。作戦について話しています。",
      enBefore: "They ", enAfter: " fighting now. They are talking about their plan.",
      answer: "aren't", choices: ["aren't", "don't", "isn't", "not"],
      explanation: "現在進行形の否定文は be動詞の後ろに not を置きます（They are not = They aren't）。"
    },

    // --- Lesson 8: 一般動詞の過去形 ---
    {
      id: "S1L8-1", stage: 1, lesson: 8, theme: "ドラクエ",
      grammarPoint: "不規則動詞の過去形 (fight → fought)",
      jp: "勇者たちは昨日、その強力なドラゴンと戦いました。",
      enBefore: "The heroes ", enAfter: " the powerful dragon yesterday.",
      answer: "fought", choices: ["fought", "fighted", "fight", "fights"],
      explanation: "yesterday（昨日）があるので過去形にします。fight（戦う）の過去形は不規則変化の fought です。"
    },
    {
      id: "S1L8-2", stage: 1, lesson: 8, theme: "仮面ライダー",
      grammarPoint: "過去形の疑問文 (Did + 主語 + 原形)",
      jp: "「あなたは昨日の朝、テレビで仮面ライダーを見ましたか？」「はい、見ました。」",
      enBefore: "", enAfter: " you watch Kamen Rider on TV yesterday morning? — Yes, I did.",
      answer: "Did", choices: ["Did", "Do", "Were", "Does"],
      explanation: "一般動詞 watch の過去の疑問文は、文頭に Did を置き、後ろの動詞は原形（watch）にします。"
    },
    {
      id: "S1L8-3", stage: 1, lesson: 8, theme: "ボカロ",
      grammarPoint: "不規則動詞の過去形 (write → wrote)",
      jp: "彼はその有名なボカロ曲を3年前に書きました（作詞作曲しました）。",
      enBefore: "He ", enAfter: " that famous Vocaloid song three years ago.",
      answer: "wrote", choices: ["wrote", "writed", "writes", "written"],
      explanation: "three years ago（3年前）があるので過去形。write の過去形は wrote です。"
    },
    {
      id: "S1L8-4", stage: 1, lesson: 8, theme: "カービィ",
      grammarPoint: "過去形の否定文 (didn't + 原形)",
      jp: "カービィはその時、リンゴを食べませんでした。",
      enBefore: "Kirby ", enAfter: " eat the apple at that time.",
      answer: "didn't", choices: ["didn't", "wasn't", "doesn't", "don't"],
      explanation: "一般動詞の過去の否定文は didn't + 動詞の原形（eat）を使います。"
    },
    {
      id: "S1L8-5", stage: 1, lesson: 8, theme: "JOJO",
      grammarPoint: "不規則動詞の過去形 (go → went)",
      jp: "承太郎と仲間たちは1980年代にエジプトへ行きました。",
      enBefore: "Jotaro and his friends ", enAfter: " to Egypt in the 1980s.",
      answer: "went", choices: ["went", "goed", "go", "gone"],
      explanation: "go（行く）の過去形は不規則変化で went になります。"
    },
    {
      id: "S1L8-6", stage: 1, lesson: 8, theme: "ドラクエ",
      grammarPoint: "規則動詞の過去形 (study → studied)",
      jp: "魔法使いは昨晩、古い呪文の書を熱心に勉強しました。",
      enBefore: "The mage ", enAfter: " the old spellbook hard last night.",
      answer: "studied", choices: ["studied", "studyed", "studies", "study"],
      explanation: "子音字＋y で終わる動詞 study を過去形にするときは、y を i に変えて ed（studied）にします。"
    },

    // --- Lesson 9: be動詞の過去形 / 過去進行形 / 特別用法のit ---
    {
      id: "S1L9-1", stage: 1, lesson: 9, theme: "JOJO",
      grammarPoint: "be動詞の過去形 (was / were)",
      jp: "1999年、杜王町はとても平和な町でした。",
      enBefore: "Morioh ", enAfter: " a very peaceful town in 1999.",
      answer: "was", choices: ["was", "were", "is", "did"],
      explanation: "主語が Morioh（単数）で1999年の過去の話なので、is の過去形 was を使います。"
    },
    {
      id: "S1L9-2", stage: 1, lesson: 9, theme: "仮面ライダー",
      grammarPoint: "過去進行形 (was/were + -ing)",
      jp: "その時、ジオウは魔王になることについて考えていました。",
      enBefore: "At that time, Zi-O ", enAfter: " about becoming the Demon King.",
      answer: "was thinking", choices: ["was thinking", "thought", "is thinking", "were thinking"],
      explanation: "At that time（その時）に「〜していた」という進行中の動作は過去進行形（was/were + -ing）で表します。"
    },
    {
      id: "S1L9-3", stage: 1, lesson: 9, theme: "ドラクエ",
      grammarPoint: "特別用法の it（天気・時間・距離）",
      jp: "私たちがその呪われた城に着いたとき、外は雨が降っていました。",
      enBefore: "", enAfter: " was rainy when we arrived at the cursed castle.",
      answer: "It", choices: ["It", "There", "That", "We"],
      explanation: "天気・時間・曜日・距離などを表す文の主語には、特別な代名詞 It を使います。"
    },
    {
      id: "S1L9-4", stage: 1, lesson: 9, theme: "ボカロ",
      grammarPoint: "複数主語のbe動詞過去形 (were)",
      jp: "昨日のライブ会場には、たくさんのファンがいました。",
      enBefore: "Many fans ", enAfter: " at the concert hall yesterday.",
      answer: "were", choices: ["were", "was", "are", "did"],
      explanation: "主語が Many fans と複数形で、yesterday（昨日）の文なので、are の過去形 were を使います。"
    },
    {
      id: "S1L9-5", stage: 1, lesson: 9, theme: "カービィ",
      grammarPoint: "過去進行形の疑問文 (Were you ~ing?)",
      jp: "「デデデ大王が来たとき、あなたは寝ていましたか？」「いいえ、起きていました。」",
      enBefore: "", enAfter: " you sleeping when King Dedede came? — No, I wasn't.",
      answer: "Were", choices: ["Were", "Did", "Was", "Are"],
      explanation: "sleeping（-ing形）を使った過去の疑問文で主語が you なので、文頭は Were にします。"
    },
    {
      id: "S1L9-6", stage: 1, lesson: 9, theme: "仮面ライダー",
      grammarPoint: "特別用法の it（時刻）",
      jp: "「変身が始まったとき、何時でしたか？」「午前8時でした。」",
      enBefore: "What time was ", enAfter: " when the transformation started? — It was 8:00 a.m.",
      answer: "it", choices: ["it", "time", "this", "there"],
      explanation: "時刻を尋ねるときも特別用法の it を使って What time is [was] it? とします。"
    },

    // --- Lesson 10: be going to / 助動詞 ---
    {
      id: "S1L10-1", stage: 1, lesson: 10, theme: "仮面ライダー",
      grammarPoint: "be going to + 動詞の原形",
      jp: "仮面ライダーゼロワンは明日、新しい社長に会う予定です。",
      enBefore: "Kamen Rider Zero-One is ", enAfter: " meet the new president tomorrow.",
      answer: "going to", choices: ["going to", "go to", "will", "going"],
      explanation: "「〜するつもりだ・予定だ」を表す未来表現は be going to + 動詞の原形 です。"
    },
    {
      id: "S1L10-2", stage: 1, lesson: 10, theme: "ドラクエ",
      grammarPoint: "助動詞 must（〜しなければならない）",
      jp: "世界を救うために、私たちは魔王を倒さなければなりません。",
      enBefore: "We ", enAfter: " defeat the Demon Lord to save the world.",
      answer: "must", choices: ["must", "may", "must to", "are must"],
      explanation: "「〜しなければならない」という強い義務・必要を表す助動詞は must（+ 動詞の原形）です。", alt: ["have to"]
    },
    {
      id: "S1L10-3", stage: 1, lesson: 10, theme: "JOJO",
      grammarPoint: "疑問詞 Why（なぜ）と Because",
      jp: "「なぜディオはジョースター家を憎んでいるのですか？」「野心を持っているからです。」",
      enBefore: "", enAfter: " does Dio hate the Joestar family? — Because he has great ambition.",
      answer: "Why", choices: ["Why", "How", "What", "When"],
      explanation: "答えが Because ~（なぜなら〜だから）で始まっているので、理由を尋ねる Why を使います。"
    },
    {
      id: "S1L10-4", stage: 1, lesson: 10, theme: "ボカロ",
      grammarPoint: "助動詞 will（未来・意志）",
      jp: "私は次の週末に、ボカロの新しいカバー動画を投稿するつもりです。",
      enBefore: "I ", enAfter: " upload a new Vocaloid cover video next weekend.",
      answer: "will", choices: ["will", "am", "did", "was"],
      explanation: "未来の意志や予定を表す助動詞 will の後ろには動詞の原形（upload）が来ます。", alt: ["am going to"]
    },
    {
      id: "S1L10-5", stage: 1, lesson: 10, theme: "カービィ",
      grammarPoint: "助動詞 may（許可・推量）",
      jp: "「このワープスターを使ってもいいですか？」「ええ、いいですよ。」",
      enBefore: "", enAfter: " I use this Warp Star? — Yes, you may.",
      answer: "May", choices: ["May", "Must", "Will", "Do"],
      explanation: "「〜してもよいですか？」と丁寧に許可を求めるときは May I ~? を使います。"
    },
    {
      id: "S1L10-6", stage: 1, lesson: 10, theme: "仮面ライダー",
      grammarPoint: "疑問詞 How（手段・方法）",
      jp: "「どうやってそのロックされた扉を開けるのですか？」「このキーを使います。」",
      enBefore: "", enAfter: " do you open that locked door? — By using this key.",
      answer: "How", choices: ["How", "Why", "Who", "Whose"],
      explanation: "「どのようにして・どうやって」と方法や手段を尋ねるときは How を使います。"
    },

    // --- Lesson 11: There is (are) ~ の文 / 数や量の表現 ---
    {
      id: "S1L11-1", stage: 1, lesson: 11, theme: "ドラクエ",
      grammarPoint: "There is / There are の使い分け",
      jp: "その洞窟の奥には、3つの宝箱があります。",
      enBefore: "There ", enAfter: " three treasure chests deep inside the cave.",
      answer: "are", choices: ["are", "is", "have", "am"],
      explanation: "There is [are] ~ の文では、後ろに来る名詞（three treasure chests＝複数）に合わせて are を選びます。"
    },
    {
      id: "S1L11-2", stage: 1, lesson: 11, theme: "カービィ",
      grammarPoint: "数えられない名詞の量 (much)",
      jp: "テーブルの上には水があまりありません。",
      enBefore: "There isn't ", enAfter: " water on the table.",
      answer: "much", choices: ["much", "many", "a few", "three"],
      explanation: "water（水）は数えられない名詞（不可算名詞）なので、many ではなく much を使います。much は主に否定文・疑問文で使い、肯定文では a lot of を使うのが自然です。"
    },
    {
      id: "S1L11-3", stage: 1, lesson: 11, theme: "ボカロ",
      grammarPoint: "some と any の使い分け（疑問文）",
      jp: "あなたのプレイリストに、何か新しいボカロ曲はありますか？",
      enBefore: "Are there ", enAfter: " new Vocaloid songs in your playlist?",
      answer: "any", choices: ["any", "some", "much", "a"],
      explanation: "通常の疑問文や否定文で「いくつかの・何か」を表すときは、some ではなく any を使います。"
    },
    {
      id: "S1L11-4", stage: 1, lesson: 11, theme: "JOJO",
      grammarPoint: "There is a ~（単数名詞）",
      jp: "その公園の近くに、不思議なカフェが1軒あります。",
      enBefore: "There ", enAfter: " a mysterious cafe near the park.",
      answer: "is", choices: ["is", "are", "has", "exists"],
      explanation: "後ろが a mysterious cafe（単数）なので、be動詞は is を使います。"
    },
    {
      id: "S1L11-5", stage: 1, lesson: 11, theme: "仮面ライダー",
      grammarPoint: "数えられる名詞の多さ (many)",
      jp: "この世界には多くの仮面ライダーがいます。",
      enBefore: "There are ", enAfter: " Kamen Riders in this world.",
      answer: "many", choices: ["many", "much", "a little", "is"],
      explanation: "Kamen Riders は複数形（数えられる名詞）なので、「たくさんの」は many を使います。", alt: ["a lot of", "lots of"]
    },
    {
      id: "S1L11-6", stage: 1, lesson: 11, theme: "ドラクエ",
      grammarPoint: "否定文の not any",
      jp: "その宝箱の中には、ゴールドがまったく入っていません。",
      enBefore: "There isn't ", enAfter: " gold in that treasure chest.",
      answer: "any", choices: ["any", "some", "many", "no"],
      explanation: "否定文（isn't）と一緒に使って「まったく〜ない」を表すときは any を使います。"
    },

    // --- Lesson 12: 比較 ---
    {
      id: "S1L12-1", stage: 1, lesson: 12, theme: "JOJO",
      grammarPoint: "比較級 (-er than)",
      jp: "スタープラチナはクレイジー・ダイヤモンドよりも速いです。",
      enBefore: "Star Platinum is ", enAfter: " than Crazy Diamond.",
      answer: "faster", choices: ["faster", "fastest", "fast", "more fast"],
      explanation: "than（〜よりも）があるので比較級にします。短い語 fast は語尾に -er をつけて faster にします。", alt: ["quicker"]
    },
    {
      id: "S1L12-2", stage: 1, lesson: 12, theme: "ドラクエ",
      grammarPoint: "最上級 (the + -est)",
      jp: "ロトのつるぎは、この世界で最も強い武器です。",
      enBefore: "Loto's sword is ", enAfter: " strongest weapon in this world.",
      answer: "the", choices: ["the", "a", "than", "more"],
      explanation: "3つ以上の中で「最も〜」を表す最上級（strongest）の前には、原則として定冠詞 the をつけます。"
    },
    {
      id: "S1L12-3", stage: 1, lesson: 12, theme: "ボカロ",
      grammarPoint: "原級比較 (as + 原級 + as)",
      jp: "鏡音レンは鏡音リンと同じくらい上手に歌えます。",
      enBefore: "Kagamine Len can sing as ", enAfter: " as Kagamine Rin.",
      answer: "well", choices: ["well", "better", "best", "good"],
      explanation: "as ~ as の間には比較級ではなく「原級」を入れます。動詞 sing を修飾するので副詞の well が正解です。"
    },
    {
      id: "S1L12-4", stage: 1, lesson: 12, theme: "カービィ",
      grammarPoint: "疑問詞を用いた比較級の疑問文",
      jp: "カービィとメタナイトでは、どちらが速く飛べますか？",
      enBefore: "", enAfter: " can fly faster, Kirby or Meta Knight?",
      answer: "Which", choices: ["Which", "When", "What", "Whose"],
      explanation: "A or B で2者を比べる疑問文は「Which + 動詞 + 比較級, A or B?」の形を作ります。人やキャラクターを比べるときは Who を使うこともあります。", alt: ["Who"]
    },
    {
      id: "S1L12-5", stage: 1, lesson: 12, theme: "仮面ライダー",
      grammarPoint: "長い単語の比較級 (more + 原級)",
      jp: "このフォームは、前のフォームよりも人気があります。",
      enBefore: "This form is ", enAfter: " popular than the previous one.",
      answer: "more", choices: ["more", "most", "popularer", "as"],
      explanation: "popular のような長い形容詞を比較級にするときは、-er をつけずに前に more を置きます。"
    },
    {
      id: "S1L12-6", stage: 1, lesson: 12, theme: "ドラクエ",
      grammarPoint: "不規則変化の比較 (good - better - best)",
      jp: "ベホマズンはパーティー全員を回復する最良の呪文です。",
      enBefore: "Omniheal is the ", enAfter: " spell to heal the whole party.",
      answer: "best", choices: ["best", "goodest", "better", "most good"],
      explanation: "good（良い）の最上級は不規則に変化して best（good - better - best）になります。"
    },

    // ==================== STAGE 2 ====================
    // --- STAGE 2 Lesson 1: 接続詞 1 / 感嘆文 ---
    {
      id: "S2L1-1", stage: 2, lesson: 1, theme: "ドラクエ",
      grammarPoint: "時を表す接続詞 (when + 現在形)",
      jp: "明日、あなたがその城に着いたとき、王様に会うでしょう。",
      enBefore: "When you ", enAfter: " at the castle tomorrow, you will meet the king.",
      answer: "arrive", choices: ["arrive", "will arrive", "arrived", "arriving"],
      explanation: "時を表す接続詞 when の節の中では、未来のこと（tomorrow）でも will を使わず現在形にします。"
    },
    {
      id: "S2L1-2", stage: 2, lesson: 1, theme: "JOJO",
      grammarPoint: "感嘆文 (What a/an + 形容詞 + 名詞 + S + V!)",
      jp: "なんて速いスタンドなんだ！（それはなんて速いスタンドなのでしょう！）",
      enBefore: "", enAfter: " a fast Stand it is!",
      answer: "What", choices: ["What", "How", "Which", "Who"],
      explanation: "後ろに「a + 形容詞 + 名詞（a fast Stand）」が続いているので、感嘆文は What で始めます。"
    },
    {
      id: "S2L1-3", stage: 2, lesson: 1, theme: "仮面ライダー",
      grammarPoint: "命令文, and / or ~",
      jp: "急げ、そうしないと変身に間に合わないぞ！",
      enBefore: "Hurry up, ", enAfter: " you will miss the transformation!",
      answer: "or", choices: ["or", "and", "but", "so"],
      explanation: "「命令文, or ~」で「〜しなさい、さもないと（そうしないと）…」という逆の結果をつなぎます。", alt: ["or else", "otherwise"]
    },
    {
      id: "S2L1-4", stage: 2, lesson: 1, theme: "ボカロ",
      grammarPoint: "感嘆文 (How + 形容詞/副詞 + S + V!)",
      jp: "ミクはなんて上手に歌うのでしょう！",
      enBefore: "", enAfter: " well Miku sings!",
      answer: "How", choices: ["How", "What", "Very", "So"],
      explanation: "直後に副詞（または形容詞）の well だけが来ている感嘆文は How を使います。"
    },
    {
      id: "S2L1-5", stage: 2, lesson: 1, theme: "カービィ",
      grammarPoint: "接続詞 before / after",
      jp: "冒険に出発する前に、カービィはたくさん食べました。",
      enBefore: "", enAfter: " Kirby left for the adventure, he ate a lot.",
      answer: "Before", choices: ["Before", "After", "Until", "While"],
      explanation: "文脈から「出発する前に」なので、時間関係を表す接続詞 Before を選びます。"
    },
    {
      id: "S2L1-6", stage: 2, lesson: 1, theme: "ドラクエ",
      grammarPoint: "命令文, and ~",
      jp: "その宝箱を開けなさい、そうすれば珍しい剣が手に入りますよ。",
      enBefore: "Open that treasure chest, ", enAfter: " you will get a rare sword.",
      answer: "and", choices: ["and", "or", "if", "when"],
      explanation: "「命令文, and ~」で「〜しなさい、そうすれば…」という順当な結果をつなぎます。"
    },

    // --- STAGE 2 Lesson 2: 接続詞 2 / 助動詞表現 ---
    {
      id: "S2L2-1", stage: 2, lesson: 2, theme: "仮面ライダー",
      grammarPoint: "条件の接続詞 if (未来でも現在形)",
      jp: "もし明日雨が降ったら、私たちは基地で訓練します。",
      enBefore: "If it ", enAfter: " tomorrow, we will train at the base.",
      answer: "rains", choices: ["rains", "will rain", "rained", "rain"],
      explanation: "条件を表す if 節の中でも、未来のことは will を使わず現在形（3単現の rains）にします。"
    },
    {
      id: "S2L2-2", stage: 2, lesson: 2, theme: "JOJO",
      grammarPoint: "譲歩の接続詞 though / although",
      jp: "その敵はとても強かったけれども、仗助は決してあきらめませんでした。",
      enBefore: "", enAfter: " the enemy was very strong, Josuke never gave up.",
      answer: "Though", choices: ["Though", "Because", "If", "That"],
      explanation: "「〜だけれども」と逆接・譲歩を表す接続詞は though（または although）です。", alt: ["Although", "Even though"]
    },
    {
      id: "S2L2-3", stage: 2, lesson: 2, theme: "カービィ",
      grammarPoint: "Shall I / Shall we ~?",
      jp: "「一緒にプププランドを探検しましょうか？」「ええ、ぜひ！」",
      enBefore: "", enAfter: " we explore Dream Land together? — Yes, let's!",
      answer: "Shall", choices: ["Shall", "Will", "Do", "Must"],
      explanation: "「（一緒に）〜しましょうか？」と相手を誘うときの決まり文句は Shall we + 動詞の原形? です。"
    },
    {
      id: "S2L2-4", stage: 2, lesson: 2, theme: "ボカロ",
      grammarPoint: "接続詞 that (I think that ~)",
      jp: "私は、この新しいボカロ曲がすぐに有名になると思います。",
      enBefore: "I think ", enAfter: " this new Vocaloid song will become famous soon.",
      answer: "that", choices: ["that", "which", "what", "if"],
      explanation: "think / know / hope などの後ろに「〜ということ」の文をつなぐときは接続詞 that を使います。"
    },
    {
      id: "S2L2-5", stage: 2, lesson: 2, theme: "ドラクエ",
      grammarPoint: "don't have to（〜しなくてよい）",
      jp: "全回復したので、もうやくそうを使う必要はありません。",
      enBefore: "You don't ", enAfter: " use medicinal herbs anymore because your HP is full.",
      answer: "have to", choices: ["have to", "must", "has to", "having to"],
      explanation: "don't have to + 原形で「〜する必要はない（〜しなくてよい）」という意味になります。", alt: ["need to"]
    },
    {
      id: "S2L2-6", stage: 2, lesson: 2, theme: "仮面ライダー",
      grammarPoint: "Will you ~? (依頼)",
      jp: "「あなたのドライバーを私に見せてくれませんか？」「もちろんいいですよ。」",
      enBefore: "", enAfter: " you show me your driver? — Sure.",
      answer: "Will", choices: ["Will", "Shall", "May", "Are"],
      explanation: "相手に「〜してくれませんか？」と依頼するときの表現は Will you + 動詞の原形? です。", alt: ["Would", "Can", "Could"]
    },

    // --- STAGE 2 Lesson 3: 文型 (SV / SVC / SVO / SVOO / SVOC) ---
    {
      id: "S2L3-1", stage: 2, lesson: 3, theme: "ボカロ",
      grammarPoint: "第5文型 SVOC (make + O + C)",
      jp: "ルカの優しい声は、いつも私を幸せな気持ちにしてくれます。",
      enBefore: "Luka's gentle voice always makes me ", enAfter: ".",
      answer: "happy", choices: ["happy", "happily", "happiness", "to happy"],
      explanation: "make + O + C（OをCの状態にする）の補語 C には、副詞ではなく形容詞（happy）を置きます。"
    },
    {
      id: "S2L3-2", stage: 2, lesson: 3, theme: "ドラクエ",
      grammarPoint: "第4文型 SVOO の書き換え (give + モノ + to + 人)",
      jp: "王様は勇者にその伝説の盾を与えました。（※前置詞を使う語順）",
      enBefore: "The king gave the legendary shield ", enAfter: " the hero.",
      answer: "to", choices: ["to", "for", "with", "at"],
      explanation: "give / show / teach / tell などを SVO + 前置詞 + 人 に書き換えるときは前置詞 to を使います。"
    },
    {
      id: "S2L3-3", stage: 2, lesson: 3, theme: "JOJO",
      grammarPoint: "第5文型 SVOC (call + A + B)",
      jp: "友人たちは彼を「ジョジョ」と呼んでいます。",
      enBefore: "His friends ", enAfter: " him JoJo.",
      answer: "call", choices: ["call", "say", "speak", "talk"],
      explanation: "「AをBと呼ぶ」と SVOC の文型をとれる動詞は call（call A B）です。"
    },
    {
      id: "S2L3-4", stage: 2, lesson: 3, theme: "カービィ",
      grammarPoint: "第4文型 SVOO の書き換え (buy/make + モノ + for + 人)",
      jp: "ワドルディはカービィのために大きなケーキを作りました。",
      enBefore: "Waddle Dee made a big cake ", enAfter: " Kirby.",
      answer: "for", choices: ["for", "to", "of", "by"],
      explanation: "buy / make / cook など「相手のためにしてあげる」系の動詞を書き換えるときは前置詞 for を使います。"
    },
    {
      id: "S2L3-5", stage: 2, lesson: 3, theme: "仮面ライダー",
      grammarPoint: "第2文型 SVC (look / sound / become + 形容詞)",
      jp: "その新しい作戦はとても良さそうに聞こえます。",
      enBefore: "That new plan sounds very ", enAfter: ".",
      answer: "good", choices: ["good", "well", "goodly", "nicely"],
      explanation: "look / sound / feel などの後ろに補語をとる第2文型（SVC）では、副詞ではなく形容詞（good）を使います。", alt: ["nice"]
    },
    {
      id: "S2L3-6", stage: 2, lesson: 3, theme: "ドラクエ",
      grammarPoint: "第4文型 SVOO (show + 人 + モノ)",
      jp: "商人は私たちに古い世界地図を見せてくれました。",
      enBefore: "The merchant showed ", enAfter: " an old world map.",
      answer: "us", choices: ["us", "to us", "we", "our"],
      explanation: "動詞の直後に「人＋モノ」の順で並べる第4文型（SVOO）なので、前置詞なしで目的格 us を置きます。"
    },

    // --- STAGE 2 Lesson 4: 不定詞 (名詞・副詞・形容詞用法) ---
    {
      id: "S2L4-1", stage: 2, lesson: 4, theme: "カービィ",
      grammarPoint: "不定詞の形容詞用法 (something + 形容詞 + to不定詞)",
      jp: "カービィは何か冷たい飲み物を欲しがっています。",
      enBefore: "Kirby wants something cold ", enAfter: ".",
      answer: "to drink", choices: ["to drink", "drinking", "drink", "drank"],
      explanation: "「〜するための（飲み物）」と後ろから名詞（something cold）を修飾する不定詞の形容詞用法です。"
    },
    {
      id: "S2L4-2", stage: 2, lesson: 4, theme: "仮面ライダー",
      grammarPoint: "不定詞の副詞用法（目的：〜するために）",
      jp: "街を守るために、彼は仮面ライダーに変身しました。",
      enBefore: "He transformed into Kamen Rider ", enAfter: " the city.",
      answer: "to protect", choices: ["to protect", "protect", "protecting", "protected"],
      explanation: "「〜するために」と行動の目的を表すときは、to + 動詞の原形（副詞用法）を使います。", alt: ["to defend", "to guard", "in order to protect", "so as to protect"]
    },
    {
      id: "S2L4-3", stage: 2, lesson: 4, theme: "ボカロ",
      grammarPoint: "不定詞の名詞用法 (want / decide / hope + to ~)",
      jp: "私は将来、自分自身のボカロ曲を作ることを決心しました。",
      enBefore: "I decided ", enAfter: " my own Vocaloid song in the future.",
      answer: "to make", choices: ["to make", "making", "make", "made"],
      explanation: "decide（決心する）や want / hope は後ろに「to + 動詞の原形（〜すること）」をとります。", alt: ["to create"]
    },
    {
      id: "S2L4-4", stage: 2, lesson: 4, theme: "JOJO",
      grammarPoint: "不定詞の副詞用法（感情の原因：〜して）",
      jp: "承太郎は仲間に再び会えてうれしかったです。",
      enBefore: "Jotaro was glad ", enAfter: " his friends again.",
      answer: "to see", choices: ["to see", "seeing", "saw", "see"],
      explanation: "glad / happy / surprised などの感情を表す形容詞の後ろの to不定詞は「〜して（感情の原因）」を表します。", alt: ["to meet"]
    },
    {
      id: "S2L4-5", stage: 2, lesson: 4, theme: "ドラクエ",
      grammarPoint: "不定詞の形容詞用法 (a lot of things to do)",
      jp: "魔王城に行く前に、私たちにはすべきことがたくさんあります。",
      enBefore: "We have a lot of things ", enAfter: " before going to the Demon Lord's castle.",
      answer: "to do", choices: ["to do", "doing", "do", "done"],
      explanation: "things（こと）を後ろから修飾して「すべきこと」を表す不定詞の形容詞用法（things to do）です。"
    },
    {
      id: "S2L4-6", stage: 2, lesson: 4, theme: "ボカロ",
      grammarPoint: "不定詞の名詞用法（主語：To + 原形）",
      jp: "外国語で歌うことはとても面白いです。",
      enBefore: "", enAfter: " in a foreign language is very interesting.",
      answer: "To sing", choices: ["To sing", "Sing", "Sang", "To singing"],
      explanation: "「〜すること」を文の主語にするときは、to + 動詞の原形（または動名詞 Singing）を使います。", alt: ["Singing"]
    },

    // --- STAGE 2 Lesson 5: 動名詞 ---
    {
      id: "S2L5-1", stage: 2, lesson: 5, theme: "ボカロ",
      grammarPoint: "動名詞のみを目的語にとる動詞 (enjoy / finish / stop + ~ing)",
      jp: "レンは新しいリズムゲームをプレイすることを楽しみました。",
      enBefore: "Len enjoyed ", enAfter: " the new rhythm game.",
      answer: "playing", choices: ["playing", "to play", "play", "played"],
      explanation: "enjoy は後ろに to不定詞ではなく必ず動名詞（~ing）をとる重要動詞です。"
    },
    {
      id: "S2L5-2", stage: 2, lesson: 5, theme: "仮面ライダー",
      grammarPoint: "前置詞の後ろの動名詞 (without / in / for + ~ing)",
      jp: "戦兎は休むことなく、夜遅くまで研究を続けました。",
      enBefore: "Sento kept researching late at night without ", enAfter: " a rest.",
      answer: "taking", choices: ["taking", "take", "to take", "took"],
      explanation: "without（〜なしで）は前置詞なので、後ろに動詞を置くときは必ず動名詞（~ing）にします。", alt: ["having"]
    },
    {
      id: "S2L5-3", stage: 2, lesson: 5, theme: "ドラクエ",
      grammarPoint: "finish + 動名詞 (~ing)",
      jp: "魔法使いはその古い巻物を読み終えました。",
      enBefore: "The mage finished ", enAfter: " the old scroll.",
      answer: "reading", choices: ["reading", "to read", "read", "reads"],
      explanation: "finish（〜し終える）も後ろに動名詞（~ing）だけをとる動詞です。"
    },
    {
      id: "S2L5-4", stage: 2, lesson: 5, theme: "カービィ",
      grammarPoint: "be good at + 動名詞 (~ing)",
      jp: "メタナイトは剣を使うことがとても得意です。",
      enBefore: "Meta Knight is very good at ", enAfter: " a sword.",
      answer: "using", choices: ["using", "use", "to use", "used"],
      explanation: "be good at ~（〜が得意だ）の at は前置詞なので、後ろは動名詞 using にします。"
    },
    {
      id: "S2L5-5", stage: 2, lesson: 5, theme: "JOJO",
      grammarPoint: "stop + ~ing（〜するのをやめる）と stop + to ~（〜するために立ち止まる）",
      jp: "彼らは戦うのをやめて、お互いの話を聞き始めました。",
      enBefore: "They stopped ", enAfter: " and started listening to each other.",
      answer: "fighting", choices: ["fighting", "to fight", "fight", "fought"],
      explanation: "stop ~ing は「〜するのをやめる」、stop to ~ は「〜するために立ち止まる」という違いがあります。"
    },
    {
      id: "S2L5-6", stage: 2, lesson: 5, theme: "ボカロ",
      grammarPoint: "How about ~ing?（〜するのはどうですか）",
      jp: "「一緒にこの曲を歌うのはどうですか？」「いいですね！」",
      enBefore: "How about ", enAfter: " this song together? — Sounds great!",
      answer: "singing", choices: ["singing", "sing", "to sing", "sang"],
      explanation: "How about ~ing?（〜するのはどうですか？）の about も前置詞なので後ろは ~ing です。"
    },

    // --- STAGE 2 Lesson 6: 受動態 (受け身) ---
    {
      id: "S2L6-1", stage: 2, lesson: 6, theme: "ドラクエ",
      grammarPoint: "受動態の基本 (was/were + 過去分詞)",
      jp: "その伝説の鎧は、数百年前に作られました。",
      enBefore: "That legendary armor ", enAfter: " made hundreds of years ago.",
      answer: "was", choices: ["was", "were", "is", "did"],
      explanation: "主語（That legendary armor）が単数で、ago がある過去の受け身なので was + 過去分詞にします。"
    },
    {
      id: "S2L6-2", stage: 2, lesson: 6, theme: "ボカロ",
      grammarPoint: "受動態 (is + 過去分詞 + by ~)",
      jp: "その歌は世界中の何百万人ものファンによって愛されています。",
      enBefore: "The song is ", enAfter: " by millions of fans around the world.",
      answer: "loved", choices: ["loved", "loving", "love", "loves"],
      explanation: "「愛されている」という受動態は「be動詞 + 過去分詞（loved）」で作ります。"
    },
    {
      id: "S2L6-3", stage: 2, lesson: 6, theme: "仮面ライダー",
      grammarPoint: "by以外の前置詞をとる受動態 (be interested in / be filled with / be known to)",
      jp: "その部屋は不思議な光で満たされていました。",
      enBefore: "The room was filled ", enAfter: " mysterious light.",
      answer: "with", choices: ["with", "by", "in", "at"],
      explanation: "「〜でいっぱいだ・満たされている」を表す受動態の熟語は be filled with ~ です。"
    },
    {
      id: "S2L6-4", stage: 2, lesson: 6, theme: "JOJO",
      grammarPoint: "by以外の前置詞 (be known to / for)",
      jp: "空条承太郎は多くのスタンド使いに知られています。",
      enBefore: "Jotaro Kujo is known ", enAfter: " many Stand users.",
      answer: "to", choices: ["to", "by", "with", "of"],
      explanation: "「〜（人）に知られている」は be known to ~、「〜（理由・特徴）で有名だ」は be known for ~ を使います。"
    },
    {
      id: "S2L6-5", stage: 2, lesson: 6, theme: "カービィ",
      grammarPoint: "不規則動詞の過去分詞 (eat → eaten / speak → spoken)",
      jp: "テーブルの上の全てのマキシムトマトが食べられてしまいました！",
      enBefore: "All the Maxim Tomatoes on the table were ", enAfter: "!",
      answer: "eaten", choices: ["eaten", "ate", "eat", "eating"],
      explanation: "eat の過去分詞は eaten（eat - ate - eaten）です。過去形の ate と混同しないようにしよう。"
    },
    {
      id: "S2L6-6", stage: 2, lesson: 6, theme: "ドラクエ",
      grammarPoint: "疑問詞を含む受動態 (When was ~ built?)",
      jp: "「この古い神殿はいつ建てられましたか？」「約1000年前です。」",
      enBefore: "When was this old temple ", enAfter: "? — About 1,000 years ago.",
      answer: "built", choices: ["built", "build", "building", "builded"],
      explanation: "build（建てる）の過去分詞は不規則変化で built（build - built - built）になります。", alt: ["constructed"]
    },

    // --- STAGE 2 Lesson 7: 現在完了・現在完了進行形 ---
    {
      id: "S2L7-1", stage: 2, lesson: 7, theme: "JOJO",
      grammarPoint: "現在完了の継続 (for と since の使い分け)",
      jp: "ポルナレフは5年間ずっと妹の仇を探し続けています。",
      enBefore: "Polnareff has been looking for his sister's killer ", enAfter: " five years.",
      answer: "for", choices: ["for", "since", "during", "from"],
      explanation: "five years（5年間）のように「期間の数量」を表す語句の前には for を使います。"
    },
    {
      id: "S2L7-2", stage: 2, lesson: 7, theme: "カービィ",
      grammarPoint: "現在完了の経験 (Have you ever + 過去分詞?)",
      jp: "「あなたは今までにワープスターに乗ったことがありますか？」「はい、あります。」",
      enBefore: "Have you ever ", enAfter: " on a Warp Star? — Yes, I have.",
      answer: "ridden", choices: ["ridden", "rode", "ride", "riding"],
      explanation: "ride（乗る）の過去分詞は ridden（ride - rode - ridden）です。ever は「今までに」を表す経験の目印。"
    },
    {
      id: "S2L7-3", stage: 2, lesson: 7, theme: "ボカロ",
      grammarPoint: "現在完了の完了・結果 (just / already)",
      jp: "私はちょうどその新しいボカロ曲を聴き終えたところです。",
      enBefore: "I have ", enAfter: " finished listening to the new Vocaloid song.",
      answer: "just", choices: ["just", "yet", "ever", "since"],
      explanation: "have と過去分詞の間に入って「ちょうど〜したところだ」を表す副詞は just です。"
    },
    {
      id: "S2L7-4", stage: 2, lesson: 7, theme: "仮面ライダー",
      grammarPoint: "現在完了進行形 (have/has been + ~ing)",
      jp: "彼らは朝からずっとその怪人と戦い続けています。",
      enBefore: "They have ", enAfter: " fighting the monster since morning.",
      answer: "been", choices: ["been", "being", "be", "was"],
      explanation: "「（過去から今まで）ずっと〜し続けている」という動作の継続は「have/has been + ~ing」で表します。"
    },
    {
      id: "S2L7-5", stage: 2, lesson: 7, theme: "ドラクエ",
      grammarPoint: "現在完了の否定・疑問文の yet",
      jp: "勇者たちはまだ最後の鍵を見つけていません。",
      enBefore: "The heroes haven't found the final key ", enAfter: ".",
      answer: "yet", choices: ["yet", "just", "already", "ever"],
      explanation: "現在完了の否定文の文末で「まだ（〜ない）」を表すときは yet を使います。"
    },
    {
      id: "S2L7-6", stage: 2, lesson: 7, theme: "JOJO",
      grammarPoint: "have been to（行ったことがある）と have gone to（行ってしまった）",
      jp: "ジョセフは何度もイタリアへ行ったことがあります。",
      enBefore: "Joseph has ", enAfter: " to Italy many times.",
      answer: "been", choices: ["been", "gone", "went", "go"],
      explanation: "「〜へ行ったことがある（今は戻っている）」という経験を表すときは have been to ~ を使います。"
    },

    // --- STAGE 2 Lesson 8: 名詞・不定代名詞・再帰代名詞 ---
    {
      id: "S2L8-1", stage: 2, lesson: 8, theme: "仮面ライダー",
      grammarPoint: "one と the other（2つのうちの1つと残りの1つ）",
      jp: "私は2つのコアメダルを持っています。1つはタカで、もう1つはトラです。",
      enBefore: "I have two Core Medals. One is Hawk, and ", enAfter: " is Tiger.",
      answer: "the other", choices: ["the other", "another", "others", "the others"],
      explanation: "2つあるうちの1つを one で指したあと、残りの最後の1つを特定するときは the other を使います。"
    },
    {
      id: "S2L8-2", stage: 2, lesson: 8, theme: "ドラクエ",
      grammarPoint: "不定代名詞 one（前に出た単数名詞の言い換え）",
      jp: "「私は古い盾を持っています。新しいのが欲しいです。」",
      enBefore: "I have an old shield. I want a new ", enAfter: ".",
      answer: "one", choices: ["one", "it", "ones", "that"],
      explanation: "前に出た「種類の同じ不特定のモノ（a shield）」を言い換えるときは不定代名詞 one を使います（特定の「それ」なら it）。"
    },
    {
      id: "S2L8-3", stage: 2, lesson: 8, theme: "カービィ",
      grammarPoint: "再帰代名詞 (enjoy oneself = 楽しく過ごす)",
      jp: "カービィとワドルディはパーティーでとても楽しく過ごしました。",
      enBefore: "Kirby and Waddle Dee enjoyed ", enAfter: " very much at the party.",
      answer: "themselves", choices: ["themselves", "himself", "them", "their"],
      explanation: "enjoy oneself で「楽しく過ごす」。主語が Kirby and Waddle Dee（複数）なので themselves にします。"
    },
    {
      id: "S2L8-4", stage: 2, lesson: 8, theme: "ボカロ",
      grammarPoint: "another（別のもう1つ）",
      jp: "この曲は素晴らしいですね！もう1曲別の曲を聴かせてください。",
      enBefore: "This song is wonderful! Please play ", enAfter: " one.",
      answer: "another", choices: ["another", "the other", "other", "others"],
      explanation: "たくさんある中から「別のもう1つ（追加の1つ）」を表すときは another を使います。"
    },
    {
      id: "S2L8-5", stage: 2, lesson: 8, theme: "JOJO",
      grammarPoint: "再帰代名詞 (by oneself = 一人で)",
      jp: "仗助は一人でその難事件を解決しました。",
      enBefore: "Josuke solved the difficult case by ", enAfter: ".",
      answer: "himself", choices: ["himself", "him", "his", "itself"],
      explanation: "by oneself で「一人で・独力で」。主語が Josuke（彼）なので himself にします。"
    },
    {
      id: "S2L8-6", stage: 2, lesson: 8, theme: "ドラクエ",
      grammarPoint: "数えられない名詞の単位 (a piece of / a cup of)",
      jp: "賢者は私に1つの良いアドバイスをくれました。（※adviceは不可算名詞）",
      enBefore: "The sage gave me a good ", enAfter: " of advice.",
      answer: "piece", choices: ["piece", "cup", "slice", "bottle"],
      explanation: "advice や information などの不可算名詞を1つ・2つと数えるときは a piece of ~ を使います。"
    },

    // --- STAGE 2 Lesson 9: 後置修飾・分詞による修飾 ---
    {
      id: "S2L9-1", stage: 2, lesson: 9, theme: "JOJO",
      grammarPoint: "現在分詞の後置修飾 (名詞 + ~ing = 〜している名詞)",
      jp: "あそこで立っている黒いコートの男を見てください。",
      enBefore: "Look at the man ", enAfter: " over there in a black coat.",
      answer: "standing", choices: ["standing", "stood", "stands", "stand"],
      explanation: "「立っている男」と能動関係（男が立っている）なので、現在分詞 standing を名詞の後ろに置きます。"
    },
    {
      id: "S2L9-2", stage: 2, lesson: 9, theme: "ボカロ",
      grammarPoint: "過去分詞の後置修飾 (名詞 + 過去分詞 = 〜された名詞)",
      jp: "これは日本語で書かれた有名な歌です。",
      enBefore: "This is a famous song ", enAfter: " in Japanese.",
      answer: "written", choices: ["written", "writing", "wrote", "writes"],
      explanation: "「書かれた歌」と受動関係（歌が書かれる）なので、過去分詞 written で後ろから修飾します。"
    },
    {
      id: "S2L9-3", stage: 2, lesson: 9, theme: "仮面ライダー",
      grammarPoint: "前置詞句による後置修飾",
      jp: "赤いマフラーを巻いたライダーは初代仮面ライダーです。",
      enBefore: "The Rider ", enAfter: " a red scarf is the first Kamen Rider.",
      answer: "with", choices: ["with", "at", "by", "on"],
      explanation: "「〜を身につけた・持った（人）」を後ろから説明するときは前置詞 with を使います。身につけている服などは in でも表せます（the Rider in a red scarf）。", alt: ["in", "wearing"]
    },
    {
      id: "S2L9-4", stage: 2, lesson: 9, theme: "カービィ",
      grammarPoint: "現在分詞の1語修飾（名詞の前）",
      jp: "眠っているワドルディを起こさないでください。",
      enBefore: "Don't wake up the ", enAfter: " Waddle Dee.",
      answer: "sleeping", choices: ["sleeping", "slept", "sleep", "sleeps"],
      explanation: "「眠っている〜」のように分詞が1語だけで名詞を修飾するときは、名詞のすぐ前に置きます。"
    },
    {
      id: "S2L9-5", stage: 2, lesson: 9, theme: "ドラクエ",
      grammarPoint: "過去分詞の後置修飾 (found / hidden / broken)",
      jp: "その古い洞窟で見つかった宝物はとても貴重でした。",
      enBefore: "The treasure ", enAfter: " in that old cave was very valuable.",
      answer: "found", choices: ["found", "finding", "find", "finds"],
      explanation: "「見つかった宝物」という受け身の意味なので、find の過去分詞 found で後ろから修飾します。", alt: ["discovered"]
    },
    {
      id: "S2L9-6", stage: 2, lesson: 9, theme: "JOJO",
      grammarPoint: "現在分詞の後置修飾 (playing / talking / running)",
      jp: "ピアノを弾いている少年はジョルノの友人です。",
      enBefore: "The boy ", enAfter: " the piano is Giorno's friend.",
      answer: "playing", choices: ["playing", "played", "plays", "play"],
      explanation: "「ピアノを弾いている少年」なので、現在分詞 playing を後ろに続けて修飾します。"
    },

    // --- STAGE 2 Lesson 10: 関係代名詞 (主格・目的格) ---
    {
      id: "S2L10-1", stage: 2, lesson: 10, theme: "ドラクエ",
      grammarPoint: "主格の関係代名詞 (先行詞が人: who / that)",
      jp: "昨日そのドラゴンを倒した勇者はとても勇敢です。",
      enBefore: "The hero ", enAfter: " defeated the dragon yesterday is very brave.",
      answer: "who", choices: ["who", "which", "whose", "whom"],
      explanation: "先行詞が The hero（人）で、直後に動詞 defeated が続いているため主格の who（または that）を使います。", alt: ["that"]
    },
    {
      id: "S2L10-2", stage: 2, lesson: 10, theme: "仮面ライダー",
      grammarPoint: "主格の関係代名詞 (先行詞がモノ: which / that)",
      jp: "これは時間を止めることができるベルトです。",
      enBefore: "This is a belt ", enAfter: " can stop time.",
      answer: "which", choices: ["which", "who", "where", "when"],
      explanation: "先行詞が a belt（モノ）で、後ろに動詞 can stop が来ているので主格の which（または that）を選びます。", alt: ["that"]
    },
    {
      id: "S2L10-3", stage: 2, lesson: 10, theme: "ボカロ",
      grammarPoint: "目的格の関係代名詞と先行詞の一致",
      jp: "ミクが昨日歌った曲は、私のお気に入りです。",
      enBefore: "The song ", enAfter: " Miku sang yesterday is my favorite.",
      answer: "which", choices: ["which", "who", "what", "whose"],
      explanation: "先行詞が The song（モノ）で、後ろに「Miku sang（主語＋動詞）」が続く目的格の関係代名詞です（省略も可）。", alt: ["that"]
    },
    {
      id: "S2L10-4", stage: 2, lesson: 10, theme: "JOJO",
      grammarPoint: "主格の関係代名詞の後ろの動詞の形",
      jp: "私は、イタリア語を上手に話す友人を持っています。",
      enBefore: "I have a friend who ", enAfter: " Italian well.",
      answer: "speaks", choices: ["speaks", "speak", "speaking", "is speak"],
      explanation: "主格の関係代名詞の後ろの動詞は、先行詞（a friend＝3人称単数）に合わせるため speaks にします。"
    },
    {
      id: "S2L10-5", stage: 2, lesson: 10, theme: "カービィ",
      grammarPoint: "関係代名詞 that が好まれるケース (the first / 最上級 / all)",
      jp: "これは私が今まで食べた中で最もおいしいケーキです。",
      enBefore: "This is the most delicious cake ", enAfter: " I have ever eaten.",
      answer: "that", choices: ["that", "who", "whom", "whose"],
      explanation: "先行詞に最上級（the most delicious）や the first / all がつくときは、関係代名詞 that がよく使われます。"
    },
    {
      id: "S2L10-6", stage: 2, lesson: 10, theme: "仮面ライダー",
      grammarPoint: "目的格の関係代名詞 (人: who / whom / that)",
      jp: "私たちがさっき助けた少年は、実はライダーでした。",
      enBefore: "The boy ", enAfter: " we helped a moment ago was actually a Rider.",
      answer: "who", choices: ["who", "which", "whose", "where"],
      explanation: "先行詞が The boy（人）で後ろに we helped（S+V）が続く目的格なので who（または whom / that）が入ります。", alt: ["whom", "that"]
    },

    // --- STAGE 2 Lesson 11: 不定詞の発展的用法 ---
    {
      id: "S2L11-1", stage: 2, lesson: 11, theme: "ドラクエ",
      grammarPoint: "形式主語構文 (It is 形容詞 for 人 to ~)",
      jp: "初心者がそのボスを倒すことは難しいです。",
      enBefore: "It is difficult ", enAfter: " a beginner to defeat that boss.",
      answer: "for", choices: ["for", "of", "to", "with"],
      explanation: "It is + 形容詞 + for 人 + to ~ で「（人）にとって〜することは…」を表します。"
    },
    {
      id: "S2L11-2", stage: 2, lesson: 11, theme: "JOJO",
      grammarPoint: "SVO + to不定詞 (tell / ask / want + 人 + to ~)",
      jp: "承太郎は仗助に、そこに留まるよう言いました。",
      enBefore: "Jotaro told Josuke ", enAfter: " there.",
      answer: "to stay", choices: ["to stay", "stay", "staying", "stayed"],
      explanation: "tell + 人 + to ~ で「（人）に〜するように言う（命じる）」という重要表現です。", alt: ["to remain"]
    },
    {
      id: "S2L11-3", stage: 2, lesson: 11, theme: "カービィ",
      grammarPoint: "疑問詞 + to不定詞 (what to do / how to use)",
      jp: "カービィはこの新しいコピー能力の使い方を知っています。",
      enBefore: "Kirby knows ", enAfter: " to use this new Copy Ability.",
      answer: "how", choices: ["how", "what", "who", "which"],
      explanation: "how to + 原形で「〜のしかた（使い方）」という意味になります。"
    },
    {
      id: "S2L11-4", stage: 2, lesson: 11, theme: "仮面ライダー",
      grammarPoint: "too ~ to ...（…するには〜すぎる／〜すぎて…できない）",
      jp: "その敵は強すぎて、私たちは勝てません。",
      enBefore: "The enemy is ", enAfter: " strong for us to beat.",
      answer: "too", choices: ["too", "so", "very", "enough"],
      explanation: "too + 形容詞 + to ~ で「〜すぎて…できない」という否定の意味を含む重要構文です。"
    },
    {
      id: "S2L11-5", stage: 2, lesson: 11, theme: "ボカロ",
      grammarPoint: "原形不定詞 (let / help + 人 + 動詞の原形)",
      jp: "私にあなたの新しい曲を聴かせてください。",
      enBefore: "Please let me ", enAfter: " to your new song.",
      answer: "listen", choices: ["listen", "to listen", "listening", "listened"],
      explanation: "使役動詞 let（〜させる）の後ろは、to をつけずに「目的語 + 動詞の原形（listen）」にします。"
    },
    {
      id: "S2L11-6", stage: 2, lesson: 11, theme: "ドラクエ",
      grammarPoint: "what to do（何をすべきか）",
      jp: "私たちは次に何をすべきか分かりませんでした。",
      enBefore: "We didn't know ", enAfter: " to do next.",
      answer: "what", choices: ["what", "how", "where", "when"],
      explanation: "do の目的語にあたる部分なので、what to do（何をすべきか）にします。"
    },

    // --- STAGE 2 Lesson 12: 間接疑問・付加疑問・仮定法の基礎 ---
    {
      id: "S2L12-1", stage: 2, lesson: 12, theme: "JOJO",
      grammarPoint: "間接疑問の語順 (疑問詞 + 主語 + 動詞)",
      jp: "あなたはディオがどこに住んでいるか知っていますか？",
      enBefore: "Do you know where ", enAfter: "?",
      answer: "Dio lives", choices: ["Dio lives", "does Dio live", "lives Dio", "is Dio live"],
      explanation: "文の中に組み込まれた疑問文（間接疑問）は「疑問詞 + 主語 + 動詞」の平叙文の語順にします。"
    },
    {
      id: "S2L12-2", stage: 2, lesson: 12, theme: "ドラクエ",
      grammarPoint: "仮定法過去 (If + 主語 + 過去形/were, 主語 + would/could + 原形)",
      jp: "もし私が鳥なら、今すぐあの城へ飛んでいけるのに。",
      enBefore: "If I ", enAfter: " a bird, I could fly to that castle right now.",
      answer: "were", choices: ["were", "am", "will be", "have been"],
      explanation: "現在の事実に反する仮定（仮定法過去）では、if節のbe動詞は主語に関わらず原則 were を使います。"
    },
    {
      id: "S2L12-3", stage: 2, lesson: 12, theme: "ボカロ",
      grammarPoint: "付加疑問文 (肯定文, 否定の短縮形 + 代名詞?)",
      jp: "あなたはボカロの曲が大好きですよね？",
      enBefore: "You love Vocaloid songs, ", enAfter: " you?",
      answer: "don't", choices: ["don't", "aren't", "do", "didn't"],
      explanation: "前の文が一般動詞の肯定文（You love ~）なので、付加疑問は否定の don't you? で受けます。"
    },
    {
      id: "S2L12-4", stage: 2, lesson: 12, theme: "仮面ライダー",
      grammarPoint: "I wish + 仮定法過去（〜ならいいのになあ）",
      jp: "私にも変身ベルトがあればいいのになあ。",
      enBefore: "I wish I ", enAfter: " a transformation belt.",
      answer: "had", choices: ["had", "have", "will have", "am having"],
      explanation: "現在の実現しない願望を表す I wish の後ろは、仮定法過去（動詞の過去形 had）にします。"
    },
    {
      id: "S2L12-5", stage: 2, lesson: 12, theme: "カービィ",
      grammarPoint: "間接疑問 (who + 動詞)",
      jp: "誰がそのケーキを食べたのか私に教えてください。",
      enBefore: "Please tell me ", enAfter: " the cake.",
      answer: "who ate", choices: ["who ate", "who did eat", "did who eat", "who eat"],
      explanation: "疑問詞 who 自身が主語のときは、そのまま「who + 動詞の過去形（ate）」の語順になります。"
    },
    {
      id: "S2L12-6", stage: 2, lesson: 12, theme: "JOJO",
      grammarPoint: "仮定法過去の帰結節 (would / could + 動詞の原形)",
      jp: "もし時間を止められたら、私たちはその攻撃を避けられるのに。",
      enBefore: "If we could stop time, we ", enAfter: " avoid that attack.",
      answer: "could", choices: ["could", "can", "will", "did"],
      explanation: "仮定法過去の帰結節（後半の文）は「would / could + 動詞の原形」の形にします。"
    },

    // ==================== STAGE 3 ====================
    // --- STAGE 3 Lesson 1: 時制・完了形 ---
    {
      id: "S3L1-1", stage: 3, lesson: 1, theme: "ドラクエ",
      grammarPoint: "過去完了（大過去：過去より前の完了）",
      jp: "勇者たちがその村に着いたとき、モンスターはすでに逃げてしまっていました。",
      enBefore: "When the heroes arrived at the village, the monster ", enAfter: " already escaped.",
      answer: "had", choices: ["had", "has", "was", "did"],
      explanation: "「着いた（arrived＝過去）」よりもさらに前に「逃げていた」ので、過去完了（had + 過去分詞）を使います。"
    },
    {
      id: "S3L1-2", stage: 3, lesson: 1, theme: "JOJO",
      grammarPoint: "過去完了進行形 (had been + ~ing)",
      jp: "彼らがエジプトに着くまで、ジョセフたちは50日間ずっと旅をし続けていました。",
      enBefore: "Joseph and his friends ", enAfter: " traveling for fifty days before they reached Egypt.",
      answer: "had been", choices: ["had been", "have been", "were", "had"],
      explanation: "過去のある時点（reached）まで動作がずっと継続していたことを表すときは過去完了進行形（had been + ~ing）にします。"
    },
    {
      id: "S3L1-3", stage: 3, lesson: 1, theme: "ボカロ",
      grammarPoint: "過去完了の経験 (had never + 過去分詞)",
      jp: "私は昨日のライブに行くまで、一度もミクの生歌を聴いたことがありませんでした。",
      enBefore: "I ", enAfter: " heard Miku sing live until I went to the concert yesterday.",
      answer: "had never", choices: ["had never", "have never", "never", "was never"],
      explanation: "「昨日行った（went）」時点までの経験を振り返っているので、過去完了（had never + 過去分詞）を使います。"
    },
    {
      id: "S3L1-4", stage: 3, lesson: 1, theme: "仮面ライダー",
      grammarPoint: "過去完了の結果・状態 (had lost)",
      jp: "彼は変身ベルトをなくしてしまったので、そのとき変身できませんでした。",
      enBefore: "He couldn't transform at that time because he ", enAfter: " his transformation belt.",
      answer: "had lost", choices: ["had lost", "has lost", "loses", "was losing"],
      explanation: "「変身できなかった（couldn't）」原因がそれ以前にベルトをなくしたことなので had lost にします。"
    },
    {
      id: "S3L1-5", stage: 3, lesson: 1, theme: "カービィ",
      grammarPoint: "時を表す接続詞と過去完了の呼応",
      jp: "デデデ大王が気づく前に、カービィは全てのケーキを食べ終えていました。",
      enBefore: "Kirby ", enAfter: " eaten all the cakes before King Dedede noticed.",
      answer: "had", choices: ["had", "has", "was", "did"],
      explanation: "noticed（過去）よりも前に食べ終えていたので、過去完了の had eaten にします。"
    },
    {
      id: "S3L1-6", stage: 3, lesson: 1, theme: "ドラクエ",
      grammarPoint: "現在完了進行形と過去完了進行形の区別",
      jp: "その魔法使いは昨夜寝るまで、3時間ずっと呪文を練習し続けていました。",
      enBefore: "The mage had been ", enAfter: " the spell for three hours before he went to bed last night.",
      answer: "practicing", choices: ["practicing", "practiced", "practice", "to practice"],
      explanation: "had been + 動詞のing形で「（過去の時点まで）ずっと〜し続けていた」という継続を表します。", alt: ["practising"]
    },

    // --- STAGE 3 Lesson 2: 助動詞の発展的用法 ---
    {
      id: "S3L2-1", stage: 3, lesson: 2, theme: "JOJO",
      grammarPoint: "must have + 過去分詞（〜したに違いない）",
      jp: "承太郎はその敵の罠に気づいていたに違いありません。",
      enBefore: "Jotaro must ", enAfter: " noticed the enemy's trap.",
      answer: "have", choices: ["have", "had", "has", "be"],
      explanation: "過去の事実に対する強い確信（〜したに違いない）は「must have + 過去分詞」で表します。"
    },
    {
      id: "S3L2-2", stage: 3, lesson: 2, theme: "仮面ライダー",
      grammarPoint: "should have + 過去分詞（〜すべきだったのに）",
      jp: "私はもっと早くそのフォームにチェンジすべきだったのに（しなかった）。",
      enBefore: "I ", enAfter: " have changed into that form earlier.",
      answer: "should", choices: ["should", "must", "may", "can"],
      explanation: "「〜すべきだったのに（実際はしなかった）」という過去への後悔・非難は should have + 過去分詞 を使います。", alt: ["ought to"]
    },
    {
      id: "S3L2-3", stage: 3, lesson: 2, theme: "ドラクエ",
      grammarPoint: "cannot [can't] have + 過去分詞（〜したはずがない）",
      jp: "レベル1のスライムがあの強力なドラゴンを倒したはずがありません。",
      enBefore: "A level-1 Slime ", enAfter: " have defeated that powerful dragon.",
      answer: "cannot", choices: ["cannot", "must not", "may not", "should not"],
      explanation: "「〜したはずがない」という過去の否定推量には must not ではなく cannot [can't] have + 過去分詞 を使います。", alt: ["couldn't"]
    },
    {
      id: "S3L2-4", stage: 3, lesson: 2, theme: "ボカロ",
      grammarPoint: "may [might] have + 過去分詞（〜したかもしれない）",
      jp: "彼はその有名なボカロ曲をすでに聴いたことがあるかもしれません。",
      enBefore: "He ", enAfter: " have already listened to that famous Vocaloid song.",
      answer: "may", choices: ["may", "must", "should", "need"],
      explanation: "過去の事柄についての不確実な推量（〜したかもしれない）は may [might] have + 過去分詞 です。", alt: ["might", "could"]
    },
    {
      id: "S3L2-5", stage: 3, lesson: 2, theme: "カービィ",
      grammarPoint: "need not have + 過去分詞（〜する必要はなかったのに）",
      jp: "あなたはそんなにたくさんのマキシムトマトを持ってくる必要はなかったのに。",
      enBefore: "You ", enAfter: " not have brought so many Maxim Tomatoes.",
      answer: "need", choices: ["need", "must", "can", "may"],
      explanation: "「〜する必要はなかったのに（実際はしてしまった）」は need not have + 過去分詞 で表します。"
    },
    {
      id: "S3L2-6", stage: 3, lesson: 2, theme: "JOJO",
      grammarPoint: "現在の否定推量 can't + 原形（〜なはずがない）",
      jp: "あれがただの偶然であるはずがありません。敵のスタンド攻撃だ！",
      enBefore: "That ", enAfter: " be a mere coincidence. It's an enemy Stand attack!",
      answer: "can't", choices: ["can't", "mustn't", "needn't", "won't"],
      explanation: "現在の強い否定推量「〜であるはずがない」も mustn't ではなく can't（cannot）を使います。", alt: ["couldn't"]
    },

    // --- STAGE 3 Lesson 3: 不定詞 ---
    {
      id: "S3L3-1", stage: 3, lesson: 3, theme: "カービィ",
      grammarPoint: "It is 人の性質 of 人 to ~",
      jp: "自分の食べ物をワドルディと分け合うとは、カービィは親切でした。",
      enBefore: "It was kind ", enAfter: " Kirby to share his food with Waddle Dee.",
      answer: "of", choices: ["of", "for", "to", "with"],
      explanation: "kind / nice / wise / careless など『人の性格・性質』を表す形容詞が前にあるときは for ではなく of 人を使います。"
    },
    {
      id: "S3L3-2", stage: 3, lesson: 3, theme: "仮面ライダー",
      grammarPoint: "不定詞の否定形 (not to + 動詞の原形)",
      jp: "戦兎は万丈に、敵の挑発に乗らないように言いました。",
      enBefore: "Sento told Banjo ", enAfter: " fall for the enemy's provocation.",
      answer: "not to", choices: ["not to", "to not", "don't to", "not"],
      explanation: "to不定詞を否定するときは、to のすぐ前に not を置いて「not to + 動詞の原形」にします。"
    },
    {
      id: "S3L3-3", stage: 3, lesson: 3, theme: "JOJO",
      grammarPoint: "完了不定詞 (seem to have + 過去分詞)",
      jp: "彼はすでにその街を去ってしまったようです。",
      enBefore: "He seems ", enAfter: " already left the town.",
      answer: "to have", choices: ["to have", "to", "having", "to had"],
      explanation: "主節の動詞（seems＝現在）よりも前の出来事を表すときは「to have + 過去分詞（完了不定詞）」を使います。"
    },
    {
      id: "S3L3-4", stage: 3, lesson: 3, theme: "ボカロ",
      grammarPoint: "知覚動詞 (hear / see + O + 原形 / ~ing)",
      jp: "私は隣の部屋でリンが新しいメロディを歌うのを聞きました。",
      enBefore: "I heard Rin ", enAfter: " a new melody in the next room.",
      answer: "sing", choices: ["sing", "to sing", "sang", "sung"],
      explanation: "hear / see / feel などの知覚動詞の後ろは「目的語 + 原形不定詞（または ~ing）」をとり、to はつけません。", alt: ["singing"]
    },
    {
      id: "S3L3-5", stage: 3, lesson: 3, theme: "ドラクエ",
      grammarPoint: "不定詞の受動態 (to be + 過去分詞)",
      jp: "その伝説の武器は、選ばれし勇者によって使われるに値します。",
      enBefore: "That legendary weapon deserves ", enAfter: " used by the chosen hero.",
      answer: "to be", choices: ["to be", "to", "being", "be"],
      explanation: "「〜されること」という受け身の意味を持つ不定詞は「to be + 過去分詞」の形にします。"
    },
    {
      id: "S3L3-6", stage: 3, lesson: 3, theme: "仮面ライダー",
      grammarPoint: "seem to + 動詞の原形（〜のようだ）",
      jp: "新しいライダーはその武器の使い方をすでに知っているようです。",
      enBefore: "The new Rider ", enAfter: " to know how to use that weapon already.",
      answer: "seems", choices: ["seems", "is seemed", "seeming", "seem"],
      explanation: "「〜のようだ」を表す seem は進行形や受動態にせず、主語（The new Rider）に合わせて seems to ~ とします。", alt: ["appears"]
    },

    // --- STAGE 3 Lesson 4: 受動態の発展的用法 ---
    {
      id: "S3L4-1", stage: 3, lesson: 4, theme: "ドラクエ",
      grammarPoint: "進行形の受動態 (is / are being + 過去分詞)",
      jp: "王様の城は今、町の職人たちによって修理されているところです。",
      enBefore: "The king's castle is ", enAfter: " repaired by the town's craftsmen now.",
      answer: "being", choices: ["being", "been", "be", "is"],
      explanation: "「今まさに〜されている最中だ」という進行形の受動態は「be動詞 + being + 過去分詞」で作ります。"
    },
    {
      id: "S3L4-2", stage: 3, lesson: 4, theme: "仮面ライダー",
      grammarPoint: "知覚動詞・使役動詞の受動態 (be seen / made to + 原形)",
      jp: "彼は昨日、秘密基地に入るのを目撃されました。",
      enBefore: "He was seen ", enAfter: " enter the secret base yesterday.",
      answer: "to", choices: ["to", "for", "at", "by"],
      explanation: "能動態では原形不定詞（saw him enter）をとる知覚・使役動詞も、受動態にすると to が復活して「be seen to + 原形」になります。"
    },
    {
      id: "S3L4-3", stage: 3, lesson: 4, theme: "ボカロ",
      grammarPoint: "完了形の受動態 (have / has been + 過去分詞)",
      jp: "その曲は公開されて以来、1000万回以上再生されています。",
      enBefore: "That song has ", enAfter: " played more than ten million times since its release.",
      answer: "been", choices: ["been", "being", "be", "was"],
      explanation: "「（今までずっと）〜されている」という現在完了の受動態は「have / has been + 過去分詞」です。"
    },
    {
      id: "S3L4-4", stage: 3, lesson: 4, theme: "カービィ",
      grammarPoint: "句動詞（群動詞）の受動態 (take care of → be taken care of)",
      jp: "その傷ついたワドルディは、カービィによって手厚く世話をされました。",
      enBefore: "The injured Waddle Dee was taken good care ", enAfter: " by Kirby.",
      answer: "of", choices: ["of", "by", "for", "with"],
      explanation: "take care of（〜の世話をする）を1つの他動詞とみなして受動態にするため、最後の前置詞 of を落としません。"
    },
    {
      id: "S3L4-5", stage: 3, lesson: 4, theme: "JOJO",
      grammarPoint: "助動詞を含む受動態 (must / can / will + be + 過去分詞)",
      jp: "このスタンドの秘密は、誰にも知られてはなりません。",
      enBefore: "The secret of this Stand must not ", enAfter: " known to anyone.",
      answer: "be", choices: ["be", "been", "being", "is"],
      explanation: "助動詞（must not）の後ろなので、受動態のbe動詞は原形の be にします。"
    },
    {
      id: "S3L4-6", stage: 3, lesson: 4, theme: "ドラクエ",
      grammarPoint: "使役動詞 make の受動態 (be made to + 原形)",
      jp: "捕らえられた兵士たちは、その洞窟の中で働かされました。",
      enBefore: "The captured soldiers were made ", enAfter: " work inside the cave.",
      answer: "to", choices: ["to", "for", "by", "in"],
      explanation: "「〜させられた（make + O + 原形 の受動態）」は be made to + 動詞の原形 の形をとります。"
    },

    // --- STAGE 3 Lesson 5: 副詞節 ---
    {
      id: "S3L5-1", stage: 3, lesson: 5, theme: "ボカロ",
      grammarPoint: "相関接続詞 (not only A but also B)",
      jp: "ミクだけでなくリンとレンも、今夜のコンサートに出演します。",
      enBefore: "Not only Miku ", enAfter: " Rin and Len are going to appear at tonight's concert.",
      answer: "but also", choices: ["but also", "and also", "or also", "as well"],
      explanation: "「AだけでなくBも」は not only A but (also) B を使います。動詞は B（Rin and Len＝複数）に合わせて are になります。", alt: ["but"]
    },
    {
      id: "S3L5-2", stage: 3, lesson: 5, theme: "JOJO",
      grammarPoint: "時を表す接続詞 (as soon as = 〜するとすぐに)",
      jp: "ディオが近づいてくるとすぐに、承太郎はスタープラチナを呼び出しました。",
      enBefore: "As ", enAfter: " as Dio approached, Jotaro summoned Star Platinum.",
      answer: "soon", choices: ["soon", "long", "far", "well"],
      explanation: "as soon as + S + V で「〜するとすぐに」という即時性を表す接続詞の働きをします。"
    },
    {
      id: "S3L5-3", stage: 3, lesson: 5, theme: "仮面ライダー",
      grammarPoint: "結果を表す so ~ that ...（とても〜なので…）",
      jp: "その攻撃はあまりにも速かったので、誰も目で見ることができませんでした。",
      enBefore: "The attack was ", enAfter: " fast that nobody could see it with their eyes.",
      answer: "so", choices: ["so", "too", "very", "such"],
      explanation: "「so + 形容詞/副詞 + that + S + V」で「とても〜なので…」という因果関係を表します。"
    },
    {
      id: "S3L5-4", stage: 3, lesson: 5, theme: "ドラクエ",
      grammarPoint: "条件の接続詞 unless（〜しない限り＝if ~ not）",
      jp: "魔法の鍵を使わない限り、その扉を開けることはできません。",
      enBefore: "You cannot open that door ", enAfter: " you use the magic key.",
      answer: "unless", choices: ["unless", "if", "though", "because"],
      explanation: "unless は「〜しない限り（if ~ not）」という意味なので、後ろに否定語 not をつけずに使います。"
    },
    {
      id: "S3L5-5", stage: 3, lesson: 5, theme: "カービィ",
      grammarPoint: "相関接続詞 (both A and B)",
      jp: "カービィとメタナイトは両方とも、プププランドの平和を守っています。",
      enBefore: "", enAfter: " Kirby and Meta Knight protect the peace of Dream Land.",
      answer: "Both", choices: ["Both", "Either", "Neither", "Not"],
      explanation: "「AとBの両方とも」は both A and B で表し、主語になるときは常に複数扱いになります。"
    },
    {
      id: "S3L5-6", stage: 3, lesson: 5, theme: "JOJO",
      grammarPoint: "時・条件の接続詞 (by the time = 〜する頃までには)",
      jp: "私たちがその港に着く頃までには、船はすでに出航しているでしょう。",
      enBefore: "By the ", enAfter: " we reach the harbor, the ship will have already sailed.",
      answer: "time", choices: ["time", "way", "moment", "hour"],
      explanation: "by the time + S + V で「〜する時（頃）までには」という完了の期限を表す接続詞句になります。"
    },

    // --- STAGE 3 Lesson 6: 関係代名詞 ---
    {
      id: "S3L6-1", stage: 3, lesson: 6, theme: "JOJO",
      grammarPoint: "所有格の関係代名詞 whose",
      jp: "私には、スタンド能力が時間を止めることである友人がいます。",
      enBefore: "I have a friend ", enAfter: " Stand ability is to stop time.",
      answer: "whose", choices: ["whose", "who", "which", "whom"],
      explanation: "先行詞（a friend）と後ろの名詞（Stand ability）の間に「彼の〜」という所有関係があるので whose を使います。"
    },
    {
      id: "S3L6-2", stage: 3, lesson: 6, theme: "ドラクエ",
      grammarPoint: "先行詞を含む関係代名詞 what（〜するもの・こと）",
      jp: "私たちが今必要としているのは、勇気と強い仲間です。",
      enBefore: "", enAfter: " we need now is courage and strong allies.",
      answer: "What", choices: ["What", "Which", "That", "Who"],
      explanation: "「私たちが今必要としていること（＝the thing which we need now）」を1語で表す関係代名詞 what が正解です。"
    },
    {
      id: "S3L6-3", stage: 3, lesson: 6, theme: "ボカロ",
      grammarPoint: "関係代名詞の非制限用法（コンマ + which / who）",
      jp: "彼は昨日新曲を公開しましたが、それはすぐに100万回再生を達成しました。",
      enBefore: "He released a new song yesterday, ", enAfter: " soon reached one million views.",
      answer: "which", choices: ["which", "that", "what", "who"],
      explanation: "コンマ（,）の後ろに続ける非制限用法では、前の名詞や文全体を受ける関係代名詞 which を使います（that は不可）。"
    },
    {
      id: "S3L6-4", stage: 3, lesson: 6, theme: "仮面ライダー",
      grammarPoint: "関係代名詞の非制限用法（人：コンマ + who）",
      jp: "天才物理学者の戦兎は、新しいフルボトルを発明しました。",
      enBefore: "Sento, ", enAfter: " is a genius physicist, invented a new Fullbottle.",
      answer: "who", choices: ["who", "that", "which", "whose"],
      explanation: "先行詞 Sento（人）にコンマつきで補足説明を加える非制限用法なので who を使います（that は不可）。"
    },
    {
      id: "S3L6-5", stage: 3, lesson: 6, theme: "カービィ",
      grammarPoint: "関係代名詞 what の慣用表現 (what is called = いわゆる)",
      jp: "カービィはいわゆる「星の戦士」です。",
      enBefore: "Kirby is ", enAfter: " is called a Star Warrior.",
      answer: "what", choices: ["what", "which", "that", "who"],
      explanation: "what is called ~ で「いわゆる〜」という重要な慣用表現になります。"
    },
    {
      id: "S3L6-6", stage: 3, lesson: 6, theme: "ドラクエ",
      grammarPoint: "所有格 whose（モノが先行詞の場合）",
      jp: "私たちは、屋根が金色に輝いているお城を見ました。",
      enBefore: "We saw a castle ", enAfter: " roof was shining in gold.",
      answer: "whose", choices: ["whose", "which", "that", "what"],
      explanation: "先行詞がモノ（a castle）であっても、「そのお城の屋根」という所有関係を表すときは whose を使えます。"
    },

    // --- STAGE 3 Lesson 7: 関係副詞 ---
    {
      id: "S3L7-1", stage: 3, lesson: 7, theme: "ドラクエ",
      grammarPoint: "場所を表す関係副詞 where",
      jp: "ここは、かつて勇者が魔王を封印した神殿です。",
      enBefore: "This is the temple ", enAfter: " the hero once sealed the Demon Lord.",
      answer: "where", choices: ["where", "which", "what", "when"],
      explanation: "先行詞が場所（the temple）で、後ろに「the hero sealed the Demon Lord」という完全な文が続くので関係副詞 where を使います。", alt: ["in which"]
    },
    {
      id: "S3L7-2", stage: 3, lesson: 7, theme: "JOJO",
      grammarPoint: "時を表す関係副詞 when",
      jp: "私は、私たちが初めて杜王町で出会った日のことを決して忘れません。",
      enBefore: "I will never forget the day ", enAfter: " we first met in Morioh.",
      answer: "when", choices: ["when", "where", "which", "why"],
      explanation: "先行詞が時（the day）で、後ろに完全な文（we first met in Morioh）が続くので関係副詞 when が入ります。", alt: ["that", "on which"]
    },
    {
      id: "S3L7-3", stage: 3, lesson: 7, theme: "仮面ライダー",
      grammarPoint: "前置詞 + 関係代名詞 (in which = where)",
      jp: "これが、全てのライダーの力が保管されている秘密の部屋です。",
      enBefore: "This is the secret room in ", enAfter: " all the Riders' powers are kept.",
      answer: "which", choices: ["which", "where", "that", "what"],
      explanation: "前置詞 in の直後に置ける関係詞は which（人の場合は whom）です。in which ＝ where の書き換えも重要！"
    },
    {
      id: "S3L7-4", stage: 3, lesson: 7, theme: "ボカロ",
      grammarPoint: "理由を表す関係副詞 why (the reason why)",
      jp: "それが、この歌が多くの若者に愛されている理由です。",
      enBefore: "That is the reason ", enAfter: " this song is loved by many young people.",
      answer: "why", choices: ["why", "which", "where", "how"],
      explanation: "the reason の後ろに「〜する理由」を続ける関係副詞は why です。", alt: ["that", "for which"]
    },
    {
      id: "S3L7-5", stage: 3, lesson: 7, theme: "カービィ",
      grammarPoint: "方法の the way / how（どちらか一方のみ使用）",
      jp: "私はカービィがどんな敵の能力でもコピーするやり方が大好きです。",
      enBefore: "I love the ", enAfter: " Kirby copies any enemy's ability.",
      answer: "way", choices: ["way", "how", "way how", "which"],
      explanation: "「〜する方法・やり方」を表すとき、the way と how は絶対に並べて使わないため、the の後ろには way だけを入れます。"
    },
    {
      id: "S3L7-6", stage: 3, lesson: 7, theme: "JOJO",
      grammarPoint: "関係副詞の非制限用法 (コンマ + where)",
      jp: "彼らはイタリアのヴェネツィアを訪れましたが、そこでは激しい戦いが待っていました。",
      enBefore: "They visited Venice, ", enAfter: " a fierce battle was waiting for them.",
      answer: "where", choices: ["where", "which", "when", "that"],
      explanation: "「〜へ行ったが、そこでは…」と場所を補足説明する非制限用法では「コンマ + where」を使います。"
    },

    // --- STAGE 3 Lesson 8: 名詞節 ---
    {
      id: "S3L8-1", stage: 3, lesson: 8, theme: "仮面ライダー",
      grammarPoint: "名詞節を導く whether / if（〜かどうか）",
      jp: "私はこの新しい作戦が成功するかどうか分かりません。",
      enBefore: "I don't know ", enAfter: " this new plan will succeed or not.",
      answer: "whether", choices: ["whether", "that", "what", "which"],
      explanation: "「〜かどうか（or not）」という名詞節を導く接続詞は whether（または if）です。", alt: ["if"]
    },
    {
      id: "S3L8-2", stage: 3, lesson: 8, theme: "ドラクエ",
      grammarPoint: "形式主語 It ~ that ...（〜ということは…だ）",
      jp: "勇者がその呪いを解くことができるというのは本当です。",
      enBefore: "", enAfter: " is true that the hero can break the curse.",
      answer: "It", choices: ["It", "That", "This", "What"],
      explanation: "長い主語（That the hero can break the curse）を後ろに回し、仮の主語 It を文頭に置く形式主語構文です。"
    },
    {
      id: "S3L8-3", stage: 3, lesson: 8, theme: "JOJO",
      grammarPoint: "主語になる名詞節の whether（if は主語にできない）",
      jp: "私たちが勝てるかどうかは、私たちのチームワークにかかっています。",
      enBefore: "", enAfter: " we can win or not depends on our teamwork.",
      answer: "Whether", choices: ["Whether", "If", "That", "What"],
      explanation: "文の主語（〜かどうかは）として名詞節を導くときは、if ではなく必ず Whether を使います。"
    },
    {
      id: "S3L8-4", stage: 3, lesson: 8, theme: "ボカロ",
      grammarPoint: "疑問詞に導かれた名詞節（平叙文の語順）",
      jp: "次のボカロコンサートがいつ開催されるかはまだ発表されていません。",
      enBefore: "When the next Vocaloid concert ", enAfter: " be held has not been announced yet.",
      answer: "will", choices: ["will", "is", "does", "did"],
      explanation: "When the next Vocaloid concert will be held（いつ開催されるか）全体が主語になる名詞節で、語順は「疑問詞 + S + V」です。"
    },
    {
      id: "S3L8-5", stage: 3, lesson: 8, theme: "カービィ",
      grammarPoint: "It is natural / surprising that ~",
      jp: "カービィがそのケーキを全部食べてしまったのは驚くことではありません。",
      enBefore: "It is not surprising ", enAfter: " Kirby ate the whole cake.",
      answer: "that", choices: ["that", "what", "which", "whether"],
      explanation: "「〜ということは驚くにあたらない」を表す It is not surprising that + 完全な文 の形です。"
    },
    {
      id: "S3L8-6", stage: 3, lesson: 8, theme: "仮面ライダー",
      grammarPoint: "前置詞の目的語になる whether",
      jp: "全ては私たちが過去の記憶を取り戻せるかどうかにかかっています。",
      enBefore: "Everything depends on ", enAfter: " we can recover our past memories.",
      answer: "whether", choices: ["whether", "if", "that", "how"],
      explanation: "前置詞（on）の後ろに「〜かどうか」の名詞節を置くときも、if は使えず whether を使います。"
    },

    // --- STAGE 3 Lesson 9: 分詞・分詞構文 ---
    {
      id: "S3L9-1", stage: 3, lesson: 9, theme: "ボカロ",
      grammarPoint: "分詞構文（時・理由：〜して、〜なので）",
      jp: "そのステージを見て、ファンのみんなはとても興奮しました。",
      enBefore: "", enAfter: " the stage, all the fans got very excited.",
      answer: "Seeing", choices: ["Seeing", "Seen", "Saw", "To see"],
      explanation: "When they saw the stage を簡潔にした分詞構文です。主語（all the fans）が「見る側」なので現在分詞 Seeing で始めます。", alt: ["On seeing", "Upon seeing"]
    },
    {
      id: "S3L9-2", stage: 3, lesson: 9, theme: "仮面ライダー",
      grammarPoint: "SVOC (= 過去分詞)（Oが〜されるのを聞く・見る）",
      jp: "私は自分の名前が群衆の中から呼ばれるのを聞きました。",
      enBefore: "I heard my name ", enAfter: " from the crowd.",
      answer: "called", choices: ["called", "calling", "call", "to call"],
      explanation: "目的語 my name と call の関係が「名前が呼ばれる（受動）」なので、補語 C には過去分詞 called を置きます。"
    },
    {
      id: "S3L9-3", stage: 3, lesson: 9, theme: "ドラクエ",
      grammarPoint: "過去分詞で始まる分詞構文（〜されるので）",
      jp: "強力なモンスターたちに囲まれて、パーティーは逃げる道がありませんでした。",
      enBefore: "", enAfter: " by powerful monsters, the party had no way to escape.",
      answer: "Surrounded", choices: ["Surrounded", "Surrounding", "Surround", "To surround"],
      explanation: "主語 the party が「囲まれる側（受動）」なので、(Being) Surrounded と過去分詞で始まる分詞構文にします。", alt: ["Being surrounded"]
    },
    {
      id: "S3L9-4", stage: 3, lesson: 9, theme: "JOJO",
      grammarPoint: "SVC (= 分詞)（〜したまま立っている・座っている）",
      jp: "承太郎は敵をじっと見つめながら、そこに立っていました。",
      enBefore: "Jotaro stood there ", enAfter: " closely at the enemy.",
      answer: "looking", choices: ["looking", "looked", "look", "to look"],
      explanation: "stand / sit + ~ing で「〜しながら立っている・座っている」という状態を表す SVC の形です。", alt: ["staring", "gazing"]
    },
    {
      id: "S3L9-5", stage: 3, lesson: 9, theme: "カービィ",
      grammarPoint: "SVOC (= 現在分詞)（Oを〜させたままにしておく）",
      jp: "ワドルディたちを外でずっと待たせたままにしてはいけません。",
      enBefore: "Don't keep the Waddle Dees ", enAfter: " outside for a long time.",
      answer: "waiting", choices: ["waiting", "waited", "wait", "to wait"],
      explanation: "keep + O + ~ing で「Oを〜し続けさせる（待たせたままにする）」という能動の継続状態を表します。"
    },
    {
      id: "S3L9-6", stage: 3, lesson: 9, theme: "ボカロ",
      grammarPoint: "否定の分詞構文 (Not + ~ing)",
      jp: "何と言うべきか分からなかったので、彼はただ微笑みました。",
      enBefore: "", enAfter: " knowing what to say, he just smiled.",
      answer: "Not", choices: ["Not", "No", "Never to", "Don't"],
      explanation: "分詞構文を否定するときは、分詞のすぐ前に Not（または Never）を置いて Not ~ing にします。"
    },

    // --- STAGE 3 Lesson 10: さまざまな比較表現 ---
    {
      id: "S3L10-1", stage: 3, lesson: 10, theme: "ドラクエ",
      grammarPoint: "The + 比較級 ~, the + 比較級 ...（〜すればするほどますます…）",
      jp: "私たちが旅をすればするほど、私たちの絆はますます強くなります。",
      enBefore: "The more we travel, the ", enAfter: " our bond becomes.",
      answer: "stronger", choices: ["stronger", "strongest", "strong", "more strong"],
      explanation: "「The + 比較級 ~, the + 比較級 ...」で「〜すればするほどますます…」という比例関係を表します。"
    },
    {
      id: "S3L10-2", stage: 3, lesson: 10, theme: "JOJO",
      grammarPoint: "比較級の強調 (much / far / even)",
      jp: "この新しいスタンド能力は、前のものよりずっと危険です。",
      enBefore: "This new Stand ability is ", enAfter: " more dangerous than the previous one.",
      answer: "much", choices: ["much", "very", "many", "so"],
      explanation: "比較級（more dangerous）を「ずっと」と強調するときは very ではなく much / far / even を使います。", alt: ["far", "even", "still", "a lot"]
    },
    {
      id: "S3L10-3", stage: 3, lesson: 10, theme: "仮面ライダー",
      grammarPoint: "比較級を用いた最上級相当表現 (比較級 + than any other + 単数名詞)",
      jp: "ゼロワンは、その都市の他のどのAIよりも速く計算することができます。",
      enBefore: "Zero-One can calculate faster than any other ", enAfter: " in the city.",
      answer: "AI", choices: ["AI", "AIs", "of AIs", "the AI"],
      explanation: "「比較級 + than any other + 単数名詞」で「他のどの〜よりも…だ（＝一番…だ）」を表します。"
    },
    {
      id: "S3L10-4", stage: 3, lesson: 10, theme: "ボカロ",
      grammarPoint: "倍数表現 (twice / three times + as + 原級 + as)",
      jp: "この新しいボカロ曲は、私の前の曲の3倍人気があります。",
      enBefore: "This new Vocaloid song is three times ", enAfter: " popular as my previous one.",
      answer: "as", choices: ["as", "than", "more", "so"],
      explanation: "「〜倍…だ」という倍数表現は「倍数詞（twice / three times）+ as + 原級 + as」の形を作ります。"
    },
    {
      id: "S3L10-5", stage: 3, lesson: 10, theme: "カービィ",
      grammarPoint: "as ~ as possible（できるだけ〜）",
      jp: "デデデ大王が戻る前に、できるだけ速く走りなさい！",
      enBefore: "Run as fast as ", enAfter: " before King Dedede comes back!",
      answer: "possible", choices: ["possible", "can", "could", "possibly"],
      explanation: "as + 原級 + as possible（＝ as S can）で「できるだけ〜」という決まり文句になります。", alt: ["you can"]
    },
    {
      id: "S3L10-6", stage: 3, lesson: 10, theme: "ドラクエ",
      grammarPoint: "one of the + 最上級 + 複数名詞（最も〜なものの1つ）",
      jp: "ロトのつるぎは、歴史上最も有名な武器の1つです。",
      enBefore: "Loto's sword is one of the most famous ", enAfter: " in history.",
      answer: "weapons", choices: ["weapons", "weapon", "a weapon", "weaponry"],
      explanation: "one of the + 最上級 の後ろは「最も〜なものたちのうちの1つ」なので必ず複数名詞（weapons）にします。"
    },

    // --- STAGE 3 Lesson 11: 仮定法 ---
    {
      id: "S3L11-1", stage: 3, lesson: 11, theme: "JOJO",
      grammarPoint: "仮定法過去完了 (If + S + had + 過去分詞, S + would have + 過去分詞)",
      jp: "もし私があの時その敵の能力を知っていたら、違う作戦を立てていたでしょう。",
      enBefore: "If I ", enAfter: " known the enemy's ability then, I would have made a different plan.",
      answer: "had", choices: ["had", "have", "would have", "was"],
      explanation: "過去の事実に反する仮定（仮定法過去完了）の if節は「had + 過去分詞」の形にします。"
    },
    {
      id: "S3L11-2", stage: 3, lesson: 11, theme: "ドラクエ",
      grammarPoint: "仮定法過去完了の帰結節 (would / could have + 過去分詞)",
      jp: "もし回復呪文を唱えていなければ、私たちはそのボスに負けていたでしょう。",
      enBefore: "If we hadn't cast the healing spell, we would ", enAfter: " lost to the boss.",
      answer: "have", choices: ["have", "had", "be", "has"],
      explanation: "仮定法過去完了の後半（帰結節）は「would / could + have + 過去分詞」の形にします。"
    },
    {
      id: "S3L11-3", stage: 3, lesson: 11, theme: "仮面ライダー",
      grammarPoint: "as if + 仮定法過去（まるで〜であるかのように）",
      jp: "彼はその世界の全てを知っているかのように話します。",
      enBefore: "He talks as ", enAfter: " he knew everything about that world.",
      answer: "if", choices: ["if", "though to", "like", "for"],
      explanation: "as if + S + 過去形（were）で「まるで〜であるかのように」という現在の事実に反するたとえを表します。", alt: ["though"]
    },
    {
      id: "S3L11-4", stage: 3, lesson: 11, theme: "ボカロ",
      grammarPoint: "I wish + 仮定法過去完了（あの時〜だったらよかったのに）",
      jp: "去年のマジカルミライのチケットを買っておけばよかったのになあ。",
      enBefore: "I wish I ", enAfter: " bought a ticket for last year's Magical Mirai.",
      answer: "had", choices: ["had", "have", "would", "did"],
      explanation: "過去の事実に対する実現しなかった願望は「I wish + S + had + 過去分詞」で表します。"
    },
    {
      id: "S3L11-5", stage: 3, lesson: 11, theme: "カービィ",
      grammarPoint: "If it were not for ~（もし〜がなければ）",
      jp: "もしワープスターがなければ、カービィはすぐにその星へ飛んでいけないのに。",
      enBefore: "If it ", enAfter: " not for the Warp Star, Kirby couldn't fly to that star quickly.",
      answer: "were", choices: ["were", "is", "had", "was to"],
      explanation: "If it were not for ~（＝ Without ~）で「もし（今）〜がなければ」を表す仮定法過去の重要熟語です。"
    },
    {
      id: "S3L11-6", stage: 3, lesson: 11, theme: "JOJO",
      grammarPoint: "仮定法過去 (If S + 過去形, S + would / could + 原形)",
      jp: "もし私がクレイジー・ダイヤモンドを使えたら、この壊れた時計を直せるのに。",
      enBefore: "If I ", enAfter: " use Crazy Diamond, I could fix this broken watch.",
      answer: "could", choices: ["could", "can", "will", "had"],
      explanation: "現在の事実に反する仮定（仮定法過去）の if節では、can も過去形の could にします。"
    },

    // --- STAGE 3 Lesson 12: さまざまな表現 (強調/否定/倒置) ---
    {
      id: "S3L12-1", stage: 3, lesson: 12, theme: "ドラクエ",
      grammarPoint: "強調構文 (It is / was + 強調語句 + that ...)",
      jp: "その封印された扉を開けたのは、まさに勇者の剣でした。",
      enBefore: "It was the hero's sword ", enAfter: " opened the sealed door.",
      answer: "that", choices: ["that", "what", "where", "whom"],
      explanation: "強調したい語句（the hero's sword）を It is [was] ~ that ... で挟む強調構文です。", alt: ["which"]
    },
    {
      id: "S3L12-2", stage: 3, lesson: 12, theme: "仮面ライダー",
      grammarPoint: "部分否定 (not always / not all / not every)",
      jp: "強い力を持つライダーが、いつも正義のために戦うとは限りません。",
      enBefore: "Riders with great power do ", enAfter: " always fight for justice.",
      answer: "not", choices: ["not", "never", "no", "none"],
      explanation: "not + always / all / every で「いつも〜とは限らない／全てが〜というわけではない」という部分否定になります。"
    },
    {
      id: "S3L12-3", stage: 3, lesson: 12, theme: "JOJO",
      grammarPoint: "否定語句の文頭移動による倒置 (Never + 疑問文の語順)",
      jp: "私はこれほど強力なスタンド能力を見たことが一度もありません。",
      enBefore: "Never ", enAfter: " I seen such a powerful Stand ability.",
      answer: "have", choices: ["have", "had", "did", "am"],
      explanation: "否定を表す副詞 Never が文頭に出ると、後ろは「助動詞 + 主語 + 動詞（疑問文の語順）」に倒置されます。"
    },
    {
      id: "S3L12-4", stage: 3, lesson: 12, theme: "ボカロ",
      grammarPoint: "強調構文（時・場所の強調も that を使う）",
      jp: "私が初めてボカロ曲を作ったのは、2022年のことでした。",
      enBefore: "It was in 2022 ", enAfter: " I made a Vocaloid song for the first time.",
      answer: "that", choices: ["that", "when", "which", "what"],
      explanation: "時（in 2022）や場所を強調構文で挟む場合も、後ろの結びつきには原則として that を使います。"
    },
    {
      id: "S3L12-5", stage: 3, lesson: 12, theme: "カービィ",
      grammarPoint: "全体否定 (none / neither / not ~ at all)",
      jp: "その宝箱の中には、アイテムが1つも入っていませんでした。",
      enBefore: "There were ", enAfter: " items at all inside that treasure chest.",
      answer: "no", choices: ["no", "not", "none", "any"],
      explanation: "no + 名詞 + at all で「まったく〜ない」という強い全体否定を表します。"
    },
    {
      id: "S3L12-6", stage: 3, lesson: 12, theme: "ドラクエ",
      grammarPoint: "倒置構文 (Only + 副詞句が文頭に出る場合)",
      jp: "最後のボスを倒して初めて、彼らは真の平和を手に入れました。",
      enBefore: "Only after defeating the final boss ", enAfter: " they achieve true peace.",
      answer: "did", choices: ["did", "had", "were", "do"],
      explanation: "「Only + 副詞句」が文頭に出ると、主節は疑問文と同じ語順（did + 主語 + 原形）に倒置されます。"
    },

    // ---- 追加問題（Stage 3 L10〜12：教科書の文法項目に沿って各15問に増量／並べ替え問題を含む） ----
    { id: "S3L10-7", stage: 3, lesson: 10, theme: "仮面ライダー", grammarPoint: "The + 比較級 ~, the + 比較級 ...（短い形容詞）", jp: "ライダーのバイクが速く走れば走るほど、エンジンの音は大きくなりました。", enBefore: "The faster the Rider's bike ran, the ", enAfter: " the engine sounded.", answer: "louder", choices: ["louder", "loudest", "more loud", "loud"], explanation: "「The + 比較級 ~, the + 比較級 ...」の形です。loud は短い語なので -er をつけて louder にします（more loud とは言いません）。" },
    { id: "S3L10-8", stage: 3, lesson: 10, theme: "カービィ", grammarPoint: "The + 比較級 ~, the + 比較級 ...（few の比較級）", jp: "カービィが食べれば食べるほど、テーブルに残るケーキは少なくなりました。", enBefore: "The more Kirby ate, the ", enAfter: " cakes were left on the table.", answer: "fewer", choices: ["fewer", "less", "little", "few"], explanation: "cakes は数えられる名詞なので、few の比較級 fewer を使います。less は数えられない名詞（less water など）につきます。" },
    { id: "S3L10-9", stage: 3, lesson: 10, theme: "ドラクエ", grammarPoint: "比較級 + than any other + 単数名詞", jp: "魔王は、この世界の他のどのモンスターよりも強いです。", enBefore: "The Demon Lord is stronger than ", enAfter: " other monster in this world.", answer: "any", choices: ["any", "all", "much", "most"], explanation: "「than any other + 単数名詞」で「他のどの〜よりも…」を表します。後ろの monster は単数形なので、all は使えません。" },
    { id: "S3L10-10", stage: 3, lesson: 10, theme: "JOJO", grammarPoint: "最上級 + that I have ever + 過去分詞", jp: "ジョルノは、私が今までに会った中で最も勇敢な少年です。", enBefore: "Giorno is the ", enAfter: " boy that I have ever met.", answer: "bravest", choices: ["bravest", "braver", "most brave", "more brave"], explanation: "「the + 最上級 + 名詞 + that I have ever + 過去分詞」で「今までに〜した中で最も…」を表します。brave は短い語なので bravest になります。" },
    { id: "S3L10-11", stage: 3, lesson: 10, theme: "ボカロ", grammarPoint: "倍数表現 (twice as ~ as)", jp: "この新曲は、私の前の曲の2倍の再生回数があります。", enBefore: "This new song has ", enAfter: " as many views as my last one.", answer: "twice", choices: ["twice", "double", "second", "both"], explanation: "「倍数詞 + as + 原級 + as」の形で、2倍は twice を使います。double は「double the views」のように別の形で使う語です。", alt: ["two times"] },
    { id: "S3L10-12", stage: 3, lesson: 10, theme: "ドラクエ", type: "reorder", grammarPoint: "The + 比較級 ~, the + 比較級 ...", jp: "モンスターを倒せば倒すほど、私たちは強くなります。", enBefore: "", enAfter: "", answer: "The more monsters we defeat, the stronger we become.", choices: [], explanation: "「The + 比較級 ~, the + 比較級 ...」。前半は The more + 名詞 + S + V、後半は the + 比較級 + S + V の語順です。" },
    { id: "S3L10-13", stage: 3, lesson: 10, theme: "カービィ", type: "reorder", grammarPoint: "比較級 + than any other + 単数名詞", jp: "メタナイトは、プププランドの他のどの戦士よりも強いです。", enBefore: "", enAfter: "", answer: "Meta Knight is stronger than any other warrior in Dream Land.", choices: [], explanation: "「比較級 + than any other + 単数名詞」で最上級の意味になります。any other の後ろは単数形（warrior）です。", alt: ["In Dream Land, Meta Knight is stronger than any other warrior."] },
    { id: "S3L10-14", stage: 3, lesson: 10, theme: "ボカロ", type: "reorder", grammarPoint: "倍数表現 (twice as ~ as)", jp: "この新曲は、古い曲の2倍人気があります。", enBefore: "", enAfter: "", answer: "This new song is twice as popular as the old one.", choices: [], explanation: "倍数表現は「twice + as + 原級 + as」。twice は as の前に置きます。" },
    { id: "S3L10-15", stage: 3, lesson: 10, theme: "仮面ライダー", type: "reorder", grammarPoint: "one of the + 最上級 + 複数名詞", jp: "ギーツは、このシリーズで最も人気のあるライダーの1人です。", enBefore: "", enAfter: "", answer: "Geats is one of the most popular Riders in this series.", choices: [], explanation: "「one of the + 最上級 + 複数名詞」で「最も〜なものの1つ」。of the の後ろは複数形（Riders）にします。", alt: ["In this series, Geats is one of the most popular Riders."] },
    { id: "S3L11-7", stage: 3, lesson: 11, theme: "ボカロ", grammarPoint: "仮定法過去完了 (could have + 過去分詞)", jp: "昨日雨が降っていなければ、そのコンサートは野外で開催できたのに。", enBefore: "If it hadn't rained yesterday, the concert could ", enAfter: " been held outdoors.", answer: "have", choices: ["have", "had", "be", "has"], explanation: "過去の事実に反する仮定の帰結節は「could [would] + have + 過去分詞」です。ここは受け身なので could have been held になります。" },
    { id: "S3L11-8", stage: 3, lesson: 11, theme: "カービィ", grammarPoint: "I wish + 仮定法過去（現在の願望）", jp: "ワドルディがこんなに早く帰らなくてもよければいいのになあ。", enBefore: "I wish Waddle Dee ", enAfter: " have to go home so early.", answer: "didn't", choices: ["didn't", "doesn't", "hadn't", "won't"], explanation: "現在の事実に反する願望は「I wish + 主語 + 過去形」で表します。ここでは have to の否定を過去形にした didn't have to です。" },
    { id: "S3L11-9", stage: 3, lesson: 11, theme: "JOJO", grammarPoint: "as if + 仮定法過去完了", jp: "承太郎は、まるで幽霊を見たかのような顔をしていました。", enBefore: "Jotaro looked as if he ", enAfter: " seen a ghost.", answer: "had", choices: ["had", "has", "have", "was"], explanation: "主節（looked）より前の出来事をたとえるときは、as if + 主語 + had + 過去分詞を使います。" },
    { id: "S3L11-10", stage: 3, lesson: 11, theme: "カービィ", grammarPoint: "If S were to ~（万一〜ならば）", jp: "もしデデデ大王が私たちに加わるなら、簡単に勝てるのに。", enBefore: "If King Dedede were to join us, we ", enAfter: " be able to win easily.", answer: "would", choices: ["would", "will", "had", "did"], explanation: "「If S were to ~」は実現しにくい仮定を表し、帰結節は would + 原形になります。" },
    { id: "S3L11-11", stage: 3, lesson: 11, theme: "ボカロ", grammarPoint: "If only + 仮定法過去", jp: "この曲を完成させる時間がもっとあればなあ！", enBefore: "If only I ", enAfter: " more time to finish this song!", answer: "had", choices: ["had", "have", "would", "will"], explanation: "If only ~ は I wish とほぼ同じ意味で、現在の願望は過去形（had）で表します。" },
    { id: "S3L11-12", stage: 3, lesson: 11, theme: "JOJO", type: "reorder", grammarPoint: "仮定法過去完了", jp: "もし承太郎が時を止めていなかったら、彼らは戦いに負けていたでしょう。", enBefore: "", enAfter: "", answer: "If Jotaro hadn't stopped time, they would have lost the battle.", choices: [], explanation: "if節は had + 過去分詞、帰結節は would have + 過去分詞です。", alt: ["They would have lost the battle if Jotaro hadn't stopped time."] },
    { id: "S3L11-13", stage: 3, lesson: 11, theme: "ドラクエ", type: "reorder", grammarPoint: "仮定法過去", jp: "もし私が勇者なら、世界を救えるのに。", enBefore: "", enAfter: "", answer: "If I were a hero, I could save the world.", choices: [], explanation: "現在の事実に反する仮定は、if節は過去形（be動詞は were）、帰結節は could [would] + 原形です。", alt: ["I could save the world if I were a hero."] },
    { id: "S3L11-14", stage: 3, lesson: 11, theme: "仮面ライダー", type: "reorder", grammarPoint: "as if + 仮定法過去", jp: "戦兎は、まるで世界の全てを知っているかのように話します。", enBefore: "", enAfter: "", answer: "Sento talks as if he knew everything about the world.", choices: [], explanation: "as if + 主語 + 過去形で、現在の事実に反するたとえを表します。" },
    { id: "S3L11-15", stage: 3, lesson: 11, theme: "ボカロ", type: "reorder", grammarPoint: "I wish + 仮定法過去完了", jp: "あの曲をもっと早く聴いておけばよかったのになあ。", enBefore: "", enAfter: "", answer: "I wish I had listened to that song earlier.", choices: [], explanation: "過去に実現しなかったことへの後悔は「I wish + 主語 + had + 過去分詞」です。" },
    { id: "S3L12-7", stage: 3, lesson: 12, theme: "ボカロ", grammarPoint: "強調構文（人を強調：who / that）", jp: "いつも最初の曲を歌うのはミクです。", enBefore: "It is Miku ", enAfter: " always sings the first song.", answer: "who", choices: ["who", "which", "what", "whose"], explanation: "強調構文 It is ~ that ... の「人」を強調するときは that の代わりに who も使えます。", alt: ["that"] },
    { id: "S3L12-8", stage: 3, lesson: 12, theme: "カービィ", grammarPoint: "強調構文（副詞を強調）", jp: "カービィがワープスターを見つけたのは、ほんの昨日のことです。", enBefore: "It was only yesterday ", enAfter: " Kirby found the Warp Star.", answer: "that", choices: ["that", "who", "which", "what"], explanation: "時を表す語句を強調するときも、強調構文は It was ~ that ... を使います（when にはしません）。" },
    { id: "S3L12-9", stage: 3, lesson: 12, theme: "ドラクエ", grammarPoint: "否定語 Never の倒置", jp: "その時、私は一度も孤独を感じませんでした。", enBefore: "Never ", enAfter: " I feel lonely at that time.", answer: "did", choices: ["did", "have", "do", "was"], explanation: "Never が文頭に出ると疑問文の語順になります。過去の話なので、一般動詞の過去を表す did を使い、動詞は feel の原形のままです。" },
    { id: "S3L12-10", stage: 3, lesson: 12, theme: "仮面ライダー", grammarPoint: "部分否定 (not all)", jp: "この洞窟のモンスターが全て危険なわけではありません。", enBefore: "Not ", enAfter: " the monsters in this cave are dangerous.", answer: "all", choices: ["all", "any", "no", "none"], explanation: "not all ~ は「全てが〜というわけではない」という部分否定です。" },
    { id: "S3L12-11", stage: 3, lesson: 12, theme: "JOJO", grammarPoint: "Only + 副詞語句の倒置", jp: "そのときになって初めて、承太郎はディオのスタンドの真実に気づきました。", enBefore: "Only then ", enAfter: " Jotaro realize the truth about Dio's Stand.", answer: "did", choices: ["did", "had", "was", "do"], explanation: "Only + 副詞語句が文頭に出ると、主節は疑問文の語順（did + 主語 + 原形）になります。" },
    { id: "S3L12-12", stage: 3, lesson: 12, theme: "ドラクエ", type: "reorder", grammarPoint: "強調構文（場所を強調）", jp: "勇者が剣を見つけたのは、この洞窟の中でした。", enBefore: "", enAfter: "", answer: "It was in this cave that the hero found the sword.", choices: [], explanation: "強調したい語句（in this cave）を It was ~ that ... で挟みます。" },
    { id: "S3L12-13", stage: 3, lesson: 12, theme: "カービィ", type: "reorder", grammarPoint: "Never + 倒置", jp: "こんなにおいしいケーキを食べたことは一度もありません。", enBefore: "", enAfter: "", answer: "Never have I eaten such a delicious cake.", choices: [], explanation: "否定の副詞 Never が文頭に出ると、have I eaten のように疑問文の語順になります。" },
    { id: "S3L12-14", stage: 3, lesson: 12, theme: "仮面ライダー", type: "reorder", grammarPoint: "部分否定 (not all)", jp: "全てのライダーがこのベルトを使えるわけではありません。", enBefore: "", enAfter: "", answer: "Not all Riders can use this belt.", choices: [], explanation: "not all ~ は「全てが〜というわけではない」という部分否定です。" },
    { id: "S3L12-15", stage: 3, lesson: 12, theme: "ボカロ", type: "reorder", grammarPoint: "Only after ~ + 倒置", jp: "コンサートの後になって初めて、私はそのミスに気づきました。", enBefore: "", enAfter: "", answer: "Only after the concert did I notice the mistake.", choices: [], explanation: "Only + 副詞語句が文頭に出ると、後ろは did + 主語 + 原形の疑問文の語順になります。" },
    // ==================== STAGE 4 ====================
    // --- STAGE 4 Lesson 1: 時制・時制の一致 ---
    {
      id: "S4L1-1", stage: 4, lesson: 1, theme: "ドラクエ",
      grammarPoint: "未来完了 (will have + 過去分詞)",
      jp: "私たちが次の町に着く頃までには、太陽は沈んでしまっているでしょう。",
      enBefore: "By the time we reach the next town, the sun ", enAfter: " set.",
      answer: "will have", choices: ["will have", "will be", "has", "had"],
      explanation: "By the time ~（〜する頃までには）という未来の基準点までに完了している動作を表すため、未来完了（will have + 過去分詞）を使います。"
    },
    {
      id: "S4L1-2", stage: 4, lesson: 1, theme: "ボカロ",
      grammarPoint: "未来進行形 (will be + ~ing)",
      jp: "明日の今頃は、ミクは東京のステージで歌っている最中でしょう。",
      enBefore: "This time tomorrow, Miku ", enAfter: " singing on stage in Tokyo.",
      answer: "will be", choices: ["will be", "will have", "is", "was"],
      explanation: "This time tomorrow（明日の今頃）という未来の特定の瞬間に進行中の動作は未来進行形（will be + ~ing）で表します。"
    },
    {
      id: "S4L1-3", stage: 4, lesson: 1, theme: "JOJO",
      grammarPoint: "時制の一致（主節が過去なら従属節も過去）",
      jp: "承太郎は、ディオが自分の動きを予測していることに気づきました。",
      enBefore: "Jotaro realized that Dio ", enAfter: " his movements.",
      answer: "predicted", choices: ["predicted", "predicts", "will predict", "has predicted"],
      explanation: "主節の動詞 realized が過去形なので、that節の中の動詞も時制の一致を受けて過去形（predicted）にします。", alt: ["was predicting", "had predicted"]
    },
    {
      id: "S4L1-4", stage: 4, lesson: 1, theme: "仮面ライダー",
      grammarPoint: "時制の一致の例外（不変の真理・科学的法則）",
      jp: "戦兎は私たちに、水は摂氏100度で沸騰すると教えてくれました。",
      enBefore: "Sento taught us that water ", enAfter: " at 100 degrees Celsius.",
      answer: "boils", choices: ["boils", "boiled", "will boil", "had boiled"],
      explanation: "「水は100度で沸騰する」のような不変の真理や科学的事実は、主節が過去（taught）でも時制の一致を受けず現在形のままにします。"
    },
    {
      id: "S4L1-5", stage: 4, lesson: 1, theme: "カービィ",
      grammarPoint: "未来完了継続 (will have been + ~ing)",
      jp: "来月で、カービィはプププランドを10年間守り続けていることになります。",
      enBefore: "Next month, Kirby will ", enAfter: " protecting Dream Land for ten years.",
      answer: "have been", choices: ["have been", "be", "has been", "had been"],
      explanation: "未来の時点（Next month）までの継続を表すときは「will have been + ~ing（または過去分詞）」を使います。"
    },
    {
      id: "S4L1-6", stage: 4, lesson: 1, theme: "ドラクエ",
      grammarPoint: "過去完了（経験：それまで〜したことがなかった）",
      jp: "その村人たちは、その日まで空飛ぶ船を見たことが一度もありませんでした。",
      enBefore: "The villagers ", enAfter: " seen a flying ship until that day.",
      answer: "had never", choices: ["had never", "have never", "never", "were never"],
      explanation: "過去の特定の時点（until that day）までの経験を表すので、過去完了（had never + 過去分詞）を使います。"
    },

    // --- STAGE 4 Lesson 2: 助動詞 ---
    {
      id: "S4L2-1", stage: 4, lesson: 2, theme: "JOJO",
      grammarPoint: "提案・要求の動詞 + that S (should) + 動詞の原形",
      jp: "ブチャラティは、私たちがすぐにその列車に乗るべきだと主張しました。",
      enBefore: "Bucciarati insisted that we ", enAfter: " that train immediately.",
      answer: "board", choices: ["board", "boarded", "boards", "boarding"],
      explanation: "insist / suggest / demand / require などの後ろの that節では、主語や時制に関わらず「(should) + 動詞の原形」を使います。", alt: ["should board", "get on", "should get on"]
    },
    {
      id: "S4L2-2", stage: 4, lesson: 2, theme: "ボカロ",
      grammarPoint: "cannot help ~ing（〜せずにはいられない）",
      jp: "このリズムを聴くと、私は踊らずにはいられません。",
      enBefore: "When I hear this rhythm, I cannot help ", enAfter: ".",
      answer: "dancing", choices: ["dancing", "dance", "to dance", "danced"],
      explanation: "cannot help ~ing（＝ cannot but + 原形）で「〜せずにはいられない」という頻出慣用表現です。", alt: ["but dance"]
    },
    {
      id: "S4L2-3", stage: 4, lesson: 2, theme: "仮面ライダー",
      grammarPoint: "may well + 動詞の原形（〜するのももっともだ・当然だ）",
      jp: "彼が新しい変身アイテムを見て興奮するのももっともです。",
      enBefore: "He may ", enAfter: " be excited to see the new transformation item.",
      answer: "well", choices: ["well", "as well", "good", "better"],
      explanation: "may well + 原形で「〜するのももっともだ（当然だ）」、may as well + 原形で「〜した方がよい」という意味になります。"
    },
    {
      id: "S4L2-4", stage: 4, lesson: 2, theme: "ドラクエ",
      grammarPoint: "used to + 動詞の原形（以前は〜したものだ／かつて〜だった）",
      jp: "かつてこの荒れた谷には、平和な王国がありました。",
      enBefore: "There ", enAfter: " be a peaceful kingdom in this ruined valley.",
      answer: "used to", choices: ["used to", "was used to", "use to", "is used to"],
      explanation: "used to + 動詞の原形で「以前は〜だった（今は違う）」という過去の習慣や状態を表します。"
    },
    {
      id: "S4L2-5", stage: 4, lesson: 2, theme: "カービィ",
      grammarPoint: "助動詞としての need（疑問文・否定文で原形をとる）",
      jp: "あなたは今すぐそのボスと戦う必要はありません。",
      enBefore: "You need not ", enAfter: " that boss right now.",
      answer: "fight", choices: ["fight", "to fight", "fighting", "fought"],
      explanation: "否定文・疑問文で助動詞として使われる need は、後ろに to をつけず動詞の原形（fight）をとります。"
    },
    {
      id: "S4L2-6", stage: 4, lesson: 2, theme: "JOJO",
      grammarPoint: "should / ought to（〜すべきだ・〜のはずだ）",
      jp: "彼はすでに作戦を理解しているはずです。",
      enBefore: "He ", enAfter: " to understand our plan already.",
      answer: "ought", choices: ["ought", "should", "must", "had"],
      explanation: "ought to + 原形で should とほぼ同じ「〜すべきだ・〜のはずだ」という意味を表します。"
    },

    // --- STAGE 4 Lesson 3: 不定詞 1 ---
    {
      id: "S4L3-1", stage: 4, lesson: 3, theme: "仮面ライダー",
      grammarPoint: "形式目的語 it (make / find / think + it + 形容詞 + to ~)",
      jp: "私たちは、敵の暗号を解読することが難しいと分かりました。",
      enBefore: "We found ", enAfter: " difficult to decode the enemy's secret message.",
      answer: "it", choices: ["it", "that", "this", "what"],
      explanation: "find + O + C の目的語 O に長い to不定詞を置くときは、仮の目的語 it を置いて不定詞を後ろへ回します。"
    },
    {
      id: "S4L3-2", stage: 4, lesson: 3, theme: "ドラクエ",
      grammarPoint: "結果を表す不定詞 (only to ~ = 〜したが結局…)",
      jp: "勇者たちは急いでその塔へ向かったが、結局そこは空っぽでした。",
      enBefore: "The heroes hurried to the tower, ", enAfter: " find it empty.",
      answer: "only to", choices: ["only to", "in order to", "so as to", "too to"],
      explanation: "only to + 動詞の原形で「〜したが、結局…した（残念な結果）」を表す不定詞の結果用法です。"
    },
    {
      id: "S4L3-3", stage: 4, lesson: 3, theme: "ボカロ",
      grammarPoint: "独立不定詞 (to tell the truth = 実を言うと)",
      jp: "実を言うと、私は昨日までその曲のタイトルを知りませんでした。",
      enBefore: "To ", enAfter: " the truth, I didn't know the title of that song until yesterday.",
      answer: "tell", choices: ["tell", "say", "speak", "talk"],
      explanation: "To tell the truth（実を言うと）や To begin with（まず最初に）は文全体を修飾する独立不定詞の決まり文句です。"
    },
    {
      id: "S4L3-4", stage: 4, lesson: 3, theme: "JOJO",
      grammarPoint: "so ~ as to ... / 形容詞 + enough to ~",
      jp: "ジョルノは、敵の攻撃を瞬時に見抜くほど賢かったです。",
      enBefore: "Giorno was clever ", enAfter: " to see through the enemy's attack instantly.",
      answer: "enough", choices: ["enough", "too", "so", "very"],
      explanation: "「形容詞/副詞 + enough to + 原形」で「〜するほど十分…だ」という意味になります（語順に注意）。"
    },
    {
      id: "S4L3-5", stage: 4, lesson: 3, theme: "カービィ",
      grammarPoint: "独立不定詞 (needless to say = 言うまでもなく)",
      jp: "言うまでもなく、カービィは食べることが大好きです。",
      enBefore: "", enAfter: " to say, Kirby loves eating.",
      answer: "Needless", choices: ["Needless", "Need", "Needing", "Needed"],
      explanation: "Needless to say（言うまでもなく）は、頻出の独立不定詞イディオムです。"
    },
    {
      id: "S4L3-6", stage: 4, lesson: 3, theme: "仮面ライダー",
      grammarPoint: "in order to / so as to（〜するために）の否定",
      jp: "敵に見つからないようにするために、彼らは静かに移動しました。",
      enBefore: "They moved quietly so as ", enAfter: " to be noticed by the enemy.",
      answer: "not", choices: ["not", "no", "never to", "don't"],
      explanation: "in order not to ~ / so as not to ~ で「〜しないようにするために」という目的の否定を表します。"
    },

    // --- STAGE 4 Lesson 4: 不定詞 2 ---
    {
      id: "S4L4-1", stage: 4, lesson: 4, theme: "ドラクエ",
      grammarPoint: "自動詞 + to不定詞 (happen to = たまたま〜する)",
      jp: "私はその酒場で、たまたま古い仲間に会いました。",
      enBefore: "I happened ", enAfter: " an old companion at that tavern.",
      answer: "to meet", choices: ["to meet", "meeting", "meet", "met"],
      explanation: "happen to + 動詞の原形で「たまたま（偶然）〜する」という重要な自動詞＋to不定詞の表現です。", alt: ["to see", "to run into"]
    },
    {
      id: "S4L4-2", stage: 4, lesson: 4, theme: "JOJO",
      grammarPoint: "turn out to be ~（〜であることが判明する）",
      jp: "その親切なガイドは、実は敵のスパイであることが判明しました。",
      enBefore: "The friendly guide turned ", enAfter: " to be an enemy spy.",
      answer: "out", choices: ["out", "up", "in", "over"],
      explanation: "turn out (to be) ~ で「（結果として）〜であることが分かる・判明する」という意味になります。"
    },
    {
      id: "S4L4-3", stage: 4, lesson: 4, theme: "仮面ライダー",
      grammarPoint: "be to 構文（予定・運命・義務・可能）",
      jp: "新しい仮面ライダーシリーズは、来月放送が始まる予定です。",
      enBefore: "The new Kamen Rider series is ", enAfter: " start broadcasting next month.",
      answer: "to", choices: ["to", "for", "going", "will"],
      explanation: "「be動詞 + to + 動詞の原形（be to構文）」で、改まった文脈での「予定（〜することになっている）」などを表します。"
    },
    {
      id: "S4L4-4", stage: 4, lesson: 4, theme: "ボカロ",
      grammarPoint: "代不定詞（前の動詞句の繰り返しを避けて to だけ残す）",
      jp: "「この曲の歌詞を書いてみませんか？」「やってみたいですが、時間がありません。」",
      enBefore: "Would you like to write lyrics for this song? — I'd love ", enAfter: ", but I don't have time.",
      answer: "to", choices: ["to", "it", "so", "do"],
      explanation: "前の動詞句（write lyrics ~）の繰り返しを避けるとき、to の後ろを省略した代不定詞（I'd love to.）を使います。"
    },
    {
      id: "S4L4-5", stage: 4, lesson: 4, theme: "カービィ",
      grammarPoint: "come to + 動詞の原形（〜するようになる）",
      jp: "やがて、デデデ大王もカービィを信頼するようになりました。",
      enBefore: "Before long, King Dedede ", enAfter: " to trust Kirby as well.",
      answer: "came", choices: ["came", "went", "turned", "became"],
      explanation: "come [get] to + 動詞の原形で「（徐々に変化して）〜するようになる」という意味を表します。", alt: ["got", "grew"]
    },
    {
      id: "S4L4-6", stage: 4, lesson: 4, theme: "JOJO",
      grammarPoint: "be to 構文の否定（〜してはならない：禁止）",
      jp: "この禁断の矢は、決して悪用されてはなりません。",
      enBefore: "This forbidden arrow is not ", enAfter: " be misused.",
      answer: "to", choices: ["to", "for", "of", "by"],
      explanation: "be not to + 原形（または受動態 be not to be 過去分詞）で「〜してはならない」という強い禁止を表します。"
    },

    // --- STAGE 4 Lesson 5: 動名詞 ---
    {
      id: "S4L5-1", stage: 4, lesson: 5, theme: "ボカロ",
      grammarPoint: "動名詞の意味上の主語（所有格・目的格 + ~ing）",
      jp: "私は、レンが今度のライブでソロを歌うことを誇りに思っています。",
      enBefore: "I am proud of ", enAfter: " singing a solo at the upcoming concert.",
      answer: "Len's", choices: ["Len's", "Len to", "Len is", "for Len"],
      explanation: "動名詞（singing）の意味上の主語を直前に置くときは、所有格（Len's / his）または目的格（Len / him）にします。", alt: ["Len"]
    },
    {
      id: "S4L5-2", stage: 4, lesson: 5, theme: "ドラクエ",
      grammarPoint: "完了動名詞 (having + 過去分詞)",
      jp: "その戦士は、かつてその呪われた森に入ったことを後悔しました。",
      enBefore: "The warrior regretted ", enAfter: " entered that cursed forest.",
      answer: "having", choices: ["having", "have", "had", "to have"],
      explanation: "主節の動詞（regretted＝後悔した）よりも『前の時点』の動作を動名詞で表すときは「having + 過去分詞」にします。"
    },
    {
      id: "S4L5-3", stage: 4, lesson: 5, theme: "カービィ",
      grammarPoint: "動名詞の受動態 (being + 過去分詞)",
      jp: "ワドルディは、みんなから子供のように扱われるのが好きではありません。",
      enBefore: "Waddle Dee doesn't like ", enAfter: " treated like a child by everyone.",
      answer: "being", choices: ["being", "to", "having", "been"],
      explanation: "「〜されること（受け身の動名詞）」を表すときは「being + 過去分詞」の形にします。", alt: ["to be"]
    },
    {
      id: "S4L5-4", stage: 4, lesson: 5, theme: "仮面ライダー",
      grammarPoint: "look forward to + 動名詞 (~ing)",
      jp: "私たちは、次のエピソードで新しいフォームを見るのを楽しみにしています。",
      enBefore: "We are looking forward to ", enAfter: " the new form in the next episode.",
      answer: "seeing", choices: ["seeing", "see", "saw", "seen"],
      explanation: "look forward to ~ の to は前置詞なので、後ろには動詞の原形ではなく必ず動名詞（seeing）が来ます。"
    },
    {
      id: "S4L5-5", stage: 4, lesson: 5, theme: "JOJO",
      grammarPoint: "There is no ~ing（〜することはできない）",
      jp: "次にどのスタンド使いが現れるか、予測することはできません。",
      enBefore: "There is no ", enAfter: " which Stand user will appear next.",
      answer: "telling", choices: ["telling", "to tell", "tell", "told"],
      explanation: "There is no ~ing（＝ It is impossible to ~）で「〜することはできない」という慣用表現です。", alt: ["knowing", "predicting", "saying"]
    },
    {
      id: "S4L5-6", stage: 4, lesson: 5, theme: "ドラクエ",
      grammarPoint: "It is no use ~ing（〜しても無駄だ）",
      jp: "メタルスライムに普通の呪文を使っても無駄です。",
      enBefore: "It is no ", enAfter: " casting ordinary spells on a Metal Slime.",
      answer: "use", choices: ["use", "used", "using", "useful"],
      explanation: "It is no use ~ing で「〜しても無駄だ（役に立たない）」という定番の動名詞慣用表現です。", alt: ["good"]
    },

    // --- STAGE 4 Lesson 6: 分詞 ---
    {
      id: "S4L6-1", stage: 4, lesson: 6, theme: "JOJO",
      grammarPoint: "付帯状況の with + O + 過去分詞 / 現在分詞",
      jp: "承太郎は帽子を目深にかぶったまま（目を隠された状態で）静かに立っていました。",
      enBefore: "Jotaro stood quietly with his eyes ", enAfter: " by his cap.",
      answer: "hidden", choices: ["hidden", "hiding", "hide", "hid"],
      explanation: "with + O + 分詞の付帯状況で、目的語 his eyes は「隠される側（受動）」なので過去分詞 hidden を使います。", alt: ["covered"]
    },
    {
      id: "S4L6-2", stage: 4, lesson: 6, theme: "ボカロ",
      grammarPoint: "分詞構文の慣用表現 (Generally speaking = 一般的に言えば)",
      jp: "一般的に言って、アップテンポなボカロ曲はリズムゲームで人気があります。",
      enBefore: "Generally ", enAfter: ", up-tempo Vocaloid songs are popular in rhythm games.",
      answer: "speaking", choices: ["speaking", "spoken", "speak", "to speak"],
      explanation: "Generally speaking（一般的に言えば）や Strictly speaking（厳密に言えば）は独立分詞構文の決まり文句です。"
    },
    {
      id: "S4L6-3", stage: 4, lesson: 6, theme: "ドラクエ",
      grammarPoint: "独立分詞構文（主節と分詞の意味上の主語が異なる場合）",
      jp: "夜の闇が迫ってきたので、パーティーはキャンプを張ることにしました。",
      enBefore: "Night ", enAfter: " on, the party decided to set up camp.",
      answer: "coming", choices: ["coming", "came", "come", "to come"],
      explanation: "主節の主語は the party ですが、「やって来る」のは Night なので、分詞の前に意味上の主語 Night を残す独立分詞構文になります。"
    },
    {
      id: "S4L6-4", stage: 4, lesson: 6, theme: "仮面ライダー",
      grammarPoint: "Judging from ~（〜から判断すると）",
      jp: "彼の冷静な表情から判断すると、彼はすでに勝利の作戦を持っています。",
      enBefore: "", enAfter: " from his calm expression, he already has a winning strategy.",
      answer: "Judging", choices: ["Judging", "Judged", "Judge", "To judge"],
      explanation: "Judging from ~（〜から判断すると）は、話者を意味上の主語とする慣用的な分詞構文です。"
    },
    {
      id: "S4L6-5", stage: 4, lesson: 6, theme: "カービィ",
      grammarPoint: "付帯状況の with + O + 現在分詞 (~ing)",
      jp: "カービィは星が周りで輝く中、空高く飛び上がりました。",
      enBefore: "Kirby flew high into the sky with stars ", enAfter: " around him.",
      answer: "shining", choices: ["shining", "shone", "shine", "to shine"],
      explanation: "with + O + 分詞で、O（stars）が「輝いている（能動）」なので現在分詞 shining を使います。"
    },
    {
      id: "S4L6-6", stage: 4, lesson: 6, theme: "JOJO",
      grammarPoint: "完了形の分詞構文 (Having + 過去分詞)",
      jp: "すでにその街を一度訪れたことがあったので、彼は道に迷いませんでした。",
      enBefore: "", enAfter: " visited the town once before, he didn't get lost.",
      answer: "Having", choices: ["Having", "Have", "Had", "Being"],
      explanation: "主節の出来事（didn't get lost）よりも『前の時』を表す分詞構文は「Having + 過去分詞」で始めます。"
    },

    // --- STAGE 4 Lesson 7: 関係詞 ---
    {
      id: "S4L7-1", stage: 4, lesson: 7, theme: "ドラクエ",
      grammarPoint: "複合関係代名詞 whoever（〜する人は誰でも）",
      jp: "その伝説の剣を抜くことができる人は誰でも、真の王になるでしょう。",
      enBefore: "", enAfter: " can pull out that legendary sword will become the true king.",
      answer: "Whoever", choices: ["Whoever", "Whomever", "Whatever", "Whichever"],
      explanation: "「〜する人は誰でも（＝ Anyone who ~）」を表す複合関係代名詞 whoever が主語節を作っています。", alt: ["Anyone who"]
    },
    {
      id: "S4L7-2", stage: 4, lesson: 7, theme: "JOJO",
      grammarPoint: "複合関係副詞 however + 形容詞/副詞 + S + V（たとえどんなに〜でも）",
      jp: "たとえ敵の能力がどんなに複雑であっても、ジョルノは弱点を見つけ出します。",
      enBefore: "", enAfter: " complex the enemy's ability may be, Giorno finds a weakness.",
      answer: "However", choices: ["However", "Whatever", "Wherever", "Whenever"],
      explanation: "譲歩を表す however は直後に形容詞（complex）または副詞を伴って「たとえどんなに〜でも」を表します。", alt: ["No matter how"]
    },
    {
      id: "S4L7-3", stage: 4, lesson: 7, theme: "ボカロ",
      grammarPoint: "関係代名詞 what の慣用表現 (what is more = その上、さらに)",
      jp: "その曲はメロディが美しく、その上、歌詞がとても感動的です。",
      enBefore: "The song has a beautiful melody, and ", enAfter: " is more, the lyrics are very touching.",
      answer: "what", choices: ["what", "which", "that", "it"],
      explanation: "what is more（その上、さらに＝ moreover）と what is better（さらに良いことには）は重要慣用表現です。"
    },
    {
      id: "S4L7-4", stage: 4, lesson: 7, theme: "カービィ",
      grammarPoint: "複合関係副詞 wherever（〜するところはどこでも）",
      jp: "カービィがどこへ行こうとも、ワドルディたちは彼についていきます。",
      enBefore: "", enAfter: " Kirby goes, Waddle Dees follow him.",
      answer: "Wherever", choices: ["Wherever", "Whatever", "Whoever", "Whenever"],
      explanation: "「〜するところはどこへでも（＝ No matter where ~）」を表す複合関係副詞 wherever を使います。", alt: ["No matter where"]
    },
    {
      id: "S4L7-5", stage: 4, lesson: 7, theme: "仮面ライダー",
      grammarPoint: "複合関係代名詞 whatever（〜するものは何でも／たとえ何が〜でも）",
      jp: "たとえ何が起ころうとも、私たちはこの世界を守り抜きます。",
      enBefore: "", enAfter: " happens, we will protect this world to the end.",
      answer: "Whatever", choices: ["Whatever", "Whoever", "However", "Wherever"],
      explanation: "「たとえ何が〜しようとも（＝ No matter what ~）」を表す複合関係代名詞 whatever が主語になっています。", alt: ["No matter what"]
    },
    {
      id: "S4L7-6", stage: 4, lesson: 7, theme: "ドラクエ",
      grammarPoint: "what S is（現在のSの姿・人格）",
      jp: "数々の試練が、彼を現在の立派な勇者に育て上げました。",
      enBefore: "Many trials made him ", enAfter: " he is today.",
      answer: "what", choices: ["what", "who", "which", "that"],
      explanation: "what S is (today) で「現在のS（の姿・人格）」を表す頻出の what 構文です。"
    },

    // --- STAGE 4 Lesson 8: 比較 ---
    {
      id: "S4L8-1", stage: 4, lesson: 8, theme: "仮面ライダー",
      grammarPoint: "the + 比較級 + of the two（2つのうちより〜な方）",
      jp: "これら2つのフォームのうち、こちらの方がより強力です。",
      enBefore: "This form is ", enAfter: " stronger of the two.",
      answer: "the", choices: ["the", "a", "than", "most"],
      explanation: "「of the two（2つのうち）」のように2者限定で「より〜な方」と特定するときは、比較級の前に定冠詞 the をつけます。"
    },
    {
      id: "S4L8-2", stage: 4, lesson: 8, theme: "JOJO",
      grammarPoint: "not so much A as B（AというよりむしろB）",
      jp: "彼は単なるファイターというより、むしろ天才的な戦略家です。",
      enBefore: "He is not so ", enAfter: " a mere fighter as a genius strategist.",
      answer: "much", choices: ["much", "many", "more", "very"],
      explanation: "not so much A as B（＝ B rather than A）で「AというよりむしろB」を表す重要な比較構文です。"
    },
    {
      id: "S4L8-3", stage: 4, lesson: 8, theme: "ボカロ",
      grammarPoint: "否定語 + 比較級（〜ほど…なものはない＝最上級相当）",
      jp: "音楽ほど人々の心をひとつにするものはありません。",
      enBefore: "Nothing unites people's hearts ", enAfter: " than music.",
      answer: "more", choices: ["more", "most", "much", "as"],
      explanation: "「Nothing + 動詞 + 比較級 + than ~」で「〜ほど…なものはない」という最上級相当の意味を表します。"
    },
    {
      id: "S4L8-4", stage: 4, lesson: 8, theme: "ドラクエ",
      grammarPoint: "no more ~ than ...（クジラ構文：…でないのと同様に〜でない）",
      jp: "剣のない戦士は、翼のない鳥と同様に無力です。",
      enBefore: "A warrior without a sword is no ", enAfter: " powerful than a bird without wings.",
      answer: "more", choices: ["more", "less", "most", "much"],
      explanation: "no more A than B で「BがAでないのと同様にAではない（どちらも〜ない）」というクジラ構文です。"
    },
    {
      id: "S4L8-5", stage: 4, lesson: 8, theme: "カービィ",
      grammarPoint: "all the + 比較級 + for ~（〜なのでかえっていっそう…）",
      jp: "カービィは小さいからこそ、かえっていっそう愛らしいのです。",
      enBefore: "Kirby is ", enAfter: " the cuter for being small.",
      answer: "all", choices: ["all", "both", "very", "so"],
      explanation: "all the + 比較級 + for [because] ~ で「〜なのでかえっていっそう…」という慣用表現になります。"
    },
    {
      id: "S4L8-6", stage: 4, lesson: 8, theme: "仮面ライダー",
      grammarPoint: "know better than to ~（〜するほど愚かではない）",
      jp: "彼は準備なしに敵の本拠地へ飛び込むほど愚かではありません。",
      enBefore: "He knows ", enAfter: " than to rush into the enemy's headquarters without preparation.",
      answer: "better", choices: ["better", "best", "more", "well"],
      explanation: "know better than to + 動詞の原形で「〜しないだけの分別がある（〜するほど愚かではない）」という意味です。"
    },

    // --- STAGE 4 Lesson 9: 仮定法 ---
    {
      id: "S4L9-1", stage: 4, lesson: 9, theme: "ドラクエ",
      grammarPoint: "混合仮定法 (If + S + had + 過去分詞, S + would + 原形 now)",
      jp: "もし私たちが昨日あの橋を渡っていなければ、今ごろ魔王城に着いているのに。",
      enBefore: "If we hadn't crossed that bridge yesterday, we ", enAfter: " at the Demon Lord's castle now.",
      answer: "would be", choices: ["would be", "would have been", "will be", "were"],
      explanation: "条件は過去（yesterday）ですが、帰結節に now があるため「今ごろ〜なのに」を表す「would + 原形（would be）」を使います。"
    },
    {
      id: "S4L9-2", stage: 4, lesson: 9, theme: "JOJO",
      grammarPoint: "if の省略による倒置 (Had + S + 過去分詞 / Were + S ~)",
      jp: "もしあなたの助けがなかったら、私たちはその戦いに生き残れなかったでしょう。",
      enBefore: "", enAfter: " it not been for your help, we couldn't have survived the battle.",
      answer: "Had", choices: ["Had", "If", "Were", "Should"],
      explanation: "If it had not been for ~ から if を省略すると、Had が文頭に出て「Had it not been for ~」と倒置されます。"
    },
    {
      id: "S4L9-3", stage: 4, lesson: 9, theme: "カービィ",
      grammarPoint: "Without / But for ~（もし〜がなければ・なかったら）",
      jp: "コピー能力がなければ、カービィはそんなに多くのボスを倒せなかったでしょう。",
      enBefore: "", enAfter: " his Copy Abilities, Kirby could not have defeated so many bosses.",
      answer: "Without", choices: ["Without", "Unless", "Except", "Besides"],
      explanation: "Without ~（＝ But for ~）で「もし〜がなければ／なかったら」という仮定法の意味を1語で導けます。", alt: ["But for"]
    },
    {
      id: "S4L9-4", stage: 4, lesson: 9, theme: "ボカロ",
      grammarPoint: "It is time + S + 過去形（もう〜する時間だ）",
      jp: "もう私たちが次のコンサートの練習を始める時間です。",
      enBefore: "It is high time we ", enAfter: " practicing for the next concert.",
      answer: "started", choices: ["started", "start", "will start", "have started"],
      explanation: "It is (high) time + S + 過去形で「（本来ならもうやっているはずなのに）もう〜する時間だ」という仮定法の表現です。", alt: ["began"]
    },
    {
      id: "S4L9-5", stage: 4, lesson: 9, theme: "仮面ライダー",
      grammarPoint: "Otherwise（そうでなければ＝もしそうでなかったら）",
      jp: "彼は最後の瞬間にシールドを発動しました。そうでなければ、大ダメージを受けていたでしょう。",
      enBefore: "He activated his shield at the last second; ", enAfter: ", he would have taken heavy damage.",
      answer: "otherwise", choices: ["otherwise", "therefore", "moreover", "however"],
      explanation: "otherwise は前の文を受けて「もしそうでなければ（＝ If he hadn't activated his shield）」という仮定条件を表します。"
    },
    {
      id: "S4L9-6", stage: 4, lesson: 9, theme: "JOJO",
      grammarPoint: "if 省略の倒置 (Were I ~ = If I were ~)",
      jp: "もし私があなたの立場なら、同じ決断をするでしょう。",
      enBefore: "", enAfter: " I in your shoes, I would make the same decision.",
      answer: "Were", choices: ["Were", "Was", "Am", "Had"],
      explanation: "If I were ~ から if を省略すると、Were が文頭に出て「Were I ~」の形になります。"
    },

    // --- STAGE 4 Lesson 10: 話法・倒置・同格・挿入 ---
    {
      id: "S4L10-1", stage: 4, lesson: 10, theme: "ドラクエ",
      grammarPoint: "同格の that (the fact / news / rumor + that + 完全な文)",
      jp: "勇者が帰還したという知らせは、王国中の全ての人々を喜ばせました。",
      enBefore: "The news ", enAfter: " the hero had returned delighted everyone in the kingdom.",
      answer: "that", choices: ["that", "which", "what", "where"],
      explanation: "The news の具体的な内容を「〜という（知らせ）」と完全な文で説明する同格の接続詞 that です（which は不可）。"
    },
    {
      id: "S4L10-2", stage: 4, lesson: 10, theme: "仮面ライダー",
      grammarPoint: "間接話法への転換 (say to 人 → tell 人 + that + S + V)",
      jp: "彼は私に、次の日に秘密基地へ行くつもりだと言いました。（※間接話法）",
      enBefore: "He told me that he ", enAfter: " go to the secret base the next day.",
      answer: "would", choices: ["would", "will", "shall", "can"],
      explanation: "直接話法の He said to me, \"I will go ... tomorrow.\" を間接話法にすると、時制の一致で will は would に変わります。", alt: ["was going to"]
    },
    {
      id: "S4L10-3", stage: 4, lesson: 10, theme: "ボカロ",
      grammarPoint: "疑問文の間接話法 (ask + 人 + if/whether + S + V)",
      jp: "彼女は私に、私がそのボカロ曲を知っているかどうか尋ねました。",
      enBefore: "She asked me ", enAfter: " I knew that Vocaloid song.",
      answer: "if", choices: ["if", "that", "what", "did"],
      explanation: "疑問詞のない疑問文を間接話法に転換するときは「asked + 人 + if [whether] + S + V」の語順にします。", alt: ["whether"]
    },
    {
      id: "S4L10-4", stage: 4, lesson: 10, theme: "JOJO",
      grammarPoint: "場所を表す副詞句の文頭移動による倒置（V + S）",
      jp: "その古い屋敷の地下に、謎の石仮面が眠っていました。",
      enBefore: "Under the old mansion ", enAfter: " a mysterious stone mask.",
      answer: "lay", choices: ["lay", "did lie", "lied", "laying"],
      explanation: "場所を表す副詞句（Under the old mansion）が文頭に出ると、主語が名詞のときは「動詞 + 主語（lay a mysterious stone mask）」の語順に倒置されます。"
    },
    {
      id: "S4L10-5", stage: 4, lesson: 10, theme: "カービィ",
      grammarPoint: "節の挿入 (I think / I believe / as you know)",
      jp: "あなたが知っている通り、カービィはどんな食べ物でも吸い込めます。",
      enBefore: "Kirby, ", enAfter: " you know, can inhale any kind of food.",
      answer: "as", choices: ["as", "which", "what", "that"],
      explanation: "文の途中にコンマで挟んで「あなたが知っている通り」と挿入するときは as you know を使います。"
    },
    {
      id: "S4L10-6", stage: 4, lesson: 10, theme: "ドラクエ",
      grammarPoint: "命令文の間接話法 (tell / order + 人 + to + 動詞の原形)",
      jp: "隊長は兵士たちに、決して持ち場を離れないよう命じました。",
      enBefore: "The captain ordered the soldiers ", enAfter: " leave their posts.",
      answer: "never to", choices: ["never to", "to never", "don't to", "not"],
      explanation: "命令文を間接話法にするときは「tell / order + 人 + (not / never) to + 動詞の原形」の形にします。", alt: ["not to"]
    }
  ],

  // ---------------------------------------------------------------------
  // 横断攻略ガイド（ルイーダの酒場・トラサルディー・プププランド研究所・鳴海探偵事務所）
  // ---------------------------------------------------------------------
  crossGuide: {
    buttonIcon: "🧭",
    buttonLabel: "横断攻略ガイド（酒場・食堂まとめ）",
    heading: "🧭 単元横断攻略ガイド（時制・助動詞・準動詞・関係詞の全体マップ）",
    footerNote: "💡 単元ごとの縦の知識を「横の比較」でつなげると長文や英作文で迷わなくなります",
    // タブ（施設）の並び・色・ワープ演出。{stage} {lesson} {title} は自動で置き換わる
    tabs: [
      { key: "tavern",    name: "🍺 ルイーダの酒場",       sub: "時制のタイムライン",   color: "amber",
        effect: { icon: "✨", title: "ルーラ発動！", sub: "STAGE {stage} Lesson {lesson}（{title}）へワープした！" } },
      { key: "trattoria", name: "🍝 トラサルディー",       sub: "助動詞＆仮定法レシピ", color: "purple",
        effect: { icon: "🍽️", title: "オーダー承りました！グラッツェ！", sub: "特選メニュー「STAGE {stage} Lesson {lesson}（{title}）」が運ばれてきた！" } },
      { key: "pupupu",    name: "⭐ プププランド研究所", sub: "不定詞・動名詞・分詞", color: "pink",
        effect: { icon: "🌟", title: "ワープスター発進！", sub: "STAGE {stage} Lesson {lesson}（{title}）へ到着！" } },
      { key: "detective", name: "🏍️ 鳴海探偵事務所",     sub: "関係詞・同格の捜査網", color: "sky",
        effect: { icon: "🌀", title: "オーロラカーテン通過！", sub: "STAGE {stage} Lesson {lesson}（{title}）の現場へ到着！" } }
    ],
    // 「ステージ番号-レッスン番号」→ 要点カードから開くガイドのタブ
    lessonLinks: {
      "1-3": { tab: "tavern", label: "🍺 ルイーダの酒場で「現在形 vs 進行形 vs 過去形」を比較" },
      "1-4": { tab: "tavern", label: "🍺 ルイーダの酒場で「現在形 vs 進行形 vs 過去形」を比較" },
      "1-7": { tab: "tavern", label: "🍺 ルイーダの酒場で「時制のタイムライン」を比較" },
      "1-8": { tab: "tavern", label: "🍺 ルイーダの酒場で「過去形と現在完了の違い」を比較" },
      "1-9": { tab: "tavern", label: "🍺 ルイーダの酒場で「時制のタイムライン」を比較" },
      "1-10": { tab: "trattoria", label: "🍝 トラサルディーで「助動詞の確信度と役割」を比較" },
      "2-2": { tab: "trattoria", label: "🍝 トラサルディーで「助動詞の確信度と役割」を比較" },
      "2-4": { tab: "pupupu", label: "⭐ プププランド研究所で「不定詞・動名詞・分詞」を比較" },
      "2-5": { tab: "pupupu", label: "⭐ プププランド研究所で「to不定詞 vs 動名詞」を比較" },
      "2-7": { tab: "tavern", label: "🍺 ルイーダの酒場で「過去形・現在完了・過去完了」を比較" },
      "2-9": { tab: "pupupu", label: "⭐ プププランド研究所で「現在分詞 vs 過去分詞」を比較" },
      "2-10": { tab: "detective", label: "🏍️ 鳴海探偵事務所で「関係代名詞 vs 関係副詞」を比較" },
      "2-11": { tab: "pupupu", label: "⭐ プププランド研究所で「準動詞の使い分け」を比較" },
      "2-12": { tab: "trattoria", label: "🍝 トラサルディーで「仮定法と直説法の違い」を比較" },
      "3-1": { tab: "tavern", label: "🍺 ルイーダの酒場で「時制の全6パターン」を比較" },
      "3-2": { tab: "trattoria", label: "🍝 トラサルディーで「助動詞 + have + 過去分詞」を比較" },
      "3-3": { tab: "pupupu", label: "⭐ プププランド研究所で「準動詞（不定詞・分詞）」を比較" },
      "3-6": { tab: "detective", label: "🏍️ 鳴海探偵事務所で「関係代名詞(what/whose)と関係副詞」を比較" },
      "3-7": { tab: "detective", label: "🏍️ 鳴海探偵事務所で「関係代名詞 vs 関係副詞」を比較" },
      "3-9": { tab: "pupupu", label: "⭐ プププランド研究所で「分詞・分詞構文」を比較" },
      "3-11": { tab: "trattoria", label: "🍝 トラサルディーで「仮定法過去・過去完了・混合」を比較" },
      "4-1": { tab: "tavern", label: "🍺 ルイーダの酒場で「未来完了・過去完了・時制全体」を比較" },
      "4-2": { tab: "trattoria", label: "🍝 トラサルディーで「助動詞・提案のshould」を比較" },
      "4-3": { tab: "pupupu", label: "⭐ プププランド研究所で「準動詞の応用表現」を比較" },
      "4-4": { tab: "pupupu", label: "⭐ プププランド研究所で「準動詞の応用表現」を比較" },
      "4-5": { tab: "pupupu", label: "⭐ プププランド研究所で「完了動名詞・受動動名詞」を比較" },
      "4-6": { tab: "pupupu", label: "⭐ プププランド研究所で「独立分詞構文・付帯状況with」を比較" },
      "4-7": { tab: "detective", label: "🏍️ 鳴海探偵事務所で「関係詞・複合関係詞」を比較" },
      "4-9": { tab: "trattoria", label: "🍝 トラサルディーで「混合仮定法・if省略倒置」を比較" },
      "4-10": { tab: "detective", label: "🏍️ 鳴海探偵事務所で「関係代名詞that vs 同格のthat」を比較" }
    },
    // タブごとの比較カード
    data: {
      tavern: {
        title: "🍺 ルイーダの酒場：時制のタイムライン（全6種のカメラ視点比較）",
        intro: "日本語だと全部「〜する／〜した」になりがちですが、英語は『時間軸のどこにカメラを置いているか』だけで形が1つに決まります！同じ「戦う（fight）」で比較してみよう。",
        cards: [
          {
            badge: "S1 L3-4", name: "現在形 (fights)", camera: "📷 普段のキャラ設定・習慣",
            rule: "「今やっている」ではなく、昨日も今日も明日も変わらない『普段の習慣・事実』を表す。",
            example: "The hero fights monsters every day. （勇者は毎日モンスターと戦う。）",
            links: [
              { stage: 1, lesson: 4, text: "S1 L4: 一般動詞(3単現)", travel: "✨ S1 L4 へルーラ！" }
            ]
          },
          {
            badge: "S1 L7", name: "現在進行形 (is fighting)", camera: "📷 今まさに戦闘中！（ライブ中継）",
            rule: "今この瞬間、動作の真っ最中であることを切り取る。be動詞＋ingで臨場感を出す。",
            example: "The hero is fighting a dragon right now! （勇者は今まさにドラゴンと戦っている！）",
            links: [
              { stage: 1, lesson: 7, text: "S1 L7: 現在進行形", travel: "✨ S1 L7 へルーラ！" }
            ]
          },
          {
            badge: "S1 L8-9", name: "過去形 (fought)", camera: "📷 過去の1点（今とは切り離された昔）",
            rule: "yesterday / ago など「過去の特定の時点」に起きた出来事。今の状態とは無関係。",
            example: "The hero fought a dragon yesterday. （勇者は昨日ドラゴンと戦った。）",
            links: [
              { stage: 1, lesson: 8, text: "S1 L8: 一般動詞の過去形", travel: "✨ S1 L8 へルーラ！" }
            ]
          },
          {
            badge: "S2 L7", name: "現在完了 (has fought)", camera: "📷 過去 ➔ 今（矢印のつながり）",
            rule: "過去にしたことが『今も続いている／今に影響している（完了・経験・継続）』。yesterdayとは絶対に使えない！",
            example: "The hero has fought for peace since last year. （勇者は昨年からずっと平和のために戦い続けている。）",
            links: [
              { stage: 2, lesson: 7, text: "S2 L7: 現在完了", travel: "✨ S2 L7 へルーラ！" }
            ]
          },
          {
            badge: "S3 L1", name: "過去完了 (had fought)", camera: "📷 大過去 ➔ 過去（過去よりさらに前）",
            rule: "過去の2つの出来事のうち『さらに前に終わっていた方』を表すタイムマシン時制。",
            example: "When we arrived, the hero had already defeated the boss. （私たちが着いたとき、勇者はすでにボスを倒していた。）",
            links: [
              { stage: 3, lesson: 1, text: "S3 L1: 過去完了", travel: "✨ S3 L1 へルーラ！" }
            ]
          },
          {
            badge: "S4 L1", name: "未来完了 (will have fought)", camera: "📷 今 ➔ 未来の期限（〜する頃には完了）",
            rule: "by the time ~（〜する頃までには）などの未来の基準点までに終わっている予定を表す。",
            example: "By tomorrow morning, we will have reached the castle. （明日の朝までには、私たちは城に着いているだろう。）",
            links: [
              { stage: 4, lesson: 1, text: "S4 L1: 未来完了", travel: "✨ S4 L1 へルーラ！" }
            ]
          }
        ]
      },
      trattoria: {
        title: "🍝 トラサルディー：助動詞＆仮定法のレシピ（確信度とタラレバの配合）",
        intro: "トニオさんの料理のように、事実そのものではなく『話し手の気持ち（確信度・後悔・妄想）』をブレンドする文法まとめです。",
        cards: [
          {
            badge: "S1 L10 / S3 L2", name: "推量の確信度グラデーション", camera: "🍽️ 確信度 99% ➔ 50% ➔ 0%",
            rule: "must（〜に違いない 99%）＞ may（〜かもしれない 50%）＞ can't（〜なはずがない 0%）。否定推量は mustn't ではなく can't！",
            example: "He can't be an enemy! （彼が敵であるはずがない！）",
            links: [
              { stage: 1, lesson: 10, text: "S1 L10: 助動詞基礎", travel: "🍽️ S1 L10 をオーダー！" },
              { stage: 3, lesson: 2, text: "S3 L2: 助動詞発展", travel: "🍽️ S3 L2 をオーダー！" }
            ]
          },
          {
            badge: "S3 L2", name: "過去の推量・後悔 (助動詞 + have + 過去分詞)", camera: "🍽️ 過去へのタイムスリップ料理",
            rule: "must have p.p.（〜したに違いない）／ can't have p.p.（〜したはずがない）／ should have p.p.（〜すべきだったのに！）",
            example: "Jotaro must have noticed the trap. （承太郎はその罠に気づいていたに違いない。）",
            links: [
              { stage: 3, lesson: 2, text: "S3 L2: 助動詞完了", travel: "🍽️ S3 L2 をオーダー！" }
            ]
          },
          {
            badge: "S2 L12", name: "仮定法過去（現在の妄想・タラレバ）", camera: "🍽️ 今の現実と逆なら『過去形』にズラす",
            rule: "If + S + 過去形(were), S + would(could) + 原形。「もし今〜なら、…なのに」と現実との距離を過去形で表す。",
            example: "If I were a Stand user, I could see it. （もし私がスタンド使いなら、それが見えるのに。）",
            links: [
              { stage: 2, lesson: 12, text: "S2 L12: 仮定法基礎", travel: "🍽️ S2 L12 をオーダー！" }
            ]
          },
          {
            badge: "S3 L11 / S4 L9", name: "仮定法過去完了 ＆ 混合仮定法", camera: "🍽️ あの時〜していたら（過去完了）",
            rule: "過去のタラレバは『If S + had p.p., S + would have p.p.』。後半に now がある混合仮定法だけ後半が『would + 原形』になる！",
            example: "If we hadn't won then, we wouldn't be here now. （もしあの時勝っていなければ、今ここにはいないだろう。）",
            links: [
              { stage: 3, lesson: 11, text: "S3 L11: 仮定法過去完了", travel: "🍽️ S3 L11 をオーダー！" },
              { stage: 4, lesson: 9, text: "S4 L9: 混合仮定法", travel: "🍽️ S4 L9 をオーダー！" }
            ]
          }
        ]
      },
      pupupu: {
        title: "⭐ プププランド研究所：準動詞3兄弟（不定詞・動名詞・分詞）の見分け方",
        intro: "カービィのコピー能力のように、動詞が形を変えて『名詞・形容詞・副詞』に変身する3兄弟の使い分けルールです。",
        cards: [
          {
            badge: "S2 L4-5", name: "to不定詞 vs 動名詞（目的語の奪い合い）", camera: "⭐ 未来志向の to ／ 過去・反復の ~ing",
            rule: "want / hope / decide（これから〜したい）は to不定詞。enjoy / finish / stop / 前置詞の後ろ（すでにやっていること）は ~ing！",
            example: "He decided to fight, and enjoyed training. （彼は戦うことを決心し、訓練することを楽しんだ。）",
            links: [
              { stage: 2, lesson: 4, text: "S2 L4: 不定詞3用法", travel: "🌟 S2 L4 へワープスター！" },
              { stage: 2, lesson: 5, text: "S2 L5: 動名詞", travel: "🌟 S2 L5 へワープスター！" }
            ]
          },
          {
            badge: "S2 L9 / S3 L9", name: "現在分詞 (~ing) vs 過去分詞 (p.p.)", camera: "⭐ 能動（〜している）vs 受動（〜された）",
            rule: "修飾する名詞との関係で決まる！『〜している人』なら ~ing、『〜されたモノ』なら過去分詞。1語なら前、2語以上なら後ろに置く。",
            example: "the boy wearing a hat / the sword found in a cave （帽子をかぶっている少年／洞窟で見つかった剣）",
            links: [
              { stage: 2, lesson: 9, text: "S2 L9: 分詞の後置修飾", travel: "🌟 S2 L9 へワープスター！" }
            ]
          },
          {
            badge: "S3 L9 / S4 L6", name: "分詞構文（接続詞＋主語のカット技）", camera: "⭐ 主節の主語が『する側』か『される側』か",
            rule: "文頭の ~ing / 過去分詞は、主節の主語とイコール関係！主語がする側なら ~ing、される側なら過去分詞（否定は Not ~ing）。",
            example: "Surrounded by enemies, Kirby used a Warp Star. （敵に囲まれて、カービィはワープスターを使った。）",
            links: [
              { stage: 3, lesson: 9, text: "S3 L9: 分詞構文", travel: "🌟 S3 L9 へワープスター！" },
              { stage: 4, lesson: 6, text: "S4 L6: 独立分詞構文", travel: "🌟 S4 L6 へワープスター！" }
            ]
          },
          {
            badge: "S4 L5-6", name: "完了形・受動態の準動詞 ＆ 付帯状況 with", camera: "⭐ 時間差は having p.p. ／ 情景描写は with O 分詞",
            rule: "主節より前の出来事を表すなら『to have p.p. / having p.p.』。また『with + O + ~ing(能動)/p.p.(受動)』で〜しながら・〜された状態で。",
            example: "with his arms folded （腕を組んだまま：腕は組まれる側なので過去分詞！）",
            links: [
              { stage: 4, lesson: 5, text: "S4 L5: 完了・受動動名詞", travel: "🌟 S4 L5 へワープスター！" },
              { stage: 4, lesson: 6, text: "S4 L6: 付帯状況のwith", travel: "🌟 S4 L6 へワープスター！" }
            ]
          }
        ]
      },
      detective: {
        title: "🏍️ 鳴海探偵事務所：関係詞＆同格の捜査ボード（後ろの文が完全か不完全か？）",
        intro: "関係代名詞・関係副詞・同格の that で迷ったら、空所の『後ろの文』を捜査しよう！パーツが欠けていれば関係代名詞、揃っていれば関係副詞か同格です。",
        cards: [
          {
            badge: "S2 L10 / S3 L6", name: "関係代名詞 (who / which / that / whose / what)", camera: "🔍 後ろは『主語 or 目的語が欠けた不完全な文』",
            rule: "先行詞が後ろの文の主語・目的語の穴に入る。what は先行詞を飲み込んだ『〜すること（もの）』、whose は『〜の（所有）』。",
            example: "the sword which [ ] defeats the boss （[主語]が欠けている ➔ 関係代名詞！）",
            links: [
              { stage: 2, lesson: 10, text: "S2 L10: 関係代名詞基礎", travel: "🌀 S2 L10 へオーロラカーテン！" },
              { stage: 3, lesson: 6, text: "S3 L6: whose / what", travel: "🌀 S3 L6 へオーロラカーテン！" }
            ]
          },
          {
            badge: "S3 L7", name: "関係副詞 (where / when / why / how)", camera: "🔍 後ろは『主語も目的語も揃った完全な文』",
            rule: "前置詞＋関係代名詞（in which 等）が1語になったもの。場所なら where、時なら when。the way と how は同時に並べない！",
            example: "the village where the hero was born （後ろが完全な文 ➔ 関係副詞 where！）",
            links: [
              { stage: 3, lesson: 7, text: "S3 L7: 関係副詞", travel: "🌀 S3 L7 へオーロラカーテン！" }
            ]
          },
          {
            badge: "S4 L10", name: "関係代名詞 that vs 同格の that", camera: "🔍 the fact / news that + 完全な文",
            rule: "the fact / news / rumor の後ろに『完全な文』が続いて「〜という事実（知らせ）」と内容を説明するなら同格の that（which は不可）！",
            example: "the fact that he is a Kamen Rider （彼が仮面ライダーであるという事実 ➔ 完全な文なので同格！）",
            links: [
              { stage: 4, lesson: 10, text: "S4 L10: 同格・話法・倒置", travel: "🌀 S4 L10 へオーロラカーテン！" }
            ]
          },
          {
            badge: "S4 L7", name: "複合関係詞 (whoever / whatever / however)", camera: "🔍 〜する人は誰でも ／ たとえどんなに〜でも",
            rule: "whoever（〜する人は誰でも）、whatever（〜するものは何でも／たとえ何が〜でも）、however + 形容詞/副詞 + S + V（たとえどんなに〜でも）。",
            example: "However strong the enemy may be, we won't lose. （たとえ敵がどんなに強くても、私たちは負けない。）",
            links: [
              { stage: 4, lesson: 7, text: "S4 L7: 複合関係詞", travel: "🌀 S4 L7 へオーロラカーテン！" }
            ]
          }
        ]
      }
    }
  },

  // ---------------------------------------------------------------------
  // ミニ英単語辞書（英文中のこの単語に点線＋意味ツールチップが付く）
  // ---------------------------------------------------------------------
  vocab: {
    "invincible": "無敵の",
    "ally": "味方・同盟者",
    "allies": "仲間たち・味方",
    "tavern": "酒場",
    "medicinal": "薬用の",
    "herb": "薬草",
    "herbs": "薬草",
    "inhale": "吸い込む",
    "merchant": "商人",
    "spellbook": "呪文の書",
    "cursed": "呪われた",
    "ambition": "野心・大望",
    "treasure": "宝物",
    "chests": "箱（宝箱）",
    "chest": "箱（宝箱）",
    "previous": "前の・以前の",
    "diva": "歌姫",
    "gadgets": "道具・ガジェット",
    "forged": "鍛えられた",
    "blacksmith": "鍛冶屋",
    "mysterious": "不思議な・謎めいた",
    "temple": "神殿",
    "valuable": "貴重な・価値のある",
    "beginner": "初心者",
    "escaped": "逃げた・脱出した",
    "coincidence": "偶然の一致",
    "provocation": "挑発",
    "deserves": "〜に値する",
    "craftsmen": "職人たち",
    "injured": "傷ついた",
    "captured": "捕らえられた",
    "approached": "近づいた",
    "summoned": "召喚した",
    "genius": "天才",
    "physicist": "物理学者",
    "sealed": "封印した",
    "harbor": "港",
    "sailed": "出航した",
    "announced": "発表された",
    "recover": "取り戻す",
    "excited": "興奮した",
    "surrounded": "囲まれて",
    "fierce": "激しい",
    "achieve": "達成する・手に入れる",
    "predicted": "予測した",
    "boils": "沸騰する",
    "villagers": "村人たち",
    "insisted": "主張した",
    "board": "乗る（搭乗する）",
    "ruined": "荒廃した・滅びた",
    "decode": "解読する",
    "instantly": "瞬時に",
    "companion": "仲間",
    "broadcasting": "放送すること",
    "lyrics": "歌詞",
    "misused": "悪用される",
    "regretted": "後悔した",
    "ordinary": "普通の・並の",
    "strategy": "戦略・作戦",
    "strategist": "戦略家",
    "trials": "試練",
    "precious": "貴重な・大切な",
    "preparation": "準備",
    "headquarters": "本拠地・司令部",
    "delighted": "喜ばせた"
  }
};
