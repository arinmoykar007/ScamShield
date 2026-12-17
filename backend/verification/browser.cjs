// Run from backend after building both backend and frontend --mode live.
// Local disposable database only. No dotenv loading, external delivery or provider configuration.
const fs = require('node:fs'),
  cp = require('node:child_process'),
  path = require('node:path'),
  os = require('node:os');
const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');
const { createApp } = require('../dist/backend/src/app');
const { connect, User, Session, Scan } = require('../dist/backend/src/database');
const { provision } = require('../dist/backend/src/auth/admin');
const { newSecret, seal, hash, authenticator } = require('../dist/backend/src/auth/security');
const { random } = require('../dist/backend/src/core');
require('../dist/backend/src/config').log.level = 'silent';
const root = path.resolve(__dirname, '../../frontend'),
  out = path.join(root, 'test-results/b23');
fs.mkdirSync(out, { recursive: true });
const origin = 'http://127.0.0.1:4313',
  key = random(),
  letters = [],
  password = random(),
  email = random().slice(0, 10) + '@example.invalid';
const mode = process.argv[2] || 'member';
const delay = (n) => new Promise((resolve) => setTimeout(resolve, n));
let mongo,
  api,
  web,
  chrome,
  sessionId,
  seq = 0,
  buf = '',
  step = 'start',
  last = '',
  profile;
const pending = new Map();
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    pending.set(++seq, (r) => (r.error ? reject(Error('browser command')) : resolve(r.result)));
    chrome.stdio[3].write(JSON.stringify({ id: seq, method, params, sessionId }) + '\0');
  });
}
async function run(fn, ...args) {
  const v = await send('Runtime.evaluate', {
    expression: '(' + fn + ')(...' + JSON.stringify(args) + ')',
    awaitPromise: true,
    returnByValue: true,
  });
  if (v.exceptionDetails) throw Error('browser evaluation');
  return v.result.value;
}
async function wait(fn, arg, ms = 8500) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await run(fn, arg).catch(() => false)) return;
    await delay(80);
  }
  throw Error('timeout');
}
async function has(label, ms) {
  step = 'wait ' + label;
  await wait((s) => document.body.innerText.toLowerCase().includes(s.toLowerCase()), label, ms);
}
async function field(name, value) {
  step = 'field ' + name;
  await wait((n) => !!document.getElementsByName(n)[0], name);
  await run(
    (n, v) => {
      const x = document.getElementsByName(n)[0];
      if (x.type === 'checkbox') {
        if (x.checked !== v) x.click();
      } else {
        x.value = v;
        x.dispatchEvent(new Event('input', { bubbles: true }));
        x.dispatchEvent(new Event('change', { bubbles: true }));
      }
    },
    name,
    value,
  );
}
async function click(label, index = 0) {
  step = 'click ' + label;
  await wait(
    ([s, i]) => {
      const b = [...document.querySelectorAll('main button,main a,body>div>button')].filter(
        (b) => b.innerText.trim().toLowerCase() === s.toLowerCase() && !b.disabled,
      )[i];
      if (b) b.click();
      return !!b;
    },
    [label, index],
  );
  await delay(140);
}
async function submit(label, values = {}) {
  for (const [n, v] of Object.entries(values)) await field(n, v);
  await click(label);
}
async function route(url) {
  step = 'route ' + url;
  await run((u) => {
    history.pushState({}, '', u);
    dispatchEvent(new PopStateEvent('popstate'));
  }, url);
  await delay(200);
}
async function go(url) {
  step = 'navigate ' + url;
  await send('Page.navigate', { url: origin + url });
  await delay(350);
}
async function size(width) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height: width === 390 ? 844 : 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await delay(200);
}
const widths = [320, 390, 768, 1024, 1440];
async function layouts(label) {
  for (const width of widths) {
    await size(width);
    const detail = await run(() => {
      const content = document.querySelector('.sl-area');
      const bar = document.querySelector('.sn-top');
      const controls = ['.sn-language [role=combobox]', '.sn-bell button', '.sn-account'];
      return {
        overflow: Math.max(
          document.documentElement.scrollWidth - innerWidth,
          content.scrollWidth - content.clientWidth,
        ),
        tools: controls.every((s) => {
          const box = document.querySelector(s)?.getBoundingClientRect();
          return box?.width > 0 && box.left >= 0 && box.right <= innerWidth + 1;
        }),
        compact: !!document.querySelector('.workspace-compact'),
        bar: Math.round(bar.getBoundingClientRect().height),
      };
    });
    if (detail.overflow > 1 || !detail.tools || detail.compact !== width <= 800 || detail.bar > 100)
      console.log('Layout dimensions', width, detail);
    check(
      detail.overflow <= 1 && detail.tools && detail.compact === width <= 800 && detail.bar <= 100,
      label + ' at ' + width,
    );
  }
}
async function escapeKey() {
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  });
  await delay(100);
}
async function compactNavigation() {
  for (const width of [320, 768, 390]) {
    await size(width);
    await run(() => {
      const button = document.querySelector('[aria-controls=workspace-navigation]');
      button.focus();
      button.click();
    });
    await wait(() => document.querySelector('dialog[open]')?.contains(document.activeElement));
    check(
      await run(() => {
        const n = document.querySelector('dialog[open] nav');
        return (
          n.scrollHeight <= n.clientHeight + 1 && n.getBoundingClientRect().right <= innerWidth
        );
      }),
      'single drawer scroll ' + width,
    );
    await escapeKey();
    await wait(
      () =>
        !document.querySelector('dialog[open]') &&
        document.activeElement.getAttribute('aria-controls') === 'workspace-navigation',
    );
    for (const selector of ['.sn-language [role=combobox]', '.sn-bell button', '.sn-account']) {
      await run((s) => {
        const x = document.querySelector(s);
        x.focus();
        x.click();
      }, selector);
      await wait(
        (s) => document.querySelector(s)?.getAttribute('aria-expanded') === 'true',
        selector,
      );
      await escapeKey();
      await wait(
        (s) => document.querySelector(s)?.getAttribute('aria-expanded') === 'false',
        selector,
      );
    }
  }
  await run(() => {
    document.querySelector('[aria-controls=workspace-navigation]').click();
    document.querySelectorAll('dialog .sn-side-item')[1].click();
  });
  await wait(
    () =>
      location.pathname === '/scan' &&
      !document.querySelector('dialog[open]') &&
      document.querySelectorAll('.scan-option').length === 4,
  );
  console.log('PASS drawer navigation, keyboard dismissal, language, alerts and account');
}
async function shot(name) {
  if (process.argv.includes('--no-shots')) return;

  await run(() => document.fonts.ready.then(() => true));
  await delay(300);
  fs.writeFileSync(
    path.join(out, name + '.png'),
    Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'),
  );
}
function check(value, name) {
  if (!value) {
    step = name;
    throw Error('assert');
  }
  console.log('PASS', name);
}
async function signIn(address = email) {
  await go('/login');
  await submit('Log in', { email: address, password });
}
async function signOut() {
  await route('/settings/security');
  await has('Active sessions');
  await click('Log out');
  await has('Signed out');
}
async function member() {
  await go('/signup');
  await has('Development only');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', windowsVirtualKeyCode: 9 });
  check(await run(() => document.activeElement !== document.body), 'keyboard focus');
  await click('Create account');
  check(await run(() => !!document.activeElement.matches(':invalid')), 'required validation');
  await run(() => document.querySelector('input[type=checkbox]').click());
  await submit('Create account', { name: 'Mira Sen', email, password });
  await has('Verification code');
  check(letters.length === 1, 'registration and restricted delivery');
  await submit('Verify email', { code: letters[0].token, password });
  await has('Stay signed in');
  await submit('Log in', { email, password: random() });
  await has('Check your credentials');
  await submit('Log in', { email, password });
  await has('No activity yet');
  await go('/dashboard');
  await has('No activity yet');
  check(
    await run(() => !document.cookie.includes('ss=') && !localStorage.length),
    'HttpOnly session restored and local storage empty',
  );
  check(
    await run(async () => (await fetch('/api/v1/admin/users')).status === 403),
    'server rejected member admin access',
  );
  await route('/settings');
  await submit('Save preferences', { retention: '30 days' });
  await delay(450);
  check(
    await run(() => document.querySelector('[name=retention]')?.value === '30 days'),
    'retention',
  );
  for (const kind of ['Message', 'Email', 'URL', 'Screenshot']) {
    await route('/scan');
    await wait((k) => {
      const el = [...document.querySelectorAll('.scan-option')].find((x) =>
        x.innerText.includes(k),
      );
      el?.click();
      return !!el;
    }, kind);
    await has('Review content');
    if (kind === 'Screenshot') {
      const upload = async (good) =>
        run(async (good) => {
          const canvas = document.createElement('canvas');
          canvas.width = 900;
          canvas.height = 200;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, 900, 200);
          ctx.fillStyle = 'black';
          ctx.font = '48px Arial';
          ctx.fillText('Urgent payment today', 32, 100);
          const dt = new DataTransfer();
          dt.items.add(
            new File(
              [good ? await new Promise((r) => canvas.toBlob(r)) : new Uint8Array(50)],
              'fixture.png',
              { type: 'image/png' },
            ),
          );
          document.querySelector('[type=file]').files = dt.files;
        }, good);
      await run(() =>
        document.querySelectorAll('input[required][type=checkbox]').forEach((x) => x.click()),
      );
      await upload(false);
      await click('Extract text');
      await wait(() => !!document.querySelector('[role=alert]'));
      await upload(true);
      await click('Extract text');
      await has('OCR confidence', 30000);
      check(
        await run(() => document.querySelector('textarea').value.toLowerCase().includes('urgent')),
        'rejected malformed image and extracted real text',
      );
    } else
      await field(
        'text',
        kind === 'URL'
          ? 'https://bank.example/urgent/password'
          : 'Urgent payment today. Send OTP. <b id="unsafe">test</b>',
      );
    if (kind === 'Email') {
      await field('sender', 'sender@example.invalid');
      await field('subject', 'Account alert');
      await field('language', 'hi');
    }
    if (kind === 'Message') await field('ai', true);
    if (kind === 'URL') await field('language', 'bn');
    await click('Analyze');
    await has('Safety plan');
    check(
      await run(() => !!document.querySelector('mark') && !document.querySelector('#unsafe')),
      'escaped highlights ' + kind,
    );
    await has('Submit feedback');
    if (kind === 'Message') {
      await has('unavailable');
      await layouts('analysis');
      check(
        await run(
          () =>
            document.querySelector('[role=meter]')?.getAttribute('aria-valuenow') === '94' &&
            document.querySelectorAll('.scan-original .ss-highlight').length === 3,
        ),
        'authoritative score and three evidence spans',
      );
      await shot('analysis-1440');
      await run(() => document.querySelector('main input[type=checkbox]').click());
      await wait(() => document.querySelector('main input[type=checkbox]').checked);
      await click('Submit feedback');
      await has('Saved');
    }
    if (kind === 'URL') {
      await has('reputation unknown');
      await wait(() => /[অ-হ]/.test(document.body.innerText));
    }
    if (kind === 'Email') await wait(() => /[अ-ह]/.test(document.body.innerText));
  }
  await go('/history');
  await has('Bookmark');
  await click('Bookmark');
  await has('Remove bookmark');
  await run(() =>
    [...document.querySelectorAll('.scan-line input')].slice(0, 2).forEach((x) => x.click()),
  );
  await click('Compare');
  await wait(() => !!document.querySelector('.scan-pair .scan-panel'));
  console.log('PASS refreshed history and comparison');
  // Observe the generated document without opening a native dialog or creating a file.
  await run(() => {
    const append = document.body.append.bind(document.body);
    document.body.append = (...nodes) => {
      append(...nodes);
      const frame = nodes[0];
      if (frame instanceof HTMLIFrameElement)
        frame.contentWindow.print = () => {
          const body = frame.contentWindow.document.body;
          document.body.dataset.printSafe = String(
            body.textContent.includes('ScamShield') &&
              !body.textContent.includes('unsafe') &&
              body.childElementCount === 0,
          );
        };
    };
  });
  await click('Print / Save as PDF');
  await wait(() => document.body.dataset.printSafe === 'true');
  await run(() => {
    delete document.body.append;
  });
  console.log('PASS history print projection');
  await click('View');
  await has('Safety plan');
  await click('Report a scam');
  await has('Include retained');
  await run(() => document.querySelector('input[type=checkbox][required]').click());
  await submit('Submit report', {
    title: 'Synthetic request',
    description: 'A synthetic payment request for testing.',
    attach: true,
    publish: true,
  });
  await has('pending');
  await route('/community');
  await has('Community insights');
  await route('/learning');
  await wait(() => {
    const l = document.querySelector('.scan-pair button');
    l?.click();
    return !!l;
  });
  await click('Bookmark');
  await has('Remove bookmark');
  await click('Complete lesson');
  await has('Completed');
  await route('/learning');
  await has('1 completed');
  await click('Start quiz');
  await has('Submit answers');
  await run(() =>
    document.querySelectorAll('input[type=radio][value="0"]').forEach((b) => b.click()),
  );
  await click('Submit answers');
  await wait(() => /\d+%/.test(document.querySelector('main').innerText));
  console.log('PASS reports community lessons quiz');
  await route('/profile');
  await submit('Save profile', { name: 'Mira Patel' });
  await has('Saved');
  await route('/notifications');
  await has('High-risk result');
  await click('Mark all as read');
  await has('Mark as unread');
  await go('/dashboard');
  await has('Mira Patel');
  await has('Recent scans');
  await layouts('dashboard');
  check(
    await run(() => document.querySelectorAll('main table tbody tr').length === 4),
    'dashboard recent summaries',
  );
  await shot('dashboard-1440');
  await click('View');
  await has('Retained summary only');
  await route('/dashboard');
  await has('Recent scans');
  await compactNavigation();
  await layouts('scanner');
  await size(390);
  await shot('scanner-390');
  await size(1440);
  await route('/settings');
  for (const lang of ['hi', 'bn', 'en']) {
    await field('siteLanguage', lang);
    await run(() => document.querySelector('[name=siteLanguage]').form.requestSubmit());
    await wait((l) => document.documentElement.lang === l, lang);
    await delay(400);
    if (lang !== 'en')
      check(
        await run((l) => (l === 'hi' ? /[अ-ह]/ : /[অ-হ]/).test(document.body.innerText), lang),
        'rendered ' + lang,
      );
  }
  await signOut();
  console.log('PASS profile notices security logout');
}

async function fixture(name, admin = false) {
  const address = random().slice(0, 12) + '@example.invalid';
  const secret = newSecret();
  const u = await User.create({
    name,
    email: address,
    passwordHash: await hash(password),
    verified: true,
  });
  if (admin) {
    u.totp = seal(secret, key, u.id);
    await u.save();
    await provision(u.id);
  }
  return { address, totp: authenticator(secret, address), owner: u._id };
}
async function admin() {
  const a = await fixture('Reviewer A', true),
    b = await fixture('Reviewer B', true),
    m = await fixture('Demo member');
  const held = await fixture('Sam Roy');
  await User.updateOne({ _id: held.owner }, { suspended: true });
  const invited = await fixture('Dev Sen');
  await User.updateOne({ _id: invited.owner }, { verified: false });
  await fixture('Isha Das');
  const { Ticket, Post, Report } = require('../dist/backend/src/member/records');
  const { Lesson } = require('../dist/backend/src/member/learning');
  const { RuleSet } = require('../dist/backend/src/database');
  await Ticket.create({
    owner: m.owner,
    subject: 'Synthetic question',
    category: 'Other',
    messages: [{ text: 'Test support request', staff: false }],
  });
  await Report.create({
    owner: m.owner,
    title: 'Synthetic report',
    description: 'Private description',
    category: 'Shopping',
    platform: 'SMS',
    consentAt: new Date(),
    publish: true,
    fingerprint: random(),
  });
  let person, used;
  async function login(who) {
    person = who;
    await signIn(person.address);
    await has('Authenticator or recovery');
    used = Math.floor(Date.now() / 30000) - 1;
    if (Date.now() % 30000 > 28000) used++;
    await submit('Verify', { code: person.totp.generate({ timestamp: used * 30000 }) });
    await has('Pending reports');
    console.log('PASS admin MFA');
  }
  async function act(label, values = {}) {
    step = 'admin ' + label;
    await wait(() => !!document.querySelector('input[name=code]'));
    while (used >= Math.floor(Date.now() / 30000) + 1) await delay(600);
    used = Math.max(used + 1, Math.floor(Date.now() / 30000));
    await run(
      (v) => {
        const form = [...document.forms].filter((f) => f.querySelector('[name=code]')).at(-1);
        for (const [name, value] of Object.entries(v)) form.elements.namedItem(name).value = value;
        form.requestSubmit();
      },
      { ...values, password, code: person.totp.generate({ timestamp: used * 30000 }) },
    );
    await delay(700);
    check(!(await run(() => !!document.querySelector('[role=alert]'))), label);
  }
  await login(a);
  await route('/admin/rules');
  await act('rule draft', { pattern: 'synthetic phrase' });
  await has('literal-');
  await route('/admin/reports');
  await click('Review');
  await has('Private description');
  await run(() => document.querySelector('input[required][type=checkbox]').click());
  await act('report moderation');
  check((await Post.countDocuments()) === 1, 'anonymous projection');
  await route('/admin/analytics');
  await has('Active users');
  await route('/admin/audit');
  await has('Security events');
  await route('/admin/health');
  await has('uptimeSeconds');
  await route('/admin/users');
  await has('Demo member');
  await layouts('user management');
  await shot('admin-1440');
  await click('Next');
  await wait(() => document.querySelectorAll('main tbody tr').length === 2);
  await click('Previous');
  await wait(() => document.querySelectorAll('main tbody tr').length === 4);
  await run(() => document.querySelector('.directory-controls [role=combobox]').click());
  await wait(() =>
    [...document.querySelectorAll('[role=option]')].some((e) => e.innerText.includes('Suspended')),
  );
  await run(() =>
    [...document.querySelectorAll('[role=option]')]
      .find((e) => e.innerText.includes('Suspended'))
      .click(),
  );
  await wait(
    () =>
      document.querySelectorAll('main tbody tr').length === 1 &&
      document.querySelector('tbody').innerText.includes('Sam Roy'),
  );
  await click('Reset filters');
  await wait(() => !!document.querySelector('input[type=search]'));
  await run(() => document.querySelector('input[type=search]').focus());
  await send('Input.insertText', { text: 'Demo member' });
  await click('Search');
  await wait(
    () =>
      document.querySelectorAll('main tbody tr').length === 1 &&
      document.querySelector('tbody').innerText.includes('Demo member'),
  );
  console.log('PASS administrator paging, status, reset and search');
  await click('Review');
  await act('suspend member');
  check((await User.findById(m.owner)).suspended, 'member status persisted');
  await route('/admin/profile');
  await has('Active sessions');
  await click('Log out');
  await has('Signed out');
  await login(b);
  for (const action of ['approve', 'publish', 'activate']) {
    await route('/admin/rules');
    await click('Review');
    await wait((a) => document.querySelector('main select:not([name])')?.value === a, action);
    await act(action);
  }
  check(
    (await RuleSet.findOne()).phase === 'published' &&
      !!(await require('../dist/backend/src/admin/governance').Policy.findOne()).active,
    'independent published active rule',
  );
  await route('/admin/learning');
  await has('Choose a lesson');
  await run(() => {
    const el = document.querySelector('main select');
    el.value = '0-0';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await act('lesson update', { title: 'Case study', reading: 'Synthetic lesson reading' });
  check((await Lesson.countDocuments({ title: 'Case study' })) === 1, 'lesson persisted');
  await route('/admin/support');
  await click('Review');
  await act('support reply', { text: 'Synthetic reply' });
  check((await Ticket.findOne()).messages.length === 2, 'support reply persisted');
}
async function failure(uri) {
  const m = await fixture('Private synthetic');
  await signIn(m.address);
  await has('No activity yet');
  const perf = await run(async () => {
    const root = '/api/v1/';
    const token = (await (await fetch(root + 'auth/current')).json()).csrfToken;
    const headers = { 'Content-Type': 'application/json', 'X-CSRF-Token': token };
    const api = async (path, body, method = 'POST') =>
      fetch(root + path, { method, headers, body: JSON.stringify(body) });
    if (!(await api('account/preferences', { history: true, retention: '30 days' }, 'PATCH')).ok)
      throw Error();
    const reads = [],
      scans = [];
    let errors = 0;
    for (let i = 0; i < 8; i++) {
      const start = performance.now();
      const r = await api('scans', {
        language: 'en',
        input: { kind: 'Message', text: 'Synthetic test payment ' + i },
      });
      if (!r.ok) errors++;
      await r.text();
      scans.push(performance.now() - start);
    }
    const ids = [];
    for (let j = 0; j < 4; j++)
      await Promise.all(
        [1, 2, 3, 4].map(async (p) => {
          const t = performance.now();
          const r = await fetch(root + 'history?pageSize=2&page=' + p);
          if (!r.ok) errors++;
          const data = await r.json();
          if (j === 0) ids.push(...data.items.map((x) => x.id));
          reads.push(performance.now() - t);
        }),
      );
    const stats = (arr) => {
      arr.sort((a, b) => a - b);
      return [
        arr.length,
        Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
        Math.round(arr[Math.ceil(arr.length * 0.95) - 1]),
      ];
    };
    return { errors, pagesUnique: new Set(ids).size, scans: stats(scans), reads: stats(reads) };
  });
  console.log('API sample', JSON.stringify(perf));
  check(perf.errors === 0 && perf.pagesUnique === 8, 'pagination and bounded load');
  const q = await Scan.find({ owner: m.owner, expiresAt: { $gt: new Date() } })
    .sort('-createdAt -_id')
    .limit(2)
    .explain('executionStats');
  console.log(
    'query keys/docs/returned',
    q.executionStats.totalKeysExamined,
    q.executionStats.totalDocsExamined,
    q.executionStats.nReturned,
  );
  await send('Network.setBlockedURLs', { urls: ['*/api/v1/history*'] });
  await route('/history');
  await has('Service unavailable');
  await send('Network.setBlockedURLs', { urls: [] });
  await click('Retry');
  await has('Bookmark');
  console.log('PASS API unavailable and retry');
  await mongoose.disconnect();
  await route('/dashboard');
  await has('Service unavailable', 20000);
  await connect(uri);
  await click('Retry');
  await has('Recent scans');
  console.log('PASS database unavailable and retry');
  await Session.updateMany({ owner: m.owner }, { expiresAt: new Date(0) });
  await route('/history');
  await has('Session expired');
  await go('/login');
  await has('Stay signed in');
  await run(async () => {
    for (let i = 0; i < 9; i++)
      await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
  });
  await submit('Log in', { email: m.address, password });
  await has('Too many requests');
  console.log('PASS expiration and rate limit');
}
async function security() {
  const m = await fixture('Private synthetic');
  const second = random();
  await go('/forgot-password');
  await submit('Request reset', { email: m.address });
  await wait(() => !!document.querySelector('[name=proof]'));
  check(letters.length === 1, 'private reset outbox');
  await submit('Reset password', { proof: letters[0].token, password: second });
  await has('Password updated');
  await go('/login');
  await submit('Log in', { email: m.address, password: second });
  await has('No activity yet');
  await route('/settings/security');
  await submit('Change password', { currentPassword: second, newPassword: password });
  await has('Signed out');
  await signIn(m.address);
  await has('No activity yet');
  await route('/settings/support');
  await submit('Open ticket', {
    subject: 'Synthetic help',
    description: 'Synthetic member question',
  });
  await click('Synthetic help');
  await submit('Reply', { text: 'Synthetic reply' });
  await has('Synthetic reply');
  await route('/learning?quiz=sim');
  await has('Submit answers');
  await run(() =>
    document.querySelectorAll('input[type=radio][value="0"]').forEach((b) => b.click()),
  );
  await click('Submit answers');
  await has('Indicators identified');
  await route('/settings/security');
  await submit('Set up authenticator', { password });
  await has('Enable two-factor');
  const secret = await run(() => document.querySelector('main code').innerText);
  await submit('Enable two-factor authentication', {
    code: authenticator(secret, m.address).generate(),
  });
  await has('Save recovery codes');
  const code = await run(() => document.querySelector('main code').innerText);
  await signIn(m.address);
  await has('Authenticator or recovery');
  await submit('Verify', { code });
  await has('No activity yet');
  check(
    await run(() => !localStorage.length),
    'reset, password change, support conversation, simulator, member TOTP enrollment and recovery login',
  );
}
async function main() {
  mongo = await MongoMemoryReplSet.create({ binary: { version: '8.0.12' }, replSet: { count: 1 } });
  const uri = mongo.getUri('scamshield');
  if (!uri.startsWith('mongodb://127.0.0.1:')) throw Error('not local');
  await connect(uri);
  const app = createApp(
    { production: false, key, port: 0, origins: [origin], uri },
    {
      async send(letter) {
        letters.push(letter);
      },
    },
  );
  api = app.listen(0, '127.0.0.1');
  await new Promise((res, rej) => api.once('listening', res).once('error', rej));
  const { preview } = await import('../../frontend/node_modules/vite/dist/node/index.js');
  web = await preview({
    root,
    mode: 'live',
    build: { outDir: 'dist/live' },
    preview: {
      host: '127.0.0.1',
      port: 4313,
      strictPort: true,
      proxy: { '/api/v1': 'http://127.0.0.1:' + api.address().port },
    },
  });
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'scamshield-check-'));
  chrome = cp.spawn(
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    [
      '--headless=new',
      '--no-first-run',
      '--disable-background-networking',
      '--disable-extensions',
      '--remote-debugging-pipe',
      '--user-data-dir=' + profile,
      'about:blank',
    ],
    { windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  chrome.stdio[4].setEncoding('utf8').on('data', (s) => {
    buf += s;
    while (buf.includes('\0')) {
      let k = buf.indexOf('\0'),
        r = JSON.parse(buf.slice(0, k));
      buf = buf.slice(k + 1);
      if (r.id) {
        pending.get(r.id)?.(r);
        pending.delete(r.id);
      } else if (
        r.method === 'Network.responseReceived' &&
        r.params.response.url.includes('/api/v1/')
      ) {
        const u = new URL(r.params.response.url);
        last = u.pathname.split('/').slice(3, 5).join('/') + ' ' + r.params.response.status;
        if (r.params.response.status >= 400) console.log('HTTP', last);
      } else if (r.method === 'Runtime.exceptionThrown') console.log('browser exception');
    }
  });
  const target = await send('Target.createTarget', { url: 'about:blank' });
  sessionId = (await send('Target.attachToTarget', { ...target, flatten: true })).sessionId;
  await send('Network.enable');
  await send('Runtime.enable');
  await size(1440);
  if (mode === 'member') await member();
  else if (mode === 'admin') await admin();
  else if (mode === 'security') await security();
  else if (mode === 'failure') await failure(uri);
  else throw Error('unsupported');
}
main()
  .catch(async (e) => {
    console.error(
      'FAILED',
      step,
      last,
      e.name,
      e.code || '',
      e.stack?.split('\n')[1]?.match(/browser.cjs:\d+/)?.[0] || '',
    );
    if (sessionId)
      console.log(
        await run(() => [
          location.pathname,
          document.querySelector('h1')?.innerText,
          [...document.querySelectorAll('button[type=submit]')].map((b) => b.innerText).slice(0, 8),
          document.querySelector('[role=alert]')?.innerText.slice(0, 80),
        ]).catch(() => null),
      );
    process.exitCode = 1;
  })
  .finally(async () => {
    if (sessionId) await send('Browser.close').catch(() => {});
    await web?.close();
    api?.close();
    await mongoose.disconnect();
    await mongo?.stop();
    if (chrome && chrome.exitCode === null)
      await Promise.race([new Promise((res) => chrome.once('exit', res)), delay(3000)]);
    await delay(750);
    if (
      profile &&
      path.dirname(profile) === os.tmpdir().replace(/[\\/]$/, '') &&
      path.basename(profile).startsWith('scamshield-check-')
    )
      await fs.promises.rm(profile, {
        recursive: true,
        force: true,
        maxRetries: 8,
        retryDelay: 400,
      });
  });
