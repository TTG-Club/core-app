import type { ActiveEffect } from '~active-effects/model';
import type { FeatEditorRows, FeatMechanics } from '~feats/model';

import type {
  ClassColumnCreate,
  ClassCreate,
  ClassFeatureCreate,
  ClassFeatureOptionCreate,
  ClassFeatureOptionsChoiceCreate,
  ClassMechanicsHolderCreate,
  WeaponProficiencyCreate,
  WeaponPropertyFilterCreate,
} from './create';

import { z } from 'zod';

import {
  EFFECT_FORM_CONTEXT,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
} from '~active-effects/model';
import {
  buildFeatMechanics,
  createFeatMechanics,
  createPrerequisiteDetails,
  fromFeatEditorRows,
  parseLoadedMechanics,
  toFeatEditorRows,
} from '~feats/model';

import {
  CLASS_OPTIONS_REPLACEMENT_VALUES,
  WEAPON_GROUP_VALUES,
} from './constants';
import { getLegacyFeatureFlags, withLegacyFeatureRows } from './features';

/**
 * Разбор загруженного класса и подготовка формы к отправке.
 *
 * Дары и эффекты приходят из `GET /api/v2/classes/{url}/raw` блоками JSONB: у
 * записей, сохранённых до их появления, блоков нет вовсе. Задача разбора не
 * подставить значения, а отсеять чужое — недостающее дозаполняет слияние с
 * начальным состоянием формы внутри `useWorkshopForm`.
 */

/**
 * Поля умения, которые форма не правит напрямую: флаги прежних лет и блок
 * выбора навыков. Все они читаются в строки даров при загрузке
 * (`withLegacyFeatureRows`) и выводятся из строк при сохранении.
 */
const featureSchema = z.object({
  informationalOnly: z.boolean().optional(),
  abilityImprovement: z.boolean().nullish(),
  fightingStyleChoice: z.boolean().nullish(),
  skillChoice: z
    .object({
      count: z.number().optional(),
      skills: z.array(z.string()).optional(),
    })
    .nullish(),
});

/**
 * Настройка выбора из вариантов умения. Поля нет у записей, сохранённых до её
 * появления, и у умений, список вариантов которых остаётся справочным.
 */
const optionsChoiceSchema = z.object({
  label: z.string().nullish(),
  count: z.coerce.number().nullish(),
  scaling: z
    .array(
      z.object({
        level: z.coerce.number(),
        count: z.coerce.number(),
      }),
    )
    .nullish(),
  // Незнакомое значение не роняет всю настройку: замена просто пропадает
  replacement: z
    .enum(CLASS_OPTIONS_REPLACEMENT_VALUES)
    .nullish()
    .catch(undefined),
});

/**
 * Строка владения оружием «по свойству». Строка с незнакомой группой или без
 * свойства отбрасывается поштучно, а не роняет весь список.
 */
const weaponPropertyFilterSchema = z.object({
  group: z.enum(WEAPON_GROUP_VALUES),
  property: z.string().min(1),
});

/**
 * Разбирает строки владения оружием «по свойству». Поля нет у классов,
 * сохранённых до его появления: тогда список пустой.
 *
 * @param raw сырой блок владения оружием (`weapon`) из ответа сервера.
 * @returns строки для формы.
 */
function parseWeaponPropertyFilters(
  raw: unknown,
): Array<WeaponPropertyFilterCreate> {
  const filters = isRecord(raw) ? raw.propertyFilters : undefined;

  if (!Array.isArray(filters)) {
    return [];
  }

  return filters.flatMap((filter) => {
    const parsed = weaponPropertyFilterSchema.safeParse(filter);

    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Подставляет в блок владений разобранные строки оружия «по свойству».
 *
 * @param raw сырой блок владений (`proficiency` или `multiclassProficiency`).
 * @returns блок с разобранным `weapon.propertyFilters`; не объект — как есть.
 */
function parseProficiencyBlock(raw: unknown): unknown {
  if (!isRecord(raw)) {
    return raw;
  }

  const weapon = isRecord(raw.weapon) ? raw.weapon : {};

  return {
    ...raw,
    weapon: {
      ...weapon,
      propertyFilters: parseWeaponPropertyFilters(weapon),
    },
  };
}

/**
 * Готовит блок владения оружием к отправке: недописанная строка «по свойству»
 * без группы или свойства ничего не значит и на сервер не уходит.
 *
 * @param weapon блок владения оружием из состояния формы.
 * @returns блок для тела запроса.
 */
export function transformWeaponProficiency(
  weapon: WeaponProficiencyCreate,
): WeaponProficiencyCreate {
  return {
    ...weapon,
    propertyFilters: weapon.propertyFilters.filter(
      (filter) => !!filter.group && !!filter.property,
    ),
  };
}

/**
 * Разбирает настройку выбора из вариантов умения.
 *
 * @param raw сырое значение из ответа сервера.
 * @returns настройка выбора; `undefined` — список только справочный.
 */
function parseOptionsChoice(
  raw: unknown,
): ClassFeatureOptionsChoiceCreate | undefined {
  const parsed = optionsChoiceSchema.safeParse(raw);

  if (!parsed.success) {
    return undefined;
  }

  return {
    label: parsed.data.label ?? undefined,
    count: parsed.data.count ?? undefined,
    scaling: (parsed.data.scaling ?? []).map((step) => ({
      level: step.level,
      count: step.count,
    })),
    replacement: parsed.data.replacement ?? undefined,
  };
}

/**
 * Готовит настройку выбора к отправке: пустая подпись и пустые ступени в теле
 * запроса не нужны, а сама настройка уходит целиком — по её наличию потребитель
 * и отличает выбираемый список от справочного.
 *
 * @param choice настройка выбора из состояния формы.
 * @returns настройка для тела запроса.
 */
function transformOptionsChoice(
  choice: ClassFeatureOptionsChoiceCreate | undefined,
): ClassFeatureOptionsChoiceCreate | undefined {
  if (!choice) {
    return undefined;
  }

  return {
    label: choice.label?.trim() || undefined,
    count: choice.count,
    scaling: choice.scaling.filter((step) => step.level > 0 && step.count > 0),
    replacement: choice.replacement,
  };
}

/**
 * Проверяет, что значение — объект: у полей, которые схема не описывает
 * (`mechanics`, `activeEffects`), свои разборщики, и обратиться к ним можно
 * только у объекта.
 *
 * @param value сырое значение.
 * @returns признак объекта.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Разбирает список слагов из ответа сервера: запись, сохранённая до появления
 * поля, его не несёт, и форма получает пустой список.
 *
 * @param raw сырое значение поля.
 * @returns слаги; пустой список — поле не пришло или пришло не списком строк.
 */
function parseStringArray(raw: unknown): Array<string> {
  const parsed = z.array(z.string()).safeParse(raw);

  return parsed.success ? parsed.data : [];
}

/**
 * Собирает у носителя даров разобранную механику, эффекты и строки редактора.
 *
 * Предусловий у класса нет: строки собираются с пустым предусловием, вкладки
 * требований в его форме тоже нет.
 *
 * @param raw сырой носитель даров из ответа сервера.
 * @returns блоки формы: механика, эффекты и строки редактора.
 */
function parseMechanicsHolder(raw: unknown): {
  mechanics: FeatMechanics;
  activeEffects: Array<ActiveEffect>;
  editorRows: FeatEditorRows;
} {
  const source = isRecord(raw) ? raw : {};
  const mechanics = parseLoadedMechanics(source.mechanics);

  return {
    mechanics,
    // Эффекты разбирает своя схема раздела: битый эффект отбрасывается
    // поштучно, а не роняет весь список
    activeEffects: normalizeLoadedActiveEffects(source.activeEffects),
    editorRows: toFeatEditorRows(mechanics, createPrerequisiteDetails()),
  };
}

/**
 * Пересобирает дары носителя из строк редактора и чистит блок перед отправкой.
 *
 * @param holder механика и строки одного носителя даров.
 * @returns готовая к отправке механика; `undefined` — даров нет.
 */
function buildMechanics(
  holder: ClassMechanicsHolderCreate,
): FeatMechanics | undefined {
  const built = holder.editorRows
    ? fromFeatEditorRows(
        holder.editorRows,
        holder.mechanics ?? createFeatMechanics(),
      ).mechanics
    : holder.mechanics;

  return built ? buildFeatMechanics(built) : undefined;
}

/**
 * Приводит вариант умения к структуре формы: дары и эффекты у него те же, что у
 * самого умения, и разбирает их тот же разборщик.
 *
 * @param raw сырой вариант из ответа сервера.
 * @returns вариант с разобранными дарами и эффектами.
 */
function parseFeatureOption(raw: unknown): Record<string, unknown> {
  const source = isRecord(raw) ? raw : {};

  return {
    ...source,
    ...parseMechanicsHolder(source),
  };
}

/**
 * Приводит умение класса к структуре формы.
 *
 * Флаги повышения характеристик и боевого стиля и блок выбора навыков читаются
 * в строки даров: форма правит их только строками. Списки роста и вариантов
 * приходят и пустыми, и пропущенными — форме нужны массивы.
 *
 * @param raw сырое умение из ответа сервера.
 * @returns умение с разобранными дарами и эффектами.
 */
function parseFeature(raw: unknown): Record<string, unknown> {
  const source = isRecord(raw) ? raw : {};
  const parsed = featureSchema.safeParse(source);
  const holder = parseMechanicsHolder(source);

  const legacy = parsed.success ? parsed.data : {};

  const skillChoice = legacy.skillChoice
    ? {
        count: legacy.skillChoice.count ?? 1,
        skills: legacy.skillChoice.skills ?? [],
      }
    : undefined;

  return {
    ...source,
    informationalOnly: legacy.informationalOnly ?? false,
    scaling: Array.isArray(source.scaling) ? source.scaling : [],
    options: Array.isArray(source.options)
      ? source.options.map(parseFeatureOption)
      : [],
    optionsChoice: parseOptionsChoice(source.optionsChoice),
    // Блок выбора навыков уехал в строки даров и в состоянии формы не живёт
    skillChoice: undefined,
    ...holder,
    editorRows: withLegacyFeatureRows(holder.editorRows, {
      abilityImprovement: legacy.abilityImprovement ?? false,
      fightingStyleChoice: legacy.fightingStyleChoice ?? false,
      skillChoice,
    }),
  };
}

/**
 * Приводит загруженный с сервера класс к структуре формы.
 *
 * @param raw сырой ответ формы класса.
 * @returns состояние с разобранными дарами, эффектами и умениями.
 */
export function normalizeLoadedClass(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...raw,
    ...parseMechanicsHolder(raw),
    proficiency: parseProficiencyBlock(raw.proficiency),
    multiclassProficiency: parseProficiencyBlock(raw.multiclassProficiency),
    features: Array.isArray(raw.features) ? raw.features.map(parseFeature) : [],
    additionalParentUrls: parseStringArray(raw.additionalParentUrls),
  };
}

/**
 * Готовит вариант умения к отправке — так же, как само умение: дары из строк,
 * эффекты через общий нормализатор, строки редактора наружу не уходят.
 *
 * @param option вариант из состояния формы.
 * @returns вариант для тела запроса.
 */
function transformFeatureOption(
  option: ClassFeatureOptionCreate,
): ClassFeatureOptionCreate {
  return {
    ...option,
    mechanics: buildMechanics(option),
    activeEffects: normalizeActiveEffects(
      option.activeEffects,
      EFFECT_FORM_CONTEXT.feature,
    ),
    editorRows: undefined,
  };
}

/**
 * Готовит умение класса к отправке: дары из строк, эффекты через общий
 * нормализатор, строки редактора наружу не уходят.
 *
 * Флаги повышения характеристик и боевого стиля выводятся из строк даров: их
 * читают потребители, не знающие о выборе черты в механике, и запись обязана
 * говорить одно и то же обоими способами.
 *
 * @param feature умение из состояния формы.
 * @returns умение для тела запроса.
 */
function transformFeature(feature: ClassFeatureCreate): ClassFeatureCreate {
  const flags = feature.editorRows
    ? getLegacyFeatureFlags(feature.editorRows)
    : {
        abilityImprovement: feature.abilityImprovement ?? false,
        fightingStyleChoice: feature.fightingStyleChoice ?? false,
      };

  return {
    ...feature,
    ...flags,
    options: feature.options.map(transformFeatureOption),
    optionsChoice: transformOptionsChoice(feature.optionsChoice),
    mechanics: buildMechanics(feature),
    activeEffects: normalizeActiveEffects(
      feature.activeEffects,
      EFFECT_FORM_CONTEXT.feature,
    ),
    editorRows: undefined,
  };
}

/**
 * Приводит колонку таблицы к полям, которые правит форма.
 *
 * Колонка собирается заново, а не копией с правками: у записи, сохранённой
 * раньше, в ней лежат поля ресурса (`resourceRecovery`, `shortName`), формы у
 * них больше нет, и копия увезла бы их назад. Ресурс класса теперь заводится
 * строкой ресурса в дарах, и колонка, оставшаяся ресурсом, дала бы на листе
 * второй такой же счётчик.
 *
 * @param column колонка из состояния формы.
 * @returns колонка для тела запроса.
 */
function transformColumn(column: ClassColumnCreate): ClassColumnCreate {
  return {
    name: column.name,
    scaling: column.scaling,
    key: column.key,
    purpose: column.purpose,
  };
}

/**
 * Чистит состояние формы класса перед отправкой.
 *
 * @param state состояние формы.
 * @returns тело запроса без строк редактора и пустых блоков.
 */
export function transformClassBeforeSubmit(state: ClassCreate): ClassCreate {
  return {
    ...state,
    // Дополнительные классы бывают только у подкласса: у класса сервис их
    // отклонит, и форма, из которой убрали родителя, не должна их отправить
    additionalParentUrls: state.parentUrl ? state.additionalParentUrls : [],
    editorRows: undefined,
    proficiency: {
      ...state.proficiency,
      weapon: transformWeaponProficiency(state.proficiency.weapon),
    },
    multiclassProficiency: {
      ...state.multiclassProficiency,
      weapon: transformWeaponProficiency(state.multiclassProficiency.weapon),
    },
    table: state.table.map(transformColumn),
    mechanics: buildMechanics(state),
    // Эффекты чистит общий нормализатор раздела, но по месту формы: пустое
    // отбрасывается везде одинаково, а допустимая Сл у каждого места своя — у
    // класса «Сл источника» не подставить, и 0 поднимается до 1
    activeEffects: normalizeActiveEffects(
      state.activeEffects,
      EFFECT_FORM_CONTEXT.feature,
    ),
    features: state.features.map(transformFeature),
  };
}
