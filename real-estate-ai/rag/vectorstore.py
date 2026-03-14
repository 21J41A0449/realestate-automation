import os
from chromadb import PersistentClient
from chromadb.utils import embedding_functions

DB_DIR = "./chroma_db/"
os.makedirs(DB_DIR, exist_ok=True)

client = PersistentClient(path=DB_DIR)
sentence_transformer_ef = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")

collection = client.get_or_create_collection(
    name="zoning_rules",
    embedding_function=sentence_transformer_ef
)

def add_document(text: str, doc_id: str, metadata: dict = {}):
    # Make sure ChromaDB collection check runs before trying to add duplicates
    existing = collection.get(ids=[doc_id])
    if existing and existing.get("ids") and len(existing["ids"]) > 0:
        print(f"[VectorStore] Document {doc_id} already exists. Skipping.")
        return
        
    collection.add(
        documents=[text],
        metadatas=[metadata],
        ids=[doc_id]
    )

def search_rules(query: str, n_results: int = 3) -> str:
    if collection.count() == 0:
        return ""
    
    results = collection.query(
        query_texts=[query],
        n_results=min(n_results, collection.count())
    )
    
    if not results or not results['documents'] or len(results['documents'][0]) == 0:
        return ""
        
    return "\n\n".join(results['documents'][0])

def load_sample_rules():
    sample_file = "data/sample_zoning_rules.txt"
    if not os.path.exists(sample_file):
        print(f"[VectorStore] Sample rules file not found at {sample_file}")
        return
        
    with open(sample_file, "r", encoding="utf-8") as f:
        content = f.read()
        
    # Chunk by 500 characters
    chunk_size = 500
    chunks = [content[i:i+chunk_size] for i in range(0, len(content), chunk_size)]
    
    for i, chunk in enumerate(chunks):
        add_document(
            text=chunk,
            doc_id=f"sample_rule_chunk_{i}",
            metadata={"source": "sample_zoning_rules", "chunk": i}
        )
    print(f"[VectorStore] Loaded {len(chunks)} chunks of sample rules into vector database.")
