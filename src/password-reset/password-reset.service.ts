import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { createHash, randomBytes } from 'node:crypto';
import * as bcrypt from 'bcrypt';

const GENERIC_RESPONSE = {
  message: 'If this email is registered, password-reset instructions have been prepared.',
};
const TOKEN_LIFETIME_MINUTES = 15;
const REQUEST_COOLDOWN_SECONDS = 60;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isLoopback(address: string | undefined): boolean {
  return address === '127.0.0.1' || address === '::1' ||
    address === '::ffff:127.0.0.1';
}

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly db: DataSource,
    private readonly config: ConfigService,
  ) {}

  private assertLocalDevMode(remoteAddress: string | undefined): URL {
    const mode = this.config.get<string>('PASSWORD_RESET_DELIVERY');
    const environment = this.config.get<string>('NODE_ENV');

    // Fail closed. This mode must never be usable in a production deployment.
    if (mode !== 'terminal' || environment !== 'development') {
      throw new ServiceUnavailableException(
        'Local password-reset delivery is disabled on this server',
      );
    }
    if (!isLoopback(remoteAddress)) {
      throw new ServiceUnavailableException(
        'Local password-reset testing is available only from this computer',
      );
    }

    const configuredUrl = this.config.get<string>('FRONTEND_URL');
    let frontend: URL;
    try {
      frontend = new URL(configuredUrl || '');
    } catch {
      throw new ServiceUnavailableException('FRONTEND_URL is not configured');
    }

    if (
      frontend.protocol !== 'http:' ||
      !['localhost', '127.0.0.1', '[::1]'].includes(frontend.hostname) ||
      frontend.username ||
      frontend.password
    ) {
      throw new ServiceUnavailableException(
        'Terminal reset mode requires a local HTTP frontend URL',
      );
    }
    return frontend;
  }

  async requestPasswordReset(email: string, remoteAddress?: string) {
    // Validate local-only mode before querying users, including unknown emails.
    const frontend = this.assertLocalDevMode(remoteAddress);
    const normalizedEmail = email.trim().toLowerCase();
    const users: Array<{ id: number }> = await this.db.query(
      'SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1',
      [normalizedEmail],
    );
    if (!users.length) return GENERIC_RESPONSE;

    const userId = users[0].id;
    const recent: Array<{ secondsSince: number }> = await this.db.query(
      'SELECT TIMESTAMPDIFF(SECOND, issuedAt, NOW(3)) AS secondsSince FROM password_reset_tokens WHERE userId = ? LIMIT 1',
      [userId],
    );
    if (
      recent.length > 0 &&
      Number(recent[0].secondsSince) < REQUEST_COOLDOWN_SECONDS
    ) {
      return GENERIC_RESPONSE;
    }

    const token = randomBytes(32).toString('hex');
    const digest = hashToken(token);

    // Store the SHA-256 digest, never the raw recovery token.
    await this.db.query(
      'INSERT INTO password_reset_tokens (userId, tokenHash, issuedAt, expiresAt) VALUES (?, ?, NOW(3), DATE_ADD(NOW(3), INTERVAL 15 MINUTE)) ON DUPLICATE KEY UPDATE tokenHash = VALUES(tokenHash), issuedAt = VALUES(issuedAt), expiresAt = VALUES(expiresAt)',
      [userId, digest],
    );

    // Fragment is handled by React and is not sent as part of an HTTP request URL.
    const path = frontend.pathname === '/' ? '/' : frontend.pathname;
    const resetUrl = `${frontend.origin}${path}#reset-password?token=${token}`;

    // Explicitly local development only. Treat the printed link as a password.
    this.logger.warn('DEV ONLY: A one-time password-reset link was generated. Do not share this terminal output.');
    this.logger.log(`SheShop reset link (${TOKEN_LIFETIME_MINUTES} min): ${resetUrl}`);

    return GENERIC_RESPONSE;
  }

  async resetPassword(token: string, newPassword: string) {
    // Terminal reset flow must never run when deployed in production.
    if (this.config.get<string>('NODE_ENV') !== 'development' ||
        this.config.get<string>('PASSWORD_RESET_DELIVERY') !== 'terminal') {
      throw new ServiceUnavailableException('Local password reset is disabled');
    }
    if (Buffer.byteLength(newPassword, 'utf8') > 72) {
      throw new BadRequestException('Password must be at most 72 UTF-8 bytes');
    }

    const digest = hashToken(token);
    // This locks the reset record so it cannot be used twice concurrently.
    await this.db.transaction(async (manager) => {
      const rows: Array<{ id: number; userId: number; valid: number }> =
        await manager.query(
          'SELECT id, userId, (expiresAt > NOW(3)) AS valid FROM password_reset_tokens WHERE tokenHash = ? FOR UPDATE',
          [digest],
        );

      if (!rows.length || Number(rows[0].valid) !== 1) {
        throw new BadRequestException(
          'This reset link is invalid or has expired. Request a new one.',
        );
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      const result: { affectedRows?: number } = await manager.query(
        'UPDATE users SET password = ? WHERE id = ?',
        [passwordHash, rows[0].userId],
      );
      if (Number(result.affectedRows) !== 1) {
        throw new BadRequestException('Customer account was not found');
      }

      await manager.query(
        'DELETE FROM password_reset_tokens WHERE userId = ?',
        [rows[0].userId],
      );
    });

    return {
      message: 'Your password was updated. You can now sign in with your new password.',
    };
  }
}
