/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookEntry } from '../types';
import { BOOK_ITEMS } from '../data';
import { X, Search, Sparkles, Star, Award, SearchCode } from 'lucide-react';
import { gameAudio } from '../audio';

interface DictionaryModalProps {
  unlockedIds: number[];
  onClose: () => void;
}

type RarityFilter = 'all' | 'normal' | 'rare' | 'secret';

export const DictionaryModal: React.FC<DictionaryModalProps> = ({ unlockedIds, onClose }) => {
  const [filter, setFilter] = useState<RarityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<BookEntry | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Esc key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const unlockedSet = new Set(unlockedIds);
  const totalItems = BOOK_ITEMS.length;
  const unlockedCount = unlockedIds.length;
  const completionPercent = Math.round((unlockedCount / totalItems) * 100);

  // Filtering list
  const filteredItems = BOOK_ITEMS.filter((item) => {
    const matchesRarity = filter === 'all' || item.rarity === filter;
    const isUnlocked = unlockedSet.has(item.id);
    const matchesSearch =
      isUnlocked &&
      (item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    
    // If locked, search can match hint, or just let it pass if search is empty
    const matchesLockedSearch =
      !isUnlocked &&
      (searchQuery === '' || item.hint.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesRarity && (searchQuery === '' ? true : (matchesSearch || matchesLockedSearch));
  });

  const selectItemHandler = (item: BookEntry) => {
    if (unlockedSet.has(item.id)) {
      setSelectedItem(item);
      gameAudio.playSuccess();
    } else {
      // Shakes or plays failure sound slightly to indicate locked
      gameAudio.playFailure();
    }
  };

  const rarityLabels = {
    normal: { text: "ノーマル", color: "bg-green-100 text-green-700 border-green-300" },
    rare: { text: "レア", color: "bg-blue-100 text-blue-700 border-blue-300" },
    secret: { text: "シークレット", color: "bg-amber-100 text-amber-700 border-amber-300" },
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4 select-none"
      id="dictionary-modal-overlay"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="bg-white border-4 border-pink-400 rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden"
        id="dictionary-modal-container"
      >
        {/* Header */}
        <div className="bg-pink-400 p-4 flex justify-between items-center text-white shrink-0">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">✨</span>
            <div>
              <h2 className="text-xl font-bold tracking-tight">ひらめき図鑑の大冒険</h2>
              <p className="text-xs text-pink-100">ナンバーをクラッシュして100種類すべて集めよう！</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="bg-white/20 hover:bg-white/35 text-white rounded-full p-1.5 transition-colors cursor-pointer"
            id="dictionary-close-btn"
          >
            <X size={20} />
          </button>
        </div>

        {/* Collection Stats Bar */}
        <div className="bg-pink-50 p-4 border-b border-pink-100 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <div className="bg-pink-500 text-white rounded-2xl px-3 py-1 text-sm font-bold shadow-sm">
              集めた数: {unlockedCount} / {totalItems}
            </div>
            <div className="text-pink-600 font-bold text-sm">
              達成度: <span className="text-lg font-black">{completionPercent}%</span>
            </div>
          </div>
          <div className="w-full sm:w-64 bg-pink-200 h-4 rounded-full overflow-hidden border border-pink-300 shadow-inner">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${completionPercent}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 h-full"
            />
          </div>
        </div>

        {/* Content Layout */}
        <div className="flex-1 flex overflow-hidden min-h-0 bg-slate-50">
          
          {/* Main Grid area (Left 65%) */}
          <div className="flex-1 flex flex-col p-4 min-w-0">
            {/* Filter controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 shrink-0">
              <div className="flex space-x-1.5">
                {(['all', 'normal', 'rare', 'secret'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      setFilter(r);
                      gameAudio.playSuccess();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                      filter === r
                        ? 'bg-pink-500 text-white border-pink-600 shadow-sm'
                        : 'bg-white hover:bg-pink-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {r === 'all' && 'ぜんぶ'}
                    {r === 'normal' && '🟢 ノーマル'}
                    {r === 'rare' && '🔵 レア'}
                    {r === 'secret' && '🟡 シークレット'}
                  </button>
                ))}
              </div>

              {/* Search bar */}
              <div className="relative w-44 sm:w-56">
                <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="図鑑からさがす..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-1 text-xs focus:outline-none focus:border-pink-400 font-medium"
                />
              </div>
            </div>

            {/* Scrollable grid */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto pr-1 grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 gap-2.5 max-h-full scrollbar-thin scrollbar-thumb-pink-200 scrollbar-track-slate-100"
            >
              {filteredItems.map((item) => {
                const isUnlocked = unlockedSet.has(item.id);
                return (
                  <motion.div
                    key={item.id}
                    whileHover={{ scale: isUnlocked ? 1.05 : 1 }}
                    whileTap={{ scale: isUnlocked ? 0.95 : 1 }}
                    onClick={() => selectItemHandler(item)}
                    className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center relative overflow-hidden transition-all shadow-sm ${
                      isUnlocked
                        ? 'bg-white border-pink-200 cursor-pointer hover:border-pink-400 hover:shadow-md'
                        : 'bg-slate-100 border-slate-200 cursor-not-allowed opacity-60'
                    }`}
                  >
                    {/* ID Indicator */}
                    <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-slate-400 leading-none">
                      #{String(item.id).padStart(3, '0')}
                    </span>

                    {/* Emoji or Lock symbol */}
                    {isUnlocked ? (
                      <span className="text-3xl filter drop-shadow-sm">{item.emoji}</span>
                    ) : (
                      <span className="text-xl text-slate-400 font-bold">🔒</span>
                    )}

                    {/* Name */}
                    <span className={`text-[10px] font-bold text-center mt-1.5 px-1 truncate w-full ${isUnlocked ? 'text-slate-700' : 'text-slate-400'}`}>
                      {isUnlocked ? item.name : '？？？？'}
                    </span>

                    {/* Rarity Spot Indicator */}
                    <span className={`absolute bottom-1 w-2 h-2 rounded-full ${
                      item.rarity === 'normal' ? 'bg-green-400' : item.rarity === 'rare' ? 'bg-blue-400' : 'bg-amber-400'
                    }`} />
                  </motion.div>
                );
              })}

              {filteredItems.length === 0 && (
                <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
                  <span className="text-3xl">🕵️‍♀️</span>
                  <p className="text-xs font-bold">みつからへんかった！ちがうキーワードでさがしてみてな！</p>
                </div>
              )}
            </div>
          </div>

          {/* Side Detail Card (Right 35%) */}
          <div className="w-80 border-l border-slate-200 bg-white p-5 flex flex-col items-center justify-between shrink-0 overflow-y-auto">
            {selectedItem ? (
              <div className="w-full flex flex-col items-center h-full justify-between">
                {/* Details top */}
                <div className="w-full flex flex-col items-center text-center">
                  {/* Rarity Label */}
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border uppercase tracking-wider mb-3 ${
                    rarityLabels[selectedItem.rarity].color
                  }`}>
                    {rarityLabels[selectedItem.rarity].text}
                  </span>

                  {/* Gigantic Emoji */}
                  <motion.div
                    key={selectedItem.id}
                    initial={{ scale: 0.5, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="w-32 h-32 bg-pink-50 rounded-full flex items-center justify-center text-6xl shadow-inner border border-pink-100 mb-4 relative"
                  >
                    <span className="filter drop-shadow-md">{selectedItem.emoji}</span>
                    <Sparkles className="absolute top-2 right-2 text-pink-400 animate-pulse" size={20} />
                  </motion.div>

                  {/* ID & Name */}
                  <span className="text-xs text-slate-400 font-mono font-bold">
                    図鑑番号 #{String(selectedItem.id).padStart(3, '0')}
                  </span>
                  <h3 className="text-lg font-black text-slate-800 mt-1 leading-tight mb-2">
                    {selectedItem.name}
                  </h3>

                  {/* Description Box */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-xs text-slate-600 font-bold leading-relaxed text-left shadow-sm w-full">
                    {selectedItem.description}
                  </div>
                </div>

                {/* Dad Comment */}
                <div className="w-full bg-pink-50 border border-pink-100 rounded-xl p-3 text-left mt-4">
                  <p className="text-[10px] font-extrabold text-pink-600 uppercase mb-0.5">👨 パパからの一言</p>
                  <p className="text-[11px] text-slate-700 font-bold leading-normal">
                    「{selectedItem.rarity === 'secret' ? 'うおー！こんな幻のアイテム見つけるなんて、パパより天才やわ！' : 'このアイテム、パパも子どもの時に集めたかったなぁ！めっちゃええデザインや！'}」
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 p-4">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                  <Star size={24} className="text-slate-300" />
                </div>
                <p className="text-xs font-bold leading-relaxed">
                  集めた図鑑のカードを<br />
                  タップしてみてな！<br />
                  <span className="text-pink-400 text-[10px]">ステキな秘密が見られるで✨</span>
                </p>
              </div>
            )}
          </div>

        </div>
      </motion.div>
    </motion.div>
  );
};
