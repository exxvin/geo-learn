const BOXES = [1, 2, 3, 4, 5];

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function renderProgressView(container, rows) {
  const cards = rows.map((row) => {
    const card = createElement('article', 'progress-card');
    const heading = createElement('h3', '', row.type);
    const best = createElement(
      'p',
      '',
      `Best: ${row.best === null ? 'none yet' : `${row.best.score} / 10`}`,
    );
    const learned = createElement('p', '', `Learned: ${row.learned} / ${row.eligible}`);
    const meter = createElement('div', 'progress-meter');
    const fill = createElement('div', 'progress-meter-fill');
    const ratio = row.eligible ? (row.learned / row.eligible) * 100 : 0;
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-valuemin', '0');
    meter.setAttribute('aria-valuemax', String(row.eligible));
    meter.setAttribute('aria-valuenow', String(row.learned));
    meter.setAttribute('aria-label', `${row.learned} of ${row.eligible} cards learned`);
    fill.style.width = `${ratio}%`;
    meter.append(fill);

    const due = createElement('p', '', `Due today: ${row.due}`);
    const boxes = createElement('ul', 'box-counts');
    for (const box of BOXES) {
      const item = createElement('li');
      item.append(
        createElement('strong', '', String(row.boxes[box])),
        createElement('span', '', `Box ${box}`),
      );
      boxes.append(item);
    }

    card.append(heading, best, learned, meter, due, boxes);
    return card;
  });

  container.replaceChildren(...cards);
}
