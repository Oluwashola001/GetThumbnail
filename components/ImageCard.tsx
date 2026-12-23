import React from 'react';
import { motion } from 'framer-motion';
import { Download } from 'lucide-react';
import { ThumbnailResult } from '../types';

interface ImageCardProps {
  result: ThumbnailResult;
  index: number;
}

export const ImageCard: React.FC<ImageCardProps> = ({ result, index }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="group bg-[#0A0A0A] border border-neutral-800 rounded-xl overflow-hidden hover:border-neutral-600 transition-colors flex flex-col"
    >
      <div className="relative aspect-video overflow-hidden">
        <img 
          src={result.imageUrl} 
          alt={result.title} 
          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
        />
      </div>

      <div className="p-5 flex flex-col flex-grow">
        <h3 className="text-white font-bold text-lg leading-tight mb-4 flex-grow">
          {result.title}
        </h3>
        
        <a 
          href={result.imageUrl} 
          download={`thumbnail-${result.id}.jpg`}
          className="w-full mt-auto bg-neutral-900 hover:bg-[#FF0000] text-white py-3 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 group-download"
        >
          <Download className="w-4 h-4" />
          DOWNLOAD JPEG
        </a>
      </div>
    </motion.div>
  );
};