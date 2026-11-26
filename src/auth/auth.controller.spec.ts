import { AuthController } from './auth.controller';

describe('AuthController', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new AuthController({ login: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
