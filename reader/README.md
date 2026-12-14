# zk1read — スキャンしたシートを地理参照する

zukaku が印刷したシートのスキャン画像(または写真)から、紙に印刷された
ZK1 の手がかり(QR と ArUco の目印)を読み、画像 → 経緯度の変換を求める道具。
[spec/georef-sheet.md](../spec/georef-sheet.md) 6 節の参考実装である。
外部サーバーは使わず、手元の PC だけで動く。

- 入力: スキャン画像または写真(PNG、JPEG、TIFF など)。PDF で保存したスキャンは、
  先に画像にする(例: `pdftoppm -r 300 -png scan.pdf scan`)。
- 出力(1 枚ごと):
  - `<名前>.zk1.json` — 仕様 6 節の報告。QR の内容、使った目印と参照点、
    画像 → `(u, v)` と画像 → EPSG:3857 の 3×3 行列、各点の残差
    (地図範囲の対角線に対する比と、地上の m)、要確認かどうかとその理由。
  - `<名前>.zk1.png` — スキャンを地図範囲に合わせて補正した画像(北が上、余白なし)。
  - `<名前>.zk1.pgw`、`.prj`、`.png.aux.xml` — EPSG:3857 の world file と座標系。
    QGIS にそのままドラッグすれば正しい位置に載る。QR が読めなかったシートでは作らない。
- 要確認のシート(仕様 6 節の 7.)は `review/` に分けて書く。

## 使い方

Python 3.10 以上が必要。

```sh
python3 -m venv .venv
.venv/bin/pip install ./reader          # opencv-python-headless と numpy が入る
.venv/bin/zk1read scans/*.jpg -o out/
```

1 枚ごとに 1 行の要約が出る。

```
scans/a1.jpg: 7KQ2XMDA A1、目印 8 個、残差 最大 0.005%(0.09 m) — OK
scans/b2.jpg: QR なし、目印 8 個、残差 最大 0.004% — 要確認: QR が読めない(7 節の手作業復旧へ)
```

終了コードは、すべて自動で済めば 0、要確認が 1 枚でもあれば 3、読めないファイルが
あれば 1。主なオプション:

- `--max-residual 0.002` — 要確認にする最大残差(地図範囲の対角線に対する比、初期値 0.2%)。
- `--no-image` — JSON だけを書く。

GeoTIFF が要るときは、GDAL がある環境で変換する。

```sh
gdal_translate out/a1.zk1.png out/a1.tif -of COG
```

### Python から使う

```python
from zk1read.read import load, read_sheet
from zk1read.solve import image_to_lonlat
import numpy as np

report, code, image_to_uv = read_sheet(load("a1.jpg"))
m = np.array(report["transform"]["image_to_epsg3857"])
lon, lat = image_to_lonlat(m, 1234.5, 2345.6)  # スキャン画像上の 1 点
```

## スキャンのしかた

- 300dpi を勧める(仕様 3.3)。150dpi でも、最小寸法の手がかり(目印 5mm、QR のモジュール
  0.33mm)まで読めることを合成試験で確かめている。100dpi では小さい QR が読めないことがある。
- 「用紙に合わせて縮小」で印刷したシートでもよい。参照点は地図範囲に対する比で
  決まるので、印刷倍率に依存しない。
- 向きは問わない(横向き、逆さまでも読める)。裏返し(鏡像)は読めない。
- 写真でもよいが、シート全体が平らに写っていること。紙が曲がっていると、
  射影変換では表せない歪みが残り、残差が大きくなる。

## 仕組み(仕様 6 節との対応)

1. QR を読む(`detect.read_qr`)。そのまま読めなければ、目印から求めた変換で
   余白を正立・拡大し直して読み直す。`ZK1` 以外は「QR なし」、`ZK2` 以降は要確認。
2. ArUco `DICT_4X4_50` の ID 0〜7 を検出し、隅をサブピクセルで精密化する
   (`detect.detect_markers`)。同じ ID が複数あれば、その ID は使わず要確認にする。
3. 各目印から、1 セル外挿した参照点(地図範囲の隅と辺の中点)を求める(`detect.reference_point`)。
4. 参照点 4 点以上で射影変換(最小二乗)、3 点でアフィン変換(`solve.fit`)。
5. QR の bbox から、`(u, v)` → EPSG:3857 を掛け合わせる(`zk1.Zk1Code.uv_to_mercator`)。
6. 残差を、地図範囲の対角線に対する比と地上の m で出す(`solve.residuals`)。
7. 要確認を判定する(`solve.review`)。

地図範囲の中では紙の位置がメルカトル座標に線形に対応する(仕様 2 節)ので、
地図範囲に合わせて補正した画像は、world file(アフィン変換)だけで厳密に地理参照できる。

## 試験

```sh
.venv/bin/pip install -e './reader[test]'
cd reader && ../.venv/bin/pytest
```

試験は合成シートを使う(`tests/synth.py`)。シートは maplibre-gl-atlas の印刷と
同じ規則で描く(同じ目印のビット表、`placeMarkers` と同じ配置、同じ QR の位置、
A4 の地図範囲)。読み取り側のコードは使わない。これを回転、縦横で違う縮尺、
射影歪み、ノイズ、JPEG 圧縮を加えて「スキャン」し、仕様 6.2 節の合格基準
(地図範囲上の位置誤差が対角線の 0.1% 未満)を確かめる。合成試験での誤差は
およそ 0.02% である。実際に印刷してスキャンしたシートでの確認はまだしていない。
