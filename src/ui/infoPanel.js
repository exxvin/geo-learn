import { hasFlagAsset, loadFlagAsset } from './flagAssets.js';

let renderGeneration = 0;

export function renderInfoPanel(container, info, onDeselect) {
  const generation = ++renderGeneration;
  container.replaceChildren();

  const title = document.createElement('h2');
  title.textContent = info ? info.name : 'Select a country';
  container.append(title);

  if (!info) {
    const instructions = document.createElement('p');
    instructions.textContent = 'Choose a country on the map to see its details.';
    container.append(instructions);
    return;
  }

  const capital = document.createElement('p');
  capital.textContent = `Capital: ${info.capital}`;
  container.append(capital);

  const flagSlot = document.createElement('div');
  flagSlot.className = 'country-flag-slot';
  container.append(flagSlot);

  const deselect = document.createElement('button');
  deselect.type = 'button';
  deselect.className = 'secondary-button';
  deselect.textContent = 'Deselect';
  deselect.addEventListener('click', onDeselect);
  container.append(deselect);

  if (info.flagCode && hasFlagAsset(info.flagCode)) {
    Promise.resolve()
      .then(() => loadFlagAsset(info.flagCode))
      .then((flagAsset) => {
        if (generation !== renderGeneration) return;
        const flag = document.createElement('img');
        flag.src = flagAsset;
        flag.alt = `${info.name} flag`;
        flag.className = 'country-flag';
        flag.addEventListener(
          'error',
          () => {
            if (generation !== renderGeneration) return;
            flag.remove();
            flagSlot.textContent = 'Flag unavailable';
          },
          { once: true },
        );
        flagSlot.append(flag);
      })
      .catch((error) => {
        console.error(`Unable to load the ${info.name} flag.`, error);
        if (generation !== renderGeneration) return;
        flagSlot.textContent = 'Flag unavailable';
      });
  } else {
    flagSlot.textContent = 'Flag unavailable';
  }
}
