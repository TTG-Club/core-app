import type { NavigationGroup, NavigationItem } from './types';

import { VK_VIDEO_ADMIN_ROUTE } from '#shared/consts';
import {
  PUBLICATION_ICON,
  PUBLICATION_ROUTE,
  PUBLICATION_TEXT,
} from '~admin/game-publications/model';
import {
  HOME_HERO_ADMIN_NAVIGATION_ICON,
  HOME_HERO_ADMIN_PAGE_TITLE,
  HOME_HERO_ADMIN_ROUTE,
} from '~admin/home-hero/model';
import {
  MAILING_NAVIGATION_ICON,
  MAILING_PAGE_TITLE,
  MAILING_ROUTE,
} from '~admin/mailing/model';
import {
  MAINTENANCE_ADMIN_NAVIGATION_ICON,
  MAINTENANCE_ADMIN_PAGE_TITLE,
  MAINTENANCE_ADMIN_ROUTE,
} from '~admin/maintenance/model';
import {
  SUBSCRIPTION_STATS_NAVIGATION_ICON,
  SUBSCRIPTION_STATS_PAGE_TITLE,
  SUBSCRIPTION_STATS_ROUTE,
} from '~admin/subscription-stats/model';
import {
  CODES_ADMIN_ROUTE,
  CODES_NAVIGATION_ICON,
  CODES_PAGE_TITLE,
} from '~admin/subscriptions/model';
import {
  ADMIN_USERS_NAVIGATION_ICON,
  ADMIN_USERS_NAVIGATION_LABEL,
} from '~admin/users/model';
import {
  VK_VIDEO_ADMIN_NAVIGATION_ICON,
  VK_VIDEO_ADMIN_PAGE_TITLE,
} from '~admin/vk-video/model';
import {
  VTTG_COMPENDIUM_ADMIN_ROUTE,
  VTTG_COMPENDIUM_NAVIGATION_ICON,
  VTTG_COMPENDIUM_PAGE_TITLE,
} from '~admin/vttg-compendium/model';
import {
  VTTG_DOCS_ADMIN_NAVIGATION_ICON,
  VTTG_DOCS_ADMIN_PAGE_TITLE,
  VTTG_DOCS_ADMIN_ROUTE,
} from '~admin/vttg-docs/model';
import {
  ARTICLES_ADMIN_CREATE_ROUTE,
  ARTICLES_ADMIN_ROUTE,
} from '~articles/model';
import {
  COMMUNITY_NEWS_ADMIN_CREATE_ROUTE,
  COMMUNITY_NEWS_ADMIN_ROUTE,
  COMMUNITY_NEWS_ADMIN_TITLE,
  COMMUNITY_NEWS_ICON,
} from '~community-news/model';
import {
  MODERATION_BUGS_ICON,
  MODERATION_BUGS_ROUTE,
  MODERATION_COMMENTS_ICON,
  MODERATION_COMMENTS_ROUTE,
  MODERATION_DASHBOARD_BUGS_TITLE,
  MODERATION_DASHBOARD_COMMENTS_TITLE,
  MODERATION_DASHBOARD_GAME_REPORTS_TITLE,
  MODERATION_GAME_REPORTS_ICON,
  MODERATION_GAME_REPORTS_ROUTE,
  MODERATION_PANEL_ICON,
} from '~moderation/model';
import {
  VTTG_MODULES_DASHBOARD_TITLE,
  VTTG_MODULES_ICON,
  VTTG_MODULES_MODERATION_ROUTE,
} from '~vttg-modules/model';
import {
  VTTG_SYSTEMS_ADMIN_ROUTE,
  VTTG_SYSTEMS_ICON,
  VTTG_SYSTEMS_TITLE,
} from '~vttg-systems/model';

/** Маршрут главной страницы админ-панели (дашборд со статистикой) */
export const ADMIN_DASHBOARD_ROUTE = '/admin';

const ADMIN_DASHBOARD_ITEM: NavigationItem = {
  label: 'Главная',
  icon: 'tabler:home',
  to: ADMIN_DASHBOARD_ROUTE,
};

const ADMIN_PUBLICATIONS_ITEM: NavigationItem = {
  label: PUBLICATION_TEXT.title,
  icon: PUBLICATION_ICON,
  to: PUBLICATION_ROUTE,
};

const ADMIN_TOKENATOR_ITEM: NavigationItem = {
  label: 'Токенатор',
  icon: 'tabler:photo',
  to: '/admin/tokenator',
};

const ADMIN_PERSONAS_ITEM: NavigationItem = {
  label: 'Персоны',
  icon: 'tabler:users',
  to: '/admin/personas',
};

const ADMIN_USERS_ITEM: NavigationItem = {
  label: ADMIN_USERS_NAVIGATION_LABEL,
  icon: ADMIN_USERS_NAVIGATION_ICON,
  to: '/admin/users',
};

const ADMIN_CODES_ITEM: NavigationItem = {
  label: CODES_PAGE_TITLE,
  icon: CODES_NAVIGATION_ICON,
  to: CODES_ADMIN_ROUTE,
};

const ADMIN_SUBSCRIPTION_STATS_ITEM: NavigationItem = {
  label: SUBSCRIPTION_STATS_PAGE_TITLE,
  icon: SUBSCRIPTION_STATS_NAVIGATION_ICON,
  to: SUBSCRIPTION_STATS_ROUTE,
};

const ADMIN_ARTICLES_ITEM: NavigationItem = {
  label: 'Статьи / Новости',
  icon: 'tabler:news',
  to: ARTICLES_ADMIN_ROUTE,
  createRoute: ARTICLES_ADMIN_CREATE_ROUTE,
};

const ADMIN_COMMUNITY_NEWS_ITEM: NavigationItem = {
  label: COMMUNITY_NEWS_ADMIN_TITLE,
  icon: COMMUNITY_NEWS_ICON,
  to: COMMUNITY_NEWS_ADMIN_ROUTE,
  createRoute: COMMUNITY_NEWS_ADMIN_CREATE_ROUTE,
};

const ADMIN_HOME_HERO_ITEM: NavigationItem = {
  label: HOME_HERO_ADMIN_PAGE_TITLE,
  icon: HOME_HERO_ADMIN_NAVIGATION_ICON,
  to: HOME_HERO_ADMIN_ROUTE,
};

const ADMIN_MAINTENANCE_ITEM: NavigationItem = {
  label: MAINTENANCE_ADMIN_PAGE_TITLE,
  icon: MAINTENANCE_ADMIN_NAVIGATION_ICON,
  to: MAINTENANCE_ADMIN_ROUTE,
};

const ADMIN_VK_VIDEO_ITEM: NavigationItem = {
  label: VK_VIDEO_ADMIN_PAGE_TITLE,
  icon: VK_VIDEO_ADMIN_NAVIGATION_ICON,
  to: VK_VIDEO_ADMIN_ROUTE,
};

const ADMIN_MAILING_ITEM: NavigationItem = {
  label: MAILING_PAGE_TITLE,
  icon: MAILING_NAVIGATION_ICON,
  to: MAILING_ROUTE,
};

const ADMIN_VTTG_COMPENDIUM_ITEM: NavigationItem = {
  label: VTTG_COMPENDIUM_PAGE_TITLE,
  icon: VTTG_COMPENDIUM_NAVIGATION_ICON,
  to: VTTG_COMPENDIUM_ADMIN_ROUTE,
};

const ADMIN_VTTG_DOCS_ITEM: NavigationItem = {
  label: VTTG_DOCS_ADMIN_PAGE_TITLE,
  icon: VTTG_DOCS_ADMIN_NAVIGATION_ICON,
  to: VTTG_DOCS_ADMIN_ROUTE,
};

const ADMIN_VTTG_SYSTEMS_ITEM: NavigationItem = {
  label: VTTG_SYSTEMS_TITLE,
  icon: VTTG_SYSTEMS_ICON,
  to: VTTG_SYSTEMS_ADMIN_ROUTE,
};

const ADMIN_MODERATION_BUGS_ITEM: NavigationItem = {
  label: MODERATION_DASHBOARD_BUGS_TITLE,
  icon: MODERATION_BUGS_ICON,
  to: MODERATION_BUGS_ROUTE,
};

const ADMIN_MODERATION_COMMENTS_ITEM: NavigationItem = {
  label: MODERATION_DASHBOARD_COMMENTS_TITLE,
  icon: MODERATION_COMMENTS_ICON,
  to: MODERATION_COMMENTS_ROUTE,
};

const ADMIN_MODERATION_GAME_REPORTS_ITEM: NavigationItem = {
  label: MODERATION_DASHBOARD_GAME_REPORTS_TITLE,
  icon: MODERATION_GAME_REPORTS_ICON,
  to: MODERATION_GAME_REPORTS_ROUTE,
};

const ADMIN_MODERATION_VTTG_MODULES_ITEM: NavigationItem = {
  label: VTTG_MODULES_DASHBOARD_TITLE,
  icon: VTTG_MODULES_ICON,
  to: VTTG_MODULES_MODERATION_ROUTE,
};

/**
 * Элементы главной навигации админ-панели
 */
export const ADMIN_NAVIGATION_ITEMS: NavigationItem[] = [
  ADMIN_DASHBOARD_ITEM,
  ADMIN_PUBLICATIONS_ITEM,
  ADMIN_TOKENATOR_ITEM,
  ADMIN_PERSONAS_ITEM,
  ADMIN_USERS_ITEM,
  ADMIN_CODES_ITEM,
  ADMIN_SUBSCRIPTION_STATS_ITEM,
  ADMIN_ARTICLES_ITEM,
  ADMIN_COMMUNITY_NEWS_ITEM,
  ADMIN_HOME_HERO_ITEM,
  ADMIN_MAINTENANCE_ITEM,
  ADMIN_VK_VIDEO_ITEM,
  ADMIN_MAILING_ITEM,
  ADMIN_VTTG_COMPENDIUM_ITEM,
  ADMIN_VTTG_DOCS_ITEM,
  ADMIN_VTTG_SYSTEMS_ITEM,
  ADMIN_MODERATION_BUGS_ITEM,
  ADMIN_MODERATION_COMMENTS_ITEM,
  ADMIN_MODERATION_GAME_REPORTS_ITEM,
  ADMIN_MODERATION_VTTG_MODULES_ITEM,
];

/** Группа разделов панели модератора: админ попадает в них прямо с дашборда. */
export const ADMIN_MODERATION_SECTION_GROUP: NavigationGroup = {
  title: 'Модерация',
  icon: MODERATION_PANEL_ICON,
  items: [
    ADMIN_MODERATION_BUGS_ITEM,
    ADMIN_MODERATION_COMMENTS_ITEM,
    ADMIN_MODERATION_GAME_REPORTS_ITEM,
    ADMIN_MODERATION_VTTG_MODULES_ITEM,
  ],
};

/** Группа разделов «Пользователи»: к ней же на дашборде относится выключатель оплаты. */
export const ADMIN_USERS_SECTION_GROUP: NavigationGroup = {
  title: 'Пользователи и подписки',
  icon: 'tabler:users-group',
  items: [
    ADMIN_USERS_ITEM,
    ADMIN_CODES_ITEM,
    ADMIN_SUBSCRIPTION_STATS_ITEM,
    ADMIN_MAILING_ITEM,
  ],
};

export const ADMIN_CONTENT_SECTION_GROUP: NavigationGroup = {
  title: 'Контент сайта',
  icon: 'tabler:layout-dashboard',
  items: [
    ADMIN_ARTICLES_ITEM,
    ADMIN_COMMUNITY_NEWS_ITEM,
    ADMIN_HOME_HERO_ITEM,
    ADMIN_MAINTENANCE_ITEM,
    ADMIN_VK_VIDEO_ITEM,
    ADMIN_PERSONAS_ITEM,
  ],
};

export const ADMIN_VTTG_SECTION_GROUP: NavigationGroup = {
  title: 'VTTG',
  icon: 'tabler:device-desktop',
  items: [
    ADMIN_VTTG_COMPENDIUM_ITEM,
    ADMIN_VTTG_DOCS_ITEM,
    ADMIN_VTTG_SYSTEMS_ITEM,
  ],
};

export const ADMIN_TOOLS_SECTION_GROUP: NavigationGroup = {
  title: 'Инструменты',
  icon: 'tabler:tool',
  items: [ADMIN_PUBLICATIONS_ITEM, ADMIN_TOKENATOR_ITEM],
};

/**
 * Заголовок админ-панели
 */
export const ADMIN_PANEL_TITLE = 'Админ-панель';

/**
 * Иконка админ-панели
 */
export const ADMIN_PANEL_ICON = 'ttg:menu-filled-workshop';

/**
 * Конфигурация UI админ-панели
 */
export const ADMIN_PANEL_UI_CONFIG = {
  navigationWidth: 'w-64',
  iconSize: 'h-6 w-6',
  headerGap: 'mb-6',
  headerPadding: 'px-2',
  containerPadding: 'p-4',
  navGap: 'gap-1',
} as const;
