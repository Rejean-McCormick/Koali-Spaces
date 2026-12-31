import EcosystemOverview from '@/components/global/EcosystemOverview';
import LocalizedPageShell from '@/components/global/LocalizedPageShell';

export default function Ecosystem() {
  return (
    <LocalizedPageShell
      titleKey="space_home.ecosystem"
      titleFallback="Écosystème Koali"
      descriptionKey="page.ecosystem.description"
      descriptionFallback="Disponibilité des applications, services et sources du profil local."
    >
      <EcosystemOverview />
    </LocalizedPageShell>
  );
}
