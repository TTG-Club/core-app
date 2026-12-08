<script setup lang="ts">
  import type { HomeHeroMotionState } from './model';

  import {
    getFestiveTreeView,
    HOME_HERO_FESTIVE_STAR,
    HOME_HERO_FESTIVE_TREES,
  } from './model';

  const { state } = defineProps<{
    /** Мигают, замерли или горят ровно (см. `useHomeHeroMotion`) */
    state: HomeHeroMotionState;
  }>();

  const styles = useCssModule();

  // Геометрия не меняется: считаем её один раз
  const trees = HOME_HERO_FESTIVE_TREES.map(getFestiveTreeView);

  const isAnimated = computed(() => state !== 'static');
  const isPaused = computed(() => state === 'paused');

  const rootClass = computed(() => [
    styles.root,
    isAnimated.value ? styles.twinkling : undefined,
    isPaused.value ? styles.paused : undefined,
  ]);
</script>

<template>
  <!--
    Огоньки на наряженных ёлках зимней карты. Лежат над картой, а не в ней:
    карта в шапке бледная, а огоньки должны гореть.

    Мигание — только прозрачность крошечных слоёв (по слою на огонёк), такую
    анимацию браузер ведёт в композиторе. Без анимации (телефон,
    «меньше движения», выключено кнопкой) огоньки просто горят.
  -->
  <div
    aria-hidden="true"
    :class="rootClass"
  >
    <div
      v-for="tree in trees"
      :key="tree.key"
      :style="tree.style"
      :class="$style.tree"
    >
      <span
        v-for="light in tree.lights"
        :key="light.key"
        :style="light.style"
        :class="$style.light"
      >
        <svg
          :viewBox="tree.lightViewBox"
          :fill="light.color"
        >
          <circle
            :r="tree.lightGlowRadius"
            :class="$style.glow"
          />

          <circle :r="tree.lightCoreRadius" />
        </svg>
      </span>

      <!-- Свечение звезды дышит своим слоем, сама звезда горит ровно -->
      <span :class="$style.starHalo">
        <svg
          :viewBox="tree.viewBox"
          :fill="HOME_HERO_FESTIVE_STAR.fill"
        >
          <circle
            :r="tree.starHaloRadius"
            :class="$style.starGlow"
          />
        </svg>
      </span>

      <svg :viewBox="tree.viewBox">
        <path
          :d="tree.starPath"
          :fill="HOME_HERO_FESTIVE_STAR.fill"
          :stroke="HOME_HERO_FESTIVE_STAR.stroke"
          :class="$style.star"
        />
      </svg>
    </div>
  </div>
</template>

<style module lang="scss">
  .root {
    pointer-events: none;
    contain: strict;
  }

  .tree {
    position: absolute;
    aspect-ratio: 1;
  }

  .tree svg,
  .starHalo {
    position: absolute;
    inset: 0;
  }

  /* Слой огонька: место и размер — из скрипта, в процентах слоя ёлки */
  .light {
    position: absolute;
    aspect-ratio: 1;
  }

  .tree svg {
    overflow: visible;
    display: block;
    width: 100%;
    height: 100%;
  }

  .glow {
    opacity: 0.35;
  }

  /* Цвета звезды — атрибутами из `HOME_HERO_FESTIVE_STAR` */
  .star {
    stroke-linejoin: round;
    stroke-width: 0.8;
  }

  .starGlow {
    opacity: 0.4;
  }

  /* Каждый огонёк плавно гаснет и разгорается сам по себе: период и сдвиг
     у него свои (инлайн-стилем), поэтому общего такта нет — гаснут по одному.
     Большую часть периода огонёк горит, так что ёлка всегда светится */
  .twinkling .light {
    animation-name: festive-fade;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
  }

  .twinkling .starHalo {
    animation: festive-star 2.8s ease-in-out infinite;
  }

  .paused .light,
  .paused .starHalo {
    animation-play-state: paused;
  }

  @keyframes festive-fade {
    0%,
    45% {
      opacity: 1;
    }

    70% {
      opacity: 0.1;
    }

    100% {
      opacity: 1;
    }
  }

  @keyframes festive-star {
    0%,
    100% {
      opacity: 0.5;
    }

    50% {
      opacity: 1;
    }
  }
</style>
