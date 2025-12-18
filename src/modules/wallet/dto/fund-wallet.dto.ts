import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  IsPositive,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FundWalletDto {

  assetId: string;

  @ApiProperty({
    description: 'Amount to fund (must be positive)',
    example: 100.5,
    type: Number,
  })
  @IsNumber({}, { message: 'Amount must be a number' })
  @IsPositive({ message: 'Amount must be positive' })
  @IsNotEmpty({ message: 'Amount is required' })
  amount: number;

  @ApiProperty({
    description: 'Optional description for the funding transaction',
    example: 'Initial deposit',
    required: false,
    type: String,
  })
  @IsString({ message: 'Description must be a string' })
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Optional metadata for the transaction',
    example: { source: 'bank_transfer', reference: 'BNK123456' },
    required: false,
    type: Object,
  })
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiProperty({
    description:
      'Idempotency key to prevent duplicate transactions (optional but recommended)',
    example: 'idm_550e8400-e29b-41d4-a716-446655440000',
    required: false,
    type: String,
  })
  @IsString({ message: 'Idempotency key must be a string' })
  @IsOptional()
  idempotencyKey?: string;
}
