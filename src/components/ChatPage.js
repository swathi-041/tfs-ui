import React, { useReducer, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import ChatWindow from './ChatWindow';
import './ChatPage.css';

// 1. Precise Recovery: Ensures Date objects are restored and activeSessionId persists
const getSavedState = () => {
  const saved = localStorage.getItem('tfs_chat_state');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      parsed.sessions.forEach(session => {
        session.messages.forEach(msg => {
          msg.timestamp = new Date(msg.timestamp); // Restore Date objects
        });
      });
      return parsed;
    } catch (e) {
      console.error("State recovery failed", e);
    }
  }
  const firstId = Date.now();
  return {
    sessions: [{
      id: firstId,
      name: 'New Session 1',
      isBotThinking: false,
      messages: [{
        id: `init-${firstId}`,
        type: 'bot',
        content: "Hi 👋 I'm your TFS Assistant. How can I help you today?",
        timestamp: new Date()
      }]
    }],
    activeSessionId: firstId
  };
};

function chatReducer(state, action) {
  switch (action.type) {
    case 'CREATE_SESSION':
      const newId = Date.now();
      return {
        ...state,
        sessions: [...state.sessions, {
          id: newId,
          name: `New Session ${state.sessions.length + 1}`,
          isBotThinking: false,
          messages: [{
            id: `init-${newId}`,
            type: 'bot',
            content: "Hi 👋 I'm your TFS Assistant. How can I help you today?",
            timestamp: new Date()
          }]
        }],
        activeSessionId: newId
      };

    case 'SET_BOT_THINKING':
      return {
        ...state,
        sessions: state.sessions.map(s => 
          s.id === action.payload.sessionId ? { ...s, isBotThinking: action.payload.isThinking } : s
        )
      };

    case 'ADD_MESSAGE':
      return {
        ...state,
        sessions: state.sessions.map(session => {
          // STRICT ISOLATION: Only update the session targeted by the message
          if (session.id === action.payload.targetSessionId) {
            const existingMsgIndex = session.messages.findIndex(m => m.id === action.payload.message.id);
            if (existingMsgIndex !== -1) {
              const updatedMessages = [...session.messages];
              updatedMessages[existingMsgIndex] = action.payload.message;
              return { ...session, messages: updatedMessages };
            }
            return { ...session, messages: [...session.messages, action.payload.message] };
          }
          return session;
        })
      };

    case 'AUTO_RENAME_SESSION':
      return {
        ...state,
        sessions: state.sessions.map(s => {
          if (s.id === action.payload.sessionId && s.name.startsWith('New Session')) {
            const cleanName = action.payload.content.substring(0, 25).trim() + "...";
            return { ...s, name: cleanName };
          }
          return s;
        })
      };

    case 'SET_ACTIVE_SESSION':
      return { ...state, activeSessionId: action.payload };

    case 'DELETE_SESSION':
      const filtered = state.sessions.filter(s => s.id !== action.payload);
      return { ...state, sessions: filtered, activeSessionId: filtered[0]?.id || null };

    case 'RENAME_SESSION':
      return {
        ...state,
        sessions: state.sessions.map(s => s.id === action.payload.sessionId ? { ...s, name: action.payload.newName } : s)
      };

    case 'CLEAR_ALL_SESSIONS':
      return { sessions: [], activeSessionId: null };

    default:
      return state;
  }
}

const ChatPage = () => {
  const [state, dispatch] = useReducer(chatReducer, getSavedState());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem('tfs_chat_state', JSON.stringify(state));
  }, [state]);

  const activeSession = state.sessions.find(s => s.id === state.activeSessionId);

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  return (
    <div className={`chat-page ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        sessions={state.sessions}
        activeSessionId={state.activeSessionId}
        onSessionSelect={(id) => dispatch({ type: 'SET_ACTIVE_SESSION', payload: id })}
        onCreateSession={() => dispatch({ type: 'CREATE_SESSION' })}
        onDeleteSession={(id) => dispatch({ type: 'DELETE_SESSION', payload: id })}
        onRenameSession={(id, name) => dispatch({ type: 'RENAME_SESSION', payload: { sessionId: id, newName: name } })}
        isSidebarCollapsed={isSidebarCollapsed}
      />
      <ChatWindow
        session={activeSession}
        dispatch={dispatch}
        onSendMessage={(payload) => dispatch({ type: 'ADD_MESSAGE', payload })}
        onBackToWebsite={() => navigate('/')}
        onToggleSidebar={toggleSidebar}
        isSidebarCollapsed={isSidebarCollapsed}
      />
    </div>
  );
};

export default ChatPage;