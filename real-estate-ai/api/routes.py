import os
import shutil
from fastapi import APIRouter, UploadFile, File
from pydantic import BaseModel
from typing import List, Optional
from orchestrator.graph import run_pipeline
from agents.research import research_agent
from orchestrator.state import ProjectState

router = APIRouter()

TEMP_DIR = "./temp/"
os.makedirs(TEMP_DIR, exist_ok=True)

class ResearchRequest(BaseModel):
    address: str

class ComplianceRequest(BaseModel):
    address: str
    development_plan: str

class PipelineRequest(BaseModel):
    address: str
    development_plan: str

class ResumeRequest(BaseModel):
    address: str

@router.get("/health")
async def health_check():
    return {
        "status": "ok",
        "agents": ["research", "document", "compliance", "permit", "proposal"]
    }

@router.post("/research")
async def run_research(request: ResearchRequest):
    initial_state = {
        "address": request.address,
        "development_plan": "",
        "uploaded_doc_paths": [],
        "property_research": None,
        "extracted_documents": None,
        "compliance_report": None,
        "permit_plan": None,
        "investor_proposal": None,
        "errors": [],
        "current_step": "init",
        "completed_steps": []
    }
    state = research_agent(initial_state)
    return {"property_research": state.get("property_research")}

@router.post("/upload-document")
async def upload_document(file: UploadFile = File(...)):
    file_path = os.path.join(TEMP_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    initial_state = {
        "address": "",
        "development_plan": "",
        "uploaded_doc_paths": [file_path],
        "property_research": None,
        "extracted_documents": None,
        "compliance_report": None,
        "permit_plan": None,
        "investor_proposal": None,
        "errors": [],
        "current_step": "init",
        "completed_steps": []
    }
    from agents.document import document_agent
    state = document_agent(initial_state)
    return {"extracted_documents": state.get("extracted_documents")}

@router.post("/compliance-check")
async def run_compliance(request: ComplianceRequest):
    from agents.compliance import compliance_agent
    
    initial_state = {
        "address": request.address,
        "development_plan": request.development_plan,
        "uploaded_doc_paths": [],
        "property_research": None,
        "extracted_documents": None,
        "compliance_report": None,
        "permit_plan": None,
        "investor_proposal": None,
        "errors": [],
        "current_step": "init",
        "completed_steps": []
    }
    
    state = research_agent(initial_state)
    state = compliance_agent(state)
    
    return {"compliance_report": state.get("compliance_report")}

@router.post("/full-pipeline")
async def full_pipeline(request: PipelineRequest):
    result = run_pipeline(request.address, request.development_plan, [])
    
    if not result.get("investor_proposal"):
        return {"status": "paused_for_review", "state": result}
        
    return {"status": "completed", "state": result}

@router.post("/resume-pipeline")
async def resume_pipeline_action(request: ResumeRequest):
    from orchestrator.graph import resume_pipeline
    result = resume_pipeline(request.address)
    return {"status": "completed", "state": result}
