'use client';

import { App as AntdApp, ConfigProvider, theme as antdTheme } from 'antd';
import { useInsertionEffect, type PropsWithChildren } from 'react';
import type { EffectiveAppearance } from '@/lib/presentation-preferences';
import { facetAntdConfig, facetAppearance } from '@/design/facet/adapters/react/FacetAntd';
import type { InterfaceTheme } from '@/types/contracts';

function componentSizeForDensity(density: EffectiveAppearance['density']) {
  if (density === 'compact') return 'small' as const;
  if (density === 'touch') return 'large' as const;
  return 'middle' as const;
}

function cssValue(value: string | number) {
  return typeof value === 'number' ? `${value}px` : value;
}

function KoaliSemanticTokenBridge({ appearance }: { appearance: EffectiveAppearance }) {
  const { token } = antdTheme.useToken();
  const material = facetAppearance.themes[appearance.resolvedMode];

  useInsertionEffect(() => {
    const root = document.documentElement;
    const variables: Record<string, string> = {
      '--koali-color-bg-layout': token.colorBgLayout,
      '--koali-color-bg-container': token.colorBgContainer,
      '--koali-color-bg-subtle': token.colorFillQuaternary,
      '--koali-color-text': token.colorText,
      '--koali-color-text-secondary': token.colorTextSecondary,
      '--koali-color-border': token.colorBorder,
      '--koali-color-border-secondary': token.colorBorderSecondary,
      '--koali-shadow-floating': token.boxShadowSecondary,
      '--koali-shadow-surface': material.facetShadow,
      '--koali-surface-radius': cssValue(token.borderRadius),
    };

    root.dataset.koaliColorScheme = appearance.resolvedMode;
    root.dataset.koaTheme = appearance.resolvedMode;
    root.dataset.koaliSurfaceStyle = appearance.surfaceStyle;
    root.dataset.koaliDensity = appearance.density;
    root.dataset.koaliAccent = appearance.accent;
    root.style.setProperty('--koali-accent', appearance.accentColor);
    for (const [name, value] of Object.entries(variables)) root.style.setProperty(name, value);

    return () => {
      delete root.dataset.koaliColorScheme;
      delete root.dataset.koaTheme;
      delete root.dataset.koaliSurfaceStyle;
      delete root.dataset.koaliDensity;
      delete root.dataset.koaliAccent;
      root.style.removeProperty('--koali-accent');
      for (const name of Object.keys(variables)) root.style.removeProperty(name);
    };
  }, [
    appearance.accent,
    appearance.accentColor,
    appearance.density,
    appearance.resolvedMode,
    appearance.surfaceStyle,
    material.facetShadow,
    token.borderRadius,
    token.boxShadowSecondary,
    token.colorBgContainer,
    token.colorBgLayout,
    token.colorBorder,
    token.colorBorderSecondary,
    token.colorFillQuaternary,
    token.colorText,
    token.colorTextSecondary,
  ]);

  return null;
}

export default function KoaliThemeProvider({
  appearance,
  children,
}: PropsWithChildren<{ theme: InterfaceTheme | null; appearance: EffectiveAppearance }>) {
  return (
    <ConfigProvider
      componentSize={componentSizeForDensity(appearance.density)}
      theme={facetAntdConfig(antdTheme, appearance.resolvedMode, appearance.density)}
    >
      <KoaliSemanticTokenBridge appearance={appearance} />
      <AntdApp>{children}</AntdApp>
    </ConfigProvider>
  );
}
