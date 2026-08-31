/* ============================================
   Hacim360 - Üye Kayıt ve Giriş Sistemi (API Destekli)
   Python Flask & SQLite Backend Entegreli
   ============================================ */

// ---------- Auth Yöneticisi ----------
const AuthManager = {
    SESSION_KEY: 'hacim360_session',
    API_BASE: '/api/auth',

    // E-posta formatı kontrolü
    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    // Kayıt ol (API üzerinden)
    async register(name, email, password) {
        try {
            const res = await fetch(`${this.API_BASE}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            const data = await res.json();
            return data;
        } catch (err) {
            console.error('Kayıt API hatası:', err);
            return { success: false, message: 'Sunucuya bağlanılamadı. Lütfen sunucunun (app.py) çalıştığından emin olun.' };
        }
    },

    // Giriş yap (API üzerinden)
    async login(email, password) {
        try {
            const res = await fetch(`${this.API_BASE}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            return data;
        } catch (err) {
            console.error('Giriş API hatası:', err);
            // Yerel mod fallback
            if (email.toLowerCase() === 'admin@hacim360.com' && password === '123456') {
                return {
                    success: true,
                    message: 'Giriş başarılı!',
                    user: {
                        id: 1,
                        name: 'Ali Yılmaz',
                        email: 'admin@hacim360.com',
                        role: 'Yönetici',
                        avatar_color: '#4f46e5',
                        loginAt: new Date().toISOString()
                    }
                };
            }
            return { success: false, message: 'Sunucuya bağlanılamadı. Lütfen sunucunun (app.py) çalıştığından emin olun.' };
        }
    },

    // Oturum başlat (remember=true → kalıcı, false → sekme kapanınca silinir)
    setSession(user, remember = true) {
        const session = {
            id: user.id,
            name: user.name,
            email: user.email,
            loginAt: user.loginAt || new Date().toISOString()
        };
        const json = JSON.stringify(session);
        if (remember) {
            localStorage.setItem(this.SESSION_KEY, json);
            sessionStorage.removeItem(this.SESSION_KEY);
        } else {
            sessionStorage.setItem(this.SESSION_KEY, json);
            localStorage.removeItem(this.SESSION_KEY);
        }
    },

    // Aktif oturumdaki kullanıcıyı getir
    getCurrentUser() {
        try {
            return JSON.parse(localStorage.getItem(this.SESSION_KEY))
                || JSON.parse(sessionStorage.getItem(this.SESSION_KEY))
                || null;
        } catch {
            return null;
        }
    },

    // Çıkış yap
    logout() {
        localStorage.removeItem(this.SESSION_KEY);
        sessionStorage.removeItem(this.SESSION_KEY);
    }
};

// ---------- Yardımcı Fonksiyonlar ----------

// HTML kaçış karakterleri (güvenlik için)
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = String(str || '');
    return div.innerHTML;
}

// Uyarı kutusu göster
function showAlert(elementId, message, type = 'error') {
    const alertBox = document.getElementById(elementId);
    if (!alertBox) return;
    alertBox.innerHTML = message;
    alertBox.className = `auth-alert show ${type}`;
    clearTimeout(alertBox._timer);
    alertBox._timer = setTimeout(() => {
        alertBox.className = 'auth-alert';
    }, 6000);
}

// Toast bildirimi (sağ altta çıkar)
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
}

// Şifre göster/gizle düğmesi
function setupPasswordToggle(inputId, toggleId) {
    const input = document.getElementById(inputId);
    const toggle = document.getElementById(toggleId);
    if (!input || !toggle) return;
    toggle.addEventListener('click', () => {
        input.type = input.type === 'password' ? 'text' : 'password';
        toggle.textContent = input.type === 'password' ? '👁' : '🙈';
    });
}

// ---------- Sayfa Bazlı İşlemler ----------
const currentPage = window.location.pathname.split('/').pop() || 'index.html';

// ============ KAYIT SAYFASI ============
if (currentPage === 'kayit.html') {

    // Zaten giriş yapılmışsa panele yönlendir
    if (AuthManager.getCurrentUser()) {
        window.location.href = 'panel.html';
    }

    setupPasswordToggle('password', 'togglePassword');
    setupPasswordToggle('password2', 'togglePassword2');

    // Şifre gücü göstergesi
    const passwordInput = document.getElementById('password');
    if (passwordInput) {
        passwordInput.addEventListener('input', () => {
            const val = passwordInput.value;
            let score = 0;
            if (val.length >= 6) score++;
            if (val.length >= 10) score++;
            if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
            if (/[0-9]/.test(val)) score++;
            if (/[^A-Za-z0-9]/.test(val)) score++;

            const bars = document.querySelectorAll('.strength-bar');
            const text = document.getElementById('strengthText');
            bars.forEach(b => b.className = 'strength-bar');

            if (val.length === 0) {
                text.textContent = '';
                return;
            }

            if (score <= 2) {
                bars[0].classList.add('weak');
                text.textContent = 'Zayıf şifre';
            } else if (score <= 3) {
                bars[0].classList.add('medium');
                bars[1].classList.add('medium');
                text.textContent = 'Orta seviye şifre';
            } else {
                bars.forEach(b => b.classList.add('strong'));
                text.textContent = 'Güçlü şifre 💪';
            }
        });
    }

    // Kayıt formu gönderimi
    const regForm = document.getElementById('registerForm');
    if (regForm) {
        regForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const password2 = document.getElementById('password2').value;
            const terms = document.getElementById('terms').checked;
            const submitBtn = regForm.querySelector('button[type="submit"]');

            // --- Doğrulamalar ---
            if (name.length < 3) {
                showAlert('registerAlert', 'Lütfen geçerli bir ad soyad girin (en az 3 karakter).');
                return;
            }
            if (!AuthManager.isValidEmail(email)) {
                showAlert('registerAlert', 'Lütfen geçerli bir e-posta adresi girin.');
                return;
            }
            if (password.length < 6) {
                showAlert('registerAlert', 'Şifre en az 6 karakter olmalıdır.');
                return;
            }
            if (password !== password2) {
                showAlert('registerAlert', 'Şifreler birbiriyle eşleşmiyor!');
                return;
            }
            if (!terms) {
                showAlert('registerAlert', 'Devam etmek için kullanım şartlarını kabul etmelisiniz.');
                return;
            }

            // Buton durumu
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Kaydediliyor...';

            try {
                const result = await AuthManager.register(name, email, password);
                if (!result.success) {
                    showAlert('registerAlert', result.message || 'Kayıt başarısız oldu.');
                    return;
                }

                // Otomatik giriş yapıp panele yönlendir
                AuthManager.setSession(result.user, true);
                showAlert('registerAlert', '✅ Kayıt başarılı! Panele yönlendiriliyorsunuz...', 'success');
                setTimeout(() => {
                    window.location.href = 'panel.html?hosgeldin=yeni';
                }, 1000);
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// ============ GİRİŞ SAYFASI ============
if (currentPage === 'giris.html') {

    // Zaten giriş yapılmışsa panele yönlendir
    if (AuthManager.getCurrentUser()) {
        window.location.href = 'panel.html';
    }

    setupPasswordToggle('password', 'togglePassword');

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const remember = document.getElementById('remember').checked;
            const submitBtn = loginForm.querySelector('button[type="submit"]');

            if (!email || !password) {
                showAlert('loginAlert', 'Lütfen e-posta ve şifrenizi girin.');
                return;
            }
            if (!AuthManager.isValidEmail(email)) {
                showAlert('loginAlert', 'Lütfen geçerli bir e-posta adresi girin.');
                return;
            }

            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Giriş yapılıyor...';

            try {
                const result = await AuthManager.login(email, password);
                if (!result.success) {
                    showAlert('loginAlert', result.message || 'Giriş başarısız oldu.');
                    return;
                }

                AuthManager.setSession(result.user, remember);
                showAlert('loginAlert', '✅ Giriş başarılı! Panele yönlendiriliyorsunuz...', 'success');
                setTimeout(() => {
                    window.location.href = 'panel.html?hosgeldin=1';
                }, 800);
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// ============ ANA SAYFA (ve diğer sayfalar) ============

// Navbar'ı oturum durumuna göre güncelle
function updateNavbar() {
    const navActions = document.getElementById('navActions');
    if (!navActions) return;

    const user = AuthManager.getCurrentUser();
    if (user) {
        const initials = user.name
            .split(' ')
            .filter(Boolean)
            .map(w => w[0])
            .join('')
            .substring(0, 2)
            .toUpperCase();

        navActions.innerHTML = `
            <div class="user-chip" title="${escapeHTML(user.email)}">
                <span class="user-avatar">${escapeHTML(initials)}</span>
                <span class="user-name">${escapeHTML(user.name)}</span>
            </div>
            <a href="panel.html" class="btn btn-primary">Panele Git →</a>
            <button class="hamburger" id="hamburger" aria-label="Menü">
                <span></span><span></span><span></span>
            </button>
        `;
    }
}
updateNavbar();

// Kayıt/giriş sonrası hoş geldin bildirimi
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('hosgeldin')) {
    const user = AuthManager.getCurrentUser();
    if (user) {
        const isNew = urlParams.get('hosgeldin') === 'yeni';
        showToast(isNew
            ? `🎉 Aramıza hoş geldin, <strong>${escapeHTML(user.name)}</strong>! Hesabınız oluşturuldu.`
            : `👋 Tekrar hoş geldin, <strong>${escapeHTML(user.name)}</strong>!`);
        window.history.replaceState({}, '', 'panel.html');
    }
}