import jwt from 'jsonwebtoken';

const cleanToken = (t) => (t && t !== 'null' && t !== 'undefined' ? t : null);

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const headerToken = cleanToken(authHeader && authHeader.split(' ')[1]);
  const cookieToken = cleanToken(req.cookies?.bb_token);

  // Prefer fresh Authorization header token over cookie; fall back to cookie if header is absent
  const token = headerToken || cookieToken;

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const secret = process.env.JWT_SECRET || 'budget-buddy-fallback-jwt-secret-2024';

  jwt.verify(token, secret, (err, user) => {
    if (!err) {
      req.user = user;
      return next();
    }

    // If headerToken failed but a valid cookieToken exists (or vice versa), try the other
    const alternateToken = token === headerToken ? cookieToken : headerToken;
    if (alternateToken) {
      return jwt.verify(alternateToken, secret, (altErr, altUser) => {
        if (altErr) {
          return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = altUser;
        next();
      });
    }

    return res.status(403).json({ error: 'Invalid or expired token' });
  });
};
