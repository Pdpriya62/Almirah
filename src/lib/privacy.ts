import { Image } from 'expo-image';
import { databaseSize, deleteDatabase } from '@/db/client';
import { deleteAllItemImages, discardPicked, itemImagesSize } from '@/lib/itemImages';

export const storageUsed = () => databaseSize() + itemImagesSize();

// Database last: if a photo can't be deleted, its item is still there and the user can try again.
// The age answer stays, so an under-18 answer can't be reset this way.
export async function deleteAllData() {
  discardPicked();
  deleteAllItemImages();
  await Image.clearMemoryCache();
  await Image.clearDiskCache();
  await deleteDatabase();
}
