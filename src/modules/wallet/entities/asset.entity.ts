import { ActivityStatus } from '../enums/wallet.enums';

export class Asset {
  id: string;
  symbol: string;
  userId: string;
  withdrawalActivity: ActivityStatus;
  depositActivity: ActivityStatus;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<Asset>) {
    Object.assign(this, partial);
  }
}
