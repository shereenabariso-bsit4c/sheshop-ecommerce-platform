import { AuthService } from './auth.service';

describe('AuthService', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new AuthService({ findOne: jest.fn() } as any, { signAsync: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
