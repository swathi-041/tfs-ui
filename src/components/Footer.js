import React from 'react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-section">
            <h4 style={{ color: '#990000' }}>Toyota Financial Services</h4>
            <h5 style={{ color: '#990000' }}>TFS APPS</h5>
            <div className="app-links">
              <a href="#" className="app-link" style={{ color: '#990000' }}>Available on the App Store</a>
              <a href="#" className="app-link" style={{ color: '#990000' }}>Available on the Play Store</a>
            </div>
          </div>
          <div className="footer-section">
            <h5>FOLLOW TFS</h5>
            <div className="social-links">
              <a href="#" aria-label="Facebook"><i className="fab fa-facebook"></i></a>
              <a href="#" aria-label="Twitter"><i className="fab fa-twitter"></i></a>
              <a href="#" aria-label="Instagram"><i className="fab fa-instagram"></i></a>
            </div>
          </div>
          <div className="footer-section">
            <h5>FOLLOW TOYOTA</h5>
            <div className="social-links">
              <a href="#" aria-label="Facebook"><i className="fab fa-facebook"></i></a>
              <a href="#" aria-label="YouTube"><i className="fab fa-youtube"></i></a>
              <a href="#" aria-label="Instagram"><i className="fab fa-instagram"></i></a>
              <a href="#" aria-label="Twitter"><i className="fab fa-twitter"></i></a>
            </div>
          </div>
          <div className="footer-section">
            <h5>TFS Resources</h5>
            <ul className="footer-links">
              <li><a href="#">Contact Us</a></li>
              <li><a href="#">FAQs</a></li>
              <li><a href="#">Glossary</a></li>
              <li><a href="#">Online Policies & Agreements</a></li>
              <li><a href="#">Online Privacy Policy</a></li>
              <li><a href="#">Data Privacy Request</a></li>
              <li><a href="#">Site Map</a></li>
              <li><a href="#">Accessibility</a></li>
              <li><a href="#">Find a Dealer</a></li>
              <li><a href="#">Apply for Credit</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h5>Toyota Websites</h5>
            <ul className="footer-links">
              <li><a href="#">About TFS</a></li>
              <li><a href="#">Toyota.com</a></li>
              <li><a href="#">Toyota Owners</a></li>
              <li><a href="#">Toyota Certified Used Vehicles</a></li>
              <li><a href="#">Careers</a></li>
              <li><a href="#">Toyota Insurance</a></li>
              <li><a href="#">TFS ThoughtFuel Blog</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h5>Investor Relations</h5>
            <ul className="footer-links">
              <li><a href="#">SEC Filings</a></li>
              <li><a href="#">Sales & Trading</a></li>
              <li><a href="#">IncomeDriver Notes®</a></li>
              <li><a href="#">Unsecured Term Debt</a></li>
              <li><a href="#">Asset-Backed Securities</a></li>
              <li><a href="#">Green Bond Program</a></li>
              <li><a href="#">Company Presentations</a></li>
              <li><a href="#">About Toyota</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>Copyright ©Toyota Financial Services. All rights reserved.</p>
          <p className="legal-text">Toyota Financial Services is a service mark used by Toyota Motor Credit Corporation (TMCC) and Toyota Motor Insurance Services, Inc. (TMIS) and its subsidiaries.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
