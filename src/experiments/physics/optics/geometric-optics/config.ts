import type { ExperimentConfig } from '@/experiments/registry';

export const geometricOpticsConfig: ExperimentConfig = {
  id: 'physics/optics/geometric-optics',
  subject: 'physics',
  topic: 'optics',
  titleKey: 'experiments.geometricOptics.title',
  descKey: 'experiments.geometricOptics.description',
  gradeTags: ['middle-school', 'high-school', 'university'],
  difficulty: 'medium',
  engine: 'canvas2d',

  variables: [
    {
      id: 'focalLengthCm',
      labelKey: 'geometricOptics.focalLength',
      unit: 'cm',
      min: 10,
      max: 40,
      step: 1,
      default: 20,
      descKey: 'geometricOptics.focalLength_desc',
      realModeEffect: null
    },
    {
      id: 'objectDistanceCm',
      labelKey: 'geometricOptics.objectDistance',
      unit: 'cm',
      min: 5,
      max: 70,
      step: 1,
      default: 40,
      descKey: 'geometricOptics.objectDistance_desc',
      realModeEffect: null
    },
    {
      id: 'objectHeightCm',
      labelKey: 'geometricOptics.objectHeight',
      unit: 'cm',
      min: 2,
      max: 14,
      step: 0.5,
      default: 8,
      descKey: 'geometricOptics.objectHeight_desc',
      realModeEffect: null
    },
    {
      id: 'lensApertureCm',
      labelKey: 'geometricOptics.aperture',
      unit: 'cm',
      min: 8,
      max: 22,
      step: 1,
      default: 14,
      descKey: 'geometricOptics.aperture_desc',
      realModeEffect: 'geometricOptics.real_aberration_effect'
    }
  ],

  presets: [
    {
      id: 'two_f_symmetric',
      labelKey: 'geometricOptics.preset_two_f_symmetric',
      params: {
        focalLengthCm: 20,
        objectDistanceCm: 40,
        objectHeightCm: 8,
        lensApertureCm: 14
      }
    },
    {
      id: 'magnifying_glass',
      labelKey: 'geometricOptics.preset_magnifying_glass',
      params: {
        focalLengthCm: 20,
        objectDistanceCm: 12,
        objectHeightCm: 6,
        lensApertureCm: 14
      }
    },
    {
      id: 'camera_projector',
      labelKey: 'geometricOptics.preset_camera_projector',
      params: {
        focalLengthCm: 20,
        objectDistanceCm: 55,
        objectHeightCm: 10,
        lensApertureCm: 14
      }
    },
    {
      id: 'diverging_virtual',
      labelKey: 'geometricOptics.preset_diverging_virtual',
      params: {
        focalLengthCm: 20,
        objectDistanceCm: 35,
        objectHeightCm: 8,
        lensApertureCm: 14
      }
    },
    {
      id: 'concave_mirror_shave',
      labelKey: 'geometricOptics.preset_concave_mirror_shave',
      params: {
        focalLengthCm: 20,
        objectDistanceCm: 12,
        objectHeightCm: 6,
        lensApertureCm: 14
      }
    },
    {
      id: 'convex_rearview',
      labelKey: 'geometricOptics.preset_convex_rearview',
      params: {
        focalLengthCm: 20,
        objectDistanceCm: 35,
        objectHeightCm: 8,
        lensApertureCm: 14
      }
    }
  ],

  tools: [
    { id: 'ruler', nameKey: 'common.ruler', icon: '📏' },
    { id: 'optical_screen', nameKey: 'geometricOptics.tool_screen', icon: '🖼️' },
    { id: 'ray_probe', nameKey: 'geometricOptics.tool_rayProbe', icon: '🔦' }
  ],

  formulas: [
    {
      titleKey: 'geometricOptics.formula_gaussian',
      latex: '\\frac{1}{f} = \\frac{1}{d_o} + \\frac{1}{d_i} \\implies d_i = \\frac{f \\cdot d_o}{d_o - f}',
      explanationKey: 'geometricOptics.formula_gaussian_desc'
    },
    {
      titleKey: 'geometricOptics.formula_magnification',
      latex: 'm = -\\frac{d_i}{d_o} = \\frac{h_i}{h_o} \\implies h_i = m \\cdot h_o',
      explanationKey: 'geometricOptics.formula_magnification_desc'
    },
    {
      titleKey: 'geometricOptics.formula_optical_power',
      latex: 'D = \\frac{1}{f_{\\text{m}}} \\quad (\\text{دیوپتر})',
      explanationKey: 'geometricOptics.formula_optical_power_desc'
    },
    {
      titleKey: 'geometricOptics.formula_lensmaker',
      latex: '\\frac{1}{f} = (n - 1) \\left( \\frac{1}{R_1} - \\frac{1}{R_2} \\right)',
      explanationKey: 'geometricOptics.formula_lensmaker_desc'
    }
  ]
};
