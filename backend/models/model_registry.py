# -----------------------------------
# ODE MODEL REGISTRY
# -----------------------------------

MODEL_REGISTRY = {

    # -----------------------------------
    # GENERAL PREDICTION MODEL
    # -----------------------------------
    "prediction_model": {
        "name": "Ode Prediction Engine",
        "version": "1.0.0",
        "type": "prediction",
        "status": "active",
        "file": "prediction_model.pkl"
    },

    # -----------------------------------
    # FORECAST MODEL
    # -----------------------------------
    "forecast_model": {
        "name": "Ode Forecast Engine",
        "version": "1.0.0",
        "type": "forecast",
        "status": "active",
        "file": "forecast_model.pkl"
    },

    # -----------------------------------
    # ANALYSIS MODEL
    # -----------------------------------
    "analysis_model": {
        "name": "Ode Analysis Engine",
        "version": "1.0.0",
        "type": "analysis",
        "status": "active",
        "file": "analysis_model.pkl"
    }

}
