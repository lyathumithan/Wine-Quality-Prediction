/**
 * WineIQ - Model Analytics & Visualizations
 * Dynamically renders verified model statistics and actual feature importances
 */

const ChartsModule = (function () {
  let statsData = null;
  let hasAnimated = false;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function init() {
    try {
      const response = await fetch('/api/model-stats');
      if (!response.ok) {
        throw new Error(`Failed to load model stats: ${response.status}`);
      }
      statsData = await response.json();
      renderMetrics();
      renderFeatureImportances();
      renderQualityDistribution();
      setupViewportTrigger();
    } catch (err) {
      console.error('Error loading analytics:', err);
    }
  }

  function setupViewportTrigger() {
    const analyticsSection = document.getElementById('analytics');
    if (!analyticsSection || prefersReducedMotion || !('IntersectionObserver' in window)) {
      animateAllCharts();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            hasAnimated = true;
            animateAllCharts();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(analyticsSection);
  }

  function animateAllCharts() {
    const featureContainer = document.getElementById('featureBarsContainer');
    if (featureContainer) {
      const fills = featureContainer.querySelectorAll('.feature-bar-fill');
      fills.forEach((el, idx) => {
        setTimeout(() => {
          el.style.width = el.getAttribute('data-target-width');
        }, prefersReducedMotion ? 0 : idx * 45); // staggered reveal
      });
    }

    const distContainer = document.getElementById('distributionBarsContainer');
    if (distContainer) {
      const distFills = distContainer.querySelectorAll('.dist-bar-fill');
      distFills.forEach((el, idx) => {
        setTimeout(() => {
          el.style.height = el.getAttribute('data-target-height');
        }, prefersReducedMotion ? 0 : idx * 60); // staggered reveal
      });
    }
  }

  function renderMetrics() {
    if (!statsData) return;

    const elMae = document.getElementById('metricMae');
    const elR2 = document.getElementById('metricR2');
    const elSamples = document.getElementById('metricSamples');
    const elScale = document.getElementById('metricScale');

    if (elMae) elMae.textContent = statsData.evaluation_metrics.mae.toFixed(2);
    if (elR2) elR2.textContent = statsData.evaluation_metrics.r2_score.toFixed(2);
    if (elSamples) elSamples.textContent = statsData.total_samples.toLocaleString();
    if (elScale) elScale.textContent = `${statsData.target_scale.min} – ${statsData.target_scale.max}`;
  }

  function renderFeatureImportances() {
    if (!statsData || !statsData.feature_importances) return;

    const container = document.getElementById('featureBarsContainer');
    if (!container) return;

    container.innerHTML = '';

    const importances = statsData.feature_importances;
    // Find maximum importance for scaling bar fill relative to highest
    const maxVal = Math.max(...Object.values(importances));

    // Sort descending by value to guarantee correct ranking
    const sortedEntries = Object.entries(importances).sort((a, b) => b[1] - a[1]);

    sortedEntries.forEach(([featName, val]) => {
      const pct = (val * 100).toFixed(2);
      const widthPct = Math.round((val / maxVal) * 100);

      const item = document.createElement('div');
      item.className = 'feature-bar-item';
      item.innerHTML = `
        <div class="feature-bar-label-row">
          <span style="text-transform: capitalize;">${escapeHtml(featName)}</span>
          <span class="feature-bar-val">${pct}%</span>
        </div>
        <div class="feature-bar-track" title="${pct}% model importance weight">
          <div class="feature-bar-fill" style="width: 0%;" data-target-width="${widthPct}%"></div>
        </div>
      `;

      container.appendChild(item);
    });
  }

  function renderQualityDistribution() {
    if (!statsData || !statsData.quality_distribution) return;

    const container = document.getElementById('distributionBarsContainer');
    if (!container) return;

    container.innerHTML = '';

    const distribution = statsData.quality_distribution;
    const maxCount = Math.max(...Object.values(distribution));

    Object.entries(distribution).forEach(([score, count]) => {
      const heightPct = Math.round((count / maxCount) * 100);

      const col = document.createElement('div');
      col.className = 'dist-bar-col';
      col.innerHTML = `
        <div class="dist-bar-count">${count}</div>
        <div class="dist-bar-fill" style="height: 0%;" data-target-height="${heightPct}%" title="${count} samples with quality score ${score}"></div>
        <div class="dist-bar-label">Score ${score}</div>
      `;

      container.appendChild(col);
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  return {
    init: init
  };
})();

document.addEventListener('DOMContentLoaded', ChartsModule.init);
