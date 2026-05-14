# -----------------------------------
# TEXT FORMATTER UTILITIES
# -----------------------------------

def clean_text(text):

    if not isinstance(text, str):

        return ""

    return text.strip()


# -----------------------------------
# LOWERCASE FORMATTER
# -----------------------------------
def normalize_text(text):

    return clean_text(text).lower()


# -----------------------------------
# TITLE FORMATTER
# -----------------------------------
def title_text(text):

    return clean_text(text).title()
