// Commentary ticker: newest event first. The minute lives in its own field —
// logEvent strips any "12' " prefix from the text so it is never doubled.
export function logEvent(w, text) {
  const clean = String(text).replace(/^\s*\d+'\s*[-–—:]\s*/, '').trim();
  w.events.unshift({ minute: w.minute(), text: clean });
  if (w.events.length > 30) w.events.length = 30;
}

export function latestEvent(w) {
  return w.events[0] || null;
}
