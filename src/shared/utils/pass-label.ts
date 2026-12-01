/** "Media" → "Media pass"; a name that already says pass ("Media Pass") isn't doubled. */
export const passLabel = (name: string, count = 1) => {
  const base = name.trim().replace(/\s*\bpass(es)?$/i, "");
  const word = count === 1 ? "pass" : "passes";
  return base ? `${base} ${word}` : word.charAt(0).toUpperCase() + word.slice(1);
};
