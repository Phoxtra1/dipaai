import os
import joblib
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor

# -----------------------------------
# ODEAI ML TRAINING PIPELINE
# -----------------------------------
# Automated pipeline to train and save the core native ML models.

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "trained_models")

def generate_dummy_data(size=100):
    """Generates synthetic data for the early-stage native ML models."""
    X = np.random.rand(size, 1) * 10
    y = X.squeeze() * 50 + np.random.randn(size) * 10
    return X, y

def train_prediction_model():
    print("Training Prediction Engine...")
    X, y = generate_dummy_data()
    model = LinearRegression()
    model.fit(X, y)
    
    os.makedirs(MODELS_DIR, exist_ok=True)
    joblib.dump(model, os.path.join(MODELS_DIR, "prediction_model.pkl"))
    print("Prediction Engine trained and saved.")

def train_forecast_model():
    print("Training Forecast Engine...")
    X, y = generate_dummy_data(200)
    model = RandomForestRegressor(n_estimators=50, random_state=42)
    model.fit(X, y)
    
    os.makedirs(MODELS_DIR, exist_ok=True)
    joblib.dump(model, os.path.join(MODELS_DIR, "forecast_model.pkl"))
    print("Forecast Engine trained and saved.")

def train_analysis_model():
    print("Training Analysis Engine...")
    X, y = generate_dummy_data()
    model = LinearRegression()
    model.fit(X, y)
    
    os.makedirs(MODELS_DIR, exist_ok=True)
    joblib.dump(model, os.path.join(MODELS_DIR, "analysis_model.pkl"))
    print("Analysis Engine trained and saved.")

def run_full_pipeline():
    """Runs the entire training pipeline for all active models in the registry."""
    print("Starting OdeAI Full Training Pipeline...")
    train_prediction_model()
    train_forecast_model()
    train_analysis_model()
    print("Pipeline Complete.")

if __name__ == "__main__":
    run_full_pipeline()
