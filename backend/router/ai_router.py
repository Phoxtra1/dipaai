from datetime import datetime

# -----------------------------------
# IMPORT CONFIG
# -----------------------------------
from app.config import (
    ENABLE_OPENAI,
    ENABLE_GEMINI,
    ENABLE_ODE_ENGINE,
    ODE_ENGINE_NAME
)

# -----------------------------------
# AI ROUTER ENGINE
# -----------------------------------
def route_ai_request(request):

    task = request.task.lower()
    user_input = request.input
    app_name = request.app_name

    # -----------------------------------
    # DEFAULT RESPONSE TEMPLATE
    # -----------------------------------
    response = {
        "success": True,
        "app": app_name,
        "task": task,
        "engine": None,
        "response": None,
        "timestamp": datetime.utcnow()
    }

    # -----------------------------------
    # ODE PREDICTION ENGINE
    # -----------------------------------
    prediction_keywords = [
        "predict",
        "forecast",
        "estimate",
        "projection"
    ]

    if any(word in task for word in prediction_keywords):

        if ENABLE_ODE_ENGINE:

            response["engine"] = ODE_ENGINE_NAME

            response["response"] = (
                f"{ODE_ENGINE_NAME} prediction engine "
                f"processed request: {user_input}"
            )

            return response

    # -----------------------------------
    # OPENAI WRITING / CHAT ENGINE
    # -----------------------------------
    writing_keywords = [
        "write",
        "chat",
        "generate",
        "summarize",
        "explain"
    ]

    if any(word in task for word in writing_keywords):

        if ENABLE_OPENAI:

            response["engine"] = "OpenAI"

            response["response"] = (
                "OpenAI engine selected for "
                "language generation task"
            )

            return response

    # -----------------------------------
    # GEMINI ANALYSIS ENGINE
    # -----------------------------------
    analysis_keywords = [
        "analyze",
        "research",
        "evaluate",
        "compare"
    ]

    if any(word in task for word in analysis_keywords):

        if ENABLE_GEMINI:

            response["engine"] = "Gemini"

            response["response"] = (
                "Gemini engine selected for "
                "analysis task"
            )

            return response

    # -----------------------------------
    # FALLBACK ENGINE
    # -----------------------------------
    response["engine"] = "Odeneho Core"

    response["response"] = (
        "No specialized engine matched. "
        "Using Odeneho default processing."
    )

    return response
