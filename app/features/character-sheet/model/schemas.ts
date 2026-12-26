import type { RenderNode } from '~ui/markup';

import type {
  AbilityKey,
  ArmorDexterityMod,
  BackgroundFeatOption,
  BackgroundOption,
  BackgroundSummary,
  CatalogSpellDetail,
  CharacterFeatureSpellList,
  CharacterInnateSpell,
  CharacterSpeed,
  CharacterSpell,
  CharacterToolProficiency,
  ClassChoice,
  ClassFeatureOptionGrants,
  ClassFeatureSummary,
  ClassOption,
  ClassSummary,
  ClassTableColumn,
  CounterRecovery,
  FeatAbilityBonusOption,
  FeatCatalogItem,
  FeatCounter,
  FeatGrantedSpellAbilityChoice,
  FeatSelectOption,
  FeatSummary,
  FeatureDescriptionNode,
  GrantedProficiencies,
  InventoryArmor,
  InventoryBonusActivation,
  InventoryChargesEvent,
  InventoryChargesRecovery,
  InventoryExtraDamage,
  InventoryWeapon,
  InventoryWeaponDamage,
  ItemCatalogItem,
  ItemSummary,
  MagicItemCatalogItem,
  MagicItemRawDetail,
  ResourceRecoveryRule,
  SpeciesFeatureSummary,
  SpeciesOption,
  SpeciesSummary,
  SpellCastingKind,
  SpellCatalogItem,
  SpellCatalogMechanics,
  SpellDamageFormulas,
  StartingEquipmentItem,
  StartingEquipmentOption,
  ToolCatalogEntry,
} from './types';

import { clamp, uniq, uniqBy } from 'es-toolkit';

import { z } from '~/utils/zod';
import { normalizeLoadedActiveEffects } from '~active-effects/model';
import { CasterType, CLASS_OPTIONS_REPLACEMENT_VALUES } from '~classes/model';
import {
  EMPTY_MAGIC_ITEM_BONUSES,
  MAGIC_ITEM_BONUS_NONE,
} from '~magic-items/model';
import {
  DAMAGE_TYPE_LABELS,
  parseDamageFormulaDice,
  parseLoadedDamageFormulaParts,
} from '~ui/damage-formula';

import {
  descriptionNodesSchema,
  featModifiersSchema,
} from './character-schema';
import {
  ABILITY_CHOICE_ID_SEGMENT,
  ABILITY_IMPROVEMENT_SCORE_MAX,
  ABILITY_LABELS,
  ABILITY_ORDER,
  ABILITY_VARIANT_CHOICE_ID_SEGMENT,
  API_COUNTER_REST_MODES,
  API_SHORT_REST_ONE_RECOVERY,
  API_SHORT_REST_RECOVERY,
  ARMOR_GROUP_BY_API_CATEGORY,
  ARMOR_PROFICIENCY_GROUPS,
  BACKGROUND_TOOL_CHOICE_ID,
  BACKGROUND_TOOL_CHOICE_LABEL,
  CANTRIP_SPELL_LEVEL,
  CLASS_OWN_GRANTS_KEY,
  CLASS_SKILLS_CHOICE_ID,
  CLASS_SKILLS_CHOICE_LABEL,
  CURRENCY_KEYS_BY_LABEL,
  DAMAGE_TYPE_NAMES,
  FEAT_SPELL_CLASS_CHOICE_KEY,
  GRANTED_SPELL_ABILITY_CHOICE_KEY_PREFIX,
  INVENTORY_QUANTITY_MAX,
  LANGUAGE_NAME_BY_API_KEY,
  OPTION_CHOICE_DEFAULT_COUNT,
  OPTION_CHOICE_ID_SEGMENT,
  RESOURCE_RECOVERY_AMOUNT_MIN,
  SHEET_FEAT_CHOICE_LABELS,
  SHEET_FEAT_MODAL_LABELS,
  SIZE_LABEL_BY_API_KEY,
  SKILL_NAME_BY_API_KEY,
  SPELL_CASTING_BEYOND_TURN_KIND,
  SPELL_CASTING_UNIT_KINDS,
  SPELL_COMPONENT_LABELS,
  SPELL_SELF_FORMULA_TARGET,
  SPELL_SELF_TARGET_TYPE,
  STARTING_EQUIPMENT_DEFAULT_COIN_KEY,
  STARTING_EQUIPMENT_LABELS,
  WEAPON_GROUP_BY_API_CATEGORY,
  WEAPON_GROUP_BY_API_GROUP,
  WEAPON_MASTERY_PROPERTY_LABELS,
  WEAPON_MASTERY_PROPERTY_NAMES,
  WEAPON_PROFICIENCY_GROUPS,
  WEAPON_TRAIT_BY_API_PROPERTY,
  WEAPON_TRAIT_ITEMS,
} from './constants';
import {
  getAbilityBonusLabel,
  getCharacterFeatureId,
  getClassFeatureId,
  getClassToolChoice,
  getLegacyClassFeatChoices,
  getOrderedSpellCastingKinds,
  isAbilityImprovementFeatChoice,
  isAbilityImprovementFeature,
  isSpellAttackEffect,
  normalizeSpellUpcastNotation,
  parseAbilityKeys,
  parseApiAbilityKey,
  parseFeatMarker,
  parseItemWeight,
  parseToolMarker,
  toDescriptionNodes,
} from './utils';

/**
 * Схема ссылки на вид из поиска. Валидируем только используемые поля;
 * пропущенные подписи не роняют разбор.
 */
const speciesLinkSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  source: z
    .object({
      name: z.object({ label: z.string().catch('') }).catch({ label: '' }),
    })
    .catch({ name: { label: '' } }),
  hasLineages: z.boolean().catch(false),
});

/** Ответ поиска видов: плоский массив или конверт `{ value }`. */
const speciesSearchResponseSchema = z
  .union([
    z.array(speciesLinkSchema),
    z.object({ value: z.array(speciesLinkSchema) }),
  ])
  .catch([]);

/**
 * Владение категориями словаря с припиской свободным текстом: так справочник
 * хранит броню и оружие класса. Приписка — только подпись для человека, лист
 * её не разбирает.
 */
const proficiencyCategoriesSchema = z
  .object({
    category: z.array(z.string()).nullable().catch(null),
    custom: z.string().nullable().catch(null),
  })
  .nullish()
  .catch(null);

/**
 * Строка владения оружием «по свойству»: группа (`SIMPLE`/`MARTIAL`) и свойство
 * справочника. Битая строка становится null и отбрасывается поштучно.
 */
const weaponPropertyFilterSchema = z
  .object({
    group: z.string(),
    property: z.string(),
  })
  .nullable()
  .catch(null);

/**
 * Владение оружием класса: категории, строки «группа + свойство» («воинское
 * оружие со свойством Фехтовальное» у плута) и приписка текстом. Несколько
 * строк читаются через «или».
 */
const weaponProficiencyDataSchema = z
  .object({
    category: z.array(z.string()).nullable().catch(null),
    propertyFilters: z.array(weaponPropertyFilterSchema).nullable().catch(null),
    custom: z.string().nullable().catch(null),
  })
  .nullish()
  .catch(null);

/**
 * Владения, выдаваемые механикой записи справочника, — черты, вида, умения
 * класса. Схема одна на всех: блок в core-api общий, и вторая копия тех же
 * полей разошлась бы с первой.
 *
 * Категории приходят справочными ключами, а лист хранит владения записями «вся
 * группа»: перевод делает {@link toGrantedProficiencies}.
 */
const mechanicsProficienciesSchema = z
  .object({
    weaponCategories: z.array(z.string()).nullable().catch(null),
    // Виды оружия поимённо: класс выдаёт не только категории («Простое
    // оружие»), но и отдельные виды — у монаха это короткие мечи.
    weapons: z
      .array(
        z.object({
          url: z.string().catch(''),
          name: z.string().catch(''),
        }),
      )
      .nullable()
      .catch(null),
    armorCategories: z.array(z.string()).nullable().catch(null),
    savingThrows: z.array(z.string()).nullable().catch(null),
    skills: z.array(z.string()).nullable().catch(null),
    languages: z.array(z.string()).nullable().catch(null),
    masteryProperties: z.array(z.string()).nullable().catch(null),
    tools: z
      .array(
        z.object({
          url: z.string().catch(''),
          name: z.string().catch(''),
        }),
      )
      .nullable()
      .catch(null),
  })
  .nullable()
  .catch(null);

/**
 * Выборы, которые запись справочника предлагает игроку. Разбираются поля тех
 * видов, которые лист умеет применить, — см. {@link toMechanicChoices}.
 */
const mechanicsChoicesSchema = z
  .array(
    z.object({
      key: z.string().catch(''),
      type: z.string().nullable().catch(null),
      label: z.string().nullable().catch(null),
      count: z.coerce.number().nullable().catch(null),
      // Количество равно бонусу мастерства («Ритуальный заклинатель»): `count`
      // у такого выбора — запасное значение, и требование считает лист по
      // бонусу персонажа. У записей до появления флага поля нет.
      countEqualsProficiencyBonus: z.boolean().nullable().catch(null),
      grants: z.string().nullable().catch(null),
      // Уровень, с которого выбор открывается: умение спрашивает одно и то же
      // не один раз — компетентность плута приходит на первом уровне и на
      // шестом, и это две строки одной механики, а не два умения.
      requiredLevel: z.coerce.number().min(1).max(20).nullable().catch(null),
      // Ступени количества по уровням: сколько ВСЕГО выбрано к каждому уровню.
      // У записей до их появления поля нет — количество не растёт.
      scaling: z
        .array(z.object({ level: z.number(), count: z.number() }))
        .nullable()
        .catch(null),
      // Выбирать можно только то, чем персонаж ещё не владеет, и обратный
      // случай: владение превращает выбор в компетентность.
      onlyIfNotProficient: z.boolean().nullable().catch(null),
      // Обратный случай: выбирать можно только то, чем персонаж уже владеет
      // («Мастер оружия» — приём знакомого ему оружия).
      onlyIfProficient: z.boolean().nullable().catch(null),
      expertiseIfProficient: z.boolean().nullable().catch(null),
      // Допустимые значения выбора: коды словаря со снимком названия.
      options: z
        .array(
          z.object({
            value: z.string().catch(''),
            name: z.string().nullable().catch(null),
          }),
        )
        .nullable()
        .catch(null),
      // Категории черт у выбора черты; пусто — по правилу листа.
      featCategories: z.array(z.string()).nullable().catch(null),
      // Пул заклинаний собирается поиском по каталогу, поэтому листу нужны сами
      // ограничения, а не готовый список.
      spellFilter: z
        .object({
          level: z.coerce.number().nullable().catch(null),
          maxLevel: z.coerce.number().nullable().catch(null),
          // Круг по ячейкам появился позже: у записей до него поля нет
          maxLevelFromSlots: z.boolean().nullable().catch(null),
          classes: z
            .array(
              z.object({
                url: z.string().catch(''),
                name: z.string().catch(''),
              }),
            )
            .nullable()
            .catch(null),
          classesFromChoiceKey: z.string().nullable().catch(null),
        })
        .nullable()
        .catch(null),
      // Выбранные заклинания держатся подготовленными и места в числе класса
      // не занимают; у записей до появления отметки поля нет
      alwaysPrepared: z.boolean().nullable().catch(null),
      // Одно выбранное значение можно заменить при повышении уровня; у записей
      // до появления отметки поля нет
      rechooseOnLevelUp: z.boolean().nullable().catch(null),
    }),
  )
  .nullable()
  .catch(null);

/**
 * Что возвращает ресурсу один вид отдыха, как его хранит механика
 * справочника: `NONE`, `ALL` или `AMOUNT` с числом зарядов.
 */
const mechanicsCounterRestRuleSchema = z
  .object({
    mode: z.enum(['NONE', 'ALL', 'AMOUNT']),
    amount: z.number().nullable().catch(null),
  })
  .nullable()
  .catch(null);

/**
 * Ресурсы со счётчиком: максимум приходит формулой, потому что у большинства он
 * привязан к бонусу мастерства и растёт вместе с ним.
 */
const mechanicsCountersSchema = z
  .array(
    z.object({
      key: z.string().catch(''),
      name: z.string().catch(''),
      shortName: z.string().nullable().catch(null),
      max: z.string().nullable().catch(null),
      scaling: z
        .array(z.object({ level: z.number(), max: z.number() }))
        .nullable()
        .catch(null),
      // Нижняя граница максимума; у записей до неё поля нет
      min: z.number().nullable().catch(null),
      recovery: z.string().nullable().catch(null),
      // Раздельные правила отдыха; у записей до них полей нет
      shortRest: mechanicsCounterRestRuleSchema,
      longRest: mechanicsCounterRestRuleSchema,
      // «Появляется пустым»; у записей до него поля нет
      startsEmpty: z.boolean().nullable().catch(null),
    }),
  )
  .nullable()
  .catch(null);

/**
 * Настройки выдачи заклинаний. Сами заклинания лист берёт из `grantedSpells`:
 * там они дополнены кругом и школой, а в механике лежат одними ссылками. Здесь
 * нужны подготовка — держит ли запись заклинание готовым — и характеристика, от
 * которой считаются все её заклинания.
 *
 * Ссылки перечисленных заклинаний и группы «весь список класса» нужны только
 * затем, чтобы отличить в `grantedSpells` одно от другого: сервер отдаёт их
 * одним списком, а мастер класса даёт взять список целиком либо выбрать из него.
 */
const mechanicsSpellGrantSchema = z
  .object({
    alwaysPrepared: z.boolean().catch(false),
    spellcastingAbility: z.string().nullable().catch(null),
    spells: z
      .array(z.object({ url: z.string().catch('') }))
      .nullish()
      .catch(null),
    classLists: z.array(z.unknown()).nullish().catch(null),
  })
  .nullable()
  .catch(null);

/**
 * Настройки расширения списка заклинаний. Сами заклинания лист берёт из
 * `spellListGroups` детали: там они дополнены кругом и школой, а в механике
 * лежат одними ссылками. Здесь нужен только флаг «нужно заклинательство».
 */
const mechanicsSpellListSchema = z
  .object({
    requiresSpellcasting: z.boolean().catch(false),
  })
  .nullable()
  .catch(null);

/**
 * Механика записи справочника в той части, которую лист читает у вида: та же,
 * что у черты, — владения, выборы, постоянные модификаторы и счётчики ресурсов.
 */
const speciesMechanicsSchema = z
  .object({
    proficiencies: mechanicsProficienciesSchema,
    choices: mechanicsChoicesSchema,
    modifiers: featModifiersSchema,
    counters: mechanicsCountersSchema,
    spellList: mechanicsSpellListSchema,
  })
  .nullable()
  .catch(null);

/**
 * Заклинание справочника там, где оно приходит вложенным в другой ответ:
 * врождённым заклинанием вида, выдаваемым заклинанием черты. Круг и школу лист
 * берёт только отсюда — без круга заклинание некуда положить.
 */
const catalogSpellSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  level: z.coerce.number().catch(0),
  school: z.string().catch(''),
  concentration: z.boolean().catch(false),
  ritual: z.boolean().catch(false),
});

/**
 * Заклинание справочника к записи листа.
 *
 * @param spell разобранное заклинание справочника.
 * @returns заклинание в форме листа.
 */
function toCharacterSpell(
  spell: z.infer<typeof catalogSpellSchema>,
): CharacterSpell {
  return {
    url: spell.url,
    name: spell.name.rus,
    level: spell.level,
    school: spell.school,
    concentration: spell.concentration,
    ritual: spell.ritual,
  };
}

/**
 * Характеристика заклинания из группы выдачи — полем записи листа.
 *
 * Полем, а не значением: пустая характеристика означает «группа её не задаёт»,
 * и записать её `undefined` нельзя — она затёрла бы характеристику, которую
 * лист проставит выше (ответом игрока либо характеристикой записи).
 *
 * @param value характеристика группы, как её отдал справочник.
 * @returns поле для записи заклинания; пустой объект — группа её не задаёт.
 */
function toGrantedSpellAbility(value: string | null | undefined): {
  spellcastingAbility?: AbilityKey;
} {
  const ability = parseApiAbilityKey(value ?? '');

  return ability ? { spellcastingAbility: ability } : {};
}

/**
 * Вопросы «какая характеристика» для групп выдачи, у которых их несколько на
 * выбор: «Интеллект, Мудрость или Харизма (на ваш выбор)».
 *
 * Группы с одним и тем же набором вариантов спрашиваются одним вопросом: это
 * одна и та же фраза книги, и отвечать на неё дважды игрок не должен. Набор,
 * совпавший с выбором характеристики самой записи, своего вопроса не получает:
 * его заклинания остаются без характеристики, и лист проставит им ответ на
 * вопрос записи (см. `buildFeatFeature`).
 *
 * @param granted выданные заклинания из детали записи.
 * @param ownerId владелец выборов: с него начинается id вопроса.
 * @param ownChoices выборы самой записи — среди них ищется её характеристика.
 * @returns вопросы для пикера и связь ключа вопроса с заклинаниями.
 */
function toGrantedSpellAbilityChoices(
  granted: Array<z.infer<typeof featGrantedSpellSchema>>,
  ownerId: string,
  ownChoices: ClassChoice[],
): {
  choices: ClassChoice[];
  links: FeatGrantedSpellAbilityChoice[];
} {
  const ownListed = ownChoices.find(
    (choice) => choice.kind === 'spellcasting-ability',
  )?.listed;

  const ownSet = ownListed ? [...ownListed].sort().join(',') : null;
  const linksByKey = new Map<string, FeatGrantedSpellAbilityChoice>();
  const choices: ClassChoice[] = [];

  for (const entry of granted) {
    const options = ABILITY_ORDER.filter((key) =>
      (entry.spellcastingAbilityOptions ?? []).some(
        (value) => parseApiAbilityKey(value) === key,
      ),
    );

    if (options.length < 2) {
      continue;
    }

    const listed = options.map((key) => ABILITY_LABELS[key]);

    if (ownSet !== null && [...listed].sort().join(',') === ownSet) {
      continue;
    }

    const key = `${GRANTED_SPELL_ABILITY_CHOICE_KEY_PREFIX}-${options.join('-')}`;

    let link = linksByKey.get(key);

    if (!link) {
      link = { key, urls: [] };
      linksByKey.set(key, link);

      choices.push({
        id: `${ownerId}:${key}`,
        kind: 'spellcasting-ability',
        label: SHEET_FEAT_CHOICE_LABELS['spellcasting-ability'] ?? '',
        count: 1,
        listed,
      });
    }

    link.urls.push(entry.spell.url);
  }

  return { choices, links: [...linksByKey.values()] };
}

const speciesInnateSpellSchema = z.object({
  spell: catalogSpellSchema,
  requiredLevel: z.coerce.number().min(1).max(20).catch(1),
});

/**
 * Выданное заклинание записью листа: чертой, умением класса, его вариантом либо
 * самим классом — форма у всех одна.
 *
 * Подготовка задаётся у группы выдачи, а нет её у группы — у записи целиком:
 * запись либо держит заклинание готовым («вы всегда можете накладывать его»),
 * либо оставляет подготовку игроку. Во втором случае заклинание приходит
 * неподготовленным и занимает место среди подготовленных — так «весь список
 * класса» друида готовится наравне с книгой.
 *
 * @param entry заклинание группы выдачи из детали записи.
 * @param featureAlwaysPrepared подготовка, заданная у записи целиком.
 * @returns заклинание для записи листа.
 */
function toGrantedCharacterSpell(
  entry: z.infer<typeof featGrantedSpellSchema>,
  featureAlwaysPrepared: boolean,
): CharacterSpell {
  const alwaysPrepared = entry.alwaysPrepared ?? featureAlwaysPrepared;

  return {
    ...toCharacterSpell(entry.spell),
    alwaysPrepared,
    prepared: alwaysPrepared,
    requiredLevel: entry.requiredLevel ?? undefined,
    limitedBySlots: entry.limitedBySlots ?? undefined,
    ...toGrantedSpellAbility(entry.spellcastingAbility),
  };
}

/**
 * Помечает заклинания, которые умение выдаёт правилом «весь список класса».
 *
 * Сервер разворачивает список и отдаёт его одним перечнем с перечисленными
 * заклинаниями, поэтому своё отличие у списка одно: его заклинаний нет среди
 * ссылок механики. Заклинание, названное и там, и там, считается
 * перечисленным — его запись выдаёт в любом случае.
 *
 * @param spells заклинания умения записями листа.
 * @param grant выдача заклинаний из механики умения.
 * @returns те же заклинания; взятые из списка класса — с пометкой.
 */
function withClassListMarks(
  spells: CharacterSpell[],
  grant: z.infer<typeof mechanicsSpellGrantSchema>,
): CharacterSpell[] {
  if (!grant?.classLists?.length) {
    return spells;
  }

  const listedUrls = new Set((grant.spells ?? []).map((spell) => spell.url));

  return spells.map((spell) =>
    listedUrls.has(spell.url) ? spell : { ...spell, fromClassList: true },
  );
}

/**
 * Выдаваемое чертой заклинание: запись справочника и уровень, с которого оно
 * доступно. Форма та же, что у врождённых заклинаний вида, но уровень здесь
 * необязателен — пустой читается как «с момента взятия черты», и так же
 * читаются черты, сохранённые до появления поля.
 */
const featGrantedSpellSchema = z.union([
  z.object({
    spell: catalogSpellSchema,
    requiredLevel: z.coerce.number().min(1).max(20).nullish().catch(null),
    // Круг ограничен ячейками персонажа: сервер такую границу поставить не может
    // — он не знает ни классов персонажа, ни его уровня, — поэтому список
    // приезжает целиком, а круги отбирает лист
    limitedBySlots: z.boolean().nullish().catch(null),
    // Характеристика и подготовка — у группы выдачи, в которой стоит
    // заклинание: один набор может считаться от одной характеристики, другой от
    // другой. Пусто — берутся у записи целиком
    spellcastingAbility: z.string().nullish().catch(null),
    // Характеристики, из которых игрок выбирает одну при взятии записи; одна
    // приезжает полем выше, и выбирать там нечего
    spellcastingAbilityOptions: z.array(z.string()).nullish().catch(null),
    alwaysPrepared: z.boolean().nullish().catch(null),
  }),
  // Ответ до появления уровней: заклинание лежало в списке без обёртки. Разбор
  // держит обе формы, потому что фронт и бэк выкатываются порознь: без этого
  // сайт со свежим разбором и ещё не обновлённым бэком молча перестал бы
  // выдавать заклинания черт — весь список отбросил бы `.catch(null)` ниже.
  catalogSpellSchema.transform((spell) => ({
    spell,
    requiredLevel: null,
    limitedBySlots: null,
    spellcastingAbility: null,
    spellcastingAbilityOptions: null,
    alwaysPrepared: null,
  })),
]);

/**
 * Список заклинаний, который черта добавляет персонажу, — строка таблицы
 * «Заклинания метки». Списков несколько, и каждый открывается на своём уровне:
 * у метки дракона первая пачка приходит сразу, следующая — на втором уровне.
 */
const featSpellListGroupSchema = z.object({
  requiredLevel: z.coerce.number().min(1).max(20).nullish().catch(null),

  // Формула количества: заполнена — из списка берут не всё, и лист обязан
  // спросить игрока. Такого выбора он пока не умеет, поэтому такие списки
  // пропускает (см. `toFeatSpellListSpells`).
  count: z.string().nullish().catch(null),

  spells: z.array(catalogSpellSchema).catch([]),
});

/**
 * Схема особенности вида в детальном ответе. Объявлена после схемы списка
 * расширения: умение вида несёт его так же, как черта.
 */
const speciesFeatureSchema = z.object({
  url: z.string().catch(''),
  name: z.object({ rus: z.string().catch('') }),
  description: descriptionNodesSchema,
  level: z.coerce.number().min(1).max(20).nullish().catch(null),
  mechanics: speciesMechanicsSchema,
  activeEffects: z.unknown().nullish(),
  // Расширение списка с данными справочника: в механике лежат одни ссылки
  spellListGroups: z.array(featSpellListGroupSchema).nullable().catch(null),
});

/** Схема детального ответа вида или подвида (нужные листу поля). */
const speciesDetailSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  hasLineages: z.boolean().catch(false),
  properties: z
    .object({
      size: z.string().catch(''),
      speed: z.string().catch(''),
      // Те же размер и скорость структурой; строки выше собраны из них же и
      // остаются для показа. Ключей нет — бэкенд структуру ещё не отдаёт.
      sizes: z
        .array(
          z.object({
            type: z.string().catch(''),
            from: z.coerce.number().nullish().catch(null),
            to: z.coerce.number().nullish().catch(null),
          }),
        )
        .nullish()
        .catch(null),
      movement: z
        .object({
          base: z.coerce.number().catch(0),
          fly: z.coerce.number().nullish().catch(null),
          climb: z.coerce.number().nullish().catch(null),
          swim: z.coerce.number().nullish().catch(null),
          hover: z.boolean().nullish().catch(null),
        })
        .nullish()
        .catch(null),
      darkVision: z.coerce.number().nullish().catch(null),
      vision: z.coerce.number().nullish().catch(null),
    })
    .catch({
      size: '',
      speed: '',
      sizes: null,
      movement: null,
      darkVision: null,
      vision: null,
    }),
  features: z.array(speciesFeatureSchema).catch([]),
  innateSpells: z.array(speciesInnateSpellSchema).catch([]),
  mechanics: speciesMechanicsSchema,
  activeEffects: z.unknown().nullish(),
  spellListGroups: z.array(featSpellListGroupSchema).nullable().catch(null),
});

/** Ответ списка подвидов: массив детальных ответов. */
const speciesLineagesResponseSchema = z.array(speciesDetailSchema).catch([]);

/**
 * Скорости вида из структуры справочника. Единица у справочника одна — футы;
 * копание записи вида не знает вовсе.
 *
 * @param movement скорости записи числами; null — структуры в ответе нет.
 * @returns скорости листа либо null.
 */
function toSpeciesSpeed(
  movement:
    | {
        base: number;
        fly?: number | null;
        climb?: number | null;
        swim?: number | null;
        hover?: boolean | null;
      }
    | null
    | undefined,
): CharacterSpeed | null {
  if (!movement) {
    return null;
  }

  return {
    values: {
      walk: movement.base,
      fly: movement.fly ?? 0,
      climb: movement.climb ?? 0,
      swim: movement.swim ?? 0,
      burrow: 0,
    },
    hover: movement.hover ?? false,
    unit: 'feet',
  };
}

/**
 * Приведение детального ответа вида к полям, нужным листу персонажа.
 *
 * @param detail разобранный детальный ответ.
 * @returns деталь вида для листа.
 */
function toSpeciesSummary(
  detail: z.infer<typeof speciesDetailSchema>,
): SpeciesSummary {
  const features: SpeciesFeatureSummary[] = detail.features.map((feature) => ({
    url: feature.url,
    name: feature.name.rus,
    description: feature.description,
    level: feature.level ?? null,
    proficiencies: feature.mechanics?.proficiencies
      ? toGrantedProficiencies(feature.mechanics.proficiencies)
      : null,
    choices: toMechanicChoices(
      feature.mechanics?.choices ?? [],
      `${getCharacterFeatureId('species', detail.url)}:${feature.url}`,
    ),
    // Модификаторы и счётчики — той же моделью, что у черты: лист применяет их
    // одинаково, откуда бы они ни пришли
    modifiers: feature.mechanics?.modifiers ?? null,
    counters: toMechanicCounters(feature.mechanics?.counters ?? []),
    // Эффекты разбирает общая схема раздела: битый эффект отбрасывается
    // поштучно, а не роняет всё умение
    activeEffects: normalizeLoadedActiveEffects(feature.activeEffects),
    spellList: toSpellListSnapshot(
      feature.spellListGroups ?? [],
      feature.mechanics?.spellList?.requiresSpellcasting ?? false,
    ),
  }));

  const innateSpells: CharacterInnateSpell[] = detail.innateSpells.map(
    (innateSpell) => ({
      spell: toCharacterSpell(innateSpell.spell),
      requiredLevel: innateSpell.requiredLevel,
    }),
  );

  return {
    url: detail.url,
    name: detail.name.rus,
    hasLineages: detail.hasLineages,
    sizeText: detail.properties.size,
    speedText: detail.properties.speed,
    // Размеры и скорость структурой; пусто — мастер разбирает строки выше.
    sizeOptions: (detail.properties.sizes ?? []).flatMap((size) => {
      const label = SIZE_LABEL_BY_API_KEY[size.type];

      return label ? [label] : [];
    }),
    speed: toSpeciesSpeed(detail.properties.movement),
    darkVision: detail.properties.darkVision ?? null,
    vision: detail.properties.vision ?? null,
    features,
    innateSpells,
    proficiencies: detail.mechanics?.proficiencies
      ? toGrantedProficiencies(detail.mechanics.proficiencies)
      : null,
    choices: toMechanicChoices(
      detail.mechanics?.choices ?? [],
      getCharacterFeatureId('species', detail.url),
    ),
    modifiers: detail.mechanics?.modifiers ?? null,
    counters: toMechanicCounters(detail.mechanics?.counters ?? []),
    activeEffects: normalizeLoadedActiveEffects(detail.activeEffects),
    spellList: toSpellListSnapshot(
      detail.spellListGroups ?? [],
      detail.mechanics?.spellList?.requiresSpellcasting ?? false,
    ),
  };
}

/**
 * Схема ссылки на заклинание из поиска. Валидируем только используемые поля.
 */
const spellLinkSchema = z.object({
  url: z.string(),
  name: z.object({
    rus: z.string().catch(''),
  }),
  level: z.coerce.number().catch(0),
  school: z.string().catch(''),
  concentration: z.boolean().catch(false),
  ritual: z.boolean().catch(false),
  // Своя характеристика заклинания: справочник задаёт её только там, где она не
  // зависит от заклинателя. Нет — лист считает заклинание от класса.
  spellcastingAbility: z.string().nullable().catch(null),
});

/** Ответ поиска заклинаний: плоский массив или страница `{ value, Count }`. */
const spellSearchResponseSchema = z
  .union([
    z.array(spellLinkSchema),
    z.object({ value: z.array(spellLinkSchema) }),
  ])
  .catch([]);

/**
 * Валидация страницы ответа `GET /api/v2/spells/search` и приведение к списку
 * каталога. Битый ответ даёт пустой список, а не исключение.
 *
 * @param input сырой ответ поиска заклинаний.
 * @returns заклинания каталога для модалки добавления.
 */
export function parseSpellCatalog(input: unknown): SpellCatalogItem[] {
  const parsed = spellSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((spell) => ({
    url: spell.url,
    name: spell.name.rus,
    level: spell.level,
    school: spell.school,
    concentration: spell.concentration,
    ritual: spell.ritual,
    // Характеристика справочника — начальное значение записи: дальше игрок
    // правит её у себя на листе, и каталог ему больше не указ.
    spellcastingAbility:
      parseApiAbilityKey(spell.spellcastingAbility ?? '') ?? undefined,
  }));
}

/**
 * Схема ссылки на черту из поиска. Валидируем только используемые поля.
 */
const featLinkSchema = z.object({
  url: z.string(),
  name: z.object({
    rus: z.string().catch(''),
    eng: z.string().catch(''),
  }),
  category: z.string().catch(''),
  source: z
    .object({
      name: z.object({ label: z.string().catch('') }).catch({ label: '' }),
    })
    .catch({ name: { label: '' } }),
});

/** Ответ поиска черт: плоский массив или конверт `{ value }`. */
const featSearchResponseSchema = z
  .union([
    z.array(featLinkSchema),
    z.object({ value: z.array(featLinkSchema) }),
  ])
  .catch([]);

/**
 * Валидация ответа `GET /api/v2/feats/search` и приведение к списку каталога.
 * Битый ответ даёт пустой список, а не исключение. Повторяемость (`repeatability`)
 * приходит из отдельного эндпоинта `/select` и передаётся набором url.
 *
 * @param input сырой ответ поиска черт.
 * @param repeatableUrls url черт, которые можно брать несколько раз.
 * @returns черты каталога для модалки добавления.
 */
export function parseFeatCatalog(
  input: unknown,
  repeatableUrls: Set<string> = new Set(),
): FeatCatalogItem[] {
  const parsed = featSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((feat) => ({
    url: feat.url,
    name: feat.name.rus,
    nameEng: feat.name.eng,
    category: feat.category,
    sourceLabel: feat.source.name.label,
    repeatability: repeatableUrls.has(feat.url),
  }));
}

/** Схема пункта `GET /api/v2/feats/select` (нужен только флаг повторяемости). */
const featSelectItemSchema = z.object({
  url: z.string(),
  repeatability: z.boolean().catch(false),
});

/** Ответ `/select`: плоский массив или конверт `{ value }`. */
const featSelectResponseSchema = z
  .union([
    z.array(featSelectItemSchema),
    z.object({ value: z.array(featSelectItemSchema) }),
  ])
  .catch([]);

/**
 * Схема пункта `/select` с полями выбора черты за улучшение характеристик:
 * помимо повторяемости нужны категория, источник и прибавки к характеристикам.
 */
const featSelectOptionSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }).catch({ rus: '' }),
  category: z.string().catch(''),
  repeatability: z.boolean().catch(false),
  // Характеристики приходят в верхнем регистре (`STRENGTH`); нераспознанные
  // значения отбрасываются разбором ниже.
  abilities: z.array(z.string()).nullable().catch(null),
  abilityScoreIncreaseOptions: z.number().nullable().catch(null),
  // Механика нужна, чтобы узнать повышение, привязанное к другому выбору черты
  mechanics: z
    .object({
      abilityBonuses: z
        .array(z.object({ fromChoiceKey: z.string().nullable().catch(null) }))
        .nullable()
        .catch(null),
      choices: z
        .array(
          z.object({
            key: z.string().catch(''),
            type: z.string().nullable().catch(null),
          }),
        )
        .nullable()
        .catch(null),
    })
    .nullable()
    .catch(null),
  source: z
    .object({
      name: z.object({ label: z.string().catch('') }).catch({ label: '' }),
    })
    .catch({ name: { label: '' } }),
});

/** Ответ `/select` для выбора черты: плоский массив или конверт `{ value }`. */
const featSelectOptionsResponseSchema = z
  .union([
    z.array(featSelectOptionSchema),
    z.object({ value: z.array(featSelectOptionSchema) }),
  ])
  .catch([]);

/** Виды выбора, ответ на которые — характеристика: её и может поднять черта. */
const ABILITY_ANSWER_CHOICE_TYPES = new Set([
  'SAVING_THROW',
  'SPELLCASTING_ABILITY',
]);

/**
 * Поднимает ли черта характеристику, названную в другом её выборе. Отдельного
 * слота прибавки такой черте не нужно: второй вопрос о том же разошёлся бы с
 * первым. Несколько вариантов повышения мастера спрашивают слотами, как прежде.
 *
 * @param mechanics механика черты из каталога.
 * @returns true — характеристику прибавки назовёт выбор самой черты.
 */
function hasLinkedAbilityBonus(
  mechanics: z.infer<typeof featSelectOptionSchema>['mechanics'],
): boolean {
  const bonuses = mechanics?.abilityBonuses ?? [];
  const linkedKey = bonuses.length === 1 ? bonuses[0]?.fromChoiceKey : null;

  return Boolean(
    linkedKey
    && mechanics?.choices?.some(
      (choice) =>
        choice.key === linkedKey
        && ABILITY_ANSWER_CHOICE_TYPES.has(choice.type ?? ''),
    ),
  );
}

/**
 * Валидация ответа `GET /api/v2/feats/select` и приведение к опциям выбора
 * черты за классовое улучшение характеристик. Битый ответ даёт пустой список,
 * а не исключение.
 *
 * @param input сырой ответ `/select`.
 * @returns опции черт для селектора мастера повышения уровня.
 */
export function parseFeatSelectOptions(input: unknown): FeatSelectOption[] {
  const parsed = featSelectOptionsResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((feat) => ({
    url: feat.url,
    name: feat.name.rus,
    category: feat.category,
    sourceLabel: feat.source.name.label,
    repeatability: feat.repeatability,
    abilities: (feat.abilities ?? []).flatMap((ability) => {
      const key = parseApiAbilityKey(ability);

      return key ? [key] : [];
    }),
    abilityIncreaseCount: hasLinkedAbilityBonus(feat.mechanics)
      ? 0
      : Math.max(0, feat.abilityScoreIncreaseOptions ?? 0),
  }));
}

/**
 * Валидация ответа `GET /api/v2/feats/select` и выборка url повторяемых черт.
 * Битый ответ даёт пустой набор — тогда повторяемых черт просто нет.
 *
 * @param input сырой ответ `/select`.
 * @returns набор url черт, которые можно брать несколько раз.
 */
export function parseRepeatableFeatUrls(input: unknown): Set<string> {
  const parsed = featSelectResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return new Set(
    list.filter((feat) => feat.repeatability).map((feat) => feat.url),
  );
}

/**
 * Схема детального ответа черты (нужные листу поля). Постоянные модификаторы
 * лежат внутри механики: у черт без механики её нет вовсе, у черт с механикой
 * без постоянных эффектов — нет блока `modifiers`, и оба случая означают одно и
 * то же — лист черта не двигает.
 */
const featDetailSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  category: z.string().catch(''),
  description: descriptionNodesSchema,
  // Эффекты разбирает своя схема раздела — здесь они `unknown`. Ключ
  // необязателен: без эффектов справочник его не отдаёт вовсе, а `unknown`
  // в объекте Zod 4 обязателен — запись без эффектов не проходила бы разбор
  activeEffects: z.unknown().optional(),
  mechanics: z
    .object({
      modifiers: featModifiersSchema,
      // Варианты повышения характеристик: несколько записей — это выбор «или».
      abilityBonuses: z
        .array(
          z.object({
            abilities: z.array(z.string()).nullable().catch(null),
            bonus: z.coerce.number().nullable().catch(null),
            upto: z.coerce.number().nullable().catch(null),
            count: z.coerce.number().nullable().catch(null),
            // Ключ выбора, ответ на который и поднимается («Устойчивый»)
            fromChoiceKey: z.string().nullable().catch(null),
          }),
        )
        .nullable()
        .catch(null),
      // Владения приходят категориями справочника — лист хранит их записями
      // «вся группа», поэтому разбор ниже их переводит.
      proficiencies: mechanicsProficienciesSchema,
      spells: mechanicsSpellGrantSchema,
      spellList: mechanicsSpellListSchema,
      counters: mechanicsCountersSchema,
      choices: mechanicsChoicesSchema,
    })
    .nullable()
    .catch(null),
  grantedSpells: z.array(featGrantedSpellSchema).nullable().catch(null),
  // Таблица «Заклинания метки» с данными справочника: в механике списки лежат
  // одними ссылками, а листу нужен круг — без него заклинание некуда положить.
  spellListGroups: z.array(featSpellListGroupSchema).nullable().catch(null),
});

/** Ответ справочника с владениями записи, как его разбирает общая схема. */
type FeatProficienciesResponse = NonNullable<
  z.infer<typeof mechanicsProficienciesSchema>
>;

/**
 * Категории доспехов справочника к записям владения листа («вся лёгкая броня»).
 * Незнакомая категория отбрасывается: списки справочника и листа сошлись.
 *
 * @param categories категории доспехов из ответа.
 * @returns названия групп владения.
 */
function toArmorGroupNames(categories: string[]): string[] {
  return uniq(
    categories.flatMap((category) => {
      const key = ARMOR_GROUP_BY_API_CATEGORY[category];

      const group = ARMOR_PROFICIENCY_GROUPS.find(
        (candidate) => candidate.key === key,
      );

      return group ? [group.all] : [];
    }),
  );
}

/**
 * Категории оружия справочника к записям владения листа («всё простое оружие»).
 * Незнакомая категория отбрасывается по той же причине, что и у доспехов.
 *
 * @param categories категории оружия из ответа.
 * @returns названия групп владения.
 */
function toWeaponGroupNames(categories: string[]): string[] {
  return uniq(
    categories.flatMap((category) => {
      const key = WEAPON_GROUP_BY_API_CATEGORY[category];

      const group = WEAPON_PROFICIENCY_GROUPS.find(
        (candidate) => candidate.key === key,
      );

      return group ? [group.all] : [];
    }),
  );
}

/**
 * Строки владения оружием «по свойству» к видам оружия листа: оружие группы с
 * таким свойством, строки объединяются через «или». Строка с незнакомой
 * группой или свойством, для которого у листа нет списка оружия, пропускается.
 *
 * @param filters строки «группа + свойство» из ответа; null — битая строка.
 * @returns названия видов оружия.
 */
function toWeaponPropertyFilterNames(
  filters: Array<z.infer<typeof weaponPropertyFilterSchema>>,
): string[] {
  return uniq(
    filters.flatMap((propertyFilter) => {
      if (!propertyFilter) {
        return [];
      }

      const groupKey = WEAPON_GROUP_BY_API_GROUP[propertyFilter.group];
      const trait = WEAPON_TRAIT_BY_API_PROPERTY[propertyFilter.property];

      const group = WEAPON_PROFICIENCY_GROUPS.find(
        (candidate) => candidate.key === groupKey,
      );

      if (!group || !trait) {
        return [];
      }

      return group.items.filter((weapon) =>
        WEAPON_TRAIT_ITEMS[trait].includes(weapon),
      );
    }),
  );
}

/**
 * Перевод владений черты из справочника в записи листа: категории оружия и
 * доспехов становятся записями «вся группа» (одна на группу — обе половины
 * воинского оружия дают одну запись), инструменты — владениями со ссылкой на
 * предмет. Нераспознанные категории (огнестрельное — своей группы на листе нет)
 * отбрасываются.
 *
 * @param proficiencies владения из механики черты.
 * @returns владения в форме листа; null — черта ничего не выдаёт.
 */
function toGrantedProficiencies(
  proficiencies: FeatProficienciesResponse,
): GrantedProficiencies | null {
  const weapons = uniq([
    ...toWeaponGroupNames(proficiencies.weaponCategories ?? []),
    // Вид оружия поимённо ложится в тот же список владений: лист держит их
    // названиями, и группа с отдельным видом соседствуют там на равных.
    ...(proficiencies.weapons ?? []).flatMap((weapon) =>
      weapon.name ? [weapon.name] : [],
    ),
  ]);

  const armor = toArmorGroupNames(proficiencies.armorCategories ?? []);

  // Инструмент без названия показать нечем, а без ссылки — можно: у своих
  // инструментов её и не бывает.
  const tools = (proficiencies.tools ?? []).flatMap((tool) =>
    tool.name ? [{ name: tool.name, url: tool.url || null }] : [],
  );

  // Незнакомый навык отбрасывается: списки справочника и листа сошлись, значит
  // чужое значение — это опечатка в данных, а не навык, которого лист не знает.
  const skills = uniq(
    (proficiencies.skills ?? []).flatMap((skill) => {
      const name = SKILL_NAME_BY_API_KEY[skill];

      return name ? [name] : [];
    }),
  );

  // Незнакомый язык отбрасывается по той же причине, что и навык: списки
  // справочника и листа сошлись, значит чужое значение — опечатка в данных.
  const languages = uniq(
    (proficiencies.languages ?? []).flatMap((language) => {
      const name = LANGUAGE_NAME_BY_API_KEY[language];

      return name ? [name] : [];
    }),
  );

  // Незнакомый приём отбрасывается по той же причине, что навык и язык: приёмов
  // ровно восемь, и чужое значение — опечатка в данных.
  const masteryProperties = uniq(
    (proficiencies.masteryProperties ?? []).flatMap((mastery) => {
      const name = WEAPON_MASTERY_PROPERTY_LABELS[mastery];

      return name ? [name] : [];
    }),
  );

  // Незнакомая характеристика отбрасывается: спасбросков шесть, и чужое
  // значение — опечатка в данных.
  const savingThrows = uniq(
    (proficiencies.savingThrows ?? []).flatMap((ability) => {
      const key = parseApiAbilityKey(ability);

      return key ? [key] : [];
    }),
  );

  if (
    !weapons.length
    && !armor.length
    && !tools.length
    && !skills.length
    && !languages.length
    && !masteryProperties.length
    && !savingThrows.length
  ) {
    return null;
  }

  return {
    armor,
    weapons,
    tools,
    languages,
    skills,
    masteryProperties,
    savingThrows,
    // Компетентность без выбора черты не выдают: она приходит выбором игрока.
    expertiseSkills: [],
    weaponMasteries: [],
  };
}

/** Варианты повышения характеристик, как их разбирает схема детали. */
type FeatAbilityBonusesResponse = NonNullable<
  NonNullable<z.infer<typeof featDetailSchema>['mechanics']>['abilityBonuses']
>;

/**
 * Выбор черты, к ответу на который привязано повышение. Подходит только выбор,
 * чей ответ — характеристика; ключ, который ни на что не указывает, связи не
 * даёт, и повышение спрашивается как обычное.
 *
 * @param choiceKey ключ выбора из механики повышения.
 * @param choices выборы черты в форме листа.
 * @returns выбор-источник; undefined — повышение ни к чему не привязано.
 */
function findLinkedAbilityChoice(
  choiceKey: string | null,
  choices: ClassChoice[],
): ClassChoice | undefined {
  return choiceKey
    ? choices.find(
        (choice) =>
          (choice.kind === 'saving-throw'
            || choice.kind === 'spellcasting-ability')
          && choice.id.endsWith(`:${choiceKey}`),
      )
    : undefined;
}

/**
 * Варианты повышения характеристик черты. Вариант без характеристик или без
 * размера прибавки отбрасывается: поднимать по нему нечего. У привязанного
 * варианта своего списка может не быть — тогда это пул выбора-источника.
 *
 * @param bonuses варианты из механики черты.
 * @param choices выборы черты, на которые варианты могут ссылаться.
 * @returns варианты в форме листа.
 */
function toFeatAbilityBonuses(
  bonuses: FeatAbilityBonusesResponse,
  choices: ClassChoice[],
): FeatAbilityBonusOption[] {
  return bonuses.flatMap((bonus) => {
    const linkedChoice = findLinkedAbilityChoice(bonus.fromChoiceKey, choices);

    const listed = (bonus.abilities ?? []).flatMap((ability) => {
      const key = parseApiAbilityKey(ability);

      return key ? [key] : [];
    });

    const abilities =
      linkedChoice && !listed.length
        ? ABILITY_ORDER.filter((key) =>
            linkedChoice.listed.includes(ABILITY_LABELS[key]),
          )
        : listed;

    const amount = bonus.bonus ?? 0;

    if (!abilities.length || amount <= 0) {
      return [];
    }

    return [
      {
        abilities,
        bonus: amount,
        // Потолок по умолчанию — предел прибавок по правилам 2024: у записей
        // справочника он проставлен, но мог остаться пустым у заведённых вручную.
        upto: bonus.upto ?? ABILITY_IMPROVEMENT_SCORE_MAX,
        // Пул из одной характеристики выбора не требует, поэтому и количество
        // по умолчанию равно одному.
        count: Math.max(1, bonus.count ?? 1),
        ...(linkedChoice ? { linkedChoiceId: linkedChoice.id } : {}),
      },
    ];
  });
}

/**
 * Помечает выборы, ответ на которые ещё и поднимает характеристику: пикер
 * говорит об этом в пояснении, раз отдельного вопроса о повышении нет.
 *
 * @param choices выборы черты.
 * @param bonuses варианты повышения характеристик.
 * @returns выборы с пометкой о привязанном повышении.
 */
function withLinkedAbilityBonuses(
  choices: ClassChoice[],
  bonuses: FeatAbilityBonusOption[],
): ClassChoice[] {
  // При нескольких вариантах «или» повышение зависит ещё и от варианта, и
  // обещать его в пояснении рано
  const [bonus] = bonuses;

  if (!bonus?.linkedChoiceId || bonuses.length > 1) {
    return choices;
  }

  return choices.map((choice) =>
    choice.id === bonus.linkedChoiceId
      ? {
          ...choice,
          linkedAbilityBonus: { bonus: bonus.bonus, upto: bonus.upto },
        }
      : choice,
  );
}

/**
 * Выборы повышения характеристик: вариант спрашивает игрока, только если
 * поднять можно не весь пул («+1 к Силе или Ловкости»). Пул ровно по размеру
 * выбора применяется сам и вопросом не становится. Не спрашивается и повышение,
 * привязанное к другому выбору черты: характеристику назовёт ответ на него.
 *
 * Несколько вариантов — это «или», поэтому впереди встаёт ещё один выбор: каким
 * из них воспользоваться. Он же прячет чужие пикеры (см. `getVisibleFeatChoices`).
 *
 * @param bonuses варианты повышения характеристик.
 * @param featUrl url черты (идёт в устойчивый id выбора).
 * @returns выборы для пикеров листа.
 */
function toFeatAbilityChoices(
  bonuses: FeatAbilityBonusOption[],
  featUrl: string,
): ClassChoice[] {
  const featureId = getCharacterFeatureId('feat', featUrl);

  const asked = bonuses.flatMap<ClassChoice>((bonus, variantIndex) =>
    !bonus.linkedChoiceId && bonus.abilities.length > bonus.count
      ? [
          {
            id: `${featureId}:${ABILITY_CHOICE_ID_SEGMENT}-${variantIndex}`,
            kind: 'ability-score',
            label: getAbilityBonusLabel(bonus),
            count: bonus.count,
            listed: bonus.abilities.map((key) => ABILITY_LABELS[key]),
            abilityBonus: {
              variantIndex,
              bonus: bonus.bonus,
              upto: bonus.upto,
            },
          },
        ]
      : [],
  );

  if (bonuses.length < 2) {
    return asked;
  }

  return [
    {
      id: `${featureId}:${ABILITY_VARIANT_CHOICE_ID_SEGMENT}`,
      kind: 'ability-variant',
      label: SHEET_FEAT_MODAL_LABELS.abilityVariantLabel,
      count: 1,
      listed: bonuses.map((bonus) => getAbilityBonusLabel(bonus)),
    },
    ...asked,
  ];
}

/** Выборы черты, как их разбирает схема детали. */
type FeatChoicesResponse = NonNullable<
  NonNullable<z.infer<typeof featDetailSchema>['mechanics']>['choices']
>;

/**
 * Выборы записи справочника, которые лист умеет применить, — в виде своих
 * выборов листа.
 *
 * Это компетентность в навыке (пул резолвится по уже имеющимся владениям),
 * заклинательная характеристика (пул перечислен в самой механике), заклинание
 * либо заговор (пул собирается поиском по каталогу), тип урона, к которому
 * запись даёт защиту, владение спасброском и оружейный приём. Остальные виды
 * выбора лист не применяет, поэтому и не спрашивает — иначе игрок отвечал бы в
 * пустоту.
 *
 * Один разбор на всех, кто спрашивает: черту, предысторию, вид и умение класса.
 * Модель выбора у них общая (`MechanicChoice` в core-api), и вторая копия этого
 * разбора разошлась бы с первой при первой же правке словаря.
 *
 * @param choices выборы из механики записи.
 * @param ownerId идентификатор владельца даров — им начинается устойчивый id
 *   выбора, поэтому одноимённые ключи разных записей не схлопываются.
 * @returns выборы для пикеров листа.
 */
function toMechanicChoices(
  choices: FeatChoicesResponse,
  ownerId: string,
): ClassChoice[] {
  // Уровень открытия проставляется здесь, а не в каждой ветке разбора: он
  // одинаков для любого вида выбора, и повтор в двенадцати местах разошёлся бы
  // с собой при первой же правке
  return choices.flatMap<ClassChoice>((choice) =>
    toChoiceSteps(choice).flatMap((step) =>
      buildMechanicChoices(
        { ...choice, count: step.count, requiredLevel: step.level },
        ownerId,
      ).map((entry) => ({
        ...entry,
        requiredLevel: step.level,
        // Как и уровень, флаг одинаков для любого вида выбора: количество по
        // бонусу мастерства считает уже мастер, знающий персонажа
        ...(choice.countEqualsProficiencyBonus
          ? { countEqualsProficiencyBonus: true }
          : {}),
      })),
    ),
  );
}

/**
 * Что нужно знать о выборе, чтобы разложить его по ступеням: одинаково у выбора
 * в механике записи и у выбора из вариантов умения класса.
 */
interface ChoiceStepsSource {
  scaling?: Array<{ level: number; count: number }> | null;
  count?: number | null;
  requiredLevel?: number | null;
}

/**
 * Выбор по ступеням роста: на каждый уровень — свой вопрос и своя ПРИБАВКА.
 *
 * Ступень называет, сколько всего выбрано к её уровню, а спрашивать нужно
 * разницу с предыдущей: оружейных приёмов у воина три с первого уровня и четыре
 * с четвёртого, то есть на четвёртом игрок выбирает один новый, а не четыре
 * заново. Уровень уходит в идентификатор выбора, поэтому ответы разных уровней
 * не склеиваются.
 *
 * Без ступеней шаг один — сам выбор, как он и был до их появления.
 *
 * @param choice выбор из механики записи.
 * @returns шаги выбора: уровень и сколько на нём выбирают.
 */
function toChoiceSteps(
  choice: ChoiceStepsSource,
): Array<{ level: number | null; count: number | null }> {
  const steps = (choice.scaling ?? [])
    .filter((step) => step.level > 0 && step.count > 0)
    .sort((left, right) => left.level - right.level);

  if (!steps.length) {
    return [
      { level: choice.requiredLevel ?? null, count: choice.count ?? null },
    ];
  }

  const result: Array<{ level: number | null; count: number | null }> = [];

  let previous = 0;

  for (const step of steps) {
    const added = step.count - previous;

    previous = step.count;

    // Ступень, не добавившая ничего, вопросом не становится: у неё нечего
    // выбирать, а шаг мастера повышения уровня был бы пустым
    if (added > 0) {
      result.push({ level: step.level, count: added });
    }
  }

  return result;
}

/**
 * Разбор одного выбора механики в выбор листа.
 *
 * @param source выбор из механики записи.
 * @param ownerId идентификатор владельца даров.
 * @returns выборы листа; пусто — вид выбора лист не спрашивает.
 */
function buildMechanicChoices(
  source: FeatChoicesResponse[number],
  ownerId: string,
): ClassChoice[] {
  return [source].flatMap<ClassChoice>((choice) => {
    const requiredLevel = choice.requiredLevel ?? null;

    // Уровень идёт в идентификатор: у компетентности плута первого и шестого
    // уровня один ключ в механике, и общий id склеил бы два ответа в один
    const id = requiredLevel
      ? `${ownerId}:${choice.key}:${requiredLevel}`
      : `${ownerId}:${choice.key}`;

    const count = Math.max(1, choice.count ?? 1);
    const label = choice.label?.trim() ?? '';

    if (choice.type === 'SPELLCASTING_ABILITY') {
      // Пул — характеристики, перечисленные в механике («Интеллект, Мудрость
      // или Харизма» у «Посвящённого в магию»). Не перечислены — выбирать можно
      // любую: запрета в правилах нет, а пустой список сделал бы шаг непроходимым.
      const listed = (choice.options ?? []).flatMap((option) => {
        const key = parseApiAbilityKey(option.value);

        return key ? [ABILITY_LABELS[key]] : [];
      });

      return [
        {
          id,
          kind: 'spellcasting-ability',
          label:
            label || SHEET_FEAT_CHOICE_LABELS['spellcasting-ability'] || '',
          count,
          listed: listed.length
            ? listed
            : ABILITY_ORDER.map((key) => ABILITY_LABELS[key]),
        },
      ];
    }

    if (choice.type === 'SPELL' || choice.type === 'CANTRIP') {
      // Запись может перечислить пул сама («выберите одно из этих трёх»):
      // тогда заклинания лежат набором значений выбора — url и снимок названия
      const listedSpells = (choice.options ?? []).flatMap((option) =>
        option.value
          ? [{ url: option.value, name: option.name ?? option.value }]
          : [],
      );

      const alwaysPrepared = choice.alwaysPrepared === true;
      const rechooseOnLevelUp = choice.rechooseOnLevelUp === true;

      if (listedSpells.length) {
        return [
          {
            id,
            kind: 'spell',
            label: label || SHEET_FEAT_CHOICE_LABELS.spell || '',
            count,
            listed: [],
            listedSpells,
            alwaysPrepared,
            rechooseOnLevelUp,
          },
        ];
      }

      return [
        {
          id,
          kind: 'spell',
          label: label || SHEET_FEAT_CHOICE_LABELS.spell || '',
          count,
          alwaysPrepared,
          rechooseOnLevelUp,
          // Пул приходит поиском по каталогу, а не списком из справочника.
          listed: [],
          spellFilter: {
            // Заговор — это заклинание нулевого круга. У выбора с устаревшим
            // типом CANTRIP круга в фильтре может не быть вовсе, и тогда его
            // задаёт сам тип.
            level:
              choice.spellFilter?.level
              ?? (choice.type === 'CANTRIP' ? CANTRIP_SPELL_LEVEL : null),
            // Числовой потолок рядом с кругом по ячейкам означал бы второй
            // ответ на тот же вопрос, поэтому при отметке он не читается
            maxLevel: choice.spellFilter?.maxLevelFromSlots
              ? null
              : (choice.spellFilter?.maxLevel ?? null),
            maxLevelFromSlots: choice.spellFilter?.maxLevelFromSlots === true,
            classes: (choice.spellFilter?.classes ?? []).filter(
              (characterClass) => !!characterClass.url,
            ),
            classesFromChoiceKey:
              choice.spellFilter?.classesFromChoiceKey ?? '',
          },
        },
      ];
    }

    if (choice.type === 'SPELL_LIST') {
      // Пул — классы, перечисленные в самом выборе: по ответу сужается пул
      // заклинаний того выбора, который на него ссылается. Подпись берётся из
      // снимка названия, а без него остаётся ссылка — иначе выбор был бы пуст.
      const options = (choice.options ?? []).flatMap((option) =>
        option.value
          ? [{ value: option.value, name: option.name || option.value }]
          : [],
      );

      return [
        {
          id,
          kind: 'spell-list',
          label: label || SHEET_FEAT_CHOICE_LABELS['spell-list'] || '',
          // Список всегда один: ответ на него сужает пул заклинаний до одного
          // класса, а два ответа дали бы объединение списков, которого в
          // правилах нет — и `getChoiceSpellClassUrls` читает только первый.
          // Поэтому количество из механики здесь не в счёт
          count: 1,
          listed: options.map((option) => option.name),
          optionValues: Object.fromEntries(
            options.map((option) => [option.name, option.value]),
          ),
        },
      ];
    }

    if (choice.type === 'OPTION') {
      // Пул своего справочника не имеет: варианты перечисляет сама запись —
      // благословение великана у голиафа, божественный порядок у жреца. Подпись
      // берётся из снимка названия, а без него остаётся значение: пустой пул
      // сделал бы шаг непроходимым.
      const options = (choice.options ?? []).flatMap((option) =>
        option.value
          ? [{ value: option.value, name: option.name || option.value }]
          : [],
      );

      return [
        {
          id,
          kind: 'option',
          label: label || SHEET_FEAT_CHOICE_LABELS.option || '',
          count,
          listed: options.map((option) => option.name),
          optionValues: Object.fromEntries(
            options.map((option) => [option.name, option.value]),
          ),
        },
      ];
    }

    if (choice.type === 'DAMAGE_TYPE') {
      // Пул — типы урона, перечисленные в механике («дробящий или рубящий» у
      // «Закалённой кожи»). Не перечислены — выбирать можно любой: так у «Дара
      // устойчивости к энергиям», и пустой список сделал бы шаг непроходимым.
      const listed = (choice.options ?? []).flatMap((option) => {
        const name = DAMAGE_TYPE_LABELS[option.value];

        return name ? [name] : [];
      });

      return [
        {
          id,
          kind: 'damage-type',
          label: label || SHEET_FEAT_CHOICE_LABELS['damage-type'] || '',
          count,
          listed: listed.length ? listed : DAMAGE_TYPE_NAMES,
        },
      ];
    }

    if (choice.type === 'TOOL') {
      return [
        {
          id,
          kind: 'tool',
          label,
          count,
          // Пул инструментов приходит каталогом сайта: в механике перечислены
          // только те случаи, где выбор сужен до нескольких предметов.
          listed: (choice.options ?? []).flatMap((option) =>
            option.name ? [option.name] : [],
          ),
          excludeOwned: choice.onlyIfNotProficient ?? false,
        },
      ];
    }

    if (choice.type === 'LANGUAGE') {
      return [
        {
          id,
          kind: 'language',
          label,
          count,
          // Языки перечисляются кодами словаря; пусто — выбор из всех языков.
          listed: (choice.options ?? []).flatMap((option) => {
            const name = LANGUAGE_NAME_BY_API_KEY[option.value];

            return name ? [name] : [];
          }),
          excludeOwned: choice.onlyIfNotProficient ?? false,
        },
      ];
    }

    if (choice.type === 'SAVING_THROW') {
      // Пул — характеристики, перечисленные в механике; не перечислены —
      // выбирать можно любую. Обе черты («Устойчивый», «Здоровяк») просят ту,
      // спасброском которой персонаж не владеет, — этим пул и сужается.
      const listed = (choice.options ?? []).flatMap((option) => {
        const key = parseApiAbilityKey(option.value);

        return key ? [ABILITY_LABELS[key]] : [];
      });

      return [
        {
          id,
          kind: 'saving-throw',
          label: label || SHEET_FEAT_CHOICE_LABELS['saving-throw'] || '',
          count,
          listed: listed.length
            ? listed
            : ABILITY_ORDER.map((key) => ABILITY_LABELS[key]),
          excludeOwned: choice.onlyIfNotProficient ?? false,
        },
      ];
    }

    if (choice.type === 'WEAPON_MASTERY') {
      // Пул — виды оружия каталога: их собирает пикер листа по владениям
      // персонажа, потому что приём даётся только тому оружию, которым он
      // владеет. В механике перечислены лишь сужения до конкретных видов.
      return [
        {
          id,
          kind: 'weapon-mastery',
          label: label || SHEET_FEAT_CHOICE_LABELS['weapon-mastery'] || '',
          count,
          listed: (choice.options ?? []).flatMap((option) =>
            option.name ? [option.name] : [],
          ),
          onlyOwnedWeapons: choice.onlyIfProficient ?? false,
        },
      ];
    }

    if (choice.type === 'MASTERY_PROPERTY') {
      // Пул — сами приёмы, а не оружие: «Тактический мастер» подменяет приём
      // своего оружия, и оружие тут ни при чём. Не перечислены — выбирать
      // можно любой из восьми, иначе шаг стал бы непроходимым.
      const listed = (choice.options ?? []).flatMap((option) => {
        const name = WEAPON_MASTERY_PROPERTY_LABELS[option.value];

        return name ? [name] : [];
      });

      return [
        {
          id,
          kind: 'mastery-property',
          label: label || SHEET_FEAT_CHOICE_LABELS['mastery-property'] || '',
          count,
          listed: listed.length ? listed : WEAPON_MASTERY_PROPERTY_NAMES,
        },
      ];
    }

    if (choice.type === 'FEAT') {
      // Пул — каталог черт: категории и перечисленные url только сужают его,
      // а сами черты пикер берёт из `/feats/select`
      return [
        {
          id,
          kind: 'feat',
          label: label || SHEET_FEAT_CHOICE_LABELS.feat || '',
          count,
          listed: (choice.options ?? []).flatMap((option) =>
            option.value ? [option.value] : [],
          ),
          featCategories: choice.featCategories ?? [],
        },
      ];
    }

    if (choice.type !== 'SKILL') {
      return [];
    }

    // Пул навыков перечисляется кодами словаря; пусто — выбор из всех.
    const listedSkills = (choice.options ?? []).flatMap((option) => {
      const name = SKILL_NAME_BY_API_KEY[option.value];

      return name ? [name] : [];
    });

    if (choice.grants === 'EXPERTISE') {
      return [
        {
          id,
          kind: 'skill-expertise',
          label,
          count,
          // Перечень сужает пул: «Учёный» волшебника — компетентность только в
          // знаниевых навыках, которыми персонаж владеет.
          listed: listedSkills,
          // Явно снятое «только то, чем уже владеет» — владение и
          // компетентность разом («Благословение знаний»). У записей без
          // отметки пул по-прежнему из владений листа.
          grantsProficiency: choice.onlyIfProficient === false,
        },
      ];
    }

    return [
      {
        id,
        kind: 'skill-proficiency',
        label,
        count,
        listed: listedSkills,
        excludeOwned: choice.onlyIfNotProficient ?? false,
        // «Наблюдательный»: навык, которым персонаж уже владеет, даёт
        // компетентность вместо второго владения.
        expertiseIfProficient: choice.expertiseIfProficient ?? false,
      },
    ];
  });
}

/**
 * Выбор класса для черт, у которых его в записи нет.
 *
 * Выбор заклинания перечисляет несколько классов — «Посвящённый в магию» назвал
 * жреца, друида и волшебника, — но по правилам список ОДИН, а не объединение
 * трёх. Записи, сделанные до того, как форма стала заводить вопрос про класс
 * сама, такого выбора не содержат, и пул у них собирался из всех классов сразу.
 * Лист спрашивает класс и по ним.
 *
 * @param choices выборы записи.
 * @param ownerId идентификатор владельца даров (идёт в устойчивый id выбора).
 * @returns выборы вместе с вопросом про класс; без нескольких классов — как есть.
 */
function withSpellClassChoice(
  choices: ClassChoice[],
  ownerId: string,
): ClassChoice[] {
  // Вопрос уже есть — второй не нужен: на него и ссылаются выборы заклинаний.
  if (choices.some((choice) => choice.kind === 'spell-list')) {
    return choices;
  }

  const unlinked = choices.filter(
    (choice) =>
      choice.kind === 'spell'
      && !choice.spellFilter?.classesFromChoiceKey
      && (choice.spellFilter?.classes.length ?? 0) > 1,
  );

  const [first] = unlinked;

  if (!first?.spellFilter) {
    return choices;
  }

  const options = first.spellFilter.classes.map((characterClass) => ({
    // Снимка названия у ссылки может не быть — тогда подписью служит она сама;
    // название подставит `withSpellListClassNames` по каталогу классов.
    name: characterClass.name || characterClass.url,
    value: characterClass.url,
  }));

  const classChoice: ClassChoice = {
    id: `${ownerId}:${FEAT_SPELL_CLASS_CHOICE_KEY}`,
    kind: 'spell-list',
    label: SHEET_FEAT_CHOICE_LABELS['spell-list'] ?? '',
    count: 1,
    listed: options.map((option) => option.name),
    optionValues: Object.fromEntries(
      options.map((option) => [option.name, option.value]),
    ),
  };

  const linked = new Set(unlinked.map((choice) => choice.id));

  return [
    classChoice,
    ...choices.map((choice) =>
      linked.has(choice.id) && choice.spellFilter
        ? {
            ...choice,
            spellFilter: {
              ...choice.spellFilter,
              classesFromChoiceKey: FEAT_SPELL_CLASS_CHOICE_KEY,
            },
          }
        : choice,
    ),
  ];
}

/**
 * Заклинания списков черты записями листа.
 *
 * Это не выдача: заклинание списка персонаж знает наравне с классовыми, но
 * готовит его сам — поэтому запись приходит неподготовленной, каким бы ни был
 * `alwaysPrepared` у выданных заклинаний той же черты.
 *
 * Уровень доступа списка едет на каждой записи: отбор идёт при показе
 * (см. `getAvailableInnateSpells`), и книга пополняется сама, когда персонаж
 * дорастёт до следующего списка.
 *
 * @param groups списки заклинаний из детали черты.
 * @returns заклинания открытых списков; пусто — черта списков не даёт.
 */
function toSpellListSnapshot(
  groups: Array<z.infer<typeof featSpellListGroupSchema>>,
  requiresSpellcasting: boolean,
): CharacterFeatureSpellList | null {
  // Расширение — доступность, а не знание: количество из прежней настройки
  // «сколько берут» не читается, весь список просто становится доступен
  const spells = groups.flatMap((group) =>
    group.spells.map((spell) => ({
      ...toCharacterSpell(spell),
      prepared: false,
      requiredLevel: group.requiredLevel ?? undefined,
    })),
  );

  return spells.length ? { requiresSpellcasting, spells } : null;
}

/**
 * Валидация детального ответа `GET /api/v2/feats/{url}`.
 *
 * @param input сырой детальный ответ черты.
 * @returns деталь черты или null при неожиданном ответе.
 */
export function parseFeatDetail(input: unknown): FeatSummary | null {
  const result = featDetailSchema.safeParse(input);

  if (!result.success) {
    return null;
  }

  const proficiencies = result.data.mechanics?.proficiencies;
  const granted = result.data.grantedSpells ?? [];

  // Черта либо держит заклинание подготовленным («вы всегда можете накладывать
  // его»), либо оставляет подготовку игроку: тогда квадрат подготовки гаснет, и
  // игрок ставит пометку сам, как у врождённого заклинания вида.
  const prepared = result.data.mechanics?.spells?.alwaysPrepared ?? false;

  // Характеристика заклинаний черты, заданная жёстко. Выбор из нескольких
  // приезжает отдельным выбором и проставляется уже по ответу игрока
  // (см. `getFeatSpellcastingAbility`).
  const spellcastingAbility = parseApiAbilityKey(
    result.data.mechanics?.spells?.spellcastingAbility ?? '',
  );

  const choices = result.data.mechanics?.choices;

  // Владелец даров: с него начинается id каждого выбора, чтобы одноимённые
  // ключи разных записей не схлопнулись в один вопрос
  const featOwnerId = getCharacterFeatureId('feat', result.data.url);

  const ownChoices = withSpellClassChoice(
    choices ? toMechanicChoices(choices, featOwnerId) : [],
    featOwnerId,
  );

  // Характеристика на выбор у группы выдачи спрашивается вместе с выборами
  // записи и проставляется её заклинаниям по ответу
  const grantedAbility = toGrantedSpellAbilityChoices(
    granted,
    featOwnerId,
    ownChoices,
  );

  const spellList = toSpellListSnapshot(
    result.data.spellListGroups ?? [],
    result.data.mechanics?.spellList?.requiresSpellcasting ?? false,
  );

  const abilityBonuses = toFeatAbilityBonuses(
    result.data.mechanics?.abilityBonuses ?? [],
    ownChoices,
  );

  return {
    url: result.data.url,
    name: result.data.name.rus,
    category: result.data.category,
    description: result.data.description,
    modifiers: result.data.mechanics?.modifiers ?? null,
    activeEffects: normalizeLoadedActiveEffects(result.data.activeEffects),
    proficiencies: proficiencies ? toGrantedProficiencies(proficiencies) : null,
    // Уровень доступа едет вместе с записью: заклинание с ним попадёт на лист
    // только когда персонаж дорастёт (см. `getAvailableInnateSpells`)
    spells: granted.length
      ? granted.map((entry) => toGrantedCharacterSpell(entry, prepared))
      : null,
    spellList,
    spellcastingAbility,
    // Повышение характеристик спрашивается первым: остальные выборы черты идут
    // после того, как игрок решил, что она поднимает.
    choices: [
      ...toFeatAbilityChoices(abilityBonuses, result.data.url),
      ...withLinkedAbilityBonuses(ownChoices, abilityBonuses),
      ...grantedAbility.choices,
    ],
    grantedSpellAbilityChoices: grantedAbility.links.length
      ? grantedAbility.links
      : undefined,
    abilityBonuses,
    counters: toMechanicCounters(result.data.mechanics?.counters ?? []),
  };
}

/** Ресурсы записи справочника, как их отдаёт механика. */
type FeatCountersResponse = NonNullable<
  z.infer<typeof mechanicsCountersSchema>
>;

/**
 * Ресурсы из механики записи: запись без ключа или без названия пропускается —
 * по ключу лист хранит потраченное, а без названия ресурс нечем подписать.
 *
 * Вид отдыха приводится к виду листа; неизвестное значение читается как
 * продолжительный отдых — так восстанавливается большинство ресурсов.
 *
 * Один разбор на черту и на умение класса: блок в core-api у них общий.
 *
 * @param counters ресурсы из механики записи.
 * @returns ресурсы в виде листа.
 */
function toMechanicCounters(counters: FeatCountersResponse): FeatCounter[] {
  return counters.flatMap<FeatCounter>((counter) => {
    if (!counter.key || !counter.name) {
      return [];
    }

    return [
      {
        key: counter.key,
        name: counter.name,
        shortName: counter.shortName ?? '',
        max: counter.max ?? '',
        // Ступени приходят как есть: порядок задаёт справочник, а выбор нужной
        // делает лист по уровню персонажа
        scaling: counter.scaling ?? [],
        // Отрицательная граница ничего не описывает: ресурса меньше чем на ноль
        // зарядов не бывает
        min: Math.max(0, counter.min ?? 0),
        recovery: toCounterRecovery(counter.recovery),
        ...toResourceRecoveryRules(counter.shortRest, counter.longRest),
        ...(counter.startsEmpty ? { startsEmpty: true } : {}),
      },
    ];
  });
}

/** Правило отдыха из механики справочника. */
type CounterRestRuleResponse = z.infer<typeof mechanicsCounterRestRuleSchema>;

/**
 * Раздельные правила отдыха из механики справочника в вид листа. Есть хоть
 * одно — недостающее читается как «ничего»: так же их разбирают core-api и
 * редактор. Нет ни одного — пусто, и лист читает откат одним словом.
 *
 * @param shortRest правило короткого отдыха из ответа.
 * @param longRest правило продолжительного отдыха из ответа.
 * @returns правила листа либо пустой объект.
 */
function toResourceRecoveryRules(
  shortRest: CounterRestRuleResponse,
  longRest: CounterRestRuleResponse,
): Pick<FeatCounter, 'shortRest' | 'longRest'> {
  if (!shortRest && !longRest) {
    return {};
  }

  return {
    shortRest: toResourceRecoveryRule(shortRest),
    longRest: toResourceRecoveryRule(longRest),
  };
}

/**
 * Одно правило отдыха из механики справочника в вид листа.
 *
 * @param rule правило из ответа; нет — отдых ничего не возвращает.
 * @returns правило листа.
 */
function toResourceRecoveryRule(
  rule: CounterRestRuleResponse,
): ResourceRecoveryRule {
  return {
    mode: rule ? API_COUNTER_REST_MODES[rule.mode] : 'none',
    amount: Math.max(
      RESOURCE_RECOVERY_AMOUNT_MIN,
      rule?.amount ?? RESOURCE_RECOVERY_AMOUNT_MIN,
    ),
  };
}

/**
 * Вид отката ресурса из механики справочника в вид листа.
 *
 * Неизвестное значение читается как продолжительный отдых — так
 * восстанавливается большинство ресурсов.
 *
 * @param recovery откат из ответа справочника.
 * @returns вид отката ресурса на листе.
 */
function toCounterRecovery(recovery: string | null): CounterRecovery {
  if (recovery === API_SHORT_REST_RECOVERY) {
    return 'short-rest';
  }

  return recovery === API_SHORT_REST_ONE_RECOVERY
    ? 'short-rest-one'
    : 'long-rest';
}

/**
 * Схема ссылки на предмет из поиска. Валидируем только используемые поля.
 */
const itemLinkSchema = z.object({
  url: z.string(),
  name: z.object({
    rus: z.string().catch(''),
    eng: z.string().catch(''),
  }),
  cost: z.string().catch(''),
  source: z
    .object({
      name: z.object({ label: z.string().catch('') }).catch({ label: '' }),
    })
    .catch({ name: { label: '' } }),
});

/** Ответ поиска предметов: плоский массив или конверт `{ value }`. */
const itemSearchResponseSchema = z
  .union([
    z.array(itemLinkSchema),
    z.object({ value: z.array(itemLinkSchema) }),
  ])
  .catch([]);

/**
 * Валидация ответа `GET /api/v2/items/search` и приведение к списку каталога.
 * Битый ответ даёт пустой список, а не исключение.
 *
 * @param input сырой ответ поиска предметов.
 * @returns предметы каталога для модалки добавления.
 */
export function parseItemCatalog(input: unknown): ItemCatalogItem[] {
  const parsed = itemSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((catalogItem) => ({
    url: catalogItem.url,
    name: catalogItem.name.rus,
    nameEng: catalogItem.name.eng,
    cost: catalogItem.cost,
    sourceLabel: catalogItem.source.name.label,
  }));
}

/**
 * Схема ссылки на магический предмет из поиска. Валидируем только используемые
 * поля.
 */
const magicItemLinkSchema = z.object({
  url: z.string(),
  name: z.object({
    rus: z.string().catch(''),
    eng: z.string().catch(''),
  }),
  category: z.string().catch(''),
  rarity: z.string().catch(''),
  source: z
    .object({
      name: z.object({ label: z.string().catch('') }).catch({ label: '' }),
    })
    .catch({ name: { label: '' } }),
});

/** Ответ поиска магических предметов: плоский массив или конверт `{ value }`. */
const magicItemSearchResponseSchema = z
  .union([
    z.array(magicItemLinkSchema),
    z.object({ value: z.array(magicItemLinkSchema) }),
  ])
  .catch([]);

/**
 * Валидация ответа `GET /api/v2/magic-items/search` и приведение к списку
 * каталога. Битый ответ даёт пустой список, а не исключение.
 *
 * @param input сырой ответ поиска магических предметов.
 * @returns магические предметы каталога для модалки добавления.
 */
export function parseMagicItemCatalog(input: unknown): MagicItemCatalogItem[] {
  const parsed = magicItemSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((catalogItem) => ({
    url: catalogItem.url,
    name: catalogItem.name.rus,
    nameEng: catalogItem.name.eng,
    category: catalogItem.category,
    rarity: catalogItem.rarity,
    sourceLabel: catalogItem.source.name.label,
  }));
}

/**
 * Схема «сырого» ответа магического предмета: редкость приходит значением
 * справочника, связанные немагические предметы — списком слагов. Форма — как у
 * формы редактора магических предметов (`MagicItemCreate`).
 */
const magicItemRawSchema = z
  .object({
    rarity: z
      .object({
        type: z
          .enum([
            'COMMON',
            'UNCOMMON',
            'RARE',
            'VERY_RARE',
            'LEGENDARY',
            'ARTIFACT',
            'VARIES',
            'UNKNOWN',
          ])
          .catch('UNKNOWN'),
      })
      .nullable()
      .catch(null),
    items: z.array(z.string()).catch([]),
    // Записи, сохранённые до появления полей бонусов, приходят без блока.
    bonuses: z
      .object({
        attack: z.coerce.number().catch(MAGIC_ITEM_BONUS_NONE),
        damage: z.coerce.number().catch(MAGIC_ITEM_BONUS_NONE),
        armorClass: z.coerce.number().catch(MAGIC_ITEM_BONUS_NONE),
      })
      .nullable()
      .catch(null),
    attunement: z
      .object({ requires: z.boolean().catch(false) })
      .nullable()
      .catch(null),
    // Старое плоское поле зарядов раздела: у большинства записей заполнено
    // только оно, поэтому оно и остаётся запасным источником максимума.
    charges: z.coerce.number().nullable().catch(null),
    // Дополнительный урон магии; части урона разбирает общая схема редактора.
    damageParts: z.unknown().optional(),
    // Механика влияния на лист; записи до её появления приходят без блока.
    mechanics: z
      .object({
        activation: z.string().nullable().catch(null),
        passive: z.string().nullable().catch(null),
        resource: z
          .object({
            maxCharges: z.coerce.number().nullable().catch(null),
            recharge: z.string().nullable().catch(null),
            rechargeEvent: z
              .enum(['DAWN', 'SHORT_REST', 'LONG_REST'])
              .nullable()
              .catch(null),
            cost: z.coerce.number().nullable().catch(null),
          })
          .nullable()
          .catch(null),
        // Активные эффекты разбирает своя схема раздела — здесь они `unknown`;
        // без эффектов ключа в ответе нет
        activeEffects: z.unknown().optional(),
      })
      .nullable()
      .catch(null),
  })
  .catch({
    rarity: null,
    items: [],
    bonuses: null,
    attunement: null,
    charges: null,
    damageParts: undefined,
    mechanics: null,
  });

/**
 * Условие применения раздела → случай листа. Носить при себе достаточно
 * («CARRIED»), включаемым предметам нужен переключатель, всему остальному —
 * надеть: так лист вёл себя и до появления условия.
 */
const MAGIC_ITEM_BONUS_ACTIVATION: Record<string, InventoryBonusActivation> = {
  CARRIED: 'carried',
  CONSUMED: 'manual',
  MANUAL: 'manual',
};

/**
 * Дополнительный урон магии из её частей. Берём первую часть с разбираемой
 * формулой: `InventoryExtraDamage` листа — один бросок своего типа, и вторая
 * такая же строка ему негде показать.
 *
 * @param raw части урона из «сырого» ответа.
 * @returns дополнительный урон; null — частей нет или формула сложнее костей.
 */
function toMagicItemExtraDamage(raw: unknown): InventoryExtraDamage | null {
  for (const part of parseLoadedDamageFormulaParts(raw)) {
    const dice = parseDamageFormulaDice(part.formula);

    if (dice && dice.diceCount > 0) {
      return {
        diceCount: dice.diceCount,
        diceFaces: dice.diceFaces,
        type: dice.type,
      };
    }
  }

  return null;
}

/**
 * Правило восстановления зарядов предмета.
 *
 * @param resource блок зарядов из «сырого» ответа.
 * @param maxCharges максимум зарядов; 0 — зарядов нет.
 * @returns правило восстановления; null — зарядов нет.
 */
function toMagicItemChargesRecovery(
  resource: {
    recharge: string | null;
    rechargeEvent: InventoryChargesEvent | null;
    cost: number | null;
  } | null,
  maxCharges: number,
): InventoryChargesRecovery | null {
  if (maxCharges <= 0) {
    return null;
  }

  return {
    event: resource?.rechargeEvent ?? null,
    formula: resource?.recharge?.trim() ?? '',
    cost: Math.max(0, Math.trunc(resource?.cost ?? 0)),
  };
}

/**
 * Валидация «сырого» ответа `GET /api/v2/magic-items/{url}/raw`.
 *
 * @param input сырой ответ магического предмета.
 * @returns редкость, связанные немагические предметы и состояние для листа.
 */
export function parseMagicItemRaw(input: unknown): MagicItemRawDetail {
  const parsed = magicItemRawSchema.parse(input);

  // Максимум зарядов мастерская задаёт в механике, но заполнена она пока не
  // везде — у остальных записей заряды лежат в старом плоском поле раздела.
  const maxCharges =
    parsed.mechanics?.resource?.maxCharges ?? parsed.charges ?? 0;

  const normalizedCharges = Math.max(0, Math.trunc(maxCharges));

  return {
    rarity: parsed.rarity?.type ?? 'UNKNOWN',
    baseItemUrls: parsed.items,
    bonuses: parsed.bonuses ?? EMPTY_MAGIC_ITEM_BONUSES,
    requiresAttunement: parsed.attunement?.requires ?? false,
    maxCharges: normalizedCharges,
    activeEffects: normalizeLoadedActiveEffects(
      parsed.mechanics?.activeEffects,
    ),
    bonusActivation:
      MAGIC_ITEM_BONUS_ACTIVATION[parsed.mechanics?.activation ?? '']
      ?? 'equipped',
    passive: parsed.mechanics?.passive?.trim() ?? '',
    chargesRecovery: toMagicItemChargesRecovery(
      parsed.mechanics?.resource ?? null,
      normalizedCharges,
    ),
    extraDamage: toMagicItemExtraDamage(parsed.damageParts),
  };
}

/** Схема детального ответа предмета (нужные листу поля). */
const itemDetailSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  category: z.enum(['WEAPON', 'ARMOR', 'ITEM']).catch('ITEM'),
  types: z.string().catch(''),
  cost: z.string().catch(''),
  weight: z.string().catch(''),
  // Эффекты разбирает своя схема раздела — здесь они `unknown`. Ключ
  // необязателен: без эффектов справочник его не отдаёт вовсе, а `unknown`
  // в объекте Zod 4 обязателен — запись без эффектов не проходила бы разбор
  activeEffects: z.unknown().optional(),
  // Счётчик и содержимое набора: у большинства предметов ключей нет вовсе
  uses: z.coerce.number().int().min(0).nullable().optional().catch(null),
  contents: z
    .array(
      z.object({
        url: z.string().nullable().optional().catch(null),
        name: z.string().nullable().optional().catch(null),
        quantity: z.coerce.number().int().nullable().optional().catch(null),
        description: z.string().nullable().optional().catch(null),
      }),
    )
    .optional()
    .catch([]),
});

/**
 * Валидация детального ответа `GET /api/v2/items/{url}`.
 *
 * @param input сырой детальный ответ предмета.
 * @returns деталь предмета или null при неожиданном ответе.
 */
export function parseItemDetail(input: unknown): ItemSummary | null {
  const result = itemDetailSchema.safeParse(input);

  if (!result.success) {
    return null;
  }

  return {
    url: result.data.url,
    name: result.data.name.rus,
    category: result.data.category,
    typesLabel: result.data.types,
    cost: result.data.cost,
    weight: parseItemWeight(result.data.weight),
    // Публичная деталь структуру доспеха/оружия не отдаёт — её докладывает /raw.
    armor: null,
    weapon: null,
    activeEffects: normalizeLoadedActiveEffects(result.data.activeEffects),
    uses: result.data.uses ?? 0,
    contents: (result.data.contents ?? []).flatMap((entry) => {
      const name = entry.name?.trim() ?? '';

      // Позиции без ссылки и названия класть в инвентарь нечего
      return entry.url || name
        ? [
            {
              url: entry.url || null,
              name,
              quantity: Math.max(1, entry.quantity ?? 1),
              description: entry.description?.trim() ?? '',
            },
          ]
        : [];
    }),
  };
}

/** Правило Ловкости в «сыром» ответе доспеха. */
type ArmorRawDexterityMod = 'PLUS' | 'PLUS_MAX_2' | 'NONE';

/** Правила Ловкости из «сырого» ответа доспеха к внутреннему представлению. */
const ARMOR_DEXTERITY_MOD_MAP: Record<ArmorRawDexterityMod, ArmorDexterityMod> =
  {
    PLUS: 'full',
    PLUS_MAX_2: 'capped',
    NONE: 'none',
  };

/**
 * Схема «сырого» ответа предмета `GET /api/v2/items/{url}/raw` в части доспеха.
 * Форма — как у формы редактора предметов (`ArmorCreate`): объект `armor` с
 * числовым КД, правилом Ловкости и пометкой помехи Скрытности; у не-доспехов
 * приходит null.
 */
const itemRawArmorSchema = z
  .object({
    armor: z
      .object({
        category: z.string().catch(''),
        armorClass: z.coerce.number().catch(0),
        mod: z.enum(['PLUS', 'PLUS_MAX_2', 'NONE']).catch('PLUS'),
        stealth: z.boolean().catch(false),
      })
      .nullable()
      .catch(null),
  })
  .catch({ armor: null });

/**
 * Признак щита: доспех, который складывается с бронёй, а не заменяет её.
 * Определяется по категории доспеха или по названию/типам предмета — устойчиво
 * к формату enum категории на бэке.
 *
 * @param category категория доспеха из «сырого» ответа.
 * @param item деталь предмета (имя и подпись типов).
 * @returns это щит.
 */
function isShieldArmor(category: string, item: ItemSummary): boolean {
  return /щит|shield/i.test(`${category} ${item.name} ${item.typesLabel}`);
}

/**
 * Разбор параметров доспеха из «сырого» ответа предмета для подсчёта КД.
 *
 * @param input сырой ответ `GET /api/v2/items/{url}/raw`.
 * @param item уже разобранная деталь предмета (имя, типы — для признака щита).
 * @returns параметры доспеха или null (не доспех либо нет данных).
 */
export function parseItemArmor(
  input: unknown,
  item: ItemSummary,
): InventoryArmor | null {
  const { armor } = itemRawArmorSchema.parse(input);

  if (!armor) {
    return null;
  }

  return {
    baseArmorClass: armor.armorClass,
    dexterityMod: ARMOR_DEXTERITY_MOD_MAP[armor.mod],
    shield: isShieldArmor(armor.category, item),
    stealthDisadvantage: armor.stealth,
  };
}

/**
 * Схема урона оружия в «сыром» ответе (форма `Damage` редактора): бросок костей
 * и тип урона. Незаполненные поля редактор отдаёт как null.
 */
const itemRawWeaponDamageSchema = z
  .object({
    roll: z
      .object({
        diceCount: z.coerce.number().nullable().catch(null),
        dice: z.string().nullable().catch(null),
        bonus: z.coerce.number().nullable().catch(null),
      })
      .nullable()
      .catch(null),
    type: z.string().nullable().catch(null),
  })
  .nullable()
  .catch(null);

/**
 * Схема броска урона свойства «Универсальное» в «сыром» ответе: тот же бросок
 * костей, но без типа урона — он у оружия один на оба хвата.
 */
const itemRawWeaponVersatileSchema = z
  .object({
    diceCount: z.coerce.number().nullable().catch(null),
    dice: z.string().nullable().catch(null),
    bonus: z.coerce.number().nullable().catch(null),
  })
  .nullable()
  .catch(null);

/**
 * Схема части урона оружия: формулы вокабуляра VTTG, которыми справочник
 * описывает урон после перехода на части.
 */
const itemRawDamagePartSchema = z.object({
  formula: z.string().catch(''),
  versatileFormula: z.string().nullable().catch(null),
});

/**
 * Схема «сырого» ответа предмета в части оружия (форма `WeaponCreate` редактора):
 * категория (простое/воинское, рукопашное/дальнобойное), свойства, боеприпас и
 * урон — частями-формулами и прежней связкой «кости + тип».
 */
const itemRawWeaponSchema = z
  .object({
    weapon: z
      .object({
        category: z.string().catch(''),
        properties: z.array(z.string()).catch([]),
        ammo: z.string().nullable().catch(null),
        damageParts: z.array(itemRawDamagePartSchema).nullable().catch(null),
        damage: itemRawWeaponDamageSchema,
        versatile: itemRawWeaponVersatileSchema,
      })
      .nullable()
      .catch(null),
  })
  .catch({ weapon: null });

/**
 * Число граней кости из значения справочника (`d8` → 8).
 *
 * @param dice значение кости из «сырого» ответа.
 * @returns количество граней; 0 — значение не распознано.
 */
function parseDiceFaces(dice: string | null): number {
  const match = /\d+/.exec(dice ?? '');

  return match ? Number(match[0]) : 0;
}

/**
 * Разбор урона оружия из «сырого» ответа предмета: кости, собственный бонус и
 * тип урона. Оружие без костей урона (например, боеприпас) даёт null.
 *
 * @param damage блок урона из «сырого» ответа оружия.
 * @returns урон оружия или null (костей нет).
 */
function parseWeaponDamage(
  damage: z.infer<typeof itemRawWeaponDamageSchema>,
): InventoryWeaponDamage | null {
  const diceFaces = parseDiceFaces(damage?.roll?.dice ?? null);
  const diceCount = damage?.roll?.diceCount ?? 0;

  if (diceFaces <= 0 || diceCount <= 0) {
    return null;
  }

  return {
    diceCount,
    diceFaces,
    bonus: damage?.roll?.bonus ?? 0,
    type: damage?.type ?? '',
  };
}

/**
 * Разбор урона свойства «Универсальное»: справочник отдаёт только бросок, а тип
 * урона у оружия один на оба хвата — берём его из обычного урона.
 *
 * @param versatile блок броска двумя руками из «сырого» ответа оружия.
 * @param damage уже разобранный обычный урон оружия.
 * @returns урон двумя руками или null (свойства нет либо костей не отдали).
 */
function parseWeaponVersatileDamage(
  versatile: z.infer<typeof itemRawWeaponVersatileSchema>,
  damage: InventoryWeaponDamage | null,
): InventoryWeaponDamage | null {
  const diceFaces = parseDiceFaces(versatile?.dice ?? null);
  const diceCount = versatile?.diceCount ?? 0;

  if (diceFaces <= 0 || diceCount <= 0) {
    return null;
  }

  return {
    diceCount,
    diceFaces,
    bonus: versatile?.bonus ?? 0,
    type: damage?.type ?? '',
  };
}

/**
 * Урон из части-формулы справочника. Формулу сложнее простых костей лист
 * посчитать не может (модификаторы и условия по цели считает виртуальный
 * стол) — такая часть даёт null, и разбор откатывается к прежней связке
 * «кости + тип».
 *
 * @param formula формула части урона.
 * @param fallbackType тип урона основной части — им подписывается урон
 *   двуручного хвата: тип у оружия один на оба хвата.
 * @returns урон оружия или null.
 */
function parseDamagePartFormula(
  formula: string | null | undefined,
  fallbackType = '',
): InventoryWeaponDamage | null {
  const dice = parseDamageFormulaDice(formula ?? undefined);

  if (!dice || dice.diceCount <= 0 || dice.diceFaces <= 0) {
    return null;
  }

  return {
    diceCount: dice.diceCount,
    diceFaces: dice.diceFaces,
    bonus: dice.bonus,
    type: dice.type || fallbackType,
  };
}

/**
 * Урон оружия из частей-формул: первая часть — основной урон и урон двуручного
 * хвата, вторая — дополнительный урон своего типа («2к6 огнём»).
 *
 * Части — источник истины справочника после перехода на формулы; прежняя связка
 * «кости + тип» остаётся у записей, сохранённых раньше, и у той, чью формулу в
 * кости не разложить.
 *
 * @param parts части урона из «сырого» ответа; null — их нет.
 * @returns урон, урон двуручного хвата и дополнительный урон; null — частей
 *   нет либо первая не раскладывается в кости.
 */
function parseWeaponDamageParts(
  parts: Array<z.infer<typeof itemRawDamagePartSchema>> | null,
): Pick<InventoryWeapon, 'damage' | 'versatileDamage' | 'extraDamage'> | null {
  const [firstPart, secondPart] = parts ?? [];
  const damage = parseDamagePartFormula(firstPart?.formula);

  if (!damage) {
    return null;
  }

  const extra = parseDamagePartFormula(secondPart?.formula);

  return {
    damage,
    versatileDamage: parseDamagePartFormula(
      firstPart?.versatileFormula,
      damage.type,
    ),
    // У дополнительного урона своего бонуса нет: плоскую надбавку предмет
    // даёт основным броском.
    extraDamage: extra
      ? {
          diceCount: extra.diceCount,
          diceFaces: extra.diceFaces,
          type: extra.type,
        }
      : null,
  };
}

/**
 * Разбор параметров оружия из «сырого» ответа предмета для подсчёта бонуса атаки.
 * Категория владения и признаки «дальнобойное»/«фехтовальное» распознаются по
 * категории/свойствам (RU- и EN-корни) — устойчиво к формату справочника на бэке.
 *
 * Урон берётся из частей-формул, а без них — из прежней связки «кости + тип»,
 * как у записей, сохранённых до перехода на формулы.
 *
 * @param input сырой ответ `GET /api/v2/items/{url}/raw`.
 * @returns параметры оружия или null (не оружие либо нет данных).
 */
export function parseItemWeapon(input: unknown): InventoryWeapon | null {
  const { weapon } = itemRawWeaponSchema.parse(input);

  if (!weapon) {
    return null;
  }

  const damage = parseWeaponDamage(weapon.damage);

  const damageFromParts = parseWeaponDamageParts(weapon.damageParts);

  const legacyDamage = {
    damage,
    // Свойство «Универсальное» распознаём по самому броску, а не по строке в
    // `properties`: без второй кости переключать хват всё равно нечем.
    versatileDamage: parseWeaponVersatileDamage(weapon.versatile, damage),
    // Дополнительный урон прежняя связка выразить не могла: у неё один бросок.
    extraDamage: null,
  };

  return {
    category: /martial|воинск/i.test(weapon.category) ? 'martial' : 'simple',
    ranged:
      /ranged|дальноб|дистанц|стрелк/i.test(weapon.category)
      || Boolean(weapon.ammo),
    finesse: weapon.properties.some((property) =>
      /фехтов|finesse/i.test(property),
    ),
    // «Тяжёлое» ищем в свойствах, а не в названии: тяжёлым оружие делает
    // свойство, а не слово «тяжёлый» в имени.
    heavy: weapon.properties.some((property) =>
      /тяж[её]л|heavy/i.test(property),
    ),
    // Справочник отдаёт свойства ключами перечня (`TWO_HANDED`), а условия
    // эффектов пишутся ключами VTTG (`two-handed`).
    properties: weapon.properties.map((property) =>
      property.toLowerCase().replaceAll('_', '-'),
    ),
    // Немагическое оружие своего бонуса к атаке не имеет: его даёт только магия.
    attackBonus: MAGIC_ITEM_BONUS_NONE,
    ...(damageFromParts ?? legacyDamage),
  };
}

/**
 * Валидация ответа `GET /api/v2/species/search` и приведение к опциям
 * автокомплита. Битый ответ даёт пустой список, а не исключение.
 *
 * @param input сырой ответ поиска видов.
 * @returns опции автокомплита выбора вида.
 */
export function parseSpeciesOptions(input: unknown): SpeciesOption[] {
  const parsed = speciesSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((species) => ({
    url: species.url,
    name: species.name.rus,
    sourceLabel: species.source.name.label,
    hasLineages: species.hasLineages,
  }));
}

/**
 * Валидация детального ответа `GET /api/v2/species/{url}`.
 *
 * @param input сырой детальный ответ вида.
 * @returns деталь вида или null при неожиданном ответе.
 */
export function parseSpeciesDetail(input: unknown): SpeciesSummary | null {
  const result = speciesDetailSchema.safeParse(input);

  return result.success ? toSpeciesSummary(result.data) : null;
}

/**
 * Валидация ответа `GET /api/v2/species/{url}/lineages`.
 *
 * @param input сырой ответ списка подвидов.
 * @returns детали подвидов; битый ответ даёт пустой список.
 */
export function parseSpeciesLineages(input: unknown): SpeciesSummary[] {
  return speciesLineagesResponseSchema.parse(input).map(toSpeciesSummary);
}

/** Схема ссылки на класс/подкласс из поиска. Валидируем нужные листу поля. */
const classLinkSchema = z.object({
  url: z.string(),
  name: z.object({
    rus: z.string().catch(''),
    eng: z.string().catch(''),
  }),
  source: z
    .object({
      name: z.object({ label: z.string().catch('') }).catch({ label: '' }),
    })
    .catch({ name: { label: '' } }),
  hasSubclasses: z.boolean().catch(false),
});

/** Ответ поиска классов/подклассов: плоский массив или конверт `{ value }`. */
const classSearchResponseSchema = z
  .union([
    z.array(classLinkSchema),
    z.object({ value: z.array(classLinkSchema) }),
  ])
  .catch([]);

/**
 * Валидация ответа `GET /api/v2/classes/search` (и `/{url}/subclasses`) и
 * приведение к опциям списка. Битый ответ даёт пустой список, а не исключение.
 *
 * @param input сырой ответ поиска классов или подклассов.
 * @param forceNoSubclasses принудительно снять флаг подклассов (для подклассов).
 * @returns опции классов для визарда.
 */
export function parseClassOptions(
  input: unknown,
  forceNoSubclasses = false,
): ClassOption[] {
  const parsed = classSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((classLink) => ({
    url: classLink.url,
    name: classLink.name.rus,
    nameEng: classLink.name.eng,
    sourceLabel: classLink.source.name.label,
    hasSubclasses: forceNoSubclasses ? false : classLink.hasSubclasses,
  }));
}

/** Схема колонки таблицы прогрессии класса. */
const classTableColumnSchema = z.object({
  name: z.string().catch(''),
  resourceRecovery: z.enum(['NONE', 'SHORT_REST', 'LONG_REST']).catch('NONE'),
  scaling: z
    .array(
      z.object({
        level: z.coerce.number().catch(1),
        value: z.string().catch(''),
      }),
    )
    .catch([]),
});

/** Узел разметки описания класса; отсутствие приводится к пустой строке. */
const renderNodeSchema = z
  .custom<RenderNode>((value) => value !== undefined)
  .catch('');

/**
 * Схема механики: одинакова у умения класса и у его варианта — набор даров у них
 * один, и лист применяет их одним и тем же кодом.
 */
const classMechanicsSchema = z
  .object({
    proficiencies: mechanicsProficienciesSchema,
    choices: mechanicsChoicesSchema,
    counters: mechanicsCountersSchema,
    spells: mechanicsSpellGrantSchema,
    spellList: mechanicsSpellListSchema,
    // Черты без выбора — ссылками; деталь черты лист догружает сам
    feats: z
      .array(z.object({ url: z.string().catch('') }))
      .nullable()
      .catch(null),
  })
  .nullable()
  .catch(null);

/**
 * Схема источника варианта умения. Нужна только бейджу: у ответа без источника
 * бейджа просто нет, а разбор класса из-за него не падает.
 */
const classFeatureOptionSourceSchema = z
  .object({
    name: z.object({
      rus: z.string().catch(''),
      eng: z.string().catch(''),
      label: z.string(),
    }),
    group: z
      .object({ rus: z.string().catch(''), label: z.string().catch('') })
      .catch({ rus: '', label: '' }),
    page: z.number().catch(0),
  })
  .optional()
  .catch(undefined);

/**
 * Схема варианта умения: пул выбора собирается из подписей, а уровень варианта
 * сужает пул — воззвание «для колдуна 5 уровня» на первом ещё не предлагают.
 */
const classFeatureOptionSchema = z.object({
  key: z.string().catch(''),
  name: z
    .object({
      rus: z.string().catch(''),
      eng: z.string().catch(''),
    })
    .catch({ rus: '', eng: '' }),
  requiredClassLevel: z.coerce.number().nullable().catch(null),
  // Вариант, который берут повторно, остаётся в списке и после того, как игрок
  // его взял: без пометки взятое из следующего выбора уходит
  repeatable: z.boolean().catch(false),
  // Описание варианта читается прямо в мастере: воззвание выбирают по тому, что
  // оно даёт, а одни названия об этом не говорят
  description: renderNodeSchema,
  additional: renderNodeSchema,
  prerequisite: renderNodeSchema,
  source: classFeatureOptionSourceSchema,
  // Книга варианта выключена в профиле: новым выбором его не предлагают
  sourceDisabled: z.boolean().catch(false),
  // Дары варианта той же моделью, что у умения: воззвание выдаёт заклинание,
  // манёвр — владение приёмом. Действуют, только пока вариант выбран
  mechanics: classMechanicsSchema,
  activeEffects: z.unknown().nullish(),
  grantedSpells: z.array(featGrantedSpellSchema).nullable().catch(null),
  // Расширение списка с данными справочника — как у черты
  spellListGroups: z.array(featSpellListGroupSchema).nullable().catch(null),
});

/**
 * Схема настройки выбора из вариантов умения. Поля нет у справочных списков —
 * такие варианты только показываются на странице класса.
 */
const classFeatureOptionsChoiceSchema = z
  .object({
    label: z.string().nullish(),
    count: z.coerce.number().nullish(),
    scaling: z
      .array(
        z.object({
          level: z.coerce.number().catch(0),
          count: z.coerce.number().catch(0),
        }),
      )
      .nullish(),
    // Незнакомое значение замены не роняет весь выбор: замены просто нет
    replacement: z.enum(CLASS_OPTIONS_REPLACEMENT_VALUES).nullish().catch(null),
  })
  .nullable()
  .catch(null);

/** Схема особенности класса в детальном ответе. */
const classFeatureSchema = z.object({
  key: z.string().catch(''),
  level: z.coerce.number().catch(1),
  name: z.string().catch(''),
  optionsName: z.string().nullish(),
  options: z.array(classFeatureOptionSchema).nullable().catch(null),
  optionsChoice: classFeatureOptionsChoiceSchema,
  description: renderNodeSchema,
  isSubclass: z.boolean().catch(false),
  fightingStyleChoice: z.boolean().catch(false),
  abilityImprovement: z.boolean().catch(false),
  // Legacy-выбор владения навыками у самого умения: у новых записей то же
  // самое лежит в дарах механики (`choices`).
  skillChoice: z
    .object({
      count: z.coerce.number().catch(1),
      skills: z.array(z.string()).catch([]),
    })
    .nullable()
    .catch(null),
  scaling: z
    .array(z.object({ level: z.coerce.number().catch(0) }))
    .nullable()
    .catch(null),
  informationalOnly: z.boolean().catch(false),
  activeEffects: z.unknown().nullish(),
  mechanics: classMechanicsSchema,
  grantedSpells: z.array(featGrantedSpellSchema).nullable().catch(null),
  spellListGroups: z.array(featSpellListGroupSchema).nullable().catch(null),
});

/**
 * Схема позиции варианта стартового снаряжения. Каталожная позиция приходит со
 * слагом и названием, а внекаталожная («музыкальный инструмент») — только
 * описанием, поэтому пусто может быть любое поле.
 */
const startingEquipmentItemSchema = z.object({
  url: z.string().nullable().catch(null),
  name: z.string().nullable().catch(null),
  quantity: z.coerce.number().nullable().catch(null),
  description: z.string().nullable().catch(null),
});

/** Схема варианта стартового снаряжения («А», «Б», …). */
const startingEquipmentOptionSchema = z.object({
  label: z.string().catch(''),
  items: z.array(startingEquipmentItemSchema).catch([]),
  coins: z.coerce.number().nullable().catch(null),

  /** Сокращение денежной единицы монет варианта («зм»). */
  coin: z.string().nullable().catch(null),
});

/** Схема поля `startingEquipment` — одинакового у класса и предыстории. */
const startingEquipmentSchema = z
  .array(startingEquipmentOptionSchema)
  .catch([]);

/**
 * Приведение позиции варианта стартового снаряжения к записи листа. Название
 * берётся из каталожного поля, а у позиции без ссылки — из описания; описание
 * при заполненном названии становится уточнением («Книга (по истории)»).
 *
 * @param item разобранная позиция варианта.
 * @returns позиция для листа; null — названия нет ни в одном поле.
 */
function toStartingEquipmentItem(
  item: z.infer<typeof startingEquipmentItemSchema>,
): StartingEquipmentItem | null {
  const catalogName = item.name?.trim() ?? '';
  const description = item.description?.trim() ?? '';
  const name = catalogName || description;

  if (!name) {
    return null;
  }

  return {
    url: item.url?.trim() ?? '',
    name,
    hint: catalogName ? description : '',
    // Количество приходит и пустым, и нулём — это всё одна штука.
    quantity: clamp(Math.trunc(item.quantity || 1), 1, INVENTORY_QUANTITY_MAX),
  };
}

/**
 * Уникальная метка варианта: метка служит и значением переключателя, поэтому
 * пустая заменяется номером по порядку, а повтор — номером в скобках. Иначе
 * второй вариант с той же меткой выбрать было бы нечем — переключатель нашёл
 * бы первый.
 *
 * @param label метка варианта из ответа (может быть пустой).
 * @param index номер варианта среди непустых.
 * @param usedLabels уже занятые метки; пополняется выбранной.
 * @returns метка, которой ещё нет среди вариантов.
 */
function getUniqueStartingEquipmentLabel(
  label: string,
  index: number,
  usedLabels: Set<string>,
): string {
  const baseLabel =
    label || `${STARTING_EQUIPMENT_LABELS.optionFallbackLabel} ${index + 1}`;

  let uniqueLabel = baseLabel;
  let suffix = index + 1;

  while (usedLabels.has(uniqueLabel)) {
    uniqueLabel = `${baseLabel} (${suffix})`;
    suffix += 1;
  }

  usedLabels.add(uniqueLabel);

  return uniqueLabel;
}

/**
 * Приведение поля `startingEquipment` к вариантам выбора. Варианты без
 * предметов и без монет отбрасываются: выбирать в них нечего.
 *
 * @param input сырое значение поля из детального ответа.
 * @returns варианты стартового снаряжения в порядке ответа.
 */
function toStartingEquipmentOptions(input: unknown): StartingEquipmentOption[] {
  const options = startingEquipmentSchema.parse(input);
  const usedLabels = new Set<string>();

  return (
    options
      .map((option) => {
        const coinLabel = option.coin?.trim().toLowerCase() ?? '';

        return {
          label: option.label.trim(),
          items: option.items
            .map(toStartingEquipmentItem)
            .filter((item): item is StartingEquipmentItem => item !== null),
          coins: Math.max(Math.trunc(option.coins ?? 0), 0),
          coinKey:
            CURRENCY_KEYS_BY_LABEL[coinLabel]
            ?? STARTING_EQUIPMENT_DEFAULT_COIN_KEY,
        };
      })
      .filter((option) => option.items.length > 0 || option.coins > 0)
      // Нумерация идёт по непустым вариантам, поэтому метки назначаются после
      // отсева: иначе в списке из двух строк мог бы оказаться «Вариант 3».
      .map((option, index) => ({
        ...option,
        label: getUniqueStartingEquipmentLabel(option.label, index, usedLabels),
      }))
  );
}

/**
 * Выбор из списка вариантов умения: воззвания колдуна, манёвры воина,
 * метамагия чародея.
 *
 * Пул — сами варианты умения, а не второй список в механике: варианты уже
 * набраны для страницы класса, и копия разошлась бы с ними при первой правке.
 * Уровень варианта сужает пул на низких уровнях класса, а количество растёт
 * ступенями — тем же разбором, что у выбора в механике: ступень называет, сколько
 * выбрано ВСЕГО к её уровню, а спрашивается разница с предыдущей.
 *
 * Справочный список выбором не становится: без настройки варианты только
 * показываются на странице класса, как и было до её появления.
 *
 * @param feature умение из детального ответа класса.
 * @param featureId идентификатор умения на листе.
 * @returns ступени выбора; пусто — список справочный либо пуст.
 */
function toFeatureOptionChoices(
  feature: z.infer<typeof classFeatureSchema>,
  featureId: string,
): ClassChoice[] {
  const choice = feature.optionsChoice;

  if (!choice) {
    return [];
  }

  // Подпись варианта и есть значение пикера, а ключ нужен потребителю ответа:
  // вариант без подписи выбрать нельзя, поэтому такие в пул не идут
  const options = (feature.options ?? []).flatMap((option) => {
    const name = option.name.rus || option.name.eng;

    return name
      ? [
          {
            name,
            value: option.key || name,
            level: option.requiredClassLevel ?? 0,
            repeatable: option.repeatable,
            sourceDisabled: option.sourceDisabled,
            detail: {
              key: option.key || name,
              name,
              nameEng: option.name.eng,
              description: option.description,
              additional: option.additional,
              prerequisite: option.prerequisite,
              requiredClassLevel: option.requiredClassLevel ?? 0,
              repeatable: option.repeatable,
              source: option.source,
              // Выданные вариантом заклинания — в его описание: «Договор цепи»
              // даёт «Поиск фамильяра», и игрок должен видеть это до выбора
              grantedSpells: (option.grantedSpells ?? []).map((entry) => ({
                url: entry.spell.url,
                name: entry.spell.name.rus,
                level: entry.spell.level,
              })),
            },
          },
        ]
      : [];
  });

  if (!options.length) {
    return [];
  }

  const label =
    choice.label?.trim()
    || feature.optionsName?.trim()
    || SHEET_FEAT_CHOICE_LABELS.option
    || '';

  // Ключ списка общий у всех ступеней: по нему мастер не предлагает второй раз
  // то, что игрок уже взял на предыдущей ступени
  const poolKey = `${featureId}:${OPTION_CHOICE_ID_SEGMENT}`;

  const listed = options.map((option) => option.name);

  const optionValues = Object.fromEntries(
    options.map((option) => [option.name, option.value]),
  );

  const optionRequiredLevels = Object.fromEntries(
    options.flatMap((option) =>
      option.level > 0 ? [[option.name, option.level]] : [],
    ),
  );

  // Варианты, которые берут повторно: их не вычитает из пула ни одна ступень —
  // взятое воззвание из списка уходит, а взятая инфузия остаётся
  const repeatableOptions = options.flatMap((option) =>
    option.repeatable ? [option.name] : [],
  );

  // Варианты выключенных книг: в разборе они остаются — взятое раньше
  // воззвание собирается по ним, — а в пул нового выбора не идут
  const disabledOptions = options.flatMap((option) =>
    option.sourceDisabled ? [option.name] : [],
  );

  const optionDetails = options.map((option) => option.detail);

  // Замена ранее взятого варианта: «на каждом уровне» — любой новый уровень
  // класса, «на уровнях ступеней» — уровень умения и уровни роста количества
  const optionReplacement = choice.replacement
    ? {
        everyLevel: choice.replacement === 'EVERY_LEVEL',
        levels: uniq([
          feature.level,
          ...(choice.scaling ?? []).flatMap((step) =>
            step.level > 0 && step.count > 0 ? [step.level] : [],
          ),
        ]).sort((left, right) => left - right),
      }
    : undefined;

  return toChoiceSteps(choice).flatMap((step) => {
    const count = step.count ?? OPTION_CHOICE_DEFAULT_COUNT;

    if (count <= 0) {
      return [];
    }

    return [
      {
        // Уровень ступени уходит в идентификатор: иначе ответы разных уровней
        // склеились бы в один. Через дефис, а не двоеточие: на записи умения
        // ответ лежит хвостом идентификатора, и уровень отдельным сегментом
        // совпал бы с ключом выбора механики того же уровня
        id: step.level ? `${poolKey}-${step.level}` : poolKey,
        kind: 'option',
        label,
        count,
        listed,
        optionValues,
        optionRequiredLevels,
        repeatableOptions,
        disabledOptions,
        optionDetails,
        optionReplacement,
        poolKey,
        requiredLevel: step.level,
      },
    ];
  });
}

/**
 * Ключ варианта умения: он и есть ответ потребителя, а вариант без ключа
 * узнаётся по названию — так же, как в пуле выбора.
 *
 * @param option разобранный вариант умения.
 * @returns ключ варианта; пусто — вариант нечем назвать.
 */
function getFeatureOptionKey(
  option: z.infer<typeof classFeatureOptionSchema>,
): string {
  return option.key || option.name.rus || option.name.eng;
}

/**
 * Дары вариантов умения: то, что вариант делает с листом, когда его выбрали.
 *
 * Собираются для ВСЕХ вариантов записи, а не только для выбранных: разбор
 * справочника не знает, что игрок возьмёт, — отбирает выбранное сборка записей
 * листа по ответам.
 *
 * @param feature умение из детального ответа класса.
 * @returns дары по вариантам; пусто — своей механики нет ни у одного.
 */
function toFeatureOptionGrants(
  feature: z.infer<typeof classFeatureSchema>,
): ClassFeatureOptionGrants[] {
  return (feature.options ?? []).flatMap((option) => {
    const key = getFeatureOptionKey(option);
    const name = option.name.rus || option.name.eng;

    const activeEffects = normalizeLoadedActiveEffects(option.activeEffects);
    const spells = option.grantedSpells ?? [];
    const counters = toMechanicCounters(option.mechanics?.counters ?? []);

    const grantedFeatUrls = (option.mechanics?.feats ?? []).flatMap((feat) =>
      feat.url ? [feat.url] : [],
    );

    const proficiencies = option.mechanics?.proficiencies
      ? toGrantedProficiencies(option.mechanics.proficiencies)
      : null;

    const spellList = toSpellListSnapshot(
      option.spellListGroups ?? [],
      option.mechanics?.spellList?.requiresSpellcasting ?? false,
    );

    const hasGrants =
      Boolean(proficiencies)
      || activeEffects.length > 0
      || spells.length > 0
      || counters.length > 0
      || grantedFeatUrls.length > 0
      || spellList !== null;

    if (!key || !hasGrants) {
      return [];
    }

    return [
      {
        key,
        name,
        proficiencies,
        counters,
        // Вариант либо держит заклинание подготовленным, либо оставляет
        // подготовку игроку — как умение и как черта
        spells: spells.length
          ? spells.map((entry) =>
              toGrantedCharacterSpell(
                entry,
                option.mechanics?.spells?.alwaysPrepared ?? false,
              ),
            )
          : null,
        spellcastingAbility: parseApiAbilityKey(
          option.mechanics?.spells?.spellcastingAbility ?? '',
        ),
        spellList,
        activeEffects,
        grantedFeatUrls,
      },
    ];
  });
}

/**
 * Вопросы, которые задаёт механика самих вариантов умения: манёвр «Оценка» даёт
 * выбрать навык, а спрашивают его, только когда манёвр взят.
 *
 * Помечены ключом варианта ({@link ClassChoice.optionKey}) — по нему сборка
 * листа и мастера отбирают вопросы выбранных вариантов. Идентификатор собран
 * так, что его хвост несёт и вариант, и ключ выбора: на записи умения ответ
 * лежит хвостом идентификатора, и один только ключ выбора совпал бы с вопросом
 * самого умения.
 *
 * @param feature умение из детального ответа класса.
 * @param featureId идентификатор умения на листе.
 * @returns вопросы вариантов; пусто — ни один вариант ни о чём не спрашивает.
 */
function toFeatureOptionMechanicChoices(
  feature: z.infer<typeof classFeatureSchema>,
  featureId: string,
): ClassChoice[] {
  // Справочный список вариантов лист не спрашивает вовсе, и вопросы его
  // вариантов задавать некому: они так и остались бы без ответа
  if (!feature.optionsChoice) {
    return [];
  }

  return (feature.options ?? []).flatMap((option) => {
    const key = getFeatureOptionKey(option);
    const choices = option.mechanics?.choices ?? [];

    if (!key || !choices.length) {
      return [];
    }

    const name = option.name.rus || option.name.eng;
    const prefix = `${featureId}:${OPTION_CHOICE_ID_SEGMENT}-${key}-`;

    return toMechanicChoices(choices, featureId).map((choice) => ({
      ...choice,
      id: `${prefix}${choice.id.slice(featureId.length + 1)}`,
      // Вопрос стоит строкой умения, рядом с его собственными: без названия
      // варианта игрок не поймёт, чей это «Владение навыком»
      label: name ? `${name}: ${choice.label}` : choice.label,
      optionKey: key,
    }));
  });
}

/** Схема детального ответа класса или подкласса (нужные листу поля). */
const classDetailSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  hasSubclasses: z.boolean().catch(false),
  hitDice: z
    .object({
      label: z.string().catch(''),
      maxValue: z.coerce.number().catch(0),
    })
    .catch({ label: '', maxValue: 0 }),
  savingThrows: z.string().catch(''),
  // Ключевые характеристики прозой («Харизма и Сила») — из них выводится
  // требование мультиклассирования «13 в характеристике».
  primaryCharacteristics: z.string().catch(''),
  proficiency: z
    .object({
      armor: z.string().catch(''),
      weapon: z.string().catch(''),
      tool: z.string().catch(''),
      skill: z.string().catch(''),
      // Те же владения структурой, как их хранит справочник: строки выше
      // собраны из неё же и остаются для показа человеку. Ключей нет — отвечает
      // бэкенд, который структуру ещё не отдаёт, и лист читает строки.
      armorData: proficiencyCategoriesSchema,
      weaponData: weaponProficiencyDataSchema,
      skillData: z
        .object({
          count: z.coerce.number().catch(0),
          skills: z.array(z.string()).nullable().catch(null),
        })
        .nullish()
        .catch(null),
    })
    .catch({
      armor: '',
      weapon: '',
      tool: '',
      skill: '',
      armorData: null,
      weaponData: null,
      skillData: null,
    }),
  // Спасброски характеристиками словаря; строка `savingThrows` — та же выдача
  // для показа.
  savingThrowAbilities: z.array(z.string()).nullish().catch(null),
  // Тип заклинательства класса; незнакомое значение приводится к null — ячеек
  // такому классу лист не даст.
  casterType: z.nativeEnum(CasterType).nullable().catch(null),
  table: z.array(classTableColumnSchema).catch([]),
  features: z.array(classFeatureSchema).catch([]),
  // Дары самой записи класса: владения (броня, оружие, инструменты,
  // спасброски, навыки), ресурсы (ярость и очки чародейства заводят у класса
  // целиком), выборы игрока при взятии класса, выдача заклинаний и расширение
  // списка — всё то же, что у умения, только источник другой.
  mechanics: z
    .object({
      proficiencies: mechanicsProficienciesSchema,
      counters: mechanicsCountersSchema,
      choices: mechanicsChoicesSchema,
      spells: mechanicsSpellGrantSchema,
      spellList: mechanicsSpellListSchema,
    })
    .nullable()
    .catch(null),
  // Заклинания и списки расширения самой записи класса с данными справочника:
  // в механике лежат одни ссылки, а листу нужен круг
  grantedSpells: z.array(featGrantedSpellSchema).nullable().catch(null),
  spellListGroups: z.array(featSpellListGroupSchema).nullable().catch(null),
  // Разбирается отдельной функцией: то же поле есть и у предыстории.
  startingEquipment: z.unknown().optional(),
  activeEffects: z.unknown().nullish(),
});

/**
 * Приведение детального ответа класса к полям, нужным листу персонажа.
 *
 * @param detail разобранный детальный ответ.
 * @returns деталь класса для листа.
 */
function toClassSummary(
  detail: z.infer<typeof classDetailSchema>,
): ClassSummary {
  // Владелец выборов самой записи класса: по нему собран идентификатор ответа
  const classOwnerId = getClassFeatureId(detail.url, CLASS_OWN_GRANTS_KEY);

  const classGrantedSpells = detail.grantedSpells ?? [];

  const features: ClassFeatureSummary[] = detail.features.map((feature) => {
    const featureId = getClassFeatureId(detail.url, feature.key);

    const allChoices = [
      ...withSpellClassChoice(
        toMechanicChoices(feature.mechanics?.choices ?? [], featureId),
        featureId,
      ),
      // Выбор из вариантов умения идёт рядом с выборами механики, а не вместо
      // них: умение может и выдавать владение, и давать выбрать манёвр
      ...toFeatureOptionChoices(feature, featureId),
      // Вопросы самих вариантов: спрашиваются, только когда вариант выбран, —
      // отбирает их сборка листа по пометке `optionKey`
      ...toFeatureOptionMechanicChoices(feature, featureId),
    ];

    // Выборы черты живут отдельно от остальных: их спрашивает пикер каталога
    // черт, а у умения с флагами прежних лет они собираются по флагам, когда
    // в механике выбора черты ещё нет
    const featChoices = getLegacyClassFeatChoices(
      featureId,
      allChoices.filter((choice) => choice.kind === 'feat'),
      {
        fightingStyleChoice: feature.fightingStyleChoice,
        // Флаг приходит с бэка; распознавание по названию и описанию остаётся
        // страховкой для записей, где он не проставлен
        abilityImprovement:
          feature.abilityImprovement
          || isAbilityImprovementFeature(feature.name, feature.description),
      },
    );

    return {
      key: feature.key,
      level: feature.level,
      name: feature.name,
      description: toDescriptionNodes(feature.description),
      isSubclass: feature.isSubclass,
      fightingStyleChoice: feature.fightingStyleChoice,
      // Умение даёт черту за повышение характеристик, если так сказано флагом,
      // описанием либо выбором общей черты в механике
      abilityImprovement: featChoices.some(isAbilityImprovementFeatChoice),
      skillChoice: feature.skillChoice,
      scalingLevels: (feature.scaling ?? [])
        .map((entry) => entry.level)
        .filter((entry) => entry > 0),
      informationalOnly: feature.informationalOnly,
      // Эффекты разбирает общая схема раздела: битый эффект отбрасывается
      // поштучно, а не роняет всё умение
      activeEffects: normalizeLoadedActiveEffects(feature.activeEffects),
      proficiencies: feature.mechanics?.proficiencies
        ? toGrantedProficiencies(feature.mechanics.proficiencies)
        : null,
      choices: allChoices.filter((choice) => choice.kind !== 'feat'),
      featChoices,
      grantedFeatUrls: (feature.mechanics?.feats ?? []).flatMap((feat) =>
        feat.url ? [feat.url] : [],
      ),
      counters: toMechanicCounters(feature.mechanics?.counters ?? []),
      // Умение либо держит заклинание подготовленным, либо оставляет подготовку
      // игроку — как черта
      spells: (feature.grantedSpells ?? []).length
        ? withClassListMarks(
            (feature.grantedSpells ?? []).map((entry) =>
              toGrantedCharacterSpell(
                entry,
                feature.mechanics?.spells?.alwaysPrepared ?? false,
              ),
            ),
            feature.mechanics?.spells ?? null,
          )
        : null,
      spellcastingAbility: parseApiAbilityKey(
        feature.mechanics?.spells?.spellcastingAbility ?? '',
      ),
      spellList: toSpellListSnapshot(
        feature.spellListGroups ?? [],
        feature.mechanics?.spellList?.requiresSpellcasting ?? false,
      ),
      optionGrants: toFeatureOptionGrants(feature),
    };
  });

  const table: ClassTableColumn[] = detail.table.map((column) => ({
    name: column.name,
    resourceRecovery: column.resourceRecovery,
    scaling: column.scaling,
  }));

  const declaredProficiencies = mergeDeclaredProficiencies([
    toClassDeclaredProficiencies(detail),
    detail.mechanics?.proficiencies
      ? toGrantedProficiencies(detail.mechanics.proficiencies)
      : null,
  ]);

  return {
    url: detail.url,
    name: detail.name.rus,
    hasSubclasses: detail.hasSubclasses,
    casterType: detail.casterType,
    hitDie: detail.hitDice.maxValue,
    hitDieLabel: detail.hitDice.label,
    savingThrowsText: detail.savingThrows,
    savingThrows: declaredProficiencies?.savingThrows.length
      ? declaredProficiencies.savingThrows
      : parseAbilityKeys(detail.savingThrows),
    primaryCharacteristics: detail.primaryCharacteristics,
    proficiencyText: detail.proficiency,
    // Приписка к владению бронёй свободным текстом: категориями выразимо не
    // всё, и в справочнике она текст. Оружие «по свойству» приходит полем
    // `propertyFilters`, и его приписку лист не разбирает.
    proficiencyCustom: {
      armor: detail.proficiency.armorData?.custom ?? '',
    },
    // Владения, заявленные справочником: поля владений класса и дары механики
    // самой записи. Ни того, ни другого нет — null, и мастер берёт прозу.
    proficiencies: declaredProficiencies,
    skillChoice: toClassSkillChoice(detail.proficiency.skillData),
    table,
    features,
    // Выборы самой записи класса: «Договор гримуара» задают у умения, а вот
    // заговор, который даёт взятие класса, — у класса целиком. Владелец у них
    // свой, чтобы ответы не смешались с ответами одноимённого выбора умения
    choices: withSpellClassChoice(
      toMechanicChoices(detail.mechanics?.choices ?? [], classOwnerId),
      classOwnerId,
    ),
    // Заклинания класса — той же формой, что у умения: круг подставил core-api
    spells: classGrantedSpells.length
      ? classGrantedSpells.map((entry) =>
          toGrantedCharacterSpell(
            entry,
            detail.mechanics?.spells?.alwaysPrepared ?? false,
          ),
        )
      : null,
    spellcastingAbility: parseApiAbilityKey(
      detail.mechanics?.spells?.spellcastingAbility ?? '',
    ),
    spellList: toSpellListSnapshot(
      detail.spellListGroups ?? [],
      detail.mechanics?.spellList?.requiresSpellcasting ?? false,
    ),
    counters: toMechanicCounters(detail.mechanics?.counters ?? []),
    startingEquipment: toStartingEquipmentOptions(detail.startingEquipment),
    activeEffects: normalizeLoadedActiveEffects(detail.activeEffects),
  };
}

/**
 * Складывает наборы владений записи класса в один: поля владений справочника и
 * дары механики самой записи. Оба пусты — null, и мастер берёт прозу.
 *
 * @param sources наборы владений; null — источник ничего не заявил.
 * @returns один набор владений либо null.
 */
function mergeDeclaredProficiencies(
  sources: Array<GrantedProficiencies | null>,
): GrantedProficiencies | null {
  const filled = sources.filter((source): source is GrantedProficiencies =>
    Boolean(source),
  );

  if (!filled.length) {
    return null;
  }

  return {
    armor: uniq(filled.flatMap((source) => source.armor)),
    weapons: uniq(filled.flatMap((source) => source.weapons)),
    tools: uniqBy(
      filled.flatMap((source) => source.tools),
      (tool) => tool.name,
    ),
    languages: uniq(filled.flatMap((source) => source.languages)),
    skills: uniq(filled.flatMap((source) => source.skills)),
    masteryProperties: uniq(
      filled.flatMap((source) => source.masteryProperties),
    ),
    savingThrows: uniq(filled.flatMap((source) => source.savingThrows)),
    expertiseSkills: uniq(filled.flatMap((source) => source.expertiseSkills)),
    weaponMasteries: uniq(filled.flatMap((source) => source.weaponMasteries)),
  };
}

/**
 * Владения класса, заявленные справочником структурой: категории брони и оружия
 * и спасброски. Инструменты и приписка свободным текстом сюда не идут — их
 * справочник хранит строкой, и разбирает их мастер.
 *
 * @param detail разобранный детальный ответ класса.
 * @returns набор владений; null — структуры в ответе нет (старый бэкенд).
 */
function toClassDeclaredProficiencies(
  detail: z.infer<typeof classDetailSchema>,
): GrantedProficiencies | null {
  const armor = toArmorGroupNames(detail.proficiency.armorData?.category ?? []);

  const weapons = uniq([
    ...toWeaponGroupNames(detail.proficiency.weaponData?.category ?? []),
    ...toWeaponPropertyFilterNames(
      detail.proficiency.weaponData?.propertyFilters ?? [],
    ),
  ]);

  const savingThrows = uniq(
    (detail.savingThrowAbilities ?? []).flatMap((ability) => {
      const key = parseApiAbilityKey(ability);

      return key ? [key] : [];
    }),
  );

  if (!armor.length && !weapons.length && !savingThrows.length) {
    return null;
  }

  return {
    armor,
    weapons,
    savingThrows,
    tools: [],
    languages: [],
    skills: [],
    masteryProperties: [],
    expertiseSkills: [],
    weaponMasteries: [],
  };
}

/**
 * Выбор владения навыками, заявленный справочником: сколько навыков и из какого
 * пула. Пул из всех восемнадцати означает «любые» — лист резолвит пустой список
 * всеми навыками сам.
 *
 * @param skillData структурный выбор навыков из ответа.
 * @returns выбор навыков; null — справочник его не задал.
 */
function toClassSkillChoice(
  skillData: z.infer<typeof classDetailSchema>['proficiency']['skillData'],
): ClassChoice | null {
  if (!skillData || skillData.count <= 0) {
    return null;
  }

  const listed = uniq(
    (skillData.skills ?? []).flatMap((skill) => {
      const name = SKILL_NAME_BY_API_KEY[skill];

      return name ? [name] : [];
    }),
  );

  // Пул из всех навыков справочника означает «любые»: лист резолвит пустой
  // список всеми навыками сам, и перечислять их незачем.
  const isEverySkill =
    listed.length === Object.keys(SKILL_NAME_BY_API_KEY).length;

  return {
    id: CLASS_SKILLS_CHOICE_ID,
    kind: 'skill-proficiency',
    label: CLASS_SKILLS_CHOICE_LABEL,
    count: skillData.count,
    listed: isEverySkill ? [] : listed,
  };
}

/**
 * Валидация детального ответа `GET /api/v2/classes/{url}`.
 *
 * @param input сырой детальный ответ класса или подкласса.
 * @returns деталь класса или null при неожиданном ответе.
 */
export function parseClassDetail(input: unknown): ClassSummary | null {
  const result = classDetailSchema.safeParse(input);

  return result.success ? toClassSummary(result.data) : null;
}

/** Схема ссылки на предысторию из поиска. Валидируем нужные листу поля. */
const backgroundLinkSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  // Черта появилась в ответе поиска позже: у старых записей и у предысторий без
  // черты полей нет вовсе.
  featName: z.string().nullable().catch(null),
  source: z
    .object({
      name: z.object({ label: z.string().catch('') }).catch({ label: '' }),
    })
    .catch({ name: { label: '' } }),
});

/** Ответ поиска предысторий: плоский массив или конверт `{ value }`. */
const backgroundSearchResponseSchema = z
  .union([
    z.array(backgroundLinkSchema),
    z.object({ value: z.array(backgroundLinkSchema) }),
  ])
  .catch([]);

/**
 * Валидация ответа `GET /api/v2/backgrounds/search` и приведение к опциям
 * списка. Битый ответ даёт пустой список, а не исключение.
 *
 * @param input сырой ответ поиска предысторий.
 * @returns опции предысторий для визарда.
 */
export function parseBackgroundOptions(input: unknown): BackgroundOption[] {
  const parsed = backgroundSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((background) => ({
    url: background.url,
    name: background.name.rus,
    sourceLabel: background.source.name.label,
    featName: background.featName ?? '',
  }));
}

/** Ссылка на запись справочника в JSONB-полях предыстории. */
const backgroundRefSchema = z.object({
  url: z.string(),
  name: z.string().nullable().catch(null),
});

/** Схема детального ответа предыстории (нужные листу поля). */
const backgroundDetailSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  abilityScores: z.string().catch(''),
  skillProficiencies: z.string().catch(''),
  feat: z.string().catch(''),
  // Черты на выбор; у предысторий книги черта одна и лежит в `feat`.
  featChoices: z.array(backgroundRefSchema).catch([]),
  toolProficiency: z.array(z.string()).catch([]),
  // Владение инструментами ссылками — главнее текста: по ним лист находит
  // карточку каталога, не разбирая разметку.
  toolProficiencies: z.array(backgroundRefSchema).catch([]),
  toolChoice: z
    .object({
      count: z.number().nullable().catch(null),
      from: z.array(backgroundRefSchema).catch([]),
    })
    .nullable()
    .catch(null),
  // Справка приходит как описание раздела — строки-абзацы вперемешку с узлами
  // разметки (список вариантов «А)/Б)»), поэтому массивом строк не разбирается.
  equipment: descriptionNodesSchema,
  // Разбирается отдельной функцией: то же поле есть и у класса.
  startingEquipment: z.unknown().optional(),
});

/**
 * Ссылка предыстории на запись справочника. Название — снимок на момент
 * сохранения, его может не быть: тогда его подставляют по адресу.
 */
interface BackgroundRef {
  url: string;
  name: string | null;
}

/** Известное название записи справочника под её адресом. */
interface NamedRef {
  url: string;
  name: string;
}

/**
 * Есть ли у ссылки снимок названия. Пробелы снимком не считаются.
 *
 * @param reference ссылка предыстории.
 * @returns true — название сохранено в самой ссылке.
 */
function hasRefName(reference: BackgroundRef): boolean {
  return Boolean(reference.name?.trim());
}

/**
 * Подставляет ссылкам без снимка названия из известных записей. Записи,
 * сохранённые без снимка, иначе выпали бы из листа: предыстория показывала бы
 * «инструмент: нет» или пустой выбор черты. Снимок, если он есть, главнее.
 *
 * @param references ссылки на записи справочника.
 * @param namedRefs записи с адресом и названием.
 * @returns те же ссылки; ненайденная остаётся без названия.
 */
function nameRefs(
  references: BackgroundRef[],
  namedRefs: ReadonlyArray<NamedRef>,
): BackgroundRef[] {
  const namesByUrl = new Map(
    namedRefs.map((namedRef) => [namedRef.url, namedRef.name]),
  );

  return references.map((reference) => ({
    url: reference.url,
    name: hasRefName(reference)
      ? reference.name
      : (namesByUrl.get(reference.url) ?? null),
  }));
}

/**
 * Владения инструментами из ссылок мастерской.
 *
 * @param toolRefs ссылки на карточки инструментов.
 * @param toolEntries инструменты каталога — названия ссылкам без снимка.
 * @returns владения с подписью и адресом карточки.
 */
function toToolProficiencies(
  toolRefs: BackgroundRef[],
  toolEntries: ToolCatalogEntry[],
): CharacterToolProficiency[] {
  return nameRefs(toolRefs, toolEntries)
    .filter((reference) => reference.name)
    .map((reference) => ({ name: reference.name ?? '', url: reference.url }));
}

/**
 * Выбор инструмента, заданный структурой мастерской. Пустой пул означает выбор
 * из всего каталога — так предыстория и написана в книге («инструмент на ваш
 * выбор»).
 *
 * @param choice блок выбора из ответа.
 * @param toolEntries инструменты каталога — названия ссылкам без снимка.
 * @returns выбор для мастера; null — выбора у предыстории нет.
 */
function toBackgroundToolChoice(
  choice: { count: number | null; from: BackgroundRef[] } | null,
  toolEntries: ToolCatalogEntry[],
): ClassChoice | null {
  if (!choice?.count || choice.count < 1) {
    return null;
  }

  return {
    id: BACKGROUND_TOOL_CHOICE_ID,
    kind: 'tool',
    label: BACKGROUND_TOOL_CHOICE_LABEL,
    count: choice.count,
    listed: nameRefs(choice.from, toolEntries)
      .filter((reference) => reference.name)
      .map((reference) => reference.name ?? ''),
  };
}

/**
 * Есть ли у предыстории собственные дары, ради которых заводить запись умения.
 *
 * @param grants дары, разобранные схемой черты.
 * @returns признак «есть что применять».
 */
function hasOwnBackgroundGrants(grants: FeatSummary): boolean {
  return Boolean(
    grants.proficiencies
    || grants.modifiers
    || grants.activeEffects.length
    || grants.spells?.length
    || grants.choices.length
    || grants.abilityBonuses.length
    || grants.counters.length,
  );
}

/**
 * Адреса черт на выбор, сохранённых в предыстории без снимка названия. Только
 * их названия и надо догружать — обычно это две-три карточки, а не весь
 * список черт.
 *
 * @param input сырой детальный ответ предыстории.
 * @returns адреса черт без названия; пусто при неожиданном ответе.
 */
export function getBackgroundUnnamedFeatUrls(input: unknown): string[] {
  const result = backgroundDetailSchema.safeParse(input);

  if (!result.success) {
    return [];
  }

  return result.data.featChoices
    .filter((reference) => !hasRefName(reference))
    .map((reference) => reference.url);
}

/**
 * Валидация детального ответа `GET /api/v2/backgrounds/{url}`.
 *
 * @param input сырой детальный ответ предыстории.
 * @param skillNames имена всех навыков персонажа (для распознавания навыков).
 * @param toolEntries инструменты каталога — названия ссылкам без снимка.
 * @param featNames названия черт на выбор, сохранённых без снимка.
 * @returns деталь предыстории или null при неожиданном ответе.
 */
export function parseBackgroundDetail(
  input: unknown,
  skillNames: string[],
  toolEntries: ToolCatalogEntry[],
  featNames: BackgroundFeatOption[],
): BackgroundSummary | null {
  const result = backgroundDetailSchema.safeParse(input);

  if (!result.success) {
    return null;
  }

  const detail = result.data;

  const linkedTools = toToolProficiencies(
    detail.toolProficiencies,
    toolEntries,
  );

  const toolFixed: CharacterToolProficiency[] = [...linkedTools];

  let toolChoice: ClassChoice | null = toBackgroundToolChoice(
    detail.toolChoice,
    toolEntries,
  );

  // Текст читается, только пока владение не задано ссылками: у переведённых
  // записей он остаётся прежней прозой и продублировал бы уже выданное.
  if (!toolFixed.length && !toolChoice) {
    for (const toolText of detail.toolProficiency) {
      // Владения приходят с разметкой каталога («{@item Воровские
      // инструменты|url:thieves-tools-phb}»): подпись идёт в лист, ссылка —
      // в кнопку описания инструмента.
      const tool = parseToolMarker(toolText);

      const choice = getClassToolChoice(tool.name, BACKGROUND_TOOL_CHOICE_ID);

      if (choice) {
        toolChoice = toolChoice ?? choice;
      } else if (tool.name) {
        toolFixed.push(tool);
      }
    }
  }

  // Ссылка есть, а названия ей не нашлось ни в каталоге, ни в тексте: владение
  // предыстория даёт, но выдать его лист не может.
  const hasUnnamedTools =
    detail.toolProficiencies.length > linkedTools.length
    && toolFixed.length === linkedTools.length;

  const feat = parseFeatMarker(detail.feat);

  // Собственные дары предыстории разбираются схемой черты: модель у них общая,
  // и лист применяет их одинаково — записью умения со снимком владений.
  // Описание записи пустое: полный текст предыстории живёт на её странице, а в
  // умении он был бы простынёй на всю вкладку.
  const parsedGrants = parseFeatDetail(input);

  const ownGrants =
    parsedGrants && hasOwnBackgroundGrants(parsedGrants)
      ? { ...parsedGrants, description: [], category: '' }
      : null;

  return {
    url: detail.url,
    name: detail.name.rus,
    abilities: parseAbilityKeys(detail.abilityScores),
    abilitiesText: detail.abilityScores,
    skills: skillNames.filter((name) =>
      detail.skillProficiencies.includes(name),
    ),
    skillsText: detail.skillProficiencies,
    toolFixed,
    hasUnnamedTools,
    toolChoice,
    featUrl: feat.url,
    featName: feat.name,
    featSubchoice: feat.subchoice,
    // Черта без названия остаётся с адресом вместо подписи: она выбирается по
    // адресу, а без варианта игрок остался бы вовсе без черты.
    featChoices: nameRefs(detail.featChoices, featNames).map((reference) => ({
      url: reference.url,
      name: reference.name ?? reference.url,
    })),
    ownGrants,
    equipment: detail.equipment,
    startingEquipment: toStartingEquipmentOptions(detail.startingEquipment),
  };
}

/**
 * Схема описания записи каталога. У деталей заклинаний, предметов и магических
 * предметов описание лежит одинаково — массивом строк и узлов разметки сайта.
 */
const catalogDescriptionSchema = z.object({
  description: descriptionNodesSchema,
});

/**
 * Валидация описания из детального ответа каталога
 * (`GET /api/v2/{spells,item,magic-items}/{url}`).
 *
 * @param input сырой детальный ответ записи каталога.
 * @returns узлы описания; пустой массив при неожиданном ответе.
 */
export function parseCatalogDescription(
  input: unknown,
): FeatureDescriptionNode[] {
  const result = catalogDescriptionSchema.safeParse(input);

  return result.success ? result.data.description : [];
}

/** Компоненты заклинания в детальном ответе: флаги и материальный компонент. */
interface SpellComponentsResponse {
  /** Вербальный компонент. */
  v?: boolean;

  /** Соматический компонент. */
  s?: boolean;

  /** Описание материального компонента; пусто — компонента нет. */
  m?: string;
}

/** Схема компонентов заклинания из детального ответа. */
const spellComponentsSchema = z
  .object({
    v: z.boolean().catch(false),
    s: z.boolean().catch(false),
    m: z.string().catch(''),
  })
  .partial()
  .catch({});

/** Схема детального ответа заклинания (нужные справочнику поля). */
const catalogSpellDetailSchema = catalogDescriptionSchema.extend({
  castingTime: z.string().catch(''),
  range: z.string().catch(''),
  duration: z.string().catch(''),
  components: spellComponentsSchema,
});

/**
 * Компоненты заклинания строкой. Деталь каталога отдаёт их флагами, а лист
 * хранит строкой — приводим к форме листа, чтобы карточка справочника рисовалась
 * тем же кодом, что и у своих заклинаний.
 *
 * @param components компоненты из детального ответа.
 * @returns компоненты через запятую; пустая строка — компонентов нет.
 */
function getSpellComponentsText(components: SpellComponentsResponse): string {
  const parts: string[] = [];

  if (components.v) {
    parts.push(SPELL_COMPONENT_LABELS.verbal);
  }

  if (components.s) {
    parts.push(SPELL_COMPONENT_LABELS.somatic);
  }

  if (components.m) {
    parts.push(`${SPELL_COMPONENT_LABELS.material} (${components.m})`);
  }

  return parts.join(', ');
}

/** Схема тира масштабирования заговора: уровень персонажа и его набор частей. */
const spellRawCantripScalingTierSchema = z
  .object({
    level: z.number().catch(0),
    parts: z
      .array(z.object({ formula: z.string().catch('') }).catch({ formula: '' }))
      .catch([]),
  })
  .catch({ level: 0, parts: [] });

/**
 * Схема «сырого» ответа заклинания в части урона: формулы вида `8к6@dmg.fire`
 * лежат в блоке воздействия, который публичная деталь не отдаёт. Там же лежат
 * тиры масштабирования заговора — урон заговора растёт с уровнем персонажа.
 */
const spellRawDamageSchema = z
  .object({
    effect: z
      .object({
        damageFormulas: z.array(z.string()).catch([]),
        // Адресат формулы по её порядку (`self`, `selected`); у старых записей
        // массива нет либо он короче формул
        damageFormulaTargets: z
          .array(z.string().nullable().catch(null))
          .catch([]),
        targetType: z.string().nullable().catch(null),
        cantripScalingTiers: z
          .array(spellRawCantripScalingTierSchema)
          .catch([]),
        // Усиление высокой ячейкой: кости («2к8») либо число («5»); у
        // заклинаний с дополнительными целями или длительностью костей нет
        scaling: z
          .object({
            additionalDice: z.string().nullable().catch(null),
          })
          .nullable()
          .catch(null),
      })
      .nullable()
      .catch(null),
  })
  .catch({ effect: null });

/**
 * Валидация «сырого» ответа `GET /api/v2/spells/{url}/raw` в части урона.
 * Неожиданный ответ даёт пустой урон, а не исключение: заклинание просто
 * останется без плитки урона.
 *
 * Тиры без уровня и без единой формулы отбрасываются, остальные сортируются по
 * уровню: потребитель берёт наибольший подходящий и на несортированном списке
 * ошибётся.
 *
 * Адресат формулы берётся из `damageFormulaTargets` по её порядку, а без него
 * — из цели заклинания: по нему лист решает, прибавлять ли лечение к своим
 * хитам.
 *
 * Усиление за круг ячейки берётся из `scaling.additionalDice`; то, что не
 * читается формулой броска, отбрасывается — высокая ячейка тогда тратится
 * без прибавки.
 *
 * @param input сырой ответ заклинания.
 * @returns формулы урона из справочника с тирами заговора, адресатами и
 * усилением за круг.
 */
function parseSpellDamageFormulas(input: unknown): SpellDamageFormulas {
  const effect = spellRawDamageSchema.parse(input).effect;

  const cantripTiers = (effect?.cantripScalingTiers ?? [])
    .map((tier) => ({
      level: tier.level,
      formulas: tier.parts
        .map((part) => part.formula.trim())
        .filter((formula) => formula.length > 0),
    }))
    .filter((tier) => tier.level > 0 && tier.formulas.length > 0)
    .sort((left, right) => left.level - right.level);

  const base = effect?.damageFormulas ?? [];

  // Цель «на себя» у заклинания целиком — адресат формул, у которых своего
  // адресата справочник не записал
  const isSelfTargeted = effect?.targetType === SPELL_SELF_TARGET_TYPE;

  const baseSelfTargets = base.map((_, formulaIndex) => {
    const formulaTarget = effect?.damageFormulaTargets[formulaIndex];

    return formulaTarget
      ? formulaTarget === SPELL_SELF_FORMULA_TARGET
      : isSelfTargeted;
  });

  return {
    base,
    baseSelfTargets,
    isSelfTargeted,
    cantripTiers,
    upcastNotation: normalizeSpellUpcastNotation(
      effect?.scaling?.additionalDice ?? null,
    ),
  };
}

/**
 * Схема «сырого» ответа заклинания в части времени накладывания: единица
 * справочника (`ACTION`, `BONUS`, `MINUTE`…) у каждого варианта.
 */
const spellRawCastingTimeSchema = z
  .object({
    castingTime: z
      .array(
        z
          .object({ unit: z.string().nullable().catch(null) })
          .catch({ unit: null }),
      )
      .catch([]),
  })
  .catch({ castingTime: [] });

/**
 * Время накладывания из «сырого» ответа заклинания. Вариант без единицы и
 * ритуал пропускаются; единица вне боевого хода читается как «дольше хода».
 *
 * @param input сырой ответ заклинания.
 * @returns время накладывания без повторов, по порядку строки.
 */
function parseSpellCastingKinds(input: unknown): SpellCastingKind[] {
  const { castingTime } = spellRawCastingTimeSchema.parse(input);

  const castingKinds = castingTime.flatMap(({ unit }) => {
    const unitKind = unit ? SPELL_CASTING_UNIT_KINDS[unit] : null;

    return unitKind === null
      ? []
      : [unitKind ?? SPELL_CASTING_BEYOND_TURN_KIND];
  });

  return getOrderedSpellCastingKinds(castingKinds);
}

/**
 * Схема «сырого» ответа заклинания в части броска атаки: способ применения,
 * тип атаки, автопопадание, спасбросок и формулы воздействия. Пустое или битое
 * поле читается как «не задано» — разбор сразу отдаёт поля в виде, который
 * ждёт `isSpellAttackEffect`.
 */
const spellRawAttackSchema = z
  .object({
    effect: z
      .object({
        deliveryType: z.string().nullable().catch(null),
        attackType: z.string().nullable().catch(null),
        autoHit: z.boolean().catch(false),
        savingThrows: z.array(z.string()).catch([]),
        damageFormulas: z.array(z.string()).catch([]),
      })
      .nullable()
      .catch(null),
  })
  .catch({ effect: null });

/**
 * Делает ли заклинание из «сырого» ответа бросок атаки. Нет блока
 * воздействия — нет и атаки: решать её по названию или описанию лист не
 * берётся.
 *
 * @param input сырой ответ заклинания.
 * @returns true — заклинание атакует.
 */
function parseSpellHasAttackRoll(input: unknown): boolean {
  const { effect } = spellRawAttackSchema.parse(input);

  return effect ? isSpellAttackEffect(effect) : false;
}

/**
 * Валидация «сырого» ответа `GET /api/v2/spells/{url}/raw`: урон, бросок
 * атаки и время накладывания — всё, что лист берёт у заклинания из
 * справочника.
 *
 * @param input сырой ответ заклинания.
 * @returns урон и время накладывания заклинания.
 */
export function parseSpellCatalogMechanics(
  input: unknown,
): SpellCatalogMechanics {
  return {
    damage: parseSpellDamageFormulas(input),
    hasAttackRoll: parseSpellHasAttackRoll(input),
    castingKinds: parseSpellCastingKinds(input),
  };
}

/**
 * Валидация детального ответа `GET /api/v2/spells/{url}` для справочника PDF:
 * описание и характеристики в той же форме, в какой их хранит своё заклинание.
 *
 * @param input сырой детальный ответ заклинания.
 * @returns характеристики и описание заклинания; null при неожиданном ответе.
 */
export function parseCatalogSpellDetail(
  input: unknown,
): CatalogSpellDetail | null {
  const result = catalogSpellDetailSchema.safeParse(input);

  if (!result.success) {
    return null;
  }

  return {
    castingTime: result.data.castingTime,
    range: result.data.range,
    components: getSpellComponentsText(result.data.components),
    duration: result.data.duration,
    description: result.data.description,
  };
}
