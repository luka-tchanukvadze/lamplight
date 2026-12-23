import { beforeEach, expect, it } from 'vitest';
import { LAMP_SCRIPT, restoreLamp, setLamp } from './lamp';

const html = document.documentElement;

// What the browser does with the script in <head> on every page load
const loadPage = () => {
  delete html.dataset.lamp;
  delete html.dataset.lampNew;
  new Function(LAMP_SCRIPT)();
};

beforeEach(() => localStorage.clear());

it('starts off, and points at the cord until it was used once', () => {
  loadPage();
  expect(html.dataset).toMatchObject({ lamp: 'off', lampNew: '' });

  setLamp(true);
  expect(html.dataset.lampNew).toBeUndefined();
});

it.each(['on', 'off'] as const)('is still %s after a reload', (state) => {
  setLamp(state === 'on');
  loadPage();

  expect(html.dataset.lamp).toBe(state);
  expect(html.dataset.lampNew).toBeUndefined();
});

it('comes back when React has rebuilt the page without it', () => {
  setLamp(true);
  delete html.dataset.lamp;

  restoreLamp();

  expect(html.dataset.lamp).toBe('on');
});
