// 岱顶与十八盘游览模型。局部坐标和高差经过压缩。
// 坐标系：+X 东（东海日出），-X 西（飞龙岩/仙人桥），-Z 北（最高峰玉皇顶），+Z 南（十八盘仰望正面），+Y 海拔高程

// 以景点读数和极顶碑刻作分段插值，仅供虚拟游览。
const elevations = [[42, 1150], [114, 1390], [142, 1460], [156, 1490],
  [167, 1510], [178, 1520], [179, 1524], [193.2, 1545]];

export function worldYToAltitude(y) {
  const i = elevations.findIndex(([height]) => height >= y);
  const end = i < 0 ? elevations.length - 1 : Math.max(1, i);
  const [a, from] = elevations[end - 1], [b, to] = elevations[end];
  return Math.round(from + (to - from) * (y - a) / (b - a));
}

// 平台的入口、出口分别设高程点，门洞内保持水平。
export const MAIN_TRAIL_POINTS = [
  { x: -6, y: 46, z: 204, width: 4.6 },
  { x: -5.9, y: 46, z: 202, width: 4.6 },
  { x: -4.5, y: 63.5, z: 172, width: 4.1 },
  { x: -2.6, y: 84, z: 141, width: 4.7 },
  { x: -2.4, y: 84, z: 139, width: 4.7 },
  { x: -1, y: 112, z: 100, width: 4.2 },
  { x: 0, y: 142, z: 63.7, width: 5.8 },
  { x: 0, y: 142, z: 56, width: 3.5 },
  { x: 0, y: 142, z: 44, width: 3.5 },
  { x: 0, y: 142, z: 37, width: 5.5 },
  { x: 6, y: 144, z: 32.5, width: 5.6 },
  { x: 14.2, y: 145.2, z: 29.8, width: 5.6 },
  { x: 36, y: 148.6, z: 23.6, width: 6.3 },
  { x: 51, y: 151, z: 19.4, width: 5.8 },
  { x: 56, y: 151.8, z: 16.7, width: 5.4 },
  { x: 57.5, y: 154.5, z: 8, width: 4.6 },
  { x: 50, y: 158.5, z: -3, width: 4.8 },
  { x: 34, y: 165, z: -13, width: 4.8 },
  { x: 30.2, y: 167, z: -14.8, width: 4.5 },
  { x: 21, y: 167, z: -20, width: 4.5 },
  { x: 15, y: 167, z: -22, width: 4.4 },
  { x: 8.5, y: 170, z: -29, width: 4.4 },
  { x: 8, y: 173, z: -39, width: 4.4 },
  { x: 13, y: 176, z: -47, width: 4.6 },
  { x: 23, y: 179, z: -52.6, width: 4.8 },
  { x: 25, y: 179, z: -54, width: 4.8 },
  { x: 26.3, y: 179, z: -57.5, width: 4.6 },
  { x: 25.5, y: 181, z: -61, width: 4.4 },
  { x: 22.4, y: 184, z: -64, width: 4.5 },
  { x: 17, y: 184, z: -69, width: 4.5 },
  { x: 14, y: 184, z: -71, width: 4.6 },
  { x: 4, y: 190, z: -76.4, width: 4.6 },
  { x: 0.55, y: 193.2, z: -80.2, width: 4.8 },
  { x: 0, y: 193.2, z: -82.1, width: 5.6 },
];

export const BIXIA_TRAIL_POINTS = [
  { x: 56, y: 151.8, z: 16.7, width: 5.2 },
  { x: 66, y: 153.3, z: 19.6, width: 4.9 },
  { x: 74, y: 154.7, z: 19.5, width: 4.7 },
  { x: 79, y: 155.5, z: 16.5, width: 4.4 },
  { x: 80, y: 156, z: 12.4, width: 3.6 },
];

export const RIGUAN_TRAIL_POINTS = [
  { x: 25, y: 179, z: -54, width: 4.6 },
  { x: 34, y: 179, z: -52.5, width: 4.6 },
  { x: 40, y: 179, z: -52.6, width: 4.5 },
  { x: 54, y: 178, z: -55.7, width: 4.1 },
  { x: 69, y: 177, z: -59, width: 4 },
  { x: 82, y: 177.8, z: -57, width: 4.2 },
  { x: 94, y: 178, z: -55, width: 5 },
];

export const TERRAIN_PLATFORMS = [
  // 十八盘起点观云台
  { cx: -6, cz: 205, rx: 9, rz: 8, y: 45.6, falloff: 14 },
  // 升仙坊缓台
  { cx: -2.5, cz: 140, rx: 5.5, rz: 5.5, y: 83.6, falloff: 9 },
  // 仙人桥南侧观桥岩坪
  { cx: -73, cz: 153, rx: 6, rz: 6, y: 112.0, falloff: 10 },
  // 南天门城台台基
  { cx: 0, cz: 50, rx: 14, rz: 12, y: 141.6, falloff: 14 },
  // 南天门西翼配殿台基（西移避开主城楼，防止拉高主城门地面）
  { cx: -26, cz: 49, rx: 13, rz: 6, y: 145.6, falloff: 11 },
  { cx: 80, cz: -10, rx: 21, rz: 24, y: 155.5, falloff: 16 },
  // 大观峰唐摩崖前瞻仰广场台基
  { cx: 27.5, cz: -23.5, rx: 11.5, rz: 7.5, y: 166.5, falloff: 13 },
  // 五岳独尊景观广场
  { cx: 32.5, cz: -56.5, rx: 9.5, rz: 7.5, y: 178.5, falloff: 13 },
  // 孔子小天下处石坪
  { cx: 19.8, cz: -69.5, rx: 6.5, rz: 5.5, y: 183.5, falloff: 10 },
  // 玉皇顶最高极顶台基
  { cx: 0, cz: -95, rx: 15.5, rz: 14.5, y: 192.5, falloff: 16 },
  // 日观峰拱北石观日悬崖台
  { cx: 101.5, cz: -56, rx: 9.5, rz: 8.5, y: 177.5, falloff: 12 },
];

// 台基周围的地形开挖范围，以局部坐标表示。
export const BUILDING_EXCAVATIONS = [
  // 1. 南天门城楼及南北石坪 (floorY = 142.0)
  { cx: 0.0, cz: 49.5, rx: 12.6, rz: 11.8, rotY: 0.0, floorY: 142.0, slopeX: 0, slopeZ: 0 },
  // 2. 南天门西翼红墙与两座配殿 (floorY = 146.4)
  { cx: -25.5, cz: 49.5, rx: 14.2, rz: 6.2, rotY: 0.0, floorY: 146.4, slopeX: 0, slopeZ: 0 },
  {
    cx: 35.5,
    cz: 20.2,
    rx: 24.5,
    rz: 9.6,
    rotY: 0.275, // 与天街走向完全平行！局部 X 沿街向东，局部 Z 朝南向街面
    floorY: 148.55,
    slopeX: 0.148, // 每向东 1m 升高 0.148m，严丝合缝匹配天街坡度！
    slopeZ: 0.0,
  },
  { cx: 80.0, cz: -11.2, rx: 19.8, rz: 22.8, rotY: 0.0, floorY: 156.0, slopeX: 0, slopeZ: 0 },
  // 5. 大观峰唐摩崖前条石瞻仰广场 (南起 -17，北抵摩崖矮墙 -29.2，地面 167.0m)
  { cx: 28.0, cz: -23.2, rx: 11.2, rz: 6.2, rotY: -0.14, floorY: 167.0, slopeX: 0, slopeZ: 0 },
  // 6. 五岳独尊条石观景台 (地面 179.0m)
  { cx: 32.5, cz: -56.5, rx: 7.5, rz: 6.0, rotY: 0.0, floorY: 179.0, slopeX: 0, slopeZ: 0 },
  // 7. 孔子小天下处石坪 (地面 184.0m)
  { cx: 19.8, cz: -69.5, rx: 5.2, rz: 4.5, rotY: 0.0, floorY: 184.0, slopeX: 0, slopeZ: 0 },
  // 8. 玉皇顶最高极顶条石城台 (地面 193.2m)
  { cx: 0.0, cz: -95.0, rx: 14.5, rz: 13.6, rotY: 0.0, floorY: 193.2, slopeX: 0, slopeZ: 0 },
  // 9. 日观峰拱北石半圆条石观日台 (地面 178.0m)
  { cx: 101.5, cz: -56.0, rx: 8.2, rz: 8.0, rotY: 0.0, floorY: 178.0, slopeX: 0, slopeZ: 0 },
];

// 自动登岱巡礼运镜节点
export const PILGRIMAGE_TOUR_KEYFRAMES = [
  { pos: [-7.5, 55.5, 214], look: [-1.0, 128, 80], spotId: 'shibapan' },
  { pos: [-4.6, 76.5, 166], look: [-0.5, 134, 62], spotId: 'shibapan' },
  { pos: [-0.8, 132.0, 95], look: [0, 151, 50], spotId: 'nantianmen' },
  { pos: [-4.6, 146.5, 85], look: [0, 151.5, 50], spotId: 'nantianmen' },
  { pos: [-2.7, 148.5, 38.6], look: [28, 150.2, 21], spotId: 'tianjie' },
  { pos: [61, 183, 49], look: [80, 162, -10], spotId: 'bixiaci' },
  { pos: [22.5, 174.5, -3.5], look: [29.0, 174.2, -33.5], spotId: 'tangmoya' },
  { pos: [28.5, 182.15, -51.5], look: [37.2, 181.35, -58.2], spotId: 'wuyueduzun' },
  { pos: [18.5, 204.5, -58.5], look: [-1.0, 196.2, -94.0], spotId: 'yuhuangding' },
  { pos: [93.5, 182.5, -43.8], look: [111.0, 182.6, -57.9], spotId: 'gongbeishi' },
];

// 十个经典胜景精选摄影机位
export const SCENIC_SPOTS = {
  overview: {
    id: 'overview',
    name: '岱嶽全覽',
    shortSeal: '岱',
    altitude: '極頂碑刻 1545 米',
    title: '五嶽之首 · 拔地通天',
    verse: '「會當凌絕頂，一覽眾山小。」—— 杜甫《望嶽》',
    desc: '泰山屬太古代斷塊掀斜抬升山體，南坡斷層陡立千仞，十八盤如天梯劈開飛龍巖與翔鳳嶺，直抵雲端岱頂宮闕群。',
    camPos: [40, 214, 246],
    target: [16, 148, -12],
    poiPos: null,
  },
  shibapan: {
    id: 'shibapan',
    name: '十八盤天梯',
    shortSeal: '盤',
    altitude: '海拔 1150 — 1460 米',
    title: '泰山十八盤 · 升仙坊與迎客松',
    verse: '「緊十八，慢十八，不緊不慢又十八。」',
    desc: '夾於飛龍巖與翔鳳嶺深澗之間，一千六百餘級花崗巖條石階如銀鏈倒掛。中立「升仙坊」，東崖石縫斜出蒼勁「望人松」。',
    camPos: [-4.8, 73.2, 174.0],
    target: [-1, 131.0, 56.0],
    poiPos: [-2.5, 93.5, 140.0],
  },
  nantianmen: {
    id: 'nantianmen',
    name: '南天門摩空',
    shortSeal: '門',
    altitude: '海拔 1460 米',
    title: '南天門 · 摩空閣',
    verse: '「門闢九霄，仰步三天勝蹟；階崇萬級，俯臨千嶂奇觀。」',
    desc: '創建於元代中統年間，坐北朝南鎖住山口咽喉。下築條石半圓券洞，上建朱紅城樓「摩空閣」，覆黃琉璃瓦重檐歇山頂。',
    camPos: [-4.6, 146.5, 85],
    target: [0, 149.4, 50],
    poiPos: [0.0, 164.5, 50.0],
  },
  xianrenqiao: {
    id: 'xianrenqiao',
    name: '仙人橋奇石',
    shortSeal: '橋',
    altitude: '海拔約 1390 米',
    title: '仙人橋 · 三石懸空',
    verse: '「雙巖夾深澗，三石架仙橋；下臨千丈壑，雲氣日夜飄。」',
    desc: '位於飛龍巖西側萬丈裂谷豁口，三塊碩大太古花崗巖巨石順節理崩落時奇妙相互抵撐，凌空橫跨深淵之上，鬼斧神工。',
    camPos: [-73.0, 117.5, 153.5],
    target: [-78.5, 113.5, 121.5],
    poiPos: [-78.0, 122.0, 122.0],
  },
  tianjie: {
    id: 'tianjie',
    name: '天街盤龍坊',
    shortSeal: '街',
    altitude: '海拔約 1475 米',
    title: '天上街市 · 盤龍石坊',
    verse: '「天街似水雲初靜，疑是蓬萊第一重。」',
    desc: '出南天門東折即入天街，入口立四柱三間三樓沖天盤龍石牌坊。北依懸崖錯落紅牆青瓦古肆茶樓，南臨雲海萬丈深淵。',
    camPos: [-2.7, 148.5, 38.6],
    target: [17.2, 148.6, 27.6],
    poiPos: [14.2, 155.8, 29.8],
  },
  bixiaci: {
    id: 'bixiaci',
    name: '碧霞金闕',
    shortSeal: '祠',
    altitude: '海拔約 1490 米',
    title: '碧霞祠 · 銅瓦大殿',
    verse: '「金闕凌紫霧，銅瓦映朝陽。」',
    desc: '始建於宋真宗大中祥符元年，高山道教宮觀傑作。紅牆重臺層遞而上，正殿覆銅瓦，配殿覆鐵瓦，晨光下泛着古銅光澤。',
    camPos: [61, 183, 49],
    target: [80, 162, -10],
    poiPos: [80.0, 177.5, -24.5],
  },
  tangmoya: {
    id: 'tangmoya',
    name: '唐摩崖大觀',
    shortSeal: '碑',
    altitude: '海拔約 1510 米',
    title: '大觀峰 · 唐摩崖《紀泰山銘》',
    verse: '「壁立萬仞，置身霄漢；石上史書，冠絕華夏。」',
    desc: '削壁高聳數十米，唐玄宗開元十四年封禪御書《紀泰山銘》摩崖巨碑耀映金光，旁刻歷代「壁立萬仞」「置身霄漢」等朱紅題刻。',
    camPos: [22.5, 174.5, -3.5],
    target: [29.0, 174.2, -33.5],
    poiPos: [29.5, 186.5, -33.5],
  },
  wuyueduzun: {
    id: 'wuyueduzun',
    name: '五嶽獨尊',
    shortSeal: '尊',
    altitude: '海拔約 1524 米',
    title: '五嶽獨尊 · 昂頭天外',
    verse: '「五嶽獨尊昭日月，昂頭天外揖風雲。」',
    desc: '雙拼垂直節理花崗巖立石，左刻清光緒丁未玉構題「五嶽獨尊」，右刻「昂頭天外」，與蒼松、群峰、雲海共構五元紙幣傳世畫卷。',
    camPos: [28.5, 182.15, -51.5],
    target: [37.2, 181.35, -58.2],
    poiPos: [37.5, 186.5, -58.5],
  },
  yuhuangding: {
    id: 'yuhuangding',
    name: '玉皇極頂',
    shortSeal: '頂',
    altitude: '極頂碑刻 1545 米',
    title: '玉皇頂 · 泰山極頂與古登封臺',
    verse: '「振衣千仞岡，俯仰天地寬；歷代封禪處，極頂拜天壇。」',
    desc: '泰山最高峰，巨石攢簇如蓮托起條石高臺與玉皇廟。院心石欄護衛「泰山極頂 1545米」石碑，西南側存帝王祭天「古登封臺」。',
    camPos: [18.5, 204.5, -58.5],
    target: [-1.0, 196.2, -94.0],
    poiPos: [0.0, 206.8, -95.0],
  },
  gongbeishi: {
    id: 'gongbeishi',
    name: '拱北觀日',
    shortSeal: '日',
    altitude: '海拔約 1520 米',
    title: '日觀峰 · 拱北石（探海石）旭日東昇',
    verse: '「一石斜刺扶桑海，萬道金光破曉來。」',
    desc: '日觀峰東北懸崖之巔，一塊修長花崗巖巨石以近三十度仰角凌空斜挑東海雲濤，似拱手北望、又若探海迎日，為岱頂觀日第一勝境。',
    camPos: [93.5, 182.5, -43.8],
    target: [111.0, 182.6, -57.9],
    poiPos: [107.0, 186.5, -60.0],
  },
};

// Trail-side entry points and look directions, independent of the aerial cameras.
export const WALK_STARTS = {
  shibapan: [-4.5, 172, -2.5, 140, 0.64],
  nantianmen: [0, 62, 0, 50, 0.18],
  xianrenqiao: [-73, 153, -78, 122, 0.02],
  tianjie: [5.5, 32.7, 14.2, 29.8, 0.26],
  bixiaci: [80, 15, 80, -18, 0.16],
  tangmoya: [29, -18, 32, -33.5, 0.34],
  wuyueduzun: [29, -53, 37.2, -58.2, 0.05],
  yuhuangding: [0, -83.4, 0, -95, 0.13],
  gongbeishi: [97, -53, 110, -61, 0.14],
};
