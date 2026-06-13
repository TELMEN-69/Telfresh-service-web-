jest.mock('../../data-source', () => ({
  AppDataSource: {
    getRepository: jest.fn(),
    createQueryBuilder: jest.fn(),
  },
}));

import { RecommendationService } from '../services/RecommendationService';

describe('RecommendationService', () => {
  let recommendationService: RecommendationService;
  let mockUserRepository: any;
  let mockActivityRepository: any;
  let mockServiceRepository: any;
  let mockRecommendationLogRepository: any;
  let getTrendingServiceIdsSpy: jest.SpyInstance;
  let serviceRepositoryItems: any[];

  beforeEach(() => {
    mockUserRepository = { findOne: jest.fn() };
    mockActivityRepository = { find: jest.fn() };
    mockServiceRepository = {
      find: jest.fn(async (options?: any) => {
        const skip = options?.skip ?? 0;
        const take = options?.take ?? serviceRepositoryItems.length;
        return serviceRepositoryItems.slice(skip, skip + take);
      }),
      count: jest.fn(async () => serviceRepositoryItems.length),
    };
    mockRecommendationLogRepository = { save: jest.fn().mockResolvedValue(undefined) };
    serviceRepositoryItems = [];

    recommendationService = new RecommendationService() as any;
    (recommendationService as any).userRepository = mockUserRepository;
    (recommendationService as any).activityRepository = mockActivityRepository;
    (recommendationService as any).serviceRepository = mockServiceRepository;
    (recommendationService as any).recommendationLogRepository = mockRecommendationLogRepository;

    mockActivityRepository.find.mockResolvedValue([]);
    getTrendingServiceIdsSpy = jest.spyOn(recommendationService as any, 'getTrendingServiceIds').mockResolvedValue([]);
  });

  describe('getRecommendations()', () => {
    it('1.1 - Хэрэглэгч олдсонгүй тохиолдолд алдаа буцах ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);
      await expect(recommendationService.getRecommendations('missing-user', undefined, 10)).rejects.toThrow('User not found');
    });

    it('1.2 - Хүйтэн эхлэл тохиолдолд getColdStartRecommendations дуудагдах ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      mockActivityRepository.find.mockResolvedValue([]);
      const coldStartSpy = jest.spyOn(recommendationService as any, 'getColdStartRecommendations').mockResolvedValue([
        { id: 'service-1', score: 4 },
      ]);

      const result = await recommendationService.getRecommendations('user-1', undefined, 10);

      expect(coldStartSpy).toHaveBeenCalledWith('user-1', 10, []);
      expect(result).toEqual([{ id: 'service-1', score: 4 }]);
    });

    it('1.3 - category нь хэрэглэгчийн сонирхолтой таарахад INTEREST_MATCH оноо нэмэгдэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [{ categoryId: 'cat-a' }] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Service A',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [],
          favorites: [],
        },
      ];
      getTrendingServiceIdsSpy.mockResolvedValue([]);

      const result = await recommendationService.getRecommendations('user-1', undefined, 10);

      expect(result[0].score).toBe(5);
    });

    it('1.4 - 10км доторх байршилд LOCATION_PROXIMITY оноо нэмэгдэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Nearby Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 47.9203, longitude: 106.9203 },
          reviews: [],
          favorites: [],
        },
      ];
      const userLocation = { latitude: 47.9210, longitude: 106.9200 };

      const result = await recommendationService.getRecommendations('user-1', userLocation, 10);

      expect(result[0].score).toBe(3);
    });

    it('1.5 - avgRating >= 4.5 бол RATING_BONUS оноо нэмэгдэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Rated Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 5, userId: 'other' }],
          favorites: [],
        },
      ];

      const result = await recommendationService.getRecommendations('user-1', undefined, 10);

      expect(result[0].score).toBe(2);
    });

    it('1.6 - TRENDING_BONUS оноо нийт оноонд нэмэгдэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Trending Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [],
          favorites: [],
        },
      ];
      getTrendingServiceIdsSpy.mockResolvedValue(['service-1']);

      const result = await recommendationService.getRecommendations('user-1', undefined, 10);

      expect(result[0].score).toBe(2);
    });

    it('1.7 - RECENT_ACTIVITY оноо view_service/book/favorite/click_category тохиолдолд нэмэгдэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Activity Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [],
          favorites: [],
        },
      ];
      mockActivityRepository.find.mockResolvedValue([
        { action: 'view_service', entityId: 'cat-a', userId: 'user-1', entityType: 'category', metadata: {}, createdAt: new Date() },
      ]);

      const result = await recommendationService.getRecommendations('user-1', undefined, 10);

      expect(result[0].score).toBe(1);
    });

    it('1.8 - хэрэглэгч өмнө нь үйлчилгээний тойм бичсэн бол score 0 байх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Reviewed Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 5, userId: 'user-1' }],
          favorites: [],
        },
      ];

      const result = await recommendationService.getRecommendations('user-1', undefined, 10);

      expect(result).toEqual([]);
    });

    it('1.9 - үр дүнг оноогоор буурахаар эрэмбэлэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [{ categoryId: 'cat-a' }] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Best Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [],
          favorites: [],
        },
        {
          id: 'service-2',
          name: 'Second Service',
          description: 'Description',
          price: 50,
          categoryId: 'cat-b',
          category: { name: 'cat-b' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 5, userId: 'other' }],
          favorites: [],
        },
      ];

      const result = await recommendationService.getRecommendations('user-1', undefined, 10);

      expect(result.map((item: any) => item.score)).toEqual([5, 2]);
    });

    it('1.10 - limit параметрийг хэтрүүлэхгүй байх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [{ categoryId: 'cat-a' }] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'First Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [],
          favorites: [],
        },
        {
          id: 'service-2',
          name: 'Second Service',
          description: 'Description',
          price: 50,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [],
          favorites: [],
        },
      ];

      const result = await recommendationService.getRecommendations('user-1', undefined, 1);

      expect(result.length).toBe(1);
    });
  });

  describe('calculateDistance()', () => {
    it('2.1 - ижил координатуудын хооронд зай 0 байх ёстой', () => {
      const distance = (recommendationService as any).calculateDistance(47.9203, 106.9203, 47.9203, 106.9203);
      expect(distance).toBeCloseTo(0, 5);
    });

    it('2.2 - Улаанбаатар дахь хоёр координатын хооронд ойролцоогоор 5 км байх ёстой', () => {
      const distance = (recommendationService as any).calculateDistance(47.9203, 106.9203, 47.97, 106.9203);
      expect(distance).toBeGreaterThan(4.5);
      expect(distance).toBeLessThan(6);
    });

    it('2.3 - алсын зай > 10 км байх ёстой', () => {
      const distance = (recommendationService as any).calculateDistance(47.9203, 106.9203, 47.8, 106.9203);
      expect(distance).toBeGreaterThan(10);
    });
  });

  describe('getColdStartRecommendations()', () => {
    it('3.1 - avgRating дарааллаар сервисийг буцаах ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'High Rated',
          description: 'Description',
          price: 100,
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 4.8, userId: 'x' }],
          favorites: [],
        },
        {
          id: 'service-2',
          name: 'Lower Rated',
          description: 'Description',
          price: 90,
          category: { name: 'cat-b' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 4.6, userId: 'y' }],
          favorites: [],
        },
      ];

      const result = await (recommendationService as any).getColdStartRecommendations(10);

      expect(result[0].id).toBe('service-1');
      expect(result[1].id).toBe('service-2');
    });

    it('3.2 - avgRating тэнцүү бол reviewCount дарааллаар эрэмбэлэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'More Reviews',
          description: 'Description',
          price: 100,
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 4.5, userId: 'a' }, { rating: 4.5, userId: 'b' }],
          favorites: [],
        },
        {
          id: 'service-2',
          name: 'Fewer Reviews',
          description: 'Description',
          price: 90,
          category: { name: 'cat-b' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 4.5, userId: 'c' }],
          favorites: [],
        },
      ];

      const result = await (recommendationService as any).getColdStartRecommendations(10);

      expect(result[0].id).toBe('service-1');
      expect(result[1].id).toBe('service-2');
    });

    it('3.3 - limit параметрийг хүндэтгэх ёстой', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Service One',
          description: 'Description',
          price: 100,
          category: { name: 'cat-a' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 4.8, userId: 'x' }],
          favorites: [],
        },
        {
          id: 'service-2',
          name: 'Service Two',
          description: 'Description',
          price: 90,
          category: { name: 'cat-b' },
          location: { latitude: 0, longitude: 0 },
          reviews: [{ rating: 4.7, userId: 'y' }],
          favorites: [],
        },
      ];

      const result = await (recommendationService as any).getColdStartRecommendations('user-1', 1, []);

      expect(result.length).toBe(1);
    });
  });

  describe('Full scoring formula', () => {
    it('should calculate full recommendation score = 13', async () => {
      mockUserRepository.findOne.mockResolvedValue({ id: 'user-1', interests: [{ categoryId: 'cat-a' }] });
      serviceRepositoryItems = [
        {
          id: 'service-1',
          name: 'Perfect Service',
          description: 'Description',
          price: 100,
          categoryId: 'cat-a',
          category: { name: 'cat-a' },
          location: { latitude: 47.9203, longitude: 106.9203 },
          reviews: [{ rating: 4.5, userId: 'other' }, { rating: 4.5, userId: 'other-2' }],
          favorites: [],
        },
      ];
      getTrendingServiceIdsSpy.mockResolvedValue(['service-1']);
      mockActivityRepository.find.mockResolvedValue([
        { action: 'book', entityId: 'cat-a', userId: 'user-1', entityType: 'category', metadata: {}, createdAt: new Date() },
      ]);

      const expectedScore = 13;

      const result = await recommendationService.getRecommendations(
        'user-1',
        { latitude: 47.9203, longitude: 106.9203 },
        10,
      );

      const receivedScore = result[0].score;

      console.log(`[score] expected=${expectedScore}`);
      console.log(`[score] received=${receivedScore}`);

      expect(receivedScore).toBe(expectedScore);
    });
  });
});
