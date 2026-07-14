import { Injectable } from '@nestjs/common';
import { StorageStrategy } from './storage-strategy.interface';
import { extname, join } from 'path';
import { existsSync, mkdirSync, unlinkSync } from 'fs';

@Injectable()
export class LocalStorageStrategy implements StorageStrategy {
  private readonly uploadsDir: string;

  constructor() {
    this.uploadsDir = join(__dirname, '..', '..', 'uploads');
    if (!existsSync(this.uploadsDir)) {
      mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  generateFileName(file: Express.Multer.File): string {
    const randomName = Array(32)
      .fill(null)
      .map(() => Math.round(Math.random() * 16).toString(16))
      .join('');
    return `${randomName}${extname(file.originalname)}`;
  }

  async upload(file: Express.Multer.File): Promise<{ url: string; filename: string }> {
    const filename = this.generateFileName(file);
    return {
      url: `/uploads/${filename}`,
      filename,
    };
  }

  async delete(filename: string): Promise<void> {
    const filePath = join(this.uploadsDir, filename);
    if (existsSync(filePath)) {
      unlinkSync(filePath);
    }
  }

  getUrl(filename: string): string {
    return `/uploads/${filename}`;
  }
}
