import type { CatalogFilter, CatalogModule } from '~vttg-modules/model';

import { describe, expect, it } from 'vitest';

import {
  filterCatalogModules,
  getCatalogCountLabel,
  getCatalogModuleAuthorLabel,
  getCatalogModuleLinks,
  parseCatalogModules,
} from '~vttg-modules/model';

/**
 * Модуль каталога с заданными полями.
 * @param fields Поля, которыми модуль отличается от образца.
 */
function createCatalogModule(fields: Partial<CatalogModule>): CatalogModule {
  return {
    id: 'map-import',
    name: 'Импорт карт',
    version: '1.0.0',
    description: 'Загружает карты',
    author: 'Хранитель',
    icon: null,
    systemIds: [],
    repositoryUrl: 'https://github.com/a/b',
    manifestUrl: 'https://github.com/a/b/blob/main/module.json',
    downloadUrl: 'https://github.com/a/b/releases/latest/module.zip',
    approvedAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-28T10:00:00Z',
    ...fields,
  };
}

describe('разбор каталога', () => {
  it('пустое описание становится пустой строкой', () => {
    const [module] = parseCatalogModules([
      { ...createCatalogModule({}), description: null },
    ]);

    expect(module?.description).toBe('');
  });

  it('ответ без обязательных полей не проходит проверку', () => {
    expect(() => parseCatalogModules([{ id: 'map-import' }])).toThrow();
  });
});

describe('поиск по каталогу', () => {
  const modules = [
    createCatalogModule({
      id: 'dice',
      name: 'Кости',
      author: null,
      systemIds: ['dnd5e-2014'],
      updatedAt: '2026-11-21T10:00:00Z',
    }),
    createCatalogModule({ id: 'map', name: 'Импорт карт' }),
    createCatalogModule({
      id: 'tracker',
      name: 'Трекер боя',
      author: 'Мастер Подземелий',
      systemIds: ['dnd5e-2024'],
      updatedAt: '2026-11-30T10:00:00Z',
    }),
  ];

  /**
   * Идентификаторы отобранных модулей.
   * @param filter Поля фильтра, отличные от «всё по названию».
   */
  function filterIds(filter: Partial<CatalogFilter>): Array<string> {
    return filterCatalogModules(modules, {
      query: '',
      systemIds: [],
      sortOrder: 'name',
      ...filter,
    }).map(({ id }) => id);
  }

  it('без фильтров отдаёт всё по названию', () => {
    expect(filterIds({ query: '  ' })).toEqual(['map', 'dice', 'tracker']);
  });

  it('ищет без учёта регистра по названию, автору и идентификатору', () => {
    expect(filterIds({ query: 'КОСТИ' })).toEqual(['dice']);
    expect(filterIds({ query: 'мастер' })).toEqual(['tracker']);
    expect(filterIds({ query: 'map' })).toEqual(['map']);
  });

  it('по системе оставляет подходящие и универсальные модули', () => {
    expect(filterIds({ systemIds: ['dnd5e-2024'] })).toEqual([
      'map',
      'tracker',
    ]);
  });

  it('сортирует сначала обновлённые', () => {
    expect(filterIds({ sortOrder: 'updated' })).toEqual([
      'tracker',
      'map',
      'dice',
    ]);
  });

  it('не меняет исходный список', () => {
    const before = modules.map(({ id }) => id);

    filterIds({ sortOrder: 'updated' });

    expect(modules.map(({ id }) => id)).toEqual(before);
  });
});

describe('подписи каталога', () => {
  it('ссылки ведут в репозиторий, на манифест и на архив', () => {
    const module = createCatalogModule({});

    expect(getCatalogModuleLinks(module).map(({ to }) => to)).toEqual([
      module.repositoryUrl,
      module.manifestUrl,
      module.downloadUrl,
    ]);
  });

  it('автор подписан, без автора строки нет', () => {
    expect(getCatalogModuleAuthorLabel(createCatalogModule({}))).toBe(
      'Автор: Хранитель',
    );

    expect(
      getCatalogModuleAuthorLabel(createCatalogModule({ author: null })),
    ).toBeNull();
  });

  it('счётчик показывает найденное из всего только при поиске', () => {
    expect(getCatalogCountLabel(3, 3)).toBe('Модулей: 3');
    expect(getCatalogCountLabel(1, 3)).toBe('Модулей: 1 из 3');
  });
});
