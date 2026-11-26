import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import type { Request } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';

type Claims = { sub?: number | string; email?: string; role?: string; iat?: number; pwdv?: string };
type AccountRow = { id: number; email: string; role: string; password: string };

type AuthRequest = Request & {
  currentUser?: { id: number; email: string; role: string };
};

// Global policy for the routes in the SheShop starter. Keep this list aligned
// with the controllers whenever you add new routes.
@Injectable()
export class ApiAccessGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly db: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    const method = req.method.toUpperCase();
    // This project uses no global prefix. Query strings are not part of path.
    const path = req.path.replace(/\/+$/, '') || '/';

    if (method === 'OPTIONS') return true;
    if (method === 'GET' && path === '/') return true;

    // Registration may create CUSTOMER accounts only. Never trust role in JSON.
    if (method === 'POST' && path === '/users') {
      if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'role')) {
        throw new ForbiddenException('Account role cannot be chosen during registration');
      }
      return true;
    }

    if (method === 'POST' && [
      '/auth/login', '/auth/forgot-password', '/auth/reset-password',
    ].includes(path)) return true;

    // Product and category browsing is public; management is admin-only.
    if (method === 'GET' && (
      /^\/products(?:\/\d+)?$/.test(path) ||
      /^\/categories(?:\/\d+)?$/.test(path)
    )) return true;

    const user = await this.authenticate(req);

    if (path === '/db-test') {
      this.requireRole(user.role, 'admin');
      return true;
    }
    if (path === '/cart' || path.startsWith('/cart/')) {
      this.requireRole(user.role, 'customer');
      return true;
    }
    if (path === '/my-orders' || path.startsWith('/my-orders/')) {
      this.requireRole(user.role, 'customer');
      return true;
    }
    if (method === 'POST' && path === '/orders/checkout') {
      this.requireRole(user.role, 'customer');
      return true;
    }
    if (path === '/orders' || path.startsWith('/orders/')) {
      // Legacy order CRUD is admin-only. Customers use /orders/checkout and /my-orders.
      this.requireRole(user.role, 'admin');
      return true;
    }
    if (path === '/products' || path.startsWith('/products/') ||
        path === '/categories' || path.startsWith('/categories/')) {
      this.requireRole(user.role, 'admin');
      return true;
    }
    if (path === '/users') {
      this.requireRole(user.role, 'admin');
      return true;
    }
    const userMatch = path.match(/^\/users\/(\d+)$/);
    if (userMatch) {
      const target = Number(userMatch[1]);
      if (user.role === 'admin') return true;
      if (target !== user.id) {
        throw new ForbiddenException('You may access only your own account');
      }
      if (method === 'PATCH' || method === 'PUT') {
        const body = req.body ?? {};
        for (const field of ['role', 'id', 'password', 'createdAt', 'created_at']) {
          if (Object.prototype.hasOwnProperty.call(body, field)) {
            throw new ForbiddenException(`Changing ${field} is not permitted here`);
          }
        }
      }
      return true;
    }

    // Default deny for ordinary customer accounts when new routes are added.
    // Explicitly review and authorize every new customer-facing endpoint.
    if (path === '/auth/protected' && method === 'GET') return true;
    this.requireRole(user.role, 'admin');
    return true;
  }

  private requireRole(actual: string, expected: string): void {
    if (actual !== expected) {
      throw new ForbiddenException(`This endpoint requires the ${expected} role`);
    }
  }

  private async authenticate(req: AuthRequest): Promise<AccountRow> {
    const authorization = req.headers.authorization ?? '';
    if (!/^Bearer\s+\S+$/i.test(authorization)) {
      throw new UnauthorizedException('Valid Bearer JWT required');
    }
    const secret = this.config.get<string>('JWT_SECRET');
    if (!secret) throw new InternalServerErrorException('JWT_SECRET is missing');

    let claims: Claims;
    try {
      const token = authorization.replace(/^Bearer\s+/i, '');
      claims = await this.jwt.verifyAsync<Claims>(token, { secret });
    } catch {
      throw new UnauthorizedException('Invalid or expired JWT');
    }
    const id = Number(claims.sub);
    if (!Number.isSafeInteger(id) || id < 1 || typeof claims.email !== 'string' || typeof claims.role !== 'string') {
      throw new UnauthorizedException('Malformed identity token');
    }

    const rows: AccountRow[] = await this.db.query(
      'SELECT id, email, role, password FROM users WHERE id = ? LIMIT 1', [id],
    );
    if (rows.length !== 1 ||
        rows[0].email.toLowerCase() !== claims.email.toLowerCase() ||
        rows[0].role !== claims.role) {
      // Avoid stale tokens authenticating a deleted, renumbered or re-assigned user.
      throw new UnauthorizedException('Session account is no longer valid');
    }
    // A password change or reset invalidates all prior JWTs, even if not expired.
    // The fingerprint is based on a salted bcrypt hash, never the plaintext password.
    const expected = createHash('sha256').update(rows[0].password).digest('hex');
    if (typeof claims.pwdv !== 'string' || !/^[a-f0-9]{64}$/.test(claims.pwdv) ||
        !timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(claims.pwdv, 'hex'))) {
      throw new UnauthorizedException('Session expired. Please sign in again');
    }
    req.currentUser = { id: rows[0].id, email: rows[0].email, role: rows[0].role };
    return rows[0];
  }
}
