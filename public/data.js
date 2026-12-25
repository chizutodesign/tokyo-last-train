const LOADED_DATA = {
  "meta": {
    "version": "1.0",
    "updated": "2026-12-25"
  },
  "stations": [
    {
      "id": "shinjuku",
      "name": "新宿",
      "type": "yamanote", 
      "pos": { "x": -270, "y": 0 },
      
      "lines": [
        {
          "name": "ＪＲ中央・総武線",
          "color": "#FFD400",
          "icon_file": "/icons/jb.svg",
          "angle": 300,
          "geojson_file": "./geojson/jr-chuosobu.geojson",
          "trains": [
            { "dest": "中野",       "dep": "24:53", "arr": "25:00", "km": 14.7 },
            { "dest": "三鷹",       "dep": "24:35", "arr": "24:57", "km": 24.1 }
          ],
          "holiday": [
            { "dest": "中野",       "dep": "24:53", "arr": "25:00", "km": 14.7 },
            { "dest": "三鷹",       "dep": "24:35", "arr": "24:57", "km": 24.1 }
          ]
        },
        {
          "name": "ＪＲ中央線",
          "color": "#FF4500",
          "icon_file": "/icons/jc.svg",
          "angle": 290,
          "geojson_file": "./geojson/jr-chuo.geojson",
          "trains": [
            { "dest": "武蔵小金井",  "dep": "24:21", "arr": "24:47", "km": 29.1 },
            { "dest": "高尾",       "dep": "24:00", "arr": "24:55", "km": 53.1 },
            { "dest": "大月",       "dep": "23:28", "arr": "24:55", "km": 87.8 }
          ],
          "holiday": [
            { "dest": "武蔵小金井",  "dep": "24:21", "arr": "24:46", "km": 29.1 },
            { "dest": "高尾",       "dep": "24:02", "arr": "24:54", "km": 53.1 },
            { "dest": "大月",       "dep": "23:25", "arr": "24:55", "km": 87.8 }
          ]
        },
        {
          "name": "東京メトロ丸ノ内線",
          "color": "#e60012",
          "icon_file": "/icons/m.svg",
          "angle": 280,
          "geojson_file": "./geojson/tokyometro-marunouchi.geojson",
          "trains": [
            { "dest": "中野坂上",  "dep": "24:22", "arr": "24:25", "km": 5.7 },
            { "dest": "荻窪",     "dep": "24:15", "arr": "24:29", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "中野坂上",  "dep": "24:22", "arr": "24:25", "km": 5.7 },
            { "dest": "荻窪",     "dep": "24:15", "arr": "24:29", "km": 0.0 }
          ]
        },
        {
          "name": "都営大江戸線",
          "color": "#b6007a",
          "icon_file": "/icons/e.svg",
          "angle": 270,
          "geojson_file": "./geojson/toei-oedo.geojson",
          "trains": [
            { "dest": "都庁前",     "dep": "24:46", "arr": "24:48", "km": 0.0 },
            { "dest": "光が丘",     "dep": "24:34", "arr": "24:59", "km": 40.7 }
          ],
          "holiday": [
            { "dest": "都庁前",     "dep": "24:46", "arr": "24:48", "km": 0.0 },
            { "dest": "光が丘",     "dep": "24:34", "arr": "24:59", "km": 40.7 }
          ]
        },
        {
          "name": "京王新線",
          "color": "#DD0077",
          "icon_file": "/icons/ko.svg",
          "angle": 260,
          "geojson_file": "./geojson/keio-main.geojson",
          "trains": [
            { "dest": "桜上水",  "dep": "24:41", "arr": "24:54" }
          ],
          "holiday": [
            { "dest": "桜上水",  "dep": "24:41", "arr": "24:54" }
          ]
        },
        {
          "name": "京王本線",
          "color": "#DD0077",
          "icon_file": "/icons/ko.svg",
          "angle": 250,
          "geojson_file": "./geojson/keio-new.geojson",
          "trains": [
            { "dest": "京王八王子",  "dep": "24:18", "arr": "25:02" }
          ],
          "holiday": [
            { "dest": "京王八王子",  "dep": "24:18", "arr": "25:02" }
          ]
        },
        {
          "name": "小田急小田原線",
          "color": "#0D82C7",
          "icon_file": "/icons/oh.svg",
          "angle": 240,
          "geojson_file": "./geojson/odakyu-odawara.geojson",
          "trains": [
            { "dest": "経堂",       "dep": "24:43", "arr": "25:00", "km": 8.0 },
            { "dest": "海老名",     "dep": "24:00", "arr": "24:55", "km": 42.5 }
          ],
          "holiday": [
            { "dest": "経堂",       "dep": "24:43", "arr": "25:00", "km": 8.0 },
            { "dest": "海老名",     "dep": "24:00", "arr": "24:55", "km": 42.5 }
          ]
        }
      ]
    },
    {
      "id": "harajuku",
      "name": "原宿",
      "type": "yamanote", 
      "pos": { "x": -260, "y": 70 },
      
      "lines": [
        {
          "name": "東京メトロ千代田線",
          "color": "#009944",
          "icon_file": "/icons/c.svg",
          "angle": 270,
          "geojson_file": "./geojson/tokyometro-chiyoda.geojson",
          "trains": [
            { "dest": "代々木上原",  "dep": "24:45", "arr": "24:48", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "代々木上原",  "dep": "24:26", "arr": "24:30", "km": 0.0 }
          ]
        }
      ]
    },
    {
      "id": "shibuya",
      "name": "渋谷",
      "type": "yamanote", 
      "pos": { "x": -230, "y": 140 },
      
      "lines": [
        {
          "name": "京王井の頭線",
          "color": "#1952B3",
          "icon_file": "/icons/in.svg",
          "angle": 300,
          "geojson_file": "./geojson/keio-inokashira.geojson",
          "trains": [
            { "dest": "富士見ヶ丘",  "dep": "24:30", "arr": "24:51", "km": 9.4 },
            { "dest": "吉祥寺",     "dep": "24:20", "arr": "24:48", "km": 12.7 }
          ],
          "holiday": [
            { "dest": "富士見ヶ丘",  "dep": "24:30", "arr": "24:51", "km": 9.4 },
            { "dest": "吉祥寺",     "dep": "24:20", "arr": "24:48", "km": 12.7 }
          ]
        },
        {
          "name": "東急田園都市線",
          "color": "#20a288",
          "icon_file": "/icons/dt.svg",
          "angle": 270,
          "geojson_file": "./geojson/tokyu-denentoshi.geojson",
          "trains": [
            { "dest": "鷺沼",       "dep": "24:25", "arr": "24:53", "km": 15.7 },
            { "dest": "中央林間",    "dep": "23:52", "arr": "24:50", "km": 31.5 }
          ],
          "holiday": [
            { "dest": "鷺沼",       "dep": "24:25", "arr": "24:53", "km": 15.7 },
            { "dest": "中央林間",    "dep": "23:55", "arr": "24:50", "km": 31.5 }
          ]
        },
        {
          "name": "東急東横線・みなとみらい線",
          "color": "#da0442",
          "icon_file": "/icons/ty.svg",
          "angle": 240,
          "geojson_file": "./geojson/tokyu-toyoko.geojson",
          "trains": [
            { "dest": "元住吉",       "dep": "24:21", "arr": "24:46", "km": 12.1 },
            { "dest": "元町・中華街",  "dep": "23:45", "arr": "24:37", "km": 28.3 }
          ],
          "holiday": [
            { "dest": "元住吉",       "dep": "24:21", "arr": "24:46", "km": 12.1 },
            { "dest": "元町・中華街",  "dep": "23:45", "arr": "24:37", "km": 28.3 }
          ]
        }
      ]
    },
    {
      "id": "ebisu",
      "name": "恵比寿",
      "type": "yamanote", 
      "pos": { "x": -190, "y": 195 },
      
      "lines": [
        {
          "name": "東京メトロ日比谷線",
          "color": "#9caeb7",
          "icon_file": "/icons/h.svg",
          "angle": 240,
          "geojson_file": "./geojson/tokyometro-hibiya.geojson",
          "trains": [
            { "dest": "中目黒",  "dep": "24:34", "arr": "24:37", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "中目黒",  "dep": "24:34", "arr": "24:37", "km": 0.0 }
          ]
        }
      ]
    },
    {
      "id": "meguro",
      "name": "目黒",
      "type": "yamanote", 
      "pos": { "x": -130, "y": 240 },
      
      "lines": [
        {
          "name": "東急目黒線",
          "color": "#009cd2",
          "icon_file": "/icons/mg.svg",
          "angle": 240,
          "geojson_file": "./geojson/tokyu-meguro.geojson",
          "trains": [
            { "dest": "奥沢",  "dep": "24:30", "arr": "24:41", "km": 5.5 },
            { "dest": "日吉",  "dep": "24:15", "arr": "24:41", "km": 11.9 }
          ],
          "holiday": [
            { "dest": "奥沢",  "dep": "24:30", "arr": "24:41", "km": 5.5 },
            { "dest": "日吉",  "dep": "24:15", "arr": "24:39", "km": 11.9 }
          ]
        }
      ]
    },
    {
      "id": "gotanda",
      "name": "五反田",
      "type": "yamanote", 
      "pos": { "x": -65, "y": 263 },
      
      "lines": [
        {
          "name": "東急池上線",
          "color": "#ee86a7",
          "icon_file": "/icons/ik.svg",
          "angle": 255,
          "geojson_file": "./geojson/tokyu-ikegami.geojson",
          "trains": [
            { "dest": "雪が谷大塚",  "dep": "24:33", "arr": "24:45", "km": 5.6 },
            { "dest": "蒲田",  "dep": "24:18", "arr": "24:43", "km": 10.9 }
          ],
          "holiday": [
            { "dest": "雪が谷大塚",  "dep": "24:33", "arr": "24:45", "km": 5.6 },
            { "dest": "蒲田",  "dep": "24:18", "arr": "24:43", "km": 10.9 }
          ]
        },
        {
          "name": "都営浅草線",
          "color": "#ec6e65",
          "icon_file": "/icons/a.svg",
          "angle": 240,
          "geojson_file": "./geojson/toei-asakusa.geojson",
          "trains": [
            { "dest": "西馬込",  "dep": "24:24", "arr": "24:32", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "西馬込",  "dep": "24:24", "arr": "24:32", "km": 0.0 }
          ]
        }
      ]
    },
    {
      "id": "osaki",
      "name": "大崎",
      "type": "yamanote", 
      "pos": { "x": 0, "y": 273 },
      
      "lines": [
        {
          "name": "ＪＲ湘南新宿ライン",
          "color": "#e21f26",
          "icon_file": "/icons/js.svg",
          "angle": 210,
          "geojson_file": "./geojson/jr-shonan-shinjuku.geojson",
          "trains": [
            { "dest": "海老名",  "dep": "23:27", "arr": "24:27", "km": 0.0 },
            { "dest": "国府津",  "dep": "23:10", "arr": "24:19", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "海老名",  "dep": "23:27", "arr": "24:25", "km": 0.0 },
            { "dest": "国府津",  "dep": "23:10", "arr": "24:19", "km": 0.0 }
          ]
        },
        {
          "name": "りんかい線",
          "color": "#89C6CB",
          "icon_file": "/icons/r.svg",
          "angle": 150,
          "geojson_file": "./geojson/rinkai.geojson",
          "trains": [
            { "dest": "東京テレポート",  "dep": "24:18", "arr": "24:29", "km": 1.4 },
            { "dest": "新木場",  "dep": "23:47", "arr": "24:06", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "東京テレポート",  "dep": "24:18", "arr": "24:29", "km": 1.4 },
            { "dest": "新木場",  "dep": "23:47", "arr": "24:06", "km": 0.0 }
          ]
        }
      ]
    },
    {
      "id": "shinagawa",
      "name": "品川",
      "type": "yamanote", 
      "pos": { "x": 65, "y": 263 },
      
      "lines": [
        {
          "name": "ＪＲ京浜東北線",
          "color": "#1DAED1",
          "icon_file": "/icons/jk.svg",
          "angle": 240,
          "geojson_file": "./geojson/jr-keihin-tohoku.geojson",
          "trains": [
            { "dest": "蒲田",  "dep": "24:46", "arr": "24:56", "km": 14.4 },
            { "dest": "大船",  "dep": "23:53", "arr": "24:56", "km": 50.9 }
          ],
          "holiday": [
            { "dest": "蒲田",  "dep": "24:46", "arr": "24:56", "km": 14.4 },
            { "dest": "大船",  "dep": "23:53", "arr": "24:57", "km": 50.9 }
          ]
        },
        {
          "name": "ＪＲ東海道線",
          "color": "#F0862B",
          "icon_file": "/icons/jt.svg",
          "angle": 210,
          "geojson_file": "./geojson/jr-tokaido.geojson",
          "trains": [
            { "dest": "平塚",  "dep": "24:04", "arr": "24:58", "km": 63.8 },
            { "dest": "小田原",  "dep": "23:48", "arr": "25:00", "km": 83.9 }
          ],
          "holiday": [
            { "dest": "平塚",  "dep": "24:04", "arr": "24:58", "km": 63.8 },
            { "dest": "小田原",  "dep": "23:48", "arr": "25:00", "km": 83.9 }
          ]
        },
        {
          "name": "ＪＲ横須賀線",
          "color": "#1069B4",
          "icon_file": "/icons/jo.svg",
          "angle": 180,
          "geojson_file": "./geojson/jr-yokosuka.geojson",
          "trains": [
            { "dest": "大船",  "dep": "23:59", "arr": "24:40", "km": 23.9 },
            { "dest": "久里浜",  "dep": "23:12", "arr": "24:32", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "大船",  "dep": "23:59", "arr": "24:40", "km": 23.9 },
            { "dest": "久里浜",  "dep": "23:12", "arr": "24:32", "km": 0.0 }
          ]
        },
        {
          "name": "京急本線",
          "color": "#33C2E4",
          "icon_file": "/icons/kk.svg",
          "angle": 150,
          "geojson_file": "./geojson/keikyu-main.geojson",
          "trains": [
            { "dest": "京急川崎",  "dep": "24:06", "arr": "24:27", "km": 11.8 },
            { "dest": "京急久里浜",  "dep": "23:32", "arr": "24:33", "km": 56.8 }
          ],
          "holiday": [
            { "dest": "京急川崎",  "dep": "24:06", "arr": "24:27", "km": 11.8 },
            { "dest": "京急久里浜",  "dep": "23:33", "arr": "24:31", "km": 56.8 }
          ]
        }
      ]
    },
    {
      "id": "hamamatsucho",
      "name": "浜松町",
      "type": "yamanote", 
      "pos": { "x": 130, "y": 240 },
      
      "lines": [
        {
          "name": "東京モノレール",
          "color": "#4054B3",
          "icon_file": "/icons/mo.svg",
          "angle": 120,
          "geojson_file": "./geojson/tokyo-monorail.geojson",
          "trains": [
            { "dest": "羽田空港第２ターミナル",  "dep": "23:59", "arr": "24:21", "km": 17.8 }
          ],
          "holiday": [
            { "dest": "羽田空港第２ターミナル",  "dep": "23:59", "arr": "24:21", "km": 17.8 }
          ]
        },
      ]
    }, 
    {
      "id": "shimbashi",
      "name": "新橋",
      "type": "yamanote", 
      "pos": { "x": 190, "y": 195 },
      
      "lines": [
        {
          "name": "ゆりかもめ",
          "color": "#1662B8",
          "icon_file": "/icons/u.svg",
          "angle": 120,
          "geojson_file": "./geojson/yurikamome.geojson",
          "trains": [
            { "dest": "有明",  "dep": "24:20", "arr": "24:44", "km": 12.0 },
            { "dest": "豊洲",  "dep": "23:50", "arr": "24:22", "km": 14.7 }
          ],
          "holiday": [
            { "dest": "有明",  "dep": "24:20", "arr": "24:44", "km": 12.0 },
            { "dest": "豊洲",  "dep": "23:50", "arr": "24:22", "km": 14.7 }
          ]
        },
      ]
    }, 
    {
      "id": "yurakucho",
      "name": "有楽町",
      "type": "yamanote", 
      "pos": { "x": 230, "y": 140 },
      
      "lines": [
        {
          "name": "東京メトロ有楽町線",
          "color": "#C1A470",
          "icon_file": "/icons/y.svg",
          "angle": 120,
          "geojson_file": "./geojson/tokyometro-yurakucho.geojson",
          "trains": [
            { "dest": "新木場",  "dep": "24:18", "arr": "24:31", "km": 28.3 }
          ],
          "holiday": [
            { "dest": "新木場",  "dep": "24:18", "arr": "24:31", "km": 28.3 }
          ]
        },
      ]
    },  
    {
      "id": "tokyo",
      "name": "東京",
      "type": "yamanote", 
      "pos": { "x": 260, "y": 70 },
      
      "lines": [
        {
          "name": "ＪＲ京葉線",
          "color": "#D01827",
          "icon_file": "/icons/je.svg",
          "angle": 120,
          "geojson_file": "./geojson/jr-keiyo.geojson",
          "trains": [
            { "dest": "新習志野",  "dep": "24:24", "arr": "24:58", "km": 28.3 },
            { "dest": "蘇我",  "dep": "24:06", "arr": "24:56", "km": 43.0 }
          ],
          "holiday": [
            { "dest": "新習志野",  "dep": "24:24", "arr": "24:58", "km": 28.3 },
            { "dest": "蘇我",  "dep": "24:06", "arr": "24:56", "km": 43.0 }
          ]
        },
        {
          "name": "ＪＲ総武快速線",
          "color": "#1069B4",
          "icon_file": "/icons/jo.svg",
          "angle": 105,
          "geojson_file": "./geojson/jr-sobu.geojson",
          "trains": [
            { "dest": "千葉",  "dep": "24:01", "arr": "24:40", "km": 39.2 }
          ],
          "holiday": [
            { "dest": "千葉",  "dep": "24:01", "arr": "24:40", "km": 39.2 }
          ]
        },
        {
          "name": "東京メトロ東西線",
          "color": "#009BBF",
          "icon_file": "/icons/t.svg",
          "angle": 90,
          "geojson_file": "./geojson/tokyometro-tozai.geojson",
          "trains": [
            { "dest": "妙典",  "dep": "24:13", "arr": "24:39", "km": 26.8 },
            { "dest": "東葉勝田台",  "dep": "24:00", "arr": "24:54", "km": 47.0 }
          ],
          "holiday": [
            { "dest": "妙典",  "dep": "24:13", "arr": "24:39", "km": 26.8 },
            { "dest": "東葉勝田台",  "dep": "24:00", "arr": "24:54", "km": 47.0 }
          ]
        },
      ]
    }, 
    {
      "id": "akihabara",
      "name": "秋葉原",
      "type": "yamanote", 
      "pos": { "x": 270, "y": 0 },
      
      "lines": [
        {
          "name": "都営新宿線",
          "color": "#B0BF1E",
          "icon_file": "/icons/s.svg",
          "angle": 105,
          "geojson_file": "./geojson/toei-shinjuku.geojson",
          "trains": [
            { "dest": "大島",  "dep": "24:13", "arr": "24:29", "km": 12.9 },
            { "dest": "本八幡",  "dep": "23:53", "arr": "24:24", "km": 23.5 }
          ],
          "holiday": [
            { "dest": "大島",  "dep": "24:13", "arr": "24:29", "km": 12.9 },
            { "dest": "本八幡",  "dep": "23:53", "arr": "24:24", "km": 23.5 }
          ]
        },
        {
          "name": "ＪＲ総武線",
          "color": "#F2D01F",
          "icon_file": "/icons/jb.svg",
          "angle": 90,
          "geojson_file": "./geojson/jr-sobu.geojson",
          "trains": [
            { "dest": "津田沼",  "dep": "24:28", "arr": "25:04", "km": 26.7 },
            { "dest": "千葉",  "dep": "24:09", "arr": "25:01", "km": 39.2 }
          ],
          "holiday": [
            { "dest": "津田沼",  "dep": "24:28", "arr": "25:04", "km": 26.7 },
            { "dest": "千葉",  "dep": "24:09", "arr": "25:01", "km": 39.2 }
          ]
        },
        {
          "name": "つくばエクスプレス",
          "color": "#e6204d",
          "icon_file": "/icons/tx.svg",
          "angle": 75,
          "geojson_file": "./geojson/tsukuba-express.geojson",
          "trains": [
            { "dest": "守谷",  "dep": "24:07", "arr": "24:47", "km": 37.7 },
            { "dest": "つくば",  "dep": "23:45", "arr": "24:43", "km": 58.3 }
          ],
          "holiday": [
            { "dest": "守谷",  "dep": "24:07", "arr": "24:47", "km": 37.7 },
            { "dest": "つくば",  "dep": "23:45", "arr": "24:43", "km": 58.3 }
          ]
        },
      ]
    }, 
    {
      "id": "ueno",
      "name": "上野",
      "type": "yamanote", 
      "pos": { "x": 250, "y": -100 },
      
      "lines": [
        {
          "name": "東京メトロ銀座線",
          "color": "#FF9500",
          "icon_file": "/icons/g.svg",
          "angle": 90,
          "geojson_file": "./geojson/tokyometro-ginza.geojson",
          "trains": [
            { "dest": "浅草",  "dep": "24:19", "arr": "24:24", "km": 14.2 }
          ],
          "holiday": [
            { "dest": "浅草",  "dep": "24:19", "arr": "24:24", "km": 14.2 }
          ]
        },
        {
          "name": "東京メトロ日比谷線",
          "color": "#B5B5AC",
          "icon_file": "/icons/h.svg",
          "angle": 60,
          "geojson_file": "./geojson/tokyometro-hibiya.geojson",
          "trains": [
            { "dest": "竹ノ塚",  "dep": "24:22", "arr": "24:45", "km": 26.6 },
            { "dest": "北春日部",  "dep": "24:03", "arr": "24:59", "km": 50.0 }
          ],
          "holiday": [
            { "dest": "竹ノ塚",  "dep": "24:22", "arr": "24:45", "km": 26.6 },
            { "dest": "北春日部",  "dep": "24:02", "arr": "24:59", "km": 50.0 }
          ]
        },
        {
          "name": "ＪＲ宇都宮線",
          "color": "#F0862B",
          "icon_file": "/icons/ju.svg",
          "angle": 30,
          "geojson_file": "./geojson/jr-utsunomiya.geojson",
          "trains": [
            { "dest": "小金井",  "dep": "23:38", "arr": "25:03", "km": 88.1 },
            { "dest": "宇都宮",  "dep": "23:14", "arr": "25:00", "km": 109.5 }
          ],
          "holiday": [
            { "dest": "小金井",  "dep": "23:38", "arr": "25:03", "km": 88.1 },
            { "dest": "宇都宮",  "dep": "23:14", "arr": "25:00", "km": 109.5 }
          ]
        },
        {
          "name": "ＪＲ高崎線",
          "color": "#F0862B",
          "icon_file": "/icons/ju.svg",
          "angle": 0,
          "geojson_file": "./geojson/jr-takasaki.geojson",
          "trains": [
            { "dest": "籠原",  "dep": "23:46", "arr": "24:59", "km": 71.5 },
            { "dest": "高崎",  "dep": "23:25", "arr": "25:14", "km": 105.2 }
          ],
          "holiday": [
            { "dest": "籠原",  "dep": "23:46", "arr": "24:59", "km": 71.5 },
            { "dest": "高崎",  "dep": "23:25", "arr": "25:14", "km": 105.2 }
          ]
        }
      ]
    }, 
    {
      "id": "nippori",
      "name": "日暮里",
      "type": "yamanote", 
      "pos": { "x": 200, "y": -180 },
      
      "lines": [
        {
          "name": "京成本線",
          "color": "#2E5BE6",
          "icon_file": "/icons/ks.svg",
          "angle": 60,
          "geojson_file": "./geojson/keisei-main.geojson",
          "trains": [
            { "dest": "京成高砂",  "dep": "24:25", "arr": "24:41" },
            { "dest": "京成津田沼", "dep": "23:56", "arr": "24:40" },
            { "dest": "京成佐倉",  "dep": "23:44", "arr": "24:44" }
          ],
          "holiday": [
            { "dest": "京成高砂",  "dep": "24:25", "arr": "24:41" },
            { "dest": "京成津田沼", "dep": "23:56", "arr": "24:40" },
            { "dest": "京成佐倉",  "dep": "23:42", "arr": "24:43" }
          ]
        },
        {
          "name": "ＪＲ常磐線快速",
          "color": "#1DAF7E",
          "icon_file": "/icons/jj.svg",
          "angle": 45,
          "geojson_file": "./geojson/jr-joban.geojson",
          "trains": [
            { "dest": "松戸",  "dep": "24:36", "arr": "24:52", "km": 15.7 }
          ],
          "holiday": [
            { "dest": "松戸",  "dep": "24:36", "arr": "24:52", "km": 15.7 }
          ]
        },
        {
          "name": "ＪＲ常磐線",
          "color": "#0067C0",
          "icon_file": "/icons/jj2.svg",
          "angle": 30,
          "geojson_file": "./geojson/jr-joban.geojson",
          "trains": [
            { "dest": "土浦",  "dep": "23:46", "arr": "24:46", "km": 63.8 }
          ],
          "holiday": [
            { "dest": "土浦",  "dep": "23:46", "arr": "24:46", "km": 63.8 }
          ]
        }
      ]
    }, 
    {
      "id": "nishinippori",
      "name": "西日暮里",
      "type": "yamanote", 
      "pos": { "x": 120, "y": -240 },
      
      "lines": [
        {
          "name": "東京メトロ千代田線",
          "color": "#009944",
          "icon_file": "/icons/c.svg",
          "angle": 45,
          "geojson_file": "./geojson/tokyometro-chiyoda.geojson",
          "trains": [
            { "dest": "松戸",  "dep": "24:30", "arr": "24:52", "km": 37.6 },
            { "dest": "我孫子",  "dep": "24:15", "arr": "24:57", "km": 53.2 }
          ],
          "holiday": [
            { "dest": "松戸",  "dep": "24:26", "arr": "24:52", "km": 37.6 },
            { "dest": "我孫子",  "dep": "24:08", "arr": "24:57", "km": 53.2 }
          ]
        },
        {
          "name": "日暮里・舎人ライナー",
          "color": "#D53A77",
          "icon_file": "/icons/nt.svg",
          "angle": 0,
          "geojson_file": "./geojson/nippori-toneri.geojson",
          "trains": [
            { "dest": "見沼代親水公園",  "dep": "24:32", "arr": "24:52", "km": 9.7 }
          ],
          "holiday": [
            { "dest": "見沼代親水公園",  "dep": "24:05", "arr": "24:25", "km": 9.7 }
          ]
        }
      ]
    }, 
    {
      "id": "tabata",
      "name": "田端",
      "type": "yamanote", 
      "pos": { "x": 0, "y": -270 },
      
      "lines": [
        {
          "name": "ＪＲ京浜東北線",
          "color": "#1DAED1",
          "icon_file": "/icons/jk.svg",
          "angle": 0,
          "geojson_file": "./geojson/jr-keihin-tohoku.geojson",
          "trains": [
            { "dest": "南浦和",  "dep": "24:38", "arr": "25:00", "km": 22.5 },
            { "dest": "大宮",  "dep": "24:15", "arr": "24:51", "km": 30.3 }
          ],
          "holiday": [
            { "dest": "南浦和",  "dep": "24:29", "arr": "24:51", "km": 22.5 },
            { "dest": "大宮",  "dep": "24:15", "arr": "24:51", "km": 30.3 }
          ]
        }
      ]
    }, 
    {
      "id": "komagome",
      "name": "駒込",
      "type": "yamanote", 
      "pos": { "x": -80, "y": -257 },
      
      "lines": [
        {
          "name": "東京メトロ南北線",
          "color": "#00AC9B",
          "icon_file": "/icons/n.svg",
          "angle": 0,
          "geojson_file": "./geojson/tokyometro-namboku.geojson",
          "trains": [
            { "dest": "鳩ケ谷",  "dep": "24:28", "arr": "24:47", "km": 27.2 },
            { "dest": "浦和美園",  "dep": "24:18", "arr": "24:49", "km": 35.9 }
          ],
          "holiday": [
            { "dest": "赤羽岩淵",  "dep": "24:19", "arr": "24:29" },
            { "dest": "浦和美園",  "dep": "24:10", "arr": "24:41", "km": 35.9 }
          ]
        }
      ]
    }, 
    {
      "id": "sugamo",
      "name": "巣鴨",
      "type": "yamanote", 
      "pos": { "x": -155, "y": -220 },
      
      "lines": [
        {
          "name": "都営三田線",
          "color": "#006AB8",
          "icon_file": "/icons/i.svg",
          "angle": 330,
          "geojson_file": "./geojson/toei-mita.geojson",
          "trains": [
            { "dest": "高島平",  "dep": "24:25", "arr": "24:45", "km": 25.0 },
            { "dest": "西高島平",  "dep": "24:10", "arr": "24:33", "km": 26.5 }
          ],
          "holiday": [
            { "dest": "高島平",  "dep": "24:25", "arr": "24:45", "km": 25.0 },
            { "dest": "西高島平",  "dep": "24:10", "arr": "24:33", "km": 26.5 }
          ]
        }
      ]
    }, 
    {
      "id": "ikebukuro",
      "name": "池袋",
      "type": "yamanote", 
      "pos": { "x": -220, "y": -160 },
      
      "lines": [
        {
          "name": "ＪＲ埼京線",
          "color": "#14A676",
          "icon_file": "/icons/ja.svg",
          "angle": 0,
          "geojson_file": "./geojson/jr-saikyo.geojson",
          "trains": [
            { "dest": "赤羽",  "dep": "24:22", "arr": "24:30", "km": 18.9 },
            { "dest": "大宮",  "dep": "24:05", "arr": "24:39", "km": 36.9 }
          ],
          "holiday": [
            { "dest": "赤羽",  "dep": "24:22", "arr": "24:30", "km": 18.9 },
            { "dest": "大宮",  "dep": "24:05", "arr": "24:39", "km": 36.9 }
          ]
        },
        {
          "name": "ＪＲ湘南新宿ライン",
          "color": "#DB2027",
          "icon_file": "/icons/js.svg",
          "angle": 345,
          "geojson_file": "./geojson/jr-shonan-shinjuku.geojson",
          "trains": [
            { "dest": "籠原",  "dep": "23:40", "arr": "24:52", "km": 41.0 }
          ],
          "holiday": [
            { "dest": "籠原",  "dep": "23:40", "arr": "24:52", "km": 41.0 }
          ]
        },
        {
          "name": "東武東上線",
          "color": "#00428E",
          "icon_file": "/icons/tj.svg",
          "angle": 330,
          "geojson_file": "./geojson/tobu-tojo.geojson",
          "trains": [
            { "dest": "成増",  "dep": "24:35", "arr": "24:52", "km": 10.4 },
            { "dest": "森林公園",  "dep": "24:02", "arr": "25:08", "km": 52.6 }
          ],
          "holiday": [
            { "dest": "成増",  "dep": "24:35", "arr": "24:52", "km": 10.4 },
            { "dest": "森林公園",  "dep": "24:02", "arr": "25:08", "km": 52.6 }
          ]
        },
        {
          "name": "西武池袋線",
          "color": "#EF7A00",
          "icon_file": "/icons/si.svg",
          "angle": 315,
          "geojson_file": "./geojson/seibu-ikebukuro.geojson",
          "trains": [
            { "dest": "保谷",  "dep": "24:18", "arr": "24:41", "km": 14.1 },
            { "dest": "小手指",  "dep": "24:14", "arr": "24:50", "km": 29.4 }
          ],
          "holiday": [
            { "dest": "保谷",  "dep": "24:18", "arr": "24:41", "km": 14.1 },
            { "dest": "小手指",  "dep": "24:14", "arr": "24:50", "km": 29.4 }
          ]
        },
        {
          "name": "東京メトロ有楽町線",
          "color": "#C1A470",
          "icon_file": "/icons/y.svg",
          "angle": 300,
          "geojson_file": "./geojson/tokyometro-yurakucho.geojson",
          "trains": [
            { "dest": "和光市",  "dep": "24:13", "arr": "24:32", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "和光市",  "dep": "24:13", "arr": "24:32", "km": 0.0 }
          ]
        },
        {
          "name": "東京メトロ副都心線",
          "color": "#9C5E31",
          "icon_file": "/icons/f.svg",
          "angle": 285,
          "geojson_file": "./geojson/tokyometro-fukutoshin.geojson",
          "trains": [
            { "dest": "和光市",  "dep": "24:11", "arr": "24:30", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "和光市",  "dep": "24:11", "arr": "24:30", "km": 0.0 }
          ]
        },
      ]
    }, 
    {
      "id": "takadanobaba",
      "name": "高田馬場",
      "type": "yamanote", 
      "pos": { "x": -255, "y": -85 },
      
      "lines": [
        {
          "name": "西武新宿線",
          "color": "#00A6BF",
          "icon_file": "/icons/ss.svg",
          "angle": 285,
          "geojson_file": "./geojson/seibu-shinjuku.geojson",
          "trains": [
            { "dest": "上石神井",  "dep": "24:20", "arr": "24:41", "km": 12.8 },
            { "dest": "新所沢",  "dep": "24:18", "arr": "24:58", "km": 31.7 },
            { "dest": "本川越",  "dep": "23:46", "arr": "24:49", "km": 47.5 }
          ],
          "holiday": [
            { "dest": "上石神井",  "dep": "24:20", "arr": "24:41", "km": 12.8 },
            { "dest": "新所沢",  "dep": "24:18", "arr": "24:58", "km": 31.7 },
            { "dest": "本川越",  "dep": "23:35", "arr": "24:32", "km": 47.5 }
          ]
        },
        {
          "name": "東京メトロ東西線",
          "color": "#009BBF",
          "icon_file": "/icons/t.svg",
          "angle": 270,
          "geojson_file": "./geojson/tokyometro-tozai.geojson",
          "trains": [
            { "dest": "中野",  "dep": "24:28", "arr": "24:33", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "中野",  "dep": "24:28", "arr": "24:33", "km": 0.0 }
          ]
        }
      ]
    }, 
    {
      "id": "nakano",
      "name": "中野",
      "pos": { "x": -470, "y": 0 },
      
      "lines": [
        {
          "name": "ＪＲ中央・総武線",
          "color": "#FFD400",
          "icon_file": "/icons/jb.svg",
          "angle": 280,
          "geojson_file": "./geojson/jr-chuosobu.geojson",
          "trains": [
            { "dest": "三鷹",       "dep": "24:43", "arr": "24:57", "km": 24.1 }
          ],
          "holiday": [
            { "dest": "三鷹",       "dep": "24:43", "arr": "24:57", "km": 24.1 }
          ]
        },
        {
          "name": "ＪＲ中央線",
          "color": "#FF4500",
          "icon_file": "/icons/jc.svg",
          "angle": 260,
          "geojson_file": "./geojson/jr-chuo.geojson",
          "trains": [
            { "dest": "武蔵小金井",  "dep": "24:25", "arr": "24:47", "km": 29.1 },
            { "dest": "高尾",       "dep": "24:05", "arr": "24:55", "km": 53.1 },
            { "dest": "大月",       "dep": "23:33", "arr": "24:55", "km": 87.8 }
          ],
          "holiday": [
            { "dest": "武蔵小金井",  "dep": "24:26", "arr": "24:46", "km": 29.1 },
            { "dest": "高尾",       "dep": "24:06", "arr": "24:54", "km": 53.1 },
            { "dest": "大月",       "dep": "23:29", "arr": "24:55", "km": 87.8 }
          ]
        }
      ]
    }, 
        {
      "id": "kinshicho",
      "name": "錦糸町",
      "pos": { "x": 470, "y": 0 },
      
      "lines": [
        {
          "name": "ＪＲ総武線",
          "color": "#F2D01F",
          "icon_file": "/icons/jb.svg",
          "angle": 100,
          "geojson_file": "./geojson/jr-sobu.geojson",
          "trains": [
            { "dest": "津田沼",  "dep": "24:34", "arr": "25:04", "km": 26.7 },
            { "dest": "千葉",  "dep": "24:15", "arr": "25:01", "km": 39.2 }
          ],
          "holiday": [
            { "dest": "津田沼",  "dep": "24:34", "arr": "25:04", "km": 26.7 },
            { "dest": "千葉",  "dep": "24:15", "arr": "25:01", "km": 39.2 }
          ]
        },
        {
          "name": "ＪＲ総武快速線",
          "color": "#1069B4",
          "icon_file": "/icons/jo.svg",
          "angle": 80,
          "geojson_file": "./geojson/jr-sobu.geojson",
          "trains": [
            { "dest": "千葉",  "dep": "24:10", "arr": "24:40", "km": 39.2 }
          ],
          "holiday": [
            { "dest": "千葉",  "dep": "24:10", "arr": "24:40", "km": 39.2 }
          ]
        },
        {
          "name": "東京メトロ半蔵門線",
          "color": "#8f76d6",
          "icon_file": "/icons/z.svg",
          "angle": 0,
          "geojson_file": "./geojson/tokyometro-hanzomon.geojson",
          "trains": [
            { "dest": "押上",   "dep": "24:36", "arr": "24:39", "km": 29.1 },
            { "dest": "北越谷",  "dep": "24:10", "arr": "24:42", "km": 53.1 },
            { "dest": "南栗橋",  "dep": "23:47", "arr": "24:49", "km": 87.8 }
          ],
          "holiday": [
            { "dest": "北越谷",  "dep": "24:09", "arr": "24:42", "km": 53.1 },
            { "dest": "南栗橋",  "dep": "23:48", "arr": "24:49", "km": 87.8 }
          ]
        }
      ]
    }, 
    {
      "id": "akabane",
      "name": "赤羽",
      "pos": { "x": 0, "y": -470 },
      
      "lines": [
        {
          "name": "ＪＲ埼京線",
          "color": "#14A676",
          "icon_file": "/icons/ja.svg",
          "angle": 345,
          "geojson_file": "./geojson/jr-saikyo.geojson",
          "trains": [
            { "dest": "大宮",  "dep": "24:13", "arr": "24:39", "km": 36.9 }
          ],
          "holiday": [
            { "dest": "大宮",  "dep": "24:13", "arr": "24:39", "km": 36.9 }
          ]
        },
        {
          "name": "ＪＲ京浜東北線",
          "color": "#1DAED1",
          "icon_file": "/icons/jk.svg",
          "angle": 0,
          "geojson_file": "./geojson/jr-keihin-tohoku.geojson",
          "trains": [
            { "dest": "南浦和",  "dep": "24:47", "arr": "25:00", "km": 22.5 },
            { "dest": "大宮",  "dep": "24:25", "arr": "24:51", "km": 30.3 }
          ],
          "holiday": [
            { "dest": "南浦和",  "dep": "24:38", "arr": "24:51", "km": 22.5 },
            { "dest": "大宮",  "dep": "24:25", "arr": "24:51", "km": 30.3 }
          ]
        },
        {
          "name": "ＪＲ高崎線",
          "color": "#F0862B",
          "icon_file": "/icons/ju.svg",
          "angle": 15,
          "geojson_file": "./geojson/jr-takasaki.geojson",
          "trains": [
            { "dest": "籠原",  "dep": "23:56", "arr": "24:59", "km": 71.5 },
            { "dest": "高崎",  "dep": "23:35", "arr": "25:14", "km": 105.2 }
          ],
          "holiday": [
            { "dest": "籠原",  "dep": "23:56", "arr": "24:59", "km": 71.5 },
            { "dest": "高崎",  "dep": "23:35", "arr": "25:14", "km": 105.2 }
          ]
        },
        {
          "name": "ＪＲ宇都宮線",
          "color": "#F0862B",
          "icon_file": "/icons/ju.svg",
          "angle": 30,
          "geojson_file": "./geojson/jr-utsunomiya.geojson",
          "trains": [
            { "dest": "小金井",  "dep": "23:49", "arr": "25:03", "km": 88.1 },
            { "dest": "宇都宮",  "dep": "23:24", "arr": "25:00", "km": 109.5 }
          ],
          "holiday": [
            { "dest": "小金井",  "dep": "23:49", "arr": "25:03", "km": 88.1 },
            { "dest": "宇都宮",  "dep": "23:24", "arr": "25:00", "km": 109.5 }
          ]
        },
      ]
    }, 
    {
      "id": "kitasenju",
      "name": "北千住",
      "pos": { "x": 470, "y": -470 },
      
      "lines": [
        {
          "name": "東武伊勢崎線",
          "color": "#006CBA",
          "icon_file": "/icons/ts.svg",
          "angle": 345,
          "geojson_file": "./geojson/tobu-isesaki.geojson",
          "trains": [
            { "dest": "竹ノ塚",   "dep": "24:34", "arr": "24:45" },
            { "dest": "北春日部",  "dep": "24:14", "arr": "24:59" },
            { "dest": "南栗橋",   "dep": "24:03", "arr": "24:49" }
          ],
          "holiday": [
            { "dest": "竹ノ塚",   "dep": "24:34", "arr": "24:45" },
            { "dest": "北春日部",  "dep": "24:14", "arr": "24:59" },
            { "dest": "南栗橋",   "dep": "24:03", "arr": "24:49" }
          ]
        },
        {
          "name": "つくばエクスプレス",
          "color": "#e6204d",
          "icon_file": "/icons/tx.svg",
          "angle": 0,
          "geojson_file": "./geojson/tsukuba-express.geojson",
          "trains": [
            { "dest": "守谷",  "dep": "24:18", "arr": "24:47", "km": 37.7 },
            { "dest": "つくば",  "dep": "23:56", "arr": "24:43", "km": 58.3 }
          ],
          "holiday": [
            { "dest": "守谷",  "dep": "24:18", "arr": "24:47", "km": 37.7 },
            { "dest": "つくば",  "dep": "23:56", "arr": "24:43", "km": 58.3 }
          ]
        },
        {
          "name": "東京メトロ千代田線（ＪＲ常磐線各駅停車）",
          "color": "#009944",
          "icon_file": "/icons/c.svg",
          "angle": 15,
          "geojson_file": "./geojson/tokyometro-chiyoda.geojson",
          "trains": [
            { "dest": "松戸",  "dep": "24:48", "arr": "25:02", "km": 37.6 },
            { "dest": "我孫子",  "dep": "24:22", "arr": "24:57", "km": 53.2 }
          ],
          "holiday": [
            { "dest": "松戸",  "dep": "24:48", "arr": "25:02", "km": 37.6 },
            { "dest": "我孫子",  "dep": "24:18", "arr": "24:57", "km": 53.2 }
          ]
        },
        {
          "name": "ＪＲ常磐線快速",
          "color": "#1DAF7E",
          "icon_file": "/icons/jj.svg",
          "angle": 30,
          "geojson_file": "./geojson/jr-joban.geojson",
          "trains": [
            { "dest": "松戸",  "dep": "24:43", "arr": "24:52", "km": 15.7 }
          ],
          "holiday": [
            { "dest": "松戸",  "dep": "24:43", "arr": "24:52", "km": 15.7 }
          ]
        },
        {
          "name": "ＪＲ常磐線",
          "color": "#0067C0",
          "icon_file": "/icons/jj2.svg",
          "angle": 45,
          "geojson_file": "./geojson/jr-joban.geojson",
          "trains": [
            { "dest": "土浦",  "dep": "23:54", "arr": "24:46", "km": 63.8 }
          ],
          "holiday": [
            { "dest": "土浦",  "dep": "23:54", "arr": "24:46", "km": 63.8 }
          ]
        }
      ]
    }, 
    {
      "id": "yokohama",
      "name": "横浜",
      "pos": { "x": -470, "y": 470 },
      
      "lines": [
        {
          "name": "横浜市営地下鉄ブルーライン（湘南台方面）",
          "color": "#2F56A5",
          "icon_file": "/icons/b.svg",
          "angle": 300,
          "geojson_file": "./geojson/yokohama-blueline.geojson",
          "trains": [
            { "dest": "上永谷",  "dep": "24:20", "arr": "24:43" },
            { "dest": "湘南台",  "dep": "24:10", "arr": "24:52" }
          ],
          "holiday": [
            { "dest": "上永谷",  "dep": "24:10", "arr": "24:33" },
            { "dest": "湘南台",  "dep": "23:40", "arr": "24:24" }
          ]
        },
        {
          "name": "横浜市営地下鉄ブルーライン（あざみ野方面）",
          "color": "#2F56A5",
          "icon_file": "/icons/b.svg",
          "angle": 210,
          "geojson_file": "./geojson/yokohama-blueline.geojson",
          "trains": [
            { "dest": "あざみ野",  "dep": "24:32", "arr": "25:00" }
          ],
          "holiday": [
            { "dest": "新羽", "dep": "24:18", "arr": "24:33" },
            { "dest": "あざみ野",  "dep": "24:02", "arr": "24:30" }
          ]
        },
        {
          "name": "相鉄本線",
          "color": "#0071C1",
          "icon_file": "/icons/so.svg",
          "angle": 270,
          "geojson_file": "./geojson/sotetsu-main.geojson",
          "trains": [
            { "dest": "かしわ台", "dep": "24:27", "arr": "25:03" },
            { "dest": "海老名",   "dep": "24:15", "arr": "24:50" },
            { "dest": "湘南台",   "dep": "24:07", "arr": "24:46" }
          ],
          "holiday": [
            { "dest": "かしわ台", "dep": "24:27", "arr": "25:03" },
            { "dest": "海老名",   "dep": "24:15", "arr": "24:50" },
            { "dest": "湘南台",   "dep": "24:07", "arr": "24:46" }
          ]
        },
        {
          "name": "ＪＲ東海道線",
          "color": "#F0862B",
          "icon_file": "/icons/jt.svg",
          "angle": 240,
          "geojson_file": "./geojson/jr-tokaido.geojson",
          "trains": [
            { "dest": "平塚",  "dep": "24:24", "arr": "24:58", "km": 63.8 },
            { "dest": "小田原",  "dep": "24:07", "arr": "25:00", "km": 83.9 }
          ],
          "holiday": [
            { "dest": "平塚",  "dep": "24:24", "arr": "24:58", "km": 63.8 },
            { "dest": "小田原",  "dep": "24:07", "arr": "25:00", "km": 83.9 }
          ]
        },
        {
          "name": "ＪＲ湘南新宿ライン",
          "color": "#e21f26",
          "icon_file": "/icons/js.svg",
          "angle": 255,
          "geojson_file": "./geojson/jr-shonan-shinjuku.geojson",
          "trains": [
            { "dest": "国府津",  "dep": "23:32", "arr": "24:19", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "国府津",  "dep": "23:32", "arr": "24:19", "km": 0.0 }
          ]
        },
        {
          "name": "ＪＲ横須賀線",
          "color": "#1069B4",
          "icon_file": "/icons/jo.svg",
          "angle": 225,
          "geojson_file": "./geojson/jr-yokosuka.geojson",
          "trains": [
            { "dest": "大船",  "dep": "24:23", "arr": "24:40", "km": 23.9 },
            { "dest": "久里浜",  "dep": "23:36", "arr": "24:32", "km": 0.0 }
          ],
          "holiday": [
            { "dest": "大船",  "dep": "24:23", "arr": "24:40", "km": 23.9 },
            { "dest": "久里浜",  "dep": "23:36", "arr": "24:32", "km": 0.0 }
          ]
        },
        {
          "name": "ＪＲ京浜東北線",
          "color": "#1DAED1",
          "icon_file": "/icons/jk.svg",
          "angle": 180,
          "geojson_file": "./geojson/jr-keihin-tohoku.geojson",
          "trains": [
            { "dest": "桜木町",  "dep": "24:37", "arr": "24:41" },
            { "dest": "大船",  "dep": "24:24", "arr": "24:56" }
          ],
          "holiday": [
            { "dest": "桜木町",  "dep": "24:37", "arr": "24:41" },
            { "dest": "大船",  "dep": "24:24", "arr": "24:57" }
          ]
        },
        {
          "name": "みなとみらい線",
          "color": "#3164a3",
          "icon_file": "/icons/mm.svg",
          "angle": 150,
          "geojson_file": "./geojson/minato-mirai.geojson",
          "trains": [
            { "dest": "元町・中華街",  "dep": "24:28", "arr": "24:37" }
          ],
          "holiday": [
            { "dest": "元町・中華街",  "dep": "24:28", "arr": "24:37" }
          ]
        },
      ]
    }, 
  ]
};