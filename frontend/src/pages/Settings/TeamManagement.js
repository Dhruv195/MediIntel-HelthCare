import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  Users, UserPlus, Mail, 
  MoreVertical, Trash2, X, 
  Search, Download, AlertCircle, ChevronLeft, Crown, Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { selectUser } from '../../store/slices/authSlice';
import organizationService from '../../services/organizationService';

const TeamManagement = () => {
  const currentUser = useSelector(selectUser);
  const [loading, setLoading] = useState(true);
  const [teamMembers, setTeamMembers] = useState([]);
  const [organization, setOrganization] = useState(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [showActionMenu, setShowActionMenu] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);

  // Check permissions
  const isOrganizationAdmin = currentUser?.organizationInfo?.organizationRole === 'super_admin' || 
                             currentUser?.organizationInfo?.organizationRole === 'admin';
  const canManageUsers = currentUser?.organizationInfo?.permissions?.includes('user_management') || 
                        currentUser?.role === 'admin';

  useEffect(() => {
    fetchTeamData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTeamData = async () => {
    try {
      setLoading(true);
      
      if (currentUser?.organizationInfo?.type === 'organization') {
        // Handle both string and object cases for organizationId
        const organizationId = typeof currentUser.organizationInfo.organizationId === 'string' 
          ? currentUser.organizationInfo.organizationId 
          : currentUser.organizationInfo.organizationId?._id || currentUser.organizationInfo.organizationId?.toString();
        
        const [orgData, membersData] = await Promise.all([
          organizationService.getOrganization(organizationId),
          organizationService.getOrganizationMembers(organizationId)
        ]);
        
        setOrganization(orgData);
        setTeamMembers(membersData);
      } else if (currentUser?.role === 'admin') {
        // Admin can see all users
        const membersData = await organizationService.getAllUsers();
        setTeamMembers(membersData);
      }
    } catch (error) {
      console.error('Failed to fetch team data:', error);
      toast.error('Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  const handleInviteUser = async (inviteData) => {
    try {
      // Handle both string and object cases for organizationId
      const organizationId = typeof currentUser.organizationInfo.organizationId === 'string' 
        ? currentUser.organizationInfo.organizationId 
        : currentUser.organizationInfo.organizationId?._id || currentUser.organizationInfo.organizationId?.toString();
      
      await organizationService.inviteUser(organizationId, inviteData);
      
      toast.success('User added successfully');
      setShowInviteModal(false);
      fetchTeamData();
    } catch (error) {
      console.error('Failed to invite user:', error);
      
      // Handle specific error cases
      if (error.status === 409 || error.response?.status === 409) {
        toast.error('User with this email already exists in the system');
      } else if (error.error) {
        toast.error(error.error);
      } else if (error.response?.data?.error) {
        toast.error(error.response.data.error);
      } else {
        toast.error(error.message || 'Failed to add user');
      }
    }
  };

  const handleRemoveUser = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this team member?')) {
      return;
    }

    try {
      // Handle both string and object cases for organizationId
      const organizationId = typeof currentUser.organizationInfo.organizationId === 'string' 
        ? currentUser.organizationInfo.organizationId 
        : currentUser.organizationInfo.organizationId?._id || currentUser.organizationInfo.organizationId?.toString();
      
      await organizationService.removeUser(organizationId, userId);
      
      toast.success('Team member removed');
      fetchTeamData();
    } catch (error) {
      console.error('Failed to remove user:', error);
      toast.error('Failed to remove team member');
    }
  };

  const handleUpdatePermissions = async (userId, permissions, role = null) => {
    try {
      // Handle both string and object cases for organizationId
      const organizationId = typeof currentUser.organizationInfo.organizationId === 'string' 
        ? currentUser.organizationInfo.organizationId 
        : currentUser.organizationInfo.organizationId?._id || currentUser.organizationInfo.organizationId?.toString();
      
      const updateData = { permissions };
      if (role) {
        updateData.role = role;
      }
      
      await organizationService.updateUserRole(organizationId, userId, updateData);
      
      toast.success('Permissions updated successfully');
      fetchTeamData();
    } catch (error) {
      console.error('Failed to update permissions:', error);
      toast.error('Failed to update permissions');
    }
  };

  const handleStatusChange = async (userId, newStatus) => {
    try {
      // Handle both string and object cases for organizationId
      const organizationId = typeof currentUser.organizationInfo.organizationId === 'string' 
        ? currentUser.organizationInfo.organizationId 
        : currentUser.organizationInfo.organizationId?._id || currentUser.organizationInfo.organizationId?.toString();
      
      await organizationService.updateUserStatus(organizationId, userId, newStatus);
      
      toast.success(`User status updated to ${newStatus}`);
      fetchTeamData();
    } catch (error) {
      console.error('Failed to update user status:', error);
      toast.error(error.error || error.message || 'Failed to update user status');
    }
  };

  const handleExportCSV = () => {
    // Convert filtered members to CSV format
    const csvData = filteredMembers.map(member => ({
      'Name': typeof member.name === 'string' ? member.name : `${member.name?.firstName || ''} ${member.name?.lastName || ''}`,
      'Email': member.email,
      'Role': member.role || 'Member',
      'Organization Role': member.organizationInfo?.organizationRole || 'N/A',
      'Joined Date': member.joinedAt || member.organizationInfo?.joinedAt ? 
        new Date(member.joinedAt || member.organizationInfo.joinedAt).toLocaleDateString() : 'N/A',
      'Last Login': member.lastLogin ? 
        new Date(member.lastLogin).toLocaleDateString() === new Date().toLocaleDateString() ?
          'Today' : new Date(member.lastLogin).toLocaleDateString()
        : 'Never',
      'Total Appointments': member.analytics?.totalAppointments || member.stats?.appointments || 0,
      'Total Revenue': member.analytics?.totalRevenue || member.stats?.revenue || 0,
      'Status': member.isActive ? 'Active' : 'Inactive'
    }));

    // Convert to CSV string
    const headers = Object.keys(csvData[0] || {});
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `team-members-${organization?.name || 'organization'}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Team members exported successfully');
  };



  const getRoleBadgeColor = (role) => {
    const colors = {
      super_admin: 'bg-purple-100 text-purple-800',
      admin: 'bg-blue-100 text-blue-800',
      doctor: 'bg-green-100 text-green-800',
      nurse: 'bg-yellow-100 text-yellow-800',
      receptionist: 'bg-gray-100 text-gray-800'
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  const getStatusBadge = (userStatus, isActive) => {
    switch (userStatus) {
      case 'invited':
        return <span className="bg-yellow-100 text-yellow-800">Invited</span>;
      case 'active':
        return <span className="bg-green-100 text-green-800">Active</span>;
      case 'inactive':
        return <span className="bg-red-100 text-red-800">Inactive</span>;
      case 'suspended':
        return <span className="bg-gray-100 text-gray-800">Suspended</span>;
      default:
        return <span className="bg-gray-100 text-gray-800">Unknown</span>;
    }
  };

  const filteredMembers = teamMembers.filter(member => {
    const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         member.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || member.organizationInfo?.organizationRole === filterRole;
    return matchesSearch && matchesRole;
  });

  const availableSeats = organization?.subscription?.seats?.total - organization?.subscription?.seats?.used;
  const canAddMoreUsers = availableSeats > 0;

  if (!canManageUsers) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-red-900 mb-2">
            Access Denied
          </h2>
          <p className="text-red-700">
            You don't have permission to manage team members.
          </p>
          <Link
            to="/settings"
            className="mt-4 inline-block text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Settings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          to="/settings"
          className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back to Settings
        </Link>
        
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Team Management</h1>
            <p className="text-gray-600 mt-1">
              Manage your team members and their permissions
            </p>
          </div>
          
          {organization && (
            <div className="text-right">
              <p className="text-sm text-gray-600">Seat Usage</p>
              <p className="text-2xl font-bold text-gray-900">
                {organization.subscription.seats.used}/{organization.subscription.seats.total}
              </p>
              <p className="text-xs text-gray-500">
                {availableSeats} seats available
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Action Bar */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex-1 flex items-center space-x-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="doctor">Doctor</option>
              <option value="nurse">Nurse</option>
              <option value="receptionist">Receptionist</option>
            </select>
          </div>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors flex items-center"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </button>
            
            {canAddMoreUsers ? (
              <button
                onClick={() => setShowInviteModal(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add User
              </button>
            ) : (
              <div className="px-4 py-2 bg-gray-100 text-gray-500 rounded-md cursor-not-allowed">
                No seats available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Team Members Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading team members...</p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">
              {searchTerm || filterRole !== 'all' 
                ? 'No team members found matching your criteria' 
                : 'No team members yet'}
            </p>
            {canAddMoreUsers && !searchTerm && filterRole === 'all' && (
              <button
                onClick={() => setShowInviteModal(true)}
                className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
              >
                Add your first user →
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Team Member
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Permissions
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="relative px-6 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredMembers.map((member) => (
                  <tr key={member._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-gray-600 font-medium">
                              {member.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {member.name}
                            {member._id === currentUser._id && (
                              <span className="ml-2 text-xs text-gray-500">(You)</span>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        getRoleBadgeColor(member.organizationInfo?.organizationRole || member.role)
                      }`}>
                        {member.organizationInfo?.organizationRole === 'super_admin' && (
                          <Crown className="h-3 w-3 mr-1" />
                        )}
                        {(member.organizationInfo?.organizationRole || member.role).replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium">
                        {getStatusBadge(member.userStatus, member.isActive)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {member.organizationInfo?.permissions?.slice(0, 3).map((permission) => (
                          <span
                            key={permission}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700"
                          >
                            {permission.replace('_', ' ')}
                          </span>
                        ))}
                        {member.organizationInfo?.permissions?.length > 3 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                            +{member.organizationInfo.permissions.length - 3} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.organizationInfo?.joinedAt
                        ? new Date(member.organizationInfo.joinedAt).toLocaleDateString('en-IN')
                        : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {member._id !== currentUser._id && isOrganizationAdmin && (
                        <div className="relative">
                          <button
                            onClick={() => setShowActionMenu(
                              showActionMenu === member._id ? null : member._id
                            )}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <MoreVertical className="h-5 w-5" />
                          </button>
                          
                          {showActionMenu === member._id && (
                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border">
                              <div className="py-1">
                                <button
                                  onClick={() => {
                                    setSelectedMember(member);
                                    setShowPermissionsModal(true);
                                    setShowActionMenu(null);
                                  }}
                                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                                >
                                  <Settings className="h-4 w-4 mr-2" />
                                  Edit Permissions
                                </button>
                                
                                {/* Status Change Options */}
                                {member.userStatus !== 'active' && (
                                  <button
                                    onClick={() => {
                                      handleStatusChange(member._id, 'active');
                                      setShowActionMenu(null);
                                    }}
                                    className="flex items-center px-4 py-2 text-sm text-green-600 hover:bg-green-50 w-full text-left"
                                  >
                                    <UserPlus className="h-4 w-4 mr-2" />
                                    Mark as Active
                                  </button>
                                )}
                                
                                {member.userStatus === 'active' && (
                                  <button
                                    onClick={() => {
                                      handleStatusChange(member._id, 'inactive');
                                      setShowActionMenu(null);
                                    }}
                                    className="flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                                  >
                                    <X className="h-4 w-4 mr-2" />
                                    Mark as Inactive
                                  </button>
                                )}
                                {member.organizationInfo?.invitationStatus === 'pending' && (
                                  <button
                                    onClick={() => {
                                      // Resend invitation
                                      setShowActionMenu(null);
                                    }}
                                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                                  >
                                    <Mail className="h-4 w-4 mr-2" />
                                    Resend Invitation
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    handleRemoveUser(member._id);
                                    setShowActionMenu(null);
                                  }}
                                  className="flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Remove User
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      <AnimatePresence>
        {showInviteModal && (
          <InviteTeamMemberModal
            onClose={() => setShowInviteModal(false)}
            onInvite={handleInviteUser}
            organization={organization}
            currentUser={currentUser}
          />
        )}
      </AnimatePresence>

      {/* Edit Permissions Modal */}
      <AnimatePresence>
        {showPermissionsModal && selectedMember && (
          <EditPermissionsModal
            member={selectedMember}
            onClose={() => {
              setShowPermissionsModal(false);
              setSelectedMember(null);
            }}
            onUpdate={handleUpdatePermissions}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Add User Modal Component
const InviteTeamMemberModal = ({ onClose, onInvite, organization, currentUser }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'doctor',
    temporaryPassword: '',
    permissions: []
  });

  const rolePermissions = {
    super_admin: [
      'user_management', 'billing_management', 'settings_management',
      'patient_management', 'appointment_management', 'ai_features', 'analytics_view'
    ],
    admin: [
      'user_management', 'settings_management', 'patient_management',
      'appointment_management', 'ai_features', 'analytics_view'
    ],
    doctor: ['patient_management', 'appointment_management', 'ai_features'],
    nurse: ['patient_management', 'appointment_management'],
    receptionist: ['appointment_management']
  };

  const generateTemporaryPassword = () => {
    const length = 8;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  };

  useEffect(() => {
    // Set default permissions based on role
    setFormData(prev => ({
      ...prev,
      permissions: rolePermissions[prev.role] || []
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.role]);

  useEffect(() => {
    // Auto-generate temporary password when component mounts
    setFormData(prev => ({
      ...prev,
      temporaryPassword: generateTemporaryPassword()
    }));
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.temporaryPassword) {
      toast.error('Please fill all required fields');
      return;
    }

    if (formData.temporaryPassword.length < 6) {
      toast.error('Temporary password must be at least 6 characters long');
      return;
    }
    
    onInvite(formData);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            Add User
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder="Dr. John Doe"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder="doctor@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Temporary Password *
              </label>
              <input
                type="password"
                value={formData.temporaryPassword}
                onChange={(e) => setFormData({ ...formData, temporaryPassword: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                placeholder="Minimum 6 characters"
                minLength={6}
              />
              <p className="mt-1 text-xs text-gray-500">
                User will be required to change this password on first login
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role *
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="doctor">Doctor</option>
                <option value="nurse">Nurse</option>
                <option value="receptionist">Receptionist</option>
                <option value="admin">Admin</option>
                {organization?.createdBy === currentUser?._id && (
                  <option value="super_admin">Super Admin</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permissions
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {Object.entries({
                  'user_management': 'User Management',
                  'billing_management': 'Billing Management',
                  'settings_management': 'Settings Management',
                  'patient_management': 'Patient Management',
                  'appointment_management': 'Appointment Management',
                  'ai_features': 'AI Features',
                  'analytics_view': 'View Analytics'
                }).map(([key, label]) => (
                  <label key={key} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.permissions.includes(key)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormData({
                            ...formData,
                            permissions: [...formData.permissions, key]
                          });
                        } else {
                          setFormData({
                            ...formData,
                            permissions: formData.permissions.filter(p => p !== key)
                          });
                        }
                      }}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              The user will be created with the temporary password above. 
              They will be required to change their password during their first login.
            </p>
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Add User
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Edit Permissions Modal Component
const EditPermissionsModal = ({ member, onClose, onUpdate }) => {
  const [permissions, setPermissions] = useState(member.organizationInfo?.permissions || []);
  const [role, setRole] = useState(member.organizationInfo?.organizationRole || member.role);
  const [isLoading, setIsLoading] = useState(false);

  const rolePermissions = {
    super_admin: [
      'user_management', 'billing_management', 'settings_management',
      'patient_management', 'appointment_management', 'ai_features', 'analytics_view'
    ],
    admin: [
      'user_management', 'settings_management', 'patient_management',
      'appointment_management', 'ai_features', 'analytics_view'
    ],
    doctor: ['patient_management', 'appointment_management', 'ai_features'],
    nurse: ['patient_management', 'appointment_management'],
    receptionist: ['appointment_management']
  };

  const allPermissions = {
    'user_management': 'User Management',
    'billing_management': 'Billing Management',
    'settings_management': 'Settings Management',
    'patient_management': 'Patient Management',
    'appointment_management': 'Appointment Management',
    'ai_features': 'AI Features',
    'analytics_view': 'View Analytics'
  };

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setPermissions(rolePermissions[newRole] || []);
  };

  const handlePermissionToggle = (permission) => {
    setPermissions(prev => 
      prev.includes(permission)
        ? prev.filter(p => p !== permission)
        : [...prev, permission]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      await onUpdate(member._id, permissions, role);
      onClose();
    } catch (error) {
      console.error('Failed to update permissions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            Edit Permissions
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Info */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <div className="h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">
                {member.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">{member.name}</p>
              <p className="text-xs text-gray-600">{member.email}</p>
              <p className="text-xs text-blue-600 capitalize">
                {(member.organizationInfo?.organizationRole || member.role).replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Organization Role
              </label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="doctor">Doctor</option>
                <option value="nurse">Nurse</option>
                <option value="receptionist">Receptionist</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>

            {/* Permissions */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permissions
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-md p-3">
                {Object.entries(allPermissions).map(([key, label]) => (
                  <label key={key} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={permissions.includes(key)}
                      onChange={() => handlePermissionToggle(key)}
                      className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Changing the role will reset permissions to default for that role.
              </p>
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Updating...
                </>
              ) : (
                'Update Permissions'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default TeamManagement;
