from fastapi import Depends, FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from rag import answer_question, embed_text, extract_pages, make_chunks, summarize_chunks
from pydantic import BaseModel
import uuid

from auth import CurrentUser, get_current_user

# Create the backend app
app = FastAPI(title="NoteWise AI")

# Allow the React frontend to call this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# A test address
@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/me")
def me(user: CurrentUser = Depends(get_current_user)):
    return {"id": user.id, "email": user.email}

MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB, same as the storage bucket
ALLOWED_EXTENSIONS = (".pdf", ".txt")


@app.post("/documents")
async def upload_document(
    file: UploadFile,
    user: CurrentUser = Depends(get_current_user),
):
    name = file.filename or ""
    if not name.lower().endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(status_code=400, detail="Only PDF and TXT files are allowed")

    existing = (
        user.db.table("documents").select("id").eq("file_name", name).limit(1).execute()
    )
    if existing.data:
        raise HTTPException(
            status_code=409,
            detail=f"You already uploaded '{name}'. Delete it first to upload it again.",
        )

    data = await file.read()

    if len(data) == 0:
        raise HTTPException(status_code=400, detail="The file is empty")
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="File is too large (10 MB maximum)")

    pages = extract_pages(name, data)
    chunks = make_chunks(pages)
    if not chunks:
        raise HTTPException(
            status_code=422,
            detail="No readable text found. Scanned PDFs are not supported.",
        )

        # Embed first: if Gemini fails here, nothing has been saved yet
    try:
        embeddings = [embed_text(c["content"]) for c in chunks]
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Could not process the file right now. Please try again.",
        )

    doc = user.db.table("documents").insert({"file_name": name}).execute()
    document_id = doc.data[0]["id"]

    rows = [
        {
            "document_id": document_id,
            "content": c["content"],
            "page_number": c["page"],
            "embedding": emb,
        }
        for c, emb in zip(chunks, embeddings)
    ]
    try:
        user.db.table("document_chunks").insert(rows).execute()
    except Exception:
        # Don't leave a document with no chunks behind
        user.db.table("documents").delete().eq("id", document_id).execute()
        raise HTTPException(status_code=500, detail="Could not save the file. Please try again.")

    return {"id": document_id, "file_name": name, "chunks": len(rows)}

class ChatRequest(BaseModel):
    question: str
    chat_id: str | None = None


@app.post("/chat")
def chat(body: ChatRequest, user: CurrentUser = Depends(get_current_user)):
    question = body.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question is empty")
    if len(question) > 1000:
        raise HTTPException(status_code=400, detail="Question is too long (1000 characters maximum)")

    # If continuing a chat, check it exists and belongs to this user
    chat_id = body.chat_id
    if chat_id:
        try:
            uuid.UUID(chat_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid chat id")
        found = user.db.table("chats").select("id").eq("id", chat_id).execute()
        if not found.data:
            raise HTTPException(status_code=404, detail="Chat not found")

    # Retrieve, then answer
    matches = user.db.rpc(
        "match_chunks",
        {"query_embedding": embed_text(question), "match_count": 5},
    ).execute().data

    answer = answer_question(question, matches)
    refused = "could not find this in your notes" in answer.lower()
    best = max((m["similarity"] for m in matches), default=0)
    relevant = [m for m in matches if m["similarity"] >= best - 0.08]
    sources = [] if refused else [
        {
            "file_name": m["file_name"],
            "page": m["page_number"],
            "similarity": round(m["similarity"], 2),
            "content": m["content"][:200],
        }
        for m in relevant
    ]

    # Save: create the chat on the first question, then both messages
    if not chat_id:
        created = user.db.table("chats").insert({"title": question[:60]}).execute()
        chat_id = created.data[0]["id"]

    user.db.table("messages").insert([
        {"chat_id": chat_id, "role": "user", "content": question},
        {"chat_id": chat_id, "role": "assistant", "content": answer, "sources": sources},
    ]).execute()

    return {"chat_id": chat_id, "answer": answer, "sources": sources}
@app.get("/documents")
def list_documents(user: CurrentUser = Depends(get_current_user)):
    result = (
        user.db.table("documents")
        .select("id, file_name, created_at")
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@app.delete("/documents/{document_id}")
def delete_document(
    document_id: str, user: CurrentUser = Depends(get_current_user)
):
    result = user.db.table("documents").delete().eq("id", document_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"deleted": document_id}
@app.get("/chats")
def list_chats(user: CurrentUser = Depends(get_current_user)):
    result = (
        user.db.table("chats")
        .select("id, title, created_at")
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@app.get("/chats/{chat_id}")
def get_chat(chat_id: str, user: CurrentUser = Depends(get_current_user)):
    try:
        uuid.UUID(chat_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid chat id")

    chat_row = user.db.table("chats").select("id, title").eq("id", chat_id).execute()
    if not chat_row.data:
        raise HTTPException(status_code=404, detail="Chat not found")

    messages = (
        user.db.table("messages")
        .select("id, role, content, sources, created_at")
        .eq("chat_id", chat_id)
        .order("created_at")
        .order("id")
        .execute()
    )
    return {"chat": chat_row.data[0], "messages": messages.data}

@app.post("/documents/{document_id}/summary")
def summarize_document(
    document_id: str, user: CurrentUser = Depends(get_current_user)
):
    try:
        uuid.UUID(document_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid document id")

    doc = (
        user.db.table("documents").select("id, summary").eq("id", document_id).execute()
    )
    if not doc.data:
        raise HTTPException(status_code=404, detail="Document not found")

    # Already summarised? Return the saved one and save quota.
    if doc.data[0]["summary"]:
        return {"summary": doc.data[0]["summary"]}

    chunks = (
        user.db.table("document_chunks")
        .select("content, page_number")
        .eq("document_id", document_id)
        .order("id")
        .execute()
        .data
    )
    summary = summarize_chunks(chunks)
    if not summary:
        raise HTTPException(status_code=502, detail="Could not generate a summary. Try again.")

    user.db.table("documents").update({"summary": summary}).eq("id", document_id).execute()
    return {"summary": summary}

@app.delete("/chats/{chat_id}")
def delete_chat(chat_id: str, user: CurrentUser = Depends(get_current_user)):
    try:
        uuid.UUID(chat_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid chat id")

    result = user.db.table("chats").delete().eq("id", chat_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Chat not found")
    return {"deleted": chat_id}