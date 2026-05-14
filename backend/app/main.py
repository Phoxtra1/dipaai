from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from router.ai_router import route_ai_request

# -----------------------------------
# CREATE FASTAPI APP
# -----------------------------------
app = FastAPI(
    title="Odeneho AI Gateway",
    description="Central AI orchestration system",
    version="1.0.0"
)

# -----------------------------------
# ENABLE FRONTEND ACCESS
# -----------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten later in production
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
        "status": "Odeneho AI Gateway Running",
        "timestamp": datetime.utcnow()
    }

# -----------------------------------
# HEALTH CHECK
# -----------------------------------
@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }

# -----------------------------------
# MAIN AI GATEWAY
# -----------------------------------

@app.post("/ai")
def ai_gateway(request: AIRequest):

    result = route_ai_request(request)

    return result
    # -----------------------------------
    # AI ROUTING ENGINE (INITIAL VERSION)
    # -----------------------------------

    # Example intelligent routing
    if "predict" in task.lower():
        ai_engine = "ML Prediction Engine"

    elif "write" in task.lower():
        ai_engine = "LLM Writing Engine"

    elif "analyze" in task.lower():
        ai_engine = "Analysis Engine"

    else:
        ai_engine = "General Odeneho Engine"

    # -----------------------------------
    # RESPONSE
    # -----------------------------------
    return {
        "success": True,
        "app": app_name,
        "task": task,
        "engine": ai_engine,
        "response": f"Odeneho processed request from {app_name}",
        "input_received": user_input,
        "timestamp": datetime.utcnow()
    }
