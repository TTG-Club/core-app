import { HOME_HERO_WINTER_STATE_KEY, isHomeHeroWinter } from '../model';

/**
 * Зимняя ли сейчас карта в шапке главной. Решает сервер по своей дате, клиент
 * берёт его ответ из `useState`: иначе на стыке сезонов часы посетителя дали бы
 * другую разметку и расхождение при гидратации.
 *
 * Картинку меняет только CSS-класс шапки: браузер качает фон того сезона,
 * который показан, второй рисунок не грузится.
 *
 * @returns флаг зимнего сезона
 */
export function useHomeHeroWinter(): Readonly<Ref<boolean>> {
  return readonly(
    useState(HOME_HERO_WINTER_STATE_KEY, () => isHomeHeroWinter(new Date())),
  );
}
