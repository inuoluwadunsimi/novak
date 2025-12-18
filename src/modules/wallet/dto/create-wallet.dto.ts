import {IsNotEmpty, IsString, IsUUID} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateWalletDto {
  @ApiProperty({
    description: 'User UUID who owns the wallet',
    example: '123e4567-e89b-12d3-a456-426614174000',
    type: String,
  })
  @IsString({ message: 'User ID must be a string' })
  @IsUUID()
  @IsNotEmpty({ message: 'User ID is required' })
  userId: string;

  @ApiProperty({
    description: 'Asset symbol (e.g., BTC, ETH, USD)',
    example: 'USD',
    type: String,
  })
  @IsString({ message: 'Symbol must be a string' })
  @IsNotEmpty({ message: 'Symbol is required' })
  symbol: string;
}
