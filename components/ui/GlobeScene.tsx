"use client"

import { Canvas } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { Globe } from './Globe'

export function GlobeScene() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 4]} />

        {/* Sun light - warm directional */}
        <directionalLight
          position={[5, 3, 5]}
          intensity={1.5}
          color="#fff5e6"
        />

        {/* Ambient - deep space blue */}
        <ambientLight intensity={0.15} color="#1a2a4a" />

        {/* Rim light for atmosphere effect */}
        <pointLight position={[-5, 0, -5]} intensity={0.3} color="#4a90d9" />

        <Globe />
      </Canvas>
    </div>
  )
}
