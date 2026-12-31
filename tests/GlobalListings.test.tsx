import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SearchSurface from '../src/components/global/SearchSurface';
import TasksSurface from '../src/components/global/TasksSurface';

afterEach(() => vi.unstubAllGlobals());

const projection = {
  title: 'Revoir le dossier',
  ownerModuleId: 'orgo',
  providerId: 'orgo-review',
  targetHref: '/apps/orgo/reviews',
};

describe('global listings', () => {
  it('keeps search errors distinct from empty results and makes local results real links', async () => {
    const result = { ...projection, resultId: 'one', kind: 'review' };
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ results: [] }), { status: 503 }))
      .mockResolvedValueOnce(Response.json({
        results: [
          result,
          { ...result, resultId: 'two', title: 'Autre dossier', targetHref: '//example.invalid' },
        ],
      }));
    vi.stubGlobal('fetch', fetch);
    render(<SearchSurface />);

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'dossier' } });
    const submit = screen.getByRole('button', { name: 'Rechercher' });
    fireEvent.click(submit);
    expect(await screen.findByText('Impossible de lancer la recherche.')).toBeInTheDocument();
    expect(screen.queryByText('Aucun résultat fourni')).not.toBeInTheDocument();

    fireEvent.click(submit);
    const link = await screen.findByRole('link', { name: /Revoir le dossier/ });
    expect(link).toHaveAttribute('href', projection.targetHref);
    expect(screen.getByText('Autre dossier')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Autre dossier/ })).not.toBeInTheDocument();
  });

  it('lets the user retry when tasks are unavailable and presents recovered tasks as links', async () => {
    const task = { ...projection, taskId: 'one', status: 'attention', priority: 'high' };
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ tasks: [] }), { status: 503 }))
      .mockResolvedValueOnce(Response.json({ tasks: [task] }));
    vi.stubGlobal('fetch', fetch);
    render(<TasksSurface />);

    expect(await screen.findByText('Impossible de charger les tâches.')).toBeInTheDocument();
    expect(screen.queryByText('Aucune tâche fournie par les applications')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    const link = await screen.findByRole('link', { name: /Revoir le dossier/ });
    expect(link).toHaveAttribute('href', projection.targetHref);
    expect(screen.getByText('À vérifier')).toBeInTheDocument();
  });
});
