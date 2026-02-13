import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Clock, CheckCircle, UserCheck, AlertCircle, RefreshCw,
  Phone, ChevronRight, Stethoscope, Activity, Timer, Search,
  Eye, UserPlus, Edit3, Calendar, MapPin, Filter,
  Bell, MessageSquare, FileText, Plus, Minus
} from 'lucide-react';
import toast from 'react-hot-toast';
import visitService from '../../services/visitService';
import userService from '../../services/userService';
import { useSelector } from 'react-redux';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const ReceptionistQueueManager = () => {
  const { user } = useSelector(state => state.auth);
  const [allQueues, setAllQueues] = useState({});
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctors, setSelectedDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all, waiting, with_doctor, completed
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const refreshIntervalRef = useRef(null);

  // Queue statistics
  const [queueStats, setQueueStats] = useState({
    totalPatients: 0,
    totalWaiting: 0,
    totalWithDoctor: 0,
    totalCompleted: 0,
    avgWaitTime: 0,
    busiestDoctor: null
  });

  useEffect(() => {
    fetchDoctors();
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (doctors.length > 0) {
      setSelectedDoctors(doctors.map(d => d._id));
      fetchAllQueues();
      startAutoRefresh();
    }
  }, [doctors]);

  const fetchDoctors = async () => {
    try {
      // Get all doctors in the organization
      const clinicId = user.organizationInfo?.organizationId || user._id;
      const response = await userService.getOrganizationMembers(clinicId);
      const doctorList = response.members.filter(member => 
        member.role === 'doctor' && member.isActive
      );
      setDoctors(doctorList);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      toast.error('Failed to load doctors');
    }
  };

  const fetchAllQueues = async () => {
    try {
      setRefreshing(true);
      const queuePromises = selectedDoctors.map(async (doctorId) => {
        try {
          const queueData = await visitService.getTodayQueue(doctorId);
          return { doctorId, queue: queueData };
        } catch (error) {
          console.error(`Error fetching queue for doctor ${doctorId}:`, error);
          return { doctorId, queue: { current: null, waiting: [], completed: [], stats: {} } };
        }
      });

      const results = await Promise.all(queuePromises);
      const queuesData = {};
      
      results.forEach(({ doctorId, queue }) => {
        queuesData[doctorId] = queue;
      });

      setAllQueues(queuesData);
      calculateOverallStats(queuesData);
    } catch (error) {
      console.error('Error fetching queues:', error);
      toast.error('Failed to refresh queues');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const calculateOverallStats = (queuesData) => {
    let totalPatients = 0;
    let totalWaiting = 0;
    let totalWithDoctor = 0;
    let totalCompleted = 0;
    let totalWaitTime = 0;
    let completedCount = 0;
    let busiestDoctor = null;
    let maxPatients = 0;

    Object.entries(queuesData).forEach(([doctorId, queue]) => {
      const doctor = doctors.find(d => d._id === doctorId);
      const queueTotal = (queue.waiting?.length || 0) + (queue.current ? 1 : 0) + (queue.completed?.length || 0);
      
      totalPatients += queueTotal;
      totalWaiting += queue.waiting?.length || 0;
      totalWithDoctor += queue.current ? 1 : 0;
      totalCompleted += queue.completed?.length || 0;

      if (queue.stats?.avgWaitTime) {
        totalWaitTime += queue.stats.avgWaitTime * (queue.completed?.length || 0);
        completedCount += queue.completed?.length || 0;
      }

      if (queueTotal > maxPatients) {
        maxPatients = queueTotal;
        busiestDoctor = doctor;
      }
    });

    setQueueStats({
      totalPatients,
      totalWaiting,
      totalWithDoctor,
      totalCompleted,
      avgWaitTime: completedCount > 0 ? Math.round(totalWaitTime / completedCount) : 0,
      busiestDoctor
    });
  };

  const startAutoRefresh = () => {
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
    }
    refreshIntervalRef.current = setInterval(fetchAllQueues, 30000); // Refresh every 30 seconds
  };

  const handleDoctorToggle = (doctorId) => {
    setSelectedDoctors(prev => {
      const updated = prev.includes(doctorId) 
        ? prev.filter(id => id !== doctorId)
        : [...prev, doctorId];
      return updated;
    });
  };

  const handlePatientAction = async (patientId, action, doctorId) => {
    try {
      await visitService.updateVisitStatus(patientId, { status: action });
      toast.success(`Patient ${action === 'with_doctor' ? 'called' : action}`);
      fetchAllQueues();
    } catch (error) {
      console.error('Patient action error:', error);
      toast.error(`Failed to ${action} patient`);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'waiting': return 'bg-yellow-100 text-yellow-800';
      case 'with_doctor': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (urgency) => {
    switch (urgency) {
      case 'urgent': return 'border-l-4 border-red-500';
      case 'high': return 'border-l-4 border-orange-500';
      case 'normal': return 'border-l-4 border-green-500';
      default: return 'border-l-4 border-gray-300';
    }
  };

  const filterPatients = (patients, status) => {
    if (!patients) return [];
    
    let filtered = patients;
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter(p => p.queueStatus === filterStatus);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.patient?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.patient?.phone?.includes(searchTerm) ||
        p.tokenNumber?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Queue Management</h1>
              <p className="text-gray-600 mt-1">Manage all doctors' queues from one dashboard</p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={fetchAllQueues}
                disabled={refreshing}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Total Patients</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.totalPatients}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-yellow-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Waiting</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.totalWaiting}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <UserCheck className="h-8 w-8 text-green-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">With Doctor</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.totalWithDoctor}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.totalCompleted}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <Timer className="h-8 w-8 text-purple-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600">Avg Wait</p>
                <p className="text-2xl font-bold text-gray-900">{queueStats.avgWaitTime}m</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search patients..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <select
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="waiting">Waiting</option>
                <option value="with_doctor">With Doctor</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Doctors:</span>
              <div className="flex flex-wrap gap-2">
                {doctors.map(doctor => (
                  <button
                    key={doctor._id}
                    onClick={() => handleDoctorToggle(doctor._id)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      selectedDoctors.includes(doctor._id)
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    Dr. {doctor.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Queue Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {selectedDoctors.map(doctorId => {
            const doctor = doctors.find(d => d._id === doctorId);
            const queue = allQueues[doctorId] || { current: null, waiting: [], completed: [] };
            
            if (!doctor) return null;

            const allPatients = [
              ...(queue.current ? [queue.current] : []),
              ...(queue.waiting || []),
              ...(queue.completed || [])
            ];

            const filteredPatients = filterPatients(allPatients);

            return (
              <motion.div
                key={doctorId}
                layout
                className="bg-white rounded-lg shadow-sm border border-gray-200"
              >
                {/* Doctor Header */}
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Stethoscope className="h-6 w-6 text-blue-600" />
                      </div>
                      <div className="ml-3">
                        <h3 className="text-lg font-semibold text-gray-900">Dr. {doctor.name}</h3>
                        <p className="text-sm text-gray-600">
                          {doctor.professionalInfo?.specializations?.primary || 'General Medicine'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Total Today</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {(queue.waiting?.length || 0) + (queue.current ? 1 : 0) + (queue.completed?.length || 0)}
                      </p>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="mt-4 grid grid-cols-3 gap-4">
                    <div className="text-center p-2 bg-yellow-50 rounded-lg">
                      <p className="text-lg font-semibold text-yellow-800">{queue.waiting?.length || 0}</p>
                      <p className="text-xs text-yellow-600">Waiting</p>
                    </div>
                    <div className="text-center p-2 bg-green-50 rounded-lg">
                      <p className="text-lg font-semibold text-green-800">{queue.current ? 1 : 0}</p>
                      <p className="text-xs text-green-600">Current</p>
                    </div>
                    <div className="text-center p-2 bg-blue-50 rounded-lg">
                      <p className="text-lg font-semibold text-blue-800">{queue.completed?.length || 0}</p>
                      <p className="text-xs text-blue-600">Done</p>
                    </div>
                  </div>
                </div>

                {/* Patients List */}
                <div className="p-4 max-h-96 overflow-y-auto">
                  {filteredPatients.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No patients found</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredPatients.map(visit => (
                        <motion.div
                          key={visit._id}
                          layout
                          className={`p-3 border rounded-lg ${getPriorityColor(visit.urgency)} ${
                            visit.queueStatus === 'with_doctor' ? 'bg-green-50 border-green-200' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <span className="font-medium text-gray-900">
                                  {visit.patient?.name || 'Unknown Patient'}
                                </span>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(visit.queueStatus)}`}>
                                  {visit.queueStatus.replace('_', ' ')}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center space-x-4 text-sm text-gray-600">
                                <span>Token: {visit.tokenNumber}</span>
                                <span>{visit.patient?.phone}</span>
                                {visit.waitingTime && (
                                  <span>Wait: {visit.waitingTime}m</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => {
                                  setSelectedPatient(visit);
                                  setSelectedDoctor(doctor);
                                  setShowPatientModal(true);
                                }}
                                className="p-1 text-gray-400 hover:text-gray-600"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              {visit.queueStatus === 'waiting' && (
                                <button
                                  onClick={() => handlePatientAction(visit._id, 'with_doctor', doctorId)}
                                  className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs hover:bg-green-200"
                                >
                                  Call
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Patient Details Modal */}
        <AnimatePresence>
          {showPatientModal && selectedPatient && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
              onClick={() => setShowPatientModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-gray-900">Patient Details</h3>
                    <button
                      onClick={() => setShowPatientModal(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                
                <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Patient Information</h4>
                      <div className="space-y-2 text-sm">
                        <p><strong>Name:</strong> {selectedPatient.patient?.name}</p>
                        <p><strong>Phone:</strong> {selectedPatient.patient?.phone}</p>
                        <p><strong>Age:</strong> {selectedPatient.patient?.age}</p>
                        <p><strong>Gender:</strong> {selectedPatient.patient?.gender}</p>
                        <p><strong>Token:</strong> {selectedPatient.tokenNumber}</p>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3">Visit Information</h4>
                      <div className="space-y-2 text-sm">
                        <p><strong>Doctor:</strong> Dr. {selectedDoctor?.name}</p>
                        <p><strong>Status:</strong> 
                          <span className={`ml-2 px-2 py-1 rounded-full text-xs ${getStatusColor(selectedPatient.queueStatus)}`}>
                            {selectedPatient.queueStatus.replace('_', ' ')}
                          </span>
                        </p>
                        <p><strong>Visit Type:</strong> {selectedPatient.visitType}</p>
                        <p><strong>Date:</strong> {new Date(selectedPatient.visitDate).toLocaleDateString()}</p>
                        {selectedPatient.waitingTime && (
                          <p><strong>Wait Time:</strong> {selectedPatient.waitingTime} minutes</p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {selectedPatient.chiefComplaint && (
                    <div className="mt-6">
                      <h4 className="font-medium text-gray-900 mb-3">Chief Complaint</h4>
                      <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                        {selectedPatient.chiefComplaint}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ReceptionistQueueManager;
