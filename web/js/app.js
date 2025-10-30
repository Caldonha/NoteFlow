// Script principal da UI Web (SPA leve sem framework)
// Responsável por:
// - Buscar e renderizar notas (lista e cartões)
// - Criar/editar/excluir notas via API FastAPI
// - Componente de tags com chips (Enter para adicionar, × para remover)
// - Toasts de feedback e validações em PT-BR
(() => {
  const els = {
    search: document.getElementById('search'),
    notesList: document.getElementById('notes-list'),
    empty: document.getElementById('notes-empty'),
    refreshBtn: document.getElementById('refresh-btn'),
    exportBtn: document.getElementById('export-btn'),
    toast: document.getElementById('toast'),
    editDialog: document.getElementById('edit-dialog'),
    editForm: document.getElementById('edit-form'),
    editId: document.getElementById('edit-id'),
    editTitle: document.getElementById('edit-title-input'),
    editContent: document.getElementById('edit-content-input'),
    editTags: document.getElementById('edit-tags-input'),
    editTagsChips: document.getElementById('edit-tags-chips'),
    editCreatedTime: document.getElementById('edit-created-time'),
    editUpdatedTime: document.getElementById('edit-updated-time'),
    // criação via modal
    newBtn: document.getElementById('new-btn'),
    createDialog: document.getElementById('create-dialog'),
    createForm: document.getElementById('create-form'),
    createTitle: document.getElementById('new-title-input'),
    createContent: document.getElementById('new-content-input'),
    createTags: document.getElementById('new-tags-input'),
    createTagsChips: document.getElementById('new-tags-chips'),
    createCancel: document.getElementById('create-cancel-btn'),
    editCancel: document.getElementById('edit-cancel-btn'),
  };

  // Exibe uma notificação temporária na base da tela
  function showToast(msg, type = 'success') {
    const t = els.toast;
    t.textContent = msg;
    t.className = `toast ${type}`;
    t.hidden = false;
    setTimeout(() => (t.hidden = true), 2500);
  }

  // Formata datas no padrão MM/DD/YYYY, HH:MM:SS AM/PM
  function formatDateUS(s) {
    try {
      return new Date(s).toLocaleString('en-US', {
        month: '2-digit', day: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: true,
      });
    } catch {
      return s;
    }
  }

  // Busca notas no backend; aceita termo de busca opcional
  async function fetchNotes(q) {
    const url = q ? `/notes?q=${encodeURIComponent(q)}` : `/notes`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Falha ao buscar notas');
    return await res.json();
  }

  // Renderiza chips de tags para exibição nos cartões
  function renderTags(tags) {
    if (!tags || !Array.isArray(tags) || tags.length === 0) return '';
    return tags.map((t) => `<span class="tag">${escapeHtml(String(t))}</span>`).join('');
  }

  // Escapa HTML básico para evitar XSS em conteúdos exibidos
  function escapeHtml(str) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return str.replace(/[&<>"']/g, (c) => map[c]);
  }

  // =============================
  // Componentes de tags (chips)
  // =============================
  const createTagsState = [];
  const editTagsState = [];

  // Atualiza visualmente a lista de chips a partir do estado
  function renderChips(chipsEl, state) {
    if (!chipsEl) return;
    chipsEl.innerHTML = state
      .map((t, i) =>
        `<span class="tag chip" data-index="${i}"><span class="chip-label">${escapeHtml(String(t))}</span><button class="chip-remove" type="button" aria-label="Remover tag">×</button></span>`
      )
      .join('');
  }

  // Insere uma tag no estado e reflete no DOM
  function addTag(state, chipsEl, value) {
    const v = String(value || '').trim();
    if (!v) return;
    state.push(v);
    renderChips(chipsEl, state);
  }

  // Remove tag por índice, se existir
  function removeTag(state, chipsEl, index) {
    if (index < 0 || index >= state.length) return;
    state.splice(index, 1);
    renderChips(chipsEl, state);
  }

  // Converte o que estiver digitado no input em uma tag (se houver)
  function flushPendingInputAsTag(inputEl, state, chipsEl) {
    const v = inputEl?.value?.trim();
    if (v) { addTag(state, chipsEl, v); inputEl.value = ''; }
  }

  // Substitui o estado atual por `tags` e re-renderiza
  function setTags(state, chipsEl, tags) {
    state.length = 0;
    (Array.isArray(tags) ? tags : []).forEach((t) => state.push(String(t)));
    renderChips(chipsEl, state);
  }

  // Liga eventos de teclado e clique para adicionar/remover tags
  function setupTagInput(inputEl, chipsEl, state) {
    if (!inputEl || !chipsEl) return;
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        const v = inputEl.value.trim();
        if (v) addTag(state, chipsEl, v);
        inputEl.value = '';
      } else if (e.key === 'Backspace' && inputEl.value === '') {
        removeTag(state, chipsEl, state.length - 1);
      }
    });
    chipsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip-remove');
      const chip = e.target.closest('.chip');
      if (btn && chip) {
        const idx = Number(chip.dataset.index || -1);
        removeTag(state, chipsEl, idx);
      }
    });
  }

  // Template HTML de cada cartão de nota
  function noteCardTemplate(n) {
    const tags = renderTags(n.tags);
    const createdStr = formatDateUS(n.created_at);
    const updatedStr = formatDateUS(n.updated_at);
    const showUpdated = String(n.updated_at) !== String(n.created_at);
    return `
      <article class="note-card" data-id="${n.id}">
        <h3 class="note-title">${escapeHtml(n.title)}</h3>
        <p class="note-content">${escapeHtml(n.content)}</p>
        <div class="tags">${tags}</div>
        <div class="note-meta">
          <div class="note-times">
            <span class="note-time">Criado: ${createdStr}</span>
            ${showUpdated ? `<span class=\"note-time\">Atualizado: ${updatedStr}</span>` : ''}
          </div>
          <div class="card-actions">
            <button class="btn small" data-action="edit">Editar</button>
            <button class="btn small danger" data-action="delete">Excluir</button>
          </div>
        </div>
      </article>`;
  }

  // Renderiza a lista de notas e exibe estado vazio quando aplicável
  function renderList(list) {
    els.notesList.innerHTML = list.map(noteCardTemplate).join('');
    els.empty.hidden = list.length !== 0;
  }

  // Recarrega a lista com o termo de busca atual (debounced no input)
  async function reload() {
    const q = els.search.value.trim();
    try {
      const list = await fetchNotes(q);
      renderList(list);
    } catch (e) {
      console.error(e);
      showToast('Erro ao carregar notas', 'error');
    }
  }

  function parseTags(input) {
    const raw = (input || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return raw.length ? raw : null;
  }

  // Cria uma nova anotação a partir do modal "Criar"
  async function createNote(ev) {
    ev.preventDefault();
    // usa validação nativa com mensagens PT-BR
    if (!els.createForm.checkValidity()) {
      els.createForm.reportValidity();
      return;
    }
    // transforma texto pendente em tag
    flushPendingInputAsTag(els.createTags, createTagsState, els.createTagsChips);
    const title = els.createTitle.value.trim();
    const content = els.createContent.value.trim();
    const tags = createTagsState.length ? createTagsState.slice() : null;
    try {
      const res = await fetch(`/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, tags }),
      });
      if (!res.ok) throw new Error('Falha ao criar');
      els.createForm.reset();
      // limpa chips de criação
      createTagsState.length = 0; renderChips(els.createTagsChips, createTagsState);
      els.createDialog.close();
      showToast('Anotação criada');
      await reload();
    } catch (e) {
      console.error(e);
      showToast('Erro ao criar anotação', 'error');
    }
  }

  // Remove uma nota e recarrega a lista
  async function deleteNote(id) {
    if (!confirm('Excluir esta anotação?')) return;
    try {
      const res = await fetch(`/notes/${id}`, { method: 'DELETE' });
      if (res.status !== 204) throw new Error('Falha ao excluir');
      showToast('Anotação excluída');
      await reload();
    } catch (e) {
      console.error(e);
      showToast('Erro ao excluir', 'error');
    }
  }

  // Preenche e abre o modal de edição para a nota selecionada
  function openEdit(note) {
    els.editId.value = note.id;
    els.editTitle.value = note.title;
    els.editContent.value = note.content;
    els.editTags.value = '';
    setTags(editTagsState, els.editTagsChips, note.tags || []);
    if (els.editCreatedTime) {
      els.editCreatedTime.textContent = `Criado: ${formatDateUS(note.created_at)}`;
    }
    if (els.editUpdatedTime) {
      els.editUpdatedTime.textContent = `Última modificação: ${formatDateUS(note.updated_at)}`;
    }
    els.editDialog.showModal();
  }

  // Salva alterações feitas no modal de edição
  async function saveEdit(ev) {
    ev.preventDefault();
    if (!els.editForm.checkValidity()) {
      els.editForm.reportValidity();
      return;
    }
    const id = els.editId.value;
    const payload = {
      title: els.editTitle.value.trim() || undefined,
      content: els.editContent.value.trim() || undefined,
      // converte texto pendente em tag e envia estado atual
      tags: (() => { flushPendingInputAsTag(els.editTags, editTagsState, els.editTagsChips); return editTagsState.slice(); })(),
    };
    try {
      const res = await fetch(`/notes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Falha ao salvar');
      els.editDialog.close();
      editTagsState.length = 0; renderChips(els.editTagsChips, editTagsState);
      showToast('Anotação atualizada');
      await reload();
    } catch (e) {
      console.error(e);
      showToast('Erro ao atualizar', 'error');
    }
  }

  // Trata cliques nos botões dos cartões (editar/excluir)
  function onListClick(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const card = e.target.closest('.note-card');
    if (!card) return;
    const id = card.dataset.id;
    const action = btn.dataset.action;
    if (action === 'delete') {
      deleteNote(id);
    } else if (action === 'edit') {
      fetch(`/notes/${id}`)
        .then((r) => r.json())
        .then(openEdit)
        .catch(() => showToast('Erro ao abrir edição', 'error'));
    }
  }

  // Utilitário simples de debounce
  function debounce(fn, wait) {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  }

  // Exporta a lista de notas filtrada como arquivo JSON
  async function exportJson() {
    try {
      const list = await fetchNotes(els.search.value.trim());
      const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'notes.json';
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      console.error(e);
      showToast('Erro ao exportar', 'error');
    }
  }

  // Registra todos os listeners da aplicação
  function initEvents() {
    els.notesList.addEventListener('click', onListClick);
    els.refreshBtn.addEventListener('click', reload);
    els.exportBtn.addEventListener('click', exportJson);
    els.search.addEventListener('input', debounce(() => reload(), 250));
    els.editForm.addEventListener('submit', saveEdit);
    // criação via modal
    els.newBtn.addEventListener('click', () => els.createDialog.showModal());
    els.createForm.addEventListener('submit', createNote);
    els.createCancel.addEventListener('click', () => els.createDialog.close());
    els.editCancel.addEventListener('click', () => els.editDialog.close());
    // tags com chips
    setupTagInput(els.createTags, els.createTagsChips, createTagsState);
    setupTagInput(els.editTags, els.editTagsChips, editTagsState);
    // mensagens em Português nos campos obrigatórios
    setPtValidation(els.createTitle, 'Título');
    setPtValidation(els.createContent, 'Conteúdo');
    setPtValidation(els.editTitle, 'Título');
    setPtValidation(els.editContent, 'Conteúdo');
  }

  document.addEventListener('DOMContentLoaded', () => {
    initEvents();
    reload();
  });
})();
  function ptMessage(el, label) {
    const v = el.validity;
    if (v.valueMissing) return `${label} é obrigatório.`;
    if (v.tooShort) return `${label} está muito curto.`;
    if (v.typeMismatch) return `Formato inválido em ${label}.`;
    if (v.patternMismatch) return `Formato inválido em ${label}.`;
    if (v.rangeUnderflow || v.rangeOverflow) return `${label} fora do intervalo permitido.`;
    if (v.stepMismatch) return `${label} não atende ao passo definido.`;
    if (v.badInput) return `Valor inválido em ${label}.`;
    return `Corrija este campo.`;
  }

  function setPtValidation(input, label) {
    if (!input) return;
    input.addEventListener('invalid', (e) => {
      e.target.setCustomValidity(ptMessage(e.target, label));
    });
    input.addEventListener('input', (e) => {
      e.target.setCustomValidity('');
    });
  }