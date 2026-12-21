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
  out = path.join(
    root,
    process.argv.includes('--restoration')
      ? 'test-results/b25-restoration'
      : process.argv[2] === 'b25'
        ? 'test-results/b25'
        : process.argv[2] === 'auth'
          ? 'test-results/b24'
          : 'test-results/b23',
  );
fs.mkdirSync(out, { recursive: true });
const origin = 'http://127.0.0.1:4313',
  key = random(),
  letters = [],
  password = random(),
  email = random().slice(0, 10) + '@example.invalid';
const mode = process.argv[2] || 'member';
const releaseCheck = mode === 'release';
const originSecret = random();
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
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(x), 'value').set.call(x, v);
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
const widths = releaseCheck ? [390, 1440] : mode === 'b28' ? [1024, 1280, 1366, 1440, 1600, 1920] : [320, 390, 768, 1024, 1440];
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
async function authLayout(page) {
  await run(() => document.fonts.ready.then(() => true));
  for (const width of [320, 390, 768, 1024, 1440]) {
    await size(width);
    check(
      await run(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          !!document.querySelector('form button[type=submit]'),
      ),
      page + ' fits ' + width,
    );
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: Math.max(1000, await run(() => document.documentElement.scrollHeight)),
    deviceScaleFactor: 1,
    mobile: false,
  });
  await delay(250);
  await shot(page + '-1440');
  await size(1440);
  await run(() =>
    document.querySelector('input[name=password]').parentElement.querySelector('button').click(),
  );
  await wait(() => document.querySelector('input[name=password]').type === 'text');
  await run(() =>
    document.querySelector('input[name=password]').parentElement.querySelector('button').click(),
  );
  await wait(() => document.querySelector('input[name=password]').type === 'password');
}
async function signup() {
  await go('/signup');
  await has('Confirm password');
  if (mode === 'auth') await authLayout('registration');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', windowsVirtualKeyCode: 9 });
  check(await run(() => document.activeElement !== document.body), 'keyboard focus');
  await click('Create account');
  await wait(() => !!document.querySelector('[role=alert]'));
  await submit('Create account', {
    name: 'Mira Sen',
    email,
    password,
    confirm: random(),
    terms: true,
  });
  await has('Passwords must match');
  await submit('Create account', { confirm: password });
  await has('No activity yet');
  check(
    letters.length === 0 &&
      (await run(
        async () =>
          location.pathname === '/dashboard' &&
          (await (await fetch('/api/v1/auth/current')).json()).verified === false,
      )),
    'immediate unverified member access without mail',
  );
}
async function authentication() {
  await signup();
  await go('/dashboard');
  await has('No activity yet');
  await signOut();
  await go('/login');
  await has('Stay signed in');
  await authLayout('login');
  await click('Forgot password?');
  await has('No email has been sent');
  check(await run(() => !document.querySelector('form')), 'email recovery unavailable');
  await go('/login');
  await submit('Log in', { email, password: random() });
  await has('Check your email and password');
  await submit('Log in', { email, password, remember: true });
  await has('No activity yet');
  check(
    await run(
      async () => (await (await fetch('/api/v1/auth/current')).json()).duration === 3600000,
    ),
    'returning member and remembered session',
  );
  await signOut();
  const m = await fixture('Verified member');
  await signIn(m.address);
  await has('No activity yet');
  await signOut();
  console.log('PASS verified member login and logout');
  for (const lang of ['hi', 'bn']) {
    await go('/');
    await wait(() => !!document.querySelector('footer [role=combobox]'));
    await run(() =>
      document
        .querySelector('footer [role=combobox]')
        .scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await run(() => document.querySelector('footer [role=combobox]').click());
    await wait(() => document.querySelectorAll('[role=option]').length === 3);
    await run((i) => document.querySelectorAll('[role=option]')[i].click(), lang === 'hi' ? 1 : 2);
    await wait((l) => document.documentElement.lang === l, lang);
    await size(390);
    for (const path of ['/signup', '/login', '/forgot-password']) {
      await route(path);
      await wait(
        (l) =>
          document.documentElement.lang === l &&
          (l === 'hi' ? /[अ-ह]/ : /[অ-হ]/).test(document.querySelector('#auth-main').innerText),
        lang,
      );
      check(
        await run(() => document.documentElement.scrollWidth <= innerWidth + 1),
        lang + ' ' + path + ' at 390',
      );
    }
    await size(1440);
  }
}
async function practice(sim, right, capture = false) {
  const { questions, scenarios } = require('../dist/frontend/src/pages/learning/content');
  const choices = sim
    ? scenarios.map((row) => ['Likely genuine', 'Suspicious', 'Not sure'].indexOf(row[3]))
    : questions.map((q) => q[2]);
  await route(sim ? '/learning/simulator' : '/learning/quiz/0');
  await has('Previous best');
  const label = sim ? 'simulator' : 'quiz';
  if (capture) {
    await layouts(label + ' intro');
    await shot('after-' + label + '-intro');
  }
  await click(sim ? 'Start practice' : 'Start quiz');
  for (let i = 0; i < choices.length; i++) {
    const answer = i < right ? choices[i] : (choices[i] + 1) % (sim ? 3 : 4);
    await wait((n) => !!document.querySelector('input[name="answer-' + n + '"]'), i);
    if (i === 0 && capture) {
      check(
        await run(() =>
          [...document.querySelectorAll('main button')].some(
            (b) => b.disabled && /Next question|Submit decision/.test(b.innerText),
          ),
        ),
        'answer required',
      );
      await run(() => document.querySelector('.member-option input').focus());
      await send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: ' ',
        code: 'Space',
        windowsVirtualKeyCode: 32,
      });
      await send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: ' ',
        code: 'Space',
        windowsVirtualKeyCode: 32,
      });
      await wait(() => document.querySelector('.member-option input').checked);
      check(
        await run(
          () => getComputedStyle(document.activeElement.closest('label')).outlineStyle !== 'none',
        ),
        'visible choice focus',
      );
    }
    await run(
      (n) =>
        document.querySelectorAll('.member-option input[type=radio]')[n].closest('label').click(),
      answer,
    );
    if (sim)
      await run(
        (signs) =>
          signs.forEach((n) =>
            document
              .querySelectorAll('.member-option input[type=checkbox]')
              [n].closest('label')
              .click(),
          ),
        scenarios[i][5],
      );
    if (capture && i === 0) {
      if (!sim) await click('Flag for review');
      await layouts(label);
      check(
        await run(() => {
          const el = document.querySelector('.member-option input:checked').closest('label');
          const style = getComputedStyle(el);
          function light(rgb) {
            const [r, g, b] = rgb
              .match(/\d+/g)
              .map((x) => Number(x) / 255)
              .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          }
          return (
            (light(style.backgroundColor) + 0.05) / (light(style.color) + 0.05) >= 4.5 &&
            [...document.querySelectorAll('.member-option input')].every((i) =>
              i.labels[0]?.innerText.trim(),
            )
          );
        }),
        'selected choice contrast and labels',
      );
      await shot('after-' + label);
      await click(sim ? 'Submit decision' : 'Next question');
      await wait(() => !!document.querySelector('[name=answer-1]'));
      check(
        await run(() => !document.querySelector('.practice-options input:checked')),
        'independent questions and indicators',
      );
      await click('Previous');
      await wait(
        (n) => document.querySelector('[name=answer-0]:checked')?.value === String(n),
        answer,
      );
      if (sim)
        check(
          await run(
            () =>
              document.querySelectorAll('.member-option input[type=checkbox]:checked').length === 2,
          ),
          'retained indicators',
        );
      else await has('Remove flag');
    }
    const retry = mode === 'updates' && right === 0 && i === choices.length - 1;
    if (retry)
      await send('Network.setBlockedURLs', {
        urls: ['*/api/v1/learning/' + (sim ? 'simulation' : 'quiz')],
      });
    await click(
      sim ? 'Submit decision' : i === choices.length - 1 ? 'Submit quiz' : 'Next question',
    );
    if (retry) {
      await has('Answers retained');
      check(
        await run(() => !!document.querySelector('.member-option input:checked')),
        label + ' retains selection after transport failure',
      );
      await shot('after-' + label + '-retry');
      await send('Network.setBlockedURLs', { urls: [] });
      await click('Retry submission');
    }
  }
  await has(sim ? 'Simulation results' : 'Quiz results');
  const percent = Math.round((100 * right) / choices.length);
  check(
    await run(
      (n) => document.querySelector('.practice-results strong')?.textContent === n + '%',
      percent,
    ),
    label + ' ' + percent + '%',
  );
  if (sim)
    check(
      await run(
        () => document.querySelectorAll('.practice-results strong')[2]?.textContent === '7',
      ),
      'seven independently identified signs',
    );
  if (capture) {
    await layouts(label + ' results');
    await shot('after-' + label + '-results');
    await click(sim ? 'Practice again' : 'Retake quiz');
    await wait(
      () =>
        !!document.querySelector('.member-option input') &&
        !document.querySelector('.member-option input:checked'),
    );
    await click(sim ? 'Exit practice' : 'Exit quiz');
    await click('Resume attempt');
  }
}
async function audit() {
  if (mode !== 'updates')
    for (const page of [
      '',
      'features',
      'how-it-works',
      'scam-awareness',
      'about',
      'contact',
      'faq',
      'privacy',
      'login',
      'forgot-password',
      'session-expired',
    ]) {
      await go('/' + page);
      await wait(() => !!document.querySelector('h1'));
      for (const width of widths) {
        await size(width);
        check(
          await run(() => document.documentElement.scrollWidth <= innerWidth + 1),
          (page || 'home') + ' ' + width,
        );
      }
      await shot('after-' + (page || 'home'));
    }
  await signup();
  for (const page of [
    'dashboard',
    'scan',
    'history',
    'notifications',
    'community',
    'report',
    'profile',
    'settings',
    'community/feed',
    'community/mine',
    'community/trends',
    'community/guidelines',
    'settings/two',
    'settings/sessions',
    'settings/account',
    'settings/edit',
    'settings/language',
    'settings/privacy',
    'settings/scans',
    'settings/notifications',
    'settings/appearance',
    'settings/help',
    'settings/support',
    'settings/security',
    'learning/recent',
    'results',
  ]) {
    if (mode === 'updates' && !/^(community|report|settings)/.test(page)) continue;
    await route('/' + page);
    await wait(() => !!document.querySelector('main h1'));
    if (mode === 'updates')
      check(await run(() => !document.querySelector('main [role=alert]')), page + ' loaded');
    if (page === 'community/trends') {
      await click('Last 30 days');
      await has('Most reported categories');
      check(
        await run(() => !!document.querySelector('main button[aria-pressed=true]')),
        'community time filter',
      );
    }
    await layouts(page);
    await shot('after-' + page.replace('/', '-'));
  }
}
async function evidence() {
  const { Post } = require('../dist/backend/src/member/records');
  await Post.insertMany(
    ['Shopping', 'Shopping', 'Investment'].map((category) => ({
      source: random(),
      category,
      platform: 'SMS',
    })),
  );
  await signup();
  await route('/community/trends');
  await wait(() => document.querySelectorAll('.member-volume').length === 2);
  check(
    await run(
      () =>
        [...document.querySelectorAll('.member-volume')].map((e) => e.value).join(',') === '2,1',
    ),
    'ranked server counts',
  );
  await layouts('populated trends');
  await shot('after-populated-trends');
  await route('/community/feed');
  await has('User-submitted concern');
  await layouts('populated feed');
  await shot('after-populated-feed');
  await route('/learning/quiz/0');
  await click('Start quiz');
  await click('10');
  await wait(() => !!document.querySelector('[name=answer-9]'));
  await run(() => document.querySelector('[name=answer-9]').closest('label').click());
  await click('Submit quiz');
  await has('Choose an answer for each question');
  check(
    await run(() => !!document.querySelector('[name=answer-0]')),
    'incomplete attempt returns to first unanswered question',
  );
  await shot('after-quiz-validation');
  await route('/learning/lesson/0-0');
  await click('Mark complete & continue');
  await has('Previous lesson');
  await practice(false, 10);
  await practice(true, 5);
  await go('/learning/progress');
  await wait(() => !!document.querySelector('.learning-awards'));
  check(
    await run(() => document.querySelectorAll('.learning-awards [data-kind=good]').length === 4),
    'four persisted awards after lesson and perfect attempts',
  );
  await run(() =>
    document
      .querySelector('.learning-awards')
      .scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await shot('after-achievements');
}
async function restoration() {
  await signup();
  for (const [path, label, name] of [
    ['/learning', 'Start learning', 'learning'],
    ['/learning/topics', 'Explore topic', 'topics'],
    ['/learning/module/0', 'Take module quiz', 'module'],
    ['/learning/lesson/0-0', 'Bookmark lesson', 'lesson'],
  ]) {
    await route(path);
    await has(label);
    await layouts(name);
    await shot('after-' + name);
  }
  await click('Bookmark lesson');
  await has('Remove bookmark');
  await click('Mark complete & continue');
  await has('Previous lesson');
  await route('/learning/topics');
  await click('Advanced filters');
  await layouts('learning filters');
  await shot('after-filters');
  await route('/learning/saved');
  await has('Remove bookmark');
  await layouts('saved resources');
  await shot('after-saved');
  await practice(false, 4, true);
  await practice(true, 2, true);
  await go('/learning/progress');
  await has('Achievements');
  await wait(() => document.querySelector('main').innerText.includes('40%'));
  await layouts('learning progress');
  await shot('after-progress');
  await signOut();
  await signIn();
  await wait(() => location.pathname === '/dashboard');
  await route('/learning');
  await has('Continue learning');
  await wait(() => document.querySelector('main').innerText.includes('40%'));
  await shot('after-returning');
  await route('/learning/saved');
  await has('Remove bookmark');
  console.log('PASS persisted lessons, score and bookmark after sign in');
  await route('/settings');
  for (const lang of ['hi', 'bn']) {
    await field('siteLanguage', lang);
    await run(() => document.querySelector('[name=siteLanguage]').form.requestSubmit());
    await wait((l) => document.documentElement.lang === l, lang);
    await route('/learning/quiz/0');
    await wait(() => !!document.querySelector('.practice-intro'));
    await run(() => document.querySelector('.practice-intro + div button').click());
    await wait(() => !!document.querySelector('.member-option'));
    await layouts('quiz ' + lang);
    await size(390);
    await shot('after-quiz-' + lang);
    await size(1440);
    await route('/settings');
  }
}
async function contextual() {
  await signup();
  await route('/settings');
  await wait(() => !!document.querySelector('[name=siteLanguage]'));
  await layouts('preferences');
  const focus = async (name) =>
    run((n) => {
      const el = document.querySelector('select[name=' + n + ']');
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      el.focus();
      return [...el.options].map((o) => o.text).join(',');
    }, name);
  check((await focus('siteLanguage')) === 'English,Hindi,Bengali', 'website names');
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: 'ArrowDown',
    windowsVirtualKeyCode: 40,
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: 'ArrowDown',
    windowsVirtualKeyCode: 40,
  });
  await wait(() => document.activeElement.value === 'hi');
  await shot('website-language');
  check(
    (await focus('language')) === 'Use language preference,English,Hindi,Bengali',
    'analysis names',
  );
  await field('language', 'Bengali');
  await shot('analysis-language');
  await size(390);
  await focus('siteLanguage');
  await shot('preferences-mobile');
  await click('Save preferences');
  await wait(() => document.documentElement.lang === 'hi');
  await go('/settings');
  const saved = () =>
    wait(
      () =>
        document.documentElement.lang === 'hi' &&
        document.querySelector('[name=siteLanguage]')?.value === 'hi' &&
        document.querySelector('[name=language]')?.value === 'Bengali',
    );
  await saved();
  await size(1024);
  await focus('siteLanguage');
  await shot('preferences-hi-1024');
  await route('/settings/security');
  await click('लॉग आउट करें');
  await has('Signed out');
  await signIn();
  await wait(() => location.pathname === '/dashboard');
  await route('/settings');
  await saved();
  console.log('PASS refresh and login preferences');
  await field('siteLanguage', 'en');
  await run(() => document.querySelector('[name=siteLanguage]').form.requestSubmit());
  await wait(() => document.documentElement.lang === 'en');
  await size(1440);
  for (const [kind, name, subject, text, language, score] of [
    [
      'Email',
      'internship',
      'Summer internship',
      'Register today for the 8-week internship. Interviews tomorrow in Hall A. Monthly stipend included. https://forms.example/register',
      'en',
      0,
    ],
    [
      'Email',
      'phishing',
      'Account alert',
      'Your account will be suspended. Send your password immediately.',
      'en',
      93,
    ],
    ['URL', 'url', '', 'https://bank-login.example/verify', 'en', 68],
    [
      'Message',
      'verification-threat',
      '',
      'Final warning: verify your account at https://bank-login.example/verify',
      'en',
      77,
    ],
    ['Message', 'bengali', '', 'এখনই পিন পাঠান।', 'bn', 93],
  ]) {
    await route('/scan');
    await wait((k) => {
      const el = [...document.querySelectorAll('.scan-option')].find((x) =>
        x.innerText.includes(k),
      );
      el?.click();
      return !!el;
    }, kind);
    await has('Review content');
    if (kind === 'Email') {
      await field('sender', 'office@team.example');
      await field('subject', subject);
    }
    await field('text', text);
    check(
      (await focus('language')) === 'English,Hindi,Bengali' &&
        (await run(() => document.activeElement.value === 'bn')),
      'scanner preference',
    );
    if (language !== 'bn') await field('language', language);
    if (name === 'internship') await shot('scanner-language');
    await click('Analyze');
    await has('Safety plan');
    check(
      await run(
        ([n, l]) =>
          document.querySelector('[role=meter]')?.getAttribute('aria-valuenow') === String(n) &&
          !!document.querySelector('main p[lang=' + l + ']'),
        [score, language],
      ),
      name + ' score and language',
    );
    await run(() =>
      document
        .querySelector('[role=meter]')
        .closest('.scan-panel')
        .scrollIntoView({ block: 'start', behavior: 'instant' }),
    );
    if (name === 'verification-threat') {
      await has('The host looks deceptive');
      check(
        await run(() =>
          ['+9', '+68'].every((value) =>
            [...document.querySelectorAll('main strong')].some((el) => el.textContent === value),
          ),
        ),
        'displayed pressure and link contributions',
      );
    }
    await shot(name);
  }
}
async function member() {
  await signup();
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
    if (process.argv.includes('--restoration')) {
      await layouts(kind);
      await shot('after-editor-' + kind);
    }
    if (kind === 'Screenshot') {
      if (mode === 'b28') {
        await has('4 MiB');
        await layouts('screenshot upload');
        for (const width of [1280, 1440]) {
          await size(width);
          await shot('b28-upload-' + width);
        }
        await run(() => document.querySelector('[type=file]').focus());
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', windowsVirtualKeyCode: 9 });
        await wait(() => document.activeElement.name === 'language');
      }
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
          if (good !== 'blank') ctx.fillText('Urgent send OTP', 32, 100);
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
      await run(() => document.querySelector('[type=file]').form.querySelector('[type=checkbox]').click());
      if (mode === 'b28') {
        await field('text', 'Manual draft');
        await upload('blank');
        await click('Extract text');
        const disabled = process.argv.includes('--ocr-off');
        await has(disabled ? 'Automatic text extraction is turned off' : 'No text extracted', 30000);
        check(
          await run(() => document.querySelector('textarea').value === 'Manual draft'),
          'OCR fallback preserves manual text',
        );
        if (disabled) return;
      }
      await upload(false);
      await click('Extract text');
      for (let i = 0; i < 40 && last !== 'scans/ocr 415'; i++) await delay(100);
      check(last === 'scans/ocr 415', 'invalid upload rejected');
      await upload(true);
      await click('Extract text');
      await has('OCR confidence', 30000);
      check(
        await run(() => document.querySelector('textarea').value.toLowerCase().includes('urgent')),
        'rejected malformed image and extracted real text',
      );
      if (mode === 'b28') {
        await field('text', 'এখনই OTP भेजें');
        await shot('b28-edited');
      }
    } else
      await field(
        'text',
        kind === 'URL'
          ? 'https://bank.example/urgent/password'
          : 'Urgent send OTP and pay now. <b id="unsafe">test</b>',
      );
    if (kind === 'Email') {
      await field('sender', 'sender@example.invalid');
      await field('subject', 'Account alert');
      await field('language', 'hi');
    }
    if (kind === 'Screenshot')
      await run(() => document.querySelector('textarea').form.querySelector('[type=checkbox]').click());
    if (kind === 'URL') await field('language', 'bn');
    await click('Analyze');
    await has('Safety plan');
    if (process.argv.includes('--restoration')) {
      await layouts(kind + ' results');
      await shot('after-result-' + kind);
    }
    check(
      await run(() => !!document.querySelector('mark') && !document.querySelector('#unsafe')),
      'escaped highlights ' + kind,
    );
    await has('Submit feedback');
    if (kind === 'Message') {
      await has('detection rules only');
      await layouts('analysis');
      check(
        await run(
          () =>
            document.querySelector('[role=meter]')?.getAttribute('aria-valuenow') === '100' &&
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
  if (mode === 'b28') {
    await has('এখনই OTP भेजें');
    return;
  }
  await go('/history');
  await has('Bookmark');
  await click('Bookmark');
  await has('Remove bookmark');
  if (process.argv.includes('--restoration')) {
    await layouts('saved history');
    await shot('after-saved-history');
  }
  await run(() =>
    [...document.querySelectorAll('main table input[type=checkbox]')]
      .slice(0, 2)
      .forEach((x) => x.click()),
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
  await route('/learning/lesson/0-0');
  await click('Bookmark lesson');
  await has('Remove bookmark');
  await click('Mark complete & continue');
  await has('Previous lesson');
  await practice(false, 10);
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
  if (process.argv.includes('--restoration')) {
    for (const page of [
      '',
      'reports',
      'analysis',
      'rules',
      'feedback',
      'learning',
      'support',
      'analytics',
      'health',
      'audit',
      'roles',
      'settings',
      'profile',
    ]) {
      await route('/admin' + (page ? '/' + page : ''));
      if (page === 'learning') await has('Manage content');
      await layouts('admin ' + page);
      await shot('after-admin-' + (page || 'overview'));
    }
  }
  if (mode === 'admin-layout') {
    await route('/admin/learning');
    await click('Manage content');
    await has('Replacement reading');
    await layouts('admin lesson editor');
    await shot('after-admin-editor');
    return;
  }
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
  await has('Uptime');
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
  // Recovery acknowledges before account lookup and delivery.
  for (let i = 0; i < 100 && !letters.length; i++) await delay(50);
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
  await practice(true, 5);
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
  if (mode === 'batch2') {
    // No external traffic: only emulate the fixed reputation endpoint.
    const request = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      if (!String(url).startsWith('https://safebrowsing.googleapis.com/'))
        return request(url, init);
      const hash = require('node:crypto')
        .createHash('sha256')
        .update('example.org/')
        .digest('base64');
      return Response.json({
        cacheDuration: '120s',
        fullHashes: [{ fullHash: hash, fullHashDetails: [{ threatType: 'SOCIAL_ENGINEERING' }] }],
      });
    };
  }
  const app = createApp(
    {
      production: releaseCheck,
      ...(releaseCheck ? { originSecret } : {}),
      ...(mode === 'batch2' ? { safeBrowsing: { apiKey: 'synthetic fixture', daily: 2 } } : {}),
      ocrEnabled: !process.argv.includes('--ocr-off'),
      key,
      port: 0,
      origins: [origin],
      uri,
      ...(mode === 'security'
        ? { resend: { apiKey: random(), from: 'test@example.invalid' } }
        : {}),
    },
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
      proxy: { '/api/v1': {
        target: 'http://127.0.0.1:' + api.address().port,
        ...(releaseCheck ? { headers: { 'x-origin-secret': originSecret, 'x-forwarded-for': '127.0.0.1' } } : {}),
      } },
    },
  });
  for (const base of [origin, 'http://127.0.0.1:' + api.address().port])
    for (const endpoint of ['health', 'ready'])
      check(
        (await fetch(base + '/api/v1/' + endpoint)).ok,
        endpoint + ' ' + (base === origin ? 'proxy' : 'direct'),
      );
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
  if (mode === 'batch2') {
    const checkViews = async (name) => {
      for (const width of [1440, 1280, 390]) {
        await size(width);
        check(
          await run(
            () =>
              document.documentElement.scrollWidth <= innerWidth + 1 &&
              document.querySelector('main').scrollWidth <=
                document.querySelector('main').clientWidth + 1,
          ),
          name + ' ' + width,
        );
        if (width !== 1280) await shot('batch2-' + name + '-' + width);
      }
      await size(1440);
    };
    const languages = async () => {
      for (const index of [1, 2, 0]) {
        await run(() => document.querySelector('.sn-language [role=combobox]').click());
        await wait(() => document.querySelectorAll('[role=option]').length === 3);
        await run((i) => document.querySelectorAll('[role=option]')[i].click(), index);
        await delay(350);
        console.log('Language', await run(() => document.documentElement.lang));
        await checkViews(
          'locale-' + index + '-' + (await run(() => location.pathname.split('/').at(-1))),
        );
      }
    };
    const member = await fixture('Scanner tester');
    await signIn(member.address);
    await has('No activity yet');
    for (const kind of ['URL', 'Screenshot']) {
      await route('/scan');
      await wait((k) => {
        const button = [...document.querySelectorAll('.scan-option')].find((x) =>
          x.innerText.includes(k),
        );
        button?.click();
        return !!button;
      }, kind);
      await has('Review content');
      if (kind === 'Screenshot') {
        await checkViews('screenshot');
        await run(() => document.querySelector('[type=file]').focus());
        await send('Input.dispatchKeyEvent', {
          type: 'keyDown',
          key: 'Tab',
          windowsVirtualKeyCode: 9,
        });
        await wait(() => document.activeElement.name === 'language');
        break;
      }
      await languages();
      await field('text', 'https://example.org/path?value=fiction');
      check(
        await run(() => {
          const c = document.querySelector('[name=reputation]');
          c.focus();
          return document.activeElement === c && !c.checked;
        }),
        'Consent defaults off',
      );
      for (const type of ['keyDown', 'keyUp'])
        await send('Input.dispatchKeyEvent', {
          type,
          key: ' ',
          code: 'Space',
          windowsVirtualKeyCode: 32,
        });
      await wait(() => document.querySelector('[name=reputation]').checked);
      await click('Analyze');
      await has('Advisory provided by Google');
      check(
        await run(
          () => document.querySelector('[role=meter]')?.getAttribute('aria-valuenow') === '80',
        ),
        'listed domain score floor',
      );
      await checkViews('url-result');
    }
    await signOut();
    const reviewer = await fixture('Health reviewer', true);
    await signIn(reviewer.address);
    await has('Authenticator or recovery');
    await submit('Verify', { code: reviewer.totp.generate() });
    await has('Pending reports');
    await route('/admin/health');
    await has('Uptime');
    await has('unconfigured');
    await has('operational');
    await languages();
  }
  else if (mode === 'evidence') await evidence();
  else if (mode === 'updates') {
    await audit();
    await practice(false, 0);
    await practice(true, 0);
    await practice(false, 4);
    await practice(true, 2);
  } else if (releaseCheck) {
    await member();
    const reviewer = await fixture('Health reviewer', true);
    await signIn(reviewer.address);
    await has('Authenticator or recovery');
    await submit('Verify', { code: reviewer.totp.generate() });
    await has('Pending reports');
    await route('/admin/health');
    await has('Uptime');
    await has('unconfigured');
    await layouts('release health');
    console.log('PASS authenticated production-mode health');
  } else if (mode === 'audit') await audit();
  else if (mode === 'restoration') await restoration();
  else if (mode === 'b25') await contextual();
  else if (mode === 'auth') await authentication();
  else if (mode === 'member' || mode === 'b28') await member();
  else if (mode === 'admin' || mode === 'admin-layout') await admin();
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
          navigator.onLine,
          performance
            .getEntriesByType('resource')
            .filter((r) => r.name.endsWith('/learning/quiz'))
            .map((r) => r.responseStatus),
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
