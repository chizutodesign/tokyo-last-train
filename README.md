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

その他の路線は `public/data.js` を手で更新します。

| 状態（2026年12月時点） | 路線 |
| --- | --- |
| スクリプトで照合済み | JR全線、都営全線、日暮里・舎人ライナー、千代田線 |
| 公式時刻表で発車時刻を確認済み | 小田急（2026年3月16日改正）、京急（2026年10月版）、りんかい線（2026年3月14日改正） |
| **未確認（2026年3月14日の改正前のデータ）** | 千代田線以外の東京メトロ、京王、東急、西武、東武、京成、相鉄、つくばエクスプレス、ゆりかもめ、東京モノレール、横浜市営地下鉄、みなとみらい線 |

全路線を更新したら、`public/index.html` のお知らせ（`schedule-dialog`）を外してください。

## 公開

`main` に push すると、GitHub Actions が Cloudflare Pages（`tokyo-last-train-map`）へデプロイします。
リポジトリの Secrets に `CLOUDFLARE_API_TOKEN`（Cloudflare Pages の編集権限）と `CLOUDFLARE_ACCOUNT_ID` が必要です。
