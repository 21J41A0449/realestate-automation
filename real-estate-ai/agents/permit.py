import json
from orchestrator.state import ProjectState
from core.llm import ask_gemini

def permit_agent(state: ProjectState) -> ProjectState:
    print("[Permit Agent] Planning permits...")
    
    compliance = state.get("compliance_report", {})
    research = state.get("property_research", {})
    plan = state.get("development_plan", "")
    
    prompt = f"""
    You are an expert real estate permit specialist.
    Create a detailed permit plan based on the following compliance report and development plan.
    
    DEVELOPMENT PLAN:
    {plan}
    
    PROPERTY RESEARCH:
    {json.dumps(research, indent=2) if isinstance(research, dict) else research}
    
    COMPLIANCE REPORT:
    {json.dumps(compliance, indent=2) if isinstance(compliance, dict) else compliance}
    
    Return a JSON object with these exact fields:
    - "total_permits_needed" (number)
    - "estimated_total_cost" (string)
    - "estimated_total_timeline" (string)
    - "permit_sequence" (ordered list of permits, each with):
      - "step_number"
      - "permit_name"
      - "department"
      - "documents_required" (list)
      - "estimated_cost" (string)
      - "estimated_processing_time" (string)
      - "depends_on" (list of step numbers that must complete first)
      - "application_description" (draft text for the application — 2-3 sentences)
      - "rejection_risks" (list of strings)
    - "critical_path" (string — which permits are on critical path)
    - "permit_tips" (list of practical tips)
    - "government_contacts_needed" (list of department names)
    """
    
    response_text = ask_gemini(prompt, json_mode=True)
    
    try:
        data = json.loads(response_text)
        state["permit_plan"] = data
    except Exception as e:
        print(f"[Permit Agent] Error parsing JSON: {str(e)}")
        state["permit_plan"] = {"raw_text": response_text}
        state["errors"].append(f"Permit plan parsing failed: {str(e)}")
        
    state["completed_steps"].append("permit")
    return state
