// Item photos in app-private storage. The DB keeps file names only: iOS moves the app folder on update.
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const dir = () => new Directory(Paths.document, 'items');

export const itemImageUri = (name: string) => new File(dir(), name).uri;

function remove(file: File) {
  if (file.exists) file.delete();
}

export function deleteItemImages(...names: string[]) {
  names.forEach((name) => remove(new File(dir(), name)));
}

export const itemImagesSize = () => dir().size ?? 0;

export function deleteAllItemImages() {
  if (dir().exists) dir().delete();
}

// The picker leaves the full original, with EXIF, in our cache as well as the cropped copy it returns.
// Clears its whole cache folder; never touches the user's gallery.
export function discardPicked() {
  const picked = new Directory(Paths.cache, 'ImagePicker');
  if (picked.exists) picked.delete();
}

export type Picked = { uri: string; width: number; height: number };

// Re-encoding also drops EXIF, including location.
async function saveScaled({ uri, width, height }: Picked, longest: number, name: string) {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > longest) {
    context.resize(width >= height ? { width: longest } : { height: longest });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.WEBP, compress: 0.85 });
  await new File(saved.uri).move(new File(dir(), name));
}

export async function saveItemImages(id: string, picked: Picked) {
  const cutoutPath = `${id}.webp`;
  const thumbPath = `${id}-thumb.webp`;
  if (!dir().exists) dir().create({ intermediates: true });
  try {
    await saveScaled(picked, 768, cutoutPath);
    await saveScaled(picked, 256, thumbPath);
  } catch (e) {
    deleteItemImages(cutoutPath, thumbPath);
    throw e;
  }
  return { cutoutPath, thumbPath };
}
