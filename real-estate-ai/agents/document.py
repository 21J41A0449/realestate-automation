import json
import PyPDF2
from typing import List, Dict
from orchestrator.state import ProjectState
from core.llm import ask_gemini

def document_agent(state: ProjectState) -> ProjectState:
    doc_paths = state.get("uploaded_doc_paths", [])
    print(f"[Document Agent] Processing {len(doc_paths)} documents...")
    
    if not doc_paths:
        state["extracted_documents"] = []
        return state
        
    extracted_docs: List[Dict] = []
    
    for path in doc_paths:
        try:
            print(f"[Document Agent] Extracting text from {path}...")
            text = ""
            with open(path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                for page in reader.pages:
                    text += page.extract_text() or ""
            
            # Send extracted text to Gemini (first 4000 chars)
            content_to_analyze = text[:4000]
            
            prompt = f"""
            You are an expert real estate document analyst.
            Analyze the following document text and extract key information.
            
            Document Text:
            {content_to_analyze}
            
            Return a JSON object with these exact fields:
            - "document_type" (permit/contract/survey/title_deed/inspection/other)
            - "property_address" (string)
            - "key_dates" (dict with labels and dates)
            - "restrictions" (list of strings)
            - "violations" (list of strings)
            - "required_actions" (list of strings)
            - "expiry_date" (string or null)
            - "issuing_authority" (string)
            - "document_summary" (2-3 sentence summary)
            """
            
            response_text = ask_gemini(prompt, json_mode=True)
            try:
                data = json.loads(response_text)
                extracted_docs.append(data)
            except Exception as e:
                print(f"[Document Agent] JSON parsing error for {path}: {str(e)}")
                state["errors"].append(f"Document parsing failed for {path}: {str(e)}")
                
        except Exception as e:
            print(f"[Document Agent] Error processing {path}: {str(e)}")
            state["errors"].append(f"Document extraction failed for {path}: {str(e)}")
            
    state["extracted_documents"] = extracted_docs
    state["completed_steps"].append("document")
    return state
