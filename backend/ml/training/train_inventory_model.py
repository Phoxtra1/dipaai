import os
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error


# -----------------------------
# CONFIG
# -----------------------------
DATA_PATH = os.getenv("INVENTORY_DATA_PATH", "data/inventory_data.csv")

MODEL_PATH = os.getenv(
    "INVENTORY_MODEL_PATH",
    "ml/models/inventory_model.pkl"
)


# -----------------------------
# LOAD DATA
# -----------------------------
def load_data():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")

    return pd.read_csv(DATA_PATH)


# -----------------------------
# PREPROCESS
# -----------------------------
def preprocess(df):
    df = df.dropna()

    X = df.iloc[:, :-1]
    y = df.iloc[:, -1]

    return train_test_split(X, y, test_size=0.2, random_state=42)


# -----------------------------
# TRAIN
# -----------------------------
def train_model(X_train, X_test, y_train, y_test):
    model = RandomForestRegressor(
        n_estimators=200,
        random_state=42
    )

    model.fit(X_train, y_train)
    preds = model.predict(X_test)

    print("\n📊 Inventory Model Evaluation")
    print("MAE:", mean_absolute_error(y_test, preds))
    print("MSE:", mean_squared_error(y_test, preds))

    return model


# -----------------------------
# SAVE
# -----------------------------
def save_model(model):
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)

    print(f"\n✅ Model saved to {MODEL_PATH}")


# -----------------------------
# MAIN
# -----------------------------
def main():
    print("\n🚀 Starting Inventory Model Training...")

    df = load_data()
    X_train, X_test, y_train, y_test = preprocess(df)

    model = train_model(X_train, X_test, y_train, y_test)

    save_model(model)

    print("\n🎯 Inventory Model Training Completed Successfully")


if __name__ == "__main__":
    main()
