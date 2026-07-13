import { Injectable } from '@nestjs/common';
import { extname } from 'path';

@Injectable()
export class UploadsService {
  generateFileName(file: Express.Multer.File): string {
    const randomName = Array(32)
      .fill(null)
      .map(() => Math.round(Math.random() * 16).toString(16))
      .join('');
    return `${randomName}${extname(file.originalname)}`;
  }
}
