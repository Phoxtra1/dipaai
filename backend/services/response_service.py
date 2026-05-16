from datetime import datetime

# -----------------------------------
# STANDARD RESPONSE FORMATTER
# -----------------------------------
def build_response(
    success=True,
    engine="Odeneho",
    task=None,
    app_name=None,
    response=None,
    data=None,
    error=None
):

    return {
        "success": success,
        "engine": engine,
        "app": app_name,
        "task": task,
        "response": response,
        "data": data,
        "error": error,
        "timestamp": datetime.utcnow()
    }


# -----------------------------------
# SUCCESS RESPONSE
# -----------------------------------
def success_response(
    engine,
    task,
    app_name,
    response,
    data=None
):

    return build_response(
        success=True,
        engine=engine,
        task=task,
        app_name=app_name,
        response=response,
        data=data
    )
    
# -----------------------------------
# BUSINESS INTELLIGENCE RESPONSE
# -----------------------------------
def bi_response(
    engine,
    module,
    prediction,
    confidence,
    data=None
):

    return {
        "success": True,
        "engine": engine,
        "module": module,
        "prediction": prediction,
        "confidence": confidence,
        "data": data
    }

# -----------------------------------
# ERROR RESPONSE
# -----------------------------------
def error_response(
    engine,
    task,
    app_name,
    error
):

    return build_response(
        success=False,
        engine=engine,
        task=task,
        app_name=app_name,
        error=error
    )
