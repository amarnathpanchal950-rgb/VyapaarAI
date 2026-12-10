"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AvatarAppearance, AvatarState } from "@/types/vyapaar";

interface HumanAvatarProps {
  state: AvatarState;
  speechEnergy: number; // 0..1 amplitude while speaking
  appearance: AvatarAppearance;
}

function createSculptedHeadGeometry(isFemale: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.165, 48, 48);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    if (isFemale) {
      v.x *= 0.86;
      v.y *= 1.12;
      v.z *= 0.95;
      if (v.y < 0) {
        const lowerFactor = Math.min(1, Math.abs(v.y) / 0.17);
        v.x *= 1 - lowerFactor * 0.34;
      }
    } else {
      // Friendly stylized 3D character proportions (rounded cheeks, soft chin)
      v.x *= 1.02;
      v.y *= 0.98;
      v.z *= 0.96;
      if (v.y < -0.02) {
        const lowerFactor = Math.min(1, Math.abs(v.y) / 0.16);
        v.x *= 1 - lowerFactor * 0.18;
      }
      if (v.y < 0.01 && v.y > -0.08 && v.z > 0.04) {
        v.x *= 1.04; // soft rosy cheeks
        v.z += 0.008;
      }
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createTorsoGeometry(isFemale: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.24, 40, 32);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.y *= isFemale ? 1.42 : 1.24;
    v.z *= 0.72;
    v.x *= isFemale ? 0.94 : 0.92;

    if (v.y > 0.1) {
      const topT = Math.min(1, (v.y - 0.1) / 0.22);
      v.y -= Math.pow(Math.abs(v.x) / 0.25, 1.6) * 0.055 * topT;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

export function HumanAvatar({
  state,
  speechEnergy,
  appearance,
}: HumanAvatarProps) {
  const isFemale = appearance.gender === "female";

  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const neckRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const lowerLipRef = useRef<THREE.Mesh>(null);
  const upperLipRef = useRef<THREE.Mesh>(null);
  const mouthInteriorRef = useRef<THREE.Mesh>(null);
  const leftEyelidRef = useRef<THREE.Mesh>(null);
  const rightEyelidRef = useRef<THREE.Mesh>(null);
  const leftBrowRef = useRef<THREE.Mesh>(null);
  const rightBrowRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);

  const blinkTimer = useRef(0);
  const nextBlinkAt = useRef(2.8);
  const mouthOpenSmooth = useRef(0);

  const headGeo = useMemo(() => createSculptedHeadGeometry(isFemale), [isFemale]);
  const torsoGeo = useMemo(() => createTorsoGeometry(isFemale), [isFemale]);

  const materials = useMemo(() => {
    const skin = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(appearance.skinTone),
      roughness: 0.45,
      metalness: 0.01,
      clearcoat: 0.06,
      clearcoatRoughness: 0.7,
    });

    const rosyNose = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e07d73"),
      roughness: 0.42,
      clearcoat: 0.1,
    });

    const rosyCheek = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e88c7d"),
      roughness: 0.65,
      transparent: true,
      opacity: 0.28,
    });

    const suit = new THREE.MeshStandardMaterial({
      color: new THREE.Color(appearance.suitColor),
      roughness: 0.76,
      metalness: 0.04,
    });

    const backpackStrap = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#5ea4cf"),
      roughness: 0.6,
      metalness: 0.05,
    });

    const shorts = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#7b756d"),
      roughness: 0.8,
    });

    const shoe = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#6e442b"),
      roughness: 0.6,
    });

    const shirt = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isFemale ? "#fdf2f8" : "#d8d8dc"),
      roughness: 0.55,
      metalness: 0.04,
    });

    const hair = new THREE.MeshStandardMaterial({
      color: new THREE.Color(appearance.hairColor),
      roughness: 0.62,
      metalness: 0.05,
    });

    const lip = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isFemale ? "#b4535a" : "#b86b5e"),
      roughness: 0.4,
      metalness: 0.02,
    });

    const sclera = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffffff"),
      roughness: 0.15,
    });

    const iris = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#4a2810"),
      roughness: 0.2,
    });

    const pupil = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#070709"),
      roughness: 0.08,
    });

    const eyeHighlight = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffffff"),
    });

    const mouthInterior = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#421418"),
      roughness: 0.9,
    });

    const pearl = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#fef9c3"),
      roughness: 0.18,
      metalness: 0.35,
      clearcoat: 0.8,
    });

    return {
      skin,
      rosyNose,
      rosyCheek,
      suit,
      backpackStrap,
      shorts,
      shoe,
      shirt,
      hair,
      lip,
      sclera,
      iris,
      pupil,
      eyeHighlight,
      mouthInterior,
      pearl,
    };
  }, [
    appearance.skinTone,
    appearance.suitColor,
    appearance.hairColor,
    isFemale,
  ]);

  useFrame((clockState, delta) => {
    const t = clockState.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(t * 1.6) * 0.007;
    }

    // Blinking
    blinkTimer.current += dt;
    let blinkScale = 0.05;
    if (blinkTimer.current >= nextBlinkAt.current) {
      const blinkProgress = (blinkTimer.current - nextBlinkAt.current) / 0.16;
      if (blinkProgress < 1) {
        blinkScale = Math.sin(blinkProgress * Math.PI) * 0.95 + 0.05;
      } else {
        blinkTimer.current = 0;
        nextBlinkAt.current = 2.2 + Math.random() * 2.8;
      }
    }
    if (leftEyelidRef.current && rightEyelidRef.current) {
      leftEyelidRef.current.scale.y = THREE.MathUtils.lerp(
        leftEyelidRef.current.scale.y,
        blinkScale,
        0.45
      );
      rightEyelidRef.current.scale.y = THREE.MathUtils.lerp(
        rightEyelidRef.current.scale.y,
        blinkScale,
        0.45
      );
    }

    // Head posture
    let targetHeadX = Math.sin(t * 0.7) * 0.025;
    let targetHeadY = Math.sin(t * 0.45) * 0.04;
    let targetHeadZ = 0;

    if (state === "listening") {
      targetHeadX = 0.05;
      targetHeadY = Math.sin(t * 0.6) * 0.02;
      targetHeadZ = 0.07;
    } else if (state === "thinking") {
      targetHeadX = -0.08;
      targetHeadY = 0.13 + Math.sin(t * 0.8) * 0.03;
      targetHeadZ = -0.05;
    } else if (state === "speaking" || state === "explaining") {
      targetHeadX = Math.sin(t * 2.4) * 0.035;
      targetHeadY = Math.sin(t * 1.2) * 0.055;
      targetHeadZ = Math.sin(t * 0.9) * 0.03;
    } else if (state === "greeting" || state === "happy") {
      targetHeadX = Math.sin(t * 2.2) * 0.04 - 0.02;
      targetHeadY = Math.sin(t * 1.0) * 0.05;
      targetHeadZ = 0.03;
    } else if (state === "warning") {
      targetHeadX = 0.04;
      targetHeadY = Math.sin(t * 1.5) * 0.025;
    }

    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetHeadX,
        dt * 5
      );
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetHeadY,
        dt * 5
      );
      headRef.current.rotation.z = THREE.MathUtils.lerp(
        headRef.current.rotation.z,
        targetHeadZ,
        dt * 5
      );
    }

    // Eye gaze
    let eyeX = 0;
    let eyeY = 0;
    if (state === "thinking") {
      eyeX = 0.12;
      eyeY = 0.08;
    } else if (state === "idle") {
      eyeX = Math.sin(t * 0.5) * 0.03;
    }
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.rotation.y = THREE.MathUtils.lerp(
        leftEyeRef.current.rotation.y,
        eyeX,
        dt * 6
      );
      rightEyeRef.current.rotation.y = THREE.MathUtils.lerp(
        rightEyeRef.current.rotation.y,
        eyeX,
        dt * 6
      );
      leftEyeRef.current.rotation.x = THREE.MathUtils.lerp(
        leftEyeRef.current.rotation.x,
        -eyeY,
        dt * 6
      );
      rightEyeRef.current.rotation.x = THREE.MathUtils.lerp(
        rightEyeRef.current.rotation.x,
        -eyeY,
        dt * 6
      );
    }

    // Eyebrows
    let browOffset = 0;
    let browTilt = 0;
    if (state === "happy" || state === "greeting") {
      browOffset = 0.012;
      browTilt = 0.06;
    } else if (state === "thinking") {
      browOffset = 0.006;
      browTilt = -0.08;
    } else if (state === "warning") {
      browOffset = -0.01;
      browTilt = -0.14;
    } else if (state === "listening") {
      browOffset = 0.008;
    }

    const baseBrowY = isFemale ? 0.066 : 0.072;
    if (leftBrowRef.current && rightBrowRef.current) {
      leftBrowRef.current.position.y = THREE.MathUtils.lerp(
        leftBrowRef.current.position.y,
        baseBrowY + browOffset,
        dt * 7
      );
      rightBrowRef.current.position.y = THREE.MathUtils.lerp(
        rightBrowRef.current.position.y,
        baseBrowY + browOffset,
        dt * 7
      );
      leftBrowRef.current.rotation.z = THREE.MathUtils.lerp(
        leftBrowRef.current.rotation.z,
        browTilt,
        dt * 7
      );
      rightBrowRef.current.rotation.z = THREE.MathUtils.lerp(
        rightBrowRef.current.rotation.z,
        -browTilt,
        dt * 7
      );
    }

    // Lip synchronization
    const isSpeakingState =
      state === "speaking" ||
      state === "explaining" ||
      state === "greeting" ||
      state === "warning" ||
      state === "happy";

    const targetOpen =
      isSpeakingState && speechEnergy > 0.02
        ? Math.min(1, speechEnergy * 0.95)
        : 0;

    mouthOpenSmooth.current = THREE.MathUtils.lerp(
      mouthOpenSmooth.current,
      targetOpen,
      dt * 18
    );

    if (lowerLipRef.current) {
      lowerLipRef.current.position.y = -0.082 - mouthOpenSmooth.current * 0.016;
    }
    if (upperLipRef.current) {
      upperLipRef.current.position.y = -0.072 + mouthOpenSmooth.current * 0.004;
    }
    if (mouthInteriorRef.current) {
      mouthInteriorRef.current.visible = mouthOpenSmooth.current > 0.06;
      mouthInteriorRef.current.scale.y = Math.max(0.2, mouthOpenSmooth.current * 1.4);
    }

    // Arm & Hand Gestures
    let rShoulderX = 0.06;
    let rShoulderZ = -0.14;
    let rElbowX = -0.18;
    let lShoulderX = 0.06;
    let lShoulderZ = 0.14;
    let lElbowX = -0.18;

    if (state === "greeting") {
      rShoulderX = -0.55;
      rShoulderZ = -0.45 + Math.sin(t * 5) * 0.12;
      rElbowX = -1.15;
    } else if (state === "explaining" || state === "speaking") {
      rShoulderX = -0.24 + Math.sin(t * 2.1) * 0.08;
      rShoulderZ = -0.18 + Math.cos(t * 1.7) * 0.05;
      rElbowX = -0.75 + Math.sin(t * 2.5) * 0.12;

      lShoulderX = -0.18 + Math.cos(t * 1.8) * 0.06;
      lShoulderZ = 0.16;
      lElbowX = -0.68 + Math.cos(t * 2.2) * 0.1;
    } else if (state === "happy") {
      rShoulderX = -0.35;
      rShoulderZ = -0.26;
      rElbowX = -0.92;
      lShoulderX = -0.28;
      lShoulderZ = 0.24;
      lElbowX = -0.85;
    } else if (state === "thinking") {
      rShoulderX = -0.32;
      rShoulderZ = -0.05;
      rElbowX = -1.25;
    } else if (state === "listening") {
      rShoulderX = -0.1;
      rElbowX = -0.42;
      lShoulderX = -0.1;
      lElbowX = -0.42;
    }

    if (rightArmRef.current && rightForearmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.x,
        rShoulderX,
        dt * 4.5
      );
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.z,
        rShoulderZ,
        dt * 4.5
      );
      rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightForearmRef.current.rotation.x,
        rElbowX,
        dt * 4.5
      );
    }

    if (leftArmRef.current && leftForearmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
        leftArmRef.current.rotation.x,
        lShoulderX,
        dt * 4.5
      );
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
        leftArmRef.current.rotation.z,
        lShoulderZ,
        dt * 4.5
      );
      leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(
        leftForearmRef.current.rotation.x,
        lElbowX,
        dt * 4.5
      );
    }
  });

  const armOffset = isFemale ? 0.24 : 0.22;

  return (
    <group ref={rootRef} position={[0, -0.42, 0]}>
      <group ref={torsoRef}>
        {/* Torso */}
        <mesh position={[0, 0.26, 0]} geometry={torsoGeo} castShadow receiveShadow material={materials.suit} />

        {isFemale ? (
          <>
            <mesh position={[0, 0.42, 0.13]} rotation={[0.14, 0, 0]} material={materials.shirt}>
              <boxGeometry args={[0.11, 0.26, 0.06]} />
            </mesh>
            <mesh position={[0, 0.48, 0.165]} material={materials.pearl}>
              <sphereGeometry args={[0.014, 16, 16]} />
            </mesh>
          </>
        ) : (
          /* Burnt-Orange Hoodie, Drawstrings, Kangaroo Pocket & Sky-Blue Backpack Straps */
          <>
            {/* Hoodie Collar */}
            <mesh position={[0, 0.51, 0.01]} rotation={[Math.PI / 2 + 0.18, 0, 0]} material={materials.suit}>
              <torusGeometry args={[0.11, 0.032, 14, 28]} />
            </mesh>
            {/* Kangaroo Pocket */}
            <mesh position={[0, 0.14, 0.14]} scale={[1.2, 0.75, 0.5]} material={materials.suit}>
              <boxGeometry args={[0.18, 0.13, 0.06]} />
            </mesh>
            {/* Hoodie Drawstrings */}
            <mesh position={[-0.022, 0.41, 0.175]} rotation={[0, 0, 0.05]} material={materials.shirt}>
              <capsuleGeometry args={[0.008, 0.11, 6, 10]} />
            </mesh>
            <mesh position={[0.022, 0.41, 0.175]} rotation={[0, 0, -0.05]} material={materials.shirt}>
              <capsuleGeometry args={[0.008, 0.11, 6, 10]} />
            </mesh>
            {/* Sky-Blue Backpack Straps */}
            <mesh position={[-0.14, 0.34, 0.06]} rotation={[0.1, 0.15, 0.12]} material={materials.backpackStrap}>
              <capsuleGeometry args={[0.032, 0.34, 8, 14]} />
            </mesh>
            <mesh position={[0.14, 0.34, 0.06]} rotation={[0.1, -0.15, -0.12]} material={materials.backpackStrap}>
              <capsuleGeometry args={[0.032, 0.34, 8, 14]} />
            </mesh>

            {/* Khaki-Grey Cargo Shorts + Legs + Brown Shoes */}
            <mesh position={[0, 0.02, 0]} material={materials.shorts}>
              <cylinderGeometry args={[0.185, 0.19, 0.14, 24]} />
            </mesh>
            {/* Left Leg */}
            <mesh position={[-0.095, -0.12, 0]} material={materials.shorts}>
              <cylinderGeometry args={[0.075, 0.07, 0.18, 18]} />
            </mesh>
            <mesh position={[-0.095, -0.26, 0]} material={materials.skin}>
              <cylinderGeometry args={[0.045, 0.04, 0.16, 16]} />
            </mesh>
            <mesh position={[-0.095, -0.36, 0.035]} scale={[0.9, 0.6, 1.45]} material={materials.shoe}>
              <sphereGeometry args={[0.065, 16, 16]} />
            </mesh>
            {/* Right Leg */}
            <mesh position={[0.095, -0.12, 0]} material={materials.shorts}>
              <cylinderGeometry args={[0.075, 0.07, 0.18, 18]} />
            </mesh>
            <mesh position={[0.095, -0.26, 0]} material={materials.skin}>
              <cylinderGeometry args={[0.045, 0.04, 0.16, 16]} />
            </mesh>
            <mesh position={[0.095, -0.36, 0.035]} scale={[0.9, 0.6, 1.45]} material={materials.shoe}>
              <sphereGeometry args={[0.065, 16, 16]} />
            </mesh>
          </>
        )}

        {/* Left Arm (Short sleeve + bare forearm for Male, full blazer sleeve for Female) */}
        <group ref={leftArmRef} position={[-armOffset, 0.45, 0]}>
          <mesh position={[0, -0.09, 0]} castShadow material={materials.suit}>
            <capsuleGeometry args={[isFemale ? 0.048 : 0.052, 0.12, 12, 18]} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.18, 0]}>
            <mesh
              position={[0, -0.1, 0]}
              castShadow
              material={isFemale ? materials.suit : materials.skin}
            >
              <capsuleGeometry args={[isFemale ? 0.042 : 0.036, 0.16, 12, 18]} />
            </mesh>
            <mesh position={[0, -0.22, 0.01]} scale={[0.85, 1.05, 0.65]} material={materials.skin}>
              <sphereGeometry args={[0.038, 16, 16]} />
            </mesh>
          </group>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[armOffset, 0.45, 0]}>
          <mesh position={[0, -0.09, 0]} castShadow material={materials.suit}>
            <capsuleGeometry args={[isFemale ? 0.048 : 0.052, 0.12, 12, 18]} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.18, 0]}>
            <mesh
              position={[0, -0.1, 0]}
              castShadow
              material={isFemale ? materials.suit : materials.skin}
            >
              <capsuleGeometry args={[isFemale ? 0.042 : 0.036, 0.16, 12, 18]} />
            </mesh>
            <mesh position={[0, -0.22, 0.01]} scale={[0.85, 1.05, 0.65]} material={materials.skin}>
              <sphereGeometry args={[0.038, 16, 16]} />
            </mesh>
          </group>
        </group>

        {/* Neck */}
        <group ref={neckRef} position={[0, 0.55, 0.01]}>
          <mesh position={[0, 0.05, 0]} castShadow material={materials.skin}>
            <cylinderGeometry
              args={[isFemale ? 0.052 : 0.046, isFemale ? 0.062 : 0.054, 0.12, 24]}
            />
          </mesh>

          {/* Sculpted Head */}
          <group ref={headRef} position={[0, 0.21, 0.015]}>
            <mesh geometry={headGeo} castShadow material={materials.skin} />

            {/* Nose */}
            {isFemale ? (
              <>
                <mesh position={[0, 0.002, 0.135]} rotation={[-0.22, 0, 0]} material={materials.skin}>
                  <capsuleGeometry args={[0.01, 0.042, 8, 12]} />
                </mesh>
                <mesh position={[0, -0.025, 0.144]} scale={[1.05, 0.8, 0.85]} material={materials.skin}>
                  <sphereGeometry args={[0.013, 14, 14]} />
                </mesh>
              </>
            ) : (
              /* Friendly Rosy Button Nose */
              <mesh position={[0, -0.012, 0.158]} scale={[1.25, 0.9, 0.9]} material={materials.rosyNose}>
                <sphereGeometry args={[0.022, 18, 18]} />
              </mesh>
            )}

            {/* Subtle Rosy Cheeks for Male */}
            {!isFemale && (
              <>
                <mesh position={[-0.088, -0.032, 0.122]} scale={[1.1, 0.75, 0.4]} material={materials.rosyCheek}>
                  <sphereGeometry args={[0.034, 14, 14]} />
                </mesh>
                <mesh position={[0.088, -0.032, 0.122]} scale={[1.1, 0.75, 0.4]} material={materials.rosyCheek}>
                  <sphereGeometry args={[0.034, 14, 14]} />
                </mesh>
              </>
            )}

            {/* Ears */}
            <mesh position={[-0.165, -0.005, -0.01]} scale={[0.45, 0.9, 0.55]} material={materials.skin}>
              <sphereGeometry args={[0.036, 16, 16]} />
            </mesh>
            <mesh position={[0.165, -0.005, -0.01]} scale={[0.45, 0.9, 0.55]} material={materials.skin}>
              <sphereGeometry args={[0.036, 16, 16]} />
            </mesh>
            {isFemale && (
              <>
                <mesh position={[-0.168, -0.028, 0.002]} material={materials.pearl}>
                  <sphereGeometry args={[0.009, 12, 12]} />
                </mesh>
                <mesh position={[0.168, -0.028, 0.002]} material={materials.pearl}>
                  <sphereGeometry args={[0.009, 12, 12]} />
                </mesh>
              </>
            )}

            {/* Hair Crown */}
            <mesh
              position={[0, 0.068, -0.012]}
              scale={[1.03, 0.92, 1.02]}
              castShadow
              material={materials.hair}
            >
              <sphereGeometry args={[0.158, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            </mesh>

            {isFemale ? (
              <>
                <mesh
                  position={[-0.12, -0.035, -0.015]}
                  rotation={[0.05, 0, 0.12]}
                  scale={[0.48, 1.45, 0.72]}
                  castShadow
                  material={materials.hair}
                >
                  <capsuleGeometry args={[0.072, 0.16, 12, 18]} />
                </mesh>
                <mesh
                  position={[0.12, -0.035, -0.015]}
                  rotation={[0.05, 0, -0.12]}
                  scale={[0.48, 1.45, 0.72]}
                  castShadow
                  material={materials.hair}
                >
                  <capsuleGeometry args={[0.072, 0.16, 12, 18]} />
                </mesh>
                <mesh
                  position={[0, -0.045, -0.092]}
                  scale={[1.05, 1.4, 0.65]}
                  castShadow
                  material={materials.hair}
                >
                  <capsuleGeometry args={[0.115, 0.18, 12, 20]} />
                </mesh>
              </>
            ) : (
              /* Swept-Up Chestnut Brown Hair Swirl & Side Locks */
              <>
                {[
                  { pos: [-0.02, 0.175, 0.03], rot: [-0.25, 0.1, -0.25], scale: [1.1, 1.35, 1.1] },
                  { pos: [0.045, 0.155, 0.035], rot: [-0.2, 0, -0.45], scale: [0.9, 1.15, 0.95] },
                  { pos: [-0.085, 0.145, 0.02], rot: [-0.15, 0, 0.35], scale: [0.85, 1.1, 0.9] },
                  { pos: [-0.135, 0.085, 0.0], rot: [0.1, 0, 0.65], scale: [0.75, 0.95, 0.85] },
                  { pos: [0.135, 0.085, 0.0], rot: [0.1, 0, -0.65], scale: [0.75, 0.95, 0.85] },
                  { pos: [-0.055, 0.11, 0.12], rot: [0.65, -0.2, 0.3], scale: [0.7, 0.9, 0.6] },
                  { pos: [0.05, 0.115, 0.12], rot: [0.75, 0.2, -0.35], scale: [0.75, 0.85, 0.6] },
                ].map((lock, idx) => (
                  <mesh
                    key={idx}
                    position={lock.pos as [number, number, number]}
                    rotation={lock.rot as [number, number, number]}
                    scale={lock.scale as [number, number, number]}
                    castShadow
                    material={materials.hair}
                  >
                    <capsuleGeometry args={[0.048, 0.085, 10, 16]} />
                  </mesh>
                ))}
              </>
            )}

            {/* Big Expressive Eyes with Glossy Catchlight */}
            <group ref={leftEyeRef} position={[-0.054, 0.028, 0.13]}>
              <mesh scale={[1.15, 1.05, 0.8]} material={materials.sclera}>
                <sphereGeometry args={[isFemale ? 0.021 : 0.028, 22, 22]} />
              </mesh>
              <mesh position={[0, 0, isFemale ? 0.013 : 0.017]} material={materials.iris}>
                <sphereGeometry args={[isFemale ? 0.011 : 0.016, 18, 18]} />
              </mesh>
              <mesh position={[0, 0, isFemale ? 0.018 : 0.025]} material={materials.pupil}>
                <sphereGeometry args={[isFemale ? 0.0055 : 0.009, 14, 14]} />
              </mesh>
              <mesh position={[0.006, 0.006, isFemale ? 0.021 : 0.029]} material={materials.eyeHighlight}>
                <sphereGeometry args={[0.0035, 10, 10]} />
              </mesh>
            </group>

            <group ref={rightEyeRef} position={[0.054, 0.028, 0.13]}>
              <mesh scale={[1.15, 1.05, 0.8]} material={materials.sclera}>
                <sphereGeometry args={[isFemale ? 0.021 : 0.028, 22, 22]} />
              </mesh>
              <mesh position={[0, 0, isFemale ? 0.013 : 0.017]} material={materials.iris}>
                <sphereGeometry args={[isFemale ? 0.011 : 0.016, 18, 18]} />
              </mesh>
              <mesh position={[0, 0, isFemale ? 0.018 : 0.025]} material={materials.pupil}>
                <sphereGeometry args={[isFemale ? 0.0055 : 0.009, 14, 14]} />
              </mesh>
              <mesh position={[0.006, 0.006, isFemale ? 0.021 : 0.029]} material={materials.eyeHighlight}>
                <sphereGeometry args={[0.0035, 10, 10]} />
              </mesh>
            </group>

            {/* Eyelids */}
            <mesh
              ref={leftEyelidRef}
              position={[-0.054, 0.048, 0.142]}
              scale={[1, 0.05, 1]}
              material={materials.skin}
            >
              <boxGeometry args={[0.056, 0.042, 0.026]} />
            </mesh>
            <mesh
              ref={rightEyelidRef}
              position={[0.054, 0.048, 0.142]}
              scale={[1, 0.05, 1]}
              material={materials.skin}
            >
              <boxGeometry args={[0.056, 0.042, 0.026]} />
            </mesh>

            {/* Eyebrows */}
            <mesh ref={leftBrowRef} position={[-0.054, 0.072, 0.142]} material={materials.hair}>
              <boxGeometry args={[0.046, isFemale ? 0.008 : 0.012, 0.016]} />
            </mesh>
            <mesh ref={rightBrowRef} position={[0.054, 0.072, 0.142]} material={materials.hair}>
              <boxGeometry args={[0.046, isFemale ? 0.008 : 0.012, 0.016]} />
            </mesh>

            {/* Mouth Interior (hidden when closed) */}
            <mesh
              ref={mouthInteriorRef}
              position={[0, -0.077, 0.126]}
              visible={false}
              material={materials.mouthInterior}
            >
              <boxGeometry args={[0.042, 0.018, 0.016]} />
            </mesh>

            {/* Friendly Smile Lips */}
            <mesh
              ref={upperLipRef}
              position={[0, -0.072, 0.142]}
              rotation={[0, 0, Math.PI / 2]}
              scale={[0.42, 1.15, 0.55]}
              material={materials.lip}
            >
              <capsuleGeometry args={[0.008, 0.038, 8, 12]} />
            </mesh>
            <mesh
              ref={lowerLipRef}
              position={[0, -0.082, 0.14]}
              rotation={[0, 0, Math.PI / 2]}
              scale={[0.42, 1.05, 0.55]}
              material={materials.lip}
            >
              <capsuleGeometry args={[0.008, 0.032, 8, 12]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
