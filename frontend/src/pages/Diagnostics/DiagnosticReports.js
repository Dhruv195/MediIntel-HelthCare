import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  FileText,
  Calendar,
  User,
  Activity,
  Eye,
  Filter,
  Search,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  Clock,
  Download
} from 'lucide-react';
import diagnosticService from '../../services/diagnosticService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const DiagnosticReports = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pagination, setPagination] = useState({
    current: 1,
    limit: 10,
    total: 0,
    pages: 1
  });

  useEffect(() => {
    fetchReports();
  }, [statusFilter, pagination.current]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page: pagination.current,
        limit: pagination.limit
      };

      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const response = await diagnosticService.getReports(params);
      
      setReports(response.reports || []);
      if (response.pagination) {
        setPagination(response.pagination);
      }

    } catch (err) {
      console.error('Failed to fetch diagnostic reports:', err);
      setError('Failed to load diagnostic reports');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending-review': return 'bg-yellow-100 text-yellow-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'pending-review': return <Clock className="h-4 w-4" />;
      case 'in-progress': return <Activity className="h-4 w-4" />;
      case 'cancelled': return <AlertCircle className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const filteredReports = reports.filter(report => {
    const matchesSearch = searchTerm === '' || 
      report.patientId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.doctorId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.symptoms?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, current: newPage }));
  };

  if (loading && reports.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Diagnostic Reports</h1>
          <p className="text-gray-600 mt-1">
            {user?.role === 'doctor' 
              ? 'Manage your patient reports and analysis'
              : 'View your medical reports and test results'
            }
          </p>
        </div>
        
        {user?.role === 'doctor' && (
          <button
            onClick={() => navigate('/diagnostics/analyze')}
            className="btn btn-primary flex items-center gap-2"
          >
            <FileText className="h-5 w-5" />
            Create Report
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search reports..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending-review">Pending Review</option>
              <option value="in-progress">In Progress</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reports List */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : filteredReports.length > 0 ? (
          <div className="space-y-4">
            {filteredReports.map((report) => (
              <motion.div
                key={report._id}
                className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 hover:shadow-md transition-all cursor-pointer"
                onClick={() => navigate(`/diagnostics/reports/${report._id}`)}
                whileHover={{ scale: 1.01 }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                        {user?.role === 'patient' 
                          ? (report.doctorId?.name?.charAt(0) || 'D')
                          : (report.patientId?.name?.charAt(0) || 'P')
                        }
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {user?.role === 'patient' 
                            ? `Report by Dr. ${report.doctorId?.name || 'Unknown Doctor'}`
                            : `Report for ${report.patientId?.name || 'Unknown Patient'}`
                          }
                        </h3>
                        <p className="text-sm text-gray-600">
                          Report #{report._id?.slice(-8)} • {new Date(report.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-1">Symptoms</p>
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {report.symptoms || 'No symptoms recorded'}
                        </p>
                      </div>
                      
                      {report.aiAnalysis?.summary && (
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-1">AI Analysis</p>
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {report.aiAnalysis.summary}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                        </div>
                        
                        {report.medicalImages && report.medicalImages.length > 0 && (
                          <div className="flex items-center space-x-1">
                            <FileText className="h-4 w-4" />
                            <span>{report.medicalImages.length} image(s)</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${getStatusColor(report.status)}`}>
                          {getStatusIcon(report.status)}
                          <span>{report.status?.replace('-', ' ').toUpperCase()}</span>
                        </span>
                        
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Reports Found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || statusFilter !== 'all'
                ? 'No reports match your current filters.'
                : user?.role === 'doctor'
                ? 'You haven\'t created any diagnostic reports yet.'
                : 'You don\'t have any diagnostic reports yet.'
              }
            </p>
            {user?.role === 'doctor' && (
              <button
                onClick={() => navigate('/diagnostics/analyze')}
                className="btn btn-primary"
              >
                Create Your First Report
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-700">
            Showing {((pagination.current - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.current * pagination.limit, pagination.total)} of{' '}
            {pagination.total} results
          </p>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handlePageChange(pagination.current - 1)}
              disabled={pagination.current === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>
            
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`px-3 py-1 text-sm border rounded-md ${
                  page === pagination.current
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'border-gray-300 hover:bg-gray-50'
                }`}
              >
                {page}
              </button>
            ))}
            
            <button
              onClick={() => handlePageChange(pagination.current + 1)}
              disabled={pagination.current === pagination.pages}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default DiagnosticReports;