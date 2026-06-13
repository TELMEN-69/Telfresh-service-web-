# 5. Туршилт, үр дүн (Testing & Results)

## 5.1 Туршилт, үр дүн

### 5.1.1 Системийн ажиллагааны тест
Системийн үндсэн логик зөв ажиллаж буйг баталгаажуулах зорилгоор backend талд **unit test** ашиглан туршсан. Туршилтын гол бүрэлдэхүүн хэсгүүд:

- Хэрэглэгчийн мэдээлэл олдох/олдолгүй байх нөхцөл
- Recommendation механизмаар сервисийн жагсаалт буцаах логик
- Recommendation score-ийн хүчин зүйлс зөв нэмэгдэх эсэх
- `limit` параметр болон score-аар эрэмбэлэлт зөв эсэх
- Байршил хоорондын зай тооцоолол (`calculateDistance`) зөв ажиллах эсэх

### 5.1.1.1 API тест
Recommendation механизмтай холбоотой API түвшний логикийг `RecommendationService`-ийн **unit тест**-ээр баталгаажуулсан.

- `getRecommendations(userId, userLocation?, limit)` дуудалтын үед:
  - `User not found` алдаа зөв шидэгдэхийг шалгасан (1.1)
  - Cold-start нөхцөлд cold-start зөвлэлтийг ашиглахийг шалгасан (1.2)
  - Interest match, location proximity, rating bonus, trending bonus, recent activity-ийн нөлөөг тус бүрээр нь шалгасан (1.3–1.7)
  - Хэрэглэгч өмнө нь тухайн service дээр review бичсэн бол зөв хасагдахыг шалгасан (1.8)
  - Score-аар эрэмбэлэлт ба `limit` дагах байдлыг шалгасан (1.9–1.10)

> Нотолгоо оруулах газар: Jest тест ажиллуулсан команд + гаралтын зураг/лог.

### 5.1.2 Recommendation механизм туршилт
Recommendation механизм нь үйлчилгээ бүрийн **score**-ийг 5 хүчин зүйлээр тооцоолдог.

**Score =**
- Interest match × 5
- Location proximity × 3
- Service rating bonus × 2
- Trending popularity × 2
- Recent user activity × 1

Макс нийлбэр: **13**

#### Тестийн гол кейсүүд (score бүрэлдэхүүн)
- **1.3 Interest match:** хэрэглэгчийн interest таарах үед score нэмэгдэнэ → жишээ assert: `score = 5`
- **1.4 Location proximity:** 10км орчимд ойр байвал proximity оноо нэмэгдэнэ → жишээ assert: `score = 3`
- **1.5 Rating bonus:** `avgRating >= 4.5` бол rating бонус нэмэгдэнэ → жишээ assert: `score = 2`
- **1.6 Trending bonus:** trending id дотор орвол trending бонус нэмэгдэнэ → жишээ assert: `score = 2`
- **1.7 Recent activity:** `view_service/book/favorite/click_category` тохиолдолд activity оноо нэмэгдэнэ → жишээ assert: `score = 1`
- **1.8 Review хийсэн service хасах:** хэрэглэгч өмнө нь review бичсэн бол recommendations хоосон буцна → `[]`
- **1.9 Score-оор эрэмбэлэх:** score өндөртэй нь түрүүлж орно → `[5, 2]`
- **1.10 Limit хүндэтгэх:** `limit=1` үед нэгээс олон мөр ирэхгүй → `length = 1`

#### Full scoring formula баталгаажуулалт
- **4.1:** 5 хүчин зүйл бүгд “таарч” байвал нийт score нь **13** байх ёстой гэж assert хийсэн.

> Нотолгоо оруулах газар: `RecommendationService.test.ts`-ийн тестийн хэсгээс screenshot (эсвэл Jest report).

### 5.1.3 Гүйцэтгэлийн ажилбар (алгоритмын тооцооллын зөв байдал)
Recommendation-ийн location хэсэгт `calculateDistance()` тооцоолол ашиглагддаг бөгөөд энэ нь алгоритмын proximity score-д нөлөөлнө.

`calculateDistance()`-ийн unit test кейсүүд:
- **2.1:** Ижил координат → зай ~ 0
- **2.2:** УБ орчим ойролцоо хоёр цэг → зай 4.5–6 км орчим
- **2.3:** Алсын зай > 10 км байх тохиолдол

### 5.1.4 Backend unit test
Backend талын unit test нь Jest ашиглан хийгдсэн.

- Test file: `backend/my-web-backend/src/tests/RecommendationService.test.ts`
- TypeORM repository болон data-source-ийг `jest.mock`-оор mock хийж,
  `RecommendationService`-ийн scoring болон filtering логикийг цэвэр нэгжийн түвшинд баталгаажуулсан.

### 5.1.5 Integration test
Одоогийн байдлаар Recommendation логик нь **автомат unit тестээр** бүрэн баталгаажсан. Хэрвээ дипломын шаардлагад заавал integration test дурдах шаардлагатай бол дараах байдлаар **гараар integration** шалгалтыг хийж тайланд оруулж болно.

- `GET /api/recommendations` (JWT-тэй хэрэглэгч) →
  - Status code: 200
  - response: recommendations массив ирэх
  - element бүрд: `id`, `score` (эсвэл `recommendationScore`), `scoreBreakdown`, `recommendationReason` талбарууд (байгаа эсэхийг шалгах)
- `limit` параметрийн өөр утга өгч:
  - хариу дахь элементүүдийн тоо таарч байгаа эсэхийг шалгах

> Нотолгоо оруулах газар: curl/Postman response screenshot + HTTP status.

---

## 5.2 Системийн хэрэглэгчийн интерфэйсийн туршилт (дэлгэцүүд)
Энэ дэд хэсгийг танай тайлангийн зураг дээрхтэй яг адил харагдуулахын тулд доорх форматаар **мануал шалгалтын үр дүн + дэлгэцийн зураг** оруулахыг зөвлөе.

### 5.2.1 Onboarding дэлгэцүүд
- Хүлээгдсэн: зөв дэлгэцүүд харагдах, next/back урсгал зөв ажиллах
- Нотолгоо: Screenshot №…

### 5.2.2 Бүртгэх, нэвтрэх болон нууц үг сэргээх
- Хүлээгдсэн: буруу талбар дээр алдааны мэдэгдэл, амжилттай үед нэвтрэлт зөв хийгдэх
- Нотолгоо: Screenshot №…

### 5.2.3 Нүүр хуудас (Recommendations хэсэг)
- Хүлээгдсэн: recommendation картууд зөв дүрслэгдэх, буруу/хоосон үед placeholder харагдах
- Нотолгоо: Screenshot №…

### 5.2.4 Үйлчилгээний дэлгэрэнгүй (Detail) ба review/book хийх
- Хүлээгдсэн: service мэдээлэл, rating input, booking submit зөв ажиллах
- Нотолгоо: Screenshot №…

### 5.2.5 Хайртай үйлчилгээ (Favorites)
- Хүлээгдсэн: favorite add/remove зөв хадгалагдах
- Нотолгоо: Screenshot №…

> Нотолгооны зураг/логийг өөрийнхөө тайлангийн нэмж оруулах шаардлагатай.

---

## 5.3 Туршилтын ерөнхий үр дүн
- Recommendation механизмын score-ийн бүх хүчин зүйлс (interest, proximity, rating, trending, recent activity) нь unit тестээр баталгаажсан.
- Score-аар эрэмбэлэлт, `limit` параметр, cold-start логик, review хийсэн service-ийг хасах зэрэг edge кейсүүд зөв ажиллаж байгааг шалгасан.
- Location proximity-д ашиглагдах зай тооцооллын зөв байдал нь `calculateDistance()` unit тестүүдээр батлагдсан.
