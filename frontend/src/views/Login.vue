<template>
  <div class="form-container">
    <h2>Login</h2>
    <div v-if="error" class="alert error">{{ error }}</div>
    <form @submit.prevent="handleLogin">
      <div class="form-group">
        <label for="email">Email</label>
        <input
          id="email"
          v-model="email"
          type="email"
          required
          placeholder="coordinator@example.com"
        />
      </div>
      <div class="form-group">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          required
          placeholder="Password123!"
        />
      </div>
      <button type="submit" :disabled="loading">
        {{ loading ? 'Logging in...' : 'Login' }}
      </button>
    </form>
    <div style="margin-top: 1rem; font-size: 0.9rem; color: #666;">
      <p><strong>Demo Credentials:</strong></p>
      <p>Coordinator: coordinator@example.com / Password123!</p>
      <p>Volunteer: john@example.com / password123</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { api } from '../services/api';

const router = useRouter();
const authStore = useAuthStore();

const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

const handleLogin = async () => {
  error.value = '';
  loading.value = true;

  try {
    const response = await api.login(email.value, password.value);
    authStore.setAuth({ token: response.token, user: response.user });
    
    // Redirect based on role
    if (response.user.role === 'coordinator') {
      router.push('/coordinator');
    } else {
      router.push('/volunteer');
    }
  } catch (err) {
    error.value = err.message || 'Login failed';
  } finally {
    loading.value = false;
  }
};
</script>

