"use client";

import React from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import { AvatarAppearance, AvatarState } from "@/types/vyapaar";
import { HumanAvatar } from "@/components/avatar/HumanAvatar";
import { ReadyPlayerMeAvatar } from "@/components/avatar/ReadyPlayerMeAvatar";

interface AvatarSceneProps {
  state: AvatarState;
  speechEnergy: number;
  appearance: AvatarAppearance;
  isDark: boolean;
}

export function AvatarScene({
  state,
  speechEnergy,
  appearance,
  isDark,
}: AvatarSceneProps) {
  const customGlb = appearance.glbUrl.trim();
  const activeGlbUrl =
    customGlb.length > 0
      ? customGlb
      : appearance.gender === "female"
      ? "/models/female-human.glb"
      : "/models/male-human.glb";

  const builtInAvatar = (
    <HumanAvatar
      state={state}
      speechEnergy={speechEnergy}
      appearance={appearance}
    />
  );

  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.28, 1.15], fov: 32 }}
        gl={{ antialias: true, alpha: true }}
      >
        {/* Studio 3-point lighting */}
        <ambientLight intensity={isDark ? 0.65 : 0.85} />
        <directionalLight
          position={[2.2, 3.0, 2.5]}
          intensity={1.7}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          color="#fff7ed"
        />
        <directionalLight
          position={[-2.2, 1.8, 1.5]}
          intensity={0.85}
          color="#bae6fd"
        />
        <spotLight
          position={[0, 2.6, -2.2]}
          intensity={1.4}
          angle={0.5}
          penumbra={0.8}
          color="#38bdf8"
        />

        <Environment resolution={256}>
          <group rotation={[-Math.PI / 3, 0, 1]}>
            <Lightformer
              form="circle"
              intensity={2.5}
              position={[0, 5, -9]}
              scale={10}
              color="#fff7ed"
            />
            <Lightformer
              form="ring"
              intensity={1.5}
              position={[-5, 2, -1]}
              scale={6}
              color="#bae6fd"
            />
            <Lightformer
              form="rect"
              intensity={1.2}
              position={[6, 1, 2]}
              scale={[8, 4, 1]}
              color="#e0f2fe"
            />
          </group>
        </Environment>

        <ReadyPlayerMeAvatar
          url={activeGlbUrl}
          state={state}
          speechEnergy={speechEnergy}
          fallback={builtInAvatar}
        />

        <ContactShadows
          position={[0, -0.78, 0]}
          opacity={0.42}
          scale={3}
          blur={2.4}
          far={2}
        />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          target={[0, 0.26, 0]}
          minPolarAngle={Math.PI / 2.4}
          maxPolarAngle={Math.PI / 1.85}
          minAzimuthAngle={-Math.PI / 5}
          maxAzimuthAngle={Math.PI / 5}
        />
      </Canvas>
    </div>
  );
}
