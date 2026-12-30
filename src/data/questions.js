import { PHYSICS_QUESTIONS } from './physicsQuestions.js';
import { CHEMISTRY_QUESTIONS } from './chemistryQuestions.js';
import { MATH_QUESTIONS } from './mathQuestions.js';

export const ALL_QUESTIONS = [
  ...PHYSICS_QUESTIONS,
  ...CHEMISTRY_QUESTIONS,
  ...MATH_QUESTIONS,
];

export function checkAnswer(question, userAnswer) {
  if (userAnswer === null || userAnswer === undefined || String(userAnswer).trim() === '') {
    return false;
  }
  if (question.type === 'mcq') {
    return String(userAnswer).trim().toUpperCase() === String(question.answer).trim().toUpperCase();
  }
  const numUser = Number(String(userAnswer).trim());
  const numCorrect = Number(String(question.answer).trim());
  if (Number.isNaN(numUser) || Number.isNaN(numCorrect)) return false;
  const tol = typeof question.tolerance === 'number' ? question.tolerance : 0.01;
  return Math.abs(numUser - numCorrect) <= tol;
}

export function estimatePercentile(scoreOutOf300) {
  if (scoreOutOf300 >= 250) return '99.9+';
  if (scoreOutOf300 >= 220) return '99.6';
  if (scoreOutOf300 >= 195) return '99.2';
  if (scoreOutOf300 >= 170) return '98.5';
  if (scoreOutOf300 >= 145) return '97.4';
  if (scoreOutOf300 >= 120) return '95.8';
  if (scoreOutOf300 >= 95) return '93.2';
  if (scoreOutOf300 >= 70) return '89.0';
  if (scoreOutOf300 >= 45) return '81.5';
  if (scoreOutOf300 >= 20) return '68.0';
  return '< 60.0';
}
