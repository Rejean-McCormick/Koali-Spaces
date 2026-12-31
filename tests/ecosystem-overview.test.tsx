import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EcosystemOverview from '@/components/global/EcosystemOverview';
import type { PublicEcosystemStatus } from '@/lib/ecosystem-status.server';
import type { ModuleManifest, ShellState } from '@/types/contracts';

const { useShell } = vi.hoisted(() => ({ useShell: vi.fn() }));
vi.mock('@/providers/ShellProvider', () => ({ useShell }));

const manifest: ModuleManifest = {
  manifest_id: 'orgo', manifest_version: '1.0.0', module_id: 'orgo', public_name: 'Orgo', home_route_id: 'orgo.home',
  routes: [{
    route_id: 'orgo.home', module_id: 'orgo', path: '/', page_ref: 'home', default_label: 'Home',
    availability: 'online_only', offline_behavior: 'unavailable', safe_fallback_route_id: null,
    capability_policy: { required_capabilities: [], denied_behavior: 'hidden' },
    surface: { kind: 'local_module_surface', origin_policy: 'registered_local_origin' },
  }],
  sidebar: { module_id: 'orgo', visible_depth: 2, items: [] },
  topbar_widgets: [],
  offline_behavior: { module_state: 'unavailable', fallback_route_id: null },
  authority_boundary: {},
};

const shell: ShellState = {
  state: 'ready', network_state: 'online', active_theme: null, active_module_id: null, active_route_id: null,
  capabilities: [], reason: null, modules: [manifest],
  active_space: {
    space_id: 'work', title: 'Work', version: '1.0.0', default_module_id: 'orgo',
    module_instances: [{ module_id: 'orgo', manifest_ref: 'orgo', enabled: true, required: false, order: 1 }],
    global_topbar: [], appearance: { theme_ref: 'default' }, authority_boundary: {},
    offline_policy: { shell_available: true, retain_last_validated_definition: true, unavailable_module_behavior: 'hidden', network_state_indicator: true },
  },
};

const orgo: PublicEcosystemStatus['products'][number] = {
  id: 'orgo', moduleId: 'orgo', publicName: 'Orgo', repoFound: true, integrationReady: true, integrationOwner: 'Orgo',
  selectedVariant: 'base', availableVariants: ['base'], externallyManaged: false, surfaceMode: 'web',
  presentationReady: true, embedBase: 'http://127.0.0.1:5001',
  runtime: { state: 'ready', probes: [{ id: 'api', state: 'ready', required: true }] }, process: null,
};

const status: PublicEcosystemStatus = {
  state: 'available', updatedAt: '2026-12-30T18:00:00Z', sources: [],
  products: [
    orgo,
    { ...orgo, id: 'kor', moduleId: 'kor', publicName: 'Kor', surfaceMode: 'headless', presentationReady: false, embedBase: '' },
    { ...orgo, id: 'missing', moduleId: 'missing', publicName: 'Module non admis' },
    { ...orgo, id: 'undiscovered', moduleId: 'undiscovered', publicName: 'Produit non identifié', surfaceMode: null, runtime: null, presentationReady: false, embedBase: '' },
  ],
};

function showOverview(state: ShellState) {
  useShell.mockReturnValue({ state });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => status }));
  render(<EcosystemOverview />);
}

afterEach(() => vi.unstubAllGlobals());

describe('Ecosystem overview destinations', () => {
  it('opens the admitted route through Koali and keeps services and unknown surfaces separate', async () => {
    showOverview(shell);
    const orgoLink = await screen.findByRole('link', { name: 'Ouvrir Orgo' });
    expect(orgoLink).toHaveAttribute('href', '/apps/orgo');
    expect(screen.queryByRole('link', { name: 'Ouvrir Module non admis' })).not.toBeInTheDocument();
    const services = screen.getByRole('region', { name: 'Services Koali' });
    expect(within(services).getByRole('heading', { name: 'Kor' })).toBeInTheDocument();
    expect(within(services).queryByRole('link')).not.toBeInTheDocument();
    const unknown = screen.getByRole('region', { name: 'Produits sans surface confirmée' });
    expect(within(unknown).getByRole('heading', { name: 'Produit non identifié' })).toBeInTheDocument();
  });

  it('withholds a web destination whose only route is unavailable offline', async () => {
    showOverview({ ...shell, network_state: 'offline' });
    expect(await screen.findByRole('heading', { name: 'Orgo' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ouvrir Orgo' })).not.toBeInTheDocument();
  });
});
