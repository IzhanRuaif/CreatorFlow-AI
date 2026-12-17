from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from server.main import app

app.mount("/assets", StaticFiles(directory="client/dist/assets"))


@app.get("/")
@app.get("/history")
@app.get("/documents")
@app.get("/profile")
def home():
    return FileResponse("client/dist/index.html")
