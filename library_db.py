"""Local records and page-aware sparse vector retrieval."""

import json, math, re, sqlite3, io, os, uuid
from collections import Counter
from contextlib import contextmanager
from pathlib import Path
from pypdf import PdfReader
from fastapi import HTTPException

DB = Path(os.getenv("CF_DB", Path(__file__).with_name("studio.db")))


@contextmanager
def connect():
    db = sqlite3.connect(DB)
    try:
        with db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY,stamp DEFAULT CURRENT_TIMESTAMP,brand TEXT,data TEXT)"
            )
            db.execute(
                "CREATE TABLE IF NOT EXISTS chunks(doc TEXT,page INTEGER,body TEXT,vector TEXT)"
            )
            yield db
    finally:
        db.close()


def save(data):
    with connect() as db:
        return db.execute(
            "INSERT INTO versions(brand,data) VALUES(?,?)",
            (data["brief"]["brand"], json.dumps(data, ensure_ascii=False)),
        ).lastrowid


def tokens(text):
    return Counter(
        re.findall(r"\w{2,}", text.replace("İ", "i").replace("I", "ı").lower())
    )


def ingest(raw):
    try:
        reader = PdfReader(io.BytesIO(raw))
        if reader.is_encrypted or len(reader.pages) > 80:
            raise ValueError
        chunks = []
        for page, p in enumerate(reader.pages, 1):
            s = " ".join((p.extract_text() or "").split())[:25000]
            for i in range(0, len(s), 700):
                part = s[i : i + 800]
                if len(part) > 15:
                    chunks.append((page, part, tokens(part)))
    except Exception as e:
        raise HTTPException(
            422, "PDF okunamadı. Şifresiz, en fazla 80 sayfalık bir belge seçin."
        ) from e
    if not chunks:
        raise HTTPException(
            422, "Metin bulunamadı. Taranmış sayfalara önce OCR uygulayın."
        )
    df = Counter()
    for _, _, counts in chunks:
        df.update(counts.keys())
    doc = uuid.uuid4().hex
    with connect() as db:
        for p, part, counts in chunks:
            v = {
                w: (1 + math.log(n)) * (1 + math.log((1 + len(chunks)) / (1 + df[w])))
                for w, n in counts.items()
            }
            db.execute(
                "INSERT INTO chunks VALUES(?,?,?,?)", (doc, p, part, json.dumps(v))
            )
    return dict(doc=doc, count=len(chunks))


def retrieve(doc, query):
    if not doc:
        return []
    q = tokens(query)
    rows = []
    with connect() as db:
        for p, s, raw in db.execute(
            "SELECT page,body,vector FROM chunks WHERE doc=?", (doc,)
        ):
            v = json.loads(raw)
            score = sum(n * v.get(w, 0) for w, n in q.items()) / max(
                0.001,
                math.sqrt(
                    sum(x * x for x in v.values()) * sum(x * x for x in q.values())
                ),
            )
            if score:
                rows.append(dict(page=p, text=s, score=round(score, 4)))
    if not rows:
        raise HTTPException(
            422,
            "Belge ile ortak terim yok. Ürün bilgilerini kontrol edin veya PDF’yi tekrar yükleyin.",
        )
    return sorted(rows, key=lambda r: -r["score"])[:3]
