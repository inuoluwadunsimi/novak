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
import { dollarsToCents, centsToDollars } from './utils/currency.utils';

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
   * @param fundWalletDto - Contains assetId, amount (in dollars), description, metadata
   * @returns The created transaction and updated ledger entry
   */
  fundWallet(fundWalletDto: FundWalletDto) {
    const { assetId, amount, description, metadata, idempotencyKey } =
      fundWalletDto;

    // Convert amount from dollars to cents for storage
    const amountInCents = dollarsToCents(amount);


    // Idempotency check: if idempotency key is provided, check for existing transaction
    if (idempotencyKey) {
      const existingTransaction =
        this.walletRepository.findTransactionByReference(idempotencyKey);
      if (existingTransaction) {
        // Return the existing transaction result instead of creating a duplicate
        const existingLedger = this.walletRepository.findLedgersByTransactionId(
          existingTransaction.id
        )[0];

        const previousBalanceInCents = existingLedger
          ? existingLedger.availableBalance - existingLedger.availableDelta
          : 0;

        return {
          transaction: {
            ...existingTransaction,
            amount: centsToDollars(existingTransaction.amount), // Convert back to dollars for response
          },
          ledger: {
            ...existingLedger,
            availableBalance: centsToDollars(existingLedger.availableBalance),
            pendingBalance: centsToDollars(existingLedger.pendingBalance),
            availableDelta: centsToDollars(existingLedger.availableDelta),
            pendingDelta: centsToDollars(existingLedger.pendingDelta),
          },
          previousBalance: centsToDollars(previousBalanceInCents),
          newBalance: centsToDollars(existingLedger?.availableBalance || 0),
          message: `Wallet funded successfully with $${amount} (idempotent response)`,
          isIdempotent: true,
        };
      }
    }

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

    // Get current balances (stored in cents)
    const currentBalances = this.walletRepository.getCurrentBalances(assetId);
    const currentAvailableBalance = currentBalances?.availableBalance || 0;
    const currentPendingBalance = currentBalances?.pendingBalance || 0;

    // Create the transaction reference - use idempotency key if provided
    const transactionReference =
      idempotencyKey || `FND-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Create credit transaction (amount stored in cents)
    const transaction = this.walletRepository.createTransaction({
      assetId,
      transactionStatus: TransactionStatus.COMPLETED,
      date: new Date(),
      amount: amountInCents, // Store in cents
      metadata: metadata || {},
      transactionReference,
      clerkType: ClerkType.CREDIT,
      description: description || 'Wallet funding',
      entryType: EntryType.FUNDING,
    });

    // Create new ledger entry with updated balances (stored in cents)
    const newLedger = this.walletRepository.createLedger({
      assetId,
      clerkType: ClerkType.CREDIT,
      transactionId: transaction.id,
      pendingBalance: currentPendingBalance,
      availableBalance: currentAvailableBalance + amountInCents,
      pendingDelta: 0,
      availableDelta: amountInCents,
    });

    return {
      transaction: {
        ...transaction,
        amount: centsToDollars(transaction.amount), // Convert back to dollars for response
      },
      ledger: {
        ...newLedger,
        availableBalance: centsToDollars(newLedger.availableBalance),
        pendingBalance: centsToDollars(newLedger.pendingBalance),
        availableDelta: centsToDollars(newLedger.availableDelta),
        pendingDelta: centsToDollars(newLedger.pendingDelta),
      },
      previousBalance: centsToDollars(currentAvailableBalance),
      newBalance: centsToDollars(currentAvailableBalance + amountInCents),
      message: `Wallet funded successfully with $${amount}`,
      isIdempotent: false,
    };
  }

  /**
   * Transfer funds between wallets
   * this assumes no external provider api is called to perform the transfer
   * @param transferFundsDto - Contains fromAssetId, toAssetId, amount (in dollars), description
   * @returns Details of both debit and credit transactions
   */
  transferFunds(transferFundsDto: TransferFundsDto) {
    const { fromAssetId, toAssetId, amount, description, idempotencyKey } =
      transferFundsDto;

    // Convert amount from dollars to cents for storage
    const amountInCents = dollarsToCents(amount);

    // Idempotency check: if idempotency key is provided, check for existing transaction
    if (idempotencyKey) {
      const existingTransaction =
        this.walletRepository.findTransactionByReference(idempotencyKey);
      if (existingTransaction) {
        // Find both related transactions (debit and credit) using the same reference
        const allTransactionsWithRef = this.walletRepository
          .findAllTransactions()
          .filter((t) => t.transactionReference === idempotencyKey);

        const debitTx = allTransactionsWithRef.find(
          (t) => t.clerkType === ClerkType.DEBIT
        );
        const creditTx = allTransactionsWithRef.find(
          (t) => t.clerkType === ClerkType.CREDIT
        );

        if (debitTx && creditTx) {
          const debitLedger = this.walletRepository.findLedgersByTransactionId(
            debitTx.id
          )[0];
          const creditLedger = this.walletRepository.findLedgersByTransactionId(
            creditTx.id
          )[0];

          const senderAsset = this.walletRepository.findAssetById(
            debitTx.assetId
          );
          const receiverAsset = this.walletRepository.findAssetById(
            creditTx.assetId
          );

          return {
            transactionReference: idempotencyKey,
            assetId: debitTx.assetId,
            userId: senderAsset.userId,
            transaction: {
              ...debitTx,
              amount: centsToDollars(debitTx.amount),
            },
            ledger: {
              ...debitLedger,
              availableBalance: centsToDollars(debitLedger.availableBalance),
              pendingBalance: centsToDollars(debitLedger.pendingBalance),
              availableDelta: centsToDollars(debitLedger.availableDelta),
              pendingDelta: centsToDollars(debitLedger.pendingDelta),
            },
            previousBalance: centsToDollars(
              debitLedger.availableBalance - debitLedger.availableDelta
            ),
            newBalance: centsToDollars(debitLedger.availableBalance),
            amount,
            message: `Successfully transferred $${amount} ${senderAsset.symbol} (idempotent response)`,
            isIdempotent: true,
          };
        }
      }
    }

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

    // Get sender's current balance (stored in cents)
    const senderBalances =
      this.walletRepository.getCurrentBalances(fromAssetId);
    const senderAvailableBalance = senderBalances?.availableBalance || 0;
    const senderPendingBalance = senderBalances?.pendingBalance || 0;

    // Validate sufficient balance (compare in cents)
    if (senderAvailableBalance < amountInCents) {
      throw new BadRequestException(
        `Insufficient balance. Available: $${centsToDollars(senderAvailableBalance)}, Required: $${amount}`
      );
    }

    // Get receiver's current balance (stored in cents)
    const receiverBalances =
      this.walletRepository.getCurrentBalances(toAssetId);
    const receiverAvailableBalance = receiverBalances?.availableBalance || 0;
    const receiverPendingBalance = receiverBalances?.pendingBalance || 0;

    // Create shared transaction reference - use idempotency key if provided
    const transactionReference =
      idempotencyKey || `TRF-${randomUUID().slice(0, 8).toUpperCase()}`;
    const transferDescription =
      description || `Transfer from ${fromAsset.userId} to ${toAsset.userId}`;

    // Create DEBIT transaction for sender (amount stored in cents)
    const debitTransaction = this.walletRepository.createTransaction({
      assetId: fromAssetId,
      transactionStatus: TransactionStatus.COMPLETED,
      date: new Date(),
      amount: amountInCents,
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

    // Create debit ledger entry for sender (decrease balance, stored in cents)
    const debitLedger = this.walletRepository.createLedger({
      assetId: fromAssetId,
      clerkType: ClerkType.DEBIT,
      transactionId: debitTransaction.id,
      pendingBalance: senderPendingBalance,
      availableBalance: senderAvailableBalance - amountInCents,
      pendingDelta: 0,
      availableDelta: -amountInCents,
    });

    // Create CREDIT transaction for receiver (amount stored in cents)
    const creditTransaction = this.walletRepository.createTransaction({
      assetId: toAssetId,
      transactionStatus: TransactionStatus.COMPLETED,
      date: new Date(),
      amount: amountInCents,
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

    // Create credit ledger entry for receiver (increase balance, stored in cents)
    const creditLedger = this.walletRepository.createLedger({
      assetId: toAssetId,
      clerkType: ClerkType.CREDIT,
      transactionId: creditTransaction.id,
      pendingBalance: receiverPendingBalance,
      availableBalance: receiverAvailableBalance + amountInCents,
      pendingDelta: 0,
      availableDelta: amountInCents,
    });

    return {
      transactionReference,
      assetId: fromAssetId,
      userId: fromAsset.userId,
      transaction: {
        ...debitTransaction,
        amount: centsToDollars(debitTransaction.amount), // Convert back to dollars
      },
      ledger: {
        ...debitLedger,
        availableBalance: centsToDollars(debitLedger.availableBalance),
        pendingBalance: centsToDollars(debitLedger.pendingBalance),
        availableDelta: centsToDollars(debitLedger.availableDelta),
        pendingDelta: centsToDollars(debitLedger.pendingDelta),
      },
      previousBalance: centsToDollars(senderAvailableBalance),
      newBalance: centsToDollars(senderAvailableBalance - amountInCents),
      amount,
      message: `Successfully transferred $${amount} ${fromAsset.symbol}`,
      isIdempotent: false,
    };
  }

  /**
   * Get comprehensive wallet details including balance and transaction history
   * @param assetId - The wallet/asset ID
   * @returns Complete wallet information with transactions (balances in dollars)
   */
  getWalletDetails(assetId: string) {
    // Get asset information
    const asset = this.walletRepository.findAssetById(assetId);
    if (!asset) {
      throw new NotFoundException(`Wallet with ID ${assetId} not found`);
    }

    // Get current balances from the latest ledger entry (stored in cents)
    const balances = this.walletRepository.getCurrentBalances(assetId);
    const availableBalanceInCents = balances?.availableBalance || 0;
    const pendingBalanceInCents = balances?.pendingBalance || 0;

    // Get transaction history
    const transactions =
      this.walletRepository.findTransactionsByAssetId(assetId);

    // Sort transactions by date (most recent first) and convert amounts to dollars
    const sortedTransactions = transactions
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((tx) => ({
        ...tx,
        amount: centsToDollars(tx.amount), // Convert to dollars
      }));

    return {
      id: asset.id,
      userId: asset.userId,
      symbol: asset.symbol,
      availableBalance: centsToDollars(availableBalanceInCents), // Convert to dollars
      pendingBalance: centsToDollars(pendingBalanceInCents), // Convert to dollars
      withdrawalActivity: asset.withdrawalActivity,
      depositActivity: asset.depositActivity,
      createdAt: asset.createdAt,
      updatedAt: asset.updatedAt,
      transactions: sortedTransactions,
      transactionCount: transactions.length,
    };
  }

  getAssetLedgerHistory(assetId: string) {
    const ledgerHistory = this.walletRepository.getAssetLedgerHistory(assetId);
    // Convert ledger balances from cents to dollars
    return ledgerHistory.map((ledger) => ({
      ...ledger,
      availableBalance: centsToDollars(ledger.availableBalance),
      pendingBalance: centsToDollars(ledger.pendingBalance),
      availableDelta: centsToDollars(ledger.availableDelta),
      pendingDelta: centsToDollars(ledger.pendingDelta),
    }));
  }

  getAssetBalances(assetId: string) {
    const balances = this.walletRepository.getCurrentBalances(assetId);
    if (!balances) {
      return null;
    }
    // Convert balances from cents to dollars
    return {
      availableBalance: centsToDollars(balances.availableBalance),
      pendingBalance: centsToDollars(balances.pendingBalance),
    };
  }

  /**
   * Get all assets/wallets for a user
   */
  getUserAssets(userId: string) {
    return this.walletRepository.findAssetsByUserId(userId);
  }

  /**
   * Get all transactions for an asset (amounts in dollars)
   */
  getAssetTransactions(assetId: string) {
    const transactions =
      this.walletRepository.findTransactionsByAssetId(assetId);
    // Convert transaction amounts from cents to dollars
    return transactions.map((tx) => ({
      ...tx,
      amount: centsToDollars(tx.amount),
    }));
  }
}
