FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY studio.py library_db.py visuals.py campaign.json ./
COPY static ./static
RUN useradd --create-home appuser && mkdir /app/data && chown appuser:appuser /app/data
USER appuser
ENV CF_DB=/app/data/studio.db
EXPOSE 8100
CMD ["python","-m","uvicorn","studio:app","--host","0.0.0.0","--port","8100"]
