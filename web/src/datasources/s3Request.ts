/**
 * Reusable axios instance for making API requests to s3.amazonaws.com.
 * @author Andrew Jarombek
 * @since 8/22/2021
 */

import axios from 'axios';
import { fn } from './fnRequest';

export const s3 = axios.create({
  baseURL: '/s3/',
  timeout: 15000,
});

/**
 * Upload the picture of a user or group to S3 with a signed URL, and return the picture's name.
 */
export async function uploadPicture(
  type: 'user' | 'group',
  owner: { username: string } | { groupId: number },
  file: File,
  onProgress: (totalSize: number, uploadedSize: number) => void,
): Promise<string> {
  const response = await fn.post(`/uasset/signed-url/${type}`, { ...owner, contentType: file.type });
  const { key, uploadUrl }: { key: string; uploadUrl: string } = response.data;

  await s3.put(uploadUrl.replace('https://s3.amazonaws.com/', ''), file, {
    onUploadProgress: ({ loaded, total }) => onProgress(total, loaded),
    headers: { 'Content-Type': file.type },
  });

  return key.split('/').pop();
}
