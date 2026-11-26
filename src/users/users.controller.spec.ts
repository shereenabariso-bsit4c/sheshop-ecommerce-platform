import { UsersController } from './users.controller';

describe('UsersController', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new UsersController({ findAll: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
