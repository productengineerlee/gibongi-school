/**
 * AI 영어 친구의 대화 주제. 질문과 힌트는 모두 미리 써 둔 것이고, AI는 아이의 대답에 짧게 맞장구만 친다.
 * AI를 쓸 수 없을 때는 react를 대신 말하므로, 어떤 대답 뒤에 와도 어색하지 않은 말로 쓴다.
 * 이름·가족·학교·사는 곳처럼 아이를 알 수 있는 것은 묻지 않는다.
 */
export type TalkOption = {
  /** 이 대답에 든 1단계 단어. 배운 단어의 대답을 먼저 보여 준다 */
  word: string;
  pic: string;
  /** 힌트 2: 첫 단어 */
  first: string;
  /** 힌트 3: 따라 말할 문장 */
  full: string;
  /** 힌트 4: 뜻 */
  ko: string;
};
export type TalkStep = { q: string; ko: string; react: string; options: TalkOption[] };
export type TalkTopic = { id: string; title: string; emoji: string; steps: TalkStep[] };

type O = [word: string, pic: string, first: string, full: string, ko: string];
const step = (q: string, ko: string, react: string, ...options: O[]): TalkStep => ({
  q,
  ko,
  react,
  options: options.map(([word, pic, first, full, k]) => ({ word, pic, first, full, ko: k })),
});

export const TALK_TOPICS: TalkTopic[] = [
  {
    id: "animals",
    title: "동물",
    emoji: "🐾",
    steps: [
      step("What animal do you like?", "어떤 동물을 좋아해요?", "Nice! I like animals, too.",
        ["dog", "🐶", "I like", "I like dogs.", "나는 개를 좋아해요."], ["cat", "🐱", "I like", "I like cats.", "나는 고양이를 좋아해요."], ["rabbit", "🐰", "I like", "I like rabbits.", "나는 토끼를 좋아해요."]),
      step("Is it big or small?", "그 동물은 커요, 작아요?", "Oh, I see!",
        ["bear", "🐘", "It is", "It is big.", "커요."], ["baby", "🐭", "It is", "It is small.", "작아요."]),
      step("What can it do?", "그 동물은 무엇을 할 수 있어요?", "Wow, that is so cool!",
        ["run", "🏃", "It can", "It can run.", "달릴 수 있어요."], ["jump", "🦘", "It can", "It can jump.", "뛸 수 있어요."], ["sleep", "😴", "It can", "It can sleep.", "잘 수 있어요."]),
      step("What color is it?", "그 동물은 무슨 색이에요?", "That is a pretty color!",
        ["brown", "🟤", "It is", "It is brown.", "갈색이에요."], ["white", "⚪", "It is", "It is white.", "하얀색이에요."], ["black", "⚫", "It is", "It is black.", "검은색이에요."]),
    ],
  },
  {
    id: "food",
    title: "음식",
    emoji: "🍎",
    steps: [
      step("What food do you like?", "어떤 음식을 좋아해요?", "Yum! That sounds good.",
        ["pizza", "🍕", "I like", "I like pizza.", "나는 피자를 좋아해요."], ["cake", "🍰", "I like", "I like cake.", "나는 케이크를 좋아해요."], ["bread", "🍞", "I like", "I like bread.", "나는 빵을 좋아해요."]),
      step("What do you like to drink?", "무엇을 마시는 걸 좋아해요?", "Good choice!",
        ["milk", "🥛", "I like", "I like milk.", "나는 우유를 좋아해요."], ["water", "💧", "I like", "I like water.", "나는 물을 좋아해요."], ["juice", "🧃", "I like", "I like juice.", "나는 주스를 좋아해요."]),
      step("Is it hot or cold?", "그건 뜨거워요, 차가워요?", "Oh, I see!",
        ["snow", "🧊", "It is", "It is cold.", "차가워요."], ["sun", "♨️", "It is", "It is hot.", "뜨거워요."]),
      step("Do you want an apple or a banana?", "사과를 줄까요, 바나나를 줄까요?", "Okay! Here you are.",
        ["apple", "🍎", "I want", "I want an apple.", "사과 주세요."], ["banana", "🍌", "I want", "I want a banana.", "바나나 주세요."]),
    ],
  },
  {
    id: "colors",
    title: "색",
    emoji: "🎨",
    steps: [
      step("What color do you like?", "어떤 색을 좋아해요?", "That is a great color!",
        ["red", "🔴", "I like", "I like red.", "나는 빨간색을 좋아해요."], ["blue", "🔵", "I like", "I like blue.", "나는 파란색을 좋아해요."], ["yellow", "🟡", "I like", "I like yellow.", "나는 노란색을 좋아해요."]),
      step("What color is your bag?", "가방은 무슨 색이에요?", "That sounds pretty!",
        ["black", "⚫", "My bag is", "My bag is black.", "내 가방은 검은색이에요."], ["pink", "🩷", "My bag is", "My bag is pink.", "내 가방은 분홍색이에요."], ["blue", "🔵", "My bag is", "My bag is blue.", "내 가방은 파란색이에요."]),
      step("What color is the sky now?", "지금 하늘은 무슨 색이에요?", "Thank you for telling me!",
        ["blue", "🔵", "The sky is", "The sky is blue.", "하늘은 파란색이에요."], ["gray", "🌫️", "The sky is", "The sky is gray.", "하늘은 회색이에요."], ["black", "🌃", "The sky is", "The sky is black.", "하늘은 검은색이에요."]),
      step("What is red?", "빨간 것은 무엇이 있을까요?", "Good thinking!",
        ["apple", "🍎", "An apple", "An apple is red.", "사과는 빨간색이에요."], ["flower", "🌹", "A flower", "A flower is red.", "꽃은 빨간색이에요."], ["car", "🚗", "A car", "A car is red.", "자동차는 빨간색이에요."]),
    ],
  },
  {
    id: "outside",
    title: "밖에서",
    emoji: "🌳",
    steps: [
      step("Do you like rain or snow?", "비가 좋아요, 눈이 좋아요?", "I like that, too!",
        ["snow", "❄️", "I like", "I like snow.", "나는 눈이 좋아요."], ["rain", "🌧️", "I like", "I like rain.", "나는 비가 좋아요."]),
      step("What do you see in the sky?", "하늘에 무엇이 보여요?", "Wow, how pretty!",
        ["sun", "☀️", "I see", "I see the sun.", "해가 보여요."], ["moon", "🌙", "I see", "I see the moon.", "달이 보여요."], ["star", "⭐", "I see", "I see a star.", "별이 보여요."]),
      step("What do you do outside?", "밖에서 무엇을 해요?", "That sounds fun!",
        ["run", "🏃", "I", "I run.", "나는 달려요."], ["walk", "🚶", "I", "I walk.", "나는 걸어요."], ["jump", "🤸", "I", "I jump.", "나는 뛰어요."]),
      step("Do you like trees or flowers?", "나무가 좋아요, 꽃이 좋아요?", "They are so pretty!",
        ["tree", "🌳", "I like", "I like trees.", "나는 나무가 좋아요."], ["flower", "🌸", "I like", "I like flowers.", "나는 꽃이 좋아요."]),
    ],
  },
  {
    id: "play",
    title: "놀이",
    emoji: "🏃",
    steps: [
      step("What do you like to do?", "무엇을 하는 걸 좋아해요?", "That sounds fun!",
        ["sing", "🎤", "I like to", "I like to sing.", "나는 노래하는 걸 좋아해요."], ["dance", "💃", "I like to", "I like to dance.", "나는 춤추는 걸 좋아해요."], ["run", "🏃", "I like to", "I like to run.", "나는 달리는 걸 좋아해요."]),
      step("Can you jump high?", "높이 뛸 수 있어요?", "You are doing great!",
        ["jump", "👍", "Yes,", "Yes, I can.", "네, 할 수 있어요."], ["sit", "👎", "No,", "No, I can't.", "아니요, 못 해요."]),
      step("What do you do at night?", "밤에 무엇을 해요?", "That sounds nice!",
        ["sleep", "😴", "I", "I sleep.", "나는 자요."], ["book", "📕", "I read", "I read a book.", "나는 책을 읽어요."], ["water", "💧", "I drink", "I drink water.", "나는 물을 마셔요."]),
      step("How do you feel now?", "지금 기분이 어때요?", "Thank you for telling me!",
        ["boy", "😊", "I am", "I am happy.", "나는 기분이 좋아요."], ["sleep", "🥱", "I am", "I am sleepy.", "나는 졸려요."], ["eat", "😋", "I am", "I am hungry.", "나는 배고파요."]),
    ],
  },
  {
    id: "things",
    title: "내 물건",
    emoji: "🎒",
    steps: [
      step("What is in your bag?", "가방에 무엇이 있어요?", "Good! You are ready.",
        ["book", "📕", "I have", "I have a book.", "책이 있어요."], ["pencil", "✏️", "I have", "I have a pencil.", "연필이 있어요."], ["notebook", "📓", "I have", "I have a notebook.", "공책이 있어요."]),
      step("What color is your pencil?", "연필은 무슨 색이에요?", "That is a nice color!",
        ["yellow", "🟡", "It is", "It is yellow.", "노란색이에요."], ["green", "🟢", "It is", "It is green.", "초록색이에요."], ["red", "🔴", "It is", "It is red.", "빨간색이에요."]),
      step("Do you like books?", "책을 좋아해요?", "Good for you!",
        ["book", "👍", "Yes,", "Yes, I do.", "네, 좋아해요."], ["bag", "👎", "No,", "No, I don't.", "아니요, 안 좋아해요."]),
      step("What do you want to draw?", "무엇을 그리고 싶어요?", "That will look great!",
        ["cat", "🐱", "I want to draw", "I want to draw a cat.", "고양이를 그리고 싶어요."], ["tree", "🌳", "I want to draw", "I want to draw a tree.", "나무를 그리고 싶어요."], ["star", "⭐", "I want to draw", "I want to draw a star.", "별을 그리고 싶어요."]),
    ],
  },
];

export const findTopic = (id: string) => TALK_TOPICS.find((t) => t.id === id);

/** 배운 단어의 대답이 앞에 오게 한다 */
export const knownFirst = (options: TalkOption[], known: (word: string) => boolean) => [...options.filter((o) => known(o.word)), ...options.filter((o) => !known(o.word))];

export const HELLO = "Hi! Let's talk!";
export const BYE = { en: "Great job! See you next time. Bye-bye!", ko: "아주 잘했어요! 다음에 또 만나요." };
export const WORRY = { en: "Thank you for telling me. Please tell your mom or dad now.", ko: "말해 줘서 고마워요. 지금 엄마 아빠나 믿을 수 있는 어른에게 꼭 이야기해 주세요." };
