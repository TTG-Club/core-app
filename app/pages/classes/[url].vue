<script setup lang="ts">
  import type { ClassDetailResponse } from '~classes/model';

  import { ClassBody } from '~classes/body';
  import { useSubclassPaths } from '~classes/composable';
  import {
    CLASS_CONTEXT_QUERY_KEY,
    CLASS_SECTION_PATH,
    getClassMarkdown,
  } from '~classes/model';
  import { PageActions } from '~ui/page';
  import { UiResult } from '~ui/result';

  const isClientReady = useState('client-ready', () => false);

  onMounted(() => {
    isClientReady.value = true;
  });

  const { greaterOrEqual } = useBreakpoints();
  const isTabletOrHigher = greaterOrEqual(Breakpoint.MD);

  const route = useRoute();
  const { url } = route.params;

  /**
   * Класс, в контексте которого открыт подкласс (`?class=`): подкласс бывает
   * доступен нескольким классам. Пусто — родительский класс.
   */
  const classContext = computed(() => {
    const value = route.query[CLASS_CONTEXT_QUERY_KEY];

    return typeof value === 'string' && value ? value : undefined;
  });

  const sectionPath = useSectionDetailRedirect('classes');

  const {
    data: detail,
    error,
    refresh,
  } = await useAsyncData(
    () => `classes-${url}-${classContext.value ?? ''}`,
    () =>
      $fetch<ClassDetailResponse>(`/api/v2/classes/${url}`, {
        query: { [CLASS_CONTEXT_QUERY_KEY]: classContext.value },
      }),
  );

  // Запись могла переехать на новый адрес: по прежнему сервис отдаёт её же
  useEntityUrlRedirect(() => detail.value?.url);

  const markdown = useEntityMarkdown(detail, getClassMarkdown);

  /** Возврат от подкласса к странице его класса. */
  const backTo = computed(() => {
    const parentUrl = detail.value?.parent?.url;

    return parentUrl ? `/classes/${parentUrl}` : undefined;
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
    :section-path="sectionPath"
    :swipe-paths="subclassPaths"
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
