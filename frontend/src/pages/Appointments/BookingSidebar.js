import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronDown,
  ChevronRight,
  User,
  Activity,
  Calendar,
  Clock,
  FileText,
  MapPin,
  Star,
  Phone,
  Mail
} from 'lucide-react';

const BookingSidebar = ({ 
  currentStep, 
  formData, 
  doctors, 
  appointmentTypes, 
  priorityLevels,
  user 
}) => {
  const [expandedSections, setExpandedSections] = useState({
    booking: true,
    doctor: true,
    patient: true,
    symptoms: true,
    dateTime: true
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const selectedDoctor = doctors.find(d => d._id === formData.doctorId);
  const selectedAppointmentType = appointmentTypes.find(t => t.value === formData.appointmentType);
  const selectedPriority = priorityLevels.find(p => p.value === formData.priority);

  const SectionHeader = ({ title, isExpanded, onToggle, icon: Icon, hasData = false }) => (
    <button
      onClick={onToggle}
      className={`w-full flex items-center justify-between p-3 text-left transition-colors ${
        hasData ? 'bg-green-50 hover:bg-green-100' : 'bg-gray-50 hover:bg-gray-100'
      } rounded-lg mb-2`}
    >
      <div className="flex items-center">
        <Icon className={`h-4 w-4 mr-2 ${hasData ? 'text-green-600' : 'text-gray-500'}`} />
        <span className={`text-sm font-medium ${hasData ? 'text-green-900' : 'text-gray-700'}`}>
          {title}
        </span>
      </div>
      {isExpanded ? (
        <ChevronDown className="h-4 w-4 text-gray-400" />
      ) : (
        <ChevronRight className="h-4 w-4 text-gray-400" />
      )}
    </button>
  );

  const SectionContent = ({ children, isExpanded }) => (
    <AnimatePresence>
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
        >
          <div className="pb-4 pl-6">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="w-80 bg-gray-50 border-r border-gray-200 p-4 overflow-y-auto">
      <div className="space-y-4">
        {/* Booking Details */}
        <div>
          <SectionHeader
            title="Booking Details"
            icon={FileText}
            isExpanded={expandedSections.booking}
            onToggle={() => toggleSection('booking')}
            hasData={currentStep > 1}
          />
          <SectionContent isExpanded={expandedSections.booking}>
            {currentStep > 1 ? (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600">Type</p>
                  <p className="font-medium text-gray-900">
                    {selectedAppointmentType?.label || 'Not selected'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Priority</p>
                  <p className={`font-medium capitalize ${selectedPriority?.color || 'text-gray-900'}`}>
                    {formData.priority || 'Not selected'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Urgency</p>
                  <p className="font-medium text-gray-900 capitalize">
                    {formData.urgency || 'Not selected'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Complete step 2 to see booking details</p>
            )}
          </SectionContent>
        </div>

        {/* Doctor Details */}
        <div>
          <SectionHeader
            title="Doctor's Details"
            icon={User}
            isExpanded={expandedSections.doctor}
            onToggle={() => toggleSection('doctor')}
            hasData={!!formData.doctorId}
          />
          <SectionContent isExpanded={expandedSections.doctor}>
            {selectedDoctor ? (
              <div className="space-y-3">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold mr-3">
                    {selectedDoctor.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Dr. {selectedDoctor.name}</h4>
                    <p className="text-sm text-gray-600">{selectedDoctor.specialty}</p>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">{selectedDoctor.email}</span>
                  </div>
                  
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">MediIntel Clinic</span>
                  </div>
                  
                  <div className="flex items-center">
                    <Star className="h-4 w-4 text-yellow-500 mr-2" />
                    <span className="text-gray-600">Score: {selectedDoctor.score || 'N/A'}</span>
                  </div>
                  
                  {selectedDoctor.distance && (
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-gray-600">{selectedDoctor.distance} km away</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Select a doctor to see details</p>
            )}
          </SectionContent>
        </div>

        {/* Patient Details */}
        <div>
          <SectionHeader
            title="Patient's Details"
            icon={User}
            isExpanded={expandedSections.patient}
            onToggle={() => toggleSection('patient')}
            hasData={!!user}
          />
          <SectionContent isExpanded={expandedSections.patient}>
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center text-white font-semibold mr-3">
                    {user.name?.charAt(0) || 'P'}
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{user.name}</h4>
                    <p className="text-sm text-gray-600 capitalize">{user.role}</p>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">{user.email}</span>
                  </div>
                  
                  {user.phone && (
                    <div className="flex items-center">
                      <Phone className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-gray-600">{user.phone}</span>
                    </div>
                  )}
                  
                  {user.dateOfBirth && (
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-gray-600">
                        Born: {new Date(user.dateOfBirth).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
                  <p>Your medical history and documents will be shared with the selected doctor</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Patient information not available</p>
            )}
          </SectionContent>
        </div>

        {/* Symptoms */}
        <div>
          <SectionHeader
            title="Symptoms"
            icon={Activity}
            isExpanded={expandedSections.symptoms}
            onToggle={() => toggleSection('symptoms')}
            hasData={!!formData.symptoms || !!formData.symptomAnalysis}
          />
          <SectionContent isExpanded={expandedSections.symptoms}>
            {formData.symptoms || formData.symptomAnalysis ? (
              <div className="space-y-3 text-sm">
                {formData.symptomAnalysis && (
                  <div className="bg-green-100 rounded-lg p-3">
                    <p className="font-medium text-green-900 mb-1">AI Analysis Completed</p>
                    <p className="text-green-800 text-xs">Report will be attached to appointment</p>
                  </div>
                )}
                
                {formData.symptoms && (
                  <div>
                    <p className="text-gray-600 mb-1">Symptoms Description</p>
                    <p className="text-gray-900 text-xs leading-relaxed">
                      {formData.symptoms.length > 100 
                        ? `${formData.symptoms.substring(0, 100)}...` 
                        : formData.symptoms}
                    </p>
                  </div>
                )}

                {formData.notes && (
                  <div>
                    <p className="text-gray-600 mb-1">Additional Notes</p>
                    <p className="text-gray-900 text-xs leading-relaxed">
                      {formData.notes.length > 80 
                        ? `${formData.notes.substring(0, 80)}...` 
                        : formData.notes}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">Complete step 2 to see symptoms</p>
            )}
          </SectionContent>
        </div>

        {/* Appointment Date/Time */}
        <div>
          <SectionHeader
            title="Appointment Date/Time"
            icon={Calendar}
            isExpanded={expandedSections.dateTime}
            onToggle={() => toggleSection('dateTime')}
            hasData={!!formData.date || formData.urgency === 'emergency'}
          />
          <SectionContent isExpanded={expandedSections.dateTime}>
            {formData.urgency === 'emergency' ? (
              <div className="space-y-2 text-sm">
                <div className="bg-red-100 rounded-lg p-3">
                  <p className="font-medium text-red-900">🚨 Emergency Appointment</p>
                  <p className="text-red-800 text-xs mt-1">
                    Earliest available slot today
                  </p>
                </div>
              </div>
            ) : formData.date ? (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600">Date</p>
                  <p className="font-medium text-gray-900 flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    {new Date(formData.date).toLocaleDateString()}
                  </p>
                </div>
                
                {formData.timeRange.from && formData.timeRange.to && (
                  <div>
                    <p className="text-gray-600">Time Range</p>
                    <p className="font-medium text-gray-900 flex items-center">
                      <Clock className="h-4 w-4 mr-1" />
                      {formData.timeRange.from} - {formData.timeRange.to}
                    </p>
                  </div>
                )}
                
                {formData.tentativeTime && (
                  <div className="bg-blue-100 rounded-lg p-3">
                    <p className="font-medium text-blue-900">Tentative Time</p>
                    <p className="text-blue-800 text-xs">
                      {formData.tentativeTime}
                    </p>
                    <p className="text-blue-700 text-xs mt-1">
                      *Subject to doctor confirmation
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">Complete step 3 to see date/time</p>
            )}
          </SectionContent>
        </div>


      </div>
    </div>
  );
};

export default BookingSidebar;
