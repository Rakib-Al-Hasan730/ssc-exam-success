export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "exam-document.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function readDownload(response: Response): Promise<Blob> {
  if (!response.ok) throw new Error("The file could not be loaded. Refresh the page and try again.");
  const blob = await response.blob();
  if (!blob.size || blob.type.includes("text/html") || blob.type.includes("application/json")) {
    throw new Error("The file link returned an error page. Refresh the page to renew the link.");
  }
  return blob;
}