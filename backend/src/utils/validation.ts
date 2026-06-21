import { BUSINESS_RULES } from '../config/skillCategories';

export const validateSessionDuration = (minutes: number): { valid: boolean; message?: string } => {
  if (minutes < BUSINESS_RULES.MIN_SESSION_MINUTES) {
    return {
      valid: false,
      message: `单次实操时长不得少于 ${BUSINESS_RULES.MIN_SESSION_MINUTES} 分钟`,
    };
  }
  if (minutes > BUSINESS_RULES.MAX_SESSION_MINUTES) {
    return {
      valid: false,
      message: `单次实操时长不得超过 ${BUSINESS_RULES.MAX_SESSION_MINUTES} 分钟`,
    };
  }
  return { valid: true };
};

export const validateDailyTotal = (
  currentSessionMinutes: number,
  existingDailyTotal: number
): { valid: boolean; message?: string } => {
  const newTotal = existingDailyTotal + currentSessionMinutes;
  if (newTotal > BUSINESS_RULES.MAX_DAILY_MINUTES) {
    return {
      valid: false,
      message: `同一徒弟当天累计时长不得超过 ${BUSINESS_RULES.MAX_DAILY_MINUTES} 分钟（当前已有 ${existingDailyTotal} 分钟）`,
    };
  }
  return { valid: true };
};

export const validateWitness = (
  witnessName: string,
  inheritorName: string,
  apprenticeName: string
): { valid: boolean; message?: string } => {
  if (witnessName === inheritorName) {
    return {
      valid: false,
      message: '见证人不得与传承人同名',
    };
  }
  if (witnessName === apprenticeName) {
    return {
      valid: false,
      message: '见证人不得与徒弟同名',
    };
  }
  return { valid: true };
};

export const validateYear = (year: number): { valid: boolean; message?: string } => {
  const currentYear = new Date().getFullYear();
  if (year < 2020 || year > currentYear + 1) {
    return {
      valid: false,
      message: `年度必须在 2020 到 ${currentYear + 1} 之间`,
    };
  }
  return { valid: true };
};
