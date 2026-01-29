# Image Optimization Guide

This document outlines the image optimization strategy for the HealthAI marketing website to ensure fast loading times and excellent performance on all devices.

## Overview

All images in the HealthAI platform are optimized using Next.js Image component with automatic format conversion (WebP/AVIF), responsive sizing, and lazy loading.

## Image Optimization Settings

### Next.js Configuration

The following settings are configured in `next.config.ts`:

- **Formats**: WebP and AVIF with automatic fallbacks
- **Device Sizes**: 640, 750, 828, 1080, 1200, 1920, 2048, 3840
- **Image Sizes**: 16, 32, 48, 64, 96, 128, 256, 384
- **Cache TTL**: 60 seconds minimum
- **Remote Patterns**: Unsplash for demo images

### Quality Settings

Use appropriate quality settings based on image type:

- **Thumbnail**: 60 (small preview images)
- **Standard**: 75 (most images)
- **High**: 85 (hero images, featured content)
- **Maximum**: 95 (logos, critical branding)

## Implementation Guidelines

### 1. Using Next.js Image Component

Always use the Next.js Image component instead of `<img>` tags:

```tsx
import Image from 'next/image'
import { getOptimizedImageProps } from '@/lib/image-utils'

// Basic usage
<Image
  src="/feature-screenshot.png"
  alt="EHR Dashboard Screenshot"
  width={1200}
  height={800}
  quality={85}
  loading="lazy"
/>

// Using optimization utility
<Image
  {...getOptimizedImageProps(
    '/feature-screenshot.png',
    'EHR Dashboard Screenshot',
    { quality: 'high', loading: 'lazy' }
  )}
/>
```

### 2. Responsive Images

Implement responsive images with srcset for different screen sizes:

```tsx
<Image
  src="/hero-image.jpg"
  alt="Healthcare Platform"
  width={1920}
  height={1080}
  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
  quality={85}
/>
```

### 3. Lazy Loading

Lazy load images below the fold to improve initial page load:

```tsx
// Above the fold (hero section)
<Image
  src="/hero.jpg"
  alt="Hero"
  width={1920}
  height={1080}
  priority={true}
  loading="eager"
/>

// Below the fold (features section)
<Image
  src="/feature.jpg"
  alt="Feature"
  width={1200}
  height={800}
  loading="lazy"
/>
```

### 4. Blur Placeholders

Use blur placeholders for better perceived performance:

```tsx
<Image
  src="/feature.jpg"
  alt="Feature"
  width={1200}
  height={800}
  placeholder="blur"
  blurDataURL="data:image/svg+xml;base64,..."
/>
```

## Image Specifications

### File Size Limits

- **Maximum file size**: 200KB per image
- **Recommended**: < 100KB for most images
- **Thumbnails**: < 50KB

### Dimensions

Common image dimensions used in the platform:

| Type | Width | Height | Aspect Ratio |
|------|-------|--------|--------------|
| Hero | 1920 | 1080 | 16:9 |
| Feature | 1200 | 800 | 3:2 |
| Thumbnail | 400 | 300 | 4:3 |
| Logo | 200 | 80 | 5:2 |
| Avatar | 128 | 128 | 1:1 |
| Icon | 64 | 64 | 1:1 |

### Supported Formats

1. **AVIF** (preferred) - Best compression, modern browsers
2. **WebP** (fallback) - Good compression, wide support
3. **JPEG** (fallback) - Universal support
4. **PNG** (when transparency needed)

## Performance Targets

### Core Web Vitals

- **LCP (Largest Contentful Paint)**: < 2.5s
- **CLS (Cumulative Layout Shift)**: < 0.1
- **FID (First Input Delay)**: < 100ms

### Image Loading

- **Above-fold images**: Load within 1s
- **Below-fold images**: Lazy load on scroll
- **Total image weight**: < 1MB per page

## Optimization Checklist

Before deploying images, ensure:

- [ ] Images are compressed to < 200KB
- [ ] Using Next.js Image component
- [ ] Explicit width and height set (prevents CLS)
- [ ] Appropriate quality setting (75-85 for most)
- [ ] Lazy loading for below-fold images
- [ ] Priority loading for hero images
- [ ] Responsive sizes configured
- [ ] Alt text provided for accessibility
- [ ] WebP/AVIF formats enabled
- [ ] Blur placeholder added

## Tools and Resources

### Compression Tools

- **TinyPNG**: https://tinypng.com/
- **Squoosh**: https://squoosh.app/
- **ImageOptim**: https://imageoptim.com/

### Testing Tools

- **Lighthouse**: Built into Chrome DevTools
- **WebPageTest**: https://www.webpagetest.org/
- **PageSpeed Insights**: https://pagespeed.web.dev/

### Image CDN

Consider using an image CDN for production:

- **Cloudinary**
- **Imgix**
- **Cloudflare Images**

## Common Issues and Solutions

### Issue: Images not loading

**Solution**: Check remote patterns in `next.config.ts` and ensure the domain is whitelisted.

### Issue: Layout shift (CLS)

**Solution**: Always set explicit width and height on Image components.

### Issue: Slow loading

**Solution**: 
1. Compress images further
2. Use lazy loading for below-fold images
3. Implement blur placeholders
4. Use appropriate quality settings

### Issue: Images too large on mobile

**Solution**: Use responsive sizes attribute to serve smaller images on mobile devices.

## Best Practices Summary

1. **Always use Next.js Image component** for automatic optimization
2. **Compress images** to < 200KB before uploading
3. **Set explicit dimensions** to prevent layout shift
4. **Use lazy loading** for images below the fold
5. **Implement blur placeholders** for better UX
6. **Use responsive images** with srcset
7. **Preload critical images** (hero, above-fold)
8. **Add descriptive alt text** for accessibility
9. **Use WebP/AVIF formats** with JPEG fallback
10. **Monitor performance** with Lighthouse and Core Web Vitals

## Example Implementation

```tsx
import Image from 'next/image'
import { getOptimizedImageProps, getLoadingStrategy } from '@/lib/image-utils'

export function FeatureSection() {
  const loadingStrategy = getLoadingStrategy('below-fold')
  
  return (
    <section>
      <Image
        src="/feature-screenshot.png"
        alt="EHR Dashboard showing patient records and analytics"
        width={1200}
        height={800}
        quality={85}
        loading={loadingStrategy.loading}
        priority={loadingStrategy.priority}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 1200px"
        placeholder="blur"
        blurDataURL="data:image/svg+xml;base64,..."
        className="rounded-lg shadow-xl"
      />
    </section>
  )
}
```

## Monitoring and Maintenance

### Regular Audits

Run Lighthouse audits monthly to ensure:
- Image optimization is working correctly
- No new unoptimized images added
- Performance targets are met

### Metrics to Track

- Average image size per page
- Total page weight
- LCP score
- CLS score
- Image load times

### Continuous Improvement

- Review and compress new images before adding
- Update to newer formats (AVIF) as browser support improves
- Optimize existing images when performance degrades
- Monitor Core Web Vitals in production

## Resources

- [Next.js Image Optimization](https://nextjs.org/docs/app/building-your-application/optimizing/images)
- [Web.dev Image Optimization](https://web.dev/fast/#optimize-your-images)
- [Core Web Vitals](https://web.dev/vitals/)
- [Image CDN Comparison](https://web.dev/image-cdns/)
