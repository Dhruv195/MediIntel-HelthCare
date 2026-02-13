// DEPRECATED: This component has been replaced by UnifiedAppointments.js
// Keeping for reference until migration is confirmed complete
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  Calendar, 
  Clock, 
  Plus,
  Search,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import appointmentService from '../../services/appointmentService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const Appointments = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState({
    current: 1,
    limit: 10,
    total: 0,
    pages: 1
  });

  useEffect(() => {
    fetchAppointments();
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError(null);

      let params = {
        page: pagination.current,
        limit: pagination.limit
      };

      // Add status filter based on active tab
      if (activeTab === 'upcoming') {
        params.status = 'scheduled,confirmed';
        params.startDate = new Date().toISOString();
      } else if (activeTab === 'past') {
        params.endDate = new Date().toISOString();
      } else if (activeTab === 'cancelled') {
        params.status = 'cancelled';
      }

      const response = await appointmentService.getAppointments(params);
      setAppointments(response.appointments || []);
      setPagination(response.pagination || pagination);
    } catch (err) {
      console.error('Failed to fetch appointments:', err);
      setError('Failed to load appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      await appointmentService.cancelAppointment(appointmentId, 'Cancelled by patient');
      await fetchAppointments();
    } catch (err) {
      console.error('Failed to cancel appointment:', err);
      alert('Failed to cancel appointment. Please try again.');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'scheduled':
        return <Clock className="h-4 w-4 text-blue-600" />;
      case 'confirmed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-gray-600" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'no-show':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'status-scheduled';
      case 'confirmed':
        return 'status-confirmed';
      case 'completed':
        return 'status-completed';
      case 'cancelled':
        return 'status-cancelled';
      case 'no-show':
        return 'status-pending';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const filteredAppointments = appointments.filter(appointment => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    const doctorName = appointment.doctorId?.name?.toLowerCase() || '';
    const patientName = appointment.patientId?.name?.toLowerCase() || '';
    const symptoms = appointment.symptoms?.toLowerCase() || '';
    const type = appointment.type?.toLowerCase() || '';
    
    if (user?.role === 'doctor') {
      return patientName.includes(searchLower) || 
             symptoms.includes(searchLower) || 
             type.includes(searchLower);
    } else {
      return doctorName.includes(searchLower) || 
             symptoms.includes(searchLower) || 
             type.includes(searchLower);
    }
  });

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-gray-600 mt-1">Manage your medical appointments</p>
        </div>
        <button
          onClick={() => navigate('/appointments/book')}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus className="h-5 w-5" />
          Book Appointment
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {['upcoming', 'past', 'cancelled', 'all'].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setPagination({ ...pagination, current: 1 });
              }}
              className={`py-2 px-1 border-b-2 font-medium text-sm capitalize transition-colors ${
                activeTab === tab
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          placeholder={user?.role === 'doctor' 
            ? "Search by patient name, symptoms, or type..." 
            : "Search by doctor name, symptoms, or type..."
          }
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      {/* Appointments List */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <LoadingSpinner />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button onClick={fetchAppointments} className="btn btn-primary">
            Retry
          </button>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">
            {searchTerm 
              ? 'No appointments found matching your search.' 
              : `No ${activeTab === 'all' ? '' : activeTab} appointments found.`}
          </p>
          {activeTab === 'upcoming' && !searchTerm && (
            <button
              onClick={() => navigate('/appointments/book')}
              className="btn btn-primary"
            >
              Book Your First Appointment
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAppointments.map((appointment) => (
            <motion.div
              key={appointment._id}
              className="card hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/appointments/${appointment._id}`)}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(appointment.status)}
                    <h3 className="font-semibold text-gray-900">
                      {user?.role === 'doctor' 
                        ? appointment.patientId?.name || 'Unknown Patient'
                        : `Dr. ${appointment.doctorId?.name || 'Unknown'}`
                      }
                    </h3>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(appointment.status)}`}>
                      {appointment.status}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar className="h-4 w-4" />
                      {new Date(appointment.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Clock className="h-4 w-4" />
                      {new Date(appointment.date).toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </div>
                  </div>

                  {appointment.symptoms && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      Symptoms: {appointment.symptoms}
                    </p>
                  )}

                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-sm text-gray-500">
                      Type: {appointment.type?.replace('-', ' ')}
                    </span>
                    <span className="text-sm text-gray-500">
                      Duration: {appointment.duration} mins
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-4">
                  {appointment.status === 'scheduled' && user?.role === 'patient' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCancelAppointment(appointment._id);
                      }}
                      className="btn btn-sm btn-outline-danger"
                    >
                      Cancel
                    </button>
                  )}
                  <ChevronRight className="h-5 w-5 text-gray-400" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-6">
          <button
            onClick={() => setPagination({ ...pagination, current: pagination.current - 1 })}
            disabled={pagination.current === 1}
            className="btn btn-sm btn-outline"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.current} of {pagination.pages}
          </span>
          <button
            onClick={() => setPagination({ ...pagination, current: pagination.current + 1 })}
            disabled={pagination.current === pagination.pages}
            className="btn btn-sm btn-outline"
          >
            Next
          </button>
        </div>
      )}
    </motion.div>
  );
};

export default Appointments;