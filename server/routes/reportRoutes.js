import { Router } from 'express';
import {
  getWeeklyReport,
  getMonthlyReport,
  exportReport,
} from '../controllers/reportController.js';
import { requireAuth } from '../middleware/auth.js';

export const reportRouter = Router();
reportRouter.use(requireAuth);

reportRouter.get('/weekly', getWeeklyReport);
reportRouter.get('/monthly', getMonthlyReport);
reportRouter.get('/export', exportReport);
