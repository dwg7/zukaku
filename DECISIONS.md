# Decisions

各項目は一段落の要旨のみ。詳細な経緯・調査ログ・比較検討は各リンク先の
`adr/` 配下の個別ファイル(ADR形式)にある — この `DECISIONS.md`
はその索引であり、内容の複製ではない。

## D1: (Superseded by D2) ページ画像のヘッドレスレンダリングはMartinの静止画APIを第一候補とする

zukaku専用のMartinインスタンスを自前ホストし、その静止画APIでページ画像を書き出す
方針としたが、「新たな常設エンジンを管理する負担」「MapLibre NativeのEGLヘッドレス
レンダリングは罠が多い(kaga0の実例)」「starsが同機能で過去にハマった経緯」を踏まえ、
D2の方針に置き換えた。
→ [adr/0001](adr/0001-headless-rendering-approach.md)(調査記録として保持)

## D2: レンダリングとPDF生成はHeadless Chromium + MapLibre GL JSに統合する

zukakuはMartinを一切自前で持たず、Headless Chromium(Playwright)上でMapLibre GL JSを
動かし、stars.optgeo.orgのスタイル/タイル/スプライト/グリフを直接fetchしてページ画像を
レンダリング、そのままPDF化する。スイス連邦測地局(Swisstopo)の実運用事例に近い構成で、
レンダリングとPDF合成を1つのエンジンに統合できるほか、Field Papers由来の範囲指定UIと
同じフロントエンドを使い回せる見込みがある。stars側のCORS許可・キャッシュ特性は
実機確認済み(Cloudflareエッジで4時間キャッシュ、通常配信は安定)。
→ [adr/0002](adr/0002-headless-chromium-maplibre-gl-js.md)

## D3: `docs/` はGitHub Pages(範囲指定UI)専用、ADRは `adr/` に置く

Field Papers由来の範囲指定UIはstars.optgeo.orgを直接fetchするだけで完結する静的SPAとして
成立する見込みが高く、GitHub Pagesでホストする方針にした(ローカル開発サーバーよりCORS
まわりが安定するというユーザーの指摘も踏まえた)。GitHub Pagesの伝統的な設定
(`main`ブランチの`docs/`フォルダを公開)と、dwg7の慣例である`docs/decisions/`への
ADR配置が衝突するため、zukakuではADRを`adr/`に置くことにした(dwg7の他プロジェクトとは
異なる配置)。
→ [adr/0003](adr/0003-docs-reserved-for-github-pages.md)

## D4: terrainは常に無効化、fill-extrusionは当面「未定義」

印刷アトラスはページを物理的に貼り合わせて使う前提のため、3D表現(terrainの傾斜、
fill-extrusionの立体表示)による透視投影の歪みは、ページの継ぎ目で地物の位置・形状が
食い違う原因になる。terrainは`map.setTerrain(null)`で機械的に無効化することにした
(stars側のスタイルに`terrain`が含まれていても常に無視する)。fill-extrusionは
単純な機械的対応が難しいため、現時点では未定義とする(現行スタイル`bvmap-dark`/
`positron`はいずれも使用していない)。
→ [adr/0004](adr/0004-terrain-and-fill-extrusion-policy.md)

## D5: 範囲指定UIはField Papers本家と同じ「画面中央固定グリッド」方式を踏襲する

Field Papers本家(fp-web)の実装(`leaflet-page-composer.js`)を調査した結果、ページグリッドは
デフォルトで画面中央に固定され、ユーザーが地図をパン/ズームすることで位置合わせをする
UXだと判明した(「Pin grid to map」で地理座標固定に切り替え可能)。各ページのbboxは
グリッドセルの画面座標を地理座標に逆変換して算出する。zukakuもこの方式を踏襲する方針
(ロック機能は当面省略、用紙はA4のみ)。ページ間の重なりは許容してよい(貼り合わせ用途では
ないため)。[docs/index.html](docs/index.html)に実装済み(スタイル/都市選択、m×n・向き
切替、「Make Atlas」で各セルのbboxを`map.unproject()`で算出し`atlas-pages.json`として
ダウンロード → `atlas.js`にそのまま渡せる)。UI→レンダリングのend-to-endを実機確認済み。
Field Papers本家にならったタイトル入力機能(`docs/index.html`の`#title-input`)も
実装し、PDF左上のブランドラベルに「Zukaku: {title}」として焼き込む(入力欄自体は
別ページのため焼き込まれない)。概要ページはグリッド周りに余白(`padding: 50`)を
追加し、詳細ページはページいっぱいのまま。2026-08-31、タイトル/インデックスを図郭の
外(上マージン)に移動する再設計を実施(上18mm・左右12mm・下8mmに拡大、フォントも
縮小)。Playwright/Actions経路とPrint in Browser経路([adr/0007](adr/0007-client-side-print-mode.md))の
両方に同じ数値・同じ構造を適用し、見た目を完全に一致させた。2026-08-31、さらに
「地図の内容の上に何も置かない」という思想を徹底し、マージンを上下左右15mm均一に
再設計、スケールバーも図郭の外(下マージン)に移動、方位記号は廃止、地図の回転も
禁止した(回転すると`computePages()`のbbox算出が壊れる実バグの修正を兼ねる)。
→ [adr/0005](adr/0005-range-selection-ui-interaction-model.md)

## D6: レンダリングはGitHub Actions、起票はGitHubの「新規ファイル」URLトリック

範囲指定UI(静的ページ)はヘッドレスレンダラーを実行できない。書き込み権限つき
トークンを埋め込まずに「Make Atlas」からPRを起票する方法として、GitHubの
`/new/{branch}?filename=&value=`URL(ログイン済みユーザー向けの新規ファイル
事前入力画面)を使うことにした。リクエストは`docs/requests/*.json`、生成された
PDFは`docs/responses/*.pdf`に置く(`docs/`配下なのでGitHub Pagesから直接PDFを
開ける)。レンダリングは「既に対応するPDFがあるリクエストはスキップする」方式
(git diffに依存しない、蓄積しても性能劣化しない)。実際の`dwg7/zukaku`リポジトリで
push・PR両トリガーの動作、GitHub Pagesの配信まで実機確認済み。
→ [adr/0006](adr/0006-github-actions-render-pipeline.md)

## D7: ブラウザ内印刷モードを第三の選択肢として追加(Playwright/Actions不要)

Playwrightの`page.pdf()`はChromiumのネイティブ印刷パイプラインを外部から叩いているだけで、
CSSの`@page`は通常の`window.print()`でも同じ制御ができる、というユーザーの指摘を受けて
検討・実装した。CSSのnamed pages(`page-orientation`)による1印刷ジョブ内での向き混在は
MDN上"Limited availability"だったため、実装前にPlaywrightの`page.pdf({preferCSSPageSize:
true})`でスパイクテストし、実際に動くことを確認してから本実装に進んだ。既存の「Make
Atlas」「Download JSON only」に加える第三の選択肢として`docs/index.html`に実装
(新しいリポジトリは作らない、既存の範囲指定UI資産をそのまま流用)。GitHub Actionsの
統制された実行環境・自動化を諦める代わりに、standing serverもGitHubアカウントも不要になる。
→ [adr/0007](adr/0007-client-side-print-mode.md)

## D8: Save Paper — グリッドセルをクリックして印刷から除外する

海だけ・山だけといった「調査対象が無いページ」を印刷から省く機能。セル中央の
小さなトグルボタン(セル全体ではない、地図のドラッグパン操作と衝突しないように)
をクリックすると、そのセルが`computePages()`のレンダリング対象から外れる。
グリッド参照(A1/B2等)はグリッド上の位置から機械的に決まる設計のため、除外しても
他セルの参照を再計算する必要がない(単に欠番になる)。概要ページでは除外セルの
輪郭は残しつつ薄くグレー塗りし、ラベルだけ表示しないことで「意図的な欠番」と
分かるようにした。`scripts/render/page.html`と`docs/index.html`の両方に同じ
描画ロジックを実装(ADR 0005と同じ「両モード同一実装」方針)。実機検証済み。
→ [adr/0008](adr/0008-save-paper.md)

## D9: 概要ページのズームレベルシフト — 詳細ページと同じLODで描く

概要ページ(p.1)は広い範囲のbboxを詳細ページと同じA4フレームに収めるため、
従来は詳細ページよりずっと低ズームの(粗い)ベクトルタイルで描かれていた。
ユーザーの指摘(ブラウザの`Ctrl + -`は「同じタイルを取得しつつ表示だけ縮小する」
効果を持つ)を踏まえ、概要ページを印刷フレームの`rows`×`cols`倍大きいオフスクリーン
コンテナにステージングしてレンダリングし、そのスナップショットを通常の印刷フレーム
サイズまで縮小して埋め込む方式を実装した。物理的な印刷サイズ・縮尺は変わらず、
中に描かれる地図データの詳細さだけが詳細ページ相当まで上がる。範囲指定UIの対話的な
地図(ライブ)には適用しない(パフォーマンス低下を避けるため、ユーザー指示)。
両レンダリング経路に実装し、帯広3×3・2×3グリッドで実機検証済み(建物形状・
道路ラベルが概要ページ全域に描かれることを確認)。
→ [adr/0009](adr/0009-overview-zoom-level-shift.md)

## D10: 国土地理院「標準地図」(std)ラスタタイルをスタイル選択肢に追加

画像タイルでどこまでできるか確認したい、というユーザーの要望を受け、GSIの
「標準地図」(std、256px・z5〜18の伝統的なラスタタイル)を`bvmap-dark`/`positron`に
並ぶ3つ目のスタイルとして追加した。stars.optgeo.orgにはまだstyle.jsonが無かった
ため、zukaku側で`styles/std.json`を新規作成し、hfu/starsへPRを起票して登録して
もらった([hfu/stars#6](https://github.com/hfu/stars/pull/6))。PRの起票元は
コントリビューター(zukaku)側であるべきという、stars側からの指摘に沿って対応した。
`docs/index.html`側の変更はスタイル選択ボタン1つの追加のみ(既存の汎用クリック
ハンドラがそのまま効くため、JS分岐は増えていない)。実機検証済み——GSIタイルの
オーバーズーム時の見え方(ラベルがビットマップ拡大される)も含めて確認した。
→ [adr/0010](adr/0010-gsi-std-raster-style.md)

## D11(ADR 0009追記): 概要ページのスケールバーが乱れる不具合の暫定対応

実機(macOS Brave)報告([dwg7/zukaku#4](https://github.com/dwg7/zukaku/issues/4))を
受け、ADR 0009の`renderScale`オフスクリーンステージのCSS配置を、極端な負の
オフセット(`left:-99999px`等)から`position:fixed; opacity:0;
pointer-events:none;`という一般的な「原点付近だが不可視」の手法に変更した。
色収差(RGBフリンジ)のピクセル解析から、実ブラウザの印刷パイプライン
(Playwrightの`page.pdf()`とは別コードパス)特有の合成問題と推測しての対応。
Playwrightでは回帰(レイアウト崩れ)がないことのみ確認済みで、実際に直っているかは
ユーザーの実機再確認待ち。
→ [adr/0009](adr/0009-overview-zoom-level-shift.md)の追記セクション参照

## D12(ADR 0007追記): Windows Edge/Chromeの印刷レイアウト崩れをプラットフォーム別CSS戦略で回避

実機報告([dwg7/zukaku#2](https://github.com/dwg7/zukaku/issues/2))により、
macOS Braveでは良好だがWindows Edge/Chromeでは印刷レイアウトが崩れることが
判明。調査の結果、Windowsの印刷は「Microsoft Print to PDF」等のOSプリンタ
ドライバ層を経由し、そこがCSSの`@page`単位でのportrait/landscape切り替え
(ADR 0007の核心設計)を誤動作させる既知の問題があると判明した。「macOS Brave
の正常動作を壊さない」という制約があったため、名前付きページ混在を一律で
やめるのではなく、**`navigator.userAgentData.platform`によるプラットフォーム
判定で2つのCSS戦略を切り替える**方式にした: 非Windowsではこれまで通り
(`strategy-mixed`、各ページが自分の`@page`を持つ)、Windowsでは単一の物理
`@page`を宣言し、少数派の向きのページだけ中身を`transform:rotate(90deg)`で
回転させる(`strategy-rotate`)。Playwrightで両戦略をUser-Agent偽装により検証し、
Mac側は生成PDFのページサイズ・見た目が完全に不変(回帰なし)、Windows側は
全ページが単一の物理サイズになることを確認した。実際にWindows上で不具合が
解消するかはユーザーの実機再確認待ち。
→ [adr/0007](adr/0007-client-side-print-mode.md)の追記セクション参照

## D13: 地図の状態をdocument fragmentで表現し、URLで共有可能にする

範囲指定UIで選んだ状態(地図の位置・ズーム、行列数、向き、タイトル、
スタイル、Save Paperで除外したセル)をURLのコピペで再現できるようにした
([dwg7/zukaku#3](https://github.com/dwg7/zukaku/issues/3))。MapLibre GL JSの
`hash: "map"`オプション(自分が担当する`map=...`キー以外のhashエントリには
一切手を出さない設計)を使い、地図自身の位置・ズームはMapLibreに任せつつ、
`m`・`n`・`o`・`style`・`title`・`excluded`というzukaku独自のフィールドを
同じ`location.hash`に同居させる(`readHashParams`/`writeHashParams`/
`syncHashFromState`/`restoreStateFromHash`)。Playwrightで往復テスト
(状態を作る→hashを取得→そのURLに再アクセス→状態が完全に復元されることを確認)
を実施済み。
→ [adr/0011](adr/0011-shareable-state-via-document-fragment.md)

## D14(ADR 0005追記): 概要ページのインデックスラベルを拡大・白背景化

実機報告([dwg7/zukaku#5](https://github.com/dwg7/zukaku/issues/5))により、
概要ページ(p.1)のグリッド参照ラベル(A1、A2、...)が「Zukaku」「概要」の
見出しに比べて小さすぎることが判明。原因はADR 0009のズームレベルシフト
——ラベルはオフスクリーンの巨大キャンバス内にMapLibreのsymbolレイヤーとして
描かれる地図コンテンツの一部なので、地図本体と一緒に`1/renderScale`倍だけ
縮小されてしまっていた(見出しは`#header`側の別スケールのプレーンテキストで
影響を受けない)。対応: ラベルの`text-size`に`renderScale`を打ち消す係数を
掛けて縮小分を補正し、あわせて背景を「白塗り」にする手段を`text-halo-width`
(SDFバッファの上限でクリップされ背景らしく見えない)から`icon-image`+
`icon-text-fit: "both"`(単色画像を文字のバウンディングボックスへ引き伸ばす)
に変更、Field Papers同様の黒字・白背景を実現した。両レンダー経路で
Playwright検証済み。地図データや印刷パイプラインには手を入れない変更のため、
issue #4・#2と異なり実機再確認は必須としない。
→ [adr/0005](adr/0005-range-selection-ui-interaction-model.md)の追記セクション参照

## D15(ADR 0007追記): rows=1のような偏ったグリッドで概要ページだけ回転してしまう問題を修正

Windows Edge実機報告([dwg7/zukaku#6](https://github.com/dwg7/zukaku/issues/6))で、
`rows=1`(1行×N列)のようなグリッドだと概要ページだけ用紙を横向きにしないと
読めない形で印刷されることが判明。原因はバグではなく、D12で入れた
`strategy-rotate`が設計通り動いた結果——概要ページの向きはグリッド全体の
アスペクト比から独立に自動選択される(用紙を無駄にしない最適化、ADR 0005)ため、
向きの偏ったグリッドでは概要ページだけ詳細ページ全員と向きが食い違い、
strategy-rotateの「少数派を回転」ロジックが毎回発動していた。回転自体は
PDFとして正しくても、1枚だけ用紙を回して読む体験は「印刷が乱れた」と
感じられる。対応: strategy-rotateが選ばれる場合に限り、概要ページの向きを
グリッド最適アスペクト比ではなく詳細ページと同じ`state.orientation`に固定し、
そもそも回転が発生しないようにした。strategy-mixed(非Windows)は無変更。
Playwrightで(帯広1行×2列、Windows偽装UA/既定UA)検証済みだが、実機再確認は必要。
→ [adr/0007](adr/0007-client-side-print-mode.md)の追記セクション参照

## D16(ADR 0009追記): 正方形でないグリッドで概要ページのアスペクト比が崩れる不具合を修正

実機報告([dwg7/zukaku#7](https://github.com/dwg7/zukaku/issues/7))により、
行数≠列数のグリッド(例: 2行×3列)で概要ページの地図が縦横比の崩れた状態で
表示されることが判明。原因は、ズームレベルシフト(D6/ADR 0009)のオフスクリーン
ステージが幅を`cols`倍・高さを`rows`倍と軸ごとに別々の係数で拡大しており、
このキャンバスのアスペクト比は`cols===rows`のときしか表示先の固定A4ボックスと
一致しないため。スナップショットを`object-fit: fill`(縦横比無視で箱を埋める)で
はめ込んでいたことで、このズレが地図コンテンツの引き伸ばしとして現れていた。
issue #6の修正とは独立に、ADR 0009導入時点(2026-08-31)から存在した不具合
(たまたま検証グリッドが正方形だったため表面化していなかった)。対応:
`object-fit: contain`に変更し、アスペクト比のズレがあっても地図コンテンツは
常に正しい縦横比で描画され、はみ出す分は余白として吸収されるようにした
(`renderScale`自体は変更なし)。両レンダリング経路でPlaywright検証済み。
→ [adr/0009](adr/0009-overview-zoom-level-shift.md)の追記セクション参照

## D17: 「Print in Browser」を`@dwg7/maplibre-gl-atlas`ライブラリの消費に切り替える(D15を上書き)

[dwg7/zukaku#8](https://github.com/dwg7/zukaku/issues/8)、[maplibre-gl-atlas](https://github.com/dwg7/maplibre-gl-atlas)
のPR 1(ライブラリ抽出)完了を受け、`docs/index.html`の`preparePrintPages()`・
印刷用CSS・オフスクリーンスナップショットを`AtlasControl`の呼び出しに
置き換えた。`computePages()`(bbox算出・Save Paper、Share/JSON/Actions向け)
は無変更のまま残し、その返り値を`AtlasSheet[]`へ変換する`computeSheets()`
(Print専用の新規アダプタ)を追加する形にした——`scripts/render/atlas.js`
(PR 3で移行予定)が読む`docs/requests/*.json`のスキーマに一切影響しないため。

**副次的な決定として、概要ページの向きを常に`state.orientation`に一致させる
よう変更した**(Print経由の描画にのみ適用、`computePages()`自体の返り値は
無変更)。これはmaplibre-gl-atlas側でこの挙動をhfuさんが選んだ決定
(同リポジトリDECISIONS.md D11)をzukaku本体にも適用したもので、**D15
(issue #6、Windows専用の概要ページ向き固定という回避策)を実質的に不要にする**
——概要ページが最初から全ページと同じ向きになるため、D15が対処していた
「少数派として回転される」場面自体が起きなくなる。D15の本文は撤回・書き換え
せず経緯として残す(D3→D5と同じ方針)。
→ [adr/0012](adr/0012-consume-maplibre-gl-atlas-library.md)

## D18: `scripts/render/`を`AtlasControl.prepare()`に切り替え(ADR 0013採用・実装)

hfuさんの承認を得て、提案段階だったADR 0013を実装した。`scripts/render/lib.js`の
`renderPage()`(1ページ=1つのPlaywright `BrowserContext`+個別`page.pdf()`を
`pdf-lib`で結合)を`renderAtlas()`(1つの`BrowserContext`で全シートを
1ページに構築し`page.pdf()`を1回だけ呼ぶ)に置き換え、`atlas.js`・
`render.js`の両方をこれに統合、`pdf-lib`を依存から削除した。
新規`scripts/render/atlas-page.html`が旧`page.html`を置き換える。

実装過程で2件の実バグを発見・修正した:

1. **Playwrightの`page.pdf()`は`preferCSSPageSize: true`を明示しない限り
   `@page`ルールを無視しLetter判にフォールバックする**——ADR 0013が
   「要検証」としていた前提(`page.pdf()`は`window.print()`と同じ
   Chromium印刷パイプラインを通るはず)は正しかったが、オプトインが
   必要だった。`renderAtlas()`に追加して解消。
2. **単一のlandscapeシート、または印刷対象の最後のシートがlandscapeの
   場合に、内容の無い2ページ目が生成される**——Chromiumのprint-to-PDF
   固有の丸め込みで、`page:`が割り当てられた要素の高さがその物理ページの
   宣言高さと厳密に一致すると、ごくわずかに次ページへ内容が漏れる
   (実測で0.1mm不足では再現、1mm不足で解消)。これは`docs/index.html`
   経由の「Print in Browser」(D17)にも当てはまる一般的な不具合
   ——D17の実機検証がportraitでしか行われておらず見逃されていた。
   maplibre-gl-atlas本体の`src/strategy.ts`を修正(landscapeページの
   高さを`calc(<w>mm - 1mm)`に)し、両経路で修正を確認した。

`docs/requests/*.json`のスキーマ・`.github/workflows/atlas.yml`の呼び出し
方(`node scripts/render/atlas.js --pages ... --out ...`)はいずれも無変更。
→ [adr/0013](adr/0013-playwright-pipeline-atlascontrol-migration.md)

## D19: bvmapの印刷を深いズームのタイルで描く(詳細ブースト)、`bvmap-dark`を`bvmap-starlight`に置き換える

現地調査で「bvmapの印刷は建物が乏しく物足りない」との指摘。原因はデータ側で、
bvmapのタイルは縮尺帯ごとに作られており(z11–13は20万分の1帯)、**建物は
z14以上のタイルにしか存在しない**。ページがz12前後になる印刷では建物が出ない。
`renderScale`(ADR 0009、コンテナをk倍にして縮小)を詳細ページにも自動で
付け、z14の帯のタイルを取って描く(k=2^ceil(14−z0)、上限4)。**文字補正は
しない**(注記の字高は約1mm、実測で許容と判断)。対象はbvmap系のみで、
概要ページは従来どおり。あわせて、ピッカーの`bvmap-dark`を、レイヤー構成が
同一の`bvmap-starlight`に置き換えた(共有URLの`style=bvmap-dark`は読み替え)。
実装は`docs/index.html`の`computePages()`だけで、リクエストJSONのスキーマ・
`scripts/render/`・ライブラリはいずれも無変更。なお、当初「キャンバス上限
4096pxで解像度が落ちる」と見込んでライブラリで上限を上げる案を試したが、
実測の取り違えによる誤りで、上限は変更していない(経緯はADR本文に記録)。
→ [adr/0014](adr/0014-bvmap-detail-boost.md)

## D20: 印刷面の黒枠(neatline)を廃止、概要・詳細ページのスケールバーの潰れを修正

詳細ブースト(D19)の公開後、hfuさんがサイトの印刷結果を見て2件を指摘。
(1)黒枠は、地図が枠を埋めきらないとき(`object-fit: contain`で空白の帯が
出る概要ページ)にその空白を縁取ってしまい質が低く見える → 両経路で
`neatline: false`(ライブラリには既定`true`のオプションを追加)。
(2)`renderScale`したシートのスケールバーは、`maxWidth`固定のままの
補正でk=4だと約20pxに潰れ、ラベルがはみ出す(**詳細ブーストの副作用で、
詳細ページも潰れるようになっていた**) → `maxWidth`を`100 × k`にして縮小後を
50〜100pxに収めた。付随して、`atlas-page.html`が`maplibre-gl.css`を
読み込んでおらず、Actions生成PDFのスケールバーに罫線が無かった
(ADR 0013の移行時の漏れ)ことも見つけて修正した。
→ [adr/0015](adr/0015-print-ui-neatline-and-scale-bar.md)

## D21: 印刷シートにジオリファレンス用の手がかりを埋め込む(仕様確定、生成側実装済み)

2026-11-19のビエンチャンでの実地利用で、スキャンしたシートの地理参照を後から
推定するしかなく、剪断・回転の混入、B系統の配置ずれ、記録座標の基準枠(約90%)の
曖昧さが実測された。根本原因は「紙のどこが地図範囲か」がシートから読めないこと。
コード上も、地図画像は余白の内側の箱に`object-fit: contain`で縮小配置されるため、
箱と地図範囲は一致しない(ADR 0015で黒枠を外した理由と同根)。そこで、各シートの
地図範囲の外側に、ArUcoの目印(参照点=地図範囲の正確な隅と辺の中点)と、外部
サーバーなしで読めるQR(`ZK1 <アトラスID> <ページID> <W> <S> <E> <N>`、bboxは
描画から読み戻した値)と、人間が読める同じ文字列を印刷する案を、仕様書
`spec/georef-sheet.md`(ZK1)として定めた。スキャンバックのうちサーバー側の
仕組みは引き続き対象外。QRの形式・目印の形状・版数・アトラスID・地図範囲の
合わせ方・余白不足時の扱いは、2026-12-13にhfuさんがすべて推奨案で承認。あわせて、スケールバーが地図に対して約17%
長い疑い(コードからの計算、未実測)を記録した。

同日、生成側を実装した。目印と地図範囲の間に1セルの白を空け、参照点を1セル外挿した点に
定め直した(暗い地図で目印が地図と溶け合うのを避けるため、hfuさん承認、版数はZK1のまま)。
スケールバーの約17%の過大は、`object-fit: contain`の縮小率を掛けていなかったためと確認し、
maplibre-gl-atlas側で全ページについて直した(実PDFでの確認は未実施)。ZK1の文字列・
アトラスID・ページIDは`docs/zk1.js`に置き、ブラウザ内印刷とPlaywrightの両経路で共有する。
読み取り側は D22 で実装。
→ [adr/0016](adr/0016-georeference-cues-on-sheets.md)

## D22: 読み取り側の参考実装を `reader/` に Python + OpenCV で置く

仕様 ZK1 の 6 節(読み取り側)を、このリポジトリの `reader/` に Python の CLI
`zk1read` として実装した。依存は `opencv-python-headless`(ArUco・QR の検出と
画像の補正)と `numpy` だけで、GDAL は必須にしない。出力は仕様 6 節の JSON 報告と、
地図範囲に合わせて補正した PNG と EPSG:3857 の world file(地図範囲の中では
紙の位置がメルカトル座標に線形なので厳密)。要確認のシートは `review/` に分ける。
試験は、maplibre-gl-atlas の印刷と同じ規則で描いた合成シートを変形して行い、
位置誤差は対角線の約 0.02%(基準 0.1%)。置き場所・言語・出力は 2026-12-14 に
hfuさんが承認。実際の印刷とスキャンでの確認は未実施。
→ [adr/0017](adr/0017-scan-reader.md)

## D23: `bvmap-koicha-starlight` を追加のスタイル選択肢にする(詳細ブーストの目標は据え置き)

2026-11-08に藤村さんの依頼で4つ目のスタイルとして追加した。当初「`bvmap-starlight`の色変種・北海道のみ」と
説明したが、2026-12-14の検証で、別のタイルセット(stars の`bvmap-koicha`、MLT、bvmapのz+1の内容を
zで見せる)であり、2026-11-27から全国版だと分かった。建物の密度は高いが、道路が白抜きの輪郭線で
幹線の区別がつきにくく、町丁目の注記が大きく多い。追加オプションのまま既定にはせず、詳細ブーストの
目標ズームはz14のまま(z13にすると住宅地の建物が減るため見送り)。
→ [adr/0018](adr/0018-bvmap-koicha-starlight-option.md)
