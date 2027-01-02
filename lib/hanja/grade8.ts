import { CATALOG_8 } from "./catalog";
import { HANJA, type Hanja, type HanjaBasic, type HanjaWord } from "./data";
import { HANJA_6, HANJA_6B } from "./grade6";
import { HANJA_7, HANJA_7B } from "./grade7";

/** 급수 표에 없는 글자(필순 예시 犬)의 훈·음 */
export const EXTRA: HanjaBasic[] = [
  { char: "犬", hun: "개", eum: "견" },
];

const STROKES: Record<string, number> = {
  一: 1, 二: 2, 三: 3, 四: 5, 五: 4, 六: 4, 七: 2, 八: 2, 九: 2, 十: 2, 萬: 13,
  日: 4, 月: 4, 火: 4, 水: 4, 木: 4, 金: 8, 土: 3, 東: 8, 西: 6, 南: 9, 北: 5, 中: 4, 外: 5,
  父: 4, 母: 5, 兄: 5, 弟: 7, 寸: 3, 女: 3, 人: 2, 學: 16, 校: 10, 敎: 11, 室: 9, 先: 6, 生: 5, 門: 8,
  大: 3, 韓: 17, 民: 5, 國: 11, 王: 4, 軍: 9, 小: 3, 長: 8, 白: 5, 靑: 8, 山: 3, 年: 6,
  犬: 4,
};

const w = (word: string, hanja: string, meaning: string): HanjaWord => ({ word, hanja, meaning });

/** 기본 12자 밖의 글자에 붙이는 어린이용 설명과 낱말 */
const MORE: Record<string, { story: string; words: HanjaWord[] }> = {
  四: { story: "네모난 방 안에 다리 두 개가 있어요. 넷을 뜻해요.", words: [w("사월", "四月", "한 해의 넷째 달"), w("사방", "四方", "동서남북 네 방향")] },
  五: { story: "위아래 가로줄 사이에 엇갈린 줄이 있어요. 다섯이에요.", words: [w("오월", "五月", "한 해의 다섯째 달"), w("오일", "五日", "닷새")] },
  六: { story: "지붕 아래 다리 두 개. 여섯을 뜻해요.", words: [w("유월", "六月", "한 해의 여섯째 달")] },
  七: { story: "가로줄을 세로줄이 꺾으며 지나가요. 일곱이에요.", words: [w("칠월", "七月", "한 해의 일곱째 달"), w("칠석", "七夕", "음력 칠월 칠일")] },
  八: { story: "양쪽으로 갈라지는 모양이에요. 여덟을 뜻해요.", words: [w("팔월", "八月", "한 해의 여덟째 달")] },
  九: { story: "팔을 길게 구부린 모양이에요. 아홉이에요.", words: [w("구월", "九月", "한 해의 아홉째 달")] },
  十: { story: "가로와 세로가 만나요. 열을 뜻해요.", words: [w("십일", "十日", "열흘"), w("시월", "十月", "한 해의 열째 달")] },
  萬: { story: "아주아주 큰 수, 만(10000)을 뜻해요.", words: [w("만세", "萬歲", "기쁠 때 외치는 말"), w("만일", "萬一", "혹시")] },
  東: { story: "나무(木) 사이로 해(日)가 떠올라요. 해가 뜨는 쪽, 동쪽이에요.", words: [w("동해", "東海", "우리나라 동쪽 바다"), w("동대문", "東大門", "서울 동쪽의 큰 문")] },
  西: { story: "해가 지는 쪽, 서쪽이에요.", words: [w("서해", "西海", "우리나라 서쪽 바다"), w("동서", "東西", "동쪽과 서쪽")] },
  南: { story: "따뜻한 남쪽을 뜻해요.", words: [w("남대문", "南大門", "서울 남쪽의 큰 문")] },
  北: { story: "두 사람이 등을 돌리고 앉은 모양이에요. 북쪽이에요.", words: [w("북극", "北極", "지구의 맨 위"), w("남북", "南北", "남쪽과 북쪽")] },
  中: { story: "네모 한가운데를 줄이 꿰뚫어요. 가운데예요.", words: [w("중심", "中心", "한가운데"), w("중학교", "中學校", "초등학교 다음 학교")] },
  外: { story: "저녁(夕)에 점을 치러 밖으로 나가요. 바깥이에요.", words: [w("외출", "外出", "밖에 나감"), w("외국", "外國", "다른 나라")] },
  父: { story: "손에 도끼를 든 힘센 아빠 모양이에요.", words: [w("부모", "父母", "아버지와 어머니"), w("부자", "父子", "아버지와 아들")] },
  母: { story: "아기를 안고 젖을 주는 엄마 모양이에요.", words: [w("모녀", "母女", "엄마와 딸"), w("부모", "父母", "아버지와 어머니")] },
  兄: { story: "입(口)을 크게 벌려 동생을 부르는 형이에요.", words: [w("형제", "兄弟", "형과 아우")] },
  弟: { story: "줄을 차례로 감은 모양이에요. 차례가 뒤인 아우예요.", words: [w("형제", "兄弟", "형과 아우"), w("제자", "弟子", "가르침을 받는 사람")] },
  寸: { story: "손목에서 맥이 뛰는 곳까지, 한 마디예요.", words: [w("삼촌", "三寸", "아빠나 엄마의 남자 형제"), w("사촌", "四寸", "삼촌의 아이")] },
  女: { story: "무릎을 꿇고 다소곳이 앉은 여자 모양이에요.", words: [w("여자", "女子", "여성"), w("모녀", "母女", "엄마와 딸")] },
  學: { story: "아이(子)가 지붕 아래에서 두 손으로 배우는 모양이에요.", words: [w("학교", "學校", "공부하는 곳"), w("학생", "學生", "배우는 사람")] },
  校: { story: "나무(木)로 지은 배움터, 학교예요.", words: [w("학교", "學校", "공부하는 곳"), w("교문", "校門", "학교의 문")] },
  敎: { story: "아이(子)에게 회초리(攵)를 들고 가르치는 모양이에요.", words: [w("교실", "敎室", "공부하는 방"), w("교육", "敎育", "가르쳐 기름")] },
  室: { story: "지붕(宀) 아래 사람이 머무는 방이에요.", words: [w("교실", "敎室", "공부하는 방"), w("거실", "居室", "가족이 모이는 방")] },
  先: { story: "발이 사람보다 먼저 나가요. 먼저예요.", words: [w("선생", "先生", "가르치는 분"), w("선두", "先頭", "맨 앞")] },
  生: { story: "땅(土)에서 새싹이 돋아나요. 나다, 살다예요.", words: [w("학생", "學生", "배우는 사람"), w("생일", "生日", "태어난 날")] },
  門: { story: "양쪽으로 여는 문 두 짝이에요.", words: [w("대문", "大門", "집의 큰 문"), w("교문", "校門", "학교의 문")] },
  大: { story: "사람이 팔다리를 크게 벌렸어요. 크다예요.", words: [w("대문", "大門", "집의 큰 문"), w("대한민국", "大韓民國", "우리나라")] },
  韓: { story: "우리나라 이름 '한'에 쓰는 글자예요.", words: [w("한국", "韓國", "우리나라"), w("대한민국", "大韓民國", "우리나라")] },
  民: { story: "나라를 이루는 많은 사람들, 백성이에요.", words: [w("국민", "國民", "나라의 사람들"), w("민속", "民俗", "옛날부터 내려온 생활")] },
  國: { story: "울타리(口) 안에서 창(戈)을 들고 땅을 지켜요. 나라예요.", words: [w("한국", "韓國", "우리나라"), w("국기", "國旗", "나라의 깃발")] },
  王: { story: "하늘, 사람, 땅을 하나로 잇는 임금이에요.", words: [w("왕자", "王子", "임금의 아들"), w("국왕", "國王", "나라의 임금")] },
  軍: { story: "수레(車)를 덮고 둘러싼 군사들이에요.", words: [w("군인", "軍人", "나라를 지키는 사람")] },
  小: { story: "작은 점 세 개. 작다예요.", words: [w("소인국", "小人國", "아주 작은 사람들의 나라"), w("대소", "大小", "크고 작음")] },
  長: { story: "머리카락이 긴 어른 모양이에요. 길다, 어른이에요.", words: [w("교장", "校長", "학교의 어른"), w("장남", "長男", "맏아들")] },
  白: { story: "햇빛이 하얗게 빛나요. 희다예요.", words: [w("백설", "白雪", "하얀 눈"), w("흑백", "黑白", "검정과 하양")] },
  靑: { story: "새싹처럼 파랗고 푸른 색이에요.", words: [w("청색", "靑色", "푸른색"), w("청년", "靑年", "젊은 사람")] },
  年: { story: "벼를 짊어진 사람. 벼는 한 해에 한 번 거둬요. 해예요.", words: [w("일년", "一年", "한 해"), w("내년", "來年", "다음 해")] },
  犬: { story: "큰 대(大)에 점 하나, 개예요.", words: [w("애견", "愛犬", "사랑하는 개")] },
};

const BASIC = new Map([...CATALOG_8, ...EXTRA].map((h) => [h.char, h]));

/** 8급 다음 급수의 글자 표. 배우는 순서대로 */
export const LATER_HANJA = [HANJA_7B, HANJA_7, HANJA_6B, HANJA_6];

const LATER = new Map(LATER_HANJA.flat().map((h) => [h.char, h]));

/** 한 글자의 학습 정보. 기본 12자와 그 뒤 급수(7급Ⅱ~6급)는 그 표의 내용을, 나머지는 8급 표와 위 설명을 쓴다. */
export function hanjaOf(char: string): Hanja | null {
  const built = HANJA.find((h) => h.char === char) ?? LATER.get(char);
  if (built) return built;
  const b = BASIC.get(char);
  if (!b) return null;
  const more = MORE[char];
  return { ...b, strokes: STROKES[char] ?? 0, story: more?.story ?? "", words: more?.words ?? [] };
}

export function hanjaList(chars: string): Hanja[] {
  return [...chars].map(hanjaOf).filter((h): h is Hanja => !!h);
}

export const GRADE8 = new Set(CATALOG_8.map((h) => h.char));

export type UnitKind = "grade8" | "grade7b" | "grade7" | "grade6b" | "grade6" | "dad";

/** 배우는 급수. 앞에서부터 차례로 나온다. */
export const GRADES: { kind: UnitKind; name: string; chars: Set<string> }[] = [
  { kind: "grade8", name: "8급", chars: GRADE8 },
  { kind: "grade7b", name: "7급Ⅱ", chars: new Set(HANJA_7B.map((h) => h.char)) },
  { kind: "grade7", name: "7급", chars: new Set(HANJA_7.map((h) => h.char)) },
  { kind: "grade6b", name: "6급Ⅱ", chars: new Set(HANJA_6B.map((h) => h.char)) },
  { kind: "grade6", name: "6급", chars: new Set(HANJA_6.map((h) => h.char)) },
];

/** 공부할 급수. all이면 8급부터 차례로 모두 */
export type GradeChoice = "all" | Exclude<UnitKind, "dad">;

/** 학습 지도의 한 칸 */
export type Unit = {
  id: string;
  title: string;
  emoji: string;
  chars: string;
  kind: UnitKind;
};

/**
 * 8급 50자를 함께 배우면 좋은 것끼리 묶은 순서.
 * 크기·길이 묶음에는 짝을 맞추려고 8급이 아닌 短(6급Ⅱ)을 넣었고, 大는 大韓民國에도 한 번 더 나온다.
 * id는 아빠 추천의 자리(after_unit)로 DB에 저장되므로 바꾸거나 지우지 않는다.
 */
export const GRADE8_UNITS: Unit[] = [
  { id: "num1", title: "숫자 ①", emoji: "🔢", chars: "一二三四五", kind: "grade8" },
  { id: "num2", title: "숫자 ②", emoji: "🔢", chars: "六七八九十", kind: "grade8" },
  { id: "week", title: "요일", emoji: "📅", chars: "日月火水木金土", kind: "grade8" },
  { id: "dir", title: "방향", emoji: "🧭", chars: "東西南北", kind: "grade8" },
  { id: "family", title: "가족", emoji: "👨‍👩‍👧", chars: "父母兄弟", kind: "grade8" },
  { id: "school", title: "학교", emoji: "🏫", chars: "學校敎室先生", kind: "grade8" },
  { id: "country", title: "우리나라", emoji: "🇰🇷", chars: "大韓民國", kind: "grade8" },
  { id: "size", title: "크기·길이", emoji: "📏", chars: "大中小長短", kind: "grade8" },
  { id: "people", title: "사람", emoji: "🧑", chars: "人女王軍", kind: "grade8" },
  { id: "count", title: "수와 단위", emoji: "🧮", chars: "萬寸年", kind: "grade8" },
  { id: "nature", title: "문밖 풍경", emoji: "🌳", chars: "門外靑山白", kind: "grade8" },
];

/** 7급Ⅱ 50자. 8급을 마친 뒤에 이어진다. 위치 묶음에는 짝을 맞추려고 8급의 中, 外를 한 번 더 넣었다. id를 바꾸거나 지우지 않는 것은 8급과 같다. */
export const GRADE7B_UNITS: Unit[] = [
  { id: "pos", title: "위치", emoji: "📍", chars: "上中下左右前後內外", kind: "grade7b" },
  { id: "body", title: "몸", emoji: "💪", chars: "手足力立", kind: "grade7b" },
  { id: "name", title: "식구와 이름", emoji: "🏷️", chars: "男子孝姓名", kind: "grade7b" },
  { id: "time", title: "시간", emoji: "⏰", chars: "時間午每世", kind: "grade7b" },
  { id: "town", title: "우리 동네", emoji: "🏘️", chars: "家市場道方", kind: "grade7b" },
  { id: "sky", title: "강과 하늘", emoji: "🌊", chars: "江海空氣", kind: "grade7b" },
  { id: "ride", title: "탈것", emoji: "🚗", chars: "自動車電", kind: "grade7b" },
  { id: "work", title: "일과 물건", emoji: "🛠️", chars: "工事農物", kind: "grade7b" },
  { id: "talk", title: "말과 글", emoji: "💬", chars: "話記答漢", kind: "grade7b" },
  { id: "right", title: "바른 마음", emoji: "💛", chars: "正直不", kind: "grade7b" },
  { id: "living", title: "편안한 생활", emoji: "🍚", chars: "安全平食活", kind: "grade7b" },
];

/** 7급 50자. 7급Ⅱ를 마친 뒤에 이어진다. id를 바꾸거나 지우지 않는 것은 8급과 같다. */
export const GRADE7_UNITS: Unit[] = [
  { id: "land", title: "하늘과 땅", emoji: "🌏", chars: "天地川夕", kind: "grade7" },
  { id: "season", title: "계절", emoji: "🍂", chars: "春夏秋冬", kind: "grade7" },
  { id: "plant", title: "풀과 나무", emoji: "🌸", chars: "花草林植", kind: "grade7" },
  { id: "number", title: "큰 수와 셈", emoji: "💯", chars: "百千算數", kind: "grade7" },
  { id: "move", title: "오고 가기", emoji: "🚪", chars: "出入來登", kind: "grade7" },
  { id: "village", title: "마을", emoji: "🏡", chars: "邑里洞村住所", kind: "grade7" },
  { id: "elder", title: "어른과 아이", emoji: "👵", chars: "夫祖主老少育", kind: "grade7" },
  { id: "heart", title: "몸과 마음", emoji: "💗", chars: "口面心命", kind: "grade7" },
  { id: "writing", title: "글과 노래", emoji: "🎵", chars: "文字語問紙歌", kind: "grade7" },
  { id: "rest", title: "쉬는 시간", emoji: "🌿", chars: "休便有然", kind: "grade7" },
  { id: "look", title: "빛깔과 모습", emoji: "🎨", chars: "色同重旗", kind: "grade7" },
];

/** 6급Ⅱ 75자. 7급을 마친 뒤에 이어진다. 短은 8급의 크기·길이 묶음에도 나온다. id를 바꾸거나 지우지 않는 것은 8급과 같다. */
export const GRADE6B_UNITS: Unit[] = [
  { id: "weather", title: "날씨와 빛", emoji: "🌈", chars: "風雪光明淸", kind: "grade6b" },
  { id: "when", title: "어제와 오늘", emoji: "🗓️", chars: "昨今始新現代", kind: "grade6b" },
  { id: "shape", title: "몸과 모양", emoji: "🧍", chars: "身體角形表", kind: "grade6b" },
  { id: "feeling", title: "마음가짐", emoji: "🦁", chars: "信勇意省急幸", kind: "grade6b" },
  { id: "share", title: "나누기와 함께", emoji: "🍕", chars: "分半反共各", kind: "grade6b" },
  { id: "group", title: "모임", emoji: "👥", chars: "會社集班部", kind: "grade6b" },
  { id: "study", title: "책과 공부", emoji: "📚", chars: "書讀題科計第", kind: "grade6b" },
  { id: "skill", title: "재주와 일", emoji: "🎯", chars: "才術功業作成", kind: "grade6b" },
  { id: "house", title: "집과 뜰", emoji: "🪟", chars: "堂庭窓界", kind: "grade6b" },
  { id: "music", title: "소리와 음악", emoji: "🎶", chars: "音樂聞和", kind: "grade6b" },
  { id: "compare", title: "견주기", emoji: "⚖️", chars: "高短弱等對", kind: "grade6b" },
  { id: "sport", title: "운동과 놀이", emoji: "⚽", chars: "運球戰放發", kind: "grade6b" },
  { id: "food", title: "먹고 마시기", emoji: "🥤", chars: "飮果藥注消", kind: "grade6b" },
  { id: "story", title: "옛이야기", emoji: "📖", chars: "童神公", kind: "grade6b" },
  { id: "drawing", title: "그림과 쓰임", emoji: "🖍️", chars: "圖線用利理", kind: "grade6b" },
];

/** 6급 75자. 6급Ⅱ를 마친 뒤에 이어진다. id를 바꾸거나 지우지 않는 것은 8급과 같다. */
export const GRADE6_UNITS: Unit[] = [
  { id: "daytime", title: "낮과 밤", emoji: "🌙", chars: "朝晝夜陽溫", kind: "grade6" },
  { id: "color", title: "색과 그림", emoji: "🖌️", chars: "黃綠銀畫美", kind: "grade6" },
  { id: "woods", title: "나무와 성씨", emoji: "🌲", chars: "樹根本李朴", kind: "grade6" },
  { id: "field", title: "들과 바다", emoji: "🏞️", chars: "野石洋油米", kind: "grade6" },
  { id: "road", title: "길과 빠르기", emoji: "🛣️", chars: "路行速近遠通", kind: "grade6" },
  { id: "region", title: "서울과 고을", emoji: "🗺️", chars: "京郡區園在", kind: "grade6" },
  { id: "kin", title: "가까운 사람", emoji: "🤝", chars: "親孫族者愛", kind: "grade6" },
  { id: "hospital", title: "병원", emoji: "🏥", chars: "醫病死苦頭目", kind: "grade6" },
  { id: "clothes", title: "옷과 예절", emoji: "👘", chars: "衣服禮式", kind: "grade6" },
  { id: "speech", title: "말과 가르침", emoji: "🗣️", chars: "言訓章號習", kind: "grade6" },
  { id: "order", title: "차례와 등급", emoji: "🔖", chars: "番級例度席", kind: "grade6" },
  { id: "victory", title: "힘과 승부", emoji: "🏆", chars: "強勝失特英", kind: "grade6" },
  { id: "meeting", title: "만나고 헤어지기", emoji: "👋", chars: "交合別待開", kind: "grade6" },
  { id: "old", title: "크고 오랜 것", emoji: "🏛️", chars: "太多古永", kind: "grade6" },
  { id: "reason", title: "까닭과 느낌", emoji: "💭", chars: "由使定向感", kind: "grade6" },
];

/** 8급 다음 급수의 묶음. 배우는 순서대로. 급수를 더할 때는 GRADES, LATER_HANJA와 함께 여기에 더한다. */
export const LATER_UNITS = [GRADE7B_UNITS, GRADE7_UNITS, GRADE6B_UNITS, GRADE6_UNITS];

/** 필순 7원칙. 학습 지도 맨 앞의 필수 단계. */
export const RULES = [
  { char: "三", title: "위에서 아래로 써요", hint: "一 → 二 → 三" },
  { char: "川", title: "왼쪽에서 오른쪽으로 써요", hint: "丿 → 川" },
  { char: "千", title: "가로획과 세로획이 만나면 가로획을 먼저 써요", hint: "丿 → 一 → 丨" },
  { char: "小", title: "좌우 모양이 같으면 가운데를 먼저 써요", hint: "亅 → 丿 → 丶" },
  { char: "國", title: "둘러싼 모양은 바깥을 먼저 쓰고, 마지막에 닫아요", hint: "冂 → 안 → 一" },
  { char: "中", title: "가운데를 꿰뚫는 획은 맨 나중에 써요", hint: "口 → 丨" },
  { char: "犬", title: "오른쪽 위의 점은 맨 나중에 찍어요", hint: "大 → 丶" },
] as const;
