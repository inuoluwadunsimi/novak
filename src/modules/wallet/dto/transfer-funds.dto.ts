import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsPositive,
  IsOptional,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TransferFundsDto {

  fromAssetId: string;

  @ApiProperty({
    description: 'Destination asset UUID (receiver wallet)',
    example: '660e8400-e29b-41d4-a716-446655440001',
    type: String,
  })
  @IsString({ message: 'To Asset ID must be a string' })
  @IsNotEmpty({ message: 'To Asset ID is required' })
  toAssetId: string;

  @ApiProperty({
    description: 'Amount to transfer (must be positive)',
    example: 100.5,
    type: Number,
  })
  @IsNumber({}, { message: 'Amount must be a number' })
  @IsPositive({ message: 'Amount must be positive' })
  @IsNotEmpty({ message: 'Amount is required' })
  amount: number;

  @ApiProperty({
    description: 'Optional description for the transfer',
    example: 'Payment for services',
    type: String,
    required: false,
  })
  @IsString({ message: 'Description must be a string' })
  @IsOptional()
  description?: string;

  @ApiProperty({
    description:
      'Idempotency key to prevent duplicate transactions (optional but recommended)',
    example: 'idm_660e8400-e29b-41d4-a716-446655440001',
    required: false,
    type: String,
  })
  @IsString({ message: 'Idempotency key must be a string' })
  @IsOptional()
  idempotencyKey?: string;
}
