import { ProductsService } from './products.service';

describe('ProductsService', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new ProductsService({ find: jest.fn() } as any, { findOneBy: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
