import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'

const read = file => readFileSync(file, 'utf8')
const host = 'norabooksonline.com'
const base = 'https://' + host + '/'
const key = '61b7fef16c78418ce69f1ecd2306c041' // Public IndexNow ownership token
const keyLocation = base + key + '.txt'
if (read('CNAME').trim() !== host || read(key + '.txt').trim() !== key) throw Error('Check CNAME and IndexNow key file')

// Use the entire push range, including multi-commit pushes. First deployment covers the redesigned site.
const { BEFORE, GITHUB_SHA, GITHUB_OUTPUT } = process.env
const dryRun = process.argv.includes('--dry-run')
if (!dryRun && (!BEFORE || !GITHUB_SHA)) throw Error('Run locally with --dry-run')
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
let changed
if (BEFORE && !/^0+$/.test(BEFORE)) {
  if (!/^[0-9a-f]{40}$/.test(BEFORE)) throw Error('Invalid push base')
  if (git('ls-tree', '--name-only', BEFORE, '--', 'scripts/indexnow.mjs')) {
    changed = new Set(git('diff', '--no-renames', '--name-only', '-z', BEFORE, 'HEAD', '--').split('\0'))
  }
}

const sitemap = read('sitemap.xml')
const pages = new Map()
for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const path = url.slice(base.length)
  if (!url.startsWith(base) || !/^(?:[a-z0-9-]+\/)*$/.test(path)) throw Error('Unexpected sitemap URL: ' + url)
  const file = path + 'index.html'
  if (changed && !changed.has(file)) continue
  const html = read(file)
  if (!/<meta\b[^>]*\bnoindex\b/i.test(html)) pages.set(url, html)
}

async function checkLive(url, expected, attempt) {
  const response = await fetch(url + '?rev=' + GITHUB_SHA + '-' + attempt, {
    redirect: 'error', signal: AbortSignal.timeout(10000)
  })
  if (!response.ok || (await response.text()).trim() !== expected.trim()) {
    throw Error('Waiting for ' + url + ' (HTTP ' + response.status + ')')
  }
}

async function notify() {
  const urlList = [...pages.keys()]
  console.log('Changed public URLs:', urlList)
  if (dryRun || !urlList.length) return

  // GitHub Pages deployment runs independently. Do not announce a stale or failed build.
  const delays = [0, 10, 20, 40, 60, 90, 120]
  for (const [attempt, seconds] of delays.entries()) {
    await sleep(seconds * 1000)
    try {
      await checkLive(keyLocation, key, attempt)
      await checkLive(base + 'sitemap.xml', sitemap, attempt)
      await Promise.all([...pages].map(([url, html]) => checkLive(url, html, attempt)))
      break
    } catch (error) {
      console.warn(error.message)
      if (attempt === delays.length - 1) throw Error('Deployment not confirmed. No URLs submitted.')
    }
  }

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation, urlList }),
    redirect: 'error', signal: AbortSignal.timeout(20000)
  })
  console.log('IndexNow HTTP', response.status)
  if (![200, 202].includes(response.status)) throw Error('IndexNow submission failed: HTTP ' + response.status)
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, 'status=' + response.status + '\n')
}

await notify()
