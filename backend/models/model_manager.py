# -----------------------------------
# MODEL MANAGER
# -----------------------------------

from datetime import datetime

# -----------------------------------
# IMPORT MODEL SYSTEMS
# -----------------------------------
from models.model_registry import MODEL_REGISTRY
from models.model_loader import get_model, reload_model

# -----------------------------------
# GET MODEL INFORMATION
# -----------------------------------
def get_model_info(model_key):

    if model_key not in MODEL_REGISTRY:

        return {
            "success": False,
            "error": f"Model '{model_key}' not found."
        }

    return {
        "success": True,
        "model": MODEL_REGISTRY[model_key]
    }

# -----------------------------------
# LIST ALL MODELS
# -----------------------------------
def list_models():

    return {
        "success": True,
        "models": MODEL_REGISTRY
    }

# -----------------------------------
# RUN MODEL PREDICTION
# -----------------------------------
def run_model_prediction(
    model_key,
    input_data
):

    try:

        # -----------------------------------
        # LOAD MODEL
        # -----------------------------------
        model = get_model(model_key)

        # -----------------------------------
        # RUN PREDICTION
        # -----------------------------------
        prediction = model.predict([input_data])

        return {
            "success": True,
            "model": model_key,
            "prediction": prediction.tolist(),
            "timestamp": datetime.utcnow()
        }

    except Exception as e:

        return {
            "success": False,
            "model": model_key,
            "error": str(e),
            "timestamp": datetime.utcnow()
        }

# -----------------------------------
# CHECK MODEL STATUS
# -----------------------------------
def check_model_status(model_key):

    if model_key not in MODEL_REGISTRY:

        return {
            "success": False,
            "status": "not_found"
        }

    return {
        "success": True,
        "status": MODEL_REGISTRY[model_key]["status"]
    }

# -----------------------------------
# RELOAD MODEL IN MEMORY
# -----------------------------------
def reload_model_engine(model_key):
    try:
        reload_model(model_key)
        return {
            "success": True,
            "message": f"Model '{model_key}' reloaded successfully."
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }
