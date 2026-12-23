<script setup lang="ts">
  import type { ClassDetailResponse } from '~classes/model';

  import { ClassBody } from '~classes/body';
  import { useSubclassPaths } from '~classes/composable';
  import {
    CLASS_CONTEXT_QUERY_KEY,
    CLASS_SECTION_PATH,
    getClassMarkdown,
    getSubclassPath,
  } from '~classes/model';
  import { PageActions } from '~ui/page';
  import { UiResult } from '~ui/result';

  /** Код постоянного перенаправления: поисковики переносят вес на новый адрес. */
  const MOVED_PERMANENTLY = 301;

  const { url, classUrl = undefined } = defineProps<{
    /** Адрес класса или подкласса из строки браузера. */
    url: string;

    /**
     * Класс, от которого открыт подкласс (`/classes/{класс}/{подкласс}`).
     * Пусто — страница класса `/classes/{класс}`.
     */
    classUrl?: string;
  }>();

  const isClientReady = useState('client-ready', () => false);

  onMounted(() => {
    isClientReady.value = true;
  });

  const { greaterOrEqual } = useBreakpoints();
  const isTabletOrHigher = greaterOrEqual(Breakpoint.MD);

  const route = useRoute();

  // Класс уходит в сплит-панель вместе с подклассом: подкласс бывает доступен
  // нескольким классам, и без него панель открыла бы его от родного класса
  const sectionPath = useSectionDetailRedirect('classes', url, {
    [CLASS_CONTEXT_QUERY_KEY]: classUrl,
  });

  // Запрос с сервера несёт куки посетителя: ответ зависит от книг, выключенных
  // у него в профиле
  const requestFetch = useRequestFetch();

  const {
    data: detail,
    error,
    refresh,
  } = await useAsyncData(
    () => `classes-${classUrl ?? ''}-${url}`,
    () =>
      requestFetch<ClassDetailResponse>(`/api/v2/classes/${url}`, {
        query: { [CLASS_CONTEXT_QUERY_KEY]: classUrl },
      }),
  );

  /**
   * Где запись живёт на самом деле: подкласс — вложенным в класс, от которого
   * показан (сервис отдаёт его родителем), класс — в корне раздела. Адреса
   * берутся из ответа: запись или класс могли переехать на новый адрес.
   */
  const actualPath = computed(() => {
    if (!detail.value) {
      return undefined;
    }

    const parentUrl = detail.value.parent?.url;

    return parentUrl
      ? getSubclassPath(parentUrl, detail.value.url)
      : `${CLASS_SECTION_PATH}/${detail.value.url}`;
  });

  // Прежний плоский адрес подкласса и переехавшие записи ведут на текущий
  // адрес; параметры и якорь сохраняются (ссылка на комментарий)
  watch(
    actualPath,
    (path) => {
      if (!path || path === route.path) {
        return;
      }

      navigateTo(
        { path, query: route.query, hash: route.hash },
        { replace: true, redirectCode: MOVED_PERMANENTLY },
      );
    },
    { immediate: true },
  );

  /**
   * Канонический адрес подкласса — от родительского класса: у подкласса,
   * доступного нескольким классам, страниц несколько, а запись одна.
   */
  const canonicalPath = computed(() => {
    const homeClassUrl =
      detail.value?.availableFor?.[0]?.url ?? detail.value?.parent?.url;

    return detail.value && homeClassUrl
      ? getSubclassPath(homeClassUrl, detail.value.url)
      : undefined;
  });

  useHead(() => {
    if (!canonicalPath.value) {
      return {};
    }

    return {
      link: [
        { rel: 'canonical', href: `${getOrigin()}${canonicalPath.value}` },
      ],
    };
  });

  /** Обсуждение подкласса одно на все классы, которым он доступен. */
  const commentsPath = computed(() =>
    classUrl ? `${CLASS_SECTION_PATH}/${url}` : undefined,
  );

  const markdown = useEntityMarkdown(detail, getClassMarkdown);

  /** Возврат от подкласса к странице его класса. */
  const backTo = computed(() => {
    const parentUrl = detail.value?.parent?.url;

    return parentUrl ? `${CLASS_SECTION_PATH}/${parentUrl}` : undefined;
  });

  // Подкласс листает соседние подклассы своего класса, а не список
  const subclassPaths = await useSubclassPaths(detail.value?.parent?.url);

  useSeoMeta({
    title: getSeoTitle,
    description: getSeoDescription,
    // ogImage: () => getSeoImageUrl(detail.value?.image),
    author: () => (detail.value ? detail.value.source.name.rus : undefined),
    titleTemplate: '%s | Классы D&D 5 2024',
  });

  function getSeoTitle() {
    if (!detail.value) {
      return '';
    }

    return getSlicedString(detail.value.name.rus, 26);
  }

  function getSeoDescription() {
    if (!detail.value) {
      return '';
    }

    return getSlicedString(
      `${detail.value.name.rus} [${detail.value.name.eng}] — игровой класс в D&D 5 (редакция 2024 года).`,
      160,
    );
  }

  const title = computed(() => {
    if (!detail.value) {
      return '';
    }

    if (!isClientReady.value) {
      return detail.value.name.rus;
    }

    if (detail.value.parent && isTabletOrHigher.value) {
      return `${detail.value.parent.name.rus} ${detail.value.name.rus}`;
    }

    return detail.value.name.rus;
  });

  const subtitle = computed(() => {
    if (!detail.value) {
      return '';
    }

    if (!isClientReady.value) {
      return detail.value.name.eng;
    }

    if (detail.value.parent && isTabletOrHigher.value) {
      return `${detail.value.parent.name.eng} ${detail.value.name.eng}`;
    }

    return detail.value.name.eng;
  });

  const editUrl = computed(() => `/workshop/classes/${url}`);
</script>

<template>
  <NuxtLayout
    id="classes-base"
    name="detail"
    :edit-url="editUrl"
    :section-path="sectionPath"
    :swipe-paths="subclassPaths"
    :comments-path="commentsPath"
    :title
    :subtitle
    :source="detail?.source"
    :date-time="detail?.updatedAt"
    :back-to="backTo"
    copy-text
  >
    <template #actions>
      <PageActions
        :edit-url="editUrl"
        :close-url="{ name: 'classes' }"
        :markdown
      />
    </template>

    <template #default>
      <div v-if="detail">
        <ClassBody :detail="detail" />
      </div>

      <UiResult
        v-else
        :error
        status="error"
        title="Ошибка"
      >
        <template #extra>
          <UButton @click.left.exact.prevent="refresh()"> Обновить</UButton>

          <UButton
            variant="ghost"
            @click.left.exact.prevent="navigateTo(CLASS_SECTION_PATH)"
          >
            Вернуться в список
          </UButton>
        </template>
      </UiResult>
    </template>
  </NuxtLayout>
</template>
