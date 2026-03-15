import React, { useState, useRef, useEffect } from 'react';

let messageIdCounter = 0;

const ChatWindow = ({ session, dispatch, onSendMessage, onBackToWebsite, onToggleSidebar, isSidebarCollapsed }) => {
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [selectedModel, setSelectedModel] = useState('gpt-4');
  const [messageFeedback, setMessageFeedback] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  const models = [
    { id: 'gpt-4', name: 'GPT-4' },
    { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
    { id: 'claude-3', name: 'Claude 3' },
    { id: 'gemini-pro', name: 'Gemini Pro' },
    { id: 'llama-2', name: 'Llama 2' },
    { id: 'mistral-7b', name: 'Mistral 7B' }
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.messages]);

  const sendMessageViaAGUI = async (userMessage) => {
    const originalSessionId = session.id;
    const userMsgId = ++messageIdCounter;
    const botMsgId = ++messageIdCounter; // Generate bot message ID immediately

    // Auto-Rename on first message
    if (session.messages.length === 1) {
      dispatch({ type: 'AUTO_RENAME_SESSION', payload: { sessionId: originalSessionId, content: userMessage } });
    }

    // Add user message first
    onSendMessage({
      targetSessionId: originalSessionId,
      message: { id: userMsgId, type: 'user', content: userMessage, timestamp: new Date() }
    });

    // Add empty bot message immediately to maintain sequence
    onSendMessage({
      targetSessionId: originalSessionId,
      message: { id: botMsgId, type: 'bot', content: '', timestamp: new Date() }
    });

    dispatch({ type: 'SET_BOT_THINKING', payload: { sessionId: originalSessionId, isThinking: true } });
    setInputValue('');

    try {
      const payload = {
        thread_id: `session-${originalSessionId}`,
        run_id: `run-${Date.now()}`,
        messages: [{ id: userMsgId.toString(), role: "user", content: userMessage }],
        state: {}, tools: [], context: [], forwarded_props: {}
      };

      const response = await fetch('/agui/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' },
        body: JSON.stringify(payload)
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let assistantMessageContent = '';
      let done = false;
      let buffer = '';

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          let eventEnd;
          while ((eventEnd = buffer.indexOf('\n\n')) !== -1) {
            const eventStr = buffer.slice(0, eventEnd).trim();
            buffer = buffer.slice(eventEnd + 2);
            if (eventStr.startsWith('data:')) {
              const event = JSON.parse(eventStr.replace('data: ', ''));
              if (event.type === 'TEXT_MESSAGE_START') {
                dispatch({ type: 'SET_BOT_THINKING', payload: { sessionId: originalSessionId, isThinking: false } });
                // Use the pre-generated bot message ID
              } else if (event.type === 'TEXT_MESSAGE_CONTENT') {
                assistantMessageContent += event.delta;
                // Update the existing bot message with new content
                onSendMessage({
                  targetSessionId: originalSessionId,
                  message: { id: botMsgId, type: 'bot', content: assistantMessageContent, timestamp: new Date() }
                });
              }
            }
          }
        }
      }
    } catch (err) {
      dispatch({ type: 'SET_BOT_THINKING', payload: { sessionId: originalSessionId, isThinking: false } });
    }
  };

  const handleFileAttachment = (event) => {
    const file = event.target.files[0];
    if (file) {
      const messageContent = {
        type: 'file',
        fileName: file.name,
        fileSize: (file.size / 1024 / 1024).toFixed(2) + ' MB',
        fileType: file.type || 'unknown',
        content: `[File: ${file.name}]`
      };
      sendMessageViaAGUI(JSON.stringify(messageContent));
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImageAttachment = (event) => {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const messageContent = {
          type: 'image',
          fileName: file.name,
          fileSize: (file.size / 1024 / 1024).toFixed(2) + ' MB',
          imageSrc: e.target.result,
          content: `[Image: ${file.name}]`
        };
        sendMessageViaAGUI(JSON.stringify(messageContent));
      };
      reader.readAsDataURL(file);
    }
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioChunks = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        setAudioBlob(audioBlob);
        
        const reader = new FileReader();
        reader.onload = (e) => {
          const messageContent = {
            type: 'audio',
            fileName: `audio_${new Date().getTime()}.wav`,
            fileSize: (audioBlob.size / 1024 / 1024).toFixed(2) + ' MB',
            audioSrc: e.target.result,
            duration: new Date().toLocaleString(),
            content: `[Audio: ${new Date().toLocaleString()}]`
          };
          sendMessageViaAGUI(JSON.stringify(messageContent));
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Could not access microphone. Please check your permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFeedback = (messageId, feedbackType) => {
    const currentFeedback = messageFeedback[messageId] || {};
    
    if (feedbackType === 'liked') {
      // Toggle like, remove dislike if active
      setMessageFeedback(prev => ({
        ...prev,
        [messageId]: {
          liked: !currentFeedback.liked,
          disliked: false,
          copied: currentFeedback.copied || false
        }
      }));
    } else if (feedbackType === 'disliked') {
      // Toggle dislike, remove like if active
      setMessageFeedback(prev => ({
        ...prev,
        [messageId]: {
          liked: false,
          disliked: !currentFeedback.disliked,
          copied: currentFeedback.copied || false
        }
      }));
    }
  };

  const handleCopy = async (messageId) => {
    const message = session.messages.find(msg => msg.id === messageId);
    if (message) {
      try {
        await navigator.clipboard.writeText(message.content);
        // Show brief visual feedback
        setMessageFeedback(prev => ({
          ...prev,
          [messageId]: {
            ...prev[messageId],
            copied: true
          }
        }));
        
        // Reset copied state after 2 seconds
        setTimeout(() => {
          setMessageFeedback(prev => ({
            ...prev,
            [messageId]: {
              ...prev[messageId],
              copied: false
            }
          }));
        }, 2000);
      } catch (err) {
        console.error('Failed to copy text: ', err);
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = message.content;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        // Show feedback
        setMessageFeedback(prev => ({
          ...prev,
          [messageId]: {
            ...prev[messageId],
            copied: true
          }
        }));
        
        setTimeout(() => {
          setMessageFeedback(prev => ({
            ...prev,
            [messageId]: {
              ...prev[messageId],
              copied: false
            }
          }));
        }, 2000);
      }
    }
  };

  const handleEditStart = (messageId, content) => {
    setEditingMessageId(messageId);
    setEditingContent(content);
  };

  const handleEditSave = (messageId) => {
    if (editingContent.trim()) {
      onSendMessage({
        targetSessionId: session.id,
        message: { 
          id: messageId, 
          type: 'user', 
          content: editingContent.trim(), 
          timestamp: new Date(),
          edited: true
        }
      });
    }
    setEditingMessageId(null);
    setEditingContent('');
  };

  const handleEditCancel = () => {
    setEditingMessageId(null);
    setEditingContent('');
  };

  const cleanContent = (text) => {
    // Remove XML-like tags and angle bracket markers like <>, <tag>, </tag>, etc.
    return text
      .replace(/<[^>]*>/g, '') // Remove any tags like <>, <tag>, </tag>
      .replace(/^\s*-\s+/gm, '• ') // Convert dashes to bullets
      .trim();
  };

  const formatMessage = (content) => {
    const cleanedContent = cleanContent(content);
    
    return cleanedContent.split('\n').map((line, index) => {
      if (!line.trim()) {
        return <div key={index} style={{ marginBottom: '8px' }}></div>;
      }
      
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const formattedLine = parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });
      return <div key={index} style={{ marginBottom: '4px', lineHeight: '1.5' }}>{formattedLine}</div>;
    });
  };

  const renderMessageContent = (content) => {
    try {
      // Try to parse as JSON for attachment content
      const parsedContent = JSON.parse(content);
      
      if (parsedContent.type === 'file') {
        return (
          <div className="file-attachment">
            <div className="file-icon">
              <i className="fas fa-file"></i>
            </div>
            <div className="file-details">
              <div className="file-name">{parsedContent.fileName}</div>
              <div className="file-meta">{parsedContent.fileSize} • {parsedContent.fileType}</div>
            </div>
          </div>
        );
      } else if (parsedContent.type === 'image') {
        return (
          <div className="image-attachment">
            <img src={parsedContent.imageSrc} alt={parsedContent.fileName} className="attached-image" />
            <div className="image-details">
              <div className="file-name">{parsedContent.fileName}</div>
              <div className="file-meta">{parsedContent.fileSize}</div>
            </div>
          </div>
        );
      } else if (parsedContent.type === 'audio') {
        return (
          <div className="audio-attachment">
            <div className="audio-player">
              <audio controls className="audio-element">
                <source src={parsedContent.audioSrc} type="audio/wav" />
                Your browser does not support the audio element.
              </audio>
            </div>
            <div className="audio-details">
              <div className="file-name">{parsedContent.fileName}</div>
              <div className="file-meta">{parsedContent.fileSize} • {parsedContent.duration}</div>
            </div>
          </div>
        );
      }
    } catch (e) {
      // If not JSON, render as regular text
    }
    
    // Regular text message formatting
    return formatMessage(content);
  };

  if (!session) {
    return (
      <div className="chat-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <div style={{ textAlign: 'center' }}>
          <i className="fas fa-comments" style={{ fontSize: '64px', color: '#ccc', marginBottom: '16px' }}></i>
          <h3 style={{ color: '#666', marginBottom: '8px' }}>Select a conversation</h3>
          <p style={{ color: '#999' }}>Choose a session from the sidebar or start a new chat to begin.</p>
        </div>
      </div>
    );
  }

  return (
    <main className="chat-main">
      <header className="chat-header">
        <div className="chat-header__title">
          <button className="sidebar-toggle-btn" onClick={onToggleSidebar} title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <i className={`fas ${isSidebarCollapsed ? 'fa-chevron-right' : 'fa-chevron-left'}`}></i>
          </button>
          <i className="fas fa-headset"></i> Support Assistant
          <div className="model-selector">
            <select 
              value={selectedModel} 
              onChange={(e) => setSelectedModel(e.target.value)}
              className="model-dropdown"
            >
              {models.map(model => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="chat-header__actions">
          <button className="action-btn" onClick={onBackToWebsite}><i className="fas fa-times"></i></button>
        </div>
      </header>

      <div className="chat-messages">
        {session.messages.map(msg => (
          <div key={msg.id} className={`chat-message chat-message--${msg.type}`}>
            <div className="chat-message__avatar">
              {msg.type === 'bot' ? <i className="fas fa-headset"></i> : <i className="fas fa-user"></i>}
            </div>
            <div className="chat-message__content">
              {editingMessageId === msg.id ? (
                <div className="message-edit-container">
                  <textarea
                    value={editingContent}
                    onChange={(e) => setEditingContent(e.target.value)}
                    onBlur={() => handleEditSave(msg.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.ctrlKey) {
                        handleEditSave(msg.id);
                      } else if (e.key === 'Escape') {
                        handleEditCancel();
                      }
                    }}
                    className="message-edit-input"
                    autoFocus
                  />
                  <div className="message-edit-actions">
                    <button 
                      className="edit-save-btn" 
                      onClick={() => handleEditSave(msg.id)}
                      title="Save (Ctrl+Enter)"
                    >
                      <i className="fas fa-check"></i>
                    </button>
                    <button 
                      className="edit-cancel-btn" 
                      onClick={handleEditCancel}
                      title="Cancel (Esc)"
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {msg.type === 'bot' ? formatMessage(msg.content) : renderMessageContent(msg.content)}
                  {msg.type === 'bot' && (
                    <div className="message-feedback">
                      <button 
                        className={`feedback-btn ${messageFeedback[msg.id]?.liked ? 'active' : ''}`}
                        onClick={() => handleFeedback(msg.id, 'liked')}
                        title="Like"
                      >
                        <i className="fas fa-thumbs-up"></i>
                      </button>
                      <button 
                        className={`feedback-btn ${messageFeedback[msg.id]?.disliked ? 'active' : ''}`}
                        onClick={() => handleFeedback(msg.id, 'disliked')}
                        title="Dislike"
                      >
                        <i className="fas fa-thumbs-down"></i>
                      </button>
                      <button 
                        className={`feedback-btn ${messageFeedback[msg.id]?.copied ? 'active' : ''}`}
                        onClick={() => handleCopy(msg.id)}
                        title="Copy message"
                      >
                        <i className="fas fa-copy"></i>
                      </button>
                    </div>
                  )}
                  {msg.type === 'user' && (
                    <div className="user-message-actions">
                      {msg.edited && <span className="edited-indicator">(edited)</span>}
                      <button 
                        className="edit-btn"
                        onClick={() => handleEditStart(msg.id, msg.content)}
                        title="Edit message"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        {session.isBotThinking && (
          <div className="chat-message chat-message--bot">
            <div className="chat-message__avatar"><i className="fas fa-headset"></i></div>
            <div className="chat-message__content" style={{ fontStyle: 'italic', color: '#423c3c' }}>
              Support Assistant is thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={(e) => { e.preventDefault(); if (inputValue.trim()) sendMessageViaAGUI(inputValue.trim()); }}>
        <button type="button" className="agentic-flow-btn" onClick={() => {}}>
          <i className="fas fa-project-diagram"></i> Agentic Flow
        </button>
        <input value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Type your message here..." />
        <div className="input-attach-buttons" style={{ float: 'right' }}>
          <button type="button" className="attach-btn" onClick={() => fileInputRef.current?.click()} title="Attach file">
            <i className="fas fa-paperclip"></i>
          </button>
          <button type="button" className="attach-btn" onClick={() => imageInputRef.current?.click()} title="Attach image">
            <i className="fas fa-image"></i>
          </button>
          <button type="button" className={`attach-btn ${isRecording ? 'recording' : ''}`} onClick={isRecording ? stopRecording : startRecording} title={isRecording ? 'Stop recording' : 'Record audio'}>
            <i className={`fas ${isRecording ? 'fa-stop' : 'fa-microphone'}`}></i>
          </button>
        </div>
        <button type="submit" className="send-btn"><i className="fas fa-paper-plane"></i></button>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileAttachment}
          style={{ display: 'none' }}
          accept="*/*"
        />
        <input
          ref={imageInputRef}
          type="file"
          onChange={handleImageAttachment}
          style={{ display: 'none' }}
          accept="image/*"
        />
      </form>
    </main>
  );
};

export default ChatWindow;