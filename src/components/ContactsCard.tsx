import ClinicContacts, { useContacts } from "./ClinicContacts";
import GpDetails, { hasGp, readGp } from "./GpDetails";
import { CollapsibleCard } from "./CollapsibleCard";

/** Clinic numbers and GP details together in one card that folds down to a line. */
export default function ContactsCard() {
  const contacts = useContacts();
  const gp = readGp();
  const bits = [
    contacts.length ? `Clinic: ${contacts.length} number${contacts.length === 1 ? "" : "s"}` : "",
    hasGp(gp) ? `GP: ${gp.surgery || gp.doctor || gp.phone}` : "",
  ].filter(Boolean);
  return (
    <CollapsibleCard
      id="contacts-title"
      title="Clinic and GP contacts"
      icon="📞"
      storageKey="ui-about-contacts-open"
      defaultOpen={!bits.length}
      summary={bits.length ? bits.join(" · ") : "Add your clinic and GP numbers"}
    >
      <div style={{ display: "grid", gap: 16, marginTop: 14 }}>
        <ClinicContacts bare />
        <div style={{ borderTop: "1px solid rgba(125,129,93,0.14)", paddingTop: 14 }}>
          <GpDetails bare />
        </div>
      </div>
    </CollapsibleCard>
  );
}
