# 🍷 WineIQ – Wine Quality Prediction

An interactive Machine Learning web application that predicts wine quality using physicochemical properties and a trained Random Forest Regression model.

\<p align="center">   \<a href="[https://lyathumithan.pythonanywhere.com](https://lyathumithan.pythonanywhere.com)">     \<strong>🌐 Live Demo – Try WineIQ\</strong>   \</a> \</p>

## 📌 Project Overview

WineIQ is a Machine Learning-based web application designed to predict wine quality based on its physicochemical properties.

Users can enter different wine characteristics and receive a predicted quality score through an interactive web interface.

## ✨ Key Features

- Wine quality prediction using Machine Learning.
- Trained Random Forest Regression model.
- Interactive web-based prediction interface.
- Flask backend with REST API endpoints.
- Dataset analysis using 1,599 red wine samples.
- Interactive 3D wine bottle visualization using Three.js.
- Deployed and accessible online.

## 🛠️ Technologies Used

**Programming Language**

- Python
- JavaScript

**Machine Learning & Data Science**

- Scikit-learn
- Pandas
- NumPy
- Matplotlib

**Backend**

- Flask
- REST API
- Joblib

**Frontend**

- HTML
- CSS
- JavaScript
- Three.js

**Deployment & Tools**

- PythonAnywhere
- GitHub
- Google Antigravity

## 📊 Dataset

The project uses the Red Wine Quality dataset from the UCI Machine Learning Repository.

- Total samples: 1,599
- Input features: 11 physicochemical properties
- Target variable: Quality

## 🧠 Machine Learning Model

**Algorithm:** Random Forest Regression

**Model Evaluation:**

- Mean Absolute Error (MAE): 0.42
- R² Score: 0.54

The model was trained to predict wine quality based on its physicochemical characteristics.

## ⚙️ Project Workflow

1. Load the Red Wine Quality dataset.
2. Perform data exploration and analysis.
3. Conduct Exploratory Data Analysis (EDA).
4. Prepare input features and target variable.
5. Split the dataset into training and testing sets.
6. Train the Random Forest Regression model.
7. Evaluate model performance using MAE and R².
8. Save the trained model using Joblib.
9. Integrate the model with a Flask backend.
10. Develop the interactive web interface.
11. Deploy the application using PythonAnywhere.

## 🚀 Run Locally

Clone the repository:

```bash
git clone https://github.com/lyathumithan/Wine-Quality-Prediction.git
```

Navigate to the project directory:

```bash
cd Wine-Quality-Prediction
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the Flask application:

```bash
python website/server.py
```

Open your browser and visit:

```text
http://127.0.0.1:5000
```

## 🌐 Live Deployment

The application is deployed using PythonAnywhere.

**Live Website:** [https://lyathumithan.pythonanywhere.com](https://lyathumithan.pythonanywhere.com)

## 👨‍💻 Developer

**Yathumithan**

Computer Science Undergraduate

GitHub: [https://github.com/lyathumithan](https://github.com/lyathumithan)

---

⭐ If you find this project interesting, feel free to explore the repository!
