'use client';

import { ApartmentOutlined, ArrowDownOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Alert, Tag } from 'antd';
import Link from 'next/link';
import { moduleIcon } from '@/components/shell/navigation-icons';
import { admittedModules, publicLabel } from '@/lib/registry';
import { moduleHealthFor, moduleIsReady } from '@/lib/module-health';
import { moduleHomeHref } from '@/lib/shell-navigation-state';
import { useLocalization } from '@/providers/LocalizationProvider';
import { useShell } from '@/providers/ShellProvider';

function healthPresentation(state: string) {
  switch (state) {
    case 'ready': return { key: 'home.status_ready', label: 'Prête', color: 'success' };
    case 'starting': return { key: 'home.status_starting', label: 'Démarrage', color: 'processing' };
    case 'degraded': return { key: 'home.status_degraded', label: 'Dégradée', color: 'warning' };
    case 'missing':
    case 'unreachable':
    case 'failed': return { key: 'home.status_unavailable', label: 'Indisponible', color: 'error' };
    default: return { key: 'home.status_unknown', label: 'État inconnu', color: 'default' };
  }
}

export default function HomeOverview() {
  const { state } = useShell();
  const { t } = useLocalization();
  const modules = admittedModules(state)
    .filter((manifest) => manifest.module_id !== 'space_home')
    .map((manifest) => ({ manifest, health: moduleHealthFor(state, manifest.module_id) }));
  const readyCount = modules.filter(({ health }) => moduleIsReady(health)).length;
  const offline = state.network_state === 'offline' || state.state === 'offline';
  const attentionMessage = state.reason ?? (offline
    ? t('home.offline_attention', 'Mode hors ligne : seules les surfaces déclarées disponibles localement restent accessibles.')
    : null);

  return (
    <div className="koali-page-shell koali-home-overview">
      <header className="facet-workspace-welcome koali-home-welcome">
        <div className="koali-home-intro">
          <h1>Koali Spaces</h1>
          <p>{t('home.welcome_description', 'Retrouvez les applications de votre Space et consultez l’état des services qui les relient.')}</p>
          <div className="facet-workspace-actions koali-home-actions">
            {modules.length > 0 ? (
              <a href="#applications" className="facet-workspace-action" data-primary>
                <ArrowDownOutlined aria-hidden /> {t('home.view_applications', 'Voir les applications')}
              </a>
            ) : null}
            <Link href="/ecosystem" className="facet-workspace-action" data-primary={modules.length === 0 ? true : undefined}>
              <ApartmentOutlined aria-hidden /> {t('space_home.ecosystem', 'Écosystème')}
            </Link>
          </div>
        </div>

        {state.active_space ? (
          <dl className="koali-home-context">
            <div>
              <dt>{t('home.active_space', 'Space actif')}</dt>
              <dd>{state.active_space.title}</dd>
            </div>
            <div>
              <dt>{t('home.ready_applications', 'Applications prêtes')}</dt>
              <dd>{t('home.ready_count', '{ready} sur {total}').replace('{ready}', String(readyCount)).replace('{total}', String(modules.length))}</dd>
            </div>
          </dl>
        ) : null}
      </header>

      {attentionMessage ? <Alert type="warning" showIcon message={attentionMessage} /> : null}

      <section id="applications" className="koali-home-applications" tabIndex={-1} aria-labelledby="koali-applications-title">
        <h2 id="koali-applications-title">{t('home.applications', 'Applications')}</h2>
        {modules.length ? (
          <ul className="koali-module-grid">
            {modules.map(({ manifest, health }) => {
              const label = publicLabel(state.active_space, manifest);
              const Icon = moduleIcon(manifest.module_id);
              const status = healthPresentation(health.state);
              const titleId = `home-module-${manifest.module_id}`;
              return (
                <li key={manifest.module_id}>
                  <Link className="facet-workspace-tile koali-module-tile" href={moduleHomeHref(manifest, state)} aria-labelledby={titleId} aria-describedby={`${titleId}-status`}>
                    <div className="koali-tile-heading">
                      <span className="facet-workspace-tile-icon" aria-hidden><Icon /></span>
                      <Tag id={`${titleId}-status`} color={status.color}>{t(status.key, status.label)}</Tag>
                    </div>
                    <h3 id={titleId}>{label}</h3>
                    <p>{manifest.description ?? t('home.surface_description', 'Surface d’interface admise dans le Space actif.')}</p>
                    {health.reason && !moduleIsReady(health) && health.state !== 'unknown' ? (
                      <p className="koali-tile-reason">{health.reason}</p>
                    ) : null}
                    <span className="koali-tile-action" aria-hidden>
                      {t('home.open_application', 'Ouvrir')} <ArrowRightOutlined />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="facet-workspace-content koali-home-empty">
            {t('home.no_applications', 'Aucune application n’est admise dans ce Space.')}
          </p>
        )}
      </section>
    </div>
  );
}
