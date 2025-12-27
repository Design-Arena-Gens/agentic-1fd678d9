'use client'

import { useState, useEffect, useRef } from 'react'

interface Message {
  id: string
  role: 'user' | 'ai'
  content: string
  timestamp: Date
}

interface User {
  id: string
  name: string
  messageCount: number
}

interface ChatHistory {
  [userId: string]: Message[]
}

export default function Home() {
  const [users, setUsers] = useState<User[]>([])
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [newUserName, setNewUserName] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const savedUsers = localStorage.getItem('chatUsers')
    const savedHistory = localStorage.getItem('chatHistory')

    if (savedUsers) {
      setUsers(JSON.parse(savedUsers))
    }
  }, [])

  useEffect(() => {
    if (currentUser) {
      const savedHistory = localStorage.getItem('chatHistory')
      const history: ChatHistory = savedHistory ? JSON.parse(savedHistory) : {}
      setMessages(history[currentUser.id] || [])
    }
  }, [currentUser])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const addUser = () => {
    if (!newUserName.trim()) return

    const newUser: User = {
      id: Date.now().toString(),
      name: newUserName.trim(),
      messageCount: 0
    }

    const updatedUsers = [...users, newUser]
    setUsers(updatedUsers)
    localStorage.setItem('chatUsers', JSON.stringify(updatedUsers))
    setNewUserName('')
    setCurrentUser(newUser)
  }

  const selectUser = (user: User) => {
    setCurrentUser(user)
  }

  const saveMessage = (userId: string, newMessages: Message[]) => {
    const savedHistory = localStorage.getItem('chatHistory')
    const history: ChatHistory = savedHistory ? JSON.parse(savedHistory) : {}
    history[userId] = newMessages
    localStorage.setItem('chatHistory', JSON.stringify(history))

    const updatedUsers = users.map(u =>
      u.id === userId
        ? { ...u, messageCount: newMessages.length }
        : u
    )
    setUsers(updatedUsers)
    localStorage.setItem('chatUsers', JSON.stringify(updatedUsers))
  }

  const sendMessage = async () => {
    if (!inputMessage.trim() || !currentUser || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date()
    }

    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInputMessage('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content
          }))
        }),
      })

      const data = await response.json()

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: data.message,
        timestamp: new Date()
      }

      const finalMessages = [...updatedMessages, aiMessage]
      setMessages(finalMessages)
      saveMessage(currentUser.id, finalMessages)
    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      }
      const finalMessages = [...updatedMessages, errorMessage]
      setMessages(finalMessages)
      saveMessage(currentUser.id, finalMessages)
    } finally {
      setIsLoading(false)
    }
  }

  const clearHistory = () => {
    if (!currentUser) return
    if (!confirm('Are you sure you want to clear this chat history?')) return

    setMessages([])
    const savedHistory = localStorage.getItem('chatHistory')
    const history: ChatHistory = savedHistory ? JSON.parse(savedHistory) : {}
    delete history[currentUser.id]
    localStorage.setItem('chatHistory', JSON.stringify(history))

    const updatedUsers = users.map(u =>
      u.id === currentUser.id
        ? { ...u, messageCount: 0 }
        : u
    )
    setUsers(updatedUsers)
    localStorage.setItem('chatUsers', JSON.stringify(updatedUsers))
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🤖 AI Chat Agent</h1>
        <p>Multi-user AI assistant with persistent chat history</p>
      </div>

      <div className="user-section">
        <div className="user-input-container">
          <input
            type="text"
            className="user-input"
            placeholder="Enter user name..."
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addUser()}
          />
          <button className="btn btn-primary" onClick={addUser}>
            Add User
          </button>
        </div>

        {users.length > 0 && (
          <div className="users-list">
            {users.map(user => (
              <div
                key={user.id}
                className={`user-card ${currentUser?.id === user.id ? 'active' : ''}`}
                onClick={() => selectUser(user)}
              >
                <h3>{user.name}</h3>
                <p>{user.messageCount} messages</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {currentUser ? (
        <div className="chat-container">
          <div className="chat-header">
            <h2>Chat with {currentUser.name}</h2>
            <button className="btn btn-secondary" onClick={clearHistory}>
              Clear History
            </button>
          </div>

          <div className="messages-container">
            {messages.map(message => (
              <div key={message.id} className={`message ${message.role}`}>
                <div className="message-bubble">
                  {message.content}
                </div>
                <div className="message-time">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="loading">AI is thinking...</div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="input-container">
            <input
              type="text"
              className="message-input"
              placeholder="Type your message..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              disabled={isLoading}
            />
            <button
              className="btn btn-primary"
              onClick={sendMessage}
              disabled={isLoading}
            >
              Send
            </button>
          </div>
        </div>
      ) : (
        <div className="chat-container">
          <div className="no-user">
            <h2>No user selected</h2>
            <p>Add a new user or select an existing one to start chatting</p>
          </div>
        </div>
      )}
    </div>
  )
}
