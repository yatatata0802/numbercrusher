/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookEntry } from '../types';
import { Sparkles, Trophy, Gift } from 'lucide-react';
import { gameAudio } from '../audio';

interface GachaModalProps {
  unlockedBookIds: number[];
  allBookItems: BookEntry[];
  gachaTickets: number;
  onUnlockItem: (item: BookEntry) => void;
  onSpinGacha: () => void;
  onClose: () => void;
}

export const GachaModal: React.FC<GachaModalProps> = ({
  unlockedBookIds,
  allBookItems,
  gachaTickets,
  onUnlockItem,
  onSpinGacha,
  onClose,
}) => {
  const [gachaState, setGachaState] = useState<'chest' | 'rolling' | 'revealed'>('chest');
  const [unlockedItem, setUnlockedItem] = useState<BookEntry | null>(null);

  const startGacha = () => {
    setGachaState('rolling');
    gameAudio.playGachaRoll();

    // Determine target item: prioritize locked items to help complete 100%!
    const lockedItems = allBookItems.filter((item) => !unlockedBookIds.includes(item.id));
    let chosenItem: BookEntry;

    if (lockedItems.length > 0) {
      // Pick a random locked item
      const randomIndex = Math.floor(Math.random() * lockedItems.length);
      chosenItem = lockedItems[randomIndex];
    } else {
      // If all unlocked, pick any random item
      const randomIndex = Math.floor(Math.random() * allBookItems.length);
      chosenItem = allBookItems[randomIndex];
    }

    // Fast roll suspense (only 400ms for high-speed engagement!)
    setTimeout(() => {
      setUnlockedItem(chosenItem);
      onUnlockItem(chosenItem); // Propagate up so App saves it
      setGachaState('revealed');
      gameAudio.playGachaUnlock();
    }, 450);
  };

  const handleSpinAgain = () => {
    if (gachaTickets <= 0) return;
    onSpinGacha(); // Decrement ticket in parent
    setUnlockedItem(null);
    setGachaState('chest');
    // Fast automatic start
    setTimeout(() => {
      startGacha();
    }, 100);
  };

  const getRarityBadge = (rarity: 'normal' | 'rare' | 'secret') => {
    switch (rarity) {
      case 'secret':
        return 'bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500 text-white border-yellow-300';
      case 'rare':
        return 'bg-gradient-to-r from-indigo-500 to-blue-500 text-white border-blue-300';
      case 'normal':
      default:
        return 'bg-gradient-to-r from-green-400 to-emerald-500 text-white border-green-200';
    }
  };

  const getRarityLabel = (rarity: 'normal' | 'rare' | 'secret') => {
    switch (rarity) {
      case 'secret':
        return '🌟 シークレット 🌟';
      case 'rare':
        return '💎 レア 💎';
      case 'normal':
      default:
        return '🍀 ノーマル 🍀';
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/85 backdrop-blur-md z-50 flex items-center justify-center p-4 select-none overflow-hidden"
      id="gacha-modal-overlay"
    >
      {/* Background Glitter/Rainbow sparkle when revealed */}
      {gachaState === 'revealed' && (
        <div className="absolute inset-0 bg-gradient-to-tr from-pink-500/20 via-purple-500/10 to-indigo-500/20 animate-pulse pointer-events-none" />
      )}

      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.85, opacity: 0 }}
        className="bg-white border-4 border-yellow-400 rounded-3xl w-full max-w-md p-6 flex flex-col items-center text-center shadow-2xl relative"
        id="gacha-card-container"
      >
        {/* Sparkly Top Accent */}
        <div className="absolute -top-6 bg-gradient-to-r from-yellow-400 via-pink-400 to-purple-400 text-white rounded-full px-5 py-1.5 text-xs font-black shadow-md border-2 border-white flex items-center space-x-1">
          <Gift size={14} />
          <span>ひらめきレベルアップ記念ガチャ！</span>
        </div>

        <AnimatePresence mode="wait">
          {/* STATE 1: Tap to Open Chest */}
          {gachaState === 'chest' && (
            <motion.div
              key="chest"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col items-center my-6 space-y-6"
            >
              <h2 className="text-xl font-black text-indigo-900 mt-2 leading-snug">
                レベルアップおめでとう！<br />
                てづくりの宝箱がとどいたで！🎁
              </h2>
              <p className="text-xs font-bold text-slate-500 px-4">
                タップすると、お宝が飛び出すで！<br />
                何が出るか、ドキドキやな！
              </p>

              {/* Magical Hover Shaking Chest */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                animate={{
                  y: [0, -6, 0],
                  rotate: [0, -2, 2, -2, 2, 0],
                }}
                transition={{
                  y: { repeat: Infinity, duration: 1.8, ease: 'easeInOut' },
                  rotate: { repeat: Infinity, duration: 1.5, ease: 'easeInOut', delay: 0.5 },
                }}
                onClick={startGacha}
                className="w-40 h-40 bg-gradient-to-b from-yellow-50 to-yellow-100 rounded-full flex items-center justify-center border-4 border-yellow-300 shadow-inner relative focus:outline-none cursor-pointer"
                id="gacha-tap-chest"
              >
                <span className="text-7xl filter drop-shadow-md animate-bounce">📦</span>
                <span className="absolute -bottom-2 bg-pink-500 text-white text-[10px] font-black rounded-full px-4 py-1 border border-white animate-pulse">
                  ひらく！
                </span>
              </motion.button>
            </motion.div>
          )}

          {/* STATE 2: Rolling Suspense */}
          {gachaState === 'rolling' && (
            <motion.div
              key="rolling"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center my-10 space-y-8"
            >
              {/* Spinning/pulsing lights */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                className="w-36 h-36 rounded-full border-4 border-dashed border-pink-400 flex items-center justify-center bg-pink-50"
              >
                <span className="text-6xl animate-pulse">✨</span>
              </motion.div>

              <div className="space-y-2">
                <h3 className="text-lg font-black text-pink-600 animate-pulse">
                  ひらめきエネルギーが満ちていく…！
                </h3>
                <p className="text-xs font-bold text-slate-400">
                  モフリンが一生懸命、図鑑から探してるで！
                </p>
              </div>
            </motion.div>
          )}

          {/* STATE 3: Opened & Revealed */}
          {gachaState === 'revealed' && unlockedItem && (
            <motion.div
              key="revealed"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', damping: 15 }}
              className="flex flex-col items-center my-4 space-y-5"
            >
              <div className="space-y-1">
                <span className="text-xs font-bold text-amber-500 flex items-center justify-center gap-1">
                  <Trophy size={14} /> 新しいアイテムをゲットしたで！
                </span>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">
                  {unlockedItem.name}
                </h2>
              </div>

              {/* Rarity Spot */}
              <span className={`px-4 py-1 rounded-full text-xs font-black border uppercase tracking-wider shadow-sm ${getRarityBadge(unlockedItem.rarity)}`}>
                {getRarityLabel(unlockedItem.rarity)}
              </span>

              {/* Glowing Emoji Frame */}
              <div className="relative my-2">
                <motion.div
                  animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
                  className="w-32 h-32 bg-pink-100 rounded-full flex items-center justify-center border-4 border-pink-200 shadow-xl relative"
                >
                  <span className="text-6xl filter drop-shadow-md">{unlockedItem.emoji}</span>
                  {/* Absolute glitter elements */}
                  <div className="absolute top-1 right-2 text-xl animate-ping">✨</div>
                  <div className="absolute bottom-2 left-2 text-lg animate-bounce">⭐</div>
                </motion.div>
                {/* Rainbow shine aura behind */}
                <div className="absolute -inset-4 bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 rounded-full -z-10 blur-md opacity-30 animate-spin" style={{ animationDuration: '6s' }} />
              </div>

              {/* Description */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs font-bold text-slate-600 leading-relaxed max-w-[280px]">
                {unlockedItem.description}
              </div>

              {/* Back to Game & Continuous spin options */}
              <div className="w-full space-y-2">
                {gachaTickets > 0 ? (
                  <>
                    <button
                      onClick={handleSpinAgain}
                      className="w-full bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 hover:from-yellow-500 hover:via-amber-600 hover:to-orange-600 text-white font-black py-3 px-6 rounded-2xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer text-sm border-b-4 border-amber-700 active:border-b-0"
                      id="gacha-spin-again-btn"
                    >
                      🚀 もう１回ひく！🎁（のこり {gachaTickets}枚）
                    </button>
                    <button
                      onClick={onClose}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-6 rounded-xl transition-all cursor-pointer text-xs"
                      id="gacha-collect-btn"
                    >
                      ひらめき図鑑にむかえて、パズルにもどる ✨
                    </button>
                  </>
                ) : (
                  <button
                    onClick={onClose}
                    className="w-full bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white font-black py-3 px-6 rounded-2xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer text-sm"
                    id="gacha-collect-btn"
                  >
                    このコをひらめき図鑑にむかえる！✨
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
