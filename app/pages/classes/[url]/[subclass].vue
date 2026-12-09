<script setup lang="ts">
  import { ClassDetailPage } from '~classes/detail-page';

  const route = useRoute();

  const classUrl = computed(() => getRouteParam(route.params.url));

  const subclassUrl = computed(() => getRouteParam(route.params.subclass));
</script>

<template>
  <ClassDetailPage
    :url="subclassUrl"
    :class-url
  />
</template>
