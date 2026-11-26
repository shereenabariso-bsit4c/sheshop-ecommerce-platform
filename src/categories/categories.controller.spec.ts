import { CategoriesController } from './categories.controller';

describe('CategoriesController', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new CategoriesController({ findAll: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
