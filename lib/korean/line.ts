/** 한 줄 쓰기의 글 규칙. 화면과 서버, 검사 스크립트가 함께 쓰므로 다른 파일을 불러오지 않는다. */
export const LINE_MAX = 60;

/** 글자 수 (그림 글자도 하나로 센다) */
export const lineLength = (s: string) => [...s].length;

/** 줄바꿈과 겹친 빈칸을 한 칸으로 줄이고, 저장할 수 없는 글자를 뺀다 */
export const cleanLine = (s: string) => s.replace(/\s+/g, " ").replace(/[\p{Cc}\p{Cs}]/gu, "").trim();

/** 계정에 저장해도 되는 글인지 */
export const validLine = (s: unknown): s is string => typeof s === "string" && lineLength(s) <= LINE_MAX && cleanLine(s) === s;

export const hasEnding = (s: string) => /[.?!…~♡♥)”’"']$|\p{Extended_Pictographic}️?$/u.test(s.trim());

/** 말을 뒤에 잇는다 */
export const addWord = (s: string, w: string) => (s.trim() ? `${s.trimEnd()} ${w}` : w);
/** 마지막 말을 지운다 */
export const dropWord = (s: string) => s.trimEnd().replace(/\S+$/, "").trimEnd();
