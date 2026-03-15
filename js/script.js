// ===== Navigation =====
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 50);
});

navToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    navToggle.classList.toggle('active');
});

// Close mobile menu on link click
navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        navToggle.classList.remove('active');
    });
});

// ===== Menu Tabs =====
const menuTabs = document.querySelectorAll('.menu-tab');
const menuItems = document.querySelectorAll('.menu-item');

function filterMenu(category) {
    menuItems.forEach(item => {
        if (category === 'all' || item.dataset.category === category) {
            item.style.display = '';
            item.style.opacity = '0';
            item.style.transform = 'translateY(10px)';
            setTimeout(() => {
                item.style.transition = 'opacity 0.4s, transform 0.4s';
                item.style.opacity = '1';
                item.style.transform = 'translateY(0)';
            }, 50);
        } else {
            item.style.display = 'none';
        }
    });
}

menuTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        menuTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        filterMenu(tab.dataset.category);
    });
});

// Show first category by default
filterMenu('entrees');

// ===== Set min date for reservation =====
const dateInput = document.getElementById('resDate');
if (dateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${yyyy}-${mm}-${dd}`;
}

// ===== Reservation Form =====
const reservationForm = document.getElementById('reservationForm');

reservationForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const data = {
        lastName: document.getElementById('resLastName').value.trim(),
        firstName: document.getElementById('resFirstName').value.trim(),
        email: document.getElementById('resEmail').value.trim(),
        phone: document.getElementById('resPhone').value.trim(),
        date: document.getElementById('resDate').value,
        time: document.getElementById('resTime').value,
        guests: parseInt(document.getElementById('resGuests').value),
        notes: document.getElementById('resNotes').value.trim()
    };

    // Check if it's Monday
    const selectedDate = new Date(data.date + 'T00:00:00');
    if (selectedDate.getDay() === 1) {
        alert('Désolé, le restaurant est fermé le lundi. Veuillez choisir un autre jour.');
        return;
    }

    const btn = reservationForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'ENVOI EN COURS...';
    btn.disabled = true;

    try {
        const res = await fetch('/api/reservations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!res.ok) throw new Error('Erreur serveur');

        const result = await res.json();

        const formattedDate = selectedDate.toLocaleDateString('fr-FR', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });

        document.getElementById('successMessage').innerHTML =
            `Votre table pour <strong>${data.guests} personne${data.guests > 1 ? 's' : ''}</strong> est réservée le <strong>${formattedDate}</strong> à <strong>${data.time}</strong>.<br><br>Un email de confirmation vous sera envoyé à <strong>${data.email}</strong>.`;

        document.getElementById('successModal').classList.add('active');
        reservationForm.reset();
    } catch (err) {
        alert('Une erreur est survenue. Veuillez réessayer ou nous appeler au 04 90 94 58 19.');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
});

// ===== Intersection Observer for animations =====
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.feature, .menu-item, .review-card, .about-content, .about-image').forEach(el => {
    el.classList.add('reveal');
    observer.observe(el);
});

// ===== Smooth scroll for anchor links =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            const offset = 80;
            const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
            window.scrollTo({ top, behavior: 'smooth' });
        }
    });
});
