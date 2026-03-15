import React, { useState } from 'react';
import logo from './toyota-logo.png';
const Sidebar = ({ 
  sessions, 
  activeSessionId, 
  onSessionSelect, 
  onCreateSession, 
  onDeleteSession, 
  onRenameSession,
  isSidebarCollapsed = false
}) => {
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [deleteConfirmSession, setDeleteConfirmSession] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gpt-4');

  const models = [
    { id: 'gpt-4', name: 'GPT-4' },
    { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
    { id: 'claude-3', name: 'Claude 3' },
    { id: 'gemini-pro', name: 'Gemini Pro' },
    { id: 'llama-2', name: 'Llama 2' },
    { id: 'mistral-7b', name: 'Mistral 7B' }
  ];

  const handleRenameStart = (session) => {
    setEditingSessionId(session.id);
    setEditingName(session.name);
  };

  const handleRenameSubmit = (sessionId) => {
    if (editingName.trim()) {
      onRenameSession(sessionId, editingName.trim());
    }
    setEditingSessionId(null);
    setEditingName('');
  };

  const handleRenameCancel = () => {
    setEditingSessionId(null);
    setEditingName('');
  };

  const handleDeleteClick = (session) => {
    setDeleteConfirmSession(session);
  };

  const handleDeleteConfirm = () => {
    if (deleteConfirmSession) {
      onDeleteSession(deleteConfirmSession.id);
      setDeleteConfirmSession(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteConfirmSession(null);
  };

  return (
    <aside className="sidebar">
      {/* RESTORED HEADER: Logo and Text side-by-side */}
      <div className="sidebar__header">
        <div className="sidebar__brand-container" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: '2px',
          paddingLeft: '4px'
        }}>
          <h2 style={{ whiteSpace: 'nowrap', marginLeft: '0px', marginTop: '4px', maxWidth: '110px' }}>TFS</h2>
        </div>
      </div>
      
      <div className="sidebar__new-chat">
        <button className="new-chat-btn" onClick={onCreateSession}>
          <i className="fas fa-plus"></i>
          {!isSidebarCollapsed && <span> New Chat</span>}
        </button>
      </div>
      
      <nav className="chat-sessions">
        <ul>
          {sessions.map(session => (
            <li key={session.id} className={session.id === activeSessionId ? 'active' : ''}>
              {editingSessionId === session.id ? (
                <div className="session-edit-container">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={() => handleRenameSubmit(session.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRenameSubmit(session.id);
                      if (e.key === 'Escape') handleRenameCancel();
                    }}
                    autoFocus
                  />
                </div>
              ) : (
                /* WRAPPER: Ensures name and icons stay on one line */
                <div className="session-item-wrapper">
                  <a 
                    href="#" 
                    className="session-link"
                    data-tooltip={session.name}
                    onClick={(e) => {
                      e.preventDefault();
                      onSessionSelect(session.id);
                    }}
                  >
                    <i className="fas fa-comment"></i>
                    {!isSidebarCollapsed && <span className="session-name-text">{session.name}</span>}
                  </a>
                  
                  <div className="session-actions">
                    <button 
                      className="rename-session" 
                      onClick={(e) => { e.stopPropagation(); handleRenameStart(session); }}
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button 
                      className="delete-session" 
                      onClick={(e) => { e.stopPropagation(); handleDeleteClick(session); }}
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </nav>
      
      <div className="sidebar__footer">
        <a href="#" onClick={(e) => { e.preventDefault(); setShowSettings(true); }} data-tooltip="Settings">
          <i className="fas fa-cog"></i>
          {!isSidebarCollapsed && <span> Settings</span>}
        </a>
        <a href="#" data-tooltip="Logout">
          <i className="fas fa-sign-out-alt"></i>
          {!isSidebarCollapsed && <span> Logout</span>}
        </a>
      </div>
      
      {showSettings && (
        <div className="settings-modal">
          <div className="settings-backdrop" onClick={() => setShowSettings(false)}></div>
          <div className="settings-dialog">
            <div className="settings-content">
              <h3>Settings</h3>
              <div className="settings-section">
                <label htmlFor="model-select">Select Model:</label>
                <select 
                  id="model-select"
                  value={selectedModel} 
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="settings-model-dropdown"
                >
                  {models.map(model => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="settings-actions">
                <button className="settings-cancel" onClick={() => setShowSettings(false)}>Cancel</button>
                <button className="settings-save" onClick={() => setShowSettings(false)}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {deleteConfirmSession && (
        <div className="delete-confirm-modal">
          <div className="delete-confirm-backdrop" onClick={handleDeleteCancel}></div>
          <div className="delete-confirm-dialog">
            <div className="delete-confirm-content">
              <h3>Delete Chat Session</h3>
              <p>Are you sure you want to delete this chat?</p>
              <div className="delete-confirm-actions">
                <button className="delete-confirm-cancel" onClick={handleDeleteCancel}>Cancel</button>
                <button className="delete-confirm-delete" onClick={handleDeleteConfirm}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;