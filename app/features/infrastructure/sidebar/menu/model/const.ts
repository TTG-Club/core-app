import type { MenuSection } from './types';

// Разделы подключены файлами с адресами и подписями, а не barrel-файлами
// моделей: меню стоит на каждой странице, и barrel положил бы в стартовый
// скрипт модель раздела целиком (схемы, запросы, тексты страниц).
import { VTTG_DOCS_ROUTE, VTTG_EULA_ROUTE } from '#shared/consts';
import { Role } from '~/shared/types';
import {
  DICE_CALCULATOR_ICON,
  DICE_CALCULATOR_ROUTE,
  DICE_CALCULATOR_TITLE,
} from '~calculator/dice/model/constants';
import {
  ENCOUNTER_CALCULATOR_ICON,
  ENCOUNTER_CALCULATOR_ROUTE,
  ENCOUNTER_CALCULATOR_TITLE,
} from '~calculator/encounter/model/constants';
import {
  RECENT_COMMENTS_ROUTE,
  RECENT_COMMENTS_TITLE,
} from '~comments/model/constants';
import {
  COMMUNITY_NEWS_ICON,
  COMMUNITY_NEWS_ROUTE,
  COMMUNITY_NEWS_TITLE,
} from '~community-news/model/constants';
import {
  DM_SCREEN_ICON,
  DM_SCREEN_ROUTE,
  DM_SCREEN_TITLE,
} from '~dm-screen/model/constants';
import {
  FIND_GAME_PROFILE_NAVIGATION_LABEL,
  FIND_GAME_PROFILE_ROUTE,
  GAMES_CATALOG_NAVIGATION_LABEL,
  GAMES_CREATE_NAVIGATION_LABEL,
  GAMES_CREATE_ROUTE,
  GAMES_MY_NAVIGATION_LABEL,
  GAMES_MY_ROUTE,
  GAMES_NAVIGATION_LABEL,
  GAMES_ROUTE,
} from '~find-game/model/navigation';
import {
  COOKIE_POLICY_PAGE_TITLE,
  COOKIE_POLICY_ROUTE,
} from '~infrastructure/cookie-consent/model/constants';
import {
  PRIVACY_POLICY_LINK_LABEL,
  PRIVACY_POLICY_ROUTE,
} from '~infrastructure/privacy-policy/model/navigation';
import {
  PUBLIC_OFFER_PAGE_TITLE,
  PUBLIC_OFFER_ROUTE,
} from '~infrastructure/public-offer/model/navigation';
import {
  USER_AGREEMENT_PAGE_TITLE,
  USER_AGREEMENT_ROUTE,
} from '~infrastructure/user-agreement/model/navigation';
import {
  VTTG_DOCS_ICON,
  VTTG_DOCS_MENU_LABEL,
  VTTG_EULA_ICON,
  VTTG_EULA_MENU_LABEL,
} from '~vttg-docs/model/constants';
import {
  VTTG_FAQ_ICON,
  VTTG_FAQ_PAGE,
  VTTG_LANDING_PATH,
  VTTG_MODULES_CATALOG_ICON,
  VTTG_MODULES_CATALOG_NAVIGATION_LABEL,
  VTTG_MODULES_CATALOG_PATH,
  VTTG_PASSWORD_RESET_ICON,
  VTTG_PASSWORD_RESET_PAGE,
  VTTG_PASSWORD_RESET_PATH,
  VTTG_SUBSCRIPTION_ICON,
  VTTG_SUBSCRIPTION_NAVIGATION_LABEL,
  VTTG_SUBSCRIPTION_PATH,
} from '~vttg/model/navigation';

/** Название сайта в шапке меню */
export const MENU_SITE_TITLE = 'TTG Club';

/** Подпись под названием сайта в шапке меню */
export const MENU_SITE_DESCRIPTION = 'Онлайн справочник по D&D 5e 2024';

/** Пометка раздела, который ещё не открыт */
export const MENU_SOON_LABEL = 'Скоро';

/** Иконка пункта, который ведёт на другой сайт */
export const MENU_EXTERNAL_ICON = 'tabler:external-link';

/**
 * Разделы меню по колонкам. Колонки подобраны примерно равными по высоте:
 * четыре в ряд на широком меню, две на два на планшете и одна на телефоне.
 * Разделы соседних колонок выровнены по рядам.
 */
export const MENU_SECTION_COLUMNS: Array<Array<MenuSection>> = [
  [
    {
      label: 'Персонаж',
      items: [
        {
          href: '/classes',
          label: 'Классы',
          icon: 'tabler:sword',
        },
        {
          href: '/species',
          label: 'Виды',
          icon: 'tabler:users',
        },
        {
          href: '/feats',
          label: 'Черты',
          icon: 'tabler:star',
          disabled: false,
        },
        {
          href: '/backgrounds',
          label: 'Предыстории',
          icon: 'tabler:writing',
          disabled: false,
        },
        {
          href: '/spells',
          label: 'Заклинания',
          icon: 'tabler:sparkles',
        },
      ],
    },
    {
      label: 'Предметы',
      items: [
        {
          href: '/items',
          label: 'Снаряжение',
          icon: 'tabler:backpack',
          disabled: false,
        },
        {
          href: '/magic-items',
          label: 'Магические предметы',
          icon: 'tabler:wand',
          disabled: false,
        },
        {
          href: '/bastions',
          label: 'Сооружения бастиона',
          icon: 'tabler:building-castle',
          disabled: false,
          // Бастионы пока открыты только админам, остальным пункт виден закрытым
          enabledRoles: [Role.ADMIN],
        },
      ],
    },
  ],
  [
    {
      label: 'Мастерская',
      items: [
        {
          href: '/bestiary',
          label: 'Бестиарий',
          icon: 'tabler:paw',
          disabled: false,
        },
        {
          href: '/glossary',
          label: 'Глоссарий',
          icon: 'tabler:book-2',
          disabled: false,
        },
        {
          href: '/sources',
          label: 'Источники',
          icon: 'tabler:books',
          disabled: false,
        },
      ],
    },
    {
      label: GAMES_NAVIGATION_LABEL,
      items: [
        {
          href: GAMES_ROUTE,
          label: GAMES_CATALOG_NAVIGATION_LABEL,
          icon: 'tabler:users-group',
        },
        {
          href: GAMES_CREATE_ROUTE,
          label: GAMES_CREATE_NAVIGATION_LABEL,
          icon: 'tabler:calendar-plus',
          roles: [Role.USER],
        },
        {
          href: GAMES_MY_ROUTE,
          label: GAMES_MY_NAVIGATION_LABEL,
          icon: 'tabler:calendar-event',
          roles: [Role.USER],
        },
        {
          href: FIND_GAME_PROFILE_ROUTE,
          label: FIND_GAME_PROFILE_NAVIGATION_LABEL,
          icon: 'tabler:user-circle',
          roles: [Role.USER],
        },
      ],
    },
  ],
  [
    {
      label: 'Virtual TTG',
      items: [
        {
          href: VTTG_LANDING_PATH,
          label: 'Информация',
          icon: 'tabler:info-circle',
        },
        {
          href: VTTG_FAQ_PAGE.path,
          label: VTTG_FAQ_PAGE.title,
          icon: VTTG_FAQ_ICON,
        },
        {
          href: VTTG_DOCS_ROUTE,
          label: VTTG_DOCS_MENU_LABEL,
          icon: VTTG_DOCS_ICON,
          access: 'vttg-docs',
        },
        {
          href: VTTG_MODULES_CATALOG_PATH,
          label: VTTG_MODULES_CATALOG_NAVIGATION_LABEL,
          icon: VTTG_MODULES_CATALOG_ICON,
        },
        {
          href: VTTG_PASSWORD_RESET_PATH,
          label: VTTG_PASSWORD_RESET_PAGE.title,
          icon: VTTG_PASSWORD_RESET_ICON,
        },
        {
          href: VTTG_EULA_ROUTE,
          label: VTTG_EULA_MENU_LABEL,
          icon: VTTG_EULA_ICON,
        },
      ],
    },
  ],
  [
    {
      label: 'Полезное',
      items: [
        {
          href: VTTG_SUBSCRIPTION_PATH,
          label: VTTG_SUBSCRIPTION_NAVIGATION_LABEL,
          icon: VTTG_SUBSCRIPTION_ICON,
          highlighted: true,
        },
        {
          href: '/news',
          label: 'Новости',
          icon: 'tabler:news',
        },
        {
          href: '/articles',
          label: 'Статьи',
          icon: 'tabler:article',
        },
        {
          href: COMMUNITY_NEWS_ROUTE,
          label: COMMUNITY_NEWS_TITLE,
          icon: COMMUNITY_NEWS_ICON,
        },
        {
          href: RECENT_COMMENTS_ROUTE,
          label: RECENT_COMMENTS_TITLE,
          icon: 'tabler:message-circle',
        },
        {
          href: '/',
          external: true,
          legacySite: true,
          label: 'Редакция D&D 2014',
          icon: 'tabler:history',
          disabled: false,
        },
        {
          href: '/roadmap',
          label: 'Дорожная карта (только админ)',
          icon: 'tabler:route',
          disabled: false,
          roles: [Role.ADMIN],
        },
      ],
    },
  ],
];

/**
 * Инструменты стоят в меню отдельным блоком: их список растёт, и новые
 * пункты сами добавляют ряд, не сдвигая разделы.
 */
export const MENU_TOOLS: MenuSection = {
  label: 'Инструменты',
  items: [
    {
      href: '',
      label: 'Создание мультикласса',
      icon: 'tabler:layers-intersect',
      action: 'open-multiclass',
    },
    {
      href: '/tokenator',
      label: 'Токенатор',
      icon: 'tabler:photo-circle',
    },
    {
      href: '/calculators/abilities',
      label: 'Калькулятор характеристик',
      icon: 'tabler:calculator',
    },
    {
      href: ENCOUNTER_CALCULATOR_ROUTE,
      label: ENCOUNTER_CALCULATOR_TITLE,
      icon: ENCOUNTER_CALCULATOR_ICON,
    },
    {
      href: DICE_CALCULATOR_ROUTE,
      label: DICE_CALCULATOR_TITLE,
      icon: DICE_CALCULATOR_ICON,
    },
    {
      href: '/tools/initiative',
      label: 'Трекер инициативы',
      icon: 'tabler:swords',
    },
    {
      href: '/tools/character-sheet',
      label: 'Лист персонажа',
      icon: 'tabler:id',
    },
    {
      href: DM_SCREEN_ROUTE,
      label: DM_SCREEN_TITLE,
      icon: DM_SCREEN_ICON,
    },
    {
      href: '/tools/bastion',
      label: 'Мои бастионы',
      icon: 'tabler:building-castle',
      roles: [Role.ADMIN],
    },
  ],
};

/** Правовые документы: открывают редко, поэтому они строкой внизу меню */
export const MENU_DOCUMENTS: MenuSection = {
  label: 'Документы',
  items: [
    {
      href: COOKIE_POLICY_ROUTE,
      label: COOKIE_POLICY_PAGE_TITLE,
      icon: 'tabler:cookie',
    },
    {
      href: PRIVACY_POLICY_ROUTE,
      label: PRIVACY_POLICY_LINK_LABEL,
      icon: 'tabler:shield-lock',
    },
    {
      href: USER_AGREEMENT_ROUTE,
      label: USER_AGREEMENT_PAGE_TITLE,
      icon: 'tabler:file-text',
    },
    {
      href: PUBLIC_OFFER_ROUTE,
      label: PUBLIC_OFFER_PAGE_TITLE,
      icon: 'tabler:receipt',
    },
  ],
};

/** Ссылки на социальные сети в меню */
export const MENU_LINKS: Array<{
  url: string;
  icon: string;
}> = [
  {
    url: 'https://vk.com/ttg.club',
    icon: 'ttg:vk',
  },
  {
    url: 'https://discord.gg/JqFKMKRtxv',
    icon: 'ttg:discord',
  },
  {
    url: 'https://t.me/ttgclubnews',
    icon: 'ttg:telegram',
  },
  {
    url: 'https://www.youtube.com/channel/UCpFse6-P2IBXYfkesAxZbfA',
    icon: 'ttg:youtube',
  },
];

/** Ссылки на поддержку проекта */
export const MENU_SUPPORT: Array<{
  url: string;
  icon: string;
  label: string;
}> = [
  {
    url: 'https://boosty.to/dnd5club',
    icon: 'ttg:boosty',
    label: 'TTG Club',
  },
  {
    url: 'https://boosty.to/dnd5eclub',
    icon: 'ttg:boosty',
    label: 'Magistrus',
  },
];
