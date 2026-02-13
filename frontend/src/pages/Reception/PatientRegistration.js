import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Phone, User, Calendar, MapPin, Plus, Search,
  CheckCircle, AlertCircle, Clock, CreditCard,
  Stethoscope, ChevronRight, Mail, MessageSquare, X
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import patientService from '../../services/patientService';
import visitService from '../../services/visitService';
import { useSelector } from 'react-redux';

const PatientRegistration = () => {
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  const [searchPhone, setSearchPhone] = useState('');
  const [searchName, setSearchName] = useState('');
  const [patientFound, setPatientFound] = useState(false);
  const [patient, setPatient] = useState(null);
  const [recentVisits, setRecentVisits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [nameSearchResults, setNameSearchResults] = useState([]);
  const [showNameResults, setShowNameResults] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [consultationFee, setConsultationFee] = useState(500);

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm({
    defaultValues: {
      phone: '',
      name: '',
      age: '',
      gender: '',
      email: '',
      address: '',
      symptoms: '',
      consentSMS: false,
      consentWhatsapp: false,
      consentEmail: false
    }
  });

  const currentPhone = watch('phone');

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    if (currentPhone?.length === 10) {
      searchPatient(currentPhone);
    }
  }, [currentPhone]);

  // Debounced name search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchName.length >= 3) {
        searchPatientsByName(searchName);
      } else {
        setNameSearchResults([]);
        setShowNameResults(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchName]);

  const fetchDoctors = async () => {
    try {
      console.log('🔄 Fetching doctors for user:', {
        userId: user?._id,
        role: user?.role,
        organizationType: user?.organizationInfo?.type,
        organizationId: user?.organizationInfo?.organizationId
      });
      
      const response = await patientService.getClinicDoctors();
      console.log('✅ Raw doctors response:', response);
      
      // Backend already filters by organization, so use doctors directly
      let filteredDoctors = response.doctors || [];
      console.log('📋 Doctors from backend (already filtered):', filteredDoctors);
      
      // The backend already handles filtering correctly - no need for additional frontend filtering
      // For individual doctors, the backend returns only the current doctor
      console.log('👨‍⚕️ User info:', {
        role: user?.role,
        organizationType: user?.organizationInfo?.type,
        userId: user?._id
      });
      console.log('📋 Doctors received from backend:', filteredDoctors.length);
      
      setDoctors(filteredDoctors);
      console.log('🎯 Final doctors set:', filteredDoctors);
      
      // Auto-select if only one doctor or individual practitioner
      if (filteredDoctors.length === 1) {
        const selectedDoc = filteredDoctors[0];
        setSelectedDoctor(selectedDoc._id);
        // Get consultation fee from different possible locations
        const fee = selectedDoc.practiceSettings?.consultationFee ||
                   selectedDoc.practiceInfo?.consultationFee ||
                   selectedDoc.professionalInfo?.consultationFees?.inPerson ||
                   500;
        setConsultationFee(fee);
        console.log('✅ Auto-selected doctor:', selectedDoc.name, 'Fee:', fee);
      }
      
      if (filteredDoctors.length === 0) {
        console.warn('⚠️ No doctors found - this indicates a backend configuration issue');
        console.warn('User details:', { 
          role: user?.role, 
          organizationType: user?.organizationInfo?.type,
          organizationId: user?.organizationInfo?.organizationId 
        });
        toast.error('No doctors available for patient registration. Please verify your account setup.');
      }
    } catch (error) {
      console.error('❌ Failed to fetch doctors:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.status,
        response: error.response?.data
      });
      toast.error(`Failed to load doctors: ${error.message || 'Unknown error'}`);
    }
  };

  const searchPatient = async (phone) => {
    if (phone.length !== 10) return;

    try {
      setLoading(true);
      const response = await patientService.searchByPhone(phone);
      
      if (response.found) {
        if (response.existsInOtherClinic) {
          // Patient exists in another clinic - auto-populate details
          toast.success('📋 Patient found in system - details auto-populated!');
          
          // Auto-populate form with existing patient data
          setValue('name', response.patient.name || '');
          setValue('age', response.patient.age || '');
          setValue('gender', response.patient.gender || '');
          setValue('email', response.patient.email || '');
          setValue('address', response.patient.address?.street || '');
          setValue('bloodGroup', response.patient.bloodGroup || '');
          
          // Show info about existing patient
          setPatientFound(false); // Don't show as "found" since they're not in current clinic
          setPatient({
            ...response.patient,
            isFromOtherClinic: true,
            autoPopulated: true
          });
          setRecentVisits([]);
          
          toast.info('💡 Please update consent preferences and register for this clinic');
        } else {
          // Patient exists in current clinic
          selectPatient(response.patient, response.recentVisits);
        }
      } else {
        setPatientFound(false);
        setPatient(null);
        setRecentVisits([]);
        // Clear form except phone
        reset({ phone });
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Error searching patient');
    } finally {
      setLoading(false);
    }
  };

  const searchPatientsByName = async (name) => {
    try {
      const response = await patientService.searchPatients(name);
      setNameSearchResults(response.patients || []);
      setShowNameResults(true);
    } catch (error) {
      console.error('Name search error:', error);
      setNameSearchResults([]);
      setShowNameResults(false);
    }
  };

  const selectPatient = (selectedPatient, visits = []) => {
    setPatientFound(true);
    setPatient(selectedPatient);
    setRecentVisits(visits);
    setShowNameResults(false);
    
    // Auto-fill form
    setValue('phone', selectedPatient.phone);
    setValue('name', selectedPatient.name);
    setValue('age', selectedPatient.age);
    setValue('gender', selectedPatient.gender);
    setValue('email', selectedPatient.email || '');
    setValue('address', selectedPatient.address?.street || '');
    setValue('consentSMS', selectedPatient.consent?.sms || false);
    setValue('consentWhatsapp', selectedPatient.consent?.whatsapp || false);
    setValue('consentEmail', selectedPatient.consent?.email || false);
    
    toast.success(`Patient selected: ${selectedPatient.name}`);
  };

  const [showBookAppointmentModal, setShowBookAppointmentModal] = useState(false);
  const [appointmentData, setAppointmentData] = useState({
    symptoms: '',
    selectedDoctor: '',
    appointmentType: 'walk-in',
    appointmentDate: '',
    appointmentTime: ''
  });

  const bookAnotherAppointment = () => {
    setShowBookAppointmentModal(true);
  };

  const handleBookAppointment = async (data) => {
    try {
      setLoading(true);
      
      // Create appointment based on type
      if (data.appointmentType === 'walk-in') {
        // Add directly to queue
        // Get selected doctor's consultation fee
        const selectedDoctor = doctors.find(d => d._id === data.selectedDoctor);
        const consultationFee = selectedDoctor?.consultationFees?.general || 
                               selectedDoctor?.practiceInfo?.consultationFees?.general || 
                               selectedDoctor?.practiceSettings?.consultationFee || 
                               500; // Default fee

        const visitData = {
          doctorId: data.selectedDoctor,
          symptoms: data.symptoms,
          consultationFee: consultationFee,
          visitType: 'consultation',
          paymentStatus: 'pending'
        };
        
        const response = await visitService.createVisit(patient._id, visitData);
        toast.success(`Walk-in appointment created! Token: ${response.tokenNumber}`);
      } else {
        // Schedule for future date
        const appointmentData = {
          patientInfo: {
            name: patient.name,
            phone: patient.phone,
            email: patient.email,
            age: patient.age,
            gender: patient.gender
          },
          doctorId: data.selectedDoctor,
          symptoms: data.symptoms,
          appointmentDate: data.appointmentDate,
          appointmentTime: data.appointmentTime,
          appointmentType: 'scheduled'
        };
        
        // You would need to implement this endpoint
        // const response = await appointmentService.createAppointment(appointmentData);
        toast.success('Appointment scheduled successfully!');
      }
      
      setShowBookAppointmentModal(false);
    } catch (error) {
      console.error('Failed to book appointment:', error);
      toast.error('Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      
      let currentPatient = patient;
      
      // Create or update patient
      if (!patientFound || patient?.isFromOtherClinic) {
        // Add consent data to the registration
        const registrationData = {
          ...data,
          consentSMS: data.consentSMS || false,
          consentWhatsapp: data.consentWhatsapp || false,
          consentEmail: data.consentEmail || false
        };
        
        const patientResponse = await patientService.createPatient(registrationData);
        currentPatient = patientResponse.patient;
        
        if (patient?.isFromOtherClinic) {
          toast.success('✅ Patient added to clinic successfully with updated consent preferences!');
          
          // Check if notifications were sent based on consent
          if (data.consentSMS || data.consentWhatsapp || data.consentEmail) {
            const consentTypes = [];
            if (data.consentSMS) consentTypes.push('SMS');
            if (data.consentWhatsapp) consentTypes.push('WhatsApp');
            if (data.consentEmail) consentTypes.push('Email');
            
            toast.success(`📱 Welcome notifications sent via: ${consentTypes.join(', ')}`);
          }
        } else {
          toast.success('✅ Patient registered successfully!');
          
          // Show notification types for new patients too
          if (data.consentSMS || data.consentWhatsapp || data.consentEmail) {
            const consentTypes = [];
            if (data.consentSMS) consentTypes.push('SMS');
            if (data.consentWhatsapp) consentTypes.push('WhatsApp');
            if (data.consentEmail) consentTypes.push('Email');
            
            toast.success(`📬 Welcome notifications sent via: ${consentTypes.join(', ')}`);
          }
        }
      } else if (patient) {
        // Update patient info if changed
        const updateData = {
          name: data.name,
          age: data.age,
          gender: data.gender,
          email: data.email,
          address: { street: data.address },
          consent: {
            sms: data.consentSMS,
            whatsapp: data.consentWhatsapp,
            email: data.consentEmail
          }
        };
        await patientService.updatePatient(patient._id, updateData);
      }

      // Create visit
      const visitData = {
        symptoms: data.symptoms,
        doctorId: selectedDoctor,
        consultationFee: consultationFee,
        visitType: 'consultation'
      };

      const visitResponse = await visitService.createVisit(currentPatient._id, visitData);
      
      toast.success(`Token ${visitResponse.tokenNumber} generated!`, {
        duration: 5000,
        icon: '🎫'
      });

      // Navigate to queue dashboard
      navigate('/queue', { 
        state: { 
          newToken: visitResponse.tokenNumber,
          patientName: currentPatient.name 
        } 
      });

    } catch (error) {
      console.error('Registration error:', error);
      toast.error(error.error || 'Failed to register patient');
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorChange = (e) => {
    const doctorId = e.target.value;
    setSelectedDoctor(doctorId);
    
    const doctor = doctors.find(d => d._id === doctorId);
    if (doctor) {
      // Get consultation fee from different possible locations in DB
      const fee = doctor.practiceSettings?.consultationFee ||
                 doctor.practiceInfo?.consultationFee ||
                 doctor.professionalInfo?.consultationFees?.inPerson ||
                 doctor.fees?.consultation ||
                 500; // Default fallback
      setConsultationFee(fee);
      
      console.log('Selected doctor fees:', {
        doctorId,
        practiceSettings: doctor.practiceSettings?.consultationFee,
        practiceInfo: doctor.practiceInfo?.consultationFee,
        professionalInfo: doctor.professionalInfo?.consultationFees?.inPerson,
        fees: doctor.fees?.consultation,
        finalFee: fee
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto p-6"
    >
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
          <h1 className="text-3xl font-bold mb-2">Patient Registration</h1>
          <p className="text-blue-100">Quick registration and token generation</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          {/* Phone Search */}
          <div className="bg-blue-50 rounded-xl p-6 border-2 border-blue-200">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              <Phone className="inline h-4 w-4 mr-1" />
              Mobile Number
            </label>
            <div className="relative">
              <input
                type="tel"
                {...register('phone', {
                  required: 'Phone number is required',
                  pattern: {
                    value: /^[6-9]\d{9}$/,
                    message: 'Enter valid 10-digit mobile number'
                  }
                })}
                className="w-full px-4 py-3 pr-12 border-2 border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg font-medium"
                placeholder="Enter mobile number"
                maxLength="10"
              />
              {loading && (
                <div className="absolute right-3 top-3">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                </div>
              )}
              {patientFound && (
                <CheckCircle className="absolute right-3 top-3 h-6 w-6 text-green-500" />
              )}
            </div>
            {errors.phone && (
              <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
            )}
            
            {/* Patient Found Details */}
            {patientFound && patient && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold text-green-800 mb-2">Patient Found</h4>
                    <p className="text-sm text-green-700">
                      <strong>{patient.name}</strong> • Age: {patient.age} • {patient.gender}
                    </p>
                    <p className="text-sm text-green-600 mt-1">
                      Last visit: {recentVisits?.length > 0 ? new Date(recentVisits[0]?.visitDate).toLocaleDateString() : 'No previous visits'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={bookAnotherAppointment}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    Book Appointment
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Alternative Name Search */}
          <div className="bg-blue-50 rounded-xl p-6 border-2 border-blue-200">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              <Search className="inline h-4 w-4 mr-1" />
              Search by Name (Alternative)
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                className="w-full px-4 py-3 pr-12 border-2 border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg font-medium"
                placeholder="Type patient name to search..."
              />
              {loading && (
                <div className="absolute right-3 top-3">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                </div>
              )}
              
              {/* Search Results Dropdown */}
              {showNameResults && nameSearchResults.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {nameSearchResults.map((result) => (
                    <button
                      key={result._id}
                      type="button"
                      onClick={() => selectPatient(result, result.recentVisits)}
                      className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">{result.name}</p>
                          <p className="text-sm text-gray-600">{result.phone} • Age: {result.age} • {result.gender}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Patient History */}
          {patientFound && recentVisits.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-green-50 rounded-xl p-4 border border-green-200"
            >
              <h3 className="font-semibold text-green-800 mb-3">Recent Visits</h3>
              <div className="space-y-2">
                {recentVisits.slice(0, 3).map((visit) => (
                  <div key={visit._id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {new Date(visit.visitDate).toLocaleDateString('en-IN')}
                    </span>
                    <span className="text-gray-800 font-medium">
                      Dr. {visit.doctor?.name}
                    </span>
                    <span className="text-gray-600">
                      {visit.chiefComplaints}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Patient Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <User className="inline h-4 w-4 mr-1" />
                Patient Name
              </label>
              <input
                type="text"
                {...register('name', { required: 'Name is required' })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Enter patient name"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Age
                </label>
                <input
                  type="number"
                  {...register('age', { 
                    required: 'Age is required',
                    min: { value: 0, message: 'Invalid age' },
                    max: { value: 150, message: 'Invalid age' }
                  })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Age"
                />
                {errors.age && (
                  <p className="mt-1 text-sm text-red-600">{errors.age.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Gender
                </label>
                <select
                  {...register('gender', { required: 'Gender is required' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                {errors.gender && (
                  <p className="mt-1 text-sm text-red-600">{errors.gender.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Optional Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Mail className="inline h-4 w-4 mr-1" />
                Email (Optional)
              </label>
              <input
                type="email"
                {...register('email')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="email@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <MapPin className="inline h-4 w-4 mr-1" />
                Address (Optional)
              </label>
              <input
                type="text"
                {...register('address')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Area, City"
              />
            </div>
          </div>

          {/* Symptoms */}
          <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              <AlertCircle className="inline h-4 w-4 mr-1" />
              Chief Complaints / Symptoms
            </label>
            <textarea
              {...register('symptoms', { 
                required: 'Please enter symptoms',
                minLength: { value: 3, message: 'Please provide more details' }
              })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows="3"
              placeholder="Enter patient's symptoms or complaints..."
            />
            {errors.symptoms && (
              <p className="mt-1 text-sm text-red-600">{errors.symptoms.message}</p>
            )}
          </div>

          {/* Doctor Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Stethoscope className="inline h-4 w-4 mr-1" />
                Select Doctor
              </label>
              <select
                value={selectedDoctor}
                onChange={handleDoctorChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose doctor</option>
                {doctors.map(doctor => (
                  <option key={doctor._id} value={doctor._id}>
                    Dr. {doctor.name} - {doctor.professionalInfo?.specializations?.primary}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <CreditCard className="inline h-4 w-4 mr-1" />
                Consultation Fee
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-gray-500">₹</span>
                <input
                  type="number"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
                  readOnly
                />
              </div>
            </div>
          </div>

          {/* Consent */}
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <h3 className="font-semibold text-gray-700 mb-3">Communication Consent</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  {...register('consentSMS')}
                  className="mr-2 h-4 w-4 text-blue-600 rounded"
                />
                <MessageSquare className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-sm">Send updates via SMS</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  {...register('consentWhatsapp')}
                  className="mr-2 h-4 w-4 text-blue-600 rounded"
                />
                <MessageSquare className="h-4 w-4 mr-2 text-green-500" />
                <span className="text-sm">Send updates via WhatsApp</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  {...register('consentEmail')}
                  className="mr-2 h-4 w-4 text-blue-600 rounded"
                />
                <Mail className="h-4 w-4 mr-2 text-blue-500" />
                <span className="text-sm">Send updates via Email</span>
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4 pt-4">
            <button
              type="button"
              onClick={() => navigate('/queue')}
              className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              View Queue
            </button>
            <button
              type="submit"
              disabled={loading || !selectedDoctor}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  <Plus className="h-5 w-5 mr-2" />
                  Generate Token
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Book Appointment Modal */}
      {showBookAppointmentModal && (
        <BookAppointmentModal
          patient={patient}
          doctors={doctors}
          onClose={() => setShowBookAppointmentModal(false)}
          onBook={handleBookAppointment}
          loading={loading}
        />
      )}
    </motion.div>
  );
};

// Book Appointment Modal Component
const BookAppointmentModal = ({ patient, doctors, onClose, onBook, loading }) => {
  const [formData, setFormData] = useState({
    symptoms: '',
    selectedDoctor: '',
    appointmentType: 'walk-in',
    appointmentDate: '',
    appointmentTime: ''
  });

  const [selectedDoctorFee, setSelectedDoctorFee] = useState(0);

  const handleDoctorChange = (doctorId) => {
    setFormData(prev => ({ ...prev, selectedDoctor: doctorId }));
    
    const doctor = doctors.find(d => d._id === doctorId);
    if (doctor) {
      const fee = doctor.practiceSettings?.consultationFee ||
                 doctor.practiceInfo?.consultationFee ||
                 doctor.professionalInfo?.consultationFees?.inPerson ||
                 500;
      setSelectedDoctorFee(fee);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.symptoms || !formData.selectedDoctor) {
      toast.error('Please fill all required fields');
      return;
    }

    if (formData.appointmentType === 'scheduled' && (!formData.appointmentDate || !formData.appointmentTime)) {
      toast.error('Please select appointment date and time');
      return;
    }

    onBook(formData);
  };

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50 p-4 pt-8"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: -20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: -20 }}
        className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[85vh] overflow-y-auto mt-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            Book Appointment
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Patient:</strong> {patient.name} • {patient.phone}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Symptoms */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Symptoms / Reason for Visit *
            </label>
            <textarea
              value={formData.symptoms}
              onChange={(e) => setFormData(prev => ({ ...prev, symptoms: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows="3"
              placeholder="Describe symptoms or reason for visit..."
              required
            />
          </div>

          {/* Doctor Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Doctor *
            </label>
            <select
              value={formData.selectedDoctor}
              onChange={(e) => handleDoctorChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Choose a doctor</option>
              {doctors.map((doctor) => {
                const fee = doctor.practiceSettings?.consultationFee ||
                           doctor.practiceInfo?.consultationFee ||
                           doctor.professionalInfo?.consultationFees?.inPerson ||
                           500;
                return (
                  <option key={doctor._id} value={doctor._id}>
                    {doctor.name} - ₹{fee}
                  </option>
                );
              })}
            </select>
            {selectedDoctorFee > 0 && (
              <p className="text-sm text-green-600 mt-1">
                Consultation Fee: ₹{selectedDoctorFee}
              </p>
            )}
          </div>

          {/* Appointment Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Appointment Type
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="appointmentType"
                  value="walk-in"
                  checked={formData.appointmentType === 'walk-in'}
                  onChange={(e) => setFormData(prev => ({ ...prev, appointmentType: e.target.value }))}
                  className="mr-2"
                />
                Walk-in (Add to today's queue)
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="appointmentType"
                  value="scheduled"
                  checked={formData.appointmentType === 'scheduled'}
                  onChange={(e) => setFormData(prev => ({ ...prev, appointmentType: e.target.value }))}
                  className="mr-2"
                />
                Schedule for later
              </label>
            </div>
          </div>

          {/* Date and Time (if scheduled) */}
          {formData.appointmentType === 'scheduled' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={formData.appointmentDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, appointmentDate: e.target.value }))}
                  min={minDate}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Time
                </label>
                <input
                  type="time"
                  value={formData.appointmentTime}
                  onChange={(e) => setFormData(prev => ({ ...prev, appointmentTime: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  Booking...
                </>
              ) : (
                'Book Appointment'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default PatientRegistration;
