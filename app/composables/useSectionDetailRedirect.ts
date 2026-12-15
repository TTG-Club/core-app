/**
 * Хелпер для детальных страниц [url].vue.
 * Автоматически перенаправляет на родительский список с query-параметром
 * detail, если активирован сплит-режим (Wide Mode).
 *
 * @param parentRouteName Имя роута родительского списка (например, 'spells', 'feats').
 * @param detailUrl Адрес записи для сплит-панели, если он не в параметре `url`
 *   (страница подкласса `/classes/{класс}/{подкласс}`).
 * @param detailQuery Контекст записи, который сплит-панель держит рядом с
 *   `detail` (класс, от которого открыт подкласс). Ключ с `undefined`
 *   убирается из адреса: страница класса не тянет в панель чужой контекст.
 * @returns Путь раздела (например, '/spells'): по нему страница записи на
 *   телефоне листает соседние записи списка.
 */
export function useSectionDetailRedirect(
  parentRouteName: string,
  detailUrl?: string,
  detailQuery?: Record<string, string | undefined>,
): string {
  const route = useRoute();
  const sectionPath = `/${parentRouteName}`;
  const { isSplitActive } = useLayoutWidth();

  // Якорь сохраняется: deep-link на комментарий должен пережить редирект.
  // Query тоже: ссылка вида `/glossary/X?source=…` (так её пишет баг-репорт из
  // широкого режима) должна открыть список с теми же фильтрами и источниками.
  const splitLocation = {
    name: parentRouteName,
    query: {
      ...route.query,
      ...detailQuery,
      detail: detailUrl ?? route.params.url,
    },
    hash: route.hash,
  };

  // Серверный redirect: если Wide Mode + десктоп,
  // сразу перенаправляем на список с query.detail
  if (import.meta.server && isSplitActive.value) {
    navigateTo(splitLocation, { replace: true, redirectCode: 302 });

    return sectionPath;
  }

  watch(
    isSplitActive,
    (splitActive) => {
      if (splitActive) {
        navigateTo(splitLocation, { replace: true });
      }
    },
    { immediate: true },
  );

  return sectionPath;
}
