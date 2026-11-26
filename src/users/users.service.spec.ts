import { UsersService } from './users.service';

describe('UsersService', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new UsersService({ find: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
