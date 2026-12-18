/** Google Drive helpers: works with normal share links, no Google Cloud setup needed. */
export function driveFolderId(url?: string) {
  if (!url) return undefined
  return url.match(/\/folders\/([\w-]+)/)?.[1] ?? url.match(/[?&]id=([\w-]+)/)?.[1]
}
export const isDriveLink = (url: string) => /(^|\.)google\.com\/(drive|file|open|spreadsheets|document|presentation)|drive\.google\.com|docs\.google\.com/.test(url)
/** Google's own embeddable folder view (shows files the viewer is allowed to see) */
export const driveEmbedUrl = (id: string) => `https://drive.google.com/embeddedfolderview?id=${id}#list`
