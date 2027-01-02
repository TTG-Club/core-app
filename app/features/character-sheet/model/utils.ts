import type { DropdownMenuItem } from '@nuxt/ui';

import type { AbilityKey as ApiAbilityKey, Level } from '~/shared/types';
import type {
  ActiveEffect,
  EffectChange,
  EffectHealKind,
} from '~active-effects/model';
import type { FeatureOptionEntry } from '~classes/model';
import type { MagicItemBonuses } from '~magic-items/model';
import type { RenderNode } from '~ui/markup';

import type { SheetArmorState, SheetWeaponRollState } from './effect-engine';
import type {
  AbilityBonusMode,
  AbilityKey,
  AbilityRow,
  ArmorClassAbilityBonus,
  ArmorClassBreakdown,
  ArmorClassBreakdownRow,
  ArmorDexterityMod,
  AttunementBreakdown,
  BonusBreakdownPart,
  CarryingCapacityBreakdown,
  CatalogSpellDetail,
  Character,
  CharacterAbilities,
  CharacterAttunement,
  CharacterClass,
  CharacterClassResource,
  CharacterClassResourceOverrides,
  CharacterCurrency,
  CharacterCustomBonus,
  CharacterExhaustionEffects,
  CharacterExtraHitDie,
  CharacterFeature,
  CharacterFeatureModifiers,
  CharacterFeatureSpellList,
  CharacterHealth,
  CharacterHitDie,
  CharacterInventoryGroup,
  CharacterInventoryItem,
  CharacterLevelHitPoints,
  CharacterPersonality,
  CharacterProficiencies,
  CharacterSavingThrow,
  CharacterSettings,
  CharacterSkill,
  CharacterSpecies,
  CharacterSpeed,
  CharacterSpell,
  CharacterSpellcastingSettings,
  CharacterSpellcastingValueSettings,
  CharacterSpellGroup,
  CharacterSpellSlot,
  CharacterToolProficiency,
  CharacterVision,
  ChoiceOptionContext,
  ChoiceSpellReplacementContext,
  ChoiceSpellSwap,
  ClassChoice,
  ClassFeatureRow,
  ClassFeatureSummary,
  ClassOption,
  ClassOptionReplacement,
  ClassResourceRecoveryBadge,
  ClassSpellListMode,
  ClassSpellListPickContext,
  ClassSummary,
  ClassTableColumn,
  CounterRecovery,
  CurrencyKey,
  CustomArmorType,
  CustomBonusClassSource,
  CustomBonusSource,
  CustomBonusSourceOption,
  CustomFeatureDraft,
  CustomInventoryItemDraft,
  CustomInventoryKind,
  CustomSpellDraft,
  CustomSpellStatRow,
  DamageDiceGroup,
  DamageRollSource,
  DistanceRowDraft,
  FeatAbilityBonusOption,
  FeatCounter,
  FeatCounterScaling,
  FeatDefences,
  FeatGrantedSpeedKey,
  FeatSelectOption,
  FeatSpeedGrantNote,
  FeatSpeedModifiers,
  FeatSpellChoiceFilter,
  FeatSummary,
  FeatureDamageDefenseChoice,
  FeatureDamageDefenseKind,
  FeatureDescriptionNode,
  FeatureOrigin,
  FeatureOriginGroup,
  FeatureTabFilter,
  GrantedProficiencies,
  GrantedStartingEquipment,
  HitDiceAmount,
  HitDicePool,
  HitDiceSelectPool,
  HitPointsExpression,
  HitPointsGainMode,
  InventoryArmor,
  InventoryBonusMode,
  InventoryBonusSource,
  InventoryBonusTarget,
  InventoryBonusTargetGroup,
  InventoryBonusTargetKind,
  InventoryBonusTargetOption,
  InventoryCharges,
  InventoryChargesEvent,
  InventoryChargesKind,
  InventoryChargesRecovery,
  InventoryExtraDamage,
  InventoryItemBonus,
  InventoryItemOrigin,
  InventoryKitEntry,
  InventoryWeapon,
  InventoryWeaponDamage,
  ItemCatalogItem,
  ItemPurchaseLine,
  ItemSummary,
  LevelUpAbilityImprovement,
  LevelUpChoiceSpellReplacement,
  LevelUpClassSpellListPick,
  LevelUpFeatChoice,
  LevelUpHitPointsGain,
  MagicItemCatalogGroup,
  MagicItemCatalogGrouping,
  MagicItemCatalogItem,
  MagicItemRarityKey,
  MagicItemSummary,
  PersonalityFieldRow,
  PreparedSpellKind,
  PreparedSpellsBreakdown,
  PreparedSpellsScaling,
  PrimarySpeed,
  ProficiencyCatalogGroup,
  ProficiencyGrant,
  ResourceMaxRule,
  ResourceRecovery,
  ResourceRecoveryMode,
  ResourceRecoveryRule,
  RollMode,
  RollModeSource,
  SavedCharacterSheet,
  SavingThrowRow,
  SheetChoiceControl,
  SheetChoiceOption,
  SheetChoiceOrigin,
  SheetChoicePoolStatus,
  SheetEditStatus,
  SheetPdfVariant,
  SkillRow,
  SkillRowGroup,
  SpeciesFeatureSummary,
  SpeciesSummary,
  SpeedRow,
  SpeedTypeKey,
  SpeedUnit,
  SpellAttackEffectFields,
  SpellAttackRoll,
  SpellCastAction,
  SpellcastingBreakdown,
  SpellcastingClassRow,
  SpellCastingKind,
  SpellcastingValueBreakdown,
  SpellcastingValueDraft,
  SpellcastingValues,
  SpellCatalogItem,
  SpellCatalogPreset,
  SpellDamage,
  SpellDamageFormulas,
  SpellDamageRoll,
  SpellHealingOutcome,
  SpellSlotCircle,
  SpellSlotKind,
  SpellSlotRow,
  SpellTabFilter,
  SpellUpcastBonus,
  StartingEquipmentGrant,
  StartingEquipmentItem,
  StartingEquipmentOption,
  ToolCatalogEntry,
  VisionGrant,
  VisionKey,
  VisionRow,
  WeaponAttack,
  WeaponDamage,
  WeaponDamageRider,
} from './types';

import {
  capitalize,
  clamp,
  isEqual,
  mapValues,
  maxBy,
  omit,
  round,
  sortBy,
  sumBy,
  union,
  uniq,
  uniqBy,
  upperFirst,
} from 'es-toolkit';

import { LEVELS } from '~/shared/consts';
import {
  DEFAULT_EFFECT_CHANGE_PRIORITY,
  detectFormulaHealKind,
  EFFECT_ACTIVATION_MODE,
  evaluateFormula,
} from '~active-effects/model';
import {
  CasterType,
  FULL_CASTER_SPELL_SLOTS,
  HALF_CASTER_SPELL_SLOTS,
  MULTICLASS_SPELL_SLOTS,
  PACT_CASTER_SPELL_SLOTS_COUNT,
  PACT_CASTER_SPELL_SLOTS_LEVEL,
  THIRD_CASTER_SPELL_SLOTS,
} from '~classes/model';
import {
  EMPTY_MAGIC_ITEM_BONUSES,
  MAGIC_ITEM_BONUS_NONE,
} from '~magic-items/model';
import {
  DAMAGE_FORMULA_TYPE_CHOICE_TOKEN_SOURCE,
  DAMAGE_TYPE_LABELS,
  describeDamageFormulaStatusToken,
  readDamageFormulaStatusToken,
  readDamageFormulaTypeChoices,
} from '~ui/damage-formula';
import {
  getNodeText,
  isBlockNode,
  isMarkerNode,
  parse,
  toMarkupSource,
} from '~ui/markup';

import {
  ABILITY_CHOICE_ID_SEGMENT,
  ABILITY_COUNT_FORMS,
  ABILITY_IMPROVEMENT_EFFECT_ICON,
  ABILITY_IMPROVEMENT_EXCLUDED_FEAT_CATEGORIES,
  ABILITY_IMPROVEMENT_FEAT_URL_PREFIX,
  ABILITY_IMPROVEMENT_FEATURE_NAME,
  ABILITY_IMPROVEMENT_FEATURE_NAMES,
  ABILITY_IMPROVEMENT_LABELS,
  ABILITY_IMPROVEMENT_POINTS,
  ABILITY_IMPROVEMENT_POINTS_PER_ABILITY,
  ABILITY_IMPROVEMENT_SCORE_MAX,
  ABILITY_INCREASE_FEATURE_ID_SEGMENT,
  ABILITY_KEY_BY_LABEL,
  ABILITY_LABELS,
  ABILITY_ORDER,
  ABILITY_SCORE_MAX,
  ABILITY_SCORE_MIN,
  ABILITY_SCORES_LABELS,
  ABILITY_SHORT_LABELS,
  ABILITY_VARIANT_CHOICE_ID_SEGMENT,
  ALL_SPELL_SLOTS_LABEL,
  API_ABILITY_KEYS,
  ARMOR_CLASS_BASE_MAX,
  ARMOR_CLASS_BASE_MIN,
  ARMOR_CLASS_LABELS,
  ARMOR_CLASS_ROW_PREFIXES,
  ARMOR_MATCH_KEYWORDS,
  ARMOR_MEDIUM_DEX_CAP,
  ARMOR_PROFICIENCY_GROUPS,
  ATTUNEMENT_BONUS_MAX,
  ATTUNEMENT_BONUS_MIN,
  ATTUNEMENT_LABELS,
  ATTUNEMENT_MAX,
  ATTUNEMENT_MIN,
  ATTUNEMENT_RULE_LIMIT,
  ATTUNEMENT_VALUE_SEPARATOR,
  CANTRIP_SPELL_LEVEL,
  CANTRIPS_COLUMN_PREFIX,
  CARRYING_CAPACITY_LABELS,
  CARRYING_CAPACITY_MULTIPLIER,
  CARRYING_CAPACITY_SIZE_AUTO,
  CARRYING_CAPACITY_SIZE_LABELS,
  CARRYING_CAPACITY_SIZE_MULTIPLIERS,
  CATALOG_COPY_MENU_LABEL,
  CHARACTER_FILE_NAME_FALLBACK,
  CHOICE_SELECT_PLACEHOLDER,
  CHOICE_SPELL_SWAP_ID_SEGMENTS,
  CLASS_FEAT_CHOICE_ID_SEGMENTS,
  CLASS_FEATURE_ID_PREFIX,
  CLASS_FIRST_LEVEL,
  CLASS_RESOURCE_ID_PREFIX,
  CLASS_SPELL_LIST_LABELS,
  CLASS_SPELL_LIST_PICK_ID_SEGMENT,
  CLASS_SPELL_PROGRESSIONS,
  CLASS_SPELLCASTING_ABILITIES,
  CLASSES_LABEL_SEPARATOR,
  COINS_PER_WEIGHT_UNIT,
  CONDITION_LABELS,
  COUNTER_SHORT_REST_ONE_AMOUNT,
  CREATURE_TYPE_LABELS,
  CURRENCY_AMOUNT_MAX,
  CURRENCY_AMOUNT_MIN,
  CURRENCY_CHANGE_ORDER,
  CURRENCY_COPPER_RATES,
  CURRENCY_GOLD_RATES,
  CURRENCY_KEYS_BY_LABEL,
  CURRENCY_LABELS,
  CURRENCY_ORDER,
  CURRENCY_PRICE_ORDER,
  CUSTOM_ARMOR_TYPE_BY_DEXTERITY_MOD,
  CUSTOM_ARMOR_TYPE_META,
  CUSTOM_BACKGROUND_URL_PREFIX,
  CUSTOM_BONUS_CLASS_SOURCE_PREFIX,
  CUSTOM_BONUS_FLAT_SOURCE,
  CUSTOM_BONUS_KIND_LABELS,
  CUSTOM_BONUS_LEVEL_SOURCE,
  CUSTOM_BONUS_MAX,
  CUSTOM_BONUS_MIN,
  CUSTOM_BONUS_PROFICIENCY_SOURCE,
  CUSTOM_CLASS_URL_PREFIX,
  CUSTOM_FLAT_BONUS_LABEL,
  CUSTOM_INVENTORY_KIND_CATEGORIES,
  CUSTOM_INVENTORY_URL_PREFIX,
  CUSTOM_ITEM_WEIGHT_MAX,
  CUSTOM_ITEM_WEIGHT_MIN,
  CUSTOM_MAGIC_ITEM_LABEL,
  CUSTOM_SPECIES_DEFAULT_SPEED,
  CUSTOM_SPECIES_URL_PREFIX,
  CUSTOM_SPELL_FIELDS,
  CUSTOM_SPELL_URL_PREFIX,
  CUSTOM_TRINKET_TYPES_LABEL,
  CUSTOM_WEAPON_PROPERTY_LABELS,
  DAMAGE_BONUS_MAX,
  DAMAGE_BONUS_MIN,
  DAMAGE_DICE_COUNT_MAX,
  DAMAGE_DICE_COUNT_MIN,
  DAMAGE_TYPE_NAMES,
  DAMAGE_TYPE_NONE,
  DARKVISION_PARSE_FALLBACK,
  DEFAULT_ARMOR_CLASS_ABILITY,
  DEFAULT_INITIATIVE_ABILITY,
  DEFAULT_INVENTORY_MAGIC_STATE,
  DEFAULT_ROLL_DICE_FACES,
  DEFAULT_ROLL_MODE,
  DEFAULT_WEAPON_ATTACK_ABILITY,
  DEXTERITY_WEAPON_ABILITY,
  DICE_NOTATION_LETTER,
  EMPTY_SPELL_UPCAST_BONUS,
  EXHAUSTION_D20_PENALTY_PER_LEVEL,
  EXHAUSTION_LABELS,
  EXHAUSTION_LEVEL_MAX,
  EXHAUSTION_LEVEL_MIN,
  EXHAUSTION_SPEED_PENALTY_BY_UNIT,
  EXHAUSTION_SPEED_PENALTY_PER_LEVEL,
  FEAT_CUSTOM_BONUS_ID_PREFIX,
  FEAT_FLAT_INITIATIVE_BONUS_ID_SUFFIX,
  FEAT_GRANTED_SPEED_KEYS,
  FEAT_RESOURCE_ID_PREFIX,
  FEAT_SPEED_EQUALS_WALK_KEYS,
  FEATURE_OPTION_ID_SEGMENT,
  FEATURE_ORIGIN_GROUP_ORDER,
  FEATURE_ORIGIN_LABELS,
  FIGHTING_STYLE_CHOICE_LABEL,
  FIGHTING_STYLE_FEAT_CATEGORY,
  FILTER_CHIP_CLASS,
  FILTER_CHIP_IDLE_CLASS,
  FILTER_CHIP_SELECTED_CLASS,
  GENERAL_FEAT_CATEGORY,
  GRANTED_SPELL_ABILITY_CHOICE_KEY_PREFIX,
  HEAVY_WEAPON_ABILITY_MINIMUM,
  HEAVY_WEAPON_RIDER_EFFECT_IDS,
  HIT_DICE_ROLL_COUNT,
  HIT_POINT_INPUT_PATTERN,
  HIT_POINT_INPUT_TERM_PATTERN,
  HIT_POINTS_LEVEL_GAIN_MIN,
  HIT_POINTS_MIN,
  INNATE_SPELL_REMOVE_MENU_LABEL,
  INVENTORY_ACTIVE_MENU_LABELS,
  INVENTORY_ATTACK_ABILITY_MENU_LABEL,
  INVENTORY_ATTUNEMENT_MENU_LABELS,
  INVENTORY_BONUS_GROUP_LABELS,
  INVENTORY_BONUS_LABELS,
  INVENTORY_BONUS_MODE_LABELS,
  INVENTORY_BONUS_TARGET_LABELS,
  INVENTORY_BONUS_TARGET_PREFIXES,
  INVENTORY_BONUS_TARGET_SEPARATOR,
  INVENTORY_CATEGORY_ORDER,
  INVENTORY_CATEGORY_TITLES,
  INVENTORY_CHARGES_KIND_LABELS,
  INVENTORY_CHARGES_RECOVERY_LABEL,
  INVENTORY_EQUIP_ICONS,
  INVENTORY_GRIP_MENU_LABELS,
  INVENTORY_QUANTITY_MAX,
  INVENTORY_QUANTITY_MIN,
  INVENTORY_QUANTITY_UNIT_LABEL,
  INVENTORY_REMOVE_MENU_LABEL,
  INVENTORY_SALE_PRICE_RATIO,
  INVENTORY_SALE_QUANTITY_MIN,
  INVENTORY_SELL_MENU_LABEL,
  INVENTORY_SELL_PHRASES,
  INVENTORY_UNPACK_MENU_LABEL,
  ITEM_BONUS_MAX,
  ITEM_BONUS_MIN,
  ITEM_BONUS_VALUE_MAX,
  ITEM_BONUS_VALUE_MIN,
  ITEM_SPEED_BONUS_MAX,
  ITEM_SPEED_BONUS_MIN,
  ITEM_WEIGHT_DECIMALS,
  ITEMS_DETAIL_BASE_PATH,
  LEGACY_ABILITY_IMPROVEMENT_CHOICE_KEY,
  LEGACY_FIGHTING_STYLE_CHOICE_KEY,
  LEVEL_MAX,
  LEVEL_MIN,
  LEVEL_SHORT_SUFFIX,
  LEVEL_UP_WIZARD_LABELS,
  LEVEL_XP_THRESHOLDS,
  MAGIC_ITEM_ARTIFACT_COST_LABEL,
  MAGIC_ITEM_BASE_AUTO_LIMIT,
  MAGIC_ITEM_CATALOG_EMPTY_GROUP_LABELS,
  MAGIC_ITEM_RARITY_COSTS,
  MAGIC_ITEM_VARIANT_ID_SEPARATOR,
  MAGIC_ITEMS_DETAIL_BASE_PATH,
  MAX_HIT_POINTS_LABELS,
  MULTICLASS_ABILITY_REQUIREMENT,
  MULTICLASS_ALL_ABILITIES_DELIMITER,
  MULTICLASS_ANY_ABILITY_DELIMITER,
  MULTICLASS_REQUIREMENT_WARNING_PREFIX,
  NEW_CUSTOM_BONUS,
  NEW_CUSTOM_INVENTORY_ITEM,
  OPTION_CHOICE_ID_SEGMENT,
  OPTION_CHOICE_REPEAT_PREFIX,
  OPTION_REPLACEMENT_ID_SEGMENT,
  ORIGIN_FEAT_CATEGORY,
  PACT_SPELL_SLOT_LABEL,
  PACT_SPELL_SLOTS_LABEL,
  PASSIVE_SKILL_BASE,
  PERSONALITY_EMPTY_VALUE,
  PERSONALITY_TEXT_FIELDS,
  PREPARED_KIND_LABELS,
  PREPARED_LIMIT_PHRASES,
  PREPARED_SPELLS_COLUMN_KEYWORD,
  PREPARED_SPELLS_COLUMN_PREFIX,
  PREPARED_SPELLS_EMPTY_VALUE,
  PREPARED_SPELLS_MAX,
  PREPARED_SPELLS_MIN,
  PREPARED_SPELLS_VALUE_SEPARATOR,
  PROFICIENCY_SOURCE_PREFIXES,
  RESOURCE_CHARGE_FORMS,
  RESOURCE_COUNT_MAX,
  RESOURCE_COUNT_MIN,
  RESOURCE_FORMULA_ABILITIES,
  RESOURCE_FORMULA_ABILITY_PREFIX,
  RESOURCE_FORMULA_ABILITY_SCORE_PREFIX,
  RESOURCE_FORMULA_CLASS_LEVEL,
  RESOURCE_FORMULA_LEVEL,
  RESOURCE_FORMULA_PROFICIENCY,
  RESOURCE_MAX_DEFAULT_ABILITY,
  RESOURCE_RECOVERY_ALL_LABEL,
  RESOURCE_RECOVERY_ALL_SHORT_LABEL,
  RESOURCE_RECOVERY_AMOUNT_MIN,
  RESOURCE_RECOVERY_FIELDS,
  RESOURCE_RECOVERY_ICONS,
  RESOURCE_RECOVERY_LABELS,
  RESOURCE_SHORT_LABEL_MAX_LENGTH,
  ROLL_MODE_DICE_COUNT,
  ROLL_MODE_DICE_SUFFIX,
  SAVING_THROW_PROFICIENCY_LABELS,
  SHEET_ABILITY_SETTINGS_LABELS,
  SHEET_CHOICE_EXPLANATION_LABELS,
  SHEET_CHOICE_LINKED_ABILITY_BONUS_LABELS,
  SHEET_CHOICE_OPTIONS_LABELS,
  SHEET_CHOICE_PICKER_LABELS,
  SHEET_CHOICE_SKILL_PROFICIENCY_EXPERTISE_EXPLANATION,
  SHEET_CHOICE_SPELL_EXPLANATION,
  SHEET_COPY_LIMIT_HINT,
  SHEET_DAMAGE_MODAL_LABELS,
  SHEET_DOWNLOAD_JSON_LABEL,
  SHEET_DOWNLOAD_PDF_HINT,
  SHEET_DOWNLOAD_PDF_LABEL,
  SHEET_EDIT_ACCESS_LABELS,
  SHEET_EXPORT_AVATAR_MAX_WEIGHT,
  SHEET_FEAT_CHOICE_LABELS,
  SHEET_MAGIC_ITEM_BASE_LABELS,
  SHEET_PDF_MIME_TYPE,
  SHEET_PDF_VARIANT_OPTIONS,
  SHEET_PERSONALITY_LABELS,
  SHEET_PLURAL_FORMS,
  SHEET_SAVE_SHARED_LABELS,
  SHEET_SHARE_ACTIVE_HINT,
  SHEET_SPEED_LABELS,
  SHEET_SPELL_ABILITY_LABELS,
  SHEET_SPELLCASTING_MODAL_LABELS,
  SHEET_UNARMORED_LABEL,
  SIZE_LABEL_WORDS,
  SKILL_DUPLICATE_WARNING,
  SKILL_GROUP_ALL_KEY,
  SKILL_OWNED_HINTS,
  SKILL_PROFICIENCY_LABELS,
  SKILL_PROFICIENCY_MULTIPLIERS,
  SPEED_BONUS_MAX,
  SPEED_BONUS_MIN,
  SPEED_FEET_RATIO_BY_UNIT,
  SPEED_PARSE_FALLBACK,
  SPEED_PRIMARY_ORDER,
  SPEED_TYPE_LABELS,
  SPEED_UNIT_FRACTION_DIGITS,
  SPEED_UNIT_SHORT_LABELS,
  SPEED_VALUE_MAX,
  SPEED_VALUE_MIN,
  SPELL_ATTACK_CUSTOM_MAX,
  SPELL_ATTACK_CUSTOM_MIN,
  SPELL_ATTACK_ROLL_DELIVERY_TYPES,
  SPELL_ATTACK_TYPES,
  SPELL_CAST_LABELS,
  SPELL_CASTING_BEYOND_TURN_KIND,
  SPELL_CASTING_KIND_ORDER,
  SPELL_CASTING_TEXT_PATTERNS,
  SPELL_DAMAGE_ABILITY_MODIFIER_TAG,
  SPELL_DAMAGE_CONDITION_TAG_LABELS,
  SPELL_DAMAGE_TYPE_CHOICE_PREFIX,
  SPELL_DAMAGE_TYPE_SEPARATOR,
  SPELL_DAMAGE_TYPE_TAG_LABELS,
  SPELL_DAMAGE_TYPE_TAG_PREFIX,
  SPELL_DELIVERY_TYPES,
  SPELL_DUPLICATE_WARNING,
  SPELL_HEAL_STAT_LABELS,
  SPELL_LEVELS,
  SPELL_NAME_SORT_LOCALE,
  SPELL_OWNED_HINTS,
  SPELL_REMOVE_MENU_LABEL,
  SPELL_SAVE_DC_BASE,
  SPELL_SAVE_DC_CUSTOM_MAX,
  SPELL_SAVE_DC_CUSTOM_MIN,
  SPELL_SLOT_FREE_LABEL,
  SPELL_SLOT_LEVEL_LABELS,
  SPELL_SLOT_USED_LABEL,
  SPELLCASTING_LABEL_SEPARATOR,
  SPELLCASTING_STAT_LABELS,
  STARTING_EQUIPMENT_CUSTOM_ID_SEGMENT,
  STARTING_EQUIPMENT_LABELS,
  SUBCLASS_SPELLCASTING_ABILITIES,
  THIRD_CASTER_SUBCLASSES,
  TOOL_CATALOG_GROUP_ORDER,
  TOOL_MATCH_KEYWORDS,
  TOOL_NAME_ALIASES,
  UNARMORED_ARMOR_CLASS_BASE,
  VISION_DISTANCE_MIN,
  VISION_KEY_BY_FEAT_SENSE,
  VISION_LABELS,
  VISION_ORDER,
  VISION_UNLIMITED_LABEL,
  WEAPON_CATEGORY_LABELS,
  WEAPON_DAMAGE_TYPE_TOKEN,
  WEAPON_MASTERY_PROPERTY_NAMES,
  WEAPON_MATCH_KEYWORDS,
  WEAPON_NAMES_BY_MASTERY_PROPERTY_NAME,
  WEAPON_PROFICIENCY_GROUPS,
  WEAPON_TRAIT_AXES,
  WEAPON_TRAIT_ITEMS,
  WEAPON_TRAIT_MATCH_KEYWORDS,
  WEIGHT_DECIMALS,
} from './constants';
import {
  collectAppliedEffects,
  getCharacterEffectFlags,
  getSheetArmorState,
  isActiveBonusItem,
  isMissingInventoryItem,
  isSpeedZeroedByEffects,
  matchesArmorCondition,
  matchesWeaponRollCondition,
} from './effect-engine';
import {
  getEffectBonusTarget,
  getWeaponDamageChangeKeys,
  isSelfAppliedEffect,
  parseEffectChangeValue,
  parseEffectValue,
  toInventoryBonusesFromEffects,
} from './effects';
import { DEFAULT_CHARACTER } from './mock';

/**
 * Бонус мастерства персонажа по уровню.
 *
 * @param level уровень персонажа.
 * @returns бонус мастерства.
 */
export function getProficiencyBonus(level: number): number {
  return 2 + Math.floor((level - 1) / 4);
}

/**
 * Основа бонуса мастерства: своё значение из настроек, а без него — бонус по
 * уровню персонажа.
 *
 * @param character персонаж.
 * @returns основа бонуса мастерства.
 */
export function getBaseProficiencyBonus(character: Character): number {
  return (
    character.settings.customProficiencyBase
    ?? getProficiencyBonus(character.level)
  );
}

/**
 * Бонус мастерства листа: основа, свои бонусы из настроек и прибавки записей
 * (камень Иоуна мастерства, эффект умения). Считать бонус мастерства персонажа
 * нужно именно так — везде, где он участвует.
 *
 * Свои записи вида «бонус мастерства» здесь пропускаются: сам себе слагаемым он
 * быть не может, а без отбора подсчёт ушёл бы в бесконечную рекурсию. В
 * остальных целях (инициатива, навыки, спасброски) такие записи работают как
 * обычно. Формулу эффекта с `@prof` от той же петли бережёт отбор целей в
 * {@link getLiveEffectBonusEntries}.
 *
 * @param character персонаж.
 * @returns итоговый бонус мастерства.
 */
export function getCharacterProficiencyBonus(character: Character): number {
  return getInventoryBonusTotal(
    character,
    [{ kind: 'proficiency-bonus' }],
    getBaseProficiencyBonus(character)
      + getCustomBonusesValue(
        character,
        character.settings.customProficiencyBonuses.filter(
          (bonus) => bonus.kind !== 'proficiency',
        ),
      ),
  );
}

/**
 * Подходит ли бонус предмета под цель. Ключ сверяется, только когда цель его
 * требует: «Все спасброски» и «Класс доспеха» уточнения не имеют.
 *
 * @param bonus бонус предмета.
 * @param kind вид цели.
 * @param key ключ цели (характеристика, скорость, название навыка); '' — цель
 *   уточнения не требует.
 * @returns true — бонус идёт в эту цель.
 */
function isMatchingBonus(
  bonus: InventoryItemBonus,
  kind: InventoryBonusTargetKind,
  key: string,
): boolean {
  return bonus.kind === kind && (!key || bonus.key === key);
}

/**
 * Сумма прибавок одного предмета для цели — считается и по неработающему
 * предмету (сводка в его строке показывает, что он даст).
 *
 * Режимы, доводящие значение до заданного («поднять до», «заменить»), здесь не
 * участвуют: без основы, к которой их применяют, они бессмысленны, а величина
 * такого бонуса — не прибавка, а само значение.
 *
 * @param inventoryItem предмет инвентаря.
 * @param kind вид цели.
 * @param key ключ цели; '' — цель уточнения не требует.
 * @returns суммарная прибавка предмета.
 */
function getItemBonusValue(
  inventoryItem: CharacterInventoryItem,
  kind: InventoryBonusTargetKind,
  key = '',
): number {
  return inventoryItem.bonuses.reduce(
    (total, bonus) =>
      isMatchingBonus(bonus, kind, key)
      && getInventoryBonusMode(bonus) === 'add'
        ? total + bonus.value
        : total,
    0,
  );
}

/**
 * Режим бонуса: у записей своей формы и у листов, сохранённых до появления
 * активных эффектов, его нет — такие бонусы прибавляются.
 *
 * @param bonus бонус предмета.
 * @returns режим применения бонуса.
 */
export function getInventoryBonusMode(
  bonus: InventoryItemBonus,
): InventoryBonusMode {
  return bonus.mode ?? 'add';
}

/**
 * Умножает ли бонус значение: множитель бывает дробным и применяется после
 * прибавок того же приоритета.
 *
 * @param bonus бонус предмета.
 * @returns true — бонус работает множителем.
 */
function isMultiplyBonus(bonus: InventoryItemBonus): boolean {
  return getInventoryBonusMode(bonus) === 'multiply';
}

/**
 * Применение одного бонуса к значению.
 *
 * @param value значение до бонуса.
 * @param bonus бонус предмета.
 * @returns значение после бонуса.
 */
function applyInventoryBonus(value: number, bonus: InventoryItemBonus): number {
  switch (getInventoryBonusMode(bonus)) {
    case 'multiply':
      // Половины в правилах округляются вниз
      return Math.floor(value * bonus.value);
    case 'override':
      return bonus.value;
    case 'upgrade':
      return Math.max(value, bonus.value);
    case 'downgrade':
      return Math.min(value, bonus.value);
    default:
      return value + bonus.value;
  }
}

/**
 * Источник пассивного бонуса в разборе значения: предмет, умение или свой
 * эффект листа. Идентификатор нужен, чтобы сложить вклад одного источника в
 * одну строку, а вид — там, где источники считаются по-разному: плоские
 * прибавки предметов класс доспеха складывает своим путём.
 */
interface PassiveBonusSource {
  id: string;
  name: string;
  kind: 'item' | 'feature' | 'effect';
}

/** Пассивный бонус вместе с источником и способом подсчёта. */
interface PassiveBonusEntry {
  source: PassiveBonusSource;
  bonus: InventoryItemBonus;

  /**
   * Бонус посчитан на лету (условие или формула), а не взят из снимка записи.
   * По нему класс доспеха отличает прибавки, которые он ещё не сложил своим
   * путём, от уже учтённых снимков предметов.
   */
  live: boolean;
}

/**
 * Пассивные бонусы для цели в порядке применения: сперва по приоритету, а при
 * равном — в порядке источников, но умножение после остальных: «Ускорение»
 * удваивает скорость вместе с прибавками, где бы на листе они ни стояли.
 *
 * Источников три: работающее снаряжение, умения листа и свои эффекты игрока.
 * Все трое мастерская (или сам игрок) описывает активными эффектами, а лист
 * переводит их изменения в бонусы одного вида — значит, и считаться они должны
 * одной цепочкой, иначе «повысить до 19» от умения и от предмета спорили бы
 * каждый со своим итогом. К снимкам записей добавляются живые бонусы: условия и
 * формулы, которые снимок унести не может.
 *
 * @param character персонаж.
 * @param targets цели подсчёта.
 * @returns бонусы с источниками.
 */
function getActiveInventoryBonusEntries(
  character: Character,
  targets: InventoryBonusTarget[],
): PassiveBonusEntry[] {
  const matchesTarget = (bonus: InventoryItemBonus): boolean =>
    targets.some((target) =>
      isMatchingBonus(bonus, target.kind, target.key ?? ''),
    );

  const itemEntries: PassiveBonusEntry[] = character.inventory
    .filter(isActiveBonusItem)
    .flatMap((item) =>
      item.bonuses.filter(matchesTarget).map((bonus) => ({
        source: { id: item.id, name: item.name, kind: 'item' },
        bonus,
        live: false,
      })),
    );

  // Черта работает всегда: снимать её, как надетый предмет, нечем — потому
  // условия работы у неё и нет.
  const featureEntries: PassiveBonusEntry[] = character.features.flatMap(
    (feature) =>
      (feature.bonuses ?? []).filter(matchesTarget).map((bonus) => ({
        source: { id: feature.id, name: feature.name, kind: 'feature' },
        bonus,
        live: false,
      })),
  );

  // Свои эффекты листа: снимка бонусов у них нет и быть не может — игрок правит
  // эффект прямо на листе, — поэтому изменения переводятся в бонусы здесь же.
  // Выключенный эффект отсеивает сам перевод.
  const effectEntries: PassiveBonusEntry[] = character.activeEffects.flatMap(
    (effect) =>
      toInventoryBonusesFromEffects([effect])
        .filter(matchesTarget)
        .map((bonus) => ({
          source: { id: effect.id, name: effect.name, kind: 'effect' },
          bonus,
          live: false,
        })),
  );

  const entries = [
    ...itemEntries,
    ...featureEntries,
    ...effectEntries,
    ...getLiveEffectBonusEntries(character, targets),
  ];

  return sortBy(entries, [
    ({ bonus }) => getInventoryBonusPriority(bonus),
    // false идёт раньше true: умножение встаёт после остальных режимов
    ({ bonus }) => isMultiplyBonus(bonus),
  ]);
}

/** Запись листа вместе с её активными эффектами. */
interface EffectCarrier {
  source: PassiveBonusSource;
  effects: ActiveEffect[];

  /**
   * Уровень в классе, выдавшем запись, — значение `@classLevel` в формулах её
   * эффектов. У записей без класса-владельца равен суммарному уровню.
   */
  classLevel: number;
}

/**
 * Записи листа, чьи активные эффекты действуют прямо сейчас: свои эффекты,
 * умения и действующее снаряжение. Умение работает, пока оно на листе, предмет —
 * пока его магия включена (см. `isActiveBonusItem`); своими эффектами
 * распоряжается сам игрок.
 *
 * @param character персонаж.
 * @returns носители эффектов с подписью источника.
 */
function getEffectCarriers(character: Character): EffectCarrier[] {
  // Свой эффект листа сам себе источник: записи, от которой он пришёл, у него
  // нет — игрок завёл его руками или наложил состояние.
  const ownCarriers: EffectCarrier[] = character.activeEffects.map(
    (effect) => ({
      source: { id: effect.id, name: effect.name, kind: 'effect' },
      effects: [effect],
      classLevel: character.level,
    }),
  );

  const featureCarriers: EffectCarrier[] = character.features.map(
    (feature) => ({
      source: { id: feature.id, name: feature.name, kind: 'feature' },
      effects: feature.activeEffects ?? [],
      // Умение класса считает `@classLevel` по своему классу: «Драконья
      // устойчивость» чародея 3 / плута 3 прибавляет к максимуму хитов три, а
      // не шесть. У черты и умения вида класса-владельца нет — там суммарный
      classLevel: getOwnerClassLevel(character, feature.id),
    }),
  );

  const itemCarriers: EffectCarrier[] = character.inventory
    .filter(isActiveBonusItem)
    .map((item) => ({
      source: { id: item.id, name: item.name, kind: 'item' },
      effects: item.activeEffects ?? [],
      classLevel: character.level,
    }));

  return [...ownCarriers, ...featureCarriers, ...itemCarriers];
}

/**
 * Цели, которые лист считает прямо сейчас. Формула эффекта умеет сослаться на
 * значение листа (`ability.strength` от `@mod.str`, КД от `@mod.int`), а оно
 * снова спросит живые бонусы — петлю обрываем по цели: та, что уже в счёте,
 * живых прибавок не получает. Множество живёт между вызовами, но не переживает
 * их: расчёт синхронный, и к возврату оно пусто.
 */
const LIVE_BONUS_TARGETS_IN_PROGRESS = new Set<string>();

/**
 * Опознание цели в защите от петли: вид и ключ вместе — прибавка к Силе не
 * должна закрывать счёт Ловкости.
 *
 * @param target цель подсчёта.
 * @returns строковый ключ цели.
 */
function getBonusTargetId(target: InventoryBonusTarget): string {
  return `${target.kind}:${target.key ?? ''}`;
}

/** Значения листа, нужные, чтобы разобрать изменение эффекта. */
interface EffectComputeContext {
  character: Character;
  armor: SheetArmorState;
}

/** Тот же контекст для живого бонуса: считаются только запрошенные цели. */
interface LiveBonusContext extends EffectComputeContext {
  wantedTargetIds: ReadonlySet<string>;
}

/**
 * Живой бонус из одного изменения эффекта — сосед `toInventoryBonus` из
 * `effects.ts`: тот делает снимок, этот считает то, что снимку не по силам.
 *
 * Берутся только прибавки и умножение: замену значения формулой у класса
 * доспеха считает {@link getArmorClassEffectBody} — она заменяет КД ТЕЛА, а не
 * доводит итог, и второй раз тем же числом её считать нельзя.
 *
 * @param context значения листа, нужные для подсчёта.
 * @param change изменение эффекта.
 * @param id идентификатор строки бонуса.
 * @param classLevel уровень в классе записи-носителя — значение `@classLevel`.
 * @returns бонус листа; null — изменение считает не этот путь.
 */
function toLiveEffectBonus(
  context: LiveBonusContext,
  change: EffectChange,
  id: string,
  classLevel: number,
): InventoryItemBonus | null {
  const target = getEffectBonusTarget(change.key);
  const { mode } = change;

  if (
    !target
    || (mode !== 'add' && mode !== 'multiply')
    || !context.wantedTargetIds.has(getBonusTargetId(target))
  ) {
    return null;
  }

  const numericValue = parseEffectChangeValue(change);

  // Числовое изменение без условия лист уже унёс в снимок бонусов записи —
  // здесь остаётся то, что снимок выразить не может.
  const applies = change.condition
    ? matchesArmorCondition(change.condition, context.armor)
    : numericValue === null;

  const value = applies
    ? (numericValue
      ?? evaluateEffectFormula(context.character, change.value, classLevel))
    : null;

  // Нулевая прибавка ничего не даёт, а умножение на ноль — это итог
  if (value === null || (mode === 'add' && value === 0)) {
    return null;
  }

  return {
    id,
    kind: target.kind,
    key: target.key ?? '',
    value,
    mode,
    priority: change.priority,
  };
}

/**
 * Бонусы, которые снимок записи унести не мог: изменения с условием (его
 * проверяют каждый раз заново — прибавка обязана уйти при снятии доспеха) и с
 * формулой (её значение меняется вместе с характеристиками листа).
 *
 * Условия считаются только о носителе: условие о броске («цель ранена») листу
 * проверить нечем — ни цели, ни оружия в руке у него нет.
 *
 * @param character персонаж.
 * @param targets цели подсчёта.
 * @returns живые бонусы с источниками.
 */
function getLiveEffectBonusEntries(
  character: Character,
  targets: InventoryBonusTarget[],
): PassiveBonusEntry[] {
  const targetIds = targets.map(getBonusTargetId);

  if (targetIds.some((id) => LIVE_BONUS_TARGETS_IN_PROGRESS.has(id))) {
    return [];
  }

  for (const id of targetIds) {
    LIVE_BONUS_TARGETS_IN_PROGRESS.add(id);
  }

  const context: LiveBonusContext = {
    character,
    armor: getSheetArmorState(character),
    wantedTargetIds: new Set(targetIds),
  };

  try {
    return getEffectCarriers(character).flatMap(
      ({ source, effects, classLevel }) =>
        effects.filter(isSelfAppliedEffect).flatMap((effect) =>
          effect.changes
            .map((change, index) =>
              toLiveEffectBonus(
                context,
                change,
                `${effect.id}:${index}`,
                classLevel,
              ),
            )
            .filter((bonus) => bonus !== null)
            .map((bonus) => ({ source, bonus, live: true })),
        ),
    );
  } finally {
    for (const id of targetIds) {
      LIVE_BONUS_TARGETS_IN_PROGRESS.delete(id);
    }
  }
}

/**
 * Приоритет бонуса; не задан — тот же, что у нового изменения эффекта.
 *
 * @param bonus бонус предмета.
 * @returns приоритет применения.
 */
function getInventoryBonusPriority(bonus: InventoryItemBonus): number {
  return bonus.priority ?? DEFAULT_EFFECT_CHANGE_PRIORITY;
}

/**
 * Значение цели после всех прибавок записей листа. Основу лист считает сам
 * (записанная характеристика, модификатор с владением, скорость), а снаряжение,
 * умения и активные эффекты доводят её до итога.
 *
 * @param character персонаж.
 * @param targets цели подсчёта.
 * @param base значение до снаряжения.
 * @returns значение с учётом снаряжения.
 */
export function getInventoryBonusTotal(
  character: Character,
  targets: InventoryBonusTarget[],
  base: number,
): number {
  return getActiveInventoryBonusEntries(character, targets).reduce(
    (value, entry) => applyInventoryBonus(value, entry.bonus),
    base,
  );
}

/**
 * Сведение вкладов в строки разбора: несколько записей одного источника
 * (предмет с двумя бонусами к одной цели) складываются в одну строку, а
 * источники с нулевым итогом пропадают — строка с нулём сбивала бы со счёта.
 *
 * @param contributions вклады записей в порядке подсчёта.
 * @returns вклады источников; пустой список — ненулевых вкладов нет.
 */
function mergeBonusSources(
  contributions: InventoryBonusSource[],
): InventoryBonusSource[] {
  const sources = new Map<string, InventoryBonusSource>();

  for (const contribution of contributions) {
    sources.set(contribution.id, {
      ...contribution,
      value: (sources.get(contribution.id)?.value ?? 0) + contribution.value,
    });
  }

  return [...sources.values()].filter((source) => source.value !== 0);
}

/**
 * Источники, меняющие значение цели, — строками разбора: без них итог не
 * сходится ни с характеристикой, ни с владением. Источником бывает предмет,
 * умение и свой эффект листа; вклад считается по шагам той же свёртки, поэтому
 * повязка интеллекта показывает не «19», а ровно то, на сколько она подняла
 * характеристику.
 *
 * @param character персонаж.
 * @param targets цели подсчёта.
 * @param base значение до прибавок записей.
 * @returns вклады источников; пустой список — таких записей нет.
 */
export function getInventoryBonusSources(
  character: Character,
  targets: InventoryBonusTarget[],
  base: number,
): InventoryBonusSource[] {
  const contributions: InventoryBonusSource[] = [];

  let value = base;

  for (const { source, bonus } of getActiveInventoryBonusEntries(
    character,
    targets,
  )) {
    const next = applyInventoryBonus(value, bonus);

    contributions.push({
      id: source.id,
      name: source.name,
      value: next - value,
    });

    value = next;
  }

  return mergeBonusSources(contributions);
}

/**
 * Цели спасброска: адресные бонусы предметов и общие «ко всем спасброскам»
 * идут одной цепочкой.
 *
 * @param ability характеристика спасброска.
 * @returns цели подсчёта спасброска.
 */
function getSavingThrowBonusTargets(
  ability: AbilityKey,
): InventoryBonusTarget[] {
  return [
    { kind: 'saving-throw', key: ability },
    { kind: 'all-saving-throws' },
  ];
}

/**
 * Цели проверки характеристики: адресные бонусы и общие «ко всем проверкам».
 * Проверка навыка — тоже проверка своей характеристики, поэтому навык берёт
 * эти цели вслед за своей.
 *
 * @param ability характеристика проверки.
 * @returns цели подсчёта проверки.
 */
function getAbilityCheckBonusTargets(
  ability: AbilityKey,
): InventoryBonusTarget[] {
  return [
    { kind: 'ability-check', key: ability },
    { kind: 'all-ability-checks' },
  ];
}

/**
 * Цели проверки навыка: бонусы самого навыка и всё, что усиливает проверки его
 * характеристики (камень удачи прибавляет и к Скрытности).
 *
 * @param skill навык персонажа.
 * @returns цели подсчёта навыка.
 */
function getSkillBonusTargets(skill: CharacterSkill): InventoryBonusTarget[] {
  return [
    { kind: 'skill', key: skill.name },
    ...getAbilityCheckBonusTargets(skill.ability),
  ];
}

/**
 * Спасбросок после прибавок снаряжения: плащ защиты и подобные предметы.
 *
 * @param character персонаж.
 * @param ability характеристика спасброска.
 * @param base значение спасброска до снаряжения.
 * @returns значение спасброска со снаряжением.
 */
export function getInventorySavingThrowTotal(
  character: Character,
  ability: AbilityKey,
  base: number,
): number {
  return getInventoryBonusTotal(
    character,
    getSavingThrowBonusTargets(ability),
    base,
  );
}

/**
 * Вклады записей в спасбросок: адресные и общие вместе, в одном списке разбора.
 *
 * @param character персонаж.
 * @param ability характеристика спасброска.
 * @param base значение спасброска до прибавок записей.
 * @returns вклады источников в спасбросок.
 */
export function getInventorySavingThrowSources(
  character: Character,
  ability: AbilityKey,
  base: number,
): InventoryBonusSource[] {
  return getInventoryBonusSources(
    character,
    getSavingThrowBonusTargets(ability),
    base,
  );
}

/**
 * Персонаж без своих бонусов характеристик. На нём и считаются сами эти бонусы:
 * бонус вида «бонус мастерства» зовёт подсчёт мастерства, а тот умеет брать
 * модификатор характеристики — на исходном персонаже подсчёт пошёл бы по кругу.
 *
 * @param character персонаж.
 * @returns персонаж с пустыми своими бонусами характеристик.
 */
function toBaseAbilityCharacter(character: Character): Character {
  return {
    ...character,
    abilityBonuses: mapValues(character.abilityBonuses, () => []),
  };
}

/**
 * Сумма своих бонусов к значению характеристики.
 *
 * @param character персонаж.
 * @param ability ключ характеристики.
 * @returns вклад своих бонусов в значение характеристики.
 */
export function getAbilityBonusesValue(
  character: Character,
  ability: AbilityKey,
): number {
  const bonuses = character.abilityBonuses[ability];

  if (!bonuses.length) {
    return 0;
  }

  return getCustomBonusesValue(toBaseAbilityCharacter(character), bonuses);
}

/**
 * Значения характеристик с бонусами снаряжения и своими бонусами — именно их
 * показывает лист и от них считаются модификаторы. Правка характеристик идёт по
 * записанным значениям (`character.abilities`), а не по этим.
 *
 * @param character персонаж.
 * @returns значения характеристик со всеми прибавками.
 */
export function getEffectiveAbilities(
  character: Character,
): CharacterAbilities {
  return mapValues(character.abilities, (_score, key) =>
    getEffectiveAbilityScore(character, key),
  );
}

/**
 * Значение характеристики без снаряжения: записанное плюс свои бонусы. От него
 * снаряжение и считает свои прибавки — «поднять до 19» смотрит именно на него.
 *
 * @param character персонаж.
 * @param ability ключ характеристики.
 * @returns значение характеристики без снаряжения.
 */
function getBaseAbilityScore(
  character: Character,
  ability: AbilityKey,
): number {
  return (
    character.abilities[ability] + getAbilityBonusesValue(character, ability)
  );
}

/**
 * Значение одной характеристики с бонусами снаряжения и своими бонусами.
 *
 * @param character персонаж.
 * @param ability ключ характеристики.
 * @returns значение характеристики.
 */
export function getEffectiveAbilityScore(
  character: Character,
  ability: AbilityKey,
): number {
  return getInventoryBonusTotal(
    character,
    [{ kind: 'ability', key: ability }],
    getBaseAbilityScore(character, ability),
  );
}

/**
 * Модификатор характеристики с бонусами снаряжения — им считаются все значения
 * листа: спасброски, навыки, КД, атаки и заклинательство.
 *
 * @param character персонаж.
 * @param ability ключ характеристики.
 * @returns модификатор характеристики.
 */
export function getAbilityModifier(
  character: Character,
  ability: AbilityKey,
): number {
  return getModifier(getEffectiveAbilityScore(character, ability));
}

/**
 * Характеристика инициативы: своя из настроек, а без неё — Ловкость по
 * правилам.
 *
 * @param character персонаж.
 * @returns характеристика, чей модификатор идёт в инициативу.
 */
export function getInitiativeAbility(character: Character): AbilityKey {
  return character.settings.initiativeAbility ?? DEFAULT_INITIATIVE_ABILITY;
}

/**
 * Основа инициативы: своё значение из настроек, а без него — модификатор
 * характеристики инициативы.
 *
 * @param character персонаж.
 * @returns основа инициативы.
 */
export function getBaseInitiativeBonus(character: Character): number {
  return (
    character.settings.customInitiativeBase
    ?? getAbilityModifier(character, getInitiativeAbility(character))
  );
}

/**
 * Бонус инициативы: основа плюс свои бонусы из настроек.
 *
 * @param character персонаж.
 * @returns итоговый бонус инициативы.
 */
export function getInitiativeBonus(character: Character): number {
  const base =
    getBaseInitiativeBonus(character)
    + getCustomBonusesValue(
      character,
      character.settings.customInitiativeBonuses,
    );

  return (
    getInventoryBonusTotal(character, [{ kind: 'initiative' }], base)
    // Инициатива в редакции 2024 — проверка характеристики, а значит бросок
    // к20 со штрафом истощения.
    - getExhaustionD20Penalty(character)
  );
}

/**
 * Суммарный опыт, необходимый для достижения следующего уровня. Для 20-го
 * уровня возвращается порог самого 20-го уровня — выше расти некуда.
 *
 * @param level текущий уровень персонажа.
 * @returns порог опыта следующего уровня.
 */
export function getNextLevelExperience(level: number): number {
  const nextIndex = Math.min(level, LEVEL_XP_THRESHOLDS.length - 1);

  return LEVEL_XP_THRESHOLDS[nextIndex] ?? 0;
}

/**
 * Спасбросок без снаряжения: модификатор характеристики, бонус мастерства при
 * владении, свои бонусы записи и общие бонусы ко всем спасброскам. От него
 * снаряжение и считает свои прибавки.
 *
 * @param character персонаж.
 * @param savingThrow спасбросок персонажа.
 * @returns значение спасброска без снаряжения.
 */
function getBaseSavingThrowValue(
  character: Character,
  savingThrow: CharacterSavingThrow,
): number {
  const proficiencyPart = savingThrow.proficient
    ? getCharacterProficiencyBonus(character)
    : 0;

  return (
    getAbilityModifier(character, savingThrow.ability)
    + proficiencyPart
    + getCustomBonusesValue(character, savingThrow.bonuses)
    + getCustomBonusesValue(character, character.commonSavingThrowBonuses)
  );
}

/**
 * Значение спасброска: основа плюс прибавки снаряжения и штраф истощения.
 *
 * @param character персонаж.
 * @param savingThrow спасбросок персонажа.
 * @returns значение спасброска.
 */
export function getSavingThrowValue(
  character: Character,
  savingThrow: CharacterSavingThrow,
): number {
  return (
    // Плащ защиты и подобные предметы: и адресные бонусы, и «ко всем сразу».
    getInventorySavingThrowTotal(
      character,
      savingThrow.key,
      getBaseSavingThrowValue(character, savingThrow),
    )
    // Спасбросок — бросок к20, поэтому истощение снимает с него свой штраф.
    - getExhaustionD20Penalty(character)
  );
}

/**
 * Спасбросок к правилам: характеристика своя же, без своих бонусов. Владение
 * настройка не трогает — его даёт класс, а не подсчёт.
 *
 * @param savingThrow спасбросок персонажа.
 * @returns спасбросок, считающийся по правилам.
 */
export function toDefaultSavingThrow(
  savingThrow: CharacterSavingThrow,
): CharacterSavingThrow {
  return { ...savingThrow, ability: savingThrow.key, bonuses: [] };
}

/**
 * Спасбросок отличается от правил: характеристика подменена или есть свои
 * бонусы. Общие бонусы листа сюда не входят — они правятся своим блоком.
 *
 * @param savingThrow спасбросок персонажа.
 * @returns `true`, если спасбросок считается не по правилам.
 */
export function isChangedSavingThrow(
  savingThrow: CharacterSavingThrow,
): boolean {
  return (
    savingThrow.ability !== savingThrow.key || savingThrow.bonuses.length > 0
  );
}

/**
 * Спасброски с владениями выбранных характеристик: остальное записей не
 * касается — подменённая характеристика и свои бонусы переживают смену класса.
 *
 * @param savingThrows спасброски персонажа.
 * @param abilities характеристики, спасбросками которых персонаж владеет.
 * @returns спасброски с проставленным владением.
 */
export function withSavingThrowProficiencies(
  savingThrows: CharacterSavingThrow[],
  abilities: AbilityKey[],
): CharacterSavingThrow[] {
  return savingThrows.map((savingThrow) => ({
    ...savingThrow,
    proficient: abilities.includes(savingThrow.key),
  }));
}

/**
 * Приведение спасбросков к записи листа: своим бонусам нужна та же чистка, что
 * и бонусам навыков и настроек.
 *
 * @param savingThrows спасброски из черновика модалки.
 * @returns спасброски для записи в лист.
 */
export function toStoredSavingThrows(
  savingThrows: CharacterSavingThrow[],
): CharacterSavingThrow[] {
  return savingThrows.map((savingThrow) => ({
    ...savingThrow,
    bonuses: toStoredCustomBonuses(savingThrow.bonuses),
  }));
}

/**
 * Значение навыка с учётом уровня владения.
 *
 * @param character персонаж.
 * @param skill навык персонажа.
 * @returns значение навыка.
 */
export function getSkillValue(
  character: Character,
  skill: CharacterSkill,
): number {
  return (
    // Перчатки вора прибавляют к своему навыку, камень удачи — ко всем проверкам.
    getInventoryBonusTotal(
      character,
      getSkillBonusTargets(skill),
      getBaseSkillValue(character, skill),
    )
    // Проверка навыка — бросок к20; пассивное значение считается от неё же,
    // поэтому истощение опускает и его.
    - getExhaustionD20Penalty(character)
  );
}

/**
 * Значение навыка без снаряжения: модификатор характеристики, доля бонуса
 * мастерства по уровню владения и свои бонусы записи.
 *
 * @param character персонаж.
 * @param skill навык персонажа.
 * @returns значение навыка без снаряжения.
 */
function getBaseSkillValue(
  character: Character,
  skill: CharacterSkill,
): number {
  const proficiencyPart =
    getCharacterProficiencyBonus(character)
    * SKILL_PROFICIENCY_MULTIPLIERS[skill.proficiency];

  return (
    getAbilityModifier(character, skill.ability)
    + Math.floor(proficiencyPart)
    + getCustomBonusesValue(character, skill.bonuses)
  );
}

/**
 * Характеристика навыка по правилам: список навыков любого листа заведён из
 * заготовки, поэтому подменённой характеристике всегда есть куда откатиться.
 *
 * @param skillName название навыка.
 * @returns характеристика навыка по правилам; null — навыка нет в заготовке.
 */
export function getDefaultSkillAbility(skillName: string): AbilityKey | null {
  const defaultSkill = DEFAULT_CHARACTER.skills.find(
    (skill) => skill.name === skillName,
  );

  return defaultSkill?.ability ?? null;
}

/**
 * Свой навык игрока: в заготовке листа такого названия нет, значит правилами
 * он не задан. Отдельного признака в документе не нужно — список навыков по
 * правилам закрыт и известен заранее.
 *
 * @param skillName название навыка.
 * @returns `true`, если навык заведён игроком.
 */
export function isCustomSkill(skillName: string): boolean {
  return getDefaultSkillAbility(skillName) === null;
}

/**
 * Название навыка для вывода: данное игроком, а без него — исходное.
 *
 * @param skill навык персонажа.
 * @returns название навыка для листа и PDF.
 */
export function getSkillDisplayName(skill: CharacterSkill): string {
  return skill.customName.trim() || skill.name;
}

/**
 * Есть ли уже навык с таким названием. Сравнение нестрогое (регистр, «ё»,
 * лишние пробелы): «ловкость рук» и «Ловкость  Рук» — один и тот же навык, а
 * два одноимённых навыка сломали бы правку по названию. У переименованного
 * навыка заняты оба названия: исходное остаётся его ключом.
 *
 * @param skills навыки персонажа.
 * @param name проверяемое название.
 * @returns `true`, если навык с таким названием уже есть.
 */
export function hasSkillName(skills: CharacterSkill[], name: string): boolean {
  const key = normalizeCatalogName(name);

  return skills.some(
    (skill) =>
      normalizeCatalogName(skill.name) === key
      || normalizeCatalogName(skill.customName) === key,
  );
}

/**
 * Навыки по правилам, удалённые из листа, — заготовки для их возврата. Уровень
 * владения берётся из журнала выдач: навык, который дал класс или предыстория,
 * возвращается с владением.
 *
 * @param skills навыки персонажа.
 * @param grants журнал выдач персонажа.
 * @returns навыки по правилам, которых в списке нет.
 */
export function getRemovedDefaultSkills(
  skills: CharacterSkill[],
  grants: ProficiencyGrant[],
): CharacterSkill[] {
  const presentNames = new Set(skills.map((skill) => skill.name));

  const removedSkills = DEFAULT_CHARACTER.skills
    .filter((skill) => !presentNames.has(skill.name))
    .map((skill) => ({ ...skill, bonuses: [] }));

  return applyGrantedSkills(removedSkills, [], grants);
}

/**
 * Свой навык из введённого названия: владения и своих бонусов у нового навыка
 * нет — их игрок задаёт в той же модалке.
 *
 * @param name название навыка.
 * @param ability характеристика навыка.
 * @returns свой навык для списка навыков листа.
 */
export function toCustomSkill(
  name: string,
  ability: AbilityKey,
): CharacterSkill {
  return {
    name: name.trim(),
    customName: '',
    ability,
    proficiency: 'none',
    bonuses: [],
  };
}

/**
 * Навыки в порядке хранения — по исходным названиям. Переименование этот
 * порядок не меняет: слияние одновременных правок листа сопоставляет навыки по
 * позициям, и перестановка смешала бы чужие правки. Для вывода порядок даёт
 * {@link sortSkillsByDisplayName}.
 *
 * @param skills навыки персонажа.
 * @returns навыки, отсортированные по исходному названию.
 */
export function sortSkillsByName(skills: CharacterSkill[]): CharacterSkill[] {
  return [...skills].sort((left, right) =>
    left.name.localeCompare(right.name, 'ru'),
  );
}

/**
 * Навыки по алфавиту выводимых названий: и свой, и переименованный навык ищут в
 * панели листа и в PDF по тому названию, которое там видно.
 *
 * @param skills навыки персонажа.
 * @returns навыки, отсортированные по названию для вывода.
 */
export function sortSkillsByDisplayName(
  skills: CharacterSkill[],
): CharacterSkill[] {
  return [...skills].sort((left, right) =>
    getSkillDisplayName(left).localeCompare(getSkillDisplayName(right), 'ru'),
  );
}

/**
 * Приведение своих бонусов к записи листа: числа округляются и ограничиваются
 * допустимым диапазоном, пометки источников обрезаются по краям. Очищенное
 * поле ввода отдаёт `NaN`, а свои бонусы входят в бонус мастерства — без этой
 * подстраховки `NaN` разошёлся бы по всему листу: спасброски, навыки, атаки и
 * сложность спасбросков от заклинаний стали бы пустыми.
 *
 * @param bonuses свои бонусы из черновика формы.
 * @param min наименьшее значение бонуса; по умолчанию — общий предел листа.
 * @param max наибольшее значение бонуса; по умолчанию — общий предел листа.
 * @returns свои бонусы для записи в лист.
 */
export function toStoredCustomBonuses(
  bonuses: CharacterCustomBonus[],
  min: number = CUSTOM_BONUS_MIN,
  max: number = CUSTOM_BONUS_MAX,
): CharacterCustomBonus[] {
  return bonuses.map((bonus) => ({
    ...bonus,
    value: Number.isFinite(bonus.value)
      ? clamp(Math.trunc(bonus.value), min, max)
      : 0,
    label: bonus.label.trim(),
  }));
}

/**
 * Приведение своего значения основы к записи листа: чистка та же, что у своих
 * бонусов, а `null` (счёт по правилам) остаётся собой.
 *
 * @param base своё значение основы из черновика формы.
 * @param min наименьшее значение; по умолчанию — общий предел листа.
 * @param max наибольшее значение; по умолчанию — общий предел листа.
 * @returns своё значение основы для записи в лист.
 */
export function toStoredCustomBase(
  base: number | null,
  min: number = CUSTOM_BONUS_MIN,
  max: number = CUSTOM_BONUS_MAX,
): number | null {
  if (base === null) {
    return null;
  }

  return Number.isFinite(base) ? clamp(Math.trunc(base), min, max) : 0;
}

/**
 * Приведение настроек листа к записи: своим бонусам мастерства и инициативы
 * нужна та же чистка, что и бонусам навыка.
 *
 * @param settings настройки из черновика модалки.
 * @returns настройки для записи в лист.
 */
export function toStoredSettings(
  settings: CharacterSettings,
): CharacterSettings {
  return {
    ...settings,
    customProficiencyBase: toStoredCustomBase(settings.customProficiencyBase),
    customProficiencyBonuses: toStoredCustomBonuses(
      settings.customProficiencyBonuses,
    ),
    customInitiativeBase: toStoredCustomBase(settings.customInitiativeBase),
    customInitiativeBonuses: toStoredCustomBonuses(
      settings.customInitiativeBonuses,
    ),
    // Бонус скорости меряется в единицах передвижения, а не в очках броска,
    // поэтому предел у него свой: общие ±10 срезали бы монашеские +30 к ходьбе.
    customSpeedBonuses: mapValues(settings.customSpeedBonuses, (bonuses) =>
      toStoredCustomBonuses(bonuses, SPEED_BONUS_MIN, SPEED_BONUS_MAX),
    ),
  };
}

/**
 * Проверка, что источник своего бонуса — уровень класса персонажа: у таких
 * источников хвостом значения идёт url класса.
 *
 * @param source источник своего бонуса.
 * @returns true — источником выбран уровень класса.
 */
function isClassLevelSource(
  source: CustomBonusSource,
): source is CustomBonusClassSource {
  return source.startsWith(CUSTOM_BONUS_CLASS_SOURCE_PREFIX);
}

/**
 * Источник своего бонуса одним значением — для селектора, где своё число,
 * бонус мастерства, уровни и характеристики стоят общим списком.
 *
 * @param bonus свой бонус.
 * @returns источник бонуса.
 */
export function getCustomBonusSource(
  bonus: CharacterCustomBonus,
): CustomBonusSource {
  if (bonus.kind === 'ability') {
    return bonus.ability;
  }

  if (bonus.kind === 'classLevel') {
    return `${CUSTOM_BONUS_CLASS_SOURCE_PREFIX}${bonus.classUrl}`;
  }

  if (bonus.kind === 'level') {
    return CUSTOM_BONUS_LEVEL_SOURCE;
  }

  return bonus.kind === 'proficiency'
    ? CUSTOM_BONUS_PROFICIENCY_SOURCE
    : CUSTOM_BONUS_FLAT_SOURCE;
}

/**
 * Смена источника своего бонуса: вид и характеристика берутся из выбранного
 * источника, а своё число остаётся нетронутым — оно ждёт возврата к нему.
 *
 * @param bonus свой бонус.
 * @param source выбранный источник бонуса.
 * @returns бонус с новым источником.
 */
export function withCustomBonusSource(
  bonus: CharacterCustomBonus,
  source: CustomBonusSource,
): CharacterCustomBonus {
  if (source === CUSTOM_BONUS_FLAT_SOURCE) {
    return { ...bonus, kind: 'flat' };
  }

  if (source === CUSTOM_BONUS_PROFICIENCY_SOURCE) {
    return { ...bonus, kind: 'proficiency' };
  }

  if (source === CUSTOM_BONUS_LEVEL_SOURCE) {
    return { ...bonus, kind: 'level' };
  }

  if (isClassLevelSource(source)) {
    return {
      ...bonus,
      kind: 'classLevel',
      classUrl: source.slice(CUSTOM_BONUS_CLASS_SOURCE_PREFIX.length),
    };
  }

  return { ...bonus, kind: 'ability', ability: source };
}

/**
 * Варианты источника своего бонуса для селектора строки: к источникам раздела
 * добавлены уровни классов персонажа. Константой они не лежат — классы у
 * каждого листа свои; в списке уровни классов встают сразу за уровнем
 * персонажа, рядом с ним их и ищут.
 *
 * @param character персонаж.
 * @param sourceItems источники бонуса, разрешённые разделу.
 * @returns источники бонуса вместе с уровнями классов персонажа.
 */
export function getCustomBonusSourceOptions(
  character: Character,
  sourceItems: CustomBonusSourceOption[],
): CustomBonusSourceOption[] {
  const classItems = getCharacterClasses(
    character,
  ).map<CustomBonusSourceOption>((characterClass) => ({
    label: `${CUSTOM_BONUS_KIND_LABELS.classLevel}: ${characterClass.name}`,
    value: `${CUSTOM_BONUS_CLASS_SOURCE_PREFIX}${characterClass.url}`,
  }));

  return sourceItems.flatMap((option) =>
    option.value === CUSTOM_BONUS_LEVEL_SOURCE
      ? [option, ...classItems]
      : [option],
  );
}

/**
 * Класс персонажа, чей уровень идёт в свой бонус.
 *
 * @param character персонаж.
 * @param bonus свой бонус на уровень класса.
 * @returns класс-источник; undefined — такого класса у персонажа нет.
 */
function getCustomBonusClass(
  character: Character,
  bonus: CharacterCustomBonus,
): CharacterClass | undefined {
  return getCharacterClasses(character).find(
    (characterClass) => characterClass.url === bonus.classUrl,
  );
}

/**
 * Значение одного своего бонуса: модификатор выбранной характеристики либо
 * своё число.
 *
 * @param character персонаж.
 * @param bonus свой бонус.
 * @returns вклад бонуса в итоговое значение.
 */
export function getCustomBonusValue(
  character: Character,
  bonus: CharacterCustomBonus,
): number {
  // Выключенный игроком бонус хранится ради быстрого возврата (щит за спиной),
  // но ничего не прибавляет.
  if (bonus.disabled) {
    return 0;
  }

  if (bonus.kind === 'ability') {
    return getAbilityModifier(character, bonus.ability);
  }

  // Бонус мастерства растёт с уровнем, поэтому своим числом он не описывается:
  // «Бдительный» прибавляет к инициативе именно его, а не +2 навсегда.
  if (bonus.kind === 'proficiency') {
    return getCharacterProficiencyBonus(character);
  }

  if (bonus.kind === 'level') {
    return character.level;
  }

  // Уровень пропавшего класса — ноль: мультикласс могли снять уже после того,
  // как игрок завёл бонус, и лист не должен считать прибавку от того, чего у
  // персонажа больше нет.
  if (bonus.kind === 'classLevel') {
    return getCustomBonusClass(character, bonus)?.level ?? 0;
  }

  // Записанный бонус уже приведён `toStoredCustomBonuses`, но черновики форм
  // считаются этой же функцией: очищенное поле ввода отдаёт NaN, и без
  // подстраховки он расползся бы по всему предпросмотру — значению навыка,
  // плиткам разбора и итогам.
  return Number.isFinite(bonus.value) ? bonus.value : 0;
}

/**
 * Сумма своих бонусов сверх правил.
 *
 * @param character персонаж.
 * @param bonuses свои бонусы.
 * @returns суммарный вклад своих бонусов.
 */
export function getCustomBonusesValue(
  character: Character,
  bonuses: CharacterCustomBonus[],
): number {
  return bonuses.reduce(
    (sum, bonus) => sum + getCustomBonusValue(character, bonus),
    0,
  );
}

/**
 * Подпись источника бонуса: своя пометка игрока, а без неё — характеристика,
 * класс-источник или общее название своего бонуса.
 *
 * @param character персонаж.
 * @param bonus свой бонус.
 * @returns подпись источника бонуса.
 */
export function getCustomBonusLabel(
  character: Character,
  bonus: CharacterCustomBonus,
): string {
  if (bonus.label) {
    return bonus.label;
  }

  if (bonus.kind === 'ability') {
    return ABILITY_LABELS[bonus.ability];
  }

  // Класс назван по имени: у мультикласса «Уровень класса» не сказало бы, от
  // какого именно класса взялась прибавка. Класса уже нет — остаётся общая
  // подпись вида, как и у бонуса, который ничего не даёт.
  if (bonus.kind === 'classLevel') {
    const bonusClass = getCustomBonusClass(character, bonus);

    return bonusClass
      ? `${CUSTOM_BONUS_KIND_LABELS.classLevel}: ${bonusClass.name}`
      : CUSTOM_BONUS_KIND_LABELS.classLevel;
  }

  if (bonus.kind === 'level') {
    return CUSTOM_BONUS_KIND_LABELS.level;
  }

  return bonus.kind === 'proficiency'
    ? CUSTOM_BONUS_KIND_LABELS.proficiency
    : CUSTOM_FLAT_BONUS_LABEL;
}

/**
 * Разбор значения навыка на слагаемые: характеристика, бонус мастерства по
 * уровню владения и каждый свой бонус. Владения нет — бонуса мастерства в
 * разборе тоже нет, показывать нулевую строку незачем.
 *
 * @param character персонаж.
 * @param skill навык персонажа.
 * @returns слагаемые значения навыка в порядке подсчёта.
 */
export function getSkillBreakdown(
  character: Character,
  skill: CharacterSkill,
): BonusBreakdownPart[] {
  const proficiencyPart = Math.floor(
    getCharacterProficiencyBonus(character)
      * SKILL_PROFICIENCY_MULTIPLIERS[skill.proficiency],
  );

  const proficiencyParts: BonusBreakdownPart[] =
    skill.proficiency === 'none'
      ? []
      : [
          {
            id: 'proficiency',
            label: SKILL_PROFICIENCY_LABELS[skill.proficiency],
            formattedValue: getFormattedBonus(proficiencyPart),
          },
        ];

  // Истощение снимает своё с каждой проверки: без строки разбора значение
  // навыка не сходилось бы ни с характеристикой, ни с владением.
  const exhaustionPenalty = getExhaustionD20Penalty(character);

  const exhaustionParts: BonusBreakdownPart[] =
    exhaustionPenalty === 0
      ? []
      : [
          {
            id: 'exhaustion',
            label: EXHAUSTION_LABELS.title,
            formattedValue: getFormattedBonus(-exhaustionPenalty),
          },
        ];

  return [
    {
      id: 'ability',
      label: ABILITY_LABELS[skill.ability],
      formattedValue: getFormattedBonus(
        getAbilityModifier(character, skill.ability),
      ),
    },
    ...proficiencyParts,
    ...skill.bonuses.map((bonus) => ({
      id: bonus.id,
      label: getCustomBonusLabel(character, bonus),
      formattedValue: getFormattedBonus(getCustomBonusValue(character, bonus)),
    })),
    ...getInventoryBonusSources(
      character,
      getSkillBonusTargets(skill),
      getBaseSkillValue(character, skill),
    ).map((source) => ({
      id: source.id,
      label: source.name,
      formattedValue: getFormattedBonus(source.value),
    })),
    ...exhaustionParts,
  ];
}

/**
 * Подсказка к значению навыка со своими бонусами: без разбора итог не сходится
 * с характеристикой строки. Навык по правилам объяснять нечего — у него `null`.
 *
 * @param character персонаж.
 * @param skill навык персонажа.
 * @returns разбор значения строкой или null.
 */
export function getSkillBonusHint(
  character: Character,
  skill: CharacterSkill,
): string | null {
  if (!skill.bonuses.length && getExhaustionD20Penalty(character) === 0) {
    return null;
  }

  return getSkillBreakdown(character, skill)
    .map((part) => `${part.label} ${part.formattedValue}`)
    .join(' · ');
}

/**
 * Разбор значения спасброска на слагаемые: характеристика, бонус мастерства при
 * владении, каждый свой бонус записи и каждый общий бонус листа. Владения нет —
 * бонуса мастерства в разборе тоже нет, показывать нулевую строку незачем.
 *
 * @param character персонаж.
 * @param savingThrow спасбросок персонажа.
 * @returns слагаемые значения спасброска в порядке подсчёта.
 */
export function getSavingThrowBreakdown(
  character: Character,
  savingThrow: CharacterSavingThrow,
): BonusBreakdownPart[] {
  const proficiencyParts: BonusBreakdownPart[] = savingThrow.proficient
    ? [
        {
          id: 'proficiency',
          label: SAVING_THROW_PROFICIENCY_LABELS.proficient,
          formattedValue: getFormattedBonus(
            getCharacterProficiencyBonus(character),
          ),
        },
      ]
    : [];

  // Истощение снимает своё с каждого броска к20: без строки разбора значение
  // спасброска не сходилось бы ни с характеристикой, ни с владением.
  const exhaustionPenalty = getExhaustionD20Penalty(character);

  const exhaustionParts: BonusBreakdownPart[] =
    exhaustionPenalty === 0
      ? []
      : [
          {
            id: 'exhaustion',
            label: EXHAUSTION_LABELS.title,
            formattedValue: getFormattedBonus(-exhaustionPenalty),
          },
        ];

  return [
    {
      id: 'ability',
      label: ABILITY_LABELS[savingThrow.ability],
      formattedValue: getFormattedBonus(
        getAbilityModifier(character, savingThrow.ability),
      ),
    },
    ...proficiencyParts,
    ...[...savingThrow.bonuses, ...character.commonSavingThrowBonuses].map(
      (bonus) => ({
        id: bonus.id,
        label: getCustomBonusLabel(character, bonus),
        formattedValue: getFormattedBonus(
          getCustomBonusValue(character, bonus),
        ),
      }),
    ),
    // Предмет в разборе назван по имени: игрок должен видеть, что именно
    // прибавляет к спасброску, а не безымянную строку «снаряжение».
    ...getInventorySavingThrowSources(
      character,
      savingThrow.key,
      getBaseSavingThrowValue(character, savingThrow),
    ).map((source) => ({
      id: source.id,
      label: source.name,
      formattedValue: getFormattedBonus(source.value),
    })),
    ...exhaustionParts,
  ];
}

/**
 * Подсказка к значению спасброска: без разбора итог не сходится ни с подписью
 * строки, ни с характеристикой. Спасбросок по правилам объяснять нечего — у
 * него `null`.
 *
 * @param character персонаж.
 * @param savingThrow спасбросок персонажа.
 * @returns разбор значения строкой или null.
 */
export function getSavingThrowBonusHint(
  character: Character,
  savingThrow: CharacterSavingThrow,
): string | null {
  const isPlain =
    !isChangedSavingThrow(savingThrow)
    && character.commonSavingThrowBonuses.length === 0
    && getInventorySavingThrowSources(
      character,
      savingThrow.key,
      getBaseSavingThrowValue(character, savingThrow),
    ).length === 0
    && getExhaustionD20Penalty(character) === 0;

  if (isPlain) {
    return null;
  }

  return getSavingThrowBreakdown(character, savingThrow)
    .map((part) => `${part.label} ${part.formattedValue}`)
    .join(' · ');
}

/**
 * Проверка, что значение — ключ характеристики: известный ключ тот, у которого
 * есть подпись в `ABILITY_LABELS`.
 *
 * @param candidate проверяемое значение.
 * @returns `true`, если значение — ключ характеристики.
 */
function isAbilityKey(candidate: unknown): candidate is AbilityKey {
  return typeof candidate === 'string' && candidate in ABILITY_LABELS;
}

/**
 * Характеристики в порядке листа (`ABILITY_ORDER`), а не в очерёдности выбора:
 * в селектах порядок задают клики игрока, а читаться список должен так же, как
 * блок характеристик. Повторы отбрасываются.
 *
 * @param abilities выбранные характеристики в произвольном порядке.
 * @returns выбранные характеристики в порядке листа.
 */
export function sortAbilityKeys(abilities: AbilityKey[]): AbilityKey[] {
  return ABILITY_ORDER.filter((key) => abilities.includes(key));
}

/**
 * Разбор значения множественного селекта характеристик: компонент отдаёт его
 * нетипизированным, поэтому в список попадают только известные ключи — сразу в
 * порядке листа.
 *
 * @param value значение множественного селекта характеристик.
 * @returns выбранные характеристики в порядке листа.
 */
export function toSelectedAbilityKeys(value: unknown): AbilityKey[] {
  const selected = Array.isArray(value) ? value : [];

  return sortAbilityKeys(selected.filter(isAbilityKey));
}

/**
 * Разбор значения характеристики на слагаемые: записанное значение, каждый
 * предмет по названию и каждый свой бонус по пометке. Предмет и свой бонус
 * названы поимённо — игрок должен видеть, что именно поднимает характеристику.
 *
 * @param character персонаж.
 * @param ability ключ характеристики.
 * @returns слагаемые значения характеристики в порядке подсчёта.
 */
export function getAbilityScoreBreakdown(
  character: Character,
  ability: AbilityKey,
): BonusBreakdownPart[] {
  // Бонусы считаются на том же базовом персонаже, что и в подсчёте значения:
  // иначе бонус мастерства в разборе разошёлся бы с итогом на плитке.
  const baseCharacter = toBaseAbilityCharacter(character);

  return [
    {
      id: 'score',
      label: SHEET_ABILITY_SETTINGS_LABELS.breakdownScore,
      formattedValue: String(character.abilities[ability]),
    },
    ...character.abilityBonuses[ability].map((bonus) => ({
      id: bonus.id,
      label: getCustomBonusLabel(character, bonus),
      formattedValue: getFormattedBonus(
        getCustomBonusValue(baseCharacter, bonus),
      ),
    })),
    // Снаряжение идёт последним — в том же порядке, в каком считается значение:
    // повязка интеллекта поднимает характеристику уже со своими бонусами.
    ...getInventoryBonusSources(
      character,
      [{ kind: 'ability', key: ability }],
      getBaseAbilityScore(character, ability),
    ).map((source) => ({
      id: source.id,
      label: source.name,
      formattedValue: getFormattedBonus(source.value),
    })),
  ];
}

/**
 * Подсказка к значению характеристики: без разбора не понять, почему на плитке
 * одно число, а в настройке другое. Значению без прибавок объяснять нечего — у
 * него `null`.
 *
 * @param character персонаж.
 * @param ability ключ характеристики.
 * @returns разбор значения строкой или null.
 */
export function getAbilityScoreHint(
  character: Character,
  ability: AbilityKey,
): string | null {
  const isPlain =
    getEffectiveAbilityScore(character, ability)
    === character.abilities[ability];

  if (isPlain) {
    return null;
  }

  return getAbilityScoreBreakdown(character, ability)
    .map((part) => `${part.label} ${part.formattedValue}`)
    .join(' · ');
}

/**
 * Строки блока характеристик.
 *
 * @param character персонаж.
 * @returns строки для отображения характеристик.
 */
export function getAbilityRows(character: Character): AbilityRow[] {
  const abilities = getEffectiveAbilities(character);

  return ABILITY_ORDER.map((key) => ({
    key,
    label: ABILITY_LABELS[key],
    shortLabel: ABILITY_SHORT_LABELS[key],
    score: abilities[key],
    formattedModifier: getFormattedModifier(abilities[key]),
    // Плитка показывает значение с прибавками, а правится записанное: без
    // разницы игрок не понял бы, почему в настройке другое число.
    bonus: abilities[key] - character.abilities[key],
    bonusHint: getAbilityScoreHint(character, key),
  }));
}

/**
 * Строки блока спасбросков.
 *
 * @param character персонаж.
 * @returns строки для отображения спасбросков.
 */
export function getSavingThrowRows(character: Character): SavingThrowRow[] {
  return character.savingThrows.map((savingThrow) => {
    const value = getSavingThrowValue(character, savingThrow);

    return {
      key: savingThrow.key,
      label: `${ABILITY_SHORT_LABELS[savingThrow.key]}.`,
      ability: savingThrow.ability,
      proficient: savingThrow.proficient,
      value,
      formattedValue: getFormattedBonus(value),
      bonusHint: getSavingThrowBonusHint(character, savingThrow),
    };
  });
}

/**
 * Характеристики, от которых навык получает свои бонусы: только вид
 * «модификатор характеристики», без повторов и без характеристики самого
 * навыка — она в строке и так есть.
 *
 * @param skill навык персонажа.
 * @returns характеристики-источники бонусов навыка.
 */
function getSkillBonusAbilities(skill: CharacterSkill): AbilityKey[] {
  const abilities = skill.bonuses
    .filter(
      (bonus) => bonus.kind === 'ability' && bonus.ability !== skill.ability,
    )
    .map((bonus) => bonus.ability);

  return [...new Set(abilities)];
}

/**
 * Строки списка навыков.
 *
 * @param character персонаж.
 * @returns строки для отображения навыков с пассивными значениями.
 */
export function getSkillRows(character: Character): SkillRow[] {
  return sortSkillsByDisplayName(character.skills).map((skill) => {
    const value = getSkillValue(character, skill);

    return {
      name: skill.name,
      displayName: getSkillDisplayName(skill),
      ability: skill.ability,
      bonusAbilities: getSkillBonusAbilities(skill),
      abilityLabel: ABILITY_SHORT_LABELS[skill.ability],
      proficiency: skill.proficiency,
      value,
      formattedModifier: getFormattedBonus(value),
      passiveValue: PASSIVE_SKILL_BASE + value,
      bonusHint: getSkillBonusHint(character, skill),
    };
  });
}

/**
 * Группы списка навыков. Без группировки список остаётся одной группой без
 * подписи — так и панель, и модалка настройки рисуют его одним и тем же
 * списком, без второй ветки разметки. С группировкой навыки идут в порядке
 * характеристик, а внутри группы — в исходном порядке (по алфавиту, как их
 * хранит лист); характеристику навыку даёт только его собственная, свои бонусы
 * от других характеристик группу не задают. Характеристики без навыков
 * пропускаются: у Телосложения по правилам их нет вовсе.
 *
 * Записи навыков берутся любые: панель листа группирует готовые строки, а
 * модалка настройки — сами навыки черновика.
 *
 * @param rows записи навыков с характеристикой.
 * @param groupedByAbility группировать ли навыки по характеристикам.
 * @returns группы навыков для вывода.
 */
export function getSkillRowGroups<Row extends { ability: AbilityKey }>(
  rows: Row[],
  groupedByAbility: boolean,
): Array<SkillRowGroup<Row>> {
  if (!groupedByAbility) {
    return [
      { key: SKILL_GROUP_ALL_KEY, ability: null, title: null, rows: [...rows] },
    ];
  }

  return ABILITY_ORDER.map((ability) => ({
    key: ability,
    ability,
    title: ABILITY_LABELS[ability],
    rows: rows.filter((row) => row.ability === ability),
  })).filter((group) => group.rows.length > 0);
}

/**
 * Суммарный переносимый вес в фунтах: предметы с учётом количества плюс
 * стандартные монеты — по правилам 2024 монета весит 1/50 фунта. Округляется
 * до одного знака: вес предмета бывает дробным (например, 0,5 фунта).
 *
 * @param inventoryItems предметы инвентаря.
 * @param currency стандартные монеты персонажа.
 * @returns суммарный переносимый вес.
 */
export function getInventoryWeight(
  inventoryItems: CharacterInventoryItem[],
  currency: CharacterCurrency,
): number {
  const itemsWeight = inventoryItems.reduce(
    (sum, inventoryItem) => sum + inventoryItem.weight * inventoryItem.quantity,
    0,
  );

  const coinsCount = CURRENCY_ORDER.reduce(
    (sum, key) => sum + currency[key],
    0,
  );

  const total = itemsWeight + coinsCount / COINS_PER_WEIGHT_UNIT;

  const factor = 10 ** WEIGHT_DECIMALS;

  return Math.round(total * factor) / factor;
}

/**
 * Группировка предметов инвентаря по категориям в порядке каталога: оружие,
 * доспехи, прочее; внутри группы — по алфавиту. Пустые группы пропускаются.
 *
 * @param inventoryItems предметы инвентаря.
 * @returns группы предметов с подписями для разделителей.
 */
export function getInventoryGroups(
  inventoryItems: CharacterInventoryItem[],
): CharacterInventoryGroup[] {
  return INVENTORY_CATEGORY_ORDER.map((category) => ({
    category,
    title: INVENTORY_CATEGORY_TITLES[category],
    items: inventoryItems
      .filter((inventoryItem) => inventoryItem.category === category)
      .sort((left, right) => left.name.localeCompare(right.name, 'ru')),
  })).filter((group) => group.items.length > 0);
}

/**
 * Порядок групп редкости: сначала редкости в порядке словаря, затем
 * незнакомые словарю — по алфавиту.
 *
 * @param rarityKeys редкости, встретившиеся в каталоге.
 * @param rarityOrder редкости в порядке словаря.
 * @returns редкости в порядке следования групп.
 */
function getMagicItemRarityKeyOrder(
  rarityKeys: string[],
  rarityOrder: Set<string>,
): string[] {
  const knownKeys = [...rarityOrder].filter((rarity) =>
    rarityKeys.includes(rarity),
  );

  const unknownKeys = rarityKeys
    .filter((rarityKey) => !rarityOrder.has(rarityKey))
    .sort(sortString);

  return [...knownKeys, ...unknownKeys];
}

/**
 * Группировка каталога магических предметов в модалке добавления: по редкости
 * в порядке словаря, по категории — по алфавиту, либо одной группой без
 * подписи. Внутри группы предметы идут по русскому названию, а предметы без
 * значения поля собираются в отдельную группу в конце списка.
 *
 * @param catalogItems магические предметы каталога.
 * @param grouping выбранная группировка.
 * @param rarityOrder редкости в порядке словаря.
 * @returns группы предметов с подписями для разделителей.
 */
export function getMagicItemCatalogGroups<TItem extends MagicItemCatalogItem>(
  catalogItems: TItem[],
  grouping: MagicItemCatalogGrouping,
  rarityOrder: Set<string>,
): MagicItemCatalogGroup<TItem>[] {
  const sortedItems = [...catalogItems].sort((left, right) =>
    sortString(left.name, right.name),
  );

  if (grouping === 'NONE') {
    return sortedItems.length
      ? [{ key: '', label: '', items: sortedItems }]
      : [];
  }

  const itemsByKey = new Map<string, TItem[]>();

  for (const catalogItem of sortedItems) {
    const groupKey =
      grouping === 'RARITY' ? catalogItem.rarity : catalogItem.category;

    const groupItems = itemsByKey.get(groupKey);

    if (groupItems) {
      groupItems.push(catalogItem);
    } else {
      itemsByKey.set(groupKey, [catalogItem]);
    }
  }

  const filledKeys = [...itemsByKey.keys()].filter((groupKey) => groupKey);

  const orderedKeys =
    grouping === 'RARITY'
      ? getMagicItemRarityKeyOrder(filledKeys, rarityOrder)
      : filledKeys.sort(sortString);

  // Предметы без редкости или категории выпадают и из словаря, и из алфавита,
  // поэтому их группа всегда последняя.
  const groupKeys = itemsByKey.has('') ? [...orderedKeys, ''] : orderedKeys;

  return groupKeys.map((groupKey) => ({
    key: groupKey,
    label: groupKey
      ? upperFirst(groupKey)
      : MAGIC_ITEM_CATALOG_EMPTY_GROUP_LABELS[grouping],
    items: itemsByKey.get(groupKey) ?? [],
  }));
}

/**
 * Идентификатор предмета инвентаря по разделу-источнику и URL предмета.
 *
 * @param origin раздел-источник предмета.
 * @param itemUrl URL предмета из ответа API.
 * @returns устойчивый идентификатор предмета инвентаря.
 */
export function getInventoryItemId(
  origin: InventoryItemOrigin,
  itemUrl: string,
): string {
  return `${origin}:${itemUrl}`;
}

/**
 * Разбор строки веса предмета (например, «20 фнт.» или «0,5 фнт.»).
 *
 * @param weightText строка веса из ответа API.
 * @returns вес в фунтах; 0 — не распознан.
 */
export function parseItemWeight(weightText: string): number {
  const weightMatch = /(\d+(?:[.,]\d+)?)/.exec(weightText);

  return weightMatch?.[1] ? Number(weightMatch[1].replace(',', '.')) : 0;
}

/**
 * Сборка предмета инвентаря из детали предмета раздела «Предметы»: одна штука.
 *
 * @param summary деталь предмета.
 * @returns предмет инвентаря для вкладки «Снаряжение».
 */
export function buildInventoryItem(
  summary: ItemSummary,
): CharacterInventoryItem {
  return {
    id: getInventoryItemId('item', summary.url),
    url: summary.url,
    name: summary.name,
    category: summary.category,
    typesLabel: summary.typesLabel,
    cost: summary.cost,
    weight: summary.weight,
    quantity: 1,
    armor: summary.armor,
    armorClassBonus: MAGIC_ITEM_BONUS_NONE,
    weapon: summary.weapon,
    equipped: false,
    twoHanded: false,
    attackAbility: null,
    // Влияние предмета на лист мастерская описывает активными эффектами — теми
    // же, что у магического предмета: лист берёт из них числовые изменения.
    bonuses: toInventoryBonusesFromEffects(summary.activeEffects),
    // Эффекты остаются и целиком: флаги режима броска в бонус не превращаются.
    activeEffects: summary.activeEffects,
    // Настройка бывает только у магии — раздел «Предметы» её не знает.
    ...DEFAULT_INVENTORY_MAGIC_STATE,
    // Использования («Набор целителя») идут тем же счётчиком, что заряды
    // магии; свежий предмет приходит с полным запасом, а вернуть его можно
    // только из меню предмета.
    charges: getInventoryCharges(summary.uses ?? 0, null, 'uses'),
    // Ключ только у наборов: у остальных записей снимок не меняется
    ...(summary.contents?.length
      ? { kitContents: summary.contents.map((entry) => ({ ...entry })) }
      : {}),
  };
}

/**
 * Позиции набора в виде позиций стартового снаряжения: распаковка собирает
 * предметы тем же путём — каталожные догружаются деталью, остальные становятся
 * своими предметами по названию.
 *
 * @param kitContents содержимое набора.
 * @returns позиции для сборки предметов инвентаря.
 */
export function toKitEquipmentItems(
  kitContents: InventoryKitEntry[],
): StartingEquipmentItem[] {
  return kitContents.map((entry) => ({
    url: entry.url ?? '',
    name: entry.name,
    hint: entry.description,
    quantity: entry.quantity,
  }));
}

/**
 * Распаковка одного набора: его позиции ложатся в инвентарь (совпавшие с уже
 * лежащими складываются по количеству), а сам набор уходит — строка целиком
 * или одна штука, если наборов несколько.
 *
 * @param inventory текущий инвентарь персонажа.
 * @param kitId идентификатор записи набора.
 * @param unpackedItems предметы из содержимого набора.
 * @returns новый инвентарь; прежний — набора в инвентаре нет.
 */
export function unpackInventoryKitItems(
  inventory: CharacterInventoryItem[],
  kitId: string,
  unpackedItems: CharacterInventoryItem[],
): CharacterInventoryItem[] {
  const kit = inventory.find((inventoryItem) => inventoryItem.id === kitId);

  if (!kit) {
    return inventory;
  }

  const withoutKit =
    kit.quantity > 1
      ? inventory.map((inventoryItem) =>
          inventoryItem.id === kitId
            ? { ...inventoryItem, quantity: inventoryItem.quantity - 1 }
            : inventoryItem,
        )
      : inventory.filter((inventoryItem) => inventoryItem.id !== kitId);

  return mergeInventoryItems(withoutKit, unpackedItems);
}

/**
 * Стоимость в золотых монетах из подписи справочника («10 зм», «5 см»).
 * Разряды числа справочник разделяет пробелом («1 500 зм»), в том числе
 * неразрывным, поэтому пробелы внутри числа склеиваются: иначе у латных
 * доспехов читалось бы 500 вместо 1500.
 *
 * @param costText подпись стоимости из ответа API.
 * @returns стоимость в золотых; null — подпись не распознана («варьируется»).
 */
export function parseItemCostInGold(costText: string): number | null {
  // Класс `\s` покрывает и обычный пробел, и неразрывный — им справочник
  // разделяет разряды числа. После пробела внутри числа цифра обязательна,
  // иначе разделитель разрядов и пробел перед монетой стали бы разменными.
  const costMatch = /(\d+(?:\s\d+)*(?:[.,]\d+)?)\s*([^\s\d]+)/.exec(costText);

  if (!costMatch?.[1] || !costMatch[2]) {
    return null;
  }

  const currencyKey = CURRENCY_KEYS_BY_LABEL[costMatch[2].toLowerCase()];

  if (!currencyKey) {
    return null;
  }

  const amount = Number(costMatch[1].replace(/\s/g, '').replace(',', '.'));

  return Number.isFinite(amount)
    ? amount * CURRENCY_GOLD_RATES[currencyKey]
    : null;
}

/**
 * Стоимость в медных монетах из подписи справочника («10 зм» → 1000).
 *
 * @param costText подпись стоимости из ответа API.
 * @returns стоимость в медных; null — подпись не распознана или пуста.
 */
export function parseItemCostInCopper(costText: string): number | null {
  const gold = parseItemCostInGold(costText);

  return gold === null ? null : Math.round(gold * CURRENCY_COPPER_RATES.gold);
}

/**
 * Суммарная стоимость покупки в медных монетах: цена штуки на количество по
 * каждой позиции. Предметы с нераспознанной или пустой ценой бесплатны.
 *
 * @param purchaseLines позиции покупки: подпись цены штуки и количество.
 * @returns сумма в медных монетах.
 */
export function getPurchaseCostInCopper(
  purchaseLines: Array<Pick<ItemPurchaseLine, 'cost' | 'quantity'>>,
): number {
  return purchaseLines.reduce(
    (sum, purchaseLine) =>
      sum
      + (parseItemCostInCopper(purchaseLine.cost) ?? 0) * purchaseLine.quantity,
    0,
  );
}

/**
 * Все стандартные монеты кошелька, пересчитанные в медные.
 *
 * @param currency кошелёк персонажа.
 * @returns сумма в медных монетах.
 */
export function getCurrencyInCopper(currency: CharacterCurrency): number {
  return CURRENCY_ORDER.reduce(
    (sum, key) => sum + currency[key] * CURRENCY_COPPER_RATES[key],
    0,
  );
}

/**
 * Раскладка суммы в медных на монеты: от крупной к мелкой, каждой — сколько
 * помещается целиком.
 *
 * @param copperAmount сумма в медных монетах.
 * @param order монеты раскладки от крупной к мелкой; последней должна быть медь.
 * @returns количества монет; монет вне `order` — ноль.
 */
function splitCopperIntoCoins(
  copperAmount: number,
  order: CurrencyKey[],
): CharacterCurrency {
  const coins: CharacterCurrency = {
    copper: 0,
    silver: 0,
    electrum: 0,
    gold: 0,
    platinum: 0,
  };

  let remainingCopper = copperAmount;

  for (const key of order) {
    const count = Math.floor(remainingCopper / CURRENCY_COPPER_RATES[key]);

    coins[key] = count;
    remainingCopper -= count * CURRENCY_COPPER_RATES[key];
  }

  return coins;
}

/**
 * Оплата покупки из кошелька. Сначала платим монетами от крупной к мелкой без
 * сдачи; если без сдачи не выходит (мелочи не хватило), разменивается самая
 * мелкая из оставшихся монет, которая покрывает остаток, а сдача приходит
 * платиной, золотом, серебром и медью — как размен у торговца по правилам.
 *
 * @param currency кошелёк персонажа.
 * @param costInCopper стоимость покупки в медных монетах.
 * @returns кошелёк после оплаты; null — денег не хватает.
 */
export function spendCurrency(
  currency: CharacterCurrency,
  costInCopper: number,
): CharacterCurrency | null {
  if (costInCopper > getCurrencyInCopper(currency)) {
    return null;
  }

  const wallet: CharacterCurrency = { ...currency };

  let remainingCost = costInCopper;

  for (const key of CURRENCY_ORDER.toReversed()) {
    const rate = CURRENCY_COPPER_RATES[key];
    const used = Math.min(wallet[key], Math.floor(remainingCost / rate));

    wallet[key] -= used;
    remainingCost -= used * rate;
  }

  if (remainingCost === 0) {
    return wallet;
  }

  // Оставшиеся монеты каждого номинала дороже остатка: жадный проход забрал
  // всё, что в него помещалось. Денег хватает, значит такая монета есть.
  const brokenKey = CURRENCY_ORDER.find((key) => wallet[key] > 0);

  if (!brokenKey) {
    return null;
  }

  wallet[brokenKey] -= 1;

  const change = splitCopperIntoCoins(
    CURRENCY_COPPER_RATES[brokenKey] - remainingCost,
    CURRENCY_CHANGE_ORDER,
  );

  return {
    copper: wallet.copper + change.copper,
    silver: wallet.silver + change.silver,
    electrum: wallet.electrum + change.electrum,
    gold: wallet.gold + change.gold,
    platinum: wallet.platinum + change.platinum,
  };
}

/**
 * Подпись суммы в медных монетах золотом, серебром и медью («12 зм 5 см»).
 *
 * @param copperAmount сумма в медных монетах.
 * @returns подпись суммы; нулевая сумма — «0 зм».
 */
export function getCopperAmountLabel(copperAmount: number): string {
  const coins = splitCopperIntoCoins(copperAmount, CURRENCY_PRICE_ORDER);

  const parts = CURRENCY_PRICE_ORDER.filter((key) => coins[key] > 0).map(
    (key) => `${coins[key]} ${CURRENCY_LABELS[key].toLowerCase()}`,
  );

  return parts.length
    ? parts.join(' ')
    : `0 ${CURRENCY_LABELS.gold.toLowerCase()}`;
}

/**
 * Выручка за продажу предмета в медных монетах: цена справочника за каждую
 * продаваемую штуку.
 *
 * @param inventoryItem продаваемый предмет снаряжения.
 * @param quantity сколько штук продаётся; по умолчанию — всё в наличии.
 * @returns выручка в медных; null — продавать нечего (цены нет или она не
 * распознана, либо предмета нет в наличии).
 */
export function getInventoryItemSalePriceInCopper(
  inventoryItem: CharacterInventoryItem,
  quantity: number = inventoryItem.quantity,
): number | null {
  const unitPrice = parseItemCostInCopper(inventoryItem.cost);

  if (!unitPrice || isMissingInventoryItem(inventoryItem)) {
    return null;
  }

  return unitPrice * quantity;
}

/**
 * Инвентарь после продажи части стопки: проданные штуки убираются, а если
 * продано всё — уходит и сама строка. Продать больше, чем есть, нельзя.
 *
 * @param inventory инвентарь персонажа.
 * @param inventoryItemId идентификатор продаваемого предмета.
 * @param quantity сколько штук продано.
 * @returns инвентарь после продажи.
 */
export function removeSoldInventoryQuantity(
  inventory: CharacterInventoryItem[],
  inventoryItemId: string,
  quantity: number,
): CharacterInventoryItem[] {
  return inventory.flatMap((inventoryItem) => {
    if (inventoryItem.id !== inventoryItemId) {
      return [inventoryItem];
    }

    const remainingQuantity = inventoryItem.quantity - quantity;

    return remainingQuantity > INVENTORY_QUANTITY_MIN
      ? [{ ...inventoryItem, quantity: remainingQuantity }]
      : [];
  });
}

/**
 * Пополнение кошелька суммой в медных: она приходит золотом, серебром и
 * медью — теми же монетами, которыми справочник задаёт цены.
 *
 * @param currency кошелёк персонажа.
 * @param copperAmount пополнение в медных монетах.
 * @returns кошелёк после пополнения.
 */
export function addCopperToCurrency(
  currency: CharacterCurrency,
  copperAmount: number,
): CharacterCurrency {
  const income = splitCopperIntoCoins(copperAmount, CURRENCY_PRICE_ORDER);

  return {
    copper: currency.copper + income.copper,
    silver: currency.silver + income.silver,
    electrum: currency.electrum + income.electrum,
    gold: currency.gold + income.gold,
    platinum: currency.platinum + income.platinum,
  };
}

/**
 * Цена продажи по умолчанию: по правилам снаряжение сбывают за полцены.
 *
 * @param fullPrice цена справочника за всё количество в медных монетах.
 * @returns цена продажи в медных монетах.
 */
export function getDefaultSalePriceInCopper(fullPrice: number): number {
  return Math.round(fullPrice * INVENTORY_SALE_PRICE_RATIO);
}

/**
 * Предмет лежит стопкой из нескольких штук: при продаже игрок выбирает, сколько
 * из неё продать.
 *
 * @param inventoryItem предмет снаряжения.
 * @returns true — штук больше одной.
 */
export function isInventoryItemStack(
  inventoryItem: CharacterInventoryItem,
): boolean {
  return inventoryItem.quantity > INVENTORY_SALE_QUANTITY_MIN;
}

/**
 * Текст окна продажи предмета: что уйдёт из снаряжения.
 *
 * @param inventoryItem продаваемый предмет снаряжения.
 * @param quantity сколько штук продаётся.
 * @returns описание для окна продажи.
 */
export function getInventorySellDescription(
  inventoryItem: CharacterInventoryItem,
  quantity: number,
): string {
  const quantityLabel = isInventoryItemStack(inventoryItem)
    ? ` (${quantity} ${INVENTORY_QUANTITY_UNIT_LABEL} ${INVENTORY_SELL_PHRASES.quantityOutOf} ${inventoryItem.quantity})`
    : '';

  return `«${inventoryItem.name}»${quantityLabel} ${INVENTORY_SELL_PHRASES.outcome}`;
}

/**
 * Подпись стоимости в золотых монетах. Дробная часть остаётся, только если она
 * есть: медные и серебряные цены основы дают доли золотого.
 *
 * @param gold стоимость в золотых монетах.
 * @returns подпись для строки инвентаря («410 зм»).
 */
function getGoldCostLabel(gold: number): string {
  const rounded = Math.round(gold * 100) / 100;

  return `${String(rounded).replace('.', ',')} ${CURRENCY_LABELS.gold.toLowerCase()}`;
}

/**
 * Стоимость магического предмета: цена магии по редкости плюс стоимость
 * немагической основы, если она есть. Артефакт бесценен; у редкости без цены в
 * таблице (не определена) остаётся одна основа, а нераспознанная цена основы
 * («варьируется») — одна цена магии.
 *
 * @param rarity редкость магического предмета.
 * @param baseItem деталь немагической основы; null — основы нет.
 * @returns подпись стоимости; '' — посчитать не из чего.
 */
export function getMagicItemCost(
  rarity: MagicItemRarityKey,
  baseItem: ItemSummary | null,
): string {
  if (rarity === 'ARTIFACT') {
    return MAGIC_ITEM_ARTIFACT_COST_LABEL;
  }

  const rarityCost = MAGIC_ITEM_RARITY_COSTS[rarity];
  const baseCost = baseItem ? parseItemCostInGold(baseItem.cost) : null;

  if (rarityCost === undefined) {
    return baseCost === null ? '' : getGoldCostLabel(baseCost);
  }

  return getGoldCostLabel(rarityCost + (baseCost ?? 0));
}

/**
 * Урон основы с магической надбавкой: бонус к урону складывается с собственным
 * бонусом оружия из справочника.
 *
 * @param damage урон немагической основы; null — справочник его не отдал.
 * @param damageBonus бонус к урону от магии.
 * @returns урон с надбавкой; null — урона у основы нет.
 */
function getMagicWeaponDamage(
  damage: InventoryWeaponDamage | null,
  damageBonus: number,
): InventoryWeaponDamage | null {
  if (!damage) {
    return null;
  }

  return { ...damage, bonus: damage.bonus + damageBonus };
}

/**
 * Оружие магического предмета: параметры немагической основы плюс бонусы магии
 * к атаке и урону (у универсального оружия — в обоих бросках).
 *
 * @param weapon оружие немагической основы; null — основа не оружие.
 * @param bonuses бонусы магического предмета.
 * @returns параметры оружия для строки инвентаря; null — оружия нет.
 */
function getMagicItemWeapon(
  weapon: InventoryWeapon | null,
  bonuses: MagicItemBonuses,
  extraDamage: InventoryExtraDamage | null,
): InventoryWeapon | null {
  if (!weapon) {
    return null;
  }

  return {
    ...weapon,
    attackBonus: weapon.attackBonus + bonuses.attack,
    damage: getMagicWeaponDamage(weapon.damage, bonuses.damage),
    versatileDamage: getMagicWeaponDamage(
      weapon.versatileDamage,
      bonuses.damage,
    ),
    // Урон магии перебивает доп. урон основы: он и есть то, что магия добавила,
    // а строка доп. урона у предмета одна.
    extraDamage: extraDamage ?? weapon.extraDamage,
  };
}

/**
 * Заряды предмета для записи инвентаря: свежий предмет заряжен полностью.
 *
 * @param maxCharges максимум зарядов из каталога.
 * @param recovery правило восстановления из каталога; null — его не задали.
 * @returns заряды предмета; null — зарядов у него нет.
 */
function getInventoryCharges(
  maxCharges: number,
  recovery: InventoryChargesRecovery | null = null,
  kind: InventoryChargesKind = 'charges',
): InventoryCharges | null {
  const max = Math.max(0, Math.trunc(maxCharges));

  if (max <= 0) {
    return null;
  }

  // Заряды записываются без вида — так они лежат в листах и до использований
  return kind === 'uses'
    ? { current: max, max, recovery, kind }
    : { current: max, max, recovery };
}

/**
 * Доспех магического предмета: бонус к КД входит в базовое значение основы —
 * так магический щит остаётся щитом и правило «в зачёт идёт лучший» работает
 * по итоговому числу.
 *
 * @param armor доспех немагической основы; null — основа не доспех.
 * @param armorClassBonus бонус к КД от магии.
 * @returns параметры доспеха для строки инвентаря; null — доспеха нет.
 */
function getMagicItemArmor(
  armor: InventoryArmor | null,
  armorClassBonus: number,
): InventoryArmor | null {
  if (!armor) {
    return null;
  }

  return { ...armor, baseArmorClass: armor.baseArmorClass + armorClassBonus };
}

/**
 * Идентификатор записи инвентаря магического предмета на выбранной основе.
 * Основа входит в идентификатор: тот же предмет на другой основе — отдельная
 * запись, а не повтор уже добавленной.
 *
 * @param magicItemUrl слаг магического предмета.
 * @param baseItemUrl слаг выбранной немагической основы.
 * @returns идентификатор записи инвентаря.
 */
export function getMagicItemVariantId(
  magicItemUrl: string,
  baseItemUrl: string,
): string {
  return `${getInventoryItemId('magic-item', magicItemUrl)}${MAGIC_ITEM_VARIANT_ID_SEPARATOR}${baseItemUrl}`;
}

/**
 * Слаг немагической основы, выбранной для магического предмета инвентаря.
 * Отдельного поля у записи нет — основа читается из идентификатора.
 *
 * @param inventoryItem запись инвентаря магического предмета.
 * @returns слаг основы; `undefined` — основу не выбирали.
 */
export function getMagicItemVariantBaseUrl(
  inventoryItem: Pick<CharacterInventoryItem, 'id' | 'url'>,
): string | undefined {
  const variantPrefix = getMagicItemVariantId(inventoryItem.url, '');

  return inventoryItem.id.startsWith(variantPrefix)
    ? inventoryItem.id.slice(variantPrefix.length) || undefined
    : undefined;
}

/**
 * Название магического предмета на выбранной основе: «Меч мести (Рапира)».
 *
 * @param magicItemName название магического предмета.
 * @param baseItemName название выбранной немагической основы.
 * @returns название записи инвентаря.
 */
export function getMagicItemVariantName(
  magicItemName: string,
  baseItemName: string,
): string {
  return `${magicItemName} (${baseItemName.trim()})`;
}

/**
 * Нужно ли спросить игрока, чем будет магический предмет: основ у него
 * несколько, и взять одну за игрока нельзя.
 *
 * @param baseItemUrls слаги немагических предметов, связанных с магическим.
 * @returns true — основу выбирает игрок.
 */
export function hasMagicItemBaseChoice(baseItemUrls: string[]): boolean {
  return baseItemUrls.length > MAGIC_ITEM_BASE_AUTO_LIMIT;
}

/**
 * Подзаголовок окна выбора основы: о каком предмете спрашивают и что выбрать.
 *
 * @param magicItemName название магического предмета.
 * @returns подзаголовок окна.
 */
export function getMagicItemBaseChoiceSubtitle(magicItemName: string): string {
  return `${magicItemName}: ${SHEET_MAGIC_ITEM_BASE_LABELS.subtitleSuffix}`;
}

/**
 * Варианты окна выбора основы магического предмета: немагические предметы,
 * которыми он может быть. Описание варианта открывается карточкой раздела
 * «Предметы» — по ней игрок сверяет урон и свойства до выбора.
 *
 * @param baseItems предметы каталога, связанные с магическим.
 * @returns варианты единого пикера; значение варианта — слаг предмета.
 */
export function getMagicItemBaseOptions(
  baseItems: ItemCatalogItem[],
): SheetChoiceOption[] {
  return baseItems.map((baseItem) => ({
    value: baseItem.url,
    label: baseItem.name.trim(),
    sublabel: baseItem.nameEng,
    detail: { kind: 'item', url: baseItem.url },
  }));
}

/**
 * Сборка предмета инвентаря из ссылки каталога магических предметов: категория
 * и редкость известны прямо из поиска, а своих веса и стоимости раздел не
 * отдаёт. Цена берётся по редкости из таблицы, и предмет, сделанный на основе
 * ровно одного немагического, добавляет к ней цену основы, а заодно забирает её
 * вес и боевые параметры. Бонусы мастерской ложатся поверх основы; бонус к КД
 * предмета без брони (плащ защиты) становится плоской надбавкой.
 *
 * Условие применения, пассивное свойство и правило восстановления зарядов лист
 * забирает у механики предмета: без них надетый плащ не отличался бы от того,
 * что достаточно носить при себе, а заряды возвращались бы только вручную.
 *
 * @param catalogItem магический предмет каталога.
 * @param summary редкость, бонусы и немагическая основа; null — «сырой» ответ не загрузился.
 * @returns предмет инвентаря для вкладки «Снаряжение».
 */
export function buildMagicItemInventoryItem(
  catalogItem: MagicItemCatalogItem,
  summary: MagicItemSummary | null,
): CharacterInventoryItem {
  const typesLabel = [capitalize(catalogItem.category), catalogItem.rarity]
    .filter(Boolean)
    .join(', ');

  const bonuses = summary?.bonuses ?? EMPTY_MAGIC_ITEM_BONUSES;
  const baseItem = summary?.baseItem ?? null;
  const armor = getMagicItemArmor(baseItem?.armor ?? null, bonuses.armorClass);

  // Основа, выбранная игроком из нескольких: без неё «Меч мести» рапирой и
  // «Меч мести» глефой слились бы в одну запись с одним названием.
  const chosenBaseItem = summary?.baseItemChosen ? baseItem : null;

  return {
    id: chosenBaseItem
      ? getMagicItemVariantId(catalogItem.url, chosenBaseItem.url)
      : getInventoryItemId('magic-item', catalogItem.url),
    url: catalogItem.url,
    name: chosenBaseItem
      ? getMagicItemVariantName(catalogItem.name, chosenBaseItem.name)
      : catalogItem.name,
    category: 'MAGIC_ITEM',
    typesLabel,
    cost: summary ? getMagicItemCost(summary.rarity, baseItem) : '',
    weight: baseItem?.weight ?? 0,
    quantity: 1,
    armor,
    // Бонус доспешной основы уже вошёл в её КД — второй раз он не считается.
    armorClassBonus: armor ? MAGIC_ITEM_BONUS_NONE : bonuses.armorClass,
    weapon: getMagicItemWeapon(
      baseItem?.weapon ?? null,
      bonuses,
      summary?.extraDamage ?? null,
    ),
    equipped: false,
    twoHanded: false,
    attackAbility: null,
    // Остальное влияние на лист мастерская описывает активными эффектами: лист
    // берёт из них числовые изменения своих значений.
    bonuses: toInventoryBonusesFromEffects(summary?.activeEffects ?? []),
    // Эффекты остаются и целиком: флаги режима броска в бонус не превращаются.
    activeEffects: summary?.activeEffects ?? [],
    ...DEFAULT_INVENTORY_MAGIC_STATE,
    // Настройка — свойство предмета: настроиться игрок решает сам, но
    // предлагать это лист должен только там, где настройка вообще нужна.
    requiresAttunement: summary?.requiresAttunement ?? false,
    // Свежий предмет попадает на лист заряженным полностью.
    charges: getInventoryCharges(
      summary?.maxCharges ?? 0,
      summary?.chargesRecovery ?? null,
    ),
    bonusActivation: summary?.bonusActivation ?? 'equipped',
    passiveNote: summary?.passive ?? '',
  };
}

/**
 * Название позиции стартового снаряжения с уточнением из справочника
 * («Книга (по истории)»).
 *
 * @param item позиция варианта стартового снаряжения.
 * @returns название для строки инвентаря и подписи варианта.
 */
function getStartingEquipmentItemName(item: StartingEquipmentItem): string {
  return item.hint ? `${item.name} (${item.hint})` : item.name;
}

/**
 * Подпись позиции варианта стартового снаряжения с количеством
 * («Кинжал ×2»): ею подписан отдельный предмет в карточке варианта.
 *
 * @param item позиция варианта стартового снаряжения.
 * @returns название с количеством, если его больше одного.
 */
export function getStartingEquipmentItemLabel(
  item: StartingEquipmentItem,
): string {
  const name = getStartingEquipmentItemName(item);

  return item.quantity > 1
    ? `${name} ${STARTING_EQUIPMENT_LABELS.quantityPrefix}${item.quantity}`
    : name;
}

/**
 * Подпись монет варианта стартового снаряжения («100 ЗМ»).
 *
 * @param option вариант стартового снаряжения.
 * @returns подпись монет; пусто — монет вариант не даёт.
 */
export function getStartingEquipmentCoinsLabel(
  option: StartingEquipmentOption,
): string {
  return option.coins > 0
    ? `${option.coins} ${CURRENCY_LABELS[option.coinKey]}`
    : '';
}

/**
 * Предмет инвентаря для позиции варианта стартового снаряжения. Каталожная
 * позиция собирается из детали раздела «Предметы» (категория, вес, боевые
 * параметры) и получает количество варианта; позиция, детали которой не
 * загрузились, остаётся ссылкой на каталог с одним названием; позиции без
 * ссылки (например, «музыкальный инструмент») становятся своим предметом листа
 * — игрок заменит его настоящим.
 *
 * @param item позиция варианта стартового снаряжения.
 * @param summary деталь предмета каталога; null — ссылки нет или она не загрузилась.
 * @returns предмет инвентаря для вкладки «Снаряжение».
 */
export function buildStartingEquipmentItem(
  item: StartingEquipmentItem,
  summary: ItemSummary | null,
): CharacterInventoryItem {
  if (summary) {
    return { ...buildInventoryItem(summary), quantity: item.quantity };
  }

  const name = getStartingEquipmentItemName(item);

  if (item.url) {
    return {
      id: getInventoryItemId('item', item.url),
      url: item.url,
      name,
      category: 'ITEM',
      typesLabel: '',
      cost: '',
      weight: 0,
      quantity: item.quantity,
      armor: null,
      armorClassBonus: MAGIC_ITEM_BONUS_NONE,
      weapon: null,
      equipped: false,
      twoHanded: false,
      attackAbility: null,
      bonuses: [],
      ...DEFAULT_INVENTORY_MAGIC_STATE,
    };
  }

  // Идентификатор своей позиции строится от названия, а не случайным: повторный
  // выбор того же класса складывает количество вместо второй такой же строки.
  const url = `${CUSTOM_INVENTORY_URL_PREFIX}${STARTING_EQUIPMENT_CUSTOM_ID_SEGMENT}${name.toLowerCase()}`;

  return {
    id: url,
    url,
    name,
    category: 'ITEM',
    typesLabel: '',
    cost: '',
    weight: 0,
    quantity: item.quantity,
    armor: null,
    armorClassBonus: MAGIC_ITEM_BONUS_NONE,
    weapon: null,
    equipped: false,
    twoHanded: false,
    attackAbility: null,
    // Пассивные бонусы есть только у своих предметов: их задаёт форма листа.
    bonuses: [],
    ...DEFAULT_INVENTORY_MAGIC_STATE,
    description: [],
  };
}

/**
 * Слияние добавляемых предметов с инвентарём: уже лежащий в инвентаре предмет
 * получает прибавку к количеству (стартовый набор и покупка одного и того же
 * кинжала — одна строка), новый уходит в конец списка.
 *
 * @param inventory текущий инвентарь персонажа.
 * @param addedItems добавляемые предметы (повторы внутри списка складываются).
 * @returns новый инвентарь.
 */
export function mergeInventoryItems(
  inventory: CharacterInventoryItem[],
  addedItems: CharacterInventoryItem[],
): CharacterInventoryItem[] {
  const addedQuantities = new Map<string, number>();

  for (const addedItem of addedItems) {
    addedQuantities.set(
      addedItem.id,
      (addedQuantities.get(addedItem.id) ?? 0) + addedItem.quantity,
    );
  }

  const merged = inventory.map((inventoryItem) => {
    const addedQuantity = addedQuantities.get(inventoryItem.id);

    if (addedQuantity === undefined) {
      return inventoryItem;
    }

    addedQuantities.delete(inventoryItem.id);

    return {
      ...inventoryItem,
      quantity: getClampedInteger(
        inventoryItem.quantity + addedQuantity,
        INVENTORY_QUANTITY_MIN,
        INVENTORY_QUANTITY_MAX,
      ),
    };
  });

  // Оставшиеся в карте предметы — новые для инвентаря; ключ удаляется вместе с
  // добавлением, поэтому повтор одного предмета в списке не даёт двух строк.
  for (const addedItem of addedItems) {
    const quantity = addedQuantities.get(addedItem.id);

    if (quantity === undefined) {
      continue;
    }

    addedQuantities.delete(addedItem.id);

    merged.push({
      ...addedItem,
      quantity: getClampedInteger(
        quantity,
        INVENTORY_QUANTITY_MIN,
        INVENTORY_QUANTITY_MAX,
      ),
    });
  }

  return merged;
}

/**
 * Изменение количества одной денежной единицы кошелька; результат остаётся в
 * допустимом диапазоне (снятие монет, которых уже потратили, уводит единицу в
 * ноль, а не в минус).
 *
 * @param currency кошелёк персонажа.
 * @param key денежная единица.
 * @param delta прибавка (отрицательная — снятие).
 * @returns новый кошелёк.
 */
function addCurrencyAmount(
  currency: CharacterCurrency,
  key: CurrencyKey,
  delta: number,
): CharacterCurrency {
  const total = { ...currency };

  total[key] = getClampedInteger(
    currency[key] + delta,
    CURRENCY_AMOUNT_MIN,
    CURRENCY_AMOUNT_MAX,
  );

  return total;
}

/**
 * Снятие выданного источником стартового снаряжения: у строк инвентаря
 * вычитается ровно выданное количество, опустевшие строки уходят из списка.
 * Купленное сверх набора остаётся — вычитается доля источника, а не вся строка.
 *
 * @param inventory текущий инвентарь персонажа.
 * @param granted выданное снаряжение источника.
 * @returns инвентарь без выданных предметов.
 */
function removeGrantedInventoryItems(
  inventory: CharacterInventoryItem[],
  granted: GrantedStartingEquipment,
): CharacterInventoryItem[] {
  const grantedQuantities = new Map<string, number>();

  for (const item of granted.items) {
    grantedQuantities.set(
      item.id,
      (grantedQuantities.get(item.id) ?? 0) + item.quantity,
    );
  }

  return inventory
    .map((inventoryItem) => {
      const grantedQuantity = grantedQuantities.get(inventoryItem.id);

      if (grantedQuantity === undefined) {
        return inventoryItem;
      }

      return {
        ...inventoryItem,
        quantity: Math.max(inventoryItem.quantity - grantedQuantity, 0),
      };
    })
    .filter(
      (inventoryItem) =>
        !grantedQuantities.has(inventoryItem.id) || inventoryItem.quantity > 0,
    );
}

/**
 * Пересчёт инвентаря и кошелька при смене стартового снаряжения источника:
 * выданное прошлым выбором снимается, выданное новым — прибавляется. Оба шага
 * идут вместе, поэтому повторный выбор того же класса или предыстории оставляет
 * лист таким же, а не удваивает набор.
 *
 * @param inventory текущий инвентарь персонажа.
 * @param currency текущий кошелёк персонажа.
 * @param previous снаряжение, выданное прошлым выбором; null — не выдавалось.
 * @param next снаряжение нового выбора; null — вариант не выбран.
 * @returns инвентарь, кошелёк и запись выданного для листа.
 */
export function applyStartingEquipmentChange(
  inventory: CharacterInventoryItem[],
  currency: CharacterCurrency,
  previous: GrantedStartingEquipment | null,
  next: StartingEquipmentGrant | null,
): {
  inventory: CharacterInventoryItem[];
  currency: CharacterCurrency;
  granted: GrantedStartingEquipment | null;
} {
  const withoutPrevious = previous
    ? removeGrantedInventoryItems(inventory, previous)
    : inventory;

  const currencyWithoutPrevious = previous
    ? addCurrencyAmount(currency, previous.coinKey, -previous.coins)
    : currency;

  if (!next) {
    return {
      inventory: withoutPrevious,
      currency: currencyWithoutPrevious,
      granted: null,
    };
  }

  return {
    inventory: mergeInventoryItems(withoutPrevious, next.items),
    currency: addCurrencyAmount(
      currencyWithoutPrevious,
      next.coinKey,
      next.coins,
    ),
    // Запоминается то, что просил выдать источник: слияние могло досыпать
    // количество к уже лежавшей строке, и снимать нужно ровно свою долю.
    granted: {
      items: next.items.map((item) => ({
        id: item.id,
        quantity: item.quantity,
      })),
      coins: next.coins,
      coinKey: next.coinKey,
    },
  };
}

/**
 * Свой ли это предмет инвентаря: заполнен формой листа, а не добавлен из
 * разделов сайта. У своих предметов нет страницы в каталоге, поэтому описание
 * они хранят прямо в листе.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns true — предмет свой.
 */
export function isCustomInventoryItem(
  inventoryItem: CharacterInventoryItem,
): boolean {
  return inventoryItem.url.startsWith(CUSTOM_INVENTORY_URL_PREFIX);
}

/**
 * Универсальное ли это оружие: справочник дал ему второй бросок урона — тот, что
 * катится, если взять оружие двумя руками. Только у такого предмета есть смысл
 * в смене хвата.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns true — хват можно переключать.
 */
export function isVersatileInventoryItem(
  inventoryItem: CharacterInventoryItem,
): boolean {
  return Boolean(inventoryItem.weapon?.versatileDamage);
}

/**
 * Можно ли предмет надеть. Доспех и щит идут в подсчёт класса доспеха, предмет
 * со своим плоским бонусом (плащ защиты) — тоже, а остальной магии отметка
 * нужна, чтобы кольцо и амулет вообще можно было носить: их свойства работают
 * только на надетом предмете. Обычному оружию и снаряжению надеваться некуда.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns true — предмет надевается.
 */
export function isEquippableInventoryItem(
  inventoryItem: CharacterInventoryItem,
): boolean {
  return (
    inventoryItem.armor !== null
    || inventoryItem.armorClassBonus !== MAGIC_ITEM_BONUS_NONE
    || inventoryItem.category === 'MAGIC_ITEM'
    // Свой предмет бывает и немагическим (наручи мастера-оружейника): пока его
    // не надеть, заданные ему бонусы в лист не пойдут.
    || hasInventoryItemBonuses(inventoryItem)
  );
}

/**
 * Иконка кнопки «надеть»: её выбирает вид предмета, а не сам факт надевания —
 * щит на магическом мече говорил бы о предмете неправду. Вид берём тот же, что
 * и форма своего предмета: магическая группа его не выдаёт, зато выдают
 * параметры оружия и доспеха.
 *
 * @param inventoryItem предмет инвентаря.
 * @param equipped предмет надет.
 * @returns имя иконки.
 */
export function getInventoryEquipIcon(
  inventoryItem: CharacterInventoryItem,
  equipped: boolean,
): string {
  const icons = INVENTORY_EQUIP_ICONS[getCustomInventoryKind(inventoryItem)];

  return equipped ? icons.equipped : icons.idle;
}

/**
 * Даёт ли предмет хоть какой-нибудь пассивный бонус листу.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns true — у предмета есть пассивные бонусы.
 */
export function hasInventoryItemBonuses(
  inventoryItem: CharacterInventoryItem,
): boolean {
  return inventoryItem.bonuses.length > 0;
}

/**
 * Составное значение цели для селектора формы: вид и ключ в одной строке, ведь
 * селект отдаёт одно значение.
 *
 * @param kind вид цели.
 * @param key ключ цели; '' — цель уточнения не требует.
 * @returns значение варианта селектора.
 */
export function toInventoryBonusTargetValue(
  kind: InventoryBonusTargetKind,
  key: string,
): string {
  return `${kind}${INVENTORY_BONUS_TARGET_SEPARATOR}${key}`;
}

/**
 * Разбор значения селектора обратно в цель бонуса. Название навыка может
 * содержать двоеточие, поэтому ключом считается всё после ПЕРВОГО разделителя.
 *
 * @param value значение варианта селектора.
 * @returns цель бонуса; null — значение не разбирается.
 */
export function parseInventoryBonusTarget(
  value: string,
): { kind: InventoryBonusTargetKind; key: string } | null {
  const separatorIndex = value.indexOf(INVENTORY_BONUS_TARGET_SEPARATOR);

  if (separatorIndex < 0) {
    return null;
  }

  const kind = value.slice(0, separatorIndex);

  if (!isInventoryBonusTargetKind(kind)) {
    return null;
  }

  return { kind, key: value.slice(separatorIndex + 1) };
}

/**
 * Проверка, что строка — известный вид цели бонуса: значения селектора приходят
 * нетипизированными, а в запись листа должен попасть только known-вид.
 *
 * @param candidate проверяемое значение.
 * @returns true — значение является видом цели.
 */
function isInventoryBonusTargetKind(
  candidate: string,
): candidate is InventoryBonusTargetKind {
  return (
    candidate in INVENTORY_BONUS_TARGET_PREFIXES
    || candidate in INVENTORY_BONUS_TARGET_LABELS
  );
}

/**
 * Подпись цели бонуса: у целей с уточнением — «Спасбросок: Ловкость», у
 * остальных — их собственное название.
 *
 * @param kind вид цели.
 * @param key ключ цели; '' — цель уточнения не требует.
 * @returns подпись цели.
 */
export function getInventoryBonusTargetLabel(
  kind: InventoryBonusTargetKind,
  key: string,
): string {
  if (kind === 'skill') {
    return `${INVENTORY_BONUS_TARGET_PREFIXES.skill}: ${key}`;
  }

  if (kind === 'speed') {
    const speedLabel = isSpeedTypeKey(key) ? SPEED_TYPE_LABELS[key] : key;

    return `${INVENTORY_BONUS_TARGET_PREFIXES.speed}: ${speedLabel}`;
  }

  if (
    kind === 'ability'
    || kind === 'ability-check'
    || kind === 'saving-throw'
  ) {
    const abilityLabel = isAbilityKey(key) ? ABILITY_LABELS[key] : key;

    return `${INVENTORY_BONUS_TARGET_PREFIXES[kind]}: ${abilityLabel}`;
  }

  return INVENTORY_BONUS_TARGET_LABELS[kind];
}

/**
 * Проверка, что значение — ключ скорости передвижения.
 *
 * @param candidate проверяемое значение.
 * @returns true — значение является ключом скорости.
 */
function isSpeedTypeKey(candidate: string): candidate is SpeedTypeKey {
  return candidate in SPEED_TYPE_LABELS;
}

/**
 * Вариант цели для селектора формы: значение и подпись одной цели.
 *
 * @param kind вид цели.
 * @param key ключ цели; '' — цель уточнения не требует.
 * @returns вариант цели бонуса.
 */
function toInventoryBonusTargetOption(
  kind: InventoryBonusTargetKind,
  key: string,
): InventoryBonusTargetOption {
  return {
    value: toInventoryBonusTargetValue(kind, key),
    label: getInventoryBonusTargetLabel(kind, key),
  };
}

/**
 * Варианты цели бонуса для селектора формы, сгруппированные по смыслу. Навыки
 * берутся из самого листа: свои навыки игрока усиливаются наравне с навыками
 * по правилам.
 *
 * @param character персонаж.
 * @returns группы вариантов цели бонуса.
 */
export function getInventoryBonusTargetGroups(
  character: Character,
): InventoryBonusTargetGroup[] {
  return [
    {
      label: INVENTORY_BONUS_GROUP_LABELS.abilities,
      items: ABILITY_ORDER.map((ability) =>
        toInventoryBonusTargetOption('ability', ability),
      ),
    },
    {
      label: INVENTORY_BONUS_GROUP_LABELS.checks,
      items: [
        toInventoryBonusTargetOption('all-ability-checks', ''),
        ...ABILITY_ORDER.map((ability) =>
          toInventoryBonusTargetOption('ability-check', ability),
        ),
      ],
    },
    {
      label: INVENTORY_BONUS_GROUP_LABELS.savingThrows,
      items: [
        toInventoryBonusTargetOption('all-saving-throws', ''),
        ...ABILITY_ORDER.map((ability) =>
          toInventoryBonusTargetOption('saving-throw', ability),
        ),
      ],
    },
    {
      label: INVENTORY_BONUS_GROUP_LABELS.skills,
      // Цель хранит исходное название, а подпись показывает данное игроком.
      items: sortSkillsByDisplayName(character.skills).map((skill) => ({
        value: toInventoryBonusTargetValue('skill', skill.name),
        label: getInventoryBonusTargetLabel(
          'skill',
          getSkillDisplayName(skill),
        ),
      })),
    },
    {
      label: INVENTORY_BONUS_GROUP_LABELS.speeds,
      items: [
        toInventoryBonusTargetOption('all-speeds', ''),
        ...SPEED_PRIMARY_ORDER.map((speedKey) =>
          toInventoryBonusTargetOption('speed', speedKey),
        ),
      ],
    },
    {
      label: INVENTORY_BONUS_GROUP_LABELS.other,
      items: [
        toInventoryBonusTargetOption('armor-class', ''),
        toInventoryBonusTargetOption('initiative', ''),
        toInventoryBonusTargetOption('spell-save-dc', ''),
        toInventoryBonusTargetOption('spell-attack', ''),
        toInventoryBonusTargetOption('melee-attack', ''),
        toInventoryBonusTargetOption('ranged-attack', ''),
        toInventoryBonusTargetOption('proficiency-bonus', ''),
        toInventoryBonusTargetOption('hit-points-max', ''),
      ],
    },
  ];
}

/**
 * Настраивается ли персонаж на предмет: настройку требует сам предмет, и лист
 * предлагает её только там, где каталог её назвал.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns true — на предмет можно настроиться.
 */
export function isAttunableInventoryItem(
  inventoryItem: CharacterInventoryItem,
): boolean {
  return inventoryItem.requiresAttunement;
}

/**
 * Можно ли предмет включить. Включение — про магию: у обычного снаряжения
 * свойств, которые работают не всегда, нет.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns true — предмет включается.
 */
export function isActivatableInventoryItem(
  inventoryItem: CharacterInventoryItem,
): boolean {
  return inventoryItem.category === 'MAGIC_ITEM';
}

/**
 * Сводка магии предмета для его строки: что именно он даёт листу. Собирается из
 * всех его надбавок — и боевых (попадание, дополнительный урон, класс доспеха),
 * и пассивных, — потому что игрок читает их одним списком.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns подписи бонусов; пустой список — предмет ничего не даёт.
 */
export function getInventoryItemBonusLabels(
  inventoryItem: CharacterInventoryItem,
): string[] {
  const labels: string[] = [];

  const attackBonus =
    inventoryItem.weapon?.attackBonus ?? MAGIC_ITEM_BONUS_NONE;

  if (attackBonus !== MAGIC_ITEM_BONUS_NONE) {
    labels.push(
      `${INVENTORY_BONUS_LABELS.attack} ${getFormattedBonus(attackBonus)}`,
    );
  }

  const extraDamage = inventoryItem.weapon?.extraDamage;

  if (extraDamage && extraDamage.diceCount > 0) {
    const damageTypeLabel = DAMAGE_TYPE_LABELS[extraDamage.type] ?? '';

    const notation = `${extraDamage.diceCount}${DICE_NOTATION_LETTER}${extraDamage.diceFaces}`;

    labels.push(
      [INVENTORY_BONUS_LABELS.extraDamage, notation, damageTypeLabel]
        .filter(Boolean)
        .join(' '),
    );
  }

  if (inventoryItem.armorClassBonus !== MAGIC_ITEM_BONUS_NONE) {
    labels.push(
      `${INVENTORY_BONUS_TARGET_LABELS['armor-class']} ${getFormattedBonus(
        inventoryItem.armorClassBonus,
      )}`,
    );
  }

  for (const bonus of inventoryItem.bonuses) {
    const mode = getInventoryBonusMode(bonus);

    // Нулевая прибавка ничего не даёт; у остальных режимов ноль — это итог.
    if (mode === 'add' && bonus.value === 0) {
      continue;
    }

    const target = getInventoryBonusTargetLabel(bonus.kind, bonus.key);

    labels.push(
      mode === 'add'
        ? `${target} ${getFormattedBonus(bonus.value)}`
        : `${target} ${INVENTORY_BONUS_MODE_LABELS[mode]} ${bonus.value}`,
    );
  }

  // Пассивное свойство лист не считает, но игрок читает его тем же списком —
  // иначе «вы можете дышать под водой» осталось бы только в описании раздела.
  if (inventoryItem.passiveNote) {
    labels.push(inventoryItem.passiveNote);
  }

  return labels;
}

/**
 * Путь детального ответа каталога для предмета инвентаря: магические предметы
 * живут в своём разделе.
 *
 * @param inventoryItem каталожный предмет инвентаря.
 * @returns путь детали предмета.
 */
export function getInventoryItemDetailPath(
  inventoryItem: CharacterInventoryItem,
): string {
  const basePath =
    inventoryItem.category === 'MAGIC_ITEM'
      ? MAGIC_ITEMS_DETAIL_BASE_PATH
      : ITEMS_DETAIL_BASE_PATH;

  return `${basePath}/${inventoryItem.url}`;
}

/**
 * Своя копия каталожного предмета: параметры, количество и надетый доспех
 * остаются прежними, а запись перестаёт зависеть от раздела сайта — она
 * получает свой идентификатор с префиксом `custom:` и забирает описание в лист
 * (у каталожных записей его в документе нет).
 *
 * @param url URL копии (`custom:` + идентификатор); он же её id.
 * @param inventoryItem каталожный предмет инвентаря.
 * @param description описание из справочника; пустое — не загрузилось.
 * @returns предмет инвентаря, помеченный как свой.
 */
export function toCopiedInventoryItem(
  url: string,
  inventoryItem: CharacterInventoryItem,
  description: FeatureDescriptionNode[],
): CharacterInventoryItem {
  return {
    ...inventoryItem,
    id: url,
    url,
    description: [...description],
  };
}

/**
 * Подпись типов своего предмета для строки инвентаря: у доспеха — его тип, у
 * оружия — категория владения и свойства, у безделушки — общая подпись.
 * Магической безделушке подпись «Безделушка» не подходит — группа у неё уже
 * магическая, а параметров, которые стоило бы назвать, нет.
 *
 * @param draft значения формы своего предмета.
 * @returns подпись типов предмета.
 */
function getCustomInventoryTypesLabel(draft: CustomInventoryItemDraft): string {
  if (draft.kind === 'armor') {
    return CUSTOM_ARMOR_TYPE_META[draft.armorType].typesLabel;
  }

  if (draft.kind === 'trinket') {
    return draft.magic ? CUSTOM_MAGIC_ITEM_LABEL : CUSTOM_TRINKET_TYPES_LABEL;
  }

  const labelParts = [WEAPON_CATEGORY_LABELS[draft.weaponCategory]];

  if (draft.ranged) {
    labelParts.push(CUSTOM_WEAPON_PROPERTY_LABELS.ranged);
  }

  if (draft.finesse) {
    labelParts.push(CUSTOM_WEAPON_PROPERTY_LABELS.finesse);
  }

  if (draft.heavy) {
    labelParts.push(CUSTOM_WEAPON_PROPERTY_LABELS.heavy);
  }

  return labelParts.join(', ');
}

/**
 * Параметры доспеха из значений формы: КД и правило Ловкости берутся из типа
 * доспеха, помеху Скрытности игрок отмечает сам. null — вид предмета не
 * «Доспех».
 *
 * @param draft значения формы своего предмета.
 * @returns параметры доспеха или null.
 */
function getCustomInventoryArmor(
  draft: CustomInventoryItemDraft,
): InventoryArmor | null {
  if (draft.kind !== 'armor') {
    return null;
  }

  const { dexterityMod, shield } = CUSTOM_ARMOR_TYPE_META[draft.armorType];

  return {
    baseArmorClass: getClampedInteger(
      draft.baseArmorClass,
      ARMOR_CLASS_BASE_MIN,
      ARMOR_CLASS_BASE_MAX,
    ),
    dexterityMod,
    shield,
    stealthDisadvantage: draft.stealthDisadvantage,
  };
}

/**
 * Параметры оружия из значений формы. Нулевое количество костей означает оружие
 * без броска урона — плитка урона у такого не показывается. null — вид предмета
 * не «Оружие».
 *
 * @param draft значения формы своего предмета.
 * @returns параметры оружия или null.
 */
function getCustomInventoryWeapon(
  draft: CustomInventoryItemDraft,
): InventoryWeapon | null {
  if (draft.kind !== 'weapon') {
    return null;
  }

  const diceCount = getClampedInteger(
    draft.damageDiceCount,
    DAMAGE_DICE_COUNT_MIN,
    DAMAGE_DICE_COUNT_MAX,
  );

  const bonus = getClampedInteger(
    draft.damageBonus,
    DAMAGE_BONUS_MIN,
    DAMAGE_BONUS_MAX,
  );

  const versatileDiceCount = getClampedInteger(
    draft.versatileDiceCount,
    DAMAGE_DICE_COUNT_MIN,
    DAMAGE_DICE_COUNT_MAX,
  );

  const extraDiceCount = getClampedInteger(
    draft.extraDamageDiceCount,
    DAMAGE_DICE_COUNT_MIN,
    DAMAGE_DICE_COUNT_MAX,
  );

  return {
    category: draft.weaponCategory,
    ranged: draft.ranged,
    finesse: draft.finesse,
    heavy: draft.heavy,
    // Форма своего предмета свойств не знает: «фехтовальное» и «тяжёлое»
    // условия эффектов возьмут из признаков выше.
    properties: [],
    // Собственный бонус к попаданию есть у любого оружия: чаще его даёт магия,
    // но задать его игрок должен уметь и без неё. Дополнительный урон остаётся
    // магическим — у обычного оружия его поля в форме выключены.
    attackBonus: getClampedInteger(
      draft.attackBonus,
      ITEM_BONUS_MIN,
      ITEM_BONUS_MAX,
    ),
    // Второй бросок есть только у универсального оружия; тип урона и
    // собственный бонус у обоих хватов общие — по правилам меняется лишь кость.
    versatileDamage:
      draft.versatile && versatileDiceCount > 0
        ? {
            diceCount: versatileDiceCount,
            diceFaces: draft.versatileDiceFaces,
            bonus,
            type: draft.damageType,
          }
        : null,
    extraDamage:
      draft.magic && extraDiceCount > 0
        ? {
            diceCount: extraDiceCount,
            diceFaces: draft.extraDamageDiceFaces,
            type: draft.extraDamageType,
          }
        : null,
    damage:
      diceCount > 0
        ? {
            diceCount,
            diceFaces: draft.damageDiceFaces,
            bonus,
            type: draft.damageType,
          }
        : null,
  };
}

/**
 * Пассивные бонусы предмета из значений формы. null — предмет ничего не даёт:
 * пустой блок в записи листа только мешал бы отличать «бонусов нет» от
 * «бонусы обнулены».
 *
 * @param draft значения формы своего предмета.
 * @returns пассивные бонусы предмета или null.
 */
function getCustomInventoryBonuses(
  draft: CustomInventoryItemDraft,
): InventoryItemBonus[] {
  // Бонусы задаёт вкладка магии, и снятая пометка их отменяет: иначе
  // выключенные поля продолжали бы считаться в листе.
  if (!draft.magic) {
    return [];
  }

  return (
    draft.bonuses
      .map((bonus) => ({ ...bonus, value: getClampedBonusValue(bonus) }))
      // Нулевая строка — незаполненная: она ничего не даёт, но занимала бы место
      // и в сводке предмета, и в разборе значений листа. У режимов, доводящих
      // значение до заданного, ноль — это итог, и строка остаётся.
      .filter(
        (bonus) => bonus.value !== 0 || getInventoryBonusMode(bonus) !== 'add',
      )
  );
}

/**
 * Величина бонуса в допустимых границах. Множитель остаётся дробным: «×0.5»
 * целым числом стал бы нулём.
 *
 * @param bonus бонус предмета из формы.
 * @returns величина бонуса для записи в лист.
 */
function getClampedBonusValue(bonus: InventoryItemBonus): number {
  const min = getInventoryBonusMin(bonus);
  const max = getInventoryBonusMax(bonus);

  return isMultiplyBonus(bonus)
    ? getClampedNumber(bonus.value, min, max)
    : getClampedInteger(bonus.value, min, max);
}

/**
 * Нижняя граница величины бонуса: у скоростей она считается в футах, поэтому
 * шире, чем у прибавок к броскам. У режимов, доводящих значение до заданного,
 * величина — само значение листа, а не прибавка, поэтому границы у них свои:
 * иначе «поднять Интеллект до 19» обрезалось бы до десятки.
 *
 * @param bonus бонус предмета.
 * @returns минимальное значение бонуса.
 */
export function getInventoryBonusMin(bonus: InventoryItemBonus): number {
  if (getInventoryBonusMode(bonus) !== 'add') {
    return ITEM_BONUS_VALUE_MIN;
  }

  return bonus.kind === 'speed' || bonus.kind === 'all-speeds'
    ? ITEM_SPEED_BONUS_MIN
    : ITEM_BONUS_MIN;
}

/**
 * Верхняя граница величины бонуса.
 *
 * @param bonus бонус предмета.
 * @returns максимальное значение бонуса.
 */
export function getInventoryBonusMax(bonus: InventoryItemBonus): number {
  if (getInventoryBonusMode(bonus) !== 'add') {
    return ITEM_BONUS_VALUE_MAX;
  }

  return bonus.kind === 'speed' || bonus.kind === 'all-speeds'
    ? ITEM_SPEED_BONUS_MAX
    : ITEM_BONUS_MAX;
}

/**
 * Приведение значения числового поля формы к допустимому диапазону. Очищенное
 * поле ввода отдаёт пустое значение, поэтому нечисловое считается нулём — оно
 * же будет подтянуто к границе диапазона.
 *
 * @param value значение поля формы.
 * @param min нижняя граница.
 * @param max верхняя граница.
 * @returns значение в пределах диапазона.
 */
function getClampedNumber(value: number, min: number, max: number): number {
  return clamp(Number.isFinite(value) ? value : 0, min, max);
}

/**
 * То же для целочисленных полей (количество, кости урона, класс доспеха):
 * дробная часть отбрасывается.
 *
 * @param value значение поля формы.
 * @param min нижняя граница.
 * @param max верхняя граница.
 * @returns целое значение в пределах диапазона.
 */
export function getClampedInteger(
  value: number,
  min: number,
  max: number,
): number {
  return Math.trunc(getClampedNumber(value, min, max));
}

/**
 * Вес предмета из значения формы: дробный вес округляется до тысячных —
 * боеприпасы весят сотые доли фунта (стрела — 0,05).
 *
 * @param weight значение поля веса.
 * @returns вес в фунтах.
 */
function getDraftWeight(weight: number): number {
  const factor = 10 ** ITEM_WEIGHT_DECIMALS;

  const clampedWeight = getClampedNumber(
    weight,
    CUSTOM_ITEM_WEIGHT_MIN,
    CUSTOM_ITEM_WEIGHT_MAX,
  );

  return Math.round(clampedWeight * factor) / factor;
}

/**
 * Предмет инвентаря из значений формы своего предмета. Пустое название означает
 * незаполненную форму — такой предмет не создаётся. Числа приводятся к
 * допустимым диапазонам: поля ввода ограничивают шаг, но не защищают от
 * очищенного или вставленного значения.
 *
 * @param url URL предмета (`custom:` + идентификатор); он же его id.
 * @param draft значения формы.
 * @param equipped предмет надет (сохраняется при редактировании).
 * @returns предмет инвентаря; null — название пустое.
 */
export function toCustomInventoryItem(
  url: string,
  draft: CustomInventoryItemDraft,
  equipped = false,
): CharacterInventoryItem | null {
  const name = draft.name.trim();

  if (!name) {
    return null;
  }

  const quantity = getClampedInteger(
    draft.quantity,
    INVENTORY_QUANTITY_MIN,
    INVENTORY_QUANTITY_MAX,
  );

  return {
    id: url,
    url,
    name,
    // Магическая пометка перебивает группу вида: своё магическое оружие игрок
    // ищет среди магических предметов, а его параметры атаки живут в `weapon`
    // и от группы не зависят.
    category: draft.magic
      ? 'MAGIC_ITEM'
      : CUSTOM_INVENTORY_KIND_CATEGORIES[draft.kind],
    typesLabel: getCustomInventoryTypesLabel(draft),
    cost: draft.cost.trim(),
    weight: getDraftWeight(draft.weight),
    quantity,
    armor: getCustomInventoryArmor(draft),
    // Своя запись держит прибавку к КД строкой бонусов, как и все остальные
    // прибавки; поле остаётся каталожным записям, где раздел отдаёт его числом.
    armorClassBonus: MAGIC_ITEM_BONUS_NONE,
    weapon: getCustomInventoryWeapon(draft),
    // Надетым остаётся то, что надевают: доспех и любой магический предмет
    // (кольцо и плащ доспехом не являются, но носятся). У обычного оружия и
    // безделушки отметке взяться неоткуда. Форма может обнулить количество —
    // тогда предмет снимается вместе с ним.
    equipped:
      (draft.kind === 'armor' || draft.magic) && equipped && quantity > 0,
    // Хват начинается с одной руки: взять универсальное оружие двумя предлагает
    // меню предмета, а правку хвата сохраняет `toUpdatedCustomInventoryItem`.
    twoHanded: false,
    attackAbility: null,
    bonuses: getCustomInventoryBonuses(draft),
    // Включение и настройка — состояние игрока, форма задаёт только само
    // требование настройки и запас зарядов; свежий предмет заряжен полностью.
    // Немагическому предмету ни то, ни другое не нужно.
    ...DEFAULT_INVENTORY_MAGIC_STATE,
    requiresAttunement: draft.magic && draft.requiresAttunement,
    charges: draft.magic ? getInventoryCharges(draft.maxCharges) : null,
    description: [...draft.description],
  };
}

/**
 * Возврат хвата правленому предмету: сам второй бросок задаёт форма, но брать
 * оружие двумя руками игрок решает в бою — правка описания меча не должна
 * перекладывать его в одну руку. Переставшее быть универсальным оружие хват
 * теряет: катить им по большей кости больше нечем.
 *
 * @param updatedItem предмет, собранный из значений формы.
 * @param editedItem предмет до правки.
 * @returns предмет с сохранённым хватом.
 */
function withKeptVersatileGrip(
  updatedItem: CharacterInventoryItem,
  editedItem: CharacterInventoryItem,
): CharacterInventoryItem {
  if (!updatedItem.weapon?.versatileDamage) {
    return updatedItem;
  }

  return { ...updatedItem, twoHanded: editedItem.twoHanded };
}

/**
 * Возврат выбранной характеристики атаки правленому предмету: её игрок задаёт в
 * окне броска, и правка описания серпа не должна возвращать его к Силе.
 * Переставший быть оружием предмет выбор теряет: атаковать им больше нечем.
 *
 * @param updatedItem предмет, собранный из значений формы.
 * @param editedItem предмет до правки.
 * @returns предмет с сохранённой характеристикой атаки.
 */
function withKeptAttackAbility(
  updatedItem: CharacterInventoryItem,
  editedItem: CharacterInventoryItem,
): CharacterInventoryItem {
  if (!updatedItem.weapon) {
    return updatedItem;
  }

  return { ...updatedItem, attackAbility: editedItem.attackAbility };
}

/**
 * Возврат состояния магии правленому предмету: настройка, включение и остаток
 * зарядов — состояние игрока, а не значения формы, и правка названия жезла не
 * должна его обнулять. Само требование настройки и запас зарядов задаёт форма,
 * поэтому остаток обрезается новым максимумом, а снятое требование снимает и
 * настройку.
 *
 * @param updatedItem предмет, собранный из значений формы.
 * @param editedItem предмет до правки.
 * @returns предмет с сохранённым состоянием магии.
 */
function withKeptMagicState(
  updatedItem: CharacterInventoryItem,
  editedItem: CharacterInventoryItem,
): CharacterInventoryItem {
  const charges = updatedItem.charges
    ? {
        ...updatedItem.charges,
        current: clamp(
          editedItem.charges?.current ?? updatedItem.charges.max,
          0,
          updatedItem.charges.max,
        ),
      }
    : null;

  return {
    ...updatedItem,
    attuned: updatedItem.requiresAttunement && editedItem.attuned,
    active: isActivatableInventoryItem(updatedItem) && editedItem.active,
    charges,
  };
}

/**
 * Правка своего предмета формой листа. Группу задаёт форма (вид предмета плюс
 * магическая пометка), но скопированному магическому предмету, оставшемуся
 * безделушкой, сохраняем подпись типов из каталога («Чудесный предмет, редкий»)
 * — она точнее общей «Магический предмет».
 *
 * @param editedItem редактируемый предмет (свой либо его копия из справочника).
 * @param draft новые значения формы.
 * @returns предмет инвентаря; null — название пустое.
 */
export function toUpdatedCustomInventoryItem(
  editedItem: CharacterInventoryItem,
  draft: CustomInventoryItemDraft,
): CharacterInventoryItem | null {
  const draftItem = toCustomInventoryItem(
    editedItem.url,
    draft,
    editedItem.equipped,
  );

  const updatedItem = draftItem
    ? withKeptMagicState(
        withKeptAttackAbility(
          withKeptVersatileGrip(draftItem, editedItem),
          editedItem,
        ),
        editedItem,
      )
    : null;

  if (
    !updatedItem
    || editedItem.category !== 'MAGIC_ITEM'
    || !draft.magic
    || draft.kind !== 'trinket'
  ) {
    return updatedItem;
  }

  return {
    ...updatedItem,
    typesLabel: editedItem.typesLabel,
  };
}

/**
 * Вид своего предмета по записи инвентаря (обратный разбор для формы
 * редактирования). У магического предмета группа вид не выдаёт — его узнаём по
 * параметрам оружия и доспеха.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns вид своего предмета.
 */
function getCustomInventoryKind(
  inventoryItem: CharacterInventoryItem,
): CustomInventoryKind {
  if (inventoryItem.category === 'WEAPON' || inventoryItem.weapon) {
    return 'weapon';
  }

  return inventoryItem.category === 'ARMOR' || inventoryItem.armor
    ? 'armor'
    : 'trinket';
}

/**
 * Тип доспеха по его параметрам: щит распознаётся флагом, остальные типы — по
 * правилу применения модификатора Ловкости.
 *
 * @param armor параметры доспеха; null — предмет не доспех.
 * @returns тип доспеха для формы.
 */
function getCustomArmorType(armor: InventoryArmor | null): CustomArmorType {
  if (!armor) {
    return NEW_CUSTOM_INVENTORY_ITEM.armorType;
  }

  return armor.shield
    ? 'shield'
    : CUSTOM_ARMOR_TYPE_BY_DEXTERITY_MOD[armor.dexterityMod];
}

/**
 * Строки бонусов для формы. Каталожная копия держит прибавку к КД полем, а
 * форма правит её строкой, поэтому поле разворачивается в строку — иначе
 * правка копии плаща защиты молча отобрала бы у него защиту.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns строки бонусов для формы.
 */
function getCustomInventoryBonusRows(
  inventoryItem: CharacterInventoryItem,
): InventoryItemBonus[] {
  const armorClassRows: InventoryItemBonus[] =
    inventoryItem.armorClassBonus === MAGIC_ITEM_BONUS_NONE
      ? []
      : [
          {
            id: crypto.randomUUID(),
            kind: 'armor-class',
            key: '',
            value: inventoryItem.armorClassBonus,
          },
        ];

  return [
    ...armorClassRows,
    ...inventoryItem.bonuses.map((bonus) => ({ ...bonus })),
  ];
}

/**
 * Значение селектора типа урона из хранимого типа: пустого значения у селекта
 * нет, поэтому незаполненный тип показывается вариантом «не указан».
 *
 * @param damageType хранимый тип урона; пустая строка — тип не указан.
 * @returns значение варианта селектора.
 */
export function toDamageTypeValue(damageType: string): string {
  return damageType || DAMAGE_TYPE_NONE;
}

/**
 * Хранимый тип урона из значения селектора: вариантом «не указан» игрок
 * сбрасывает выбранный тип.
 *
 * @param selectValue значение варианта селектора.
 * @returns тип урона; пустая строка — тип не указан.
 */
export function parseDamageTypeValue(selectValue: string): string {
  return selectValue === DAMAGE_TYPE_NONE ? '' : selectValue;
}

/**
 * Значения формы своего предмета из записи инвентаря — для редактирования.
 * Незаполненные для этого вида поля берутся из заготовки: игрок может сменить
 * вид предмета прямо в форме, и они должны быть осмысленными.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns значения формы своего предмета.
 */
export function getCustomInventoryItemDraft(
  inventoryItem: CharacterInventoryItem,
): CustomInventoryItemDraft {
  const { armor, weapon, charges } = inventoryItem;

  const versatileDamage = weapon?.versatileDamage ?? null;
  const extraDamage = weapon?.extraDamage ?? null;

  return {
    ...NEW_CUSTOM_INVENTORY_ITEM,
    kind: getCustomInventoryKind(inventoryItem),
    name: inventoryItem.name,
    magic: inventoryItem.category === 'MAGIC_ITEM',
    cost: inventoryItem.cost,
    weight: inventoryItem.weight,
    quantity: inventoryItem.quantity,
    armorType: getCustomArmorType(armor),
    baseArmorClass:
      armor?.baseArmorClass ?? NEW_CUSTOM_INVENTORY_ITEM.baseArmorClass,
    stealthDisadvantage:
      armor?.stealthDisadvantage
      ?? NEW_CUSTOM_INVENTORY_ITEM.stealthDisadvantage,
    weaponCategory:
      weapon?.category ?? NEW_CUSTOM_INVENTORY_ITEM.weaponCategory,
    ranged: weapon?.ranged ?? NEW_CUSTOM_INVENTORY_ITEM.ranged,
    finesse: weapon?.finesse ?? NEW_CUSTOM_INVENTORY_ITEM.finesse,
    heavy: weapon?.heavy ?? NEW_CUSTOM_INVENTORY_ITEM.heavy,
    damageDiceCount:
      weapon?.damage?.diceCount ?? NEW_CUSTOM_INVENTORY_ITEM.damageDiceCount,
    damageDiceFaces:
      weapon?.damage?.diceFaces ?? NEW_CUSTOM_INVENTORY_ITEM.damageDiceFaces,
    damageBonus: weapon?.damage?.bonus ?? NEW_CUSTOM_INVENTORY_ITEM.damageBonus,
    damageType: weapon?.damage?.type ?? NEW_CUSTOM_INVENTORY_ITEM.damageType,
    // Универсальность узнаётся по самому второму броску — отдельного признака у
    // оружия нет, как и у каталожного.
    versatile: versatileDamage !== null,
    versatileDiceCount:
      versatileDamage?.diceCount
      ?? NEW_CUSTOM_INVENTORY_ITEM.versatileDiceCount,
    versatileDiceFaces:
      versatileDamage?.diceFaces
      ?? NEW_CUSTOM_INVENTORY_ITEM.versatileDiceFaces,
    attackBonus: weapon?.attackBonus ?? NEW_CUSTOM_INVENTORY_ITEM.attackBonus,
    extraDamageDiceCount:
      extraDamage?.diceCount ?? NEW_CUSTOM_INVENTORY_ITEM.extraDamageDiceCount,
    extraDamageDiceFaces:
      extraDamage?.diceFaces ?? NEW_CUSTOM_INVENTORY_ITEM.extraDamageDiceFaces,
    extraDamageType:
      extraDamage?.type ?? NEW_CUSTOM_INVENTORY_ITEM.extraDamageType,
    bonuses: getCustomInventoryBonusRows(inventoryItem),
    requiresAttunement: inventoryItem.requiresAttunement,
    maxCharges: charges?.max ?? NEW_CUSTOM_INVENTORY_ITEM.maxCharges,
    description: [...(inventoryItem.description ?? [])],
  };
}

/**
 * Поправка грузоподъёмности на размер. Неизвестный или неуказанный размер
 * считаем средним — так лист вёл себя до появления поправки.
 *
 * @param size подпись размера; null — не указан.
 * @returns множитель грузоподъёмности.
 */
function getCarryingCapacitySizeMultiplier(size: string | null): number {
  return (
    CARRYING_CAPACITY_SIZE_MULTIPLIERS[size?.trim().toLowerCase() ?? ''] ?? 1
  );
}

/**
 * Грузоподъёмность персонажа: Сила × 15 с поправкой на размер (правила 2024).
 *
 * @param strength значение Силы.
 * @param size подпись размера персонажа; null — не указан.
 * @returns грузоподъёмность в фунтах.
 */
function getCarryingCapacity(strength: number, size: string | null): number {
  return (
    strength
    * CARRYING_CAPACITY_MULTIPLIER
    * getCarryingCapacitySizeMultiplier(size)
  );
}

/**
 * Подпись поправки на размер: множитель с русской запятой, чтобы «×0,5»
 * читалось как в тексте правил.
 *
 * @param multiplier множитель грузоподъёмности.
 * @returns подпись множителя.
 */
export function getCarryingCapacityMultiplierLabel(multiplier: number): string {
  return `×${multiplier.toLocaleString('ru-RU')}`;
}

/**
 * Варианты размера для подсчёта грузоподъёмности: размер персонажа и каждая
 * категория со своей поправкой в подписи — так видно, во сколько раз меняется
 * предел.
 *
 * @param size размер персонажа; null — не указан.
 * @returns варианты выбора размера для подсчёта.
 */
export function getCarryingCapacitySizeOptions(
  size: string | null,
): Array<{ label: string; value: string }> {
  const autoLabel = size
    ? `${CARRYING_CAPACITY_LABELS.sizeAuto} (${size.toLowerCase()})`
    : CARRYING_CAPACITY_LABELS.sizeAutoUnknown;

  return [
    { label: autoLabel, value: CARRYING_CAPACITY_SIZE_AUTO },
    ...CARRYING_CAPACITY_SIZE_LABELS.map((sizeLabel) => ({
      label: `${sizeLabel} · ${getCarryingCapacityMultiplierLabel(
        getCarryingCapacitySizeMultiplier(sizeLabel),
      )}`,
      value: sizeLabel,
    })),
  ];
}

/**
 * Разбор предела переносимого веса: расчёт по правилам (Сила × 15 с поправкой
 * на размер) либо своё значение листа, а сверху — свой бонус. Ниже нуля предел
 * не опускается: отрицательный предел не значил бы ничего сверх пустых рук.
 *
 * @param character персонаж.
 * @returns разбор грузоподъёмности для листа и модалки настройки.
 */
export function getCarryingCapacityBreakdown(
  character: Character,
): CarryingCapacityBreakdown {
  const { size, custom, bonus } = character.carryingCapacity;

  // Размер для подсчёта задаётся отдельно от размера персонажа: «Мощное
  // телосложение» считает существо крупнее только для переносимого веса.
  const capacitySize = size ?? character.size;

  // Сила с прибавками (пояс силы великанов, свои бонусы): грузоподъёмность
  // считается от того же значения, что показывает плитка характеристики.
  const strength = getEffectiveAbilityScore(character, 'strength');

  const ruleValue = getCarryingCapacity(strength, capacitySize);

  const base = custom ?? ruleValue;

  return {
    value: Math.max(0, base + bonus),
    custom: custom !== null,
    strength,
    sizeMultiplier: getCarryingCapacitySizeMultiplier(capacitySize),
    ruleValue,
    bonus,
  };
}

/**
 * Предел переносимого веса с учётом настроек листа.
 *
 * @param character персонаж.
 * @returns грузоподъёмность в фунтах.
 */
export function getCarryingCapacityValue(character: Character): number {
  return getCarryingCapacityBreakdown(character).value;
}

/**
 * Разбор предела настройки на магические предметы: сколько предметов настроено
 * сейчас, из чего сложился предел (правило 2024, модификатор характеристики или
 * своё число) и какой бонус к нему задан. Своё число выключает подсчёт целиком —
 * бонус к нему не прибавляется.
 *
 * @param character персонаж.
 * @returns разбор для плитки вкладки снаряжения и модалки настройки.
 */
export function getAttunementBreakdown(
  character: Character,
): AttunementBreakdown {
  const { custom, ability, bonus } = character.attunement;

  const abilityModifier = ability ? getAbilityModifier(character, ability) : 0;

  const baseValue = ability ? abilityModifier : ATTUNEMENT_RULE_LIMIT;

  // Своё число клампится и здесь, а не только в экшене: документ мог прийти
  // импортом руками, а схема числа не обрезает.
  const value =
    custom === null
      ? getClampedInteger(baseValue + bonus, ATTUNEMENT_MIN, ATTUNEMENT_MAX)
      : getClampedInteger(custom, ATTUNEMENT_MIN, ATTUNEMENT_MAX);

  return {
    value,
    // Считаются те же предметы, у которых в строке горит значок «Настроен»:
    // отсутствующий предмет (количество — ноль) настройку не теряет, иначе
    // плитка расходилась бы со списком.
    count: character.inventory.filter(
      (inventoryItem) =>
        isAttunableInventoryItem(inventoryItem) && inventoryItem.attuned,
    ).length,
    custom: custom !== null,
    ability,
    abilityModifier,
    baseValue,
    bonus,
  };
}

/**
 * Значение плитки настройки на предметы: сколько настроено из того, сколько
 * можно («2 / 3»).
 *
 * @param attunement разбор предела настройки.
 * @returns строка плитки вкладки снаряжения.
 */
export function getAttunementValue(attunement: AttunementBreakdown): string {
  return `${attunement.count}${ATTUNEMENT_VALUE_SEPARATOR}${attunement.value}`;
}

/**
 * Подсказка плитки настройки на предметы: сколько настроено и откуда взялся
 * предел — правило, модификатор характеристики (с бонусом, если он задан) либо
 * своё число.
 *
 * @param attunement разбор предела настройки.
 * @returns текст подсказки плитки вкладки снаряжения.
 */
export function getAttunementHint(attunement: AttunementBreakdown): string {
  const { value, count, custom, ability, baseValue, bonus } = attunement;

  const { countHint, openHint, hints } = ATTUNEMENT_LABELS;

  const headHint = `${countHint}: ${count} из ${value}`;

  if (custom) {
    return `${headHint}. ${hints.custom} — ${openHint}`;
  }

  const baseHint = ability
    ? `${hints.ability} «${ABILITY_LABELS[ability]}»`
    : hints.rule;

  const baseLabel =
    bonus === 0
      ? String(baseValue)
      : `${baseValue} ${getFormattedBonus(bonus)} = ${value}`;

  return `${headHint}. ${baseHint}: ${baseLabel} — ${openHint}`;
}

/**
 * Описание предупреждения о достигнутом пределе настройки на предметы.
 *
 * @param limit сколько предметов можно держать настроенными.
 * @returns текст тоста.
 */
export function getAttunementLimitDescription(limit: number): string {
  return `Настроено ${limit} из ${limit} — снимите настройку с другого предмета или измените предел в плитке «${ATTUNEMENT_LABELS.stat}».`;
}

/**
 * Настройка предела настройки на предметы с очисткой чисел формы: очищенное
 * поле ввода отдаёт `NaN`, а предел входит в проверку каждой новой настройки.
 *
 * @param attunement настройка из модалки.
 * @returns настройка для записи листа.
 */
export function getStoredAttunement(
  attunement: CharacterAttunement,
): CharacterAttunement {
  return {
    custom:
      attunement.custom === null
        ? null
        : getClampedInteger(attunement.custom, ATTUNEMENT_MIN, ATTUNEMENT_MAX),
    ability: attunement.ability,
    bonus: getClampedInteger(
      attunement.bonus,
      ATTUNEMENT_BONUS_MIN,
      ATTUNEMENT_BONUS_MAX,
    ),
  };
}

/**
 * Название типа передвижения с пометкой парения для полёта.
 *
 * @param speed скорости персонажа.
 * @param key ключ типа передвижения.
 * @returns название типа передвижения.
 */
function getSpeedTypeLabel(speed: CharacterSpeed, key: SpeedTypeKey): string {
  if (key === 'fly' && speed.hover) {
    return `${SPEED_TYPE_LABELS.fly} (парение)`;
  }

  return SPEED_TYPE_LABELS[key];
}

/**
 * Основной тип передвижения: с наибольшей скоростью, при равенстве приоритет у
 * ходьбы.
 *
 * @param speed скорости персонажа.
 * @returns основной тип передвижения для плитки листа.
 */
export function getPrimarySpeed(speed: CharacterSpeed): PrimarySpeed {
  let primaryKey: SpeedTypeKey = 'walk';

  for (const key of SPEED_PRIMARY_ORDER) {
    if (speed.values[key] > speed.values[primaryKey]) {
      primaryKey = key;
    }
  }

  return {
    key: primaryKey,
    label: SPEED_TYPE_LABELS[primaryKey],
    value: speed.values[primaryKey],
    unitLabel: SPEED_UNIT_SHORT_LABELS[speed.unit],
  };
}

/**
 * Строки всех ненулевых скоростей, по убыванию значения.
 *
 * @param speed скорости персонажа.
 * @returns строки для подсказки на плитке скорости.
 */
export function getSpeedRows(speed: CharacterSpeed): SpeedRow[] {
  const unitLabel = SPEED_UNIT_SHORT_LABELS[speed.unit];

  return SPEED_PRIMARY_ORDER.filter((key) => speed.values[key] > 0)
    .map((key) => ({
      key,
      label: getSpeedTypeLabel(speed, key),
      value: speed.values[key],
      formattedValue: `${speed.values[key]} ${unitLabel}`,
    }))
    .sort((left, right) => right.value - left.value);
}

/**
 * Вклад модификатора Ловкости в КД по правилу доспеха: лёгкая — модификатор
 * целиком, средняя — не больше +2 (штраф по Ловкости), тяжёлая и щит — без
 * Ловкости. Свой предел листа заменяет правило доспеха целиком: игрок задаёт
 * его умениями вроде «Воина в средних доспехах» или под свой доспех.
 *
 * @param mode правило применения модификатора Ловкости.
 * @param dexModifier модификатор Ловкости персонажа.
 * @param dexLimit свой предел бонуса Ловкости; null — по правилу доспеха.
 * @returns применяемый бонус Ловкости.
 */
function getArmorDexBonus(
  mode: ArmorDexterityMod,
  dexModifier: number,
  dexLimit: number | null,
): number {
  if (dexLimit !== null) {
    return Math.min(dexModifier, dexLimit);
  }

  if (mode === 'none') {
    return 0;
  }

  if (mode === 'capped') {
    return Math.min(dexModifier, ARMOR_MEDIUM_DEX_CAP);
  }

  return dexModifier;
}

/**
 * Вклад характеристик в КД: модификатор каждой выбранной характеристики в
 * порядке листа.
 *
 * @param character персонаж.
 * @param abilities выбранные характеристики класса доспеха.
 * @returns модификаторы выбранных характеристик.
 */
function getArmorClassAbilityBonuses(
  character: Character,
  abilities: AbilityKey[],
): ArmorClassAbilityBonus[] {
  return sortAbilityKeys(abilities).map((ability) => ({
    ability,
    modifier: getAbilityModifier(character, ability),
  }));
}

/**
 * Подпись безброневого класса доспеха (например, `Без доспеха (10 + Ловкость)`).
 * В подпись идёт только Ловкость: остальные выбранные характеристики правило
 * доспеха не ограничивает, и в разборе они показываются отдельными строками.
 *
 * @param abilities выбранные характеристики класса доспеха.
 * @returns подпись безброневого класса доспеха.
 */
export function getUnarmoredArmorClassLabel(abilities: AbilityKey[]): string {
  const parts = [String(UNARMORED_ARMOR_CLASS_BASE)];

  if (abilities.includes(DEFAULT_ARMOR_CLASS_ABILITY)) {
    parts.push(ABILITY_LABELS[DEFAULT_ARMOR_CLASS_ABILITY]);
  }

  return `${SHEET_UNARMORED_LABEL} (${parts.join(' + ')})`;
}

/**
 * Подпись урезанной Ловкости для разбора КД: сколько модификатора дошло до КД
 * из полного и кто урезал — правило доспеха или свой предел листа. Одно число в
 * скобках игрок читал как предел, хотя это применённый бонус.
 *
 * @param breakdown разбор класса доспеха.
 * @returns подпись урезанного модификатора Ловкости.
 */
export function getArmorDexCappedLabel(breakdown: ArmorClassBreakdown): string {
  const reason = breakdown.dexLimited
    ? ARMOR_CLASS_LABELS.dexLimitedHint
    : ARMOR_CLASS_LABELS.dexCappedHint;

  const applied = getFormattedBonus(breakdown.dexBonus);
  const full = getFormattedBonus(breakdown.dexModifier);

  return `${reason}: ${applied} ${ARMOR_CLASS_LABELS.dexCappedOf} ${full}`;
}

/**
 * Магическая надбавка к КД самого доспеха: у каталожной записи она уже входит в
 * значение брони, у своей — лежит отдельным полем, и без настройки (если предмет
 * её требует) не работает. Она идёт в сравнение «в зачёт лучшая броня», а не
 * плоской прибавкой поверх: иначе слабый доспех с большой надбавкой прибавлял бы
 * к чужому КД.
 *
 * @param inventoryItem надетый доспех или щит.
 * @returns надбавка к КД доспеха; 0 — её нет или она не работает.
 */
function getArmorMagicBonus(inventoryItem: CharacterInventoryItem): number {
  return isActiveBonusItem(inventoryItem)
    ? getInventoryItemArmorClassBonus(inventoryItem)
    : 0;
}

/**
 * Прибавка предмета к классу доспеха: у каталожной записи она пришла полем
 * из раздела, у своей — строкой бонусов.
 *
 * @param inventoryItem предмет инвентаря.
 * @returns прибавка предмета к КД.
 */
export function getInventoryItemArmorClassBonus(
  inventoryItem: CharacterInventoryItem,
): number {
  return (
    inventoryItem.armorClassBonus
    + getItemBonusValue(inventoryItem, 'armor-class')
  );
}

/**
 * Класс доспеха после предметов, задающих его значение целиком: «КД не ниже 16»
 * и мантия архимага работают не прибавкой, а итогом. Прибавки сюда не идут — их
 * лист уже посчитал: магия брони в зачёте «лучшая броня», а плащ и кольцо
 * защиты — плоским бонусом.
 *
 * @param character персонаж.
 * @param value класс доспеха со всеми прибавками.
 * @returns класс доспеха с учётом предметов, задающих его значение.
 */
function getArmorClassWithItemLimits(
  character: Character,
  value: number,
): number {
  return getActiveInventoryBonusEntries(character, [{ kind: 'armor-class' }])
    .filter((entry) => getInventoryBonusMode(entry.bonus) !== 'add')
    .reduce((total, entry) => applyInventoryBonus(total, entry.bonus), value);
}

/**
 * Значение переменной листа в формуле эффекта.
 *
 * @param character персонаж.
 * @param token токен переменной в нижнем регистре.
 * @param classLevel уровень в классе, выдавшем эффект, — значение `@classLevel`.
 * @returns число; undefined — переменная листу незнакома.
 */
function getEffectFormulaVariable(
  character: Character,
  token: string,
  classLevel: number,
): number | undefined {
  if (token === RESOURCE_FORMULA_PROFICIENCY) {
    return getCharacterProficiencyBonus(character);
  }

  if (token === RESOURCE_FORMULA_LEVEL) {
    return character.level;
  }

  if (token === RESOURCE_FORMULA_CLASS_LEVEL) {
    return classLevel;
  }

  if (token.startsWith(RESOURCE_FORMULA_ABILITY_PREFIX)) {
    const ability =
      RESOURCE_FORMULA_ABILITIES[
        token.slice(RESOURCE_FORMULA_ABILITY_PREFIX.length)
      ];

    return ability ? getAbilityModifier(character, ability) : undefined;
  }

  // «Не выше 20» у пояса дварфов: `min(2, max(0, 20 - @con))`. Формула к самой
  // характеристике по кругу не пойдёт: цель, что уже в счёте, живых прибавок не
  // получает, и `@con` здесь — значение до них
  const scoreAbility =
    RESOURCE_FORMULA_ABILITIES[
      token.slice(RESOURCE_FORMULA_ABILITY_SCORE_PREFIX.length)
    ];

  return scoreAbility
    ? getEffectiveAbilityScore(character, scoreAbility)
    : undefined;
}

/**
 * Значение формулы эффекта числом: арифметика со скобками и функциями (`max`,
 * `min`, `floor`, `ceil`) над числами и переменными листа (`@prof`, `@level`,
 * `@classLevel`, `@mod.con` — модификатор характеристики, `@con` — её значение).
 *
 * Разбор общий с редактором эффектов, поэтому лист читает формулу так же, как
 * VTTG: «Защита без доспехов» — `10+@mod.dex+@mod.con`, «Аура защиты» —
 * `max(1, @mod.cha)`. Незнакомая переменная (`@mod.spell`, кость) делает
 * формулу непонятной целиком — лист лучше не применит эффект, чем применит
 * его с нулём вместо слагаемого.
 *
 * @param character персонаж.
 * @param formula значение изменения эффекта.
 * @param classLevel уровень в классе, выдавшем эффект; не задан — суммарный
 *   уровень персонажа: у своего эффекта листа, предмета, вида и черты класса
 *   нет, и `@classLevel` читается у них как `@level`.
 * @returns число; null — формула листу непонятна.
 */
function evaluateEffectFormula(
  character: Character,
  formula: string,
  classLevel: number = character.level,
): number | null {
  return (
    evaluateFormula(formula.toLowerCase(), (variableToken) =>
      getEffectFormulaVariable(character, variableToken, classLevel),
    ) ?? null
  );
}

/**
 * Прибавки к классу доспеха от активных эффектов — по строке на источник:
 * игрок видит, что +1 дала «Оборона», а +2 — «Наручи защиты».
 *
 * Идут сюда живые бонусы (условие или формула) от кого угодно и числовые от
 * умений и своих эффектов листа. Числовые прибавки предметов сюда не идут:
 * их лист уже сложил — надбавка брони участвует в зачёте «лучшая броня», а
 * плащ и кольцо защиты дают плоский `itemBonus`.
 *
 * @param character персонаж.
 * @returns вклады источников; пустой список — подходящих эффектов нет.
 */
function getArmorClassEffectSources(
  character: Character,
): InventoryBonusSource[] {
  return mergeBonusSources(
    getActiveInventoryBonusEntries(character, [{ kind: 'armor-class' }])
      .filter(
        ({ source, bonus, live }) =>
          getInventoryBonusMode(bonus) === 'add'
          && (live || source.kind !== 'item'),
      )
      .map(({ source, bonus }) => ({
        id: source.id,
        name: source.name,
        value: bonus.value,
      })),
  );
}

/**
 * Свои прибавки игрока к классу доспеха строками разбора. Выключенные в разбор
 * не идут: они ничего не прибавляют, а строка с нулём сбивала бы со счёта.
 *
 * @param character персонаж.
 * @returns вклады своих прибавок; пустой список — включённых прибавок нет.
 */
function getArmorClassCustomSources(
  character: Character,
): InventoryBonusSource[] {
  return character.armorClass.bonuses
    .filter((bonus) => !bonus.disabled)
    .map((bonus) => ({
      id: bonus.id,
      name: getCustomBonusLabel(character, bonus),
      value: getCustomBonusValue(character, bonus),
    }));
}

/** Режимы изменения, которыми эффект задаёт КД тела целиком. */
const ARMOR_CLASS_BODY_EFFECT_MODES: ReadonlySet<string> = new Set([
  'override',
  'upgrade',
  'downgrade',
]);

/**
 * КД тела, заданный активным эффектом: «Защита без доспехов» варвара и монаха,
 * «Драконья стойкость» чародея — формула вместо `10 + Ловкость`, действующая
 * при своём условии по доспеху.
 *
 * Берутся изменения `armorClass` в режимах замены: с условием по доспеху —
 * когда условие выполнено, без условия — только с формулой: числовую замену
 * без условия лист уже учёл пассивным бонусом записи. Изменения применяются в
 * порядке приоритета, каждое поверх предыдущего.
 *
 * @param character персонаж.
 * @param bodyArmorValue КД тела по надетой броне либо безброневой.
 * @returns название эффекта и КД тела; null — ни один эффект КД не задал.
 */
function getArmorClassEffectBody(
  character: Character,
  bodyArmorValue: number,
): { name: string; value: number } | null {
  const armor = getSheetArmorState(character);

  // Носителями, а не одним списком эффектов: КД тела монах и чародей задают
  // формулой умения класса, и `@classLevel` в ней считается по своему классу.
  const applicable = getEffectCarriers(character)
    .flatMap(({ effects, classLevel }) =>
      effects
        .filter(
          (effect) => !effect.disabled && effect.effectTarget !== 'target',
        )
        .flatMap((effect) =>
          effect.changes.map((change) => ({
            name: effect.name,
            change,
            classLevel,
          })),
        ),
    )
    .filter(
      ({ change }) =>
        change.key === 'armorClass'
        && ARMOR_CLASS_BODY_EFFECT_MODES.has(change.mode)
        && (change.condition
          ? matchesArmorCondition(change.condition, armor)
          : parseEffectValue(change.value) === null),
    )
    .sort(
      (left, right) =>
        (left.change.priority ?? 0) - (right.change.priority ?? 0),
    );

  let value = bodyArmorValue;
  let name: string | null = null;

  for (const { name: effectName, change, classLevel } of applicable) {
    const resolved = evaluateEffectFormula(character, change.value, classLevel);

    if (resolved === null) {
      continue;
    }

    let next = resolved;

    if (change.mode === 'upgrade') {
      next = Math.max(value, resolved);
    } else if (change.mode === 'downgrade') {
      next = Math.min(value, resolved);
    }

    if (next !== value) {
      value = next;
      name = effectName;
    }
  }

  return name === null ? null : { name, value };
}

/**
 * Разбор итогового класса доспеха. В ручном режиме (`custom`) — базовое значение
 * плюс модификаторы выбранных характеристик. В автоматическом — по надетой
 * броне: тело даёт лучшая надетая броня (или безброневой `10 + Ловкость`), щит
 * складывается сверху (в зачёт — лучший щит); модификатор Ловкости учитывается
 * по правилу брони (или по своему пределу листа, если он задан), а остальные
 * выбранные характеристики (безброневая защита, песнь клинка) прибавляются к
 * итогу целиком.
 *
 * @param character персонаж.
 * @returns разбор класса доспеха для листа и модалки.
 */
export function getArmorClassBreakdown(
  character: Character,
): ArmorClassBreakdown {
  const { base, abilities, custom, dexLimit } = character.armorClass;

  const abilityBonuses = getArmorClassAbilityBonuses(character, abilities);

  // Прибавка черт идёт и в ручной режим: она не зависит от того, откуда взята
  // основа КД.
  const featBonus = getFeatArmorClassBonus(character.features);

  // Прибавки эффектов считаются отдельной строкой: источником бывает и черта, и
  // надетый предмет, и в строке «Черты» прибавка от наручей вводила бы в
  // заблуждение. Живая часть (формулы и условия) считается каждый раз заново —
  // чтобы уйти при снятии доспеха и сойтись с текущим модификатором.
  const effectBonuses = getArmorClassEffectSources(character);
  const effectBonus = sumBy(effectBonuses, (source) => source.value);

  // Свои прибавки игрока («Щит», «Доспехи мага») идут в обоих режимах, как и
  // черты: это поправка поверх расчёта, а не его основа.
  const customBonuses = getArmorClassCustomSources(character);
  const customBonus = sumBy(customBonuses, (source) => source.value);

  if (custom) {
    const value = abilityBonuses.reduce(
      (total, bonus) => total + bonus.modifier,
      base + featBonus + effectBonus + customBonus,
    );

    return {
      value: getArmorClassWithItemLimits(character, value),
      custom: true,
      bodyArmorName: null,
      bodyArmorValue: base,
      dexBonus: 0,
      dexModifier: 0,
      dexCapped: false,
      dexLimited: false,
      shieldBonus: 0,
      shieldName: null,
      itemBonus: 0,
      itemBonuses: [],
      featBonus,
      effectBonus,
      effectBonuses,
      customBonus,
      customBonuses,
      extraAbilities: abilityBonuses,
    };
  }

  // Ловкость идёт в КД по правилу доспеха, поэтому её из общего списка
  // выделяем: остальные характеристики правило доспеха не ограничивает.
  const extraAbilities = abilityBonuses.filter(
    (bonus) => bonus.ability !== DEFAULT_ARMOR_CLASS_ABILITY,
  );

  const extraBonus = extraAbilities.reduce(
    (total, bonus) => total + bonus.modifier,
    0,
  );

  // Модификатор берётся с прибавками к Ловкости (снаряжение, свои бонусы) — как
  // и у остальных характеристик КД выше: по записанному значению КД разошёлся
  // бы с плиткой характеристики.
  const dexModifier = abilities.includes(DEFAULT_ARMOR_CLASS_ABILITY)
    ? getAbilityModifier(character, DEFAULT_ARMOR_CLASS_ABILITY)
    : 0;

  // Группа предмета здесь не важна: доспех со своей магической пометкой лежит
  // среди магических предметов, но КД считается по тем же параметрам `armor`.
  // Отсутствующий доспех (количество — ноль) в зачёт не идёт, даже если остался
  // помеченным надетым в старой записи листа. Сам доспех работает и без
  // настройки (это всё ещё латы), а вот его магическая надбавка — нет: она идёт
  // в зачёт по тем же правилам, что и остальные пассивные бонусы.
  const equippedArmor = character.inventory.filter(
    (item): item is CharacterInventoryItem & { armor: InventoryArmor } =>
      item.equipped && item.armor !== null && !isMissingInventoryItem(item),
  );

  // КД тела: сравниваем по эффективному значению (база брони + Ловкость по её
  // правилу). Стартуем с безброневого КД, чтобы надетая слабая броня не роняла
  // защиту ниже `10 + Ловкость`.
  let bodyArmorName: string | null = null;
  let bodyArmorValue = UNARMORED_ARMOR_CLASS_BASE + dexModifier;
  let dexBonus = dexModifier;
  let dexCapped = false;

  for (const item of equippedArmor) {
    if (item.armor.shield) {
      continue;
    }

    const armorDexBonus = getArmorDexBonus(
      item.armor.dexterityMod,
      dexModifier,
      dexLimit,
    );

    const effectiveValue =
      item.armor.baseArmorClass + getArmorMagicBonus(item) + armorDexBonus;

    if (effectiveValue >= bodyArmorValue) {
      bodyArmorName = item.name;
      bodyArmorValue = effectiveValue;
      dexBonus = armorDexBonus;
      dexCapped = armorDexBonus < dexModifier;
    }
  }

  // Эффект с условием по доспеху задаёт КД тела целиком — «Защита без
  // доспехов» варвара: 10 + Ловкость + Телосложение без брони. Ловкость в такой
  // формуле уже учтена, поэтому отдельной строкой в разбор не идёт.
  const effectBody = getArmorClassEffectBody(character, bodyArmorValue);

  if (effectBody) {
    bodyArmorName = effectBody.name;
    bodyArmorValue = effectBody.value;
    dexBonus = 0;
    dexCapped = false;
  }

  // Щит: в зачёт идёт лучший из надетых (несколько щитов не складываются).
  let shieldBonus = 0;
  let shieldName: string | null = null;

  for (const item of equippedArmor) {
    const shieldValue = item.armor.baseArmorClass + getArmorMagicBonus(item);

    if (item.armor.shield && shieldValue > shieldBonus) {
      shieldBonus = shieldValue;
      shieldName = item.name;
    }
  }

  // Плащ и кольцо защиты бронёй не являются и по правилам складываются друг с
  // другом, поэтому их бонусы суммируются, а не соревнуются за лучший. Надбавка
  // самой брони сюда не идёт — она уже учтена в её значении.
  const itemBonuses = character.inventory
    .filter((item) => item.armor === null && isActiveBonusItem(item))
    .map((item) => ({
      id: item.id,
      name: item.name,
      value: getInventoryItemArmorClassBonus(item),
    }))
    .filter((source) => source.value !== 0);

  const itemBonus = sumBy(itemBonuses, (source) => source.value);

  return {
    value: getArmorClassWithItemLimits(
      character,
      bodyArmorValue
        + shieldBonus
        + itemBonus
        + featBonus
        + effectBonus
        + customBonus
        + extraBonus,
    ),
    custom: false,
    bodyArmorName,
    bodyArmorValue,
    dexBonus,
    dexModifier,
    dexCapped,
    // Свой предел заменяет правило доспеха целиком, поэтому при заданном
    // пределе урезал Ловкость именно он.
    dexLimited: dexCapped && dexLimit !== null,
    shieldBonus,
    shieldName,
    itemBonus,
    itemBonuses,
    featBonus,
    effectBonus,
    effectBonuses,
    customBonus,
    customBonuses,
    extraAbilities,
  };
}

/**
 * Строка разбора класса доспеха.
 *
 * @param id ключ строки: уникален в пределах разбора.
 * @param label подпись вида прибавки.
 * @param name название источника; пустая строка — подписи вида достаточно.
 * @param value величина прибавки.
 * @returns строка разбора.
 */
function toArmorClassBreakdownRow(
  id: string,
  label: string,
  name: string,
  value: number,
): ArmorClassBreakdownRow {
  return { id, label, name, formattedValue: getFormattedBonus(value) };
}

/**
 * Строки разбора вида прибавки: по строке на источник.
 *
 * @param prefix префикс ключа строки — вид прибавки.
 * @param label подпись вида прибавки.
 * @param sources вклады источников.
 * @returns строки разбора.
 */
function toArmorClassSourceRows(
  prefix: string,
  label: string,
  sources: InventoryBonusSource[],
): ArmorClassBreakdownRow[] {
  return sources.map((source) =>
    toArmorClassBreakdownRow(
      `${prefix}:${source.id}`,
      label,
      source.name,
      source.value,
    ),
  );
}

/**
 * Строки разбора класса доспеха между доспехом и итогом: щит, каждый
 * предмет, черты, каждый эффект, каждая своя прибавка игрока и характеристики
 * сверх доспеха — с названием источника, чтобы было видно, откуда взялось
 * число. Строки с нулём не показываются.
 *
 * @param breakdown разбор класса доспеха.
 * @returns строки разбора в порядке подсчёта.
 */
export function getArmorClassBreakdownRows(
  breakdown: ArmorClassBreakdown,
): ArmorClassBreakdownRow[] {
  const shieldRows =
    breakdown.shieldBonus > 0
      ? [
          toArmorClassBreakdownRow(
            ARMOR_CLASS_ROW_PREFIXES.shield,
            ARMOR_CLASS_LABELS.shieldTitle,
            breakdown.shieldName ?? '',
            breakdown.shieldBonus,
          ),
        ]
      : [];

  const featRows =
    breakdown.featBonus === 0
      ? []
      : [
          toArmorClassBreakdownRow(
            ARMOR_CLASS_ROW_PREFIXES.feat,
            ARMOR_CLASS_LABELS.featTitle,
            '',
            breakdown.featBonus,
          ),
        ];

  const abilityRows = breakdown.extraAbilities.map((bonus) =>
    toArmorClassBreakdownRow(
      `${ARMOR_CLASS_ROW_PREFIXES.ability}:${bonus.ability}`,
      ABILITY_LABELS[bonus.ability],
      '',
      bonus.modifier,
    ),
  );

  return [
    ...shieldRows,
    ...toArmorClassSourceRows(
      ARMOR_CLASS_ROW_PREFIXES.item,
      ARMOR_CLASS_LABELS.itemTitle,
      breakdown.itemBonuses,
    ),
    ...featRows,
    ...toArmorClassSourceRows(
      ARMOR_CLASS_ROW_PREFIXES.effect,
      ARMOR_CLASS_LABELS.effectTitle,
      breakdown.effectBonuses,
    ),
    ...toArmorClassSourceRows(
      ARMOR_CLASS_ROW_PREFIXES.custom,
      ARMOR_CLASS_LABELS.customBonusTitle,
      breakdown.customBonuses,
    ),
    ...abilityRows,
  ];
}

/**
 * Итоговое числовое значение класса доспеха.
 *
 * @param character персонаж.
 * @returns итоговое значение класса доспеха.
 */
export function getArmorClassValue(character: Character): number {
  return getArmorClassBreakdown(character).value;
}

/**
 * Базовая характеристика атаки оружием: настройка листа, а если она не задана —
 * характеристика по правилам (Сила).
 *
 * @param character персонаж.
 * @returns характеристика, от которой считается атака обычным оружием.
 */
export function getWeaponAttackAbility(character: Character): AbilityKey {
  return (
    character.settings.weaponAttackAbility ?? DEFAULT_WEAPON_ATTACK_ABILITY
  );
}

/**
 * Приписка магии в конце названия предмета («Длинный меч, +1»): владение
 * оружием даётся виду, а не конкретному экземпляру.
 */
const WEAPON_MAGIC_SUFFIX_PATTERN = /[\s,]*[+-]\d+\s*$/u;

/** Уточнение в скобках в конце названия предмета («Дубинка (большая)»). */
const WEAPON_HINT_PATTERN = /\s*\([^()]*\)\s*$/u;

/**
 * Название оружия в сопоставимом с каталогом владений виде: без уточнения в
 * скобках и приписки магии.
 *
 * @param name название предмета или вида оружия.
 * @returns название для сверки владения.
 */
function getWeaponMatchName(name: string): string {
  return normalizeCatalogName(
    name
      .replace(WEAPON_HINT_PATTERN, '')
      .replace(WEAPON_MAGIC_SUFFIX_PATTERN, ''),
  );
}

/** Виды оружия каталога владений по сопоставимому названию. */
const WEAPON_CATALOG_MATCH_NAMES = new Set(
  WEAPON_PROFICIENCY_GROUPS.flatMap((group) =>
    group.items.map((name) => getWeaponMatchName(name)),
  ),
);

/**
 * Виды оружия, которыми персонаж владеет, в сопоставимом виде: запись «вся
 * группа» разворачивается в свои виды, остальные записи (в том числе не из
 * каталога) идут как есть.
 *
 * @param character персонаж.
 * @returns названия видов оружия для сверки владения.
 */
function getProficientWeaponNames(character: Character): Set<string> {
  return new Set(
    character.proficiencies.weapons.flatMap((entry) => {
      const group = WEAPON_PROFICIENCY_GROUPS.find(
        (candidate) =>
          normalizeCatalogName(candidate.all) === normalizeCatalogName(entry),
      );

      return (group?.items ?? [entry]).map((name) => getWeaponMatchName(name));
    }),
  );
}

/**
 * Названия видов оружия по записям владения — как они записаны в каталоге:
 * запись «вся группа» стоит за все виды своей категории, остальные идут как
 * есть.
 *
 * Отдельно от {@link getOwnedWeaponNames}, потому что мастер класса спрашивает
 * оружейный приём ДО того, как класс лёг на лист: владения там берутся не с
 * персонажа, а из записи класса, которую только выбирают.
 *
 * @param entries записи владения оружием.
 * @returns названия видов оружия, без повторов.
 */
export function getWeaponNamesForProficiencies(entries: string[]): string[] {
  return uniq(
    entries.flatMap((entry) => {
      const group = WEAPON_PROFICIENCY_GROUPS.find(
        (candidate) =>
          normalizeCatalogName(candidate.all) === normalizeCatalogName(entry),
      );

      return group?.items ?? [entry];
    }),
  );
}

/**
 * Названия видов оружия, которыми персонаж владеет, — как они записаны в
 * каталоге. Из них выбирается оружейный приём: приём даётся только знакомому
 * оружию, а запись «вся группа» стоит за все виды своей категории.
 *
 * Отличается от `getProficientWeaponNames` тем, что отдаёт названия для показа,
 * а не приведённые к сопоставимому виду ключи сверки.
 *
 * @param character персонаж.
 * @returns названия видов оружия во владении, без повторов.
 */
export function getOwnedWeaponNames(character: Character): string[] {
  return getWeaponNamesForProficiencies(character.proficiencies.weapons);
}

/**
 * Владеет ли персонаж этим оружием: название предмета сверяется со списком
 * владений листа, где запись «вся группа» стоит за все виды своей категории.
 *
 * Оружие, которого в каталоге видов нет (своё, магическое со своим названием),
 * лист считает знакомым: сверять такое не с чем, а отнимать бонус мастерства по
 * одному лишь незнакомому названию — портить чужие листы вслепую.
 *
 * @param character персонаж.
 * @param inventoryItem предмет инвентаря с оружием.
 * @returns true — бонус мастерства идёт в атаку этим оружием.
 */
export function isProficientWeapon(
  character: Character,
  inventoryItem: CharacterInventoryItem,
): boolean {
  const matchName = getWeaponMatchName(inventoryItem.name);

  return (
    getProficientWeaponNames(character).has(matchName)
    || !WEAPON_CATALOG_MATCH_NAMES.has(matchName)
  );
}

/**
 * Бонус к броску атаки оружием: бонус мастерства (БаБ) плюс модификатор
 * характеристики. Базовая характеристика берётся из настроек листа (по
 * умолчанию — Сила); фехтовальное и дальнобойное оружие бьёт от Ловкости.
 *
 * Бонус мастерства даёт владение оружием: без него по правилам 2024 в атаке
 * остаются только модификатор характеристики и собственный бонус оружия.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @param isProficient персонаж владеет этим оружием.
 * @param attackAbility характеристика, выбранная у предмета; null — по правилам.
 * @returns бонус атаки и использованная характеристика.
 */
export function getWeaponAttackBonus(
  character: Character,
  weapon: InventoryWeapon,
  isProficient: boolean,
  attackAbility: AbilityKey | null,
): WeaponAttack {
  const ability = getWeaponAbility(character, weapon, attackAbility);

  const proficiencyBonus = isProficient
    ? getCharacterProficiencyBonus(character)
    : 0;

  const base =
    proficiencyBonus
    + getAbilityModifier(character, ability)
    + weapon.attackBonus
    - getExhaustionD20Penalty(character);

  // Прибавки к самому броску атаки (эффект «+1 к рукопашным атакам», свой бонус
  // записи) идут поверх слагаемых разбора: в бонус оружия им нельзя — тот про
  // сам предмет в руке и показывается своей строкой.
  const attackTarget: InventoryBonusTarget = {
    kind: weapon.ranged ? 'ranged-attack' : 'melee-attack',
  };

  // Прибавки с условием об оружии («+2 фехтовальным») идут поверх общих: общий
  // счёт целей оружия в руке не знает и такие условия не засчитывает.
  const value =
    getInventoryBonusTotal(character, [attackTarget], base)
    + getWeaponConditionalAttackBonus(character, weapon, ability, attackTarget);

  return {
    value,
    ability,
    weaponBonus: weapon.attackBonus,
    proficiencyBonus,
    effectBonus: value - base,
    heavyAbility: getHeavyWeaponAbility(character, weapon),
  };
}

/**
 * Прибавка к броску атаки от изменений с условием об ударе этим оружием:
 * «+2 к рукопашным атакам фехтовальным оружием». Условие только о доспехе
 * сюда не идёт — его уже засчитал общий счёт цели ({@link getInventoryBonusTotal}).
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @param ability характеристика атаки этим оружием.
 * @param attackTarget цель атаки оружием: рукопашная или дальнобойная.
 * @returns суммарная прибавка; 0 — подходящих изменений нет.
 */
function getWeaponConditionalAttackBonus(
  character: Character,
  weapon: InventoryWeapon,
  ability: AbilityKey,
  attackTarget: InventoryBonusTarget,
): number {
  const armor = getSheetArmorState(character);
  const state: SheetWeaponRollState = { weapon, ability, armor };

  return getEffectCarriers(character).reduce(
    (total, { effects, classLevel }) =>
      effects
        .filter(isSelfAppliedEffect)
        .flatMap((effect) => effect.changes)
        .filter(
          (change) =>
            change.mode === 'add'
            && change.condition !== undefined
            && change.condition !== ''
            && getEffectBonusTarget(change.key)?.kind === attackTarget.kind
            && !matchesArmorCondition(change.condition, armor)
            && matchesWeaponRollCondition(change.condition, state),
        )
        .reduce(
          (carrierTotal, change) =>
            carrierTotal
            + (evaluateEffectFormula(character, change.value, classLevel) ?? 0),
          total,
        ),
    0,
  );
}

/**
 * Характеристика, которой тяжёлому оружию не хватает до броска без помехи.
 * По правилам 2024 требование у свойства своё и от настройки листа не зависит:
 * рукопашному тяжёлому оружию нужна Сила, дальнобойному — Ловкость, и меньше 13
 * любая из них даёт помеху на атаку.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @returns недостающая характеристика; null — помехи нет (оружие не тяжёлое
 *   либо требование выполнено).
 */
function getHeavyWeaponAbility(
  character: Character,
  weapon: InventoryWeapon,
): AbilityKey | null {
  if (!weapon.heavy) {
    return null;
  }

  const ability: AbilityKey = weapon.ranged ? 'dexterity' : 'strength';

  return getEffectiveAbilityScore(character, ability)
    < HEAVY_WEAPON_ABILITY_MINIMUM
    ? ability
    : null;
}

/**
 * Режим броска атаки по правилам: тяжёлое оружие не по руке бьёт с помехой,
 * остальное — обычным броском. Правило живёт в модели, а не в модалке: та
 * только открывается в предложенном режиме, а сменить его игрок волен сам.
 *
 * @param attack разбор бонуса атаки оружием.
 * @returns режим броска, которым открывается модалка атаки.
 */
export function getWeaponAttackRollMode(attack: WeaponAttack): RollMode {
  return attack.heavyAbility ? 'disadvantage' : DEFAULT_ROLL_MODE;
}

/**
 * Источник помехи атаки по правилам оружия: тяжёлое оружие не по руке. Окно
 * атаки показывает его рядом с источниками из эффектов.
 *
 * @param attack разбор бонуса атаки оружием.
 * @returns источник помехи; пустой список — оружие по руке.
 */
export function getWeaponAttackRollModeSources(
  attack: WeaponAttack,
): RollModeSource[] {
  if (!attack.heavyAbility) {
    return [];
  }

  return [
    {
      label: getHeavyWeaponHint(attack.heavyAbility),
      mode: 'disadvantage',
    },
  ];
}

/**
 * Подсказка помехи от свойства «Тяжёлое»: называет характеристику, которой не
 * хватает, — сам значок «Помеха» о причине не говорит.
 *
 * @param ability недостающая характеристика.
 * @returns текст подсказки.
 */
export function getHeavyWeaponHint(ability: AbilityKey): string {
  return `Тяжёлое оружие: атака с помехой, пока характеристика «${ABILITY_LABELS[ability]}» меньше ${HEAVY_WEAPON_ABILITY_MINIMUM}`;
}

/**
 * Характеристика оружия по правилам: дальнобойное бьёт от Ловкости,
 * фехтовальное — от лучшей из Ловкости и базовой характеристики атаки (по
 * правилам игрок выбирает между Силой и Ловкостью), остальное — от базовой
 * характеристики из настроек листа.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @returns характеристика атаки и урона этим оружием по правилам.
 */
export function getWeaponRulesAbility(
  character: Character,
  weapon: InventoryWeapon,
): AbilityKey {
  const baseAbility = getWeaponAttackAbility(character);

  if (weapon.finesse) {
    return getAbilityModifier(character, baseAbility)
      > getAbilityModifier(character, DEXTERITY_WEAPON_ABILITY)
      ? baseAbility
      : DEXTERITY_WEAPON_ABILITY;
  }

  return weapon.ranged ? DEXTERITY_WEAPON_ABILITY : baseAbility;
}

/**
 * Характеристика конкретного оружия: выбранная игроком в окне атаки, а без
 * выбора — по правилам.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @param attackAbility характеристика, выбранная у предмета; null — по правилам.
 * @returns характеристика атаки и урона этим оружием.
 */
function getWeaponAbility(
  character: Character,
  weapon: InventoryWeapon,
  attackAbility: AbilityKey | null,
): AbilityKey {
  return attackAbility ?? getWeaponRulesAbility(character, weapon);
}

/**
 * Прибавка к урону оружия от активных эффектов листа: умений и черт («Дуэлянт»,
 * «Ярость»), надетого снаряжения и своих эффектов игрока.
 *
 * Берутся изменения режима «добавить» с числом или формулой листа — без
 * условия либо с условием, которое лист проверяет сам: характеристика удара,
 * доспех носителя, свойство, категория и дальность оружия
 * ({@link matchesWeaponRollCondition}). Кость («1к6») и условие о броске или
 * цели остаются броску за виртуальным столом: посчитать их листу нечем.
 *
 * Считается по самим эффектам, а не по снимку бонусов записи: так прибавку
 * получают и листы, где черта взята раньше, чем лист научился её читать.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @param ability характеристика атаки этим оружием.
 * @returns суммарная прибавка; 0 — подходящих эффектов нет.
 */
function getWeaponDamageEffectBonus(
  character: Character,
  weapon: InventoryWeapon,
  ability: AbilityKey,
): number {
  const damageKeys = getWeaponDamageChangeKeys(weapon.ranged);

  const state: SheetWeaponRollState = {
    weapon,
    ability,
    armor: getSheetArmorState(character),
  };

  return getEffectCarriers(character).reduce(
    (total, { effects, classLevel }) =>
      effects
        .filter(isSelfAppliedEffect)
        .flatMap((effect) => effect.changes)
        .filter(
          (change) =>
            change.mode === 'add'
            && damageKeys.includes(change.key)
            && (!change.condition
              || matchesWeaponRollCondition(change.condition, state)),
        )
        .reduce(
          (carrierTotal, change) =>
            carrierTotal
            + (evaluateEffectFormula(character, change.value, classLevel) ?? 0),
          total,
        ),
    0,
  );
}

/**
 * Величина прибавки «по применению» числом: сумма частей урона эффекта.
 *
 * Прибавкой к удару оружием считается эффект, у которого каждая часть урона
 * идёт типом оружия и считается листом числом («бонус мастерства»). Кость, свой
 * тип урона и лечение дают null: это отдельный бросок, а не слагаемое удара.
 *
 * @param character персонаж.
 * @param effect активный эффект записи.
 * @param classLevel уровень в классе записи-носителя — значение `@classLevel`.
 * @returns прибавка к урону; null — эффект не прибавка к удару оружием.
 */
function getWeaponDamageRiderBonus(
  character: Character,
  effect: ActiveEffect,
  classLevel: number,
): number | null {
  const damageParts = effect.damageParts ?? [];

  if (!damageParts.length) {
    return null;
  }

  let total = 0;

  for (const damagePart of damageParts) {
    const formula = damagePart.formula.trim();

    const value = formula.endsWith(WEAPON_DAMAGE_TYPE_TOKEN)
      ? evaluateEffectFormula(
          character,
          formula.slice(0, -WEAPON_DAMAGE_TYPE_TOKEN.length),
          classLevel,
        )
      : null;

    if (value === null) {
      return null;
    }

    total += value;
  }

  return total;
}

/**
 * Прибавки к урону оружия «по применению»: эффекты умений и черт, которые
 * за виртуальным столом накладывают на цель после попадания («Мастерство
 * тяжёлого оружия» — урон, равный бонусу мастерства). Цели у листа нет, поэтому
 * такая прибавка предлагается галочкой в окне броска урона.
 *
 * Эффект берётся и выключенным: «по применению» он выключен всегда — включает
 * его само применение.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @returns прибавки, подходящие этому оружию; пустой список — их нет.
 */
export function getWeaponDamageRiders(
  character: Character,
  weapon: InventoryWeapon,
): WeaponDamageRider[] {
  return getEffectCarriers(character).flatMap(({ effects, classLevel }) =>
    effects
      .filter(
        (effect) =>
          effect.activation?.mode === EFFECT_ACTIVATION_MODE.use
          && effect.effectTarget === 'target'
          && (weapon.heavy
            || !HEAVY_WEAPON_RIDER_EFFECT_IDS.includes(effect.id)),
      )
      .map((effect) => ({
        id: effect.id,
        name: effect.name,
        description: effect.description,
        bonus: getWeaponDamageRiderBonus(character, effect, classLevel) ?? 0,
      }))
      .filter((rider) => rider.bonus > 0),
  );
}

/**
 * Бросок урона оружием: кости из справочника, собственный бонус оружия,
 * прибавки активных эффектов и модификатор той же характеристики, что и у
 * атаки. Универсальное оружие, взятое
 * двумя руками, катит свой второй бросок — кость у него больше. Использует
 * ASCII-минус — формула уходит в парсер дайс-роллера.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @param twoHanded оружие взято двумя руками (свойство «Универсальное»).
 * @param attackAbility характеристика, выбранная у предмета; null — по правилам.
 * @returns разбор броска урона или null, если справочник не дал костей урона.
 */
export function getWeaponDamage(
  character: Character,
  weapon: InventoryWeapon,
  twoHanded: boolean,
  attackAbility: AbilityKey | null,
): WeaponDamage | null {
  // Хват двумя руками без второго броска ничего не меняет: оружие катит свой
  // обычный урон.
  const damage = (twoHanded ? weapon.versatileDamage : null) ?? weapon.damage;

  if (!damage) {
    return null;
  }

  const ability = getWeaponAbility(character, weapon, attackAbility);

  const diceNotation = `${damage.diceCount}${DICE_NOTATION_LETTER}${damage.diceFaces}`;

  // Дополнительный урон катится вместе с основным одной формулой: у него свой
  // тип, но отдельного броска правила не требуют.
  const extraDamage = weapon.extraDamage;

  const extraNotation =
    extraDamage && extraDamage.diceCount > 0
      ? `${extraDamage.diceCount}${DICE_NOTATION_LETTER}${extraDamage.diceFaces}`
      : '';

  const diceFormula = extraNotation
    ? `${diceNotation}+${extraNotation}`
    : diceNotation;

  const effectBonus = getWeaponDamageEffectBonus(character, weapon, ability);

  const totalBonus =
    damage.bonus + effectBonus + getAbilityModifier(character, ability);

  const sign = totalBonus < 0 ? '-' : '+';

  return {
    formula:
      totalBonus === 0
        ? diceFormula
        : `${diceFormula}${sign}${Math.abs(totalBonus)}`,
    diceNotation,
    weaponBonus: damage.bonus,
    effectBonus,
    ability,
    typeLabel: DAMAGE_TYPE_LABELS[damage.type] ?? '',
    extraNotation,
    extraTypeLabel: extraDamage
      ? (DAMAGE_TYPE_LABELS[extraDamage.type] ?? '')
      : '',
  };
}

/**
 * Исходные данные броска урона оружием для модалки настройки: кости, бонус
 * оружия и характеристика идут в неё по отдельности, чтобы игрок мог поменять
 * кость, подменить характеристику и докинуть бонус мастера.
 *
 * @param character персонаж.
 * @param weapon параметры оружия.
 * @param twoHanded оружие взято двумя руками (свойство «Универсальное»).
 * @param attackAbility характеристика, выбранная у предмета; null — по правилам.
 * @returns данные броска или null, если справочник не дал костей урона.
 */
export function getWeaponDamageSource(
  character: Character,
  weapon: InventoryWeapon,
  twoHanded: boolean,
  attackAbility: AbilityKey | null,
): DamageRollSource | null {
  const damage = getWeaponDamage(character, weapon, twoHanded, attackAbility);

  if (!damage) {
    return null;
  }

  // Дополнительный урон уходит в модалку своей группой костей (её нотация
  // разбирается в отдельную строку): игрок видит обе кости и может поправить
  // любую. Тип у него свой, поэтому в подписи типы перечисляются через плюс.
  const typeLabel = damage.extraTypeLabel
    ? [damage.typeLabel, damage.extraTypeLabel].filter(Boolean).join(' + ')
    : damage.typeLabel;

  return {
    diceNotation: damage.extraNotation
      ? `${damage.diceNotation}+${damage.extraNotation}`
      : damage.diceNotation,
    flatBonus: damage.weaponBonus,
    effectBonus: damage.effectBonus,
    riders: getWeaponDamageRiders(character, weapon),
    ability: damage.ability,
    // Модификатор характеристики входит в урон оружия ровно один раз.
    abilityModifierCount: 1,
    typeLabel,
  };
}

/** Слагаемое нотации урона: кости («2к6») либо плоское число («3»). */
const DAMAGE_NOTATION_TERM_PATTERN = new RegExp(
  `([+-]?)(\\d+)(?:${DICE_NOTATION_LETTER}(\\d+))?`,
  'g',
);

/**
 * Разбор нотации урона на группы костей и плоский остаток: формула справочника
 * бывает составной («1к4+1», «2к6+1к8»), а модалка правит кости и бонус по
 * отдельности.
 *
 * @param notation нотация урона в записи дайс-роллера.
 * @returns группы костей в порядке записи и суммарный плоский бонус.
 */
export function parseDamageNotation(notation: string): {
  dice: DamageDiceGroup[];
  flatBonus: number;
} {
  const dice: DamageDiceGroup[] = [];

  let flatBonus = 0;

  for (const term of notation.matchAll(DAMAGE_NOTATION_TERM_PATTERN)) {
    const [, sign, amount, faces] = term;

    const value = Number(amount);
    const signedValue = sign === '-' ? -value : value;

    if (!faces) {
      flatBonus += signedValue;

      continue;
    }

    // Отрицательных костей в бросках урона не бывает: знак минуса перед костью
    // трактуем как обычную кость — иначе формула стала бы неразбираемой.
    dice.push({ count: value, faces: Number(faces) });
  }

  return { dice, flatBonus };
}

/**
 * Нотация урона из групп костей и суммарного бонуса. Использует ASCII-минус —
 * формула уходит в парсер дайс-роллера.
 *
 * @param dice группы костей урона.
 * @param bonus суммарный плоский бонус.
 * @returns формула для дайс-роллера («1к8+1к6+3»); '' — костей и бонуса нет.
 */
export function getDamageFormula(
  dice: DamageDiceGroup[],
  bonus: number,
): string {
  const dicePart = dice
    .map((group) => `${group.count}${DICE_NOTATION_LETTER}${group.faces}`)
    .join('+');

  if (bonus === 0) {
    return dicePart;
  }

  const sign = bonus < 0 ? '-' : '+';
  const bonusPart = `${sign}${Math.abs(bonus)}`;

  return dicePart ? `${dicePart}${bonusPart}` : String(bonus);
}

/**
 * Нотация костей броска проверки: режим задаёт их количество и отбор лучшей
 * либо худшей. Номинал приходит извне — бросают не только к20.
 *
 * @param mode режим броска.
 * @param faces номинал кости (20 — к20).
 * @returns нотация костей для дайс-роллера («2к20вл1»).
 */
export function getRollDiceNotation(mode: RollMode, faces: number): string {
  return `${ROLL_MODE_DICE_COUNT[mode]}${DICE_NOTATION_LETTER}${faces}${ROLL_MODE_DICE_SUFFIX[mode]}`;
}

/**
 * Формула броска проверки для дайс-роллера с учётом режима, модификатора и
 * дополнительного бонуса. Использует ASCII-минус: формула передаётся в парсер.
 *
 * @param modifier модификатор проверки.
 * @param mode режим броска.
 * @param bonus дополнительный бонус.
 * @param faces номинал кости; по умолчанию к20.
 * @returns формула в нотации дайс-роллера (например, «2к20вл1+4»).
 */
export function getCheckFormula(
  modifier: number,
  mode: RollMode,
  bonus: number,
  faces: number = DEFAULT_ROLL_DICE_FACES,
): string {
  const dicePart = getRollDiceNotation(mode, faces);
  const totalModifier = modifier + bonus;

  if (totalModifier === 0) {
    return dicePart;
  }

  const sign = totalModifier < 0 ? '-' : '+';

  return `${dicePart}${sign}${Math.abs(totalModifier)}`;
}

/**
 * Модификатор броска с подменой характеристики: из готового модификатора
 * вычитается вклад базовой характеристики и прибавляется вклад выбранной.
 * Остальные слагаемые (мастерство, владение) остаются на месте.
 *
 * @param character персонаж.
 * @param modifier модификатор броска по правилам.
 * @param baseAbility характеристика, от которой бросок считается по правилам.
 * @param ability характеристика, выбранная игроком.
 * @returns модификатор броска от выбранной характеристики.
 */
export function getSwappedRollModifier(
  character: Character,
  modifier: number,
  baseAbility: AbilityKey,
  ability: AbilityKey,
): number {
  return (
    modifier
    - getAbilityModifier(character, baseAbility)
    + getAbilityModifier(character, ability)
  );
}

/**
 * Строки зрения для подсказки: обычное зрение всегда (ноль у него — «без
 * ограничений», а не отсутствие), остальные чувства — только при ненулевой
 * дистанции.
 *
 * @param vision зрение персонажа.
 * @returns строки для подсказки у глазка на аватаре.
 */
export function getVisionRows(vision: CharacterVision): VisionRow[] {
  const unitLabel = SPEED_UNIT_SHORT_LABELS[vision.unit];

  return VISION_ORDER.map((key) => {
    if (vision[key] > 0) {
      return {
        key,
        label: VISION_LABELS[key],
        formattedValue: `${vision[key]} ${unitLabel}`,
      };
    }

    return {
      key,
      label: VISION_LABELS[key],
      formattedValue: key === 'normal' ? VISION_UNLIMITED_LABEL : null,
    };
  }).filter((row) => row.formattedValue !== null);
}

/**
 * Суммарное количество костей хитов (классовых и дополнительных).
 *
 * @param hitDice кости хитов из классов.
 * @param extraHitDice дополнительные кости хитов.
 * @returns оставшееся и максимальное количество костей.
 */
export function getHitDiceTotals(
  hitDice: CharacterHitDie[],
  extraHitDice: CharacterExtraHitDie[],
): { current: number; max: number } {
  const allDice = [...hitDice, ...extraHitDice];

  return {
    current: allDice.reduce((total, hitDie) => total + hitDie.current, 0),
    max: allDice.reduce((total, hitDie) => total + hitDie.max, 0),
  };
}

/**
 * Подпись номинала кости хитов в русской нотации.
 *
 * @param die номинал кости.
 * @returns подпись вида «к8».
 */
export function getHitDieLabel(die: number): string {
  return `${DICE_NOTATION_LETTER}${die}`;
}

/**
 * Нотация броска одной кости хитов для дайс-роллера.
 *
 * @param die номинал кости.
 * @returns формула вида «1к8».
 */
export function getHitDieFormula(die: number): string {
  return `${HIT_DICE_ROLL_COUNT}${getHitDieLabel(die)}`;
}

/**
 * Кости хитов, сгруппированные по номиналу: классовые и дополнительные
 * складываются, потому что на отдыхе тратятся одинаково. Номиналы без костей в
 * список не входят.
 *
 * @param hitDice кости хитов из классов.
 * @param extraHitDice дополнительные кости хитов.
 * @returns пулы костей по возрастанию номинала.
 */
export function getHitDicePools(
  hitDice: CharacterHitDie[],
  extraHitDice: CharacterExtraHitDie[],
): HitDicePool[] {
  const totalsByDie = new Map<number, { current: number; max: number }>();

  for (const hitDie of [...hitDice, ...extraHitDice]) {
    const pool = totalsByDie.get(hitDie.die) ?? { current: 0, max: 0 };
    const max = Math.max(0, hitDie.max);

    totalsByDie.set(hitDie.die, {
      // Схема документа значения костей не обрезает, поэтому импортированный
      // вручную лист может принести остаток больше максимума или отрицательный —
      // выбор костей на отдыхе такие значения не должны ломать.
      current: pool.current + clamp(hitDie.current, 0, max),
      max: pool.max + max,
    });
  }

  return [...totalsByDie.entries()]
    .filter(([, pool]) => pool.max > 0)
    .map(([die, pool]) => ({
      die,
      label: getHitDieLabel(die),
      current: pool.current,
      max: pool.max,
    }))
    .sort((left, right) => left.die - right.die);
}

/**
 * Изменение остатка костей хитов по номиналам: положительное количество кости
 * возвращает (продолжительный отдых), отрицательное — тратит (короткий).
 * Сперва затрагиваются классовые кости номинала, затем дополнительные; остаток
 * каждой кости не выходит за границы `[0, max]`, поэтому лишнее просто не
 * применится.
 *
 * @param hitDice кости хитов из классов.
 * @param extraHitDice дополнительные кости хитов.
 * @param amounts изменение количества костей по номиналам.
 * @returns новые списки костей хитов.
 */
export function adjustHitDice(
  hitDice: CharacterHitDie[],
  extraHitDice: CharacterExtraHitDie[],
  amounts: HitDiceAmount[],
): { hitDice: CharacterHitDie[]; extraHitDice: CharacterExtraHitDie[] } {
  // Неприменённый остаток по номиналу: тает по мере обхода костей, поэтому одно
  // и то же изменение не применится к номиналу дважды.
  const pending = new Map(
    amounts.map((pool) => [pool.die, Math.trunc(pool.count)]),
  );

  const adjust = <Die extends CharacterHitDie>(hitDie: Die): Die => {
    const left = pending.get(hitDie.die) ?? 0;

    if (left === 0) {
      return hitDie;
    }

    // Отсчёт ведётся от остатка в допустимых границах: импортированный вручную
    // лист мог принести значение вне `[0, max]`, и без этого правка такой кости
    // засчиталась бы как часть изменения, раздув его для следующих костей.
    const sane = clamp(hitDie.current, 0, hitDie.max);
    const current = clamp(sane + left, 0, hitDie.max);

    if (current === hitDie.current) {
      return hitDie;
    }

    pending.set(hitDie.die, left - (current - sane));

    return { ...hitDie, current };
  };

  return {
    hitDice: hitDice.map((hitDie) => adjust(hitDie)),
    extraHitDice: extraHitDice.map((hitDie) => adjust(hitDie)),
  };
}

/**
 * Полный возврат костей хитов: остаток каждой кости поднимается до максимума —
 * так продолжительный отдых работает в редакции 2024 года. Импортированный
 * вручную лист мог принести отрицательный максимум, поэтому остаток не
 * опускается ниже нуля.
 *
 * @param hitDice кости хитов из классов.
 * @param extraHitDice дополнительные кости хитов.
 * @returns новые списки костей хитов.
 */
export function restoreHitDice(
  hitDice: CharacterHitDie[],
  extraHitDice: CharacterExtraHitDie[],
): { hitDice: CharacterHitDie[]; extraHitDice: CharacterExtraHitDie[] } {
  const restore = <Die extends CharacterHitDie>(hitDie: Die): Die => ({
    ...hitDie,
    current: Math.max(0, hitDie.max),
  });

  return {
    hitDice: hitDice.map((hitDie) => restore(hitDie)),
    extraHitDice: extraHitDice.map((hitDie) => restore(hitDie)),
  };
}

/**
 * Выбранные на отдыхе кости, обрезанные пределами номиналов: выбор живёт в
 * модалке, а пределы (остаток костей или нехватка до максимума) меняются после
 * каждого применения. Номиналы без выбора в результат не входят.
 *
 * @param pools пулы костей хитов с пределом выбора.
 * @param counts выбранное количество костей по номиналам.
 * @returns количество костей по номиналам.
 */
export function getSelectedHitDice(
  pools: HitDiceSelectPool[],
  counts: Record<number, number>,
): HitDiceAmount[] {
  return pools
    .map((pool) => ({
      die: pool.die,
      count: clamp(counts[pool.die] ?? 0, 0, pool.limit),
    }))
    .filter((pool) => pool.count > 0);
}

/**
 * Какие кости хитов возвращает продолжительный отдых: по правилам D&D 2024 —
 * все потраченные, без деления пополам и без выбора номиналов. Номиналы без
 * траты в список не входят.
 *
 * @param pools пулы костей хитов по номиналам.
 * @returns количество костей к возврату по номиналам.
 */
export function getLongRestHitDiceRecovery(
  pools: HitDicePool[],
): HitDiceAmount[] {
  return pools
    .map((pool) => ({ die: pool.die, count: pool.max - pool.current }))
    .filter((pool) => pool.count > 0);
}

/**
 * Что вернёт продолжительный отдых, кроме хитов и костей: ячейки заклинаний,
 * счётчики умений с восстановлением на продолжительном отдыхе и заряды
 * предметов.
 *
 * @param character персонаж.
 * @returns подписи восстанавливаемого; пустой список — восстанавливать нечего.
 */
export function getLongRestRecoveryLabels(character: Character): string[] {
  const labels = [
    ...getResourceRecoveryLabels(
      getVisibleClassResources(character, character.classResources),
      'long-rest',
    ),
    ...getInventoryChargesRecoveryLabels(character.inventory, 'long-rest'),
  ];

  return getSpellSlotRows(character).length > 0
    ? [ALL_SPELL_SLOTS_LABEL, ...labels]
    : labels;
}

/**
 * Хиты, восстановленные одной костью хитов: выпавшее значение плюс модификатор
 * Телосложения, но не меньше нуля (правило D&D 2024).
 *
 * @param rolled выпавшее на кости значение.
 * @param modifier модификатор Телосложения.
 * @returns восстановленные хиты за кость.
 */
export function getHitDieRestore(rolled: number, modifier: number): number {
  return Math.max(0, rolled + modifier);
}

/**
 * Среднее значение кости хитов по правилам D&D 2024: половина номинала плюс
 * один (среднее броска, округлённое вверх).
 *
 * @param die номинал кости хитов.
 * @returns среднее значение кости.
 */
export function getHitDieAverage(die: number): number {
  return Math.floor(die / 2) + 1;
}

/**
 * Прирост максимума хитов за один уровень: значение кости плюс модификатор
 * Телосложения, но не меньше одного хита (правило D&D 2024).
 *
 * @param dieValue значение кости (среднее, максимум или бросок).
 * @param modifier модификатор Телосложения.
 * @returns прирост максимума хитов.
 */
export function getLevelHitPointsGain(
  dieValue: number,
  modifier: number,
): number {
  return Math.max(HIT_POINTS_LEVEL_GAIN_MIN, dieValue + modifier);
}

/**
 * Раскладка максимума хитов класса по уровням: первый уровень даёт максимум
 * кости, каждый следующий — её среднее значение; модификатор Телосложения
 * прибавляется на каждом уровне (правило D&D 2024).
 *
 * @param classUrl URL класса, которому принадлежит прирост.
 * @param die номинал кости хитов класса.
 * @param level уровень персонажа В ЭТОМ классе.
 * @param modifier модификатор Телосложения.
 * @param isFirstClass класс взят первым (максимум кости на первом уровне даёт
 *   только он; второй класс мультикласса получает среднее и на своём первом
 *   уровне — правило D&D 2024).
 * @returns прирост максимума хитов по уровням.
 */
export function getClassLevelHitPoints(
  classUrl: string,
  die: number,
  level: number,
  modifier: number,
  isFirstClass = true,
): CharacterLevelHitPoints[] {
  const levels = Math.max(0, Math.trunc(level));

  return Array.from({ length: levels }, (_, index) => ({
    level: index + 1,
    classUrl,
    amount:
      index === 0 && isFirstClass
        ? getLevelHitPointsGain(die, modifier)
        : getLevelHitPointsGain(getHitDieAverage(die), modifier),
  }));
}

/**
 * Максимум хитов класса на уровне — сумма раскладки по уровням.
 *
 * @param die номинал кости хитов класса.
 * @param level уровень персонажа.
 * @param modifier модификатор Телосложения.
 * @returns максимум хитов на уровне.
 */
export function getClassMaxHitPoints(
  die: number,
  level: number,
  modifier: number,
): number {
  return getTotalLevelHitPoints(
    getClassLevelHitPoints('', die, level, modifier),
  );
}

/**
 * Сумма прироста максимума хитов по записям уровней.
 *
 * @param gains записи прироста максимума хитов.
 * @returns суммарный прирост максимума хитов.
 */
function getTotalLevelHitPoints(gains: CharacterLevelHitPoints[]): number {
  return gains.reduce((total, gain) => total + gain.amount, 0);
}

/**
 * Учёт хитов за взятые уровни: прирост дописывается записями, максимум и
 * текущие хиты растут на его сумму. Номер уровня в записи — общий уровень
 * персонажа после взятия, класс — чей это уровень.
 *
 * Потолка у текущих хитов здесь нет: итоговый максимум выше записанного на
 * прибавки, и знает его только лист целиком — обрезает
 * {@link withSettledCurrentHitPoints}.
 *
 * @param health здоровье персонажа.
 * @param previousLevel общий уровень до повышения.
 * @param gains прирост максимума хитов за каждый взятый уровень по порядку.
 * @returns новое здоровье персонажа.
 */
export function applyLevelHitPoints(
  health: CharacterHealth,
  previousLevel: number,
  gains: LevelUpHitPointsGain[],
): CharacterHealth {
  const addedGains = gains.map((gain, index) => ({
    level: previousLevel + index + 1,
    classUrl: gain.classUrl,
    amount: Math.max(0, Math.trunc(gain.amount)),
  }));

  const levelGains = [...health.levelGains, ...addedGains];

  const total = getTotalLevelHitPoints(addedGains);

  return {
    ...health,
    max: health.max + total,
    current: Math.max(0, health.current + total),
    levelGains,
  };
}

/**
 * Записи прироста, которые заберёт снижение уровней классов: у каждого класса
 * снимаются последние по счёту записи — ровно столько, на сколько падает его
 * уровень. Номер уровня в записи — общий уровень персонажа, поэтому у
 * мультикласса отбор идёт по классу и порядку, а не по номеру.
 *
 * @param levelGains записи прироста максимума хитов.
 * @param removedByClass сколько уровней снимается у каждого класса.
 * @returns снимаемые записи прироста.
 */
function getRemovedLevelGains(
  levelGains: CharacterLevelHitPoints[],
  removedByClass: Record<string, number>,
): Set<CharacterLevelHitPoints> {
  const removed = new Set<CharacterLevelHitPoints>();

  for (const [classUrl, count] of Object.entries(removedByClass)) {
    if (count <= 0) {
      continue;
    }

    const classGains = levelGains.filter((gain) => gain.classUrl === classUrl);

    for (const gain of classGains.slice(-count)) {
      removed.add(gain);
    }
  }

  return removed;
}

/**
 * Сколько максимума хитов вернёт снижение уровней классов.
 *
 * @param health здоровье персонажа.
 * @param removedByClass сколько уровней снимается у каждого класса.
 * @returns прирост, записанный за снимаемые уровни.
 */
export function getLevelHitPointsLoss(
  health: CharacterHealth,
  removedByClass: Record<string, number>,
): number {
  return getTotalLevelHitPoints([
    ...getRemovedLevelGains(health.levelGains, removedByClass),
  ]);
}

/**
 * Снятие хитов за снимаемые уровни классов: максимум уменьшается на записанный
 * за них прирост, записи удаляются. Уровни без записи максимум не двигают.
 *
 * Текущие хиты здесь не трогаются: обрезать их нужно итоговым максимумом, а не
 * записанным, — это делает {@link withSettledCurrentHitPoints}.
 *
 * @param health здоровье персонажа.
 * @param removedByClass сколько уровней снимается у каждого класса.
 * @returns новое здоровье персонажа.
 */
export function removeLevelHitPoints(
  health: CharacterHealth,
  removedByClass: Record<string, number>,
): CharacterHealth {
  const removed = getRemovedLevelGains(health.levelGains, removedByClass);

  if (!removed.size) {
    return health;
  }

  const levelGains = health.levelGains.filter((gain) => !removed.has(gain));

  const loss = getTotalLevelHitPoints([...removed]);

  return {
    ...health,
    max: Math.max(0, health.max - loss),
    levelGains,
  };
}

/**
 * Смещение количества классовых костей хитов при смене уровня: изменение
 * применяется к кости номинала класса — новые кости приходят непотраченными, а
 * снижение уровня забирает сперва непотраченные. Кости других номиналов
 * (например, добавленные вручную) не трогаются; если кости класса в списке нет,
 * положительное изменение её создаёт.
 *
 * @param hitDice кости хитов из классов.
 * @param die номинал кости хитов класса.
 * @param delta изменение количества костей (разница уровней).
 * @returns новый список костей хитов.
 */
export function shiftClassHitDice(
  hitDice: CharacterHitDie[],
  die: number,
  delta: number,
): CharacterHitDie[] {
  const hasClassDie = hitDice.some((hitDie) => hitDie.die === die);

  if (!hasClassDie) {
    return delta > 0
      ? [...hitDice, { die, current: delta, max: delta }]
      : hitDice;
  }

  return hitDice.map((hitDie) => {
    if (hitDie.die !== die) {
      return hitDie;
    }

    const max = Math.max(0, hitDie.max + delta);

    return { ...hitDie, max, current: clamp(hitDie.current + delta, 0, max) };
  });
}

/**
 * Пересчёт здоровья при смене значения Телосложения: его модификатор входит в
 * максимум хитов на каждом уровне, поэтому изменение модификатора двигает
 * максимум и текущие хиты на разницу, умноженную на уровень. Незаполненное
 * здоровье (нулевой максимум) не трогается — прибавлять не к чему.
 *
 * Потолок текущих хитов ставит {@link withSettledCurrentHitPoints}: итоговый
 * максимум выше записанного на прибавки, и здесь он неизвестен.
 *
 * @param health здоровье персонажа.
 * @param level уровень персонажа.
 * @param previousScore прежнее значение Телосложения.
 * @param nextScore новое значение Телосложения.
 * @returns новое здоровье персонажа.
 */
export function adjustHealthForConstitution(
  health: CharacterHealth,
  level: number,
  previousScore: number,
  nextScore: number,
): CharacterHealth {
  const modifierDelta = getModifier(nextScore) - getModifier(previousScore);

  const delta = modifierDelta * level;

  if (delta === 0 || health.max <= 0) {
    return health;
  }

  return {
    ...health,
    max: Math.max(HIT_POINTS_LEVEL_GAIN_MIN, health.max + delta),
    current: Math.max(0, health.current + delta),
    // Модификатор входит в прирост каждого уровня, поэтому записи двигаются
    // вместе с максимумом: иначе снижение уровня вернуло бы устаревшую сумму.
    levelGains: health.levelGains.map((gain) => ({
      ...gain,
      amount: Math.max(HIT_POINTS_LEVEL_GAIN_MIN, gain.amount + modifierDelta),
    })),
  };
}

/** Цель бонуса «максимум хитов» — общая у эффектов и своих бонусов предметов. */
const MAX_HIT_POINTS_BONUS_TARGETS: InventoryBonusTarget[] = [
  { kind: 'hit-points-max' },
];

/**
 * Прибавка к максимуму хитов от итогового Телосложения.
 *
 * Записанный максимум посчитан по записанному значению Телосложения (его и
 * двигает {@link adjustHealthForConstitution}), а всё, что поднимает
 * характеристику сверху — эффект повышения, умение, надетый предмет, свой
 * бонус, — входит в максимум на каждом уровне и снимается вместе с собой.
 *
 * @param character персонаж.
 * @returns прибавка к максимуму хитов; 0 — итоговое Телосложение равно записанному.
 */
export function getConstitutionHitPointsBonus(character: Character): number {
  const modifierDelta =
    getModifier(getEffectiveAbilityScore(character, 'constitution'))
    - getModifier(character.abilities.constitution);

  return modifierDelta * character.level;
}

/**
 * Максимум хитов с прибавками: записанный максимум, поправка на итоговое
 * Телосложение и адресные бонусы к самому максимуму (амулет здоровья, эффект с
 * изменением `hitPoints.max`).
 *
 * Незаполненное здоровье (нулевой максимум) не трогается — прибавлять не к чему,
 * как и в {@link adjustHealthForConstitution}.
 *
 * @param character персонаж.
 * @returns итоговый максимум хитов.
 */
export function getMaxHitPoints(character: Character): number {
  const recorded = character.health.max;

  if (recorded <= 0) {
    return recorded;
  }

  return Math.max(
    0,
    getInventoryBonusTotal(
      character,
      MAX_HIT_POINTS_BONUS_TARGETS,
      recorded + getConstitutionHitPointsBonus(character),
    ),
  );
}

/**
 * Разбор максимума хитов на слагаемые: записанный максимум, поправка на
 * Телосложение и каждый предмет или умение поимённо.
 *
 * @param character персонаж.
 * @returns слагаемые максимума хитов в порядке подсчёта.
 */
export function getMaxHitPointsBreakdown(
  character: Character,
): BonusBreakdownPart[] {
  const constitutionBonus = getConstitutionHitPointsBonus(character);

  return [
    {
      id: 'recorded',
      label: MAX_HIT_POINTS_LABELS.breakdownRecorded,
      formattedValue: String(character.health.max),
    },
    ...(constitutionBonus === 0
      ? []
      : [
          {
            id: 'constitution',
            label: MAX_HIT_POINTS_LABELS.breakdownConstitution,
            formattedValue: getFormattedBonus(constitutionBonus),
          },
        ]),
    ...getInventoryBonusSources(
      character,
      MAX_HIT_POINTS_BONUS_TARGETS,
      character.health.max + constitutionBonus,
    ).map((source) => ({
      id: source.id,
      label: source.name,
      formattedValue: getFormattedBonus(source.value),
    })),
  ];
}

/**
 * Подсказка к максимуму хитов: без разбора не понять, почему на панели одно
 * число, а в настройке здоровья другое. Максимум без прибавок объяснять
 * нечего — у него `null`.
 *
 * @param character персонаж.
 * @returns разбор максимума строкой или null.
 */
export function getMaxHitPointsHint(character: Character): string | null {
  if (getMaxHitPoints(character) === character.health.max) {
    return null;
  }

  return getMaxHitPointsBreakdown(character)
    .map((part) => `${part.label} ${part.formattedValue}`)
    .join(' · ');
}

/**
 * Прибавка к записанному максимуму хитов: всё, что итоговый максимум набирает
 * сверх него, — поправка на итоговое Телосложение и адресные бонусы.
 *
 * @param character персонаж.
 * @returns разница между итоговым и записанным максимумом хитов.
 */
function getMaxHitPointsBonus(character: Character): number {
  return getMaxHitPoints(character) - character.health.max;
}

/**
 * Держит хиты в пределах: не ниже нуля и не выше максимума, если он известен.
 *
 * @param value новые хиты.
 * @param max максимум хитов; `0` — неизвестен.
 * @returns хиты в допустимых пределах.
 */
export function clampHitPoints(value: number, max: number): number {
  return max > HIT_POINTS_MIN
    ? clamp(value, HIT_POINTS_MIN, max)
    : Math.max(HIT_POINTS_MIN, value);
}

/**
 * Разбор ввода калькулятора хитов: `20` — точное значение текущих хитов,
 * `-7` — урон, `+3` — лечение. Слагаемые складываются: `5+5` — точные
 * хиты 10 (так получается, если дописать `+5` к текущему значению в поле),
 * `-28-32` — урон 60. Пробелы не мешают.
 *
 * @param input текст из поля калькулятора.
 * @returns число и сдвиг хитов или `null`, если ввод не подходит.
 */
export function parseHitPointsExpression(
  input: string,
): HitPointsExpression | null {
  const trimmed = input.trim();
  const match = HIT_POINT_INPUT_PATTERN.exec(trimmed);

  if (!match) {
    return null;
  }

  const total = sumBy(
    Array.from(trimmed.matchAll(HIT_POINT_INPUT_TERM_PATTERN)),
    ([, sign, digits]) => (sign === '-' ? -Number(digits) : Number(digits)),
  );

  if (!match[1]) {
    return { amount: total, delta: null };
  }

  return { amount: Math.abs(total), delta: total };
}

/**
 * Сдвиг хитов с учётом временных (PHB 2024): урон сначала снимает временные
 * хиты, остаток — текущие (не ниже нуля); лечение восстанавливает только
 * текущие (не выше максимума), временные хиты не лечатся. Общая математика
 * листа персонажа и трекера инициативы.
 *
 * @param state текущие и временные хиты.
 * @param delta сдвиг хитов (отрицательный — урон, положительный — лечение).
 * @param max максимум хитов; `0` — неизвестен.
 * @returns хиты после урона или лечения.
 */
export function applyHitPointsDelta<
  State extends Pick<CharacterHealth, 'current' | 'temporary'>,
>(state: State, delta: number, max: number): State {
  if (delta >= 0) {
    return { ...state, current: clampHitPoints(state.current + delta, max) };
  }

  const damage = -delta;
  const absorbed = Math.min(state.temporary, damage);

  return {
    ...state,
    current: clampHitPoints(state.current - (damage - absorbed), max),
    temporary: state.temporary - absorbed,
  };
}

/**
 * Хиты после лечения заклинанием (PHB 2024). Лечение поднимает текущие хиты,
 * но не выше максимума. Временные хиты не складываются: из новых и уже
 * имеющихся остаётся большее — правила дают выбор, и лист берёт выгодный.
 *
 * @param state текущие и временные хиты.
 * @param healKind вид лечения.
 * @param amount выпавшее число (дробь отбрасывается, отрицательное — ноль).
 * @param max максимум хитов; `0` — неизвестен.
 * @returns хиты после лечения, приведённое число и то, остались ли прежние
 * временные хиты.
 */
export function applySpellHealing<
  State extends Pick<CharacterHealth, 'current' | 'temporary'>,
>(
  state: State,
  healKind: EffectHealKind,
  amount: number,
  max: number,
): SpellHealingOutcome<State> {
  const healed = Math.max(0, Math.trunc(amount));

  if (healKind === 'temp') {
    return {
      health: { ...state, temporary: Math.max(state.temporary, healed) },
      amount: healed,
      isTemporaryKept: healed <= state.temporary,
    };
  }

  return {
    health: applyHitPointsDelta(state, healed, max),
    amount: healed,
    isTemporaryKept: false,
  };
}

/**
 * Доведение текущих хитов до итогового максимума после изменения листа.
 *
 * Записанный максимум двигают сами операции (уровень, черта, правка
 * Телосложения), и текущие хиты идут за ним там же. Но итоговый максимум выше
 * записанного на прибавки, а они меняются вместе с листом: повышение
 * характеристик поднимает Телосложение эффектом, новый уровень добавляет
 * прибавке ещё один хит. Здесь текущие хиты сдвигаются на изменение этой
 * прибавки и обрезаются итоговым максимумом — иначе здоровый персонаж терял бы
 * хиты на каждом повышении уровня.
 *
 * Незаполненное здоровье (нулевой максимум) не трогается — как и в
 * {@link getMaxHitPoints}.
 *
 * @param next лист после изменения.
 * @param previous лист до изменения.
 * @returns лист с текущими хитами в пределах итогового максимума.
 */
export function withSettledCurrentHitPoints(
  next: Character,
  previous: Character,
): Character {
  if (next.health.max <= 0) {
    return next;
  }

  const bonusDelta =
    getMaxHitPointsBonus(next) - getMaxHitPointsBonus(previous);

  const current = clamp(
    next.health.current + bonusDelta,
    0,
    getMaxHitPoints(next),
  );

  if (current === next.health.current) {
    return next;
  }

  return { ...next, health: { ...next.health, current } };
}

/**
 * Что даёт уровень истощения по правилам 2024 года: каждый уровень снижает все
 * проверки к20 на 2 и все скорости на 5 футов, шестой уровень — смертельный.
 *
 * @param level уровень истощения (значения вне границ обрезаются).
 * @returns эффекты уровня истощения.
 */
export function getExhaustionEffects(
  level: number,
): CharacterExhaustionEffects {
  const currentLevel = clamp(
    Math.trunc(level),
    EXHAUSTION_LEVEL_MIN,
    EXHAUSTION_LEVEL_MAX,
  );

  return {
    level: currentLevel,
    d20Penalty: currentLevel * EXHAUSTION_D20_PENALTY_PER_LEVEL,
    speedPenalty: currentLevel * EXHAUSTION_SPEED_PENALTY_PER_LEVEL,
    isLethal: currentLevel === EXHAUSTION_LEVEL_MAX,
  };
}

/**
 * Строка эффектов уровня истощения для подписи блока и подсказок делений:
 * нулевой уровень — истощения нет, шестой — смерть, остальные — штраф к
 * проверкам к20 и снижение скорости. Снижение считается в единицах листа,
 * поэтому строка сходится с числами плитки скорости; дорожные мили и
 * километры истощение не трогает, и про скорость там не пишется.
 *
 * @param level уровень истощения.
 * @param unit единица измерения скоростей листа.
 * @returns описание эффектов уровня.
 */
export function getExhaustionSummary(level: number, unit: SpeedUnit): string {
  const effects = getExhaustionEffects(level);

  if (effects.level === EXHAUSTION_LEVEL_MIN) {
    return EXHAUSTION_LABELS.none;
  }

  if (effects.isLethal) {
    return EXHAUSTION_LABELS.death;
  }

  const d20Part = `−${effects.d20Penalty} ${EXHAUSTION_LABELS.d20Effect}`;

  const speedPenalty = effects.level * EXHAUSTION_SPEED_PENALTY_BY_UNIT[unit];

  if (speedPenalty === 0) {
    return d20Part;
  }

  return [
    d20Part,
    `${EXHAUSTION_LABELS.speedEffect} −${speedPenalty} ${SPEED_UNIT_SHORT_LABELS[unit]}`,
  ].join(', ');
}

/**
 * Штраф истощения к броскам к20 (PHB 2024): каждый уровень снимает 2 с проверок
 * характеристик и навыков, спасбросков, атак оружием и заклинаниями. Сложность
 * спасброска от заклинаний — не бросок к20, её истощение не трогает.
 *
 * @param character персонаж.
 * @returns штраф к броскам к20 (положительное число, его вычитают).
 */
export function getExhaustionD20Penalty(character: Character): number {
  return getExhaustionEffects(character.health.exhaustion).d20Penalty;
}

/**
 * Снижение каждой скорости истощением в единицах листа персонажа.
 *
 * @param character персонаж.
 * @returns снижение скорости (положительное число, его вычитают).
 */
export function getExhaustionSpeedPenalty(character: Character): number {
  return (
    getExhaustionEffects(character.health.exhaustion).level
    * EXHAUSTION_SPEED_PENALTY_BY_UNIT[character.speed.unit]
  );
}

/**
 * Скорости персонажа с учётом истощения — именно их показывает лист и печатает
 * PDF. Ниже нуля скорость не опускается, а нулевая так и остаётся нулевой:
 * ноль означает, что такой скорости у персонажа нет. Правка скоростей идёт по
 * записанным значениям (`character.speed`), а не по этим.
 *
 * @param character персонаж.
 * @returns скорости с применённым истощением.
 */
export function getEffectiveSpeed(character: Character): CharacterSpeed {
  // Обнулённая скорость — не штраф, а ноль: ни прибавка предмета, ни своя
  // прибавка игрока её не поднимают, поэтому проверка идёт до всех расчётов.
  if (isSpeedZeroedByEffects(getCharacterEffectFlags(character))) {
    return {
      ...character.speed,
      values: mapValues(character.speed.values, () => 0),
    };
  }

  const penalty = getExhaustionSpeedPenalty(character);

  const featSpeed = getFeatSpeedModifiers(
    character.features,
    character.speed.unit,
  );

  // Свои бонусы игрока прибавляются там же, где прибавка черты: это тот же
  // «плюс к скорости» от умения, эффекта или предмета, которого нет в
  // справочнике. Нулевую скорость такой бонус поднимает — игрок завёл его
  // осознанно, в отличие от бонусов надетых предметов.
  const customBonuses = mapValues(
    character.settings.customSpeedBonuses,
    (bonuses) => getCustomBonusesValue(character, bonuses),
  );

  // Ходьба считается первой: от неё зависят скорости, которые черта приравняла
  // к ней.
  const walk = Math.max(
    0,
    character.speed.values.walk + featSpeed.walkBonus + customBonuses.walk,
  );

  // Черта выдаёт скорость с нуля (полёт тому, кто не летал), поэтому её вклад
  // идёт до отбора нулевых значений — в отличие от бонусов предметов, которые
  // ускоряют только то, чем персонаж уже владеет.
  const granted: Record<SpeedTypeKey, number> = {
    ...character.speed.values,
    walk,
    burrow: Math.max(0, character.speed.values.burrow + customBonuses.burrow),
    // Свой бонус прибавляется к тому, что вышло из своей и выданной скорости:
    // иначе прибавка от предмета терялась бы у персонажа, которому полёт выдала
    // черта, — большее из двух просто съело бы её.
    fly: Math.max(
      0,
      getGrantedSpeed(character.speed.values.fly, featSpeed, 'fly', walk)
        + customBonuses.fly,
    ),
    climb: Math.max(
      0,
      getGrantedSpeed(character.speed.values.climb, featSpeed, 'climb', walk)
        + customBonuses.climb,
    ),
    swim: Math.max(
      0,
      getGrantedSpeed(character.speed.values.swim, featSpeed, 'swim', walk)
        + customBonuses.swim,
    ),
  };

  const values = mapValues(granted, (value, key) => {
    if (value <= 0) {
      return value;
    }

    // Прибавка «ко всем скоростям» идёт к каждому способу передвижения, которым
    // персонаж владеет (сапоги скорости), а адресная — только к своему
    // (крылатые сапоги). Нулевой скорости не прибавляет ни та, ни другая: ноль
    // означает, что такого передвижения у персонажа нет.
    const boosted = getInventoryBonusTotal(
      character,
      [{ kind: 'all-speeds' }, { kind: 'speed', key }],
      value,
    );

    return Math.max(0, boosted - penalty);
  });

  return { ...character.speed, values };
}

/**
 * Значение проверки характеристики: её модификатор со штрафом истощения. Сам
 * модификатор истощение не трогает — он идёт ещё и в КД, хиты и сложность
 * спасбросков от заклинаний, где штрафа к20 нет.
 *
 * @param character персонаж.
 * @param ability ключ характеристики.
 * @returns значение проверки характеристики.
 */
export function getAbilityCheckValue(
  character: Character,
  ability: AbilityKey,
): number {
  return (
    // Предмет может усиливать сами проверки, не трогая значение характеристики.
    getInventoryBonusTotal(
      character,
      getAbilityCheckBonusTargets(ability),
      getAbilityModifier(character, ability),
    ) - getExhaustionD20Penalty(character)
  );
}

/**
 * Правило восстановления ресурса для вида отдыха.
 *
 * @param resource ресурс класса.
 * @param rest вид отдыха.
 * @returns правило восстановления на этом отдыхе.
 */
export function getResourceRecoveryRule(
  resource: CharacterClassResource,
  rest: ResourceRecovery,
): ResourceRecoveryRule {
  return rest === 'short-rest' ? resource.shortRest : resource.longRest;
}

/**
 * Сколько зарядов вернёт правило восстановления: «все заряды» — до максимума,
 * «своё число» — заданное количество (выше максимума оно не поднимет).
 *
 * @param rule правило восстановления.
 * @param max максимум зарядов ресурса.
 * @returns число возвращаемых зарядов.
 */
export function getResourceRecoveryAmount(
  rule: ResourceRecoveryRule,
  max: number,
): number {
  if (rule.mode === 'none') {
    return 0;
  }

  return rule.mode === 'all' ? max : clamp(Math.trunc(rule.amount), 0, max);
}

/**
 * Подпись правила восстановления: «все заряды» либо число зарядов. Пустая
 * строка — отдых ресурс не возвращает.
 *
 * @param rule правило восстановления.
 * @returns подпись правила.
 */
export function getResourceRecoveryLabel(rule: ResourceRecoveryRule): string {
  if (rule.mode === 'none') {
    return '';
  }

  return rule.mode === 'all'
    ? RESOURCE_RECOVERY_ALL_LABEL
    : `${rule.amount} ${getPlural(rule.amount, RESOURCE_CHARGE_FORMS)}`;
}

/**
 * Независимая копия ресурса для формы: правила восстановления копируются
 * отдельно, иначе поля формы правили бы запись листа до сохранения.
 *
 * @param resource ресурс класса.
 * @returns копия ресурса без общих с исходником вложенных объектов.
 */
export function toClassResourceDraft(
  resource: CharacterClassResource,
): CharacterClassResource {
  return {
    ...resource,
    shortRest: { ...resource.shortRest },
    longRest: { ...resource.longRest },
    maxRule: resource.maxRule ? { ...resource.maxRule } : null,
  };
}

/**
 * Свой ресурс игрока из формы — к записи в лист: ключ без пробелов по краям, а
 * пустой не пишется вовсе — ресурс без ключа эффекты просто не тратят.
 *
 * @param draftResource черновик ресурса из формы.
 * @returns ресурс для списка листа.
 */
export function toSavedClassResource(
  draftResource: CharacterClassResource,
): CharacterClassResource {
  return { ...draftResource, key: draftResource.key?.trim() || undefined };
}

/** Целое число без знака — им записаны и своё число максимума, и множитель. */
const NUMBER_PATTERN = /^\d+$/;

/**
 * Источник максимума и его множитель, отделённые от формулы.
 *
 * Множитель ищется отдельно от источника по той же причине, что и смещение: у
 * общего разбора всей строки они перетягивают друг у друга пробелы и знак.
 * Записать его можно с любой стороны — «5 × уровень» и «уровень × 5» читаются
 * одинаково.
 *
 * @param base часть формулы без смещения.
 * @returns источник без множителя и сам множитель (нет — единица).
 */
function splitResourceMaxMultiplier(base: string): {
  source: string;
  multiplier: number;
} {
  const parts = base.split('*');

  const left = parts[0]?.trim() ?? '';
  const right = parts[1]?.trim() ?? '';

  if (parts.length !== 2 || !left || !right) {
    return { source: base, multiplier: 1 };
  }

  if (NUMBER_PATTERN.test(right)) {
    return { source: left, multiplier: Number(right) };
  }

  if (NUMBER_PATTERN.test(left)) {
    return { source: right, multiplier: Number(left) };
  }

  return { source: base, multiplier: 1 };
}

/**
 * Правило максимума для формулы, которую одним источником не записать:
 * «Магическая защита» — `2 * @classLevel + @mod.int`, «Очки мутации» —
 * `9 + max(1, @mod.wis)`. Формула проверяется пробным расчётом на пустом листе:
 * с незнакомой переменной или ошибкой записи правила не будет.
 *
 * @param formula формула в нижнем регистре без пробелов по краям.
 * @returns правило с формулой; null — формула листу непонятна.
 */
function parseCompositeResourceMaxFormula(
  formula: string,
): ResourceMaxRule | null {
  if (evaluateEffectFormula(DEFAULT_CHARACTER, formula) === null) {
    return null;
  }

  return {
    source: 'formula',
    ability: RESOURCE_MAX_DEFAULT_ABILITY,
    offset: 0,
    formula,
  };
}

/**
 * Разбор формулы максимума из механики справочника в правило листа.
 *
 * Грамматика та же, что у механики черт: число, `@prof`, `@level`,
 * `@classLevel` или `@mod.<аббревиатура>`, любое из них с множителем
 * (`@classLevel * 5`) и смещением (`@prof - 1`). Всё сложнее — несколько
 * переменных, скобки, функции — остаётся в правиле формулой. Разбирается один
 * раз при взятии записи — дальше на листе живёт уже правило.
 *
 * @param formula формула максимума; пустая строка — правила нет.
 * @returns правило максимума; null — формула пуста или непонятна.
 */
export function parseResourceMaxFormula(
  formula: string,
): ResourceMaxRule | null {
  const trimmed = formula.trim().toLowerCase();

  if (!trimmed) {
    return null;
  }

  // Смещение всегда в хвосте: «@prof + 1», «@mod.cha - 1». Ищется отдельно от
  // источника, а не одним разбором всей строки: у общего выражения источник и
  // смещение перетягивают друг у друга пробелы и знак.
  const offsetMatch = /([+-])\s*(\d+)\s*$/.exec(trimmed);

  const offset = offsetMatch
    ? Number(offsetMatch[2]) * (offsetMatch[1] === '-' ? -1 : 1)
    : 0;

  const withMultiplier = trimmed
    .slice(0, offsetMatch?.index ?? trimmed.length)
    .trim();

  const { source: base, multiplier } =
    splitResourceMaxMultiplier(withMultiplier);

  if (!base) {
    // Формула из одного числа: «10» разобралось как смещение без источника.
    return offset
      ? { source: 'fixed', ability: RESOURCE_MAX_DEFAULT_ABILITY, offset }
      : null;
  }

  if (/^\d+$/.test(base)) {
    return {
      source: 'fixed',
      ability: RESOURCE_MAX_DEFAULT_ABILITY,
      offset: Number(base) * multiplier + offset,
    };
  }

  if (base === RESOURCE_FORMULA_PROFICIENCY) {
    return {
      source: 'proficiency',
      ability: RESOURCE_MAX_DEFAULT_ABILITY,
      offset,
      multiplier,
    };
  }

  if (base === RESOURCE_FORMULA_LEVEL) {
    return {
      source: 'level',
      ability: RESOURCE_MAX_DEFAULT_ABILITY,
      offset,
      multiplier,
    };
  }

  if (base === RESOURCE_FORMULA_CLASS_LEVEL) {
    return {
      source: 'class-level',
      ability: RESOURCE_MAX_DEFAULT_ABILITY,
      offset,
      multiplier,
    };
  }

  if (base.startsWith(RESOURCE_FORMULA_ABILITY_PREFIX)) {
    const ability =
      RESOURCE_FORMULA_ABILITIES[
        base.slice(RESOURCE_FORMULA_ABILITY_PREFIX.length)
      ];

    if (ability) {
      return { source: 'ability', ability, offset, multiplier };
    }
  }

  return parseCompositeResourceMaxFormula(trimmed);
}

/**
 * Максимум ресурса по ступеням: берётся старшая ступень, до которой персонаж
 * дорос.
 *
 * Ступени старше формулы, потому что описывают ряд, который формулой не
 * пишется: костей превосходства мастера боевых искусств четыре с третьего
 * уровня, пять с седьмого и шесть с пятнадцатого. До первой ступени ресурса
 * нет вовсе — там `null`, и лист берёт формулу либо число.
 *
 * @param scaling ступени максимума.
 * @param level уровень в классе-владельце ресурса; у черты — уровень персонажа.
 * @returns максимум зарядов; null — ступеней нет либо персонаж не дорос.
 */
function getScaledCounterMax(
  scaling: FeatCounterScaling[],
  level: number,
): number | null {
  let best: number | null = null;
  let bestLevel = 0;

  for (const step of scaling) {
    if (step.level <= level && step.level >= bestLevel) {
      bestLevel = step.level;
      best = step.max;
    }
  }

  return best === null
    ? null
    : clamp(best, RESOURCE_COUNT_MIN, RESOURCE_COUNT_MAX);
}

/**
 * Максимум ресурса: у правила он считается от листа, без правила — лежит числом.
 *
 * Считается при чтении, а не хранится: бонус мастерства и модификатор
 * характеристики растут вместе с персонажем, и записанное число разошлось бы с
 * листом при первом же повышении уровня.
 *
 * @param character персонаж.
 * @param resource ресурс класса.
 * @returns максимум зарядов, не меньше нуля и не больше предела ресурсов.
 */
export function getResourceMax(
  character: Character,
  resource: CharacterClassResource,
): number {
  if (!resource.maxRule) {
    return resource.max;
  }

  const { offset, multiplier, scaling, min } = resource.maxRule;

  // Класс-владелец опознаётся по идентификатору ресурса: очки чародейства
  // считаются от уровня В ЧАРОДЕЕ, а не от суммы уровней мультикласса. Ступени
  // справочник пишет в тех же уровнях класса — «Второе дыхание» у варвара 9 /
  // воина 2 растёт по уровню воина.
  const classLevel = getOwnerClassLevel(character, resource.id);

  // Ступень старше источника: ряд, который формулой не пишется, задан ею же и
  // точнее любого выражения
  const scaled = getScaledCounterMax(scaling ?? [], classLevel);

  if (scaled !== null) {
    return withResourceMinimum(scaled, min);
  }

  const base = getResourceMaxBase(character, resource.maxRule, classLevel);

  return withResourceMinimum(
    clamp(
      base * (multiplier ?? 1) + offset,
      RESOURCE_COUNT_MIN,
      RESOURCE_COUNT_MAX,
    ),
    min,
  );
}

/**
 * Максимум с оглядкой на нижнюю границу правила.
 *
 * Граница подпирает расчёт снизу, а не складывается с ним: вдохновение барда
 * равно модификатору Харизмы, но не меньше одного — с Харизмой +0 вдохновение
 * одно, а с Харизмой +2 их два, а не три.
 *
 * @param max посчитанный максимум.
 * @param min нижняя граница максимума; 0 или нет — границы нет.
 * @returns максимум не ниже границы.
 */
function withResourceMinimum(max: number, min: number | undefined): number {
  if (!min || min <= RESOURCE_COUNT_MIN) {
    return max;
  }

  return Math.max(max, clamp(min, RESOURCE_COUNT_MIN, RESOURCE_COUNT_MAX));
}

/**
 * Значение источника максимума до прибавки. «Своё число» источника не имеет —
 * весь его максимум лежит в прибавке.
 *
 * @param character персонаж.
 * @param rule правило максимума.
 * @param classLevel уровень в классе-владельце ресурса.
 * @returns значение источника.
 */
function getResourceMaxBase(
  character: Character,
  rule: ResourceMaxRule,
  classLevel: number,
): number {
  const { source, ability, formula } = rule;

  if (source === 'proficiency') {
    return getProficiencyBonus(character.level);
  }

  if (source === 'level') {
    return character.level;
  }

  if (source === 'class-level') {
    return classLevel;
  }

  if (source === 'ability') {
    return getAbilityModifier(character, ability);
  }

  if (source === 'formula' && formula) {
    // Дробный итог округляется вниз — общее правило D&D
    return Math.floor(
      evaluateEffectFormula(character, formula, classLevel) ?? 0,
    );
  }

  return 0;
}

/**
 * Ресурс, заведённый чертой: правит его справочник, а не игрок.
 *
 * @param resource ресурс класса.
 * @returns true — запись завела черта.
 */
export function isFeatResource(resource: CharacterClassResource): boolean {
  return resource.id.startsWith(FEAT_RESOURCE_ID_PREFIX);
}

/**
 * Ресурс справочника, у которого сейчас нет ни одного заряда: ступени
 * начинаются позже уровня персонажа («Скороход» лесного эльфа — с третьего)
 * либо формула пока даёт ноль.
 *
 * Такой ресурс лист прячет, а не удаляет: максимум считается при чтении, и
 * строка появится сама, как только персонаж дорастёт. Свои ресурсы игрока не
 * прячутся никогда — ноль у них поставлен руками.
 *
 * @param character персонаж.
 * @param resource ресурс листа.
 * @returns true — ресурс справочника без зарядов.
 */
export function isEmptyFeatResource(
  character: Character,
  resource: CharacterClassResource,
): boolean {
  return (
    isFeatResource(resource)
    && getResourceMax(character, resource) <= RESOURCE_COUNT_MIN
  );
}

/**
 * Запись ресурса такой, какой её задаёт справочник — без правок игрока.
 *
 * Отдельной функцией, потому что книжная запись нужна дважды: при сверке листа
 * с чертами и в форме правки, где правки считаются как разница с ней.
 *
 * @param character персонаж (нужен для расчёта максимума по правилу).
 * @param feature особенность, давшая счётчик.
 * @param counter счётчик из механики справочника.
 * @returns запись ресурса с полным запасом зарядов.
 */
function buildFeatResource(
  character: Character,
  feature: CharacterFeature,
  counter: FeatCounter,
): CharacterClassResource {
  // Ресурсу со ступенями формула не нужна вовсе, но правило нужно: без
  // него максимум замер бы числом и не вырос на следующем уровне
  const parsedRule = counter.scaling.length
    ? {
        source: 'fixed' as const,
        ability: RESOURCE_MAX_DEFAULT_ABILITY,
        offset: 0,
        scaling: counter.scaling,
      }
    : parseResourceMaxFormula(counter.max);

  // Нижняя граница живёт в правиле: по нему максимум пересчитывается на
  // каждом повышении уровня, и мимо правила она бы туда не попала
  const maxRule =
    parsedRule && counter.min > 0
      ? { ...parsedRule, min: counter.min }
      : parsedRule;

  const base: CharacterClassResource = {
    id: `${FEAT_RESOURCE_ID_PREFIX}${feature.id}:${counter.key}`,
    key: counter.key,
    name: counter.name,
    // Краткой подписи у ресурса может не быть — тогда её место в строке
    // панели заняло бы пустое поле; достраиваем из названия, как это
    // делает форма своего ресурса.
    shortLabel:
      counter.shortName
      || counter.name.slice(0, RESOURCE_SHORT_LABEL_MAX_LENGTH),
    // Раздельные правила справочника главнее: без них — откат одним словом
    shortRest: counter.shortRest ?? getCounterShortRestRule(counter.recovery),
    longRest: counter.longRest ?? {
      // Короткий отдых в правилах короче продолжительного: ресурс,
      // восстанавливаемый коротким, продолжительным восстанавливается тоже.
      mode: 'all',
      amount: RESOURCE_RECOVERY_AMOUNT_MIN,
    },
    current: 0,
    max: 0,
    maxRule,
  };

  const max = maxRule
    ? getResourceMax(character, base)
    : clamp(
        Math.max(Number(counter.max) || 1, counter.min),
        RESOURCE_COUNT_MIN,
        RESOURCE_COUNT_MAX,
      );

  return { ...base, max, current: max };
}

/**
 * Книжная запись ресурса черты: та же строка без правок игрока.
 *
 * Нужна форме правки — и чтобы посчитать разницу с книжной записью, и чтобы
 * вернуть ресурс к ней целиком. Справочник мог с тех пор отдать другую
 * механику (счётчик переименовали или убрали) — тогда книжной записи нет.
 *
 * @param character персонаж.
 * @param resource ресурс листа.
 * @returns книжная запись; `undefined` — ресурс не из справочника либо
 *   справочник его больше не даёт.
 */
export function getFeatResourceBase(
  character: Character,
  resource: CharacterClassResource,
): CharacterClassResource | undefined {
  if (!isFeatResource(resource)) {
    return undefined;
  }

  return character.features
    .flatMap((feature) =>
      (feature.counters ?? []).map((counter) =>
        buildFeatResource(character, feature, counter),
      ),
    )
    .find((base) => base.id === resource.id);
}

/**
 * Книжная запись с наложенными правками игрока.
 *
 * Максимум пересчитывается последним: правка могла заменить книжное правило
 * своим числом (или наоборот), и снимок числа из правок без пересчёта разошёлся
 * бы с правилом.
 *
 * @param character персонаж.
 * @param base книжная запись ресурса.
 * @param overrides правки игрока; нет — запись возвращается как есть.
 * @returns запись ресурса для листа.
 */
export function applyResourceOverrides(
  character: Character,
  base: CharacterClassResource,
  overrides: CharacterClassResourceOverrides | undefined,
): CharacterClassResource {
  if (!overrides) {
    return base;
  }

  const overridden: CharacterClassResource = {
    ...base,
    ...overrides,
    overrides,
  };

  return {
    ...overridden,
    max: overridden.maxRule
      ? getResourceMax(character, overridden)
      : clamp(
          Math.trunc(overridden.max),
          RESOURCE_COUNT_MIN,
          RESOURCE_COUNT_MAX,
        ),
  };
}

/**
 * Правки игрока как разница с книжной записью.
 *
 * Пишутся только изменённые поля: всё остальное ресурс и дальше берёт из
 * справочника. Максимум по правилу производный, поэтому пока правило то же,
 * снимок числа не сравнивается — его пересчитает лист.
 *
 * @param base книжная запись ресурса.
 * @param edited запись после правки в форме.
 * @returns правки; `undefined` — от справочника запись не отличается.
 */
export function buildResourceOverrides(
  base: CharacterClassResource,
  edited: CharacterClassResource,
): CharacterClassResourceOverrides | undefined {
  const overrides: CharacterClassResourceOverrides = {};

  if (edited.name !== base.name) {
    overrides.name = edited.name;
  }

  if (edited.shortLabel !== base.shortLabel) {
    overrides.shortLabel = edited.shortLabel;
  }

  if (!isEqual(edited.shortRest, base.shortRest)) {
    overrides.shortRest = edited.shortRest;
  }

  if (!isEqual(edited.longRest, base.longRest)) {
    overrides.longRest = edited.longRest;
  }

  const baseRule = base.maxRule ?? null;
  const editedRule = edited.maxRule ?? null;

  const isSameMax =
    isEqual(baseRule, editedRule)
    && (editedRule !== null || edited.max === base.max);

  if (!isSameMax) {
    overrides.max = edited.max;
    overrides.maxRule = editedRule;
  }

  return Object.keys(overrides).length > 0 ? overrides : undefined;
}

/**
 * Запись ресурса справочника для листа после правки в форме.
 *
 * Правки считаются разницей с книжной записью и ложатся в саму запись. Игрок
 * вернул всё как было — ключа правок в записи не остаётся: пустышка в документе
 * листа выглядела бы как правленая запись.
 *
 * @param base книжная запись ресурса.
 * @param edited запись после правки в форме.
 * @returns запись для списка ресурсов листа.
 */
export function toEditedFeatResource(
  base: CharacterClassResource,
  edited: CharacterClassResource,
): CharacterClassResource {
  const overrides = buildResourceOverrides(base, edited);
  const resource = omit(edited, ['overrides']);

  return overrides ? { ...resource, overrides } : resource;
}

/**
 * Сколько зарядов ресурса справочника уже потрачено.
 *
 * Ресурс «появляется пустым» при первом появлении потрачен целиком: его
 * набирают действием. Первым появлением считается и запись без зарядов —
 * ресурс со ступенями лежит на листе с нулевым максимумом до своего уровня.
 *
 * @param counter счётчик из механики справочника.
 * @param previousResource прежняя запись ресурса на листе; нет — ресурс новый.
 * @param rebuiltMax максимум пересобранной записи.
 * @returns число потраченных зарядов.
 */
function getFeatResourceSpent(
  counter: FeatCounter,
  previousResource: CharacterClassResource | undefined,
  rebuiltMax: number,
): number {
  if (!previousResource || previousResource.max <= RESOURCE_COUNT_MIN) {
    return counter.startsEmpty ? rebuiltMax : RESOURCE_COUNT_MIN;
  }

  return previousResource.max - previousResource.current;
}

/**
 * Ресурсы листа, согласованные с чертами.
 *
 * Записи черт пересобираются целиком — как свои бонусы инициативы
 * ({@link withFeatInitiativeBonuses}): название, максимум и отдых приходят из
 * справочника, и правка вручную вернулась бы назад при ближайшей смене черт.
 * Поэтому правки игрока лежат отдельным слоем ({@link applyResourceOverrides})
 * и накладываются после пересборки, а вместе с ними переносятся потраченные
 * заряды и пометка «убран с листа». Ресурсы, добавленные игроком, не
 * трогаются — их в записях черт нет.
 *
 * @param resources ресурсы листа.
 * @param features особенности листа.
 * @param character персонаж (нужен для расчёта максимума по правилу).
 * @returns ресурсы, согласованные с чертами.
 */
export function withFeatResources(
  resources: CharacterClassResource[],
  features: CharacterFeature[],
  character: Character,
): CharacterClassResource[] {
  const manual = resources.filter((resource) => !isFeatResource(resource));

  const previousById = new Map(
    resources
      .filter((resource) => isFeatResource(resource))
      .map((resource) => [resource.id, resource]),
  );

  const fromFeatures = features.flatMap<CharacterClassResource>((feature) =>
    (feature.counters ?? []).map((counter) => {
      const base = buildFeatResource(character, feature, counter);
      const previous = previousById.get(base.id);

      const resource = applyResourceOverrides(
        character,
        base,
        previous?.overrides,
      );

      // Потраченное считается от прежней записи: пересборка не должна
      // восполнять заряды, даже если максимум с тех пор вырос.
      const spent = getFeatResourceSpent(counter, previous, resource.max);

      const rebuilt = {
        ...resource,
        current: clamp(resource.max - spent, 0, resource.max),
      };

      // Пометка ставится только тем, кого убрали: ключ со значением
      // `undefined` у остальных сделал бы записи разными на вид при сверке.
      return previous?.hidden ? { ...rebuilt, hidden: true } : rebuilt;
    }),
  );

  return [...manual, ...fromFeatures];
}

/**
 * Ресурсы, которым место на листе: без убранных игроком и без записей
 * справочника, у которых пока нет ни одного заряда.
 *
 * @param character персонаж.
 * @param resources ресурсы листа.
 * @returns ресурсы для показа.
 */
export function getVisibleClassResources(
  character: Character,
  resources: CharacterClassResource[],
): CharacterClassResource[] {
  return resources.filter(
    (resource) => !resource.hidden && !isEmptyFeatResource(character, resource),
  );
}

/**
 * Что возвращает ресурсу справочника короткий отдых.
 *
 * Продолжительный отдых возвращает ресурс целиком в любом случае — он в
 * правилах длиннее короткого, — а короткий либо не возвращает ничего, либо
 * возвращает всё, либо один заряд («Второе дыхание» и вдохновение барда правил
 * 2024 года).
 *
 * @param recovery вид отката из механики справочника.
 * @returns правило короткого отдыха.
 */
function getCounterShortRestRule(
  recovery: CounterRecovery,
): ResourceRecoveryRule {
  if (recovery === 'short-rest') {
    return { mode: 'all', amount: RESOURCE_RECOVERY_AMOUNT_MIN };
  }

  if (recovery === 'short-rest-one') {
    return { mode: 'amount', amount: COUNTER_SHORT_REST_ONE_AMOUNT };
  }

  return { mode: 'none', amount: RESOURCE_RECOVERY_AMOUNT_MIN };
}

/**
 * Приведение правила восстановления к допустимым значениям: число зарядов —
 * целое не меньше минимума и не больше максимума ресурса.
 *
 * @param rule правило восстановления.
 * @param max максимум зарядов ресурса.
 * @returns правило с допустимым числом зарядов.
 */
export function normalizeResourceRecoveryRule(
  rule: ResourceRecoveryRule,
  max: number,
): ResourceRecoveryRule {
  return {
    mode: rule.mode,
    amount: clamp(
      Math.trunc(rule.amount),
      RESOURCE_RECOVERY_AMOUNT_MIN,
      Math.max(RESOURCE_RECOVERY_AMOUNT_MIN, max),
    ),
  };
}

/**
 * Пометки восстановления ресурса для строки панели: по одной на вид отдыха,
 * который возвращает заряды. Пустой список — ресурс отдыхом не восстанавливается.
 *
 * @param resource ресурс класса.
 * @returns пометки восстановления в порядке «короткий, продолжительный».
 */
export function getResourceRecoveryBadges(
  resource: CharacterClassResource,
): ClassResourceRecoveryBadge[] {
  return RESOURCE_RECOVERY_FIELDS.filter(
    (field) => resource[field.key].mode !== 'none',
  ).map((field) => {
    const rule = resource[field.key];

    return {
      rest: field.rest,
      icon: RESOURCE_RECOVERY_ICONS[field.rest],
      text:
        rule.mode === 'all'
          ? RESOURCE_RECOVERY_ALL_SHORT_LABEL
          : String(rule.amount),
      hint: `${RESOURCE_RECOVERY_LABELS[field.rest]}: ${getResourceRecoveryLabel(rule)}`,
    };
  });
}

/**
 * Восстановление ресурса одной строкой: виды отдыха, возвращающие заряды, с
 * количеством. Пустая строка — ресурс отдыхом не восстанавливается.
 *
 * @param resource ресурс класса.
 * @returns строка для подсказки и PDF.
 */
export function getResourceRecoverySummary(
  resource: CharacterClassResource,
): string {
  return getResourceRecoveryBadges(resource)
    .map((badge) => badge.hint)
    .join(' · ');
}

/**
 * Ресурсы класса после отдыха: каждому возвращается столько зарядов, сколько
 * задано его правилом для этого вида отдыха, но не выше максимума.
 *
 * Максимум берётся посчитанным, а не записанным: у ресурса с правилом записанное
 * число — снимок последнего расчёта, и после повышения уровня отдых восполнял бы
 * ресурс до прежнего потолка.
 *
 * @param character персонаж (по нему считается максимум ресурсов с правилом).
 * @param resources ресурсы класса.
 * @param rest вид отдыха.
 * @returns ресурсы с обновлённым остатком зарядов.
 */
export function restoreClassResources(
  character: Character,
  resources: CharacterClassResource[],
  rest: ResourceRecovery,
): CharacterClassResource[] {
  return resources.map((resource) => {
    const max = getResourceMax(character, resource);

    const restored = getResourceRecoveryAmount(
      getResourceRecoveryRule(resource, rest),
      max,
    );

    return {
      ...resource,
      max,
      current: clamp(resource.current + restored, 0, max),
    };
  });
}

/**
 * Подписи ресурсов, которые вернёт отдых: название и сколько зарядов
 * возвращается. Ресурсы, которых этот отдых не касается, в список не входят.
 *
 * @param resources ресурсы класса.
 * @param rest вид отдыха.
 * @returns подписи вида «Ярость: все заряды».
 */
function getResourceRecoveryLabels(
  resources: CharacterClassResource[],
  rest: ResourceRecovery,
): string[] {
  return resources
    .map((resource) => ({
      name: resource.name,
      rule: getResourceRecoveryRule(resource, rest),
    }))
    .filter((recovery) => recovery.rule.mode !== 'none')
    .map(
      (recovery) =>
        `${recovery.name}: ${getResourceRecoveryLabel(recovery.rule)}`,
    );
}

/**
 * События восстановления зарядов, которые закрывает вид отдыха. Рассвет лист
 * считает продолжительным отдыхом: за столом им заканчивается ночь, а
 * отдельного «наступило утро» на листе нет. Продолжительный отдых возвращает и
 * то, что вернул бы короткий — по правилам 2024 он включает его в себя.
 */
const REST_CHARGE_EVENTS: Record<ResourceRecovery, InventoryChargesEvent[]> = {
  'short-rest': ['SHORT_REST'],
  'long-rest': ['SHORT_REST', 'LONG_REST', 'DAWN'],
};

/**
 * Возвращает ли этот отдых заряды предмета.
 *
 * @param charges заряды предмета; null — зарядов нет.
 * @param rest вид отдыха.
 * @returns true — заряды вернутся.
 */
function isRestoredByRest(
  charges: InventoryCharges | null,
  rest: ResourceRecovery,
): boolean {
  const event = charges?.recovery?.event;

  return Boolean(event && REST_CHARGE_EVENTS[rest].includes(event));
}

/**
 * Заряды предметов после отдыха. Предмет с формулой возврата («1к6+4») катит её
 * и прибавляет выпавшее к остатку, не выше максимума — так же, как в системе
 * D&D; без формулы предмет заряжается полностью.
 *
 * @param inventory снаряжение персонажа.
 * @param rest вид отдыха.
 * @param rollFormula бросок формулы возврата.
 * @returns снаряжение с обновлённым остатком зарядов.
 */
export function restoreInventoryCharges(
  inventory: CharacterInventoryItem[],
  rest: ResourceRecovery,
  rollFormula: (formula: string) => number,
): CharacterInventoryItem[] {
  return inventory.map((inventoryItem) => {
    const { charges } = inventoryItem;

    if (!charges || !isRestoredByRest(charges, rest)) {
      return inventoryItem;
    }

    const formula = charges.recovery?.formula ?? '';

    const current = formula
      ? clamp(charges.current + rollFormula(formula), 0, charges.max)
      : charges.max;

    return { ...inventoryItem, charges: { ...charges, current } };
  });
}

/**
 * Названия предметов, которым этот отдых вернёт заряды. Заряженные полностью в
 * список не входят: возвращать им нечего.
 *
 * @param inventory снаряжение персонажа.
 * @param rest вид отдыха.
 * @returns подписи вида «Заряды: Жезл страха».
 */
function getInventoryChargesRecoveryLabels(
  inventory: CharacterInventoryItem[],
  rest: ResourceRecovery,
): string[] {
  return inventory
    .filter(
      (inventoryItem) =>
        isRestoredByRest(inventoryItem.charges, rest)
        && (inventoryItem.charges?.current ?? 0)
          < (inventoryItem.charges?.max ?? 0),
    )
    .map(
      (inventoryItem) =>
        `${INVENTORY_CHARGES_RECOVERY_LABEL}: ${inventoryItem.name}`,
    );
}

/**
 * Что вернёт короткий отдых, кроме хитов: ресурсы класса с восстановлением на
 * коротком отдыхе, ячейки заклинаний договора колдуна и заряды предметов.
 *
 * @param character персонаж.
 * @returns подписи восстанавливаемого; пустой список — восстанавливать нечего.
 */
export function getShortRestRecoveryLabels(character: Character): string[] {
  const resourceLabels = getResourceRecoveryLabels(
    getVisibleClassResources(character, character.classResources),
    'short-rest',
  );

  const hasPactSlots = getSpellSlotRows(character).some(
    (row) => row.recovery === 'short-rest',
  );

  const labels = [
    ...resourceLabels,
    ...getInventoryChargesRecoveryLabels(character.inventory, 'short-rest'),
  ];

  return hasPactSlots ? [PACT_SPELL_SLOTS_LABEL, ...labels] : labels;
}

/**
 * Разбор строки скорости вида (например, «30 футов, полёт 50 футов»). Первое
 * число считается скоростью ходьбы (бэкенд всегда ставит её первой), остальные
 * типы ищутся по корням слов; «парит»/«парение» включает парение.
 *
 * @param speedText строка скорости из ответа API.
 * @returns скорости персонажа в футах.
 */
export function parseSpeedFromText(speedText: string): CharacterSpeed {
  const walkMatch = /(\d+)/.exec(speedText);
  const flyMatch = /пол[её]т\D{0,12}(\d+)/i.exec(speedText);
  const climbMatch = /лазан\D{0,12}(\d+)/i.exec(speedText);
  const swimMatch = /плаван\D{0,12}(\d+)/i.exec(speedText);
  const burrowMatch = /копан\D{0,12}(\d+)/i.exec(speedText);

  return {
    values: {
      walk: walkMatch?.[1] ? Number(walkMatch[1]) : SPEED_PARSE_FALLBACK,
      fly: flyMatch?.[1] ? Number(flyMatch[1]) : 0,
      climb: climbMatch?.[1] ? Number(climbMatch[1]) : 0,
      swim: swimMatch?.[1] ? Number(swimMatch[1]) : 0,
      burrow: burrowMatch?.[1] ? Number(burrowMatch[1]) : 0,
    },
    hover: /пар(?:ит|ен)/i.test(speedText),
    unit: 'feet',
  };
}

/**
 * Разбор строки размера вида: возвращает найденные размеры в порядке каталога
 * (у видов D&D 2024 бывает выбор, например «Средний или Маленький»).
 *
 * @param sizeText строка размера из ответа API.
 * @returns найденные подписи размеров.
 */
export function parseSizeOptionsFromText(sizeText: string): string[] {
  const normalizedText = sizeText.toLowerCase();

  return SIZE_LABEL_WORDS.filter((word) =>
    normalizedText.includes(word.toLowerCase()),
  );
}

/**
 * Владения, которые вид и его происхождение выдают без выбора.
 *
 * Сводятся из двух мест: самой записи (её даёт выбор вида целиком — так устроены
 * происхождения, у которых умений нет вовсе) и каждого умения, которое уже
 * действует на текущем уровне персонажа.
 *
 * До появления структурных даров лист искал владения в прозе описания, и умение,
 * где владение названо иначе, оставалось незамеченным.
 *
 * @param species деталь вида.
 * @param lineage деталь происхождения; null — происхождения нет.
 * @param characterLevel суммарный уровень персонажа.
 * @returns владения одним набором; пустые списки — вид ничего не выдаёт.
 */
export function collectSpeciesProficiencies(
  species: SpeciesSummary,
  lineage: SpeciesSummary | null,
  characterLevel: number,
): GrantedProficiencies {
  const sources: Array<GrantedProficiencies | null> = [species.proficiencies];

  const appendFeatures = (summary: SpeciesSummary | null): void => {
    for (const feature of summary?.features ?? []) {
      if ((feature.level ?? 1) > characterLevel) {
        continue;
      }

      sources.push(feature.proficiencies);
    }
  };

  appendFeatures(species);

  if (lineage) {
    sources.push(lineage.proficiencies);
    appendFeatures(lineage);
  }

  return mergeGrantedProficiencies(sources);
}

/**
 * Складывает наборы владений в один, отбрасывая повторы и пустые источники.
 *
 * @param sources наборы владений; null — источник ничего не выдал.
 * @returns один набор владений.
 */
function mergeGrantedProficiencies(
  sources: Array<GrantedProficiencies | null>,
): GrantedProficiencies {
  const filled = sources.filter((source): source is GrantedProficiencies =>
    Boolean(source),
  );

  return {
    armor: uniq(filled.flatMap((source) => source.armor)),
    weapons: uniq(filled.flatMap((source) => source.weapons)),
    languages: uniq(filled.flatMap((source) => source.languages)),
    skills: uniq(filled.flatMap((source) => source.skills)),
    expertiseSkills: uniq(filled.flatMap((source) => source.expertiseSkills)),
    weaponMasteries: uniq(filled.flatMap((source) => source.weaponMasteries)),
    masteryProperties: uniq(
      filled.flatMap((source) => source.masteryProperties),
    ),
    savingThrows: uniq(filled.flatMap((source) => source.savingThrows)),
    // Инструмент — объект со ссылкой, поэтому повторы снимаются по названию:
    // одна и та же лютня из вида и из его происхождения — это одно владение
    tools: uniqBy(
      filled.flatMap((source) => source.tools),
      (tool) => tool.name,
    ),
  };
}

/**
 * Дистанция тёмного зрения вида и его происхождения.
 *
 * Сначала берётся поле детали: бэк вычисляет его из механики особенностей
 * (своих и родительских), и это точнее любого разбора прозы. Разбор текста
 * остался страховкой для записей, у чьих особенностей механика не заполнена, —
 * иначе они разом лишились бы зрения.
 *
 * Из двух источников берётся большее: происхождение зрение поднимает, а не
 * заменяет.
 *
 * @param species деталь вида.
 * @param lineage деталь происхождения; null — происхождения нет.
 * @returns дистанция в футах; 0 — тёмного зрения нет.
 */
export function getSpeciesDarkvision(
  species: SpeciesSummary,
  lineage: SpeciesSummary | null,
): number {
  const declared = Math.max(species.darkVision ?? 0, lineage?.darkVision ?? 0);

  if (declared > 0) {
    return declared;
  }

  return getDarkvisionDistance([
    ...species.features,
    ...(lineage?.features ?? []),
  ]);
}

/**
 * Дистанция обычного зрения вида и его происхождения.
 *
 * Происхождение переопределяет вид: у него своя запись со своими свойствами,
 * как у скорости. Ноль — значение, а не пропуск: у вида, как и у токена VTTG,
 * он означает «без ограничений». Ни у кого не задано — null: лист оставляет
 * своё значение.
 *
 * @param species деталь вида.
 * @param lineage деталь происхождения; null — происхождения нет.
 * @returns дистанция в футах (0 — без ограничений) либо null, когда вид её не задаёт.
 */
export function getSpeciesVision(
  species: SpeciesSummary,
  lineage: SpeciesSummary | null,
): number | null {
  return lineage?.vision ?? species.vision ?? null;
}

/**
 * Дистанция тёмного зрения из особенностей вида: ищется особенность с
 * упоминанием тёмного зрения, из её текста берётся первое число с футами.
 *
 * @param features особенности вида и подвида.
 * @returns дистанция в футах; 0 — тёмного зрения нет.
 */
export function getDarkvisionDistance(
  features: SpeciesFeatureSummary[],
): number {
  for (const feature of features) {
    const featureText = [feature.name, ...feature.description]
      .join(' ')
      .toLowerCase()
      .replaceAll('ё', 'е');

    if (!/темн\S*\s+зрен/.test(featureText)) {
      continue;
    }

    const distanceMatch = /(\d+)\s*фут/.exec(featureText);

    return distanceMatch?.[1]
      ? Number(distanceMatch[1])
      : DARKVISION_PARSE_FALLBACK;
  }

  return 0;
}

/**
 * Подсказка о том, с какого уровня в классе открывается выбор подкласса.
 *
 * @param level минимальный уровень в классе.
 * @returns текст подсказки.
 */
export function getSubclassAvailableHint(level: number): string {
  return `Подкласс доступен с ${level} уровня`;
}

/**
 * Подсказка о достигнутом пределе своих листов: сколько их можно держать и что
 * делать дальше.
 *
 * @param limit предел числа листов.
 * @returns текст подсказки.
 */
export function getSheetsLimitReachedHint(limit: number): string {
  return `Достигнут лимит ${limit} листов — удалите один, чтобы создать новый.`;
}

/**
 * Пояснение диалога удаления листа: лист не пропадает совсем, а уезжает в
 * историю.
 *
 * @param name имя персонажа.
 * @returns текст пояснения.
 */
export function getSheetRemoveDescription(name: string): string {
  return `Лист «${name}» переедет в историю — его можно будет восстановить.`;
}

/**
 * Подпись уровня заклинания для строки списка.
 *
 * @param level уровень заклинания; 0 — заговор.
 * @returns подпись уровня (например, «Заговор» или «3-й уровень»).
 */
export function getSpellLevelLabel(level: number): string {
  return level === 0 ? 'Заговор' : `${level}-й уровень`;
}

/**
 * Подпись группы заклинаний одного уровня для разделителя списка.
 *
 * @param level уровень заклинания; 0 — заговоры.
 * @returns подпись группы (например, «Заговоры» или «Уровень 3»).
 */
export function getSpellGroupLabel(level: number): string {
  return level === 0 ? 'Заговоры' : `Уровень ${level}`;
}

/**
 * Пояснение к предупреждению о потраченных ячейках уровня: бросок при этом
 * состоялся, поэтому текст говорит, что именно осталось несделанным.
 *
 * @param level уровень заклинания.
 * @returns описание для тоста.
 */
export function getSpellSlotsEmptyDescription(level: number): string {
  return `Все ячейки (${getSpellLevelLabel(level).toLowerCase()}) уже потрачены — бросок сделан, ячейка не списана.`;
}

/**
 * Пояснение к уведомлению, что новые временные хиты не больше имеющихся:
 * бросок сделан, но по правилам временные хиты не складываются.
 *
 * @param rolled выпавшие временные хиты.
 * @param current временные хиты, которые уже были у персонажа.
 * @returns описание для тоста.
 */
export function getTemporaryHitPointsKeptDescription(
  rolled: number,
  current: number,
): string {
  return `Выпало ${rolled}, а у персонажа уже ${current}: временные хиты не складываются, остаётся большее.`;
}

/**
 * Круги, которые список заклинаний уже показывает: круги самих заклинаний и
 * круги с ячейками. Ячейки идут отдельно — их тратят и на повышение круга уже
 * известного заклинания, поэтому круг с ячейками виден и без своих заклинаний.
 * Не путать с `getAvailableSpellLevels`: там круги, которые даёт класс, здесь —
 * круги, которые уже есть на руках.
 *
 * @param spells заклинания списка (книга, врождённые).
 * @param slotLevels круги, у которых есть ячейки заклинаний.
 * @returns круги по возрастанию, заговоры первыми.
 */
export function getSpellListLevels(
  spells: CharacterSpell[],
  slotLevels: number[],
): number[] {
  return [
    ...new Set([...spells.map((spell) => spell.level), ...slotLevels]),
  ].sort((left, right) => left - right);
}

/**
 * Проходит ли заклинание отбор вкладки: подготовленное — только помеченное
 * значком (врождённые заклинания помечены сразу, пока подготовку с них не
 * сняли, выданные заговоры — всегда), круг — любой из отобранных, время
 * накладывания — любое из отобранных.
 *
 * @param spell заклинание списка.
 * @param castingKinds время накладывания заклинания; пусто — неизвестно.
 * @param filter отбор вкладки заклинаний.
 * @returns true — заклинание остаётся в списке.
 */
export function matchesSpellFilter(
  spell: CharacterSpell,
  castingKinds: SpellCastingKind[],
  filter: SpellTabFilter,
): boolean {
  if (filter.preparedOnly && !spell.prepared) {
    return false;
  }

  if (
    filter.castingKinds.length
    && !castingKinds.some((kind) => filter.castingKinds.includes(kind))
  ) {
    return false;
  }

  return !filter.levels.length || filter.levels.includes(spell.level);
}

/**
 * Время накладывания без повторов и в порядке строки: действие, бонусное
 * действие, реакция, дольше хода.
 *
 * @param kinds время накладывания в любом порядке, с повторами.
 * @returns упорядоченное время накладывания.
 */
export function getOrderedSpellCastingKinds(
  kinds: SpellCastingKind[],
): SpellCastingKind[] {
  return SPELL_CASTING_KIND_ORDER.filter((kind) => kinds.includes(kind));
}

/**
 * Время накладывания своего заклинания по тексту поля: игрок вводит его руками
 * («1 бонусное действие», «1 минута»), поэтому оно распознаётся по словам.
 * Текст без знакомого слова — время дольше хода.
 *
 * @param castingTime текст времени накладывания; нет — не заполнено.
 * @returns время накладывания; пусто — поле не заполнено.
 */
export function getCustomSpellCastingKinds(
  castingTime: string | undefined,
): SpellCastingKind[] {
  const castingTimeText = castingTime?.trim();

  if (!castingTimeText) {
    return [];
  }

  const matchedPattern = SPELL_CASTING_TEXT_PATTERNS.find(({ pattern }) =>
    pattern.test(castingTimeText),
  );

  return [matchedPattern?.kind ?? SPELL_CASTING_BEYOND_TURN_KIND];
}

/**
 * Оформление чипа отбора: выбранный горит тёплым, невыбранный теплеет только
 * под курсором.
 *
 * @param isSelected чип выбран.
 * @returns классы чипа.
 */
export function getFilterChipClass(isSelected: boolean): string {
  return `${FILTER_CHIP_CLASS} ${isSelected ? FILTER_CHIP_SELECTED_CLASS : FILTER_CHIP_IDLE_CLASS}`;
}

/**
 * Группировка заклинаний по кругам: заговоры, затем круги по возрастанию;
 * внутри круга — по алфавиту. Круги из `slotLevels` попадают в результат даже
 * без заклинаний: ячейки этих кругов тратятся и на повышение круга уже
 * известных заклинаний, поэтому их разделитель нужен всегда.
 *
 * @param spells заклинания книги персонажа.
 * @param slotLevels круги, у которых есть ячейки заклинаний.
 * @returns группы заклинаний с подписями для разделителей.
 */
export function getSpellGroups(
  spells: CharacterSpell[],
  slotLevels: number[],
): CharacterSpellGroup[] {
  return getSpellListLevels(spells, slotLevels).map((level) => ({
    level,
    label: getSpellGroupLabel(level),
    spells: spells
      .filter((spell) => spell.level === level)
      .sort((left, right) => left.name.localeCompare(right.name, 'ru')),
  }));
}

/**
 * Заклинания одной группой по кругам, внутри круга — по названию: так идут
 * группы заклинаний вне книги, где круги смешаны.
 *
 * @param spells заклинания группы.
 * @returns отсортированная копия.
 */
export function sortSpellsByLevelAndName(
  spells: CharacterSpell[],
): CharacterSpell[] {
  return [...spells].sort(
    (firstSpell, secondSpell) =>
      firstSpell.level - secondSpell.level
      || firstSpell.name.localeCompare(
        secondSpell.name,
        SPELL_NAME_SORT_LOCALE,
      ),
  );
}

/** Заклинание вне книги персонажа вместе с пометкой происхождения. */
interface GrantedSpellEntry {
  spell: CharacterSpell;

  /**
   * Заклинание выдало умение класса: место ему в круге книги, а не в группе
   * врождённых.
   */
  fromClass: boolean;
}

/** Заклинание записи листа вместе с идентификатором самой записи. */
interface FeatureGrantedSpellEntry extends GrantedSpellEntry {
  /** По нему находится класс-владелец и уровень в нём. */
  featureId: string;
}

/**
 * Возвращает заклинания, которые персонаж знает вне книги: врождённые
 * заклинания вида, уже открытые на текущем уровне, и заклинания, выдаваемые
 * чертами и умениями класса. Выдача, которая держит заклинание готовым, места
 * среди подготовленных не занимает, а подготовку игрок снимает и возвращает
 * вручную, поэтому запись без флага считается подготовленной; выдача без такой
 * отметки («весь список класса» друида) считается счётчиком наравне с книгой
 * (см. `takesPreparationSpace`).
 *
 * Список общий: во вкладке заклинания стоят в разных группах
 * (см. `getInnateSpells` и `getClassGrantedSpells`), а вот справочнику и
 * выгрузке важны все разом.
 *
 * Одно и то же заклинание может прийти дважды (вид и черта, класс и подкласс):
 * в списке ему место одно — остаётся выдача, которая держит его готовым, а при
 * равных правах первая запись (см. `uniqGrantedSpells`).
 *
 * @param character персонаж листа.
 * @returns заклинания вне книги персонажа.
 */
export function getAvailableInnateSpells(
  character: Character,
): CharacterSpell[] {
  return collectGrantedSpells(character).map((entry) => entry.spell);
}

/**
 * Заклинания вне книги, которые вкладка ведёт отдельной группой: врождённые
 * заклинания вида и заклинания черт. Классовые сюда не идут — им место в кругах
 * книги (см. `getClassGrantedSpells`).
 *
 * @param character персонаж листа.
 * @returns врождённые заклинания вида и заклинания черт.
 */
export function getInnateSpells(character: Character): CharacterSpell[] {
  return collectGrantedSpells(character)
    .filter((entry) => !entry.fromClass)
    .map((entry) => entry.spell);
}

/**
 * Заклинания, выданные умениями класса — выдачей либо выбором игрока
 * (заговоры волшебника). Хранятся они на записи умения (снятие класса забирает
 * их с собой), но в списке стоят в своём круге наравне с книгой: игрок ищет
 * заговор среди заговоров, а не среди врождённых.
 *
 * @param character персонаж листа.
 * @returns заклинания классовых умений.
 */
export function getClassGrantedSpells(character: Character): CharacterSpell[] {
  return collectGrantedSpells(character)
    .filter((entry) => entry.fromClass)
    .map((entry) => entry.spell);
}

/**
 * Заговоры, выданные записями листа — видом, чертой, предысторией, умением
 * класса. Такой заговор стоит в группе выданных и подготовлен всегда, поэтому
 * его копия в книге скрыта и в счёт заговоров не идёт: иначе один заговор
 * стоял бы в списке дважды, а пометка скрытой копии съедала бы место в колонке.
 *
 * @param character персонаж листа.
 * @returns URL выданных заговоров.
 */
export function getGrantedCantripUrls(character: Character): Set<string> {
  return new Set(
    collectGrantedSpells(character)
      .filter((entry) => getSpellPreparedKind(entry.spell) === 'cantrips')
      .map((entry) => entry.spell.url),
  );
}

/**
 * Названия заклинаний, которые персонаж уже знает: книга, заклинания записей
 * (умение класса, черта) и врождённые заклинания вида. Ими пикер помечает
 * варианты выбора — одно и то же заклинание дважды не учат, и повторный выбор
 * пропал бы впустую.
 *
 * @param character персонаж листа.
 * @returns названия известных заклинаний.
 */
export function getKnownSpellNames(character: Character): string[] {
  return [
    ...character.spells,
    ...collectGrantedSpells(character).map((entry) => entry.spell),
  ].map((spell) => spell.name);
}

/**
 * Сбор всех заклинаний вне книги с пометкой происхождения: группа во вкладке у
 * классовых заклинаний своя, а дубли отбрасываются по всем источникам разом —
 * иначе одно и то же заклинание встало бы в две группы.
 *
 * @param character персонаж листа.
 * @returns заклинания вне книги с пометкой «от класса».
 */
function collectGrantedSpells(character: Character): GrantedSpellEntry[] {
  // Старший круг ячеек, которые у персонажа реально есть, — общих и договора
  // колдуна. Им ограничены заклинания «по ячейкам»: «весь список класса, не выше
  // доступного круга» и заклинания черт «Адепт школы». Круг, который класс даёт
  // ВЫУЧИТЬ, здесь не годится: у жреца 3 / волшебника 3 общие ячейки доходят до
  // третьего круга, а выучить каждый класс даёт только второй. Ноль, а не
  // «ничего»: заговор ячейки не тратит и доступен всегда — так же считает и
  // система VTTG (`getMaxSpellSlotLevel`)
  const maxSpellLevel = getMaxSpellSlotLevel(character);

  const granted: GrantedSpellEntry[] = [
    ...(character.species?.innateSpells ?? [])
      .filter((innateSpell) => innateSpell.requiredLevel <= character.level)
      .map((innateSpell) => ({ spell: innateSpell.spell, fromClass: false })),
    // Часть заклинаний черты открывается по уровням («Малое восстановление»
    // метки дракона — с третьего). Отбор здесь, а не при взятии черты: список
    // должен пополняться сам, когда персонаж дорастёт
    ...getFeatureGrantedSpells(character.features).filter((entry) =>
      isFeatureSpellOpen(character, entry, maxSpellLevel),
    ),
  ];

  return uniqGrantedSpells(granted).map(({ spell, fromClass }) => ({
    spell: { ...spell, prepared: isInnateSpellPrepared(spell) },
    fromClass,
  }));
}

/**
 * Старший круг ячеек, которые у персонажа есть: общая таблица (у мультикласса —
 * мультиклассовая) вместе с ячейками договора колдуна.
 *
 * @param character персонаж.
 * @returns старший круг ячеек; 0 — ячеек нет.
 */
function getMaxSpellSlotLevel(character: Character): number {
  return maxBy(getSpellSlotRows(character), (row) => row.level)?.level ?? 0;
}

/**
 * Убирает дубли выданных заклинаний, оставляя по одному на URL.
 *
 * Одно заклинание может прийти от класса («весь список класса», готовит игрок)
 * и от подкласса (заклинание домена, готово всегда) — так «Дневной свет» у
 * жреца домена Света. Выдача, которая держит заклинание готовым, сильнее:
 * иначе заклинание домена числилось бы неподготовленным и занимало место в
 * пределе. При равных правах остаётся первая запись, и место в списке
 * дубль берёт у первой встречи.
 *
 * @param entries заклинания вне книги вместе с дублями.
 * @returns по одной записи на заклинание.
 */
function uniqGrantedSpells<T extends GrantedSpellEntry>(entries: T[]): T[] {
  const chosen = new Map<string, T>();

  for (const entry of entries) {
    const current = chosen.get(entry.spell.url);

    if (
      !current
      || (takesPreparationSpace(current.spell)
        && !takesPreparationSpace(entry.spell))
    ) {
      chosen.set(entry.spell.url, entry);
    }
  }

  return [...chosen.values()];
}

/**
 * Открыто ли персонажу заклинание записи: дорос ли он до его уровня и круга.
 *
 * Заклинание умения класса открывается по уровню в СВОЁМ классе и по его
 * собственной таблице ячеек: у жреца 5 / чародея 1 список чародея стоит на
 * первом круге, хотя общий уровень шестой, а общие ячейки доходят до третьего
 * круга. Заклинания черты, вида и прочих записей считаются по общему уровню
 * персонажа — уровня в классе у них нет.
 *
 * @param character персонаж.
 * @param entry заклинание записи с её идентификатором.
 * @param maxSpellLevel старший круг ячеек персонажа (общих и договора).
 * @returns `true` — заклинание уже доступно.
 */
function isFeatureSpellOpen(
  character: Character,
  entry: FeatureGrantedSpellEntry,
  maxSpellLevel: number,
): boolean {
  const ownerClassUrl = entry.fromClass
    ? getOwnerClassUrl(entry.featureId)
    : null;

  const ownerClass = ownerClassUrl
    ? getCharacterClasses(character).find(
        (characterClass) => characterClass.url === ownerClassUrl,
      )
    : undefined;

  const { requiredLevel, limitedBySlots, level } = entry.spell;

  const isLevelReached =
    !requiredLevel || requiredLevel <= (ownerClass?.level ?? character.level);

  // Список класса «не выше доступного круга» и заклинания черты «по ячейкам»
  // («Адепт школы») приезжают целиком: круг растёт вместе с персонажем, и
  // снимок числом замёрз бы на том уровне, на котором заклинания легли на лист.
  // Умение класса меряет круг своим классом, остальные — ячейками персонажа
  const isCircleReached =
    !limitedBySlots
    || level
      <= (ownerClass ? getClassMaxSpellLevel(ownerClass) : maxSpellLevel);

  return isLevelReached && isCircleReached;
}

/**
 * Заклинания, лежащие в записях особенностей персонажа, с пометкой
 * происхождения.
 *
 * Заклинания кладут себе и черта, и умение класса, и умение вида — разница
 * только в том, в какую группу вкладки заклинание потом встанет.
 *
 * @param features особенности персонажа.
 * @returns заклинания всех записей подряд.
 */
function getFeatureGrantedSpells(
  features: CharacterFeature[],
): FeatureGrantedSpellEntry[] {
  return features.flatMap((feature) =>
    (feature.spells ?? []).map((spell) => ({
      spell,
      fromClass: feature.origin === 'class',
      featureId: feature.id,
    })),
  );
}

/**
 * Заклинания, доступные персонажу сверх списка его класса: расширения списка
 * от умений класса, вариантов, черт, вида и предыстории, уже открытые по
 * уровню. Персонаж их не знает — окно добавления заклинаний показывает их
 * рядом с классовыми, и в книгу они попадают руками игрока.
 *
 * Список с отметкой «нужно заклинательство» открыт, только когда персонажу
 * доступен хотя бы один круг заклинаний: так написано у черт метки дракона.
 * Одно и то же заклинание из двух записей идёт один раз.
 *
 * @param character персонаж листа.
 * @returns заклинания расширенного списка.
 */
export function getExpandedSpellListSpells(
  character: Character,
): CharacterSpell[] {
  const hasSpellcasting = getAvailableSpellLevels(character).length > 0;

  const spells = character.features.flatMap((feature) => {
    const spellList = feature.spellList;

    if (!spellList || (spellList.requiresSpellcasting && !hasSpellcasting)) {
      return [];
    }

    return spellList.spells.filter(
      (spell) => !spell.requiredLevel || spell.requiredLevel <= character.level,
    );
  });

  return uniqBy(spells, (spell) => spell.url);
}

/**
 * Ищет заклинание в записях особенностей: по нему правка выбирает, куда писать
 * — в вид или в запись черты.
 *
 * @param features особенности персонажа.
 * @param spellUrl URL заклинания.
 * @returns заклинание записи; undefined — записи с ним нет.
 */
export function findFeatureSpell(
  features: CharacterFeature[],
  spellUrl: string,
): CharacterSpell | undefined {
  // Та же запись, что видна во вкладке (см. `uniqGrantedSpells`): иначе
  // подготовку и предел правка считала бы по проигравшему дублю
  return uniqGrantedSpells(
    getFeatureGrantedSpells(features).filter(
      (entry) => entry.spell.url === spellUrl,
    ),
  )[0]?.spell;
}

/**
 * Заклинание листа, где бы оно ни лежало: в книге, у записи умения или среди
 * врождённых заклинаний вида. Одна на все три места: правки самой записи —
 * характеристика, подготовка — ищут её одинаково.
 *
 * @param character персонаж.
 * @param spellUrl URL заклинания.
 * @returns запись заклинания; undefined — такого заклинания у листа нет.
 */
export function findCharacterSpell(
  character: Character,
  spellUrl: string,
): CharacterSpell | undefined {
  const bookSpell = character.spells.find((spell) => spell.url === spellUrl);

  if (bookSpell) {
    return bookSpell;
  }

  const innateSpell = character.species?.innateSpells.find(
    (candidate) => candidate.spell.url === spellUrl,
  );

  return innateSpell?.spell ?? findFeatureSpell(character.features, spellUrl);
}

/**
 * Выбрасывает заклинание из записей особенностей. Вернуть его можно, добавив
 * черту заново — как врождённое заклинание возвращается выбором вида.
 *
 * @param features особенности персонажа.
 * @param spellUrl URL заклинания.
 * @returns особенности без этого заклинания.
 */
export function removeFeatureSpell(
  features: CharacterFeature[],
  spellUrl: string,
): CharacterFeature[] {
  return features.map((feature) =>
    feature.spells
      ? {
          ...feature,
          spells: feature.spells.filter((spell) => spell.url !== spellUrl),
        }
      : feature,
  );
}

/**
 * Отмечает подготовку заклинания в записях особенностей.
 *
 * @param features особенности персонажа.
 * @param spellUrl URL заклинания.
 * @param prepared новое состояние подготовки.
 * @returns особенности с обновлённой пометкой.
 */
export function setFeatureSpellPrepared(
  features: CharacterFeature[],
  spellUrl: string,
  prepared: boolean,
): CharacterFeature[] {
  return features.map((feature) =>
    feature.spells
      ? {
          ...feature,
          spells: feature.spells.map((spell) =>
            spell.url === spellUrl ? { ...spell, prepared } : spell,
          ),
        }
      : feature,
  );
}

/**
 * Особенности с проставленной характеристикой одного заклинания. Заклинание
 * записи умения правится там же, где лежит: копии в книге у него нет.
 *
 * @param features особенности персонажа.
 * @param spellUrl URL заклинания.
 * @param ability характеристика заклинания; null — считать от класса.
 * @returns особенности с переписанной записью заклинания.
 */
export function setFeatureSpellcastingAbility(
  features: CharacterFeature[],
  spellUrl: string,
  ability: AbilityKey | null,
): CharacterFeature[] {
  return features.map((feature) =>
    feature.spells
      ? {
          ...feature,
          spells: feature.spells.map((spell) =>
            spell.url === spellUrl
              ? { ...spell, spellcastingAbility: ability ?? undefined }
              : spell,
          ),
        }
      : feature,
  );
}

/**
 * Занимает ли выданное заклинание место среди подготовленных: выдача с
 * отметкой «Подготавливать не нужно» держит заклинание готовым сама (заклинания
 * домена, врождённые заклинания вида), а без неё персонаж заклинание лишь
 * знает — готовит его игрок, и пометка считается наравне с книгой (так друид
 * получает весь свой список).
 *
 * Флага нет — запись легла на лист до его появления: такая держит подготовку
 * сама, как лист вёл себя раньше.
 *
 * @param spell заклинание вне книги персонажа.
 * @returns true — пометка занимает место среди подготовленных.
 */
export function takesPreparationSpace(spell: CharacterSpell): boolean {
  return spell.alwaysPrepared === false;
}

/**
 * Идёт ли выданное заклинание в счёт подготовленных заклинаний класса — и,
 * значит, держит ли его предел из таблицы класса.
 *
 * Предел и счётчик читают одну и ту же колонку, поэтому и правило у них одно:
 * место занимают книга персонажа и выдача умений класса, которую игрок готовит
 * сам («весь список класса» друида). Заклинание черты или вида персонаж
 * получает сверх колонки — ни в счёт, ни под предел оно не идёт
 * (см. `countSpellsOfKind`).
 *
 * @param character персонаж листа.
 * @param spell заклинание вне книги персонажа.
 * @returns true — пометка занимает место среди подготовленных класса.
 */
export function countsInClassPreparedLimit(
  character: Character,
  spell: CharacterSpell,
): boolean {
  return (
    takesPreparationSpace(spell)
    && getClassGrantedSpells(character).some(
      (classSpell) => classSpell.url === spell.url,
    )
  );
}

/**
 * Подготовлено ли заклинание вне книги: выдача, которая держит подготовку сама,
 * без флага считается подготовленной (лист мог быть сохранён до появления
 * пометки, да и новая запись приходит готовой), а заклинание, которое игрок
 * готовит сам, — наоборот: подготовлено, только пока пометка стоит.
 *
 * Выданный заговор готов всегда: значок у него не переключается, а заговоры
 * про запас игрок держит в книге (см. `settleBookCantripsPrepared`).
 *
 * @param spell врождённое либо выданное заклинание.
 * @returns true — заклинание подготовлено.
 */
export function isInnateSpellPrepared(spell: CharacterSpell): boolean {
  if (getSpellPreparedKind(spell) === 'cantrips') {
    return true;
  }

  return takesPreparationSpace(spell)
    ? spell.prepared === true
    : spell.prepared !== false;
}

/**
 * Своё ли это заклинание: добавлено формой листа, а не выбрано из каталога.
 * У своих заклинаний нет страницы в разделе «Заклинания», поэтому описание они
 * хранят прямо в листе.
 *
 * @param spell заклинание книги персонажа.
 * @returns true — заклинание своё.
 */
export function isCustomSpell(spell: CharacterSpell): boolean {
  return spell.url.startsWith(CUSTOM_SPELL_URL_PREFIX);
}

/**
 * К какому счётчику относится заклинание: у заговоров своя колонка таблицы
 * класса и своя плитка, у кругов 1 и выше — своя.
 *
 * @param spell заклинание листа.
 * @returns вид счёта заклинания.
 */
export function getSpellPreparedKind(spell: CharacterSpell): PreparedSpellKind {
  return spell.level === CANTRIP_SPELL_LEVEL ? 'cantrips' : 'spells';
}

/**
 * Заполненные характеристики своего заклинания (время, дистанция, компоненты,
 * длительность) для развёрнутой карточки; незаполненные поля пропускаются.
 *
 * @param spell заклинание книги персонажа.
 * @returns строки «подпись — значение».
 */
export function getSpellStatRows(spell: CharacterSpell): CustomSpellStatRow[] {
  return CUSTOM_SPELL_FIELDS.map((field) => ({
    key: field.key,
    label: field.label,
    value: spell[field.key]?.trim() ?? '',
  })).filter((row) => row.value);
}

/**
 * Разделитель взаимоисключающих формул урона внутри одной записи справочника:
 * пробелы вокруг плюса отличают выбор формулы от слагаемого («+1»).
 */
const SPELL_DAMAGE_VARIANT_SEPARATOR = ' + ';

/**
 * Исходник шаблона тега формулы справочника: `@dmg.fire`, `@target.full`,
 * `@mod.spell`, `@target.status.prone`, `@dmg.choice(acid,cold)`. Тип на выбор
 * и тег состояния идут первыми: общий шаблон оставил бы в костях хвост списка
 * типов или ключа состояния с цифрами и дефисом.
 */
const SPELL_FORMULA_TAG_SOURCE = `${DAMAGE_FORMULA_TYPE_CHOICE_TOKEN_SOURCE}|@(?:self|target)\\.status\\.[a-z0-9][a-z0-9-]*|@[a-z]+(?:\\.[a-z]+)*`;

/** Тег формулы справочника. */
const SPELL_FORMULA_TAG_PATTERN = new RegExp(SPELL_FORMULA_TAG_SOURCE, 'gi');

/** Тег вместе с предшествующим плюсом — так его вырезают из формулы целиком. */
const SPELL_FORMULA_TAG_WITH_SIGN_PATTERN = new RegExp(
  `\\+?(?:${SPELL_FORMULA_TAG_SOURCE})`,
  'gi',
);

/** Латинское и русское обозначение кости в формуле справочника (`8d6`). */
const SPELL_FORMULA_DICE_LETTER_PATTERN = /(\d)[dд](\d)/gi;

/** Пробелы внутри формулы — дайс-роллеру они не нужны. */
const SPELL_FORMULA_SPACE_PATTERN = /\s+/g;

/**
 * Формула, которую понимает дайс-роллер: кости и слагаемые через плюс-минус.
 * Всё, что после разбора тегов в неё не уложилось, показывать нельзя — бросок
 * с потерянной частью формулы врал бы.
 */
const SPELL_DAMAGE_EXPRESSION_PATTERN = new RegExp(
  `^\\d+(?:${DICE_NOTATION_LETTER}\\d+)?(?:[+-]\\d+(?:${DICE_NOTATION_LETTER}\\d+)?)*$`,
);

/**
 * Усиление заклинания из справочника в нотации дайс-роллера: обозначение кости
 * приводится к русскому, пробелы убираются. Справочник пишет его и костями
 * («2к8»), и числом («5» временных хитов).
 *
 * @param notation поле `scaling.additionalDice` справочника.
 * @returns нотация прибавки за круг; null — пусто либо не формула броска.
 */
export function normalizeSpellUpcastNotation(
  notation: string | null,
): string | null {
  if (!notation) {
    return null;
  }

  const normalized = notation
    .replace(SPELL_FORMULA_SPACE_PATTERN, '')
    .replace(SPELL_FORMULA_DICE_LETTER_PATTERN, `$1${DICE_NOTATION_LETTER}$2`);

  return SPELL_DAMAGE_EXPRESSION_PATTERN.test(normalized) ? normalized : null;
}

/**
 * Прибавка к броску от ячейки выше круга заклинания: прибавка за круг
 * умножается на число кругов сверху — «Лечение ран» ячейкой 3 круга получает
 * 2к8 дважды.
 *
 * @param upcastNotation прибавка за круг («2к8», «5»); null — усиления нет.
 * @param steps на сколько кругов ячейка выше круга заклинания.
 * @returns кости и плоская прибавка; пусто — ячейка своего круга.
 */
export function getSpellUpcastBonus(
  upcastNotation: string | null,
  steps: number,
): SpellUpcastBonus {
  if (!upcastNotation || steps <= 0) {
    return EMPTY_SPELL_UPCAST_BONUS;
  }

  const perLevel = parseDamageNotation(upcastNotation);

  return {
    dice: perLevel.dice.map((group) => ({
      count: group.count * steps,
      faces: group.faces,
    })),
    flatBonus: perLevel.flatBonus * steps,
  };
}

/**
 * Кости броска с добавленными: кость того же номинала складывается с уже
 * имеющейся («2к8» и «2к8» — «4к8»), новый номинал встаёт в конец.
 *
 * @param dice кости броска.
 * @param extraDice добавляемые кости.
 * @returns новый список костей; исходные не меняются.
 */
export function addDamageDice(
  dice: DamageDiceGroup[],
  extraDice: DamageDiceGroup[],
): DamageDiceGroup[] {
  return extraDice.reduce<DamageDiceGroup[]>(
    (mergedDice, extraGroup) => {
      const sameFacesIndex = mergedDice.findIndex(
        (group) => group.faces === extraGroup.faces,
      );

      if (sameFacesIndex === -1) {
        return [...mergedDice, { ...extraGroup }];
      }

      return mergedDice.map((group, groupIndex) =>
        groupIndex === sameFacesIndex
          ? { count: group.count + extraGroup.count, faces: group.faces }
          : group,
      );
    },
    dice.map((group) => ({ ...group })),
  );
}

/**
 * Круги, ячейкой которых можно сотворить заклинание: не ниже его круга и со
 * свободной ячейкой. Обычные ячейки и договор одного круга дают один вариант —
 * какую из них тратить, решает трата ячейки.
 *
 * @param slotRows ячейки листа по кругам.
 * @param spellLevel круг заклинания.
 * @returns круги по возрастанию без повторов; пусто — свободных ячеек нет.
 */
export function getSpellUpcastSlotLevels(
  slotRows: SpellSlotRow[],
  spellLevel: number,
): number[] {
  const levels = slotRows
    .filter((row) => row.level >= spellLevel && row.used < row.max)
    .map((row) => row.level);

  return uniq(levels).sort((left, right) => left - right);
}

/**
 * Подпись прибавки от высокой ячейки под формулой окна броска.
 *
 * @param slotLevel круг выбранной ячейки.
 * @param bonus прибавка от ячейки.
 * @returns подпись («ячейка 3 круга +4к8»); '' — прибавки нет.
 */
export function getSpellUpcastHint(
  slotLevel: number,
  bonus: SpellUpcastBonus,
): string {
  const notation = getDamageFormula(bonus.dice, bonus.flatBonus);

  if (!notation) {
    return '';
  }

  return `${getSpellSlotLevelLabel(slotLevel).toLowerCase()} +${notation}`;
}

/**
 * Название ячейки круга в выборе окна броска.
 *
 * @param slotLevel круг ячейки.
 * @returns подпись («Ячейка 3 круга»).
 */
export function getSpellSlotLevelLabel(slotLevel: number): string {
  return `${SPELL_SLOT_LEVEL_LABELS.prefix} ${slotLevel} ${SPELL_SLOT_LEVEL_LABELS.suffix}`;
}

/**
 * Подсказка под выбором ячейки: сколько даёт каждый круг сверху.
 *
 * @param upcastNotation прибавка за круг («2к8»); null — усиления нет.
 * @param spellLevel круг заклинания.
 * @returns подсказка («+2к8 за каждый круг выше 1») либо пояснение, что
 * усиления костями нет.
 */
export function getSpellUpcastHelp(
  upcastNotation: string | null,
  spellLevel: number,
): string {
  return upcastNotation
    ? `+${upcastNotation} ${SHEET_DAMAGE_MODAL_LABELS.upcastPerLevel} ${spellLevel}`
    : SHEET_DAMAGE_MODAL_LABELS.noUpcastHelp;
}

/** Разобранные теги одной формулы урона. */
interface SpellDamageTags {
  /** Названия типов урона в порядке появления; пусто — тип не распознан. */
  typeLabels: string[];

  /** Подписи типов урона на выбор: «На выбор: Кислотный/Холодный». */
  typeChoiceLabels: string[];

  /** Формула помечена тегом типа урона (а не лечения). */
  hasDamageType: boolean;

  /** Вид лечения формулы (`@heal`, `@heal.temp`); null — формула не лечит. */
  healKind: EffectHealKind | null;

  /** Название условия применения формулы; '' — условия нет. */
  conditionLabel: string;

  /** Сколько раз в формулу входит модификатор заклинательной характеристики. */
  abilityModifierCount: number;
}

/**
 * Теги типов урона одного тега формулы: у обычного тега — он сам, у типа на
 * выбор (`@dmg.choice(acid,cold)`) — теги всех типов списка: урон идёт одним
 * из них, и подписываются все, как у формулы с несколькими типами.
 *
 * @param token тег формулы целиком, с приставкой `@`.
 * @returns теги типов урона (`dmg.acid`); null — тег не про тип урона.
 */
function getSpellDamageTypeTags(token: string): string[] | null {
  const [typeChoice] = readDamageFormulaTypeChoices(token);

  if (typeChoice) {
    return typeChoice.damageTypes.map(
      (damageType) => `${SPELL_DAMAGE_TYPE_TAG_PREFIX}${damageType}`,
    );
  }

  const tag = token.slice(1);

  return tag.startsWith(SPELL_DAMAGE_TYPE_TAG_PREFIX) ? [tag] : null;
}

/**
 * Подпись типа урона на выбор для подсказки плитки: «На выбор:
 * Кислотный/Холодный» или «Случайно: …» — как в листе VTTG.
 *
 * @param token тег формулы целиком, с приставкой `@`.
 * @returns подпись; '' — тег не про тип на выбор.
 */
function getSpellDamageTypeChoiceLabel(token: string): string {
  const [typeChoice] = readDamageFormulaTypeChoices(token);

  if (!typeChoice) {
    return '';
  }

  const prefix = typeChoice.random
    ? SPELL_DAMAGE_TYPE_CHOICE_PREFIX.random
    : SPELL_DAMAGE_TYPE_CHOICE_PREFIX.choice;

  const typeLabels = typeChoice.damageTypes.map(
    (damageType) =>
      SPELL_DAMAGE_TYPE_TAG_LABELS[
        `${SPELL_DAMAGE_TYPE_TAG_PREFIX}${damageType}`
      ] ?? damageType,
  );

  return `${prefix}${typeLabels.join(SPELL_DAMAGE_TYPE_SEPARATOR)}`;
}

/**
 * Разбор тегов одной формулы справочника. Формула годится, если в ней есть тип
 * урона либо лечение; лечение важнее типа урона — так часть читает и VTTG
 * (`damagePartIsHealing`). Незнакомый тег (чужой модификатор, `@heal.spell`)
 * делает формулу непригодной: подставить его нечем, а выкинуть — значит
 * соврать в броске.
 *
 * @param formula формула урона из справочника.
 * @returns разобранные теги; null — встретился неподдерживаемый тег.
 */
function parseSpellDamageTags(formula: string): SpellDamageTags | null {
  const tags: SpellDamageTags = {
    typeLabels: [],
    typeChoiceLabels: [],
    hasDamageType: false,
    healKind: null,
    conditionLabel: '',
    abilityModifierCount: 0,
  };

  for (const match of formula.matchAll(SPELL_FORMULA_TAG_PATTERN)) {
    const tag = match[0].slice(1);
    const statusToken = readDamageFormulaStatusToken(match[0]);
    const typeTags = getSpellDamageTypeTags(match[0]);
    const typeChoiceLabel = getSpellDamageTypeChoiceLabel(match[0]);

    // Состояние стороны — такое же условие формулы, как хиты цели
    if (statusToken) {
      tags.conditionLabel = upperFirst(
        describeDamageFormulaStatusToken(statusToken),
      );

      continue;
    }

    if (typeTags) {
      tags.hasDamageType = true;

      if (typeChoiceLabel) {
        tags.typeChoiceLabels.push(typeChoiceLabel);
      }

      for (const typeTag of typeTags) {
        const typeLabel = SPELL_DAMAGE_TYPE_TAG_LABELS[typeTag];

        if (typeLabel && !tags.typeLabels.includes(typeLabel)) {
          tags.typeLabels.push(typeLabel);
        }
      }

      continue;
    }

    if (tag in SPELL_DAMAGE_CONDITION_TAG_LABELS) {
      tags.conditionLabel = SPELL_DAMAGE_CONDITION_TAG_LABELS[tag] ?? '';

      continue;
    }

    if (tag === SPELL_DAMAGE_ABILITY_MODIFIER_TAG) {
      tags.abilityModifierCount += 1;

      continue;
    }

    // Правило тега лечения общее с эффектами и VTTG: `@heal`, `@heal.temp`,
    // а `@heal.spell` лечением не считается
    const healKind = detectFormulaHealKind(match[0]);

    if (healKind) {
      // Вид лечения задаёт первый тег — как и в описании эффекта
      tags.healKind ??= healKind;

      continue;
    }

    return null;
  }

  return tags.hasDamageType || tags.healKind ? tags : null;
}

/**
 * Кости броска из записи справочника: теги вырезаются, а кость приводится к
 * нотации дайс-роллера. Модификатор заклинательной характеристики сюда не
 * входит — его подставляют отдельно, чтобы его можно было пересчитать.
 *
 * @param formula формула урона из справочника.
 * @returns нотация костей для дайс-роллера («8к6»).
 */
function getSpellDamageDiceNotation(formula: string): string {
  return formula
    .replace(SPELL_FORMULA_TAG_WITH_SIGN_PATTERN, '')
    .replace(SPELL_FORMULA_SPACE_PATTERN, '')
    .replace(SPELL_FORMULA_DICE_LETTER_PATTERN, `$1${DICE_NOTATION_LETTER}$2`);
}

/**
 * Формула броска из записи справочника: к костям добавляется модификатор
 * заклинательной характеристики числом.
 *
 * @param diceNotation нотация костей броска.
 * @param abilityBonus суммарный модификатор из тегов `mod.spell`.
 * @returns формула для дайс-роллера; '' — разобрать её не удалось.
 */
function getSpellDamageExpression(
  diceNotation: string,
  abilityBonus: number,
): string {
  const sign = abilityBonus < 0 ? '-' : '+';

  const expression =
    abilityBonus === 0
      ? diceNotation
      : `${diceNotation}${sign}${Math.abs(abilityBonus)}`;

  return SPELL_DAMAGE_EXPRESSION_PATTERN.test(expression) ? expression : '';
}

/** Формула урона справочника вместе с её адресатом. */
interface SpellTargetedFormula {
  /** Формула справочника (`2к4@heal.temp+4`). */
  formula: string;

  /** Формула адресована самому заклинателю. */
  isSelfTargeted: boolean;
}

/**
 * Формулы урона заклинания на уровне персонажа: у заговора набор формул с
 * порогового уровня заменяется целиком (5, 11 и 17 в правилах), поэтому берётся
 * наибольший подходящий тир, а не базовые формулы. Адресат базовой формулы —
 * её собственный, у тира своего адресата нет, и решает цель заклинания.
 *
 * @param damage урон заклинания из справочника.
 * @param characterLevel общий уровень персонажа.
 * @returns формулы урона с адресатами, действующие на этом уровне.
 */
function getSpellDamageFormulasByLevel(
  damage: SpellDamageFormulas,
  characterLevel: number,
): SpellTargetedFormula[] {
  // Тиры отсортированы по возрастанию уровня: последний подходящий и есть
  // действующий.
  const tier = damage.cantripTiers.findLast(
    (cantripTier) => cantripTier.level <= characterLevel,
  );

  if (tier) {
    return tier.formulas.map((formula) => ({
      formula,
      isSelfTargeted: damage.isSelfTargeted,
    }));
  }

  return damage.base.map((formula, formulaIndex) => ({
    formula,
    // Разбор ответа держит адресатов той же длины, что формулы; запасной
    // адресат — для урона, собранного в обход разбора
    isSelfTargeted:
      damage.baseSelfTargets[formulaIndex] ?? damage.isSelfTargeted,
  }));
}

/**
 * Броски урона заклинания из формул справочника. Одна запись справочника может
 * описывать несколько взаимоисключающих бросков (кость зависит от состояния
 * цели) — каждый становится отдельной плиткой. Лечение (`@heal`, `@heal.temp`)
 * тоже становится плиткой — со своим видом лечения и адресатом; формулы с
 * неподдерживаемыми тегами пропускаются: бросок по ним врал бы.
 *
 * @param spellDamage урон заклинания из справочника (с тирами заговора).
 * @param spellAbilityModifier модификатор заклинательной характеристики.
 * @param characterLevel общий уровень персонажа: по нему растёт урон заговора.
 * @returns броски урона в порядке справочника; пусто — урона у заклинания нет.
 */
export function getSpellDamage(
  spellDamage: SpellDamageFormulas,
  spellAbilityModifier: number,
  characterLevel: number,
): SpellDamage[] {
  // Заговор с тирами растёт от уровня персонажа, а не от ячейки
  const upcastNotation = spellDamage.cantripTiers.some(
    (tier) => tier.level <= characterLevel,
  )
    ? null
    : spellDamage.upcastNotation;

  return getSpellDamageFormulasByLevel(spellDamage, characterLevel)
    .flatMap(({ formula: damageFormula, isSelfTargeted }) =>
      damageFormula
        .split(SPELL_DAMAGE_VARIANT_SEPARATOR)
        .map((formula) => ({ formula, isSelfTargeted })),
    )
    .map(({ formula, isSelfTargeted }) => {
      const tags = parseSpellDamageTags(formula);

      if (!tags) {
        return null;
      }

      const diceNotation = getSpellDamageDiceNotation(formula);

      const expression = getSpellDamageExpression(
        diceNotation,
        tags.abilityModifierCount * spellAbilityModifier,
      );

      if (!expression) {
        return null;
      }

      return {
        formula: expression,
        diceNotation,
        abilityModifierCount: tags.abilityModifierCount,
        // У лечения подпись — вид лечения: тип урона ему ни к чему
        typeLabel: tags.healKind
          ? SPELL_HEAL_STAT_LABELS[tags.healKind]
          : tags.typeLabels.join(SPELL_DAMAGE_TYPE_SEPARATOR),
        typeChoiceLabels: tags.healKind ? [] : tags.typeChoiceLabels,
        conditionLabel: tags.conditionLabel,
        healKind: tags.healKind,
        isSelfTargeted,
        upcastNotation,
      };
    })
    .filter((damage): damage is SpellDamage => damage !== null);
}

/**
 * Заклинание книги из значений формы своего заклинания. Пустое название
 * означает незаполненную форму — такое заклинание не создаётся.
 *
 * @param url URL заклинания (`custom:` + идентификатор).
 * @param draft значения формы.
 * @returns заклинание книги; null — название пустое.
 */
export function toCustomSpell(
  url: string,
  draft: CustomSpellDraft,
): CharacterSpell | null {
  const name = draft.name.trim();

  if (!name) {
    return null;
  }

  return {
    url,
    name,
    level: draft.level,
    school: draft.school.trim(),
    concentration: draft.concentration,
    ritual: draft.ritual,
    // Своя характеристика пишется, только если её задали: без неё заклинание
    // считается от класса, как остальные записи книги
    spellcastingAbility: draft.spellcastingAbility ?? undefined,
    castingTime: draft.castingTime.trim(),
    range: draft.range.trim(),
    components: draft.components.trim(),
    duration: draft.duration.trim(),
    description: [...draft.description],
  };
}

/**
 * Своя копия каталожного заклинания: круг, школа и признаки концентрации с
 * ритуалом остаются прежними, а характеристики с описанием переезжают из
 * справочника в лист — у каталожных записей их в документе нет. Новый URL с
 * префиксом `custom:` делает запись своей: дальше её правит форма листа.
 *
 * @param url URL копии (`custom:` + идентификатор).
 * @param spell каталожное заклинание книги.
 * @param detail деталь из справочника; null — не загрузилась.
 * @returns заклинание книги, помеченное как своё.
 */
export function toCopiedSpell(
  url: string,
  spell: CharacterSpell,
  detail: CatalogSpellDetail | null,
): CharacterSpell {
  return {
    ...spell,
    url,
    castingTime: detail?.castingTime ?? '',
    range: detail?.range ?? '',
    components: detail?.components ?? '',
    duration: detail?.duration ?? '',
    description: detail ? [...detail.description] : [],
  };
}

/**
 * Приведение названия записи справочника к сопоставимому виду: регистр, «ё» и
 * лишние пробелы у названий каталога, листа и чужих файлов расходятся
 * («инструменты стеклодува», «Инструменты  ткача »). Одна на все сопоставления
 * по названию — классы, инструменты, предметы импорта.
 *
 * @param name название записи.
 * @returns нормализованное название.
 */
export function normalizeCatalogName(name: string): string {
  return name.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/gu, ' ');
}

/**
 * Заклинательная характеристика класса по его базовому названию (для режима
 * «Авто»). Классы-незаклинатели и отсутствие класса дают null.
 *
 * @param characterClass класс персонажа; null — не выбран.
 * @returns заклинательная характеристика или null, если не определена.
 */
export function getClassSpellcastingAbility(
  characterClass: CharacterClass | null,
): AbilityKey | null {
  if (!characterClass) {
    return null;
  }

  // Заданная игроком характеристика класса перекрывает карту по названию: у
  // своего класса названия в карте нет вовсе.
  // Воин и плут колдуют только с подклассом: характеристику по названию класса
  // у них не найти, её задаёт подкласс (мистический рыцарь и ловкач).
  return (
    characterClass.spellcastingAbility
    ?? CLASS_SPELLCASTING_ABILITIES[normalizeCatalogName(characterClass.name)]
    ?? (characterClass.subclassName
      ? SUBCLASS_SPELLCASTING_ABILITIES[
          normalizeCatalogName(characterClass.subclassName)
        ]
      : undefined)
    ?? null
  );
}

/**
 * Тип заклинательства класса по его названию и названию подкласса. Запасной
 * путь для листов, сохранённых до появления `casterType`: у воина и плута
 * ячейки даёт подкласс (мистический рыцарь и мистический ловкач).
 *
 * @param characterClass класс персонажа.
 * @returns тип заклинательства; null — класс ячеек заклинаний не даёт.
 */
function getLegacyCasterType(
  characterClass: CharacterClass,
): CasterType | null {
  const casterType =
    CLASS_SPELL_PROGRESSIONS[normalizeCatalogName(characterClass.name)];

  if (casterType) {
    return casterType;
  }

  const { subclassName } = characterClass;

  return subclassName
    && THIRD_CASTER_SUBCLASSES.includes(normalizeCatalogName(subclassName))
    ? CasterType.THIRD
    : null;
}

/**
 * Тип заклинательства класса персонажа: берётся из листа (`casterType`
 * справочника, записанный визардом класса), а у листов без этого поля
 * определяется по названию класса и подкласса.
 *
 * @param characterClass класс персонажа; null — не выбран.
 * @returns тип заклинательства; null — класс ячеек заклинаний не даёт.
 */
export function getClassCasterType(
  characterClass: CharacterClass | null,
): CasterType | null {
  if (!characterClass) {
    return null;
  }

  return characterClass.casterType ?? getLegacyCasterType(characterClass);
}

/**
 * Тип заклинательства выбранной в визарде пары «класс — подкласс». Подкласс
 * перекрывает класс, только когда сам даёт заклинательство: ячейки воина и
 * плута появляются лишь у мистического рыцаря и мистического ловкача, а
 * остальные их подклассы (как и класс) заклинательства не дают.
 *
 * @param classSummary деталь выбранного класса.
 * @param subclassSummary деталь выбранного подкласса; null — не выбран.
 * @returns тип заклинательства для записи в лист.
 */
export function getSelectedCasterType(
  classSummary: ClassSummary,
  subclassSummary: ClassSummary | null,
): CasterType | null {
  const subclassCasterType = subclassSummary?.casterType;

  return subclassCasterType && subclassCasterType !== CasterType.NONE
    ? subclassCasterType
    : classSummary.casterType;
}

/**
 * Строка таблицы ячеек заклинаний для типа заклинательства и уровня персонажа.
 * Таблицы общие с разделом «Классы» — там ими рисуется прогрессия класса.
 *
 * @param casterType тип заклинательства класса.
 * @param level уровень персонажа (нормализованный).
 * @returns количество ячеек по кругам, индекс — круг минус 1.
 */
function getCasterTypeSpellSlots(
  casterType: CasterType,
  level: Level,
): number[] {
  if (casterType === CasterType.FULL) {
    return FULL_CASTER_SPELL_SLOTS[level];
  }

  if (casterType === CasterType.HALF) {
    return HALF_CASTER_SPELL_SLOTS[level];
  }

  if (casterType === CasterType.THIRD) {
    return THIRD_CASTER_SPELL_SLOTS[level];
  }

  if (casterType === CasterType.MULTICLASS) {
    return MULTICLASS_SPELL_SLOTS[level];
  }

  // Все ячейки колдуна — одного круга: младшие круги остаются пустыми и в
  // разделители списка не попадают.
  if (casterType === CasterType.PACT) {
    const pactLevel = PACT_CASTER_SPELL_SLOTS_LEVEL[level];

    return Array.from({ length: pactLevel }, (_slot, index) =>
      index === pactLevel - 1 ? PACT_CASTER_SPELL_SLOTS_COUNT[level] : 0,
    );
  }

  return [];
}

/**
 * Количество ячеек заклинаний по кругам для класса и уровня персонажа. Уровень
 * вне диапазона таблиц (битый документ) ячеек не даёт.
 *
 * @param casterType тип заклинательства класса.
 * @param level уровень персонажа.
 * @returns количество ячеек, индекс — круг минус 1.
 */
function getSpellSlotMaximums(casterType: CasterType, level: number): number[] {
  const characterLevel = LEVELS.find(
    (tableLevel) => tableLevel === Math.trunc(level),
  );

  return characterLevel
    ? getCasterTypeSpellSlots(casterType, characterLevel)
    : [];
}

/**
 * Новые уровни классов с клампом и без превышения общего максимума: лишние
 * уровни срезаются у последних классов, чтобы сумма влезла в 20 (правило D&D).
 *
 * @param classes классы персонажа.
 * @param levels желаемые уровни по URL класса; класса без записи не трогает.
 * @returns уровни классов по URL.
 */
export function getClampedClassLevels(
  classes: CharacterClass[],
  levels: Record<string, number>,
): Record<string, number> {
  const result: Record<string, number> = {};

  let remaining = LEVEL_MAX;

  for (const characterClass of classes) {
    const requested = clamp(
      Math.trunc(levels[characterClass.url] ?? characterClass.level),
      LEVEL_MIN,
      LEVEL_MAX,
    );

    const level = clamp(requested, LEVEL_MIN, Math.max(LEVEL_MIN, remaining));

    result[characterClass.url] = level;
    remaining -= level;
  }

  return result;
}

/**
 * Уровень заклинателя мультикласса (правило D&D 2024): полные заклинатели дают
 * весь свой уровень, половинные (паладин, следопыт) — половину с округлением
 * ВВЕРХ, треть-заклинатели (мистический рыцарь, мистический ловкач) — треть с
 * округлением ВНИЗ. Округление разное не по недосмотру: таблицы прогрессии 2024
 * ложатся именно так (паладин 5 = заклинатель 3, ловкач 5 = заклинатель 1).
 * Колдун в счёт не идёт: его Магия договора существует отдельно от общих ячеек.
 *
 * Сверено с `spellcastingLevel` из `POST /api/v2/multiclass` по 170 сочетаниям
 * классов PHB.
 *
 * @param classes классы персонажа.
 * @returns уровень для таблицы ячеек мультикласса; 0 — ячеек нет.
 */
export function getMulticlassSpellcastingLevel(
  classes: CharacterClass[],
): number {
  return classes.reduce((total, characterClass) => {
    const casterType = getClassCasterType(characterClass);

    const level = Math.max(0, Math.trunc(characterClass.level));

    if (casterType === CasterType.FULL) {
      return total + level;
    }

    if (casterType === CasterType.HALF) {
      return total + Math.ceil(level / 2);
    }

    if (casterType === CasterType.THIRD) {
      return total + Math.floor(level / 3);
    }

    return total;
  }, 0);
}

/**
 * Суммарный уровень колдуна: по нему считаются ячейки договора. У мультикласса
 * они существуют отдельно от общих — и по количеству, и по отдыху.
 *
 * @param classes классы персонажа.
 * @returns уровень для таблиц договора; 0 — колдуна среди классов нет.
 */
export function getPactCasterLevel(classes: CharacterClass[]): number {
  return classes.reduce(
    (total, characterClass) =>
      getClassCasterType(characterClass) === CasterType.PACT
        ? total + Math.max(0, Math.trunc(characterClass.level))
        : total,
    0,
  );
}

/**
 * Ряды ячеек одного вида: максимум по таблице, трата берётся с листа и
 * обрезается по максимуму (уровень мог измениться после траты). Круги без ячеек
 * в результат не входят.
 *
 * @param maximums количество ячеек по кругам (индекс — круг минус 1).
 * @param kind вид ячеек: обычные либо договор колдуна.
 * @param spellSlots траты с листа.
 * @returns ряды ячеек по возрастанию круга.
 */
function toSpellSlotRows(
  maximums: number[],
  kind: SpellSlotKind,
  spellSlots: CharacterSpellSlot[],
): SpellSlotRow[] {
  // Ячейки договора колдуна возвращаются коротким отдыхом, обычные — только
  // продолжительным.
  const recovery: ResourceRecovery =
    kind === 'pact' ? 'short-rest' : 'long-rest';

  const usedByLevel = new Map(
    spellSlots
      .filter((slot) => slot.kind === kind)
      .map((slot) => [slot.level, slot.used]),
  );

  return maximums
    .map((max, index) => ({
      level: index + 1,
      max,
      used: clamp(usedByLevel.get(index + 1) ?? 0, 0, max),
      recovery,
      kind,
    }))
    .filter((row) => row.max > 0);
}

/**
 * Ряды ячеек заклинаний персонажа. Один класс считается по своей таблице
 * (у колдуна это сразу ячейки договора), мультикласс — по таблице
 * мультиклассового заклинателя, а уровни колдуна дают отдельные ряды договора
 * сверх неё (правило D&D 2024).
 *
 * @param character персонаж.
 * @returns ряды ячеек: сперва обычные по возрастанию круга, затем договор.
 */
export function getSpellSlotRows(character: Character): SpellSlotRow[] {
  const classes = getCharacterClasses(character);

  if (classes.length <= 1) {
    const casterType = getClassCasterType(classes[0] ?? null);

    if (!casterType) {
      return [];
    }

    // Единственный колдун — весь его запас и есть договор: считается по своей
    // таблице, а не по мультиклассовой.
    const kind: SpellSlotKind =
      casterType === CasterType.PACT ? 'pact' : 'standard';

    return toSpellSlotRows(
      getSpellSlotMaximums(casterType, character.level),
      kind,
      character.spellSlots,
    );
  }

  const standardRows = toSpellSlotRows(
    getSpellSlotMaximums(
      CasterType.MULTICLASS,
      getMulticlassSpellcastingLevel(classes),
    ),
    'standard',
    character.spellSlots,
  );

  const pactRows = toSpellSlotRows(
    getSpellSlotMaximums(CasterType.PACT, getPactCasterLevel(classes)),
    'pact',
    character.spellSlots,
  );

  return [...standardRows, ...pactRows];
}

/**
 * Кружки ячеек круга для разделителя списка заклинаний: закрашенные кружки —
 * потраченные ячейки, пустые — оставшиеся.
 *
 * @param row ряд ячеек круга.
 * @returns кружки по порядку с подписями для скринридера.
 */
export function getSpellSlotCircles(row: SpellSlotRow): SpellSlotCircle[] {
  const kindLabel = row.kind === 'pact' ? ` ${PACT_SPELL_SLOT_LABEL}` : '';

  return Array.from({ length: row.max }, (_slot, index) => {
    const used = index < row.used;

    return {
      index,
      used,
      label: `${getSpellLevelLabel(row.level)}, ячейка${kindLabel} ${index + 1}: ${
        used ? SPELL_SLOT_USED_LABEL : SPELL_SLOT_FREE_LABEL
      }`,
    };
  });
}

/**
 * Подсказка ряда ячеек круга: сколько ячеек осталось и чем они восстанавливаются.
 *
 * @param row ряд ячеек круга.
 * @returns строка подсказки для тултипа разделителя.
 */
export function getSpellSlotSummary(row: SpellSlotRow): string {
  const free = row.max - row.used;

  const kindLabel = row.kind === 'pact' ? ` ${PACT_SPELL_SLOT_LABEL}` : '';

  return `Свободно ячеек${kindLabel}: ${free} из ${row.max} · ${RESOURCE_RECOVERY_LABELS[row.recovery]}`;
}

/**
 * Старший круг, заклинания которого класс даёт выучить на своём уровне: круг
 * последней ячейки его собственной таблицы. Ячейки колдуна одного круга —
 * младших рядов у него нет, но заклинания этих кругов ему доступны, поэтому
 * берётся именно старший ряд, а не количество рядов.
 *
 * @param characterClass класс персонажа.
 * @returns старший круг; 0 — заклинаний класс пока не даёт.
 */
function getClassMaxSpellLevel(characterClass: CharacterClass): number {
  return getCasterMaxSpellLevel(
    getClassCasterType(characterClass),
    characterClass.level,
  );
}

/**
 * Старший круг, который даёт таблица ячеек заклинателя такого типа на этом
 * уровне класса. То же, что {@link getClassMaxSpellLevel}, но без класса на
 * листе: мастер класса считает круг до того, как класс лёг на лист.
 *
 * @param casterType тип заклинателя; null — класс ячеек не даёт.
 * @param classLevel уровень В КЛАССЕ.
 * @returns старший круг; 0 — заклинаний класс пока не даёт.
 */
export function getCasterMaxSpellLevel(
  casterType: CasterType | null,
  classLevel: number,
): number {
  if (!casterType) {
    return 0;
  }

  return getSpellSlotMaximums(casterType, classLevel).reduce(
    (maxLevel, slotCount, index) => (slotCount > 0 ? index + 1 : maxLevel),
    0,
  );
}

/**
 * Круги заклинаний, доступные персонажу на его уровне класса: заговоры и все
 * круги вплоть до старшего, заклинания которого он вправе выучить. Отдельно
 * нигде не хранится — считается от `casterType` и уровня, поэтому повышение и
 * снижение уровня меняют список сами собой.
 *
 * Круги мультикласса считаются по каждому классу отдельно (правило D&D): общие
 * ячейки старшего круга появляются раньше права выучить заклинание этого круга
 * (мистический рыцарь 7 + волшебник 3 — ячейки 3 круга, но заклинания только
 * 2-го), и по таким ячейкам заклинания лишь повышаются.
 *
 * @param character персонаж.
 * @returns круги по возрастанию; пусто — класс заклинаний пока не даёт.
 */
export function getAvailableSpellLevels(character: Character): number[] {
  const maxLevel = getCharacterMaxSpellLevel(character);

  if (!maxLevel) {
    return [];
  }

  return Array.from(
    { length: maxLevel + 1 },
    (_availableLevel, index) => index,
  );
}

/**
 * Старший круг заклинаний, доступный персонажу: наибольший из кругов его
 * классов, каждый по своей таблице (см. {@link getAvailableSpellLevels}).
 *
 * @param character персонаж.
 * @returns старший круг; 0 — заклинаний классы пока не дают.
 */
export function getCharacterMaxSpellLevel(character: Character): number {
  return getCharacterClasses(character).reduce(
    (classMaxLevel, characterClass) =>
      Math.max(classMaxLevel, getClassMaxSpellLevel(characterClass)),
    0,
  );
}

/**
 * Начальный выбор фильтров каталога заклинаний по персонажу: доступные круги и
 * его класс. Каталог открывается уже суженным до того, что персонаж способен
 * выучить, а не до всего справочника.
 *
 * @param character персонаж.
 * @returns пресет фильтров модалки добавления заклинаний.
 */
export function getSpellCatalogPreset(
  character: Character,
): SpellCatalogPreset {
  return {
    levels: getAvailableSpellLevels(character),
    classUrl: character.characterClass?.url ?? '',
  };
}

/** Всё, кроме букв: названия колонок таблицы класса сравниваются без них. */
const NON_LETTER_PATTERN = /\P{L}/gu;

/** Целое неотрицательное число целиком (значение колонки таблицы класса). */
const INTEGER_VALUE_PATTERN = /^\d+$/;

/**
 * Колонка таблицы класса с числом подготовленных заклинаний. Название
 * справочник сокращает по-разному («Подг. закл.», «Подг. Закл»), поэтому
 * сравниваются только буквы: название начинается с «подг» и содержит «закл».
 *
 * @param column колонка таблицы прогрессии класса.
 * @returns колонка описывает подготовленные заклинания.
 */
function isPreparedSpellsColumn(column: ClassTableColumn): boolean {
  const letters = column.name.toLowerCase().replace(NON_LETTER_PATTERN, '');

  return (
    letters.startsWith(PREPARED_SPELLS_COLUMN_PREFIX)
    && letters.includes(PREPARED_SPELLS_COLUMN_KEYWORD)
  );
}

/**
 * Колонка таблицы класса с числом заговоров («Заговоры», «Заг.»): сравниваются
 * только буквы названия. Колонка подготовленных заклинаний под неё не подходит —
 * её название начинается с «подг».
 *
 * @param column колонка таблицы прогрессии класса.
 * @returns колонка описывает число заговоров.
 */
function isCantripsColumn(column: ClassTableColumn): boolean {
  return column.name
    .toLowerCase()
    .replace(NON_LETTER_PATTERN, '')
    .startsWith(CANTRIPS_COLUMN_PREFIX);
}

/**
 * Прогрессия числа из колонки таблицы прогрессии. Нечисловые значения колонки
 * отбрасываются: справочник ставит в них прочерки и пометки.
 *
 * @param table таблица прогрессии класса и подкласса.
 * @param matchColumn отбор нужной колонки по её названию.
 * @returns записи «с уровня — столько» по возрастанию уровня.
 */
function deriveColumnScaling(
  table: ClassTableColumn[],
  matchColumn: (column: ClassTableColumn) => boolean,
): PreparedSpellsScaling[] {
  const column = table.find(matchColumn);

  if (!column) {
    return [];
  }

  return column.scaling
    .filter((entry) => INTEGER_VALUE_PATTERN.test(entry.value.trim()))
    .map((entry) => ({ level: entry.level, value: Number(entry.value) }))
    .sort((firstEntry, secondEntry) => firstEntry.level - secondEntry.level);
}

/**
 * Прогрессия числа подготовленных заклинаний из таблицы прогрессии. Таблицу
 * отдаёт справочник, поэтому лист запоминает её при выборе класса: колонка
 * бывает и у класса (заклинатели), и только у подкласса (мистический рыцарь).
 *
 * @param table таблица прогрессии класса и подкласса.
 * @returns записи «с уровня — столько заклинаний» по возрастанию уровня.
 */
export function derivePreparedSpellsScaling(
  table: ClassTableColumn[],
): PreparedSpellsScaling[] {
  return deriveColumnScaling(table, isPreparedSpellsColumn);
}

/**
 * Прогрессия числа заговоров из той же таблицы: заговоры подготавливаются
 * наравне с заклинаниями, но их число задаёт своя колонка.
 *
 * @param table таблица прогрессии класса и подкласса.
 * @returns записи «с уровня — столько заговоров» по возрастанию уровня.
 */
export function deriveCantripsScaling(
  table: ClassTableColumn[],
): PreparedSpellsScaling[] {
  return deriveColumnScaling(table, isCantripsColumn);
}

/**
 * Число подготовленных заклинаний по таблице класса на уровне персонажа:
 * берётся запись с наибольшим уровнем, не превышающим текущий.
 *
 * @param scaling прогрессия подготовленных заклинаний класса.
 * @param level уровень персонажа.
 * @returns число заклинаний; null — записи для уровня нет.
 */
function getPreparedSpellsAtLevel(
  scaling: PreparedSpellsScaling[],
  level: number,
): number | null {
  let value: number | null = null;

  for (const entry of scaling) {
    if (entry.level <= level) {
      value = entry.value;
    }
  }

  return value;
}

/**
 * Сколько отмечено подготовленными по этому счётчику.
 *
 * Счёт ведут колонки таблицы класса, поэтому в него идёт только то, что даёт
 * сам класс: книга персонажа и выдача его умений. Заговор вида и заклинание
 * черты («Посвящённый в магию» от предыстории) персонаж получает сверх колонок
 * — в пул класса они не входят, иначе черта съедала бы заговоры колдуна.
 * Сверх колонки идёт и заговор умения с отметкой «Подготавливать не нужно»:
 * «Чудотворец» жреца даёт четвёртый заговор при трёх в таблице.
 *
 * Подготовленными считаются книга персонажа и та выдача, которую игрок готовит
 * сам («весь список класса» друида): выдача с отметкой «Подготавливать не
 * нужно» держит заклинание готовым сама и места среди подготовленных не
 * занимает. Заговоры книги считаются так же — по пометке: игрок держит в книге
 * заговоры про запас и отмечает те, что знает сейчас. Выданный классом заговор
 * (выбранный в мастере) готов всегда и считается целиком.
 *
 * Одно и то же заклинание считается один раз: выданное заклинание, заведённое
 * ещё и в книге, вкладка показывает одной строкой — у заклинаний кругов строку
 * книги (см. `getClassGrantedSpells`), у заговоров выданную (см.
 * `getGrantedCantripUrls`). Отбор по уровню и кругам делает сборка выдачи —
 * заклинание, до которого персонаж ещё не дорос, на листе не стоит.
 *
 * @param character персонаж.
 * @param kind вид счёта: заклинания кругов 1+ либо заговоры.
 * @returns набранное число.
 */
function countSpellsOfKind(
  character: Character,
  kind: PreparedSpellKind,
): number {
  const bookSpells = character.spells.filter(
    (spell) => getSpellPreparedKind(spell) === kind,
  );

  const classSpells = getClassGrantedSpells(character).filter(
    (spell) => getSpellPreparedKind(spell) === kind,
  );

  if (kind === 'cantrips') {
    // Выданный заговор стоит в группе выданных, а его копия в книге скрыта —
    // и в счёт не идёт (см. `getGrantedCantripUrls`)
    const grantedCantripUrls = getGrantedCantripUrls(character);

    return (
      bookSpells.filter(
        (spell) => spell.prepared && !grantedCantripUrls.has(spell.url),
      ).length + getClassCantripNamesTakingSpace(character).length
    );
  }

  const bookUrls = new Set(character.spells.map((spell) => spell.url));

  return (
    bookSpells.filter((spell) => spell.prepared).length
    + classSpells.filter(
      (spell) =>
        !bookUrls.has(spell.url)
        && takesPreparationSpace(spell)
        && spell.prepared,
    ).length
  );
}

/**
 * Разбор числа подготовленных заклинаний (или заговоров — у них своя
 * колонка таблицы класса и свой счётчик): сколько их даёт таблица класса на
 * текущем уровне, какой бонус к этому числу задан вручную и какое значение
 * выходит итогом. Своё число выключает подсчёт по классу целиком (бонус к нему
 * не прибавляется).
 *
 * @param character персонаж.
 * @param kind вид счёта: заклинания кругов 1+ либо заговоры.
 * @returns разбор для блока вкладки и модалки настройки.
 */
export function getPreparedSpellsBreakdown(
  character: Character,
  kind: PreparedSpellKind,
): PreparedSpellsBreakdown {
  const isCantrips = kind === 'cantrips';

  const { custom, bonus } = isCantrips
    ? character.spellcasting.preparedCantrips
    : character.spellcasting.prepared;

  // У мультикласса каждый класс готовит по своей таблице и своему уровню в нём,
  // поэтому числа складываются. Классы без колонки подготовки в сумму не входят
  // — иначе плитка показала бы число, которого таблицы не дают.
  const classValue = getCharacterClasses(character).reduce<number | null>(
    (total, characterClass) => {
      const value = getPreparedSpellsAtLevel(
        isCantrips
          ? characterClass.preparedCantrips
          : characterClass.preparedSpells,
        characterClass.level,
      );

      return value === null ? total : (total ?? 0) + value;
    },
    null,
  );

  // Класс подготовку не считает: бонус прибавлять не к чему, число остаётся
  // неопределённым, пока игрок не задаст своё.
  const autoValue =
    classValue === null
      ? null
      : clamp(classValue + bonus, PREPARED_SPELLS_MIN, PREPARED_SPELLS_MAX);

  // Своё число клампится и здесь, а не только в экшене: документ мог прийти
  // импортом руками, а схема числа не обрезает.
  const customValue =
    custom === null
      ? null
      : clamp(custom, PREPARED_SPELLS_MIN, PREPARED_SPELLS_MAX);

  return {
    value: customValue ?? autoValue,
    count: countSpellsOfKind(character, kind),
    classValue,
    custom: custom !== null,
    bonus,
  };
}

/**
 * Значение плитки: сколько набрано из того, сколько можно («4 / 17») —
 * подготовлено заклинаний либо заговоров. Предел неизвестен — вместо
 * числа прочерк: набрать при этом можно сколько угодно.
 *
 * @param prepared разбор числа.
 * @returns строка плитки вкладки заклинаний.
 */
export function getPreparedSpellsValue(
  prepared: PreparedSpellsBreakdown,
): string {
  const limit =
    prepared.value === null
      ? PREPARED_SPELLS_EMPTY_VALUE
      : String(prepared.value);

  return `${prepared.count}${PREPARED_SPELLS_VALUE_SEPARATOR}${limit}`;
}

/**
 * Начало подсказки плитки: сколько набрано и сколько можно. Предел неизвестен —
 * вместо числа прочерк.
 *
 * @param prepared разбор числа.
 * @param kind вид счёта: заклинания кругов 1+ либо заговоры.
 * @returns строка вида «Подготовлено заклинаний: 4 из 17».
 */
export function getPreparedSpellsCountHint(
  prepared: PreparedSpellsBreakdown,
  kind: PreparedSpellKind,
): string {
  const limit =
    prepared.value === null
      ? PREPARED_SPELLS_EMPTY_VALUE
      : String(prepared.value);

  return `${PREPARED_KIND_LABELS[kind].countHint}: ${prepared.count} из ${limit}`;
}

/**
 * Подсказка плитки: сколько набрано и откуда взялось число — из таблицы класса
 * (с бонусом, если он задан) либо указано вручную.
 *
 * @param prepared разбор числа.
 * @param kind вид счёта: заклинания кругов 1+ либо заговоры.
 * @returns текст подсказки плитки шапки вкладки.
 */
export function getPreparedSpellsHint(
  prepared: PreparedSpellsBreakdown,
  kind: PreparedSpellKind,
): string {
  const { value, classValue, custom, bonus } = prepared;

  const countHint = getPreparedSpellsCountHint(prepared, kind);

  const { hints } = PREPARED_KIND_LABELS[kind];

  if (custom) {
    return `${countHint}. ${hints.custom}`;
  }

  if (classValue === null) {
    return `${countHint}. ${hints.unknown}`;
  }

  if (bonus === 0) {
    return `${countHint}. ${hints.auto}: ${classValue}`;
  }

  return `${countHint}. ${hints.auto}: ${classValue} ${getFormattedBonus(bonus)} = ${value}`;
}

/**
 * Описание предупреждения о достигнутом пределе подготовленных: у заклинаний и
 * заговоров он свой, как и плитка, в которой меняют число.
 *
 * Заговоры класса называются поимённо: они готовы всегда, и пока места заняты
 * ими, совет «снимите подготовку» выполнить нечем.
 *
 * @param limit сколько можно держать подготовленными.
 * @param kind вид счёта: заклинания кругов 1+ либо заговоры.
 * @param classCantripNames названия заговоров класса, занимающих место; у
 *   заклинаний кругов не читается.
 * @returns текст тоста.
 */
export function getPreparedSpellsLimitDescription(
  limit: number,
  kind: PreparedSpellKind,
  classCantripNames: string[],
): string {
  const { statFull } = PREPARED_KIND_LABELS[kind];

  const {
    prepared,
    countSeparator,
    unprepareRecord,
    unprepareBookCantrip,
    changeNumber,
    allTakenByClass,
    replaceHint,
    someTakenByClass,
    alwaysPrepared,
    namesSeparator,
  } = PREPARED_LIMIT_PHRASES;

  const reached = `${prepared} ${limit} ${countSeparator} ${limit}`;
  const blockHint = `${changeNumber} «${statFull}»`;

  if (kind !== 'cantrips' || !classCantripNames.length) {
    return `${reached} — ${unprepareRecord} или ${blockHint}.`;
  }

  const cantripNames = classCantripNames.join(namesSeparator);

  // Снимать нечего: значок выданного заговора не нажимается, и совет снять
  // подготовку отправил бы игрока искать пометку, которой нет
  if (classCantripNames.length >= limit) {
    return `${allTakenByClass}: ${cantripNames}. ${replaceHint} или ${blockHint}.`;
  }

  return `${reached} — ${unprepareBookCantrip} или ${blockHint}. ${someTakenByClass} (${cantripNames}) ${alwaysPrepared}.`;
}

/**
 * Названия заговоров класса, которые занимают место в колонке «Заговоры»:
 * выданные умениями класса либо выбранные игроком в мастере. Такой заговор
 * готов всегда и считается целиком. Только явная отметка «Подготавливать не
 * нужно» выводит заговор из счёта: у выдачи до появления флага поля нет, и
 * такой заговор считается.
 *
 * @param character персонаж.
 * @returns названия заговоров класса, идущих в счёт подготовленных.
 */
export function getClassCantripNamesTakingSpace(
  character: Character,
): string[] {
  return getClassGrantedSpells(character)
    .filter(
      (spell) =>
        getSpellPreparedKind(spell) === 'cantrips'
        && spell.alwaysPrepared !== true,
    )
    .map((spell) => spell.name);
}

/**
 * Проставляет пометку заговорам книги, у которых её нет: подготовленным
 * заговор становится, пока в колонке «Заговоры» есть место, остальные ложатся
 * в запас.
 *
 * Без пометки заговоры бывают в двух случаях. Новый заговор, добавленный в
 * книгу, — так он сразу занимает свободное место. И листы, сохранённые, пока
 * заговоры подготовки не знали (с 04.09.2026): значок у заговора тогда не
 * нажимался. Отмеченный раньше заговор держит своё место — поэтому у листа, где
 * игрок уже выбрал свои заговоры из большого запаса, остальные уходят в запас,
 * а лист с одними известными заговорами остаётся целиком подготовленным.
 *
 * @param character персонаж.
 * @returns персонаж с пометкой у каждого заговора книги; тот же объект, если
 * проставлять нечего.
 */
export function settleBookCantripsPrepared(character: Character): Character {
  // Копию выданного заговора книга не показывает (см. `getGrantedCantripUrls`):
  // место в колонке ей не нужно, пометка ляжет, когда выдачи не станет
  const grantedCantripUrls = getGrantedCantripUrls(character);

  const isUnsettled = (spell: CharacterSpell) =>
    getSpellPreparedKind(spell) === 'cantrips'
    && spell.prepared === undefined
    && !grantedCantripUrls.has(spell.url);

  if (!character.spells.some(isUnsettled)) {
    return character;
  }

  const { value: limit, count } = getPreparedSpellsBreakdown(
    character,
    'cantrips',
  );

  let preparedCount = count;

  return {
    ...character,
    spells: character.spells.map((spell) => {
      if (!isUnsettled(spell)) {
        return spell;
      }

      const prepared = limit === null || preparedCount < limit;

      if (prepared) {
        preparedCount += 1;
      }

      return { ...spell, prepared };
    }),
  };
}

/**
 * Разбор одного числа заклинательства: основа (своё число либо расчёт по
 * правилам), свои бонусы, прибавки снаряжения и эффектов, штраф.
 *
 * @param character персонаж.
 * @param ruleValue число по правилам.
 * @param settings настройка числа; нет — считается по правилам.
 * @param target цель прибавок снаряжения и эффектов.
 * @param penalty штраф, снимаемый с итога (истощение у атаки).
 * @returns разбор числа.
 */
function getSpellcastingValueBreakdown(
  character: Character,
  ruleValue: number,
  settings: CharacterSpellcastingValueSettings | undefined,
  target: InventoryBonusTarget,
  penalty: number,
): SpellcastingValueBreakdown {
  const customBase = settings?.base ?? null;

  // Очищенное поле ввода отдаёт NaN: черновик окна считается этой же
  // функцией, и без подстраховки NaN расползся бы по всему предпросмотру.
  const isCustomBase = customBase !== null && Number.isFinite(customBase);
  const base = isCustomBase ? customBase : ruleValue;

  const customBonus = getCustomBonusesValue(character, settings?.bonuses ?? []);

  // Снаряжение и эффекты (жезл боевого мага) ложатся поверх настройки: свой
  // расчёт меняет только то, что лист выводит сам.
  const beforeEffects = base + customBonus;

  const withEffects = getInventoryBonusTotal(
    character,
    [target],
    beforeEffects,
  );

  return {
    ruleValue,
    base,
    isCustomBase,
    customBonus,
    effectBonus: withEffects - beforeEffects,
    penalty,
    value: withEffects - penalty,
  };
}

/**
 * Сложность спасброска и бонус атаки заклинанием одного заклинательства —
 * единственная точка подсчёта: по ней сходятся плитка вкладки, окно настройки,
 * бросок атаки и PDF.
 *
 * По правилам: Сл = 8 + бонус мастерства + модификатор характеристики, атака —
 * то же без восьмёрки. Настройка класса заменяет основу своим числом и
 * добавляет свои бонусы; снаряжение и эффекты прибавляются сверху. Истощение
 * снимается только с атаки: Сл спасброска — не бросок к20.
 *
 * @param character персонаж.
 * @param ability заклинательная характеристика; null — не определена, её
 * модификатор в расчёт не идёт.
 * @param settings настройка заклинательства класса; нет — всё по правилам.
 * @returns оба числа с разбором.
 */
export function getSpellcastingValues(
  character: Character,
  ability: AbilityKey | null,
  settings?: CharacterSpellcastingSettings,
): SpellcastingValues {
  const proficiencyBonus = getCharacterProficiencyBonus(character);

  const abilityModifier = ability ? getAbilityModifier(character, ability) : 0;

  const attackRuleValue = proficiencyBonus + abilityModifier;

  return {
    saveDc: getSpellcastingValueBreakdown(
      character,
      SPELL_SAVE_DC_BASE + attackRuleValue,
      settings?.saveDc,
      { kind: 'spell-save-dc' },
      0,
    ),
    attack: getSpellcastingValueBreakdown(
      character,
      attackRuleValue,
      settings?.attack,
      { kind: 'spell-attack' },
      getExhaustionD20Penalty(character),
    ),
  };
}

/**
 * Настройка одного числа отошла от правил: своё число либо свои бонусы.
 *
 * @param settings настройка числа (может отсутствовать).
 * @returns true — число считается не только по правилам.
 */
export function isChangedSpellcastingValueSettings(
  settings: CharacterSpellcastingValueSettings | undefined,
): boolean {
  return Boolean(
    settings && (settings.base !== null || settings.bonuses.length > 0),
  );
}

/**
 * Приведение настройки одного числа к записи листа: основа — целое в пределах
 * поля, бонусы чистятся так же, как у навыков и спасбросков.
 *
 * @param settings настройка из черновика окна.
 * @param min наименьшая допустимая основа.
 * @param max наибольшая допустимая основа.
 * @returns настройка для записи в лист.
 */
function toStoredSpellcastingValueSettings(
  settings: CharacterSpellcastingValueSettings,
  min: number,
  max: number,
): CharacterSpellcastingValueSettings {
  // Очищенное поле своего числа — это «по правилам», а не ноль: так же его
  // показывает предпросмотр окна (`getSpellcastingValueBreakdown`).
  const base =
    settings.base !== null && Number.isFinite(settings.base)
      ? settings.base
      : null;

  return {
    base: toStoredCustomBase(base, min, max),
    bonuses: toStoredCustomBonuses(settings.bonuses),
  };
}

/**
 * Приведение настройки заклинательства к записи листа. Настройка, целиком
 * совпадающая с правилами, не хранится вовсе: документ листа не обрастает
 * пустыми записями, а старые и новые листы читаются одинаково.
 *
 * @param settings настройка из черновика окна.
 * @returns настройка для записи; undefined — всё по правилам.
 */
export function toStoredSpellcastingSettings(
  settings: CharacterSpellcastingSettings,
): CharacterSpellcastingSettings | undefined {
  const stored: CharacterSpellcastingSettings = {
    saveDc: toStoredSpellcastingValueSettings(
      settings.saveDc,
      SPELL_SAVE_DC_CUSTOM_MIN,
      SPELL_SAVE_DC_CUSTOM_MAX,
    ),
    attack: toStoredSpellcastingValueSettings(
      settings.attack,
      SPELL_ATTACK_CUSTOM_MIN,
      SPELL_ATTACK_CUSTOM_MAX,
    ),
  };

  return isChangedSpellcastingValueSettings(stored.saveDc)
    || isChangedSpellcastingValueSettings(stored.attack)
    ? stored
    : undefined;
}

/**
 * Черновик окна для одного числа заклинательства по записи класса. Своё число
 * подставляется из расчёта по правилам: его чаще правят на пару единиц, чем
 * набирают с нуля. Бонусы копируются — иначе правки уходили бы в лист мимо
 * «Применить».
 *
 * @param settings настройка числа из записи класса.
 * @param ruleValue число по правилам.
 * @returns черновик числа.
 */
export function toSpellcastingValueDraft(
  settings: CharacterSpellcastingValueSettings | undefined,
  ruleValue: number,
): SpellcastingValueDraft {
  const base = settings?.base ?? null;

  return {
    isCustomBase: base !== null,
    base: base ?? ruleValue,
    bonuses: (settings?.bonuses ?? []).map((bonus) => ({ ...bonus })),
  };
}

/**
 * Настройка одного числа из черновика окна: в том же виде, в каком она ляжет
 * в лист (до чистки `toStoredSpellcastingSettings`).
 *
 * @param draft черновик числа.
 * @returns настройка числа.
 */
export function toSpellcastingValueSettings(
  draft: SpellcastingValueDraft,
): CharacterSpellcastingValueSettings {
  return {
    base: draft.isCustomBase ? draft.base : null,
    bonuses: draft.bonuses,
  };
}

/**
 * Подпись расчёта по правилам под галкой своей основы.
 *
 * @param breakdown разбор числа.
 * @param isSigned число — бонус к броску, и знак у него виден всегда.
 * @returns подпись вида «По правилам: 13».
 */
export function getSpellcastingRuleHint(
  breakdown: SpellcastingValueBreakdown,
  isSigned: boolean,
): string {
  const ruleValue = isSigned
    ? getFormattedBonus(breakdown.ruleValue)
    : String(breakdown.ruleValue);

  return `${SHEET_SPELLCASTING_MODAL_LABELS.ruleValuePrefix}${ruleValue}`;
}

/**
 * Делает ли заклинание бросок атаки — по его воздействию из справочника.
 * Правило то же, что у выгрузки в VTTG (`VttgSpellMapper.deliveryType`) и у
 * самого VTTG (`getSpellAttackType`):
 *
 * - автопопадание и лечение бросок попадания не делают;
 * - спасбросок без урона — тоже: исход решает цель;
 * - заданный способ применения решает сам (рукопашная или дальнобойная атака);
 * - без способа решает тип атаки воздействия.
 *
 * @param effect поля воздействия, от которых зависит бросок атаки.
 * @returns true — заклинание атакует.
 */
export function isSpellAttackEffect(effect: SpellAttackEffectFields): boolean {
  if (effect.autoHit) {
    return false;
  }

  const [firstFormula] = effect.damageFormulas;

  if (firstFormula && detectFormulaHealKind(firstFormula)) {
    return false;
  }

  if (effect.savingThrows.length > 0 && !effect.damageFormulas.length) {
    return false;
  }

  if (
    effect.deliveryType
    && SPELL_DELIVERY_TYPES.includes(effect.deliveryType)
  ) {
    return SPELL_ATTACK_ROLL_DELIVERY_TYPES.includes(effect.deliveryType);
  }

  return Boolean(
    effect.attackType && SPELL_ATTACK_TYPES.includes(effect.attackType),
  );
}

/**
 * Бросок атаки заклинанием для строки вкладки: бонус берётся у того
 * заклинательства, от которого заклинание считается. Своя характеристика
 * заклинания (черта, вид) ищется среди строк заклинательства, а без такой
 * строки число считается по правилам от неё; остальные заклинания идут от
 * первой строки — так же, как их урон.
 *
 * @param character персонаж.
 * @param rows строки заклинательства листа.
 * @param spell заклинание.
 * @returns бросок атаки; null — заклинательной характеристики нет, и бросить
 * атаку не от чего.
 */
export function getSpellAttackRoll(
  character: Character,
  rows: SpellcastingClassRow[],
  spell: CharacterSpell,
): SpellAttackRoll | null {
  const title = `${SPELLCASTING_STAT_LABELS.attack.short}: ${spell.name}`;

  const ownAbility = spell.spellcastingAbility;

  if (ownAbility) {
    const ownRow = rows.find((row) => row.ability === ownAbility);

    return {
      title,
      ability: ownAbility,
      modifier:
        ownRow?.attackBonus
        ?? getSpellcastingValues(character, ownAbility).attack.value,
    };
  }

  const primaryRow = rows.find((row) => row.ability !== null);

  return primaryRow?.ability
    ? { title, ability: primaryRow.ability, modifier: primaryRow.attackBonus }
    : null;
}

/**
 * Кнопка «Сотворить» строки заклинания: что сделает нажатие и всё, что для
 * этого нужно. Атакующее заклинание сперва катит атаку, урон — следом, и уже
 * окно урона тратит ячейку, как плитка урона. Лечащее заклинание открывает то
 * же окно с броском лечения. Без урона ячейка тратится сразу.
 * Заговору без атаки и урона сотворение ничего не даёт — кнопки нет.
 *
 * @param spell заклинание вкладки.
 * @param attack бросок атаки; null — заклинание не атакует.
 * @param damage бросок урона или лечения (первая плитка строки); null — их нет.
 * @returns кнопка сотворения; null — делать по нажатию нечего.
 */
export function getSpellCastAction(
  spell: CharacterSpell,
  attack: SpellAttackRoll | null,
  damage: SpellDamageRoll | null,
): SpellCastAction | null {
  const isCantrip = spell.level === CANTRIP_SPELL_LEVEL;

  if (!attack && !damage && isCantrip) {
    return null;
  }

  const steps: string[] = [];

  if (attack) {
    steps.push(
      damage ? SPELL_CAST_LABELS.attackAndDamage : SPELL_CAST_LABELS.attack,
    );
  } else if (damage?.healing) {
    steps.push(SPELL_CAST_LABELS[damage.healing.kind]);
  } else if (damage) {
    steps.push(SPELL_CAST_LABELS.damage);
  }

  steps.push(
    isCantrip
      ? SPELL_CAST_LABELS.cantrip
      : `${SPELL_CAST_LABELS.slotPrefix}${spell.level}${SPELL_CAST_LABELS.slotSuffix}`,
  );

  return {
    request: { level: spell.level, attack, damage },
    tooltip: `${SPELL_CAST_LABELS.label}: ${steps.join(SPELLCASTING_LABEL_SEPARATOR)}`,
    ariaLabel: `${SPELL_CAST_LABELS.label}: ${spell.name}`,
  };
}

/**
 * Заклинательство каждого класса персонажа: по правилам 2024 у мультикласса
 * характеристика своя у каждого класса, поэтому Сл спасброска и бонус атаки
 * считаются порознь. Классы-незаклинатели в строки не попадают — им нечего
 * показывать; исключение — единственный класс листа: без строки блок
 * заклинательства исчез бы вовсе, а игрок мог захотеть задать характеристику
 * вручную.
 *
 * @param character персонаж.
 * @returns строки заклинательства по классам.
 */
export function getSpellcastingRows(
  character: Character,
): SpellcastingClassRow[] {
  const classes = getCharacterClasses(character);

  return classes
    .filter(
      (characterClass) =>
        classes.length === 1 || getClassCasterType(characterClass) !== null,
    )
    .map((characterClass) => {
      const ability = getClassSpellcastingAbility(characterClass);

      const values = getSpellcastingValues(
        character,
        ability,
        characterClass.spellcastingSettings,
      );

      return {
        classUrl: characterClass.url,
        className: characterClass.name,
        ability,
        auto: characterClass.spellcastingAbility === null,
        editable: true,
        abilityModifier: ability ? getAbilityModifier(character, ability) : 0,
        saveDc: values.saveDc.value,
        attackBonus: values.attack.value,
      };
    });
}

/**
 * Строки заклинательства особенностей, чьи заклинания считаются не от класса.
 *
 * Характеристика лежит у самих заклинаний, а не у записи умения: заклинание
 * остаётся на листе само по себе. Поэтому строка заводится по первому
 * заклинанию записи со своей характеристикой — одна на запись, потому что черта
 * задаёт характеристику всем своим заклинаниям сразу.
 *
 * Строка, повторяющая класс с той же характеристикой, не заводится: числа у неё
 * вышли бы те же, а плитка сбивала бы с толку.
 *
 * @param character персонаж.
 * @param classAbilities характеристики классов-заклинателей.
 * @returns строки заклинательства особенностей.
 */
function getFeatureSpellcastingRows(
  character: Character,
  classAbilities: Set<AbilityKey>,
): SpellcastingClassRow[] {
  const taken = new Set(classAbilities);

  const rows: SpellcastingClassRow[] = [];

  for (const feature of character.features) {
    const ability = (feature.spells ?? []).find(
      (spell) => spell.spellcastingAbility,
    )?.spellcastingAbility;

    if (!ability || taken.has(ability)) {
      continue;
    }

    taken.add(ability);

    // Черта настройки не знает: её числа всегда по правилам
    const values = getSpellcastingValues(character, ability);

    rows.push({
      classUrl: feature.id,
      className: feature.name,
      ability,
      auto: false,
      editable: false,
      abilityModifier: getAbilityModifier(character, ability),
      saveDc: values.saveDc.value,
      attackBonus: values.attack.value,
    });
  }

  return rows;
}

/**
 * Разбор заклинательства: сложность спасброска от заклинаний и бонус на
 * попадание атакой заклинанием. Заклинательная характеристика — заданная
 * вручную либо (при null) определяемая по классу. Если характеристика не
 * определена, её модификатор считается нулевым.
 *
 * Сложность спасброска — `8 + бонус мастерства + модификатор характеристики`;
 * бонус атаки — `бонус мастерства + модификатор характеристики` (D&D 2024).
 *
 * Числа верхнего уровня (`saveDc`, `attackBonus`) — у первого класса-заклинателя:
 * ими пользуются PDF и подсказки, где строка одна. Полный разбор мультикласса —
 * в `rows`.
 *
 * @param character персонаж.
 * @returns разбор заклинательства для вкладки и модалки настройки.
 */
export function getSpellcastingBreakdown(
  character: Character,
): SpellcastingBreakdown {
  const classRows = getSpellcastingRows(character);

  // Строки особенностей идут после классовых: числа верхнего уровня берутся у
  // первой строки, и черта класс-заклинатель подменять не должна. А вот класс
  // без заклинательства она обходит: у воина с «Посвящённым в магию» Сл
  // спасброска есть, и брать её больше неоткуда
  const rows = [
    ...classRows,
    ...getFeatureSpellcastingRows(
      character,
      new Set(classRows.flatMap((row) => (row.ability ? [row.ability] : []))),
    ),
  ].sort((left, right) => Number(!left.ability) - Number(!right.ability));

  const proficiencyBonus = getCharacterProficiencyBonus(character);

  const [primaryRow] = rows;

  // Строк нет — заклинательной характеристики у персонажа тоже: её
  // модификатор в подсчёте нулевой.
  const fallbackValues = getSpellcastingValues(character, null);

  return {
    ability: primaryRow?.ability ?? null,
    auto: primaryRow?.auto ?? true,
    abilityModifier: primaryRow?.abilityModifier ?? 0,
    proficiencyBonus,
    saveDc: primaryRow?.saveDc ?? fallbackValues.saveDc.value,
    attackBonus: primaryRow?.attackBonus ?? fallbackValues.attack.value,
    rows,
    prepared: getPreparedSpellsBreakdown(character, 'spells'),
    preparedCantrips: getPreparedSpellsBreakdown(character, 'cantrips'),
  };
}

/**
 * Разбор хранимого значения редактора разметки в узлы для рендера. Значение —
 * JSON-строка массива узлов (`toStoredMarkup`) либо исходник/пустая строка;
 * сегментация повторяет форму хранения: блочные маркеры — узлами, абзацы —
 * строками.
 *
 * @param stored значение модели редактора разметки.
 * @returns узлы описания для `MarkupRender`.
 */
export function parseStoredMarkupNodes(
  stored: string,
): FeatureDescriptionNode[] {
  const sourceText = toMarkupSource(stored);

  const nodes: FeatureDescriptionNode[] = [];

  for (const segment of sourceText.split(/\n{2,}/)) {
    const text = segment.trim();

    if (!text) {
      continue;
    }

    const parsedNodes = parse(text);

    const [firstNode] = parsedNodes;

    if (
      parsedNodes.length === 1
      && isMarkerNode(firstNode)
      && isBlockNode(firstNode)
    ) {
      nodes.push(firstNode);
    } else {
      nodes.push(text);
    }
  }

  return nodes;
}

/**
 * Группа отбора по источнику особенности: подвид попадает в группу вида (свой
 * чип ради подвида ряд отбора не растит), ручная запись — в свои особенности.
 *
 * Черта, выданная умением вида, — всё равно черта: её бейдж и чип — «Черта».
 * Происхождение записи при этом остаётся видовым, чтобы смена вида забирала
 * черту вместе с умением, которое её дало, — поэтому черту узнаём по
 * идентификатору, а не по происхождению. Без этого игрок не находил взятую
 * «Универсальностью» черту среди умений человека и считал, что она не
 * добавилась.
 *
 * @param feature особенность листа.
 * @returns группа отбора вкладки особенностей.
 */
export function getFeatureOriginGroup(
  feature: CharacterFeature,
): FeatureOriginGroup {
  if (feature.origin === 'species' || feature.origin === 'lineage') {
    return getFeatUrlFromFeatureId(feature.id) ? 'feat' : 'species';
  }

  return feature.origin;
}

/**
 * Происхождение, которым подписан бейдж особенности. Черта от умения вида
 * подписана как черта, а не как вид, — откуда она, говорит строка источника в
 * раскрытой записи. Остальные записи подписаны своим происхождением: подвид
 * остаётся подвидом, хотя отбирается вместе с видом.
 *
 * @param feature особенность листа.
 * @returns происхождение для подписи и цвета бейджа.
 */
export function getFeatureBadgeOrigin(
  feature: CharacterFeature,
): FeatureOrigin {
  return getFeatureOriginGroup(feature) === 'feat' ? 'feat' : feature.origin;
}

/**
 * Группы источников, которые вкладка уже показывает: по ним и отбирают. Пустых
 * чипов не бывает — источника, которого нет в списке, нет и в ряду отбора.
 *
 * @param features особенности персонажа.
 * @returns группы источников в порядке чипов.
 */
export function getFeatureOriginGroups(
  features: CharacterFeature[],
): FeatureOriginGroup[] {
  const listGroups = new Set(
    features.map((feature) => getFeatureOriginGroup(feature)),
  );

  return FEATURE_ORIGIN_GROUP_ORDER.filter((originGroup) =>
    listGroups.has(originGroup),
  );
}

/**
 * Особенности, разложенные по источникам: сперва вид с подвидом, затем класс,
 * черты и свои записи — тем же порядком, что и чипы отбора. Внутри источника
 * порядок листа сохранён, поэтому умения класса так и идут по уровням.
 *
 * @param features особенности персонажа.
 * @returns особенности в порядке групп источников.
 */
export function sortFeaturesByOriginGroup(
  features: CharacterFeature[],
): CharacterFeature[] {
  return [...features].sort(
    (left, right) =>
      FEATURE_ORIGIN_GROUP_ORDER.indexOf(getFeatureOriginGroup(left))
      - FEATURE_ORIGIN_GROUP_ORDER.indexOf(getFeatureOriginGroup(right)),
  );
}

/**
 * Проходит ли особенность отбор вкладки: источник — любой из отобранных.
 *
 * @param feature особенность списка.
 * @param filter отбор вкладки особенностей.
 * @returns true — особенность остаётся в списке.
 */
export function matchesFeatureFilter(
  feature: CharacterFeature,
  filter: FeatureTabFilter,
): boolean {
  return (
    !filter.origins.length
    || filter.origins.includes(getFeatureOriginGroup(feature))
  );
}

/**
 * Особенности с переключённым эффектом умения: эффект по идентификатору
 * выключается или включается обратно.
 *
 * Снимок пассивных бонусов записи пересобирается по оставшимся включённым
 * эффектам: числовые изменения лежат в записи отдельно от самого эффекта
 * (считаются один раз, при получении умения), и без пересборки выключенный
 * эффект продолжал бы двигать лист своими прибавками.
 *
 * @param features особенности персонажа.
 * @param featureId идентификатор особенности, которой принадлежит эффект.
 * @param effectId идентификатор переключаемого эффекта.
 * @returns новый список особенностей.
 */
export function withToggledFeatureEffect(
  features: CharacterFeature[],
  featureId: string,
  effectId: string,
): CharacterFeature[] {
  return features.map((feature) => {
    if (feature.id !== featureId || !feature.activeEffects?.length) {
      return feature;
    }

    const activeEffects = feature.activeEffects.map((effect) =>
      effect.id === effectId
        ? { ...effect, disabled: !effect.disabled }
        : effect,
    );

    const bonuses = toInventoryBonusesFromEffects(activeEffects);

    return {
      ...feature,
      activeEffects,
      bonuses: bonuses.length ? bonuses : undefined,
    };
  });
}

/**
 * Идентификатор особенности персонажа по происхождению и URL особенности.
 *
 * @param origin происхождение особенности.
 * @param featureUrl URL особенности из ответа API.
 * @returns устойчивый идентификатор особенности.
 */
export function getCharacterFeatureId(
  origin: FeatureOrigin,
  featureUrl: string,
): string {
  return `${origin}:${featureUrl}`;
}

/**
 * Начало идентификаторов классовых умений одного класса. Ключи умений в
 * справочнике НЕ уникальны между классами (`ispolzovanie-zaklinanij` есть и у
 * паладина, и у волшебника), поэтому в мультиклассе они разнесены по url класса.
 *
 * @param classUrl URL класса.
 * @returns префикс идентификаторов умений класса.
 */
export function getClassFeatureIdPrefix(classUrl: string): string {
  return `${CLASS_FEATURE_ID_PREFIX}${classUrl}:`;
}

/**
 * Идентификатор классового умения.
 *
 * @param classUrl URL класса, который даёт умение.
 * @param featureKey ключ умения из справочника.
 * @returns устойчивый идентификатор умения на листе.
 */
export function getClassFeatureId(
  classUrl: string,
  featureKey: string,
): string {
  return `${getClassFeatureIdPrefix(classUrl)}${featureKey}`;
}

/**
 * Начало идентификаторов производных ресурсов одного класса. Названия колонок
 * таблиц тоже повторяются между классами («Подг. закл.»), поэтому и они
 * разнесены по url класса.
 *
 * @param classUrl URL класса.
 * @returns префикс идентификаторов ресурсов класса.
 */
export function getClassResourceIdPrefix(classUrl: string): string {
  return `${CLASS_RESOURCE_ID_PREFIX}${classUrl}:`;
}

/**
 * Идентификатор производного ресурса класса.
 *
 * @param classUrl URL класса.
 * @param columnName название колонки таблицы прогрессии.
 * @returns устойчивый идентификатор ресурса на листе.
 */
export function getClassResourceId(
  classUrl: string,
  columnName: string,
): string {
  return `${getClassResourceIdPrefix(classUrl)}${columnName}`;
}

/**
 * URL класса, которому принадлежит запись листа; null — класса-владельца у неё
 * нет (черта, вид, предмет, запись игрока).
 *
 * Читается из идентификатора, а не из отдельного поля записи: url класса и так
 * зашит в него — умение лежит под `class:<url>:<ключ>`, ресурс такого умения —
 * под `feat:res:class:<url>:…`, своя колонка таблицы — под `class:res:<url>:…`.
 * Отдельное поле пришлось бы заполнять при каждой пересборке, а листы,
 * сохранённые до него, остались бы без владельца.
 *
 * @param entryId идентификатор записи листа или её ресурса.
 * @returns url класса-владельца; null — записи класс не выдавал.
 */
export function getOwnerClassUrl(entryId: string): string | null {
  const id = entryId.startsWith(FEAT_RESOURCE_ID_PREFIX)
    ? entryId.slice(FEAT_RESOURCE_ID_PREFIX.length)
    : entryId;

  // Приставка ресурса класса длиннее приставки умения и начинается с неё же,
  // поэтому проверяется первой: иначе классом стало бы служебное «res».
  const prefix = id.startsWith(CLASS_RESOURCE_ID_PREFIX)
    ? CLASS_RESOURCE_ID_PREFIX
    : CLASS_FEATURE_ID_PREFIX;

  if (!id.startsWith(prefix)) {
    return null;
  }

  // Разбор тот же, что у `toScopedClassId` в схеме листа, только наоборот: там
  // url класса в идентификатор приписывают, здесь — читают.
  const [classUrl = ''] = id.slice(prefix.length).split(':');

  return classUrl || null;
}

/**
 * Уровень В КЛАССЕ, выдавшем запись листа, — значение токена `@classLevel` в
 * формулах справочника.
 *
 * Записи без класса-владельца берут суммарный уровень персонажа: у своего
 * эффекта листа, предмета, вида и черты уровня в классе нет, и `@classLevel`
 * читается у них как `@level`. Тем же читается уровень пропавшего класса —
 * мультикласс могли снять уже после того, как запись легла на лист.
 *
 * @param character персонаж.
 * @param entryId идентификатор записи листа или её ресурса.
 * @returns уровень в классе-владельце; суммарный уровень — владельца нет.
 */
export function getOwnerClassLevel(
  character: Character,
  entryId: string,
): number {
  const classUrl = getOwnerClassUrl(entryId);

  if (!classUrl) {
    return character.level;
  }

  return (
    getCharacterClasses(character).find(
      (characterClass) => characterClass.url === classUrl,
    )?.level ?? character.level
  );
}

/**
 * Классы персонажа по порядку: основной, затем дополнительные. Мультиклассовые
 * подсчёты (уровень, ячейки, кости хитов) ходят только через эту функцию, чтобы
 * не разбираться с «основной плюс остальные» на каждом месте.
 *
 * @param character персонаж.
 * @returns классы персонажа; пусто — класс не выбран.
 */
export function getCharacterClasses(character: Character): CharacterClass[] {
  return character.characterClass
    ? [character.characterClass, ...character.additionalClasses]
    : [...character.additionalClasses];
}

/**
 * Общий уровень персонажа — сумма уровней его классов (правило D&D).
 *
 * @param classes классы персонажа.
 * @returns общий уровень в границах правил.
 */
export function getTotalClassLevel(classes: CharacterClass[]): number {
  const total = classes.reduce(
    (sum, characterClass) =>
      sum + Math.max(0, Math.trunc(characterClass.level)),
    0,
  );

  return clamp(total, LEVEL_MIN, LEVEL_MAX);
}

/**
 * Извлекает url черты из идентификатора особенности. Обычная черта — `feat:url`,
 * повторяемая — `feat:url:uuid` (у каждой копии свой суффикс). Url черты не
 * содержит двоеточий, поэтому берём сегмент между первым и вторым `:`.
 * Черты, выданные умением записи, лежат под идентификатором самой записи
 * (`class:{featureKey}:fighting-style:{url}`, `class:{featureKey}:{level}:ability-improvement:{url}`,
 * `species:{featureUrl}:feat:{url}`) — иначе их копии не удалялись бы вместе с
 * умением, — поэтому url берётся из хвоста после служебного сегмента.
 *
 * @param featureId идентификатор особенности.
 * @returns url черты или null, если особенность — не черта.
 */
export function getFeatUrlFromFeatureId(featureId: string): string | null {
  for (const segment of CLASS_FEAT_CHOICE_ID_SEGMENTS) {
    const marker = `:${segment}:`;
    const markerIndex = featureId.indexOf(marker);

    if (markerIndex !== -1) {
      return featureId.slice(markerIndex + marker.length);
    }
  }

  if (!featureId.startsWith('feat:')) {
    return null;
  }

  const afterPrefix = featureId.slice('feat:'.length);
  const separatorIndex = afterPrefix.indexOf(':');

  return separatorIndex === -1
    ? afterPrefix
    : afterPrefix.slice(0, separatorIndex);
}

/**
 * Сборка особенностей персонажа из деталей вида и подвида. Выбор игрока
 * подставляется по идентификатору особенности (`origin:url`).
 *
 * Модификаторы и счётчики умения кладутся в запись снимком, как у черты, — но
 * только у умений, уже открытых по уровню: «Драконий полёт» с пятого уровня не
 * должен давать скорость полёта на первом. Владения ведутся тем же правилом
 * (см. `collectSpeciesProficiencies`).
 *
 * Ответы игрока на выборы умения кладутся в запись снимком, как у умения
 * класса: по ним лист находит названный игроком тип урона — «Сопротивление
 * урону» драконорождённого берёт его из выбора «Наследия драконов».
 *
 * @param species деталь вида.
 * @param lineage деталь подвида; null — подвида нет.
 * @param choices выборы игрока по идентификаторам особенностей.
 * @param characterLevel уровень персонажа — по нему открываются умения.
 * @param answers ответы игрока на выборы умений по id выбора.
 * @returns особенности персонажа для вкладки «Особенности».
 */
export function buildCharacterFeatures(
  species: SpeciesSummary,
  lineage: SpeciesSummary | null,
  choices: Record<string, string>,
  characterLevel: number,
  answers: Record<string, string[]> = {},
): CharacterFeature[] {
  const toFeatures = (
    summary: SpeciesSummary,
    origin: FeatureOrigin,
  ): CharacterFeature[] =>
    summary.features.map((feature) => {
      const id = getCharacterFeatureId(origin, feature.url);

      const choice = choices[id]?.trim();
      const isUnlocked = (feature.level ?? 1) <= characterLevel;

      return {
        id,
        name: feature.name,
        description: [...feature.description],
        origin,
        originName: summary.name,
        level: null,
        choice: choice || null,
        // Пассивные прибавки считаются один раз, при выборе вида, — наравне с
        // бонусами надетого снаряжения; условные проверяются по самому эффекту
        // каждый раз заново, поэтому эффекты кладутся рядом, а не вместо
        bonuses: toInventoryBonusesFromEffects(feature.activeEffects),
        activeEffects: feature.activeEffects.length
          ? [...feature.activeEffects]
          : undefined,
        // Список открывается не раньше самого умения: «с 3 уровня» у умения
        // относится и к его заклинаниям
        spellList: withSpellListMinimumLevel(feature.spellList, feature.level),
        ...withSpeciesMechanicsSnapshot(
          isUnlocked ? feature.modifiers : null,
          isUnlocked ? feature.counters : [],
        ),
        ...withChoiceAnswersSnapshot(feature.choices, answers),
      };
    });

  return [
    ...buildSpeciesOwnEffectFeature(species, 'species', answers),
    ...toFeatures(species, 'species'),
    ...(lineage
      ? buildSpeciesOwnEffectFeature(lineage, 'lineage', answers)
      : []),
    ...(lineage ? toFeatures(lineage, 'lineage') : []),
  ];
}

/**
 * Снимок механики для записи листа: поля пишутся, только когда есть что
 * писать, — запись без модификаторов и ресурсов остаётся такой же, какой была
 * до их появления, и снятие вида её не тронет.
 *
 * @param modifiers постоянные модификаторы; null — нет.
 * @param counters ресурсы со счётчиком; пусто — нет.
 * @returns поля снимка для записи особенности.
 */
function withSpeciesMechanicsSnapshot(
  modifiers: CharacterFeatureModifiers | null,
  counters: FeatCounter[],
): Pick<CharacterFeature, 'modifiers' | 'counters'> {
  return {
    ...(modifiers ? { modifiers } : {}),
    ...(counters.length ? { counters: [...counters] } : {}),
  };
}

/**
 * Ответы игрока на выборы записи — полем снимка. Запись без ответов пишется без
 * поля: такой она была и до их появления.
 *
 * @param featureChoices выборы записи.
 * @param answers ответы игрока по id выбора.
 * @returns поле снимка с ответами по ключу выбора либо ничего.
 */
function withChoiceAnswersSnapshot(
  featureChoices: ClassChoice[],
  answers: Record<string, string[]>,
): Pick<CharacterFeature, 'choiceAnswers'> {
  const choiceAnswers = pickChoiceAnswers(featureChoices, answers);

  return Object.keys(choiceAnswers).length ? { choiceAnswers } : {};
}

/**
 * Запись листа под дары самой записи вида или происхождения: эффекты,
 * постоянные модификаторы и счётчики ресурсов.
 *
 * Отдельной записью, а не приписыванием к первому умению: эти дары даёт выбор
 * вида целиком, и у происхождений умений не бывает вовсе — приписать их было бы
 * некуда. Записи нет, когда давать нечего: пустая строка в списке особенностей
 * была бы шумом.
 *
 * @param summary деталь вида или происхождения.
 * @param origin происхождение записи; по умолчанию вид.
 * @param answers ответы игрока на выборы самой записи по id выбора.
 * @returns одна запись листа либо пустой список.
 */
function buildSpeciesOwnEffectFeature(
  summary: SpeciesSummary,
  origin: FeatureOrigin = 'species',
  answers: Record<string, string[]> = {},
): CharacterFeature[] {
  if (
    summary.activeEffects.length === 0
    && !summary.modifiers
    && summary.counters.length === 0
    && !summary.spellList
  ) {
    return [];
  }

  return [
    {
      id: getCharacterFeatureId(origin, `${summary.url}:effects`),
      name: summary.name,
      description: [],
      origin,
      originName: summary.name,
      level: null,
      choice: null,
      bonuses: toInventoryBonusesFromEffects(summary.activeEffects),
      activeEffects: summary.activeEffects.length
        ? [...summary.activeEffects]
        : undefined,
      spellList: summary.spellList ?? undefined,
      ...withSpeciesMechanicsSnapshot(summary.modifiers, summary.counters),
      ...withChoiceAnswersSnapshot(summary.choices, answers),
    },
  ];
}

/**
 * Расширение списка с нижней границей уровня: заклинание без своего уровня
 * открывается вместе с умением, а не раньше него.
 *
 * @param spellList расширение списка умения; null — его нет.
 * @param featureLevel уровень, с которого действует умение; null — с первого.
 * @returns снимок расширения; undefined — записывать нечего.
 */
function withSpellListMinimumLevel(
  spellList: CharacterFeatureSpellList | null,
  featureLevel: number | null,
): CharacterFeatureSpellList | undefined {
  if (!spellList) {
    return undefined;
  }

  if (!featureLevel || featureLevel <= 1) {
    return spellList;
  }

  return {
    ...spellList,
    spells: spellList.spells.map((spell) => ({
      ...spell,
      requiredLevel: Math.max(spell.requiredLevel ?? 1, featureLevel),
    })),
  };
}

/**
 * Сборка особенности персонажа из детали черты раздела «Черты». Категория
 * черты сохраняется как источник особенности (для подсказки на бейдже).
 * Повторяемая черта получает уникальный суффикс в идентификаторе — так копии
 * одной черты не схлопываются дедупом и удаляются/правятся независимо.
 *
 * Механика черты кладётся в запись снимком: прибавка «Крепкого» к максимуму
 * хитов зависит от уровня взятия, поэтому лист обязан помнить и её, и сам
 * уровень — за механикой в справочник он больше не ходит.
 *
 * Выбранные игроком владения попадают в тот же снимок: журнал выдач
 * пересобирается из него, и без этого выбор терялся бы при ближайшей сверке.
 *
 * @param summary деталь черты.
 * @param options параметры взятия черты.
 * @param options.repeatable черту можно брать несколько раз (уникальный id).
 * @param options.level уровень взятия черты; null — уровень неизвестен.
 * @param options.proficiencies владения, выбранные игроком при взятии черты
 *   (см. `collectChosenProficiencies`).
 * @param options.choiceAnswers ответы игрока на выборы черты по ключу выбора.
 * @param options.spells заклинания, выбранные игроком при взятии черты.
 * @param options.abilityIncreases прибавки к характеристикам, которые черта
 *   применяет к листу (см. `getFeatAbilityIncreases`). Не переданы — черта
 *   характеристики не двигает: так берут черту в мастере повышения уровня, где
 *   прибавку считает и применяет он сам.
 * @param options.choice уточнение черты от её источника: предыстория называет
 *   класс «Посвящённого в магию» сама.
 * @param options.spellcastingAbility характеристика заклинаний черты
 *   (см. `getFeatSpellcastingAbility`); не передана — заклинания считаются от
 *   характеристики класса.
 * @param options.origin происхождение записи; по умолчанию «Черта». Той же
 *   сводкой лист собирает собственные дары предыстории — модель у них общая, а
 *   источник разный, и по нему запись снимается при смене предыстории.
 * @param options.originName подпись источника на бейдже; не передана — берётся
 *   категория черты.
 * @returns особенность персонажа с указанным происхождением.
 */
export function buildFeatFeature(
  summary: FeatSummary,
  options: {
    repeatable?: boolean;
    level?: number | null;
    proficiencies?: Partial<GrantedProficiencies>;
    choiceAnswers?: Record<string, string[]>;
    spells?: CharacterSpell[];
    abilityIncreases?: Partial<Record<AbilityKey, number>>;
    /**
     * Класс, названный источником черты: предыстория даёт «Посвящённого в магию
     * (Волшебник)» и отвечает за игрока сама. Пусто — класс не назван.
     */
    choice?: string | null;

    /**
     * Характеристика, от которой считаются заклинания черты. Приходит от
     * вызывающего, а не считается здесь: ответы игрока лежат тут уже по ключу
     * выбора, а найти среди них характеристику можно только по id пикера
     * (см. `getFeatSpellcastingAbility`).
     */
    spellcastingAbility?: AbilityKey | null;

    /**
     * Происхождение записи: «Черта» по умолчанию, «Предыстория» — у собственных
     * даров предыстории. Оно же попадает в идентификатор записи, поэтому дары
     * предыстории не схлопываются с её же чертой происхождения.
     */
    origin?: FeatureOrigin;

    /** Подпись источника; не передана — категория черты. */
    originName?: string;
  } = {},
): CharacterFeature {
  const {
    repeatable = false,
    level = null,
    proficiencies = {},
    choiceAnswers = {},
    spells = [],
    abilityIncreases = {},
    choice = null,
    spellcastingAbility = null,
    origin = 'feat',
    originName = summary.category,
  } = options;

  // Характеристика черты ложится на каждое её заклинание: заклинание остаётся
  // на листе само по себе, и искать по нему черту, чтобы посчитать его атаку,
  // лист не должен.
  //
  // Выбранные игроком заклинания лежат там же, где выдаваемые чертой: все они
  // приходят от одной черты, ею же названной характеристикой и считаются.
  // Расширение списка сюда не идёт: это доступность, а не знание — оно лежит
  // отдельным снимком и показывается в окне добавления заклинаний.
  //
  // Заклинание, у которого характеристика уже своя, её и оставляет: её назвала
  // группа выдачи, а группа старше записи — ради того она и заводится, чтобы
  // один набор заклинаний считался не так, как другой.
  //
  // Характеристику на выбор у группы выдачи игрок назвал своим ответом: она
  // ложится до характеристики черты, потому что группа старше записи.
  const featureSpells = uniqBy(
    [...withGrantedSpellAbilities(summary, choiceAnswers), ...spells].map(
      (spell) =>
        spellcastingAbility && !spell.spellcastingAbility
          ? { ...spell, spellcastingAbility }
          : spell,
    ),
    (spell) => spell.url,
  );

  const baseId = getCharacterFeatureId(origin, summary.url);
  const featureBonuses = toInventoryBonusesFromEffects(summary.activeEffects);

  return {
    id: repeatable ? `${baseId}:${crypto.randomUUID()}` : baseId,
    name: summary.name,
    description: [...summary.description],
    origin,
    originName,
    level,
    choice,
    modifiers: summary.modifiers,
    // Снимок пассивных бонусов из активных эффектов черты. Черта без них
    // пишется без поля — такая запись лист не двигает, как и раньше.
    bonuses: featureBonuses.length ? featureBonuses : undefined,
    // Эффекты остаются и целиком: условная прибавка бонусом не выражается.
    activeEffects: summary.activeEffects.length
      ? [...summary.activeEffects]
      : undefined,
    proficiencies: withChosenProficiencies(
      summary.proficiencies,
      proficiencies,
    ),
    // Копия списка: подготовку игрок снимает прямо в записи, и делить её с
    // деталью справочника, из которой собрана черта, нельзя.
    spells: featureSpells.length ? featureSpells : null,
    // Снимок расширения списка; черта без него пишется без поля
    spellList: summary.spellList ?? undefined,
    // Пустой набор не пишется: у черты без выборов запись остаётся такой же,
    // какой была до их появления.
    choiceAnswers: Object.keys(choiceAnswers).length
      ? choiceAnswers
      : undefined,
    // То же и с прибавками: черта, которая характеристики не поднимает, пишется
    // без поля — и при снятии их не тронет.
    abilityIncreases: Object.keys(abilityIncreases).length
      ? abilityIncreases
      : undefined,
    // Снимок ресурсов: по нему панель пересобирает записи черты, не спрашивая
    // справочник заново. Черта без ресурсов пишется без поля.
    counters: summary.counters.length ? [...summary.counters] : undefined,
  };
}

/**
 * Снимок владений черты с выбранным игроком. Черта могла не выдавать ничего
 * сама — тогда снимок заводится ради одного выбора.
 *
 * @param granted выданные чертой владения; null — черта их не выдаёт.
 * @param chosen владения, выбранные игроком при взятии черты.
 * @returns снимок владений записи умения; null — записывать нечего.
 */
function withChosenProficiencies(
  granted: GrantedProficiencies | null,
  chosen: Partial<GrantedProficiencies>,
): GrantedProficiencies | null {
  const hasChosen = Boolean(
    chosen.skills?.length
    || chosen.expertiseSkills?.length
    || chosen.languages?.length
    || chosen.tools?.length
    || chosen.weaponMasteries?.length
    || chosen.masteryProperties?.length
    || chosen.savingThrows?.length,
  );

  if (!hasChosen) {
    return granted;
  }

  const base: GrantedProficiencies = granted ?? {
    armor: [],
    weapons: [],
    tools: [],
    languages: [],
    skills: [],
    expertiseSkills: [],
    weaponMasteries: [],
    masteryProperties: [],
    savingThrows: [],
  };

  return {
    ...base,
    skills: union(base.skills, chosen.skills ?? []),
    expertiseSkills: union(base.expertiseSkills, chosen.expertiseSkills ?? []),
    languages: union(base.languages, chosen.languages ?? []),
    tools: dedupeToolProficiencies([...base.tools, ...(chosen.tools ?? [])]),
    weaponMasteries: union(base.weaponMasteries, chosen.weaponMasteries ?? []),
    masteryProperties: union(
      base.masteryProperties,
      chosen.masteryProperties ?? [],
    ),
    savingThrows: union(base.savingThrows, chosen.savingThrows ?? []),
  };
}

/**
 * Владения, выбранные игроком при взятии черты, — по видам выбора.
 *
 * Навык, которым персонаж уже владеет, у «Наблюдательного» превращается в
 * компетентность: второе владение по правилам 2024 ничего не даёт, а черта
 * прямо говорит, что делать вместо него.
 *
 * @param choices выборы черты.
 * @param answers ответы игрока по id выбора.
 * @param proficientSkillNames навыки, которыми персонаж уже владеет.
 * @returns выбранные владения для снимка записи умения.
 */
export function collectChosenProficiencies(
  choices: ClassChoice[],
  answers: Record<string, string[]>,
  proficientSkillNames: string[],
): Partial<GrantedProficiencies> {
  const owned = new Set(proficientSkillNames);

  const skills: string[] = [];
  const expertiseSkills: string[] = [];
  const languages: string[] = [];
  const tools: CharacterToolProficiency[] = [];
  const weaponMasteries: string[] = [];
  const masteryProperties: string[] = [];
  const savingThrows: AbilityKey[] = [];

  for (const choice of choices) {
    const values = answers[choice.id] ?? [];

    if (!values.length) {
      continue;
    }

    if (choice.kind === 'weapon-mastery') {
      weaponMasteries.push(...values);

      continue;
    }

    if (choice.kind === 'mastery-property') {
      masteryProperties.push(...values);

      // Приём выбирают, а владеют им через оружие: назвав «Замедление», воин
      // получает мастерство всем оружием с этим приёмом. Без этого выбор
      // оставался бы строчкой в списке и ничего не отмечал.
      weaponMasteries.push(
        ...values.flatMap(
          (name) => WEAPON_NAMES_BY_MASTERY_PROPERTY_NAME[name] ?? [],
        ),
      );

      continue;
    }

    if (choice.kind === 'saving-throw') {
      // Пикер отдаёт название характеристики — журналу нужен её ключ.
      savingThrows.push(
        ...values.flatMap((name) => {
          const key = ABILITY_KEY_BY_LABEL[name];

          return key ? [key] : [];
        }),
      );

      continue;
    }

    if (choice.kind === 'skill-expertise') {
      expertiseSkills.push(...values);

      if (choice.grantsProficiency) {
        skills.push(...values);
      }

      continue;
    }

    if (choice.kind === 'skill-proficiency') {
      for (const name of values) {
        if (choice.expertiseIfProficient && owned.has(name)) {
          expertiseSkills.push(name);
        } else {
          skills.push(name);
        }
      }

      continue;
    }

    if (choice.kind === 'language') {
      languages.push(...values);

      continue;
    }

    if (choice.kind === 'tool') {
      // Ссылки на предмет у выбранного инструмента нет: пул приходит каталогом
      // названий, а лист умеет держать владение и без неё.
      tools.push(...values.map((name) => ({ name, url: null })));
    }
  }

  return {
    skills,
    expertiseSkills,
    languages,
    tools,
    weaponMasteries,
    masteryProperties,
    savingThrows,
  };
}

/**
 * Владения всех выдач одним набором: по нему считается, что на листе держится
 * выдачами, а что отмечено игроком вручную.
 *
 * @param grants записи журнала выдач.
 * @returns объединение выданного по группам; инструменты — по названиям.
 */
function collectGrantedProficiencies(grants: ProficiencyGrant[]): {
  armor: Set<string>;
  weapons: Set<string>;
  tools: Set<string>;
  languages: Set<string>;
  weaponMasteries: Set<string>;
  masteryProperties: Set<string>;
} {
  return {
    armor: new Set(grants.flatMap((grant) => grant.armor)),
    weapons: new Set(grants.flatMap((grant) => grant.weapons)),
    // Инструменты сверяются по названию: ссылка на предмет у одной и той же
    // записи бывает и заполненной, и пустой (свой инструмент игрока).
    tools: new Set(
      grants.flatMap((grant) => grant.tools.map(({ name }) => name)),
    ),
    languages: new Set(grants.flatMap((grant) => grant.languages)),
    // Поля нет у записей журнала, снятых до появления мастерства в выдачах.
    weaponMasteries: new Set(
      grants.flatMap((grant) => grant.weaponMasteries ?? []),
    ),
    // Поля нет у записей журнала, снятых до появления приёмов без оружия.
    masteryProperties: new Set(
      grants.flatMap((grant) => grant.masteryProperties ?? []),
    ),
  };
}

/**
 * Приведение владений листа к новому журналу выдач.
 *
 * Применяется РАЗНИЦА журналов, а не всё выданное: добавляется то, что выдачей
 * стало, снимается то, чем быть перестало, а к остальному лист не притрагивается.
 * Иначе сверка доливала бы всё выданное на каждом шаге и возвращала владение,
 * которое игрок снял в панели, — а он снял его сознательно.
 *
 * Отмеченное игроком вручную не трогается: его в журнале нет. Обратная сторона —
 * владение, которое игрок отметил сам, а потом ровно то же выдал класс или
 * черта, уйдёт вместе с ними: различить эти два случая по одному списку нельзя.
 * Ровно тот же размен уже сделан у выданного снаряжения
 * ({@link applyStartingEquipmentChange}).
 *
 * @param proficiencies владения персонажа.
 * @param previous журнал выдач до изменения.
 * @param next журнал выдач после изменения.
 * @returns владения, согласованные с новым журналом.
 */
export function applyProficiencyGrants(
  proficiencies: CharacterProficiencies,
  previous: ProficiencyGrant[],
  next: ProficiencyGrant[],
): CharacterProficiencies {
  const before = collectGrantedProficiencies(previous);
  const after = collectGrantedProficiencies(next);

  return {
    ...proficiencies,
    armor: applyGrantedNames(proficiencies.armor, before.armor, after.armor),
    weapons: applyGrantedNames(
      proficiencies.weapons,
      before.weapons,
      after.weapons,
    ),
    tools: unionToolProficiencies(
      proficiencies.tools.filter(
        (tool) => !isRevoked(tool.name, before.tools, after.tools),
      ),
      next
        .flatMap((grant) => grant.tools)
        .filter((tool) => !before.tools.has(tool.name)),
    ),
    languages: applyGrantedNames(
      proficiencies.languages,
      before.languages,
      after.languages,
    ),
    weaponMasteries: applyGrantedNames(
      proficiencies.weaponMasteries,
      before.weaponMasteries,
      after.weaponMasteries,
    ),
    masteryProperties: applyGrantedNames(
      proficiencies.masteryProperties,
      before.masteryProperties,
      after.masteryProperties,
    ),
  };
}

/**
 * Список владений после смены журнала: снимается то, что выдачей быть
 * перестало, добавляется то, что выдачей стало.
 *
 * @param items владения группы.
 * @param before выданное до изменения.
 * @param after выданное после изменения.
 * @returns владения группы после сверки.
 */
function applyGrantedNames(
  items: string[],
  before: Set<string>,
  after: Set<string>,
): string[] {
  const kept = items.filter((item) => !isRevoked(item, before, after));

  const added = [...after].filter((item) => !before.has(item));

  return union(kept, added);
}

/**
 * Перестал ли источник выдавать это владение: было в журнале, а в новом его
 * нет. Только такое снимается с листа.
 *
 * @param key название владения (у инструментов — их название).
 * @param before выданное до изменения.
 * @param after выданное после изменения.
 * @returns true — владение снимается.
 */
function isRevoked(
  key: string,
  before: Set<string>,
  after: Set<string>,
): boolean {
  return before.has(key) && !after.has(key);
}

/**
 * Приведение навыков к новому журналу выдач.
 *
 * Навык — не строка в списке владений, а запись со своим уровнем, поэтому
 * правило своё. Как и у владений, применяется РАЗНИЦА журналов: уровень трогают
 * только навыки, ставшие выдачей или переставшие ею быть. Навык, который
 * источник давал и раньше, не трогается вовсе — иначе сверка поднимала бы
 * обратно то, что игрок сознательно сбросил.
 *
 * Ставший выдачей навык поднимается до владения, но только с «нет владения»:
 * половину владения и компетентность источник не трогает — они выше и получены
 * иначе. Ровно так же ведёт себя {@link applySkillProficiencies}.
 *
 * Переставший быть выдачей возвращается на уровень ниже — ровно на тот, с
 * которого источник его поднял: владение уходит в «нет владения»,
 * компетентность возвращается во владение. И только если уровень в точности
 * тот, что источник и дал: поднятое игроком поверх выдачи снятие не отбирает.
 *
 * @param skills навыки персонажа.
 * @param previous журнал выдач до изменения.
 * @param next журнал выдач после изменения.
 * @returns навыки с уровнями, согласованными с журналом.
 */
export function applyGrantedSkills(
  skills: CharacterSkill[],
  previous: ProficiencyGrant[],
  next: ProficiencyGrant[],
): CharacterSkill[] {
  const before = new Set(previous.flatMap((grant) => grant.skills));
  const after = new Set(next.flatMap((grant) => grant.skills));

  const expertiseBefore = new Set(
    previous.flatMap((grant) => grant.expertiseSkills),
  );

  const expertiseAfter = new Set(
    next.flatMap((grant) => grant.expertiseSkills),
  );

  return skills.map((skill): CharacterSkill => {
    // Компетентность идёт первой: она выше владения, и черта, выдавшая оба
    // разом, должна оставить навык на верхнем уровне.
    if (expertiseAfter.has(skill.name) && !expertiseBefore.has(skill.name)) {
      return skill.proficiency === 'expertise'
        ? skill
        : { ...skill, proficiency: 'expertise' };
    }

    if (
      isRevoked(skill.name, expertiseBefore, expertiseAfter)
      && skill.proficiency === 'expertise'
    ) {
      return { ...skill, proficiency: 'proficient' };
    }

    if (after.has(skill.name) && !before.has(skill.name)) {
      return skill.proficiency === 'none'
        ? { ...skill, proficiency: 'proficient' }
        : skill;
    }

    if (
      isRevoked(skill.name, before, after)
      && skill.proficiency === 'proficient'
    ) {
      return { ...skill, proficiency: 'none' };
    }

    return skill;
  });
}

/**
 * Идентификатор источника выдачи для журнала владений.
 *
 * @param kind вид источника.
 * @param key url класса, предыстории или вида либо идентификатор записи умения.
 * @returns идентификатор источника.
 */
export function getProficiencySourceId(
  kind: keyof typeof PROFICIENCY_SOURCE_PREFIXES,
  key: string,
): string {
  return `${PROFICIENCY_SOURCE_PREFIXES[kind]}${key}`;
}

/**
 * Журнал выдач с обновлённой записью источника: прежняя запись заменяется, а
 * пустая выдача (источник ушёл или ничего не даёт) запись убирает.
 *
 * @param grants журнал выдач листа.
 * @param source идентификатор источника.
 * @param granted выданные владения; null — источник ничего не выдаёт.
 * @returns новый журнал выдач.
 */
export function withProficiencyGrant(
  grants: ProficiencyGrant[],
  source: string,
  granted: GrantedProficiencies | null,
): ProficiencyGrant[] {
  const others = grants.filter((grant) => grant.source !== source);

  if (!granted || !hasGrantedProficiencies(granted)) {
    return others;
  }

  return [...others, { ...granted, source }];
}

/**
 * Есть ли в наборе хоть одно владение: пустые записи в журнал не попадают —
 * снимать по ним нечего.
 *
 * @param granted набор выданных владений.
 * @returns true — набор не пуст.
 */
function hasGrantedProficiencies(granted: GrantedProficiencies): boolean {
  return Boolean(
    granted.armor.length
    || granted.weapons.length
    || granted.tools.length
    || granted.languages.length
    || granted.skills.length
    || granted.expertiseSkills.length
    || granted.weaponMasteries.length
    || granted.masteryProperties.length
    || granted.savingThrows.length,
  );
}

/**
 * Постоянные модификаторы листа от черт: записи без снимка механики (умения
 * вида и класса, ручные записи, черты, добавленные до её появления) выпадают.
 *
 * @param features особенности листа.
 * @returns модификаторы черт в порядке записей.
 */
function getFeatureModifiers(
  features: CharacterFeature[],
): CharacterFeatureModifiers[] {
  return features.flatMap((feature) =>
    feature.modifiers ? [feature.modifiers] : [],
  );
}

/**
 * Прибавка к максимуму хитов от одной черты:
 * `flat + perAcquisitionLevel × уровень взятия +
 * perLevelAfterAcquisition × (текущий уровень − уровень взятия)`.
 *
 * Уровень взятия у черты за классовое улучшение характеристик — уровень В
 * КЛАССЕ (`useLevelUpWizard` записывает его вместе с давшим черту умением), а у
 * взятой вручную — общий уровень персонажа. У мультикласса это разные числа, но
 * ни одна размеченная черта разницы не замечает: у «Крепкого»
 * `perAcquisitionLevel` и `perLevelAfterAcquisition` равны, а значит прибавка
 * сводится к `2 × текущий уровень` при любом уровне взятия. Появится черта, где
 * они различаются, — уровень взятия придётся хранить общим, а не классовым.
 *
 * @param feature особенность листа.
 * @param level текущий общий уровень персонажа.
 * @returns прибавка к максимуму хитов от этой черты.
 */
function getFeatureHitPointsBonus(
  feature: CharacterFeature,
  level: number,
): number {
  const hitPoints = feature.modifiers?.hitPoints;

  if (!hitPoints) {
    return 0;
  }

  // Уровень взятия не записан (лист собран до его учёта) — считаем черту
  // взятой сейчас: слагаемое «за уровни после взятия» тогда обнуляется.
  //
  // Выше текущего уровня взятие не поднимается: снятые уровни забирают черты за
  // классовое улучшение характеристик, но не взятую вручную, и без этого предела
  // «Крепкий», взятый на 12 уровне, держал бы +24 и на третьем.
  const acquisitionLevel = Math.min(feature.level ?? level, level);

  const levelsAfter = level - acquisitionLevel;

  return (
    (hitPoints.flat ?? 0)
    + (hitPoints.perAcquisitionLevel ?? 0) * acquisitionLevel
    + (hitPoints.perLevelAfterAcquisition ?? 0) * levelsAfter
  );
}

/**
 * Прибавка к максимуму хитов от всех черт листа. Слагаемое к сумме
 * `health.levelGains`: конвейер своих бонусов (`customBonus`) сюда не годится —
 * он покрывает только броски к20.
 *
 * @param features особенности листа.
 * @param level текущий общий уровень персонажа.
 * @returns суммарная прибавка к максимуму хитов от черт.
 */
function getFeatHitPointsBonus(
  features: CharacterFeature[],
  level: number,
): number {
  return features.reduce(
    (total, feature) => total + getFeatureHitPointsBonus(feature, level),
    0,
  );
}

/**
 * Доведение здоровья до нового вклада черт: максимум и текущие хиты двигаются
 * на разницу между прежней и новой прибавкой. Вызывается всюду, где меняются
 * черты или уровень, — иначе прибавка «Крепкого» либо потерялась бы при
 * пересчёте уровней, либо начислилась дважды.
 *
 * Незаполненное здоровье (нулевой максимум) не трогается — как и в
 * {@link adjustHealthForConstitution}: прибавлять не к чему.
 *
 * @param health здоровье персонажа.
 * @param previous особенности и уровень до изменения.
 * @param next особенности и уровень после изменения.
 * @returns новое здоровье персонажа.
 */
function applyFeatHitPoints(
  health: CharacterHealth,
  previous: Pick<Character, 'features' | 'level'>,
  next: Pick<Character, 'features' | 'level'>,
): CharacterHealth {
  const delta =
    getFeatHitPointsBonus(next.features, next.level)
    - getFeatHitPointsBonus(previous.features, previous.level);

  if (delta === 0 || health.max <= 0) {
    return health;
  }

  // Потолок текущих хитов — итоговый максимум, а он известен только листу
  // целиком: обрезает `withSettledCurrentHitPoints`.
  return {
    ...health,
    max: Math.max(0, health.max + delta),
    current: Math.max(0, health.current + delta),
  };
}

/**
 * Дистанция чувства из механики в единицах листа.
 *
 * Дистанция механики — в футах, как и всё расстояние справочника: на листе
 * единица своя, поэтому переводим тем же коэффициентом, что и скорости.
 *
 * @param range дистанция чувства в футах.
 * @param unit единица измерения на листе.
 * @returns дистанция в единицах листа.
 */
function toVisionDistance(range: number, unit: SpeedUnit): number {
  return round(
    range * SPEED_FEET_RATIO_BY_UNIT[unit],
    SPEED_UNIT_FRACTION_DIGITS,
  );
}

/**
 * Чувства, выданные листу: от какой записи и на какую дистанцию. Считаются и
 * снимки механики особенностей, и активные эффекты записей.
 *
 * Нужны там, где одного итогового числа мало: в редакторе зрения игрок правит
 * своё значение и должен видеть, что дистанция на листе больше не потому, что
 * поле врёт, а потому что чувство пришло от черты или надетого предмета.
 *
 * @param character персонаж.
 * @returns выданные чувства в порядке записей особенностей.
 */
export function getVisionGrants(character: Character): VisionGrant[] {
  const featureGrants = character.features.flatMap((feature) =>
    (feature.modifiers?.senses ?? []).flatMap((sense) => {
      const key = sense.type ? VISION_KEY_BY_FEAT_SENSE[sense.type] : undefined;

      if (!key || !sense.range) {
        return [];
      }

      return [
        {
          key,
          source: feature.name,
          distance: toVisionDistance(sense.range, character.vision.unit),
        },
      ];
    }),
  );

  return [...featureGrants, ...getEffectVisionGrants(character)];
}

/**
 * Иммунитеты к состояниям, выданные активными эффектами.
 *
 * У эффекта для них своё поле, а не флаг: им и пользуются мастерская («Кольцо
 * свободы действий») и шаблоны состояний (Окаменевший даёт иммунитет к
 * Отравлению). Ключи словаря эффектов строчные, а подписи листа лежат по кодам
 * справочника — отсюда приведение к верхнему регистру.
 *
 * @param character персонаж.
 * @returns подписи состояний; пустой список — таких эффектов нет.
 */
export function getEffectConditionImmunities(character: Character): string[] {
  return uniq(
    collectAppliedEffects(character)
      .filter(isSelfAppliedEffect)
      .flatMap((effect) => effect.conditionImmunities ?? [])
      .flatMap((key) => {
        const label = CONDITION_LABELS[key.toUpperCase()];

        return label ? [label] : [];
      }),
  );
}

/**
 * Ключ чувства в словаре эффектов → тип зрения листа. Телепатии в зрении листа
 * нет: она не дистанция обзора, а способ общения, и показывать её в блоке
 * зрения было бы неверно.
 */
const VISION_KEY_BY_EFFECT_SENSE: Record<string, VisionKey> = {
  'sense.darkvision': 'darkvision',
  'sense.blindsight': 'blindsight',
  'sense.tremorsense': 'tremorsense',
  'sense.truesight': 'truesight',
};

/**
 * Чувство, выданное одним изменением эффекта.
 *
 * @param context значения листа, нужные для разбора.
 * @param change изменение эффекта.
 * @param sourceName подпись записи-носителя.
 * @param classLevel уровень в классе записи-носителя — значение `@classLevel`.
 * @returns выданное чувство; null — изменение не про чувство листа либо его
 *   условие сейчас не выполнено.
 */
function toEffectVisionGrant(
  context: EffectComputeContext,
  change: EffectChange,
  sourceName: string,
  classLevel: number,
): VisionGrant | null {
  const key = VISION_KEY_BY_EFFECT_SENSE[change.key];

  if (
    !key
    || (change.condition
      && !matchesArmorCondition(change.condition, context.armor))
  ) {
    return null;
  }

  const range = evaluateEffectFormula(
    context.character,
    change.value,
    classLevel,
  );

  if (range === null || range <= 0) {
    return null;
  }

  return {
    key,
    source: sourceName,
    distance: toVisionDistance(range, context.character.vision.unit),
  };
}

/**
 * Чувства, выданные активными эффектами: очки ночного видения дают тёмное
 * зрение, пока надеты, — у магического предмета это единственный способ его
 * записать, своего поля чувств в его механике нет.
 *
 * Режим изменения здесь не смотрят: чувство задаётся дистанцией, а лист берёт
 * большее из своего и выданного — тем же правилом, что и у черт.
 *
 * @param character персонаж.
 * @returns выданные чувства в порядке записей-носителей.
 */
function getEffectVisionGrants(character: Character): VisionGrant[] {
  const context: EffectComputeContext = {
    character,
    armor: getSheetArmorState(character),
  };

  return getEffectCarriers(character).flatMap(
    ({ source, effects, classLevel }) =>
      effects
        .filter(isSelfAppliedEffect)
        .flatMap((effect) =>
          effect.changes
            .map((change) =>
              toEffectVisionGrant(context, change, source.name, classLevel),
            )
            .filter((grant) => grant !== null),
        ),
  );
}

/**
 * Зрение с учётом чувств, которые дают черты: чувство берётся большим из
 * записанного на листе и выданного чертой — «Отмеченный драконом» даёт тёмное
 * зрение тому, у кого его не было, но не урезает эльфийское.
 *
 * Считается на лету, как и скорость: снимок механики уже лежит в записи умения,
 * и хранить производное значение отдельно незачем.
 *
 * @param character персонаж.
 * @returns зрение с учётом черт.
 */
export function getEffectiveVision(character: Character): CharacterVision {
  const grants = getVisionGrants(character);

  if (!grants.length) {
    return character.vision;
  }

  const vision = { ...character.vision };

  for (const grant of grants) {
    vision[grant.key] = Math.max(vision[grant.key], grant.distance);
  }

  return vision;
}

/**
 * Подписи кодов словаря: незнакомый код отбрасывается — его название всё равно
 * неоткуда взять.
 *
 * @param codes коды словаря из снимка механики.
 * @param labels названия по кодам.
 * @returns названия известных кодов.
 */
function toDictionaryLabels(
  codes: string[] | undefined,
  labels: Record<string, string>,
): string[] {
  return (codes ?? []).flatMap((code) => {
    const label = labels[code];

    return label ? [label] : [];
  });
}

/** Названия типов урона справочника: по ним отсеиваются посторонние ответы. */
const DAMAGE_TYPE_NAME_SET = new Set(DAMAGE_TYPE_NAMES);

/**
 * Защиты по выбору игрока в снимке черты.
 *
 * Список сильнее легаси-поля: справочник пишет их вместе, и разойтись они могут
 * только в снимке, сделанном другим потребителем. Снимок до появления списка
 * содержит одно легаси-поле — оно и разворачивается в ту же форму.
 *
 * @param modifiers снимок постоянных модификаторов черты.
 * @returns защиты по выбору игрока со ссылками на выборы.
 */
function getFeatureDefenseChoices(
  modifiers: CharacterFeatureModifiers,
): FeatureDamageDefenseChoice[] {
  const listed = (modifiers.damage?.defenseChoices ?? []).filter(
    (choice) => !!choice.choiceKey,
  );

  if (listed.length) {
    return listed;
  }

  const legacy = modifiers.damage?.resistanceFromChoiceKey;

  return legacy ? [{ choiceKey: legacy, kind: 'RESISTANCE' }] : [];
}

/**
 * Происхождения, у которых одна запись справочника ложится на лист несколькими
 * умениями: вид, подвид и класс. Только у них выбор и защита по этому выбору
 * бывают в разных умениях.
 */
const MULTI_FEATURE_ORIGINS = new Set<FeatureOrigin>([
  'species',
  'lineage',
  'class',
]);

/**
 * Ответ игрока на выбор по ключу — у самого умения, а если там его нет, у
 * соседних умений той же записи справочника.
 *
 * У драконорождённого тип урона спрашивает «Наследие драконов», а даёт по нему
 * сопротивление соседнее «Сопротивление урону»: ключ выбора общий на запись
 * вида, а не на умение. У черты соседей нет: каждая черта — своя запись, и
 * одинаковый ключ у двух черт ничего не значит.
 *
 * @param features особенности листа.
 * @param feature умение, которому нужен ответ.
 * @param choiceKey ключ выбора.
 * @returns ответ игрока; пусто — на выбор не отвечали.
 */
function getRecordChoiceAnswer(
  features: CharacterFeature[],
  feature: CharacterFeature,
  choiceKey: string,
): string[] {
  const own = feature.choiceAnswers?.[choiceKey];

  if (own?.length || !MULTI_FEATURE_ORIGINS.has(feature.origin)) {
    return own ?? [];
  }

  return features
    .filter(
      (candidate) =>
        candidate.origin === feature.origin
        && candidate.originName === feature.originName,
    )
    .flatMap((candidate) => candidate.choiceAnswers?.[choiceKey] ?? []);
}

/**
 * Типы урона, которые игрок назвал сам, — названиями и одного вида защиты.
 *
 * Ответы лежат в записи уже названиями (их так записал пикер), поэтому
 * переводить нечего — достаточно отбросить те, которых в справочнике типов
 * урона нет: запись черты могли поправить, и ответ остался бы от прежнего
 * выбора.
 *
 * @param features особенности листа.
 * @param kind вид защиты, который даёт выбор.
 * @returns названия выбранных типов урона.
 */
function getChosenDamageDefences(
  features: CharacterFeature[],
  kind: FeatureDamageDefenseKind,
): string[] {
  return features.flatMap((feature) =>
    feature.modifiers
      ? getFeatureDefenseChoices(feature.modifiers)
          .filter((choice) => choice.kind === kind)
          .flatMap((choice) =>
            getRecordChoiceAnswer(features, feature, choice.choiceKey),
          )
          .filter((name) => DAMAGE_TYPE_NAME_SET.has(name))
      : [],
  );
}

/**
 * Защиты, которые дают черты: сопротивления, иммунитеты и уязвимости к урону,
 * иммунитеты к состояниям, новый тип существа и дальность телепатии.
 *
 * Своего понятия для них на листе нет — они целиком приходят из снимков
 * механики, поэтому и собираются на лету. Неизвестные коды отбрасываются: их
 * подпись всё равно неоткуда взять.
 *
 * Тип урона, который назвал игрок, приходит не снимком, а ответом на выбор
 * черты: в наборы механики он лечь не мог — на момент записи черты его ещё не
 * знали.
 *
 * @param features особенности листа.
 * @param unit единица расстояния листа: в ней отдаётся дальность телепатии.
 * @returns защиты от черт; пустые группы означают, что их не выдаёт никто.
 */
export function getFeatDefences(
  features: CharacterFeature[],
  unit: SpeedUnit,
): FeatDefences {
  const modifiers = getFeatureModifiers(features);

  const creatureType = modifiers
    .map((entry) => entry.creatureType)
    .filter((type): type is string => Boolean(type))
    .at(-1);

  return {
    resistances: uniq([
      ...modifiers.flatMap((entry) =>
        toDictionaryLabels(entry.damage?.resistances, DAMAGE_TYPE_LABELS),
      ),
      ...getChosenDamageDefences(features, 'RESISTANCE'),
    ]),
    immunities: uniq([
      ...modifiers.flatMap((entry) =>
        toDictionaryLabels(entry.damage?.immunities, DAMAGE_TYPE_LABELS),
      ),
      ...getChosenDamageDefences(features, 'IMMUNITY'),
    ]),
    vulnerabilities: uniq([
      ...modifiers.flatMap((entry) =>
        toDictionaryLabels(entry.damage?.vulnerabilities, DAMAGE_TYPE_LABELS),
      ),
      ...getChosenDamageDefences(features, 'VULNERABILITY'),
    ]),
    conditionImmunities: uniq(
      modifiers.flatMap((entry) =>
        toDictionaryLabels(entry.conditionImmunities, CONDITION_LABELS),
      ),
    ),
    // Тип существа задаёт последняя такая черта: двух сразу не бывает, а
    // выбирать между ними листу нечем.
    creatureType: creatureType
      ? (CREATURE_TYPE_LABELS[creatureType] ?? creatureType)
      : '',
    // Дальность в механике — в футах, на листе единица своя.
    telepathyRange: round(
      Math.max(0, ...modifiers.map((entry) => entry.telepathyRange ?? 0))
        * SPEED_FEET_RATIO_BY_UNIT[unit],
      SPEED_UNIT_FRACTION_DIGITS,
    ),
  };
}

/**
 * Постоянная прибавка к КД от черт листа.
 *
 * @param features особенности листа.
 * @returns суммарная прибавка к классу доспеха.
 */
function getFeatArmorClassBonus(features: CharacterFeature[]): number {
  return getFeatureModifiers(features).reduce(
    (total, modifiers) => total + (modifiers.armorClassBonus ?? 0),
    0,
  );
}

/**
 * Изменение скоростей чертами, приведённое к единицам листа.
 *
 * Ходьбе черты прибавляют, и прибавки складываются: «Подвижный» (+10) и «Метка
 * пути» (+5) дают +15. Полёт, лазание и плавание черта задаёт числом — это само
 * значение скорости, а не прибавка, поэтому у нескольких черт в зачёт идёт
 * большее. Флаги «равна скорости ходьбы» собираются отдельно: их применяет
 * {@link getGrantedSpeed} уже по посчитанной ходьбе.
 *
 * @param features особенности листа.
 * @param unit единица измерения скоростей листа.
 * @returns изменение скоростей чертами в единицах листа.
 */
function getFeatSpeedModifiers(
  features: CharacterFeature[],
  unit: SpeedUnit,
): FeatSpeedModifiers {
  let walkBonusInFeet = 0;

  const grantedInFeet: Record<FeatGrantedSpeedKey, number> = {
    fly: 0,
    climb: 0,
    swim: 0,
  };

  const equalsWalk: Record<FeatGrantedSpeedKey, boolean> = {
    fly: false,
    climb: false,
    swim: false,
  };

  for (const modifiers of getFeatureModifiers(features)) {
    const { speed } = modifiers;

    if (!speed) {
      continue;
    }

    walkBonusInFeet += speed.walkBonus ?? 0;

    grantedInFeet.fly = Math.max(grantedInFeet.fly, speed.fly ?? 0);
    grantedInFeet.climb = Math.max(grantedInFeet.climb, speed.climb ?? 0);
    grantedInFeet.swim = Math.max(grantedInFeet.swim, speed.swim ?? 0);

    equalsWalk.fly ||= speed.flyEqualsWalk ?? false;
    equalsWalk.climb ||= speed.climbEqualsWalk ?? false;
    equalsWalk.swim ||= speed.swimEqualsWalk ?? false;
  }

  // Складываем в футах и переводим один раз на итог способа передвижения:
  // 0.3 — двоичная дробь, и перевод каждой прибавки порознь дал бы в подписи
  // плитки хвост вида 0.8999999999999999.
  const ratio = SPEED_FEET_RATIO_BY_UNIT[unit];

  return {
    walkBonus: round(walkBonusInFeet * ratio, SPEED_UNIT_FRACTION_DIGITS),
    granted: mapValues(grantedInFeet, (feet) =>
      round(feet * ratio, SPEED_UNIT_FRACTION_DIGITS),
    ),
    equalsWalk,
  };
}

/**
 * Скорость полёта, лазания или плавания с учётом черт. Три источника — своя
 * скорость персонажа, выданная чертой и равенство скорости ходьбы — друг с
 * другом не спорят: в зачёт идёт большее. Иначе черта, дающая полёт «как
 * скорость ходьбы», урезала бы уже имеющиеся крылья.
 *
 * @param value записанная скорость персонажа.
 * @param featSpeed изменение скоростей чертами листа.
 * @param key способ передвижения.
 * @param walk итоговая скорость ходьбы.
 * @returns скорость с учётом черт.
 */
function getGrantedSpeed(
  value: number,
  featSpeed: FeatSpeedModifiers,
  key: FeatGrantedSpeedKey,
  walk: number,
): number {
  return Math.max(
    value,
    featSpeed.granted[key],
    featSpeed.equalsWalk[key] ? walk : 0,
  );
}

/**
 * Свои бонусы скоростей, заведённые чертами листа: прибавку черта даёт только
 * ходьбе («Подвижный» — +10, «Метка пути» — +5), поэтому запертая строка бывает
 * лишь у неё. Полёт, лазание и плавание черта задаёт числом — это не прибавка,
 * и объясняет их {@link getFeatSpeedGrantNotes}.
 *
 * Строки не хранятся в листе, а собираются на показ: их значение зависит от
 * выбранных единиц, и записанное число разошлось бы с настройкой при её смене.
 *
 * @param features особенности листа.
 * @param unit единица измерения скоростей листа.
 * @returns запертые строки бонусов по способам передвижения.
 */
function getFeatSpeedBonuses(
  features: CharacterFeature[],
  unit: SpeedUnit,
): Record<SpeedTypeKey, CharacterCustomBonus[]> {
  const ratio = SPEED_FEET_RATIO_BY_UNIT[unit];

  const walk = features.flatMap<CharacterCustomBonus>((feature) => {
    const walkBonus = feature.modifiers?.speed?.walkBonus ?? 0;

    if (!walkBonus) {
      return [];
    }

    return [
      {
        // Запись хранит все источники разом, поэтому неиспользуемые поля
        // берутся у заготовки новой строки — как у кнопки «Добавить бонус».
        ...NEW_CUSTOM_BONUS,
        id: `${FEAT_CUSTOM_BONUS_ID_PREFIX}${feature.id}`,
        kind: 'flat',
        value: round(walkBonus * ratio, SPEED_UNIT_FRACTION_DIGITS),
        // Пометка — название черты: игрок должен видеть, откуда взялась
        // прибавка, а не безымянную строку.
        label: feature.name,
      },
    ];
  });

  return { walk, burrow: [], climb: [], fly: [], swim: [] };
}

/**
 * Приведение скоростей к записи: очищенное поле ввода отдаёт не число, а
 * значения листа обязаны остаться числами — иначе плитка скорости показала бы
 * «NaN», а в документ уехало бы пустое значение. Дробь не округляется: в метрах
 * скорость вида бывает и половинной.
 *
 * @param speed скорости из черновика окна передвижения.
 * @returns скорости для записи в лист.
 */
export function toStoredSpeed(speed: CharacterSpeed): CharacterSpeed {
  return {
    ...speed,
    values: mapValues(speed.values, (value) =>
      Number.isFinite(value)
        ? clamp(value, SPEED_VALUE_MIN, SPEED_VALUE_MAX)
        : 0,
    ),
  };
}

/**
 * Свои бонусы скоростей для показа в окне передвижения: строки от черт встают
 * впереди своих, а сами свои строки копируются — их правит черновик модалки, и
 * делить записи с листом ему нельзя.
 *
 * @param bonuses свои бонусы скоростей из настроек листа.
 * @param features особенности листа.
 * @param unit единица измерения скоростей листа.
 * @returns бонусы по способам передвижения вместе со строками от черт.
 */
export function withFeatSpeedBonuses(
  bonuses: Record<SpeedTypeKey, CharacterCustomBonus[]>,
  features: CharacterFeature[],
  unit: SpeedUnit,
): Record<SpeedTypeKey, CharacterCustomBonus[]> {
  const fromFeats = getFeatSpeedBonuses(features, unit);

  return mapValues(bonuses, (rows, key) => [
    ...fromFeats[key],
    ...toManualSpeedRows(rows).map((row) => ({ ...row })),
  ]);
}

/**
 * Свои бонусы скоростей без строк от черт: лист хранит только заведённые
 * игроком, а прибавку черты считает сам — записанная, она пошла бы в счёт
 * дважды.
 *
 * @param bonuses бонусы скоростей из черновика окна передвижения.
 * @returns бонусы по способам передвижения без строк от черт.
 */
export function toManualSpeedBonuses(
  bonuses: Record<SpeedTypeKey, CharacterCustomBonus[]>,
): Record<SpeedTypeKey, CharacterCustomBonus[]> {
  return mapValues(bonuses, toManualSpeedRows);
}

/**
 * Строки бонусов одной скорости без заведённых чертой.
 *
 * @param rows строки бонусов одной скорости.
 * @returns строки, заведённые игроком.
 */
function toManualSpeedRows(
  rows: CharacterCustomBonus[],
): CharacterCustomBonus[] {
  return rows.filter((row) => !isFeatCustomBonus(row));
}

/**
 * Пояснения к скоростям, выданным чертами: «Дар совершенного полёта» задаёт
 * полёт числом, а метка дракона приравнивает его к скорости ходьбы. Прибавкой
 * это не описать, поэтому окно передвижения показывает их подписью — иначе поле
 * со своим значением стояло бы в нуле без всякого объяснения.
 *
 * @param features особенности листа.
 * @param speed скорости персонажа (нужны единицы измерения).
 * @returns пояснения к выданным скоростям.
 */
export function getFeatSpeedGrantNotes(
  features: CharacterFeature[],
  speed: CharacterSpeed,
): FeatSpeedGrantNote[] {
  const ratio = SPEED_FEET_RATIO_BY_UNIT[speed.unit];

  const unitLabel = SPEED_UNIT_SHORT_LABELS[speed.unit];

  return features.flatMap<FeatSpeedGrantNote>((feature) =>
    FEAT_GRANTED_SPEED_KEYS.flatMap<FeatSpeedGrantNote>((key) => {
      const granted = feature.modifiers?.speed?.[key] ?? 0;

      const equalsWalk =
        feature.modifiers?.speed?.[FEAT_SPEED_EQUALS_WALK_KEYS[key]] ?? false;

      // Приравнивание к ходьбе сильнее своего числа той же черты: итог
      // считается по ходьбе, и число рядом с ним только сбивало бы с толку.
      if (equalsWalk) {
        return [
          {
            id: `${feature.id}:${key}`,
            key,
            text: `${feature.name} — ${SPEED_TYPE_LABELS[key].toLowerCase()} ${SHEET_SPEED_LABELS.equalsWalk}`,
          },
        ];
      }

      if (!granted) {
        return [];
      }

      return [
        {
          id: `${feature.id}:${key}`,
          key,
          text: `${feature.name} — ${round(granted * ratio, SPEED_UNIT_FRACTION_DIGITS)} ${unitLabel} ${SHEET_SPEED_LABELS.grantedFromFeat}`,
        },
      ];
    }),
  );
}

/**
 * Заведён ли свой бонус чертой листа. Такие записи пересобирает сверка
 * (`withFeatModifiers`), поэтому править и удалять их вручную нечего: правка
 * вернулась бы назад при ближайшей смене черт — форма их и не даёт трогать.
 *
 * @param bonus свой бонус листа.
 * @returns true — запись завела черта.
 */
export function isFeatCustomBonus(bonus: CharacterCustomBonus): boolean {
  return bonus.id.startsWith(FEAT_CUSTOM_BONUS_ID_PREFIX);
}

/**
 * Свои бонусы инициативы, заведённые чертами листа: бонус мастерства по флагу
 * `initiativeProficiencyBonus` («Бдительный» издания 2024) и число по
 * `initiativeBonus` («Бдительный» издания 2014). Черта может давать оба разом —
 * тогда записей у неё две, потому что складываются они, а не заменяют друг
 * друга. Сверка идемпотентна — заведённые чертами записи пересобираются целиком,
 * а добавленные игроком вручную остаются нетронутыми. Вызывается всюду, где
 * меняется список черт.
 *
 * @param bonuses свои бонусы инициативы из настроек листа.
 * @param features особенности листа.
 * @returns свои бонусы инициативы, согласованные с чертами.
 */
function withFeatInitiativeBonuses(
  bonuses: CharacterCustomBonus[],
  features: CharacterFeature[],
): CharacterCustomBonus[] {
  const manual = bonuses.filter((bonus) => !isFeatCustomBonus(bonus));

  const fromFeats = features.flatMap<CharacterCustomBonus>((feature) => {
    const base = {
      // Запись хранит все источники разом, поэтому характеристика нужна и
      // бонусу мастерства, и числу: в счёт она не идёт и ждёт, если игрок
      // переключит источник вручную. Берётся заготовка новой записи — как у
      // кнопки «Добавить бонус».
      ability: NEW_CUSTOM_BONUS.ability,
      classUrl: NEW_CUSTOM_BONUS.classUrl,
      // Пометка источника — название черты: в разборе инициативы игрок должен
      // видеть, откуда взялась прибавка, а не безымянную строку.
      label: feature.name,
    };

    const records: CharacterCustomBonus[] = [];

    if (feature.modifiers?.initiativeProficiencyBonus) {
      records.push({
        ...base,
        id: `${FEAT_CUSTOM_BONUS_ID_PREFIX}${feature.id}`,
        kind: 'proficiency',
        value: 0,
      });
    }

    const flat = feature.modifiers?.initiativeBonus ?? 0;

    if (flat) {
      records.push({
        ...base,
        // Суффикс отличает запись от записи бонуса мастерства той же черты:
        // id без него совпали бы, и вторая прибавка потерялась бы в списке.
        id: `${FEAT_CUSTOM_BONUS_ID_PREFIX}${feature.id}${FEAT_FLAT_INITIATIVE_BONUS_ID_SUFFIX}`,
        kind: 'flat',
        value: flat,
      });
    }

    return records;
  });

  return [...manual, ...fromFeats];
}

/**
 * Записи журнала выдач от черт листа: по записи на каждую черту со снимком
 * владений. Записи прочих источников (класс, предыстория, вид) не трогаются.
 *
 * Журнал — слепок источников: запись пересобирается из снимка на записи умения.
 * Это безопасно ровно потому, что сверка применяет разницу журналов, а не всё
 * выданное: у черты, которая была на листе и осталась, запись до и после
 * одинакова, и ни владений, ни уровней навыков такая сверка не трогает.
 *
 * @param grants журнал выдач листа.
 * @param features особенности листа.
 * @returns журнал, согласованный с чертами.
 */
function withFeatProficiencyGrants(
  grants: ProficiencyGrant[],
  features: CharacterFeature[],
): ProficiencyGrant[] {
  const others = grants.filter(
    (grant) => !grant.source.startsWith(PROFICIENCY_SOURCE_PREFIXES.feature),
  );

  const fromFeatures = features.flatMap<ProficiencyGrant>((feature) =>
    feature.proficiencies
      ? [
          {
            ...feature.proficiencies,
            source: getProficiencySourceId('feature', feature.id),
          },
        ]
      : [],
  );

  return [...others, ...fromFeatures];
}

/**
 * Доведение листа до нового набора черт и уровня.
 *
 * Постоянные модификаторы черт лист хранит по-разному, и сверка нужна не всем.
 * КД и скорости считаются на лету — там слагаемое от черт появляется само.
 * Максимум хитов и значения характеристик, наоборот, хранятся числом и правятся
 * игроком вручную, поэтому их прибавка ведётся разницей: иначе пересчёт уровней
 * или смена класса затёрли бы её, а повторное применение начислило бы дважды.
 * Свои бонусы инициативы и записи журнала выдач пересобираются целиком — эти
 * части сверки идемпотентны.
 *
 * Текущие хиты доводятся последним шагом: и уровень, и особенности меняют
 * прибавку к максимуму хитов (повышение характеристик поднимает Телосложение
 * эффектом), поэтому лист «до» нужен целиком.
 *
 * Вызывать нужно везде, где меняется список особенностей или уровень.
 *
 * @param next лист после изменения.
 * @param previous лист до изменения.
 * @returns лист с согласованной прибавкой черт.
 */
export function withFeatModifiers(
  next: Character,
  previous: Character,
): Character {
  const proficiencyGrants = withFeatProficiencyGrants(
    next.proficiencyGrants,
    next.features,
  );

  const withModifiers: Character = {
    ...next,
    abilities: applyFeatAbilityIncreases(next.abilities, previous, next),
    health: applyFeatHitPoints(next.health, previous, next),
    settings: {
      ...next.settings,
      customInitiativeBonuses: withFeatInitiativeBonuses(
        next.settings.customInitiativeBonuses,
        next.features,
      ),
    },
    proficiencyGrants,
    // Прежний журнал ещё лежит в `next`: черты уже сменились, а записи — нет,
    // поэтому он и служит состоянием «до».
    proficiencies: applyProficiencyGrants(
      next.proficiencies,
      next.proficiencyGrants,
      proficiencyGrants,
    ),
    skills: applyGrantedSkills(
      next.skills,
      next.proficiencyGrants,
      proficiencyGrants,
    ),
    savingThrows: applyGrantedSavingThrows(
      next.savingThrows,
      next.proficiencyGrants,
      proficiencyGrants,
    ),
    classResources: withFeatResources(next.classResources, next.features, next),
  };

  return withSettledCurrentHitPoints(withModifiers, previous);
}

/**
 * Спасброски листа после смены журнала выдач.
 *
 * Как и владения, применяется разница: владение спасброском ставится тому, кому
 * его выдача дала, и снимается у того, у кого выдачей быть перестало. Отмеченное
 * игроком вручную не трогается — его в журнале нет.
 *
 * @param savingThrows спасброски персонажа.
 * @param previous журнал выдач до изменения.
 * @param next журнал выдач после изменения.
 * @returns спасброски, согласованные с новым журналом.
 */
export function applyGrantedSavingThrows(
  savingThrows: CharacterSavingThrow[],
  previous: ProficiencyGrant[],
  next: ProficiencyGrant[],
): CharacterSavingThrow[] {
  const before = new Set(previous.flatMap((grant) => grant.savingThrows ?? []));
  const after = new Set(next.flatMap((grant) => grant.savingThrows ?? []));

  return savingThrows.map((savingThrow) => {
    if (after.has(savingThrow.key)) {
      return savingThrow.proficient
        ? savingThrow
        : { ...savingThrow, proficient: true };
    }

    if (before.has(savingThrow.key) && savingThrow.proficient) {
      return { ...savingThrow, proficient: false };
    }

    return savingThrow;
  });
}

/**
 * Отображаемое название вида с подвидом (например, «Эльф (Высший эльф)»).
 *
 * @param species выбранный вид персонажа.
 * @returns название вида, при наличии — с подвидом в скобках.
 */
export function getSpeciesDisplayName(species: CharacterSpecies): string {
  return species.lineageName
    ? `${species.name} (${species.lineageName})`
    : species.name;
}

/**
 * Схлопывание списка владений для отображения: если есть запись «вся группа»,
 * отдельные виды этой группы из списка убираются.
 *
 * @param proficiencies список владений.
 * @param groups группы каталога владений.
 * @returns список без видов, уже покрытых записью «вся группа».
 */
export function collapseProficiencies(
  proficiencies: string[],
  groups: ProficiencyCatalogGroup[],
): string[] {
  const coveredNames = new Set(
    groups
      .filter((group) => proficiencies.includes(group.all))
      .flatMap((group) => group.items),
  );

  return proficiencies.filter((name) => !coveredNames.has(name));
}

/**
 * Названия владений инструментами — для мест, где ссылка не нужна (PDF, опции
 * выбора в мастерах).
 *
 * @param tools владения инструментами.
 * @returns подписи владений.
 */
export function getToolNames(tools: CharacterToolProficiency[]): string[] {
  return tools.map((tool) => tool.name);
}

/**
 * Подпись инструмента, которого нет в каталоге: API отдаёт названия и с
 * маленькой буквы («инструменты стеклодува»). Регистр остальных слов не
 * трогаем — в названиях встречаются имена собственные.
 *
 * @param name название инструмента из ответа API.
 * @returns название с заглавной первой буквой.
 */
function toDisplayToolName(name: string): string {
  const trimmed = name.trim();

  return trimmed ? `${trimmed[0]?.toUpperCase()}${trimmed.slice(1)}` : trimmed;
}

/**
 * Ключ сопоставления владения инструментом — нормализованное название с учётом
 * устаревших названий каталога. Ключ именно по названию, а не по ссылке: одно и
 * то же владение приходит из класса прозой (без ссылки) и из предыстории
 * разметкой (со ссылкой), и по ссылке они бы не сошлись.
 *
 * @param name название инструмента (владения листа либо записи каталога).
 * @returns ключ для сравнения и дедупликации.
 */
export function getToolProficiencyKey(name: string): string {
  const normalized = normalizeCatalogName(name);

  const alias = TOOL_NAME_ALIASES[normalized];

  return alias ? normalizeCatalogName(alias) : normalized;
}

/**
 * Список владений инструментами без дублей: запись со ссылкой вытесняет такую
 * же без ссылки, поэтому владение, выданное классом по прозе, получает ссылку
 * от предыстории с разметкой.
 *
 * @param tools владения инструментами.
 * @returns владения без повторов.
 */
export function dedupeToolProficiencies(
  tools: CharacterToolProficiency[],
): CharacterToolProficiency[] {
  const merged = new Map<string, CharacterToolProficiency>();

  for (const tool of tools) {
    const key = getToolProficiencyKey(tool.name);

    const existing = merged.get(key);

    if (!existing) {
      merged.set(key, tool);

      continue;
    }

    if (!existing.url && tool.url) {
      merged.set(key, { ...existing, url: tool.url });
    }
  }

  return [...merged.values()];
}

/**
 * Объединение владений инструментами без дублей.
 *
 * @param current владения листа.
 * @param incoming добавляемые владения.
 * @returns объединённый список владений.
 */
export function unionToolProficiencies(
  current: CharacterToolProficiency[],
  incoming: CharacterToolProficiency[],
): CharacterToolProficiency[] {
  return dedupeToolProficiencies([...current, ...incoming]);
}

/**
 * Поиск инструмента в каталоге раздела «Предметы»: сперва по названию (с учётом
 * регистра, `ё` и устаревших названий), затем по ссылке — в ответах API имя и
 * ссылка расходятся независимо друг от друга («Инструменты жестянщика» с url
 * ремонтника; «инструменты стеклодува» с устаревшим url).
 *
 * @param tool владение инструментом (из листа или из ответа API).
 * @param catalog записи каталога инструментов.
 * @returns запись каталога либо undefined, если инструмента на сайте нет.
 */
export function findToolInCatalog(
  tool: CharacterToolProficiency,
  catalog: ToolCatalogEntry[],
): ToolCatalogEntry | undefined {
  const key = getToolProficiencyKey(tool.name);

  const byName = catalog.find(
    (catalogItem) => getToolProficiencyKey(catalogItem.name) === key,
  );

  if (byName) {
    return byName;
  }

  return tool.url
    ? catalog.find((catalogItem) => catalogItem.url === tool.url)
    : undefined;
}

/**
 * Приведение владений к каталогу: найденное берёт название и ссылку с сайта,
 * ненайденное остаётся своим инструментом игрока (без ссылки — описание такому
 * не откроется).
 *
 * @param tools владения инструментами.
 * @param catalog записи каталога инструментов.
 * @returns владения, сверенные с каталогом, без дублей.
 */
export function resolveToolProficiencies(
  tools: CharacterToolProficiency[],
  catalog: ToolCatalogEntry[],
): CharacterToolProficiency[] {
  return dedupeToolProficiencies(
    tools.map((tool) => {
      const catalogItem = findToolInCatalog(tool, catalog);

      return catalogItem
        ? { name: catalogItem.name, url: catalogItem.url }
        : { name: tool.name, url: null };
    }),
  );
}

/**
 * Распознавание характеристик из прозы (например, спасброски класса «Сила и
 * Телосложение» или характеристики предыстории): совпадения ищутся по полным
 * названиям характеристик.
 *
 * @param text строка с названиями характеристик из ответа API.
 * @returns распознанные характеристики.
 */
export function parseAbilityKeys(text: string): AbilityKey[] {
  const normalizedText = text.toLowerCase();

  return ABILITY_ORDER.filter((key) =>
    normalizedText.includes(ABILITY_LABELS[key].toLowerCase()),
  );
}

/**
 * Невыполненное требование мультиклассирования одного класса: значение 13 в его
 * ключевых характеристиках. Соединитель берётся из прозы справочника: при «или»
 * («Ловкость или Сила») хватает одной характеристики, иначе нужны все.
 *
 * @param character персонаж.
 * @param primaryCharacteristics проза ключевых характеристик класса.
 * @returns недостающее («Сила 13 и Харизма 13»); пустая строка — требование
 *   выполнено либо класс его не называет.
 */
function getUnmetClassRequirement(
  character: Character,
  primaryCharacteristics: string,
): string {
  const abilities = parseAbilityKeys(primaryCharacteristics);

  const unmetAbilities = abilities.filter(
    (ability) =>
      getEffectiveAbilityScore(character, ability)
      < MULTICLASS_ABILITY_REQUIREMENT,
  );

  const isAnyEnough = primaryCharacteristics
    .toLowerCase()
    .includes(MULTICLASS_ANY_ABILITY_DELIMITER);

  if (isAnyEnough && unmetAbilities.length < abilities.length) {
    return '';
  }

  return unmetAbilities
    .map(
      (ability) =>
        `${ABILITY_LABELS[ability]} ${MULTICLASS_ABILITY_REQUIREMENT}`,
    )
    .join(
      isAnyEnough
        ? MULTICLASS_ANY_ABILITY_DELIMITER
        : MULTICLASS_ALL_ABILITIES_DELIMITER,
    );
}

/**
 * Подсказка о невыполненных требованиях мультиклассирования (D&D 2024):
 * проверяются и уже взятые классы, и добавляемый.
 *
 * @param character персонаж.
 * @param primaryCharacteristics проза ключевых характеристик каждого класса.
 * @returns текст предупреждения; пустая строка — требования выполнены.
 */
export function getMulticlassRequirementWarning(
  character: Character,
  primaryCharacteristics: string[],
): string {
  const requirements = new Set(
    primaryCharacteristics
      .map((classCharacteristics) =>
        getUnmetClassRequirement(character, classCharacteristics),
      )
      .filter(Boolean),
  );

  if (!requirements.size) {
    return '';
  }

  return `${MULTICLASS_REQUIREMENT_WARNING_PREFIX} ${[...requirements].join(', ')}.`;
}

/**
 * Сегменты прозы владений по группам каталога: сегмент группы тянется от её
 * ключевого слова до упоминания следующей группы. Так уточнение остаётся при
 * своей группе — в «Простое оружие, воинское оружие со свойством лёгкое»
 * «лёгкое» относится только к воинскому.
 *
 * @param normalizedProse строка владений в нижнем регистре.
 * @param groups группы каталога владений.
 * @param keywordsByKey ключевые слова групп по ключу группы.
 * @returns сегмент прозы по ключу группы; групп без упоминания в карте нет.
 */
function getProseSegmentsByGroup(
  normalizedProse: string,
  groups: ProficiencyCatalogGroup[],
  keywordsByKey: Record<string, string[]>,
): Map<string, string> {
  const mentions = groups
    .map((group) => ({
      key: group.key,
      // Math.min пустого списка — Infinity: группа в прозе не упомянута.
      index: Math.min(
        ...(keywordsByKey[group.key] ?? [])
          .map((keyword) => normalizedProse.indexOf(keyword))
          .filter((index) => index >= 0),
      ),
    }))
    .filter((mention) => Number.isFinite(mention.index))
    .sort((first, second) => first.index - second.index);

  return new Map(
    mentions.map((mention, position) => [
      mention.key,
      normalizedProse.slice(
        mention.index,
        mentions[position + 1]?.index ?? normalizedProse.length,
      ),
    ]),
  );
}

/**
 * Сужение группы оружия признаками из прозы: «воинское оружие со свойством
 * фехтовальное или лёгкое» — это не вся группа, а только её оружие с такими
 * свойствами. Признаки одной оси объединяются, оси пересекаются
 * (`WEAPON_TRAIT_AXES`).
 *
 * @param group группа каталога оружия.
 * @param segment сегмент прозы владений этой группы в нижнем регистре.
 * @returns виды оружия группы либо null, если проза группу не сужает.
 */
function narrowWeaponGroupItems(
  group: ProficiencyCatalogGroup,
  segment: string,
): string[] | null {
  const matchedAxes = WEAPON_TRAIT_AXES.map((axis) =>
    axis.filter((trait) =>
      WEAPON_TRAIT_MATCH_KEYWORDS[trait].some((keyword) =>
        segment.includes(keyword),
      ),
    ),
  ).filter((traits) => traits.length > 0);

  if (!matchedAxes.length) {
    return null;
  }

  return group.items.filter((weapon) =>
    matchedAxes.every((traits) =>
      traits.some((trait) => WEAPON_TRAIT_ITEMS[trait].includes(weapon)),
    ),
  );
}

/**
 * Виды группы, названные в прозе поимённо: так разбирается проза без упоминания
 * самой группы («Ручные арбалеты, длинные мечи, рапиры, короткие мечи»).
 *
 * @param group группа каталога владений.
 * @param normalizedProse строка владений в нижнем регистре.
 * @returns виды группы, встреченные в прозе.
 */
function getNamedGroupItems(
  group: ProficiencyCatalogGroup,
  normalizedProse: string,
): string[] {
  return group.items.filter((catalogItem) =>
    normalizedProse.includes(catalogItem.toLowerCase()),
  );
}

/**
 * Сопоставление прозы владений класса с каталогом: упомянутая группа даётся
 * целиком, если её сегмент прозы не сужен признаками (тогда берутся только
 * подходящие виды), а не упомянутая — отдельными видами по вхождению названия.
 *
 * @param prose строка владений из ответа API.
 * @param groups группы каталога владений.
 * @param keywordsByKey ключевые слова групп по ключу группы.
 * @param narrowGroupItems сужение группы по её сегменту прозы (только оружие).
 * @returns список подписей владений для листа.
 */
export function matchProficiencyGroups(
  prose: string,
  groups: ProficiencyCatalogGroup[],
  keywordsByKey: Record<string, string[]>,
  narrowGroupItems?: (
    group: ProficiencyCatalogGroup,
    segment: string,
  ) => string[] | null,
): string[] {
  const normalizedProse = prose.toLowerCase();

  const segmentsByGroup = getProseSegmentsByGroup(
    normalizedProse,
    groups,
    keywordsByKey,
  );

  const matched = groups.flatMap((group) => {
    const segment = segmentsByGroup.get(group.key);

    if (segment === undefined) {
      return getNamedGroupItems(group, normalizedProse);
    }

    // Пустой список сужения — проза назвала признаки, под которые в группе
    // ничего не подходит; вся группа в этом случае всё равно не даётся.
    return narrowGroupItems?.(group, segment) ?? [group.all];
  });

  return [...new Set(matched)];
}

/**
 * Владения бронёй, распознанные из прозы: группа целиком либо виды поимённо.
 *
 * @param prose владения бронёй прозой.
 * @returns подписи владений бронёй для листа.
 */
export function matchArmorProficiencies(prose: string): string[] {
  return matchProficiencyGroups(
    prose,
    ARMOR_PROFICIENCY_GROUPS,
    ARMOR_MATCH_KEYWORDS,
  );
}

/**
 * Владения класса бронёй и оружием, распознанные из прозы ответа (best-effort);
 * распознанное игрок затем правит существующими модалками. Нужен лишь классу,
 * у которого справочник не заявил владений структурой: заявленные (категории,
 * оружие «по свойству») мастер берёт как есть. Инструменты сюда не
 * входят — у них свой каталог с сайта (`matchToolProficiencies`). Уточнённая
 * группа оружия («воинское оружие со свойством фехтовальное или лёгкое» у
 * плута) даётся подходящими видами, а не целиком.
 *
 * @param proficiencyText владения класса прозой (armor/weapon).
 * @param proficiencyText.armor владения бронёй прозой.
 * @param proficiencyText.weapon владения оружием прозой.
 * @returns списки владений по группам листа.
 */
export function matchClassProficiencies(proficiencyText: {
  armor: string;
  weapon: string;
}): { armor: string[]; weapons: string[] } {
  return {
    armor: matchArmorProficiencies(proficiencyText.armor),
    weapons: matchProficiencyGroups(
      proficiencyText.weapon,
      WEAPON_PROFICIENCY_GROUPS,
      WEAPON_MATCH_KEYWORDS,
      narrowWeaponGroupItems,
    ),
  };
}

/**
 * Разбиение прозы владений инструментами на отдельные упоминания: «Воровские
 * инструменты, Инструменты ремонтника и один тип ремесленных инструментов» —
 * три записи, из которых последняя окажется выбором.
 *
 * @param prose проза владений инструментами.
 * @returns непустые фрагменты прозы.
 */
function splitToolProse(prose: string): string[] {
  return prose
    .split(/[,;.]|\sи\s/i)
    .map((segment) => segment.trim())
    .filter(Boolean);
}

/**
 * Инструмент каталога, названный во фрагменте прозы. Приоритет строгий: сперва
 * точное совпадение названия, затем вхождение — во фрагменте бывает лишнее
 * («владение инструментами ремонтника»). Из нескольких вхождений берётся самое
 * длинное название: короткое («Виола») иначе перебило бы более точное.
 *
 * @param segment фрагмент прозы владений.
 * @param catalog записи каталога инструментов.
 * @returns запись каталога либо undefined, если инструмент не назван.
 */
function findToolInProseSegment(
  segment: string,
  catalog: ToolCatalogEntry[],
): ToolCatalogEntry | undefined {
  const segmentKey = getToolProficiencyKey(segment);

  const exactMatch = catalog.find(
    (toolEntry) => getToolProficiencyKey(toolEntry.name) === segmentKey,
  );

  if (exactMatch) {
    return exactMatch;
  }

  const normalized = normalizeCatalogName(segment);

  return catalog
    .filter((toolEntry) =>
      normalized.includes(normalizeCatalogName(toolEntry.name)),
    )
    .sort((first, second) => second.name.length - first.name.length)
    .at(0);
}

/**
 * Фиксированные владения инструментами из прозы класса. Каждый фрагмент, не
 * похожий на выбор, ищется в каталоге сайта; ненайденное становится своим
 * инструментом (без ссылки), чтобы владение не потерялось.
 *
 * @param prose проза владений инструментами (`proficiency.tool`).
 * @param catalog записи каталога инструментов.
 * @returns владения инструментами для листа.
 */
export function matchToolProficiencies(
  prose: string,
  catalog: ToolCatalogEntry[],
): CharacterToolProficiency[] {
  const matched: CharacterToolProficiency[] = [];

  for (const segment of splitToolProse(stripMarkupMarkers(prose))) {
    if (isToolChoiceProse(segment)) {
      continue;
    }

    const catalogItem = findToolInProseSegment(segment, catalog);

    matched.push(
      catalogItem
        ? { name: catalogItem.name, url: catalogItem.url }
        : { name: toDisplayToolName(segment), url: null },
    );
  }

  return dedupeToolProficiencies(matched);
}

/**
 * Значение колонки таблицы прогрессии на заданном уровне: берётся запись с
 * наибольшим уровнем, не превышающим текущий.
 *
 * @param column колонка таблицы прогрессии.
 * @param level уровень персонажа.
 * @returns значение колонки; null — записи для уровня нет.
 */
function getColumnValueAtLevel(
  column: ClassTableColumn,
  level: number,
): string | null {
  let value: string | null = null;
  let bestLevel = 0;

  for (const entry of column.scaling) {
    if (entry.level <= level && entry.level >= bestLevel) {
      bestLevel = entry.level;
      value = entry.value;
    }
  }

  return value;
}

/**
 * Вывод отмеченных ресурсов класса из таблицы прогрессии. Значение на текущем
 * уровне должно быть целым числом в допустимом диапазоне. Значения игрок затем
 * правит вручную.
 *
 * @param classUrl URL класса — названия колонок повторяются между классами.
 * @param table таблица прогрессии класса.
 * @param level уровень персонажа В ЭТОМ классе.
 * @returns ресурсы класса с устойчивыми идентификаторами.
 */
export function deriveClassResources(
  classUrl: string,
  table: ClassTableColumn[],
  level: number,
): CharacterClassResource[] {
  const resources: CharacterClassResource[] = [];

  for (const column of table) {
    if (column.resourceRecovery === 'NONE') {
      continue;
    }

    const value = getColumnValueAtLevel(column, level)?.trim();

    if (!value || !INTEGER_VALUE_PATTERN.test(value)) {
      continue;
    }

    const max = Number(value);

    if (max < 1 || max > RESOURCE_COUNT_MAX) {
      continue;
    }

    // Таблица класса знает только вид отдыха, поэтому ресурс возвращается
    // целиком: точные порции игрок задаёт в настройке ресурсов сам.
    const shortRestMode: ResourceRecoveryMode =
      column.resourceRecovery === 'SHORT_REST' ? 'all' : 'none';

    resources.push({
      id: getClassResourceId(classUrl, column.name),
      name: column.name,
      shortLabel: column.name.slice(0, RESOURCE_SHORT_LABEL_MAX_LENGTH),
      shortRest: { mode: shortRestMode, amount: RESOURCE_RECOVERY_AMOUNT_MIN },
      longRest: { mode: 'all', amount: RESOURCE_RECOVERY_AMOUNT_MIN },
      current: max,
      max,
    });
  }

  return resources;
}

/**
 * Приведение узла разметки класса (`RenderNode`) к массиву узлов описания
 * особенности: строка и одиночный узел заворачиваются в массив.
 *
 * @param node узел описания из ответа класса.
 * @returns узлы описания для листа.
 */
export function toDescriptionNodes(node: RenderNode): FeatureDescriptionNode[] {
  return Array.isArray(node) ? [...node] : [node];
}

/**
 * Ответы игрока на выборы умений класса — то, чего у самой записи справочника
 * нет и быть не может.
 *
 * Ходит отдельным параметром, а не полем сводки: сводка приходит из каталога и
 * одинакова у всех персонажей, а ответы свои у каждого.
 */
export interface ClassFeatureAnswers {
  /** Ответы по id выбора; пусто — игрок ещё не отвечал. */
  answers: Record<string, string[]>;

  /**
   * Навыки, которыми персонаж уже владеет. Нужны выбору, который превращается
   * в компетентность, если владение уже есть.
   */
  proficientSkillNames: string[];
}

/**
 * Сборка классовых особенностей персонажа из деталей класса и подкласса.
 * Берутся особенности с уровнем не выше уровня персонажа: базовый класс даёт
 * особенности без пометки подкласса, подкласс — с пометкой. Дубли по ключу
 * отбрасываются. Выбор игрока подставляется по идентификатору особенности
 * (`class:<url класса>:<ключ>`).
 *
 * @param base деталь базового класса.
 * @param subclass деталь подкласса; null — подкласс не выбран.
 * @param level уровень персонажа В ЭТОМ классе.
 * @param choices выборы игрока по идентификаторам особенностей.
 * @returns классовые особенности для вкладки «Особенности».
 */
export function buildClassFeatures(
  base: ClassSummary,
  subclass: ClassSummary | null,
  level: number,
  choices: Record<string, string>,
  answers?: ClassFeatureAnswers,
): CharacterFeature[] {
  return collectClassFeatures(
    base,
    subclass,
    (featureLevel) => featureLevel <= level,
    choices,
    answers,
  );
}

/**
 * Примета выборов заклинаний записи: их идентификаторы одной строкой.
 *
 * Выбор заклинания появляется вместе со взятым вариантом умения («Маг»
 * первобытного порядка друида), поэтому пул грузится по его появлению, а не
 * один раз на загрузке записи. Наблюдать за самими выборами нечем: список
 * пересобирается на каждый ответ игрока, и вотчер по нему срабатывал бы
 * вхолостую — строка же меняется только вместе с набором выборов.
 *
 * @param choices выборы, которые мастер спрашивает сейчас.
 * @returns строка-примета; пусто — выборов заклинаний нет.
 */
export function getSpellChoicesKey(choices: ClassChoice[]): string {
  return choices
    .filter((choice) => choice.kind === 'spell')
    .map((choice) => choice.id)
    .join('|');
}

/**
 * Записи умений с заклинаниями, которые игрок выбрал в их выборах.
 *
 * Заклинание кладётся на саму запись умения, а не в общий список листа:
 * дополнительный заговор «Мага» персонаж знает, пока у него есть первобытный
 * порядок друида, — снятие класса забирает заговор вместе с умением, как и
 * выданное умением заклинание. Выбранное заклинание персонаж знает, но готовит
 * сам: пометку ставит игрок, и она занимает место среди подготовленных
 * (см. `takesPreparationSpace`).
 *
 * @param features записи умений листа.
 * @param spellsByFeatureId выбранные заклинания по идентификатору умения.
 * @returns записи умений с добавленными заклинаниями.
 */
export function withChosenFeatureSpells(
  features: CharacterFeature[],
  spellsByFeatureId: Record<string, CharacterSpell[]>,
): CharacterFeature[] {
  return features.map((feature) => {
    const granted = feature.spells ?? [];

    const known = new Set(granted.map((spell) => spell.url));

    // Заклинание, которое умение и так выдаёт, вторым разом не заводится:
    // выбрать его игрок может, а записей в списке всё равно одна
    const added = (spellsByFeatureId[feature.id] ?? []).filter(
      (spell) => !known.has(spell.url),
    );

    return added.length
      ? { ...feature, spells: [...granted, ...added] }
      : feature;
  });
}

/**
 * Заклинания «весь список класса» умения, открытые на этом уровне класса: из
 * них игрок выбирает, если берёт список не целиком. Одноимённые записи
 * справочника (заклинание без суффикса источника и с ним) идут одной строкой —
 * пикер различает варианты по названию.
 *
 * @param spells заклинания умения из детали класса.
 * @param classLevel уровень В КЛАССЕ.
 * @param maxSpellLevel старший круг, который даёт таблица ячеек класса.
 * @returns заклинания списка, до которых класс дорос.
 */
export function getClassListSpellPool(
  spells: CharacterSpell[] | null,
  classLevel: number,
  maxSpellLevel: number,
): CharacterSpell[] {
  return uniqueSpellsByName(
    (spells ?? []).filter(
      (spell) =>
        spell.fromClassList === true
        && (!spell.requiredLevel || spell.requiredLevel <= classLevel)
        && (!spell.limitedBySlots || spell.level <= maxSpellLevel),
    ),
  );
}

/**
 * Запись умения, у которого игрок выбирает заклинания списка сам: список класса
 * с записи уходит, остаются перечисленные умением заклинания. Выбранное
 * кладёт {@link withChosenFeatureSpells} — уже после, иначе оно сочлось бы
 * повтором списка и не легло.
 *
 * @param feature запись умения, собранная из детали класса.
 * @returns запись без списка класса и с отметкой режима.
 */
export function withChosenClassSpellList(
  feature: CharacterFeature,
): CharacterFeature {
  const spells = (feature.spells ?? []).filter((spell) => !spell.fromClassList);

  return {
    ...feature,
    classSpellListMode: 'chosen',
    spells: spells.length ? spells : null,
  };
}

/**
 * Выбранные игроком заклинания списка записями листа. Пометка списка
 * снимается: выбранное — уже не «весь список», и пересборка умения в режиме
 * выбора его не уберёт.
 *
 * @param pool заклинания списка, из которых выбирали.
 * @param names названия выбранных заклинаний (значения пикера).
 * @returns выбранные заклинания.
 */
export function toChosenClassListSpells(
  pool: CharacterSpell[],
  names: string[],
): CharacterSpell[] {
  const chosen = new Set(names);

  return pool
    .filter((spell) => chosen.has(spell.name))
    .map((spell) => ({ ...spell, fromClassList: false }));
}

/**
 * Проверка режима «весь список класса»: переключатель отдаёт его
 * нетипизированным.
 *
 * @param value значение из переключателя.
 * @returns true — значение является режимом списка.
 */
export function isClassSpellListMode(
  value: unknown,
): value is ClassSpellListMode {
  return value === 'all' || value === 'chosen';
}

/**
 * Ключ добора списка класса в черновике шага мастера повышения: у каждого
 * уровня свой, иначе ответы двух шагов легли бы друг на друга.
 *
 * @param featureId идентификатор умения на листе.
 * @param classLevel уровень В КЛАССЕ, на котором добирают.
 * @returns ключ ответа.
 */
export function getClassSpellListPickId(
  featureId: string,
  classLevel: number,
): string {
  return `${featureId}:${CLASS_SPELL_LIST_PICK_ID_SEGMENT}-${classLevel}`;
}

/**
 * Принадлежит ли ключ ответа добору списка класса, а не выбору умения.
 *
 * @param choiceId ключ ответа в черновике шага.
 * @returns `true` — это добор списка класса.
 */
export function isClassSpellListPickId(choiceId: string): boolean {
  return choiceId.includes(`:${CLASS_SPELL_LIST_PICK_ID_SEGMENT}-`);
}

/**
 * Пояснение поля выбора из списка класса: что станет с выбранным и сколько
 * готовят по таблице.
 *
 * @param lead первая фраза пояснения.
 * @param preparedHint сколько готовят по таблице; пусто — таблица не считает.
 * @returns пояснение одной строкой.
 */
export function getClassSpellListExplanation(
  lead: string,
  preparedHint: string,
): string {
  return preparedHint ? `${lead} ${preparedHint}` : lead;
}

/**
 * Пояснение к выбору заклинаний списка: сколько по таблице класса готовят на
 * этом уровне. Выбирать можно и больше — подготовленных всё равно столько.
 *
 * @param scaling прогрессия подготовленных заклинаний класса.
 * @param classLevel уровень В КЛАССЕ.
 * @returns строка пояснения; пусто — таблица подготовку не считает.
 */
export function getClassSpellListPreparedHint(
  scaling: PreparedSpellsScaling[],
  classLevel: number,
): string {
  const prepared = getPreparedSpellsAtLevel(scaling, classLevel);

  return prepared === null
    ? ''
    : CLASS_SPELL_LIST_LABELS.preparedHint.replace(
        '{prepared}',
        String(prepared),
      );
}

/**
 * Добор заклинаний «весь список класса» на уровне, который берут: у умений,
 * где игрок выбирает список сам, — если на этом уровне открывается новый круг
 * либо растёт число подготовленных. В пуле только то, чего на записи умения
 * ещё нет и что не выбрано на прошлых шагах.
 *
 * @param context класс, уровень и записи листа.
 * @returns доборы шага; пусто — предлагать нечего.
 */
export function getLevelClassSpellListPicks(
  context: ClassSpellListPickContext,
): LevelUpClassSpellListPick[] {
  const { classLevel, casterType, preparedSpells, takenNames } = context;

  const maxSpellLevel = getCasterMaxSpellLevel(casterType, classLevel);

  const isCircleOpening =
    maxSpellLevel > getCasterMaxSpellLevel(casterType, classLevel - 1);

  const isPreparedGrowing =
    (getPreparedSpellsAtLevel(preparedSpells, classLevel) ?? 0)
    > (getPreparedSpellsAtLevel(preparedSpells, classLevel - 1) ?? 0);

  const preparedHint = getClassSpellListPreparedHint(
    preparedSpells,
    classLevel,
  );

  return [
    ...context.base.features,
    ...(context.subclass?.features ?? []),
  ].flatMap((summary) => {
    const featureId = getClassFeatureId(context.classUrl, summary.key);

    const storedFeature = context.features.find(
      (feature) =>
        feature.id === featureId && feature.classSpellListMode === 'chosen',
    );

    if (!storedFeature || summary.level > classLevel) {
      return [];
    }

    const pool = getClassListSpellPool(
      summary.spells,
      classLevel,
      maxSpellLevel,
    );

    // Круг бывает задан у группы уровнем, а не ячейками: тогда о новом круге
    // говорит сама выдача, открывшаяся ровно на этом уровне
    const isListOpening = pool.some(
      (spell) => spell.requiredLevel === classLevel,
    );

    if (!isCircleOpening && !isPreparedGrowing && !isListOpening) {
      return [];
    }

    const knownUrls = new Set(
      (storedFeature.spells ?? []).map((spell) => spell.url),
    );

    const availableSpells = pool.filter(
      (spell) => !knownUrls.has(spell.url) && !takenNames.has(spell.name),
    );

    if (!availableSpells.length) {
      return [];
    }

    return [
      {
        id: getClassSpellListPickId(featureId, classLevel),
        featureId,
        featureName: summary.name,
        pool: availableSpells,
        options: toSpellPickerOptions(availableSpells),
        preparedHint,
      },
    ];
  });
}

/**
 * Ключ ответа замены заклинания в черновике шага мастера повышения: у каждого
 * уровня свой, иначе замены двух шагов легли бы друг на друга.
 *
 * @param choiceId идентификатор исходного выбора заклинаний.
 * @param side что спрашивает ответ: что убрать или что взять взамен.
 * @param classLevel уровень В КЛАССЕ, на котором заменяют.
 * @returns ключ ответа.
 */
export function getChoiceSpellSwapId(
  choiceId: string,
  side: keyof typeof CHOICE_SPELL_SWAP_ID_SEGMENTS,
  classLevel: number,
): string {
  return `${choiceId}:${CHOICE_SPELL_SWAP_ID_SEGMENTS[side]}-${classLevel}`;
}

/**
 * Принадлежит ли ключ ответа «что убрать» замены заклинания.
 *
 * @param choiceId ключ ответа в черновике шага.
 * @returns `true` — это ответ «что убрать».
 */
export function isChoiceSpellSwapRemoveId(choiceId: string): boolean {
  return choiceId.includes(`:${CHOICE_SPELL_SWAP_ID_SEGMENTS.remove}-`);
}

/**
 * Замены заклинаний на уровне, который берут: у умений, взятых раньше, чей
 * выбор заклинаний разрешает менять одно на уровень («Магические открытия»
 * барда), — если выбор уже сделан.
 *
 * @param context класс, уровень и записи листа.
 * @returns замены шага; пусто — заменять нечего.
 */
export function getLevelChoiceSpellReplacements(
  context: ChoiceSpellReplacementContext,
): LevelUpChoiceSpellReplacement[] {
  const { classLevel } = context;

  return [
    ...context.base.features,
    ...(context.subclass?.features ?? []),
  ].flatMap((summary) => {
    // На уровне, где умение пришло, выбор только делают — менять ещё нечего
    if (summary.level >= classLevel) {
      return [];
    }

    const featureId = getClassFeatureId(context.classUrl, summary.key);

    const storedFeature = context.features.find(
      (feature) => feature.id === featureId,
    );

    if (!storedFeature) {
      return [];
    }

    return summary.choices.flatMap((choice) => {
      if (choice.kind !== 'spell' || !choice.rechooseOnLevelUp) {
        return [];
      }

      // Ключ выбора — хвост id после адреса записи, как в `pickChoiceAnswers`
      const choiceKey = choice.id.slice(choice.id.lastIndexOf(':') + 1);

      const knownNames = new Set(storedFeature.choiceAnswers?.[choiceKey]);

      const knownSpells = (storedFeature.spells ?? []).filter(
        (spell) =>
          knownNames.has(spell.name) && !context.removedNames.has(spell.name),
      );

      if (!knownSpells.length) {
        return [];
      }

      return [
        {
          featureId,
          featureName: summary.name,
          choiceKey,
          removeId: getChoiceSpellSwapId(choice.id, 'remove', classLevel),
          removeOptions: toSpellPickerOptions(knownSpells),
          takeChoice: {
            ...choice,
            id: getChoiceSpellSwapId(choice.id, 'take', classLevel),
            count: 1,
          },
        },
      ];
    });
  });
}

/**
 * Записи умений с применёнными заменами заклинаний: убранное уходит с записи и
 * из ответа игрока, взятое ложится на его место. Ответ меняется вместе с
 * заклинанием — по нему следующий уровень предложит новую замену.
 *
 * @param features записи умений.
 * @param swaps выбранные замены.
 * @returns записи с заменами; записи без замен — те же объекты.
 */
export function withSwappedChoiceSpells(
  features: CharacterFeature[],
  swaps: ChoiceSpellSwap[],
): CharacterFeature[] {
  return features.map((feature) =>
    swaps
      .filter((swap) => swap.featureId === feature.id)
      .reduce<CharacterFeature>((result, swap) => {
        const answers = result.choiceAnswers?.[swap.choiceKey] ?? [];

        return {
          ...result,
          spells: [
            ...(result.spells ?? []).filter(
              (spell) => spell.name !== swap.removeName,
            ),
            swap.spell,
          ],
          choiceAnswers: {
            ...result.choiceAnswers,
            [swap.choiceKey]: answers.map((name) =>
              name === swap.removeName ? swap.spell.name : name,
            ),
          },
        };
      }, feature),
  );
}

/**
 * Классовые особенности ровно указанного уровня: базовый класс даёт свои,
 * выбранный подкласс — свои. Нужны мастеру повышения уровня, который выдаёт
 * умения по шагу на уровень.
 *
 * @param base деталь базового класса.
 * @param subclass деталь подкласса; null — подкласс не выбран.
 * @param level уровень, умения которого нужны.
 * @param choices выборы игрока по идентификаторам особенностей.
 * @returns особенности этого уровня.
 */
export function buildLevelClassFeatures(
  base: ClassSummary,
  subclass: ClassSummary | null,
  level: number,
  choices: Record<string, string>,
  answers?: ClassFeatureAnswers,
): CharacterFeature[] {
  return collectClassFeatures(
    base,
    subclass,
    (featureLevel) => featureLevel === level,
    choices,
    answers,
    // Умение пересобирается и на уровне, где открывается ещё одна ступень его
    // выбора: воззвания колдун берёт умением первого уровня, а на втором
    // выбирает ещё два — без пересборки ответу этого уровня некуда лечь.
    // Мастер повышения уровня показывает такое умение по тому же правилу
    // ({@link getLevelFeatureRows}).
    // Так же — на уровне, где игрок заменил вариант: строка умения и записи
    // вариантов собираются из итогового набора, и без пересборки замена на
    // листе не появилась бы
    (summary) =>
      summary.level === level
      || hasFeatureChoiceAtLevel(summary, level)
      || hasOptionReplacementAtLevel(summary, level, answers?.answers ?? {}),
  );
}

/**
 * Разрешает ли правило списка замену варианта на этом уровне класса.
 *
 * @param choice выбор списка вариантов.
 * @param level уровень класса, который берут сейчас.
 * @returns `true` — на этом уровне вариант можно заменить.
 */
function allowsOptionReplacementAt(
  choice: ClassChoice,
  level: number,
): boolean {
  const rule = choice.optionReplacement;

  return Boolean(rule && (rule.everyLevel || rule.levels.includes(level)));
}

/**
 * Заменил ли игрок вариант умения на этом уровне: ответ замены есть, и в нём
 * названы оба варианта.
 *
 * @param summary умение класса или подкласса.
 * @param level уровень класса, который берут сейчас.
 * @param answers ответы игрока по идентификаторам выборов.
 * @returns `true` — на этом уровне вариант заменён.
 */
function hasOptionReplacementAtLevel(
  summary: ClassFeatureSummary,
  level: number,
  answers: Record<string, string[]>,
): boolean {
  return getOptionPoolChoices(summary.choices).some((pool) => {
    const [removed, taken] =
      answers[getOptionReplacementId(pool.poolKey, level)] ?? [];

    return allowsOptionReplacementAt(pool, level) && Boolean(removed && taken);
  });
}

/**
 * Замена варианта умения на уровне мастера повышения: что можно убрать —
 * варианты, взятые до этого уровня итоговым набором, — и из чего брать взамен:
 * пул ступени этого уровня, без взятого и без убранного.
 *
 * @param summary умение класса или подкласса.
 * @param level уровень класса, который берут сейчас.
 * @param answers ответы игрока вместе с ответами прошлых уровней.
 * @returns замена уровня; null — правило её не разрешает или убирать нечего.
 */
function getLevelOptionReplacement(
  summary: ClassFeatureSummary,
  level: number,
  answers: Record<string, string[]>,
): ClassOptionReplacement | null {
  const pool = getOptionPoolChoices(summary.choices).find((choice) =>
    allowsOptionReplacementAt(choice, level),
  );

  if (!pool) {
    return null;
  }

  const id = getOptionReplacementId(pool.poolKey, level);

  // Убирают взятое раньше этого уровня: новые варианты той же ступени игрок
  // и так выбирает здесь же, а их замена ничего бы не значила
  const removable = uniq(
    resolveOptionPicks(pool.poolKey, answers, id)
      .filter((pick) => (pick.level || summary.level) < level)
      .map((pick) => pick.value),
  );

  if (!removable.length) {
    return null;
  }

  return {
    id,
    removable,
    choice: {
      ...narrowOptionPool(pool, level),
      id,
      count: 1,
      requiredLevel: level,
    },
  };
}

/**
 * Открывается ли на этом уровне ступень выбора внутри умения: компетентность
 * плут получает на первом уровне и на шестом, воззвания колдуна прибывают
 * каждые несколько уровней, а умение в книге одно.
 *
 * @param summary умение класса или подкласса.
 * @param level уровень, который берут сейчас.
 * @returns `true` — на этом уровне умение о чём-то спрашивает.
 */
export function hasFeatureChoiceAtLevel(
  summary: ClassFeatureSummary,
  level: number,
): boolean {
  return summary.choices.some((choice) => choice.requiredLevel === level);
}

/**
 * Особенность листа из описания особенности класса.
 *
 * @param classUrl URL класса — ключи умений в справочнике повторяются между
 *   классами, поэтому идентификатор разнесён по классам.
 * @param summary особенность из ответа класса.
 * @param originName название источника (класса или подкласса).
 * @param choices выборы игрока по идентификаторам особенностей.
 * @returns особенность персонажа.
 */
function toCharacterFeature(
  classUrl: string,
  summary: ClassFeatureSummary,
  originName: string,
  choices: Record<string, string>,
  answers?: ClassFeatureAnswers,
): CharacterFeature {
  const id = getClassFeatureId(classUrl, summary.key);

  // Ответ на выбор варианта показывается строкой умения: ни во владения, ни в
  // заклинания вариант не попадает, и без неё взятое воззвание нигде бы не
  // значилось. Свой текст мастера важнее — его игрок вписал руками
  const choice =
    choices[id]?.trim() || getOptionChoiceText(summary.choices, answers);

  // Вопросы невыбранных вариантов умения к делу не относятся: пока манёвр не
  // взят, его «выбери навык» ничего не даёт, а оставшийся от прежнего выбора
  // ответ выдал бы владение от варианта, от которого игрок уже отказался
  const activeChoices = answers
    ? withoutUnchosenOptionChoices(
        summary.choices,
        getChosenFeatureOptionKeys(summary.choices, answers.answers),
      )
    : summary.choices;

  // Владения из ответов игрока: инструменты, языки, приёмы и спасброски лист
  // кладёт в свои списки, а не в текст умения. Разбор общий с чертой — вид
  // выбора у них один и тот же
  const chosen = answers
    ? collectChosenProficiencies(
        activeChoices,
        answers.answers,
        answers.proficientSkillNames,
      )
    : {};

  // Ответы всех выборов, включая вопросы взятых вариантов: по ним умение,
  // пересобранное на следующем уровне, возвращает выбранное раньше
  // Замены вариантов лежат рядом с ответами ступеней своим ключом: ответы
  // ступеней они не переписывают, и итоговый набор собирается из обоих
  const choiceAnswers = answers
    ? {
        ...pickChoiceAnswers(activeChoices, answers.answers),
        ...pickOptionReplacementAnswers(summary.choices, answers.answers),
      }
    : {};

  // Заклинание умения считается от характеристики умения, если та задана:
  // «Метка охотника» следопыта — от Мудрости, даже если класс колдует иначе
  const featureSpells = (summary.spells ?? []).map((spell) =>
    summary.spellcastingAbility
      ? { ...spell, spellcastingAbility: summary.spellcastingAbility }
      : spell,
  );

  return {
    id,
    name: summary.name,
    description: [...summary.description],
    origin: 'class',
    originName,
    level: summary.level,
    choice: choice || null,
    // Пассивные прибавки считаются один раз, при получении умения, — наравне с
    // бонусами надетого снаряжения; условные проверяются по самому эффекту
    // каждый раз заново, поэтому эффекты кладутся рядом, а не вместо
    bonuses: toInventoryBonusesFromEffects(summary.activeEffects),
    activeEffects: summary.activeEffects.length
      ? [...summary.activeEffects]
      : undefined,
    // Снимок владений: по нему журнал выдач ведёт запись умения, а снятие
    // класса забирает ровно выданное — так же, как у черты
    proficiencies: withChosenProficiencies(summary.proficiencies, chosen),
    spells: featureSpells.length ? featureSpells : null,
    spellList: summary.spellList ?? undefined,
    counters: summary.counters.length ? [...summary.counters] : undefined,
    choiceAnswers: Object.keys(choiceAnswers).length
      ? choiceAnswers
      : undefined,
  };
}

/**
 * Выбранные варианты умения одной строкой: воззвания, манёвры, метамагия.
 *
 * Повторяемый вариант берут на нескольких ступенях, и в строке он идёт один раз
 * с кратностью («Инфузия ×2»): дважды подряд то же название читалось бы как
 * ошибка, а без кратности второй выбор пропал бы из строки вовсе.
 *
 * Варианты берутся итоговым набором — с применёнными заменами
 * ({@link resolveOptionPicks}).
 *
 * @param featureChoices выборы умения.
 * @param answers ответы игрока; не заданы — строки нет.
 * @returns строка выбранных вариантов; пусто — вариантов не выбирали.
 */
function getOptionChoiceText(
  featureChoices: ClassChoice[],
  answers: ClassFeatureAnswers | undefined,
): string {
  if (!answers) {
    return '';
  }

  // Итоговый набор — с заменами прошлых уровней: убранное воззвание из строки
  // уходит, взятое вместо него встаёт
  const values = getOptionPoolChoices(featureChoices).flatMap((pool) =>
    resolveOptionPicks(pool.poolKey, answers.answers).map((pick) => pick.value),
  );

  return formatOptionChoiceText(values);
}

/**
 * Строка выбранных вариантов с кратностью повторов («Инфузия ×2»).
 *
 * @param values подписи выбранных вариантов, повтор — столько раз, сколько взят.
 * @returns строка вариантов; пусто — вариантов нет.
 */
function formatOptionChoiceText(values: string[]): string {
  const optionCounts = new Map<string, number>();

  for (const value of values) {
    optionCounts.set(value, (optionCounts.get(value) ?? 0) + 1);
  }

  return [...optionCounts.entries()]
    .map(([value, count]) =>
      count > 1 ? `${value} ${OPTION_CHOICE_REPEAT_PREFIX}${count}` : value,
    )
    .join(', ');
}

/**
 * Ключи вариантов умения, которые игрок выбрал.
 *
 * Пикер отдаёт подпись варианта, а ключ нужен всем, кто ищет по нему дары: их
 * перевод лежит в самом выборе (`optionValues`).
 *
 * @param featureChoices выборы умения.
 * @param answers ответы игрока по идентификаторам выборов.
 * @returns ключи выбранных вариантов.
 */
export function getChosenFeatureOptionKeys(
  featureChoices: ClassChoice[],
  answers: Record<string, string[]>,
): Set<string> {
  const keys = new Set<string>();

  for (const pool of getOptionPoolChoices(featureChoices)) {
    for (const pick of resolveOptionPicks(pool.poolKey, answers)) {
      keys.add(pool.optionValues?.[pick.value] ?? pick.value);
    }
  }

  return keys;
}

/** Выбор списка вариантов с ключом списка: только такие и несут ответы. */
type OptionPoolChoice = ClassChoice & { poolKey: string };

/**
 * Взятый вариант итогового набора: подпись, уровень взятия и ответ, из
 * которого он пришёл.
 */
interface OptionPick {
  /** Подпись варианта — ответ пикера. */
  value: string;

  /**
   * Уровень класса, на котором вариант взят; 0 — ступень без уровня, она
   * спрашивается на уровне самого умения.
   */
  level: number;

  /** Идентификатор ответа: ступени выбора или замены. */
  sourceId: string;
}

/**
 * По одному выбору на список вариантов: ступени одного списка делят пул, ключ,
 * описания и правило замены, и для итогового набора хватает любой из них.
 *
 * @param featureChoices выборы умения.
 * @returns первая ступень каждого списка вариантов.
 */
function getOptionPoolChoices(
  featureChoices: ClassChoice[],
): OptionPoolChoice[] {
  return uniqBy(
    featureChoices.flatMap((choice) =>
      choice.kind === 'option' && choice.poolKey
        ? [{ ...choice, poolKey: choice.poolKey }]
        : [],
    ),
    (choice) => choice.poolKey,
  );
}

/**
 * Идентификатор ответа замены варианта на уровне: `<список>-replace-<уровень>`.
 * Хвост после последнего `:` — `options-replace-<уровень>` — служит ключом
 * ответа на записи умения, как и у ступеней.
 *
 * @param poolKey ключ списка вариантов.
 * @param level уровень класса, на котором заменяют.
 * @returns идентификатор ответа замены.
 */
export function getOptionReplacementId(poolKey: string, level: number): string {
  return `${poolKey}-${OPTION_REPLACEMENT_ID_SEGMENT}-${level}`;
}

/**
 * Уровень из хвоста идентификатора: `<приставка><уровень>`.
 *
 * @param id идентификатор ответа.
 * @param prefix приставка перед уровнем.
 * @returns уровень; null — идентификатор не того вида.
 */
function parseOptionAnswerLevel(id: string, prefix: string): number | null {
  if (!id.startsWith(prefix)) {
    return null;
  }

  const rest = id.slice(prefix.length);

  return /^\d+$/.test(rest) ? Number(rest) : null;
}

/**
 * Уровень ступени выбора по идентификатору ответа: `<список>` — ступень без
 * уровня, `<список>-<уровень>` — ступень роста. Вопросы вариантов
 * (`<список>-<вариант>-<ключ>`) и замены ступенями не считаются.
 *
 * @param id идентификатор ответа.
 * @param poolKey ключ списка вариантов.
 * @returns уровень ступени (0 — без уровня); null — не ступень этого списка.
 */
function getOptionStepLevel(id: string, poolKey: string): number | null {
  return id === poolKey ? 0 : parseOptionAnswerLevel(id, `${poolKey}-`);
}

/**
 * Уровень замены по идентификатору ответа (`<список>-replace-<уровень>`).
 *
 * @param id идентификатор ответа.
 * @param poolKey ключ списка вариантов.
 * @returns уровень замены; null — не замена этого списка.
 */
function getOptionReplacementLevel(id: string, poolKey: string): number | null {
  return parseOptionAnswerLevel(
    id,
    `${poolKey}-${OPTION_REPLACEMENT_ID_SEGMENT}-`,
  );
}

/**
 * Итоговый набор вариантов списка: ответы ступеней по порядку уровней, к
 * которым по порядку уровней применены замены.
 *
 * Замена уровня убирает вариант, взятый на уровне НИЖЕ её (последнее его
 * взятие), и добавляет взятый вместо него с уровнем замены. Ответы ступеней
 * замена не переписывает: откат уровня снимает её, и прежний набор
 * возвращается сам. Замена, чей убранный вариант к её уровню не взят (игрок
 * передумал на прошлой ступени), не применяется.
 *
 * Работает и с полными идентификаторами ответов мастера, и с хвостами на
 * записи умения: у вторых ключ списка — сам `options`.
 *
 * @param poolKey ключ списка вариантов.
 * @param selections ответы по идентификаторам.
 * @param exceptReplacementId замена, которую не применять: пул самой замены
 *   собирается без неё.
 * @returns взятые варианты итогового набора.
 */
function resolveOptionPicks(
  poolKey: string,
  selections: Record<string, string[]>,
  exceptReplacementId?: string,
): OptionPick[] {
  const steps: Array<{ id: string; level: number; values: string[] }> = [];

  const replacements: Array<{
    id: string;
    level: number;
    removed: string;
    taken: string;
  }> = [];

  for (const [id, values] of Object.entries(selections)) {
    const stepLevel = getOptionStepLevel(id, poolKey);

    if (stepLevel !== null) {
      steps.push({ id, level: stepLevel, values });

      continue;
    }

    const replacementLevel = getOptionReplacementLevel(id, poolKey);
    const [removed = '', taken = ''] = values;

    if (
      replacementLevel !== null
      && id !== exceptReplacementId
      && removed
      && taken
      && removed !== taken
    ) {
      replacements.push({ id, level: replacementLevel, removed, taken });
    }
  }

  const stepPicks = steps
    .toSorted((left, right) => left.level - right.level)
    .flatMap((step) =>
      step.values.map((value) => ({
        value,
        level: step.level,
        sourceId: step.id,
      })),
    );

  return replacements
    .toSorted((left, right) => left.level - right.level)
    .reduce<OptionPick[]>((picks, replacement) => {
      const index = picks.findLastIndex(
        (pick) =>
          pick.value === replacement.removed && pick.level < replacement.level,
      );

      if (index < 0) {
        return picks;
      }

      return [
        ...picks.toSpliced(index, 1),
        {
          value: replacement.taken,
          level: replacement.level,
          sourceId: replacement.id,
        },
      ];
    }, stepPicks);
}

/**
 * Уровни, на которых игрок взял варианты умения: ключ варианта — уровни его
 * ступеней выбора.
 *
 * У ступени уровень вписан в идентификатор (`…:options-5`), а ступень без
 * уровня спрашивается на уровне самого умения. Повторяемый вариант берут не
 * один раз, поэтому уровней список: «Уроки первородных» колдун берёт и на
 * втором уровне, и на девятом, и черту происхождения даёт каждое взятие.
 *
 * Ключи всех уровней сразу ({@link getChosenFeatureOptionKeys}) годятся там,
 * где вопрос задаётся один раз, — мастер повышения спрашивает поуровнево, и
 * взятое раньше воззвание переспрашивалось бы на каждой следующей прибавке.
 *
 * @param summary умение класса или подкласса.
 * @param answers ответы игрока по идентификаторам выборов.
 * @returns уровни взятия по ключам вариантов.
 */
function getOptionTakenLevels(
  summary: ClassFeatureSummary,
  answers: Record<string, string[]>,
): Map<string, number[]> {
  const takenLevels = new Map<string, number[]>();

  // Итоговым набором: вариант, взятый заменой, берётся на уровне замены — там
  // мастер и спрашивает его вопросы, а убранный вопросов больше не задаёт
  for (const pool of getOptionPoolChoices(summary.choices)) {
    for (const pick of resolveOptionPicks(pool.poolKey, answers)) {
      const key = pool.optionValues?.[pick.value] ?? pick.value;
      const level = pick.level || summary.level;

      takenLevels.set(key, [...(takenLevels.get(key) ?? []), level]);
    }
  }

  return takenLevels;
}

/**
 * Ключи вариантов умения, взятых ровно на этом уровне.
 *
 * @param takenLevels уровни взятия по ключам вариантов.
 * @param level уровень, который берут сейчас.
 * @returns ключи вариантов, взятых на этом уровне.
 */
function getLevelChosenOptionKeys(
  takenLevels: ReadonlyMap<string, number[]>,
  level: number,
): Set<string> {
  return new Set(
    [...takenLevels]
      .filter(([, levels]) => levels.includes(level))
      .map(([key]) => key),
  );
}

/**
 * Выборы умения без вопросов невыбранных вариантов.
 *
 * У варианта своя механика, и «выбери навык» манёвра спрашивают, только когда
 * сам манёвр взят: иначе мастер задал бы вопросы всех двух десятков вариантов
 * сразу, а лист применил бы ответ варианта, от которого игрок уже отказался.
 *
 * @param choices выборы умения.
 * @param chosenOptionKeys ключи выбранных вариантов.
 * @returns выборы самого умения и выбранных вариантов.
 */
function withoutUnchosenOptionChoices(
  choices: ClassChoice[],
  chosenOptionKeys: ReadonlySet<string>,
): ClassChoice[] {
  return choices.filter(
    (choice) => !choice.optionKey || chosenOptionKeys.has(choice.optionKey),
  );
}

/**
 * Черты, которые выдают выбранные варианты умения.
 *
 * Мастер класса и мастер повышения уровня добавляют их так же, как черты самого
 * умения: запись черты заводится на листе своей строкой.
 *
 * @param summary умение класса или подкласса.
 * @param chosenOptionKeys ключи выбранных вариантов.
 * @returns url черт в порядке записи класса.
 */
export function getChosenOptionFeatUrls(
  summary: ClassFeatureSummary,
  chosenOptionKeys: ReadonlySet<string>,
): string[] {
  return summary.optionGrants
    .filter((grants) => chosenOptionKeys.has(grants.key))
    .flatMap((grants) => grants.grantedFeatUrls);
}

/**
 * Записи листа под выбранные варианты умения: воззвание колдуна, метамагия
 * чародея, манёвр мастера боевых искусств.
 *
 * Отдельной записью, а не одной строкой выбора у самого умения: у варианта своё
 * описание с правилами, и в списке особенностей игрок читает именно его. Запись
 * лежит под идентификатором умения, поэтому снятие класса забирает и её.
 *
 * @param classUrl URL класса, который даёт умение.
 * @param summary умение класса или подкласса.
 * @param originName название источника — класса или подкласса.
 * @param answers ответы игрока; не заданы — вариантов не выбирали.
 * @returns записи выбранных вариантов; пусто — выбора не было.
 */
function buildFeatureOptionFeatures(
  classUrl: string,
  summary: ClassFeatureSummary,
  originName: string,
  answers: ClassFeatureAnswers | undefined,
): CharacterFeature[] {
  if (!answers) {
    return [];
  }

  // Один и тот же вариант на разных ступенях выбора даёт одну запись — с
  // самым ранним уровнем взятия. Набор итоговый: замена уносит запись
  // убранного варианта вместе с её дарами и заводит запись взятого
  const chosen = new Map<
    string,
    { detail: FeatureOptionEntry; takenLevel: number }
  >();

  for (const pool of getOptionPoolChoices(summary.choices)) {
    for (const pick of resolveOptionPicks(pool.poolKey, answers.answers)) {
      const detail = pool.optionDetails?.find(
        (entry) => entry.name === pick.value,
      );

      const takenLevel = pick.level || summary.level;
      const previous = detail ? chosen.get(detail.key) : undefined;

      // Вариант, которого нет в записи класса, записью не заводится: кроме
      // названия, о нём нечего сказать, а оно и так стоит строкой у умения
      if (detail && (!previous || takenLevel < previous.takenLevel)) {
        chosen.set(detail.key, { detail, takenLevel });
      }
    }
  }

  const featureId = getClassFeatureId(classUrl, summary.key);

  // Дары варианта по его ключу: владения, ресурсы, заклинания и эффекты ложатся
  // на запись самого варианта, а не умения, — снятие класса забирает обе, но в
  // списке особенностей игрок видит, что именно дало владение
  const grantsByKey = new Map(
    summary.optionGrants.map((grants) => [grants.key, grants]),
  );

  return [...chosen.values()].map(({ detail, takenLevel }) => {
    const grants = grantsByKey.get(detail.key);

    // Заклинание варианта считается от его характеристики, если та задана, — как
    // у умения и у черты
    const spells = (grants?.spells ?? []).map((spell) =>
      grants?.spellcastingAbility
        ? { ...spell, spellcastingAbility: grants.spellcastingAbility }
        : spell,
    );

    const activeEffects = grants?.activeEffects ?? [];

    return {
      id: `${featureId}:${FEATURE_OPTION_ID_SEGMENT}:${detail.key}`,
      // Название умения впереди варианта: в списке особенностей «Договор
      // гримуара» сам по себе не говорит, откуда он взялся, а рядом с другими
      // записями класса теряется совсем
      name: `${summary.name}: ${detail.name}`,
      description: toDescriptionNodes(detail.description),
      origin: 'class',
      originName,
      // Уровень взятия варианта, а не умения: снижение уровня забирает
      // воззвание, взятое (или взятое заменой) на снимаемом уровне, и то, что
      // стало доступно только на нём
      level: Math.max(detail.requiredClassLevel, takenLevel),
      choice: null,
      // Пассивные прибавки считаются один раз, при взятии варианта, — наравне с
      // бонусами надетого снаряжения; условные проверяются по самому эффекту
      bonuses: toInventoryBonusesFromEffects(activeEffects),
      activeEffects: activeEffects.length ? [...activeEffects] : undefined,
      proficiencies: grants?.proficiencies ?? null,
      spells: spells.length ? spells : null,
      spellList: grants?.spellList ?? undefined,
      counters: grants?.counters.length ? [...grants.counters] : undefined,
    };
  });
}

/**
 * Ответы игрока на выборы одной записи — снимком у самой записи.
 *
 * Ключом служит ключ выбора, а не его полный id: id несёт адрес записи, и на
 * самой записи он был бы повторён в каждом ключе.
 *
 * @param featureChoices выборы записи.
 * @param answers ответы игрока по id выбора.
 * @returns ответы по ключу выбора; пусто — игрок не отвечал.
 */
function pickChoiceAnswers(
  featureChoices: ClassChoice[],
  answers: Record<string, string[]>,
): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  for (const choice of featureChoices) {
    const values = answers[choice.id];

    if (!values?.length) {
      continue;
    }

    // Ключ выбора — хвост id после адреса записи: у выбора из механики id
    // собран как `<адрес записи>:<ключ>`
    const key = choice.id.slice(choice.id.lastIndexOf(':') + 1);

    result[key] = [...values];
  }

  return result;
}

/**
 * Ответы замен вариантов умения — снимком у самой записи, ключом-хвостом
 * (`options-replace-<уровень>`), как и ответы ступеней. Берутся только
 * полные замены: без одного из вариантов замена ничего не значит.
 *
 * @param featureChoices выборы записи.
 * @param answers ответы игрока по id выбора.
 * @returns ответы замен по ключу; пусто — игрок ничего не заменял.
 */
function pickOptionReplacementAnswers(
  featureChoices: ClassChoice[],
  answers: Record<string, string[]>,
): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  for (const pool of getOptionPoolChoices(featureChoices)) {
    for (const [id, values] of Object.entries(answers)) {
      const [removed, taken] = values;

      if (
        getOptionReplacementLevel(id, pool.poolKey) !== null
        && removed
        && taken
      ) {
        result[id.slice(id.lastIndexOf(':') + 1)] = [removed, taken];
      }
    }
  }

  return result;
}

/**
 * Общая сборка классовых особенностей по предикату уровня: дубли по ключу
 * отбрасываются, идентификатор — `class:<url класса>:<key>`, выбор игрока
 * подставляется по нему же.
 *
 * @param base деталь базового класса.
 * @param subclass деталь подкласса; null — подкласс не выбран.
 * @param matchesLevel предикат уровня особенности.
 * @param choices выборы игрока по идентификаторам особенностей.
 * @returns особенности, прошедшие предикат.
 */
function collectClassFeatures(
  base: ClassSummary,
  subclass: ClassSummary | null,
  matchesLevel: (featureLevel: number) => boolean,
  choices: Record<string, string>,
  answers?: ClassFeatureAnswers,
  matchesFeature?: (summary: ClassFeatureSummary) => boolean,
): CharacterFeature[] {
  const seenKeys = new Set<string>();
  const features: CharacterFeature[] = [];

  const append = (
    summaries: ClassFeatureSummary[],
    originName: string,
    onlySubclass: boolean,
  ): void => {
    for (const summary of summaries) {
      if (
        summary.isSubclass !== onlySubclass
        || !(matchesFeature
          ? matchesFeature(summary)
          : matchesLevel(summary.level))
        || seenKeys.has(summary.key)
        // Умение-указатель («Подкласс», «Улучшение характеристик») нужно
        // таблице прогрессии, а записью на листе было бы шумом
        || summary.informationalOnly
      ) {
        continue;
      }

      seenKeys.add(summary.key);

      features.push(
        toCharacterFeature(base.url, summary, originName, choices, answers),
        // Выбранные варианты идут отдельными записями следом за своим умением
        ...buildFeatureOptionFeatures(base.url, summary, originName, answers),
      );
    }
  };

  append(base.features, base.name, false);

  if (subclass) {
    append(subclass.features, subclass.name, true);
  }

  return [
    // Эффекты и ресурсы самого класса приходят с первым же его умением: они
    // действуют, пока класс взят, и снимаются вместе с ним, как и умения
    ...buildClassOwnEffectFeature(base, matchesLevel),
    ...(subclass
      ? buildClassOwnEffectFeature(subclass, matchesLevel, base)
      : []),
    ...features,
  ];
}

/**
 * Запись листа под дары самой записи класса или подкласса: эффекты и ресурсы
 * со счётчиком.
 *
 * Отдельной записью, а не приписыванием к первому умению: их даёт взятие
 * класса целиком, и приписать их одному умению значило бы соврать об источнике.
 * Записи нет, когда давать нечего.
 *
 * Появляется только на первом уровне класса: на каждом следующем она добавилась
 * бы второй копией — идентификатор у неё один и тот же.
 *
 * @param summary деталь класса или подкласса.
 * @param matchesLevel предикат уровня: по нему запись появляется ровно один раз.
 * @param owner базовый класс, если запись собирается для подкласса: умения
 *   подкласса лежат под адресом базового класса, и идентификатор тоже.
 * @returns одна запись листа либо пустой список.
 */
function buildClassOwnEffectFeature(
  summary: ClassSummary,
  matchesLevel: (featureLevel: number) => boolean,
  owner?: ClassSummary,
): CharacterFeature[] {
  const hasGrants =
    summary.activeEffects.length > 0
    || summary.counters.length > 0
    || (summary.spells?.length ?? 0) > 0
    || summary.spellList !== null
    || summary.choices.length > 0;

  // Запись появляется на первом уровне класса и возвращается на уровне, где у
  // класса открывается ещё один его выбор: заклинание, выбранное там, ложится
  // именно на неё. Без второго условия мастер повышения спросил бы игрока, а
  // положить выбранное было бы некуда
  const opensChoice = summary.choices.some(
    (choice) => choice.requiredLevel && matchesLevel(choice.requiredLevel),
  );

  if (!hasGrants || !(matchesLevel(CLASS_FIRST_LEVEL) || opensChoice)) {
    return [];
  }

  // Заклинание класса считается от характеристики класса, если та задана, — как
  // у умения и у черты
  const spells = (summary.spells ?? []).map((spell) =>
    summary.spellcastingAbility
      ? { ...spell, spellcastingAbility: summary.spellcastingAbility }
      : spell,
  );

  return [
    {
      id: getClassOwnGrantsFeatureId((owner ?? summary).url, summary.url),
      name: summary.name,
      description: [],
      origin: 'class',
      originName: summary.name,
      level: CLASS_FIRST_LEVEL,
      choice: null,
      bonuses: toInventoryBonusesFromEffects(summary.activeEffects),
      activeEffects: summary.activeEffects.length
        ? [...summary.activeEffects]
        : undefined,
      // Заклинания класса лежат на этой же записи: снятие класса забирает их
      // вместе с ней, как заклинания умения — вместе с умением
      spells: spells.length ? spells : null,
      spellList: summary.spellList ?? undefined,
      // Ресурсы кладутся в запись снимком, как у черты: панель ресурсов
      // пересобирает их отсюда, а не ходит за ними в справочник
      ...(summary.counters.length ? { counters: [...summary.counters] } : {}),
    },
  ];
}

/**
 * Идентификатор записи листа под дары самой записи класса или подкласса.
 *
 * Своей функцией, потому что его должен знать и мастер класса: выбранные при
 * взятии класса заклинания ложатся именно на эту запись.
 *
 * @param ownerUrl URL базового класса — под ним лежат и умения подкласса.
 * @param summaryUrl URL самой записи; не задан — тот же класс.
 * @returns идентификатор записи листа.
 */
export function getClassOwnGrantsFeatureId(
  ownerUrl: string,
  summaryUrl: string = ownerUrl,
): string {
  return getClassFeatureId(ownerUrl, `${summaryUrl}:effects`);
}

/**
 * Умения подкласса до указанного уровня включительно. Нужны, когда подкласс
 * выбирается позже порогового уровня: вместе с ним персонаж получает и умения
 * более ранних уровней подкласса.
 *
 * @param classUrl URL базового класса — умения подкласса лежат под ним.
 * @param subclass деталь подкласса.
 * @param level уровень персонажа В ЭТОМ классе.
 * @param choices выборы игрока по идентификаторам особенностей.
 * @returns умения подкласса.
 */
export function buildSubclassFeatures(
  classUrl: string,
  subclass: ClassSummary,
  level: number,
  choices: Record<string, string>,
  answers?: ClassFeatureAnswers,
): CharacterFeature[] {
  return subclass.features
    .filter((summary) => summary.isSubclass && summary.level <= level)
    .flatMap((summary) => [
      toCharacterFeature(classUrl, summary, subclass.name, choices, answers),
      ...buildFeatureOptionFeatures(classUrl, summary, subclass.name, answers),
    ]);
}

/**
 * Ответы прошлых уровней по полным идентификаторам выборов.
 *
 * На записи умения ответ лежит коротким ключом (`pickChoiceAnswers`), а сборке
 * умения нужен id выбора. Пересобранное на новом уровне умение заменяет прежнюю
 * запись целиком, поэтому без прежних ответов оно потеряло бы и выбранное на
 * прошлых уровнях: снимок владений и строка выбора собираются из ответов.
 *
 * Ответы текущего мастера прежние не затирают — игрок отвечает только за новую
 * ступень.
 *
 * @param answers ответы игрока в текущем мастере по id выбора.
 * @param storedFeatures особенности, уже лежащие на листе.
 * @param classUrl адрес класса: по нему собирается идентификатор умения.
 * @param summaries умения класса и подкласса из справочника.
 * @returns ответы текущего мастера, дополненные прежними.
 */
export function withStoredFeatureAnswers(
  answers: Record<string, string[]>,
  storedFeatures: CharacterFeature[],
  classUrl: string,
  summaries: ClassFeatureSummary[],
): Record<string, string[]> {
  const storedById = new Map(
    storedFeatures.map((feature) => [feature.id, feature.choiceAnswers]),
  );

  const result = { ...answers };

  for (const summary of summaries) {
    const stored = storedById.get(getClassFeatureId(classUrl, summary.key));

    if (!stored) {
      continue;
    }

    for (const choice of summary.choices) {
      const key = choice.id.slice(choice.id.lastIndexOf(':') + 1);
      const values = stored[key];

      if (values?.length && !result[choice.id]?.length) {
        result[choice.id] = [...values];
      }
    }

    // Замены вариантов выбором умения не значатся — их ключи берутся по виду:
    // без них повторное повышение собрало бы набор без прошлых замен
    for (const pool of getOptionPoolChoices(summary.choices)) {
      const poolTail = pool.poolKey.slice(pool.poolKey.lastIndexOf(':') + 1);
      const poolPrefix = pool.poolKey.slice(0, -poolTail.length);

      for (const [key, values] of Object.entries(stored)) {
        const id = `${poolPrefix}${key}`;

        if (
          getOptionReplacementLevel(key, poolTail) !== null
          && values.length
          && !result[id]?.length
        ) {
          result[id] = [...values];
        }
      }
    }
  }

  return result;
}

/**
 * Строки карточек умений уровня для мастера повышения: у каждого умения — его
 * выборы из справочника (навык, компетентность, язык, вариант умения).
 *
 * @param base деталь базового класса.
 * @param subclass деталь подкласса; null — подкласс не выбран.
 * @param level уровень, умения которого нужны.
 * @param answers ответы игрока: по ним умение показывает вопросы и дары
 *   выбранных вариантов. Не заданы — вариантов ещё не выбирали.
 * @returns строки умений этого уровня.
 */
export function getLevelFeatureRows(
  base: ClassSummary,
  subclass: ClassSummary | null,
  level: number,
  answers: Record<string, string[]> = {},
): ClassFeatureRow[] {
  const rows: ClassFeatureRow[] = [];

  const append = (
    summaries: ClassFeatureSummary[],
    originLabel: string,
    onlySubclass: boolean,
  ): void => {
    for (const summary of summaries) {
      // Улучшение характеристик справочник даёт один раз, а повторы держит в
      // таблице прогрессии: без них выбор черты был бы только на первом уровне
      // умения (у воина — на 4-м, но не на 6, 8, 12 …).
      const isRepeatedImprovement =
        summary.abilityImprovement && summary.scalingLevels.includes(level);

      // Умение возвращается и на уровень, где открывается ещё один его выбор:
      // компетентность плут получает на первом уровне и на шестом, а умение в
      // книге одно — повтор описан строкой роста.
      const hasChoiceAtLevel = hasFeatureChoiceAtLevel(summary, level);

      // Умение возвращается и туда, где правило разрешает заменить взятый
      // раньше вариант: воззвание колдун меняет на любом новом уровне
      const optionReplacement =
        summary.isSubclass === onlySubclass
          ? getLevelOptionReplacement(summary, level, answers)
          : null;

      if (
        summary.isSubclass !== onlySubclass
        || (summary.level !== level
          && !isRepeatedImprovement
          && !hasChoiceAtLevel
          && !optionReplacement)
      ) {
        continue;
      }

      const baseId = getClassFeatureId(base.url, summary.key);

      // Вопросы и черты взятых вариантов идут строкой их умения: выбирают
      // вариант там же, и отдельной карточки у него нет
      const chosenOptionKeys = getChosenFeatureOptionKeys(
        summary.choices,
        answers,
      );

      // Вопросы и черты варианта относятся к уровню, где вариант взяли: у
      // мастера каждый уровень со своим набором ответов, и вопрос без уровня
      // спрашивался бы заново на каждой ступени выбора. «Уроки первородных»
      // колдуна так выдавали черту происхождения на каждой прибавке воззваний,
      // а не один раз.
      const optionTakenLevels = getOptionTakenLevels(summary, answers);

      const levelChosenOptionKeys = getLevelChosenOptionKeys(
        optionTakenLevels,
        level,
      );

      // Каждый уровень улучшения характеристик — свой выбор, поэтому в
      // идентификатор строки идёт уровень: иначе выборы разных уровней
      // затирали бы друг друга общим ключом умения. Выборам со своим уровнем
      // он уже вписан в их собственный id, и строке хватает общего.
      const id = summary.abilityImprovement ? `${baseId}:${level}` : baseId;

      rows.push({
        id,
        name: summary.name,
        level,
        description: [...summary.description],
        originLabel,
        // Выбор черты рисуется своим пикером, поэтому текстовый выбор такому
        // умению не нужен — иначе под чертой висело бы пустое поле ввода.
        choices: summary.abilityImprovement
          ? []
          : getLevelFeatureChoices(
              id,
              summary,
              level,
              chosenOptionKeys,
              optionTakenLevels,
            ),
        featChoices: getLevelFeatChoices(summary, level, levelChosenOptionKeys),
        grantedFeatUrls: [
          // Черту без выбора умение выдаёт на своём уровне, а не на уровнях
          // роста: там оно только прибавляет выборов
          ...(summary.level === level ? summary.grantedFeatUrls : []),
          // Черту варианта — на уровне, где вариант взяли: воззвание с готовой
          // чертой берут и на пятом уровне, а умение своё уже отдало на первом
          ...getChosenOptionFeatUrls(summary, levelChosenOptionKeys),
        ],
        abilityImprovement: summary.abilityImprovement,
        optionReplacement: summary.abilityImprovement
          ? null
          : optionReplacement,
      });
    }
  };

  append(base.features, `${FEATURE_ORIGIN_LABELS.class}: ${base.name}`, false);

  if (subclass) {
    append(subclass.features, `Подкласс: ${subclass.name}`, true);
  }

  // Выборы самой записи класса, открывшиеся ровно на этом уровне: класс даёт
  // заклинание не только умением. Своей строкой, потому что и дают их не
  // умения, — как у вида, где выборы записи стоят отдельно от умений
  rows.push(
    ...toClassOwnChoiceRows(
      base,
      base,
      level,
      `${FEATURE_ORIGIN_LABELS.class}: ${base.name}`,
    ),
    ...(subclass
      ? toClassOwnChoiceRows(
          base,
          subclass,
          level,
          `Подкласс: ${subclass.name}`,
        )
      : []),
  );

  return rows;
}

/**
 * Строка мастера повышения под выборы самой записи класса или подкласса.
 *
 * Спрашиваются только те, чей уровень открытия совпадает с берущимся: выборы
 * без уровня задаются один раз, при взятии класса, и повторять их на каждом
 * уровне значило бы спрашивать одно и то же снова.
 *
 * @param owner базовый класс — под его адресом лежит запись даров.
 * @param summary сама запись: класс либо его подкласс.
 * @param level уровень, который берут сейчас.
 * @param originLabel подпись источника для карточки.
 * @returns одна строка либо пустой список.
 */
function toClassOwnChoiceRows(
  owner: ClassSummary,
  summary: ClassSummary,
  level: number,
  originLabel: string,
): ClassFeatureRow[] {
  const choices = summary.choices.filter(
    (choice) => choice.requiredLevel === level,
  );

  if (!choices.length) {
    return [];
  }

  return [
    {
      id: getClassOwnGrantsFeatureId(owner.url, summary.url),
      name: summary.name,
      level,
      description: [],
      originLabel,
      choices,
      featChoices: [],
      grantedFeatUrls: [],
      abilityImprovement: false,
      optionReplacement: null,
    },
  ];
}

/**
 * Сбор выборов игрока из карточек умений: навыки, компетентность, языки и
 * текст выбора для самого умения.
 *
 * @param rows строки умений с распознанными выборами.
 * @param selections значения пикеров по идентификатору выбора.
 * @returns выбранные навыки, языки и подписи выбора по идентификатору умения.
 */
export function collectChoiceSelections(
  rows: ClassFeatureRow[],
  selections: Record<string, string[]>,
): {
  proficientSkills: string[];
  expertiseSkills: string[];
  languages: string[];
  featureChoices: Record<string, string>;
} {
  const proficientSkills: string[] = [];
  const expertiseSkills: string[] = [];
  const languages: string[] = [];
  const featureChoices: Record<string, string> = {};

  for (const choice of rows.flatMap((row) => row.choices)) {
    const values = selections[choice.id] ?? [];

    if (!values.length) {
      continue;
    }

    if (choice.kind === 'skill-proficiency') {
      proficientSkills.push(...values);
    } else if (choice.kind === 'skill-expertise') {
      expertiseSkills.push(...values);

      if (choice.grantsProficiency) {
        proficientSkills.push(...values);
      }
    } else if (choice.kind === 'language') {
      languages.push(...values);
    }

    featureChoices[choice.id] = values.join(', ');
  }

  return { proficientSkills, expertiseSkills, languages, featureChoices };
}

/**
 * Слияние особенностей листа с новыми: запись с тем же идентификатором
 * заменяется входящей, остальные сохраняются на своих местах, новые
 * дописываются в конец. В отличие от выбора класса, ручные особенности и
 * умения прошлых уровней не теряются.
 *
 * @param current особенности листа.
 * @param incoming новые особенности.
 * @returns объединённый список особенностей.
 */
export function mergeCharacterFeatures(
  current: CharacterFeature[],
  incoming: CharacterFeature[],
): CharacterFeature[] {
  const incomingById = new Map(
    incoming.map((feature) => [feature.id, feature]),
  );

  const merged = current.map((feature) => {
    const replacement = incomingById.get(feature.id);

    if (replacement) {
      incomingById.delete(feature.id);
    }

    return replacement ?? feature;
  });

  return [...merged, ...incomingById.values()];
}

/**
 * Слияние ресурсов класса при повышении уровня: максимум берётся новый, а
 * потраченное сохраняется — прибавка максимума приходит непотраченной, как
 * новые кости хитов. Правила восстановления остаются как есть: таблица класса
 * знает только вид отдыха и затёрла бы порции, настроенные игроком вручную.
 * Ресурсы без пары среди новых (добавленные вручную) не трогаются.
 *
 * @param current ресурсы листа.
 * @param incoming ресурсы, пересчитанные на новый уровень.
 * @returns объединённый список ресурсов.
 */
export function mergeClassResources(
  current: CharacterClassResource[],
  incoming: CharacterClassResource[],
): CharacterClassResource[] {
  const incomingById = new Map(
    incoming.map((resource) => [resource.id, resource]),
  );

  const merged = current.map((resource) => {
    const next = incomingById.get(resource.id);

    if (!next) {
      return resource;
    }

    incomingById.delete(resource.id);

    const gain = Math.max(0, next.max - resource.max);

    return {
      ...resource,
      // Ключ книжный: листы, собранные до него, получают его пересборкой
      key: next.key,
      name: next.name,
      shortLabel: next.shortLabel,
      max: next.max,
      current: clamp(resource.current + gain, 0, next.max),
    };
  });

  return [...merged, ...incomingById.values()];
}

/**
 * Умения класса, полученные выше указанного уровня В ЭТОМ КЛАССЕ, — их забирает
 * снижение его уровня. Уровень проставлен у классовых умений и у черт, взятых
 * за классовое улучшение характеристик, поэтому уходят и они. Умения других
 * классов, вида и добавленные вручную не трогаются.
 *
 * @param features особенности листа.
 * @param classLevels новые уровни классов по их URL.
 * @returns умения снимаемых уровней.
 */
export function getFeaturesAboveLevel(
  features: CharacterFeature[],
  classLevels: Record<string, number>,
): CharacterFeature[] {
  return features.filter((feature) => {
    if (feature.level === null) {
      return false;
    }

    const classUrl = Object.keys(classLevels).find((url) =>
      feature.id.startsWith(getClassFeatureIdPrefix(url)),
    );

    return (
      classUrl !== undefined && feature.level > (classLevels[classUrl] ?? 0)
    );
  });
}

/**
 * Снятие классовых умений за уровни выше нового уровня их класса.
 *
 * @param features особенности листа.
 * @param classLevels новые уровни классов по их URL.
 * @returns особенности без умений снятых уровней.
 */
export function removeFeaturesAboveLevel(
  features: CharacterFeature[],
  classLevels: Record<string, number>,
): CharacterFeature[] {
  const removedIds = new Set(
    getFeaturesAboveLevel(features, classLevels).map((feature) => feature.id),
  );

  // Ответы ступеней и замены вариантов снятых уровней уходят вместе с ними: у
  // записи умения уровень свой, и она остаётся, а без отката повторное
  // повышение вернуло бы снятую замену
  return features.flatMap((feature) => {
    if (removedIds.has(feature.id)) {
      return [];
    }

    const classUrl = Object.keys(classLevels).find((url) =>
      feature.id.startsWith(getClassFeatureIdPrefix(url)),
    );

    return [
      classUrl === undefined
        ? feature
        : withoutOptionAnswersAboveLevel(feature, classLevels[classUrl] ?? 0),
    ];
  });
}

/**
 * Запись умения без ответов ступеней выбора вариантов и замен выше уровня
 * класса. Строка выбранных вариантов пересчитывается, только если она была
 * собрана из этих ответов: свой текст игрока не трогается.
 *
 * @param feature запись умения класса.
 * @param classLevel новый уровень класса.
 * @returns запись с откатанными ответами; та же запись — откатывать нечего.
 */
function withoutOptionAnswersAboveLevel(
  feature: CharacterFeature,
  classLevel: number,
): CharacterFeature {
  const stored = feature.choiceAnswers;

  if (!stored) {
    return feature;
  }

  const kept = Object.fromEntries(
    Object.entries(stored).filter(
      ([key]) => !isOptionAnswerAboveLevel(key, classLevel),
    ),
  );

  if (Object.keys(kept).length === Object.keys(stored).length) {
    return feature;
  }

  const isGeneratedText =
    (feature.choice ?? '') === getStoredOptionChoiceText(stored);

  return {
    ...feature,
    choice: isGeneratedText
      ? getStoredOptionChoiceText(kept) || null
      : feature.choice,
    choiceAnswers: Object.keys(kept).length ? kept : undefined,
  };
}

/**
 * Относится ли ответ записи умения (ступень выбора вариантов или замена) к
 * уровню выше уровня класса.
 *
 * @param key ключ-хвост ответа на записи умения (`options`, `options-<уровень>`,
 *   `options-replace-<уровень>`).
 * @param classLevel новый уровень класса.
 * @returns `true` — ответ дан на снимаемом уровне.
 */
function isOptionAnswerAboveLevel(key: string, classLevel: number): boolean {
  const level =
    getOptionReplacementLevel(key, OPTION_CHOICE_ID_SEGMENT)
    ?? getOptionStepLevel(key, OPTION_CHOICE_ID_SEGMENT);

  return level !== null && level > classLevel;
}

/**
 * Строка выбранных вариантов по ответам записи умения. На записи ключ списка —
 * сам хвост `options`: итоговый набор собирается тем же разбором, что и в
 * мастере.
 *
 * @param answers ответы записи умения по ключам-хвостам.
 * @returns строка вариантов; пусто — вариантов нет.
 */
function getStoredOptionChoiceText(answers: Record<string, string[]>): string {
  return formatOptionChoiceText(
    resolveOptionPicks(OPTION_CHOICE_ID_SEGMENT, answers).map(
      (pick) => pick.value,
    ),
  );
}

/**
 * Записи листа без записей вариантов, которых пересобранное умение больше не
 * даёт: замена уносит воззвание, и его запись с дарами должна уйти вместе с
 * ним. Остальные записи не трогаются — их заменит или дополнит слияние.
 *
 * @param current особенности листа.
 * @param incoming пересобранные особенности.
 * @returns особенности листа без записей убранных вариантов.
 */
export function withoutDroppedOptionFeatures(
  current: CharacterFeature[],
  incoming: CharacterFeature[],
): CharacterFeature[] {
  const incomingIds = new Set(incoming.map((feature) => feature.id));

  const rebuiltPrefixes = incoming.map(
    (feature) => `${feature.id}:${FEATURE_OPTION_ID_SEGMENT}:`,
  );

  return current.filter(
    (feature) =>
      incomingIds.has(feature.id)
      || !rebuiltPrefixes.some((prefix) => feature.id.startsWith(prefix)),
  );
}

/**
 * Снятие всего, что дал класс: его умения и производные ресурсы. Ручные записи
 * и записи других классов остаются на месте.
 *
 * @param features особенности листа.
 * @param classUrl URL снимаемого класса.
 * @returns особенности без умений этого класса.
 */
export function removeClassFeatures(
  features: CharacterFeature[],
  classUrl: string,
): CharacterFeature[] {
  const prefix = getClassFeatureIdPrefix(classUrl);

  return features.filter((feature) => !feature.id.startsWith(prefix));
}

/**
 * Снятие производных ресурсов класса (`class:res:<url>:*`); заведённые вручную
 * счётчики и ресурсы других классов остаются.
 *
 * @param resources ресурсы листа.
 * @param classUrl URL класса.
 * @returns ресурсы без производных ресурсов этого класса.
 */
export function removeClassResources(
  resources: CharacterClassResource[],
  classUrl: string,
): CharacterClassResource[] {
  const prefix = getClassResourceIdPrefix(classUrl);

  return resources.filter((resource) => !resource.id.startsWith(prefix));
}

/**
 * Отбор опций каталога по источникам, включённым в профиле. Пустой список
 * источников означает, что ограничения нет (настройка не задана или её не
 * удалось загрузить).
 *
 * @param options опции класса или подкласса.
 * @param selectedSourceIds идентификаторы включённых источников (`PHB`).
 * @returns опции разрешённых источников.
 */
export function filterClassOptionsBySources(
  options: ClassOption[],
  selectedSourceIds: string[],
): ClassOption[] {
  if (!selectedSourceIds.length) {
    return options;
  }

  const allowed = new Set(selectedSourceIds);

  return options.filter((option) => allowed.has(option.sourceLabel));
}

/**
 * Проверка значения способа прироста хитов: контролы отдают его нетипизированным.
 *
 * @param value значение из контрола.
 * @returns true — значение является способом прироста хитов.
 */
export function isHitPointsGainMode(
  value: unknown,
): value is HitPointsGainMode {
  return value === 'average' || value === 'roll' || value === 'max';
}

/**
 * Прирост максимума хитов за уровень по выбранному способу: среднее кости,
 * максимум кости или брошенное значение.
 *
 * @param mode способ прироста.
 * @param die номинал кости хитов класса.
 * @param modifier модификатор Телосложения.
 * @param rolled выпавшее на кости значение; null — кость ещё не брошена.
 * @returns прирост максимума хитов; 0 — в режиме броска до броска.
 */
export function getHitPointsGainForMode(
  mode: HitPointsGainMode,
  die: number,
  modifier: number,
  rolled: number | null,
): number {
  if (mode === 'max') {
    return getLevelHitPointsGain(die, modifier);
  }

  if (mode === 'average') {
    return getLevelHitPointsGain(getHitDieAverage(die), modifier);
  }

  return rolled === null ? 0 : getLevelHitPointsGain(rolled, modifier);
}

/**
 * Уровень персонажа для подписи в списке: не ниже первого. У листа без класса
 * уровень ещё не набран, но персонаж всё равно первого уровня, а не нулевого.
 *
 * @param character персонаж листа.
 * @returns уровень для отображения.
 */
export function getDisplayLevel(character: Character): number {
  return Math.max(character.level, LEVEL_MIN);
}

/**
 * Отображаемое название класса с подклассом (например, «Плут (Мистический
 * ловкач)»).
 *
 * @param characterClass выбранный класс персонажа.
 * @returns название класса, при наличии — с подклассом в скобках.
 */
export function getClassDisplayName(characterClass: CharacterClass): string {
  return characterClass.subclassName
    ? `${characterClass.name} (${characterClass.subclassName})`
    : characterClass.name;
}

/**
 * Подпись классов персонажа с уровнем каждого («Паладин (Клятва преданности) 3
 * · Волшебник 2»). У одноклассового персонажа выходит прежняя строка шапки.
 *
 * @param character персонаж.
 * @returns подпись классов; пустая строка — класс не выбран.
 */
export function getClassesDisplayLabel(character: Character): string {
  return getCharacterClasses(character)
    .map(
      (characterClass) =>
        `${getClassDisplayName(characterClass)} ${characterClass.level}`,
    )
    .join(CLASSES_LABEL_SEPARATOR);
}

/**
 * Кости хитов, которые дают классы персонажа: номиналы сводятся вместе (два
 * класса с к8 дают одну запись), количество — уровень в классе.
 *
 * @param classes классы персонажа.
 * @returns максимум костей по номиналам, по убыванию номинала.
 */
export function getClassHitDiceMaximums(
  classes: CharacterClass[],
): Array<{ die: number; max: number }> {
  const maxByDie = new Map<number, number>();

  for (const characterClass of classes) {
    const die = Math.trunc(characterClass.hitDie);

    if (die <= 0) {
      continue;
    }

    const level = Math.max(0, Math.trunc(characterClass.level));

    maxByDie.set(die, (maxByDie.get(die) ?? 0) + level);
  }

  return [...maxByDie.entries()]
    .map(([die, max]) => ({ die, max }))
    .sort((left, right) => right.die - left.die);
}

/**
 * Пересборка костей хитов под уровни классов: максимум каждого номинала
 * становится суммой уровней классов с этой костью, потраченные кости остаются
 * потраченными (остаток обрезается новым максимумом, а прибавка приходит
 * непотраченной). Номиналы, которых у классов нет, с листа уходят.
 *
 * @param hitDice кости хитов листа.
 * @param classes классы персонажа.
 * @returns новый список костей хитов.
 */
export function syncClassHitDice(
  hitDice: CharacterHitDie[],
  classes: CharacterClass[],
): CharacterHitDie[] {
  const currentByDie = new Map(
    hitDice.map((hitDie) => [hitDie.die, hitDie] as const),
  );

  return getClassHitDiceMaximums(classes).map(({ die, max }) => {
    const existing = currentByDie.get(die);

    if (!existing) {
      return { die, current: max, max };
    }

    const spent = Math.max(
      0,
      existing.max - clamp(existing.current, 0, existing.max),
    );

    return { die, current: clamp(max - spent, 0, max), max };
  });
}

/**
 * Числительные выбора: цифрой либо словом в любом падеже. Косвенные падежи
 * обязательны — «владение двумя навыками» без них не распознавалось и давало
 * один навык вместо двух. Корень «дву» сужен до «двум/двух», иначе числительным
 * стало бы свойство оружия «Двуручное».
 */
const CHOICE_COUNT_SOURCE = String.raw`(\d+)|оди?н|(дв[ае]|дву[мх])|(тр[иеё])|(четыр)`;

/**
 * Количество из совпадения числительного: цифра как есть, слово — по группе.
 *
 * @param match совпадение `CHOICE_COUNT_SOURCE`.
 * @returns распознанное количество.
 */
function getMatchedChoiceCount(match: RegExpMatchArray): number {
  if (match[1]) {
    return Number(match[1]);
  }

  if (match[2]) {
    return 2;
  }

  if (match[3]) {
    return 3;
  }

  if (match[4]) {
    return 4;
  }

  return 1;
}

/**
 * Количество для выбора из прозы: первое число либо числительное словом
 * (один/два/три/четыре); по умолчанию 1.
 *
 * @param text строка с описанием выбора.
 * @returns распознанное количество.
 */
export function parseChoiceCount(text: string): number {
  const match = new RegExp(CHOICE_COUNT_SOURCE, 'i').exec(text);

  return match ? getMatchedChoiceCount(match) : 1;
}

/**
 * Выбор владения навыками из прозы `proficiency.skill` («Выберите N навыка из…»
 * или «Выберите любые N навыка»). Перечисленные навыки распознаются по вхождению
 * известных названий; «любые» — опции резолвятся всеми навыками в визарде.
 *
 * @param skillText проза выбора навыков класса.
 * @param skillNames имена всех навыков персонажа.
 * @returns выбор навыков или null, если проза не о навыках.
 */
export function getClassSkillChoice(
  skillText: string,
  skillNames: string[],
): ClassChoice | null {
  if (!/навык/i.test(skillText)) {
    return null;
  }

  const listed = /любы/i.test(skillText)
    ? []
    : skillNames.filter((name) => skillText.includes(name));

  return {
    id: 'class-skills',
    kind: 'skill-proficiency',
    label: 'Владение навыками',
    count: parseChoiceCount(skillText),
    listed,
  };
}

/**
 * Проза владения инструментами описывает ВЫБОР, а не фиксированную выдачу.
 * Формулировки в ответах API разные: «Выберите…», «на ваш выбор», «Один из
 * музыкальных инструментов», «один тип ремесленных инструментов», «Один
 * музыкальный инструмент или инструмент ремесленников».
 *
 * @param toolText проза владения инструментами.
 * @returns true — фрагмент описывает выбор.
 */
export function isToolChoiceProse(toolText: string): boolean {
  const normalized = toolText.toLowerCase().replaceAll('ё', 'е');

  // «выбер…» (Выберите) и «выбор» (на выбор) — разные корни, оба означают выбор.
  return (
    /выб[ео]р/.test(normalized)
    || /\bодн(?:ин|им|ого|ой|ому)?\s+(?:вид|тип|из)/.test(normalized)
    || (/\bодин\b/.test(normalized) && /\bили\b/.test(normalized))
  );
}

/**
 * Выбор владения инструментами из прозы. Группы каталога определяются по
 * ключевому слову («музыкальн» → музыкальные инструменты), их может быть
 * несколько («музыкальный инструмент или инструмент ремесленников»); пустой
 * список групп означает выбор из всего каталога сайта.
 *
 * @param toolText проза владения инструментами.
 * @param id идентификатор выбора (для class/background).
 * @returns выбор инструментов или null, если выбора нет.
 */
export function getClassToolChoice(
  toolText: string,
  id = 'class-tools',
): ClassChoice | null {
  if (!isToolChoiceProse(toolText)) {
    return null;
  }

  const normalized = toolText.toLowerCase().replaceAll('ё', 'е');

  const toolGroups = TOOL_CATALOG_GROUP_ORDER.filter((groupKey) =>
    TOOL_MATCH_KEYWORDS[groupKey].some((keyword) =>
      normalized.includes(keyword),
    ),
  );

  return {
    id,
    kind: 'tool',
    label: 'Владение инструментами',
    count: parseChoiceCount(toolText),
    listed: [],
    toolGroups,
  };
}

/**
 * Выборы, открытые к этому уровню.
 *
 * Выбор без своего уровня открыт всегда — так устроено большинство. Уровень не
 * назван вовсе (мастер вида, окно черты) — отбирать нечем, и берутся все: там
 * умение выдаётся целиком.
 *
 * @param choices выборы записи.
 * @param level уровень персонажа; не задан — отбора нет.
 * @returns выборы, которые можно спрашивать сейчас.
 */
export function filterChoicesByLevel(
  choices: ClassChoice[],
  level: number | undefined,
): ClassChoice[] {
  if (level === undefined) {
    return choices;
  }

  return choices
    .filter((choice) => !choice.requiredLevel || choice.requiredLevel <= level)
    .map((choice) => narrowOptionPool(choice, level));
}

/**
 * Сужает пул вариантов уровнем персонажа: воззвание «для колдуна 5 уровня» на
 * первом ещё не предлагают. У выборов без уровней вариантов пул не трогается.
 *
 * @param choice выбор из умения.
 * @param level уровень класса, на котором собирается выбор.
 * @returns выбор с пулом по уровню.
 */
function narrowOptionPool(choice: ClassChoice, level: number): ClassChoice {
  const levels = choice.optionRequiredLevels;

  if (!levels) {
    return choice;
  }

  const listed = choice.listed.filter((name) => (levels[name] ?? 0) <= level);

  return listed.length === choice.listed.length
    ? choice
    : { ...choice, listed };
}

/**
 * Варианты, уже взятые на других ступенях того же списка: по правилам один и
 * тот же вариант дважды не берут, и мастер их больше не предлагает. Ответ самой
 * ступени не вычитается — иначе выбранное пропало бы из своего же пикера.
 *
 * Ступени ищутся и среди выборов мастера, и среди ответов: мастер повышения
 * уровня показывает только ступень своего уровня, и взятого на прошлых уровнях
 * в его выборах нет — оно лежит в ответах под id своей ступени
 * (`<список>` и `<список>-<уровень>`, см. `toFeatureOptionChoices`). Без этого
 * воззвание первого уровня предлагалось бы на втором заново.
 *
 * Взятое считается итоговым набором — с заменами: убранное заменой прошлого
 * уровня снова доступно, взятое заменой — занято. Выбор самой замены
 * (идентификатор `<список>-replace-<уровень>`) не предлагает и убранный им же
 * вариант: вернуть его можно только не в этой замене.
 *
 * @param choice выбор, для которого собирается пул.
 * @param selections ответы игрока по идентификаторам выборов; у мастера
 *   повышения уровня — вместе с ответами прошлых уровней с записей листа.
 * @returns взятые варианты; пусто — выбор не из списка вариантов.
 */
export function getTakenOptionValues(
  choice: ClassChoice,
  selections: Record<string, string[]>,
): string[] {
  const poolKey = choice.poolKey;

  if (!poolKey) {
    return [];
  }

  const taken = resolveOptionPicks(poolKey, selections)
    .filter((pick) => pick.sourceId !== choice.id)
    .map((pick) => pick.value);

  const removed =
    getOptionReplacementLevel(choice.id, poolKey) === null
      ? ''
      : (selections[choice.id]?.[0] ?? '');

  return removed ? [...taken, removed] : taken;
}

/**
 * Выборы внутри умения класса: только то, что записано в справочнике.
 *
 * Источников два, оба структурные: механика умения знает и вид выбора, и пул,
 * и количество, а legacy-поле выбора навыков знает одни навыки. Первый
 * непустой и выигрывает: смешивать их нельзя, иначе умение со структурой
 * спросило бы то же самое дважды. Описание умения не разбирается вовсе —
 * умение, у которого выбор не заведён в мастерской, ни о чём не спрашивает.
 *
 * @param featureId идентификатор умения (он же начало id выбора).
 * @param summary умение класса или подкласса.
 * @param level уровень, на котором собирается строка; не задан — отбора нет.
 * @param chosenOptionKeys ключи выбранных вариантов умения: вопросы своей
 *   механики задаёт только взятый вариант. Не заданы — вопросов вариантов нет.
 * @returns выборы умения; пусто — умение ни о чём не спрашивает.
 */
export function getClassFeatureChoices(
  featureId: string,
  summary: ClassFeatureSummary,
  level?: number,
  chosenOptionKeys: ReadonlySet<string> = new Set<string>(),
): ClassChoice[] {
  if (summary.choices.length > 0) {
    return filterChoicesByLevel(
      withoutUnchosenOptionChoices(summary.choices, chosenOptionKeys),
      level,
    );
  }

  const skillChoice = summary.skillChoice;

  if (!skillChoice) {
    return [];
  }

  return [
    {
      id: featureId,
      kind: 'skill-proficiency',
      label: '',
      count: skillChoice.count,
      // Пустой пул в справочнике означает выбор из всех навыков: пустой
      // `listed` резолвится всеми навыками листа в `resolveChoiceOptions`.
      listed: skillChoice.skills,
    },
  ];
}

/**
 * Выборы умения, которые спрашивают ИМЕННО на этом уровне.
 *
 * Мастер повышения уровня спрашивает шаг, а не всё накопленное: оружейных
 * приёмов у воина четыре с четвёртого уровня, но выбирает он там один новый —
 * три прежних уже выбраны. Поэтому выбор со своим уровнем берётся только на
 * своём, а выбор без уровня — на том, где умение и получено.
 *
 * Мастеру создания персонажа нужно обратное — все шаги до текущего уровня
 * разом, — и он берёт {@link getClassFeatureChoices} как есть.
 *
 * Вопрос варианта уровень получает от самого варианта: «Договор гримуара»
 * просит заговоры там, где воззвание взяли, а не на первом уровне колдуна,
 * который к пятому давно пройден. Свой уровень вопроса при этом не забыт — он
 * говорит, когда вопрос вообще открывается, поэтому спрашивают на позднем из
 * двух.
 *
 * @param featureId идентификатор умения на листе.
 * @param summary умение из ответа класса.
 * @param level уровень, который берут сейчас.
 * @param chosenOptionKeys ключи вариантов, выбранных на любом уровне: по ним
 *   отсеиваются вопросы вариантов, от которых игрок отказался.
 * @param optionTakenLevels уровни взятия по ключам вариантов.
 * @returns выборы этого уровня.
 */
function getLevelFeatureChoices(
  featureId: string,
  summary: ClassFeatureSummary,
  level: number,
  chosenOptionKeys: ReadonlySet<string>,
  optionTakenLevels: ReadonlyMap<string, number[]>,
): ClassChoice[] {
  return getClassFeatureChoices(
    featureId,
    summary,
    level,
    chosenOptionKeys,
  ).filter((choice) => {
    if (choice.optionKey) {
      const openLevel = choice.requiredLevel ?? 0;

      return (optionTakenLevels.get(choice.optionKey) ?? []).some(
        (takenLevel) => Math.max(takenLevel, openLevel) === level,
      );
    }

    return choice.requiredLevel
      ? choice.requiredLevel === level
      : summary.level === level;
  });
}

/**
 * Навыки, выбранные во владение в мастере: пул выбора компетентности и вычет
 * для выбора навыка, которым персонаж ещё не владеет.
 *
 * Ответ самого выбора не учитывается. «Первобытное знание» варвара просит
 * навык, которым персонаж не владеет, и свой же ответ вычёркивал выбранный
 * навык из собственного списка сразу после клика: выбор выглядел потерянным, а
 * снять его было нечем.
 *
 * @param choices выборы мастера.
 * @param selections ответы игрока по идентификаторам выборов.
 * @param exceptChoiceId идентификатор выбора, чьи ответы не учитываются.
 * @returns навыки, выбранные во владение остальными выборами мастера.
 */
export function getChosenProficientSkills(
  choices: ClassChoice[],
  selections: Record<string, string[]>,
  exceptChoiceId: string,
): string[] {
  return choices
    .filter(
      (choice) =>
        choice.kind === 'skill-proficiency' && choice.id !== exceptChoiceId,
    )
    .flatMap((choice) => selections[choice.id] ?? []);
}

/**
 * Опции пикера выбора в зависимости от его типа. Единая логика для визардов
 * класса и вида.
 *
 * @param choice распознанный выбор.
 * @param context контекст резолюции (навыки, языки, инструменты).
 * @returns список опций для селектора.
 */
export function resolveChoiceOptions(
  choice: ClassChoice,
  context: ChoiceOptionContext,
): string[] {
  if (choice.kind === 'skill-proficiency') {
    const listed = choice.listed.length ? choice.listed : context.skillNames;

    if (!choice.excludeOwned) {
      return listed;
    }

    // «Умелый» просит навыки, которых у персонажа нет: повторное владение по
    // правилам 2024 ничего не даёт, и такой выбор был бы пустым.
    const owned = new Set([
      ...context.proficientSkillNames,
      ...context.chosenProficientSkills,
    ]);

    return listed.filter((name) => !owned.has(name));
  }

  if (choice.kind === 'skill-expertise') {
    // Выбор, который даёт и владение, не требует владеть навыком заранее:
    // пул — перечень записи.
    if (choice.grantsProficiency) {
      return choice.listed.length ? choice.listed : context.skillNames;
    }

    const ownedSkills = uniq([
      ...context.proficientSkillNames,
      ...context.chosenProficientSkills,
    ]);

    if (!choice.listed.length) {
      return ownedSkills;
    }

    const listedSkills = new Set(choice.listed);

    return ownedSkills.filter((name) => listedSkills.has(name));
  }

  if (choice.kind === 'option') {
    // Пул — варианты самой записи, уже суженные уровнем персонажа. Взятое на
    // других ступенях списка вычитается: одно и то же воззвание по правилам
    // дважды не берут. Помеченный автором вариант — исключение: его берут
    // повторно, и из списка он не уходит
    const repeatable = new Set(choice.repeatableOptions ?? []);

    const taken = new Set(
      (context.takenOptionValues ?? []).filter((name) => !repeatable.has(name)),
    );

    // Варианты книг, выключенных в профиле, не предлагаются вовсе
    const excluded = new Set([...taken, ...(choice.disabledOptions ?? [])]);

    return excluded.size
      ? choice.listed.filter((name) => !excluded.has(name))
      : choice.listed;
  }

  // Пул характеристик, вариантов повышения, списков заклинаний и типов урона
  // перечислен в самой механике черты, а пул заклинаний собирается поиском по
  // каталогу и приходит уже готовым: и то, и другое лежит в `listed`. Без этой
  // ветки они провалились бы в выбор инструмента ниже.
  if (
    choice.kind === 'spellcasting-ability'
    || choice.kind === 'spell'
    || choice.kind === 'spell-list'
    || choice.kind === 'ability-score'
    || choice.kind === 'ability-variant'
    || choice.kind === 'damage-type'
  ) {
    return choice.listed;
  }

  if (choice.kind === 'saving-throw') {
    if (!choice.excludeOwned) {
      return choice.listed;
    }

    // «Устойчивый» и «Здоровяк» просят характеристику, спасброском которой
    // персонаж не владеет: владение из этого выбора и есть вся его суть.
    const owned = new Set(context.proficientSavingThrowNames);

    return choice.listed.filter((name) => !owned.has(name));
  }

  if (choice.kind === 'mastery-property') {
    // Пул — сами приёмы: их справочник свой, из восьми, и владение оружием
    // здесь ни при чём.
    return choice.listed.length ? choice.listed : WEAPON_MASTERY_PROPERTY_NAMES;
  }

  if (choice.kind === 'weapon-mastery') {
    const listed = choice.listed.length
      ? choice.listed
      : context.ownedWeaponNames;

    if (!choice.onlyOwnedWeapons) {
      return listed;
    }

    const owned = new Set(context.ownedWeaponNames);

    return listed.filter((name) => owned.has(name));
  }

  if (choice.kind === 'language') {
    const known = new Set(context.knownLanguages);

    return context.allLanguages.filter((name) => !known.has(name));
  }

  // Черта выбирается своим пикером каталога, а не селектом: в `listed` у неё
  // лежат url, а не названия. Пустой список — сигнал вызывающему, что выбор
  // ему не по зубам; без этой ветки он проваливался в инструменты ниже, и
  // «Универсальность» человека предлагала инструменты алхимика вместо черты.
  if (choice.kind === 'feat') {
    return [];
  }

  const knownTools = new Set(context.knownTools);

  const toolOptions = choice.listed.length ? choice.listed : context.allTools;

  return toolOptions.filter((name) => !knownTools.has(name));
}

/**
 * Классы, из чьих списков идёт выбор заклинания.
 *
 * Пул сужается ответом игрока: «Посвящённый в магию» сначала спрашивает список —
 * жреца, друида или волшебника, — и только потом даёт выбрать из него заговоры.
 * По правилам список один, а не объединение перечисленных в черте, поэтому
 * названный класс вытесняет остальные. Ответа ещё нет — пул задан фильтром.
 *
 * @param choice выбор заклинания.
 * @param choices все выборы черты (среди них ищется названный ответ).
 * @param answers ответы игрока по id выбора.
 * @returns url классов для фильтра поиска.
 */
export function getChoiceSpellClassUrls(
  choice: ClassChoice,
  choices: ClassChoice[],
  answers: Record<string, string[]>,
): string[] {
  const filter = choice.spellFilter;

  const listed = (filter?.classes ?? []).flatMap((characterClass) =>
    characterClass.url ? [characterClass.url] : [],
  );

  const key = filter?.classesFromChoiceKey;

  if (!key) {
    return listed;
  }

  const source = choices.find(
    (candidate) =>
      candidate.kind === 'spell-list' && candidate.id.endsWith(`:${key}`),
  );

  const answer = source ? answers[source.id]?.[0] : undefined;

  const named = answer ? source?.optionValues?.[answer] : undefined;

  return named ? [named] : listed;
}

/**
 * Выборы черты, которые показываются игроку при уже данных ответах.
 *
 * Варианты повышения характеристик соединены «или»: сперва игрок отвечает, каким
 * из них воспользоваться, и только после этого появляется пикер характеристик
 * выбранного варианта. Пока вариант не выбран, пикеров повышения нет вовсе —
 * иначе игрок заполнил бы оба и получил обе прибавки разом.
 *
 * @param choices выборы черты.
 * @param answers ответы игрока по id выбора.
 * @returns выборы, которые показываются сейчас.
 */
export function getVisibleFeatChoices(
  choices: ClassChoice[],
  answers: Record<string, string[]>,
): ClassChoice[] {
  const variant = choices.find((choice) => choice.kind === 'ability-variant');

  const chosen = variant ? answers[variant.id]?.[0] : undefined;

  const chosenIndex = chosen ? (variant?.listed.indexOf(chosen) ?? -1) : -1;

  return choices.filter((choice) => {
    // Выбор заклинаний ждёт ответа про класс: до него пул собран не из того
    // списка, и игрок выбирал бы заклинания, которых черта не даёт
    if (
      choice.kind === 'spell'
      && !isSpellChoiceReady(choice, choices, answers)
    ) {
      return false;
    }

    return (
      choice.kind !== 'ability-score'
      || !variant
      || choice.abilityBonus?.variantIndex === chosenIndex
    );
  });
}

/**
 * Отвечен ли выбор класса, из списка которого идёт выбор заклинания. Выбор, ни
 * на какой класс не ссылающийся, готов сразу: его пул задан фильтром.
 *
 * @param choice выбор заклинания.
 * @param choices все выборы черты.
 * @param answers ответы игрока по id выбора.
 * @returns готов ли выбор заклинания к показу.
 */
function isSpellChoiceReady(
  choice: ClassChoice,
  choices: ClassChoice[],
  answers: Record<string, string[]>,
): boolean {
  const key = choice.spellFilter?.classesFromChoiceKey;

  if (!key) {
    return true;
  }

  const source = choices.find(
    (candidate) =>
      candidate.kind === 'spell-list' && candidate.id.endsWith(`:${key}`),
  );

  return !source || !!answers[source.id]?.length;
}

/**
 * Вопрос «какая характеристика» у группы выдачи, а не у черты целиком.
 *
 * @param id id выбора.
 * @returns `true` — вопрос группы выдачи.
 */
function isGrantedSpellAbilityChoiceId(id: string): boolean {
  return (id.split(':').at(-1) ?? '').startsWith(
    GRANTED_SPELL_ABILITY_CHOICE_KEY_PREFIX,
  );
}

/**
 * Характеристика по подписи — так ответ хранит пикер.
 *
 * @param label подпись характеристики.
 * @returns ключ характеристики; undefined — подпись не узнана.
 */
function findAbilityByLabel(label: string | undefined): AbilityKey | undefined {
  return label
    ? ABILITY_ORDER.find((key) => ABILITY_LABELS[key] === label)
    : undefined;
}

/**
 * Заклинания черты с характеристикой, которую игрок назвал у их группы выдачи
 * («Интеллект, Мудрость или Харизма — на ваш выбор»).
 *
 * @param summary деталь черты.
 * @param answers ответы игрока по ключу выбора.
 * @returns заклинания черты; без вопросов у групп — как есть.
 */
function withGrantedSpellAbilities(
  summary: FeatSummary,
  answers: Record<string, string[]>,
): CharacterSpell[] {
  const spells = summary.spells ?? [];
  const byUrl = new Map<string, AbilityKey>();

  for (const link of summary.grantedSpellAbilityChoices ?? []) {
    const ability = findAbilityByLabel(answers[link.key]?.[0]);

    if (ability) {
      for (const url of link.urls) {
        byUrl.set(url, ability);
      }
    }
  }

  if (!byUrl.size) {
    return spells;
  }

  return spells.map((spell) => {
    const ability = byUrl.get(spell.url);

    return ability && !spell.spellcastingAbility
      ? { ...spell, spellcastingAbility: ability }
      : spell;
  });
}

/**
 * Заклинательная характеристика черты: названная игроком либо заданная самой
 * чертой. От неё считаются атака и Сл спасброска её заклинаний.
 *
 * Ответ игрока хранится подписью характеристики — пикер работает с подписями, а
 * не с ключами, — поэтому подпись переводится обратно в ключ.
 *
 * @param summary деталь черты.
 * @param answers ответы игрока по id выбора.
 * @returns характеристика; null — черта её не задаёт, и заклинания считаются
 *   от характеристики класса.
 */
export function getFeatSpellcastingAbility(
  summary: FeatSummary,
  answers: Record<string, string[]>,
): AbilityKey | null {
  // Вопрос группы выдачи сюда не идёт: его ответ ложится только на заклинания
  // своей группы, а не на все заклинания черты
  const choice = summary.choices.find(
    (candidate) =>
      candidate.kind === 'spellcasting-ability'
      && !isGrantedSpellAbilityChoiceId(candidate.id),
  );

  const named = choice ? answers[choice.id]?.[0] : undefined;

  return findAbilityByLabel(named) ?? summary.spellcastingAbility;
}

/**
 * Выбор списка заклинаний с подписями классов из каталога.
 *
 * В механике черты перечислены ссылки классов, а снимка названия у них может не
 * быть — записи, сохранённые до того, как редактор начал его писать. Без
 * подписи игрок увидел бы в пикере слаг «wizard-phb» вместо «Волшебник».
 * Класс, которого в каталоге нет, остаётся ссылкой: выбросить его значило бы
 * молча урезать пул.
 *
 * @param choice выбор черты.
 * @param classes классы каталога.
 * @returns выбор с подписями; не про список заклинаний — возвращается как есть.
 */
export function withSpellListClassNames(
  choice: ClassChoice,
  classes: ClassOption[],
): ClassChoice {
  if (choice.kind !== 'spell-list') {
    return choice;
  }

  const nameByUrl = new Map(classes.map((option) => [option.url, option.name]));

  const named = Object.entries(choice.optionValues ?? {}).map(
    ([label, url]) => [nameByUrl.get(url) ?? label, url] as const,
  );

  return {
    ...choice,
    listed: named.map(([label]) => label),
    optionValues: Object.fromEntries(named),
  };
}

/**
 * Собственные выборы черты, взятой выбором черты в мастере («Универсальность»
 * человека): список заклинаний, заклинательная характеристика, заговоры и всё
 * прочее, о чём черта спрашивает сама.
 *
 * Повышения характеристик среди них нет: его спрашивают слоты поля выбора
 * черты, и второй вопрос о том же дал бы прибавку дважды. Выбор списка
 * заклинаний получает подписи классов из каталога (см. `withSpellListClassNames`).
 *
 * @param summary деталь выбранной черты.
 * @param classes классы каталога.
 * @returns выборы черты без повышения характеристик.
 */
export function getPickedFeatChoices(
  summary: FeatSummary,
  classes: ClassOption[],
): ClassChoice[] {
  return summary.choices
    .filter(
      (choice) =>
        choice.kind !== 'ability-score' && choice.kind !== 'ability-variant',
    )
    .map((choice) => withSpellListClassNames(choice, classes));
}

/**
 * Ответы игрока на выборы черты (или даров предыстории) по ключу выбора: id
 * пикера — это `<источник>:<url>:<ключ>`, а в записи ответы лежат под самим
 * ключом, потому что у повторяемой черты id записи получает ещё и уникальный
 * суффикс.
 *
 * Выборы повышения характеристик пропускаются: их заводит сам лист, ключа
 * выбора в механике у них нет, а ответ уходит в прибавки к характеристикам.
 *
 * @param choices выборы черты или даров предыстории.
 * @param answers ответы игрока по id выбора.
 * @returns ответы по ключу выбора.
 */
export function collectFeatChoiceAnswers(
  choices: ClassChoice[],
  answers: Record<string, string[]>,
): Record<string, string[]> {
  const answersByKey: Record<string, string[]> = {};

  for (const choice of choices) {
    if (choice.kind === 'ability-score' || choice.kind === 'ability-variant') {
      continue;
    }

    const values = answers[choice.id] ?? [];
    const key = choice.id.split(':').at(-1) ?? '';

    if (key && values.length) {
      answersByKey[key] = values;
    }
  }

  return answersByKey;
}

/**
 * Ответы игрока на собственные выборы черты, взятой выбором черты в мастере, —
 * в том виде, в каком их ждёт запись черты (`buildFeatFeature`): владения
 * снимком, остальное ответом по ключу выбора, названная характеристика — для
 * заклинаний черты. Так же отвечает окно добавления черты, поэтому черта из
 * мастера ложится на лист той же записью.
 *
 * @param summary деталь выбранной черты.
 * @param ownChoices собственные выборы черты (см. `getPickedFeatChoices`).
 * @param answers ответы игрока по id выбора.
 * @param proficientSkillNames навыки, которыми персонаж уже владеет.
 * @returns поля записи черты, собранные из ответов.
 */
export function collectPickedFeatGrants(
  summary: FeatSummary,
  ownChoices: ClassChoice[],
  answers: Record<string, string[]>,
  proficientSkillNames: string[],
): {
  proficiencies: Partial<GrantedProficiencies>;
  choiceAnswers: Record<string, string[]>;
  spellcastingAbility: AbilityKey | null;
} {
  return {
    proficiencies: collectChosenProficiencies(
      ownChoices,
      answers,
      proficientSkillNames,
    ),
    choiceAnswers: collectFeatChoiceAnswers(ownChoices, answers),
    spellcastingAbility: getFeatSpellcastingAbility(summary, answers),
  };
}

/**
 * Сколько опций требуется выбрать: распознанное из прозы количество не может
 * превышать длину списка. Количество приезжает из эвристики по тексту, и
 * завышенное число делало шаг визарда непроходимым — условие «выбрано меньше
 * требуемого» не выполнить, а кнопка «Далее» остаётся заблокированной.
 *
 * @param choice распознанный выбор.
 * @param options доступные опции выбора.
 * @returns требуемое число опций.
 */
export function getRequiredChoiceCount(
  choice: ClassChoice,
  options: string[],
): number {
  return Math.min(choice.count, options.length);
}

/**
 * Подпись о ходе выбора для шапки списка описаний вариантов: в длинном списке
 * воззваний игрок иначе не видит, сколько ему ещё осталось взять.
 *
 * @param selectedCount сколько вариантов уже выбрано.
 * @param requiredCount сколько нужно выбрать; 0 — предела нет.
 * @returns строка вида «Выбрано 1 из 2»; без предела — «Выбрано 1».
 */
export function getChoiceSelectionSummary(
  selectedCount: number,
  requiredCount: number,
): string {
  const { chosen, of } = SHEET_CHOICE_OPTIONS_LABELS;

  return requiredCount > 0
    ? `${chosen} ${selectedCount} ${of} ${requiredCount}`
    : `${chosen} ${selectedCount}`;
}

/**
 * Пометки навыков, которыми персонаж уже владеет: название навыка → подпись для
 * списка выбора. По правилам 2024 повторное владение ничего не даёт (бонус
 * мастерства не складывается) и компетенцию не выдаёт, поэтому такие навыки
 * помечаются, но остаются доступными: у мастера может действовать правило 2014
 * «возьми взамен другое владение».
 *
 * @param skills навыки персонажа.
 * @returns пометки по названиям навыков, которыми персонаж владеет.
 */
export function getOwnedSkillHints(
  skills: CharacterSkill[],
): Record<string, string> {
  return Object.fromEntries(
    skills
      .filter((skill) => skill.proficiency !== 'none')
      .map((skill) => [skill.name, SKILL_OWNED_HINTS[skill.proficiency]]),
  );
}

/**
 * Пометки опций выбора: они нужны только выбору владения навыком. Опции выбора
 * компетенции и так собраны из навыков с владением, а известные языки и
 * инструменты `resolveChoiceOptions` вырезает из списка.
 *
 * @param choice распознанный выбор.
 * @param skills навыки персонажа.
 * @returns пометки по названиям опций выбора.
 */
function getChoiceSkillHints(
  choice: ClassChoice,
  skills: CharacterSkill[],
): Record<string, string> {
  return choice.kind === 'skill-proficiency' ? getOwnedSkillHints(skills) : {};
}

/**
 * Одна и та же пометка на все названия: словарь пометок собирается из двух
 * таких наборов.
 *
 * @param names названия вариантов.
 * @param hint пометка.
 * @returns пометки по названиям.
 */
function toSameHints(names: string[], hint: string): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, hint]));
}

/**
 * Пометки вариантов выбора заклинания: заклинание уже есть у персонажа либо
 * его берёт другой выбор того же мастера. Известное перекрывает выбранное:
 * заклинание из книги остаётся известным, даже если его отметили ещё где-то.
 *
 * @param knownSpellNames названия заклинаний, известных персонажу.
 * @param chosenSpellNames названия заклинаний, взятых другими выборами мастера.
 * @returns пометки по названиям заклинаний.
 */
function getSpellChoiceHints(
  knownSpellNames: string[],
  chosenSpellNames: string[],
): Record<string, string> {
  return {
    ...toSameHints(chosenSpellNames, SPELL_OWNED_HINTS.chosen),
    ...toSameHints(knownSpellNames, SPELL_OWNED_HINTS.known),
  };
}

/** Из чего складываются пометки вариантов выбора. */
export interface ChoiceHintsInput {
  /** Навыки персонажа: у выбора владения помечаются уже имеющиеся. */
  skills: CharacterSkill[];

  /** Названия заклинаний, которые персонаж уже знает. */
  knownSpellNames: string[];

  /** Названия заклинаний, взятых другими выборами того же мастера. */
  chosenSpellNames: string[];
}

/**
 * Пометки опций пикера: навыки, которыми персонаж уже владеет, и заклинания,
 * которые он уже знает. Опции выбора компетенции и так собраны из навыков с
 * владением, а известные языки и инструменты `resolveChoiceOptions` вырезает
 * из списка — заклинание же из пула не убирается: пул собирается поиском по
 * каталогу, и вырезанное молча уменьшило бы список, ничего не объяснив.
 *
 * @param choice распознанный выбор.
 * @param input навыки персонажа и известные заклинания.
 * @returns пометки по названиям опций выбора.
 */
export function getChoiceHints(
  choice: ClassChoice,
  input: ChoiceHintsInput,
): Record<string, string> {
  if (choice.kind === 'spell') {
    return getSpellChoiceHints(input.knownSpellNames, input.chosenSpellNames);
  }

  return getChoiceSkillHints(choice, input.skills);
}

/**
 * Заклинания, взятые другими выборами того же мастера: повышение сразу на
 * несколько уровней спрашивает заклинания не по одному разу, и одно и то же
 * заклинание в двух выборах ляжет на лист единственной записью. Ответ самого
 * выбора не считается — иначе выбранное здесь помечалось бы «уже выбрано».
 *
 * @param choice выбор, для которого собираются пометки.
 * @param choices все выборы мастера.
 * @param selections ответы игрока по идентификаторам выборов.
 * @returns названия заклинаний других выборов.
 */
export function getChosenSpellNames(
  choice: ClassChoice,
  choices: ClassChoice[],
  selections: Record<string, string[]>,
): string[] {
  return choices
    .filter((other) => other.kind === 'spell' && other.id !== choice.id)
    .flatMap((other) => selections[other.id] ?? []);
}

/**
 * Подпись поля выбора: «Выберите 2»; без предела — просто «Выберите».
 *
 * @param count сколько нужно выбрать; 0 — без предела.
 * @returns подпись.
 */
export function getChoiceChooseLabel(count: number): string {
  return count > 0
    ? `${CHOICE_SELECT_PLACEHOLDER} ${count}`
    : CHOICE_SELECT_PLACEHOLDER;
}

/**
 * Сколько вариантов требует выбор с учётом готовности пула.
 *
 * Готовый пул ограничивает требование своей длиной — как и раньше, иначе
 * завышенное в прозе число запирало бы шаг. Пул в пути или не загрузившийся
 * длины не имеет: требование остаётся полным, чтобы игрок не прошёл шаг с
 * «Выберите 0» и без заклинания, которое ему положено.
 *
 * @param choice распознанный выбор.
 * @param optionCount сколько вариантов в пуле.
 * @param status готовность пула.
 * @returns требуемое число вариантов.
 */
export function getChoiceRequiredCount(
  choice: ClassChoice,
  optionCount: number,
  status: SheetChoicePoolStatus = 'ready',
  proficiencyBonus?: number,
): number {
  const count = getChoiceCount(choice, proficiencyBonus);

  return status === 'ready' ? Math.min(count, optionCount) : count;
}

/**
 * Сколько вариантов даёт выбор: записанное количество, а у выбора «по бонусу
 * мастерства» — сам бонус. Без бонуса (мастер его не знает) остаётся
 * записанное количество, как до появления флага.
 *
 * @param choice распознанный выбор.
 * @param proficiencyBonus бонус мастерства персонажа.
 * @returns количество вариантов.
 */
export function getChoiceCount(
  choice: ClassChoice,
  proficiencyBonus?: number,
): number {
  return choice.countEqualsProficiencyBonus && proficiencyBonus
    ? Math.max(1, proficiencyBonus)
    : choice.count;
}

/**
 * Пул заклинаний без одноимённых записей: остаётся первая по порядку пула.
 *
 * Ответ выбора заклинания хранится названием, а не url, поэтому две записи
 * каталога с одним названием (`friends` и `friends-phb` на деве) отмечались бы
 * в пикере вместе и обе ложились бы на лист. Вторую запись выбрать всё равно
 * нельзя — по названию она от первой неотличима.
 *
 * @param pool заклинания пула из поиска по каталогу.
 * @returns пул без повторов названий.
 */
export function uniqueSpellsByName<Spell extends CharacterSpell>(
  pool: Spell[],
): Spell[] {
  return uniqBy(pool, (spell) => spell.name);
}

/**
 * Варианты пикера из пула заклинаний: по кругам, внутри круга по алфавиту.
 * Значение — название: так ответы выбора заклинания хранились и до пикера.
 *
 * @param pool заклинания пула.
 * @param hints пометки по названиям: «уже известно», «уже выбрано».
 * @returns варианты пикера с описанием по url заклинания.
 */
export function toSpellPickerOptions(
  pool: CharacterSpell[],
  hints: Record<string, string> = {},
): SheetChoiceOption[] {
  return [...pool]
    .sort(
      (left, right) =>
        left.level - right.level || left.name.localeCompare(right.name, 'ru'),
    )
    .map((spell) => ({
      value: spell.name,
      label: spell.name,
      sublabel: spell.school,
      group: getSpellGroupLabel(spell.level),
      ...(hints[spell.name] ? { hint: hints[spell.name] } : {}),
      detail: { kind: 'spell', url: spell.url },
    }));
}

/**
 * Варианты пикера из пула черт. Значение — url: по нему черта догружается из
 * справочника при применении.
 *
 * @param options черты пула.
 * @returns варианты пикера с описанием по url черты.
 */
export function toFeatPickerOptions(
  options: FeatSelectOption[],
): SheetChoiceOption[] {
  return [...options]
    .sort((left, right) => left.name.localeCompare(right.name, 'ru'))
    .map((feat) => ({
      value: feat.url,
      label: feat.name,
      badges: feat.sourceLabel ? [feat.sourceLabel] : [],
      detail: { kind: 'feat', url: feat.url },
    }));
}

/**
 * Варианты пикера из подклассов, разрешённых источниками профиля.
 *
 * @param options подклассы.
 * @returns варианты пикера с описанием по url подкласса.
 */
export function toSubclassPickerOptions(
  options: ClassOption[],
): SheetChoiceOption[] {
  return options.map((option) => ({
    value: option.url,
    label: option.name,
    // Английское название второй строкой: одноимённые подклассы разных книг
    // различаются им так же, как бейджем источника
    sublabel: option.nameEng,
    badges: option.sourceLabel ? [option.sourceLabel] : [],
    detail: { kind: 'class', url: option.url },
  }));
}

/**
 * Варианты пикера для слота прибавки черты: характеристики, среди которых
 * черта раскладывает +1. Упёршаяся в предел остаётся в списке, но недоступна —
 * иначе выбор молча пропал бы при применении.
 *
 * @param scores итоговые характеристики персонажа.
 * @param allowed характеристики, которые черта разрешает; пусто — любые.
 * @returns варианты пикера.
 */
export function toAbilityPickerOptions(
  scores: Record<AbilityKey, number>,
  allowed: AbilityKey[],
): SheetChoiceOption[] {
  const keys = allowed.length > 0 ? allowed : ABILITY_ORDER;

  return keys.map((key) => {
    const score = scores[key];

    const isMaxed = getAbilityIncreaseHeadroom(score) === 0;

    return {
      value: key,
      label: ABILITY_LABELS[key],
      sublabel: isMaxed
        ? `${score} — ${SHEET_CHOICE_PICKER_LABELS.abilityMaxed}`
        : `${score} → ${score + 1}`,
      disabled: isMaxed,
    };
  });
}

/**
 * Варианты пикера из одних названий: список навыков или инструментов homebrew-
 * формы, где записи справочника за выбором нет.
 *
 * @param names названия вариантов.
 * @param hints пометки по названиям.
 * @returns варианты пикера.
 */
export function toNamedPickerOptions(
  names: string[],
  hints: Record<string, string> = {},
): SheetChoiceOption[] {
  return names.map((name) => ({
    value: name,
    label: name,
    ...(hints[name] ? { hint: hints[name] } : {}),
  }));
}

/** Чем дополняются варианты пикера, кроме самих названий. */
export interface ChoicePickerOptionsInput {
  /**
   * Пометки по названиям: навык, которым персонаж уже владеет, заклинание,
   * которое он уже знает.
   */
  hints?: Record<string, string>;

  /** Пул заклинаний выбора — у `kind: 'spell'` варианты берутся из него. */
  spellPool?: SpellCatalogItem[];

  /** Инструменты каталога: по ним у выбора инструмента появляется описание. */
  toolEntries?: ToolCatalogEntry[];
}

/**
 * Поля варианта, которые зависят от вида выбора: описание варианта умения из
 * записи класса, описание инструмента по записи каталога.
 *
 * @param choice распознанный выбор.
 * @param name название варианта.
 * @param input дополнения к вариантам.
 * @returns поля варианта сверх названия; пусто — вариант без описания.
 */
function getChoicePickerOptionExtras(
  choice: ClassChoice,
  name: string,
  input: ChoicePickerOptionsInput,
): Partial<SheetChoiceOption> {
  if (choice.kind === 'option') {
    const entry = (choice.optionDetails ?? []).find(
      (candidate) => candidate.name === name,
    );

    if (!entry) {
      return {};
    }

    // Пометок «можно взять повторно» и «с 2 уровня» в строке нет: список
    // вариантов и так показан только тот, что игроку доступен, а условия
    // варианта разобраны в его описании
    return {
      sublabel: entry.nameEng,
      badges: entry.source ? [entry.source.name.label] : [],
      detail: {
        kind: 'markup',
        description: entry.description,
        prerequisite: entry.prerequisite,
        additional: entry.additional,
        grantedSpells: entry.grantedSpells,
        source: entry.source,
      },
    };
  }

  if (choice.kind === 'tool') {
    const url = (input.toolEntries ?? []).find(
      (entry) => entry.name === name,
    )?.url;

    return url ? { detail: { kind: 'item', url } } : {};
  }

  return {};
}

/**
 * Варианты единого пикера для выбора записи.
 *
 * Названия приходят из `resolveChoiceOptions` — пикер их не переписывает,
 * значение варианта равно названию, как хранится ответ. Заклинания —
 * исключение: их пул собирается поиском и приходит записями каталога, а не
 * названиями.
 *
 * @param choice распознанный выбор.
 * @param names названия вариантов.
 * @param input дополнения: пометки, пул заклинаний, каталог инструментов.
 * @returns варианты пикера.
 */
export function toChoicePickerOptions(
  choice: ClassChoice,
  names: string[],
  input: ChoicePickerOptionsInput = {},
): SheetChoiceOption[] {
  if (choice.kind === 'spell') {
    return toSpellPickerOptions(input.spellPool ?? [], input.hints ?? {});
  }

  const hints = input.hints ?? {};

  return names.map((name) => ({
    value: name,
    label: name,
    ...(hints[name] ? { hint: hints[name] } : {}),
    ...getChoicePickerOptionExtras(choice, name, input),
  }));
}

/**
 * Круги, которые уходят в фильтр поиска пула заклинаний. Точный круг задаётся
 * одним значением; «не выше круга» — перечислением с первого круга до него,
 * потому что фильтр каталога знает только точные круги. Заговоры в «не выше
 * круга» не входят: это выбор заклинаний под ячейки, а заговор спрашивается
 * своим выбором с точным нулевым кругом.
 *
 * Круг «по ячейкам» — другое дело: «заговор или заклинание, для которого у вас
 * есть ячейки» («Магические открытия» барда) берёт и заговоры, и все круги до
 * старшего, доступного персонажу.
 *
 * @param filter ограничения пула из механики записи.
 * @param maxSpellLevel старший круг, доступный персонажу.
 * @returns круги для параметра `level`; пусто — круг не ограничен.
 */
export function getChoiceSpellLevels(
  filter: FeatSpellChoiceFilter,
  maxSpellLevel: number,
): number[] {
  if (filter.level !== null) {
    return [filter.level];
  }

  if (filter.maxLevelFromSlots) {
    return SPELL_LEVELS.filter((spellLevel) => spellLevel <= maxSpellLevel);
  }

  const { maxLevel } = filter;

  if (maxLevel === null) {
    return [];
  }

  return SPELL_LEVELS.filter(
    (spellLevel) => spellLevel > CANTRIP_SPELL_LEVEL && spellLevel <= maxLevel,
  );
}

/**
 * Пояснение к выбору заклинания по фильтру пула: «Умение даёт заклинание
 * 6 уровня из списка класса Колдун на выбор».
 *
 * @param choice выбор заклинания.
 * @returns пояснение.
 */
function getSpellChoiceExplanation(choice: ClassChoice): string {
  const filter = choice.spellFilter;

  const {
    prefix,
    cantrip,
    spell,
    maxLevelPrefix,
    levelSuffix,
    fromSlots,
    classPrefix,
    listedSuffix,
    suffix,
  } = SHEET_CHOICE_SPELL_EXPLANATION;

  // Перечисленный пул: уровень и класс у каждого заклинания свои, и говорить о
  // них нечего — игрок выбирает из того, что записал автор
  if (choice.listedSpells?.length) {
    return `${prefix} ${spell} ${listedSuffix} ${suffix}`;
  }

  const subject = (() => {
    if (!filter) {
      return spell;
    }

    if (filter.level === 0) {
      return cantrip;
    }

    if (filter.level !== null) {
      return `${spell} ${filter.level} ${levelSuffix}`;
    }

    if (filter.maxLevel !== null) {
      return `${spell} ${maxLevelPrefix} ${filter.maxLevel} ${levelSuffix}`;
    }

    if (filter.maxLevelFromSlots) {
      return fromSlots;
    }

    return spell;
  })();

  const classNames = (filter?.classes ?? [])
    .map((characterClass) => characterClass.name)
    .filter(Boolean);

  const source = classNames.length
    ? ` ${classPrefix} ${classNames.join(', ')}`
    : '';

  return `${prefix} ${subject}${source} ${suffix}`;
}

/**
 * Пояснение к выбору: почему игрок здесь и сейчас что-то выбирает. У выбора
 * заклинания складывается из фильтра пула, у остальных — подпись по виду.
 *
 * @param choice распознанный выбор.
 * @returns пояснение под заголовком поля.
 */
export function getChoiceExplanation(choice: ClassChoice): string {
  if (choice.kind === 'spell') {
    return getSpellChoiceExplanation(choice);
  }

  const explanation =
    choice.kind === 'skill-expertise' && choice.grantsProficiency
      ? SHEET_CHOICE_SKILL_PROFICIENCY_EXPERTISE_EXPLANATION
      : SHEET_CHOICE_EXPLANATION_LABELS[choice.kind];

  const { linkedAbilityBonus } = choice;

  return linkedAbilityBonus
    ? `${explanation}. ${SHEET_CHOICE_LINKED_ABILITY_BONUS_LABELS.prefix} +${linkedAbilityBonus.bonus}, ${SHEET_CHOICE_LINKED_ABILITY_BONUS_LABELS.limit} ${linkedAbilityBonus.upto}`
    : explanation;
}

/**
 * Подзаголовок окна выбора: откуда выбор и сколько выбрать —
 * «Класс: Колдун · 11 уровень · Таинственный арканум · выберите 1».
 *
 * @param origin умение, его источник и уровень; не задано — только счёт.
 * @param requiredCount сколько нужно выбрать; 0 — без предела.
 * @returns подзаголовок.
 */
export function getChoiceModalSubtitle(
  origin: SheetChoiceOrigin | undefined,
  requiredCount: number,
): string {
  const originParts = origin
    ? [
        origin.level
          ? `${origin.originLabel} · ${origin.level} ${LEVEL_UP_WIZARD_LABELS.levelWord}`
          : origin.originLabel,
        origin.featureName,
      ]
    : [];

  return [...originParts, getChoiceChooseLabel(requiredCount).toLowerCase()]
    .filter(Boolean)
    .join(' · ');
}

/** Из чего собирается выбор для единого пикера. */
export interface ChoiceControlInput extends ChoicePickerOptionsInput {
  /** Названия вариантов из `resolveChoiceOptions`. */
  names: string[];

  /** Готовность пула; не задана — пул готов. */
  status?: SheetChoicePoolStatus;

  /** Откуда выбор — для подзаголовка окна. */
  origin?: SheetChoiceOrigin;

  /**
   * Бонус мастерства персонажа — количество у выбора «равно бонусу
   * мастерства». Не задан — берётся записанное количество.
   */
  proficiencyBonus?: number;

  /**
   * Своё пояснение вместо подписи по виду выбора: владения самого класса даёт
   * не умение, и «Умение даёт…» там сбивало бы с толку.
   */
  explanation?: string;
}

/**
 * Предупреждение под полем выбора о повторе: и владение навыком, и знание
 * заклинания второй раз ничего персонажу не добавляют. Показывает его поле —
 * и только когда игрок отметил помеченный вариант.
 *
 * @param choice распознанный выбор.
 * @returns предупреждение; пусто — повторить в этом выборе нечего.
 */
function getChoiceDuplicateWarning(choice: ClassChoice): string {
  if (choice.kind === 'spell') {
    return SPELL_DUPLICATE_WARNING;
  }

  return choice.kind === 'skill-proficiency' ? SKILL_DUPLICATE_WARNING : '';
}

/**
 * Выбор записи, готовый к показу единым пикером. Одна сборка на все мастера
 * листа: у каждого был свой набор помощников для подписи, счёта и опций, и они
 * расходились при каждой правке.
 *
 * @param choice распознанный выбор.
 * @param input названия, готовность пула, дополнения и источник выбора.
 * @returns выбор для пикера.
 */
export function buildChoiceControl(
  choice: ClassChoice,
  input: ChoiceControlInput,
): SheetChoiceControl {
  const status = input.status ?? 'ready';

  const options = toChoicePickerOptions(choice, input.names, input);

  const requiredCount = getChoiceRequiredCount(
    choice,
    options.length,
    status,
    input.proficiencyBonus,
  );

  const title =
    choice.label
    || SHEET_FEAT_CHOICE_LABELS[choice.kind]
    || getChoiceChooseLabel(requiredCount);

  return {
    choice,
    options,
    requiredCount,
    status,
    title,
    explanation: input.explanation ?? getChoiceExplanation(choice),
    modalTitle: title,
    modalSubtitle: getChoiceModalSubtitle(input.origin, requiredCount),
    warning: getChoiceDuplicateWarning(choice),
  };
}

/**
 * Применение выбранных навыков к списку навыков персонажа: экспертиза
 * перекрывает владение; уровень владения повышается только с «нет владения».
 *
 * @param skills навыки персонажа.
 * @param proficient навыки для владения.
 * @param expertise навыки для экспертизы.
 * @returns новый список навыков с применёнными уровнями.
 */
export function applySkillProficiencies(
  skills: CharacterSkill[],
  proficient: string[],
  expertise: string[],
): CharacterSkill[] {
  const proficientSet = new Set(proficient);
  const expertiseSet = new Set(expertise);

  return skills.map((skill): CharacterSkill => {
    if (expertiseSet.has(skill.name)) {
      return { ...skill, proficiency: 'expertise' };
    }

    if (proficientSet.has(skill.name) && skill.proficiency === 'none') {
      return { ...skill, proficiency: 'proficient' };
    }

    return skill;
  });
}

/**
 * Снятие маркеров разметки каталога с прозы владений («{@item Инструменты
 * повара|url:cook-s-utensils-phb}» → «Инструменты повара»). Разбор идёт общим
 * парсером разметки: в ответах API маркеры бывают битыми (пропущена `}`, лишние
 * пробелы у `|`), а он такие строки не роняет и не теряет подпись.
 *
 * @param text проза владений с маркерами разметки.
 * @returns та же проза с подписями маркеров вместо самих маркеров.
 */
export function stripMarkupMarkers(text: string): string {
  return getNodeText(parse(text)).replaceAll(/\s+/g, ' ').trim();
}

/**
 * Разбор владения инструментом из ответа API: подпись и относительная ссылка на
 * предмет каталога. На проде владения приходят маркером
 * («{@item Воровские инструменты|url:thieves-tools-phb}»), на деве — плоским
 * текстом, поэтому ссылка необязательна. Подпись остаётся сырой: сверит её с
 * каталогом сайта `resolveToolProficiencies`.
 *
 * @param toolText строка владения инструментом.
 * @returns владение инструментом с ссылкой либо без неё.
 */
export function parseToolMarker(toolText: string): CharacterToolProficiency {
  const urlMatch = /url:([\w-]+)/.exec(toolText);

  return {
    name: toDisplayToolName(stripMarkupMarkers(toolText)),
    url: urlMatch?.[1] ?? null,
  };
}

/**
 * Разбор маркера черты предыстории («{@feat Название [Eng]|url:...} (Уточнение)»):
 * url черты, её название и уточнение в скобках.
 *
 * @param featText строка черты из ответа API.
 * @returns url, название и уточнение черты.
 */
export function parseFeatMarker(featText: string): {
  url: string | null;
  name: string;
  subchoice: string;
} {
  const urlMatch = /url:([\w-]+)/.exec(featText);
  const nameMatch = /@feat\s+([^[|]+)/.exec(featText);
  const subchoiceMatch = /\(([^)]+)\)\s*$/.exec(featText);

  return {
    url: urlMatch?.[1] ?? null,
    name: nameMatch?.[1]?.trim() ?? '',
    subchoice: subchoiceMatch?.[1]?.trim() ?? '',
  };
}

/**
 * Разбор ключа характеристики из ответа API (`STRENGTH`) в ключ листа
 * (`strength`). Регистр приводится, неизвестное значение отбрасывается.
 *
 * @param value значение характеристики из ответа API.
 * @returns ключ характеристики листа; null — значение не распознано.
 */
export function parseApiAbilityKey(value: string): AbilityKey | null {
  const normalized = value.trim().toLowerCase();

  return ABILITY_ORDER.find((key) => key === normalized) ?? null;
}

/**
 * Характеристики листа из набора калькулятора: ключи набора приводятся к ключам
 * листа (`STRENGTH` → `strength`) по `API_ABILITY_KEYS`, а к базовому значению
 * добавляются прибавки предыстории — лист хранит характеристики уже вместе с
 * ними. Характеристика, которой в наборе нет, остаётся прежней. Диапазон здесь
 * не ограничивается: обрезка живёт в `setAbilityScores`, единой точке записи.
 *
 * @param abilities текущие характеристики листа.
 * @param scores набор значений калькулятора (ключи в верхнем регистре).
 * @param bonuses прибавки предыстории к характеристикам.
 * @returns характеристики листа с записанным набором.
 */
export function getAbilitiesFromScores(
  abilities: CharacterAbilities,
  scores: Partial<Record<ApiAbilityKey, number>>,
  bonuses: Partial<Record<AbilityKey, number>>,
): CharacterAbilities {
  const result = { ...abilities };

  for (const key of ABILITY_ORDER) {
    const score = scores[API_ABILITY_KEYS[key]];

    if (score === undefined) {
      continue;
    }

    result[key] = score + (bonuses[key] ?? 0);
  }

  return result;
}

/**
 * Запасное распознавание умения, дающего черту за улучшение характеристик:
 * по названию либо по ссылке на черту «Улучшение характеристик» в описании.
 *
 * Основной источник — флаг `abilityImprovement` из ответа класса; проверка
 * нужна для записей, где он ещё не проставлен (самодельные классы, строки до
 * бэкфилла).
 *
 * @param name название умения класса.
 * @param description описание умения в разметке сайта.
 * @returns true — умение даёт выбор черты.
 */
export function isAbilityImprovementFeature(
  name: string,
  description: RenderNode,
): boolean {
  const normalizedName = name.toLowerCase().replaceAll('ё', 'е');

  if (
    ABILITY_IMPROVEMENT_FEATURE_NAMES.some((featureName) =>
      normalizedName.includes(featureName),
    )
  ) {
    return true;
  }

  const { url } = parseFeatMarker(getNodeText(description));

  return url !== null && url.startsWith(ABILITY_IMPROVEMENT_FEAT_URL_PREFIX);
}

/**
 * Выбор черты — боевой стиль: ограничен ровно категорией боевых стилей.
 *
 * @param choice выбор умения.
 * @returns true — умение просит выбрать боевой стиль.
 */
export function isFightingStyleFeatChoice(choice: ClassChoice): boolean {
  const categories = choice.featCategories ?? [];

  return (
    choice.kind === 'feat'
    && categories.length === 1
    && categories[0] === FIGHTING_STYLE_FEAT_CATEGORY
  );
}

/**
 * Выбор черты за повышение характеристик: выбор черты без ограничения
 * категорий либо с общими чертами среди них — по правилам 2024 года
 * «Улучшение характеристик» и есть общая черта.
 *
 * @param choice выбор умения.
 * @returns true — умение просит выбрать черту за повышение характеристик.
 */
export function isAbilityImprovementFeatChoice(choice: ClassChoice): boolean {
  const categories = choice.featCategories ?? [];

  return (
    choice.kind === 'feat'
    && (categories.length === 0 || categories.includes(GENERAL_FEAT_CATEGORY))
  );
}

/**
 * Выборы черты умения с поправкой на флаги прежних лет: у записи, где выбор
 * боевого стиля или черты отмечен флагом, а в механике выбора черты ещё нет,
 * выбор собирается по флагу. Записи, сохранённые новой формой, несут выбор в
 * механике, и флаг там ничего не добавляет — иначе умение спросило бы дважды.
 *
 * @param featureId идентификатор умения.
 * @param featChoices выборы черты из механики умения.
 * @param flags флаги умения из записи.
 * @param flags.fightingStyleChoice умение даёт выбор боевого стиля.
 * @param flags.abilityImprovement умение даёт черту за повышение характеристик.
 * @returns выборы черты умения.
 */
export function getLegacyClassFeatChoices(
  featureId: string,
  featChoices: ClassChoice[],
  flags: { fightingStyleChoice: boolean; abilityImprovement: boolean },
): ClassChoice[] {
  const result = [...featChoices];

  if (flags.fightingStyleChoice && !result.some(isFightingStyleFeatChoice)) {
    result.push({
      id: `${featureId}:${LEGACY_FIGHTING_STYLE_CHOICE_KEY}`,
      kind: 'feat',
      label: FIGHTING_STYLE_CHOICE_LABEL,
      count: 1,
      listed: [],
      featCategories: [FIGHTING_STYLE_FEAT_CATEGORY],
    });
  }

  if (
    flags.abilityImprovement
    && !result.some(isAbilityImprovementFeatChoice)
  ) {
    result.push({
      id: `${featureId}:${LEGACY_ABILITY_IMPROVEMENT_CHOICE_KEY}`,
      kind: 'feat',
      label: ABILITY_IMPROVEMENT_LABELS.featTitle,
      count: 1,
      listed: [],
      featCategories: [],
    });
  }

  return result;
}

/**
 * Выборы черты умения на уровне: открытые по уровню, а у повторяющегося
 * «Улучшения характеристик» — с уровнем в идентификаторе, иначе ответы разных
 * уровней затирали бы друг друга.
 *
 * @param summary умение класса или подкласса.
 * @param level уровень, на котором собираются выборы.
 * @returns выборы черты этого уровня.
 */
export function getLevelFeatChoices(
  summary: ClassFeatureSummary,
  level: number,
  chosenOptionKeys: ReadonlySet<string> = new Set<string>(),
): ClassChoice[] {
  return filterChoicesByLevel(
    withoutUnchosenOptionChoices(summary.featChoices, chosenOptionKeys),
    level,
  ).map((choice) =>
    summary.abilityImprovement
      ? { ...choice, id: `${choice.id}:${level}` }
      : choice,
  );
}

/**
 * Выборы черты умения на всех уровнях до указанного включительно: мастер
 * класса собирает персонажа сразу на нужном уровне, и «Улучшение
 * характеристик» спрашивает черту за каждый пройденный уровень роста.
 *
 * @param summary умение класса или подкласса.
 * @param level уровень персонажа В ЭТОМ классе.
 * @returns выборы черты по всем открытым уровням.
 */
export function getFeatChoicesUpToLevel(
  summary: ClassFeatureSummary,
  level: number,
  chosenOptionKeys: ReadonlySet<string> = new Set<string>(),
): ClassChoice[] {
  if (!summary.abilityImprovement) {
    return filterChoicesByLevel(
      withoutUnchosenOptionChoices(summary.featChoices, chosenOptionKeys),
      level,
    );
  }

  return [summary.level, ...summary.scalingLevels]
    .filter((featureLevel) => featureLevel <= level)
    .flatMap((featureLevel) =>
      getLevelFeatChoices(summary, featureLevel, chosenOptionKeys),
    );
}

/**
 * Опции черт, доступных выбору черты в умении класса: пул сужается
 * категориями и перечнем выбора, а без них — правилом листа (не черты
 * происхождения, эпические и боевые стили); уходят черты из отключённых в
 * профиле источников и уже взятые на листе — кроме повторяемых, их можно брать
 * снова. Черта, уже выбранная на другом шаге мастера, из списка тоже уходит.
 *
 * Источники отбираются на клиенте: ручка `/feats/select` по ним не фильтрует.
 * Пустой список источников ограничения не накладывает.
 *
 * @param options все черты каталога.
 * @param choice выбор черты умения; null — правило листа без сужений.
 * @param takenUrls url черт, уже взятых на листе или в мастере.
 * @param selectedUrl url черты, выбранной в этом же селекторе; '' — не выбрана.
 * @param selectedSourceIds источники, разрешённые настройкой профиля.
 * @param excludeAbilityImprovement убрать из пула саму черту «Улучшение
 *   характеристик»: на шаге повышения прибавки выбираются отдельным режимом, и
 *   в списке черт эта черта была бы вторым способом сделать то же самое.
 *   Названная умением явным перечнем черта остаётся — там пул задан записью.
 * @returns черты, доступные для выбора.
 */
export function getFeatChoiceOptions(
  options: FeatSelectOption[],
  choice: ClassChoice | null,
  takenUrls: Set<string>,
  selectedUrl: string,
  selectedSourceIds: string[] = [],
  excludeAbilityImprovement = false,
): FeatSelectOption[] {
  const allowedSources = new Set(selectedSourceIds);
  const listed = new Set(choice?.listed ?? []);
  const categories = new Set(choice?.featCategories ?? []);

  return options.filter((option) => {
    // Выбранная здесь черта остаётся видимой, иначе селектор показал бы пустое
    // значение вместо сделанного выбора.
    if (option.url === selectedUrl) {
      return true;
    }

    if (
      excludeAbilityImprovement
      && listed.size === 0
      && option.url.startsWith(ABILITY_IMPROVEMENT_FEAT_URL_PREFIX)
    ) {
      return false;
    }

    // Перечисленные черты — самый узкий пул: категории при них только справка
    if (listed.size > 0) {
      if (!listed.has(option.url)) {
        return false;
      }
    } else if (categories.size > 0) {
      if (!categories.has(option.category)) {
        return false;
      }
    } else if (
      ABILITY_IMPROVEMENT_EXCLUDED_FEAT_CATEGORIES.includes(option.category)
    ) {
      return false;
    }

    if (allowedSources.size > 0 && !allowedSources.has(option.sourceLabel)) {
      return false;
    }

    return option.repeatability || !takenUrls.has(option.url);
  });
}

/**
 * Подпись варианта повышения характеристик: «+1 к одной характеристике», «+1 к
 * двум характеристикам». По ней игрок выбирает вариант у «Улучшения
 * характеристик», где вариантов два, и видит, что даёт пикер.
 *
 * @param bonus вариант повышения характеристик.
 * @returns подпись варианта.
 */
export function getAbilityBonusLabel(bonus: FeatAbilityBonusOption): string {
  const plural = getPlural(bonus.count, ABILITY_COUNT_FORMS);

  // «Одной» и «двум» слово уже называет само; дальше без числа не понять.
  const head =
    bonus.count > 2
      ? `+${bonus.bonus} к ${bonus.count} ${plural}`
      : `+${bonus.bonus} к ${plural}`;

  // Пул из части характеристик называем: у черты с двумя вариантами подписи
  // иначе совпали бы, а по ним игрок вариант и выбирает.
  if (bonus.abilities.length === ABILITY_ORDER.length) {
    return head;
  }

  return `${head}: ${bonus.abilities.map((key) => ABILITY_LABELS[key]).join(', ')}`;
}

/**
 * Прибавка одного варианта, упёртая в потолок: характеристике, которая уже на
 * пределе, прибавка не достаётся, а превышающее предел значение (эпический дар,
 * ручная правка) не опускается.
 *
 * @param value текущее значение характеристики.
 * @param bonus размер прибавки.
 * @param upto потолок варианта.
 * @returns прибавка, которая реально ляжет на лист.
 */
function getFittingAbilityBonus(
  value: number,
  bonus: number,
  upto: number,
): number {
  return Math.min(bonus, getAbilityHeadroom(value, upto));
}

/**
 * Прибавки к характеристикам от взятия черты: варианты, где выбирать нечего
 * («+1 к Харизме» у «Актёра»), применяются сами; варианты с выбором берут
 * ответы игрока.
 *
 * Прибавка считается сразу упёртой в потолок и такой же ложится в запись
 * умения: снятие черты вычтет ровно выданное и не опустит характеристику ниже
 * прежней.
 *
 * @param summary деталь черты.
 * @param abilities характеристики персонажа на момент взятия.
 * @param answers ответы игрока на выборы повышения: id выбора → названия
 *   характеристик.
 * @returns прибавки по характеристикам; пусто — черта их не даёт.
 */
export function getFeatAbilityIncreases(
  summary: FeatSummary,
  abilities: CharacterAbilities,
  answers: Record<string, string[]> = {},
): Partial<Record<AbilityKey, number>> {
  const increases: Partial<Record<AbilityKey, number>> = {};
  const featureId = getCharacterFeatureId('feat', summary.url);

  // Вариантов несколько — работает только выбранный: они соединены «или».
  const variantAnswer =
    answers[`${featureId}:${ABILITY_VARIANT_CHOICE_ID_SEGMENT}`]?.[0];

  const chosenVariant =
    summary.abilityBonuses.length > 1 && variantAnswer
      ? summary.abilityBonuses.findIndex(
          (bonus) => getAbilityBonusLabel(bonus) === variantAnswer,
        )
      : 0;

  summary.abilityBonuses.forEach((bonus, variantIndex) => {
    if (summary.abilityBonuses.length > 1 && variantIndex !== chosenVariant) {
      return;
    }

    // Привязанное повышение берёт ответ своего выбора-источника: «Устойчивый»
    // поднимает характеристику названного спасброска
    const answerId =
      bonus.linkedChoiceId
      ?? `${featureId}:${ABILITY_CHOICE_ID_SEGMENT}-${variantIndex}`;

    const chosen =
      bonus.linkedChoiceId || bonus.abilities.length > bonus.count
        ? (answers[answerId] ?? []).flatMap((label) => {
            const key = findAbilityByLabel(label);

            return key && bonus.abilities.includes(key) ? [key] : [];
          })
        : bonus.abilities;

    for (const key of chosen.slice(0, bonus.count)) {
      const applied = getFittingAbilityBonus(
        abilities[key] + (increases[key] ?? 0),
        bonus.bonus,
        bonus.upto,
      );

      if (applied) {
        increases[key] = (increases[key] ?? 0) + applied;
      }
    }
  });

  return increases;
}

/**
 * Прибавка черты, взятой в мастере, к характеристике из другого её выбора.
 * Остальные прибавки мастер спрашивает слотами поля черты и считает по ним сам
 * (`collectFeatAbilityIncreases`), поэтому сюда они не попадают.
 *
 * @param summary деталь черты.
 * @param abilities характеристики, от которых считается предел.
 * @param answers ответы игрока по id выбора.
 * @returns прибавки по характеристикам; пусто — привязанного повышения нет.
 */
export function getLinkedFeatAbilityIncreases(
  summary: FeatSummary,
  abilities: CharacterAbilities,
  answers: Record<string, string[]>,
): Partial<Record<AbilityKey, number>> {
  const [bonus] = summary.abilityBonuses;

  return summary.abilityBonuses.length === 1 && bonus?.linkedChoiceId
    ? getFeatAbilityIncreases(summary, abilities, answers)
    : {};
}

/**
 * Привязанные прибавки всех черт, взятых в мастере, по идентификатору выбора
 * черты. Черты считаются по очереди: каждая следующая видит прибавки прежних,
 * и вместе они не поднимут характеристику выше предела.
 *
 * @param picks взятые в мастере черты по идентификатору выбора.
 * @param summaries загруженные детали черт по тому же идентификатору.
 * @param scores характеристики со всеми остальными прибавками мастера.
 * @param answers ответы игрока по id выбора.
 * @returns прибавки по идентификатору выбора черты.
 */
export function collectLinkedFeatAbilityIncreases(
  picks: Record<string, LevelUpFeatChoice>,
  summaries: Record<string, FeatSummary>,
  scores: CharacterAbilities,
  answers: Record<string, string[]>,
): Record<string, Partial<Record<AbilityKey, number>>> {
  const increasesByPick: Record<
    string,
    Partial<Record<AbilityKey, number>>
  > = {};

  for (const [choiceId, pick] of Object.entries(picks)) {
    const summary = summaries[choiceId];

    // Деталь ещё в пути либо осталась от прежней черты этого выбора
    if (!summary || summary.url !== pick.featUrl) {
      continue;
    }

    increasesByPick[choiceId] = getLinkedFeatAbilityIncreases(
      summary,
      withPendingAbilityIncreases(scores, Object.values(increasesByPick)),
      answers,
    );
  }

  return increasesByPick;
}

/**
 * Суммарные прибавки к характеристикам от черт листа.
 *
 * @param features особенности листа.
 * @returns прибавки по характеристикам.
 */
function getFeaturesAbilityIncreases(
  features: CharacterFeature[],
): Partial<Record<AbilityKey, number>> {
  return mergeAbilityIncreases(
    features.flatMap((feature) =>
      feature.abilityIncreases ? [feature.abilityIncreases] : [],
    ),
  );
}

/**
 * Доведение характеристик до нового набора черт: значение двигается на разницу
 * между прежней и новой прибавкой — как и максимум хитов. Потолок здесь уже не
 * при чём: в записи умения лежит прибавка, посчитанная с ним в момент взятия.
 *
 * @param abilities характеристики персонажа.
 * @param previous особенности до изменения.
 * @param next особенности после изменения.
 * @returns характеристики с учётом черт.
 */
function applyFeatAbilityIncreases(
  abilities: CharacterAbilities,
  previous: Pick<Character, 'features'>,
  next: Pick<Character, 'features'>,
): CharacterAbilities {
  const before = getFeaturesAbilityIncreases(previous.features);
  const after = getFeaturesAbilityIncreases(next.features);

  const result = { ...abilities };

  for (const key of ABILITY_ORDER) {
    const delta = (after[key] ?? 0) - (before[key] ?? 0);

    if (delta) {
      result[key] = clamp(
        abilities[key] + delta,
        ABILITY_SCORE_MIN,
        ABILITY_SCORE_MAX,
      );
    }
  }

  return result;
}

/**
 * Прибавки к характеристикам по выбору игрока в черте: каждый заполненный слот
 * даёт +1 своей характеристике, повтор характеристики складывается (так «+2 к
 * одной» получается двумя одинаковыми слотами).
 *
 * @param abilities выбранные характеристики (null — слот не заполнен).
 * @returns прибавки по характеристикам.
 */
export function collectFeatAbilityIncreases(
  abilities: (AbilityKey | null)[],
): Partial<Record<AbilityKey, number>> {
  const increases: Partial<Record<AbilityKey, number>> = {};

  for (const ability of abilities) {
    if (ability) {
      increases[ability] = (increases[ability] ?? 0) + 1;
    }
  }

  return increases;
}

/**
 * Сложение прибавок к характеристикам из нескольких черт.
 *
 * @param increases прибавки по чертам.
 * @returns суммарные прибавки по характеристикам.
 */
export function mergeAbilityIncreases(
  increases: Partial<Record<AbilityKey, number>>[],
): Partial<Record<AbilityKey, number>> {
  const total: Partial<Record<AbilityKey, number>> = {};

  for (const increase of increases) {
    for (const key of ABILITY_ORDER) {
      const amount = increase[key];

      if (amount) {
        total[key] = (total[key] ?? 0) + amount;
      }
    }
  }

  return total;
}

/**
 * Применение прибавок к характеристикам с потолком в 20: выбор не поднимает
 * характеристику выше предела, но и не опускает уже превышающее его значение
 * (оно могло прийти от эпического дара или ручной правки).
 *
 * @param abilities значения характеристик персонажа.
 * @param increases прибавки по характеристикам.
 * @returns новые значения характеристик.
 */
export function applyAbilityIncreases(
  abilities: CharacterAbilities,
  increases: Partial<Record<AbilityKey, number>>,
): CharacterAbilities {
  const result = { ...abilities };

  for (const key of ABILITY_ORDER) {
    const amount = increases[key];

    if (amount) {
      // `clamp` здесь не подходит: у характеристики выше предела (эпический
      // дар, ручная правка) нижняя граница окажется больше верхней, и значение
      // не выросло бы, а упало до предела.
      result[key] = Math.max(
        abilities[key],
        Math.min(abilities[key] + amount, ABILITY_IMPROVEMENT_SCORE_MAX),
      );
    }
  }

  return result;
}

/**
 * Сколько ещё можно прибавить характеристике до названного потолка.
 *
 * @param score текущее значение характеристики.
 * @param upto потолок.
 * @returns остаток до потолка; 0 — потолок уже достигнут.
 */
function getAbilityHeadroom(score: number, upto: number): number {
  return Math.max(0, upto - score);
}

/**
 * Сколько ещё можно прибавить характеристике до предела: по нему выбор
 * подсказывает, что характеристика уже упёрлась в 20.
 *
 * @param score текущее значение характеристики.
 * @returns остаток до предела; 0 — предел уже достигнут.
 */
export function getAbilityIncreaseHeadroom(score: number): number {
  return getAbilityHeadroom(score, ABILITY_IMPROVEMENT_SCORE_MAX);
}

/**
 * Прибавки к характеристикам от предыстории: режим «+2/+1» даёт +2 и +1 двум
 * характеристикам, «+1/+1/+1» — по +1 всем трём из списка.
 *
 * @param abilities характеристики предыстории (до трёх).
 * @param mode режим распределения прибавок.
 * @param plusTwo характеристика с +2 (для режима «+2/+1»); null — не выбрана.
 * @param plusOne характеристика с +1 (для режима «+2/+1»); null — не выбрана.
 * @returns прибавки по характеристикам.
 */
export function computeAbilityBonuses(
  abilities: AbilityKey[],
  mode: AbilityBonusMode,
  plusTwo: AbilityKey | null,
  plusOne: AbilityKey | null,
): Partial<Record<AbilityKey, number>> {
  const bonuses: Partial<Record<AbilityKey, number>> = {};

  if (mode === '1-1-1') {
    for (const key of abilities) {
      bonuses[key] = 1;
    }

    return bonuses;
  }

  if (plusTwo) {
    bonuses[plusTwo] = 2;
  }

  if (plusOne && plusOne !== plusTwo) {
    bonuses[plusOne] = 1;
  }

  return bonuses;
}

/**
 * Сколько очков повышения уже разложено.
 *
 * @param increases прибавки по характеристикам.
 * @returns сумма прибавок.
 */
export function getAbilityImprovementSpent(
  increases: Partial<Record<AbilityKey, number>>,
): number {
  return ABILITY_ORDER.reduce((total, key) => total + (increases[key] ?? 0), 0);
}

/**
 * Характеристики с учётом прибавок, уже разложенных в самом мастере: повышение
 * сразу на несколько уровней иначе позволило бы поднять одну характеристику
 * выше предела — каждое повышение считало бы предел по одному и тому же
 * исходному значению.
 *
 * Потолок здесь не применяется: значение служит основой для подсчёта остатка до
 * предела, и обрезанное дало бы остаток там, где его уже нет.
 *
 * @param scores итоговые характеристики персонажа.
 * @param increases прибавки, разложенные в мастере.
 * @returns характеристики с прибавками мастера.
 */
export function withPendingAbilityIncreases(
  scores: CharacterAbilities,
  increases: Partial<Record<AbilityKey, number>>[],
): CharacterAbilities {
  const pending = mergeAbilityIncreases(increases);

  return mapValues(scores, (score, key) => score + (pending[key] ?? 0));
}

/**
 * Сколько очков повышения игрок обязан разложить.
 *
 * Обычно это все два очка правила, но характеристикам, упёршимся в предел,
 * прибавлять нечего: требовать полного расклада там значило бы запереть шаг.
 *
 * @param scores итоговые значения характеристик персонажа.
 * @returns требуемое число очков; 0 — поднимать нечего.
 */
export function getAbilityImprovementRequiredPoints(
  scores: Record<AbilityKey, number>,
): number {
  const headroom = ABILITY_ORDER.reduce(
    (total, key) =>
      total
      + Math.min(
        ABILITY_IMPROVEMENT_POINTS_PER_ABILITY,
        getAbilityIncreaseHeadroom(scores[key]),
      ),
    0,
  );

  return Math.min(ABILITY_IMPROVEMENT_POINTS, headroom);
}

/**
 * Можно ли добавить ещё +1 к характеристике: очки не кончились, в одну
 * характеристику ушло меньше двух и предел не достигнут.
 *
 * @param scores итоговые значения характеристик персонажа.
 * @param increases уже разложенные прибавки.
 * @param ability ключ характеристики.
 * @returns true — прибавку можно добавить.
 */
export function canIncreaseAbilityImprovement(
  scores: Record<AbilityKey, number>,
  increases: Partial<Record<AbilityKey, number>>,
  ability: AbilityKey,
): boolean {
  const increase = increases[ability] ?? 0;

  return (
    getAbilityImprovementSpent(increases)
      < getAbilityImprovementRequiredPoints(scores)
    && increase < ABILITY_IMPROVEMENT_POINTS_PER_ABILITY
    && getAbilityIncreaseHeadroom(scores[ability] + increase) > 0
  );
}

/**
 * Отвечено ли повышение характеристик: в режиме прибавок разложены все очки, в
 * режиме черты выбрана черта и заполнены все её слоты прибавок.
 *
 * @param improvement ответ игрока на повышение.
 * @param featChoice выбор черты того же повышения; не задан — черта не выбрана.
 * @param scores итоговые значения характеристик персонажа.
 * @returns true — повышение отвечено полностью.
 */
export function isAbilityImprovementComplete(
  improvement: LevelUpAbilityImprovement,
  featChoice: LevelUpFeatChoice | undefined,
  scores: Record<AbilityKey, number>,
): boolean {
  if (improvement.mode === 'feat') {
    return Boolean(
      featChoice?.featUrl
      && featChoice.abilities.every((ability) => ability !== null),
    );
  }

  return (
    getAbilityImprovementSpent(improvement.increases)
    >= getAbilityImprovementRequiredPoints(scores)
  );
}

/**
 * Прибавки повышения после нажатия ± у характеристики: значение не уходит ниже
 * нуля и не поднимается сверх дозволенного, а обнулённая прибавка из набора
 * убирается — пустая запись означала бы выбранную характеристику без прибавки.
 *
 * @param scores итоговые значения характеристик персонажа.
 * @param increases уже разложенные прибавки.
 * @param ability ключ характеристики.
 * @param delta шаг изменения (+1 или −1).
 * @returns новые прибавки; те же самые — шаг недопустим.
 */
export function withAbilityImprovementStep(
  scores: Record<AbilityKey, number>,
  increases: Partial<Record<AbilityKey, number>>,
  ability: AbilityKey,
  delta: number,
): Partial<Record<AbilityKey, number>> {
  const increase = increases[ability] ?? 0;

  if (delta > 0) {
    return canIncreaseAbilityImprovement(scores, increases, ability)
      ? { ...increases, [ability]: increase + 1 }
      : increases;
  }

  if (increase <= 0) {
    return increases;
  }

  // Обнулённая прибавка убирается из набора целиком: запись со значением 0
  // означала бы выбранную характеристику без прибавки.
  return increase === 1
    ? omit(increases, [ability])
    : { ...increases, [ability]: increase - 1 };
}

/**
 * Подпись прибавок повышения характеристик: «Сила +1, Ловкость +1». По ней
 * запись листа показывает, что игрок выбрал, а эффект — что он даёт.
 *
 * @param increases прибавки по характеристикам.
 * @returns подпись прибавок; '' — прибавок нет.
 */
export function getAbilityIncreasesLabel(
  increases: Partial<Record<AbilityKey, number>>,
): string {
  return ABILITY_ORDER.filter((key) => (increases[key] ?? 0) > 0)
    .map((key) => `${ABILITY_LABELS[key]} +${increases[key]}`)
    .join(', ');
}

/**
 * Запись листа о взятом повышении характеристик.
 *
 * Прибавка идёт активным эффектом, а не вписывается в записанное значение
 * характеристики: так игрок видит во вкладке «Эффекты», на каком уровне и что
 * именно поднято, и может это выключить — как любой другой эффект. Считает
 * прибавку общий путь пассивных бонусов (`getActiveInventoryBonusEntries`),
 * поэтому рядом с эффектом лежит и его снимок бонусов.
 *
 * Идентификатор строится от строки умения, а та у повышения уже содержит
 * уровень, поэтому у каждого повышения своя запись — и снятие уровня забирает
 * ровно его прибавку.
 *
 * @param options параметры записи.
 * @param options.featureRowId идентификатор строки умения с повышением.
 * @param options.className название класса — подпись источника.
 * @param options.classLevel уровень В КЛАССЕ, на котором взято повышение.
 * @param options.increases прибавки по характеристикам.
 * @returns особенность персонажа с эффектом повышения.
 */
export function buildAbilityImprovementFeature(options: {
  featureRowId: string;
  className: string;
  classLevel: number;
  increases: Partial<Record<AbilityKey, number>>;
}): CharacterFeature {
  const { featureRowId, className, classLevel, increases } = options;

  const id = `${featureRowId}:${ABILITY_INCREASE_FEATURE_ID_SEGMENT}`;
  const label = getAbilityIncreasesLabel(increases);

  const effect: ActiveEffect = {
    // Идентификатор устойчив: повторное применение того же повышения не
    // заводит второй эффект поверх первого.
    id: `${id}:effect`,
    name: `${ABILITY_IMPROVEMENT_FEATURE_NAME} (${className}, ${classLevel} ${LEVEL_SHORT_SUFFIX})`,
    description: label,
    icon: ABILITY_IMPROVEMENT_EFFECT_ICON,
    disabled: false,
    origin: 'feature',
    transfer: false,
    duration: { type: 'permanent' },
    changes: ABILITY_ORDER.filter((key) => (increases[key] ?? 0) > 0).map(
      (key) => ({
        key: `ability.${key}`,
        mode: 'add',
        value: String(increases[key]),
        priority: DEFAULT_EFFECT_CHANGE_PRIORITY,
      }),
    ),
    flags: [],
    effectTarget: 'self',
  };

  return {
    id,
    name: ABILITY_IMPROVEMENT_FEATURE_NAME,
    description: [label],
    origin: 'class',
    originName: className,
    level: classLevel,
    choice: label,
    bonuses: toInventoryBonusesFromEffects([effect]),
    activeEffects: [effect],
  };
}

/**
 * URL своей предыстории: ссылки на раздел у неё нет, поэтому запись листа
 * получает свой идентификатор с префиксом `custom:` — как свои предметы и
 * заклинания.
 *
 * @returns URL своей предыстории (`custom:` + идентификатор).
 */
export function buildCustomBackgroundUrl(): string {
  return `${CUSTOM_BACKGROUND_URL_PREFIX}${crypto.randomUUID()}`;
}

/**
 * URL своего вида: ссылки на раздел у него нет, поэтому запись листа получает
 * свой идентификатор с префиксом `custom:` — как своя предыстория.
 *
 * @returns URL своего вида (`custom:` + идентификатор).
 */
export function buildCustomSpeciesUrl(): string {
  return `${CUSTOM_SPECIES_URL_PREFIX}${crypto.randomUUID()}`;
}

/**
 * Дистанция строки указанного типа.
 *
 * @param rows строки формы «тип + дистанция».
 * @param key искомый тип передвижения или зрения.
 * @returns дистанция в футах; 0 — строки такого типа в форме нет.
 */
function getRowDistance(rows: DistanceRowDraft[], key: string): number {
  return rows.find((row) => row.key === key)?.value ?? 0;
}

/**
 * Строки передвижения своего вида по умолчанию: заранее заведена только
 * ходьба — остальные типы игрок добавляет сам.
 *
 * @returns строки формы с одной ходьбой.
 */
export function buildDefaultSpeedRows(): DistanceRowDraft[] {
  return [
    {
      id: crypto.randomUUID(),
      key: 'walk',
      value: CUSTOM_SPECIES_DEFAULT_SPEED,
    },
  ];
}

/**
 * Строки зрения из зрения персонажа: заводятся только заданные дистанции —
 * форма не показывает типы, которых у персонажа нет.
 *
 * @param vision текущее зрение персонажа.
 * @returns строки формы по ненулевым дистанциям.
 */
export function buildVisionRows(vision: CharacterVision): DistanceRowDraft[] {
  return VISION_ORDER.filter((key) => vision[key] > VISION_DISTANCE_MIN).map(
    (key) => ({ id: crypto.randomUUID(), key, value: vision[key] }),
  );
}

/**
 * Скорости листа из строк формы: незаведённые типы получают ноль — на листе это
 * и означает «такого передвижения нет».
 *
 * @param rows строки передвижения формы.
 * @returns скорости по всем типам передвижения.
 */
export function buildSpeedValuesFromRows(
  rows: DistanceRowDraft[],
): Record<SpeedTypeKey, number> {
  return {
    walk: getRowDistance(rows, 'walk'),
    burrow: getRowDistance(rows, 'burrow'),
    climb: getRowDistance(rows, 'climb'),
    fly: getRowDistance(rows, 'fly'),
    swim: getRowDistance(rows, 'swim'),
  };
}

/**
 * Зрение листа из строк формы: незаведённые типы получают ноль — на листе это и
 * означает «такого зрения нет».
 *
 * @param rows строки зрения формы.
 * @returns дистанции по всем типам зрения.
 */
export function buildVisionValuesFromRows(
  rows: DistanceRowDraft[],
): Record<VisionKey, number> {
  return {
    normal: getRowDistance(rows, 'normal'),
    darkvision: getRowDistance(rows, 'darkvision'),
    blindsight: getRowDistance(rows, 'blindsight'),
    tremorsense: getRowDistance(rows, 'tremorsense'),
    truesight: getRowDistance(rows, 'truesight'),
  };
}

/**
 * Особенности листа из черновиков формы своего вида: строки без названия
 * отбрасываются, описание разбирается из хранимой разметки редактора.
 *
 * @param drafts черновики особенностей формы.
 * @param speciesName название своего вида — источник особенности на листе.
 * @returns особенности с происхождением «вид».
 */
export function buildCustomSpeciesFeatures(
  drafts: CustomFeatureDraft[],
  speciesName: string,
): CharacterFeature[] {
  return drafts
    .filter((draft) => draft.name.trim())
    .map((draft) => ({
      id: getCharacterFeatureId('species', draft.id),
      name: draft.name.trim(),
      description: parseStoredMarkupNodes(draft.description),
      origin: 'species',
      originName: speciesName,
      // Особенность своего вида к уровню класса не привязана: снятие уровня её
      // не заберёт.
      level: null,
      choice: null,
    }));
}

/**
 * URL своего класса: ссылки на раздел у него нет, поэтому запись листа получает
 * свой идентификатор с префиксом `custom:` — как своя предыстория и свой вид.
 *
 * @returns URL своего класса (`custom:` + идентификатор).
 */
export function buildCustomClassUrl(): string {
  return `${CUSTOM_CLASS_URL_PREFIX}${crypto.randomUUID()}`;
}

/**
 * Умения листа из черновиков формы своего класса: строки без названия
 * отбрасываются, описание разбирается из хранимой разметки редактора.
 * Идентификатор классовый (`class:`) — смена класса заберёт эти умения вместе с
 * самим классом, как и умения класса каталога.
 *
 * @param drafts черновики умений формы.
 * @param className название своего класса — источник умения на листе.
 * @returns умения с происхождением «класс».
 */
export function buildCustomClassFeatures(
  drafts: CustomFeatureDraft[],
  className: string,
): CharacterFeature[] {
  return drafts
    .filter((draft) => draft.name.trim())
    .map((draft) => ({
      id: getCharacterFeatureId('class', draft.id),
      name: draft.name.trim(),
      description: parseStoredMarkupNodes(draft.description),
      origin: 'class',
      originName: className,
      // Уровень форма не спрашивает: без него снятие уровня умение не заберёт —
      // свой класс правится вручную на вкладке «Особенности».
      level: null,
      choice: null,
    }));
}

/**
 * Черты происхождения для своей предыстории: из каталога `/select` остаются
 * только черты категории происхождения, а при заданной настройке источников —
 * ещё и книги, включённые в профиле (сам эндпоинт по источникам не фильтрует).
 *
 * @param options черты каталога.
 * @param selectedSourceIds включённые источники; пусто — ограничения нет.
 * @returns черты происхождения для селектора.
 */
export function getOriginFeatOptions(
  options: FeatSelectOption[],
  selectedSourceIds: string[] = [],
): FeatSelectOption[] {
  const allowedSources = new Set(selectedSourceIds);

  return options.filter((option) => {
    if (option.category !== ORIGIN_FEAT_CATEGORY) {
      return false;
    }

    return allowedSources.size === 0 || allowedSources.has(option.sourceLabel);
  });
}

/**
 * Имя файла для экспорта листа: имя персонажа без запрещённых в файловой
 * системе символов. Пустое имя заменяется общим запасным значением.
 *
 * @param name имя персонажа.
 * @returns безопасное имя файла без расширения.
 */
function getCharacterFileName(name: string): string {
  const safeName = name
    .trim()
    .replace(/[/:*?"<>|]+/g, ' ')
    .trim();

  return safeName || CHARACTER_FILE_NAME_FALLBACK;
}

/**
 * Читает файл в `data:`-ссылку.
 *
 * @param blob файл изображения.
 * @returns ссылка вида `data:image/webp;base64,…`.
 */
function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('FileReader вернул не строку'));
      }
    };

    reader.onerror = () => reject(reader.error ?? new Error('FileReader'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Изображение листа для файла экспорта — сама картинка, встроенная
 * `data:`-ссылкой.
 *
 * В листе лежит относительная ссылка на наше хранилище (`/s3/…`): вне сайта она
 * никуда не ведёт, поэтому в файл кладётся не ссылка, а содержимое. Так файл
 * самодостаточен: импорт в VTTG переносит портрет в файлы мира и на токен,
 * даже если картинку на сайте уже заменили. Собственный импорт сайта такую
 * ссылку не копирует (копирует только объекты хранилища) — лист из файла, как
 * и раньше, создаётся без изображения.
 *
 * Не скачалось, не картинка или слишком тяжёлое — null: пустое поле честнее
 * битой ссылки, а экспорт листа из-за картинки не срывается.
 *
 * @param avatarUrl ссылка на изображение из листа.
 * @returns `data:`-ссылка или null.
 */
async function getExportAvatar(
  avatarUrl: string | null,
): Promise<string | null> {
  if (!avatarUrl) {
    return null;
  }

  try {
    const response = await fetch(avatarUrl);

    if (!response.ok) {
      return null;
    }

    const blob = await response.blob();

    if (
      !blob.type.startsWith('image/')
      || blob.size > SHEET_EXPORT_AVATAR_MAX_WEIGHT
    ) {
      return null;
    }

    return await readBlobAsDataUrl(blob);
  } catch (error) {
    consola.error(error);

    return null;
  }
}

/**
 * Скачивание листа в виде JSON-файла: сериализует персонажа (та же форма, что
 * уходит в автосохранение). Изображение встраивается в `avatarUrl`
 * `data:`-ссылкой (см. {@link getExportAvatar}).
 *
 * @param character персонаж скачиваемого листа.
 */
export async function downloadCharacterJson(
  character: Character,
): Promise<void> {
  const avatarUrl = await getExportAvatar(character.avatarUrl);
  const json = JSON.stringify({ ...character, avatarUrl }, null, 2);

  downloadBlob(
    new Blob([json], { type: 'application/json' }),
    `${getCharacterFileName(character.name)}.json`,
  );
}

/**
 * Скачивание листа в виде PDF. Лист TTG — раскладка сайта, дальше снаряжение,
 * заклинания и справочник с полными описаниями; лист PHB повторяет
 * двухстраничный лист Книги игрока 2024 и тоже заканчивается справочником.
 *
 * Сборщик и pdf-lib загружаются динамически: они нужны только в момент экспорта,
 * а в основном бандле весили бы больше самого листа.
 *
 * @param character персонаж скачиваемого листа.
 * @param shareUrl ссылка на просмотр листа для QR-кода; null — кода не будет.
 * @param variant вид листа.
 */
export async function downloadCharacterPdf(
  character: Character,
  shareUrl: string | null = null,
  variant: SheetPdfVariant = 'ttg',
): Promise<void> {
  const { buildCharacterSheetPdf } = await import('./pdf');

  const bytes = await buildCharacterSheetPdf(character, { shareUrl, variant });

  // Копия байтов в свежий массив: `Blob` принимает только представления над
  // `ArrayBuffer`, а pdf-lib отдаёт массив над `ArrayBufferLike`.
  downloadBlob(
    new Blob([new Uint8Array(bytes)], { type: SHEET_PDF_MIME_TYPE }),
    `${getCharacterFileName(character.name)}.pdf`,
  );
}

/**
 * Пункт «Скачать PDF» с подменю выбора вида листа — общий для меню своего и
 * сохранённого чужого листа.
 *
 * @param isLoading идёт сборка PDF: пункт показывает загрузку и закрыт для
 * повторного выбора.
 * @param onDownload запуск экспорта выбранного вида листа.
 * @returns пункт меню с подпунктами видов листа.
 */
function getPdfDownloadMenuItem(
  isLoading: boolean | undefined,
  onDownload: (variant: SheetPdfVariant) => void,
): DropdownMenuItem {
  return {
    label: SHEET_DOWNLOAD_PDF_LABEL,
    icon: 'tabler:file-type-pdf',
    description: SHEET_DOWNLOAD_PDF_HINT,
    loading: isLoading,
    disabled: isLoading,
    children: SHEET_PDF_VARIANT_OPTIONS.map((option) => ({
      label: option.label,
      description: option.description,
      icon: 'tabler:file-text',
      onSelect: () => onDownload(option.variant),
    })),
  };
}

/** Доступность действий и обработчики пунктов меню действий над листом. */
export interface SheetActionMenuOptions {
  /** Копия листа доступна: в лимите активных листов есть свободное место. */
  canDuplicate: boolean;

  /** Удаление листа доступно из этого места. */
  canRemove: boolean;

  /**
   * Доступ по ссылке уже включён — пункт подсказывает состояние, не открывая
   * модалку. Учитывается только вместе с `onShare`.
   */
  isShared?: boolean;

  /**
   * Лист открыт по ссылке: остаётся только выгрузка документа. Копия, удаление,
   * настройки и управление доступом — права владельца, зрителю их не показываем.
   */
  isReadonly?: boolean;

  /**
   * Лист заперт замком: правки запрещены, поэтому пункт настроек скрыт — он
   * упёрся бы в ту же блокировку. Действий над листом целиком замок не касается.
   */
  isLocked?: boolean;

  /** Идёт сборка PDF: пункт показывает загрузку и не принимает повторный клик. */
  isPdfLoading?: boolean;

  onDownload: () => void;
  onDownloadPdf: (variant: SheetPdfVariant) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onSettings: () => void;

  /**
   * Открытие набора характеристик; не передан — пункта в меню нет. В карточке
   * списка лист не открыт, и записывать набор было бы некуда.
   */
  onAbilityScores?: () => void;

  /**
   * Открытие модалки «Поделиться»; не передан — пункта в меню нет. Так меню
   * чужого листа и мест без управления доступом остаётся без лишнего действия.
   */
  onShare?: () => void;

  /**
   * Копия чужого листа, открытого по ссылке, к себе; не передан — у такого
   * листа в меню только выгрузка. Доступность — по тому же `canDuplicate`.
   */
  onCopyShared?: () => void;
}

/**
 * Пункты меню действий над листом — общие для шапки открытого листа и карточки
 * в списке персонажей: экспорт, копия, доступ по ссылке и настройки одной
 * группой, удаление — отдельной, оно необратимее прочих. У листа, открытого по
 * ссылке, остаётся выгрузка и, если передан `onCopyShared`, копия к себе.
 *
 * @param options доступность действий и обработчики пунктов.
 * @returns группы пунктов для `UDropdownMenu`.
 */
export function getSheetActionMenuItems(
  options: SheetActionMenuOptions,
): Array<Array<DropdownMenuItem>> {
  // Экспорт в PDF идёт первым: играют по нему, а JSON нужен для переноса листа.
  const downloadPdf = getPdfDownloadMenuItem(
    options.isPdfLoading,
    options.onDownloadPdf,
  );

  const download: DropdownMenuItem = {
    label: SHEET_DOWNLOAD_JSON_LABEL,
    icon: 'tabler:download',
    onSelect: options.onDownload,
  };

  /**
   * Пункт копии листа.
   *
   * @param onSelect создание копии.
   * @returns пункт меню.
   */
  const getCopyItem = (onSelect: () => void): DropdownMenuItem => ({
    label: 'Создать копию',
    icon: 'tabler:copy',
    // Причина недоступности прямо в пункте: без неё серый пункт выглядит
    // поломкой, а тултипа у пунктов меню нет.
    description: options.canDuplicate ? undefined : SHEET_COPY_LIMIT_HINT,
    disabled: !options.canDuplicate,
    onSelect,
  });

  if (options.isReadonly) {
    return options.onCopyShared
      ? [[downloadPdf, download, getCopyItem(options.onCopyShared)]]
      : [[downloadPdf, download]];
  }

  const actions: DropdownMenuItem[] = [
    downloadPdf,
    download,
    getCopyItem(options.onDuplicate),
  ];

  if (options.onShare) {
    actions.push({
      label: 'Поделиться листом',
      icon: options.isShared ? 'tabler:link' : 'tabler:share',
      // Включённый доступ виден прямо в меню: иначе о том, что лист уже открыт
      // по ссылке, нельзя узнать, не заглянув в модалку.
      description: options.isShared ? SHEET_SHARE_ACTIVE_HINT : undefined,
      onSelect: options.onShare,
    });
  }

  if (!options.isLocked && options.onAbilityScores) {
    actions.push({
      label: ABILITY_SCORES_LABELS.menu,
      icon: 'tabler:dice-6',
      onSelect: options.onAbilityScores,
    });
  }

  if (!options.isLocked) {
    actions.push({
      label: 'Настройки',
      icon: 'tabler:settings',
      onSelect: options.onSettings,
    });
  }

  if (!options.canRemove) {
    return [actions];
  }

  return [
    actions,
    [
      {
        label: 'Удалить лист',
        icon: 'tabler:trash',
        color: 'error',
        onSelect: options.onRemove,
      },
    ],
  ];
}

/** Доступность действий и обработчики меню сохранённого чужого листа. */
export interface SavedSheetActionMenuOptions {
  /** Копия доступна: в лимите своих активных листов есть свободное место. */
  canCopy: boolean;

  /** Идёт сборка PDF: пункт показывает загрузку и не принимает повторный клик. */
  isPdfLoading?: boolean;

  /**
   * Право на редактирование листа; null — его не запрашивали. От него зависит
   * пункт запроса: доступен, ждёт ответа или не нужен (право уже выдано).
   */
  editStatus: SheetEditStatus | null;

  onDownload: () => void;
  onDownloadPdf: (variant: SheetPdfVariant) => void;
  onCopy: () => void;
  onRequestEdit: () => void;
  onRemove: () => void;
}

/**
 * Ключ карточки сохранённого листа в списке. Право на правки входит в ключ:
 * карточка снимает режим (просмотр или правка) при монтировании, и смена права
 * должна пересоздать её целиком.
 *
 * @param sheet сохранённый лист.
 * @returns ключ для `v-for`.
 */
export function getSavedSheetCardKey(sheet: SavedCharacterSheet): string {
  return `${sheet.shareToken}:${sheet.editStatus ?? 'NONE'}`;
}

/**
 * Пункт запроса права на редактирование в меню сохранённого листа. С выданным
 * правом пункта нет: карточка сама открывает лист на правку.
 *
 * @param editStatus право на редактирование; null — не запрашивалось.
 * @param onRequestEdit отправка запроса.
 * @returns пункт меню; null — пункт не нужен.
 */
function getRequestEditMenuItem(
  editStatus: SheetEditStatus | null,
  onRequestEdit: () => void,
): DropdownMenuItem | null {
  if (editStatus === 'APPROVED') {
    return null;
  }

  if (editStatus === 'PENDING') {
    return {
      label: SHEET_EDIT_ACCESS_LABELS.pending,
      icon: 'tabler:clock',
      description: SHEET_EDIT_ACCESS_LABELS.pendingHint,
      disabled: true,
    };
  }

  return {
    label: SHEET_EDIT_ACCESS_LABELS.request,
    icon: 'tabler:pencil-plus',
    description: SHEET_EDIT_ACCESS_LABELS.requestHint,
    onSelect: onRequestEdit,
  };
}

/**
 * Пункты меню карточки чужого листа, сохранённого по ссылке. От меню своего
 * листа отличается тем, чего у зрителя нет: правок, настроек и управления
 * доступом. Копия остаётся — она создаёт уже свой лист. Правки же можно
 * попросить у владельца — пунктом запроса.
 *
 * @param options доступность действий и обработчики пунктов.
 * @returns группы пунктов для `UDropdownMenu`.
 */
export function getSavedSheetActionMenuItems(
  options: SavedSheetActionMenuOptions,
): Array<Array<DropdownMenuItem>> {
  const requestEdit = getRequestEditMenuItem(
    options.editStatus,
    options.onRequestEdit,
  );

  return [
    [
      getPdfDownloadMenuItem(options.isPdfLoading, options.onDownloadPdf),
      {
        label: SHEET_DOWNLOAD_JSON_LABEL,
        icon: 'tabler:download',
        onSelect: options.onDownload,
      },
      {
        label: SHEET_SAVE_SHARED_LABELS.copy,
        icon: 'tabler:copy',
        // Причина недоступности прямо в пункте — как и у копии своего листа.
        description: options.canCopy ? undefined : SHEET_COPY_LIMIT_HINT,
        disabled: !options.canCopy,
        onSelect: options.onCopy,
      },
      ...(requestEdit ? [requestEdit] : []),
    ],
    [
      {
        label: 'Убрать из списка',
        icon: 'tabler:link-off',
        color: 'error',
        onSelect: options.onRemove,
      },
    ],
  ];
}

/**
 * Хвост подписи лимита: что с ним делает подписка. Числа приходят с сервера —
 * на клиенте лимиты не хардкодятся, поэтому равенство лимитов и означает
 * «подписка уже действует», а ноль — «сервер про подписку не рассказал».
 *
 * @param limit выданный пользователю лимит.
 * @param subscriberLimit лимит, который даёт подписка.
 * @returns фраза о подписке или пустая строка, если сказать нечего.
 */
function getSubscriptionLimitSuffix(
  limit: number,
  subscriberLimit: number,
): string {
  if (!subscriberLimit) {
    return '';
  }

  if (subscriberLimit <= limit) {
    return ' Лимит расширен подпиской.';
  }

  return ` С подпиской — до ${subscriberLimit} ${getPlural(subscriberLimit, SHEET_PLURAL_FORMS)}.`;
}

/**
 * Подпись счётчика своих листов для тултипа раздела.
 *
 * @param count число активных листов.
 * @param limit лимит активных листов.
 * @param subscriberLimit лимит активных листов по подписке.
 * @returns текст тултипа.
 */
export function getSheetsCountTooltip(
  count: number,
  limit: number,
  subscriberLimit: number,
): string {
  return `Активных листов — ${count} из ${limit} возможных.${getSubscriptionLimitSuffix(limit, subscriberLimit)}`;
}

/**
 * Подпись счётчика сохранённых чужих листов для тултипа раздела.
 *
 * @param count число сохранённых записей.
 * @param limit лимит сохранённых записей.
 * @param subscriberLimit лимит сохранённых записей по подписке.
 * @returns текст тултипа.
 */
export function getSavedSheetsCountTooltip(
  count: number,
  limit: number,
  subscriberLimit: number,
): string {
  return `Чужих листов, сохранённых по ссылке, — ${count} из ${limit} возможных.${getSubscriptionLimitSuffix(limit, subscriberLimit)}`;
}

/**
 * Подпись тултипа истории удалённых листов: как её восстанавливать, насколько
 * она глубока и что с глубиной делает подписка.
 *
 * @param historyLimit глубина истории; 0 — сервер лимит не прислал.
 * @param subscriberHistoryLimit глубина истории по подписке.
 * @returns текст тултипа.
 */
export function getSheetsHistoryTooltip(
  historyLimit: number,
  subscriberHistoryLimit: number,
): string {
  const restoreHint =
    'Удалённые листы можно восстановить, пока в лимите активных есть свободное место.';

  if (!historyLimit) {
    return restoreHint;
  }

  return `${restoreHint} В истории хранятся последние ${historyLimit} удалённых листов — более старые вытесняются новыми удалениями.${getSubscriptionLimitSuffix(historyLimit, subscriberHistoryLimit)}`;
}

/**
 * Подсказка о расширении лимита своих листов подпиской: показывается там, где
 * пользователь в лимит упёрся.
 *
 * @param subscriberLimit лимит активных листов по подписке.
 * @returns текст подсказки.
 */
export function getSheetsSubscriptionHint(subscriberLimit: number): string {
  return `Подписка расширяет лимит активных листов до ${subscriberLimit}.`;
}

/**
 * Подсказка о расширении лимита сохранённых чужих листов подпиской.
 *
 * @param subscriberLimit лимит сохранённых записей по подписке.
 * @returns текст подсказки.
 */
export function getSavedSheetsSubscriptionHint(
  subscriberLimit: number,
): string {
  return `Подписка расширяет лимит сохранённых листов до ${subscriberLimit}.`;
}

// Меню «Добавить» на вкладках листа: варианты добавления живут в выпадающем
// меню, а не в ряду кнопок — ряд не растёт с каждым новым источником и не
// переносится на вторую строку в узком дровере.

/** Обработчики пунктов меню «Добавить» на вкладке снаряжения. */
export interface EquipmentAddMenuOptions {
  onAddItem: () => void;
  onAddMagicItem: () => void;
  onAddCustomItem: () => void;
}

/**
 * Пункты меню «Добавить» на вкладке снаряжения: предмет из каталога,
 * магический предмет и свой, заполняемый вручную.
 *
 * @param options обработчики пунктов.
 * @returns пункты для `UDropdownMenu`.
 */
export function getEquipmentAddMenuItems(
  options: EquipmentAddMenuOptions,
): DropdownMenuItem[] {
  return [
    {
      label: 'Предмет',
      icon: 'tabler:package',
      onSelect: options.onAddItem,
    },
    {
      label: 'Магический предмет',
      icon: 'tabler:sparkles',
      onSelect: options.onAddMagicItem,
    },
    {
      label: 'Свой предмет',
      icon: 'tabler:pencil-plus',
      onSelect: options.onAddCustomItem,
    },
  ];
}

/** Обработчики пунктов меню «Добавить» на вкладке заклинаний. */
export interface SpellsAddMenuOptions {
  onAddSpell: () => void;
  onAddCustomSpell: () => void;
}

/**
 * Пункты меню «Добавить» на вкладке заклинаний: заклинание из каталога и своё,
 * заполняемое вручную.
 *
 * @param options обработчики пунктов.
 * @returns пункты для `UDropdownMenu`.
 */
export function getSpellsAddMenuItems(
  options: SpellsAddMenuOptions,
): DropdownMenuItem[] {
  return [
    {
      label: 'Заклинание',
      icon: 'tabler:wand',
      onSelect: options.onAddSpell,
    },
    {
      label: 'Своё заклинание',
      icon: 'tabler:pencil-plus',
      onSelect: options.onAddCustomSpell,
    },
  ];
}

/** Обработчики пунктов меню «Добавить» на вкладке особенностей. */
export interface FeaturesAddMenuOptions {
  onAddFeature: () => void;
  onAddFeat: () => void;
}

/**
 * Пункты меню «Добавить» на вкладке особенностей: своя особенность и черта из
 * каталога. Иконка карандаша — та же, что у своего заклинания: заполняется
 * вручную, а не выбирается из раздела сайта.
 *
 * @param options обработчики пунктов.
 * @returns пункты для `UDropdownMenu`.
 */
export function getFeaturesAddMenuItems(
  options: FeaturesAddMenuOptions,
): DropdownMenuItem[] {
  return [
    {
      label: 'Особенность',
      icon: 'tabler:pencil-plus',
      onSelect: options.onAddFeature,
    },
    {
      label: 'Черта',
      icon: 'tabler:award',
      onSelect: options.onAddFeat,
    },
  ];
}

/** Обработчики пунктов меню строки каталожной или своей записи листа. */
export interface SheetEntryMenuOptions {
  /**
   * Правка записи; не передан — пункта нет. У каталожной записи править нечего:
   * её поля приходят из раздела сайта.
   */
  onEdit?: () => void;

  /**
   * Копия каталожной записи в лист; не передан — пункта нет. Своя запись уже
   * живёт в листе, копировать её незачем.
   */
  onCopy?: () => void;

  onRemove: () => void;
}

/**
 * Пункты меню строки: правка своей записи, копия каталожной в лист и удаление.
 * Порядок общий для снаряжения и заклинаний — сначала то, что меняет саму
 * запись, потом удаление.
 *
 * @param options обработчики пунктов.
 * @param removeLabel подпись удаления (у снаряжения и книги она своя).
 * @param beforeRemoveItems пункты, которые встают прямо перед удалением (у
 * снаряжения — продажа: она тоже убирает предмет).
 * @returns пункты для `UDropdownMenu`.
 */
function getSheetEntryMenuItems(
  options: SheetEntryMenuOptions,
  removeLabel: string,
  beforeRemoveItems: DropdownMenuItem[] = [],
): DropdownMenuItem[] {
  const items: DropdownMenuItem[] = [];

  if (options.onEdit) {
    items.push({
      label: 'Редактировать',
      icon: 'tabler:pencil',
      onSelect: options.onEdit,
    });
  }

  if (options.onCopy) {
    items.push({
      label: CATALOG_COPY_MENU_LABEL,
      icon: 'tabler:copy',
      onSelect: options.onCopy,
    });
  }

  items.push(...beforeRemoveItems, {
    label: removeLabel,
    icon: 'tabler:trash',
    color: 'error',
    onSelect: options.onRemove,
  });

  return items;
}

/** Обработчики пунктов меню строки заклинания. */
export interface SpellMenuOptions extends SheetEntryMenuOptions {
  /**
   * Настройка характеристики заклинания; не передан — пункта нет (чужой лист
   * открыт только на просмотр).
   */
  onSpellcastingAbility?: () => void;
}

/** Обработчики пунктов меню строки снаряжения. */
export interface InventoryItemMenuOptions extends SheetEntryMenuOptions {
  /**
   * Смена хвата универсального оружия; не передан — пункта нет (второго броска
   * у предмета нет, и переключать нечего).
   */
  onToggleGrip?: () => void;

  /** Оружие уже взято двумя руками — пункт предлагает вернуть его в одну. */
  twoHanded: boolean;

  /**
   * Выбор характеристики атаки оружием; не передан — пункта нет (предмет не
   * оружие).
   */
  onSelectAttackAbility?: (ability: AbilityKey | null) => void;

  /** Характеристика, выбранная у оружия; null — по правилам. */
  attackAbility: AbilityKey | null;

  /** Характеристика оружия по правилам — подпись пункта «Авто». */
  rulesAttackAbility: AbilityKey | null;

  /** Настройка на предмет; не передан — предмет её не требует. */
  onToggleAttunement?: () => void;

  /** Персонаж уже настроен — пункт предлагает снять настройку. */
  attuned: boolean;

  /** Включение предмета; не передан — включать нечего (немагический предмет). */
  onToggleActive?: () => void;

  /** Предмет уже включён — пункт предлагает выключить его. */
  active: boolean;

  /** Восстановление зарядов; не передан — зарядов у предмета нет. */
  onRestoreCharges?: () => void;

  /** Вид счётчика — по нему подпись пункта; не передан — заряды. */
  chargesKind?: InventoryChargesKind;

  /** Распаковка набора; не передан — предмет не набор или его нет в наличии. */
  onUnpack?: () => void;

  /**
   * Продажа предмета; не передан — пункта нет (у предмета нет распознанной
   * цены или его нет в наличии).
   */
  onSell?: () => void;
}

/**
 * Пункты меню строки снаряжения. Действия убраны под многоточие, а не стоят
 * кнопками в строке: у каталожного предмета их два, у своего — тоже два, но
 * другие, и трейлинг соседних строк не выравнивался бы. Игровые действия (хват,
 * настройка, включение, заряды) идут первыми: к ним возвращаются в бою, а правка
 * и удаление меняют саму запись.
 *
 * @param options обработчики пунктов.
 * @returns пункты для `UDropdownMenu`.
 */
export function getInventoryItemMenuItems(
  options: InventoryItemMenuOptions,
): DropdownMenuItem[] {
  const sellItems: DropdownMenuItem[] = [];

  if (options.onUnpack) {
    sellItems.push({
      label: INVENTORY_UNPACK_MENU_LABEL,
      icon: 'tabler:package-export',
      onSelect: options.onUnpack,
    });
  }

  if (options.onSell) {
    sellItems.push({
      label: INVENTORY_SELL_MENU_LABEL,
      icon: 'tabler:coins',
      onSelect: options.onSell,
    });
  }

  const items = getSheetEntryMenuItems(
    options,
    INVENTORY_REMOVE_MENU_LABEL,
    sellItems,
  );

  const gameItems: DropdownMenuItem[] = [];

  if (options.onToggleGrip) {
    gameItems.push({
      label: options.twoHanded
        ? INVENTORY_GRIP_MENU_LABELS.oneHanded
        : INVENTORY_GRIP_MENU_LABELS.twoHanded,
      icon: 'tabler:sword',
      onSelect: options.onToggleGrip,
    });
  }

  const { onSelectAttackAbility, attackAbility, rulesAttackAbility } = options;

  if (onSelectAttackAbility && rulesAttackAbility) {
    // Подменю, а не окно: выбор в одно нажатие, отметка показывает нынешний.
    gameItems.push({
      label: INVENTORY_ATTACK_ABILITY_MENU_LABEL,
      icon: 'tabler:target-arrow',
      children: [
        {
          label: `Авто (${ABILITY_LABELS[rulesAttackAbility]})`,
          type: 'checkbox',
          checked: attackAbility === null,
          onSelect: () => onSelectAttackAbility(null),
        },
        ...ABILITY_ORDER.map(
          (ability): DropdownMenuItem => ({
            label: ABILITY_LABELS[ability],
            type: 'checkbox',
            checked: attackAbility === ability,
            onSelect: () => onSelectAttackAbility(ability),
          }),
        ),
      ],
    });
  }

  if (options.onToggleAttunement) {
    gameItems.push({
      label: options.attuned
        ? INVENTORY_ATTUNEMENT_MENU_LABELS.unattune
        : INVENTORY_ATTUNEMENT_MENU_LABELS.attune,
      icon: 'tabler:sparkles',
      onSelect: options.onToggleAttunement,
    });
  }

  if (options.onToggleActive) {
    gameItems.push({
      label: options.active
        ? INVENTORY_ACTIVE_MENU_LABELS.deactivate
        : INVENTORY_ACTIVE_MENU_LABELS.activate,
      icon: 'tabler:player-play',
      onSelect: options.onToggleActive,
    });
  }

  if (options.onRestoreCharges) {
    gameItems.push({
      label:
        INVENTORY_CHARGES_KIND_LABELS[options.chargesKind ?? 'charges'].restore,
      icon: 'tabler:battery-charging',
      onSelect: options.onRestoreCharges,
    });
  }

  return [...gameItems, ...items];
}

/**
 * Пункты меню строки заклинания — те же действия, что и у снаряжения: строки
 * обеих вкладок ведут себя одинаково.
 *
 * @param options обработчики пунктов.
 * @returns пункты для `UDropdownMenu`.
 */
export function getSpellMenuItems(
  options: SpellMenuOptions,
): DropdownMenuItem[] {
  return withSpellcastingAbilityItem(
    getSheetEntryMenuItems(options, SPELL_REMOVE_MENU_LABEL),
    options,
  );
}

/**
 * Пункты меню с настройкой характеристики заклинания. Она правит саму запись,
 * поэтому пункт встаёт перед удалением: удаление всегда последнее.
 *
 * @param items пункты меню строки.
 * @param options обработчики пунктов.
 * @returns пункты вместе с настройкой характеристики; без обработчика — как есть.
 */
function withSpellcastingAbilityItem(
  items: DropdownMenuItem[],
  options: SpellMenuOptions,
): DropdownMenuItem[] {
  if (!options.onSpellcastingAbility) {
    return items;
  }

  return [
    ...items.slice(0, -1),
    {
      label: SHEET_SPELL_ABILITY_LABELS.menu,
      icon: 'tabler:wand',
      onSelect: options.onSpellcastingAbility,
    },
    ...items.slice(-1),
  ];
}

/**
 * Пункты меню строки врождённого заклинания: править нечего — запись приходит
 * от вида, поэтому вместо правки ей, как и каталожной, предлагается копия в
 * лист, после которой она становится своей.
 *
 * @param options обработчики пунктов (копия в лист и удаление).
 * @returns пункты для `UDropdownMenu`.
 */
export function getInnateSpellMenuItems(
  options: SpellMenuOptions,
): DropdownMenuItem[] {
  return withSpellcastingAbilityItem(
    getSheetEntryMenuItems(options, INNATE_SPELL_REMOVE_MENU_LABEL),
    options,
  );
}

/**
 * Текст подтверждения удаления предмета: называет предмет, чтобы в длинном
 * списке было видно, какая именно строка исчезнет.
 *
 * @param name название предмета.
 * @returns описание для диалога подтверждения.
 */
export function getInventoryRemoveDescription(name: string): string {
  return `«${name}» исчезнет из снаряжения — вернуть его можно только заново добавив.`;
}

/**
 * Текст подтверждения удаления особенности: называет особенность, чтобы в
 * длинном списке было видно, какая именно строка исчезнет.
 *
 * @param name название особенности.
 * @returns описание для диалога подтверждения.
 */
export function getFeatureRemoveDescription(name: string): string {
  return `«${name}» исчезнет с листа вместе со сделанным в ней выбором — вернуть её можно только заново добавив.`;
}

/**
 * Личность без пробелов по краям полей. Поля правятся вводом от руки, и строка
 * из одних пробелов считалась бы заполненной: плитка показывала бы пустоту
 * вместо прочерка, а описание — рамку без текста.
 *
 * @param personality личность персонажа из формы.
 * @returns личность, готовая к записи в лист.
 */
export function toTrimmedPersonality(
  personality: CharacterPersonality,
): CharacterPersonality {
  return {
    alignment: personality.alignment.trim(),
    age: personality.age.trim(),
    height: personality.height.trim(),
    weight: personality.weight.trim(),
    eyes: personality.eyes.trim(),
    hair: personality.hair.trim(),
    skin: personality.skin.trim(),
    description: personality.description.trim(),
  };
}

/**
 * Плитки примет на вкладке «Личность»: мировоззрение и свободные поля в одном
 * ряду. Незаполненные поля не пропускаются, а показывают прочерк — ряд плиток
 * заодно подсказывает, что о персонаже ещё можно записать.
 *
 * @param personality личность персонажа.
 * @returns плитки в порядке отрисовки.
 */
export function getPersonalityRows(
  personality: CharacterPersonality,
): PersonalityFieldRow[] {
  const rows: PersonalityFieldRow[] = [
    {
      key: 'alignment',
      label: SHEET_PERSONALITY_LABELS.alignmentField,
      value: personality.alignment || PERSONALITY_EMPTY_VALUE,
      filled: Boolean(personality.alignment),
    },
  ];

  for (const field of PERSONALITY_TEXT_FIELDS) {
    const value = personality[field.key].trim();

    rows.push({
      key: field.key,
      label: field.label,
      value: value || PERSONALITY_EMPTY_VALUE,
      filled: Boolean(value),
    });
  }

  return rows;
}
