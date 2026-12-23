const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// The one place cents become dollars, and only to be shown. Every calculation
// happens on the server, in whole cents
export function formatMoney(cents: number): string {
  return money.format(cents / 100);
}

const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}
