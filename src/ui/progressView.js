const BOXES = [1, 2, 3, 4, 5];

function createCell(tagName, text) {
  const cell = document.createElement(tagName);
  cell.textContent = text;
  return cell;
}

export function renderProgressView(container, rows) {
  const table = document.createElement('table');
  const head = document.createElement('thead');
  const headerRow = document.createElement('tr');
  for (const label of ['Type', 'Best', 'Learned / eligible', 'Due today', ...BOXES.map((box) => `Box ${box}`)]) {
    headerRow.append(createCell('th', label));
  }
  head.append(headerRow);

  const body = document.createElement('tbody');
  for (const row of rows) {
    const tableRow = document.createElement('tr');
    tableRow.append(createCell('th', row.type));
    tableRow.append(
      createCell('td', row.best === null ? 'none yet' : `${row.best.score} / 10`),
    );
    tableRow.append(createCell('td', `${row.learned} / ${row.eligible}`));
    tableRow.append(createCell('td', String(row.due)));
    for (const box of BOXES) tableRow.append(createCell('td', String(row.boxes[box])));
    body.append(tableRow);
  }

  table.append(head, body);
  container.replaceChildren(table);
}
