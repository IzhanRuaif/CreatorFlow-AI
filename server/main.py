import os
import shutil
import time
import uuid
from typing import Literal

import jwt
from sqlalchemy import text
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import FastAPI, Depends, HTTPException, UploadFile
from fastapi.security import HTTPBearer
from fastapi.responses import FileResponse
from pydantic import BaseModel, EmailStr, Field, StringConstraints
from typing import Annotated
from sqlalchemy.exc import IntegrityError

from server.db import User, Document, Entry, session
from ai import service

app = FastAPI()
secret = os.environ["JWT_SECRET"]
if len(secret) < 32:
    raise RuntimeError("Set JWT_SECRET to at least 32 random characters")
hasher = PasswordHasher()
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Prompt = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=6000)]


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class Profile(BaseModel):
    name: Name


class Registration(Credentials, Profile):
    pass


class Question(BaseModel):
    prompt: Prompt
    language: Literal["English", "Hindi", "Tamil", "Telugu", "Spanish", "French", "German", "Arabic"] = "English"


class Chat(Question):
    additional: list[str] = Field(default_factory=list, max_length=3)


class Draft(Question):
    kind: Literal["Blog ideas", "LinkedIn post", "Product description", "Email draft"]
    tone: Name = "Professional"


def current(auth=Depends(HTTPBearer()), db=Depends(session)):
    try:
        uid = jwt.decode(auth.credentials, secret, algorithms=["HS256"])["sub"]
        user = db.get(User, int(uid))
        if user:
            return user
    except jwt.InvalidTokenError:
        pass
    raise HTTPException(401, "Please sign in again.")


def token(user):
    return {"token": jwt.encode({"sub": str(user.id), "exp": int(time.time()) + 28800}, secret)}


@app.post("/api/register")
def register(data: Registration, db=Depends(session)):
    user = User(name=data.name, email=data.email.lower(), password=hasher.hash(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "Email already registered.")
    return token(user)


@app.post("/api/login")
def login(data: Credentials, db=Depends(session)):
    user = db.query(User).filter_by(email=data.email.lower()).first()
    try:
        if user and hasher.verify(user.password, data.password):
            return token(user)
    except VerifyMismatchError:
        pass
    raise HTTPException(401, "Incorrect email or password.")


@app.get("/api/profile")
def profile(user=Depends(current)):
    return dict(name=user.name, email=user.email, enabled=bool(os.getenv("GEMINI_API_KEY")))


@app.patch("/api/profile")
def update(data: Profile, user=Depends(current), db=Depends(session)):
    user.name = data.name
    db.commit()
    return profile(user)


@app.get("/api/history")
def history(user=Depends(current), db=Depends(session)):
    return db.query(Entry).filter_by(owner=user.id).order_by(Entry.id.desc()).all()


@app.get("/api/documents")
def documents(user=Depends(current), db=Depends(session)):
    return db.query(Document).filter_by(owner=user.id).order_by(Document.created.desc()).all()


def provider(fn, *args):
    try:
        return fn(*args)
    except HTTPException:
        raise
    except Exception as exc:
        print("AI service failure", type(exc).__name__)
        raise HTTPException(502, "AI request failed. Check Gemini credentials, models and quota.")


@app.post("/api/documents")
def upload(file: UploadFile, user=Depends(current), db=Depends(session)):
    name = file.filename or ""
    data = file.file.read(10485761)
    if len(data) > 10485760 or not name.lower().endswith(".pdf") or not data.startswith(b"%PDF-"):
        raise HTTPException(400, "Choose a PDF up to 10 MB.")
    doc = Document(id=uuid.uuid4().hex, name=name[:255], owner=user.id)
    folder = service.storage / doc.id
    folder.mkdir(parents=True)
    try:
        provider(service.index_pdf, folder, data)
        db.add(doc)
        db.commit()
    except Exception:
        shutil.rmtree(folder, ignore_errors=True)
        raise
    db.refresh(doc)
    return doc


def save(db, user, kind, prompt, result, document=None):
    entry = Entry(owner=user.id, kind=kind, prompt=prompt, result=result, document=document)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@app.post("/api/generate")
def generate(data: Draft, user=Depends(current), db=Depends(session)):
    instruction = f"Write polished {data.kind} in a {data.tone} tone. Write in {data.language}. Return only plain text. "
    instruction += "Give five distinct angles with titles and hooks." if data.kind == "Blog ideas" else "Include no preamble. Avoid unsupported claims."
    result = None
    if os.getenv("GEMINI_API_KEY"):
        try:
            result = provider(service.generate, instruction, data.prompt)
        except HTTPException:
            pass
    if not result:
        if data.language != "English":
            raise HTTPException(503, "Translation requires Gemini. Select English for local templates.")
        result = service.template(data.kind, data.prompt, data.tone)
    return save(db, user, data.kind, data.prompt, result)


@app.get("/api/documents/{doc}/download")
def download(doc: str, user=Depends(current), db=Depends(session)):
    item = db.query(Document).filter_by(id=doc, owner=user.id).first()
    if not item:
        raise HTTPException(404, "Document unavailable.")
    return FileResponse(service.storage / item.id / "original.pdf", filename=item.name,
                        media_type="application/pdf")


@app.post("/api/documents/{doc}/chat")
def ask(doc: str, data: Chat, user=Depends(current), db=Depends(session)):
    ids = list(dict.fromkeys([doc, *data.additional]))
    owned = db.query(Document).filter(Document.owner == user.id, Document.id.in_(ids)).all()
    if len(owned) != len(ids):
        raise HTTPException(404, "Document unavailable.")
    documents = sorted(owned, key=lambda item: ids.index(item.id))
    kind = " + ".join(item.name for item in documents)
    history = []
    if len(ids) == 1:
        recent = db.query(Entry).filter_by(owner=user.id, document=doc, kind=kind).order_by(
            Entry.id.desc()).limit(3).all()
        history = [(row.prompt[:600], row.result[:1200]) for row in reversed(recent)]
    result = provider(service.answer, documents, data.prompt, data.language, history)
    return save(db, user, kind, data.prompt, result, doc)


@app.delete("/api/history/{entry_id}")
def remove_entry(entry_id: int, user=Depends(current), db=Depends(session)):
    entry = db.query(Entry).filter_by(owner=user.id, id=entry_id).first()
    if not entry:
        raise HTTPException(404, "Entry unavailable.")
    db.delete(entry)
    db.commit()
    return {"deleted": entry_id}


@app.get("/api/health")
def health(db=Depends(session)):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
