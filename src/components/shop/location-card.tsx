import { MapPinIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { CopyButton } from "@/components/ui/copy-button";
import { OpenStatusBadge } from "@/components/ui/open-status";
import { T } from "@/components/ui/language-provider";
import { business } from "@/config/business";

export function mapsDirectionsUrl() {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name} ${business.contact.publicAddress}`)}`;
}

/** Visit-us block. A directions link is used instead of an embedded map: faster, private, and no extra CSP exceptions. */
export function LocationCard() {
  return (
    <section className="container location-section" aria-labelledby="location-title">
      <div className="location-card kc-card">
        <div className="location-art" aria-hidden="true">
          <svg viewBox="0 0 320 220" role="img" focusable="false">
            <defs><pattern id="loc-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="currentColor" strokeOpacity=".16" /></pattern></defs>
            <rect width="320" height="220" fill="url(#loc-grid)" />
            <path d="M0 150c60-20 90 40 150 10s90-70 170-40" fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="10" strokeLinecap="round" />
            <path d="M40 0c20 60 10 110 60 220" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="6" strokeLinecap="round" />
            <g transform="translate(176 62)"><path d="M0 62C-20 38-36 22-36 0a36 36 0 1 1 72 0c0 22-16 38-36 62Z" fill="var(--accent)" /><circle cy="0" r="13" fill="var(--on-accent)" /></g>
          </svg>
        </div>
        <div className="location-copy">
          <span className="section-kicker">VISIT THE SHOP</span>
          <h2 id="location-title">Pick up your parts in Khulna</h2>
          <p className="location-address"><MapPinIcon /> {business.contact.publicAddress}</p>
          <div className="location-hours"><strong><T k="footer.hours" />:</strong> {business.contact.openingHours} <OpenStatusBadge /></div>
          <div className="location-actions">
            <a className="button button-primary" href={mapsDirectionsUrl()} target="_blank" rel="noopener noreferrer"><MapPinIcon /> <T k="common.directions" /></a>
            <a className="button button-outline" href={`tel:${business.contact.publicPhone}`}><PhoneIcon /> {business.contact.publicPhoneDisplay}</a>
            <CopyButton value={business.contact.publicPhoneDisplay} className="copy-button-labelled"><span><T k="common.copy" /></span></CopyButton>
            <a className="button button-outline" href={business.contact.whatsappUrl} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> <T k="common.whatsapp" /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
