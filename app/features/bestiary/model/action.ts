import type { ActiveEffect, EffectFormContext } from '~active-effects/model';
import type { DamageFormulaPart } from '~ui/damage-formula';

import type { CreatureDamageAlternative } from './damageAlternatives';

import { AbilityKey } from '~/shared/types';
import {
  EFFECT_FORM_CONTEXT,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
} from '~active-effects/model';
import {
  normalizeDamageFormulaParts,
  parseLoadedDamageFormulaParts,
} from '~ui/damage-formula';

import {
  normalizeCreatureDamageAlternatives,
  parseLoadedCreatureDamageAlternatives,
} from './damageAlternatives';

/**
 * Тип атаки записи существа — словарь сайта. В VTTG он переводится в тип
 * дальности: рукопашная и «рукопашная или дальнобойная» уезжают `melee`.
 */
export type CreatureAttackType = 'MELEE' | 'MELEE_OR_RANGE' | 'RANGE';

/**
 * Место эффектов записи боевого блока: у черты существа эффект лежит на нём
 * самом (пассив или аура), у действия, реакции, легендарного действия и
 * эффекта логова — ложится на цель.
 */
export type CreatureEffectContext = Extract<
  EffectFormContext,
  'creatureAction' | 'creatureTrait'
>;

/** Списки записей боевого блока в состоянии формы существа. */
export type CreatureActionListKey =
  | 'traits'
  | 'actions'
  | 'bonusActions'
  | 'reactions'
  | 'legendary'
  | 'mythic'
  | 'lair';

/**
 * Место эффектов записей каждого списка боевого блока. Одна карта на форму и
 * на сохранение: иначе список мог бы показывать эффекты черты, а сохраняться
 * как действие — с другой допустимой Сл.
 */
export const CREATURE_ACTION_EFFECT_CONTEXTS = {
  traits: EFFECT_FORM_CONTEXT.creatureTrait,
  actions: EFFECT_FORM_CONTEXT.creatureAction,
  bonusActions: EFFECT_FORM_CONTEXT.creatureAction,
  reactions: EFFECT_FORM_CONTEXT.creatureAction,
  legendary: EFFECT_FORM_CONTEXT.creatureAction,
  mythic: EFFECT_FORM_CONTEXT.creatureAction,
  lair: EFFECT_FORM_CONTEXT.creatureAction,
} as const satisfies Record<CreatureActionListKey, CreatureEffectContext>;

/**
 * Что спасбросок цели делает с уроном: успех вдвое уменьшает его (`HALF`),
 * снимает (`NONE`), исход разбирает ведущий (`SPECIAL`) либо провал удваивает
 * урон (`DOUBLE`, «Смертельный удар»).
 */
export type CreatureSaveEffect = 'HALF' | 'NONE' | 'SPECIAL' | 'DOUBLE';

/** Спасбросок записи: характеристика и Сл плоским числом. */
export interface CreatureSavingThrow {
  ability: AbilityKey | undefined;
  dc: number | undefined;
}

/** Область воздействия записи — та же форма, что у заклинания. */
export interface CreatureAreaOfEffect {
  type: string | undefined;
  value1: number | undefined;
  value2: number | undefined;
}

/**
 * Боевая механика записи существа: действия, реакции, умения, эффекта логова.
 *
 * Тот же по смыслу объект, что `SpellEffect` у заклинания. До него бэкенд
 * выуживал бросок атаки, урон, спасбросок и область регулярками из текста
 * описания — здесь всё это задано числами.
 *
 * Формулы существа плоские: модификатор уже вшит в число («1к8 + 3»), токены
 * `@mod.*`, `@prof`, `@level` и `@classLevel` VTTG считает ошибкой — у существа
 * нет ни характеристик листа, ни уровня в классе.
 */
export interface CreatureActionEffect {
  attackType: CreatureAttackType | undefined;
  attackBonus: number | undefined;

  /**
   * Автопопадание: запись наносит урон сразу, без броска атаки и спасброска
   * цели. Тот же флаг, что `autoHit` у действия существа в системе VTTG.
   */
  autoHit: boolean;

  reach: number | undefined;
  rangeNormal: number | undefined;
  rangeLong: number | undefined;
  damageParts: Array<DamageFormulaPart>;

  /**
   * Урон «или»: другие наборы частей, каждый заменяет основной урон целиком.
   * См. `damageAlternatives.ts`.
   */
  damageAlternatives: Array<CreatureDamageAlternative>;

  savingThrows: Array<CreatureSavingThrow>;
  saveEffect: CreatureSaveEffect | undefined;
  areaOfEffect: CreatureAreaOfEffect;

  /**
   * Типы урона старых данных. Формой не показываются: они нужны разбору
   * описания на бэкенде как подсказка о типе урона. Возятся сквозь форму,
   * чтобы круг «открыл — сохранил» их не стёр у записей, которым механику ещё
   * не завели.
   */
  damageTypes: Array<string>;

  activeEffects: Array<ActiveEffect>;
}

/**
 * Создаёт пустую боевую механику записи.
 *
 * @returns механика без заполненных полей.
 */
export function createEmptyCreatureActionEffect(): CreatureActionEffect {
  return {
    attackType: undefined,
    attackBonus: undefined,
    autoHit: false,
    reach: undefined,
    rangeNormal: undefined,
    rangeLong: undefined,
    damageParts: [],
    damageAlternatives: [],
    savingThrows: [],
    saveEffect: undefined,
    areaOfEffect: {
      type: undefined,
      value1: undefined,
      value2: undefined,
    },
    damageTypes: [],
    activeEffects: [],
  };
}

const ATTACK_TYPES: Array<CreatureAttackType> = [
  'MELEE',
  'RANGE',
  'MELEE_OR_RANGE',
];

const SAVE_EFFECTS: Array<CreatureSaveEffect> = [
  'HALF',
  'NONE',
  'SPECIAL',
  'DOUBLE',
];

const ABILITY_KEYS: Array<AbilityKey> = Object.values(AbilityKey);

/** Схема механики из «сырого» ответа: битое поле не должно ронять соседние. */
const loadedActionEffectSchema = z
  .object({
    attackType: z.string().nullish().catch(null),
    attackBonus: z.number().nullish().catch(null),
    autoHit: z.boolean().nullish().catch(null),
    reach: z.number().nullish().catch(null),
    rangeNormal: z.number().nullish().catch(null),
    rangeLong: z.number().nullish().catch(null),
    damageParts: z.unknown().nullish().catch(null),
    damageAlternatives: z.unknown().nullish().catch(null),
    savingThrows: z
      .array(
        z.object({
          ability: z.string().nullish().catch(null),
          dc: z.number().nullish().catch(null),
        }),
      )
      .nullish()
      .catch(null),
    saveEffect: z.string().nullish().catch(null),
    areaOfEffect: z
      .object({
        type: z.string().nullish().catch(null),
        value1: z.number().nullish().catch(null),
        value2: z.number().nullish().catch(null),
      })
      .nullish()
      .catch(null),
    damageTypes: z.array(z.string()).nullish().catch(null),
    activeEffects: z.unknown().nullish().catch(null),
  })
  .nullish()
  .catch(null);

/**
 * Восстанавливает боевую механику записи из ответа `/raw`.
 *
 * @param raw значение поля `effect` записи.
 * @returns механика формы; незаполненная, если поля не было.
 */
export function parseLoadedCreatureActionEffect(
  raw: unknown,
): CreatureActionEffect {
  const parsed = loadedActionEffectSchema.parse(raw);
  const empty = createEmptyCreatureActionEffect();

  if (!parsed) {
    return empty;
  }

  return {
    attackType: ATTACK_TYPES.find((type) => type === parsed.attackType),
    attackBonus: parsed.attackBonus ?? undefined,
    autoHit: parsed.autoHit ?? false,
    reach: parsed.reach ?? undefined,
    rangeNormal: parsed.rangeNormal ?? undefined,
    rangeLong: parsed.rangeLong ?? undefined,
    damageParts: parseLoadedDamageFormulaParts(parsed.damageParts),
    damageAlternatives: parseLoadedCreatureDamageAlternatives(
      parsed.damageAlternatives,
    ),
    savingThrows: (parsed.savingThrows ?? []).map((save) => ({
      ability: ABILITY_KEYS.find((ability) => ability === save.ability),
      dc: save.dc ?? undefined,
    })),
    saveEffect: SAVE_EFFECTS.find((effect) => effect === parsed.saveEffect),
    areaOfEffect: {
      type: parsed.areaOfEffect?.type ?? undefined,
      value1: parsed.areaOfEffect?.value1 ?? undefined,
      value2: parsed.areaOfEffect?.value2 ?? undefined,
    },
    damageTypes: parsed.damageTypes ?? [],
    activeEffects: normalizeLoadedActiveEffects(parsed.activeEffects),
  };
}

/** Тип атаки старой формы записи: лежал полем `attack` рядом с описанием. */
const legacyAttackSchema = z.string().nullish().catch(null);

/**
 * Поднимает тип атаки старой формы записи в механику.
 *
 * До появления `effect` тип атаки лежал полем `attack` на самой записи. Так он
 * и остался в снимках ревизий, снятых раньше, — а восстановление ревизии идёт
 * через тот же разбор, что и `/raw`. Не подними мы его здесь, восстановленная
 * старая ревизия потеряла бы тип атаки. Поле `attack` при этом остаётся на
 * месте: пока бэкенд не обновлён, читает он именно его.
 *
 * @param record запись боевого блока из «сырого» ответа.
 * @param effect уже разобранная механика записи.
 * @returns механика с типом атаки — своим или поднятым из старого поля.
 */
function withLegacyAttackType(
  record: Record<string, unknown>,
  effect: CreatureActionEffect,
): CreatureActionEffect {
  if (effect.attackType) {
    return effect;
  }

  const legacy = legacyAttackSchema.parse(record.attack);
  const attackType = ATTACK_TYPES.find((type) => type === legacy);

  return attackType ? { ...effect, attackType } : effect;
}

/** Запись боевого блока из «сырого» ответа: всё, кроме механики, как есть. */
const loadedActionSchema = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((record) => ({
    ...record,
    effect: withLegacyAttackType(
      record,
      parseLoadedCreatureActionEffect(record.effect),
    ),
  }));

/**
 * Достраивает механику у записей боевого блока из ответа `/raw`.
 *
 * Остальные поля записи не трогаются: описание приезжает разметкой AST, и
 * пересобирать его форме нечем.
 *
 * @param raw значение списка записей (действия, умения, эффекты логова).
 * @returns записи с разобранной механикой.
 */
export function normalizeLoadedCreatureActions(raw: unknown): Array<unknown> {
  if (!Array.isArray(raw)) {
    return [];
  }

  // Array.isArray сужает unknown до any[], поэтому элементы читаются через
  // явно типизированный unknown-массив.
  const items: Array<unknown> = raw;

  return items.map((item) => loadedActionSchema.parse(item));
}

/**
 * Готовит боевую механику записи к отправке: незаполненные части и спасброски
 * отбрасываются, а область без формы — сбрасывается целиком.
 *
 * Незаполненную механику бэкенд не считает заведённой и разбирает описание
 * регулярками, как делал до её появления, — поэтому пустой объект отправлять
 * безопасно, и тип записи остаётся одним на форму и на запрос.
 *
 * @param effect механика из формы.
 * @param effectContext место эффектов записи: черта существа или действие.
 * @returns механика для запроса.
 */
export function normalizeCreatureActionEffect(
  effect: CreatureActionEffect | undefined,
  effectContext: CreatureEffectContext,
): CreatureActionEffect {
  if (!effect) {
    return createEmptyCreatureActionEffect();
  }

  // Форма области — единственное обязательное её поле: без неё размеры не к
  // чему приложить.
  const areaOfEffect = effect.areaOfEffect.type
    ? effect.areaOfEffect
    : createEmptyCreatureActionEffect().areaOfEffect;

  return {
    ...effect,
    damageParts: normalizeDamageFormulaParts(effect.damageParts),
    damageAlternatives: normalizeCreatureDamageAlternatives(
      effect.damageAlternatives,
    ),
    savingThrows: effect.savingThrows.filter(
      (save) => save.ability !== undefined,
    ),
    areaOfEffect,
    activeEffects: normalizeActiveEffects(effect.activeEffects, effectContext),
  };
}

/**
 * Считает заполненные части боевой механики записи.
 *
 * Числом в бейдже свёрнутый раздел «Бой» отвечает на единственный вопрос,
 * который к нему есть у свёрнутого вида: заведена ли механика вообще и сколько
 * её сторон описано. Считаются стороны, а не поля: дистанция ближнего боя и две
 * дальности — одна и та же «дальность», и три бейджа вместо одного ничего бы не
 * уточнили.
 *
 * @param effect механика записи.
 * @returns сколько частей механики заполнено; ноль — механики нет.
 */
export function getCreatureActionCombatFilledCount(
  effect: CreatureActionEffect | undefined,
): number {
  if (!effect) {
    return 0;
  }

  return [
    effect.attackType !== undefined
      || effect.attackBonus !== undefined
      || effect.autoHit,
    effect.reach !== undefined
      || effect.rangeNormal !== undefined
      || effect.rangeLong !== undefined,
    effect.savingThrows.some((save) => save.ability !== undefined),
    Boolean(effect.areaOfEffect.type),
    // Урон заведён, если формула есть у основного урона или у любого «или»
    [
      effect.damageParts,
      ...effect.damageAlternatives.map(
        (alternative) => alternative.damageParts,
      ),
    ].some((formulaParts) =>
      formulaParts.some((part) => part.formula.trim().length > 0),
    ),
  ].filter(Boolean).length;
}
