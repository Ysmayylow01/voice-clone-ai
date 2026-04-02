# Voice Clone AI - ElevenLabs API

Professional ses klonlama we text-to-speech web programmasy. ElevenLabs API bilen işleýär.

## Özellikler

- Ses klonlama (audio faýl ýükleme ýa-da göni ýazgy)
- Text-to-Speech (klonlanan sesler bilen)
- Ses dolandyryş (gör, ulan, poz)
- Web brauzerinden göni işleýär
- Responsive dizayn

## Gerekli Programmalar

- Python 3.8+
- ElevenLabs API açary (https://elevenlabs.io/app/settings/api-keys)

## Gurnama

1. Repozitoriýany klonlaň:
```bash
git clone <repo-url>
cd voice-clone-app
```

2. Venv dörediň:
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ýa-da
venv\Scripts\activate  # Windows
```

3. Pipleri gurnaň:
```bash
pip install -r requirements.txt
```

4. `.env` faýly dörediň:
```bash
cp .env.example .env
```
`.env` faýlynda ElevenLabs API açaryňyzy ýazyň.

## Işletmek

### Işletmek:
```bash
python app.py
```

### Production rejimi (Gunicorn bilen):
```bash
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

Brauzeriňizde http://localhost:5000 açyň.

## Ulanyş

1. **Ses Klonla**: Audio faýl ýükläň ýa-da göni ýazgy alyň
2. **Text-to-Speech**: Klonlanan sesiňiz bilen teksti seslendiriň
3. **Seslerim**: Ähli klonlanan sesleriňizi dolandyryň

## API Uçlary

- `GET /api/voices` - Ähli sesleri al
- `POST /api/voices/clone` - Täze ses klonla
- `DELETE /api/voices/<voice_id>` - Sesi poz
- `POST /api/text-to-speech` - Teksti sese öwür
- `GET /api/models` - Elýeterli modelleri al

## Ykbal

Bu programma ElevenLabs API ulanýar. API çäklendirmeleri bar:
- Mugt planda: 10,000 harplyk/müň
- Ses klonlama: azyndan 1 minut audio gerekli

## Lisensiýa

MIT Lisensiýa
