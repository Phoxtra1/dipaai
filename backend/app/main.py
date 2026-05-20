from fastapi import FastAPI, File, UploadFile, Form, Depends
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

# -----------------------------------
# IMPORT CONFIG
# -----------------------------------
from app.config import (
    APP_NAME,
    APP_VERSION,
    ALLOWED_ORIGINS
)

# -----------------------------------
# IMPORT AI ROUTER
# -----------------------------------
from router.ai_router import (
    router as ai_router,
    route_ai_request
)
from router.api_key_router import router as api_key_router
from app.dependencies import verify_api_key

from services.multimodal_service import process_image

# -----------------------------------
# CREATE FASTAPI APP
# -----------------------------------
app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION
)

# -----------------------------------
# REGISTER ROUTERS
# -----------------------------------
app.include_router(
    ai_router,
    prefix="/api"
)

app.include_router(
    api_key_router,
    prefix="/api/keys",
    tags=["API Keys"]
)

# -----------------------------------
# ENABLE CORS
# -----------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------------
# REQUEST MODEL
# -----------------------------------
class AIRequest(BaseModel):
    app_name: str
    task: str
    input: str

# -----------------------------------
# ROOT ROUTE
# -----------------------------------
@app.get("/")
def home():

    return {
        "success": True,
        "message": "Odeneho AI Gateway Running"
    }

# -----------------------------------
# HEALTH CHECK
# -----------------------------------
@app.get("/health")
def health():

    return {
        "success": True,
        "status": "healthy"
    }

# -----------------------------------
# MAIN AI GATEWAY
# -----------------------------------
@app.post("/ai", dependencies=[Depends(verify_api_key)])
def main_ai_gateway(request: AIRequest):

    return route_ai_request(request)

# -----------------------------------
# MULTIMODAL ENDPOINT
# -----------------------------------
@app.post("/api/multimodal", dependencies=[Depends(verify_api_key)])
async def multimodal_gateway(
    file: UploadFile = File(...),
    prompt: str = Form("Describe this image in detail."),
    app_name: str = Form("OdeAI")
):
    
    # Read the file bytes asynchronously
    image_bytes = await file.read()
    
    # Process via the OdeAI Multimodal Service
    return process_image(
        image_bytes=image_bytes,
        prompt=prompt,
        app_name=app_name
    )
