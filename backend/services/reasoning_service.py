from services.llm_service import generate_text_response
from services.ml_service import generate_full_ai_response
from services.memory_service import retrieve_context
from services.response_service import success_response, error_response

# -----------------------------------
# AUTONOMOUS REASONING SERVICE
# -----------------------------------
# This service powers OdeAI's agentic loop (Chain-of-Thought / ReAct).
# It can break down tasks, fetch memory, and decide whether to call ML models or LLMs.

def orchestrate_reasoning(user_input: str, user_id: str = "default_user", app_name: str = "OdeAI"):
    """
    Agentic loop to reason about the user's input, fetch necessary context,
    and formulate a comprehensive response.
    """
    
    try:
        # Step 1: Memory Retrieval
        # Fetch relevant past conversations for context
        memory_context = retrieve_context(user_id=user_id, query=user_input, limit=2)
        
        # Step 2: Intent Analysis (Fast LLM Call)
        # Determine if we need ML predictions
        intent_prompt = f"Analyze the following query and reply with ONLY the word 'ML' if it requires predicting numbers, market analysis, or inventory. Reply with 'TEXT' otherwise.\nQuery: {user_input}"
        
        intent_result = generate_text_response("OpenAI", intent_prompt)
        intent = intent_result.get("response", "").strip().upper()
        
        # Step 3: Execution
        final_answer = ""
        engine_used = "OdeAI Reasoning Engine"
        
        if "ML" in intent:
            # We need to run the ML pipeline
            ml_data = generate_full_ai_response(user_input)
            
            # Synthesize ML data into a human-readable format
            synth_prompt = f"Context:\n{memory_context}\n\nUser Query: {user_input}\n\nML Data: {ml_data}\n\nProvide a comprehensive, easy-to-read summary of the ML Data answering the user's query."
            
            synth_result = generate_text_response("OpenAI", synth_prompt)
            final_answer = synth_result.get("response", "Could not synthesize ML data.")
            engine_used = "OdeAI Reasoning + ML Fusion"
            
        else:
            # Just a complex text/reasoning task
            reasoning_prompt = f"{memory_context}\n\nUser Query: {user_input}\n\nPlease think step-by-step and provide a detailed answer."
            
            result = generate_text_response("OpenAI", reasoning_prompt)
            final_answer = result.get("response", "Could not generate reasoning response.")
            engine_used = "OdeAI Reasoning Engine"
            
        return success_response(
            engine=engine_used,
            task="reasoning",
            app_name=app_name,
            response=final_answer
        )
        
    except Exception as e:
        return error_response(
            engine="OdeAI Reasoning Engine",
            task="reasoning",
            app_name=app_name,
            error=f"Reasoning loop failed: {str(e)}"
        )
