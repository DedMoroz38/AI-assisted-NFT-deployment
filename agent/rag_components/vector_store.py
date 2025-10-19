from langchain_openai import OpenAIEmbeddings
from langchain_chroma import Chroma
from typing import List
from langchain_core.documents import Document
import os
import tempfile
from dotenv import load_dotenv

def create_vector_store(chunked_docs: List, collection_name: str = "credit_platform_docs"):
    with tempfile.TemporaryDirectory() as temp_dir:
        persist_dir = os.path.join(temp_dir, "chroma_db")
        
        load_dotenv()

        try:
            embeddings = OpenAIEmbeddings(
                model="text-embedding-3-small",
                chunk_size=1000,
                max_retries=3
            )

            vector_store = Chroma.from_documents(
                documents=chunked_docs,
                embedding=embeddings,
                collection_name=collection_name,
                persist_directory=persist_dir
            )

            return vector_store
            
        except Exception as e:
            print(f"Error making vector store: {e}")