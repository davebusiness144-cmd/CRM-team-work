// ========================================
// Global State Management
// ========================================
const AppState = {
    currentUser: null,
    currentProfile: null,
    currentLang: 'ar',
    currentTheme: 'light',
    currentPage: 'overview',
    users: [],
    students: [],
    courses: [],
    teachers: [],
    payments: [],
    activities: [],
    posts: [],
    messages: [],
    friends: [],
    pendingRequests: [],
    isLoginMode: true
};

// ========================================
// Initialize Application
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    // Load saved preferences
    loadPreferences();

    // Check current session
    const session = await SupabaseAuth.getSession();
    if (session) {
        AppState.currentUser = session.user;
        AppState.currentProfile = await SupabaseDB.getProfile(session.user.id);

        if (AppState.currentProfile) {
            document.getElementById('loginPage').classList.remove('active');
            document.getElementById('dashboardPage').classList.add('active');
            await loadDashboard();
        }
    }

    // Setup event listeners
    setupEventListeners();

    // Listen for auth changes
    SupabaseAuth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
            AppState.currentUser = session.user;
            AppState.currentProfile = await SupabaseDB.getProfile(session.user.id);
            loadDashboard();
        } else if (event === 'SIGNED_OUT') {
            AppState.currentUser = null;
            AppState.currentProfile = null;
            document.getElementById('dashboardPage').classList.remove('active');
            document.getElementById('loginPage').classList.add('active');
        }
    });

    // Hide loading screen
    setTimeout(() => {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) loadingScreen.classList.add('hidden');
    }, 1000);
}

// ========================================
// Data Loading Functions
// ========================================
async function loadAllData() {
    // Load data in parallel for performance
    const [profiles, courses, activities, posts] = await Promise.all([
        SupabaseDB.getAllProfiles(),
        SupabaseDB.getAllCourses(),
        SupabaseDB.getActivities(30),
        SupabaseDB.getPosts(50)
    ]);

    AppState.users = profiles;
    AppState.students = profiles.filter(p => p.role === 'student');
    AppState.teachers = profiles.filter(p => p.role === 'teacher');
    AppState.courses = courses || [];
    AppState.activities = activities || [];
    AppState.posts = posts || [];

    // Initialize Friends System if available
    if (window.FriendsSystem) {
        await FriendsSystem.init();
        AppState.friends = FriendsSystem.friends;
        AppState.pendingRequests = FriendsSystem.pendingRequests;
    }
}

// ========================================
// Event Listeners Setup
// ========================================
function setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Language selector
    const langSelector = document.getElementById('languageSelector');
    if (langSelector) {
        langSelector.addEventListener('change', handleLanguageChange);
    }

    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('change', handleThemeChange);
    }

    // Password toggle
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', togglePasswordVisibility);
    });

    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Menu toggle for mobile
    const menuToggle = document.getElementById('menuToggle');
    if (menuToggle) {
        menuToggle.addEventListener('click', toggleSidebar);
    }

    // Sidebar menu items
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', handleMenuClick);
    });

    // Toggle Auth Mode
    const toggleAuth = document.getElementById('toggleAuth');
    if (toggleAuth) {
        toggleAuth.addEventListener('click', (e) => {
            e.preventDefault();
            toggleAuthMode();
        });
    }
}

function toggleAuthMode() {
    AppState.isLoginMode = !AppState.isLoginMode;
    const isAr = AppState.currentLang === 'ar';
    const isLogin = AppState.isLoginMode;

    const authTitle = document.getElementById('authTitle').querySelector('h2');
    const authBtn = document.getElementById('authBtn').querySelector('span');
    const toggleLink = document.getElementById('toggleAuth');
    const nameField = document.getElementById('nameField');
    const demoSection = document.getElementById('demoAccountsSection');

    if (!isLogin) {
        authTitle.textContent = isAr ? 'إنشاء حساب جديد' : 'Create New Account';
        authTitle.setAttribute('data-ar', 'إنشاء حساب جديد');
        authTitle.setAttribute('data-en', 'Create New Account');

        authBtn.textContent = isAr ? 'تسجيل' : 'Sign Up';
        authBtn.setAttribute('data-ar', 'تسجيل');
        authBtn.setAttribute('data-en', 'Sign Up');

        toggleLink.textContent = isAr ? 'لديك حساب بالفعل؟ سجل دخول' : 'Already have an account? Login';
        toggleLink.setAttribute('data-ar', 'لديك حساب بالفعل؟ سجل دخول');
        toggleLink.setAttribute('data-en', 'Already have an account? Login');

        nameField.style.display = 'block';
        demoSection.style.display = 'none';
    } else {
        authTitle.textContent = isAr ? 'تسجيل الدخول' : 'Login';
        authTitle.setAttribute('data-ar', 'تسجيل الدخول');
        authTitle.setAttribute('data-en', 'Login');

        authBtn.textContent = isAr ? 'تسجيل الدخول' : 'Login';
        authBtn.setAttribute('data-ar', 'تسجيل الدخول');
        authBtn.setAttribute('data-en', 'Login');

        toggleLink.textContent = isAr ? 'ليس لديك حساب؟ سجل الآن' : "Don't have an account? Register";
        toggleLink.setAttribute('data-ar', 'ليس لديك حساب؟ سجل الآن');
        toggleLink.setAttribute('data-en', "Don't have an account? Register");

        nameField.style.display = 'none';
        demoSection.style.display = 'block';
    }
}

// ========================================
// Authentication Functions
// ========================================
async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    const btn = document.getElementById('authBtn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    btn.disabled = true;

    if (AppState.isLoginMode) {
        const result = await SupabaseAuth.signIn(email, password);
        if (result.success) {
            AppState.currentUser = result.user;
            AppState.currentProfile = result.profile;
            showNotification(AppState.currentLang === 'ar' ? 'تم تسجيل الدخول بنجاح!' : 'Logged in successfully!', 'success');
            await finishLogin();
        } else {
            showNotification(AppState.currentLang === 'ar' ? 'بيانات الدخول غير صحيحة' : 'Login failed', 'error');
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    } else {
        const name = document.getElementById('registerName').value;
        const result = await SupabaseAuth.signUp(email, password, { name });
        if (result.success) {
            showNotification(AppState.currentLang === 'ar' ? 'تم إنشاء الحساب بنجاح! يمكنك الدخول الآن.' : 'Account created! You can login now.', 'success');
            toggleAuthMode();
            btn.innerHTML = originalText;
            btn.disabled = false;
        } else {
            showNotification(result.error || 'Signup failed', 'error');
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }
}

async function finishLogin() {
    // Log login activity
    await SupabaseDB.logActivity({
        activity_type: 'login',
        description: 'قام بتسجيل الدخول',
        description_en: 'Logged in'
    });

    // Switch to dashboard
    setTimeout(() => {
        document.getElementById('loginPage').classList.remove('active');
        document.getElementById('dashboardPage').classList.add('active');
        loadDashboard();
    }, 500);
}

async function handleLogout() {
    const isAr = AppState.currentLang === 'ar';
    if (confirm(isAr ? 'هل تريد تسجيل الخروج؟' : 'Do you want to logout?')) {
        await SupabaseAuth.signOut();
        showNotification(isAr ? 'تم تسجيل الخروج بنجاح' : 'Logged out successfully', 'success');
    }
}

function fillLogin(email, password) {
    document.getElementById('loginEmail').value = email;
    document.getElementById('loginPassword').value = password;
}

function togglePasswordVisibility(e) {
    const input = e.target.parentElement.querySelector('input');
    if (input.type === 'password') {
        input.type = 'text';
        e.target.classList.remove('fa-eye');
        e.target.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        e.target.classList.remove('fa-eye-slash');
        e.target.classList.add('fa-eye');
    }
}

// ========================================
// Language & Theme Management
// ========================================
function handleLanguageChange(e) {
    AppState.currentLang = e.target.value;
    const html = document.documentElement;

    if (AppState.currentLang === 'ar') {
        html.setAttribute('lang', 'ar');
        html.setAttribute('dir', 'rtl');
    } else {
        html.setAttribute('lang', 'en');
        html.setAttribute('dir', 'ltr');
    }

    updateTranslations();
    savePreferences();
}

function handleThemeChange(e) {
    AppState.currentTheme = e.target.checked ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', AppState.currentTheme);
    savePreferences();
}

function updateTranslations() {
    const lang = AppState.currentLang;
    document.querySelectorAll('[data-en]').forEach(el => {
        const key = lang === 'ar' ? 'data-ar' : 'data-en';
        if (el.hasAttribute(key)) {
            el.textContent = el.getAttribute(key);
        }
    });

    document.querySelectorAll('[data-en-placeholder]').forEach(el => {
        const key = lang === 'ar' ? 'data-ar-placeholder' : 'data-en-placeholder';
        if (el.hasAttribute(key)) {
            el.placeholder = el.getAttribute(key);
        }
    });
}

function savePreferences() {
    localStorage.setItem('arabCreatorsPrefs', JSON.stringify({
        lang: AppState.currentLang,
        theme: AppState.currentTheme
    }));
}

function loadPreferences() {
    const prefs = localStorage.getItem('arabCreatorsPrefs');
    if (prefs) {
        const { lang, theme } = JSON.parse(prefs);
        if (lang) {
            document.getElementById('languageSelector').value = lang;
            AppState.currentLang = lang;
            handleLanguageChange({ target: { value: lang } });
        }
        if (theme) {
            document.getElementById('themeToggle').checked = theme === 'dark';
            AppState.currentTheme = theme;
            document.documentElement.setAttribute('data-theme', theme);
        }
    }
}

// ========================================
// Dashboard Functions
// ========================================
async function loadDashboard() {
    await loadAllData();
    updateUserProfile();
    loadPage('overview');
}

function updateUserProfile() {
    const profile = AppState.currentProfile;
    if (!profile) return;

    const userName = AppState.currentLang === 'ar' ? profile.name : profile.name_en || profile.name;
    const nameNav = document.getElementById('userNameNav');
    if (nameNav) nameNav.textContent = userName;

    // Update avatar
    const avatarImg = document.querySelector('.user-avatar-small');
    if (avatarImg) {
        avatarImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=${profile.avatar_color?.replace('#', '') || '6366f1'}&color=fff`;
    }

    // Hide admin sections for non-admins
    if (profile.role !== 'admin') {
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
    } else {
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');
    }
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
}

function handleMenuClick(e) {
    const menuItem = e.currentTarget;
    const page = menuItem.getAttribute('data-page');

    // Update active state
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    menuItem.classList.add('active');

    // Load page
    loadPage(page);

    // Close sidebar on mobile
    if (window.innerWidth <= 1024) {
        document.getElementById('sidebar').classList.remove('active');
    }
}

function loadPage(pageName) {
    AppState.currentPage = pageName;
    const mainContent = document.getElementById('mainContent');

    switch (pageName) {
        case 'overview':
            mainContent.innerHTML = renderOverviewPage();
            break;
        case 'activity-feed':
            mainContent.innerHTML = renderActivityFeedPage();
            break;
        case 'leaderboard':
            mainContent.innerHTML = renderLeaderboardPage();
            break;
        case 'students':
            mainContent.innerHTML = renderStudentsPage();
            setupStudentsPageEvents();
            break;
        case 'courses':
            mainContent.innerHTML = renderCoursesPage();
            break;
        case 'teachers':
            mainContent.innerHTML = renderTeachersPage();
            break;
        case 'payments':
            mainContent.innerHTML = renderPaymentsPage();
            break;
        case 'social':
            mainContent.innerHTML = renderSocialPage();
            break;
        case 'chat':
            mainContent.innerHTML = renderChatPage();
            break;
        case 'friends':
            mainContent.innerHTML = renderFriendsPage();
            setupFriendsPageEvents();
            break;
        case 'users':
            if (AppState.currentUser.role === 'admin') {
                mainContent.innerHTML = renderUsersPage();
            }
            break;
        case 'reports':
            if (AppState.currentUser.role === 'admin') {
                mainContent.innerHTML = renderReportsPage();
            }
            break;
        case 'audit':
            if (AppState.currentUser.role === 'admin') {
                mainContent.innerHTML = renderAuditPage();
            }
            break;
        case 'quiz':
            mainContent.innerHTML = renderQuizPage();
            break;
        case 'english-test':
            mainContent.innerHTML = renderEnglishTestPage();
            initEnglishTest();
            break;
        case 'digital-id':
            mainContent.innerHTML = renderDigitalID();
            break;
        default:
            mainContent.innerHTML = '<h2>Page not found</h2>';
    }
}

// ========================================
// Page Renderers
// ========================================
function renderOverviewPage() {
    const isAr = AppState.currentLang === 'ar';
    const isAdmin = AppState.currentProfile?.role === 'admin' || AppState.currentProfile?.role === 'staff';

    if (isAdmin) {
        setTimeout(initDashboardAnalytics, 100);
        return `
            <div class="content-header">
                <h1 class="content-title">${isAr ? 'مركز الإحصائيات الإداري' : 'Admin Analytics Center'}</h1>
                <p class="content-subtitle">${isAr ? 'نظرة شاملة على أداء الأكاديمية والمدفوعات' : 'Comprehensive overview of academy performance and payments'}</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon icon-revenue"><i class="fas fa-wallet"></i></div>
                    <div class="stat-info">
                        <h4>${isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</h4>
                        <div class="value">12,500 <small>EGP</small></div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon icon-students"><i class="fas fa-users"></i></div>
                    <div class="stat-info">
                        <h4>${isAr ? 'الطلاب النشطون' : 'Active Students'}</h4>
                        <div class="value">${AppState.students.length}</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon icon-debt"><i class="fas fa-hand-holding-usd"></i></div>
                    <div class="stat-info">
                        <h4>${isAr ? 'الديون المتبقية' : 'Outstanding Debts'}</h4>
                        <div class="value">3,200 <small>EGP</small></div>
                    </div>
                </div>
            </div>

            <div class="grid" style="grid-template-columns: 2fr 1fr; gap: 20px;">
                <div class="chart-container glass-card">
                    <h3>${isAr ? 'نمو الإيرادات والطلاب' : 'Revenue & Student Growth'}</h3>
                    <canvas id="revenueChart" height="250"></canvas>
                </div>
                <div class="chart-container glass-card">
                    <h3>${isAr ? 'توزيع الطلاب' : 'Student Distribution'}</h3>
                    <canvas id="distributionChart" height="250"></canvas>
                </div>
            </div>
        `;
    }
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'لوحة التحكم' : 'Dashboard'}</h1>
            <p class="content-subtitle">${isAr ? 'مرحباً بك، ' : 'Welcome, '}${isAr ? AppState.currentUser.name : AppState.currentUser.nameEn}</p>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card glass-card">
                <div class="stat-icon" style="background: linear-gradient(135deg, #6366f1, #4f46e5); color: white;">
                    <i class="fas fa-user-graduate"></i>
                </div>
                <div class="stat-info">
                   <div class="stat-value" style="font-size: 1.5rem; font-weight: 800;">${AppState.students.length}</div>
                   <div class="stat-label" style="opacity: 0.7;">${isAr ? 'إجمالي الطلاب' : 'Total Students'}</div>
                </div>
            </div>
            
            <div class="stat-card glass-card">
                <div class="stat-icon" style="background: linear-gradient(135deg, #10b981, #059669); color: white;">
                    <i class="fas fa-book"></i>
                </div>
                <div class="stat-info">
                    <div class="stat-value" style="font-size: 1.5rem; font-weight: 800;">${AppState.courses.length}</div>
                    <div class="stat-label" style="opacity: 0.7;">${isAr ? 'الدورات النشطة' : 'Active Courses'}</div>
                </div>
            </div>
        </div>
        
        <div class="overview-grid" style="display: grid; grid-template-columns: 2fr 1fr; gap: var(--spacing-lg); margin-top: var(--spacing-lg);">
            <div class="main-stats">
                <div class="glass-card" style="padding: var(--spacing-lg); margin-bottom: var(--spacing-lg);">
                    <h2 style="margin-bottom: var(--spacing-md);">${isAr ? 'آخر الأنشطة' : 'Recent Activities'}</h2>
                    ${renderActivityList(AppState.activities.slice(0, 5))}
                </div>
                
                <div class="glass-card" style="padding: var(--spacing-lg);">
                    <h2 style="margin-bottom: var(--spacing-md);">${isAr ? 'أوسمتي' : 'My Badges'}</h2>
                    <div class="badges-container">
                        <div class="badge-item">
                            <i class="fas fa-rocket" style="color: var(--ai-primary);"></i>
                            <div class="badge-tooltip">انطلاقة صاروخية</div>
                        </div>
                        <div class="badge-item">
                            <i class="fas fa-star" style="color: var(--gold);"></i>
                            <div class="badge-tooltip">نجم الصدارة</div>
                        </div>
                        <div class="badge-item badge-locked">
                            <i class="fas fa-graduation-cap"></i>
                            <div class="badge-tooltip">خريج متميز (قفل)</div>
                        </div>
                    </div>
                    <button class="btn btn-primary" style="margin-top: 15px; width: 100%;" onclick="loadPage('quiz')">
                        <i class="fas fa-question-circle"></i>
                        ${isAr ? 'ابدأ الاختبار القادم' : 'Start Next Quiz'}
                    </button>
                </div>
            </div>
            
            <div class="side-widgets">
                <div class="glass-card" style="padding: var(--spacing-lg); height: 100%;">
                    <h2 style="margin-bottom: var(--spacing-md);">${isAr ? 'أفضل الطلاب' : 'Top Students'}</h2>
                    <div class="leaderboard-container">
                        ${[...AppState.students].sort((a, b) => b.points - a.points).slice(0, 5).map((student, i) => `
                            <div class="leaderboard-item" style="padding: 10px;">
                                <div class="rank-badge ${i < 3 ? 'rank-' + (i + 1) : ''}" style="width: 30px; height: 30px; font-size: 0.9rem;">
                                    ${i + 1}
                                </div>
                                <div class="leaderboard-info">
                                    <div style="font-size: 0.9rem; font-weight: 600;">${isAr ? student.name : student.name_en || student.name}</div>
                                    <div style="font-size: 0.8rem; color: var(--primary-color);">${student.points} pts</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <button class="btn btn-secondary" style="width: 100%; margin-top: 15px;" onclick="loadPage('leaderboard')">
                        ${isAr ? 'عرض الكل' : 'View All'}
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderActivityFeedPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'آخر الأنشطة' : 'Activity Feed'}</h1>
            <p class="content-subtitle">${isAr ? 'تتبع جميع الأنشطة في الوقت الفعلي' : 'Track all activities in real-time'}</p>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            ${renderActivityList(AppState.activities)}
        </div>
    `;
}

function renderActivityList(activities) {
    const isAr = AppState.currentLang === 'ar';
    if (activities.length === 0) {
        return `<p style="text-align: center; color: var(--text-secondary);">${isAr ? 'لا توجد أنشطة' : 'No activities'}</p>`;
    }

    return activities.map(activity => {
        const user = AppState.users.find(u => u.id === activity.userId);
        const userName = isAr ? user.name : user.nameEn;
        const description = isAr ? activity.description : activity.descriptionEn;
        const timeAgo = getTimeAgo(activity.timestamp);

        return `
            <div style="display: flex; align-items: center; gap: var(--spacing-md); padding: var(--spacing-md); border-bottom: 1px solid var(--border-color);">
                <div class="avatar-3d-container" style="width: 60px; height: 60px;">
                    <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=${user.avatarColor.replace('#', '')}&color=fff" 
                         class="avatar-3d-img" alt="${userName}">
                    <div class="activity-tooltip">${description}</div>
                </div>
                <div style="flex: 1;">
                    <div style="font-weight: 600; color: var(--text-primary);">${userName}</div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">${description}</div>
                    <div style="color: var(--text-light); font-size: 0.85rem; margin-top: 4px;">${timeAgo}</div>
                </div>
            </div>
        `;
    }).join('');
}

function renderStudentsPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header" style="display: flex; justify-content: space-between; align-items: center;">
            <div>
                <h1 class="content-title">${isAr ? 'الطلاب' : 'Students'}</h1>
                <p class="content-subtitle">${isAr ? 'إدارة الطلاب والتقييمات' : 'Manage students and evaluations'}</p>
            </div>
            <button class="btn btn-primary" onclick="openAddStudentModal()">
                <i class="fas fa-plus"></i>
                <span>${isAr ? 'إضافة طالب' : 'Add Student'}</span>
            </button>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg); overflow-x: auto;">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>${isAr ? 'الصورة' : 'Avatar'}</th>
                        <th>${isAr ? 'الاسم' : 'Name'}</th>
                        <th>${isAr ? 'البريد' : 'Email'}</th>
                        <th>${isAr ? 'المستوى' : 'Level'}</th>
                        <th>${isAr ? 'النقاط' : 'Points'}</th>
                        <th>${isAr ? 'الدورات' : 'Courses'}</th>
                        <th>${isAr ? 'الإجراءات' : 'Actions'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.students.map(student => `
                        <tr>
                            <td>
                                <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(isAr ? student.name : student.nameEn)}&background=${student.avatarColor.replace('#', '')}&color=fff" 
                                     style="width: 40px; height: 40px; border-radius: 50%;" alt="${isAr ? student.name : student.nameEn}">
                            </td>
                            <td style="font-weight: 600;">${isAr ? student.name : student.nameEn}</td>
                            <td>${student.email}</td>
                            <td>${renderLevelBadge(student.level)}</td>
                            <td><strong>${student.points}</strong></td>
                            <td>${student.enrolledCourses.length}</td>
                            <td>
                                <button class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.85rem;" onclick="viewStudent(${student.id})">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderCoursesPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'الدورات' : 'Courses'}</h1>
            <p class="content-subtitle">${isAr ? 'إدارة الدورات والجداول' : 'Manage courses and schedules'}</p>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            ${AppState.courses.map(course => `
                <div class="glass-card" style="padding: var(--spacing-md); margin-bottom: var(--spacing-md);">
                    <h3>${isAr ? course.name : course.nameEn}</h3>
                    <p><strong>${isAr ? 'الأيام:' : 'Days:'}</strong> ${course.days.join(', ')}</p>
                    <p><strong>${isAr ? 'الوقت:' : 'Time:'}</strong> ${course.time}</p>
                    <p><strong>${isAr ? 'الجلسات المتبقية:' : 'Remaining Sessions:'}</strong> ${course.remainingSessions}/${course.totalSessions}</p>
                    <span class="badge badge-success">${isAr ? 'نشط' : 'Active'}</span>
                </div>
            `).join('')}
        </div>
    `;
}

function renderTeachersPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'المعلمون' : 'Teachers'}</h1>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            ${AppState.teachers.map(teacher => `
                <div class="glass-card" style="padding: var(--spacing-md); margin-bottom: var(--spacing-md);">
                    <h3>${isAr ? teacher.name : teacher.nameEn}</h3>
                    <p>${teacher.email}</p>
                    <p><strong>${isAr ? 'التخصص:' : 'Specialization:'}</strong> ${teacher.specialization}</p>
                    <p><strong>${isAr ? 'التقييم:' : 'Rating:'}</strong> ⭐ ${teacher.rating}/5</p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderPaymentsPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'المدفوعات' : 'Payments'}</h1>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>${isAr ? 'الطالب' : 'Student'}</th>
                        <th>${isAr ? 'الدورة' : 'Course'}</th>
                        <th>${isAr ? 'المبلغ الكلي' : 'Total'}</th>
                        <th>${isAr ? 'المدفوع' : 'Paid'}</th>
                        <th>${isAr ? 'المتبقي' : 'Remaining'}</th>
                        <th>${isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.payments.map(payment => {
        const student = AppState.students.find(s => s.id === payment.studentId);
        const course = AppState.courses.find(c => c.id === payment.courseId);
        return `
                            <tr>
                                <td>${isAr ? student.name : student.nameEn}</td>
                                <td>${isAr ? course.name : course.nameEn}</td>
                                <td>${payment.totalAmount} ${isAr ? 'ريال' : 'SAR'}</td>
                                <td>${payment.paidAmount} ${isAr ? 'ريال' : 'SAR'}</td>
                                <td>${payment.remainingAmount} ${isAr ? 'ريال' : 'SAR'}</td>
                                <td><span class="badge badge-warning">${isAr ? 'جزئي' : 'Partial'}</span></td>
                            </tr>
                        `;
    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderSocialPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header" style="display: flex; justify-content: space-between; align-items: center;">
            <div>
                <h1 class="content-title">${isAr ? 'المنشورات والتواصل' : 'Social & Connect'}</h1>
                <p class="content-subtitle">${isAr ? 'تواصل مع زملائك وشارك إبداعاتك' : 'Connect with peers and share your creations'}</p>
            </div>
            <div style="display: flex; gap: 10px;">
                <button class="btn btn-secondary" onclick="loadPage('friends')">
                    <i class="fas fa-user-friends"></i>
                    <span>${isAr ? 'الأصدقاء' : 'Friends'}</span>
                    <span id="friendRequestsBadge" class="notification-badge" style="display: none;">0</span>
                </button>
                <button class="btn btn-primary" onclick="openCreatePostModal()">
                    <i class="fas fa-plus"></i>
                    <span>${isAr ? 'منشور جديد' : 'New Post'}</span>
                </button>
            </div>
        </div>
        
        <div class="social-grid" style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px;">
            <div class="posts-container">
                <div class="glass-card" style="padding: var(--spacing-lg); margin-bottom: 20px;">
                    <div style="display: flex; gap: 10px; align-items: center;">
                        <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(isAr ? AppState.currentProfile.name : AppState.currentProfile.name_en || AppState.currentProfile.name)}&background=${AppState.currentProfile.avatar_color?.replace('#', '')}&color=fff" 
                             style="width: 45px; height: 45px; border-radius: 50%;">
                        <div class="search-bar" style="flex: 1; min-height: 45px; cursor: pointer;" onclick="openCreatePostModal()">
                            <p style="margin: 0; color: var(--text-secondary);">${isAr ? 'بماذا تفكر؟' : "What's on your mind?"}</p>
                        </div>
                    </div>
                </div>
                
                <div id="postsList">
                    ${AppState.posts.map(post => {
        const user = post.user || AppState.users.find(u => u.id === post.user_id) || {};
        const userName = isAr ? user.name : user.name_en || user.name;
        return `
                            <div class="glass-card" style="padding: var(--spacing-lg); margin-bottom: 20px;">
                                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                                    <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(userName || 'User')}&background=${user.avatar_color?.replace('#', '') || '6366f1'}&color=fff" 
                                         style="width: 45px; height: 45px; border-radius: 50%;">
                                    <div>
                                        <h4 style="margin: 0;">${userName || 'User'}</h4>
                                        <small style="color: var(--text-secondary);">${getTimeAgo(post.created_at)}</small>
                                    </div>
                                </div>
                                <p style="font-size: 1.1rem; line-height: 1.6;">${post.content}</p>
                                ${post.images && post.images.length > 0 ? `<img src="${post.images[0]}" style="width: 100%; border-radius: 10px; margin-top: 10px;">` : ''}
                                <div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid var(--border-color); display: flex; gap: 20px;">
                                    <span style="cursor: pointer; color: var(--text-secondary);" onclick="likePost('${post.id}')">
                                        <i class="fas fa-heart"></i> ${post.likes_count || 0}
                                    </span>
                                    <span style="cursor: pointer; color: var(--text-secondary);" onclick="focusComment('${post.id}')">
                                        <i class="fas fa-comment"></i> ${post.comments_count || 0}
                                    </span>
                                </div>
                            </div>
                        `;
    }).join('')}
                </div>
            </div>
            
            <div class="sidebar-social">
                <div class="glass-card" style="padding: var(--spacing-lg); position: sticky; top: 100px;">
                    <h3 style="margin-bottom: 20px;">${isAr ? 'أشخاص قد تعرفهم' : 'People you may know'}</h3>
                    <div id="peopleSuggestions">
                        <!-- Suggestions will be loaded here -->
                        <p style="color: var(--text-secondary); font-size: 0.9rem;">${isAr ? 'جاري التحميل...' : 'Loading...'}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderChatPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'الرسائل' : 'Messages'}</h1>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg); text-align: center;">
            <i class="fas fa-comments" style="font-size: 4rem; color: var(--text-secondary); margin-bottom: var(--spacing-md);"></i>
            <p>${isAr ? 'نظام المراسلة قيد التطوير' : 'Messaging system under development'}</p>
        </div>
    `;
}

function renderUsersPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'إدارة المستخدمين' : 'User Management'}</h1>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>${isAr ? 'الاسم' : 'Name'}</th>
                        <th>${isAr ? 'البريد' : 'Email'}</th>
                        <th>${isAr ? 'الدور' : 'Role'}</th>
                        <th>${isAr ? 'المدينة' : 'City'}</th>
                        <th>${isAr ? 'الإجراءات' : 'Actions'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.users.map(user => `
                        <tr>
                            <td>${user.name}</td>
                            <td>${user.email}</td>
                            <td><span class="badge ${user.role === 'pending' ? 'badge-warning' : 'badge-info'}">${user.role}</span></td>
                            <td>${user.city || '-'}</td>
                            <td>
                                ${user.role === 'pending' ? `
                                    <button class="btn btn-sm btn-success" onclick="approveUser('${user.id}')" title="${isAr ? 'موافقة' : 'Approve'}">
                                        <i class="fas fa-check"></i>
                                    </button>
                                ` : ''}
                                <button class="btn btn-sm btn-danger" onclick="deleteUser('${user.id}')" title="${isAr ? 'حذف' : 'Delete'}">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

window.approveUser = async (userId) => {
    const isAr = AppState.currentLang === 'ar';
    const res = await SupabaseDB.updateProfileStatus(userId, 'student');
    if (res.success) {
        showNotification(isAr ? 'تمت الموافقة على المستخدم بنجاح' : 'User approved successfully', 'success');
        await loadAllData();
        loadPage('users');
    }
};

window.deleteUser = async (userId) => {
    const isAr = AppState.currentLang === 'ar';
    if (confirm(isAr ? 'هل أنت متأكد من حذف هذا المستخدم؟' : 'Are you sure you want to delete this user?')) {
        const res = await SupabaseDB.deleteProfile(userId);
        if (res.success) {
            showNotification(isAr ? 'تم حذف المستخدم بنجاح' : 'User deleted successfully', 'success');
            await loadAllData();
            loadPage('users');
        }
    }
};

function renderReportsPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'التقارير' : 'Reports'}</h1>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg); text-align: center;">
            <i class="fas fa-chart-bar" style="font-size: 4rem; color: var(--text-secondary); margin-bottom: var(--spacing-md);"></i>
            <p>${isAr ? 'التقارير قيد التطوير' : 'Reports under development'}</p>
        </div>
    `;
}

function renderAuditPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'سجل الأنشطة' : 'Audit Log'}</h1>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            ${renderActivityList(AppState.activities)}
        </div>
    `;
}

// ========================================
// Helper Functions
// ========================================
function renderLevelBadge(level) {
    const isAr = AppState.currentLang === 'ar';
    const levels = {
        beginner: { ar: 'مبتدئ', en: 'Beginner', class: 'level-beginner' },
        rising: { ar: 'نجم صاعد', en: 'Rising Star', class: 'level-rising' },
        talented: { ar: 'موهوب', en: 'Talented', class: 'level-talented' },
        super: { ar: 'طالب متميز', en: 'Super Student', class: 'level-super' },
        legend: { ar: 'أسطورة', en: 'Legend', class: 'level-legend' }
    };

    const levelData = levels[level] || levels.beginner;
    return `<span class="level-badge ${levelData.class}">${isAr ? levelData.ar : levelData.en}</span>`;
}

function getTimeAgo(date) {
    const isAr = AppState.currentLang === 'ar';
    const seconds = Math.floor((new Date() - date) / 1000);

    if (seconds < 60) return isAr ? 'الآن' : 'now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} ${isAr ? 'دقيقة' : 'min'}`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${isAr ? 'ساعة' : 'hour'}`;
    const days = Math.floor(hours / 24);
    return `${days} ${isAr ? 'يوم' : 'day'}`;
}

function showNotification(message, type = 'info') {
    const toast = document.getElementById('notificationToast');
    const icon = type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ';
    toast.innerHTML = `<strong>${icon}</strong> ${message}`;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function addActivity(userId, type, descriptionAr, descriptionEn) {
    AppState.activities.unshift({
        id: AppState.activities.length + 1,
        userId,
        type,
        description: descriptionAr,
        descriptionEn,
        timestamp: new Date(),
        avatar: AppState.users.find(u => u.id === userId)?.avatar || 'serious'
    });
}

// ========================================
// 🏆 Gamification System - نظام التحفيز
// ========================================
const Gamification = {
    async rewardPoints(userId, amount, reasonAr, reasonEn) {
        if (!userId) return;
        const isAr = AppState.currentLang === 'ar';

        // Update local state
        if (AppState.currentProfile && AppState.currentProfile.id === userId) {
            AppState.currentProfile.points = (AppState.currentProfile.points || 0) + amount;

            // Check for level up
            const oldLevel = AppState.currentProfile.level || 'beginner';
            const newLevel = this.calculateLevel(AppState.currentProfile.points);

            if (oldLevel !== newLevel) {
                AppState.currentProfile.level = newLevel;
                showNotification(isAr ? `تهانينا! ارتفع مستواك إلى ${newLevel}` : `Congrats! Leveled up to ${newLevel}`, 'success');
            }

            // Persist to Supabase
            await SupabaseDB.updateStudentProfile(userId, {
                points: AppState.currentProfile.points,
                level: AppState.currentProfile.level
            });

            showNotification(isAr ? `+${amount} نقطة: ${reasonAr}` : `+${amount} pts: ${reasonEn}`, 'success');
        }
    },

    calculateLevel(points) {
        if (points >= 5000) return 'legend';
        if (points >= 2000) return 'super';
        if (points >= 1000) return 'talented';
        if (points >= 500) return 'rising';
        return 'beginner';
    }
};

function setupStudentsPageEvents() {
    // Setup any dynamic events for students page
}

function openAddStudentModal() {
    showNotification(AppState.currentLang === 'ar' ? 'ميزة إضافة الطلاب قيد التطوير' : 'Add student feature under development', 'info');
}

function viewStudent(id) {
    showNotification(AppState.currentLang === 'ar' ? 'عرض تفاصيل الطالب قيد التطوير' : 'View student details under development', 'info');
}

// ========================================
// 3D Avatar Rendering (Placeholder)
// ========================================
function render3DAvatar(avatarType, color) {
    // This would use Three.js to render 3D avatars
    // For now, we use UI Avatars API as placeholder
    return `https://ui-avatars.com/api/?name=${avatarType}&background=${color.replace('#', '')}&color=fff&size=128`;
}

// ========================================
// 🚀 ADVANCED FEATURES - التحسينات المتقدمة
// ========================================

// ========================================
// 💬 Advanced Chat System - نظام الدردشة المتقدم
// ========================================
const ChatSystem = {
    messages: [],
    activeChat: null,
    typingUsers: new Set(),

    init() {
        // Load messages from localStorage
        const saved = localStorage.getItem('arabCreatorsChatMessages');
        if (saved) {
            this.messages = JSON.parse(saved);
        }
    },

    sendMessage(fromUserId, toUserId, message, isGroup = false) {
        const newMessage = {
            id: this.messages.length + 1,
            fromUserId,
            toUserId,
            message,
            isGroup,
            timestamp: new Date(),
            read: false
        };

        this.messages.push(newMessage);
        this.saveMessages();

        // Play notification sound
        this.playNotificationSound();

        // Add activity
        const fromUser = AppState.users.find(u => u.id === fromUserId);
        const toUser = AppState.users.find(u => u.id === toUserId);
        addActivity(fromUserId, 'message_sent',
            `أرسل رسالة إلى ${toUser?.name || 'المجموعة'}`,
            `Sent message to ${toUser?.nameEn || 'Group'}`
        );

        return newMessage;
    },

    getConversation(userId1, userId2) {
        return this.messages.filter(m =>
            (m.fromUserId === userId1 && m.toUserId === userId2) ||
            (m.fromUserId === userId2 && m.toUserId === userId1)
        ).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    },

    getUnreadCount(userId) {
        return this.messages.filter(m =>
            m.toUserId === userId && !m.read
        ).length;
    },

    markAsRead(messageId) {
        const msg = this.messages.find(m => m.id === messageId);
        if (msg) {
            msg.read = true;
            this.saveMessages();
        }
    },

    saveMessages() {
        localStorage.setItem('arabCreatorsChatMessages', JSON.stringify(this.messages));
    },

    playNotificationSound() {
        // Create a simple beep sound using Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }
};

// Render enhanced chat page
function renderChatPage() {
    const isAr = AppState.currentLang === 'ar';
    ChatSystem.init();

    const currentUserId = AppState.currentUser.id;
    const otherUsers = AppState.users.filter(u => u.id !== currentUserId);

    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'الرسائل' : 'Messages'}</h1>
            <p class="content-subtitle">${isAr ? 'تواصل مع المعلمين والطلاب' : 'Connect with teachers and students'}</p>
        </div>
        
        <div class="chat-container glass-card" style="display: grid; grid-template-columns: 300px 1fr; height: 600px; overflow: hidden;">
            <!-- Contacts List -->
            <div class="chat-contacts" style="border-left: 1px solid var(--border-color); padding: var(--spacing-md); overflow-y: auto;">
                <h3 style="margin-bottom: var(--spacing-md);">${isAr ? 'المحادثات' : 'Conversations'}</h3>
                ${otherUsers.map(user => {
        const unread = ChatSystem.getUnreadCount(currentUserId);
        const userName = isAr ? user.name : user.nameEn;
        return `
                        <div class="chat-contact-item" onclick="openChat(${user.id})" 
                             style="display: flex; align-items: center; gap: var(--spacing-sm); padding: var(--spacing-sm); 
                                    border-radius: var(--radius-md); cursor: pointer; margin-bottom: var(--spacing-xs);
                                    transition: all var(--transition-fast);"
                             onmouseover="this.style.background='var(--bg-glass)'" 
                             onmouseout="this.style.background='transparent'">
                            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=${user.avatarColor.replace('#', '')}&color=fff" 
                                 style="width: 40px; height: 40px; border-radius: 50%;">
                            <div style="flex: 1;">
                                <div style="font-weight: 600;">${userName}</div>
                                <div style="font-size: 0.85rem; color: var(--text-secondary);">${user.role}</div>
                            </div>
                            ${unread > 0 ? `<span class="notification-badge">${unread}</span>` : ''}
                        </div>
                    `;
    }).join('')}
            </div>
            
            <!-- Chat Area -->
            <div class="chat-area" id="chatArea" style="display: flex; flex-direction: column; padding: var(--spacing-md);">
                <div style="text-align: center; color: var(--text-secondary); margin-top: var(--spacing-xl);">
                    <i class="fas fa-comments" style="font-size: 3rem; margin-bottom: var(--spacing-md);"></i>
                    <p>${isAr ? 'اختر محادثة للبدء' : 'Select a conversation to start'}</p>
                </div>
            </div>
        </div>
    `;
}

function openChat(userId) {
    const isAr = AppState.currentLang === 'ar';
    const user = AppState.users.find(u => u.id === userId);
    const userName = isAr ? user.name : user.nameEn;
    const currentUserId = AppState.currentUser.id;

    const conversation = ChatSystem.getConversation(currentUserId, userId);

    const chatArea = document.getElementById('chatArea');
    chatArea.innerHTML = `
        <!-- Chat Header -->
        <div style="display: flex; align-items: center; gap: var(--spacing-sm); padding-bottom: var(--spacing-md); border-bottom: 1px solid var(--border-color);">
            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=${user.avatarColor.replace('#', '')}&color=fff" 
                 style="width: 50px; height: 50px; border-radius: 50%;">
            <div>
                <div style="font-weight: 700; font-size: 1.1rem;">${userName}</div>
                <div style="font-size: 0.85rem; color: var(--success-color);">
                    <i class="fas fa-circle" style="font-size: 0.5rem;"></i> ${isAr ? 'متصل' : 'Online'}
                </div>
            </div>
        </div>
        
        <!-- Messages -->
        <div id="chatMessages" style="flex: 1; overflow-y: auto; padding: var(--spacing-md) 0;">
            ${conversation.length === 0 ?
            `<p style="text-align: center; color: var(--text-secondary);">${isAr ? 'لا توجد رسائل بعد' : 'No messages yet'}</p>` :
            conversation.map(msg => {
                const isSent = msg.fromUserId === currentUserId;
                return `
                        <div style="display: flex; justify-content: ${isSent ? 'flex-end' : 'flex-start'}; margin-bottom: var(--spacing-sm);">
                            <div style="max-width: 70%; padding: var(--spacing-sm) var(--spacing-md); 
                                        border-radius: var(--radius-md); 
                                        background: ${isSent ? 'linear-gradient(135deg, var(--primary-color), var(--primary-dark))' : 'var(--bg-glass)'};
                                        color: ${isSent ? 'white' : 'var(--text-primary)'};">
                                <div>${msg.message}</div>
                                <div style="font-size: 0.75rem; margin-top: 4px; opacity: 0.8;">
                                    ${getTimeAgo(new Date(msg.timestamp))}
                                </div>
                            </div>
                        </div>
                    `;
            }).join('')
        }
        </div>
        
        <!-- Message Input -->
        <div style="display: flex; gap: var(--spacing-sm); padding-top: var(--spacing-md); border-top: 1px solid var(--border-color);">
            <input type="text" id="messageInput" placeholder="${isAr ? 'اكتب رسالة...' : 'Type a message...'}" 
                   style="flex: 1; padding: var(--spacing-sm); border: 1px solid var(--border-color); 
                          border-radius: var(--radius-md); background: var(--bg-glass);"
                   onkeypress="if(event.key==='Enter') sendChatMessage(${userId})">
            <button onclick="sendChatMessage(${userId})" class="btn btn-primary">
                <i class="fas fa-paper-plane"></i>
            </button>
        </div>
    `;

    // Scroll to bottom
    setTimeout(() => {
        const messagesDiv = document.getElementById('chatMessages');
        if (messagesDiv) messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }, 100);
}

function sendChatMessage(toUserId) {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();

    if (message) {
        ChatSystem.sendMessage(AppState.currentUser.id, toUserId, message);
        input.value = '';
        openChat(toUserId); // Refresh chat
        showNotification(AppState.currentLang === 'ar' ? 'تم إرسال الرسالة' : 'Message sent', 'success');
    }
}

// ========================================
// 🏆 Leaderboard & Achievements - لوحة الشرف والإنجازات
// ========================================
const AchievementSystem = {
    achievements: [
        { id: 1, nameAr: 'أول خطوة', nameEn: 'First Step', descAr: 'سجل أول دخول', descEn: 'First login', icon: '🎯', points: 10 },
        { id: 2, nameAr: 'نجم صاعد', nameEn: 'Rising Star', descAr: 'احصل على 100 نقطة', descEn: 'Earn 100 points', icon: '⭐', points: 100 },
        { id: 3, nameAr: 'متفوق', nameEn: 'Excellent', descAr: 'احصل على 500 نقطة', descEn: 'Earn 500 points', icon: '🏆', points: 500 },
        { id: 4, nameAr: 'أسطورة', nameEn: 'Legend', descAr: 'احصل على 1000 نقطة', descEn: 'Earn 1000 points', icon: '👑', points: 1000 },
        { id: 5, nameAr: 'مجتهد', nameEn: 'Hardworking', descAr: 'احضر 20 جلسة', descEn: 'Attend 20 sessions', icon: '📚', points: 200 }
    ],

    checkAchievements(userId) {
        const user = AppState.users.find(u => u.id === userId);
        if (!user) return [];

        const earned = [];

        // Check point-based achievements
        this.achievements.forEach(achievement => {
            if (user.points >= achievement.points) {
                earned.push(achievement);
            }
        });

        return earned;
    }
};

function renderLeaderboardPage() {
    const isAr = AppState.currentLang === 'ar';

    // Sort students by points
    const sortedStudents = [...AppState.students].sort((a, b) => b.points - a.points);

    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? '🏆 لوحة الشرف' : '🏆 Leaderboard'}</h1>
            <p class="content-subtitle">${isAr ? 'أفضل الطلاب المتميزين' : 'Top performing students'}</p>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            <div style="display: grid; gap: var(--spacing-md);">
                ${sortedStudents.map((student, index) => {
        const userName = isAr ? student.name : student.nameEn;
        const achievements = AchievementSystem.checkAchievements(student.id);
        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';

        return `
                        <div class="glass-card" style="padding: var(--spacing-md); display: flex; align-items: center; gap: var(--spacing-md);
                                                      ${index < 3 ? 'background: linear-gradient(135deg, rgba(255,215,0,0.2), rgba(255,165,0,0.2));' : ''}">
                            <div style="font-size: 2rem; font-weight: 700; min-width: 40px;">${medal || (index + 1)}</div>
                            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=${student.avatarColor.replace('#', '')}&color=fff" 
                                 style="width: 60px; height: 60px; border-radius: 50%; border: 3px solid ${index < 3 ? '#FFD700' : 'var(--border-color)'};">
                            <div style="flex: 1;">
                                <div style="font-weight: 700; font-size: 1.1rem;">${userName}</div>
                                <div style="color: var(--text-secondary); font-size: 0.9rem;">
                                    ${renderLevelBadge(student.level)}
                                </div>
                                <div style="margin-top: var(--spacing-xs);">
                                    ${achievements.slice(0, 3).map(a => a.icon).join(' ')}
                                </div>
                            </div>
                            <div style="text-align: center;">
                                <div style="font-size: 2rem; font-weight: 700; color: var(--primary-color);">${student.points}</div>
                                <div style="font-size: 0.85rem; color: var(--text-secondary);">${isAr ? 'نقطة' : 'points'}</div>
                            </div>
                        </div>
                    `;
    }).join('')}
            </div>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg); margin-top: var(--spacing-lg);">
            <h2 style="margin-bottom: var(--spacing-md);">${isAr ? '🎖️ الإنجازات المتاحة' : '🎖️ Available Achievements'}</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: var(--spacing-md);">
                ${AchievementSystem.achievements.map(achievement => `
                    <div class="glass-card" style="padding: var(--spacing-md); text-align: center;">
                        <div style="font-size: 3rem; margin-bottom: var(--spacing-sm);">${achievement.icon}</div>
                        <div style="font-weight: 700; margin-bottom: var(--spacing-xs);">
                            ${isAr ? achievement.nameAr : achievement.nameEn}
                        </div>
                        <div style="font-size: 0.85rem; color: var(--text-secondary);">
                            ${isAr ? achievement.descAr : achievement.descEn}
                        </div>
                        <div style="margin-top: var(--spacing-sm); color: var(--primary-color); font-weight: 600;">
                            ${achievement.points} ${isAr ? 'نقطة' : 'points'}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// ========================================
// 📊 Attendance System - نظام الحضور والغياب
// ========================================
const AttendanceSystem = {
    records: [],

    init() {
        const saved = localStorage.getItem('arabCreatorsAttendance');
        if (saved) {
            this.records = JSON.parse(saved);
        } else {
            // Initialize with sample data
            this.records = [
                { id: 1, studentId: 1, courseId: 1, date: new Date('2026-01-15'), status: 'present' },
                { id: 2, studentId: 1, courseId: 1, date: new Date('2026-01-13'), status: 'present' },
                { id: 3, studentId: 2, courseId: 1, date: new Date('2026-01-15'), status: 'absent' },
            ];
            this.saveRecords();
        }
    },

    markAttendance(studentId, courseId, status) {
        const record = {
            id: this.records.length + 1,
            studentId,
            courseId,
            date: new Date(),
            status // present, absent, late
        };

        this.records.push(record);
        this.saveRecords();
        return record;
    },

    getStudentAttendance(studentId, courseId) {
        return this.records.filter(r =>
            r.studentId === studentId && r.courseId === courseId
        );
    },

    getAttendanceRate(studentId, courseId) {
        const records = this.getStudentAttendance(studentId, courseId);
        if (records.length === 0) return 0;

        const present = records.filter(r => r.status === 'present').length;
        return Math.round((present / records.length) * 100);
    },

    saveRecords() {
        localStorage.setItem('arabCreatorsAttendance', JSON.stringify(this.records));
    }
};

function renderAttendancePage() {
    const isAr = AppState.currentLang === 'ar';
    AttendanceSystem.init();

    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? '📅 الحضور والغياب' : '📅 Attendance'}</h1>
            <p class="content-subtitle">${isAr ? 'تتبع حضور الطلاب' : 'Track student attendance'}</p>
        </div>
        
        <div class="glass-card" style="padding: var(--spacing-lg);">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>${isAr ? 'الطالب' : 'Student'}</th>
                        <th>${isAr ? 'الدورة' : 'Course'}</th>
                        <th>${isAr ? 'نسبة الحضور' : 'Attendance Rate'}</th>
                        <th>${isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${AppState.students.map(student => {
        return student.enrolledCourses.map(courseId => {
            const course = AppState.courses.find(c => c.id === courseId);
            const rate = AttendanceSystem.getAttendanceRate(student.id, courseId);
            const badgeClass = rate >= 80 ? 'badge-success' : rate >= 60 ? 'badge-warning' : 'badge-danger';

            return `
                                <tr>
                                    <td>${isAr ? student.name : student.nameEn}</td>
                                    <td>${isAr ? course.name : course.nameEn}</td>
                                    <td>
                                        <div style="display: flex; align-items: center; gap: var(--spacing-sm);">
                                            <div style="flex: 1; height: 8px; background: var(--bg-glass); border-radius: 10px; overflow: hidden;">
                                                <div style="width: ${rate}%; height: 100%; background: ${rate >= 80 ? 'var(--success-color)' : rate >= 60 ? 'var(--warning-color)' : 'var(--danger-color)'};"></div>
                                            </div>
                                            <strong>${rate}%</strong>
                                        </div>
                                    </td>
                                    <td><span class="badge ${badgeClass}">${rate >= 80 ? (isAr ? 'ممتاز' : 'Excellent') : rate >= 60 ? (isAr ? 'جيد' : 'Good') : (isAr ? 'ضعيف' : 'Poor')}</span></td>
                                </tr>
                            `;
        }).join('');
    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Update sidebar to include new pages
document.addEventListener('DOMContentLoaded', () => {
    // This will be called after DOM is loaded
    setTimeout(() => {
        const sidebar = document.querySelector('.sidebar-section:nth-child(2) .sidebar-menu');
        if (sidebar && AppState.currentUser) {
            // Add leaderboard and attendance to menu
            const leaderboardItem = document.createElement('li');
            leaderboardItem.className = 'menu-item';
            leaderboardItem.setAttribute('data-page', 'leaderboard');
            leaderboardItem.innerHTML = '<i class="fas fa-trophy"></i><span data-en="Leaderboard" data-ar="لوحة الشرف">لوحة الشرف</span>';
            leaderboardItem.addEventListener('click', handleMenuClick);

            const attendanceItem = document.createElement('li');
            attendanceItem.className = 'menu-item';
            attendanceItem.setAttribute('data-page', 'attendance');
            attendanceItem.innerHTML = '<i class="fas fa-calendar-check"></i><span data-en="Attendance" data-ar="الحضور">الحضور</span>';
            attendanceItem.addEventListener('click', handleMenuClick);

            if (sidebar.children.length > 0) {
                sidebar.appendChild(leaderboardItem);
                sidebar.appendChild(attendanceItem);
            }
        }
    }, 2000);
});

// Update loadPage function to handle new pages
const originalLoadPage = loadPage;
loadPage = function (pageName) {
    const mainContent = document.getElementById('mainContent');

    if (pageName === 'leaderboard') {
        mainContent.innerHTML = renderLeaderboardPage();
        return;
    }

    if (pageName === 'attendance') {
        mainContent.innerHTML = renderAttendancePage();
        return;
    }

    if (pageName === 'verify-cert') {
        mainContent.innerHTML = renderCertificateVerificationPage();
        return;
    }

    if (pageName === 'payments') {
        const isAr = AppState.currentLang === 'ar';
        if (AppState.currentProfile?.role === 'admin' || AppState.currentProfile?.role === 'staff') {
            renderPaymentsAdminPage();
        } else {
            mainContent.innerHTML = renderPaymentsPage();
        }
        return;
    }

    // Call original function for other pages
    originalLoadPage(pageName);
};

// ========================================
// Friends Page Functions
// ========================================
function renderFriendsPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'إدارة الأصدقاء' : 'Friends Management'}</h1>
            <p class="content-subtitle">${isAr ? 'ابحث عن أصدقاء جدد وادر طلبات الصداقة' : 'Find new friends and manage requests'}</p>
        </div>

        <div class="friends-page-header glass-card" style="padding: 1rem; margin-bottom: 2rem;">
            <div class="friends-tabs">
                <button class="friends-tab active" data-tab="my-friends">
                    ${isAr ? 'أصدقائي' : 'My Friends'}
                </button>
                <button class="friends-tab" data-tab="pending-requests">
                    ${isAr ? 'الطلبات' : 'Requests'}
                    <span id="friendRequestsBadge" class="badge">${AppState.pendingRequests?.length || 0}</span>
                </button>
                <button class="friends-tab" data-tab="find-friends">
                    ${isAr ? 'البحث عن أصدقاء' : 'Find Friends'}
                </button>
            </div>

            <div class="friends-search">
                <i class="fas fa-search"></i>
                <input type="text" id="userSearchInput" placeholder="${isAr ? 'ابحث عن مستخدمين بالاسم أو البريد...' : 'Search users by name or email...'}">
            </div>
        </div>

        <div id="friendsTabContent">
            <div id="friendsListContainer">
                <!-- Loaded via FriendsSystem.updateFriendsUI() -->
            </div>
        </div>
    `;
}

function setupFriendsPageEvents() {
    // Handle tab switching
    document.querySelectorAll('.friends-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            document.querySelectorAll('.friends-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const tabName = tab.getAttribute('data-tab');
            const container = document.getElementById('friendsTabContent');

            if (tabName === 'my-friends') {
                container.innerHTML = '<div id="friendsListContainer"></div>';
                FriendsSystem.updateFriendsUI();
            } else if (tabName === 'pending-requests') {
                container.innerHTML = '<div id="pendingRequestsContainer"></div>';
                FriendsSystem.updatePendingRequestsUI();
            } else if (tabName === 'find-friends') {
                container.innerHTML = '<div id="userSearchResults"></div>';
            }
        });
    });

    // Handle user search
    const searchInput = document.getElementById('userSearchInput');
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(async () => {
                const term = e.target.value.trim();
                const tab = document.querySelector('.friends-tab.active');

                if (tab && tab.getAttribute('data-tab') === 'find-friends') {
                    if (term.length >= 2) {
                        const results = await FriendsSystem.searchUsers(term);
                        FriendsSystem.renderSearchResults(results, 'userSearchResults');
                    } else {
                        const container = document.getElementById('userSearchResults');
                        if (container) container.innerHTML = '';
                    }
                }
            }, 500);
        });
    }

    // Initial load
    if (window.FriendsSystem) {
        FriendsSystem.updateFriendsUI();
    }
}

function getTimeAgo(date) {
    if (!date) return '';
    const now = new Date();
    const past = new Date(date);
    const diff = Math.floor((now - past) / 1000);

    const isAr = AppState.currentLang === 'ar';

    if (diff < 60) return isAr ? 'منذ قليل' : 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} ${isAr ? 'دقيقة' : 'm'}`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ${isAr ? 'ساعة' : 'h'}`;
    return past.toLocaleDateString(isAr ? 'ar-EG' : 'en-US');
}

function showNotification(message, type = 'info') {
    const toast = document.getElementById('notificationToast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = `notification-toast active ${type}`;

    setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

// Global exposure for event handlers
window.navigatePage = loadPage;
window.handleLogout = handleLogout;
window.fillLogin = fillLogin;
window.likePost = async (postId) => {
    const res = await SupabaseDB.likePost(postId);
    if (res.success) {
        loadPage('social');
    }
};

// ========================================
// Leaderboard Page
// ========================================
function renderLeaderboardPage() {
    const isAr = AppState.currentLang === 'ar';
    // Sort students by points
    const topStudents = [...AppState.students].sort((a, b) => b.points - a.points).slice(0, 10);

    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'لوحة الشرف' : 'Leaderboard'}</h1>
            <p class="content-subtitle">${isAr ? 'أفضل طلاب المبدعين العرب أداءً' : 'Top performing students of Arab Creators'}</p>
        </div>

        <div class="glass-card" style="padding: var(--spacing-lg);">
            <div class="leaderboard-container">
                ${topStudents.map((student, index) => {
        const rank = index + 1;
        const userName = isAr ? student.name : student.name_en || student.name;
        return `
                        <div class="leaderboard-item">
                            <div class="rank-badge ${rank <= 3 ? 'rank-' + rank : ''}">
                                ${rank <= 3 ? '<i class="fas fa-crown"></i>' : rank}
                            </div>
                            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=${student.avatar_color?.replace('#', '') || '6366f1'}&color=fff" 
                                 style="width: 50px; height: 50px; border-radius: 50%;">
                            <div class="leaderboard-info">
                                <div class="leaderboard-name">${userName}</div>
                                <div style="font-size: 0.85rem; color: var(--text-secondary);">${renderLevelBadge(student.level)}</div>
                            </div>
                            <div class="leaderboard-points">
                                ${student.points} <span style="font-size: 0.8rem; font-weight: 500;">pts</span>
                            </div>
                        </div>
                    `;
    }).join('')}
                ${topStudents.length === 0 ? `<p style="text-align: center;">${isAr ? 'لا يوجد بيانات حالياً' : 'No data available'}</p>` : ''}
            </div>
        </div>
    `;
}

// ========================================
// AI Tutor Logic (Professional Assistant)
// ========================================
let aiSubjectSession = {
    selectedSubject: null,
    subjectModes: {
        math: { ar: 'الرياضيات', en: 'Math' },
        physics: { ar: 'الفيزياء', en: 'Physics' },
        chemistry: { ar: 'الكيمياء', en: 'Chemistry' },
        biology: { ar: 'الأحياء', en: 'Biology' },
        programming: { ar: 'البرمجة', en: 'Programming' }
    }
};
function initAITutor() {
    const toggleBtn = document.getElementById('aiToggleBtn');
    const chatWindow = document.getElementById('aiChatWindow');
    const chatForm = document.getElementById('aiChatForm');
    const chatInput = document.getElementById('aiInput');
    const messagesContainer = document.getElementById('aiMessages');

    if (!toggleBtn) return;

    toggleBtn.addEventListener('click', () => {
        chatWindow.classList.toggle('active');
    });

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;

        // Add user message
        addAIMessage(text, 'user');
        chatInput.value = '';

        // Simulate AI thinking
        const thinkingId = 'thinking-' + Date.now();
        const thinkingDiv = document.createElement('div');
        thinkingDiv.id = thinkingId;
        thinkingDiv.className = 'msg msg-ai';
        thinkingDiv.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>';
        messagesContainer.appendChild(thinkingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        // Generate response
        setTimeout(() => {
            const thinkingEl = document.getElementById(thinkingId);
            if (thinkingEl) thinkingEl.remove();

            const response = getAIResponse(text);
            addAIMessage(response, 'ai');
        }, 1500);
    });
}

function addAIMessage(text, sender) {
    const messagesContainer = document.getElementById('aiMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `msg msg-${sender}`;
    msgDiv.textContent = text;
    messagesContainer.appendChild(msgDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function getAIResponse(input) {
    const isAr = AppState.currentLang === 'ar';
    const msg = input.toLowerCase();

    // Check for subject selection or change
    for (const [key, names] of Object.entries(aiSubjectSession.subjectModes)) {
        if (msg.includes(key) || msg.includes(names.ar) || msg.includes(names.en.toLowerCase())) {
            aiSubjectSession.selectedSubject = key;
            const subName = isAr ? names.ar : names.en;
            return isAr ?
                `ممتاز! لقد اخترت مذاكرة مادة "${subName}". أنا معلمك المحترف لهذه المادة. ما هو الموضوع الذي تريد البدء به حالياً؟` :
                `Excellent! You've chosen to study "${subName}". I am your professional tutor for this subject. What topic would you like to start with right now?`;
        }
    }

    // If no subject is selected yet
    if (!aiSubjectSession.selectedSubject) {
        return isAr ?
            'من فضلك، حدد المادة العلمية التي تريد مذاكرتها أولاً (رياضيات، فيزياء، كيمياء، أحياء، برمجة) لأتمكن من مساعدتك بشكل دقيق.' :
            'Please select the scientific subject you want to study first (Math, Physics, Chemistry, Biology, Programming) so I can assist you properly.';
    }

    const currentSub = aiSubjectSession.selectedSubject;
    const currentSubName = aiSubjectSession.subjectModes[currentSub][isAr ? 'ar' : 'en'];

    // General professional teacher responses based on input
    if (msg.includes('صعب') || msg.includes('difficult')) {
        return isAr ?
            `لا تقلق، مادة ${currentSubName} تحتاج فقط إلى الصبر والممارسة. دعنا نقسم الموضوع لأجزاء صغيرة. ما هو أول جزء يواجهك فيه صعوبة؟` :
            `Don't worry, ${currentSubName} just needs patience and practice. Let's break the topic into small parts. What is the first part you're struggling with?`;
    }

    if (msg.includes('اختبار') || msg.includes('مراجعة') || msg.includes('exam') || msg.includes('review')) {
        return isAr ?
            `رائع! الاستعداد للاختبار في ${currentSubName} يبدأ بفهم الأساسيات. هل تريد مني عمل اختبار سريع لك الآن؟` :
            `Great! Preparing for a ${currentSubName} exam starts with understanding the basics. Would you like me to give you a quick quiz now?`;
    }

    if (msg.includes('شكر') || msg.includes('thanks') || msg.includes('شكرا')) {
        return isAr ?
            `على الرحب والسعة! أنا دائماً هنا لمساعدتك في التفوق في مادة ${currentSubName}. هل هناك شيء آخر تود مذاكرته؟` :
            `You're welcome! I'm always here to help you excel in ${currentSubName}. Is there anything else you'd like to study?`;
    }

    return isAr ?
        `بصفتي خبير في مادة ${currentSubName}، أنصحك بقراءة الفصل الدراسي بتركيز ثم الرجوع إليّ بأي استفسار. أنا جاهز لشرح أي معادلات أو نظريات.` :
        `As an expert in ${currentSubName}, I advise you to read the chapter carefully and then come back to me with any inquiries. I am ready to explain any equations or theories.`;
}


// Add to DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    initAITutor();
});

// ========================================
// Quiz Page
// ========================================
function renderQuizPage() {
    const isAr = AppState.currentLang === 'ar';
    const quizData = {
        title: isAr ? 'اختبار أساسيات التصميم' : 'Design Basics Quiz',
        questions: [
            {
                q: isAr ? 'ما هو اللون الأساسي الذي يرمز للهدوء؟' : 'What is the primary color that represents calmness?',
                options: isAr ? ['الأحمر', 'الأزرق', 'الأصفر'] : ['Red', 'Blue', 'Yellow'],
                correct: 1
            },
            {
                q: isAr ? 'ما هي الأداة المستخدمة للرسم الحر في فوتوشوب؟' : 'Which tool is used for freehand drawing in Photoshop?',
                options: isAr ? ['أداة القلم', 'أداة الفرشاة', 'أداة النص'] : ['Pen Tool', 'Brush Tool', 'Text Tool'],
                correct: 1
            }
        ]
    };

    return `
        <div class="content-header">
            <h1 class="content-title">${quizData.title}</h1>
            <p class="content-subtitle">${isAr ? 'أجب على الأسئلة للحصول على نقاط إضافية' : 'Answer questions to earn extra points'}</p>
        </div>

        <div class="glass-card" style="padding: var(--spacing-lg);">
            <div id="quizContainer">
                ${quizData.questions.map((q, i) => `
                    <div class="quiz-question" style="margin-bottom: 30px;">
                        <h3 style="margin-bottom: 15px;">${i + 1}. ${q.q}</h3>
                        <div class="quiz-options" style="display: grid; gap: 10px;">
                            ${q.options.map((opt, oi) => `
                                <label class="quiz-option glass-card" style="padding: 15px; cursor: pointer; display: flex; align-items: center; gap: 10px;">
                                    <input type="radio" name="q${i}" value="${oi}">
                                    <span>${opt}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
                <button class="btn btn-primary" style="width: 100%;" onclick="submitQuiz()">
                    ${isAr ? 'إرسال الإجابات' : 'Submit Answers'}
                </button>
            </div>
        </div>
    `;
}

window.submitQuiz = () => {
    const isAr = AppState.currentLang === 'ar';
    showNotification(isAr ? 'تم استلام إجاباتك! ستحصل على النقاط بعد المراجعة.' : 'Answers received! You will get points after review.', 'success');
    loadPage('overview');
};

// ========================================
// Professional English Placement Test
// ========================================
let currentTestStep = 0;
let testUserAnswers = [];

const EnglishTestData = {
    title: { ar: 'اختبار تحديد المستوى AYTMS', en: 'AYTMS Placement Test' },
    university: 'American University of Management and Technology Sciences (AYTMS)',
    questions: [
        {
            q: "Select the correct sentence:",
            options: ["He go to school every day.", "He goes to school every day.", "He going to school every day.", "He gone to school every day."],
            correct: 1,
            category: 'Grammar'
        },
        {
            q: "If it ______ tomorrow, we will stay at home.",
            options: ["rains", "will rain", "rained", "is raining"],
            correct: 0,
            category: 'Conditionals'
        },
        {
            q: "She ______ in London for five years before she moved to New York.",
            options: ["has lived", "lives", "had lived", "is living"],
            correct: 2,
            category: 'Past Perfect'
        },
        {
            q: "The company ______ by a young entrepreneur in 2010.",
            options: ["founded", "was founded", "is founded", "has founded"],
            correct: 1,
            category: 'Passive Voice'
        },
        {
            q: "Which word means 'very small'?",
            options: ["Enormous", "Gigantic", "Minute", "Vast"],
            correct: 2,
            category: 'Vocabulary'
        },
        {
            q: "Which of these is used to describe a person who is very active and full of energy?",
            options: ["Lethargic", "Dynamic", "Passive", "Indifferent"],
            correct: 1,
            category: 'Vocabulary'
        },
        {
            q: "Choose the correct preposition: 'I graduated ______ university in 2022.'",
            options: ["at", "from", "of", "in"],
            correct: 1,
            category: 'Prepositions'
        },
        {
            q: "Translate the context: 'Despite the challenges, he persevered.' means:",
            options: ["استسلم بسهولة", "ثابر رغم التحديات", "تجنب المشاكل", "فشل في النهاية"],
            correct: 1,
            category: 'Comprehension'
        }
    ]
};

function renderEnglishTestPage() {
    const isAr = AppState.currentLang === 'ar';
    currentTestStep = 0;
    testUserAnswers = [];

    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'اختبار تحديد المستوى' : 'English Placement Test'}</h1>
            <p class="content-subtitle">${isAr ? 'احصل على شهادة معتمدة من AYTMS' : 'Get a certified certificate from AYTMS'}</p>
        </div>

        <div class="glass-card test-container" id="testMainArea">
            <div id="testStartSection" class="text-center" style="padding: 40px;">
                <i class="fas fa-university" style="font-size: 4rem; color: var(--gold-cert); margin-bottom: 20px;"></i>
                <h2>${EnglishTestData.university}</h2>
                <p style="margin: 20px 0; font-size: 1.1rem; opacity: 0.8;">
                    ${isAr ? 'هذا الاختبار مصمم لتقييم مهاراتك في اللغة الإنجليزية بدقة. يتكون من 8 أسئلة احترافية.' : 'This test is designed to accurately evaluate your English skills. It consists of 8 professional questions.'}
                </p>
                <button class="btn btn-primary btn-lg" onclick="startPlacementTest()">
                    ${isAr ? 'ابدأ الاختبار الآن' : 'Start Test Now'}
                </button>
            </div>
        </div>
    `;
}

window.startPlacementTest = () => {
    renderQuestion(0);
};

function renderQuestion(index) {
    const isAr = AppState.currentLang === 'ar';
    const q = EnglishTestData.questions[index];
    const progress = ((index + 1) / EnglishTestData.questions.length) * 100;

    const html = `
        <div class="test-progress">
            <div class="test-progress-bar" style="width: ${progress}%"></div>
        </div>
        <div class="question-box">
            <span class="badge badge-primary" style="margin-bottom: 10px;">${q.category}</span>
            <h2 style="margin-bottom: 25px;">${q.q}</h2>
            <div class="options-list">
                ${q.options.map((opt, i) => `
                    <div class="option-card" onclick="selectTestOption(${index}, ${i})">
                        <div class="option-indicator" style="width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--test-accent);"></div>
                        <span>${opt}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    document.getElementById('testMainArea').innerHTML = html;
}

window.selectTestOption = (qIndex, oIndex) => {
    testUserAnswers[qIndex] = oIndex;
    if (qIndex < EnglishTestData.questions.length - 1) {
        renderQuestion(qIndex + 1);
    } else {
        showTestResults();
    }
};

function showTestResults() {
    const isAr = AppState.currentLang === 'ar';
    let score = 0;
    EnglishTestData.questions.forEach((q, i) => {
        if (testUserAnswers[i] === q.correct) score++;
    });

    const percentage = (score / EnglishTestData.questions.length) * 100;
    let level = 'A1';
    if (percentage >= 90) level = 'C2';
    else if (percentage >= 80) level = 'C1';
    else if (percentage >= 65) level = 'B2';
    else if (percentage >= 50) level = 'B1';
    else if (percentage >= 30) level = 'A2';

    const html = `
        <div class="result-card">
            <div class="score-circle">
                <div style="font-size: 0.8rem; opacity: 0.8;">Score</div>
                <div>${percentage}%</div>
            </div>
            <h2>${isAr ? 'تهانينا!' : 'Congratulations!'}</h2>
            <p style="font-size: 1.2rem; margin-bottom: 30px;">
                ${isAr ? 'مستواك في اللغة الإنجليزية هو:' : 'Your English Level is:'} <strong>${level}</strong>
            </p>
            <div style="display: flex; gap: 15px; justify-content: center;">
                <button class="btn btn-primary" onclick="generateEnglishCertificate('${level}')">
                    <i class="fas fa-file-contract"></i> ${isAr ? 'استخراج الشهادة الرقمية' : 'Issue Digital Certificate'}
                </button>
                <button class="btn btn-secondary" onclick="loadPage('english-test')">
                    <i class="fas fa-redo"></i> ${isAr ? 'إعادة الاختبار' : 'Retake Test'}
                </button>
            </div>
        </div>
    `;
    document.getElementById('testMainArea').innerHTML = html;
}

window.generateEnglishCertificate = async (level) => {
    const isAr = AppState.currentLang === 'ar';
    const userName = isAr ? AppState.currentProfile?.name : AppState.currentProfile?.name_en || AppState.currentProfile?.name;
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const serial = `AYTMS-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 1000)}`;

    // Save to database
    if (AppState.currentUser) {
        await SupabaseDB.saveCertificate(AppState.currentUser.id, {
            serial_number: serial,
            test_type: 'english_placement',
            level: level,
            score: 0,
            university: 'AYTMS'
        });

        // Reward points
        await Gamification.rewardPoints(AppState.currentUser.id, 200, 'الحصول على شهادة تحديد المستوى', 'Obtained Placement Certificate');
    }

    const certHtml = `
        <div class="certificate-wrapper" id="certificateArea">
            <div class="certificate-card">
                <div class="cert-level-badge">
                    <div style="font-size: 0.7rem;">LEVEL</div>
                    <div class="cert-level-val">${level}</div>
                </div>
                
                <div class="cert-logo">
                    <i class="fas fa-university"></i>
                </div>
                <div class="cert-title">Certificate of Proficiency</div>
                <div class="cert-subtitle">English Language Placement Test</div>
                
                <p>This is to certify that</p>
                <div class="cert-recipient">${userName || (isAr ? 'مرشح' : 'Candidate')}</div>
                
                <p class="cert-text">
                    Has successfully completed the professional English Proficiency Assessment 
                    administered by the <strong>${EnglishTestData.university}</strong>.
                    As a result of their performance, the candidate is placed at the CEFR Level:
                </p>
                
                <div style="font-size: 2rem; font-weight: 800; color: var(--test-primary);">LEVEL ${level}</div>
                
                <div class="cert-footer">
                    <div class="cert-sig">
                        <div>Academic Director</div>
                        <div style="font-family: 'Great Vibes'; font-size: 1.5rem; margin-top: 5px;">Dr. Adam J. Smith</div>
                    </div>
                    <div class="cert-sig">
                        <div>Date Issued</div>
                        <div style="font-weight: 600; margin-top: 10px;">${dateStr}</div>
                    </div>
                </div>
                
                <div style="position: absolute; bottom: 20px; left: 40px; text-align: left; font-size: 0.8rem; opacity: 0.5;">
                    Serial: ${serial}
                </div>
                
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=https://arab-creators.xyz/verify?s=${serial}" class="cert-stamp" alt="QR Code">
            </div>
            
            <div style="margin-top: 30px; display: flex; gap: 15px;">
                <button class="btn btn-success" onclick="window.print()">
                    <i class="fas fa-download"></i> ${isAr ? 'تحميل كملف PDF / طباعة' : 'Download as PDF / Print'}
                </button>
                <button class="btn btn-secondary" onclick="loadPage('overview')">
                    ${isAr ? 'العودة للرئيسية' : 'Back to Dashboard'}
                </button>
            </div>
        </div>
    `;

    document.getElementById('mainContent').innerHTML = certHtml;
    showNotification(isAr ? 'تم إصدار الشهادة وحفظها في قاعدة البيانات' : 'Certificate issued and saved to database', 'success');
};

function renderCertificateVerificationPage() {
    const isAr = AppState.currentLang === 'ar';
    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'التحقق من الشهادات' : 'Certificate Verification'}</h1>
            <p class="content-subtitle">${isAr ? 'أدخل الرقم التسلسلي للتأكد من صحة الشهادة' : 'Enter serial number to verify certificate authenticity'}</p>
        </div>

        <div class="glass-card" style="max-width: 600px; margin: 0 auto; padding: 40px; text-align: center;">
            <i class="fas fa-user-check" style="font-size: 3rem; color: var(--accent-color); margin-bottom: 20px;"></i>
            <div class="form-group" style="margin-bottom: 20px;">
                <input type="text" id="certSerialInput" class="form-input" placeholder="${isAr ? 'مثال: AYTMS-12345678' : 'Ex: AYTMS-12345678'}" style="text-align: center; font-size: 1.2rem; height: 50px;">
            </div>
            <button class="btn btn-primary btn-lg" style="width: 100%;" onclick="verifyCertAction()">
                ${isAr ? 'بدء التحقق' : 'Start Verification'}
            </button>
            <div id="verifyResult" style="margin-top: 30px;"></div>
        </div>
    `;
}

window.verifyCertAction = async () => {
    const isAr = AppState.currentLang === 'ar';
    const serial = document.getElementById('certSerialInput').value.trim();
    if (!serial) return;

    const resultDiv = document.getElementById('verifyResult');
    resultDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

    const res = await SupabaseDB.verifyCertificate(serial);
    if (res.success) {
        const cert = res.data;
        resultDiv.innerHTML = `
            <div style="background: rgba(34, 197, 94, 0.1); border: 1px solid #22c55e; border-radius: 12px; padding: 20px; color: #22c55e;">
                <i class="fas fa-check-circle" style="font-size: 2rem; margin-bottom: 10px;"></i>
                <h3>${isAr ? 'شهادة صالحة ومعتمدة' : 'Valid & Certified Certificate'}</h3>
                <div style="text-align: left; margin-top: 15px; color: white; opacity: 0.9;">
                    <p><strong>${isAr ? 'اسم الطالب:' : 'Student Name:'}</strong> ${cert.student.name}</p>
                    <p><strong>${isAr ? 'المستوى:' : 'Level:'}</strong> ${cert.level}</p>
                    <p><strong>${isAr ? 'الجهة المانحة:' : 'Issuer:'}</strong> ${cert.university}</p>
                    <p><strong>${isAr ? 'تاريخ الإصدار:' : 'Issue Date:'}</strong> ${new Date(cert.issue_date).toLocaleDateString()}</p>
                </div>
            </div>
        `;
    } else {
        resultDiv.innerHTML = `
            <div style="background: rgba(239, 68, 68, 0.1); border: 1px solid #ef4444; border-radius: 12px; padding: 20px; color: #ef4444;">
                <i class="fas fa-times-circle" style="font-size: 2rem; margin-bottom: 10px;"></i>
                <h3>${isAr ? 'رقم تسلسلي غير صحيح' : 'Invalid Serial Number'}</h3>
                <p>${isAr ? 'لم نتمكن من العثور على أي شهادة بهذا الرقم.' : 'We could not find any certificate matching this number.'}</p>
            </div>
        `;
    }
};

async function renderPaymentsAdminPage() {
    const isAr = AppState.currentLang === 'ar';
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `<div class="text-center" style="padding: 100px;"><i class="fas fa-spinner fa-spin fa-3x"></i></div>`;

    const payments = await SupabaseDB.getAllPayments();

    mainContent.innerHTML = `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'إدارة المدفوعات والطلاب' : 'Payments & Student Management'}</h1>
            <p class="content-subtitle">${isAr ? 'متابعة الديون، المدفوعات، وتعديل بيانات الطلاب' : 'Track debts, payments, and edit student data'}</p>
        </div>

        <div class="glass-card">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>${isAr ? 'الطالب' : 'Student'}</th>
                        <th>${isAr ? 'الكورس' : 'Course'}</th>
                        <th>${isAr ? 'رقم الهاتف' : 'Phone'}</th>
                        <th>${isAr ? 'المبلغ الكلي' : 'Total'}</th>
                        <th>${isAr ? 'المدفوع (عربون)' : 'Paid (Deposit)'}</th>
                        <th>${isAr ? 'المتبقي' : 'Remaining'}</th>
                        <th>${isAr ? 'الإجراءات' : 'Actions'}</th>
                    </tr>
                </thead>
                <tbody>
                    ${payments.map(p => `
                        <tr>
                            <td>
                                <strong>${p.student.name}</strong><br>
                                <span style="font-size: 0.8rem; opacity: 0.7;">${p.student.email}</span>
                            </td>
                            <td>${p.course?.name || 'N/A'}</td>
                            <td>${p.student.phone || 'N/A'}</td>
                            <td>${p.total_amount}</td>
                            <td><span style="color: #22c55e;">${p.paid_amount}</span></td>
                            <td><span style="color: #ef4444; font-weight: bold;">${p.remaining_amount}</span></td>
                            <td>
                                <div style="display: flex; gap: 10px;">
                                    ${p.remaining_amount > 0 ? `
                                        <button class="btn btn-primary btn-sm" onclick="openPayRemainingModal('${p.id}', '${p.remaining_amount}')">
                                            <i class="fas fa-dollar-sign"></i> ${isAr ? 'سداد المتبقي' : 'Pay Balance'}
                                        </button>
                                    ` : `
                                        <span class="badge badge-success">${isAr ? 'مسدد بالكامل' : 'Paid in Full'}</span>
                                    `}
                                    <button class="btn btn-secondary btn-sm" onclick="openEditStudentModal('${p.student.id}')">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

window.openPayRemainingModal = (paymentId, remaining) => {
    const isAr = AppState.currentLang === 'ar';
    const amount = prompt(isAr ? `أدخل المبلغ المراد سداده حالياً (المتبقي: ${remaining}):` : `Enter amount to pay now (Remaining: ${remaining}):`, remaining);
    if (amount && !isNaN(amount)) {
        handlePayRemaining(paymentId, amount);
    }
};

async function handlePayRemaining(paymentId, amount) {
    const isAr = AppState.currentLang === 'ar';
    const res = await SupabaseDB.updatePaymentRemaining(paymentId, amount);
    if (res.success) {
        showNotification(isAr ? 'تم تحديث المبلغ والمدفوعات بنجاح' : 'Payment updated successfully', 'success');

        // Reward points for payment
        await Gamification.rewardPoints(res.data.student_id, 150, 'سداد مبالغ دراسية', 'Tuition payment');

        renderPaymentsAdminPage();
    } else {
        showNotification(res.error, 'danger');
    }
}

window.openEditStudentModal = async (studentId) => {
    const isAr = AppState.currentLang === 'ar';
    // Logic for editing student data manually
    const { data: student } = await supabase.from('profiles').select('*').eq('id', studentId).single();

    const newName = prompt(isAr ? "الاسم الجديد:" : "New Name:", student.name);
    const newPhone = prompt(isAr ? "رقم التليفون:" : "New Phone:", student.phone || "");

    if (newName !== null) {
        const res = await SupabaseDB.updateStudentProfile(studentId, {
            name: newName,
            phone: newPhone
        });
        if (res.success) {
            showNotification(isAr ? "تم تحديث البيانات" : "Data updated", "success");
            renderPaymentsAdminPage();
        }
    }
};

function initEnglishTest() { }

// ========================================
// 📊 Analytics & Digital ID Support
// ========================================
function initDashboardAnalytics() {
    const isAr = AppState.currentLang === 'ar';
    const ctx1 = document.getElementById('revenueChart')?.getContext('2d');
    if (ctx1) {
        new Chart(ctx1, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: isAr ? 'الإيرادات' : 'Revenue',
                    data: [1200, 1900, 3000, 5000, 4500, 6000],
                    borderColor: '#22c55e',
                    tension: 0.4,
                    fill: true,
                    backgroundColor: 'rgba(34, 197, 94, 0.1)'
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }

    const ctx2 = document.getElementById('distributionChart')?.getContext('2d');
    if (ctx2) {
        new Chart(ctx2, {
            type: 'doughnut',
            data: {
                labels: ['Web', 'Mobile', 'Design', 'AI'],
                datasets: [{
                    data: [40, 25, 20, 15],
                    backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ec4899']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
}

function renderDigitalID() {
    const isAr = AppState.currentLang === 'ar';
    const u = AppState.currentProfile || AppState.currentUser;
    const qrData = `https://arab-creators.xyz/verify?u=${u.id}`;

    return `
        <div class="content-header">
            <h1 class="content-title">${isAr ? 'بطاقة الهوية الرقمية' : 'Digital ID Card'}</h1>
            <p class="content-subtitle">${isAr ? 'هويتك الأكاديمية الرسمية في المنصة' : 'Your official academic identity on the platform'}</p>
        </div>

        <div class="id-card-container">
            <div class="id-card">
                <div class="id-card-header">
                    <div class="id-university">Arab Creators Academy</div>
                    <div style="font-size: 0.6rem; opacity: 0.8;">OFFICIAL MEMBER</div>
                </div>
                
                <div class="id-card-body">
                    <div class="id-photo">
                        <i class="fas fa-user-tie"></i>
                    </div>
                    <div class="id-details">
                        <h3>${isAr ? u.name : (u.name_en || u.name)}</h3>
                        <p>${isAr ? 'مستوى: ' : 'Level: '}${u.level || 'Beginner'}</p>
                        <p>ID: ${u.id.slice(0, 8)}</p>
                    </div>
                </div>
                
                <div class="id-card-footer">
                    <div>
                        <div style="font-size: 0.7rem; opacity: 0.7;">MEMBERSHIP SINCE</div>
                        <div style="font-weight: 600;">${new Date(u.created_at || Date.now()).getFullYear()}</div>
                    </div>
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=50x50&data=${qrData}" class="id-qr" alt="QR ID">
                </div>
            </div>
        </div>

        <div class="text-center" style="margin-top: 20px;">
            <button class="btn btn-primary" onclick="window.print()">
                <i class="fas fa-print"></i> ${isAr ? 'طباعة البطاقة' : 'Print ID Card'}
            </button>
        </div>
    `;
}
