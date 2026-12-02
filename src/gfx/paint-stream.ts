import * as THREE from 'three';

const waiting: Array<() => Promise<void>> = [];
let started = false;

/** Share the texture object so every skin, material and instance sees its full paint arrive. */
export class PaintLoader extends THREE.TextureLoader {
  override load(url: string, onLoad?: (texture: THREE.Texture<HTMLImageElement>) => void, onProgress?: (event: ProgressEvent) => void, onError?: (error: unknown) => void): THREE.Texture<HTMLImageElement> {
    if (started) return super.load(url, onLoad, onProgress, onError);
    const preview = url.replace(/\/([^/]+)$/, '/preview/$1');
    const texture = new THREE.Texture<HTMLImageElement>();
    const images = new THREE.ImageLoader(this.manager);
    const setImage = (image: HTMLImageElement) => {
      if (texture.image) texture.dispose();
      texture.image = image;
      texture.needsUpdate = true;
    };
    const refine = async () => {
      try { setImage(await images.loadAsync(url)); }
      catch { /* The first paint stays available on an interrupted connection. */ }
    };
    images.load(preview, image => {
      setImage(image);
      if (started) void refine(); else waiting.push(refine);
      onLoad?.(texture);
    }, onProgress, () => {
      images.load(url, image => { setImage(image); onLoad?.(texture); }, onProgress, onError);
    });
    return texture;
  }
}

/** Three simultaneous decodes leave bandwidth and frame time for play and interior travel. */
export async function refinePaint() {
  started = true;
  async function drain() {
    let next;
    while ((next = waiting.shift())) await next();
  }
  await Promise.all([drain(), drain(), drain()]);
}
