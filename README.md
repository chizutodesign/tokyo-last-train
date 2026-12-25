# 東京終電マップ

終電を「時間」で可視化するインタラクティブマップ。
https://tokyo-last-train-map.pages.dev/

## 構成

```
public/            公開されるファイル（ビルド不要）
  index.html       山手線・駅ごと（js/index.js, css/index.css）
  map.html         地図（js/map.js, css/map.css）
  js/nav.js        左上の切り替えメニュー（全画面共通、css/nav.css）
  js/day.js        平日・土休日の切り替えと、日付からの判定（全画面共通）
  data.js          終電データ（全画面共通）。路線ごとに平日が trains、土休日が holiday
  routes.js        地図モードの経路（scripts/build_routes.py が作成）
  icons/           路線アイコン
functions/         /station 以下のタイトルと共有用の情報（Cloudflare Pages Functions）
scripts/           データ更新用スクリプト
```

## URL

| URL | 画面 |
| --- | --- |
| `/` | 山手線 |
| `/station` | 駅ごと（駅を選ぶ） |
| `/station/shinjuku` | 駅ごと（新宿） |
| `/map` | 地図 |

- `/station` 以下のファイルはなく、`functions/station/[[id]].js` が `index.html` を、駅ごとのタイトルに差し替えて返す。
- `public/404.html` を置くと、Functions が使えないときに `/station` が開けなくなるので、置かないこと。
- 以前の `/#map`（駅ごと）と `/#station/shinjuku` は、新しいURLに置き換わる。

## 手元で表示

```bash
python3 scripts/serve.py
```

共有用のタイトルも確かめるときは、Functions も動く `npx wrangler pages dev public` を使います。

## 終電データの更新

JR東日本と都営は、公式データとの照合・更新を自動で行えます（Python 3.9以上、APIキー不要）。

```bash
python3 scripts/update_timetable.py          # 差分を表示
python3 scripts/update_timetable.py --write  # data.js を更新
```

東京メトロ、つくばエクスプレス、りんかい線、横浜市営地下鉄、ゆりかもめと、京王、東急、西武、東武、相鉄は、
[ODPT](https://ckan.odpt.org/) の時刻表JSON（取得にはAPIキーが必要）をフォルダにまとめ、`--odpt` で渡すと照合できます。
ファイル名は `Ginza-Weekday.json`・`Ginza-SaturdayHoliday.json` など、スクリプトの `ODPT_LINES` のとおりです。JSONとキーはコミットしないでください。

```bash
python3 scripts/update_timetable.py --odpt path/to/json
```

その他の路線は `public/data.js` を手で更新します。

| 状態（2026年12月時点） | 路線 |
| --- | --- |
| スクリプトで照合済み | JR全線、都営全線、日暮里・舎人ライナー、東京メトロ全線、つくばエクスプレス、りんかい線、横浜市営地下鉄、ゆりかもめ |
| スクリプトで照合済み（**チャレンジ限定データ**） | 京王新線、井の頭線、東急、西武、東武、相鉄 |
| 公式時刻表などで確認済み | 小田急（2026年3月16日改正）、京急（2026年11月21日変更）、東京モノレール、みなとみらい線（2026年3月14日改正）、京成（2026年12月24日に公式時刻表の発車時刻を確認）、京王本線（2026年8月17日改正。チャレンジ限定データ） |

- 京成本線は、公式の時刻表サイトを自動で読めないため、画面を見て確認する（土休日は2026年12月25日に、到着時刻も含めて確認）。
- 土休日は行き先が変わる路線がある（南北線は鳩ケ谷の代わりに赤羽岩淵、ブルーラインは新羽を追加）。半蔵門線の押上は、北越谷行きが最終になるため土休日は載せていない。
- 土休日の到着時刻のうち、浦和美園24:41は公式の時刻を見て確認。東急・西武は終点の1つ手前の駅の時刻、京急久里浜は北久里浜の時刻から確認。
- JRの時刻表の「◆」は特定の日だけの運転なので、スクリプトは終電に数えない。
- 祝日と年末年始（12月30日〜1月3日）は土休日として扱い、午前4時までは前の日とみなす。終夜運転などの臨時ダイヤには対応していない。
- 到着時刻は未確認のものがある（平日の南北線 鳩ケ谷・浦和美園、京成高砂・京成津田沼と、小田急、京急など）。
- 京王本線の京王八王子は、高幡不動での乗り換えを含む（新宿24:18→高幡不動24:50/24:51→25:02）。
- 目黒線の日吉着24:41は、元住吉24:39発に標準の所要2分を足した値。
- 西武の特急は特急料金が必要なため、終電に含めない。

### チャレンジ限定データの期限

京王・東急・西武・東武・相鉄の時刻は「公共交通オープンデータチャレンジ2026」の限定ライセンスのデータで確認したものです。
**利用できるのは2027年3月12日まで**なので、それまでに各社の公式時刻表で確認し直してください。元のJSONの再配布は禁止です。

## 地図モードの経路

`public/data.js` に駅・路線・行き先を足したら、経路も作り直します。
[国土数値情報「鉄道データ」](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html)（CC BY 4.0）をダウンロードして展開し、GeoJSONのあるフォルダを渡します。
新しい路線は、スクリプトの `LINES` に使う線路を書き足してください。

```bash
python3 scripts/build_routes.py path/to/N02-25_GML/UTF-8
```

- 背景地図は [OpenFreeMap](https://openfreemap.org/)（キー不要、出典表示が必須）。
- 列車の位置は、発車・到着時刻から一定の速さで計算した目安。同じ列車が複数の駅に載っている場合は1つにまとめ、途中駅の発車時刻で補正する。

## 公開

Cloudflare Pages（`tokyo-last-train-map`）のGit接続で、本番ブランチへの push が自動で公開されます。

- Build command: 空欄
- Build output directory: `public`
