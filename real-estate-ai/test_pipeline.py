from orchestrator.graph import run_pipeline
import json
import os

def test():
    address = "742 Evergreen Terrace, Springfield, IL 62701"
    plan = "Convert existing single family home into 4-unit apartment building, adding one additional floor"
    
    print("Starting Pipeline Test...")
    print(f"Address: {address}")
    print(f"Plan: {plan}")
    print("-" * 50)
    
    from rag.vectorstore import load_sample_rules
    load_sample_rules()
    
    result = run_pipeline(address, plan, [])
    
    print("\n" + "="*50)
    print("PIPELINE TEST OUTPUTS")
    print("="*50)
    
    print("\n--- RESEARCH AGENT OUTPUT ---")
    print(json.dumps(result.get("property_research", {}), indent=2))
    
    print("\n--- EXTRACTED DOCUMENTS ---")
    print(json.dumps(result.get("extracted_documents", []), indent=2))
    
    print("\n--- COMPLIANCE REPORT ---")
    print(json.dumps(result.get("compliance_report", {}), indent=2))
    
    print("\n--- PERMIT PLAN ---")
    print(json.dumps(result.get("permit_plan", {}), indent=2))
    
    proposal = result.get("investor_proposal", "No proposal generated.")
    if proposal:
        print("\n--- INVESTOR PROPOSAL ---")
        print(proposal[:500] + "...\n(See output_proposal.md for full text)")
        
        with open("output_proposal.md", "w") as f:
            f.write(proposal)
        print(f"\n[Success] Investor proposal saved to output_proposal.md")
    else:
        print("\n--- NO INVESTOR PROPOSAL GENERATED ---")

if __name__ == "__main__":
    test()
