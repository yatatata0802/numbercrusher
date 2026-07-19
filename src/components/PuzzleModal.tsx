/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Trophy, HelpCircle, Eye, EyeOff, LayoutGrid, RotateCw, AlertTriangle, Check, ShieldAlert } from 'lucide-react';
import { gameAudio } from '../audio';

interface PuzzleData {
  id: string;
  name: string;
  image: string;
  description: string;
  completePraise: string;
}

const PUZZLES: PuzzleData[] = [
  {
    id: "1",
    name: "もふりんと魔法のプリンセススイーツ",
    image: "/src/assets/images/mofurin_princess_dream_1784423589505.jpg",
    description: "キラキラのクラウンをつけたもふりんが、お菓子のお城でいちごたっぷりのティーパーティー！魔法みたいに可愛くて甘い世界や！",
    completePraise: "もふりん「きゅいきゅい！プリンセスみたいにキラキラなひらめきや！甘くておいしい魔法のスイーツを、いっしょにめしあがれ！🍰✨」",
  },
  {
    id: "2",
    name: "宇宙のひらめきジャーニー",
    image: "/src/assets/images/puzzle_space_journey_1784352218719.jpg",
    description: "宇宙飛行士になったもふりんが、キラキラ輝く星の海や数字のトッピング惑星を大冒険しとるで！",
    completePraise: "もふりん「きゅいきゅい！宇宙の果てまで星空みたいにピカピカなひらめきが届いたで！君は銀河一のきらきら天才や！🌟」",
  },
  {
    id: "3",
    name: "もふもふの森のさくらピクニック",
    image: "/src/assets/images/puzzle_forest_picnic_1784352231559.jpg",
    description: "満開のサクラの木の下で、ふわふわの動物たちとあまーいケーキやいちごを食べる、幸せいっぱいのピクニック！",
    completePraise: "パパ「なんて綺麗なんや！サクラの花びらみたいに、素晴らしいひらめきが頭の中で満開に咲き誇っとるな！🌸」",
  },
];

type Difficulty = 'easy' | 'hard' | 'master';

interface PuzzleModalProps {
  puzzlePiecesCount: number;
  correctAnswersSinceLastPiece: number;
  puzzleInventories: {
    [puzzleId: string]: {
      unlockedPieces: number[];
      placedPieces: number[];
    };
  };
  onUsePiece: (puzzleId: string) => void;
  onPlacePiece: (puzzleId: string, pieceIndex: number) => void;
  onClose: () => void;
  onCompleteReward: (puzzleId: string) => void;
}

// Generates real, alternating interlocking jigsaw cuts dynamically for N x N grids
const generateJigsawSVGPath = (size: number) => {
  let path = "";
  const canvasWidth = 300;
  
  // Vertical interlocking lines
  for (let c = 1; c < size; c++) {
    const x = (c / size) * canvasWidth;
    path += ` M ${x},0`;
    for (let r = 0; r < size; r++) {
      const y1 = (r / size) * canvasWidth;
      const y2 = ((r + 1) / size) * canvasWidth;
      const ym = (y1 + y2) / 2;
      const rDir = ((r + c) % 2 === 0) ? 1 : -1;
      // Adjust curve dimensions based on grid size density
      const dVal = size === 3 ? 12 : size === 4 ? 9 : 7;
      const curveW1 = size === 3 ? 8 : size === 4 ? 6 : 4;
      const curveW2 = size === 3 ? 12 : size === 4 ? 9 : 7;
      
      path += ` L ${x},${ym - dVal} C ${x + curveW1 * rDir},${ym - dVal} ${x + curveW2 * rDir},${ym - dVal / 2} ${x + curveW2 * rDir},${ym} C ${x + curveW2 * rDir},${ym + dVal / 2} ${x + curveW1 * rDir},${ym + dVal} ${x},${ym + dVal} L ${x},${y2}`;
    }
  }
  
  // Horizontal interlocking lines
  for (let r = 1; r < size; r++) {
    const y = (r / size) * canvasWidth;
    path += ` M 0,${y}`;
    for (let c = 0; c < size; c++) {
      const x1 = (c / size) * canvasWidth;
      const x2 = ((c + 1) / size) * canvasWidth;
      const xm = (x1 + x2) / 2;
      const cDir = ((r + c) % 2 === 0) ? 1 : -1;
      const dVal = size === 3 ? 12 : size === 4 ? 9 : 7;
      const curveH1 = size === 3 ? 8 : size === 4 ? 6 : 4;
      const curveH2 = size === 3 ? 12 : size === 4 ? 9 : 7;
      
      path += ` L ${xm - dVal},${y} C ${xm - dVal},${y + curveH1 * cDir} ${xm - dVal / 2},${y + curveH2 * cDir} ${xm},${y + curveH2 * cDir} C ${xm + dVal / 2},${y + curveH2 * cDir} ${xm + dVal},${y + curveH1 * cDir} ${xm + dVal},${y} L ${x2},${y}`;
    }
  }
  
  return path;
};

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  puzzlePiecesCount,
  correctAnswersSinceLastPiece,
  puzzleInventories,
  onUsePiece,
  onPlacePiece,
  onClose,
  onCompleteReward,
}) => {
  const [selectedPuzzleId, setSelectedPuzzleId] = useState<string>("1");
  const [selectedTrayPiece, setSelectedTrayPiece] = useState<number | null>(null);
  const [showHint, setShowHint] = useState<boolean>(true);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [celebratingComplete, setCelebratingComplete] = useState<boolean>(false);
  const [errorCellIndex, setErrorCellIndex] = useState<number | null>(null);
  
  // Custom speech bubbles for Mofurin puzzle commentary
  const [mofurinBubble, setMofurinBubble] = useState<string>("好きなパズルを選んで組み立てよう！算数を解くとピースが手に入るで！🌟");

  // Grid Size is now fixed to 4x4 (16 pieces) for maximum realistic puzzle engagement
  const gridSize = 4;

  // Difficulty states loaded from localstorage
  const [difficulty, setDifficulty] = useState<Difficulty>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kuku-puzzle-difficulty');
      if (saved === 'easy' || saved === 'hard' || saved === 'master') {
        return saved;
      }
    }
    return 'hard'; // default to hard for more interesting real puzzle
  });

  // Track rotational state (0, 90, 180, 270) of unlocked pieces in the tray or on grid
  const [pieceRotations, setPieceRotations] = useState<{ [pieceIdx: number]: number }>({});

  // Dynamic inventory lookup based on selected puzzle and grid size
  const getActiveInventory = () => {
    const inventoryKey = selectedPuzzleId + "_" + gridSize;
    const inv = puzzleInventories[inventoryKey];
    return inv || { unlockedPieces: [], placedPieces: [] };
  };

  const activeInventory = getActiveInventory();
  const currentPuzzle = PUZZLES.find((p) => p.id === selectedPuzzleId) || PUZZLES[0];
  const totalPieces = gridSize * gridSize;

  // Check if current puzzle is completed
  const isCompleted = activeInventory.placedPieces.length === totalPieces;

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

  // Initialize and persist rotations for unlocked/unplaced pieces
  useEffect(() => {
    setPieceRotations((prev) => {
      const next = { ...prev };
      activeInventory.unlockedPieces.forEach((pIdx) => {
        if (activeInventory.placedPieces.includes(pIdx)) {
          // Placed pieces are always correctly upright (0 deg)
          next[pIdx] = 0;
        } else if (next[pIdx] === undefined) {
          if (difficulty === 'easy') {
            next[pIdx] = 0;
          } else {
            // Randomize starting rotation for hard/master: 90, 180, 270 deg
            const angles = [90, 180, 270];
            next[pIdx] = angles[Math.floor(Math.random() * angles.length)];
          }
        }
      });
      return next;
    });
  }, [selectedPuzzleId, gridSize, activeInventory.unlockedPieces, activeInventory.placedPieces, difficulty]);

  // Handle tactile wood block tap rotation audio
  const playRotateAudio = () => {
    if (typeof window === 'undefined') return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } else {
        gameAudio.playSuccess();
      }
    } catch {
      gameAudio.playSuccess();
    }
  };

  // Render a puzzle piece style dynamically based on dynamic grid coordinates
  const renderPieceStyle = (index: number) => {
    const row = Math.floor(index / gridSize);
    const col = index % gridSize;
    const xPercent = gridSize > 1 ? (col * 100) / (gridSize - 1) : 0;
    const yPercent = gridSize > 1 ? (row * 100) / (gridSize - 1) : 0;

    return {
      backgroundImage: `url(${currentPuzzle.image})`,
      backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
      backgroundPosition: `${xPercent}% ${yPercent}%`,
    };
  };

  // Unplaced pieces are unlocked but NOT placed
  const trayPieces = activeInventory.unlockedPieces.filter(
    (pIdx) => !activeInventory.placedPieces.includes(pIdx)
  );

  const handleDrawPiece = () => {
    if (puzzlePiecesCount <= 0) return;
    
    const lockedPool = Array.from({ length: totalPieces }, (_, i) => i).filter(
      (idx) => !activeInventory.unlockedPieces.includes(idx) && !activeInventory.placedPieces.includes(idx)
    );

    if (lockedPool.length === 0) {
      setMofurinBubble("この分割数のパズルピースは、もうぜんぶ集まっとるで！完成を目指そう！🎯");
      return;
    }

    onUsePiece(selectedPuzzleId + "_" + gridSize);
    gameAudio.playSuccess();
    setSelectedTrayPiece(null);
    setMofurinBubble("新しいピースを取り出したで！トレイからえらんで、ボードにはめてな！🎨");
  };

  // Rotate selected piece in the tray by 90 degrees
  const handleRotatePiece = (pIdx: number) => {
    playRotateAudio();
    setPieceRotations((prev) => {
      const currentRot = prev[pIdx] || 0;
      const nextRot = (currentRot + 90) % 360;
      return {
        ...prev,
        [pIdx]: nextRot,
      };
    });
    setMofurinBubble(`ピースをくるっと回転したで！ 向きはぴったり合うかな？ 🔄`);
  };

  const handleCellClick = (cellIndex: number) => {
    if (isCompleted) return;

    // If piece is already placed in this cell, do nothing
    if (activeInventory.placedPieces.includes(cellIndex)) {
      setMofurinBubble("そこはもうピッタリはまっとる場所やで！✨");
      return;
    }

    // If a piece is selected from the tray
    if (selectedTrayPiece !== null) {
      if (selectedTrayPiece === cellIndex) {
        // Checking the rotation (must be 0 degrees to slot in correctly)
        const rot = pieceRotations[selectedTrayPiece] || 0;
        if (rot % 360 === 0) {
          // Success! Placement and orientation matches
          onPlacePiece(selectedPuzzleId + "_" + gridSize, cellIndex);
          setSelectedTrayPiece(null);
          gameAudio.playSuccess();
          setMofurinBubble("ピッタリはまったで！その調子や、めちゃくちゃ気持ちええな！🎉");

          // Check if this was the last piece
          const nextPlaced = [...activeInventory.placedPieces, cellIndex];
          if (nextPlaced.length === totalPieces) {
            setCelebratingComplete(true);
            gameAudio.playLevelUp();
            onCompleteReward(selectedPuzzleId + "_" + gridSize);
          }
        } else {
          // Correct location, but WRONG orientation
          gameAudio.playFailure();
          setErrorCellIndex(cellIndex);
          setMofurinBubble("おっ！場所は合ってるけど、向きがちがうみたいや！ピースをクリックするか回転ボタンで向きを合わせてな！🔄");
          setTimeout(() => setErrorCellIndex(null), 500);
        }
      } else {
        // Mismatch of cell placement
        gameAudio.playFailure();
        setErrorCellIndex(cellIndex);
        setMofurinBubble("あれれ？そこはちがう場所みたいやな！ピースの絵柄をよく見てみてな！🔍");
        setTimeout(() => setErrorCellIndex(null), 500);
      }
    } else {
      setMofurinBubble("まずはトレイ（右側）からはめたいピースを選んでな！👆");
    }
  };

  const changeDifficulty = (newDiff: Difficulty) => {
    setDifficulty(newDiff);
    localStorage.setItem('kuku-puzzle-difficulty', newDiff);
    gameAudio.playSuccess();

    // Reset rotations based on new difficulty
    setPieceRotations((prev) => {
      const next = { ...prev };
      activeInventory.unlockedPieces.forEach((pIdx) => {
        if (activeInventory.placedPieces.includes(pIdx)) {
          next[pIdx] = 0;
        } else {
          if (newDiff === 'easy') {
            next[pIdx] = 0;
          } else {
            // Re-scramble orientation
            const angles = [90, 180, 270];
            next[pIdx] = angles[Math.floor(Math.random() * angles.length)];
          }
        }
      });
      return next;
    });

    if (newDiff === 'easy') {
      setMofurinBubble("難易度を「かんたん」にしたで！すべてのピースが最初から正しい向き（0度）になるよ！🟢");
    } else if (newDiff === 'hard') {
      setMofurinBubble("難易度を「むずかしい」にしたで！ピースを「回転」させて正しい向きにしてはめてな！🔥");
    } else {
      setMofurinBubble("難易度を「たつじん」にしたで！ピースが回っている上に、うすい下絵（見本）が見えなくなるで！👀");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 select-none"
      id="puzzle-modal-overlay"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="bg-white border-4 border-indigo-400 rounded-3xl w-full max-w-5xl h-[95vh] sm:h-[90vh] flex flex-col shadow-2xl overflow-hidden relative"
        id="puzzle-modal-container"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700 p-3 sm:p-4 flex justify-between items-center text-white shrink-0">
          <div className="flex items-center space-x-2.5">
            <span className="text-2xl sm:text-3xl animate-pulse">🧩</span>
            <div>
              <h2 className="text-base sm:text-xl font-black tracking-tight flex items-center gap-1.5">
                もふりんのリアル立体パズル工房
                <span className="bg-yellow-400 text-slate-900 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider">PREMIUM</span>
              </h2>
              <p className="text-[10px] sm:text-xs text-indigo-100">
                ピースを回転させて、本格的なマルチ分割パズルを完成させよう！
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowHelp(!showHelp)}
              className="bg-white/20 hover:bg-white/35 text-white rounded-full p-1.5 transition-colors cursor-pointer"
              title="あそびかた"
              id="puzzle-help-btn"
            >
              <HelpCircle size={18} />
            </button>
            <button
              onClick={onClose}
              className="bg-white/20 hover:bg-white/35 text-white rounded-full p-1.5 transition-colors cursor-pointer"
              id="puzzle-close-btn"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Info & Settings Strip */}
        <div className="bg-indigo-50/90 p-3 sm:p-4 border-b border-indigo-100 flex flex-col xl:flex-row justify-between items-center gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-indigo-600 text-white rounded-2xl px-3.5 py-1.5 text-xs font-black shadow-sm flex items-center space-x-1.5">
              <span>手持ちのピース:</span>
              <span className="text-sm font-black bg-white/20 px-2 py-0.5 rounded-md">{puzzlePiecesCount}</span>
              <span>枚 🧩</span>
            </div>
            
            <div className="text-indigo-700 text-[11px] font-bold bg-white border border-indigo-200 rounded-full px-3 py-1 flex items-center space-x-1">
              <span>次のピースまで:</span>
              <span className="text-indigo-950 font-black">{correctAnswersSinceLastPiece}</span>
              <span className="text-slate-300">/</span>
              <span>10 問正解</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Premium Difficulty Selector */}
            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <span className="text-[10px] font-black text-slate-500 px-2">難易度:</span>
              <button
                onClick={() => changeDifficulty('easy')}
                className={`px-2.5 py-1 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center space-x-1 ${
                  difficulty === 'easy'
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {difficulty === 'easy' && <Check size={11} />}
                <span>かんたん</span>
              </button>
              <button
                onClick={() => changeDifficulty('hard')}
                className={`px-2.5 py-1 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center space-x-1 ${
                  difficulty === 'hard'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {difficulty === 'hard' && <Check size={11} />}
                <span>むずかしい</span>
              </button>
              <button
                onClick={() => changeDifficulty('master')}
                className={`px-2.5 py-1 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center space-x-1 ${
                  difficulty === 'master'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {difficulty === 'master' && <ShieldAlert size={11} />}
                <span>たつじん</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 bg-slate-50">
          
          {/* Left Panel: Puzzle Library (28%) */}
          <div className="w-full lg:w-[28%] border-r border-indigo-100 p-3 sm:p-4 overflow-y-auto flex lg:flex-col gap-2.5 shrink-0 bg-white">
            <h3 className="hidden lg:block text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1">
              パズルギャラリー
            </h3>
            
            {PUZZLES.map((puzzle, idx) => {
              const invKey = puzzle.id + "_" + gridSize;
              const inv = puzzleInventories[invKey];
              const currentInv = inv || { unlockedPieces: [], placedPieces: [] };
              const solvedCount = currentInv.placedPieces.length;
              const completed = solvedCount === totalPieces;

              const isUnlocked = idx === 0 || (() => {
                const prevPuzzle = PUZZLES[idx - 1];
                const prevInvKey = prevPuzzle.id + "_" + gridSize;
                const prevInv = puzzleInventories[prevInvKey];
                const activePrevInv = prevInv || { unlockedPieces: [], placedPieces: [] };
                return activePrevInv.placedPieces.length === totalPieces;
              })();

              return (
                <button
                  key={puzzle.id}
                  disabled={!isUnlocked}
                  onClick={() => {
                    if (!isUnlocked) {
                      gameAudio.playFailure();
                      return;
                    }
                    setSelectedPuzzleId(puzzle.id);
                    setSelectedTrayPiece(null);
                    setCelebratingComplete(false);
                    gameAudio.playSuccess();
                  }}
                  className={`w-full text-left p-3 rounded-2xl border-2 transition-all flex items-center space-x-3 ${
                    !isUnlocked
                      ? 'bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed'
                      : selectedPuzzleId === puzzle.id
                      ? 'bg-indigo-50/50 border-indigo-500 shadow-sm scale-[1.01] cursor-pointer'
                      : 'bg-white hover:bg-slate-50 border-slate-200 cursor-pointer'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl overflow-hidden shrink-0 flex items-center justify-center border relative ${
                    !isUnlocked
                      ? 'bg-slate-200 border-slate-300 text-slate-400'
                      : 'bg-indigo-100 border-indigo-200'
                  }`}>
                    {!isUnlocked ? (
                      <span className="text-lg">🔒</span>
                    ) : solvedCount > 0 ? (
                      <img
                        src={puzzle.image}
                        alt="thumbnail"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-xl">❔</span>
                    )}
                    {completed && (
                      <span className="absolute -top-1 -right-1 text-sm">👑</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-black truncate leading-tight mb-1 ${
                      !isUnlocked ? 'text-slate-400' : 'text-slate-800'
                    }`}>
                      {isUnlocked ? puzzle.name : `パズル ${idx + 1} (ロック中)`}
                    </p>
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                      <span>
                        {!isUnlocked 
                          ? `前のパズルを解いてね` 
                          : completed 
                          ? '🎉 かんせい！' 
                          : '組み立て中'
                        }
                      </span>
                      {isUnlocked && (
                        <span className="text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-md font-mono font-black">
                          {solvedCount}/{totalPieces}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Mofurin Guide Character Area inside Left Panel */}
            <div className="hidden lg:flex flex-col bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3.5 mt-auto">
              <div className="flex items-center space-x-2 mb-2">
                <span className="text-2xl animate-bounce">🐹</span>
                <span className="text-xs font-black text-indigo-900">もふりんのアドバイス</span>
              </div>
              <p className="text-[11px] text-indigo-950 font-bold leading-relaxed bg-white border border-indigo-100/50 rounded-xl p-2.5 shadow-xs relative">
                {mofurinBubble}
                <span className="absolute left-4 -bottom-1.5 w-3 h-3 bg-white border-r border-b border-indigo-100/50 rotate-45"></span>
              </p>
            </div>
          </div>

          {/* Right Panel: Active Puzzle Board (72%) */}
          <div className="flex-1 flex flex-col p-3 sm:p-4 overflow-y-auto min-h-0 items-center justify-center bg-slate-50/50">
            <AnimatePresence mode="wait">
              {showHelp ? (
                <motion.div
                  key="help-view"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-indigo-50 p-6 rounded-2xl max-w-lg border border-indigo-200 flex flex-col space-y-4"
                >
                  <div className="flex items-center space-x-2 text-indigo-700">
                    <Trophy size={20} />
                    <h3 className="font-extrabold text-base">本格ジグソーパズルのあそびかた</h3>
                  </div>
                  <ul className="text-xs text-indigo-900 list-decimal list-inside space-y-2.5 leading-relaxed">
                    <li>算数パズルを解いて正解を<b>10個</b>出すと、パズルピースが 1 つもらえます！</li>
                    <li>
                      画面上の<b>「ピースを1枚取り出す」</b>ボタンを押して、手持ちトレイに呼び出しましょう。
                    </li>
                    <li>
                      パズルは <b>4x4の16ピース</b> で、ちょうどいい難易度になっているよ！
                    </li>
                    <li>
                      難易度<b>「むずかしい」以上</b>では、ピースの向きがバラバラになっています！
                    </li>
                    <li>
                      トレイのピースを<b>タップして選んでから、右下の「90度回す」ボタン</b>を押すか、<b>ピース自体をタップ</b>して正しい向きに回してください。
                    </li>
                    <li>
                      正しい向き（0度）に回した状態で、左のボードの<b>「正しいマス目」</b>をクリックするとカチッとはまります！
                    </li>
                    <li>
                      <b>「たつじん」</b>モードでは、下地となる見本画像が表示されません！ピースの絵柄のみを頼りに組み立ててください！
                    </li>
                  </ul>
                  <button
                    onClick={() => setShowHelp(false)}
                    className="w-full bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl py-2 text-xs font-bold transition-all mt-2 cursor-pointer"
                  >
                    わかった、挑戦する！
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="puzzle-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full max-w-4xl flex flex-col items-center"
                >
                  {/* Current Puzzle Info Header */}
                  <div className="text-center mb-3 sm:mb-4 max-w-md">
                    <h3 className="text-base sm:text-lg font-black text-indigo-900 flex items-center justify-center gap-1.5">
                      <span>{currentPuzzle.name}</span>
                      <span className="text-indigo-600 text-sm font-black">({gridSize}×{gridSize}分割)</span>
                      {isCompleted && <span className="text-yellow-500 font-extrabold">👑かんせい！</span>}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-slate-500 mt-1 leading-relaxed">
                      {currentPuzzle.description}
                    </p>
                  </div>

                  {/* Puzzle Workspace layout */}
                  <div className="w-full flex flex-col md:flex-row items-center md:items-start justify-center gap-5 md:gap-8">
                    
                    {/* Dynamic Grid (Stage) */}
                    <div className="flex flex-col items-center">
                      <div
                        className="w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] bg-slate-300 border-4 border-slate-700 rounded-3xl grid gap-0 overflow-hidden shadow-xl relative"
                        style={{
                          aspectRatio: "1/1",
                          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                        }}
                      >
                        {/* Realistic Interlocking Jigsaw SVG Cut Overlay */}
                        <svg viewBox="0 0 300 300" className="absolute inset-0 w-full h-full pointer-events-none z-10">
                          {/* Inner bevel overlay shadows */}
                          <path
                            d={generateJigsawSVGPath(gridSize)}
                            fill="none"
                            stroke="rgba(0,0,0,0.22)"
                            strokeWidth="2.8"
                            transform="translate(0, 1.2)"
                          />
                          {/* Top surface light embossed edge */}
                          <path
                            d={generateJigsawSVGPath(gridSize)}
                            fill="none"
                            stroke="rgba(255,255,255,0.45)"
                            strokeWidth="1.8"
                          />
                        </svg>

                        {Array.from({ length: totalPieces }, (_, i) => i).map((index) => {
                          const isPlaced = activeInventory.placedPieces.includes(index);
                          const isError = errorCellIndex === index;
                          const showImageGuide = difficulty !== 'master' && showHint;

                          return (
                            <div
                              key={index}
                              onClick={() => handleCellClick(index)}
                              className={`relative cursor-pointer transition-all border border-slate-700/10 overflow-hidden flex items-center justify-center ${
                                isPlaced ? 'cursor-default bg-slate-900' : 'hover:bg-indigo-100/30 bg-slate-100'
                              } ${isError ? 'bg-red-200 animate-shake' : ''}`}
                            >
                              {/* If placed, render the puzzle piece upright */}
                              {isPlaced && (
                                <div
                                  className="w-full h-full border border-white/10"
                                  style={renderPieceStyle(index)}
                                />
                              )}

                              {/* If NOT placed, but guide overlay is enabled */}
                              {!isPlaced && showImageGuide && (
                                <div
                                  className="absolute inset-0 opacity-15 filter grayscale contrast-125 border border-white/5"
                                  style={renderPieceStyle(index)}
                                />
                              )}

                              {/* Coordinate helper inside grid if not placed */}
                              {!isPlaced && (
                                <span className="absolute text-[10px] text-slate-400 font-extrabold select-none bg-white/70 px-1.5 py-0.5 rounded-full shadow-2xs">
                                  {index + 1}
                                </span>
                              )}

                              {/* Error visual feedback */}
                              {isError && (
                                <div className="absolute inset-0 bg-red-500/25 flex items-center justify-center z-20">
                                  <span className="text-red-600 text-sm font-black animate-ping">❌</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Display / Guide overlay controls (Hidden on Master mode) */}
                      {difficulty !== 'master' && !isCompleted && (
                        <button
                          onClick={() => {
                            setShowHint(!showHint);
                            gameAudio.playSuccess();
                          }}
                          className={`mt-3 flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-[11px] font-black border cursor-pointer select-none transition-all ${
                            showHint
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                              : 'bg-white border-slate-300 text-slate-500'
                          }`}
                        >
                          {showHint ? <Eye size={12} /> : <EyeOff size={12} />}
                          <span>見本をすかす: {showHint ? 'ON' : 'OFF'}</span>
                        </button>
                      )}

                      {/* Master Mode Badge Indicator */}
                      {difficulty === 'master' && !isCompleted && (
                        <div className="mt-3 bg-indigo-900/10 border border-indigo-900/10 text-indigo-950 font-black text-[10px] px-3.5 py-1.5 rounded-full flex items-center gap-1.5">
                          <ShieldAlert size={12} className="text-purple-600" />
                          <span>たつじんモード：見本ガイドが非表示や！</span>
                        </div>
                      )}
                    </div>

                    {/* Tray and Unlocked pieces (Controls Panel) */}
                    <div className="flex-1 w-full max-w-sm flex flex-col space-y-3.5">
                      <div className="bg-white border-2 border-slate-200 rounded-3xl p-4 flex flex-col space-y-3.5 shadow-sm">
                        
                        {/* Title Tray */}
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-black text-slate-600 flex items-center space-x-1">
                            <LayoutGrid size={13} className="text-indigo-500" />
                            <span>手持ちのピース（トレイ）</span>
                          </h4>
                          <span className="text-[10px] text-slate-400 font-extrabold">
                            {trayPieces.length}枚 / {totalPieces}枚中
                          </span>
                        </div>

                        {/* Interactive Tray Piece Grid */}
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl min-h-[110px] p-2.5 flex flex-wrap gap-2 items-center justify-center">
                          {trayPieces.length === 0 ? (
                            <div className="text-center p-3 text-slate-400">
                              <p className="text-xs font-black leading-relaxed">
                                トレイが空っぽや！<br />
                                下のボタンからピースを取り出そう！
                              </p>
                            </div>
                          ) : (
                            trayPieces.map((pIdx) => {
                              const rot = pieceRotations[pIdx] || 0;
                              const isSel = selectedTrayPiece === pIdx;

                              return (
                                <motion.button
                                  key={pIdx}
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => {
                                    setSelectedTrayPiece(selectedTrayPiece === pIdx ? null : pIdx);
                                    gameAudio.playSuccess();
                                  }}
                                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shadow-md cursor-pointer transition-all relative ${
                                    isSel
                                      ? 'ring-4 ring-pink-500 ring-offset-1 scale-102 border-2 border-transparent'
                                      : 'border-2 border-white hover:border-indigo-300'
                                  }`}
                                  style={{
                                    transform: `rotate(${rot}deg)`,
                                  }}
                                >
                                  {/* Render puzzle segment image content */}
                                  <div className="w-full h-full" style={renderPieceStyle(pIdx)} />
                                  
                                  {/* Fixed floating non-rotating Badge to show piece identifier */}
                                  <div 
                                    className="absolute bottom-0 right-0 bg-indigo-600/90 text-white text-[8px] font-black px-1.5 py-0.5 rounded-tl shadow-xs select-none"
                                    style={{
                                      transform: `rotate(${-rot}deg)`,
                                    }}
                                  >
                                    #{pIdx + 1}
                                  </div>
                                </motion.button>
                              );
                            })
                          )}
                        </div>

                        {/* Rotation & Action Control Area */}
                        {selectedTrayPiece !== null && (
                          <div className="bg-pink-50/55 border border-pink-100 p-3 rounded-2xl text-[11px] font-bold leading-relaxed flex flex-col space-y-2.5">
                            <div className="flex items-start space-x-2">
                              <span className="text-sm mt-0.5">💡</span>
                              <div>
                                <span>えらんだピース: <b>#{selectedTrayPiece + 1}番</b></span>
                                {difficulty !== 'easy' && (
                                  <p className="text-pink-600 mt-0.5">
                                    向きがずれていると、正しくはまりません！ピースを回転ボタンか直接タップで回してな！
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Rotation buttons */}
                            <div className="flex gap-1.5 w-full">
                              <button
                                onClick={() => handleRotatePiece(selectedTrayPiece)}
                                className="flex-1 bg-gradient-to-b from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white text-xs font-black py-2 rounded-xl transition-all shadow-sm flex items-center justify-center space-x-1.5 cursor-pointer scale-102"
                              >
                                <RotateCw size={12} className="animate-spin-slow" />
                                <span>右に90度回す ↻</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Draw New Piece Action */}
                        <div className="pt-1.5">
                          <button
                            onClick={handleDrawPiece}
                            disabled={puzzlePiecesCount <= 0 || activeInventory.unlockedPieces.length + activeInventory.placedPieces.length >= totalPieces}
                            className={`w-full py-3 rounded-2xl text-xs font-black transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-md border-b-4 ${
                              puzzlePiecesCount > 0 && activeInventory.unlockedPieces.length + activeInventory.placedPieces.length < totalPieces
                                ? 'bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white border-indigo-800 active:border-b-2 active:translate-y-0.5'
                                : 'bg-slate-100 text-slate-400 border-slate-300 cursor-not-allowed'
                            }`}
                          >
                            <span>🧩</span>
                            <span>
                              {activeInventory.unlockedPieces.length + activeInventory.placedPieces.length >= totalPieces
                                ? '全ピース取り出し完了！'
                                : `ピースを1枚取り出す（手持ち:${puzzlePiecesCount}）`}
                            </span>
                          </button>
                          {puzzlePiecesCount === 0 && !isCompleted && (
                            <p className="text-[10px] text-center font-bold text-slate-400 mt-2">
                              算数を解くと、正解を10問つくるたびにピースがふえるで！
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Display Mofurin Speech in Mobile underneath board */}
                      <div className="lg:hidden bg-indigo-50/80 border border-indigo-100 rounded-2xl p-3 flex items-center space-x-2">
                        <span className="text-xl animate-bounce">🐹</span>
                        <p className="text-[10px] text-indigo-950 font-bold leading-relaxed flex-1">
                          {mofurinBubble}
                        </p>
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>

        {/* Full-Screen Celebrating Success Overlay */}
        <AnimatePresence>
          {celebratingComplete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-indigo-950/90 backdrop-blur-md z-50 flex flex-col items-center justify-center text-center p-4"
            >
              <motion.div
                initial={{ scale: 0.8, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.8, y: 50 }}
                className="bg-white border-8 border-yellow-400 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative"
              >
                {/* Sparkling effects */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-6xl animate-bounce">
                  👑
                </div>
                <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
                  <div className="absolute top-10 left-10 text-3xl animate-ping">✨</div>
                  <div className="absolute bottom-10 right-10 text-3xl animate-ping delay-300">✨</div>
                  <div className="absolute top-20 right-10 text-2xl animate-bounce">🎉</div>
                  <div className="absolute bottom-20 left-10 text-2xl animate-bounce delay-150">🎨</div>
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-indigo-900 mt-2">
                  パズルかんせい！！おめでとう！🎉
                </h2>
                <p className="text-indigo-600 text-xs font-black mt-1">({gridSize}×{gridSize}分割パズルを見事にクリア！)</p>
                
                <div className="w-40 h-40 sm:w-48 sm:h-48 mx-auto my-4 rounded-2xl border-4 border-yellow-300 overflow-hidden shadow-md">
                  <img
                    src={currentPuzzle.image}
                    alt="completed"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="bg-indigo-50 p-4 rounded-xl text-left border border-indigo-100 mb-4">
                  <p className="text-indigo-950 font-black text-xs leading-relaxed">
                    {currentPuzzle.completePraise}
                  </p>
                </div>

                {selectedPuzzleId !== "3" && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black py-2.5 px-3 rounded-lg mb-4 flex items-center justify-center space-x-1.5 shadow-sm">
                    <span>✨ おめでとう！つぎの新しいパズルが開放されたで！ 🧩</span>
                  </div>
                )}

                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs font-bold py-2 rounded-lg mb-6 flex items-center justify-center space-x-1.5">
                  <Sparkles size={14} />
                  <span>パズル完成ボーナス： <b>＋100 EXP</b> をゲットしたで！</span>
                </div>

                <button
                  onClick={() => {
                    setCelebratingComplete(false);
                    gameAudio.playSuccess();
                    
                    // Automatically switch to the next puzzle if available
                    const currentIdx = PUZZLES.findIndex(p => p.id === selectedPuzzleId);
                    if (currentIdx !== -1 && currentIdx < PUZZLES.length - 1) {
                      setSelectedPuzzleId(PUZZLES[currentIdx + 1].id);
                    }
                  }}
                  className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-500 hover:to-amber-600 text-white font-black py-3 rounded-2xl text-sm transition-all shadow-md transform hover:scale-102 cursor-pointer border-b-4 border-amber-700 active:border-b-0 active:translate-y-1"
                >
                  パズルギャラリーにもどる！
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};
