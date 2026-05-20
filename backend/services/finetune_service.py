import json
import os
from datetime import datetime

# -----------------------------------
# ODEAI FINE-TUNING SERVICE
# -----------------------------------
# Logs high-quality responses and exports them in JSONL format 
# for fine-tuning OpenAI models (or custom local models) later.

FINETUNE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "finetuning")

def log_interaction_for_finetuning(system_prompt: str, user_input: str, ideal_response: str):
    """
    Logs an interaction in the OpenAI fine-tuning format (JSONL).
    """
    os.makedirs(FINETUNE_DIR, exist_ok=True)
    log_file = os.path.join(FINETUNE_DIR, "training_data.jsonl")
    
    # Format according to OpenAI fine-tuning standards
    record = {
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_input},
            {"role": "assistant", "content": ideal_response}
        ]
    }
    
    with open(log_file, "a", encoding="utf-8") as f:
        f.write(json.dumps(record) + "\n")
        
    return True

def export_training_data():
    """
    Returns the path to the JSONL dataset and the total number of examples.
    """
    log_file = os.path.join(FINETUNE_DIR, "training_data.jsonl")
    if not os.path.exists(log_file):
        return {"success": False, "error": "No training data available."}
        
    count = 0
    with open(log_file, 'r', encoding='utf-8') as f:
        count = sum(1 for line in f)
        
    return {
        "success": True,
        "path": log_file,
        "total_examples": count
    }
