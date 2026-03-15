import React from 'react';
import { useNavigate } from 'react-router-dom';

const FloatingChatButton = () => {
  const navigate = useNavigate();

  const handleChatClick = () => {
    navigate('/chat');
  };

  return (
    <button className="chat-fab" onClick={handleChatClick} aria-label="Open chat assistant">
      <i className="fas fa-headset"></i>
    </button>
  );
};

export default FloatingChatButton;
