# 東京終電マップ

終電を「時間」で可視化するインタラクティブマップ。
https://tokyo-last-train-map.pages.dev/

## 構成

```
public/            公開されるファイル（ビルド不要）
  index.html       花火モード・路線図モード（js/index.js, css/index.css）
  map.html         地図モード（js/map.js, css/map.css）
  data.js          終電データ（平日ダイヤ、両モード共通）
  geojson/         地図モードの路線形状
  icons/           路線アイコン
scripts/           データ更新用スクリプト
```

## 手元で表示

```bash
python3 -m http.server 8000 --directory public
```

## 終電データの更新

JR東日本と都営は、公式データとの照合・更新を自動で行えます（Python 3.9以上、APIキー不要）。

```bash
python3 scripts/update_timetable.py          # 差分を表示
python3 scripts/update_timetable.py --write  # data.js を更新
```

東京メトロは、[ODPT](https://ckan.odpt.org/) から平日の列車時刻表（`odpt:TrainTimetable`）を
`Ginza-Weekday.json` のような名前で保存し、フォルダを `--metro` で渡すと照合できます（JSONはコミット不要）。

```bash
python3 scripts/update_timetable.py --metro path/to/metro
```

その他の路線は `public/data.js` を手で更新します。

| 状態（2026年12月時点） | 路線 |
| --- | --- |
| スクリプトで照合済み | JR全線、都営全線、日暮里・舎人ライナー、東京メトロ全線（他社直通の7本は発車時刻のみ） |
| 公式時刻表で発車時刻を確認済み | 小田急（2026年3月16日改正）、京急（2026年10月版）、りんかい線（2026年3月14日改正） |
| **未確認（2026年3月14日の改正前のデータ）** | 京王、東急、西武、東武、京成、相鉄、つくばエクスプレス、ゆりかもめ、東京モノレール、横浜市営地下鉄、みなとみらい線 |

全路線を更新したら、`public/index.html` のお知らせ（`schedule-dialog`）を外してください。

## 公開

Cloudflare Pages（`tokyo-last-train-map`）のGit接続で、本番ブランチへの push が自動で公開されます。

- Build command: 空欄
- Build output directory: `public`
