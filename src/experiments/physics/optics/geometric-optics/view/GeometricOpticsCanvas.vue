<template>
  <div class="canvas-container" ref="containerRef">
    <canvas
      ref="canvasRef"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove"
      @mouseup="onMouseUp"
      @mouseleave="onMouseUp"
      @touchstart.passive="onTouchStart"
      @touchmove.passive="onTouchMove"
      @touchend.passive="onMouseUp"
    ></canvas>

    <!-- Top Overlay HUD -->
    <div class="hud-overlay">
      <div class="hud-badge status-badge" :class="natureBadgeClass">
        <span class="badge-dot" :class="derived.isReal ? 'dot-real' : 'dot-virtual'"></span>
        <span class="badge-text">{{ $t(derived.natureKey) }}</span>
      </div>

      <div class="hud-controls">
        <button
          class="tool-btn"
          :class="{ active: showRay1 }"
          @click="showRay1 = !showRay1"
          title="Toggle Parallel Ray (Red)"
        >
          🔴 Ray 1
        </button>
        <button
          class="tool-btn"
          :class="{ active: showRay2 }"
          @click="showRay2 = !showRay2"
          title="Toggle Central Ray (Green)"
        >
          🟢 Ray 2
        </button>
        <button
          class="tool-btn"
          :class="{ active: showRay3 }"
          @click="showRay3 = !showRay3"
          title="Toggle Focal Ray (Blue)"
        >
          🔵 Ray 3
        </button>
        <button
          class="tool-btn"
          :class="{ active: showVirtualExtensions }"
          @click="showVirtualExtensions = !showVirtualExtensions"
          title="Toggle Virtual Extension Lines"
        >
          〰️ Virtual
        </button>
      </div>
    </div>

    <!-- Bottom Readout Bar -->
    <div class="bottom-metrics-bar">
      <div class="metric-item highlight">
        <span class="metric-label">d_o (Object):</span>
        <span class="metric-value ltr-island">{{ params.objectDistanceCm.toFixed(1) }} cm</span>
      </div>
      <div class="metric-item">
        <span class="metric-label">d_i (Image):</span>
        <span class="metric-value ltr-island">
          {{ derived.isAtInfinity ? '∞' : derived.imageDistanceCm.toFixed(1) + ' cm' }}
        </span>
      </div>
      <div class="metric-item">
        <span class="metric-label">h_o:</span>
        <span class="metric-value ltr-island">{{ params.objectHeightCm.toFixed(1) }} cm</span>
      </div>
      <div class="metric-item">
        <span class="metric-label">h_i:</span>
        <span class="metric-value ltr-island">
          {{ derived.isAtInfinity ? '∞' : derived.imageHeightCm.toFixed(1) + ' cm' }}
        </span>
      </div>
      <div class="metric-item">
        <span class="metric-label">m (Mag):</span>
        <span class="metric-value ltr-island">
          {{ derived.isAtInfinity ? '∞' : derived.magnification.toFixed(2) }}×
        </span>
      </div>
      <div class="metric-item">
        <span class="metric-label">Power (D):</span>
        <span class="metric-value ltr-island">{{ derived.diopterPower.toFixed(2) }} D</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import {
  type GeometricOpticsParams,
  type GeometricOpticsDerived
} from '../model/geometric-optics';

const props = defineProps<{
  params: GeometricOpticsParams;
  derived: GeometricOpticsDerived;
  simTime: number;
  isRunning: boolean;
  isDark: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:objectDistanceCm', val: number): void;
  (e: 'update:objectHeightCm', val: number): void;
}>();

const containerRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const showRay1 = ref(true);
const showRay2 = ref(true);
const showRay3 = ref(true);
const showVirtualExtensions = ref(true);

let isDraggingObject = false;
let animationFrameId: number | null = null;

// Scale: pixels per centimeter
const pixelsPerCm = 7.5;

const natureBadgeClass = computed(() => {
  if (props.derived.isAtInfinity) return 'badge-infinity';
  return props.derived.isReal ? 'badge-real' : 'badge-virtual';
});

function render() {
  const canvas = canvasRef.value;
  const container = containerRef.value;
  if (!canvas || !container) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const width = container.clientWidth;
  const height = container.clientHeight;

  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  // Optical Center is at (width * 0.48, height * 0.52)
  const ox = width * 0.48;
  const oy = height * 0.52;

  // 1. Draw Background Optical Bench Grid
  drawOpticalBench(ctx, width, height, ox, oy);

  // 2. Draw Optical Element (Lens or Mirror)
  drawOpticalElement(ctx, ox, oy);

  // 3. Draw Principal Rays
  drawPrincipalRays(ctx, ox, oy);

  // 4. Draw Object (Candle & Arrow)
  drawObject(ctx, ox, oy);

  // 5. Draw Image (Candle & Arrow)
  drawImage(ctx, ox, oy);

  ctx.restore();
}

function drawOpticalBench(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ox: number,
  oy: number
) {
  const isDark = props.isDark;

  // Subtle background gradient
  ctx.fillStyle = isDark ? '#0b1120' : '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Bench grid lines
  ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)';
  ctx.lineWidth = 1;

  for (let x = ox % (10 * pixelsPerCm); x < width; x += 10 * pixelsPerCm) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // Principal Axis (Horizontal centerline)
  ctx.beginPath();
  ctx.moveTo(0, oy);
  ctx.lineTo(width, oy);
  ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Tick marks and cm labels along principal axis
  ctx.font = '10px Vazirmatn, sans-serif';
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(15, 23, 42, 0.4)';
  ctx.textAlign = 'center';

  const cmStep = 10;
  for (let cm = -80; cm <= 80; cm += cmStep) {
    if (cm === 0) continue;
    const px = ox + cm * pixelsPerCm;
    if (px < 10 || px > width - 10) continue;

    ctx.beginPath();
    ctx.moveTo(px, oy - 4);
    ctx.lineTo(px, oy + 4);
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.2)';
    ctx.stroke();

    ctx.fillText(`${Math.abs(cm)}`, px, oy + 16);
  }

  // Draw Focal points F and 2F
  const fCm = Math.abs(props.params.focalLengthCm);
  drawFocusPoint(ctx, ox - fCm * pixelsPerCm, oy, 'F₁');
  drawFocusPoint(ctx, ox + fCm * pixelsPerCm, oy, 'F₂');
  drawFocusPoint(ctx, ox - 2 * fCm * pixelsPerCm, oy, '2F₁');
  drawFocusPoint(ctx, ox + 2 * fCm * pixelsPerCm, oy, '2F₂');
}

function drawFocusPoint(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  label: string
) {
  const isDark = props.isDark;
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, 3.5, 0, 2 * Math.PI);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();

  ctx.font = 'bold 10px Vazirmatn, sans-serif';
  ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
  ctx.textAlign = 'center';
  ctx.fillText(label, px, py - 8);
  ctx.restore();
}

function drawOpticalElement(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
  const { elementType, lensApertureCm } = props.params;
  const isDark = props.isDark;
  const apHalfPx = (lensApertureCm / 2) * pixelsPerCm;

  ctx.save();

  if (elementType === 'converging_lens') {
    // Glass double-convex lens body
    const thickness = 14;
    ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(ox, oy - apHalfPx);
    ctx.quadraticCurveTo(ox + thickness, oy, ox, oy + apHalfPx);
    ctx.quadraticCurveTo(ox - thickness, oy, ox, oy - apHalfPx);
    ctx.fill();
    ctx.stroke();

    // Convex outward arrow indicators
    drawLensArrow(ctx, ox, oy - apHalfPx, -1);
    drawLensArrow(ctx, ox, oy + apHalfPx, 1);
  } else if (elementType === 'diverging_lens') {
    // Glass double-concave lens body
    const thickness = 14;
    ctx.fillStyle = isDark ? 'rgba(168, 85, 247, 0.22)' : 'rgba(168, 85, 247, 0.18)';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(ox - thickness, oy - apHalfPx);
    ctx.lineTo(ox + thickness, oy - apHalfPx);
    ctx.quadraticCurveTo(ox, oy, ox + thickness, oy + apHalfPx);
    ctx.lineTo(ox - thickness, oy + apHalfPx);
    ctx.quadraticCurveTo(ox, oy, ox - thickness, oy - apHalfPx);
    ctx.fill();
    ctx.stroke();

    // Concave inward arrow indicators
    drawLensArrow(ctx, ox, oy - apHalfPx, 1);
    drawLensArrow(ctx, ox, oy + apHalfPx, -1);
  } else if (elementType === 'concave_mirror') {
    // Concave mirror curve (curving toward left)
    const curve = 18;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(ox + curve, oy - apHalfPx);
    ctx.quadraticCurveTo(ox - 2, oy, ox + curve, oy + apHalfPx);
    ctx.stroke();

    // Silvered backing hatching lines on the right
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1.2;
    for (let y = oy - apHalfPx; y <= oy + apHalfPx; y += 8) {
      const curX = ox + curve * Math.pow((y - oy) / apHalfPx, 2);
      ctx.beginPath();
      ctx.moveTo(curX, y);
      ctx.lineTo(curX + 6, y + 4);
      ctx.stroke();
    }
  } else if (elementType === 'convex_mirror') {
    // Convex mirror curve (curving outward to left)
    const curve = 18;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(ox - curve, oy - apHalfPx);
    ctx.quadraticCurveTo(ox + 2, oy, ox - curve, oy + apHalfPx);
    ctx.stroke();

    // Silvered backing hatching lines on the right
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1.2;
    for (let y = oy - apHalfPx; y <= oy + apHalfPx; y += 8) {
      const curX = ox - curve * Math.pow((y - oy) / apHalfPx, 2);
      ctx.beginPath();
      ctx.moveTo(curX, y);
      ctx.lineTo(curX + 6, y + 4);
      ctx.stroke();
    }
  }

  // Optical Center Marker O
  ctx.beginPath();
  ctx.arc(ox, oy, 2.5, 0, 2 * Math.PI);
  ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
  ctx.fill();

  ctx.restore();
}

function drawLensArrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 5, y + dir * 6);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 5, y + dir * 6);
  ctx.stroke();
  ctx.restore();
}

function drawPrincipalRays(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number
) {
  const rays = props.derived.principalRays;

  ctx.save();

  for (const ray of rays) {
    if (ray.id === 'parallel' && !showRay1.value) continue;
    if (ray.id === 'central' && !showRay2.value) continue;
    if (ray.id === 'focal' && !showRay3.value) continue;

    // 1. Draw Incident Ray Line
    ctx.beginPath();
    ctx.strokeStyle = ray.color;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([]);
    for (let i = 0; i < ray.incidentPoints.length; i++) {
      const pt = ray.incidentPoints[i];
      const px = ox + pt.x * pixelsPerCm;
      const py = oy - pt.y * pixelsPerCm;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // 2. Draw Emergent (Refracted/Reflected) Ray Line
    if (ray.emergentPoints.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = ray.color;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([]);
      for (let i = 0; i < ray.emergentPoints.length; i++) {
        const pt = ray.emergentPoints[i];
        const px = ox + pt.x * pixelsPerCm;
        const py = oy - pt.y * pixelsPerCm;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // 3. Draw Virtual Back-Extension Lines (Dashed)
    if (showVirtualExtensions.value && ray.virtualPoints && ray.virtualPoints.length > 1) {
      ctx.beginPath();
      ctx.strokeStyle = ray.color;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      for (let i = 0; i < ray.virtualPoints.length; i++) {
        const pt = ray.virtualPoints[i];
        const px = ox + pt.x * pixelsPerCm;
        const py = oy - pt.y * pixelsPerCm;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1.0;
      ctx.setLineDash([]);
    }
  }

  ctx.restore();
}

function drawObject(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
  const { objectDistanceCm, objectHeightCm } = props.params;
  const isDark = props.isDark;

  const bx = ox - objectDistanceCm * pixelsPerCm;
  const by = oy;
  const tx = bx;
  const ty = oy - objectHeightCm * pixelsPerCm;

  ctx.save();

  // Object Upright Arrow Body
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(tx, ty);
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Arrow Head
  ctx.beginPath();
  ctx.moveTo(tx - 6, ty + 10);
  ctx.lineTo(tx, ty);
  ctx.lineTo(tx + 6, ty + 10);
  ctx.fillStyle = '#3b82f6';
  ctx.fill();

  // Candle Body
  ctx.fillStyle = isDark ? '#93c5fd' : '#60a5fa';
  ctx.fillRect(bx - 4, ty + 8, 8, by - (ty + 8));

  // Candle Flame
  ctx.beginPath();
  ctx.ellipse(tx, ty - 2, 4, 7, 0, 0, 2 * Math.PI);
  ctx.fillStyle = '#f59e0b';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 10;
  ctx.fill();

  // Object Label
  ctx.shadowBlur = 0;
  ctx.font = 'bold 11px Vazirmatn, sans-serif';
  ctx.fillStyle = '#3b82f6';
  ctx.textAlign = 'center';
  ctx.fillText('Object (شیء)', bx, by + 18);

  ctx.restore();
}

function drawImage(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
  const { isAtInfinity, imageDistanceCm, imageHeightCm, isReal } = props.derived;
  if (isAtInfinity) return;

  const bx = ox + imageDistanceCm * pixelsPerCm;
  const by = oy;
  const tx = bx;
  const ty = oy - imageHeightCm * pixelsPerCm;

  ctx.save();

  const color = isReal ? '#10b981' : '#a855f7';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  if (!isReal) {
    ctx.setLineDash([4, 4]);
    ctx.globalAlpha = 0.75;
  }

  // Image Arrow Body
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(tx, ty);
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Image Arrowhead (pointing in direction of ty)
  const dir = imageHeightCm > 0 ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(tx - 6, ty + dir * 10);
  ctx.lineTo(tx, ty);
  ctx.lineTo(tx + 6, ty + dir * 10);
  ctx.fill();

  // Image Label
  ctx.setLineDash([]);
  ctx.globalAlpha = 1.0;
  ctx.font = 'bold 11px Vazirmatn, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isReal ? 'Real Image (حقیقی)' : 'Virtual Image (مجازی)', bx, by + 18);

  ctx.restore();
}

// User Mouse and Touch Drag Interaction for Object Position
function updateObjectFromPointer(clientX: number, clientY: number) {
  const canvas = canvasRef.value;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const ox = rect.width * 0.48;
  const oy = rect.height * 0.52;

  const mouseX = clientX - rect.left;
  const mouseY = clientY - rect.top;

  // d_o is distance to left of ox: d_o = (ox - mouseX) / pixelsPerCm
  const rawDo = (ox - mouseX) / pixelsPerCm;
  const clampedDo = Math.max(5, Math.min(70, Number(rawDo.toFixed(1))));

  // h_o is height above oy: h_o = (oy - mouseY) / pixelsPerCm
  const rawHo = (oy - mouseY) / pixelsPerCm;
  const clampedHo = Math.max(2, Math.min(14, Number(rawHo.toFixed(1))));

  emit('update:objectDistanceCm', clampedDo);
  emit('update:objectHeightCm', clampedHo);
}

function onMouseDown(e: MouseEvent) {
  isDraggingObject = true;
  updateObjectFromPointer(e.clientX, e.clientY);
}

function onMouseMove(e: MouseEvent) {
  if (!isDraggingObject) return;
  updateObjectFromPointer(e.clientX, e.clientY);
}

function onMouseUp() {
  isDraggingObject = false;
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length > 0) {
    isDraggingObject = true;
    updateObjectFromPointer(e.touches[0].clientX, e.touches[0].clientY);
  }
}

function onTouchMove(e: TouchEvent) {
  if (!isDraggingObject || e.touches.length === 0) return;
  updateObjectFromPointer(e.touches[0].clientX, e.touches[0].clientY);
}

// Animation loop
function animLoop() {
  render();
  animationFrameId = requestAnimationFrame(animLoop);
}

onMounted(() => {
  render();
  animationFrameId = requestAnimationFrame(animLoop);
});

onUnmounted(() => {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
  }
});

watch(
  () => [props.params, props.derived, props.isDark],
  () => {
    render();
  },
  { deep: true }
);

defineExpose({
  getCanvas: () => canvasRef.value
});
</script>

<style scoped>
.canvas-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  cursor: grab;
}

canvas:active {
  cursor: grabbing;
}

/* Top HUD Overlay */
.hud-overlay {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  pointer-events: none;
  z-index: 10;
}

.hud-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: var(--radius-md);
  font-size: 12px;
  font-weight: 600;
  background: rgba(15, 23, 42, 0.78);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--text-primary);
  pointer-events: auto;
  transition: all 0.2s ease;
}

.badge-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.badge-dot.dot-real {
  background: #10b981;
  box-shadow: 0 0 8px #10b981;
}

.badge-dot.dot-virtual {
  background: #a855f7;
  box-shadow: 0 0 8px #a855f7;
}

.badge-real {
  border-color: rgba(16, 185, 129, 0.4);
}

.badge-virtual {
  border-color: rgba(168, 85, 247, 0.4);
}

.badge-infinity {
  border-color: rgba(245, 158, 11, 0.4);
}

.hud-controls {
  display: flex;
  gap: 6px;
  pointer-events: auto;
}

.tool-btn {
  padding: 6px 10px;
  font-size: 11.5px;
  font-weight: 500;
  border-radius: var(--radius-md);
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
}

.tool-btn:hover {
  color: var(--text-primary);
  border-color: rgba(255, 255, 255, 0.25);
}

.tool-btn.active {
  color: #3b82f6;
  border-color: #3b82f6;
  background: rgba(59, 130, 246, 0.15);
}

/* Bottom Metrics Bar */
.bottom-metrics-bar {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 6px 14px;
  background: rgba(15, 23, 42, 0.82);
  backdrop-filter: blur(8px);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 11.5px;
  z-index: 10;
}

.metric-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.metric-item.highlight {
  color: #3b82f6;
  font-weight: 700;
}

.metric-label {
  color: var(--text-secondary);
  font-size: 11px;
}

.metric-value {
  color: var(--text-primary);
  font-weight: 600;
}

.ltr-island {
  direction: ltr;
  display: inline-block;
}

@media (max-width: 680px) {
  .bottom-metrics-bar {
    font-size: 10.5px;
    padding: 4px 8px;
    gap: 6px;
  }
}
</style>
