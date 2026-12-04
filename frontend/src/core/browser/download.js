// Local browser delivery only. The caller owns file contents and access checks.
// No upload, network request, persistence or logging of the supplied data.
export function downloadBlob(blob, filename) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  let dispatched = false;
  try {
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    dispatched = true;
  } finally {
    link.remove();
    if (dispatched) {
      // Let the browser consume the object URL before revoking it.
      // This is a bounded best-effort delay, not download confirmation.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else {
      URL.revokeObjectURL(url);
    }
  }
}
