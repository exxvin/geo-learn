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
  playAgain,
  selectQuizView,
  skip as skipQuestion,
  submitAnswer,
} from './core/quiz.js';
import { renderInfoPanel } from './ui/infoPanel.js';
import { hasFlagAsset } from './ui/flagAssets.js';
import { createWorldMap } from './ui/map.js';
import { renderQuizView } from './ui/quizView.js';

const QUIZ_SIZE = 10;
const countryLookup = buildCountryLookup(countries);
const countryPanel = document.getElementById('country-panel');
const mapContainer = document.getElementById('map');
const startQuizButton = document.getElementById('start-quiz');
const modeSelect = document.getElementById('quiz-mode-select');
const quizPanel = document.getElementById('quiz-panel');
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
};
let quizState = null;
const map = createWorldMap(
  mapContainer,
  geoData,
  countries,
  (country) => {
    renderInfoPanel(countryPanel, country && getCountryInfo(country), () => map.clearSelection());
  },
  (countryId) => {
    if (!quizState) return;
    quizState = submitAnswer(quizState, countryId);
    renderQuiz();
  },
);
const eligibleIds = map.getSelectableCountries().map((country) => country.id);

function renderQuiz() {
  const view = selectQuizView(quizState);
  map.setQuizView(view);
  renderQuizView(quizElements, view, countryLookup, (choiceId) => {
    if (!quizState) return;
    quizState = submitAnswer(quizState, choiceId);
    renderQuiz();
  });
}

function startQuiz(mode) {
  if (mode === 'click') {
    quizState = createRound(eligibleIds, QUIZ_SIZE);
  } else {
    const eligibleCountries = getEligibleCountries(countries, mode, hasFlagAsset);
    quizState = createMultipleChoiceRound(eligibleCountries, mode, QUIZ_SIZE);
  }

  map.setMode('quiz');
  mapContainer.hidden = mode !== 'click';
  if (mode !== 'click') countryPanel.hidden = true;
  modeSelect.hidden = true;
  startQuizButton.hidden = true;
  quizPanel.hidden = false;
  renderQuiz();
}

function exitQuiz() {
  quizState = null;
  map.setMode('explore');
  mapContainer.hidden = false;
  map.invalidateSize();
  quizPanel.hidden = true;
  modeSelect.hidden = true;
  startQuizButton.hidden = false;
}

startQuizButton.addEventListener('click', () => {
  startQuizButton.hidden = true;
  modeSelect.hidden = false;
});
modeSelect.querySelectorAll('[data-quiz-mode]').forEach((button) => {
  button.addEventListener('click', () => startQuiz(button.dataset.quizMode));
});
document.getElementById('quiz-cancel').addEventListener('click', () => {
  modeSelect.hidden = true;
  startQuizButton.hidden = false;
});
quizElements.skip.addEventListener('click', () => {
  if (!quizState) return;
  quizState = skipQuestion(quizState);
  renderQuiz();
});
quizElements.next.addEventListener('click', () => {
  if (!quizState) return;
  quizState = next(quizState);
  renderQuiz();
});
document.getElementById('quiz-play-again').addEventListener('click', () => {
  if (!quizState) return;
  quizState = playAgain(quizState);
  renderQuiz();
});
document.getElementById('quiz-exit').addEventListener('click', exitQuiz);
