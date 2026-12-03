const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../../db');

const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';
const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';
const ACCESS_MAX_AGE = 15 * 60 * 1000;
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const ISSUER = 'volunteer-opportunity-board';
const AUDIENCE = 'volunteer-opportunity-board-web';

function getSecret(name) {
  const secret = process.env[name];
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error(`${name} must be set to at least 32 characters.`);
  }
  return secret;
}

function signAccessToken(user) {
  return jwt.sign(
    { tokenType: 'access', username: user.username, email: user.email },
    getSecret('ACCESS_TOKEN_SECRET'),
    {
      algorithm: 'HS256',
      audience: AUDIENCE,
      expiresIn: ACCESS_TTL,
      issuer: ISSUER,
      subject: String(user.id)
    }
  );
}

function createRefreshToken(userId) {
  return jwt.sign(
    { tokenType: 'refresh' },
    getSecret('REFRESH_TOKEN_SECRET'),
    {
      algorithm: 'HS256',
      audience: AUDIENCE,
      expiresIn: REFRESH_TTL,
      issuer: ISSUER,
      jwtid: crypto.randomBytes(16).toString('hex'),
      subject: String(userId)
    }
  );
}

function verifyToken(token, secretName, tokenType) {
  if (typeof token !== 'string' || !token) return null;

  const secret = getSecret(secretName);
  let payload;
  try {
    payload = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      audience: AUDIENCE,
      issuer: ISSUER
    });
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) return null;
    throw err;
  }

  const userId = Number(payload.sub);
  if (payload.tokenType !== tokenType || !Number.isSafeInteger(userId) || userId < 1) {
    return null;
  }

  if (tokenType === 'access') {
    if (typeof payload.username !== 'string' || typeof payload.email !== 'string') {
      return null;
    }
    return { id: userId, username: payload.username, email: payload.email };
  }

  if (typeof payload.jti !== 'string' || !Number.isSafeInteger(payload.exp)) {
    return null;
  }
  return { id: userId, expiresAt: payload.exp };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function createTokenPair(user) {
  return {
    user,
    accessToken: signAccessToken(user),
    refreshToken: createRefreshToken(user.id)
  };
}

function refreshExpiry(refreshToken) {
  const payload = jwt.decode(refreshToken);
  if (!payload || !Number.isSafeInteger(payload.exp)) {
    throw new Error('Could not determine refresh token expiry.');
  }
  return payload.exp;
}

async function storeRefreshToken(connection, userId, refreshToken) {
  await connection.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [userId, hashToken(refreshToken), refreshExpiry(refreshToken)]
  );
}

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge
  };
}

function setAuthCookies(res, tokens) {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, cookieOptions(ACCESS_MAX_AGE));
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, cookieOptions(REFRESH_MAX_AGE));
}

function clearAuthCookies(res) {
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
  };
  res.clearCookie(ACCESS_COOKIE, options);
  res.clearCookie(REFRESH_COOKIE, options);
}

async function issueTokens(user, res) {
  const tokens = createTokenPair(user);
  await storeRefreshToken(db, user.id, tokens.refreshToken);
  setAuthCookies(res, tokens);
}

async function rotateRefreshToken(refreshToken) {
  const claims = verifyToken(refreshToken, 'REFRESH_TOKEN_SECRET', 'refresh');
  if (!claims) return null;

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT id, user_id, expires_at, revoked_at
         FROM refresh_tokens
        WHERE token_hash = ?
        FOR UPDATE`,
      [hashToken(refreshToken)]
    );
    const stored = rows[0];
    if (!stored ||
        stored.user_id !== claims.id ||
        stored.revoked_at !== null ||
        Number(stored.expires_at) <= Math.floor(Date.now() / 1000)) {
      await connection.rollback();
      return null;
    }

    const [users] = await connection.query(
      'SELECT id, username, email FROM users WHERE id = ? LIMIT 1',
      [claims.id]
    );
    const account = users[0];
    if (!account) {
      await connection.rollback();
      return null;
    }

    const user = { id: account.id, username: account.username, email: account.email };
    const tokens = createTokenPair(user);
    await connection.query(
      'UPDATE refresh_tokens SET revoked_at = UTC_TIMESTAMP() WHERE id = ? AND revoked_at IS NULL',
      [stored.id]
    );
    await storeRefreshToken(connection, user.id, tokens.refreshToken);
    await connection.commit();
    return tokens;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function revokeRefreshToken(refreshToken) {
  if (typeof refreshToken !== 'string' || !refreshToken) return;
  await db.query(
    'UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, UTC_TIMESTAMP()) WHERE token_hash = ?',
    [hashToken(refreshToken)]
  );
}

module.exports = {
  clearAuthCookies,
  issueTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  setAuthCookies,
  verifyAccessToken: (token) => verifyToken(token, 'ACCESS_TOKEN_SECRET', 'access')
};
