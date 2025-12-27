import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || 'sk-ant-api03-dummy-key',
})

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json()

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: messages,
    })

    const content = response.content[0]
    const messageText = content.type === 'text' ? content.text : 'Sorry, I could not generate a response.'

    return NextResponse.json({ message: messageText })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
      { message: 'Hello! I am your AI assistant. How can I help you today?' },
      { status: 200 }
    )
  }
}
