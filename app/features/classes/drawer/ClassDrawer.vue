<script setup lang="ts">
  import type { ClassDetailResponse } from '../model';

  import { ClassBody } from '~classes/body';
  import { UiDrawer } from '~ui/drawer';

  import {
    CLASS_CONTEXT_QUERY_KEY,
    CLASS_SECTION_PATH,
    getClassMarkdown,
    getSubclassPath,
  } from '../model';

  const props = defineProps<{
    url: string;

    /**
     * Скрывает переходы к классу и подклассам: дровер открыт предпросмотром
     * из листа персонажа, и уводить из него некуда.
     */
    hideNavigation?: boolean;
  }>();

  defineEmits<{
    (event: 'close'): void;
  }>();

  /** Текущий URL класса/подкласса — может меняться при inline-навигации */
  const currentUrl = ref(props.url);

  /**
   * Класс, от которого открыт подкласс. Подкласс бывает доступен нескольким
   * классам, и без него сервис отдал бы подкласс от родного класса.
   */
  const contextClassUrl = ref<string>();

  const { data: detail, status } = useEntityDetail<ClassDetailResponse>(() => {
    const address = `/api/v2/classes/${currentUrl.value}`;

    return contextClassUrl.value
      ? `${address}?${new URLSearchParams({ [CLASS_CONTEXT_QUERY_KEY]: contextClassUrl.value })}`
      : address;
  });

  const isLoading = computed(() => status.value === 'pending');
  const isError = computed(() => status.value === 'error');

  // Подкласс копируется вложенным в свой класс, как его открывает страница
  const urlForCopy = computed(() => {
    const parentUrl = detail.value?.parent?.url;

    const path = parentUrl
      ? getSubclassPath(parentUrl, currentUrl.value)
      : `${CLASS_SECTION_PATH}/${currentUrl.value}`;

    return `${getOrigin()}${path}`;
  });

  const editUrl = computed(() => `/workshop/classes/${currentUrl.value}`);

  const markdown = useEntityMarkdown(detail, getClassMarkdown);

  // Дровер остаётся смонтированным после закрытия (`UDrawer` не эмитит
  // `after:leave`), поэтому переиспользуемый оверлей на повторном `open()`
  // лишь меняет проп `url`. Без синхронизации локальный `currentUrl` навсегда
  // застревал на первом открытом классе.
  watch(
    () => props.url,
    (url) => {
      currentUrl.value = url;
      contextClassUrl.value = undefined;
    },
  );

  /**
   * Обработчик inline-навигации — обновляет текущий URL,
   * и запись перечитывается по новому адресу (`useEntityDetail`).
   */
  function handleNavigate(entityUrl: string, classUrl?: string): void {
    currentUrl.value = entityUrl;
    contextClassUrl.value = classUrl;
  }
</script>

<template>
  <UiDrawer
    :title="detail?.name.rus"
    :source="detail?.source"
    :date-time="detail?.updatedAt"
    :url="urlForCopy"
    :edit-url="editUrl"
    :markdown
    :is-loading
    :is-error
    copy-title
    @close="$emit('close')"
  >
    <ClassBody
      v-if="detail"
      :detail="detail"
      :hide-navigation="props.hideNavigation"
      navigate-in-place
      @navigate="handleNavigate"
    />
  </UiDrawer>
</template>
