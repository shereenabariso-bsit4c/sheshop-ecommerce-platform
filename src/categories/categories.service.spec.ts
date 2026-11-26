import { CategoriesService } from './categories.service';

describe('CategoriesService', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new CategoriesService({ find: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
