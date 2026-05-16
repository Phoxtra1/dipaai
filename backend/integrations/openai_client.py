from openai import OpenAI

# -----------------------------------
# IMPORT CONFIG
# -----------------------------------
from app.config import OPENAI_API_KEY

# -----------------------------------
# INITIALIZE OPENAI CLIENT
# -----------------------------------
client = OpenAI(
    api_key=OPENAI_API_KEY
)

# -----------------------------------
# OPENAI CHAT FUNCTION (REFINED)
# -----------------------------------
def generate_openai_response(user_input):

    try:

        response = client.chat.completions.create(
            model="gpt-4.1-mini",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are Odeneho AI, a centralized "
                        "AI intelligence system."
                    )
                },
                {
                    "role": "user",
                    "content": user_input
                }
            ],
            temperature=0.7
        )

        return {
            "success": True,
            "engine": "OpenAI",
            "response": response.choices[0].message.content,
            "confidence": 0.85
        }

    except Exception as e:

        return {
            "success": False,
            "engine": "OpenAI",
            "response": "",
            "error": str(e),
            "confidence": 0.0
        }
