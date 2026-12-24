<script setup lang="ts">
  import type { MenuItem } from '../model';

  import { useMenuLinks } from '../composables';

  const { items } = defineProps<{
    label: string;
    items: Array<MenuItem>;
  }>();

  const links = useMenuLinks(() => items);
</script>

<template>
  <nav :aria-label="label">
    <ul class="flex flex-wrap gap-x-5 gap-y-1">
      <li
        v-for="link in links"
        :key="link.key"
      >
        <UButton
          :to="link.to"
          :label="link.label"
          variant="link"
          color="neutral"
          size="sm"
          class="px-0"
        />
      </li>
    </ul>
  </nav>
</template>
