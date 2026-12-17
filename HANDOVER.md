# Handover

zukakuの現在の状態。次にこれを引き継ぐ人(人間でもAIでも)向け。

## 2026-12-17: 全体の整合チェック、bvmap-koicha-starlight の検証

- `bvmap-koicha-starlight`(2026-11-08追加)は`bvmap-starlight`の色変種ではなく、別のタイルセット
  (stars の`bvmap-koicha`、MLT、bvmapのz+1の内容をzで見せる)で、2026-11-27から全国版。
  詳細ブーストの目標ズームはz14のまま([ADR 0018](adr/0018-bvmap-koicha-starlight-option.md)、D23)。
  **未解決**: koichaは道路が白抜きの輪郭線で幹線の区別がつきにくく、町丁目の注記が大きく多い
  (ブーストなしのz15以上で目立つ)。直すなら`dwg7/bvmap-koicha`のスタイル側。紙での読みやすさは未確認。
- 全体を確認した結果: 公開サイトは`main`と一致、stars の5スタイルは200、旧`bvmap-dark`のリクエストも描画可、
  Playwright(1.62.1)とmaplibre-gl(6.6.0)の版は一致、`npm test`は7件、`reader`のテストは97件が通る。
  koicha・std・positronを混ぜた5ページ(縦横混在)を`atlas.js`でPDFにし、`zk1read`で読み戻して
  5ページとも読めた(残差は最大0.003%)。
- **直したバグ**: `zk1read`のJSON報告の`image_to_epsg3857`が小数10桁に丸められ、約1.5 mの誤差が出ていた
  (補正画像とworld fileは無関係)。丸めをやめた。
- **未確認のまま**: (1) 実際に印刷してスキャンしたシートの読み取り、(2) ZK1導入後のGitHub Actions上での描画
  (手元の同じコードでは通る)、(3) `docs/vendor/`がmaplibre-gl-atlas最新ソースのビルドと一致するか
  (オフラインで依存を取得できず照合できなかった。ライブラリ付属のデモ側は古く、georefなし)。
- 追跡されていない`AGENTS.md`は、更新前の`CLAUDE.md`の写しで内容が古い(koichaの記述など)。
- ユーザーガイド[GUIDE.md](GUIDE.md)と、実紙での確認手順[FIELD-TEST.md](FIELD-TEST.md)を追加した。
  実紙の確認(FIELD-TEST.md)の結果が出たら、GUIDE.mdの「状態」の注記を外し、上の「未確認」を更新する。

## 2026-12-14: ジオリファレンス用の手がかり(読み取り側)

- [reader/](reader/) に読み取り側の参考実装 `zk1read`(Python + OpenCV)を置いた
  ([ADR 0017](adr/0017-scan-reader.md))。使い方は [reader/README.md](reader/README.md)。
- 試験は `cd reader && pytest`(合成シート、97 件)。合成シートは maplibre-gl-atlas の
  印刷と同じ規則で描く。atlas 側で目印の配置やビット表を変えたら `reader/tests/synth.py` も直すこと。
- **未確認**: 実際に印刷してスキャンしたシートでの読み取り。

## 2026-12-13: ジオリファレンス用の手がかり(生成側)

- 仕様 [spec/georef-sheet.md](spec/georef-sheet.md)(ZK1)と [ADR 0016](adr/0016-georeference-cues-on-sheets.md) に沿って、
  各シートの地図範囲の外側に ArUco の目印 8 個(地図と 1 セル離す)、QR、人間が読める
  ZK1 文字列、方位記号、隣接シート名を印刷するようにした。ヘッダにアトラス ID を付けた。
- 描画は vendored の maplibre-gl-atlas(`georef` オプション、ブランチ `georef-cues`)。
  再ビルドしたら `dist/maplibre-gl-atlas.js(.map)` を `docs/vendor/` に写すこと。
  QR 符号器 `uqr` を同梱したため、vendor のファイルは約 23KB から約 52KB になった。
- ZK1 の文字列・アトラス ID・ページ ID・隣接ページは [docs/zk1.js](docs/zk1.js)(依存なし)。
  `docs/index.html` と `scripts/render/atlas-page.html` の両方がこれを使う。
  試験は `npm test`(`node --test tests/*.test.mjs`)。
- スケールバーが約 17% 長かった問題をライブラリ側で直した(全ページ)。
- **未確認**: 実際の PDF での目視と、目印が地図の角に正しく乗っているかの実測。
  作業した環境では Chromium を取得できず、`npm run atlas` を実行できなかった。
- 読み取り側は 2026-12-14 に実装(上の節)。

## 現状(2026-09-10時点) — MVPは実際にデプロイ・動作確認済み、印刷パイプラインの外部ライブラリ化が完了

調査・設計から実装、そして**実際のGitHub上へのデプロイ・動作確認まで完了**。
ADR 0001〜0006 の経緯は [DECISIONS.md](DECISIONS.md) を参照。2026-09-10、
zukakuの印刷パイプラインを[dwg7/maplibre-gl-atlas](https://github.com/dwg7/maplibre-gl-atlas)
という汎用ライブラリへ切り出す3PR計画([dwg7/zukaku#8](https://github.com/dwg7/zukaku/issues/8))を
**PR 1〜3すべて完了**——`docs/index.html`([ADR 0012](adr/0012-consume-maplibre-gl-atlas-library.md))・
`scripts/render/`([ADR 0013](adr/0013-playwright-pipeline-atlascontrol-migration.md))
の両方がこのライブラリの消費に切り替わった。この過程で、単一landscapeシート
(または最後のシートがlandscape)を含むアトラスが不要な空白ページ付きで
出力される実バグをmaplibre-gl-atlas本体に発見・修正した(下の該当節参照)。
詳細・残タスクは下の該当節と「次にやること」参照。

- スコープ・技術方針は [CLAUDE.md](CLAUDE.md) 参照。zukaku自身はMartin等のタイル
  サーバーを持たず、stars.optgeo.orgのデータをHeadless Chromium(Playwright)+
  MapLibre GL JS v6で直接レンダリングしてPDF化する([ADR 0002](adr/0002-headless-chromium-maplibre-gl-js.md))。
- 用紙はA4のみ(portrait/landscape切替必須)、当面10ページ程度の規模、選択可能スタイルは
  `bvmap-starlight`(日本国内専用・ベクタ、旧`bvmap-dark`を2026-10-03に置き換え、[ADR 0014](adr/0014-bvmap-detail-boost.md))/
  `bvmap-koicha-starlight`(別タイルセットで建物が濃い、2026-11-27から全国版、[ADR 0018](adr/0018-bvmap-koicha-starlight-option.md))/
  `positron`(グローバル・ベクタ)/`std`(日本国内専用・ラスタ、[ADR 0010](adr/0010-gsi-std-raster-style.md))の4つ。
  terrainは常に無効化、fill-extrusion・globe投影は使わない
  ([ADR 0004](adr/0004-terrain-and-fill-extrusion-policy.md))。

### レンダリングパイプライン([scripts/render/](scripts/render/)、[Dockerfile](Dockerfile))

- bbox→camera変換(MapLibre GL JSの`bounds`/`fitBoundsOptions`)・Docker実行、
  実機検証済み。詳細は[ADR 0002](adr/0002-headless-chromium-maplibre-gl-js.md)参照。
  **2026-09-10、ページ結合方式を刷新**([ADR 0013](adr/0013-playwright-pipeline-atlascontrol-migration.md)、
  下の該当節参照): 旧来の「1ページ=1つの独立したPlaywright `BrowserContext`+
  個別`page.pdf()`を`pdf-lib`で結合」から、`@dwg7/maplibre-gl-atlas`の
  `AtlasControl.prepare()`で全シートを1つのページに構築し、`page.pdf()`を
  1回だけ呼ぶ方式に置き換えた。`pdf-lib`は依存から削除済み。
- **重要な落とし穴**: Playwrightの`page.pdf()`は生きたWebGLキャンバスを含められない。
  `canvas.toDataURL()`で画像化し`<img>`に差し替える必要がある
  ([scripts/render/atlas-page.html](scripts/render/atlas-page.html)——
  この処理自体は`AtlasControl`内部が担う)。
- maplibre-gl v6はESM専用。`<script type="module">`+`import { Map } from ".../maplibre-gl.mjs"`。

### 範囲指定UI([docs/index.html](docs/index.html)) — 公開中: https://dwg7.github.io/zukaku/

- Field Papers本家(`leaflet-page-composer.js`)を調査したインタラクションモデル
  (画面中央固定グリッド+地図パン)を実装([ADR 0005](adr/0005-range-selection-ui-interaction-model.md))。
- レイアウト: 左上=スタイル選択、右上=都市プリセット、上部中央=行列+/-と向き切替、
  左下=「Make Atlas」(GitHubの新規ファイルURLを開いてPR起票を促す)・
  「Download JSON only」(ローカル/Docker向け)。
- 概要ページ(A1/A2/B1/B2形式のグリッド参照)、15mm印刷マージン+スケールバー+
  「Zukaku」ワードマークまで実装済み(図郭線は[ADR 0015](adr/0015-print-ui-neatline-and-scale-bar.md)で廃止、
  方位記号は[ADR 0016](adr/0016-georeference-cues-on-sheets.md)で再び印刷)。都市名は印刷面から削除済み(パン後に
  ズレるため、ADR 0005)。
- `bvmap-starlight`(旧`bvmap-dark`)は日本国内専用(ビエンチャンで空白になることを実機確認、CLAUDE.md 3節)。
- **実ブラウザでの目視確認はユーザー自身が実施済み**(ビエンチャン・positron・2×2で
  実際にMake Atlasから本物のPRを起票し、Actionsが正しくレンダリングした)。
- **「Print in Browser」(ブラウザ内印刷モード)を追加**([ADR 0007](adr/0007-client-side-print-mode.md))。
  Playwright/GitHub Actionsを一切使わず、`window.print()`+CSS named pages
  (`@page`のportrait/landscape混在)だけでPDF化する第三の選択肢。同じ
  `computePages()`を再利用し、印刷面の装飾もPlaywright版と同等。実機検証済み。
  ユーザーからの評価を受け、ボタンを「Print」(青・主要)/「Share」(白・副次、
  Make Atlas改め)/「JSON」(白・副次、Download JSON only改め)に整理し、
  それぞれツールチップを追加(2026-08-31)。
- **印刷面のレイアウトを再設計**([ADR 0005](adr/0005-range-selection-ui-interaction-model.md))。
  タイトル/インデックスを図郭の外(上マージン)に移動、さらに上下左右すべて15mm
  均一マージンにして、スケールバーも図郭の外(下マージン)へ移動。方位記号は廃止し、
  地図の回転も禁止(回転すると概要ページのbbox算出が壊れる実バグの修正を兼ねる)。
  Playwright/Actions経路(当時の`scripts/render/page.html`、現在は`atlas-page.html`)とPrint in Browser経路
  (`docs/index.html`)の両方に同一のレイアウトを適用済み(2026-08-31)。
- **Save Paper機能を追加**([ADR 0008](adr/0008-save-paper.md))。グリッドの各セル
  中央のトグルボタンをクリックすると、そのセルを印刷対象から除外できる(海だけ・
  山だけといった「調査対象が無いページ」を省くため)。グリッド参照は位置から機械的に
  決まる設計のため、除外しても他セルの再番号付けは不要(単に欠番になる)。概要ページ
  では除外セルの輪郭を残しつつ薄くグレー塗りし、ラベルだけ非表示にする。両レンダリング
  経路に同一ロジックを実装し、実機検証済み(2026-08-31)。
- **概要ページのズームレベルシフトを実装**([ADR 0009](adr/0009-overview-zoom-level-shift.md))。
  概要ページを印刷フレームの`rows`×`cols`倍大きいオフスクリーンコンテナで
  レンダリングしてから通常サイズへ縮小することで、詳細ページと同じLOD(建物形状・
  道路ラベルなど)のベクトルタイルデータで描かれるようにした。印刷物の物理サイズ・
  縮尺は変わらない。範囲指定UIの対話的なライブ地図には適用しない(パフォーマンス
  維持のため、ユーザー指示)。両レンダリング経路(帯広3×3・2×3グリッド)で
  実機検証済み(2026-08-31)。
- **国土地理院「標準地図」(std)ラスタタイルをスタイル選択肢に追加**
  ([ADR 0010](adr/0010-gsi-std-raster-style.md))。`bvmap-dark`/`positron`に並ぶ
  3つ目のスタイル。stars.optgeo.orgにまだstyle.jsonが無かったため、zukaku側で
  `styles/std.json`を新規作成しhfu/starsにPRを起票([hfu/stars#6](https://github.com/hfu/stars/pull/6)、
  マージ・Martin再起動・本番反映済み)。`docs/index.html`側の変更はスタイル選択
  ボタン1つの追加のみ。実機検証済み(2026-08-31)。
- **実機報告2件への対応**(2026-08-31、[dwg7/zukaku](https://github.com/dwg7/zukaku/issues)の
  open issue分析・計画に基づく)。いずれもPlaywrightでは再現できない、実ブラウザの
  印刷パイプライン特有の挙動が疑われたため暫定対応はPlaywrightでの回帰確認のみで
  出していたが、**2026-09-01にユーザーが実機(macOS Brave / Windows Edge・Chrome)で
  再確認し、いずれも解消していることを確認済み**:
  - [issue #4](https://github.com/dwg7/zukaku/issues/4)(概要ページのスケールバーの乱れ):
    ADR 0009のオフスクリーンステージのCSS配置を、極端な負のオフセットから
    `opacity:0`+`pointer-events:none`の一般的な手法に変更。
    [ADR 0009追記](adr/0009-overview-zoom-level-shift.md#追記2026-08-31-概要ページのスケールバーが乱れる不具合と暫定対応)参照。
  - [issue #2](https://github.com/dwg7/zukaku/issues/2)(Windows Edge/Chromeでの
    印刷レイアウト崩れ): プラットフォーム判定(`navigator.userAgentData.platform`)で
    印刷CSS戦略を切り替え。非Windowsは従来通り(名前付きページ混在、macOS Brave
    での動作は完全不変)、Windowsのみ単一`@page`+`transform:rotate(90deg)`方式に
    切り替えてOS印刷ドライバの向き切替バグを回避。
    [ADR 0007追記](adr/0007-client-side-print-mode.md#追記2026-08-31-windows-edgechromeでの印刷レイアウト崩れと対応)参照。
- **地図の状態をURLで共有可能に**([ADR 0011](adr/0011-shareable-state-via-document-fragment.md)、
  [issue #3](https://github.com/dwg7/zukaku/issues/3))。MapLibreの`hash:"map"`
  (地図の位置・ズーム)に、zukaku独自のフィールド(行列数・向き・スタイル・
  タイトル・Save Paperの除外セル)を同じ`location.hash`に同居させる形で追加。
  Playwrightで往復テスト(状態作成→hash取得→再アクセスで復元)を実施し、
  すべてのフィールドが正しく復元されることを確認済み。
- **概要ページのインデックスラベルを拡大・白背景化**([ADR 0005追記](adr/0005-range-selection-ui-interaction-model.md#インデックスラベルの拡大白背景化2026-09-01)、
  [issue #5](https://github.com/dwg7/zukaku/issues/5))。ズームレベルシフト
  (ADR 0009)により地図コンテンツと一緒に縮小されてしまっていたグリッド参照
  ラベル(A1、A2、...)の`text-size`を`renderScale`で補正し、`Zukaku`/`概要`の
  見出しと同程度の大きさに。背景も`text-halo-width`(クリップされ背景らしく
  見えない)から`icon-image`+`icon-text-fit`による単色白背景に変更し、
  Field Papers同様の黒字・白背景を実現。両レンダリング経路でPlaywright検証済み
  (印刷パイプラインには手を入れない変更のため実機再確認は不要と判断)。
- **`rows=1`のような偏ったグリッドで概要ページだけ回転してしまう問題を修正**
  ([ADR 0007追記](adr/0007-client-side-print-mode.md#追記2026-09-01-rows1のような偏ったグリッドでの印刷が乱れる報告)、
  [issue #6](https://github.com/dwg7/zukaku/issues/6))。issue #2で入れた
  `strategy-rotate`(Windows)は、詳細ページ全員と向きが食い違う概要ページを
  自動的に90°回転させて単一の物理向きに収める——`rows=1`のような向きの偏った
  グリッドでは概要ページの最適向きが詳細ページと常に食い違うため、この回転が
  常態化し、「その1枚だけ用紙を横向きにしないと読めない」状態になっていた
  (バグではなく設計通りの動作だったが、体験として「印刷が乱れた」と感じられた)。
  strategy-rotateが選ばれる場合に限り、概要ページの向きをグリッドの最適
  アスペクト比ではなく詳細ページと同じ向きに固定し、そもそも回転が発生しない
  ようにした。strategy-mixed(非Windows)は無変更。**2026-09-03、Windows Edge
  実機で解消を確認済み**(issueクローズ済み)。
- **正方形でないグリッドで概要ページのアスペクト比が崩れる不具合を修正**
  ([ADR 0009追記](adr/0009-overview-zoom-level-shift.md#追記2026-09-03-正方形でないグリッドで概要ページのアスペクト比が崩れる不具合と修正)、
  [issue #7](https://github.com/dwg7/zukaku/issues/7))。ズームレベルシフトの
  オフスクリーンステージは幅を`cols`倍・高さを`rows`倍と軸ごとに別々の係数で
  拡大するため、そのキャンバスのアスペクト比は`cols===rows`のときしか表示先の
  固定A4ボックスと一致しない。`object-fit: fill`ではこのズレがそのまま地図の
  引き伸ばしとして出ていた——issue #6とは独立に、ADR 0009導入時点から存在した
  不具合。`object-fit: contain`に変更し、ズレがあっても地図コンテンツは常に
  正しい縦横比で描画され、はみ出す分は余白として吸収されるようにした。両
  レンダリング経路でPlaywright検証済み(CSSレイアウトの一般的な修正であり、
  issue #2/#4/#6と異なり特定OS・ブラウザの印刷ドライバに依存する話ではないため、
  実機再確認は必須ではないと判断)。

### GitHub Actionsパイプライン([.github/workflows/atlas.yml](.github/workflows/atlas.yml)) — 実際に動作確認済み

[ADR 0006](adr/0006-github-actions-render-pipeline.md)参照。`docs/requests/*.json`
(リクエスト)と`docs/responses/*.pdf`(生成結果、GitHub Pagesから直接開ける)を
ペアで管理。実際に`dwg7/zukaku`でpush・PR・マージまで実機検証し、以下の不具合を
発見・修正済み:

- `tj-actions/changed-files`がcontainerジョブ+pushイベントで失敗 → 「既に
  responseがあるリクエストはスキップ」方式に置き換え(冪等・蓄積耐性あり)。
- containerジョブのデフォルトシェルが`sh`(`shopt`が無い) → `shell: bash`明示。
- containerジョブの`safe.directory`問題 → `git config --global --add safe.directory`。
- `.gitignore`の`*.pdf`が`docs/responses/`もブロック → 例外パターンを追加。
- 同時実行のrace(2つのリクエストが近接してmainにpushされると`git push`が競合)
  → `concurrency`グループで直列化 + push直前に`git pull --rebase`。

### `docs/index.html`の「Print in Browser」を`@dwg7/maplibre-gl-atlas`の消費に切り替え(2026-09-10)

[dwg7/zukaku#8](https://github.com/dwg7/zukaku/issues/8)の3PR計画のうち、
PR 1([dwg7/maplibre-gl-atlas](https://github.com/dwg7/maplibre-gl-atlas)
本体の構築)に続くPR 2を実施。詳細は[ADR 0012](adr/0012-consume-maplibre-gl-atlas-library.md)・
[DECISIONS.md D17](DECISIONS.md)参照。

- `preparePrintPages()`・印刷用CSS(`@page`混在戦略・ヘッダー/フッター帯)・
  `viewportPxFor()`・`isLikelyWindows()`をすべて削除し、`AtlasControl`
  (`showButton:false`、確認ダイアログなしで`atlasControl.print()`を直接呼ぶ)
  に置き換えた。`addOverviewGridLayers()`は`AtlasSheet.decorate`フックとして
  そのまま残した(ロジック無変更)。
- **`computePages()`(bbox算出・Save Paper、Share/JSON/Actions向け)は完全に
  無変更のまま維持**。新規`computeSheets()`がその返り値を`AtlasSheet[]`へ
  変換する薄いアダプタとして「Print」ボタン専用に追加された——
  `scripts/render/atlas.js`(PR 3で移行予定、まだ未着手)が読む
  `docs/requests/*.json`のスキーマには一切影響しない。
- **概要ページの向きを、Print経由の描画に限り常に`state.orientation`に
  一致させるよう変更**(`computePages()`自身のアスペクト比自動選択は
  Share/JSON向けに無変更のまま)。これによりD15(issue #6、Windows専用の
  概要ページ向き固定という回避策)が実質的に不要になった——概要ページが
  最初から全ページと同じ向きになるため、`strategy-rotate`の「少数派を
  回転」ロジックがそもそも発動する場面が無くなる。
- npm未公開のため、`docs/vendor/maplibre-gl-atlas.js`(+`.js.map`)に
  ビルド成果物を手動配置する暫定措置(maplibre-gl-atlas自身のデモと同じ
  パターン)。npm公開後はunpkg importに切り替え予定。

**実機検証(Claude Browserプレビューペイン)**: `window.print`をスタブして
検証。(1) 1行×1列・positron・帯広で印刷し、概要ページに描画された
グリッド矩形+「A1」ラベル(白背景付き)を画像として確認、スケールバーの
幅も概要/詳細で異なる妥当な値(30m/91.66px、20m/69.9px)であることを確認。
(2) 1行×3列・portrait・中央セルをSave Paperで除外して印刷し、生成された
3シート(概要/A1/A3、A2は正しく欠番)が**すべて`portrait-page`**になる
ことを確認(修正前なら概要だけ`landscape-page`になっていたはずの
ケース)。(3) 同じ状態で「JSON」ボタンから`computePages()`の生データを
確認し、概要ページの`orientation`が引き続き`"landscape"`(Share/Actions向け
ロジックは無変更)であることも確認——Print経由とShare/JSON経由で異なる
向き判定が共存し、互いに影響しないことを実証した。(4) `showButton:false`
のため地図右上に空のコントロール箱が現れないことも確認。実際のユーザー
操作(印刷ダイアログの完了まで)はまだ確認していない。

### `scripts/render/`(Playwright/GitHub Actions経路)を`AtlasControl.prepare()`に切り替え(2026-09-10、PR 3完了)

hfuさんの承認を得て[ADR 0013](adr/0013-playwright-pipeline-atlascontrol-migration.md)
の設計どおり実装した——ステータスは提案中から採用・実装済みに更新済み。

- 新規[scripts/render/atlas-page.html](scripts/render/atlas-page.html)が
  `scripts/render/page.html`を置き換えた(削除済み)。対話的な地図を1つ
  ホストし(ネットワーク不要のソースなしスタイル)、`AtlasControl`
  (`showButton:false`)を追加、`docs/requests/*.json`のページ配列を
  `AtlasSheet[]`に変換して`prepare()`を1回呼ぶ。`addOverviewGridLayers()`は
  旧`page.html`と同じロジックのまま`decorate`フックとして移植。
- `lib.js`の`renderPage()`/`pdfDimsFor()`を削除し、新規`renderAtlas()`に
  置き換えた:1つの`BrowserContext`で`atlas-page.html`に1回だけナビゲート、
  `prepare()`完了を待って`page.pdf()`を1回だけ呼ぶ(`preferCSSPageSize:
  true`が必須——後述)。`viewportFor()`は`grid.js`(未使用の遺物)がまだ
  参照しているため残置。
- `atlas.js`(ページごとのループ+`pdf-lib`結合)と`render.js`
  (単ページCLI)をどちらも`renderAtlas()`呼び出しに統合。`render.js`は
  1要素配列を渡すだけの薄いラッパーになった。`pdf-lib`を依存から削除
  (`package.json`)。
- **見つかった実バグ1(Playwright固有)**: `page.pdf()`は明示的な
  `width`/`height`/`format`を渡さなければCSSの`@page`ルールに従うと
  想定していたが、実際には**`preferCSSPageSize: true`を明示しない限り
  `@page`を完全に無視してLetter判(612×792pt)にフォールバックする**
  ——実測で確認するまで気づかなかった(ADR 0013の検討事項1で「要検証」と
  していた点)。`renderAtlas()`に追加して解消。
- **見つかった実バグ2(ライブラリ本体、両経路に影響)**: 修正後、単一
  シート(概要ページの無い1ページだけのアトラス)をlandscapeで印刷すると、
  内容の無い2ページ目が生成される不具合を発見。原因はChromiumの
  print-to-PDF固有の丸め込み——`page: <landscape名前付きページ>`を持つ
  要素の高さがその物理ページの宣言高さと厳密に一致すると、ごくわずかに
  次ページへ内容が漏れる(0.1mm不足では再現、1mm不足で解消することを
  二分探索で確認)。**単一シートに限らず、印刷対象の最後のシートが
  landscapeであれば常に起こりうる**——概要ページが必ず先頭に来る
  zukakuの通常のアトラスでも、`orientation`を"landscape"に選ぶだけで
  発生する一般的な不具合だった。maplibre-gl-atlas本体の
  `src/strategy.ts`を修正(landscapeページの高さを`calc(<w>mm - 1mm)`に、
  `strategy-mixed`/`strategy-rotate`両方)し、`docs/vendor/`を再ビルド・
  再配置。修正前後をPlaywrightで実測し、単一landscapeシート・
  2枚ともlandscapeのアトラス・`docs/index.html`側のPrint in Browser
  経由(1×1 landscapeグリッド)のいずれも、修正後は正しいページ数に
  なることを確認した——**この不具合はPR 2で切り替えた`docs/index.html`
  側にも(landscapeを選んだ場合)当てはまっていたが、PR 2の実機検証では
  portraitしか試しておらず見逃していた**。

**実機検証(Playwright直接実行、Claude Browserではなくnode CLIとして)**:
`node scripts/render/atlas.js --pages scripts/render/sample-atlas.json`
(3ページ、向き混在)・実際の本番リクエストJSON(`docs/requests/`、
2×2グリッド+概要ページ、`renderScale`・グリッドラベル付き、5ページ)の
両方を実行し、生成PDFのページ数・向き・寸法(A4、210×297mm)をpypdf/
PyMuPDFで検証、概要ページのグリッド矩形・ラベル・スケールバーを画像として
目視確認した。単一landscapeページ・2ページ全landscapeのケースも別途検証
(上記バグ2)。`docs/index.html`の「Print in Browser」がPlaywright越しに
`window.print`をスタブして同様に検証できることも確認した(実ブラウザでの
確認は引き続き未実施)。

### bvmapの印刷を深いズームのタイルで描く(詳細ブースト)、bvmap-darkをbvmap-starlightに置き換え(2026-10-03)

現地調査で「bvmapの印刷は建物が乏しく物足りない」との指摘。詳細は
[ADR 0014](adr/0014-bvmap-detail-boost.md)・[DECISIONS.md D19](DECISIONS.md)参照。

- **原因はデータ側**: bvmapのタイルは縮尺帯ごと(z11–13は20万分の1帯、
  z14–16が2.5万分の1帯)で、建物`BldA`は**z14以上にしか存在しない**。
  z12前後のページでは建物が出ない。
- **対処**: `renderScale`(ADR 0009)を詳細ページにも自動で付け、z14帯の
  タイルを取って描く(`docs/index.html`の`detailBoost()`、
  `k = min(4, 2^ceil(14 − z0))`)。**文字補正はしない**(注記は約1mm=3pt、
  hfuさんが許容と判断)。対象は`bvmap-starlight`のみ(`BOOST_STYLES`)、
  概要ページは従来どおり。リクエストJSONのスキーマ・`scripts/render/`・
  ライブラリは無変更。
- **スタイル置き換え**: ピッカーの`bvmap-dark`→`bvmap-starlight`。共有URLの
  `style=bvmap-dark`は読み替え、既存の請求JSONの`bvmap-dark`もそのまま描画できる。
- **やってみて使えなかった近道**: ソースの`tileSize`(maplibre-gl 6.6では
  256/128でスタイル適用が止まる)。
- **当初の見込みの訂正**: キャンバス上限(4096px)で解像度が落ちると見込んだが、
  検証ハーネスの縮小後の数値を実解像度と取り違えた誤り。実パイプラインは
  縮小前の全体を埋め込むため、上限4096でも約350dpi相当あり、8192に上げると
  PDFが約3倍(8.9→24.7MB)・時間も約2.5倍になるだけ。**上限は変更していない**。

**実機検証**: ピッカーを実際に操作してリクエストJSONを生成し、`detailBoost()`が
z12.6→k=4、z13.6→k=2、z10.6→上限k=4、`positron`は対象外、旧`style=bvmap-dark`の
URLが読み替えられることを確認。帯広の1×2グリッド(`bvmap-starlight`、k=4)を
`atlas.js`で描画(約20秒、PDF 8.9MB)し、300dpi相当の5cm四方で街区・建物・注記が
鮮明であることを目視確認した。さらに実際のGitHub Actions上でも、boost済みの
請求(1×2グリッド、k=4)をpush・pull_requestの両トリガーで実行し、3ページ・
8.8MB・詳細ページ2896×4096pxの画像と、ローカルと同一の仕上がりを確認した
([PR #11](https://github.com/dwg7/zukaku/pull/11)、検証専用のためマージせず
クローズ・ブランチ削除済み)。

### 印刷面の黒枠を廃止、スケールバーの潰れを修正(2026-10-03)

詳細ブースト公開後、hfuさんがサイトで印刷結果を見て見つけたUIの2件
([ADR 0015](adr/0015-print-ui-neatline-and-scale-bar.md)・[D20](DECISIONS.md))。

- **黒枠(neatline)を廃止**: 両経路で`neatline:false`。枠を埋めきらない
  概要ページで、空白の帯を枠線が縁取って質が低く見えていたため。
- **スケールバーの潰れ**: `renderScale`したシートのバー幅の補正でk=4だと
  約20pxになりラベルがはみ出していた(概要は約29px、**ブーストで詳細ページも
  潰れるようになっていた**)。ライブラリで`maxWidth`を`100 × k`に修正。
  ブースト済み/未ブーストで同じ距離のバーが同じ幅(500 m=54.6px)になることを確認。
- **Actions経路の抜け**: `atlas-page.html`が`maplibre-gl.css`を読んでおらず、
  Actions生成PDFのスケールバーに罫線が無かった(ADR 0013の移行漏れ)。修正。
- 空白の帯そのもの(概要のアスペクト比)は今回は対象外。

## 次にやること

MVPとして把握していたタスク・実ブラウザ確認・unopengis/7への案内issue
([UNopenGIS/7#989](https://github.com/UNopenGIS/7/issues/989)、#986への回答として投稿済み)は
すべて完了。[dwg7/zukaku#8](https://github.com/dwg7/zukaku/issues/8)の
3PR計画は**PR 1・PR 2・PR 3すべて完了**——`@dwg7/maplibre-gl-atlas`への
移行そのものは完了した。残っているのは検証・公開作業のみ:

- **詳細ブースト([ADR 0014](adr/0014-bvmap-detail-boost.md))の紙での確認**:
  z12→z14(k=4)で注記は約1mm(約3pt)になる。画面上の300dpi相当では鮮明だが、
  実際に印刷して現場で読めるかはhfuさんの確認待ち。読みにくければ、スタイルの
  `text-size`等をk倍するスタイル変換(補正)を検討する(`AtlasSheet.style`に
  `StyleSpecification`を渡せるので、ライブラリ変更なしで`sheets()`内で可能。
  記号レイヤーは12枚で、大半が`let`+zoom補間の式)。また、ブラウザ内印刷
  (Print in Browser)でk=4のステージ(3176×4492 CSS px)が低スペック端末で
  重くならないかも未確認。`#page-estimate`の時間見積もりはブーストを織り込んでいない。
- `@dwg7/maplibre-gl-atlas`のnpm公開(`NPM_TOKEN`設定、`v0.1.0`タグ)後、
  `docs/index.html`・`scripts/render/atlas-page.html`のimportをunpkg経由に
  切り替え、`docs/vendor/`を削除する(現在は暫定的にビルド成果物を手動配置
  ——maplibre-gl-atlas自身のHANDOVER.md参照)。
- `docs/index.html`の「Print in Browser」(現在は`AtlasControl`経由)は
  Claude Browserプレビューでのクリックスルー検証・Playwright直接実行での
  検証まで完了だが、実際のユーザー操作(ボタンクリック→ブラウザの印刷
  ダイアログ→PDFとして保存)は未確認。ADR 0012適用前からの既知の制約
  (旧ADR 0007の記述)がそのまま引き継がれている。
- **`scripts/render/`(GitHub Actions経路)の実機試験実行、完了**
  (2026-09-10)。テスト用リクエスト([PR #10](https://github.com/dwg7/zukaku/pull/10)、
  概要+A1detail、grid/renderScale/decorate経路を含む2ページ)をpull_request
  イベント(アーティファクトのみ)とpushイベント(`docs/responses/`への
  自動コミット)の両方で実行し、成功を確認した。生成PDFはpypdf/PyMuPDFで
  ページ数・寸法(A4)・内容(グリッド・ラベル・スケールバー)を検証済み。
  PRはマージ済み、`docs/responses/atlas-pr3-verification-test.pdf`として
  GitHub Pagesから閲覧可能(`docs/requests/`は「安価だが貴重ではない」
  運用方針のため削除せず残置)。
- [ADR 0002](adr/0002-headless-chromium-maplibre-gl-js.md)の残タスク(フロントエンド
  一本化、PDFファイルサイズ最適化)。
- issue #2〜#9、すべて対応・クローズ済み。#4・#2・#6は実機確認で解消を確認済み、
  #5・#7はPlaywright検証のみで完了扱い(印刷ドライバ等プラットフォーム固有の話
  ではない一般的な修正のため実機再確認は必須としなかった)。#8(このライブラリ
  抽出自体の依頼)・#9(renderScale時のスケールバー幅バグ、PR 2/3で重複実装が
  無くなり副次的に解消)は2026-09-10にクローズ。現時点でopenなissueは無し。

## 読むべき順序

1. [README.md](README.md) — プロジェクトの概要
2. [CLAUDE.md](CLAUDE.md) — 設計思想・スコープ(最初に読む)
3. このファイル — 現在の状態・次にやること
4. [DECISIONS.md](DECISIONS.md) — 「なぜこうなっているか」の索引
5. [adr/](adr/) — 各決定の詳細記録

## 実装詳細

- `scripts/render/` — ヘッドレスPDF生成(Node.js、Playwright、
  `@dwg7/maplibre-gl-atlas`の`AtlasControl.prepare()`、ADR 0013)。
  `npm install` 後、`node scripts/render/atlas.js --pages <config.json> --out atlas.pdf`。
- `docs/` — GitHub Pagesが配信するもの全て: `index.html`(範囲指定UI、GitHub Actions
  経由の「Make Atlas」とブラウザ内完結の「Print in Browser」の両方を持つ)、
  `requests/`(リクエストJSON)、`responses/`(生成PDF)。
- `Dockerfile` — `docker build -t zukaku . && docker run --rm -v "$PWD/out:/out" zukaku --pages scripts/render/sample-atlas.json --out /out/atlas.pdf`。
- `.github/workflows/atlas.yml` — `docs/requests/*.json`のpush/PRで自動レンダリング。
