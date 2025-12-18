import { ClerkType } from '../enums/wallet.enums';

export class Ledger {
  id: string;
  assetId: string;
  clerkType: ClerkType;
  transactionId: string;
  pendingBalance: number;
  availableBalance: number;
  pendingDelta: number;
  availableDelta: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<Ledger>) {
    Object.assign(this, partial);
  }
}
