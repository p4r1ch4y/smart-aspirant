import React, { useState, useEffect, useRef } from 'react';

export const NoiseGenerator: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  const toggleNoise = () => {
    if (isPlaying) {
      audioContextRef.current?.close();
      audioContextRef.current = null;
      setIsPlaying(false);
    } else {
      startBrownNoise();
    }
  };

  const startBrownNoise = () => {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    audioContextRef.current = ctx;

    const bufferSize = 4096;
    const brownNoise = ctx.createScriptProcessor(bufferSize, 1, 1);
    
    brownNoise.onaudioprocess = (e) => {
      const output = e.outputBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // Compensate for gain
      }
    };

    const gainNode = ctx.createGain();
    gainNode.gain.value = 0.15; // Volume
    gainNodeRef.current = gainNode;

    brownNoise.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    setIsPlaying(true);
  };

  useEffect(() => {
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  return (
    <button 
      onClick={toggleNoise}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
        isPlaying 
          ? 'bg-indigo-900/40 text-indigo-300 border-indigo-500/50 animate-pulse' 
          : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-slate-300'
      }`}
    >
      {isPlaying ? (
        <>
          <span>🔊</span> Brown Noise On
        </>
      ) : (
        <>
          <span>🔇</span> Focus Noise Off
        </>
      )}
    </button>
  );
};