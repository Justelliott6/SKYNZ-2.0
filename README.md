# SKYNZ - Creator Command Page Platform

A full-stack web application for creators to build their own command pages, manage multiple streaming platforms, and monetize their content.

## 🚀 Features

- **Creator Profiles** - Build your creator profile with bio, avatar, and social links
- **SKYNZ Pages** - Create custom landing pages with embedded media and platform links
- **Multi-Platform Integration** - Connect YouTube, Spotify, Twitch, Instagram, TikTok, Discord, Patreon, and more
- **Live Chat** - Real-time chat on creator pages using WebSockets
- **Analytics Dashboard** - See page views by calendar day and all-time totals
- **NFT Badges** - Minting is disabled in this beta
- **Responsive Design** - Dark cyberpunk aesthetic with neon accents

## 📁 Project Structure

```
/app
├── /backend          # Node.js Express API server
│   ├── server.js     # Main server file
│   ├── database.sql  # Database schema
│   ├── package.json  # Dependencies
│   └── .env.example  # Environment variables template
├── /frontend         # React web application
│   ├── /src
│   │   ├── App.jsx   # Main app component
│   │   ├── /pages    # Page components
│   │   ├── /components # Reusable components
│   │   ├── /store    # Zustand state management
│   │   └── index.jsx # Entry point
│   ├── package.json
│   └── .env.example
└── README.md
```

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **PostgreSQL** for database
- **Socket.io** for real-time features
- **JWT** for authentication
- **Solana Web3.js** for NFT integration

### Frontend
- **React 18** with React Router
- **Zustand** for state management
- **Tailwind CSS** for styling
- **Chart.js** for analytics
- **Socket.io Client** for real-time chat

## 📋 Prerequisites

- Node.js 20+
- PostgreSQL 12+
- npm or yarn
- Git

## 🚀 Installation

### API and web client

Create a new PostgreSQL database for development. Set DATABASE_URL to that database in backend/.env and set JWT_SECRET to a new, random value of at least 32 characters. Never commit that file. Use PORT=3000 and FRONTEND_URL=http://localhost:3001 for this setup.

```sh
cd backend
npm install
npm run migrate
npm run dev
```

The migration uses DATABASE_URL for both the base tables and the additive page upgrade. It can be rerun. Back up any existing database before upgrading. To run the regression suite, point SKYNZ_TEST_DATABASE_URL at a disposable PostgreSQL database whose name ends with _test and run `node --test tests/creator.test.js` in backend.

In a second terminal from the project root, run

```sh
cd frontend
npm install
PORT=3001 REACT_APP_API_URL=http://127.0.0.1:3000 npm start
```

Open http://localhost:3001. For a single-origin build, leave REACT_APP_API_URL empty, run `npm run build` in frontend and set SKYNZ_WEB_ROOT to the absolute frontend/build directory and SKYNZ_ORIGIN to the full server origin before starting the backend. The server binds to loopback by default. Set SKYNZ_HOST explicitly for another interface. Creator links served by Express include page-specific social metadata. The beta waitlist form needs the same origin or a reverse proxy to POST /api/beta/waitlist. New and repeat signups have the same response. No invitation is sent automatically.

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Create new creator account
- `POST /api/auth/login` - Login creator

### Creator Profile
- `GET /api/creator/profile` - Get creator profile
- `PUT /api/creator/profile` - Update creator profile

### Pages
- `POST /api/pages` - Create new page
- `GET /api/pages` - Get creator's pages
- `GET /api/pages/:handle` - Get public page
- `PUT /api/pages/:pageId` - Update page
- `DELETE /api/pages/:pageId` - Delete page

### Analytics
- `GET /api/analytics/:pageId` - Get page analytics
- `POST /api/analytics/view` - Record page view

### Badges
- `GET /api/badges` - Get creator's badges
- `POST /api/badges/mint` - Returns 501 until enabled

## 🔌 WebSocket Events

### Client → Server
- `join_page` - Join a page's chat room
- `send_message` - Send chat message

### Server → Client
- `new_message` - New chat message received
- `user_joined` - User joined chat
- `user_left` - User left chat

## 🎨 Design System

### Colors
- **Primary**: `#9333ea` (Purple)
- **Secondary**: `#ec4899` (Pink)
- **Accent**: `#06b6d4` (Cyan)
- **Background**: `#000000` (Black)

### Typography
- **Headings**: Space Grotesk
- **Body**: Inter

## 📦 Deployment

### Backend (AWS/Heroku)

```bash
# Build
npm run build

# Deploy
# Push to your hosting platform
```

### Frontend (Vercel/Netlify)

```bash
# Build
npm run build

# Deploy
# Connect your GitHub repo to Vercel/Netlify
```

## 🔐 Security Notes

- Never commit `.env` files
- Always use HTTPS in production
- Rotate JWT secrets regularly
- Use environment variables for all sensitive data
- Implement rate limiting on API endpoints
- Validate all user inputs

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check PostgreSQL is running
psql -U postgres

# Verify DATABASE_URL in .env
```

### Socket.io Connection Error
```bash
# Check CORS settings in server.js
# Ensure frontend URL matches FRONTEND_URL in .env
```

### API Errors
```bash
# Check backend logs
# Verify all API keys are set in .env
# Test endpoints with Postman
```

## 📝 Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://...
PORT=3000
NODE_ENV=development
JWT_SECRET=your-secret
FRONTEND_URL=http://localhost:3000
SPOTIFY_API_KEY=...
YOUTUBE_API_KEY=...
# ... other API keys
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:3000
REACT_APP_SOCKET_URL=http://localhost:3000
```

## 📞 Support

For issues or questions:
1. Check the documentation
2. Review API endpoints
3. Check browser console for errors
4. Check backend logs

## 📄 License

MIT License - Feel free to use this project

## 🙏 Credits

Built with ❤️ for creators

---

**Version**: 1.0.0  
**Last Updated**: 2024  
**Status**: Production Ready
