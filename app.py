"""
Voice Clone AI - ElevenLabs API ile Professional Ses Klonlama Uygulaması
Turkmen dilinde ses klonlama ve text-to-speech uygulaması
"""

import os
import uuid
import requests
from flask import Flask, render_template, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from datetime import datetime
import logging

# Logging configuration
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)s | %(message)s'
)

logger = logging.getLogger(__name__)
app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'static/uploads'
AUDIO_FOLDER = 'static/audio'
ALLOWED_EXTENSIONS = {'wav', 'mp3', 'm4a', 'ogg', 'flac'}

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['AUDIO_FOLDER'] = AUDIO_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size

# ElevenLabs API Configuration
ELEVENLABS_API_KEY = os.environ.get('ELEVENLABS_API_KEY', 'sk_3cb8cdb38c18b8583182fe66d3637715bbdf48eadbb8d087')
ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1'

# Create directories
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(AUDIO_FOLDER, exist_ok=True)

# In-memory storage for voices (in production, use a database)
cloned_voices = {}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_headers():
    return {
        'Accept': 'application/json',
        'xi-api-key': ELEVENLABS_API_KEY
    }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/voices', methods=['GET'])
def get_voices():
    logger.info("GET /api/voices called")
    """Get all cloned voices from ElevenLabs"""
    try:
        response = requests.get(
            f'{ELEVENLABS_API_URL}/voices',
            headers=get_headers()
        )
        logger.info(f"ElevenLabs response status: {response.status_code}")
        if response.status_code == 200:
            voices = response.json().get('voices', [])
            # Filter only cloned voices (custom voices)
            cloned = [v for v in voices if v.get('category') == 'cloned']
            return jsonify({'success': True, 'voices': cloned})
        else:
            return jsonify({'success': False, 'error': 'API error'}), 500
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/voices/clone', methods=['POST'])
def clone_voice():
    """Clone a voice from audio samples"""
    try:
        name = request.form.get('name', '').strip()
        description = request.form.get('description', '').strip()
        
        if not name:
            return jsonify({'success': False, 'error': 'Ses ady gerekli'}), 400
        
        files = request.files.getlist('samples')
        if not files or len(files) == 0:
            return jsonify({'success': False, 'error': 'Azyk ses faýllary gerekli'}), 400
        
        # Save uploaded files
        sample_files = []
        for file in files:
            if file and allowed_file(file.filename):
                filename = secure_filename(f"{uuid.uuid4()}_{file.filename}")
                filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
                file.save(filepath)
                sample_files.append(filepath)
        
        if len(sample_files) == 0:
            return jsonify({'success': False, 'error': 'Dogry ses faýl formaty gerekli (wav, mp3, m4a)'}), 400
        
        data = {
            'name': name,
            'description': description
        }

        # Call ElevenLabs API to clone voice
        # Open files and keep handles open until request completes
        file_handles = []
        try:
            files_data = []
            for sample_path in sample_files:
                fh = open(sample_path, 'rb')
                file_handles.append(fh)
                files_data.append(('files', (os.path.basename(sample_path), fh, 'audio/mpeg')))

            response = requests.post(
                f'{ELEVENLABS_API_URL}/voices/add',
                headers={'xi-api-key': ELEVENLABS_API_KEY},
                data=data,
                files=files_data
            )
        finally:
            for fh in file_handles:
                fh.close()
        logger.info(f"ElevenLabs voice clone response: {response}")
        
        # Clean up uploaded files
        for sample_path in sample_files:
            try:
                os.remove(sample_path)
            except:
                pass
        
        if response.status_code == 200:
            result = response.json()
            voice_id = result.get('voice_id')
            
            # Store in local database
            cloned_voices[voice_id] = {
                'id': voice_id,
                'name': name,
                'description': description,
                'created_at': datetime.now().isoformat()
            }
            
            return jsonify({
                'success': True,
                'voice_id': voice_id,
                'message': 'Ses üstünlikli klonlandy!'
            })
        else:
            logger.info(f"ElevenLabs voice clone response: {response}")
            logger.error(f"Clone error: {response.json()}")
            detail = response.json().get('detail', 'API error')
            error_msg = detail.get('message', 'API error') if isinstance(detail, dict) else str(detail)
            return jsonify({'success': False, 'error': error_msg}), 500
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/text-to-speech', methods=['POST'])
def text_to_speech():
    """Convert text to speech using cloned voice"""
    try:
        data = request.get_json()
        text = data.get('text', '').strip()
        voice_id = data.get('voice_id', '')
        model_id = data.get('model_id', 'eleven_multilingual_v2')
        
        if not text:
            return jsonify({'success': False, 'error': 'Tekst gerekli'}), 400
        
        if not voice_id:
            return jsonify({'success': False, 'error': 'Ses ID gerekli'}), 400
        
        # Call ElevenLabs API for text-to-speech
        response = requests.post(
            f'{ELEVENLABS_API_URL}/text-to-speech/{voice_id}',
            headers={
                'Accept': 'audio/mpeg',
                'Content-Type': 'application/json',
                'xi-api-key': ELEVENLABS_API_KEY
            },
            json={
                'text': text,
                'model_id': model_id,
                'voice_settings': {
                    'stability': 0.5,
                    'similarity_boost': 0.75,
                    'style': 0.0,
                    'use_speaker_boost': True
                }
            }
        )
        
        if response.status_code == 200:
            # Save audio file
            audio_filename = f"{uuid.uuid4()}.mp3"
            audio_path = os.path.join(app.config['AUDIO_FOLDER'], audio_filename)
            
            with open(audio_path, 'wb') as f:
                f.write(response.content)
            
            return jsonify({
                'success': True,
                'audio_url': f'/static/audio/{audio_filename}',
                'message': 'Ses üstünlikli döredildi!'
            })
        else:
            error_msg = 'Text-to-speech error'
            try:
                error_data = response.json()
                error_msg = error_data.get('detail', {}).get('message', error_msg)
            except:
                pass
            return jsonify({'success': False, 'error': error_msg}), 500
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/voices/<voice_id>', methods=['DELETE'])
def delete_voice(voice_id):
    """Delete a cloned voice"""
    try:
        response = requests.delete(
            f'{ELEVENLABS_API_URL}/voices/{voice_id}',
            headers=get_headers()
        )
        
        if response.status_code == 200:
            if voice_id in cloned_voices:
                del cloned_voices[voice_id]
            return jsonify({'success': True, 'message': 'Ses üstünlikli öçürildi!'})
        else:
            return jsonify({'success': False, 'error': 'Ses öçürilmedi'}), 500
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/voices/<voice_id>/samples', methods=['GET'])
def get_voice_samples(voice_id):
    """Get samples for a specific voice"""
    try:
        response = requests.get(
            f'{ELEVENLABS_API_URL}/voices/{voice_id}',
            headers=get_headers()
        )
        
        if response.status_code == 200:
            voice_data = response.json()
            samples = voice_data.get('samples', [])
            return jsonify({'success': True, 'samples': samples})
        else:
            return jsonify({'success': False, 'error': 'Ses tapylmady'}), 404
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/models', methods=['GET'])
def get_models():
    """Get available TTS models"""
    try:
        response = requests.get(
            f'{ELEVENLABS_API_URL}/models',
            headers=get_headers()
        )
        
        if response.status_code == 200:
            models = response.json()
            return jsonify({'success': True, 'models': models})
        else:
            return jsonify({'success': False, 'error': 'Model error'}), 500
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'ok', 'timestamp': datetime.now().isoformat()})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
