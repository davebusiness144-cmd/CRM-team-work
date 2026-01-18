// =====================================================
// Supabase Configuration Template
// نموذج إعدادات Supabase
// =====================================================

// IMPORTANT | مهم:
// This is a TEMPLATE file. Copy this to create your own config.
// هذا ملف نموذجي. انسخه لإنشاء إعداداتك الخاصة.

// DO NOT commit the actual config file with real keys to Git!
// لا ترفع ملف الإعدادات الحقيقي مع المفاتيح إلى Git!

// =====================================================
// How to use | كيفية الاستخدام:
// =====================================================
// 1. Copy this file and rename it to: supabase-config.js
//    انسخ هذا الملف وأعد تسميته إلى: supabase-config.js
//
// 2. Replace the placeholder values with your actual Supabase credentials
//    استبدل القيم النموذجية ببيانات Supabase الحقيقية
//
// 3. Make sure supabase-config.js is in .gitignore
//    تأكد من أن supabase-config.js موجود في .gitignore
//
// 4. Update supabase-client.js to import from this config
//    حدّث supabase-client.js لاستيراد الإعدادات من هذا الملف

const SupabaseConfig = {
    // Your Supabase Project URL
    // رابط مشروع Supabase الخاص بك
    // Example: https://abcdefghijklmnop.supabase.co
    url: 'YOUR_SUPABASE_PROJECT_URL',

    // Your Supabase Anonymous (Public) Key
    // المفتاح العام لـ Supabase
    // Example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    anonKey: 'YOUR_SUPABASE_ANON_PUBLIC_KEY',

    // Optional: Additional Supabase options
    // اختياري: خيارات إضافية لـ Supabase
    options: {
        auth: {
            // Auto refresh token before expiry
            // تحديث تلقائي للرمز قبل انتهاء صلاحيته
            autoRefreshToken: true,

            // Persist session in localStorage
            // حفظ الجلسة في localStorage
            persistSession: true,

            // Detect session from URL (for OAuth)
            // كشف الجلسة من الرابط (لـ OAuth)
            detectSessionInUrl: true
        },

        // Real-time options
        // خيارات التحديثات الفورية
        realtime: {
            // Reconnect automatically
            // إعادة الاتصال تلقائياً
            reconnect: true
        }
    }
};

// Export for use in other files
// تصدير للاستخدام في ملفات أخرى
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SupabaseConfig;
}

// =====================================================
// Where to find your Supabase credentials:
// أين تجد بيانات Supabase:
// =====================================================
// 1. Go to: https://app.supabase.com
//    اذهب إلى: https://app.supabase.com
//
// 2. Select your project
//    اختر مشروعك
//
// 3. Click on "Settings" (⚙️) in the sidebar
//    اضغط على "Settings" في القائمة الجانبية
//
// 4. Click on "API" in the Settings menu
//    اضغط على "API" في قائمة الإعدادات
//
// 5. You will find:
//    ستجد:
//    - Project URL (under "Project URL")
//      رابط المشروع
//    - anon public key (under "Project API keys" → "anon public")
//      المفتاح العام
//
// 6. Copy and paste them above
//    انسخها والصقها أعلاه

// =====================================================
// Security Notes | ملاحظات الأمان:
// =====================================================
// ✅ DO use the "anon public" key in frontend
//    استخدم المفتاح "anon public" في الواجهة الأمامية
//
// ❌ DO NOT use the "service_role" key in frontend
//    لا تستخدم مفتاح "service_role" في الواجهة الأمامية
//
// ✅ DO add this config file to .gitignore
//    أضف ملف الإعدادات هذا إلى .gitignore
//
// ✅ DO use environment variables in production
//    استخدم متغيرات البيئة في الإنتاج
//
// ❌ DO NOT commit real keys to public repositories
//    لا ترفع المفاتيح الحقيقية إلى مستودعات عامة

// =====================================================
// Testing | الاختبار:
// =====================================================
// To test if your config is correct:
// لاختبار صحة الإعدادات:

/*
async function testSupabaseConnection() {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('count')
            .limit(1);
        
        if (error) {
            console.error('❌ Supabase connection failed:', error);
        } else {
            console.log('✅ Supabase connection successful!');
        }
    } catch (err) {
        console.error('❌ Error:', err);
    }
}

// Run test
testSupabaseConnection();
*/
