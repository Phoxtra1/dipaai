import os
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error


DATA_PATH = os.getenv("DEMAND_DATA_PATH", "data/demand_data.csv")

MODEL_PATH = os.getenv(
    "DEMAND_MODEL_PATH",
    "ml/models/demand_model.pkl"
)


def load_data():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Dataset not found at {DATA_PATH}")
    return pd.read_csv(DATA_PATH)


def preprocess(df):
    df = df.dropna()
    X = df.iloc[:, :-1]
    y = df.iloc[:, -1]
    return train_test_split(X, y, test_size=0.2, random_state=42)


def train_model(X_train, X_test, y_train, y_test):
    model = RandomForestRegressor(n_estimators=200, random_state=42)
    model.fit(X_train, y_train)
    preds = model.predict(X_test)

    print("\n📊 Demand Model Evaluation")
    print("MAE:", mean_absolute_error(y_test, preds))
    print("MSE:", mean_squared_error(y_test, preds))

    return model


def save_model(model):
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    print(f"\n✅ Model saved to {MODEL_PATH}")


def main():
    print("\n🚀 Starting Demand Model Training...")

    df = load_data()
    X_train, X_test, y_train, y_test = preprocess(df)

    model = train_model(X_train, X_test, y_train, y_test)

    save_model(model)

    print("\n🎯 Demand Model Training Completed Successfully")


if __name__ == "__main__":
    main()
