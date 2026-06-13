# Code Citations

## License: unknown
https://github.com/AlexAli29/map/blob/7d188ef974d54d8c8fd94a6d0dabd8fd88f5501a/map-api/src/entity/user.ts


# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable
```


## License: unknown
https://github.com/AlexAli29/map/blob/7d188ef974d54d8c8fd94a6d0dabd8fd88f5501a/map-api/src/entity/user.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable
```


## License: unknown
https://github.com/gisela-mariano/entrega-m6-sprint-1-cadastro-de-clientes/blob/666810b63f3e2ff9226363d0e988ac719586123c/backend/src/entities/user.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/sabih-od/ballot-access-solution-nestjs/blob/bb3100b334eb2f32e47caace2f96dc3a8cf28613/src/users/entities/users.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/abhinav-18max/girlathon-backend/blob/d3cff8cd4db52545eb43b9cf4093ba0ae3666371/src/user/entities/user.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/AlexAli29/map/blob/7d188ef974d54d8c8fd94a6d0dabd8fd88f5501a/map-api/src/entity/user.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable
```


## License: unknown
https://github.com/gisela-mariano/entrega-m6-sprint-1-cadastro-de-clientes/blob/666810b63f3e2ff9226363d0e988ac719586123c/backend/src/entities/user.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/sabih-od/ballot-access-solution-nestjs/blob/bb3100b334eb2f32e47caace2f96dc3a8cf28613/src/users/entities/users.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/abhinav-18max/girlathon-backend/blob/d3cff8cd4db52545eb43b9cf4093ba0ae3666371/src/user/entities/user.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/AlexAli29/map/blob/7d188ef974d54d8c8fd94a6d0dabd8fd88f5501a/map-api/src/entity/user.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() =>
```


## License: unknown
https://github.com/gisela-mariano/entrega-m6-sprint-1-cadastro-de-clientes/blob/666810b63f3e2ff9226363d0e988ac719586123c/backend/src/entities/user.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/sabih-od/ballot-access-solution-nestjs/blob/bb3100b334eb2f32e47caace2f96dc3a8cf28613/src/users/entities/users.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/abhinav-18max/girlathon-backend/blob/d3cff8cd4db52545eb43b9cf4093ba0ae3666371/src/user/entities/user.entity.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer
```


## License: unknown
https://github.com/leog10/crombie-library-ts/blob/94d743df34f7620a53710c9cc801b411a7e98aa9/src/controllers/auth.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Business.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Service } from './Service';
import { Booking } from './Booking';

@Entity('businesses')
export class Business {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string; // 'gym', 'salon', 'spa', etc.

  @Column({ type: 'varchar', length: 255 })
  address: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 100 })
  country: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  longitude: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => User, user => user.businesses)
  owner: User;

  @Column({ type: 'uuid' })
  ownerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Service, service => service.business, { cascade: true })
  services: Service[];

  @OneToMany(() => Booking, booking => booking.business)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Service.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'int' }) // in minutes
  duration: number;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => Business, business => business.services, { onDelete: 'CASCADE' })
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @OneToMany(() => Booking, booking => booking.service)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Booking.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Business } from './Business';
import { Service } from './Service';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'timestamp' })
  bookingDate: Date;

  @Column({ type: 'time' })
  bookingTime: string;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'varchar', length: 50, default: 'unpaid' })
  paymentStatus: 'unpaid' | 'paid' | 'refunded';

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripePaymentId: string;

  @ManyToOne(() => User, user => user.bookings)
  customer: User;

  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => Business, business => business.bookings)
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @ManyToOne(() => Service)
  service: Service;

  @Column({ type: 'uuid' })
  serviceId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;
}
```

---

## 🔐 **PHASE 2: AUTHENTICATION ENDPOINTS**

**File**: `backend/my-web-backend/src/controllers/authController.ts`
```typescript
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';

const userRepository = AppDataSource.getRepository(User);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRE = '7d';

export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = userRepository.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || null,
      role: 'customer',
    });

    await userRepository.save(user);

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error)
```


## License: unknown
https://github.com/leog10/crombie-library-ts/blob/94d743df34f7620a53710c9cc801b411a7e98aa9/src/controllers/auth.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Business.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Service } from './Service';
import { Booking } from './Booking';

@Entity('businesses')
export class Business {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string; // 'gym', 'salon', 'spa', etc.

  @Column({ type: 'varchar', length: 255 })
  address: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 100 })
  country: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  longitude: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => User, user => user.businesses)
  owner: User;

  @Column({ type: 'uuid' })
  ownerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Service, service => service.business, { cascade: true })
  services: Service[];

  @OneToMany(() => Booking, booking => booking.business)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Service.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'int' }) // in minutes
  duration: number;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => Business, business => business.services, { onDelete: 'CASCADE' })
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @OneToMany(() => Booking, booking => booking.service)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Booking.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Business } from './Business';
import { Service } from './Service';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'timestamp' })
  bookingDate: Date;

  @Column({ type: 'time' })
  bookingTime: string;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'varchar', length: 50, default: 'unpaid' })
  paymentStatus: 'unpaid' | 'paid' | 'refunded';

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripePaymentId: string;

  @ManyToOne(() => User, user => user.bookings)
  customer: User;

  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => Business, business => business.bookings)
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @ManyToOne(() => Service)
  service: Service;

  @Column({ type: 'uuid' })
  serviceId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;
}
```

---

## 🔐 **PHASE 2: AUTHENTICATION ENDPOINTS**

**File**: `backend/my-web-backend/src/controllers/authController.ts`
```typescript
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';

const userRepository = AppDataSource.getRepository(User);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRE = '7d';

export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = userRepository.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || null,
      role: 'customer',
    });

    await userRepository.save(user);

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error)
```


## License: MIT
https://github.com/bhavesh-chaudhari/complainger/blob/38bf0a9b0e45498dd0816bf0d493170f16b51b38/server/src/middlewares/auth.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Business.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Service } from './Service';
import { Booking } from './Booking';

@Entity('businesses')
export class Business {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string; // 'gym', 'salon', 'spa', etc.

  @Column({ type: 'varchar', length: 255 })
  address: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 100 })
  country: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  longitude: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => User, user => user.businesses)
  owner: User;

  @Column({ type: 'uuid' })
  ownerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Service, service => service.business, { cascade: true })
  services: Service[];

  @OneToMany(() => Booking, booking => booking.business)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Service.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'int' }) // in minutes
  duration: number;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => Business, business => business.services, { onDelete: 'CASCADE' })
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @OneToMany(() => Booking, booking => booking.service)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Booking.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Business } from './Business';
import { Service } from './Service';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'timestamp' })
  bookingDate: Date;

  @Column({ type: 'time' })
  bookingTime: string;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'varchar', length: 50, default: 'unpaid' })
  paymentStatus: 'unpaid' | 'paid' | 'refunded';

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripePaymentId: string;

  @ManyToOne(() => User, user => user.bookings)
  customer: User;

  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => Business, business => business.bookings)
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @ManyToOne(() => Service)
  service: Service;

  @Column({ type: 'uuid' })
  serviceId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;
}
```

---

## 🔐 **PHASE 2: AUTHENTICATION ENDPOINTS**

**File**: `backend/my-web-backend/src/controllers/authController.ts`
```typescript
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';

const userRepository = AppDataSource.getRepository(User);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRE = '7d';

export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = userRepository.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || null,
      role: 'customer',
    });

    await userRepository.save(user);

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const user = await userRepository.findOne({ where: { id: userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
```

---

## 🛡️ **AUTH MIDDLEWARE**

**File**: `backend/my-web-backend/src/middleware/authMiddleware.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.userId = decoded.userId;
    req.userEmail = decoded.email;

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const businessOwnerMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    
```


## License: MIT
https://github.com/bhavesh-chaudhari/complainger/blob/38bf0a9b0e45498dd0816bf0d493170f16b51b38/server/src/middlewares/auth.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Business.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Service } from './Service';
import { Booking } from './Booking';

@Entity('businesses')
export class Business {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string; // 'gym', 'salon', 'spa', etc.

  @Column({ type: 'varchar', length: 255 })
  address: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 100 })
  country: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  longitude: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => User, user => user.businesses)
  owner: User;

  @Column({ type: 'uuid' })
  ownerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Service, service => service.business, { cascade: true })
  services: Service[];

  @OneToMany(() => Booking, booking => booking.business)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Service.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'int' }) // in minutes
  duration: number;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => Business, business => business.services, { onDelete: 'CASCADE' })
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @OneToMany(() => Booking, booking => booking.service)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Booking.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Business } from './Business';
import { Service } from './Service';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'timestamp' })
  bookingDate: Date;

  @Column({ type: 'time' })
  bookingTime: string;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'varchar', length: 50, default: 'unpaid' })
  paymentStatus: 'unpaid' | 'paid' | 'refunded';

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripePaymentId: string;

  @ManyToOne(() => User, user => user.bookings)
  customer: User;

  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => Business, business => business.bookings)
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @ManyToOne(() => Service)
  service: Service;

  @Column({ type: 'uuid' })
  serviceId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;
}
```

---

## 🔐 **PHASE 2: AUTHENTICATION ENDPOINTS**

**File**: `backend/my-web-backend/src/controllers/authController.ts`
```typescript
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';

const userRepository = AppDataSource.getRepository(User);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRE = '7d';

export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = userRepository.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || null,
      role: 'customer',
    });

    await userRepository.save(user);

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const user = await userRepository.findOne({ where: { id: userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
```

---

## 🛡️ **AUTH MIDDLEWARE**

**File**: `backend/my-web-backend/src/middleware/authMiddleware.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.userId = decoded.userId;
    req.userEmail = decoded.email;

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const businessOwnerMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    
```


## License: MIT
https://github.com/bhavesh-chaudhari/complainger/blob/38bf0a9b0e45498dd0816bf0d493170f16b51b38/server/src/middlewares/auth.ts

```
---

# 🚀 PRODUCTION SaaS UPGRADE PLAN

## **COMPLETE IMPLEMENTATION ROADMAP**

Based on your current architecture, here's the exact step-by-step plan to upgrade from demo → production:

---

## 📋 **PHASE 1: BACKEND ENTITIES & DATABASE SCHEMA**

### Step 1.1: Create Database Entities

**File**: `backend/my-web-backend/src/entities/User.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone: string;

  @Column({ type: 'text', nullable: true })
  avatar: string;

  @Column({ type: 'varchar', length: 50, default: 'customer' })
  role: 'customer' | 'business_owner' | 'admin';

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Business, business => business.owner)
  businesses: Business[];

  @OneToMany(() => Booking, booking => booking.customer)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Business.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Service } from './Service';
import { Booking } from './Booking';

@Entity('businesses')
export class Business {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string; // 'gym', 'salon', 'spa', etc.

  @Column({ type: 'varchar', length: 255 })
  address: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 100 })
  country: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  longitude: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => User, user => user.businesses)
  owner: User;

  @Column({ type: 'uuid' })
  ownerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;

  @OneToMany(() => Service, service => service.business, { cascade: true })
  services: Service[];

  @OneToMany(() => Booking, booking => booking.business)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Service.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Business } from './Business';
import { Booking } from './Booking';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'int' }) // in minutes
  duration: number;

  @Column({ type: 'text', nullable: true })
  image: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => Business, business => business.services, { onDelete: 'CASCADE' })
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @OneToMany(() => Booking, booking => booking.service)
  bookings: Booking[];
}
```

**File**: `backend/my-web-backend/src/entities/Booking.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from './User';
import { Business } from './Business';
import { Service } from './Service';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'timestamp' })
  bookingDate: Date;

  @Column({ type: 'time' })
  bookingTime: string;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'varchar', length: 50, default: 'unpaid' })
  paymentStatus: 'unpaid' | 'paid' | 'refunded';

  @Column({ type: 'varchar', length: 255, nullable: true })
  stripePaymentId: string;

  @ManyToOne(() => User, user => user.bookings)
  customer: User;

  @Column({ type: 'uuid' })
  customerId: string;

  @ManyToOne(() => Business, business => business.bookings)
  business: Business;

  @Column({ type: 'uuid' })
  businessId: string;

  @ManyToOne(() => Service)
  service: Service;

  @Column({ type: 'uuid' })
  serviceId: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date;
}
```

---

## 🔐 **PHASE 2: AUTHENTICATION ENDPOINTS**

**File**: `backend/my-web-backend/src/controllers/authController.ts`
```typescript
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';

const userRepository = AppDataSource.getRepository(User);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRE = '7d';

export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await userRepository.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = userRepository.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || null,
      role: 'customer',
    });

    await userRepository.save(user);

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = await userRepository.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRE,
    });

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    const user = await userRepository.findOne({ where: { id: userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
```

---

## 🛡️ **AUTH MIDDLEWARE**

**File**: `backend/my-web-backend/src/middleware/authMiddleware.ts`
```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.userId = decoded.userId;
    req.userEmail = decoded.email;

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const businessOwnerMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    
```

