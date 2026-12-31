'use client';

import { SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Empty, Input, Spin, Tag } from 'antd';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { SearchResultProjection } from '@/lib/global-providers/types';
import { useLocalization } from '@/providers/LocalizationProvider';
import GlobalListingRow from './GlobalListingRow';
import styles from './GlobalListing.module.css';

type Result = SearchResultProjection & {
  targetHref: string;
  providerId: string;
};

type SearchState =
  | { status: 'idle' | 'loading' | 'error' | 'tooLong' }
  | { status: 'ready'; results: Result[] };

const MAX_QUERY_LENGTH = 200;

export default function SearchSurface() {
  const { locale, t } = useLocalization();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  function updateQuery(value: string) {
    setQuery(value);
    if (!value.trim()) {
      activeRequest.current?.abort();
      setState({ status: 'idle' });
    } else if (state.status === 'tooLong' && value.trim().length <= MAX_QUERY_LENGTH) {
      setState({ status: 'idle' });
    }
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = query.trim();
    activeRequest.current?.abort();
    if (!next) {
      setState({ status: 'idle' });
      return;
    }
    if (next.length > MAX_QUERY_LENGTH) {
      setState({ status: 'tooLong' });
      return;
    }

    const request = new AbortController();
    activeRequest.current = request;
    setState({ status: 'loading' });
    try {
      const response = await fetch(`/api/global/search?q=${encodeURIComponent(next)}`, {
        cache: 'no-store',
        signal: request.signal,
      });
      if (!response.ok) throw new Error('Search request failed');
      const data = await response.json();
      if (!Array.isArray(data.results)) throw new Error('Invalid search response');
      if (!request.signal.aborted) setState({ status: 'ready', results: data.results });
    } catch {
      if (!request.signal.aborted) setState({ status: 'error' });
    } finally {
      if (activeRequest.current === request) activeRequest.current = null;
    }
  }

  const loading = state.status === 'loading';
  const tooLong = state.status === 'tooLong';

  return (
    <div className={styles.surface}>
      <form role="search" className={`${styles.panel} ${styles.form}`} onSubmit={(event) => void search(event)}>
        <label htmlFor="koali-search-query">{t('search.query', 'Termes de recherche')}</label>
        <div className={styles.controls}>
          <Input
            id="koali-search-query"
            type="search"
            value={query}
            allowClear
            placeholder={t('search.placeholder', 'Rechercher dans les applications')}
            status={tooLong ? 'error' : undefined}
            aria-invalid={tooLong || undefined}
            aria-describedby={tooLong ? 'koali-search-limit' : undefined}
            onChange={(event) => updateQuery(event.target.value)}
          />
          <Button htmlType="submit" type="primary" icon={<SearchOutlined aria-hidden />} loading={loading}>
            {t('search.submit', 'Rechercher')}
          </Button>
        </div>
        {tooLong ? (
          <Alert id="koali-search-limit" type="error" showIcon message={t('search.query_too_long', 'La recherche est limitée à 200 caractères.')} />
        ) : null}
      </form>

      {!tooLong ? (
        <div className={styles.panel} aria-live="polite" aria-busy={loading}>
          {loading ? (
            <div className={styles.empty} role="status" aria-label={locale === 'en' ? 'Searching…' : 'Recherche en cours…'}>
              <Spin />
            </div>
          ) : state.status === 'error' ? (
            <Alert type="error" showIcon message={t('search.error', 'Impossible de lancer la recherche.')} />
          ) : state.status === 'ready' && state.results.length ? (
            <ul className={styles.list}>
              {state.results.map((item) => (
                <GlobalListingRow key={`${item.providerId}:${item.resultId}`} title={item.title} summary={item.summary} targetHref={item.targetHref}>
                  <Tag>{item.kind}</Tag>
                  <span>{item.ownerModuleId}</span>
                </GlobalListingRow>
              ))}
            </ul>
          ) : (
            <div className={styles.empty}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={state.status === 'ready' ? t('search.no_results', 'Aucun résultat fourni') : t('search.empty', 'Entrez une recherche')}
              />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
