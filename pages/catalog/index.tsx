import Head from "next/head";
import Header from "../../components/Header";
import CatalogPage from "../../components/CatalogPage";

export default function CatalogIndexPage() {
  return (
    <>
      <Head>
        <title>Каталог — 1sell Storefront</title>
        <meta name="description" content="Каталог товаров с фильтрами и поиском" />
        <link rel="canonical" href={(process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "") + "/catalog"} />
        <meta property="og:title" content="Каталог — 1sell Storefront" />
        <meta property="og:type" content="website" />
      </Head>
      
      <Header />
      
      <CatalogPage 
        title="Каталог"
        category=""
        showCategoryTree={true}
      />
    </>
  );
}