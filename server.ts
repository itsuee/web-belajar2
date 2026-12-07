import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleHealth,
  handleRegenerateFlashcards,
  handleRegenerateQuiz,
  handleStudyAnalogy,
  handleStudyChat,
  handleStudyEvaluateShort,
  handleStudyGenerate,
  handleStudyLens,
  handleStudyLensClarify,
  handleStudySimplify,
  handleStudyWorkedExample,
  handleStudyYouTube,
} from './src/server/studyApiHandlers.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (req, res) => handleHealth(req, res));
  app.post('/api/study/generate', (req, res) => void handleStudyGenerate(req, res));
  app.post('/api/study/youtube', (req, res) => void handleStudyYouTube(req, res));
  app.post('/api/study/chat', (req, res) => void handleStudyChat(req, res));
  app.post('/api/study/regenerate-flashcards', (req, res) => void handleRegenerateFlashcards(req, res));
  app.post('/api/study/regenerate-quiz', (req, res) => void handleRegenerateQuiz(req, res));
  app.post('/api/study/analogy', (req, res) => void handleStudyAnalogy(req, res));
  app.post('/api/study/simplify', (req, res) => void handleStudySimplify(req, res));
  app.post('/api/study/worked-example', (req, res) => void handleStudyWorkedExample(req, res));
  app.post('/api/study/evaluate-short', (req, res) => void handleStudyEvaluateShort(req, res));
  app.post('/api/study/lens', (req, res) => void handleStudyLens(req, res));
  app.post('/api/study/lens-clarify', (req, res) => void handleStudyLensClarify(req, res));

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lembar Belajar server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
