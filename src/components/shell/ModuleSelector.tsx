'use client';

import { DownOutlined } from '@ant-design/icons';
import { Badge, Button, Dropdown, Typography, type BadgeProps } from 'antd';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { activeManifest, admittedModules, publicLabel } from '@/lib/registry';
import { moduleHealthFor } from '@/lib/module-health';
import { moduleHomeHref } from '@/lib/shell-navigation-state';
import { useLocalization } from '@/providers/LocalizationProvider';
import { useShell } from '@/providers/ShellProvider';
import { moduleIcon } from './navigation-icons';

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
      className="koa-brand-link"
    >
      <Image src="/icons/logo_k.svg" width={209} height={92} alt="" />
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
    const Icon = moduleIcon(manifest.module_id);
    return {
      key: manifest.module_id,
      label: (
        <span className="koa-module-dropdown-item">
          <Icon aria-hidden />
          <span>{publicLabel(state.active_space, manifest)}</span>
          {attention ? <Badge status={attention} /> : null}
          {!health.affects_shell_state && manifest.module_id !== 'space_home' ? (
            <span className="koa-module-optional-label">{t('shell.optional', 'optionnel')}</span>
          ) : null}
        </span>
      ),
    };
  });

  return (
    <div className="koa-module-picker">
      {wormhole}
      <Dropdown
        menu={{
          items,
          selectedKeys: active ? [active.module_id] : [],
          onClick: ({ key }) => {
            const manifest = modules.find((candidate) => candidate.module_id === key);
            if (!manifest) return;
            router.push(moduleHomeHref(manifest, state));
          },
        }}
        trigger={['click']}
      >
        <Button
          type="text"
          className={`koa-module-selector-button ${compact ? 'is-compact' : ''}`}
          aria-label={`${t('shell.module_selector', 'Sélectionner le produit actif')} — ${active ? publicLabel(state.active_space, active) : 'Koali Spaces'}`}
          aria-haspopup="menu"
        >
          <span className="koa-module-selector-content">
            {activeAttention ? <Badge status={activeAttention} /> : null}
            <span className="koa-module-selector-label">{active ? publicLabel(state.active_space, active) : 'Koali Spaces'}</span>
            <DownOutlined className="koa-module-selector-chevron" />
          </span>
        </Button>
      </Dropdown>
    </div>
  );
}
