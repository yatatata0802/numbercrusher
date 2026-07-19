/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Volume2,
  VolumeX,
  Trophy,
  BookOpen,
  HelpCircle,
  RefreshCw,
  ArrowRight,
  Sparkles,
  Flame,
  Gamepad2,
  CheckCircle2,
  Info,
  Clock,
  Zap
} from 'lucide-react';

import { GameMode, Tile, SaveData, MofurinState, BookEntry } from './types';
import { KANSAI_PRAISES, BOOK_ITEMS, CHALLENGE_PROBLEMS } from './data';
import { gameAudio } from './audio';
import { Mofurin } from './components/Mofurin';
import { DictionaryModal } from './components/DictionaryModal';
import { GachaModal } from './components/GachaModal';
import { PuzzleModal } from './components/PuzzleModal';
import { KukuTableModal, KUKU_PRONUNCIATIONS } from './components/KukuTableModal';

const DEFAULT_SAVE_DATA: SaveData = {
  level: 1,
  exp: 0,
  unlockedBookIds: [1, 2, 3, 4, 5], // Start with 5 starter items
  dailyStreak: 1,
  lastPlayDate: '',
  highScore: 0,
  totalAnswers: 0,
  totalPlayTime: 0,
  audioMuted: false,
  gachaTickets: 0,
};

const PAPA_MESSAGES = [
  "算数は楽しんだもん勝ちや！一歩ずつゆっくり進もうな！👨",
  "今日もがんばっとるな！パパ、めっちゃ誇らしいわ！✨",
  "間違えてもええんやで。それは頭がかしこくなっとる証拠や！👍",
  "モフリンを時々つついて遊んであげてな。可愛いなぁ。🐾",
  "100種類のお宝、パパも一緒に集めたいなぁ！がんばろ！🌈",
  "数字を塊（グループ）で見るのが、計算のコツやで！💡",
  "3×8＝24、4×6＝24、色んな作り方があるの面白いなぁ！🍰",
  "しんどくなったら、いつでもお茶飲んで休憩しような！🍵"
];

export default function App() {
  // --- STATE DECLARATIONS ---
  const [level, setLevel] = useState(1);
  const [exp, setExp] = useState(0);
  const [unlockedBookIds, setUnlockedBookIds] = useState<number[]>([1, 2, 3, 4, 5]);
  const [dailyStreak, setDailyStreak] = useState(1);
  const [highScore, setHighScore] = useState(0);
  const [totalAnswers, setTotalAnswers] = useState(0);
  const [totalPlayTime, setTotalPlayTime] = useState(0);
  const [audioMuted, setAudioMuted] = useState(false);

  const [mode, setMode] = useState<GameMode>('multiplication');
  const [targetNumber, setTargetNumber] = useState<number>(24);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selectedItems, setSelectedItems] = useState<{ id: string; value: number }[]>([]);
  const [combo, setCombo] = useState<number>(0);
  const [keyboardIndex, setKeyboardIndex] = useState<number>(0); // 0-15 representing grid position
  const [noMistakeStreak, setNoMistakeStreak] = useState<number>(0);

  // Mascot state
  const [mofurinState, setMofurinState] = useState<MofurinState>('idle');
  const [mofurinSpeech, setMofurinSpeech] = useState<string>('はろー！今日も一緒に数字をクラッシュしようや！');
  const [papaMessage, setPapaMessage] = useState<string>(PAPA_MESSAGES[0]);

  // Modals & UI overlays
  const [showDictionary, setShowDictionary] = useState<boolean>(false);
  const [showGacha, setShowGacha] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [shakeGrid, setShakeGrid] = useState<boolean>(false);

  // Boss Mode specifics
  const [bossTimeLeft, setBossTimeLeft] = useState<number>(15);
  const [bossActive, setBossActive] = useState<boolean>(false);
  const [bossScore, setBossScore] = useState<number>(0);

  // Challenge Mode specifics
  const [challengeIndex, setChallengeIndex] = useState<number>(0);
  const [showChallengeSuccess, setShowChallengeSuccess] = useState<boolean>(false);

  // Puzzle Mode specifics
  const [puzzlePiecesCount, setPuzzlePiecesCount] = useState<number>(0);
  const [correctAnswersSinceLastPiece, setCorrectAnswersSinceLastPiece] = useState<number>(0);
  const [gachaTickets, setGachaTickets] = useState<number>(0);
  const [puzzleInventories, setPuzzleInventories] = useState<{
    [puzzleId: string]: { unlockedPieces: number[]; placedPieces: number[] };
  }>({
    "1": { unlockedPieces: [], placedPieces: [] },
    "2": { unlockedPieces: [], placedPieces: [] },
    "3": { unlockedPieces: [], placedPieces: [] },
  });
  const [showPuzzle, setShowPuzzle] = useState<boolean>(false);

  // Kuku specific states
  const [selectedKukuDan, setSelectedKukuDan] = useState<number | 'all'>('all');
  const [showKukuTable, setShowKukuTable] = useState<boolean>(false);

  // Ref tracking total time in interval
  const totalPlayTimeRef = useRef(totalPlayTime);
  totalPlayTimeRef.current = totalPlayTime;

  // --- SAVE & LOAD ENGINE ---
  useEffect(() => {
    try {
      const saved = localStorage.getItem('number_crusher_save_v1');
      const todayStr = new Date().toISOString().split('T')[0];

      if (saved) {
        const parsed: SaveData = JSON.parse(saved);
        setLevel(parsed.level || 1);
        setExp(parsed.exp || 0);
        setUnlockedBookIds(parsed.unlockedBookIds || [1, 2, 3, 4, 5]);
        setHighScore(parsed.highScore || 0);
        setTotalAnswers(parsed.totalAnswers || 0);
        setTotalPlayTime(parsed.totalPlayTime || 0);
        setAudioMuted(parsed.audioMuted || false);
        gameAudio.setMute(parsed.audioMuted || false);
        setPuzzlePiecesCount(parsed.puzzlePiecesCount || 0);
        setCorrectAnswersSinceLastPiece(parsed.correctAnswersSinceLastPiece || 0);
        setGachaTickets(parsed.gachaTickets || 0);
        if (parsed.puzzleInventories) {
          setPuzzleInventories(parsed.puzzleInventories);
        }

        // Daily Streak logic
        if (parsed.lastPlayDate) {
          const lastDate = new Date(parsed.lastPlayDate);
          const todayDate = new Date(todayStr);
          const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
          const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays === 1) {
            // Logged in exactly next day
            const newStreak = (parsed.dailyStreak || 0) + 1;
            setDailyStreak(newStreak);
            setMofurinSpeech(`すごいやん！２日連続プレイや！連続 ${newStreak} 日目やで！`);
          } else if (diffDays > 1) {
            // Streak broken
            setDailyStreak(1);
          } else {
            // Same day
            setDailyStreak(parsed.dailyStreak || 1);
          }
        } else {
          setDailyStreak(1);
        }
      } else {
        // Fresh save initialization
        const initialSave: SaveData = {
          ...DEFAULT_SAVE_DATA,
          lastPlayDate: todayStr,
        };
        localStorage.setItem('number_crusher_save_v1', JSON.stringify(initialSave));
      }
    } catch (e) {
      console.error("Save load error", e);
    }
  }, []);

  const saveGame = useCallback((
    updatedLevel: number,
    updatedExp: number,
    updatedBookIds: number[],
    updatedAnswers: number,
    updatedHighScore: number,
    updatedPiecesCount?: number,
    updatedAnswersSinceLastPiece?: number,
    updatedInventories?: { [puzzleId: string]: { unlockedPieces: number[]; placedPieces: number[] } },
    updatedGachaTickets?: number
  ) => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const data: SaveData = {
        level: updatedLevel,
        exp: updatedExp,
        unlockedBookIds: updatedBookIds,
        dailyStreak,
        lastPlayDate: todayStr,
        highScore: updatedHighScore,
        totalAnswers: updatedAnswers,
        totalPlayTime: totalPlayTimeRef.current,
        audioMuted,
        puzzlePiecesCount: updatedPiecesCount !== undefined ? updatedPiecesCount : puzzlePiecesCount,
        correctAnswersSinceLastPiece: updatedAnswersSinceLastPiece !== undefined ? updatedAnswersSinceLastPiece : correctAnswersSinceLastPiece,
        puzzleInventories: updatedInventories !== undefined ? updatedInventories : puzzleInventories,
        gachaTickets: updatedGachaTickets !== undefined ? updatedGachaTickets : gachaTickets,
      };
      localStorage.setItem('number_crusher_save_v1', JSON.stringify(data));
    } catch (e) {
      console.error("Save error", e);
    }
  }, [dailyStreak, audioMuted, puzzlePiecesCount, correctAnswersSinceLastPiece, puzzleInventories, gachaTickets]);

  // Track play time clock
  useEffect(() => {
    const timer = setInterval(() => {
      setTotalPlayTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Periodic Papa Messages
  useEffect(() => {
    const interval = setInterval(() => {
      const msg = PAPA_MESSAGES[Math.floor(Math.random() * PAPA_MESSAGES.length)];
      setPapaMessage(msg);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Toggle Mute Audio
  const toggleMute = () => {
    const newMute = !audioMuted;
    setAudioMuted(newMute);
    gameAudio.setMute(newMute);
    // Trigger tiny test sound if unmuting
    if (!newMute) {
      gameAudio.playSuccess();
    }
  };

  // --- PUZZLE GRID GENERATION ENGINE ---
  const generatePuzzleGrid = useCallback((currentMode: GameMode, target: number, dan: number | 'all' = 'all', challengeIdx: number = 0) => {
    // We now arrange numbers strictly from 1 to 9 in a 3x3 layout for a seamless, fast-tempo Kuku learning flow!
    const gridTiles: Tile[] = [];
    for (let i = 1; i <= 9; i++) {
      gridTiles.push({
        id: `tile-${i}`,
        value: i,
        isSelected: false,
        isMatched: false,
        row: Math.floor((i - 1) / 3),
        col: (i - 1) % 3,
      });
    }
    setTiles(gridTiles);
    setSelectedItems([]);
  }, []);

  // --- DYNAMIC TARGET NUMBER SELECTOR ---
  const selectNewTarget = useCallback((currentMode: GameMode, dan: number | 'all' = 'all') => {
    if (currentMode === 'challenge') {
      const problem = CHALLENGE_PROBLEMS[challengeIndex];
      setTargetNumber(problem.target);
      return problem.target;
    }

    let targetCandidates: number[] = [];
    if (currentMode === 'addition') {
      targetCandidates = [10, 12, 14, 15, 16, 18, 20, 22, 24, 25, 26, 28, 30, 32, 35, 36, 40];
    } else if (currentMode === 'multiplication') {
      if (dan === 'all') {
        // All multiplication combinations strictly within 1-9 (Kuku product table)
        targetCandidates = [
          4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30, 32, 35, 36, 40, 42, 45, 48, 49, 54, 56, 63, 64, 72, 81
        ];
      } else {
        // Specific Dan targets (dan * 1 to dan * 9)
        targetCandidates = [];
        for (let i = 1; i <= 9; i++) {
          targetCandidates.push(dan * i);
        }
      }
    } else if (currentMode === 'mix') {
      targetCandidates = [10, 12, 14, 15, 16, 18, 20, 24, 28, 30, 32, 35, 36, 40, 42, 45, 48, 54, 56, 63, 64, 72, 80, 81];
    } else if (currentMode === 'boss') {
      targetCandidates = [49, 54, 56, 63, 64, 72, 81];
    }

    const nextTarget = targetCandidates[Math.floor(Math.random() * targetCandidates.length)] || 24;
    setTargetNumber(nextTarget);
    return nextTarget;
  }, [challengeIndex]);

  // Initialize Game on Mode Change
  useEffect(() => {
    const nextTarget = selectNewTarget(mode, selectedKukuDan);
    generatePuzzleGrid(mode, nextTarget, selectedKukuDan, challengeIndex);
    setSelectedItems([]);
    setCombo(0);
    setNoMistakeStreak(0);
    setMofurinState('idle');

    if (mode === 'boss') {
      setBossActive(true);
      setBossTimeLeft(15);
      setBossScore(0);
      setMofurinSpeech('ひぇぇ！ボス戦突入や！制限時間15秒！急いでお宝をクラッシュするんや！⚡');
      gameAudio.playBossWarning();
    } else {
      setBossActive(false);
      if (mode === 'challenge') {
        const prob = CHALLENGE_PROBLEMS[challengeIndex];
        setMofurinSpeech(prob.mofurinHint);
      } else {
        if (mode === 'multiplication') {
          if (selectedKukuDan === 'all') {
            setMofurinSpeech('九九（かけ算）モードやで！２つのタイルをかけてターゲットにするんや！右上からいつでも「九九ひょう」が見られるで！📊');
          } else {
            setMofurinSpeech(`「${selectedKukuDan}の段」をとっくん中やで！${selectedKukuDan}が入った組み合わせをみつけてクラッシュや！🔥`);
          }
        } else {
          setMofurinSpeech('お好きなモードで計算してな！何秒で解けるかな？');
        }
      }
    }
  }, [mode, challengeIndex, generatePuzzleGrid, selectNewTarget, selectedKukuDan]);

  // Boss Mode countdown interval
  useEffect(() => {
    if (!bossActive) return;
    const interval = setInterval(() => {
      setBossTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setBossActive(false);
          // Boss end evaluation
          setMofurinState('happy');
          const praise = `ボス戦終了や！ ${bossScore} 個クラッシュできたな！すごい頑張りやで！`;
          setMofurinSpeech(praise);
          setMode('multiplication'); // Revert to multiplication
          return 0;
        }
        if (prev === 4) {
          gameAudio.playBossWarning(); // Warning click
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [bossActive, bossScore]);

  // --- HINT ENGINE (SPACEBAR) ---
  const triggerHint = useCallback(() => {
    setMofurinState('thinking');
    
    if (mode === 'challenge') {
      const prob = CHALLENGE_PROBLEMS[challengeIndex];
      setMofurinSpeech(prob.mofurinHint);
      return;
    }

    // Programmatically check if there are matches in current grid!
    let foundHint = false;
    
    if (mode === 'addition' || mode === 'mix') {
      // Find two numbers in 1-9 that add up to target
      for (let i = 1; i <= 9; i++) {
        const j = targetNumber - i;
        if (j >= 1 && j <= 9) {
          setMofurinSpeech(`ひらめいた！ [${i}] と [${j}] を「たし算」すると ${targetNumber} になるで！`);
          foundHint = true;
          break;
        }
      }
    }

    if (!foundHint && (mode === 'multiplication' || mode === 'mix' || mode === 'boss')) {
      // Find two numbers in 1-9 that multiply to target
      for (let i = 1; i <= 9; i++) {
        if (targetNumber % i === 0) {
          const j = targetNumber / i;
          if (j >= 1 && j <= 9) {
            let pron = KUKU_PRONUNCIATIONS[`${i}x${j}`] || KUKU_PRONUNCIATIONS[`${j}x${i}`] || '';
            const pronSuffix = pron ? `（よみ：${pron}）` : '';
            setMofurinSpeech(`ひらめいた！ [${i}] と [${j}] を「かけ算」すると ${targetNumber} になるで！${pronSuffix}`);
            foundHint = true;
            break;
          }
        }
      }
    }

    if (!foundHint) {
      setMofurinSpeech(`うーん、1から9のかけ算では ${targetNumber} は作れへんみたいやな！クリアボタン（右上のマーク🌀）を押してやりなおしてみよ！`);
    }
  }, [tiles, targetNumber, mode, challengeIndex]);

  // --- SELECTION TOGGLER ---
  const toggleTileSelection = (tileId: string) => {
    // If the tile is matched, skip
    const targetTile = tiles.find((t) => t.id === tileId);
    if (!targetTile || targetTile.isMatched) return;

    setMofurinState('idle');

    // Add to selectedItems (limit to 5 numbers)
    setSelectedItems((prev) => {
      if (prev.length >= 5) {
        setMofurinSpeech('数字は５つまでしか選べへんで！');
        return prev;
      }
      const newId = `sel-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
      return [...prev, { id: newId, value: targetTile.value }];
    });
  };

  const handleRemoveSelectedItem = (id: string) => {
    gameAudio.playSuccess();
    setSelectedItems((prev) => prev.filter((item) => item.id !== id));
  };

  // --- ARITHMETIC RESOLVER ---
  const handleCalculate = (operator: '+' | '×') => {
    if (selectedItems.length < 2) {
      setMofurinSpeech('数字を２つ以上えらんでな！');
      setMofurinState('thinking');
      return;
    }

    const values = selectedItems.map((t) => t.value);

    let result = 0;
    let formulaStr = '';

    if (operator === '+') {
      result = values.reduce((sum, v) => sum + v, 0);
      formulaStr = values.join(' ＋ ');
    } else {
      result = values.reduce((prod, v) => prod * v, 1);
      formulaStr = values.join(' × ');
    }

    if (result === targetNumber) {
      // --- SUCCESS ROUTINE ---
      const nextCombo = combo + 1;
      const nextStreak = noMistakeStreak + 1;
      setCombo(nextCombo);
      setNoMistakeStreak(nextStreak);

      // Play sound: Combo increments pitch
      if (nextCombo > 1) {
        gameAudio.playCombo(nextCombo);
      } else {
        gameAudio.playSuccess();
      }

      setMofurinState('happy');
      // Kansai dialect praise selection
      const randomPraise = KANSAI_PRAISES[Math.floor(Math.random() * KANSAI_PRAISES.length)];
      setMofurinSpeech(`「${formulaStr} ＝ ${targetNumber}！」\n${randomPraise}`);

      // Calculate EXP Reward
      let gainedExp = 10 + (nextCombo - 1) * 5;
      if (nextStreak > 0 && nextStreak % 5 === 0) {
        gainedExp += 20;
        setMofurinSpeech(`「${formulaStr} ＝ ${targetNumber}！」\nノーミス５連続達成や！ボーナス＋20EXPやで！🎉`);
      }

      // Add to Total answers solved
      const nextTotalAnswers = totalAnswers + 1;
      setTotalAnswers(nextTotalAnswers);

      let nextAnswersSinceLastPiece = correctAnswersSinceLastPiece + 1;
      let nextPiecesCount = puzzlePiecesCount;
      if (nextAnswersSinceLastPiece >= 10) {
        nextAnswersSinceLastPiece = 0;
        nextPiecesCount += 1;
        setMofurinSpeech(`「${formulaStr} ＝ ${targetNumber}！」\nやったーー！！正解10回達成や！パズルのピース🧩を1枚ゲットしたで！`);
      }
      setCorrectAnswersSinceLastPiece(nextAnswersSinceLastPiece);
      setPuzzlePiecesCount(nextPiecesCount);

      // Evaluate new high score if boss mode
      let nextHighScore = highScore;
      if (mode === 'boss') {
        const nextBossScore = bossScore + 1;
        setBossScore(nextBossScore);
        if (nextBossScore > highScore) {
          nextHighScore = nextBossScore;
          setHighScore(nextHighScore);
        }
      }

      // Set matches in grid for animations
      setTiles((prev) =>
        prev.map((t) => (values.includes(t.value) ? { ...t, isMatched: true, isSelected: false } : t))
      );
      setSelectedItems([]);

      // Process LEVEL UP trigger
      let nextLevel = level;
      let nextExp = exp + gainedExp;
      let nextGachaTickets = gachaTickets;

      if (nextExp >= 100) {
        nextLevel += 1;
        nextExp = nextExp - 100;
        nextGachaTickets += 1;
        setMofurinSpeech(`「${formulaStr} ＝ ${targetNumber}！」\nレベル ${nextLevel} にレベルアップや！🎉\nガチャチケット🎁を1枚もらったで！`);
        setMofurinState('levelUp');
        gameAudio.playLevelUp();
      }

      // Clear isMatched back to normal, set next target and save (300ms fast tempo)
      setTimeout(() => {
        setTiles((prev) => prev.map((t) => ({ ...t, isMatched: false, isSelected: false })));

        // Setup next target & save state
        if (mode === 'challenge') {
          setShowChallengeSuccess(true);
        } else {
          const nextTarget = selectNewTarget(mode, selectedKukuDan);
          generatePuzzleGrid(mode, nextTarget, selectedKukuDan, challengeIndex);
        }

        // Save
        setLevel(nextLevel);
        setExp(nextExp);
        setGachaTickets(nextGachaTickets);
        saveGame(nextLevel, nextExp, unlockedBookIds, nextTotalAnswers, nextHighScore, nextPiecesCount, nextAnswersSinceLastPiece, undefined, nextGachaTickets);

      }, 450);

    } else {
      // --- FAILURE ROUTINE ---
      gameAudio.playFailure();
      setMofurinState('sad');
      setMofurinSpeech(`「${formulaStr} ＝ ${result}」やな！\nおっと、ターゲットは ${targetNumber} やで！おしい！もう一回やってみよ！`);
      setCombo(0);
      setNoMistakeStreak(0);
      setShakeGrid(true);
      setTimeout(() => setShakeGrid(false), 500);

      // Deselect tiles
      setTiles((prev) => prev.map((t) => ({ ...t, isSelected: false })));
      setSelectedItems([]);
    }
  };

  // --- MANUAL SHUFFLE ---
  const handleShuffle = () => {
    gameAudio.playSuccess();
    setMofurinState('thinking');
    setMofurinSpeech('せんたくした数字をぜんぶクリア（リセット）するで！やりなおしてな！🌀');
    setSelectedItems([]);
    setTiles((prev) => prev.map((t) => ({ ...t, isSelected: false, isMatched: false })));
  };

  // --- GACHA COLLECTION CALLBACK ---
  const handleUnlockGachaItem = (item: BookEntry) => {
    const nextList = [...unlockedBookIds, item.id];
    setUnlockedBookIds(nextList);
    saveGame(level, exp, nextList, totalAnswers, highScore, puzzlePiecesCount, correctAnswersSinceLastPiece, puzzleInventories, gachaTickets);
  };

  const handleSpinGacha = () => {
    setGachaTickets((prev) => {
      const next = Math.max(0, prev - 1);
      saveGame(level, exp, unlockedBookIds, totalAnswers, highScore, puzzlePiecesCount, correctAnswersSinceLastPiece, puzzleInventories, next);
      return next;
    });
  };

  // --- PUZZLE INTERACTION CALLBACKS ---
  const handleUsePuzzlePiece = (puzzleId: string) => {
    if (puzzlePiecesCount <= 0) return;

    const currentInv = puzzleInventories[puzzleId] || { unlockedPieces: [], placedPieces: [] };
    const parts = puzzleId.split('_');
    const gridSize = parts.length > 1 ? parseInt(parts[1], 10) : 3;
    const totalPieces = gridSize * gridSize;

    const lockedPool = Array.from({ length: totalPieces }, (_, i) => i).filter(
      (idx) => !currentInv.unlockedPieces.includes(idx) && !currentInv.placedPieces.includes(idx)
    );

    if (lockedPool.length === 0) return;

    const randomPieceIdx = lockedPool[Math.floor(Math.random() * lockedPool.length)];
    const updatedUnlocked = [...currentInv.unlockedPieces, randomPieceIdx];
    const updatedInventories = {
      ...puzzleInventories,
      [puzzleId]: {
        ...currentInv,
        unlockedPieces: updatedUnlocked,
      },
    };

    const nextPiecesCount = puzzlePiecesCount - 1;
    setPuzzlePiecesCount(nextPiecesCount);
    setPuzzleInventories(updatedInventories);
    saveGame(level, exp, unlockedBookIds, totalAnswers, highScore, nextPiecesCount, correctAnswersSinceLastPiece, updatedInventories);
  };

  const handlePlacePuzzlePiece = (puzzleId: string, pieceIndex: number) => {
    const currentInv = puzzleInventories[puzzleId] || { unlockedPieces: [], placedPieces: [] };
    if (currentInv.placedPieces.includes(pieceIndex)) return;

    const updatedPlaced = [...currentInv.placedPieces, pieceIndex];
    const updatedInventories = {
      ...puzzleInventories,
      [puzzleId]: {
        ...currentInv,
        placedPieces: updatedPlaced,
      },
    };

    setPuzzleInventories(updatedInventories);
    saveGame(level, exp, unlockedBookIds, totalAnswers, highScore, puzzlePiecesCount, correctAnswersSinceLastPiece, updatedInventories);
  };

  const handleCompletePuzzleReward = (puzzleId: string) => {
    let nextLevel = level;
    let nextExp = exp + 100; // Complete bonus: +100 EXP
    let levelUps = 0;

    if (nextExp >= 100) {
      levelUps = Math.floor(nextExp / 100);
      nextLevel += levelUps;
      nextExp = nextExp % 100;
    }

    // Award level up tickets + 1 extra puzzle complete bonus ticket!
    const bonusTickets = levelUps + 1;
    const nextGachaTickets = gachaTickets + bonusTickets;

    setLevel(nextLevel);
    setExp(nextExp);
    setGachaTickets(nextGachaTickets);

    setMofurinState('levelUp');
    setMofurinSpeech(`パズル完成おめでとう！！🧩✨\n完成ボーナスとしてガチャチケット🎁を 【${bonusTickets}枚】 プレゼントしたで！合計 ${nextGachaTickets}枚 になったで！`);
    gameAudio.playLevelUp();

    saveGame(nextLevel, nextExp, unlockedBookIds, totalAnswers, highScore, puzzlePiecesCount, correctAnswersSinceLastPiece, puzzleInventories, nextGachaTickets);
  };

  // --- KEYBOARD PITCH GRID CONTROL ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not trigger keyboard controls if modals are open
      if (showDictionary || showGacha || showHelp) return;

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setKeyboardIndex((prev) => (prev >= 3 ? prev - 3 : prev + 6));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setKeyboardIndex((prev) => (prev < 6 ? prev + 3 : prev - 6));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setKeyboardIndex((prev) => (prev % 3 > 0 ? prev - 1 : prev + 2));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setKeyboardIndex((prev) => (prev % 3 < 2 ? prev + 1 : prev - 2));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        // Toggle selection on current focused item
        const sorted = [...tiles].sort((a, b) => {
          const idxA = a.row * 3 + a.col;
          const idxB = b.row * 3 + b.col;
          return idxA - idxB;
        });
        const focusedTile = sorted[keyboardIndex];
        if (focusedTile) {
          toggleTileSelection(focusedTile.id);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        triggerHint();
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setShowDictionary(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedItems([]);
        setTiles((prev) => prev.map((t) => ({ ...t, isSelected: false })));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tiles, keyboardIndex, showDictionary, showGacha, showHelp, triggerHint]);

  // Determine current keyboard focused tile id
  const getFocusedTileId = () => {
    const sorted = [...tiles].sort((a, b) => {
      const idxA = a.row * 3 + a.col;
      const idxB = b.row * 3 + b.col;
      return idxA - idxB;
    });
    return sorted[keyboardIndex]?.id;
  };

  const focusedTileId = getFocusedTileId();

  return (
    <div
      className="w-screen h-screen overflow-hidden bg-gradient-to-b from-purple-100 via-pink-50 to-indigo-100 flex flex-col justify-between p-2 sm:p-4 text-slate-800 font-sans relative"
      id="game-main-viewport"
    >
      {/* Background visual sparkles */}
      <div className="absolute inset-0 bg-radial-gradient from-transparent to-pink-200/20 pointer-events-none" />

      {/* --- TOP MENU NAVIGATION BAR --- */}
      <header className="flex justify-between items-center bg-white/80 backdrop-blur-md rounded-2xl px-4 py-2 border-2 border-pink-200 shadow-sm shrink-0 z-20">
        <div className="flex items-center space-x-3">
          <span className="text-2xl font-black bg-gradient-to-r from-pink-500 to-indigo-600 bg-clip-text text-transparent">
            ナンバー・クラッシャー
          </span>
          <span className="hidden sm:inline-block bg-pink-100 text-pink-700 text-[10px] font-black rounded-full px-2.5 py-0.5 border border-pink-200 uppercase">
            ひらめき図鑑の大冒険
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          {/* Audio toggle */}
          <button
            onClick={toggleMute}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer border border-slate-200 transition-colors"
            title="音量をきりかえ"
          >
            {audioMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {/* Help Modal toggle */}
          <button
            onClick={() => {
              setShowHelp(true);
              gameAudio.playSuccess();
            }}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer border border-slate-200 transition-colors"
            title="あそびかた"
          >
            <HelpCircle size={18} />
          </button>

          {/* Dictionary open */}
          <button
            onClick={() => {
              setShowDictionary(true);
              gameAudio.playSuccess();
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-black text-xs cursor-pointer shadow-sm shadow-pink-200 transition-all border border-pink-600"
            id="open-dictionary-btn"
          >
            <BookOpen size={14} />
            <span>ひらめき図鑑 ({unlockedBookIds.length})</span>
          </button>

          {/* Gacha ticket notification */}
          {gachaTickets > 0 && (
            <button
              onClick={() => {
                setShowGacha(true);
                gameAudio.playSuccess();
              }}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white font-black text-xs cursor-pointer shadow-sm shadow-amber-200 border border-amber-600 transition-all hover:scale-105 active:scale-95 shrink-0 animate-bounce"
              id="open-gacha-btn"
            >
              <span className="text-sm">🎁</span>
              <span>ガチャひく！ ({gachaTickets})</span>
            </button>
          )}

          {/* Puzzle open */}
          <button
            onClick={() => {
              setShowPuzzle(true);
              gameAudio.playSuccess();
            }}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-black text-xs cursor-pointer shadow-sm shadow-indigo-200 transition-all border border-indigo-600"
            id="open-puzzle-btn"
          >
            <span className="text-sm">🧩</span>
            <span>パズル工房 {puzzlePiecesCount > 0 ? `(${puzzlePiecesCount})` : ''}</span>
          </button>

          {/* Kuku Table open */}
          <button
            onClick={() => {
              setShowKukuTable(true);
              gameAudio.playSuccess();
            }}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs cursor-pointer shadow-sm shadow-amber-200 border border-amber-600 transition-all hover:scale-105 active:scale-95 shrink-0"
            id="open-kuku-btn"
          >
            <span className="text-sm">📊</span>
            <span>九九ひょう</span>
          </button>
        </div>
      </header>

      {/* --- MAIN GAME LAYOUT GRID --- */}
      <main className="flex-1 my-3 flex gap-4 min-h-0 overflow-hidden relative">
        
        {/* --- LEFT SIDEBAR (30% Width) --- */}
        <section className="w-[30%] flex flex-col gap-3 min-w-[240px] max-w-[320px]" id="left-sidebar-panel">
          {/* Level and RPG Stats Card */}
          <div className="bg-white border-3 border-pink-300 rounded-3xl p-3 shadow-md flex flex-col justify-between shrink-0 relative">
            <div className="flex justify-between items-center mb-1.5">
              <div className="flex items-center space-x-1.5">
                <Trophy size={18} className="text-yellow-500 fill-yellow-200" />
                <span className="text-sm font-black text-indigo-900">ひらめきLv.{level}</span>
              </div>
              <div className="flex items-center space-x-1 text-pink-600 font-extrabold text-xs">
                <Flame size={14} className="fill-pink-200" />
                <span>{dailyStreak}日連続！</span>
              </div>
            </div>

            {/* EXP Progress Gauge */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-bold">
                <span>次のレベルまで</span>
                <span>{exp} / 100 EXP</span>
              </div>
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200 p-0.5 shadow-inner">
                <motion.div
                  animate={{ width: `${exp}%` }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-500 h-full rounded-full"
                />
              </div>
            </div>

            {/* Mini Total Stats */}
            <div className="flex justify-between items-center border-t border-slate-100 pt-2 mt-2 text-[10px] text-slate-500 font-bold">
              <span>クラッシュした数: <span className="text-indigo-600 text-xs font-black">{totalAnswers}</span></span>
              <span>ハイスコア: <span className="text-pink-600 text-xs font-black">{highScore}</span></span>
            </div>
          </div>

          {/* GIANT TARGET NUMBER DISPLAY */}
          <div className="flex-1 bg-gradient-to-b from-indigo-900 to-slate-900 rounded-3xl p-4 shadow-xl border-3 border-indigo-950 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[160px]">
            {/* Ambient Background Grid pattern in targets */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

            <span className="text-[10px] text-indigo-300 font-black uppercase tracking-widest bg-indigo-950/40 px-3 py-1 rounded-full border border-indigo-800/60 shadow-sm mb-1 z-10">
              {mode === 'boss' ? '👿 ボス・ターゲット' : '🎯 ターゲットナンバー'}
            </span>

            {/* Giant display */}
            <motion.h1
              key={targetNumber}
              initial={{ scale: 0.6, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 10 }}
              className={`text-6xl sm:text-7xl font-black leading-none tracking-tight my-1 filter drop-shadow-md z-10 ${
                mode === 'boss'
                  ? 'text-red-400 animate-pulse'
                  : 'bg-gradient-to-r from-yellow-300 via-amber-200 to-pink-300 bg-clip-text text-transparent'
              }`}
            >
              {targetNumber}
            </motion.h1>

            {/* Combo tag */}
            {combo > 0 && (
              <motion.div
                key={`combo-${combo}`}
                initial={{ scale: 0.5, y: 10 }}
                animate={{ scale: 1.1, y: 0 }}
                className="bg-yellow-400 border border-yellow-500 text-indigo-950 text-[10px] font-black rounded-full px-3 py-0.5 mt-1 shadow-md flex items-center space-x-1 z-10 animate-bounce"
              >
                <span>🔥 {combo} コンボ達成！</span>
              </motion.div>
            )}

            {/* Custom Game Mode Indicator Pill */}
            <div className="absolute bottom-2 left-2 right-2 bg-indigo-950/60 p-1.5 rounded-xl border border-indigo-800 flex items-center justify-between text-[9px] text-indigo-200 z-10">
              <span className="font-bold flex items-center gap-1">
                <Gamepad2 size={10} />
                <span>モード:</span>
              </span>
              <span className="font-extrabold text-white px-2 py-0.5 rounded-md bg-indigo-800 uppercase tracking-wide">
                {mode === 'addition' && 'たし算'}
                {mode === 'multiplication' && 'かけ算'}
                {mode === 'mix' && 'ミックス'}
                {mode === 'boss' && 'ボス戦'}
                {mode === 'challenge' && '開明問題'}
              </span>
            </div>
          </div>

          {/* DAD COMMENTARY CARD */}
          <div className="bg-pink-50 border-3 border-pink-200 rounded-3xl p-3 shrink-0 text-left relative flex flex-col justify-center">
            <span className="absolute -top-2.5 left-4 bg-pink-400 text-white text-[9px] font-black rounded-full px-2.5 py-0.5 border border-white">
              👨 パパからのメッセージ
            </span>
            <p className="text-[11px] font-bold text-slate-700 leading-normal pt-1.5">
              「{papaMessage}」
            </p>
          </div>
        </section>

        {/* --- CENTRAL PUZZLE AREA (55% Width) --- */}
        <section className="flex-1 flex flex-col gap-3 min-w-0" id="center-puzzle-panel">
          
          {/* Mode Tabs Selector */}
          <nav className="bg-white/80 p-1 border-2 border-pink-200 rounded-2xl flex justify-between items-center gap-1 shrink-0 shadow-sm z-10">
            {(['multiplication', 'challenge'] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setChallengeIndex(0);
                  gameAudio.playSuccess();
                }}
                className={`flex-1 text-center py-2 px-1 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  mode === m
                    ? 'bg-pink-500 text-white shadow-sm scale-[1.02]'
                    : 'text-indigo-900 hover:bg-pink-50'
                }`}
              >
                {m === 'multiplication' && '✖ かけ算'}
                {m === 'challenge' && '🎓 開明に挑戦'}
              </button>
            ))}

            {/* Boss trigger */}
            <button
              onClick={() => {
                setMode('boss');
                gameAudio.playSuccess();
              }}
              className={`px-3 py-2 rounded-xl text-xs font-black transition-all cursor-pointer border-2 ${
                mode === 'boss'
                  ? 'bg-red-500 text-white border-red-600 shadow-sm animate-pulse'
                  : 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200'
              }`}
            >
              😈 ボス
            </button>
          </nav>

          {/* Multiplication Dan Selector (Shown only in multiplication mode) */}
          {mode === 'multiplication' && (
            <div className="bg-amber-50/85 border-2 border-amber-200 rounded-2xl p-2.5 shrink-0 shadow-sm flex flex-col space-y-1.5" id="kuku-dan-selector">
              <div className="flex justify-between items-center px-1">
                <span className="text-xs font-black text-amber-900 flex items-center gap-1">
                  <span>🎯</span>
                  <span>れんしゅうする「九九のだん」をえらんでな：</span>
                </span>
                {selectedKukuDan !== 'all' && (
                  <span className="text-[10px] font-black text-amber-700 bg-white px-2 py-0.5 rounded-full border border-amber-100 animate-bounce">
                    {selectedKukuDan}の段をとっくん中！
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1 sm:gap-1.5 justify-center sm:justify-start">
                <button
                  onClick={() => {
                    setSelectedKukuDan('all');
                    gameAudio.playSuccess();
                  }}
                  className={`px-2.5 py-1 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                    selectedKukuDan === 'all'
                      ? 'bg-amber-500 text-white border-amber-600 shadow-sm scale-102 font-extrabold'
                      : 'bg-white text-amber-800 border-amber-200 hover:bg-amber-100/50'
                  }`}
                >
                  ぜんぶの段
                </button>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((dan) => (
                  <button
                    key={dan}
                    onClick={() => {
                      setSelectedKukuDan(dan);
                      gameAudio.playSuccess();
                    }}
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-center border ${
                      selectedKukuDan === dan
                        ? 'bg-orange-500 text-white border-orange-600 shadow-sm scale-105'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-orange-50'
                    }`}
                  >
                    {dan}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Game specifics overlay: Boss time or Challenge Problem Card */}
          {mode === 'boss' && (
            <div className="bg-red-500/10 border-2 border-red-400 rounded-2xl p-2.5 text-center shrink-0 flex justify-between items-center animate-pulse">
              <span className="text-xs font-black text-red-700 flex items-center gap-1">
                <Clock size={14} /> 制限時間
              </span>
              <span className="text-xl font-black text-red-600 tracking-wider">
                {bossTimeLeft} 秒
              </span>
              <span className="text-xs font-bold text-red-700">
                ボス得点: <span className="text-sm font-black text-red-600">{bossScore}</span>
              </span>
            </div>
          )}

          {mode === 'challenge' && (
            <div className="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-3 shrink-0 text-left shadow-sm">
              <div className="flex justify-between items-center mb-1">
                <span className="bg-indigo-600 text-white text-[9px] font-black rounded-full px-2.5 py-0.5 border border-indigo-700 flex items-center gap-1">
                  <CheckCircle2 size={10} />
                  <span>開明チャレンジ 問{challengeIndex + 1}</span>
                </span>
                <span className="text-[10px] text-slate-400 font-bold">全 12 問</span>
              </div>
              <p className="text-xs font-bold text-slate-700 leading-relaxed break-words whitespace-pre-line">
                {CHALLENGE_PROBLEMS[challengeIndex].question}
              </p>
            </div>
          )}

          {/* 3x3 NUMBERS PUZZLE AREA */}
          <div className="flex-1 bg-white border-3 border-indigo-200 rounded-3xl p-4 shadow-inner relative flex items-center justify-center min-h-[220px]">
            {/* Clear Button Float */}
            <button
              onClick={handleShuffle}
              className="absolute top-2 right-2 p-2 rounded-full bg-slate-100 hover:bg-indigo-50 border border-slate-200 text-slate-500 hover:text-indigo-600 transition-colors shadow-sm cursor-pointer z-10"
              title="クリア"
              id="shuffle-button-trigger"
            >
              <RefreshCw size={14} />
            </button>

            {/* The absolute Grid */}
            <motion.div
              animate={shakeGrid ? { x: [-10, 10, -10, 10, 0] } : {}}
              className="grid grid-cols-3 grid-rows-3 gap-3.5 w-full h-full max-w-[300px] max-h-[300px]"
              id="numbers-puzzle-grid"
            >
              {/* Ensure we display tiles according to row and col positions (3x3) */}
              {Array.from({ length: 9 }).map((_, index) => {
                const r = Math.floor(index / 3);
                const c = index % 3;
                const tile = tiles.find((t) => t.row === r && t.col === c);

                if (!tile) {
                  return (
                    <div
                      key={`empty-${r}-${c}`}
                      className="bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-100"
                    />
                  );
                }

                const isFocused = tile.id === focusedTileId;
                const selectCount = selectedItems.filter((item) => item.value === tile.value).length;
                const isSelected = selectCount > 0;

                return (
                  <motion.button
                    key={tile.id}
                    layoutId={tile.id}
                    onClick={() => toggleTileSelection(tile.id)}
                    whileHover={{ scale: tile.isMatched ? 1 : 1.05 }}
                    whileTap={{ scale: tile.isMatched ? 1 : 0.95 }}
                    className={`rounded-2xl border-2 flex flex-col items-center justify-center relative select-none font-sans transition-all h-full w-full ${
                      tile.isMatched
                        ? 'bg-slate-50 border-transparent text-slate-300 cursor-not-allowed scale-90'
                        : isSelected
                        ? 'bg-gradient-to-b from-pink-400 to-pink-500 border-pink-600 text-white font-black shadow-lg shadow-pink-200 ring-4 ring-pink-300'
                        : 'bg-gradient-to-b from-indigo-50 to-indigo-100 hover:from-white hover:to-indigo-50 border-indigo-200 text-indigo-900 font-extrabold shadow-sm'
                    } ${
                      isFocused && !tile.isMatched ? 'ring-3 ring-indigo-500 border-indigo-600 ring-offset-2' : ''
                    }`}
                  >
                    {/* Falling bubble layout */}
                    <span className="text-xl sm:text-2xl filter drop-shadow-xs font-mono font-black">
                      {tile.isMatched ? '✖' : tile.value}
                    </span>

                    {/* Count badge */}
                    {isSelected && !tile.isMatched && (
                      <motion.span
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute top-1 right-1 sm:top-2 sm:right-2 bg-yellow-400 border border-yellow-500 text-slate-900 font-black text-[9px] sm:text-xs rounded-full px-1.5 py-0.5 shadow-sm leading-none flex items-center justify-center min-w-[18px] h-[18px]"
                      >
                        {selectCount}
                      </motion.span>
                    )}
                  </motion.button>
                );
              })}
            </motion.div>
          </div>

          {/* OPERATOR AND FORMULA RESOLVER BAR */}
          <div className="bg-white/95 border-2 border-pink-200 rounded-2xl p-2.5 shrink-0 flex flex-col md:flex-row items-center justify-between gap-3 shadow-sm">
            {/* Selection Formula list */}
            <div className="flex items-center space-x-1.5 overflow-x-auto max-w-full py-1">
              {selectedItems.length > 0 ? (
                selectedItems.map((item, idx) => (
                  <React.Fragment key={item.id}>
                    {idx > 0 && <span className="text-slate-400 text-xs font-bold font-mono">?</span>}
                    <motion.button
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleRemoveSelectedItem(item.id)}
                      className="bg-pink-100 hover:bg-pink-200 border border-pink-200 hover:border-pink-300 text-pink-700 text-xs font-black rounded-lg px-2.5 py-1.5 relative cursor-pointer group flex items-center space-x-1.5 transition-colors"
                      title="クリックで削除"
                    >
                      <span>{item.value}</span>
                      <span className="text-[10px] text-pink-400 group-hover:text-pink-600">×</span>
                    </motion.button>
                  </React.Fragment>
                ))
              ) : (
                <span className="text-[11px] font-bold text-slate-400 pl-2">
                  数字をタップして、下のボタンで計算してみてな！
                </span>
              )}
            </div>

            {/* Formula Operator Action buttons */}
            <div className="flex space-x-2 shrink-0">
              <button
                onClick={() => handleCalculate('×')}
                disabled={selectedItems.length < 2}
                className={`px-6 py-2.5 rounded-xl text-xs font-black border flex items-center space-x-1 transition-all ${
                  selectedItems.length >= 2
                    ? 'bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 border-indigo-700 text-white cursor-pointer shadow-lg shadow-indigo-100 scale-102 hover:scale-[1.05]'
                    : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
                id="calculate-mul-btn"
              >
                <span>✖ かけ算でクラッシュ！</span>
              </button>
            </div>
          </div>

        </section>

        {/* --- RIGHT SIDEBAR (15% Width) --- */}
        <section className="w-[15%] flex flex-col items-center justify-between min-w-[120px] max-w-[160px]" id="right-sidebar-panel">
          {/* Mofurin character component */}
          <div className="flex-1 w-full flex items-end justify-center pb-4">
            <Mofurin
              state={mofurinState}
              speech={mofurinSpeech}
              onTap={() => {
                setMofurinState('happy');
                gameAudio.playSuccess();
                // Pick a new lovely statement
                const mofurinPhrases = [
                  "きゅいきゅい！算数の時間やで！",
                  "もふもふマッサージしてくれたら、ヒントあげちゃうかも？",
                  "スペースキー（Space）を押すと、計算のヒントを囁くで！",
                  "図鑑ボタン（D）を押すと、集めたお宝がぜんぶ見られるで！",
                  "パパからのプレゼント、いっぱい集めてな！"
                ];
                setMofurinSpeech(mofurinPhrases[Math.floor(Math.random() * mofurinPhrases.length)]);
                setTimeout(() => setMofurinState('idle'), 1500);
              }}
            />
          </div>

          {/* Action buttons guides */}
          <div className="w-full bg-slate-900/5 border border-slate-200 rounded-2xl p-2 shrink-0 text-center space-y-1">
            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">⌨️ キーボード操作</p>
            <div className="flex flex-col space-y-0.5 text-[9px] text-slate-600 font-bold text-left pl-1">
              <span>矢印キー: 移動</span>
              <span>Enter: 数字をえらぶ</span>
              <span>Space: ヒント</span>
              <span>Dキー: 図鑑をみる</span>
            </div>
          </div>
        </section>

      </main>

      {/* --- FOOTER COPYRIGHT AND CREDITS --- */}
      <footer className="text-center text-[10px] text-slate-400 font-medium shrink-0 pt-1 z-20">
        © 2026 ナンバー・クラッシャープロジェクト. すべてのひらめきを、子どもたちの明日の笑顔に。
      </footer>

      {/* --- MODALS & SCREEN OVERLAYS --- */}
      <AnimatePresence>
        {/* HELP / HOW TO PLAY MODAL */}
        {showHelp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none"
            onClick={() => setShowHelp(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 15 }}
              className="bg-white border-4 border-pink-400 rounded-3xl max-w-lg p-5 shadow-2xl relative text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-black text-indigo-950 mb-3 flex items-center gap-1">
                <Info size={18} className="text-pink-500" />
                あそびかた説明書 📖
              </h2>
              <div className="space-y-3 text-xs font-bold text-slate-600 leading-relaxed">
                <div>
                  <p className="text-pink-600 font-extrabold text-sm mb-0.5">⭐ 数字をクラッシュしよう！</p>
                  <p>４×４のマスにある数字をタップして、ターゲットナンバーを作るゲームやで！</p>
                </div>
                <div>
                  <p className="text-indigo-600 font-extrabold text-sm mb-0.5">⭐ たし算とかけ算を使い分けよう！</p>
                  <p>たとえば <b>24</b> を作りたい時は、<b>「10 と 14」</b>を選んで「たし算」するか、<b>「3 と 8」</b>を選んで「かけ算」するとクラッシュするで！</p>
                </div>
                <div>
                  <p className="text-amber-600 font-extrabold text-sm mb-0.5">⭐ ひらめき図鑑を集めよう！</p>
                  <p>レベルアップすると、１回ガチャが回せるで！100種類のお宝（ノーマル、レア、シークレット）を全部集めてみよう！</p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <p className="text-[10px] text-slate-400 uppercase font-black mb-1">🎮 キーボード操作ガイド</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                    <li><b>↑↓←→ 矢印キー</b>：マスのいどう</li>
                    <li><b>Enter キー</b>：えらぶ / とりけし</li>
                    <li><b>スペースキー</b>：モフリンのヒント</li>
                    <li><b>D キー</b>：ひらめき図鑑をひらく</li>
                    <li><b>ESC キー</b>：とじる</li>
                  </ul>
                </div>
              </div>
              <button
                onClick={() => setShowHelp(false)}
                className="w-full bg-pink-500 hover:bg-pink-600 text-white font-black py-2.5 rounded-xl shadow-md mt-4 transition-all cursor-pointer text-xs"
              >
                冒険に戻る！🚀
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* DICTIONARY VIEW MODAL */}
        {showDictionary && (
          <DictionaryModal
            unlockedIds={unlockedBookIds}
            onClose={() => setShowDictionary(false)}
          />
        )}

        {/* GACHA CARD SPINNER MODAL */}
        {showGacha && (
          <GachaModal
            unlockedBookIds={unlockedBookIds}
            allBookItems={BOOK_ITEMS}
            gachaTickets={gachaTickets}
            onUnlockItem={handleUnlockGachaItem}
            onSpinGacha={handleSpinGacha}
            onClose={() => setShowGacha(false)}
          />
        )}

        {/* CHALLENGE PROBLEM RESOLUTION EXPLANATION DIALOG */}
        {showChallengeSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4 select-none"
          >
            <motion.div
              initial={{ scale: 0.9, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white border-4 border-indigo-500 rounded-3xl max-w-md p-6 shadow-2xl text-center flex flex-col items-center"
            >
              {/* Shimmer icon */}
              <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center text-3xl mb-4 shadow-inner">
                🎓
              </div>

              <h2 className="text-xl font-black text-indigo-950 mb-1 leading-none">
                開明チャレンジ大正解！
              </h2>
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest bg-indigo-50 px-3 py-0.5 rounded-full mb-3 border border-indigo-100">
                おめでとう！算数博士や！
              </span>

              {/* Problem explanation details */}
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 text-xs font-bold text-slate-700 leading-relaxed text-left w-full space-y-2">
                <p className="text-indigo-600">📖 パパからの解説：</p>
                <p className="italic">「{CHALLENGE_PROBLEMS[challengeIndex].explanation}」</p>
              </div>

              {/* Action next button */}
              <button
                onClick={() => {
                  setShowChallengeSuccess(false);
                  gameAudio.playSuccess();
                  // Progress index or wrap around
                  setChallengeIndex((prev) => (prev + 1 < CHALLENGE_PROBLEMS.length ? prev + 1 : 0));
                }}
                className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-black py-3 rounded-2xl shadow-lg mt-5 transition-all cursor-pointer text-xs flex items-center justify-center gap-1.5"
                id="challenge-next-problem-btn"
              >
                <span>次の問題へすすむ！</span>
                <ArrowRight size={14} />
              </button>
            </motion.div>
          </motion.div>
        )}

        {/* PUZZLE WORKSPACE MODAL */}
        {showPuzzle && (
          <PuzzleModal
            puzzlePiecesCount={puzzlePiecesCount}
            correctAnswersSinceLastPiece={correctAnswersSinceLastPiece}
            puzzleInventories={puzzleInventories}
            onUsePiece={handleUsePuzzlePiece}
            onPlacePiece={handlePlacePuzzlePiece}
            onCompleteReward={handleCompletePuzzleReward}
            onClose={() => setShowPuzzle(false)}
          />
        )}

        {/* KUKU TABLE MODAL */}
        {showKukuTable && (
          <KukuTableModal
            onClose={() => setShowKukuTable(false)}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
