import type { TextStyle } from './model.ts';

export interface Look {
  name: string;
  style: TextStyle;
}

/** Ready-made text looks. Each one resets every style property, so switching never leaves leftovers. */
const base: TextStyle = {
  font: 'Anton',
  fill: '#ffffff',
  fill2: '',
  accent: '#ffd60a',
  stroke: '#000000',
  strokeWidth: 0,
  shadow: 'none',
  shadowColor: '#000000',
  caps: false,
  bg: '',
  lineHeight: 1.12
};

export const LOOK_KEYS = Object.keys(base) as (keyof TextStyle)[];

const VARIATIONS: { name: string; style: Partial<TextStyle> }[] = [
  { name: 'Classic', style: { strokeWidth: 14, caps: true } },
  { name: 'Plain', style: { font: 'Inter', fill: '#111111', accent: '#d6002f', lineHeight: 1.2 } },
  { name: 'Subtitle', style: { font: 'Roboto', fill: '#ffe94a', accent: '#ffffff', strokeWidth: 9, shadow: 'soft' } },
  { name: 'Label', style: { font: 'Inter', fill: '#111111', bg: '#ffffff', accent: '#d6002f', lineHeight: 1.3 } },
  { name: 'Black label', style: { font: 'Inter', bg: '#000000', lineHeight: 1.3 } },
  { name: 'Comic', style: { font: 'Bangers', fill: '#ffe100', fill2: '#ff7a00', strokeWidth: 13, shadow: 'hard' } },
  { name: 'Cartoon', style: { font: 'Luckiest Guy', strokeWidth: 16, stroke: '#1746d1', accent: '#7dff5a' } },
  {
    name: 'Gold',
    style: {
      font: 'Alfa Slab One',
      fill: '#fff3b0',
      fill2: '#c77f00',
      strokeWidth: 8,
      stroke: '#3b2200',
      shadow: 'soft'
    }
  },
  { name: 'Neon', style: { font: 'Fredoka', shadow: 'glow', shadowColor: '#ff1fa8', accent: '#6df3ff' } },
  { name: 'Ice', style: { font: 'Titan One', fill2: '#59c8ff', strokeWidth: 10, stroke: '#0b3a78' } },
  { name: 'Marker', style: { font: 'Permanent Marker', fill: '#e3122f', accent: '#111111' } },
  { name: 'Note', style: { font: 'Patrick Hand', fill: '#1d2a52', bg: '#fff59a', accent: '#d6002f' } },
  {
    name: 'Horror',
    style: { font: 'Creepster', fill: '#d20000', strokeWidth: 6, shadow: 'glow', shadowColor: '#000000' }
  },
  {
    name: 'Arcade',
    style: { font: 'Press Start 2P', fill: '#5cff6a', shadow: 'hard', shadowColor: '#0a5c1b', lineHeight: 1.5 }
  },
  {
    name: 'Typewriter',
    style: { font: 'Special Elite', fill: '#1b1b1b', bg: '#f4f4f0', accent: '#b00020', lineHeight: 1.25 }
  },
  { name: 'Epic', style: { font: 'Cinzel', fill: '#ffffff', fill2: '#b9c4d6', shadow: 'soft', caps: true } }
];

export const LOOKS: Look[] = VARIATIONS.map(look => ({ name: look.name, style: { ...base, ...look.style } }));

export const lookStyle = (name: string): TextStyle => LOOKS.find(look => look.name === name)?.style ?? base;
