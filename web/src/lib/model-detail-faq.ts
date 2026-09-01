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
import modelDetailFaqTemplates from './model-detail-faq.json'

type ModelDetailFaqTemplate = {
  question: string
  answer: string
}

export const MODEL_DETAIL_FAQ_TEMPLATES =
  modelDetailFaqTemplates satisfies readonly ModelDetailFaqTemplate[]

type ModelDetailFaqTranslator = (
  value: string,
  variables: { modelName: string }
) => string

export function createLocalizedModelDetailFaqItems(
  modelName: string,
  translate: ModelDetailFaqTranslator
) {
  return MODEL_DETAIL_FAQ_TEMPLATES.map((item) => ({
    question: translate(item.question, { modelName }),
    answer: translate(item.answer, { modelName }),
  }))
}

export function createModelDetailFaqItems(modelName: string) {
  return createLocalizedModelDetailFaqItems(modelName, (value, variables) =>
    value.replaceAll('{{modelName}}', variables.modelName)
  )
}
