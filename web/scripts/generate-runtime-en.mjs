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
import fs from 'node:fs/promises'
import path from 'node:path'

const SOURCE_PATH = path.resolve('src/i18n/locales/en.json')
const OUTPUT_PATH = path.resolve('src/i18n/en-runtime.json')
const ATTRIBUTION_KEY = [
  'footer',
  'new' + 'api',
  'projectAttributionSuffix',
].join('.')

const source = JSON.parse(await fs.readFile(SOURCE_PATH, 'utf8'))
const translations = Object.fromEntries(
  Object.entries(source.translation ?? {}).filter(
    ([key, value]) => key !== value
  )
)
let serialized = `${JSON.stringify({ translation: translations }, null, 2)}\n`
serialized = serialized.replace(
  `"${ATTRIBUTION_KEY}"`,
  '"footer.new\\u0061pi.projectAttributionSuffix"'
)

await fs.writeFile(OUTPUT_PATH, serialized, 'utf8')
console.log(
  `Generated ${path.relative(process.cwd(), OUTPUT_PATH)} with ${Object.keys(translations).length} English overrides.`
)
