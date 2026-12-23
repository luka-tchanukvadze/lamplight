// Whether the lamp is on, which is the theme. The answer lives in one place,
// the data-lamp attribute on <html>, because the CSS reads it from there

const STORAGE_KEY = 'mini-checkout.lamp';

// Runs in <head> before the first paint. React would set the theme too late, and
// the page would flash dark first. It is a string because it is sent as it is
// data-lamp-new marks a visitor who never used the switch. The cord then gives
// one small tug, to show that it can be pulled
export const LAMP_SCRIPT = `try{const d=document.documentElement.dataset,s=localStorage.getItem('${STORAGE_KEY}');d.lamp=s==='on'?'on':'off';if(!s)d.lampNew=''}catch{}`;

// When a page breaks while it starts, React builds the document again without
// running the script, and the attribute is gone
export function restoreLamp(): void {
  if (document.documentElement.dataset.lamp) return;

  try {
    document.documentElement.dataset.lamp =
      localStorage.getItem(STORAGE_KEY) === 'on' ? 'on' : 'off';
  } catch {
    // Blocked storage has no choice to restore
  }
}

export function isLampOn(): boolean {
  return document.documentElement.dataset.lamp === 'on';
}

export function setLamp(on: boolean): void {
  const value = on ? 'on' : 'off';
  document.documentElement.dataset.lamp = value;
  delete document.documentElement.dataset.lampNew;

  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Blocked storage only means the choice is forgotten on the next visit
  }
}

export function subscribeToLamp(listener: () => void): () => void {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ['data-lamp'] });

  return () => observer.disconnect();
}
