'use client';

import { ReloadOutlined } from '@ant-design/icons';
import { Alert, Button, Empty, Spin, Tag } from 'antd';
import { useEffect, useState } from 'react';
import type { TaskProjection } from '@/lib/global-providers/types';
import { useLocalization } from '@/providers/LocalizationProvider';
import GlobalListingRow from './GlobalListingRow';
import styles from './GlobalListing.module.css';

type Task = TaskProjection & {
  targetHref: string;
  providerId: string;
};

type TaskState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; tasks: Task[] };

const taskStatuses: Record<Task['status'], { label: string; color: string }> = {
  pending: { label: 'En attente', color: 'default' },
  attention: { label: 'À vérifier', color: 'warning' },
  done: { label: 'Terminée', color: 'success' },
};

const taskPriorities: Record<Task['priority'], { label: string; color: string }> = {
  low: { label: 'Faible', color: 'default' },
  normal: { label: 'Normale', color: 'default' },
  high: { label: 'Haute', color: 'warning' },
  urgent: { label: 'Urgente', color: 'error' },
};

export default function TasksSurface() {
  const { locale, t } = useLocalization();
  const [state, setState] = useState<TaskState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    void fetch('/api/global/tasks', { cache: 'no-store', signal: request.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Task request failed');
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.tasks)) throw new Error('Invalid task response');
        if (!request.signal.aborted) setState({ status: 'ready', tasks: data.tasks });
      })
      .catch(() => {
        if (!request.signal.aborted) setState({ status: 'error' });
      });
    return () => request.abort();
  }, [attempt]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  return (
    <div className={styles.panel} aria-live="polite" aria-busy={state.status === 'loading'}>
      {state.status === 'loading' ? (
        <div className={styles.empty} role="status" aria-label={locale === 'en' ? 'Loading tasks…' : 'Chargement des tâches…'}>
          <Spin />
        </div>
      ) : state.status === 'error' ? (
        <Alert
          type="error"
          showIcon
          message={t('tasks.error', 'Impossible de charger les tâches.')}
          action={<Button icon={<ReloadOutlined aria-hidden />} onClick={retry}>{t('global.retry', 'Réessayer')}</Button>}
        />
      ) : state.status === 'ready' && state.tasks.length ? (
        <ul className={styles.list}>
          {state.tasks.map((task) => (
            <GlobalListingRow key={`${task.providerId}:${task.taskId}`} title={task.title} summary={task.summary} targetHref={task.targetHref}>
              <Tag color={taskStatuses[task.status].color}>
                {t(`tasks.status.${task.status}`, taskStatuses[task.status].label)}
              </Tag>
              <Tag color={taskPriorities[task.priority].color}>
                {t(`tasks.priority.${task.priority}`, taskPriorities[task.priority].label)}
              </Tag>
              <span>{task.ownerModuleId}</span>
            </GlobalListingRow>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('tasks.empty', 'Aucune tâche fournie par les applications')} />
        </div>
      )}
    </div>
  );
}
