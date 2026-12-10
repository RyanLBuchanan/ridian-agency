(() => {
  const api = window.ridian?.sovereign;
  if (!api || !OPERATOR.command) return;

  const byId = id => document.getElementById(id);
  const draftView = byId('sovereign-draft');
  const draftTitle = byId('sovereign-draft-title');
  const draftContent = byId('sovereign-draft-content');
  const draftStatus = byId('sovereign-draft-status');
  const routingButton = byId('rail-routing-btn');
  const routingStatus = byId('routing-status');
  const exampleButtons = byId('routing-example-buttons');
  const exampleStatus = byId('routing-example-status');
  const exampleResult = byId('routing-example-result');
  const preview = byId('routing-preview');
  const checkIntent = byId('routing-check-intent');
  const intentStatus = byId('routing-intent-status');
  let fixtures;
  let notesInput;
  let latestRecommendation;
  let previewVersion = 0;
  let activeIntent;
  let refreshNumber = 0;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function card(title, status, detail, tone) {
    const panel = element('div', '', 'sovereign-panel');
    panel.append(element('strong', title), element('p', status, `sovereign-state ${tone || ''}`));
    if (detail) panel.append(element('p', detail, 'sovereign-muted'));
    return panel;
  }

  function table(labels, rows, empty) {
    if (!rows.length) return element('p', empty, 'sovereign-muted');
    const scroller = element('div', '', 'sovereign-table-scroll');
    const grid = element('table', '', 'sovereign-table');
    const headings = grid.createTHead().insertRow();
    for (const label of labels) {
      const header = element('th', label);
      header.scope = 'col';
      headings.append(header);
    }
    const body = grid.createTBody();
    for (const cells of rows) {
      const row = body.insertRow();
      for (const value of cells) row.insertCell().textContent = value;
    }
    scroller.append(grid);
    return scroller;
  }

  function fixtureLabel(row) {
    if (row.workload === 'chat') return 'Chat';
    if (row.workload === 'notes') return 'Project notes';
    return fixtures.get(row.fixtureId)?.label || 'Unrecognized fixture';
  }

  function renderDashboard(data) {
    byId('routing-totals').replaceChildren(...data.totals.map(total => card(
      `Local ${total.tier}`, `${total.count} completed`,
      total.percent === null ? 'Share pending first completion' : new Intl.NumberFormat(undefined, {
        style: 'percent', maximumFractionDigits: 1,
      }).format(total.percent / 100),
    )));
    byId('routing-availability').replaceChildren(
      ...['Q4', 'Q8'].map(label => {
        const model = data.availability[label];
        const detail = model ? `Ollama · ${model.model} · ${model.quantization} · ${data.device} (${data.destination})`
          : 'No eligible installed model was verified.';
        return card(`Local ${label}`, model ? (label === 'Q4' ? 'Available · default' : 'Available · optional') : 'Unavailable',
          detail, model ? 'is-available' : 'is-unavailable');
      }),
      card('OpenAI API', 'Preview only · execution disabled', 'Future explicit opt-in', 'is-unavailable'),
    );
    byId('routing-receipts').replaceChildren(table(
      ['Time', 'Workload', 'Status', 'Model and tier', 'Device and destination', 'Reason', 'Duration'],
      data.receipts.map(row => [
        new Date(row.time).toLocaleString(), fixtureLabel(row), row.status, `${row.provider} · ${row.model} · ${row.quantization}`,
        `${row.device} · ${row.destination}`, row.reason,
        row.durationMs == null ? 'Pending' : `${(row.durationMs / 1000).toFixed(2)} s`,
      ]), 'No local model requests in this session.',
    ));
    byId('routing-recommendations').replaceChildren(table(
      ['Time', 'Example', 'Suggested route', 'Status', 'Reason'],
      data.recommendations.map(row => [new Date(row.time).toLocaleString(), fixtureLabel(row), row.route, row.status, row.reason]),
      'No frontier recommendations in this session.',
    ));
    latestRecommendation = data.recommendations[0]?.fixtureId;
    preview.classList.toggle('hidden', !latestRecommendation);
    byId('routing-decisions').replaceChildren(table(
      ['Time', 'Example', 'Route', 'Status', 'Reason'],
      data.decisions.map(row => [new Date(row.time).toLocaleString(), fixtureLabel(row), row.route, row.status, row.reason]),
      'No denied routing decisions in this session.',
    ));
  }

  async function refresh() {
    const number = ++refreshNumber;
    try {
      const data = await api.dashboard();
      if (number === refreshNumber) {
        renderDashboard(data);
        routingStatus.textContent = '';
      }
    } catch {
      if (number === refreshNumber) routingStatus.textContent = 'Routing details could not be refreshed.';
    }
  }

  function resetComposer() {
    if (sovereignUI.busy) return;
    OPERATOR.command.value = '';
    OPERATOR.command.setAttribute('placeholder', 'Message Ridian');
    notesInput.clear();
    draftContent.replaceChildren();
    draftStatus.textContent = '';
    draftTitle.classList.remove('hidden');
  }

  function showRouting() {
    if (!_showWorkspaceView('routing-view')) return;
    byId('routing-title').focus();
    byId('routing-title').closest('.settings-view').querySelector('.settings-scroll').scrollTop = 0;
  }

  function renderDraft(container, draft) {
    const labels = draft.actions
      ? [['Document history', draft.findings], ['Open actions and approvals', draft.actions], ['Missing or unverified', draft.unknowns]]
      : [['Findings', draft.findings], ['Unknowns and pending approvals', draft.unknowns]];
    for (const [label, items] of labels) {
      container.append(element('h3', label));
      if (!items.length) {
        container.append(element('p', 'No supporting excerpt returned.', 'sovereign-muted'));
        continue;
      }
      const list = element('ul');
      for (const item of items) {
        const row = element('li', item.text);
        row.append(element('span', ` [${item.source_ids.join(', ')}]`, 'sovereign-citation'));
        list.append(row);
      }
      container.append(list);
    }
    if (draft.omitted) container.append(element('p', 'Unsupported excerpts were left out.', 'sovereign-muted'));
  }

  function setBusy(value) {
    sovereignUI.busy = value;
    notesInput.setBusy(value);
    OPERATOR.command.readOnly = value;
    byId('rail-new-chat').disabled = value;
    for (const button of exampleButtons.children) button.disabled = value;
    _opUpdateSendEnabled();
  }

  function message(kind, speaker) {
    const node = element('article', '', `sovereign-message sovereign-message-${kind}`);
    node.append(element('strong', speaker, 'sovereign-speaker'));
    return node;
  }

  function scrollToLatest() {
    const scroll = draftView.closest('.operator-scroll');
    scroll.scrollTop = scroll.scrollHeight;
  }

  async function submit() {
    if (sovereignUI.busy || OPERATOR.command.disabled) return;
    const request = notesInput.collect();
    if (request.error) {
      draftStatus.textContent = request.error;
      scrollToLatest();
      return;
    }
    const user = message('user', 'You');
    user.append(element('p', request.question, 'sovereign-message-text'));
    if (request.names.length) {
      const files = request.names.map((name, index) => `N0${index + 1} · ${name}`);
      user.append(element('p', files.join(' · '), 'sovereign-message-files'));
    }
    const assistant = message('assistant', 'Ridian');
    draftTitle.classList.add('hidden');
    draftContent.append(user);
    setBusy(true);
    draftStatus.textContent = 'Thinking…';
    scrollToLatest();
    try {
      const result = await api.runChat(request.question, request.notes);
      if (result.error) {
        assistant.append(element('p', result.error, 'sovereign-message-error'));
      } else {
        if (result.draft) renderDraft(assistant, result.draft);
        else assistant.append(element('p', result.answer, 'sovereign-message-text'));
        OPERATOR.command.value = '';
        notesInput.clear();
      }
    } catch {
      assistant.append(element('p', 'Ridian could not complete the local request.', 'sovereign-message-error'));
    } finally {
      draftContent.append(assistant);
      draftStatus.textContent = '';
      setBusy(false);
      scrollToLatest();
      if (document.activeElement === document.body && !draftView.closest('.operator-main').classList.contains('hidden')) {
        OPERATOR.command.focus();
      }
    }
  }

  async function runExample(fixture) {
    if (sovereignUI.busy) return;
    setBusy(true);
    exampleResult.replaceChildren();
    exampleStatus.textContent = 'Evaluating example…';
    try {
      const result = await api.run(fixture.id, 'Q4');
      if (result.error) {
        exampleStatus.textContent = result.error;
      } else if (result.recommendation) {
        exampleStatus.textContent = 'OpenAI API recommended · unsent';
        exampleResult.append(element('p', result.recommendation.reason));
        const button = element('button', 'Review proposed payload', 'btn btn-ghost btn-compact');
        button.type = 'button';
        button.addEventListener('click', () => {
          latestRecommendation = fixture.id;
          preview.classList.remove('hidden');
          preview.open = true;
          preview.querySelector('summary').focus();
          preview.scrollIntoView({ block: 'nearest' });
        });
        exampleResult.append(button);
      } else {
        exampleStatus.textContent = 'Example evaluated locally.';
        renderDraft(exampleResult, result.draft);
      }
    } catch {
      exampleStatus.textContent = 'Ridian could not evaluate the example.';
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  api.config().then(config => {
    if (!config.isolated || !config.noteLimits) return;
    fixtures = new Map(config.fixtures.map(fixture => [fixture.id, fixture]));
    notesInput = createSovereignNotesInput(config.noteLimits, OPERATOR.command);
    sovereignUI = {
      active: true, busy: false, resetComposer, submit,
      workspaceChanged: id => {
        if (id === 'routing-view') void refresh();
        else preview.open = false;
      },
    };
    document.documentElement.setAttribute('data-sovereign-review', '');
    if (config.review) document.title = 'Ridian Operator — Sovereign review';
    byId('sovereign-review-pill').classList.remove('hidden');
    byId('rail-new-chat-label').textContent = 'New chat';
    routingButton.classList.remove('hidden');
    draftView.classList.remove('hidden');
    OPERATOR.form.closest('.operator-main').classList.add('sovereign-active');
    notesInput.show(true);
    resetComposer();
    _opUpdateSendEnabled();
    for (const fixture of fixtures.values()) {
      const button = element('button', fixture.label, 'btn btn-ghost btn-compact');
      button.type = 'button';
      button.dataset.fixtureId = fixture.id;
      button.addEventListener('click', () => { void runExample(fixture); });
      exampleButtons.append(button);
    }
    routingButton.addEventListener('click', showRouting);
    byId('routing-close').addEventListener('click', () => {
      if (_showWorkspaceView(null)) OPERATOR.command.focus();
    });
    preview.addEventListener('toggle', async () => {
      const version = ++previewVersion;
      const prior = activeIntent;
      activeIntent = null;
      checkIntent.disabled = true;
      intentStatus.textContent = '';
      if (prior) void api.invalidateIntent(prior.id).catch(() => {});
      if (!preview.open || !latestRecommendation) return;
      const payload = byId('routing-preview-payload');
      payload.textContent = '';
      try {
        const result = await api.preview(latestRecommendation);
        if (version !== previewVersion || !preview.open) {
          if (result.intent) await api.invalidateIntent(result.intent.id);
          return;
        }
        payload.textContent = result.error || JSON.stringify({ input: result.input }, null, 2);
        activeIntent = result.intent;
        checkIntent.disabled = !activeIntent;
      } catch {
        payload.textContent = 'Payload preview unavailable.';
      }
    });
    checkIntent.addEventListener('click', async () => {
      const intent = activeIntent;
      if (!intent) return;
      activeIntent = null;
      checkIntent.disabled = true;
      const version = previewVersion;
      try {
        const result = await api.validateIntent(intent.id);
        if (version === previewVersion) intentStatus.textContent = result.error || result.status;
      } catch {
        if (version === previewVersion) intentStatus.textContent = 'Could not validate the one-shot review.';
      }
    });
  }).catch(() => { /* The legacy composer remains available without this bridge. */ });
})();
