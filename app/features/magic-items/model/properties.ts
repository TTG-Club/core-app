/**
 * Свойства магического предмета для блока на странице раздела.
 *
 * Структуру мастерская описывает бонусами, частями урона и механикой, а
 * страница показывает её строками «название — значение». Собираем их здесь, а
 * не в шаблоне: правил хватает на несколько ветвлений, и в разметке они
 * читались бы хуже.
 */

import type { MagicItemBaseWeapon } from './base-weapon';
import type { MagicItemDetailResponse } from './detail';

import { uniq } from 'es-toolkit';

import {
  DAMAGE_FORMULA_DICE_SYMBOL,
  DAMAGE_FORMULA_TAG_PREFIX,
  DAMAGE_TYPE_LABELS,
  describeDamageFormulaCreatureTypes,
  getDamageFormulaTypes,
  isHealingDamageFormula,
  listDamageFormulaCreatureTypes,
  parseDamageFormulaDice,
  parseDamageFormulaFlat,
} from '~ui/damage-formula';

import {
  MAGIC_ITEM_BONUS_NONE,
  MAGIC_ITEM_DAMAGE_PHRASES,
  MAGIC_ITEM_DAMAGE_UNTYPED_PHRASE,
  MAGIC_ITEM_HEALING_FORMS,
  MAGIC_ITEM_PROPERTY_DASH,
  MAGIC_ITEM_PROPERTY_LABELS,
  MAGIC_ITEM_PROPERTY_PHRASES,
  MAGIC_ITEM_PROPERTY_REPLACED_DASH,
  MAGIC_ITEM_RANGED_WEAPON_PROPERTIES,
  MAGIC_ITEM_RECHARGE_EVENT_OPTIONS,
  MAGIC_ITEM_TEMP_HEALING_FORMS,
  MAGIC_ITEM_WEAPON_MASTERIES,
  MAGIC_ITEM_WEAPON_PROPERTIES,
} from './constants';

/** Строка блока свойств: название и готовое к показу значение. */
export interface MagicItemPropertyRow {
  /** Ключ строки для `v-for`. */
  key: string;

  label: string;

  /**
   * Значение по строкам. Почти у всех свойств строка одна; у дополнительного
   * урона их столько, сколько разных бросков.
   */
  lines: Array<string>;

  /** Значение записано разметкой сайта: в нём ссылки на глоссарий. */
  hasMarkup?: boolean;
}

/** Бросок дополнительного урона и те, кому он достаётся. */
interface ExtraDamageCaption {
  /** Урон словами: «2к6 излучение». */
  damageLabel: string;
  /** Ключи типов существ; пусто — урон достаётся любой цели. */
  creatureTypes: Array<string>;
}

/**
 * Склеивает величину урона с его типом: «2к6 огненный».
 *
 * Тип урона — со строчной: это нарицательное слово в середине строки, а не
 * название. Справочник хранит его с прописной для списков и заголовков.
 *
 * @param amount величина урона: кости или число.
 * @param damageType ключ типа урона справочника; '' — типа нет.
 * @returns подпись урона.
 */
function joinDamageLabel(amount: string, damageType: string): string {
  const damageTypeLabel = DAMAGE_TYPE_LABELS[damageType] ?? '';

  return [amount, damageTypeLabel.toLowerCase()].filter(Boolean).join(' ');
}

/**
 * Часть урона в читаемом виде: «2к6 огненный», у плоского урона —
 * «1 колющий». Формулу сложнее разобрать нельзя — такую показываем как есть,
 * чтобы не потерять её вовсе.
 *
 * @param formula формула части урона.
 * @returns подпись части урона; `undefined` — формулу разобрать нельзя.
 */
function formatParsedDamagePart(formula: string): string | undefined {
  const dice = parseDamageFormulaDice(formula);

  if (dice) {
    const notation = `${dice.diceCount}${DAMAGE_FORMULA_DICE_SYMBOL}${dice.diceFaces}`;
    const bonus = dice.bonus === 0 ? '' : getFormattedBonus(dice.bonus);

    return joinDamageLabel(`${notation}${bonus}`, dice.type);
  }

  const flat = parseDamageFormulaFlat(formula);

  return flat ? joinDamageLabel(String(flat.amount), flat.type) : undefined;
}

/**
 * Часть урона в читаемом виде; неразобранная формула остаётся как есть.
 *
 * @param formula формула части урона.
 * @returns подпись части урона.
 */
function formatDamagePart(formula: string): string {
  return formatParsedDamagePart(formula) ?? formula;
}

/**
 * Величина части: кости «2к6+1» или число «30»; `undefined` — формула сложнее.
 *
 * @param formula формула части урона.
 * @returns величина части без типа урона.
 */
function formatDamageAmount(formula: string): string | undefined {
  const dice = parseDamageFormulaDice(formula);

  if (dice) {
    const notation = `${dice.diceCount}${DAMAGE_FORMULA_DICE_SYMBOL}${dice.diceFaces}`;
    const bonus = dice.bonus === 0 ? '' : getFormattedBonus(dice.bonus);

    return `${notation}${bonus}`;
  }

  const flat = parseDamageFormulaFlat(formula);

  return flat ? String(flat.amount) : undefined;
}

/**
 * Часть дополнительного урона или лечения словами: «1к6 урона холодом»,
 * «30 хитов», «5 временных хитов». Вид части задают токены формулы:
 * `@heal` — лечение, `@heal.temp` — временные хиты, иначе — урон с типом из
 * `@dmg.*`.
 *
 * @param formula формула части.
 * @returns подпись части; `undefined` — формулу разобрать нельзя.
 */
function formatExtraDamagePart(formula: string): string | undefined {
  const amount = formatDamageAmount(formula);

  if (amount === undefined) {
    return undefined;
  }

  if (isHealingDamageFormula(formula)) {
    const forms = formula.includes(`${DAMAGE_FORMULA_TAG_PREFIX}heal.temp`)
      ? MAGIC_ITEM_TEMP_HEALING_FORMS
      : MAGIC_ITEM_HEALING_FORMS;

    // Число склоняет слово, кости читаются как «сколько-то хитов».
    const word = /^\d+$/.test(amount)
      ? getPlural(Number(amount), forms)
      : forms[2];

    return `${amount} ${word}`;
  }

  const [damageType] = getDamageFormulaTypes(formula);

  const phrase =
    (damageType && MAGIC_ITEM_DAMAGE_PHRASES[damageType])
    || MAGIC_ITEM_DAMAGE_UNTYPED_PHRASE;

  return `${amount} ${phrase}`;
}

/**
 * Подпись части дополнительного урона. Типы существ читаются только у
 * разобранной формулы: сложную показываем как есть, и её токены видны сами.
 *
 * @param formula формула части урона.
 * @returns урон словами и типы существ, которым он достаётся.
 */
function toExtraDamageCaption(formula: string): ExtraDamageCaption {
  const damageLabel = formatExtraDamagePart(formula);

  return {
    damageLabel: damageLabel ?? formula,
    creatureTypes:
      damageLabel === undefined ? [] : listDamageFormulaCreatureTypes(formula),
  };
}

/**
 * Один ли это урон по разным типам существ. Урон любой цели не склеивается:
 * две такие части — это действительно два броска.
 *
 * @param firstCaption подпись части урона.
 * @param secondCaption подпись другой части урона.
 * @returns `true`, если урон совпал и обе части ограничены типом существа.
 */
function isSameTypedDamage(
  firstCaption: ExtraDamageCaption,
  secondCaption: ExtraDamageCaption,
): boolean {
  return (
    firstCaption.damageLabel === secondCaption.damageLabel
    && firstCaption.creatureTypes.length > 0
    && secondCaption.creatureTypes.length > 0
  );
}

/**
 * Склеивает одинаковый урон по разным типам существ в одну подпись: «2к6
 * излучением по исчадиям» и «2к6 излучением по нежити» — это один бросок, а не
 * два, и двумя строками он читался бы как 4к6.
 *
 * @param captions подписи частей урона в порядке частей.
 * @returns подписи без повторов одного урона по типам существ.
 */
function mergeExtraDamageCaptions(
  captions: Array<ExtraDamageCaption>,
): Array<ExtraDamageCaption> {
  return captions.reduce<Array<ExtraDamageCaption>>(
    (mergedCaptions, caption) => {
      const hasSameDamage = mergedCaptions.some((mergedCaption) =>
        isSameTypedDamage(mergedCaption, caption),
      );

      if (!hasSameDamage) {
        return [...mergedCaptions, caption];
      }

      return mergedCaptions.map((mergedCaption) =>
        isSameTypedDamage(mergedCaption, caption)
          ? {
              ...mergedCaption,
              creatureTypes: uniq([
                ...mergedCaption.creatureTypes,
                ...caption.creatureTypes,
              ]),
            }
          : mergedCaption,
      );
    },
    [],
  );
}

/**
 * Строки дополнительного урона: «2к6 излучение – по исчадиям и нежити».
 *
 * @param formulas формулы частей урона.
 * @returns по строке на каждый разный бросок.
 */
function getExtraDamageLines(formulas: Array<string>): Array<string> {
  return mergeExtraDamageCaptions(formulas.map(toExtraDamageCaption)).map(
    (caption) =>
      [
        caption.damageLabel,
        describeDamageFormulaCreatureTypes(caption.creatureTypes),
      ]
        .filter(Boolean)
        .join(MAGIC_ITEM_PROPERTY_PHRASES.recipientJoiner),
  );
}

/**
 * Основной урон немагической основы: «1к6 дробящий (булава)», у универсального
 * оружия — «1к8 рубящий, двумя руками 1к10 рубящий (длинный меч)». Название
 * основы — со строчной: «булава» здесь вид оружия, а не имя предмета.
 *
 * @param baseWeapon урон основы.
 * @returns значение строки основного урона.
 */
function formatBaseWeaponDamage(baseWeapon: MagicItemBaseWeapon): string {
  const versatileDamage = baseWeapon.versatileFormula
    ? `${MAGIC_ITEM_PROPERTY_PHRASES.versatilePrefix}${formatDamagePart(baseWeapon.versatileFormula)}`
    : '';

  const damageLabel = [
    formatDamagePart(baseWeapon.damageFormula),
    versatileDamage,
  ]
    .filter(Boolean)
    .join(MAGIC_ITEM_PROPERTY_PHRASES.listJoiner);

  return baseWeapon.name
    ? `${damageLabel}${MAGIC_ITEM_PROPERTY_PHRASES.baseNamePrefix}${baseWeapon.name.toLowerCase()}${MAGIC_ITEM_PROPERTY_PHRASES.baseNameSuffix}`
    : damageLabel;
}

/**
 * Ссылка на статью глоссария в разметке сайта.
 *
 * @param label текст ссылки.
 * @param glossaryUrl слаг статьи.
 * @returns разметка ссылки.
 */
function toGlossaryMarkup(label: string, glossaryUrl: string): string {
  return `{@glossary ${label}|url:${glossaryUrl}}`;
}

/**
 * Свойства основы одной строкой: «Лёгкое, метательное (дистанция 20/60)».
 * С прописной пишется только первое. Незнакомый ключ пропускаем: названия у
 * него нет, а сам ключ читателю ничего не скажет.
 *
 * @param baseWeapon параметры основы.
 * @returns разметка строки; пустая строка — свойств нет.
 */
function formatBaseWeaponProperties(baseWeapon: MagicItemBaseWeapon): string {
  return baseWeapon.properties
    .flatMap((propertyKey) => {
      const property = MAGIC_ITEM_WEAPON_PROPERTIES[propertyKey];

      return property ? [{ ...property, propertyKey }] : [];
    })
    .map(({ label, glossaryUrl, propertyKey }, propertyIndex) => {
      const propertyLink = toGlossaryMarkup(
        propertyIndex === 0 ? label : label.toLowerCase(),
        glossaryUrl,
      );

      const hasRange =
        baseWeapon.range !== ''
        && MAGIC_ITEM_RANGED_WEAPON_PROPERTIES.includes(propertyKey);

      return hasRange
        ? `${propertyLink}${MAGIC_ITEM_PROPERTY_PHRASES.rangePrefix}${baseWeapon.range}${MAGIC_ITEM_PROPERTY_PHRASES.rangeSuffix}`
        : propertyLink;
    })
    .join(MAGIC_ITEM_PROPERTY_PHRASES.listJoiner);
}

/**
 * Строки немагической основы: урон, свойства и оружейный приём. Магическое
 * оружие сохраняет их все, а в описании раздела их обычно нет.
 *
 * @param baseWeapon параметры основы.
 * @returns строки блока свойств.
 */
function getBaseWeaponRows(
  baseWeapon: MagicItemBaseWeapon,
): Array<MagicItemPropertyRow> {
  const properties = formatBaseWeaponProperties(baseWeapon);
  const mastery = MAGIC_ITEM_WEAPON_MASTERIES[baseWeapon.mastery];

  return [
    {
      key: 'baseDamage',
      label: MAGIC_ITEM_PROPERTY_LABELS.baseDamage,
      lines: [formatBaseWeaponDamage(baseWeapon)],
    },
    ...(properties
      ? [
          {
            key: 'weaponProperties',
            label: MAGIC_ITEM_PROPERTY_LABELS.weaponProperties,
            lines: [properties],
            hasMarkup: true,
          },
        ]
      : []),
    ...(mastery
      ? [
          {
            key: 'weaponMastery',
            label: MAGIC_ITEM_PROPERTY_LABELS.weaponMastery,
            lines: [toGlossaryMarkup(mastery.label, mastery.glossaryUrl)],
            hasMarkup: true,
          },
        ]
      : []),
  ];
}

/**
 * Пассивные свойства для показа: длинное тире текста заменяется на тире блока.
 * Текст пишут руками, и тире в нём длинное, а строки, которые блок собирает
 * сам, идут с коротким.
 *
 * @param passive текст пассивных свойств.
 * @returns текст с тире блока свойств.
 */
function formatPassiveProperties(passive: string): string {
  return passive.replaceAll(
    MAGIC_ITEM_PROPERTY_REPLACED_DASH,
    MAGIC_ITEM_PROPERTY_DASH,
  );
}

/** Название события восстановления зарядов; '' — событие не задано. */
function getRechargeEventLabel(event: string | undefined): string {
  return (
    MAGIC_ITEM_RECHARGE_EVENT_OPTIONS.find((option) => option.value === event)
      ?.label ?? ''
  );
}

/**
 * Строки блока свойств магического предмета.
 *
 * @param magicItem деталь магического предмета.
 * @param baseWeapon параметры немагической основы; без них основы нет или она ещё
 *   не загружена.
 * @returns строки блока; пустой список — структуры у записи нет.
 */
export function getMagicItemPropertyRows(
  magicItem: MagicItemDetailResponse,
  baseWeapon?: MagicItemBaseWeapon,
): MagicItemPropertyRow[] {
  const rows: MagicItemPropertyRow[] = [];

  // Основа идёт первой: бонусы и дополнительный урон ложатся поверх неё.
  if (baseWeapon) {
    rows.push(...getBaseWeaponRows(baseWeapon));
  }

  const bonuses = magicItem.bonuses;

  if (bonuses) {
    const bonusRows = [
      {
        key: 'attack',
        label: MAGIC_ITEM_PROPERTY_LABELS.attack,
        value: bonuses.attack,
      },
      {
        key: 'damage',
        label: MAGIC_ITEM_PROPERTY_LABELS.damage,
        value: bonuses.damage,
      },
      {
        key: 'armorClass',
        label: MAGIC_ITEM_PROPERTY_LABELS.armorClass,
        value: bonuses.armorClass,
      },
    ];

    for (const bonus of bonusRows) {
      if (bonus.value !== MAGIC_ITEM_BONUS_NONE) {
        rows.push({
          key: bonus.key,
          label: bonus.label,
          lines: [getFormattedBonus(bonus.value)],
        });
      }
    }
  }

  const damageParts = (magicItem.damageParts ?? []).filter((part) =>
    part.formula.trim(),
  );

  if (damageParts.length) {
    rows.push({
      key: 'extraDamage',
      label: MAGIC_ITEM_PROPERTY_LABELS.extraDamage,
      lines: getExtraDamageLines(
        damageParts.map((damagePart) => damagePart.formula.trim()),
      ),
    });
  }

  const resource = magicItem.mechanics?.resource;
  const maxCharges = resource?.maxCharges ?? 0;

  if (maxCharges > 0) {
    rows.push({
      key: 'charges',
      label: MAGIC_ITEM_PROPERTY_LABELS.charges,
      lines: [String(maxCharges)],
    });

    const eventLabel = getRechargeEventLabel(resource?.rechargeEvent);

    const recharge = [resource?.recharge?.trim() ?? '', eventLabel]
      .filter(Boolean)
      .join(' ');

    if (recharge) {
      rows.push({
        key: 'recharge',
        label: MAGIC_ITEM_PROPERTY_LABELS.recharge,
        lines: [recharge],
      });
    }

    // Расход в один заряд повторять незачем: это значение по умолчанию.
    if ((resource?.cost ?? 0) > 1) {
      rows.push({
        key: 'chargeCost',
        label: MAGIC_ITEM_PROPERTY_LABELS.chargeCost,
        lines: [String(resource?.cost)],
      });
    }
  }

  const passive = magicItem.mechanics?.passive?.trim();

  if (passive) {
    rows.push({
      key: 'passive',
      label: MAGIC_ITEM_PROPERTY_LABELS.passive,
      lines: [formatPassiveProperties(passive)],
    });
  }

  const traits = [
    magicItem.focus ? MAGIC_ITEM_PROPERTY_LABELS.focus : '',
    magicItem.adamantine ? MAGIC_ITEM_PROPERTY_LABELS.adamantine : '',
  ].filter(Boolean);

  if (traits.length) {
    rows.push({
      key: 'traits',
      label: MAGIC_ITEM_PROPERTY_LABELS.traits,
      lines: [traits.join(MAGIC_ITEM_PROPERTY_PHRASES.listJoiner)],
    });
  }

  return rows;
}
