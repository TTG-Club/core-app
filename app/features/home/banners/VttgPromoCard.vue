<script setup lang="ts">
  import { HomeEyebrow } from '~home/ui-kit';

  import { VTTG_PROMO_ACTIONS, VTTG_PROMO_CARD } from './model';
</script>

<template>
  <!--
    Витрина VTTG стоит в узкой правой колонке над соцсетями, поэтому текст
    выстроен в столбец, а не в две колонки: на 400px подпись справа от
    заголовка пришлось бы ломать по слогам. Единственный блок главной, который
    держит цвет VTTG (золото), а не акцент темы — бордовый на тёмной картинке
    не читается.
    Снизу — полоса из двух половин: «Скачать» ведёт сразу к блоку загрузки
    на лендинге, справа — канал VTTG в Telegram.
  -->
  <div
    class="vttg-promo flex flex-col overflow-hidden rounded-xl border border-default bg-muted"
  >
    <NuxtLink
      :to="VTTG_PROMO_CARD.to"
      class="group relative flex min-h-44 flex-col justify-end overflow-hidden p-4 no-underline"
    >
      <!-- Фон и затемнение -->
      <div class="absolute inset-0 z-0 select-none">
        <img
          :src="VTTG_PROMO_CARD.backgroundImage"
          alt=""
          aria-hidden="true"
          class="vttg-promo__bg size-full object-cover object-center"
        />

        <div class="vttg-promo__overlay absolute inset-0" />
      </div>

      <div class="relative z-10 flex flex-col gap-2">
        <HomeEyebrow
          :label="VTTG_PROMO_CARD.eyebrow"
          class="vttg-promo__accent"
        />

        <h3 class="text-2xl leading-none font-bold text-white">
          {{ VTTG_PROMO_CARD.title }}
        </h3>

        <p class="text-sm leading-snug text-white/70">
          {{ VTTG_PROMO_CARD.description }}
        </p>

        <span
          class="vttg-promo__accent mt-1 inline-flex items-center gap-1.5 text-sm font-medium"
        >
          {{ VTTG_PROMO_CARD.linkLabel }}

          <UIcon
            :name="VTTG_PROMO_CARD.linkIcon"
            class="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </NuxtLink>

    <div
      class="grid grid-cols-2 divide-x divide-default border-t border-default"
    >
      <UButton
        v-for="action in VTTG_PROMO_ACTIONS"
        :key="action.label"
        v-bind="action"
      />
    </div>
  </div>
</template>

<style scoped>
  .vttg-promo {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .vttg-promo:hover {
    border-color: color-mix(in oklch, var(--vttg-gold) 45%, transparent);
    box-shadow:
      0 12px 30px -12px rgb(0 0 0 / 60%),
      0 0 20px -8px color-mix(in oklch, var(--vttg-gold) 30%, transparent);
  }

  /* Подпись и ссылка лежат на тёмной картинке во всех темах, поэтому
     берут золото VTTG, а не акцент темы: бордовый на чёрном не читается. */
  .vttg-promo__accent {
    color: var(--vttg-gold);
  }

  .vttg-promo__bg {
    opacity: 0.85;
    transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .group:hover .vttg-promo__bg {
    transform: scale(1.05);
  }

  /* Нижние кнопки лежат на фоне темы, а не на картинке: в покое текст
     приглушённый, золото VTTG появляется только при наведении. */
  .vttg-promo__action:hover {
    color: var(--vttg-gold);
  }

  /* Два слоя: горизонтальный держит контраст под текстом, вертикальный
     затемняет низ карточки и стыкует её с фоном страницы. */
  .vttg-promo__overlay {
    background:
      linear-gradient(
        to right,
        rgb(0 0 0 / 70%) 0%,
        rgb(0 0 0 / 40%) 65%,
        rgb(0 0 0 / 10%) 100%
      ),
      linear-gradient(to top, rgb(0 0 0 / 55%) 0%, transparent 100%);
  }
</style>
