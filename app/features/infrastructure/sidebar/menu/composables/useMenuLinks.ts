import type { Role } from '~/shared/types';

import type { MenuItem, MenuLink } from '../model';

import { MENU_EXTERNAL_ICON } from '../model';

/**
 * Пункты меню, готовые к выводу: без закрытых посетителю, с адресом и
 * пометкой внешней ссылки.
 *
 * Пункты с `roles` видны только обладателям роли, с `enabledRoles` — видны
 * всем, но закрыты без подходящей роли.
 *
 * @param menuItems пункты раздела меню
 */
export function useMenuLinks(
  menuItems: MaybeRefOrGetter<Array<MenuItem>>,
): ComputedRef<Array<MenuLink>> {
  const { user } = useUser();

  const { oldSiteUrl } = useRuntimeConfig().public;

  /**
   * Адрес пункта: сайту другой редакции — origin из конфига, остальным свой.
   *
   * @param menuItem пункт меню
   */
  function resolveHref(menuItem: MenuItem): string {
    return menuItem.legacySite
      ? `${oldSiteUrl}${menuItem.href}`
      : menuItem.href;
  }

  /**
   * Есть ли у посетителя хотя бы одна из ролей.
   *
   * @param roles подходящие роли
   */
  function hasAnyRole(roles: Array<Role>): boolean {
    return roles.some((role) => user.value?.roles.includes(role));
  }

  return computed(() =>
    toValue(menuItems)
      .filter(
        (menuItem) =>
          !Array.isArray(menuItem.roles) || hasAnyRole(menuItem.roles),
      )
      .map((menuItem) => {
        const disabled =
          menuItem.disabled
          || (Array.isArray(menuItem.enabledRoles)
            && !hasAnyRole(menuItem.enabledRoles));

        return {
          ...menuItem,
          disabled,
          key: menuItem.action || menuItem.href,
          // У пункта-действия адреса нет: он остаётся кнопкой. Закрытый раздел
          // тоже без адреса, иначе его заглушка «/» подсвечивалась бы на главной.
          to: menuItem.action || disabled ? undefined : resolveHref(menuItem),
          trailingIcon: menuItem.external ? MENU_EXTERNAL_ICON : undefined,
        };
      }),
  );
}
