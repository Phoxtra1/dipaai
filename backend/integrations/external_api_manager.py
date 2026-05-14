# -----------------------------------
# EXTERNAL API MANAGER
# -----------------------------------

from datetime import datetime

# -----------------------------------
# REGISTERED EXTERNAL SERVICES
# -----------------------------------
REGISTERED_APIS = {

    "weather": {
        "status": "inactive",
        "provider": None
    },

    "market": {
        "status": "inactive",
        "provider": None
    },

    "finance": {
        "status": "inactive",
        "provider": None
    },

    "logistics": {
        "status": "inactive",
        "provider": None
    }

}

# -----------------------------------
# GET REGISTERED APIS
# -----------------------------------
def list_external_apis():

    return {
        "success": True,
        "apis": REGISTERED_APIS,
        "timestamp": datetime.utcnow()
    }

# -----------------------------------
# CHECK API STATUS
# -----------------------------------
def check_api_status(api_name):

    if api_name not in REGISTERED_APIS:

        return {
            "success": False,
            "error": "API not registered."
        }

    return {
        "success": True,
        "api": api_name,
        "details": REGISTERED_APIS[api_name]
    }

# -----------------------------------
# REGISTER NEW API
# -----------------------------------
def register_external_api(
    api_name,
    provider_name,
    status="active"
):

    REGISTERED_APIS[api_name] = {
        "status": status,
        "provider": provider_name
    }

    return {
        "success": True,
        "message": f"{api_name} API registered."
    }
