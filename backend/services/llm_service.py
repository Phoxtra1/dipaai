# -----------------------------------
# IMPORT INTEGRATIONS
# -----------------------------------
from integrations.openai_client import (
    generate_openai_response
)

from integrations.gemini_client import (
    generate_gemini_response
)

# -----------------------------------
# GENERATE TEXT RESPONSE
# -----------------------------------
def generate_text_response(
    engine,
    user_input
):

    # -----------------------------------
    # OPENAI
    # -----------------------------------
    if engine == "OpenAI":

        return generate_openai_response(
            user_input
        )

    # -----------------------------------
    # GEMINI
    # -----------------------------------
    elif engine == "Gemini":

        return generate_gemini_response(
            user_input
        )

    # -----------------------------------
    # UNKNOWN ENGINE
    # -----------------------------------
    return {
        "success": False,
        "engine": engine,
        "response": (
            "Unsupported language engine."
        )
    }
