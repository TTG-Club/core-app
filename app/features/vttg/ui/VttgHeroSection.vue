<script setup lang="ts">
  import {
    VTTG_DOWNLOAD_SECTION_ID,
    VTTG_FAQ_EXTERNAL_LINK_REL,
    VTTG_FAQ_EXTERNAL_LINK_TARGET,
    VTTG_HERO_ART,
    VTTG_HERO_CONTENT,
    VTTG_HERO_DEMO_LINK,
    VTTG_HERO_DOWNLOAD_BUTTON,
    VTTG_HERO_FACTS,
    VTTG_TELEGRAM_BANNER,
  } from '../model';

  const { scrollToAnchor } = useAnchorScroll();

  const artStyle = { backgroundImage: `url(${VTTG_HERO_ART})` };

  /** Плавно прокручивает страницу к блоку загрузок. */
  function handleDownloadClick() {
    scrollToAnchor(VTTG_DOWNLOAD_SECTION_ID);
  }
</script>

<template>
  <section class="vttg-hero relative isolate overflow-hidden">
    <!-- Cinematic backdrop -->
    <div
      class="vttg-hero__backdrop"
      aria-hidden="true"
    >
      <!-- Фон задан через CSS, а не тегом img: картинки из разметки Google
           считает содержимым страницы и показывает в выдаче. -->
      <div
        class="vttg-hero__image"
        :style="artStyle"
      />

      <div class="vttg-hero__scrim" />

      <div class="vttg-hero__fade" />
    </div>

    <div
      class="relative z-10 flex flex-col items-center px-6 pt-10 pb-80 text-center md:min-h-[92svh] md:pb-16"
    >
      <!-- Фирменный цвет площадки приходит переменной: у Tailwind для него
           нет утилиты. -->
      <NuxtLink
        v-if="VTTG_TELEGRAM_BANNER"
        :to="VTTG_TELEGRAM_BANNER.url"
        :target="VTTG_FAQ_EXTERNAL_LINK_TARGET"
        :rel="VTTG_FAQ_EXTERNAL_LINK_REL"
        class="vttg-hero__anim vttg-hero__anim--1 group mb-5 flex items-center gap-2 rounded-full border border-default bg-default/60 py-1.5 pr-3 pl-2 text-sm text-default backdrop-blur-sm transition-colors hover:border-accented hover:text-highlighted"
        :style="{ '--community-color': VTTG_TELEGRAM_BANNER.color }"
      >
        <span
          class="vttg-hero__news-badge flex size-6 shrink-0 items-center justify-center rounded-full"
        >
          <UIcon
            :name="VTTG_TELEGRAM_BANNER.icon"
            class="size-3.5"
            aria-hidden="true"
          />
        </span>

        {{ VTTG_TELEGRAM_BANNER.text }}

        <UIcon
          :name="VTTG_TELEGRAM_BANNER.actionIcon"
          class="size-4 text-muted transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </NuxtLink>

      <h1
        class="vttg-hero__title vttg-hero__anim vttg-hero__anim--1 text-6xl leading-[1.15] font-bold tracking-widest text-highlighted md:text-7xl"
      >
        {{ VTTG_HERO_CONTENT.titleLead }}<br />

        <span class="vttg-hero__accent">{{
          VTTG_HERO_CONTENT.titleAccent
        }}</span>
      </h1>

      <p
        class="vttg-hero__text vttg-hero__anim vttg-hero__anim--2 mt-5 max-w-2xl text-lg text-default sm:text-xl"
      >
        {{ VTTG_HERO_CONTENT.descriptionLead }}<br />
        {{ VTTG_HERO_CONTENT.descriptionTrail }}
      </p>

      <div
        class="vttg-hero__anim vttg-hero__anim--3 mt-7 flex flex-wrap items-center justify-center gap-4"
      >
        <UButton
          v-bind="VTTG_HERO_DOWNLOAD_BUTTON"
          class="vttg-hero-button--primary vttg-hero-button"
          @click.left.exact.prevent="handleDownloadClick"
        />

        <UButton
          v-bind="VTTG_HERO_DEMO_LINK"
          class="vttg-hero-button--secondary vttg-hero-button"
        />
      </div>

      <ul
        class="vttg-hero__anim vttg-hero__anim--4 mt-7 flex flex-col items-center gap-x-8 gap-y-2 sm:flex-row sm:flex-wrap sm:justify-center"
      >
        <li
          v-for="fact in VTTG_HERO_FACTS"
          :key="fact.label"
          class="vttg-hero__text flex items-center gap-2 text-sm text-default"
        >
          <UIcon
            :name="fact.icon"
            class="vttg-hero__fact-icon size-5 shrink-0"
            aria-hidden="true"
          />

          {{ fact.label }}
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
  /* ── Cinematic backdrop ─────────────────────────────── */
  .vttg-hero__backdrop {
    position: absolute;
    z-index: 0;
    inset: 0;
  }

  /* На телефоне арт стоит полосой под текстом и растворяется кверху */
  .vttg-hero__image {
    position: absolute;
    inset: auto 0 0;

    height: 22rem;

    background-repeat: no-repeat;
    background-position: center;
    background-size: cover;

    mask-image: linear-gradient(to bottom, transparent, black 35%);
  }

  /* На широком экране арт выше экрана и прижат к верху: светящаяся карта
     уходит в нижнюю половину, под текст, а тёмный чердак остаётся фоном
     заголовка */
  @media (width >= 768px) {
    .vttg-hero__image {
      inset: 0 0 -36%;
      height: auto;
      background-position: center top;
      mask-image: none;
    }
  }

  /* Затемнение под заголовком: арт остаётся ярким в нижней половине */
  .vttg-hero__scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      color-mix(in oklch, var(--ui-bg) 80%, transparent) 0%,
      color-mix(in oklch, var(--ui-bg) 60%, transparent) 40%,
      transparent 60%
    );
  }

  /* Низ растворяется в фоне страницы */
  .vttg-hero__fade {
    position: absolute;
    inset: 0;
    background: linear-gradient(to bottom, transparent 86%, var(--ui-bg) 100%);
  }

  /* ── Title ──────────────────────────────────────────── */
  .vttg-hero__title {
    text-shadow: 0 2px 30px rgb(0 0 0 / 55%);
  }

  .vttg-hero__accent {
    color: var(--vttg-gold);
    text-shadow:
      0 4px 16px rgb(0 0 0 / 20%),
      0 2px 8px rgb(0 0 0 / 25%),
      0 0 32px color-mix(in oklch, var(--vttg-gold) 20%, transparent);
  }

  /* Текст поверх арта: тень держит его читаемым на светлых участках */
  .vttg-hero__text {
    text-shadow: 0 1px 12px var(--ui-bg);
  }

  .vttg-hero__fact-icon {
    color: var(--vttg-gold);
  }

  /* Значок в цвете площадки на её же приглушённой подложке */
  .vttg-hero__news-badge {
    color: color-mix(
      in oklch,
      var(--community-color) 60%,
      var(--ui-text-highlighted)
    );
    background: color-mix(in oklch, var(--community-color) 25%, transparent);
  }

  /* ── Entrance motion ────────────────────────────────── */
  @keyframes vttg-hero-rise {
    from {
      transform: translateY(16px);
      opacity: 0;
    }

    to {
      transform: translateY(0);
      opacity: 1;
    }
  }

  .vttg-hero__anim {
    opacity: 0;
    animation: vttg-hero-rise 0.7s cubic-bezier(0.22, 0.61, 0.36, 1) forwards;
  }

  .vttg-hero__anim--1 {
    animation-delay: 0.05s;
  }

  .vttg-hero__anim--2 {
    animation-delay: 0.2s;
  }

  .vttg-hero__anim--3 {
    animation-delay: 0.35s;
  }

  .vttg-hero__anim--4 {
    animation-delay: 0.5s;
  }

  @media (prefers-reduced-motion: reduce) {
    .vttg-hero__anim {
      opacity: 1;
      animation: none;
    }
  }
</style>
