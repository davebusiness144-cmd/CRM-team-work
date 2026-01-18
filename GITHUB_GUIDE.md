# 🚀 دليل رفع المشروع على GitHub
# GitHub Deployment Guide

## الخطوات التلقائية | Automated Steps

هذا الملف يحتوي على الأوامر اللازمة لرفع المشروع على GitHub

---

## الخطوة 1: تهيئة Git
## Step 1: Initialize Git

```bash
# تهيئة مستودع Git محلي
git init

# إضافة جميع الملفات
git add .

# أول Commit
git commit -m "🎉 Initial commit: Arab Creators Platform with Supabase integration"
```

---

## الخطوة 2: إنشاء Repository على GitHub
## Step 2: Create GitHub Repository

1. اذهب إلى: https://github.com/new
2. املأ التفاصيل:
   - **Repository name:** arab-creators-platform
   - **Description:** منصة المبدعين العرب - Educational Management Platform with Supabase Backend
   - **Visibility:** Public أو Private (اختر ما تريد)
   - **لا تضف** README, .gitignore, أو license (موجودين بالفعل)
3. اضغط "Create repository"

---

## الخطوة 3: ربط المشروع بـ GitHub
## Step 3: Connect to GitHub

```bash
# استبدل USERNAME باسم المستخدم الخاص بك على GitHub
# Replace USERNAME with your GitHub username

git remote add origin https://github.com/USERNAME/arab-creators-platform.git

# تعيين الفرع الرئيسي
git branch -M main

# رفع الكود
git push -u origin main
```

---

## الخطوة 4: التحديثات المستقبلية
## Step 4: Future Updates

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

## أوامر Git مفيدة | Useful Git Commands

```bash
# عرض حالة الملفات
git status

# عرض سجل التعديلات
git log --oneline

# إنشاء فرع جديد
git checkout -b feature-name

# الدمج مع الفرع الرئيسي
git checkout main
git merge feature-name

# سحب آخر التحديثات
git pull

# عرض الفروع
git branch

# حذف فرع
git branch -d feature-name
```

---

## نشر المشروع على GitHub Pages
## Deploy to GitHub Pages

إذا أردت نشر المشروع كموقع مباشر:

1. اذهب إلى Settings في Repository
2. اختر Pages من القائمة الجانبية
3. تحت Source، اختر:
   - Branch: main
   - Folder: / (root)
4. اضغط Save
5. انتظر 2-3 دقائق
6. سيكون الموقع متاح على:
   `https://USERNAME.github.io/arab-creators-platform/`

**ملاحظة:** تأكد من تحديث مفاتيح Supabase في `supabase-client.js` قبل النشر!

---

## نشر على Vercel (بديل)
## Deploy to Vercel (Alternative)

1. اذهب إلى: https://vercel.com
2. سجل دخول بحساب GitHub
3. اضغط "New Project"
4. اختر Repository: arab-creators-platform
5. اضغط "Deploy"
6. انتظر 1-2 دقيقة
7. سيكون الموقع متاح على:
   `https://arab-creators-platform.vercel.app`

---

## Environment Variables (للنشر)
## Environment Variables (For Deployment)

عند النشر، أضف متغيرات البيئة:

- `SUPABASE_URL`: رابط مشروع Supabase
- `SUPABASE_ANON_KEY`: المفتاح العام

**في GitHub Pages:**
- لا يدعم Environment Variables
- استخدم ملف `config.js` (لا ترفعه على Git!)

**في Vercel:**
- Settings → Environment Variables
- أضف المتغيرات هناك

---

## الأمان | Security

⚠️ **مهم جداً:**

1. **لا ترفع** ملف `config.js` إذا كان يحتوي على مفاتيح حقيقية
2. **استخدم** `.gitignore` لاستثناء الملفات الحساسة
3. **لا تشارك** `service_role` key من Supabase
4. **استخدم فقط** `anon` key في Frontend

---

## استكشاف الأخطاء | Troubleshooting

### ❌ خطأ: "remote origin already exists"
```bash
git remote remove origin
git remote add origin https://github.com/USERNAME/arab-creators-platform.git
```

### ❌ خطأ: "failed to push"
```bash
git pull origin main --rebase
git push origin main
```

### ❌ خطأ: "Permission denied"
- تأكد من تسجيل الدخول إلى Git:
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

---

## 🎉 تهانينا!

الآن مشروعك محفوظ على GitHub ويمكنك:
- ✅ مشاركة الكود مع الآخرين
- ✅ التعاون في التطوير
- ✅ حفظ نسخ احتياطية تلقائية
- ✅ نشر الموقع مباشرة

---

**تم الإعداد بواسطة مهندس الذكاء الاصطناعي ❤️**
