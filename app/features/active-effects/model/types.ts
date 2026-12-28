/**
 * Модель «Активных эффектов», совместимая с системой Active Effects приложения
 * VTTG (Virtual TTG Club). Одна и та же у всего, что меняет числа на листе
 * персонажа: заклинаний, черт и магических предметов.
 *
 * Структура повторяет `ActiveEffect` системы dnd5e-2024 один-в-один, чтобы
 * экспорт в VTTG был pass-through без преобразования словарей: характеристики
 * хранятся полными именами (`strength`…`charisma`), ключи состояний, режимов и
 * флагов — в тех же строковых значениях, что и в VTTG.
 *
 * Зеркало: dnd5-test-migrate/src/engine/activeEffectTypes.ts
 */

import type { EffectCastRule } from './castRule';
import type { EffectChangeStep } from './changeSteps';
import type {
  WEAPON_ATTACK_ABILITY_KEY,
  WEAPON_DAMAGE_DICE_KEY,
  WEAPON_DAMAGE_TYPE_KEY,
} from './constants';
import type { EffectPaid, EffectPay } from './pay';
import type {
  EffectActionCostSettings,
  EffectAreaChoice,
  EffectTrigger,
} from './triggerTypes';

/** Характеристика D&D 5e (полное имя — словарь VTTG). */
export type EffectAbility =
  | 'strength'
  | 'dexterity'
  | 'constitution'
  | 'intelligence'
  | 'wisdom'
  | 'charisma';

/** Режим применения числового изменения (change). */
export type EffectChangeMode =
  | 'add'
  | 'multiply'
  | 'override'
  | 'upgrade'
  | 'downgrade'
  | 'custom';

/** Источник эффекта: чем он выдан — заклинанием, предметом, особенностью. */
export type EffectOrigin =
  | 'item'
  | 'spell'
  | 'feature'
  | 'condition'
  | 'manual'
  | 'area';

/**
 * Ключи источников — единственное место, где они перечислены значениями:
 * отсюда их берут и редактор-хозяин в `origin`, и подписи справочника, и разбор
 * загруженного эффекта. `Record<EffectOrigin, EffectOrigin>` держит набор в
 * согласии с типом: новый источник в юнионе не даст собраться, пока его не
 * заведут и здесь.
 */
export const EFFECT_ORIGIN = {
  spell: 'spell',
  item: 'item',
  feature: 'feature',
  condition: 'condition',
  manual: 'manual',
  area: 'area',
} as const satisfies Record<EffectOrigin, EffectOrigin>;

/** Тип длительности эффекта. */
export type EffectDurationType =
  | 'permanent'
  | 'rounds'
  | 'minutes'
  | 'hours'
  | 'days'
  | 'turn'
  | 'special';

/** Чей ход прекращает точную длительность `turn`. */
export type EffectTurnAnchor = 'carrier' | 'source';

/** Момент хода якоря, в который истекает точная длительность `turn`. */
export type EffectTurnTiming = 'start' | 'end';

/**
 * Триггер «сгорания» одноразового эффекта на броске атаки.
 *
 * - `carrierAttack` — снять, когда НОСИТЕЛЬ совершает бросок атаки (помеха
 *   ровно на одну следующую атаку: Злая насмешка, Луч слабости);
 * - `attackOnCarrier` — снять, когда по НОСИТЕЛЮ совершают бросок атаки
 *   (преимущество следующей атаки по цели: Направляющий снаряд).
 */
export type EffectAttackTrigger = 'carrierAttack' | 'attackOnCarrier';

/** Ключ состояния D&D 5e (PHB 2024). */
export type EffectConditionKey =
  | 'blinded'
  | 'bloodied'
  | 'charmed'
  | 'deafened'
  | 'exhaustion'
  | 'frightened'
  | 'grappled'
  | 'hidden'
  | 'incapacitated'
  | 'invisible'
  | 'paralyzed'
  | 'petrified'
  | 'poisoned'
  | 'prone'
  | 'restrained'
  | 'stunned'
  | 'surprised'
  | 'unconscious';

/**
 * Куда доставляется эффект:
 * - `self` (по умолчанию) — на носителе;
 * - `target` — на цели при попадании атакой или задетой заклинанием;
 * - `zone` — в зону, которую заклинание оставляет на месте шаблона; на
 *   заклинателе и на целях каста не действует.
 */
export type EffectTarget = 'self' | 'target' | 'zone';

/** Кого задевает аура. */
export type EffectAuraTarget = 'allies' | 'enemies' | 'all';

/** Триггер срабатывания эффекта области/ауры. */
export type EffectAreaTrigger = 'stay' | 'enter' | 'exit';

/** Что делает успешный спасбросок при наложении эффекта. */
export type EffectSaveOutcome = 'negate' | 'half';

/** Моменты периодического спасброска: начало или конец хода носителя. */
export const EFFECT_SAVE_TIMINGS = ['startOfTurn', 'endOfTurn'] as const;

/** Момент периодического спасброска/урона. */
export type EffectSaveTiming = (typeof EFFECT_SAVE_TIMINGS)[number];

/**
 * Как эффект начинает действовать: `use` — накладывается применением
 * источника (зелье, стрела, кнопка «Применить»), `toggle` — включается
 * переключателем («Ярость»).
 */
export const EFFECT_ACTIVATION_MODES = ['use', 'toggle'] as const;

/** Способ применения или включения эффекта. */
export type EffectActivationMode = (typeof EFFECT_ACTIVATION_MODES)[number];

/** Способы применения по имени: редакторы-хозяева ссылаются на них, не на строку. */
export const EFFECT_ACTIVATION_MODE = {
  use: 'use',
  toggle: 'toggle',
} as const satisfies Record<EffectActivationMode, EffectActivationMode>;

/** Сколько тратит применение или включение без поля `amount`. */
export const DEFAULT_ACTIVATION_AMOUNT = 1;

/** Наименьшая дальность применения в футах; меньше — это касание. */
export const MIN_ACTIVATION_RANGE = 1;

/** Чем платят ходом за применение или включение. */
export const EFFECT_ACTIVATION_COSTS = ['action', 'bonus', 'reaction'] as const;

/** Трата хода на применение или включение: действие, бонусное, реакция. */
export type EffectActivationCost = (typeof EFFECT_ACTIVATION_COSTS)[number];

/** Формы области применения — те же, что у шаблона заклинания. */
export const EFFECT_USE_AREA_SHAPES = [
  'cone',
  'circle',
  'ray',
  'rect',
] as const;

/** Форма области применения. */
export type EffectUseAreaShape = (typeof EFFECT_USE_AREA_SHAPES)[number];

/** Форма области, у которой есть ширина, — линия. */
const USE_AREA_SHAPE_WITH_WIDTH: EffectUseAreaShape = 'ray';

/**
 * Есть ли у формы области ширина: её задают только линии.
 *
 * @param shape форма области.
 * @returns `true` для линии.
 */
export function useAreaHasWidth(
  shape: EffectUseAreaShape | undefined,
): boolean {
  return shape === USE_AREA_SHAPE_WITH_WIDTH;
}

/** Наименьший размер и ширина области применения, фт. */
export const MIN_EFFECT_USE_AREA_SIZE = 1;

/** Самая большая область применения, фт. */
export const MAX_EFFECT_USE_AREA_SIZE = 1000;

/**
 * Область применения эффекта: шаблон, который применивший ставит на карту, как
 * у заклинания с областью. Эффекты «на цели» получают все, кого шаблон накрыл;
 * эффект «в зону» остаётся зоной на месте шаблона.
 */
export interface EffectUseArea {
  /** Форма: конус, сфера, линия или куб. */
  shape: EffectUseAreaShape;
  /** Размер в футах: длина конуса и линии, радиус сферы, сторона куба. */
  size: number;
  /** Ширина линии в футах. */
  width?: number;
}

/** Применение или включение эффекта. */
export interface EffectActivation {
  /** Накладывается применением или включается переключателем. */
  mode: EffectActivationMode;
  /**
   * Счётчик листа VTTG (ключ счётчика класса: `rages`), который тратит
   * применение или включение; нет — ничего не тратит (у предмета тратятся его
   * заряды).
   */
  counter?: string;
  /** Сколько тратится со счётчика; нет — одна единица. */
  amount?: number;
  /**
   * Имя включения у переключателя: переключатели владельца с одним ресурсом и
   * одним именем — одно включение («Ярость» класса и её копии в умениях
   * подклассов). Пока горит один, включение другого его гасит и ресурс не
   * тратит. Нет — переключатель сам по себе. Пишется только у `toggle`.
   */
  exclusive?: string;
  /**
   * Дальность применения «на цель» в футах: «Божественная искра» — на
   * существо в пределах 30 фт. Нет — касание, и цель дальше 5 фт игрок
   * берёт только с разрешения ведущего.
   */
  range?: number;
  /**
   * Трата хода: «бонусным действием произнесите командное слово». Запрещённая
   * трата («нет бонусных действий») применение и включение не пускает, а
   * сделанная — пишется в счёт хода («Замедление»). Выключение ничего не
   * стоит. Нет — ход не тратится.
   */
  cost?: EffectActivationCost;
  /**
   * Область применения: шаблон на карте вместо выбора одной цели («выдохом в
   * конусе 30 футов»). Только у применения.
   */
  area?: EffectUseArea;
  /**
   * Применение требует концентрации, как заклинание («Дар медузы»):
   * применивший получает метку концентрации, прежняя концентрация кончается,
   * а с концом этой снимается наложенное. Только у применения.
   */
  concentration?: true;
}

/**
 * Как выбирается вариант группы: тем, кто бросает (`choose` — один, `multi` —
 * один или несколько: «выберите 1 или несколько типов существ»), или случаем.
 */
export const EFFECT_VARIANT_PICKS = ['choose', 'random', 'multi'] as const;

/** Выбор варианта эффекта. */
export type EffectVariantPick = (typeof EFFECT_VARIANT_PICKS)[number];

/** Выбор без поля `pick`: вариант называет тот, кто бросает. */
export const DEFAULT_EFFECT_VARIANT_PICK: EffectVariantPick = 'choose';

/** Вариант эффекта в группе альтернатив. */
export interface EffectVariant {
  /** Ключ группы: эффекты с одним ключом — альтернативы. */
  group: string;
  /** Подпись варианта в выборе и в чате. */
  label: string;
  /** Как выбирается вариант группы; нет — называет тот, кто бросает. */
  pick?: EffectVariantPick;
}

/**
 * Цель части урона/лечения внутри эффекта.
 * `selected` — выбранная цель, `self` — носитель, `choose` — отдельная цель.
 */
export type EffectDamagePartTarget = 'selected' | 'self' | 'choose';

/** Тип урона (ключ словаря VTTG, lowercase). */
export type EffectDamageType =
  | 'slashing'
  | 'piercing'
  | 'bludgeoning'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'thunder'
  | 'poison'
  | 'acid'
  | 'necrotic'
  | 'radiant'
  | 'force'
  | 'psychic';

/** Вид лечения части: `@heal` — хиты, `@heal.temp` — временные хиты. */
export type EffectHealKind = 'hp' | 'temp';

/** Одна часть урона/лечения эффекта (подмножество DamagePart из VTTG). */
export interface EffectDamagePart {
  /** Формула (напр. "2к8@dmg.poison", "1к4@heal"). */
  formula: string;
  /** Тип урона (для лечения не используется). */
  type?: string;
  /** Цель части (по умолчанию `selected`). */
  target?: EffectDamagePartTarget;
  /** Применять часть только если по носителю нанесён урон (больше нуля). */
  requiresDamage?: boolean;
}

/** Ключи, которые заменяют свойства оружия, а не прибавляют число. */
export type WeaponOverrideKey =
  | typeof WEAPON_DAMAGE_DICE_KEY
  | typeof WEAPON_ATTACK_ABILITY_KEY
  | typeof WEAPON_DAMAGE_TYPE_KEY;

/**
 * Строка библиотеки подсказок формы эффекта: значение, условие, ключ или
 * особое правило. Зеркало `EffectLibrarySuggestion` из VTTG.
 *
 * Раздел и пояснение нужны автору, который придумывает эффект сам: по одному
 * названию `@castLevel` не понять, что он живёт только у заклинаний, а
 * `steps(…)` без примера не найти вовсе.
 */
export interface EffectLibrarySuggestion {
  /** Что подставится в поле. */
  value: string;
  /** Название строки. */
  label: string;
  /** Раздел библиотеки — подпись, по которой строки собираются вместе. */
  section: string;
  /** Где работает и как дописать под себя; нет — хватает названия. */
  hint?: string;
}

/** Строка библиотеки до того, как ей назначен раздел. */
export type UnsectionedLibrarySuggestion = Omit<
  EffectLibrarySuggestion,
  'section'
>;

/** Одно числовое изменение, вносимое эффектом. */
export interface EffectChange {
  /** Какой параметр модифицировать (напр. "armorClass", "ability.strength"). */
  key: string;
  /** Как модифицировать. */
  mode: EffectChangeMode;
  /** Числовое значение или формула с @-переменными. */
  value: string;
  /** Опциональное условие (напр. "roll.hasAdvantage === true"). */
  condition?: string;
  /**
   * Шаг: значение растёт или убывает со временем («−1 к броскам за каждый
   * следующий ход, до −5»). Работает только у плоского числа — см.
   * `changeSteps.ts`.
   */
  step?: EffectChangeStep;
  /** Приоритет применения (меньше = раньше, по умолчанию 20). */
  priority: number;
}

/** Длительность эффекта. */
export interface EffectDuration {
  type: EffectDurationType;
  /** Начальное количество единиц (для rounds/minutes/hours/days). */
  value?: number;
  /** Оставшееся количество (для rounds, декрементируется в VTTG). */
  remaining?: number;
  /** Чей ход прекращает эффект при `type: 'turn'` (по умолчанию `carrier`). */
  turnAnchor?: EffectTurnAnchor;
  /** Момент хода якоря при `type: 'turn'` (по умолчанию `end`). */
  turnTiming?: EffectTurnTiming;
}

/** Настройки ауры эффекта. */
export interface EffectAura {
  /** Радиус в футах. */
  radius: number;
  /** Кого задевает аура. */
  target: EffectAuraTarget;
  /** Применяется ли эффект к создателю ауры. */
  applyToSelf: boolean;
  /** Отображать ли радиус ауры на сцене. */
  visible?: boolean;
  /**
   * Радиус формулой от носителя («10 фт, на 18-м уровне — 30» пишется
   * `10 + 20 * floor(@classLevel / 18)`). VTTG считает её при сборе аур и
   * кладёт результат в `radius`.
   */
  radiusFormula?: string;
  /** Аура гаснет, пока носитель недееспособен («Аура защиты»). */
  whileCapable?: true;
}

/** Спасбросок при наложении эффекта (в момент попадания атакой/областью). */
export interface EffectSave {
  ability: EffectAbility;
  /** Сложность (`0` = Сл источника: заклинателя, действия, оружия). */
  dc: number;
  /**
   * Сл формулой по владельцу эффекта: «8 + @prof + @mod.str», `@spellDc` — Сл
   * его заклинаний. VTTG считает её по тому, чей это эффект; не посчиталась —
   * бросают против `dc`.
   */
  dcFormula?: string;
  /**
   * Ещё характеристики на выбор цели: «спасбросок Силы или Ловкости». Цель
   * бросает лучшей из названных.
   */
  altAbilities?: EffectAbility[];
  /**
   * Сл — итог проверки навыка применившего: «совершите проверку Харизмы
   * (Запугивание); спасбросок Мудрости со Сл, равной результату вашей
   * проверки». Проверку бросает применивший при применении эффекта; `dc`
   * остаётся запасным числом там, где проверки нет (каст заклинания).
   */
  dcSkill?: string;
  onSuccess: EffectSaveOutcome;
  /**
   * Согласная цель не бросает: «Согласная цель может не совершать спасбросок».
   * В окне броска VTTG появляется «Не сопротивляюсь» — решает владелец цели, а
   * не тот, кто накладывает.
   */
  allowWilling?: true;
  /**
   * Бросок общий с другими эффектами той же атаки или действия: цель бросает
   * один раз. У действия со своим спасброском VTTG берёт его бросок, иначе —
   * бросок эффектов с той же характеристикой и Сл.
   */
  shared?: true;
  /**
   * Порог провала: «если цель проваливает спасбросок на 5 или больше». Провал
   * слабее — эффект не срабатывает; нет поля — хватает любого провала.
   */
  failBy?: number;
}

/** Наименьший порог провала спасброска. */
export const MIN_SAVE_FAIL_BY = 1;

/** Наибольший порог провала спасброска. */
export const MAX_SAVE_FAIL_BY = 20;

/** Порог, с которого начинается новая настройка: «на 5 или больше». */
export const DEFAULT_SAVE_FAIL_BY = 5;

/** Больше характеристик на выбор у одного спасброска не бывает. */
export const MAX_SAVE_ALT_ABILITIES = 5;

/** Кто может действовать, чтобы снять эффект. */
export const EFFECT_ESCAPE_ACTORS = ['self', 'adjacent', 'any'] as const;

/**
 * Носитель эффекта, существо рядом с ним или любой из них («цель или существо
 * в пределах досягаемости могут действием…»).
 */
export type EffectEscapeActor = (typeof EFFECT_ESCAPE_ACTORS)[number];

/** В какой роли существо действует, чтобы снять эффект. */
export const EFFECT_ESCAPE_ROLES = ['self', 'adjacent'] as const;

/** Действует сам носитель или существо рядом с ним. */
export type EffectEscapeRole = (typeof EFFECT_ESCAPE_ROLES)[number];

/** Режим броска проверки «вырваться», заданный самим эффектом. */
export const EFFECT_ESCAPE_ROLL_MODES = ['advantage', 'disadvantage'] as const;

/** Преимущество или помеха на проверку «вырваться». */
export type EffectEscapeRollMode = (typeof EFFECT_ESCAPE_ROLL_MODES)[number];

/** Больше навыков на выбор у одной проверки «вырваться» не бывает. */
export const MAX_ESCAPE_SKILLS = 6;

/** Наименьшая своя Сл навыка: меньше — у навыка Сл проверки. */
export const MIN_ESCAPE_SKILL_DC = 1;

/** Кто действует без поля `by`: сам носитель. */
export const DEFAULT_ESCAPE_ACTOR: EffectEscapeActor = 'self';

/** Что даёт успех действия «вырваться». */
export const EFFECT_ESCAPE_OUTCOMES = [
  'removeSelf',
  'removeCondition',
] as const;

/**
 * Итог успеха: снять сам эффект или только наложенное им состояние
 * (эффект-источник остаётся и может наложить состояние снова).
 */
export type EffectEscapeOutcome = (typeof EFFECT_ESCAPE_OUTCOMES)[number];

/** Что даёт успех без поля `onSuccess`: снимается сам эффект. */
export const DEFAULT_ESCAPE_OUTCOME: EffectEscapeOutcome = 'removeSelf';

/**
 * Действие, снимающее эффект: «существо может действием совершить проверку
 * Силы (Атлетика) Сл 14 и вырваться».
 *
 * Сл 0 — Сл источника, как и у остальных полей Сл. Своего источника у эффекта
 * из компендиума нет, поэтому нулевая Сл в VTTG не превращается в проверку
 * против нуля — кнопка честно отказывается действовать.
 */
export interface EffectEscape extends EffectActionCostSettings {
  /** Кто может действовать; нет — сам носитель. */
  by?: EffectEscapeActor;
  /** Проверка навыка; нет — действие снимает эффект без броска. */
  check?: EffectEscapeCheck;
  /** Что даёт успех; нет — снимается сам эффект. */
  onSuccess?: EffectEscapeOutcome;
  /**
   * Состояние, которое носитель получает после освобождения: «при успехе цель
   * извлекается и получает состояние лежащий ничком».
   */
  onSuccessApply?: string;
  /**
   * Урон носителю при провале проверки: «каждая неудачная проверка наносит
   * пойманному 1 колющий урон». Тип урона — полем `type`, как его читает VTTG.
   */
  onFailDamage?: EffectDamagePart[];
  /** Подпись кнопки; нет — «Вырваться». */
  label?: string;
}

/**
 * Навык на выбор у проверки «вырваться»: правило захвата 2024 — «Атлетика или
 * Акробатика», у кандалов у каждого навыка своя Сл, у водного элементаля сам
 * схваченный бросает любой из двух, а сосед — только Атлетику.
 */
export interface EffectEscapeSkillOption {
  /** Ключ навыка словаря VTTG (`athletics`). */
  skill: string;
  /** Своя Сл этого навыка; нет — Сл проверки. */
  dc?: number;
  /** Кому навык доступен; нет — всем, кто может действовать. */
  by?: EffectEscapeRole;
  /** Пометка варианта: «воровскими инструментами». */
  label?: string;
}

/** Проверка навыка, снимающая эффект. */
export interface EffectEscapeCheck {
  /**
   * Ключ навыка словаря VTTG (`athletics`). При списке `skills` — его первый
   * навык: по этому полю проверку читают версии VTTG, которые списка не знают.
   */
  skill: string;
  /** Сложность; 0 — Сл источника. */
  dc: number;
  /** Сл формулой по наложившему: «8 + @prof + @mod.str» захвата. */
  dcFormula?: string;
  /** Навыки на выбор того, кто вырывается. Нет поля — один навык `skill`. */
  skills?: EffectEscapeSkillOption[];
  /**
   * Преимущество или помеха самой проверки: «проверки для освобождения от
   * этого состояния совершаются с помехой» (Мимик). Складывается с флагами
   * бросающего по обычному правилу — преимущество и помеха гасятся.
   */
  mode?: EffectEscapeRollMode;
}

/** Самая длинная подпись ступени и кнопки «вырваться». */
export const MAX_EFFECT_STAGE_LABEL_LENGTH = 100;

/** Больше ступеней у одного эффекта не бывает. */
export const MAX_EFFECT_STAGES = 10;

/**
 * Ступень эффекта: свой набор модификаторов и флагов.
 *
 * Правила с нарастающей бедой («Проклятие гибельного старения») описывают
 * ступени словами, а переводит на следующую — человек. Ступени лежат у эффекта
 * списком, а `changes` и `flags` эффекта переписываются из действующей ступени
 * (`applyEffectStage`): так конвейер листа VTTG о ступенях не знает вовсе.
 */
export interface EffectStage {
  /** Подпись ступени: «Ступень 2 — скорость вдвое меньше». */
  label: string;
  /** Модификаторы ступени. */
  changes: EffectChange[];
  /** Флаги ступени. */
  flags: string[];
}

/** Наибольшее число зарядов у эффекта. */
export const MAX_EFFECT_CHARGES = 99;

/** Наименьший запас зарядов эффекта. */
export const MIN_EFFECT_CHARGES = 1;

/** Сколько зарядов у нового блока зарядов. */
export const DEFAULT_EFFECT_CHARGES = 3;

/** Заряды эффекта: сколько раз ещё сработают его срабатывания. */
export interface EffectCharges {
  /** Сколько зарядов было при наложении. */
  max: number;
  /** Сколько осталось. */
  current: number;
  /** Последний заряд снимает эффект; нет — эффект остаётся пустым. */
  endsWhenEmpty?: true;
}

/** Анимации света эффекта — те же, что у света фишки VTTG. */
export const EFFECT_LIGHT_ANIMATIONS = [
  'none',
  'pulse',
  'flicker',
  'torch',
  'strobe',
] as const;

/** Анимация света эффекта; `none` в данных не пишется — это ровный свет. */
export type EffectLightAnimation = (typeof EFFECT_LIGHT_ANIMATIONS)[number];

/** Ровный свет: анимации нет, поле `animation` не пишется. */
export const EFFECT_LIGHT_STEADY_ANIMATION: EffectLightAnimation = 'none';

/** Радиус света «нет света»: поле очищено, фт. */
export const MIN_EFFECT_LIGHT_FEET = 0;

/** Дальше этого радиуса свет эффекта не бывает, фт. */
export const MAX_EFFECT_LIGHT_FEET = 1000;

/**
 * Свет, который излучает носитель, пока эффект действует («Корона света»:
 * яркий 30 фт и тусклый ещё 30).
 */
export interface EffectLight {
  /** Радиус яркого света, фт. */
  bright: number;
  /**
   * Тусклый свет ЗА ярким, фт — как в тексте правил: «и тусклый ещё на 20
   * фт». Дальний край света — `bright + dim`.
   */
  dim: number;
  /** Цвет `#rrggbb`; нет — белый. */
  color?: string;
  /** Анимация; нет — ровный свет. */
  animation?: EffectLightAnimation;
}

/** На какой отдых восстанавливается «провал в успех» своим счётчиком. */
export const SAVE_OVERRIDE_PERIODS = ['shortRest', 'longRest'] as const;

/** Период своего счётчика «провал в успех»: день — это долгий отдых. */
export type SaveOverridePeriod = (typeof SAVE_OVERRIDE_PERIODS)[number];

/** Меньше одного раза за период «провал в успех» не бывает. */
export const MIN_SAVE_OVERRIDE_USES = 1;

/** Больше раз за период «провал в успех» не бывает. */
export const MAX_SAVE_OVERRIDE_USES = 20;

/** Свой счётчик «провал в успех»: N раз до отдыха. */
export interface EffectSaveOverrideLimit {
  /** Сколько раз за период. */
  max: number;
  /** До какого отдыха. */
  per: SaveOverridePeriod;
}

/**
 * «Провал спасброска — вместо этого успех» за ресурс: «Легендарное
 * сопротивление» (3/день), черты и предметы игроков. Платит своим счётчиком
 * носителя (`limit`) либо ресурсом листа (`counter`); задано оба — платит
 * ресурс листа.
 */
export interface EffectSaveOverride {
  /** Своим счётчиком: N раз за период. */
  limit?: EffectSaveOverrideLimit;
  /** Ресурс листа VTTG (ключ счётчика класса: `luck`), тратится по единице. */
  counter?: string;
}

/** Периодический спасбросок для снятия эффекта. */
export interface EffectRecurringSave {
  ability: EffectAbility;
  /** Сложность (`0` = подставить Сл кастера при наложении в VTTG). */
  dc: number;
  /**
   * Сл формулой по владельцу эффекта: «8 + @prof + @mod.str», `@spellDc` — Сл
   * его заклинаний. VTTG считает её по тому, чей это эффект; не посчиталась —
   * бросают против `dc`.
   */
  dcFormula?: string;
  timing: EffectSaveTiming;
}

/** Периодический урон (DoT): наносится каждый ход, пока эффект активен. */
export interface EffectRecurringDamage {
  damageParts: EffectDamagePart[];
  timing: EffectSaveTiming;
  /**
   * Спасбросок против урона на каждом тике: провал — полный урон, успех — по
   * `onSuccess` (без урона или половина). Эффект при этом остаётся — снимает
   * его только `recurringSave`. `dc === 0` — Сл заклинателя.
   */
  save?: EffectSave;
}

/** Активный эффект — полная структура VTTG `ActiveEffect`. */
export interface ActiveEffect {
  /** Уникальный идентификатор эффекта. */
  id: string;
  /** Название эффекта. */
  name: string;
  /** Описание эффекта. */
  description: string;
  /** Путь к иконке (формат tabler:icon-name). */
  icon?: string;
  /** Отключён ли эффект (временно деактивирован, но не удалён). */
  disabled: boolean;
  /** Источник эффекта. */
  origin: EffectOrigin;
  /** ID объекта-источника. */
  originId?: string;
  /**
   * Прежний признак переноса с предмета. Движок VTTG его не читает — у
   * надетого предмета переносятся все эффекты, — но в данных поле остаётся.
   */
  transfer: boolean;
  /** Длительность эффекта. */
  duration: EffectDuration;
  /** Числовые модификаторы. */
  changes: EffectChange[];
  /** Булевы флаги (помеха, преимущество, иммунитеты и т.д.). */
  flags: string[];
  /** Настройки ауры (если эффект транслируется на других). */
  aura?: EffectAura;
  /** Триггер для эффектов области/ауры. */
  areaTrigger?: EffectAreaTrigger;
  /**
   * «На выбор из тех, кто в области»: кого из накрытых шаблоном задевает
   * применение. Правило одно на заклинание, действие существа или применение
   * с областью; нет — задеты все, кого накрыл шаблон.
   */
  areaChoice?: EffectAreaChoice;
  /** Куда доставляется эффект (`self` по умолчанию). */
  effectTarget?: EffectTarget;
  /** Ключ стандартного состояния D&D 5e, если эффект его представляет. */
  conditionKey?: EffectConditionKey;
  /** Спасбросок при наложении. */
  applySave?: EffectSave;
  /** Накладывать эффект-состояние даже при успешном спасброске. */
  applyOnSuccess?: boolean;
  /**
   * Накладывать эффект ТОЛЬКО при успешном спасброске и не накладывать при
   * провале — зеркало `applyOnSuccess`. Нужно заклинаниям с разными исходами
   * «успех/провал» (Луч слабости).
   */
  applyOnSuccessOnly?: boolean;
  /**
   * Одноразовость на броске атаки: эффект «сгорает» после первого подходящего
   * броска, не дожидаясь конца длительности. Не задан — эффект живёт по
   * обычной длительности.
   */
  consumeOn?: EffectAttackTrigger;
  /** Урон при наложении эффекта. */
  damageParts?: EffectDamagePart[];
  /** Периодический спасбросок для снятия эффекта. */
  recurringSave?: EffectRecurringSave;
  /** Периодический урон (DoT). */
  recurringDamage?: EffectRecurringDamage;
  /**
   * Срабатывания, которых не выражают старые поля (урон каждый ход, повторный
   * спасбросок, снятие после атаки): лимит «раз в ход», состояние на ходу,
   * ход источника. Старые поля читаются как срабатывания `legacy.*` —
   * `collectEffectTriggers` (`triggers.ts`).
   */
  triggers?: EffectTrigger[];
  /**
   * Состояния, к которым эффект даёт иммунитет носителю (напр. Окаменевший
   * даёт иммунитет к Отравлению).
   */
  conditionImmunities?: EffectConditionKey[];
  /** Степень Истощения (1–6), если `conditionKey === 'exhaustion'`. */
  exhaustionLevel?: number;
  /**
   * Условие наложения: эффект ложится, только если оно выполнено. Строка
   * словаря срабатываний на событии «при наложении»: субъект — тот, на кого
   * ложится эффект, другая сторона — кто накладывает; `source.weaponMastery` —
   * атакующий владеет приёмом оружия («Опрокидывание»). Считается до урона
   * этого удара.
   */
  landingCondition?: string;
  /**
   * Вариант: из эффектов одной группы ложится один — выбранный при касте или
   * случайный («Глухота/слепота», «Лучи глаз»).
   */
  variant?: EffectVariant;
  /**
   * Условие броска: эффект не входит в числа листа и действует только в
   * бросках, где условие выполнено, — флагами и прибавками. Строка словаря
   * модификаторов (`EFFECT_CONDITION_EXPR_SUGGESTIONS`): «Тактика стаи» —
   * `target.allyAdjacent`, «Защита от добра и зла» —
   * `incoming.attackerCreatureType === "fiend"`.
   */
  rollCondition?: string;
  /**
   * Применение или включение: эффект не действует сам, пока источник не
   * применили («Зелье лечения», «Стрела +1») или эффект не включили
   * («Ярость»). Нет поля — действует постоянно.
   */
  activation?: EffectActivation;
  /**
   * Цена ресурсом: что тратит тот, кто применяет, включает или колдует, —
   * ячейку, кости хитов, счётчик листа, заряды предмета, вдохновение. У
   * эффекта заклинания это цена каста сверх ячейки («потратьте две Кости
   * Хитов, иначе заклинание провалится»), у применения и переключателя — цена
   * кнопки. Не хватает ресурса — применение, включение и каст не состоятся.
   */
  pay?: EffectPay;
  /**
   * Что потрачено ценой: числа токенов `@paid.*`. Проставляет VTTG при оплате;
   * редактор поле не показывает, но при сохранении не стирает.
   */
  paid?: EffectPaid;
  /**
   * Заряды эффекта: сколько раз ещё сработают его срабатывания. Каждое
   * сработавшее тратит один заряд; зарядов не осталось — срабатывания молчат.
   * Считаются только у эффекта, который лежит на существе.
   */
  charges?: EffectCharges;
  /**
   * Сохранённый бросок: формула, которую VTTG бросает ОДИН раз — при
   * наложении. Результат подставляется вместо `@roll` во все формулы эффекта
   * и дальше не меняется («Вибрирующие жидкости»).
   */
  savedRoll?: string;
  /**
   * Срок формулой: «1к4» раунда у «Замешательства». Бросается один раз, при
   * наложении, и уезжает числом в `duration.value`. Задаётся вместо числа
   * срока, не вместе с ним.
   */
  durationFormula?: string;
  /**
   * Состояния, которые эффект ПОДАВЛЯЕТ, не снимая: «Свобода перемещения»
   * гасит Опутанного, а когда кончится, состояние снова действует.
   */
  suppressConditions?: string[];
  /**
   * Действие, снимающее эффект: кнопка «Вырваться» на вкладке «Эффекты»
   * листа. Без поля кнопки нет.
   */
  escape?: EffectEscape;
  /**
   * Срок по ходу — до конца ТЕКУЩЕГО хода: «скорость 0 до конца текущего
   * хода». Эффект, наложенный в ход якоря, обычно живёт до конца его
   * СЛЕДУЮЩЕГО хода; с этим полем он кончается с концом этого же хода.
   * Наложенный вне хода якоря — как всегда: до конца его ближайшего хода.
   */
  turnCurrent?: true;
  /**
   * Складывается с одноимёнными: повторное наложение не заменяет прежнее, а
   * ложится рядом («урон кумулятивный», «каждое попадание — ещё −1 к КД»).
   * Без поля действует общее правило: из одноимённых остаётся самый сильный по
   * кругу каста, при равной силе новый обновляет прежний.
   */
  stackable?: true;
  /**
   * Правило каста носителя, пока эффект на нём: лимит круга ячейки и провал
   * каста шансом или спасброском.
   */
  castRule?: EffectCastRule;
  /**
   * Ступени эффекта: каждая со своими `changes` и `flags`. Перевод на
   * следующую переписывает их у эффекта — конвейер листа о ступенях не знает.
   */
  stages?: EffectStage[];
  /** Какая ступень действует сейчас; нет — первая (0). */
  stageIndex?: number;
  /**
   * «Провал спасброска — вместо этого успех» за ресурс: после проваленного
   * спасброска владельцу носителя предлагают преуспеть, пока есть чем
   * заплатить.
   */
  saveOverride?: EffectSaveOverride;
  /** Свет, который излучает носитель, пока эффект действует. */
  light?: EffectLight;
}

/**
 * Накладывается ли эффект только применением источника.
 *
 * @param effect эффект.
 * @returns `true` для `activation.mode === 'use'`.
 */
export function isUseActivatedEffect(
  effect: Pick<ActiveEffect, 'activation'>,
): boolean {
  return effect.activation?.mode === 'use';
}

/**
 * Включают ли эффект переключателем.
 *
 * @param effect эффект.
 * @returns `true` для `activation.mode === 'toggle'`.
 */
export function isToggleActivatedEffect(
  effect: Pick<ActiveEffect, 'activation'>,
): boolean {
  return effect.activation?.mode === 'toggle';
}

/**
 * Спит ли эффект: выключен или ждёт применения. Спящий эффект лежит на листе
 * или предмете, но не действует — ни числами, ни флагами.
 *
 * @param effect эффект.
 * @returns `true`, если эффект сейчас не действует.
 */
export function isEffectDormant(
  effect: Pick<ActiveEffect, 'disabled' | 'activation'>,
): boolean {
  return effect.disabled || isUseActivatedEffect(effect);
}

/**
 * Эффект, который ложится на лист из умения, черты или предмета: с применением
 * или включением — выключенным. Переключаемый включают руками, шаблон
 * применения не действует никогда. Зеркало `withActivationDefaults` системы.
 *
 * @param effect эффект записи.
 * @returns эффект для листа.
 */
export function withActivationDefaults(effect: ActiveEffect): ActiveEffect {
  return effect.activation ? { ...effect, disabled: true } : effect;
}

/** Приоритет по умолчанию для нового изменения. */
export const DEFAULT_EFFECT_CHANGE_PRIORITY = 20;

/** Иконка эффекта по умолчанию. */
export const DEFAULT_EFFECT_ICON = 'tabler:sparkles';

/** Ключ нового изменения по умолчанию: класс доспеха меняют чаще всего. */
export const DEFAULT_EFFECT_CHANGE_KEY = 'armorClass';

/** Значение нового изменения по умолчанию. */
export const DEFAULT_EFFECT_CHANGE_VALUE = '1';

/** Создаёт пустое числовое изменение. */
export function createEmptyEffectChange(): EffectChange {
  return {
    key: DEFAULT_EFFECT_CHANGE_KEY,
    mode: 'add',
    value: DEFAULT_EFFECT_CHANGE_VALUE,
    condition: '',
    priority: DEFAULT_EFFECT_CHANGE_PRIORITY,
  };
}

/** Цель части урона без поля: выбранная цель. */
export const DEFAULT_EFFECT_DAMAGE_PART_TARGET: EffectDamagePartTarget =
  'selected';

/** Создаёт пустую часть урона эффекта. */
export function createEmptyEffectDamagePart(): EffectDamagePart {
  return {
    formula: '',
    target: DEFAULT_EFFECT_DAMAGE_PART_TARGET,
  };
}

/** Флаг по умолчанию для нового элемента списка флагов. */
export const DEFAULT_EFFECT_FLAG = 'vision.blinded';

/**
 * Читает число из поля формы: число как есть, строку с числом — числом.
 *
 * Поле ввода числа отдаёт пустую строку, когда его очистили, а без
 * модификатора `.number` — строку с числом.
 *
 * @param value значение поля ввода.
 * @returns число либо `undefined` для пустого, нечислового ввода и `NaN`.
 */
export function parseFormNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }

  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  const numericValue = Number(trimmed);

  return trimmed === '' || !Number.isFinite(numericValue)
    ? undefined
    : numericValue;
}
