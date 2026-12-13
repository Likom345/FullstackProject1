const STORAGE_KEY = 'daily-planner-notes-v1';
const addButton = document.querySelector('#addButton');
const addMenu = document.querySelector('#addMenu');
const notesContainer = document.querySelector('#notesContainer');
const emptyState = document.querySelector('#emptyState');
const notesCount = document.querySelector('#notesCount');
const saveStatus = document.querySelector('#saveStatus');
const editorBackdrop = document.querySelector('#editorBackdrop');
const editorTitle = document.querySelector('#editorTitle');
const noteForm = document.querySelector('#noteForm');
const titleInput = document.querySelector('#noteTitle');
const dateField = document.querySelector('#dateField');
const dateInput = document.querySelector('#noteDate');
const descriptionInput = document.querySelector('#noteDescription');
const closeEditorButton = document.querySelector('#closeEditorButton');
const cancelEditorButton = document.querySelector('#cancelEditorButton');

let notes = loadNotes();
let editingNoteId = null;
let editorHasDate = false;

renderNotes();

function loadNotes() {
  try {
    const savedNotes = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(savedNotes)) return [];

    return savedNotes.filter((note) => (
      note && typeof note.id === 'string'
      && typeof note.title === 'string'
      && typeof note.description === 'string'
      && (note.date === null || typeof note.date === 'string')
    ));
  } catch (error) {
    console.error('Не удалось прочитать заметки из LocalStorage:', error);
    return [];
  }
}

function renderNotes() {
  notesContainer.replaceChildren();
  emptyState.hidden = notes.length > 0;
  notesCount.textContent = formatNotesCount(notes.length);

  notes.forEach((note) => {
    const card = document.createElement('article');
    card.className = 'note-card';

    if (note.date) {
      const dateBadge = document.createElement('span');
      dateBadge.className = 'note-card__date';
      dateBadge.textContent = formatDate(note.date);
      card.append(dateBadge);
    }

    const openButton = document.createElement('button');
    openButton.className = 'note-card__open';
    openButton.type = 'button';
    openButton.setAttribute('aria-label', 'Открыть заметку: ' + note.title);

    const title = document.createElement('span');
    title.className = 'note-card__title';
    title.textContent = note.title;

    const description = document.createElement('span');
    description.className = 'note-card__description';
    description.textContent = note.description || 'Нажми, чтобы добавить текст';

    openButton.append(title, description);
    openButton.addEventListener('click', () => openEditor(note.id));

    const deleteButton = document.createElement('button');
    deleteButton.className = 'note-card__delete';
    deleteButton.type = 'button';
    deleteButton.textContent = '×';
    deleteButton.setAttribute('aria-label', 'Удалить заметку: ' + note.title);
    deleteButton.title = 'Удалить заметку';
    deleteButton.addEventListener('click', () => deleteNote(note.id));

    card.append(openButton, deleteButton);
    notesContainer.append(card);
  });
}

function formatDate(dateValue) {
  const [year, month, day] = dateValue.split('-').map(Number);
  const localDate = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(localDate);
}

function formatNotesCount(count) {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;
  let noun = 'заметок';

  if (lastTwoDigits < 11 || lastTwoDigits > 14) {
    if (lastDigit === 1) noun = 'заметка';
    else if (lastDigit >= 2 && lastDigit <= 4) noun = 'заметки';
  }

  return count + ' ' + noun;
}

function toggleAddMenu(forceOpen) {
  const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : addMenu.hidden;
  addMenu.hidden = !shouldOpen;
  addButton.setAttribute('aria-expanded', String(shouldOpen));
}

function startNewNote(hasDate) {
  editingNoteId = null;
  editorHasDate = hasDate;
  noteForm.reset();
  editorTitle.textContent = 'Новая заметка';
  dateField.hidden = !hasDate;
  dateInput.required = hasDate;
  dateInput.value = '';
  toggleAddMenu(false);
  editorBackdrop.hidden = false;
  titleInput.focus();
}

function openEditor(noteId) {
  const note = notes.find((item) => item.id === noteId);
  if (!note) return;

  editingNoteId = note.id;
  editorHasDate = Boolean(note.date);
  editorTitle.textContent = 'Редактировать заметку';
  titleInput.value = note.title;
  descriptionInput.value = note.description;
  dateField.hidden = !editorHasDate;
  dateInput.required = editorHasDate;
  dateInput.value = note.date || '';
  editorBackdrop.hidden = false;
  titleInput.focus();
}

function closeEditor() {
  editorBackdrop.hidden = true;
  noteForm.reset();
  editingNoteId = null;
}

function handleNoteSubmit(event) {
  event.preventDefault();

  const updatedNote = {
    id: editingNoteId || createNoteId(),
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim(),
    date: editorHasDate ? dateInput.value : null,
  };

  if (!updatedNote.title) {
    titleInput.focus();
    return;
  }

  if (editingNoteId) {
    notes = notes.map((note) => note.id === editingNoteId ? updatedNote : note);
  } else {
    notes.unshift(updatedNote);
  }

  closeEditor();
  persistNotes();
}

function createNoteId() {
  return Date.now() + '-' + Math.random().toString(36).slice(2, 9);
}

function deleteNote(noteId) {
  notes = notes.filter((note) => note.id !== noteId);
  persistNotes();
}

function persistNotes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    renderNotes();
    saveStatus.textContent = 'Сохранено в браузере. Выполняется демо-синхронизация…';

    simulateServerSync(notes)
      .then((savedCount) => {
        saveStatus.textContent = 'Синхронизация завершена. Заметок: ' + savedCount + '.';
      })
      .catch((error) => {
        console.error('Ошибка демо-синхронизации:', error);
        saveStatus.textContent = 'Локальная копия сохранена; демо-синхронизация не удалась.';
      });
  } catch (error) {
    console.error('Не удалось сохранить заметки в LocalStorage:', error);
    saveStatus.textContent = 'Не удалось сохранить заметки в этом браузере.';
  }
}

function simulateServerSync(notesToSync) {
  const noteCount = notesToSync.length;
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(noteCount), 350);
  });
}

addButton.addEventListener('click', () => toggleAddMenu());

addMenu.addEventListener('click', (event) => {
  const optionButton = event.target.closest('[data-date-mode]');
  if (!optionButton) return;
  startNewNote(optionButton.dataset.dateMode === 'dated');
});

document.addEventListener('click', (event) => {
  if (!addMenu.hidden && !event.target.closest('.add-control')) {
    toggleAddMenu(false);
  }
});

noteForm.addEventListener('submit', handleNoteSubmit);
closeEditorButton.addEventListener('click', closeEditor);
cancelEditorButton.addEventListener('click', closeEditor);

editorBackdrop.addEventListener('click', (event) => {
  if (event.target === editorBackdrop) closeEditor();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    toggleAddMenu(false);
    if (!editorBackdrop.hidden) closeEditor();
  }
});