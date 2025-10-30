from datetime import datetime
from typing import List, Optional

"""
Modelos Pydantic usados pela API.

Separação de responsabilidades:
- NoteBase: campos obrigatórios comuns (entrada/saída).
- NoteCreate: payload de criação (herda de NoteBase).
- NoteUpdate: payload de atualização parcial.
- NoteOut: representação de saída, incluindo metadados de auditoria.
"""

from pydantic import BaseModel, Field
from pydantic import ConfigDict


class NoteBase(BaseModel):
    """Campos essenciais de uma anotação."""
    title: str = Field(..., min_length=1, examples=["Comprar leite"])
    content: str = Field(
        ..., min_length=1, examples=["Lembrar de comprar leite no mercado."]
    )
    tags: Optional[List[str]] = Field(default=None, examples=[["compras", "casa"]])


class NoteCreate(NoteBase):
    """Payload para criação; herda todos os campos obrigatórios."""
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "title": "Ideias para projeto",
                "content": "Explorar FastAPI + MongoDB. Definir cronograma.",
                "tags": ["projeto", "ideias"],
            }
        }
    )


class NoteUpdate(BaseModel):
    """Payload para atualização parcial.

    - Campos opcionais; apenas os fornecidos serão atualizados.
    """
    title: Optional[str] = Field(None, examples=["Novo título"])
    content: Optional[str] = Field(None, examples=["Conteúdo atualizado"])
    tags: Optional[List[str]] = Field(default=None, examples=[["tag1", "tag2"]])

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "title": "Ideias refinadas",
                "content": "Adicionar arquitetura e endpoints.",
                "tags": ["planejamento"],
            }
        }
    )


class NoteOut(NoteBase):
    """Estrutura retornada pela API.

    Inclui `id` e metadados de auditoria (`created_at`, `updated_at`).
    """
    id: str = Field(..., examples=["6740c94e0b6f8e2f2b3b4a11"])
    created_at: datetime = Field(..., examples=["2025-10-30T14:33:12Z"])
    updated_at: datetime = Field(..., examples=["2025-10-30T14:33:12Z"])

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "id": "6740c94e0b6f8e2f2b3b4a11",
                "title": "Ideias para projeto",
                "content": "Explorar FastAPI + MongoDB. Definir cronograma.",
                "tags": ["projeto", "ideias"],
                "created_at": "2025-10-30T14:33:12Z",
                "updated_at": "2025-10-30T14:33:12Z",
            }
        }
    )