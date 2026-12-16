FROM python:3.14-slim

WORKDIR /app

# System deps for onnxruntime, grpcio, chromadb
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY config.py ingest.py normalize.py prune.py query.py server.py ./
# Written by scripts/deploy_to_server.sh; the glob lets a plain `docker compose build` go without it.
COPY VERSION changelog.tx[t] ./

EXPOSE 8765

CMD ["python", "server.py"]
