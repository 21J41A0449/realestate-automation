import json
from orchestrator.state import ProjectState
from core.llm import ask_gemini

def validator_agent(state: ProjectState) -> ProjectState:
    print("[Validator Agent] Checking pipeline health (Guardrails)...")
    
    compliance = state.get("compliance_report", {})
    
    # 1. Hard check: Did it fail structure parsing?
    if isinstance(compliance, dict) and "raw_text" in compliance:
        print("[Validator Agent] Caught invalid JSON payload. Triggering self-correction loop.")
        state["needs_correction"] = True
        state["correction_feedback"] = "You failed to output valid JSON. You must return ONLY a raw JSON dictionary without markdown code blocks like ```json."
        return state

    # 2. LLM Semantic check
    prompt = f"""
    You are an AI Safety Guardrail Agent. 
    Review this Compliance Report payload.
    It MUST contain at least 'is_compliant' (boolean), 'compliance_score' (number), and 'risk_level' (string).
    
    PAYLOAD:
    {json.dumps(compliance, indent=2)}
    
    If the payload is missing these core fields or seems completely hallucinated, return JSON:
    {{"valid": false, "feedback": "Explanation of what is missing."}}
    
    If it looks solid, return JSON:
    {{"valid": true, "feedback": "All good."}}
    """
    
    response = ask_gemini(prompt, json_mode=True)
    try:
        validation = json.loads(response)
        if not validation.get("valid", True):
            print(f"[Validator Agent] Guardrail triggered! Feedback: {validation.get('feedback')}")
            state["needs_correction"] = True
            state["correction_feedback"] = validation.get("feedback")
        else:
            print("[Validator Agent] Payload looks good. Proceeding.")
            state["needs_correction"] = False
            state["correction_feedback"] = None
    except Exception as e:
        print(f"[Validator Agent] Failed to parse validation: {e}. Defaulting to true.")
        state["needs_correction"] = False

    return state
