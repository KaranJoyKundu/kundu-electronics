import { ProductPhoto } from "@/components/product-photo";
import { PROJECT_PHOTO_SOURCES } from "@/lib/project-photo-sources";

export type ProjectKind = "bee" | "lfr" | "soccerbot" | "rc" | "drone";

const labels: Record<ProjectKind, string> = {
  bee: "BEE BIPED ROBOT",
  lfr: "LINE FOLLOWER ROBOT",
  soccerbot: "SOCCER BOT",
  rc: "RC SPEED BATTLE",
  drone: "DRONE BUILD",
};

export function ProjectArtwork({ kind, showSourceLink = true }: { kind: ProjectKind; showSourceLink?: boolean }) {
  if (kind === "bee") {
    return (
      <div className="project-artwork project-artwork-real-photo bee-project-hero-photo">
        <img src="https://raw.githubusercontent.com/KaranJoyKundu/portfolio/main/public/images/bee/photo1.jpg" alt="Bee biped robot, completed working prototype" loading="lazy" />
        <span className="project-artwork-caption">BEE BIPED ROBOT · COMPLETED BUILD</span>
        {showSourceLink && <a className="project-artwork-source" href="https://karanjoykundu.github.io/portfolio/projects/bee-biped-robot" target="_blank" rel="noreferrer">Project case study & photo source ↗</a>}
      </div>
    );
  }
  if (kind === "lfr") {
    return (
      <div className="project-artwork project-artwork-real-photo" role="img" aria-label="Photograph of a line follower robot">
        <img src="https://makerworkslab.in/projects/projectimages/line_follower_robot.webp" alt="Line follower robot on a marked track" loading="lazy" />
        <span className="project-artwork-caption">LINE-FOLLOWER ROBOT</span>
      </div>
    );
  }
  if (kind === "soccerbot") {
    return (
      <div className="project-artwork project-artwork-real-photo soccerbot-project-photo" role="img" aria-label="Soccer robot facing a football on an indoor competition field">
        <img src={PROJECT_PHOTO_SOURCES.soccerbot} alt="Wheeled soccer robot lined up behind an orange football on an indoor turf field" loading="lazy" />
      </div>
    );
  }
  if (kind === "rc") {
    return (
      <div className="project-artwork project-artwork-real-photo" role="img" aria-label="Photograph of an Arduino remote-control car">
        <img src="https://hackster.imgix.net/uploads/attachments/1499405/_k2dhbHE8PH.blob?auto=compress&fit=min&fm=jpg&h=1200&w=1600" alt="Arduino remote-control hobby car with its handheld transmitter" loading="lazy" />
        <span className="project-artwork-caption">RC SPEED CAR</span>
      </div>
    );
  }
  if (kind === "drone") {
    return (
      <div className="project-artwork project-artwork-real-photo" role="img" aria-label="Photograph of a DIY quadcopter drone">
        <img src="https://content.instructables.com/FMP/EKWZ/L9ZO4HJ4/FMPEKWZL9ZO4HJ4.jpg?auto=webp&fit=bounds&frame=1&height=1024&width=1024" alt="DIY quadcopter frame with four propellers and exposed flight-control electronics" loading="lazy" />
        <span className="project-artwork-caption">QUADCOPTER</span>
      </div>
    );
  }
  return <div className="project-artwork project-artwork-fallback" aria-label={labels[kind]}><ProductPhoto name="Arduino Nano" sku="P021" category="Microcontrollers & Development Boards" /></div>;
}
