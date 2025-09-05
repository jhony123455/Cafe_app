import { defineStore } from "pinia";
import api from "@/services/api";

export const useProductsStore = defineStore("products", {
  state: () => ({
    products: [],
    categories: [],
    reviews: [],
    loading: false,
    error: null,
  }),

  getters: {
    allProducts: (state) => state.products,
    productsByCategory: (state) => (category) => {
      if (category === "Todos") return state.products;
      return state.products.filter((product) => product.category === category);
    },
    getProductById: (state) => (id) => {
      return state.products.find((product) => product.id === id);
    },
    allCategories: (state) => state.categories,
  },

  actions: {
    async fetchProducts(category = null) {
      this.loading = true;
      try {
        const params = category && category !== "Todos" ? { category } : {};
        const response = await api.get("/products/", { params });
        this.products = response.data.results;
      } catch (error) {
        this.error = error.message;
      } finally {
        this.loading = false;
      }
    },

    async fetchCategories() {
      try {
        const response = await api.get("/products/categories/list/");
        this.categories = response.data;
      } catch (error) {
        this.error = error.message;
      }
    },

    async addReview(productId, review) {
      try {
        const response = await api.post(
          `/products/${productId}/reviews/add/`,
          review
        );
        await this.fetchProductReviews(productId);
        return response.data;
      } catch (error) {
        console.error("Error al agregar review:", error); 
        throw error;
      }
    },

    async fetchProductReviews(productId) {
      try {
        const response = await api.get(`/products/${productId}/reviews/`);
        this.reviews = response.data;
        return response.data;
      } catch (error) {
        this.error = error.message;
      }
    },
  },
});
