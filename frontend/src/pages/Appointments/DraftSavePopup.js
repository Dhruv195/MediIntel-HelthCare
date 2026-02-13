import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Save, Trash2, X } from 'lucide-react';

const DraftSavePopup = ({ isOpen, onSave, onDiscard, onCancel }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-25 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel}
          />
          
          {/* Popup */}
          <motion.div
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md mx-4"
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.95 }}
            transition={{ type: "spring", duration: 0.3 }}
          >
            <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-6">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <AlertCircle className="h-6 w-6 text-amber-500" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Save Booking Draft?
                    </h3>
                  </div>
                </div>
                <button
                  onClick={onCancel}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Content */}
              <div className="mb-6">
                <p className="text-gray-600">
                  Do you want to save this booking as a draft before leaving? You can continue from where you left off later.
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={onSave}
                  className="flex-1 btn btn-primary flex items-center justify-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save Draft
                </button>
                <button
                  onClick={onDiscard}
                  className="flex-1 btn btn-outline-danger flex items-center justify-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Discard
                </button>
                <button
                  onClick={onCancel}
                  className="flex-1 btn btn-outline"
                >
                  Cancel
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default DraftSavePopup;
