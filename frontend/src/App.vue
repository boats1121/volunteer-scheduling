<template>
  <div id="app">
    <header v-if="isAuthenticated">
      <div class="container">
        <h1>Volunteer Scheduling</h1>
        <div class="user-info">
          <span>{{ user?.name }} ({{ user?.role }})</span>
          <button @click="handleLogout">Logout</button>
        </div>
      </div>
    </header>
    <main class="container">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth';

const router = useRouter();
const authStore = useAuthStore();

const isAuthenticated = authStore.isAuthenticated;
const user = authStore.user;

const handleLogout = () => {
  authStore.logout();
  router.push('/login');
};

onMounted(() => {
  // Try to restore session from localStorage
  const token = localStorage.getItem('token');
  const userData = localStorage.getItem('user');
  if (token && userData) {
    authStore.setAuth({ token, user: JSON.parse(userData) });
  }
});
</script>

