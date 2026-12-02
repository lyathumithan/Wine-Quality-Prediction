# WineIQ - Red Wine Quality Prediction Website

WineIQ is an enological machine learning web application built with **Flask**, **HTML5**, **CSS3**, and **Vanilla JavaScript**. It connects directly to the trained Scikit-Learn `RandomForestRegressor` model (`../wine_quality_model.pkl`) to evaluate wine quality in real time based on 11 chemical properties.

---

## Features

- **Live Model Predictions**: Executes real inference with the trained `RandomForestRegressor` model (no fake predictions).
- **Dataset-Calibrated Scale**: Predictions are output as continuous scores within the verified UCI dataset scale (**3.0 to 8.0**), e.g., `Predicted Quality: 5.82`.
- **Dynamic Feature Importance**: Feature importance values are extracted on demand directly from `model.feature_importances_` rather than hardcoded.
- **Strict Distinction**: Clear separation between global model-wide feature importance (training weights) and individual prediction values.
- **Verified Benchmark Presets**: Benchmark samples extracted directly from rows in `data/winequality-red.csv` for quick testing.
- **Modern Responsive Design**: Premium Burgundy, Warm Cream, and Subtle Gold palette with dual slider/number synchronization and animated score gauges.

---

## Directory Structure

```
website/
├── static/
│   ├── css/
│   │   ├── style.css           # WineIQ brand design system & typography
│   │   └── dashboard.css       # Predictor layout, gauges, slider controls & charts
│   └── js/
│       ├── app.js              # Dual input sync, API client, continuous score animator
│       ├── charts.js           # Dynamic SVG charts for real feature importance & distribution
│       └── presets.js          # Loads verified benchmark samples from /api/presets
├── templates/
│   └── index.html              # Single-page application template
├── server.py                   # Python Flask backend server and REST API
├── requirements.txt            # Python dependencies for the website
└── README.md                   # Documentation
```

---

## How to Run

1. Make sure your Python virtual environment is activated:
   ```bash
   # Windows PowerShell
   .\.venv\Scripts\Activate.ps1
   ```

2. Verify or install the required packages:
   ```bash
   pip install -r website/requirements.txt
   ```

3. Start the Flask application:
   ```bash
   python website/server.py
   ```

4. Open your web browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

---

## API Endpoints

- `GET /`: Renders the WineIQ application.
- `POST /api/predict`: Receives JSON payload of 11 chemical properties and returns `{ predicted_quality, exact_score, tier, tier_description, target_scale }`.
- `GET /api/model-stats`: Dynamically returns `model.feature_importances_`, evaluation metrics (MAE: 0.42, R²: 0.54), target scale (3.0 – 8.0), and quality counts.
- `GET /api/presets`: Returns verified benchmark samples from `data/winequality-red.csv`.
- `GET /api/health`: Health status and confirmation that the model is loaded.
