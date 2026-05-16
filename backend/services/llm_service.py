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
def generate_text_response(engine, user_input):

    if engine == "OpenAI":

        result = generate_openai_response(user_input)

    elif engine == "Gemini":

        result = generate_gemini_response(user_input)

    else:

        return {
            "success": False,
            "engine": engine,
            "response": "Unsupported language engine.",
            "confidence": 0.0
        }

    # -----------------------------------
    # NORMALIZATION LAYER (CRITICAL)
    # -----------------------------------
    return {
        "success": True,
        "engine": result.get("engine", engine),
        "response": result.get("response", ""),
        "confidence": result.get("confidence", 0.8)
    }
