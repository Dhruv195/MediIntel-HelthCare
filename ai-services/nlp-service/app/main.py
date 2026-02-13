from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import os
import logging
from datetime import datetime

from .nlp_analyzer import NLPAnalyzer

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="MediIntel NLP Service",
    description="Natural Language Processing service for medical symptom analysis",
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

# Initialize NLP analyzer
nlp_analyzer = NLPAnalyzer()

# Pydantic models
class TextAnalysisRequest(BaseModel):
    text: str = Field(..., min_length=10, max_length=5000, description="Text to analyze")

class PossibleCondition(BaseModel):
    condition: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    symptoms: List[str]

class SentimentAnalysis(BaseModel):
    score: float = Field(..., ge=-1.0, le=1.0)
    label: str

class NLPAnalysisResponse(BaseModel):
    analysis: str
    keywords: List[str]
    sentiment: SentimentAnalysis
    possibleConditions: List[PossibleCondition]
    recommendedActions: List[str]
    processedAt: datetime

class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: datetime
    version: str

# Health check endpoint
@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        status="OK",
        service="MediIntel NLP Service",
        timestamp=datetime.now(),
        version="1.0.0"
    )

# Main analysis endpoint
@app.post("/analyze", response_model=NLPAnalysisResponse)
async def analyze_text(request: TextAnalysisRequest):
    """
    Analyze medical text for symptoms, conditions, and recommendations.
    
    This endpoint processes medical text input and returns:
    - Symptom analysis
    - Possible medical conditions with confidence scores
    - Sentiment analysis
    - Recommended actions
    """
    try:
        logger.info(f"Analyzing text: {request.text[:100]}...")
        
        # Perform NLP analysis
        result = nlp_analyzer.analyze(request.text)
        
        logger.info("Analysis completed successfully")
        
        return NLPAnalysisResponse(
            analysis=result["analysis"],
            keywords=result["keywords"],
            sentiment=SentimentAnalysis(
                score=result["sentiment"]["score"],
                label=result["sentiment"]["label"]
            ),
            possibleConditions=[
                PossibleCondition(
                    condition=condition["condition"],
                    confidence=condition["confidence"],
                    symptoms=condition["symptoms"]
                )
                for condition in result["possible_conditions"]
            ],
            recommendedActions=result["recommended_actions"],
            processedAt=datetime.now()
        )
        
    except Exception as e:
        logger.error(f"Analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

# Batch analysis endpoint
@app.post("/analyze/batch")
async def analyze_batch(texts: List[str]):
    """
    Analyze multiple texts in batch for better performance.
    """
    try:
        if len(texts) > 10:
            raise HTTPException(status_code=400, detail="Maximum 10 texts allowed per batch")
        
        results = []
        for text in texts:
            if len(text) < 10 or len(text) > 5000:
                raise HTTPException(status_code=400, detail="Each text must be between 10 and 5000 characters")
            
            result = nlp_analyzer.analyze(text)
            results.append({
                "text": text[:100] + "..." if len(text) > 100 else text,
                "analysis": result
            })
        
        return {
            "results": results,
            "processedAt": datetime.now(),
            "count": len(results)
        }
        
    except Exception as e:
        logger.error(f"Batch analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Batch analysis failed: {str(e)}")

# Keywords extraction endpoint
@app.post("/keywords")
async def extract_keywords(request: TextAnalysisRequest):
    """
    Extract medical keywords from text.
    """
    try:
        keywords = nlp_analyzer.extract_keywords(request.text)
        
        return {
            "keywords": keywords,
            "count": len(keywords),
            "processedAt": datetime.now()
        }
        
    except Exception as e:
        logger.error(f"Keyword extraction failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Keyword extraction failed: {str(e)}")

# Sentiment analysis endpoint
@app.post("/sentiment")
async def analyze_sentiment(request: TextAnalysisRequest):
    """
    Analyze sentiment of medical text.
    """
    try:
        sentiment = nlp_analyzer.analyze_sentiment(request.text)
        
        return {
            "sentiment": sentiment,
            "processedAt": datetime.now()
        }
        
    except Exception as e:
        logger.error(f"Sentiment analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Sentiment analysis failed: {str(e)}")

# Service info endpoint
@app.get("/info")
async def get_service_info():
    """
    Get information about the NLP service.
    """
    return {
        "service": "MediIntel NLP Service",
        "version": "1.0.0",
        "description": "Natural Language Processing service for medical symptom analysis",
        "capabilities": [
            "Medical text analysis",
            "Symptom extraction",
            "Condition prediction",
            "Sentiment analysis",
            "Keyword extraction",
            "Batch processing"
        ],
        "endpoints": {
            "analyze": "POST /analyze - Main analysis endpoint",
            "batch": "POST /analyze/batch - Batch analysis",
            "keywords": "POST /keywords - Extract keywords",
            "sentiment": "POST /sentiment - Sentiment analysis",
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
    uvicorn.run(app, host="0.0.0.0", port=8001)