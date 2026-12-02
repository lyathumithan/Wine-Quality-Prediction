/**
 * WineIQ - Presets Controller
 * Fetches verified benchmark samples extracted directly from the UCI dataset
 */

const PresetsModule = (function () {
  let presetsCache = {};

  async function loadPresets() {
    try {
      const response = await fetch('/api/presets');
      if (!response.ok) {
        throw new Error(`Failed to fetch presets: ${response.status}`);
      }
      presetsCache = await response.json();
      renderPresetButtons();
    } catch (err) {
      console.error('Error loading presets:', err);
    }
  }

  function renderPresetButtons() {
    const container = document.getElementById('presetsList');
    if (!container) return;

    container.innerHTML = '';

    // Render buttons for each verified preset
    Object.entries(presetsCache).forEach(([key, preset], idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `preset-btn ${idx === 1 ? 'active' : ''}`; // default median active
      btn.dataset.presetKey = key;
      btn.title = preset.description;
      btn.innerHTML = `<span>🍷</span> ${preset.label}`;

      btn.addEventListener('click', () => {
        applyPreset(key);
      });

      container.appendChild(btn);
    });
  }

  function applyPreset(presetKey) {
    const preset = presetsCache[presetKey];
    if (!preset || !preset.data) return;

    // Update active button state
    document.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.presetKey === presetKey);
    });

    // Populate each property into form
    Object.entries(preset.data).forEach(([propName, value]) => {
      // Find input element by normalized id or data-feature
      const idSafe = propName.replace(/\s+/g, '_').toLowerCase();
      const numInput = document.getElementById(`num_${idSafe}`);
      const rangeInput = document.getElementById(`range_${idSafe}`);

      if (numInput && rangeInput) {
        numInput.value = value;
        rangeInput.value = value;
        // Trigger input event to update visual feedback
        numInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    // Automatically trigger prediction evaluation on preset selection
    if (window.WineIQApp && typeof window.WineIQApp.evaluatePrediction === 'function') {
      window.WineIQApp.evaluatePrediction();
    }
  }

  return {
    init: loadPresets,
    applyPreset: applyPreset,
    getPresets: () => presetsCache
  };
})();

document.addEventListener('DOMContentLoaded', PresetsModule.init);
