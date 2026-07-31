import React, { forwardRef, useMemo } from 'react';
import * as THREE from 'three';
import { CupConfig } from '../types';

interface MaterialProps {
  materialType: string;
  props: Record<string, unknown>;
}

const BaseMaterial = ({ materialType, props }: MaterialProps) => {
  if (materialType === 'glass') {
    return <meshPhysicalMaterial {...props} />;
  }
  return <meshStandardMaterial {...props} />;
};

const CylinderBetween = ({
  start,
  end,
  radius,
  color,
}: {
  start: [number, number, number];
  end: [number, number, number];
  radius: number;
  color: string;
}) => {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const direction = b.clone().sub(a);
    const center = a.clone().add(b).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    return {
      position: center,
      quaternion: quat,
      length: direction.length(),
    };
  }, [start, end]);

  return (
    <mesh position={position} quaternion={quaternion} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, length, 10]} />
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.05} />
    </mesh>
  );
};

interface CupModelProps {
  config: CupConfig;
}

export const CupModel = forwardRef<THREE.Group, CupModelProps>(({ config }, ref) => {
  const {
    height,
    topRadius,
    bottomRadius,
    thickness,
    material,
    color,
    accentColor,
    pattern,
    motif,
    hasHandle,
    bodyStyle,
    rimStyle,
    footStyle,
    handleStyle,
    hasLid,
    lidStyle,
    hasCatEars,
    earStyle,
    hasStraw,
    knobStyle,
  } = config;

  const radiusAt = (t: number) => {
    const linear = bottomRadius + (topRadius - bottomRadius) * t;
    switch (bodyStyle) {
      case 'straight':
        return bottomRadius + (topRadius - bottomRadius) * t * 0.35;
      case 'rounded':
        return linear + Math.sin(Math.PI * t) * Math.min(13, topRadius * 0.22);
      case 'hourglass':
        return linear - Math.sin(Math.PI * t) * Math.min(12, topRadius * 0.24);
      case 'bowl':
        return bottomRadius * 0.64 + (topRadius - bottomRadius * 0.64) * Math.pow(t, 0.55);
      case 'vase':
        return linear + Math.sin(Math.PI * t) * 16 - Math.sin(Math.PI * t * 2) * 8;
      case 'tapered':
      default:
        return linear;
    }
  };

  const points = useMemo(() => {
    const sampleCount = 18;
    const outer: THREE.Vector2[] = [];
    const inner: THREE.Vector2[] = [];

    for (let index = 0; index <= sampleCount; index += 1) {
      const t = index / sampleCount;
      outer.push(new THREE.Vector2(Math.max(4, radiusAt(t)), height * t));
    }

    for (let index = sampleCount; index >= 0; index -= 1) {
      const t = index / sampleCount;
      const y = Math.max(thickness, height * t);
      inner.push(new THREE.Vector2(Math.max(0.1, radiusAt(t) - thickness), y));
    }

    return [
      new THREE.Vector2(0, 0),
      ...outer,
      ...inner,
      new THREE.Vector2(0, thickness),
    ];
  }, [height, topRadius, bottomRadius, thickness, bodyStyle]);

  const handleShape = useMemo(() => {
    if (!hasHandle) return null;

    const topY = height * 0.18;
    const bottomY = -height * 0.24;
    const sideX = Math.max(topRadius, bottomRadius) - thickness * 0.35;
    const depth = Math.max(26, topRadius * (handleStyle === 'tail' ? 1.08 : 0.72));
    const tubeRadius = Math.max(2.6, thickness * (handleStyle === 'tail' ? 0.95 : 1.05));

    const curve = handleStyle === 'tail'
      ? new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideX, bottomY, 0),
          new THREE.Vector3(sideX + depth * 0.5, bottomY - height * 0.08, 6),
          new THREE.Vector3(sideX + depth * 1.05, bottomY + height * 0.16, 4),
          new THREE.Vector3(sideX + depth * 0.76, topY + height * 0.2, -4),
          new THREE.Vector3(sideX + depth * 1.12, topY + height * 0.35, 0),
        ])
      : handleStyle === 'heart'
        ? new THREE.CatmullRomCurve3([
            new THREE.Vector3(sideX, topY, 0),
            new THREE.Vector3(sideX + depth * 0.34, topY + height * 0.12, 0),
            new THREE.Vector3(sideX + depth * 0.78, topY + height * 0.03, 0),
            new THREE.Vector3(sideX + depth * 0.62, bottomY + height * 0.08, 0),
            new THREE.Vector3(sideX + depth * 0.34, bottomY - height * 0.1, 0),
            new THREE.Vector3(sideX + depth * 0.08, bottomY + height * 0.07, 0),
            new THREE.Vector3(sideX, bottomY, 0),
          ])
        : handleStyle === 'ribbon'
          ? new THREE.CatmullRomCurve3([
              new THREE.Vector3(sideX, topY, 0),
              new THREE.Vector3(sideX + depth * 0.42, topY + height * 0.04, 7),
              new THREE.Vector3(sideX + depth * 0.92, bottomY + height * 0.05, -7),
              new THREE.Vector3(sideX + depth * 0.42, bottomY - height * 0.04, 5),
              new THREE.Vector3(sideX, bottomY, 0),
            ])
          : new THREE.CubicBezierCurve3(
              new THREE.Vector3(sideX, topY, 0),
              new THREE.Vector3(sideX + depth, topY, 0),
              new THREE.Vector3(sideX + depth, bottomY, 0),
              new THREE.Vector3(sideX, bottomY, 0)
            );

    return {
      geometry: new THREE.TubeGeometry(curve, 44, tubeRadius, 16, false),
      isTail: handleStyle === 'tail',
      isHeart: handleStyle === 'heart',
      isRibbon: handleStyle === 'ribbon',
      padRadius: tubeRadius * 1.35,
      topPad: [sideX, topY, 0] as [number, number, number],
      bottomPad: [sideX, bottomY, 0] as [number, number, number],
      tailTip: [sideX + depth * 1.12, topY + height * 0.35, 0] as [number, number, number],
    };
  }, [hasHandle, handleStyle, height, topRadius, bottomRadius, thickness]);

  const lidMetrics = useMemo(() => {
    const lidHeight = Math.max(6, thickness * 1.9);
    const earHeight = Math.max(16, topRadius * 0.42);
    const earRadius = Math.max(7, topRadius * 0.17);

    return {
      lidHeight,
      y: height / 2 + lidHeight / 2,
      radius: Math.max(4, topRadius - thickness * 0.35),
      domeY: height / 2 + lidHeight * 0.3,
      earHeight,
      earRadius,
      earY: height / 2 + lidHeight + earHeight / 2 - 1,
      earX: topRadius * 0.42,
      earZ: -topRadius * 0.1,
      strawHeight: Math.max(34, height * 0.34),
      strawRadius: Math.max(1.8, thickness * 0.48),
      strawX: topRadius * 0.34,
      strawZ: topRadius * 0.18,
    };
  }, [height, topRadius, thickness]);

  const materialProps = useMemo(() => {
    const base = { side: THREE.DoubleSide, color };
    switch (material) {
      case 'metal':
        return { ...base, metalness: 0.92, roughness: 0.22 };
      case 'glass':
        return { ...base, transmission: 0.72, opacity: 0.68, metalness: 0, roughness: 0.04, ior: 1.46, transparent: true };
      case 'matte_plastic':
        return { ...base, metalness: 0, roughness: 0.78 };
      case 'ceramic':
      default:
        return { ...base, metalness: 0.03, roughness: 0.34 };
    }
  }, [material, color]);

  const accentMaterial = useMemo(() => ({ color: accentColor, metalness: 0.05, roughness: 0.44 }), [accentColor]);

  const speckles = useMemo(() => {
    const items: Array<[number, number, number, number]> = [];
    for (let index = 0; index < 34; index += 1) {
      const t = 0.14 + ((index * 37) % 70) / 100;
      const theta = -0.58 + ((index * 53) % 116) / 100;
      const r = radiusAt(t) + 0.7;
      items.push([
        Math.sin(theta) * r,
        -height / 2 + height * t,
        Math.cos(theta) * r,
        0.9 + ((index * 11) % 16) / 10,
      ]);
    }
    return items;
  }, [height, topRadius, bottomRadius, bodyStyle]);

  const frontZ = Math.max(topRadius, bottomRadius) + 1.1;

  return (
    <group ref={ref}>
      <mesh position={[0, -height / 2, 0]} castShadow receiveShadow>
        <latheGeometry args={[points, 88]} />
        <BaseMaterial materialType={material} props={materialProps} />
      </mesh>

      {rimStyle !== 'plain' && (
        <mesh position={[0, height / 2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[Math.max(1, topRadius - thickness * 0.35), rimStyle === 'flared' ? thickness * 0.82 : thickness * 0.58, 18, 112]} />
          <BaseMaterial materialType={material} props={materialProps} />
        </mesh>
      )}

      {footStyle === 'raised' && (
        <mesh position={[0, -height / 2 + thickness * 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[Math.max(1, bottomRadius * 0.72), thickness * 0.58, 14, 80]} />
          <BaseMaterial materialType={material} props={materialProps} />
        </mesh>
      )}

      {footStyle === 'saucer' && (
        <group position={[0, -height / 2 - thickness * 1.1, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[Math.max(topRadius * 1.22, bottomRadius * 1.45), Math.max(topRadius * 1.3, bottomRadius * 1.55), thickness * 1.4, 96]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
          <mesh position={[0, thickness * 0.75, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[Math.max(topRadius * 0.86, bottomRadius), thickness * 0.42, 12, 96]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
        </group>
      )}

      {pattern === 'banded' && [0.22, 0.46, 0.7].map((t) => (
        <mesh key={t} position={[0, -height / 2 + height * t, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[Math.max(2, radiusAt(t) + 0.3), Math.max(0.7, thickness * 0.2), 8, 96]} />
          <meshStandardMaterial {...accentMaterial} />
        </mesh>
      ))}

      {pattern === 'vertical_ridges' && Array.from({ length: 18 }, (_, index) => {
        const theta = (index / 18) * Math.PI * 2;
        const r = Math.max(topRadius, bottomRadius) + 0.25;
        return (
          <mesh key={theta} position={[Math.sin(theta) * r, -height * 0.05, Math.cos(theta) * r]} castShadow receiveShadow>
            <cylinderGeometry args={[Math.max(0.5, thickness * 0.16), Math.max(0.5, thickness * 0.16), height * 0.72, 8]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
        );
      })}

      {pattern === 'speckled' && speckles.map(([x, y, z, size], index) => (
        <mesh key={`${x}-${index}`} position={[x, y, z]} scale={[1, 0.35, 1]} castShadow receiveShadow>
          <sphereGeometry args={[size, 10, 6]} />
          <meshStandardMaterial {...accentMaterial} />
        </mesh>
      ))}

      {hasLid && (
        <group>
          {lidStyle === 'domed' ? (
            <mesh position={[0, lidMetrics.domeY, 0]} scale={[1, 0.3, 1]} castShadow receiveShadow>
              <sphereGeometry args={[lidMetrics.radius, 56, 18]} />
              <BaseMaterial materialType={material} props={materialProps} />
            </mesh>
          ) : (
            <mesh position={[0, lidMetrics.y, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[lidMetrics.radius, lidMetrics.radius * 0.96, lidMetrics.lidHeight, 88]} />
              <BaseMaterial materialType={material} props={materialProps} />
            </mesh>
          )}
          <mesh position={[0, height / 2 + lidMetrics.lidHeight, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[lidMetrics.radius * 0.92, thickness * 0.42, 12, 88]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
          {knobStyle === 'round' && (
            <mesh position={[0, height / 2 + lidMetrics.lidHeight + thickness * 1.25, 0]} castShadow receiveShadow>
              <sphereGeometry args={[Math.max(4, thickness * 1.3), 20, 14]} />
              <meshStandardMaterial {...accentMaterial} />
            </mesh>
          )}
          {knobStyle === 'gem' && (
            <mesh position={[0, height / 2 + lidMetrics.lidHeight + thickness * 1.55, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
              <octahedronGeometry args={[Math.max(5, thickness * 1.8), 0]} />
              <meshStandardMaterial color={accentColor} metalness={0.2} roughness={0.18} />
            </mesh>
          )}
          {hasStraw && (
            <group position={[lidMetrics.strawX, height / 2 + lidMetrics.lidHeight + lidMetrics.strawHeight / 2, lidMetrics.strawZ]}>
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[lidMetrics.strawRadius, lidMetrics.strawRadius, lidMetrics.strawHeight, 16]} />
                <meshStandardMaterial {...accentMaterial} />
              </mesh>
              <mesh position={[lidMetrics.strawHeight * 0.12, lidMetrics.strawHeight * 0.45, 0]} rotation={[0, 0, Math.PI / 2.8]} castShadow receiveShadow>
                <cylinderGeometry args={[lidMetrics.strawRadius, lidMetrics.strawRadius, lidMetrics.strawHeight * 0.26, 16]} />
                <meshStandardMaterial {...accentMaterial} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {(hasCatEars || earStyle === 'cat') && (
        <group>
          <mesh position={[-lidMetrics.earX, lidMetrics.earY, lidMetrics.earZ]} rotation={[0, 0, -0.18]} castShadow receiveShadow>
            <coneGeometry args={[lidMetrics.earRadius, lidMetrics.earHeight, 3]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
          <mesh position={[lidMetrics.earX, lidMetrics.earY, lidMetrics.earZ]} rotation={[0, 0, 0.18]} castShadow receiveShadow>
            <coneGeometry args={[lidMetrics.earRadius, lidMetrics.earHeight, 3]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
        </group>
      )}

      {earStyle === 'rabbit' && (
        <group>
          <mesh position={[-lidMetrics.earX * 0.7, lidMetrics.earY + lidMetrics.earHeight * 0.3, lidMetrics.earZ]} rotation={[0, 0, -0.22]} scale={[0.55, 1.85, 0.34]} castShadow receiveShadow>
            <sphereGeometry args={[lidMetrics.earRadius, 22, 16]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
          <mesh position={[lidMetrics.earX * 0.7, lidMetrics.earY + lidMetrics.earHeight * 0.3, lidMetrics.earZ]} rotation={[0, 0, 0.22]} scale={[0.55, 1.85, 0.34]} castShadow receiveShadow>
            <sphereGeometry args={[lidMetrics.earRadius, 22, 16]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
        </group>
      )}

      {earStyle === 'bear' && (
        <group>
          <mesh position={[-lidMetrics.earX, lidMetrics.earY - lidMetrics.earHeight * 0.22, lidMetrics.earZ]} scale={[1.08, 0.92, 0.58]} castShadow receiveShadow>
            <sphereGeometry args={[lidMetrics.earRadius * 1.15, 22, 16]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
          <mesh position={[lidMetrics.earX, lidMetrics.earY - lidMetrics.earHeight * 0.22, lidMetrics.earZ]} scale={[1.08, 0.92, 0.58]} castShadow receiveShadow>
            <sphereGeometry args={[lidMetrics.earRadius * 1.15, 22, 16]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
        </group>
      )}

      {handleShape && (
        <group>
          <mesh geometry={handleShape.geometry} castShadow receiveShadow>
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
          {!handleShape.isTail && (
            <mesh position={handleShape.topPad} scale={[1, 1, 0.45]} castShadow receiveShadow>
              <sphereGeometry args={[handleShape.padRadius, 20, 14]} />
              <BaseMaterial materialType={material} props={materialProps} />
            </mesh>
          )}
          <mesh position={handleShape.bottomPad} scale={[1, 1, 0.45]} castShadow receiveShadow>
            <sphereGeometry args={[handleShape.padRadius, 20, 14]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
          {handleShape.isTail && (
            <mesh position={handleShape.tailTip} scale={[1.35, 1.35, 1.35]} castShadow receiveShadow>
              <sphereGeometry args={[handleShape.padRadius, 20, 14]} />
              <meshStandardMaterial {...accentMaterial} />
            </mesh>
          )}
          {handleShape.isHeart && (
            <mesh position={[handleShape.topPad[0] + topRadius * 0.28, handleShape.topPad[1] + height * 0.04, 0]} scale={[0.9, 0.9, 0.5]} castShadow receiveShadow>
              <sphereGeometry args={[handleShape.padRadius * 0.95, 20, 14]} />
              <meshStandardMaterial {...accentMaterial} />
            </mesh>
          )}
          {handleShape.isRibbon && (
            <mesh position={[handleShape.topPad[0] + topRadius * 0.4, (handleShape.topPad[1] + handleShape.bottomPad[1]) / 2, 0]} rotation={[0, 0, Math.PI / 4]} castShadow receiveShadow>
              <boxGeometry args={[thickness * 2.2, height * 0.24, thickness * 0.7]} />
              <meshStandardMaterial {...accentMaterial} />
            </mesh>
          )}
        </group>
      )}

      {pattern === 'front_motif' && motif === 'cat_face' && (
        <group>
          <mesh position={[-topRadius * 0.23, height * 0.02, frontZ]} scale={[1, 1, 0.25]} castShadow receiveShadow>
            <sphereGeometry args={[Math.max(2, thickness * 0.9), 16, 10]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
          <mesh position={[topRadius * 0.23, height * 0.02, frontZ]} scale={[1, 1, 0.25]} castShadow receiveShadow>
            <sphereGeometry args={[Math.max(2, thickness * 0.9), 16, 10]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
          <mesh position={[0, -height * 0.07, frontZ + 0.2]} rotation={[0, 0, Math.PI / 4]} castShadow receiveShadow>
            <octahedronGeometry args={[Math.max(2.5, thickness * 0.9), 0]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
          {[-1, 1].map((side) => (
            <React.Fragment key={side}>
              <CylinderBetween start={[side * topRadius * 0.08, -height * 0.08, frontZ]} end={[side * topRadius * 0.42, -height * 0.04, frontZ + 1]} radius={0.55} color={accentColor} />
              <CylinderBetween start={[side * topRadius * 0.08, -height * 0.1, frontZ]} end={[side * topRadius * 0.42, -height * 0.13, frontZ + 1]} radius={0.55} color={accentColor} />
            </React.Fragment>
          ))}
        </group>
      )}

      {pattern === 'front_motif' && motif === 'heart' && (
        <group position={[0, -height * 0.03, frontZ]} scale={[1, 1, 0.35]}>
          <mesh position={[-thickness * 1.4, thickness * 1.8, 0]} castShadow receiveShadow>
            <sphereGeometry args={[thickness * 2.2, 18, 12]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
          <mesh position={[thickness * 1.4, thickness * 1.8, 0]} castShadow receiveShadow>
            <sphereGeometry args={[thickness * 2.2, 18, 12]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
          <mesh position={[0, -thickness * 0.3, 0]} rotation={[0, 0, Math.PI / 4]} castShadow receiveShadow>
            <boxGeometry args={[thickness * 4.6, thickness * 4.6, thickness * 0.8]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
        </group>
      )}

      {pattern === 'front_motif' && motif === 'moon' && (
        <group position={[0, height * 0.03, frontZ]} scale={[1, 1, 0.28]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[thickness * 3.4, 24, 16]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
          <mesh position={[thickness * 1.5, thickness * 0.25, 0.4]} castShadow receiveShadow>
            <sphereGeometry args={[thickness * 3.1, 24, 16]} />
            <BaseMaterial materialType={material} props={materialProps} />
          </mesh>
        </group>
      )}

      {pattern === 'front_motif' && motif === 'leaf' && (
        <group position={[0, -height * 0.02, frontZ]}>
          <mesh rotation={[0, 0, -0.7]} scale={[0.75, 1.75, 0.24]} castShadow receiveShadow>
            <sphereGeometry args={[thickness * 2.5, 24, 14]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
          <CylinderBetween start={[-thickness * 1.4, -thickness * 3.2, frontZ]} end={[thickness * 2.4, thickness * 4.2, frontZ + 0.5]} radius={0.5} color={accentColor} />
        </group>
      )}
    </group>
  );
});

CupModel.displayName = 'CupModel';
