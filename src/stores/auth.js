import { defineStore } from 'pinia'
import api from '@/services/api'
import Swal from 'sweetalert2'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token'),
    isAuthenticated: false
  }),

  getters: {
    getUserInfo: (state) => state.user,
    isLoggedIn: (state) => state.isAuthenticated
  },

  actions: {
    async login(credentials) {
      try {
        const response = await api.post('/auth/login/', credentials)
        
        if (response.data.success) {
          this.user = response.data.user
          this.token = response.data.token
          this.isAuthenticated = true
          localStorage.setItem('token', response.data.token)
          localStorage.setItem('user', JSON.stringify(response.data.user))
          
          Swal.fire({
            title: '¡Bienvenido!',
            text: `Hola ${response.data.user.first_name}, has iniciado sesión correctamente`,
            icon: 'success',
            timer: 2000,
            showConfirmButton: false
          })
          
          return { success: true }
        }
      } catch (error) {
        Swal.fire({
          title: 'Error',
          text: error.response?.data?.errors?.non_field_errors?.[0] || 'Error al iniciar sesión',
          icon: 'error'
        })
        return { success: false, error: error.message }
      }
    },

    async register(userData) {
      try {
        const response = await api.post('/auth/register/', userData)
        
        if (response.data.success) {
          Swal.fire({
            title: '¡Registro exitoso!',
            text: 'Tu cuenta ha sido creada correctamente',
            icon: 'success',
            timer: 2000,
            showConfirmButton: false
          })
          
          return { success: true }
        }
      } catch (error) {
        Swal.fire({
          title: 'Error',
          text: 'Error al crear la cuenta',
          icon: 'error'
        })
        return { success: false, error: error.message }
      }
    },

    async logout() {
      try {
        await api.post('/auth/logout/')
      } catch (error) {
        console.error('Error al cerrar sesión:', error)
      } finally {
        this.user = null
        this.token = null
        this.isAuthenticated = false
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        
        Swal.fire({
          title: 'Sesión cerrada',
          text: 'Has cerrado sesión correctamente',
          icon: 'info',
          timer: 1500,
          showConfirmButton: false
        })
      }
    },

    initializeAuth() {
      const token = localStorage.getItem('token')
      const user = localStorage.getItem('user')
      
      if (token && user) {
        this.token = token
        this.user = JSON.parse(user)
        this.isAuthenticated = true
      }
    }
  }
})