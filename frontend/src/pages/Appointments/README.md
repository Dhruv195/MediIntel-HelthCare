# Unified Appointment Module

## Overview
This module replaces the previous separate appointment components with a unified, integrated appointment interface that includes both appointment management and a multi-step booking wizard.

## Components

### UnifiedAppointments.js
Main component that handles:
- Appointment list display with tabs (upcoming, past, cancelled, all, drafts)
- Search and filtering functionality
- Draft management and display
- Integration with the booking wizard modal

### BookingWizard.js
Multi-step appointment booking wizard with 4 steps:

1. **Doctor Selection**: Table-like display with doctor info, clinic details, scoring, distance, and insurance status
2. **Symptom Analysis & Details**: Integrated symptom analyzer or manual entry, appointment type/priority selection
3. **Date & Time Selection**: Urgency selection, date picker, time range selector with tentative time calculation
4. **Review & Confirm**: Summary display with document attachment options

### BookingSidebar.js
Collapsible sidebar component showing:
- Booking details summary
- Selected doctor information
- Patient details
- Symptom information
- Date/time details
- Progress indicator

## Features

### Multi-Step Wizard Flow
- Step-by-step appointment booking process
- Form validation at each step
- Progress indicator and navigation
- Draft saving capability

### Doctor Selection
- Search functionality by name
- Filter by specialty
- Display doctor score (with modal details on click)
- Show distance from patient location
- Insurance acceptance status
- Clickable doctor names for details
- Row selection for doctor choice

### Symptom Analysis Integration
- Direct embedding of SymptomAnalyzer component
- AI-powered symptom analysis
- Manual symptom entry option
- Analysis report auto-attachment

### Date & Time Selection
- Urgency level selection (Normal/Urgent/Emergency)
- Date picker with validation
- Time range selection
- Tentative time calculation based on doctor's average consultation time
- Emergency appointments get immediate scheduling

### Document Management
- Auto-attachment of symptom analysis reports
- Selection from existing patient documents
- New document upload capability
- Document type classification

### Draft Functionality
- Automatic draft saving when navigating away
- Draft persistence in localStorage
- Resume from saved step
- Draft deletion capability
- Drafts tab in main appointment list

### Responsive Design
- Mobile-friendly interface
- Sidebar collapses on smaller screens
- Touch-friendly interactions
- Optimized for both desktop and mobile

## Usage

The unified appointment module is now the default appointment interface accessible via `/appointments`. The booking wizard opens as a modal when clicking "Book Appointment" button.

## Migration Notes

- Old `Appointments.js` and `BookAppointment.js` components are deprecated
- Routing has been updated to use `UnifiedAppointments.js`
- Sidebar navigation updated to remove separate "Book Appointment" link
- All existing appointment functionality is preserved and enhanced

## Backend Integration

The component integrates with existing backend APIs:
- `appointmentService` for appointment CRUD operations
- `userService` for doctor listings
- `diagnosticService` for symptom analysis
- Draft management is currently client-side using localStorage

## Future Enhancements

- Server-side draft persistence
- Real-time availability checking
- Doctor profile integration
- Insurance validation
- Distance calculation based on actual patient location
- Score calculation with real metrics
