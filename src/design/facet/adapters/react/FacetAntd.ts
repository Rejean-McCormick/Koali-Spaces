/** Facet workspace adapter. Shared by React 18 / Ant Design 5 hosts.
 * No provider ownership, routing, storage, data or per-host palette. */
import type { ThemeConfig, theme as AntdTheme } from 'antd';
import appearance from '../../dist/tokens.json';

export type FacetMode = 'light' | 'dark';
export type FacetDensity = 'compact' | 'comfortable' | 'touch';
export const facetAppearance = appearance;
const b = appearance.brand;
const k = appearance.tokens;
export function facetColors(mode: FacetMode) {
  const t = appearance.themes[mode];
  return {
    brand: b.primary.toLowerCase(), primary: b.primary, primaryHover: b.hover,
    primaryActive: b.pressed, primarySoft: t.controlLine, primarySubtle: t.selection,
    background: t.canvas, backgroundAlt: t.raised, surface: t.surface, surfaceAlt: t.raised,
    border: t.line, borderStrong: t.controlLine, text: t.text, textMuted: t.muted,
    textOnBrand: b.onPrimary, accent1: t.focus, brandAccent: t.focus, focusRing: t.focus,
    menuSelectedBg: t.selection, menuSelectedText: t.text,
    success: t.status.success, warning: t.status.warning, danger: t.status.danger, info: t.status.info,
  };
}
export function facetAntdConfig(antdTheme: typeof AntdTheme, mode: FacetMode, density: FacetDensity = 'comfortable'): ThemeConfig {
  const t = appearance.themes[mode];
  const base = mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm;
  // Ant Design derives colorPrimary from the seed (especially in dark mode).
  // Pin the canonical brand after each derivation, including compact mode.
  const canonicalBase: typeof antdTheme.darkAlgorithm = (seed) => ({
    ...base(seed), colorPrimary: b.primary,
  });
  const canonicalCompact: typeof antdTheme.compactAlgorithm = (seed, map) => ({
    ...antdTheme.compactAlgorithm(seed, map), colorPrimary: b.primary,
  });
  const controlHeight = density === 'touch' ? parseInt(k.targetSize, 10) : density === 'compact' ? 32 : 36;
  return {
    algorithm: density === 'compact' ? [canonicalBase, canonicalCompact] : canonicalBase,
    cssVar: true, hashed: false,
    token: {
      colorPrimary: b.primary, colorPrimaryHover: b.hover, colorPrimaryActive: b.pressed,
      colorPrimaryBg: t.selection, colorPrimaryBorder: t.controlLine,
      colorTextLightSolid: b.onPrimary, colorLink: t.focus, colorLinkHover: t.focus,
      colorPrimaryText: t.focus, colorPrimaryTextHover: t.focus, colorPrimaryTextActive: t.focus,
      colorTextBase: t.text, colorText: t.text, colorTextSecondary: t.muted,
      colorBgBase: t.canvas, colorBgLayout: t.canvas, colorBgContainer: t.surface,
      colorBgElevated: t.raised, colorBorder: t.controlLine, colorBorderSecondary: t.line, colorSplit: t.line,
      colorSuccess: t.status.success, colorWarning: t.status.warning, colorError: t.status.danger, colorInfo: t.status.info,
      colorFillQuaternary: t.raised, controlItemBgHover: t.raised, controlItemBgActive: t.selection,
      borderRadius: parseInt(k.facetControlRadius, 10), borderRadiusLG: parseInt(k.radiusPanel, 10),
      fontFamily: k.fontUi, fontSize: 14, fontSizeLG: 16, fontSizeHeading1: 28, fontSizeHeading2: 22,
      fontSizeHeading3: 20, fontSizeHeading4: 18, fontSizeHeading5: 16,
      controlHeight, controlHeightSM: 32, controlHeightLG: 44,
      boxShadow: t.facetShadow, boxShadowSecondary: t.facetFloat,
      controlOutline: t.focus, motionDurationFast: k.motionFast, motionDurationMid: k.motionNormal, motionDurationSlow: k.motionSlow,
    },
    components: {
      Layout: { headerBg: t.surface, bodyBg: t.canvas, siderBg: t.surface, triggerBg: t.raised, triggerColor: t.text },
      Menu: { itemBg: t.surface, itemColor: t.text, itemHoverBg: t.raised, itemSelectedBg: t.selection, itemSelectedColor: t.text, subMenuItemBg: t.surface },
      Card: { headerBg: t.surface }, Button: { primaryColor: b.onPrimary },
      Table: { headerBg: t.raised, headerColor: t.text, rowHoverBg: t.raised, rowSelectedBg: t.selection },
      Modal: { contentBg: t.surface, headerBg: t.surface, titleColor: t.text },
      Drawer: { colorBgElevated: t.surface }, Dropdown: { colorBgElevated: t.raised },
      Popover: { colorBgElevated: t.raised }, Tabs: { itemSelectedColor: t.focus, inkBarColor: t.focus },
      Input: { activeBorderColor: t.focus, hoverBorderColor: t.focus },
      Select: { optionSelectedBg: t.selection, optionSelectedColor: t.text },
    },
  };
}
