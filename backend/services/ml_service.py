from models.model_manager import run_model_prediction
from services.response_service import bi_response, error_response


# -----------------------------------
# BASE EXECUTION WRAPPER
# -----------------------------------
def _run(model_key, user_input, label, confidence):

    result = run_model_prediction(
        model_key=model_key,
        input_data=[len(user_input)]  # TEMP placeholder (we improve later)
    )

    if result["success"]:
        return {
            "success": True,
            "engine": "Ode",
            label: f"Ode {label} completed.",
            "confidence": confidence,
            "data": result["prediction"]
        }

    return error_response(
        engine="Ode BI Engine",
        task=label,
        app_name="Odeneho",
        error=result.get("error", "Unknown error")
    )

# -----------------------------------
# GENERATE FORECAST
# -----------------------------------
def generate_forecast(user_input):

    result = run_model_prediction(
        model_key="forecast_model",
        input_data=[len(user_input)]
    )

    if result["success"]:

        return bi_response(
            engine="Ode BI Engine",
            module="Forecast Intelligence",
            prediction="Forecast generated successfully",
            confidence=0.91,
            data=result["prediction"]
        )

    return error_response(
        engine="Ode BI Engine",
        task="forecast",
        app_name="Odeneho",
        error=result["error"]
    )

# -----------------------------------
# INVENTORY ENGINE (NEW - ADD THIS)
# -----------------------------------
def generate_inventory(user_input):
    return _run(
        model_key="inventory_model",
        user_input=user_input,
        label="inventory",
        confidence=0.93
    )


# -----------------------------------
# MARKET ENGINE
# -----------------------------------
def generate_market(user_input):
    return _run(
        model_key="market_model",
        user_input=user_input,
        label="market",
        confidence=0.90
    )


# -----------------------------------
# DEMAND ENGINE
# -----------------------------------
def generate_demand(user_input):
    return _run(
        model_key="demand_model",
        user_input=user_input,
        label="demand",
        confidence=0.92
    )


# -----------------------------------
# FULL INTELLIGENCE COMBINATION (NEXT STEP READY)
# -----------------------------------
def generate_full_ai_response(user_input):

    return {
        "forecast": generate_forecast(user_input),
        "inventory": generate_inventory(user_input),
        "market": generate_market(user_input),
        "demand": generate_demand(user_input)
    }
