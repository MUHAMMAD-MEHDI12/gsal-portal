import { DATA_BRANCH, DATA_OWNER, DATA_REPO } from './config'

/**
 * Storage layer. All lab data lives as JSON + files in a PRIVATE GitHub repo.
 * Every save is a git commit authored by the signed-in member, so the repo
 * history doubles as a full audit trail of who changed what and when.
 */
export interface Backend {
  /** `branch` lets frequently-changing data (lab presence) live outside the main history */
  readJSON<T>(path: string, fallback: T, branch?: string): Promise<T>
  /** Read latest -> apply mutation -> write. Retries on concurrent-edit conflicts. */
  updateJSON<T>(path: string, fallback: T, mutate: (current: T) => T, message: string, branch?: string): Promise<T>
  uploadFile(path: string, file: File, message: string): Promise<void>
  downloadFile(path: string): Promise<Blob>
  deleteFile(path: string, message: string): Promise<void>
  /** GitHub notifications: an issue assigned to / mentioning members. Returns the issue number. */
  /** Cheap "has anything changed?" check: the latest commit on the data branch. */
  latestVersion(): Promise<string>
  createIssue(i: IssueInput): Promise<number>
  updateIssue(n: number, i: Partial<IssueInput> & { state?: 'open' | 'closed' }): Promise<void>
}

export interface IssueInput {
  title: string
  body: string
  assignees: string[]
  labels: string[]
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// ---------- base64 helpers (UTF-8 safe) ----------
function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  return bytesToBase64(bytes)
}
function bytesToBase64(bytes: Uint8Array): string {
  let bin = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(bin)
}
function base64ToUtf8(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''))
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

const encodePath = (p: string) => p.split('/').map(encodeURIComponent).join('/')

// ---------- GitHub ----------
export class GitHubBackend implements Backend {
  private token: string
  private base = `https://api.github.com/repos/${DATA_OWNER}/${DATA_REPO}`

  constructor(token: string) {
    this.token = token
  }

  private async gh(url: string, init: RequestInit = {}, accept = 'application/vnd.github+json') {
    const res = await fetch(url, {
      ...init,
      headers: {
        Accept: accept,
        Authorization: `Bearer ${this.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
      cache: 'no-store',
    })
    if (!res.ok) {
      let msg = res.statusText
      try {
        msg = (await res.json()).message || msg
      } catch {
        /* ignore */
      }
      throw new ApiError(res.status, msg)
    }
    return res
  }

  /** Returns { text, sha } or null when the file doesn't exist yet. */
  private etag = ''
  private lastSha = ''
  async latestVersion(): Promise<string> {
    const res = await fetch(`${this.base}/commits/${encodeURIComponent(DATA_BRANCH)}`, {
      headers: {
        Accept: 'application/vnd.github.sha',
        Authorization: `Bearer ${this.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(this.etag ? { 'If-None-Match': this.etag } : {}),
      },
      cache: 'no-store',
    })
    if (res.status === 304) return this.lastSha
    if (!res.ok) throw new ApiError(res.status, res.statusText)
    this.etag = res.headers.get('ETag') ?? ''
    this.lastSha = (await res.text()).trim()
    return this.lastSha
  }

  private async getText(path: string, branch = DATA_BRANCH): Promise<{ text: string; sha: string } | null> {
    try {
      const res = await this.gh(`${this.base}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`)
      const meta = await res.json()
      if (meta.content && meta.encoding === 'base64') return { text: base64ToUtf8(meta.content), sha: meta.sha }
      // >1 MB: content is omitted, fetch raw
      const raw = await this.gh(
        `${this.base}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`,
        {},
        'application/vnd.github.raw+json',
      )
      return { text: await raw.text(), sha: meta.sha }
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  }

  private async put(path: string, contentB64: string, message: string, sha?: string, branch = DATA_BRANCH) {
    await this.gh(`${this.base}/contents/${encodePath(path)}`, {
      method: 'PUT',
      body: JSON.stringify({ message, content: contentB64, branch, ...(sha ? { sha } : {}) }),
    })
  }

  /** Create `branch` from the main branch if it doesn't exist yet */
  private async ensureBranch(branch: string) {
    const main = await (await this.gh(`${this.base}/git/ref/heads/${encodeURIComponent(DATA_BRANCH)}`)).json()
    try {
      await this.gh(`${this.base}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: main.object.sha }) })
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 422)) throw e // 422 = already exists
    }
  }

  async readJSON<T>(path: string, fallback: T, branch?: string): Promise<T> {
    const f = await this.getText(path, branch)
    return f ? (JSON.parse(f.text) as T) : fallback
  }

  async updateJSON<T>(path: string, fallback: T, mutate: (c: T) => T, message: string, branch?: string): Promise<T> {
    let made = false
    for (let attempt = 0; attempt < 3; attempt++) {
      const f = await this.getText(path, branch)
      const current = f ? (JSON.parse(f.text) as T) : fallback
      const next = mutate(structuredClone(current))
      try {
        await this.put(path, utf8ToBase64(JSON.stringify(next, null, 2) + '\n'), message, f?.sha, branch)
        return next
      } catch (e) {
        if (branch && branch !== DATA_BRANCH && !made && e instanceof ApiError && (e.status === 404 || e.status === 422) && /branch/i.test(e.message)) {
          await this.ensureBranch(branch)
          made = true
          attempt--
          continue
        }
        // 409/422 = someone saved in between; re-read and re-apply
        if (e instanceof ApiError && (e.status === 409 || e.status === 422) && attempt < 2) continue
        throw e
      }
    }
    throw new Error('Could not save after several attempts. Please retry.')
  }

  async uploadFile(path: string, file: File, message: string) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    let sha: string | undefined
    try {
      const res = await this.gh(`${this.base}/contents/${encodePath(path)}?ref=${DATA_BRANCH}`)
      sha = (await res.json()).sha
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) throw e
    }
    await this.put(path, bytesToBase64(bytes), message, sha)
  }

  async downloadFile(path: string): Promise<Blob> {
    const res = await this.gh(
      `${this.base}/contents/${encodePath(path)}?ref=${DATA_BRANCH}`,
      {},
      'application/vnd.github.raw+json',
    )
    return res.blob()
  }

  async createIssue(i: IssueInput) {
    const res = await this.gh(`${this.base}/issues`, { method: 'POST', body: JSON.stringify(i) })
    return (await res.json()).number as number
  }

  async updateIssue(n: number, i: Partial<IssueInput> & { state?: 'open' | 'closed' }) {
    await this.gh(`${this.base}/issues/${n}`, { method: 'PATCH', body: JSON.stringify(i) })
  }

  async deleteFile(path: string, message: string) {
    const res = await this.gh(`${this.base}/contents/${encodePath(path)}?ref=${DATA_BRANCH}`)
    const { sha } = await res.json()
    await this.gh(`${this.base}/contents/${encodePath(path)}`, {
      method: 'DELETE',
      body: JSON.stringify({ message, sha, branch: DATA_BRANCH }),
    })
  }
}

/** Verifies the token and checks the person can write to the private data repo. */
export async function verifyGitHubToken(token: string) {
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  const u = await fetch('https://api.github.com/user', { headers })
  if (!u.ok) throw new Error('This token was rejected by GitHub. Check that you copied it fully and it has not expired.')
  const user = await u.json()
  const r = await fetch(`https://api.github.com/repos/${DATA_OWNER}/${DATA_REPO}`, { headers })
  if (r.status === 404)
    throw new Error(
      `Access denied. Your GitHub account (${user.login}) is not a member of the lab's private data repository. Ask the Lab Incharge to add you.`,
    )
  if (!r.ok) throw new Error('Could not reach the lab data repository.')
  const repo = await r.json()
  const perms = repo.permissions || {}
  if (!perms.push)
    throw new Error(
      'Your token can read but not write. Recreate it with "Contents: Read and write" permission for the lab data repo.',
    )
  return { login: user.login as string, avatarUrl: user.avatar_url as string, isRepoAdmin: !!perms.admin }
}

// ---------- Demo (in-memory) ----------
export class DemoBackend implements Backend {
  private store = new Map<string, string>()
  private files = new Map<string, Blob>()

  constructor(seed: Record<string, unknown>) {
    for (const [k, v] of Object.entries(seed)) this.store.set(k, JSON.stringify(v))
  }
  private delay() {
    return new Promise((r) => setTimeout(r, 150))
  }
  async readJSON<T>(path: string, fallback: T): Promise<T> {
    await this.delay()
    const t = this.store.get(path)
    return t ? (JSON.parse(t) as T) : fallback
  }
  private version = 0
  async latestVersion() {
    return String(this.version)
  }
  async updateJSON<T>(path: string, fallback: T, mutate: (c: T) => T): Promise<T> {
    const cur = await this.readJSON(path, fallback)
    const next = mutate(structuredClone(cur))
    this.store.set(path, JSON.stringify(next))
    this.version++
    return next
  }
  async uploadFile(path: string, file: File) {
    await this.delay()
    this.files.set(path, file)
  }
  async downloadFile(path: string) {
    return this.files.get(path) ?? new Blob(['Demo mode: this sample file has no real content.'], { type: 'text/plain' })
  }
  async deleteFile(path: string) {
    this.files.delete(path)
  }
  private issueNo = 100
  async createIssue() {
    return ++this.issueNo
  }
  async updateIssue() {}
}
