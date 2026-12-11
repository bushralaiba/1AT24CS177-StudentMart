import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api";

const ProductContext = createContext(null);

export function ProductProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [trendingIds, setTrendingIds] = useState([]);
  const [salesByProduct, setSalesByProduct] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCatalog = useCallback(async () => {
    const [prodRes, highRes] = await Promise.allSettled([
      api.get("/products"),
      api.get("/products/highlights"),
    ]);
    if (prodRes.status === "fulfilled") {
      setProducts(Array.isArray(prodRes.value.data) ? prodRes.value.data : []);
      setError("");
    } else {
      throw prodRes.reason;
    }
    if (highRes.status === "fulfilled") {
      setTrendingIds(highRes.value.data?.trendingIds || []);
      setSalesByProduct(highRes.value.data?.salesByProduct || {});
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      await loadCatalog();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, [loadCatalog]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.get("/products"), api.get("/products/highlights")])
      .then(([prodRes, highRes]) => {
        if (!active) return;
        if (prodRes.status === "fulfilled") {
          setProducts(Array.isArray(prodRes.value.data) ? prodRes.value.data : []);
          setError("");
        } else {
          setError(
            prodRes.reason?.response?.data?.message || "Unable to load products."
          );
        }
        if (highRes.status === "fulfilled") {
          setTrendingIds(highRes.value.data?.trendingIds || []);
          setSalesByProduct(highRes.value.data?.salesByProduct || {});
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const addProduct = async (formData) => {
    const { data } = await api.post("/products", formData);
    await fetchProducts();
    return data;
  };

  const updateProduct = async (id, formData) => {
    const { data } = await api.put(`/products/${id}`, formData);
    await fetchProducts();
    return data;
  };

  const deleteProduct = async (id) => {
    const { data } = await api.delete(`/products/${id}`);
    await fetchProducts();
    return data;
  };

  return (
    <ProductContext.Provider
      value={{
        products,
        trendingIds,
        salesByProduct,
        loading,
        error,
        fetchProducts,
        addProduct,
        updateProduct,
        deleteProduct,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProducts() {
  const value = useContext(ProductContext);
  if (!value) throw new Error("useProducts must be used inside ProductProvider");
  return value;
}
