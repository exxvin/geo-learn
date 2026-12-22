const flagAssets = import.meta.glob('/node_modules/flag-icons/flags/4x3/*.svg', {
  import: 'default',
  query: '?url',
});

function getFlagAssetLoader(cca2) {
  if (typeof cca2 !== 'string' || !cca2) return null;
  return flagAssets[`/node_modules/flag-icons/flags/4x3/${cca2.toLowerCase()}.svg`] || null;
}

export function hasFlagAsset(cca2) {
  return getFlagAssetLoader(cca2) !== null;
}

export function loadFlagAsset(cca2) {
  const loadAsset = getFlagAssetLoader(cca2);
  if (!loadAsset) throw new Error(`No local flag asset is available for ${cca2}.`);
  return loadAsset();
}
