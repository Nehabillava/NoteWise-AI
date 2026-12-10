import os
from dataclasses import dataclass

from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client, create_client

load_dotenv()

bearer = HTTPBearer()


@dataclass
class CurrentUser:
    id: str
    email: str | None
    db: Client  # talks to Supabase as this user, so security rules apply


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> CurrentUser:
    token = credentials.credentials
    db = create_client(
        os.environ["SUPABASE_URL"],
        os.environ["SUPABASE_PUBLISHABLE_KEY"],
    )

    # Ask Supabase who this token belongs to
    try:
        user = db.auth.get_user(token).user
    except Exception:
        user = None
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired login")

    # From now on, database calls on this client run as this user
    db.postgrest.auth(token)
    return CurrentUser(id=user.id, email=user.email, db=db)