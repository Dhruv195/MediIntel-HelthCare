import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, Eye, EyeOff, User, Building, 
  Check, ChevronRight, Info, Shield
} from 'lucide-react';
import toast from 'react-hot-toast';
import { registerDoctor } from '../../store/slices/authSlice';

const DoctorRegistration = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [registrationType, setRegistrationType] = useState('individual'); // 'individual' or 'organization'
  const [selectedSeats, setSelectedSeats] = useState(1);
  const [currentStep, setCurrentStep] = useState(1);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading } = useSelector((state) => state.auth);

  const { 
    register, 
    handleSubmit, 
    watch,
    formState: { errors } 
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      registrationType: 'individual',
      role: 'doctor',
      seats: 1
    }
  });

  const watchRegistrationType = watch('registrationType');

  useEffect(() => {
    setRegistrationType(watchRegistrationType);
  }, [watchRegistrationType]);

  // Pricing tiers
  const pricingTiers = {
    individual: {
      name: 'Individual Doctor',
      price: 0,
      originalPrice: 2999,
      features: [
        'Single doctor account',
        'Unlimited appointments',
        'AI-powered features',
        'Patient management',
        'Basic analytics',
        'Email & SMS notifications'
      ]
    },
    starter: {
      name: 'Starter Clinic',
      seats: [1, 5],
      pricePerSeat: 0,
      originalPricePerSeat: 1999,
      features: [
        'Up to 5 team members',
        'Organization dashboard',
        'Team management',
        'Shared patient records',
        'Advanced analytics',
        'Priority support'
      ]
    },
    professional: {
      name: 'Professional',
      seats: [6, 20],
      pricePerSeat: 0,
      originalPricePerSeat: 1499,
      features: [
        'Up to 20 team members',
        'All Starter features',
        'Custom branding',
        'API access',
        'Dedicated account manager',
        'Training sessions'
      ]
    },
    enterprise: {
      name: 'Enterprise',
      seats: [21, 1000],
      pricePerSeat: 0,
      originalPricePerSeat: 999,
      features: [
        'Unlimited team members',
        'All Professional features',
        'Custom integrations',
        'SLA guarantee',
        'On-premise option',
        'Custom features'
      ]
    }
  };

  const steps = [
    { number: 1, title: 'Account Type' },
    { number: 2, title: 'Basic Information' },
    { number: 3, title: 'Professional Details' },
    { number: 4, title: 'Review & Submit' }
  ];

  const onSubmit = async (data) => {
    try {
      const registrationData = {
        ...data,
        seats: data.registrationType === 'organization' ? selectedSeats : 1,
        organizationInfo: {
          type: data.registrationType,
          seats: data.registrationType === 'organization' ? selectedSeats : 1
        }
      };

      const result = await dispatch(registerDoctor(registrationData)).unwrap();
      
      if (result.user) {
        toast.success('Registration successful! Please check your email to verify your account.');
        navigate('/verify-email', { state: { email: data.email } });
      }
    } catch (error) {
      toast.error(error || 'Registration failed');
    }
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const getSelectedPlan = () => {
    if (registrationType === 'individual') {
      return pricingTiers.individual;
    }
    
    if (selectedSeats <= 5) return pricingTiers.starter;
    if (selectedSeats <= 20) return pricingTiers.professional;
    return pricingTiers.enterprise;
  };

  const calculateTotal = () => {
    const plan = getSelectedPlan();
    if (registrationType === 'individual') {
      return { current: plan.price, original: plan.originalPrice };
    }
    return {
      current: plan.pricePerSeat * selectedSeats,
      original: plan.originalPricePerSeat * selectedSeats
    };
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center">
                <Heart className="h-8 w-8 text-blue-600 mr-2" />
                <span className="text-2xl font-bold text-gray-900">MediIntel</span>
              </Link>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600 mr-2">Already have an account?</span>
              <Link
                to="/login"
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center">
            {steps.map((step, index) => (
              <React.Fragment key={step.number}>
                <div className="flex items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                      currentStep >= step.number
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {currentStep > step.number ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      step.number
                    )}
                  </div>
                  <span className={`ml-2 text-sm ${
                    currentStep >= step.number ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-16 h-1 mx-4 ${
                      currentStep > step.number ? 'bg-blue-600' : 'bg-gray-200'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <AnimatePresence mode="wait">
            {/* Step 1: Account Type */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-lg shadow-lg p-8"
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  Choose Your Account Type
                </h2>

                <div className="grid md:grid-cols-2 gap-6 mb-8">
                  {/* Individual Doctor */}
                  <label className="relative">
                    <input
                      type="radio"
                      {...register('registrationType')}
                      value="individual"
                      className="sr-only"
                    />
                    <div className={`border-2 rounded-lg p-6 cursor-pointer transition-all ${
                      registrationType === 'individual'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                      <div className="flex items-center mb-4">
                        <User className="h-8 w-8 text-blue-600 mr-3" />
                        <h3 className="text-lg font-semibold">Individual Doctor</h3>
                      </div>
                      <p className="text-gray-600 mb-4">
                        Perfect for independent practitioners and solo clinics
                      </p>
                      <div className="mb-4">
                        <span className="text-3xl font-bold text-gray-900">₹0</span>
                        <span className="text-gray-500 line-through ml-2">₹2,999</span>
                        <span className="text-sm text-gray-600">/month</span>
                      </div>
                      <ul className="space-y-2">
                        {pricingTiers.individual.features.slice(0, 3).map((feature, idx) => (
                          <li key={idx} className="flex items-center text-sm text-gray-600">
                            <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </label>

                  {/* Organization */}
                  <label className="relative">
                    <input
                      type="radio"
                      {...register('registrationType')}
                      value="organization"
                      className="sr-only"
                    />
                    <div className={`border-2 rounded-lg p-6 cursor-pointer transition-all ${
                      registrationType === 'organization'
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}>
                      <div className="flex items-center mb-4">
                        <Building className="h-8 w-8 text-blue-600 mr-3" />
                        <h3 className="text-lg font-semibold">Hospital/Clinic</h3>
                      </div>
                      <p className="text-gray-600 mb-4">
                        For clinics, hospitals, and healthcare organizations
                      </p>
                      <div className="mb-4">
                        <span className="text-3xl font-bold text-gray-900">₹0</span>
                        <span className="text-gray-500 line-through ml-2">₹1,999</span>
                        <span className="text-sm text-gray-600">/seat/month</span>
                      </div>
                      <ul className="space-y-2">
                        {pricingTiers.starter.features.slice(0, 3).map((feature, idx) => (
                          <li key={idx} className="flex items-center text-sm text-gray-600">
                            <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </label>
                </div>

                {/* Seat Selection for Organizations */}
                {registrationType === 'organization' && (
                  <div className="mb-8 p-6 bg-gray-50 rounded-lg">
                    <h4 className="text-lg font-semibold mb-4">Select Number of Seats</h4>
                    <div className="flex items-center space-x-4 mb-4">
                      <label className="text-gray-700">Number of team members:</label>
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        value={selectedSeats}
                        onChange={(e) => setSelectedSeats(parseInt(e.target.value) || 1)}
                        className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="bg-white p-4 rounded-md">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Selected Plan:</span>
                        <span className="font-semibold">{getSelectedPlan().name}</span>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-gray-700">Total Monthly Cost:</span>
                        <div>
                          <span className="text-2xl font-bold text-green-600">
                            ₹{calculateTotal().current}
                          </span>
                          <span className="text-gray-500 line-through ml-2">
                            ₹{calculateTotal().original}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Continue
                    <ChevronRight className="inline-block ml-2 h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 2: Basic Information */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-lg shadow-lg p-8"
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  {registrationType === 'organization' ? 'Organization Information' : 'Basic Information'}
                </h2>

                <div className="grid md:grid-cols-2 gap-6">
                  {registrationType === 'organization' && (
                    <>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Organization Name *
                        </label>
                        <input
                          type="text"
                          {...register('organizationName', {
                            required: 'Organization name is required'
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Apollo Clinic"
                        />
                        {errors.organizationName && (
                          <p className="mt-1 text-sm text-red-600">{errors.organizationName.message}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Organization Type *
                        </label>
                        <select
                          {...register('organizationType', {
                            required: 'Organization type is required'
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Select type</option>
                          <option value="clinic">Clinic</option>
                          <option value="hospital">Hospital</option>
                          <option value="nursing_home">Nursing Home</option>
                          <option value="diagnostic_center">Diagnostic Center</option>
                          <option value="dental_clinic">Dental Clinic</option>
                          <option value="eye_clinic">Eye Clinic</option>
                        </select>
                        {errors.organizationType && (
                          <p className="mt-1 text-sm text-red-600">{errors.organizationType.message}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          GST Number (Optional)
                        </label>
                        <input
                          type="text"
                          {...register('gstNumber', {
                            pattern: {
                              value: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
                              message: 'Invalid GST number format'
                            }
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                          placeholder="22AAAAA0000A1Z5"
                        />
                        {errors.gstNumber && (
                          <p className="mt-1 text-sm text-red-600">{errors.gstNumber.message}</p>
                        )}
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {registrationType === 'organization' ? 'Admin Name' : 'Full Name'} *
                    </label>
                    <input
                      type="text"
                      {...register('name', {
                        required: 'Name is required',
                        minLength: { value: 2, message: 'Name must be at least 2 characters' }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Dr. John Doe"
                    />
                    {errors.name && (
                      <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      {...register('email', {
                        required: 'Email is required',
                        pattern: {
                          value: /^\S+@\S+$/i,
                          message: 'Invalid email address'
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="doctor@example.com"
                    />
                    {errors.email && (
                      <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      {...register('phone', {
                        required: 'Mobile number is required',
                        pattern: {
                          value: /^[6-9]\d{9}$/,
                          message: 'Invalid Indian mobile number'
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="9876543210"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        {...register('password', {
                          required: 'Password is required',
                          minLength: { value: 6, message: 'Password must be at least 6 characters' }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5 text-gray-400" />
                        ) : (
                          <Eye className="h-5 w-5 text-gray-400" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
                    )}
                  </div>
                </div>

                <div className="mt-8 flex justify-between">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Continue
                    <ChevronRight className="inline-block ml-2 h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Professional Details */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-lg shadow-lg p-8"
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  Professional Details
                </h2>

                <div className="space-y-6">
                  {registrationType === 'individual' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Medical License Number *
                        </label>
                        <input
                          type="text"
                          {...register('medicalLicenseNumber', {
                            required: 'Medical license number is required'
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                          placeholder="MCI-12345"
                        />
                        {errors.medicalLicenseNumber && (
                          <p className="mt-1 text-sm text-red-600">{errors.medicalLicenseNumber.message}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Primary Specialization *
                        </label>
                        <select
                          {...register('primarySpecialization', {
                            required: 'Primary specialization is required'
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Select specialization</option>
                          <option value="General Medicine">General Medicine</option>
                          <option value="Cardiology">Cardiology</option>
                          <option value="Dermatology">Dermatology</option>
                          <option value="Pediatrics">Pediatrics</option>
                          <option value="Orthopedics">Orthopedics</option>
                          <option value="Gynecology">Gynecology</option>
                          <option value="Neurology">Neurology</option>
                          <option value="ENT">ENT</option>
                          <option value="Psychiatry">Psychiatry</option>
                          <option value="Ophthalmology">Ophthalmology</option>
                        </select>
                        {errors.primarySpecialization && (
                          <p className="mt-1 text-sm text-red-600">{errors.primarySpecialization.message}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Years of Experience *
                        </label>
                        <input
                          type="number"
                          {...register('experience', {
                            required: 'Experience is required',
                            min: { value: 0, message: 'Experience cannot be negative' },
                            max: { value: 60, message: 'Experience cannot exceed 60 years' }
                          })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                          placeholder="10"
                        />
                        {errors.experience && (
                          <p className="mt-1 text-sm text-red-600">{errors.experience.message}</p>
                        )}
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {registrationType === 'organization' ? 'Organization' : 'Clinic'} Address *
                    </label>
                    <textarea
                      {...register('address', {
                        required: 'Address is required'
                      })}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="123 Healthcare Street, Medical District"
                    />
                    {errors.address && (
                      <p className="mt-1 text-sm text-red-600">{errors.address.message}</p>
                    )}
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        {...register('city', {
                          required: 'City is required'
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Mumbai"
                      />
                      {errors.city && (
                        <p className="mt-1 text-sm text-red-600">{errors.city.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        State *
                      </label>
                      <select
                        {...register('state', {
                          required: 'State is required'
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Select state</option>
                        <option value="Maharashtra">Maharashtra</option>
                        <option value="Delhi">Delhi</option>
                        <option value="Karnataka">Karnataka</option>
                        <option value="Tamil Nadu">Tamil Nadu</option>
                        <option value="Gujarat">Gujarat</option>
                        <option value="West Bengal">West Bengal</option>
                        <option value="Uttar Pradesh">Uttar Pradesh</option>
                        <option value="Rajasthan">Rajasthan</option>
                        <option value="Kerala">Kerala</option>
                        <option value="Telangana">Telangana</option>
                      </select>
                      {errors.state && (
                        <p className="mt-1 text-sm text-red-600">{errors.state.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Pincode *
                      </label>
                      <input
                        type="text"
                        {...register('pincode', {
                          required: 'Pincode is required',
                          pattern: {
                            value: /^[1-9][0-9]{5}$/,
                            message: 'Invalid pincode format'
                          }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="400001"
                      />
                      {errors.pincode && (
                        <p className="mt-1 text-sm text-red-600">{errors.pincode.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Website (Optional)
                      </label>
                      <input
                        type="url"
                        {...register('website')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex justify-between">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Continue
                    <ChevronRight className="inline-block ml-2 h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 4: Review & Submit */}
            {currentStep === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-lg shadow-lg p-8"
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  Review & Submit
                </h2>

                {/* Summary */}
                <div className="space-y-6 mb-8">
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h3 className="text-lg font-semibold mb-4">Account Summary</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Account Type:</span>
                        <span className="font-medium">
                          {registrationType === 'individual' ? 'Individual Doctor' : 'Organization'}
                        </span>
                      </div>
                      {registrationType === 'organization' && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Number of Seats:</span>
                          <span className="font-medium">{selectedSeats}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-600">Selected Plan:</span>
                        <span className="font-medium">{getSelectedPlan().name}</span>
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t">
                        <span className="text-gray-700 font-medium">Total Monthly Cost:</span>
                        <div>
                          <span className="text-2xl font-bold text-green-600">
                            ₹{calculateTotal().current}
                          </span>
                          <span className="text-gray-500 line-through ml-2">
                            ₹{calculateTotal().original}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Terms & Conditions */}
                  <div className="border rounded-lg p-6">
                    <h3 className="text-lg font-semibold mb-4">Terms & Conditions</h3>
                    <div className="space-y-4">
                      <label className="flex items-start">
                        <input
                          type="checkbox"
                          checked={agreedToTerms}
                          onChange={(e) => setAgreedToTerms(e.target.checked)}
                          className="mt-1 mr-3"
                        />
                        <span className="text-sm text-gray-600">
                          I agree to the MediIntel Terms of Service, Privacy Policy, and 
                          authorize MediIntel to send me communications regarding my account 
                          and services. I understand that this is a free trial period and 
                          no charges will be applied during the trial.
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Important Information */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex">
                      <Info className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">Free Trial Information:</p>
                        <ul className="list-disc ml-5 space-y-1">
                          <li>You get 3 months of free access to all features</li>
                          <li>No credit card required during trial</li>
                          <li>Cancel anytime without any charges</li>
                          <li>We'll notify you before the trial ends</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={prevStep}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={!agreedToTerms || isLoading}
                    className={`px-8 py-3 rounded-md transition-colors flex items-center ${
                      agreedToTerms && !isLoading
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Creating Account...
                      </>
                    ) : (
                      <>
                        <Shield className="mr-2 h-5 w-5" />
                        Complete Registration
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>
    </div>
  );
};

export default DoctorRegistration;
