from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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
