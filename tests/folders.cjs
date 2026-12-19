// Use only a fresh browser context and fictional records. No user profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const act = name => '[data-act="' + name + '"]';
const submit = 'dialog button[type="submit"]';
const source = path.resolve(__dirname, '..');
const legacyName = 'framelog-local-v2';

async function open(context, folder, language) {
  const page = await context.newPage();
  const file = path.join(folder, 'index.html');
  await page.goto(pathToFileURL(file).href + '?lang=' + language);
  await page.locator('.shotRow').first().waitFor();
  return page;
}

async function rename(page, name) {
  await page.locator(act('projectEdit')).click();
  await page.locator('dialog input[name="title"]').fill(name);
  await page.locator(submit).click();
  await page.waitForFunction(title =>
    document.querySelector('h1').textContent === title &&
    document.querySelector('#saved').textContent.includes('Saved locally'), name);
}

async function check(browser, folder) {
  const ctx = await browser.newContext({offline:true, viewport:{width:390, height:850}});
  ctx.setDefaultTimeout(8000);
  const errors = [];
  ctx.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  const a = await open(ctx, source, 'en');
  await rename(a, 'Sample folder A');
  const same = await open(ctx, source, 'zh');
  assert.equal(await same.locator('h1').innerText(), 'Sample folder A');
  await rename(a, 'Sample folder A revised');
  await same.locator('#notice [data-act="reload"]').waitFor();
  const b = await open(ctx, folder, 'en');
  assert.equal(await b.locator('h1').innerText(), 'A River Day');
  await b.locator(act('earlier')).click();
  await b.locator(submit).click();
  await b.getByText(/No earlier saves found/).waitFor();
  await b.locator('dialog [data-act="close"]').click();
  const expected = await b.evaluate(async name => {
    const open = indexedDB.open(name, 1);
    const current = Frame.demo('en');
    current.title = 'From an earlier folder';
    return new Promise((resolve, reject) => {
      open.onupgradeneeded = () => {
        open.result.createObjectStore('records', {keyPath:'slot'});
        open.result.createObjectStore('prefs');
      };
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction('records','readwrite');
        tx.objectStore('records').put({slot:'synthetic',current});
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => {
          open.result.close();
          resolve(current);
        };
      };
    });
  }, legacyName);
  await b.reload();
  await b.locator('.shotRow').first().waitFor();
  assert.equal(await b.locator('h1').innerText(), 'A River Day');
  await b.locator(act('earlier')).click();
  assert.equal(await b.getByText(expected.title).count(), 0);
  await b.locator(submit).click();
  await b.getByText(expected.title).waitFor();
  const pending = b.waitForEvent('download');
  await b.locator(act('earlierBackup')).click();
  const file = await pending;
  assert.deepEqual(JSON.parse(fs.readFileSync(await file.path(), 'utf8')), expected);
  await b.locator('dialog [data-act="close"]').click();
  assert.equal(await b.locator('h1').innerText(), 'A River Day');
  assert.equal(await a.locator('h1').innerText(), 'Sample folder A revised');
  assert.deepEqual(errors, []);
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.PW_CHROMIUM || undefined});
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'framelog-folder-'));
  try {
    fs.copyFileSync(path.join(source,'index.html'), path.join(folder,'index.html'));
    fs.cpSync(path.join(source,'src'), path.join(folder,'src'), {recursive:true});
    await check(browser, folder);
    console.log('PASS folder separation, tab conflict, explicit review and private backup');
  } finally {
    await browser.close();
    fs.rmSync(folder, {recursive:true, force:true});
  }
}

main().catch(error => { console.error(error); process.exitCode=1; });
