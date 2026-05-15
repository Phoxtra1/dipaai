from datetime import datetime

# -----------------------------------
# SIMPLE LOGGER
# -----------------------------------

def log_info(message):

    print(
        f"[INFO] {datetime.utcnow()} - {message}"
    )


def log_warning(message):

    print(
        f"[WARNING] {datetime.utcnow()} - {message}"
    )


def log_error(message):

    print(
        f"[ERROR] {datetime.utcnow()} - {message}"
    )
