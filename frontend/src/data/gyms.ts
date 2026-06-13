export interface Gym {
  id: string;
  name: string;
  thumbnail: string;
  gallery: string[];
  address: string;
  district: string;
  lat: number;
  lng: number;
  rating: number;
  reviewsCount: number;
  description: string;
  workingHours: string;
  amenities: string[];
  packages: {
    name: string;
    price: number;
    duration: string;
  }[];
}

export const gyms: Gym[] = [
  {
    id: '1',
    name: 'Altai Fitness Club',
    thumbnail: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Chinggis Avenue 15, Sukhbaatar District",
    district: "Sukhbaatar",
    lat: 47.9185,
    lng: 106.9176,
    rating: 4.8,
    reviewsCount: 124,
    description: "Gold's Gym Ulaanbaatar is Mongolia's premier fitness destination, offering state-of-the-art equipment, expert trainers, and a motivating environment for all fitness levels. Whether you're looking to build muscle, lose weight, or improve your overall health, our comprehensive facilities and personalized training programs will help you achieve your goals.",
    workingHours: "06:00 - 23:00",
    amenities: ["Shower", "Sauna", "Free Parking", "Personal Trainer", "Group Classes", "Nutrition Counseling"],
    packages: [
      { name: "1-Day Pass", price: 50000, duration: "1 day" },
      { name: "1-Week Pass", price: 75000, duration: "7 days" },
      { name: "1-Month Membership", price: 150000, duration: "30 days" },
      { name: "3-Month Membership", price: 400000, duration: "90 days" },
      { name: "Annual Membership", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '2',
    name: 'Peace Avenue Gym',
    thumbnail: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Peace Avenue 45, Bayanzurkh District",
    district: "Bayanzurkh",
    lat: 47.9203,
    lng: 106.9526,
    rating: 4.7,
    reviewsCount: 89,
    description: "Champ Fitness combines modern fitness technology with traditional Mongolian hospitality. Our facility features the latest cardio and strength equipment, spacious workout areas, and specialized programs for athletes and fitness enthusiasts alike. Join our community and experience the difference that professional coaching and premium amenities can make.",
    workingHours: "05:30 - 22:00",
    amenities: ["Locker Rooms", "Steam Room", "Valet Parking", "Certified Trainers", "Yoga Studio", "Recovery Zone"],
    packages: [
      { name: "Day Pass", price: 50000, duration: "1 day" },
      { name: "Weekly Pass", price: 60000, duration: "7 days" },
      { name: "Monthly Membership", price: 120000, duration: "30 days" },
      { name: "Quarterly Membership", price: 330000, duration: "90 days" },
      { name: "VIP Annual", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '3',
    name: 'Arena Fitness UB',
    thumbnail: "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Olympic Street 12, Khan-Uul District",
    district: "Khan-Uul",
    lat: 47.9047,
    lng: 106.8834,
    rating: 4.9,
    reviewsCount: 156,
    description: "UG Arena Fitness is Ulaanbaatar's elite training ground, designed for serious athletes and fitness professionals. Our Olympic-grade equipment, expert coaching staff, and comprehensive wellness programs set the standard for excellence in Mongolian fitness. Whether you're training for competition or maintaining peak performance, UG Arena provides the tools and support you need to succeed.",
    workingHours: "24/7",
    amenities: ["24/7 Access", "Olympic Equipment", "Physiotherapy", "Premium Lockers", "Cafe", "Spa Services"],
    packages: [
      { name: "Single Visit", price: 50000, duration: "1 day" },
      { name: "10-Day Pass", price: 150000, duration: "10 days" },
      { name: "Monthly Unlimited", price: 200000, duration: "30 days" },
      { name: "Elite Quarterly", price: 550000, duration: "90 days" },
      { name: "Platinum Annual", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '4',
    name: 'Titan Gym',
    thumbnail: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Seoul Street 8, Songino Khairkhan District",
    district: "Songino Khairkhan",
    lat: 47.9078,
    lng: 106.8234,
    rating: 4.6,
    reviewsCount: 78,
    description: "Titan Fitness Club offers affordable yet high-quality fitness services in the heart of Ulaanbaatar. Our modern facility includes everything you need for a complete workout experience, from cardio machines to free weights, plus group fitness classes and personal training options.",
    workingHours: "06:00 - 22:00",
    amenities: ["Cardio Equipment", "Free Weights", "Group Classes", "Personal Training", "Changing Rooms", "Protein Bar"],
    packages: [
      { name: "1-Day Pass", price: 50000, duration: "1 day" },
      { name: "Weekly Pass", price: 50000, duration: "7 days" },
      { name: "Monthly Membership", price: 100000, duration: "30 days" },
      { name: "6-Month Membership", price: 550000, duration: "180 days" },
      { name: "Annual Membership", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '5',
    name: 'Tuul River Fitness Club',
    thumbnail: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Tuul River Road 25, Baganuur District",
    district: "Baganuur",
    lat: 47.8431,
    lng: 106.7667,
    rating: 4.8,
    reviewsCount: 92,
    description: "Located along the scenic Tuul River, River Club Fitness offers a unique workout experience with panoramic views. Our riverside location provides a peaceful atmosphere for fitness enthusiasts seeking both physical and mental wellness.",
    workingHours: "05:00 - 21:00",
    amenities: ["Riverside Views", "Outdoor Classes", "Swimming Pool", "Spa", "Organic Cafe", "Meditation Garden"],
    packages: [
      { name: "Day Pass", price: 50000, duration: "1 day" },
      { name: "Weekend Pass", price: 50000, duration: "2 days" },
      { name: "Monthly Membership", price: 180000, duration: "30 days" },
      { name: "Premium Quarterly", price: 480000, duration: "90 days" },
      { name: "VIP Annual", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '6',
    name: 'Downtown Corporate Gym',
    thumbnail: "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Central Business District 3, Sukhbaatar District",
    district: "Sukhbaatar",
    lat: 47.9145,
    lng: 106.9098,
    rating: 4.7,
    reviewsCount: 134,
    description: "Corporate Fitness caters to busy professionals with flexible scheduling and premium amenities. Our downtown location makes it convenient for office workers to maintain their fitness routine, with everything from quick workouts to comprehensive training programs.",
    workingHours: "05:00 - 23:00",
    amenities: ["Express Workouts", "Business Lounge", "Shower Suites", "Personal Training", "Nutrition Services", "Massage Therapy"],
    packages: [
      { name: "Express Session", price: 50000, duration: "30 min" },
      { name: "Daily Pass", price: 50000, duration: "1 day" },
      { name: "Monthly Corporate", price: 130000, duration: "30 days" },
      { name: "Executive Quarterly", price: 350000, duration: "90 days" },
      { name: "Platinum Annual", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '7',
    name: 'Zaisan Fitness Club',
    thumbnail: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Zaisan Hill Road 7, Nalaikh District",
    district: "Nalaikh",
    lat: 47.8765,
    lng: 106.9876,
    rating: 4.9,
    reviewsCount: 167,
    description: "Perched on Zaisan Hill, Zaisan Fitness Center offers breathtaking views of Ulaanbaatar alongside world-class fitness facilities. Our hilltop location provides inspiration and motivation for every workout, with expert trainers and cutting-edge equipment.",
    workingHours: "06:00 - 22:00",
    amenities: ["Scenic Views", "Hilltop Location", "Premium Equipment", "Expert Trainers", "Recovery Center", "Healthy Cafe"],
    packages: [
      { name: "Scenic Day Pass", price: 50000, duration: "1 day" },
      { name: "Weekly Membership", price: 100000, duration: "7 days" },
      { name: "Monthly Premium", price: 220000, duration: "30 days" },
      { name: "Elite Quarterly", price: 600000, duration: "90 days" },
      { name: "VIP Annual", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '8',
    name: 'Airport Fitness Center',
    thumbnail: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "International Airport Road 12, Baganuur District",
    district: "Baganuur",
    lat: 47.8431,
    lng: 106.7667,
    rating: 4.6,
    reviewsCount: 103,
    description: "Prime Fitness Mongolia serves the growing community near the international airport with modern facilities and convenient access. Our location makes it easy for travelers and locals alike to maintain their fitness routine, with 24/7 access and comprehensive amenities.",
    workingHours: "24/7",
    amenities: ["24/7 Access", "Airport Proximity", "Modern Equipment", "Group Classes", "Locker Facilities", "Smoothie Bar"],
    packages: [
      { name: "24/7 Day Pass", price: 50000, duration: "1 day" },
      { name: "Weekly Unlimited", price: 80000, duration: "7 days" },
      { name: "Monthly Prime", price: 160000, duration: "30 days" },
      { name: "Premium Quarterly", price: 430000, duration: "90 days" },
      { name: "Elite Annual", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '9',
    name: 'Narantuul Fitness Club',
    thumbnail: "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Narantuul Market Area 5, Töv District",
    district: "Töv",
    lat: 47.9212,
    lng: 106.9186,
    rating: 4.8,
    reviewsCount: 145,
    description: "Elite Gym UB combines luxury fitness with Mongolian cultural elements, creating a unique workout experience. Our central location near Narantuul Market makes us easily accessible, while our premium amenities and expert staff ensure an elite fitness journey.",
    workingHours: "06:00 - 23:00",
    amenities: ["Luxury Amenities", "Cultural Design", "Central Location", "Elite Trainers", "Spa Services", "Premium Cafe"],
    packages: [
      { name: "Elite Day Pass", price: 50000, duration: "1 day" },
      { name: "Weekly Elite", price: 125000, duration: "7 days" },
      { name: "Monthly Luxury", price: 250000, duration: "30 days" },
      { name: "VIP Quarterly", price: 675000, duration: "90 days" },
      { name: "Platinum Annual", price: 1000000, duration: "365 days" }
    ]
  },
  {
    id: '10',
    name: 'Skyview Fitness Club',
    thumbnail: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop",
    gallery: [
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop",
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop"
    ],
    address: "Bogd Khan Mountain View 9, Khan-Uul District",
    district: "Khan-Uul",
    lat: 47.9047,
    lng: 106.8834,
    rating: 4.7,
    reviewsCount: 118,
    description: "Sky Fitness Club offers mountain-view workouts with premium facilities and expert guidance. Located with stunning views of Bogd Khan Mountain, our club provides an inspiring environment for fitness enthusiasts seeking both physical excellence and mental clarity.",
    workingHours: "05:30 - 21:30",
    amenities: ["Mountain Views", "Premium Facilities", "Expert Guidance", "Meditation Space", "Organic Nutrition", "Recovery Suites"],
    packages: [
      { name: "Mountain Day Pass", price: 50000, duration: "1 day" },
      { name: "Weekly Scenic", price: 90000, duration: "7 days" },
      { name: "Monthly Premium", price: 180000, duration: "30 days" },
      { name: "Elite Quarterly", price: 486000, duration: "90 days" },
      { name: "VIP Annual", price: 1000000, duration: "365 days" }
    ]
  }
];
