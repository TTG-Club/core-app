import type { Ref } from 'vue';
import type { LocationQuery } from 'vue-router';

/**
 * Параметры адреса, которые фильтр раздела вернул сам: выбор запомнен с
 * прошлого захода, а страницу открыли по ссылке без него.
 *
 * Пишет сюда `useFilter` перед заменой адреса, читает `useSectionDetail`: по
 * адресу такую замену не отличить от смены фильтра пользователем, а открытую
 * по ссылке карточку она закрывать не должна.
 *
 * @returns Восстановленные параметры либо `undefined`, если их уже учли.
 */
export function useRestoredFilterQuery(): Ref<LocationQuery | undefined> {
  return useState<LocationQuery | undefined>(
    'section-restored-filter-query',
    () => undefined,
  );
}
