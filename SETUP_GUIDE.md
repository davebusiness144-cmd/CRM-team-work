# 🚀 دليل الإعداد - Setup Guide

## المبدعين العرب - Arab Creators Platform

---

## 📋 المتطلبات | Requirements

1. **حساب Supabase مجاني** | Free Supabase Account
2. **Git** (لرفع المشروع على GitHub)
3. **متصفح حديث** | Modern Browser

---

## 🔧 خطوات الإعداد | Setup Steps

### 1️⃣ إنشاء مشروع Supabase

1. اذهب إلى [https://supabase.com](https://supabase.com)
2. سجل حساب جديد أو سجل دخول
3. اضغط على **"New Project"**
4. املأ التفاصيل:
   - **Name:** Arab Creators Platform
   - **Database Password:** اختر كلمة مرور قوية (احفظها!)
   - **Region:** اختر أقرب منطقة لك
5. اضغط **"Create new project"**
6. انتظر 2-3 دقائق حتى يتم إنشاء المشروع

### 2️⃣ إعداد قاعدة البيانات

1. في لوحة تحكم Supabase، اذهب إلى **SQL Editor**
2. افتح ملف `supabase-setup.sql` من المشروع
3. انسخ **كل** محتوى الملف
4. الصقه في SQL Editor
5. اضغط **"Run"** أو **Ctrl+Enter**
6. انتظر حتى تظهر رسالة "Success" ✅

### 3️⃣ الحصول على مفاتيح API

1. في لوحة تحكم Supabase، اذهب إلى **Settings** → **API**
2. ستجد:
   - **Project URL:** مثل `https://xxxxx.supabase.co`
   - **anon public key:** مفتاح طويل يبدأ بـ `eyJ...`
3. **احفظ هذه المفاتيح!** ستحتاجها في الخطوة التالية

### 4️⃣ ربط المشروع بـ Supabase

1. افتح ملف `supabase-client.js`
2. ابحث عن السطور التالية في بداية الملف:

```javascript
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
```

3. استبدلها بمفاتيحك:

```javascript
const SUPABASE_URL = 'https://xxxxx.supabase.co'; // ضع رابط مشروعك
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'; // ضع المفتاح
```

4. احفظ الملف

### 5️⃣ تحديث ملف HTML

افتح `index.html` وأضف مكتبة Supabase قبل سطر `<script src="app.js"></script>`:

```html
<!-- Supabase Client Library -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="supabase-client.js"></script>
<script src="app.js"></script>
```

---

## 🔐 إنشاء مستخدمين تجريبيين

### طريقة 1: من لوحة تحكم Supabase

1. اذهب إلى **Authentication** → **Users**
2. اضغط **"Add user"**
3. املأ البيانات:
   - **Email:** admin@arabcreators.com
   - **Password:** admin123
   - **Auto Confirm User:** ✅ نعم
4. كرر العملية للمعلم والطالب

### طريقة 2: من SQL Editor

```sql
-- إنشاء مستخدم Admin
INSERT INTO auth.users (
    email, 
    encrypted_password, 
    email_confirmed_at,
    raw_user_meta_data
) VALUES (
    'admin@arabcreators.com',
    crypt('admin123', gen_salt('bf')),
    NOW(),
    '{"name": "المدير", "role": "admin"}'::jsonb
);

-- إنشاء مستخدم Teacher
INSERT INTO auth.users (
    email, 
    encrypted_password, 
    email_confirmed_at,
    raw_user_meta_data
) VALUES (
    'teacher@arabcreators.com',
    crypt('teacher123', gen_salt('bf')),
    NOW(),
    '{"name": "المعلم", "role": "teacher"}'::jsonb
);

-- إنشاء مستخدم Student
INSERT INTO auth.users (
    email, 
    encrypted_password, 
    email_confirmed_at,
    raw_user_meta_data
) VALUES (
    'student@arabcreators.com',
    crypt('student123', gen_salt('bf')),
    NOW(),
    '{"name": "الطالب", "role": "student"}'::jsonb
);
```

---

## 🌐 رفع المشروع على GitHub

### الخطوة 1: تهيئة Git

افتح Terminal/PowerShell في مجلد المشروع:

```bash
# تهيئة Git
git init

# إضافة جميع الملفات
git add .

# أول Commit
git commit -m "Initial commit: Arab Creators Platform with Supabase"
```

### الخطوة 2: إنشاء Repository على GitHub

1. اذهب إلى [https://github.com](https://github.com)
2. سجل دخول أو أنشئ حساب
3. اضغط **"New repository"**
4. املأ التفاصيل:
   - **Repository name:** arab-creators-platform
   - **Description:** منصة المبدعين العرب - Educational Management Platform
   - **Public** أو **Private** (اختر ما تريد)
   - **لا تضف** README أو .gitignore (موجودين بالفعل)
5. اضغط **"Create repository"**

### الخطوة 3: رفع الكود

```bash
# ربط المشروع بـ GitHub (استبدل USERNAME باسم المستخدم)
git remote add origin https://github.com/USERNAME/arab-creators-platform.git

# رفع الكود
git branch -M main
git push -u origin main
```

---

## 🎯 اختبار المشروع

1. افتح `index.html` في المتصفح
2. جرب تسجيل الدخول بحساب Admin:
   - Email: `admin@arabcreators.com`
   - Password: `admin123`
3. تأكد من:
   - ✅ تسجيل الدخول يعمل
   - ✅ البيانات تُحفظ في Supabase
   - ✅ الإشعارات تعمل
   - ✅ نظام الأصدقاء يعمل

---

## 🔄 التحديثات المستقبلية

عند إجراء تعديلات على الكود:

```bash
# إضافة التعديلات
git add .

# Commit مع وصف التعديل
git commit -m "وصف التعديل"

# رفع التحديثات
git push
```

---

## 🆘 حل المشاكل الشائعة

### ❌ مشكلة: "Invalid API key"

**الحل:**
- تأكد من نسخ المفاتيح بشكل صحيح من Supabase
- تأكد من عدم وجود مسافات إضافية
- تأكد من استخدام `anon` key وليس `service_role` key

### ❌ مشكلة: "Row Level Security policy violation"

**الحل:**
- تأكد من تشغيل ملف `supabase-setup.sql` بالكامل
- تحقق من أن RLS Policies تم إنشاؤها بنجاح

### ❌ مشكلة: "CORS error"

**الحل:**
- في Supabase، اذهب إلى **Settings** → **API**
- تحت **CORS Settings**، أضف `*` أو رابط موقعك

### ❌ مشكلة: لا يمكن تسجيل الدخول

**الحل:**
- تأكد من تفعيل Email confirmation في Supabase
- أو استخدم SQL لإنشاء المستخدمين مباشرة

---

## 📚 موارد إضافية

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/introduction)
- [GitHub Guides](https://guides.github.com)

---

## 🎉 تهانينا!

الآن لديك منصة تعليمية كاملة مع:
- ✅ Backend مجاني على Supabase
- ✅ قاعدة بيانات PostgreSQL
- ✅ نظام مصادقة آمن
- ✅ نظام أصدقاء
- ✅ إشعارات فورية
- ✅ كود محفوظ على GitHub

**استمتع بالتطوير! 🚀**

---

**تم الإعداد بواسطة مهندس الذكاء الاصطناعي ❤️**
