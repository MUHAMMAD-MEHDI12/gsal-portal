import { useState } from 'react'
import { ExternalLink, Github, KeyRound, Lock, PlayCircle, ShieldCheck } from 'lucide-react'
import logo from '../assets/gsal-logo.png'
import { DATA_OWNER, DATA_REPO, IS_DEMO_BUILD, LAB, PORTAL_NAME } from '../lib/config'
import { useStore } from '../lib/store'
import { Button, Input } from '../components/ui'

export default function Login() {
  const { signIn, signInDemo, loading } = useStore()
  const [token, setToken] = useState('')
  const [remember, setRemember] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [help, setHelp] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      await signIn(token, remember)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  const tokenUrl = `https://github.com/settings/personal-access-tokens/new?name=GSAL%20Portal&description=Access%20to%20GSAL%20lab%20portal&target_name=${DATA_OWNER}&expires_in=none&contents=write&issues=write`

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy-900 lg:block">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="absolute -right-40 -bottom-40 size-[520px] rounded-full border border-white/10" />
        <div className="absolute -right-20 -bottom-20 size-[360px] rounded-full border border-white/10" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-4">
            <img src={logo} className="size-16" alt="" />
            <div>
              <div className="text-2xl font-extrabold">{PORTAL_NAME}</div>
              <div className="text-sm font-medium text-brand-200">
                {LAB.name} ({LAB.short})
              </div>
            </div>
          </div>
          <div>
            <h1 className="text-4xl leading-tight font-bold">
              Everyone's work,
              <br />
              tasks and deadlines
              <br />
              in one place.
            </h1>
            <p className="mt-4 max-w-md text-lg text-slate-300">Post your work updates, see the tasks Sir assigns, and keep track of projects, meetings and datasets.</p>
          </div>
          <div className="text-sm text-slate-400">
            Lab Incharge: <span className="font-semibold text-white">{LAB.incharge}</span> · Est. {LAB.established}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <img src={logo} className="mb-3 size-14" alt="" />
            <div className="text-2xl font-extrabold">{PORTAL_NAME}</div>
            <div className="text-slate-500">
              {LAB.name} ({LAB.short})
            </div>
          </div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
            <Lock className="size-3.5" /> Lab members only
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{IS_DEMO_BUILD ? 'Preview with sample data' : 'Sign in with GitHub'}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {IS_DEMO_BUILD
              ? 'This is a preview build. The deployed portal signs members in with their GitHub account.'
              : "Only GitHub accounts added to the lab's private data repository can enter."}
          </p>

          {!IS_DEMO_BUILD && (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">GitHub access token</label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
                  <Input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste your GitHub token (github_pat_… or ghp_…)" className="pl-9" required />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded" />
                Keep me signed in on this device
              </label>
              {err && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{err}</div>}
              <Button type="submit" busy={busy || loading} icon={<Github className="size-4" />} className="w-full py-2.5">
                Sign in
              </Button>
            </form>
          )}

          {!IS_DEMO_BUILD && (<button onClick={() => setHelp(!help)} className="mt-4 text-sm font-medium text-brand-600 hover:underline">
            {help ? 'Hide' : 'First time? How to get your token'}
          </button>)}
          {help && (
            <ol className="mt-3 list-decimal space-y-2 rounded-xl bg-white p-4 pl-8 text-sm text-slate-600 ring-1 ring-slate-200">
              <li>Make sure the Lab Incharge has added your GitHub account to the lab.</li>
              <li>
                Open{' '}
                <a href={tokenUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
                  GitHub → New fine-grained token <ExternalLink className="size-3" />
                </a>
              </li>
              <li>
                Resource owner: <b>{DATA_OWNER}</b>. Repository access: <i>Only select repositories</i> → <b>{DATA_REPO}</b>.
              </li>
              <li>
                Expiration: <b>No expiration</b>. Permissions → Repository → <b>Contents: Read and write</b> and <b>Issues: Read and write</b> (for task notifications). Generate and paste it here.
              </li>
              <li>
                If the Generate button does nothing, use a classic token instead:{' '}
                <a href="https://github.com/settings/tokens/new?description=GSAL%20Portal&scopes=repo" target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline">
                  classic token
                </a>{' '}
                with the <b>repo</b> box ticked.
              </li>
            </ol>
          )}

          <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" /> or <div className="h-px flex-1 bg-slate-200" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="secondary" onClick={() => signInDemo()} busy={loading && !busy} icon={<PlayCircle className="size-4" />} className="py-2.5">
              Demo as Sir (admin)
            </Button>
            <Button variant="secondary" onClick={() => signInDemo(true)} busy={loading && !busy} icon={<PlayCircle className="size-4" />} className="py-2.5">
              Demo as a member
            </Button>
          </div>
          <p className="mt-2 text-center text-xs text-slate-500">The demos use sample data and save nothing.</p>
          <p className="mt-6 flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            Your token stays in this browser and is sent only to GitHub. Every change is saved as a commit under your name.
          </p>
        </div>
      </div>
    </div>
  )
}
