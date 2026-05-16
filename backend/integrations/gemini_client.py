import google.generativeai as genai

# -----------------------------------
# IMPORT CONFIG
# -----------------------------------
from app.config import GEMINI_API_KEY

# -----------------------------------
# CONFIGURE GEMINI
# -----------------------------------
genai.configure(
    api_key=GEMINI_API_KEY
)

# -----------------------------------
# INITIALIZE MODEL
# -----------------------------------
model = genai.GenerativeModel(
    "gemini-1.5-flash"
)

# -----------------------------------
# GENERATE RESPONSE (REFINED)
# -----------------------------------
def generate_gemini_response(user_input):

    try:

        response = model.generate_content(user_input)

        return {
            "success": True,
            "engine": "Gemini",
            "response": response.text,
            "confidence": 0.80
        }

    except Exception as e:

        return {
            "success": False,
            "engine": "Gemini",
            "response": "",
            "error": str(e),
            "confidence": 0.0
        }
