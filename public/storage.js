const STORAGE_KEY = 'vocab-pathfinder-progress';
const RESET_KEY = 'vocab-pathfinder-progress-cleared-2026-11-09';

if (!localStorage.getItem(RESET_KEY)) {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.setItem(RESET_KEY, 'done');
}

const starterProgress = {
  sessions: 0,
  latestLevel: 'Not measured yet',
  assessmentScore: null,
  refinedScore: null,
  vocabularyScore: null,
  readingScore: null,
  writingCompleted: 0,
  writingBestScore: 0,
  skillScores: {},
  selfLearningLesson: 0,
  selfLearningTestScores: [],
  testScores: [],
  mistakes: [],
  goals: [],
  studyDates: [],
  vocabUnlocked: 1,
  lastActivity: null
};

function loadProgress() {
  try {
    return { ...starterProgress, ...(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}) };
  } catch {
    return { ...starterProgress };
  }
}

function saveProgress(changes) {
  const today = new Date().toISOString().slice(0, 10);
  const current = loadProgress();
  const studyDates = Array.from(new Set([...(current.studyDates || []), today])).slice(-365);
  const next = { ...current, ...changes, studyDates, lastActivity: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  if (window.cloudReady) window.cloudReady.then((client) => {
    if (!client) return;
    return client.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      return client.from('progress').upsert({ user_id: data.user.id, data: next, updated_at: new Date().toISOString() });
    });
  }).catch(() => {});
  return next;
}

window.progressStore = { loadProgress, saveProgress };
