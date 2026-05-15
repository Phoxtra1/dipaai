# -----------------------------------
# IMPORT SERVICES
# -----------------------------------
from services.llm_service import (
    generate_text_response
)

from services.ml_service import (
    generate_prediction,
    generate_forecast,
    generate_analysis
)

from services.response_service import (
    success_response,
    error_response
)

# -----------------------------------
# IMPORT CONFIG
# -----------------------------------
from app.config import (
    ENABLE_OPENAI,
    ENABLE_GEMINI,
    ENABLE_ODE_ENGINE
)

# -----------------------------------
# AI ROUTER
# -----------------------------------
def route_ai_request(request):

    task = request.task.lower()

    app_name = request.app_name

    user_input = request.input

    # -----------------------------------
    # PREDICTION TASKS
    # -----------------------------------
    prediction_keywords = [
        "predict",
        "projection",
        "estimate"
    ]

    if any(word in task for word in prediction_keywords):

        if ENABLE_ODE_ENGINE:

            result = generate_prediction(
                user_input
            )

            return success_response(
                engine=result["engine"],
                task=task,
                app_name=app_name,
                response=result["prediction"],
                data={
                    "confidence": result["confidence"]
                }
            )

    # -----------------------------------
    # FORECAST TASKS
    # -----------------------------------
    forecast_keywords = [
        "forecast",
        "future",
        "outlook"
    ]

    if any(word in task for word in forecast_keywords):

        if ENABLE_ODE_ENGINE:

            result = generate_forecast(
                user_input
            )

            return success_response(
                engine=result["engine"],
                task=task,
                app_name=app_name,
                response=result["forecast"],
                data={
                    "confidence": result["confidence"]
                }
            )

    # -----------------------------------
    # ANALYSIS TASKS
    # -----------------------------------
    analysis_keywords = [
        "analyze",
        "analysis",
        "research",
        "evaluate",
        "compare"
    ]

    if any(word in task for word in analysis_keywords):

        if ENABLE_ODE_ENGINE:

            result = generate_analysis(
                user_input
            )

            return success_response(
                engine=result["engine"],
                task=task,
                app_name=app_name,
                response=result["analysis"],
                data={
                    "confidence": result["confidence"]
                }
            )

    # -----------------------------------
    # TEXT / CHAT TASKS
    # -----------------------------------
    text_keywords = [
        "write",
        "chat",
        "generate",
        "summarize",
        "explain"
    ]

    if any(word in task for word in text_keywords):

        # -----------------------------------
        # OPENAI
        # -----------------------------------
        if ENABLE_OPENAI:

            result = generate_text_response(
                "OpenAI",
                user_input
            )

            return success_response(
                engine=result["engine"],
                task=task,
                app_name=app_name,
                response=result["response"]
            )

        # -----------------------------------
        # GEMINI FALLBACK
        # -----------------------------------
        elif ENABLE_GEMINI:

            result = generate_text_response(
                "Gemini",
                user_input
            )

            return success_response(
                engine=result["engine"],
                task=task,
                app_name=app_name,
                response=result["response"]
            )

    # -----------------------------------
    # FALLBACK RESPONSE
    # -----------------------------------
    return error_response(
        engine="Odeneho Core",
        task=task,
        app_name=app_name,
        error="No matching AI engine found."
    )
