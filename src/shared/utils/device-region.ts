/** The phone's region, e.g. "NG" from en-NG or "GB" from en-GB; undefined if unknown. */
export const deviceRegion = (() => {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    return new Intl.Locale(locale).maximize().region?.toUpperCase();
  } catch {
    return undefined;
  }
})();
