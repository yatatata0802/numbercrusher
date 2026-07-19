/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GameMode = 'addition' | 'multiplication' | 'mix' | 'boss' | 'challenge';

export interface Tile {
  id: string;
  value: number;
  isSelected: boolean;
  isMatched: boolean;
  // Visual position attributes for grid falling effect
  row: number;
  col: number;
}

export type MofurinState = 'idle' | 'happy' | 'sad' | 'thinking' | 'levelUp';

export interface BookEntry {
  id: number;
  name: string;
  emoji: string;
  rarity: 'normal' | 'rare' | 'secret';
  hint: string;
  description: string;
}

export interface SaveData {
  level: number;
  exp: number;
  unlockedBookIds: number[];
  dailyStreak: number;
  lastPlayDate: string; // YYYY-MM-DD
  highScore: number;
  totalAnswers: number;
  totalPlayTime: number; // in seconds
  audioMuted: boolean;
  puzzlePiecesCount?: number; // unused global puzzle pieces
  correctAnswersSinceLastPiece?: number; // counter 0-10
  gachaTickets?: number; // accumulated gacha spins
  puzzleInventories?: {
    [puzzleId: string]: {
      unlockedPieces: number[]; // indices 0-8 in tray
      placedPieces: number[]; // indices 0-8 placed on grid
    };
  };
}

export interface ChallengeProblem {
  id: number;
  question: string;
  target: number;
  solutionValue1: number;
  solutionValue2: number;
  operator: '+' | '×';
  mofurinHint: string;
  explanation: string;
}
