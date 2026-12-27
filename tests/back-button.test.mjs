import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

/** A small browser history: push, replace, go and popstate, like the real one. */
function fakeWindow() {
  const listeners = {};
  const entries = [{ state: null, url: '/' }];
  let at = 0;
  const win = {
    scrollY: 0,
    location: {
      get search() {
        return entries[at].url.split('?')[1] ?? '';
      },
    },
    sessionStorage: { data: {}, getItem: (k) => win.sessionStorage.data[k] ?? null, setItem: (k, v) => (win.sessionStorage.data[k] = v) },
    addEventListener: (name, fn) => (listeners[name] ??= []).push(fn),
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
    history: {
      scrollRestoration: 'auto',
      get state() {
        return entries[at].state;
      },
      pushState(state, _title, url) {
        entries.splice(at + 1);
        entries.push({ state, url: url || entries[at].url });
        at += 1;
      },
      replaceState(state, _title, url) {
        entries[at] = { state, url: url || entries[at].url };
      },
      go(by) {
        setTimeout(() => {
          at += by;
          if (at < 0) win.leftSite = true;
          else listeners.popstate.forEach((fn) => fn());
        }, 1);
      },
    },
    url: () => entries[at].url,
    count: () => at + 1,
  };
  return win;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 25));
let win, stack, load = 0;

describe('Back button', () => {
  beforeEach(async () => {
    win = globalThis.window = fakeWindow();
    stack = await import(`../src/lib/backStack.ts?fresh=${++load}`);
  });

  it('closes the top screen first and never leaves the site while one is open', async () => {
    const closed = [];
    stack.openScreen(() => closed.push('product'));
    stack.openScreen(() => closed.push('full photo'));
    win.history.go(-1);
    await settle();
    assert.deepEqual(closed, ['full photo']);
    win.history.go(-1);
    await settle();
    assert.deepEqual(closed, ['full photo', 'product']);
    assert.equal(win.leftSite, undefined);
    assert.equal(win.count(), 1);
  });

  it('closing with the X leaves no extra step behind', async () => {
    const off = stack.openScreen(() => assert.fail('must not close twice'));
    off();
    await settle();
    assert.equal(win.count(), 1);
    assert.equal(stack.hasOpenScreen(), false);
  });

  it('back from the order form returns to the product, then to the shop', async () => {
    const closed = [];
    stack.openScreen(() => closed.push('product'));
    stack.replaceUrl('/?product=D-1');
    stack.openScreen(() => closed.push('order'));
    win.history.go(-1);
    await settle();
    assert.deepEqual(closed, ['order']);
    assert.equal(win.url(), '/?product=D-1');
    win.history.go(-1);
    await settle();
    assert.deepEqual(closed, ['order', 'product']);
    assert.equal(win.url(), '/');
  });

  it('opening checkout from the bag returns to the shop, from a product returns to the product', async () => {
    const closeBag = stack.openScreen(() => {});
    stack.pushPage('/checkout');
    closeBag();
    await settle();
    win.history.go(-1);
    await settle();
    assert.equal(win.url(), '/');

    stack.openScreen(() => {});
    stack.replaceUrl('/?product=D-1');
    stack.pushPage('/checkout');
    win.history.go(-1);
    await settle();
    assert.equal(win.url(), '/?product=D-1');
  });

  it('brings back the filters and scroll position of the previous page', async () => {
    let filters = { category: 'Kadali' };
    const restored = [];
    stack.rememberView(() => filters, (view) => restored.push(view));
    win.scrollY = 1200;
    stack.pushPage('/shipping-policy');
    assert.equal(stack.savedView(), null);
    filters = {};
    win.scrollY = 300;
    win.history.go(-1);
    await settle();
    assert.deepEqual(restored, [{ category: 'Kadali', scrollY: 1200 }]);
  });

  it('a jump inside the shop adds one step only, however often it is used', async () => {
    stack.startJump();
    stack.startJump();
    stack.startJump();
    assert.equal(win.count(), 2);
    win.history.go(-1);
    await settle();
    assert.equal(win.count(), 1);
  });

  it('never holds the visitor: nothing is added on arrival, also not for a shared product link', async () => {
    assert.equal(win.count(), 1);
    stack.arriveOnScreen();
    const off = stack.openScreen(() => {});
    await settle();
    assert.equal(win.count(), 1);
    // Closing it with the X shows the shop and does not leave the site
    off();
    await settle();
    assert.equal(win.leftSite, undefined);
    assert.equal(stack.hasOpenScreen(), false);
    win.history.go(-1);
    await settle();
    assert.equal(win.leftSite, true);
  });

  it('opens WhatsApp only after the order form is tidied away', async () => {
    const closeForm = stack.openScreen(() => {});
    closeForm();
    stack.leaveTo('https://wa.me/test');
    assert.equal(win.location.href, undefined);
    await settle();
    assert.equal(win.count(), 1);
    assert.equal(win.location.href, 'https://wa.me/test');
  });
});
