import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  it('can be constructed with a mocked dependency', () => {
    const instance = new OrdersService({ find: jest.fn() } as any);
    expect(instance).toBeDefined();
  });
});
