<script setup lang="ts">
  import type { MagicItemDetailResponse } from '../model';

  import { UiDrawer } from '~ui/drawer';

  import { MagicItemBody } from '../body';
  import { getMagicItemMarkdown } from '../model';

  const { url, baseItemUrls = undefined } = defineProps<{
    url: string;

    /** Выбранная немагическая основа: лист персонажа знает её сам. */
    baseItemUrls?: Array<string>;
  }>();

  defineEmits<{
    (e: 'close'): void;
  }>();

  const { data: detail, status } = useEntityDetail<MagicItemDetailResponse>(
    () => `/api/v2/magic-items/${url}`,
  );

  const isLoading = computed(() => status.value === 'pending');
  const isError = computed(() => status.value === 'error');
  const urlForCopy = computed(() => `${getOrigin()}/magic-items/${url}`);
  const editUrl = computed(() => `/workshop/magic-items/${url}`);

  const markdown = useEntityMarkdown(detail, getMagicItemMarkdown);
</script>

<template>
  <UiDrawer
    :title="detail?.name"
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
    <MagicItemBody
      v-if="detail"
      :magic-item="detail"
      :base-item-urls
    />
  </UiDrawer>
</template>
