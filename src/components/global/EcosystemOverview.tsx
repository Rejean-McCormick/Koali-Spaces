'use client';

import { useEffect, useState } from 'react';
import { ApiOutlined, AppstoreOutlined, ArrowRightOutlined, ClockCircleOutlined, DatabaseOutlined } from '@ant-design/icons';
import { Alert, Spin, Tag } from 'antd';
import Link from 'next/link';
import type { PublicEcosystemStatus } from '@/lib/ecosystem-status.server';
import { admittedModules, defaultSurfaceProfile, effectiveHomeRouteId, routeHref, routeIsAvailable, safeRoute } from '@/lib/registry';
import { hrefWithKoaliSurface, surfaceSelectionIsAddressable } from '@/lib/shell-navigation-state';
import { useLocalization } from '@/providers/LocalizationProvider';
import { useShell } from '@/providers/ShellProvider';
import styles from './EcosystemOverview.module.css';

type Product = PublicEcosystemStatus['products'][number];
type Check = { id: string; state: string; reason?: string; required?: boolean };

const statusLabels: Record<string, { label: string; color: string }> = {
  ready: { label: 'Prêt', color: 'success' },
  linked: { label: 'Lié', color: 'success' },
  reference: { label: 'Référence', color: 'default' },
  starting: { label: 'Démarrage', color: 'processing' },
  degraded: { label: 'Dégradé', color: 'warning' },
  inactive: { label: 'Inactif', color: 'warning' },
  failed: { label: 'Échec', color: 'error' },
  missing: { label: 'Absent', color: 'error' },
  unreachable: { label: 'Injoignable', color: 'error' },
  unknown: { label: 'Inconnu', color: 'default' },
};

function Status({ state = 'unknown' }: { state?: string }) {
  const { t } = useLocalization();
  const status = statusLabels[state];
  return <Tag color={status?.color} className={styles.status}>{t(`ecosystem.status.${state}`, status?.label ?? state)}</Tag>;
}

function Checks({ checks }: { checks: Check[] }) {
  const { t } = useLocalization();
  return (
    <ul className={styles.checks}>
      {checks.map((check) => (
        <li key={check.id}>
          <div className={styles.itemHeader}>
            <span>{check.id}{check.required ? <small> · {t('ecosystem.required', 'Requise')}</small> : null}</span>
            <Status state={check.state} />
          </div>
          {check.reason ? <p>{check.reason}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function ProductCard({ product, href, description }: { product: Product; href?: string; description?: string }) {
  const { t } = useLocalization();
  const repo = product.repoFound
    ? t('ecosystem.status.linked', 'Lié')
    : product.externallyManaged
      ? t('ecosystem.external_runtime', 'Runtime externe')
      : t('ecosystem.status.missing', 'Absent');
  const process = product.process;
  const probes = product.runtime?.probes ?? [];
  const detail = t('ecosystem.integration_details', 'Détails de l’intégration');
  const open = t('home.open_application', 'Ouvrir');

  return (
    <article className={styles.card}>
      <header className={styles.itemHeader}>
        <h3>{product.publicName}</h3>
        <Status state={product.runtime?.state} />
      </header>
      {description ? <p>{description}</p> : null}
      {product.runtime?.reason && product.runtime.state !== 'ready' ? <p>{product.runtime.reason}</p> : null}
      <div className={styles.cardActions}>
        {href ? (
          <Link href={href} aria-label={`${open} ${product.publicName}`} className="facet-workspace-action" data-primary="true">
            {open}<ArrowRightOutlined aria-hidden="true" />
          </Link>
        ) : product.surfaceMode === 'web' ? (
          <span className={styles.muted}>{t('ecosystem.surface_unavailable', 'Accès indisponible dans ce Space')}</span>
        ) : null}
      </div>
      <details className={styles.details}>
        <summary aria-label={`${detail} · ${product.publicName}`}>{detail}</summary>
        <dl className={styles.facts}>
          <div><dt>{t('ecosystem.repository', 'Dépôt')}</dt><dd>{repo}</dd></div>
          <div>
            <dt>{t('ecosystem.contract', 'Contrat')}</dt>
            <dd>{product.integrationReady ? product.integrationOwner ?? product.publicName : t('ecosystem.contract_unavailable', 'Absent ou invalide')}</dd>
          </div>
          <div><dt>{t('ecosystem.variant', 'Variante')}</dt><dd>{product.selectedVariant ?? '—'}</dd></div>
          <div>
            <dt>{t('ecosystem.process', 'Processus')}</dt>
            <dd>{process ? `${t(`ecosystem.status.${process.state}`, process.state)} (${process.processCount})` : t('ecosystem.process_unmanaged', 'Non géré')}</dd>
          </div>
          {product.surfaceMode === 'web' && product.embedBase ? <div><dt>{t('ecosystem.surface', 'Surface')}</dt><dd>{product.embedBase}</dd></div> : null}
        </dl>
        {product.runtime?.state === 'ready' && product.runtime.reason ? <p>{product.runtime.reason}</p> : null}
        {probes.length ? <Checks checks={probes} /> : null}
      </details>
    </article>
  );
}

export default function EcosystemOverview() {
  const { state } = useShell();
  const { locale, t } = useLocalization();
  const [status, setStatus] = useState<PublicEcosystemStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    let timer: number | undefined;
    const load = async () => {
      try {
        const response = await fetch('/api/ecosystem/status', { cache: 'no-store', signal: abort.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const next = await response.json() as PublicEcosystemStatus;
        if (abort.signal.aborted) return;
        setStatus(next);
        setError(null);
      } catch (reason) {
        if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : '');
      } finally {
        if (!abort.signal.aborted) timer = window.setTimeout(() => void load(), 3000);
      }
    };
    void load();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, []);

  if (!status && error === null) {
    return <div className={styles.panel}><Spin /> <span role="status">{t('ecosystem.loading', 'Lecture de l’état du profil…')}</span></div>;
  }
  if (!status && error !== null) {
    return <Alert type="error" showIcon message={t('ecosystem.load_error', 'État de l’écosystème indisponible')} description={error} />;
  }
  if (!status || status.state !== 'available') {
    return <Alert type="warning" showIcon message={t('ecosystem.bootstrap_inactive', 'Bootstrap écosystème inactif')} description={status?.reason ?? t('ecosystem.no_status', 'Aucun état généré.')} />;
  }

  const applications = status.products.filter((product) => product.surfaceMode === 'web');
  const services = status.products.filter((product) => product.surfaceMode === 'headless');
  const unclassified = status.products.filter((product) => product.surfaceMode === null);
  const modules = new Map(admittedModules(state).map((manifest) => [manifest.module_id, manifest]));
  const online = state.network_state !== 'offline';
  const applicationsTitle = t('home.applications', 'Applications');
  const servicesTitle = t('ecosystem.services', 'Services Koali');
  const sourcesTitle = t('ecosystem.sources', 'Protocoles, infrastructure et références');
  const unknownTitle = t('ecosystem.no_surface', 'Produits sans surface confirmée');
  const updated = status.updatedAt ? new Date(status.updatedAt) : null;
  const readyCount = (products: Product[]) => t('ecosystem.ready_count', '{ready} sur {total} prêts')
    .replace('{ready}', String(products.filter((product) => product.runtime?.state === 'ready').length))
    .replace('{total}', String(products.length));
  const sourceCount = t('ecosystem.linked_count', '{linked} sur {total} trouvées')
    .replace('{linked}', String(status.sources.filter((source) => source.found).length))
    .replace('{total}', String(status.sources.length));

  return (
    <div className={styles.overview}>
      {error !== null ? <Alert type="warning" showIcon message={t('ecosystem.refresh_error', 'Dernier relevé disponible')} description={error} /> : null}
      <section className={styles.panel} aria-labelledby="ecosystem-profile">
        <div className={styles.panelHeader}>
          <h2 id="ecosystem-profile">{t('ecosystem.profile', 'État du profil local')}</h2>
          {updated && status.updatedAt && Number.isFinite(updated.getTime()) ? (
            <span className={styles.timestamp}>
              <ClockCircleOutlined aria-hidden="true" /> {t('ecosystem.last_updated', 'Dernier relevé')}{' '}
              <time dateTime={status.updatedAt}>{updated.toLocaleString(locale, { dateStyle: 'short', timeStyle: 'medium' })}</time>
            </span>
          ) : null}
        </div>
        <nav aria-label={t('ecosystem.sections', 'Sections de l’écosystème')} className={styles.summaryGrid}>
          <a href="#ecosystem-applications" className={styles.summaryTile}>
            <span className={styles.summaryIcon}><AppstoreOutlined aria-hidden="true" /></span>
            <span><strong>{applicationsTitle}</strong><small>{readyCount(applications)}</small></span>
            <ArrowRightOutlined className={styles.summaryArrow} aria-hidden="true" />
          </a>
          <a href="#ecosystem-services" className={styles.summaryTile}>
            <span className={styles.summaryIcon}><ApiOutlined aria-hidden="true" /></span>
            <span><strong>{servicesTitle}</strong><small>{readyCount(services)}</small></span>
            <ArrowRightOutlined className={styles.summaryArrow} aria-hidden="true" />
          </a>
          <a href="#ecosystem-sources" className={styles.summaryTile}>
            <span className={styles.summaryIcon}><DatabaseOutlined aria-hidden="true" /></span>
            <span><strong>{t('ecosystem.source_summary', 'Sources et références')}</strong><small>{sourceCount}</small></span>
            <ArrowRightOutlined className={styles.summaryArrow} aria-hidden="true" />
          </a>
        </nav>
      </section>

      <section id="ecosystem-applications" aria-labelledby="ecosystem-applications-title" className={styles.section}>
        <h2 id="ecosystem-applications-title">{applicationsTitle}</h2>
        {applications.length ? <ul className={styles.productGrid}>
          {applications.map((product) => {
            const manifest = modules.get(product.moduleId);
            const surfaceId = (manifest ? defaultSurfaceProfile(manifest, state)?.surface_id : undefined) ?? null;
            const route = manifest && product.presentationReady
              ? safeRoute(manifest, effectiveHomeRouteId(state.active_space, manifest, surfaceId), state.capabilities, online, state.active_space, surfaceId)
              : null;
            const href = manifest && route && routeIsAvailable(route, state.capabilities, online)
              ? hrefWithKoaliSurface(routeHref(manifest, route), surfaceSelectionIsAddressable(manifest, state) ? surfaceId : null)
              : undefined;
            return <li key={product.id}><ProductCard product={product} href={href} description={manifest?.description} /></li>;
          })}
        </ul> : <p className={styles.muted}>{t('ecosystem.no_applications', 'Aucune surface web déclarée dans ce profil.')}</p>}
      </section>

      <section id="ecosystem-services" aria-labelledby="ecosystem-services-title" className={styles.section}>
        <h2 id="ecosystem-services-title">{servicesTitle}</h2>
        {services.length ? <ul className={styles.productGrid}>
          {services.map((product) => <li key={product.id}><ProductCard product={product} /></li>)}
        </ul> : <p className={styles.muted}>{t('ecosystem.no_services', 'Aucun service déclaré dans ce profil.')}</p>}
      </section>

      {unclassified.length ? <section aria-labelledby="ecosystem-unknown-title" className={styles.section}>
        <h2 id="ecosystem-unknown-title">{unknownTitle}</h2>
        <ul className={styles.productGrid}>
          {unclassified.map((product) => <li key={product.id}><ProductCard product={product} /></li>)}
        </ul>
      </section> : null}

      <section id="ecosystem-sources" aria-labelledby="ecosystem-sources-title" className={styles.section}>
        <h2 id="ecosystem-sources-title">{sourcesTitle}</h2>
        {status.sources.length ? <ul className={styles.sourceList}>
          {status.sources.map((source) => (
            <li key={source.id}>
              <div className={styles.itemHeader}>
                <h3>{source.publicName}</h3>
                <Status state={source.qualification?.state ?? (source.found ? 'linked' : 'missing')} />
              </div>
              <span className={styles.muted}>{t(`ecosystem.source_kind.${source.kind}`, source.kind)}{source.referenceOnly ? ` · ${t('ecosystem.reference_only', 'Référence seulement')}` : null}</span>
              {source.description ? <p>{source.description}</p> : null}
              {source.qualification?.reason ? <p className={styles.muted}>{source.qualification.reason}</p> : null}
              {source.qualification?.checks.length ? <details className={styles.details}>
                <summary>{t('ecosystem.source_checks', 'Contrôles de qualification')}</summary>
                <Checks checks={source.qualification.checks} />
              </details> : null}
            </li>
          ))}
        </ul> : <p className={styles.muted}>{t('ecosystem.no_sources', 'Aucune source déclarée dans ce profil.')}</p>}
      </section>
    </div>
  );
}
