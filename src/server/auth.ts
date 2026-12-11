import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });

export const adminAuth = getAuth(adminApp);

const PRIMARY_ADMIN_EMAIL = 'net2outlawzz@gmail.com';

export interface AuthenticatedRequest extends Request {
  user?: DecodedIdToken;
}

export function isAuthorizedAdminToken(decoded: DecodedIdToken): boolean {
  if (!decoded.email || decoded.email_verified !== true) {
    return false;
  }
  const extraAdmins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const allowed = new Set([PRIMARY_ADMIN_EMAIL.toLowerCase(), ...extraAdmins]);
  return allowed.has(decoded.email.toLowerCase());
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!isAuthorizedAdminToken(decoded)) {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}
