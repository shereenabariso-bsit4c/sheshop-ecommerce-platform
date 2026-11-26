import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const guard = new JwtAuthGuard({ verifyAsync: jest.fn() } as any);
  it('is defined', () => { expect(guard).toBeDefined(); });
  it('rejects requests without a bearer token', async () => {
    const context = { switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }) } as any;
    await expect(guard.canActivate(context)).rejects.toMatchObject({ status: 401 });
  });
});
