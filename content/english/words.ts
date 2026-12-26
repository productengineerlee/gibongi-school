/**
 * 어린이 영어 1단계 단어 100개 (주제 10개 × 10개).
 * 단어는 초등 필수 영단어 800에서 골랐고, 뜻·문장은 아이 말로 새로 썼다.
 * id는 진도 기록(eng/word/<id>)에 쓰이므로 바꾸지 않는다. 배우는 순서는 아래 적힌 순서다.
 */
export type WordPic =
  /** 이모지 */
  | { t: "emoji"; v: string }
  /** 물감 색 */
  | { t: "color"; v: string }
  /** 숫자 */
  | { t: "num"; v: number }
  /** components/english/EnglishPic.tsx에 그린 그림 */
  | { t: "art"; v: string };

export type EnglishWord = {
  id: string;
  topic: string;
  ko: string;
  /** 단어가 든 짧은 문장과 뜻 */
  sentence: string;
  sentenceKo: string;
  pic: WordPic;
  /** 그림만으로 헷갈려서 한글을 늘 같이 보여 준다 (가족·사람) */
  label?: true;
  /** 소리가 같아 음성 인식이 대신 적는 말 */
  also?: string[];
};

type Row = [id: string, ko: string, sentence: string, sentenceKo: string, pic: string | WordPic, also?: string[]];

const color = (v: string): WordPic => ({ t: "color", v });
const num = (v: number): WordPic => ({ t: "num", v });
const art = (v: string): WordPic => ({ t: "art", v });

const TOPICS: { id: string; title: string; emoji: string; label?: true; rows: Row[] }[] = [
  {
    id: "animals",
    title: "동물",
    emoji: "🐾",
    rows: [
      ["cat", "고양이", "I see a cat.", "고양이가 보여요.", "🐱"],
      ["dog", "개", "I like my dog.", "나는 우리 개가 좋아요.", "🐶"],
      ["bird", "새", "The bird can sing.", "새는 노래할 수 있어요.", "🐦"],
      ["fish", "물고기", "The fish can swim.", "물고기는 헤엄칠 수 있어요.", "🐟"],
      ["rabbit", "토끼", "The rabbit can jump.", "토끼는 깡충 뛸 수 있어요.", "🐰"],
      ["bear", "곰", "The bear is big.", "곰은 커요.", "🐻", ["bare"]],
      ["lion", "사자", "It is a lion.", "그것은 사자예요.", "🦁"],
      ["tiger", "호랑이", "The tiger is fast.", "호랑이는 빨라요.", "🐯"],
      ["pig", "돼지", "The pig is pink.", "돼지는 분홍색이에요.", "🐷"],
      ["monkey", "원숭이", "The monkey is funny.", "원숭이는 재미있어요.", "🐵"],
    ],
  },
  {
    id: "food",
    title: "음식",
    emoji: "🍎",
    rows: [
      ["apple", "사과", "I like this apple.", "나는 이 사과가 좋아요.", "🍎"],
      ["banana", "바나나", "The banana is yellow.", "바나나는 노란색이에요.", "🍌"],
      ["egg", "달걀", "I want an egg.", "달걀 하나 먹고 싶어요.", "🥚"],
      ["milk", "우유", "I drink milk.", "나는 우유를 마셔요.", "🥛"],
      ["bread", "빵", "I eat bread.", "나는 빵을 먹어요.", "🍞", ["bred"]],
      ["cheese", "치즈", "I like cheese.", "나는 치즈를 좋아해요.", "🧀"],
      ["pizza", "피자", "The pizza is hot.", "피자가 뜨거워요.", "🍕"],
      ["cake", "케이크", "I want some cake.", "케이크 먹고 싶어요.", "🍰"],
      ["water", "물", "Water, please.", "물 주세요.", "💧"],
      ["juice", "주스", "I like juice.", "나는 주스를 좋아해요.", "🧃"],
    ],
  },
  {
    id: "people",
    title: "사람",
    emoji: "👪",
    label: true,
    rows: [
      ["mother", "엄마", "I love my mother.", "나는 엄마를 사랑해요.", "👩"],
      ["father", "아빠", "My father is tall.", "우리 아빠는 키가 커요.", "👨"],
      ["sister", "언니·누나·여동생", "She is my sister.", "그 애는 내 여동생이에요.", "👧"],
      ["brother", "형·오빠·남동생", "He is my brother.", "그 애는 내 남동생이에요.", "👦"],
      ["baby", "아기", "The baby is small.", "아기는 작아요.", "👶"],
      ["grandfather", "할아버지", "I love my grandfather.", "나는 할아버지를 사랑해요.", "👴", ["granddad"]],
      ["uncle", "삼촌", "He is my uncle.", "그분은 우리 삼촌이에요.", "🧔"],
      ["friend", "친구", "You are my friend.", "너는 내 친구야.", "👭"],
      ["boy", "남자아이", "The boy is happy.", "남자아이는 행복해요.", "👦"],
      ["girl", "여자아이", "The girl is happy.", "여자아이는 행복해요.", "👧"],
    ],
  },
  {
    id: "body",
    title: "몸",
    emoji: "✋",
    rows: [
      ["head", "머리", "Touch your head.", "머리를 만져 보세요.", art("head")],
      ["hair", "머리카락", "I have black hair.", "나는 머리카락이 검은색이에요.", art("hair"), ["hare"]],
      ["eye", "눈", "Close one eye.", "한쪽 눈을 감아 보세요.", "👁️", ["i", "aye"]],
      ["ear", "귀", "Touch your ear.", "귀를 만져 보세요.", "👂"],
      ["nose", "코", "This is my nose.", "이건 내 코예요.", "👃", ["knows"]],
      ["mouth", "입", "Open your mouth.", "입을 벌려 보세요.", "👄"],
      ["hand", "손", "Give me your hand.", "손을 주세요.", "✋"],
      ["foot", "발", "This is my foot.", "이건 내 발이에요.", "🦶"],
      ["arm", "팔", "This is my arm.", "이건 내 팔이에요.", "💪"],
      ["leg", "다리", "This is my leg.", "이건 내 다리예요.", "🦵"],
    ],
  },
  {
    id: "colors",
    title: "색",
    emoji: "🎨",
    rows: [
      ["red", "빨간색", "The apple is red.", "사과는 빨간색이에요.", color("#E0342B"), ["read"]],
      ["blue", "파란색", "The sky is blue.", "하늘은 파란색이에요.", color("#2467D6"), ["blew"]],
      ["yellow", "노란색", "The banana is yellow.", "바나나는 노란색이에요.", color("#FFD21F")],
      ["green", "초록색", "The tree is green.", "나무는 초록색이에요.", color("#2FA34A")],
      ["orange", "주황색", "The cat is orange.", "고양이는 주황색이에요.", color("#F98A1B")],
      ["pink", "분홍색", "The pig is pink.", "돼지는 분홍색이에요.", color("#FF8FBF")],
      ["brown", "갈색", "The bear is brown.", "곰은 갈색이에요.", color("#7B4A24")],
      ["black", "검은색", "My bag is black.", "내 가방은 검은색이에요.", color("#1B1B1F")],
      ["white", "하얀색", "The milk is white.", "우유는 하얀색이에요.", color("#FFFFFF")],
      ["gray", "회색", "The sky is gray.", "하늘이 회색이에요.", color("#9A9FA6"), ["grey"]],
    ],
  },
  {
    id: "numbers",
    title: "수",
    emoji: "🔢",
    rows: [
      ["one", "하나", "I have one nose.", "나는 코가 하나 있어요.", num(1), ["1", "won"]],
      ["two", "둘", "I have two eyes.", "나는 눈이 두 개 있어요.", num(2), ["2", "to", "too"]],
      ["three", "셋", "I see three cats.", "고양이 세 마리가 보여요.", num(3), ["3"]],
      ["four", "넷", "The dog has four legs.", "개는 다리가 네 개예요.", num(4), ["4", "for"]],
      ["five", "다섯", "I see five birds.", "새 다섯 마리가 보여요.", num(5), ["5"]],
      ["six", "여섯", "I have six pens.", "나는 펜이 여섯 개 있어요.", num(6), ["6"]],
      ["seven", "일곱", "I am seven.", "나는 일곱 살이에요.", num(7), ["7"]],
      ["eight", "여덟", "I am eight.", "나는 여덟 살이에요.", num(8), ["8", "ate"]],
      ["nine", "아홉", "I see nine stars.", "별 아홉 개가 보여요.", num(9), ["9"]],
      ["ten", "열", "I can count to ten.", "나는 열까지 셀 수 있어요.", num(10), ["10"]],
    ],
  },
  {
    id: "school",
    title: "학용품",
    emoji: "🎒",
    rows: [
      ["book", "책", "I read a book.", "나는 책을 읽어요.", "📕"],
      ["bag", "가방", "This is my bag.", "이건 내 가방이에요.", "🎒"],
      ["pen", "펜", "I have a pen.", "나는 펜이 있어요.", "🖊️"],
      ["pencil", "연필", "I need a pencil.", "나는 연필이 필요해요.", "✏️"],
      ["desk", "책상", "This is my desk.", "이건 내 책상이에요.", art("desk")],
      ["chair", "의자", "Sit on the chair.", "의자에 앉으세요.", "🪑"],
      ["notebook", "공책", "Open your notebook.", "공책을 펴세요.", art("notebook")],
      ["crayon", "크레용", "I have a red crayon.", "나는 빨간 크레용이 있어요.", "🖍️"],
      ["paper", "종이", "I need some paper.", "나는 종이가 필요해요.", "📄"],
      ["scissors", "가위", "I need scissors.", "나는 가위가 필요해요.", "✂️"],
    ],
  },
  {
    id: "home",
    title: "집과 옷",
    emoji: "🏠",
    rows: [
      ["bed", "침대", "I sleep in my bed.", "나는 내 침대에서 자요.", "🛏️"],
      ["door", "문", "Open the door.", "문을 여세요.", "🚪"],
      ["window", "창문", "Close the window.", "창문을 닫으세요.", "🪟"],
      ["table", "식탁", "The cup is on the table.", "컵이 식탁 위에 있어요.", art("table")],
      ["clock", "시계", "Look at the clock.", "시계를 보세요.", "🕒"],
      ["cup", "컵", "This is my cup.", "이건 내 컵이에요.", art("cup")],
      ["hat", "모자", "I like your hat.", "네 모자가 마음에 들어.", "👒"],
      ["shoe", "신발", "This is my shoe.", "이건 내 신발이에요.", "👟", ["shoo"]],
      ["sock", "양말", "Where is my sock?", "내 양말이 어디 있지?", "🧦"],
      ["shirt", "셔츠", "My shirt is blue.", "내 셔츠는 파란색이에요.", "👕"],
    ],
  },
  {
    id: "outside",
    title: "밖에서",
    emoji: "🌳",
    rows: [
      ["sun", "해", "The sun is hot.", "해는 뜨거워요.", "☀️", ["son"]],
      ["moon", "달", "Look at the moon.", "달을 보세요.", "🌙"],
      ["star", "별", "I see a star.", "별이 보여요.", "⭐"],
      ["rain", "비", "I like the rain.", "나는 비가 좋아요.", "🌧️", ["reign", "rein"]],
      ["snow", "눈 (겨울에 내리는)", "The snow is white.", "눈은 하얀색이에요.", "❄️"],
      ["sky", "하늘", "The sky is blue.", "하늘은 파란색이에요.", art("sky")],
      ["tree", "나무", "The tree is tall.", "나무는 키가 커요.", "🌳"],
      ["flower", "꽃", "I like this flower.", "나는 이 꽃이 좋아요.", "🌸", ["flour"]],
      ["car", "자동차", "The car is fast.", "자동차는 빨라요.", "🚗"],
      ["bus", "버스", "The bus is big.", "버스는 커요.", "🚌"],
    ],
  },
  {
    id: "actions",
    title: "움직임",
    emoji: "🏃",
    rows: [
      ["run", "달리다", "I can run fast.", "나는 빨리 달릴 수 있어요.", "🏃"],
      ["jump", "뛰어오르다", "I can jump high.", "나는 높이 뛸 수 있어요.", art("jump")],
      ["walk", "걷다", "I walk to school.", "나는 학교에 걸어가요.", "🚶"],
      ["sit", "앉다", "Sit down, please.", "앉아 주세요.", art("sit")],
      ["stand", "서다", "Stand up, please.", "일어서 주세요.", "🧍"],
      ["eat", "먹다", "I eat an apple.", "나는 사과를 먹어요.", art("eat")],
      ["drink", "마시다", "I drink water.", "나는 물을 마셔요.", art("drink")],
      ["sleep", "자다", "I sleep at night.", "나는 밤에 자요.", "😴"],
      ["sing", "노래하다", "I like to sing.", "나는 노래하는 걸 좋아해요.", "🎤"],
      ["dance", "춤추다", "I like to dance.", "나는 춤추는 걸 좋아해요.", "💃"],
    ],
  },
];

export const ENGLISH_TOPICS = TOPICS.map(({ id, title, emoji }) => ({ id, title, emoji }));

export const ENGLISH_WORDS: EnglishWord[] = TOPICS.flatMap((t) =>
  t.rows.map(([id, ko, sentence, sentenceKo, pic, also]) => ({
    id,
    topic: t.id,
    ko,
    sentence,
    sentenceKo,
    pic: typeof pic === "string" ? { t: "emoji" as const, v: pic } : pic,
    ...(t.label && { label: t.label }),
    ...(also && { also }),
  })),
);

const BY_ID = new Map(ENGLISH_WORDS.map((w) => [w.id, w]));
export const findWord = (id: string) => BY_ID.get(id);
