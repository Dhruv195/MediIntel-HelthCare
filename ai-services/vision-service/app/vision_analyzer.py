import cv2
import numpy as np
from PIL import Image
import os
import logging
from typing import List, Dict, Any, Tuple
import random

logger = logging.getLogger(__name__)

class VisionAnalyzer:
    """
    Medical Vision Analyzer for medical image analysis and anomaly detection.
    Currently uses mock data and basic computer vision techniques.
    Future versions will integrate with medical AI models like ResNet, EfficientNet.
    """
    
    def __init__(self):
        """Initialize the Vision analyzer with medical image knowledge base."""
        
        # Medical image type patterns (simplified for MVP)
        self.image_type_patterns = {
            'x-ray': {
                'keywords': ['xray', 'x-ray', 'radiograph', 'chest', 'lung'],
                'characteristics': 'Typically grayscale with bone structures visible',
                'common_areas': ['chest', 'skull', 'limbs', 'spine']
            },
            'mri': {
                'keywords': ['mri', 'magnetic', 'resonance'],
                'characteristics': 'High contrast soft tissue images',
                'common_areas': ['brain', 'spine', 'joints', 'organs']
            },
            'ct-scan': {
                'keywords': ['ct', 'computed', 'tomography', 'scan'],
                'characteristics': 'Cross-sectional images with detailed anatomy',
                'common_areas': ['head', 'chest', 'abdomen', 'pelvis']
            },
            'ultrasound': {
                'keywords': ['ultrasound', 'sonogram', 'echo'],
                'characteristics': 'Real-time imaging with characteristic texture',
                'common_areas': ['abdomen', 'heart', 'pregnancy', 'blood vessels']
            },
            'photo': {
                'keywords': ['photo', 'picture', 'clinical', 'dermatology'],
                'characteristics': 'Color photographs of body parts or conditions',
                'common_areas': ['skin', 'wounds', 'rashes', 'external']
            }
        }
        
        # Mock anomaly detection patterns
        self.anomaly_patterns = {
            'x-ray': {
                'pneumonia': {
                    'confidence_range': (0.6, 0.9),
                    'locations': ['left lung', 'right lung', 'bilateral'],
                    'severity': ['mild', 'moderate', 'severe']
                },
                'fracture': {
                    'confidence_range': (0.7, 0.95),
                    'locations': ['bone', 'joint', 'rib'],
                    'severity': ['hairline', 'simple', 'compound']
                },
                'normal': {
                    'confidence_range': (0.8, 0.98),
                    'locations': ['clear'],
                    'severity': ['normal']
                }
            },
            'mri': {
                'lesion': {
                    'confidence_range': (0.5, 0.85),
                    'locations': ['brain', 'spine', 'soft tissue'],
                    'severity': ['small', 'moderate', 'large']
                },
                'inflammation': {
                    'confidence_range': (0.6, 0.8),
                    'locations': ['joint', 'muscle', 'nerve'],
                    'severity': ['mild', 'moderate', 'severe']
                }
            },
            'ct-scan': {
                'mass': {
                    'confidence_range': (0.5, 0.9),
                    'locations': ['organ', 'tissue', 'lymph node'],
                    'severity': ['small', 'moderate', 'large']
                },
                'bleeding': {
                    'confidence_range': (0.7, 0.95),
                    'locations': ['brain', 'abdomen', 'chest'],
                    'severity': ['minor', 'moderate', 'severe']
                }
            },
            'photo': {
                'rash': {
                    'confidence_range': (0.6, 0.9),
                    'locations': ['skin surface', 'affected area'],
                    'severity': ['mild', 'moderate', 'severe']
                },
                'wound': {
                    'confidence_range': (0.7, 0.95),
                    'locations': ['skin', 'tissue'],
                    'severity': ['superficial', 'deep', 'infected']
                }
            }
        }
        
        # Body part detection keywords
        self.body_parts = {
            'head': ['head', 'skull', 'brain', 'cranium'],
            'chest': ['chest', 'lung', 'heart', 'thorax', 'rib'],
            'abdomen': ['abdomen', 'stomach', 'liver', 'kidney', 'intestine'],
            'spine': ['spine', 'spinal', 'vertebra', 'back'],
            'limbs': ['arm', 'leg', 'hand', 'foot', 'elbow', 'knee'],
            'pelvis': ['pelvis', 'hip', 'pelvic'],
            'neck': ['neck', 'cervical', 'throat']
        }
    
    def load_image(self, image_path: str) -> np.ndarray:
        """Load and preprocess medical image."""
        try:
            # Try loading with OpenCV first
            image = cv2.imread(image_path)
            if image is None:
                # Try with PIL
                pil_image = Image.open(image_path)
                image = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)
            
            if image is None:
                raise ValueError(f"Could not load image: {image_path}")
            
            return image
            
        except Exception as e:
            logger.error(f"Error loading image {image_path}: {str(e)}")
            raise
    
    def analyze_image_properties(self, image: np.ndarray) -> Dict[str, Any]:
        """Analyze basic image properties."""
        height, width = image.shape[:2]
        channels = image.shape[2] if len(image.shape) == 3 else 1
        
        # Calculate basic statistics
        if channels == 1:
            mean_intensity = np.mean(image)
            std_intensity = np.std(image)
        else:
            # Convert to grayscale for analysis
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            mean_intensity = np.mean(gray)
            std_intensity = np.std(gray)
        
        return {
            'dimensions': (width, height),
            'channels': channels,
            'mean_intensity': float(mean_intensity),
            'std_intensity': float(std_intensity),
            'is_grayscale': channels == 1 or self._is_grayscale(image)
        }
    
    def _is_grayscale(self, image: np.ndarray) -> bool:
        """Check if color image is effectively grayscale."""
        if len(image.shape) == 2:
            return True
        
        # Check if all channels are similar
        b, g, r = cv2.split(image)
        diff_bg = np.mean(np.abs(b.astype(float) - g.astype(float)))
        diff_br = np.mean(np.abs(b.astype(float) - r.astype(float)))
        diff_gr = np.mean(np.abs(g.astype(float) - r.astype(float)))
        
        threshold = 10  # Adjust as needed
        return all(diff < threshold for diff in [diff_bg, diff_br, diff_gr])
    
    def classify_image_type(self, image_path: str) -> Dict[str, Any]:
        """Classify the type of medical image."""
        try:
            image = self.load_image(image_path)
            properties = self.analyze_image_properties(image)
            
            # Extract filename for keyword matching
            filename = os.path.basename(image_path).lower()
            
            # Score each image type
            type_scores = {}
            
            for img_type, data in self.image_type_patterns.items():
                score = 0.0
                
                # Check filename keywords
                for keyword in data['keywords']:
                    if keyword in filename:
                        score += 0.3
                
                # Analyze image characteristics
                if img_type == 'x-ray':
                    if properties['is_grayscale']:
                        score += 0.4
                    if properties['mean_intensity'] < 150:  # Typically darker
                        score += 0.2
                
                elif img_type == 'mri':
                    if properties['is_grayscale']:
                        score += 0.3
                    if 100 < properties['mean_intensity'] < 200:
                        score += 0.2
                
                elif img_type == 'ct-scan':
                    if properties['is_grayscale']:
                        score += 0.3
                    if properties['std_intensity'] > 50:  # High contrast
                        score += 0.2
                
                elif img_type == 'photo':
                    if not properties['is_grayscale']:
                        score += 0.4
                    if properties['channels'] == 3:
                        score += 0.2
                
                type_scores[img_type] = min(score, 1.0)
            
            # Determine most likely type
            best_type = max(type_scores, key=type_scores.get)
            confidence = type_scores[best_type]
            
            # If confidence is too low, classify as 'other'
            if confidence < 0.3:
                best_type = 'other'
                confidence = 0.5
            
            return {
                'image_type': best_type,
                'confidence': round(confidence, 2),
                'all_scores': {k: round(v, 2) for k, v in type_scores.items()},
                'properties': properties
            }
            
        except Exception as e:
            logger.error(f"Image classification failed: {str(e)}")
            return {
                'image_type': 'other',
                'confidence': 0.5,
                'all_scores': {},
                'properties': {},
                'error': str(e)
            }
    
    def detect_body_part(self, image_path: str, image_type: str) -> str:
        """Detect body part from image characteristics and filename."""
        filename = os.path.basename(image_path).lower()
        
        # Score each body part
        part_scores = {}
        
        for part, keywords in self.body_parts.items():
            score = 0.0
            
            for keyword in keywords:
                if keyword in filename:
                    score += 1.0
            
            part_scores[part] = score
        
        # Get best match
        if part_scores and max(part_scores.values()) > 0:
            best_part = max(part_scores, key=part_scores.get)
        else:
            # Default based on image type
            if image_type == 'x-ray':
                best_part = 'chest'
            elif image_type == 'mri':
                best_part = 'brain'
            elif image_type == 'ct-scan':
                best_part = 'abdomen'
            else:
                best_part = 'unknown'
        
        return best_part
    
    def detect_anomalies(self, image_path: str, image_type: str) -> List[Dict[str, Any]]:
        """Detect anomalies in medical image (mock implementation)."""
        try:
            # For MVP, return mock anomalies based on random selection
            anomalies = []
            
            if image_type in self.anomaly_patterns:
                patterns = self.anomaly_patterns[image_type]
                
                # Randomly select 0-2 anomalies
                num_anomalies = random.choices([0, 1, 2], weights=[0.6, 0.3, 0.1])[0]
                
                if num_anomalies > 0:
                    available_patterns = list(patterns.keys())
                    selected_patterns = random.sample(available_patterns, min(num_anomalies, len(available_patterns)))
                    
                    for pattern_name in selected_patterns:
                        if pattern_name == 'normal':
                            continue  # Skip normal for anomaly detection
                            
                        pattern = patterns[pattern_name]
                        
                        anomaly = {
                            'type': pattern_name,
                            'location': random.choice(pattern['locations']),
                            'confidence': round(random.uniform(*pattern['confidence_range']), 2),
                            'severity': random.choice(pattern['severity'])
                        }
                        
                        anomalies.append(anomaly)
            
            return anomalies
            
        except Exception as e:
            logger.error(f"Anomaly detection failed: {str(e)}")
            return []
    
    def generate_recommendations(self, image_type: str, body_part: str, anomalies: List[Dict]) -> List[str]:
        """Generate medical recommendations based on analysis."""
        recommendations = []
        
        # General recommendations based on findings
        if anomalies:
            for anomaly in anomalies:
                anomaly_type = anomaly['type']
                severity = anomaly['severity']
                
                if anomaly_type == 'pneumonia':
                    if severity == 'severe':
                        recommendations.append("Immediate medical attention required for severe pneumonia")
                    else:
                        recommendations.append("Monitor respiratory symptoms and consider antibiotic treatment")
                
                elif anomaly_type == 'fracture':
                    if severity == 'compound':
                        recommendations.append("Emergency orthopedic consultation for compound fracture")
                    else:
                        recommendations.append("Orthopedic evaluation and possible immobilization")
                
                elif anomaly_type == 'lesion':
                    recommendations.append("Further neurological evaluation recommended")
                    recommendations.append("Consider follow-up imaging in 3-6 months")
                
                elif anomaly_type == 'mass':
                    recommendations.append("Additional imaging and biopsy consideration")
                    recommendations.append("Oncology consultation may be warranted")
                
                elif anomaly_type == 'bleeding':
                    recommendations.append("Emergency medical intervention required")
                
                elif anomaly_type == 'rash':
                    recommendations.append("Dermatological evaluation recommended")
                    recommendations.append("Consider allergy testing if indicated")
                
                elif anomaly_type == 'wound':
                    if severity == 'infected':
                        recommendations.append("Immediate wound care and antibiotic treatment")
                    else:
                        recommendations.append("Proper wound care and monitoring for infection")
        
        else:
            # No anomalies detected
            if image_type == 'x-ray':
                recommendations.append("No acute abnormalities detected on imaging")
                recommendations.append("Continue clinical correlation with symptoms")
            elif image_type == 'mri':
                recommendations.append("No significant abnormalities identified")
                recommendations.append("Clinical correlation recommended")
            else:
                recommendations.append("No obvious abnormalities detected")
                recommendations.append("Clinical evaluation remains important")
        
        # General recommendations
        recommendations.append("Results should be interpreted by qualified medical professional")
        
        return recommendations[:4]  # Limit to 4 recommendations
    
    def generate_analysis_summary(self, image_type: str, body_part: str, anomalies: List[Dict]) -> str:
        """Generate comprehensive analysis summary."""
        summary_parts = []
        
        # Start with image description
        summary_parts.append(f"Analysis of {image_type.replace('-', ' ')} image of {body_part}. ")
        
        if anomalies:
            if len(anomalies) == 1:
                anomaly = anomalies[0]
                summary_parts.append(f"Detected {anomaly['type']} in {anomaly['location']} ")
                summary_parts.append(f"with {int(anomaly['confidence'] * 100)}% confidence. ")
                summary_parts.append(f"Severity assessed as {anomaly['severity']}. ")
            else:
                summary_parts.append(f"Multiple findings detected: ")
                for i, anomaly in enumerate(anomalies):
                    if i > 0:
                        summary_parts.append(", ")
                    summary_parts.append(f"{anomaly['type']} ({anomaly['severity']})")
                summary_parts.append(". ")
        else:
            summary_parts.append("No significant abnormalities detected. ")
            summary_parts.append("Image appears within normal limits. ")
        
        summary_parts.append("This automated analysis should be reviewed by a qualified radiologist or medical professional for clinical interpretation.")
        
        return ''.join(summary_parts)
    
    def analyze_images(self, image_paths: List[str]) -> Dict[str, Any]:
        """
        Perform comprehensive analysis of medical images.
        
        Args:
            image_paths: List of image file paths to analyze
            
        Returns:
            Dictionary containing analysis results
        """
        try:
            if not image_paths:
                raise ValueError("No image paths provided")
            
            # For MVP, analyze the first image (can be extended for multi-image analysis)
            primary_image = image_paths[0]
            
            # Classify image type
            classification = self.classify_image_type(primary_image)
            image_type = classification['image_type']
            
            # Detect body part
            body_part = self.detect_body_part(primary_image, image_type)
            
            # Detect anomalies
            anomalies = self.detect_anomalies(primary_image, image_type)
            
            # Generate recommendations
            recommendations = self.generate_recommendations(image_type, body_part, anomalies)
            
            # Generate analysis summary
            analysis_summary = self.generate_analysis_summary(image_type, body_part, anomalies)
            
            return {
                "analysis": analysis_summary,
                "detected_anomalies": anomalies,
                "image_type": image_type,
                "body_part": body_part,
                "recommendations": recommendations,
                "classification_details": classification,
                "images_processed": len(image_paths)
            }
            
        except Exception as e:
            logger.error(f"Image analysis failed: {str(e)}")
            
            # Return fallback response
            return {
                "analysis": "Unable to complete image analysis due to technical issues. Please have images reviewed by a medical professional.",
                "detected_anomalies": [],
                "image_type": "unknown",
                "body_part": "unknown",
                "recommendations": [
                    "Have images reviewed by qualified medical professional",
                    "Ensure image quality is adequate for diagnosis",
                    "Consider retaking images if quality is poor",
                    "Correlate with clinical symptoms"
                ],
                "error": str(e)
            }