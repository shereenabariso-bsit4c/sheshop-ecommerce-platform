import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

const PRIVATE_FIELDS = new Set([
  'password', 'passwordhash', 'password_hash', 'hashedpassword',
  'tokenhash', 'tokendigest', 'jwtsecret', 'resetpasswordtoken',
]);

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value === null || typeof value !== 'object' || value instanceof Date || Buffer.isBuffer(value)) {
    return value;
  }
  const output: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (!PRIVATE_FIELDS.has(key.toLowerCase())) output[key] = redact(child);
  }
  return output;
}

@Injectable()
export class SensitiveFieldsInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map(redact));
  }
}
