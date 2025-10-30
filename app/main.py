"""
Ponto de entrada da API e montagem do frontend estático.

Aqui configuramos:
- Metadados da aplicação (título, descrição, contato etc.).
- Evento de startup para garantir índices do MongoDB.
- Inclusão das rotas de notas.
- Servir a UI estática em `/web` (HTML/CSS/JS).
"""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from app.routers.notes import router as notes_router
from app.db import ensure_indexes


app = FastAPI(
    title="Bloco de Notas API",
    description=(
        "API RESTful para gerenciamento de anotações usando FastAPI e MongoDB.\n"
        "Suporta operações CRUD completas e busca por texto no conteúdo e título."
    ),
    version="1.0.0",
    contact={
        "name": "Equipe Bloco de Notas",
        "email": "dev@example.com",
    },
    license_info={"name": "MIT"},
)


# Executado ao iniciar a aplicação (cria índices necessários no banco)
@app.on_event("startup")
def on_startup():
    # Garante que o índice de texto exista para busca full-text
    ensure_indexes()


# Registra rotas de notas sob o prefixo definido no router
app.include_router(notes_router)


@app.get("/", tags=["status"], summary="Status da API")
def read_root():
    return {"status": "ok", "docs": "/docs", "redoc": "/redoc"}


# UI Web estática (HTML/CSS/JS) servida em /web
app.mount("/web", StaticFiles(directory="web", html=True), name="web")