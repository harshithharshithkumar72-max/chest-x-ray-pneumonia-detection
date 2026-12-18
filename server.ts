import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    predictedCategory: {
      type: Type.STRING,
      description:
        'Primary diagnostic classification: "Normal", "Bacterial Pneumonia", "Viral Pneumonia", or "Non-Diagnostic".',
    },
    pneumoniaDetected: {
      type: Type.BOOLEAN,
      description: 'True if pneumonia findings are present, false otherwise.',
    },
    severity: {
      type: Type.STRING,
      description:
        'Estimated radiographic extent: "None", "Mild", "Moderate", "Severe", or "Indeterminate".',
    },
    confidence: {
      type: Type.NUMBER,
      description: 'Model confidence percentage for the predicted category from 0 to 100.',
    },
    classProbabilities: {
      type: Type.OBJECT,
      properties: {
        normal: { type: Type.NUMBER, description: 'Probability for Normal (0-100).' },
        bacterialPneumonia: {
          type: Type.NUMBER,
          description: 'Probability for Bacterial Pneumonia (0-100).',
        },
        viralPneumonia: {
          type: Type.NUMBER,
          description: 'Probability for Viral Pneumonia (0-100).',
        },
      },
      required: ['normal', 'bacterialPneumonia', 'viralPneumonia'],
    },
    imageQuality: {
      type: Type.OBJECT,
      properties: {
        projection: { type: Type.STRING, description: 'Estimated projection e.g. PA, AP, or Unknown.' },
        inspiration: { type: Type.STRING, description: 'Inspiratory effort assessment.' },
        exposure: { type: Type.STRING, description: 'Radiographic penetration/exposure assessment.' },
        diagnosticQuality: {
          type: Type.STRING,
          description: '"Adequate", "Suboptimal", or "Non-Diagnostic".',
        },
      },
      required: ['projection', 'inspiration', 'exposure', 'diagnosticQuality'],
    },
    radiographicFindings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          region: { type: Type.STRING, description: 'Anatomical region assessed.' },
          finding: { type: Type.STRING, description: 'Concise radiographic observation.' },
          significance: {
            type: Type.STRING,
            description: '"Normal", "Abnormal", or "Equivocal".',
          },
        },
        required: ['region', 'finding', 'significance'],
      },
    },
    attentionRegions: {
      type: Type.ARRAY,
      description:
        'Spatial activation regions (Grad-CAM style) on the image where radiographic abnormalities or key anatomical landmarks appear. Coordinates in percent (0-100) from top-left.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: 'Short anatomical label e.g. Right Lower Lobe.' },
          xPercent: { type: Type.NUMBER, description: 'Horizontal center in percent (0-100).' },
          yPercent: { type: Type.NUMBER, description: 'Vertical center in percent (0-100).' },
          radiusPercent: { type: Type.NUMBER, description: 'Radius of region in percent (8-28).' },
          intensity: { type: Type.NUMBER, description: 'Activation strength from 0.1 to 1.0.' },
        },
        required: ['label', 'xPercent', 'yPercent', 'radiusPercent', 'intensity'],
      },
    },
    clinicalImpression: {
      type: Type.STRING,
      description: 'Concise 2-3 sentence structured radiology impression for the attending clinician.',
    },
    recommendedNextSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-4 practical clinical follow-up steps.',
    },
  },
  required: [
    'predictedCategory',
    'pneumoniaDetected',
    'severity',
    'confidence',
    'classProbabilities',
    'imageQuality',
    'radiographicFindings',
    'attentionRegions',
    'clinicalImpression',
    'recommendedNextSteps',
  ],
};

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze-xray', async (req, res) => {
    const startTime = Date.now();
    try {
      const { imageBase64, mimeType, projection, clinicalNote } = req.body ?? {};

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Missing chest X-ray image payload.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;
      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const contextLines: string[] = [];
      if (projection && projection !== 'Auto') {
        contextLines.push(`Reported radiographic view: ${projection}.`);
      }
      if (clinicalNote && typeof clinicalNote === 'string' && clinicalNote.trim()) {
        contextLines.push(`Attending clinician note: ${clinicalNote.trim().slice(0, 400)}`);
      }

      const prompt = `Analyze this uploaded image as a clinical thoracic radiology decision-support classifier for Pneumonia Detection.

First verify whether the image is actually a chest radiograph (X-ray). If it is NOT a chest X-ray (e.g., an unrelated photo, blank image, or corrupted scan), set predictedCategory to "Non-Diagnostic", pneumoniaDetected to false, severity to "Indeterminate", imageQuality.diagnosticQuality to "Non-Diagnostic", and explain clearly in clinicalImpression.

If it IS a chest X-ray:
1. Classify into one of:
   - "Normal" (clear lung fields, sharp costophrenic angles, no focal consolidation or interstitial infiltrates)
   - "Bacterial Pneumonia" (focal/lobar airspace consolidation, air bronchograms, dense homogeneous opacity, or parapneumonic effusion)
   - "Viral Pneumonia" (bilateral patchy interstitial infiltrates, peribronchial cuffing, diffuse ground-glass opacities)
2. Ensure classProbabilities (normal + bacterialPneumonia + viralPneumonia) sum to 100 and align with predictedCategory and confidence.
3. Provide 4 concise radiographicFindings covering Right Lung Field, Left Lung Field, Costophrenic Angles, and Cardiomediastinal Silhouette.
4. Provide 1 to 3 attentionRegions in percentage coordinates (xPercent 0-100 from left, yPercent 0-100 from top, radiusPercent 10-25, intensity 0.25-0.98) pinpointing where the CNN attention / pathology opacity is concentrated (remember in standard PA chest X-rays, the patient's Right lung is on the viewer's LEFT side xPercent ~25-42, and Left lung is on the viewer's RIGHT side xPercent ~58-75). For Normal scans, place low-intensity (0.25-0.38) symmetric baseline lung field checks.
5. Keep clinicalImpression factual, concise, and framed as decision support requiring radiologist confirmation.
${contextLines.length ? '\nContext:\n' + contextLines.join('\n') : ''}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: cleanBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          systemInstruction:
            'You are an expert thoracic radiologist and CNN diagnostic imaging pipeline assistant. Output strictly valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: analysisSchema,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'Empty diagnostic response from analysis model.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const inferenceMs = Date.now() - startTime;

      res.json({
        ...parsed,
        inferenceMs,
        analyzedAt: new Date().toISOString(),
      });
    } catch (error: unknown) {
      console.error('X-ray analysis error:', error);
      const message =
        error instanceof Error ? error.message : 'Unexpected diagnostic server error.';
      const status =
        message.includes('API_KEY') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PulmoNet diagnostic server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
