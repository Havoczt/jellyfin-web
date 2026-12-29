// Phone dock: finger-following pill, trailing name bubble, live section switching
const HOME = 'M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z';
const HEART = 'M12 20s-8-4.6-8-10.4C4 6.9 6 5 8.4 5c1.6 0 2.9.9 3.6 2.2C12.7 5.9 14 5 15.6 5 18 5 20 6.9 20 9.6C20 15.4 12 20 12 20z';
const svg = (body, filled) => `<svg class="${filled ? 'on' : 'off'}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const shape = d => `<path d="${d}"/>`;
const lens = '<circle cx="10.5" cy="10.5" r="6"/>';
const handle = '<path fill="none" d="m15 15 5 5"/>';

const ITEMS = [
    { label: 'Home', href: '#/home', off: shape(HOME), on: shape(HOME) },
    { label: 'Search', href: '#/search', off: lens + handle, on: lens + handle },
    { label: 'Favourites', href: '#/home?tab=1', off: shape(HEART), on: shape(HEART) }
];
const LAST = ITEMS.length - 1;

const make = (tag, className, html = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.innerHTML = html;
    return node;
};

const dock = make('nav', 'dock');
const track = make('div', 'dock-track');
const pill = make('i', 'dock-pill');
const bubble = make('b', 'dock-name', '<span></span>');
bubble.ariaHidden = 'true';
const preview = make('div', 'dock-preview');
preview.ariaHidden = 'true';

const links = ITEMS.map(item => {
    const link = make('a', '', svg(item.off, false) + svg(item.on, true));
    link.href = item.href;
    link.ariaLabel = item.label;
    link.draggable = false;
    return link;
});
track.append(pill, ...links, bubble);
dock.append(track);
document.body.append(preview, dock);

// animated values: each eases towards its target every frame
const now = { pill: 0, name: 0, scale: 1, show: 0 };
const goal = { pill: 0, name: 0, scale: 1, show: 0 };
// time constants in ms: bigger means lazier
const LAG = { pill: 55, name: 105, scale: 70, show: 60 };

let frame;
let lastTime;

const paint = () => {
    const speed = Math.min(Math.abs(goal.pill - now.pill), 0.6);
    pill.style.transform = `translateX(${now.pill * 100}%) scale(${now.scale + speed * 0.3}, ${now.scale})`;
    bubble.style.transform = `translateX(${now.name * 100}%)`;
    const label = bubble.firstElementChild;
    label.style.opacity = now.show;
    label.style.transform = `translateY(${(1 - now.show) * 22}px) scale(${0.5 + now.show * 0.5})`;
    links.forEach((link, i) => {
        link.style.setProperty('--lit', Math.max(0, 1 - Math.abs(now.pill - i)));
    });
};

const step = time => {
    const dt = Math.min(time - (lastTime ?? time - 16), 50);
    lastTime = time;
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let moving = false;
    for (const key of Object.keys(now)) {
        const gap = goal[key] - now[key];
        if (instant || Math.abs(gap) < 0.001) {
            now[key] = goal[key];
        } else {
            now[key] += gap * (1 - Math.exp(-dt / LAG[key]));
            moving = true;
        }
    }
    paint();
    frame = moving ? requestAnimationFrame(step) : undefined;
};

const animate = () => {
    if (!frame) {
        lastTime = undefined;
        frame = requestAnimationFrame(step);
    }
};

const indexFromHash = () => {
    const hash = window.location.hash;
    if (hash.startsWith('#/search')) return 1;
    if (hash.startsWith('#/home')) return hash.includes('tab=1') ? 2 : 0;
    return -1;
};

const setName = index => {
    bubble.firstElementChild.textContent = ITEMS[index].label;
};

let dragging = false;
let hovered = 0;
let pushed = false;
let openTimer;
let hideTimer;
let swellTimer;

const open = index => {
    clearTimeout(openTimer);
    if (index === indexFromHash()) return;
    // one history entry per glide, however many sections it crosses
    if (pushed) {
        window.location.replace(ITEMS[index].href);
    } else {
        window.location.hash = ITEMS[index].href;
        pushed = true;
    }
};

const showPreview = index => {
    preview.innerHTML = svg(ITEMS[index].on, true);
    preview.classList.add('show');
    preview.firstElementChild.animate(
        [{ opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1 }],
        { duration: 260, easing: 'ease-out' }
    );
};

const slotAt = x => {
    const first = links[0].getBoundingClientRect();
    return Math.min(Math.max((x - first.left) / first.width - 0.5, 0), LAST);
};

const hover = index => {
    if (index === hovered) return;
    hovered = index;
    setName(index);
    showPreview(index);
    // open it underneath once the finger settles for a moment
    clearTimeout(openTimer);
    openTimer = setTimeout(() => open(index), 140);
};

dock.addEventListener('pointerdown', event => {
    dragging = true;
    pushed = false;
    dock.setPointerCapture(event.pointerId);
    clearTimeout(hideTimer);
    clearTimeout(swellTimer);
    hovered = Math.max(indexFromHash(), 0);
    setName(hovered);

    // dip first, then swell
    goal.scale = 0.78;
    swellTimer = setTimeout(() => {
        goal.scale = 1.1;
        animate();
    }, 110);
    goal.show = 1;
    goal.pill = goal.name = slotAt(event.clientX);
    hover(Math.round(goal.pill));
    animate();
});

dock.addEventListener('pointermove', event => {
    if (!dragging) return;
    goal.pill = goal.name = slotAt(event.clientX);
    hover(Math.round(goal.pill));
    animate();
});

const release = event => {
    if (!dragging) return;
    dragging = false;
    clearTimeout(swellTimer);
    const index = event.type === 'pointercancel' ? Math.max(indexFromHash(), 0) : hovered;
    goal.pill = goal.name = index;
    goal.scale = 1;
    open(index);
    hideTimer = setTimeout(() => {
        goal.show = 0;
        animate();
    }, 350);
    setTimeout(() => preview.classList.remove('show'), 180);
    animate();
};
dock.addEventListener('pointerup', release);
dock.addEventListener('pointercancel', release);

// taps are handled by the pointer events; keyboard still uses click
links.forEach(link => {
    link.addEventListener('click', event => {
        if (event.detail) event.preventDefault();
    });
});

// keep in step with navigation from elsewhere
let known = -2;
const sync = () => {
    const index = indexFromHash();
    if (dragging || index === known) return;
    const first = known === -2;
    known = index;
    pill.style.visibility = index < 0 ? 'hidden' : '';
    if (index < 0) {
        links.forEach(link => {
            link.style.setProperty('--lit', 0);
        });
        return;
    }
    goal.pill = goal.name = index;
    if (first) now.pill = now.name = index;
    animate();
};
sync();
setInterval(sync, 250);
