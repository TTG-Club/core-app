/**
 * Значения строк, которые задают словом из списка или костью, а не формулой:
 * замены свойств оружия — кость урона, характеристика атаки и тип урона
 * («Дубинка», безоружный удар) — и тип урона заклинаний на выбор, тип
 * существа. Зеркало `getWeaponOverrideValueOptions`, `getChangeValueOptions`,
 * `validateChangeOptionValue` и `describeChangeOptionValue` из
 * `weaponOverrides.ts` VTTG. Расчёт замен по оружию сайту не нужен — его делает
 * лист VTTG.
 */

import {
  ACTIVE_EFFECT_LABELS,
  EFFECT_ABILITY_OPTIONS,
  EFFECT_CREATURE_CATEGORY_OPTIONS,
  EFFECT_DAMAGE_TYPE_OPTIONS,
  isCreatureTypeChangeKey,
  isMultiOptionValueKey,
  isOptionValueKey,
  SNEAK_ATTACK_SAVE_DOUBLE_KEY,
  SPELL_DAMAGE_TYPE_KEY,
  splitWeaponOverrideList,
  WEAPON_ATTACK_ABILITY_KEY,
  WEAPON_DAMAGE_TYPE_KEY,
  WEAPON_OWN_DAMAGE_TYPE_LABEL,
  WEAPON_OWN_DAMAGE_TYPE_VALUE,
  WEAPON_SPELL_ABILITY_LABEL,
  WEAPON_SPELL_ABILITY_VALUE,
} from './constants';

/** Пункт выбора значения замены. */
export interface WeaponOverrideValueOption {
  value: string;
  label: string;
}

/** Буква кости в значении замены. */
const DICE_LETTER_PATTERN = /[кдd]/i;

/** Соединитель подписей значений списка. */
const WEAPON_OVERRIDE_LIST_LABEL_JOINER = ', ';

/**
 * Значения на выбор у замены свойства оружия. Характеристика и тип урона —
 * закрытые списки: формулой их не задать, и опечатка молча оставила бы оружие
 * при своих. «Свой тип оружия» есть только у типа урона оружия: в списке он
 * оставляет бьющему выбор своего типа.
 *
 * @param key ключ строки эффекта.
 * @returns пункты выбора либо `undefined`, если значение набирают сами.
 */
export function getWeaponOverrideValueOptions(
  key: string,
): WeaponOverrideValueOption[] | undefined {
  if (key === WEAPON_ATTACK_ABILITY_KEY) {
    return [
      {
        value: WEAPON_SPELL_ABILITY_VALUE,
        label: WEAPON_SPELL_ABILITY_LABEL,
      },
      ...EFFECT_ABILITY_OPTIONS,
    ];
  }

  if (key === WEAPON_DAMAGE_TYPE_KEY) {
    return [
      ...EFFECT_DAMAGE_TYPE_OPTIONS,
      {
        value: WEAPON_OWN_DAMAGE_TYPE_VALUE,
        label: WEAPON_OWN_DAMAGE_TYPE_LABEL,
      },
    ];
  }

  return undefined;
}

/**
 * Значения на выбор у строки, чьё значение — слово из списка: замены свойств
 * оружия, тип урона заклинаний, характеристика спасброска «Смертельного
 * удара» и тип существа (один тип, ключом справочника).
 *
 * @param key ключ строки эффекта.
 * @returns пункты выбора либо `undefined`, если значение набирают сами.
 */
export function getChangeValueOptions(
  key: string,
): WeaponOverrideValueOption[] | undefined {
  if (key === SNEAK_ATTACK_SAVE_DOUBLE_KEY) {
    return EFFECT_ABILITY_OPTIONS;
  }

  if (isCreatureTypeChangeKey(key)) {
    return EFFECT_CREATURE_CATEGORY_OPTIONS;
  }

  return key === SPELL_DAMAGE_TYPE_KEY
    ? EFFECT_DAMAGE_TYPE_OPTIONS
    : getWeaponOverrideValueOptions(key);
}

/**
 * Пункты значения строки: у характеристики и типа урона оружия — список через
 * запятую, у остальных — одно слово целиком.
 *
 * @param key ключ строки.
 * @param changeValue значение строки.
 * @returns пункты значения по порядку.
 */
function splitChangeOptionValue(key: string, changeValue: string): string[] {
  return isMultiOptionValueKey(key)
    ? splitWeaponOverrideList(changeValue)
    : [changeValue.trim()];
}

/**
 * Ошибка значения строки, которое задают словом из списка или костью (замена
 * свойства оружия, тип урона заклинаний), — подписью под полем окна эффекта.
 * У характеристики и типа урона оружия проверяется каждый пункт списка.
 *
 * @param key ключ строки.
 * @param changeValue значение строки.
 * @returns текст ошибки либо `undefined`.
 */
export function validateChangeOptionValue(
  key: string,
  changeValue: string,
): string | undefined {
  if (!isOptionValueKey(key)) {
    return undefined;
  }

  const valueOptions = getChangeValueOptions(key);

  if (valueOptions) {
    const values = splitChangeOptionValue(key, changeValue);

    const isKnown = values.every((entry) =>
      valueOptions.some((valueOption) => valueOption.value === entry),
    );

    return values.length > 0 && isKnown
      ? undefined
      : ACTIVE_EFFECT_LABELS.changeWeaponOptionError;
  }

  return DICE_LETTER_PATTERN.test(changeValue)
    ? undefined
    : ACTIVE_EFFECT_LABELS.changeWeaponDiceError;
}

/**
 * Подпись значения из списка («Заклинательная характеристика», «Силовое
 * поле») у замены свойства оружия и типа урона заклинаний. Список читается
 * «лучшая из: Сила, Ловкость» у характеристики и «на выбор: …» у типа урона.
 *
 * @param key ключ строки.
 * @param changeValue значение строки.
 * @returns подпись либо `undefined`, если хоть один пункт не из списка.
 */
export function describeChangeOptionValue(
  key: string,
  changeValue: string,
): string | undefined {
  const valueOptions = getChangeValueOptions(key);

  if (!valueOptions) {
    return undefined;
  }

  const values = splitChangeOptionValue(key, changeValue);

  const labels = values.flatMap((entry) => {
    const label = valueOptions.find(
      (valueOption) => valueOption.value === entry,
    )?.label;

    return label === undefined ? [] : [label];
  });

  if (labels.length === 0 || labels.length !== values.length) {
    return undefined;
  }

  const joinedLabels = labels.join(WEAPON_OVERRIDE_LIST_LABEL_JOINER);

  if (labels.length === 1) {
    return joinedLabels;
  }

  return key === WEAPON_ATTACK_ABILITY_KEY
    ? `${ACTIVE_EFFECT_LABELS.changeWeaponListBestOf}${joinedLabels}`
    : `${ACTIVE_EFFECT_LABELS.changeWeaponListChoiceOf}${joinedLabels}`;
}
