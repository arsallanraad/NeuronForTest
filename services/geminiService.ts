import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.API_KEY || ''; 

const ai = new GoogleGenAI({ apiKey });

// Helper to generate a random point inside an ellipsoid
const getPointInEllipsoid = (
  cx: number, cy: number, cz: number, 
  rx: number, ry: number, rz: number
) => {
  // Random point in unit sphere
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()); // Cubic root for uniform distribution

  const sinPhi = Math.sin(phi);
  const x = r * sinPhi * Math.cos(theta);
  const y = r * sinPhi * Math.sin(theta);
  const z = r * Math.cos(phi);

  // Scale and translate
  return [cx + x * rx, cy + y * ry, cz + z * rz];
};

// Helper to generate a point in a cylinder (good for limbs, stems, handles)
const getPointInCylinder = (
    cx: number, cy: number, cz: number,
    radius: number, height: number,
    rotX: number, rotZ: number
) => {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    const h = (Math.random() - 0.5) * height;

    let px = r * Math.cos(angle);
    let py = h;
    let pz = r * Math.sin(angle);

    // Rotate around X
    if (rotX !== 0) {
        const cos = Math.cos(rotX);
        const sin = Math.sin(rotX);
        const ny = py * cos - pz * sin;
        const nz = py * sin + pz * cos;
        py = ny;
        pz = nz;
    }

    // Rotate around Z
    if (rotZ !== 0) {
        const cos = Math.cos(rotZ);
        const sin = Math.sin(rotZ);
        const nx = px * cos - py * sin;
        const ny = px * sin + py * cos;
        px = nx;
        py = ny;
    }

    return [cx + px, cy + py, cz + pz];
};

export const generateShapeWithGemini = async (prompt: string, totalParticles: number): Promise<number[]> => {
  if (!apiKey) {
    console.error("API Key missing");
    return [];
  }

  const model = "gemini-2.5-flash";
  
  try {
    // We ask for a "Recipe" of primitives instead of raw points.
    // This is significantly faster and token-efficient.
    const response = await ai.models.generateContent({
      model,
      contents: `Decompose the 3D object "${prompt}" into a set of geometric primitives. 
      Use mainly 'ellipsoid' (for organic/round parts) and 'cylinder' (for long/straight parts).
      Keep the count low (max 8 primitives) for a stylized look. 
      Coordinates should range roughly from -8 to 8.
      Return a JSON object with a list of shapes.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shapes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, enum: ["ellipsoid", "cylinder"] },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                  // Dimensions
                  sx: { type: Type.NUMBER, description: "Radius X for ellipsoid, Radius for cylinder" },
                  sy: { type: Type.NUMBER, description: "Radius Y for ellipsoid, Height for cylinder" },
                  sz: { type: Type.NUMBER, description: "Radius Z for ellipsoid, ignored for cylinder" },
                  // Rotation for cylinders (approximate is fine)
                  rx: { type: Type.NUMBER, description: "Rotation X in radians" },
                  rz: { type: Type.NUMBER, description: "Rotation Z in radians" },
                },
                required: ["type", "x", "y", "z", "sx", "sy"]
              }
            }
          }
        }
      }
    });

    const json = JSON.parse(response.text || "{}");
    const shapes = json.shapes || [];

    if (shapes.length === 0) return [];

    const result: number[] = [];
    const particlesPerShape = Math.floor(totalParticles / shapes.length);

    // Client-side generation: Fill the volumes
    for (const shape of shapes) {
        for (let i = 0; i < particlesPerShape; i++) {
            let pt: number[] = [0,0,0];
            
            if (shape.type === 'cylinder') {
                pt = getPointInCylinder(
                    shape.x, shape.y, shape.z,
                    shape.sx, shape.sy,
                    shape.rx || 0, shape.rz || 0
                );
            } else {
                // Ellipsoid
                pt = getPointInEllipsoid(
                    shape.x, shape.y, shape.z,
                    shape.sx, shape.sy, shape.sz || shape.sx
                );
            }
            
            result.push(pt[0], pt[1], pt[2]);
        }
    }

    // Fill remaining if rounding errors
    while (result.length < totalParticles * 3) {
       result.push(0,0,0);
    }

    return result;

  } catch (error) {
    console.error("Gemini generation error:", error);
    return [];
  }
};
