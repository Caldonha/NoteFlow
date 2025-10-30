# Bloco de Notas API

API RESTful para gerenciamento de anotações construída com **FastAPI** e **MongoDB (PyMongo)**. Inclui CRUD completo, busca por texto no conteúdo/título e documentação automática via Swagger UI e ReDoc.

## Visão rápida do frontend
- UI servida em `http://127.0.0.1:8000/web/` (HTML/CSS/JS puros).
- Recursos principais:
  - Campo de busca (full‑text no backend).
  - Lista em grade com cartões de nota (mostra Criado/Atualizado).
  - Modais de Criar/Editar com componente de tags em chips:
    - Digite e pressione Enter (ou vírgula) para adicionar uma tag.
    - Clique no `×` do chip para remover.
  - Exportar JSON da lista filtrada.

Estrutura de arquivos da UI:
- `web/index.html` — marcação e modais.
- `web/css/style.css` — estilos e responsividade.
- `web/js/app.js` — lógica de interação (busca, CRUD, tags, toasts).

## Tecnologias Utilizadas
- **FastAPI** — framework Python para construir APIs rápidas, tipadas e com documentação automática (`/docs`, `/redoc`).
- **Uvicorn (ASGI server)** — servidor leve e rápido que executa a aplicação FastAPI; usamos `--reload` para desenvolvimento.
- **MongoDB + PyMongo** — banco de dados de documentos; o driver PyMongo gerencia conexão, operações CRUD e busca full‑text via índices de texto.
- **Pydantic** — valida e serializa dados de entrada/saída em modelos tipados (`BaseModel`), garantindo contratos claros entre UI e API.
- **python‑dotenv** — carrega variáveis de ambiente a partir de `.env`, isolando credenciais e configurações.
- **HTML/CSS/JS puros** — interface estática simples montada em `/web`:
  - `dialog` nativo para modais de criar/editar.
  - Componente de tags em chips (Enter/vírgula adiciona; Backspace/× remove).
  - `fetch` API para comunicação com o backend.
  - Toasts para feedback de sucesso/erro.

Por que essas tecnologias?
- Simplicidade, velocidade de desenvolvimento e baixo custo de manutenção.
- Stack mínima: ideal para demonstração, aula ou projetos pequenos.
- Fácil evoluir para autenticação, paginação, filtros avançados ou UI com framework.

## Requisitos
- Python 3.10+ (testado com 3.11)
- MongoDB 5/6 local ou em contêiner
- Opcional: Docker e Docker Compose

## Instalação (Windows)
1. Clone ou copie este projeto para seu computador.
2. Instale dependências:
   ```powershell
   pip install -r requirements.txt
   ```
3. Configure variáveis de ambiente (opcional):
   - Crie um arquivo `.env` baseado em `.env.example` ou defina no shell:
   ```powershell
   $env:MONGODB_URI = "mongodb://localhost:27017"
   $env:MONGODB_DB = "notesdb"
   ```
4. Inicie a API:
   ```powershell
   uvicorn app.main:app --reload --port 8000
   ```
5. Acesse a documentação:
   - Swagger UI: `http://127.0.0.1:8000/docs`
   - ReDoc: `http://127.0.0.1:8000/redoc`

## Como Executar (Passo a Passo)
1. Instale o Python 3.10+ e confirme: `python --version`.
2. Garanta um MongoDB local rodando em `mongodb://localhost:27017`.
3. Ajuste `.env` (ou use variáveis no shell):
   - `MONGODB_URI` — URI do MongoDB (ex.: `mongodb://localhost:27017`).
   - `MONGODB_DB` — nome do banco (ex.: `notesdb`).
4. Instale as dependências: `pip install -r requirements.txt`.
5. Rode o servidor de desenvolvimento:
   - `python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000`.
6. Abra a UI: `http://127.0.0.1:8000/web/`.
7. Explore a API: `http://127.0.0.1:8000/docs`.
8. Dica: para evitar arquivos `.pyc`, rode com `python -B ...` (opcional).

## Execução com Docker (opcional)
- Apenas API (assumindo MongoDB fora do contêiner):
  ```bash
  docker build -t notes-api .
  docker run --name notes-api -p 8000:8000 -e MONGODB_URI="mongodb://host.docker.internal:27017" -e MONGODB_DB=notesdb notes-api
  ```
- API + MongoDB com Docker Compose:
  ```bash
  docker compose up --build
  ```
  - API: `http://localhost:8000/docs`
  - MongoDB: `mongodb://localhost:27017`
   
Observação: se o repositório não incluir `Dockerfile`/`docker-compose.yml`, crie-os conforme sua necessidade. As instruções acima são um guia.

## Endpoints
- `POST /notes` — cria anotação
- `GET /notes` — lista anotações (parâmetro opcional `q` para busca full-text)
- `GET /notes/{id}` — obtém anotação específica
- `PUT /notes/{id}` — atualiza anotação (parcial)
- `DELETE /notes/{id}` — remove anotação

### Esquema de dados
- Título: `title` (string, obrigatório)
- Conteúdo: `content` (string, obrigatório)
- Tags: `tags` (lista de strings, opcional)
- Datas: `created_at` e `updated_at` (definidas pelo servidor)

### Códigos de status
- `201 Created` — criação bem-sucedida
- `200 OK` — operações de leitura/atualização
- `204 No Content` — remoção bem-sucedida
- `400 Bad Request` — ID inválido
- `404 Not Found` — anotação inexistente
- `422 Unprocessable Entity` — erro de validação

## Exemplos (curl)
- Criar:
  ```bash
  curl -X POST http://127.0.0.1:8000/notes \
    -H "Content-Type: application/json" \
    -d '{
      "title": "Ideias para projeto",
      "content": "Explorar FastAPI + MongoDB. Definir cronograma.",
      "tags": ["projeto", "ideias"]
    }'
  ```
- Listar (todos):
  ```bash
  curl http://127.0.0.1:8000/notes
  ```
- Listar (busca):
  ```bash
  curl "http://127.0.0.1:8000/notes?q=FastAPI MongoDB"
  ```
- Obter por ID:
  ```bash
  curl http://127.0.0.1:8000/notes/<ID>
  ```
- Atualizar:
  ```bash
  curl -X PUT http://127.0.0.1:8000/notes/<ID> \
    -H "Content-Type: application/json" \
    -d '{
      "title": "Ideias refinadas",
      "content": "Adicionar arquitetura e endpoints.",
      "tags": ["planejamento"]
    }'
  ```
- Remover:
  ```bash
  curl -X DELETE http://127.0.0.1:8000/notes/<ID>
  ```

## Busca Full-Text
- Índice de texto criado em `title` e `content`.
- Use `GET /notes?q=<palavras>` para pesquisar.

## Arquitetura
- **FastAPI** para API REST e documentação automática (Swagger/ReDoc).
- **PyMongo** para acesso ao MongoDB.
- **Camadas**:
  - `app/main.py` — inicialização da aplicação e metadados.
  - `app/db.py` — conexão e índices.
  - `app/models.py` — modelos Pydantic (entrada/saída).
  - `app/routers/notes.py` — endpoints CRUD e busca.
  - `web/` — interface web estática (SPA leve sem framework).

## Arquivos e Responsabilidades
- `.env` — configurações locais (URI e nome do banco). Importante para separar credenciais do código.
- `.env.example` — modelo de referência para quem for configurar o projeto.
- `requirements.txt` — lista de dependências; garante reprodutibilidade da instalação.
- `app/__init__.py` — marca a pasta `app` como pacote Python.
- `app/main.py` — ponto de entrada FastAPI; define metadados, executa eventos de startup (índices), registra rotas e monta a UI estática em `/web`.
- `app/db.py` — carrega `.env`, cria cliente MongoDB e expõe `notes_collection`; garante índice de texto para busca.
- `app/models.py` — modelos Pydantic (`NoteBase`, `NoteCreate`, `NoteUpdate`, `NoteOut`); validam dados e definem contrato da API.
- `app/routers/notes.py` — rotas CRUD: criar, listar (com `q`), obter, atualizar e remover; cuida de serialização e status HTTP.
- `web/index.html` — estrutura da página, painéis de busca/lista e modais de criar/editar.
- `web/css/style.css` — estilos, variáveis, responsivo e aparência dos chips de tags.
- `web/js/app.js` — lógica da UI: busca, renderização de cartões, criação/edição/remoção de notas, componente de tags (chips) e toasts.
- `web/images/logo.svg` — recurso visual (logo) usado no cabeçalho.

## Roteiro de Demonstração (5 minutos)
1. Abrir `http://127.0.0.1:8000/docs` e mostrar metadados da API.
2. `POST /notes`: criar uma anotação usando o exemplo embutido.
3. `GET /notes`: listar e validar campos `created_at/updated_at`.
4. Busca: usar `q` com termos (ex.: "FastAPI MongoDB").
5. `GET /notes/{id}`: abrir um item específico.
6. `PUT /notes/{id}`: atualizar título/conteúdo e ver `updated_at` mudar.
7. `DELETE /notes/{id}`: remover e confirmar `204`.
8. Explicar rapidamente arquitetura e decisões técnicas.

## Entrega
- Suba este repositório no GitHub/GitLab.
- Inclui `README.md`, `requirements.txt`, `Dockerfile` e opcional `docker-compose.yml`.
- Deadline: **04/11/2025**.