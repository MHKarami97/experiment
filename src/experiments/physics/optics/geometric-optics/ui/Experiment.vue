<template>
  <div class="geometric-optics-experiment">
    <!-- Top Global Toolbar -->
    <Toolbar
      :is-running="isRunning"
      :speed="speed"
      :mode="mode"
      :show-ruler="showRuler"
      :show-stopwatch="showStopwatch"
      @toggle-play="togglePlay"
      @reset="resetSimulation"
      @step="stepSimulation"
      @set-speed="setSpeed"
      @set-mode="setMode"
      @toggle-ruler="showRuler = !showRuler"
      @toggle-stopwatch="showStopwatch = !showStopwatch"
      @open-export="showExportModal = true"
    />

    <!-- Main Workspace -->
    <div class="experiment-workspace">
      <!-- Scene Canvas Mount -->
      <div class="scene-container">
        <div class="canvas-mount">
          <GeometricOpticsCanvas
            ref="canvasViewRef"
            :params="internalParams"
            :derived="derivedConstants"
            :sim-time="simTime"
            :is-running="isRunning"
            :is-dark="store.theme === 'dark'"
            @update:object-distance-cm="onObjectDistUpdate"
            @update:object-height-cm="onObjectHeightUpdate"
          />

          <!-- Overlaid Tool Widgets -->
          <RulerWidget v-if="showRuler" :visible="showRuler" @close="showRuler = false" />
          <StopwatchWidget v-if="showStopwatch" :visible="showStopwatch" @close="showStopwatch = false" />
        </div>
      </div>

      <!-- Desktop Sidebar Controls -->
      <aside class="control-sidebar desktop-only glass-panel">
        <div class="sidebar-header">
          <h3>{{ $t('common.controls') }}</h3>
        </div>

        <div class="sidebar-scroll">
          <!-- Preset Picker -->
          <PresetPicker
            :presets="presetOptions"
            :current-preset="currentPresetId"
            @select="applyPreset"
          />

          <!-- Optical Element Selector Pills -->
          <div class="control-section">
            <label class="control-label">{{ $t('geometricOptics.elementType') }}</label>
            <div class="mode-pill-list">
              <button
                type="button"
                class="mode-pill-btn"
                :class="{ active: uiParams.elementIndex === 0 }"
                @click="uiParams.elementIndex = 0; onParamChange()"
              >
                <span class="mode-icon">🔍</span>
                <span class="mode-name">{{ $t('geometricOptics.elem_converging_lens') }}</span>
              </button>
              <button
                type="button"
                class="mode-pill-btn"
                :class="{ active: uiParams.elementIndex === 1 }"
                @click="uiParams.elementIndex = 1; onParamChange()"
              >
                <span class="mode-icon">👓</span>
                <span class="mode-name">{{ $t('geometricOptics.elem_diverging_lens') }}</span>
              </button>
              <button
                type="button"
                class="mode-pill-btn"
                :class="{ active: uiParams.elementIndex === 2 }"
                @click="uiParams.elementIndex = 2; onParamChange()"
              >
                <span class="mode-icon">🪞</span>
                <span class="mode-name">{{ $t('geometricOptics.elem_concave_mirror') }}</span>
              </button>
              <button
                type="button"
                class="mode-pill-btn"
                :class="{ active: uiParams.elementIndex === 3 }"
                @click="uiParams.elementIndex = 3; onParamChange()"
              >
                <span class="mode-icon">🚗</span>
                <span class="mode-name">{{ $t('geometricOptics.elem_convex_mirror') }}</span>
              </button>
            </div>
          </div>

          <!-- Variables Group -->
          <VariableGroup :title="$t('common.variables')">
            <!-- Focal Length Slider -->
            <UnitSlider
              id="focalLengthCm"
              v-model="uiParams.focalLengthCm"
              :label="$t('geometricOptics.focalLength')"
              unit="cm"
              :min="10"
              :max="40"
              :step="1"
              @update:model-value="onParamChange"
            />

            <!-- Object Distance Slider -->
            <UnitSlider
              id="objectDistanceCm"
              v-model="uiParams.objectDistanceCm"
              :label="$t('geometricOptics.objectDistance')"
              unit="cm"
              :min="5"
              :max="70"
              :step="1"
              @update:model-value="onParamChange"
            />

            <!-- Object Height Slider -->
            <UnitSlider
              id="objectHeightCm"
              v-model="uiParams.objectHeightCm"
              :label="$t('geometricOptics.objectHeight')"
              unit="cm"
              :min="2"
              :max="14"
              :step="0.5"
              @update:model-value="onParamChange"
            />

            <!-- Clear Aperture Slider -->
            <UnitSlider
              id="lensApertureCm"
              v-model="uiParams.lensApertureCm"
              :label="$t('geometricOptics.aperture')"
              unit="cm"
              :min="8"
              :max="22"
              :step="1"
              @update:model-value="onParamChange"
            />
          </VariableGroup>

          <!-- Save/Load State Slots -->
          <SlotManager
            experiment-id="physics/optics/geometric-optics"
            :current-params="uiParams"
            :current-mode="mode"
            @load="onLoadSlot"
          />
        </div>
      </aside>

      <!-- Mobile Controls Drawer (BottomSheet) -->
      <BottomSheet :title="$t('common.controls')" class="mobile-only">
        <div class="mobile-controls-content">
          <PresetPicker
            :presets="presetOptions"
            :current-preset="currentPresetId"
            @select="applyPreset"
          />

          <VariableGroup :title="$t('common.variables')">
            <UnitSlider
              id="m-focalLengthCm"
              v-model="uiParams.focalLengthCm"
              :label="$t('geometricOptics.focalLength')"
              unit="cm"
              :min="10"
              :max="40"
              :step="1"
              @update:model-value="onParamChange"
            />
            <UnitSlider
              id="m-objectDistanceCm"
              v-model="uiParams.objectDistanceCm"
              :label="$t('geometricOptics.objectDistance')"
              unit="cm"
              :min="5"
              :max="70"
              :step="1"
              @update:model-value="onParamChange"
            />
            <UnitSlider
              id="m-objectHeightCm"
              v-model="uiParams.objectHeightCm"
              :label="$t('geometricOptics.objectHeight')"
              unit="cm"
              :min="2"
              :max="14"
              :step="0.5"
              @update:model-value="onParamChange"
            />
          </VariableGroup>
        </div>
      </BottomSheet>
    </div>

    <!-- Bottom Data & Analysis Tabs -->
    <div class="bottom-analysis-area glass-panel">
      <!-- Tabs Navigation Header -->
      <nav class="analysis-tabs-nav" role="tablist">
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'telemetry' }"
          @click="activeTab = 'telemetry'"
        >
          🔬 {{ $t('geometricOptics.telemetryTitle') }}
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'graph' }"
          @click="activeTab = 'graph'"
        >
          📈 {{ $t('common.graph') }}
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'table' }"
          @click="activeTab = 'table'"
        >
          📋 {{ $t('common.table') }}
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'theory' }"
          @click="activeTab = 'theory'"
        >
          📚 {{ $t('common.theory') }}
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'notes' }"
          @click="activeTab = 'notes'"
        >
          📝 {{ $t('common.notes') }}
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'guided' }"
          @click="activeTab = 'guided'"
        >
          💡 {{ $t('common.guidedSteps') }}
        </button>
      </nav>

      <!-- Tab Content Body -->
      <div class="analysis-tab-content">
        <!-- Tab 1: Live Telemetry Cards -->
        <div v-show="activeTab === 'telemetry'" class="tab-panel telemetry-panel">
          <div class="telemetry-grid">
            <div class="telemetry-card">
              <span class="telemetry-label">{{ $t('geometricOptics.focalLengthVal') }}</span>
              <span class="telemetry-val ltr-island">{{ derivedConstants.signedFocalLengthCm.toFixed(1) }} cm</span>
              <span class="telemetry-sub">f (Signed)</span>
            </div>

            <div class="telemetry-card">
              <span class="telemetry-label">{{ $t('geometricOptics.objectDistVal') }}</span>
              <span class="telemetry-val ltr-island">{{ uiParams.objectDistanceCm.toFixed(1) }} cm</span>
              <span class="telemetry-sub">d_o</span>
            </div>

            <div class="telemetry-card highlight-card">
              <span class="telemetry-label">{{ $t('geometricOptics.imageDistVal') }}</span>
              <span class="telemetry-val ltr-island">
                {{ derivedConstants.isAtInfinity ? '∞' : derivedConstants.imageDistanceCm.toFixed(1) + ' cm' }}
              </span>
              <span class="telemetry-sub">d_i = (f · d_o) / (d_o - f)</span>
            </div>

            <div class="telemetry-card">
              <span class="telemetry-label">{{ $t('geometricOptics.imageHeightVal') }}</span>
              <span class="telemetry-val ltr-island">
                {{ derivedConstants.isAtInfinity ? '∞' : derivedConstants.imageHeightCm.toFixed(1) + ' cm' }}
              </span>
              <span class="telemetry-sub">h_i = m · h_o</span>
            </div>

            <div class="telemetry-card">
              <span class="telemetry-label">{{ $t('geometricOptics.magnificationVal') }}</span>
              <span class="telemetry-val ltr-island">
                {{ derivedConstants.isAtInfinity ? '∞' : derivedConstants.magnification.toFixed(2) }}×
              </span>
              <span class="telemetry-sub">m = -d_i / d_o</span>
            </div>

            <div class="telemetry-card">
              <span class="telemetry-label">{{ $t('geometricOptics.opticalPowerVal') }}</span>
              <span class="telemetry-val ltr-island">{{ derivedConstants.diopterPower.toFixed(2) }} D</span>
              <span class="telemetry-sub">D = 100 / f_cm</span>
            </div>

            <div class="telemetry-card status-card">
              <span class="telemetry-label">{{ $t('geometricOptics.imageNatureVal') }}</span>
              <span class="status-indicator" :class="derivedConstants.isReal ? 'status-real' : 'status-virtual'">
                {{ $t(derivedConstants.natureKey) }}
              </span>
              <span class="telemetry-sub">{{ derivedConstants.isInverted ? 'وارونه (Inverted)' : 'مستقیم (Upright)' }}</span>
            </div>
          </div>
        </div>

        <!-- Tab 2: Gaussian Conjugate Curve Graph -->
        <div v-show="activeTab === 'graph'" class="tab-panel">
          <GraphPanel
            :current-series="series"
            :comparison-runs="comparisonRuns"
            x-label="Object Distance d_o (cm)"
            y-label="Image Distance d_i (cm)"
            x-key="t"
            y-key="y"
          />
        </div>

        <!-- Tab 3: Recorded Measurements Data Table -->
        <div v-show="activeTab === 'table'" class="tab-panel">
          <DataTable
            :series="series"
            :column-keys="['t', 'x', 'y', 'vx', 'vy', 'v']"
            :column-labels="[
              $t('geometricOptics.objectDistVal') + ' (cm)',
              $t('geometricOptics.objectHeightVal', 'h_o (cm)'),
              $t('geometricOptics.imageDistVal') + ' (cm)',
              $t('geometricOptics.imageHeightVal') + ' (cm)',
              $t('geometricOptics.magnificationVal'),
              'f (cm)'
            ]"
          />
        </div>

        <!-- Tab 4: Physics Theory & Mathematical Formulas -->
        <div v-show="activeTab === 'theory'" class="tab-panel theory-panel">
          <FormulaPanel
            :title="$t('geometricOptics.theoryTitle')"
            :formulas="formulaItems"
          />
          <div class="theory-prose">
            <p>{{ $t('geometricOptics.theoryP1') }}</p>
            <p>{{ $t('geometricOptics.theoryP2') }}</p>
            <p>{{ $t('geometricOptics.theoryP3') }}</p>
          </div>
        </div>

        <!-- Tab 5: Lab Notes -->
        <div v-show="activeTab === 'notes'" class="tab-panel notes-tab">
          <div class="notes-header">
            <h4>{{ $t('common.notes') }}</h4>
            <button type="button" class="btn-save-note touch-target" @click="saveNotes">
              💾 {{ $t('common.save') }}
            </button>
          </div>
          <textarea
            v-model="userNotes"
            class="notes-textarea"
            placeholder="یادداشت‌های آزمایشگاهی، فواصل کانونی، بزرگنمایی تجربی و مقایسه تصاویر حقیقی و مجازی را در اینجا بنویسید..."
            @input="saveNotes"
          ></textarea>
        </div>

        <!-- Tab 6: Guided Lab Steps -->
        <div v-show="activeTab === 'guided'" class="tab-panel">
          <GuidedSteps :steps="guidedSteps" />
        </div>
      </div>
    </div>

    <!-- Export Lab Report Modal -->
    <Modal
      :is-open="showExportModal"
      :title="$t('common.export')"
      size="lg"
      @close="showExportModal = false"
    >
      <ExportReport
        :title="$t('experiments.geometricOptics.title')"
        :mode="mode"
        :params="uiParams"
        :results="calculatedResults"
        :results-rows="reportResultsRows"
        :variables-list="reportVariablesList"
        :notes="userNotes"
        :scene-canvas="canvasViewRef?.getCanvas()"
      />
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  type OpticalElementType,
  type GeometricOpticsParams,
  type GeometricOpticsDerived,
  calculateGeometricOpticsDerived
} from '../model/geometric-optics';
import { PhysicsAccumulator } from '@/core/accumulator';
import { db, type StoredSlot } from '@/db';
import { useAppStore } from '@/app/store';
import { geometricOpticsConfig } from '../config';

// Shared Components
import Toolbar from '@/shared/Toolbar.vue';
import UnitSlider from '@/shared/UnitSlider.vue';
import VariableGroup from '@/shared/VariableGroup.vue';
import GraphPanel from '@/shared/GraphPanel.vue';
import DataTable from '@/shared/DataTable.vue';
import FormulaPanel from '@/shared/FormulaPanel.vue';
import PresetPicker from '@/shared/PresetPicker.vue';
import SlotManager from '@/shared/SlotManager.vue';
import GuidedSteps from '@/shared/GuidedSteps.vue';
import BottomSheet from '@/shared/BottomSheet.vue';
import Modal from '@/shared/Modal.vue';
import ExportReport from '@/shared/ExportReport.vue';
import RulerWidget from '@/shared/ToolWidgets/RulerWidget.vue';
import StopwatchWidget from '@/shared/ToolWidgets/StopwatchWidget.vue';
import GeometricOpticsCanvas from '../view/GeometricOpticsCanvas.vue';
import type { DataSeries, ComparisonRun, FormulaItem, PresetOption, LabStep } from '@/shared/types';
import type { ExperimentPresetDef } from '@/experiments/registry';

const { t } = useI18n();
const store = useAppStore();

const canvasViewRef = ref<InstanceType<typeof GeometricOpticsCanvas> | null>(null);

// State Controls — Starts PAUSED by default per user rule
const isRunning = ref(false);
const speed = ref(1.0);
const mode = ref<'ideal' | 'real'>('ideal');
const showRuler = ref(false);
const showStopwatch = ref(false);
const showExportModal = ref(false);
const activeTab = ref('telemetry');
const currentPresetId = ref('two_f_symmetric');
const userNotes = ref('');

const elementTypes: OpticalElementType[] = [
  'converging_lens',
  'diverging_lens',
  'concave_mirror',
  'convex_mirror'
];

// Reactive Numeric Parameters for UI and SlotManager
const uiParams = reactive<Record<string, number>>({
  elementIndex: 0, // 0 = converging_lens, 1 = diverging_lens, 2 = concave_mirror, 3 = convex_mirror
  focalLengthCm: 20,
  objectDistanceCm: 40,
  objectHeightCm: 8,
  lensApertureCm: 14
});

const internalParams = computed<GeometricOpticsParams>(() => ({
  elementType: elementTypes[uiParams.elementIndex] || 'converging_lens',
  focalLengthCm: uiParams.focalLengthCm,
  objectDistanceCm: uiParams.objectDistanceCm,
  objectHeightCm: uiParams.objectHeightCm,
  lensApertureCm: uiParams.lensApertureCm,
  refractiveIndex: 1.52,
  realMode: mode.value === 'real'
}));

const derivedConstants = computed<GeometricOpticsDerived>(() =>
  calculateGeometricOpticsDerived(internalParams.value)
);

function onObjectDistUpdate(newDist: number) {
  uiParams.objectDistanceCm = newDist;
  onParamChange();
}

function onObjectHeightUpdate(newHeight: number) {
  uiParams.objectHeightCm = newHeight;
  onParamChange();
}

// Presets
const presetOptions = computed<PresetOption[]>(() =>
  geometricOpticsConfig.presets.map((p: ExperimentPresetDef) => ({
    id: p.id,
    label: t(p.labelKey),
    params: p.params
  }))
);

function applyPreset(preset: PresetOption) {
  currentPresetId.value = preset.id;
  if (preset.id === 'diverging_virtual') {
    uiParams.elementIndex = 1;
  } else if (preset.id === 'concave_mirror_shave') {
    uiParams.elementIndex = 2;
  } else if (preset.id === 'convex_rearview') {
    uiParams.elementIndex = 3;
  } else {
    uiParams.elementIndex = 0;
  }
  Object.assign(uiParams, preset.params);
  resetSimulation();
}

// Theory Formulas
const formulaItems = computed<FormulaItem[]>(() =>
  geometricOpticsConfig.formulas.map((f) => ({
    title: t(f.titleKey),
    latex: f.latex,
    explanation: t(f.explanationKey)
  }))
);

// Guided Steps
const guidedSteps = computed<LabStep[]>(() => [
  {
    id: 'step1',
    title: t('geometricOptics.preset_two_f_symmetric'),
    instruction: t('geometricOptics.formula_gaussian_desc')
  },
  {
    id: 'step2',
    title: t('geometricOptics.preset_magnifying_glass'),
    instruction: t('geometricOptics.formula_magnification_desc')
  },
  {
    id: 'step3',
    title: t('geometricOptics.preset_camera_projector'),
    instruction: t('geometricOptics.theoryP2')
  },
  {
    id: 'step4',
    title: t('geometricOptics.preset_diverging_virtual'),
    instruction: t('geometricOptics.theoryP3')
  }
]);

// Animation & Data Recording
const simTime = ref(0);
const series = reactive<DataSeries>({
  t: [40],
  x: [8],
  y: [40],
  vx: [-8],
  vy: [-1.0],
  v: [20]
});
const comparisonRuns = ref<ComparisonRun[]>([]);

let accumulator: PhysicsAccumulator | null = null;
let sampleTimer = 0;

function initLoop() {
  accumulator = new PhysicsAccumulator({
    fixedDeltaTime: 0.02,
    onPhysicsStep: (dt: number) => {
      simTime.value += dt * speed.value;
      sampleTimer += dt * speed.value;

      if (sampleTimer >= 0.05) {
        sampleTimer = 0;
        recordDataPoint();
      }
    },
    onRenderStep: () => {}
  });
}

function recordDataPoint() {
  const d = derivedConstants.value;

  series.t.push(Number(uiParams.objectDistanceCm.toFixed(1)));
  series.x.push(Number(uiParams.objectHeightCm.toFixed(1)));
  series.y.push(Number(d.isAtInfinity ? 100 : d.imageDistanceCm.toFixed(1)));
  series.vx.push(Number(d.isAtInfinity ? 100 : d.imageHeightCm.toFixed(1)));
  series.vy.push(Number(d.isAtInfinity ? 10 : d.magnification.toFixed(2)));
  series.v.push(Number(d.signedFocalLengthCm.toFixed(1)));

  if (series.t.length > 120) {
    series.t.shift();
    series.x.shift();
    series.y.shift();
    series.vx.shift();
    series.vy.shift();
    series.v.shift();
  }
}

function togglePlay() {
  if (accumulator) {
    isRunning.value = accumulator.toggle();
  } else {
    isRunning.value = !isRunning.value;
  }
}

function resetSimulation() {
  if (accumulator) {
    accumulator.pause();
    accumulator.resetAccumulator();
  }
  isRunning.value = false;
  simTime.value = 0;
  sampleTimer = 0;
  series.t = [uiParams.objectDistanceCm];
  series.x = [uiParams.objectHeightCm];
  series.y = [derivedConstants.value.isAtInfinity ? 100 : derivedConstants.value.imageDistanceCm];
  series.vx = [derivedConstants.value.isAtInfinity ? 100 : derivedConstants.value.imageHeightCm];
  series.vy = [derivedConstants.value.isAtInfinity ? 10 : derivedConstants.value.magnification];
  series.v = [derivedConstants.value.signedFocalLengthCm];
}

function stepSimulation() {
  if (accumulator) {
    accumulator.pause();
  }
  isRunning.value = false;
  simTime.value += 0.05 * speed.value;
  recordDataPoint();
}

function setSpeed(newSpeed: number) {
  speed.value = newSpeed;
  if (accumulator) {
    accumulator.setSpeed(newSpeed);
  }
}

function setMode(newMode: 'ideal' | 'real') {
  mode.value = newMode;
  onParamChange();
}

function onParamChange() {
  resetSimulation();
}

function onLoadSlot(slot: StoredSlot) {
  if (slot.params) {
    Object.assign(uiParams, slot.params);
  }
  if (slot.mode) {
    mode.value = slot.mode;
  }
  resetSimulation();
}

// Lab Notes Persistence
async function saveNotes() {
  try {
    const existing = await db.notes.where('experimentId').equals('physics/optics/geometric-optics').first();
    if (existing && existing.id) {
      await db.notes.update(existing.id, { content: userNotes.value, updatedAt: Date.now() });
    } else {
      await db.notes.add({
        experimentId: 'physics/optics/geometric-optics',
        content: userNotes.value,
        updatedAt: Date.now()
      });
    }
  } catch (err) {
    console.error('Failed to save notes:', err);
  }
}

async function loadNotes() {
  try {
    const saved = await db.notes.where('experimentId').equals('physics/optics/geometric-optics').first();
    if (saved) {
      userNotes.value = saved.content;
    }
  } catch {
    // ignore
  }
}

// Export Report Mapping
const calculatedResults = computed<Record<string, number | string>>(() => ({
  signedFocalLength: `${derivedConstants.value.signedFocalLengthCm.toFixed(1)} cm`,
  objectDistance: `${uiParams.objectDistanceCm.toFixed(1)} cm`,
  imageDistance: derivedConstants.value.isAtInfinity ? '∞' : `${derivedConstants.value.imageDistanceCm.toFixed(1)} cm`,
  imageHeight: derivedConstants.value.isAtInfinity ? '∞' : `${derivedConstants.value.imageHeightCm.toFixed(1)} cm`,
  magnification: derivedConstants.value.isAtInfinity ? '∞' : `${derivedConstants.value.magnification.toFixed(2)}×`,
  opticalPower: `${derivedConstants.value.diopterPower.toFixed(2)} D`,
  imageNature: t(derivedConstants.value.natureKey)
}));

const reportResultsRows = computed(() => [
  { name: t('geometricOptics.focalLengthVal'), simulated: `${derivedConstants.value.signedFocalLengthCm.toFixed(1)} cm` },
  { name: t('geometricOptics.imageDistVal'), simulated: derivedConstants.value.isAtInfinity ? '∞' : `${derivedConstants.value.imageDistanceCm.toFixed(1)} cm` },
  { name: t('geometricOptics.imageHeightVal'), simulated: derivedConstants.value.isAtInfinity ? '∞' : `${derivedConstants.value.imageHeightCm.toFixed(1)} cm` },
  { name: t('geometricOptics.magnificationVal'), simulated: derivedConstants.value.isAtInfinity ? '∞' : `${derivedConstants.value.magnification.toFixed(2)}×` },
  { name: t('geometricOptics.opticalPowerVal'), simulated: `${derivedConstants.value.diopterPower.toFixed(2)} D` },
  { name: t('geometricOptics.imageNatureVal'), simulated: t(derivedConstants.value.natureKey) }
]);

const reportVariablesList = computed(() => [
  { name: t('geometricOptics.elementType'), symbol: 'Type', value: elementTypes[uiParams.elementIndex], unit: '' },
  { name: t('geometricOptics.focalLength'), symbol: '|f|', value: uiParams.focalLengthCm, unit: 'cm' },
  { name: t('geometricOptics.objectDistance'), symbol: 'd_o', value: uiParams.objectDistanceCm, unit: 'cm' },
  { name: t('geometricOptics.objectHeight'), symbol: 'h_o', value: uiParams.objectHeightCm, unit: 'cm' }
]);

onMounted(() => {
  initLoop();
  loadNotes();
});

onBeforeUnmount(() => {
  if (accumulator) {
    accumulator.destroy();
  }
});
</script>

<style scoped>
.geometric-optics-experiment {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  width: 100%;
}

.experiment-workspace {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: var(--space-4);
  align-items: flex-start;
}

.scene-container {
  min-width: 0;
  width: 100%;
}

.canvas-mount {
  position: relative;
  width: 100%;
  height: 480px;
  background: var(--bg-surface);
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-subtle);
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.control-sidebar {
  height: 480px;
  max-height: 480px;
  display: flex;
  flex-direction: column;
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-3);
  box-sizing: border-box;
}

.sidebar-header {
  margin-bottom: var(--space-2);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--border-subtle);
}

.sidebar-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
}

.sidebar-scroll {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-inline-end: var(--space-1);
}

.control-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.control-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.mode-pill-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mode-pill-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--surface-input);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
  text-align: start;
}

.mode-pill-btn.active {
  background: rgba(59, 130, 246, 0.15);
  border-color: #3b82f6;
  color: #3b82f6;
  font-weight: 600;
}

/* Bottom Analysis Area */
.bottom-analysis-area {
  display: flex;
  flex-direction: column;
  background: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.analysis-tabs-nav {
  display: flex;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  overflow-x: auto;
}

.tab-btn {
  padding: 6px 14px;
  background: transparent;
  border: none;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.tab-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.04);
}

.tab-btn.active {
  color: #3b82f6;
  background: rgba(59, 130, 246, 0.12);
  font-weight: 600;
}

.analysis-tab-content {
  padding: var(--space-4);
  min-height: 220px;
}

/* Telemetry Grid */
.telemetry-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: var(--space-3);
}

.telemetry-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-3);
  background: var(--surface-input);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
}

.telemetry-card.highlight-card {
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.06);
}

.telemetry-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.telemetry-val {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.telemetry-sub {
  font-size: 11px;
  color: var(--text-secondary);
  opacity: 0.8;
}

.status-indicator {
  font-size: 12.5px;
  font-weight: 700;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  display: inline-block;
}

.status-real {
  color: #10b981;
  background: rgba(16, 185, 129, 0.15);
}

.status-virtual {
  color: #a855f7;
  background: rgba(168, 85, 247, 0.15);
}

/* Theory Prose */
.theory-prose {
  margin-top: var(--space-3);
  line-height: 1.7;
  color: var(--text-secondary);
}

.theory-prose p {
  margin-bottom: var(--space-2);
}

/* Notes Tab */
.notes-tab {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.notes-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notes-header h4 {
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
}

.btn-save-note {
  padding: 6px 12px;
  background: var(--surface-input);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
}

.btn-save-note:hover {
  background: rgba(59, 130, 246, 0.15);
  border-color: #3b82f6;
  color: #3b82f6;
}

.notes-textarea {
  width: 100%;
  height: 180px;
  background: var(--surface-input);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.6;
  resize: vertical;
  box-sizing: border-box;
}

.notes-textarea:focus {
  outline: none;
  border-color: #3b82f6;
}

.ltr-island {
  direction: ltr;
  display: inline-block;
}

.desktop-only {
  display: flex;
}

.mobile-only {
  display: none;
}

@media (max-width: 900px) {
  .experiment-workspace {
    grid-template-columns: 1fr;
  }
  .desktop-only {
    display: none;
  }
  .mobile-only {
    display: block;
  }
  .canvas-mount {
    height: 420px;
  }
}
</style>
