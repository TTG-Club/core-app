import type { Ref } from 'vue';

/**
 * Идёт ли загрузка данных, которые запрашиваются только в браузере. До
 * монтирования страницы — всегда «да»: сервер нарисовал заглушку, и первая
 * отрисовка в браузере обязана совпасть с ней. Если ответ пришёл раньше,
 * чем страница ожила, без этого заголовок и содержимое расходились бы с
 * серверной разметкой и заглушка оставалась на экране.
 *
 * @param status Состояние запроса `useAsyncData`.
 * @returns Признак загрузки.
 */
export function useClientLoading(status: Ref<string>) {
  const isMounted = useMounted();

  return computed(
    () =>
      !isMounted.value || status.value === 'pending' || status.value === 'idle',
  );
}
