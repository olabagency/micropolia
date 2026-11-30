import type { Avatar } from '../avatar';

type Tone = { fill: string; shade: string; line: string };

export const SKINS: Record<Avatar['skin'], Tone> = {
  porcelain: { fill: '#fbe0cd', shade: '#efc4ac', line: '#b97660' },
  peach: { fill: '#f5c9aa', shade: '#e3a987', line: '#ac6544' },
  sand: { fill: '#e9b991', shade: '#d49a70', line: '#9c5c38' },
  honey: { fill: '#d9a071', shade: '#c08354', line: '#89502c' },
  amber: { fill: '#c0845a', shade: '#a56b43', line: '#724022' },
  bronze: { fill: '#a66c46', shade: '#8c5533', line: '#5d311a' },
  cocoa: { fill: '#83502f', shade: '#6c3e22', line: '#432212' },
  ebony: { fill: '#5d3825', shade: '#4a2a1a', line: '#2a150c' },
};

export const HAIR_COLORS: Record<Avatar['hairColor'], Tone> = {
  black: { fill: '#221d20', shade: '#4a4248', line: '#0d0a0c' },
  darkBrown: { fill: '#3a2820', shade: '#694b39', line: '#1c110c' },
  brown: { fill: '#5d3d29', shade: '#8d6141', line: '#301c10' },
  chestnut: { fill: '#8a4a28', shade: '#bb7040', line: '#4c240f' },
  blond: { fill: '#dcae57', shade: '#f2d28a', line: '#8f6722' },
  platinum: { fill: '#e8d9b4', shade: '#fbf2da', line: '#9c8a60' },
  red: { fill: '#b7462a', shade: '#e0714a', line: '#6c2011' },
  silver: { fill: '#b6b4c4', shade: '#dddbe8', line: '#6d6a80' },
  blue: { fill: '#2f62c9', shade: '#619af0', line: '#16336f' },
  violet: { fill: '#6d46c9', shade: '#9c7aec', line: '#38216f' },
  pink: { fill: '#d6568f', shade: '#f390ba', line: '#8a2652' },
};

export const EYE_COLORS: Record<Avatar['eyeColor'], string> = {
  brown: '#6b3e22',
  hazel: '#8f6a24',
  green: '#2f8a58',
  blue: '#2478c9',
  grey: '#6a7788',
  black: '#2a2020',
  violet: '#7450c4',
};

export const UNDERWEAR_COLORS: Record<Avatar['underwearColor'], { fill: string; trim: string }> = {
  black: { fill: '#25232b', trim: '#4b4856' },
  white: { fill: '#f4f2f7', trim: '#c9c5d6' },
  grey: { fill: '#9b98a8', trim: '#c3c0cd' },
  navy: { fill: '#263a6e', trim: '#4c66a8' },
  burgundy: { fill: '#7d2140', trim: '#ac4565' },
  teal: { fill: '#12798a', trim: '#3fa5b4' },
  violet: { fill: '#6d4af5', trim: '#9b82ff' },
  pink: { fill: '#d6568f', trim: '#f08bb6' },
};

export const BACKGROUNDS: Record<Avatar['background'], [string, string]> = {
  lilac: ['#ece5fd', '#dbe6fd'],
  sky: ['#d9edff', '#e9f8fb'],
  mint: ['#d8f4e5', '#eefaf0'],
  peach: ['#ffe4d1', '#fff3e2'],
  rose: ['#fcdbeb', '#fdeef7'],
};
