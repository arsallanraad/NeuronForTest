import React, { useState, useRef, useCallback } from 'react';
import Experience from './components/Experience';
import HandTracker from './components/HandTracker';
import { ParticleConfig, ShapeType, HandState } from './types';
import { Palette, Wand2, Sparkles, Loader2, GripVertical, Expand, CircleDot, Brain, Dna, Activity, Zap } from 'lucide-react';
import { generateShapeWithGemini } from './services/geminiService';

const App: React.FC = () => {
  const [config, setConfig] = useState<ParticleConfig>({
    color: '#00ffff',
    shape: ShapeType.BRAIN,
    particleCount: 4000
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');

  // Using a ref for hand state to avoid re-rendering the Canvas on every frame update from the webcam
  const handStateRef = useRef<HandState>({ x: 0.5, y: 0.5, isFist: false, detected: false });

  const handleHandUpdate = useCallback((state: HandState) => {
    handStateRef.current = state;
  }, []);

  const handleShapeChange = (shape: ShapeType) => {
    setConfig(prev => ({ ...prev, shape }));
  };

  const handleCustomGenerate = async () => {
    if (!customPrompt.trim()) return;
    
    setIsGenerating(true);
    
    // Generate points first
    const points = await generateShapeWithGemini(customPrompt, 4000);
    
    if (points.length > 0) {
        setConfig(prev => ({ 
            ...prev, 
            shape: ShapeType.CUSTOM, 
            customPrompt, 
            customPoints: points 
        }));
    }
    
    setIsGenerating(false);
  };

  const getShapeIcon = (shape: ShapeType) => {
    switch (shape) {
        case ShapeType.BRAIN: return <Brain size={14} />;
        case ShapeType.NEURON: return <Zap size={14} />;
        case ShapeType.DNA: return <Dna size={14} />;
        case ShapeType.HELIX: return <Activity size={14} />;
        default: return <CircleDot size={14} />;
    }
  };

  return (
    <div className="w-full h-screen relative bg-black">
      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Experience config={config} handState={handStateRef} />
      </div>

      {/* Hand Tracker (Hidden/Corner) */}
      <HandTracker onHandUpdate={handleHandUpdate} />

      {/* Main UI Panel */}
      <div className="absolute top-4 right-4 z-10 w-80 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 text-white shadow-2xl transition-all hover:bg-black/50">
        <div className="flex items-center gap-2 mb-6">
          <Brain className="text-cyan-400" size={24} />
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500">
            Neuro Morphic
          </h1>
        </div>

        {/* Color Picker */}
        <div className="mb-6">
          <label className="flex items-center gap-2 text-sm text-gray-400 mb-2">
            <Palette size={16} /> Bio-Luminescence
          </label>
          <div className="flex gap-2 items-center">
            <input 
              type="color" 
              value={config.color}
              onChange={(e) => setConfig(prev => ({ ...prev, color: e.target.value }))}
              className="w-10 h-10 rounded cursor-pointer bg-transparent border-none" 
            />
            <span className="text-xs font-mono text-gray-500">{config.color}</span>
          </div>
        </div>

        {/* Shape Selector */}
        <div className="mb-6">
          <label className="flex items-center gap-2 text-sm text-gray-400 mb-3">
            <Dna size={16} /> Structure
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[ShapeType.BRAIN, ShapeType.NEURON, ShapeType.DNA, ShapeType.HELIX, ShapeType.SPHERE].map((s) => (
              <button
                key={s}
                onClick={() => handleShapeChange(s)}
                className={`flex items-center justify-center gap-2 px-3 py-3 text-xs rounded-lg border transition-all duration-300
                  ${config.shape === s 
                    ? 'bg-cyan-500/20 border-cyan-500 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.3)]' 
                    : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:border-white/20'
                  }`}
              >
                {getShapeIcon(s)}
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Gemini Generator */}
        <div className="mb-2">
          <label className="flex items-center gap-2 text-sm text-gray-400 mb-2">
            <Sparkles size={16} /> Generate Concept
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. Synapse, Cortex"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-500 transition-colors"
              onKeyDown={(e) => e.key === 'Enter' && handleCustomGenerate()}
            />
            <button
              onClick={handleCustomGenerate}
              disabled={isGenerating || !customPrompt}
              className="bg-gradient-to-r from-cyan-600 to-blue-600 rounded-lg p-2 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 transition-all cursor-pointer"
            >
              {isGenerating ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} />}
            </button>
          </div>
          <p className="text-[10px] text-gray-500 mt-2">
            Powered by Gemini 2.5 Flash.
          </p>
        </div>
      </div>

      {/* Instructions Overlay */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-center pointer-events-none w-full max-w-2xl px-4">
        <div className="flex flex-wrap justify-center gap-6 opacity-70">
            <div className="flex items-center gap-2 bg-black/50 p-2 rounded-lg border border-white/5 backdrop-blur-sm">
                <GripVertical size={20} className="text-cyan-400" />
                <span className="text-xs uppercase tracking-wider text-white">Up/Down: Zoom</span>
            </div>
            <div className="flex items-center gap-2 bg-black/50 p-2 rounded-lg border border-white/5 backdrop-blur-sm">
                <Expand size={20} className="text-purple-400" />
                <span className="text-xs uppercase tracking-wider text-white">Left/Right: Rotate</span>
            </div>
             <div className="flex items-center gap-2 bg-black/50 p-2 rounded-lg border border-white/5 backdrop-blur-sm">
                <CircleDot size={20} className="text-red-400" />
                <span className="text-xs uppercase tracking-wider text-white">Fist: Explode</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default App;
