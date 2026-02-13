import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { 
  Users, CreditCard, TrendingUp, Calendar,
  UserPlus, Settings, DollarSign, Activity,
  Search, Download
} from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { selectUser } from '../../store/slices/authSlice';
import organizationService from '../../services/organizationService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import InviteUserModal from '../../components/Organization/InviteUserModal';

const OrganizationDashboard = () => {
  const user = useSelector(selectUser);
  const [isLoading, setIsLoading] = useState(true);
  const [organization, setOrganization] = useState(null);
  const [stats, setStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    loadOrganizationData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadOrganizationData = async () => {
    try {
      setIsLoading(true);
      
      if (!user?.organizationInfo?.organizationId) {
        throw new Error('No organization found');
      }

      // Handle both string and object cases for organizationId
      const organizationId = typeof user.organizationInfo.organizationId === 'string' 
        ? user.organizationInfo.organizationId 
        : user.organizationInfo.organizationId?._id || user.organizationInfo.organizationId?.toString();
      
      // Load organization data, members, and analytics in parallel
      const [orgData, membersData, analyticsData] = await Promise.all([
        organizationService.getOrganization(organizationId),
        organizationService.getOrganizationMembers(organizationId),
        organizationService.getOrganizationAnalytics(organizationId)
      ]);
      
      setOrganization(orgData);
      setMembers(membersData);
      
      // Set stats from analytics
      setStats({
        totalAppointments: analyticsData.totalAppointments || 0,
        appointmentsThisMonth: analyticsData.appointmentsThisMonth || 0,
        totalRevenue: analyticsData.totalRevenue || 0,
        revenueThisMonth: analyticsData.revenueThisMonth || 0,
        totalDoctors: analyticsData.totalDoctors || 0,
        averageRating: analyticsData.averageRating || 0,
        doctorAnalytics: analyticsData.doctorAnalytics || []
      });

    } catch (error) {
      toast.error('Failed to load organization data');
      console.error('Load organization error:', error);
      
      // Set default values on error
      setOrganization(null);
      setStats({
        totalAppointments: 0,
        appointmentsThisMonth: 0,
        totalRevenue: 0,
        revenueThisMonth: 0,
        totalDoctors: 0,
        averageRating: 0,
        doctorAnalytics: []
      });
      setMembers([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInviteUser = async (inviteData) => {
    try {
      if (!user?.organizationInfo?.organizationId) {
        throw new Error('No organization found');
      }
      
      // Handle both string and object cases for organizationId
      const organizationId = typeof user.organizationInfo.organizationId === 'string' 
        ? user.organizationInfo.organizationId 
        : user.organizationInfo.organizationId?._id || user.organizationInfo.organizationId?.toString();
      
      await organizationService.inviteUser(organizationId, inviteData);
      toast.success('User invited successfully');
      setShowInviteModal(false);
      
      // Reload members
      loadOrganizationData();
    } catch (error) {
      toast.error(error.error || 'Failed to invite user');
    }
  };

  const handleViewMemberDetails = (member) => {
    setSelectedMember(member);
    setShowMemberModal(true);
  };

  const handleCloseMemberModal = () => {
    setShowMemberModal(false);
    setSelectedMember(null);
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

  const filteredMembers = members.filter(member => {
    const memberName = typeof member.name === 'string' ? member.name : `${member.name?.firstName || ''} ${member.name?.lastName || ''}`;
    const matchesSearch = 
      memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === 'all' || member.role === filterRole || member.organizationInfo?.organizationRole === filterRole;
    
    return matchesSearch && matchesRole;
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{organization?.name || organization?.displayName || 'Organization'}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {organization?.type?.replace('_', ' ').charAt(0).toUpperCase() + organization?.type?.slice(1) || 'Organization'} • 
              Member since {organization?.createdAt ? new Date(organization.createdAt).toLocaleDateString() : 'N/A'}
            </p>
          </div>
          
          <div className="flex space-x-3">
            <Link
              to="/organization/settings"
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Link>
            <button
              onClick={() => setShowInviteModal(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Invite User
            </button>
          </div>
        </div>

        {/* Subscription Info */}
        <div className="mt-6 bg-indigo-50 rounded-lg p-4">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-indigo-900">
                {organization?.subscription?.plan ? 
                  organization.subscription.plan.charAt(0).toUpperCase() + organization.subscription.plan.slice(1) : 
                  'Free'
                } Plan
              </p>
              <p className="text-sm text-indigo-700">
                {organization?.subscription?.seats?.used || 0} of {organization?.subscription?.seats?.total || 1} seats used
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-indigo-700">Status</p>
              <p className="text-sm font-medium text-indigo-900">
                {organization?.subscription?.status ? 
                  organization.subscription.status.charAt(0).toUpperCase() + organization.subscription.status.slice(1) : 
                  'Active'
                }
              </p>
            </div>
          </div>
          <div className="mt-3">
            <div className="w-full bg-indigo-200 rounded-full h-2">
              <div 
                className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((organization?.subscription?.seats?.used || 0) / (organization?.subscription?.seats?.total || 1)) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Appointments</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats?.totalAppointments.toLocaleString()}</p>
              <p className="mt-1 text-sm text-green-600">
                +{stats?.appointmentsThisMonth} this month
              </p>
            </div>
            <Calendar className="w-12 h-12 text-indigo-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">₹{stats?.totalRevenue.toLocaleString()}</p>
              <p className="mt-1 text-sm text-green-600">
                +₹{stats?.revenueThisMonth.toLocaleString()} this month
              </p>
            </div>
            <DollarSign className="w-12 h-12 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Patients</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats?.activePatients}</p>
              <p className="mt-1 text-sm text-green-600">
                +{stats?.newPatientsThisMonth} new this month
              </p>
            </div>
            <Users className="w-12 h-12 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Performance</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">{stats?.completionRate}%</p>
              <p className="mt-1 text-sm text-gray-600">
                ⭐ {stats?.averageRating} rating
              </p>
            </div>
            <Activity className="w-12 h-12 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Team Members */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-medium text-gray-900">Team Members</h2>
            
            <div className="flex space-x-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search members..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-indigo-500 focus:border-indigo-500"
                />
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              </div>
              
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="all">All Roles</option>
                <option value="doctor">Doctors</option>
                <option value="nurse">Nurses</option>
                <option value="receptionist">Receptionists</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Joined
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Performance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Active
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
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-indigo-500 flex items-center justify-center">
                          <span className="text-white font-medium">
                            {typeof member.name === 'string' ? 
                              member.name.split(' ').map(n => n[0]).join('') : 
                              `${member.name?.firstName?.[0] || ''}${member.name?.lastName?.[0] || ''}`
                            }
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {typeof member.name === 'string' ? member.name : `${member.name?.firstName || ''} ${member.name?.lastName || ''}`}
                        </div>
                        <div className="text-sm text-gray-500">{member.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800">
                      {member.role || 'Member'}
                    </span>
                    {(member.organizationInfo?.organizationRole === 'super_admin' || member.organizationRole === 'owner') && (
                      <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        Owner
                      </span>
                    )}
                    {member.organizationInfo?.organizationRole === 'admin' && (
                      <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-purple-100 text-purple-800">
                        Admin
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {member.joinedAt || member.organizationInfo?.joinedAt ? 
                      new Date(member.joinedAt || member.organizationInfo.joinedAt).toLocaleDateString() : 
                      'N/A'
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {member.analytics?.totalAppointments || member.stats?.appointments || 0} appointments
                    </div>
                    {(member.analytics?.totalRevenue || member.stats?.revenue || 0) > 0 && (
                      <div className="text-sm text-gray-500">
                        ₹{(member.analytics?.totalRevenue || member.stats?.revenue || 0).toLocaleString()} revenue
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {member.lastLogin ? 
                      new Date(member.lastLogin).toLocaleDateString() === new Date().toLocaleDateString() ?
                        'Today' : new Date(member.lastLogin).toLocaleDateString()
                      : 'Never'
                    }
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button 
                      onClick={() => handleViewMemberDetails(member)}
                      className="text-indigo-600 hover:text-indigo-900"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/analytics"
          className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow duration-200"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">View Analytics</h3>
              <p className="mt-1 text-sm text-gray-500">
                Detailed performance metrics
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-indigo-600" />
          </div>
        </Link>

        <Link
          to="/organization/billing"
          className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow duration-200"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Manage Billing</h3>
              <p className="mt-1 text-sm text-gray-500">
                Subscription & payments
              </p>
            </div>
            <CreditCard className="w-8 h-8 text-green-600" />
          </div>
        </Link>

        <button
          onClick={handleExportCSV}
          className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow duration-200 text-left"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Export Team Data</h3>
              <p className="mt-1 text-sm text-gray-500">
                Download team members CSV
              </p>
            </div>
            <Download className="w-8 h-8 text-purple-600" />
          </div>
        </button>
      </div>
      
      {/* Invite User Modal */}
      <InviteUserModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onInvite={handleInviteUser}
        organizationId={typeof user?.organizationInfo?.organizationId === 'string' 
          ? user.organizationInfo.organizationId 
          : user?.organizationInfo?.organizationId?._id || user?.organizationInfo?.organizationId?.toString()}
      />

      {/* Member Details Modal */}
      {showMemberModal && selectedMember && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"></div>
            
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="w-full">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg leading-6 font-medium text-gray-900">
                        Member Details
                      </h3>
                      <button
                        onClick={handleCloseMemberModal}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        ✕
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0 h-12 w-12">
                          <div className="h-12 w-12 rounded-full bg-indigo-500 flex items-center justify-center">
                            <span className="text-white font-medium">
                              {typeof selectedMember.name === 'string' ? 
                                selectedMember.name.split(' ').map(n => n[0]).join('') : 
                                `${selectedMember.name?.firstName?.[0] || ''}${selectedMember.name?.lastName?.[0] || ''}`
                              }
                            </span>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-lg font-medium text-gray-900">
                            {typeof selectedMember.name === 'string' ? selectedMember.name : `${selectedMember.name?.firstName || ''} ${selectedMember.name?.lastName || ''}`}
                          </h4>
                          <p className="text-sm text-gray-500">{selectedMember.email}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-700">Role</p>
                          <p className="text-gray-600">{selectedMember.role || 'Member'}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">Organization Role</p>
                          <p className="text-gray-600">{selectedMember.organizationInfo?.organizationRole || 'N/A'}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">Joined</p>
                          <p className="text-gray-600">
                            {selectedMember.joinedAt || selectedMember.organizationInfo?.joinedAt ? 
                              new Date(selectedMember.joinedAt || selectedMember.organizationInfo.joinedAt).toLocaleDateString() : 
                              'N/A'
                            }
                          </p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">Last Login</p>
                          <p className="text-gray-600">
                            {selectedMember.lastLogin ? 
                              new Date(selectedMember.lastLogin).toLocaleDateString() === new Date().toLocaleDateString() ?
                                'Today' : new Date(selectedMember.lastLogin).toLocaleDateString()
                              : 'Never'
                            }
                          </p>
                        </div>
                      </div>
                      
                      {selectedMember.professionalInfo && (
                        <div className="border-t pt-4">
                          <h5 className="font-medium text-gray-700 mb-2">Professional Information</h5>
                          <div className="grid grid-cols-1 gap-2 text-sm">
                            {selectedMember.professionalInfo.specializations?.primary && (
                              <div>
                                <span className="font-medium">Specialization: </span>
                                <span className="text-gray-600">{selectedMember.professionalInfo.specializations.primary}</span>
                              </div>
                            )}
                            {selectedMember.professionalInfo.experience && (
                              <div>
                                <span className="font-medium">Experience: </span>
                                <span className="text-gray-600">{selectedMember.professionalInfo.experience} years</span>
                              </div>
                            )}
                            {selectedMember.professionalInfo.consultationFees && (
                              <div>
                                <span className="font-medium">Consultation Fees: </span>
                                <span className="text-gray-600">
                                  In-person: ₹{selectedMember.professionalInfo.consultationFees.inPerson || 'N/A'}, 
                                  Video: ₹{selectedMember.professionalInfo.consultationFees.video || 'N/A'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {selectedMember.analytics && (
                        <div className="border-t pt-4">
                          <h5 className="font-medium text-gray-700 mb-2">Performance</h5>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="font-medium text-gray-700">Appointments</p>
                              <p className="text-gray-600">{selectedMember.analytics.totalAppointments || 0}</p>
                            </div>
                            <div>
                              <p className="font-medium text-gray-700">Revenue</p>
                              <p className="text-gray-600">₹{(selectedMember.analytics.totalRevenue || 0).toLocaleString()}</p>
                            </div>
                            <div>
                              <p className="font-medium text-gray-700">Rating</p>
                              <p className="text-gray-600">⭐ {selectedMember.analytics.averageRating || 'N/A'}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  onClick={handleCloseMemberModal}
                  className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default OrganizationDashboard;