// Dimensure — sample pack + developer page view tracker.  (v4: adds the developer email pages, pack "developers".
// On the Dimensure Test project since 2 Dec 2026; the live project still runs v3 until approved. Changes from v3 are marked "dev:".)
// Called by the relays at app.dimensure.co.uk/samples/<pack>/track.php and dimensure.co.uk/dev-track.php (never from the browser directly).
// Records each visit and tells the directors when someone opens it.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } })
const PACKS = new Set(['28295d432b2cd9597d4d', 'developers'])            // dev: developer email pages
const REPORTS = new Set(['demo-01', 'demo-02', 'demo-03', 'demo-04', 'demo-05'])
// dev: items the developer pages can report (service page, example report, 3D model, contact click)
const DEV_ITEM = /^(svc-developers[a-z-]*|demo-0[1-5]|model-[a-z-]{1,40}|rep-[a-z0-9-]{1,40})$/
const PAGE_NAME: Record<string, string> = {
  'svc-developers': 'All services', 'svc-developers-design-audit': 'Design Audit', 'svc-developers-plot-road-scans': 'Plot & road scans',
  'svc-developers-condition-survey': 'Condition Survey', 'svc-developers-qc-plot-records': 'QC Plot Records', 'svc-developers-she-site': 'SHE Site' }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } })
// deno-lint-ignore no-explicit-any
type Any = Record<string, any>

function device(ua: string) {
  const d = /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'Android phone' : 'Android tablet')
    : /Windows/.test(ua) ? 'Windows PC' : /Macintosh/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux PC' : 'Unknown device'
  const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /CriOS|Chrome\//.test(ua) ? 'Chrome'
    : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : /LinkedIn/.test(ua) ? 'LinkedIn app' : 'Browser'
  return { d: /LinkedInApp/.test(ua) ? d + ' (LinkedIn app)' : d, b }
}
const bot = (ua: string) => /bot|crawl|spider|preview|slurp|facebookexternalhit|WhatsApp|TelegramBot|Slackbot|Discordbot|SkypeUriPreview|Outlook-|ms-office|curl|python|headless|Mimecast|Proofpoint|Barracuda/i.test(ua)

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'no' }, 405)
  let b: Any
  try { b = await req.json() } catch { return json({ error: 'bad' }, 400) }
  const ua = String(b.ua ?? '').slice(0, 400)
  const pack = String(b.pack ?? ''), visit = String(b.visit ?? '')
  let kind = String(b.kind ?? '')
  const dev = pack === 'developers'
  const KINDS = ['open', 'beat', 'model', 'report', 'page', 'download', 'leave', ...(dev ? ['view', 'contact'] : [])]
  if (!PACKS.has(pack) || !UUID.test(visit) || !KINDS.includes(kind)) return json({ error: 'bad' }, 400)
  if (bot(ua)) return json({ ok: true, ignored: 'bot' })
  const item = String(b.item ?? '')
  const okItem = (i: string) => dev ? DEV_ITEM.test(i) : REPORTS.has(i)
  const code = String(b.r ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 24) || null
  const secs = Math.max(0, Math.min(Number(b.secs) || 0, 6 * 3600))

  const { data: cur } = await admin.from('sample_visits').select('*').eq('id', visit).maybeSingle()
  let v: Any = cur
  if (!v && dev && kind === 'view') kind = 'open'                 // dev: a page change whose first open was lost still starts the visit
  if (!v) {
    if (kind !== 'open') return json({ ok: true })            // only an open starts a visit
    let link: Any | null = null
    if (code) { const { data } = await admin.from('sample_links').select('id, sent_to, company, archived_at').eq('code', code).eq('pack', pack).maybeSingle(); link = data }
    const { d, b: br } = device(ua)
    // someone signed in to the portal on this browser: a Dimensure team member looking at it is not a prospect
    let teamViewer = dev && Number(b.t) === 1                  // dev: the tracker's "Preview" button adds &t=1
    const uid = String(b.uid ?? '')
    if (/^[0-9a-f-]{36}$/.test(uid)) { const { data: p } = await admin.from('profiles').select('side').eq('id', uid).maybeSingle(); teamViewer = teamViewer || p?.side === 'team' }
    const first = dev && okItem(item) ? { [item]: { opened: 1, max_page: 0, pages: null } } : {}
    const row = { id: visit, pack, link_id: link?.id ?? null, code, team_viewer: teamViewer, device: d, browser: br, referrer: String(b.ref ?? '').slice(0, 300) || null, reports: first }
    const { data, error } = await admin.from('sample_visits').insert(row).select('*').single()
    if (error) return json({ ok: true })                      // duplicate open (double beacon)
    v = data
    // tell the directors — not for a team member's own look, and at most once an hour per link
    if (!v.team_viewer) {
      const since = new Date(Date.now() - 3600e3).toISOString()
      let q = admin.from('sample_visits').select('id', { count: 'exact', head: true }).eq('pack', pack).eq('notified', true).gte('started_at', since)
      q = link ? q.eq('link_id', link.id) : q.is('link_id', null)
      const { count } = await q
      if (!count) {
        const who = link ? `${link.sent_to}${link.company ? ' (' + link.company + ')' : ''}` : (code ? `unknown link "${code}"` : 'the general link')
        const title = dev ? `Developer email opened – ${who}` : `Sample pack opened – ${who}`
        const body = dev ? `${PAGE_NAME[item] ?? 'Developer page'} page · ${d}, ${br}. Tap to see what they look at.` : `${d}, ${br}. Tap to see what they look at.`
        const { data: team } = await admin.from('profiles').select('id, email').eq('side', 'team').eq('active', true)
        const directors = (team ?? []).filter((t) => t.email !== 'master@dimensure.co.uk' && !/test|qa/i.test(t.email ?? ''))
        if (directors.length) await admin.from('notifications').insert(directors.map((t) => ({
          user_id: t.id, kind: 'sample_view', title, body, link: dev ? '/samples/tracker/developers/' : '/samples/tracker/' })))
        await admin.from('sample_visits').update({ notified: true }).eq('id', visit)
      }
    }
    return json({ ok: true })
  }

  const patch: Any = { last_seen_at: new Date().toISOString() }
  if (secs > v.seconds) patch.seconds = secs
  if (kind === 'model') patch.model_opened = true
  const reps = { ...(v.reports ?? {}) }
  let repsChanged = false
  if ((kind === 'report' || kind === 'page') && okItem(item)) {
    const cur = reps[item] ?? { opened: 0, max_page: 0, pages: Number(b.pages) || null }
    if (kind === 'report') cur.opened = (cur.opened ?? 0) + 1
    const p = Math.max(0, Math.min(Number(b.page) || (kind === 'report' ? 1 : 0), 60))
    if (p > (cur.max_page ?? 0)) cur.max_page = p
    if (Number(b.pages)) cur.pages = Number(b.pages)
    reps[item] = cur; repsChanged = true
  }
  // dev: service pages viewed, 3D models opened and contact clicks, counted per item
  if (dev && ['view', 'open', 'model'].includes(kind) && okItem(item)) {
    const cur = reps[item] ?? { opened: 0, max_page: 0, pages: null }
    cur.opened = (cur.opened ?? 0) + 1; reps[item] = cur; repsChanged = true
  }
  if (dev && kind === 'contact') {
    const cur = reps['contact'] ?? { opened: 0, from: [] as string[] }
    cur.opened = (cur.opened ?? 0) + 1
    if (okItem(item) && !cur.from.includes(item)) cur.from.push(item)
    reps['contact'] = cur; repsChanged = true
  }
  if (repsChanged) patch.reports = reps
  if (kind === 'download' && okItem(item)) {
    const dl = Array.isArray(v.downloads) ? [...v.downloads] : []
    if (dl.length < 20) dl.push({ item, at: new Date().toISOString() }); patch.downloads = dl
  }
  await admin.from('sample_visits').update(patch).eq('id', visit)
  return json({ ok: true })
})
