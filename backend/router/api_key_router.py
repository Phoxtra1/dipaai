from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.auth_service import generate_key, list_keys, revoke_key

# -----------------------------------
# ODEAI API KEY MANAGEMENT ROUTER
# -----------------------------------
# This router powers the Odeneho Developer Dashboard.
# It allows developers to generate, list, and revoke API keys securely.

router = APIRouter()

class KeyGenerateRequest(BaseModel):
    name: str

@router.post("/")
def create_api_key(request: KeyGenerateRequest):
    """
    Generates a new API key. The full secret key is returned ONLY once in the response.
    """
    if not request.name:
        raise HTTPException(status_code=400, detail="Key name is required.")
        
    # We pass a default user_id. In production, this would be extracted from the authenticated user's session token.
    key_data = generate_key(name=request.name, user_id="default_user")
    
    return {
        "success": True,
        "message": "API Key generated successfully. Please copy it now, as it will not be shown again.",
        "data": key_data
    }

@router.get("/")
def get_api_keys():
    """
    Lists all API keys for the current user. Only masked keys are returned for security.
    """
    keys = list_keys(user_id="default_user")
    
    return {
        "success": True,
        "data": keys
    }

@router.delete("/{key_id}")
def delete_api_key(key_id: str):
    """
    Revokes an API key immediately, disabling it from accessing OdeAI.
    """
    success = revoke_key(key_id=key_id, user_id="default_user")
    
    if not success:
        raise HTTPException(status_code=404, detail="Key not found or already revoked.")
        
    return {
        "success": True,
        "message": "API Key revoked successfully."
    }
