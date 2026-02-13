import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Check,
  X,
  Star,
  Zap,
  Shield,
  Users,
  BarChart3,
  Brain,
  Heart,
  Phone,
  Video,
  FileText,
  Clock,
  CreditCard,
  Globe,
  Headphones,
  Award
} from 'lucide-react';

const Pricing = () => {
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [planType, setPlanType] = useState('individual'); // individual or organization

  const individualPlans = [
    {
      id: 'free-trial',
      name: 'Free Trial',
      description: 'Perfect for getting started',
      price: { monthly: 0, yearly: 0 },
      originalPrice: { monthly: 2999, yearly: 35988 },
      isPopular: false,
      isTrial: true,
      duration: '90 days',
      features: [
        'Unlimited appointments',
        'Patient management',
        'Basic analytics',
        'Email notifications',
        'Mobile app access',
        'Basic support',
        'All core features',
        'No setup fees'
      ],
      limitations: [
        'Limited to 100 patients',
        'Basic AI features only',
        'Standard support',
        'No white-label branding'
      ],
      cta: 'Start Free Trial',
      highlight: 'Most Popular for New Doctors'
    },
    {
      id: 'professional',
      name: 'Professional',
      description: 'For established individual practitioners',
      price: { monthly: 2999, yearly: 29990 },
      originalPrice: { monthly: 4999, yearly: 59988 },
      isPopular: true,
      features: [
        'Everything in Free Trial',
        'Unlimited patients',
        'Advanced analytics & reports',
        'AI-powered insights',
        'Priority support',
        'Custom branding',
        'Multi-language support',
        'API access',
        'Advanced scheduling',
        'Telemedicine integration',
        'Prescription management',
        'Revenue tracking'
      ],
      cta: 'Choose Professional',
      highlight: 'Best Value for Solo Practice'
    },
    {
      id: 'premium',
      name: 'Premium',
      description: 'For doctors with advanced needs',
      price: { monthly: 4999, yearly: 49990 },
      originalPrice: { monthly: 7999, yearly: 95988 },
      isPopular: false,
      features: [
        'Everything in Professional',
        'Advanced AI diagnostics',
        'Custom workflows',
        'Integration with lab systems',
        'Advanced reporting suite',
        'White-label solutions',
        'Dedicated account manager',
        '24/7 premium support',
        'Custom integrations',
        'Advanced security features',
        'Compliance management',
        'Training & onboarding'
      ],
      cta: 'Choose Premium',
      highlight: 'Complete Healthcare Solution'
    }
  ];

  const organizationPlans = [
    {
      id: 'clinic-starter',
      name: 'Clinic Starter',
      description: 'Perfect for small clinics and practices',
      price: { monthly: 9999, yearly: 99990 },
      originalPrice: { monthly: 15999, yearly: 191988 },
      isPopular: false,
      seats: 'Up to 5 doctors',
      features: [
        'Multi-doctor management',
        'Centralized dashboard',
        'Team scheduling',
        'Patient sharing',
        'Basic analytics',
        'Role-based access',
        'Standard support',
        'Basic integrations'
      ],
      cta: 'Start Clinic Trial',
      highlight: 'Perfect for Small Teams'
    },
    {
      id: 'hospital-pro',
      name: 'Hospital Pro',
      description: 'For hospitals and large practices',
      price: { monthly: 19999, yearly: 199990 },
      originalPrice: { monthly: 29999, yearly: 359988 },
      isPopular: true,
      seats: 'Up to 25 doctors',
      features: [
        'Everything in Clinic Starter',
        'Advanced team management',
        'Department organization',
        'Advanced analytics',
        'Custom workflows',
        'Integration hub',
        'Priority support',
        'Training included',
        'Custom branding',
        'Advanced security',
        'Compliance tools',
        'API access'
      ],
      cta: 'Choose Hospital Pro',
      highlight: 'Most Popular for Hospitals'
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      description: 'For large healthcare organizations',
      price: { monthly: 'Custom', yearly: 'Custom' },
      originalPrice: null,
      isPopular: false,
      seats: 'Unlimited doctors',
      features: [
        'Everything in Hospital Pro',
        'Unlimited users',
        'Custom development',
        'On-premise deployment',
        'Advanced integrations',
        'Dedicated infrastructure',
        '24/7 dedicated support',
        'Custom training program',
        'SLA guarantees',
        'Advanced security',
        'Regulatory compliance',
        'Custom reporting'
      ],
      cta: 'Contact Sales',
      highlight: 'Tailored Healthcare Solutions'
    }
  ];

  const aiAddOns = [
    {
      name: 'AI Insights Pro',
      description: 'Advanced AI-powered patient insights and recommendations',
      price: { monthly: 1999, yearly: 19990, payPerUse: 25 },
      features: [
        'AI-generated patient summaries',
        'Symptom analysis with confidence scores',
        'Treatment recommendations',
        'Drug interaction alerts',
        'Risk assessment'
      ]
    },
    {
      name: 'AI Diagnostics Suite',
      description: 'Complete AI diagnostic and imaging analysis',
      price: { monthly: 2999, yearly: 29990, payPerUse: 50 },
      features: [
        'Medical image analysis',
        'Lab result interpretation',
        'Differential diagnosis suggestions',
        'Clinical decision support',
        'Predictive analytics'
      ]
    }
  ];

  const currentPlans = planType === 'individual' ? individualPlans : organizationPlans;

  const formatPrice = (price) => {
    if (typeof price === 'string') return price;
    return `₹${price.toLocaleString('en-IN')}`;
  };

  const getDiscount = (original, current) => {
    if (!original || typeof current === 'string') return 0;
    return Math.round(((original - current) / original) * 100);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center mb-6"
          >
            <Heart className="h-12 w-12 text-blue-600 mr-4" />
            <h1 className="text-4xl font-bold text-gray-900">MediIntel Pricing</h1>
          </motion.div>
          <p className="text-xl text-gray-600 mb-8">
            Choose the perfect plan to transform your healthcare practice
          </p>
          
          {/* Plan Type Toggle */}
          <div className="flex items-center justify-center mb-8">
            <div className="bg-white rounded-lg p-1 shadow-sm border border-gray-200">
              <button
                onClick={() => setPlanType('individual')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
                  planType === 'individual'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Individual Doctors
              </button>
              <button
                onClick={() => setPlanType('organization')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-colors ${
                  planType === 'organization'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Clinics & Hospitals
              </button>
            </div>
          </div>

          {/* Billing Cycle Toggle */}
          <div className="flex items-center justify-center">
            <div className="bg-white rounded-lg p-1 shadow-sm border border-gray-200">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  billingCycle === 'yearly'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Yearly
                <span className="ml-1 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  Save 17%
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {currentPlans.map((plan, index) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`relative bg-white rounded-2xl shadow-lg border-2 transition-all hover:shadow-xl ${
                plan.isPopular
                  ? 'border-blue-500 ring-4 ring-blue-500 ring-opacity-20'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {plan.isPopular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-medium flex items-center">
                    <Star className="h-4 w-4 mr-1" />
                    Most Popular
                  </span>
                </div>
              )}

              <div className="p-8">
                {/* Plan Header */}
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                  <p className="text-gray-600 mb-4">{plan.description}</p>
                  
                  {plan.seats && (
                    <p className="text-sm text-blue-600 font-medium mb-2">{plan.seats}</p>
                  )}

                  <div className="mb-4">
                    {typeof plan.price[billingCycle] === 'string' ? (
                      <div className="text-3xl font-bold text-gray-900">
                        {plan.price[billingCycle]}
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center justify-center">
                          <span className="text-3xl font-bold text-gray-900">
                            {formatPrice(plan.price[billingCycle])}
                          </span>
                          <span className="text-gray-600 ml-2">
                            /{billingCycle === 'monthly' ? 'month' : 'year'}
                          </span>
                        </div>
                        {plan.originalPrice && (
                          <div className="flex items-center justify-center mt-2">
                            <span className="text-lg text-gray-500 line-through mr-2">
                              {formatPrice(plan.originalPrice[billingCycle])}
                            </span>
                            <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                              {getDiscount(plan.originalPrice[billingCycle], plan.price[billingCycle])}% OFF
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {plan.duration && (
                    <p className="text-sm text-blue-600 font-medium">{plan.duration}</p>
                  )}

                  {plan.highlight && (
                    <p className="text-sm text-gray-500 italic">{plan.highlight}</p>
                  )}
                </div>

                {/* Features */}
                <div className="mb-8">
                  <ul className="space-y-3">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start">
                        <Check className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.limitations && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <p className="text-sm font-medium text-gray-900 mb-3">Limitations:</p>
                      <ul className="space-y-2">
                        {plan.limitations.map((limitation, idx) => (
                          <li key={idx} className="flex items-start">
                            <X className="h-4 w-4 text-gray-400 mr-2 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-gray-600">{limitation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* CTA Button */}
                <Link
                  to={plan.id === 'enterprise' ? '/contact' : '/doctor/register'}
                  className={`w-full py-3 px-6 rounded-lg font-medium text-center transition-colors block ${
                    plan.isPopular
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        {/* AI Add-ons */}
        <div className="mb-16">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">AI-Powered Add-ons</h2>
            <p className="text-lg text-gray-600">
              Enhance your practice with cutting-edge AI technology
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {aiAddOns.map((addon, index) => (
              <motion.div
                key={addon.name}
                initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-xl shadow-lg border border-gray-200 p-8"
              >
                <div className="flex items-center mb-4">
                  <Brain className="h-8 w-8 text-purple-600 mr-3" />
                  <h3 className="text-xl font-bold text-gray-900">{addon.name}</h3>
                </div>
                
                <p className="text-gray-600 mb-6">{addon.description}</p>

                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">
                      {formatPrice(addon.price.monthly)}
                    </p>
                    <p className="text-sm text-gray-600">per month</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">
                      {formatPrice(addon.price.yearly)}
                    </p>
                    <p className="text-sm text-gray-600">per year</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-gray-900">
                      {formatPrice(addon.price.payPerUse)}
                    </p>
                    <p className="text-sm text-gray-600">per use</p>
                  </div>
                </div>

                <ul className="space-y-2 mb-6">
                  {addon.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start">
                      <Zap className="h-4 w-4 text-purple-500 mr-2 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button className="w-full py-2 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                  Add to Plan
                </button>
              </motion.div>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-16">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-8">
            Frequently Asked Questions
          </h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Is there a free trial?</h4>
                <p className="text-gray-600">Yes! We offer a 90-day free trial with access to all core features.</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Can I change plans anytime?</h4>
                <p className="text-gray-600">Absolutely! You can upgrade or downgrade your plan at any time.</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">What payment methods do you accept?</h4>
                <p className="text-gray-600">We accept all major credit cards, UPI, net banking, and digital wallets.</p>
              </div>
            </div>
            <div className="space-y-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Is my data secure?</h4>
                <p className="text-gray-600">Yes, we use enterprise-grade security and comply with healthcare regulations.</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Do you offer customer support?</h4>
                <p className="text-gray-600">Yes, we provide 24/7 support via chat, email, and phone for all paid plans.</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Can I cancel anytime?</h4>
                <p className="text-gray-600">Yes, you can cancel your subscription anytime with no cancellation fees.</p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-12 text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Practice?</h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of doctors who trust MediIntel for their healthcare needs
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/doctor/register"
              className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Start Free Trial
            </Link>
            <Link
              to="/contact"
              className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
