/** 한국 시간으로 1970-01-01부터 며칠째 */
export const dayNumber = (ms = Date.now()) => Math.floor((ms + 9 * 3600_000) / 86_400_000);
