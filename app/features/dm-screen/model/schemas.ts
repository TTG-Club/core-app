import * as z from 'zod';

/**
 * Окно ширмы: запись сайта или заметка, её место, размер, слой,
 * свёрнутость и закреплённость. В таком виде окна лежат и в браузере, и на
 * сервере.
 */
export const screenWindowSchema = z.object({
  id: z.string().min(1),
  /** Адрес записи на сайте либо путь заметки (`note:…`). */
  path: z.string().min(1),
  title: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  /** Чем больше, тем выше окно среди остальных. */
  layer: z.number().int(),
  isMinimized: z.boolean(),
  /**
   * Окно закреплено: его не двигают и не растягивают ни руками, ни сеткой,
   * ни общими границами. Окна, сохранённые до появления замка, — открыты.
   */
  isLocked: z.boolean().default(false),
  /** Текст заметки в хранимой разметке; у записей сайта его нет. */
  content: z.string().nullish(),
});

export type ScreenWindow = z.infer<typeof screenWindowSchema>;

export const screenWindowListSchema = z.array(screenWindowSchema);

/** Ширма пользователя с сервера. */
export const screenStateSchema = z.object({
  windows: screenWindowListSchema,
  updatedAt: z.string().nullish(),
});

export type ScreenState = z.infer<typeof screenStateSchema>;

/**
 * Обзор ширмы: какая точка бесконечного поля стоит в левом верхнем углу
 * холста и во сколько раз поле уменьшено. Хранится в браузере.
 */
export const screenViewSchema = z.object({
  x: z.number(),
  y: z.number(),
  /** Масштаб: `1` — как есть, меньше — поле отдалено. */
  zoom: z.number().positive(),
});

export type ScreenView = z.infer<typeof screenViewSchema>;

/** Сторона окна или области: к её середине крепится линия соединения. */
export const screenSideSchema = z.enum(['top', 'right', 'bottom', 'left']);

export type ScreenSide = z.infer<typeof screenSideSchema>;

/** Стиль линии соединения: сплошная, штрихи или точки. */
export const screenLinkStyleSchema = z.enum(['solid', 'dashed', 'dotted']);

export type ScreenLinkStyle = z.infer<typeof screenLinkStyleSchema>;

/** Цвет линии соединения: один из цветов темы сайта. */
export const screenLinkColorSchema = z.enum([
  'neutral',
  'primary',
  'secondary',
  'success',
  'info',
  'warning',
  'error',
]);

export type ScreenLinkColor = z.infer<typeof screenLinkColorSchema>;

/**
 * Части пути соединения по порядку: откуда (запись и сторона), куда (запись
 * и сторона), стиль и цвет линии.
 */
export const screenLinkPartsSchema = z.tuple([
  z.string().min(1),
  screenSideSchema,
  z.string().min(1),
  screenSideSchema,
  screenLinkStyleSchema,
  screenLinkColorSchema,
]);

/** Из загруженной записи окну нужно только название. */
export const screenEntryNameSchema = z.object({
  name: z.union([z.string(), z.object({ rus: z.string() })]),
});

/** Ответ поиска по сайту: из записи нужны адрес, раздел и название. */
export const screenSearchResponseSchema = z.object({
  items: z.array(
    z.object({
      url: z.string(),
      type: z.string(),
      name: z.object({ rus: z.string(), eng: z.string().nullish() }),
    }),
  ),
});

export type ScreenSearchResponse = z.infer<typeof screenSearchResponseSchema>;

/** Где показывать панель раскладок, пока окно тащат: сверху, снизу, нигде. */
export const screenPickerPlacementSchema = z.enum(['top', 'bottom', 'hidden']);

export type ScreenPickerPlacement = z.infer<typeof screenPickerPlacementSchema>;
