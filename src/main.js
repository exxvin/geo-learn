import './style.css';
import 'leaflet/dist/leaflet.css';
import countries from './data/countries.json';
import geoData from './data/world.geo.json';
import { buildCountryLookup, getCountryInfo } from './core/mapState.js';
import { createRound, next, selectQuizView, skip as skipQuestion, submitAnswer } from './core/quiz.js';
import { renderInfoPanel } from './ui/infoPanel.js';
import { createWorldMap } from './ui/map.js';
import { renderQuizView } from './ui/quizView.js';

const QUIZ_SIZE = 10;
const countryLookup = buildCountryLookup(countries);
const countryPanel = document.getElementById('country-panel');
const startQuizButton = document.getElementById('start-quiz');
const quizPanel = document.getElementById('quiz-panel');
const quizElements = {
  question: document.getElementById('quiz-question'),
  finished: document.getElementById('quiz-finished'),
  prompt: document.getElementById('quiz-prompt'),
  progress: document.getElementById('quiz-progress'),
  score: document.getElementById('quiz-score'),
  feedback: document.getElementById('quiz-feedback'),
  skip: document.getElementById('quiz-skip'),
  next: document.getElementById('quiz-next'),
  finalScore: document.getElementById('quiz-final-score'),
};
let quizState = null;
const map = createWorldMap(
  document.getElementById('map'),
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
  renderQuizView(quizElements, view, countryLookup);
}

function startQuiz() {
  quizState = createRound(eligibleIds, QUIZ_SIZE);
  map.setMode('quiz');
  startQuizButton.hidden = true;
  quizPanel.hidden = false;
  renderQuiz();
}

function exitQuiz() {
  quizState = null;
  map.setMode('explore');
  quizPanel.hidden = true;
  startQuizButton.hidden = false;
}

startQuizButton.addEventListener('click', startQuiz);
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
document.getElementById('quiz-play-again').addEventListener('click', startQuiz);
document.getElementById('quiz-exit').addEventListener('click', exitQuiz);
