import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Asset } from '../entities/asset.entity';
import { Transaction } from '../entities/transaction.entity';
import { Ledger } from '../entities/ledger.entity';
import {
  ActivityStatus,
  TransactionStatus,
  ClerkType,
  EntryType,
} from '../enums/wallet.enums';

@Injectable()
export class WalletRepository {
  // In-memory storage
  private assets: Asset[] = [];
  private transactions: Transaction[] = [];
  private ledgers: Ledger[] = [];

  // ==================== ASSET METHODS ====================

  /**
   * Create a new asset
   */
  createAsset(assetData: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>): Asset {
    const asset = new Asset({
      id: randomUUID(),
      ...assetData,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    this.assets.push(asset);
    return asset;
  }

  /**
   * Find all assets
   */
  findAllAssets(): Asset[] {
    return this.assets;
  }

  /**
   * Find asset by ID
   */
  findAssetById(id: string): Asset {
    const asset = this.assets.find((a) => a.id === id);
    if (!asset) {
      throw new NotFoundException(`Asset with ID ${id} not found`);
    }
    return asset;
  }

  /**
   * Find assets by user ID
   */
  findAssetsByUserId(userId: string): Asset[] {
    return this.assets.filter((a) => a.userId === userId);
  }

  /**
   * Find asset by symbol and user ID
   */
  findAssetBySymbolAndUserId(
    symbol: string,
    userId: string
  ): Asset | undefined {
    return this.assets.find((a) => a.symbol === symbol && a.userId === userId);
  }

  /**
   * Update an asset
   */
  updateAsset(
    id: string,
    updateData: Partial<Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>>
  ): Asset {
    const assetIndex = this.assets.findIndex((a) => a.id === id);
    if (assetIndex === -1) {
      throw new NotFoundException(`Asset with ID ${id} not found`);
    }

    this.assets[assetIndex] = {
      ...this.assets[assetIndex],
      ...updateData,
      updatedAt: new Date(),
    };

    return this.assets[assetIndex];
  }

  /**
   * Update asset activity status
   * this can be used to enable/disable deposits and withdrawals
   */
  updateAssetActivityStatus(
    id: string,
    withdrawalActivity?: ActivityStatus,
    depositActivity?: ActivityStatus
  ): Asset {
    const updateData: Partial<Asset> = {};
    if (withdrawalActivity) updateData.withdrawalActivity = withdrawalActivity;
    if (depositActivity) updateData.depositActivity = depositActivity;

    return this.updateAsset(id, updateData);
  }

  /**
   * Delete an asset
   */
  deleteAsset(id: string): void {
    const assetIndex = this.assets.findIndex((a) => a.id === id);
    if (assetIndex === -1) {
      throw new NotFoundException(`Asset with ID ${id} not found`);
    }
    this.assets.splice(assetIndex, 1);
  }

  /**
   * Check if asset exists
   */
  assetExists(id: string): boolean {
    return this.assets.some((a) => a.id === id);
  }

  // ==================== TRANSACTION METHODS ====================

  /**
   * Create a new transaction
   */
  createTransaction(
    transactionData: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>
  ): Transaction {
    const transaction = new Transaction({
      id: randomUUID(),
      ...transactionData,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    this.transactions.push(transaction);
    return transaction;
  }

  /**
   * Find all transactions
   */
  findAllTransactions(): Transaction[] {
    return this.transactions;
  }

  /**
   * Find transaction by ID
   */
  findTransactionById(id: string): Transaction {
    const transaction = this.transactions.find((t) => t.id === id);
    if (!transaction) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }
    return transaction;
  }

  /**
   * Find transaction by reference
   */
  findTransactionByReference(
    transactionReference: string
  ): Transaction | undefined {
    return this.transactions.find(
      (t) => t.transactionReference === transactionReference
    );
  }

  /**
   * Find transactions by asset ID
   */
  findTransactionsByAssetId(assetId: string): Transaction[] {
    return this.transactions.filter((t) => t.assetId === assetId);
  }

  /**
   * Find transactions by status
   */
  findTransactionsByStatus(status: TransactionStatus): Transaction[] {
    return this.transactions.filter((t) => t.transactionStatus === status);
  }

  /**
   * Find transactions by clerk type (debit/credit)
   */
  findTransactionsByClerkType(clerkType: ClerkType): Transaction[] {
    return this.transactions.filter((t) => t.clerkType === clerkType);
  }

  /**
   * Find transactions by entry type
   */
  findTransactionsByEntryType(entryType: EntryType): Transaction[] {
    return this.transactions.filter((t) => t.entryType === entryType);
  }

  /**
   * Find transactions by date range
   */
  findTransactionsByDateRange(startDate: Date, endDate: Date): Transaction[] {
    return this.transactions.filter(
      (t) => t.date >= startDate && t.date <= endDate
    );
  }

  /**
   * Find transactions by asset ID and status
   */
  findTransactionsByAssetIdAndStatus(
    assetId: string,
    status: TransactionStatus
  ): Transaction[] {
    return this.transactions.filter(
      (t) => t.assetId === assetId && t.transactionStatus === status
    );
  }

  /**
   * Update a transaction
   */
  updateTransaction(
    id: string,
    updateData: Partial<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>>
  ): Transaction {
    const transactionIndex = this.transactions.findIndex((t) => t.id === id);
    if (transactionIndex === -1) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }

    this.transactions[transactionIndex] = {
      ...this.transactions[transactionIndex],
      ...updateData,
      updatedAt: new Date(),
    };

    return this.transactions[transactionIndex];
  }

  /**
   * Update transaction status
   */
  updateTransactionStatus(id: string, status: TransactionStatus): Transaction {
    return this.updateTransaction(id, { transactionStatus: status });
  }

  /**
   * Delete a transaction
   */
  deleteTransaction(id: string): void {
    const transactionIndex = this.transactions.findIndex((t) => t.id === id);
    if (transactionIndex === -1) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }
    this.transactions.splice(transactionIndex, 1);
  }

  /**
   * Check if transaction exists
   */
  transactionExists(id: string): boolean {
    return this.transactions.some((t) => t.id === id);
  }

  /**
   * Check if transaction reference exists
   */
  transactionReferenceExists(transactionReference: string): boolean {
    return this.transactions.some(
      (t) => t.transactionReference === transactionReference
    );
  }

  // ==================== LEDGER METHODS ====================

  /**
   * Create a new ledger entry
   */
  createLedger(
    ledgerData: Omit<Ledger, 'id' | 'createdAt' | 'updatedAt'>
  ): Ledger {
    const ledger = new Ledger({
      id: randomUUID(),
      ...ledgerData,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    this.ledgers.push(ledger);
    return ledger;
  }

  /**
   * Find all ledger entries
   */
  findAllLedgers(): Ledger[] {
    return this.ledgers;
  }

  /**
   * Find ledger entry by ID
   */
  findLedgerById(id: string): Ledger {
    const ledger = this.ledgers.find((l) => l.id === id);
    if (!ledger) {
      throw new NotFoundException(`Ledger entry with ID ${id} not found`);
    }
    return ledger;
  }

  /**
   * Find ledger entries by asset ID
   */
  findLedgersByAssetId(assetId: string): Ledger[] {
    return this.ledgers.filter((l) => l.assetId === assetId);
  }

  /**
   * Find ledger entries by transaction ID
   */
  findLedgersByTransactionId(transactionId: string): Ledger[] {
    return this.ledgers.filter((l) => l.transactionId === transactionId);
  }

  /**
   * Find ledger entries by clerk type
   */
  findLedgersByClerkType(clerkType: ClerkType): Ledger[] {
    return this.ledgers.filter((l) => l.clerkType === clerkType);
  }

  /**
   * Find ledger entries by asset ID and clerk type
   */
  findLedgersByAssetIdAndClerkType(
    assetId: string,
    clerkType: ClerkType
  ): Ledger[] {
    return this.ledgers.filter(
      (l) => l.assetId === assetId && l.clerkType === clerkType
    );
  }

  /**
   * Get latest ledger entry for an asset
   */
  findLatestLedgerByAssetId(assetId: string): Ledger | undefined {
    const assetLedgers = this.findLedgersByAssetId(assetId);
    if (assetLedgers.length === 0) {
      return undefined;
    }
    // Sort by creation date and return the most recent
    return assetLedgers.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    )[0];
  }

  /**
   * Get current balances for an asset
   */
  getCurrentBalances(assetId: string): {
    pendingBalance: number;
    availableBalance: number;
  } | null {
    const latestEntry = this.findLatestLedgerByAssetId(assetId);
    if (!latestEntry) {
      return null;
    }
    return {
      pendingBalance: latestEntry.pendingBalance,
      availableBalance: latestEntry.availableBalance,
    };
  }

  /**
   * Update a ledger entry
   */
  updateLedger(
    id: string,
    updateData: Partial<Omit<Ledger, 'id' | 'createdAt' | 'updatedAt'>>
  ): Ledger {
    const ledgerIndex = this.ledgers.findIndex((l) => l.id === id);
    if (ledgerIndex === -1) {
      throw new NotFoundException(`Ledger entry with ID ${id} not found`);
    }

    this.ledgers[ledgerIndex] = {
      ...this.ledgers[ledgerIndex],
      ...updateData,
      updatedAt: new Date(),
    };

    return this.ledgers[ledgerIndex];
  }

  /**
   * Delete a ledger entry
   */
  deleteLedger(id: string): void {
    const ledgerIndex = this.ledgers.findIndex((l) => l.id === id);
    if (ledgerIndex === -1) {
      throw new NotFoundException(`Ledger entry with ID ${id} not found`);
    }
    this.ledgers.splice(ledgerIndex, 1);
  }

  /**
   * Delete all ledger entries for an asset
   */
  deleteLedgersByAssetId(assetId: string): void {
    this.ledgers = this.ledgers.filter((l) => l.assetId !== assetId);
  }

  /**
   * Check if ledger entry exists
   */
  ledgerExists(id: string): boolean {
    return this.ledgers.some((l) => l.id === id);
  }

  /**
   * Get ledger history for an asset (sorted by creation date)
   */
  getAssetLedgerHistory(assetId: string): Ledger[] {
    return this.findLedgersByAssetId(assetId).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    );
  }
}
