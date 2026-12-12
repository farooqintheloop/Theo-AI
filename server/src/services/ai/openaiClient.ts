import { env } from '../../config/env.js'

type ChatTurn = { role: 'system' | 'user' | 'assistant'; content: string }

export async function completeChat(messages: ChatTurn[]) {
  if (!env.OPENAI_API_KEY) return null

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      temperature: 0.3,
      max_tokens: 400,
      messages,
    }),
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`OpenAI error ${response.status}: ${detail.slice(0, 300)}`)
  }

  const body = (await response.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  return body.choices?.[0]?.message?.content?.trim() || null
}
