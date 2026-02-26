import Layout from "@/components/layout/Layout";
import CategoriesBrowser from "@/components/categories/CategoriesBrowser";

export default function CategoriesPage() {
  return (
    <Layout headerStyle={1} footerStyle={1}>
      <CategoriesBrowser heading="Categories" basePath="/categories" />
    </Layout>
  );
}