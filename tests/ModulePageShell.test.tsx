import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ModulePageShell from '../src/components/shell/ModulePageShell';

describe('PageShell', () => {
  it('renders a page heading, actions and content', () => {
    render(<ModulePageShell title="Demo" primaryAction={<button>Open</button>}><p>Body</p></ModulePageShell>);
    expect(screen.getByRole('heading', { name: 'Demo', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });
});
