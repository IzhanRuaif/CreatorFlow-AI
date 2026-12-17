FROM python:3.13-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && useradd -m creator && mkdir uploads && chown creator uploads
COPY server/lock.txt .
RUN pip install --no-cache-dir -r lock.txt
COPY ai ai
COPY server server
COPY alembic.ini .
USER creator
CMD ["sh","-c","alembic upgrade head && exec uvicorn server.main:app --host 0.0.0.0"]
