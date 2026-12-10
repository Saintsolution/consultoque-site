import { useEffect } from 'react';

type Player = { remove?: () => void };
type WistiaGlobal = Window & { Wistia?: { api?: (id: string) => Player | null } };

export function WistiaPrivado({ id, title, className, options = '' }: { id: string; title: string; className: string; options?: string }) {
  useEffect(() => () => {
    (window as WistiaGlobal).Wistia?.api?.(id)?.remove?.();
  }, [id]);

  return <div role="region" aria-label={title} className={`${className} wistia_embed wistia_async_${id} videoFoam=true ${options}`} />;
}
