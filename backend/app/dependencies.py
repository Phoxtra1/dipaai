from fastapi import Depends, HTTPException, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from services.auth_service import validate_key

# -----------------------------------
# ODEAI AUTHENTICATION DEPENDENCIES
# -----------------------------------
# Protects endpoints by enforcing valid OdeAI API keys via the Authorization header.

security = HTTPBearer()

def verify_api_key(credentials: HTTPAuthorizationCredentials = Security(security)):
    """
    Dependency that intercepts the 'Authorization: Bearer <token>' header,
    extracts the API key, and validates it against the SQLite database.
    """
    api_key = credentials.credentials
    
    if not validate_key(api_key):
        raise HTTPException(
            status_code=401,
            detail="Invalid or revoked OdeAI API Key. Please generate a new key from the Odeneho Developer Dashboard."
        )
        
    return api_key
