import { v2 as cloudinary } from 'cloudinary';

type CloudinaryFolder = 'services' | 'avatars' | string;

let cloudinaryConfigured = false;
let configAttempted = false;

const ensureConfigured = (): boolean => {
  if (cloudinaryConfigured) return true;
  if (configAttempted) return false;

  configAttempted = true;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    console.warn(
      '[cloudinaryUpload] Cloudinary is not configured (missing CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET). ' +
        'Returning the original dataURL (dev fallback) instead of uploading.'
    );
    return false;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });

  cloudinaryConfigured = true;
  return true;
};

const isCloudinaryUrl = (value: string): boolean => {
  // Common Cloudinary URL marker.
  return value.includes('res.cloudinary.com') && value.includes('cloudinary.com');
};

const isDataImageUrl = (value: string): boolean => {
  return value.startsWith('data:image/') && value.includes(';base64,');
};

export type UploadImageOptions = {
  folder: CloudinaryFolder;
  optimize?: boolean;
  maxWidth?: number;
};

const defaultOptimize = {
  fetch_format: 'auto',
  quality: 'auto',
  // Keep aspect ratio; crop is controlled by Cloudinary based on the source.
  crop: 'limit',
} as const;

export const uploadImageToCloudinary = async (
  input: string,
  options: UploadImageOptions,
): Promise<string> => {
  if (!input) {
    throw new Error('Image input is empty');
  }

  if (isCloudinaryUrl(input)) {
    return input;
  }

  if (!isDataImageUrl(input)) {
    // We only support data:image/...;base64,... and existing Cloudinary URLs for now.
    throw new Error('Only Cloudinary URLs or data:image/...;base64,... are supported for image upload');
  }

  const configured = ensureConfigured();
  if (!configured) {
    // Dev fallback: keep existing behavior for Cloudinary URLs, but for data URLs
    // we can't upload without credentials.
    return input;
  }

  const maxWidth = options.maxWidth ?? 1200;

  const eager = options.optimize
    ? [
        {
          width: maxWidth,
          height: maxWidth,
          ...defaultOptimize,
        },
      ]
    : undefined;

  const result = await cloudinary.uploader.upload(input, {
    folder: options.folder,
    resource_type: 'image',
    eager,
    eager_async: false,
  });

  const eagerUrl = Array.isArray(result.eager) && result.eager[0]?.secure_url;
  if (typeof eagerUrl === 'string' && eagerUrl.length > 0) {
    return eagerUrl;
  }

  if (typeof result.secure_url === 'string' && result.secure_url.length > 0) {
    return result.secure_url;
  }

  throw new Error('Cloudinary upload did not return a secure_url');
};
