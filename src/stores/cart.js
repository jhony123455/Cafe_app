import { defineStore } from "pinia";
import api from "@/services/api";
import Swal from "sweetalert2";

export const useCartStore = defineStore("cart", {
  state: () => ({
    items: [],
    orders: [],
  }),

  getters: {
    cartItems: (state) => state.items,
    cartTotal: (state) => {
      return state.items.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      );
    },
    cartItemCount: (state) => {
      return state.items.reduce((count, item) => count + item.quantity, 0);
    },
    userOrders: (state) => state.orders,
  },

  actions: {
    addToCart(product) {
      const existingItem = this.items.find((item) => item.id === product.id);

      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        this.items.push({
          ...product,
          quantity: 1,
        });
      }

      Swal.fire({
        title: "¡Agregado!",
        text: `${product.name} agregado al carrito`,
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
        position: "top-end",
        toast: true,
      });
    },

    removeFromCart(productId) {
      const index = this.items.findIndex((item) => item.id === productId);
      if (index > -1) {
        this.items.splice(index, 1);

        Swal.fire({
          title: "Eliminado",
          text: "Producto eliminado del carrito",
          icon: "info",
          timer: 1500,
          showConfirmButton: false,
          position: "top-end",
          toast: true,
        });
      }
    },

    updateQuantity(productId, quantity) {
      const item = this.items.find((item) => item.id === productId);
      if (item) {
        if (quantity <= 0) {
          this.removeFromCart(productId);
        } else {
          item.quantity = quantity;
        }
      }
    },

    clearCart() {
      this.items = [];
    },

    async checkout(orderData) {
      try {
        const orderPayload = {
          customer_name: orderData.customerName,
          customer_email: "", // o this.auth?.user?.email
          customer_phone: orderData.customerPhone,
          notes: orderData.notes || "",
          payment_method: orderData.paymentMethod,
          items: this.items.map((item) => ({
            product_id: item.id,
            quantity: item.quantity,
            price: item.price,
          })),
        };

        console.log("Payload enviado:", orderPayload);

        const response = await api.post("/orders/", orderPayload);
        const order = response.data;

        // 👇 aseguramos guardar la orden en el store
        this.orders.push(order);
        this.userOrders.push(order); // 👈 clave para que OrderStatus.vue lo encuentre

        this.clearCart();

        const orderId = order.id || order.order_id || order.orderId;
        if (!orderId) {
          console.error("No se recibió orderId del servidor:", order);
          throw new Error("No se pudo obtener el ID de la orden");
        }

        Swal.fire({
          title: "¡Pedido realizado!",
          text: `Tu pedido #${orderId} ha sido confirmado`,
          icon: "success",
          confirmButtonText: "Ver estado del pedido",
        });

        return { success: true, orderId, order };
      } catch (error) {
        console.error("Error completo:", error);
        console.error("Response data:", error.response?.data);

        let errorMessage = "Error al procesar el pedido";
        if (error.response?.data) {
          if (typeof error.response.data === "string") {
            errorMessage = error.response.data;
          } else if (error.response.data.detail) {
            errorMessage = error.response.data.detail;
          } else if (error.response.data.message) {
            errorMessage = error.response.data.message;
          }
        }

        Swal.fire({
          title: "Error",
          text: errorMessage,
          icon: "error",
        });

        return { success: false, error: error.message };
      }
    },

    async fetchUserOrders() {
      try {
        const response = await api.get("/orders/");
        this.orders = response.data.results || response.data;
      } catch (error) {
        console.error("Error al obtener órdenes:", error);
      }
    },

    // dentro de actions de useCartStore
    updateOrderStatus(orderId, newStatus) {
      const order = this.orders.find((o) => o.id === orderId);
      if (order) {
        order.status = newStatus;

        if (newStatus === "completed") {
          Swal.fire({
            title: "Pedido Completado",
            text: `El pedido #${orderId} ha sido entregado exitosamente`,
            icon: "success",
            confirmButtonText: "Aceptar",
          });
        }
      }
    },

    cancelOrder(orderId) {
      const order = this.orders.find((o) => o.id === orderId);
      if (!order) return;

      Swal.fire({
        title: "¿Cancelar pedido?",
        text: "Esta acción no se puede deshacer",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, cancelar",
        cancelButtonText: "No, mantener",
        confirmButtonColor: "#dc3545",
      }).then((result) => {
        if (result.isConfirmed) {
          order.status = "cancelled"; // o un estado similar
          Swal.fire({
            title: "Pedido cancelado",
            text: `El pedido #${orderId} ha sido cancelado`,
            icon: "success",
            timer: 2000,
            showConfirmButton: false,
          });
        }
      });
    },
  },
});
