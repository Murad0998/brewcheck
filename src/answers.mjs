// Confirmed expiry dates and free-form comments have separate lifetimes.
export function manualAnswer(answer, ok) {
  if (answer.recheck || (answer.expiresOn && answer.ok !== ok)) {
    return { ...answer, ok: undefined, expiresOn: undefined, recheck: true };
  }
  return { ...answer, ok };
}

export function replacePhoto(answer, file) {
  const next = { ...answer, file, photoVersion: (answer.photoVersion || 0) + 1 };
  if (answer.expiresOn || answer.recheck) {
    next.ok = undefined;
    next.expiresOn = undefined;
    next.recheck = false;
  }
  return next;
}
