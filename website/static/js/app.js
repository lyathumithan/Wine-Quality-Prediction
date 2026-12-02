/**
 * WineIQ - Application Controller
 * Handles input synchronization, API communication, and continuous score rendering
 */

const WineIQApp = (function () {
  // Feature definitions with dataset-derived min, max, step, and default medians
  const FEATURE_SPECS = [
    { id: 'fixed_acidity', name: 'Fixed Acidity', min: 4.6, max: 15.9, step: 0.1, default: 7.9, unit: 'g/dm³' },
    { id: 'volatile_acidity', name: 'Volatile Acidity', min: 0.12, max: 1.58, step: 0.01, default: 0.52, unit: 'g/dm³' },
    { id: 'citric_acid', name: 'Citric Acid', min: 0.0, max: 1.0, step: 0.01, default: 0.26, unit: 'g/dm³' },
    { id: 'residual_sugar', name: 'Residual Sugar', min: 0.9, max: 15.5, step: 0.1, default: 2.2, unit: 'g/dm³' },
    { id: 'chlorides', name: 'Chlorides', min: 0.012, max: 0.611, step: 0.001, default: 0.079, unit: 'g/dm³' },
    { id: 'free_sulfur_dioxide', name: 'Free Sulfur Dioxide', min: 1.0, max: 72.0, step: 1.0, default: 14.0, unit: 'mg/dm³' },
    { id: 'total_sulfur_dioxide', name: 'Total Sulfur Dioxide', min: 6.0, max: 289.0, step: 1.0, default: 38.0, unit: 'mg/dm³' },
    { id: 'density', name: 'Density', min: 0.9900, max: 1.0037, step: 0.0001, default: 0.9967, unit: 'g/cm³' },
    { id: 'ph', name: 'pH', min: 2.74, max: 4.01, step: 0.01, default: 3.31, unit: 'pH' },
    { id: 'sulphates', name: 'Sulphates', min: 0.33, max: 2.00, step: 0.01, default: 0.62, unit: 'g/dm³' },
    { id: 'alcohol', name: 'Alcohol', min: 8.4, max: 14.9, step: 0.1, default: 10.2, unit: '% vol' }
  ];

  let currentScore = 5.67; // default median prediction
  const ARC_RADIUS = 80;
  const ARC_LENGTH = Math.PI * ARC_RADIUS; // approx 251.32
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init() {
    setupInputSync();
    setupActions();
    setupCardTilt();
    setupScrollAnimations();
    // Run initial prediction for the default state
    evaluatePrediction();
  }

  function setupCardTilt() {
    if (prefersReducedMotion) return;

    const cards = document.querySelectorAll('.tilt-card');
    cards.forEach((card) => {
      let isHovered = false;

      card.addEventListener('pointerenter', () => {
        isHovered = true;
      });

      card.addEventListener('pointermove', (e) => {
        if (!isHovered) return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const normX = (x - centerX) / centerX;
        const normY = (y - centerY) / centerY;

        // Subtle, elegant tilt limits (max 6.5 degrees)
        const tiltX = -normY * 6.5;
        const tiltY = normX * 6.5;

        card.style.transform = `perspective(1000px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translateY(-4px) scale3d(1.01, 1.01, 1.01)`;
      });

      card.addEventListener('pointerleave', () => {
        isHovered = false;
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0) scale3d(1, 1, 1)';
      });
    });
  }

  function setupScrollAnimations() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.fade-section, .fade-in-up').forEach((el) => {
        el.classList.add('is-visible');
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    document.querySelectorAll('.fade-section, .fade-in-up').forEach((el) => {
      observer.observe(el);
    });
  }

  function setupInputSync() {
    FEATURE_SPECS.forEach((feat) => {
      const rangeEl = document.getElementById(`range_${feat.id}`);
      const numEl = document.getElementById(`num_${feat.id}`);

      if (!rangeEl || !numEl) return;

      // Range slider moves -> update number input
      rangeEl.addEventListener('input', () => {
        numEl.value = rangeEl.value;
      });

      // Number input changes -> update slider
      numEl.addEventListener('input', () => {
        rangeEl.value = numEl.value;
      });
    });
  }

  function setupActions() {
    const form = document.getElementById('winePredictorForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        evaluatePrediction();
      });
    }

    const resetBtn = document.getElementById('btnReset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        resetToDefaults();
      });
    }
  }

  function resetToDefaults() {
    FEATURE_SPECS.forEach((feat) => {
      const rangeEl = document.getElementById(`range_${feat.id}`);
      const numEl = document.getElementById(`num_${feat.id}`);
      if (rangeEl && numEl) {
        rangeEl.value = feat.default;
        numEl.value = feat.default;
      }
    });

    // Reset preset buttons highlight
    document.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.presetKey === 'median_sample');
    });

    evaluatePrediction();
  }

  async function evaluatePrediction() {
    const payload = {};
    FEATURE_SPECS.forEach((feat) => {
      const numEl = document.getElementById(`num_${feat.id}`);
      payload[feat.id] = numEl ? parseFloat(numEl.value) : feat.default;
    });

    const submitBtn = document.getElementById('btnSubmit');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>⏳</span> Evaluating Model...';
    }

    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || 'Inference error');
      }

      const result = await response.json();
      renderPredictionResult(result);
    } catch (err) {
      console.error('Prediction request failed:', err);
      alert('Error calculating prediction: ' + err.message);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>🍷</span> Evaluate Wine Quality';
      }
    }
  }

  function renderPredictionResult(result) {
    const newScore = result.exact_score;
    const scoreValEl = document.getElementById('scoreValueDisplay');
    const scaleNoticeEl = document.getElementById('scaleNoticeDisplay');
    const tierBadgeEl = document.getElementById('tierBadgeDisplay');
    const tierDescEl = document.getElementById('tierDescDisplay');
    const gaugeFillEl = document.getElementById('gaugeFillArc');

    // Display actual predicted score clearly
    if (scaleNoticeEl) {
      scaleNoticeEl.textContent = `Predicted Quality: ${result.predicted_quality} (Scale: 3.0 – 8.0)`;
    }

    // Trigger visual celebration pulse on real result arrival
    const resultCard = document.querySelector('.result-card');
    if (resultCard && !prefersReducedMotion) {
      resultCard.classList.remove('gauge-reaction');
      void resultCard.offsetWidth; // force DOM reflow
      resultCard.classList.add('gauge-reaction');
      setTimeout(() => {
        resultCard.classList.remove('gauge-reaction');
      }, 900);
    }

    // Animate numerical score counter
    animateScoreCount(currentScore, newScore, scoreValEl);
    currentScore = newScore;

    // Update gauge arc (strictly calibrated from 3.0 to 8.0)
    if (gaugeFillEl) {
      const minScale = 3.0;
      const maxScale = 8.0;
      const clampedScore = Math.max(minScale, Math.min(maxScale, newScore));
      const ratio = (clampedScore - minScale) / (maxScale - minScale);
      
      gaugeFillEl.style.strokeDasharray = `${ARC_LENGTH} ${ARC_LENGTH}`;
      const offset = ARC_LENGTH * (1 - ratio);
      gaugeFillEl.style.strokeDashoffset = offset;

      // Color tinting based on quality tier
      if (newScore >= 7.0) {
        gaugeFillEl.style.stroke = '#2E7D32'; // Reserve Green
      } else if (newScore >= 5.0) {
        gaugeFillEl.style.stroke = '#5B1420'; // Classic Burgundy
      } else {
        gaugeFillEl.style.stroke = '#C62828'; // Lower Crimson
      }
    }

    // Update tier badge
    if (tierBadgeEl) {
      tierBadgeEl.className = `tier-badge ${result.tier_class}`;
      tierBadgeEl.textContent = result.tier;
    }

    // Update description
    if (tierDescEl) {
      tierDescEl.textContent = result.tier_description;
    }
  }

  function animateScoreCount(fromVal, toVal, element) {
    if (!element) return;
    const duration = 500;
    const startTime = performance.now();

    function update(time) {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = fromVal + (toVal - fromVal) * eased;
      element.textContent = current.toFixed(2);

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        element.textContent = toVal.toFixed(2);
      }
    }

    requestAnimationFrame(update);
  }

  return {
    init: init,
    evaluatePrediction: evaluatePrediction
  };
})();

// Attach to global window scope for preset interactions
window.WineIQApp = WineIQApp;
document.addEventListener('DOMContentLoaded', WineIQApp.init);
