import { createHash } from 'node:crypto';
import { ApiAccessGuard } from './api-access.guard';

const passwordHash = '$2b$10$fake.salted.test.hash.not.used.directly';
const fingerprint = createHash('sha256').update(passwordHash).digest('hex');
const db = { query: jest.fn().mockResolvedValue([{ id: 3, email: 'customer@example.com', role: 'customer', password: passwordHash }]) };
const config = { get: jest.fn().mockReturnValue('test-secret') };
const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: 3, email: 'customer@example.com', role: 'customer', pwdv: fingerprint }) };
const guard = new ApiAccessGuard(jwt as any, config as any, db as any);
function context(method: string, path: string, authorization?: string, body: unknown = {}) {
  const req = { method, path, body, headers: { authorization } };
  return { switchToHttp: () => ({ getRequest: () => req }) } as any;
}
const bearer = 'Bearer sample.jwt.token';

describe('SheShop global route authorization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jwt.verifyAsync.mockResolvedValue({ sub: 3, email: 'customer@example.com', role: 'customer', pwdv: fingerprint });
    db.query.mockResolvedValue([{ id: 3, email: 'customer@example.com', role: 'customer', password: passwordHash }]);
  });
  it('allows public product listing', async () => {
    await expect(guard.canActivate(context('GET', '/products'))).resolves.toBe(true);
  });
  it('does not allow unauthenticated orders', async () => {
    await expect(guard.canActivate(context('GET', '/orders'))).rejects.toMatchObject({ status: 401 });
  });
  it('denies customer access to legacy order administration', async () => {
    await expect(guard.canActivate(context('GET', '/orders', bearer))).rejects.toMatchObject({ status: 403 });
  });
  it('allows customer to see own profile', async () => {
    await expect(guard.canActivate(context('GET', '/users/3', bearer))).resolves.toBe(true);
  });
  it('denies customer viewing other profiles', async () => {
    await expect(guard.canActivate(context('GET', '/users/2', bearer))).rejects.toMatchObject({ status: 403 });
  });
  it('denies customer product modification', async () => {
    await expect(guard.canActivate(context('POST', '/products', bearer))).rejects.toMatchObject({ status: 403 });
  });
  it('rejects JWTs issued before the last password change', async () => {
    jwt.verifyAsync.mockResolvedValueOnce({ sub: 3, email: 'customer@example.com', role: 'customer', pwdv: '0'.repeat(64) });
    await expect(guard.canActivate(context('GET', '/cart', bearer))).rejects.toMatchObject({ status: 401 });
  });
  it('permits authenticated customer cart access', async () => {
    await expect(guard.canActivate(context('GET', '/cart', bearer))).resolves.toBe(true);
  });
  it('blocks privilege escalation via registration body', async () => {
    await expect(guard.canActivate(context('POST', '/users', undefined, { role: 'admin' }))).rejects.toMatchObject({ status: 403 });
  });
});
