import { describe, it, expect } from 'vitest';
import {
  calculateImageProperties,
  calculateGeometricOpticsDerived,
  getSignedFocalLength
} from '../model/geometric-optics';

describe('Geometric Optics Model — Lenses & Mirrors', () => {
  it('correctly calculates real image at 2F for a converging lens (d_o = 2f)', () => {
    // f = 20 cm, d_o = 40 cm
    const { imageDistanceCm, imageHeightCm, magnification, isAtInfinity } = calculateImageProperties(
      20,
      40,
      8
    );

    expect(isAtInfinity).toBe(false);
    // 1/20 = 1/40 + 1/d_i => d_i = 40 cm
    expect(imageDistanceCm).toBeCloseTo(40, 2);
    // m = -d_i / d_o = -40 / 40 = -1.0
    expect(magnification).toBeCloseTo(-1.0, 3);
    // h_i = m * h_o = -8 cm
    expect(imageHeightCm).toBeCloseTo(-8.0, 3);
  });

  it('correctly calculates real, inverted, diminished image beyond 2F (Camera mode)', () => {
    // f = 20 cm, d_o = 60 cm
    const { imageDistanceCm, magnification } = calculateImageProperties(20, 60, 10);

    // 1/d_i = 1/20 - 1/60 = (3-1)/60 = 2/60 = 1/30 => d_i = 30 cm
    expect(imageDistanceCm).toBeCloseTo(30, 2);
    // m = -30 / 60 = -0.5
    expect(magnification).toBeCloseTo(-0.5, 3);
  });

  it('correctly calculates virtual, upright, magnified image inside F (Magnifying Glass)', () => {
    // f = 20 cm, d_o = 10 cm
    const { imageDistanceCm, imageHeightCm, magnification } = calculateImageProperties(20, 10, 5);

    // 1/d_i = 1/20 - 1/10 = -1/20 => d_i = -20 cm (Virtual image)
    expect(imageDistanceCm).toBeCloseTo(-20, 2);
    // m = -(-20) / 10 = +2.0 (Upright and twice the size)
    expect(magnification).toBeCloseTo(2.0, 3);
    expect(imageHeightCm).toBeCloseTo(10.0, 3);
  });

  it('detects parallel collimated rays when object is at focal point (d_o = f)', () => {
    const { isAtInfinity } = calculateImageProperties(20, 20, 6);
    expect(isAtInfinity).toBe(true);
  });

  it('correctly calculates virtual diminished image for a diverging lens (f < 0)', () => {
    // f = -20 cm, d_o = 30 cm
    const { imageDistanceCm, magnification } = calculateImageProperties(-20, 30, 8);

    // 1/d_i = -1/20 - 1/30 = -5/60 = -1/12 => d_i = -12 cm
    expect(imageDistanceCm).toBeCloseTo(-12, 2);
    // m = -(-12) / 30 = +0.4 (Upright, diminished)
    expect(magnification).toBeCloseTo(0.4, 3);
  });

  it('calculates correct diopter power D = 1 / f (meters)', () => {
    // Converging lens with f = 20 cm = 0.2 m => D = +5 diopters
    const derivedConverging = calculateGeometricOpticsDerived({
      elementType: 'converging_lens',
      focalLengthCm: 20,
      objectDistanceCm: 40,
      objectHeightCm: 8,
      lensApertureCm: 14,
      refractiveIndex: 1.52,
      realMode: false
    });
    expect(derivedConverging.diopterPower).toBeCloseTo(5.0, 2);

    // Diverging lens with f = -25 cm = -0.25 m => D = -4 diopters
    const derivedDiverging = calculateGeometricOpticsDerived({
      elementType: 'diverging_lens',
      focalLengthCm: 25,
      objectDistanceCm: 50,
      objectHeightCm: 8,
      lensApertureCm: 14,
      refractiveIndex: 1.52,
      realMode: false
    });
    expect(derivedDiverging.diopterPower).toBeCloseTo(-4.0, 2);
  });

  it('correctly handles signed focal length for all element types', () => {
    expect(getSignedFocalLength('converging_lens', 20)).toBe(20);
    expect(getSignedFocalLength('diverging_lens', 20)).toBe(-20);
    expect(getSignedFocalLength('concave_mirror', 15)).toBe(15);
    expect(getSignedFocalLength('convex_mirror', 15)).toBe(-15);
    expect(getSignedFocalLength('plane_mirror', 10)).toBe(Infinity);
  });
});
