import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

export function configureAdultAuth(app, pool, secret) {
  const hosted = process.env.SERVE_FRONTEND === 'true' || process.env.ADULT_SIGNUP_REQUIRED === 'true';
  const { PUBLIC_APP_URL, RESEND_API_KEY, SIGN_IN_FROM, STRIPE_IDENTITY_SECRET, STRIPE_IDENTITY_RESULTS_KEY } = process.env;
  const ready = hosted && Boolean(
    PUBLIC_APP_URL?.startsWith('https://') && RESEND_API_KEY && SIGN_IN_FROM &&
    /^(sk|rk)_live_/.test(STRIPE_IDENTITY_SECRET || '') && STRIPE_IDENTITY_RESULTS_KEY?.startsWith('rk_live_')
  );
  const hmac = (value) => createHmac('sha256', secret).update(value).digest('hex');
  const normalizeEmail = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';
  const validEmail = (email) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const account = async (email) => (await pool.query(
    'SELECT id, email, name, handle FROM creators WHERE LOWER(email) = $1 AND adult_verified',
    [email]
  )).rows[0];
  const signIn = (res, creator) => res.json({
    token: jwt.sign({ id: creator.id, purpose: 'adult-account' }, secret, { expiresIn: '7d' }),
    creator
  });

  const route = (path, handler) => app.post('/api/adult-auth/' + path, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!ready) return res.status(503).json({ error: 'Adult signup is awaiting provider setup.' });
    try {
      await handler(req, res);
    } catch {
      res.status(503).json({ error: 'Sign-in is temporarily unavailable. Try again shortly.' });
    }
  });

  const proof = (req) => {
    try {
      const token = jwt.verify(req.body.proof, secret);
      return token.purpose === 'adult-enrollment' ? token : null;
    } catch {
      return null;
    }
  };

  const stripe = async (path, params, idempotencyKey, key = STRIPE_IDENTITY_SECRET) => {
    const headers = { Authorization: 'Bearer ' + key };
    if (params) headers['Content-Type'] = 'application/x-www-form-urlencoded';
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    const response = await fetch('https://api.stripe.com/v1/identity/verification_sessions' + path, {
      method: params ? 'POST' : 'GET',
      headers,
      body: params ? new URLSearchParams(params) : undefined,
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error('Identity provider unavailable');
    return response.json();
  };

  app.get('/api/adult-auth/config', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ hosted, ready });
  });

  route('email', async (req, res) => {
    const email = normalizeEmail(req.body.email);
    if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });

    const code = randomBytes(10).toString('hex');
    const emailDigest = hmac('email:' + email);
    const codeDigest = hmac('code:' + email + ':' + code);
    await pool.query('DELETE FROM email_sign_in_codes WHERE expires_at <= NOW()');
    const issued = await pool.query(
      `INSERT INTO email_sign_in_codes (email_digest, code_digest, expires_at)
       VALUES ($1,$2,NOW() + INTERVAL '15 minutes')
       ON CONFLICT (email_digest) DO UPDATE SET code_digest = EXCLUDED.code_digest,
         expires_at = EXCLUDED.expires_at, sent_at = NOW()
       WHERE email_sign_in_codes.sent_at <= NOW() - INTERVAL '1 minute'
       RETURNING email_digest`,
      [emailDigest, codeDigest]
    );
    if (!issued.rowCount) return res.sendStatus(204);

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: SIGN_IN_FROM,
          to: [email],
          subject: 'Your SKYNZ sign-in code',
          text: 'Enter this one-time code in SKYNZ: ' + code + '\nIt expires in 15 minutes.'
        }),
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) throw new Error('Email provider unavailable');
    } catch (error) {
      await pool.query('DELETE FROM email_sign_in_codes WHERE email_digest=$1 AND code_digest=$2', [emailDigest, codeDigest]);
      throw error;
    }
    res.sendStatus(204);
  });

  route('confirm', async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const code = typeof req.body.code === 'string' ? req.body.code.trim().toLowerCase() : '';
    if (!validEmail(email) || !/^[a-f0-9]{20}$/.test(code)) {
      return res.status(400).json({ error: 'Enter your email and the code from SKYNZ.' });
    }
    const consumed = await pool.query(
      `DELETE FROM email_sign_in_codes WHERE email_digest=$1 AND code_digest=$2
       AND expires_at > NOW() RETURNING email_digest`,
      [hmac('email:' + email), hmac('code:' + email + ':' + code)]
    );
    if (!consumed.rowCount) return res.status(401).json({ error: 'That code is invalid or expired.' });

    const creator = await account(email);
    if (creator) return signIn(res, creator);
    res.json({ proof: jwt.sign({ email, purpose: 'adult-enrollment', jti: randomUUID() }, secret, { expiresIn: '2h' }) });
  });

  route('age/start', async (req, res) => {
    const enrollment = proof(req);
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!enrollment) return res.status(401).json({ error: 'Verify your email again.' });
    if (!name || name.length > 120) return res.status(400).json({ error: 'Enter your name.' });
    const session = await stripe('', {
      type: 'document',
      return_url: new URL('/register', PUBLIC_APP_URL).href,
      'options[document][require_matching_selfie]': 'true',
      'metadata[enrollment]': hmac('enrollment:' + enrollment.jti)
    }, 'skynz-' + enrollment.jti);
    if (!session.url) return res.status(409).json({ error: 'Use Check verification to continue.' });
    res.json({ url: session.url, ticket: jwt.sign({
      purpose: 'adult-verification',
      jti: enrollment.jti,
      sessionId: session.id,
      name
    }, secret, { expiresIn: '2h' }) });
  });

  route('age/finish', async (req, res) => {
    const enrollment = proof(req);
    let ticket;
    try { ticket = jwt.verify(req.body.ticket, secret); } catch { /* invalid or expired */ }
    if (!enrollment || ticket?.purpose !== 'adult-verification' || ticket.jti !== enrollment.jti) {
      return res.status(401).json({ error: 'Verify your email again.' });
    }
    const existing = await account(enrollment.email);
    if (existing) return signIn(res, existing);

    const sessionPath = '/' + encodeURIComponent(ticket.sessionId);
    const session = await stripe(sessionPath + '?expand%5B%5D=verified_outputs.dob', undefined, undefined, STRIPE_IDENTITY_RESULTS_KEY);
    if (!session.livemode || session.metadata?.enrollment !== hmac('enrollment:' + enrollment.jti)) {
      return res.status(403).json({ error: 'Unable to verify adult eligibility.' });
    }
    if (session.status !== 'verified') {
      return res.status(409).json({ error: 'Age verification is incomplete. Finish it with Stripe and check again.' });
    }

    const dob = session.verified_outputs?.dob;
    const now = new Date();
    const date = dob && new Date(Date.UTC(dob.year, dob.month - 1, dob.day));
    const cutoff = (now.getUTCFullYear() - 18) * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate();
    const adult = date && date.getUTCFullYear() === dob.year && date.getUTCMonth() + 1 === dob.month &&
      date.getUTCDate() === dob.day && dob.year * 10000 + dob.month * 100 + dob.day <= cutoff;
    const redact = () => stripe(sessionPath + '/redact', {}, 'skynz-redact-' + ticket.sessionId);
    if (!adult) {
      await redact();
      return res.status(403).json({ error: 'SKYNZ accounts require verified eligibility at age 18 or older.' });
    }

    const id = randomUUID();
    const result = await pool.query(
      `INSERT INTO creators (id, email, name, handle, adult_verified)
       VALUES ($1,$2,$3,$4,TRUE)
       ON CONFLICT (email) DO UPDATE SET adult_verified=TRUE, name=EXCLUDED.name, password=NULL
       RETURNING id, email, name, handle`,
      [id, enrollment.email, ticket.name, 'creator-' + id]
    );
    await redact().catch(() => console.error('Identity redaction request failed'));
    signIn(res, result.rows[0]);
  });

  return hosted;
}
