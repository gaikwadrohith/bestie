import { create } from 'zustand';

/** The opening story: gate (tap to enter) → prologue (3 chapters) → envelope → done (the question). */
export type Stage = 'gate' | 'prologue' | 'envelope' | 'done';

interface StoryState {
  stage: Stage;
  chapter: number;      // 0..2 while stage === 'prologue'
  ready: boolean;       // the 3D night has drawn its first frame (or is not used on this device)
  setStage: (s: Stage) => void;
  setChapter: (c: number) => void;
  setReady: () => void;
}

export const useStoryStore = create<StoryState>()((set) => ({
  stage: 'gate',
  chapter: 0,
  ready: false,
  setStage: (stage) => set({ stage }),
  setChapter: (chapter) => set({ chapter }),
  setReady: () => set({ ready: true }),
}));
