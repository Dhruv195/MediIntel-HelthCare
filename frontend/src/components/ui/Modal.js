import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const Modal = ({ 
  isOpen, 
  onClose, 
  title, 
  children, 
  maxWidth = 'max-w-6xl',
  showCloseButton = true 
}) => {
  // Create modal root element if it doesn't exist
  useEffect(() => {
    let modalRoot = document.getElementById('modal-root');
    if (!modalRoot) {
      modalRoot = document.createElement('div');
      modalRoot.id = 'modal-root';
      modalRoot.style.position = 'fixed';
      modalRoot.style.top = '0';
      modalRoot.style.left = '0';
      modalRoot.style.zIndex = '99999';
      document.body.appendChild(modalRoot);
    }
    
    return () => {
      // Clean up if component unmounts
      const modalRoot = document.getElementById('modal-root');
      if (modalRoot && modalRoot.children.length === 0) {
        document.body.removeChild(modalRoot);
      }
    };
  }, []);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      const scrollY = window.pageYOffset;
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      document.body.setAttribute('data-scroll-y', scrollY.toString());
      
      return () => {
        const savedScrollY = document.body.getAttribute('data-scroll-y');
        document.body.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        document.body.removeAttribute('data-scroll-y');
        
        if (savedScrollY) {
          window.scrollTo(0, parseInt(savedScrollY, 10));
        }
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4"
      style={{
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100vw',
        height: '100vh',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        margin: '0',
        overflow: 'hidden'
      }}
      onClick={handleBackdropClick}
    >
      <div
        className={`bg-white rounded-lg shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
        style={{
          maxHeight: '90vh',
          width: '100%',
          position: 'relative',
          margin: 'auto',
          minHeight: '50vh'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-white">
            {title && <h2 className="text-2xl font-bold text-gray-900">{title}</h2>}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                type="button"
              >
                <X className="h-5 w-5 text-gray-600" />
              </button>
            )}
          </div>
        )}
        
        {/* Content */}
        <div 
          className="flex-1 overflow-y-auto"
          style={{
            maxHeight: title || showCloseButton ? 'calc(90vh - 80px)' : '90vh',
            minHeight: '0'
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, modalRoot);
};

export default Modal;
