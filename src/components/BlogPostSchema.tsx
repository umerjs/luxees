import { Helmet } from 'react-helmet-async'; // or use plain <script> if no Helmet

interface BlogPostSchemaProps {
  post: {
    title: string;
    slug: string;
    excerpt?: string | null;
    content: string; // full HTML or text — we can use excerpt for description
    image_url?: string | null;
    author?: string | null;
    published_at?: string | null; // ISO string
    updated_at?: string | null;
    category?: string | null;
  };
  siteUrl: string; // e.g. "https://yourstore.com" — pass from env or config
  publisherName: string; // e.g. "Your Ecommerce Store"
  publisherLogo?: string; // URL to your logo (recommended)
}

export const BlogPostSchema = ({
  post,
  siteUrl,
  publisherName,
  publisherLogo = 'https://yourstore.com/logo-512.png', // fallback
}: BlogPostSchemaProps) => {
  const postUrl = `${siteUrl}/blog/${post.slug}`;
  const publishDate = post.published_at || post.created_at; // fallback to created if no publish
  const modifiedDate = post.updated_at || publishDate;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt || post.title, // fallback to title if no excerpt
    url: postUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': postUrl,
    },
    datePublished: publishDate,
    dateModified: modifiedDate,
    author: {
      '@type': 'Person',
      name: post.author || 'Admin', // fallback
      // Optional: add @id or sameAs if you have author profiles
    },
    publisher: {
      '@type': 'Organization',
      name: publisherName,
      logo: {
        '@type': 'ImageObject',
        url: publisherLogo,
      },
    },
    image: post.image_url
      ? {
          '@type': 'ImageObject',
          url: post.image_url,
          width: 1200, // optional — add real dimensions if known
          height: 630,
        }
      : undefined,
    // Optional extras for ecommerce/blog relevance
    keywords: post.category ? [post.category] : undefined,
    articleBody: post.excerpt, // or truncate content if needed (avoid full HTML)
  };

  // Clean undefined fields
  const cleanSchema = JSON.parse(JSON.stringify(schema)); // removes undefined

  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(cleanSchema, null, 2)}</script>
    </Helmet>
  );
};