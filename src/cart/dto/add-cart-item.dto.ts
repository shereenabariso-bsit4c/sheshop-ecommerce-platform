import { IsInt, Max, Min } from 'class-validator';

export class AddCartItemDto {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  productId!: number;

  @IsInt()
  @Min(1)
  @Max(2147483647)
  quantity!: number;
}
