# -----------------------------------
# IMPORT SERVICES
# -----------------------------------
from fastapi import APIRouter

from services.llm_service import (
    generate_text_response
)

from services.fusion_service import (
    generate_fused_response
)

from services.response_service import (
    success_response,
    error_response
)

from app.config import (
    ENABLE_OPENAI,
    ENABLE_GEMINI,
    ENABLE_ODE_ENGINE
)

# -----------------------------------
# ROUTER
# -----------------------------------
router = APIRouter()


# -----------------------------------
# CORE AI ROUTER
# -----------------------------------
def route_ai_request(request):

    task = request.task.lower()
    app_name = request.app_name
    user_input = request.input

    # -----------------------------------
    # ML / BI / FUSION TASKS
    # -----------------------------------
    ml_keywords = [
        "predict",
        "forecast",
        "analysis",
        "analyze",
        "evaluate",
        "compare",
        "future",
        "outlook",
        "estimate",
        "inventory",
        "market",
        "demand"
    ]

    if any(word in task for word in ml_keywords):

        if ENABLE_ODE_ENGINE:

            return generate_fused_response(
                user_input=user_input,
                mode="auto"
            )

        return error_response(
            engine="Ode Engine",
            task=task,
            app_name=app_name,
            error="Ode engine is disabled."
        )

    # -----------------------------------
    # TEXT / CHAT TASKS
    # -----------------------------------
    text_keywords = [
        "write",
        "chat",
        "generate",
        "summarize",
        "explain",
        "story",
        "poem",
        "news"
    ]

    if any(word in task for word in text_keywords):

        # -----------------------------------
        # OPENAI PRIMARY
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
        if ENABLE_GEMINI:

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

        return error_response(
            engine="LLM Engine",
            task=task,
            app_name=app_name,
            error="No LLM provider enabled."
        )

    # -----------------------------------
    # UNKNOWN TASK
    # -----------------------------------
    return error_response(
        engine="Odeneho Core",
        task=task,
        app_name=app_name,
        error="No matching AI capability found."
    )


# -----------------------------------
# PRODUCTION AI ENDPOINT
# -----------------------------------
@router.post("/ai")
def ai_gateway(payload: dict):

    try:

        user_input = payload.get(
            "input",
            ""
        )

        task = payload.get(
            "task",
            "general"
        )

        app_name = payload.get(
            "app_name",
            "Odeneho"
        )

        # -----------------------------------
        # VALIDATION
        # -----------------------------------
        if not user_input:

            return error_response(
                engine="Ode API",
                task=task,
                app_name=app_name,
                error="Input is required."
            )

        # -----------------------------------
        # REQUEST OBJECT
        # -----------------------------------
        request = type(
            "Request",
            (),
            {
                "task": task,
                "app_name": app_name,
                "input": user_input
            }
        )

        # -----------------------------------
        # EXECUTE AI ROUTER
        # -----------------------------------
        return route_ai_request(request)

    except Exception as e:

        return error_response(
            engine="Ode API",
            task="system_error",
            app_name="Odeneho",
            error=str(e)
        )
