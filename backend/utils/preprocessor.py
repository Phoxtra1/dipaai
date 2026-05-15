# -----------------------------------
# INPUT PREPROCESSOR
# -----------------------------------

from utils.formatter import normalize_text

# -----------------------------------
# PREPROCESS INPUT
# -----------------------------------
def preprocess_input(user_input):

    cleaned = normalize_text(user_input)

    return cleaned
