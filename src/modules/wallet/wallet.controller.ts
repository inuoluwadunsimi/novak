import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { FundWalletDto } from './dto/fund-wallet.dto';
import { TransferFundsDto } from './dto/transfer-funds.dto';
import { WalletDetailsDto } from './dto/wallet-details.dto';

@ApiTags('wallet')
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new wallet',
    description:
      'Creates a new wallet (asset) for a user with initial ledger entry with zero balances',
  })
  @ApiBody({ type: CreateWalletDto })
  @ApiResponse({
    status: 201,
    description: 'Wallet successfully created',
    schema: {
      example: {
        asset: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          symbol: 'BTC',
          userId: '123e4567-e89b-12d3-a456-426614174000',
          withdrawalActivity: 'active',
          depositActivity: 'active',
          createdAt: '2025-12-17T10:00:00.000Z',
          updatedAt: '2025-12-17T10:00:00.000Z',
        },
        ledger: {
          id: '660e8400-e29b-41d4-a716-446655440001',
          assetId: '550e8400-e29b-41d4-a716-446655440000',
          clerkType: 'credit',
          transactionId: '00000000-0000-0000-0000-000000000000',
          pendingBalance: 0,
          availableBalance: 0,
          pendingDelta: 0,
          availableDelta: 0,
          createdAt: '2025-12-17T10:00:00.000Z',
          updatedAt: '2025-12-17T10:00:00.000Z',
        },
        message: 'Wallet created successfully for BTC',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - User already has this wallet',
  })
  createWallet(@Body() createWalletDto: CreateWalletDto) {
    return this.walletService.createWallet(createWalletDto);
  }

  @Post(':walletId/fund')
  @ApiOperation({
    summary: 'Fund a wallet',
    description:
      'Add funds to a wallet by creating a credit transaction and updating the ledger balance',
  })
  @ApiBody({ type: FundWalletDto })
  @ApiResponse({
    status: 201,
    description: 'Wallet successfully funded',
    schema: {
      example: {
        transaction: {
          id: '770e8400-e29b-41d4-a716-446655440002',
          assetId: '550e8400-e29b-41d4-a716-446655440000',
          transactionStatus: 'completed',
          date: '2025-12-17T10:30:00.000Z',
          amount: 100,
          metadata: { source: 'bank_transfer' },
          transactionReference: 'FND-A1B2C3D4',
          clerkType: 'credit',
          description: 'Initial deposit',
          entryType: 'transfer',
          createdAt: '2025-12-17T10:30:00.000Z',
          updatedAt: '2025-12-17T10:30:00.000Z',
        },
        ledger: {
          id: '880e8400-e29b-41d4-a716-446655440003',
          assetId: '550e8400-e29b-41d4-a716-446655440000',
          clerkType: 'credit',
          transactionId: '770e8400-e29b-41d4-a716-446655440002',
          pendingBalance: 0,
          availableBalance: 100,
          pendingDelta: 0,
          availableDelta: 100,
          createdAt: '2025-12-17T10:30:00.000Z',
          updatedAt: '2025-12-17T10:30:00.000Z',
        },
        previousBalance: 0,
        newBalance: 100,
        message: 'Wallet funded successfully with 100',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Deposits are suspended',
  })
  @ApiResponse({
    status: 404,
    description: 'Asset not found',
  })
  fundWallet(@Body() fundWalletDto: FundWalletDto, @Param('walletId') walletId: string) {
    return this.walletService.fundWallet({...fundWalletDto, assetId: walletId});
  }

  @Post(':assetId/transfer')
  @ApiOperation({
    summary: 'Transfer funds between wallets',
    description:
      'Transfer funds from one wallet to another. Creates a debit entry on the sender and a credit entry on the receiver.',
  })
  @ApiBody({ type: TransferFundsDto })
  @ApiResponse({
    status: 201,
    description: 'Transfer completed successfully',
    schema: {
      example: {
        transactionReference: 'TRF-A1B2C3D4',
        sender: {
          assetId: '550e8400-e29b-41d4-a716-446655440000',
          userId: '123e4567-e89b-12d3-a456-426614174000',
          transaction: {
            id: '990e8400-e29b-41d4-a716-446655440004',
            assetId: '550e8400-e29b-41d4-a716-446655440000',
            amount: 50,
            clerkType: 'debit',
            entryType: 'transfer',
            transactionReference: 'TRF-A1B2C3D4',
          },
          ledger: {
            id: 'aa0e8400-e29b-41d4-a716-446655440005',
            availableBalance: 50,
            availableDelta: -50,
          },
          previousBalance: 100,
          newBalance: 50,
        },
        receiver: {
          assetId: '660e8400-e29b-41d4-a716-446655440001',
          userId: '234f5678-f89c-23e4-b567-537725285001',
          transaction: {
            id: 'bb0e8400-e29b-41d4-a716-446655440006',
            assetId: '660e8400-e29b-41d4-a716-446655440001',
            amount: 50,
            clerkType: 'credit',
            entryType: 'transfer',
            transactionReference: 'TRF-A1B2C3D4',
          },
          ledger: {
            id: 'cc0e8400-e29b-41d4-a716-446655440007',
            availableBalance: 150,
            availableDelta: 50,
          },
          previousBalance: 100,
          newBalance: 150,
        },
        amount: 50,
        message: 'Successfully transferred 50 USD',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      'Bad request - Insufficient balance / Same wallet transfer / Different asset types / Activity suspended',
  })
  @ApiResponse({
    status: 404,
    description: 'Sender or receiver asset not found',
  })
  transferFunds(@Body() transferFundsDto: TransferFundsDto , @Param('assetId') assetId: string) {
    return this.walletService.transferFunds({...transferFundsDto, fromAssetId: assetId});
  }

  @Get(':assetId/details')
  @ApiOperation({
    summary: 'Get wallet details',
    description:
      'Fetch comprehensive wallet details including balance (from latest ledger entry), wallet information, and transaction history',
  })
  @ApiParam({
    name: 'assetId',
    type: 'string',
    description: 'Wallet/Asset UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Wallet details retrieved successfully',
    type: WalletDetailsDto,
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        userId: '123e4567-e89b-12d3-a456-426614174000',
        symbol: 'BTC',
        availableBalance: 1500.5,
        pendingBalance: 200.0,
        withdrawalActivity: 'active',
        depositActivity: 'active',
        createdAt: '2025-12-17T10:00:00.000Z',
        updatedAt: '2025-12-18T15:30:00.000Z',
        transactions: [
          {
            id: '990e8400-e29b-41d4-a716-446655440004',
            transactionReference: 'TRF-A1B2C3D4',
            amount: 50,
            clerkType: 'debit',
            entryType: 'transfer',
            description: 'Transfer to another wallet',
            transactionStatus: 'completed',
            date: '2025-12-18T14:00:00.000Z',
            metadata: { transferType: 'outgoing' },
          },
          {
            id: '770e8400-e29b-41d4-a716-446655440002',
            transactionReference: 'FND-B2C3D4E5',
            amount: 100,
            clerkType: 'credit',
            entryType: 'funding',
            description: 'Initial deposit',
            transactionStatus: 'completed',
            date: '2025-12-17T10:30:00.000Z',
            metadata: { source: 'bank_transfer' },
          },
        ],
        transactionCount: 2,
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Wallet not found',
  })
  getWalletDetails(@Param('assetId') assetId: string) {
    return this.walletService.getWalletDetails(assetId);
  }

  @Get('user/:userId')
  @ApiOperation({
    summary: 'Get user wallets',
    description: 'Retrieve all wallets (assets) for a specific user',
  })
  @ApiParam({
    name: 'userId',
    type: 'string',
    description: 'User UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'List of user wallets',
    schema: {
      example: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          symbol: 'BTC',
          userId: '123e4567-e89b-12d3-a456-426614174000',
          withdrawalActivity: 'active',
          depositActivity: 'active',
          createdAt: '2025-12-17T10:00:00.000Z',
          updatedAt: '2025-12-17T10:00:00.000Z',
        },
      ],
    },
  })
  getUserWallets(@Param('userId') userId: string) {
    return this.walletService.getUserAssets(userId);
  }

  @Get('asset/:assetId/balances')
  @ApiOperation({
    summary: 'Get asset balances',
    description: 'Get current pending and available balances for an asset',
  })
  @ApiParam({
    name: 'assetId',
    type: 'string',
    description: 'Asset UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Current asset balances',
    schema: {
      example: {
        pendingBalance: 1000.5,
        availableBalance: 950.25,
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  getAssetBalances(@Param('assetId') assetId: string) {
    return this.walletService.getAssetBalances(assetId);
  }

  @Get(':assetId/transactions')
  @ApiOperation({
    summary: 'Get asset transactions',
    description: 'Retrieve all transactions for a specific asset',
  })
  @ApiParam({
    name: 'assetId',
    type: 'string',
    description: 'Asset UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'List of asset transactions',
    schema: {
      example: [
        {
          id: '770e8400-e29b-41d4-a716-446655440002',
          assetId: '550e8400-e29b-41d4-a716-446655440000',
          transactionStatus: 'completed',
          date: '2025-12-17T10:00:00.000Z',
          amount: 100.5,
          metadata: {},
          transactionReference: 'TXN-001',
          clerkType: 'credit',
          description: 'Deposit',
          entryType: 'transfer',
          createdAt: '2025-12-17T10:00:00.000Z',
          updatedAt: '2025-12-17T10:00:00.000Z',
        },
      ],
    },
  })
  getAssetTransactions(@Param('assetId') assetId: string) {
    return this.walletService.getAssetTransactions(assetId);
  }
}
