// Uploads a file straight from the browser to Cloudinary using an UNSIGNED upload preset.
// Configure VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET (see README).
export async function uploadToCloudinary(file, folder) {
  const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error('Cloudinary is not configured (VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET).');
  if (file.size > 10 * 1024 * 1024) throw new Error('Files must be 10 MB or smaller.');
  const body = new FormData();
  body.append('file', file);
  body.append('upload_preset', preset);
  body.append('folder', folder);
  // "auto" accepts PDFs, Word documents and images.
  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/auto/upload`, { method: 'POST', body });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'Upload failed');
  return { path: json.secure_url, name: file.name, size: file.size, type: file.type, public_id: json.public_id };
}
