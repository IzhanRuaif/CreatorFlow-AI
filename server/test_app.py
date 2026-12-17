import io
import os
import secrets
os.environ.setdefault("JWT_SECRET", secrets.token_hex(32))

import numpy as np
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
from server.main import app, session, service
from server.db import Base


def pdf():
    writer = PdfWriter()
    page = writer.add_blank_page(width=200, height=200)
    font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
        NameObject("/Subtype"): NameObject("/Type1"), NameObject("/BaseFont"): NameObject("/Helvetica")})
    page["/Resources"][NameObject("/Font")] = DictionaryObject({NameObject("/F1"): font})
    stream = DecodedStreamObject()
    stream.set_data(b"BT /F1 12 Tf 10 100 Td (Mars is red) Tj ET")
    page[NameObject("/Contents")] = writer._add_object(stream)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def test_workspace(tmp_path, monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    engine = create_engine("sqlite:///" + str(tmp_path / "test.db"))
    Base.metadata.create_all(engine)
    def test_session():
        with Session(engine) as db:
            yield db
    monkeypatch.setitem(app.dependency_overrides, session, test_session)
    monkeypatch.setattr(service, "storage", tmp_path)
    monkeypatch.setattr(service, "embed", lambda texts, *_: np.ones((len(texts), 3), dtype="float32"))
    monkeypatch.setattr(service, "generate", lambda instruction, prompt: prompt)
    c = TestClient(app)
    assert c.get("/api/history").status_code in (401, 403)
    for name in ["first", "second"]:
        data = dict(name=name, email=name+"@example.com", password="test password")
        assert c.post("/api/register", json=data).status_code == 200
        assert c.post("/api/register", json=data).status_code == 409
        token = c.post("/api/login", json=data).json()["token"]
        c.headers["Authorization"] = "Bearer " + token
        assert c.patch("/api/profile", json={"name":"New"}).json()["name"] == "New"
        assert c.get("/api/history").json() == []
        assert c.get("/api/documents").json() == []
        if name == "first":
            for kind in ["Blog ideas", "LinkedIn post", "Product description", "Email draft"]:
                result = c.post("/api/generate", json=dict(kind=kind, prompt="Mars")).json()["result"]
                assert "Mars" in result and "Local template" in result
            assert c.post("/api/documents", files={"file":("bad.pdf", b"oops")}).status_code == 400
            doc = c.post("/api/documents", files={"file":("test.pdf", pdf())}).json()["id"]
            url = f"/api/documents/{doc}/chat"
            c.headers.clear()
            token = c.post("/api/login", json=data).json()["token"]
            c.headers["Authorization"] = "Bearer " + token
            assert c.get("/api/documents").json()[0]["id"] == doc
            assert c.get(f"/api/documents/{doc}/download").content.startswith(b"%PDF")
            assert "Page 1 · Mars is red" in c.post(url, json={"prompt":"What color is Mars?"}).json()["result"]
            assert "No matching" in c.post(url, json={"prompt":"Saturn"}).json()["result"]
            assert len(c.get("/api/history").json()) == 6
            entry_id = c.get("/api/history").json()[0]["id"]
            assert c.post(url, json={"prompt":"Mars", "additional":["missing"]}).status_code == 404
            assert c.post(url, json={"prompt":"Mars", "additional":["x"]*4}).status_code == 422
            monkeypatch.setenv("GEMINI_API_KEY", "mock")
            result = c.post(url, json={"prompt":"Color?"}).json()["result"]
            assert "Mars is red" in result and "Sources" in result
            assert c.get("/api/health").json()["status"] == "ok"
        else:
            assert c.delete(f"/api/history/{entry_id}").status_code == 404
            other = c.post("/api/documents", files={"file":("other.pdf", pdf())}).json()["id"]
            assert c.post(f"/api/documents/{other}/chat", json={"prompt":"Mars", "additional":[doc]}).status_code == 404
            assert c.get(f"/api/documents/{doc}/download").status_code == 404
            assert c.post(url, json={"prompt":"Color?"}).status_code == 404
