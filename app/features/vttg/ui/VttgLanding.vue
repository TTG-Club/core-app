<script setup lang="ts">
  import { VTTG_FAQ_ALL_QUESTIONS_LINK } from '../model';
  import VttgFaqSection from './VttgFaqSection.vue';
  import VttgFeaturesSection from './VttgFeaturesSection.vue';
  import VttgHeroSection from './VttgHeroSection.vue';
</script>

<template>
  <UPage>
    <VttgHeroSection />

    <VttgFeaturesSection />

    <VttgFaqSection :more-link="VTTG_FAQ_ALL_QUESTIONS_LINK" />
  </UPage>
</template>
