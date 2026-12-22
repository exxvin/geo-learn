import { loadFlagAsset } from './flagAssets.js';

let renderGeneration = 0;

const TYPE_LABELS = {
  click: 'Click',
  capital: 'Capital',
  flag: 'Flag',
};

const STUDY_MODE_LABELS = {
  learn: 'Learn',
  review: 'Review',
};

const FLAG_LOAD_ERROR = 'Flag could not load. Exit quiz to avoid a wrong answer.';

function getContextLabel(view) {
  const type = TYPE_LABELS[view.mode] || 'Quiz';
  const studyMode = STUDY_MODE_LABELS[view.studyMode] || '';
  return studyMode ? `${type} · ${studyMode}` : type;
}

export function renderQuizView(elements, view, countryLookup, onChoice) {
  const generation = ++renderGeneration;
  elements.question.hidden = view.finished;
  elements.finished.hidden = !view.finished;
  elements.media.replaceChildren();
  elements.media.hidden = true;
  elements.choices.replaceChildren();
  elements.choices.hidden = true;
  elements.context.textContent = getContextLabel(view);
  elements.finishedContext.textContent = getContextLabel(view);

  if (view.finished) {
    elements.finalScore.textContent = `Score: ${view.score} / ${view.total}`;
    elements.bestScore.hidden = view.bestScore === undefined;
    elements.bestScore.textContent =
      view.bestScore === undefined ? '' : `Best: ${view.bestScore} / 10`;
    elements.newBest.hidden = !view.newBest;
    return;
  }

  const country = countryLookup.get(view.questionId);
  const countryName = country?.name || 'Unknown';
  const mode = view.mode || 'click';
  elements.prompt.textContent =
    mode === 'capital'
      ? `What is the capital of ${countryName}?`
      : mode === 'flag'
        ? 'Which country does this flag belong to?'
        : `Find: ${countryName}`;
  elements.progress.textContent = `Question ${view.questionNumber} of ${view.total}`;
  elements.score.textContent = `Score: ${view.score}`;

  const answered = view.status === 'answered';
  if (mode === 'flag' && country) {
    elements.media.hidden = false;
    Promise.resolve()
      .then(() => loadFlagAsset(country.cca2))
      .then((flagAsset) => {
        if (generation !== renderGeneration) return;
        const flag = document.createElement('img');
        flag.alt = `${country.name} flag`;
        flag.className = 'country-flag';
        flag.addEventListener(
          'error',
          () => {
            if (generation !== renderGeneration) return;
            elements.feedback.textContent = FLAG_LOAD_ERROR;
            elements.feedback.className = 'quiz-feedback quiz-feedback-wrong';
          },
          { once: true },
        );
        flag.src = flagAsset;
        elements.media.append(flag);
      })
      .catch((error) => {
        if (generation !== renderGeneration) return;
        console.error(`Unable to load the ${country.name} flag.`, error);
        elements.feedback.textContent = FLAG_LOAD_ERROR;
        elements.feedback.className = 'quiz-feedback quiz-feedback-wrong';
      });
  }

  if (mode !== 'click') {
    elements.choices.hidden = false;
    for (const choice of view.choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-choice';
      let mark = '';
      if (answered && choice.id === view.answer.correctId) {
        button.classList.add('quiz-choice-correct');
        mark = '✓ ';
      } else if (answered && choice.id === view.answer.clickedId) {
        button.classList.add('quiz-choice-wrong');
        mark = '✗ ';
      }
      button.textContent = `${mark}${choice.text}`;
      button.disabled = answered;
      button.addEventListener('click', () => onChoice(choice.id));
      elements.choices.append(button);
    }
  }

  elements.skip.hidden = answered;
  elements.next.hidden = !answered;
  elements.next.textContent = view.questionNumber === view.total ? 'Finish' : 'Next';

  elements.feedback.className = 'quiz-feedback';
  if (!answered) {
    elements.feedback.textContent = '';
  } else if (view.answer.skipped) {
    elements.feedback.textContent = `Skipped. Correct answer: ${getAnswerText(
      view.answer.correctId,
      mode,
      countryLookup,
    )}`;
    elements.feedback.classList.add('quiz-feedback-wrong');
  } else if (view.answer.correct) {
    elements.feedback.textContent = 'Correct';
    elements.feedback.classList.add('quiz-feedback-correct');
  } else {
    elements.feedback.textContent = `Incorrect. Correct answer: ${getAnswerText(
      view.answer.correctId,
      mode,
      countryLookup,
    )}`;
    elements.feedback.classList.add('quiz-feedback-wrong');
  }
}

function getAnswerText(countryId, mode, countryLookup) {
  const country = countryLookup.get(countryId);
  if (!country) return 'Unknown';
  if (mode === 'capital') return country.capital || 'Unknown';
  return country.name || 'Unknown';
}
