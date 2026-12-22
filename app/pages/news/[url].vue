<script setup lang="ts">
  import { getArticleRoute } from '~articles/model';

  // Новости и статьи читаются по одному адресу `/articles/{url}`, но ссылку на
  // новость естественно собрать от листинга `/news`. Чтобы такие ссылки (из
  // соцсетей, чатов, закладок) не вели в 404, постоянно перенаправляем их.
  const route = useRoute();

  await navigateTo(getArticleRoute(String(route.params.url)), {
    redirectCode: 301,
    replace: true,
  });
</script>

<template>
  <div />
</template>
