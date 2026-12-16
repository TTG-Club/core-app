<script setup lang="ts">
  import type { RouteLocationRaw } from 'vue-router';

  import { DmScreenAddButton } from '~dm-screen/add-button';
  import { WorkshopCopyButton } from '~workshop/copy/ui';

  import { CopyButton, CopyMarkdownButton } from '../copy-button';

  const {
    closeUrl = undefined,
    editUrl = undefined,
    markdown = undefined,
  } = defineProps<{
    closeUrl?: RouteLocationRaw | undefined | null;
    editUrl?: string;
    /**
     * Геттер Markdown сущности; пока сущность не загружена — `undefined`, и
     * кнопка копирования не показывается. Именно геттер, а не строка: сборка
     * разбирает всю разметку сущности и идёт по клику, а не на рендер.
     */
    markdown?: () => string;
  }>();

  const emit = defineEmits<{
    (e: 'close'): void;
  }>();

  // Предыдущий адрес внутри сайта; у внешнего захода его нет (`null`).
  const backUrlSchema = z.string().startsWith('/');

  const route = useRoute();
  const router = useRouter();

  const { canEditEntities } = useUserRoles();

  const urlForCopy = computed(() => {
    return getOrigin() + route.fullPath;
  });

  /**
   * Закрывает карточку и ведёт в список раздела (`closeUrl`).
   *
   * Назад по истории — только если пришли прямо из списка: так сохраняются его
   * фильтры и прокрутка. Иначе (переходы между подклассами, ссылки из описаний)
   * шаг назад вёл бы на прошлую карточку, а не закрывал её.
   */
  function close() {
    if (!closeUrl) {
      emit('close');

      return;
    }

    const backUrl = backUrlSchema.safeParse(window.history.state?.back);

    if (
      backUrl.success
      && router.resolve(backUrl.data).path === router.resolve(closeUrl).path
    ) {
      router.back();
    } else {
      navigateTo(closeUrl);
    }
  }
</script>

<template>
  <UTooltip
    v-if="editUrl && canEditEntities"
    text="Редактировать"
  >
    <UButton
      :href="editUrl"
      icon="tabler:pencil"
      variant="ghost"
      target="_blank"
      color="neutral"
      no-rel
    />
  </UTooltip>

  <WorkshopCopyButton
    v-if="editUrl"
    :edit-url="editUrl"
  />

  <DmScreenAddButton :url="route.path" />

  <CopyMarkdownButton
    v-if="markdown"
    :text="markdown"
  />

  <CopyButton :url="urlForCopy" />

  <UTooltip text="Закрыть">
    <UButton
      variant="ghost"
      color="neutral"
      icon="tabler:x"
      @click.left.exact.prevent="close"
    />
  </UTooltip>
</template>
