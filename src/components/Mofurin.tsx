/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MofurinState } from '../types';

interface MofurinProps {
  state: MofurinState;
  speech: string;
  onTap?: () => void;
}

export const Mofurin: React.FC<MofurinProps> = ({ state, speech, onTap }) => {
  // Determine face expressions based on the current state
  const renderEyes = () => {
    switch (state) {
      case 'happy':
      case 'levelUp':
        return (
          <div className="flex justify-between w-14 px-1">
            {/* Happy eyes ^ ^ */}
            <span className="text-xl font-bold text-rose-500 leading-none">^</span>
            <span className="text-xl font-bold text-rose-500 leading-none">^</span>
          </div>
        );
      case 'sad':
        return (
          <div className="flex justify-between w-14 px-1">
            {/* Sad eyes ; ; */}
            <span className="text-xl font-bold text-blue-500 leading-none">;</span>
            <span className="text-xl font-bold text-blue-500 leading-none">;</span>
          </div>
        );
      case 'thinking':
        return (
          <div className="flex justify-between w-14 px-1">
            {/* Thinking eyes • • */}
            <div className="w-3 h-3 bg-indigo-600 rounded-full animate-pulse" />
            <div className="w-3 h-3 bg-indigo-600 rounded-full animate-pulse" />
          </div>
        );
      case 'idle':
      default:
        return (
          <div className="flex justify-between w-14 px-1 items-center">
            {/* Normal blinking eyes */}
            <motion.div
              animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
              transition={{ repeat: Infinity, duration: 3, times: [0, 0.9, 0.95, 1, 1] }}
              className="w-3.5 h-3.5 bg-rose-600 rounded-full origin-center"
            />
            <motion.div
              animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
              transition={{ repeat: Infinity, duration: 3, times: [0, 0.9, 0.95, 1, 1] }}
              className="w-3.5 h-3.5 bg-rose-600 rounded-full origin-center"
            />
          </div>
        );
    }
  };

  const renderMouth = () => {
    switch (state) {
      case 'happy':
      case 'levelUp':
        return (
          <motion.div
            animate={{ scaleY: [1, 1.3, 1] }}
            transition={{ repeat: Infinity, duration: 1 }}
            className="w-6 h-4 bg-rose-500 rounded-b-full border-t border-rose-300"
          />
        );
      case 'sad':
        return <div className="w-5 h-2.5 bg-blue-400 rounded-t-full" />;
      case 'thinking':
        return <div className="w-4 h-1 bg-indigo-500 rounded-full" />;
      case 'idle':
      default:
        return <div className="w-4 h-2 bg-rose-500 rounded-b-full" />;
    }
  };

  // Set up standard motion variants for different Mofurin states
  const mofurinVariants = {
    idle: {
      y: [0, -10, 0],
      scale: [1, 1.02, 1],
      transition: {
        duration: 2.5,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
    happy: {
      y: [0, -25, 0],
      scaleY: [1, 0.8, 1.2, 1],
      transition: {
        duration: 0.6,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
    sad: {
      x: [0, -5, 5, -5, 5, 0],
      y: [0, 5, 0],
      transition: {
        duration: 0.8,
        repeat: Infinity,
      },
    },
    thinking: {
      rotate: [0, -5, 5, 0],
      y: [0, -4, 0],
      transition: {
        duration: 2,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
    levelUp: {
      scale: [1, 1.25, 0.9, 1.1, 1],
      rotate: [0, 360, 360, 360, 360],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        repeatDelay: 0.5,
      },
    },
  };

  return (
    <div className="flex flex-col items-center select-none w-full h-full justify-end pb-2">
      {/* Speech Bubble */}
      <div className="relative mb-3 w-full max-w-[150px]">
        <AnimatePresence mode="wait">
          {speech && (
            <motion.div
              key={speech}
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -5 }}
              className="bg-white border-3 border-pink-400 rounded-2xl p-2.5 shadow-md relative text-xs font-bold text-pink-700 leading-tight text-center break-words"
            >
              {speech}
              {/* Triangle Tail */}
              <div className="absolute -bottom-2.5 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[10px] border-t-pink-400">
                <div className="absolute -top-[12px] -left-[6px] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-white"></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mofurin Character Body */}
      <motion.div
        variants={mofurinVariants}
        animate={state}
        onClick={onTap}
        className="cursor-pointer relative flex flex-col items-center justify-center w-28 h-28 bg-pink-100 rounded-full border-4 border-pink-300 shadow-lg shadow-pink-200/50"
        id="mofurin-character-sprite"
      >
        {/* Cute Ears */}
        <div className="absolute -top-3 left-3 w-7 h-9 bg-pink-200 border-4 border-pink-300 rounded-t-full -rotate-12 origin-bottom flex items-end justify-center pb-1">
          <div className="w-3 h-5 bg-pink-300/60 rounded-t-full" />
        </div>
        <div className="absolute -top-3 right-3 w-7 h-9 bg-pink-200 border-4 border-pink-300 rounded-t-full rotate-12 origin-bottom flex items-end justify-center pb-1">
          <div className="w-3 h-5 bg-pink-300/60 rounded-t-full" />
        </div>

        {/* Rosy Cheeks */}
        <div className="absolute left-3 w-4 h-2 bg-rose-300 rounded-full opacity-60" />
        <div className="absolute right-3 w-4 h-2 bg-rose-300 rounded-full opacity-60" />

        {/* Face Elements */}
        <div className="flex flex-col items-center justify-center space-y-2.5 mt-2 z-10">
          {renderEyes()}
          {renderMouth()}
        </div>

        {/* Tiny blush or hearts for Level Up state */}
        {state === 'levelUp' && (
          <div className="absolute -top-2 -right-1 text-sm animate-bounce">💖</div>
        )}
        {state === 'thinking' && (
          <div className="absolute -top-2 -left-1 text-sm animate-pulse">❓</div>
        )}
      </motion.div>
    </div>
  );
};
