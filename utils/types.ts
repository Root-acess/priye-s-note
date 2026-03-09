export interface Note {
  id: string;
  title: string;
  content: string;
  mood: Mood;
  date: string;
  createdAt: number;
  color: string;
}

export type Mood = 'happy' | 'calm' | 'grateful' | 'reflective' | 'dreamy' | 'melancholy';

export const MOODS: Record<Mood, { emoji: string; label: string; color: string }> = {
  happy:      { emoji: '🌸', label: 'Happy',      color: '#E879F9' },
  calm:       { emoji: '🌙', label: 'Calm',       color: '#818CF8' },
  grateful:   { emoji: '✨', label: 'Grateful',   color: '#F0D080' },
  reflective: { emoji: '🌊', label: 'Reflective', color: '#67E8F9' },
  dreamy:     { emoji: '🦋', label: 'Dreamy',     color: '#C084FC' },
  melancholy: { emoji: '🌧️', label: 'Melancholy', color: '#94A3B8' },
};

export const CARD_COLORS = [
  '#5B3FA0', '#7C3AED', '#9333EA',
  '#A855F7', '#6D28D9', '#4C1D95',
];
