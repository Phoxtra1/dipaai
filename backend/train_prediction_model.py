# -----------------------------------
# TRAIN ODE PREDICTION MODEL
# -----------------------------------

from sklearn.linear_model import LinearRegression
import numpy as np
import joblib
import os

# -----------------------------------
# SAMPLE TRAINING DATA
# -----------------------------------

# Years of experience
X = np.array([
    [1],
    [2],
    [3],
    [4],
    [5],
    [6],
    [7],
    [8]
])

# Sales performance
y = np.array([
    100,
    150,
    200,
    250,
    300,
    350,
    400,
    450
])

# -----------------------------------
# CREATE MODEL
# -----------------------------------
model = LinearRegression()

# -----------------------------------
# TRAIN MODEL
# -----------------------------------
model.fit(X, y)

# -----------------------------------
# CREATE MODEL DIRECTORY
# -----------------------------------
os.makedirs(
    "models/trained_models",
    exist_ok=True
)

# -----------------------------------
# SAVE MODEL
# -----------------------------------
joblib.dump(
    model,
    "models/trained_models/prediction_model.pkl"
)

print(
    "Ode Prediction Model Trained Successfully."
)
