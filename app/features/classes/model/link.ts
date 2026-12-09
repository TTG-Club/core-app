import type { ImageFrame, NameResponse, SourceResponse } from '~/shared/types';

import { CLASS_CONTEXT_QUERY_KEY, CLASS_SECTION_PATH } from './constants';

export interface ClassLinkResponse {
  url: string;
  name: NameResponse;
  source: SourceResponse;
  image: string;
  /** Кадр обложки; null — не настроен, картинка стоит по центру. */
  imageFrame?: ImageFrame | null;
  updatedAt: string;
  hasSubclasses?: boolean;

  /**
   * Подкласс в списке класса привязан к нему дополнительной связью, а не свой:
   * ссылка на него несёт контекст класса. Приходит только в списке подклассов
   * класса.
   */
  linked?: boolean;
}

/**
 * Адрес страницы подкласса из списка класса. Свой подкласс открывается по
 * каноническому адресу, привязанный — в контексте класса, из которого его
 * выбрали: иначе страница показала бы его от родительского класса.
 *
 * @param subclass подкласс из списка класса.
 * @param classUrl класс, из списка которого выбран подкласс.
 * @returns адрес страницы подкласса.
 */
export function getSubclassPath(
  subclass: Pick<ClassLinkResponse, 'url' | 'linked'>,
  classUrl: string,
): string {
  const path = `${CLASS_SECTION_PATH}/${subclass.url}`;

  return subclass.linked
    ? `${path}?${CLASS_CONTEXT_QUERY_KEY}=${encodeURIComponent(classUrl)}`
    : path;
}

/**
 * Адрес подкласса в контексте класса, которому он доступен. Родительский
 * класс контекста не требует: подкласс и так открывается от него.
 *
 * @param subclassUrl адрес подкласса.
 * @param classUrl класс контекста.
 * @param homeClassUrl родительский класс подкласса.
 * @returns адрес страницы подкласса.
 */
export function getSubclassContextPath(
  subclassUrl: string,
  classUrl: string,
  homeClassUrl: string | undefined,
): string {
  return getSubclassPath(
    { url: subclassUrl, linked: classUrl !== homeClassUrl },
    classUrl,
  );
}
