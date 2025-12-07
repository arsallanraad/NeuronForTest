import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandState } from '../types';

interface HandTrackerProps {
  onHandUpdate: (state: HandState) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onHandUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);

  useEffect(() => {
    const init = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      
      landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
      setLoaded(true);
    };
    init();

    return () => {
      if (requestRef.current !== null) cancelAnimationFrame(requestRef.current);
      if (landmarkerRef.current) landmarkerRef.current.close();
    };
  }, []);

  const enableCam = async () => {
    if (!landmarkerRef.current || !videoRef.current) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      videoRef.current.addEventListener('loadeddata', predictWebcam);
    } catch (err) {
      console.error("Camera error:", err);
    }
  };

  useEffect(() => {
    if (loaded) enableCam();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const predictWebcam = () => {
    if (!landmarkerRef.current || !videoRef.current) return;
    
    // Only process if video has valid dimensions
    if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
        const startTimeMs = performance.now();
        const results = landmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);
        
        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0];
          const wrist = landmarks[0];
          
          // Use Middle Finger MCP (Index 9) as a stable center point for the hand
          const center = landmarks[9];
          
          // Coordinate Mapping:
          // MediaPipe: x=0 (left), x=1 (right).
          // Video element is mirrored with CSS (scale-x-100).
          // If user moves hand to their RIGHT, camera sees it go LEFT (x -> 0).
          // We want the interaction to follow the physical movement/mirror.
          // So if user goes RIGHT, we want x -> 1.
          // Therefore: x = 1 - center.x
          const x = 1 - center.x; 
          const y = center.y; // 0 is top, 1 is bottom

          // Fist Detection: Check if finger tips are closer to wrist than their knuckles (MCP)
          const isFingerCurled = (tipIdx: number, mcpIdx: number) => {
            const tip = landmarks[tipIdx];
            const mcp = landmarks[mcpIdx];
            const distTip = (tip.x - wrist.x)**2 + (tip.y - wrist.y)**2;
            const distMcp = (mcp.x - wrist.x)**2 + (mcp.y - wrist.y)**2;
            return distTip < distMcp;
          };

          // Check Index (8), Middle (12), Ring (16), Pinky (20) vs their MCPs (5, 9, 13, 17)
          const curledCount = [
            isFingerCurled(8, 5),
            isFingerCurled(12, 9),
            isFingerCurled(16, 13),
            isFingerCurled(20, 17)
          ].filter(Boolean).length;

          // If 3 or more fingers are curled, consider it a fist
          const isFist = curledCount >= 3;
          
          onHandUpdate({ x, y, isFist, detected: true });
        } else {
          onHandUpdate({ x: 0.5, y: 0.5, isFist: false, detected: false });
        }
    }
    
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="fixed bottom-4 left-4 z-50 w-32 h-24 rounded-lg overflow-hidden border border-white/20 bg-black/50 backdrop-blur-sm shadow-xl opacity-80 hover:opacity-100 transition-opacity">
        <video 
            ref={videoRef} 
            autoPlay 
            playsInline
            muted
            className="w-full h-full object-cover transform -scale-x-100" // Mirror effect
        />
        {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-white/70">
                Loading AI...
            </div>
        )}
        {loaded && <div className="absolute bottom-1 right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse" />}
    </div>
  );
};

export default HandTracker;