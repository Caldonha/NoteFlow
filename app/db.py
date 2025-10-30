"""
Infra de acesso a dados (MongoDB).

Responsabilidades:
- Ler variáveis de ambiente de conexão.
- Expor `notes_collection` para uso nas rotas.
- Garantir índices necessários (busca full-text em título e conteúdo).

Obs.: As funções aqui são simples de propósito para manter baixo acoplamento.
"""

import os
from dotenv import load_dotenv
from pymongo import MongoClient, TEXT


load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")  # URL do servidor
MONGODB_DB = os.getenv("MONGODB_DB", "notesdb")  # Nome do banco de dados

client = MongoClient(MONGODB_URI)  # Cliente reutilizado por toda a aplicação
db = client[MONGODB_DB]
notes_collection = db["notes"]  # Coleção principal de anotações


def ensure_indexes():
    """Cria índices necessários (idempotente).

    - Índice de texto em `title` e `content` para suportar busca.
    - `name` define um nome estável para evitar duplicidade.
    """
    try:
        notes_collection.create_index(
            [("title", TEXT), ("content", TEXT)], name="note_text_idx"
        )
    except Exception:
        # Em caso de falha de conexão no startup, evitamos derrubar a API.
        pass