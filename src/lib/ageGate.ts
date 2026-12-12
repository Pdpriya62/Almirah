// 18+ age gate answer (progress.md Q6). Stored on-device only; an under-18 answer is final.
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

export type AgeAnswer = 'adult' | 'minor' | null;

const KEY = 'age_gate_answer';
const listeners = new Set<() => void>();
let answer: AgeAnswer | undefined;

function read(): AgeAnswer {
  if (answer === undefined) {
    // Sync read is safe here: no requireAuthentication, so it never waits on a prompt.
    const v = SecureStore.getItem(KEY);
    answer = v === 'adult' || v === 'minor' ? v : null;
  }
  return answer;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAgeAnswer(): AgeAnswer {
  return useSyncExternalStore(subscribe, read);
}

export function setAgeAnswer(value: 'adult' | 'minor') {
  if (read() === 'minor') return;
  SecureStore.setItem(KEY, value);
  answer = value;
  listeners.forEach((l) => l());
}
