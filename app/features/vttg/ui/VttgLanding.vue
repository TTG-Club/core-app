<script setup lang="ts">
  import VttgDownloadSection from './VttgDownloadSection.vue';
  import VttgFeaturesSection from './VttgFeaturesSection.vue';
  import VttgHeroSection from './VttgHeroSection.vue';
  import VttgResourcesSection from './VttgResourcesSection.vue';
</script>

<template>
  <UPage class="vttg-landing">
    <VttgHeroSection />

    <VttgFeaturesSection />

    <VttgDownloadSection />

    <VttgResourcesSection />
  </UPage>
</template>

<style scoped>
  /* Золото раздела — общий акцент первого экрана и блока загрузок */
  .vttg-landing {
    --vttg-gold: oklch(0.828 0.189 84.429);
  }
</style>
