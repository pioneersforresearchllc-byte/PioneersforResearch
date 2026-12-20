/**
 * CSV helpers for every export on the site.
 *
 * A cell that starts with = + - @ (or a tab / carriage return) is run as a
 * formula when the file is opened in Excel or Google Sheets, so a name such
 * as `=HYPERLINK(...)` typed by a user could act inside the admin's
 * spreadsheet. Such cells get a leading apostrophe so they open as plain text.
 * Plain numbers and phone numbers (e.g. +966 5x xxx xxxx, -12.5) are left
 * untouched: they cannot carry a formula.
 */
const FORMULA_START = /^[=+\-@\t\r]/
const PLAIN_NUMBER = /^[+-]?[\d\s().,/-]+%?$/

export function neutralizeFormula(value: string): string {
  return FORMULA_START.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value
}

/** One quoted CSV cell, safe to open in a spreadsheet. */
export function csvCell(value: unknown): string {
  const s = neutralizeFormula(value == null ? '' : String(value))
  return `"${s.replace(/"/g, '""')}"`
}
