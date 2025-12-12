import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, Image as ImageIcon, Zap, AlertCircle, ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import { fileToBase64, extractVideoFrames, generateThumbnails } from '../services/geminiService';
import { ThumbnailResult } from '../types';
import { ImageCard } from './ImageCard';

interface StudioProps {
  onBack: () => void;
}

export const Studio: React.FC<StudioProps> = ({ onBack }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [refImage, setRefImage] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<ThumbnailResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const refImageInputRef = useRef<HTMLInputElement>(null);

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setVideoFile(e.target.files[0]);
    }
  };

  const handleRefImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setRefImage(e.target.files[0]);
    }
  };

  const runGeneration = async () => {
    // Validation
    if (!videoFile) {
      setError("Please upload a video file.");
      return;
    }
    if (!process.env.API_KEY) {
       setError("API_KEY is missing.");
       return;
    }

    setIsProcessing(true);
    setResults([]);
    setError(null);

    try {
      let frames: string[] = [];
      let refImageBase64: string | undefined = undefined;

      // 1. Prepare Data
      if (videoFile) {
        try {
            frames = await extractVideoFrames(videoFile, 3);
        } catch (e) {
            console.error("Frame extraction failed", e);
            setError("Could not read video file. Ensure it is a valid format.");
            setIsProcessing(false);
            return;
        }
      }

      if (refImage) {
        refImageBase64 = await fileToBase64(refImage);
      }

      // 2. Call API
      const thumbnails = await generateThumbnails({
        videoFrames: frames,
        refImage: refImageBase64,
      });

      setResults(thumbnails);
      
      if (thumbnails.length === 0) {
        setError("Generation failed. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setError("An error occurred during the process.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="min-h-screen bg-black flex flex-col md:flex-row relative"
    >
      <button 
        onClick={onBack}
        className="absolute top-4 left-4 z-50 p-2 bg-black/50 backdrop-blur rounded-full text-white hover:bg-neutral-800 transition-colors border border-neutral-800"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      {/* LEFT COLUMN: INPUTS */}
      {/* Increased top padding (pt-16 md:pt-20) to clear the back button */}
      <div className="w-full md:w-1/3 lg:w-1/4 bg-[#0A0A0A] border-r border-neutral-800 p-6 pt-20 md:pt-24 flex flex-col gap-8 h-auto md:h-screen md:overflow-y-auto md:sticky md:top-0 z-20">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">STUDIO CONFIG</h2>
          <p className="text-xs text-neutral-500">Input parameters for the engine</p>
        </div>

        {/* Input 1: Video File */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Source Video</label>
          <div 
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all
              ${videoFile 
                ? 'border-green-500 bg-green-900/10' 
                : 'border-neutral-800 hover:border-neutral-600 hover:bg-neutral-900'
              }
            `}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleVideoFileChange} 
              accept="video/mp4,video/quicktime,video/webm" 
              className="hidden" 
            />
            {videoFile ? (
               <CheckCircle className="w-8 h-8 mb-2 text-green-500" />
            ) : (
               <Upload className="w-8 h-8 mb-2 text-neutral-500" />
            )}
            
            <span className={`text-sm font-medium text-center max-w-full truncate px-2 ${videoFile ? 'text-green-500' : 'text-neutral-300'}`}>
              {videoFile ? videoFile.name : "Drag & Drop Video"}
            </span>
          </div>
          {videoFile && <p className="text-[10px] text-green-500 text-center">✓ Video Loaded & Ready</p>}
        </div>

        <div className="w-full h-px bg-neutral-800" />

        {/* Input 3: Reference Image */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
             <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Face/Ref (Optional)</label>
          </div>
          
          <div 
            onClick={() => refImageInputRef.current?.click()}
            className={`border border-neutral-800 rounded-xl p-4 flex items-center gap-4 cursor-pointer hover:bg-neutral-900 transition-colors ${refImage ? 'border-green-900 bg-green-900/10' : ''}`}
          >
             <input 
              type="file" 
              ref={refImageInputRef} 
              onChange={handleRefImageChange} 
              accept="image/*" 
              className="hidden" 
            />
            <div className="w-10 h-10 bg-neutral-800 rounded-full flex items-center justify-center flex-shrink-0">
              <ImageIcon className="w-5 h-5 text-neutral-400" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-neutral-300 truncate">
                {refImage ? refImage.name : "Upload Image"}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-6 md:sticky md:bottom-6">
          {error && (
            <div className="mb-4 p-3 bg-red-900/20 border border-red-900/50 rounded-lg flex items-center gap-2 text-red-200 text-xs">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
          
          <button
            onClick={runGeneration}
            disabled={isProcessing}
            className={`w-full py-4 rounded-xl font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,0,0,0.3)] transition-all
              ${isProcessing
                ? 'bg-neutral-800 cursor-not-allowed text-neutral-500' 
                : 'bg-[#FF0000] hover:bg-red-600 hover:shadow-[0_0_40px_rgba(255,0,0,0.5)] transform hover:-translate-y-1'
              }
            `}
          >
            {isProcessing ? (
              "PROCESSING..."
            ) : (
              <>
                <Zap className="w-5 h-5 fill-white" />
                GENERATE THUMBNAILS
              </>
            )}
          </button>
        </div>
      </div>

      {/* RIGHT COLUMN: OUTPUT */}
      <div className="w-full md:w-2/3 lg:w-3/4 p-6 md:p-12 h-auto md:h-screen md:overflow-y-auto relative bg-black">
        {/* State 0: Empty */}
        {!isProcessing && results.length === 0 && (
           <div className="h-64 md:h-full flex flex-col items-center justify-center text-neutral-800 text-center">
             <div className="w-24 h-24 rounded-full border-4 border-neutral-900 flex items-center justify-center mb-6">
                <Upload className="w-10 h-10 text-neutral-900" />
             </div>
             <p className="text-lg font-medium text-neutral-700">Ready to Generate</p>
             <p className="text-sm text-neutral-800 max-w-xs mt-2">Upload a video to enable deep frame analysis.</p>
           </div>
        )}

        {/* State 1: Processing (Simple Loader) */}
        {isProcessing && (
          <div className="h-96 md:h-full flex flex-col items-center justify-center">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="mb-8"
            >
              <Loader2 className="w-12 h-12 text-[#FF0000]" />
            </motion.div>
            <h3 className="text-2xl font-bold text-white mb-2">Generating Thumbnail</h3>
            <p className="text-neutral-500 text-center max-w-sm">
              Your Thumbnail is generating. This might take few minutes.
            </p>
          </div>
        )}

        {/* State 2: Results */}
        {!isProcessing && results.length > 0 && (
          <div className="max-w-6xl mx-auto pb-12">
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 flex items-end justify-between border-b border-neutral-900 pb-6"
            >
              <div>
                <h2 className="text-3xl font-black text-white mb-2">OUTPUT</h2>
                <p className="text-neutral-500">Analysis Complete</p>
              </div>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((result, idx) => (
                <ImageCard key={result.id} result={result} index={idx} />
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};