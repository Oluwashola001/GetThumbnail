import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';

const LOG_MESSAGES = [
  "Initializing Engine...",
  "Reading Video Buffer...",
  "Extracting Keyframes (10%, 50%, 90%)...",
  "Sending Frames to Vision Model...",
  "Analyzing Visual Context & Action...",
  "Context Acquired.",
  "Synthesizing Thumbnail Concepts...",
  "Applying Viral Color Grading...",
  "Rendering High-Fidelity Output...",
  "Finalizing..."
];

export const TerminalLog: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const [logs, setLogs] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActive) {
      setLogs([]);
      return;
    }

    setLogs(["> System Ready."]);

    let currentIndex = 0;
    const interval = setInterval(() => {
      // Logic fix: strictly check index before accessing array
      if (currentIndex < LOG_MESSAGES.length) {
        setLogs(prev => [...prev, `> ${LOG_MESSAGES[currentIndex]}`]);
        currentIndex++;
      } else {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  if (!isActive) return null;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 md:p-8 bg-[#050505] border border-neutral-800 rounded-xl overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#FF0000] to-transparent animate-pulse" />
      <div 
        ref={scrollRef}
        className="w-full max-w-2xl h-80 font-mono text-xs md:text-sm overflow-y-auto p-4 md:p-6 bg-black rounded-lg border border-neutral-800 shadow-2xl"
      >
        {logs.map((log, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-2 text-green-500"
          >
            <span className="text-neutral-600 mr-3">{new Date().toLocaleTimeString()}</span>
            {log}
          </motion.div>
        ))}
        <motion.div 
          animate={{ opacity: [0, 1, 0] }}
          transition={{ repeat: Infinity, duration: 0.8 }}
          className="w-2 h-4 bg-green-500 inline-block align-middle ml-1"
        />
      </div>
      <p className="mt-6 text-neutral-500 text-[10px] tracking-[0.2em] uppercase animate-pulse flex items-center gap-2">
        <span className="w-2 h-2 bg-[#FF0000] rounded-full inline-block"></span>
        Analyzing Video Content
      </p>
    </div>
  );
};