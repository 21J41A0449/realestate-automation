from langgraph.graph import StateGraph, END
from orchestrator.state import ProjectState
from agents.research import research_agent
from agents.document import document_agent
from agents.compliance import compliance_agent
from agents.permit import permit_agent
from agents.proposal import proposal_agent
from agents.validator import validator_agent

def check_correction(state: ProjectState):
    """Router function for conditional edges based on validation state."""
    if state.get("needs_correction"):
        return "loop_back"
    return "proceed_forward"

# Create graph
workflow = StateGraph(ProjectState)

# Add nodes
workflow.add_node("research", research_agent)
workflow.add_node("document", document_agent)
workflow.add_node("compliance", compliance_agent)
workflow.add_node("validator", validator_agent)
workflow.add_node("permit", permit_agent)
workflow.add_node("proposal", proposal_agent)

# Set entry point
workflow.set_entry_point("research")

# Add edges
workflow.add_edge("research", "document")
workflow.add_edge("document", "compliance")
workflow.add_edge("compliance", "validator")

# Conditional Routing (Self-Correction Loop)
workflow.add_conditional_edges(
    "validator",
    check_correction,
    {
        "loop_back": "compliance",
        "proceed_forward": "permit"
    }
)

workflow.add_edge("permit", "proposal")
workflow.add_edge("proposal", END)

# Compile the pipeline with Human-in-the-Loop breakpoint
from langgraph.checkpoint.memory import MemorySaver
memory = MemorySaver()
pipeline = workflow.compile(interrupt_before=["proposal"], checkpointer=memory)

def run_pipeline(address: str, development_plan: str, doc_paths: list[str] = None) -> dict:
    if doc_paths is None:
        doc_paths = []
        
    initial_state = {
        "address": address,
        "development_plan": development_plan,
        "uploaded_doc_paths": doc_paths,
        "property_research": None,
        "extracted_documents": None,
        "compliance_report": None,
        "permit_plan": None,
        "investor_proposal": None,
        "errors": [],
        "current_step": "init",
        "completed_steps": [],
        "needs_correction": False,
        "correction_feedback": None,
        "human_approved": False
    }
    
    # We use a thread_id so the orchestrator can track this specific execution state in memory
    config = {"configurable": {"thread_id": str(hash(address))}}
    
    print(f"[Orchestrator] Running pipeline for {address}")
    
    # This will run until it hits the interrupt_before=["proposal"]
    final_state = pipeline.invoke(initial_state, config=config)
    return final_state

def resume_pipeline(address: str) -> dict:
    config = {"configurable": {"thread_id": str(hash(address))}}
    print(f"[Orchestrator] Resuming pipeline for {address} (Human Approved)")
    
    # Provide None to resume from the interrupt
    final_state = pipeline.invoke(None, config=config)
    return final_state
