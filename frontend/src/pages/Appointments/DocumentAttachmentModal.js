import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X,
  Search,
  Filter,
  Calendar,
  FileText,
  Image,
  Upload,
  CheckSquare,
  Square,
  Download,
  Eye
} from 'lucide-react';
import Modal from '../../components/ui/Modal';

const DocumentAttachmentModal = ({ isOpen, onClose, selectedDocuments, onDocumentsChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('existing');

  // Mock patient documents - would come from backend
  const mockDocuments = [
    {
      id: 1,
      name: 'Blood Test Results - Complete Blood Count',
      type: 'Lab Report',
      category: 'Laboratory',
      date: '2024-01-15',
      size: '2.3 MB',
      format: 'PDF',
      description: 'Complete blood count with differential'
    },
    {
      id: 2,
      name: 'Chest X-Ray - PA View',
      type: 'Imaging',
      category: 'Radiology',
      date: '2024-01-10',
      size: '5.1 MB',
      format: 'DICOM',
      description: 'Posteroanterior chest radiograph'
    },
    {
      id: 3,
      name: 'Prescription - Hypertension Medication',
      type: 'Prescription',
      category: 'Medication',
      date: '2024-01-05',
      size: '0.8 MB',
      format: 'PDF',
      description: 'ACE inhibitor prescription for blood pressure management'
    },
    {
      id: 4,
      name: 'ECG Report - 12 Lead',
      type: 'Diagnostic',
      category: 'Cardiology',
      date: '2023-12-20',
      size: '1.2 MB',
      format: 'PDF',
      description: 'Electrocardiogram showing normal sinus rhythm'
    },
    {
      id: 5,
      name: 'MRI Brain - Contrast Enhanced',
      type: 'Imaging',
      category: 'Radiology',
      date: '2023-12-15',
      size: '45.2 MB',
      format: 'DICOM',
      description: 'Brain MRI with gadolinium contrast'
    },
    {
      id: 6,
      name: 'Lipid Profile',
      type: 'Lab Report',
      category: 'Laboratory',
      date: '2023-11-30',
      size: '1.8 MB',
      format: 'PDF',
      description: 'Cholesterol and triglyceride levels'
    },
    {
      id: 7,
      name: 'Vaccination Record',
      type: 'Medical Record',
      category: 'Immunization',
      date: '2023-11-15',
      size: '0.5 MB',
      format: 'PDF',
      description: 'COVID-19 and flu vaccination records'
    },
    {
      id: 8,
      name: 'Allergy Test Results',
      type: 'Lab Report',
      category: 'Allergy',
      date: '2023-10-22',
      size: '3.1 MB',
      format: 'PDF',
      description: 'Comprehensive allergy panel results'
    }
  ];

  useEffect(() => {
    setDocuments(mockDocuments);
  }, []);

  const filteredDocuments = documents.filter(doc => {
    let matches = true;

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      matches = matches && (
        doc.name.toLowerCase().includes(searchLower) ||
        doc.description.toLowerCase().includes(searchLower) ||
        doc.type.toLowerCase().includes(searchLower) ||
        doc.category.toLowerCase().includes(searchLower)
      );
    }

    if (typeFilter) {
      matches = matches && doc.type.toLowerCase().includes(typeFilter.toLowerCase());
    }

    if (categoryFilter) {
      matches = matches && doc.category.toLowerCase().includes(categoryFilter.toLowerCase());
    }

    if (dateFilter) {
      const docDate = new Date(doc.date);
      const filterDate = new Date(dateFilter);
      const diffTime = Math.abs(docDate - filterDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      switch (dateFilter) {
        case 'last-week':
          matches = matches && diffDays <= 7;
          break;
        case 'last-month':
          matches = matches && diffDays <= 30;
          break;
        case 'last-3-months':
          matches = matches && diffDays <= 90;
          break;
        case 'last-year':
          matches = matches && diffDays <= 365;
          break;
        default:
          break;
      }
    }

    return matches;
  });

  const handleDocumentToggle = (doc) => {
    const isSelected = selectedDocuments.find(d => d.id === doc.id);
    if (isSelected) {
      onDocumentsChange(selectedDocuments.filter(d => d.id !== doc.id));
    } else {
      onDocumentsChange([...selectedDocuments, doc]);
    }
  };

  const handleSelectAll = () => {
    if (selectedDocuments.length === filteredDocuments.length) {
      onDocumentsChange([]);
    } else {
      onDocumentsChange(filteredDocuments);
    }
  };

  const handleFileUpload = (files) => {
    const newDocs = Array.from(files).map((file, index) => ({
      id: Date.now() + index,
      name: file.name,
      type: 'Uploaded Document',
      category: 'Upload',
      date: new Date().toISOString().split('T')[0],
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      format: file.name.split('.').pop().toUpperCase(),
      description: 'Newly uploaded document',
      file: file
    }));

    onDocumentsChange([...selectedDocuments, ...newDocs]);
  };

  const getDocumentIcon = (type) => {
    switch (type.toLowerCase()) {
      case 'imaging':
        return <Image className="h-5 w-5 text-blue-600" />;
      case 'lab report':
        return <FileText className="h-5 w-5 text-green-600" />;
      case 'prescription':
        return <FileText className="h-5 w-5 text-purple-600" />;
      case 'diagnostic':
        return <FileText className="h-5 w-5 text-red-600" />;
      case 'medical record':
        return <FileText className="h-5 w-5 text-gray-600" />;
      default:
        return <FileText className="h-5 w-5 text-gray-600" />;
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setDateFilter('');
    setTypeFilter('');
    setCategoryFilter('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Attach Documents"
      maxWidth="max-w-6xl"
      showCloseButton={true}
    >
      <div className="flex flex-col h-full">


        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'existing', label: 'Existing Documents', count: documents.length },
              { id: 'upload', label: 'Upload New', count: null }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className="ml-2 bg-gray-100 text-gray-600 py-1 px-2 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'existing' ? (
            <div className="h-full flex flex-col">
              {/* Filters */}
              <div className="p-6 border-b border-gray-200 bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search documents..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>

                  {/* Date Filter */}
                  <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">All Dates</option>
                    <option value="last-week">Last Week</option>
                    <option value="last-month">Last Month</option>
                    <option value="last-3-months">Last 3 Months</option>
                    <option value="last-year">Last Year</option>
                  </select>

                  {/* Type Filter */}
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">All Types</option>
                    <option value="Lab Report">Lab Reports</option>
                    <option value="Imaging">Imaging</option>
                    <option value="Prescription">Prescriptions</option>
                    <option value="Diagnostic">Diagnostic</option>
                    <option value="Medical Record">Medical Records</option>
                  </select>

                  {/* Category Filter */}
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">All Categories</option>
                    <option value="Laboratory">Laboratory</option>
                    <option value="Radiology">Radiology</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Medication">Medication</option>
                    <option value="Immunization">Immunization</option>
                    <option value="Allergy">Allergy</option>
                  </select>
                </div>

                {/* Filter Actions */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={handleSelectAll}
                      className="flex items-center text-sm text-primary-600 hover:text-primary-700"
                    >
                      {selectedDocuments.length === filteredDocuments.length ? (
                        <CheckSquare className="h-4 w-4 mr-1" />
                      ) : (
                        <Square className="h-4 w-4 mr-1" />
                      )}
                      Select All ({filteredDocuments.length})
                    </button>
                    <span className="text-sm text-gray-600">
                      {selectedDocuments.length} selected
                    </span>
                  </div>
                  <button
                    onClick={clearFilters}
                    className="text-sm text-gray-600 hover:text-gray-800"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>

              {/* Document List */}
              <div className="flex-1 overflow-y-auto p-6">
                {loading ? (
                  <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
                  </div>
                ) : filteredDocuments.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">No documents found</p>
                    <p className="text-gray-400">Try adjusting your search criteria</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {filteredDocuments.map((doc) => {
                      const isSelected = selectedDocuments.find(d => d.id === doc.id);
                      return (
                        <motion.div
                          key={doc.id}
                          className={`border rounded-lg p-4 cursor-pointer transition-all hover:shadow-md ${
                            isSelected
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => handleDocumentToggle(doc)}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                        >
                          <div className="flex items-start space-x-4">
                            {/* Checkbox */}
                            <div className="flex-shrink-0 mt-1">
                              {isSelected ? (
                                <CheckSquare className="h-5 w-5 text-primary-600" />
                              ) : (
                                <Square className="h-5 w-5 text-gray-400" />
                              )}
                            </div>

                            {/* Document Icon */}
                            <div className="flex-shrink-0">
                              {getDocumentIcon(doc.type)}
                            </div>

                            {/* Document Info */}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-gray-900 truncate">{doc.name}</h4>
                              <p className="text-sm text-gray-600 mt-1">{doc.description}</p>
                              <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                                <span className="flex items-center">
                                  <Calendar className="h-3 w-3 mr-1" />
                                  {new Date(doc.date).toLocaleDateString()}
                                </span>
                                <span>{doc.type}</span>
                                <span>{doc.category}</span>
                                <span>{doc.size}</span>
                                <span>{doc.format}</span>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Preview document
                                  alert('Preview functionality would be implemented here');
                                }}
                                className="p-1 text-gray-400 hover:text-gray-600"
                                title="Preview"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Download document
                                  alert('Download functionality would be implemented here');
                                }}
                                className="p-1 text-gray-400 hover:text-gray-600"
                                title="Download"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Upload Tab */
            <div className="p-6">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
                <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload New Documents</h3>
                <p className="text-gray-600 mb-6">
                  Drag and drop files here or click to browse
                </p>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.dicom"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="btn btn-primary cursor-pointer">
                  Choose Files
                </label>
                <p className="text-sm text-gray-500 mt-4">
                  Supported formats: PDF, JPG, PNG, DOC, DOCX, DICOM (Max 50MB each)
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-600">
            {selectedDocuments.length} document{selectedDocuments.length !== 1 ? 's' : ''} selected
          </div>
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="btn btn-outline"
            >
              Cancel
            </button>
            <button
              onClick={onClose}
              className="btn btn-primary"
              disabled={selectedDocuments.length === 0}
            >
              Attach Selected ({selectedDocuments.length})
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default DocumentAttachmentModal;
