import type { CATALOG_PICKER_SECTIONS } from '~ui/select';

/** Раздел окна выбора записей каталога. */
type CatalogPickerKey = keyof typeof CATALOG_PICKER_SECTIONS;

/** Чем выбирать основу записи: раздел окна для записи и для подзаписи. */
interface BaseVersionPicker {
  /** Раздел окна для записи верхнего уровня. */
  entry: CatalogPickerKey;
  /** Раздел окна для подзаписи (подкласс, происхождение); нет — как у записи. */
  child?: CatalogPickerKey;
}

/**
 * Окно выбора основы по разделу мастерской. Основа — запись того же раздела:
 * подкласс основан на подклассе, происхождение на происхождении. У глоссария и
 * бастионов окна выбора нет — основу там вписывают адресом.
 */
export const EDITOR_BASE_VERSION_PICKERS: Readonly<
  Partial<Record<string, BaseVersionPicker>>
> = {
  'backgrounds': { entry: 'backgrounds' },
  'bestiary': { entry: 'creatures' },
  'classes': { entry: 'classes', child: 'subclasses' },
  'feats': { entry: 'feats' },
  'items': { entry: 'items' },
  'magic-items': { entry: 'magicItems' },
  'species': { entry: 'species', child: 'lineages' },
  'spells': { entry: 'spells' },
};

/** Подписи поля «Основана на». */
export const EDITOR_BASE_VERSION_LABELS = {
  label: 'Основана на',
  help: 'Запись из другого источника, версией которой является эта: на странице записи они переключаются бейджами источников',
  placeholder: 'Выбери запись-основу',
  urlPlaceholder: 'Адрес записи-основы',
} as const;
