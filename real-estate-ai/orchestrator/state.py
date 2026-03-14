from typing import TypedDict, Optional, List

class ProjectState(TypedDict):
    # Inputs
    address: str
    development_plan: str
    uploaded_doc_paths: List[str]
    
    # Agent outputs
    property_research: Optional[dict]
    extracted_documents: Optional[List[dict]]
    compliance_report: Optional[dict]
    permit_plan: Optional[dict]
    investor_proposal: Optional[str]
    
    # Meta
    errors: List[str]
    current_step: str
    completed_steps: List[str]
    
    # AI Safety & HITL
    needs_correction: bool
    correction_feedback: Optional[str]
    human_approved: bool
