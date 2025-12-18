import { IsNotEmpty, IsString, IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TransferFundsDto {
  @ApiProperty({
    description: 'Source asset UUID (sender wallet)',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsString({ message: 'From Asset ID must be a string' })
  @IsNotEmpty({ message: 'From Asset ID is required' })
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
  description?: string;
}
