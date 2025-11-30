import axios from 'axios';

const API_URL = 'http://localhost:40000';

// Cliente axios con configuración base
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor: Agrega el token a cada petición automáticamente
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ========== AUTENTICACIÓN ==========

export const authAPI = {
  // Login de usuario
  login: async (username, password) => {
    const response = await api.post('/api/auth/login', { username, password });
    return response.data;
  }
};

// ========== USUARIOS ==========

export const usersAPI = {
  // Obtener lista de todos los usuarios
  getAll: async () => {
    const response = await api.get('/api/users');
    return response.data;
  },

  // Obtener un usuario por ID
  getById: async (id) => {
    const response = await api.get(`/api/users/${id}`);
    return response.data;
  },

  // Actualizar usuario (username, full_name)
  update: async (id, data) => {
    const response = await api.patch(`/api/users/${id}`, data);
    return response.data;
  },

  // Eliminar usuario
  delete: async (id) => {
    await api.delete(`/api/users/${id}`);
  },

  // Cambiar contraseña
  changePassword: async (currentPassword, newPassword) => {
    await api.post('/api/users/change-password', {
      current_password: currentPassword,
      password: newPassword
    });
  }
};

// ========== PROYECTOS ==========

export const projectsAPI = {
  // Obtener lista de proyectos
  getAll: async () => {
    const response = await api.get('/api/projects');
    return response.data;
  },
  
  // Obtener miembros de un proyecto
  getMembers: async (projectId) => {
    const response = await api.get(`/api/project-members?project=${projectId}`);
    return response.data;
  },

  // Obtener roles disponibles en un proyecto
  getRoles: async (projectId) => {
    const response = await api.get(`/api/roles?project=${projectId}`);
    return response.data;
  },

  // Invitar usuario a proyecto
  inviteUser: async (projectId, roleId, username) => {
    const response = await api.post('/api/memberships', {
      project: projectId,
      role: roleId,
      username: username
    });
    return response.data;
  },

  // Actualizar rol de miembro en proyecto
  updateMemberRole: async (membershipId, roleId) => {
    const response = await api.patch(`/api/memberships/${membershipId}`, {
      role: roleId
    });
    return response.data;
  }
};

export default api;