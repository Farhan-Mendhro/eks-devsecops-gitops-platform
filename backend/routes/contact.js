import { Router } from 'express';
import { createContactHandler } from '../controllers/contact-controller.js';

const router = Router();

router.post('/', createContactHandler);

export default router;
