import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'dayly_dev_secret_key_change_in_prod';
}

export function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role || 'user' },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = header.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Authentication token missing' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id).select('_id email role name timezone current_weight_kg');
    if (!user) {
      return res.status(401).json({ error: 'User account not found' });
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
      timezone: user.timezone || 'UTC',
      current_weight_kg: user.current_weight_kg || 65,
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}
