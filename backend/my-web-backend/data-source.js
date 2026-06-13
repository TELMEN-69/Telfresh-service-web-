"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const User_1 = require("./src/entities/User");
const Category_1 = require("./src/entities/Category");
const Service_1 = require("./src/entities/Service");
const Location_1 = require("./src/entities/Location");
const UserInterest_1 = require("./src/entities/UserInterest");
const Review_1 = require("./src/entities/Review");
const Favorite_1 = require("./src/entities/Favorite");
const Booking_1 = require("./src/entities/Booking");
const UserActivity_1 = require("./src/entities/UserActivity");
const RecommendationLog_1 = require("./src/entities/RecommendationLog");
const AdminRequest_1 = require("./src/entities/AdminRequest");
const Business_1 = require("./src/entities/Business");
const TeamMember_1 = require("./src/entities/TeamMember");
const WorkShift_1 = require("./src/entities/WorkShift");
const Promotion_1 = require("./src/entities/Promotion");
const CustomerFollowing_1 = require("./src/entities/CustomerFollowing");
const PromotionNotification_1 = require("./src/entities/PromotionNotification");
const ServiceApprovalNotification_1 = require("./src/entities/ServiceApprovalNotification");
const SystemSetting_1 = require("./src/entities/SystemSetting");
const Advertisement_1 = require("./src/entities/Advertisement");
const SupportRequest_1 = require("./src/entities/SupportRequest");
const Notification_1 = require("./src/entities/Notification");

// Load environment variables
require("dotenv").config();

exports.AppDataSource = new typeorm_1.DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_DATABASE || "telfresh",
  synchronize: true,
  logging: process.env.NODE_ENV === "development",
  entities: [
    User_1.User,
    Category_1.Category,
    Service_1.Service,
    Location_1.Location,
    Business_1.Business,
    UserInterest_1.UserInterest,
    Review_1.Review,
    Favorite_1.Favorite,
    Booking_1.Booking,
    UserActivity_1.UserActivity,
    RecommendationLog_1.RecommendationLog,
    AdminRequest_1.AdminRequest,
    TeamMember_1.TeamMember,
    WorkShift_1.WorkShift,
    Promotion_1.Promotion,
    CustomerFollowing_1.CustomerFollowing,
    PromotionNotification_1.PromotionNotification,
    ServiceApprovalNotification_1.ServiceApprovalNotification,
    SystemSetting_1.SystemSetting,
    Advertisement_1.Advertisement,
    SupportRequest_1.SupportRequest,
    Notification_1.Notification,
  ],
  migrations: ["src/database/migrations/*.ts"],
  subscribers: [],
});

// Keep named export compatibility
exports.Business = Business_1.Business;
//# sourceMappingURL=data-source.js.map
