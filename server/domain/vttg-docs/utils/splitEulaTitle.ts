import { VTTG_EULA_FALLBACK_TITLE, VTTG_EULA_TITLE_PATTERN } from '../model';

/** Название соглашения и текст без него. */
export interface SplitVttgEula {
  title: string;
  body: string;
}

/**
 * Делит файл соглашения на заголовок первого уровня и остальное: заголовок
 * становится названием страницы сайта, а не дублируется в теле. Нет заголовка
 * первой строкой — название по умолчанию, текст целиком.
 *
 * @param markdown текст `EULA.md`
 * @returns название и тело соглашения
 */
export function splitVttgEulaTitle(markdown: string): SplitVttgEula {
  const trimmedMarkdown = markdown.trimStart();
  const titleMatch = trimmedMarkdown.match(VTTG_EULA_TITLE_PATTERN);
  const title = titleMatch?.[1]?.trim();

  if (!titleMatch || !title) {
    return { title: VTTG_EULA_FALLBACK_TITLE, body: markdown };
  }

  return { title, body: trimmedMarkdown.slice(titleMatch[0].length) };
}
