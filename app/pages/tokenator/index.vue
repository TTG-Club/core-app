<script setup lang="ts">
  import { TokenatorCanvas } from '~tokenator/canvas';
  import { TokenatorControls } from '~tokenator/controls';
  import {
    TOKENATOR_SEO,
    TOKENATOR_SUBTITLE,
    TOKENATOR_TITLE,
  } from '~tokenator/model';
  import { TokenatorPreview } from '~tokenator/preview';
  import { ToolCloseButton } from '~ui/tool-close';

  definePageMeta({
    layout: 'default',
    title: 'Токенатор',
  });

  useSeoMeta({
    title: TOKENATOR_SEO.title,
    description: TOKENATOR_SEO.description,
  });
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="TOKENATOR_TITLE"
    :subtitle="TOKENATOR_SUBTITLE"
  >
    <template #actions>
      <ToolCloseButton />
    </template>

    <div class="flex min-h-full flex-col gap-6 lg:flex-row lg:gap-8">
      <ClientOnly>
        <div class="flex shrink-0 flex-col gap-4 lg:w-80">
          <div class="shrink-0 pt-0 pb-2">
            <TokenatorPreview />
          </div>

          <div class="min-h-0 flex-1">
            <TokenatorControls />
          </div>
        </div>

        <div
          class="relative hidden min-w-0 flex-1 flex-col lg:flex lg:h-[calc(100vh-140px)]"
        >
          <div class="inset-0 h-full w-full">
            <TokenatorCanvas />
          </div>
        </div>

        <template #fallback>
          <div class="flex h-96 w-full items-center justify-center">
            <UIcon
              name="tabler:loader-2"
              class="animate-spin text-muted"
              size="2.5rem"
            />
          </div>
        </template>
      </ClientOnly>
    </div>
  </NuxtLayout>
</template>
