import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Ledger } from '../entities/ledger.entity';
import { ClerkType } from '../enums/wallet.enums';

@Injectable()
export class LedgerRepository {
  private ledgers: Ledger[] = [];

  /**
   * Create a new ledger entry
   */
  create(ledgerData: Omit<Ledger, 'id' | 'createdAt' | 'updatedAt'>): Ledger {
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
  findAll(): Ledger[] {
    return this.ledgers;
  }

  /**
   * Find ledger entry by ID
   */
  findById(id: string): Ledger {
    const ledger = this.ledgers.find((l) => l.id === id);
    if (!ledger) {
      throw new NotFoundException(`Ledger entry with ID ${id} not found`);
    }
    return ledger;
  }

  /**
   * Find ledger entries by asset ID
   */
  findByAssetId(assetId: string): Ledger[] {
    return this.ledgers.filter((l) => l.assetId === assetId);
  }

  /**
   * Find ledger entries by transaction ID
   */
  findByTransactionId(transactionId: string): Ledger[] {
    return this.ledgers.filter((l) => l.transactionId === transactionId);
  }

  /**
   * Find ledger entries by clerk type
   */
  findByClerkType(clerkType: ClerkType): Ledger[] {
    return this.ledgers.filter((l) => l.clerkType === clerkType);
  }

  /**
   * Find ledger entries by asset ID and clerk type
   */
  findByAssetIdAndClerkType(assetId: string, clerkType: ClerkType): Ledger[] {
    return this.ledgers.filter(
      (l) => l.assetId === assetId && l.clerkType === clerkType
    );
  }

  /**
   * Get latest ledger entry for an asset
   */
  findLatestByAssetId(assetId: string): Ledger | undefined {
    const assetLedgers = this.findByAssetId(assetId);
    if (assetLedgers.length === 0) {
      return undefined;
    }
    return assetLedgers.reduce((latest, current) =>
      current.id > latest.id ? current : latest
    );
  }

  /**
   * Get current balances for an asset
   */
  getCurrentBalances(assetId: string): {
    pendingBalance: number;
    availableBalance: number;
  } | null {
    const latestEntry = this.findLatestByAssetId(assetId);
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
  update(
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
  delete(id: string): void {
    const ledgerIndex = this.ledgers.findIndex((l) => l.id === id);
    if (ledgerIndex === -1) {
      throw new NotFoundException(`Ledger entry with ID ${id} not found`);
    }
    this.ledgers.splice(ledgerIndex, 1);
  }

  /**
   * Delete all ledger entries for an asset
   */
  deleteByAssetId(assetId: string): void {
    this.ledgers = this.ledgers.filter((l) => l.assetId !== assetId);
  }

  /**
   * Check if ledger entry exists
   */
  exists(id: string): boolean {
    return this.ledgers.some((l) => l.id === id);
  }

  /**
   * Get ledger history for an asset (sorted by creation date)
   */
  getAssetHistory(assetId: string): Ledger[] {
    return this.findByAssetId(assetId).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    );
  }
}
