import uuid
from typing import List, Dict
from services.vector_service import add_to_collection, search_collection

# -----------------------------------
# MEMORY SERVICE (OdeAI Context)
# -----------------------------------
# Manages both short-term conversational context and long-term semantic memory
# for the Amineva Global Ecosystem (via OdeAI).

COLLECTION_NAME = "odeai_conversations"

def save_interaction(user_id: str, session_id: str, user_input: str, ai_response: str):
    """
    Saves an interaction to the long-term vector database.
    """
    # Create a unique document ID
    doc_id = str(uuid.uuid4())
    
    # We combine the prompt and response to embed the context properly
    combined_text = f"User: {user_input}\nAI: {ai_response}"
    
    metadata = {
        "user_id": user_id,
        "session_id": session_id,
        "type": "interaction"
    }
    
    # Save to ChromaDB
    add_to_collection(COLLECTION_NAME, doc_id, combined_text, metadata)
    
    return doc_id

def retrieve_context(user_id: str, query: str, limit: int = 3) -> str:
    """
    Retrieves relevant past interactions for a specific user to inject as context.
    """
    results = search_collection(COLLECTION_NAME, query, n_results=limit)
    
    # ChromaDB returns lists of lists. We need to parse them.
    if not results or not results.get("documents") or not results["documents"][0]:
        return ""
        
    context_strings = []
    documents = results["documents"][0]
    metadatas = results["metadatas"][0]
    
    for doc, meta in zip(documents, metadatas):
        # Only include context that belongs to this specific user
        if meta.get("user_id") == user_id:
            context_strings.append(doc)
            
    if not context_strings:
        return ""
        
    # Join the relevant historical context into a single string
    joined_context = "\n\n---\n\n".join(context_strings)
    
    return f"RELEVANT PAST CONTEXT:\n{joined_context}\n\n"
