import {
  removeCheckItemPhoto,
  uploadCheckItemPhotos,
} from '@/features/inspections/lib/check-item-photos';

const calls = {
  add: uploadCheckItemPhotos,
  remove: removeCheckItemPhoto,
};

/**
 * The photo calls on a check point. Deliberately leaves the query cache alone:
 * the run sheet applies each response to the one check point it touched, and a
 * refetch of the whole inspection here would race the answers not yet saved.
 */
export const useCheckItemPhotos = () => calls;
