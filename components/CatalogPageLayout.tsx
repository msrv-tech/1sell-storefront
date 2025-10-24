import Head from "next/head";
import Header from "./Header";
import { ReactNode } from "react";

interface CatalogPageLayoutProps {
  title: string;
  description: string;
  canonicalPath: string;
  children: ReactNode;
}

// Унифицированный макет каталога для повторного использования на разных страницах
export default function CatalogPageLayout({
  title,
  description,
  canonicalPath,
  children,
}: CatalogPageLayoutProps) {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const normalizedPath = canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`;
  const canonicalUrl = `${baseUrl}${normalizedPath === "/" ? "" : normalizedPath}`;

  return (
    <>
      <Head>
        <title>{title} — 1sell Storefront</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl || canonicalPath} />
        <meta property="og:title" content={`${title} — 1sell Storefront`} />
        <meta property="og:type" content="website" />
      </Head>

      <Header />

      {children}
    </>
  );
}
