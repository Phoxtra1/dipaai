# -----------------------------------
# LLM SERVICE LAYER
# -----------------------------------

def generate_text_response(engine, user_input):

    # -----------------------------------
    # OPENAI REQUEST
    # -----------------------------------
    if engine == "OpenAI":

        return {
            "success": True,
            "engine": "OpenAI",
            "response": (
                f"OpenAI service processed: {user_input}"
            )
        }

    # -----------------------------------
    # GEMINI REQUEST
    # -----------------------------------
    elif engine == "Gemini":

        return {
            "success": True,
            "engine": "Gemini",
            "response": (
                f"Gemini service processed: {user_input}"
            )
        }

    # -----------------------------------
    # DEFAULT RESPONSE
    # -----------------------------------
    return {
        "success": False,
        "engine": engine,
        "response": "No matching LLM engine found."
    }
