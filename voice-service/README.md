# Service vocal open source SunuPermis

Microservice Python séparé de l'API Vercel. Il utilise :
- **M-Kiriku ASR** pour transcrire le wolof (AI Hub Senegal).
- **Whisper Small** pour transcrire le français.
- **ADIA TTS** pour générer la voix wolof.
- La voix française est lue par la synthèse vocale native du navigateur.

## Important : hébergement et gratuité

Les poids des modèles ne sont pas hébergés sur Vercel. Le service doit tourner sur une machine ou un hébergeur compatible Python/PyTorch. Le code et les modèles sont open source, mais cela ne signifie pas qu'un hébergement GPU permanent est gratuit. ADIA TTS pèse environ 1,88 Go et recommande environ 3,9 Go de RAM. Pour charger les trois modèles dans le même processus, prévoir plutôt 16 Go de RAM ou davantage ; 8 Go risquent d'être insuffisants. Un GPU compatible est fortement conseillé pour réduire les délais. Sur une machine de 16 Go sans GPU, les performances peuvent être lentes et la mémoire limitée.

M-Kiriku ASR demande d'accepter les conditions d'accès sur Hugging Face avant de télécharger ses fichiers. Créer ensuite un jeton Hugging Face et le fournir comme `HF_TOKEN`.

## Démarrage local

Python 3.11 recommandé. Sur une machine GPU, installer d'abord la version de PyTorch correspondant à CUDA, puis :

```bash
cd voice-service
python -m venv .venv
# Windows : .venv\\Scripts\\activate
# Linux/macOS : source .venv/bin/activate
pip install -r requirements.txt
```

Définir les variables de `.env.voice.example` dans l'environnement, puis lancer :

```bash
uvicorn app:app --host 0.0.0.0 --port 8000
```

Vérifier `GET /health`. Les modèles sont chargés à la première requête, ce qui peut prendre plusieurs minutes.

## Configuration Vercel

Dans les variables d'environnement de production, ajouter :
- `VOICE_SERVICE_URL` : URL HTTPS publique du microservice, sans slash final.
- `VOICE_SERVICE_TOKEN` : exactement le même secret que `VOICE_SERVICE_TOKEN` dans le microservice.

Retirer l'ancienne variable `SOYNADE_API_KEY`. Ne jamais mettre les secrets dans le navigateur ou dans Git.

## Tests fonctionnels à faire

1. Envoyer un WAV français vers `POST /transcribe?language=fr`.
2. Envoyer un WAV wolof vers `POST /transcribe?language=wo`.
3. Envoyer une phrase wolof de moins de 200 caractères vers `POST /speak`.
4. Vérifier la qualité, la prononciation, les temps de réponse et la mémoire avant de rendre la fonction accessible à tous.

## Modèles et attribution

- M-Kiriku ASR : https://huggingface.co/AIHubSN/M-Kiriku-ASR — modèle Apache 2.0 ; mentionner AI Hub Senegal.
- ADIA TTS : https://huggingface.co/CONCREE/Adia_TTS — modèle Apache 2.0 ; mentionner CONCREE.
