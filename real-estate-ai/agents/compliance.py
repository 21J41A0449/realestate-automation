import json
from orchestrator.state import ProjectState
from core.llm import ask_gemini
from rag.vectorstore import search_rules

def compliance_agent(state: ProjectState) -> ProjectState:
    print("[Compliance Agent] Checking compliance...")
    
    research = state.get("property_research", {})
    docs = state.get("extracted_documents", [])
    plan = state.get("development_plan", "")
    
    zoning_type = research.get("zoning_type", "") if isinstance(research, dict) else "Unknown"
    
    query = f"Zoning rules for {zoning_type} and {plan}"
    retrieved_rules = search_rules(query, n_results=3)
    
    prompt = f"""
    You are an expert real estate compliance officer.
    Review the following property data and development plan against the provided zoning rules to determine compliance.
    
    DEVELOPMENT PLAN:
    {plan}
    
    PROPERTY RESEARCH:
    {json.dumps(research, indent=2) if isinstance(research, dict) else research}
    
    EXTRACTED DOCUMENTS:
    {json.dumps(docs, indent=2)}
    
    ZONING RULES (From Knowledge Base):
    {retrieved_rules}
    
    Return a JSON object with these exact fields:
    - "is_compliant" (boolean)
    - "compliance_score" (0-100)
    - "violations" (list of objects with "rule", "description", "severity")
    - "required_changes" (list of strings to make project compliant)
    - "permits_needed" (list of objects with "permit_name", "department", "estimated_cost", "estimated_timeline", "documents_required")
    - "environmental_concerns" (list of strings)
    - "risk_level" ("low"/"medium"/"high"/"critical")
    - "compliance_notes" (string — overall assessment paragraph)
    """
    
    # Self-Correction Loop Injection
    if state.get("needs_correction") and state.get("correction_feedback"):
        print("[Compliance Agent] Applying Self-Correction feedback...")
        prompt += f"\n\nCRITICAL FIX REQUIRED FROM PREVIOUS ATTEMPT:\n{state.get('correction_feedback')}"
    
    response_text = ask_gemini(prompt, json_mode=True)
    
    try:
        data = json.loads(response_text)
        state["compliance_report"] = data
    except Exception as e:
        print(f"[Compliance Agent] Error parsing JSON: {str(e)}")
        state["compliance_report"] = {"raw_text": response_text}
        state["errors"].append(f"Compliance parsing failed: {str(e)}")
        
    state["completed_steps"].append("compliance")
    return state
