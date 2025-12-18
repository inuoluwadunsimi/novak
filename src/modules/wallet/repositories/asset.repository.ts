import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Asset } from '../entities/asset.entity';
import { ActivityStatus } from '../enums/wallet.enums';

@Injectable()
export class AssetRepository {
  private assets: Asset[] = [];

  /**
   * Create a new asset
   */
  create(assetData: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>): Asset {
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
  findAll(): Asset[] {
    return this.assets;
  }

  /**
   * Find asset by ID
   */
  findById(id: string): Asset {
    const asset = this.assets.find((a) => a.id === id);
    if (!asset) {
      throw new NotFoundException(`Asset with ID ${id} not found`);
    }
    return asset;
  }

  /**
   * Find assets by user ID
   */
  findByUserId(userId: string): Asset[] {
    return this.assets.filter((a) => a.userId === userId);
  }

  /**
   * Find asset by symbol and user ID
   */
  findBySymbolAndUserId(symbol: string, userId: string): Asset | undefined {
    return this.assets.find((a) => a.symbol === symbol && a.userId === userId);
  }

  /**
   * Update an asset
   */
  update(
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
   */
  updateActivityStatus(
    id: string,
    withdrawalActivity?: ActivityStatus,
    depositActivity?: ActivityStatus
  ): Asset {
    const updateData: Partial<Asset> = {};
    if (withdrawalActivity) updateData.withdrawalActivity = withdrawalActivity;
    if (depositActivity) updateData.depositActivity = depositActivity;

    return this.update(id, updateData);
  }

  /**
   * Delete an asset
   */
  delete(id: string): void {
    const assetIndex = this.assets.findIndex((a) => a.id === id);
    if (assetIndex === -1) {
      throw new NotFoundException(`Asset with ID ${id} not found`);
    }
    this.assets.splice(assetIndex, 1);
  }

  /**
   * Check if asset exists
   */
  exists(id: string): boolean {
    return this.assets.some((a) => a.id === id);
  }
}
