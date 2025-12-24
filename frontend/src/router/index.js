import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import Login from '../views/Login.vue';
import VolunteerDashboard from '../views/VolunteerDashboard.vue';
import CoordinatorDashboard from '../views/CoordinatorDashboard.vue';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/volunteer',
    name: 'VolunteerDashboard',
    component: VolunteerDashboard,
    meta: { requiresAuth: true, requiresRole: 'volunteer' }
  },
  {
    path: '/coordinator',
    name: 'CoordinatorDashboard',
    component: CoordinatorDashboard,
    meta: { requiresAuth: true, requiresRole: 'coordinator' }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  // Skip auth check for login page
  if (to.path === '/login') {
    next();
    return;
  }

  const authStore = useAuthStore();
  const token = localStorage.getItem('token');
  const userData = localStorage.getItem('user');

  // Restore auth state from localStorage
  if (token && userData) {
    try {
      const user = JSON.parse(userData);
      authStore.setAuth({ token, user });
    } catch (e) {
      console.error('Error parsing user data:', e);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }

  // Check authentication
  if (to.meta.requiresAuth && !authStore.isAuthenticated.value) {
    next('/login');
    return;
  }

  // Check role requirement
  if (to.meta.requiresRole) {
    const userRole = authStore.user.value?.role;
    if (userRole !== to.meta.requiresRole) {
      // Redirect to appropriate dashboard based on role
      if (userRole === 'coordinator') {
        next('/coordinator');
      } else if (userRole === 'volunteer') {
        next('/volunteer');
      } else {
        next('/login');
      }
      return;
    }
  }

  next();
});

export default router;

