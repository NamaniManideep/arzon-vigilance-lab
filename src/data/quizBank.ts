import type { QuizQuestion } from '../types/pv';
import { QUIZ_BANK_PART1 } from './quizBankPart1';
import { QUIZ_BANK_PART2 } from './quizBankPart2';
import { QUIZ_BANK_PART3 } from './quizBankPart3';

/**
 * Full 360-question shuffled Pharmacovigilance Knowledge Exam Bank
 * Balanced evenly across 5 syllabus categories (72 questions each):
 * Fundamentals, ICH & GVP, PvPI / CDSCO, Coding & Assessment, Quality & Ops.
 */
export const QUIZ_QUESTION_BANK: QuizQuestion[] = [
  ...QUIZ_BANK_PART1,
  ...QUIZ_BANK_PART2,
  ...QUIZ_BANK_PART3,
];
