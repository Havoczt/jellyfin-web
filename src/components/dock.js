// Floating bottom navigation for phones: a sliding pill and a brief name bubble
const ITEMS = [
    ['home', 'Home', '#/home'],
    ['search', 'Search', '#/search'],
    ['favorite', 'Favourites', '#/home?tab=1']
];
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const dock = document.createElement('nav');
dock.className = 'dock';
const pill = document.createElement('i');
pill.className = 'dock-pill';
dock.append(pill);
// one shared bubble that moves slower than the pill, so it trails on quick taps
const bubble = document.createElement('b');
bubble.className = 'dock-name';
bubble.ariaHidden = 'true';
const bubbleText = document.createElement('span');
bubble.append(bubbleText);
dock.append(bubble);
let hideTimer;

const links = ITEMS.map(([icon, label, href]) => {
    const link = document.createElement('a');
    link.href = href;
    link.ariaLabel = label;
    link.innerHTML = `<span class="material-icons ${icon}" aria-hidden="true"></span>`;
    dock.append(link);
    return link;
});
document.body.append(dock);

let current = -1;

const indexFromHash = () => {
    const hash = window.location.hash;
    if (hash.startsWith('#/search')) return 1;
    if (hash.startsWith('#/home')) return hash.includes('tab=1') ? 2 : 0;
    return -1;
};

function select(index, from) {
    if (dragging || index === current) return;
    const previous = from ?? current;
    current = index;
    links.forEach((link, i) => {
        link.classList.toggle('selected', i === index);
    });
    pill.style.opacity = index < 0 ? '0' : '1';
    if (index < 0) return;

    pill.style.translate = `${index * 100}% 0`;
    bubble.style.translate = `${index * 100}% 0`;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
        bubble.classList.remove('show');
    }, 1100);
    if (previous < 0 || previous === index || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    pill.animate([{ scale: '1 1' }, { scale: '1.5 0.85' }, { scale: '1 1' }], { duration: 450, easing: EASE });
    bubbleText.textContent = ITEMS[index][1];
    bubble.classList.add('show');

    // slide the new page in from the side you moved towards
    const offset = index > previous ? '40px' : '-40px';
    setTimeout(() => {
        document.querySelectorAll('.mainAnimatedPage:not(.hide)').forEach(page => {
            page.animate([{ opacity: 0, translate: `${offset} 0` }, { opacity: 1, translate: '0 0' }], { duration: 400, easing: EASE });
        });
    }, 60);
}

// position of the finger in slots (0 to 2)
const slotAt = x => {
    const first = links[0].getBoundingClientRect();
    const slot = (x - first.left) / first.width - 0.5;
    return Math.min(Math.max(slot, 0), ITEMS.length - 1);
};

let dragging = false;

const follow = event => {
    const slot = slotAt(event.clientX);
    pill.style.translate = `${slot * 100}% 0`;
    bubble.style.translate = `${slot * 100}% 0`;
    bubbleText.textContent = ITEMS[Math.round(slot)][1];
    bubble.classList.add('show');
    links.forEach((link, i) => {
        link.classList.toggle('selected', i === Math.round(slot));
    });
};

dock.addEventListener('pointerdown', event => {
    dragging = true;
    clearTimeout(hideTimer);
    dock.setPointerCapture(event.pointerId);
    dock.classList.add('dragging');
    pill.style.opacity = '1';
    follow(event);
});

dock.addEventListener('pointermove', event => {
    if (dragging) follow(event);
});

const release = event => {
    if (!dragging) return;
    dragging = false;
    dock.classList.remove('dragging');
    const index = event.type === 'pointercancel' ? indexFromHash() : Math.round(slotAt(event.clientX));
    // force select() to redraw, even if the finger came back to where it began
    const previous = current;
    current = -2;
    select(index, previous);
    if (index >= 0) window.location.hash = ITEMS[index][2];
};
dock.addEventListener('pointerup', release);
dock.addEventListener('pointercancel', release);

// pointer taps are handled above; this keeps keyboard activation working
links.forEach((link, index) => {
    link.draggable = false;
    link.addEventListener('click', event => {
        if (event.detail) {
            event.preventDefault();
        } else {
            select(index);
        }
    });
});

// the router changes the URL without a reliable event, so check it regularly
setInterval(() => select(indexFromHash()), 300);
