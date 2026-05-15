# -----------------------------------
# IMPORT MODEL MANAGER
# -----------------------------------
from models.model_manager import (
    run_model_prediction
)

# -----------------------------------
# GENERATE PREDICTION
# -----------------------------------
def generate_prediction(user_input):

    result = run_model_prediction(
        model_key="prediction_model",
        input_data=[len(user_input)]
    )

    if result["success"]:

        return {
            "success": True,
            "engine": "Ode",
            "prediction": (
                f"Ode prediction completed."
            ),
            "confidence": 0.95,
            "data": result["prediction"]
        }

    return {
        "success": False,
        "engine": "Ode",
        "prediction": result["error"]
    }

# -----------------------------------
# GENERATE FORECAST
# -----------------------------------
def generate_forecast(user_input):

    result = run_model_prediction(
        model_key="forecast_model",
        input_data=[len(user_input)]
    )

    if result["success"]:

        return {
            "success": True,
            "engine": "Ode",
            "forecast": (
                f"Ode forecast completed."
            ),
            "confidence": 0.91,
            "data": result["prediction"]
        }

    return {
        "success": False,
        "engine": "Ode",
        "forecast": result["error"]
    }

# -----------------------------------
# GENERATE ANALYSIS
# -----------------------------------
def generate_analysis(user_input):

    result = run_model_prediction(
        model_key="analysis_model",
        input_data=[len(user_input)]
    )

    if result["success"]:

        return {
            "success": True,
            "engine": "Ode",
            "analysis": (
                f"Ode analysis completed."
            ),
            "confidence": 0.89,
            "data": result["prediction"]
        }

    return {
        "success": False,
        "engine": "Ode",
        "analysis": result["error"]
    }
