import { Mail, Phone } from "lucide-react";

export default function ClinicContacts({ clinic }) {
  const phone = clinic?.clinicPhone?.trim();
  const email = clinic?.clinicEmail?.trim();
  if (!phone && !email) return null;

  return (
    <div aria-label="Clinic contacts" role="group" className="flex flex-col gap-2 my-2 min-w-0">
      {phone && (
        <a className="dp-clinic-link" href={"tel:" + phone.replace(/[ ().-]/g, "")}>
          <Phone size={16} className="shrink-0" aria-hidden="true" />
          <span className="break-all">{phone}</span>
        </a>
      )}
      {email && (
        <a className="dp-clinic-link" href={"mailto:" + encodeURIComponent(email).replace("%40", "@")}>
          <Mail size={16} className="shrink-0" aria-hidden="true" />
          <span className="break-all">{email}</span>
        </a>
      )}
    </div>
  );
}
