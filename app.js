const loadingScreen = document.getElementById('loadingScreen');
const progressTrack = document.getElementById('progressTrack');
const progressRing = document.getElementById('progressRing');
const progressValue = document.getElementById('progressValue');
const progressText = document.getElementById('progressText');
const loaderState = document.getElementById('loaderState');
const loaderPercent = document.getElementById('loaderPercent');
const heroCopyBlock = document.querySelector('.hero-copy-block');
const profileCard = document.querySelector('.profile-card');
const profileBadges = [...document.querySelectorAll('.profile-wrap .floating-badge')];
let progress = 0;

function startHeroOpening() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (heroCopyBlock) heroCopyBlock.classList.add('is-opening');
  if (!profileCard) return;

  const finishOpening = event => {
    if (event.target !== profileCard || event.animationName !== 'profile-card-opening') return;
    profileCard.removeEventListener('animationend', finishOpening);
    profileCard.classList.remove('is-opening');
    profileCard.classList.add('is-floating');
    profileBadges.forEach(badge => {
      badge.classList.remove('is-opening');
      badge.classList.add('is-floating');
      badge.style.removeProperty('--intro-delay');
    });
  };

  profileCard.addEventListener('animationend', finishOpening);
  profileCard.classList.add('is-opening');
  profileBadges.forEach((badge, index) => {
    badge.style.setProperty('--intro-delay', `${index * 130}ms`);
    badge.classList.add('is-opening');
  });
}

const loadingTimer = setInterval(() => {
  progress += 2;
  progressRing.style.strokeDashoffset = String(389.56 * (1 - progress / 100));
  progressTrack.setAttribute('aria-valuenow', String(progress));
  const formattedProgress = String(progress).padStart(2, '0') + '%';
  progressValue.textContent = formattedProgress;
  loaderPercent.textContent = formattedProgress;

  if (progress < 20) {
    loaderState.textContent = 'INITIALIZING';
    progressText.textContent = 'Initializing QA workspace...';
  } else if (progress < 40) {
    loaderState.textContent = 'LOADING ASSETS';
    progressText.textContent = 'Loading portfolio assets...';
  } else if (progress < 60) {
    loaderState.textContent = 'RESPONSIVE CHECK';
    progressText.textContent = 'Checking responsive layouts...';
  } else if (progress < 80) {
    loaderState.textContent = 'VALIDATING';
    progressText.textContent = 'Validating test flows...';
  } else if (progress < 100) {
    loaderState.textContent = 'PREPARING';
    progressText.textContent = 'Preparing experience...';
  } else {
    loaderState.textContent = 'READY';
    progressText.textContent = 'Welcome!';
  }

  if (progress >= 100) {
    clearInterval(loadingTimer);
    setTimeout(() => {
      loadingScreen.classList.add('hidden');
      startHeroOpening();
    }, 500);
  }
}, 45);

const menuButton = document.getElementById('menuButton');
const navLinks = document.getElementById('navLinks');
menuButton.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  const isOpen = navLinks.classList.contains('open');
  menuButton.textContent = isOpen ? '✕' : '☰';
  menuButton.setAttribute('aria-expanded', String(isOpen));
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navLinks.classList.remove('open');
  menuButton.textContent = '☰';
  menuButton.setAttribute('aria-expanded', 'false');
}));

const themeSwitcher = document.getElementById('themeSwitcher');
const themeToggle = document.getElementById('themeToggle');
const themeOptions = document.getElementById('themeOptions');
const themeOptionButtons = [...themeOptions.querySelectorAll('[data-accent-theme]')];

themeToggle.addEventListener('click', () => {
  const isExpanded = themeToggle.getAttribute('aria-expanded') === 'true';
  themeToggle.setAttribute('aria-expanded', String(!isExpanded));
  themeOptions.hidden = isExpanded;
});

themeOptionButtons.forEach(button => button.addEventListener('click', () => {
  document.documentElement.dataset.accentTheme = button.dataset.accentTheme;
  themeOptionButtons.forEach(option => {
    option.setAttribute('aria-pressed', String(option === button));
  });
  themeToggle.setAttribute('aria-label', `Choose portfolio color theme. Current theme: ${button.dataset.themeLabel}`);
  themeToggle.setAttribute('aria-expanded', 'false');
  themeOptions.hidden = true;
  themeToggle.focus();
  window.dispatchEvent(new CustomEvent('portfolio:themechange'));
}));

document.addEventListener('click', event => {
  if (event.target instanceof Node && !themeSwitcher.contains(event.target)) {
    themeToggle.setAttribute('aria-expanded', 'false');
    themeOptions.hidden = true;
  }
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || themeOptions.hidden) return;
  themeToggle.setAttribute('aria-expanded', 'false');
  themeOptions.hidden = true;
  themeToggle.focus();
});

const mainContent = document.getElementById('mainContent');
const projectDetailView = document.getElementById('projectDetailView');
const projectDetailContent = document.getElementById('projectDetailContent');
const projectDetailBack = document.getElementById('projectDetailBack');
const portfolioDocumentTitle = document.title;
let projectDetailsDocumentPromise = null;
let projectDetailsReturnScrollY = 0;
let projectDetailsTrigger = null;
let pendingPortfolioSectionId = null;
let projectDetailsNavigationPending = false;

function loadProjectDetailsDocument() {
  if (!projectDetailsDocumentPromise) {
    projectDetailsDocumentPromise = fetch('project-details.html')
      .then(response => {
        if (!response.ok) throw new Error(`Project details request failed with ${response.status}`);
        return response.text();
      })
      .then(markup => new DOMParser().parseFromString(markup, 'text/html'))
      .catch(error => {
        projectDetailsDocumentPromise = null;
        throw error;
      });
  }
  return projectDetailsDocumentPromise;
}

async function getProjectDetailArticle(id) {
  const detailsDocument = await loadProjectDetailsDocument();
  const article = detailsDocument.getElementById(id);
  if (!article || !article.classList.contains('project-detail')) {
    throw new Error(`Project details not found for "${id}"`);
  }
  return article;
}

function showProjectDetail(article, returnScrollY) {
  projectDetailsReturnScrollY = returnScrollY;
  const project = article.cloneNode(true);
  project.classList.add('reveal');
  projectDetailContent.replaceChildren(project);
  mainContent.classList.add('project-detail-active');
  document.body.classList.add('project-detail-active');
  document.title = `${article.querySelector('h1').textContent.trim()} | Project Details | Asif B.R`;
  window.scrollTo(0, 0);
  window.dispatchEvent(new CustomEvent('portfolio:contentchange', { detail: projectDetailView }));
  projectDetailBack.focus({ preventScroll: true });
}

async function openProjectDetail(destination, link) {
  const id = decodeURIComponent(destination.hash.slice(1));
  const article = await getProjectDetailArticle(id);
  const returnScrollY = window.scrollY;
  const previousState = history.state && typeof history.state === 'object' ? history.state : {};
  history.pushState({
    ...previousState,
    portfolioProjectDetail: { id, returnScrollY }
  }, '', destination.href);
  projectDetailsTrigger = link;
  showProjectDetail(article, returnScrollY);
}

function restoreProjectDetailFromHistory(detailState) {
  getProjectDetailArticle(detailState.id)
    .then(article => {
      projectDetailsTrigger = projectDetailsTrigger || [...document.querySelectorAll('.project-card a[href]')]
        .find(link => new URL(link.href, window.location.href).hash.slice(1) === detailState.id);
      showProjectDetail(article, Number.isFinite(detailState.returnScrollY)
        ? detailState.returnScrollY
        : projectDetailsReturnScrollY);
    })
    .catch(error => {
      console.error('Project details could not be restored in place:', error);
      window.location.assign(window.location.href);
    });
}

function closeProjectDetail() {
  if (!mainContent.classList.contains('project-detail-active')) return;

  window.dispatchEvent(new CustomEvent('portfolio:contentremove', { detail: projectDetailContent }));
  mainContent.classList.remove('project-detail-active');
  document.body.classList.remove('project-detail-active');
  projectDetailContent.replaceChildren();
  document.title = portfolioDocumentTitle;

  const targetId = pendingPortfolioSectionId;
  pendingPortfolioSectionId = null;
  const returnScrollY = projectDetailsReturnScrollY;
  window.requestAnimationFrame(() => {
    const target = targetId ? document.getElementById(targetId) : null;
    if (target) target.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo(0, returnScrollY);
    window.dispatchEvent(new CustomEvent('portfolio:contentchange', { detail: mainContent }));
  });

  if (projectDetailsTrigger) projectDetailsTrigger.focus({ preventScroll: true });
}

document.addEventListener('click', event => {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || link.target || link.hasAttribute('download')) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const destination = new URL(link.href, window.location.href);
  const detailsPath = new URL('project-details.html', window.location.href).pathname;
  if (destination.origin !== window.location.origin || destination.pathname !== detailsPath || !destination.hash) return;

  event.preventDefault();
  if (projectDetailsNavigationPending) return;
  projectDetailsNavigationPending = true;
  openProjectDetail(destination, link)
    .catch(error => {
      console.error('Project details could not be loaded in place; opening the details page instead:', error);
      window.location.assign(destination.href);
    })
    .finally(() => {
      projectDetailsNavigationPending = false;
    });
});

projectDetailBack.addEventListener('click', () => history.back());
window.addEventListener('popstate', event => {
  const detailState = event.state && event.state.portfolioProjectDetail;
  if (detailState && detailState.id) {
    restoreProjectDetailFromHistory(detailState);
    return;
  }
  closeProjectDetail();
});

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      event.preventDefault();
      if (mainContent.classList.contains('project-detail-active') && !projectDetailView.contains(target)) {
        pendingPortfolioSectionId = target.id;
        history.back();
        return;
      }
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

document.getElementById('year').textContent = new Date().getFullYear();

const backToTopButton = document.getElementById('backToTop');
const updateBackToTopVisibility = () => {
  backToTopButton.classList.toggle('is-visible', window.scrollY > 300);
};

window.addEventListener('scroll', updateBackToTopVisibility, { passive: true });
updateBackToTopVisibility();
backToTopButton.addEventListener('click', () => {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  window.scrollTo({ top: 0, behavior });
});

const contactModal = document.getElementById('contactModal');
const contactModalOpeners = [...document.querySelectorAll('[data-open-contact-modal]')];
const closeContactModal = document.getElementById('closeContactModal');
let lastContactModalOpener;

contactModalOpeners.forEach(opener => opener.addEventListener('click', () => {
  lastContactModalOpener = opener;
  contactModal.showModal();
}));
closeContactModal.addEventListener('click', () => contactModal.close());
contactModal.addEventListener('click', event => {
  if (event.target === contactModal) contactModal.close();
});
contactModal.addEventListener('close', () => {
  if (lastContactModalOpener) lastContactModalOpener.focus();
});

let emailJsInitialized = false;
let emailJsPromise = null;

function loadEmailJs() {
  if (window.emailjs) return Promise.resolve(window.emailjs);
  if (emailJsPromise) return emailJsPromise;

  emailJsPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
    script.async = true;
    script.onload = () => {
      if (!window.emailjs) {
        emailJsPromise = null;
        reject(new Error('EmailJS browser library unavailable'));
        return;
      }
      resolve(window.emailjs);
    };
    script.onerror = () => {
      emailJsPromise = null;
      reject(new Error('EmailJS browser library failed to load'));
    };
    document.head.appendChild(script);
  });

  return emailJsPromise;
}

document.querySelectorAll('[data-contact-form]').forEach(contactForm => {
  const submitButton = contactForm.querySelector('button[type="submit"]');
  const formStatus = contactForm.querySelector('[data-form-status]');

  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';
    formStatus.textContent = '';
    formStatus.style.color = '';

    const formData = new FormData(contactForm);
    const payload = {
      from_name: formData.get('name'),
      from_email: formData.get('email'),
      subject: formData.get('subject'),
      message: formData.get('message'),
      to_name: 'Asif',
      to_email: 'asifbr2000@gmail.com',
      reply_to: formData.get('email')
    };

    try {
      const emailjs = await loadEmailJs();
      if (!emailJsInitialized) {
        emailjs.init({ publicKey: 'VhQVnAvHfdfJX0OWm' });
        emailJsInitialized = true;
      }
      await emailjs.send('service_9j92j0t', 'template_2zchbti', payload);
      formStatus.textContent = 'Message sent successfully!';
      formStatus.style.color = '#4ade80';
      contactForm.reset();
    } catch (error) {
      console.error('Contact form could not send automatically:', error);
      const errorMessage = error && (error.text || error.message);
      const mailSubject = encodeURIComponent(payload.subject);
      const mailBody = encodeURIComponent(
        `Name: ${payload.from_name}\nEmail: ${payload.from_email}\n\n${payload.message}`
      );
      const mailto = `mailto:asifbr2000@gmail.com?subject=${mailSubject}&body=${mailBody}`;

      formStatus.textContent = errorMessage
        ? `Automatic sending failed: ${errorMessage}. `
        : 'Automatic sending failed. ';
      const fallbackLink = document.createElement('a');
      fallbackLink.href = mailto;
      fallbackLink.textContent = 'Open your email app to send this message.';
      formStatus.appendChild(fallbackLink);
      formStatus.style.color = '#fb7185';
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Send Message ✉';
    }
  });
});

const skillGraph = document.getElementById('skillGraph');
if (skillGraph) {
  const context = skillGraph.getContext('2d');
  if (context) {
    const readGraphRgb = property => {
      const channels = getComputedStyle(document.documentElement).getPropertyValue(property).trim().split(/\s+/);
      if (channels.length !== 3 || channels.some(channel => !/^\d+$/.test(channel))) {
        throw new Error(`Invalid graph color in ${property}`);
      }
      return channels.join(', ');
    };
    let graphPrimaryRgb = readGraphRgb('--primary-rgb');
    let graphSecondaryRgb = readGraphRgb('--secondary-rgb');
    const labels = [
      'Manual QA', 'Selenium', 'TestNG', 'API Testing', 'SQL', 'Java',
      'Functional', 'Agile', 'SDLC / STLC', 'Regression', 'UAT', 'Performance'
    ];
    const nodes = labels.map((label, index) => {
      const y = 1 - (2 * (index + 0.5)) / labels.length;
      const radius = Math.sqrt(1 - y * y);
      const angle = Math.PI * (3 - Math.sqrt(5)) * index;
      return { label, x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
    });
    const edges = [];
    nodes.forEach((node, index) => {
      nodes.slice(index + 1).forEach((other, offset) => {
        const similarity = node.x * other.x + node.y * other.y + node.z * other.z;
        if (similarity > 0.28) edges.push([index, index + offset + 1]);
      });
    });

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rotationToggle = document.getElementById('graphAutoRotate');
    const graphZoomOut = document.getElementById('graphZoomOut');
    const graphZoomIn = document.getElementById('graphZoomIn');
    const graphZoomValue = document.getElementById('graphZoomValue');
    const graphReset = document.getElementById('graphReset');
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let rotation = 0;
    let tiltRotation = 0.32;
    let zoomLevel = 1.15;
    let hasCustomZoom = false;
    let autoRotate = !reducedMotion;
    let lastFrameTime = 0;
    let animationFrame = null;
    let isVisible = false;
    let isDragging = false;
    let pointerMoved = false;
    let activePointerId = null;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let selectedNodeIndex = -1;
    let hoveredNodeIndex = -1;
    let projectedNodes = [];
    const skillGraphStatus = document.getElementById('skillGraphStatus');
    const skillButtons = document.querySelectorAll('.skills-graph-index [data-skill-index]');
    const defaultGraphStatus = 'Drag to rotate, select a node for details, or use the graph controls.';

    const getBaseGraphRadius = () => {
      const widthScale = width <= 360 ? 0.28 : width <= 400 ? 0.3 : width <= 500 ? 0.32 : 0.36;
      return Math.min(width * widthScale, height * 0.37, 240);
    };
    const getFitZoom = () => {
      const baseRadius = getBaseGraphRadius();
      if (!baseRadius) return 1;
      const perspectiveScale = 1.05;
      const horizontalMargin = Math.min(58, width * 0.25);
      const verticalMargin = 24;
      return Math.max(0.8, Math.min(
        1.8,
        (width / 2 - horizontalMargin) / (baseRadius * perspectiveScale),
        (height / 2 - verticalMargin) / (baseRadius * perspectiveScale)
      ));
    };

    const getDefaultZoom = () => Math.min(width < 760 ? 1 : 1.15, getMaxZoom());

    const getMaxZoom = () => {
      let widthLimit = 1.8;
      if (width <= 400) widthLimit = 1.2;
      else if (width < 500) widthLimit = 1.2;
      else if (width < 760) widthLimit = 1.3;
      else if (width < 980) widthLimit = 1.5;
      return Math.max(1, Math.min(widthLimit, getFitZoom()));
    };

    const updateGraphControls = () => {
      rotationToggle.setAttribute('aria-pressed', String(autoRotate));
      graphZoomValue.textContent = `${Math.round(zoomLevel * 100)}%`;
      graphZoomOut.disabled = zoomLevel <= 0.8;
      graphZoomIn.disabled = zoomLevel >= getMaxZoom();
    };
    updateGraphControls();

    const resizeSkillGraph = () => {
      const bounds = skillGraph.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      zoomLevel = hasCustomZoom ? Math.min(zoomLevel, getMaxZoom()) : getDefaultZoom();
      updateGraphControls();
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      skillGraph.width = Math.round(width * pixelRatio);
      skillGraph.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      drawSkillGraph();
    };

    const drawSkillGraph = () => {
      if (!width || !height) return;
      context.clearRect(0, 0, width, height);
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = getBaseGraphRadius() * zoomLevel;
      const spin = rotation;
      projectedNodes = nodes.map((node, index) => {
        const x = node.x * Math.cos(spin) - node.z * Math.sin(spin);
        const z = node.x * Math.sin(spin) + node.z * Math.cos(spin);
        const y = node.y * Math.cos(tiltRotation) - z * Math.sin(tiltRotation);
        const depth = node.y * Math.sin(tiltRotation) + z * Math.cos(tiltRotation);
        const perspective = (radius * 2.2) / (3.1 - depth);
        return {
          x: centerX + x * perspective,
          y: centerY + y * perspective,
          depth,
          index,
          label: node.label
        };
      });

      context.save();
      context.strokeStyle = `rgba(${graphPrimaryRgb}, 0.12)`;
      context.lineWidth = 1;
      context.beginPath();
      context.ellipse(centerX, centerY, radius * 1.02, radius * 0.42, 0, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.ellipse(centerX, centerY, radius * 0.48, radius * 1.02, -0.5, 0, Math.PI * 2);
      context.stroke();

      edges.forEach(([start, end]) => {
        const first = projectedNodes[start];
        const second = projectedNodes[end];
        const depth = (first.depth + second.depth) / 2;
        context.beginPath();
        context.moveTo(first.x, first.y);
        context.lineTo(second.x, second.y);
        context.strokeStyle = `rgba(${graphSecondaryRgb}, ${0.08 + ((depth + 1) / 2) * 0.3})`;
        context.stroke();
      });

      projectedNodes
        .slice()
        .sort((first, second) => first.depth - second.depth)
        .forEach(point => {
          const isFront = point.depth > 0.05;
          const isActive = point.index === selectedNodeIndex || point.index === hoveredNodeIndex;
          context.beginPath();
          context.arc(point.x, point.y, isActive ? 6 : isFront ? 4 : 3, 0, Math.PI * 2);
          context.fillStyle = `rgb(${isActive || isFront ? graphPrimaryRgb : graphSecondaryRgb})`;
          context.shadowColor = `rgb(${isActive || isFront ? graphPrimaryRgb : graphSecondaryRgb})`;
          context.shadowBlur = isActive ? 20 : isFront ? 12 : 4;
          context.fill();
          context.shadowBlur = 0;
          if (isActive) {
            context.beginPath();
            context.arc(point.x, point.y, 12, 0, Math.PI * 2);
            context.strokeStyle = `rgba(${graphPrimaryRgb}, 0.65)`;
            context.lineWidth = 1;
            context.stroke();
          }
          context.fillStyle = isActive || isFront ? '#f4f4ed' : 'rgba(154, 171, 186, 0.55)';
          context.font = '10px "JetBrains Mono", monospace';
          context.textAlign = point.x > centerX ? 'left' : 'right';
          context.textBaseline = 'middle';
          context.fillText(point.label, point.x + (point.x > centerX ? 8 : -8), point.y);
        });
      context.restore();
    };

    window.addEventListener('portfolio:themechange', () => {
      graphPrimaryRgb = readGraphRgb('--primary-rgb');
      graphSecondaryRgb = readGraphRgb('--secondary-rgb');
      drawSkillGraph();
    });

    const nearestSkillNode = event => {
        const bounds = skillGraph.getBoundingClientRect();
        const pointerX = event.clientX - bounds.left;
        const pointerY = event.clientY - bounds.top;
        let nearestIndex = -1;
        let nearestDistance = 30;
        projectedNodes.forEach(point => {
          const distance = Math.hypot(point.x - pointerX, point.y - pointerY);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestIndex = point.index;
          }
        });
        return nearestIndex;
    };

    const selectSkillNode = index => {
        selectedNodeIndex = selectedNodeIndex === index ? -1 : index;
        skillButtons.forEach(button => {
          button.setAttribute('aria-pressed', String(Number(button.dataset.skillIndex) === selectedNodeIndex));
        });
        skillGraphStatus.textContent = selectedNodeIndex === -1
          ? defaultGraphStatus
          : `Selected skill: ${labels[selectedNodeIndex]}. Drag the graph to rotate it.`;
        drawSkillGraph();
    };

    rotationToggle.addEventListener('click', () => {
        autoRotate = !autoRotate;
        updateGraphControls();
        if (autoRotate) {
          skillGraphStatus.textContent = 'Auto-rotation resumed. Drag to rotate or select a skill.';
          startSkillGraph();
        } else {
          if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
          animationFrame = null;
          skillGraphStatus.textContent = 'Auto-rotation paused. Drag to rotate or select a skill.';
          drawSkillGraph();
        }
    });

    graphZoomOut.addEventListener('click', () => {
        hasCustomZoom = true;
        zoomLevel = Math.max(0.8, Math.round((zoomLevel - 0.1) * 10) / 10);
        updateGraphControls();
        drawSkillGraph();
    });

    graphZoomIn.addEventListener('click', () => {
        hasCustomZoom = true;
        zoomLevel = Math.min(getMaxZoom(), Math.round((zoomLevel + 0.1) * 10) / 10);
        updateGraphControls();
        drawSkillGraph();
    });

    graphReset.addEventListener('click', () => {
        rotation = 0;
        tiltRotation = 0.32;
        hasCustomZoom = false;
        zoomLevel = getDefaultZoom();
        selectedNodeIndex = -1;
        hoveredNodeIndex = -1;
        skillButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
        skillGraphStatus.textContent = defaultGraphStatus;
        updateGraphControls();
        drawSkillGraph();
    });

    skillGraph.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        isDragging = true;
        pointerMoved = false;
        activePointerId = event.pointerId;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        skillGraph.setPointerCapture(event.pointerId);
        skillGraph.classList.add('is-dragging');
    });

    skillGraph.addEventListener('pointermove', event => {
        if (isDragging && event.pointerId === activePointerId) {
          const deltaX = event.clientX - lastPointerX;
          const deltaY = event.clientY - lastPointerY;
          if (Math.abs(deltaX) + Math.abs(deltaY) > 2) pointerMoved = true;
          rotation += deltaX * 0.008;
          tiltRotation = Math.max(-1.1, Math.min(1.1, tiltRotation + deltaY * 0.006));
          lastPointerX = event.clientX;
          lastPointerY = event.clientY;
          drawSkillGraph();
          return;
        }

        const nextHoveredIndex = nearestSkillNode(event);
        if (nextHoveredIndex !== hoveredNodeIndex) {
          hoveredNodeIndex = nextHoveredIndex;
          skillGraph.style.cursor = hoveredNodeIndex === -1 ? 'grab' : 'pointer';
          if (hoveredNodeIndex !== -1) {
            skillGraphStatus.textContent = `Skill: ${labels[hoveredNodeIndex]}. Click to pin it.`;
          } else {
            skillGraphStatus.textContent = selectedNodeIndex === -1
              ? defaultGraphStatus
              : `Selected skill: ${labels[selectedNodeIndex]}. Drag the graph to rotate it.`;
          }
          drawSkillGraph();
        }
    });

    const finishSkillGraphDrag = event => {
        if (!isDragging || event.pointerId !== activePointerId) return;
        const clickedNodeIndex = pointerMoved ? -1 : nearestSkillNode(event);
        isDragging = false;
        activePointerId = null;
        skillGraph.classList.remove('is-dragging');
        skillGraph.style.cursor = 'grab';
        if (skillGraph.hasPointerCapture(event.pointerId)) {
          skillGraph.releasePointerCapture(event.pointerId);
        }
        if (clickedNodeIndex !== -1) selectSkillNode(clickedNodeIndex);
    };

    skillGraph.addEventListener('pointerup', finishSkillGraphDrag);
    skillGraph.addEventListener('pointercancel', event => {
        if (isDragging && event.pointerId === activePointerId) {
          isDragging = false;
          activePointerId = null;
          skillGraph.classList.remove('is-dragging');
          skillGraph.style.cursor = 'grab';
        }
    });
    skillGraph.addEventListener('pointerleave', () => {
        if (!isDragging) {
          hoveredNodeIndex = -1;
          skillGraph.style.cursor = 'grab';
          if (selectedNodeIndex === -1) skillGraphStatus.textContent = defaultGraphStatus;
          drawSkillGraph();
        }
    });
    skillButtons.forEach(button => {
        button.addEventListener('click', () => {
          const index = Number(button.dataset.skillIndex);
          if (Number.isInteger(index) && index >= 0 && index < labels.length) {
            hoveredNodeIndex = -1;
            selectSkillNode(index);
          }
        });
    });

    const animateSkillGraph = timestamp => {
      if (!isVisible || !autoRotate) {
        animationFrame = null;
        return;
      }
        if (!isDragging && lastFrameTime) rotation += Math.min(timestamp - lastFrameTime, 50) * 0.00022;
      lastFrameTime = timestamp;
      drawSkillGraph();
      animationFrame = window.requestAnimationFrame(animateSkillGraph);
    };

    const startSkillGraph = () => {
      if (isVisible && autoRotate && animationFrame === null) {
        lastFrameTime = 0;
        animationFrame = window.requestAnimationFrame(animateSkillGraph);
      }
    };

    const graphVisibilityObserver = new IntersectionObserver(entries => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) {
        drawSkillGraph();
        startSkillGraph();
      } else if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(resizeSkillGraph).observe(skillGraph);
    } else {
      window.addEventListener('resize', resizeSkillGraph);
      resizeSkillGraph();
    }
    graphVisibilityObserver.observe(skillGraph);
  }
}
