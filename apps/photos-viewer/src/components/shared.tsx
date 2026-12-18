'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type { PhotoEntry } from '../app/api/photos/route';

export const MAX_IMAGE_RETRIES = 3;
export const IMAGE_RETRY_DELAY = 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ImageWithRetry({
  src,
  alt,
  className,
  loading,
}: {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}) {
  const [retryCount, setRetryCount] = useState(0);
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setCurrentSrc(src);
    setRetryCount(0);
    setFailed(false);
    setLoaded(false);
  }, [src]);

  const handleError = async () => {
    if (retryCount < MAX_IMAGE_RETRIES) {
      await sleep(IMAGE_RETRY_DELAY * (retryCount + 1));
      setRetryCount((prev) => prev + 1);
      const retryUrl = new URL(src, window.location.href);
      retryUrl.searchParams.set('retry', String(retryCount + 1));
      setCurrentSrc(retryUrl.toString());
      setLoaded(false);
    } else {
      setFailed(true);
    }
  };

  if (failed) {
    return (
      <span
        className={`${className ?? ''} flex items-center justify-center bg-neutral-700 text-neutral-400 text-xs`}
      >
        Failed to load
      </span>
    );
  }

  return (
    // oxlint-disable-next-line nextjs/no-img-element
    <img
      key={src}
      src={currentSrc}
      alt={alt}
      className={`${className ?? ''} transition-[filter,opacity] duration-500 ${loaded ? 'blur-0 opacity-100' : 'blur-md opacity-70'}`}
      loading={loading}
      onError={handleError}
      onLoad={() => setLoaded(true)}
    />
  );
}

export function FeedImage({
  img,
  index,
  fullsizeUrl,
  onClick,
  onResolveFullsize,
}: {
  img: PhotoEntry;
  index: number;
  fullsizeUrl?: string;
  onClick: () => void;
  onResolveFullsize?: (img: PhotoEntry) => void;
}) {
  const src = fullsizeUrl ?? img.thumbnail;
  const elRef = useRef<HTMLButtonElement>(null);
  const resolvedRef = useRef(false);

  useEffect(() => {
    if (!onResolveFullsize || fullsizeUrl || resolvedRef.current) return;
    const el = elRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !resolvedRef.current) {
          resolvedRef.current = true;
          observer.disconnect();
          onResolveFullsize(img);
        }
      },
      { rootMargin: '600px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [img, fullsizeUrl, onResolveFullsize]);

  return (
    <button
      ref={elRef}
      type="button"
      className="block w-full bg-neutral-800 rounded-lg overflow-hidden cursor-pointer"
      aria-label={`Open ${img.title ?? `photo ${index + 1}`}`}
      onClick={onClick}
    >
      <span className="w-full flex items-center justify-center bg-black">
        <ImageWithRetry
          src={src}
          alt={img.title ?? `Photo ${index + 1}`}
          className="w-full h-auto max-h-[90vh] object-contain"
          loading="lazy"
        />
      </span>
      <span className="px-4 py-2 text-sm text-neutral-400 flex items-center justify-between">
        <span>{index + 1}</span>
        {fullsizeUrl && <span className="text-green-500">Full size</span>}
      </span>
    </button>
  );
}

export function Lightbox({
  images,
  lightboxIndex,
  fullsizeUrls,
  onClose,
  onPrev,
  onNext,
  getImageUrl,
}: {
  images: PhotoEntry[];
  lightboxIndex: number;
  fullsizeUrls: Map<string, string>;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  getImageUrl: (img: PhotoEntry) => string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const photo = images[lightboxIndex];
  const fullsize = fullsizeUrls.get(photo.photoPage) ?? photo.fullsize;
  const sourcePage = photo.photoPage.startsWith('/homes/')
    ? `https://www.lomography.com${photo.photoPage}`
    : photo.photoPage;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft') onPrev();
      if (event.key === 'ArrowRight') onNext();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPrev, onNext]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Full screen photo"
      className="fixed inset-0 m-0 h-full w-full max-h-none max-w-none bg-black/90 z-50 open:flex items-center justify-center p-2 sm:p-4 backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        onClick={onClose}
        aria-label="Close photo"
        className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-white/10 backdrop-blur-sm w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/20 active:bg-white/30 transition-colors text-white text-xl leading-none z-10"
      >
        ×
      </button>
      <div className="relative w-full max-w-6xl max-h-full flex items-center justify-center">
        {/* oxlint-disable-next-line nextjs/no-img-element */}
        <img
          src={getImageUrl(images[lightboxIndex])}
          alt={photo.title ?? `Photo ${lightboxIndex + 1}`}
          className="max-w-full max-h-[85vh] object-contain"
        />
        <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-md text-sm text-white">
          {lightboxIndex + 1} / {images.length}
          {fullsize && (
            <span className="ml-2 text-green-400">Full size</span>
          )}
        </div>
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex gap-2 z-10">
          {fullsize && <a href={`/photos-viewer/api/download?url=${encodeURIComponent(fullsize)}`} download className="bg-blue-600 hover:bg-blue-700 rounded-md px-3 py-2 text-sm font-medium text-white">Download full size</a>}
          <a href={sourcePage} target="_blank" rel="noopener noreferrer" className="bg-white/10 hover:bg-white/20 rounded-md px-3 py-2 text-sm font-medium text-white">Source</a>
        </div>
        <button
          onClick={onPrev}
          aria-label="Previous photo"
          className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 bg-black/40 sm:bg-black/50 backdrop-blur-sm w-12 h-12 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:bg-black/70 active:bg-black/80 transition-colors text-white text-lg"
        >
          ←
        </button>
        <button
          onClick={onNext}
          aria-label="Next photo"
          className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 bg-black/40 sm:bg-black/50 backdrop-blur-sm w-12 h-12 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:bg-black/70 active:bg-black/80 transition-colors text-white text-lg"
        >
          →
        </button>
      </div>
    </dialog>
  );
}

export function useFullsizeResolver() {
  const [fullsizeUrls, setFullsizeUrls] = useState<Map<string, string>>(new Map());
  const queueRef = useRef<PhotoEntry[]>([]);
  const activeRef = useRef(0);
  const pendingRef = useRef(new Set<string>());
  const generationRef = useRef(0);
  const retryCountsRef = useRef(new Map<string, number>());
  const rateLimitedUntilRef = useRef(0);

  const CONCURRENCY = 2;
  const MAX_RETRIES = 5;
  const REQUEST_GAP = 500;
  const RATE_LIMIT_COOLDOWN = 5000;

  const processNextRef = useRef<() => void>(() => {});

  const processNext = useCallback(() => {
    const now = Date.now();
    if (now < rateLimitedUntilRef.current) {
      setTimeout(
        () => processNextRef.current(),
        rateLimitedUntilRef.current - now + 100
      );
      return;
    }

    if (activeRef.current >= CONCURRENCY || queueRef.current.length === 0) return;

    activeRef.current++;
    const photo = queueRef.current.shift()!;
    const generation = generationRef.current;

    async function fetchFullsize() {
      try {
        const resp = await fetch(
          `/photos-viewer/api/photo-detail?photoPage=${encodeURIComponent(photo.photoPage)}`
        );
        if (resp.ok) {
          const data = await resp.json();
          if (data.fullsize && generation === generationRef.current) {
            setFullsizeUrls((prev) => {
              const next = new Map(prev);
              next.set(photo.photoPage, data.fullsize);
              return next;
            });
          }
          if (generation === generationRef.current) retryCountsRef.current.delete(photo.photoPage);
        } else {
          const retries = (retryCountsRef.current.get(photo.photoPage) ?? 0) + 1;
          if (resp.status === 429) {
            rateLimitedUntilRef.current = Date.now() + RATE_LIMIT_COOLDOWN;
          }
          if (retries <= MAX_RETRIES && generation === generationRef.current) {
            retryCountsRef.current.set(photo.photoPage, retries);
            queueRef.current.unshift(photo);
          }
        }
      } catch {
        const retries = (retryCountsRef.current.get(photo.photoPage) ?? 0) + 1;
        if (retries <= MAX_RETRIES && generation === generationRef.current) {
          retryCountsRef.current.set(photo.photoPage, retries);
          queueRef.current.unshift(photo);
        }
      } finally {
        activeRef.current--;
        pendingRef.current.delete(photo.photoPage);
        setTimeout(() => processNextRef.current(), REQUEST_GAP);
      }
    }

    fetchFullsize();
  }, []);

  useEffect(() => {
    processNextRef.current = processNext;
  }, [processNext]);

  const resolveFullsize = useCallback(
    (photo: PhotoEntry) => {
      if (photo.fullsize) {
        setFullsizeUrls((previous) => previous.has(photo.photoPage) ? previous : new Map(previous).set(photo.photoPage, photo.fullsize!));
        return;
      }
      if (fullsizeUrls.has(photo.photoPage)) return;
      if (
        pendingRef.current.has(photo.photoPage) ||
        queueRef.current.some((p) => p.photoPage === photo.photoPage) ||
        retryCountsRef.current.has(photo.photoPage)
      ) {
        return;
      }
      queueRef.current.push(photo);
      pendingRef.current.add(photo.photoPage);
      processNextRef.current();
    },
    [fullsizeUrls]
  );

  const clearFullsize = useCallback(() => {
    generationRef.current++;
    setFullsizeUrls(new Map());
    queueRef.current = [];
    pendingRef.current.clear();
    retryCountsRef.current.clear();
    rateLimitedUntilRef.current = 0;
  }, []);

  return { fullsizeUrls, resolveFullsize, clearFullsize };
}

export function ViewModeToggle({
  viewMode,
  onSetViewMode,
}: {
  viewMode: 'grid' | 'feed';
  onSetViewMode: (mode: 'grid' | 'feed') => void;
}) {
  return (
    <div className="flex items-center gap-1 sm:gap-2 bg-neutral-700 rounded-lg p-1 flex-shrink-0">
      <button
        onClick={() => onSetViewMode('feed')}
        className={`px-2.5 sm:px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
          viewMode === 'feed' ? 'bg-blue-600 text-white' : 'text-neutral-300 hover:text-white'
        }`}
      >
        Feed
      </button>
      <button
        onClick={() => onSetViewMode('grid')}
        className={`px-2.5 sm:px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
          viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-neutral-300 hover:text-white'
        }`}
      >
        Grid
      </button>
    </div>
  );
}

export type SortOrder = 'latest' | 'oldest' | 'trending';

export function SortSelector({
  sortOrder,
  onSortChange,
}: {
  sortOrder: SortOrder;
  onSortChange: (order: SortOrder) => void;
}) {
  return (
    <div className="flex items-center gap-1 sm:gap-2 bg-neutral-700 rounded-lg p-1 flex-shrink-0">
      <button
        onClick={() => onSortChange('latest')}
        className={`px-2.5 sm:px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
          sortOrder === 'latest' ? 'bg-blue-600 text-white' : 'text-neutral-300 hover:text-white'
        }`}
      >
        Latest
      </button>
      <button
        onClick={() => onSortChange('oldest')}
        className={`px-2.5 sm:px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
          sortOrder === 'oldest' ? 'bg-blue-600 text-white' : 'text-neutral-300 hover:text-white'
        }`}
      >
        Oldest
      </button>
      <button
        onClick={() => onSortChange('trending')}
        className={`px-2.5 sm:px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
          sortOrder === 'trending' ? 'bg-blue-600 text-white' : 'text-neutral-300 hover:text-white'
        }`}
      >
        Shuffle
      </button>
    </div>
  );
}

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
