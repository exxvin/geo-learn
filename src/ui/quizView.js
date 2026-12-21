export function renderQuizView(elements, view, countryLookup) {
  elements.question.hidden = view.finished;
  elements.finished.hidden = !view.finished;

  if (view.finished) {
    elements.finalScore.textContent = `Score: ${view.score} / ${view.total}`;
    return;
  }

  const country = countryLookup.get(view.questionId);
  const countryName = country?.name || 'Unknown';
  elements.prompt.textContent = `Find: ${countryName}`;
  elements.progress.textContent = `Question ${view.questionNumber} of ${view.total}`;
  elements.score.textContent = `Score: ${view.score}`;

  const answered = view.status === 'answered';
  elements.skip.hidden = answered;
  elements.next.hidden = !answered;
  elements.next.textContent = view.questionNumber === view.total ? 'Finish' : 'Next';

  if (!answered) {
    elements.feedback.textContent = '';
  } else if (view.answer.skipped) {
    elements.feedback.textContent = `Skipped. Correct answer: ${countryName}`;
  } else if (view.answer.correct) {
    elements.feedback.textContent = 'Correct';
  } else {
    const correctCountry = countryLookup.get(view.answer.correctId);
    elements.feedback.textContent = `Incorrect. Correct answer: ${correctCountry?.name || 'Unknown'}`;
  }
}
