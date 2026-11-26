import { ProductsController } from './products.controller';

describe('ProductsController', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new ProductsController({ findAll: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
