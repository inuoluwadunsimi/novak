import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { WalletRepository } from './repositories/wallet.repository';
import { CreateWalletDto } from './dto/create-wallet.dto';
import { FundWalletDto } from './dto/fund-wallet.dto';
import { TransferFundsDto } from './dto/transfer-funds.dto';
import {
  ActivityStatus,
  ClerkType,
  TransactionStatus,
  EntryType,
} from './enums/wallet.enums';
import { randomUUID } from 'crypto';

@Injectable()
export class WalletService {
  constructor(private readonly walletRepository: WalletRepository) {}


  /**
   * Create a new wallet (this creates a new asset and initializes a ledger entry))
   * @param createWalletDto - Contains userId and symbol
   * @returns The created asset with initial ledger entry
   */
  createWallet(createWalletDto: CreateWalletDto) {
    const { userId, symbol } = createWalletDto;

    // Check if user already has this asset
    const existingAsset = this.walletRepository.findAssetBySymbolAndUserId(
      symbol,
      userId
    );
    if (existingAsset) {
      throw new BadRequestException(
        `User ${userId} already has a wallet for ${symbol}`
      );
    }

    // Create the asset with active status by default
    const asset = this.walletRepository.createAsset({
      symbol,
      userId,
      withdrawalActivity: ActivityStatus.ACTIVE,
      depositActivity: ActivityStatus.ACTIVE,
    });

    // Create initial ledger entry with zero balances
    const initialLedger = this.walletRepository.createLedger({
      assetId: asset.id,
      clerkType: ClerkType.CREDIT,
      transactionId: '00000000-0000-0000-0000-000000000000', // Null UUID for initial entry
      pendingBalance: 0,
      availableBalance: 0,
      pendingDelta: 0,
      availableDelta: 0,
    });

    return {
      asset,
      ledger: initialLedger,
      message: `Wallet created successfully for ${symbol}`,
    };
  }


  /**
   * Fund a wallet (creates credit transaction and ledger entry)
   * this assumes no external provider api is called to  perform the wallet funding
   * @param fundWalletDto - Contains assetId, amount, description, metadata
   * @returns The created transaction and updated ledger entry
   */
  fundWallet(fundWalletDto: FundWalletDto) {
    const { assetId, amount, description, metadata } = fundWalletDto;

    // Verify asset exists
    const asset = this.walletRepository.findAssetById(assetId);
    if (!asset) {
      throw new NotFoundException(`Asset with ID ${assetId} not found`);
    }

    // Check if deposits are allowed
    if (asset.depositActivity !== ActivityStatus.ACTIVE) {
      throw new BadRequestException(
        `Deposits are currently suspended for this asset`
      );
    }
    /** in a case where there is an external provider api call to perform the funding,
     * the ledger delta is updated on the api call but the balance is not increased
     * until the provider confirms the transaction is completed.
     * soon as the provider confirms the transaction is completed,
     * the available balance is updated
      **/

    // Get current balances
    const currentBalances = this.walletRepository.getCurrentBalances(assetId);
    const currentAvailableBalance = currentBalances?.availableBalance || 0;
    const currentPendingBalance = currentBalances?.pendingBalance || 0;

    // Create the transaction reference
    const transactionReference = `FND-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Create credit transaction
    const transaction = this.walletRepository.createTransaction({
      assetId,
      transactionStatus: TransactionStatus.COMPLETED,
      date: new Date(),
      amount,
      metadata: metadata || {},
      transactionReference,
      clerkType: ClerkType.CREDIT,
      description: description || 'Wallet funding',
      entryType: EntryType.TRANSFER,
    });

    // Create new ledger entry with updated balances
    const newLedger = this.walletRepository.createLedger({
      assetId,
      clerkType: ClerkType.CREDIT,
      transactionId: transaction.id,
      pendingBalance: currentPendingBalance,
      availableBalance: currentAvailableBalance + amount,
      pendingDelta: 0,
      availableDelta: amount,
    });

    return {
      transaction,
      ledger: newLedger,
      previousBalance: currentAvailableBalance,
      newBalance: currentAvailableBalance + amount,
      message: `Wallet funded successfully with ${amount}`,
    };
  }


  /**
   * Transfer funds between wallets
   * this assumes no external provider api is called to perform the transfer
   * @param transferFundsDto - Contains fromAssetId, toAssetId, amount, description
   * @returns Details of both debit and credit transactions
   */
  transferFunds(transferFundsDto: TransferFundsDto) {
    const { fromAssetId, toAssetId, amount, description } = transferFundsDto;

    // Validate that sender and receiver are different
    if (fromAssetId === toAssetId) {
      throw new BadRequestException('Cannot transfer to the same wallet');
    }

    // Verify both assets exist
    const fromAsset = this.walletRepository.findAssetById(fromAssetId);
    if (!fromAsset) {
      throw new NotFoundException(
        `Sender asset with ID ${fromAssetId} not found`
      );
    }

    const toAsset = this.walletRepository.findAssetById(toAssetId);
    if (!toAsset) {
      throw new NotFoundException(
        `Receiver asset with ID ${toAssetId} not found`
      );
    }

    // Validate same symbol (can't transfer BTC to ETH)
    if (fromAsset.symbol !== toAsset.symbol) {
      throw new BadRequestException(
        `Cannot transfer between different asset types (${fromAsset.symbol} -> ${toAsset.symbol})`
      );
    }

    // Check if withdrawals are allowed on sender
    if (fromAsset.withdrawalActivity !== ActivityStatus.ACTIVE) {
      throw new BadRequestException(
        'Withdrawals are currently suspended for the sender wallet'
      );
    }

    // Check if deposits are allowed on receiver
    if (toAsset.depositActivity !== ActivityStatus.ACTIVE) {
      throw new BadRequestException(
        'Deposits are currently suspended for the receiver wallet'
      );
    }

    // Get sender's current balance
    const senderBalances =
      this.walletRepository.getCurrentBalances(fromAssetId);
    const senderAvailableBalance = senderBalances?.availableBalance || 0;
    const senderPendingBalance = senderBalances?.pendingBalance || 0;

    // Validate sufficient balance
    if (senderAvailableBalance < amount) {
      throw new BadRequestException(
        `Insufficient balance. Available: ${senderAvailableBalance}, Required: ${amount}`
      );
    }

    // Get receiver's current balance
    const receiverBalances =
      this.walletRepository.getCurrentBalances(toAssetId);
    const receiverAvailableBalance = receiverBalances?.availableBalance || 0;
    const receiverPendingBalance = receiverBalances?.pendingBalance || 0;

    // Create shared transaction reference
    const transactionReference = `TRF-${randomUUID().slice(0, 8).toUpperCase()}`;
    const transferDescription =
      description || `Transfer from ${fromAsset.userId} to ${toAsset.userId}`;

    // Create DEBIT transaction for sender
    const debitTransaction = this.walletRepository.createTransaction({
      assetId: fromAssetId,
      transactionStatus: TransactionStatus.COMPLETED,
      date: new Date(),
      amount,
      metadata: {
        transferType: 'outgoing',
        counterpartyAssetId: toAssetId,
        counterpartyUserId: toAsset.userId,
      },
      transactionReference,
      clerkType: ClerkType.DEBIT,
      description: transferDescription,
      entryType: EntryType.TRANSFER,
    });

    // Create debit ledger entry for sender (decrease balance)
    const debitLedger = this.walletRepository.createLedger({
      assetId: fromAssetId,
      clerkType: ClerkType.DEBIT,
      transactionId: debitTransaction.id,
      pendingBalance: senderPendingBalance,
      availableBalance: senderAvailableBalance - amount,
      pendingDelta: 0,
      availableDelta: -amount,
    });

    // Create CREDIT transaction for receiver
    const creditTransaction = this.walletRepository.createTransaction({
      assetId: toAssetId,
      transactionStatus: TransactionStatus.COMPLETED,
      date: new Date(),
      amount,
      metadata: {
        transferType: 'incoming',
        counterpartyAssetId: fromAssetId,
        counterpartyUserId: fromAsset.userId,
      },
      transactionReference,
      clerkType: ClerkType.CREDIT,
      description: transferDescription,
      entryType: EntryType.TRANSFER,
    });

    // Create credit ledger entry for receiver (increase balance)
    const creditLedger = this.walletRepository.createLedger({
      assetId: toAssetId,
      clerkType: ClerkType.CREDIT,
      transactionId: creditTransaction.id,
      pendingBalance: receiverPendingBalance,
      availableBalance: receiverAvailableBalance + amount,
      pendingDelta: 0,
      availableDelta: amount,
    });

    return {
      transactionReference,
      sender: {
        assetId: fromAssetId,
        userId: fromAsset.userId,
        transaction: debitTransaction,
        ledger: debitLedger,
        previousBalance: senderAvailableBalance,
        newBalance: senderAvailableBalance - amount,
      },
      receiver: {
        assetId: toAssetId,
        userId: toAsset.userId,
        transaction: creditTransaction,
        ledger: creditLedger,
        previousBalance: receiverAvailableBalance,
        newBalance: receiverAvailableBalance + amount,
      },
      amount,
      message: `Successfully transferred ${amount} ${fromAsset.symbol}`,
    };
  }


  /**
   * Get comprehensive wallet details including balance and transaction history
   * @param assetId - The wallet/asset ID
   * @returns Complete wallet information with transactions
   */
  getWalletDetails(assetId: string) {
    // Get asset information
    const asset = this.walletRepository.findAssetById(assetId);
    if (!asset) {
      throw new NotFoundException(`Wallet with ID ${assetId} not found`);
    }

    // Get current balances from the latest ledger entry
    const balances = this.walletRepository.getCurrentBalances(assetId);
    const availableBalance = balances?.availableBalance || 0;
    const pendingBalance = balances?.pendingBalance || 0;

    // Get transaction history
    const transactions =
      this.walletRepository.findTransactionsByAssetId(assetId);

    // Sort transactions by date (most recent first)
    const sortedTransactions = transactions.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return {
      id: asset.id,
      userId: asset.userId,
      symbol: asset.symbol,
      availableBalance,
      pendingBalance,
      withdrawalActivity: asset.withdrawalActivity,
      depositActivity: asset.depositActivity,
      createdAt: asset.createdAt,
      updatedAt: asset.updatedAt,
      transactions: sortedTransactions,
      transactionCount: transactions.length,
    };
  }




  getAssetLedgerHistory(assetId: string) {
    return this.walletRepository.getAssetLedgerHistory(assetId);
  }

  getAssetBalances(assetId: string) {
    return this.walletRepository.getCurrentBalances(assetId);
  }
}
