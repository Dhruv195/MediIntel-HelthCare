from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import os
import logging
from datetime import datetime
import aiofiles
import magic

from .vision_analyzer import VisionAnalyzer

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="MediIntel Vision Service",
    description="Computer Vision service for medical image analysis",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this properly for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Vision analyzer
vision_analyzer = VisionAnalyzer()

# Ensure uploads directory exists
os.makedirs("/app/uploads", exist_ok=True)

# Pydantic models
class ImageAnalysisRequest(BaseModel):
    image_paths: List[str] = Field(..., description="List of image file paths to analyze")

class DetectedAnomaly(BaseModel):
    type: str
    location: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    severity: str

class VisionAnalysisResponse(BaseModel):
    analysis: str
    detectedAnomalies: List[DetectedAnomaly]
    imageType: str
    bodyPart: str
    recommendations: List[str]
    processedAt: datetime

class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: datetime
    version: str

class FileInfo(BaseModel):
    filename: str
    size: int
    content_type: str
    saved_path: str

# Health check endpoint
@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        status="OK",
        service="MediIntel Vision Service",
        timestamp=datetime.now(),
        version="1.0.0"
    )

# Main analysis endpoint
@app.post("/analyze", response_model=VisionAnalysisResponse)
async def analyze_images(request: ImageAnalysisRequest):
    """
    Analyze medical images for anomalies and conditions.
    
    This endpoint processes medical images and returns:
    - Image analysis results
    - Detected anomalies with confidence scores
    - Image type classification
    - Medical recommendations
    """
    try:
        logger.info(f"Analyzing {len(request.image_paths)} images...")
        
        # Validate image paths exist
        for image_path in request.image_paths:
            if not os.path.exists(image_path):
                raise HTTPException(status_code=404, detail=f"Image not found: {image_path}")
        
        # Perform vision analysis
        result = vision_analyzer.analyze_images(request.image_paths)
        
        logger.info("Vision analysis completed successfully")
        
        return VisionAnalysisResponse(
            analysis=result["analysis"],
            detectedAnomalies=[
                DetectedAnomaly(
                    type=anomaly["type"],
                    location=anomaly["location"],
                    confidence=anomaly["confidence"],
                    severity=anomaly["severity"]
                )
                for anomaly in result["detected_anomalies"]
            ],
            imageType=result["image_type"],
            bodyPart=result["body_part"],
            recommendations=result["recommendations"],
            processedAt=datetime.now()
        )
        
    except Exception as e:
        logger.error(f"Vision analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Vision analysis failed: {str(e)}")

# File upload endpoint
@app.post("/upload")
async def upload_images(
    files: List[UploadFile] = File(...),
    image_type: Optional[str] = Form(None),
    body_part: Optional[str] = Form(None)
):
    """
    Upload medical images for analysis.
    """
    try:
        if len(files) > 10:
            raise HTTPException(status_code=400, detail="Maximum 10 files allowed per upload")
        
        uploaded_files = []
        
        for file in files:
            # Validate file type
            if not file.content_type.startswith('image/'):
                raise HTTPException(status_code=400, detail=f"Invalid file type: {file.content_type}")
            
            # Validate file size (10MB limit)
            content = await file.read()
            if len(content) > 10 * 1024 * 1024:  # 10MB
                raise HTTPException(status_code=400, detail=f"File too large: {file.filename}")
            
            # Save file
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"{timestamp}_{file.filename}"
            file_path = f"/app/uploads/{filename}"
            
            async with aiofiles.open(file_path, 'wb') as f:
                await f.write(content)
            
            uploaded_files.append(FileInfo(
                filename=filename,
                size=len(content),
                content_type=file.content_type,
                saved_path=file_path
            ))
        
        # Perform analysis on uploaded files
        image_paths = [f.saved_path for f in uploaded_files]
        analysis_result = vision_analyzer.analyze_images(image_paths)
        
        return {
            "message": f"Successfully uploaded and analyzed {len(files)} files",
            "uploaded_files": uploaded_files,
            "analysis": analysis_result,
            "processedAt": datetime.now()
        }
        
    except Exception as e:
        logger.error(f"File upload failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")

# Single image analysis endpoint
@app.post("/analyze/single")
async def analyze_single_image(
    file: UploadFile = File(...),
    image_type: Optional[str] = Form(None),
    body_part: Optional[str] = Form(None)
):
    """
    Upload and analyze a single medical image.
    """
    try:
        # Validate file type
        if not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail=f"Invalid file type: {file.content_type}")
        
        # Read and save file
        content = await file.read()
        if len(content) > 10 * 1024 * 1024:  # 10MB
            raise HTTPException(status_code=400, detail=f"File too large: {file.filename}")
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{timestamp}_{file.filename}"
        file_path = f"/app/uploads/{filename}"
        
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(content)
        
        # Analyze the image
        analysis_result = vision_analyzer.analyze_images([file_path])
        
        return {
            "message": "Image uploaded and analyzed successfully",
            "file_info": {
                "filename": filename,
                "size": len(content),
                "content_type": file.content_type,
                "saved_path": file_path
            },
            "analysis": analysis_result,
            "processedAt": datetime.now()
        }
        
    except Exception as e:
        logger.error(f"Single image analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Single image analysis failed: {str(e)}")

# Image type classification endpoint
@app.post("/classify")
async def classify_image_type(file: UploadFile = File(...)):
    """
    Classify the type of medical image (X-ray, MRI, CT, etc.).
    """
    try:
        # Read file
        content = await file.read()
        
        # Save temporarily for analysis
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        temp_path = f"/app/uploads/temp_{timestamp}_{file.filename}"
        
        async with aiofiles.open(temp_path, 'wb') as f:
            await f.write(content)
        
        # Classify image type
        classification = vision_analyzer.classify_image_type(temp_path)
        
        # Clean up temp file
        os.remove(temp_path)
        
        return {
            "filename": file.filename,
            "classification": classification,
            "processedAt": datetime.now()
        }
        
    except Exception as e:
        logger.error(f"Image classification failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Image classification failed: {str(e)}")

# Batch analysis endpoint
@app.post("/analyze/batch")
async def analyze_batch_images(image_paths: List[str]):
    """
    Analyze multiple images in batch for better performance.
    """
    try:
        if len(image_paths) > 20:
            raise HTTPException(status_code=400, detail="Maximum 20 images allowed per batch")
        
        # Validate all paths exist
        for path in image_paths:
            if not os.path.exists(path):
                raise HTTPException(status_code=404, detail=f"Image not found: {path}")
        
        results = []
        for image_path in image_paths:
            try:
                result = vision_analyzer.analyze_images([image_path])
                results.append({
                    "image_path": image_path,
                    "analysis": result,
                    "status": "success"
                })
            except Exception as e:
                results.append({
                    "image_path": image_path,
                    "error": str(e),
                    "status": "failed"
                })
        
        return {
            "results": results,
            "total_images": len(image_paths),
            "successful": len([r for r in results if r["status"] == "success"]),
            "failed": len([r for r in results if r["status"] == "failed"]),
            "processedAt": datetime.now()
        }
        
    except Exception as e:
        logger.error(f"Batch analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Batch analysis failed: {str(e)}")

# Service info endpoint
@app.get("/info")
async def get_service_info():
    """
    Get information about the Vision service.
    """
    return {
        "service": "MediIntel Vision Service",
        "version": "1.0.0",
        "description": "Computer Vision service for medical image analysis",
        "capabilities": [
            "Medical image analysis",
            "Anomaly detection",
            "Image type classification",
            "X-ray analysis",
            "MRI analysis",
            "CT scan analysis",
            "Batch processing"
        ],
        "supported_formats": [
            "JPEG", "PNG", "TIFF", "BMP", "DICOM"
        ],
        "endpoints": {
            "analyze": "POST /analyze - Main analysis endpoint",
            "upload": "POST /upload - Upload and analyze images",
            "single": "POST /analyze/single - Single image analysis",
            "classify": "POST /classify - Image type classification",
            "batch": "POST /analyze/batch - Batch analysis",
            "health": "GET /health - Health check",
            "info": "GET /info - Service information"
        }
    }

# Error handlers
@app.exception_handler(422)
async def validation_exception_handler(request, exc):
    logger.error(f"Validation error: {exc}")
    return HTTPException(status_code=422, detail="Invalid input data")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)