from fastapi import Depends, FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from rag import embed_text, extract_pages, make_chunks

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

    doc = user.db.table("documents").insert({"file_name": name}).execute()
    document_id = doc.data[0]["id"]

    rows = [
        {
            "document_id": document_id,
            "content": c["content"],
            "page_number": c["page"],
            "embedding": embed_text(c["content"]),
        }
        for c in chunks
    ]
    user.db.table("document_chunks").insert(rows).execute()

    return {"id": document_id, "file_name": name, "chunks": len(rows)}