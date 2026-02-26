import Layout from "@/components/layout/Layout";
import CategoriesBrowser from "@/components/categories/CategoriesBrowser";

export default function Categories2Page() {
  return (
    <Layout headerStyle={1} footerStyle={1}>
      <CategoriesBrowser heading="Categories 02" basePath="/categories2" />
    </Layout>
  );
}