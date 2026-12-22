const flagAssets = import.meta.glob('/node_modules/flag-icons/flags/4x3/*.svg', {
  import: 'default',
  query: '?url',
});
import { hasFlagAsset, loadFlagAsset } from './flagAssets.js';

let renderGeneration = 0;

export function renderInfoPanel(container, info, onDeselect) {
  const generation = ++renderGeneration;
  container.replaceChildren();
  container.hidden = !info;

  if (!info) return;

  const title = document.createElement('h2');
  title.textContent = info.name;
  container.append(title);

  const capital = document.createElement('p');
  capital.textContent = `Capital: ${info.capital}`;
  container.append(capital);

  const deselect = document.createElement('button');
  deselect.type = 'button';
  deselect.textContent = 'Deselect';
  deselect.addEventListener('click', onDeselect);
  container.append(deselect);

  if (info.flagCode && hasFlagAsset(info.flagCode)) {
    loadFlagAsset(info.flagCode)
      .then((flagAsset) => {
        if (generation !== renderGeneration || container.hidden) return;
        const flag = document.createElement('img');
        flag.src = flagAsset;
        flag.alt = `${info.name} flag`;
        flag.className = 'country-flag';
        flag.addEventListener('error', () => flag.remove(), { once: true });
        container.insertBefore(flag, deselect);
      })
      .catch((error) => {
        console.error(`Unable to load the ${info.name} flag.`, error);
      });
  }
}
