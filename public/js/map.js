// 駅の座標（station.geojsonから抽出）
const STATION_COORDS = {
  // 京成本線
  '日暮里': [139.7715, 35.7280],
  '京成高砂': [139.8666, 35.7509],
  '京成津田沼': [140.0248, 35.6836],
  '京成佐倉': [140.2299, 35.7252],
  // 都営大江戸線
  '新宿': [139.6994, 35.6876],
  '都庁前': [139.6926, 35.6906],
  '光が丘': [139.6292, 35.7585],
  // 都営浅草線
  '五反田': [139.7242, 35.6271],
  '西馬込': [139.7063, 35.5873],
  // 都営新宿線
  '岩本町': [139.7752, 35.6956],
  '馬喰横山': [139.7829, 35.6920],
  '大島': [139.8344, 35.6898],
  '本八幡': [139.9269, 35.7234],
  // 都営三田線
  '巣鴨': [139.7380, 35.7338],
  '高島平': [139.6613, 35.7889],
  '西高島平': [139.6457, 35.7919],
  // 東京メトロ
  '渋谷': [139.7016, 35.6580],
  '浅草': [139.7978, 35.7107],
  '荻窪': [139.6198, 35.7042],
  '中野坂上': [139.6838, 35.6970],
  '中目黒': [139.6989, 35.6441],
  '中野': [139.6656, 35.7057],
  '西船橋': [139.9585, 35.7208],
  '代々木上原': [139.6795, 35.6687],
  '綾瀬': [139.8260, 35.7625],
  '和光市': [139.6129, 35.7884],
  '新木場': [139.8266, 35.6458],
  '押上': [139.8138, 35.7085],
  '赤羽岩淵': [139.7220, 35.7820],
  '池袋': [139.7109, 35.7295],
  '上野': [139.7775, 35.7141],
  '恵比寿': [139.7101, 35.6467],
  '大手町': [139.7673, 35.6867],
  '永田町': [139.7390, 35.6783],
  '駒込': [139.7469, 35.7368],
  '飯田橋': [139.7445, 35.7019],
  '原宿': [139.7025, 35.6702],
  '北千住': [139.8050, 35.7495],
  '高田馬場': [139.7044, 35.7129],
  '西日暮里': [139.7668, 35.7320],
  '有楽町': [139.7630, 35.6748],
  '錦糸町': [139.8149, 35.6960],
  '妙典': [139.9375, 35.6857],
  // 私鉄・JR追加分
  '大崎': [139.7283, 35.6197],
  '品川': [139.7387, 35.6285],
  '秋葉原': [139.7730, 35.6984],
  '横浜': [139.6221, 35.4659],
  '吉祥寺': [139.5795, 35.7032],
  '桜上水': [139.6282, 35.6693],
  '京王八王子': [139.3390, 35.6578],
  '海老名': [139.3908, 35.4522],
  '本川越': [139.4824, 35.9089],
  '南栗橋': [139.7108, 36.0570],
  'つくば': [140.1106, 35.8590],
  '元町・中華街': [139.6507, 35.4421],
  '蘇我': [140.1183, 35.5770],
  '久里浜': [139.7012, 35.2300],
  '籠原': [139.3843, 36.1422],
  '松戸': [139.9006, 35.7847],
  '浦和美園': [139.7170, 35.8616],
  '東京': [139.7671, 35.6812],
  // 中間駅
  '新習志野': [140.0231, 35.6608],
  '守谷': [139.9756, 35.9508],
  '経堂': [139.6333, 35.6467],
  '富士見ヶ丘': [139.5938, 35.6867],
  '上石神井': [139.5977, 35.7277],
  '東京テレポート': [139.7779, 35.6268],
  '鳩ケ谷': [139.7410, 35.8320],
  // 新規追加路線の駅
  '蒲田': [139.7160, 35.5625],
  '雪が谷大塚': [139.6828, 35.5900],
  '小手指': [139.4670, 35.7888],
  '保谷': [139.5666, 35.7520],
  '高尾': [139.2824, 35.6420],
  '武蔵小金井': [139.5064, 35.6996],
  '中央林間': [139.4382, 35.5066],
  '鷺沼': [139.5793, 35.5783],
  '元住吉': [139.6544, 35.5656],
  '日吉': [139.6467, 35.5536],
  '奥沢': [139.6708, 35.6065],
  '小田原': [139.1543, 35.2565],
  '大船': [139.5315, 35.3519],
  '成増': [139.6319, 35.7770],
  '森林公園': [139.3960, 36.0068],
  '有明': [139.7934, 35.6324],
  '豊洲': [139.7966, 35.6535],
  '新橋': [139.7589, 35.6666],
  '目黒': [139.7158, 35.6337],
  '大宮': [139.6236, 35.9063],
  '東葉勝田台': [140.1438, 35.7278],
  '見沼代親水公園': [139.7708, 35.8152],
  '二俣川': [139.4964, 35.4604],
  '湘南台': [139.4676, 35.3972],
  '京急川崎': [139.6966, 35.5323],
  '京急久里浜': [139.7008, 35.2235],
  '千葉': [140.1131, 35.6131],
  '津田沼': [140.0236, 35.6836],
  // 追加
  '平塚': [139.3491, 35.3285],
  'かしわ台': [139.4159, 35.4668],
  // 横浜地下鉄・京浜東北
  '上永谷': [139.5456, 35.3939],
  'あざみ野': [139.5533, 35.5683],
  '桜木町': [139.6310, 35.4508],
  '南浦和': [139.6669, 35.8487],
  '中山': [139.5401, 35.5130],
  '関内': [139.6308, 35.4440],
  '北春日部': [139.7443, 35.9899],
  '竹ノ塚': [139.7907, 35.7944],
  '大月': [138.9427, 35.6133]
};

// GeoJSON変数へのマッピング（const変数はwindowに追加されないため）
const GEOJSON_MAP = {
  'keisei-main': () => typeof KEISEI_MAIN_GEOJSON !== 'undefined' ? KEISEI_MAIN_GEOJSON : null,
  'toei-oedo': () => typeof TOEI_OEDO_GEOJSON !== 'undefined' ? TOEI_OEDO_GEOJSON : null,
  'toei-asakusa': () => typeof TOEI_ASAKUSA_GEOJSON !== 'undefined' ? TOEI_ASAKUSA_GEOJSON : null,
  'toei-shinjuku': () => typeof TOEI_SHINJUKU_GEOJSON !== 'undefined' ? TOEI_SHINJUKU_GEOJSON : null,
  'toei-mita': () => typeof TOEI_MITA_GEOJSON !== 'undefined' ? TOEI_MITA_GEOJSON : null,
  // 東京メトロ
  'ginza': () => typeof TOKYOMETRO_GINZA_GEOJSON !== 'undefined' ? TOKYOMETRO_GINZA_GEOJSON : null,
  'marunouchi': () => typeof TOKYOMETRO_MARUNOUCHI_GEOJSON !== 'undefined' ? TOKYOMETRO_MARUNOUCHI_GEOJSON : null,
  'hibiya-south': () => typeof TOKYOMETRO_HIBIYA_GEOJSON !== 'undefined' ? TOKYOMETRO_HIBIYA_GEOJSON : null,
  'hibiya-north': () => typeof TOKYOMETRO_HIBIYA_GEOJSON !== 'undefined' ? TOKYOMETRO_HIBIYA_GEOJSON : null,
  'tozai-east': () => typeof TOKYOMETRO_TOZAI_GEOJSON !== 'undefined' ? TOKYOMETRO_TOZAI_GEOJSON : null,
  'tozai-west': () => typeof TOKYOMETRO_TOZAI_GEOJSON !== 'undefined' ? TOKYOMETRO_TOZAI_GEOJSON : null,
  'chiyoda-west': () => typeof TOKYOMETRO_CHIYODA_GEOJSON !== 'undefined' ? TOKYOMETRO_CHIYODA_GEOJSON : null,
  'chiyoda-north': () => typeof TOKYOMETRO_CHIYODA_GEOJSON !== 'undefined' ? TOKYOMETRO_CHIYODA_GEOJSON : null,
  'yurakucho-west': () => typeof TOKYOMETRO_YURAKUCHO_GEOJSON !== 'undefined' ? TOKYOMETRO_YURAKUCHO_GEOJSON : null,
  'yurakucho-east': () => typeof TOKYOMETRO_YURAKUCHO_GEOJSON !== 'undefined' ? TOKYOMETRO_YURAKUCHO_GEOJSON : null,
  'hanzomon': () => typeof TOKYOMETRO_HANZOMON_GEOJSON !== 'undefined' ? TOKYOMETRO_HANZOMON_GEOJSON : null,
  'namboku': () => typeof TOKYOMETRO_NAMBOKU_GEOJSON !== 'undefined' ? TOKYOMETRO_NAMBOKU_GEOJSON : null,
  'fukutoshin': () => typeof TOKYOMETRO_FUKUTOSHIN_GEOJSON !== 'undefined' ? TOKYOMETRO_FUKUTOSHIN_GEOJSON : null,
  // 私鉄・JR
  'keio-inokashira': () => typeof KEIO_INOKASHIRA_GEOJSON !== 'undefined' ? KEIO_INOKASHIRA_GEOJSON : null,
  'keio-new': () => typeof KEIO_NEW_GEOJSON !== 'undefined' ? KEIO_NEW_GEOJSON : null,
  'keio-main': () => typeof KEIO_MAIN_GEOJSON !== 'undefined' ? KEIO_MAIN_GEOJSON : null,
  'odakyu-odawara': () => typeof ODAKYU_ODAWARA_GEOJSON !== 'undefined' ? ODAKYU_ODAWARA_GEOJSON : null,
  'seibu-shinjuku': () => typeof SEIBU_SHINJUKU_GEOJSON !== 'undefined' ? SEIBU_SHINJUKU_GEOJSON : null,
  'tobu-isesaki': () => typeof TOBU_ISESAKI_GEOJSON !== 'undefined' ? TOBU_ISESAKI_GEOJSON : null,
  'tsukuba-express': () => typeof TSUKUBA_EXPRESS_GEOJSON !== 'undefined' ? TSUKUBA_EXPRESS_GEOJSON : null,
  'rinkai': () => typeof RINKAI_GEOJSON !== 'undefined' ? RINKAI_GEOJSON : null,
  'minatomirai': () => typeof MINATOMIRAI_GEOJSON !== 'undefined' ? MINATOMIRAI_GEOJSON : null,
  'jr-keiyo': () => typeof JR_KEIYO_GEOJSON !== 'undefined' ? JR_KEIYO_GEOJSON : null,
  'jr-yokosuka': () => typeof JR_YOKOSUKA_GEOJSON !== 'undefined' ? JR_YOKOSUKA_GEOJSON : null,
  'jr-takasaki': () => typeof JR_TAKASAKI_GEOJSON !== 'undefined' ? JR_TAKASAKI_GEOJSON : null,
  'jr-joban': () => typeof JR_JOBAN_GEOJSON !== 'undefined' ? JR_JOBAN_GEOJSON : null,
  'saitama-kosoku': () => typeof SAITAMA_KOSOKU_GEOJSON !== 'undefined' ? SAITAMA_KOSOKU_GEOJSON : null,
  // 新規追加路線
  'sotetsu-shinyokohama': () => typeof SOTETSU_SHINYOKOHAMA_GEOJSON !== 'undefined' ? SOTETSU_SHINYOKOHAMA_GEOJSON : null,
  'keio-sagamihara': () => typeof KEIO_SAGAMIHARA_GEOJSON !== 'undefined' ? KEIO_SAGAMIHARA_GEOJSON : null,
  'jr-sobu': () => typeof JR_SOBU_GEOJSON !== 'undefined' ? JR_SOBU_GEOJSON : null,
  'odakyu-tama': () => typeof ODAKYU_TAMA_GEOJSON !== 'undefined' ? ODAKYU_TAMA_GEOJSON : null,
  'tokyu-oimachi': () => typeof TOKYU_OIMACHI_GEOJSON !== 'undefined' ? TOKYU_OIMACHI_GEOJSON : null,
  'tokyu-ikegami': () => typeof TOKYU_IKEGAMI_GEOJSON !== 'undefined' ? TOKYU_IKEGAMI_GEOJSON : null,
  'seibu-ikebukuro': () => typeof SEIBU_IKEBUKURO_GEOJSON !== 'undefined' ? SEIBU_IKEBUKURO_GEOJSON : null,
  'jr-chuo': () => typeof JR_CHUO_GEOJSON !== 'undefined' ? JR_CHUO_GEOJSON : null,
  'tokyu-denentoshi': () => typeof TOKYU_DENENTOSHI_GEOJSON !== 'undefined' ? TOKYU_DENENTOSHI_GEOJSON : null,
  'tokyu-toyoko': () => typeof TOKYU_TOYOKO_GEOJSON !== 'undefined' ? TOKYU_TOYOKO_GEOJSON : null,
  'jr-tokaido': () => typeof JR_TOKAIDO_GEOJSON !== 'undefined' ? JR_TOKAIDO_GEOJSON : null,
  'tobu-tojo': () => typeof TOBU_TOJO_GEOJSON !== 'undefined' ? TOBU_TOJO_GEOJSON : null,
  'yurikamome': () => typeof YURIKAMOME_GEOJSON !== 'undefined' ? YURIKAMOME_GEOJSON : null,
  'tokyo-monorail': () => typeof TOKYO_MONORAIL_GEOJSON !== 'undefined' ? TOKYO_MONORAIL_GEOJSON : null,
  'tokyu-tamagawa': () => typeof TOKYU_TAMAGAWA_GEOJSON !== 'undefined' ? TOKYU_TAMAGAWA_GEOJSON : null,
  'jr-tohoku': () => typeof JR_TOHOKU_GEOJSON !== 'undefined' ? JR_TOHOKU_GEOJSON : null,
  'jr-tohoku-saikyo': () => typeof JR_TOHOKU_SAIKYO_GEOJSON !== 'undefined' ? JR_TOHOKU_SAIKYO_GEOJSON : null,
  'toyo-kosoku': () => typeof TOYO_KOSOKU_GEOJSON !== 'undefined' ? TOYO_KOSOKU_GEOJSON : null,
  'nippori-toneri': () => typeof NIPPORI_TONERI_GEOJSON !== 'undefined' ? NIPPORI_TONERI_GEOJSON : null,
  'sotetsu-main': () => typeof SOTETSU_MAIN_GEOJSON !== 'undefined' ? SOTETSU_MAIN_GEOJSON : null,
  'keikyu-main': () => typeof KEIKYU_MAIN_GEOJSON !== 'undefined' ? KEIKYU_MAIN_GEOJSON : null,
  'tokyu-meguro': () => typeof TOKYU_MEGURO_GEOJSON !== 'undefined' ? TOKYU_MEGURO_GEOJSON : null,
  'yokohama-1gou': () => typeof YOKOHAMA_1GOU_GEOJSON !== 'undefined' ? YOKOHAMA_1GOU_GEOJSON : null,
  'yokohama-3gou': () => typeof YOKOHAMA_3GOU_GEOJSON !== 'undefined' ? YOKOHAMA_3GOU_GEOJSON : null,
  'yokohama-4gou': () => typeof YOKOHAMA_4GOU_GEOJSON !== 'undefined' ? YOKOHAMA_4GOU_GEOJSON : null,
  'yokohama-blue': () => typeof YOKOHAMA_BLUE_GEOJSON !== 'undefined' ? YOKOHAMA_BLUE_GEOJSON : null,
  'jr-negishi': () => typeof JR_NEGISHI_GEOJSON !== 'undefined' ? JR_NEGISHI_GEOJSON : null
};

// 路線設定（起点駅、終点駅、data.jsの駅ID）
const LINE_CONFIG = {
  'keisei-main': {
    startStation: '京成佐倉',
    endStation: '日暮里',
    stationId: 'nippori',
    lineName: '京成本線'
  },
  'toei-oedo': {
    startStation: '光が丘',
    endStation: '新宿',
    stationId: 'shinjuku',
    lineName: '都営大江戸線'
  },
  'toei-asakusa': {
    startStation: '西馬込',
    endStation: '五反田',
    stationId: 'gotanda',
    lineName: '都営浅草線'
  },
  'toei-shinjuku': {
    startStation: '本八幡',
    endStation: '岩本町',
    stationId: 'akihabara',
    lineName: '都営新宿線'
  },
  'toei-mita': {
    startStation: '西高島平',
    endStation: '巣鴨',
    stationId: 'sugamo',
    lineName: '都営三田線'
  },
  // 東京メトロ
  'ginza': {
    startStation: '浅草',
    endStation: '上野',
    stationId: 'ueno',
    lineName: '東京メトロ銀座線'
  },
  'marunouchi': {
    startStation: '荻窪',
    endStation: '新宿',
    stationId: 'shinjuku',
    lineName: '東京メトロ丸ノ内線'
  },
  'hibiya-south': {
    startStation: '中目黒',
    endStation: '恵比寿',
    stationId: 'ebisu',
    lineName: '東京メトロ日比谷線'
  },
  'hibiya-north': {
    startStation: '北千住',
    endStation: '上野',
    stationId: 'ueno',
    lineName: '東京メトロ日比谷線'
  },
  'tozai-east': {
    startStation: '西船橋',
    endStation: '大手町',
    stationId: 'tokyo',
    lineName: '東京メトロ東西線'
  },
  'tozai-west': {
    startStation: '中野',
    endStation: '高田馬場',
    stationId: 'takadanobaba',
    lineName: '東京メトロ東西線'
  },
  'chiyoda-west': {
    startStation: '代々木上原',
    endStation: '原宿',
    stationId: 'harajuku',
    lineName: '東京メトロ千代田線'
  },
  'chiyoda-north': {
    startStation: '綾瀬',
    endStation: '西日暮里',
    stationId: 'nishinippori',
    lineName: '東京メトロ千代田線'
  },
  'yurakucho-west': {
    startStation: '和光市',
    endStation: '池袋',
    stationId: 'ikebukuro',
    lineName: '東京メトロ有楽町線',
    offset: -3
  },
  'yurakucho-east': {
    startStation: '新木場',
    endStation: '有楽町',
    stationId: 'yurakucho',
    lineName: '東京メトロ有楽町線'
  },
  'hanzomon': {
    startStation: '押上',
    endStation: '錦糸町',
    stationId: 'kinshicho',
    lineName: '東京メトロ半蔵門線'
  },
  'namboku': {
    startStation: '赤羽岩淵',
    endStation: '駒込',
    stationId: 'komagome',
    lineName: '東京メトロ南北線'
  },
  'fukutoshin': {
    startStation: '和光市',
    endStation: '池袋',
    stationId: 'ikebukuro',
    lineName: '東京メトロ副都心線',
    offset: 3
  },
  // 私鉄・JR
  'keio-inokashira': {
    startStation: '吉祥寺',
    endStation: '渋谷',
    stationId: 'shibuya',
    lineName: '京王井の頭線'
  },
  'keio-new': {
    startStation: '桜上水',
    endStation: '新宿',
    stationId: 'shinjuku',
    lineName: '京王新線'
  },
  'keio-main': {
    startStation: '京王八王子',
    endStation: '新宿',
    stationId: 'shinjuku',
    lineName: '京王本線'
  },
  'odakyu-odawara': {
    startStation: '海老名',
    endStation: '新宿',
    stationId: 'shinjuku',
    lineName: '小田急小田原線'
  },
  'seibu-shinjuku': {
    startStation: '本川越',
    endStation: '高田馬場',
    stationId: 'takadanobaba',
    lineName: '西武新宿線'
  },
  'tobu-isesaki': {
    startStation: '南栗橋',
    endStation: '北千住',
    stationId: 'kitasenju',
    lineName: '東武伊勢崎線'
  },
  'tsukuba-express': {
    startStation: 'つくば',
    endStation: '秋葉原',
    stationId: 'akihabara',
    lineName: 'つくばエクスプレス'
  },
  'rinkai': {
    startStation: '新木場',
    endStation: '大崎',
    stationId: 'osaki',
    lineName: 'りんかい線'
  },
  'minatomirai': {
    startStation: '元町・中華街',
    endStation: '横浜',
    stationId: 'yokohama',
    lineName: 'みなとみらい線'
  },
  'jr-keiyo': {
    startStation: '蘇我',
    endStation: '東京',
    stationId: 'tokyo',
    lineName: 'ＪＲ京葉線'
  },
  'jr-yokosuka': {
    startStation: '久里浜',
    endStation: '品川',
    stationId: 'shinagawa',
    lineName: 'ＪＲ横須賀線'
  },
  'jr-takasaki': {
    startStation: '籠原',
    endStation: '上野',
    stationId: 'ueno',
    lineName: 'ＪＲ高崎線'
  },
  'jr-joban': {
    startStation: '松戸',
    endStation: '北千住',
    stationId: 'kitasenju',
    lineName: 'ＪＲ常磐線快速'
  },
  'saitama-kosoku': {
    startStation: '浦和美園',
    endStation: '赤羽岩淵',
    stationId: 'komagome',
    lineName: '東京メトロ南北線'
  },
  // 新規追加路線
  'tokyu-ikegami': {
    startStation: '蒲田',
    endStation: '五反田',
    stationId: 'gotanda',
    lineName: '東急池上線'
  },
  'seibu-ikebukuro': {
    startStation: '小手指',
    endStation: '池袋',
    stationId: 'ikebukuro',
    lineName: '西武池袋線'
  },
  'jr-chuo': {
    startStation: '大月',
    endStation: '新宿',
    stationId: 'shinjuku',
    lineName: 'ＪＲ中央線'
  },
  'tokyu-denentoshi': {
    startStation: '中央林間',
    endStation: '渋谷',
    stationId: 'shibuya',
    lineName: '東急田園都市線'
  },
  'tokyu-toyoko': {
    startStation: '元町・中華街',
    endStation: '渋谷',
    stationId: 'shibuya',
    lineName: '東急東横線・みなとみらい線'
  },
  'jr-tokaido': {
    startStation: '小田原',
    endStation: '品川',
    stationId: 'shinagawa',
    lineName: 'ＪＲ東海道線'
  },
  'tobu-tojo': {
    startStation: '森林公園',
    endStation: '池袋',
    stationId: 'ikebukuro',
    lineName: '東武東上線'
  },
  'yurikamome': {
    startStation: '豊洲',
    endStation: '新橋',
    stationId: 'shimbashi',
    lineName: 'ゆりかもめ'
  },
  'jr-tohoku-saikyo': {
    startStation: '大宮',
    endStation: '池袋',
    stationId: 'ikebukuro',
    lineName: 'ＪＲ埼京線'
  },
  'toyo-kosoku': {
    startStation: '東葉勝田台',
    endStation: '西船橋',
    stationId: 'tokyo',
    lineName: '東葉高速線'
  },
  'nippori-toneri': {
    startStation: '見沼代親水公園',
    endStation: '西日暮里',
    stationId: 'nishinippori',
    lineName: '日暮里・舎人ライナー'
  },
  'sotetsu-main': {
    startStation: '海老名',
    endStation: '横浜',
    stationId: 'yokohama',
    lineName: '相鉄本線'
  },
  'keikyu-main': {
    startStation: '京急久里浜',
    endStation: '品川',
    stationId: 'shinagawa',
    lineName: '京急本線'
  },
  'tokyu-meguro': {
    startStation: '日吉',
    endStation: '目黒',
    stationId: 'meguro',
    lineName: '東急目黒線'
  },
  'jr-sobu': {
    startStation: '千葉',
    endStation: '東京',
    stationId: 'tokyo',
    lineName: 'ＪＲ総武快速線'
  },
  // 横浜市営地下鉄ブルーライン（統合GeoJSON使用）
  'yokohama-blue-north': {
    geojsonKey: 'yokohama-blue',
    startStation: 'あざみ野',
    endStation: '横浜',
    stationId: 'yokohama',
    lineName: '横浜市営地下鉄ブルーライン（あざみ野方面）'
  },
  'yokohama-blue-south': {
    geojsonKey: 'yokohama-blue',
    startStation: '湘南台',
    endStation: '横浜',
    stationId: 'yokohama',
    lineName: '横浜市営地下鉄ブルーライン（湘南台方面）'
  },
  // 京浜東北線（東北本線の線路を使用）
  'keihin-tohoku-north': {
    geojsonKey: 'jr-tohoku',
    startStation: '大宮',
    endStation: '東京',
    stationId: 'tabata',
    lineName: 'ＪＲ京浜東北線',
    offset: 4
  },
  // 京浜東北線（東海道本線の線路を使用）
  'keihin-tohoku-south': {
    geojsonKey: 'jr-tokaido',
    startStation: '東京',
    endStation: '横浜',
    stationId: 'shinagawa',
    lineName: 'ＪＲ京浜東北線',
    offset: 4
  },
  // 根岸線（京浜東北線の一部）
  'jr-negishi': {
    startStation: '大船',
    endStation: '横浜',
    stationId: 'yokohama',
    lineName: 'ＪＲ京浜東北線'
  }
};

// 各路線のデータを保持
const lineData = {};
// 現在選択中の路線ID
let currentLineId = null;

// data.jsから路線データを初期化
function initLineData() {
  if (typeof LOADED_DATA === 'undefined') {
    console.error('LOADED_DATA is not defined');
    return;
  }

  for (const [lineId, config] of Object.entries(LINE_CONFIG)) {
    const station = LOADED_DATA.stations.find(s => s.id === config.stationId);
    if (station && station.lines) {
      const line = station.lines.find(l => l.name === config.lineName);
      if (line) {
        lineData[lineId] = {
          config: config,
          info: line,
          trains: line.trains,
          geojson: null // 後で設定
        };
      }
    }
  }
}

// 終電情報パネルを更新
function updateTrainInfoPanel(lineId) {
  const data = lineData[lineId];
  if (!data || !data.info) return;

  const titleEl = document.querySelector('#train-info h3');
  if (titleEl) {
    const iconSrc = data.info.icon_file || './icons/default.svg';
    titleEl.innerHTML = `<img class="line-icon" src="${iconSrc}" alt="">${data.info.name}`;
    titleEl.style.borderColor = data.info.color;
  }
}

// 時刻を分に変換（24時間超対応）
function timeToMinutes(timeStr) {
  let [h, m] = timeStr.split(':').map(Number);
  // 4時未満は翌日扱い
  if (h < 4) h += 24;
  return h * 60 + m;
}

// 分を時刻文字列に変換
function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}:${m.toString().padStart(2, '0')}`;
}

// 再生機能
let isPlaying = false;
let playInterval = null;

function togglePlay() {
  const btn = document.getElementById('play-btn');
  isPlaying = !isPlaying;

  if (isPlaying) {
    btn.classList.add('playing');
    btn.querySelector('.play-icon').style.display = 'none';
    btn.querySelector('.pause-icon').style.display = 'block';

    playInterval = setInterval(() => {
      const slider = document.getElementById('time-slider');
      let val = parseInt(slider.value) + 1;
      if (val > parseInt(slider.max)) {
        val = parseInt(slider.min);
      }
      slider.value = val;
      updateClock(val);
      updateAllLines(val);
    }, 50);
  } else {
    btn.classList.remove('playing');
    btn.querySelector('.play-icon').style.display = 'block';
    btn.querySelector('.pause-icon').style.display = 'none';
    clearInterval(playInterval);
  }
}

// ズーム機能
function zoomIn() {
  map.zoomIn();
}

function zoomOut() {
  map.zoomOut();
}

// モーダル表示/非表示
function showModal() {
  document.getElementById('modal-overlay').classList.add('visible');
}

function hideModal(event) {
  if (!event || event.target === document.getElementById('modal-overlay')) {
    document.getElementById('modal-overlay').classList.remove('visible');
  }
}

// ESCキーでモーダルを閉じる
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideModal();
    hideTrainInfo();
  }
});

// 終電情報パネル表示/非表示
function showTrainInfo(x, y) {
  const panel = document.getElementById('train-info');
  panel.classList.remove('hidden');

  // クリック位置が指定されていれば、その近くに表示
  if (x !== undefined && y !== undefined) {
    const panelRect = panel.getBoundingClientRect();
    const padding = 20;

    // 画面からはみ出さないように調整
    let left = x - panelRect.width / 2;
    let top = y + padding;

    // 右端チェック
    if (left + panelRect.width > window.innerWidth - padding) {
      left = window.innerWidth - panelRect.width - padding;
    }
    // 左端チェック
    if (left < padding) {
      left = padding;
    }
    // 下端チェック（下にはみ出す場合は上に表示）
    if (top + panelRect.height > window.innerHeight - padding) {
      top = y - panelRect.height - padding;
    }
    // 上端チェック
    if (top < padding) {
      top = padding;
    }

    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
    panel.style.transform = 'none';
  }
}

// パネルがクリックで固定されているか
let isPanelPinned = false;

function hideTrainInfo() {
  document.getElementById('train-info').classList.add('hidden');
  isPanelPinned = false;
}

// パネル外クリックで閉じる（マップクリック直後は無視）
let justClickedMap = false;
document.addEventListener('click', (e) => {
  if (justClickedMap) {
    justClickedMap = false;
    return;
  }
  const panel = document.getElementById('train-info');
  if (!panel.classList.contains('hidden') && !panel.contains(e.target)) {
    hideTrainInfo();
  }
});

// 地図を初期化
const map = new maplibregl.Map({
  container: 'map',
  style: {
    version: 8,
    sources: {
      'osm-tiles': {
        type: 'raster',
        tiles: [
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
        ],
        tileSize: 256,
        attribution: '© OpenStreetMap contributors'
      }
    },
    layers: [
      {
        id: 'osm-tiles',
        type: 'raster',
        source: 'osm-tiles',
        minzoom: 0,
        maxzoom: 19,
        paint: {
          'raster-saturation': -1,
          'raster-brightness-max': 0.3
        }
      }
    ]
  },
  center: [139.95, 35.72],
  zoom: 9.5
});

// 2点間の距離を計算
function distance(p1, p2) {
  const dx = p1[0] - p2[0];
  const dy = p1[1] - p2[1];
  return Math.sqrt(dx * dx + dy * dy);
}

// GeoJSONをLineStringに変換（複数フィーチャーを正しい順序で結合）
function convertToLineString(geojsonData, startCoord) {
  // 全てのセグメントを収集
  const segments = [];
  for (const feature of geojsonData.features) {
    if (feature.geometry.type === 'MultiLineString') {
      for (const line of feature.geometry.coordinates) {
        if (line.length >= 2) segments.push([...line]);
      }
    } else if (feature.geometry.type === 'LineString') {
      if (feature.geometry.coordinates.length >= 2) {
        segments.push([...feature.geometry.coordinates]);
      }
    }
  }

  if (segments.length === 0) return null;
  if (segments.length === 1) {
    return {
      type: 'Feature',
      properties: geojsonData.features[0]?.properties || {},
      geometry: { type: 'LineString', coordinates: segments[0] }
    };
  }

  // 起点座標が指定されていれば、最も近いセグメントから開始
  let startIdx = 0;
  if (startCoord) {
    let minDist = Infinity;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const d1 = distance(startCoord, seg[0]);
      const d2 = distance(startCoord, seg[seg.length - 1]);
      const d = Math.min(d1, d2);
      if (d < minDist) {
        minDist = d;
        startIdx = i;
        // 起点に近い方を先頭にする
        if (d2 < d1) {
          segments[i] = seg.reverse();
        }
      }
    }
  }

  // 開始セグメントを取り出す
  const ordered = [segments.splice(startIdx, 1)[0]];

  // 接続の閾値（これより離れていたら接続しない）
  const CONNECT_THRESHOLD = 0.1; // 約10km

  while (segments.length > 0) {
    const currentEnd = ordered[ordered.length - 1][ordered[ordered.length - 1].length - 1];
    const currentStart = ordered[0][0];

    let bestIdx = -1;
    let bestDist = Infinity;
    let bestReverse = false;
    let bestPrepend = false;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const segStart = seg[0];
      const segEnd = seg[seg.length - 1];

      // 現在の末尾に繋げる
      const d1 = distance(currentEnd, segStart);
      if (d1 < bestDist) { bestDist = d1; bestIdx = i; bestReverse = false; bestPrepend = false; }

      const d2 = distance(currentEnd, segEnd);
      if (d2 < bestDist) { bestDist = d2; bestIdx = i; bestReverse = true; bestPrepend = false; }

      // 現在の先頭に繋げる
      const d3 = distance(currentStart, segEnd);
      if (d3 < bestDist) { bestDist = d3; bestIdx = i; bestReverse = false; bestPrepend = true; }

      const d4 = distance(currentStart, segStart);
      if (d4 < bestDist) { bestDist = d4; bestIdx = i; bestReverse = true; bestPrepend = true; }
    }

    // 閾値を超えていたら終了（離れすぎているセグメントは無視）
    if (bestIdx === -1 || bestDist > CONNECT_THRESHOLD) break;

    let seg = segments.splice(bestIdx, 1)[0];
    if (bestReverse) seg.reverse();

    if (bestPrepend) {
      ordered.unshift(seg);
    } else {
      ordered.push(seg);
    }
  }

  // 全セグメントを1つの配列に結合
  const allCoords = [];
  for (const seg of ordered) {
    if (allCoords.length > 0) {
      // 重複点をスキップ
      const last = allCoords[allCoords.length - 1];
      const first = seg[0];
      if (distance(last, first) < 0.0001) {
        allCoords.push(...seg.slice(1));
      } else {
        allCoords.push(...seg);
      }
    } else {
      allCoords.push(...seg);
    }
  }

  return {
    type: 'Feature',
    properties: geojsonData.features[0]?.properties || {},
    geometry: { type: 'LineString', coordinates: allCoords }
  };
}

// 路線GeoJSONを読み込み・処理
function loadLineGeoJSON(lineId) {
  const config = LINE_CONFIG[lineId];
  if (!config) return null;

  try {
    // GEOJSON_MAPからGeoJSONを取得（geojsonKeyがあればそちらを使用）
    const geojsonKey = config.geojsonKey || lineId;
    const getGeoJSON = GEOJSON_MAP[geojsonKey];
    const rawData = getGeoJSON ? getGeoJSON() : null;
    if (!rawData) {
      console.warn(`GeoJSON not found for: ${geojsonKey} (lineId: ${lineId})`);
      return null;
    }

    // 起点座標を取得
    const startCoord = STATION_COORDS[config.startStation];

    // LineStringに変換（起点座標を渡す）
    const fullLine = convertToLineString(rawData, startCoord);

    // 起点〜終点の区間を切り出す
    const startPoint = turf.point(STATION_COORDS[config.startStation]);
    const endPoint = turf.point(STATION_COORDS[config.endStation]);

    try {
      const sliced = turf.lineSlice(startPoint, endPoint, fullLine);

      // 座標順序を確認：起点が先頭に来るように
      const coords = sliced.geometry.coordinates;
      const firstCoord = coords[0];
      const lastCoord = coords[coords.length - 1];
      const startCoord = STATION_COORDS[config.startStation];

      const distToFirst = distance(startCoord, firstCoord);
      const distToLast = distance(startCoord, lastCoord);

      // 起点が末尾に近い場合は座標を反転
      if (distToLast < distToFirst) {
        sliced.geometry.coordinates = coords.reverse();
      }
      return sliced;
    } catch (e) {
      console.warn(`Slice failed for ${lineId}, using full line:`, e);
      return fullLine;
    }
  } catch (e) {
    console.error(`GeoJSON load error for ${lineId}:`, e);
    return null;
  }
}

// 全路線のGeoJSONを読み込み
function loadAllGeoJSON() {
  for (const lineId of Object.keys(LINE_CONFIG)) {
    if (lineData[lineId]) {
      lineData[lineId].geojson = loadLineGeoJSON(lineId);
    }
  }
}

// 路線レイヤーが初期化済みかどうか
let layersInitialized = false;

// 空のGeoJSON
const emptyGeoJSON = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: []
  }
};

// 路線レイヤーを初期化（全路線分）
function initializeLayers() {
  if (layersInitialized) return;

  // 各路線のレイヤーを作成
  for (const [lineId, data] of Object.entries(lineData)) {
    if (!data.geojson) continue;

    const color = data.info?.color || '#1e90ff';
    const offset = data.config?.offset || 0;

    // 背景（終了区間）レイヤー - 路線色で薄く表示
    map.addSource(`full-${lineId}`, {
      type: 'geojson',
      data: data.geojson
    });
    map.addLayer({
      id: `full-${lineId}`,
      type: 'line',
      source: `full-${lineId}`,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': 3, 'line-opacity': 0.2, 'line-offset': offset }
    });

    // アクティブ区間用ソース
    map.addSource(`active-${lineId}`, {
      type: 'geojson',
      data: emptyGeoJSON
    });

    // グロー効果レイヤー
    map.addLayer({
      id: `glow-${lineId}`,
      type: 'line',
      source: `active-${lineId}`,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': 10, 'line-opacity': 0, 'line-blur': 6, 'line-offset': offset }
    });

    // アクティブ区間レイヤー
    map.addLayer({
      id: `active-${lineId}`,
      type: 'line',
      source: `active-${lineId}`,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': 4, 'line-opacity': 1, 'line-offset': offset }
    });

    // クリックイベント（アクティブ区間）
    map.on('click', `active-${lineId}`, (e) => {
      justClickedMap = true;
      isPanelPinned = true;
      currentLineId = lineId;
      updateTrainInfoPanel(lineId);
      updateTrainList(parseInt(document.getElementById('time-slider').value), lineId);
      showTrainInfo(e.point.x, e.point.y);
    });

    // クリックイベント（背景）
    map.on('click', `full-${lineId}`, (e) => {
      justClickedMap = true;
      isPanelPinned = true;
      currentLineId = lineId;
      updateTrainInfoPanel(lineId);
      updateTrainList(parseInt(document.getElementById('time-slider').value), lineId);
      showTrainInfo(e.point.x, e.point.y);
    });

    // ホバーイベント（アクティブ区間）
    map.on('mouseenter', `active-${lineId}`, (e) => {
      map.getCanvas().style.cursor = 'pointer';
      map.setPaintProperty(`glow-${lineId}`, 'line-opacity', 0.6);
      // PCのみ、固定されていない場合はホバーでパネル表示
      if (!('ontouchstart' in window) && !isPanelPinned) {
        currentLineId = lineId;
        updateTrainInfoPanel(lineId);
        updateTrainList(parseInt(document.getElementById('time-slider').value), lineId);
        showTrainInfo(e.point.x, e.point.y);
      }
    });
    map.on('mouseleave', `active-${lineId}`, () => {
      map.getCanvas().style.cursor = '';
      map.setPaintProperty(`glow-${lineId}`, 'line-opacity', 0);
      // 固定されていない場合のみ閉じる
      if (!isPanelPinned) {
        hideTrainInfo();
      }
    });

    // ホバーイベント（背景）
    map.on('mouseenter', `full-${lineId}`, (e) => {
      map.getCanvas().style.cursor = 'pointer';
      // PCのみ、固定されていない場合はホバーでパネル表示
      if (!('ontouchstart' in window) && !isPanelPinned) {
        currentLineId = lineId;
        updateTrainInfoPanel(lineId);
        updateTrainList(parseInt(document.getElementById('time-slider').value), lineId);
        showTrainInfo(e.point.x, e.point.y);
      }
    });
    map.on('mouseleave', `full-${lineId}`, () => {
      map.getCanvas().style.cursor = '';
      // 固定されていない場合のみ閉じる
      if (!isPanelPinned) {
        hideTrainInfo();
      }
    });
  }

  // 全路線のレイヤー追加後に、駅マーカーを追加（線より上に表示）
  for (const [lineId, data] of Object.entries(lineData)) {
    if (!data.geojson) continue;
    const offset = data.config?.offset || 0;

    try {
      const coords = data.geojson?.geometry?.coordinates;
      if (coords && coords.length > 0) {
        const endCoords = coords[coords.length - 1];
        map.addSource(`terminal-${lineId}`, {
          type: 'geojson',
          data: { type: 'Feature', geometry: { type: 'Point', coordinates: endCoords }, properties: {} }
        });
        map.addLayer({
          id: `terminal-${lineId}`,
          type: 'circle',
          source: `terminal-${lineId}`,
          paint: {
            'circle-radius': 4,
            'circle-color': '#ffffff',
            'circle-opacity': 0.6,
            'circle-translate': [offset, 0]
          }
        });
      }
    } catch (e) {
      console.warn(`Failed to add terminal marker for ${lineId}:`, e);
    }
  }

  layersInitialized = true;
}

// 特定路線のアクティブ区間を更新
function updateLineActive(lineId, slicedLine) {
  if (!layersInitialized) return;

  const source = map.getSource(`active-${lineId}`);
  if (source) {
    source.setData(slicedLine || emptyGeoJSON);
  }
}

// 駅座標からGeoJSON上の位置を取得
function getStationLocation(stationName, geojson) {
  const coords = STATION_COORDS[stationName];
  if (!coords || !geojson) return null;

  const point = turf.point(coords);
  const snapped = turf.nearestPointOnLine(geojson, point, {units: 'kilometers'});
  return snapped.properties.location; // 始点からの距離(km)
}

// 全路線を時刻に応じて更新
function updateAllLines(currentMinutes) {
  if (!layersInitialized) return;

  for (const [lineId, data] of Object.entries(lineData)) {
    if (!data.geojson) continue;
    updateSingleLine(lineId, currentMinutes);
  }

  // 現在選択中の路線があれば終電リストも更新
  if (currentLineId) {
    updateTrainList(currentMinutes, currentLineId);
  }
}

// 単一路線を時刻に応じて更新
// 路線スライス計算のキャッシュ
const lineSliceCache = {};

function updateSingleLine(lineId, currentMinutes) {
  const data = lineData[lineId];
  if (!data || !data.geojson) return;

  // キャッシュキー
  const cacheKey = `${lineId}-${currentMinutes}`;

  // キャッシュがあれば使用
  if (lineSliceCache[cacheKey] !== undefined) {
    updateLineActive(lineId, lineSliceCache[cacheKey]);
    return;
  }

  const geojson = data.geojson;
  const trains = data.trains || [];

  // 終電データがない場合は全線表示
  if (trains.length === 0) {
    lineSliceCache[cacheKey] = geojson;
    updateLineActive(lineId, geojson);
    return;
  }

  // 路線全体の長さを取得
  const totalLength = turf.length(geojson, {units: 'kilometers'});

  // まだ発車していない終電の中で、最も遠くまで行くものを探す
  let furthestLocation = totalLength;
  let furthestDest = null;

  for (const train of trains) {
    const depMin = timeToMinutes(train.dep);
    if (currentMinutes < depMin) {
      let location = getStationLocation(train.dest, geojson);
      // 直通先など、座標が見つからない場合は路線の始点（=全区間カバー）として扱う
      if (location === null) {
        location = 0;
      }
      if (location < furthestLocation) {
        furthestLocation = location;
        furthestDest = train.dest;
      }
    }
  }

  // 表示する路線を決定
  let result;
  if (furthestDest === null) {
    result = emptyGeoJSON;
  } else if (furthestLocation <= totalLength * 0.05) {
    result = geojson;
  } else {
    try {
      result = turf.lineSliceAlong(geojson, furthestLocation, totalLength, {units: 'kilometers'});
    } catch (e) {
      console.error(`Slice error for ${lineId}:`, e);
      result = geojson;
    }
  }

  // キャッシュに保存
  lineSliceCache[cacheKey] = result;
  updateLineActive(lineId, result);
}

// 終電リストUIを更新
function updateTrainList(currentMinutes, lineId) {
  const listEl = document.getElementById('train-list');
  listEl.innerHTML = '';

  const data = lineData[lineId];
  if (!data || !data.trains) return;

  // 発車時刻順にソート（早い順）
  const sortedTrains = [...data.trains].sort((a, b) => {
    return timeToMinutes(a.dep) - timeToMinutes(b.dep);
  });

  for (const train of sortedTrains) {
    const depMin = timeToMinutes(train.dep);
    const isEnded = currentMinutes >= depMin;

    const div = document.createElement('div');
    div.className = 'train-item';
    if (isEnded) div.className += ' ended';
    div.innerHTML = `<span class="dest">${train.dest}<span class="suffix">行き</span></span><span class="time">${train.dep}<span class="suffix">発</span></span>`;
    listEl.appendChild(div);
  }
}

// 時刻表示を更新
function updateClock(minutes) {
  document.getElementById('clock').textContent = minutesToTime(minutes);
}

// デバウンス関数
function debounce(func, wait) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

// スライダーイベント
const slider = document.getElementById('time-slider');
const debouncedUpdateLines = debounce((minutes) => {
  updateAllLines(minutes);
}, 50);

slider.addEventListener('input', () => {
  const minutes = parseInt(slider.value);
  updateClock(minutes);
  debouncedUpdateLines(minutes);
});

// 初期化
map.on('load', () => {
  // data.jsから路線データを取得
  initLineData();

  // 全路線のGeoJSONを読み込み
  loadAllGeoJSON();

  // レイヤーを初期化
  initializeLayers();

  // 初期表示
  updateClock(1380);
  updateAllLines(1380);

  // 全路線が見えるようにフィット
  const allCoords = [];
  for (const data of Object.values(lineData)) {
    if (data.geojson && data.geojson.geometry && data.geojson.geometry.coordinates) {
      allCoords.push(...data.geojson.geometry.coordinates);
    }
  }
  if (allCoords.length > 0) {
    const allPoints = turf.featureCollection(allCoords.map(c => turf.point(c)));
    const bounds = turf.bbox(allPoints);
    map.fitBounds(bounds, { padding: 80 });
  }
});
