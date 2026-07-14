import { Controller, Post, UploadedFile, UseGuards, UseInterceptors, BadRequestException, Logger } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { UploadsService } from './uploads.service';

const uploadsDir = join(__dirname, '..', '..', 'uploads');

if (!existsSync(uploadsDir)) {
  mkdirSync(uploadsDir, { recursive: true });
}

@Controller('uploads')
export class UploadsController {
  private readonly logger = new Logger(UploadsController.name);

  constructor(private readonly uploadsService: UploadsService) {}

  @Post('image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: uploadsDir,
        filename: (req, file, callback) => {
          const timestamp = Date.now();
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          const ext = file.originalname.split('.').pop();
          callback(null, `${timestamp}-${randomName}.${ext}`);
        },
      }),
      fileFilter: (req, file, callback) => {
        const ext = file.originalname.split('.').pop()?.toLowerCase();
        const allowedExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        
        if (!ext || !allowedExts.includes(ext)) {
          return callback(new BadRequestException('只允许上传图片文件（jpg、jpeg、png、gif、webp）'), false);
        }
        
        const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedMimeTypes.includes(file.mimetype)) {
          return callback(new BadRequestException('文件类型不正确'), false);
        }
        
        callback(null, true);
      },
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      this.logger.error('文件上传失败：文件为空');
      throw new BadRequestException('文件上传失败：文件为空');
    }

    this.logger.log(`开始上传文件：${file.originalname}, 大小：${file.size} bytes`);

    try {
      const result = await this.uploadsService.uploadImage(file);
      this.logger.log(`文件上传成功：${result.filename}, URL：${result.url}`);
      
      return {
        success: true,
        url: result.url,
        filename: result.filename,
      };
    } catch (error) {
      this.logger.error(`文件上传失败：${error.message}`, error.stack);
      throw error;
    }
  }
}
