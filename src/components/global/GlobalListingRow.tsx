import { ArrowRightOutlined } from '@ant-design/icons';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { isSafeLocalHref } from '@/lib/url-policy';
import styles from './GlobalListing.module.css';

export default function GlobalListingRow({
  title,
  summary,
  targetHref,
  children,
}: {
  title: string;
  summary?: string;
  targetHref: string;
  children: ReactNode;
}) {
  const linked = typeof targetHref === 'string' && isSafeLocalHref(targetHref)
    && !/[\\\s]/.test(targetHref);
  const content = (
    <>
      <span className={styles.copy}>
        <strong>{title}</strong>
        {summary ? <span className={styles.summary}>{summary}</span> : null}
      </span>
      <span className={styles.metadata}>{children}</span>
    </>
  );

  return (
    <li>
      {linked ? (
        <Link href={targetHref} prefetch={false} className={styles.row}>
          {content}
          <ArrowRightOutlined className={styles.arrow} aria-hidden />
        </Link>
      ) : (
        <div className={styles.row}>{content}</div>
      )}
    </li>
  );
}
