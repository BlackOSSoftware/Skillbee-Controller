export type ServiceStatus = 'draft' | 'published' | 'archived';
export type ServiceTemplate = 'corporate' | 'healthcare' | 'consulting' | 'minimal' | 'process' | 'custom';

export type ServiceSectionType =
  | 'text-image'
  | 'features'
  | 'icon-grid'
  | 'process'
  | 'services-grid'
  | 'columns'
  | 'checklist'
  | 'cta'
  | 'stats'
  | 'faq'
  | 'rich-text'
  | 'testimonial'
  | 'custom';

/** Cloudinary media reference stored on service images (admin payload). */
export interface ServiceImage {
  provider?: 'cloudinary';
  publicId: string;
  secureUrl: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

/** Accepts a Cloudinary media object, a legacy URL string, or null to clear. */
export type ServiceImageInput = ServiceImage | string | null;

export interface ServiceCta {
  text: string;
  url: string;
  style: 'primary' | 'secondary' | 'outline';
}

export interface ServiceSectionItem {
  icon?: string;
  title?: string;
  heading?: string;
  description?: string;
  text?: string;
  bullets?: string[];
  link?: string;
  linkText?: string;
  image?: ServiceImageInput;
  imageAlt?: string;
  value?: string;
  label?: string;
  question?: string;
  answer?: string;
  step?: number;
}

export interface ServiceFaq {
  question: string;
  answer: string;
}

export interface ServiceStat {
  value: string;
  label: string;
  description?: string;
}

export interface ServiceSection {
  _id?: string;
  type: ServiceSectionType;
  heading: string;
  subtitle: string;
  description: string;
  image: ServiceImageInput;
  imageAlt: string;
  imagePosition: 'left' | 'right';
  layout: 'default' | 'split' | 'grid' | 'timeline' | 'centered' | 'cards';
  align: 'left' | 'center';
  background: 'default' | 'surface' | 'navy' | 'brand';
  visible: boolean;
  order: number;
  items: ServiceSectionItem[];
  faqs: ServiceFaq[];
  stats: ServiceStat[];
  cta?: ServiceCta;
  backgroundImage: ServiceImageInput;
  richText: string;
}

export interface ServiceSeo {
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  focusKeyword?: string;
  secondaryKeywords?: string[];
  schemaType?: string;
  schemaData?: Record<string, unknown>;
  imageAlt?: string;
}

export interface ServiceDesignSettings {
  accentColor?: string;
  heroLayout?: 'split' | 'centered' | 'minimal';
}

export interface ServiceItem {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  heroImage: ServiceImageInput;
  category: string | null;
  categoryName: string | null;
  template: ServiceTemplate;
  status: ServiceStatus;
  isFeatured: boolean;
  showInNavbar: boolean;
  displayOrder: number;
  seoStatus: { score: number; total: number; complete: boolean };
  sectionsCount: number;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ServiceDetail extends Omit<ServiceItem, 'seoStatus' | 'sectionsCount'> {
  heroSubtitle: string;
  heroDescription: string;
  heroImageAlt: string;
  designSettings: ServiceDesignSettings;
  sections: ServiceSection[];
  primaryCTA: ServiceCta;
  secondaryCTA: ServiceCta;
  relatedServices: string[];
  seo: ServiceSeo;
  createdAt: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  status: 'active' | 'inactive';
  displayOrder: number;
  servicesCount: number;
}

export interface ServicesPageSettings {
  heroHeading: string;
  heroDescription: string;
  heroImage: ServiceImageInput;
  heroImageAlt: string;
  showCategoryFilter: boolean;
  pageSEO: ServiceSeo;
  updatedAt?: string;
}

export interface ServiceStats {
  published: number;
  draft: number;
  archived: number;
  featured: number;
  navbar: number;
}

export interface ServiceListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ServiceStatus | 'all';
  category?: string;
  template?: ServiceTemplate;
  featured?: 'true' | 'false';
  sort?: 'displayOrder' | 'title' | 'updatedAt' | 'createdAt';
  order?: 'asc' | 'desc';
}

export interface ServiceSeoListItem {
  id: string;
  title: string;
  slug: string;
  status: ServiceStatus;
  publicPath: string;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  focusKeyword: string;
  seoStatus: { score: number; total: number; complete: boolean };
  updatedAt: string;
}
