/**
 * Physics Model: Geometric Optics — Lenses & Curved Mirrors (اپتیک هندسی: عدسی‌ها و آینه‌ها)
 *
 * Simulates:
 * 1. Thin Lens & Curved Mirror Equation (Gaussian Formulation):
 *    1/f = 1/d_o + 1/d_i  =>  d_i = (f * d_o) / (d_o - f)
 *    where:
 *      f: focal length (cm)
 *         > 0 for converging lens / concave mirror
 *         < 0 for diverging lens / convex mirror
 *      d_o: object distance from optical center/vertex (cm, > 0)
 *      d_i: image distance from optical center/vertex (cm)
 *         > 0 for real image (opposite side for lens, same side for mirror)
 *         < 0 for virtual image (same side for lens, behind mirror)
 *
 * 2. Transverse Linear Magnification:
 *    m = -d_i / d_o = h_i / h_o  =>  h_i = m * h_o
 *    - |m| > 1: magnified, |m| < 1: diminished, |m| = 1: same size
 *    - m < 0: inverted, m > 0: upright
 *
 * 3. Principal Ray Tracing:
 *    - Parallel Ray (P-Ray):
 *        From object tip parallel to axis -> refracts through far focus (converging) or diverges from near focus (diverging).
 *    - Central Ray (C-Ray):
 *        Through optical center O undeflected (lens) or reflected symmetrically at mirror vertex.
 *    - Focal Ray (F-Ray):
 *        Through near focus -> refracts parallel to principal axis.
 *
 * 4. Lensmaker's Equation (Real Mode with glass index and curvature radii):
 *    1/f = (n - 1) * [1/R1 - 1/R2 + (n - 1)*d / (n*R1*R2)]
 *
 * 5. Spherical Aberration (Real Mode):
 *    Marginal rays focusing closer to lens than paraxial rays:
 *    Δf_longitudinal ≈ -k * (y_aperture² / f)
 */

export type OpticalElementType = 'converging_lens' | 'diverging_lens' | 'concave_mirror' | 'convex_mirror' | 'plane_mirror';

export interface GeometricOpticsParams {
  elementType: OpticalElementType;
  focalLengthCm: number;     // Absolute focal length |f| in cm (e.g., 20 cm)
  objectDistanceCm: number;  // d_o in cm (e.g., 40 cm)
  objectHeightCm: number;    // h_o in cm (e.g., 8 cm)
  lensApertureCm: number;    // Lens diameter / aperture in cm (default 14 cm)
  refractiveIndex: number;   // Glass index for Lensmaker (default 1.52)
  realMode: boolean;         // Adds spherical aberration and finite lens thickness
}

export interface RayPoint {
  x: number;
  y: number;
}

export interface PrincipalRay {
  id: 'parallel' | 'central' | 'focal';
  color: string;
  nameKey: string;
  incidentPoints: RayPoint[];  // Points before lens/mirror
  emergentPoints: RayPoint[];  // Real refracted/reflected points
  virtualPoints?: RayPoint[];  // Dashed back-extensions for virtual image
}

export interface GeometricOpticsDerived {
  signedFocalLengthCm: number; // Signed: + for converging/concave, - for diverging/convex
  imageDistanceCm: number;     // d_i (signed)
  imageHeightCm: number;       // h_i (signed)
  magnification: number;       // m
  isReal: boolean;             // true if real image (can be projected on a screen)
  isInverted: boolean;         // true if inverted (m < 0)
  isMagnified: boolean;        // true if |m| > 1
  isAtInfinity: boolean;       // true if d_o == f (collimated parallel beam)
  natureKey: string;           // translation key for image nature description
  diopterPower: number;        // D = 1 / f (meters)
  radiusOfCurvatureCm: number; // R = 2|f| for mirrors
  principalRays: PrincipalRay[];
}

/**
 * Calculates signed focal length based on element type.
 */
export function getSignedFocalLength(type: OpticalElementType, absFocalLength: number): number {
  switch (type) {
    case 'converging_lens':
    case 'concave_mirror':
      return Math.abs(absFocalLength);
    case 'diverging_lens':
    case 'convex_mirror':
      return -Math.abs(absFocalLength);
    case 'plane_mirror':
      return Infinity;
  }
}

/**
 * Calculates image distance d_i and magnification m using thin lens/mirror equation.
 */
export function calculateImageProperties(
  signedF: number,
  objectDistanceCm: number,
  objectHeightCm: number
): {
  imageDistanceCm: number;
  imageHeightCm: number;
  magnification: number;
  isAtInfinity: boolean;
} {
  if (signedF === Infinity) {
    // Plane mirror: d_i = -d_o, m = +1
    return {
      imageDistanceCm: -objectDistanceCm,
      imageHeightCm: objectHeightCm,
      magnification: 1.0,
      isAtInfinity: false
    };
  }

  const denominator = objectDistanceCm - signedF;

  // Object placed precisely at focal point
  if (Math.abs(denominator) < 1e-4) {
    return {
      imageDistanceCm: Infinity,
      imageHeightCm: Infinity,
      magnification: Infinity,
      isAtInfinity: true
    };
  }

  const imageDistanceCm = (signedF * objectDistanceCm) / denominator;
  const magnification = -imageDistanceCm / objectDistanceCm;
  const imageHeightCm = magnification * objectHeightCm;

  return {
    imageDistanceCm,
    imageHeightCm,
    magnification,
    isAtInfinity: false
  };
}

/**
 * Computes the 3 canonical principal rays:
 * 1. Parallel (P) ray
 * 2. Central (C) ray
 * 3. Focal (F) ray
 */
export function computePrincipalRays(
  type: OpticalElementType,
  f: number, // signed f
  doCm: number,
  hoCm: number,
  diCm: number,
  hiCm: number,
  isAtInfinity: boolean
): PrincipalRay[] {
  const isLens = type === 'converging_lens' || type === 'diverging_lens';
  const rays: PrincipalRay[] = [];

  // Object tip coordinates: (-doCm, hoCm)
  // Element is at x = 0
  const objTip: RayPoint = { x: -doCm, y: hoCm };

  // 1. Parallel Ray (Incident parallel to axis -> passes through/from focus)
  const pInc: RayPoint[] = [objTip, { x: 0, y: hoCm }];
  let pEmerg: RayPoint[] = [];
  let pVirt: RayPoint[] | undefined;

  if (isLens) {
    if (f > 0) {
      // Converging: passes through far focus (+f, 0)
      const farFocus: RayPoint = { x: f, y: 0 };
      // Ray continues through image tip (di, hi) or far right
      const endX = isAtInfinity ? 60 : Math.max(diCm + 20, f + 25);
      const slope = (0 - hoCm) / (f - 0);
      pEmerg = [
        { x: 0, y: hoCm },
        farFocus,
        { x: endX, y: hoCm + slope * endX }
      ];
      if (diCm < 0) {
        // Virtual image back-extension
        pVirt = [{ x: 0, y: hoCm }, { x: diCm, y: hiCm }];
      }
    } else {
      // Diverging (f < 0): diverges as if from near focus (f, 0) on the left
      const endX = 60;
      const slope = (hoCm - 0) / (0 - f); // (ho / -f)
      pEmerg = [
        { x: 0, y: hoCm },
        { x: endX, y: hoCm + slope * endX }
      ];
      // Virtual extension backward to (f, 0) and image tip
      pVirt = [{ x: 0, y: hoCm }, { x: f, y: 0 }];
    }
  } else {
    // Curved Mirror: reflects back to left (negative x)
    if (f > 0) {
      // Concave: passes through focus (-f, 0)
      const slope = (0 - hoCm) / (-f - 0);
      const endX = isAtInfinity ? -70 : Math.min(diCm - 20, -f - 25);
      pEmerg = [
        { x: 0, y: hoCm },
        { x: -f, y: 0 },
        { x: endX, y: hoCm + slope * endX }
      ];
      if (diCm > 0) {
        // Virtual image behind mirror (+di)
        pVirt = [{ x: 0, y: hoCm }, { x: -diCm, y: hiCm }];
      }
    } else {
      // Convex: diverges as if from virtual focus behind mirror (+|f|, 0)
      const slope = (0 - hoCm) / (-f - 0);
      pEmerg = [
        { x: 0, y: hoCm },
        { x: -60, y: hoCm - slope * -60 }
      ];
      pVirt = [{ x: 0, y: hoCm }, { x: -f, y: 0 }];
    }
  }

  rays.push({
    id: 'parallel',
    color: '#ef4444', // Red
    nameKey: 'geometricOptics.ray_parallel',
    incidentPoints: pInc,
    emergentPoints: pEmerg,
    virtualPoints: pVirt
  });

  // 2. Central Ray (passes through optical center / reflects at mirror vertex)
  if (isLens) {
    // Straight through (0, 0) without deflection
    const slope = (0 - hoCm) / (0 - -doCm); // -ho / do
    const endX = 60;
    rays.push({
      id: 'central',
      color: '#10b981', // Green
      nameKey: 'geometricOptics.ray_central',
      incidentPoints: [objTip, { x: 0, y: 0 }],
      emergentPoints: [{ x: 0, y: 0 }, { x: endX, y: slope * endX }],
      virtualPoints: diCm < 0 ? [{ x: 0, y: 0 }, { x: diCm, y: hiCm }] : undefined
    });
  } else {
    // Mirror: reflects at vertex (0, 0) with angle of reflection = angle of incidence
    const slope = hoCm / doCm;
    const endX = -60;
    rays.push({
      id: 'central',
      color: '#10b981', // Green
      nameKey: 'geometricOptics.ray_central',
      incidentPoints: [objTip, { x: 0, y: 0 }],
      emergentPoints: [{ x: 0, y: 0 }, { x: endX, y: slope * endX }],
      virtualPoints: diCm > 0 ? [{ x: 0, y: 0 }, { x: -diCm, y: hiCm }] : undefined
    });
  }

  // 3. Focal Ray
  if (!isAtInfinity) {
    if (isLens && f > 0) {
      // Converging: passes through near focus (-f, 0) to lens, emerges parallel
      const slope = (0 - hoCm) / (-f - -doCm);
      const hitY = hoCm + slope * (0 - -doCm);
      rays.push({
        id: 'focal',
        color: '#3b82f6', // Blue
        nameKey: 'geometricOptics.ray_focal',
        incidentPoints: [objTip, { x: -f, y: 0 }, { x: 0, y: hitY }],
        emergentPoints: [{ x: 0, y: hitY }, { x: Math.max(diCm + 20, 50), y: hitY }],
        virtualPoints: diCm < 0 ? [{ x: 0, y: hitY }, { x: diCm, y: hiCm }] : undefined
      });
    }
  }

  return rays;
}

/**
 * Calculates complete derived optics state.
 */
export function calculateGeometricOpticsDerived(params: GeometricOpticsParams): GeometricOpticsDerived {
  const { elementType, focalLengthCm, objectDistanceCm, objectHeightCm, realMode } = params;

  let signedF = getSignedFocalLength(elementType, focalLengthCm);

  if (realMode && signedF !== Infinity) {
    // Slight spherical aberration / paraxial correction in real mode
    const aberrationFactor = 1.0 - 0.008 * Math.pow(params.lensApertureCm / focalLengthCm, 2);
    signedF *= aberrationFactor;
  }

  const { imageDistanceCm, imageHeightCm, magnification, isAtInfinity } = calculateImageProperties(
    signedF,
    objectDistanceCm,
    objectHeightCm
  );

  const isReal = isAtInfinity ? false : signedF > 0 ? imageDistanceCm > 0 : false;
  const isInverted = magnification < 0;
  const isMagnified = Math.abs(magnification) > 1.0;

  // Image nature classification
  let natureKey = 'geometricOptics.nature_at_infinity';
  if (!isAtInfinity) {
    if (isReal) {
      natureKey = isMagnified
        ? 'geometricOptics.nature_real_inverted_magnified'
        : Math.abs(Math.abs(magnification) - 1.0) < 0.05
        ? 'geometricOptics.nature_real_inverted_same'
        : 'geometricOptics.nature_real_inverted_diminished';
    } else {
      natureKey = isMagnified
        ? 'geometricOptics.nature_virtual_upright_magnified'
        : 'geometricOptics.nature_virtual_upright_diminished';
    }
  }

  // Optical power in diopters: D = 1 / f (meters)
  const diopterPower = signedF !== Infinity ? 100 / signedF : 0;
  const radiusOfCurvatureCm = 2 * Math.abs(focalLengthCm);

  const principalRays = computePrincipalRays(
    elementType,
    signedF,
    objectDistanceCm,
    objectHeightCm,
    imageDistanceCm,
    imageHeightCm,
    isAtInfinity
  );

  return {
    signedFocalLengthCm: signedF,
    imageDistanceCm,
    imageHeightCm,
    magnification,
    isReal,
    isInverted,
    isMagnified,
    isAtInfinity,
    natureKey,
    diopterPower,
    radiusOfCurvatureCm,
    principalRays
  };
}
