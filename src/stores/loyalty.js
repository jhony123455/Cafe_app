import { defineStore } from "pinia";
import api from "@/services/api";
import Swal from "sweetalert2";

export const useLoyaltyStore = defineStore("loyalty", {
  state: () => ({
    rewards: [],
    userRewards: [],
    pointsHistory: [],
    userProfile: null,
  }),

  getters: {
    availableRewards: (state) => state.rewards,
    userRedeemedRewards: (state) => state.userRewards,
    userPointsHistory: (state) => state.pointsHistory,
    canRedeemReward: (state) => (rewardId) => {
      const reward = state.rewards.find((r) => r.id === rewardId);
      return (
        state.userProfile &&
        state.userProfile.loyalty_points >= reward.points_cost
      );
    },
  },

  actions: {
    async fetchRewards() {
      try {
        const response = await api.get("/loyalty/rewards/");
        this.rewards = response.data.results;
      } catch (error) {
        console.error("Error al obtener recompensas:", error);
      }
    },

    async fetchUserProfile() {
      try {
        const response = await api.get("/loyalty/profile/");
        this.userProfile = response.data;
      } catch (error) {
        console.error("Error al obtener perfil:", error);
      }
    },

    async fetchUserRewards() {
      try {
        const response = await api.get("/loyalty/user-rewards/");
        this.userRewards = response.data.results;
      } catch (error) {
        console.error("Error al obtener recompensas del usuario:", error);
      }
    },

    async fetchPointsHistory() {
      try {
        const response = await api.get("/loyalty/points-history/");
        this.pointsHistory = response.data.results;
      } catch (error) {
        console.error("Error al obtener historial:", error);
      }
    },

    async redeemReward(rewardId) {
      try {
        const response = await api.post("/loyalty/rewards/redeem/", {
          reward_id: rewardId,
        });

        await this.fetchUserProfile();
        await this.fetchUserRewards();
        await this.fetchPointsHistory();

        const reward = this.rewards.find((r) => r.id === rewardId);

        Swal.fire({
          title: "¡Recompensa canjeada!",
          text: `Has canjeado ${reward.name} por ${reward.points_cost} puntos`,
          icon: "success",
        });

        return { success: true };
      } catch (error) {
        Swal.fire({
          title: "Error",
          text: error.response?.data?.error || "Error al canjear recompensa",
          icon: "error",
        });
        return { success: false };
      }
    },

    async useReward(userRewardId) {
      try {
        await api.post(`/loyalty/user-rewards/${userRewardId}/use/`);
        await this.fetchUserRewards();

        Swal.fire({
          title: "Recompensa utilizada",
          text: "La recompensa ha sido marcada como utilizada",
          icon: "info",
          timer: 2000,
          showConfirmButton: false,
        });

        return { success: true };
      } catch (error) {
        return { success: false };
      }
    },
    async addPoints(points, description = "Compra realizada") {
      try {
        const res = await api.post("/loyalty/points/earn/", {
          points,
          description,
        });
        // actualizar puntos locales
        if (this.userProfile) {
          this.userProfile.loyalty_points += points;
        }
        return res.data;
      } catch (err) {
        console.error("Error al agregar puntos:", err.response?.data || err);
        throw err;
      }
    },
  },
});
