jest.mock('../../data-source', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => ({
      findOne: jest.fn(),
      find: jest.fn(),
      count: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
    })),
    createQueryBuilder: jest.fn(),
  },
}));

import { RecommendationController } from '../controllers/RecommendationController';

describe('RecommendationController', () => {
  let controller: RecommendationController;
  let recommendationServiceMock: {
    getRecommendations: jest.Mock;
    getColdStartRecommendations: jest.Mock;
    getTrendingServices: jest.Mock;
  };

  const createResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  beforeEach(() => {
    controller = new RecommendationController();
    recommendationServiceMock = {
      getRecommendations: jest.fn(),
      getColdStartRecommendations: jest.fn(),
      getTrendingServices: jest.fn(),
    };
    (controller as any).recommendationService = recommendationServiceMock;
  });

  describe('getRecommendations()', () => {
    it('returns 400 when limit is not a valid number', async () => {
      const req: any = {
        query: { limit: 'abc' },
        user: { id: 'user-1' },
      };
      const res = createResponse();

      await controller.getRecommendations(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Limit must be between 1 and 100',
      });
      expect(recommendationServiceMock.getRecommendations).not.toHaveBeenCalled();
    });

    it('forwards a valid limit to personalized recommendations', async () => {
      recommendationServiceMock.getRecommendations.mockResolvedValue([{ id: 'service-1' }]);

      const req: any = {
        query: { limit: '3' },
        user: { id: 'user-1' },
      };
      const res = createResponse();

      await controller.getRecommendations(req, res);

      expect(recommendationServiceMock.getRecommendations).toHaveBeenCalledWith(
        'user-1',
        undefined,
        3
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Found 1 recommendations for you',
        data: [{ id: 'service-1' }],
      });
    });

    it('uses the default limit when limit is omitted', async () => {
      recommendationServiceMock.getColdStartRecommendations.mockResolvedValue([{ id: 'service-1' }]);

      const req: any = {
        query: {},
      };
      const res = createResponse();

      await controller.getRecommendations(req, res);

      expect(recommendationServiceMock.getColdStartRecommendations).toHaveBeenCalledWith(10);
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('returns authenticated recommendations with the required fields and requested limit', async () => {
      recommendationServiceMock.getRecommendations.mockResolvedValue([
        {
          id: 'service-1',
          score: 13,
          scoreBreakdown: {
            interestMatch: 5,
            locationProximity: 3,
            ratingBonus: 2,
            trendingBonus: 2,
            recentActivity: 1,
          },
          recommendationReason: 'Matches your interests and nearby location',
        },
        {
          id: 'service-2',
          score: 8,
          scoreBreakdown: {
            interestMatch: 0,
            locationProximity: 3,
            ratingBonus: 2,
            trendingBonus: 2,
            recentActivity: 1,
          },
          recommendationReason: 'Popular nearby service',
        },
      ]);

      const req: any = {
        query: { limit: '2' },
        user: { id: 'user-1' },
      };
      const res = createResponse();

      await controller.getRecommendations(req, res);

      expect(recommendationServiceMock.getRecommendations).toHaveBeenCalledWith('user-1', undefined, 2);
      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Found 2 recommendations for you',
        data: [
          {
            id: 'service-1',
            score: 13,
            scoreBreakdown: {
              interestMatch: 5,
              locationProximity: 3,
              ratingBonus: 2,
              trendingBonus: 2,
              recentActivity: 1,
            },
            recommendationReason: 'Matches your interests and nearby location',
          },
          {
            id: 'service-2',
            score: 8,
            scoreBreakdown: {
              interestMatch: 0,
              locationProximity: 3,
              ratingBonus: 2,
              trendingBonus: 2,
              recentActivity: 1,
            },
            recommendationReason: 'Popular nearby service',
          },
        ],
      });

      const recommendations = res.json.mock.calls[0][0].data;
      expect(Array.isArray(recommendations)).toBe(true);
      recommendations.forEach((recommendation: any) => {
        expect(recommendation).toEqual(
          expect.objectContaining({
            id: expect.any(String),
            score: expect.any(Number),
            scoreBreakdown: expect.any(Object),
            recommendationReason: expect.any(String),
          })
        );
      });
    });
  });

  describe('getTrending()', () => {
    it('returns 400 when limit is out of range', async () => {
      const req: any = { query: { limit: '0' } };
      const res = createResponse();

      await controller.getTrending(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Limit must be between 1 and 50',
      });
      expect(recommendationServiceMock.getTrendingServices).not.toHaveBeenCalled();
    });

    it('forwards a valid limit to trending recommendations', async () => {
      recommendationServiceMock.getTrendingServices.mockResolvedValue([{ id: 'service-1' }]);

      const req: any = { query: { limit: '5' } };
      const res = createResponse();

      await controller.getTrending(req, res);

      expect(recommendationServiceMock.getTrendingServices).toHaveBeenCalledWith(5);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Found 1 trending services',
        data: [{ id: 'service-1' }],
      });
    });
  });

  describe('getNearby()', () => {
    it('returns 400 when nearby limit is invalid', async () => {
      const req: any = {
        query: { latitude: '47.9', longitude: '106.9', limit: 'abc' },
        user: { id: 'user-1' },
      };
      const res = createResponse();

      await controller.getNearby(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Limit must be between 1 and 100',
      });
      expect(recommendationServiceMock.getRecommendations).not.toHaveBeenCalled();
    });

    it('forwards a valid nearby limit to the service', async () => {
      recommendationServiceMock.getRecommendations.mockResolvedValue([{ id: 'service-1' }]);

      const req: any = {
        query: { latitude: '47.9', longitude: '106.9', limit: '2' },
        user: { id: 'user-1' },
      };
      const res = createResponse();

      await controller.getNearby(req, res);

      expect(recommendationServiceMock.getRecommendations).toHaveBeenCalledWith(
        'user-1',
        { latitude: 47.9, longitude: 106.9 },
        2
      );
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('getByCategory()', () => {
    it('returns 400 when category limit is invalid', async () => {
      const req: any = {
        params: { categoryId: 'cat-a' },
        query: { limit: 'abc' },
        user: { id: 'user-1' },
      };
      const res = createResponse();

      await controller.getByCategory(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Limit must be between 1 and 100',
      });
      expect(recommendationServiceMock.getRecommendations).not.toHaveBeenCalled();
    });

    it('forwards a valid category limit to the service', async () => {
      recommendationServiceMock.getRecommendations.mockResolvedValue([{ id: 'service-1' }]);

      const req: any = {
        params: { categoryId: 'cat-a' },
        query: { limit: '4' },
        user: { id: 'user-1' },
      };
      const res = createResponse();

      await controller.getByCategory(req, res);

      expect(recommendationServiceMock.getRecommendations).toHaveBeenCalledWith(
        'user-1',
        { latitude: 0, longitude: 0 },
        4
      );
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });
});
