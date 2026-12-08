import Image from "next/image";
import { PROJECT_PHOTO_SOURCES } from "@/lib/project-photo-sources";

export type ProjectKind = "bee" | "lfr" | "soccerbot" | "rc" | "drone";

const artwork: Record<ProjectKind, { src: string; alt: string; className?: string }> = {
  bee: { src: PROJECT_PHOTO_SOURCES.bee, alt: "Bee Biped completed working robot prototype", className: "bee-project-hero-photo" },
  lfr: { src: PROJECT_PHOTO_SOURCES.lfr, alt: "Kundu Electronics original line-following robot project photograph" },
  soccerbot: { src: PROJECT_PHOTO_SOURCES.soccerbot, alt: "Soccer Bot project image" },
  rc: { src: PROJECT_PHOTO_SOURCES.rc, alt: "Kundu Electronics original RC speed car project photograph" },
  drone: { src: PROJECT_PHOTO_SOURCES.drone, alt: "Kundu Electronics original drone project photograph" },
};

export function ProjectArtwork({ kind }: { kind: ProjectKind; showSourceLink?: boolean }) {
  const photo = artwork[kind];
  return (
    <div className={["project-artwork", "project-artwork-real-photo", photo.className].filter(Boolean).join(" ")} role="img" aria-label={photo.alt}>
      <Image src={photo.src} alt={photo.alt} width={1200} height={800} sizes="(max-width: 768px) 100vw, 60vw" quality={92} loading="lazy" />
    </div>
  );
}
