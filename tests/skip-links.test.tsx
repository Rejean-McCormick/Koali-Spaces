import { fireEvent, render, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { expect, it, vi } from 'vitest';
import SkipLinks from '@/components/shell/SkipLinks';

it('offers one page explorer, omits hidden content and moves focus without activating a control', () => {
  const activate = vi.fn();
  const view = render(
    <StrictMode>
      <SkipLinks />
      <main id="main-content">
        <h1>Répertoire</h1>
        <input aria-label="Code" type="password" defaultValue="secret" />
        <button onClick={activate}>Supprimer</button>
        <div aria-hidden="true"><button>Masqué</button></div>
        <button disabled>Indisponible</button>
      </main>
    </StrictMode>,
  );
  const rects = vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([new DOMRect()] as unknown as DOMRectList);
  const scroll = vi.fn();
  const hosts = view.container.querySelectorAll('[data-koa-accessibility]');
  expect(hosts).toHaveLength(1);
  const root = hosts[0].shadowRoot!;
  const dialog = root.querySelector('dialog')!;
  // jsdom lacks the native modal and scrolling APIs.
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  const target = view.getByRole('button', { name: 'Supprimer' });
  target.scrollIntoView = scroll;
  for (const element of view.container.querySelectorAll<HTMLElement>('h1, button')) {
    // jsdom does not compute the rendered text of these elements.
    element.innerText = element.textContent ?? '';
  }
  try {
    fireEvent.click(root.querySelector('#open')!);
    expect(dialog.open).toBe(true);
    expect(dialog).not.toHaveTextContent(/secret|Masqué|Indisponible/);
    const search = within(dialog).getByRole('searchbox');
    fireEvent.input(search, { target: { value: 'repertoire' } });
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.input(search, { target: { value: 'supprimer' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Supprimer/ }));
    expect(target).toHaveFocus();
    expect(activate).not.toHaveBeenCalled();
    expect(dialog.open).toBe(false);
  } finally {
    rects.mockRestore();
    view.unmount();
  }
  expect(document.querySelector('[data-koa-accessibility]')).toBeNull();
});
