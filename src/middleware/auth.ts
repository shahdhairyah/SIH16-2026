import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { auditLogs, users } from '../db/schema.ts';

export type UserRole =
  | 'national_super_admin'
  | 'central_ministry_officer'
  | 'state_admin'
  | 'district_collector'
  | 'implementing_agency'
  | 'field_officer'
  | 'finance_officer'
  | 'rr_officer'
  | 'citizen'
  | 'auditor';

export const ALL_ROLES: UserRole[] = [
  'national_super_admin',
  'central_ministry_officer',
  'state_admin',
  'district_collector',
  'implementing_agency',
  'field_officer',
  'finance_officer',
  'rr_officer',
  'citizen',
  'auditor',
];

const INITIAL_ADMIN_EMAILS = new Set(['sdhairyah@gmail.com']);

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  designation: string | null;
  stateScope: string | null;
  districtScope: string | null;
  isActive: boolean;
  isVerified: boolean;
  preferredLanguage: string;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: DbUser;
}

export async function upsertAuthUser(decoded: DecodedIdToken): Promise<DbUser> {
  const email = (decoded.email ?? '').toLowerCase();
  const fullName = decoded.name || email.split('@')[0] || 'BHU-NEXA User';
  const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);

  if (existing.length > 0) {
    const row = existing[0];
    if (INITIAL_ADMIN_EMAILS.has(email) && row.role !== 'national_super_admin') {
      const [promoted] = await db
        .update(users)
        .set({ role: 'national_super_admin', isVerified: true, designation: 'National Super Admin', updatedAt: new Date() })
        .where(eq(users.id, row.id))
        .returning();
      return promoted as unknown as DbUser;
    }
    return row as unknown as DbUser;
  }

  // Never allow public registration to self-assign privileged roles; only verified initial owner gets super admin
  const initialRole: UserRole = INITIAL_ADMIN_EMAILS.has(email) ? 'national_super_admin' : 'citizen';
  const designation = initialRole === 'national_super_admin' ? 'National Super Admin' : 'Registered Citizen / Landowner';

  const [created] = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      fullName,
      role: initialRole,
      designation,
      isActive: true,
      isVerified: initialRole === 'national_super_admin',
      preferredLanguage: 'en',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email, fullName, updatedAt: new Date() },
    })
    .returning();

  return created as unknown as DbUser;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const dbUser = await upsertAuthUser(decoded);
    if (!dbUser.isActive) {
      res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
      return;
    }
    req.dbUser = dbUser;
    next();
  } catch (err) {
    console.error('Firebase token verification error:', err);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        req.firebaseUser = decoded;
        req.dbUser = await upsertAuthUser(decoded);
      } catch {
        // Ignore invalid optional token on public routes
      }
    }
  }
  next();
};

export function requireRoles(allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.dbUser.role === 'national_super_admin' || allowedRoles.includes(req.dbUser.role)) {
      next();
      return;
    }
    res.status(403).json({
      error: `Access restricted. Required role: ${allowedRoles.join(', ')}. Current role: ${req.dbUser.role}.`,
    });
  };
}

export async function recordAudit(params: {
  user?: DbUser;
  action: string;
  entityType: string;
  entityId: string | number;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUid: params.user?.uid ?? 'anonymous',
      actorEmail: params.user?.email ?? 'anonymous@public',
      actorRole: params.user?.role ?? 'public',
      action: params.action,
      entityType: params.entityType,
      entityId: String(params.entityId),
      summary: params.summary,
      metadataJson: params.metadata ?? null,
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

// Simple per-IP / per-user in-memory rate limiter for AI and mutation endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const key = `${req.dbUser?.uid ?? req.ip ?? 'anon'}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait briefly before trying again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}
