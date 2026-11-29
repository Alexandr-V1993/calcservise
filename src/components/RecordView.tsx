'use client';

import { useEffect } from 'react';
import { pushRecent } from '@/lib/storage';

export function RecordView({ slug }: { slug: string }) {
  useEffect(() => {
    pushRecent(slug);
  }, [slug]);
  return null;
}
