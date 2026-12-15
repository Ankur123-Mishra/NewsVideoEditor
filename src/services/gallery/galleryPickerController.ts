export type GalleryMediaType = 'video' | 'photo' | 'mixed';

export type PickedGalleryItem = {
  uri: string;
  type: 'video' | 'photo';
  fileName: string;
  duration: number;
  width: number;
  height: number;
};

export type GalleryPickerOptions = {
  mediaType: GalleryMediaType;
  /** 0 = unlimited */
  selectionLimit: number;
  title?: string;
};

type GallerySession = {
  options: GalleryPickerOptions;
  resolve: (items: PickedGalleryItem[] | null) => void;
};

type OpenHandler = (session: GallerySession) => void;

let openHandler: OpenHandler | null = null;

export function registerGalleryPicker(handler: OpenHandler | null): void {
  openHandler = handler;
}

export function openGalleryPicker(
  options: GalleryPickerOptions,
): Promise<PickedGalleryItem[] | null> {
  return new Promise(resolve => {
    if (!openHandler) {
      resolve(null);
      return;
    }
    openHandler({options, resolve});
  });
}
