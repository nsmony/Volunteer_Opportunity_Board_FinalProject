const {
  clearAuthCookies,
  rotateRefreshToken,
  setAuthCookies,
  verifyAccessToken
} = require('../modules/accounts/authTokens');

module.exports = async (req, res, next) => {
  try {
    const cookies = req.cookies || {};
    const accessUser = verifyAccessToken(cookies.access_token);
    if (accessUser) {
      req.user = accessUser;
      return next();
    }

    const hasRefreshCookie = typeof cookies.refresh_token === 'string';
    const tokens = await rotateRefreshToken(cookies.refresh_token);
    if (!tokens) {
      if (hasRefreshCookie || typeof cookies.access_token === 'string') {
        clearAuthCookies(res);
      }
      req.user = null;
      return next();
    }

    setAuthCookies(res, tokens);
    req.user = tokens.user;
    next();
  } catch (err) {
    next(err);
  }
};
