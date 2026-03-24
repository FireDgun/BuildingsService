import { v2 as cloudinary } from 'cloudinary';
import { config } from '../config/index.js';
import { logger } from './logger.js';

cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
});

export interface UploadResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export async function uploadImage(
  fileBuffer: Buffer,
  folder: string,
  options?: { transformation?: Record<string, unknown> }
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `buildings-service/${folder}`,
        resource_type: 'image',
        ...(options?.transformation && { transformation: options.transformation }),
      },
      (error, result) => {
        if (error || !result) {
          logger.error('Cloudinary upload error:', error);
          return reject(error || new Error('Upload failed'));
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );
    uploadStream.end(fileBuffer);
  });
}

export async function deleteImage(publicId: string): Promise<void> {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err: any) {
    logger.error(`Cloudinary delete error for ${publicId}: ${err.message}`);
  }
}

export async function uploadMultipleImages(
  files: Buffer[],
  folder: string
): Promise<UploadResult[]> {
  return Promise.all(files.map((file) => uploadImage(file, folder)));
}

export { cloudinary };
