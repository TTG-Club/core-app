<script setup lang="ts">
  import { ClassDetailPage } from '~classes/detail-page';

  const route = useRoute();

  const url = computed(() => getRouteParam(route.params.url));
</script>

<template>
  <ClassDetailPage :url />
</template>
