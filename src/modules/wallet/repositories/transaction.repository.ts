import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Transaction } from '../entities/transaction.entity';
import { TransactionStatus, ClerkType, EntryType } from '../enums/wallet.enums';

@Injectable()
export class TransactionRepository {
  private transactions: Transaction[] = [];

  /**
   * Create a new transaction
   */
  create(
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
  findAll(): Transaction[] {
    return this.transactions;
  }

  /**
   * Find transaction by ID
   */
  findById(id: string): Transaction {
    const transaction = this.transactions.find((t) => t.id === id);
    if (!transaction) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }
    return transaction;
  }

  /**
   * Find transaction by reference
   */
  findByReference(transactionReference: string): Transaction | undefined {
    return this.transactions.find(
      (t) => t.transactionReference === transactionReference
    );
  }

  /**
   * Find transactions by asset ID
   */
  findByAssetId(assetId: string): Transaction[] {
    return this.transactions.filter((t) => t.assetId === assetId);
  }

  /**
   * Find transactions by status
   */
  findByStatus(status: TransactionStatus): Transaction[] {
    return this.transactions.filter((t) => t.transactionStatus === status);
  }

  /**
   * Find transactions by clerk type (debit/credit)
   */
  findByClerkType(clerkType: ClerkType): Transaction[] {
    return this.transactions.filter((t) => t.clerkType === clerkType);
  }

  /**
   * Find transactions by entry type
   */
  findByEntryType(entryType: EntryType): Transaction[] {
    return this.transactions.filter((t) => t.entryType === entryType);
  }

  /**
   * Find transactions by date range
   */
  findByDateRange(startDate: Date, endDate: Date): Transaction[] {
    return this.transactions.filter(
      (t) => t.date >= startDate && t.date <= endDate
    );
  }

  /**
   * Find transactions by asset ID and status
   */
  findByAssetIdAndStatus(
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
  update(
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
  updateStatus(id: string, status: TransactionStatus): Transaction {
    return this.update(id, { transactionStatus: status });
  }

  /**
   * Delete a transaction
   */
  delete(id: string): void {
    const transactionIndex = this.transactions.findIndex((t) => t.id === id);
    if (transactionIndex === -1) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }
    this.transactions.splice(transactionIndex, 1);
  }

  /**
   * Check if transaction exists
   */
  exists(id: string): boolean {
    return this.transactions.some((t) => t.id === id);
  }

  /**
   * Check if transaction reference exists
   */
  referenceExists(transactionReference: string): boolean {
    return this.transactions.some(
      (t) => t.transactionReference === transactionReference
    );
  }
}
