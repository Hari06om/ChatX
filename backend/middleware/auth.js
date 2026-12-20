import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { COOKIE_NAME, verifyToken } from '../utils/token.js';

export async function protect(req, _res, next) {
  try {
    let token = req.cookies?.[COOKIE_NAME];
    const header = req.headers.authorization;
    if (!token && header?.startsWith('Bearer ')) token = header.slice(7);
    if (!token) throw new ApiError(401, 'Not authenticated');
    const { id } = verifyToken(token);
    const user = await User.findById(id);
    if (!user) throw new ApiError(401, 'User no longer exists');
    req.user = user;
    next();
  } catch (err) {
    next(err instanceof ApiError ? err : new ApiError(401, 'Invalid or expired session'));
  }
}
