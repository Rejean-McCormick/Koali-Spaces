'use client';

import { DownOutlined } from '@ant-design/icons';
import { Badge, Button, Dropdown, Space, Typography, type BadgeProps } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import {
  activeManifest,
  admittedModules,
  admittedSurfaceProfiles,
  defaultSurfaceProfile,
  effectiveHomeRouteId,
  publicLabel,
  routeHref,
  safeRoute,
} from '@/lib/registry';
import { moduleHealthFor } from '@/lib/module-health';
import { hrefWithKoaliSurface } from '@/lib/shell-navigation-state';
import { useLocalization } from '@/providers/LocalizationProvider';
import { useShell } from '@/providers/ShellProvider';

function attentionBadgeStatus(value: string): BadgeProps['status'] | null {
  if (value === 'ready') return null;
  if (value === 'starting') return 'processing';
  if (value === 'degraded') return 'warning';
  if (value === 'missing' || value === 'unreachable' || value === 'failed') return 'error';
  return 'default';
}

export default function ModuleSelector({ compact = false }: { compact?: boolean }) {
  const { state } = useShell();
  const { t } = useLocalization();
  const router = useRouter();
  const pathname = usePathname();
  const modules = admittedModules(state);
  const active = activeManifest(state, pathname) ?? modules[0] ?? null;
  const activeHealth = active ? moduleHealthFor(state, active.module_id) : null;
  const activeAttention = activeHealth ? attentionBadgeStatus(activeHealth.state) : null;

  const wormhole = (
    <a
      href="http://127.0.0.1:47653/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('shell.wormhole', 'Ouvrir Wormhole')}
      title="Wormhole"
      style={{ display: 'inline-flex', flex: '0 0 40px', alignItems: 'center', justifyContent: 'center', minHeight: 40, color: 'inherit' }}
    >
      <svg width="32" height="16" viewBox="0 0 209 92" aria-hidden="true">
        <path fill="currentColor" d="M 0.742 88.660 C 1.021 87.933 1.649 87.056 3.008 86.253 L 47.249 84.031 C 79.037 82.435 91.556 81.797 91.728 81.766 C 92.346 81.651 92.918 81.171 93.291 80.453 C 93.439 80.169 93.622 79.641 93.623 79.500 C 93.623 79.421 89.585 72.157 73.032 42.459 C 61.707 22.141 56.898 13.069 52.047 3.849 A 2.12 2.12 0 0 1 55.887 1.919 C 63.821 14.239 72.278 27.028 80.003 38.982 C 97.657 66.299 102.396 73.613 102.540 73.766 C 102.972 74.224 103.551 74.500 104.075 74.497 C 104.730 74.493 105.469 74.063 105.876 73.447 C 105.943 73.346 115.795 57.399 127.770 38.011 C 139.744 18.622 149.544 2.931 149.859 2.412 A 2.12 2.12 0 0 1 153.651 4.411 C 153.369 4.985 145.693 21.234 135.174 41.882 L 116.049 79.424 L 116.128 79.692 C 116.226 80.025 116.486 80.551 116.672 80.796 C 116.875 81.063 117.257 81.419 117.469 81.537 C 117.570 81.594 117.752 81.665 117.874 81.696 C 118.075 81.748 122.019 81.930 161.878 83.723 L 205.661 85.694 L 205.897 85.828 C 206.819 86.352 207.904 87.536 207.904 88.246 C 207.904 88.990 206.604 90.274 205.764 90.660 L 205.609 90.731 C 138.079 90.768 70.549 90.947 3.019 90.960 C 1.677 90.226 1.154 89.416 0.742 88.660 Z" />
      </svg>
    </a>
  );

  if (modules.length <= 1) {
    return (
      <div
        className={`koa-module-identity ${compact ? 'is-compact' : ''}`}
        aria-label={t('shell.active_module', 'Module actif')}
      >
        {wormhole}
        <Typography.Text strong ellipsis>
          {active ? publicLabel(state.active_space, active) : 'Koali Spaces'}
        </Typography.Text>
        {activeAttention ? <Badge status={activeAttention} /> : null}
      </div>
    );
  }

  const items = modules.map((manifest) => {
    const health = moduleHealthFor(state, manifest.module_id);
    const attention = attentionBadgeStatus(health.state);
    return {
      key: manifest.module_id,
      label: (
        <span className="koa-module-dropdown-item">
          {attention ? <Badge status={attention} /> : <span className="koa-module-status-spacer" aria-hidden />}
          <span>{publicLabel(state.active_space, manifest)}</span>
          {!health.affects_shell_state && manifest.module_id !== 'space_home' ? (
            <span className="koa-module-optional-label">{t('shell.optional', 'optionnel')}</span>
          ) : null}
        </span>
      ),
    };
  });

  return (
    <div style={{ display: 'flex', alignItems: 'center', width: '100%', minWidth: 0 }}>
      {wormhole}
      <Dropdown
        menu={{
          items,
          selectedKeys: active ? [active.module_id] : [],
          onClick: ({ key }) => {
            const manifest = modules.find((candidate) => candidate.module_id === key);
            if (!manifest) return;
            const surfaces = admittedSurfaceProfiles(manifest, state);
            const surface = defaultSurfaceProfile(manifest, state);
            const route = safeRoute(
              manifest,
              effectiveHomeRouteId(state.active_space, manifest, surface?.surface_id),
              state.capabilities,
              state.network_state !== 'offline',
              state.active_space,
              surface?.surface_id,
            );
            router.push(
              hrefWithKoaliSurface(
                routeHref(manifest, route),
                surfaces.length > 1 ? surface?.surface_id ?? null : null,
              ),
            );
          },
        }}
        trigger={['click']}
      >
        <Button
          style={{ flex: '1 1 auto', minWidth: 0 }}
          type="text"
          className={`koa-module-selector-button ${compact ? 'is-compact' : ''}`}
          aria-label={t('shell.module_selector', 'Sélectionner le produit actif')}
        >
          <Space size="small" className="koa-module-selector-content">
            {activeAttention ? <Badge status={activeAttention} /> : null}
            <span className="koa-module-selector-label">{active ? publicLabel(state.active_space, active) : 'Koali Spaces'}</span>
            <DownOutlined className="koa-module-selector-chevron" />
          </Space>
        </Button>
      </Dropdown>
    </div>
  );
}
