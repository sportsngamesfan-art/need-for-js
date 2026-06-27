'use strict'

const CMS_MAX_ENEMIES = 7;
const POLLINATIONS_BASE = 'https://image.pollinations.ai/prompt/';

const cmsOpenBtn = document.getElementById('open-cms');
const cmsModal = document.getElementById('cms-modal');
const cmsCl = document.getElementById('close-cms');
const prePromptInput = document.getElementById('cms-pre-prompt');
const playerPromptInput = document.getElementById('player-prompt');
const genPlayerBtn = document.getElementById('gen-player');
const resetPlayerBtn = document.getElementById('reset-player');
const enemyGlobalPrompt = document.getElementById('enemy-global-prompt');
const genAllEnemiesBtn = document.getElementById('gen-all-enemies');
const resetAllEnemiesBtn = document.getElementById('reset-all-enemies');
const enemiesGrid = document.getElementById('enemies-grid');

let customAssets = JSON.parse(localStorage.getItem('nfjs-custom-assets') || '{}');

buildEnemyGrid();
syncAllPreviews();

function buildEnemyGrid() {
  for (let i = 1; i <= CMS_MAX_ENEMIES; i++) {
    const cell = document.createElement('div');
    cell.classList.add('cms-enemy-cell');
    cell.innerHTML = `
      <div class="asset-preview" id="ep-${i}">
        <span class="asset-label">Enemy ${i}</span>
        <div class="asset-spinner"></div>
      </div>
      <input class="cms-input cms-input--small" id="ep-prompt-${i}" placeholder="e.g. red truck">
      <button class="cms-btn cms-btn--small" data-enemy="${i}">Generate</button>
    `;
    enemiesGrid.appendChild(cell);
  }
}

function syncAllPreviews() {
  const playerPreview = document.getElementById('ep-player');
  setPreviewSrc(playerPreview, customAssets['player'] || './img/player.png');

  for (let i = 1; i <= CMS_MAX_ENEMIES; i++) {
    const el = document.getElementById(`ep-${i}`);
    setPreviewSrc(el, customAssets[`enemy${i}`] || `./img/enemy${i}.png`);
  }
}

function buildPrompt(specific) {
  const pre = prePromptInput.value.trim();
  const s = specific.trim();
  if (!s && !pre) return 'top-down racing car sprite';
  if (!s) return pre;
  if (!pre) return s;
  return `${s}, ${pre}`;
}

function pollinationsUrl(prompt, width, height, seed) {
  const s = seed !== undefined ? seed : Math.floor(Math.random() * 99999);
  return `${POLLINATIONS_BASE}${encodeURIComponent(prompt)}?width=${width}&height=${height}&seed=${s}&nologo=true&model=flux`;
}

function setPreviewSrc(previewEl, url) {
  if (!previewEl) return;
  previewEl.classList.remove('loading', 'error');

  let img = previewEl.querySelector('img');
  if (!img) {
    img = document.createElement('img');
    previewEl.appendChild(img);
  }

  img.onload = () => previewEl.classList.remove('loading');
  img.onerror = () => {
    previewEl.classList.remove('loading');
    previewEl.classList.add('error');
  };
  img.src = url;
}

function setLoading(previewEl) {
  if (!previewEl) return;
  previewEl.classList.add('loading');
  previewEl.classList.remove('error');
}

function saveAsset(key, url) {
  customAssets[key] = url;
  localStorage.setItem('nfjs-custom-assets', JSON.stringify(customAssets));
  document.dispatchEvent(new CustomEvent('assets-updated', { detail: { ...customAssets } }));
}

function removeAsset(key) {
  delete customAssets[key];
  localStorage.setItem('nfjs-custom-assets', JSON.stringify(customAssets));
  document.dispatchEvent(new CustomEvent('assets-updated', { detail: { ...customAssets } }));
}

async function generateAsset(previewEl, prompt, width, height, seed) {
  setLoading(previewEl);
  const url = pollinationsUrl(prompt, width, height, seed);
  // Preload to catch errors before saving
  await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  setPreviewSrc(previewEl, url);
  return url;
}

// ── Event listeners ────────────────────────────────────────────

cmsOpenBtn.addEventListener('click', () => cmsModal.classList.add('show-modal'));
cmsCl.addEventListener('click', () => cmsModal.classList.remove('show-modal'));
window.addEventListener('click', (e) => {
  if (e.target === cmsModal) cmsModal.classList.remove('show-modal');
});

genPlayerBtn.addEventListener('click', async () => {
  const prompt = buildPrompt(playerPromptInput.value || 'player hero racing car, blue and silver');
  const previewEl = document.getElementById('ep-player');
  try {
    const url = await generateAsset(previewEl, prompt, 50, 100);
    saveAsset('player', url);
  } catch {
    previewEl.classList.add('error');
    previewEl.classList.remove('loading');
  }
});

resetPlayerBtn.addEventListener('click', () => {
  removeAsset('player');
  setPreviewSrc(document.getElementById('ep-player'), './img/player.png');
});

genAllEnemiesBtn.addEventListener('click', async () => {
  for (let i = 1; i <= CMS_MAX_ENEMIES; i++) {
    const basePrompt = enemyGlobalPrompt.value || 'obstacle enemy car';
    const prompt = buildPrompt(`${basePrompt}, variant ${i}`);
    const previewEl = document.getElementById(`ep-${i}`);
    try {
      const url = await generateAsset(previewEl, prompt, 50, 100, i * 7919);
      saveAsset(`enemy${i}`, url);
    } catch {
      previewEl.classList.add('error');
      previewEl.classList.remove('loading');
    }
  }
});

resetAllEnemiesBtn.addEventListener('click', () => {
  for (let i = 1; i <= CMS_MAX_ENEMIES; i++) {
    removeAsset(`enemy${i}`);
    setPreviewSrc(document.getElementById(`ep-${i}`), `./img/enemy${i}.png`);
  }
});

enemiesGrid.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-enemy]');
  if (!btn) return;
  const i = parseInt(btn.dataset.enemy, 10);
  const individualPrompt = document.getElementById(`ep-prompt-${i}`).value;
  const base = individualPrompt || enemyGlobalPrompt.value || 'obstacle enemy car';
  const prompt = buildPrompt(`${base}, variant ${i}`);
  const previewEl = document.getElementById(`ep-${i}`);
  try {
    const url = await generateAsset(previewEl, prompt, 50, 100, i * 7919);
    saveAsset(`enemy${i}`, url);
  } catch {
    previewEl.classList.add('error');
    previewEl.classList.remove('loading');
  }
});
