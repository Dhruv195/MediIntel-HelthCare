import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  Image,
  X,
  AlertCircle,
  CheckCircle,
  FileText,
  Loader
} from 'lucide-react';
import diagnosticService from '../../services/diagnosticService';
import userService from '../../services/userService';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const ImageUpload = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrls, setPreviewUrls] = useState([]);
  
  const [formData, setFormData] = useState({
    doctorId: '',
    imageType: 'x-ray',
    bodyPart: '',
    symptoms: '',
    reportId: ''
  });

  const imageTypes = [
    { value: 'x-ray', label: 'X-Ray' },
    { value: 'mri', label: 'MRI' },
    { value: 'ct-scan', label: 'CT Scan' },
    { value: 'ultrasound', label: 'Ultrasound' },
    { value: 'photo', label: 'Photo' },
    { value: 'other', label: 'Other' }
  ];

  const commonBodyParts = [
    'Chest', 'Head', 'Abdomen', 'Spine', 'Knee', 'Shoulder', 
    'Hip', 'Hand', 'Foot', 'Neck', 'Pelvis', 'Other'
  ];

  const allowedFileTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
  const maxFileSize = 10 * 1024 * 1024; // 10MB

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    // Clean up preview URLs when component unmounts
    return () => {
      previewUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const fetchDoctors = async () => {
    try {
      const response = await userService.getDoctors();
      setDoctors(response.users || []);
    } catch (err) {
      console.error('Failed to fetch doctors:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError(null);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    validateAndSetFiles(files);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = Array.from(e.dataTransfer.files);
    validateAndSetFiles(files);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const validateAndSetFiles = (files) => {
    setError(null);
    
    // Validate file types
    const invalidFiles = files.filter(file => !allowedFileTypes.includes(file.type));
    if (invalidFiles.length > 0) {
      setError(`Invalid file type. Allowed types: JPEG, PNG, PDF`);
      return;
    }

    // Validate file sizes
    const oversizedFiles = files.filter(file => file.size > maxFileSize);
    if (oversizedFiles.length > 0) {
      setError(`File size exceeds 10MB limit`);
      return;
    }

    // Limit to 5 files
    if (files.length > 5) {
      setError('Maximum 5 files allowed at once');
      return;
    }

    setSelectedFiles(files);
    
    // Create preview URLs for images
    const urls = files
      .filter(file => file.type.startsWith('image/'))
      .map(file => URL.createObjectURL(file));
    setPreviewUrls(urls);
  };

  const removeFile = (index) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    
    // Clean up preview URL
    if (previewUrls[index]) {
      URL.revokeObjectURL(previewUrls[index]);
      const newUrls = previewUrls.filter((_, i) => i !== index);
      setPreviewUrls(newUrls);
    }
  };

  const validateForm = () => {
    if (selectedFiles.length === 0) {
      setError('Please select at least one file to upload');
      return false;
    }
    if (!formData.doctorId) {
      setError('Please select a doctor for consultation');
      return false;
    }
    if (!formData.bodyPart) {
      setError('Please specify the body part');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      setUploading(true);
      setError(null);
      setUploadProgress(0);

      const metadata = {
        doctorId: formData.doctorId,
        imageType: formData.imageType,
        bodyPart: formData.bodyPart,
        symptoms: formData.symptoms || 'Medical image analysis requested',
        reportId: formData.reportId || undefined
      };

      const response = await diagnosticService.uploadImages(
        selectedFiles,
        metadata,
        {
          onUploadProgress: (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        }
      );
      
      setSuccess(true);
      
      // Navigate to the diagnostic report after 2 seconds
      setTimeout(() => {
        if (response.diagnosticReport && response.diagnosticReport._id) {
          navigate(`/diagnostics/reports/${response.diagnosticReport._id}`);
        } else {
          navigate('/diagnostics/reports');
        }
      }, 2000);
      
    } catch (err) {
      console.error('Failed to upload images:', err);
      setError(err.message || 'Failed to upload images. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (success) {
    return (
      <motion.div
        className="max-w-2xl mx-auto text-center py-12"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Images Uploaded Successfully!</h2>
        <p className="text-gray-600 mb-4">
          Your medical images are being analyzed. Redirecting to your report...
        </p>
        <LoadingSpinner />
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Medical Image Upload</h1>
        <p className="text-gray-600 mt-1">
          Upload medical images for AI-powered analysis and doctor consultation
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* File Upload Area */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <Image className="h-5 w-5 mr-2 text-blue-600" />
            Upload Medical Images
          </h2>

          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors cursor-pointer"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
            
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-2">
              Drag and drop your medical images here, or click to browse
            </p>
            <p className="text-sm text-gray-500">
              Supported formats: JPEG, PNG, PDF (Max 10MB per file, up to 5 files)
            </p>
          </div>

          {/* Selected Files Preview */}
          {selectedFiles.length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="font-medium text-gray-900">Selected Files ({selectedFiles.length})</h3>
              
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="relative group">
                    <div className="border rounded-lg overflow-hidden bg-gray-50 aspect-square">
                      {file.type.startsWith('image/') && previewUrls[index] ? (
                        <img
                          src={previewUrls[index]}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileText className="h-12 w-12 text-gray-400" />
                        </div>
                      )}
                    </div>
                    
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    
                    <p className="text-xs text-gray-600 mt-1 truncate">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Image Details */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2 text-green-600" />
            Image Details
          </h2>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Image Type *
                </label>
                <select
                  name="imageType"
                  value={formData.imageType}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                >
                  {imageTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Body Part *
                </label>
                <select
                  name="bodyPart"
                  value={formData.bodyPart}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                >
                  <option value="">Select body part...</option>
                  {commonBodyParts.map((part) => (
                    <option key={part} value={part.toLowerCase()}>
                      {part}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Related Symptoms (Optional)
              </label>
              <textarea
                name="symptoms"
                value={formData.symptoms}
                onChange={handleInputChange}
                rows={3}
                placeholder="Describe any symptoms related to these images..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Doctor for Consultation *
              </label>
              <select
                name="doctorId"
                value={formData.doctorId}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="">Choose a doctor...</option>
                {doctors.filter(doctor => doctor && doctor._id).map((doctor) => (
                  <option key={doctor._id} value={doctor._id}>
                    Dr. {doctor.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Existing Report ID (Optional)
              </label>
              <input
                type="text"
                name="reportId"
                value={formData.reportId}
                onChange={handleInputChange}
                placeholder="If adding to existing report, enter report ID..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading || selectedFiles.length === 0}
            className="btn btn-primary flex items-center gap-2"
          >
            {uploading ? (
              <>
                <Loader className="h-5 w-5 animate-spin" />
                Uploading... {uploadProgress}%
              </>
            ) : (
              <>
                <Upload className="h-5 w-5" />
                Upload & Analyze
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default ImageUpload;