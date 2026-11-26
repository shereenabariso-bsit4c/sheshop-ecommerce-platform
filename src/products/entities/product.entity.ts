import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

import { Category } from '../../categories/entities/category.entity';
import { CartItem } from '../../cart/cart-item.entity';
import { OrderItem } from '../../checkout/order-item.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
  })
  price: string;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @ManyToOne(
    () => Category,
    {
      nullable: true,
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'categoryId' })
  category: Category | null;

@CreateDateColumn({ name: 'created_at', type: 'timestamp' })
createdAt!: Date;

  @OneToMany(() => CartItem, item => item.product)
  cartItems!: CartItem[];

  @OneToMany(() => OrderItem, item => item.product)
  orderItems!: OrderItem[];
}