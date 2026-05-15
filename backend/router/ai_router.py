from services.llm_service import generate_text_response
from services.ml_service import generate_full_ai_response
from services.response_service import success_response, error_response

from app.config import ENABLE_OPENAI, ENABLE_GEMINI, ENABLE_ODE_ENGINE
from services.fusion_service import generate_fused_response


def route_ai_request(request):

    task = request.task.lower()
    app_name = request.app_name
    user_input = request.input


    # -----------------------------------
    # ML INTELLIGENCE (ALL MODELS TOGETHER)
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

            result = generate_full_ai_response(user_input)

            return success_response(
                engine="Ode ML Engine",
                task=task,
                app_name=app_name,
                response="ML intelligence executed successfully",
                data=result
            )

    if any(word in task for word in ml_keywords):

    if ENABLE_ODE_ENGINE:

        result = generate_fused_response(user_input)

        return success_response(
            engine="Ode Fusion Engine",
            task=task,
            app_name=app_name,
            response="Fusion processing completed",
            data=result
        )
    # -----------------------------------
    # TEXT / CHAT (LLMs)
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
