import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';

function loadMaps() {
  const loader = new TextureLoader().setPath('/models/v1/maps/');
  function tile(file: string, repeat = 1) {
    const texture = loader.load(file + '.webp');
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(repeat, repeat);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 2;
    return texture;
  }
  const exit = loader.load('exit.webp');
  exit.colorSpace = SRGBColorSpace;
  exit.repeat.set(1, 0.42);
  exit.offset.set(0, 0.29);
  return { fabric: tile('fabric', 3), leather: tile('leather', 2), carpet: tile('carpet'),
    panel: tile('panel'), wash: loader.load('wash.webp'), exit, flare: loader.load('flare.webp') };
}

let maps: ReturnType<typeof loadMaps> | undefined;
export const getTextures = () => maps ??= loadMaps();
export function releaseTextures() {
  if (maps) Object.values(maps).forEach(texture => texture.dispose());
  maps = undefined;
}
