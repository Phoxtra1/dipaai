from fastapi import FastAPI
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
@app.post("/ai")
def ai_gateway(request: AIRequest):

    return route_ai_request(request)
