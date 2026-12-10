/**
 * 낱말 뒤에 맞는 조사를 붙인다 — josa('제목', '을/를') → '제목을', josa('주소', '으로/로') → '주소로'.
 * 받침은 마지막 한글 · 숫자로 본다(따옴표 · 괄호는 건너뛴다). 알 수 없는 글자로 끝나면 받침이 없는 쪽.
 */
export type JosaPair = '을/를' | '이/가' | '은/는' | '과/와' | '으로/로';

/** 숫자를 읽었을 때의 받침(종성 번호) — 영 일 이 삼 사 오 육 칠 팔 구 */
const DIGIT_FINAL = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0];
const RIEUL = 8;

export function josa(word: string, pair: JosaPair): string {
  const last = word.replace(/[^\p{L}\p{N}]+$/u, '').slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  const final = /\d/.test(last) ? DIGIT_FINAL[Number(last)] : code >= 0 && code <= 11171 ? code % 28 : 0;
  const [closed, open] = pair.split('/');
  return word + (final === 0 || (pair === '으로/로' && final === RIEUL) ? open : closed);
}
