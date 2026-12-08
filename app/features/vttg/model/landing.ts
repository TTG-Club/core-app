import type { ButtonProps } from '@nuxt/ui';

import type { VttgHeading, VttgResourceLink } from './types';

import { VTTG_EULA_ROUTE } from '#shared/consts';
import {
  VTTG_DOCS_ICON,
  VTTG_DOCS_MENU_LABEL,
  VTTG_EULA_ICON,
  VTTG_EULA_MENU_LABEL,
} from '~vttg-docs/model';

import { VTTG_FAQ_REQUIREMENTS_ENTRY_ID } from './faq';
import {
  VTTG_FAQ_ICON,
  VTTG_FAQ_PAGE,
  VTTG_MODULES_CATALOG_ICON,
  VTTG_MODULES_CATALOG_PATH,
  VTTG_PASSWORD_RESET_ICON,
  VTTG_PASSWORD_RESET_PAGE,
  VTTG_PASSWORD_RESET_PATH,
  VTTG_SUBSCRIPTION_ICON,
  VTTG_SUBSCRIPTION_NAVIGATION_LABEL,
  VTTG_SUBSCRIPTION_PATH,
} from './navigation';

/**
 * Ссылка на системные требования рядом с кнопкой «Скачать»: ведёт к вопросу
 * о требованиях на странице частых вопросов и раскрывает его.
 */
export const VTTG_DOWNLOAD_REQUIREMENTS_LINK: ButtonProps = {
  label: 'Системные требования',
  icon: 'tabler:cpu',
  to: `${VTTG_FAQ_PAGE.path}#${VTTG_FAQ_REQUIREMENTS_ENTRY_ID}`,
  color: 'neutral',
  variant: 'ghost',
  size: 'xl',
};

export const VTTG_RESOURCES_HEADING: VttgHeading = {
  title: 'Полезные страницы',
  subtitle: 'Ответы, инструкции и всё, что пригодится Мастеру',
};

/**
 * Страницы раздела VTTG на лендинге. Адрес документации подставляется на
 * странице: он зависит от канала, открытого посетителю.
 */
export const VTTG_RESOURCES: VttgResourceLink[] = [
  {
    title: VTTG_FAQ_PAGE.title,
    description:
      'Сколько стоит, как позвать игроков, где хранятся миры и какие нужны системные требования.',
    icon: VTTG_FAQ_ICON,
    to: VTTG_FAQ_PAGE.path,
  },
  {
    title: VTTG_DOCS_MENU_LABEL,
    description:
      'Возможности приложения, а для авторов систем и модулей — API, манифесты и примеры.',
    icon: VTTG_DOCS_ICON,
    isDocs: true,
  },
  {
    title: 'Каталог модулей',
    description:
      'Одобренные модули сообщества, которые можно поставить на свой стол.',
    icon: VTTG_MODULES_CATALOG_ICON,
    to: VTTG_MODULES_CATALOG_PATH,
  },
  {
    title: VTTG_SUBSCRIPTION_NAVIGATION_LABEL,
    description:
      'Автоматизация всего контента и подключение игроков без белого IP.',
    icon: VTTG_SUBSCRIPTION_ICON,
    to: VTTG_SUBSCRIPTION_PATH,
  },
  {
    title: VTTG_PASSWORD_RESET_PAGE.title,
    description: 'Пошаговая инструкция на случай, если пароль забыт.',
    icon: VTTG_PASSWORD_RESET_ICON,
    to: VTTG_PASSWORD_RESET_PATH,
  },
  {
    title: VTTG_EULA_MENU_LABEL,
    description: 'Условия, на которых можно пользоваться приложением.',
    icon: VTTG_EULA_ICON,
    to: VTTG_EULA_ROUTE,
  },
];
