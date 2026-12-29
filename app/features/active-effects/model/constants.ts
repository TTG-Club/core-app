/**
 * Справочники и подписи редактора активных эффектов.
 *
 * Снято с системы dnd5e-2024 версии `EFFECT_SYSTEM_VERSION`: значения (`value`)
 * совпадают со словарями VTTG, чтобы экспорт был pass-through. Подписи формы
 * взяты дословно из окна эффекта системы: автор на сайте и мастер в VTTG видят
 * одни и те же слова. Названия состояний, типов урона и характеристик — свои,
 * из справочника сайта: в каталоге они уже так называются.
 *
 * Состав словарей сверяется скриптом `scripts/compare-effect-dictionaries.mjs`
 * и тестом `test/active-effects/dictionaries.test.ts`: он падает, если счётчики
 * разошлись с записанной версией системы.
 *
 * Зеркало: dnd5-test-migrate/src/engine/activeEffectTypes.ts,
 * src/client/ui/effect/constants.ts, src/client/ui/effect/triggerLabels.ts.
 */

import type { CastRuleComponent } from './castRule';
import type { EffectChangeStepPeriod } from './changeSteps';
import type { EffectChangeModeChoice } from './changeSubtract';
import type { CreatureTypeConditionSubject } from './creatureTypeCondition';
import type {
  EffectDelivery,
  EffectFormContext,
  EffectFormStep,
  EffectSaveUnavailableReason,
  EffectSuccessOutcome,
  EffectTriggerActionType,
  EffectTriggerPreset,
  InertEffectField,
} from './layout';
import type { EffectPriceKind } from './pay';
import type {
  TriggerAttackKind,
  TriggerConditionKind,
  TriggerConditionParameter,
} from './triggerConditions';
import type {
  AreaChoiceFallback,
  AreaChoiceMode,
  EffectActionCost,
  EffectCastOwner,
  EffectNotifyTarget,
  EffectRestoreKind,
  EffectTempHpMode,
  EffectTrigger,
  EffectTriggerActionGate,
  EffectTriggerAreaShiftKind,
  EffectTriggerAreaTarget,
  EffectTriggerAttackRole,
  EffectTriggerChooser,
  EffectTriggerEvent,
  EffectTriggerLimitPeriod,
  EffectTriggerMaxHpRestEnd,
  EffectTriggerMoveKind,
  EffectTriggerMoveOrigin,
  EffectTriggerRecipient,
  EffectTriggerRestType,
  EffectTriggerSaveMode,
  EffectTriggerTurnOwner,
} from './triggerTypes';
import type {
  EffectAbility,
  EffectActivationCost,
  EffectActivationMode,
  EffectAreaTrigger,
  EffectAttackTrigger,
  EffectAuraTarget,
  EffectChange,
  EffectChangeMode,
  EffectConditionKey,
  EffectDamagePartTarget,
  EffectDamageType,
  EffectDurationType,
  EffectEscapeActor,
  EffectEscapeOutcome,
  EffectEscapeRole,
  EffectEscapeRollMode,
  EffectHealKind,
  EffectLibrarySuggestion,
  EffectLight,
  EffectLightAnimation,
  EffectSaveOutcome,
  EffectSaveOverride,
  EffectSaveTiming,
  EffectTurnAnchor,
  EffectTurnTiming,
  EffectUseAreaShape,
  EffectVariantPick,
  SaveOverridePeriod,
  UnsectionedLibrarySuggestion,
  WeaponOverrideKey,
} from './types';

import { SUBTRACT_MODE_CHOICE } from './changeSubtract';
import {
  APPLIER_TRIGGER_RECIPIENT,
  AREA_TRIGGER_RECIPIENT,
  CHOICE_TRIGGER_RECIPIENT,
  DEFAULT_EFFECT_TAG,
  MAX_HP_REDUCTION_NEVER_ENDS,
} from './triggerTypes';

/** Версия системы dnd5e-2024, с которой снят порт справочников и подписей. */
export const EFFECT_SYSTEM_VERSION = '1.2.40';

/** Язык сортировки пунктов меню «Готовые»: навыки ищут по русскому названию. */
export const EFFECT_MENU_SORT_LOCALE = 'ru';

/** Переменная урона события в формулах срабатывания. */
export const EVENT_DAMAGE_VARIABLE = 'damage';

/** Переменная Сл заклинаний владельца — только в Сл формулой. */
export const SPELL_SAVE_DC_VARIABLE = 'spellDc';

/**
 * Переменная Сл захвата и толчка безоружным ударом владельца — только в Сл
 * формулой («Борец»: удар и захват).
 */
export const UNARMED_MANEUVER_DC_VARIABLE = 'unarmedDc';

/**
 * Приставка переменной итога навыка (`@skill.athletics`): её знают только
 * свои бонусы листа, в формуле эффекта VTTG строку не считает.
 */
export const SKILL_TOTAL_VARIABLE_PREFIX = 'skill.';

/** «На сколько» нового действия «Уменьшить максимум хитов». */
export const DEFAULT_MAX_HP_REDUCTION = `@${EVENT_DAMAGE_VARIABLE}`;

interface Option<Value extends string> {
  label: string;
  value: Value;
}

/** Режимы применения числового изменения — подписи выбора в строке. */
export const EFFECT_CHANGE_MODE_OPTIONS: Array<Option<EffectChangeModeChoice>> =
  [
    { label: 'Добавить (+)', value: 'add' },
    // Только в форме: в данных это «Добавить» со знаком минус
    { label: 'Вычесть (−)', value: SUBTRACT_MODE_CHOICE },
    { label: 'Умножить (×)', value: 'multiply' },
    { label: 'Заменить (=)', value: 'override' },
    { label: 'Не меньше (max)', value: 'upgrade' },
    { label: 'Не больше (min)', value: 'downgrade' },
    { label: 'Особый', value: 'custom' },
  ];

/** Режимы изменения словом — для описаний («заменить 60»). */
export const EFFECT_CHANGE_MODE_LABELS: Record<EffectChangeMode, string> = {
  add: 'Добавить',
  multiply: 'Умножить',
  override: 'Заменить',
  upgrade: 'Повысить до',
  downgrade: 'Понизить до',
  custom: 'Особое',
};

/** Названия типов длительности. */
export const EFFECT_DURATION_LABELS: Record<EffectDurationType, string> = {
  permanent: 'Постоянно',
  rounds: 'Раунды',
  minutes: 'Минуты',
  hours: 'Часы',
  days: 'Дни',
  turn: 'До хода (точно)',
  special: 'Особое',
};

/** Чей ход прекращает точную «ходовую» длительность. */
export const EFFECT_TURN_ANCHOR_LABELS: Record<EffectTurnAnchor, string> = {
  carrier: 'носителя (цели)',
  source: 'источника (кастера)',
};

/** Момент хода длительности «до хода», когда в данных он не записан. */
export const DEFAULT_EFFECT_TURN_TIMING: EffectTurnTiming = 'end';

/** Чей ход считает длительность «до хода», когда в данных это не записано. */
export const DEFAULT_EFFECT_TURN_ANCHOR: EffectTurnAnchor = 'carrier';

/** Момент хода якоря для точной «ходовой» длительности. */
export const EFFECT_TURN_TIMING_LABELS: Record<EffectTurnTiming, string> = {
  start: 'в начале хода',
  end: 'в конце хода',
};

/**
 * Момент хода урона каждый ход и повторного спасброска — те же слова, что у
 * момента хода длительности.
 */
export const EFFECT_SAVE_TIMING_LABELS: Record<EffectSaveTiming, string> = {
  startOfTurn: EFFECT_TURN_TIMING_LABELS.start,
  endOfTurn: EFFECT_TURN_TIMING_LABELS.end,
};

/** Названия моментов срабатывания области или ауры. */
export const EFFECT_AREA_TRIGGER_LABELS: Record<EffectAreaTrigger, string> = {
  stay: 'Пока внутри',
  enter: 'При входе',
  exit: 'При выходе',
};

/** Названия снятия после атаки. */
export const EFFECT_ATTACK_TRIGGER_LABELS: Record<EffectAttackTrigger, string> =
  {
    carrierAttack: 'Снять после своей атаки',
    attackOnCarrier: 'Снять после атаки по цели',
  };

/** Характеристики (полные имена — словарь VTTG). */
export const EFFECT_ABILITY_OPTIONS: Array<Option<EffectAbility>> = [
  { label: 'Сила', value: 'strength' },
  { label: 'Ловкость', value: 'dexterity' },
  { label: 'Телосложение', value: 'constitution' },
  { label: 'Интеллект', value: 'intelligence' },
  { label: 'Мудрость', value: 'wisdom' },
  { label: 'Харизма', value: 'charisma' },
];

/** Ключи характеристик — для проверки значения части условия. */
const EFFECT_ABILITY_KEYS: ReadonlySet<string> = new Set(
  EFFECT_ABILITY_OPTIONS.map((ability) => ability.value),
);

/**
 * Ключ ли характеристики эта строка.
 *
 * @param ability строка из условия.
 * @returns `true`, если это ключ характеристики словаря VTTG.
 */
export function isEffectAbility(ability: string): ability is EffectAbility {
  return EFFECT_ABILITY_KEYS.has(ability);
}

/** Характеристики в родительном падеже — «спасбросок Телосложения». */
export const EFFECT_ABILITY_GENITIVE_LABELS: Record<EffectAbility, string> = {
  strength: 'Силы',
  dexterity: 'Ловкости',
  constitution: 'Телосложения',
  intelligence: 'Интеллекта',
  wisdom: 'Мудрости',
  charisma: 'Харизмы',
};

/** Кого задевает аура — в сводке и описании. */
export const EFFECT_AURA_TARGET_SCENARIO_LABELS: Record<
  EffectAuraTarget,
  string
> = {
  allies: 'союзники',
  enemies: 'враги',
  all: 'все существа',
};

/**
 * Ключи стандартных состояний D&D 5e.
 *
 * Названия — как в остальном каталоге сайта (`CONDITION_LABELS` листа,
 * `CONDITION_CATALOG` трекера, справочник `/dictionaries/conditions`); там они
 * совпадают с `CONDITIONS` системы VTTG. Своей формы слова здесь не заводится:
 * одно состояние, названное в двух местах по-разному, читается как два.
 */
export const EFFECT_CONDITION_OPTIONS: Array<Option<EffectConditionKey>> = [
  { label: 'Ослеплённый', value: 'blinded' },
  { label: 'Окровавленный', value: 'bloodied' },
  { label: 'Очарованный', value: 'charmed' },
  { label: 'Оглохший', value: 'deafened' },
  { label: 'Истощённый', value: 'exhaustion' },
  { label: 'Испуганный', value: 'frightened' },
  { label: 'Схваченный', value: 'grappled' },
  { label: 'В засаде', value: 'hidden' },
  { label: 'Недееспособный', value: 'incapacitated' },
  { label: 'Невидимый', value: 'invisible' },
  { label: 'Парализованный', value: 'paralyzed' },
  { label: 'Окаменевший', value: 'petrified' },
  { label: 'Отравленный', value: 'poisoned' },
  { label: 'Лежащий ничком', value: 'prone' },
  { label: 'Опутанный', value: 'restrained' },
  { label: 'Ошеломлённый', value: 'stunned' },
  { label: 'Застигнутый врасплох', value: 'surprised' },
  { label: 'Бессознательный', value: 'unconscious' },
];

/**
 * Окровавленность («Bloodied» правил 2024): хитов не больше половины максимума.
 * Механики у неё нет — на неё ссылаются умения и урон существ.
 */
export const BLOODIED_CONDITION_KEY = 'bloodied' satisfies EffectConditionKey;

/**
 * Состояния без спасброска против них: окровавленность ставит и снимает запас
 * хитов, «В засаде» даёт своё действие, «Застигнутый врасплох» — начало боя.
 */
const NO_SAVE_CONDITION_KEYS: ReadonlySet<EffectConditionKey> = new Set([
  BLOODIED_CONDITION_KEY,
  'hidden',
  'surprised',
]);

/**
 * Состояния, против которых бывает преимущество или помеха на спасбросок.
 * Зеркало `SaveConditionKey` системы VTTG.
 */
export const EFFECT_SAVE_CONDITION_OPTIONS: Array<Option<EffectConditionKey>> =
  EFFECT_CONDITION_OPTIONS.filter(
    (condition) => !NO_SAVE_CONDITION_KEYS.has(condition.value),
  );

/**
 * Типы существ для условий эффекта — зеркало `CREATURE_CATEGORIES` из VTTG.
 * Свой список, а не словарь сайта: у справочника бестиария ключи другие
 * (`SLIME`, пять видов `SWARM_OF_*`), а условие сверяет ровно тип VTTG.
 */
export const EFFECT_CREATURE_CATEGORY_OPTIONS: Array<Option<string>> = [
  { label: 'Аберрация', value: 'aberration' },
  { label: 'Зверь', value: 'beast' },
  { label: 'Небожитель', value: 'celestial' },
  { label: 'Конструкт', value: 'construct' },
  { label: 'Дракон', value: 'dragon' },
  { label: 'Элементаль', value: 'elemental' },
  { label: 'Фея', value: 'fey' },
  { label: 'Исчадие', value: 'fiend' },
  { label: 'Великан', value: 'giant' },
  { label: 'Гуманоид', value: 'humanoid' },
  { label: 'Чудовище', value: 'monstrosity' },
  { label: 'Слизь', value: 'ooze' },
  { label: 'Растение', value: 'plant' },
  { label: 'Нежить', value: 'undead' },
  { label: 'Рой', value: 'swarm' },
];

/** Ключи типов существ — для проверки строки из данных. */
const EFFECT_CREATURE_CATEGORY_KEYS: ReadonlySet<string> = new Set(
  EFFECT_CREATURE_CATEGORY_OPTIONS.map((creatureType) => creatureType.value),
);

/**
 * Проверяет, что строка — тип существа VTTG.
 *
 * @param creatureType строка из данных или поля формы.
 * @returns `true` для известного типа существа.
 */
export function isEffectCreatureCategory(creatureType: string): boolean {
  return EFFECT_CREATURE_CATEGORY_KEYS.has(creatureType);
}

/** Размеры существ (ключи — словарь VTTG, lowercase). */
export const EFFECT_CREATURE_SIZE_OPTIONS: Array<Option<string>> = [
  { label: 'Крошечный', value: 'tiny' },
  { label: 'Маленький', value: 'small' },
  { label: 'Средний', value: 'medium' },
  { label: 'Большой', value: 'large' },
  { label: 'Огромный', value: 'huge' },
  { label: 'Громадный', value: 'gargantuan' },
];

/** Ключи размеров существ — для проверки строки из данных. */
const EFFECT_CREATURE_SIZE_KEYS: ReadonlySet<string> = new Set(
  EFFECT_CREATURE_SIZE_OPTIONS.map((creatureSize) => creatureSize.value),
);

/**
 * Проверяет, что строка — размер существа VTTG.
 *
 * @param creatureSize строка из данных или поля формы.
 * @returns `true` для известного размера.
 */
export function isEffectCreatureSize(creatureSize: string): boolean {
  return EFFECT_CREATURE_SIZE_KEYS.has(creatureSize);
}

/**
 * Описывает размер существа: ключ VTTG словами.
 *
 * @param creatureSize ключ размера.
 * @returns подпись либо сам ключ, если он не из словаря.
 */
export function describeEffectCreatureSize(creatureSize: string): string {
  return (
    EFFECT_CREATURE_SIZE_OPTIONS.find((option) => option.value === creatureSize)
      ?.label ?? creatureSize
  );
}

/**
 * Типы урона (ключи — словарь VTTG, lowercase).
 *
 * Названия — как в `DAMAGE_TYPE_LABELS` каталога (`~ui/damage-formula`): поле
 * урона эффекта берёт подписи оттуда, и короткая форма рядом («Огонь» против
 * «Огненный») читалась бы как другой тип.
 */
export const EFFECT_DAMAGE_TYPE_OPTIONS: Array<Option<EffectDamageType>> = [
  { label: 'Рубящий', value: 'slashing' },
  { label: 'Колющий', value: 'piercing' },
  { label: 'Дробящий', value: 'bludgeoning' },
  { label: 'Огненный', value: 'fire' },
  { label: 'Холодный', value: 'cold' },
  { label: 'Электрический', value: 'lightning' },
  { label: 'Звуковой', value: 'thunder' },
  { label: 'Ядовитый', value: 'poison' },
  { label: 'Кислотный', value: 'acid' },
  { label: 'Некротический', value: 'necrotic' },
  { label: 'Излучение', value: 'radiant' },
  { label: 'Силовое поле', value: 'force' },
  { label: 'Психический', value: 'psychic' },
];

/** Приставка типа урона в токене формулы без `@`: `dmg.fire`. */
export const EFFECT_DAMAGE_TYPE_TOKEN_PREFIX = 'dmg.';

/** Типы урона токенами формулы: `@dmg.fire` вместо отдельного поля. */
export const EFFECT_DAMAGE_TYPE_TOKEN_OPTIONS: Array<Option<string>> =
  EFFECT_DAMAGE_TYPE_OPTIONS.map((damageType) => ({
    label: damageType.label,
    value: `${EFFECT_DAMAGE_TYPE_TOKEN_PREFIX}${damageType.value}`,
  }));

/** Ключи типов урона — для проверки строки из данных. */
const EFFECT_DAMAGE_TYPE_KEYS: ReadonlySet<string> = new Set(
  EFFECT_DAMAGE_TYPE_OPTIONS.map((damageType) => damageType.value),
);

/**
 * Проверяет, что строка — тип урона, к которому применимы защиты.
 *
 * @param damageType строка из данных или поля формы.
 * @returns `true` для известного типа урона.
 */
export function isEffectDamageType(
  damageType: string,
): damageType is EffectDamageType {
  return EFFECT_DAMAGE_TYPE_KEYS.has(damageType);
}

/**
 * Типы урона в сводке — «2к6 ядом», «1к10 огненный». Зеркало
 * `getShortDamageTypeLabel` системы: полная подпись без слова «урон».
 */
export const EFFECT_DAMAGE_TYPE_SHORT_LABELS: Record<EffectDamageType, string> =
  {
    slashing: 'рубящий',
    piercing: 'колющий',
    bludgeoning: 'дробящий',
    fire: 'огненный',
    cold: 'холодом',
    lightning: 'молнией',
    thunder: 'звуком (гром)',
    poison: 'ядом',
    acid: 'кислотой',
    necrotic: 'некротический',
    radiant: 'излучением',
    force: 'силовой',
    psychic: 'психический',
  };

/**
 * Навыки D&D 5e — зеркало `SKILLS_LABELS` из системы. Один список на всё, что
 * про навыки: и ключи изменений (`skill.` с ключом навыка), и флаги преимущества с
 * помехой. Второй перечень разъехался бы с первым при первом переименовании.
 */
export const EFFECT_SKILL_OPTIONS: Array<Option<string>> = [
  { value: 'acrobatics', label: 'Акробатика' },
  { value: 'investigation', label: 'Анализ' },
  { value: 'arcana', label: 'Аркана' },
  { value: 'athletics', label: 'Атлетика' },
  { value: 'perception', label: 'Внимательность' },
  { value: 'survival', label: 'Выживание' },
  { value: 'performance', label: 'Выступление' },
  { value: 'intimidation', label: 'Запугивание' },
  { value: 'history', label: 'История' },
  { value: 'sleightOfHand', label: 'Ловкость рук' },
  { value: 'medicine', label: 'Медицина' },
  { value: 'deception', label: 'Обман' },
  { value: 'nature', label: 'Природа' },
  { value: 'insight', label: 'Проницательность' },
  { value: 'religion', label: 'Религия' },
  { value: 'stealth', label: 'Скрытность' },
  { value: 'persuasion', label: 'Убеждение' },
  { value: 'animalHandling', label: 'Уход за животными' },
];

/**
 * Школы магии — ключи словаря VTTG. По ним собираются флаги «нельзя
 * накладывать заклинания школы» и читается условие об источнике спасброска.
 */
export const EFFECT_SPELL_SCHOOL_OPTIONS: Array<Option<string>> = [
  { value: 'abjuration', label: 'Ограждение' },
  { value: 'conjuration', label: 'Вызов' },
  { value: 'divination', label: 'Прорицание' },
  { value: 'enchantment', label: 'Очарование' },
  { value: 'evocation', label: 'Воплощение' },
  { value: 'illusion', label: 'Иллюзия' },
  { value: 'necromancy', label: 'Некромантия' },
  { value: 'transmutation', label: 'Преобразование' },
];

/** Цель части урона эффекта. */
export const EFFECT_DAMAGE_TARGET_OPTIONS: Array<
  Option<EffectDamagePartTarget>
> = [
  { label: 'Выбранная цель', value: 'selected' },
  { label: 'На себя', value: 'self' },
  { label: 'Указать отдельно', value: 'choose' },
];

/**
 * Ключ замены кости урона оружия («Дубинка»: к8 вместо к6). Значение — кость
 * формулой, число и грань костей можно задать выражением по уровню:
 * `(1 + steps(@level, 17))к(8 + 2 * steps(@level, 5, 11) - 6 * steps(@level, 17))`.
 */
export const WEAPON_DAMAGE_DICE_KEY = 'weapon.damageDice';

/**
 * Ключ замены характеристики атаки и урона оружия. Значение — ключ
 * характеристики либо `WEAPON_SPELL_ABILITY_VALUE`. Список через запятую
 * (`strength, dexterity`) — «лучшая из перечисленных»: берётся та, у которой
 * модификатор больше, своя характеристика оружия тоже участвует. Одно слово в
 * режиме «Повысить до» — то же сравнение со своей.
 */
export const WEAPON_ATTACK_ABILITY_KEY = 'weapon.attackAbility';

/**
 * Ключ замены типа урона оружия — ключ типа урона (`force`). Список через
 * запятую (`force, weapon`) — тип на выбор бьющего в окне броска;
 * `WEAPON_OWN_DAMAGE_TYPE_VALUE` в списке — свой тип оружия.
 */
export const WEAPON_DAMAGE_TYPE_KEY = 'weapon.damageType';

/** Значение «свой тип урона оружия» в списке `WEAPON_DAMAGE_TYPE_KEY`. */
export const WEAPON_OWN_DAMAGE_TYPE_VALUE = 'weapon';

/** Подпись значения `WEAPON_OWN_DAMAGE_TYPE_VALUE`. */
export const WEAPON_OWN_DAMAGE_TYPE_LABEL = 'Свой тип оружия';

/** Разделитель значений-списков у замен оружия. */
export const WEAPON_OVERRIDE_LIST_SEPARATOR = ',';

/**
 * Значения списка замены оружия: `strength, dexterity` → два ключа. Одно
 * слово — список из одного.
 *
 * @param changeValue значение строки.
 * @returns непустые значения по порядку, без повторов.
 */
export function splitWeaponOverrideList(changeValue: string): string[] {
  const entries = changeValue
    .split(WEAPON_OVERRIDE_LIST_SEPARATOR)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  return [...new Set(entries)];
}

/**
 * Собирает значение-список замены оружия — так его пишет окно эффекта.
 *
 * @param values выбранные значения.
 * @returns строка значения (`strength, dexterity`).
 */
export function joinWeaponOverrideList(values: readonly string[]): string {
  return values.join(`${WEAPON_OVERRIDE_LIST_SEPARATOR} `);
}

/**
 * Выбирает ли окно эффекта значение строки несколькими пунктами списка:
 * характеристика оружия («лучшая из») и тип урона оружия («на выбор»).
 *
 * @param key ключ строки эффекта.
 * @returns `true`, если поле значения — множественный выбор.
 */
export function isMultiOptionValueKey(key: string): boolean {
  return key === WEAPON_ATTACK_ABILITY_KEY || key === WEAPON_DAMAGE_TYPE_KEY;
}

/**
 * Значение «заклинательная характеристика наложившего». VTTG при сотворении
 * подставляет вместо него ключ характеристики заклинателя.
 */
export const WEAPON_SPELL_ABILITY_VALUE = 'spell';

/** Подпись значения `WEAPON_SPELL_ABILITY_VALUE`. */
export const WEAPON_SPELL_ABILITY_LABEL = 'Заклинательная характеристика';

/** Тип урона «Дубинки» во втором варианте. */
export const SHILLELAGH_DAMAGE_TYPE = 'force';

/**
 * Кость безоружного удара «Боевых искусств» монаха по уровню в классе: к6,
 * к8 с 5-го, к10 с 11-го, к12 с 17-го. Режим строки — «Повысить до».
 */
export const MARTIAL_ARTS_DICE_FORMULA =
  '1к(6 + 2 * steps(@classLevel, 5, 11, 17))';

/** Кость безоружного удара «Драчуна в таверне». */
export const TAVERN_BRAWLER_DICE = '1к4';

/** Кости стиля «Безоружный бой»: к6, а без оружия и щита в руках — к8. */
export const UNARMED_FIGHTING_DICE = {
  armed: '1к6',
  freeHands: '1к8',
} as const;

/** Значение «лучшая из Силы и Ловкости» у характеристики оружия. */
export const STRENGTH_OR_DEXTERITY_VALUE = 'strength, dexterity';

/**
 * Ключ запаса бесплатных безоружных ударов носителя: «Шквал ударов» — два
 * удара, три с 10-го уровня. Строка лежит на эффекте, который кнопка умения
 * кладёт на носителя до конца хода; удар кулаком, пока запас есть, хода не
 * тратит и не спрашивает цену, а списывает единицу запаса. Число листа VTTG —
 * сумма строк, формулой.
 */
export const UNARMED_FREE_STRIKES_KEY = 'unarmed.freeStrikes';

/** Запас «Шквала ударов» по уровню монаха: 2, с 10-го уровня — 3. */
export const FLURRY_OF_BLOWS_STRIKES_FORMULA = '2 + steps(@classLevel, 10)';

/** Тип урона «Усиленных ударов»: силовой или свой тип удара — на выбор. */
export const EMPOWERED_STRIKES_DAMAGE_TYPES = `force${WEAPON_OVERRIDE_LIST_SEPARATOR} ${WEAPON_OWN_DAMAGE_TYPE_VALUE}`;

/** Ключи, которые заменяют свойства оружия, а не прибавляют число. */
const WEAPON_OVERRIDE_KEYS: ReadonlySet<string> = new Set([
  WEAPON_DAMAGE_DICE_KEY,
  WEAPON_ATTACK_ABILITY_KEY,
  WEAPON_DAMAGE_TYPE_KEY,
]);

/**
 * Заменяет ли ключ свойство оружия. Значение такой строки — не число и не
 * формула: кость или слово из закрытого списка.
 *
 * @param key ключ изменения.
 * @returns `true` для ключей `weapon.*`.
 */
export function isWeaponOverrideKey(key: string): key is WeaponOverrideKey {
  return WEAPON_OVERRIDE_KEYS.has(key);
}

/**
 * Ключ «тип урона своих заклинаний — на выбор»: значение — ключ типа урона
 * (`psychic`). При касте заклинания с уроном носитель выбирает, оставить тип
 * заклинания или взять этот («Психические заклинания», «Арканный некроз»).
 * Значение — слово из списка, а не формула.
 */
export const SPELL_DAMAGE_TYPE_KEY = 'spell.damageType';

/** Тип урона новой строки «тип урона заклинаний на выбор». */
export const SPELL_DAMAGE_TYPE_DEFAULT = 'psychic';

/**
 * Ключ прибавки к получаемым временным хитам: «+5 к получаемым временным
 * хитам». VTTG считает её при каждой выдаче, а не на листе.
 */
const TEMP_HP_GAIN_KEY = 'tempHp.gain';

/**
 * Ключ прибавки к досягаемости рукопашных атак носителя, в футах: «увеличить
 * досягаемость этой атаки на 10 футов». VTTG считает её при проверке
 * расстояния атаки, а не на листе.
 */
const ATTACK_REACH_KEY = 'attack.reach';

/**
 * Ключ дальности прыжка в длину с разбегом, в футах. По правилам — значение
 * Силы; лист VTTG считает его поверх правила, поэтому «умножить на 2» («Шаг
 * ветра») и «повысить до 30» (заклинание «Прыжок») ложатся сверху. Прыжок с
 * места — половина итога.
 */
const JUMP_LONG_KEY = 'jump.long';

/**
 * Ключ высоты прыжка с разбегом, в футах. По правилам — 3 + модификатор Силы,
 * не меньше нуля; с места — половина.
 */
const JUMP_HIGH_KEY = 'jump.high';

/**
 * Ключ своей цены прыжка в футах хода. По правилам цены нет — фут прыжка стоит
 * фут хода; строка задаёт фиксированную: заклинание «Прыжок» — «заменить» на
 * 10 вместе с «повысить до 30» у дальности. Такой прыжок не требует разбега.
 */
export const JUMP_COST_KEY = 'jump.cost';

/**
 * Ключ Скрытой атаки: кости, которые идут в урон атаки оружием, когда
 * выполнено условие строки (`SNEAK_ATTACK_CONDITION`). Общий механизм для
 * любого источника — класса, существа, черты, предмета.
 *
 * Метка Скрытой атаки — сам ключ, отдельного поля у строки нет: раз в ход,
 * необязательность и «наибольший из источников» — правило ключа, одинаковое у
 * всех источников. Кость в значении допустима, как у `damage.*`.
 */
export const SNEAK_ATTACK_DAMAGE_KEY = 'sneakAttack.damage';

/**
 * Ключ прибавки к костям Скрытой атаки: «+1к6 к Скрытой атаке». Значение —
 * ЧИСЛО костей (формулой: `1`, `@prof`), их размер — как у самой Скрытой
 * атаки.
 */
export const SNEAK_ATTACK_DICE_KEY = 'sneakAttack.dice';

/**
 * Ключ приёма Хитрого удара: строка на эффекте приёма («Отравить»,
 * «Повалить»), значение — ЦЕНА в костях Скрытой атаки (формулой: `1`, `6`).
 * Эффект приёма — обычный эффект «на цель» с кнопкой «Применить»: окно атаки
 * VTTG предлагает его, когда идёт Скрытая атака и костей хватает. Условие
 * строки — когда приём доступен (набор отравителя, оружие).
 */
export const SNEAK_ATTACK_CUNNING_STRIKE_KEY = 'sneakAttack.cunningStrike';

/**
 * Ключ прибавки к числу приёмов Хитрого удара за один удар: один — по
 * правилу, «Улучшенный хитрый удар» прибавляет `1`.
 */
export const SNEAK_ATTACK_CUNNING_STRIKE_COUNT_KEY =
  'sneakAttack.cunningStrikeCount';

/**
 * Ключ эффекта по выбору при уроне Скрытой атаки, который приёмом Хитрого
 * удара не считается («Раздирание разума» Клинка души): значение — цена в
 * костях (обычно `0`), в число приёмов не входит.
 */
export const SNEAK_ATTACK_RIDER_KEY = 'sneakAttack.rider';

/**
 * Ключ наименьшего значения кости Скрытой атаки: «результат 1 или 2 считайте
 * за 3» («Убийственное намерение») — значение `3`. Из нескольких строк
 * берётся наибольшее.
 */
export const SNEAK_ATTACK_MIN_DIE_KEY = 'sneakAttack.minDie';

/**
 * Ключ спасброска цели при уроне Скрытой атаки, ПРОВАЛ которого удваивает урон
 * всей атаки («Смертельный удар» Убийцы). Значение — характеристика
 * спасброска (`constitution`), условие строки — когда («первый раунд»). Сл —
 * правило ключа, как у Хитрого удара: 8 + Ловкость + БМ; считает окно атаки
 * VTTG.
 */
export const SNEAK_ATTACK_SAVE_DOUBLE_KEY = 'sneakAttack.saveDouble';

/**
 * Кости Скрытой атаки плута по уровню в классе: 1к6 на 1-м, +1к6 на каждом
 * нечётном (10к6 на 19-м).
 */
export const SNEAK_ATTACK_DICE_FORMULA =
  '(1 + steps(@classLevel, 3, 5, 7, 9, 11, 13, 15, 17, 19))к6';

/**
 * Ключ переброса костей урона оружия: значение — до какого числа кость
 * перебрасывается, один раз, новое значение обязательно («Драчун в таверне» —
 * `1`, при безоружном ударе). Из нескольких строк берётся наибольшее. Касается
 * костей самого оружия (и кулака), не прибавок эффектов. Читает окно броска
 * VTTG, а не лист; условие строки проверяется при открытии окна.
 */
export const DAMAGE_DICE_REROLL_KEY = 'damageDice.reroll';

/**
 * Ключ наименьшего значения костей урона оружия: «1 и 2 считайте за 3»
 * («Сражение большим оружием» — `3`). Как `sneakAttack.minDie`, но для костей
 * самого оружия. Из нескольких строк берётся наибольшее.
 */
export const DAMAGE_DICE_MIN_DIE_KEY = 'damageDice.minDie';

/** Все ключи Скрытой атаки: их читает окно атаки VTTG, а не лист. */
const SNEAK_ATTACK_KEYS: ReadonlySet<string> = new Set([
  SNEAK_ATTACK_DAMAGE_KEY,
  SNEAK_ATTACK_DICE_KEY,
  SNEAK_ATTACK_CUNNING_STRIKE_KEY,
  SNEAK_ATTACK_CUNNING_STRIKE_COUNT_KEY,
  SNEAK_ATTACK_RIDER_KEY,
  SNEAK_ATTACK_MIN_DIE_KEY,
  SNEAK_ATTACK_SAVE_DOUBLE_KEY,
]);

/**
 * Относится ли ключ к Скрытой атаке. Такие строки — не числа листа: их читает
 * окно атаки VTTG в момент броска.
 *
 * @param key ключ строки эффекта.
 * @returns `true` для `sneakAttack.*`.
 */
export function isSneakAttackKey(key: string): boolean {
  return SNEAK_ATTACK_KEYS.has(key);
}

/**
 * Ключ строки, меняющей тип существа. Значение — ключ типа из справочника
 * `EFFECT_CREATURE_CATEGORY_OPTIONS` (`undead`), а не формула. Зеркало
 * `CREATURE_TYPE_CHANGE_KEY` VTTG.
 */
export const CREATURE_TYPE_CHANGE_KEY = 'creatureType';

/**
 * Ключ строки, ДОБАВЛЯЮЩЕЙ тип существа к своему. Отдельный ключ, а не режим:
 * у строки `creatureType` режим не читается. Зеркало
 * `CREATURE_TYPE_EXTRA_CHANGE_KEY` VTTG.
 */
export const CREATURE_TYPE_EXTRA_CHANGE_KEY = 'creatureType.extra';

/** Ключи, чьё значение — тип существа из справочника, а режим не читается. */
const CREATURE_TYPE_VALUE_KEYS: ReadonlySet<string> = new Set([
  CREATURE_TYPE_CHANGE_KEY,
  CREATURE_TYPE_EXTRA_CHANGE_KEY,
]);

/**
 * Задаётся ли значение строки типом существа: тип либо заменяется, либо
 * добавляется — по ключу, режим строки на него не влияет.
 *
 * @param key ключ изменения.
 * @returns `true` для `creatureType` и `creatureType.extra`.
 */
export function isCreatureTypeChangeKey(key: string): boolean {
  return CREATURE_TYPE_VALUE_KEYS.has(key);
}

/**
 * Задаётся ли значение строки словом из списка или костью, а не формулой:
 * замены свойств оружия, тип урона заклинаний, характеристика спасброска
 * «Смертельного удара» и тип существа.
 *
 * @param key ключ изменения.
 * @returns `true`, если значение формулой не проверяют.
 */
export function isOptionValueKey(key: string): boolean {
  return (
    isWeaponOverrideKey(key)
    || key === SPELL_DAMAGE_TYPE_KEY
    || key === SNEAK_ATTACK_SAVE_DOUBLE_KEY
    || isCreatureTypeChangeKey(key)
  );
}

/**
 * Ключ прибавки ко всем шести спасброскам характеристик разом («Камень
 * удачи»). Концентрация — тот же спасбросок Телосложения, она его получает;
 * спасбросок от смерти — нет: у него своя строка. Зеркало `ALL_SAVES_KEY`
 * VTTG.
 */
export const ALL_SAVES_KEY = 'save.all';

/**
 * Библиотека ключей атрибутов (для поля change.key) — зеркало
 * `EFFECT_TARGET_SUGGESTIONS` из VTTG. Список закрыт: неизвестный ключ движок
 * молча пропускает, и эффект выглядел бы настроенным, ничего не делая.
 */
export const EFFECT_TARGET_KEY_SUGGESTIONS: Array<Option<string>> = [
  // Базовые параметры
  { value: 'armorClass', label: 'Класс доспеха (AC)' },
  { value: 'initiative', label: 'Инициатива (бонус)' },
  { value: 'proficiencyBonus', label: 'Бонус мастерства' },
  { value: 'spellSaveDC', label: 'Сложность спасброска от заклинаний' },
  { value: 'hitPoints.max', label: 'Макс. здоровье (HP)' },

  // Местность
  {
    value: 'terrain.movementCost',
    label: 'Труднопроходимость (цена клетки)',
  },

  // Считаются в момент события, а не на листе: выдача временных хитов и
  // проверка расстояния рукопашной атаки
  {
    value: TEMP_HP_GAIN_KEY,
    label: 'Прибавка к получаемым временным хитам',
  },
  {
    value: ATTACK_REACH_KEY,
    label: 'Досягаемость рукопашных атак, фт',
  },

  // Тип существа: его читают гейты урона «только по нежити» и условия
  { value: CREATURE_TYPE_CHANGE_KEY, label: 'Тип существа' },
  {
    value: CREATURE_TYPE_EXTRA_CHANGE_KEY,
    label: 'Тип существа: ещё один, в дополнение к своему',
  },

  // Критические попадания
  {
    value: 'critThreshold',
    label:
      'Порог крита атаками оружием (режим «Не больше»: 19 — крит на 19–20)',
  },

  // Скорости
  { value: 'movement.walk', label: 'Скорость (ходьба)' },
  { value: 'movement.fly', label: 'Скорость (полёт)' },
  { value: 'movement.swim', label: 'Скорость (плавание)' },
  { value: 'movement.climb', label: 'Скорость (лазание)' },
  { value: 'movement.burrow', label: 'Скорость (копание)' },
  { value: JUMP_LONG_KEY, label: 'Прыжок в длину с разбегом, фт' },
  { value: JUMP_HIGH_KEY, label: 'Прыжок в высоту с разбегом, фт' },
  { value: JUMP_COST_KEY, label: 'Цена прыжка, фт хода (вместо фута за фут)' },

  // Чувства (дальность в футах)
  { value: 'sense.darkvision', label: 'Чувство: Тёмное зрение' },
  { value: 'sense.blindsight', label: 'Чувство: Слепое зрение' },
  { value: 'sense.truesight', label: 'Чувство: Истинное зрение' },
  { value: 'sense.tremorsense', label: 'Чувство: Чувство вибрации' },
  { value: 'sense.telepathy', label: 'Чувство: Телепатия' },

  // Характеристики
  { value: 'ability.strength', label: 'Сила (очки)' },
  { value: 'ability.dexterity', label: 'Ловкость (очки)' },
  { value: 'ability.constitution', label: 'Телосложение (очки)' },
  { value: 'ability.intelligence', label: 'Интеллект (очки)' },
  { value: 'ability.wisdom', label: 'Мудрость (очки)' },
  { value: 'ability.charisma', label: 'Харизма (очки)' },

  // Спасброски
  { value: ALL_SAVES_KEY, label: 'Все спасброски' },
  { value: 'save.strength', label: 'Спасбросок (Сила)' },
  { value: 'save.dexterity', label: 'Спасбросок (Ловкость)' },
  { value: 'save.constitution', label: 'Спасбросок (Телосложение)' },
  { value: 'save.intelligence', label: 'Спасбросок (Интеллект)' },
  { value: 'save.wisdom', label: 'Спасбросок (Мудрость)' },
  { value: 'save.charisma', label: 'Спасбросок (Харизма)' },
  { value: 'save.concentration', label: 'Спасбросок концентрации' },
  { value: 'deathSave', label: 'Спасбросок от смерти' },

  // Проверки
  { value: 'abilityCheck', label: 'Все проверки характеристик (и навыков)' },

  // Атаки
  { value: 'attack.melee', label: 'Атака: рукопашное оружие' },
  { value: 'attack.ranged', label: 'Атака: дальнобойное оружие' },
  { value: 'attack.spell', label: 'Атака: заклинание' },
  { value: 'attacksAgainst', label: 'Атаки по носителю: прибавка атакующему' },

  // Урон
  { value: 'damage.melee', label: 'Урон: рукопашное оружие' },
  { value: 'damage.ranged', label: 'Урон: дальнобойное оружие' },
  { value: 'damage.spell', label: 'Урон: заклинание' },
  { value: 'damage.all', label: 'Урон: весь наносимый' },
  { value: 'damage.weapon', label: 'Урон: только этим предметом' },
  { value: 'attack.weapon', label: 'Атака: только этим предметом' },
  {
    value: SNEAK_ATTACK_DAMAGE_KEY,
    label: 'Скрытая атака: кости (раз в ход, можно не добавлять)',
  },
  {
    value: SNEAK_ATTACK_DICE_KEY,
    label: 'Скрытая атака: прибавка к числу костей',
  },
  {
    value: SNEAK_ATTACK_CUNNING_STRIKE_KEY,
    label: 'Хитрый удар: приём (цена в костях Скрытой атаки)',
  },
  {
    value: SNEAK_ATTACK_CUNNING_STRIKE_COUNT_KEY,
    label: 'Хитрый удар: прибавка к числу приёмов за удар',
  },
  {
    value: SNEAK_ATTACK_RIDER_KEY,
    label: 'Скрытая атака: эффект по выбору при её уроне (цена в костях)',
  },
  {
    value: SNEAK_ATTACK_MIN_DIE_KEY,
    label: 'Скрытая атака: наименьшее значение кости',
  },
  {
    value: SNEAK_ATTACK_SAVE_DOUBLE_KEY,
    label: 'Скрытая атака: спасбросок цели, провал — урон атаки удвоен',
  },

  // Замены свойств оружия («Дубинка»)
  { value: WEAPON_DAMAGE_DICE_KEY, label: 'Оружие: кость урона' },
  { value: WEAPON_ATTACK_ABILITY_KEY, label: 'Оружие: характеристика атаки' },
  { value: WEAPON_DAMAGE_TYPE_KEY, label: 'Оружие: тип урона' },
  {
    value: DAMAGE_DICE_REROLL_KEY,
    label: 'Кости урона оружия: переброс до числа (один раз)',
  },
  {
    value: DAMAGE_DICE_MIN_DIE_KEY,
    label: 'Кости урона оружия: наименьшее значение',
  },
  {
    value: UNARMED_FREE_STRIKES_KEY,
    label: 'Безоружный удар: запас бесплатных ударов (Шквал ударов)',
  },
  {
    value: SPELL_DAMAGE_TYPE_KEY,
    label: 'Заклинания: тип урона на выбор при касте',
  },

  // Навыки — из общего списка, чтобы ключ и флаг навыка не разъехались
  ...EFFECT_SKILL_OPTIONS.map(
    (skill): Option<string> => ({
      value: `skill.${skill.value}`,
      label: `Навык (${skill.label})`,
    }),
  ),
];

/**
 * Проставляет раздел строкам одного раздела — чтобы не повторять его в каждой
 * строке списка.
 *
 * @param section подпись раздела.
 * @param sectionSuggestions строки раздела.
 * @param sharedHint пояснение для строк, у которых своего нет.
 * @returns строки библиотеки.
 */
function assignLibrarySection(
  section: string,
  sectionSuggestions: ReadonlyArray<UnsectionedLibrarySuggestion>,
  sharedHint?: string,
): EffectLibrarySuggestion[] {
  return sectionSuggestions.map((sectionSuggestion) => {
    const hint = sectionSuggestion.hint ?? sharedHint;

    return hint
      ? { ...sectionSuggestion, section, hint }
      : { ...sectionSuggestion, section };
  });
}

/**
 * Урон Ярости PHB 2024: +2, с 9-го уровня варвара +3, с 16-го +4. Общий для
 * библиотеки значений и меню «Готовые» — пример ступеней `steps(…)`.
 */
export const RAGE_DAMAGE_BONUS_FORMULA = '2 + steps(@classLevel, 9, 16)';

/** Разделы библиотеки значений — в порядке показа. */
export const EFFECT_VALUE_SECTIONS = {
  sheet: 'Числа листа',
  scaling: 'Рост по уровню и функции',
  dice: 'Кости',
  speeds: 'Скорости листа',
  damageType: 'Урон: тип',
  damageGate: 'Урон: только если…',
  healing: 'Лечение',
  spell: 'Заклинание и эффект',
  paid: 'Цена ресурсом: потраченное',
  recipient: 'Числа получателя и события',
} as const;

/** Пояснение к токенам-гейтам урона: гасят своё слагаемое. */
const DAMAGE_GATE_HINT =
  'Только в уроне. Гасит своё слагаемое: в «1к8 + 2к6@…» 2к6 добавятся, '
  + 'только если условие выполнено.';

/** Пояснение к токену круга ячейки. */
const CAST_LEVEL_HINT =
  '@castLevel — круг, которым сотворили. Только у эффекта заклинания: '
  + 'число подставляется при касте.';

/** Пояснение к токенам потраченного ценой ресурсом. */
const PAID_TOKEN_HINT =
  'Только у эффекта или срабатывания с ценой ресурсом: число подставляется '
  + 'при оплате. Платежа не было — ноль.';

/**
 * Токены потраченного ценой ресурсом и чисел получателя. В списке подсказок
 * системы их нет: там они названы только в пояснениях к полям цены. Сайт
 * предлагает их наравне с остальными — автору не нужно помнить запись.
 */
const EFFECT_SITE_VALUE_SUGGESTIONS: ReadonlyArray<EffectLibrarySuggestion> = [
  ...assignLibrarySection(
    EFFECT_VALUE_SECTIONS.paid,
    [
      { value: '@paid.slotLevel', label: 'Круг потраченной ячейки' },
      { value: '@paid.hitDice', label: 'Число потраченных костей хитов' },
      { value: '@paid.hitDie', label: 'Грань потраченных костей хитов' },
      {
        value: '@paid.hitDiceRoll',
        label: 'Бросок потраченных костей хитов',
        hint: `Кости бросаются один раз — при оплате. ${PAID_TOKEN_HINT}`,
      },
      { value: '@paid.counter', label: 'Потрачено единиц счётчика' },
      { value: '@paid.itemUses', label: 'Потрачено зарядов предмета' },
      {
        value: '(1 + @paid.slotLevel)к8',
        label: 'Кости по кругу потраченной ячейки (Мистическая кара)',
      },
      {
        value: '@paid.hitDiceRoll * even(@paid.hitDiceRoll)',
        label: 'Развилка: только если бросок чётный',
        hint:
          'even(число) и odd(число) дают 1 или 0: «чётное — временные хиты, '
          + 'нечётное — урон» пишется множителем.',
      },
    ],
    PAID_TOKEN_HINT,
  ),
  ...assignLibrarySection(EFFECT_VALUE_SECTIONS.recipient, [
    {
      value: '@hp.temp',
      label: 'Текущие временные хиты',
      hint: 'В уроне срабатывания считается по получателю урона.',
    },
    {
      value: 'ceil(@hitDice.left / 2)',
      label: 'Половина непотраченных костей хитов',
      hint: '@hitDice.left — непотраченные кости хитов листа; у существа — 0.',
    },
    {
      value: '(@tag.pressure)к8',
      label: 'Кость за каждую отметку на существе (здесь pressure)',
      hint:
        'После «@tag.» — ключ отметки латиницей, цифрами и «_». У '
        + 'отметки-счётчика — число ступеней. В уроне срабатывания считается '
        + 'по получателю урона.',
    },
    {
      value: '2к12@dmg.event',
      label: 'Урон того же типа, что только что полученный',
      hint: 'Только в уроне срабатывания на событии урона.',
    },
    {
      value: '@mod.feat',
      label: 'Модификатор характеристики, выбранной в черте',
      hint:
        'У эффекта черты: заклинательная характеристика черты либо первая '
        + 'повышенная ею. Годится и для Сл формулой.',
    },
  ]),
];

/** Скорости листа в формуле — в порядке показа системы. */
const EFFECT_SPEED_VALUE_SUGGESTIONS: ReadonlyArray<UnsectionedLibrarySuggestion> =
  [
    { value: '@speed.walk', label: 'Скорость: Ходьба' },
    { value: '@speed.swim', label: 'Скорость: Плавание' },
    { value: '@speed.fly', label: 'Скорость: Полёт' },
    { value: '@speed.climb', label: 'Скорость: Лазание' },
    { value: '@speed.burrow', label: 'Скорость: Копание' },
  ];

/**
 * Библиотека значений/формул (для поля change.value) — зеркало
 * `EFFECT_VALUE_SUGGESTIONS` из VTTG: всё, что понимает формула движка, —
 * переменные листа, функции, кости, токены урона и лечения.
 *
 * Каждая строка обязана проходить проверку поля значения хотя бы у одного
 * ключа: пример, который форма подсветит ошибкой, хуже отсутствия примера.
 */
export const EFFECT_VALUE_SUGGESTIONS: ReadonlyArray<EffectLibrarySuggestion> =
  [
    ...assignLibrarySection(EFFECT_VALUE_SECTIONS.sheet, [
      { value: '@mod.str', label: 'Модификатор Силы' },
      { value: '@mod.dex', label: 'Модификатор Ловкости' },
      { value: '@mod.con', label: 'Модификатор Телосложения' },
      { value: '@mod.int', label: 'Модификатор Интеллекта' },
      { value: '@mod.wis', label: 'Модификатор Мудрости' },
      { value: '@mod.cha', label: 'Модификатор Харизмы' },
      {
        value: '@str',
        label: 'Значение характеристики (@str, @dex, @con, @int, @wis, @cha)',
        hint: 'Само значение (16), а не модификатор (+3).',
      },
      { value: '@prof', label: 'Бонус мастерства' },
      { value: '@level', label: 'Общий уровень персонажа' },
      {
        value: '@classLevel',
        label: 'Уровень в классе умения',
        hint:
          'У умения класса — уровень в этом классе: у мультиклассера он меньше '
          + 'общего. У своего эффекта — общий уровень.',
      },
      {
        value: '@classLevel.fighter',
        label: 'Уровень в названном классе',
        hint:
          'После точки — ключ класса; дефис в ключе пишется как _ '
          + '(@classLevel.psi_warrior). Класса у листа нет — 0.',
      },
      { value: '@hp.value', label: 'Текущие хиты' },
      {
        value: '@hp.max',
        label: 'Максимум хитов',
        hint:
          'По записи листа, без прибавок эффектов: эффект на максимум хитов '
          + 'иначе зависел бы от самого себя.',
      },
    ]),

    ...assignLibrarySection(EFFECT_VALUE_SECTIONS.scaling, [
      {
        value: RAGE_DAMAGE_BONUS_FORMULA,
        label: 'Ступени: +2, с 9-го уровня +3, с 16-го +4 (урон Ярости)',
        hint:
          'steps(значение, порог1, порог2, …) — сколько порогов значение уже '
          + 'прошло. Пороги — по возрастанию.',
      },
      {
        value: 'floor(@level / 2)',
        label: 'Половина уровня, округление вниз',
        hint: 'floor — вниз, ceil — вверх. Деление без них даёт дробь.',
      },
      { value: 'ceil(@level / 2)', label: 'Половина уровня, округление вверх' },
      {
        value: 'max(1, @mod.cha)',
        label: 'Не меньше 1: модификатор Харизмы, минимум 1',
        hint: 'max(a, b) — большее из чисел, min(a, b) — меньшее.',
      },
      { value: 'min(@level, 10)', label: 'Не больше 10: уровень, но не выше' },
      {
        value: '@prof * 2',
        label: 'Арифметика: удвоенный бонус мастерства',
        hint: 'Можно + − * / и скобки: «(@level + 1) / 2».',
      },
      { value: 'abs(@mod.str)', label: 'Число без знака (модуль)' },
    ]),

    // Вычитается кость той же строкой со знаком минус — отдельной подсказки
    // «−1к4» нет, это было бы то же самое
    ...assignLibrarySection(EFFECT_VALUE_SECTIONS.dice, [
      {
        value: '1к4',
        label: 'Кость к броску',
        hint:
          'Бросается заново в каждой атаке, спасброске, проверке или уроне. '
          + 'В числах листа (КД, скорость) кости не работают. Режим — '
          + '«Добавить» или «Вычесть».',
      },
      {
        value: '2к6',
        label: 'Дополнительный урон костями',
        hint:
          'Урон без типа получает тип оружия или заклинания. Свой тип — в '
          + `разделе «${EFFECT_VALUE_SECTIONS.damageType}».`,
      },
    ]),

    // Ими задаётся «полёт равен скорости ходьбы»
    ...assignLibrarySection(
      EFFECT_VALUE_SECTIONS.speeds,
      EFFECT_SPEED_VALUE_SUGGESTIONS,
      'Режим «Не меньше» у другой скорости: «полёт равен ходьбе».',
    ),

    ...assignLibrarySection(
      EFFECT_VALUE_SECTIONS.damageType,
      [
        ...EFFECT_DAMAGE_TYPE_OPTIONS.map((damageType) => ({
          value: `1к6@${EFFECT_DAMAGE_TYPE_TOKEN_PREFIX}${damageType.value}`,
          label: damageType.label,
        })),
        // Один тип из списка: несколько токенов типа подряд — урон всеми сразу
        {
          value: '1к6@dmg.choice(fire,cold)',
          label: 'Тип на выбор бросающего',
          hint: 'Варианты через запятую; перед броском спросят, какой.',
        },
        {
          value: '1к6@dmg.random(fire,cold)',
          label: 'Тип случайно из списка',
          hint: 'Шансы равные; выпавший тип попадёт в чат.',
        },
        {
          value: '1к6@dmg.fire + 1к6@dmg.cold',
          label: 'Два типа сразу',
          hint: 'Каждое слагаемое — своим типом.',
        },
      ],
      'Тип пишется после кости: «2к6@dmg.fire». Кость меняйте под себя.',
    ),

    ...assignLibrarySection(
      EFFECT_VALUE_SECTIONS.damageGate,
      [
        { value: '1к6@target.full', label: 'Цель с полными хитами' },
        { value: '1к6@target.notFull', label: 'Цель ранена' },
        {
          value: '1к6@target.type.undead',
          label: 'Цель — существо типа (здесь нежить)',
          hint: `${DAMAGE_GATE_HINT} Тип — ключом: undead, fiend, dragon…`,
        },
        {
          value: '1к6@target.status.prone',
          label: 'Цель в состоянии (здесь Ничком)',
          hint: `${DAMAGE_GATE_HINT} Состояние — ключом: prone, restrained…`,
        },
        {
          value: `1к6@self.status.${BLOODIED_CONDITION_KEY}`,
          label: 'Бросающий в состоянии (здесь Окровавлен)',
        },
      ],
      DAMAGE_GATE_HINT,
    ),

    ...assignLibrarySection(EFFECT_VALUE_SECTIONS.healing, [
      {
        value: '1к8@heal',
        label: 'Лечение',
        hint: 'Восстанавливает хиты вместо урона.',
      },
      {
        value: '1к8@heal.temp',
        label: 'Временные хиты',
        hint: 'С имеющимися не складываются — остаётся большее.',
      },
    ]),

    ...assignLibrarySection(EFFECT_VALUE_SECTIONS.spell, [
      {
        value: '@mod.spell',
        label: 'Модификатор заклинательной характеристики',
        hint: 'Только у эффекта заклинания.',
      },
      // Голого токена в списке системы нет: там круг ячейки показан только
      // внутри формул ниже
      { value: '@castLevel', label: 'Круг ячейки', hint: CAST_LEVEL_HINT },
      {
        value: '(@castLevel)к10',
        label: 'Круг ячейки: костей столько, каков круг (Лунный луч)',
        hint: CAST_LEVEL_HINT,
      },
      {
        value: '5 * (@castLevel - 1)',
        label: 'Круг ячейки: прибавка за каждый круг выше 1-го (Подмога)',
      },
      {
        value: '@roll',
        label: 'Сохранённый бросок',
        hint:
          'Число из поля «Сохранённый бросок»: кость бросается один раз, когда '
          + 'эффект ложится, и дальше не меняется.',
      },
    ]),

    ...EFFECT_SITE_VALUE_SUGGESTIONS,
  ];

/** Приставка условий по типу НОСИТЕЛЯ эффекта. */
export const EFFECT_CARRIER_TYPE_CONDITION_PREFIX = 'self.creatureType === ';

/** Приставка условий по типу ЦЕЛИ. */
export const EFFECT_TARGET_TYPE_CONDITION_PREFIX = 'target.creatureType === ';

/** Приставка условий «носитель не из списка типов». */
export const EFFECT_CARRIER_TYPE_NOT_CONDITION_PREFIX =
  'self.creatureType !== ';

/** Приставка условий «цель не из списка типов». */
export const EFFECT_TARGET_TYPE_NOT_CONDITION_PREFIX =
  'target.creatureType !== ';

/**
 * Разделитель условий, соединённых «и»: `self.armor === "none" && ...`.
 *
 * Это не выражение и не шаг к нему: каждая часть остаётся строкой из закрытого
 * перечня, а `&&` только позволяет требовать нескольких условий разом — «нет
 * доспеха И нет щита» у наручей защиты. Вторая связка — «или»
 * (`EFFECT_CONDITION_OR_SEPARATOR`); отрицаний и скобок нет.
 */
export const EFFECT_CONDITION_AND_SEPARATOR = '&&';

/**
 * Разделитель групп условия, соединённых «или»: `a && b || c` — «(a и b) или
 * c». «И» связывает сильнее, скобок нет: условие — перечень групп, и выполнено
 * оно, когда выполнена хоть одна группа целиком. Так записана Скрытая атака:
 * (фехтовальное ∨ дальнобойное) × (преимущество ∨ союзник рядом без помехи) —
 * четыре группы.
 *
 * Лист сайта «или» не считает: такая строка в постоянные числа не идёт, она
 * проверяется только в броске VTTG.
 */
export const EFFECT_CONDITION_OR_SEPARATOR = '||';

/**
 * Части составного условия.
 *
 * Одиночное условие — тоже список, из одного элемента: так весь дальнейший
 * разбор работает единообразно, без ветки «а если разделителя нет».
 *
 * @param condition условие изменения.
 * @returns непустые части, каждая обрезана по краям.
 */
export function splitConditionParts(condition: string): string[] {
  return condition
    .split(EFFECT_CONDITION_AND_SEPARATOR)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * Группы условия, соединённые «или»; в каждой — части, соединённые «и».
 * Условие без «или» — одна группа, так что оценка у всех одна: выполнена хоть
 * одна группа целиком.
 *
 * @param condition условие изменения.
 * @returns непустые группы непустых частей.
 */
export function splitConditionGroups(condition: string): string[][] {
  return condition
    .split(EFFECT_CONDITION_OR_SEPARATOR)
    .map(splitConditionParts)
    .filter((group) => group.length > 0);
}

/**
 * Есть ли в условии «или». Такое условие считается только в броске: по листу
 * его части не проверить по одной.
 *
 * @param condition условие изменения.
 * @returns `true`, если групп больше одной.
 */
export function hasConditionAlternatives(condition: string): boolean {
  return splitConditionGroups(condition).length > 1;
}

/**
 * Выполнено ли условие: хоть одна группа «или», в которой выполнены все части
 * «и». Пустое условие не выполнено — такое пишет только недописанная форма.
 *
 * @param condition условие изменения.
 * @param partHolds проверка одной части.
 * @returns `true`, если условие выполнено.
 */
export function conditionHolds(
  condition: string,
  partHolds: (part: string) => boolean,
): boolean {
  return splitConditionGroups(condition).some((group) =>
    group.every(partHolds),
  );
}

/**
 * Собирает условие из групп «или» с частями «и».
 *
 * @param groups группы частей.
 * @returns строка условия; пустых групп в ней нет.
 */
export function joinConditionGroups(
  groups: ReadonlyArray<readonly string[]>,
): string {
  return groups
    .filter((group) => group.length > 0)
    .map((group) => group.join(` ${EFFECT_CONDITION_AND_SEPARATOR} `))
    .join(` ${EFFECT_CONDITION_OR_SEPARATOR} `);
}

/** Приставка условия по надетому доспеху носителя. */
export const EFFECT_CARRIER_ARMOR_CONDITION_PREFIX = 'self.armor === ';

/**
 * Приставка условия «у носителя в снаряжении инструмент этого вида»: значение
 * — вид инструмента (`baseToolType` VTTG), например `"poisoners-kit"`. Лист
 * сайта его не считает: проверяет окно атаки VTTG.
 */
export const EFFECT_CARRIER_TOOL_CONDITION_PREFIX = 'self.tool === ';

/**
 * Приставка условия «оружие в руках носителя»: `self.weapon === "none"` — в
 * руках нет оружия, `"any"` — есть. В руках — надетое оружие. Считает лист
 * VTTG, как доспех; лист сайта его не считает.
 */
export const EFFECT_CARRIER_WEAPON_CONDITION_PREFIX = 'self.weapon === ';

/** Условие «в руках нет оружия». */
export const NO_HELD_WEAPON_CONDITION = `${EFFECT_CARRIER_WEAPON_CONDITION_PREFIX}"none"`;

/** Условие «в руках есть оружие». */
export const HELD_WEAPON_CONDITION = `${EFFECT_CARRIER_WEAPON_CONDITION_PREFIX}"any"`;

/** Вид инструмента «набор отравителя» — для приёма «Отравить». */
export const POISONERS_KIT_TOOL = 'poisoners-kit';

/** Условие «у носителя набор отравителя» — приём «Отравить» Хитрого удара. */
export const POISONERS_KIT_CONDITION = `${EFFECT_CARRIER_TOOL_CONDITION_PREFIX}"${POISONERS_KIT_TOOL}"`;

/**
 * Приставка условия «атака идёт этой характеристикой». Общая для модификаторов
 * («Ярость»: бонус урона только атакам Силой) и срабатываний.
 */
export const EFFECT_ATTACK_ABILITY_CONDITION_PREFIX = 'attack.ability === ';

/** Условие «атака идёт Силой»: урон Ярости получают только такие удары. */
export const EFFECT_STRENGTH_ATTACK_CONDITION = `${EFFECT_ATTACK_ABILITY_CONDITION_PREFIX}"strength"`;

/**
 * Приставка условия «оружие этого вида» — для замен свойств оружия
 * (`weapon.*`). В кавычках список ключей вида через запятую, подходит любой:
 * `weapon.baseType === "club, quarterstaff"`. Ключи — листа VTTG (`club`), а не
 * слаги страниц сайта.
 */
export const WEAPON_BASE_TYPE_CONDITION_PREFIX = 'weapon.baseType === ';

/** Разделитель видов оружия внутри условия по виду оружия. */
const WEAPON_BASE_TYPE_SEPARATOR = ',';

/** Кавычки вокруг списка видов оружия в условии. */
const WEAPON_BASE_TYPE_QUOTES = /^["']|["']$/g;

/**
 * Виды оружия, названные условием `weapon.baseType === "club, quarterstaff"`.
 *
 * @param condition часть условия.
 * @returns ключи видов либо `undefined`, если часть из другого семейства.
 */
export function parseWeaponBaseTypeCondition(
  condition: string,
): string[] | undefined {
  const trimmedCondition = condition.trim();

  if (!trimmedCondition.startsWith(WEAPON_BASE_TYPE_CONDITION_PREFIX)) {
    return undefined;
  }

  const baseTypes = trimmedCondition
    .slice(WEAPON_BASE_TYPE_CONDITION_PREFIX.length)
    .trim()
    .replace(WEAPON_BASE_TYPE_QUOTES, '')
    .split(WEAPON_BASE_TYPE_SEPARATOR)
    .map((baseType) => baseType.trim())
    .filter((baseType) => baseType.length > 0);

  return baseTypes.length > 0 ? baseTypes : undefined;
}

/** Условие «Дубинки»: дубинка или боевой посох. */
export const SHILLELAGH_WEAPON_CONDITION = `${WEAPON_BASE_TYPE_CONDITION_PREFIX}"club, quarterstaff"`;

/**
 * Вид оружия «Безоружный удар». Он есть только у удара, который собирает
 * движок VTTG: в справочник видов оружия и во владения не входит.
 */
export const UNARMED_STRIKE_BASE_TYPE = 'unarmed-strike';

/**
 * Условие «оружие — безоружный удар» для замен свойств оружия: кость,
 * характеристика и тип урона кулака («Боевые искусства», «Драчун в таверне»).
 */
export const UNARMED_STRIKE_WEAPON_CONDITION = `${WEAPON_BASE_TYPE_CONDITION_PREFIX}"${UNARMED_STRIKE_BASE_TYPE}"`;

/**
 * Условие «атака — безоружный удар» у бонусов и флагов броска: бонус по
 * `attack.melee` / `damage.melee` с ним ложится только на кулак. VTTG
 * проверяет его в броске.
 */
export const UNARMED_ATTACK_CONDITION = 'attack.unarmed === true';

/** Условие «атака — не безоружный удар»: оружием или действием существа. */
export const NOT_UNARMED_ATTACK_CONDITION = 'attack.unarmed === false';

/**
 * Условие «удар из запаса бесплатных ударов» («Шквал ударов»): бонусы броска
 * и срабатывания «при попадании ударом Шквала» (приёмы «Открытой ладони»).
 * VTTG проверяет его в броске и в событии броска атаки.
 */
export const FLURRY_STRIKE_CONDITION = 'attack.flurry === true';

/**
 * Часть условия срабатываний «идёт ход носителя»: в бою — его ход, вне боя —
 * всегда. «Только в свой ход» («удар и захват» Борца) — провоцированная атака
 * в чужой ход его не включает. Чей ход, VTTG узнаёт от инициатора события;
 * неизвестно — часть не выполняется.
 */
export const SELF_TURN_CONDITION = 'self.turn === true';

/** Условие листа «без доспеха и без щита» — монах, «Защита без доспехов». */
export const NO_ARMOR_NO_SHIELD_CONDITION = `${EFFECT_CARRIER_ARMOR_CONDITION_PREFIX}"none" ${EFFECT_CONDITION_AND_SEPARATOR} ${EFFECT_CARRIER_ARMOR_CONDITION_PREFIX}"noShield"`;

/**
 * Условие замен «Боевых искусств»: безоружный удар носителя без доспеха и
 * без щита. Часть о листе VTTG считает при сборке замены.
 */
export const MARTIAL_ARTS_WEAPON_CONDITION = `${UNARMED_STRIKE_WEAPON_CONDITION} ${EFFECT_CONDITION_AND_SEPARATOR} ${NO_ARMOR_NO_SHIELD_CONDITION}`;

/**
 * Условие к8 стиля «Безоружный бой»: безоружный удар, в руках нет оружия и
 * щита. Части о листе VTTG считает при сборке замены.
 */
export const UNARMED_FIGHTING_FREE_HANDS_CONDITION = `${UNARMED_STRIKE_WEAPON_CONDITION} ${EFFECT_CONDITION_AND_SEPARATOR} ${NO_HELD_WEAPON_CONDITION} ${EFFECT_CONDITION_AND_SEPARATOR} ${EFFECT_CARRIER_ARMOR_CONDITION_PREFIX}"noShield"`;

/**
 * Приставка условия «у оружия броска есть свойство»: `weapon.property === "thrown"`.
 * Ключи свойств — листа VTTG. Проверяется в броске: у атаки не оружием свойств
 * нет, и условие не выполняется.
 */
export const WEAPON_PROPERTY_CONDITION_PREFIX = 'weapon.property === ';

/**
 * Условие «Сражения метательным оружием»: бросок метательным оружием. Вместе с
 * ключом `damage.ranged` даёт «+2 к урону, когда оружие брошено»: лук и арбалет
 * свойства «Метательное» не имеют.
 */
export const THROWN_WEAPON_CONDITION = `${WEAPON_PROPERTY_CONDITION_PREFIX}"thrown"`;

/** Условие «оружие броска фехтовальное» — ветка Скрытой атаки. */
export const FINESSE_WEAPON_CONDITION = `${WEAPON_PROPERTY_CONDITION_PREFIX}"finesse"`;

/**
 * Приставка условия «дальность самого оружия»: `weapon.rangeType === "ranged"`.
 * Считается по ОРУЖИЮ, а не по виду атаки: лук и дротик — дальнобойное оружие,
 * брошенный кинжал — рукопашное оружие, которым атакуют издали.
 */
export const WEAPON_RANGE_CONDITION_PREFIX = 'weapon.rangeType === ';

/** Условие «оружие дальнобойное» (по самому оружию, не по виду атаки). */
export const RANGED_WEAPON_CONDITION = `${WEAPON_RANGE_CONDITION_PREFIX}"ranged"`;

/**
 * Приставка условия «категория оружия»: `weapon.category === "simple"` —
 * простое, воинское. У действия существа и у безоружного удара категории нет
 * — условие не выполняется. Части о категории, свойстве и дальности понимают и
 * бросок, и замены свойств оружия (`weapon.*`): каждое оружие листа VTTG
 * сверяется с ними само.
 */
export const WEAPON_CATEGORY_CONDITION_PREFIX = 'weapon.category === ';

/** Условие «оружие простое». */
export const SIMPLE_WEAPON_CONDITION = `${WEAPON_CATEGORY_CONDITION_PREFIX}"simple"`;

/** Условие «оружие воинское». */
export const MARTIAL_WEAPON_CONDITION = `${WEAPON_CATEGORY_CONDITION_PREFIX}"martial"`;

/** Условие «оружие рукопашное» (по самому оружию). */
export const MELEE_WEAPON_CONDITION = `${WEAPON_RANGE_CONDITION_PREFIX}"melee"`;

/** Условие «оружие лёгкое». */
export const LIGHT_WEAPON_CONDITION = `${WEAPON_PROPERTY_CONDITION_PREFIX}"light"`;

/** Оружие монаха 2024, первая строка: простое рукопашное. */
export const MONK_SIMPLE_WEAPON_CONDITION = `${SIMPLE_WEAPON_CONDITION} ${EFFECT_CONDITION_AND_SEPARATOR} ${MELEE_WEAPON_CONDITION}`;

/**
 * Оружие монаха 2024, вторая строка: воинское рукопашное со свойством
 * «Лёгкое».
 */
export const MONK_MARTIAL_LIGHT_WEAPON_CONDITION = `${MARTIAL_WEAPON_CONDITION} ${EFFECT_CONDITION_AND_SEPARATOR} ${MELEE_WEAPON_CONDITION} ${EFFECT_CONDITION_AND_SEPARATOR} ${LIGHT_WEAPON_CONDITION}`;

/**
 * Условие «в этой атаке идёт Скрытая атака»: истинно, только когда кости
 * строки `sneakAttack.damage` реально вошли в урон. Для зависимых строк («+1к6
 * урона этим ножом, если идёт Скрытая атака»).
 */
export const SNEAK_ATTACK_APPLIED_CONDITION = 'attack.sneakAttack === true';

/**
 * Приставка условия «идёт раунд боя N» — та же строка, что у срабатываний
 * (`combat.round === 1`): «Ликвидация» Убийцы действует в первом раунде. Вне
 * боя номера нет, и условие не выполняется.
 */
export const EFFECT_COMBAT_ROUND_CONDITION_PREFIX = 'combat.round === ';

/** Приставка условия «идёт раунд боя не раньше N» — как у срабатываний. */
export const EFFECT_COMBAT_ROUND_AT_LEAST_CONDITION_PREFIX = 'combat.round >= ';

/**
 * Условие «идёт первый раунд боя»: «Ликвидация» и «Смертельный удар» Убийцы.
 */
export const EFFECT_FIRST_COMBAT_ROUND_CONDITION = `${EFFECT_COMBAT_ROUND_CONDITION_PREFIX}1`;

/**
 * Условие «цель ещё не ходила в этом бою»: в первом раунде её место в порядке
 * инициативы ещё не наступило. Считает VTTG по трекеру инициативы, вне боя не
 * выполняется.
 */
export const EFFECT_TARGET_NOT_ACTED_CONDITION = 'target.hasActed === false';

/**
 * Условие «цель помечена мной»: цель несёт эффект с флагом `mark.bySource`,
 * наложенный носителем условия (Метка охотника, Сглаз).
 */
export const EFFECT_MARKED_BY_SELF_CONDITION = 'target.markedBySelf';

/**
 * Условие «цель схвачена мной»: на цели действующее «Схвачен», наложенное
 * носителем условия (захват безоружного удара или срабатывание, «Борец»).
 */
export const EFFECT_GRAPPLED_BY_SELF_CONDITION = 'target.grappledBySelf';

/** Условие «бросок с преимуществом» — у модификаторов и у срабатываний. */
export const EFFECT_ROLL_ADVANTAGE_CONDITION = 'roll.hasAdvantage === true';

/** Условие «бросок с помехой» — у модификаторов и у срабатываний. */
export const EFFECT_ROLL_DISADVANTAGE_CONDITION =
  'roll.hasDisadvantage === true';

/**
 * Условие «у броска нет помехи». Погашенная преимуществом помеха — тоже «нет
 * помехи»: по глоссарию 2024 они отменяют друг друга.
 */
export const EFFECT_ROLL_NO_DISADVANTAGE_CONDITION =
  'roll.hasDisadvantage === false';

/** Приставка условия срабатывания «урон этого типа». */
export const EFFECT_DAMAGE_TYPE_CONDITION_PREFIX = 'damage.type === ';

/** Приставка условия срабатывания «урон без этого типа». */
export const EFFECT_DAMAGE_TYPE_NOT_CONDITION_PREFIX = 'damage.type !== ';

/**
 * Условие «цель броска — тот, кто наложил этот эффект»: «помеха на броски
 * атаки против вас» у эффекта на противнике.
 */
const EFFECT_TARGET_IS_APPLIER_CONDITION = 'target.isSource === true';

/**
 * Условие «цель броска — НЕ тот, кто наложил этот эффект»: «помеха атакам по
 * целям, отличным от вас» («Непристойный жест», «Угрожающее присутствие»).
 */
const EFFECT_TARGET_NOT_APPLIER_CONDITION = 'target.isSource === false';

/** Условие защитного эффекта «атакует тот, кто наложил этот эффект». */
const EFFECT_ATTACKER_IS_APPLIER_CONDITION =
  'incoming.attackerIsSource === true';

/**
 * Условие защитного эффекта «атакует НЕ тот, кто наложил этот эффект»:
 * «преимущество на атаки по цели для всех, кроме вас».
 */
const EFFECT_ATTACKER_NOT_APPLIER_CONDITION =
  'incoming.attackerIsSource === false';

/** Приставка условия «спасбросок вызвало заклинание школы из списка». */
export const EFFECT_SAVE_SPELL_SCHOOL_CONDITION_PREFIX =
  'source.spellSchool === ';

/** Приставка условия «источник спасброска наносит урон типа из списка». */
export const EFFECT_SAVE_DAMAGE_TYPE_CONDITION_PREFIX =
  'source.damageType === ';

/** Приставка условия «вид носителя из списка». */
export const EFFECT_CARRIER_SPECIES_CONDITION_PREFIX = 'self.species === ';

/** Приставка условия «вид носителя не из списка». */
export const EFFECT_CARRIER_SPECIES_NOT_CONDITION_PREFIX = 'self.species !== ';

/** Приставка условия «вид другой стороны из списка». */
export const EFFECT_TARGET_SPECIES_CONDITION_PREFIX = 'target.species === ';

/** Приставка условия «вид другой стороны не из списка». */
export const EFFECT_TARGET_SPECIES_NOT_CONDITION_PREFIX = 'target.species !== ';

/** Приставка условия срабатывания «на носителе отметка». */
export const EFFECT_CARRIER_TAG_CONDITION_PREFIX = 'self.tag === ';

/** Приставка условия срабатывания «на носителе нет отметки». */
export const EFFECT_CARRIER_TAG_NOT_CONDITION_PREFIX = 'self.tag !== ';

/** Части условия срабатывания без значения — строкой целиком. */
export const EFFECT_TRIGGER_FIXED_CONDITIONS: Partial<
  Record<TriggerConditionKind, string>
> = {
  damageCritical: 'damage.isCritical === true',
  damageNotCritical: 'damage.isCritical === false',
  selfBloodied: 'self.hp.value <= (self.hp.max / 2)',
  selfWounded: 'self.hp.value < self.hp.max',
  rollAdvantage: EFFECT_ROLL_ADVANTAGE_CONDITION,
  rollDisadvantage: EFFECT_ROLL_DISADVANTAGE_CONDITION,
  otherMarkedBySelf: EFFECT_MARKED_BY_SELF_CONDITION,
  otherGrappledBySelf: EFFECT_GRAPPLED_BY_SELF_CONDITION,
  sourceWeaponMastery: 'source.weaponMastery === true',
  selfTempHpZero: 'self.hp.temp === 0',
  selfGrounded: 'self.grounded === true',
  otherIsSource: EFFECT_TARGET_IS_APPLIER_CONDITION,
  otherIsSourceSide: 'target.isSourceSide === true',
  otherBloodied: 'target.hp.value <= (target.hp.max / 2)',
  attackLanded: 'attack.landed === true',
  attackMissed: 'attack.landed === false',
  attackSneakAttack: SNEAK_ATTACK_APPLIED_CONDITION,
  attackFlurry: FLURRY_STRIKE_CONDITION,
  movementOwn: 'move.forced === false',
  movementForced: 'move.forced === true',
  selfSeesOther: 'self.canSee === true',
  selfSeesOtherNot: 'self.canSee === false',
  otherSeesSelf: 'target.canSee === true',
  otherSeesSelfNot: 'target.canSee === false',
  selfInDarkness: 'self.light === "dark"',
  selfInLight: 'self.light !== "dark"',
  otherInDarkness: 'target.light === "dark"',
  otherInLight: 'target.light !== "dark"',
  spellVerbal: 'spell.verbal === true',
  selfTurn: SELF_TURN_CONDITION,
};

/**
 * Условия по доспеху носителя — зеркало семейства `self.armor` из системы D&D.
 *
 * Считаются по самому листу, без броска: прибавка с таким условием попадает в
 * постоянные числа, и +1 к КД «Обороны» видно в блоке защиты.
 */
export const EFFECT_ARMOR_CONDITION_OPTIONS: Array<Option<string>> = [
  { value: 'any', label: 'в доспехе (любом)' },
  { value: 'none', label: 'без доспеха' },
  { value: 'light', label: 'в лёгком доспехе' },
  { value: 'medium', label: 'в среднем доспехе' },
  { value: 'heavy', label: 'в тяжёлом доспехе' },
  { value: 'shield', label: 'со щитом' },
  { value: 'noShield', label: 'без щита' },
];

/**
 * Собирает условия по типу существа: движок сверяет тип носителя или цели с
 * названным ключом.
 *
 * @param prefix приставка условия (носитель или цель).
 * @param labelPrefix приставка подписи пункта.
 * @returns условия по всем типам существ.
 */
function buildCreatureTypeConditions(
  prefix: string,
  labelPrefix: string,
): Array<Option<string>> {
  return EFFECT_CREATURE_CATEGORY_OPTIONS.map((creatureType) => ({
    value: `${prefix}"${creatureType.value}"`,
    label: `${labelPrefix}: ${creatureType.label}`,
  }));
}

/**
 * Условие «рядом с целью мой дееспособный союзник» («Тактика стаи» PHB 2024:
 * союзник в 5 фт от цели без состояния «Недееспособный»).
 */
export const EFFECT_TARGET_ALLY_ADJACENT_CONDITION = 'target.allyAdjacent';

/** Условие «рядом с целью мой союзник в любом состоянии». */
export const EFFECT_TARGET_ANY_ALLY_ADJACENT_CONDITION =
  'target.allyAdjacentAny';

/** Приставка условия «рядом с целью мой союзник в состоянии …». */
export const EFFECT_TARGET_ALLY_WITH_CONDITION_PREFIX =
  'target.allyAdjacentWith === ';

/** Приставка условия «рядом с целью мой союзник не в состоянии …». */
export const EFFECT_TARGET_ALLY_WITHOUT_CONDITION_PREFIX =
  'target.allyAdjacentWithout === ';

/** Приставка условия «входящую атаку делает существо такого типа». */
export const EFFECT_INCOMING_ATTACKER_TYPE_CONDITION_PREFIX =
  'incoming.attackerCreatureType === ';

/**
 * Какой союзник нужен рядом с целью: подписи без общей части «Цель: рядом с ней
 * мой союзник». Форма показывает их вторым полем, словарь условий — целиком.
 */
export const ADJACENT_ALLY_CONDITION_OPTIONS: Array<Option<string>> = [
  {
    value: EFFECT_TARGET_ALLY_ADJACENT_CONDITION,
    label: 'дееспособный (Тактика стаи)',
  },
  {
    value: EFFECT_TARGET_ANY_ALLY_ADJACENT_CONDITION,
    label: 'в любом состоянии',
  },
  ...EFFECT_CONDITION_OPTIONS.map(
    (condition): Option<string> => ({
      value: `${EFFECT_TARGET_ALLY_WITH_CONDITION_PREFIX}"${condition.value}"`,
      label: `в состоянии «${condition.label}»`,
    }),
  ),
  ...EFFECT_CONDITION_OPTIONS.map(
    (condition): Option<string> => ({
      value: `${EFFECT_TARGET_ALLY_WITHOUT_CONDITION_PREFIX}"${condition.value}"`,
      label: `не в состоянии «${condition.label}»`,
    }),
  ),
];

/**
 * Условие Скрытой атаки 2024: фехтовальное или дальнобойное оружие, и
 * преимущество на атаку либо дееспособный союзник в 5 фт от цели без помехи на
 * бросок. Четыре группы «или»: скобок в условиях нет.
 */
export const SNEAK_ATTACK_CONDITION = joinConditionGroups(
  [FINESSE_WEAPON_CONDITION, RANGED_WEAPON_CONDITION].flatMap((weapon) => [
    [weapon, EFFECT_ROLL_ADVANTAGE_CONDITION],
    [
      weapon,
      EFFECT_TARGET_ALLY_ADJACENT_CONDITION,
      EFFECT_ROLL_NO_DISADVANTAGE_CONDITION,
    ],
  ]),
);

/**
 * Условие Скрытой атаки существа: без частей про оружие. У действия существа
 * нет свойств оружия, и условие плута у него не выполнялось бы никогда.
 */
export const SNEAK_ATTACK_CREATURE_CONDITION = joinConditionGroups([
  [EFFECT_ROLL_ADVANTAGE_CONDITION],
  [
    EFFECT_TARGET_ALLY_ADJACENT_CONDITION,
    EFFECT_ROLL_NO_DISADVANTAGE_CONDITION,
  ],
]);

/** Общая часть подписи условий «союзник рядом с целью». */
export const ADJACENT_ALLY_CONDITION_LABEL = 'Цель: рядом с ней мой союзник';

/**
 * Условие ли это о союзнике рядом с целью.
 *
 * @param condition строка условия.
 * @returns `true` для условий семейства «союзник рядом».
 */
export function isAdjacentAllyCondition(condition: string): boolean {
  const trimmed = condition.trim();

  return (
    trimmed === EFFECT_TARGET_ALLY_ADJACENT_CONDITION
    || trimmed === EFFECT_TARGET_ANY_ALLY_ADJACENT_CONDITION
    || trimmed.startsWith(EFFECT_TARGET_ALLY_WITH_CONDITION_PREFIX)
    || trimmed.startsWith(EFFECT_TARGET_ALLY_WITHOUT_CONDITION_PREFIX)
  );
}

/** Разделы библиотеки условий — в порядке показа. */
export const EFFECT_CONDITION_SECTIONS = {
  roll: 'Бросок и атака',
  armor: 'Доспех носителя',
  targetHp: 'Хиты цели',
  targetMark: 'Метка цели',
  applier: 'Наложивший эффект',
  adjacentAlly: 'Союзник рядом с целью',
  defense: 'Защита: входящая атака',
  saveSource: 'Источник спасброска',
  carrierSpecies: 'Вид носителя',
  carrierType: 'Тип носителя',
  targetType: 'Тип цели',
} as const;

/** Пояснение к условиям, которые считаются по листу, без броска. */
const SHEET_CONDITION_HINT =
  'Считается по листу: прибавка входит в постоянные числа (КД, скорость).';

/** Пояснение к условиям броска: на числа листа они не влияют. */
const ROLL_CONDITION_HINT =
  'Проверяется в момент броска; в числа листа строка не входит.';

/**
 * Библиотека условий (для поля change.condition) — зеркало
 * `EFFECT_CONDITION_SUGGESTIONS` из VTTG, по разделам библиотеки.
 *
 * Список закрыт и содержит РОВНО те условия, которые движок умеет вычислять:
 * броски, состояние хитов цели, вид входящей атаки (только для `armorClass`) и
 * тип носителя/цели. Неизвестное условие движок молча не применяет — предлагать
 * такие строки нельзя, эффект выглядел бы настроенным и не работал.
 */
export const EFFECT_CONDITION_EXPR_SUGGESTIONS: ReadonlyArray<EffectLibrarySuggestion> =
  [
    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.roll,
      [
        {
          value: EFFECT_ROLL_ADVANTAGE_CONDITION,
          label: 'Бросок: уже идёт с преимуществом',
        },
        {
          value: EFFECT_ROLL_DISADVANTAGE_CONDITION,
          label: 'Бросок: уже идёт с помехой',
        },
        {
          value: EFFECT_ROLL_NO_DISADVANTAGE_CONDITION,
          label: 'Бросок: без помехи',
          hint: 'Помеха, погашенная преимуществом, — тоже «без помехи».',
        },
        {
          value: SNEAK_ATTACK_CONDITION,
          label: 'Скрытая атака: условие по правилам',
          hint:
            'Фехтовальное или дальнобойное оружие; преимущество либо союзник '
            + 'рядом с целью без помехи. Группы соединены '
            + `«${EFFECT_CONDITION_OR_SEPARATOR}» — нужна любая.`,
        },
        {
          value: SNEAK_ATTACK_CREATURE_CONDITION,
          label: 'Скрытая атака существа: без условия про оружие',
          hint:
            'У действия существа нет свойств оружия: преимущество либо союзник '
            + 'рядом с целью без помехи.',
        },
        {
          value: EFFECT_FIRST_COMBAT_ROUND_CONDITION,
          label: 'Бой: первый раунд',
          hint: 'Вне боя не выполняется.',
        },
        {
          value: EFFECT_TARGET_NOT_ACTED_CONDITION,
          label: 'Цель: ещё не ходила в этом бою',
          hint:
            'По порядку инициативы: в первом раунде её ход ещё впереди. Вне '
            + 'боя не выполняется.',
        },
        {
          value: SNEAK_ATTACK_APPLIED_CONDITION,
          label: 'Атака: идёт Скрытая атака',
          hint: 'Строка добавляется, только если кости Скрытой атаки вошли в этот урон.',
        },
        // Бонус урона оружия VTTG считает по характеристике, которой оно бьёт:
        // секира Силой получает «Ярость», рапира через Ловкость — нет
        {
          value: EFFECT_STRENGTH_ATTACK_CONDITION,
          label: 'Атака: Силой (урон оружия)',
          hint: 'Урон Ярости: только удары Силой.',
        },
        {
          value: `${EFFECT_ATTACK_ABILITY_CONDITION_PREFIX}"dexterity"`,
          label: 'Атака: Ловкостью (урон оружия)',
        },
        // Лист сайта такое условие не считает (словарь листа закрыт), а стол
        // VTTG проверяет его по свойствам оружия в момент броска
        {
          value: THROWN_WEAPON_CONDITION,
          label: 'Оружие: метательное',
          hint: 'Сражение метательным оружием: вместе с «Урон: дальнобойная атака».',
        },
        {
          value: FINESSE_WEAPON_CONDITION,
          label: 'Оружие: фехтовальное',
        },
        {
          value: RANGED_WEAPON_CONDITION,
          label: 'Оружие: дальнобойное',
          hint: 'По самому оружию: лук и дротик — да, брошенный кинжал — нет.',
        },
        {
          value: UNARMED_ATTACK_CONDITION,
          label: 'Атака: безоружный удар',
          hint: 'Бонус к рукопашной атаке или урону — только кулаку.',
        },
        {
          value: NOT_UNARMED_ATTACK_CONDITION,
          label: 'Атака: не безоружный удар',
          hint: 'Оружием или действием существа — но не кулаком.',
        },
        {
          value: FLURRY_STRIKE_CONDITION,
          label: 'Атака: удар из запаса (Шквал ударов)',
          hint: 'Удар кулаком, который не стоил хода: его дал запас бесплатных ударов.',
        },
        // Категория, дальность и свойство оружия понимают и бросок, и замены
        // свойств оружия (`weapon.*`)
        {
          value: SIMPLE_WEAPON_CONDITION,
          label: 'Оружие: простое',
        },
        {
          value: MARTIAL_WEAPON_CONDITION,
          label: 'Оружие: воинское',
        },
        {
          value: MELEE_WEAPON_CONDITION,
          label: 'Оружие: рукопашное',
          hint: 'По самому оружию: брошенный кинжал — тоже рукопашное.',
        },
        {
          value: LIGHT_WEAPON_CONDITION,
          label: 'Оружие: лёгкое',
        },
        {
          value: MONK_SIMPLE_WEAPON_CONDITION,
          label: 'Оружие монаха: простое рукопашное',
          hint: 'Для замен «Оружие: …» Боевых искусств; вторая строка — воинское лёгкое.',
        },
        {
          value: MONK_MARTIAL_LIGHT_WEAPON_CONDITION,
          label: 'Оружие монаха: воинское рукопашное лёгкое',
          hint: 'Для замен «Оружие: …» Боевых искусств; первая строка — простое рукопашное.',
        },
        // Только для замен свойств оружия (`weapon.*`): каждое оружие листа
        // сверяется со списком видов само
        {
          value: SHILLELAGH_WEAPON_CONDITION,
          label: 'Оружие: дубинка или боевой посох (Дубинка)',
          hint: 'Для замен «Оружие: …». Виды — ключами через запятую в кавычках.',
        },
        {
          value: UNARMED_STRIKE_WEAPON_CONDITION,
          label: 'Оружие: безоружный удар',
          hint: 'Для замен «Оружие: …»: кость, характеристика и тип урона кулака.',
        },
        {
          value: UNARMED_FIGHTING_FREE_HANDS_CONDITION,
          label:
            'Оружие: безоружный удар, в руках нет оружия и щита (Безоружный бой)',
          hint: 'Для замен «Оружие: …». Оружие в руках — надетое; считается по листу.',
        },
        {
          value: MARTIAL_ARTS_WEAPON_CONDITION,
          label:
            'Оружие: безоружный удар без доспеха и без щита (Боевые искусства)',
          hint: 'Для замен «Оружие: …». Доспех и щит считаются по листу.',
        },
      ],
      ROLL_CONDITION_HINT,
    ),

    // Считаются по самому листу, без броска: прибавка с таким условием
    // попадает в постоянные числа (КД «Обороны» видно в блоке защиты, а не
    // только в бою)
    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.armor,
      [
        ...EFFECT_ARMOR_CONDITION_OPTIONS.map((armor) => ({
          value: `${EFFECT_CARRIER_ARMOR_CONDITION_PREFIX}"${armor.value}"`,
          label: `Носитель: ${armor.label}`,
        })),
        // Лист сайта инструменты не считает: строка с этим условием в
        // постоянные числа не идёт, её проверяет окно атаки VTTG
        {
          value: POISONERS_KIT_CONDITION,
          label: 'Носитель: с набором отравителя',
          hint: 'Инструмент этого вида есть в снаряжении — «Отравить» Хитрого удара.',
        },
        // Оружие в руках лист сайта не считает: строку проверяет лист VTTG
        {
          value: NO_HELD_WEAPON_CONDITION,
          label: 'Носитель: без оружия в руках',
          hint: 'В руках — надетое оружие. Стиль «Безоружный бой»: вместе с «без щита».',
        },
        {
          value: HELD_WEAPON_CONDITION,
          label: 'Носитель: с оружием в руках',
        },
        {
          value: NO_ARMOR_NO_SHIELD_CONDITION,
          label: 'Носитель: без доспеха и без щита',
          hint:
            `Условия соединяются «${EFFECT_CONDITION_AND_SEPARATOR}» — нужны все сразу. `
            + '«Или» и отрицаний нет.',
        },
      ],
      SHEET_CONDITION_HINT,
    ),

    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.targetHp,
      [
        {
          value: 'target.hp.value === target.hp.max',
          label: 'Цель: с полными хитами (Убийца)',
        },
        {
          value: 'target.hp.value < target.hp.max',
          label: 'Цель: ранена (неполные хиты)',
        },
        {
          value: 'target.hp.value <= (target.hp.max / 2)',
          label: 'Цель: не больше половины хитов (Окровавлен)',
        },
      ],
      ROLL_CONDITION_HINT,
    ),

    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.targetMark,
      [
        {
          value: EFFECT_MARKED_BY_SELF_CONDITION,
          label: 'Цель помечена мной (Метка охотника, Сглаз)',
        },
        {
          value: EFFECT_GRAPPLED_BY_SELF_CONDITION,
          label: 'Цель схвачена мной (Борец)',
          hint: 'Состояние «Схвачен» на цели наложено носителем: захватом безоружного удара или срабатыванием.',
        },
      ],
      ROLL_CONDITION_HINT,
    ),

    // Эффект лежит на противнике, а условие — о том, кто его наложил
    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.applier,
      [
        {
          value: EFFECT_TARGET_IS_APPLIER_CONDITION,
          label: 'Цель — тот, кто наложил этот эффект («помеха атакам по вам»)',
        },
        {
          value: EFFECT_TARGET_NOT_APPLIER_CONDITION,
          label:
            'Цель — не тот, кто наложил этот эффект («помеха атакам не по вам»)',
        },
      ],
      ROLL_CONDITION_HINT,
    ),

    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.adjacentAlly,
      ADJACENT_ALLY_CONDITION_OPTIONS.map((ally) => ({
        value: ally.value,
        label: `${ADJACENT_ALLY_CONDITION_LABEL} — ${ally.label}`,
      })),
      ROLL_CONDITION_HINT,
    ),

    // Входящая атака: КД, «Атаки по носителю» и условие броска эффекта
    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.defense,
      [
        {
          value: 'incoming.attackType === "melee"',
          label: 'Защита: от рукопашных атак',
        },
        {
          value: 'incoming.attackType === "ranged"',
          label: 'Защита: от дальнобойных атак',
        },
        {
          value: 'incoming.attackType === "spell"',
          label: 'Защита: от атак заклинаниями',
        },
        {
          value: EFFECT_ATTACKER_IS_APPLIER_CONDITION,
          label: 'Защита: атакует тот, кто наложил этот эффект',
        },
        {
          value: EFFECT_ATTACKER_NOT_APPLIER_CONDITION,
          label:
            'Защита: атакует не тот, кто наложил этот эффект («все, кроме вас»)',
        },
        ...EFFECT_CREATURE_CATEGORY_OPTIONS.map((creatureType) => ({
          value: `${EFFECT_INCOMING_ATTACKER_TYPE_CONDITION_PREFIX}"${creatureType.value}"`,
          label: `Защита: атакующий — ${creatureType.label}`,
        })),
      ],
      'Для КД и «Атак по носителю»: проверяется, когда атакуют носителя.',
    ),

    // Образцы: школу и типы урона автор вписывает свои, список — через запятую
    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.saveSource,
      [
        {
          value: `${EFFECT_SAVE_SPELL_SCHOOL_CONDITION_PREFIX}"divination"`,
          label:
            'Спасбросок: от заклинания школы… (ключ школы; список через запятую)',
        },
        {
          value: `${EFFECT_SAVE_DAMAGE_TYPE_CONDITION_PREFIX}"fire, radiant"`,
          label:
            'Спасбросок: от источника с уроном типа… (ключи типов через запятую)',
        },
      ],
      ROLL_CONDITION_HINT,
    ),

    // Вид персонажа или подтип статблока — свободным названием, список через
    // запятую. Образцы: название автор вписывает своё
    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.carrierSpecies,
      [
        {
          value: `${EFFECT_CARRIER_SPECIES_CONDITION_PREFIX}"эльф"`,
          label:
            'Носитель: вида… (впишите вид или подтип; список через запятую)',
        },
        {
          value: `${EFFECT_CARRIER_SPECIES_NOT_CONDITION_PREFIX}"дварф, дуэргар"`,
          label: 'Носитель: не вида… («Пояс дварфов»: не дварф и не дуэргар)',
        },
      ],
      SHEET_CONDITION_HINT,
    ),

    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.carrierType,
      buildCreatureTypeConditions(
        EFFECT_CARRIER_TYPE_CONDITION_PREFIX,
        'Носитель',
      ),
      SHEET_CONDITION_HINT,
    ),
    ...assignLibrarySection(
      EFFECT_CONDITION_SECTIONS.targetType,
      buildCreatureTypeConditions(EFFECT_TARGET_TYPE_CONDITION_PREFIX, 'Цель'),
      ROLL_CONDITION_HINT,
    ),
  ];

/** Виды защит от урона: приставка ключа флага и подпись. */
export const EFFECT_DAMAGE_DEFENSE_KINDS: Array<Option<string>> = [
  { value: 'resistance', label: 'Сопротивление' },
  { value: 'immunity', label: 'Иммунитет' },
  { value: 'vulnerability', label: 'Уязвимость' },
];

/**
 * Собирает подписи флагов по всем характеристикам: помеха на спасброски и
 * проверки задаётся отдельно для каждой из шести.
 *
 * @param keyPrefix приставка ключа флага.
 * @param labelPrefix приставка подписи флага.
 * @returns пары «ключ флага → подпись».
 */
function buildAbilityFlagLabels(
  keyPrefix: string,
  labelPrefix: string,
): Array<[string, string]> {
  return EFFECT_ABILITY_OPTIONS.map((ability) => [
    `${keyPrefix}${ability.value}`,
    `${labelPrefix}: ${ability.label}`,
  ]);
}

/**
 * Собирает подписи флагов спасброска против состояния: преимущество и помеха
 * задаются отдельно для каждого состояния, против которого бывает спасбросок.
 *
 * Семейством, а не перечислением: так написана половина видов справочника
 * («преимущество на спасброски, чтобы избежать состояния Отравлен»), и держать
 * их списком значило бы дописывать его при каждом новом виде.
 *
 * @param keyPrefix приставка ключа флага.
 * @param labelPrefix приставка подписи флага.
 * @returns пары «ключ флага → подпись».
 */
function buildSaveVsConditionFlagLabels(
  keyPrefix: string,
  labelPrefix: string,
): Array<[string, string]> {
  return EFFECT_SAVE_CONDITION_OPTIONS.map((condition) => [
    `${keyPrefix}${condition.value.charAt(0).toUpperCase()}${condition.value.slice(1)}`,
    `${labelPrefix}: ${condition.label}`,
  ]);
}

/**
 * Собирает подписи понавыковых флагов: преимущество и помеха задаются отдельно
 * для каждого из восемнадцати навыков.
 *
 * @param keySuffix окончание ключа флага (`.advantage` либо `.disadvantage`).
 * @param labelPrefix приставка подписи флага.
 * @returns пары «ключ флага → подпись».
 */
function buildSkillFlagLabels(
  keySuffix: string,
  labelPrefix: string,
): Array<[string, string]> {
  return EFFECT_SKILL_OPTIONS.map((skill): [string, string] => [
    `skill.${skill.value}${keySuffix}`,
    `${labelPrefix}: ${skill.label}`,
  ]);
}

/**
 * Собирает подписи флагов «Увёртливость»: успешный спасбросок «половина урона»
 * отменяет урон целиком — по одному флагу на характеристику.
 *
 * @returns пары «ключ флага → подпись».
 */
function buildSaveEvasionFlagLabels(): Array<[string, string]> {
  return EFFECT_ABILITY_OPTIONS.map((ability): [string, string] => [
    `save.evasion.${ability.value}`,
    `Увёртливость: спасбросок ${EFFECT_ABILITY_GENITIVE_LABELS[ability.value]}`,
  ]);
}

/**
 * Собирает подписи флагов «свой урон игнорирует сопротивление» — по одному на
 * тип урона.
 *
 * @returns пары «ключ флага → подпись».
 */
function buildDamageIgnoreResistanceFlagLabels(): Array<[string, string]> {
  return EFFECT_DAMAGE_TYPE_OPTIONS.map((damageType): [string, string] => [
    `damage.ignoreResistance.${damageType.value}`,
    `Свой урон (${damageType.label}) игнорирует сопротивление`,
  ]);
}

/**
 * Собирает подписи флагов «нельзя накладывать заклинания школы» — по одному
 * на школу магии.
 *
 * @returns пары «ключ флага → подпись».
 */
function buildSpellSchoolBlockFlagLabels(): Array<[string, string]> {
  return EFFECT_SPELL_SCHOOL_OPTIONS.map((school): [string, string] => [
    `spellcasting.noSchool.${school.value}`,
    `Не может накладывать заклинания школы «${school.label}»`,
  ]);
}

/**
 * Подписи флагов защит от урона: три вида защиты на каждый тип урона.
 *
 * @returns пары «ключ флага → подпись».
 */
function buildDamageDefenseFlagLabels(): Array<[string, string]> {
  return EFFECT_DAMAGE_DEFENSE_KINDS.flatMap((kind) =>
    EFFECT_DAMAGE_TYPE_OPTIONS.map((damageType): [string, string] => [
      `${kind.value}.${damageType.value}`,
      `${kind.label}: ${damageType.label}`,
    ]),
  );
}

/**
 * Локализованные названия флагов эффектов — зеркало `EFFECT_FLAG_LABELS` VTTG.
 * Единственный источник и для библиотеки флагов, и для меню «Готовые»: второй
 * список рано или поздно разошёлся бы с первым.
 */
export const EFFECT_FLAG_LABELS: Record<string, string> = Object.fromEntries([
  // Свои атаки
  ['attack.advantage', 'Преимущество на все атаки'],
  ['attack.disadvantage', 'Помеха на все атаки'],
  ['attack.melee.advantage', 'Преимущество на рукопашные атаки'],
  ['attack.melee.disadvantage', 'Помеха на рукопашные атаки'],
  ['attack.ranged.advantage', 'Преимущество на дальнобойные атаки'],
  ['attack.ranged.disadvantage', 'Помеха на дальнобойные атаки'],
  ['attack.spell.advantage', 'Преимущество на атаки заклинаниями'],
  ['attack.spell.disadvantage', 'Помеха на атаки заклинаниями'],

  // Атаки по носителю
  ['attacksAgainst.advantage', 'Преимущество атак по этому существу'],
  ['attacksAgainst.disadvantage', 'Помеха атак по этому существу'],
  [
    'attacksAgainst.melee.advantage',
    'Преимущество рукопашных атак по этому существу',
  ],
  [
    'attacksAgainst.melee.disadvantage',
    'Помеха рукопашных атак по этому существу',
  ],
  [
    'attacksAgainst.ranged.advantage',
    'Преимущество дальнобойных атак по этому существу',
  ],
  [
    'attacksAgainst.ranged.disadvantage',
    'Помеха дальнобойных атак по этому существу',
  ],
  [
    'attacksAgainst.spell.advantage',
    'Преимущество атак заклинаниями по этому существу',
  ],
  [
    'attacksAgainst.spell.disadvantage',
    'Помеха атак заклинаниями по этому существу',
  ],

  // Укрытие цели: полное укрытие не игнорирует никто
  [
    'cover.ignore.rangedAttack',
    'Дальнобойные атаки игнорируют укрытие наполовину и на три четверти',
  ],
  [
    'cover.ignore.spellAttack',
    'Атаки заклинаниями игнорируют укрытие наполовину и на три четверти',
  ],
  [
    'cover.ignore.spellSave',
    'Спасброски от своих заклинаний: цель не получает прибавку за укрытие',
  ],

  // Проверки характеристик
  ['abilityCheck.advantage', 'Преимущество на ВСЕ проверки характеристик'],
  ['abilityCheck.disadvantage', 'Помеха на ВСЕ проверки характеристик'],
  ...buildAbilityFlagLabels(
    'abilityCheck.advantage.',
    'Преимущество на проверки',
  ),
  ...buildAbilityFlagLabels('abilityCheck.disadvantage.', 'Помеха на проверки'),

  // Навыки
  ...buildSkillFlagLabels('.advantage', 'Преимущество на проверки'),
  ...buildSkillFlagLabels('.disadvantage', 'Помеха на проверки'),

  // Спасброски
  ['save.advantage', 'Преимущество на ВСЕ спасброски'],
  ['save.disadvantage', 'Помеха на ВСЕ спасброски'],
  [
    'save.advantage.vsMagic',
    'Преимущество на спасброски против заклинаний и магических эффектов',
  ],
  [
    'save.disadvantage.vsMagic',
    'Помеха на спасброски против заклинаний и магических эффектов',
  ],
  ['save.advantage.vsSpell', 'Преимущество на спасброски против заклинаний'],
  ['save.disadvantage.vsSpell', 'Помеха на спасброски против заклинаний'],
  ['save.advantage.death', 'Преимущество на спасброски от смерти'],
  ['save.disadvantage.death', 'Помеха на спасброски от смерти'],
  [
    'save.negateOnSuccess.vsMagic',
    'Успешный спасбросок против магии «половина урона» — урона нет',
  ],
  ['save.advantage.vsConcentration', 'Преимущество на спасброски концентрации'],
  ['save.disadvantage.vsConcentration', 'Помеха на спасброски концентрации'],
  ...buildAbilityFlagLabels('save.advantage.', 'Преимущество на спасброски'),
  ...buildAbilityFlagLabels('save.disadvantage.', 'Помеха на спасброски'),
  ...buildAbilityFlagLabels('save.autoFail.', 'Автопровал спасбросков'),

  // Спасброски против состояний
  ...buildSaveVsConditionFlagLabels(
    'save.advantage.vs',
    'Преимущество на спасброски против состояния',
  ),
  ...buildSaveVsConditionFlagLabels(
    'save.disadvantage.vs',
    'Помеха на спасброски против состояния',
  ),

  // Увёртливость
  ...buildSaveEvasionFlagLabels(),

  // Прочее
  ['speed.zero', 'Скорость равна нулю'],
  [
    'terrain.ignoreDifficult',
    'Игнорирует труднопроходимую местность (клетки зон стоят как обычные)',
  ],
  [
    'terrain.impassable',
    'Зона — провал: пешком не пройти, только перепрыгнуть (яма, пропасть, ручей)',
  ],
  [
    'mark.bySource',
    'Метка наложившего: его условие «цель помечена мной» (Метка охотника, Сглаз)',
  ],
  ['incapacitated', 'Недееспособный (нет действий и реакций)'],

  // Ограничения действий
  ['actions.noReaction', 'Не может совершать реакции'],
  ['actions.noBonusAction', 'Не может совершать бонусные действия'],
  [
    'actions.oneActionOrBonus',
    'За ход — действие или бонусное действие, не оба (Замедление)',
  ],
  [
    'actions.oneOfMoveActionBonus',
    'За ход — одно из трёх: перемещение, действие или бонусное действие',
  ],
  [
    'actions.oneAttackPerAction',
    'Действием «Атака» — только одна атака за ход',
  ],
  [
    'actions.noOpportunityAttack',
    'Не может совершать провоцированные атаки (остальные реакции доступны)',
  ],
  [
    'hide.bonusAction',
    'Засада бонусным действием (Хитрое действие, Проворный побег)',
  ],
  [
    'unarmed.bonusAction',
    'Безоружный удар бонусным действием в свой ход (Боевые искусства)',
  ],
  [
    'offHand.abilityDamage',
    'Модификатор характеристики идёт в урон оружия во второй руке (Сражение двумя оружиями)',
  ],
  ['spellcasting.blocked', 'Не может накладывать заклинания'],
  [
    'spellcasting.noVerbal',
    'Не может накладывать заклинания с вербальным компонентом',
  ],
  [
    'spellcasting.noMagicAction',
    'Не может совершать действие «Магия» (заклинания действием)',
  ],
  ...buildSpellSchoolBlockFlagLabels(),
  [
    'concentration.blocked',
    'Не может концентрироваться (текущая концентрация прерывается)',
  ],
  ['initiative.advantage', 'Преимущество на бросок инициативы'],
  ['initiative.disadvantage', 'Помеха на бросок инициативы'],
  [
    'vision.blinded',
    'Ослеплённый (ничего не видит, автопровал проверок зрения)',
  ],
  ['vision.invisible', 'Невидимый (скрыт от глаз, преимущество на атаки)'],
  [
    'vision.seeInvisible',
    'Видит невидимых (невидимость и засада не дают против него преимуществ)',
  ],
  ['defense.critImmunity', 'Защита: иммунитет к критическим попаданиям'],
  [
    'defense.suppressAll',
    'Защиты от урона не действуют (сопротивления и иммунитеты сняты)',
  ],
  [
    'defense.suppressResistances',
    'Сопротивления урону не действуют (иммунитеты остаются)',
  ],
  [
    'damage.concentrationDisadvantage',
    'Урон носителя: спасбросок концентрации цели с помехой',
  ],
  ['hitPoints.maxReductionBlocked', 'Максимум хитов нельзя уменьшать'],
  ['attacksAgainst.forceCritical', 'Попадание по этому существу — крит'],
  ['movement.teleportBlocked', 'Не может телепортироваться'],
  [
    'movement.levitate',
    'Левитация: держится в воздухе, движется только вверх и вниз (до 20 фт)',
  ],
  ['movement.hover', 'Парит: сбитый с ног или без Скорости, не падает'],
  ['fall.featherFall', 'Падение пёрышком: падение без урона и на ноги'],
  ['scene.offScene', 'Убран со сцены: фишки нет, пока эффект действует'],
  ['rest.noBenefit.short', 'Короткий отдых не приносит пользы'],
  ['rest.noBenefit.long', 'Продолжительный отдых не приносит пользы'],

  // Кости хитов: читают и короткий отдых, и цена ресурсом
  ['hitDice.maximize', 'Кости хитов: максимум вместо броска'],
  ['hitDice.lowAsThree', 'Кости хитов: выпавшие 1 и 2 считаются как 3'],
  [
    'hitDice.firstFree',
    'Кости хитов: первая после продолжительного отдыха не тратится',
  ],

  // «Вырваться»
  ['escape.advantage', 'Преимущество на проверки, чтобы вырваться'],
  ['escape.disadvantage', 'Помеха на проверки, чтобы вырваться'],
  [
    'escape.advantage.grappled',
    'Преимущество на проверки, чтобы вырваться из захвата (Схваченный)',
  ],
  [
    'escape.disadvantage.grappled',
    'Помеха на проверки, чтобы вырваться из захвата (Схваченный)',
  ],
  [
    'grapple.escapeDisadvantage',
    'Из захвата носителя вырываются с помехой (Схваченный, наложенный им)',
  ],

  // Лечение
  ['healing.blocked', 'Не может восстанавливать хиты'],
  ['healing.tempBlocked', 'Не может получать временные хиты'],

  // Свой урон против сопротивлений
  ...buildDamageIgnoreResistanceFlagLabels(),

  // Защиты от урона
  ...buildDamageDefenseFlagLabels(),
]);

/**
 * Ключи флагов спасброска против состояния — по ним меню отделяет их от прочих
 * спасбросков: приставка `save.` у них общая, а список из тридцати позиций в
 * одном разделе с остальными не читается.
 */
export const SAVE_VS_CONDITION_FLAG_KEYS: ReadonlySet<string> = new Set(
  [
    ...buildSaveVsConditionFlagLabels('save.advantage.vs', ''),
    ...buildSaveVsConditionFlagLabels('save.disadvantage.vs', ''),
  ].map(([key]) => key),
);

/**
 * Ключ флага спасброска против состояния.
 *
 * Собирается здесь, а не у потребителя: строка обязана совпадать с ключом из
 * библиотеки флагов, и второе место сборки разошлось бы с ней на первом же
 * состоянии. Зеркало `buildSaveVsConditionFlag` системы VTTG.
 *
 * @param mode вид флага.
 * @param condition ключ состояния (`poisoned`).
 * @returns ключ флага.
 */
export function buildSaveVsConditionFlag(
  mode: 'advantage' | 'disadvantage',
  condition: string,
): string {
  return `save.${mode}.vs${condition.charAt(0).toUpperCase()}${condition.slice(1)}`;
}

/** Готовый шаблон стандартного состояния D&D 5e для быстрого заполнения. */
export interface EffectConditionTemplate {
  key: EffectConditionKey;
  name: string;
  icon: string;
  description: string;
  flags: string[];
  changes: EffectChange[];
  conditionImmunities?: EffectConditionKey[];
  /** Снятие после броска атаки: «В засаде» кончается своей атакой. */
  consumeOn?: EffectAttackTrigger;
  /**
   * Срабатывания, которые состояние несёт само: «В засаде» снимается
   * заклинанием с вербальным компонентом, «Застигнутый врасплох» — в начале
   * своего хода.
   */
  triggers?: readonly EffectTrigger[];
}

/**
 * «В засаде» кончается и заклинанием с вербальным компонентом: срабатывание на
 * касте снимает само состояние.
 */
const HIDDEN_TRIGGERS: readonly EffectTrigger[] = [
  {
    id: 'hidden.verbalSpell',
    event: 'spellCast',
    condition: 'spell.verbal === true',
    actions: [{ type: 'removeSelf' }],
  },
];

/**
 * «Застигнутый врасплох» нужен только броску инициативы: к первому ходу
 * существа инициатива уже брошена, и состояние снимается само.
 */
const SURPRISED_TRIGGERS: readonly EffectTrigger[] = [
  {
    id: 'surprised.firstTurn',
    event: 'turnStart',
    actions: [{ type: 'removeSelf' }],
  },
];

/**
 * Следствия Недееспособности (PHB 2024): само состояние плюс помеха на
 * инициативу. Состояния, включающие Недееспособность, наследуют их целиком.
 */
const INCAPACITATED_FLAGS: string[] = [
  'incapacitated',
  'initiative.disadvantage',
];

/**
 * Следствия беспомощности (PHB 2024): автопровал спасбросков Силы и Ловкости и
 * преимущество атак по существу.
 */
const HELPLESS_FLAGS: string[] = [
  'save.autoFail.strength',
  'save.autoFail.dexterity',
  'attacksAgainst.advantage',
];

/**
 * Поправки атак по лежащему (PHB 2024): вплотную — преимущество, издали —
 * помеха. Дистанцию движок в этом месте не знает, поэтому правило приближено по
 * виду атаки.
 */
const PRONE_ATTACKED_FLAGS: string[] = [
  'attacksAgainst.melee.advantage',
  'attacksAgainst.ranged.disadvantage',
];

/** Сопротивление всему урону — по флагу на каждый тип урона. */
const ALL_DAMAGE_RESISTANCE_FLAGS: string[] = EFFECT_DAMAGE_TYPE_OPTIONS.map(
  (damageType) => `resistance.${damageType.value}`,
);

/**
 * Шаблоны Active Effects для состояний D&D 5e (PHB 2024) — зеркало
 * `CONDITION_EFFECT_TEMPLATES` + `CONDITIONS` из VTTG. Истощение исключено:
 * его модификаторы зависят от степени и собираются в VTTG динамически.
 */
export const EFFECT_CONDITION_TEMPLATES: EffectConditionTemplate[] = [
  {
    key: 'blinded',
    name: 'Ослеплённый',
    icon: 'tabler:eye-off',
    description:
      'Автоматический провал проверок, требующих зрение. Броски атаки против вас с преимуществом, ваши — с помехой.',
    flags: [
      'attack.disadvantage',
      'attacksAgainst.advantage',
      'vision.blinded',
    ],
    changes: [],
  },
  {
    key: 'bloodied',
    name: 'Окровавленный',
    icon: 'tabler:droplet',
    description:
      'Хитов не больше половины максимума. Само по себе ничего не меняет — на него ссылаются умения и урон существ («или 2к8 + 2, если рой окровавлен»). Урон считает существо окровавленным и по хитам, без значка.',
    flags: [],
    changes: [],
  },
  {
    key: 'charmed',
    name: 'Очарованный',
    icon: 'tabler:heart',
    description:
      'Нельзя атаковать или вредить очаровавшему. Очаровавший имеет преимущество на социальные проверки против вас.',
    flags: [],
    changes: [],
  },
  {
    key: 'deafened',
    name: 'Оглохший',
    icon: 'tabler:ear-off',
    description:
      'Не можете слышать. Автоматический провал проверок, требующих слух.',
    flags: [],
    changes: [],
  },
  {
    key: 'frightened',
    name: 'Испуганный',
    icon: 'tabler:mood-sad',
    description:
      'Помеха на проверки характеристик и броски атаки, пока источник страха в зоне видимости. Нельзя добровольно приблизиться к источнику.',
    flags: ['attack.disadvantage', 'abilityCheck.disadvantage'],
    changes: [],
  },
  {
    key: 'grappled',
    name: 'Схваченный',
    icon: 'tabler:hand-stop',
    description:
      'Скорость равна 0. Помеха на броски атаки по любой цели, кроме схватившего. Схвативший может тащить существо за собой.',
    flags: ['speed.zero'],
    changes: [],
  },
  // Как «Невидимый», но без `vision.invisible`: VTTG прячет от игроков фишку
  // с этим флагом, а спрятавшегося союзники видят
  {
    key: 'hidden',
    name: 'В засаде',
    icon: 'tabler:spy',
    description:
      'Итог действия «Засада»: преимущество на инициативу, ваши атаки — с преимуществом, атаки против вас — с помехой. Кончается, когда вы атакуете, накладываете заклинание с вербальным компонентом, издаёте звук громче шёпота или враг находит вас проверкой Мудрости (Внимательность) против Сл поиска.',
    flags: [
      'attack.advantage',
      'attacksAgainst.disadvantage',
      'initiative.advantage',
    ],
    changes: [],
    consumeOn: 'carrierAttack',
    triggers: HIDDEN_TRIGGERS,
  },
  {
    key: 'incapacitated',
    name: 'Недееспособный',
    icon: 'tabler:ban',
    description:
      'Нет действий, бонусных действий и реакций. Нет концентрации. Нельзя говорить. Помеха на инициативу.',
    flags: [...INCAPACITATED_FLAGS],
    changes: [],
  },
  {
    key: 'invisible',
    name: 'Невидимый',
    icon: 'tabler:eye-closed',
    description:
      'Преимущество на инициативу. Атаки против вас с помехой, ваши — с преимуществом. Не подвержены эффектам, требующим видимость цели.',
    flags: [
      'attack.advantage',
      'attacksAgainst.disadvantage',
      'initiative.advantage',
      'vision.invisible',
    ],
    changes: [],
  },
  {
    key: 'paralyzed',
    name: 'Парализованный',
    icon: 'tabler:user-minus',
    description:
      'Недееспособен. Скорость 0. Автопровал спасбросков СИЛ и ЛОВ. Атаки по вам с преимуществом. Крит в пределах 5 фт.',
    flags: [...INCAPACITATED_FLAGS, 'speed.zero', ...HELPLESS_FLAGS],
    changes: [],
  },
  {
    key: 'petrified',
    name: 'Окаменевший',
    icon: 'tabler:diamond',
    description:
      'Превращение в камень. Недееспособен. Скорость 0. Автопровал спасбросков СИЛ и ЛОВ. Атаки с преимуществом. Сопротивление всему урону. Иммунитет к яду.',
    flags: [
      ...INCAPACITATED_FLAGS,
      'speed.zero',
      ...HELPLESS_FLAGS,
      ...ALL_DAMAGE_RESISTANCE_FLAGS,
    ],
    changes: [],
    // Иммунитет к Отравлению — само состояние; урон ядом лишь ослаблен выше.
    conditionImmunities: ['poisoned'],
  },
  {
    key: 'poisoned',
    name: 'Отравленный',
    icon: 'tabler:droplet',
    description: 'Помеха на броски атаки и проверки характеристик.',
    flags: ['attack.disadvantage', 'abilityCheck.disadvantage'],
    changes: [],
  },
  {
    key: 'prone',
    name: 'Лежащий ничком',
    icon: 'tabler:download',
    description:
      'Передвижение только ползком или подъём (½ скорости). Помеха на ваши атаки. Преимущество атак в пределах 5 фт, иначе помеха.',
    flags: ['attack.disadvantage', ...PRONE_ATTACKED_FLAGS],
    changes: [],
  },
  {
    key: 'restrained',
    name: 'Опутанный',
    icon: 'tabler:link',
    description:
      'Скорость 0, не может быть увеличена. Атаки по вам с преимуществом, ваши — с помехой. Помеха на спасброски Ловкости.',
    flags: [
      'speed.zero',
      'attack.disadvantage',
      'attacksAgainst.advantage',
      'save.disadvantage.dexterity',
    ],
    changes: [],
  },
  {
    key: 'stunned',
    name: 'Ошеломлённый',
    icon: 'tabler:bolt',
    description:
      'Недееспособен. Автопровал спасбросков СИЛ и ЛОВ. Атаки по вам с преимуществом.',
    // Скорость НЕ обнуляется: у Ошеломлённого 2024 нет пункта «не может
    // двигаться» — в отличие от Парализованного и Без сознания.
    flags: [...INCAPACITATED_FLAGS, ...HELPLESS_FLAGS],
    changes: [],
  },
  {
    key: 'surprised',
    name: 'Застигнутый врасплох',
    icon: 'tabler:mood-surprised',
    description:
      'Начало боя для вас — неожиданность: помеха на бросок инициативы. Снимается в начале вашего первого хода.',
    flags: ['initiative.disadvantage'],
    changes: [],
    triggers: SURPRISED_TRIGGERS,
  },
  {
    key: 'unconscious',
    name: 'Бессознательный',
    icon: 'tabler:zzz',
    description:
      'Недееспособен + лежащий ничком. Скорость 0. Автопровал СИЛ и ЛОВ. Атаки с преимуществом. Крит в пределах 5 фт. Не осознаёте окружение.',
    flags: [
      ...INCAPACITATED_FLAGS,
      'speed.zero',
      ...HELPLESS_FLAGS,
      'attack.disadvantage',
      ...PRONE_ATTACKED_FLAGS,
    ],
    changes: [],
  },
];

/**
 * Русские названия состояний по ключу — из шаблонов состояний, как `nameRu`
 * системы. У Истощения шаблона нет — его название берётся отдельно.
 */
export const EFFECT_CONDITION_NAMES: Partial<
  Record<EffectConditionKey, string>
> = {
  exhaustion: 'Истощённый',
  ...Object.fromEntries(
    EFFECT_CONDITION_TEMPLATES.map((template) => [template.key, template.name]),
  ),
};

/** Ключи стандартных состояний — для проверки строки из данных. */
const EFFECT_CONDITION_KEYS: ReadonlySet<string> = new Set(
  EFFECT_CONDITION_OPTIONS.map((condition) => condition.value),
);

/**
 * Проверяет, что строка — ключ стандартного состояния D&D 5e, а не состояние,
 * заведённое в мире VTTG.
 *
 * @param conditionKey строка из данных.
 * @returns `true` для ключа стандартного состояния.
 */
export function isEffectConditionKey(
  conditionKey: string,
): conditionKey is EffectConditionKey {
  return EFFECT_CONDITION_KEYS.has(conditionKey);
}

/**
 * Общие части фраз описания, сводки и срабатываний: у всех трёх одни и те же
 * слова, и расходиться им нельзя.
 */
export const EFFECT_PHRASE_PARTS = {
  savePrefix: 'спасбросок ',
  sharedSave: ', общий с другими эффектами',
  failByPrefix: 'только при провале на ',
  failBySuffix: ' или больше, ',
  nothing: 'ничего',
  halfDamage: 'половина урона',
  immunitiesPrefix: 'иммунитет к состояниям: ',
  feetSuffix: ' фт',
  listJoiner: ', ',
  andJoiner: ' и ',
  orJoiner: ' или ',
  notPrefix: 'не ',
  clauseJoiner: '; ',
  saveDcPrefix: 'Сл ',
  /** Между подписью ключа и значением, которое режима не читает. */
  modelessValueJoiner: ': ',
} as const;

/** Фразы света эффекта: «излучает яркий свет 20 фт и тусклый ещё 20 фт». */
export const EFFECT_LIGHT_PHRASES = {
  prefix: 'излучает ',
  bright: (feet: number) =>
    `яркий свет ${feet}${EFFECT_PHRASE_PARTS.feetSuffix}`,
  dim: (feet: number) => `тусклый ${feet}${EFFECT_PHRASE_PARTS.feetSuffix}`,
  dimBeyond: (feet: number) =>
    `тусклый ещё ${feet}${EFFECT_PHRASE_PARTS.feetSuffix}`,
} as const;

/** Фразы «провала в успех». */
export const EFFECT_SAVE_OVERRIDE_PHRASES = {
  head: 'провал спасброска — вместо этого успех',
  counter: (counter: string) => ` за ресурс «${counter}»`,
  limit: (times: string, restLabel: string) =>
    `, ${times} до ${restLabel} отдыха`,
} as const;

/** Формы слова «раз» после числа. */
export const EFFECT_SAVE_OVERRIDE_TIMES_FORMS: [string, string, string] = [
  'раз',
  'раза',
  'раз',
];

/** Части фраз цены ресурсом — в сводке эффекта и срабатывания. */
export const EFFECT_PRICE_PHRASES = {
  slot: 'ячейка',
  pactSlot: 'ячейка договора',
  slotLevelSuffix: ' круга',
  slotFrom: ' от ',
  slotUpTo: ' до ',
  amountRange: '–',
  inspiration: 'героическое вдохновение',
  payJoiner: ' и ',
  payClausePrefix: ', цена: ',
} as const;

/** Формы слов «кость хитов» после числа. */
export const EFFECT_PRICE_HIT_DICE_FORMS: [string, string, string] = [
  'кость хитов',
  'кости хитов',
  'костей хитов',
];

/** Формы слова «заряд» после числа. */
export const EFFECT_PRICE_ITEM_USES_FORMS: [string, string, string] = [
  'заряд',
  'заряда',
  'зарядов',
];

/** Чем соединяются характеристики спасброска на выбор: «Сила или Ловкость». */
export const EFFECT_SAVE_ABILITY_CHOICE_JOINER = ' или ';

/** Фразы условия об источнике спасброска: школа заклинания и типы урона. */
export const EFFECT_SAVE_SOURCE_CONDITION_PHRASES = {
  spellSchool: 'спасбросок от заклинания школы: ',
  damageType: 'спасбросок от источника с уроном: ',
} as const;

/** Фразы условия по виду существа: «вид носителя — эльф». */
export const EFFECT_SPECIES_CONDITION_PHRASES = {
  carrier: 'вид носителя — ',
  carrierNot: 'вид носителя — не ',
  target: 'вид другой стороны — ',
  targetNot: 'вид другой стороны — не ',
} as const;

/** Подписи списка типов, взятого из выбора владельца эффекта. */
export const EFFECT_CHOICE_LIST_PHRASES = {
  included: 'тип из выбора владельца',
  excluded: 'тип не из выбора владельца',
} as const;

/** Период своего счётчика «провал в успех» — родительным падежом. */
export const EFFECT_SAVE_OVERRIDE_PERIOD_PHRASES: Record<
  SaveOverridePeriod,
  string
> = {
  shortRest: 'короткого',
  longRest: 'долгого',
};

/** Кто назван в подписи условия по типу существа. */
export const EFFECT_CREATURE_TYPE_SUBJECT_LABELS: Record<
  CreatureTypeConditionSubject,
  string
> = {
  'self.creatureType': 'Носитель',
  'target.creatureType': 'Цель',
  'incoming.attackerCreatureType': 'Защита: атакующий',
  'source.creatureType': 'Источник спасброска',
};

/** Разделитель субъекта и типов в подписи условия: «Цель — Нежить». */
export const EFFECT_CREATURE_TYPE_SUBJECT_SEPARATOR = ' — ';

/** Что даёт успешный спасбросок против урона каждый ход — в описании эффекта. */
export const EFFECT_RECURRING_DAMAGE_SAVE_SUCCESS_LABELS: Record<
  EffectSaveOutcome,
  string
> = {
  negate: 'при успехе без урона',
  half: 'при успехе урон вдвое',
};

/** Что даёт успешный спасбросок при наложении — в описании эффекта. */
export const EFFECT_APPLY_SAVE_SUCCESS_LABELS: Record<
  EffectSaveOutcome,
  string
> = {
  negate: 'при успехе эффект отменяется',
  half: EFFECT_RECURRING_DAMAGE_SAVE_SUCCESS_LABELS.half,
};

/** Подписи лечения в описании части урона: `@heal` и `@heal.temp`. */
export const EFFECT_HEAL_KIND_LABELS: Record<EffectHealKind, string> = {
  hp: 'лечения',
  temp: 'временных хитов',
};

/** Когда срабатывает эффект зоны — в сводке. */
export const EFFECT_ZONE_MOMENT_LABELS: Record<EffectAreaTrigger, string> = {
  stay: 'Пока существо в зоне',
  enter: 'При входе в зону',
  exit: 'При выходе из зоны',
};

/** Когда срабатывает эффект зоны, которую оставляет заклинание, — в сводке. */
export const EFFECT_SPELL_ZONE_MOMENT_LABELS: Record<
  EffectAreaTrigger,
  string
> = {
  stay: 'Пока существо в зоне заклинания',
  enter: 'При входе в зону заклинания',
  exit: 'При выходе из зоны заклинания',
};

/** Начало фразы сводки у эффекта ауры — по моменту срабатывания. */
export const EFFECT_AURA_MOMENT_PREFIXES: Record<EffectAreaTrigger, string> = {
  stay: 'Существам в ауре ',
  enter: 'Когда существо входит в ауру ',
  exit: 'Когда существо выходит из ауры ',
};

/** Моменты сводки, которыми подписано сразу несколько мест формы. */
const EFFECT_SHARED_MOMENT_LABELS = {
  whileActive: 'Пока эффект активен',
  onHit: 'При попадании',
} as const;

/** Когда срабатывает эффект «на носителе» — в сводке, по месту формы. */
export const EFFECT_CARRIER_MOMENT_LABELS: Record<EffectFormContext, string> = {
  ownEffects: EFFECT_SHARED_MOMENT_LABELS.whileActive,
  feature: 'Постоянно у персонажа',
  item: 'Пока предмет надет',
  weapon: 'Пока оружие экипировано',
  spell: 'После сотворения — на заклинателе',
  creatureAction: 'При использовании действия',
  creatureTrait: 'Постоянно у существа',
  zone: EFFECT_ZONE_MOMENT_LABELS.stay,
  condition: 'Пока действует состояние',
  generic: EFFECT_SHARED_MOMENT_LABELS.whileActive,
};

/** Когда срабатывает эффект «на цели» — в сводке, по месту формы. */
export const EFFECT_TARGET_MOMENT_LABELS: Record<EffectFormContext, string> = {
  ownEffects: EFFECT_SHARED_MOMENT_LABELS.onHit,
  feature: EFFECT_SHARED_MOMENT_LABELS.onHit,
  item: EFFECT_SHARED_MOMENT_LABELS.onHit,
  weapon: 'При попадании оружием',
  spell: 'Когда заклинание задело цель',
  creatureAction: 'Когда действие задело цель',
  creatureTrait: EFFECT_SHARED_MOMENT_LABELS.onHit,
  zone: EFFECT_SHARED_MOMENT_LABELS.onHit,
  condition: EFFECT_SHARED_MOMENT_LABELS.onHit,
  generic: EFFECT_SHARED_MOMENT_LABELS.onHit,
};

/** Части фраз сводки. */
export const EFFECT_SCENARIO_LABELS = {
  failurePrefix: 'Провал — ',
  failByPrefix: 'Провал на ',
  failBySuffix: ' или больше — ',
  successPrefix: 'Успех — ',
  emptyEffect: 'эффект пока ничего не делает',
  actionSaveEffectAnyway: 'Эффект ложится и при успешном спасброске.',
  actionSaveOnlyOnSuccess: ', если цель прошла спасбросок',
  more: 'и ещё',
  variantPrefix: 'Вариант ',
  variantSuffix: '. ',
  landingConditionPrefix: ', если ',
  rollConditionPrefix: ', только в бросках, где ',
  auraWhileCapable: ', пока носитель дееспособен',
  counterPrefix: ', тратит «',
  counterSuffix: '»',
  counterAmountPrefix: ' ×',
  exclusivePrefix: ', одно включение «',
  exclusiveSuffix: '»',
  dcSkillPrefix: ' (при применении — итог проверки: ',
  dcSkillSuffix: ')',
} as const;

/** Когда срабатывает эффект, который накладывается применением. */
export const EFFECT_USE_MOMENT_LABELS = {
  carrier: 'После применения — на применившем',
  target: 'При применении — на выбранной цели',
} as const;

/** Когда действует эффект, который включают переключателем. */
export const EFFECT_TOGGLE_MOMENT_LABEL = 'Пока эффект включён';

/**
 * Сколько модификаторов и флагов сводка называет поимённо, прежде чем сказать
 * «и ещё».
 */
export const EFFECT_SCENARIO_MAX_NAMED_MODIFIERS = 3;

/** Что даёт успех спасброска против урона каждый ход — во фразе срабатывания. */
export const EFFECT_TRIGGER_RECURRING_DAMAGE_SUCCESS_LABELS: Record<
  EffectSaveOutcome,
  string
> = {
  negate: 'без урона',
  half: EFFECT_PHRASE_PARTS.halfDamage,
};

/** Снятие после атаки — продолжением перечисления, по роли носителя. */
export const EFFECT_TRIGGER_CONSUME_ON_PHRASES: Record<
  EffectTriggerAttackRole,
  string
> = {
  attacker: 'снимается после своей атаки',
  target: 'снимается после атаки по носителю',
};

/** Когда срабатывает — во фразе срабатывания, по событию. */
export const EFFECT_TRIGGER_EVENT_PHRASES: Record<EffectTriggerEvent, string> =
  {
    turnStart: EFFECT_TURN_TIMING_LABELS.start,
    turnEnd: EFFECT_TURN_TIMING_LABELS.end,
    enter: 'при входе',
    exit: 'при выходе',
    applied: 'при наложении',
    attackRoll: 'при броске атаки',
    damageTaken: 'при получении урона',
    healed: 'когда носителя лечат',
    hpZero: 'когда хиты падают до 0',
    downedOther: 'когда носитель сваливает цель',
    damageDealt: 'когда носитель наносит урон',
    allyHurt: 'когда на глазах носителя ранят союзника',
    spellCast: 'когда носитель накладывает заклинание',
    conditionLost: 'когда состояние снимается',
    rest: 'после отдыха',
    activate: 'при включении',
    castEnd: 'когда заклинание заканчивается',
    moved: 'когда носитель проходит путь',
  };

/** Бросок атаки во фразе срабатывания — по роли носителя. */
export const EFFECT_TRIGGER_ATTACK_ROLE_PHRASES: Record<
  EffectTriggerAttackRole,
  string
> = {
  attacker: 'после своей атаки',
  target: 'после атаки по носителю',
};

/** Части фраз срабатывания. */
export const EFFECT_TRIGGER_PHRASE_PARTS = {
  everyTurnPrefix: 'каждый ход ',
  applierTurnSuffix: ' источника',
  damageSaveSuccess: ': успех — ',
  recurringSavePrefix: 'повторный спасбросок ',
  recurringSaveSuffix: ' снимает эффект',
  failurePrefix: 'провал — ',
  successPrefix: 'успех — ',
  conditionPrefix: ', если ',
  effect: 'эффект',
  removeSelf: 'эффект снимается',
  refreshDuration: 'срок эффекта продлевается',
  tagPrefix: 'отметка ',
  setHpPrefix: 'хиты становятся ',
  setHpMax: 'хиты восстанавливаются полностью',
  removeConditionPrefix: 'снимается состояние ',
  removeConditionFromTypes: ', наложенное существом типа: ',
  removeAllConditions: 'снимаются все состояния',
  kill: 'получатель умирает',
  revivePrefix: 'получатель возвращается к жизни с ',
  reviveFull: 'получатель возвращается к жизни с полным запасом хитов',
  dropHeld: 'получатель роняет то, что держит',
  restoreSlotPrefix: 'возвращается ячейка круга ',
  restoreCounterPrefix: 'возвращается ресурс ',
  restoreAmountPrefix: ' ×',
  restoreSetPrefix: ' становится ',
  restoreDefaultAmount: '1',
  dispelPrefix: 'рассеиваются заклинания до круга ',
  grantInspiration: 'получатель получает вдохновение',
  moveUpToPrefix: 'до ',
  moveSuffix: ' фт',
  endRecipientCast: 'каст получателя заканчивается',
  notifyPrefix: 'сообщение ',
  nextStage: 'эффект переходит на следующую ступень',
  endCast: 'каст заканчивается',
  damageVariable: 'урон',
  pathStepPrefix: 'за каждые ',
  pathStepSuffix: ' фт пути',
  recipientOther: ', на другую сторону',
  recipientApplier: ', на наложившего',
  endsOnExitSuffix: ' до выхода из зоны',
  recipientChoicePrefix: ', на ',
  recipientChoiceTargetPrefix: ' из ',
  recipientChoiceSuffix: ' фт вокруг по выбору',
  recipientChoiceChooser: ' наложившего',
  recipientChoiceOptional: ' (можно отказаться)',
  recipientChoiceConditionPrefix: ', только ',
  nestedTriggerPrefix: ', у состояния ',
  recipientAreaPrefix: ', на ',
  recipientAreaSuffix: ' фт вокруг',
  limitPrefix: ', не чаще ',
  limitOnce: 'одного раза',
  limitTimes: ' раз',
  limitPeriodPrefix: ' за ',
  stackSuffix: ' +1',
  maxHpPrefix: 'максимум хитов −',
  saveModeAdvantage: ' с преимуществом',
  saveModeDisadvantage: ' с помехой',
  variantsPrefix: 'на выбор: ',
  variantLabelJoiner: ' — ',
} as const;

/** Кого задевает «всем в радиусе» — в фразе. */
export const EFFECT_TRIGGER_AREA_TARGET_PHRASES: Record<
  EffectTriggerAreaTarget,
  string
> = {
  all: 'всех',
  allies: 'союзников',
  enemies: 'врагов',
  allWithSelf: 'всех и себя',
  alliesWithSelf: 'союзников и себя',
};

/** Как двигает действие «Переместить» — в фразе. */
export const EFFECT_TRIGGER_MOVE_KIND_PHRASES: Record<
  EffectTriggerMoveKind,
  string
> = {
  push: 'отталкивает на ',
  pull: 'притягивает на ',
  teleport: 'переносит на ',
  bring: 'переносит вплотную к опоре',
  choose: 'отталкивает или притягивает (на выбор применившего) на ',
};

/** Как сдвигается зона — в фразе. */
export const EFFECT_TRIGGER_AREA_SHIFT_PHRASES: Record<
  EffectTriggerAreaShiftKind,
  string
> = {
  away: 'сдвигает зону от получателя на ',
  toward: 'сдвигает зону к получателю на ',
  follow: 'зона идёт за носителем',
  point: 'переносит зону в выбранную точку, до ',
};

/** Что делает действие с временными хитами — в фразе. */
export const EFFECT_TRIGGER_TEMP_HP_PHRASES: Record<EffectTempHpMode, string> =
  {
    set: 'временные хиты ',
    add: 'временные хиты +',
    spend: 'временные хиты −',
  };

/**
 * Виды атаки в фразе условия. Форма показывает их же с заглавной буквы —
 * таблица одна.
 */
export const TRIGGER_ATTACK_KIND_PHRASES: Record<TriggerAttackKind, string> = {
  melee: 'рукопашная',
  ranged: 'дальнобойная',
  weapon: 'оружием',
  spell: 'заклинанием',
  unarmed: 'безоружная',
};

/** Отдых срабатывания «после отдыха» — в фразе. */
export const EFFECT_TRIGGER_REST_EVENT_PHRASES: Record<
  EffectTriggerRestType,
  string
> = {
  long: 'после долгого отдыха',
  short: 'после короткого отдыха',
  any: 'после любого отдыха',
};

/** До какого отдыха держится уменьшение максимума хитов — в фразе. */
export const EFFECT_TRIGGER_REST_UNTIL_PHRASES: Record<
  EffectTriggerRestType,
  string
> = {
  long: ' до долгого отдыха',
  short: ' до короткого отдыха',
  any: ' до отдыха',
};

/**
 * Фразы частей условия срабатывания. Аргумент — подпись значения части: типа
 * урона, типа существа или ключ отметки; у частей без значения он не нужен.
 */
export const EFFECT_TRIGGER_CONDITION_PHRASES: Record<
  TriggerConditionKind,
  (valueLabel: string, amount: number) => string
> = {
  damageType: (damageTypeLabel) => `урон ${damageTypeLabel}`,
  damageTypeNot: (damageTypeLabel) => `урон не ${damageTypeLabel}`,
  damageCritical: () => 'критическое попадание',
  damageNotCritical: () => 'не критическое попадание',
  selfBloodied: () => 'у носителя не больше половины хитов',
  selfWounded: () => 'носитель ранен',
  selfCreatureType: (creatureTypeLabel) => `носитель — ${creatureTypeLabel}`,
  selfCreatureTypeNot: (creatureTypeLabel) => `носитель — ${creatureTypeLabel}`,
  selfTag: (tag) => `на носителе отметка «${tag}»`,
  selfTagNot: (tag) => `на носителе нет отметки «${tag}»`,
  rollAdvantage: () => 'атака с преимуществом',
  rollDisadvantage: () => 'атака с помехой',
  otherCreatureType: (creatureTypeLabel) =>
    `другая сторона — ${creatureTypeLabel}`,
  otherCreatureTypeNot: (creatureTypeLabel) =>
    `другая сторона — ${creatureTypeLabel}`,
  otherMarkedBySelf: () => 'другая сторона помечена носителем',
  otherGrappledBySelf: () => 'другая сторона схвачена носителем',
  selfHpAtMost: (hitPoints) => `у носителя не больше ${hitPoints} хитов`,
  selfHpAtLeast: (hitPoints) => `у носителя не меньше ${hitPoints} хитов`,
  selfHpMaxAtMost: (hitPoints) =>
    `максимум хитов носителя не больше ${hitPoints}`,
  selfSizeAtMost: (sizeLabel) => `носитель размером не больше «${sizeLabel}»`,
  selfSizeAtLeast: (sizeLabel) => `носитель размером не меньше «${sizeLabel}»`,
  selfCondition: (conditionLabel) => `носитель в состоянии «${conditionLabel}»`,
  selfConditionNot: (conditionLabel) =>
    `носитель не в состоянии «${conditionLabel}»`,
  selfTagCountAtLeast: (tag, amount) =>
    `отметок «${tag}» на носителе не меньше ${amount}`,
  selfTagFromSource: (tag) => `на носителе отметка «${tag}» от наложившего`,
  selfTagFromSourceNot: (tag) =>
    `на носителе нет отметки «${tag}» от наложившего`,
  sourceWeaponMastery: () => 'наложивший владеет приёмом оружия',
  selfTempHpZero: () => 'у носителя нет временных хитов',
  selfGrounded: () => 'носитель не летит',
  selfSpecies: (species) => `вид носителя — «${species}»`,
  selfSpeciesNot: (species) => `вид носителя — не «${species}»`,
  otherSpecies: (species) => `вид другой стороны — «${species}»`,
  otherSpeciesNot: (species) => `вид другой стороны — не «${species}»`,
  damageTypeChosen: (choiceKey) =>
    `урон типа из выбора владельца (${choiceKey})`,
  otherCreatureTypeChosen: (choiceKey) =>
    `другая сторона — тип из выбора владельца (${choiceKey})`,
  selfAbilityAtMost: (abilityLabel, amount) =>
    `${abilityLabel} носителя не больше ${amount}`,
  selfAbilityAtLeast: (abilityLabel, amount) =>
    `${abilityLabel} носителя не меньше ${amount}`,
  otherIsSource: () => 'другая сторона — тот, кто наложил эффект',
  otherIsSourceSide: () => 'другая сторона — наложивший эффект или его союзник',
  otherBloodied: () => 'у другой стороны не больше половины хитов',
  otherHpAtMost: (hitPoints) => `у другой стороны не больше ${hitPoints} хитов`,
  damageAtLeast: (damage) => `урон не меньше ${damage}`,
  sourceWithin: (feet) => `наложивший в пределах ${feet} фт`,
  attackKind: (attackKindLabel) => `атака ${attackKindLabel}`,
  attackAbility: (abilityLabel) =>
    `атака считается характеристикой «${abilityLabel}»`,
  attackLanded: () => 'атака попала',
  attackMissed: () => 'атака промахнулась',
  attackSneakAttack: () => 'урон нанесён Скрытой атакой',
  attackFlurry: () => 'удар из запаса «Шквала ударов»',
  combatRoundIs: (round) => `на ${round}-м раунде боя`,
  combatRoundAtLeast: (round) => `с ${round}-го раунда боя`,
  movementOwn: () => 'носитель шёл сам',
  movementForced: () => 'носителя переставили толчком или переносом',
  selfSeesOther: () => 'носитель видит другую сторону',
  selfSeesOtherNot: () => 'носитель не видит другую сторону',
  otherSeesSelf: () => 'другая сторона видит носителя',
  otherSeesSelfNot: () => 'другая сторона не видит носителя',
  selfInDarkness: () => 'носитель в темноте',
  selfInLight: () => 'носитель на свету',
  otherInDarkness: () => 'другая сторона в темноте',
  otherInLight: () => 'другая сторона на свету',
  spellVerbal: () => 'у заклинания вербальный компонент',
  selfTurn: () => 'в ход носителя',
};

/** Сообщения об ошибках разбора формулы — те же, что у системы. */
export const EFFECT_FORMULA_ERRORS = {
  empty: 'Формула не может быть пустой',
  invalid: 'Невалидная формула',
  missingVariable: (position: number) =>
    `Ожидалось имя переменной после @ на позиции ${position}`,
  unknownIdentifier: (identifier: string) =>
    `Неизвестный идентификатор: "${identifier}". Переменные должны начинаться с @`,
  unexpectedChar: (character: string, position: number) =>
    `Неожиданный символ "${character}" на позиции ${position}`,
  unexpectedEnd: 'Неожиданный конец формулы',
  missingFunctionParen: (functionName: string) =>
    `Ожидалась '(' после функции ${functionName}`,
  unclosedFunction: (functionName: string) =>
    `Ожидалась ')' после аргументов функции ${functionName}`,
  unclosedParen: 'Незакрытая скобка',
  unexpectedToken: (tokenValue: string) => `Неожиданный токен: "${tokenValue}"`,
  extraToken: (tokenValue: string) => `Лишний токен: "${tokenValue}"`,
  ownerDcOnly: (variablePath: string) =>
    `@${variablePath} есть только в Сл, которую считают по владельцу`,
  skillTotalNotReady: (variablePath: string) =>
    `@${variablePath}: итог навыка здесь ещё не посчитан`,
} as const;

/** Типографский минус формулы словами: и у вычитания, и у унарного минуса. */
const EFFECT_FORMULA_READABLE_MINUS = '−';

/**
 * Функции формулы словами под полем значения модификатора; `{0}`, `{1}` —
 * аргументы. Зеркало `READABLE_FUNCTION_TEMPLATES` системы.
 */
export const EFFECT_FORMULA_READABLE_FUNCTIONS: Readonly<
  Record<string, string>
> = {
  floor: '({0}, с округлением вниз)',
  ceil: '({0}, с округлением вверх)',
  min: 'меньшее из ({0}; {1})',
  max: 'большее из ({0}; {1})',
  abs: '|{0}|',
  even: '(1, если {0} чётное, иначе 0)',
  odd: '(1, если {0} нечётное, иначе 0)',
};

/**
 * Знаки операторов формулы словами: минус и умножение — типографские. Зеркало
 * `READABLE_OPERATORS` системы.
 */
export const EFFECT_FORMULA_READABLE_OPERATORS: Readonly<
  Record<string, string>
> = {
  '+': '+',
  '-': EFFECT_FORMULA_READABLE_MINUS,
  '*': '×',
  '/': '/',
};

/** Прочие части формулы словами: унарный минус и ступени `steps()`. */
export const EFFECT_FORMULA_READABLE_LABELS = {
  negate: EFFECT_FORMULA_READABLE_MINUS,
  steps: (thresholds: string, steppedValue: string) =>
    `(число порогов ${thresholds}, пройденных по ${steppedValue})`,
} as const;

/** Название нового эффекта. */
export const EFFECT_NEW_NAME = 'Новый эффект';

/** Подписи блока активных эффектов и строк модификаторов, флагов и урона. */
export const ACTIVE_EFFECT_LABELS = {
  title: 'Активные эффекты',
  subtitle:
    'Считаются листом персонажа на сайте и переносятся в виртуальный стол VTTG',
  add: 'Добавить эффект',
  remove: 'Удалить эффект',
  unnamed: 'Эффект без названия',
  inertBadge: 'Не работает здесь: ',
  removeConfirmTitle: 'Удалить эффект?',
  removeConfirmText:
    'Эффект и все его настройки — модификаторы, флаги, урон — исчезнут из '
    + 'записи. Отменить это можно только не сохраняя форму.',
  removeConfirmCancel: 'Отмена',
  removeConfirmApply: 'Удалить',
  damagePartTarget: 'Цель',
  damagePartRequiresDamage: 'Только если по цели нанесён урон',
  damagePartRemove: 'Убрать часть урона',
  /** Кнопка добавления строки внутри блока — не путать с `add` («Добавить эффект»). */
  addRow: 'Добавить',

  // Строки модификаторов
  changeKey: 'Ключ атрибута',
  changeKeyPlaceholder: 'Напр.: armorClass',
  changeKeyRequired: 'Выбери, что меняется: без ключа строка не сохранится',
  changeMode: 'Режим',
  changeValue: 'Значение',
  changeValuePlaceholder: '+2, 1к4, @mod.spell',
  changeValueRequired: 'Без значения строка не сохранится',
  changeRollDiceHint: 'Кость бросается заново при каждом броске.',
  changeSneakAttackDamageHint:
    'Кости Скрытой атаки: тип урона — как у оружия, раз в ход, в окне атаки '
    + 'их можно не добавлять. Из нескольких источников берётся наибольший.',
  changeSneakAttackDiceHint:
    'Число костей, прибавляемых к Скрытой атаке, когда она идёт: «1» — +1к6.',
  changeCunningStrikeHint:
    'Цена приёма в костях Скрытой атаки: «1» — минус 1к6 до броска. Строка '
    + 'ставится на кнопку «Применить» с эффектом на цель (спасбросок, '
    + 'состояние); в окне атаки приём выбирают, когда идёт Скрытая атака. '
    + 'Условие строки — когда приём доступен.',
  changeCunningStrikeCountHint:
    'Сколько приёмов Хитрого удара прибавить к одному за удар: «1» — два.',
  changeSneakAttackRiderHint:
    'Эффект кнопки по выбору при уроне Скрытой атаки, не приём Хитрого удара: '
    + 'значение — цена в костях (обычно «0»), ресурс — счётчик кнопки.',
  changeSneakAttackMinDieHint:
    'Наименьшее значение кости Скрытой атаки: «3» — 1 и 2 считаются за 3.',
  changeSneakAttackSaveDoubleHint:
    'Характеристика спасброска цели; Сл — 8 + Ловкость + БМ. Провал удваивает '
    + 'урон всей атаки.',
  changeAlternativesIgnoredWarning:
    '«Или» в условии считается только в броске, а этот ключ — число листа: '
    + 'строка не подействует нигде. Разбейте её на строки без '
    + `«${EFFECT_CONDITION_OR_SEPARATOR}».`,
  changeValueReadablePrefix: 'Значение: ',
  changeDiceNotRolledError:
    'Здесь кость никто не бросит: она работает только у атак, спасбросков, '
    + 'проверок, навыков и урона. Укажите число.',
  changeDiceModeError:
    'Кость работает только в режимах «Добавить (+)» и «Вычесть (−)».',
  changeWeaponOptionError: 'Выберите значение из списка',
  /** Подсказка поля значения с несколькими пунктами. */
  changeMultiValueHint:
    'Одно значение — замена. Несколько: характеристика — лучшая из выбранных '
    + 'и своей, тип урона — на выбор при броске',
  /** Начало подписи значения-списка характеристики оружия. */
  changeWeaponListBestOf: 'лучшая из: ',
  /** Начало подписи значения-списка типа урона оружия. */
  changeWeaponListChoiceOf: 'на выбор: ',
  changeWeaponDiceError: 'Укажите кость, например 1к8',
  changePriority: 'Приоритет',
  changeCondition: 'Условие',
  changeConditionPlaceholder: `Напр.: ${EFFECT_ROLL_ADVANTAGE_CONDITION}`,
  changeRemove: 'Удалить модификатор',

  // Строки флагов
  flagPlaceholder: 'Напр.: vision.blinded',
  flagUnknown: 'Кастомный или неизвестный флаг',
  flagRemove: 'Убрать правило',
} as const;

/** Иконки блока активных эффектов: добавление, удаление и бейдж свёрнутой строки. */
export const ACTIVE_EFFECT_ICONS = {
  add: 'tabler:plus',
  remove: 'tabler:trash',
  inertBadge: 'tabler:alert-triangle',
} as const;

/** Подписи шапки, сводки и общих частей формы эффекта. */
export const ACTIVE_EFFECT_FORM_LABELS = {
  name: 'Название',
  icon: 'Иконка',
  iconPlaceholder: 'Напр: tabler:sparkles',
  statusActive: 'Работает',
  statusDisabled: 'Отключён',
  summaryHint: 'Так эффект сработает с текущими настройками',
  ability: 'Характеристика',
  saveDc: 'Сложность',
} as const;

/** Заголовки шагов формы. */
export const EFFECT_FORM_STEP_TITLES: Record<EffectFormStep, string> = {
  trigger: 'Когда срабатывает',
  save: 'Спасбросок',
  damage: 'Урон',
  modifiers: 'Что меняет',
  duration: 'Длительность',
  triggers: 'Срабатывания',
};

/** Иконки шагов формы. */
export const EFFECT_FORM_STEP_ICONS: Record<EffectFormStep, string> = {
  trigger: 'tabler:bolt',
  save: 'tabler:shield-half',
  damage: 'tabler:flame',
  modifiers: 'tabler:adjustments',
  duration: 'tabler:hourglass',
  triggers: 'tabler:repeat',
};

/** Заголовок шага «Что меняет» — по тому, на кого эффект ложится. */
export const EFFECT_MODIFIERS_STEP_TITLES: Record<EffectDelivery, string> = {
  carrier: EFFECT_FORM_STEP_TITLES.modifiers,
  target: 'Что получает цель',
  aura: 'Что получают существа в ауре',
  zone: 'Что получает существо в зоне',
};

/** Иконки вариантов доставки. */
export const EFFECT_DELIVERY_ICONS: Record<EffectDelivery, string> = {
  carrier: 'tabler:user-shield',
  target: 'tabler:crosshair',
  aura: 'tabler:circle-dotted',
  zone: 'tabler:hexagon',
};

/** Подписи доставки, которыми подписано сразу несколько мест формы. */
const EFFECT_SHARED_DELIVERY_LABELS = {
  owner: 'На владельце',
  creature: 'На существе',
  carrier: 'На носителе',
  targetOnHit: 'На цели при попадании',
  zone: 'В зоне',
} as const;

/** Подпись варианта «на носителе» — по месту формы. */
export const EFFECT_CARRIER_DELIVERY_LABELS: Record<EffectFormContext, string> =
  {
    ownEffects: 'На себе',
    feature: 'На персонаже',
    item: EFFECT_SHARED_DELIVERY_LABELS.owner,
    weapon: EFFECT_SHARED_DELIVERY_LABELS.owner,
    spell: 'На заклинателе',
    creatureAction: EFFECT_SHARED_DELIVERY_LABELS.creature,
    creatureTrait: EFFECT_SHARED_DELIVERY_LABELS.creature,
    zone: EFFECT_SHARED_DELIVERY_LABELS.zone,
    condition: EFFECT_SHARED_DELIVERY_LABELS.carrier,
    generic: EFFECT_SHARED_DELIVERY_LABELS.carrier,
  };

/** Подписи доставок эффекта, который накладывается применением. */
export const EFFECT_USE_DELIVERY_LABELS = {
  carrier: 'На применившем',
  target: 'На цели при применении',
} as const;

/** Пояснения доставок эффекта, который накладывается применением. */
export const EFFECT_USE_DELIVERY_HINTS = {
  carrier: 'Копия ложится на того, кто применил, и живёт своей длительностью.',
  target:
    'Копия ложится на того, кого выберут щелчком по фишке, — на себя или на '
    + 'другого (зелье выпивают или вливают). Спасбросок и урон ниже относятся '
    + 'к цели.',
} as const;

/** Подпись варианта «на цели» — по месту формы. */
export const EFFECT_TARGET_DELIVERY_LABELS: Record<EffectFormContext, string> =
  {
    ownEffects: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
    feature: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
    item: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
    weapon: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
    spell: 'На цели заклинания',
    creatureAction: 'На цели действия',
    creatureTrait: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
    zone: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
    condition: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
    generic: EFFECT_SHARED_DELIVERY_LABELS.targetOnHit,
  };

/** Подписи вариантов доставки, не зависящие от места формы. */
export const EFFECT_DELIVERY_LABELS = {
  aura: 'Аурой вокруг',
  zone: EFFECT_SHARED_DELIVERY_LABELS.zone,
  /** Зона, которую заклинание оставляет на месте своего шаблона. */
  spellZone: 'Зоной на месте области',
} as const;

/** Пояснения под выбором доставки. */
export const EFFECT_DELIVERY_HINTS: Record<EffectDelivery, string> = {
  carrier:
    'Действует на того, у кого эффект: пока надет предмет, есть черта или '
    + 'висит сам эффект.',
  target:
    'Ложится на цель, когда атака попала или заклинание её задело. '
    + 'Спасбросок и урон ниже относятся к цели.',
  aura: 'Носитель излучает эффект на существ вокруг себя.',
  zone: 'Действует на существ в зоне.',
};

/**
 * Пояснение к зоне заклинания: где она появляется и когда пропадает. Урон и
 * эффекты при касте накладывает само заклинание, зона — то, что остаётся.
 */
export const EFFECT_SPELL_ZONE_DELIVERY_HINT =
  'После применения на месте шаблона остаётся зона: в бою она держится, пока '
  + 'длится заклинание, новая концентрация её снимает. Нужна область у '
  + 'заклинания.';

/** Подписи момента срабатывания зоны. */
export const EFFECT_ZONE_AREA_TRIGGER_LABELS: Record<
  EffectAreaTrigger,
  string
> = {
  stay: 'Пока в зоне',
  enter: EFFECT_AREA_TRIGGER_LABELS.enter,
  exit: EFFECT_AREA_TRIGGER_LABELS.exit,
};

/** Подписи момента срабатывания ауры. */
export const EFFECT_AURA_AREA_TRIGGER_LABELS: Record<
  EffectAreaTrigger,
  string
> = {
  stay: 'Пока в ауре',
  enter: 'При входе в ауру',
  exit: 'При выходе из ауры',
};

/** Пояснения под выбором момента срабатывания. */
export const EFFECT_AREA_TRIGGER_HINTS: Record<EffectAreaTrigger, string> = {
  stay:
    'Держится, пока существо внутри, и снимается на выходе. Спасброска и урона '
    + 'сразу у такого эффекта нет — только урон каждый ход.',
  enter:
    'Срабатывает один раз при каждом входе: спасбросок, урон и то, что '
    + 'останется на существе.',
  exit:
    'Срабатывает один раз при каждом выходе: спасбросок, урон и то, что '
    + 'останется на существе.',
};

/**
 * Классы ленты вкладок доставки и момента срабатывания. Лента прокручивается по
 * горизонтали: у заклинания вариантов четыре, и на телефоне сжатые вкладки
 * обрезали подписи до пары букв. Вкладка не ужимается — подпись видна целиком.
 */
export const EFFECT_SCROLLABLE_TABS_UI = {
  list: 'max-w-full overflow-x-auto overscroll-x-contain hidden-scrollbar',
  trigger: 'shrink-0',
} as const;

/** Подписи настроек ауры. */
export const EFFECT_AURA_LABELS = {
  radius: 'Радиус, фт',
  target: 'Кого задевает',
  applyToSelf: 'Действует и на носителя',
  visible: 'Круг на сцене',
  radiusFormula: 'Радиус формулой',
  radiusFormulaPlaceholder: '10 + 20 * floor(@classLevel / 18)',
  radiusFormulaHint: 'Считается от носителя и заменяет число радиуса',
  whileCapable: 'Гаснет, пока носитель недееспособен',
} as const;

/** Подписи выбора «кого задевает аура». */
export const EFFECT_AURA_TARGET_LABELS: Record<EffectAuraTarget, string> = {
  allies: 'Только союзников',
  enemies: 'Только врагов',
  all: 'Всех существ',
};

/** Шаг радиуса ауры, фт. */
export const EFFECT_AURA_RADIUS_STEP = 5;

/** Наименьший радиус ауры, фт. */
export const MIN_EFFECT_AURA_RADIUS = 0;

/** Подписи шага «Спасбросок». */
export const EFFECT_SAVE_STEP_LABELS = {
  toggle: 'Цель делает спасбросок',
  areaToggle: 'Существо делает спасбросок',
  toggleHint: 'Провал — эффект срабатывает полностью. Что даёт успех — ниже.',
  ownToggle: 'Отдельный спасбросок эффекта',
  ownToggleHint:
    'Обычно хватает спасброска самого заклинания или действия. Включите, если '
    + 'эффект требует свой — например, другой характеристики.',
  successTitle: 'Если спасбросок успешен',
  altAbilities: 'Или характеристика',
  altAbilitiesHint:
    '«Спасбросок Силы или Ловкости»: цель бросает лучшей из названных. Пусто '
    + '— характеристика одна.',
  altAbilitiesPlaceholder: 'Только одна',
  dcSkill: 'Сл — итог проверки навыка',
  dcSkillNone: 'Нет — обычная Сл',
  dcSkillHint:
    '«Совершите проверку Харизмы (Запугивание); спасбросок со Сл, равной '
    + 'результату проверки». Применивший бросает проверку при применении, её '
    + 'итог и есть Сл; число рядом — запасное.',
  allowWilling: 'Согласная цель не бросает',
  allowWillingHint:
    'В окне броска появится «Не сопротивляюсь»: решает владелец цели',
  shared: 'Общий спасбросок с другими эффектами',
  sharedHint:
    'Цель бросает один раз за все эффекты с той же характеристикой и Сл. Если '
    + 'спасбросок есть у самого действия, берётся он.',
  failBy: 'Только при сильном провале',
  failByHint:
    '«Если цель проваливает спасбросок на 5 или больше»: при меньшем провале '
    + 'эффект не сработает.',
  failByValue: 'Провал на столько или больше',
} as const;

/** Значение «обычная Сл» в выборе навыка для Сл от проверки. */
export const NO_DC_SKILL = 'none';

/** Шаг новой растущей строки: правило, ради которого его заводят, — убывающее. */
export const DEFAULT_CHANGE_STEP_BY = -1;

/** Шаг строки, пока автор набирает число: значение стоит на месте. */
export const IDLE_CHANGE_STEP_BY = 0;

/** Период шага новой растущей строки: каждый ход носителя. */
export const DEFAULT_CHANGE_STEP_PER: EffectChangeStepPeriod = 'turn';

/** Подписи периода шага строки модификатора. */
export const EFFECT_CHANGE_STEP_PER_LABELS: Record<
  EffectChangeStepPeriod,
  string
> = {
  turn: 'Каждый ход носителя',
  round: 'Каждый раунд боя',
};

/** Подписи шага строки модификатора. */
export const EFFECT_CHANGE_STEP_LABELS = {
  toggle: 'Меняется со временем',
  by: 'На сколько',
  per: 'Как часто',
  until: 'До',
  untilPlaceholder: 'Без предела',
  hint:
    'Значение строки двигается само: «−1 за каждый следующий ход, до −5». '
    + 'Работает только у обычного числа — формулу двигать нечем, её считают '
    + 'заново при каждом броске. Вне боя ни ход, ни раунд не наступают.',
  numberHint:
    'Шаг работает только у числа: у этой строки значение пустое или формула.',
} as const;

/** Шаг футов цены «Перемещение»: клетка сетки. */
export const EFFECT_MOVE_COST_FEET_STEP = 5;

/** Подписи цены действия — у срабатывания и у «вырваться» одни. */
export const EFFECT_ACTION_COST_FIELD_LABELS = {
  cost: 'Цена',
  moveCost: 'Футов',
} as const;

/** Подписи цены действия. */
export const EFFECT_ACTION_COST_LABELS: Record<EffectActionCost, string> = {
  action: 'Действие',
  bonus: 'Бонусное действие',
  reaction: 'Реакция',
  move: 'Перемещение',
  free: 'Без затрат',
};

/** Подпись кнопки «вырваться», пока автор не назвал свою. */
export const DEFAULT_ESCAPE_LABEL = 'Вырваться';

/** Подписи того, кто может вырваться. */
export const EFFECT_ESCAPE_ACTOR_LABELS: Record<EffectEscapeActor, string> = {
  self: 'Носитель',
  adjacent: 'Существо рядом',
  any: 'Носитель или существо рядом',
};

/** Подписи режима броска проверки «вырваться». */
export const EFFECT_ESCAPE_ROLL_MODE_LABELS: Record<
  EffectEscapeRollMode,
  string
> = {
  advantage: 'С преимуществом',
  disadvantage: 'С помехой',
};

/** Значение «обычный бросок» в выборе режима проверки «вырваться». */
export const ESCAPE_ROLL_MODE_NORMAL = 'normal';

/** Подпись выбора «обычный бросок» у режима проверки «вырваться». */
export const ESCAPE_ROLL_MODE_NORMAL_LABEL = 'Обычный бросок';

/** Значение «всем, кто может действовать» в выборе роли навыка. */
export const ESCAPE_SKILL_ROLE_ANY = 'any';

/** Подпись выбора «всем, кто может действовать» у роли навыка. */
export const ESCAPE_SKILL_ROLE_ANY_LABEL = 'Всем, кто действует';

/** Подписи роли, которой доступен навык проверки «вырваться». */
export const ESCAPE_SKILL_ROLE_LABELS: Record<EffectEscapeRole, string> = {
  self: 'Только носителю',
  adjacent: 'Только существу рядом',
};

/**
 * Значение «ничего» в выборе состояния после освобождения. Не пустая строка:
 * пункт списка с пустым значением выпадающий список не принимает.
 */
export const NO_ESCAPE_AFTERMATH = 'none';

/** Формула новой части урона за неудачную попытку: единица, как у капкана. */
export const NEW_ESCAPE_FAIL_DAMAGE_FORMULA = '1';

/** Иконки строк навыков и урона блока «вырваться». */
export const EFFECT_ESCAPE_ROW_ICONS = {
  add: 'tabler:plus',
  remove: 'tabler:trash',
} as const;

/** Подписи полей блока «вырваться»: навыки, режим броска и что бывает после. */
export const EFFECT_ESCAPE_FIELD_LABELS = {
  skills: 'Навыки на выбор',
  skillsHint:
    'Вырывающийся выбирает один из навыков: правило захвата 2024 — «Атлетика '
    + 'или Акробатика». Своя Сл — если у навыка она другая (кандалы: Ловкость '
    + 'рук 20, Атлетика 25).',
  addSkill: 'Добавить навык',
  removeSkill: 'Убрать навык',
  removeFailDamage: 'Убрать урон',
  skillDc: 'Своя Сл',
  skillDcPlaceholder: 'Как у проверки',
  skillRole: 'Кому доступен',
  skillLabel: 'Пометка',
  skillLabelPlaceholder: 'воровскими инструментами',
  mode: 'Режим броска',
  modeHint:
    'Преимущество или помеха самой проверки: «проверки для освобождения — с '
    + 'помехой». Складывается с флагами бросающего.',
  onSuccessApply: 'После освобождения',
  onSuccessApplyNone: 'Ничего',
  onSuccessApplyHint:
    'Состояние, которое носитель получает, вырвавшись: «…и получает '
    + 'состояние лежащий ничком».',
  onFailDamage: 'Урон при провале проверки',
  onFailDamageHint:
    'Урон носителю за каждую неудачную проверку: «каждая неудачная проверка '
    + 'наносит пойманному 1 колющий урон».',
  onFailDamageFormula: 'Формула',
  onFailDamageType: 'Тип',
  onFailDamageTypePlaceholder: 'Без типа',
  addFailDamage: 'Добавить урон',
} as const;

/** Подписи того, что даёт успех действия «вырваться». */
export const EFFECT_ESCAPE_OUTCOME_LABELS: Record<EffectEscapeOutcome, string> =
  {
    removeSelf: 'Снять эффект',
    removeCondition: 'Снять состояние',
  };

/** Цена нового действия «вырваться»: правила обычно просят действие. */
export const NEW_ESCAPE_COST: EffectActionCost = 'action';

/** Навык проверки нового действия «вырваться». */
export const NEW_ESCAPE_CHECK_SKILL = 'athletics';

/** Подписи раздела «Действие, снимающее эффект». */
export const EFFECT_ESCAPE_SECTION_LABELS = {
  toggle: 'Из эффекта можно вырваться',
  hint: 'На листе у эффекта появится кнопка действия',
  actor: 'Кто действует',
  outcome: 'Успех',
  checkToggle: 'С проверкой',
  skill: 'Навык',
  dc: 'Сл',
  label: 'Подпись кнопки',
} as const;

/** Подписи раздела «Ступени» формы эффекта. */
export const EFFECT_STAGES_SECTION_LABELS = {
  title: 'Ступени',
  hint:
    'Каждая ступень несёт свои модификаторы и флаги. Переводит на следующую '
    + 'человек — кнопкой на листе или действием срабатывания.',
  /** Приставка номера ступени — и в заголовке, и в подписи новой ступени. */
  stagePrefix: 'Ступень ',
  add: 'Ступень',
  remove: 'Убрать ступень',
} as const;

/** Иконки раздела «Ступени». */
export const EFFECT_STAGES_SECTION_ICONS = {
  add: 'tabler:plus',
  remove: 'tabler:x',
} as const;

/**
 * Чья Сл подставляется вместо Сл 0 — коротко, без пояснения: так её называют
 * сводка и описание эффекта.
 */
export const EFFECT_APPLIER_DC_SHORT_LABELS = {
  spell: 'Сл заклинателя',
  creatureAction: 'Сл действия',
  weapon: 'Сл оружия',
  generic: 'Сл источника',
} as const satisfies Partial<Record<EffectFormContext, string>>;

/** Чья Сл подставляется в режиме «Авто», по месту формы. */
export const EFFECT_APPLIER_DC_LABELS: Partial<
  Record<EffectFormContext, string>
> = {
  ...EFFECT_APPLIER_DC_SHORT_LABELS,
  weapon: `${EFFECT_APPLIER_DC_SHORT_LABELS.weapon} (8 + бонус атаки)`,
};

/**
 * Сл 0 в сводке, если у места формы свой источник Сл: у действия существа это
 * Сл действия, у оружия — Сл оружия. В остальных местах — Сл заклинателя.
 */
export const EFFECT_SCENARIO_APPLIER_DC_LABELS: Partial<
  Record<EffectFormContext, string>
> = {
  creatureAction: EFFECT_APPLIER_DC_SHORT_LABELS.creatureAction,
  weapon: EFFECT_APPLIER_DC_SHORT_LABELS.weapon,
};

/**
 * Режим поля Сл: подставить Сл источника, задать своё число или формулу по
 * владельцу эффекта.
 */
export type SaveDcFieldMode = 'auto' | 'manual' | 'formula';

/** Подписи режимов поля Сл. */
export const EFFECT_SAVE_DC_FIELD_MODE_LABELS: Record<SaveDcFieldMode, string> =
  {
    auto: 'Авто',
    manual: 'Вручную',
    formula: 'Формулой',
  };

/** Подписи поля Сл формулой. */
export const EFFECT_SAVE_DC_FORMULA_LABELS = {
  placeholder: '8 + @prof + @mod.str',
  hint:
    'По владельцу эффекта: @prof, @mod.str … @mod.cha, @spellDc — Сл его '
    + 'заклинаний, @unarmedDc — Сл его захвата и толчка безоружным ударом. '
    + 'Кому эффект достаётся, числа не меняет.',
  damageHint: ' @damage — урон события.',
} as const;

/** Ошибки поля Сл формулой. */
export const EFFECT_SAVE_DC_FORMULA_ERRORS = {
  damageOutsideEvent: '@damage есть только у события урона',
} as const;

/** Разделитель источника Сл и её числа в режиме «Авто» («Сл действия · 14»). */
export const SAVE_DC_AUTO_SEPARATOR = ' · ';

/** Режим поля Сл «Авто»: подставляется Сл источника. */
export const SAVE_DC_AUTO_MODE: SaveDcFieldMode = 'auto';

/** Режим поля Сл «Вручную»: своё число. */
export const SAVE_DC_MANUAL_MODE: SaveDcFieldMode = 'manual';

/** Режим поля Сл «Формулой»: число рядом становится запасным. */
export const SAVE_DC_FORMULA_MODE: SaveDcFieldMode = 'formula';

/** Заголовок выбора «при успехе» спасброска самого заклинания или действия. */
export const EFFECT_ACTION_SAVE_SUCCESS_TITLES: Partial<
  Record<EffectFormContext, string>
> = {
  spell: 'Если цель прошла спасбросок заклинания',
  creatureAction: 'Если цель прошла спасбросок действия',
};

/** Почему спасброска нет — пояснение вместо полей. */
export const EFFECT_SAVE_UNAVAILABLE_HINTS: Record<
  EffectSaveUnavailableReason,
  string
> = {
  stayTrigger:
    'У эффекта «пока внутри» спасброска нет. Чтобы существо бросало '
    + 'спасбросок, выберите в шаге «Когда срабатывает» вход или выход.',
  onCarrier:
    'Спасбросок бросает цель. Чтобы при попадании цель бросала спасбросок, '
    + 'выберите в шаге «Когда срабатывает» вариант «на цели».',
};

/** Вариант выбора «при успехе»: подпись и пояснение. */
export interface EffectSuccessOutcomeOption {
  /** Подпись варианта. */
  label: string;
  /** Пояснение под подписью. */
  description: string;
}

/** Варианты «при успехе» спасброска самого эффекта. */
export const EFFECT_SUCCESS_OUTCOME_OPTIONS: Record<
  EffectSuccessOutcome,
  EffectSuccessOutcomeOption
> = {
  nothing: {
    label: 'Ничего',
    description: 'Ни урона, ни эффекта.',
  },
  halfDamage: {
    label: 'Половина урона',
    description: 'Эффект не накладывается.',
  },
  halfDamageWithEffect: {
    label: 'Половина урона и эффект',
    description: 'Эффект накладывается и на прошедшего спасбросок.',
  },
  effectWithoutDamage: {
    label: 'Эффект без урона',
    description: 'Урона нет, эффект накладывается.',
  },
  onlyOnSuccess: {
    label: 'Эффект только при успехе',
    description:
      'При провале — ничего. Для исходов «успех/провал» разными эффектами, '
      + 'как у «Луча слабости».',
  },
};

/** Варианты «при успехе» спасброска заклинания или действия. */
export const EFFECT_ACTION_SAVE_OUTCOME_OPTIONS: Record<
  EffectSuccessOutcome,
  EffectSuccessOutcomeOption
> = {
  ...EFFECT_SUCCESS_OUTCOME_OPTIONS,
  nothing: {
    label: 'Эффект не накладывается',
    description: 'Прошедшая спасбросок цель эффект не получает.',
  },
  effectWithoutDamage: {
    label: 'Эффект всё равно',
    description: 'Эффект ложится и на прошедшую спасбросок цель.',
  },
};

/** Подписи шага «Урон». */
export const EFFECT_DAMAGE_STEP_LABELS = {
  triggerTitle: 'Урон при срабатывании',
  triggerHint:
    'Наносится сразу. Со спасброском: провал — полный, успех — по выбору в '
    + 'шаге «Спасбросок».',
  addDamage: 'Добавить урон',
} as const;

/** Подписи шага «Что меняет». */
export const EFFECT_MODIFIERS_STEP_LABELS = {
  conditionPrefix: 'Состояние: ',
  conditionRemove: 'Не считать состоянием',
  conditionRemoveHint:
    'Эффект перестанет считаться состоянием: иммунитет к нему не сработает. '
    + 'Модификаторы и особые правила останутся.',
  changesTitle: 'Модификаторы',
  changesEmpty: 'Модификаторов нет. Добавьте из списка «Готовые».',
  flagsTitle: 'Особые правила',
  flagsEmpty: 'Особых правил нет: помеха, преимущество, сопротивления…',
  presets: 'Готовые',
  changePresetHint:
    'Ключ, режим и значение подставятся сами — останется поправить число.',
  flagPresetHint: 'Выбрать правило из разделов',
  rollConditionTitle: 'Действует',
  rollConditionAlways: 'Всегда — в числах листа',
  rollConditionHint:
    'С условием эффект не входит в числа листа и работает только в бросках, '
    + 'где условие выполнено: в своей атаке («Тактика стаи» — союзник рядом с '
    + 'целью) или в атаке по носителю («Защита от добра и зла» — атакующий '
    + 'исчадие).',
  savedRollTitle: 'Сохранённый бросок',
  savedRollPlaceholder: 'Например, 2к6',
  savedRollHint:
    'Кость бросается ОДИН раз — когда эффект ложится. Результат подставляется '
    + 'вместо @roll во все формулы эффекта и дальше не меняется: урон каждый '
    + 'ход будет одним и тем же числом, а не новой костью при каждом тике.',
  creatureTypesTitle: 'Типы существ',
  creatureTypesHint:
    'Условие выполняется, если тип любой из выбранных: «Защита от зла и '
    + 'добра» — аберрация, небожитель, элементаль, фея, исчадие, нежить.',
  creatureTypesExcept: 'Кроме этих типов',
  creatureTypesChoice: 'или ключ выбора владельца',
  creatureTypesChoiceHint:
    'Типы берутся из выбора, сделанного на листе владельца эффекта: «существа '
    + 'из вашего Гримуара» — ключ выбора умения (monster-manual). Пока выбор '
    + 'не сделан, условие не выполняется.',
  adjacentAllyTitle: 'Какой союзник',
  adjacentAllyHint:
    'По правилам 2024 «Тактика стаи» не считает недееспособного союзника: '
    + 'спящего, парализованного, оглушённого. «В любом состоянии» — хватит '
    + 'просто стоять рядом.',
  add: ACTIVE_EFFECT_LABELS.addRow,
  immunitiesTitle: 'Иммунитет к состояниям',
  immunitiesHint:
    'Пока эффект действует, носитель не подхватывает эти состояния.',
  suppressTitle: 'Подавляет состояния',
  suppressHint:
    'Состояние остаётся на носителе, но не действует, пока эффект жив: '
    + '«Свобода перемещения» гасит Опутанного.',
  suppressPlaceholder: 'Выберите состояния',
  immunitiesPlaceholder: 'Состояния...',
} as const;

/** Пункты списка «Действует» о типе существа: типы выбираются вторым полем. */
export const EFFECT_CREATURE_TYPE_CONDITION_LABELS: Record<
  CreatureTypeConditionSubject,
  string
> = {
  'self.creatureType': 'Носитель — существо типа…',
  'target.creatureType': 'Цель — существо типа…',
  'incoming.attackerCreatureType': 'Защита: атакующий — существо типа…',
  'source.creatureType': 'Спасбросок вызвало существо типа…',
};

/** Тип, с которого начинается новое условие броска о типе существа. */
export const DEFAULT_CONDITION_CREATURE_TYPE = 'humanoid';

/** Подписи раздела «Свет». */
export const EFFECT_LIGHT_LABELS = {
  toggle: 'Носитель излучает свет',
  toggleHint:
    'Пока эффект действует: «Корона света», светящееся оружие. Несколько '
    + 'эффектов света не складываются — светит сильнейший.',
  bright: 'Яркий, фт',
  dim: 'Тусклый ещё, фт',
  dimHint:
    'Тусклый свет за ярким — как в тексте правил: «и тусклый ещё на 20 фт».',
  color: 'Цвет',
  animation: 'Анимация',
  sceneHint:
    'Свет фишки, который поставил ведущий, не меняется: эффект светит поверх, '
    + 'если он сильнее. Сцена рисует его с VTTG 0.9.580.',
} as const;

/** Свет нового эффекта: яркий 20 фт и тусклый ещё 20 — как у факела. */
export const DEFAULT_EFFECT_LIGHT: EffectLight = { bright: 20, dim: 20 };

/** Цвет света без поля `color`: белый. */
export const DEFAULT_EFFECT_LIGHT_COLOR = '#ffffff';

/** Шаг радиуса света в поле формы, фт. */
export const EFFECT_LIGHT_FEET_STEP = 5;

/** Подписи анимаций света эффекта. */
export const EFFECT_LIGHT_ANIMATION_LABELS: Record<
  EffectLightAnimation,
  string
> = {
  none: 'Ровный',
  pulse: 'Пульсирует',
  flicker: 'Мерцает',
  torch: 'Как факел',
  strobe: 'Вспышки',
};

/**
 * Новый блок «провал в успех»: три раза до долгого отдыха — как у
 * «Легендарного сопротивления».
 */
export const DEFAULT_SAVE_OVERRIDE: EffectSaveOverride = {
  limit: { max: 3, per: 'longRest' },
};

/** Подписи раздела «Провал в успех». */
export const EFFECT_SAVE_OVERRIDE_LABELS = {
  toggle: 'Провал спасброска — вместо этого успех',
  toggleHint:
    'После проваленного спасброска владельцу носителя предлагают преуспеть '
    + '(«Легендарное сопротивление»), пока есть чем заплатить.',
  times: 'Раз',
  per: 'До',
  counter: 'Или тратит ресурс',
  counterPlaceholder: 'Ключ ресурса листа',
  counterHint:
    'Ключ ресурса листа персонажа, например luck. Задан — тратится он по '
    + 'единице, а счёт «раз до отдыха» не ведётся.',
} as const;

/** Подписи периода своего счётчика «провал в успех». */
export const SAVE_OVERRIDE_PERIOD_LABELS: Record<SaveOverridePeriod, string> = {
  shortRest: 'короткого отдыха',
  longRest: 'долгого отдыха (день)',
};

/** Подписи шага «Длительность». */
export const EFFECT_DURATION_STEP_LABELS = {
  stackable: 'Складывается с одноимёнными',
  stackableHint:
    'Обычно из одноимённых эффектов действует один: более высокого круга, а '
    + 'при равном — последний. Включите — и каждое наложение ляжет рядом '
    + '(«урон кумулятивный»).',
  turnCurrent: 'До конца текущего хода',
  turnCurrentHint:
    'Эффект, наложенный в ход того, по чьему ходу считается срок, обычно '
    + 'живёт до конца его СЛЕДУЮЩЕГО хода. Включите — и он кончится с концом '
    + 'этого же хода («скорость 0 до конца текущего хода»).',
  durationTitle: 'Сколько держится',
  valuePlaceholder: 'Сколько',
  formulaToggle: 'Формулой',
  formulaToggleHint:
    'Срок бросается один раз, при наложении: «1к4» раунда у «Замешательства», '
    + '«1 + @mod.con» у умения.',
  formulaPlaceholder: 'Например, 1к4',
  permanentHint: 'Пока не снимут вручную.',
  roundsHint: 'Отсчитывается в бою каждый раунд.',
  turnHint:
    'Спадает точно на ходу носителя или источника — «до конца следующего '
    + 'хода». Работает в бою.',
  specialHint: 'Особое условие: снимает мастер.',
  timeHint:
    'В бою минуты и часы отсчитываются раундами (минута — 10); вне боя время '
    + 'не идёт.',
} as const;

/** Пояснение под выбором длительности — по её типу. */
export const EFFECT_DURATION_HINTS: Record<EffectDurationType, string> = {
  permanent: EFFECT_DURATION_STEP_LABELS.permanentHint,
  rounds: EFFECT_DURATION_STEP_LABELS.roundsHint,
  minutes: EFFECT_DURATION_STEP_LABELS.timeHint,
  hours: EFFECT_DURATION_STEP_LABELS.timeHint,
  days: EFFECT_DURATION_STEP_LABELS.timeHint,
  turn: EFFECT_DURATION_STEP_LABELS.turnHint,
  special: EFFECT_DURATION_STEP_LABELS.specialHint,
};

/** Длительность «до хода»: у неё выбираются момент хода и чей это ход. */
export const EFFECT_TURN_DURATION_TYPE = 'turn' satisfies EffectDurationType;

/** Наименьшее число у длительности в раундах, минутах или часах. */
export const MIN_EFFECT_DURATION_VALUE = 0;

/** Значение выбора «Действует» для эффекта без применения. */
export const EFFECT_PERMANENT_ACTIVATION = 'permanent';

/** Значение выбора «Действует» у модификаторов без условия броска. */
export const EFFECT_ROLL_CONDITION_ALWAYS = 'always';

/** Условию по отметке в «Ложится, если» подсказывать нечего. */
export const EFFECT_NO_KNOWN_TAGS: readonly string[] = [];

/** Выбор «Действует»: постоянно, при применении или переключателем. */
export type EffectActivationChoice =
  | EffectActivationMode
  | typeof EFFECT_PERMANENT_ACTIVATION;

/** Подписи выбора «Действует». */
export const EFFECT_ACTIVATION_CHOICE_LABELS: Record<
  EffectActivationChoice,
  string
> = {
  permanent: 'Постоянно',
  use: 'При применении',
  toggle: 'Переключателем',
};

/** Пояснения под выбором «Действует». */
export const EFFECT_ACTIVATION_CHOICE_HINTS: Record<
  EffectActivationChoice,
  string
> = {
  permanent: 'Действует всё время, пока есть источник.',
  use:
    'Сам не действует: копия ложится, когда источник применяют — пунктом '
    + '«Использовать» у предмета, выстрелом боеприпасом, кнопкой «Применить» '
    + 'на листе. Расходуемый предмет теряет единицу, предмет с зарядами — '
    + 'заряд.',
  toggle:
    'Лежит на листе выключенным и включается переключателем. Включение '
    + 'запускает срабатывания «При включении»; по истечении длительности '
    + 'эффект выключается.',
};

/** Подписи ресурса применения. */
export const EFFECT_ACTIVATION_COUNTER_LABELS = {
  counter: 'Тратит ресурс',
  counterPlaceholder: 'Ключ ресурса, например rage',
  amount: 'Сколько',
  hint:
    'Ключ ресурса — поле «Ключ» у ресурса черты, умения, вида или у '
    + 'ресурса в листе персонажа, например rage у «Ярости». Пусто — ничего не '
    + 'тратит.',
  exclusive: 'Одно включение',
  exclusivePlaceholder: 'Имя, например Ярость',
  exclusiveHint:
    'Переключатели персонажа с одним ресурсом и одним именем здесь — одно '
    + 'включение: «Ярость» класса и её копии в умениях подклассов. Горит '
    + 'только один: включение другого гасит прежний и ресурс не тратит. '
    + 'Пусто — переключатель сам по себе, как «Гнев моря» рядом с Дикой '
    + 'формой. Варианты одной группы — одно включение и без имени.',
} as const;

/** Значение «ход не тратится» в выборе траты хода применения. */
export const NO_ACTIVATION_COST = 'none';

/** Трата хода применения в выборе: настоящая либо «ход не тратится». */
export type EffectActivationCostChoice =
  | EffectActivationCost
  | typeof NO_ACTIVATION_COST;

/** Подпись выбора «ход не тратится». */
export const NO_ACTIVATION_COST_LABEL = 'Не тратит ход';

/** Значение «одна цель» в выборе области применения. */
export const NO_USE_AREA = 'none';

/** Форма области применения в выборе: настоящая либо «без области». */
export type EffectUseAreaChoice = EffectUseAreaShape | typeof NO_USE_AREA;

/** Подписи форм области применения — те же, что у шаблона заклинания. */
export const EFFECT_USE_AREA_SHAPE_LABELS: Record<EffectUseAreaShape, string> =
  {
    cone: 'Конус',
    circle: 'Сфера',
    ray: 'Линия',
    rect: 'Куб',
  };

/** Подпись выбора «без области» у применения: одна цель по выбору. */
export const NO_USE_AREA_LABEL = 'Нет — одна цель';

/** Подпись выбора «без шаблона» у получателей кнопки «При действии». */
export const NO_TRIGGER_TEMPLATE_LABEL = 'Радиус от носителя';

/** Размер новой области применения, фт. */
export const DEFAULT_USE_AREA_SIZE = 15;

/** Подписи полей траты хода, области и концентрации применения. */
export const EFFECT_ACTIVATION_EXTRA_LABELS = {
  cost: 'Трата хода',
  costHint:
    '«Бонусным действием произнесите командное слово». Запрещённая трата '
    + '(«нет бонусных действий») кнопку не пускает; сделанная идёт в счёт хода.',
  area: 'Область',
  areaHint:
    'Шаблон на карте вместо выбора одной цели: эффекты «на цели» получают '
    + 'все, кого он накрыл, эффект «в зону» остаётся зоной на его месте.',
  areaSize: 'Размер, фт',
  areaWidth: 'Ширина, фт',
  concentration: 'Требует концентрации',
  concentrationHint:
    'Как у заклинания: применивший получает метку концентрации, прежняя '
    + 'концентрация кончается, а с концом этой снимается всё наложенное.',
} as const;

/** Подписи блока «на выбор из тех, кто в области». */
export const EFFECT_AREA_CHOICE_LABELS = {
  mode: 'Выбор целей в области',
  modeHint:
    'Кого из накрытых областью задевает применение: всех либо только тех, '
    + 'кого отметит применивший («до шести существ на ваш выбор в кубе»). '
    + 'Правило одно на заклинание, действие или применение — его достаточно '
    + 'задать у одного эффекта. Мёртвых область не задевает и без правила.',
  count: 'Сколько существ в области выбирает применивший',
  countHint:
    'Целое число от 1 до 99 либо формула от чисел применившего: '
    + '«@castLevel + 1», «@mod.cha». Пустое поле — сколько угодно.',
  countPlaceholder: 'Сколько угодно',
  target: 'Кого можно выбрать',
  targetWithoutChoice: 'Кого задевает область',
  targetHint:
    'Союзники и враги считаются от применившего по фишкам на сцене: '
    + 'персонажи друг другу союзники, существа из бестиария — враги.',
  fallback: 'Что делать, если выбор не сделан',
  fallbackHint: 'Применивший закрыл окно выбора, никого не отметив.',
} as const;

/** Как выбирают из тех, кто в области. */
export const EFFECT_AREA_CHOICE_MODE_LABELS: Record<AreaChoiceMode, string> = {
  all: 'Не выбирает — задеты все',
  upTo: 'До указанного числа, можно никого',
  exactly: 'Ровно указанное число',
};

/** Кого правило выбора допускает. */
export const EFFECT_AREA_CHOICE_TARGET_LABELS: Record<
  EffectTriggerAreaTarget,
  string
> = {
  allWithSelf: 'Всех в области, включая применившего',
  all: 'Всех, кроме применившего',
  allies: 'Только союзников',
  enemies: 'Только врагов',
  alliesWithSelf: 'Союзников и применившего',
};

/** Кого задеть, если выбор не сделан. */
export const EFFECT_AREA_CHOICE_FALLBACK_LABELS: Record<
  AreaChoiceFallback,
  string
> = {
  none: 'Никого не задевать',
  all: 'Задеть всех, кого можно выбрать',
};

/** Кого правило выбора допускает — в фразе. */
export const EFFECT_AREA_CHOICE_TARGET_PHRASES: Record<
  EffectTriggerAreaTarget,
  string
> = {
  allWithSelf: 'все в области',
  all: 'все, кроме применившего',
  allies: 'только союзники',
  enemies: 'только враги',
  alliesWithSelf: 'союзники и применивший',
};

/**
 * Фразы правила выбора: «применивший выбирает цели в области (до 6; только
 * враги)», «в области задеты: только враги».
 */
export const EFFECT_AREA_CHOICE_PHRASES = {
  settled: (targetPhrase: string) => `в области задеты: ${targetPhrase}`,
  chosen: (choiceDetails: string) =>
    `применивший выбирает цели в области (${choiceDetails})`,
  upTo: (count: number | string) => `до ${count}`,
  exactly: (count: number | string) => `ровно ${count}`,
  unlimited: 'сколько угодно',
  fallbackAll: 'без выбора — все',
} as const;

/** Подписи вида цены ресурсом. */
export const EFFECT_PRICE_KIND_LABELS: Record<EffectPriceKind, string> = {
  counter: 'Счётчик листа',
  hitDice: 'Кости хитов',
  spellSlot: 'Ячейка заклинания',
  itemUses: 'Заряды предмета',
  inspiration: 'Героическое вдохновение',
};

/** Иконки строки платежа. */
export const EFFECT_PAY_ROW_ICONS = {
  add: 'tabler:plus',
  remove: 'tabler:trash',
} as const;

/** Подписи блока «Цена ресурсом». */
export const EFFECT_PAY_FIELD_LABELS = {
  title: 'Цена ресурсом',
  hintEffect:
    'Что тратит тот, кто применяет, включает или колдует. Не хватает ресурса '
    + '— применение, включение и каст не состоятся. Потраченное доступно в '
    + 'формулах эффекта: @paid.slotLevel — круг ячейки, @paid.hitDice и '
    + '@paid.hitDie — число и грань костей хитов, @paid.hitDiceRoll — сумма их '
    + 'броска, @paid.counter — единицы счётчика, @paid.itemUses — заряды.',
  hintTrigger:
    'Что тратит носитель эффекта, чтобы срабатывание состоялось. Владельца '
    + 'спросят перед списанием; отказ и нехватка ресурса срабатывание '
    + 'отменяют. Потраченное доступно в формулах действий: @paid.slotLevel, '
    + '@paid.hitDice, @paid.hitDie, @paid.hitDiceRoll, @paid.counter, '
    + '@paid.itemUses.',
  add: 'Добавить цену',
  remove: 'Убрать цену',
  kind: 'Чем платят',
  counter: 'Ключ счётчика',
  counterPlaceholder: 'bardic-inspiration',
  amount: 'Сколько',
  amountPlaceholder: '1',
  amountHint:
    'Число или формула: 2, @castLevel, 1 + @mod.con. Пусто — одна единица. '
    + 'Ноль вместе с «До» — цена по желанию.',
  max: 'До',
  maxHint:
    'Верхняя граница выбора: игрок платит от «Сколько» до «До». Пусто — ровно '
    + '«Сколько».',
  minLevel: 'Круг от',
  maxLevel: 'Круг до',
  pact: 'Только ячейка договора',
  itemUsesHint:
    'Заряды предмета, с которого пришёл эффект. Заменяет обычный расход '
    + 'применения: 0 — свойство зарядов не тратит.',
  inspirationHint: 'Тратит героическое вдохновение.',
} as const;

/** Пояснение к виду цены без своих полей: что и откуда спишется. */
export const EFFECT_PRICE_KIND_NOTES: Partial<Record<EffectPriceKind, string>> =
  {
    itemUses: EFFECT_PAY_FIELD_LABELS.itemUsesHint,
    inspiration: EFFECT_PAY_FIELD_LABELS.inspirationHint,
  };

/** Подписи раздела «Правило каста». */
export const EFFECT_CAST_RULE_LABELS = {
  toggle: 'Мешает носителю колдовать',
  toggleHint:
    'Лимит круга ячейки и провал каста. Полный запрет, запрет школы и '
    + 'действия «Магия» — особые правила выше',
  maxSlotLevel: 'Ячейки не выше круга',
  maxSlotLevelHint:
    '«Не может использовать ячейки 7-го круга и выше» — 6. Пусто — без лимита',
  minSlotLevel: 'Ячейки не ниже круга',
  minSlotLevelHint: 'Пусто — без лимита',
  failChance: 'Шанс провала, %',
  failChanceHint:
    '«Вероятность 25 %, что заклинание не удастся» — 25. Пусто — без шанса',
  failSaveToggle: 'Спасбросок при попытке каста',
  failSaveToggleHint: 'Провал — заклинание не удалось, действие потрачено',
  failSaveDc: 'Сл',
  failComponent: 'Только заклинания с компонентом',
  failLosesSlot: 'При провале тратится и ячейка',
  failLosesSlotHint:
    'Выключено — потрачено только действие («Слово силы: Боль»)',
} as const;

/** Значение «любое заклинание» в выборе компонента правила каста. */
export const CAST_RULE_ANY_COMPONENT = 'any';

/** Компонент в выборе: настоящий либо «любое заклинание». */
export type CastRuleComponentChoice =
  | CastRuleComponent
  | typeof CAST_RULE_ANY_COMPONENT;

/** Подпись выбора «любое заклинание» у компонента правила каста. */
export const CAST_RULE_ANY_COMPONENT_LABEL = 'Любое заклинание';

/** Названия компонентов заклинания в выборе правила каста. */
export const CAST_RULE_COMPONENT_LABELS: Record<CastRuleComponent, string> = {
  verbal: 'Вербальный',
  somatic: 'Соматический',
  material: 'Материальный',
};

/** Подписи дальности применения. */
export const EFFECT_ACTIVATION_RANGE_LABELS = {
  range: 'Дальность, фт',
  placeholder: 'Касание',
  hint:
    'На каком расстоянии можно выбрать цель применения. Пусто — касание: '
    + 'цель дальше 5 фт игрок берёт только с разрешения ведущего.',
} as const;

/** Подписи условия наложения. */
export const EFFECT_LANDING_CONDITION_LABELS = {
  title: 'Ложится, если',
  always: 'Без условия — ложится всегда.',
  hint:
    'Условие считается до урона этого удара. Нужны хиты после урона — '
    + 'срабатывание «При наложении».',
} as const;

/** Подписи варианта эффекта. */
export const EFFECT_VARIANT_LABELS = {
  toggle: 'Один из вариантов',
  toggleHint:
    'Из эффектов одной группы ложится один: его выбирают при броске или '
    + 'включении либо бросают случайно.',
  group: 'Группа',
  label: 'Вариант',
  pick: 'Выбор',
  defaultGroup: 'вариант',
} as const;

/** Как выбирается вариант группы. */
export const EFFECT_VARIANT_PICK_LABELS: Record<EffectVariantPick, string> = {
  choose: 'Выбирает бросающий',
  random: 'Случайно',
  multi: 'Бросающий выбирает один или несколько',
};

/** Названия неработающих настроек. */
export const EFFECT_INERT_FIELD_NAMES: Record<InertEffectField, string> = {
  charges: 'заряды',
  saveOverride: 'провал в успех',
  activation: 'применение или включение',
  landingCondition: 'условие наложения',
  variant: 'вариант',
  effectTarget: 'на кого накладывается',
  aura: 'аура',
  areaTrigger: 'момент срабатывания',
  areaChoice: 'выбор целей в области',
  applySave: 'спасбросок',
  successOutcome: 'исход при успехе',
  damageParts: 'урон при срабатывании',
  recurringDamage: 'урон каждый ход',
  recurringSave: 'повторный спасбросок',
  consumeOn: 'снятие после атаки',
  duration: 'длительность',
  conditionImmunities: 'иммунитет к состояниям',
  pay: 'цена ресурсом',
  triggers: 'срабатывания не для этого места',
};

/** Подписи плашки неработающих настроек: строка на каждую настройку. */
export const EFFECT_INERT_NOTICE_LABELS = {
  title: 'Не работает в этом месте',
  titleHint:
    'Настройки остались от прежнего редактора или от другого места эффекта. '
    + 'При срабатывании они пропускаются. «Убрать» стирает строку целиком: '
    + 'настройку или всё срабатывание, вместе с его рабочими действиями. '
    + 'Остальное в эффекте не меняется.',
  clear: 'Убрать',
  clearAll: 'Убрать всё',
  triggerName: 'Срабатывание',
  /** Между названием настройки и тем, что именно задано. */
  detailSeparator: ': ',
  actionsUnavailablePrefix: 'Здесь нет действий: ',
  actionsJoiner: ', ',
  actionsTerminator: '.',
  /** Перед переключателями, которые включают момент срабатывания. */
  switchesPrefix: ` Выберите в шаге «${EFFECT_FORM_STEP_TITLES.trigger}»: `,
  switchesJoiner: ' или ',
  switchesTerminator: '.',
  switchQuoteOpen: '«',
  switchQuoteClose: '»',
} as const;

/** Почему неработающая настройка пропускается — вторая строка плашки. */
export const EFFECT_INERT_FIELD_REASONS: Record<InertEffectField, string> = {
  charges: 'Заряды тратят срабатывания, а здесь эффект их не выполняет.',
  saveOverride:
    'Провал превращает в успех носитель эффекта, а здесь эффект на носителе '
    + 'не лежит.',
  activation: 'Такого способа включения здесь нет.',
  landingCondition:
    'Условие проверяется, когда эффект накладывают, а отсюда его не '
    + 'накладывают.',
  variant: 'Выбор варианта здесь не предлагается.',
  effectTarget:
    'Отсюда эффект так не накладывается: на цель — только ударом или '
    + 'заклинанием, в зону — только заклинанием с областью.',
  aura: 'Аурой эффект отсюда не работает.',
  areaTrigger: 'Вход и выход бывают только у зоны и ауры.',
  areaChoice:
    'Цели выбираются из области, только когда применение ставит шаблон на '
    + 'карту, а здесь его нет.',
  applySave:
    'Спасбросок кидает тот, на кого эффект ложится, а здесь эффект просто '
    + 'лежит на носителе.',
  successOutcome: 'Исход при успехе бывает только у спасброска.',
  damageParts:
    'Урон получает тот, на кого эффект ложится, а здесь эффект ни на кого не '
    + 'ложится.',
  recurringDamage:
    'Каждый ход тикает только эффект, который лежит на существе сам.',
  recurringSave:
    'Повторный спасбросок бывает только у эффекта, который лежит на существе '
    + 'сам.',
  consumeOn:
    'Снимается после атаки только эффект, который лежит на существе сам.',
  pay:
    'Цену платит тот, кто применяет, включает или колдует, а этот эффект '
    + 'действует постоянно — платить некому.',
  duration:
    'Здесь эффект действует, пока есть источник: срок не отсчитывается.',
  conditionImmunities: 'Иммунитет отсюда не действует.',
  triggers: 'Такой момент здесь не наступает.',
};

/**
 * Почему момент срабатывания не наступает. Что переключить, дописывает
 * плашка — только то, что в этом месте есть. Нет в списке — общая причина
 * `EFFECT_INERT_FIELD_REASONS.triggers`.
 */
export const EFFECT_TRIGGER_EVENT_UNAVAILABLE_REASONS: Partial<
  Record<EffectTriggerEvent, string>
> = {
  applied: '«При наложении» бывает, только когда эффект накладывают.',
  activate:
    '«При действии или включении» бывает, только когда эффект включают.',
};

/** Иконка шаблона состояния. */
export const EFFECT_CONDITION_PRESET_ICON = 'tabler:template';

/** Подписи шаблона состояния в шаге «Что меняет» и в меню особых правил. */
export const EFFECT_CONDITION_PRESET_LABELS = {
  title: 'Готовое состояние',
  hint:
    'Отравленный, Ослеплённый и другие состояния: модификаторы и правила '
    + 'заполнятся сами. Спасбросок, урон и длительность останутся как есть.',
  pick: 'Выбрать состояние',
  change: 'Сменить',
  changeHint: 'Заменить модификаторы и особые правила другим состоянием',
  /** Раздел состояний в меню «Готовые» у особых правил. */
  flagMenuGroup: 'Состояния (Отравленный и др.)',
  flagMenuNote: 'Заменит модификаторы и правила эффекта',
} as const;

/** Подписи сворачиваемого раздела «Описание». */
export const EFFECT_DESCRIPTION_LABELS = {
  title: 'Описание',
  placeholder: 'Коротко для подсказки и списка эффектов',
  fillFromSummary: 'Взять из сводки',
  fillFromSummaryHint: 'Заменить описание фразой из сводки сверху',
} as const;

/** Строк в поле описания до того, как оно растянется по тексту. */
export const EFFECT_DESCRIPTION_ROWS = 2;

/** Иконка раскрытия сворачиваемых разделов формы: «Описание», «Для опытных». */
export const EFFECT_SECTION_TOGGLE_ICON = 'tabler:chevron-down';

/** Кнопка раскрытия раздела: стрелка справа и поворот, пока раздел открыт. */
export const EFFECT_SECTION_TOGGLE_UI = {
  trailingIcon:
    'ms-auto transition-transform duration-200 group-data-[state=open]:rotate-180',
} as const;

/** Подписи сворачиваемого раздела «Для опытных». */
export const EFFECT_ADVANCED_LABELS = {
  title: 'Для опытных',
  priorityField: 'Приоритет у модификаторов',
  priorityFieldHint:
    'Порядок, в котором применяются модификаторы. Строки, где приоритет уже '
    + 'задан, показывают его всегда.',
} as const;

/** Подписи шага «Срабатывания». */
export const EFFECT_TRIGGERS_STEP_LABELS = {
  hint:
    'Что эффект делает сам по ходу боя: урон каждый ход, повторный спасбросок, '
    + 'снятие после атаки или своё — «когда → спасбросок → что сделать → сколько '
    + 'раз».',
  empty: 'Срабатываний нет.',
  addTitle: ACTIVE_EFFECT_LABELS.addRow,
  chargesToggle: 'Заряды',
  chargesToggleHint:
    'Сколько раз срабатывания эффекта сработают всего. Каждое сработавшее '
    + 'тратит заряд; зарядов не осталось — эффект молчит. Считаются только у '
    + 'эффекта, который лежит на существе: у ауры и зоны своего экземпляра нет.',
  chargesEndsWhenEmpty: 'Последний заряд снимает эффект',
} as const;

/** Подписи раздела «Варианты на выбор» строки срабатывания. */
export const EFFECT_TRIGGER_VARIANT_LABELS = {
  title: 'Варианты на выбор',
  icon: 'tabler:arrows-split-2',
  hint:
    'Владельцу уйдёт один вопрос «Какой вариант применить?» с пунктом «Не '
    + 'применять». Спасбросок, действия, цена и своё условие — у каждого '
    + 'варианта; событие, получатель, общее условие и предел — общие.',
  empty:
    'Вариантов нет: срабатывание выполняет свои действия. Добавьте варианты, '
    + 'если владелец выбирает ОДИН из эффектов.',
  add: 'Добавить вариант',
  label: 'Подпись',
  edit: 'Настроить',
  editing: 'Настраивается',
  moveUp: 'Выше',
  moveDown: 'Ниже',
  remove: 'Убрать вариант',
  condition: 'Условие варианта',
  conditionEmpty: 'вариант предлагается всегда',
  ownFieldsHint:
    'Спасбросок, действия и цена ниже — выбранного варианта: у срабатывания с '
    + 'вариантами своих нет.',
  titleJoiner: ' — ',
  payHint: 'Цена варианта',
} as const;

/** Подписи строки срабатывания. */
export const EFFECT_TRIGGER_ROW_LABELS = {
  event: 'Когда',
  role: 'Чья атака',
  turnOf: 'Чей ход',
  saveToggle: 'Спасбросок',
  saveAbility: ACTIVE_EFFECT_FORM_LABELS.ability,
  saveAltAbilities: 'Или характеристика (на выбор бросающего)',
  removeConditionFromTypes: 'Наложено существом типа',
  removeConditionFromTypesHint:
    'Снимаются только состояния, наложенные существами этих типов '
    + '(«Рассеивание добра и зла»). Пусто — кем бы ни было наложено',
  removeConditionFromTypesPlaceholder: 'Кем бы ни было наложено',
  saveDc: 'Сл',
  actionsTitle: 'Что сделать',
  actionsEmpty:
    'Добавьте хотя бы одно действие — без него срабатывание не сохранится.',
  addAction: 'Действие',
  removeAction: 'Убрать действие',
  remove: 'Убрать срабатывание',
  gate: 'Исход',
  condition: 'Состояние',
  conditionRounds: 'Раундов',
  conditionRoundsPlaceholder: 'Пока не снимут',
  tag: 'Ключ отметки',
  tagLabel: 'Имя в списке',
  tagLabelPlaceholder: 'Как ключ',
  tagRoundsPlaceholder: 'До начала следующего хода',
  tagInvalid:
    'Ключ — буквы, цифры, «_», «.» и «-»; без годного ключа отметка не сохранится.',
  recipient: 'Кому',
  setHpValue: 'Хитов',
  limitToggle: 'Не чаще',
  limitTimes: 'раз за',
  chanceToggle: 'С броском на шанс',
  chancePercent: '% срабатывания',
  chanceHint:
    'Бросок идёт ПЕРЕД лимитом «не чаще N раз»: неудавшийся шанс — это '
    + 'несостоявшееся срабатывание, и «раз в ход» на него не тратится.',
  conditionKey: 'Какое состояние',
  conditionKeyAny: 'Любое',
  conditionKeyHint: 'Срабатывание слушает только это снятое состояние.',
  advantageIf: 'Преимущество, если',
  disadvantageIf: 'Помеха, если',
  saveModeIfEmpty: 'Без условия — режим не меняется.',
  autoSuccessIf: 'Автоматический успех, если',
  autoFailIf: 'Автоматический провал, если',
  autoOutcomeEmpty: 'Без условия — спасбросок бросается как обычно.',
  moveKind: 'Как двигать',
  moveDistance: 'Футов',
  moveUpTo: 'До стольких футов — выбирает применивший',
  moveUpToHint:
    '«Переместить на расстояние до 10 футов»: применившего спросят, на '
    + 'сколько, с шагом в клетку и вариантом «не двигать». Где спросить некого '
    + '— на все футы.',
  moveFrom: 'От кого',
  moveHint: 'Ядро ставит фишку; препятствия не учитываются',
  areaShiftKind: 'Куда',
  areaShiftHint: 'Сдвигается зона того же каста; форма не меняется',
  areaPointHint:
    'Точку на карте показывает тот, кто нажал кнопку. Расстояние — предел от '
    + 'середины зоны: дальше зона уходит в сторону точки только на него. Кого '
    + 'зона накрыла на новом месте, тот считается вошедшим в неё',
  removeConditionAll: 'Все состояния',
  tempHpAmount: 'Сколько',
  tempHpMode: 'Как',
  reviveHp: 'Хитов',
  reviveFull: 'Полный запас',
  setHpToMax: 'Полный запас',
  restoreWhat: 'Что вернуть',
  restoreLevel: 'Круг',
  restoreCounter: 'Ключ ресурса',
  conditionEscapeToggle: 'Из состояния можно вырваться',
  conditionEscapeHint:
    'У наложенного состояния на листе появится кнопка действия: «опутан… '
    + 'может действием совершить проверку Силы (Атлетика)».',
  conditionFlags: 'Правила, пока состояние лежит',
  conditionFlagsHint:
    'Особые правила сверх самого состояния: «пока цель отравлена, она не '
    + 'может совершать реакции». Снимаются вместе с состоянием.',
  restoreAmount: 'Сколько',
  restoreAmountPlaceholder: '1',
  restoreAmountHint:
    'Число или формула: 2, @paid.slotLevel, max(1, @mod.wis). Пусто — одна '
    + 'единица.',
  restoreSet: 'Установить в это число',
  restoreSetHint:
    'Счётчик не прибавляется, а становится этим числом: новая трата заменяет '
    + 'прежний запас.',
  setHpFormula: 'Хиты формулой',
  setHpFormulaHint:
    'Вместо числа: 5 * @paid.slotLevel, 2 * @classLevel. Пусто — число рядом.',
  durationFormula: 'Срок формулой',
  durationFormulaHint:
    'Число раундов формулой: @paid.hitDice, 1к4, @mod.con. Бросается один '
    + 'раз, при наложении. Пусто — срок числом.',
  dispelMaxLevel: 'До какого круга',
  dispelMaxLevelFormula: 'Круг формулой',
  dispelMaxLevelFormulaHint:
    '«Не выше круга ячейки, которую вы используете» — @castLevel. Пусто — '
    + 'круг числом.',
  dispelMaxLevelFormulaPlaceholder: '@castLevel',
  dispelWithoutLevel: 'И то, у чего круг неизвестен',
  endCastWhose: 'Чей каст',
  conditionEndsOnExit: 'Спадает при выходе из зоны',
  conditionEndsOnExitHint:
    'Состояние уходит, как только существо покинет зону, которая его наложила '
    + '(«Опутанность» от «Паутины»). Вне зоны выходить не из чего — там '
    + 'настройка ничего не делает.',
  conditionLocked: 'Снимает только источник',
  conditionLockedHint:
    'Плитка состояния на листе и действие «снять состояние» его не трогают',
  costHint: 'Ходом распоряжается человек — цена это пометка',
  askToggle: 'Спрашивать разрешения',
  asker: 'У кого спрашивать',
  notifyText: 'Текст сообщения',
  notifyTextPlaceholder: 'Что напомнить человеку',
  notifyTo: 'Кому',
  notifyRoll: 'Бросок к сообщению',
  notifyRollPlaceholder: '1к8',
  notifyRollHint: 'Номер строки таблицы поведения; пусто — без броска',
  restType: 'Какой отдых',
  everyFeet: 'За каждые, фт',
  everyFeetOnce: 'раз за путь',
  saveMode: 'Бросок',
  recurringSaveToggle: 'Повторный спасбросок снимает состояние',
  recurringSaveTiming: 'Когда',
  tagStack: 'Счётчик',
  tagStackHint: 'Повторная отметка прибавляет ступень, а не заменяет прежнюю',
  tagFlags: 'Правила, пока отметка лежит',
  tagFlagsHint:
    'Особые правила на носителе отметки: «цель не может совершать '
    + 'провоцированные атаки до начала своего следующего хода». Снимаются '
    + 'вместе с отметкой.',
  maxHpAmount: 'На сколько',
  maxHpAmountPlaceholder: DEFAULT_MAX_HP_REDUCTION,
  maxHpAmountHint: '@damage — урон события; можно число или кости',
  maxHpRest: 'Максимум вернётся после',
} as const;

/** Момент повторного спасброска наложенного состояния по умолчанию. */
export const DEFAULT_RECURRING_SAVE_TIMING: EffectSaveTiming = 'endOfTurn';

/** События срабатывания в списке. */
export const EFFECT_TRIGGER_EVENT_LABELS: Partial<
  Record<EffectTriggerEvent, string>
> = {
  applied: 'При наложении',
  activate: 'При действии или включении',
  turnStart: 'В начале хода',
  turnEnd: 'В конце хода',
  enter: 'При входе в зону или ауру',
  exit: 'При выходе из зоны или ауры',
  attackRoll: 'При броске атаки',
  damageTaken: 'Когда носитель получает урон',
  healed: 'Когда носителя лечат',
  hpZero: 'Когда хиты носителя падают до 0',
  downedOther: 'Когда носитель сваливает цель',
  damageDealt: 'Когда носитель наносит урон',
  allyHurt: 'Когда на глазах носителя ранят союзника',
  spellCast: 'Когда носитель накладывает заклинание',
  conditionLost: 'Когда с носителя снимается состояние',
  castEnd: 'Когда заклинание заканчивается',
  moved: 'Когда носитель проходит путь',
  rest: 'После отдыха',
};

/** Какой отдых запускает срабатывание. */
export const EFFECT_TRIGGER_REST_LABELS: Record<EffectTriggerRestType, string> =
  {
    long: 'Долгий отдых',
    short: 'Короткий отдых',
    any: 'Любой отдых',
  };

/** После какого отдыха возвращается максимум хитов. */
export const EFFECT_TRIGGER_MAX_HP_REST_LABELS: Record<
  EffectTriggerMaxHpRestEnd,
  string
> = {
  ...EFFECT_TRIGGER_REST_LABELS,
  [MAX_HP_REDUCTION_NEVER_ENDS]: 'Не вернётся сам',
};

/** Обычный спасбросок в выборе режима: поля `mode` нет. */
export const EFFECT_TRIGGER_NORMAL_SAVE_MODE = 'normal';

/** Режим спасброска срабатывания; обычный в данных не пишется. */
export const EFFECT_TRIGGER_SAVE_MODE_LABELS: Record<
  EffectTriggerSaveMode | typeof EFFECT_TRIGGER_NORMAL_SAVE_MODE,
  string
> = {
  [EFFECT_TRIGGER_NORMAL_SAVE_MODE]: 'Обычный',
  advantage: 'С преимуществом',
  disadvantage: 'С помехой',
};

/** Подпись носителя эффекта как получателя или адресата. */
const SUBJECT_ADDRESS_LABEL = 'Носителю эффекта';

/** Подпись наложившего эффект как получателя или адресата. */
const APPLIER_ADDRESS_LABEL = 'Наложившему эффект';

/** Кому достаются действия срабатывания; «другая сторона» — у урона. */
export const EFFECT_TRIGGER_RECIPIENT_LABELS: Record<
  EffectTriggerRecipient,
  string
> = {
  subject: SUBJECT_ADDRESS_LABEL,
  other: 'Тому, кто нанёс урон',
  [APPLIER_TRIGGER_RECIPIENT]: APPLIER_ADDRESS_LABEL,
  [AREA_TRIGGER_RECIPIENT]: 'Всем в радиусе',
  [CHOICE_TRIGGER_RECIPIENT]: 'Выбранным',
};

/** Подписи полей «всем в радиусе». */
export const EFFECT_TRIGGER_AREA_LABELS = {
  radius: 'Радиус, фт',
  template: 'Область',
  templateHint:
    'Шаблон, который ставит на карту нажавший кнопку: «выдохнуть 15-футовый '
    + 'конус». Действия достаются тем, кого он накрыл. Без шаблона — всем в '
    + 'радиусе от фишки носителя.',
  target: 'Кого',
  alliesWithSelf: 'Союзников и носителя',
  allWithSelf: 'Всех и носителя',
} as const;

/** Подписи полей «по выбору». */
export const EFFECT_TRIGGER_CHOICE_LABELS = {
  radius: 'Радиус, фт',
  target: 'Из кого выбирать',
  count: 'Сколько целей',
  condition: 'Условие цели',
  optional: 'Можно отказаться',
  chooser: 'Кто выбирает',
} as const;

/** Кто выбирает получателей. */
export const EFFECT_TRIGGER_CHOOSER_LABELS: Record<
  EffectTriggerChooser,
  string
> = {
  subject: 'Носитель эффекта',
  source: 'Наложивший эффект',
};

/** Подписи вложенного срабатывания наложенного состояния. */
export const EFFECT_TRIGGER_NESTED_LABELS = {
  toggle: 'Своё срабатывание состояния',
  event: 'Когда у состояния',
  action: 'Что делает',
} as const;

/** «Другая сторона» при наложении — кто наложил эффект. */
export const EFFECT_TRIGGER_APPLIED_OTHER_PARTY_LABEL = APPLIER_ADDRESS_LABEL;

/** «Другая сторона» броска атаки по роли носителя. */
export const EFFECT_TRIGGER_ATTACK_OTHER_PARTY_LABELS: Record<
  EffectTriggerAttackRole,
  string
> = {
  attacker: 'Цели атаки',
  target: 'Атакующему',
};

/** Роль в броске атаки. */
export const EFFECT_TRIGGER_ROLE_LABELS: Record<
  EffectTriggerAttackRole,
  string
> = {
  attacker: 'Своя атака',
  target: 'Атака по носителю',
};

/** Чей ход у срабатывания начала и конца хода. */
export const EFFECT_TRIGGER_TURN_OWNER_LABELS: Record<
  EffectTriggerTurnOwner,
  string
> = {
  subject: 'Носителя эффекта',
  source: 'Наложившего эффект',
};

/** Виды действий. */
export const EFFECT_TRIGGER_ACTION_LABELS: Record<
  EffectTriggerActionType,
  string
> = {
  damage: 'Урон или лечение',
  applySelf: 'Наложить сам эффект',
  applyCondition: 'Наложить состояние',
  applyTag: 'Поставить отметку',
  reduceMaxHp: 'Уменьшить максимум хитов',
  setHp: 'Хиты становятся',
  endCast: 'Закончить каст',
  move: 'Переместить',
  moveArea: 'Сдвинуть зону',
  removeCondition: 'Снять состояние',
  tempHp: 'Временные хиты',
  kill: 'Убить',
  revive: 'Вернуть к жизни',
  dropHeld: 'Уронить из рук',
  restore: 'Вернуть ресурс',
  dispel: 'Рассеять заклинания',
  grantInspiration: 'Дать вдохновение',
  notify: 'Сообщить человеку',
  nextStage: 'Следующая ступень',
  removeSelf: 'Снять эффект',
  refreshDuration: 'Продлить срок',
};

/** Иконки видов действий. */
export const EFFECT_TRIGGER_ACTION_ICONS: Record<
  EffectTriggerActionType,
  string
> = {
  damage: 'tabler:flame',
  applySelf: 'tabler:copy',
  applyCondition: 'tabler:mood-sick',
  applyTag: 'tabler:bookmark',
  reduceMaxHp: 'tabler:heart-minus',
  setHp: 'tabler:heart-plus',
  endCast: 'tabler:player-stop',
  move: 'tabler:arrow-big-right-lines',
  moveArea: 'tabler:arrows-move',
  removeCondition: 'tabler:mood-check',
  tempHp: 'tabler:shield-half',
  kill: 'tabler:skull',
  revive: 'tabler:heartbeat',
  dropHeld: 'tabler:hand-off',
  restore: 'tabler:battery-charging',
  dispel: 'tabler:wand-off',
  grantInspiration: 'tabler:star',
  notify: 'tabler:message-2',
  nextStage: 'tabler:stairs-up',
  removeSelf: 'tabler:circle-x',
  refreshDuration: 'tabler:clock-plus',
};

/** Подписи того, кому адресовано сообщение срабатывания. */
export const EFFECT_NOTIFY_TARGET_LABELS: Record<EffectNotifyTarget, string> = {
  subject: SUBJECT_ADDRESS_LABEL,
  source: APPLIER_ADDRESS_LABEL,
};

/** Подписи того, что делает действие с временными хитами. */
export const EFFECT_TEMP_HP_MODE_LABELS: Record<EffectTempHpMode, string> = {
  set: 'Поставить',
  add: 'Прибавить',
  spend: 'Потратить',
};

/** Подписи того, какой ресурс возвращает действие. */
export const EFFECT_RESTORE_KIND_LABELS: Record<EffectRestoreKind, string> = {
  spellSlot: 'Ячейку заклинания',
  counter: 'Ресурс листа',
};

/** Подписи того, чей каст заканчивает действие. */
export const EFFECT_CAST_OWNER_LABELS: Record<EffectCastOwner, string> = {
  self: 'Свой',
  recipient: 'Получателя',
};

/** Подписи того, как двигает действие «Переместить». */
export const EFFECT_TRIGGER_MOVE_KIND_LABELS: Record<
  EffectTriggerMoveKind,
  string
> = {
  push: 'Оттолкнуть',
  pull: 'Притянуть',
  teleport: 'Перенести',
  bring: 'Перенести вплотную к опоре',
  choose: 'Оттолкнуть или притянуть — на выбор применившего',
};

/** Подписи того, как сдвигается зона действием «Сдвинуть зону». */
export const EFFECT_TRIGGER_AREA_SHIFT_KIND_LABELS: Record<
  EffectTriggerAreaShiftKind,
  string
> = {
  away: 'От получателя',
  toward: 'К получателю',
  follow: 'За носителем',
  point: 'В выбранную точку',
};

/** Подписи опоры направления перемещения. */
export const EFFECT_TRIGGER_MOVE_ORIGIN_LABELS: Record<
  EffectTriggerMoveOrigin,
  string
> = {
  source: 'От наложившего',
  subject: 'От носителя',
};

/** Сколько временных хитов у нового действия. */
export const DEFAULT_TRIGGER_TEMP_HP = '5';

/** До какого круга рассеивает новое действие «Рассеять». */
export const DEFAULT_DISPEL_MAX_LEVEL = 3;

/** Текст нового действия «Сообщить», пока автор не написал свой. */
export const DEFAULT_TRIGGER_NOTIFY_TEXT = 'Напоминание';

/**
 * Ключ пункта «любое / все состояния»: в данных это отсутствие ключа
 * состояния. Не пустая строка: пункт списка с пустым значением Reka UI
 * отвергает, и список не открывается. Звёздочкой ключ состояния не бывает —
 * в нём только буквы, цифры, «_», «.» и «-».
 */
export const ANY_CONDITION_KEY = '*';

/** Иконки кнопок строки срабатывания. */
export const EFFECT_TRIGGER_ROW_ICONS = {
  remove: 'tabler:trash',
  removeAction: 'tabler:x',
  addAction: 'tabler:plus',
} as const;

/** Наименьший срок состояния или отметки действия, раундов; 0 — срок по умолчанию. */
export const MIN_TRIGGER_ACTION_ROUNDS = 0;

/** Наименьшее число хитов действия «Хиты становятся». */
export const MIN_SET_HP_VALUE = 0;

/** Исход спасброска, при котором выполняется действие. */
export const EFFECT_TRIGGER_GATE_LABELS: Record<
  EffectTriggerActionGate,
  string
> = {
  failed: 'При провале',
  saved: 'При успехе',
  always: 'Всегда',
};

/** Исход урона: «половина при успехе» — отдельный вариант. */
export const EFFECT_TRIGGER_DAMAGE_HALF_GATE = 'half';

/** Подпись варианта «провал — полный, успех — половина». */
export const EFFECT_TRIGGER_DAMAGE_HALF_LABEL =
  'Провал — полный, успех — половина';

/** Периоды лимита. */
export const EFFECT_TRIGGER_PERIOD_LABELS: Record<
  EffectTriggerLimitPeriod,
  string
> = {
  turn: 'ход',
  round: 'раунд',
  shortRest: 'короткий отдых',
  longRest: 'долгий отдых',
};

/** Готовые срабатывания. */
export const EFFECT_TRIGGER_PRESET_LABELS: Record<EffectTriggerPreset, string> =
  {
    recurringDamage: 'Урон каждый ход',
    recurringSave: 'Повторный спасбросок',
    consumeOn: 'Снять после атаки',
    hpZeroToOne: 'Вместо 0 хитов — 1 хит',
    tagOnDamage: 'Отметка от урона',
    custom: 'Своё…',
  };

/** Иконки готовых срабатываний. */
export const EFFECT_TRIGGER_PRESET_ICONS: Record<EffectTriggerPreset, string> =
  {
    recurringDamage: 'tabler:flame',
    recurringSave: 'tabler:shield-half',
    consumeOn: 'tabler:sword',
    hpZeroToOne: 'tabler:heart-broken',
    tagOnDamage: 'tabler:bookmark',
    custom: 'tabler:plus',
  };

/** Подписи условия срабатывания. */
export const EFFECT_TRIGGER_CONDITION_LABELS = {
  title: ACTIVE_EFFECT_LABELS.changeCondition,
  always: 'Без условия — срабатывает всегда.',
  and: 'и',
  add: ACTIVE_EFFECT_LABELS.changeCondition,
  remove: 'Убрать условие',
  unknown: 'Условие из данных, окно его не знает: срабатывание не сработает',
  knownTags: 'Отметки этого эффекта',
  amount: 'не меньше',
} as const;

/** Виды частей условия срабатывания. */
export const EFFECT_TRIGGER_CONDITION_KIND_LABELS: Record<
  TriggerConditionKind,
  string
> = {
  damageType: 'Урон этого типа',
  damageTypeNot: 'Урон без этого типа',
  damageCritical: 'Критическое попадание',
  damageNotCritical: 'Не критическое попадание',
  selfBloodied: 'Носитель окровавлен (хитов не больше половины)',
  selfWounded: 'Носитель ранен',
  selfCreatureType: 'Носитель — существо типа',
  selfCreatureTypeNot: 'Носитель — не существо типа',
  selfTag: 'На носителе отметка',
  selfTagNot: 'На носителе нет отметки',
  rollAdvantage: 'Атака с преимуществом',
  rollDisadvantage: 'Атака с помехой',
  otherCreatureType: 'Другая сторона — существо типа',
  otherCreatureTypeNot: 'Другая сторона — не существо типа',
  otherMarkedBySelf: 'Другая сторона помечена носителем',
  otherGrappledBySelf: 'Другая сторона схвачена носителем',
  selfHpAtMost: 'У носителя хитов не больше',
  selfHpAtLeast: 'У носителя хитов не меньше',
  selfHpMaxAtMost: 'Максимум хитов носителя не больше',
  selfSizeAtMost: 'Носитель размером не больше',
  selfSizeAtLeast: 'Носитель размером не меньше',
  selfCondition: 'Носитель в состоянии',
  selfConditionNot: 'Носитель не в состоянии',
  selfTagCountAtLeast: 'Отметок на носителе (счётчик)',
  selfTagFromSource: 'На носителе отметка от наложившего',
  selfTagFromSourceNot: 'На носителе нет отметки от наложившего',
  sourceWeaponMastery: 'Атакующий владеет приёмом этого оружия',
  selfTempHpZero: 'У носителя нет временных хитов',
  selfGrounded: 'Носитель не летит',
  selfSpecies: 'Вид носителя (или подтип; список через запятую)',
  selfSpeciesNot: 'Вид носителя — не из списка',
  otherSpecies: 'Вид другой стороны (или подтип; список через запятую)',
  otherSpeciesNot: 'Вид другой стороны — не из списка',
  damageTypeChosen: 'Урон типа из выбора владельца (ключ выбора)',
  otherCreatureTypeChosen:
    'Другая сторона — тип из выбора владельца (ключ выбора)',
  selfAbilityAtMost: 'У носителя характеристика не больше',
  selfAbilityAtLeast: 'У носителя характеристика не меньше',
  otherIsSource: 'Другая сторона — тот, кто наложил эффект',
  otherIsSourceSide: 'Другая сторона — наложивший эффект или его союзник',
  otherBloodied: 'Другая сторона окровавлена (хитов не больше половины)',
  otherHpAtMost: 'У другой стороны хитов не больше',
  damageAtLeast: 'Урон не меньше',
  sourceWithin: 'Наложивший в пределах (фт)',
  attackKind: 'Вид атаки',
  attackAbility: 'Атака считается характеристикой',
  attackLanded: 'Атака попала',
  attackMissed: 'Атака промахнулась',
  attackSneakAttack: 'Атака нанесла урон Скрытой атакой',
  attackFlurry: 'Удар из запаса (Шквал ударов)',
  combatRoundIs: 'Идёт раунд боя',
  combatRoundAtLeast: 'Раунд боя не раньше',
  movementOwn: 'Носитель шёл сам',
  movementForced: 'Носителя переставили (толчок, перенос)',
  selfSeesOther: 'Носитель видит другую сторону',
  selfSeesOtherNot: 'Носитель не видит другую сторону',
  otherSeesSelf: 'Другая сторона видит носителя',
  otherSeesSelfNot: 'Другая сторона не видит носителя',
  selfInDarkness: 'Носитель в темноте',
  selfInLight: 'Носитель на свету',
  otherInDarkness: 'Другая сторона в темноте',
  otherInLight: 'Другая сторона на свету',
  spellVerbal: 'Заклинание с вербальным компонентом',
  selfTurn: 'Идёт ход носителя (вне боя — всегда)',
};

/** Значение новой части условия с выбором. */
export const EFFECT_TRIGGER_CONDITION_DEFAULT_VALUES = {
  damageType: 'fire',
  creatureType: 'humanoid',
  tag: DEFAULT_EFFECT_TAG,
  number: '50',
  size: 'large',
  condition: 'incapacitated',
  ability: 'strength',
  attackKind: 'melee',
  text: '',
} as const satisfies Record<TriggerConditionParameter, string>;

/** Вид новой части условия о виде существа, пока автор не вписал свой. */
const DEFAULT_CONDITION_SPECIES = 'Человек';

/** Ключ выбора новой части условия, пока автор не вписал свой. */
const DEFAULT_CONDITION_CHOICE_KEY = 'choice-key';

/**
 * Значение новой части условия, когда общее по виду выбора не годится: «на
 * раунде 50» бессмысленно, расписание почти всегда — со второго раунда.
 */
export const EFFECT_TRIGGER_CONDITION_KIND_DEFAULT_VALUES: Partial<
  Record<TriggerConditionKind, string>
> = {
  combatRoundIs: '2',
  combatRoundAtLeast: '2',
  // Пустая строка вида не разобралась бы обратно в часть, и поле ввода
  // пропало бы сразу после добавления
  selfSpecies: DEFAULT_CONDITION_SPECIES,
  selfSpeciesNot: DEFAULT_CONDITION_SPECIES,
  otherSpecies: DEFAULT_CONDITION_SPECIES,
  otherSpeciesNot: DEFAULT_CONDITION_SPECIES,
  // Ключ выбора — латиницей: пустой или русский не разобрался бы обратно
  damageTypeChosen: DEFAULT_CONDITION_CHOICE_KEY,
  otherCreatureTypeChosen: DEFAULT_CONDITION_CHOICE_KEY,
};

/** Значение части условия — характеристика: у неё свой порог по умолчанию. */
export const TRIGGER_CONDITION_ABILITY_PARAMETER =
  'ability' satisfies TriggerConditionParameter;

/** Значение части условия — свободная строка: вводится полем, а не выбором. */
export const TRIGGER_CONDITION_TEXT_PARAMETER =
  'text' satisfies TriggerConditionParameter;

/** Значение части условия — ключ отметки: вводится строкой, а не выбором. */
export const TRIGGER_CONDITION_TAG_PARAMETER =
  'tag' satisfies TriggerConditionParameter;

/** Значение части условия — число: вводится полем, а не выбором. */
export const TRIGGER_CONDITION_NUMBER_PARAMETER =
  'number' satisfies TriggerConditionParameter;

/** Значение части условия — список типов существ: выбирается несколько. */
export const TRIGGER_CONDITION_CREATURE_TYPE_PARAMETER =
  'creatureType' satisfies TriggerConditionParameter;

/** Состояние нового действия «Наложить состояние». */
export const DEFAULT_TRIGGER_CONDITION: EffectConditionKey = 'poisoned';

/** Период нового лимита «не чаще N раз». */
export const DEFAULT_TRIGGER_LIMIT_PERIOD: EffectTriggerLimitPeriod = 'turn';

/** Иконка бейджа состояния в шаге «Что меняет». */
export const EFFECT_CONDITION_BADGE_ICON = 'tabler:heart-broken';

/** Иконка кнопки «Не считать состоянием» у бейджа состояния. */
export const EFFECT_CONDITION_REMOVE_ICON = 'tabler:x';
