import AsyncStorage from '@react-native-async-storage/async-storage';
import { Note } from './types';

const KEY = '@priyes_notes';

export const saveNote = async (note: Note): Promise<void> => {
  const all = await getAllNotes();
  const idx = all.findIndex(n => n.id === note.id);
  if (idx >= 0) all[idx] = note; else all.unshift(note);
  await AsyncStorage.setItem(KEY, JSON.stringify(all));
};

export const getAllNotes = async (): Promise<Note[]> => {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
};

export const deleteNote = async (id: string): Promise<void> => {
  const all = await getAllNotes();
  await AsyncStorage.setItem(KEY, JSON.stringify(all.filter(n => n.id !== id)));
};

export const generateId = (): string =>
  `note_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
