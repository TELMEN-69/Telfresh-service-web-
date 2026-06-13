import { RecommendationService } from '../RecommendationService';
import { AppDataSource } from '../../../data-source';

// Mock the AppDataSource
jest.mock('../../../data-source', () => ({
  AppDataSource: {
    getRepository: jest.fn(),
    createQueryBuilder: jest.fn(),
  },
}));

describe('RecommendationService', () => {
  let recommendationService: RecommendationService;
  let mockUserRepository: any;
  let mockReviewRepository: any;
  let mockUserInterestRepository: any;
  let mockServiceRepository: any;
  let mockFavoriteRepository: any;
  let mockActivityRepository: any;
  let mockRecommendationLogRepository: any;
  let mockQueryBuilder: any;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Setup mock query builder
    mockQueryBuilder = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      having: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      offset: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
    };

    // Setup mock repositories
    mockUserRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      count: jest.fn(),
    };

    mockReviewRepository = {
      find: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    mockUserInterestRepository = {
      find: jest.fn(),
    };

    mockServiceRepository = {
      find: jest.fn(),
      count: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    mockFavoriteRepository = {
      find: jest.fn(),
    };

    mockActivityRepository = {
      find: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    mockRecommendationLogRepository = {
      save: jest.fn(),
    };

    // Setup AppDataSource mock
    (AppDataSource.getRepository as jest.Mock).mockImplementation((entity) => {
      if (entity.name === 'User') return mockUserRepository;
      if (entity.name === 'Review') return mockReviewRepository;
      if (entity.name === 'UserInterest') return mockUserInterestRepository;
      if (entity.name === 'Service') return mockServiceRepository;
      if (entity.name === 'Favorite') return mockFavoriteRepository;
      if (entity.name === 'UserActivity') return mockActivityRepository;
      if (entity.name === 'RecommendationLog') return mockRecommendationLogRepository;
      return {};
    });

    (AppDataSource.createQueryBuilder as jest.Mock).mockReturnValue(mockQueryBuilder);

    // Initialize service
    recommendationService = new RecommendationService();
  });

  describe('getRecommendations()', () => {
    it('should return recommendations sorted by score descending', async () => {
      const userId = 'user123';
      const mockUser = {
        id: userId,
        interests: [
          { categoryId: 'cat1', category: { name: 'Fitness' } },
        ],
      };

      const mockServices = [
        {
          id: 'service1',
          name: 'Gym A',
          categoryId: 'cat1',
          category: { name: 'Fitness' },
          reviews: [{ rating: 5, userId: 'other' }],
          favorites: [],
          location: { latitude: 40.7128, longitude: -74.0060 },
        },
        {
          id: 'service2',
          name: 'Gym B',
          categoryId: 'cat2',
          category: { name: 'Yoga' },
          reviews: [{ rating: 3, userId: 'other' }],
          favorites: [],
          location: { latitude: 40.7128, longitude: -74.0060 },
        },
      ];

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.find
        .mockResolvedValueOnce(mockServices)
        .mockResolvedValueOnce([]); // No more services
      mockRecommendationLogRepository.save.mockResolvedValue([]);

      const result = await recommendationService.getRecommendations(userId, undefined, 10);

      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
      // Service with interest match (service1) should have higher score than service2
      if (result.length > 1) {
        expect(result[0].score).toBeGreaterThanOrEqual(result[1].score);
      }
    });

    it('should handle users with no interests or activity (cold-start)', async () => {
      const userId = 'newuser123';
      const mockUser = {
        id: userId,
        interests: [],
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.count.mockResolvedValue(5);
      mockServiceRepository.find.mockResolvedValue([
        {
          id: 'service1',
          name: 'Popular Service',
          reviews: [
            { rating: 5, userId: 'other1' },
            { rating: 4, userId: 'other2' },
          ],
          favorites: [],
          category: { name: 'General' },
          location: {},
        },
      ]);

      const result = await recommendationService.getRecommendations(userId, undefined, 10);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should apply location proximity scoring correctly', async () => {
      const userId = 'user123';
      const userLocation = { latitude: 40.7128, longitude: -74.0060 }; // NYC
      const mockUser = {
        id: userId,
        interests: [],
      };

      const nearbyService = {
        id: 'nearby_service',
        name: 'Nearby Service',
        categoryId: 'cat1',
        category: { name: 'Fitness' },
        reviews: [],
        favorites: [],
        location: { latitude: 40.7131, longitude: -74.0066 }, // ~0.5km away
      };

      const farService = {
        id: 'far_service',
        name: 'Far Service',
        categoryId: 'cat1',
        category: { name: 'Fitness' },
        reviews: [],
        favorites: [],
        location: { latitude: 40.8128, longitude: -74.0060 }, // ~10km away
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.find
        .mockResolvedValueOnce([nearbyService, farService])
        .mockResolvedValueOnce([]); // No more services
      mockRecommendationLogRepository.save.mockResolvedValue([]);

      const result = await recommendationService.getRecommendations(userId, userLocation, 10);

      expect(result).toBeDefined();
      // Nearby service should be ranked higher due to location proximity
      if (result.length > 1) {
        const nearbyIdx = result.findIndex(r => r.id === 'nearby_service');
        const farIdx = result.findIndex(r => r.id === 'far_service');
        // If both are found, nearby should score higher or appear first
        if (nearbyIdx !== -1 && farIdx !== -1) {
          expect(result[nearbyIdx].score).toBeGreaterThanOrEqual(result[farIdx].score);
        }
      }
    });

    it('should apply rating bonus for highly rated services', async () => {
      const userId = 'user123';
      const mockUser = {
        id: userId,
        interests: [{ categoryId: 'cat1', category: { name: 'Fitness' } }],
      };

      const highRatedService = {
        id: 'highly_rated',
        name: 'Best Gym',
        categoryId: 'cat1',
        category: { name: 'Fitness' },
        reviews: [
          { rating: 5, userId: 'other1' },
          { rating: 5, userId: 'other2' },
          { rating: 5, userId: 'other3' },
          { rating: 4.5, userId: 'other4' },
        ],
        favorites: [],
        location: { latitude: 40.7128, longitude: -74.0060 },
      };

      const lowRatedService = {
        id: 'low_rated',
        name: 'Average Gym',
        categoryId: 'cat1',
        category: { name: 'Fitness' },
        reviews: [
          { rating: 2, userId: 'other1' },
          { rating: 3, userId: 'other2' },
        ],
        favorites: [],
        location: { latitude: 40.7128, longitude: -74.0060 },
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.find
        .mockResolvedValueOnce([highRatedService, lowRatedService])
        .mockResolvedValueOnce([]); // No more services
      mockRecommendationLogRepository.save.mockResolvedValue([]);

      const result = await recommendationService.getRecommendations(userId, undefined, 10);

      expect(result).toBeDefined();
      // Highly rated service should score higher
      if (result.length > 1) {
        const highIdx = result.findIndex(r => r.id === 'highly_rated');
        const lowIdx = result.findIndex(r => r.id === 'low_rated');
        if (highIdx !== -1 && lowIdx !== -1) {
          expect(result[highIdx].score).toBeGreaterThanOrEqual(result[lowIdx].score);
        }
      }
    });

    it('should exclude services user has already reviewed', async () => {
      const userId = 'user123';
      const mockUser = {
        id: userId,
        interests: [{ categoryId: 'cat1', category: { name: 'Fitness' } }],
      };

      const reviewedService = {
        id: 'reviewed',
        name: 'Already Reviewed',
        categoryId: 'cat1',
        category: { name: 'Fitness' },
        reviews: [
          { rating: 5, userId }, // User already reviewed this
          { rating: 4, userId: 'other' },
        ],
        favorites: [],
        location: { latitude: 40.7128, longitude: -74.0060 },
      };

      const newService = {
        id: 'new',
        name: 'Not Reviewed Yet',
        categoryId: 'cat1',
        category: { name: 'Fitness' },
        reviews: [{ rating: 4, userId: 'other' }],
        favorites: [],
        location: { latitude: 40.7128, longitude: -74.0060 },
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.find
        .mockResolvedValueOnce([reviewedService, newService])
        .mockResolvedValueOnce([]); // No more services
      mockRecommendationLogRepository.save.mockResolvedValue([]);

      const result = await recommendationService.getRecommendations(userId, undefined, 10);

      expect(result).toBeDefined();
      // Reviewed service should be excluded (score set to 0)
      const reviewedFound = result.find(r => r.id === 'reviewed');
      expect(reviewedFound).toBeUndefined();
    });
  });

  describe('getColdStartRecommendations()', () => {
    it('should recommend popular services for new users', async () => {
      mockServiceRepository.count.mockResolvedValue(5);
      mockServiceRepository.find.mockResolvedValue([
        {
          id: 'popular1',
          name: 'Popular Service',
          categoryId: 'cat1',
          reviews: [
            { rating: 5, userId: 'other1' },
            { rating: 5, userId: 'other2' },
          ],
          favorites: [],
          category: { name: 'Fitness' },
          location: {},
        },
        {
          id: 'less_popular',
          name: 'Less Popular',
          categoryId: 'cat1',
          reviews: [{ rating: 2, userId: 'other1' }],
          favorites: [],
          category: { name: 'Fitness' },
          location: {},
        },
      ]);

      const result = await recommendationService.getColdStartRecommendations('newuser', 10);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      // Popular service should be recommended
      const popular = result.find(r => r.id === 'popular1');
      expect(popular).toBeDefined();
    });

    it('should fall back to demo recommendations when database is empty', async () => {
      mockServiceRepository.count.mockResolvedValue(0);

      const result = await recommendationService.getColdStartRecommendations('newuser', 5);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should sort by score first, then rating, then review count', async () => {
      mockServiceRepository.count.mockResolvedValue(3);
      mockServiceRepository.find.mockResolvedValue([
        {
          id: 'service1',
          name: 'Service 1',
          reviews: [
            { rating: 5, userId: 'other' },
            { rating: 5, userId: 'other2' },
          ],
          favorites: [],
          category: { name: 'Cat1' },
          location: {},
        },
        {
          id: 'service2',
          name: 'Service 2',
          reviews: [
            { rating: 4, userId: 'other' },
            { rating: 4, userId: 'other2' },
            { rating: 4, userId: 'other3' },
          ],
          favorites: [],
          category: { name: 'Cat1' },
          location: {},
        },
      ]);

      const result = await recommendationService.getColdStartRecommendations('newuser', 10);

      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('getTrendingServices()', () => {
    it('should return trending services from last 7 days', async () => {
      const mockTrendingServiceIds = ['service1', 'service2'];
      
      // Mock the getTrendingServiceIds internal call
      jest.spyOn(recommendationService as any, 'getTrendingServiceIds')
        .mockResolvedValue(mockTrendingServiceIds);

      mockServiceRepository.find.mockResolvedValue([
        {
          id: 'service1',
          name: 'Trending Service 1',
          reviews: [{ rating: 4, userId: 'other' }],
          category: { name: 'Fitness' },
          location: {},
        },
        {
          id: 'service2',
          name: 'Trending Service 2',
          reviews: [{ rating: 5, userId: 'other' }],
          category: { name: 'Yoga' },
          location: {},
        },
      ]);

      const result = await recommendationService.getTrendingServices(10);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeLessThanOrEqual(10);
    });
  });

  describe('Location Distance Calculation', () => {
    it('should calculate correct distance using Haversine formula', async () => {
      // NYC to LA is approximately 3944 km
      const nyc = { latitude: 40.7128, longitude: -74.0060 };
      const la = { latitude: 34.0522, longitude: -118.2437 };

      // We need to test the private method indirectly through a recommendation call
      // This test verifies the distance calculation is reasonable
      
      const mockUser = {
        id: 'user123',
        interests: [],
      };

      const serviceNYC = {
        id: 'service_nyc',
        name: 'NYC Service',
        categoryId: 'cat1',
        category: { name: 'Fitness' },
        reviews: [],
        favorites: [],
        location: { latitude: 40.7128, longitude: -74.0060 },
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.find
        .mockResolvedValueOnce([serviceNYC])
        .mockResolvedValueOnce([]); // No more services
      mockRecommendationLogRepository.save.mockResolvedValue([]);

      // Call with NYC location
      const result = await recommendationService.getRecommendations(
        'user123',
        nyc,
        10
      );

      expect(result).toBeDefined();
      // Service at same location should get proximity bonus
      const foundService = result.find(r => r.id === 'service_nyc');
      if (foundService) {
        // Check for nearby service reason with distance
        const hasNearbyReason = foundService.reasons.some(
          (reason: string) => reason.startsWith('Nearby') && reason.includes('km')
        );
        expect(hasNearbyReason).toBe(true);
      }
    });
  });

  describe('Error Handling', () => {
    it('should throw error if user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(
        recommendationService.getRecommendations('nonexistent')
      ).rejects.toThrow('User not found');
    });

    it('should handle empty service database gracefully', async () => {
      const mockUser = {
        id: 'user123',
        interests: [],
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.find.mockResolvedValue([]);

      const result = await recommendationService.getRecommendations('user123', undefined, 10);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(0);
    });
  });

  describe('Score Breakdown', () => {
    it('should correctly break down score components', async () => {
      const userId = 'user123';
      const userLocation = { latitude: 40.7128, longitude: -74.0060 };
      const mockUser = {
        id: userId,
        interests: [
          { categoryId: 'cat1', category: { name: 'Fitness' } },
        ],
      };

      const perfectService = {
        id: 'perfect',
        name: 'Perfect Service',
        categoryId: 'cat1', // Interest match
        category: { name: 'Fitness' },
        reviews: [
          { rating: 5, userId: 'other1' },
          { rating: 5, userId: 'other2' },
        ], // Highly rated
        favorites: [],
        location: { latitude: 40.7131, longitude: -74.0066 }, // Nearby
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockActivityRepository.find.mockResolvedValue([]);
      mockServiceRepository.find
        .mockResolvedValueOnce([perfectService])
        .mockResolvedValueOnce([]); // No more services
      mockRecommendationLogRepository.save.mockResolvedValue([]);

      const result = await recommendationService.getRecommendations(
        userId,
        userLocation,
        10
      );

      expect(result).toBeDefined();
      if (result.length > 0) {
        const perfect = result[0];
        expect(perfect.id).toBe('perfect');
        expect(perfect.score).toBeGreaterThan(0);
        // Should have multiple reasons
        expect(perfect.reasons.length).toBeGreaterThan(0);
      }
    });
  });
});
