import os
import joblib

# -----------------------------------
# IMPORT MODEL REGISTRY
# -----------------------------------
from models.model_registry import MODEL_REGISTRY

# -----------------------------------
# LOADED MODELS CACHE
# -----------------------------------
LOADED_MODELS = {}

# -----------------------------------
# BASE MODEL DIRECTORY
# -----------------------------------
BASE_MODEL_PATH = "models/trained_models"

# -----------------------------------
# LOAD SINGLE MODEL
# -----------------------------------
def load_model(model_key):

    # -----------------------------------
    # CHECK IF MODEL EXISTS
    # -----------------------------------
    if model_key not in MODEL_REGISTRY:

        raise ValueError(
            f"Model '{model_key}' not found in registry."
        )

    model_info = MODEL_REGISTRY[model_key]

    model_file = model_info["file"]

    model_path = os.path.join(
        BASE_MODEL_PATH,
        model_file
    )

    # -----------------------------------
    # CHECK FILE EXISTENCE
    # -----------------------------------
    if not os.path.exists(model_path):

        raise FileNotFoundError(
            f"Model file not found: {model_path}"
        )

    # -----------------------------------
    # LOAD MODEL
    # -----------------------------------
    model = joblib.load(model_path)

    # -----------------------------------
    # CACHE MODEL
    # -----------------------------------
    LOADED_MODELS[model_key] = model

    return model

# -----------------------------------
# RELOAD SINGLE MODEL
# -----------------------------------
def reload_model(model_key):
    """Forces a reload of a specific model from disk into the cache."""
    # Remove from cache if exists
    if model_key in LOADED_MODELS:
        del LOADED_MODELS[model_key]
        
    return load_model(model_key)

# -----------------------------------
# GET LOADED MODEL
# -----------------------------------
def get_model(model_key):

    # -----------------------------------
    # RETURN CACHED MODEL
    # -----------------------------------
    if model_key in LOADED_MODELS:

        return LOADED_MODELS[model_key]

    # -----------------------------------
    # OTHERWISE LOAD MODEL
    # -----------------------------------
    return load_model(model_key)

# -----------------------------------
# LOAD ALL ACTIVE MODELS
# -----------------------------------
def load_all_models():

    loaded = []

    for model_key, model_info in MODEL_REGISTRY.items():

        if model_info["status"] == "active":

            try:

                load_model(model_key)

                loaded.append(model_key)

            except Exception as e:

                print(
                    f"Failed to load {model_key}: {e}"
                )

    return loaded
