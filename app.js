const loadingScreen = document.getElementById('loadingScreen');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
let progress = 0;

const loadingTimer = setInterval(() => {
  progress += 2;
  progressBar.style.width = progress + '%';

  if (progress < 30) progressText.textContent = 'Initializing...';
  else if (progress < 60) progressText.textContent = 'Loading Portfolio...';
  else if (progress < 90) progressText.textContent = 'Preparing Experience...';
  else if (progress < 100) progressText.textContent = 'Almost Ready...';
  else progressText.textContent = 'Welcome!';

  if (progress >= 100) {
    clearInterval(loadingTimer);
    setTimeout(() => loadingScreen.classList.add('hidden'), 500);
  }
}, 45);

const menuButton = document.getElementById('menuButton');
const navLinks = document.getElementById('navLinks');
menuButton.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  menuButton.textContent = navLinks.classList.contains('open') ? '✕' : '☰';
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navLinks.classList.remove('open');
  menuButton.textContent = '☰';
}));

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

document.getElementById('year').textContent = new Date().getFullYear();

const contactForm = document.getElementById('contactForm');
const submitButton = document.getElementById('submitButton');
const formStatus = document.getElementById('formStatus');

contactForm.addEventListener('submit', async event => {
  event.preventDefault();
  submitButton.disabled = true;
  submitButton.textContent = 'Sending...';
  formStatus.textContent = '';

  const formData = new FormData(contactForm);
  const payload = {
    from_name: formData.get('name'),
    from_email: formData.get('email'),
    subject: formData.get('subject'),
    message: formData.get('message'),
    to_name: 'Asif'
  };

  try {
    if (!window.emailjs) throw new Error('Email service unavailable');
    emailjs.init('VhQVnAvHfdfJX0OWm');
    await emailjs.send('service_9j92j0t', 'template_2zchbti', payload);
    formStatus.textContent = 'Message sent successfully!';
    formStatus.style.color = '#4ade80';
    contactForm.reset();
  } catch (error) {
    formStatus.textContent = 'Unable to send. Please email me directly.';
    formStatus.style.color = '#fb7185';
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Send Message ✉';
  }
});
