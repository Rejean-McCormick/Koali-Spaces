import { describe, it, expect } from 'vitest';
import { theme as antdTheme } from 'antd';
import { facetAntdConfig, facetAppearance } from '@/design/facet/adapters/react/FacetAntd';
import { ACCENT_PALETTE, DEFAULT_ACCENT_ID } from '@/lib/presentation-preferences';

describe('shared Facet workspace', () => {
  it.each(['light', 'dark'] as const)('resolves canonical Ant Design surfaces in %s', mode => {
    for (const density of ['compact', 'comfortable', 'touch'] as const) {
      const token = antdTheme.getDesignToken(facetAntdConfig(antdTheme, mode, density));
      expect(token.colorPrimary.toLowerCase()).toBe(facetAppearance.brand.primary.toLowerCase());
      expect(token.colorBgContainer.toLowerCase()).toBe(facetAppearance.themes[mode].surface.toLowerCase());
    }
  });
  it('preserves the legacy personal accent registry while keeping primary controls central', () => {
    expect(ACCENT_PALETTE[DEFAULT_ACCENT_ID].color.toLowerCase()).toBe(facetAppearance.brand.primary.toLowerCase());
    expect(ACCENT_PALETTE.ocean).toBeDefined();
    expect(facetAntdConfig(antdTheme, 'light', 'touch').token?.controlHeight).toBe(44);
    expect(facetAntdConfig(antdTheme, 'dark', 'compact').algorithm).toHaveLength(2);
  });
});
