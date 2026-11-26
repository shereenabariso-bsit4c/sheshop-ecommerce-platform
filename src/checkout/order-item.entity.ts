import {
  Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from '../orders/entities/order.entity';
import { Product } from '../products/entities/product.entity';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn({ type: 'int' }) id!: number;
  @Column({ type: 'int' }) orderId!: number;
  @Column({ type: 'int' }) productId!: number;
  @Column({ type: 'varchar', length: 150 }) productName!: string;
  @Column({ type: 'int' }) quantity!: number;
  @Column({ type: 'decimal', precision: 10, scale: 2 }) unitPrice!: string;

  @ManyToOne(() => Order, { onDelete: 'CASCADE', onUpdate: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'orderId', referencedColumnName: 'id' })
  order!: Order;

  @ManyToOne(() => Product, { onDelete: 'RESTRICT', onUpdate: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'productId', referencedColumnName: 'id' })
  product!: Product;
}
