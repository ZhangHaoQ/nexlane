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
import type { BundledLanguage } from 'shiki/bundle/web'

// Each sample is keyed by language and endpoint type. The endpoint type comes
// from the model's `supported_endpoint_types`; samples render only for the
// types the model supports so copied code stays provider-shaped.

export type CodeSampleLang = 'curl' | 'python' | 'node'

export const CODE_SAMPLE_LANG_LABELS: Record<CodeSampleLang, string> = {
  curl: 'cURL',
  python: 'Python',
  node: 'Node.js',
}

export const CODE_SAMPLE_LANG_HIGHLIGHT: Record<
  CodeSampleLang,
  BundledLanguage
> = {
  curl: 'bash',
  python: 'python',
  node: 'typescript',
}

export type CodeSampleContext = {
  baseUrl: string
  apiKeyEnv: string
  modelName: string
  endpointType: string
  endpointPath: string
}

function buildChatSample(lang: CodeSampleLang, ctx: CodeSampleContext): string {
  const url = `${ctx.baseUrl}${ctx.endpointPath}`
  const isResponses = ctx.endpointType === 'openai-response'
  const isReasoning = /^o[1-4]|reasoning|thinking|deepseek-r/i.test(
    ctx.modelName
  )
  const userMessage = 'Explain quantum entanglement in one paragraph.'

  const bodyJson = isResponses
    ? JSON.stringify({ model: ctx.modelName, input: userMessage }, null, 2)
    : JSON.stringify(
        {
          model: ctx.modelName,
          messages: [{ role: 'user', content: userMessage }],
          ...(isReasoning ? {} : { temperature: 0.7 }),
        },
        null,
        2
      )

  const fnCall = isResponses ? 'responses.create' : 'chat.completions.create'

  if (lang === 'curl') {
    return [
      `curl ${url} \\`,
      `  -H "Authorization: Bearer $${ctx.apiKeyEnv}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '${bodyJson.replace(/\n/g, '\n     ')}'`,
    ].join('\n')
  }

  if (lang === 'python') {
    return [
      'from openai import OpenAI',
      '',
      'client = OpenAI(',
      `    base_url="${ctx.baseUrl}/v1",`,
      `    api_key="<YOUR_API_KEY>",`,
      ')',
      '',
      isResponses
        ? `response = client.${fnCall}(\n    model="${ctx.modelName}",\n    input="${userMessage}",\n)\n\nprint(response.output_text)`
        : `completion = client.${fnCall}(\n    model="${ctx.modelName}",\n    messages=[\n        {"role": "user", "content": "${userMessage}"}\n    ],\n)\n\nprint(completion.choices[0].message.content)`,
    ].join('\n')
  }

  return [
    `import OpenAI from 'openai'`,
    '',
    `const client = new OpenAI({`,
    `  baseURL: '${ctx.baseUrl}/v1',`,
    `  apiKey: process.env.${ctx.apiKeyEnv},`,
    `})`,
    '',
    isResponses
      ? `const response = await client.${fnCall}({\n  model: '${ctx.modelName}',\n  input: '${userMessage}',\n})\n\nconsole.log(response.output_text)`
      : `const completion = await client.${fnCall}({\n  model: '${ctx.modelName}',\n  messages: [{ role: 'user', content: '${userMessage}' }],\n})\n\nconsole.log(completion.choices[0].message.content)`,
  ].join('\n')
}

function buildAnthropicSample(
  lang: CodeSampleLang,
  ctx: CodeSampleContext
): string {
  const url = `${ctx.baseUrl}${ctx.endpointPath}`
  const userMessage = 'Explain quantum entanglement in one paragraph.'

  if (lang === 'curl') {
    const body = JSON.stringify(
      {
        model: ctx.modelName,
        max_tokens: 1024,
        messages: [{ role: 'user', content: userMessage }],
      },
      null,
      2
    )
    return [
      `curl ${url} \\`,
      `  -H "x-api-key: $${ctx.apiKeyEnv}" \\`,
      `  -H "anthropic-version: 2023-06-01" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '${body.replace(/\n/g, '\n     ')}'`,
    ].join('\n')
  }
  if (lang === 'python') {
    return [
      'import anthropic',
      '',
      'client = anthropic.Anthropic(',
      `    base_url="${ctx.baseUrl}",`,
      `    api_key="<YOUR_API_KEY>",`,
      ')',
      '',
      `message = client.messages.create(`,
      `    model="${ctx.modelName}",`,
      `    max_tokens=1024,`,
      `    messages=[{"role": "user", "content": "${userMessage}"}],`,
      ')',
      '',
      'print(message.content[0].text)',
    ].join('\n')
  }
  return [
    `import Anthropic from '@anthropic-ai/sdk'`,
    '',
    `const client = new Anthropic({`,
    `  baseURL: '${ctx.baseUrl}',`,
    `  apiKey: process.env.${ctx.apiKeyEnv},`,
    `})`,
    '',
    `const message = await client.messages.create({`,
    `  model: '${ctx.modelName}',`,
    `  max_tokens: 1024,`,
    `  messages: [{ role: 'user', content: '${userMessage}' }],`,
    `})`,
    '',
    `console.log(message.content[0].text)`,
  ].join('\n')
}

function buildGeminiSample(
  lang: CodeSampleLang,
  ctx: CodeSampleContext
): string {
  const url = `${ctx.baseUrl}${ctx.endpointPath}?key=$${ctx.apiKeyEnv}`
  const userMessage = 'Explain quantum entanglement in one paragraph.'

  if (lang === 'curl') {
    const body = JSON.stringify(
      { contents: [{ parts: [{ text: userMessage }] }] },
      null,
      2
    )
    return [
      `curl "${url}" \\`,
      `  -H 'Content-Type: application/json' \\`,
      `  -d '${body.replace(/\n/g, '\n     ')}'`,
    ].join('\n')
  }
  if (lang === 'python') {
    return [
      'import google.generativeai as genai',
      '',
      'genai.configure(',
      `    api_key="<YOUR_API_KEY>",`,
      `    transport="rest",`,
      `    client_options={"api_endpoint": "${ctx.baseUrl}"},`,
      ')',
      '',
      `model = genai.GenerativeModel("${ctx.modelName}")`,
      `response = model.generate_content("${userMessage}")`,
      '',
      `print(response.text)`,
    ].join('\n')
  }
  return [
    `import { GoogleGenerativeAI } from '@google/generative-ai'`,
    '',
    `const genAI = new GoogleGenerativeAI(process.env.${ctx.apiKeyEnv}!)`,
    `const model = genAI.getGenerativeModel(`,
    `  { model: '${ctx.modelName}' },`,
    `  { baseUrl: '${ctx.baseUrl}' }`,
    `)`,
    '',
    `const result = await model.generateContent('${userMessage}')`,
    `console.log(result.response.text())`,
  ].join('\n')
}

function buildEmbeddingSample(
  lang: CodeSampleLang,
  ctx: CodeSampleContext
): string {
  const url = `${ctx.baseUrl}${ctx.endpointPath}`
  const text = 'The food was delicious and the waiter…'

  if (lang === 'curl') {
    const body = JSON.stringify({ model: ctx.modelName, input: text }, null, 2)
    return [
      `curl ${url} \\`,
      `  -H "Authorization: Bearer $${ctx.apiKeyEnv}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '${body.replace(/\n/g, '\n     ')}'`,
    ].join('\n')
  }
  if (lang === 'python') {
    return [
      'from openai import OpenAI',
      '',
      `client = OpenAI(base_url="${ctx.baseUrl}/v1", api_key="<YOUR_API_KEY>")`,
      '',
      'response = client.embeddings.create(',
      `    model="${ctx.modelName}",`,
      `    input="${text}",`,
      ')',
      '',
      'print(response.data[0].embedding[:8])',
    ].join('\n')
  }
  return [
    `import OpenAI from 'openai'`,
    '',
    `const client = new OpenAI({`,
    `  baseURL: '${ctx.baseUrl}/v1',`,
    `  apiKey: process.env.${ctx.apiKeyEnv},`,
    `})`,
    '',
    `const response = await client.embeddings.create({`,
    `  model: '${ctx.modelName}',`,
    `  input: '${text}',`,
    `})`,
    '',
    `console.log(response.data[0].embedding.slice(0, 8))`,
  ].join('\n')
}

function buildImageSample(
  lang: CodeSampleLang,
  ctx: CodeSampleContext
): string {
  const url = `${ctx.baseUrl}${ctx.endpointPath}`
  const prompt = 'A serene koi pond at sunset, ukiyo-e style.'

  if (lang === 'curl') {
    const body = JSON.stringify(
      { model: ctx.modelName, prompt, size: '1024x1024', n: 1 },
      null,
      2
    )
    return [
      `curl ${url} \\`,
      `  -H "Authorization: Bearer $${ctx.apiKeyEnv}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '${body.replace(/\n/g, '\n     ')}'`,
    ].join('\n')
  }
  if (lang === 'python') {
    return [
      'from openai import OpenAI',
      '',
      `client = OpenAI(base_url="${ctx.baseUrl}/v1", api_key="<YOUR_API_KEY>")`,
      '',
      'response = client.images.generate(',
      `    model="${ctx.modelName}",`,
      `    prompt="${prompt}",`,
      `    size="1024x1024",`,
      `    n=1,`,
      ')',
      '',
      'print(response.data[0].url)',
    ].join('\n')
  }
  return [
    `import OpenAI from 'openai'`,
    '',
    `const client = new OpenAI({`,
    `  baseURL: '${ctx.baseUrl}/v1',`,
    `  apiKey: process.env.${ctx.apiKeyEnv},`,
    `})`,
    '',
    `const response = await client.images.generate({`,
    `  model: '${ctx.modelName}',`,
    `  prompt: '${prompt}',`,
    `  size: '1024x1024',`,
    `  n: 1,`,
    `})`,
    '',
    `console.log(response.data[0].url)`,
  ].join('\n')
}

function buildVideoSample(
  lang: CodeSampleLang,
  ctx: CodeSampleContext
): string {
  const url = `${ctx.baseUrl}${ctx.endpointPath}`
  const prompt = 'A paper boat drifting down a rainy city street, cinematic.'

  if (lang === 'curl') {
    const body = JSON.stringify({ model: ctx.modelName, prompt }, null, 2)
    return [
      `# Create the task, then poll GET ${url}/{task_id}`,
      `curl ${url} \\`,
      `  -H "Authorization: Bearer $${ctx.apiKeyEnv}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d '${body.replaceAll(/\n/g, '\n     ')}'`,
    ].join('\n')
  }
  if (lang === 'python') {
    return [
      'import os, time, requests',
      '',
      `url = "${url}"`,
      `headers = {"Authorization": f"Bearer {os.environ['${ctx.apiKeyEnv}']}"}`,
      '',
      'task = requests.post(url, headers=headers, json={',
      `    "model": "${ctx.modelName}",`,
      `    "prompt": "${prompt}",`,
      '}).json()',
      '',
      'while True:',
      `    result = requests.get(f"{url}/{task['task_id']}", headers=headers).json()`,
      '    if result.get("status") in ("succeeded", "failed"):',
      '        break',
      '    time.sleep(5)',
      '',
      'print(result)',
    ].join('\n')
  }
  return [
    `const url = '${url}'`,
    `const headers = {`,
    `  Authorization: 'Bearer ' + process.env.${ctx.apiKeyEnv},`,
    `  'Content-Type': 'application/json',`,
    `}`,
    '',
    `const task = await fetch(url, {`,
    `  method: 'POST',`,
    `  headers,`,
    `  body: JSON.stringify({`,
    `    model: '${ctx.modelName}',`,
    `    prompt: '${prompt}',`,
    `  }),`,
    `}).then((res) => res.json())`,
    '',
    `// Poll until the video is ready`,
    `const result = await fetch(url + '/' + task.task_id, { headers }).then(`,
    `  (res) => res.json()`,
    `)`,
    `console.log(result)`,
  ].join('\n')
}

export function buildCodeSample(
  lang: CodeSampleLang,
  endpointType: string,
  ctx: CodeSampleContext
): string {
  if (endpointType === 'anthropic') return buildAnthropicSample(lang, ctx)
  if (endpointType === 'gemini') return buildGeminiSample(lang, ctx)
  if (endpointType === 'embeddings' || endpointType === 'jina-rerank')
    return buildEmbeddingSample(lang, ctx)
  if (endpointType === 'image-generation') return buildImageSample(lang, ctx)
  if (endpointType === 'openai-video') return buildVideoSample(lang, ctx)
  return buildChatSample(lang, ctx)
}
