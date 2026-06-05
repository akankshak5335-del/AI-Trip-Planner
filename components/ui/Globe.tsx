"use client"

import { useRef, useState, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

// Free Earth textures from Solar System Scope
const TEXTURES = {
  earth: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/SolarsystemscopeTexture_8kEarthDaymap.jpg/2048px-SolarsystemscopeTexture_8kEarthDaymap.jpg',
  clouds: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/SolarsystemscopeTexture_8kEarthClouds.jpg/2048px-SolarsystemscopeTexture_8kEarthClouds.jpg',
  bump: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/SolarsystemscopeTexture_8kEarthNormalMap.tif/lossy-page1-2048px-SolarsystemscopeTexture_8kEarthNormalMap.tif.jpg',
}

export function Globe() {
  const earthRef = useRef<THREE.Mesh>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [textures, setTextures] = useState<{
    earth?: THREE.Texture
    clouds?: THREE.Texture
    bump?: THREE.Texture
  }>({})
  const { gl } = useThree()

  // Load textures
  useEffect(() => {
    const loader = new THREE.TextureLoader()

    const loadTex = (url: string) =>
      new Promise<THREE.Texture>((resolve) => {
        loader.load(url, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          resolve(tex)
        })
      })

    Promise.all([
      loadTex(TEXTURES.earth),
      loadTex(TEXTURES.clouds),
      loadTex(TEXTURES.bump),
    ]).then(([earth, clouds, bump]) => {
      setTextures({ earth, clouds, bump })
    })
  }, [])

  useFrame(() => {
    if (earthRef.current && !isHovered) {
      earthRef.current.rotation.y += 0.002
    }
    if (cloudsRef.current && !isHovered) {
      cloudsRef.current.rotation.y += 0.0025
    }
  })

  return (
    <>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        rotateSpeed={0.5}
        autoRotate={false}
      />

      {/* Earth */}
      <mesh
        ref={earthRef}
        onPointerEnter={() => {
          setIsHovered(true)
          gl.domElement.style.cursor = 'grab'
        }}
        onPointerLeave={() => {
          setIsHovered(false)
          gl.domElement.style.cursor = 'auto'
        }}
      >
        <sphereGeometry args={[1.5, 64, 64]} />
        <meshStandardMaterial
          map={textures.earth}
          bumpMap={textures.bump}
          bumpScale={0.03}
          metalness={0.0}
          roughness={0.8}
        />
      </mesh>

      {/* Clouds layer */}
      <mesh ref={cloudsRef} scale={1.015}>
        <sphereGeometry args={[1.5, 64, 64]} />
        <meshStandardMaterial
          map={textures.clouds}
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </mesh>

      {/* Atmosphere glow */}
      <mesh scale={1.15}>
        <sphereGeometry args={[1.5, 64, 64]} />
        <shaderMaterial
          transparent
          side={THREE.BackSide}
          uniforms={{
            glowColor: { value: new THREE.Color(0x4a90d9) },
          }}
          vertexShader={`
            varying vec3 vNormal;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec3 vNormal;
            uniform vec3 glowColor;
            void main() {
              float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
              gl_FragColor = vec4(glowColor, intensity * 0.6);
            }
          `}
        />
      </mesh>
    </>
  )
}
