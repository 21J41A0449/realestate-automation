from orchestrator.state import ProjectState
from core.llm import ask_gemini
import json

def proposal_agent(state: ProjectState) -> ProjectState:
    print("[Proposal Agent] Generating investor proposal...")
    
    research = state.get("property_research", {})
    docs = state.get("extracted_documents", [])
    compliance = state.get("compliance_report", {})
    permit = state.get("permit_plan", {})
    plan = state.get("development_plan", "")
    
    prompt = f"""
    You are a senior real estate investment analyst.
    Write a full, professional investor proposal for the following project.
    Format your response in Markdown. Do NOT wrap your response in a JSON block. Just provide the raw Markdown text.
    
    DEVELOPMENT PLAN:
    {plan}
    
    PROPERTY RESEARCH:
    {json.dumps(research, indent=2) if isinstance(research, dict) else research}
    
    EXTRACTED DOCUMENTS SUMMARIES:
    {json.dumps([d.get('document_summary') for d in docs if isinstance(d, dict)], indent=2)}
    
    COMPLIANCE REPORT:
    {json.dumps(compliance, indent=2) if isinstance(compliance, dict) else compliance}
    
    PERMIT PLAN:
    {json.dumps(permit, indent=2) if isinstance(permit, dict) else permit}
    
    Include these exact sections:
    - **Executive Summary** — 3-4 sentences capturing the opportunity
    - **Property Overview** — address, specs, current state, ownership
    - **Development Vision** — detailed plan, what will be built, why here
    - **Market Analysis** — area trends, demand drivers, comparable properties
    - **Compliance & Permits Status** — current status, what's needed, timeline
    - **Risk Assessment** — list of risks with mitigation strategies
    - **Financial Projections** — estimated costs, revenue, ROI, break-even (use realistic estimates based on property data)
    - **Development Timeline** — phase by phase with milestones
    - **Why Invest** — compelling 3-4 bullet point close
    - **Next Steps** — immediate action items
    """
    
    response_text = ask_gemini(prompt, json_mode=False)
    
    state["investor_proposal"] = response_text
    state["completed_steps"].append("proposal")
    return state
