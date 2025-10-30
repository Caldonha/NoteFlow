"""
Rotas da API para CRUD de anotações.

Principais pontos:
- `create_note`: cria documento com `created_at` e `updated_at` no momento da inserção.
- `list_notes`: suporta busca full-text (quando `q` é fornecido) e ordena por `updated_at` desc.
- `get_note`: valida ObjectId e retorna nota unica.
- `update_note`: atualiza campos parciais e sempre renova `updated_at`.
- `delete_note`: remove por id e retorna 204 quando bem sucedido.
"""

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Path, Query, Response, status
from bson import ObjectId
from bson.errors import InvalidId
from pymongo import ReturnDocument

from app.db import notes_collection
from app.models import NoteCreate, NoteOut, NoteUpdate


router = APIRouter(prefix="", tags=["notes"])


def serialize_note(doc) -> NoteOut:
    """Converte um documento do MongoDB para o modelo de saída.

    - `_id` é convertido para string e exposto como `id`.
    - `tags` pode ser `None` ou lista de strings.
    """
    return NoteOut(
        id=str(doc["_id"]),
        title=doc["title"],
        content=doc["content"],
        tags=doc.get("tags"),
        created_at=doc["created_at"],
        updated_at=doc["updated_at"],
    )


@router.post(
    "/notes",
    response_model=NoteOut,
    status_code=status.HTTP_201_CREATED,
    summary="Criar nova anotação",
    responses={
        201: {
            "description": "Anotação criada com sucesso",
            "content": {
                "application/json": {
                    "example": {
                        "id": "6740c94e0b6f8e2f2b3b4a11",
                        "title": "Ideias para projeto",
                        "content": "Explorar FastAPI + MongoDB. Definir cronograma.",
                        "tags": ["projeto", "ideias"],
                        "created_at": "2025-10-30T14:33:12Z",
                        "updated_at": "2025-10-30T14:33:12Z",
                    }
                }
            },
        },
        422: {"description": "Erro de validação"},
    },
)
def create_note(payload: NoteCreate):
    """Cria uma nova anotação e retorna o documento persistido."""
    now = datetime.utcnow()
    doc = {
        "title": payload.title,
        "content": payload.content,
        "tags": payload.tags,
        "created_at": now,
        "updated_at": now,
    }
    res = notes_collection.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_note(doc)


@router.get(
    "/notes",
    response_model=List[NoteOut],
    summary="Listar todas as anotações (com busca opcional)",
    responses={
        200: {
            "description": "Lista de anotações",
            "content": {
                "application/json": {
                    "example": [
                        {
                            "id": "6740c94e0b6f8e2f2b3b4a11",
                            "title": "Ideias para projeto",
                            "content": "Explorar FastAPI + MongoDB. Definir cronograma.",
                            "tags": ["projeto"],
                            "created_at": "2025-10-30T14:33:12Z",
                            "updated_at": "2025-10-30T14:33:12Z",
                        }
                    ]
                }
            },
        }
    },
)
def list_notes(
    q: Optional[str] = Query(
        default=None,
        description="Texto para busca full-text em título e conteúdo",
        examples=["FastAPI MongoDB"],
    )
):
    # Quando há termo de busca, usamos o índice de texto.
    filt = {"$text": {"$search": q}} if q else {}
    # Ordenação fixa por última atualização mais recente primeiro.
    cursor = notes_collection.find(filt).sort("updated_at", -1)
    return [serialize_note(doc) for doc in cursor]


@router.get(
    "/notes/{id}",
    response_model=NoteOut,
    summary="Obter anotação específica",
    responses={
        404: {"description": "Anotação não encontrada"},
        400: {"description": "ID inválido"},
    },
)
def get_note(id: str = Path(..., description="ID da anotação (ObjectId)")):
    """Retorna uma anotação por id, validando o formato do ObjectId."""
    try:
        oid = ObjectId(id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="ID inválido")

    doc = notes_collection.find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Anotação não encontrada")
    return serialize_note(doc)


@router.put(
    "/notes/{id}",
    response_model=NoteOut,
    summary="Atualizar anotação",
    responses={
        200: {
            "description": "Anotação atualizada",
            "content": {
                "application/json": {
                    "example": {
                        "id": "6740c94e0b6f8e2f2b3b4a11",
                        "title": "Ideias refinadas",
                        "content": "Adicionar arquitetura e endpoints.",
                        "tags": ["planejamento"],
                        "created_at": "2025-10-30T14:33:12Z",
                        "updated_at": "2025-10-30T15:01:27Z",
                    }
                }
            },
        },
        404: {"description": "Anotação não encontrada"},
        400: {"description": "ID inválido"},
    },
)
def update_note(
    id: str = Path(..., description="ID da anotação (ObjectId)"),
    payload: NoteUpdate = ...,
):
    """Atualiza parcialmente uma anotação e renova `updated_at`."""
    try:
        oid = ObjectId(id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="ID inválido")

    data = payload.model_dump(exclude_unset=True)
    data["updated_at"] = datetime.utcnow()

    updated = notes_collection.find_one_and_update(
        {"_id": oid}, {"$set": data}, return_document=ReturnDocument.AFTER
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Anotação não encontrada")
    return serialize_note(updated)


@router.delete(
    "/notes/{id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remover anotação",
    responses={
        204: {"description": "Removida sem conteúdo"},
        404: {"description": "Anotação não encontrada"},
        400: {"description": "ID inválido"},
    },
)
def delete_note(id: str = Path(..., description="ID da anotação (ObjectId)")):
    """Remove uma anotação.

    Retorna 204 quando a operação é bem sucedida, 404 quando não encontra.
    """
    try:
        oid = ObjectId(id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="ID inválido")

    res = notes_collection.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Anotação não encontrada")
    return Response(status_code=status.HTTP_204_NO_CONTENT)