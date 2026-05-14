import os
from dotenv import load_dotenv

# -----------------------------------
# LOAD ENVIRONMENT VARIABLES
# -----------------------------------
load_dotenv()

# -----------------------------------
# APPLICATION SETTINGS
# -----------------------------------
APP_NAME = "Odeneho AI Gateway"
APP_VERSION = "1.0.0"

# -----------------------------------
# SERVER SETTINGS
# -----------------------------------
HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", 8000))

# -----------------------------------
# OPENAI SETTINGS
# -----------------------------------
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

# -----------------------------------
# GEMINI SETTINGS
# -----------------------------------
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# -----------------------------------
# MODEL SETTINGS
# -----------------------------------
MODEL_PATH = os.getenv(
    "MODEL_PATH",
    "models/trained_models"
)

# -----------------------------------
# LOGGING SETTINGS
# -----------------------------------
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")

# -----------------------------------
# SECURITY SETTINGS
# -----------------------------------
ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS",
    "*"
).split(",")

# -----------------------------------
# ODE AI ENGINE
# -----------------------------------
ODE_ENGINE_NAME = os.getenv(
    "ODE_ENGINE_NAME",
    "Ode"
)

ENABLE_ODE_ENGINE = os.getenv(
    "ENABLE_ODE_ENGINE",
    "true"
).lower() == "true"

ODE_MODEL_PATH = os.getenv(
    "ODE_MODEL_PATH",
    "models/trained_models"
)

ODE_ENGINE_VERSION = os.getenv(
    "ODE_ENGINE_VERSION",
    "1.0.0"
)
# -----------------------------------
# AI ROUTING SETTINGS
# -----------------------------------
ENABLE_OPENAI = os.getenv(
    "ENABLE_OPENAI",
    "true"
).lower() == "true"

ENABLE_GEMINI = os.getenv(
    "ENABLE_GEMINI",
    "true"
).lower() == "true"

ENABLE_LOCAL_MODELS = os.getenv(
    "ENABLE_LOCAL_MODELS",
    "true"
).lower() == "true"
