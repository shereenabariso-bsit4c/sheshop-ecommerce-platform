import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OrderItem } from './order-item.entity';

type CartDbRow = {
  id: number;
  productId: number;
  quantity: number;
};

type ProductDbRow = {
  id: number;
  name: string;
  price: string | number;
  stock: number;
};

type OrderDbRow = {
  id: number;
  userId: number;
  totalAmount: string | number;
  status: string;
};

type OrderItemDbRow = {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: string | number;
};

// Convert DECIMAL(10,2) to exact integer cents; never trust the browser's prices.
function toCents(value: string | number): number {
  const raw = String(value);
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new BadRequestException('Invalid product price in MySQL');
  }
  const [whole, decimal = ''] = raw.split('.');
  const cents = Number(whole) * 100 + Number(decimal.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new BadRequestException('Product price is outside supported range');
  }
  return cents;
}

function asMoney(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > 9999999999) {
    throw new BadRequestException('Order amount exceeds DECIMAL(10,2)');
  }
  return (cents / 100).toFixed(2);
}

@Injectable()
export class CheckoutService {
  constructor(private readonly dataSource: DataSource) {}

  // This endpoint intentionally accepts NO userId, total or items from the client.
  // It purchases the cart saved for the customer identified by a verified JWT.
  async checkout(userId: number) {
    const orderId = await this.dataSource.transaction(async (manager) => {
      const customerRows: Array<{ id: number; role: string }> = await manager.query(
        'SELECT id, role FROM users WHERE id = ? FOR UPDATE',
        [userId],
      );
      if (customerRows.length === 0 || customerRows[0].role !== 'customer') {
        throw new NotFoundException('Customer account is unavailable');
      }

      // Lock user first: cart mutations use the same per-customer lock order.
      const lines: CartDbRow[] = await manager.query(
        'SELECT id, productId, quantity FROM cart_items WHERE userId = ? ORDER BY productId ASC FOR UPDATE',
        [userId],
      );
      if (!lines.length) {
        throw new BadRequestException('Your shopping cart is empty');
      }

      const purchased: Array<{
        productId: number;
        productName: string;
        quantity: number;
        unitPrice: string;
      }> = [];
      let totalCents = 0;

      // Lock products in a stable order and recheck stock at the moment of sale.
      for (const line of lines) {
        const productRows: ProductDbRow[] = await manager.query(
          'SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE',
          [line.productId],
        );
        if (!productRows.length) {
          throw new ConflictException(`Product ${line.productId} is no longer available`);
        }
        const product = productRows[0];
        const quantity = Number(line.quantity);
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
          throw new BadRequestException('Invalid cart quantity');
        }
        if (quantity > Number(product.stock)) {
          throw new ConflictException(`Not enough stock for ${product.name}`);
        }

        const priceCents = toCents(product.price);
        totalCents += priceCents * quantity;
        asMoney(totalCents);
        purchased.push({
          productId: Number(product.id),
          productName: product.name,
          quantity,
          unitPrice: asMoney(priceCents),
        });
      }

      const orderResult: { insertId?: number } = await manager.query(
        'INSERT INTO orders (userId, totalAmount, status) VALUES (?, ?, ?)',
        [userId, asMoney(totalCents), 'pending'],
      );
      const newId = Number(orderResult.insertId);
      if (!Number.isSafeInteger(newId) || newId < 1) {
        throw new InternalServerErrorException('Could not identify the created order');
      }

      for (const item of purchased) {
        await manager.getRepository(OrderItem).insert({
          orderId: newId,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        });
        const stockResult: { affectedRows?: number } = await manager.query(
          'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
          [item.quantity, item.productId, item.quantity],
        );
        if (Number(stockResult.affectedRows) !== 1) {
          throw new ConflictException(`Stock changed for ${item.productName}; try checkout again`);
        }
      }
      await manager.query('DELETE FROM cart_items WHERE userId = ?', [userId]);
      return newId;
    });

    return this.getMyOrder(userId, orderId);
  }

  async getMyOrders(userId: number) {
    const orders: OrderDbRow[] = await this.dataSource.query(
      'SELECT id, userId, totalAmount, status FROM orders WHERE userId = ? ORDER BY id DESC',
      [userId],
    );
    return Promise.all(orders.map((order) => this.orderWithItems(order)));
  }

  async getMyOrder(userId: number, orderId: number) {
    const orders: OrderDbRow[] = await this.dataSource.query(
      'SELECT id, userId, totalAmount, status FROM orders WHERE userId = ? AND id = ?',
      [userId, orderId],
    );
    if (!orders.length) throw new NotFoundException('Order not found');
    return this.orderWithItems(orders[0]);
  }

  private async orderWithItems(order: OrderDbRow) {
    const rows: OrderItemDbRow[] = await this.dataSource.query(
      'SELECT id, productId, productName, quantity, unitPrice FROM order_items WHERE orderId = ? ORDER BY id ASC',
      [order.id],
    );
    return {
      id: Number(order.id),
      userId: Number(order.userId),
      status: order.status,
      totalAmount: String(order.totalAmount),
      items: rows.map((row) => ({
        id: Number(row.id),
        productId: Number(row.productId),
        productName: row.productName,
        quantity: Number(row.quantity),
        unitPrice: String(row.unitPrice),
        subtotal: asMoney(toCents(row.unitPrice) * Number(row.quantity)),
      })),
    };
  }
}
