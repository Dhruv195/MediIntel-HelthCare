import re
import string
from typing import List, Dict, Any
from textblob import TextBlob
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from sklearn.feature_extraction.text import TfidfVectorizer
import random
import logging

logger = logging.getLogger(__name__)

class NLPAnalyzer:
    """
    Medical NLP Analyzer for symptom analysis and condition prediction.
    Currently uses mock data and basic NLP techniques.
    Future versions will integrate with medical AI models.
    """
    
    def __init__(self):
        """Initialize the NLP analyzer with medical knowledge base."""
        self._ensure_nltk_data()
        self.stop_words = set(stopwords.words('english'))
        
        # Medical keyword mappings (simplified for MVP)
        self.medical_keywords = {
            'symptoms': [
                'fever', 'cough', 'headache', 'nausea', 'fatigue', 'pain', 'ache',
                'dizzy', 'vomit', 'diarrhea', 'constipation', 'rash', 'swelling',
                'shortness of breath', 'chest pain', 'abdominal pain', 'sore throat',
                'runny nose', 'congestion', 'chills', 'sweating', 'weakness',
                'numbness', 'tingling', 'blurred vision', 'difficulty breathing'
            ],
            'body_parts': [
                'head', 'neck', 'chest', 'abdomen', 'back', 'arm', 'leg', 'hand',
                'foot', 'finger', 'toe', 'eye', 'ear', 'nose', 'throat', 'stomach',
                'heart', 'lung', 'kidney', 'liver', 'brain', 'muscle', 'joint'
            ],
            'intensity': [
                'mild', 'moderate', 'severe', 'acute', 'chronic', 'sharp', 'dull',
                'throbbing', 'burning', 'stabbing', 'cramping', 'aching'
            ]
        }
        
        # Mock medical conditions database
        self.medical_conditions = {
            'common_cold': {
                'symptoms': ['runny nose', 'cough', 'sore throat', 'congestion', 'mild fever'],
                'confidence_keywords': ['cold', 'stuffy', 'congested', 'runny'],
                'description': 'Viral infection of the upper respiratory tract'
            },
            'flu': {
                'symptoms': ['fever', 'cough', 'fatigue', 'muscle aches', 'headache'],
                'confidence_keywords': ['flu', 'influenza', 'body aches', 'high fever'],
                'description': 'Viral infection affecting the respiratory system'
            },
            'migraine': {
                'symptoms': ['severe headache', 'nausea', 'sensitivity to light', 'vomiting'],
                'confidence_keywords': ['migraine', 'severe headache', 'throbbing', 'light sensitivity'],
                'description': 'Neurological condition causing severe headaches'
            },
            'gastroenteritis': {
                'symptoms': ['nausea', 'vomiting', 'diarrhea', 'abdominal pain', 'fever'],
                'confidence_keywords': ['stomach bug', 'food poisoning', 'gastro'],
                'description': 'Inflammation of the digestive tract'
            },
            'allergic_reaction': {
                'symptoms': ['rash', 'itching', 'swelling', 'difficulty breathing'],
                'confidence_keywords': ['allergy', 'allergic', 'hives', 'itchy'],
                'description': 'Immune system response to allergens'
            },
            'anxiety': {
                'symptoms': ['chest pain', 'shortness of breath', 'sweating', 'rapid heartbeat'],
                'confidence_keywords': ['anxiety', 'panic', 'stressed', 'nervous'],
                'description': 'Mental health condition causing physical symptoms'
            }
        }
    
    def _ensure_nltk_data(self):
        """Ensure required NLTK data is available."""
        try:
            nltk.data.find('tokenizers/punkt')
            nltk.data.find('corpora/stopwords')
            nltk.data.find('vader_lexicon')
        except LookupError:
            logger.info("Downloading required NLTK data...")
            nltk.download('punkt', quiet=True)
            nltk.download('stopwords', quiet=True)
            nltk.download('vader_lexicon', quiet=True)
    
    def preprocess_text(self, text: str) -> str:
        """Preprocess medical text for analysis."""
        # Convert to lowercase
        text = text.lower()
        
        # Remove extra whitespace
        text = ' '.join(text.split())
        
        # Remove non-alphanumeric characters but keep spaces
        text = re.sub(r'[^a-zA-Z0-9\s]', ' ', text)
        
        return text
    
    def extract_keywords(self, text: str) -> List[str]:
        """Extract medical keywords from text."""
        preprocessed_text = self.preprocess_text(text)
        
        # Tokenize
        tokens = word_tokenize(preprocessed_text)
        
        # Remove stopwords and short words
        filtered_tokens = [
            word for word in tokens 
            if word not in self.stop_words and len(word) > 2
        ]
        
        # Find medical keywords
        medical_keywords = []
        text_lower = preprocessed_text.lower()
        
        # Check for symptom keywords
        for category, keywords in self.medical_keywords.items():
            for keyword in keywords:
                if keyword in text_lower:
                    medical_keywords.append(keyword)
        
        # Add significant tokens using TF-IDF (simplified)
        if filtered_tokens:
            # For MVP, just return the most frequent meaningful words
            word_freq = {}
            for token in filtered_tokens:
                word_freq[token] = word_freq.get(token, 0) + 1
            
            # Sort by frequency and take top words
            top_words = sorted(word_freq.items(), key=lambda x: x[1], reverse=True)[:5]
            medical_keywords.extend([word for word, freq in top_words if word not in medical_keywords])
        
        return list(set(medical_keywords))  # Remove duplicates
    
    def analyze_sentiment(self, text: str) -> Dict[str, Any]:
        """Analyze sentiment of medical text."""
        blob = TextBlob(text)
        
        # Get polarity score (-1 to 1)
        polarity = blob.sentiment.polarity
        
        # Determine sentiment label
        if polarity > 0.1:
            label = "positive"
        elif polarity < -0.1:
            label = "negative"
        else:
            label = "neutral"
        
        return {
            "score": round(polarity, 3),
            "label": label
        }
    
    def predict_conditions(self, text: str, keywords: List[str]) -> List[Dict[str, Any]]:
        """Predict possible medical conditions based on symptoms."""
        text_lower = text.lower()
        possible_conditions = []
        
        for condition_name, condition_data in self.medical_conditions.items():
            confidence = 0.0
            matched_symptoms = []
            
            # Check for direct keyword matches
            for keyword in condition_data['confidence_keywords']:
                if keyword in text_lower:
                    confidence += 0.3
            
            # Check for symptom matches
            for symptom in condition_data['symptoms']:
                if symptom in text_lower:
                    confidence += 0.2
                    matched_symptoms.append(symptom)
            
            # Check extracted keywords
            for keyword in keywords:
                if keyword in condition_data['symptoms'] or keyword in condition_data['confidence_keywords']:
                    confidence += 0.1
            
            # Normalize confidence (cap at 1.0)
            confidence = min(confidence, 1.0)
            
            # Only include conditions with reasonable confidence
            if confidence > 0.2:
                possible_conditions.append({
                    "condition": condition_name.replace('_', ' ').title(),
                    "confidence": round(confidence, 2),
                    "symptoms": matched_symptoms or condition_data['symptoms'][:3]
                })
        
        # Sort by confidence
        possible_conditions.sort(key=lambda x: x['confidence'], reverse=True)
        
        # Return top 3 conditions
        return possible_conditions[:3]
    
    def generate_recommendations(self, text: str, keywords: List[str], conditions: List[Dict]) -> List[str]:
        """Generate medical recommendations based on analysis."""
        recommendations = []
        text_lower = text.lower()
        
        # General recommendations based on symptoms
        if any(keyword in text_lower for keyword in ['fever', 'high temperature']):
            recommendations.append("Monitor temperature and stay hydrated")
            recommendations.append("Consider fever-reducing medication if needed")
        
        if any(keyword in text_lower for keyword in ['pain', 'ache', 'hurt']):
            recommendations.append("Apply appropriate pain management techniques")
            recommendations.append("Note pain location, intensity, and duration")
        
        if any(keyword in text_lower for keyword in ['breathing', 'shortness of breath', 'difficulty breathing']):
            recommendations.append("Monitor breathing carefully")
            recommendations.append("Seek immediate medical attention if breathing worsens")
        
        if any(keyword in text_lower for keyword in ['chest pain', 'heart']):
            recommendations.append("Seek immediate medical evaluation for chest pain")
        
        # Condition-specific recommendations
        if conditions:
            top_condition = conditions[0]['condition'].lower()
            
            if 'cold' in top_condition or 'flu' in top_condition:
                recommendations.append("Rest and increase fluid intake")
                recommendations.append("Consider isolation to prevent spread")
            
            elif 'migraine' in top_condition:
                recommendations.append("Rest in a dark, quiet room")
                recommendations.append("Apply cold compress to head")
            
            elif 'gastro' in top_condition:
                recommendations.append("Stay hydrated with clear fluids")
                recommendations.append("Follow BRAT diet if appropriate")
        
        # Generic recommendations
        if not recommendations:
            recommendations.extend([
                "Monitor symptoms closely",
                "Rest and maintain good hydration",
                "Seek medical attention if symptoms worsen"
            ])
        
        # Always add follow-up recommendation
        recommendations.append("Consult with healthcare provider for proper evaluation")
        
        return recommendations[:4]  # Limit to 4 recommendations
    
    def generate_analysis_summary(self, text: str, keywords: List[str], conditions: List[Dict]) -> str:
        """Generate a comprehensive analysis summary."""
        
        # Start with basic symptom acknowledgment
        summary_parts = ["Based on the reported symptoms, "]
        
        if conditions:
            top_condition = conditions[0]
            summary_parts.append(f"there is a {int(top_condition['confidence'] * 100)}% likelihood of {top_condition['condition']}. ")
            
            if len(conditions) > 1:
                other_conditions = [c['condition'] for c in conditions[1:]]
                summary_parts.append(f"Other possible conditions include {', '.join(other_conditions)}. ")
        else:
            summary_parts.append("the symptoms suggest a general health concern that requires medical evaluation. ")
        
        # Add severity assessment
        text_lower = text.lower()
        if any(keyword in text_lower for keyword in ['severe', 'intense', 'unbearable', 'emergency']):
            summary_parts.append("The reported severity suggests this condition requires immediate medical attention. ")
        elif any(keyword in text_lower for keyword in ['mild', 'slight', 'minor']):
            summary_parts.append("The symptoms appear to be mild but should still be monitored. ")
        else:
            summary_parts.append("The condition warrants medical evaluation to determine appropriate treatment. ")
        
        # Add key symptoms
        if keywords:
            key_symptoms = [k for k in keywords if k in self.medical_keywords['symptoms']][:3]
            if key_symptoms:
                summary_parts.append(f"Key symptoms identified include {', '.join(key_symptoms)}. ")
        
        summary_parts.append("This analysis should not replace professional medical consultation.")
        
        return ''.join(summary_parts)
    
    def analyze(self, text: str) -> Dict[str, Any]:
        """
        Perform comprehensive NLP analysis of medical text.
        
        Args:
            text: Medical text to analyze
            
        Returns:
            Dictionary containing analysis results
        """
        try:
            # Extract keywords
            keywords = self.extract_keywords(text)
            
            # Analyze sentiment
            sentiment = self.analyze_sentiment(text)
            
            # Predict conditions
            conditions = self.predict_conditions(text, keywords)
            
            # Generate recommendations
            recommendations = self.generate_recommendations(text, keywords, conditions)
            
            # Generate analysis summary
            analysis_summary = self.generate_analysis_summary(text, keywords, conditions)
            
            return {
                "analysis": analysis_summary,
                "keywords": keywords,
                "sentiment": sentiment,
                "possible_conditions": conditions,
                "recommended_actions": recommendations
            }
            
        except Exception as e:
            logger.error(f"Analysis failed: {str(e)}")
            
            # Return fallback response
            return {
                "analysis": "Unable to complete analysis due to technical issues. Please consult with a healthcare provider for proper evaluation.",
                "keywords": [],
                "sentiment": {"score": 0.0, "label": "neutral"},
                "possible_conditions": [],
                "recommended_actions": [
                    "Consult with healthcare provider",
                    "Monitor symptoms",
                    "Seek medical attention if symptoms worsen"
                ]
            }