<script setup lang="ts">
  import { getScreenshotThumbnailAlt } from '../model';
  import BugReportScreenshotModal from './BugReportScreenshotModal.vue';

  /**
   * Скриншоты записи в админке и в «Моих багрепортах».
   *
   * Один снимок показывается крупно, как раньше; несколько — плиткой
   * миниатюр. Щелчок открывает окно просмотра на выбранном снимке, дальше
   * между ними листают в самом окне.
   */
  const {
    urls,
    alt,
    compact = false,
  } = defineProps<{
    /** Адреса скриншотов по порядку. */
    urls: ReadonlyArray<string>;

    /** Заголовок окна просмотра. */
    title: string;

    /** Подпись картинок для скринридера. */
    alt: string;

    /** Узкая карточка: снимок и плитка помельче. */
    compact?: boolean;
  }>();

  const isModalOpen = ref(false);
  const openedIndex = ref(0);

  const widthClass = computed(() => (compact ? 'max-w-md' : 'max-w-2xl'));

  const singleImageClass = computed(() =>
    compact ? 'max-h-64' : 'max-h-[350px]',
  );

  /**
   * Открывает окно просмотра на снимке.
   *
   * @param index Номер снимка, с нуля.
   */
  function open(index: number): void {
    openedIndex.value = index;
    isModalOpen.value = true;
  }

  /** Миниатюры с подписями для скринридера */
  const thumbnails = computed(() =>
    urls.map((url, index) => ({
      url,
      index,
      alt: getScreenshotThumbnailAlt(alt, index),
    })),
  );
</script>

<template>
  <div
    v-if="urls.length === 1"
    :class="[
      'relative overflow-hidden rounded-xl border border-default bg-muted transition-colors hover:border-accented',
      widthClass,
    ]"
  >
    <img
      :src="urls[0]"
      :alt="alt"
      loading="lazy"
      :class="[singleImageClass, 'w-full cursor-zoom-in object-contain']"
      @click.left.exact.prevent="open(0)"
    />
  </div>

  <div
    v-else-if="urls.length > 1"
    :class="['grid grid-cols-2 gap-2 sm:grid-cols-3', widthClass]"
  >
    <UButton
      v-for="thumbnail in thumbnails"
      :key="thumbnail.url"
      :aria-label="thumbnail.alt"
      variant="outline"
      color="neutral"
      class="aspect-video cursor-zoom-in overflow-hidden p-0"
      @click.left.exact.prevent="open(thumbnail.index)"
    >
      <img
        :src="thumbnail.url"
        :alt="thumbnail.alt"
        loading="lazy"
        class="size-full object-contain"
      />
    </UButton>
  </div>

  <BugReportScreenshotModal
    v-if="urls.length"
    v-model:open="isModalOpen"
    v-model:index="openedIndex"
    :urls="urls"
    :title="title"
    :alt="alt"
  />
</template>
