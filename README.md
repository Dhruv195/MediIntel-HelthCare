# 🏥 MediIntel - Intelligent Healthcare Management System

## 📋 Overview

**MediIntel** is a comprehensive, production-ready healthcare management platform that combines traditional clinic management with AI-powered diagnostic capabilities. The system provides seamless patient registration, appointment scheduling, queue management, diagnostic reporting, and multi-channel patient communication.

### 🌟 Key Features

- **🎯 Smart Patient Registration**: Auto-population for existing patients across multiple clinics
- **📅 Advanced Appointment Scheduling**: With time slot estimation and queue management
- **🤖 AI-Powered Diagnostics**: Symptom analysis and medical image processing
- **📱 Multi-Channel Notifications**: Email, SMS, and WhatsApp with tentative time slots
- **👥 Multi-Role Support**: Individual doctors, organizations, receptionists, and admins
- **🔐 Secure Authentication**: JWT-based with email verification and OTP support
- **📊 Real-time Analytics**: Comprehensive dashboard with insights and reporting
- **🏥 Queue Management**: Live queue tracking with estimated wait times

## 🚀 Quick Start

Choose your preferred setup method:

### 🎮 Option 1: Demo Mode (Fastest)
```bash
# Windows
start.bat

# Linux/macOS
./start.sh
```
- ✅ No dependencies required
- ✅ Mock data and demo features
- ❌ Limited functionality

### 🔧 Option 2: Local Development (Recommended)
```bash
# Windows
start-local.bat

# Linux/macOS  
./start-local.sh
```
- ✅ Full functionality
- ✅ Local MongoDB required
- ✅ Perfect for development

### 🐳 Option 3: Hybrid (Production-like)
```bash
# Windows
start-hybrid.bat

# Linux/macOS
./start-hybrid.sh
```
- ✅ AI services in Docker
- ✅ Best performance
- ✅ Production simulation

## 📋 Prerequisites

### Required for Local/Hybrid Setup
- **Node.js** v18+ → [Download](https://nodejs.org/)
- **MongoDB** Community → [Download](https://www.mongodb.com/try/download/community)

### Optional (for AI features)
- **Docker Desktop** → [Download](https://www.docker.com/products/docker-desktop/)
- **Python** 3.8+ → [Download](https://www.python.org/downloads/)

## 🔑 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Organization Admin** | admin@mediintel.com | password123 |
| **Individual Doctor** | doctor@mediintel.com | password123 |
| **Receptionist** | receptionist@mediintel.com | password123 |

## 🌐 Service URLs

| Service | URL | Purpose |
|---------|-----|---------|
| **Frontend** | http://localhost:3000 | Main application |
| **Backend API** | http://localhost:5000/api/v1 | REST API |
| **NLP Service** | http://localhost:8001/docs | Symptom analysis |
| **Vision Service** | http://localhost:8002/docs | Image analysis |
| **MongoDB** | localhost:27017 | Database |

## 🏗️ System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React App<br/>:3000]
    end
    
    subgraph "Backend Layer"
        B[Express.js API<br/>:5000]
        C[Authentication<br/>JWT + OTP]
        D[Notification System<br/>Email/SMS/WhatsApp]
    end
    
    subgraph "AI Services"
        E[NLP Service<br/>:8001]
        F[Vision Service<br/>:8002]
    end
    
    subgraph "Data Layer"
        G[(MongoDB<br/>:27017)]
    end
    
    subgraph "External Services"
        H[SendGrid<br/>Email]
        I[Twilio<br/>SMS/WhatsApp]
    end
    
    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    B --> G
    D --> H
    D --> I
```

## 🔧 Manual Setup (Advanced Users)

### 1. Clone Repository
```bash
git clone https://github.com/your-org/mediintel.git
cd mediintel
```

### 2. Backend Setup
```bash
cd backend
npm install

# Create environment file
cp env.example .env
# Edit .env with your configuration

# Start backend
npm start
```

### 3. Frontend Setup
```bash
cd frontend
npm install

# Create environment file
cp env.example .env
# Edit .env with your configuration

# Start frontend
npm start
```

### 4. Database Setup
```bash
# Start MongoDB service
# Windows: net start MongoDB
# Linux: sudo systemctl start mongod
# macOS: brew services start mongodb-community

# Initialize database (run once)
cd backend
node scripts/seed.js
```

### 5. AI Services (Optional)
```bash
# With Docker (Recommended)
docker-compose -f docker-compose-ai.yml up -d

# Without Docker
cd ai-services/nlp-service
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8001

cd ../vision-service
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8002
```

## ⚙️ Environment Configuration

### Backend Configuration (`backend/.env`)
```env
# Server
NODE_ENV=development
PORT=5000

# Database
MONGODB_URI=mongodb://localhost:27017/mediintel

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

# AI Services
NLP_SERVICE_URL=http://localhost:8001
VISION_SERVICE_URL=http://localhost:8002

# Email (SendGrid - Optional)
SENDGRID_API_KEY=your-sendgrid-api-key
FROM_EMAIL=noreply@yourdomain.com

# SMS/WhatsApp (Twilio - Optional)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=your-twilio-phone-number
TWILIO_WHATSAPP_NUMBER=whatsapp:+your-twilio-whatsapp-number
```

### Frontend Configuration (`frontend/.env`)
```env
REACT_APP_API_URL=http://localhost:5000/api/v1
```

## 🎯 Core Workflows

### Patient Registration & Visit Creation
```mermaid
sequenceDiagram
    participant R as Receptionist
    participant API as Backend
    participant P as Patient
    participant D as Doctor
    
    R->>API: Search patient by phone
    alt Patient exists in system
        API-->>R: Auto-populate details
    else New patient
        R->>API: Create new patient
    end
    
    R->>API: Create visit with doctor
    API->>P: Send confirmation (Email/SMS/WhatsApp)
    Note over P: Receives tentative appointment time
    
    D->>API: View queue
    D->>API: Call next patient
    API->>P: Send "You're up next" notification
```

### Appointment Booking with AI Analysis
```mermaid
sequenceDiagram
    participant P as Patient
    participant API as Backend
    participant NLP as AI Service
    participant D as Doctor
    
    P->>API: Start appointment booking
    P->>API: Describe symptoms
    API->>NLP: Analyze symptoms
    NLP-->>API: AI recommendations
    API-->>P: Show analysis + suggested doctors
    
    P->>API: Book appointment
    API->>P: Send confirmation with time slot
    API->>D: Notify new appointment
```

## 📱 Advanced Features

### 🔔 Smart Notification System
- **Email**: Professional HTML templates with clinic branding
- **SMS**: Concise messages with key information
- **WhatsApp**: Rich formatting with emojis and structure
- **Time Slots**: Automatic calculation based on queue position
- **Multi-language**: Support for different languages

### 🤖 AI-Powered Diagnostics
- **Symptom Analysis**: Natural language processing for symptom understanding
- **Medical Image Analysis**: X-ray, MRI, CT scan analysis
- **Diagnostic Reports**: Comprehensive reports with AI insights
- **Recommendation Engine**: Suggested treatments and specialist referrals

### 👥 Multi-Organization Support
- **Individual Doctors**: Personal practice management
- **Hospitals/Clinics**: Multi-doctor organization management
- **Patient Sharing**: Cross-organization patient records
- **Role-Based Access**: Granular permissions per role

### 📊 Analytics & Reporting
- **Queue Analytics**: Average wait times, patient flow
- **Doctor Performance**: Consultation times, patient satisfaction
- **Revenue Tracking**: Consultation fees, payment status
- **Patient Insights**: Visit frequency, condition patterns

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Email Verification**: Account verification via email OTP
- **Password Security**: Bcrypt hashing with salt
- **Role-Based Access Control**: Granular permissions
- **API Rate Limiting**: Protection against abuse
- **Data Encryption**: Sensitive data encryption

## 🛠️ Troubleshooting

### Common Issues

#### MongoDB Connection Error
```bash
# Check if MongoDB is running
mongosh --eval "db.stats()"

# Restart MongoDB
# Windows: net restart MongoDB
# Linux: sudo systemctl restart mongod
```

#### Port Already in Use
```bash
# Find process using port
netstat -ano | findstr :3000
netstat -ano | findstr :5000

# Kill process (Windows)
taskkill /PID <PID> /F

# Kill process (Linux/macOS)
kill -9 <PID>
```

#### AI Services Not Working
```bash
# Check Docker containers
docker ps

# Restart AI services
docker-compose -f docker-compose-ai.yml restart

# View logs
docker-compose -f docker-compose-ai.yml logs
```

### 📞 Getting Help

- **Documentation Issues**: Check setup guides in project
- **Feature Requests**: Create GitHub issues
- **Bug Reports**: Provide error logs and reproduction steps

## 🧪 Testing the System

### 1. Test Patient Registration
1. Login as receptionist
2. Go to "Register Patient"
3. Enter phone number → Should auto-populate if patient exists
4. Complete registration → Should receive notifications

### 2. Test Appointment Booking
1. Login as patient or use public booking
2. Select doctor and symptoms
3. Choose date/time → Should get confirmation with time slot
4. Check email/SMS for appointment details

### 3. Test Queue Management
1. Login as doctor
2. View "My Queue" → Should see waiting patients
3. Call next patient → Should update queue status
4. Complete consultation → Should mark as done

### 4. Test AI Features
1. Use symptom analyzer during booking
2. Upload medical images for analysis
3. View generated diagnostic reports
4. Check AI recommendations

## 🔄 Production Deployment

### Prerequisites for Production
- VPS/Cloud server (AWS, DigitalOcean, etc.)
- Domain name with SSL certificate
- SendGrid account for emails
- Twilio account for SMS/WhatsApp
- MongoDB Atlas or self-hosted MongoDB

### Deployment Steps
1. Set environment variables for production
2. Build frontend: `npm run build`
3. Configure reverse proxy (nginx)
4. Set up SSL certificate
5. Configure domain DNS
6. Start services with PM2

## 📊 System Requirements

### Minimum Requirements
- **RAM**: 4GB
- **Storage**: 10GB free space
- **CPU**: 2 cores
- **OS**: Windows 10, macOS 10.15, Ubuntu 18.04+

### Recommended Requirements
- **RAM**: 8GB+
- **Storage**: 20GB+ SSD
- **CPU**: 4+ cores
- **OS**: Latest versions

## 📦 Technology Stack

### Frontend
- **React.js** - UI framework
- **Redux Toolkit** - State management
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **Framer Motion** - Animations
- **React Hook Form** - Form handling

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Bcryptjs** - Password hashing

### AI Services
- **Python** - Programming language
- **FastAPI** - API framework
- **TensorFlow/PyTorch** - ML frameworks
- **OpenCV** - Image processing
- **NLTK/spaCy** - Natural language processing

### External Services
- **SendGrid** - Email delivery
- **Twilio** - SMS/WhatsApp
- **Docker** - Containerization

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/AmazingFeature`
3. Commit changes: `git commit -m 'Add AmazingFeature'`
4. Push to branch: `git push origin feature/AmazingFeature`
5. Open Pull Request

## 🙏 Acknowledgments

Special thanks to all contributors and the open-source community for making this project possible.

---

**MediIntel** - *Revolutionizing Healthcare Management with AI* 🚀