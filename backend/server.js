import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { configureAdultAuth } from './adult-auth.js';
import { createServer } from 'http';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import pg from 'pg';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Database connection
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/skynz'
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('Set a unique JWT_SECRET of at least 32 characters in backend/.env');

const hostedAdultAuth = configureAdultAuth(app, pool, JWT_SECRET);
const verifiedCreatorEmails = (process.env.SKYNZ_VERIFIED_CREATOR_EMAILS || '')
  .split(',').map(email => email.trim().toLowerCase()).filter(Boolean);

// ==================== AUTHENTICATION ROUTES ====================

// Register Creator
app.post('/api/auth/register', async (req, res) => {
  if (hostedAdultAuth) return res.status(410).json({ error: 'Use email sign-in.' });
  try {
    const { email, password, name, handle } = req.body;
    
    if (!email || !password || !name || !handle) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if creator exists
    const existingCreator = await pool.query(
      'SELECT * FROM creators WHERE email = $1 OR handle = $2',
      [email, handle]
    );

    if (existingCreator.rows.length > 0) {
      return res.status(400).json({ error: 'Email or handle already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const creatorId = uuidv4();

    // Create creator
    const result = await pool.query(
      `INSERT INTO creators (id, email, password, name, handle, created_at) 
       VALUES ($1, $2, $3, $4, $5, NOW()) 
       RETURNING id, email, name, handle`,
      [creatorId, email, hashedPassword, name, handle]
    );

    // Create JWT token
    const token = jwt.sign(
      { id: result.rows[0].id, email: result.rows[0].email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token,
      creator: result.rows[0]
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login Creator
app.post('/api/auth/login', async (req, res) => {
  if (hostedAdultAuth) return res.status(410).json({ error: 'Use email sign-in.' });
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const result = await pool.query(
      'SELECT * FROM creators WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const creator = result.rows[0];
    const passwordMatch = await bcrypt.compare(password, creator.password);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: creator.id, email: creator.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token,
      creator: {
        id: creator.id,
        email: creator.email,
        name: creator.name,
        handle: creator.handle
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ==================== MIDDLEWARE: VERIFY TOKEN ====================

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded.id || (hostedAdultAuth && decoded.purpose !== 'adult-account') ||
        (!hostedAdultAuth && decoded.purpose && decoded.purpose !== 'adult-account')) {
      return res.status(401).json({ error: 'Invalid account session' });
    }
    req.creatorId = decoded.id;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ==================== CREATOR PROFILE ROUTES ====================

// Get Creator Profile
app.get('/api/creator/profile', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, handle, bio, avatar_url, created_at,
        LOWER(email) = ANY($2::text[]) AS custom_layout_available
       FROM creators WHERE id = $1`,
      [req.creatorId, verifiedCreatorEmails]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update Creator Profile
app.put('/api/creator/profile', verifyToken, async (req, res) => {
  try {
    const { name } = req.body;
    const { bio, avatar_url } = hostedAdultAuth ? {} : req.body;

    const result = await pool.query(
      `UPDATE creators 
       SET name = COALESCE($1, name), bio = COALESCE($2, bio), avatar_url = COALESCE($3, avatar_url)
       WHERE id = $4
       RETURNING id, name, handle, bio, avatar_url`,
      [name, bio, avatar_url, req.creatorId]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Creator-page configuration upgrade. Run backend/creator_page_upgrade.sql once before use.
const normalizePageInput = (body) => {
  const social = body.social_links && typeof body.social_links === 'object' && !Array.isArray(body.social_links) ? body.social_links : {};
  if (body.is_published !== undefined && typeof body.is_published !== 'boolean') {
    return null;
  }
  const links = Object.fromEntries(Object.entries(social).filter(([k,v]) =>
    /^[a-z_]{2,30}$/.test(k) && typeof v === 'string' && v.length <= 500 &&
    (v === '' || /^https?:\/\//i.test(v))
  ));
  return {
    title: String(body.title || '').trim().slice(0,120),
    handle: String(body.handle || '').trim().toLowerCase().replace(/^@/,'').slice(0,50),
    description: String(body.description || '').slice(0,1500),
    platforms: Array.isArray(body.platforms) ? body.platforms.slice(0,30) : [],
    embed_url: String(body.embed_url || '').slice(0,500),
    second_embed_url: String(body.second_embed_url || '').slice(0,500),
    affiliate_link: String(body.affiliate_link || '').slice(0,500),
    social_links: links,
    is_published: body.is_published ?? null,
    use_custom_layout: typeof body.use_custom_layout === 'boolean' ? body.use_custom_layout : null,
    theme: ['emerald','cyan','purple','amber','rose'].includes(body.theme) ? body.theme : 'emerald'
  };
};

// ==================== SKYNZ PAGE ROUTES ====================

// Create SKYNZ Page
app.post('/api/pages', verifyToken, async (req,res) => {
  try {
    const p=normalizePageInput(req.body);
    if (!p || !p.title || !/^[a-z0-9_-]{2,50}$/.test(p.handle)) return res.status(400).json({error:'Valid title and handle required'});
    const result=await pool.query(
      `INSERT INTO pages (id,creator_id,title,handle,description,platforms,embed_url,second_embed_url,affiliate_link,social_links,theme,is_published,use_custom_layout,created_at)
       SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,COALESCE($12, TRUE),
         COALESCE($13, FALSE) AND LOWER(email) = ANY($14::text[]), NOW()
       FROM creators WHERE id = $2 RETURNING *`,
      [uuidv4(),req.creatorId,p.title,p.handle,p.description,JSON.stringify(p.platforms),p.embed_url,p.second_embed_url,p.affiliate_link,JSON.stringify(p.social_links),p.theme,p.is_published,p.use_custom_layout,verifiedCreatorEmails]
    );
    if (!result.rowCount) return res.status(404).json({error:'Creator not found'});
    res.status(201).json({success:true,page:result.rows[0]});
  } catch(error) {
    console.error('Page creation error:',error);
    res.status(error.code==='23505'?409:500).json({error:error.code==='23505'?'Handle already taken':'Failed to create page'});
  }
});

// Get Creator Pages
app.get('/api/pages', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM pages WHERE creator_id = $1 ORDER BY created_at DESC',
      [req.creatorId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Pages fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch pages' });
  }
});

// Private page lookup by ID; ownership enforced.
app.get('/api/pages/id/:pageId',verifyToken,async(req,res)=>{
  try {
    const result=await pool.query('SELECT * FROM pages WHERE id=$1 AND creator_id=$2',[req.params.pageId,req.creatorId]);
    if(!result.rows.length)return res.status(404).json({error:'Page not found'});
    res.json(result.rows[0]);
  }catch(error){console.error(error);res.status(500).json({error:'Unable to load page'});}
});

// Get Single Page by Handle (Public)
app.get('/api/pages/:handle', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.title, p.handle, p.description, p.platforms, p.embed_url, p.second_embed_url,
        p.affiliate_link, p.social_links, p.theme, p.created_at,
        p.use_custom_layout AND LOWER(c.email) = ANY($2::text[]) AS use_custom_layout
       FROM pages p JOIN creators c ON c.id = p.creator_id
       WHERE p.handle = $1 AND p.is_published`,
      [req.params.handle, verifiedCreatorEmails]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Page not found' });
    }

    res.json({ ...result.rows[0], count_page_views: !hostedAdultAuth && process.env.ENABLE_PAGE_VIEW_COUNTS === 'true' });
  } catch (error) {
    console.error('Page fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch page' });
  }
});

// Update Page
app.put('/api/pages/:pageId',verifyToken,async(req,res)=>{
  try {
    const p=normalizePageInput(req.body);
    if (!p || !p.title || !/^[a-z0-9_-]{2,50}$/.test(p.handle)) return res.status(400).json({error:'Valid title and handle required'});
    const result=await pool.query(
      `UPDATE pages SET title=$1,handle=$2,description=$3,platforms=$4,embed_url=$5,
       second_embed_url=$6,affiliate_link=$7,social_links=$8,theme=$9,is_published=COALESCE($12, is_published),
       use_custom_layout=COALESCE($13, use_custom_layout) AND EXISTS (
         SELECT 1 FROM creators WHERE id=$11 AND LOWER(email) = ANY($14::text[])
       ),updated_at=NOW()
       WHERE id=$10 AND creator_id=$11 RETURNING *`,
      [p.title,p.handle,p.description,JSON.stringify(p.platforms),p.embed_url,p.second_embed_url,p.affiliate_link,JSON.stringify(p.social_links),p.theme,req.params.pageId,req.creatorId,p.is_published,p.use_custom_layout,verifiedCreatorEmails]
    );
    if(!result.rows.length)return res.status(404).json({error:'Page not found'});
    res.json(result.rows[0]);
  }catch(error){console.error('Page update error:',error);res.status(error.code==='23505'?409:500).json({error:error.code==='23505'?'Handle already taken':'Failed to update page'});}
});

// Delete Page
app.delete('/api/pages/:pageId', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM pages WHERE id = $1 AND creator_id = $2 RETURNING id',
      [req.params.pageId, req.creatorId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Page not found' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Page deletion error:', error);
    res.status(500).json({ error: 'Failed to delete page' });
  }
});

// ==================== ANALYTICS ROUTES ====================

// Get Page Analytics
app.get('/api/analytics/:pageId', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM analytics 
       WHERE page_id = $1 AND creator_id = $2
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.params.pageId, req.creatorId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Record page view; creator_id must be populated to satisfy analytics schema.
app.post('/api/analytics/view', async (req,res)=>{
  if (hostedAdultAuth || process.env.ENABLE_PAGE_VIEW_COUNTS !== 'true') return res.sendStatus(204);
  try {
    const pageId=String(req.body.pageId||'');
    if(!/^[0-9a-f-]{36}$/i.test(pageId))return res.status(400).json({error:'Invalid page ID'});
    const result=await pool.query(
      `INSERT INTO analytics (id,page_id,creator_id,event_type,created_at)
       SELECT $1,p.id,p.creator_id,'page_view',NOW() FROM pages p WHERE p.id=$2 AND p.is_published RETURNING id`,
      [uuidv4(),pageId]
    );
    if(!result.rows.length)return res.status(404).json({error:'Page not found'});
    res.json({success:true});
  }catch(error){console.error('Analytics view error:',error);res.status(500).json({error:'Unable to record view'});}
});

// ==================== LIVE CHAT WITH SOCKET.IO ====================

const activeSessions = new Map();

io.on('connection', (socket) => {

  // Join page chat room
  socket.on('join_page', async (pageHandle) => {
    if (typeof pageHandle !== 'string' || !/^[a-z0-9_-]{2,50}$/.test(pageHandle)) return;
    try {
      const result = await pool.query('SELECT 1 FROM pages WHERE handle=$1 AND is_published', [pageHandle]);
      if (!result.rowCount || !socket.connected) return;
    } catch (error) {
      console.error('Chat room lookup failed');
      return;
    }
    const previousSession = activeSessions.get(socket.id);
    if (previousSession) socket.leave(`page_${previousSession.pageHandle}`);
    socket.join(`page_${pageHandle}`);
    activeSessions.set(socket.id, { pageHandle, joinedAt: Date.now() });
    
    io.to(`page_${pageHandle}`).emit('user_joined', {
      message: 'User joined the chat',
      timestamp: new Date()
    });
  });

  // Send chat message
  socket.on('send_message', async (data) => {
    try {
      const { pageHandle, username, message } = data || {};
      if (typeof pageHandle !== 'string' || typeof username !== 'string' || typeof message !== 'string') return;
      if (!socket.rooms.has(`page_${pageHandle}`) || !username.trim() || !message.trim() || username.length > 100 || message.length > 1000) return;
      const messageId = uuidv4();

      // Save to database
      const query = hostedAdultAuth
        ? 'SELECT id FROM pages WHERE handle = $1 AND is_published'
        : `INSERT INTO chat_messages (id, page_handle, username, message, created_at)
         SELECT $1, handle, $3, $4, NOW() FROM pages WHERE handle = $2 AND is_published
         RETURNING id`;
      const result = await pool.query(query, hostedAdultAuth ? [pageHandle] : [messageId, pageHandle, username, message]);

      if (!result.rowCount) return;

      // Broadcast to all users in this page
      io.to(`page_${pageHandle}`).emit('new_message', {
        id: messageId,
        username,
        message,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Message send error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    const session = activeSessions.get(socket.id);
    if (session) {
      io.to(`page_${session.pageHandle}`).emit('user_left', {
        message: 'User left the chat',
        timestamp: new Date()
      });
      activeSessions.delete(socket.id);
    }
  });
});

// ==================== NFT BADGE ROUTES ====================

// Get Creator Badges
app.get('/api/badges', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM badges WHERE creator_id = $1',
      [req.creatorId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Badges fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch badges' });
  }
});

// Minting is intentionally disabled until the creator platform is approved and ready.
app.post('/api/badges/mint',verifyToken,(_req,res)=>{
  res.status(501).json({error:'Minting is not enabled. Creator pages work without blockchain.'});
});

// ==================== HEALTH CHECK ====================

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

if (process.env.SERVE_FRONTEND === 'true') {
  const frontendBuild = fileURLToPath(new URL('../frontend/build/', import.meta.url));
  const frontendIndex = fileURLToPath(new URL('../frontend/build/index.html', import.meta.url));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));
  app.use(express.static(frontendBuild));
  app.get('*', (req, res, next) => {
    if (!req.accepts('html')) return next();
    res.sendFile(frontendIndex);
  });
}

// ==================== ERROR HANDLING ====================

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ==================== START SERVER ====================

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  console.log(`🚀 SKYNZ Backend running on port ${PORT}`);
  console.log(`📊 WebSocket server ready for real-time features`);
});

export default app;
