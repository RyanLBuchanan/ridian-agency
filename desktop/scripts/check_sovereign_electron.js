// Exercise the real desktop entry point using existing local Ollama and synthetic notes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const { app } = require('electron');

process.env.RIDIAN_SOVEREIGN_REVIEW = '1';
const output = process.env.RIDIAN_SOVEREIGN_SCREENSHOTS;

app.once('browser-window-created', (_, window) => {
  window.webContents.once('did-finish-load', () => {
    check(window).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
  });
});
require('../main');

async function until(check, timeout = 12000) {
  const end = Date.now() + timeout;
  do {
    const result = await check();
    if (result) return result;
    await wait(150);
  } while (Date.now() < end);
  throw new Error('Timed out waiting for the Sovereign UI');
}

async function check(window) {
  window.webContents.setBackgroundThrottling(false);
  const read = expression => window.webContents.executeJavaScript(expression, true);
  const click = id => read(`document.getElementById(${JSON.stringify(id)}).click()`);
  const text = id => read(`document.getElementById(${JSON.stringify(id)}).textContent.trim()`);
  const fill = message => read(`(() => {
    const field = document.getElementById('operator-command');
    field.value = ${JSON.stringify(message)};
    field.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  const answer = count => until(() => read(`(() => {
    const replies = document.querySelectorAll('.sovereign-message-assistant');
    return replies.length === ${count} && replies[replies.length - 1].textContent.trim();
  })()`), 195000);
  async function capture(name) {
    if (!output) return;
    await wait(350);
    await window.webContents.capturePage();
    await wait(150);
    const image = await window.webContents.capturePage();
    assert.equal(image.isEmpty(), false);
    fs.mkdirSync(output, { recursive: true });
    fs.writeFileSync(path.join(output, name), image.toPNG());
  }

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ridian-fictional-notes-'));
  const register = path.join(root, 'fictional-register.txt');
  const minutes = path.join(root, 'fictional-minutes.md');
  const oversized = path.join(root, 'fictional-over-bound.txt');
  const missing = path.join(root, 'fictional-missing.txt');
  const inspector = window.webContents.debugger;
  let probeRequests = 0;
  const probe = http.createServer((_req, res) => { probeRequests++; res.end(); });
  try {
    await until(() => read("Boolean(document.querySelector('.sovereign-active'))"));
    assert.equal(await text('sovereign-review-pill'), 'Local only');
    assert.deepEqual(await read("['sovereign-fixture','sovereign-pasted-note'].map(id => !!document.getElementById(id))"), [false, false]);
    assert.equal(await read("document.getElementById('operator-command').readOnly"), false);
    await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
    const url = JSON.stringify(`http://127.0.0.1:${probe.address().port}/renderer-probe`);
    assert.equal(await read(`fetch(${url}).then(() => 'reached', () => 'blocked')`), 'blocked');
    assert.equal(probeRequests, 0);

    await fill('Write one polite sentence reminding Casey to send the agenda by Friday.');
    await click('operator-run-btn');
    assert.match(await answer(1), /agenda/i);

    fs.writeFileSync(register, '2026-12-08 | TX-024 | Transmittal: DWG-104 Rev B supersedes Rev A and was issued for coordination only.', 'utf8');
    fs.writeFileSync(minutes, '2026-12-09 | MTG-017 | Action: Reconcile the transmittal index by 2026-12-12.\nUnknown: No shipment date has been verified.\n2026-12-10 | AP-031 | Pending approval: Vendor submittal approval is pending.', 'utf8');
    fs.writeFileSync(oversized, 'x'.repeat(1801), 'utf8');
    inspector.attach('1.3');
    const dom = await inspector.sendCommand('DOM.getDocument');
    const field = await inspector.sendCommand('DOM.querySelector', { nodeId: dom.root.nodeId, selector: '#sovereign-notes-files' });
    const choose = files => inspector.sendCommand('DOM.setFileInputFiles', { nodeId: field.nodeId, files });
    await choose([oversized]);
    await until(async () => /exceeds 1800 bytes/.test(await text('sovereign-file-status')));
    await choose([missing]);
    await until(async () => /empty or unavailable|could not be read/.test(await text('sovereign-file-status')));
    await choose([register, minutes]);
    await until(async () => /fictional-register.txt.*fictional-minutes.md/s.test(await text('sovereign-sources')));
    assert.equal(await read("document.querySelectorAll('#sovereign-sources button').length"), 2);
    await fill('Summarize the latest revision, open actions, vendor approval and missing shipment date.');
    await click('operator-run-btn');
    const cited = await answer(2);
    for (const expected of [/TX-024.*Rev B.*\[N01\]/, /MTG-017.*2026-12-12.*\[N02\]/,
      /AP-031.*pending.*\[N02\]/i, /No shipment date has been verified.*\[N02\]/i]) {
      assert.match(cited, expected);
    }
    assert.equal(await read("document.querySelectorAll('.sovereign-message-user').length"), 2);
    await capture('sovereign-single-composer.png');

    await click('rail-routing-btn');
    await until(async () => /Local Q42 completed100%/.test(await text('routing-totals')));
    const receipt = await text('routing-receipts');
    assert.match(receipt, /Ollama.*qwen3:4b.*Q4_K_M.*127\.0\.0\.1:11434/s);
    assert.doesNotMatch(receipt, /TX-024|Casey|fictional-register/);
    await capture('sovereign-single-composer-receipt.png');
    await read("document.getElementById('routing-examples').open = true; document.querySelector('[data-fixture-id=tideglass-approved]').click()");
    await until(async () => /Recommended.*unsent/i.test(await text('routing-recommendations')));
    await read("document.querySelector('#routing-example-result button').click()");
    await until(async () => /TID-05/.test(await text('routing-preview-payload')));
    await click('routing-check-intent');
    await until(async () => /verified and consumed/.test(await text('routing-intent-status')));
    assert.match(await text('routing-totals'), /Local Q42 completed100%/);
    await click('routing-close');
    await click('rail-new-chat');
    assert.equal(await read("document.getElementById('operator-command').value"), '');
    assert.equal(await text('sovereign-draft-content'), '');
    console.log('PASS default plain chat, TXT/MD citations, metadata-only receipts and preview-only recommendation');
  } finally {
    if (inspector.isAttached()) inspector.detach();
    probe.close();
    for (const file of [register, minutes, oversized]) if (fs.existsSync(file)) fs.unlinkSync(file);
    fs.rmdirSync(root);
  }
}
