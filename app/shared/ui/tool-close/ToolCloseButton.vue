<script setup lang="ts">
  import {
    TOOL_CLOSE_ICON,
    TOOL_CLOSE_LABEL,
    TOOL_CLOSE_ROUTE,
  } from './constants';
</script>

<template>
  <!-- Крестик в шапке инструмента ведёт на главную. Обычная ссылка, поэтому
    открывается и в новой вкладке -->
  <UTooltip :text="TOOL_CLOSE_LABEL">
    <UButton
      variant="outline"
      color="neutral"
      square
      :to="TOOL_CLOSE_ROUTE"
      :icon="TOOL_CLOSE_ICON"
      :aria-label="TOOL_CLOSE_LABEL"
    />
  </UTooltip>
</template>
