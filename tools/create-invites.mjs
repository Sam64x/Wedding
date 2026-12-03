import { createHash, randomBytes } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [site, copies, seats, ...extra] = process.argv.slice(2)
const usage = 'npm run invites -- https://owner.github.io/wedding/ <число приглашений> <лимит сопровождающих 0–4>'

if (extra.length || !/^https:\/\/[a-z\d][a-z\d-]*(?:\.[a-z\d][a-z\d-]*)+\/(?:[A-Za-z\d_-]+\/)*$/.test(site ?? '') ||
    !/^[1-9]\d{0,3}$/.test(copies ?? '') || !/^[0-4]$/.test(seats ?? '')) {
  console.error(usage)
  process.exitCode = 1
} else {
  await mkdir('private', { recursive: true, mode: 0o700 })
  const directory = await mkdtemp(join('private', 'invites-'))
  const rows = ['invite_hash,display_name,max_companions,active']
  const links = []

  for (let index = 0; index < Number(copies); index++) {
    const token = randomBytes(24).toString('base64url')
    const hash = createHash('sha256').update(token).digest('hex')
    rows.push(`${hash},,${seats},TRUE`)
    links.push(`${site}?invite=${token}&seats=${seats}`)
  }

  await writeFile(join(directory, 'invites.csv'), `${rows.join('\n')}\n`, { flag: 'wx', mode: 0o600 })
  await writeFile(join(directory, 'links.txt'), `${links.join('\n')}\n`, { flag: 'wx', mode: 0o600 })
  console.log(`Создано приглашений: ${copies}. Файлы: ${directory}`)
}
