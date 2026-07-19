/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Volume2, HelpCircle, Sparkles } from 'lucide-react';
import { gameAudio } from '../audio';

interface KukuTableModalProps {
  onClose: () => void;
}

// 九九の読みデータ
export const KUKU_PRONUNCIATIONS: { [key: string]: string } = {
  "1x1": "いんいちがいち", "1x2": "いんにがに", "1x3": "いんさんがさん", "1x4": "いんしがし", "1x5": "いんごがご", "1x6": "いんろくがろく", "1x7": "いんしちがしち", "1x8": "いんはちがはち", "1x9": "いんくがく",
  "2x1": "にいちがに", "2x2": "ににんがし", "2x3": "にさんがろく", "2x4": "にしがはち", "2x5": "にごじゅう", "2x6": "にろくじゅうに", "2x7": "にしちじゅうし", "2x8": "にはちじゅうろく", "2x9": "にくじゅうはち",
  "3x1": "さんいちがさん", "3x2": "さんにがろく", "3x3": "さざんがく", "3x4": "さんしじゅうに", "3x5": "さんごじゅうご", "3x6": "さぶろくじゅうはち", "3x7": "さんしちにじゅういち", "3x8": "さんぱにじゅうし", "3x9": "さんくにじゅうしち",
  "4x1": "しいちがし", "4x2": "しにがはち", "4x3": "しさんじゅうに", "4x4": "ししじゅうろく", "4x5": "しごにじゅう", "4x6": "しろくにじゅうし", "4x7": "ししちにじゅうはち", "4x8": "しはちさんじゅうに", "4x9": "しくさんじゅうろく",
  "5x1": "ごいちがご", "5x2": "ごにじゅう", "5x3": "ごさんじゅうご", "5x4": "ごしにじゅう", "5x5": "ごごにじゅうご", "5x6": "ごろくさんじゅう", "5x7": "ごしちさんじゅうご", "5x8": "ごはちよんじゅう", "5x9": "ごっくよんじゅうご",
  "6x1": "ろくいちがろく", "6x2": "ろくにじゅうに", "6x3": "ろくさんじゅうはち", "6x4": "ろくしにじゅうよん", "6x5": "ろくごさんじゅう", "6x6": "ろくろくさんじゅうろく", "6x7": "ろくしちよんじゅうに", "6x8": "ろくはちよんじゅうはち", "6x9": "ろっくごじゅうよん",
  "7x1": "しちいちがしち", "7x2": "しちにじゅうし", "7x3": "しちさんにじゅういち", "7x4": "しちしにじゅうはち", "7x5": "しちごさんじゅうご", "7x6": "しちろくよんじゅうに", "7x7": "しちしちしじゅうく", "7x8": "しちはちごじゅうろく", "7x9": "しちくろくじゅうさん",
  "8x1": "はちいちがはち", "8x2": "はちにじゅうろく", "8x3": "はちさんにじゅうよん", "8x4": "はちしさんじゅうに", "8x5": "はちごよんじゅう", "8x6": "はちろくよんじゅうはち", "8x7": "はちしちごじゅうろく", "8x8": "はっぱろくじゅうよん", "8x9": "はちくしちじゅうに",
  "9x1": "くいちがく", "9x2": "くにじゅうはち", "9x3": "くさんにじゅうしち", "9x4": "くしさんじゅうろく", "9x5": "くごよんじゅうご", "9x6": "くろくごじゅうよん", "9x7": "くしちろくじゅうさん", "9x8": "くはちしちじゅうに", "9x9": "くくはちじゅういち"
};

const DAN_COLORS: { [key: number]: string } = {
  1: "bg-red-50 text-red-700 border-red-200 hover:bg-red-100",
  2: "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100",
  3: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100",
  4: "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100",
  5: "bg-green-50 text-green-700 border-green-200 hover:bg-green-100",
  6: "bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100",
  7: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100",
  8: "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100",
  9: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
};

const DAN_HEADER_COLORS: { [key: number]: string } = {
  1: "bg-red-500 text-white",
  2: "bg-orange-500 text-white",
  3: "bg-amber-500 text-white",
  4: "bg-yellow-500 text-slate-800",
  5: "bg-green-500 text-white",
  6: "bg-teal-500 text-white",
  7: "bg-blue-500 text-white",
  8: "bg-indigo-500 text-white",
  9: "bg-purple-500 text-white"
};

export const KukuTableModal: React.FC<KukuTableModalProps> = ({ onClose }) => {
  const [selectedCell, setSelectedCell] = useState<{ x: number; y: number } | null>(null);
  const [highlightDan, setHighlightDan] = useState<number | null>(null);

  const handleCellClick = (x: number, y: number) => {
    setSelectedCell({ x, y });
    gameAudio.playSuccess();
  };

  const currentKey = selectedCell ? `${selectedCell.x}x${selectedCell.y}` : "";
  const currentPronunciation = selectedCell ? KUKU_PRONUNCIATIONS[currentKey] || "" : "";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 select-none"
      id="kuku-modal-overlay"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="bg-white border-4 border-amber-400 rounded-3xl w-full max-w-4xl max-h-[95vh] flex flex-col shadow-2xl overflow-hidden relative"
        id="kuku-modal-container"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-400 to-orange-500 p-4 flex justify-between items-center text-white shrink-0">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">📊</span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight">もふりんの かけ算九九ひょう</h2>
              <p className="text-xs text-amber-50">クリックすると、九九の「よみかた」がわかるで！</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="bg-white/20 hover:bg-white/35 text-white rounded-full p-1.5 transition-colors cursor-pointer"
            id="kuku-close-btn"
          >
            <X size={20} />
          </button>
        </div>

        {/* Quick Dan Filters / Highlights */}
        <div className="bg-amber-50/50 p-2 border-b border-amber-100 flex flex-wrap gap-1 sm:gap-2 items-center justify-center shrink-0">
          <span className="text-[10px] sm:text-xs font-black text-amber-800">だんをハイライト:</span>
          <button
            onClick={() => setHighlightDan(null)}
            className={`px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold border transition-all cursor-pointer ${
              highlightDan === null
                ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            ぜんぶ
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((dan) => (
            <button
              key={dan}
              onClick={() => setHighlightDan(dan === highlightDan ? null : dan)}
              className={`px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-[10px] sm:text-xs font-bold border transition-all cursor-pointer ${
                highlightDan === dan
                  ? `${DAN_HEADER_COLORS[dan]} shadow-sm scale-105`
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {dan}の段
            </button>
          ))}
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-auto p-2 sm:p-4 bg-slate-50 flex flex-col items-center justify-start">
          <div className="w-full max-w-3xl border-2 border-slate-200 rounded-2xl bg-white p-2 shadow-sm overflow-x-auto">
            <table className="w-full border-collapse min-w-[500px]">
              <thead>
                <tr>
                  {/* Empty top-left cell */}
                  <th className="border border-slate-200 p-1 bg-slate-100 text-slate-500 text-[10px] sm:text-xs font-black w-10 h-10">
                    かける
                  </th>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                    <th
                      key={num}
                      className="border border-slate-200 p-1 bg-slate-100 text-slate-600 text-[10px] sm:text-xs font-black w-12 text-center"
                    >
                      × {num}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((x) => (
                  <tr key={x} className={highlightDan !== null && highlightDan !== x ? 'opacity-40 transition-opacity' : 'transition-opacity'}>
                    {/* Row header (the Dan) */}
                    <td className={`border border-slate-200 p-1 text-center font-black text-xs sm:text-sm ${DAN_HEADER_COLORS[x]} w-10 h-10 rounded-l`}>
                      {x} の段
                    </td>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((y) => {
                      const isSelected = selectedCell?.x === x && selectedCell?.y === y;
                      return (
                        <td
                          key={y}
                          onClick={() => handleCellClick(x, y)}
                          className={`border border-slate-200 p-1 text-center transition-all cursor-pointer relative ${
                            isSelected
                              ? 'bg-amber-400 text-white font-extrabold scale-105 z-10 shadow-md border-amber-500'
                              : DAN_COLORS[x]
                          }`}
                        >
                          <div className="flex flex-col items-center justify-center">
                            <span className="text-[9px] opacity-75 font-medium">{x}×{y}</span>
                            <span className="text-xs sm:text-sm font-extrabold">{x * y}</span>
                          </div>
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 text-[10px]">✨</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Interactive display area */}
          <div className="w-full max-w-3xl mt-4">
            <AnimatePresence mode="wait">
              {selectedCell ? (
                <motion.div
                  key={currentKey}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-4xl">🐱</span>
                    <div>
                      <div className="flex items-baseline space-x-2">
                        <span className="text-2xl sm:text-3xl font-black text-amber-950">
                          {selectedCell.x} × {selectedCell.y} ＝ {selectedCell.x * selectedCell.y}
                        </span>
                      </div>
                      <p className="text-sm sm:text-base font-bold text-amber-700 bg-white px-3 py-1 rounded-full border border-amber-200 mt-1.5 flex items-center space-x-1.5">
                        <Volume2 size={16} />
                        <span>よみかた：<b>{currentPronunciation}</b></span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-center sm:text-right bg-white px-4 py-2.5 rounded-xl border border-amber-100 max-w-xs shrink-0">
                    <p className="text-xs text-slate-500 font-extrabold">もふりんのアドバイス</p>
                    <p className="text-xs text-slate-800 font-bold mt-1 leading-relaxed">
                      「{selectedCell.x}が{selectedCell.y}こで、ぜんぶで{selectedCell.x * selectedCell.y}や！頭の中でリンゴをならべてみてな！」
                    </p>
                  </div>
                </motion.div>
              ) : (
                <div className="bg-slate-100 border border-slate-200 text-slate-500 p-4 rounded-2xl text-center text-xs font-bold leading-relaxed">
                  <p>上の表の数字をクリックしてみてね！</p>
                  <p className="text-[10px] text-slate-400 mt-1">「よみかた（ににんがし、など）」と、もふりんからのヒントがここに出るよ！</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Footer info */}
        <div className="bg-slate-100 p-3 text-center border-t border-slate-200 text-[10px] sm:text-xs font-bold text-slate-500 shrink-0">
          <span>※ 九九を覚えるときは、声にだして「よみかた」を何度もとなえるのが一番のちかみちやで！🗣️</span>
        </div>
      </motion.div>
    </motion.div>
  );
};
