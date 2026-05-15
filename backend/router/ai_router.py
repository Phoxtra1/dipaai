from services.llm_service import generate_text_response
from services.response_service import success_response, error_response
from services.fusion_service import generate_fused_response
from app.config import ENABLE_OPENAI, ENABLE_GEMINI, ENABLE_ODE_ENGINE

from fastapi import APIRouter

router = APIRouter()


# -----------------------------------
# CORE AI ROUTER (LOGIC ONLY)
# -----------------------------------
def route_ai_request(request):

    task = request.task.lower()
    app_name = request.app_name
    user_input = request.input


    # -----------------------------------
    # ML + FUSION INTELLIGENCE (SINGLE PATH)
    # -----------------------------------
    ml_keywords = [
        "predict",
        "forecast",
        "analysis",
        "evaluate",
        "compare",
        "future",
        "outlook",
        "estimate"
    ]

    if any(word in task for word in ml_keywords):

        if ENABLE_ODE_ENGINE:

            result = generate_fused_response(user_input)

            return success_response(
                engine="Ode Fusion Engine",
                task=task,
                app_name=app_name,
                response="Fusion AI processing completed",
                data=result
            )


    # -----------------------------------
    # TEXT / CHAT (LLM PATH)
    # -----------------------------------
    text_keywords = [
        "write",
        "chat",
        "generate",
        "summarize",
        "explain"
    ]

    if any(word in task for word in text_keywords):

        if ENABLE_OPENAI:

            result = generate_text_response("OpenAI", user_input)

            return success_response(
                engine=result["engine"],
                task=task,
                app_name=app_name,
                response=result["response"]
            )

        elif ENABLE_GEMINI:

            result = generate_text_response("Gemini", user_input)

            return success_response(
                engine=result["engine"],
                task=task,
                app_name=app_name,
                response=result["response"]
            )


    # -----------------------------------
    # FALLBACK
    # -----------------------------------
    return error_response(
        engine="Odeneho Core",
        task=task,
        app_name=app_name,
        error="No matching AI engine found."
    )


# -----------------------------------
# PRODUCTION API ENDPOINT
# -----------------------------------
@router.post("/ai/predict")
def ai_predict(payload: dict):

    try:
        user_input = payload.get("input", "")
        task = payload.get("task", "general")
        app_name = payload.get("app_name", "Odeneho")

        if not user_input:
            return error_response(
                engine="Ode API",
                task=task,
                app_name=app_name,
                error="Input is required"
            )

        request = type("Request", (), {
            "task": task,
            "app_name": app_name,
            "input": user_input
        })

        result = route_ai_request(request)

        return result

    except Exception as e:
        return error_response(
            engine="Ode API",
            task="error",
            app_name="Odeneho",
            error=str(e)
        )
