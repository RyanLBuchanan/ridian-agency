function createSovereignNotesInput(limits, command) {
  const byId = id => document.getElementById(id);
  const panel = byId('sovereign-notes');
  const attach = byId('sovereign-attach-notes');
  const picker = byId('sovereign-notes-files');
  const list = byId('sovereign-sources');
  const status = byId('sovereign-file-status');
  const encoder = new TextEncoder();
  const length = text => encoder.encode(text).length;
  const files = [];
  let revision = 0;
  let reading = false;
  let busy = false;

  function validateNotes(notes) {
    if (notes.length > limits.count) return `Up to ${limits.count} notes can be used.`;
    if (notes.some(note => length(note) > limits.sourceBytes)) return `A note exceeds ${limits.sourceBytes} UTF-8 bytes.`;
    if (notes.reduce((total, note) => total + length(note), 0) > limits.totalBytes) {
      return `The notes exceed the combined ${limits.totalBytes}-byte limit.`;
    }
    return '';
  }

  function render() {
    const items = files.map((file) => {
      const li = document.createElement('li');
      li.className = 'operator-source-chip';
      const name = document.createElement('span');
      name.className = 'operator-source-chip-text';
      name.textContent = file.name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'operator-source-chip-clear';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remove ${file.name}`);
      remove.disabled = busy;
      remove.addEventListener('click', () => {
        files.splice(files.indexOf(file), 1);
        status.textContent = '';
        render();
        attach.focus();
      });
      li.append(name, remove);
      return li;
    });
    list.replaceChildren(...items);
  }

  function clear() {
    revision += 1;
    files.length = 0;
    picker.value = '';
    status.textContent = '';
    render();
  }

  async function addFiles() {
    const selected = Array.from(picker.files);
    picker.value = '';
    reading = true;
    attach.disabled = true;
    const batchRevision = revision;
    const errors = [];
    try {
      for (const file of selected) {
        if (batchRevision !== revision) return;
        if (files.length >= limits.count) {
          errors.push(`Up to ${limits.count} notes can be used.`);
          break;
        }
        const name = file.name.slice(0, 90);
        if (!/\.(txt|md)$/i.test(file.name)) {
          errors.push(`${name} must be a TXT or MD file.`);
          continue;
        }
        if (!file.size || file.size > limits.sourceBytes) {
          errors.push(file.size ? `${name} exceeds ${limits.sourceBytes} bytes.` : `${name} is empty or unavailable.`);
          continue;
        }
        try {
          const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
          if (batchRevision !== revision) return;
          if (!text.trim() || /[\x00-\x08\x0b\x0c\x0e-\x1f\u007f]/.test(text)) {
            errors.push(`${name} does not contain readable plain text.`);
            continue;
          }
          const error = validateNotes([...files.map(attachment => attachment.text), text]);
          if (error) { errors.push(error); continue; }
          files.push({ name, text });
        } catch {
          errors.push(`${name} could not be read. Choose the file again.`);
        }
      }
    } finally {
      reading = false;
      attach.disabled = busy;
      if (batchRevision === revision) {
        status.textContent = errors.join(' ');
        render();
      }
    }
  }

  attach.addEventListener('click', () => picker.click());
  picker.addEventListener('change', addFiles);
  command.closest('.operator-command-wrap').addEventListener('dragover', event => {
    if (!panel.classList.contains('hidden')) event.preventDefault();
  });
  command.closest('.operator-command-wrap').addEventListener('drop', event => {
    if (!panel.classList.contains('hidden')) event.preventDefault();
  });

  return {
    show(visible) {
      panel.classList.toggle('hidden', !visible);
      attach.classList.toggle('hidden', !visible);
    },
    clear,
    collect() {
      if (reading) return { error: 'Wait for the selected files to finish loading.' };
      const question = command.value;
      if (!question.trim()) return { error: 'Enter a message.' };
      const notes = files.map(file => file.text);
      const maxBytes = notes.length ? limits.questionBytes : limits.chatBytes;
      if (length(question) > maxBytes) {
        return { error: `Enter a message of up to ${maxBytes} UTF-8 bytes${notes.length ? ' with files attached' : ''}.` };
      }
      const error = validateNotes(notes);
      return error ? { error } : { question, notes, names: files.map(file => file.name) };
    },
    setBusy(value) {
      busy = value;
      attach.disabled = busy || reading;
      render();
    },
  };
}
