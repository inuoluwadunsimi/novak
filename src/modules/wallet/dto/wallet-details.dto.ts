import { ApiProperty } from '@nestjs/swagger';

export class WalletDetailsDto {
  @ApiProperty({
    description: 'Wallet/Asset ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'User ID who owns the wallet',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: 'Asset symbol (e.g., BTC, ETH, USD)',
    example: 'BTC',
  })
  symbol: string;

  @ApiProperty({
    description: 'Current available balance',
    example: 1500.5,
  })
  availableBalance: number;

  @ApiProperty({
    description: 'Current pending balance',
    example: 200.0,
  })
  pendingBalance: number;

  @ApiProperty({
    description: 'Withdrawal activity status',
    example: 'active',
    enum: ['active', 'suspended'],
  })
  withdrawalActivity: string;

  @ApiProperty({
    description: 'Deposit activity status',
    example: 'active',
    enum: ['active', 'suspended'],
  })
  depositActivity: string;

  @ApiProperty({
    description: 'Wallet creation date',
    example: '2025-12-17T10:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update date',
    example: '2025-12-18T15:30:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'Transaction history for this wallet',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string', example: '770e8400-e29b-41d4-a716-446655440002' },
        transactionReference: { type: 'string', example: 'FND-A1B2C3D4' },
        amount: { type: 'number', example: 100.5 },
        clerkType: {
          type: 'string',
          example: 'credit',
          enum: ['credit', 'debit'],
        },
        entryType: {
          type: 'string',
          example: 'funding',
          enum: ['funding', 'transfer', 'withdrawal'],
        },
        description: { type: 'string', example: 'Initial deposit' },
        transactionStatus: {
          type: 'string',
          example: 'completed',
          enum: ['pending', 'completed', 'failed'],
        },
        date: { type: 'string', example: '2025-12-18T10:00:00.000Z' },
        metadata: { type: 'object', example: { source: 'bank_transfer' } },
      },
    },
  })
  transactions: any[];

  @ApiProperty({
    description: 'Total number of transactions',
    example: 5,
  })
  transactionCount: number;
}
