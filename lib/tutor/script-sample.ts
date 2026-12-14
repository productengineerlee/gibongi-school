/**
 * 개발용 견본 대본 (0-1-1). 사람이 쓴 것으로, AI가 만든 대본이 아니다.
 * /tutor/dev?view=script 에서 검토 화면을 로그인·API 키 없이 확인할 때 쓴다. 수업에는 쓰지 않는다.
 */

import { SceneSchema, ScriptSchema, type SceneKind, type Script, type ScriptInput, type ScriptScene } from "./script";

export const SAMPLE_OBJECTIVE = "0-1-1";

const SAMPLE_INPUT: ScriptInput = {
  title: "사과를 하나씩 세어 봐요",
  newIdea: "물건을 하나씩 짚으며 세고, 센 것과 안 센 것을 나눠 놓는 방법",
  review: [
    {
      phase: "hands_on",
      say: "자룡이랑 먼저 몸풀기! 별이 몇 개 있는지 눌러 볼래?",
      scene: { kind: "objects", thing: "별", a: 2, b: 0, layout: "row", shapes: [], text: "" },
      action: "tap_count",
      choices: [],
      answer: "2",
      ifRight: "하나, 둘! 손가락으로 잘 짚었어.",
      ifNotYet: "한 번 더 볼까? 별을 하나씩 눌러 보자.",
    },
  ],
  goal: "오늘은 사과를 하나도 빠뜨리지 않고 세는 방법을 찾아볼 거야!",
  story: {
    lines: ["자룡이가 바구니에 사과를 담아 왔어.", "그런데 사과가 여기저기 흩어져 버렸지 뭐야!", "몇 개인지 같이 세어 줄래?"],
    scene: { kind: "objects", thing: "사과", a: 4, b: 0, layout: "scattered", shapes: [], text: "" },
  },
  steps: [
    {
      phase: "hands_on",
      say: "사과를 하나 셀 때마다 눌러 봐. 누른 사과는 표시가 생겨.",
      scene: { kind: "objects", thing: "사과", a: 4, b: 0, layout: "scattered", shapes: [], text: "" },
      action: "tap_count",
      choices: [],
      answer: "4",
      ifRight: "누른 사과와 안 누른 사과를 잘 나눴구나!",
      ifNotYet: "거의 다 왔어! 아직 표시 없는 사과가 있나 볼까?",
    },
    {
      phase: "hands_on",
      say: "이번엔 귤이야. 줄을 서 있으니 왼쪽부터 차례로 눌러 볼까?",
      scene: { kind: "objects", thing: "귤", a: 5, b: 0, layout: "row", shapes: [], text: "" },
      action: "tap_count",
      choices: [],
      answer: "5",
      ifRight: "왼쪽부터 차례로 세니까 하나도 안 빠뜨렸어!",
      ifNotYet: "맨 왼쪽 귤부터 다시 하나씩 눌러 보자.",
    },
    {
      phase: "picture",
      say: "쿠키 그림을 보고 몇 개인지 골라 봐.",
      scene: { kind: "objects", thing: "쿠키", a: 3, b: 0, layout: "row", shapes: [], text: "" },
      action: "choose",
      choices: ["2", "3", "4"],
      answer: "3",
      ifRight: "끝까지 차근차근 셌구나!",
      ifNotYet: "손가락으로 하나씩 짚으면서 다시 세어 볼까?",
    },
  ],
  think: {
    question: "흩어진 사과를 셀 때, 어떻게 해서 하나도 안 빠뜨렸어?",
    choices: [
      { label: "센 사과는 눌러서 표시했어", sound: true },
      { label: "한쪽 끝부터 차례로 셌어", sound: true },
      { label: "눈으로 대충 봤어", sound: false },
    ],
    sentenceFrame: "나는 ___해서 하나도 안 빠뜨렸어",
    modelAnswer: "나는 센 사과를 옆으로 옮겨서 하나도 안 빠뜨렸어.",
  },
  otherWays: [
    { name: "옮기며 세기", say: "센 것을 옆으로 옮기면서 세는 방법도 있어. 그걸 '옮기며 세기'라고 해!" },
  ],
  doubt: {
    say: "자룡이가 세어 봤는데 사과가 다섯 개래. 하나를 두 번 센 것 같은데, 맞을까?",
    scene: { kind: "objects", thing: "사과", a: 4, b: 0, layout: "scattered", shapes: [], text: "" },
    wrongClaim: "5",
    fix: "고마워, 같은 사과를 두 번 눌렀네! 다시 세니 네 개야.",
  },
  closing: {
    say: "마지막으로 구슬이 몇 개인지 세어 볼래?",
    scene: { kind: "objects", thing: "구슬", a: 3, b: 0, layout: "row", shapes: [], text: "" },
    answer: "3",
    bye: "오늘 하나씩 세는 방법을 찾았어! 내일 또 만나!",
  },
  misconceptions: [
    {
      misconceptionId: "0-1-1:a",
      sign: "흩어진 물건을 셀 때 하나를 건너뛰어 개수가 하나 적게 나온다",
      probe: "어느 사과부터 세기 시작했어? 손가락으로 보여 줄래?",
      reteach: ["센 사과는 눌러서 표시해 보자.", "표시 없는 사과가 남았는지 마지막에 한 번 살펴봐."],
      hints: ["다시 한 번 천천히 볼까?", "센 사과를 하나씩 눌러서 표시해 봐.", "먼저 위쪽 사과만 세어 볼까?", "하나, 둘, 셋… 그다음은?"],
    },
    {
      misconceptionId: "0-1-1:b",
      sign: "같은 물건을 두 번 세어 개수가 하나 많게 나온다",
      probe: "이 사과는 몇 번 셌어?",
      reteach: ["한 번 센 사과는 표시가 있지? 표시 있는 건 다시 세지 않아.", "사과를 옆으로 옮기면서 세면 두 번 안 세게 돼."],
      hints: ["거의 다 왔어! 다시 볼까?", "표시가 있는 사과는 건너뛰어 봐.", "아직 표시 없는 사과만 찾아볼까?", "표시 있는 사과 개수만 세어 볼까?"],
    },
    {
      misconceptionId: "0-1-1:c",
      sign: "'하나, 둘, 넷'처럼 수 이름 순서가 섞인다",
      probe: "자룡이랑 같이 수를 불러 볼까? 하나, 둘, 그다음은?",
      reteach: ["하나, 둘, 셋, 넷, 다섯을 노래처럼 같이 불러 보자.", "손가락을 하나씩 펴면서 불러 볼까?"],
      hints: ["천천히 다시 불러 볼까?", "손가락을 하나씩 펴면서 세어 봐.", "하나, 둘까지 같이 해 보자.", "하나, 둘, ___, 넷!"],
    },
  ],
  feelings: {
    tired: "조금 쉬었다 할까? 기지개 한 번 쭉 켜 보자!",
    stuck: "이번엔 조금 더 쉬운 걸로 해 보자.",
    proud: "끝까지 세어 봤구나! 정말 멋져.",
    offTopic: "와, 재미있는 이야기다! 사과 세기 마저 하고 또 들려줘.",
    worry: "그건 엄마 아빠께 꼭 말해 보자. 자룡이도 응원할게.",
  },
  parent: {
    intent: "흩어진 물건을 셀 때 하나를 빠뜨리거나 두 번 세는 실수를 줄이는 차시예요. 센 것과 안 센 것을 나누는 방법(표시하기, 옮기기)을 아이가 직접 찾게 합니다.",
    homePlay: "식탁에 과자를 흩어 놓고, 하나씩 접시로 옮기며 함께 세어 보세요.",
  },
};

export const SAMPLE_SCRIPT: Script = ScriptSchema.parse(SAMPLE_INPUT);

/** 그림 종류마다 견본 하나 (/tutor/dev?view=scenes): 대본 그림 → 화면 그림이 제대로 바뀌는지 본다 */
const SCENE_INPUTS: [SceneKind, string, Partial<ScriptScene>][] = [
  ["objects", "0-1-1", { a: 4, layout: "scattered", thing: "귤" }],
  ["groups", "0-1-3", { a: 3, b: 4, layout: "left", thing: "쿠키" }],
  ["split", "0-1-4", { a: 5, b: 2, thing: "구슬" }],
  ["take_away", "1-3-4", { a: 7, b: 3, thing: "사과" }],
  ["ten_frame", "1-1-2", { a: 7 }],
  ["line", "1-1-3", { words: ["사과", "귤", "별", "쿠키", "구슬"], a: 3 }],
  ["shapes", "0-1-6", { shapes: [{ shape: "circle", rotation: 0 }, { shape: "triangle", rotation: 30 }, { shape: "square", rotation: 0 }] }],
  ["figure", "2-3-1", { shapes: [{ shape: "triangle", rotation: 180 }] }],
  ["solids", "1-2-1", { words: ["box", "cylinder", "ball"] }],
  ["pencils", "1-4-1", { a: 7, b: 5, c: 0, d: 2 }],
  ["seesaw", "1-4-2", { words: ["🪨", "🎈"], layout: "left" }],
  ["areas", "1-4-3", { a: 3, b: 2, c: 2, d: 2, on: true }],
  ["cups", "1-4-4", { a: 1, b: 4, c: 3, d: 2 }],
  ["bundles", "2-1-1", { a: 4, b: 7 }],
  ["number_sentence", "2-4-1", { text: "8 + 5 = ?" }],
  ["clock", "2-3-3", { a: 3, b: 30 }],
  ["pattern", "2-5-1", { shapes: [{ shape: "circle", rotation: 0 }, { shape: "triangle", rotation: 0 }, { shape: "circle", rotation: 0 }, { shape: "triangle", rotation: 0 }] }],
  ["blocks", "3-1-2", { a: 2, b: 4, c: 6 }],
  ["outline", "3-2-1", { outlines: [{ shape: "triangle", rotation: 0 }, { shape: "open_triangle", rotation: 0 }, { shape: "curved_triangle", rotation: 0 }] }],
  ["cubes", "3-2-4", { nums: [2, 1, 3], nums2: [1, 0, 0], a: 3, b: 3, layout: "left" }],
  ["ruler", "3-4-2", { a: 2, b: 9, c: 12 }],
  [
    "tokens",
    "3-5-1",
    {
      tokens: [
        { shape: "circle", color: "빨강", big: true },
        { shape: "triangle", color: "파랑", big: false },
        { shape: "square", color: "노랑", big: true },
        { shape: "circle", color: "파랑", big: false },
      ],
    },
  ],
  ["equal_groups", "3-6-2", { a: 3, b: 4, thing: "별" }],
  ["table", "4-2-2", { words: ["×|1|2|3", "2|2|4|6", "3|3|?|9"], on: true }],
  ["calendar", "4-4-5", { a: 5, b: 3, c: 31, nums: [5, 12] }],
  ["graph", "4-5-2", { words: ["사과", "귤", "포도"], nums: [3, 5, 2], a: 6 }],
];

export const SCENE_SAMPLES: { kind: SceneKind; objectiveId: string; scene: ScriptScene }[] = SCENE_INPUTS.map(([kind, objectiveId, fields]) => ({
  kind,
  objectiveId,
  scene: SceneSchema.parse({ ...fields, kind }),
}));
