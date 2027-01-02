/**
 * 초등국어 말놀이 (1~2학년): 문장 부호, 흉내 내는 말, 끝말잇기, 자음 이름. 모두 새로 쓴 글이다.
 * 기록을 남기지 않는 연습이라 차례를 바꾸거나 더해도 된다. 고친 뒤에는 `node scripts/check-korean-play.mjs`를 돌리고 음성을 다시 만든다.
 */
/** 자음의 이름 */
export const JAMO_NAMES: Record<string, string> = {
  ㄱ: "기역", ㄴ: "니은", ㄷ: "디귿", ㄹ: "리을", ㅁ: "미음", ㅂ: "비읍", ㅅ: "시옷", ㅇ: "이응", ㅈ: "지읒", ㅊ: "치읓", ㅋ: "키읔", ㅌ: "티읕", ㅍ: "피읖", ㅎ: "히읗",
  ㄲ: "쌍기역", ㄸ: "쌍디귿", ㅃ: "쌍비읍", ㅆ: "쌍시옷", ㅉ: "쌍지읒",
};
/** 모음의 이름은 소리와 같다 */
const VOWEL_NAMES: Record<string, string> = Object.fromEntries([..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"].map((v, i) => [v, String.fromCharCode(0xac00 + (11 * 21 + i) * 28)]));
export const jamoName = (j: string): string | undefined => JAMO_NAMES[j] ?? VOWEL_NAMES[j];

export const MARK_NAMES: Record<string, string> = { ".": "마침표", "?": "물음표", "!": "느낌표", ",": "쉼표" };

export type PlayKind = "mark" | "sound" | "chain" | "name";
export type PlayItem = {
  kind: PlayKind;
  /** 문제 위에 작게 쓰는 말 */
  cue: string;
  /** 빈칸의 앞과 뒤 */
  before: string;
  after: string;
  answer: string;
  wrong: string[];
  /** 답을 맞힌 뒤 들려주는 말 */
  voice: string;
  /** 처음 틀렸을 때의 도움말. 답이 드러나지 않게 쓴다 */
  hint: string;
  /** 답이 나온 뒤에 보여 주는 까닭 */
  why: string;
};

export const PLAY_KINDS: { kind: PlayKind; emoji: string; title: string; ask: string }[] = [
  { kind: "mark", emoji: "❓", title: "문장 부호", ask: "빈칸에 알맞은 부호를 골라요" },
  { kind: "sound", emoji: "🎐", title: "흉내 내는 말", ask: "어울리는 말을 골라요" },
  { kind: "chain", emoji: "🔗", title: "끝말잇기", ask: "끝 글자로 시작하는 말을 골라요" },
  { kind: "name", emoji: "🏷️", title: "자음 이름", ask: "이름을 듣고 글자를 골라요" },
];

const MARKS: Record<string, string> = {
  ".": "설명하는 문장 끝에는 마침표(.)를 찍어요.",
  "?": "묻는 문장 끝에는 물음표(?)를 써요.",
  "!": "놀람이나 기쁨을 나타낼 때는 느낌표(!)를 써요.",
  ",": "부르는 말 뒤나 말을 늘어놓을 때는 쉼표(,)를 써요.",
};
/** _ 자리에 부호가 들어간다 */
const mark = (cue: string, text: string, answer: string): PlayItem => {
  const [before, after] = text.split("_");
  const wrong = Object.keys(MARKS).filter((m) => m !== answer && (after ? m !== "!" : m !== ","));
  return { kind: "mark", cue, before, after, answer, wrong, voice: before + answer + after, hint: "어떤 마음으로 하는 말인지 생각하며 소리 내어 읽어 봐요.", why: MARKS[answer] };
};
const sound = (text: string, answer: string, wrong: [string, string], why: string): PlayItem => {
  const [before, after] = text.split("_");
  return { kind: "sound", cue: "", before, after, answer, wrong, voice: before + answer + after, hint: "어떤 소리가 나고 어떤 모양인지 떠올려 봐요.", why };
};
const chain = (from: string, answer: string, ...wrong: [string, string]): PlayItem => ({
  kind: "chain",
  cue: "",
  before: `${from} → `,
  after: "",
  answer,
  wrong,
  voice: `${from}, ${answer}.`,
  hint: `끝 글자 ‘${from.at(-1)}’ 자로 시작하는 말을 찾아요.`,
  why: `끝 글자 ‘${from.at(-1)}’ 자로 이어졌어요.`,
});
const name = (answer: string, others: string): PlayItem => ({
  kind: "name",
  cue: "",
  before: JAMO_NAMES[answer],
  after: "",
  answer,
  wrong: [...others],
  voice: JAMO_NAMES[answer],
  hint: "이름을 다시 듣고 첫소리를 생각해 봐요.",
  why: `‘${JAMO_NAMES[answer]}’은 ‘${answer}’처럼 써요.`,
});

export const PLAY_ITEMS: PlayItem[] = [
  mark("친구에게 물어봐요", "지금 몇 시야_", "?"),
  mark("있었던 일을 말해요", "나는 아침에 빵을 먹었어요_", "."),
  mark("깜짝 놀랐어요", "앗, 뜨거워_", "!"),
  mark("친구를 불러요", "지호야_ 같이 놀자.", ","),
  mark("엄마께 여쭈어봐요", "오늘 저녁은 뭐예요_", "?"),
  mark("아주 기뻐요", "와, 눈이 온다_", "!"),
  mark("과일을 늘어놓아요", "사과_ 배, 감을 샀어요.", ","),
  mark("동물을 설명해요", "토끼는 귀가 길어요_", "."),
  mark("어디 있는지 물어봐요", "내 연필은 어디에 있니_", "?"),
  mark("동생을 불러요", "민지야_ 밥 먹자.", ","),
  mark("감탄했어요", "꽃이 정말 예쁘구나_", "!"),
  mark("날씨를 알려 줘요", "내일은 비가 와요_", "."),
  mark("이름을 물어봐요", "네 이름은 뭐니_", "?"),
  mark("먹은 것을 늘어놓아요", "사탕_ 과자, 젤리를 먹었어요.", ","),
  mark("신나게 외쳐요", "야호, 이겼다_", "!"),
  mark("할 일을 말해요", "나는 책을 읽을 거예요_", "."),
  mark("까닭을 물어봐요", "왜 울고 있니_", "?"),
  mark("색깔을 늘어놓아요", "빨강_ 노랑, 파랑이 있어요.", ","),
  mark("무서워서 소리쳐요", "으악, 거미다_", "!"),
  mark("우리 집을 소개해요", "우리 가족은 네 명이에요_", "."),

  sound("아기가 _ 웃어요.", "방긋방긋", ["엉엉", "뚝딱뚝딱"], "‘방긋방긋’은 소리 없이 예쁘게 웃는 모양이에요."),
  sound("강아지가 _ 짖어요.", "멍멍", ["야옹", "꼬끼오"], "‘멍멍’은 강아지가 짖는 소리예요."),
  sound("시냇물이 _ 흘러요.", "졸졸", ["활활", "쿵쿵"], "‘졸졸’은 물이 조용히 흐르는 소리예요."),
  sound("토끼가 _ 뛰어요.", "깡충깡충", ["엉금엉금", "훨훨"], "‘깡충깡충’은 짧은 다리로 뛰는 모양이에요."),
  sound("거북이가 _ 기어가요.", "엉금엉금", ["깡충깡충", "펄럭펄럭"], "‘엉금엉금’은 느리게 기어가는 모양이에요."),
  sound("나비가 _ 날아가요.", "팔랑팔랑", ["쿵쾅쿵쾅", "데굴데굴"], "‘팔랑팔랑’은 가볍게 나는 모양이에요."),
  sound("공이 _ 굴러가요.", "데굴데굴", ["반짝반짝", "소곤소곤"], "‘데굴데굴’은 둥근 것이 구르는 모양이에요."),
  sound("밤하늘의 별이 _ 빛나요.", "반짝반짝", ["꿀꺽꿀꺽", "주룩주룩"], "‘반짝반짝’은 작은 빛이 나는 모양이에요."),
  sound("비가 _ 내려요.", "주룩주룩", ["아장아장", "쨍쨍"], "‘주룩주룩’은 비가 많이 내리는 소리예요."),
  sound("물을 _ 마셔요.", "꿀꺽꿀꺽", ["살금살금", "따르릉"], "‘꿀꺽꿀꺽’은 물을 삼키는 소리예요."),
  sound("아기가 _ 걸어요.", "아장아장", ["보글보글", "째깍째깍"], "‘아장아장’은 아기가 걷는 모양이에요."),
  sound("찌개가 _ 끓어요.", "보글보글", ["사뿐사뿐", "쌩쌩"], "‘보글보글’은 국물이 끓는 소리예요."),
  sound("시계가 _ 움직여요.", "째깍째깍", ["첨벙첨벙", "멍멍"], "‘째깍째깍’은 시계가 가는 소리예요."),
  sound("친구와 _ 귓속말을 해요.", "소곤소곤", ["우르르", "쾅쾅"], "‘소곤소곤’은 작게 말하는 소리예요."),
  sound("햇볕이 _ 내리쬐어요.", "쨍쨍", ["졸졸", "꽁꽁"], "‘쨍쨍’은 햇볕이 뜨거운 모양이에요."),
  sound("강물이 _ 얼었어요.", "꽁꽁", ["활짝", "솔솔"], "‘꽁꽁’은 단단하게 언 모양이에요."),
  sound("꽃이 _ 피었어요.", "활짝", ["꽁꽁", "꿀꺽"], "‘활짝’은 꽃잎이 다 벌어진 모양이에요."),
  sound("고양이가 _ 다가와요.", "살금살금", ["주룩주룩", "쨍쨍"], "‘살금살금’은 몰래 조용히 움직이는 모양이에요."),
  sound("바람이 _ 불어요.", "솔솔", ["뚝딱뚝딱", "방긋방긋"], "‘솔솔’은 바람이 부드럽게 부는 모양이에요."),
  sound("개구리가 물에 _ 뛰어들어요.", "풍덩", ["활활", "소곤소곤"], "‘풍덩’은 물에 빠지는 소리예요."),

  chain("나비", "비누", "누나", "나무"),
  chain("기차", "차표", "표범", "기린"),
  chain("사과", "과자", "사자", "자두"),
  chain("모자", "자전거", "거미", "모래"),
  chain("우유", "유리", "리본", "우산"),
  chain("가방", "방석", "가위", "가지"),
  chain("바다", "다리", "바지", "리본"),
  chain("아기", "기린", "아이", "모기"),
  chain("토끼", "끼니", "토마토", "꼬리"),
  chain("수박", "박수", "수건", "바다"),
  chain("국수", "수영", "국자", "영화"),
  chain("지구", "구름", "지도", "그네"),
  chain("병원", "원숭이", "병아리", "이불"),
  chain("우산", "산토끼", "우표", "토끼"),
  chain("전화", "화분", "전기", "분수"),
  chain("소리", "리본", "소금", "나팔"),
  chain("거미", "미역", "거울", "약국"),
  chain("포도", "도토리", "포크", "리본"),
  chain("오이", "이불", "오리", "불꽃"),
  chain("무지개", "개구리", "무릎", "지갑"),

  name("ㄱ", "ㄴㅋㄷ"),
  name("ㄴ", "ㄱㄷㄹ"),
  name("ㄷ", "ㄹㅌㄴ"),
  name("ㄹ", "ㄷㅁㅌ"),
  name("ㅁ", "ㅂㅇㅍ"),
  name("ㅂ", "ㅁㅍㅃ"),
  name("ㅅ", "ㅈㅊㅆ"),
  name("ㅇ", "ㅎㅁㅅ"),
  name("ㅈ", "ㅊㅅㅉ"),
  name("ㅊ", "ㅈㅎㅅ"),
  name("ㅋ", "ㄱㅌㄲ"),
  name("ㅌ", "ㄷㅋㄸ"),
  name("ㅍ", "ㅂㅁㅌ"),
  name("ㅎ", "ㅇㅊㅍ"),
  name("ㄲ", "ㄱㅋㄸ"),
  name("ㄸ", "ㄷㅌㄲ"),
  name("ㅃ", "ㅂㅍㅆ"),
  name("ㅆ", "ㅅㅉㄲ"),
  name("ㅉ", "ㅈㅊㅆ"),
];

/** 하루 공부에 나오는 말놀이: 문장 부호, 흉내 내는 말, 끝말잇기에서 하나씩 날마다 차례로 */
export const dayPlay = (day: number): PlayItem[] =>
  (["mark", "sound", "chain"] as const).map((kind) => {
    const all = PLAY_ITEMS.filter((p) => p.kind === kind);
    return all[day % all.length];
  });
