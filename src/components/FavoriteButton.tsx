'use client';

import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { getFavorites, toggleFavorite } from '@/lib/storage';

export function FavoriteButton({ slug }: { slug: string }) {
  const [fav, setFav] = useState(false);
  useEffect(() => {
    const sync = () => setFav(getFavorites().includes(slug));
    sync();
    window.addEventListener('calc-storage', sync);
    return () => window.removeEventListener('calc-storage', sync);
  }, [slug]);
  return (
    <button onClick={() => toggleFavorite(slug)} className="btn" aria-pressed={fav}>
      <Star className={`h-4 w-4 ${fav ? 'fill-amber-400 text-amber-400' : ''}`} />
      {fav ? 'В избранном' : 'В избранное'}
    </button>
  );
}
