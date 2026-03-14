import json
from orchestrator.state import ProjectState
from core.llm import ask_gemini

def research_agent(state: ProjectState) -> ProjectState:
    address = state.get("address", "")
    print(f"[Research Agent] Starting research for {address}...")
    
    prompt = f"""
    You are an expert real estate research assistant.
    Please research the following property address: "{address}"
    
    Return a JSON object with the following exact fields:
    - "owner_name" (string or "Unknown")
    - "zoning_type" (e.g. "R2 Residential", "C1 Commercial")
    - "lot_size_sqft" (number or null)
    - "current_use" (string)
    - "year_built" (number or null)
    - "estimated_value" (string)
    - "permit_history" (list of strings)
    - "nearby_developments" (list of strings)
    - "development_potential" (string — paragraph)
    - "red_flags" (list of strings)
    - "research_confidence" ("high"/"medium"/"low")
    
    If you don't know the exact information, provide realistic estimates based on typical properties in that area or use "Unknown" / null.
    """
    
    response_text = ask_gemini(prompt, json_mode=True)
    
    try:
        data = json.loads(response_text)
        state["property_research"] = data
    except Exception as e:
        print(f"[Research Agent] Error parsing JSON: {str(e)}")
        state["property_research"] = {"raw_text": response_text}
        state["errors"].append(f"Research parsing failed: {str(e)}")
        
    state["completed_steps"].append("research")
    return state
