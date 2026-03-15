import React from 'react';
import { useNavigate } from 'react-router-dom';
import Header from './Header';
import HeroSection from './HeroSection';
import QuickActions from './QuickActions';
import ExploreSection from './ExploreSection';
import HelpSection from './HelpSection';
import Footer from './Footer';
import FloatingChatButton from './FloatingChatButton';

const MainWebsite = () => {
  return (
    <div className="main-website">
      <Header />
      <HeroSection />
      <QuickActions />
      <ExploreSection />
      <HelpSection />
      <Footer />
      <FloatingChatButton />
    </div>
  );
};

export default MainWebsite;
