import os
import chromadb
from chromadb.config import Settings
from chromadb.utils import embedding_functions

# -----------------------------------
# VECTOR DATABASE (OdeAI Memory)
# -----------------------------------
# This service powers OdeAI's native semantic storage.

# We define a local persist directory for the ChromaDB instance
PERSIST_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "chroma_db")

# Initialize ChromaDB client with local persistence
chroma_client = chromadb.PersistentClient(path=PERSIST_DIR)

# Initialize the embedding function
# Using a lightweight sentence-transformer model suitable for general semantic search
embedding_function = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

def get_or_create_collection(collection_name: str):
    """
    Retrieves a ChromaDB collection or creates it if it doesn't exist.
    """
    return chroma_client.get_or_create_collection(
        name=collection_name,
        embedding_function=embedding_function
    )

def add_to_collection(collection_name: str, document_id: str, text: str, metadata: dict = None):
    """
    Embeds and adds text to a specific collection.
    """
    collection = get_or_create_collection(collection_name)
    
    # If metadata is None, default to an empty dict
    if metadata is None:
        metadata = {}

    collection.add(
        documents=[text],
        metadatas=[metadata],
        ids=[document_id]
    )
    return True

def search_collection(collection_name: str, query_text: str, n_results: int = 3):
    """
    Searches a collection for semantically similar text.
    """
    collection = get_or_create_collection(collection_name)
    
    results = collection.query(
        query_texts=[query_text],
        n_results=n_results
    )
    
    return results

def delete_from_collection(collection_name: str, document_id: str):
    """
    Deletes a specific document from the collection by ID.
    """
    collection = get_or_create_collection(collection_name)
    collection.delete(ids=[document_id])
    return True
