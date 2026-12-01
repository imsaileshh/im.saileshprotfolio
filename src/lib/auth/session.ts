import { cookies } from 'next/headers';
import { prisma } from '@/lib/database/prisma';
import crypto from 'crypto';

const SESSION_COOKIE_NAME = 'sailesh_portfolio_session';
const SESSION_EXPIRY_DAYS = 30;
const SESSION_CACHE_TTL_MS = 20_000;

type VerifiedSessionResult = {
  session: {
    id: string;
    token: string;
    userId: string;
    expiresAt: Date;
    createdAt: Date;
  };
  user: {
    id: string;
    name: string | null;
    email: string;
    role: string;
  };
};

// Short-lived in-memory cache on warm serverless instances to eliminate a blocking
// cross-region DB round-trip before every single dashboard page-data / action call.
const globalSessionCache = globalThis as unknown as {
  __verifiedSessionCache?: Map<string, { value: VerifiedSessionResult; cachedAt: number }>;
};
const verifiedSessionCache =
  (globalSessionCache.__verifiedSessionCache ??= new Map<
    string,
    { value: VerifiedSessionResult; cachedAt: number }
  >());

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS);

  await prisma.session.create({
    data: {
      userId,
      token,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/',
  });

  return token;
}

export async function verifySession(authHeaderToken?: string) {
  const cookieStore = await cookies();
  const token = authHeaderToken || cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) return null;

  const now = Date.now();
  const cached = verifiedSessionCache.get(token);
  if (cached) {
    if (now - cached.cachedAt < SESSION_CACHE_TTL_MS && cached.value.session.expiresAt.getTime() > now) {
      return cached.value;
    }
    verifiedSessionCache.delete(token);
  }

  const session = await prisma.session.findUnique({
    where: { token },
    select: {
      id: true,
      token: true,
      userId: true,
      expiresAt: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  if (!session || session.expiresAt.getTime() <= now) {
    verifiedSessionCache.delete(token);
    return null;
  }

  const verified: VerifiedSessionResult = { session, user: session.user };
  if (verifiedSessionCache.size > 200) {
    verifiedSessionCache.clear();
  }
  verifiedSessionCache.set(token, { value: verified, cachedAt: now });

  return verified;
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    verifiedSessionCache.delete(token);
    await prisma.session.delete({
      where: { token },
    }).catch(() => {}); // ignore error if already deleted
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}
