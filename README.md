# Toyota Financial Services - AI Chat Website

A modern, production-grade React application for Toyota Financial Services featuring a comprehensive main website and an AI-powered chat assistant interface.

## Features

### Main Website
- **Professional Header**: Navigation with "Ask TOYO Assistant" button
- **Hero Section**: Eye-catching banner with call-to-action
- **Quick Actions Cards**: Six interactive service cards
- **Explore Section**: Educational resources and tools
- **Featured Content**: Blog content and promotions
- **Comprehensive Footer**: Links, social media, and resources
- **Responsive Design**: Mobile-friendly layout

### AI Chat Interface
- **Full-Page Chat View**: Professional chat interface inspired by ChatGPT/Perplexity
- **Session Management**: Create, rename, and delete chat sessions
- **Smart Responses**: Contextual bot responses for TFS services
- **Rich Formatting**: Bullet points, sections, and structured responses
- **Typing Indicators**: Visual feedback during bot responses
- **File/Image Upload**: Ready for multimodal interactions

## Technical Implementation

### Architecture
- **React 18** with functional components and hooks
- **React Router** for navigation between main site and chat
- **useReducer** for state management
- **Responsive CSS** with Toyota branding (#dc143c red theme)

### Component Structure
```
src/
├── components/
│   ├── MainWebsite.js      # Main layout wrapper
│   ├── Header.js           # Navigation header
│   ├── HeroSection.js      # Hero banner
│   ├── QuickActions.js     # Service cards
│   ├── ExploreSection.js   # Educational content
│   ├── FeaturedContent.js  # Blog/promotional content
│   ├── HelpSection.js      # FAQ section
│   ├── Footer.js           # Comprehensive footer
│   ├── FloatingChatButton.js # Floating chat launcher
│   ├── ChatPage.js         # Chat interface wrapper
│   ├── Sidebar.js          # Chat session management
│   └── ChatWindow.js       # Main chat interface
├── App.js                  # Router setup
├── index.js               # App entry point
└── index.css              # Global styles
```

### Key Features

#### Chat Functionality
- **Session Persistence**: Multiple chat sessions with unique IDs
- **Smart Naming**: Sessions can be renamed (independent of greeting)
- **Contextual Responses**: Bot responds intelligently to:
  - Financing questions
  - Lease inquiries
  - Payment assistance
  - Insurance and protection plans
  - General TFS services

#### User Experience
- **Two Entry Points**: Header button and floating FAB
- **Smooth Navigation**: Seamless transition between website and chat
- **Professional UI**: Enterprise-grade design with Toyota branding
- **Responsive Layout**: Works on desktop, tablet, and mobile
- **Accessibility**: ARIA labels and semantic HTML

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the development server**
   ```bash
   npm start
   ```

3. **Open your browser**
   Navigate to `http://localhost:3000`

### Build for Production
```bash
npm run build
```

## Design System

### Color Palette
- **Primary Red**: #dc143c (Toyota brand color)
- **Dark Red**: #b8101a (Hover states)
- **Dark Gray**: #1a1a1a (Sidebar)
- **Light Gray**: #f8f9fa (Backgrounds)
- **Text**: #333 (Primary), #666 (Secondary), #ccc (Muted)

### Typography
- **Font Family**: Roboto (Google Fonts)
- **Weights**: 300 (Light), 400 (Regular), 500 (Medium), 700 (Bold)

### Interactive Elements
- **Buttons**: Smooth transitions with hover effects
- **Cards**: Subtle shadows and hover animations
- **Forms**: Focus states with brand color
- **Messages**: Distinct styling for user vs bot messages

## Chat Intelligence

The TOYO Assistant provides intelligent responses based on user queries:

### Response Categories
1. **Financing**: Loan options, requirements, application process
2. **Leasing**: Benefits, comparisons, end-of-lease options
3. **Payments**: Methods, scheduling, assistance programs
4. **Insurance**: Protection plans, coverage options
5. **General**: Service overview and navigation help

### Response Formatting
- **Structured Content**: Bullet points and sections
- **Emoji Integration**: Visual hierarchy with relevant icons
- **Actionable Information**: Clear next steps and options
- **Conversational Tone**: Professional yet approachable

## Browser Support

- Chrome/Chromium (Recommended)
- Firefox
- Safari
- Edge

## Performance

- **Optimized Images**: Unsplash photos with proper sizing
- **Efficient Rendering**: React functional components with hooks
- **Minimal Dependencies**: Core React ecosystem only
- **Responsive Design**: Mobile-first approach

## Future Enhancements

- **Backend Integration**: Connect to real AI services
- **Authentication**: User login and session persistence
- **File Upload**: Document and image processing
- **Voice Support**: Speech-to-text capabilities
- **Analytics**: User interaction tracking

---

**Toyota Financial Services** - Your trusted partner for automotive financing solutions.
