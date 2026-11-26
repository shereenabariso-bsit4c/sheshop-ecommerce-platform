import { AppController } from './app.controller';

describe('AppController', () => {
  const db = { query: jest.fn().mockResolvedValue([{ version: '8.0', db: 'sheshop_db' }]) };
  const controller = new AppController(db as any);
  it('reports that SheShop is running', () => {
    expect(controller.getHello()).toBe('SheShop Backend is Running!');
  });
  it('reports MySQL connection results', async () => {
    await expect(controller.testDatabase()).resolves.toMatchObject({ database: 'sheshop_db' });
  });
});
