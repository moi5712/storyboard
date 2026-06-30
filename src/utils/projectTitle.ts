const NEW_PROJECT_TITLE_PATTERN = /^新劇本(\d+)$/;

/** 依現有劇本標題產生下一個「新劇本N」預設名稱 */
export function nextDefaultProjectTitle(existingTitles: string[]): string {
  let max = 0;
  for (const title of existingTitles) {
    const match = title.trim().match(NEW_PROJECT_TITLE_PATTERN);
    if (match) {
      max = Math.max(max, Number.parseInt(match[1], 10));
    }
  }
  return `新劇本${max + 1}`;
}
