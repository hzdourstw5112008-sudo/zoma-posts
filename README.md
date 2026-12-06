# ZOMA Posts — Route Posts API Client

تطبيق React مربوط بالكامل مع **Route Posts API** (`https://route-posts.routemisr.com`).

## تشغيل المشروع
1. افتح مجلد `zoma-posts` في Terminal.
2. نفّذ:
   ```bash
   npm install
   npm run dev
   ```
3. افتح الرابط الذي يظهر في Terminal.

## المزايا المنفذة
- **Sign up / Login**: تسجيل حساب جديد (`POST /users/signup`) وتسجيل الدخول (`POST /users/signin`) مع حفظ الـ JWT Token.
- **Home Feed**: عرض كل المنشورات (`GET /posts`) مع البحث والـ Pagination وإنشاء منشور نصي أو مع صورة (`POST /posts`).
- **Post Actions**: تعديل المنشور (`PUT /posts/:postId`)، حذف المنشور (`DELETE /posts/:postId`)، الإعجاب (`PUT /posts/:postId/like`)، والحفظ في المفضلة (`PUT /posts/:postId/bookmark`).
- **Post Details & Comments**: عرض تفاصيل المنشور (`GET /posts/:postId`) وكل التعليقات (`GET /posts/:postId/comments`) مع إضافة تعليق (`POST`)، تعديل تعليق (`PUT`)، حذف تعليق (`DELETE`)، والإعجاب بالتعليق (`PUT`).
- **Profile**: عرض بيانات البروفايل (`GET /users/profile-data` / `GET /users/:userId/profile`)، منشورات المستخدم (`GET /users/:userId/posts`)، المحفوظات (`GET /users/bookmarks`)، وتغيير الصورة الشخصية (`PUT /users/upload-photo`).
- **Settings**: تغيير كلمة المرور (`PATCH /users/change-password`) وتحديث التوكن تلقائياً.
