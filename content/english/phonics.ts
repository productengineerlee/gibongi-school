import type { EnglishWord, WordPic } from "./words";

/**
 * 어린이 영어 2단계: 파닉스와 짧은 문장 (차시 22개). 차시마다 새 소리 → 소리 합쳐 읽기 → 짧은 문장 순서로 배운다.
 *
 * 기기 음성은 낱소리(/k/)를 시키면 글자 이름("씨")으로 읽기 쉽다. 그래서 낱소리를 따로 읽히지 않고,
 * 그 소리로 시작하는(또는 끝나는) 진짜 단어 세 개를 들려준다. 읽을 단어는 앞에서 배운 소리로만 만든다 (scripts/check-english.mjs가 검사).
 * 차시 id와 단어 철자는 진도 기록(eng/read/<단어>)에 쓰이므로 바꾸지 않는다. 배우는 순서는 아래 적힌 순서다.
 */
export type Sound = {
  /** 글자 (한 소리를 내는 글자 묶음) */
  g: string;
  /** 소리를 들려줄 단어 셋 */
  examples: [string, string, string];
  /** 소리가 단어의 어디에 있는지 */
  at: "start" | "end";
  /** 소리 내는 법 */
  hint: string;
  /** 같은 소리끼리는 문제의 보기로 함께 나오지 않는다 */
  same: string;
};

/** 읽을 단어. EnglishWord와 모양이 같아 그림·따라 말하기를 함께 쓴다. topic은 차시 id */
export type ReadWord = EnglishWord & { parts: string[] };

export type Lesson = { id: string; title: string; sounds: Sound[]; words: ReadWord[] };

type SoundRow = [g: string, examples: string, hint: string, at?: "end", same?: string];
type WordRow = [parts: string, ko: string, sentence: string, sentenceKo: string, pic: string | WordPic, also?: string[]];

const art = (v: string): WordPic => ({ t: "art", v });
const num = (v: number): WordPic => ({ t: "num", v });

const ROWS: { id: string; sounds: SoundRow[]; words: WordRow[] }[] = [
  {
    id: "p01",
    sounds: [
      ["c", "cat cup car", "‘크’에서 ‘으’를 빼고 짧게 숨만 내요.", undefined, "k"],
      ["a", "apple ant ax", "입을 크게 벌리고 ‘애’ 해요."],
      ["t", "ten tiger table", "‘트’에서 ‘으’를 빼고 혀끝을 톡 떼요."],
      ["p", "pig pen pizza", "‘프’에서 ‘으’를 빼고 입술을 톡 터뜨려요."],
    ],
    words: [
      ["c-a-t", "고양이", "I like cats.", "나는 고양이를 좋아해요.", "🐱"],
      ["c-a-p", "야구 모자", "I like my cap.", "나는 내 야구 모자가 좋아요.", "🧢"],
      ["t-a-p", "수도꼭지", "I see a tap.", "수도꼭지가 보여요.", "🚰"],
    ],
  },
  {
    id: "p02",
    sounds: [
      ["m", "moon milk mouth", "입을 다물고 ‘음’ 해요."],
      ["n", "nose nine net", "혀끝을 윗니 뒤에 대고 ‘은’ 해요."],
    ],
    words: [
      ["m-a-p", "지도", "I have a map.", "나는 지도가 있어요.", "🗺️"],
      ["m-a-n", "남자 어른", "I see a man.", "남자 어른이 보여요.", "👨"],
      ["c-a-n", "통조림", "I see a can.", "통조림이 보여요.", "🥫"],
      ["p-a-n", "프라이팬", "The pan is hot.", "프라이팬이 뜨거워요.", "🍳"],
    ],
  },
  {
    id: "p03",
    sounds: [
      ["b", "book bus ball", "‘브’에서 ‘으’를 빼고 입술을 떼요."],
      ["h", "hat hand hair", "손에 입김을 불듯이 ‘흐’ 해요."],
    ],
    words: [
      ["b-a-t", "박쥐", "I see a bat.", "박쥐가 보여요.", "🦇"],
      ["h-a-t", "모자", "I have a hat.", "나는 모자가 있어요.", "👒"],
      ["h-a-m", "햄", "I like ham.", "나는 햄을 좋아해요.", "🍖"],
      ["c-a-b", "택시", "I see a cab.", "택시가 보여요.", "🚕"],
    ],
  },
  {
    id: "p04",
    sounds: [
      ["s", "sun sock six", "뱀처럼 ‘스’ 하고 바람을 내보내요."],
      ["d", "dog door desk", "‘드’에서 ‘으’를 빼고 혀끝을 떼요."],
    ],
    words: [
      ["s-a-d", "슬픈", "The man is sad.", "남자 어른이 슬퍼요.", "😢"],
      ["m-a-d", "화난", "The cat is mad.", "고양이가 화났어요.", "😠"],
      ["d-a-d", "아빠", "I love my dad.", "나는 아빠를 사랑해요.", "👨‍👧"],
      ["a-n-t", "개미", "I see an ant.", "개미가 보여요.", "🐜", ["aunt"]],
    ],
  },
  {
    id: "p05",
    sounds: [
      ["g", "goat gum girl", "‘그’에서 ‘으’를 빼고 짧게 해요."],
      ["f", "fish foot five", "윗니를 아랫입술에 대고 바람을 내보내요."],
    ],
    words: [
      ["b-a-g", "가방", "It is my bag.", "그것은 내 가방이에요.", "🎒"],
      ["t-a-g", "이름표", "The bag has a tag.", "가방에 이름표가 있어요.", "🏷️"],
      ["g-a-s", "휘발유", "The cab has gas.", "택시에 휘발유가 있어요.", "⛽"],
      ["f-a-n", "선풍기", "I like my fan.", "나는 내 선풍기가 좋아요.", art("fan")],
    ],
  },
  {
    id: "p06",
    sounds: [
      ["r", "red rain rabbit", "혀끝을 말고 입천장에 닿지 않게 해요."],
      ["v", "van vest violin", "윗니를 아랫입술에 대고 떨리게 소리 내요."],
    ],
    words: [
      ["v-a-n", "승합차", "The van is big.", "승합차가 커요.", "🚐"],
      ["r-a-t", "쥐", "The rat is fast.", "쥐가 빨라요.", "🐀"],
      ["r-a-m", "숫양", "The ram is big.", "숫양이 커요.", "🐏"],
    ],
  },
  {
    id: "p07",
    sounds: [["i", "in ink igloo", "‘이’와 ‘에’ 사이 소리로 짧게 해요."]],
    words: [
      ["p-i-g", "돼지", "The pig is big.", "돼지가 커요.", "🐷"],
      ["p-i-n", "압정", "I see a pin.", "압정이 보여요.", "📌"],
      ["b-i-n", "쓰레기통", "The bin is big.", "쓰레기통이 커요.", "🗑️", ["been"]],
      ["d-i-g", "땅을 파다", "I can dig.", "나는 땅을 팔 수 있어요.", art("dig")],
    ],
  },
  {
    id: "p08",
    sounds: [
      ["l", "lion leg lamp", "혀끝을 윗니 뒤에 붙이고 ‘을’ 해요."],
      ["k", "king key kite", "c와 같은 소리예요. ‘크’를 짧게 해요."],
    ],
    words: [
      ["l-i-p", "입술", "It is my lip.", "그것은 내 입술이에요.", "👄"],
      ["k-i-d", "아이", "The kid is happy.", "아이가 행복해요.", "🧒"],
      ["m-i-l-k", "우유", "I like milk.", "나는 우유를 좋아해요.", "🥛"],
      ["k-i-t", "도구 상자", "I have a kit.", "나는 도구 상자가 있어요.", "🧰"],
    ],
  },
  {
    id: "p09",
    sounds: [
      ["w", "water window watch", "입술을 동그랗게 모았다가 펴요."],
      ["x", "box fox six", "‘크스’를 짧게 붙여요. 단어 끝에 많이 와요.", "end", "s"],
    ],
    words: [
      ["w-i-n", "이기다", "I can win.", "나는 이길 수 있어요.", "🏆", ["when"]],
      ["s-i-x", "여섯", "I am six.", "나는 여섯 살이에요.", num(6), ["6"]],
      ["m-i-x", "섞다", "I can mix it.", "나는 그것을 섞을 수 있어요.", "🥣"],
      ["a-x", "도끼", "The man has an ax.", "남자 어른이 도끼를 가지고 있어요.", "🪓", ["axe", "acts"]],
    ],
  },
  {
    id: "p10",
    sounds: [["o", "octopus ox otter", "입을 동그랗고 크게 벌리고 ‘아’ 해요."]],
    words: [
      ["d-o-g", "개", "My dog is big.", "우리 개는 커요.", "🐶"],
      ["h-o-t", "더운", "I am hot.", "나는 더워요.", "🥵"],
      ["b-o-x", "상자", "The cat is in the box.", "고양이가 상자 안에 있어요.", "📦"],
      ["f-o-x", "여우", "The fox can run.", "여우는 달릴 수 있어요.", "🦊"],
    ],
  },
  {
    id: "p11",
    sounds: [["e", "egg elf elephant", "입을 조금만 벌리고 ‘에’ 해요."]],
    words: [
      ["h-e-n", "암탉", "The hen is red.", "암탉은 빨간색이에요.", "🐔"],
      ["b-e-d", "침대", "The cat is on the bed.", "고양이가 침대 위에 있어요.", "🛏️", ["bad"]],
      ["n-e-t", "골대 그물", "The net is big.", "그물이 커요.", "🥅"],
      ["t-e-n", "열", "I see ten ants.", "개미 열 마리가 보여요.", num(10), ["10"]],
    ],
  },
  {
    id: "p12",
    sounds: [
      ["j", "juice jump jacket", "‘쥬’에서 ‘유’를 빼고 짧게 해요."],
      ["y", "yellow yes yo-yo", "‘이’에서 다음 소리로 빨리 넘어가요."],
    ],
    words: [
      ["j-e-t", "제트기", "The jet is fast.", "제트기는 빨라요.", "✈️"],
      ["y-e-s", "네", "Yes, I can.", "네, 할 수 있어요.", "👍"],
      ["j-a-m", "잼", "I like jam.", "나는 잼을 좋아해요.", art("jam")],
    ],
  },
  {
    id: "p13",
    sounds: [["u", "up umbrella uncle", "입에 힘을 빼고 짧게 ‘어’ 해요."]],
    words: [
      ["s-u-n", "해", "The sun is hot.", "해는 뜨거워요.", "☀️", ["son"]],
      ["b-u-s", "버스", "The bus is big.", "버스는 커요.", "🚌"],
      ["c-u-p", "컵", "The cup is red.", "컵은 빨간색이에요.", art("cup")],
      ["b-u-g", "벌레", "I see a bug.", "벌레가 보여요.", "🐛"],
    ],
  },
  {
    id: "p14",
    sounds: [
      ["z", "zoo zebra zero", "벌처럼 ‘즈’ 하고 떨리게 소리 내요."],
      ["qu", "queen quiz quack", "q와 u는 늘 붙어 다녀요. ‘크우’를 빨리 해요.", undefined, "k"],
      ["zz", "buzz fuzz jazz", "z가 두 개여도 소리는 한 번이에요.", "end", "z"],
    ],
    words: [
      ["z-i-p", "지퍼를 올리다", "I can zip my bag.", "나는 가방 지퍼를 올릴 수 있어요.", art("zip")],
      ["qu-i-z", "퀴즈", "I like the quiz.", "나는 그 퀴즈가 좋아요.", "❓"],
      ["b-u-zz", "윙윙거리다", "The bug can buzz.", "벌레는 윙윙거릴 수 있어요.", "🐝"],
    ],
  },
  {
    id: "p15",
    sounds: [
      ["ll", "ball hill bell", "l이 두 개여도 소리는 한 번이에요.", "end", "l"],
      ["ss", "kiss dress grass", "s가 두 개여도 소리는 한 번이에요.", "end", "s"],
    ],
    words: [
      ["b-e-ll", "종", "I see a big bell.", "큰 종이 보여요.", "🔔"],
      ["h-i-ll", "언덕", "I run up the hill.", "나는 언덕을 뛰어올라요.", "⛰️"],
      ["d-o-ll", "인형", "I have a doll.", "나는 인형이 있어요.", "🪆"],
      ["k-i-ss", "뽀뽀", "Dad has a kiss for me.", "아빠가 나에게 뽀뽀해 줘요.", "💋"],
    ],
  },
  {
    id: "p16",
    sounds: [["ck", "duck clock black", "c와 k가 같이 있어도 소리는 한 번이에요. 단어 끝에 와요.", "end", "k"]],
    words: [
      ["d-u-ck", "오리", "The duck can swim.", "오리는 헤엄칠 수 있어요.", "🦆"],
      ["s-o-ck", "양말", "My sock is red.", "내 양말은 빨간색이에요.", "🧦"],
      ["r-o-ck", "바위", "The bug is on the rock.", "벌레가 바위 위에 있어요.", "🪨"],
      ["s-i-ck", "아픈", "My dog is sick.", "우리 개가 아파요.", "🤒"],
    ],
  },
  {
    id: "p17",
    sounds: [["sh", "shoe shirt sheep", "조용히 하라고 할 때처럼 ‘쉬’ 해요."]],
    words: [
      ["sh-i-p", "배", "The ship is big.", "배가 커요.", "🚢"],
      ["f-i-sh", "물고기", "The fish can swim.", "물고기는 헤엄칠 수 있어요.", "🐟"],
      ["sh-e-ll", "조개껍데기", "I have a shell.", "나는 조개껍데기가 있어요.", "🐚"],
      ["d-i-sh", "접시", "The fish is on the dish.", "물고기가 접시 위에 있어요.", "🍽️"],
    ],
  },
  {
    id: "p18",
    sounds: [["ch", "chair cheese cherry", "기차처럼 ‘치’ 하고 짧게 해요."]],
    words: [
      ["ch-i-ck", "병아리", "The chick is yellow.", "병아리는 노란색이에요.", "🐤"],
      ["l-u-n-ch", "점심", "I like my lunch.", "나는 내 점심이 좋아요.", "🍱"],
      ["ch-e-ck", "확인하다", "I can check it.", "나는 그것을 확인할 수 있어요.", "✅"],
      ["ch-e-ss", "체스", "Dad and I like chess.", "아빠와 나는 체스를 좋아해요.", "♟️"],
    ],
  },
  {
    id: "p19",
    sounds: [["ng", "king long wing", "코로 ‘응’ 하고 소리 내요. 단어 끝에 와요.", "end", "n"]],
    words: [
      ["k-i-ng", "왕", "The king is sad.", "왕이 슬퍼요.", "🤴"],
      ["r-i-ng", "반지", "I have a red ring.", "나는 빨간 반지가 있어요.", "💍"],
      ["s-i-ng", "노래하다", "I can sing.", "나는 노래할 수 있어요.", "🎤"],
      ["s-o-ng", "노래", "I like the song.", "나는 그 노래가 좋아요.", "🎵"],
    ],
  },
  {
    id: "p20",
    sounds: [["th", "three thumb thank", "혀끝을 이 사이에 살짝 물고 바람을 내보내요."]],
    words: [
      ["b-a-th", "목욕", "I like my bath.", "나는 목욕이 좋아요.", "🛁"],
      ["m-a-th", "수학", "I like math.", "나는 수학을 좋아해요.", "➕"],
      ["p-a-th", "길", "I run on the path.", "나는 길에서 달려요.", art("path")],
    ],
  },
  {
    id: "p21",
    sounds: [],
    words: [
      ["f-r-o-g", "개구리", "The frog can jump.", "개구리는 뛸 수 있어요.", "🐸"],
      ["d-r-u-m", "북", "I have a drum.", "나는 북이 있어요.", "🥁"],
      ["t-e-n-t", "텐트", "The kid is in the tent.", "아이가 텐트 안에 있어요.", "⛺"],
      ["c-r-a-b", "게", "The crab is red.", "게는 빨간색이에요.", "🦀"],
    ],
  },
  {
    id: "p22",
    sounds: [],
    words: [
      ["s-t-o-p", "멈추다", "Stop the bus!", "버스를 멈춰요!", "🛑"],
      ["c-l-o-ck", "시계", "The clock is big.", "시계가 커요.", "🕒"],
      ["f-l-a-g", "깃발", "I have a flag.", "나는 깃발이 있어요.", "🚩"],
      ["s-w-i-m", "헤엄치다", "I can swim.", "나는 헤엄칠 수 있어요.", "🏊"],
    ],
  },
];

export const LESSONS: Lesson[] = ROWS.map((r) => ({
  id: r.id,
  title: r.sounds.length ? r.sounds.map((s) => s[0]).join(" · ") : "소리 이어 읽기",
  sounds: r.sounds.map(([g, examples, hint, at, same = g]): Sound => ({ g, examples: examples.split(" ") as Sound["examples"], hint, at: at ?? "start", same })),
  words: r.words.map(([parts, ko, sentence, sentenceKo, pic, also]) => ({
    id: parts.replaceAll("-", ""),
    topic: r.id,
    ko,
    sentence,
    sentenceKo,
    pic: typeof pic === "string" ? { t: "emoji" as const, v: pic } : pic,
    ...(also && { also }),
    parts: parts.split("-"),
  })),
}));

export const READ_WORDS: ReadWord[] = LESSONS.flatMap((l) => l.words);
export const ALL_SOUNDS: Sound[] = LESSONS.flatMap((l) => l.sounds);

const BY_ID = new Map(READ_WORDS.map((w) => [w.id, w]));
export const findRead = (id: string) => BY_ID.get(id);

/** 이 차시까지 배운 소리 */
export const soundsUpTo = (lessonId: string) => LESSONS.slice(0, LESSONS.findIndex((l) => l.id === lessonId) + 1).flatMap((l) => l.sounds);

/** 그림이 비슷해 읽기 문제의 보기로 함께 나오면 헷갈리는 단어끼리 */
export const LOOKALIKES: string[][] = [
  ["man", "dad", "kid"],
  ["hat", "cap"],
  ["cab", "van", "bus"],
  ["hen", "chick"],
  ["sing", "song"],
  ["yes", "check"],
  ["box", "kit"],
  ["pan", "dish", "lunch"],
  ["hot", "sick", "sad", "mad"],
  ["lip", "kiss"],
  ["bug", "buzz", "ant"],
  ["rock", "hill"],
  ["fish", "swim"],
];
