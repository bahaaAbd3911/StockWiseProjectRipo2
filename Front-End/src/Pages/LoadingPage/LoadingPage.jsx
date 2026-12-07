// Import Style
import {
  LoadingPageContainerClass,
  shapeClass,
  headingContainerClass,
  mainTitleContainerClass,
  subTitleClass,
  topLeftWaveClass,
  topRightShopping,
  bottomLeftShoppingBag,
  bottomRightWave,
  mainContentContainerClass,
  loadingBarContainerClass,
  loadingBarClass,
  loadClass,
  featuresContainerClass,
  shoppingCartImgContainer,
} from "./LoadingPage.module.css";

// Import Images
import bottom_left_shopping_bag from "../../assets/images/Loading/bottom_left_shopping_bag_watermark.webp";
import bottom_right_wave from "../../assets/images/Loading/bottom_right_wave_background.webp";
import shopping_cart from "../../assets/images/Loading/shopping_cart_illustration.webp";
import top_left_wave from "../../assets/images/Loading/top_left_wave_background.webp";
import top_right_shopping from "../../assets/images/Loading/top_right_shopping_bag_watermark.webp";

// Import Hooks
import { useContext, useEffect } from "react";
import { useNavigate } from "react-router";

// Import Theme
import { StoreContext } from "../../context/StoreContext";
import Features from "../../components/client/Features/Features";
import { COLOR_TOKENS } from "../../data/storeSettings";

function LoadingPage() {
  let navigate = useNavigate();
  const { storeSettings } = useContext(StoreContext);

  // The loading page always uses the light (morning) colors, whatever the selected mode.
  const lightTheme = Object.fromEntries(
    COLOR_TOKENS.map(({ key, css }) => [css, storeSettings.colors.light[key]]),
  );

  // Off to the shop when the loading bar is full (4 s). The timer is set once
  // and cleared if the page closes first.
  useEffect(() => {
    const timer = setTimeout(() => navigate("/client/home"), 4000);
    return () => clearTimeout(timer);
  }, [navigate]);
  return (
    <>
      <div className={LoadingPageContainerClass} style={lightTheme}>
        <div className={`${shapeClass} ${topLeftWaveClass}`}>
          <img src={top_left_wave} />
        </div>
        <div className={`${shapeClass}  ${topRightShopping}`}>
          <img src={top_right_shopping} />
        </div>
        <div className={`${shapeClass}  ${bottomLeftShoppingBag}`}>
          <img src={bottom_left_shopping_bag} />
        </div>
        <div className={`${shapeClass}  ${bottomRightWave}`}>
          <img src={bottom_right_wave} />
        </div>
        <div className={mainContentContainerClass}>
          <div className={headingContainerClass}>
            <div className={mainTitleContainerClass}>
              <h1>
                <div>
                  <i className="fa-solid fa-basket-shopping"></i>
                </div>
                <div>
                  <span>Stock</span>
                  <span> Wise</span>
                </div>
              </h1>
            </div>
            <div className={subTitleClass}>
              Everything You Want In One Place
            </div>
          </div>
          <div className={shoppingCartImgContainer}>
            <img src={shopping_cart} />
          </div>
          <div className={loadingBarContainerClass}>
            <div>Loading Your Shopping Experience</div>
            <div className={loadingBarClass}>
              <div className={loadClass}></div>
            </div>
          </div>
          {/* The store's feature tiles (Store Settings -> Content), or the defaults. */}
          <Features light className={featuresContainerClass} />
        </div>
      </div>
    </>
  );
}

export default LoadingPage;
