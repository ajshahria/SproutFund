import { Router } from 'express';
import * as controller from '../controllers/campaign.controller';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { verifyToken } from '../middleware/verifyToken';
import { campaignStatusSchema, createCampaignSchema, updateCampaignSchema } from '../validators/campaign.validator';

const router = Router();

router.get('/', controller.getCampaigns);
router.post('/', verifyToken, requireRole('creator'), validate(createCampaignSchema), controller.postCampaign);
// Named routes stay before /:id, or Express treats them as an ID
router.get('/top', controller.getTopCampaigns);
router.get('/mine', verifyToken, requireRole('creator'), controller.getMyCampaigns);
router.get('/all', verifyToken, requireRole('admin'), controller.getAllCampaigns);
router.get('/:id', controller.getCampaign);
router.patch('/:id', verifyToken, requireRole('creator'), validate(updateCampaignSchema), controller.patchCampaign);
router.patch('/:id/status', verifyToken, requireRole('admin'), validate(campaignStatusSchema), controller.patchCampaignStatus);
router.delete('/:id', verifyToken, requireRole('creator', 'admin'), controller.removeCampaign);

export default router;
