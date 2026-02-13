import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Calendar,
  Clock,
  User,
  AlertCircle,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Activity
} from 'lucide-react';
import appointmentService from '../../services/appointmentService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const AppointmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchAppointmentDetails();
  }, [id]);

  const fetchAppointmentDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await appointmentService.getAppointment(id);
      setAppointment(response.appointment || response);

    } catch (err) {
      console.error('Failed to fetch appointment details:', err);
      setError('Failed to load appointment details');
    } finally {
      setLoading(false);
    }
  };

  const updateAppointmentStatus = async (newStatus, reason = '') => {
    try {
      setUpdating(true);
      await appointmentService.updateAppointmentStatus(id, newStatus, reason);
      
      // Refresh appointment details
      await fetchAppointmentDetails();
      
    } catch (err) {
      console.error('Failed to update appointment status:', err);
      setError('Failed to update appointment status');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-orange-100 text-orange-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'scheduled': return 'bg-yellow-100 text-yellow-800';
      case 'in-progress': return 'bg-purple-100 text-purple-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'no-show': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error || !appointment) {
    return (
      <motion.div
        className="max-w-2xl mx-auto text-center py-12"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Appointment Not Found</h2>
        <p className="text-gray-600 mb-4">{error || 'The appointment you are looking for does not exist.'}</p>
        <button
          onClick={() => navigate('/appointments')}
          className="btn btn-primary"
        >
          Back to Appointments
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="max-w-4xl mx-auto space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/appointments')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Appointment Details</h1>
            <p className="text-gray-600">
              {new Date(appointment.date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>
        </div>

        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(appointment.status)}`}>
          {appointment.status?.replace('-', ' ').toUpperCase()}
        </span>
      </div>

      {/* Doctor Status Controls */}
      {user?.role === 'doctor' && appointment.status !== 'completed' && appointment.status !== 'cancelled' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Appointment Actions</h3>
          <div className="flex flex-wrap gap-3">
            {appointment.status === 'pending' && (
              <>
                <button
                  onClick={() => updateAppointmentStatus('scheduled')}
                  disabled={updating}
                  className="btn btn-primary"
                >
                  {updating ? 'Updating...' : 'Confirm & Schedule'}
                </button>
                <button
                  onClick={() => updateAppointmentStatus('cancelled', 'Doctor declined')}
                  disabled={updating}
                  className="btn btn-secondary"
                >
                  {updating ? 'Updating...' : 'Decline'}
                </button>
              </>
            )}
            {appointment.status === 'scheduled' && (
              <>
                <button
                  onClick={() => updateAppointmentStatus('completed')}
                  disabled={updating}
                  className="btn btn-primary"
                >
                  {updating ? 'Updating...' : 'Mark as Completed'}
                </button>
                <button
                  onClick={() => updateAppointmentStatus('cancelled', 'Doctor cancelled')}
                  disabled={updating}
                  className="btn btn-secondary"
                >
                  {updating ? 'Updating...' : 'Cancel Appointment'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Appointment Info */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Appointment Information</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <Calendar className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Date & Time</p>
                <p className="text-gray-600">
                  {new Date(appointment.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })} at {new Date(appointment.date).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Clock className="h-5 w-5 text-green-600 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Duration</p>
                <p className="text-gray-600">{appointment.duration || 30} minutes</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Activity className="h-5 w-5 text-purple-600 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">Type</p>
                <p className="text-gray-600">{appointment.type || 'Consultation'}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold">
                {user?.role === 'patient' 
                  ? (appointment.doctorId?.name?.charAt(0) || 'D')
                  : (appointment.patientId?.name?.charAt(0) || 'P')
                }
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {user?.role === 'patient' 
                    ? `Dr. ${appointment.doctorId?.name || 'Unknown Doctor'}`
                    : (appointment.patientId?.name || 'Unknown Patient')
                  }
                </h3>
                <p className="text-gray-600">
                  {user?.role === 'patient' 
                    ? appointment.doctorId?.email
                    : appointment.patientId?.email
                  }
                </p>
              </div>
            </div>
          </div>
        </div>

        {(appointment.symptoms || appointment.notes) && (
          <div className="mt-6 pt-6 border-t">
            {appointment.symptoms && (
              <div className="mb-4">
                <h3 className="font-medium text-gray-900 mb-2">Symptoms</h3>
                <p className="text-gray-600 whitespace-pre-line">{appointment.symptoms}</p>
              </div>
            )}
            
            {appointment.notes && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Notes</h3>
                <p className="text-gray-600 whitespace-pre-line">{appointment.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default AppointmentDetails;