/**
 * Значение параметра маршрута строкой. Повторяемый параметр (`[...slug]`)
 * приходит массивом — берётся первое значение.
 *
 * @param param параметр из `route.params`.
 * @returns строка; пустая, если параметра нет.
 */
export function getRouteParam(
  param: string | Array<string> | undefined,
): string {
  if (Array.isArray(param)) {
    return param[0] ?? '';
  }

  return param ?? '';
}
