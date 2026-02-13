const express = require('express');
const User = require('../models/User');

const router = express.Router();

// GET /api/v1/public/doctors - Search doctors (NO AUTH REQUIRED)
router.get('/doctors', async (req, res) => {
  try {
    console.log('🔍 Public doctors search request:', req.query);
    
    const { specialty, city, symptoms, search, available } = req.query;
    
    // Build query
    const query = {
      role: 'doctor',
      isActive: true,
      verified: true
    };
    
    // Add filters
    if (specialty) {
      query['professionalInfo.specializations.primary'] = new RegExp(specialty, 'i');
    }
    
    if (city) {
      query['practiceInfo.address.city'] = new RegExp(city, 'i');
    }
    
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { 'practiceInfo.clinicName': new RegExp(search, 'i') }
      ];
    }
    
    const doctors = await User.find(query)
      .select('name email professionalInfo practiceInfo analytics profileMedia')
      .populate('organizationInfo.organizationId', 'name type')
      .sort({ 'analytics.averageRating': -1, 'analytics.totalAppointments': -1 })
      .limit(50);
    
    console.log('✅ Found', doctors.length, 'doctors');
    
    // If no doctors found in database, return demo doctors for development
    if (doctors.length === 0) {
      console.log('🔄 No doctors in database, returning demo doctors');
      const demoDoctors = [
        {
          _id: 'demo-doctor-1',
          name: 'Dr. Rajesh Kumar',
          email: 'rajesh@demo.com',
          professionalInfo: {
            specializations: {
              primary: 'General Physician',
              secondary: ['Internal Medicine']
            },
            experience: 15,
            medicalLicenseNumber: 'MH12345'
          },
          practiceInfo: {
            consultationFee: 500,
            clinicName: 'Kumar Clinic',
            address: {
              city: city || 'Mumbai',
              state: 'Maharashtra',
              street: '123 Medical Center'
            },
            appointmentSettings: {
              slotDuration: 30,
              bufferTime: 5
            }
          },
          analytics: {
            averageRating: 4.8,
            totalAppointments: 1250
          }
        },
        {
          _id: 'demo-doctor-2',
          name: 'Dr. Priya Sharma',
          email: 'priya@demo.com',
          professionalInfo: {
            specializations: {
              primary: specialty || 'General Physician',
              secondary: ['Family Medicine']
            },
            experience: 12,
            medicalLicenseNumber: 'MH12346'
          },
          practiceInfo: {
            consultationFee: 600,
            clinicName: 'Sharma Medical Center',
            address: {
              city: city || 'Mumbai',
              state: 'Maharashtra',
              street: '456 Health Plaza'
            },
            appointmentSettings: {
              slotDuration: 30,
              bufferTime: 10
            }
          },
          analytics: {
            averageRating: 4.9,
            totalAppointments: 980
          }
        },
        {
          _id: 'demo-doctor-3',
          name: 'Dr. Amit Patel',
          email: 'amit@demo.com',
          professionalInfo: {
            specializations: {
              primary: specialty || 'General Physician',
              secondary: ['Preventive Medicine']
            },
            experience: 18,
            medicalLicenseNumber: 'GJ12347'
          },
          practiceInfo: {
            consultationFee: 450,
            clinicName: 'Patel Healthcare',
            address: {
              city: city || 'Ahmedabad',
              state: 'Gujarat',
              street: '789 Wellness Street'
            },
            appointmentSettings: {
              slotDuration: 45,
              bufferTime: 15
            }
          },
          analytics: {
            averageRating: 4.7,
            totalAppointments: 1500
          }
        },
        {
          _id: 'demo-doctor-4',
          name: 'Dr. Sneha Reddy',
          email: 'sneha@demo.com',
          professionalInfo: {
            specializations: {
              primary: 'Pediatrician',
              secondary: ['Child Development']
            },
            experience: 8,
            medicalLicenseNumber: 'AP12348'
          },
          practiceInfo: {
            consultationFee: 550,
            clinicName: 'Kids Care Clinic',
            address: {
              city: city || 'Hyderabad',
              state: 'Telangana',
              street: '321 Children Avenue'
            },
            appointmentSettings: {
              slotDuration: 30,
              bufferTime: 10
            }
          },
          analytics: {
            averageRating: 4.9,
            totalAppointments: 750
          }
        },
        {
          _id: 'demo-doctor-5',
          name: 'Dr. Vikram Singh',
          email: 'vikram@demo.com',
          professionalInfo: {
            specializations: {
              primary: 'Cardiologist',
              secondary: ['Interventional Cardiology']
            },
            experience: 20,
            medicalLicenseNumber: 'DL12349'
          },
          practiceInfo: {
            consultationFee: 800,
            clinicName: 'Heart Care Center',
            address: {
              city: city || 'Delhi',
              state: 'Delhi',
              street: '654 Heart Street'
            },
            appointmentSettings: {
              slotDuration: 45,
              bufferTime: 15
            }
          },
          analytics: {
            averageRating: 4.8,
            totalAppointments: 2000
          }
        }
      ];
      
      return res.json({ 
        doctors: demoDoctors,
        total: demoDoctors.length,
        isDemoData: true
      });
    }
    
    res.json({ 
      doctors,
      total: doctors.length 
    });
  } catch (error) {
    console.error('❌ Public doctors search error:', error);
    res.status(500).json({ 
      error: 'Failed to search doctors', 
      message: error.message 
    });
  }
});

// GET /api/v1/public/doctors/:id - Get doctor details (NO AUTH REQUIRED)
router.get('/doctors/:id', async (req, res) => {
  try {
    console.log('🔍 Public doctor details request for ID:', req.params.id);
    
    const { id } = req.params;
    
    const doctor = await User.findOne({
      _id: id,
      role: 'doctor',
      isActive: true
    })
    .select('-password -refreshTokens -verificationCode')
    .populate('organizationInfo.organizationId', 'name type address');
    
    if (!doctor) {
      console.log('🔄 Doctor not found in database, returning demo doctor');
      // Return demo doctor data if not found in database
      const demoDoctor = {
        _id: id,
        name: 'Dr. Demo Physician',
        email: 'demo@demo.com',
        professionalInfo: {
          specializations: {
            primary: 'General Physician',
            secondary: ['Internal Medicine']
          },
          experience: 10,
          medicalLicenseNumber: 'DEMO123'
        },
        practiceInfo: {
          consultationFee: 500,
          clinicName: 'Demo Medical Center',
          address: {
            city: 'Mumbai',
            state: 'Maharashtra',
            street: '123 Demo Street',
            zipCode: '400001'
          },
          appointmentSettings: {
            slotDuration: 30,
            bufferTime: 5
          },
          workingHours: {
            monday: { isWorking: true, start: '09:00', end: '17:00' },
            tuesday: { isWorking: true, start: '09:00', end: '17:00' },
            wednesday: { isWorking: true, start: '09:00', end: '17:00' },
            thursday: { isWorking: true, start: '09:00', end: '17:00' },
            friday: { isWorking: true, start: '09:00', end: '17:00' },
            saturday: { isWorking: false },
            sunday: { isWorking: false }
          }
        },
        analytics: {
          averageRating: 4.5,
          totalAppointments: 500
        },
        contactInfo: {
          phone: '+91 9876543210'
        }
      };
      
      return res.json({ doctor: demoDoctor, isDemoData: true });
    }
    
    console.log('✅ Doctor details found:', doctor.name);
    
    res.json({ doctor });
  } catch (error) {
    console.error('❌ Public doctor details error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch doctor details', 
      message: error.message 
    });
  }
});

// GET /api/v1/public/specialties - Get all specialties (NO AUTH REQUIRED)
router.get('/specialties', async (req, res) => {
  try {
    console.log('🔍 Public specialties request');
    
    const specialties = await User.distinct('professionalInfo.specializations.primary', {
      role: 'doctor',
      isActive: true
    });
    
    // Add common specialties if not in database
    const commonSpecialties = [
      'General Physician',
      'Pediatrician',
      'Gynecologist',
      'Dermatologist',
      'Orthopedist',
      'Cardiologist',
      'Neurologist',
      'ENT Specialist',
      'Ophthalmologist',
      'Psychiatrist',
      'Gastroenterologist',
      'Pulmonologist',
      'Endocrinologist',
      'Rheumatologist',
      'Urologist'
    ];
    
    const allSpecialties = [...new Set([...specialties, ...commonSpecialties])].sort();
    
    console.log('✅ Found', allSpecialties.length, 'specialties');
    
    res.json({ 
      specialties: allSpecialties 
    });
  } catch (error) {
    console.error('❌ Public specialties error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch specialties', 
      message: error.message 
    });
  }
});

module.exports = router;
