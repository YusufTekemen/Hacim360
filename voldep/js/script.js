/* ============================================
   VolDep - Depo Yönetim Sistemi
   Etkileşimli Özellikler
   ============================================ */

// ---------- Mobil Menü (Hamburger) ----------
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');

hamburger.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Menü linkine tıklanınca mobil menüyü kapat
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// ---------- Navbar Scroll Efekti ----------
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        navbar.style.boxShadow = '0 4px 24px rgba(15, 23, 42, 0.08)';
    } else {
        navbar.style.boxShadow = 'none';
    }
});

// ---------- Sayaç Animasyonu ----------
function animateCounter(element, target, duration = 2000) {
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // easeOutQuart easing fonksiyonu
        const eased = 1 - Math.pow(1 - progress, 4);
        const current = Math.floor(eased * target);

        element.textContent = current.toLocaleString('tr-TR');

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// ---------- Intersection Observer (Görünürlük Tespiti) ----------
const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const target = parseInt(entry.target.dataset.target);
            animateCounter(entry.target, target);
            counterObserver.unobserve(entry.target); // Bir kez çalışsın
        }
    });
}, { threshold: 0.5 });

// Tüm sayaçları gözlemle
document.querySelectorAll('[data-target]').forEach(el => {
    counterObserver.observe(el);
});

// ---------- Kaydırma Animasyonları (Reveal) ----------
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.1 });

// Özellik kartları, fiyat kartları ve yorum kartlarına animasyon ekle
document.querySelectorAll('.feature-card, .pricing-card, .testimonial-card, .step').forEach((card, index) => {
    card.classList.add('reveal');
    card.style.transitionDelay = `${(index % 3) * 0.1}s`;
    revealObserver.observe(card);
});

// ---------- İletişim Formu ----------
const contactForm = document.getElementById('contactForm');
const formSuccess = document.getElementById('formSuccess');

contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    // Form verilerini al
    const formData = new FormData(contactForm);
    const data = Object.fromEntries(formData);

    // Burada gerçek bir backend'e gönderim yapılabilir
    console.log('Form gönderildi:', data);

    // Başarı mesajını göster
    formSuccess.classList.add('show');

    // Formu temizle
    contactForm.reset();

    // 5 saniye sonra başarı mesajını gizle
    setTimeout(() => {
        formSuccess.classList.remove('show');
    }, 5000);
});

// ---------- Yumuşak Kaydırma (Smooth Scroll) ----------
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href !== '#') {
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        }
    });
});

// ---------- Konsol Mesajı ----------
console.log('%c📦 Hacim360 - Akıllı Depo & Hacim Yönetim Sistemi', 'font-size: 16px; font-weight: bold; color: #4f46e5;');
console.log('%cHacim360 sistemi başarıyla yüklendi!', 'color: #10b981;');