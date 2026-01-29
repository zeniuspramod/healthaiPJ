/**
 * Image Optimization Utilities
 *
 * Provides utilities for optimizing images for web delivery
 */

/**
 * Image quality settings for different use cases
 */
export const IMAGE_QUALITY = {
  thumbnail: 60,
  standard: 75,
  high: 85,
  maximum: 95,
} as const;

/**
 * Responsive image sizes for different breakpoints
 */
export const RESPONSIVE_SIZES = {
  mobile: "(max-width: 640px) 100vw",
  tablet: "(max-width: 1024px) 50vw",
  desktop: "33vw",
} as const;

/**
 * Common image dimensions
 */
export const IMAGE_DIMENSIONS = {
  hero: { width: 1920, height: 1080 },
  feature: { width: 1200, height: 800 },
  thumbnail: { width: 400, height: 300 },
  logo: { width: 200, height: 80 },
  avatar: { width: 128, height: 128 },
  icon: { width: 64, height: 64 },
} as const;

/**
 * Generate srcset for responsive images
 */
export function generateSrcSet(baseUrl: string, widths: number[]): string {
  return widths.map((width) => `${baseUrl}?w=${width} ${width}w`).join(", ");
}

/**
 * Generate sizes attribute for responsive images
 */
export function generateSizes(breakpoints: Record<string, string>): string {
  return Object.values(breakpoints).join(", ");
}

/**
 * Get optimized image props for Next.js Image component
 */
export function getOptimizedImageProps(
  src: string,
  alt: string,
  options: {
    width?: number;
    height?: number;
    quality?: keyof typeof IMAGE_QUALITY;
    priority?: boolean;
    loading?: "lazy" | "eager";
    sizes?: string;
  } = {},
) {
  const {
    width = IMAGE_DIMENSIONS.feature.width,
    height = IMAGE_DIMENSIONS.feature.height,
    quality = "standard",
    priority = false,
    loading = "lazy",
    sizes = generateSizes(RESPONSIVE_SIZES),
  } = options;

  return {
    src,
    alt,
    width,
    height,
    quality: IMAGE_QUALITY[quality],
    priority,
    loading: priority ? undefined : loading,
    sizes,
    placeholder: "blur" as const,
  };
}

/**
 * Check if image should be lazy loaded
 */
export function shouldLazyLoad(position: "above-fold" | "below-fold"): boolean {
  return position === "below-fold";
}

/**
 * Get blur data URL for placeholder
 */
export function getBlurDataURL(
  width: number = 10,
  height: number = 10,
): string {
  const canvas = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${height}" fill="#1E3A5F"/>
    </svg>
  `;
  const base64 = Buffer.from(canvas).toString("base64");
  return `data:image/svg+xml;base64,${base64}`;
}

/**
 * Image optimization best practices
 */
export const IMAGE_BEST_PRACTICES = {
  // Maximum file size in KB
  maxFileSize: 200,

  // Recommended formats in order of preference
  formats: ["avif", "webp", "jpg", "png"],

  // Lazy load images below the fold
  lazyLoadBelowFold: true,

  // Use blur placeholder for better UX
  useBlurPlaceholder: true,

  // Preload critical images
  preloadCritical: true,

  // Use responsive images with srcset
  useResponsiveImages: true,
} as const;

/**
 * Validate image dimensions
 */
export function validateImageDimensions(
  width: number,
  height: number,
  maxWidth: number = 3840,
  maxHeight: number = 2160,
): boolean {
  return width <= maxWidth && height <= maxHeight && width > 0 && height > 0;
}

/**
 * Calculate aspect ratio
 */
export function calculateAspectRatio(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  return `${width / divisor}:${height / divisor}`;
}

/**
 * Get image loading strategy based on position
 */
export function getLoadingStrategy(
  position: "hero" | "above-fold" | "below-fold",
): {
  priority: boolean;
  loading: "lazy" | "eager";
} {
  switch (position) {
    case "hero":
      return { priority: true, loading: "eager" };
    case "above-fold":
      return { priority: false, loading: "eager" };
    case "below-fold":
    default:
      return { priority: false, loading: "lazy" };
  }
}

/**
 * Image optimization checklist
 */
export const IMAGE_OPTIMIZATION_CHECKLIST = [
  "Use Next.js Image component for automatic optimization",
  "Compress images to < 200KB",
  "Use WebP/AVIF formats with fallbacks",
  "Implement lazy loading for below-fold images",
  "Add blur placeholders for better UX",
  "Use responsive images with srcset",
  "Set explicit width and height to prevent layout shift",
  "Add descriptive alt text for accessibility",
  "Preload critical above-fold images",
  "Use appropriate quality settings (75-85 for most images)",
] as const;
