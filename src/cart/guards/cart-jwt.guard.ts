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
import type { Request } from 'express';

export interface CartAuthenticatedRequest extends Request {
  customerId: number;
}

type CartJwtClaims = {
  sub?: number | string;
  email?: string;
  role?: string;
};

@Injectable()
export class CartJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<CartAuthenticatedRequest>();

    const authorization = request.headers.authorization;
    if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
      throw new UnauthorizedException('A Bearer token is required');
    }

    const secret = this.configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new InternalServerErrorException('JWT_SECRET is not configured');
    }

    const token = authorization.replace(/^Bearer\s+/i, '');
    let claims: CartJwtClaims;

    try {
      // verifyAsync checks the signature and exp; decoding alone is not secure.
      claims = await this.jwtService.verifyAsync<CartJwtClaims>(token, {
        secret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired JWT');
    }

    const id = Number(claims.sub);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new UnauthorizedException('JWT does not contain a valid user ID');
    }

    if (claims.role !== 'customer') {
      throw new ForbiddenException('Only customer accounts can use My Cart');
    }

    request.customerId = id;
    return true;
  }
}
