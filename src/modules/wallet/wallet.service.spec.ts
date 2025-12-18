import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletRepository } from './repositories/wallet.repository';
import {
  ActivityStatus,
  TransactionStatus,
  ClerkType,
  EntryType,
} from './enums/wallet.enums';

describe('WalletService', () => {
  let service: WalletService;
  let repository: WalletRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WalletService, WalletRepository],
    }).compile();

    service = module.get<WalletService>(WalletService);
    repository = module.get<WalletRepository>(WalletRepository);
  });

  afterEach(() => {
    // Clear in-memory storage after each test
    repository['assets'] = [];
    repository['transactions'] = [];
    repository['ledgers'] = [];
  });

  describe('fundWallet', () => {
    it('should fund a wallet successfully', () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const wallet = service.createWallet({ userId, symbol: 'BTC' });

      const fundWalletDto = {
        assetId: wallet.asset.id,
        amount: 100,
        description: 'Initial deposit',
        metadata: { source: 'bank' },
      };

      const result = service.fundWallet(fundWalletDto);

      expect(result).toHaveProperty('transaction');
      expect(result).toHaveProperty('ledger');
      expect(result.transaction.amount).toBe(100);
      expect(result.transaction.clerkType).toBe(ClerkType.CREDIT);
      expect(result.transaction.entryType).toBe(EntryType.FUNDING);
      expect(result.ledger.availableBalance).toBe(100);
      expect(result.ledger.availableDelta).toBe(100);
      expect(result.previousBalance).toBe(0);
      expect(result.newBalance).toBe(100);
    });

    it('should throw NotFoundException if asset does not exist', () => {
      const fundWalletDto = {
        assetId: 'non-existent-id',
        amount: 100,
        description: 'Test',
        metadata: {},
      };

      expect(() => service.fundWallet(fundWalletDto)).toThrow(
        NotFoundException
      );
    });

    it('should throw BadRequestException if deposits are suspended', () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const wallet = service.createWallet({ userId, symbol: 'BTC' });

      // Manually suspend deposits
      const asset = repository.findAssetById(wallet.asset.id);
      asset.depositActivity = ActivityStatus.SUSPENDED;

      const fundWalletDto = {
        assetId: wallet.asset.id,
        amount: 100,
        description: 'Test',
        metadata: {},
      };

      expect(() => service.fundWallet(fundWalletDto)).toThrow(
        BadRequestException
      );
      expect(() => service.fundWallet(fundWalletDto)).toThrow(
        'Deposits are currently suspended'
      );
    });

    it('should accumulate balance correctly with multiple deposits', () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const wallet = service.createWallet({ userId, symbol: 'BTC' });

      service.fundWallet({
        assetId: wallet.asset.id,
        amount: 100,
        description: 'First deposit',
        metadata: {},
      });

      const result = service.fundWallet({
        assetId: wallet.asset.id,
        amount: 50,
        description: 'Second deposit',
        metadata: {},
      });

      expect(result.previousBalance).toBe(100);
      expect(result.newBalance).toBe(150);
      expect(result.ledger.availableBalance).toBe(150);
    });
  });

  describe('transferFunds', () => {
    it('should transfer funds between wallets successfully', () => {
      const userId1 = '123e4567-e89b-12d3-a456-426614174000';
      const userId2 = '234e5678-e89b-12d3-a456-426614174001';

      const wallet1 = service.createWallet({ userId: userId1, symbol: 'BTC' });
      const wallet2 = service.createWallet({ userId: userId2, symbol: 'BTC' });

      // Fund first wallet
      service.fundWallet({
        assetId: wallet1.asset.id,
        amount: 100,
        description: 'Initial',
        metadata: {},
      });

      const transferDto = {
        fromAssetId: wallet1.asset.id,
        toAssetId: wallet2.asset.id,
        amount: 50,
        description: 'Transfer test',
      };

      const result = service.transferFunds(transferDto);

      expect(result).toHaveProperty('transactionReference');
      expect(result.sender.newBalance).toBe(50);
      expect(result.sender.previousBalance).toBe(100);
      expect(result.sender.transaction.clerkType).toBe(ClerkType.DEBIT);
      expect(result.receiver.newBalance).toBe(50);
      expect(result.receiver.previousBalance).toBe(0);
      expect(result.receiver.transaction.clerkType).toBe(ClerkType.CREDIT);
      expect(result.amount).toBe(50);
    });

    it('should throw BadRequestException for insufficient balance', () => {
      const userId1 = '123e4567-e89b-12d3-a456-426614174000';
      const userId2 = '234e5678-e89b-12d3-a456-426614174001';

      const wallet1 = service.createWallet({ userId: userId1, symbol: 'BTC' });
      const wallet2 = service.createWallet({ userId: userId2, symbol: 'BTC' });

      service.fundWallet({
        assetId: wallet1.asset.id,
        amount: 30,
        description: 'Initial',
        metadata: {},
      });

      const transferDto = {
        fromAssetId: wallet1.asset.id,
        toAssetId: wallet2.asset.id,
        amount: 50,
        description: 'Transfer test',
      };

      expect(() => service.transferFunds(transferDto)).toThrow(
        BadRequestException
      );
      expect(() => service.transferFunds(transferDto)).toThrow(
        /Insufficient balance/
      );
    });

    it('should throw BadRequestException for same wallet transfer', () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const wallet = service.createWallet({ userId, symbol: 'BTC' });

      service.fundWallet({
        assetId: wallet.asset.id,
        amount: 100,
        description: 'Initial',
        metadata: {},
      });

      const transferDto = {
        fromAssetId: wallet.asset.id,
        toAssetId: wallet.asset.id,
        amount: 50,
        description: 'Transfer test',
      };

      expect(() => service.transferFunds(transferDto)).toThrow(
        BadRequestException
      );
      expect(() => service.transferFunds(transferDto)).toThrow(
        'Cannot transfer to the same wallet'
      );
    });

    it('should throw NotFoundException if sender wallet does not exist', () => {
      const userId = '234e5678-e89b-12d3-a456-426614174001';
      const wallet2 = service.createWallet({ userId, symbol: 'BTC' });

      const transferDto = {
        fromAssetId: 'non-existent-id',
        toAssetId: wallet2.asset.id,
        amount: 50,
        description: 'Transfer test',
      };

      expect(() => service.transferFunds(transferDto)).toThrow(
        NotFoundException
      );
    });

    it('should throw NotFoundException if receiver wallet does not exist', () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const wallet1 = service.createWallet({ userId, symbol: 'BTC' });

      const transferDto = {
        fromAssetId: wallet1.asset.id,
        toAssetId: 'non-existent-id',
        amount: 50,
        description: 'Transfer test',
      };

      expect(() => service.transferFunds(transferDto)).toThrow(
        NotFoundException
      );
    });

    it('should throw BadRequestException for different asset types', () => {
      const userId1 = '123e4567-e89b-12d3-a456-426614174000';
      const userId2 = '234e5678-e89b-12d3-a456-426614174001';

      const btcWallet = service.createWallet({
        userId: userId1,
        symbol: 'BTC',
      });
      const ethWallet = service.createWallet({
        userId: userId2,
        symbol: 'ETH',
      });

      service.fundWallet({
        assetId: btcWallet.asset.id,
        amount: 100,
        description: 'Initial',
        metadata: {},
      });

      const transferDto = {
        fromAssetId: btcWallet.asset.id,
        toAssetId: ethWallet.asset.id,
        amount: 50,
        description: 'Transfer test',
      };

      expect(() => service.transferFunds(transferDto)).toThrow(
        BadRequestException
      );
      expect(() => service.transferFunds(transferDto)).toThrow(
        /Cannot transfer between different asset types/
      );
    });

    it('should throw BadRequestException if withdrawals are suspended on sender', () => {
      const userId1 = '123e4567-e89b-12d3-a456-426614174000';
      const userId2 = '234e5678-e89b-12d3-a456-426614174001';

      const wallet1 = service.createWallet({ userId: userId1, symbol: 'BTC' });
      const wallet2 = service.createWallet({ userId: userId2, symbol: 'BTC' });

      service.fundWallet({
        assetId: wallet1.asset.id,
        amount: 100,
        description: 'Initial',
        metadata: {},
      });

      // Suspend withdrawals
      const asset = repository.findAssetById(wallet1.asset.id);
      asset.withdrawalActivity = ActivityStatus.SUSPENDED;

      const transferDto = {
        fromAssetId: wallet1.asset.id,
        toAssetId: wallet2.asset.id,
        amount: 50,
        description: 'Transfer test',
      };

      expect(() => service.transferFunds(transferDto)).toThrow(
        BadRequestException
      );
      expect(() => service.transferFunds(transferDto)).toThrow(
        /Withdrawals are currently suspended/
      );
    });

    it('should throw BadRequestException if deposits are suspended on receiver', () => {
      const userId1 = '123e4567-e89b-12d3-a456-426614174000';
      const userId2 = '234e5678-e89b-12d3-a456-426614174001';

      const wallet1 = service.createWallet({ userId: userId1, symbol: 'BTC' });
      const wallet2 = service.createWallet({ userId: userId2, symbol: 'BTC' });

      service.fundWallet({
        assetId: wallet1.asset.id,
        amount: 100,
        description: 'Initial',
        metadata: {},
      });

      // Suspend deposits on receiver
      const asset = repository.findAssetById(wallet2.asset.id);
      asset.depositActivity = ActivityStatus.SUSPENDED;

      const transferDto = {
        fromAssetId: wallet1.asset.id,
        toAssetId: wallet2.asset.id,
        amount: 50,
        description: 'Transfer test',
      };

      expect(() => service.transferFunds(transferDto)).toThrow(
        BadRequestException
      );
      expect(() => service.transferFunds(transferDto)).toThrow(
        /Deposits are currently suspended/
      );
    });

    it('should maintain correct transaction references for both parties', () => {
      const userId1 = '123e4567-e89b-12d3-a456-426614174000';
      const userId2 = '234e5678-e89b-12d3-a456-426614174001';

      const wallet1 = service.createWallet({ userId: userId1, symbol: 'BTC' });
      const wallet2 = service.createWallet({ userId: userId2, symbol: 'BTC' });

      service.fundWallet({
        assetId: wallet1.asset.id,
        amount: 100,
        description: 'Initial',
        metadata: {},
      });

      const result = service.transferFunds({
        fromAssetId: wallet1.asset.id,
        toAssetId: wallet2.asset.id,
        amount: 50,
        description: 'Transfer test',
      });

      expect(result.sender.transaction.transactionReference).toBe(
        result.transactionReference
      );
      expect(result.receiver.transaction.transactionReference).toBe(
        result.transactionReference
      );
      expect(result.transactionReference).toMatch(/^TRF-/);
    });
  });
});
