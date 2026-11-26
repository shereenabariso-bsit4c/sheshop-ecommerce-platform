import {
  IsInt,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsIn,
  Min,
  Matches,
} from 'class-validator';

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  userId: number;

  @IsNotEmpty()
  @IsNumberString()
  @Matches(/^(?=.*[1-9])\d{1,8}(\.\d{1,2})?$/, {
    message:
      'totalAmount must be greater than 0 and have at most 2 decimal places',
  })
  totalAmount: string;

  @IsOptional()
  @IsIn(['pending', 'processing', 'completed', 'cancelled'])
  status?: string;
}