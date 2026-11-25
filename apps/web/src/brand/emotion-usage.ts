import type {Character, Emotion} from './model';

export type MascotPurpose = 'empty' | 'pending' | 'success';

export const emotionUsage: Record<MascotPurpose, {emotion: Emotion; character: Character; label: string; purpose: string}> = {
  empty: {emotion: 'rest', character: 'gosh', label: 'At ease', purpose: 'A quiet welcome when there is nothing here yet.'},
  pending: {emotion: 'working', character: 'hex', label: 'Working', purpose: 'A focused wait while a real task is in progress.'},
  success: {emotion: 'quiet', character: 'jack', label: 'A little happy', purpose: 'A small acknowledgement after confirmed success.'},
};

export const parkedEmotions: Emotion[] = ['curious', 'delighted', 'thinking', 'concern', 'grateful', 'celebrate', 'resting'];
