import React from 'react';
import { useNavigate } from 'react-router-dom';

const Header = () => {
  const navigate = useNavigate();

  const handleAskAssistant = () => {
    navigate('/chat');
  };

  return (
    <header className="header">
      <div className="header-main">
        <div className="container">
          <div className="header-content">
            <div className="logo">
              <span className="logo-text">TFS</span>
            </div>
            <div className="header-actions">
              <a href="#" className="support-link" onClick={handleAskAssistant}>Support</a>
              <a href="#" className="apply-link">Apply for Credit</a>
              <a href="#" className="login-link">Log In</a>
              <a href="#" className="register-link">Register</a>
              <button className="search-btn" aria-label="Search">
                <i className="fas fa-search"></i>
              </button>
              <a href="#" className="menu-link">Menu</a>
              <button className="mobile-menu-toggle" aria-label="Toggle menu">
                <i className="fas fa-bars"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
