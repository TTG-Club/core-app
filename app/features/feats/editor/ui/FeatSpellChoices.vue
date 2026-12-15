<script setup lang="ts">
  import type {
    FeatEditorLabelOverrides,
    FeatEditorRows,
    FeatSpellChoiceBlock,
    FeatSpellPickRow,
  } from '../../model';

  import { InfoTooltip } from '~ui/tooltip';

  import {
    CHOICE_COUNT_MIN,
    CLASS_LEVEL_MAX,
    CLASS_LEVEL_MIN,
    createSpellPickRow,
    FEAT_GRANTED_SPELL_LEVEL_OPTIONS,
    FEAT_SPELL_PICK_SOURCE_OPTIONS,
    getFeatEditorLabels,
    getFeatGrantedSpellLevelValue,
    getTakenChoiceKeys,
    parseFeatGrantedSpellLevelValue,
    SPELL_PICK_COUNT_MAX,
  } from '../../model';
  import FeatChoiceScaling from './FeatChoiceScaling.vue';
  import FeatEntityRefRows from './FeatEntityRefRows.vue';
  import FeatRowsSection from './FeatRowsSection.vue';

  /**
   * Заклинания, которые игрок выбирает сам при взятии записи.
   *
   * Пул строки собирается двумя способами. Поиском по справочнику — по кругу и
   * спискам классов блока: список классов один на все такие строки,
   * «Посвящённый в магию» спрашивает класс один раз и берёт из него и
   * заговоры, и заклинание первого круга. Либо перечислением конкретных
   * заклинаний — тогда круг и класс у каждой записи свои, и строка их не
   * спрашивает. Служебный выбор класса и ссылку на него форма пишет сама —
   * автору о них знать незачем.
   *
   * У строки есть уровень: «Таинственный арканум» колдуна спрашивает заклинание
   * 6 круга на 11 уровне, 7 круга — на 13, и без уровня лист задал бы все
   * четыре вопроса разом. А число строки может расти ступенями: заговоров у
   * волшебника три с 1 уровня, четыре с 4, пять с 10 — лист на каждой ступени
   * спрашивает только прибавку.
   *
   * Блок общий для черты, класса, его умения, варианта умения, вида и
   * предыстории: подписи, в которых черта названа источником, форма-владелец
   * переопределяет.
   */
  const {
    rows,
    labels = {},
    title = undefined,
  } = defineProps<{
    /** Все строки редактора: из них берутся занятые ключи выборов. */
    rows: FeatEditorRows;

    /**
     * Подписи формы-владельца: чертой источник даров называет только форма
     * черты, у умения класса свои формулировки.
     */
    labels?: FeatEditorLabelOverrides;

    /**
     * Заголовок блока: с ним строки рисуются в рамке с кнопкой добавления в
     * шапке. Пусто — форма-владелец рисует заголовок сама.
     */
    title?: string;
  }>();

  const model = defineModel<FeatSpellChoiceBlock>({ required: true });

  /** Подписи с поправками формы-владельца. */
  const texts = computed(() => getFeatEditorLabels(labels));

  /**
   * Списки классов спрашиваются, только пока есть порция с поиском по кругу:
   * они и есть её фильтр, а хранятся внутри самой порции. У записи, где все
   * порции перечисляют заклинания, классам негде лежать — поле сохранило бы
   * выбранное только до перезагрузки формы.
   */
  const isClassesShown = computed(() =>
    model.value.picks.some((pick) => pick.source === 'FILTER'),
  );

  /**
   * Строка берёт пул из перечисленных заклинаний, а не поиском по кругу.
   *
   * @param row строка выбора.
   * @returns `true` — пул перечислен.
   */
  function isListSource(row: FeatSpellPickRow): boolean {
    return row.source === 'LIST';
  }

  /**
   * Число строки растёт по уровням: тогда его задают ступени, а поля
   * «Сколько», «С уровня» и «по бонусу мастерства» лист не читает.
   *
   * @param row строка выбора.
   * @returns `true` — у строки есть ступени роста.
   */
  function hasScaling(row: FeatSpellPickRow): boolean {
    return row.scaling.length > 0;
  }

  /**
   * Значение селекта круга: в записи круг задан двумя полями фильтра, а автору
   * показывается одним списком.
   *
   * @param row строка выбора.
   * @returns значение селекта.
   */
  function getLevelValue(row: FeatSpellPickRow): string {
    return getFeatGrantedSpellLevelValue(row.mode, row.level);
  }

  /**
   * Записывает круг строки.
   *
   * @param row строка выбора.
   * @param value значение селекта.
   */
  function setLevelValue(row: FeatSpellPickRow, value: string) {
    const parsed = parseFeatGrantedSpellLevelValue(value);

    row.mode = parsed.mode;
    row.level = parsed.level;
  }

  /** Заводит строку выбора заклинаний. */
  function addRow() {
    model.value = {
      ...model.value,
      picks: [
        ...model.value.picks,
        createSpellPickRow(getTakenChoiceKeys(rows)),
      ],
    };
  }

  /**
   * Убирает строку выбора.
   *
   * @param index номер строки в списке.
   */
  function removeRow(index: number) {
    model.value = {
      ...model.value,
      picks: model.value.picks.filter((_, position) => position !== index),
    };
  }
</script>

<template>
  <FeatRowsSection
    :title="title"
    :summary="texts.spellChoicesHint"
    :hint="texts.spellChoicesHintDetails"
    :count="model.picks.length"
    :add-label="texts.addSpellChoice"
    @add="addRow"
  >
    <UFormField v-if="isClassesShown">
      <template #label>
        <InfoTooltip
          :text="texts.spellChoiceClassesHint"
          icon="tabler:info-circle-filled"
        >
          <span>{{ texts.spellChoiceClasses }}</span>
        </InfoTooltip>
      </template>

      <FeatEntityRefRows
        v-model="model.classes"
        kind="CLASS"
      />
    </UFormField>

    <!-- Корзина — в углу рамки, а не последней клеткой сетки: так она не
      сдвигает поля, и строки разной длины выравниваются одинаково -->
    <div
      v-for="(row, index) in model.picks"
      :key="row.uid"
      class="relative flex flex-col gap-3 rounded-lg border border-default bg-elevated/40 p-3 pr-11"
    >
      <UButton
        icon="tabler:trash"
        color="error"
        variant="ghost"
        size="xs"
        class="absolute top-2 right-2"
        :aria-label="texts.removeSpellChoice"
        @click.left.exact.prevent="removeRow(index)"
      />

      <div
        class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-12"
      >
        <UFormField class="lg:col-span-4">
          <template #label>
            <InfoTooltip
              :text="texts.spellChoiceSourceHint"
              icon="tabler:info-circle-filled"
            >
              <span>{{ texts.spellChoiceSource }}</span>
            </InfoTooltip>
          </template>

          <USelect
            v-model="row.source"
            :items="FEAT_SPELL_PICK_SOURCE_OPTIONS"
            value-key="value"
            class="w-full"
          />
        </UFormField>

        <!-- У перечисленных заклинаний круг свой у каждой записи: селект круга
          заменяет подпись, чтобы сетка строки не прыгала при смене источника -->
        <UFormField
          class="lg:col-span-4"
          :label="texts.spellChoiceLevel"
        >
          <USelect
            v-if="!isListSource(row)"
            :model-value="getLevelValue(row)"
            :items="FEAT_GRANTED_SPELL_LEVEL_OPTIONS"
            value-key="value"
            class="w-full"
            @update:model-value="setLevelValue(row, $event)"
          />

          <p
            v-else
            class="py-1.5 text-sm text-dimmed italic"
          >
            {{ texts.spellChoiceLevelFromRecord }}
          </p>
        </UFormField>

        <!-- При ступенях роста число и уровень задают они: поля остаются
          видны, чтобы сетка не прыгала, но не правятся -->
        <UFormField
          class="lg:col-span-2"
          :label="texts.spellChoiceCount"
          :help="hasScaling(row) ? texts.choiceScalingInUse : undefined"
        >
          <UInputNumber
            v-model="row.count"
            :min="CHOICE_COUNT_MIN"
            :max="SPELL_PICK_COUNT_MAX"
            :disabled="hasScaling(row) || row.countEqualsProficiencyBonus"
            class="w-full"
          />
        </UFormField>

        <!-- Уровень — своим полем у строки: «Таинственный арканум» спрашивает
          6 круг на 11 уровне, 7 круг — на 13; без уровня все порции спросили бы
          разом на уровне умения -->
        <UFormField class="lg:col-span-2">
          <template #label>
            <InfoTooltip
              :text="texts.choiceRequiredLevelHint"
              icon="tabler:info-circle-filled"
            >
              <span>{{ texts.choiceRequiredLevel }}</span>
            </InfoTooltip>
          </template>

          <UInputNumber
            v-model="row.requiredLevel"
            :min="CLASS_LEVEL_MIN"
            :max="CLASS_LEVEL_MAX"
            :disabled="hasScaling(row)"
            :aria-label="texts.choiceRequiredLevel"
            class="w-full"
          />
        </UFormField>
      </div>

      <!-- Перечисленный пул: записи только выбираются из справочника, круг
        показан бейджем строки -->
      <UFormField
        v-if="isListSource(row)"
        :label="texts.spellChoiceListSpells"
      >
        <FeatEntityRefRows
          v-model="row.spells"
          kind="SPELL"
        />
      </UFormField>

      <UFormField :label="texts.spellChoiceLabel">
        <UInput
          v-model="row.label"
          :placeholder="texts.spellChoiceLabelPlaceholder"
          class="w-full"
        />
      </UFormField>

      <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
        <InfoTooltip
          :text="texts.countEqualsProficiencyBonusHint"
          icon="tabler:info-circle-filled"
        >
          <UCheckbox
            v-model="row.countEqualsProficiencyBonus"
            :label="texts.countEqualsProficiencyBonus"
            :disabled="hasScaling(row)"
          />
        </InfoTooltip>

        <!-- Та же отметка, что у выдачи: заклинание сверх таблицы класса место в
          её числе не занимает — заговор «Чудотворца» жреца -->
        <InfoTooltip
          :text="texts.spellChoiceAlwaysPreparedHint"
          icon="tabler:info-circle-filled"
        >
          <UCheckbox
            v-model="row.alwaysPrepared"
            :label="texts.alwaysPrepared"
          />
        </InfoTooltip>

        <!-- Замена по одному заклинанию за уровень: «Магические открытия» барда -->
        <InfoTooltip
          :text="texts.spellChoiceRechooseOnLevelUpHint"
          icon="tabler:info-circle-filled"
        >
          <UCheckbox
            v-model="row.rechooseOnLevelUp"
            :label="texts.spellChoiceRechooseOnLevelUp"
          />
        </InfoTooltip>
      </div>

      <!-- Рост числа по уровням: заговоры волшебника — три с 1 уровня, четыре
        с 4, пять с 10 — одной строкой, а не строкой на каждый уровень -->
      <FeatChoiceScaling
        v-model="row.scaling"
        :base-count="row.count"
        :base-level="row.requiredLevel"
      />
    </div>
  </FeatRowsSection>
</template>
