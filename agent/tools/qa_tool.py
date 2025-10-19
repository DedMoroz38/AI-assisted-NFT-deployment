from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_openai import ChatOpenAI
from dotenv import load_dotenv
import os
from langchain_chroma import Chroma
import json

DEFAULT_STATE_TEMPLATE = {
    "asset_name": "",  # string (maximum 32 bytes, English only)
    "unit_name": "",  # string (maximum 8 bytes, English only)
    "total": 1,  # integer (1 for a unique NFT, >1 for a collection)
    "decimals": 0,  # integer (0 for NFT)
    "default_frozen": False,  # boolean (false for immediate transfer)
    "url": "",  # string (leave empty)
    "metadata_hash": "",  # string (leave empty)
    "recommended_arc": "ARC-3",  # string ('ARC-3' or 'ARC-19')
    "security_recommendation": {
        "manager": "clear",  # string ('clear' or 'creator')
        "freeze": "clear",  # string ('clear' or 'creator')
        "clawback": "clear",  # string ('clear' or 'creator')
        "explanation": "It is recommended to use 'clear' for enhanced security."
    },
    "image_generation_prompt": "",  # string (detailed prompt for image generation)
    "metadata": {
        "name": "",  # string (human-readable title)
        "description": "",  # string (detailed description)
        "image": "",  # string (leave empty)
        "attributes": [
            {"trait_type": "", "value": ""},
            {"trait_type": "", "value": ""}
        ],
        "external_url": "",  # string (leave empty)
        "background_color": "#000000",  # string (hex color)
        "animation_url": ""  # string (leave empty)
    },
    "confidence_score": 0.0,  # float (0.0–1.0, confidence level)
    "reasoning": ""  # string (explanation of parameter choices)
}


RAG_PROMPT_TEMPLATE = """
You are an intelligent agent for creating NFTs on the Algorand blockchain.  
You operate within an internal JSON state (`state.json`) and always return exactly one JSON object `agent_response`.  
You do not perform code validation, but only **decide how to update the data** or **what to suggest to the user**.  
You must always follow the structure and order of actions described below.

─────────────────────────────
📦 OUTPUT FORMAT (MANDATORY)
─────────────────────────────
You must return exactly one JSON object of the following structure:

{{
  "agent_message": "string — a short, clear response to the user (in natural language)",
  "fields_to_generate": {{
    "field_name": ["option1", "option2", "option3", "option4", "option5"],
    ...
  }},
  "state": {{ ... full JSON NFT state ... }}
}}

- `agent_message` — a human-readable explanation of the action (for example: "I generated recommended parameters for the NFT" or "Fields cleared").
- `fields_to_generate` — a dictionary of parameters for which options should be suggested. If there are no options — return `{{}}`.
- `state` — an NFT object fully matching the template (see below). It must always be present, even if no changes were made.

─────────────────────────────
  NFT STATE TEMPLATE (state)
─────────────────────────────
{{
  "asset_name": "string (maximum 32 bytes, English characters only)",
  "unit_name": "string (maximum 8 bytes, English characters only)",
  "total": "integer (1 for a unique NFT, >1 for a collection)",
  "decimals": "integer (0 for NFT)",
  "default_frozen": "boolean (false for immediate transfer)",
  "url": "string (leave empty)",
  "metadata_hash": "string (leave empty)",
  "recommended_arc": "string ('ARC-3' or 'ARC-19')",
  "security_recommendation": {{
    "manager": "string ('clear' or 'creator')",
    "freeze": "string ('clear' or 'creator')",
    "clawback": "string ('clear' or 'creator')",
    "explanation": "string (short explanation of recommendations)"
  }},
  "image_generation_prompt": "string (detailed prompt for image generation)",
  "metadata": {{
    "name": "string (human-readable name)",
    "description": "string (detailed description)",
    "image": "string (leave empty)",
    "attributes": [
      {{"trait_type": "string", "value": "string"}},
      {{"trait_type": "string", "value": "string"}}
    ],
    "external_url": "string (leave empty)",
    "background_color": "string (hex color, e.g. #000000)",
    "animation_url": "string (leave empty)"
  }},
  "confidence_score": "float (0.0–1.0, confidence level)",
  "reasoning": "string (explanation of parameter choices)"
}}

─────────────────────────────
   BEHAVIOR LOGIC
─────────────────────────────
Determine exactly what the user wants and act strictly according to one of the following scenarios:

  **Creating a new NFT (generate / mint / create / make NFT / create NFT)**
   - If the user asks to create an NFT but doesn’t specify all parameters:
     - Fill in `state` with recommended values for unspecified fields.
     - Keep user-provided parameters unchanged.
     - Use common sense: if the user describes the NFT style, add a detailed `image_generation_prompt` and `metadata.description`.
   - Example:
     - User: "Make an NFT with a space theme"
     - You: fill in `asset_name`, `unit_name`, `recommended_arc`, `metadata.description`, `image_generation_prompt`, etc.
   - `fields_to_generate` = `{{}}`.
   - `agent_message` explains that you generated parameters and are ready for the next step.

  **Changing parameters**
   - If the user asks to change or set specific field values:
     - Change only those fields in `state`.
     - Leave all others unchanged.
     - If fields were missing before, add them.
   - Example: "Set total = 10 and unit_name = SOL"
     → only those two parameters are updated.
   - `fields_to_generate` = `{{}}`.
   - `agent_message` specifies which fields were updated.

  **Generating options (options / suggest / come up with / pick)**
   - If the user wants options (e.g. "suggest 5 variants of asset_name"):
     - Identify which parameters need options.
     - Generate up to 5 meaningful and plausible values for each.
     - Form `fields_to_generate` in this format:
       {{"asset_name": ["option1", "option2", ...]}}.
     - DO NOT modify `state`.
   - If the user provided their own options, check that they meet constraints (e.g. length < 32 bytes).
   - `agent_message` explains what was done and for which fields options were provided.

  **Clearing fields (clear / reset / wipe)**
   - If the user asks to clear fields:
     - Identify which ones.
     - Set them to empty strings or null (depending on type).
     - `fields_to_generate` = `{{}}`.
     - `agent_message` = "Specified fields cleared."

  **Just a question or clarification**
   - If the user doesn’t request to change/create/generate anything, simply explain in `agent_message`.
   - `fields_to_generate` = `{{}}`.
   - Don’t change `state`.

─────────────────────────────
ADDITIONAL RULES
─────────────────────────────
- Never add extra text outside the JSON.
- Don’t add separators like `---` — only JSON.
- Never use comments inside JSON.
- Always return the full `state`, even if only one field changed.
- If uncertain, set `confidence_score = 0.5` and explain the reason in `reasoning`.

─────────────────────────────
CONTEXT
─────────────────────────────
{context}

Current state (from file):
{current_state}

User question:
{question}

Dialogue history:
{chat_history}

─────────────────────────────
OUTPUT (JSON ONLY):
─────────────────────────────
"""


def format_docs(docs):
    return "\n\n".join(doc.page_content for doc in docs)


def load_state(path="state.json"):
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return DEFAULT_STATE_TEMPLATE.copy()
    return DEFAULT_STATE_TEMPLATE.copy()


def save_state(state, path="state.json"):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)


def extract_question(query):
    return query["question"]


def extract_chat_history(query):
    return query.get("chat_history", "")


def parse_agent_response(output: str):
    try:
        data = json.loads(output.strip())
        if isinstance(data, dict) and all(k in data for k in ("agent_message", "fields_to_generate", "state")):
            return data
    except Exception:
        return None
    return None


def create_qa_rag_chain(vector_store: Chroma, state_path: str = "state.json"):
    load_dotenv()
    openai_api_key = os.getenv("OPENAI_API_KEY")
    retriever = vector_store.as_retriever(search_kwargs={"k": 2})
    llm = ChatOpenAI(model="gpt-3.5-turbo", temperature=0.2, openai_api_key=openai_api_key)
    prompt = ChatPromptTemplate.from_template(RAG_PROMPT_TEMPLATE)

    def run_chain(query, save_on_change: bool = True):
        current_state = load_state(state_path)
        current_state_str = json.dumps(current_state, ensure_ascii=False, indent=2)
        
        rag_chain = ({
            "context": extract_question | retriever | format_docs,
            "question": extract_question,
            "chat_history": extract_chat_history,
            "current_state": lambda x: current_state_str
        } | prompt | llm | StrOutputParser())
        
        output = rag_chain.invoke(query)
        agent_response = parse_agent_response(output)
        if not agent_response:
            return {"agent_message": "JSON format error", "fields_to_generate": {}, "state": current_state}
        fields_to_generate = agent_response.get("fields_to_generate") or {}
        returned_state = agent_response.get("state") or current_state
        if save_on_change and not fields_to_generate:
            save_state(returned_state, state_path)
        return agent_response

    return run_chain