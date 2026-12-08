import type { ButtonProps } from '@nuxt/ui';

import {
  VTTG_DOWNLOAD_SECTION_ID,
  VTTG_LANDING_PATH,
  VTTG_TELEGRAM_URL,
} from '~vttg/model';

/** Промо-блок VTTG на главной: ведёт на лендинг виртуального стола */
export const VTTG_PROMO_CARD = {
  eyebrow: 'Виртуальный стол для D&D 5e',
  title: 'Virtual TTG',
  description: 'Интерактивные карты, 3D-кубики и интеграция с ttg.club.',
  backgroundImage: '/s3/home/vttg-banner.webp',
  to: VTTG_LANDING_PATH,
  linkLabel: 'Подробнее',
  linkIcon: 'tabler:arrow-right',
} as const;

/** Общий вид кнопок нижней полосы: половина ширины, без скругления. */
const VTTG_PROMO_ACTION_BUTTON: ButtonProps = {
  color: 'neutral',
  variant: 'ghost',
  block: true,
  ui: { base: 'vttg-promo__action rounded-none py-2.5 text-muted' },
};

/**
 * Нижняя полоса промо-блока VTTG: слева скачивание (сразу к блоку загрузок
 * на лендинге), справа канал VTTG в Telegram в новой вкладке.
 */
export const VTTG_PROMO_ACTIONS: ButtonProps[] = [
  {
    ...VTTG_PROMO_ACTION_BUTTON,
    label: 'Скачать',
    icon: 'tabler:download',
    to: `${VTTG_LANDING_PATH}#${VTTG_DOWNLOAD_SECTION_ID}`,
  },
  {
    ...VTTG_PROMO_ACTION_BUTTON,
    label: 'Telegram-канал',
    icon: 'ttg:telegram',
    to: VTTG_TELEGRAM_URL,
    target: '_blank',
  },
];
