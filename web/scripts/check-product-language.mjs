/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const han = /[\u3400-\u4dbf\u4e00-\u9fff]/u
// Skip comments, then inspect complete quoted literals. Unicode escapes are
// deliberately retained: protocol patterns and Unicode processing are not copy.
const tokens =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g
const goTokens = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|`[^`]*`/g
const failures = []

function inspect(file) {
  const relative = path.relative(repo, file)
  if (/(?:_test\.go|\.test\.[cm]?[jt]sx?)$/.test(file)) return
  if (relative.includes('web/src/i18n/locales/')) return
  const source = fs.readFileSync(file, 'utf8')
  for (const match of source.matchAll(
    file.endsWith('.go') ? goTokens : tokens
  )) {
    const literal = match[0]
    if (literal.startsWith('/') || !han.test(literal)) continue
    if (
      relative === 'web/src/i18n/languages.ts' &&
      ["'日本語'", "'简体中文'", "'繁體中文'"].includes(literal)
    ) {
      continue
    }
    const lineStart = source.lastIndexOf('\n', match.index) + 1
    const lineEnd = source.indexOf('\n', match.index)
    const line = source.slice(lineStart, lineEnd < 0 ? undefined : lineEnd)
    // Operational diagnostics are outside product copy. Record* audit entries
    // are intentionally checked because customers can view them in usage logs.
    if (
      /SysLog|SysError|SysWarn|logger\.(?:Log|Debug|Info|Error)|\blog\.|Print|Debug|LogError|LogWarn|LogInfo/.test(
        line
      ) &&
      !line.includes('Record')
    ) {
      continue
    }
    failures.push(
      `${relative}:${source.slice(0, match.index).split('\n').length}`
    )
  }
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') walk(file)
    } else if (/\.(?:go|ts|tsx)$/.test(entry.name)) inspect(file)
  }
}

for (const root of [
  'common',
  'constant',
  'controller',
  'dto',
  'middleware',
  'model',
  'oauth',
  'relay',
  'relaykit',
  'router',
  'service',
  'setting',
  'types',
  'web/src',
]) {
  walk(path.join(repo, root))
}
for (const locale of ['en', 'fr', 'ru', 'vi']) {
  const file = `web/src/i18n/locales/${locale}.json`
  const translations = JSON.parse(
    fs.readFileSync(path.join(repo, file), 'utf8')
  ).translation
  for (const [key, value] of Object.entries(translations)) {
    if (han.test(value)) {
      failures.push(`${file}: translation for ${JSON.stringify(key)}`)
    }
  }
}
if (failures.length) {
  process.stderr.write(
    `Unexpected Chinese product copy at ${failures.length} locations:\n${failures.join('\n')}\n`
  )
  process.exitCode = 1
} else {
  process.stdout.write(
    'Product language check passed: no Chinese literals in checked product code or checked English/French/Russian/Vietnamese translations.\n'
  )
}
