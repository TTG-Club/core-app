<script setup lang="ts">
  import type { ButtonProps } from '@nuxt/ui';

  import { getWorkshopCopyUrl, WORKSHOP_COPY_LABELS } from '../model';

  const { editUrl, size = undefined } = defineProps<{
    /** Адрес редактирования записи в мастерской. */
    editUrl: string;
    size?: ButtonProps['size'];
  }>();

  const { canEditEntities } = useUserRoles();

  const copyUrl = computed(() => getWorkshopCopyUrl(editUrl));
</script>

<template>
  <UTooltip
    v-if="copyUrl && canEditEntities"
    :text="WORKSHOP_COPY_LABELS.button"
  >
    <UButton
      :href="copyUrl"
      :aria-label="WORKSHOP_COPY_LABELS.button"
      variant="ghost"
      target="_blank"
      color="neutral"
      icon="tabler:copy-plus"
      :size
      no-rel
    />
  </UTooltip>
</template>
