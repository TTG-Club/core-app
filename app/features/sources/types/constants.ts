/** Маршрут раздела источников в мастерской (база маршрута правки `/workshop/sources/{url}`). */
export const SOURCES_WORKSHOP_ROUTE = '/workshop/sources';

/** Подсказка под полем акронима в форме источника */
export const SOURCE_ACRONYM_HELP =
  'Подставляется из английского названия — можно вписать свой';

/** Подпись кнопки, возвращающей в поле подставленный акроним */
export const SOURCE_ACRONYM_RESTORE_LABEL = 'Собрать из английского названия';

/** Значок той же кнопки */
export const SOURCE_ACRONYM_RESTORE_ICON = 'tabler:refresh';

/** Ключ справочника степеней официальности источника */
export const SOURCE_OFFICIALITIES_DATA_KEY =
  'dictionaries-source-officialities';

/** Подсказка в пустом поле степени официальности */
export const SOURCE_OFFICIALITY_SELECT_PLACEHOLDER =
  'Выбери степень официальности';

/** Ключ справочника категорий источника */
export const SOURCE_CATEGORIES_DATA_KEY = 'dictionaries-source-categories';

/** Подсказка в пустом поле категории */
export const SOURCE_CATEGORY_SELECT_PLACEHOLDER = 'Выбери категорию источника';

/**
 * Поля источника, которые не переносятся в источник, созданный на его основе:
 * аббревиатура обязана быть своей, иначе новый источник совпадёт с исходным в
 * адресах всех своих записей.
 */
export const SOURCE_COPY_RESET_FIELDS: ReadonlyArray<string> = ['acronym'];
