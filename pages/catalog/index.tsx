import CatalogPage from "../../components/CatalogPage";
import CatalogPageLayout from "../../components/CatalogPageLayout";

export default function CatalogIndexPage() {
  return (
    <CatalogPageLayout
      title="Каталог"
      description="Каталог товаров с фильтрами и поиском"
      canonicalPath="/catalog"
    >
      <CatalogPage
        title="Каталог"
        category=""
        showCategoryTree={true}
      />
    </CatalogPageLayout>
  );
}
