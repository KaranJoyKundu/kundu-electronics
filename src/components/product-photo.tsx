import Image from "next/image";
import { ProductArtwork } from "@/components/product-artwork";
import { PRODUCT_IMAGE_PATHS } from "@/lib/product-image-paths";
import { PROJECT_PHOTO_SOURCES } from "@/lib/project-photo-sources";

type ProductPhotoProps = { sku?: string | null; name: string; category?: string | null; imageSrc?: string | null; sizes?: string };

/** SKU is authoritative. Never render a database/supplier URL as an image source. */
const PROJECT_LIVE_BUILD_PHOTOS: Record<string, { src: string; alt: string }> = {
  lfr: { src: PROJECT_PHOTO_SOURCES.lfr, alt: "Line follower robot project artwork" },
  soccerbot: { src: PROJECT_PHOTO_SOURCES.soccerbot, alt: "Soccer Bot project artwork" },
  rc: { src: PROJECT_PHOTO_SOURCES.rc, alt: "RC Speed Battle project artwork" },
};

const projectPhotoByKitSku: Record<string, keyof typeof PROJECT_LIVE_BUILD_PHOTOS> = {
  "LFR-T1": "lfr", "LFR-T2": "lfr", "LFR-T3": "lfr",
  "SB-T1": "soccerbot", "SB-T2": "soccerbot", "SB-T3": "soccerbot",
  "RC-T1": "rc", "RC-T2": "rc", "RC-T3": "rc",
};

function LiveProjectPhoto({ projectKey, productName }: { projectKey: keyof typeof PROJECT_LIVE_BUILD_PHOTOS; productName: string }) {
  const photo = PROJECT_LIVE_BUILD_PHOTOS[projectKey];
  return <div className="project-artwork project-artwork-real-photo catalogue-live-project-photo" role="img" aria-label={productName + ": matching locally hosted project artwork"}>
    <Image src={photo.src} alt={photo.alt} width={1200} height={800} sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 220px" loading="lazy" />
  </div>;
}

export function ProductPhoto({ sku, name, category, sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 220px" }: ProductPhotoProps) {
  const projectKey = sku ? projectPhotoByKitSku[sku] : undefined;
  if (projectKey) return <LiveProjectPhoto projectKey={projectKey} productName={name} />;
  const localImage = sku ? PRODUCT_IMAGE_PATHS[sku] : undefined;
  if (localImage) return <Image className="product-photo-real" src={localImage} alt={name} width={800} height={800} sizes={sizes} loading="lazy" decoding="async" />;
  return <ProductArtwork name={name} sku={sku} category={category} />;
}
