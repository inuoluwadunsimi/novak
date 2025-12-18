import { TransactionStatus, ClerkType, EntryType } from '../enums/wallet.enums';

export class Transaction {
  id: string;
  assetId: string;
  transactionStatus: TransactionStatus;
  date: Date;
  amount: number;
  metadata: Record<string, any>;
  transactionReference: string;
  clerkType: ClerkType;
  description: string;
  entryType: EntryType;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<Transaction>) {
    Object.assign(this, partial);
  }
}
