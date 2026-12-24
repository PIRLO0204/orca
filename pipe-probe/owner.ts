import { existsSync, writeFileSync, appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { spawnSuspendedChildInJob } from '../src/main/windows/windows-job-suspended-child'

// Runs Orca's real launcher, holding the gap between pipe creation and Orca's own connects open.
const [name, launcher, wait] = process.argv.slice(2)
const dir = __dirname
const log = (line: string) => appendFileSync(join(dir, `${name}.log`), `${line}\n`)
const addon = require(join(dir, 'windows_process_tree.node'))
const prefix = `\\\\.\\pipe\\orca-agent-${process.pid}-${randomUUID()}`
const key = launcher === 'relay' ? 'spawnSuspendedInJob' : 'spawnSuspendedWithJobList'
const real = addon[key]
const api = {
  ...addon,
  [key]: (...args: unknown[]) => {
    const result = real(...args)
    log(`created ok=${result.ok} step=${result.step ?? ''} code=${result.code ?? ''}`)
    if (wait === 'attack') {
      writeFileSync(join(dir, `${name}.prefix`), prefix)
      const until = Date.now() + 60_000
      while (!existsSync(join(dir, `${name}.attacked`)) && Date.now() < until) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
      }
    }
    return result
  }
}
try {
  const job = addon.createKillOnCloseJob(launcher === 'relay')
  const spawned = spawnSuspendedChildInJob(
    api,
    job,
    {
      program: process.execPath,
      args: [
        '-e',
        'process.stderr.write("err");process.stdin.on("data",d=>process.stdout.write("echo:"+d)).on("end",()=>process.exit(7))'
      ]
    } as never,
    { pipePrefix: prefix, requireNestedJob: launcher !== 'relay' }
  )
  const child = spawned!.child
  let out = ''
  let err = ''
  child.stdout!.on('data', (d) => (out += d))
  child.stderr!.on('data', (d) => (err += d))
  child.on('error', (e: NodeJS.ErrnoException) => log(`LAUNCH FAILED: ${e.message}`))
  child.on('exit', (code, signal) => log(`exit code=${code} signal=${signal}`))
  child.on('close', () => {
    log(`stdout=${JSON.stringify(out)} stderr=${JSON.stringify(err)}`)
    log('DONE')
    process.exit(0)
  })
  child.on('spawn', () => {
    log('resumed')
    child.stdin!.write('hi', () => setTimeout(() => child.stdin!.end(), 500))
  })
} catch (e) {
  log(`THREW: ${e}`)
  log('DONE')
}
setTimeout(() => {
  log('TIMEOUT')
  process.exit(3)
}, 90_000).unref()
