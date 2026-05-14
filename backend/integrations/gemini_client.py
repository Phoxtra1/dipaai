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
# GENERATE RESPONSE
# -----------------------------------
def generate_gemini_response(user_input):

    try:

        response = model.generate_content(
            user_input
        )

        return {
            "success": True,
            "engine": "Gemini",
            "response": response.text
        }

    except Exception as e:

        return {
            "success": False,
            "engine": "Gemini",
            "error": str(e)
        }
