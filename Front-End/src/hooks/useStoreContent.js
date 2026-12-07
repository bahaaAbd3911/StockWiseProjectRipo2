import { useContext } from "react";

import { StoreContext } from "../context/StoreContext";
import { DEFAULT_FEATURES, DEFAULT_FOOTER } from "../data/storeContent";

// The current store's page content with the defaults filled in. Settings come
// from the API for the store this address belongs to, so the same components
// show each store's own feature tiles and footer.
export function useStoreContent() {
  const { storeSettings } = useContext(StoreContext);
  const content = storeSettings?.content ?? {};
  const footer = content.footer ?? {};

  return {
    features: content.features?.length ? content.features : DEFAULT_FEATURES,
    footer: {
      ...DEFAULT_FOOTER,
      ...Object.fromEntries(Object.entries(footer).filter(([, v]) => typeof v !== "string" || v.trim())),
      social: footer.social ?? {},
    },
  };
}
