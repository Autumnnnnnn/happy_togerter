export interface StorageStrategy {
  upload(file: Express.Multer.File): Promise<{ url: string; filename: string }>;
  delete(filename: string): Promise<void>;
  getUrl(filename: string): string;
}

export enum StorageType {
  LOCAL = 'local',
  OSS = 'oss',
}
