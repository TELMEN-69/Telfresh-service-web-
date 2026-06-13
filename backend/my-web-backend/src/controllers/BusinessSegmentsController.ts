import { Request, Response } from 'express';
import { AppDataSource, Business } from '../../data-source';
import { BusinessSegmentsService } from '../services/BusinessSegmentsService';

export class BusinessSegmentsController {
  private segmentsService = new BusinessSegmentsService();

  /**
   * GET /api/businesses/:businessId/segments
   * Returns computed segment counts for the given business.
   *
   * AuthN/AuthZ:
   * - businessOwnershipMiddleware.verifyBusinessAccess ensures the requester is a businessman
   * - this handler additionally ensures businessId belongs to that owner
   */
  async getBusinessSegments(req: Request, res: Response) {
    try {
      const businessId = req.params.businessId;

      if (!businessId || typeof businessId !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'businessId is required',
        });
      }

      const decodedUser = (req as any).user as { id?: string } | undefined;
      const userId = decodedUser?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const businessRepo = AppDataSource.getRepository(Business);

      const business = await businessRepo.findOne({
        where: { id: businessId, ownerId: userId },
        select: ['id'],
      });

      if (!business) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You do not own this business.',
        });
      }

      const segments = await this.segmentsService.getBusinessSegmentsCounts(businessId);

      return res.status(200).json({
        success: true,
        message: 'Business segments retrieved successfully',
        data: {
          segments,
        },
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch business segments',
      });
    }
  }
}
