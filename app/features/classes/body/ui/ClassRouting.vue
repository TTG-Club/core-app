<script setup lang="ts">
  import type { CommandPaletteGroup } from '@nuxt/ui';

  import type { NameResponse } from '~/shared/types';

  import type { ClassLinkResponse } from '../../model';

  import { uniqBy } from 'es-toolkit';

  import { MulticlassDrawer } from '~classes/multiclass-drawer';
  import { SourceTag } from '~ui/source-tag';

  import { useSubclassSourceFilter } from '../../composable';
  import { CLASS_CONTEXT_QUERY_KEY, getSubclassPath } from '../../model';
  import { CLASS_SECTION_ANCHOR } from './constants';

  const {
    url,
    name,
    parent = undefined,
    hasSpells = false,
    navigateInPlace = false,
    inSplit = false,
    hideNavigation = false,
  } = defineProps<{
    url: string;
    name: NameResponse;
    parent?: ClassLinkResponse;
    hasDescription?: boolean;
    hasSpells?: boolean;

    /**
     * Скрывает переходы к классу и его подклассам: в предпросмотре из листа
     * персонажа они уводят от того, ради чего описание открыли.
     */
    hideNavigation?: boolean;
    /**
     * Включает inline-навигацию: подкласс/класс переключаются
     * внутри текущего контейнера (drawer) без перехода на отдельную страницу.
     */
    navigateInPlace?: boolean;
    /**
     * Отображается в сплит-панели — навигация обновляет query.detail.
     */
    inSplit?: boolean;
  }>();

  const emit = defineEmits<{
    /**
     * Навигация к другому классу/подклассу внутри текущего контейнера.
     * У подкласса вторым аргументом идёт класс, от которого он выбран: один
     * подкласс бывает доступен нескольким классам.
     */
    (event: 'navigate', entityUrl: string, contextClassUrl?: string): void;
  }>();

  const { data: subclasses, status } = await useAsyncData(
    computed(() => `class-${parent ? parent.url : url}-subclasses`),
    () =>
      $fetch<Array<ClassLinkResponse>>(
        `/api/v2/classes/${parent ? parent.url : url}/subclasses`,
      ),
  );

  // Источники, выбранные в фильтре раздела, сужают и подклассы
  const { visibleSubclasses, hiddenLabel } =
    useSubclassSourceFilter(subclasses);

  /** Кнопка подклассов доступна, если они есть, — даже скрытые фильтром. */
  const hasSubclasses = computed(() => !!subclasses.value?.length);

  /** Сколько подклассов видно с учётом фильтра; ноль на бейдже не показывается. */
  const visibleSubclassCount = computed(
    () => visibleSubclasses.value?.length || undefined,
  );

  /** Класс, подклассы которого выбираются: сам класс либо класс подкласса. */
  const classUrl = computed(() => (parent ? parent.url : url));

  const search = ref<string>();

  const isLoading = computed(() => status.value === 'pending');

  // Модальное окно для создания мультикласса
  const overlay = useOverlay();

  const multiclassDrawer = overlay.create(MulticlassDrawer, {
    destroyOnClose: true,
  });

  /**
   * Пропсы передаются в `open`, а не в `create`: `useOverlay` запоминает
   * переданные при создании пропсы снимком, а компонент переиспользуется при
   * inline-навигации между классами (drawer и сплит-панель). Со снимком дровер
   * открывался бы с классом, который открыли первым.
   */
  function openMulticlassDrawer(): void {
    multiclassDrawer.open({
      url, // URL текущей страницы (подкласса, если есть)
      name,
      parent, // Основной класс, если текущий - подкласс
      onClose: () => multiclassDrawer.close(),
    });
  }

  const route = useRoute();
  const router = useRouter();

  /** Ссылка на popover для программного закрытия после выбора подкласса */
  const popoverOpen = ref(false);

  /** Навигация изолирована от основного роутера (drawer или split) */
  const isInlineNavigation = computed(() => navigateInPlace || inSplit);

  /**
   * Обработчик выбора подкласса из CommandPalette.
   * В drawer — переключает содержимое inline.
   * В сплит-режиме — обновляет query.detail.
   * В обычном режиме — навигирует стандартным роутером.
   */
  function handleSubclassSelect(subclassUrl: string): void {
    popoverOpen.value = false;

    if (inSplit) {
      router.push({
        query: {
          ...route.query,
          detail: subclassUrl,
          [CLASS_CONTEXT_QUERY_KEY]: classUrl.value,
        },
      });

      return;
    }

    emit('navigate', subclassUrl, classUrl.value);
  }

  /**
   * Обработчик клика по кнопке «Класс» — возврат к основному классу.
   * В обычном режиме не блокирует дефолтную навигацию через `:to`.
   */
  function handleClassNavigation(event: MouseEvent): void {
    if (!isInlineNavigation.value) {
      return;
    }

    event.preventDefault();

    const classUrl = parent ? parent.url : url;

    if (inSplit) {
      router.push({
        query: {
          ...route.query,
          detail: classUrl,
          [CLASS_CONTEXT_QUERY_KEY]: undefined,
        },
      });

      return;
    }

    emit('navigate', classUrl);
  }

  /** Прокрутка к блоку описания внутри текущего контейнера */
  function scrollToDescription(): void {
    document.getElementById(CLASS_SECTION_ANCHOR.description)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  const groups = computed<Array<CommandPaletteGroup>>(() => {
    if (!visibleSubclasses.value?.length) {
      return [];
    }

    return uniqBy(
      visibleSubclasses.value.map((subclass) => subclass.source.group),
      (group) => group.label,
    ).map((group) => ({
      id: group.label,
      label: group.rus,
      items: visibleSubclasses.value
        ?.filter((subclass) => subclass.source.group.label === group.label)
        .map((subclass) => ({
          id: subclass.url,
          label: subclass.name.rus,
          suffix: subclass.name.eng ? `[${subclass.name.eng}]` : undefined,
          source: subclass.source,
          ...(isInlineNavigation.value
            ? { onSelect: () => handleSubclassSelect(subclass.url) }
            : { to: getSubclassPath(classUrl.value, subclass.url) }),
        })),
    }));
  });
</script>

<template>
  <div class="flex w-auto flex-wrap gap-2">
    <UButton
      v-if="!hideNavigation"
      :to="
        isInlineNavigation ? undefined : `/classes/${parent ? parent.url : url}`
      "
      variant="soft"
      color="secondary"
      size="md"
      @click.left.exact="handleClassNavigation"
    >
      <div class="flex flex-col items-start leading-tight">
        <span class="text-xs text-secondary"> Класс: </span>

        <span>{{ parent ? parent.name.rus : name.rus }}</span>
      </div>
    </UButton>

    <UPopover
      v-if="!hideNavigation"
      v-model:open="popoverOpen"
      :ui="{ content: 'p-0' }"
      modal
      arrow
    >
      <template #default="{ open }">
        <UButton
          :disabled="!hasSubclasses"
          :loading="isLoading"
          :variant="'soft'"
          :active="open"
          active-variant="soft"
          color="primary"
          class="gap-2"
          size="md"
        >
          <UBadge
            v-if="visibleSubclassCount"
            variant="subtle"
            color="primary"
            size="lg"
          >
            {{ visibleSubclassCount }}
          </UBadge>

          <div class="flex flex-col items-start leading-tight">
            <span class="text-left text-xs text-secondary"> Подкласс: </span>

            <span class="text-left">
              {{ parent ? name.rus : 'Выбрать' }}
            </span>
          </div>
        </UButton>
      </template>

      <template #content>
        <UCommandPalette
          v-model:search-term="search"
          placeholder="Поиск подкласса..."
          :autofocus="false"
          :groups
          :ui="{
            input: '[&>input]:h-8 [&>input]:text-sm',
            content: 'max-h-80',
          }"
        >
          <template #item-trailing="{ item }">
            <SourceTag :source="item.source" />
          </template>

          <template
            v-if="hiddenLabel"
            #footer
          >
            <p class="px-1.5 py-1 text-xs text-muted">{{ hiddenLabel }}</p>
          </template>
        </UCommandPalette>
      </template>
    </UPopover>

    <UButton
      v-if="hasSpells"
      icon="tabler:vocabulary"
      :to="{
        path: '/spells',
        query: {
          className: parent ? parent.url : url,
          subclassName: parent ? url : undefined,
        },
      }"
      target="_blank"
      variant="soft"
      color="secondary"
      size="md"
    >
      <div class="flex flex-col items-start leading-tight">
        <span class="text-xs text-secondary">Список:</span>

        <span>Заклинаний</span>
      </div>
    </UButton>

    <UButton
      variant="soft"
      color="primary"
      size="md"
      @click.left.exact.prevent.stop="openMulticlassDrawer"
    >
      <div class="flex flex-col items-start leading-tight">
        <span class="text-left text-xs text-secondary"> Создать </span>

        <span class="text-left">Мультикласс</span>
      </div>
    </UButton>

    <UButton
      v-if="hasDescription"
      class="hidden md:block"
      variant="soft"
      color="secondary"
      size="md"
      @click.left.exact.prevent="scrollToDescription"
    >
      <div class="flex flex-col items-start leading-tight">
        <span class="text-xs text-secondary">О классе</span>

        <span>Описание</span>
      </div>
    </UButton>
  </div>
</template>
