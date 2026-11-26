import { OrdersController } from './orders.controller';

describe('OrdersController', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new OrdersController({ findAll: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
