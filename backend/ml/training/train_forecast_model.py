import os
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error


# -----------------------------
# CONFIG
# -----------------------------
DATA_PATH = os.getenv("FORECAST_DATA_PATH", "data/forecast_data.csv")
MODEL_OUTPUT_PATH = os.getenv(
    "FORECAST_MODEL_PATH",
    "ml/models/forecast_model.pkl"
)


# -----------------------------
# LOAD DATA
# -----------------------------
def load_data():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)
    return df


# -----------------------------
# PREPROCESSING
# -----------------------------
def preprocess(df):
    """
    Expected format example:
    - date
    - feature columns (e.g. sales, price, traffic)
    - target column: demand or forecast_value
    """

    df = df.dropna()

    # Example: assume last column is target
    X = df.iloc[:, :-1]
    y = df.iloc[:, -1]

    return train_test_split(X, y, test_size=0.2, random_state=42)


# -----------------------------
# TRAIN MODEL
# -----------------------------
def train_model(X_train, X_test, y_train, y_test):
    model = RandomForestRegressor(
        n_estimators=200,
        random_state=42
    )

    model.fit(X_train, y_train)
    predictions = model.predict(X_test)

    mae = mean_absolute_error(y_test, predictions)
    mse = mean_squared_error(y_test, predictions)

    print("\n📊 Forecast Model Evaluation")
    print(f"MAE: {mae}")
    print(f"MSE: {mse}")

    return model


# -----------------------------
# SAVE MODEL
# -----------------------------
def save_model(model):
    os.makedirs(os.path.dirname(MODEL_OUTPUT_PATH), exist_ok=True)
    joblib.dump(model, MODEL_OUTPUT_PATH)
    print(f"\n✅ Model saved to {MODEL_OUTPUT_PATH}")


# -----------------------------
# MAIN PIPELINE
# -----------------------------
def main():
    print("\n🚀 Starting Forecast Model Training...")

    df = load_data()
    X_train, X_test, y_train, y_test = preprocess(df)

    model = train_model(X_train, X_test, y_train, y_test)

    save_model(model)

    print("\n🎯 Forecast Model Training Completed Successfully")


if __name__ == "__main__":
    main()
