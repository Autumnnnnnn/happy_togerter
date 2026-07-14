import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { StorageStrategy, StorageType } from './storage-strategy.interface';
import { LocalStorageStrategy } from './local-storage.strategy';
import { OssStorageStrategy } from './oss-storage.strategy';

@Injectable()
export class UploadsService {
  private readonly strategies: Map<StorageType, StorageStrategy>;
  private readonly currentStrategy: StorageStrategy;

  constructor(
    private readonly localStorageStrategy: LocalStorageStrategy,
    private readonly ossStorageStrategy: OssStorageStrategy,
  ) {
    this.strategies = new Map<StorageType, StorageStrategy>([
      [StorageType.LOCAL, localStorageStrategy],
      [StorageType.OSS, ossStorageStrategy],
    ]);

    const storageType = process.env.STORAGE_TYPE as StorageType || StorageType.LOCAL;
    this.currentStrategy = this.strategies.get(storageType) || localStorageStrategy;
  }

  async uploadImage(file: Express.Multer.File): Promise<{ url: string; filename: string }> {
    if (!file) {
      throw new InternalServerErrorException('文件上传失败：文件为空');
    }

    const ext = file.originalname.split('.').pop()?.toLowerCase();
    const allowedExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    
    if (!ext || !allowedExts.includes(ext)) {
      throw new InternalServerErrorException('文件上传失败：只允许上传图片文件（jpg、jpeg、png、gif、webp）');
    }

    try {
      return await this.currentStrategy.upload(file);
    } catch (error) {
      throw new InternalServerErrorException(`文件上传失败：${error.message}`);
    }
  }

  async deleteImage(filename: string): Promise<void> {
    await this.currentStrategy.delete(filename);
  }

  getImageUrl(filename: string): string {
    return this.currentStrategy.getUrl(filename);
  }
}
