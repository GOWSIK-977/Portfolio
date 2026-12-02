import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/* ----------------------------------------------------------------
   Ambient particle field — fills the whole journey, density and
   color drift gently based on scroll progress (0 -> 1).
---------------------------------------------------------------- */
function ParticleField({ progress }) {
  const ref = useRef();
  const count = 900;

  const { positions, seeds, basePositions } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 6 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 18;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r - 6; // biased behind origin, spans the scroll depth
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;
      seeds[i] = Math.random() * Math.PI * 2;
    }
    return { positions, seeds, basePositions };
  }, [count]);

  const colorA = useMemo(() => new THREE.Color('#6366f1'), []);
  const colorB = useMemo(() => new THREE.Color('#ec4899'), []);
  const colorC = useMemo(() => new THREE.Color('#06b6d4'), []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = t * 0.015 + progress.current * 1.2;
    const mat = ref.current.material;
    const mix = (Math.sin(t * 0.08) + 1) / 2;
    const target = progress.current < 0.5
      ? colorA.clone().lerp(colorC, mix)
      : colorB.clone().lerp(colorC, mix);
    mat.color.lerp(target, 0.02);

    // gentle per-particle bob so the field feels alive, not static
    const posAttr = ref.current.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      posAttr.array[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.4 + seeds[i]) * 0.6;
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.045} color="#8b8af0" transparent opacity={0.75} sizeAttenuation depthWrite={false} />
    </points>
  );
}

/* ----------------------------------------------------------------
   Centerpiece — a wireframe icosahedron that lives at world origin
   for the Home/About chapters, then "deconstructs" into an orbit
   ring of skill nodes for the Skills chapter, then fades out.
---------------------------------------------------------------- */
const SKILLS = ['JS', 'React', 'Node', 'Mongo', 'Java', 'Py', 'Git', 'AWS'];

function SkillNode({ angle, radius, speed, index }) {
  const ref = useRef();
  const matRef = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const a = angle + t * speed;
    const wobble = Math.sin(t * 0.6 + index) * 0.3;
    ref.current.position.set(Math.cos(a) * radius, wobble, Math.sin(a) * radius);
    const pulse = 0.9 + Math.sin(t * 1.4 + index * 1.7) * 0.5;
    if (matRef.current) matRef.current.emissiveIntensity = Math.max(0.5, pulse);
    const s = 1 + Math.sin(t * 1.4 + index * 1.7) * 0.12;
    ref.current.scale.setScalar(s);
  });
  return (
    <mesh ref={ref}>
      <octahedronGeometry args={[0.32, 0]} />
      <meshStandardMaterial ref={matRef} color="#ec4899" emissive="#ec4899" emissiveIntensity={0.9} roughness={0.3} metalness={0.6} />
    </mesh>
  );
}

function Centerpiece({ progress }) {
  const group = useRef();
  const coreRef = useRef();

  useFrame((state, delta) => {
    if (!group.current) return;
    const p = progress.current;
    group.current.rotation.y += delta * 0.25;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.15;

    // Visibility envelope: present through home/about/skills (0 - 0.55), fades after
    const fadeOut = THREE.MathUtils.clamp(1 - (p - 0.5) / 0.15, 0, 1);
    group.current.scale.setScalar(THREE.MathUtils.lerp(0.001, 1.3, THREE.MathUtils.smoothstep(p, 0, 0.08)) * fadeOut);

    if (coreRef.current) {
      // shrink the core as we move into the skills chapter to make room for orbiters
      const coreScale = THREE.MathUtils.lerp(1, 0.55, THREE.MathUtils.smoothstep(p, 0.18, 0.32));
      coreRef.current.scale.setScalar(coreScale);
    }
  });

  return (
    <group ref={group} position={[0, 0, 0]}>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial color="#6366f1" wireframe emissive="#6366f1" emissiveIntensity={1.1} />
      </mesh>
      <group>
        {SKILLS.map((s, i) => (
          <SkillNode
            key={s}
            index={i}
            angle={(i / SKILLS.length) * Math.PI * 2}
            radius={2.4}
            speed={0.15 + (i % 3) * 0.05}
          />
        ))}
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------
   Rig — moves & tilts the camera through a fixed path keyed to
   scroll progress (0 -> 1 across the whole page).
---------------------------------------------------------------- */
function CameraRig({ progress }) {
  const { camera } = useThree();
  const target = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(() => {
    const p = progress.current;
    // Keyframed path: z pulls back as we descend through chapters,
    // slight horizontal drift for a "passing by" feeling on projects/timeline.
    const z = THREE.MathUtils.lerp(6.2, 11, p);
    const x = Math.sin(p * Math.PI * 2) * 0.8;
    const y = THREE.MathUtils.lerp(0, 0.6, Math.min(p * 1.4, 1)) - Math.sin(p * Math.PI) * 0.4;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, x, 0.08);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, y, 0.08);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, z, 0.08);
    camera.lookAt(target.current);
  });

  return null;
}

/* ----------------------------------------------------------------
   Public component. `progressRef` is a ref (mutable .current number
   0-1) updated from outside via GSAP ScrollTrigger for zero React
   re-renders during scroll.
---------------------------------------------------------------- */
export default function Scene({ progressRef }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 6.2], fov: 55 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1.2} color="#6366f1" />
      <pointLight position={[-5, -3, 2]} intensity={1} color="#ec4899" />
      <ParticleField progress={progressRef} />
      <Centerpiece progress={progressRef} />
      <CameraRig progress={progressRef} />
    </Canvas>
  );
}
