import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { CartItem } from './cart-item.entity';

type ProductRow = {
  id: number;
  name: string;
  price: string | number; // MySQL DECIMAL(10,2) is commonly returned as a string.
  stock: number;
};

type CartRow = {
  cartItemId: number;
  productId: number;
  productName: string;
  quantity: number;
  price: string | number;
  availableStock: number;
};

function toCents(value: string | number): number {
  const raw = String(value);
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new BadRequestException('Invalid product price stored in database');
  }

  const [whole, fraction = ''] = raw.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents)) {
    throw new BadRequestException('Product price is too large');
  }
  return cents;
}

function toMoney(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new BadRequestException('Cart total exceeds supported amount');
  }
  return (cents / 100).toFixed(2);
}

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem)
    private readonly cartRepository: Repository<CartItem>,
    private readonly dataSource: DataSource,
  ) {}

  private async lockCustomer(manager: EntityManager, userId: number) {
    const users: Array<{ id: number; role: string }> = await manager.query(
      'SELECT id, role FROM users WHERE id = ? FOR UPDATE', [userId],
    );
    if (users.length !== 1 || users[0].role !== 'customer') {
      throw new NotFoundException('Customer account is unavailable');
    }
  }

  private async getProduct(
    manager: EntityManager,
    productId: number,
    lock = false,
  ): Promise<ProductRow> {
    const rows: ProductRow[] = await manager.query(
      `SELECT id, name, price, stock FROM products WHERE id = ?${lock ? ' FOR UPDATE' : ''}`,
      [productId],
    );

    if (rows.length === 0) {
      throw new NotFoundException(`Product with ID ${productId} not found`);
    }
    return rows[0];
  }

  // All cart queries use the ID from a *verified* JWT, never from the body.
  async getCart(userId: number) {
    const rows: CartRow[] = await this.dataSource.query(
      'SELECT ci.id AS cartItemId, ci.productId, ci.quantity, p.name AS productName, p.price, p.stock AS availableStock FROM cart_items ci INNER JOIN products p ON p.id = ci.productId WHERE ci.userId = ? ORDER BY ci.id ASC',
      [userId],
    );

    let totalCents = 0;
    let itemCount = 0;

    const items = rows.map((row) => {
      const unitCents = toCents(row.price);
      const subtotalCents = unitCents * row.quantity;
      totalCents += subtotalCents;
      itemCount += row.quantity;

      return {
        cartItemId: row.cartItemId,
        productId: row.productId,
        productName: row.productName,
        quantity: row.quantity,
        unitPrice: toMoney(unitCents),
        subtotal: toMoney(subtotalCents),
        availableStock: row.availableStock,
      };
    });

    return {
      items,
      itemCount,
      totalAmount: toMoney(totalCents),
    };
  }

  async addItem(userId: number, productId: number, quantity: number) {
    // DTO validation already enforces positive integers. Check in the service too.
    if (!Number.isInteger(productId) || productId < 1 ||
        !Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Product ID and quantity must be positive integers');
    }

    await this.dataSource.transaction(async (manager) => {
      await this.lockCustomer(manager, userId);
      // Lock the product row to serialize concurrent cart updates for this product.
      // Stock must still be checked again during the future checkout transaction.
      const product = await this.getProduct(manager, productId, true);
      const repository = manager.getRepository(CartItem);
      const existing = await repository.findOne({ where: { userId, productId } });
      const newQuantity = (existing?.quantity ?? 0) + quantity;

      if (!Number.isSafeInteger(newQuantity) || newQuantity > product.stock) {
        throw new BadRequestException('Not enough stock available');
      }

      if (existing) {
        existing.quantity = newQuantity;
        await repository.save(existing);
      } else {
        await repository.save(repository.create({ userId, productId, quantity }));
      }
    });

    return this.getCart(userId);
  }

  async updateQuantity(userId: number, cartItemId: number, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Quantity must be at least 1');
    }

    await this.dataSource.transaction(async (manager) => {
      await this.lockCustomer(manager, userId);
      const repository = manager.getRepository(CartItem);
      const item = await repository.findOne({ where: { id: cartItemId, userId } });

      if (!item) {
        throw new NotFoundException('Cart item not found');
      }

      const product = await this.getProduct(manager, item.productId, true);
      // Re-read after obtaining the product lock in case a concurrent request changed it.
      const latest = await repository.findOne({ where: { id: cartItemId, userId } });
      if (!latest) {
        throw new NotFoundException('Cart item not found');
      }
      if (quantity > product.stock) {
        throw new BadRequestException('Not enough stock available');
      }

      latest.quantity = quantity;
      await repository.save(latest);
    });

    return this.getCart(userId);
  }

  async removeItem(userId: number, cartItemId: number) {
    await this.dataSource.transaction(async (manager) => {
      await this.lockCustomer(manager, userId);
      const result = await manager.getRepository(CartItem).delete({ id: cartItemId, userId });
      if (!result.affected) throw new NotFoundException('Cart item not found');
    });
    return this.getCart(userId);
  }
}
