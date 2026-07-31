import { booleans, primitives, transforms } from '@jscad/modeling';
import { serialize } from '@jscad/stl-serializer';
import { CupConfig } from '../types';
import { downloadBlob } from './utils';

type CadGeometry = ReturnType<typeof primitives.polyhedron>;
type Vec3 = [number, number, number];

const TAU = Math.PI * 2;

const radiusAt = (config: CupConfig, t: number) => {
  const linear = config.bottomRadius + (config.topRadius - config.bottomRadius) * t;

  switch (config.bodyStyle) {
    case 'straight':
      return config.bottomRadius + (config.topRadius - config.bottomRadius) * t * 0.35;
    case 'rounded':
      return linear + Math.sin(Math.PI * t) * Math.min(13, config.topRadius * 0.22);
    case 'hourglass':
      return linear - Math.sin(Math.PI * t) * Math.min(12, config.topRadius * 0.24);
    case 'bowl':
      return config.bottomRadius * 0.64 + (config.topRadius - config.bottomRadius * 0.64) * Math.pow(t, 0.55);
    case 'vase':
      return linear + Math.sin(Math.PI * t) * 16 - Math.sin(Math.PI * t * 2) * 8;
    case 'tapered':
    default:
      return linear;
  }
};

const makeCupShell = (config: CupConfig): CadGeometry => {
  const radialSegments = 96;
  const verticalSegments = 28;
  const floor = Math.max(config.thickness * 1.25, 3);
  const points: Vec3[] = [];
  const faces: number[][] = [];

  const outerIndex = (yIndex: number, radialIndex: number) => yIndex * radialSegments + (radialIndex % radialSegments);
  const innerStart = (verticalSegments + 1) * radialSegments;
  const innerIndex = (yIndex: number, radialIndex: number) => innerStart + yIndex * radialSegments + (radialIndex % radialSegments);

  for (let yIndex = 0; yIndex <= verticalSegments; yIndex += 1) {
    const t = yIndex / verticalSegments;
    const y = -config.height / 2 + config.height * t;
    const r = Math.max(4, radiusAt(config, t));

    for (let radialIndex = 0; radialIndex < radialSegments; radialIndex += 1) {
      const theta = (radialIndex / radialSegments) * TAU;
      points.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
    }
  }

  for (let yIndex = 0; yIndex <= verticalSegments; yIndex += 1) {
    const t = yIndex / verticalSegments;
    const y = -config.height / 2 + floor + (config.height - floor) * t;
    const r = Math.max(1, radiusAt(config, t) - config.thickness);

    for (let radialIndex = 0; radialIndex < radialSegments; radialIndex += 1) {
      const theta = (radialIndex / radialSegments) * TAU;
      points.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
    }
  }

  for (let yIndex = 0; yIndex < verticalSegments; yIndex += 1) {
    for (let radialIndex = 0; radialIndex < radialSegments; radialIndex += 1) {
      faces.push([
        outerIndex(yIndex, radialIndex),
        outerIndex(yIndex, radialIndex + 1),
        outerIndex(yIndex + 1, radialIndex + 1),
        outerIndex(yIndex + 1, radialIndex),
      ]);

      faces.push([
        innerIndex(yIndex, radialIndex + 1),
        innerIndex(yIndex, radialIndex),
        innerIndex(yIndex + 1, radialIndex),
        innerIndex(yIndex + 1, radialIndex + 1),
      ]);
    }
  }

  for (let radialIndex = 0; radialIndex < radialSegments; radialIndex += 1) {
    faces.push([
      outerIndex(verticalSegments, radialIndex),
      outerIndex(verticalSegments, radialIndex + 1),
      innerIndex(verticalSegments, radialIndex + 1),
      innerIndex(verticalSegments, radialIndex),
    ]);

    faces.push([
      outerIndex(0, radialIndex + 1),
      outerIndex(0, radialIndex),
      innerIndex(0, radialIndex),
      innerIndex(0, radialIndex + 1),
    ]);
  }

  return primitives.polyhedron({ points, faces, orientation: 'outward' });
};

const yCylinder = (height: number, radius: number, center: Vec3, segments = 96): CadGeometry => {
  const geometry = primitives.cylinder({ height, radius, segments });
  return transforms.translate(center, transforms.rotateX(Math.PI / 2, geometry));
};

const yCone = (height: number, radius: number, center: Vec3, segments = 32): CadGeometry => {
  const geometry = primitives.cylinderElliptic({
    height,
    startRadius: [radius, radius],
    endRadius: [0.1, 0.1],
    segments: Math.max(4, segments),
  });
  return transforms.translate(center, transforms.rotateX(Math.PI / 2, geometry));
};

const ring = (radius: number, tubeRadius: number, y: number, segments = 96): CadGeometry => {
  const geometry = primitives.torus({
    outerRadius: Math.max(tubeRadius + 0.1, radius),
    innerRadius: tubeRadius,
    outerSegments: segments,
    innerSegments: 16,
  });
  return transforms.translate([0, y, 0], transforms.rotateX(Math.PI / 2, geometry));
};

const sampleBezier = (points: Vec3[], steps: number): Vec3[] => {
  if (points.length === 4) {
    const [p0, p1, p2, p3] = points;
    return Array.from({ length: steps + 1 }, (_, index) => {
      const t = index / steps;
      const mt = 1 - t;
      return [
        mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0],
        mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1],
        mt ** 3 * p0[2] + 3 * mt ** 2 * t * p1[2] + 3 * mt * t ** 2 * p2[2] + t ** 3 * p3[2],
      ];
    });
  }

  const samples: Vec3[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[index];
    const b = points[index + 1];
    const segmentSteps = Math.max(4, Math.round(steps / (points.length - 1)));
    for (let step = 0; step < segmentSteps; step += 1) {
      const t = step / segmentSteps;
      samples.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ]);
    }
  }
  samples.push(points[points.length - 1]);
  return samples;
};

const makeTube = (centers: Vec3[], radius: number, radialSegments = 18): CadGeometry => {
  const points: Vec3[] = [];
  const faces: number[][] = [];

  centers.forEach((center, index) => {
    const previous = centers[Math.max(0, index - 1)];
    const next = centers[Math.min(centers.length - 1, index + 1)];
    const tangent: Vec3 = [next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]];
    const length = Math.hypot(tangent[0], tangent[1], tangent[2]) || 1;
    const nx = -tangent[1] / length;
    const ny = tangent[0] / length;

    for (let radialIndex = 0; radialIndex < radialSegments; radialIndex += 1) {
      const theta = (radialIndex / radialSegments) * TAU;
      points.push([
        center[0] + Math.cos(theta) * radius * nx,
        center[1] + Math.cos(theta) * radius * ny,
        center[2] + Math.sin(theta) * radius,
      ]);
    }
  });

  const ringIndex = (centerIndex: number, radialIndex: number) => centerIndex * radialSegments + (radialIndex % radialSegments);

  for (let centerIndex = 0; centerIndex < centers.length - 1; centerIndex += 1) {
    for (let radialIndex = 0; radialIndex < radialSegments; radialIndex += 1) {
      faces.push([
        ringIndex(centerIndex, radialIndex),
        ringIndex(centerIndex, radialIndex + 1),
        ringIndex(centerIndex + 1, radialIndex + 1),
        ringIndex(centerIndex + 1, radialIndex),
      ]);
    }
  }

  for (let radialIndex = 1; radialIndex < radialSegments - 1; radialIndex += 1) {
    faces.push([ringIndex(0, 0), ringIndex(0, radialIndex + 1), ringIndex(0, radialIndex)]);
    faces.push([
      ringIndex(centers.length - 1, 0),
      ringIndex(centers.length - 1, radialIndex),
      ringIndex(centers.length - 1, radialIndex + 1),
    ]);
  }

  return primitives.polyhedron({ points, faces, orientation: 'outward' });
};

const makeHandle = (config: CupConfig): CadGeometry[] => {
  if (!config.hasHandle) return [];

  const sideX = Math.max(config.topRadius, config.bottomRadius) - config.thickness * 0.25;
  const topY = config.height * 0.18;
  const bottomY = -config.height * 0.24;
  const depth = Math.max(26, config.topRadius * (config.handleStyle === 'tail' ? 1.08 : 0.72));
  const tubeRadius = Math.max(2.7, config.thickness * 1.08);
  const start: Vec3 = [sideX, topY, 0];
  const end: Vec3 = [sideX, bottomY, 0];

  const controls: Vec3[] = config.handleStyle === 'tail'
    ? [
        end,
        [sideX + depth * 0.55, bottomY - config.height * 0.08, 6],
        [sideX + depth * 1.05, bottomY + config.height * 0.16, 4],
        [sideX + depth * 0.78, topY + config.height * 0.22, -4],
        [sideX + depth * 1.1, topY + config.height * 0.36, 0],
      ]
    : config.handleStyle === 'heart'
      ? [
          start,
          [sideX + depth * 0.34, topY + config.height * 0.12, 0],
          [sideX + depth * 0.78, topY + config.height * 0.03, 0],
          [sideX + depth * 0.62, bottomY + config.height * 0.08, 0],
          [sideX + depth * 0.34, bottomY - config.height * 0.1, 0],
          [sideX + depth * 0.08, bottomY + config.height * 0.07, 0],
          end,
        ]
      : config.handleStyle === 'ribbon'
        ? [
            start,
            [sideX + depth * 0.42, topY + config.height * 0.04, 7],
            [sideX + depth * 0.92, bottomY + config.height * 0.05, -7],
            [sideX + depth * 0.42, bottomY - config.height * 0.04, 5],
            end,
          ]
        : [
            start,
            [sideX + depth, topY, 0],
            [sideX + depth, bottomY, 0],
            end,
          ];

  const centers = sampleBezier(controls, config.handleStyle === 'side' ? 36 : 54);
  const attachmentRadius = tubeRadius * 1.45;
  const pads = [
    transforms.scale([1, 1, 0.42], transforms.translate(start, primitives.sphere({ radius: attachmentRadius, segments: 24 }))),
    transforms.scale([1, 1, 0.42], transforms.translate(end, primitives.sphere({ radius: attachmentRadius, segments: 24 }))),
  ];

  return [makeTube(centers, tubeRadius), ...pads];
};

const makeLid = (config: CupConfig): CadGeometry[] => {
  if (!config.hasLid) return [];

  const lidHeight = Math.max(6, config.thickness * 1.9);
  const lidY = config.height / 2 + lidHeight / 2;
  const lidRadius = Math.max(4, config.topRadius - config.thickness * 0.35);
  const lid = config.lidStyle === 'domed'
    ? transforms.scale(
        [1, 0.28, 1],
        transforms.translate([0, config.height / 2 + lidHeight * 0.45, 0], primitives.sphere({ radius: lidRadius, segments: 64 }))
      )
    : yCylinder(lidHeight, lidRadius, [0, lidY, 0], 96);

  const parts: CadGeometry[] = [
    lid,
    ring(lidRadius * 0.92, Math.max(1.2, config.thickness * 0.42), config.height / 2 + lidHeight),
  ];

  const earHeight = Math.max(16, config.topRadius * 0.42);
  const earRadius = Math.max(7, config.topRadius * 0.17);
  const earX = config.topRadius * 0.42;
  const earY = config.height / 2 + lidHeight + earHeight / 2 - 1;
  const earZ = -config.topRadius * 0.1;

  if (config.earStyle === 'cat' || config.hasCatEars) {
    parts.push(
      transforms.rotateZ(-0.18, yCone(earHeight, earRadius, [-earX, earY, earZ], 3)),
      transforms.rotateZ(0.18, yCone(earHeight, earRadius, [earX, earY, earZ], 3))
    );
  }

  if (config.earStyle === 'rabbit') {
    parts.push(
      transforms.translate([-earX * 0.7, earY + earHeight * 0.3, earZ], transforms.scale([0.55, 1.85, 0.34], primitives.sphere({ radius: earRadius, segments: 32 }))),
      transforms.translate([earX * 0.7, earY + earHeight * 0.3, earZ], transforms.scale([0.55, 1.85, 0.34], primitives.sphere({ radius: earRadius, segments: 32 })))
    );
  }

  if (config.earStyle === 'bear') {
    parts.push(
      transforms.translate([-earX, earY - earHeight * 0.22, earZ], transforms.scale([1.08, 0.92, 0.58], primitives.sphere({ radius: earRadius * 1.15, segments: 32 }))),
      transforms.translate([earX, earY - earHeight * 0.22, earZ], transforms.scale([1.08, 0.92, 0.58], primitives.sphere({ radius: earRadius * 1.15, segments: 32 })))
    );
  }

  if (config.knobStyle === 'round') {
    parts.push(transforms.translate([0, config.height / 2 + lidHeight + config.thickness * 1.25, 0], primitives.sphere({ radius: Math.max(4, config.thickness * 1.3), segments: 24 })));
  }

  if (config.knobStyle === 'gem') {
    parts.push(transforms.translate([0, config.height / 2 + lidHeight + config.thickness * 1.55, 0], primitives.geodesicSphere({ radius: Math.max(5, config.thickness * 1.8), frequency: 6 })));
  }

  if (config.hasStraw) {
    const strawHeight = Math.max(34, config.height * 0.34);
    const strawRadius = Math.max(1.8, config.thickness * 0.48);
    const strawX = config.topRadius * 0.34;
    const strawZ = config.topRadius * 0.18;
    parts.push(
      yCylinder(strawHeight, strawRadius, [strawX, config.height / 2 + lidHeight + strawHeight / 2, strawZ], 24),
      transforms.rotateZ(Math.PI / 2.8, yCylinder(strawHeight * 0.26, strawRadius, [strawX + strawHeight * 0.12, config.height / 2 + lidHeight + strawHeight * 0.95, strawZ], 24))
    );
  }

  return parts;
};

const makeSurfaceDetails = (config: CupConfig): CadGeometry[] => {
  const parts: CadGeometry[] = [];

  if (config.rimStyle !== 'plain') {
    parts.push(ring(Math.max(1, config.topRadius - config.thickness * 0.35), config.rimStyle === 'flared' ? config.thickness * 0.82 : config.thickness * 0.58, config.height / 2));
  }

  if (config.footStyle === 'raised') {
    parts.push(ring(Math.max(1, config.bottomRadius * 0.72), config.thickness * 0.58, -config.height / 2 + config.thickness * 0.55, 80));
  }

  if (config.footStyle === 'saucer') {
    parts.push(
      yCylinder(config.thickness * 1.4, Math.max(config.topRadius * 1.28, config.bottomRadius * 1.52), [0, -config.height / 2 - config.thickness * 1.1, 0], 96),
      ring(Math.max(config.topRadius * 0.86, config.bottomRadius), config.thickness * 0.42, -config.height / 2 - config.thickness * 0.35, 96)
    );
  }

  if (config.pattern === 'banded') {
    [0.22, 0.46, 0.7].forEach((t) => {
      parts.push(ring(Math.max(2, radiusAt(config, t) + 0.3), Math.max(0.7, config.thickness * 0.2), -config.height / 2 + config.height * t, 96));
    });
  }

  if (config.pattern === 'vertical_ridges') {
    for (let index = 0; index < 18; index += 1) {
      const theta = (index / 18) * TAU;
      const r = Math.max(config.topRadius, config.bottomRadius) + 0.25;
      const ridge = yCylinder(config.height * 0.72, Math.max(0.5, config.thickness * 0.16), [Math.cos(theta) * r, -config.height * 0.05, Math.sin(theta) * r], 8);
      parts.push(ridge);
    }
  }

  if (config.pattern === 'speckled') {
    for (let index = 0; index < 34; index += 1) {
      const t = 0.14 + ((index * 37) % 70) / 100;
      const theta = -0.58 + ((index * 53) % 116) / 100;
      const r = radiusAt(config, t) + 0.9;
      parts.push(transforms.translate(
        [Math.sin(theta) * r, -config.height / 2 + config.height * t, Math.cos(theta) * r],
        transforms.scale([1, 0.35, 1], primitives.sphere({ radius: 0.9 + ((index * 11) % 16) / 10, segments: 12 }))
      ));
    }
  }

  return parts;
};

export const createCadModel = (config: CupConfig): CadGeometry[] => {
  const parts: CadGeometry[] = [
    makeCupShell(config),
    ...makeSurfaceDetails(config),
    ...makeLid(config),
    ...makeHandle(config),
  ];

  return [booleans.union(parts)];
};

export const downloadCadStl = (config: CupConfig, filename = 'ceramix_openjscad_model') => {
  const cadModel = createCadModel(config);
  const rawData = serialize({ binary: true }, cadModel);
  downloadBlob(new Blob(rawData, { type: 'model/stl' }), `${filename}.stl`);
};

export const getCadKernelSummary = () => ({
  kernel: 'OpenJSCAD / @jscad/modeling',
  export: 'Binary STL from constructive solid geometry',
  source: 'reference/OpenJSCAD.org',
});
