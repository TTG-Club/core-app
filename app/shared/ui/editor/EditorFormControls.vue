<script setup lang="ts">
  const previewOpened = ref(false);

  function changePreviewVisibility(value: boolean) {
    previewOpened.value = value;
  }
</script>

<template>
  <div class="sticky bottom-0 z-20 col-span-full">
    <div
      class="flex flex-wrap items-center justify-end gap-2 border-t border-default bg-default/95 px-4 py-3 backdrop-blur"
    >
      <!-- На телефоне выбор версии занимает строку целиком: в одном ряду с
        двумя кнопками ему не оставалось места, и он ужимался до стрелки -->
      <slot name="revision" />

      <template v-if="$slots.preview">
        <UButton
          variant="soft"
          @click.left.exact.prevent="previewOpened = true"
        >
          Предварительный просмотр
        </UButton>

        <slot
          name="preview"
          :opened="previewOpened"
          :change-visibility="changePreviewVisibility"
        />
      </template>

      <UButton type="submit"> Сохранить </UButton>
    </div>
  </div>
</template>
