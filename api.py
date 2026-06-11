import os
import logging
from fastapi import FastAPI
from pydantic import BaseModel
from transformers import AutoTokenizer, AutoModelForCausalLM
from fastapi.middleware.cors import CORSMiddleware
import torch

# Reduce noisy HF/transformers logging (suppress unauthenticated HF Hub warning)
logging.getLogger("huggingface_hub").setLevel(logging.ERROR)
logging.getLogger("transformers").setLevel(logging.ERROR)

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model_path = "./tinyllama-coding-model"

def load_model(path: str):
    print("Loading model... This may take a while.")
    try:
        tokenizer = AutoTokenizer.from_pretrained(path)
        model = AutoModelForCausalLM.from_pretrained(path)
    except Exception as e:
        print("Model load failed:", e)
        raise
    print("Model loaded.")
    return tokenizer, model

# Load once at startup
tokenizer, model = load_model(model_path)


class Question(BaseModel):
    prompt: str


@app.post("/ask")
def ask_ai(data: Question):
    text = f"""
You are a professional coding assistant.
Give clear and correct coding answers.

Instruction: {data.prompt}

Answer:
"""

    inputs = tokenizer(text, return_tensors="pt")

    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=350,
            temperature=0.2,
            top_p=0.9,
            do_sample=True,
            repetition_penalty=1.15,
            no_repeat_ngram_size=3,
            pad_token_id=tokenizer.eos_token_id,
        )

    result = tokenizer.decode(outputs[0], skip_special_tokens=True)
    answer = result.replace(text, "").strip()

    return {"response": answer}


if __name__ == "__main__":
    # Start the FastAPI app with Uvicorn when run directly
    try:
        import uvicorn

        host = os.getenv("HOST", "0.0.0.0")
        port = int(os.getenv("PORT", "8000"))
        uvicorn.run(app, host=host, port=port, log_level="info")
    except Exception as e:
        print("Failed to start server:", e)
 