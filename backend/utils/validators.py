# -----------------------------------
# VALIDATION UTILITIES
# -----------------------------------

def validate_input(user_input):

    if not user_input:

        return False

    if len(user_input.strip()) == 0:

        return False

    return True
