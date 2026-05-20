from services.ml_service import generate_full_ai_response
from services.llm_service import generate_text_response
from services.response_service import bi_response


# -----------------------------------
# INTELLIGENCE FUSION ENGINE
# -----------------------------------
def generate_fused_response(user_input, mode="auto"):

    ml_result = generate_full_ai_response(user_input)

    llm_result = None

    # Only call LLM if needed (auto reasoning layer)
    if mode in ["auto", "enhanced"]:

        llm_result = generate_text_response(
            "OpenAI",
            user_input
        )

    # -----------------------------------
    # FUSION LOGIC
    # -----------------------------------
    fused_response = {
        "ml_insights": ml_result,
        "llm_insights": llm_result,
        "final_decision": None,
        "confidence_score": 0.0
    }

    # Simple decision weighting (we improve later)
    ml_confidence = 0.75
    llm_confidence = 0.85 if llm_result else 0

    if llm_result:
        fused_response["final_decision"] = llm_result["response"]
        fused_response["confidence_score"] = llm_confidence
    else:
        fused_response["final_decision"] = ml_result
        fused_response["confidence_score"] = ml_confidence

    return bi_response(
        engine="Fusion Engine",
        module="fusion",
        prediction=fused_response["final_decision"],
        confidence=fused_response["confidence_score"],
        data={
            "ml": ml_result,
            "llm": llm_result
        }
    )
