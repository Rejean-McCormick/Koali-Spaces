'use client';

import { useEffect, useRef } from 'react';
import { installAccessibility } from '@/design/facet/adapters/koa-accessibility.mjs';

export default function SkipLinks() {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (container.current) return installAccessibility({ container: container.current, main: '#main-content' });
  }, []);
  return <div className="koa-navigation-tools" ref={container} />;
}
