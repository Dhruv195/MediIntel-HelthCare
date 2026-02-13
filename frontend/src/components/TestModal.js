import React from 'react';
import { createPortal } from 'react-dom';

const TestModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const modalContent = (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div 
        style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          padding: '20px',
          maxWidth: '500px',
          width: '100%',
          maxHeight: '80vh',
          overflow: 'auto'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>Test Modal</h2>
        <p>This is a test modal to verify positioning works correctly.</p>
        <button onClick={onClose} style={{ padding: '10px 20px', marginTop: '20px' }}>
          Close
        </button>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default TestModal;
