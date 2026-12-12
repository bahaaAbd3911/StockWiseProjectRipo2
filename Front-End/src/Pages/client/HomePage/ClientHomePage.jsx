// Import Component
import CategoryBar from "../../../components/client/CategoryBar/CategoryBar";
import VideoHero from "../../../components/client/VideoHero/VideoHero";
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
        {/* Every category; a click opens the products page filtered to it. */}
        <CategoryBar />
        {/* Video banner with a headline and shop buttons. */}
        <VideoHero />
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
