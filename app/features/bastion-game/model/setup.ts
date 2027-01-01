import type {
  BASTION_CREATE_STEPS,
  FACILITY_SETUP_SECTIONS,
} from './constants';
import type {
  CatalogFacility,
  FacilitySetupRequest,
  PlayerBastionMember,
  SelectedChoice,
} from './schema';

import {
  BASIC_FACILITY_DEFAULT_ICON,
  BASIC_FACILITY_ICONS,
  FACILITY_DETAILS_SEPARATOR,
  FACILITY_SEARCH_LOCALE,
  FACILITY_SETUP_LABELS,
  SPECIAL_FACILITY_PROGRESSION,
  STARTING_BASIC_SPACES,
} from './constants';
import { findByFacilityUrl } from './utils';

export type StartingBasicSpace = (typeof STARTING_BASIC_SPACES)[number];

export type FacilitySetupSection = (typeof FACILITY_SETUP_SECTIONS)[number];

/** Шаг создания бастиона. */
export type BastionCreateStep = (typeof BASTION_CREATE_STEPS)[number];

/** Отбор в каталоге специализированных сооружений. */
export interface SpecialFacilityFilter {
  /** Часть названия или требования. */
  query: string;
  /** Уровень сооружения; без него — любой. */
  level?: number;
  /** Код приказа; без него — любой. */
  order?: string;
  /** Только сооружения без требований. */
  withoutPrerequisite: boolean;
}

/** Сооружения одного уровня. */
export interface FacilityLevelGroup {
  level: number;
  facilities: Array<CatalogFacility>;
}

const STARTING_BASIC_SPACE_SET: ReadonlySet<string> = new Set(
  STARTING_BASIC_SPACES,
);

/** Выбранное специализированное сооружение и его выборы (название выбора → варианты). */
export interface SpecialFacilityDraft {
  facilityUrl: string;
  choices: Record<string, Array<string>>;
}

/** Выбор сооружения справочника с вариантами для селекта. */
export interface CatalogFacilityChoice {
  name: string;
  /** Сколько вариантов можно взять. */
  count: number;
  items: Array<{ label: string; value: string; description?: string }>;
}

/** Черновик стартового выбора сооружений персонажа. */
export interface FacilitySetupDraft {
  basic: Record<StartingBasicSpace, string | undefined>;
  special: Array<SpecialFacilityDraft>;
}

/**
 * Проверяет, что пространство — одно из стартовых для базовых сооружений.
 *
 * @param space Код пространства.
 * @returns true для тесного и вместительного.
 */
function isStartingBasicSpace(space: string): space is StartingBasicSpace {
  return STARTING_BASIC_SPACE_SET.has(space);
}

/**
 * Пустой черновик: для персонажа, у которого сооружений ещё нет.
 *
 * @returns Черновик без выбранных сооружений.
 */
export function createEmptySetupDraft(): FacilitySetupDraft {
  return { basic: { CRAMPED: undefined, ROOMY: undefined }, special: [] };
}

/**
 * Собирает черновик из уже выбранных сооружений персонажа.
 *
 * @param member Персонаж в бастионе.
 * @returns Черновик для экрана выбора.
 */
export function createSetupDraft(
  member: PlayerBastionMember,
): FacilitySetupDraft {
  const draft = createEmptySetupDraft();

  for (const facility of member.facilities) {
    if (facility.category?.value === 'BASIC') {
      if (isStartingBasicSpace(facility.space.value)) {
        draft.basic[facility.space.value] = facility.facilityUrl;
      }

      continue;
    }

    draft.special.push({
      facilityUrl: facility.facilityUrl,
      choices: Object.fromEntries(
        facility.choices.map((choice) => [choice.name, [...choice.options]]),
      ),
    });
  }

  return draft;
}

/**
 * Превращает черновик в запрос: пустые слоты и невыбранные варианты
 * выбрасываются — сервер принимает и частичный выбор.
 *
 * @param draft Черновик.
 * @param version Версия бастиона, с которой начата правка.
 * @returns Тело запроса.
 */
export function toSetupRequest(
  draft: FacilitySetupDraft,
  version: number,
): FacilitySetupRequest {
  const basic = STARTING_BASIC_SPACES.flatMap((space) => {
    const facilityUrl = draft.basic[space];

    return facilityUrl ? [{ facilityUrl, space }] : [];
  });

  const special = draft.special.map((selection) => ({
    facilityUrl: selection.facilityUrl,
    choices: Object.entries(selection.choices)
      .filter(([, options]) => options.length > 0)
      .map(([name, options]): SelectedChoice => ({ name, options })),
  }));

  return { basic, special, version };
}

/**
 * Базовые сооружения справочника по алфавиту.
 *
 * @param catalog Справочник.
 * @returns Базовые сооружения.
 */
export function getBasicFacilities(
  catalog: ReadonlyArray<CatalogFacility>,
): Array<CatalogFacility> {
  return catalog
    .filter((facility) => facility.category?.value === 'BASIC')
    .sort((first, second) => first.name.rus.localeCompare(second.name.rus));
}

/**
 * Специализированные сооружения, доступные персонажу: уровень сооружения не
 * выше уровня персонажа. Порядок — как в книге: по уровню, затем по алфавиту.
 *
 * @param catalog Справочник.
 * @param characterLevel Уровень персонажа.
 * @returns Доступные сооружения.
 */
export function getAvailableSpecialFacilities(
  catalog: ReadonlyArray<CatalogFacility>,
  characterLevel: number,
): Array<CatalogFacility> {
  return catalog
    .filter(
      (facility) =>
        facility.category?.value === 'SPECIAL'
        && (facility.level ?? 0) <= characterLevel,
    )
    .sort(
      (first, second) =>
        (first.level ?? 0) - (second.level ?? 0)
        || first.name.rus.localeCompare(second.name.rus),
    );
}

/**
 * Сколько раз сооружение уже выбрано в черновике.
 *
 * @param draft Черновик.
 * @param facilityUrl Сооружение.
 * @returns Число выборов.
 */
export function countSelected(
  draft: FacilitySetupDraft,
  facilityUrl: string,
): number {
  return draft.special.filter(
    (selection) => selection.facilityUrl === facilityUrl,
  ).length;
}

/**
 * Можно ли добавить ещё одно такое сооружение: лимит по уровню не исчерпан, и
 * сооружение либо ещё не выбрано, либо помечено «можно несколько».
 *
 * @param draft Черновик.
 * @param facility Сооружение справочника.
 * @param limit Лимит специализированных сооружений персонажа.
 * @returns true, если добавить можно.
 */
export function canAddSpecial(
  draft: FacilitySetupDraft,
  facility: CatalogFacility,
  limit: number,
): boolean {
  if (draft.special.length >= limit) {
    return false;
  }

  return !!facility.repeatable || countSelected(draft, facility.url) === 0;
}

/**
 * Лимит специализированных сооружений по уровню персонажа, как его считает
 * core-api: до 5 уровня их нет.
 *
 * @param characterLevel Уровень персонажа.
 * @returns Сколько специализированных сооружений можно выбрать.
 */
export function getSpecialFacilityLimit(characterLevel: number): number {
  return SPECIAL_FACILITY_PROGRESSION.reduce(
    (limit, step) => (characterLevel >= step.level ? step.count : limit),
    0,
  );
}

/**
 * Выбраны ли оба стартовых базовых сооружения.
 *
 * @param draft Черновик.
 * @returns true, если тесное и вместительное выбраны.
 */
export function isBasicChosen(draft: FacilitySetupDraft): boolean {
  return STARTING_BASIC_SPACES.every((space) => !!draft.basic[space]);
}

/**
 * Оставляет в черновике только то, что персонаж может взять: сооружения не
 * выше его уровня и не больше лимита. Нужно, когда уровень меняют после выбора.
 *
 * @param draft Черновик.
 * @param available Специализированные сооружения, доступные по уровню.
 * @param limit Лимит специализированных сооружений.
 * @returns Специализированные сооружения, которые остаются в черновике.
 */
export function fitSpecialToLevel(
  draft: FacilitySetupDraft,
  available: ReadonlyArray<CatalogFacility>,
  limit: number,
): Array<SpecialFacilityDraft> {
  const urls = new Set(available.map((facility) => facility.url));

  return draft.special
    .filter((selection) => urls.has(selection.facilityUrl))
    .slice(0, limit);
}

/**
 * Подпись сооружения справочника: пространство, приказы, «можно несколько».
 * Уровня в ней нет: список сгруппирован по уровням.
 *
 * @param facility Сооружение справочника.
 * @returns Строка подробностей.
 */
export function getCatalogFacilityDetails(facility: CatalogFacility): string {
  return [
    facility.space?.name ?? '',
    (facility.orders ?? []).map((order) => order.name).join(', '),
    facility.repeatable ? FACILITY_SETUP_LABELS.repeatable : '',
  ]
    .filter(Boolean)
    .join(FACILITY_DETAILS_SEPARATOR);
}

/**
 * Значок базового сооружения.
 *
 * @param facilityUrl Адрес сооружения в справочнике.
 * @returns Название значка.
 */
export function getBasicFacilityIcon(facilityUrl: string): string {
  return (
    findByFacilityUrl(BASIC_FACILITY_ICONS, facilityUrl)
    ?? BASIC_FACILITY_DEFAULT_ICON
  );
}

/**
 * Приказы, которые встречаются у сооружений, по алфавиту и без повторов.
 *
 * @param facilities Сооружения справочника.
 * @returns Пункты для селекта.
 */
export function getFacilityOrderOptions(
  facilities: ReadonlyArray<CatalogFacility>,
): Array<{ label: string; value: string }> {
  const names = new Map(
    facilities.flatMap((facility) =>
      (facility.orders ?? []).map((order) => [order.value, order.name]),
    ),
  );

  return [...names]
    .map(([value, label]) => ({ label, value }))
    .sort((first, second) => first.label.localeCompare(second.label));
}

/**
 * Отбирает сооружения каталога: по строке поиска (русское и английское
 * название, требование), уровню, приказу и отсутствию требований.
 *
 * @param facilities Сооружения справочника.
 * @param filter Отбор.
 * @returns Подходящие сооружения в том же порядке.
 */
export function filterSpecialFacilities(
  facilities: ReadonlyArray<CatalogFacility>,
  filter: SpecialFacilityFilter,
): Array<CatalogFacility> {
  const needle = filter.query.trim().toLocaleLowerCase(FACILITY_SEARCH_LOCALE);

  return facilities.filter((facility) => {
    const isFound = [
      facility.name.rus,
      facility.name.eng,
      facility.prerequisite?.name ?? '',
    ].some((text) =>
      text.toLocaleLowerCase(FACILITY_SEARCH_LOCALE).includes(needle),
    );

    return (
      isFound
      && (filter.level === undefined || facility.level === filter.level)
      && (!filter.order
        || (facility.orders ?? []).some(
          (order) => order.value === filter.order,
        ))
      && !(filter.withoutPrerequisite && facility.prerequisite)
    );
  });
}

/**
 * Раскладывает сооружения по уровням, сохраняя порядок внутри уровня.
 *
 * @param facilities Сооружения справочника.
 * @returns Группы по возрастанию уровня.
 */
export function groupFacilitiesByLevel(
  facilities: ReadonlyArray<CatalogFacility>,
): Array<FacilityLevelGroup> {
  const groups = new Map<number, Array<CatalogFacility>>();

  for (const facility of facilities) {
    const level = facility.level ?? 0;

    groups.set(level, [...(groups.get(level) ?? []), facility]);
  }

  return [...groups]
    .map(([level, levelFacilities]) => ({ level, facilities: levelFacilities }))
    .sort((first, second) => first.level - second.level);
}

/**
 * Оставляет не больше положенного числа вариантов. Когда вариант один, новый
 * заменяет прежний: иначе прежний пришлось бы сначала снимать.
 *
 * @param options Отмеченные варианты в порядке выбора.
 * @param count Сколько вариантов можно взять.
 * @returns Варианты, которые останутся в черновике.
 */
export function limitChoiceOptions(
  options: ReadonlyArray<string>,
  count: number,
): Array<string> {
  return count === 1 ? options.slice(-1) : options.slice(0, count);
}

/**
 * Выборы сооружения справочника с вариантами для селекта.
 *
 * @param facility Сооружение справочника.
 * @returns Выборы с названием, числом вариантов и списком. Описание
 * варианта — например, что создаётся инструментом мастерской.
 */
export function getCatalogFacilityChoices(
  facility: CatalogFacility,
): Array<CatalogFacilityChoice> {
  return (facility.choices ?? []).flatMap((choice) =>
    choice.name
      ? [
          {
            name: choice.name,
            count: choice.count ?? 1,
            items: (choice.options ?? []).flatMap((option) =>
              option.name
                ? [
                    {
                      label: option.name,
                      value: option.name,
                      description: option.description ?? undefined,
                    },
                  ]
                : [],
            ),
          },
        ]
      : [],
  );
}
