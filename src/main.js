import './style.css';
import 'leaflet/dist/leaflet.css';
import countries from './data/countries.json';
import geoData from './data/world.geo.json';
import { buildCountryLookup, getCountryInfo } from './core/mapState.js';
import {
  createMultipleChoiceRound,
  createRound,
  getEligibleCountries,
  next,
  selectQuizView,
  skip as skipQuestion,
  submitAnswer,
} from './core/quiz.js';
import { getBoxCounts, getCardCounts, recordAnswer, selectTargets } from './core/leitner.js';
import { recordHighScore } from './core/scoring.js';
import { createProgressStore } from './core/storage.js';
import { renderInfoPanel } from './ui/infoPanel.js';
import { hasFlagAsset } from './ui/flagAssets.js';
import { createWorldMap } from './ui/map.js';
import { renderProgressView } from './ui/progressView.js';
import { renderQuizView } from './ui/quizView.js';

const QUIZ_SIZE = 10;
const countryLookup = buildCountryLookup(countries);
const countryPanel = document.getElementById('country-panel');
const mapContainer = document.getElementById('map');
const startQuizButton = document.getElementById('start-quiz');
const progressButton = document.getElementById('open-progress');
const progressPanel = document.getElementById('progress-panel');
const progressContent = document.getElementById('progress-content');
const modeSelect = document.getElementById('quiz-mode-select');
const quizPanel = document.getElementById('quiz-panel');
const progressWarning = document.getElementById('progress-warning');
const playAgainButton = document.getElementById('quiz-play-again');
let browserStorage = null;
try {
  browserStorage = window.localStorage;
} catch {
  // Storage can be blocked by the browser; the store reports memory-only mode.
}
const progressStore = createProgressStore(browserStorage);
progressWarning.textContent = progressStore.warning;
const quizElements = {
  question: document.getElementById('quiz-question'),
  finished: document.getElementById('quiz-finished'),
  prompt: document.getElementById('quiz-prompt'),
  progress: document.getElementById('quiz-progress'),
  score: document.getElementById('quiz-score'),
  feedback: document.getElementById('quiz-feedback'),
  media: document.getElementById('quiz-media'),
  choices: document.getElementById('quiz-choices'),
  skip: document.getElementById('quiz-skip'),
  next: document.getElementById('quiz-next'),
  finalScore: document.getElementById('quiz-final-score'),
  bestScore: document.getElementById('quiz-best-score'),
  newBest: document.getElementById('quiz-new-best'),
};
let quizState = null;
let activeQuizType = null;
let activeStudyMode = null;
let newBestForRound = false;

function getToday() {
  const date = new Date();
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getEligibleCountriesForType(type) {
  if (type === 'click') return map.getSelectableCountries();
  return getEligibleCountries(countries, type, hasFlagAsset);
}

function createStudyRound(type, studyMode) {
  const eligibleCountries = getEligibleCountriesForType(type);
  const targetIds = selectTargets(
    type,
    studyMode,
    eligibleCountries,
    progressStore.state.cards,
    getToday(),
  );
  if (type === 'click') {
    return createRound(eligibleCountries.map((country) => country.id), QUIZ_SIZE, Math.random, targetIds);
  }
  return createMultipleChoiceRound(
    eligibleCountries,
    type,
    QUIZ_SIZE,
    Math.random,
    targetIds,
  );
}

function refreshPickerCounts() {
  const today = getToday();
  for (const type of ['click', 'capital', 'flag']) {
    const counts = getCardCounts(
      type,
      getEligibleCountriesForType(type),
      progressStore.state.cards,
      today,
    );
    document.getElementById(`${type}-new-count`).textContent = String(counts.newCount);
    document.getElementById(`${type}-due-count`).textContent = String(counts.dueCount);
    const learnButton = modeSelect.querySelector(
      `[data-quiz-type="${type}"][data-study-mode="learn"]`,
    );
    const reviewButton = modeSelect.querySelector(
      `[data-quiz-type="${type}"][data-study-mode="review"]`,
    );
    const learnStatus = document.getElementById(`${type}-learn-status`);
    const reviewStatus = document.getElementById(`${type}-review-status`);
    learnButton.disabled = counts.newCount === 0;
    reviewButton.disabled = counts.dueCount === 0;
    learnStatus.textContent = counts.newCount === 0 ? 'all learned' : '';
    reviewStatus.textContent = counts.dueCount === 0 ? 'nothing due' : '';
  }
}

function refreshProgressView() {
  const today = getToday();
  const rows = ['click', 'capital', 'flag'].map((type) => {
    const eligibleCountries = getEligibleCountriesForType(type);
    const counts = getCardCounts(type, eligibleCountries, progressStore.state.cards, today);
    return {
      type: type[0].toUpperCase() + type.slice(1),
      best: progressStore.state.highScores[type] || null,
      learned: eligibleCountries.length - counts.newCount,
      eligible: eligibleCountries.length,
      due: counts.dueCount,
      boxes: getBoxCounts(type, eligibleCountries, progressStore.state.cards),
    };
  });
  renderProgressView(progressContent, rows);
}

function updateAnswer(nextState) {
  const previousState = quizState;
  if (nextState !== previousState && nextState.status === 'answered') {
    const { correctId, correct } = nextState.answer;
    const cards = recordAnswer(
      progressStore.state.cards,
      activeQuizType,
      correctId,
      correct,
      getToday(),
    );
    progressStore.save({ ...progressStore.state, cards });
    progressWarning.textContent = progressStore.warning;
  }
  quizState = nextState;
  renderQuiz();
}

const map = createWorldMap(
  mapContainer,
  geoData,
  countries,
  (country) => {
    renderInfoPanel(countryPanel, country && getCountryInfo(country), () => map.clearSelection());
  },
  (countryId) => {
    if (!quizState) return;
    updateAnswer(submitAnswer(quizState, countryId));
  },
);

function renderQuiz() {
  const best = progressStore.state.highScores[activeQuizType];
  const view = {
    ...selectQuizView(quizState),
    bestScore: best?.score,
    newBest: newBestForRound,
  };
  map.setQuizView(view);
  renderQuizView(quizElements, view, countryLookup, (choiceId) => {
    if (!quizState) return;
    updateAnswer(submitAnswer(quizState, choiceId));
  });
  if (view.finished) {
    const counts = getCardCounts(
      activeQuizType,
      getEligibleCountriesForType(activeQuizType),
      progressStore.state.cards,
      getToday(),
    );
    playAgainButton.disabled =
      activeStudyMode === 'learn' ? counts.newCount === 0 : counts.dueCount === 0;
  }
}

function startQuiz(type, studyMode) {
  activeQuizType = type;
  activeStudyMode = studyMode;
  newBestForRound = false;
  quizState = createStudyRound(type, studyMode);

  map.setMode('quiz');
  mapContainer.hidden = type !== 'click';
  if (type !== 'click') countryPanel.hidden = true;
  progressPanel.hidden = true;
  modeSelect.hidden = true;
  startQuizButton.hidden = true;
  progressButton.hidden = true;
  quizPanel.hidden = false;
  renderQuiz();
}

function exitQuiz() {
  quizState = null;
  map.setMode('explore');
  mapContainer.hidden = false;
  map.invalidateSize();
  quizPanel.hidden = true;
  progressPanel.hidden = true;
  modeSelect.hidden = true;
  startQuizButton.hidden = false;
  progressButton.hidden = false;
}

startQuizButton.addEventListener('click', () => {
  startQuizButton.hidden = true;
  progressButton.hidden = true;
  refreshPickerCounts();
  modeSelect.hidden = false;
});
modeSelect.querySelectorAll('[data-quiz-type]').forEach((button) => {
  button.addEventListener('click', () =>
    startQuiz(button.dataset.quizType, button.dataset.studyMode),
  );
});
document.getElementById('quiz-cancel').addEventListener('click', () => {
  modeSelect.hidden = true;
  startQuizButton.hidden = false;
  progressButton.hidden = false;
});
progressButton.addEventListener('click', () => {
  if (!modeSelect.hidden || !quizPanel.hidden) return;
  refreshProgressView();
  startQuizButton.hidden = true;
  progressButton.hidden = true;
  progressPanel.hidden = false;
});
document.getElementById('close-progress').addEventListener('click', () => {
  progressPanel.hidden = true;
  startQuizButton.hidden = false;
  progressButton.hidden = false;
});
quizElements.skip.addEventListener('click', () => {
  if (!quizState) return;
  updateAnswer(skipQuestion(quizState));
});
quizElements.next.addEventListener('click', () => {
  if (!quizState) return;
  const previousState = quizState;
  const nextState = next(previousState);
  if (
    nextState !== previousState &&
    previousState.status !== 'finished' &&
    nextState.status === 'finished'
  ) {
    const result = recordHighScore(
      progressStore.state.highScores,
      activeQuizType,
      nextState,
      getToday(),
    );
    newBestForRound = result.newBest;
    if (result.newBest) {
      progressStore.save({ ...progressStore.state, highScores: result.highScores });
      progressWarning.textContent = progressStore.warning;
    }
  }
  quizState = nextState;
  renderQuiz();
});
playAgainButton.addEventListener('click', () => {
  if (!quizState) return;
  newBestForRound = false;
  quizState = createStudyRound(activeQuizType, activeStudyMode);
  renderQuiz();
});
document.getElementById('quiz-exit').addEventListener('click', exitQuiz);
