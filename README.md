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

東京メトロ、つくばエクスプレス、りんかい線、横浜市営地下鉄、ゆりかもめは、
[ODPT](https://ckan.odpt.org/) の時刻表JSON（取得にはAPIキーが必要）をフォルダにまとめ、`--odpt` で渡すと照合できます。
ファイル名は `Ginza-Weekday.json` など、スクリプトの `ODPT_LINES` のとおりです。JSONとキーはコミットしないでください。

```bash
python3 scripts/update_timetable.py --odpt path/to/json
```

その他の路線は `public/data.js` を手で更新します。

| 状態（2026年12月時点） | 路線 |
| --- | --- |
| スクリプトで照合済み | JR全線、都営全線、日暮里・舎人ライナー、東京メトロ全線（他社直通の7本は発車時刻のみ）、つくばエクスプレス、りんかい線、横浜市営地下鉄、ゆりかもめ（発車時刻のみ） |
| 公式時刻表で確認済み | 小田急（2026年3月16日改正）、京急（2026年11月21日変更）、東京モノレール、みなとみらい線（2026年3月14日改正。横浜駅の時刻は隣の新高島駅から確認） |
| **未確認（2026年3月14日の改正前のデータ）** | 京王、東急、西武、東武、京成、相鉄 |

全路線を更新したら、`public/index.html` のお知らせ（`schedule-dialog`）を外してください。

## 公開

Cloudflare Pages（`tokyo-last-train-map`）のGit接続で、本番ブランチへの push が自動で公開されます。

- Build command: 空欄
- Build output directory: `public`
