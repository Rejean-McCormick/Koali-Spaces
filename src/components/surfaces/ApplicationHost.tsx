'use client';

import { ExpandOutlined, ReloadOutlined } from '@ant-design/icons';
import { Alert, Button, Spin, Space, Typography } from 'antd';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { accentCssValue } from '@/lib/surfaces/accent-policy';
import type { SurfaceDescriptorPublic, SurfaceStatus } from '@/lib/surfaces/types';
import { useLocalization } from '@/providers/LocalizationProvider';
import { useSurfaceMode } from '@/providers/SurfaceModeProvider';
import ImmersiveExitControl from './ImmersiveExitControl';
import SurfaceStatusView from './SurfaceStatusView';

const EMBED_LOAD_TIMEOUT_MS = 15_000;

type RenderState = SurfaceStatus['render'];

export default function ApplicationHost({ descriptor }: { descriptor: SurfaceDescriptorPublic }) {
  const { mode, setSurface, enterImmersive } = useSurfaceMode();
  const { t } = useLocalization();
  const router = useRouter();
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [renderState, setRenderState] = useState<RenderState>(descriptor.status.render);
  const [reloadKey, setReloadKey] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const loadedRef = useRef(false);
  const erroredRef = useRef(false);
  const defaultMode = descriptor.presentation.defaultMode ?? 'framed';

  useEffect(() => {
    setSurface(descriptor.moduleId, defaultMode);
  }, [descriptor.moduleId, defaultMode, setSurface]);

  const embedSrc = descriptor.target?.embedSrc;
  const canEmbed = descriptor.status.access !== 'blocked' &&
    (descriptor.status.runtime === 'ready' || descriptor.status.runtime === 'degraded');
  useEffect(() => {
    const frame = frameRef.current;
    if (!canEmbed || !embedSrc || !frame) {
      setRenderState('idle');
      return;
    }
    loadedRef.current = false;
    erroredRef.current = false;
    setFrameLoaded(false);
    setLoadTimedOut(false);
    setRenderState('loading');
    const timer = window.setTimeout(() => {
      if (!loadedRef.current) {
        setLoadTimedOut(true);
        setRenderState('error');
      }
    }, EMBED_LOAD_TIMEOUT_MS);
    const onFrameError = () => {
      window.clearTimeout(timer);
      loadedRef.current = false;
      erroredRef.current = true;
      setLoadTimedOut(false);
      setFrameLoaded(false);
      setRenderState('error');
    };
    frame.addEventListener('error', onFrameError);
    return () => {
      window.clearTimeout(timer);
      frame.removeEventListener('error', onFrameError);
    };
  }, [canEmbed, embedSrc, reloadKey]);

  if (!canEmbed) {
    return <SurfaceStatusView descriptor={descriptor} onRetry={() => router.refresh()} />;
  }

  if (!descriptor.target) {
    return (
      <SurfaceStatusView
        descriptor={{ ...descriptor, status: { ...descriptor.status, runtime: 'missing' } }}
      />
    );
  }

  const immersive = mode === 'immersive';
  const retryFrame = () => {
    loadedRef.current = false;
    erroredRef.current = false;
    setFrameLoaded(false);
    setLoadTimedOut(false);
    setRenderState('loading');
    setReloadKey((value) => value + 1);
  };
  const hostStyle = {
    '--koali-surface-accent': accentCssValue(descriptor.presentation.accentTokenRef),
  } as CSSProperties;
  const frameLoading = renderState === 'loading' && !frameLoaded;
  const frameErrored = renderState === 'error' && !frameLoaded;

  return (
    <section
      className={`koali-application-host ${immersive ? 'is-immersive' : 'is-framed'}`}
      data-module-id={descriptor.moduleId}
      data-accent-token={descriptor.presentation.accentTokenRef ?? ''}
      data-render-state={renderState}
      aria-label={descriptor.presentation.label}
      style={hostStyle}
    >
      {/* Keep this node mounted while immersive so focus can return to the exact
          parent-owned trigger after exit. CSS hides it visually in immersive mode. */}
      <div className="koali-surface-context-bar" aria-hidden={immersive}>
        <Typography.Text strong ellipsis>{descriptor.presentation.label}</Typography.Text>
        {descriptor.presentation.immersiveAllowed ? (
          <Button
            type="text"
            tabIndex={immersive ? -1 : undefined}
            icon={<ExpandOutlined />}
            onClick={(event) => enterImmersive(descriptor.moduleId, event.currentTarget)}
          >
            {t('surface.immersive', 'Immersif')}
          </Button>
        ) : null}
      </div>

      {descriptor.status.runtime === 'degraded' ? <SurfaceStatusView descriptor={descriptor} /> : null}

      <div role="status" className="koali-announcement">
        {frameLoading
          ? t('surface.loading', 'Chargement de {label}').replace('{label}', descriptor.presentation.label)
          : frameLoaded
            ? t('surface.loaded', 'Cadre de {label} chargé').replace('{label}', descriptor.presentation.label)
            : null}
      </div>
      <div className="koali-application-frame-wrap" aria-busy={frameLoading}>
        {frameLoading ? (
          <div className="koali-application-loading" aria-hidden="true">
            <Spin />
            <span>{t('surface.loading', 'Chargement de {label}').replace('{label}', descriptor.presentation.label)}</span>
          </div>
        ) : null}
        {frameErrored ? (
          <div className="koali-application-loading" role="alert">
            <Space direction="vertical" size="middle" style={{ maxWidth: 520 }}>
              <Alert
                type="warning"
                showIcon
                message={loadTimedOut
                  ? t('surface.timeout_title', 'Le chargement de l’application a expiré')
                  : t('surface.embed_error_title', 'L’application n’a pas pu être affichée')}
                description={loadTimedOut
                  ? t('surface.timeout_description', 'La cible admise n’a pas terminé son chargement dans le délai borné. Koali ne change jamais automatiquement d’origine ou de fournisseur.')
                  : t('surface.embed_error_description', 'La surface admise a signalé une erreur de chargement. Koali conserve la même origine et laisse le contrôle du runtime à son propriétaire.')}
              />
              <Button icon={<ReloadOutlined />} onClick={retryFrame}>
                {t('surface.retry_application', 'Réessayer l’application')}
              </Button>
            </Space>
          </div>
        ) : null}
        <iframe
          key={reloadKey}
          ref={frameRef}
          className="koali-application-frame"
          src={descriptor.target.embedSrc}
          title={descriptor.target.iframeTitle}
          sandbox={descriptor.target.sandboxTokens.join(' ')}
          allow={descriptor.target.browserPermissions.join('; ')}
          referrerPolicy="no-referrer"
          onLoad={() => {
            // Some iframe/browser paths can emit a late load after an error.
            // Recovery remains explicit: once errored, only retryFrame may
            // clear the error for this embed attempt.
            if (erroredRef.current) return;
            loadedRef.current = true;
            setLoadTimedOut(false);
            setFrameLoaded(true);
            setRenderState('ready');
          }}
        />
      </div>
      <ImmersiveExitControl />
    </section>
  );
}
