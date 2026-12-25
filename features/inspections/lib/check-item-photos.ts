import { attachmentService } from '@tornotron/echno-core/attachment/services';
import { inspectionService } from '@tornotron/echno-core/inspection/services';
import type { Inspection } from '@tornotron/echno-core/inspection/types';

export interface CheckItemPhotoUploadResult {
  /** The inspection as stored after the photos were added; undefined when none were. */
  inspection?: Inspection;
  /** Files that did not make it, by name, so the caller can say which. */
  errors: { filename: string; message: string }[];
}

const TYPES_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
};

/**
 * The image type to declare for a file. Some phones hand over a HEIC photo
 * with no type at all, so the extension stands in; anything that is still not
 * an image is refused before an upload slot is asked for.
 */
export function imageTypeOf(file: File): string | undefined {
  if (file.type.startsWith('image/')) return file.type;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return TYPES_BY_EXTENSION[extension];
}

/**
 * Adds photos to one check point: presign a slot per image on the inspection,
 * PUT each file straight to storage, then name the keys whose PUT succeeded on
 * the check point. A file that fails is reported by name and never blocks the
 * others.
 *
 * @param version The inspection version the screen holds. Sent with the add,
 *                so a check point saved by someone else in between is a 409.
 */
export async function uploadCheckItemPhotos(
  inspectionId: string,
  itemId: string,
  files: File[],
  version?: number
): Promise<CheckItemPhotoUploadResult> {
  const errors: { filename: string; message: string }[] = [];
  const images: { file: File; type: string }[] = [];
  for (const file of files) {
    const type = imageTypeOf(file);
    if (type) images.push({ file, type });
    else errors.push({ filename: file.name, message: 'This is not an image.' });
  }
  if (images.length === 0) return { errors };

  const slots = await inspectionService.presignPhotos(
    inspectionId,
    images.map(({ file, type }) => ({
      filename: file.name,
      contentType: type,
      fileSize: file.size,
    }))
  );

  const keys: string[] = [];
  await Promise.all(
    images.map(async ({ file }, index) => {
      const slot = slots[index];
      if (!slot) {
        errors.push({
          filename: file.name,
          message: 'No upload slot was issued.',
        });
        return;
      }
      try {
        await attachmentService.putToStorage(slot.url, file, slot.contentType);
        keys[index] = slot.key;
      } catch (error) {
        errors.push({
          filename: file.name,
          message: error instanceof Error ? error.message : 'Upload failed.',
        });
      }
    })
  );

  const uploaded = keys.filter(Boolean);
  if (uploaded.length === 0) return { errors };

  const inspection = await inspectionService.addCheckItemPhotos(
    inspectionId,
    itemId,
    { keys: uploaded, version }
  );
  return { inspection, errors };
}

/** Removes one photo from a check point and returns the inspection as stored. */
export function removeCheckItemPhoto(
  inspectionId: string,
  itemId: string,
  key: string,
  version?: number
): Promise<Inspection> {
  return inspectionService.removeCheckItemPhoto(
    inspectionId,
    itemId,
    key,
    version
  );
}
