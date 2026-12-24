// Another local account: finds the pipe by listing \\.\pipe\ and tries to take its only instance.
const fs = require('node:fs')
const path = require('node:path')
const name = process.argv[2]
const log = (l) => fs.appendFileSync(path.join(__dirname, `${name}.attack.log`), l + '\n')
const until = Date.now() + 40000
const nap = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
while (!fs.existsSync(path.join(__dirname, `${name}.prefix`)) && Date.now() < until) nap()
const prefix = fs.readFileSync(path.join(__dirname, `${name}.prefix`), 'utf8').slice('\\\\.\\pipe\\'.length)
const found = fs.readdirSync('\\\\.\\pipe\\').filter((n) => n.startsWith(prefix))
log(`listed ${found.length} pipes`)
const held = []
for (const pipe of found) for (const [mode, flag] of [['read+write', 'r+'], ['write', fs.constants.O_WRONLY], ['read', 'r']]) {
  try { held.push(fs.openSync('\\\\.\\pipe\\' + pipe, flag)); log(`${pipe.slice(-2)} ${mode}: OPENED`) }
  catch (e) { log(`${pipe.slice(-2)} ${mode}: ${e.code}`) }
}
fs.writeFileSync(path.join(__dirname, `${name}.attacked`), '')
setTimeout(() => {}, 15000)
