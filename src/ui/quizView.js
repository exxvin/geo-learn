import { loadFlagAsset } from './flagAssets.js';

let renderGeneration = 0;

export function renderQuizView(elements, view, countryLookup, onChoice) {
  const generation = ++renderGeneration;
  elements.question.hidden = view.finished;
  elements.finished.hidden = !view.finished;
  elements.media.replaceChildren();
  elements.media.hidden = true;
  elements.choices.replaceChildren();
  elements.choices.hidden = true;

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
    loadFlagAsset(country.cca2)
      .then((flagAsset) => {
        if (generation !== renderGeneration) return;
        const flag = document.createElement('img');
        flag.src = flagAsset;
        flag.alt = `${country.name} flag`;
        flag.className = 'country-flag';
        elements.media.append(flag);
      })
      .catch((error) => {
        console.error(`Unable to load the ${country.name} flag.`, error);
      });
  }

  if (mode !== 'click') {
    elements.choices.hidden = false;
    for (const choice of view.choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-choice';
      button.textContent = choice.text;
      button.disabled = answered;
      if (answered && choice.id === view.answer.correctId) {
        button.classList.add('quiz-choice-correct');
      } else if (answered && choice.id === view.answer.clickedId) {
        button.classList.add('quiz-choice-wrong');
      }
      button.addEventListener('click', () => onChoice(choice.id));
      elements.choices.append(button);
    }
  }

  elements.skip.hidden = answered;
  elements.next.hidden = !answered;
  elements.next.textContent = view.questionNumber === view.total ? 'Finish' : 'Next';

  if (!answered) {
    elements.feedback.textContent = '';
  } else if (view.answer.skipped) {
    elements.feedback.textContent = `Skipped. Correct answer: ${getAnswerText(
      view.answer.correctId,
      mode,
      countryLookup,
    )}`;
  } else if (view.answer.correct) {
    elements.feedback.textContent = 'Correct';
  } else {
    elements.feedback.textContent = `Incorrect. Correct answer: ${getAnswerText(
      view.answer.correctId,
      mode,
      countryLookup,
    )}`;
  }
}

function getAnswerText(countryId, mode, countryLookup) {
  const country = countryLookup.get(countryId);
  if (!country) return 'Unknown';
  if (mode === 'capital') return country.capital || 'Unknown';
  return country.name || 'Unknown';
}
