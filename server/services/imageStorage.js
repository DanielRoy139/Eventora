import { v2 as cloudinary } from 'cloudinary'

function getConfig() {
  const config = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  }

  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw new Error(
      'Live image storage is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    )
  }

  cloudinary.config({ ...config, secure: true })
  return cloudinary
}

export function uploadImageBuffer(buffer) {
  const client = getConfig()

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: 'eventora/venues',
        resource_type: 'image',
        transformation: [{ width: 1800, height: 1200, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error)
        resolve(result.secure_url)
      }
    )

    stream.end(buffer)
  })
}

export async function uploadedFileUrl(file) {
  if (file?.buffer) return uploadImageBuffer(file.buffer)
  if (file?.filename) return `/uploads/${file.filename}`
  throw new Error('Uploaded image data is missing')
}
