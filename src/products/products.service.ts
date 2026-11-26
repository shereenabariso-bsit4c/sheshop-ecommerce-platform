import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  private async resolveCategory(categoryId: number): Promise<Category> {
    const category = await this.categories.findOneBy({ id: categoryId });
    if (!category) throw new NotFoundException(`Category ${categoryId} not found`);
    return category;
  }

  async create(data: CreateProductDto) {
    const { categoryId, ...attributes } = data;
    const product = this.products.create(attributes);
    if (categoryId !== undefined) product.category = await this.resolveCategory(categoryId);
    return this.products.save(product);
  }

  findAll() {
    return this.products.find({ relations: { category: true } });
  }

  async findOne(id: number) {
    const product = await this.products.findOne({ where: { id }, relations: { category: true } });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }

  async update(id: number, data: UpdateProductDto) {
    const product = await this.findOne(id);
    const { categoryId, ...attributes } = data;
    Object.assign(product, attributes);
    if (categoryId !== undefined) product.category = await this.resolveCategory(categoryId);
    return this.products.save(product);
  }

  async remove(id: number) {
    const product = await this.findOne(id);
    await this.products.remove(product);
    return { message: 'Product deleted successfully' };
  }
}
