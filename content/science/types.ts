/** 생각 묻기: 말하거나(첫머리를 보고) 보기에서 고른다. 맞고 틀림을 따지지 않는다. */
export type Ask = {
  /** 물음 위에 보여 주는 상황 */
  scene?: string;
  ask: string;
  /** 말문을 여는 첫머리 */
  starter: string;
  /** 아이들이 할 법한 생각 넷. "잘 모르겠어요"는 화면이 붙인다 */
  picks: [string, string, string, string];
};

export type ScienceQuiz = {
  q: string;
  /** 첫 보기가 답. 화면이 섞어서 보여 준다 */
  choices: [string, string, string];
  /** 처음 틀렸을 때 짚어 주는 말 */
  hint: string;
  why: string;
};

export type ScienceLesson = {
  /** 학년군-단원-차시. 저장된 기록과 이어지므로 바꾸지 않는다 */
  id: string;
  title: string;
  emoji: string;
  /** 2022 개정 과학과 성취기준 */
  standard: string;
  guess: { scene: string; ask: string; choices: string[] };
  before: Ask;
  /** 해 보기 화면의 이름 (components/science/ScienceLessonView.tsx의 LABS) */
  lab: "forms" | "freeze" | "dry" | "cup" | "still";
  labTitle: string;
  /** 해 보기에서 무엇을 하면 되는지 */
  labGuide: string;
  after: Ask;
  card: { body: string[]; /** 낱말 풀이. 한자말이 아니면 parts는 빈다 */ word: { name: string; parts: [root: string, gloss: string][]; mean: string } };
  quizzes: [ScienceQuiz, ScienceQuiz, ScienceQuiz];
  home: { title: string; need: string; steps: string[] };
  /** 사실의 근거 */
  sources: string[];
};
