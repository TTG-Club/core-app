import type {
  CellSide,
  DoorKind,
  FurnitureKind,
  RoomKind,
  StairKind,
  TowerShape,
} from './plan-schema';
import type { PlanTheme } from './plan-types';

/** Путь WebSocket совместного редактора плана: `/{bastionId}`. */
export const PLAN_SYNC_PATH = '/bastion-plan-sync';

/** Цвета участников: различимы на светлой и тёмной теме. */
export const PLAN_PRESENCE_COLORS = [
  0xe5484d, 0x3e63dd, 0x30a46c, 0xf76b15, 0x8e4ec6, 0x12a594, 0xd6409f,
  0xa18072,
] as const;

/** Множитель строкового хеша, по которому участнику выбирается цвет. */
export const PLAN_PRESENCE_HASH_MULTIPLIER = 31;

/** Поля состояния присутствия Yjs: кто открыл план и где его указатель. */
export const PLAN_PRESENCE_FIELDS = {
  user: 'user',
  pointer: 'pointer',
} as const;

/** Как часто отправлять положение указателя, мс. */
export const PLAN_POINTER_THROTTLE_MS = 50;

/** Пауза после правки перед автосохранением, мс. */
export const PLAN_AUTOSAVE_DELAY_MS = 1500;

/** Сколько ждать общий документ, прежде чем рисовать без соавторов, мс. */
export const PLAN_SYNC_TIMEOUT_MS = 5000;

/** Запасные цвета холста — если тему прочитать не удалось (SSR, тесты). */
export const PLAN_THEME_FALLBACK: PlanTheme = {
  background: 0x0f141c,
  grid: 0x1f2835,
  gridMajor: 0x2b3545,
  text: 0xe3e8f0,
  muted: 0x9aa6b8,
  accent: 0xc8a24a,
  error: 0xe0806f,
  shade: 0x2b3545,
};

/** CSS-переменные Nuxt UI, из которых берётся тема холста. */
export const PLAN_THEME_VARIABLES: Record<keyof PlanTheme, string> = {
  background: '--ui-bg',
  grid: '--ui-border',
  gridMajor: '--ui-border-accented',
  text: '--ui-text',
  muted: '--ui-text-muted',
  accent: '--ui-primary',
  error: '--ui-error',
  shade: '--ui-bg-accented',
};

/** Цвета темы холста по порядку чтения. */
export const PLAN_THEME_KEYS: ReadonlyArray<keyof PlanTheme> = [
  'background',
  'grid',
  'gridMajor',
  'text',
  'muted',
  'accent',
  'error',
  'shade',
];

/** Атрибуты корня страницы, смена которых меняет тему сайта. */
export const PLAN_THEME_OBSERVED_ATTRIBUTES = [
  'class',
  'data-theme',
  'style',
] as const;

/** Ограничения плана — те же, что проверяет сервер (`PlanRules`). */
export const PLAN_LIMITS = {
  /** Сторона участка в клетках: 200 клеток — 1000 футов. */
  gridSize: 200,
  maxFloors: 10,
  minLevel: -3,
  maxLevel: 9,
  minTowerRadius: 1,
  maxTowerRadius: 25,
  /** Сторона квадратной башни в клетках. */
  minSquareTowerSide: 2,
  maxSquareTowerSide: 50,
  maxStairSide: 10,
  /** Шаг угла проёма в стене башни, градусы. */
  towerAngleStep: 22.5,
  /** Цена клетки защитной стены, зм, и срок постройки, дни. */
  wallCostPerCell: 250,
  wallDaysPerCell: 10,
} as const;

/** Футов в одной клетке. */
export const PLAN_FEET_PER_CELL = 5;
/** Размер клетки на холсте при масштабе 1, пикселей. */
export const PLAN_CELL_PIXELS = 24;
/** Куда смотрит пустой план на старте: немного от угла участка, в клетках. */
export const PLAN_START_FOCUS = { x: 12, y: 12 } as const;
export const PLAN_ZOOM_MIN = 0.25;
export const PLAN_ZOOM_MAX = 4;
export const PLAN_ZOOM_STEP = 1.1;
/** Шаг поворота мебели, градусы. */
export const PLAN_FURNITURE_ROTATION_STEP = 90;

/** Тип данных перетаскивания сооружения из боковой панели на план. */
export const PLAN_FACILITY_DRAG_TYPE = 'application/x-bastion-facility';

/**
 * Предметы готовой комнаты по умолчанию, по адресу сооружения в справочнике:
 * когда в справочнике у сооружения предметы не заданы. Предметы по подписке
 * без неё пропускаются.
 */
export const PLAN_FACILITY_FURNITURE: Record<
  string,
  ReadonlyArray<FurnitureKind>
> = {
  'bedroom': ['BED', 'CHEST', 'WARDROBE', 'RUG', 'CHAIR'],
  'dining-room': ['DINING_TABLE', 'TABLE', 'CHAIR', 'CHAIR', 'CHAIR', 'CHAIR'],
  'parlor': ['RUG', 'SOFA', 'FIREPLACE', 'TABLE', 'CHAIR', 'CHAIR'],
  'courtyard': ['WELL', 'TREE', 'FLOWERBED', 'FLOWERBED'],
  'kitchen': [
    'TABLE',
    'CHAIR',
    'CHAIR',
    'FIREPLACE',
    'PANTRY_RACK',
    'BARREL',
    'CHEST',
  ],
  'storage': ['CHEST', 'CHEST', 'BARREL', 'BARREL', 'PANTRY_RACK', 'WARDROBE'],
  'arcane-study': ['MAGIC_CIRCLE', 'BOOKSHELF', 'TABLE', 'CHAIR', 'CHEST'],
  'armory': ['WEAPON_RACK', 'WEAPON_RACK', 'CHEST', 'WARDROBE'],
  'barrack': ['BED', 'BED', 'BED', 'BED', 'CHEST', 'CHEST', 'WEAPON_RACK'],
  'garden': ['TREE', 'FLOWERBED', 'FLOWERBED', 'WELL'],
  'library': ['BOOKSHELF', 'BOOKSHELF', 'BOOKSHELF', 'TABLE', 'CHAIR', 'CHAIR'],
  'sanctuary': ['ALTAR', 'STATUE', 'RUG', 'CHAIR'],
  'smithy': ['ANVIL', 'WORKBENCH', 'FIREPLACE', 'BARREL', 'CHEST'],
  'storehouse': ['CHEST', 'CHEST', 'BARREL', 'BARREL', 'PANTRY_RACK'],
  'workshop': ['WORKBENCH', 'WORKBENCH', 'TABLE', 'CHAIR', 'CHEST'],
  'gaming-hall': [
    'TABLE',
    'TABLE',
    'CHAIR',
    'CHAIR',
    'CHAIR',
    'CHAIR',
    'BARREL',
  ],
  'greenhouse': ['TREE', 'FLOWERBED', 'FLOWERBED', 'FLOWERBED', 'WELL'],
  'laboratory': ['ALCHEMY_TABLE', 'BOOKSHELF', 'TABLE', 'CHAIR', 'CHEST'],
  'sacristy': ['ALTAR', 'WARDROBE', 'CHEST', 'CHAIR'],
  'scriptorium': ['TABLE', 'TABLE', 'CHAIR', 'CHAIR', 'BOOKSHELF', 'CHEST'],
  'stable': ['BARREL', 'CHEST', 'PANTRY_RACK'],
  'teleportation-circle': ['MAGIC_CIRCLE'],
  'theater': ['RUG', 'SOFA', 'CHAIR', 'CHAIR', 'CHAIR', 'CHAIR'],
  'training-area': ['TRAINING_DUMMY', 'TRAINING_DUMMY', 'WEAPON_RACK', 'CHEST'],
  'trophy-room': ['STATUE', 'TAPESTRY', 'TAPESTRY', 'CHEST', 'RUG'],
  'archive': ['BOOKSHELF', 'BOOKSHELF', 'BOOKSHELF', 'TABLE', 'CHAIR', 'CHEST'],
  'meditation-chamber': ['RUG', 'FOUNTAIN'],
  'menagerie': ['CAGE', 'CAGE', 'CAGE', 'BARREL'],
  'observatory': ['TELESCOPE', 'TABLE', 'CHAIR', 'BOOKSHELF'],
  'pub': [
    'TABLE',
    'TABLE',
    'CHAIR',
    'CHAIR',
    'CHAIR',
    'CHAIR',
    'BARREL',
    'BARREL',
  ],
  'reliquary': ['ALTAR', 'CHEST', 'CHEST', 'STATUE'],
  'demiplane': ['MAGIC_CIRCLE'],
  'guildhall': ['DINING_TABLE', 'TABLE', 'CHAIR', 'CHAIR', 'CHAIR', 'CHEST'],
  'sanctum': ['ALTAR', 'RUG', 'STATUE'],
  'war-room': ['TABLE', 'CHAIR', 'CHAIR', 'CHAIR', 'WEAPON_RACK', 'TAPESTRY'],
};

/** Мебель незнакомого сооружения. */
export const PLAN_FACILITY_FURNITURE_DEFAULT: ReadonlyArray<FurnitureKind> = [
  'TABLE',
  'CHAIR',
  'CHEST',
];

/** Сколько пола готовой комнаты сооружения может занять мебель. */
export const PLAN_FURNITURE_FILL_LIMIT = 0.6;

/** Предметы на полу: лежат под остальной мебелью и не мешают ставить её сверху. */
export const PLAN_FLOOR_FURNITURE: ReadonlyArray<FurnitureKind> = ['RUG'];

/** Повороты предмета при случайной расстановке, градусы. */
export const PLAN_FURNITURE_ROTATIONS: ReadonlyArray<number> = [
  0, 90, 180, 270,
];
/** Не чаще одного шага Ctrl+колесом (поворот мебели, размер лестницы) за столько миллисекунд. */
export const PLAN_WHEEL_ROTATE_MS = 150;

/**
 * Размер мебели в клетках без поворота: ширина по x, глубина по y. Те же
 * числа у сервера (`PlanDocument.FurnitureKind`).
 */
export const PLAN_FURNITURE_SIZES: Record<
  FurnitureKind,
  { width: number; depth: number }
> = {
  TABLE: { width: 2, depth: 1 },
  CHAIR: { width: 1, depth: 1 },
  WARDROBE: { width: 2, depth: 1 },
  SOFA: { width: 2, depth: 1 },
  BED: { width: 1, depth: 2 },
  CHEST: { width: 1, depth: 1 },
  STATUE: { width: 1, depth: 1 },
  FOUNTAIN: { width: 2, depth: 2 },
  ALTAR: { width: 2, depth: 1 },
  THRONE: { width: 1, depth: 1 },
  BOOKSHELF: { width: 2, depth: 1 },
  FIREPLACE: { width: 2, depth: 1 },
  DINING_TABLE: { width: 4, depth: 2 },
  BARREL: { width: 1, depth: 1 },
  PANTRY_RACK: { width: 2, depth: 1 },
  WORKBENCH: { width: 2, depth: 1 },
  ANVIL: { width: 1, depth: 1 },
  ALCHEMY_TABLE: { width: 2, depth: 1 },
  WEAPON_RACK: { width: 2, depth: 1 },
  TRAINING_DUMMY: { width: 1, depth: 1 },
  CAGE: { width: 2, depth: 2 },
  RUG: { width: 3, depth: 2 },
  TAPESTRY: { width: 2, depth: 1 },
  WELL: { width: 1, depth: 1 },
  TREE: { width: 2, depth: 2 },
  FLOWERBED: { width: 2, depth: 1 },
  TELESCOPE: { width: 1, depth: 1 },
  MAGIC_CIRCLE: { width: 3, depth: 3 },
};

/** Сколько шагов отмены хранит редактор. */
export const PLAN_HISTORY_LIMIT = 100;
/** Ширина коридора по умолчанию и варианты, клеток. */
export const PLAN_CORRIDOR_WIDTHS = [1, 2, 3] as const;

/**
 * Насколько близко к ребру или кольцу башни нужно щёлкнуть, чтобы попасть в
 * дверь, окно или колонну, — в долях клетки.
 */
export const PLAN_HIT_TOLERANCE = {
  edge: 0.25,
  tower: 0.6,
  column: 0.35,
} as const;

/**
 * Пропорции элементов карты в долях клетки: толщина стен, размеры дверей и
 * окон, радиус колонны.
 */
export const PLAN_SHAPES = {
  wallWidth: 0.14,
  towerWallWidth: 0.5,
  doorLength: 0.84,
  doorThickness: 0.32,
  /** Косяк двери вдоль стены и толщина створки. */
  doorJamb: 0.14,
  doorLeaf: 0.12,
  /** Сторона замка на створке. */
  doorLock: 0.14,
  /** Кружок потайной двери, доля её толщины. */
  secretDoorShare: 0.8,
  windowLength: 0.8,
  windowThickness: 0.18,
  columnRadius: 0.26,
  stepsPerCell: 3,
} as const;

/**
 * Проёмы в толщинах стены: чуть шире неё, чтобы закрыть линию целиком.
 */
export const PLAN_OPENING_WIDTHS = {
  door: 1.1,
  window: 1.2,
  arch: 1.3,
  /** Столбик арки поперёк стены. */
  archPost: 1.6,
} as const;

/** Винтовая лестница: доли радиуса и наибольшие размеры в клетках. */
export const PLAN_SPIRAL = {
  newel: 0.14,
  newelShare: 0.25,
  /** Радиус дуги со стрелкой. */
  path: 0.62,
  wing: 0.2,
  wingShare: 0.3,
  wingSpread: 0.6,
} as const;

/** Насколько толщина линий скалы падает к краю каймы, доля. */
export const PLAN_ROCK_TAPER = 0.5;

/** Радиус прута решётки, доля клетки. */
export const PLAN_PORTCULLIS_BAR = 0.05;

/** Толщина створки ворот защитной стены, доля клетки. */
export const PLAN_GATE_LEAF = 0.12;

/**
 * Насколько можно сдвинуть указатель с зажатой правой кнопкой, чтобы это
 * считалось щелчком (контекстное меню), а не панорамой, — пикселей экрана.
 */
export const PLAN_CONTEXT_MENU_TOLERANCE = 4;

/**
 * Насколько может дрогнуть палец, чтобы касание осталось касанием, а не
 * мазком, — пикселей экрана.
 */
export const PLAN_TOUCH_TOLERANCE = 8;

/**
 * Сколько касание ждёт второго пальца, прежде чем стать мазком: пальцы
 * щипка ложатся на экран не одновременно, мс.
 */
export const PLAN_TOUCH_HOLD_MS = 120;

/** Долгое нажатие пальцем — добавить к выбору и открыть меню, мс. */
export const PLAN_LONG_PRESS_MS = 500;

/** Инструменты редактора плана. */
export const PLAN_TOOLS = [
  'select',
  'pan',
  'room',
  'tower',
  'corridor',
  'eraser',
  'door',
  'window',
  'stairs',
  'column',
  'wall',
  'furniture',
] as const;

export type PlanTool = (typeof PLAN_TOOLS)[number];

/** Инструменты, которыми можно рисовать; в режиме просмотра их нет. */
export const PLAN_EDIT_TOOLS: ReadonlySet<PlanTool> = new Set(
  PLAN_TOOLS.filter((tool) => tool !== 'pan'),
);

/** Группы инструментов на панели: навигация, пол, детали. */
export const PLAN_TOOL_GROUPS: ReadonlyArray<ReadonlyArray<PlanToolOption>> = [
  [
    {
      tool: 'select',
      icon: 'tabler:pointer',
      label: 'Выбрать и двигать',
      key: 'v',
    },
    { tool: 'pan', icon: 'tabler:hand-stop', label: 'Двигать лист', key: 'h' },
  ],
  [
    { tool: 'room', icon: 'tabler:square', label: 'Комната', key: 'r' },
    {
      tool: 'tower',
      icon: 'tabler:building-castle',
      label: 'Башня',
      key: 't',
    },
    { tool: 'corridor', icon: 'tabler:route', label: 'Коридор', key: 'c' },
    { tool: 'eraser', icon: 'tabler:eraser', label: 'Ластик', key: 'e' },
  ],
  [
    { tool: 'door', icon: 'tabler:door', label: 'Дверь', key: 'd' },
    { tool: 'window', icon: 'tabler:window', label: 'Окно', key: 'w' },
    { tool: 'stairs', icon: 'tabler:stairs', label: 'Лестница', key: 's' },
    { tool: 'column', icon: 'tabler:circle-dot', label: 'Колонна', key: 'o' },
    { tool: 'wall', icon: 'tabler:wall', label: 'Защитная стена', key: 'g' },
    { tool: 'furniture', icon: 'tabler:armchair', label: 'Интерьер', key: 'f' },
  ],
];

/** Инструменты по коду: название и значок выбранного в боковой панели. */
export const PLAN_TOOL_OPTIONS: ReadonlyMap<PlanTool, PlanToolOption> = new Map(
  PLAN_TOOL_GROUPS.flat().map((option) => [option.tool, option]),
);

/** Подсказка к инструменту в боковой панели. */
export const PLAN_TOOL_HINTS: Record<PlanTool, string> = {
  select:
    'Щёлкните объект, чтобы выбрать его; Shift+щелчок добавляет к выбору, рамка с пустого места выбирает всё внутри. Тяните выбранное, чтобы переставить. Delete удаляет выбранное, правая кнопка над несколькими комнатами открывает меню.',
  pan: 'Тяните лист. Колесо — масштаб.',
  room: 'Тяните прямоугольник. Если начать внутри выбранной комнаты, она расширится.',
  tower: 'Тяните от центра башни наружу. Форму выбирают на кнопке «Башня».',
  corridor:
    'Ведите по клеткам. Коридор, начатый на другом коридоре, продолжает его.',
  eraser:
    'Щёлкните дверь, окно, колонну или лестницу, чтобы убрать их; ведите по клеткам, чтобы стереть пол.',
  door: 'Щёлкните по стене или по кольцу башни. Повторный щелчок по двери меняет её вид. На защитной стене дверь становится воротами: ведите вдоль стены, чтобы сделать их шире, щелчок по воротам закладывает проём.',
  window: 'Щёлкните по стене или по кольцу башни.',
  stairs:
    'Щёлкните клетку или тяните в сторону подъёма: рамка задаёт длину и ширину. Щелчок внутри башни ставит винтовую лестницу, Ctrl+колесо меняет её размер.',
  column: 'Щёлкните в центр клетки или на пересечение линий сетки.',
  wall: 'Ведите по клеткам снаружи комнат первого этажа. Ворота ставит инструмент «Дверь».',
  furniture:
    'Выберите предмет на кнопке «Интерьер». Ctrl+колесо или R поворачивают его до установки. Стоящий предмет можно перетащить, щелчок по нему поворачивает его.',
};

/**
 * Подсказки инструментов на сенсорном экране там, где они отличаются от
 * мышиных: нет Shift, правой кнопки и колеса.
 */
export const PLAN_TOUCH_TOOL_HINTS: Partial<Record<PlanTool, string>> = {
  select:
    'Коснитесь объекта, чтобы выбрать его; долгое нажатие добавляет к выбору и открывает меню. Тяните выбранное, чтобы переставить. Два пальца двигают и масштабируют план.',
  pan: 'Тяните лист пальцем, двумя пальцами — масштаб.',
  furniture:
    'Выберите предмет на кнопке «Интерьер», поверните его в настройках инструмента. Стоящий предмет можно перетащить, касание поворачивает его. Два пальца двигают и масштабируют план.',
};

export const ROOM_KIND_LABELS: Record<RoomKind, string> = {
  ROOM: 'Комната',
  CORRIDOR: 'Коридор',
  COURTYARD: 'Двор',
  TOWER: 'Круглая башня',
  SQUARE_TOWER: 'Квадратная башня',
};

export const TOWER_SHAPE_LABELS: Record<TowerShape, string> = {
  ROUND: 'Круглая',
  SQUARE: 'Квадратная',
  PENTAGON: 'Пятиугольная',
  OCTAGON: 'Восьмиугольная',
};

/** Вид башни в названии новой башни и в карточке комнаты. */
export const TOWER_SHAPE_ROOM_LABELS: Record<TowerShape, string> = {
  ROUND: 'Круглая башня',
  SQUARE: 'Квадратная башня',
  PENTAGON: 'Пятиугольная башня',
  OCTAGON: 'Восьмиугольная башня',
};

export const TOWER_SHAPE_ICONS: Record<TowerShape, string> = {
  ROUND: 'tabler:circle',
  SQUARE: 'tabler:square',
  PENTAGON: 'tabler:pentagon',
  OCTAGON: 'tabler:octagon',
};

/** Число сторон многоугольной башни; круглой и квадратной здесь нет. */
export const TOWER_SHAPE_SIDES: Partial<Record<TowerShape, number>> = {
  PENTAGON: 5,
  OCTAGON: 8,
};

/** Виды, между которыми можно переключить нарисованную на сетке комнату. */
export const GRID_ROOM_KINDS: ReadonlyArray<RoomKind> = [
  'ROOM',
  'CORRIDOR',
  'COURTYARD',
];

export const DOOR_KIND_LABELS: Record<DoorKind, string> = {
  DOOR: 'Дверь',
  LOCKED: 'Запертая',
  SECRET: 'Потайная',
  PORTCULLIS: 'Решётка',
  ARCH: 'Проём',
};

export const FURNITURE_KIND_LABELS: Record<FurnitureKind, string> = {
  TABLE: 'Стол',
  CHAIR: 'Стул',
  WARDROBE: 'Шкаф',
  SOFA: 'Диван',
  BED: 'Кровать',
  CHEST: 'Сундук',
  STATUE: 'Статуя',
  FOUNTAIN: 'Фонтан',
  ALTAR: 'Алтарь',
  THRONE: 'Трон',
  BOOKSHELF: 'Книжный стеллаж',
  FIREPLACE: 'Камин',
  DINING_TABLE: 'Обеденный стол',
  BARREL: 'Бочка',
  PANTRY_RACK: 'Стеллаж кладовой',
  WORKBENCH: 'Верстак',
  ANVIL: 'Наковальня',
  ALCHEMY_TABLE: 'Алхимический стол',
  WEAPON_RACK: 'Оружейная стойка',
  TRAINING_DUMMY: 'Манекен',
  CAGE: 'Клетка',
  RUG: 'Ковёр',
  TAPESTRY: 'Гобелен',
  WELL: 'Колодец',
  TREE: 'Дерево',
  FLOWERBED: 'Клумба',
  TELESCOPE: 'Телескоп',
  MAGIC_CIRCLE: 'Магический круг',
};

export const FURNITURE_KIND_ICONS: Record<FurnitureKind, string> = {
  TABLE: 'tabler:table',
  CHAIR: 'tabler:chair-director',
  WARDROBE: 'tabler:layout-columns',
  SOFA: 'tabler:sofa',
  BED: 'tabler:bed',
  CHEST: 'tabler:box',
  STATUE: 'tabler:building-monument',
  FOUNTAIN: 'tabler:fountain',
  ALTAR: 'tabler:candle',
  THRONE: 'tabler:crown',
  BOOKSHELF: 'tabler:books',
  FIREPLACE: 'tabler:flame',
  DINING_TABLE: 'tabler:tools-kitchen-2',
  BARREL: 'tabler:barrel',
  PANTRY_RACK: 'tabler:packages',
  WORKBENCH: 'tabler:hammer',
  ANVIL: 'tabler:tools',
  ALCHEMY_TABLE: 'tabler:flask',
  WEAPON_RACK: 'tabler:sword',
  TRAINING_DUMMY: 'tabler:target',
  CAGE: 'tabler:border-all',
  RUG: 'tabler:rectangle',
  TAPESTRY: 'tabler:flag',
  WELL: 'tabler:bucket',
  TREE: 'tabler:tree',
  FLOWERBED: 'tabler:flower',
  TELESCOPE: 'tabler:telescope',
  MAGIC_CIRCLE: 'tabler:pentagram',
};

export const STAIR_KIND_LABELS: Record<StairKind, string> = {
  STRAIGHT: 'Прямая',
  SPIRAL: 'Винтовая',
};

export const STAIR_KIND_ICONS: Record<StairKind, string> = {
  STRAIGHT: 'tabler:stairs',
  SPIRAL: 'tabler:spiral',
};

/** Куда ведёт новая лестница: на ближайший этаж выше или ниже. */
export const STAIR_TARGETS = ['up', 'down'] as const;

export type StairTarget = (typeof STAIR_TARGETS)[number];

export const STAIR_TARGET_LABELS: Record<StairTarget, string> = {
  up: 'Вверх',
  down: 'Вниз',
};

export const DIRECTION_ICONS: Record<CellSide, string> = {
  N: 'tabler:arrow-up',
  E: 'tabler:arrow-right',
  S: 'tabler:arrow-down',
  W: 'tabler:arrow-left',
};

export const DIRECTION_LABELS: Record<CellSide, string> = {
  N: 'Подъём на север',
  E: 'Подъём на восток',
  S: 'Подъём на юг',
  W: 'Подъём на запад',
};

/** Этаж, на котором стоит защитная стена и считаются ворота. */
export const PLAN_GROUND_LEVEL = 0;

/** Шаг размера винтовой лестницы, клеток: так она остаётся по центру башни. */
export const PLAN_SPIRAL_SIZE_STEP = 2;

/** Наименьшая сторона винтовой лестницы, клеток. */
export const PLAN_SPIRAL_MIN_SIDE = 1;

/** Клавиши редактора помимо клавиш инструментов. */
export const PLAN_HOTKEYS = {
  /** С Ctrl или Cmd — отмена, вместе с Shift — повтор. */
  undo: 'z',
  /** Поворот предмета, который ставит инструмент мебели. */
  rotate: 'r',
} as const;

/** Кнопка инструмента на панели. */
export interface PlanToolOption {
  tool: PlanTool;
  icon: string;
  label: string;
  key: string;
}

/** Цвет и вид кнопки выбора. */
export interface PlanButtonLook {
  color: 'primary' | 'neutral';
  variant: 'solid' | 'soft' | 'outline' | 'ghost';
}

/**
 * Как выглядят кнопки выбора: выбранная подсвечена. `choice` — настройки
 * инструмента, `tool` — инструменты на панели, `panel` — формы башни и
 * предметы во всплывающих панелях.
 */
export const PLAN_BUTTON_LOOKS: Record<
  'choice' | 'tool' | 'panel',
  Record<'active' | 'idle', PlanButtonLook>
> = {
  choice: {
    active: { color: 'primary', variant: 'solid' },
    idle: { color: 'neutral', variant: 'outline' },
  },
  tool: {
    active: { color: 'primary', variant: 'solid' },
    idle: { color: 'neutral', variant: 'ghost' },
  },
  panel: {
    active: { color: 'primary', variant: 'soft' },
    idle: { color: 'neutral', variant: 'ghost' },
  },
};

/** Подсказки клавиш на кнопках отмены и повтора. */
export const PLAN_HISTORY_KBDS = {
  undo: ['meta', PLAN_HOTKEYS.undo],
  redo: ['meta', 'shift', PLAN_HOTKEYS.undo],
} as const;

/** Медиазапрос пальца вместо мыши: подсказки без Shift, правой кнопки и колеса. */
export const PLAN_COARSE_POINTER_QUERY = '(pointer: coarse)';

/** Кнопки мыши, которыми двигают холст (`PointerEvent.button`). */
export const PLAN_PAN_MOUSE_BUTTONS: ReadonlyArray<number> = [1, 2];

/** Локаль чисел в подписях редактора. */
export const PLAN_NUMBER_LOCALE = 'ru-RU';

/** Значение пункта «без сооружения»: у USelect пустое значение не выбирается. */
export const PLAN_NO_FACILITY = 'none';

/** Начертание подписей на холсте. */
export const PLAN_CANVAS_TEXT = {
  boldWeight: '700',
  regularWeight: '400',
  /** Обводка цветом фона, чтобы подпись читалась поверх линий, пикселей. */
  strokeWidth: 3,
} as const;

/** Прозрачность слоёв холста. */
export const PLAN_ALPHA = {
  grid: 0.6,
  /** Штриховка стен башни. */
  hatch: 0.7,
  /** Штриховка сплошных клеток защитной стены. */
  solidHatch: 0.6,
  /** Заливка защитной стены и пунктир этажа ниже. */
  shade: 0.5,
  /** Подложка ворот поверх штриховки стены. */
  gateBackground: 0.9,
  /** Выбранная комната и выбранные объекты. */
  selected: 0.16,
  /** Пол комнаты цветом её сооружения. */
  facilityTint: 0.14,
  /** Набросок комнаты или башни, пока жест не закончен. */
  preview: 0.15,
  /** Клетки, куда переедут перетаскиваемые объекты. */
  moveGhost: 0.25,
  /** Клетка под указателем. */
  hover: 0.8,
} as const;

/**
 * Толщина линий холста в экранных пикселях: множитель `hairline`, чтобы
 * толщина не зависела от масштаба.
 */
export const PLAN_STROKE = {
  window: 1.3,
  /** Лестницы, мебель и пунктир прибывающих лестниц. */
  detail: 1.4,
  medium: 1.5,
  spiralArrow: 1.6,
  outline: 2,
  /** Обвод стен башни. */
  wall: 2.5,
  bold: 3,
} as const;

/**
 * Рисунок «тушью», как на картах подземелий: скала вокруг помещений, тени стен
 * и плиты пола. Размеры — в клетках.
 */
export const PLAN_INK = {
  /** Расстояние между пучками штрихов скалы и случайный сдвиг, доля шага. */
  tuftStep: 1.1,
  tuftJitter: 0.8,
  /** Штрихов в пучке, расстояние между ними и наибольшая половина длины. */
  tuftStrokes: 9,
  tuftGap: 0.2,
  tuftReach: 1.1,
  /** Зазор до соседнего пучка и насколько гуляют концы штрихов. */
  tuftInset: 0.03,
  tuftRagged: 0.14,
  /** Разброс длины чёрточек и промежутков, доля. */
  dashRagged: 0.6,
  dashGapRagged: 0.8,
  /** Ширина каймы скалы: на этом расстоянии от стены штрихи тают совсем. */
  rockDepth: 1,
  /** Доля каймы у самой стены, где штрихи ещё сплошные. */
  rockSolid: 0.3,
  /** Чёрточка, на которые распадается штрих: у стены и у края каймы. */
  rockDash: [0.3, 0.05],
  /** Промежуток между чёрточками у края каймы; у стены его нет. */
  rockDashGap: 0.14,
  /** Ступеней таяния от стены к краю каймы. */
  rockTones: 8,
  /** Тень стен: ширина полосы и шаг штрихов. */
  shadeDepth: 0.34,
  shadeStep: 0.09,
  /** Тень предметов и колонн. */
  objectShade: 0.13,
  /** Короче этого штрих не рисуется. */
  minStroke: 0.03,
  /** Сторон у многоугольника вместо овала. */
  ellipseSides: 48,
  /** Тонкая линия снаружи стены: отступ от неё. */
  contourGap: 0.07,
  /** Плита пола: сторон клетки и сколько оттенков. */
  slabSize: 2,
  slabTones: 4,
  /** Мазков кисти на клетку пола и их угол, радианы. */
  brushStrokes: 3,
  brushAngle: -0.5,
  /** Длина мазка: наименьшая и наибольшая. */
  brushLength: [0.3, 0.8],
} as const;

/** Пучок травы во дворе, доли клетки. */
export const PLAN_GRASS = {
  /** Где в клетке растёт пучок: отступ от угла и разброс. */
  left: 0.2,
  spreadX: 0.6,
  top: 0.4,
  spreadY: 0.45,
  /** Наклон травинок и их высота. */
  leans: [-0.1, 0, 0.1],
  height: 0.2,
  /** Во сколько раз верх травинки отклонён сильнее, чем корень. */
  rootLean: 0.5,
  tipLean: 1.4,
} as const;

/**
 * Номера случайных величин рисунка: у каждой свой, иначе сдвиг пучка и его
 * угол оказались бы связаны. Величины со списком занимают подряд несколько
 * номеров, поэтому между ними оставлен запас.
 */
export const PLAN_INK_NOISE = {
  tuftX: 0,
  tuftY: 1,
  tuftAngle: 2,
  slabShift: 5,
  slabTone: 6,
  grassX: 7,
  grassY: 8,
  strokeStart: 10,
  strokeEnd: 30,
  brushLength: 40,
  brushX: 50,
  brushY: 60,
} as const;

/** Толщина линий рисунка тушью, в клетках: он масштабируется вместе с планом. */
export const PLAN_INK_WIDTH = {
  /** У стены; к краю каймы линия тоньше вдвое. */
  rock: 0.05,
  shade: 0.022,
  contour: 0.025,
  slab: 0.02,
  brush: 0.05,
  grass: 0.03,
} as const;

/** Прозрачность линий рисунка тушью. */
export const PLAN_INK_ALPHA = {
  rock: 0.6,
  shade: 0.5,
  contour: 0.75,
  slab: 0.14,
  brush: 0.045,
  grass: 0.35,
} as const;

/** Сколько цвета линий подмешано в цвет листа, 0–1. */
export const PLAN_INK_MIX = {
  /** Земля двора. */
  yard: 0.035,
  floor: 0.13,
  /** Разброс оттенка плит пола. */
  slab: 0.075,
  object: 0.24,
  /** Сколько акцента в створке двери. */
  door: 0.45,
} as const;

/** Поиск места для подписи комнаты. */
export const PLAN_LABEL_PLACEMENT = {
  /** Шаг точек, которые пробует подпись, доля клетки. */
  step: 0.5,
  /** Отступ от стены, клеток. */
  inset: 0.08,
  /** Во сколько раз уменьшать подпись, если ей не хватает места. */
  shrinks: [1, 0.85, 0.7],
  /** Перекрытие в клетках, которое ещё не заметно. */
  tolerance: 0.01,
  /** Надбавка к перекрытию, если подпись шире комнаты: хуже любой мебели. */
  oversized: 1000,
} as const;

/** Вторая строка подписи не мельче этого, экранных пикселей. */
export const PLAN_LABEL_MIN_SIZE = 9;

/** План на старте: поля вокруг него в клетках и наибольший масштаб. */
export const PLAN_START_VIEW = { margin: 2, maxZoom: 2 } as const;

/** Заметная линия сетки — каждые столько клеток (25 футов). */
export const PLAN_GRID_MAJOR_STEP = 5;

/** Наименьшая толщина стены на экране при любом масштабе, пикселей. */
export const PLAN_WALL_MIN_PIXELS = 3;

/** Отступ лестницы от края её рамки, доля клетки. */
export const PLAN_STAIR_INSET = 0.08;

/** Стрелка подъёма прямой лестницы: доля длины и размер крыльев в клетках. */
export const PLAN_STAIR_ARROW = { reach: 0.7, wing: 0.18 } as const;

/** Отступ подписи «Вверх/Вниз» от лестницы, клеток. */
export const PLAN_STAIR_LABEL_OFFSET = {
  /** Под винтовой лестницей. */
  spiral: 0.35,
  alongX: 0.6,
  alongY: 0.4,
} as const;

/** Решётка ворот: сколько прутьев и отступ крайних от края проёма, доля клетки. */
export const PLAN_PORTCULLIS_BARS = 5;
export const PLAN_PORTCULLIS_INSET = 0.08;

/** Межстрочный интервал второй строки подписи комнаты. */
export const PLAN_LABEL_LINE_HEIGHT = 1.3;

/** Указатель соавтора: радиус точки и отступ имени, экранных пикселей. */
export const PLAN_CURSOR = { dotRadius: 5, nameOffset: 20 } as const;

/** Подсветка двери или окна под указателем, доли клетки. */
export const PLAN_HOVER = {
  /** Кольцо проёма в стене башни. */
  ringRadius: 0.4,
  markerLength: 0.8,
  markerThickness: 0.2,
} as const;

/**
 * Цвета сооружений в списке и метки на холсте. Холст рисует WebGL, CSS-токены
 * туда не доходят, поэтому палитра задана числами; подобраны так, чтобы
 * читаться и на светлом, и на тёмном фоне.
 */
export const PLAN_FACILITY_COLORS = [
  0x5b8def, 0xd9a441, 0x5fb37a, 0xc2645a, 0x9b6fd1, 0x3fb0b8, 0xd07cb0,
  0x8a9a5b, 0xe07b39, 0x6c7fd8,
] as const;

export const PLAN_LABELS = {
  title: 'План бастиона',
  open: 'План бастиона',
  back: 'К бастиону',
  save: 'Сохранить',
  saveError: 'Не удалось сохранить план',
  loadError: 'Не удалось загрузить план',
  unsaved: 'Не сохранено',
  saving: 'Сохраняю…',
  allSaved: 'Сохранено',
  offline: 'Нет связи',
  offlineHint: 'Соавторы не видят правок, пока связь не вернётся',
  participants: 'Сейчас рисуют',
  readOnly: 'Только просмотр',
  undo: 'Отменить',
  redo: 'Повторить',
  zoomIn: 'Крупнее',
  zoomOut: 'Мельче',
  centerPlan: 'Центрировать',
  level: 'Этаж',
  levelsMenu: 'Добавить или убрать этаж',
  addLevelUp: 'Добавить этаж выше',
  addLevelDown: 'Добавить подвал',
  removeLevel: 'Убрать этаж',
  removeLevelHint: 'Убрать можно только пустой крайний этаж',
  levelLabel: '{floor} этаж',
  basementLabel: 'Подвал {depth}',
  rooms: 'Комнаты этажа',
  noRooms: 'На этаже пусто. Нарисуйте комнату (R) или башню (T).',
  roomName: 'Название',
  roomKind: 'Вид',
  roomFacility: 'Сооружение',
  noFacility: 'Без сооружения',
  roomArea: '{cells} кл. · {feet} кв. фт.',
  roomCells: '{cells} кл.',
  removeRoom: 'Удалить',
  removeSelected: 'Удалить',
  mergeRooms: 'Объединить',
  mergeRoomsHint: 'Башни и комнаты разных этажей не объединяются',
  facilities: 'Сооружения',
  facilityOption: '{name} · {area}',
  pageTitle: '{title}: {name}',
  noFacilities:
    'У персонажей ещё нет сооружений — выберите их на странице бастиона.',
  area: '{used} / {max}',
  areaLabel: '{used} / {max} кл.',
  doorKind: 'Вид двери',
  premiumFurniture: 'По подписке',
  premiumFurnitureLocked:
    'По подписке: доступно, когда подписка есть у владельца бастиона',
  furnitureRotation: 'Поворот',
  rotateFurniture: 'Повернуть (R, Ctrl+колесо)',
  degrees: '{degrees}°',
  stairKind: 'Вид лестницы',
  spiralHint: 'Щёлкните внутри башни — лестница займёт её середину.',
  spiralSize: 'Размер винтовой лестницы',
  spiralSizeAuto: 'Наибольший',
  spiralSizeHint: 'Ctrl+колесо над башней меняет размер.',
  spiralSmaller: 'Меньше',
  spiralLarger: 'Больше',
  squareTowerHint:
    'Тяните квадрат от угла башни. Форму выбирают на кнопке «Башня».',
  stairTarget: 'Куда ведёт',
  stairDirection: 'Подъём при щелчке',
  stairNoTarget: 'Нет этажа выше или ниже — добавьте его.',
  stairLeadsTo: 'Ведёт на: {level}',
  stairUp: 'Вверх',
  stairDown: 'Вниз',
  secretDoorMark: 'С',
  corridorWidth: 'Ширина коридора',
  feet: '{feet} фт.',
  rectangleSize: '{width}×{height} фт.',
  walls: 'Защитная стена',
  wallsSummary: '{cells} кл. · {cost} зм · {days} дн. постройки',
  wallsGroundOnly: 'Защитная стена строится только на первом этаже.',
  facilityDragHint:
    'Перетащите сооружение на план или коснитесь его, а потом места на плане: появится комната его размера с мебелью.',
  facilityPlaceHint:
    'Коснитесь плана там, где встанет «{name}». Повторное касание сооружения в списке отменяет.',
  stairsNeedLevel: 'Лестница ведёт на другой этаж: сначала добавьте этаж.',
  wallsBlocks: 'Блоков стены: {placed} из {limit}',
  wallsLimitReached:
    'Все купленные блоки стены уже стоят на плане. Купите ещё блоки в бастионе.',
  wallsNoBlocks:
    'Блоки защитной стены ещё не куплены. Купите их в бастионе, чтобы поставить стену.',
  wallsOverLimit:
    'На плане больше блоков стены, чем куплено. Уберите лишние ластиком.',
  wallsEnclosed:
    'Бастион полностью окружён стеной: при атаке бросается на 2 кубика меньше.',
  wallsOpen: 'Стена не замыкает бастион: до комнат можно дойти снаружи.',
  newRoom: '{kind} {number}',
} as const;

/**
 * Вкладки боковой панели: комнаты этажа и сооружения. Вместе список не
 * помещался в панель.
 */
export const PLAN_SIDE_TABS = [
  { label: PLAN_LABELS.rooms, value: 'rooms', slot: 'rooms' },
  { label: PLAN_LABELS.facilities, value: 'facilities', slot: 'facilities' },
] as const;

export type PlanSideTab = (typeof PLAN_SIDE_TABS)[number]['value'];

/** Вкладка боковой панели при открытии редактора. */
export const PLAN_DEFAULT_SIDE_TAB: PlanSideTab = 'rooms';
