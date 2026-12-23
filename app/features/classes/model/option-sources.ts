import type { ClassFeatureOption } from './detail';

/** Варианты умения после отбора по источникам. */
export interface FeatureOptionsBySources {
  /** Видимые варианты, в исходном порядке. */
  options: Array<ClassFeatureOption>;
  /** Сколько вариантов скрыто отбором. */
  hiddenCount: number;
}

/**
 * Убирает варианты умения из выключенных книг: выключенных в профиле (их
 * помечает сервер) и не выбранных в фильтре раздела классов.
 *
 * Отбираются только варианты, добавленные классу другой книгой. Варианты из
 * книги самого класса остаются всегда: класс уже открыт, и без них его умение
 * было бы пустым.
 *
 * @param options Варианты умения.
 * @param sourceAcronyms Акронимы источников, выбранных в фильтре раздела;
 *   `undefined` — раздел источники не сужает.
 * @returns Видимые варианты и число скрытых.
 */
export function filterFeatureOptionsBySources(
  options: ReadonlyArray<ClassFeatureOption>,
  sourceAcronyms?: ReadonlyArray<string>,
): FeatureOptionsBySources {
  const visibleOptions = options.filter((option) => {
    if (!option.otherSource) {
      return true;
    }

    if (option.sourceDisabled) {
      return false;
    }

    return (
      !sourceAcronyms
      || !option.source
      || sourceAcronyms.includes(option.source.name.label)
    );
  });

  return {
    options: visibleOptions,
    hiddenCount: options.length - visibleOptions.length,
  };
}
