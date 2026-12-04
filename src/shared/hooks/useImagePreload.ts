import { useEffect, useRef, useCallback } from "react";

// State for globally preloaded images
const preloadedImages = new Set<string>();
const failedImages = new Set<string>();
const pendingQueue = new Set<string>();
let activeRequests = 0;
const MAX_CONCURRENCY = 4;

const processQueue = () => {
  if (activeRequests >= MAX_CONCURRENCY || pendingQueue.size === 0) return;

  const nextSrc = pendingQueue.values().next().value;
  if (!nextSrc) return;

  pendingQueue.delete(nextSrc);
  activeRequests++;

  const img = new Image();

  const finish = () => {
    activeRequests--;
    processQueue();
  };

  img.onload = () => {
    preloadedImages.add(nextSrc);
    finish();
  };

  img.onerror = () => {
    failedImages.add(nextSrc);
    finish();
  };

  img.src = nextSrc;

  // Try to start another if we still have slots
  processQueue();
};

/**
 * Preload a single image immediately (returns promise)
 */
export const preloadImage = (src: string): Promise<void> => {
  if (preloadedImages.has(src)) return Promise.resolve();
  if (failedImages.has(src)) return Promise.reject();

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      preloadedImages.add(src);
      resolve();
    };
    img.onerror = () => {
      failedImages.add(src);
      reject();
    };
    img.src = src;
  });
};

/**
 * Queue an image for background preloading
 */
export const queueImagePreload = (src: string) => {
  if (
    preloadedImages.has(src) ||
    failedImages.has(src) ||
    pendingQueue.has(src)
  )
    return;
  pendingQueue.add(src);
  processQueue();
};

/**
 * Preload multiple images with priority
 */
export const preloadImages = async (
  images: string[],
  priority: "high" | "low" = "low",
): Promise<PromiseSettledResult<void>[]> => {
  if (priority === "high") {
    return Promise.allSettled(images.map(preloadImage));
  } else {
    images.forEach(queueImagePreload);
    return Promise.resolve([]);
  }
};

/**
 * Hook for preloading images on component mount or updates
 */
export function useImagePreload(
  images: string[],
  options?: {
    priority?: "high" | "low";
    enabled?: boolean;
  },
) {
  const { priority = "low", enabled = true } = options || {};
  const processedRef = useRef(new Set<string>());

  useEffect(() => {
    if (!enabled) return;

    const newImages = images.filter((img) => !processedRef.current.has(img));
    newImages.forEach((img) => processedRef.current.add(img));

    if (newImages.length > 0) {
      preloadImages(newImages, priority);
    }
  }, [images, priority, enabled]);
}

/**
 * Hook for preloading next page images
 */
export function useNextPagePreload<T extends { image_url?: string | null }>(
  allItems: T[],
  currentPage: number,
  pageSize: number,
) {
  useEffect(() => {
    const nextPageStart = currentPage * pageSize;
    const nextPageEnd = nextPageStart + pageSize;
    const nextPageItems = allItems.slice(nextPageStart, nextPageEnd);

    const nextPageImages = nextPageItems
      .map((item) => item.image_url)
      .filter((url): url is string => !!url);

    if (nextPageImages.length > 0) {
      preloadImages(nextPageImages, "low");
    }
  }, [currentPage, pageSize, allItems]);
}

/**
 * Hook for intersection-based preloading
 */
export function useIntersectionPreload(options?: IntersectionObserverInit) {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const elementsRef = useRef<Map<Element, string>>(new Map());

  const registerElement = useCallback(
    (element: Element | null, src: string) => {
      if (!element) return;

      if (preloadedImages.has(src)) return;

      if (!observerRef.current) {
        observerRef.current = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const entrySrc = elementsRef.current.get(entry.target);
                if (entrySrc) {
                  queueImagePreload(entrySrc);
                  observerRef.current?.unobserve(entry.target);
                  elementsRef.current.delete(entry.target);
                }
              }
            });
          },
          {
            rootMargin: "200px",
            ...options,
          },
        );
      }

      elementsRef.current.set(element, src);
      observerRef.current.observe(element);
    },
    [options],
  );

  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
    };
  }, []);

  return { registerElement };
}

export const isImagePreloaded = (src: string): boolean =>
  preloadedImages.has(src);
