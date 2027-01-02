/** 한글 글자를 첫소리·가운뎃소리·받침으로 나누고 합친다. 검사 스크립트도 쓰므로 다른 파일을 불러오지 않는다. */
export const INITIALS = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
export const VOWELS = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
export const FINALS = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];

/** [첫소리, 가운뎃소리, 받침]. 받침이 없으면 빈 글자 */
export type Parts = [initial: string, vowel: string, final: string];

export function splitSyllable(c: string): Parts {
  const n = c.charCodeAt(0) - 0xac00;
  return [INITIALS[Math.floor(n / 588)], VOWELS[Math.floor((n % 588) / 28)], FINALS[n % 28]];
}

export const joinSyllable = ([i, v, f]: Parts) => String.fromCharCode(0xac00 + (INITIALS.indexOf(i) * 21 + VOWELS.indexOf(v)) * 28 + FINALS.indexOf(f));
