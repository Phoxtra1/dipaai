import base64
from integrations.openai_client import client
from services.response_service import success_response, error_response

# -----------------------------------
# MULTIMODAL SERVICE
# -----------------------------------
# Processes images and documents for the OdeAI ecosystem

def process_image(image_bytes: bytes, prompt: str = "Describe this image in detail.", app_name: str = "OdeAI"):
    """
    Takes raw image bytes, encodes them in base64, and uses OpenAI Vision
    to analyze the image based on the prompt.
    """
    
    try:
        # Encode image to base64
        base64_image = base64.b64encode(image_bytes).decode('utf-8')
        
        # Prepare the payload for GPT-4o Vision
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text", 
                            "text": prompt
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{base64_image}"
                            }
                        }
                    ]
                }
            ],
            max_tokens=500
        )
        
        description = response.choices[0].message.content
        
        return success_response(
            engine="OdeAI Vision (GPT-4o)",
            task="vision_analysis",
            app_name=app_name,
            response=description
        )
        
    except Exception as e:
        return error_response(
            engine="OdeAI Vision",
            task="vision_analysis",
            app_name=app_name,
            error=f"Image processing failed: {str(e)}"
        )
