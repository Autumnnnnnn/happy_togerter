import { Injectable } from '@nestjs/common';
import { StorageStrategy } from './storage-strategy.interface';
import { extname } from 'path';

@Injectable()
export class OssStorageStrategy implements StorageStrategy {
  private readonly ossConfig = {
    region: process.env.OSS_REGION || '',
    accessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
    accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
    bucket: process.env.OSS_BUCKET || '',
    endpoint: process.env.OSS_ENDPOINT || '',
    cdnDomain: process.env.OSS_CDN_DOMAIN || '',
  };

  generateFileName(file: Express.Multer.File): string {
    const timestamp = Date.now();
    const randomName = Array(16)
      .fill(null)
      .map(() => Math.round(Math.random() * 16).toString(16))
      .join('');
    const dateDir = new Date().toISOString().split('T')[0].replace(/-/g, '/');
    return `${dateDir}/${timestamp}-${randomName}${extname(file.originalname)}`;
  }

  async upload(file: Express.Multer.File): Promise<{ url: string; filename: string }> {
    if (!this.isConfigured()) {
      throw new Error('OSS 存储未配置');
    }

    const filename = this.generateFileName(file);
    const url = this.getUrl(filename);

    return { url, filename };
  }

  async delete(filename: string): Promise<void> {
    if (!this.isConfigured()) {
      throw new Error('OSS 存储未配置');
    }
  }

  getUrl(filename: string): string {
    if (this.ossConfig.cdnDomain) {
      return `${this.ossConfig.cdnDomain}/${filename}`;
    }
    return `${this.ossConfig.endpoint}/${this.ossConfig.bucket}/${filename}`;
  }

  private isConfigured(): boolean {
    return !!(
      this.ossConfig.region &&
      this.ossConfig.accessKeyId &&
      this.ossConfig.accessKeySecret &&
      this.ossConfig.bucket &&
      this.ossConfig.endpoint
    );
  }
}
