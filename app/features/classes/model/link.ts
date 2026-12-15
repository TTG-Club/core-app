import type { ImageFrame, NameResponse, SourceResponse } from '~/shared/types';

import { CLASS_SECTION_PATH } from './constants';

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
   * Подкласс в списке класса привязан к нему дополнительной связью, а не свой.
   * Приходит только в списке подклассов класса.
   */
  linked?: boolean;
}

/**
 * Адрес страницы подкласса в контексте класса: `/classes/{класс}/{подкласс}`.
 * Подкласс бывает доступен нескольким классам, и у каждого из них свой адрес
 * подкласса.
 *
 * @param classUrl класс, от которого показан подкласс.
 * @param subclassUrl адрес подкласса.
 * @returns адрес страницы подкласса.
 */
export function getSubclassPath(classUrl: string, subclassUrl: string): string {
  return `${CLASS_SECTION_PATH}/${classUrl}/${subclassUrl}`;
}
