"use client";

import React, { Component, ReactNode, useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { AvatarState } from "@/types/vyapaar";

interface ReadyPlayerMeAvatarProps {
  url: string;
  state: AvatarState;
  speechEnergy: number;
}

function GLBModel({ url, state, speechEnergy }: ReadyPlayerMeAvatarProps) {
  const { scene } = useGLTF(url);

  const groupRef = useRef<THREE.Group>(null);
  const headBone = useRef<THREE.Object3D | null>(null);
  const spineBone = useRef<THREE.Object3D | null>(null);
  const morphMeshes = useRef<THREE.Mesh[]>([]);
  const basePosY = useRef(-1.32);
  const blinkTimer = useRef(0);
  const nextBlink = useRef(2.6);

  useEffect(() => {
    const meshes: THREE.Mesh[] = [];
    let foundHead: THREE.Object3D | null = null;
    let foundSpine: THREE.Object3D | null = null;

    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
          meshes.push(mesh);
        }
      }
      if (!foundHead && /head$/i.test(obj.name)) {
        foundHead = obj;
      } else if (!foundHead && /head/i.test(obj.name) && !/top|end/i.test(obj.name)) {
        foundHead = obj;
      }
      if (!foundSpine && /spine2|chest|upperchest/i.test(obj.name)) {
        foundSpine = obj;
      }
    });

    morphMeshes.current = meshes;
    headBone.current = foundHead;
    spineBone.current = foundSpine;
  }, [scene]);

  useFrame((clockState, delta) => {
    const t = clockState.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (groupRef.current) {
      groupRef.current.position.y = basePosY.current + Math.sin(t * 1.5) * 0.005;
    }

    if (spineBone.current) {
      spineBone.current.rotation.x = Math.sin(t * 1.5) * 0.012;
    }

    if (headBone.current) {
      let targetX = Math.sin(t * 0.7) * 0.025;
      let targetY = Math.sin(t * 0.5) * 0.045;
      let targetZ = 0;

      if (state === "listening") {
        targetX = 0.05;
        targetZ = 0.07;
      } else if (state === "thinking") {
        targetX = -0.09;
        targetY = 0.14;
        targetZ = -0.04;
      } else if (state === "speaking" || state === "explaining") {
        targetX = Math.sin(t * 2.4) * 0.035;
        targetY = Math.sin(t * 1.2) * 0.055;
        targetZ = Math.sin(t * 0.9) * 0.025;
      } else if (state === "greeting" || state === "happy") {
        targetX = Math.sin(t * 2.2) * 0.04 - 0.02;
        targetY = Math.sin(t * 1.0) * 0.05;
        targetZ = 0.03;
      } else if (state === "warning") {
        targetX = 0.04;
        targetY = Math.sin(t * 1.5) * 0.03;
      }

      headBone.current.rotation.x = THREE.MathUtils.lerp(
        headBone.current.rotation.x,
        targetX,
        dt * 5
      );
      headBone.current.rotation.y = THREE.MathUtils.lerp(
        headBone.current.rotation.y,
        targetY,
        dt * 5
      );
      headBone.current.rotation.z = THREE.MathUtils.lerp(
        headBone.current.rotation.z,
        targetZ,
        dt * 5
      );
    }

    blinkTimer.current += dt;
    let blinkVal = 0;
    if (blinkTimer.current >= nextBlink.current) {
      const progress = (blinkTimer.current - nextBlink.current) / 0.15;
      if (progress < 1) {
        blinkVal = Math.sin(progress * Math.PI);
      } else {
        blinkTimer.current = 0;
        nextBlink.current = 2.2 + Math.random() * 2.8;
      }
    }

    const isSpeaking =
      state === "speaking" ||
      state === "explaining" ||
      state === "greeting" ||
      state === "happy" ||
      state === "warning";

    const mouthVal = isSpeaking ? Math.min(1, speechEnergy * 0.95) : 0;
    const smileVal =
      state === "happy" || state === "greeting"
        ? 0.55
        : state === "warning"
        ? 0
        : 0.18;

    for (const mesh of morphMeshes.current) {
      const dict = mesh.morphTargetDictionary;
      const infl = mesh.morphTargetInfluences;
      if (!dict || !infl) continue;

      const setMorph = (name: string, value: number, speed = 16) => {
        const idx = dict[name];
        if (idx !== undefined) {
          const nextVal = THREE.MathUtils.lerp(infl[idx], value, dt * speed);
          infl.splice(idx, 1, nextVal);
        }
      };

      setMorph("mouthOpen", mouthVal);
      setMorph("jawOpen", mouthVal * 0.85);
      setMorph("viseme_aa", mouthVal * 0.75);
      setMorph("eyeBlinkLeft", blinkVal, 24);
      setMorph("eyeBlinkRight", blinkVal, 24);
      setMorph("mouthSmile", smileVal, 6);
      setMorph("mouthSmileLeft", smileVal, 6);
      setMorph("mouthSmileRight", smileVal, 6);
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.32, 0]}>
      <primitive object={scene} />
    </group>
  );
}

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class GLBErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function ReadyPlayerMeAvatar({
  url,
  state,
  speechEnergy,
  fallback,
}: ReadyPlayerMeAvatarProps & { fallback: ReactNode }) {
  return (
    <GLBErrorBoundary key={url} fallback={fallback}>
      <React.Suspense fallback={null}>
        <GLBModel url={url} state={state} speechEnergy={speechEnergy} />
      </React.Suspense>
    </GLBErrorBoundary>
  );
}
