import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import userRoutes from '../modules/users/user.routes';
import reportRoutes, { publicRouter } from '../modules/reports/report.routes';
import weatherRoutes from '../modules/weather/weather.routes';
import aiRoutes from '../modules/ai/ai.routes';
import adminRoutes from '../modules/admin/admin.routes';
import assignmentRoutes from '../modules/assignments/assignment.routes';
import analyticsRoutes from '../modules/analytics/analytics.routes';
import mapRoutes from '../modules/map/map.routes';
import ngoRoutes, { publicNgoRouter } from '../modules/ngos/ngo.routes';
import adminNgoRoutes from '../modules/ngos/ngo.admin.routes';
import notificationRoutes from '../modules/notifications/notification.routes';
import weatherPreferenceRoutes from '../modules/weather/weather-preference.routes';
import essentialsRoutes from '../modules/essentials/essentials.routes';
import profileRoutes from '../modules/profile/profile.routes';
import { adminProjectRouter, businessRouter, ngoProjectRouter, publicProjectRouter } from '../modules/projects/project.routes';
import { adminTankerRouter, citizenTankerRouter, publicTankerRouter, tankerRouter } from '../modules/tankers/tanker.routes';
import routeRoutes from '../modules/routes/route.routes';
import { getDatabaseState } from '../config/db';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'WaterWatch AI API is running',
    data: {
      database: getDatabaseState(),
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/reports', reportRoutes);
router.use('/public', publicRouter);
router.use('/public', publicNgoRouter);
router.use('/public', publicProjectRouter);
router.use('/public', publicTankerRouter);
router.use('/public/essentials', essentialsRoutes);
router.use('/public/routes', routeRoutes);
router.use('/weather', weatherRoutes);
router.use('/ai', aiRoutes);
router.use('/admin', adminRoutes);
router.use('/admin/analytics', analyticsRoutes);
router.use('/admin/ngos', adminNgoRoutes);
router.use('/admin', adminProjectRouter);
router.use('/admin', adminTankerRouter);
router.use('/field-worker/assignments', assignmentRoutes);
router.use('/ngo', ngoRoutes);
router.use('/ngo', ngoProjectRouter);
router.use('/business', businessRouter);
router.use('/tanker', tankerRouter);
router.use('/citizen/tankers', citizenTankerRouter);
router.use('/notifications', notificationRoutes);
router.use('/citizen/weather-preferences', weatherPreferenceRoutes);
router.use('/profile', profileRoutes);
router.use('/map', mapRoutes);

export default router;
