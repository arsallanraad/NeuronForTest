import { Vector3 } from '../types';

export const PARTICLE_COUNT = 4000; // Increased count for better density on complex shapes

export const generateSphere = (count: number): number[] => {
  const points: number[] = [];
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);
    const r = 4; // Radius
    points.push(r * Math.sin(phi) * Math.cos(theta));
    points.push(r * Math.sin(phi) * Math.sin(theta));
    points.push(r * Math.cos(phi));
  }
  return points;
};

// Realistic Brain Structure - Composite Volume Approach
export const generateBrain = (count: number): number[] => {
  const points: number[] = [];
  
  // Ratios for composite parts
  const pMain = Math.floor(count * 0.55);      // Superior Cortex (Frontal/Parietal/Occipital)
  const pTemporal = Math.floor(count * 0.20);  // Temporal Lobes
  const pCerebellum = Math.floor(count * 0.15); // Cerebellum
  const pStem = count - pMain - pTemporal - pCerebellum; // Brainstem

  // Noise function for cortical folds (gyri/sulci)
  const applyCorticalFolds = (x: number, y: number, z: number, freq: number, amp: number) => {
    // 3D noise approximation using interfering sine waves
    const n = Math.sin(x * freq) * Math.cos(y * freq) * Math.sin(z * freq) +
              Math.cos(x * freq * 1.5) * Math.sin(y * freq * 1.5) * 0.5;
    // We subtract noise from 1 to create "grooves" (sulci) into the volume
    return 1.0 - Math.abs(n) * amp;
  };

  // 1. Superior Cortex (Main Dome)
  for (let i = 0; i < pMain; i++) {
    const isRight = Math.random() > 0.5;
    const side = isRight ? 1 : -1;

    // Half-Ellipsoid Sampling
    let u = Math.random() * Math.PI * 2;
    let v = Math.acos(2 * Math.random() - 1);
    
    // Bias towards surface to make folds visible, but keep some volume
    const vol = Math.pow(Math.random(), 0.3); 
    
    // Base unit sphere coords
    let px = vol * Math.sin(v) * Math.cos(u);
    let py = vol * Math.sin(v) * Math.sin(u);
    let pz = vol * Math.cos(v);

    // Enforce Hemisphere (Right side base)
    px = Math.abs(px);

    // Apply Folds
    const fold = applyCorticalFolds(px * 2, py * 2, pz * 2, 2.5, 0.25);
    px *= fold; py *= fold; pz *= fold;

    // Shape: Elongated, slightly flattened bottom
    px *= 2.6; // Width
    py *= 3.0; // Height
    pz *= 4.2; // Length

    // Flatten medial wall (x=0)
    if (px < 0.5) px *= 0.8;

    // Flatten bottom of superior cortex (where it meets temporal/internal)
    if (py < 0) py *= 0.5;

    // Position: Lifted up
    const yOffset = 1.0;
    // Gap between hemispheres
    const xGap = 0.15;

    points.push((px + xGap) * side, py + yOffset, pz);
  }

  // 2. Temporal Lobes (Side/Bottom protrusions)
  for (let i = 0; i < pTemporal; i++) {
    const isRight = Math.random() > 0.5;
    const side = isRight ? 1 : -1;

    // Ellipsoid
    let u = Math.random() * Math.PI * 2;
    let v = Math.acos(2 * Math.random() - 1);
    const vol = Math.pow(Math.random(), 0.3); 

    let px = Math.abs(vol * Math.sin(v) * Math.cos(u));
    let py = vol * Math.sin(v) * Math.sin(u);
    let pz = vol * Math.cos(v);

    // Apply Folds
    const fold = applyCorticalFolds(px * 2.5, py * 2.5, pz * 2.5, 2.5, 0.2);
    px *= fold; py *= fold; pz *= fold;

    // Shape: Sausage-like
    px *= 1.6; 
    py *= 1.4; 
    pz *= 2.8;

    // Rotate: Temporal lobes tilt down and outwards roughly
    // Rotation around Z axis (Tilt down-out)
    const tilt = 0.5; // radians
    const nx = px * Math.cos(tilt) - py * Math.sin(tilt);
    const ny = px * Math.sin(tilt) + py * Math.cos(tilt);

    // Position: Side, Down, Forward
    const xOffset = 1.8;
    const yOffset = -0.8;
    const zOffset = 0.5;

    points.push((nx + xOffset) * side, ny + yOffset, pz + zOffset);
  }

  // 3. Cerebellum (Hindbrain - Striated texture)
  for (let i = 0; i < pCerebellum; i++) {
    const isRight = Math.random() > 0.5;
    const side = isRight ? 1 : -1;

    let u = Math.random() * Math.PI * 2;
    let v = Math.acos(2 * Math.random() - 1);
    const vol = Math.pow(Math.random(), 0.4); 

    let px = Math.abs(vol * Math.sin(v) * Math.cos(u));
    let py = vol * Math.sin(v) * Math.sin(u);
    let pz = vol * Math.cos(v);

    // Cerebellum has fine parallel grooves (folia), not blobs
    const striation = Math.abs(Math.sin(py * 12));
    const depth = 0.1 * striation;
    px *= (1 - depth);
    pz *= (1 - depth);

    // Shape: Wide, flat bun
    px *= 2.2;
    py *= 1.3;
    pz *= 1.6;

    // Position: Tucked under back
    const xOffset = 0.2;
    const yOffset = -1.8;
    const zOffset = -2.8;

    points.push((px + xOffset) * side, py + yOffset, pz + zOffset);
  }

  // 4. Brainstem
  for (let i = 0; i < pStem; i++) {
     const theta = Math.random() * Math.PI * 2;
     const h = Math.random() * 3.5; // Height
     
     // Tapered cylinder
     const r = 0.9 * (1 - h/5) + (Math.random() * 0.1);
     
     const x = r * Math.cos(theta);
     const z = r * Math.sin(theta);
     const y = -h;

     // Position: Center, angled slightly back
     const yOffset = -1.5;
     const zOffset = -1.2;
     
     // Slight curve backward
     const zCurve = -(h * 0.2);

     points.push(x, y + yOffset, z + zOffset + zCurve);
  }

  return points;
};

// Soma + Axon + Dendrites
export const generateNeuron = (count: number): number[] => {
  const points: number[] = [];
  
  // Soma (Cell Body) - 25% of particles
  const somaCount = Math.floor(count * 0.25);
  for (let i = 0; i < somaCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);
    
    // Irregular blob for soma
    const noise = 1 + 0.3 * Math.sin(5 * theta) * Math.cos(5 * phi);
    const r = 1.2 * Math.random() * noise;
    
    points.push(r * Math.sin(phi) * Math.cos(theta));
    points.push(r * Math.sin(phi) * Math.sin(theta));
    points.push(r * Math.cos(phi));
  }

  // Axon (Long tail) - 45% of particles
  const axonCount = Math.floor(count * 0.45);
  for (let i = 0; i < axonCount; i++) {
    const t = Math.random(); // 0 to 1 along axon
    const length = 14;
    
    // Axon curve
    const y = -t * length; 
    const spread = 0.4;
    const x = Math.sin(t * 3) * spread + (Math.random() - 0.5) * 0.2;
    const z = Math.cos(t * 2) * spread + (Math.random() - 0.5) * 0.2;
    
    // Synaptic terminals at the end
    if (t > 0.9) {
        points.push(x + (Math.random()-0.5)*2, y + (Math.random()-0.5)*2, z + (Math.random()-0.5)*2);
    } else {
        points.push(x, y, z);
    }
  }

  // Dendrites (Branches) - 30% of particles
  const dendriteCount = count - somaCount - axonCount;
  const branches = 16;
  for (let i = 0; i < dendriteCount; i++) {
    const branchIdx = Math.floor(Math.random() * branches);
    const t = Math.random(); 
    const branchLen = 3.5 + Math.random() * 2;
    
    // Distribute branches upwards
    const theta = (branchIdx / branches) * Math.PI * 2 + (Math.random() * 0.5);
    const phi = Math.random() * Math.PI * 0.6; // Top hemisphere mostly
    
    // Branch shape
    const r = 1.0 + t * branchLen;
    const wobble = Math.sin(t * 12) * 0.2; // Crooked branches

    const bx = r * Math.sin(phi) * Math.cos(theta) + wobble;
    const by = r * Math.sin(phi) * Math.sin(theta) + wobble;
    const bz = r * Math.cos(phi) + wobble;

    points.push(bx, by, bz);
  }
  
  return points;
};

// Double Helix
export const generateDNA = (count: number): number[] => {
  const points: number[] = [];
  const height = 16;
  const radius = 2.2;
  const turns = 2.5;
  
  for (let i = 0; i < count; i++) {
    const isRung = Math.random() > 0.65; // 35% particles for rungs
    const t = (Math.random() - 0.5) * height; // Y position
    const angle = (t / height) * turns * Math.PI * 2;
    
    if (isRung) {
      // Base pairs (horizontal connections)
      const tRung = Math.random(); 
      const x1 = radius * Math.cos(angle);
      const z1 = radius * Math.sin(angle);
      const x2 = radius * Math.cos(angle + Math.PI);
      const z2 = radius * Math.sin(angle + Math.PI);
      
      points.push(x1 + (x2 - x1) * tRung);
      points.push(t);
      points.push(z1 + (z2 - z1) * tRung);
    } else {
      // Sugar-phosphate backbone
      const strand = Math.random() > 0.5 ? 0 : Math.PI;
      const thickness = 0.3;
      // Scatter slightly to make the strand look like a molecule cloud
      const localR = (Math.random() - 0.5) * thickness;
      const localH = (Math.random() - 0.5) * thickness;
      
      points.push((radius + localR) * Math.cos(angle + strand));
      points.push(t + localH);
      points.push((radius + localR) * Math.sin(angle + strand));
    }
  }
  return points;
};

// Abstract Spiral/Helix
export const generateHelix = (count: number): number[] => {
  const points: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = Math.random() * 25; 
    const r = t * 0.25; 
    const angle = t * 1.5; 
    
    points.push(r * Math.cos(angle));
    points.push((t - 12.5) * 0.8);
    points.push(r * Math.sin(angle));
  }
  return points;
};