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
  const [documentProcessing, setDocumentProcessing] = useState({});
  const [documentUrls, setDocumentUrls] = useState({});
  const [documentErrors, setDocumentErrors] = useState({});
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

  const API_BASE_URL = "https://b8y0k5uk26.execute-api.us-east-1.amazonaws.com/prod/chat";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.messages]);

  const sendMessageViaAGUI = async (userMessage) => {
    const originalSessionId = session.id;
    const userMsgId = ++messageIdCounter;

    if (session.messages.length === 1) {
      dispatch({ type: 'AUTO_RENAME_SESSION', payload: { sessionId: originalSessionId, content: userMessage } });
    }

    onSendMessage({
      targetSessionId: originalSessionId,
      message: { id: userMsgId, type: 'user', content: userMessage, timestamp: new Date() }
    });

    dispatch({ type: 'SET_BOT_THINKING', payload: { sessionId: originalSessionId, isThinking: true } });
    setInputValue('');

    try {
      const payload = {
        message: userMessage,
        sessionId: `session-${originalSessionId}`
      };

      const t0 = performance.now();
      console.log("🟢 [Frontend] Send clicked at:", t0.toFixed(2), "ms");

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const t1 = performance.now();
      console.log("🟡 [Frontend] Response headers received:", (t1 - t0).toFixed(2), "ms");

      const data = await response.json();

      const t2 = performance.now();
      console.log("🟣 [Frontend] Response body parsed:", (t2 - t1).toFixed(2), "ms");
      console.log("🚀 [Frontend] TOTAL END-TO-END TIME:", (t2 - t0).toFixed(2), "ms");

      dispatch({
        type: 'SET_BOT_THINKING',
        payload: { sessionId: originalSessionId, isThinking: false }
      });

      const botMessageId = ++messageIdCounter;

      // Check if the response indicates document generation
      const isDocumentGeneration = data.reply.toLowerCase().includes('document') || 
                                   data.reply.toLowerCase().includes('pdf') ||
                                   data.reply.toLowerCase().includes('form') ||
                                   data.reply.toLowerCase().includes('filling') ||
                                   data.reply.toLowerCase().includes('generate');

      // Check if the response contains immediate document URL
      const hrefMatch = data.reply.match(/href="([^"]+)"/);
      const linkTextMatch = data.reply.match(/<a[^>]*>([^<]+)<\/a>/);
      
      if (hrefMatch && hrefMatch[1]) {
        // This is a document download response - create structured content
        const documentMessage = {
          id: botMessageId,
          type: 'bot',
          content: JSON.stringify({
            type: 'document',
            message: data.reply.replace(/<a[^>]*>.*?<\/a>/, '').trim(), // Remove HTML link from message
            url: hrefMatch[1],
            linkText: linkTextMatch ? linkTextMatch[1] : 'Download PDF'
          }),
          timestamp: new Date(),
          sources: data.sources || []
        };

        onSendMessage({
          targetSessionId: originalSessionId,
          message: documentMessage
        });
      } else if (isDocumentGeneration) {
        // This is a document generation request - show immediate processing button
        const processingMessage = {
          id: botMessageId,
          type: 'bot',
          content: JSON.stringify({
            type: 'document-processing',
            message: data.reply,
            sessionId: `session-${originalSessionId}`
          }),
          timestamp: new Date(),
          sources: data.sources || []
        };

        onSendMessage({
          targetSessionId: originalSessionId,
          message: processingMessage
        });

        // Start polling for document availability
        setDocumentProcessing(prev => ({
          ...prev,
          [botMessageId]: true
        }));
        
        pollDocumentAvailability(botMessageId, `session-${originalSessionId}`);
      } else {
        // Regular text response
        onSendMessage({
          targetSessionId: originalSessionId,
          message: {
            id: botMessageId,
            type: 'bot',
            content: data.reply,
            timestamp: new Date(),
            sources: data.sources || []
          }
        });
      }

    } catch (err) {
      console.error('[ERROR] Fetch error:', err);
      dispatch({
        type: 'SET_BOT_THINKING',
        payload: { sessionId: originalSessionId, isThinking: false }
      });
    }
  };

  const pollDocumentAvailability = async (messageId, sessionId) => {
    let retries = 0;
    const maxRetries = 10;
    const interval = 3000;

    const poll = async () => {
      if (retries >= maxRetries) {
        setDocumentErrors(prev => ({
          ...prev,
          [messageId]: "Failed to generate the document. Please try again later."
        }));
        setDocumentProcessing(prev => ({
          ...prev,
          [messageId]: false
        }));
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/get-document/${sessionId}`);
        const data = await response.json();

        if (data.documentUrl) {
          setDocumentUrls(prev => ({
            ...prev,
            [messageId]: data.documentUrl
          }));
          setDocumentProcessing(prev => ({
            ...prev,
            [messageId]: false
          }));
        } else {
          retries++;
          setTimeout(poll, interval);
        }
      } catch (err) {
        console.error('Polling error:', err);
        retries++;
        setTimeout(poll, interval);
      }
    };

    poll();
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

  const handleDownloadServerLog = async () => {
    try {
      const res = await fetch('/download/server_log');
      if (!res.ok) throw new Error('Failed to fetch server log');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'server_log.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
      alert('Failed to download server log.');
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
      setMessageFeedback(prev => ({
        ...prev,
        [messageId]: {
          liked: !currentFeedback.liked,
          disliked: false,
          copied: currentFeedback.copied || false
        }
      }));
    } else if (feedbackType === 'disliked') {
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
        setMessageFeedback(prev => ({
          ...prev,
          [messageId]: { ...prev[messageId], copied: true }
        }));
        setTimeout(() => {
          setMessageFeedback(prev => ({
            ...prev,
            [messageId]: { ...prev[messageId], copied: false }
          }));
        }, 2000);
      } catch (err) {
        console.error('Failed to copy text: ', err);
        const textArea = document.createElement('textarea');
        textArea.value = message.content;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setMessageFeedback(prev => ({
          ...prev,
          [messageId]: { ...prev[messageId], copied: true }
        }));
        setTimeout(() => {
          setMessageFeedback(prev => ({
            ...prev,
            [messageId]: { ...prev[messageId], copied: false }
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
      sendMessageViaAGUI(editingContent.trim());
    }
    setEditingMessageId(null);
    setEditingContent('');
  };

  const handleEditCancel = () => {
    setEditingMessageId(null);
    setEditingContent('');
  };

  const cleanContent = (text) => {
    if (typeof text !== 'string') {
      return '';
    }
    return text
      .replace(/<[^>]*>/g, '')
      .replace(/^\s*-\s+/gm, '• ')
      .trim();
  };

  const formatMessage = (content) => {
    if (typeof content !== "string") {
      return <div style={{ color: "red" }}>⚠️ Invalid message format</div>;
    }

    // Detect download link from agent
    const linkMatch = content.match(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/);

    if (linkMatch) {
      const downloadUrl = linkMatch[1];
      const linkText = linkMatch[2] || "Download";

      const cleanedContent = content.replace(linkMatch[0], "").trim();

      return (
        <>
          {cleanedContent && (
            <div style={{ marginBottom: "8px" }}>
              {cleanedContent}
            </div>
          )}

          <button
            onClick={() => window.open(downloadUrl, "_blank")}
            style={{
              marginTop: "10px",
              padding: "10px 18px",
              background: "#1f73b7",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "600"
            }}
          >
            📄 Download PDF
          </button>
        </>
      );
    }

    // normal text formatting if no download link
    const cleanedContent = cleanContent(content);
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    return (
      <>
        {cleanedContent.split("\n").map((line, index) => {
          if (!line.trim()) {
            return <div key={index} style={{ marginBottom: "8px" }}></div>;
          }

          const parts = line.split(urlRegex);

          return (
            <div key={index} style={{ marginBottom: "4px", lineHeight: "1.5" }}>
              {parts.map((part, i) =>
                part.match(urlRegex) ? (
                  <a
                    key={i}
                    href={part}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "#0066cc",
                      textDecoration: "underline",
                      wordBreak: "break-all"
                    }}
                  >
                    {part}
                  </a>
                ) : (
                  part
                )
              )}
            </div>
          );
        })}
      </>
    );
  };

  const renderMessageContent = (content) => {
    try {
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
      } else if (parsedContent.type === 'document' && parsedContent.url) {
        // Render the document download button if the URL exists
        return (
          <div className="document-attachment" style={{ marginBottom: '12px' }}>
            {parsedContent.message && (
              <div style={{ marginBottom: '8px' }}>
                {parsedContent.message}
              </div>
            )}
            <button
              onClick={() => window.open(parsedContent.url, '_blank')}
              style={{
                marginTop: '10px',
                padding: '10px 18px',
                background: '#1f73b7',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '0.9em'
              }}
            >
              📄 {parsedContent.linkText || 'Download PDF'}
            </button>
          </div>
        );
      } else if (parsedContent.type === 'document-processing') {
        // Render processing state with dynamic button
        const messageId = session.messages.find(msg => msg.content === content)?.id;
        const isProcessing = documentProcessing[messageId];
        const docUrl = documentUrls[messageId];
        const error = documentErrors[messageId];

        return (
          <div className="document-attachment" style={{ marginBottom: '12px' }}>
            {parsedContent.message && (
              <div style={{ marginBottom: '8px' }}>
                {parsedContent.message}
              </div>
            )}
            
            {error ? (
              <div style={{ color: '#d32f2f', fontSize: '0.9em', marginTop: '8px' }}>
                ❌ {error}
              </div>
            ) : docUrl ? (
              <button
                onClick={() => window.open(docUrl, '_blank')}
                style={{
                  marginTop: '10px',
                  padding: '10px 18px',
                  background: '#4caf50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.9em'
                }}
              >
                📄 Download PDF
              </button>
            ) : (
              <button
                disabled
                style={{
                  marginTop: '10px',
                  padding: '10px 18px',
                  background: '#9e9e9e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'not-allowed',
                  fontWeight: '600',
                  fontSize: '0.9em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <span style={{
                  display: 'inline-block',
                  width: '12px',
                  height: '12px',
                  border: '2px solid #ffffff',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></span>
                {isProcessing ? 'Processing...' : 'Preparing document...'}
              </button>
            )}
          </div>
        );
      }
    } catch (e) {
      // If it's not JSON or there's an error, fall back to normal text message handling
    }

    return formatMessage(content); // Fallback if not a document type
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

                  {msg.type === 'bot' && msg.sources && msg.sources.length > 0 && (
                    <div className="message-sources" style={{
                      marginTop: '12px',
                      paddingTop: '12px',
                      borderTop: '1px solid #e0e0e0',
                      fontSize: '0.9em'
                    }}>
                      <div style={{
                        fontSize: '0.85em',
                        fontWeight: '600',
                        color: '#666',
                        marginBottom: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <i className="fas fa-book"></i> Sources
                      </div>
                      <ul style={{ listStyle: 'none', padding: '0', margin: '0' }}>
                        {msg.sources.map((source, idx) => (
                          <li key={idx} style={{ marginBottom: '8px' }}>
                            {source.url ? (
                              <a
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  color: '#0066cc',
                                  textDecoration: 'none',
                                  fontSize: '0.95em',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}
                              >
                                <i className="fas fa-external-link-alt" style={{ fontSize: '0.8em' }}></i>
                                {source.title || source.url}
                              </a>
                            ) : (
                              <span style={{ fontSize: '0.95em', color: '#333' }}>
                                {source.title || 'Source'}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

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

      <form
        className="chat-input-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (inputValue.trim()) sendMessageViaAGUI(inputValue.trim());
        }}
      >
        <button type="button" className="agentic-flow-btn" onClick={handleDownloadServerLog}>
          <i className="fas fa-project-diagram"></i> Agentic Flow
        </button>
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Type your message here..."
        />
        <div className="input-attach-buttons" style={{ float: 'right' }}>
          <button type="button" className="attach-btn" onClick={() => fileInputRef.current?.click()} title="Attach file">
            <i className="fas fa-paperclip"></i>
          </button>
          <button type="button" className="attach-btn" onClick={() => imageInputRef.current?.click()} title="Attach image">
            <i className="fas fa-image"></i>
          </button>
          <button
            type="button"
            className={`attach-btn ${isRecording ? 'recording' : ''}`}
            onClick={isRecording ? stopRecording : startRecording}
            title={isRecording ? 'Stop recording' : 'Record audio'}
          >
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
