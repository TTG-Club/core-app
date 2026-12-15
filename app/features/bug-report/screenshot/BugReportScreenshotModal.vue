<script setup lang="ts">
  import {
    getScreenshotModalPositionLabel,
    getScreenshotModalTitle,
    SCREENSHOT_MODAL_FIT_LABEL,
    SCREENSHOT_MODAL_NEXT_LABEL,
    SCREENSHOT_MODAL_PREVIOUS_LABEL,
    SCREENSHOT_MODAL_UI,
    SCREENSHOT_MODAL_ZOOM_LABEL,
    SCREENSHOT_ORIGINAL_LINK_LABEL,
  } from '../model';

  /**
   * Окно просмотра скриншота баг-репорта: общее для админки и «Моих
   * багрепортов», чтобы снимок в обоих местах открывался одинаково.
   *
   * Снимок приходит в разрешении экрана того, кто его прислал (бывает и 4K), а
   * окно вписывает его в экран целиком. Чтобы разглядеть мелочи, по щелчку
   * снимок увеличивается, а рамка уезжает в прокрутку.
   *
   * Скриншотов у записи бывает несколько: между ними листают стрелками окна
   * или клавишами ← и →.
   */
  const props = defineProps<{
    /** Адреса файлов скриншотов по порядку. */
    urls: ReadonlyArray<string>;

    /** Заголовок окна. */
    title: string;

    /** Подпись картинки для скринридера. */
    alt: string;
  }>();

  const isOpen = defineModel<boolean>('open', { required: true });

  /** Номер показанного скриншота, с нуля. */
  const index = defineModel<number>('index', { default: 0 });

  const currentUrl = computed(
    () => props.urls[index.value] ?? props.urls[0] ?? '',
  );

  const hasSeveral = computed(() => props.urls.length > 1);

  /** Заголовок с позицией: «… · 2 из 3», если скриншотов несколько. */
  const modalTitle = computed(() =>
    getScreenshotModalTitle(props.title, index.value, props.urls.length),
  );

  /** Позиция показанного скриншота: «2 из 3». */
  const positionLabel = computed(() =>
    getScreenshotModalPositionLabel(index.value, props.urls.length),
  );

  /**
   * Листает скриншоты по кругу.
   *
   * @param step +1 — следующий, −1 — предыдущий.
   */
  function shift(step: number): void {
    const count = props.urls.length;

    if (count > 1) {
      index.value = (index.value + step + count) % count;
    }
  }

  onKeyStroke('ArrowLeft', () => {
    if (isOpen.value) {
      shift(-1);
    }
  });

  onKeyStroke('ArrowRight', () => {
    if (isOpen.value) {
      shift(1);
    }
  });

  // Увеличенный снимок: по щелчку вместо вписанного в экран.
  const isZoomed = ref(false);

  /**
   * Рамка: увеличенный снимок не влезает, поэтому она растёт до высоты экрана и
   * прокручивается сама. Высота та же, что у вписанного снимка с отбивками
   * рамки, — иначе прокрутка появилась бы ещё и у всего окна.
   */
  const frameClass = computed(() =>
    isZoomed.value
      ? 'max-h-[calc(100dvh-13rem)] overflow-auto rounded-lg bg-muted p-2'
      : 'flex items-center justify-center overflow-hidden rounded-lg bg-muted p-2',
  );

  /**
   * Картинка: вписанная в экран не растягивается сверх своего разрешения (от
   * растяжения снимок стал бы мыльным). Увеличенная растягивается на всю
   * ширину окна, а снимок шире окна показывается в своём настоящем размере:
   * присланный снимок часто и так влезает в экран, и без растяжения увеличение
   * ничего бы не меняло. Из высоты вычтены шапка окна и отбивки, иначе окно
   * уезжает в прокрутку целиком.
   */
  const imageClass = computed(() =>
    isZoomed.value
      ? 'min-w-full max-w-none cursor-zoom-out'
      : 'max-h-[calc(100dvh-14rem)] max-w-full cursor-zoom-in object-contain',
  );

  /** Подпись переключателя: она же объясняет, что будет по щелчку. */
  const zoomLabel = computed(() =>
    isZoomed.value ? SCREENSHOT_MODAL_FIT_LABEL : SCREENSHOT_MODAL_ZOOM_LABEL,
  );

  /** Переключение между «вписать в экран» и настоящим размером снимка. */
  function toggleZoom() {
    isZoomed.value = !isZoomed.value;
  }

  // Закрытое окно и другой снимок забывают увеличение: открывать снимок
  // всегда лучше целиком.
  watch([isOpen, index], () => {
    isZoomed.value = false;
  });
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="modalTitle"
    :ui="SCREENSHOT_MODAL_UI"
  >
    <template #body>
      <div class="flex flex-col gap-2">
        <div :class="frameClass">
          <img
            :src="currentUrl"
            :alt="alt"
            :class="imageClass"
            @click.left.exact.prevent="toggleZoom"
          />
        </div>

        <div class="flex items-center justify-end gap-4 text-xs text-muted">
          <div
            v-if="hasSeveral"
            class="mr-auto flex items-center gap-1"
          >
            <UButton
              icon="tabler:chevron-left"
              variant="ghost"
              color="neutral"
              size="sm"
              :title="SCREENSHOT_MODAL_PREVIOUS_LABEL"
              :aria-label="SCREENSHOT_MODAL_PREVIOUS_LABEL"
              @click.left.exact.prevent="shift(-1)"
            />

            <span>{{ positionLabel }}</span>

            <UButton
              icon="tabler:chevron-right"
              variant="ghost"
              color="neutral"
              size="sm"
              :title="SCREENSHOT_MODAL_NEXT_LABEL"
              :aria-label="SCREENSHOT_MODAL_NEXT_LABEL"
              @click.left.exact.prevent="shift(1)"
            />
          </div>

          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 hover:text-primary"
            @click.left.exact.prevent="toggleZoom"
          >
            <UIcon
              :name="isZoomed ? 'tabler:zoom-scan' : 'tabler:zoom-in'"
              class="size-3.5 shrink-0"
            />

            <span>{{ zoomLabel }}</span>
          </button>

          <a
            :href="currentUrl"
            target="_blank"
            rel="noopener"
            class="flex items-center gap-1 hover:text-primary"
          >
            <span>{{ SCREENSHOT_ORIGINAL_LINK_LABEL }}</span>

            <UIcon
              name="tabler:external-link"
              class="size-3.5 shrink-0"
            />
          </a>
        </div>
      </div>
    </template>
  </UModal>
</template>
