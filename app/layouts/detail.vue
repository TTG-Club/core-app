<script setup lang="ts">
  import type { Dayjs } from 'dayjs';
  import type { RouteLocationRaw } from 'vue-router';

  import type { SourceResponse } from '~/shared/types';

  import { CommentsBlock } from '~comments/section';
  import { AppFooter } from '~infrastructure/footer';
  import { EntityVersionTags, getVersionedEntity } from '~ui/entity-versions';

  const {
    copyText = false,
    subtitle = undefined,
    source = undefined,
    dateTime = undefined,
    dateTimeFormat = 'LLL',
    backTo = undefined,
    sectionPath = undefined,
    swipePaths = undefined,
    commentsPath = undefined,
    wide = false,
    editUrl = undefined,
  } = defineProps<{
    title: string | undefined;
    copyText?: boolean;
    subtitle?: string;
    dateTime?: string | number | Date | Dayjs | null;
    dateTimeFormat?: string;
    source?: SourceResponse;
    backTo?: RouteLocationRaw;
    /** Путь раздела: на телефоне свайп листает записи его списка. */
    sectionPath?: string;
    /**
     * Что листать свайпом вместо списка раздела, например подклассы класса;
     * без него листается список.
     */
    swipePaths?: Array<string>;
    /**
     * Адрес, к которому привязаны комментарии, если он не совпадает с адресом
     * страницы: подкласс открывается от каждого своего класса, а обсуждение у
     * него одно.
     */
    commentsPath?: string;
    /**
     * На 2xl колонка растёт до `--max-content-wide`, как на главной, и подвал
     * вместе с ней: для плотных рабочих экранов (админ-панель), которым на
     * 1320px тесно.
     */
    wide?: boolean;
    /**
     * Адрес редактирования записи (`/workshop/classes/paladin-phb`): по нему
     * рядом с источником показываются её версии из других источников.
     */
    editUrl?: string;
  }>();

  const { format } = useDayjs();
  const { copy } = useCopyAndShare();

  /**
   * Открывает другую версию записи её отдельной страницей.
   *
   * @param url Адрес версии в том же разделе.
   */
  function openVersion(url: string): void {
    const entity = getVersionedEntity(editUrl);

    if (entity) {
      navigateTo(`/${entity.section}/${url}`);
    }
  }

  const navbarHidden = useState('navbar-hidden');
  const route = useRoute();

  const page = useTemplateRef('page');

  const { style: swipeStyle } = useSectionSwipe(
    sectionPath,
    page,
    () => route.path,
    () => swipePaths,
  );

  /** Адрес обсуждения: заданный страницей либо её собственный. */
  const commentsTargetPath = computed(() => commentsPath ?? route.path);

  // Запись под пальцем уезжает вбок и не должна растягивать страницу
  const rootClass = computed(() =>
    sectionPath ? 'overflow-x-clip' : undefined,
  );

  const columnClass = computed(() =>
    wide
      ? 'max-w-(--max-content) 2xl:max-w-(--max-content-wide)'
      : 'max-w-(--max-content)',
  );

  const formattedDateTime = computed(() => {
    if (!dateTime) {
      return undefined;
    }

    return format(dateTime, dateTimeFormat);
  });
</script>

<template>
  <div
    class="flex min-h-dvh w-full flex-col"
    :class="rootClass"
  >
    <div
      ref="page"
      class="flex w-full shrink-0 flex-col"
      :style="swipeStyle"
    >
      <div class="w-full shrink-0">
        <div
          class="mx-auto flex w-full flex-col gap-1 p-4 md:pt-6"
          :class="columnClass"
        >
          <div class="flex items-center gap-1">
            <UButton
              v-if="backTo"
              icon="tabler:arrow-left"
              variant="ghost"
              color="neutral"
              size="md"
              square
              class="mr-1 -ml-2"
              @click.left.exact.prevent="navigateTo(backTo)"
            />

            <h2
              v-if="title"
              class="truncate text-2xl text-(--ui-text-highlighted)"
              :class="{ 'cursor-pointer': copyText }"
              @click.left.exact.prevent="copy(title)"
            >
              {{ title }}
            </h2>

            <USkeleton
              v-else
              class="h-8 w-1/4"
            />

            <div
              v-if="$slots.actions"
              :class="[
                'fixed z-1 ml-auto flex shrink-0 gap-1 md:static',
                'right-2 bottom-(--navbar-height) max-md:mb-2',
                'transition-[bottom] duration-200 ease-in-out',
                'max-md:rounded-md max-md:border max-md:border-default',
                'max-md:bg-default/50 max-md:p-1 max-md:shadow-md max-md:backdrop-blur-lg',
                // Без размытия текст под полупрозрачной плашкой мешал бы кнопкам
                'performance:max-md:bg-default',
                navbarHidden ? 'bottom-0' : undefined,
              ]"
            >
              <slot name="actions" />
            </div>
          </div>

          <div
            v-if="subtitle || formattedDateTime || source"
            class="flex items-center gap-1"
          >
            <!-- Переносится, а не обрезается: у инструментов здесь описание
              в предложение, на телефоне оно не влезает в строку -->
            <span
              v-if="subtitle"
              class="min-w-0 text-pretty text-secondary"
              :class="{ 'cursor-pointer': copyText }"
              @click.left.exact.prevent="copy(subtitle)"
            >
              {{ subtitle }}
            </span>

            <div class="ml-auto flex shrink-0 gap-1">
              <span
                v-if="formattedDateTime"
                class="hidden text-secondary md:block"
              >
                {{ formattedDateTime }}
              </span>

              <EntityVersionTags
                :edit-url
                :source
                @select="openVersion"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="w-full shrink-0">
        <div
          class="mx-auto flex w-full flex-col gap-2 px-4 pb-8 lg:gap-3"
          :class="columnClass"
        >
          <slot name="default" />

          <!-- Блок сам решает по пути, включены ли в разделе комментарии -->
          <CommentsBlock :path="commentsTargetPath" />
        </div>
      </div>
    </div>

    <AppFooter :wide="wide" />
  </div>
</template>
