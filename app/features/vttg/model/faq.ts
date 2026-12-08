import type { ButtonProps } from '@nuxt/ui';

import type { VttgCommunityBanner, VttgFaqGroup, VttgFaqLink } from './types';

import { VTTG_DOCS_ROUTE, VTTG_EULA_ROUTE } from '#shared/consts';
import { SOCIAL_LINKS } from '~home/social-links/model';
import { VTTG_MODULES_ROUTE } from '~vttg-modules/model';

import { VTTG_DEMO_URL, VTTG_DOWNLOAD_SECTION_ID } from './constants';
import {
  VTTG_FAQ_PAGE,
  VTTG_LANDING_PATH,
  VTTG_MODULES_CATALOG_PATH,
  VTTG_PASSWORD_RESET_PATH,
  VTTG_SUBSCRIPTION_PATH,
} from './navigation';
import { VTTG_SUPPORT_LINK } from './passwordReset';

/** Заголовок и описание страницы для поисковиков и вкладки браузера. */
export const VTTG_FAQ_SEO = {
  title: `${VTTG_FAQ_PAGE.title} — Virtual TTG Club`,
  description:
    'Ответы на частые вопросы о Virtual TTG Club: сколько стоит, как позвать игроков, где хранятся миры, какие системы и модули можно ставить.',
} as const;

/** Якорь раздела «Приложение и данные» — в нём лежат системные требования. */
export const VTTG_FAQ_APP_GROUP_ID = 'app';

/**
 * Вопрос о системных требованиях: значение пункта аккордеона и якорь в адресе.
 * Переход по такому якорю раскрывает вопрос.
 */
export const VTTG_FAQ_REQUIREMENTS_ENTRY_ID = 'requirements';

/** Вступление над разделами. */
export const VTTG_FAQ_INTRO =
  'Собрали ответы на вопросы, которые чаще всего задают о виртуальном столе. Не нашли свой — спросите в нашем Discord или Telegram.';

/** Заголовки столбцов таблицы требований. */
export const VTTG_FAQ_REQUIREMENT_COLUMNS = {
  label: 'Что нужно',
  minimum: 'Минимальные',
  recommended: 'Рекомендуемые',
} as const;

/** Стрелка перехода у ссылок под ответами. */
const VTTG_FAQ_LINK_ICON = 'tabler:arrow-right';

/** Внешняя ссылка открывается в новой вкладке без доступа к сайту. */
export const VTTG_FAQ_EXTERNAL_LINK_TARGET = '_blank';

export const VTTG_FAQ_EXTERNAL_LINK_REL = 'noopener noreferrer';

/** Канал VTTG в Telegram. */
export const VTTG_TELEGRAM_URL = 'https://t.me/vttgclub';

/** Вид кнопок сообществ под вступлением. */
const SUPPORT_BUTTON: ButtonProps = {
  target: VTTG_FAQ_EXTERNAL_LINK_TARGET,
  rel: VTTG_FAQ_EXTERNAL_LINK_REL,
  color: 'neutral',
  variant: 'subtle',
  size: 'md',
};

/**
 * Кнопки сообществ под вступлением: Discord TTG Club и Telegram VTTG. Discord
 * берётся из общих ссылок сайта — если его там нет, остаётся только Telegram.
 */
export const VTTG_FAQ_SUPPORT_BUTTONS: ButtonProps[] = [
  ...(VTTG_SUPPORT_LINK
    ? [
        {
          ...SUPPORT_BUTTON,
          label: 'Спросить в Discord',
          icon: VTTG_SUPPORT_LINK.icon,
          to: VTTG_SUPPORT_LINK.url,
        },
      ]
    : []),
  {
    ...SUPPORT_BUTTON,
    label: 'Спросить в Telegram',
    icon: 'ttg:telegram',
    to: VTTG_TELEGRAM_URL,
  },
];

/**
 * Плашка над заголовком лендинга: канал VTTG в Telegram. Фирменный цвет
 * берётся из общего списка сообществ сайта — без него плашка не показывается.
 */
export const VTTG_TELEGRAM_BANNER: VttgCommunityBanner | undefined =
  SOCIAL_LINKS.filter((socialLink) => socialLink.name === 'Telegram').map(
    (socialLink) => ({
      text: 'Новости и обновления стола — в Telegram',
      icon: socialLink.icon,
      url: VTTG_TELEGRAM_URL,
      color: socialLink.color,
    }),
  )[0];

/** Уровень заголовка раздела в оглавлении. */
export const VTTG_FAQ_GROUP_HEADING_DEPTH = 2;

/** Вид кнопки-ссылки под ответом. */
export const VTTG_FAQ_LINK_BUTTON: ButtonProps = {
  color: 'neutral',
  variant: 'subtle',
  size: 'sm',
  trailingIcon: VTTG_FAQ_LINK_ICON,
};

const SUBSCRIPTION_LINK: VttgFaqLink = {
  label: 'Что даёт подписка',
  to: VTTG_SUBSCRIPTION_PATH,
};

const EULA_LINK: VttgFaqLink = {
  label: 'Лицензионное соглашение',
  to: VTTG_EULA_ROUTE,
};

const DOCS_LINK: VttgFaqLink = {
  label: 'Документация VTTG',
  to: VTTG_DOCS_ROUTE,
};

/**
 * Вопросы по разделам. Ответы сверены с приложением, соглашением и сервисами
 * TTG (05.12.2026): поменялось поведение там — поправить и здесь. Числа
 * подписки здесь не повторяются — они живут на странице подписки.
 */
export const VTTG_FAQ_GROUPS: VttgFaqGroup[] = [
  {
    id: 'general',
    title: 'Общее',
    icon: 'tabler:info-circle',
    entries: [
      {
        value: 'what-is-vttg',
        label: 'Что такое VTTG?',
        paragraphs: [
          'Virtual TTG Club — виртуальный стол для настольных ролевых игр от команды TTG.Club. В нём есть сцены и карты, стены и двери, освещение и туман войны, токены, листы персонажей, трекер инициативы, 3D-кубики, плейлисты и звуки.',
          'Справочник ttg.club встроен прямо в стол: заклинания, существа и предметы доступны во время игры без переключения вкладок.',
        ],
      },
      {
        value: 'how-it-works',
        label: 'Как устроена игра?',
        paragraphs: [
          'Мастер устанавливает приложение на свой компьютер или запускает сервер. Приложение хранит миры и раздаёт игру.',
          'Игрокам ничего устанавливать не нужно: они открывают ссылку-приглашение в браузере.',
        ],
      },
      {
        value: 'price',
        label: 'Сколько это стоит?',
        paragraphs: [
          'Приложение бесплатное: без пробного периода и без ограничений на число игроков и устройств. Весь компендиум ttg.club в нём тоже бесплатен, как и автоматизация материалов SRD — бесплатного набора официальных правил.',
          'Подписка TTG Club добавляет автоматизацию остального контента и подключение игроков без белого IP.',
        ],
        links: [SUBSCRIPTION_LINK],
      },
      {
        value: 'download',
        label: 'Как скачать VTTG?',
        paragraphs: [
          'На главной странице VTTG: выберите сборку для своей системы — Windows, macOS или Linux. Для постоянной игры там же есть серверная сборка для Linux и Docker.',
          'Скачивать приложение нужно только мастеру — игроки заходят по ссылке в браузере.',
        ],
        links: [
          {
            label: 'Перейти к загрузке',
            to: `${VTTG_LANDING_PATH}#${VTTG_DOWNLOAD_SECTION_ID}`,
          },
        ],
      },
      {
        value: 'demo',
        label: 'Можно попробовать, ничего не устанавливая?',
        paragraphs: ['Да, демо-стол открывается прямо в браузере.'],
        links: [{ label: 'Открыть демо', to: VTTG_DEMO_URL, isExternal: true }],
      },
      {
        value: 'game-systems',
        label: 'Какие игровые системы поддерживаются?',
        paragraphs: [
          'Официальная система — D&D 5e по правилам 2024 года от TTG.Club. Её ставят из «Библиотеки систем» в приложении.',
          'Сообщество может написать свою систему — для другой редакции, другой игры или домашних правил. У мира одна система, и сменить её после создания мира нельзя.',
        ],
        links: [DOCS_LINK],
      },
      {
        value: 'maps',
        label: 'Можно ли рисовать карты прямо в VTTG?',
        paragraphs: [
          'VTTG — игровой стол, а не редактор карт. Карту рисуют в другой программе или берут готовую и загружают в стол: подходят PNG, JPEG и WebP, а для анимированных карт — видео WEBM и MP4.',
          'Уже в столе поверх карты расставляют стены, двери, источники света и туман войны.',
        ],
      },
    ],
  },
  {
    id: 'players',
    title: 'Игроки и подключение',
    icon: 'tabler:users-group',
    entries: [
      {
        value: 'how-players-join',
        label: 'Как игроки заходят в игру?',
        paragraphs: [
          'Мастер нажимает «Поделиться ссылкой» и отправляет ссылку игрокам. Способов подключения три:',
        ],
        points: [
          'в локальной сети — если все в одной сети Wi-Fi или Ethernet;',
          'напрямую через интернет — нужен белый IP и проброс порта мира на роутере или включённый UPnP в настройках мира и в роутере;',
          'через сервис TTG — без настройки сети, по подписке.',
        ],
      },
      {
        value: 'no-public-ip',
        label: 'У меня нет белого IP. Что делать?',
        paragraphs: [
          'Включите подключение через сервис TTG. Мир получит постоянный адрес вида имя-мир.play.ttg.club, и игрокам хватит ссылки — настраивать роутер не нужно. Адрес не меняется, даже если у вас сменится IP.',
          'Этот способ входит в подписку TTG Club, остальные работают без неё.',
        ],
        links: [SUBSCRIPTION_LINK],
      },
      {
        value: 'player-account',
        label: 'Нужен ли игрокам аккаунт TTG Club?',
        paragraphs: [
          'Нет. Вход по паролю мира работает всегда. Мастер может дополнительно открыть вход через аккаунт TTG Club — всем, у кого он есть, или только после своего одобрения.',
        ],
      },
      {
        value: 'player-count',
        label: 'Сколько игроков можно позвать?',
        paragraphs: [
          'Сколько угодно — соглашение не ограничивает число игроков. На практике всё упирается в скорость интернета и мощность компьютера мастера.',
        ],
      },
      {
        value: 'mobile',
        label: 'Можно ли играть с телефона или планшета?',
        paragraphs: [
          'Игрокам — можно: на узком экране включается мобильная раскладка, а сцена понимает касания и масштабирование двумя пальцами. Но удобнее всего играть за компьютером.',
          'Приложение мастера работает только на компьютере.',
        ],
      },
      {
        value: 'voice-chat',
        label: 'Есть ли голосовой или видеочат?',
        paragraphs: [
          'Нет, в стол встроен только текстовый чат. Для голоса используйте Discord или другой мессенджер.',
          'Музыку и звуки мастер включает из встроенных плейлистов — игроки слышат их одновременно с ним.',
        ],
      },
      {
        value: 'in-person',
        label: 'Можно ли играть вживую, с общим экраном для игроков?',
        paragraphs: [
          'Да. Режим «Трансляция» открывает отдельное окно только для просмотра — для второго монитора, телевизора или OBS.',
          'Мастер решает, что в нём видно: часть сцены или свой экран, с туманом войны игроков или без. Лишние объекты можно скрыть, а окно — затемнить в любой момент.',
        ],
      },
    ],
  },
  {
    id: VTTG_FAQ_APP_GROUP_ID,
    title: 'Приложение и данные',
    icon: 'tabler:device-desktop',
    entries: [
      {
        value: 'platforms',
        label: 'На каких системах работает VTTG?',
        paragraphs: [
          'Приложение мастера — на Windows 10 и 11 (64-бит), macOS 12 и новее на Apple Silicon и Linux (x64 и ARM64). Сервер для постоянной игры — на Linux x64 и ARM64 или в Docker.',
          'Игрокам нужен только современный браузер с WebGL 2: Chrome, Edge, Firefox или Safari 16.4 и новее.',
        ],
      },
      {
        value: VTTG_FAQ_REQUIREMENTS_ENTRY_ID,
        label: 'Какие системные требования?',
        paragraphs: [
          'Требования предварительные: мы уточним их после проверки на слабых компьютерах.',
        ],
        requirementTables: [
          {
            title: 'Приложение мастера',
            rows: [
              {
                label: 'Windows',
                minimum: 'Windows 10 (64-бит)',
                recommended: 'Windows 11',
              },
              {
                label: 'macOS',
                minimum: 'macOS 12 Monterey, Apple Silicon (M1 и новее)',
                recommended: 'macOS 14 и новее',
              },
              {
                label: 'Linux',
                minimum: 'Ubuntu 22.04 или Debian 12, x64 или ARM64',
                recommended: 'Ubuntu 24.04',
              },
              {
                label: 'Процессор',
                minimum:
                  '4 ядра, около 2017 года (Core i5 7-го поколения, Ryzen 3 1200)',
                recommended:
                  '6 ядер и больше (Core i5 10-го поколения, Ryzen 5 3600 и новее)',
              },
              { label: 'Память', minimum: '8 ГБ', recommended: '16 ГБ' },
              {
                label: 'Видеокарта',
                minimum:
                  'встроенная с WebGL 2 и свежим драйвером (Intel UHD 620, Vega 8)',
                recommended: 'отдельная от 2 ГБ (GTX 1050, RX 560 и выше)',
              },
              {
                label: 'Диск',
                minimum: '2 ГБ свободного места и место под миры, лучше SSD',
                recommended: 'SSD, от 10 ГБ под миры и компендиумы',
              },
              {
                label: 'Экран',
                minimum: '1366×768',
                recommended: '1920×1080 и больше',
              },
              {
                label: 'Интернет',
                minimum: 'исходящая скорость 10 Мбит/с',
                recommended: 'исходящая скорость от 50 Мбит/с',
              },
            ],
          },
          {
            title: 'Игрок в браузере',
            rows: [
              {
                label: 'Браузер',
                minimum:
                  'свежий Chrome, Edge, Firefox или Safari 16.4 и новее с WebGL 2',
                recommended: 'Chrome или Edge последней версии',
              },
              {
                label: 'Процессор',
                minimum: '2–4 ядра, около 2016 года',
                recommended: '4 ядра и больше',
              },
              { label: 'Память', minimum: '4 ГБ', recommended: '8 ГБ' },
              {
                label: 'Видеокарта',
                minimum: 'встроенная с WebGL 2',
                recommended: 'любая отдельная или современная встроенная',
              },
              {
                label: 'Интернет',
                minimum: 'входящая скорость 5 Мбит/с',
                recommended: 'входящая скорость от 20 Мбит/с',
              },
            ],
          },
          {
            title: 'Сервер на VDS или в Docker',
            rows: [
              {
                label: 'Система',
                minimum:
                  'Linux x64 или ARM64 (Ubuntu 22.04, Debian 12 и новее) или Docker',
                recommended: 'Ubuntu 24.04',
              },
              {
                label: 'Процессор',
                minimum: '1 виртуальное ядро',
                recommended: '2 виртуальных ядра',
              },
              { label: 'Память', minimum: '1 ГБ', recommended: '2 ГБ' },
              {
                label: 'Диск',
                minimum: '5 ГБ',
                recommended: 'от 20 ГБ на SSD',
              },
              {
                label: 'Канал',
                minimum: '50 Мбит/с',
                recommended: 'от 100 Мбит/с',
              },
            ],
          },
        ],
        points: [
          'Важнее всего видеокарта. Без рабочего драйвера сцена рисуется процессором и тормозит на любом компьютере — стол сам предупредит об этом.',
          'Компьютер мастера раздаёт игрокам карты, токены и музыку, поэтому мастеру важна исходящая скорость интернета.',
          'Игроков сильнее всего нагружают сцены с большим числом стен и источников света и с включённым туманом войны.',
          'Windows 7 и 8, 32-битные системы и Mac на процессорах Intel не поддерживаются.',
        ],
      },
      {
        value: 'internet',
        label: 'Нужен ли интернет?',
        paragraphs: [
          'Стол работает на компьютере мастера, но интернет нужен для входа в аккаунт TTG Club, загрузки и обновления компендиума, каталогов систем и модулей, обновлений приложения и подключения через сервис TTG.',
          'Если подписка уже была подтверждена, без связи она продолжает работать до 10 дней.',
        ],
      },
      {
        value: 'data-storage',
        label: 'Где хранятся мои миры?',
        paragraphs: [
          'На компьютере мастера, в папке данных, которую выбирают при первом запуске. Перенести её можно в настройках: «Папка данных → Изменить». TTG.Club доступа к вашим мирам не имеет.',
          'В пути к папке мира допустимы только латинские буквы, цифры, «-» и «_».',
        ],
      },
      {
        value: 'backup',
        label: 'Как сделать резервную копию или перенести мир?',
        paragraphs: [
          'Скопируйте папку данных, а также папки миров, если они лежат отдельно от неё. Чтобы перенести мир на другой компьютер, скопируйте его папку и импортируйте её в приложении.',
        ],
      },
      {
        value: 'updates',
        label: 'Как обновляется приложение?',
        paragraphs: [
          'На Windows и в Linux-сборке AppImage — само: скачивает обновление и перезапускается.',
          'Сборка для macOS пока не подписана, поэтому новую версию ставят вручную из dmg. Пакет deb обновляют установкой нового пакета.',
        ],
      },
      {
        value: 'server',
        label: 'Можно ли держать стол запущенным постоянно?',
        paragraphs: [
          'Да, для этого есть серверная сборка: она работает без мастера за компьютером — на VDS или в Docker. Панель управления слушает порт 29999, миры — порты 30000–30100.',
          'Обязательно задайте мастер-пароль. Сам сервер HTTPS не включает: для защищённого адреса поставьте перед ним веб-сервер, например nginx или Caddy.',
        ],
      },
      {
        value: 'master-password',
        label: 'Забыл мастер-пароль. Что делать?',
        paragraphs: [
          'Его можно сбросить — по шагам это описано в отдельной инструкции.',
        ],
        links: [{ label: 'Сброс мастер-пароля', to: VTTG_PASSWORD_RESET_PATH }],
      },
      {
        value: 'import',
        label: 'Можно ли перенести игру из Foundry или Roll20?',
        paragraphs: ['Нет, встроенного импорта из других столов нет.'],
      },
    ],
  },
  {
    id: 'license',
    title: 'Лицензия и правила',
    icon: 'tabler:license',
    entries: [
      {
        value: 'eula',
        label: 'На каких условиях можно пользоваться VTTG?',
        paragraphs: [
          'На условиях лицензионного соглашения — его принимают при первом запуске приложения.',
        ],
        links: [EULA_LINK],
      },
      {
        value: 'paid-games',
        label: 'Можно ли водить платные игры?',
        paragraphs: [
          'Да, отдельного разрешения не нужно. Можно брать плату за проведение игр, участие в них, свои материалы и услуги мастера.',
        ],
        links: [EULA_LINK],
      },
      {
        value: 'devices',
        label: 'На сколько компьютеров можно поставить VTTG?',
        paragraphs: [
          'На любое число своих устройств и серверов. Делиться копией приложения тоже можно — без изменений и вместе с соглашением.',
        ],
      },
      {
        value: 'hosting',
        label: 'Можно ли разворачивать VTTG для других за плату?',
        paragraphs: [
          'Только с письменного согласия TTG.Club — например, если вы хотите сдавать установки клиентам на своём хостинге. Напишите на support@ttg.club.',
        ],
        links: [EULA_LINK],
      },
      {
        value: 'content-ownership',
        label: 'Кому принадлежат мои карты и материалы?',
        paragraphs: [
          'Вам. Свои миры, сцены, изображения и звуки остаются вашими — TTG.Club не получает на них никаких прав.',
        ],
      },
      {
        value: 'telemetry',
        label: 'Какие данные приложение отправляет TTG.Club?',
        paragraphs: [
          'Только то, что нужно для работы функций: версию и платформу при проверке обновлений, случайный номер посетителя для счётчика онлайна, данные входа — в сервис авторизации ttg.club. Отчёт об ошибке уходит, только когда вы сами его отправляете. Если включено подключение через сервис TTG, игровой трафик идёт через наши серверы.',
          'Ваши миры TTG.Club не получает, а данные третьим лицам не передаёт, кроме случаев, которые требует закон. Полный список — в соглашении.',
        ],
        links: [EULA_LINK],
      },
    ],
  },
  {
    id: 'modules',
    title: 'Системы и модули',
    icon: 'tabler:puzzle',
    entries: [
      {
        value: 'third-party',
        label: 'Можно ли ставить системы и модули сторонних авторов?',
        paragraphs: [
          'Да: из каталогов в приложении («Библиотека систем» и каталог модулей) или по ссылке на манифест.',
          'Чужой код не запустится, пока мастер не нажмёт «Доверять коду».',
        ],
        links: [{ label: 'Каталог модулей', to: VTTG_MODULES_CATALOG_PATH }],
      },
      {
        value: 'publish-module',
        label: 'Как добавить свой модуль в каталог?',
        paragraphs: [
          'Выложите модуль с манифестом module.json в открытый репозиторий на GitHub или GitLab и подайте заявку на странице «Мои модули VTTG». Модератор проверит модуль, а если откажет — объяснит почему.',
          'Новые версии одобренного модуля попадают в каталог без повторной проверки.',
        ],
        links: [{ label: 'Подать заявку', to: VTTG_MODULES_ROUTE }],
      },
      {
        value: 'develop',
        label: 'С чего начать разработку системы или модуля?',
        paragraphs: [
          'С документации VTTG: там описаны API приложения, формат манифестов и примеры.',
        ],
        links: [DOCS_LINK],
      },
    ],
  },
];
