import React, { useMemo, useRef, useEffect } from 'react';
import { Canvas, useFrame, ThreeElements } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { ParticleConfig, ShapeType, HandState } from '../types';
import { 
    generateSphere, 
    generateBrain, 
    generateNeuron, 
    generateDNA, 
    generateHelix,
    PARTICLE_COUNT 
} from '../services/mathShapes';

// Augment the JSX namespace to include Three.js elements
declare global {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}

interface ParticlesProps {
  config: ParticleConfig;
  handState: React.MutableRefObject<HandState>;
}

const Particles: React.FC<ParticlesProps> = ({ config, handState }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  
  // Store target positions for morphing
  const targetPositionsRef = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));
  const explosionStrengthRef = useRef(0);
  
  // Initial positions (sphere)
  const initialPositions = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT * 3);
    const sphere = generateSphere(PARTICLE_COUNT);
    // Fill array safely if count differs
    for(let i=0; i<arr.length; i++) arr[i] = sphere[i] || 0;
    return arr;
  }, []);

  // Update target positions when shape changes
  useEffect(() => {
    const updateShape = () => {
        let newPoints: number[] = [];
        
        switch (config.shape) {
            case ShapeType.SPHERE: newPoints = generateSphere(PARTICLE_COUNT); break;
            case ShapeType.BRAIN: newPoints = generateBrain(PARTICLE_COUNT); break;
            case ShapeType.NEURON: newPoints = generateNeuron(PARTICLE_COUNT); break;
            case ShapeType.DNA: newPoints = generateDNA(PARTICLE_COUNT); break;
            case ShapeType.HELIX: newPoints = generateHelix(PARTICLE_COUNT); break;
            case ShapeType.CUSTOM:
                if (config.customPoints && config.customPoints.length > 0) {
                    newPoints = config.customPoints;
                } else {
                    // Fallback if points missing
                    newPoints = generateSphere(PARTICLE_COUNT);
                }
                break;
        }

        if (newPoints.length > 0) {
            const arr = targetPositionsRef.current;
            // Ensure we don't overflow or underflow the buffer
            const len = Math.min(newPoints.length, PARTICLE_COUNT * 3);
            for (let i = 0; i < len; i++) {
                arr[i] = newPoints[i];
            }
            // Loop fill if generated points are fewer than particles
            for (let i = len; i < PARTICLE_COUNT * 3; i++) {
                arr[i] = newPoints[i % len];
            }
        }
    };
    updateShape();
  }, [config.shape, config.customPoints]);

  useFrame((state) => {
    if (!geometryRef.current || !pointsRef.current) return;

    const { x, y, isFist, detected } = handState.current;
    const positions = geometryRef.current.attributes.position.array as Float32Array;
    const targets = targetPositionsRef.current;

    // --- Control Logic ---
    
    // 1. Zoom (Up/Down) -> Maps to Camera Z
    // y = 0 (Hand Up) -> Zoom In (Close, Z=5)
    // y = 1 (Hand Down) -> Zoom Out (Far, Z=30)
    // Idle state: Z wanders slightly around 15
    const targetZ = detected ? 5 + (y * 25) : 15 + Math.sin(state.clock.elapsedTime * 0.3) * 3;
    state.camera.position.z += (targetZ - state.camera.position.z) * 0.08; // Increased camera speed

    // 2. Rotation (Left/Right) -> Maps to Points Rotation Y
    // x = 0 (Left) -> Rotate Left
    // x = 1 (Right) -> Rotate Right
    if (detected) {
        // Map [0, 1] to [-2, 2] radians approx
        const targetRotY = (x - 0.5) * 4.0; 
        pointsRef.current.rotation.y += (targetRotY - pointsRef.current.rotation.y) * 0.08;
    } else {
        pointsRef.current.rotation.y += 0.003; // Auto rotate when idle
    }

    // 3. Explosion (Fist)
    const targetExplosion = isFist && detected ? 5.0 : 0.0;
    explosionStrengthRef.current += (targetExplosion - explosionStrengthRef.current) * 0.15; // Faster explosion response
    const expStrength = explosionStrengthRef.current;

    // Morphing Speed: Higher alpha = faster/snappier transition
    // 0.1 gives a good balance of seeing the movement without it feeling sluggish
    const alpha = 0.12; 

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        
        // Target coordinates
        const tx = targets[i3];
        const ty = targets[i3 + 1];
        const tz = targets[i3 + 2];

        // Apply Explosion Displacement
        const dist = Math.sqrt(tx*tx + ty*ty + tz*tz) || 0.01;
        const dirX = tx / dist;
        const dirY = ty / dist;
        const dirZ = tz / dist;

        const targetX = tx + (dirX * expStrength * 3.5); // Increased explosion spread
        const targetY = ty + (dirY * expStrength * 3.5);
        const targetZ = tz + (dirZ * expStrength * 3.5);

        // Interpolate current position towards target
        positions[i3] += (targetX - positions[i3]) * alpha;
        positions[i3 + 1] += (targetY - positions[i3 + 1]) * alpha;
        positions[i3 + 2] += (targetZ - positions[i3 + 2]) * alpha;
        
        // Add subtle neural pulse/noise when idle
        if (!detected && expStrength < 0.1) {
            const time = state.clock.elapsedTime;
            // A more jittery, energetic noise for neurons
            positions[i3] += Math.sin(time * 2 + i) * 0.008;
            positions[i3 + 1] += Math.cos(time * 1.5 + i * 0.5) * 0.008;
        }
    }

    geometryRef.current.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute
          attach="attributes-position"
          count={PARTICLE_COUNT}
          array={initialPositions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        attach="material"
        color={config.color}
        size={0.12} // Slightly smaller for higher density feel
        sizeAttenuation={true}
        transparent={true}
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};

interface ExperienceProps {
    config: ParticleConfig;
    handState: React.MutableRefObject<HandState>;
}

const Experience: React.FC<ExperienceProps> = ({ config, handState }) => {
  return (
    <Canvas camera={{ position: [0, 0, 15], fov: 60 }}>
      <color attach="background" args={['#000000']} />
      <fog attach="fog" args={['#000000', 10, 40]} />
      <ambientLight intensity={0.5} />
      <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />
      <Particles config={config} handState={handState} />
      <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
    </Canvas>
  );
};

export default Experience;