import { Request, Response } from 'express';
import { ServiceService } from '../services/ServiceService';

/**
 * Service Controller
 * Handles HTTP requests for service details
 */
export class ServiceController {
  private serviceService = new ServiceService();

  /**
   * GET /api/services/:id
   * Returns service details by ID
   */
  async getServiceById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Service id is required',
        });
      }

      const service = await this.serviceService.getServiceById(id);

      return res.status(200).json({
        success: true,
        message: 'Service details retrieved successfully',
        data: {
          service,
        },
      });
    } catch (error: any) {
      if (error.message === 'Service not found') {
        return res.status(404).json({
          success: false,
          message: 'Service not found',
        });
      }

      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to fetch service details',
      });
    }
  }
}
