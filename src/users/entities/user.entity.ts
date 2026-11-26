import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';

import { CartItem } from '../../cart/cart-item.entity';
import { Order } from '../../orders/entities/order.entity';
import { PasswordResetToken } from '../../password-reset/password-reset-token.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 20, default: 'customer' })
  role: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @OneToMany(() => CartItem, item => item.user)
  cartItems!: CartItem[];

  @OneToMany(() => Order, order => order.user)
  orders!: Order[];

  @OneToMany(() => PasswordResetToken, token => token.user)
  passwordResetTokens!: PasswordResetToken[];
}