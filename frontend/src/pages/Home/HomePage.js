import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Calendar, Users, Shield, Activity,
  ChevronRight, Phone, Mail, MapPin, ArrowRight,
  Check
} from 'lucide-react';
import BookAppointmentModal from '../../components/Appointments/BookAppointmentModal';
import TestModal from '../../components/TestModal';

const HomePage = () => {
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);

  const features = [
    {
      icon: Calendar,
      title: 'Easy Appointment Booking',
      description: 'Book appointments with top doctors in just a few clicks'
    },
    {
      icon: Users,
      title: 'Qualified Doctors',
      description: 'Access to verified and experienced healthcare professionals'
    },
    {
      icon: Activity,
      title: 'AI-Powered Health Insights',
      description: 'Get intelligent health recommendations and symptom analysis'
    },
    {
      icon: Shield,
      title: 'Secure & Private',
      description: 'Your health data is protected with enterprise-grade security'
    }
  ];

  const stats = [
    { value: '10,000+', label: 'Happy Patients' },
    { value: '500+', label: 'Verified Doctors' },
    { value: '50+', label: 'Specialties' },
    { value: '4.8', label: 'Average Rating' }
  ];

  const specialties = [
    'General Physician', 'Pediatrician', 'Gynecologist', 'Dermatologist',
    'Orthopedist', 'Cardiologist', 'Neurologist', 'ENT Specialist'
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-blue-600">MediIntel</h1>
            </div>
            <div className="flex items-center space-x-8">
              <a href="#about" className="text-gray-700 hover:text-blue-600">About</a>
              <button 
                onClick={() => setShowTestModal(true)}
                className="text-gray-700 hover:text-blue-600"
              >
                Find Doctors (Test)
              </button>
              <a href="#contact" className="text-gray-700 hover:text-blue-600">Contact</a>
              <Link 
                to="/login" 
                className="text-gray-700 hover:text-blue-600 font-medium"
              >
                Doctor Login
              </Link>
              <button
                onClick={() => setShowBookingModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                Book Appointment
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-50 to-indigo-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                Your Health, <span className="text-blue-600">Our Priority</span>
              </h2>
              <p className="text-xl text-gray-600 mb-8">
                Connect with India's top doctors instantly. Book appointments, get AI-powered health insights, 
                and manage your health journey all in one place.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => setShowBookingModal(true)}
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Book Appointment Now
                  <ArrowRight className="ml-2 h-5 w-5" />
                </button>
                <button
                  onClick={() => setShowBookingModal(true)}
                  className="inline-flex items-center px-6 py-3 border-2 border-blue-600 text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition-colors"
                >
                  Find Doctors
                  <ChevronRight className="ml-2 h-5 w-5" />
                </button>
              </div>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative"
            >
              <div className="relative z-10">
                <img 
                  src="/api/placeholder/600/400" 
                  alt="Healthcare" 
                  className="rounded-lg shadow-xl"
                />
                <div className="absolute -bottom-6 -left-6 bg-white rounded-lg shadow-lg p-4">
                  <div className="flex items-center space-x-3">
                    <div className="bg-green-100 p-2 rounded-full">
                      <Check className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <p className="font-semibold">Verified Doctors</p>
                      <p className="text-sm text-gray-600">100% Authentic</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center"
              >
                <p className="text-3xl font-bold text-blue-600">{stat.value}</p>
                <p className="text-gray-600 mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h3 className="text-3xl font-bold text-gray-900 mb-4">
              Why Choose MediIntel?
            </h3>
            <p className="text-xl text-gray-600">
              Experience healthcare the way it should be - Simple, Smart, and Secure
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow"
              >
                <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-blue-600" />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h4>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Specialties Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h3 className="text-3xl font-bold text-gray-900 mb-4">
              Find Doctors by Specialty
            </h3>
            <p className="text-xl text-gray-600">
              Choose from 50+ medical specialties
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {specialties.map((specialty, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <button
                  onClick={() => setShowBookingModal(true)}
                  className="w-full block bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 rounded-lg p-4 text-center transition-all"
                >
                  <p className="font-medium text-gray-900">{specialty}</p>
                </button>
              </motion.div>
            ))}
          </div>
          
          <div className="text-center mt-8">
            <button
              onClick={() => setShowBookingModal(true)}
              className="inline-flex items-center text-blue-600 hover:text-blue-700 font-medium"
            >
              View All Specialties
              <ChevronRight className="ml-1 h-5 w-5" />
            </button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h3 className="text-3xl font-bold text-gray-900 mb-4">
              How It Works
            </h3>
            <p className="text-xl text-gray-600">
              Book your appointment in 3 simple steps
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="relative">
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <div className="bg-blue-600 text-white w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  1
                </div>
                <h4 className="text-lg font-semibold mb-2">Search Doctor</h4>
                <p className="text-gray-600">
                  Find the right doctor based on specialty, location, and availability
                </p>
              </div>
              <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                <ChevronRight className="h-8 w-8 text-gray-400" />
              </div>
            </div>
            
            <div className="relative">
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <div className="bg-blue-600 text-white w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  2
                </div>
                <h4 className="text-lg font-semibold mb-2">Book Appointment</h4>
                <p className="text-gray-600">
                  Select convenient time slot and provide your health concerns
                </p>
              </div>
              <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                <ChevronRight className="h-8 w-8 text-gray-400" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <div className="bg-blue-600 text-white w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                3
              </div>
              <h4 className="text-lg font-semibold mb-2">Visit Doctor</h4>
              <p className="text-gray-600">
                Get confirmation and visit the doctor at scheduled time
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-3xl font-bold text-white mb-4">
            Ready to Take Control of Your Health?
          </h3>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of patients who trust MediIntel for their healthcare needs
          </p>
          <button
            onClick={() => setShowBookingModal(true)}
            className="inline-flex items-center px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100 transition-colors"
          >
            Book Your Appointment Now
            <ArrowRight className="ml-2 h-5 w-5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h4 className="text-2xl font-bold mb-4">MediIntel</h4>
              <p className="text-gray-400">
                Your trusted healthcare companion
              </p>
            </div>
            
            <div>
              <h5 className="font-semibold mb-4">Quick Links</h5>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#about" className="hover:text-white">About Us</a></li>
                <li><button onClick={() => setShowBookingModal(true)} className="hover:text-white">Find Doctors</button></li>
                <li><button onClick={() => setShowBookingModal(true)} className="hover:text-white">Specialties</button></li>
                <li><a href="#contact" className="hover:text-white">Contact</a></li>
              </ul>
            </div>
            
            <div>
              <h5 className="font-semibold mb-4">For Doctors</h5>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/login" className="hover:text-white">Doctor Login</Link></li>
                <li><Link to="/doctor/register" className="hover:text-white">Join as Doctor</Link></li>
                <li><Link to="/pricing" className="hover:text-white">Pricing Plans</Link></li>
              </ul>
            </div>
            
            <div>
              <h5 className="font-semibold mb-4">Contact Info</h5>
              <ul className="space-y-2 text-gray-400">
                <li className="flex items-center">
                  <Phone className="h-4 w-4 mr-2" />
                  +91 1234567890
                </li>
                <li className="flex items-center">
                  <Mail className="h-4 w-4 mr-2" />
                  support@mediintel.com
                </li>
                <li className="flex items-center">
                  <MapPin className="h-4 w-4 mr-2" />
                  Mumbai, India
                </li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 MediIntel. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Test Modal */}
      <TestModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
      />
      
      {/* Booking Modal */}
      <BookAppointmentModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
      />
    </div>
  );
};

export default HomePage;
