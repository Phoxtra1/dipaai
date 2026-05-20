import sqlite3
import os
import secrets
from datetime import datetime
import uuid

# -----------------------------------
# AUTHENTICATION SERVICE (OdeAI)
# -----------------------------------
# Manages the generation, storage, and validation of OdeAI API Keys using SQLite.

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
DB_PATH = os.path.join(DATA_DIR, "api_keys.db")

def init_db():
    """Initializes the SQLite database for storing API keys."""
    os.makedirs(DATA_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS api_keys (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            name TEXT NOT NULL,
            api_key TEXT UNIQUE NOT NULL,
            created_at TEXT NOT NULL,
            is_active INTEGER DEFAULT 1
        )
    """)
    conn.commit()
    conn.close()

# Initialize the database immediately upon loading this service
init_db()

def generate_key(name: str, user_id: str = "default_user"):
    """
    Generates a secure, 48-character API key starting with 'ode-sk-'.
    Saves it to the database and returns the full key (only shown once to the user).
    """
    raw_secret = secrets.token_urlsafe(32)
    api_key = f"ode-sk-{raw_secret}"
    key_id = str(uuid.uuid4())
    created_at = datetime.utcnow().isoformat()
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO api_keys (id, user_id, name, api_key, created_at, is_active)
        VALUES (?, ?, ?, ?, ?, 1)
    """, (key_id, user_id, name, api_key, created_at))
    conn.commit()
    conn.close()
    
    return {
        "id": key_id,
        "name": name,
        "api_key": api_key,
        "created_at": created_at
    }

def list_keys(user_id: str = "default_user"):
    """
    Lists all API keys for a user. Hides the full secret key for security, 
    only showing the prefix and suffix (e.g., ode-sk-...xYz).
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, name, api_key, created_at, is_active 
        FROM api_keys 
        WHERE user_id = ?
    """, (user_id,))
    rows = cursor.fetchall()
    conn.close()
    
    keys = []
    for row in rows:
        key_id, name, full_key, created_at, is_active = row
        # Mask the key for display: ode-sk-*******************xyz
        masked_key = f"ode-sk-{'*' * 20}{full_key[-4:]}"
        
        keys.append({
            "id": key_id,
            "name": name,
            "masked_key": masked_key,
            "created_at": created_at,
            "is_active": bool(is_active)
        })
    return keys

def revoke_key(key_id: str, user_id: str = "default_user"):
    """
    Revokes an API key, preventing it from being used for authentication.
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE api_keys 
        SET is_active = 0 
        WHERE id = ? AND user_id = ?
    """, (key_id, user_id))
    
    success = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return success

def validate_key(api_key: str):
    """
    Validates an API key. Returns True if valid and active, False otherwise.
    """
    if not api_key or not api_key.startswith("ode-sk-"):
        return False
        
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        SELECT is_active FROM api_keys WHERE api_key = ?
    """, (api_key,))
    row = cursor.fetchone()
    conn.close()
    
    if row and row[0] == 1:
        return True
    return False
