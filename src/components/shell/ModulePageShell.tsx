import { Alert } from 'antd';
import type { ReactNode } from 'react';

export default function ModulePageShell({
  title,
  description,
  state = 'ready',
  primaryAction,
  secondaryActions,
  children,
}: {
  title: string;
  description?: ReactNode;
  state?: string;
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="koali-page-shell">
      <header className="koali-page-header">
        <div className="koali-page-heading-copy">
          <h1 className="koali-page-title">{title}</h1>
          {description ? <div className="koali-page-description">{description}</div> : null}
        </div>
        {secondaryActions || primaryAction ? (
          <div className="facet-workspace-actions">
            {secondaryActions}
            {primaryAction}
          </div>
        ) : null}
      </header>

      {state !== 'ready' ? (
        <Alert
          type={state === 'error' ? 'error' : 'warning'}
          showIcon
          message={`Interface state: ${state}`}
        />
      ) : null}

      <div className="koali-page-body">{children}</div>
    </section>
  );
}
