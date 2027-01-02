import type {
  MagicItemActivation,
  MagicItemBonuses,
  MagicItemRechargeEvent,
} from './create';

interface Option<Value extends string> {
  label: string;
  value: Value;
}

/** Порядок редкости для диапазона; специальные значения выбираются отдельно. */
export const MAGIC_ITEM_FILTER_RANGE_ORDERS = {
  rarity: ['COMMON', 'UNCOMMON', 'RARE', 'VERY_RARE', 'LEGENDARY', 'ARTIFACT'],
};

/** Категория магического оружия (`MagicItemCategory.WEAPON` бэкенда). */
export const MAGIC_ITEM_WEAPON_CATEGORY = 'WEAPON';

/**
 * Сколько связанных предметов подзаголовок перечисляет по названиям. Больше —
 * не перечисляет вовсе: у «Убийцы великанов» их полсотни. То же число держит
 * core-api (`MagicItemMapper.SUBTITLE_ITEMS_LIMIT`), который собирает
 * подзаголовок страницы.
 */
export const MAGIC_ITEM_SUBTITLE_BASE_ITEMS_LIMIT = 10;

/** Между названиями связанных предметов в уточнении категории. */
export const MAGIC_ITEM_BASE_ITEMS_JOINER = ', ';

/** Локаль сортировки названий связанных предметов: каталог русскоязычный. */
export const MAGIC_ITEM_BASE_ITEMS_SORT_LOCALE = 'ru';

/** Вкладки формы магического предмета: значения для переключения из кода. */
export const MAGIC_ITEM_EDITOR_TAB_VALUES = {
  main: 'main',
  properties: 'properties',
  usage: 'usage',
  effects: 'effects',
} as const;

/** Бонус магического предмета отсутствует: поле не заполнено. */
export const MAGIC_ITEM_BONUS_NONE = 0;

/** Пустой набор бонусов: предмет ничего не добавляет поверх основы. */
export const EMPTY_MAGIC_ITEM_BONUSES: MagicItemBonuses = {
  attack: MAGIC_ITEM_BONUS_NONE,
  damage: MAGIC_ITEM_BONUS_NONE,
  armorClass: MAGIC_ITEM_BONUS_NONE,
};

/** Минимальный бонус магического предмета: у проклятых он отрицательный. */
export const MAGIC_ITEM_BONUS_MIN = -10;

/** Максимальный бонус магического предмета. */
export const MAGIC_ITEM_BONUS_MAX = 10;

/** Условия, при которых работает механика предмета. */
export const MAGIC_ITEM_ACTIVATION_OPTIONS: Array<Option<MagicItemActivation>> =
  [
    { label: 'При себе', value: 'CARRIED' },
    { label: 'Надет', value: 'WORN' },
    { label: 'В руке', value: 'HELD' },
    { label: 'Экипирован', value: 'EQUIPPED' },
    { label: 'При использовании', value: 'CONSUMED' },
    { label: 'Вручную', value: 'MANUAL' },
  ];

/** События восстановления зарядов предмета. */
export const MAGIC_ITEM_RECHARGE_EVENT_OPTIONS: Array<
  Option<MagicItemRechargeEvent>
> = [
  { label: 'На рассвете', value: 'DAWN' },
  { label: 'После короткого отдыха', value: 'SHORT_REST' },
  { label: 'После продолжительного отдыха', value: 'LONG_REST' },
];

/** Максимум зарядов, который принимает форма. */
export const MAGIC_ITEM_CHARGES_MAX = 100;

/** Вкладки формы магического предмета. */
export const MAGIC_ITEM_EDITOR_TABS = {
  main: 'Основное',
  properties: 'Свойства',
  usage: 'Применение',
  effects: 'Эффекты',
} as const;

/** Заголовки карточек формы. */
export const MAGIC_ITEM_EDITOR_SECTIONS = {
  details: 'Подробности',
  description: 'Описание',
  images: 'Изображения',
  base: 'Немагическая основа',
  bonuses: 'Бонусы и свойства',
  damage: 'Дополнительный урон',
  usage: 'Влияние на лист персонажа',
} as const;

/** Подписи полей формы магического предмета. */
export const MAGIC_ITEM_FORM_LABELS = {
  category: 'Категория',
  categoryBaseItems: 'Уточнение категории',
  categoryBaseItemsHint:
    'Сюда сами попадают предметы, выбранные на вкладке «Свойства» в поле «Связанные предметы». Вписывать их руками не нужно',
  categoryBaseItemsEmpty: 'Связанные предметы не выбраны',
  categoryBaseItemsPick: 'Выбрать предметы',
  categoryBaseItemsChange: 'Изменить выбор',
  categoryBaseItemsCount: 'Выбрано предметов',
  categoryBaseItemsOverLimit:
    'на странице не перечисляются, их слишком много. Опиши их текстом ниже',
  categoryClarification: 'Дополнение вручную',
  categoryClarificationHint:
    'То, чего предметами не выбрать: «любой меч», «любое со свойством „лёгкое“». На странице встаёт после выбранных предметов',
  categoryClarificationPlaceholder: 'Введи дополнение к уточнению',
  theme: 'Тематика',
  themePlaceholder: 'Выбери тематику',
  rarity: 'Редкость',
  rarityPlaceholder: 'Выбери редкость',
  rarityVaries: 'Текст редкости',
  rarityVariesPlaceholder: 'Введи текст для варьируемой редкости',
  attunementRequires: 'Требуется настройка',
  attunementDescription: 'Особенности настройки',
  attunementDescriptionPlaceholder: 'Введи особенности настройки (если есть)',
  curse: 'Проклятие',
  consumable: 'Расходуемый',
  showInList: 'Показывать в списке',
  showInListHint:
    'Выключи для вариантов вроде «Стрела +1»: предмет пропадёт из списка, фильтров и поиска раздела и откроется по ссылке. В лист персонажа его по-прежнему можно добавить, экспорт в VTTG не меняется',
  effectActivationHint:
    'Эффект действует постоянно, пока предмет надет. Для «использовать» '
    + 'выберите «Действует: при применении».',
  descriptionPlaceholder: 'Введи описание',
  image: 'Основное',
  imageHint:
    'Эта картинка отображается при просмотре страницы магического предмета',
  baseItems: 'Связанные предметы',
  baseItemsHint:
    'Выбери обычные предметы, на основе которых создан магический. Их вес и стоимость используются при экспорте в VTTG и для фильтра. Можно выбрать несколько. Выбранное само встаёт в «Уточнение категории» на вкладке «Основное» и на странице предмета.',
  bonusAttack: 'Бонус к атаке',
  bonusAttackHint:
    'Например, 1 у оружия +1. Отрицательный — у проклятых предметов',
  bonusDamage: 'Бонус к урону',
  bonusDamageHint: 'Прибавляется к броску урона немагического предмета',
  bonusArmorClass: 'Бонус к КД',
  bonusArmorClassHint:
    'Прибавляется к классу доспеха — у доспехов, щитов и плащей защиты',
  bonusPlaceholder: 'Введи бонус',
  focus: 'Заклинательная фокусировка',
  focusHint: 'Посохи, волшебные палочки и жезлы, которыми колдуют',
  adamantine: 'Адамантиновый',
  adamantineHint: 'Отдельное свойство экипировки в системе D&D',
  activation: 'Условие применения',
  activationHint:
    'Когда эффекты включены. Требование настройки задаётся отдельно и проверяется вдобавок',
  activationPlaceholder: 'Выбери условие',
  passive: 'Пассивные свойства',
  passiveHint:
    'То, что лист показывает справкой, но не считает: дыхание под водой, иммунитет к чтению мыслей',
  passivePlaceholder: 'Например: вы можете дышать под водой',
  maxCharges: 'Максимум зарядов',
  maxChargesHint: 'Пусто — зарядов у предмета нет',
  maxChargesPlaceholder: 'Введи максимум',
  recharge: 'Формула восстановления',
  rechargeHint: 'Сколько зарядов возвращается, например «1к6+4»',
  rechargePlaceholder: 'Введи формулу',
  rechargeEvent: 'Когда восстанавливаются',
  rechargeEventPlaceholder: 'Выбери событие',
  chargeCost: 'Стоимость применения',
  chargeCostHint: 'Сколько зарядов тратит одно использование',
  chargeCostPlaceholder: 'Заряды',
} as const;

/** Подсказки карточек формы. */
export const MAGIC_ITEM_FORM_HINTS = {
  base: 'Вес, стоимость и боевые параметры магический предмет берёт у немагической основы',
  usage:
    'Когда работает магия предмета, сколько у него зарядов и что лист показывает справкой',
  damage:
    'Кости, которые магия добавляет к броску немагической основы: «2к6 огнём» Огненного языка. Основной урон описывает сам базовый предмет',
} as const;

/** Текст на месте пустого списка частей дополнительного урона. */
export const MAGIC_ITEM_DAMAGE_EMPTY_LABEL =
  'Своего урона предмет не добавляет';

/** Адрес раздела магических предметов в API: деталь и «сырой» ответ. */
export const MAGIC_ITEM_API_PATH = '/api/v2/magic-items';

/** Адрес раздела предметов в API: оттуда приходит немагическая основа. */
export const MAGIC_ITEM_BASE_ITEM_API_PATH = '/api/v2/items';

/** Хвост адреса «сырого» ответа раздела. */
export const MAGIC_ITEM_RAW_PATH_SUFFIX = 'raw';

/** Начало ключа запроса немагической основы для блока свойств. */
export const MAGIC_ITEM_BASE_WEAPON_DATA_KEY = 'magic-items-base-weapon';

/**
 * Вид урона в строке «Дополнительно» после количества: «1к6 урона холодом»,
 * «2к6 колющего урона». Ключи — типы урона справочника (`DAMAGE_TYPE_TAGS`).
 */
export const MAGIC_ITEM_DAMAGE_PHRASES: Record<string, string> = {
  ACID: 'урона кислотой',
  BLUDGEONING: 'дробящего урона',
  COLD: 'урона холодом',
  FAIR: 'урона огнём',
  FIRE: 'урона огнём',
  FORCE: 'урона силовым полем',
  LIGHTNING: 'урона электричеством',
  NECROTIC: 'некротического урона',
  PIERCING: 'колющего урона',
  POISON: 'урона ядом',
  PSYCHIC: 'психического урона',
  RADIANT: 'урона излучением',
  SLASHING: 'рубящего урона',
  THUNDER: 'урона звуком',
};

/** Вид урона без указанного типа: «1к6 урона». */
export const MAGIC_ITEM_DAMAGE_UNTYPED_PHRASE = 'урона';

/** Формы слова для лечения хитов: «1 хит», «2 хита», «30 хитов». */
export const MAGIC_ITEM_HEALING_FORMS: [string, string, string] = [
  'хит',
  'хита',
  'хитов',
];

/** Формы слова для временных хитов: «1 временный хит», «5 временных хитов». */
export const MAGIC_ITEM_TEMP_HEALING_FORMS: [string, string, string] = [
  'временный хит',
  'временных хита',
  'временных хитов',
];

/** Названия строк блока свойств на странице раздела. */
export const MAGIC_ITEM_PROPERTY_LABELS = {
  baseDamage: 'Основной урон',
  weaponProperties: 'Свойства оружия',
  weaponMastery: 'Оружейный приём',
  attack: 'Бонус к атаке',
  damage: 'Бонус к урону',
  armorClass: 'Бонус к КД',
  extraDamage: 'Дополнительно',
  charges: 'Заряды',
  recharge: 'Восстановление',
  chargeCost: 'Расход на применение',
  passive: 'Пассивные свойства',
  traits: 'Свойства',
  focus: 'Заклинательная фокусировка',
  adamantine: 'Адамантиновый',
} as const;

/**
 * Тире блока свойств — короткое. Им же блок заменяет длинное тире в тексте,
 * который пишут руками (пассивные свойства): иначе в соседних строках стояли
 * бы два разных тире.
 */
export const MAGIC_ITEM_PROPERTY_DASH = '–';

/** Длинное тире, которое блок свойств заменяет на своё. */
export const MAGIC_ITEM_PROPERTY_REPLACED_DASH = '—';

/** Свойство или приём оружия: название и слаг статьи глоссария. */
interface MagicItemWeaponTrait {
  label: string;
  glossaryUrl: string;
}

/**
 * Свойства немагической основы по ключам справочника.
 *
 * Своим списком, а не запросом справочника: слага статьи глоссария там нет, а
 * без ссылки название свойства читателю ничего не объясняет.
 */
export const MAGIC_ITEM_WEAPON_PROPERTIES: Record<
  string,
  MagicItemWeaponTrait
> = {
  AMMUNITION: { label: 'Боеприпасы', glossaryUrl: 'ammunition-phb' },
  BURST_FIRE: { label: 'Очередь', glossaryUrl: 'burst-fire-dmg' },
  FINESSE: { label: 'Фехтовальное', glossaryUrl: 'finesse-phb' },
  HEAVY: { label: 'Тяжёлое', glossaryUrl: 'heavy-phb' },
  LIGHT: { label: 'Лёгкое', glossaryUrl: 'light-phb' },
  LOADING: { label: 'Перезарядка', glossaryUrl: 'loading-phb' },
  MAGAZINE: { label: 'Боекомплект', glossaryUrl: 'reload-dmg' },
  RANGE: { label: 'Дистанция', glossaryUrl: 'range-phb' },
  REACH: { label: 'Досягаемость', glossaryUrl: 'reach-phb' },
  THROWN: { label: 'Метательное', glossaryUrl: 'thrown-phb' },
  TWO_HANDED: { label: 'Двуручное', glossaryUrl: 'two-handed-phb' },
  VERSATILE: { label: 'Универсальное', glossaryUrl: 'versatile-phb' },
};

/** Оружейные приёмы немагической основы по ключам справочника. */
export const MAGIC_ITEM_WEAPON_MASTERIES: Record<string, MagicItemWeaponTrait> =
  {
    CLEAVE: { label: 'Прорубание', glossaryUrl: 'cleave-phb' },
    GRAZE: { label: 'Задевание', glossaryUrl: 'graze-phb' },
    NICK: { label: 'Выпад', glossaryUrl: 'nick-phb' },
    PUSH: { label: 'Толкание', glossaryUrl: 'push-phb' },
    SAP: { label: 'Изнурение', glossaryUrl: 'sap-phb' },
    SLOW: { label: 'Замедление', glossaryUrl: 'slow-phb' },
    TOPPLE: { label: 'Опрокидывание', glossaryUrl: 'topple-phb' },
    VEX: { label: 'Подавление', glossaryUrl: 'vex-phb' },
  };

/** Свойства, рядом с которыми книга указывает дистанцию оружия. */
export const MAGIC_ITEM_RANGED_WEAPON_PROPERTIES: Array<string> = [
  'AMMUNITION',
  'RANGE',
  'THROWN',
];

/** Между обычной и предельной дистанцией оружия: «20/60». */
export const MAGIC_ITEM_WEAPON_RANGE_JOINER = '/';

/** Начало подзаголовка магического оружия: «Оружие (булава), редкое». */
export const MAGIC_ITEM_WEAPON_SUBTITLE_PREFIX = 'Оружие';

/** Слова, из которых собираются значения строк блока свойств. */
export const MAGIC_ITEM_PROPERTY_PHRASES = {
  /** Перед уроном двуручного хвата: «1к8 рубящий, двумя руками 1к10 рубящий». */
  versatilePrefix: 'двумя руками ',
  /** Между значениями одной строки. */
  listJoiner: ', ',
  /** Между уроном и теми, кому он достаётся: «2к6 излучение – по нежити». */
  recipientJoiner: ` ${MAGIC_ITEM_PROPERTY_DASH} `,
  /** Перед дистанцией оружия: «метательное (дистанция 20/60)». */
  rangePrefix: ' (дистанция ',
  /** После дистанции оружия. */
  rangeSuffix: ')',
  /** Перед названием основы: «1к6 дробящий (булава)». */
  baseNamePrefix: ' (',
  /** После названия основы. */
  baseNameSuffix: ')',
} as const;
