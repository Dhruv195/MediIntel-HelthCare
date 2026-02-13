import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  FileText,
  Calendar,
  User,
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  Stethoscope,
  Brain,
  Download
} from 'lucide-react';
import diagnosticService from '../../services/diagnosticService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const ReportDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchReport();
  }, [id]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await diagnosticService.getReport(id);
      // Backend returns { report } so we need to extract the report
      setReport(response.report || response);
    } catch (err) {
      console.error('Failed to fetch report:', err);
      setError('Failed to load diagnostic report');
    } finally {
      setLoading(false);
    }
  };

  const updateReportStatus = async (newStatus) => {
    try {
      setUpdating(true);
      await diagnosticService.updateReport(id, { status: newStatus });
      
      // Refresh report details
      await fetchReport();
      
    } catch (err) {
      console.error('Failed to update report status:', err);
      setError('Failed to update report status');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending-review':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      case 'reviewed':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'requires-attention':
        return <AlertCircle className="h-5 w-5 text-red-600" />;
      default:
        return <FileText className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending-review':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'reviewed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'requires-attention':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'low':
        return 'text-green-600 bg-green-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'high':
        return 'text-orange-600 bg-orange-100';
      case 'critical':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <motion.div 
        className="card text-center"
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
      >
        <AlertCircle className="h-16 w-16 text-red-600 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Report</h2>
        <p className="text-gray-600 mb-6">{error}</p>
        <button
          onClick={() => navigate('/diagnostics')}
          className="btn btn-primary"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Reports
        </button>
      </motion.div>
    );
  }

  if (!report) {
    return (
      <motion.div 
        className="card text-center"
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
      >
        <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Report Not Found</h2>
        <p className="text-gray-600 mb-6">The requested diagnostic report could not be found.</p>
        <button
          onClick={() => navigate('/diagnostics')}
          className="btn btn-primary"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Reports
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/diagnostics')}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Reports
          </button>
          
          <div className="flex items-center space-x-4">
            <div className={`px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor(report.status)}`}>
              <div className="flex items-center">
                {getStatusIcon(report.status)}
                <span className="ml-2">{report.status?.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</span>
              </div>
            </div>
            
            <button className="btn btn-secondary">
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Report ID</h3>
            <p className="font-mono text-sm text-gray-900">{report._id}</p>
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Created</h3>
            <p className="text-gray-900">{new Date(report.createdAt).toLocaleDateString()}</p>
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Severity</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(report.severity)}`}>
              {report.severity?.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Doctor Status Controls */}
      {user?.role === 'doctor' && report.status !== 'completed' && report.status !== 'archived' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Actions</h3>
          <div className="flex flex-wrap gap-3">
            {report.status === 'pending-review' && (
              <>
                <button
                  onClick={() => updateReportStatus('reviewed')}
                  disabled={updating}
                  className="btn btn-primary"
                >
                  {updating ? 'Updating...' : 'Mark as Reviewed'}
                </button>
                <button
                  onClick={() => updateReportStatus('completed')}
                  disabled={updating}
                  className="btn btn-success"
                >
                  {updating ? 'Updating...' : 'Complete Review'}
                </button>
              </>
            )}
            {report.status === 'reviewed' && (
              <>
                <button
                  onClick={() => updateReportStatus('completed')}
                  disabled={updating}
                  className="btn btn-primary"
                >
                  {updating ? 'Updating...' : 'Mark as Completed'}
                </button>
                <button
                  onClick={() => updateReportStatus('pending-review')}
                  disabled={updating}
                  className="btn btn-secondary"
                >
                  {updating ? 'Updating...' : 'Request Review'}
                </button>
              </>
            )}
            <button
              onClick={() => updateReportStatus('archived')}
              disabled={updating}
              className="btn btn-secondary"
            >
              {updating ? 'Updating...' : 'Archive Report'}
            </button>
          </div>
        </div>
      )}

      {/* Patient & Doctor Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <User className="h-5 w-5 mr-2" />
            Patient Information
          </h3>
          
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Name:</span>
              <p className="text-gray-900">{report.patientId?.name || 'Unknown'}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Email:</span>
              <p className="text-gray-900">{report.patientId?.email || 'Unknown'}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-500">Age:</span>
                <p className="text-gray-900">{report.patientId?.age || 'Unknown'}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Gender:</span>
                <p className="text-gray-900">{report.patientId?.gender || 'Unknown'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Stethoscope className="h-5 w-5 mr-2" />
            Assigned Doctor
          </h3>
          
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Name:</span>
              <p className="text-gray-900">Dr. {report.doctorId?.name || 'Unknown'}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Email:</span>
              <p className="text-gray-900">{report.doctorId?.email || 'Unknown'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Symptoms */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Activity className="h-5 w-5 mr-2" />
          Symptoms Reported
        </h3>
        
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-gray-800 leading-relaxed">{report.symptoms}</p>
        </div>
        
        {report.urgencyLevel && (
          <div className="mt-4">
            <span className="text-sm font-medium text-gray-500">Urgency Level:</span>
            <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
              {report.urgencyLevel.toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {/* AI Analysis */}
      {(report.aiAnalysis?.nlpResult || report.aiAnalysis?.visionResult) && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Brain className="h-5 w-5 mr-2" />
            AI Analysis Results
          </h3>
          
          <div className="space-y-4">
            {/* NLP Analysis */}
            {report.aiAnalysis?.nlpResult && (
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Symptom Analysis:</h4>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-blue-800">{report.aiAnalysis.nlpResult.analysis}</p>
                </div>
                
                {report.aiAnalysis.nlpResult.keywords && report.aiAnalysis.nlpResult.keywords.length > 0 && (
                  <div className="mt-3">
                    <h5 className="font-medium text-gray-600 mb-2">Key Symptoms Identified:</h5>
                    <div className="flex flex-wrap gap-2">
                      {report.aiAnalysis.nlpResult.keywords.map((keyword, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {report.aiAnalysis.nlpResult.possibleConditions && report.aiAnalysis.nlpResult.possibleConditions.length > 0 && (
                  <div className="mt-3">
                    <h5 className="font-medium text-gray-600 mb-2">Possible Conditions:</h5>
                    <div className="space-y-2">
                      {report.aiAnalysis.nlpResult.possibleConditions.map((condition, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                          <span className="text-gray-800">{condition.condition}</span>
                          {condition.confidence && (
                            <span className="text-sm text-gray-600">
                              {Math.round(condition.confidence * 100)}% confidence
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {report.aiAnalysis.nlpResult.recommendedActions && report.aiAnalysis.nlpResult.recommendedActions.length > 0 && (
                  <div className="mt-3">
                    <h5 className="font-medium text-gray-600 mb-2">Recommendations:</h5>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <ul className="list-disc list-inside space-y-1">
                        {report.aiAnalysis.nlpResult.recommendedActions.map((action, index) => (
                          <li key={index} className="text-yellow-800">{action}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                
                {report.aiAnalysis.nlpResult.processedAt && (
                  <p className="text-sm text-gray-500 mt-2">
                    Analyzed on {new Date(report.aiAnalysis.nlpResult.processedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            )}

            {/* Vision Analysis */}
            {report.aiAnalysis?.visionResult && (
              <div className="mt-6">
                <h4 className="font-medium text-gray-700 mb-2">Image Analysis:</h4>
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <p className="text-purple-800">{report.aiAnalysis.visionResult.analysis}</p>
                </div>
                
                {report.aiAnalysis.visionResult.processedAt && (
                  <p className="text-sm text-gray-500 mt-2">
                    Analyzed on {new Date(report.aiAnalysis.visionResult.processedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Doctor's Review */}
      {report.doctorReview && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Stethoscope className="h-5 w-5 mr-2" />
            Doctor's Review
          </h3>
          
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800">{report.doctorReview}</p>
          </div>
          
          {report.reviewedAt && (
            <p className="text-sm text-gray-500 mt-2">
              Reviewed on {new Date(report.reviewedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      )}

      {/* Additional Notes */}
      {report.notes && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Notes</h3>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-gray-800">{report.notes}</p>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default ReportDetails;