import { reactive, computed } from 'vue';

const state = reactive({
  token: null,
  user: null
});

export const useAuthStore = () => {
  const setAuth = ({ token, user }) => {
    state.token = token;
    state.user = user;
    if (token) {
      localStorage.setItem('token', token);
    }
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    }
  };

  const logout = () => {
    state.token = null;
    state.user = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const isAuthenticated = computed(() => !!state.token);
  const user = computed(() => state.user);
  const isCoordinator = computed(() => state.user?.role === 'coordinator');
  const isVolunteer = computed(() => state.user?.role === 'volunteer');

  return {
    token: computed(() => state.token),
    user,
    isAuthenticated,
    isCoordinator,
    isVolunteer,
    setAuth,
    logout
  };
};

