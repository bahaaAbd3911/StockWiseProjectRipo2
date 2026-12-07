// Import Component
import FeaturedProducts from "../../../components/client/FeaturedProducts/FeaturedProducts";
import FeaturedCategories from "../../../components/client/featuredCategories/FeaturedCategories";
import BestSellingProducts from "../../../components/client/BestSellingProducts/BestSellingProducts";
import LatestProducts from "../../../components/client/LatestProducts/LatestProducts";
import Footer from "../../../components/common/Footer/Footer";
import SearchBar from "../../../components/common/SearchBar/SearchBar";

function ClientHomePage() {
  return (
    <>
      <div>
        <SearchBar value={0} />
        {/* Featured products slider (nothing while the store has no products). */}
        <FeaturedProducts />
        <FeaturedCategories />
        <BestSellingProducts value={0} />
        <LatestProducts value={0} />
        <Footer />
      </div>
    </>
  );
}

export default ClientHomePage;
