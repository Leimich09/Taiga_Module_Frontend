import React, { useState, useEffect } from 'react';
import './styles/App.css';
import { authAPI, usersAPI, projectsAPI } from './services/api';
import toast, { Toaster } from 'react-hot-toast';

export default function OverseerAdmin() {

  // ========== ESTADOS DE AUTENTICACIÓN ==========
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // ========== ESTADOS DE NAVEGACIÓN ==========
  const [activeNav, setActiveNav] = useState('users');
  const [searchQuery, setSearchQuery] = useState('');

  // ========== ESTADOS DE DATOS ==========
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectMembers, setProjectMembers] = useState([]);
  const [projectRoles, setProjectRoles] = useState([]);
  
  const [loading, setLoading] = useState(false);

  // ========== ESTADOS DE MODALES - USUARIOS ==========
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({ username: '', full_name: '' });
  const [savingUser, setSavingUser] = useState(false);
  
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
  const [selectedUserForPassword, setSelectedUserForPassword] = useState(null);
  const [changingPassword, setChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);

  // ========== ESTADOS DE MODALES - PROYECTOS ==========
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteForm, setInviteForm] = useState({ username: '', role_id: '' });
  const [invitingUser, setInvitingUser] = useState(false);

  const [showProjectUserModal, setShowProjectUserModal] = useState(false);
  const [editingProjectUser, setEditingProjectUser] = useState(null);
  const [projectUserForm, setProjectUserForm] = useState({ username: '', role_id: null });
  const [savingRole, setSavingRole] = useState(false);

  // ========== MANEJO DE LOGIN ==========
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');

    try {
      const response = await authAPI.login(loginForm.username, loginForm.password);
      
      localStorage.setItem('auth_token', response.auth_token);
      localStorage.setItem('user_id', response.id);
      localStorage.setItem('username', response.username);
      
      setAdminName(response.username || response.full_name || loginForm.username);
      setIsLoggedIn(true);
      setLoginForm({ username: '', password: '' });
      
      toast.success('Sesión iniciada correctamente');
      
    } catch (error) {
      console.error('Error en login:', error);
      setLoginError(error.response?.data?.error || 'Error al iniciar sesión');
      setTimeout(() => setLoginError(''), 3200);
    } finally {
      setLoginLoading(false);
    }
  };

  // ========== CARGAR DATOS AL CAMBIAR PESTAÑAS ==========
  
  useEffect(() => {
    if (isLoggedIn && activeNav === 'users') {
      loadUsers();
    }
  }, [isLoggedIn, activeNav]);

  useEffect(() => {
    if (isLoggedIn && activeNav === 'projects') {
      loadProjects();
    }
  }, [isLoggedIn, activeNav]);

  // ========== FUNCIONES DE CARGA DE DATOS ==========

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await usersAPI.getAll();
      setUsers(data);
    } catch (error) {
      console.error('Error cargando usuarios:', error);
      toast.error('Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await projectsAPI.getAll();
      setProjects(data);
    } catch (error) {
      console.error('Error cargando proyectos:', error);
      toast.error('Error al cargar proyectos');
    } finally {
      setLoading(false);
    }
  };

  const loadProjectMembers = async (projectId) => {
    setLoading(true);
    try {
      const [members, roles] = await Promise.all([
        projectsAPI.getMembers(projectId),
        projectsAPI.getRoles(projectId)
      ]);
      setProjectMembers(members);
      setProjectRoles(roles);
    } catch (error) {
      console.error('Error cargando miembros:', error);
      toast.error('Error al cargar miembros del proyecto');
    } finally {
      setLoading(false);
    }
  };

  // ========== FILTRADO DE USUARIOS ==========
  
  const filteredUsers = users.filter(u =>
    (u.username && u.username.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (u.full_name && u.full_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // ========== GESTIÓN DE USUARIOS ==========

  const handleEditUser = (user) => {
    setEditingUser(user);
    setUserForm({ username: user.username, full_name: user.full_name });
    setShowUserModal(true);
  };

  const handleSaveUser = async () => {
    if (!userForm.username || !userForm.full_name) {
      toast.error('Usuario y nombre completo son requeridos');
      return;
    }

    setSavingUser(true);
    try {
      await usersAPI.update(editingUser.id, userForm);
      
      setUsers(users.map(u => 
        u.id === editingUser.id 
          ? { ...u, username: userForm.username, full_name: userForm.full_name }
          : u
      ));
      
      setShowUserModal(false);
      setUserForm({ username: '', full_name: '' });
      toast.success('Usuario actualizado correctamente');
      
    } catch (error) {
      console.error('Error actualizando usuario:', error);
      if (error.response?.status === 403) {
        toast.error('Sin permisos para editar usuarios. Contacta al administrador.');
      } else {
        toast.error('Error al actualizar usuario');
      }
    } finally {
      setSavingUser(false);
    }
  };

  const confirmDeleteUser = (user) => {
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const handleDeleteUser = async () => {
    setDeletingUser(true);
    try {
      await usersAPI.delete(userToDelete.id);
      
      setUsers(users.filter(u => u.id !== userToDelete.id));
      
      setShowDeleteModal(false);
      setUserToDelete(null);
      toast.success('Usuario eliminado correctamente');
      
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      if (error.response?.status === 403) {
        toast.error('Sin permisos para eliminar usuarios. Contacta al administrador.');
      } else {
        toast.error('Error al eliminar usuario');
      }
    } finally {
      setDeletingUser(false);
    }
  };

  const openPasswordModal = (user) => {
    setSelectedUserForPassword(user);
    setPasswordForm({ current: '', new: '', confirm: '' });
    setShowPasswordModal(true);
  };

  const handleChangePassword = async () => {
    if (passwordForm.new !== passwordForm.confirm) {
      toast.error('Las contraseñas no coinciden');
      return;
    }

    if (!passwordForm.current || !passwordForm.new) {
      toast.error('Todos los campos son requeridos');
      return;
    }

    setChangingPassword(true);
    try {
      await usersAPI.changePassword(passwordForm.current, passwordForm.new);
      
      setShowPasswordModal(false);
      setPasswordForm({ current: '', new: '', confirm: '' });
      setSelectedUserForPassword(null);
      toast.success('Contraseña actualizada correctamente');
      
    } catch (error) {
      console.error('Error cambiando contraseña:', error);
      if (error.response?.status === 400 || error.response?.status === 403) {
        toast.error('Contraseña actual incorrecta o sin permisos');
      } else {
        toast.error('Error al cambiar contraseña');
      }
    } finally {
      setChangingPassword(false);
    }
  };

  // ========== GESTIÓN DE PROYECTOS ==========

  const handleSelectProject = async (project) => {
    setSelectedProject(project);
    await loadProjectMembers(project.id);
  };

  const handleInviteUser = () => {
    setInviteForm({ username: '', role_id: '' });
    setShowInviteModal(true);
  };

  const handleSaveInvite = async () => {
    if (!inviteForm.username || !inviteForm.role_id) {
      toast.error('Usuario y rol son requeridos');
      return;
    }

    setInvitingUser(true);
    try {
      await projectsAPI.inviteUser(
        selectedProject.id,
        parseInt(inviteForm.role_id),
        inviteForm.username
      );
      
      await loadProjectMembers(selectedProject.id);
      
      setShowInviteModal(false);
      setInviteForm({ username: '', role_id: '' });
      toast.success('Usuario invitado correctamente');
      
    } catch (error) {
      console.error('Error invitando usuario:', error);
      toast.error('Error al invitar usuario. Verifica que el usuario exista.');
    } finally {
      setInvitingUser(false);
    }
  };

  const handleEditProjectUser = (member) => {
    setEditingProjectUser(member);
    setProjectUserForm({ 
      username: member.full_name || member.username, 
      role_id: member.role
    });
    setShowProjectUserModal(true);
  };

  const handleSaveProjectUser = async () => {
    if (!projectUserForm.role_id) {
      toast.error('Debes seleccionar un rol');
      return;
    }

    setSavingRole(true);
    try {
      await projectsAPI.updateMemberRole(
        editingProjectUser.id,
        parseInt(projectUserForm.role_id)
      );
      
      await loadProjectMembers(selectedProject.id);
      
      setShowProjectUserModal(false);
      toast.success('Rol actualizado correctamente');
      
    } catch (error) {
      console.error('Error actualizando rol:', error);
      toast.error('Error al actualizar rol');
    } finally {
      setSavingRole(false);
    }
  };

  // ========== CERRAR SESIÓN ==========

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_id');
    localStorage.removeItem('username');
    
    setIsLoggedIn(false);
    setAdminName('');
    setActiveNav('users');
    setSelectedProject(null);
    
    toast.success('Sesión cerrada');
  };

  // ========== PANTALLA DE LOGIN ==========

  if (!isLoggedIn) {
    return (
      <div className="login-page">
        <Toaster position="top-right" />
        <div className="login-container">
          <div className="login-box">
            <h1>Admin Overseer</h1>
            <p>Gestión de Usuarios y Proyectos</p>

            {loginError && <div className="alert alert-error">{loginError}</div>}

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label>Usuario</label>
                <input 
                  type="text" 
                  value={loginForm.username} 
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} 
                  placeholder="Admin User" 
                />
              </div>

              <div className="form-group">
                <label>Contraseña</label>
                <input 
                  type="password" 
                  value={loginForm.password} 
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} 
                  placeholder="••••••••••" 
                />
              </div>

              <button type="submit" disabled={loginLoading}>
                {loginLoading ? 'Entrando...' : 'ENTRAR'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ========== DASHBOARD PRINCIPAL ==========

  return (
    <div className="dashboard">
      <Toaster position="top-right" />
      
      <header className="header">
        <div className="header-content">
          <h1>Overseer Admin</h1>
          <span className="user-info">{adminName}</span>
        </div>
        
        <nav className="main-nav">
          <button 
            className={`nav-item ${activeNav === 'users' ? 'active' : ''}`} 
            onClick={() => { setActiveNav('users'); setSelectedProject(null); }}
          >
            Usuarios
          </button>
          <button 
            className={`nav-item ${activeNav === 'projects' ? 'active' : ''}`} 
            onClick={() => setActiveNav('projects')}
          >
            Proyectos
          </button>
        </nav>

        <button className="btn-logout" onClick={handleLogout}>Cerrar Sesión</button>
      </header>

      <main className="main-content">
        
        {/* ========== GESTIÓN DE USUARIOS ========== */}
        {activeNav === 'users' && (
          <div className="page-container">
            <div className="page-header">
              <h2>Gestión de Usuarios</h2>
            </div>

            <div className="search-bar">
              <input
                type="text"
                placeholder="Buscar por usuario o nombre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                Cargando usuarios...
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Usuario</th>
                      <th>Nombre Completo</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map(user => (
                        <tr key={user.id}>
                          <td>{user.id}</td>
                          <td><strong>{user.username}</strong></td>
                          <td>{user.full_name || '-'}</td>
                          <td>
                            <div className="action-buttons">
                              <button 
                                className="btn-small btn-edit" 
                                onClick={() => handleEditUser(user)}
                              >
                                Editar
                              </button>
                              <button 
                                className="btn-small btn-password" 
                                onClick={() => openPasswordModal(user)}
                              >
                                Contraseña
                              </button>
                              <button 
                                className="btn-small btn-delete" 
                                onClick={() => confirmDeleteUser(user)}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="empty">No hay usuarios que coincidan</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========== GESTIÓN DE PROYECTOS ========== */}
        {activeNav === 'projects' && (
          <div className="page-container">
            {!selectedProject ? (
              <div>
                <h2>Proyectos</h2>
                {loading ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                    Cargando proyectos...
                  </div>
                ) : (
                  <div className="projects-grid">
                    {projects.map(project => (
                      <div 
                        key={project.id} 
                        className="project-card" 
                        onClick={() => handleSelectProject(project)}
                      >
                        <h3>{project.name}</h3>
                        <p>{project.members?.length || 0} usuarios</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <button className="btn-back" onClick={() => setSelectedProject(null)}>
                    ← Volver a Proyectos
                  </button>
                  <button className="btn-primary" onClick={handleInviteUser}>
                    + Invitar Usuario
                  </button>
                </div>
                
                <h2 style={{ marginBottom: '2.5rem' }}>{selectedProject.name}</h2>

                {loading ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                    Cargando miembros...
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table className="users-table">
                      <thead>
                        <tr>
                          <th>Usuario</th>
                          <th>Email</th>
                          <th>Rol</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projectMembers.length > 0 ? (
                          projectMembers.map((member, idx) => (
                            <tr key={idx}>
                              <td><strong>{member.full_name || member.username || '-'}</strong></td>
                              <td>{member.user_email || member.email || '-'}</td>
                              <td>{member.role_name || '-'}</td>
                              <td>
                                <button 
                                  className="btn-small btn-edit" 
                                  onClick={() => handleEditProjectUser(member)}
                                >
                                  Editar Rol
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" className="empty">No hay miembros en este proyecto</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ========== MODALES ========== */}

      {/* Modal: Editar Usuario */}
      {showUserModal && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Editar Usuario</h3>
              <button className="modal-close" onClick={() => setShowUserModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Usuario</label>
                <input 
                  type="text" 
                  value={userForm.username} 
                  onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} 
                />
              </div>
              <div className="form-group">
                <label>Nombre Completo</label>
                <input 
                  type="text" 
                  value={userForm.full_name} 
                  onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })} 
                />
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary" 
                onClick={() => setShowUserModal(false)}
                disabled={savingUser}
              >
                Cancelar
              </button>
              <button 
                className="btn-primary" 
                onClick={handleSaveUser}
                disabled={savingUser}
              >
                {savingUser ? 'Guardando...' : 'Actualizar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Cambiar Contraseña */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cambiar Contraseña</h3>
              <button className="modal-close" onClick={() => setShowPasswordModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {selectedUserForPassword && (
                <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#f0f0f0', borderRadius: '4px' }}>
                  <strong>Usuario:</strong> {selectedUserForPassword.username}
                </div>
              )}
              
              <div className="form-group">
                <label>Contraseña Actual</label>
                <div className="password-input-wrapper">
                  <input 
                    type={showCurrentPassword ? "text" : "password"}
                    value={passwordForm.current} 
                    onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })} 
                  />
                  <button 
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  >
                    {showCurrentPassword ? (
                      <i className="fa-solid fa-eye eye-icon"></i>
                    ) : (
                      <i className="fa-solid fa-eye-slash eye-icon"></i>
                    )}
                  </button>
                </div>
              </div>
              
              <div className="form-group">
                <label>Nueva Contraseña</label>
                <div className="password-input-wrapper">
                  <input 
                    type={showNewPassword ? "text" : "password"}
                    value={passwordForm.new} 
                    onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })} 
                  />
                  <button 
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? (
                      <i className="fa-solid fa-eye eye-icon"></i>
                    ) : (
                      <i className="fa-solid fa-eye-slash eye-icon"></i>
                    )}
                  </button>
                </div>
              </div>
              
              <div className="form-group">
                <label>Confirmar Contraseña</label>
                <div className="password-input-wrapper">
                  <input 
                    type={showConfirmPassword ? "text" : "password"}
                    value={passwordForm.confirm} 
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })} 
                  />
                  <button 
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <i className="fa-solid fa-eye eye-icon"></i>
                    ) : (
                      <i className="fa-solid fa-eye-slash eye-icon"></i>
                    )}
                  </button>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary" 
                onClick={() => setShowPasswordModal(false)}
                disabled={changingPassword}
              >
                Cancelar
              </button>
              <button 
                className="btn-primary" 
                onClick={handleChangePassword}
                disabled={changingPassword}
              >
                {changingPassword ? 'Cambiando...' : 'Cambiar Contraseña'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmar Eliminación */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal modal-confirm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirmar Eliminación</h3>
              <button className="modal-close" onClick={() => setShowDeleteModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p>¿Estás seguro de que deseas eliminar al usuario <strong>{userToDelete?.username}</strong>?</p>
              <p style={{ color: '#999', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                Esta acción no se puede deshacer.
              </p>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary" 
                onClick={() => setShowDeleteModal(false)}
                disabled={deletingUser}
              >
                Cancelar
              </button>
              <button 
                className="btn-danger" 
                onClick={handleDeleteUser}
                disabled={deletingUser}
              >
                {deletingUser ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Invitar Usuario a Proyecto */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Invitar Usuario al Proyecto</h3>
              <button className="modal-close" onClick={() => setShowInviteModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Usuario o Email</label>
                <input 
                  type="text" 
                  value={inviteForm.username} 
                  onChange={(e) => setInviteForm({ ...inviteForm, username: e.target.value })} 
                  placeholder="username o email@ejemplo.com"
                />
              </div>
              <div className="form-group">
                <label>Rol</label>
                <select 
                  value={inviteForm.role_id} 
                  onChange={(e) => setInviteForm({ ...inviteForm, role_id: e.target.value })}
                >
                  <option value="">Selecciona un rol</option>
                  {projectRoles.map(role => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary" 
                onClick={() => setShowInviteModal(false)}
                disabled={invitingUser}
              >
                Cancelar
              </button>
              <button 
                className="btn-primary" 
                onClick={handleSaveInvite}
                disabled={invitingUser}
              >
                {invitingUser ? 'Invitando...' : 'Invitar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar Rol en Proyecto */}
      {showProjectUserModal && (
        <div className="modal-overlay" onClick={() => setShowProjectUserModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Editar Rol en Proyecto</h3>
              <button className="modal-close" onClick={() => setShowProjectUserModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Usuario</label>
                <input type="text" value={projectUserForm.username} disabled />
              </div>
              <div className="form-group">
                <label>Rol</label>
                <select 
                  value={projectUserForm.role_id || ''} 
                  onChange={(e) => setProjectUserForm({ ...projectUserForm, role_id: e.target.value })}
                >
                  <option value="">Selecciona un rol</option>
                  {projectRoles.map(role => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary" 
                onClick={() => setShowProjectUserModal(false)}
                disabled={savingRole}
              >
                Cancelar
              </button>
              <button 
                className="btn-primary" 
                onClick={handleSaveProjectUser}
                disabled={savingRole}
              >
                {savingRole ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}