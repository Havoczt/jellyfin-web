import { playbackManager } from 'components/playback/playbackmanager';
import { appRouter } from 'components/router/appRouter';

const make = (tag, className, text) => {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
};

const button = (label, className, onClick) => {
    const node = make('button', className, label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
};

function createSlide(apiClient, item) {
    const slide = make('article', 'deck-slide');
    const picture = make('div', 'deck-picture');
    const backdropTag = item.BackdropImageTags?.[0];
    const tag = item.ImageTags?.Primary || backdropTag;
    if (tag) {
        const img = document.createElement('img');
        img.alt = '';
        img.loading = 'lazy';
        img.src = apiClient.getScaledImageUrl(item.Id, {
            type: item.ImageTags?.Primary ? 'Primary' : 'Backdrop',
            tag,
            maxWidth: 1200
        });
        picture.append(img);
    }

    const caption = make('div', 'deck-caption');
    caption.append(make('h2', 'deck-title', item.Name));
    if (item.Type !== 'Series') {
        caption.append(button(item.Type === 'Photo' ? 'View' : 'Play', 'deck-play', () => {
            playbackManager.play({ ids: [item.Id], serverId: item.ServerId });
        }));
    }
    caption.append(button('Details', 'deck-more', () => appRouter.showItem(item)));
    slide.append(picture, caption);
    return slide;
}

// Start quickly, glide slowly, and loop back to the first slide
function autoScroll(deck, track) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let touching = false;
    let lastTouched = 0;
    let frame;

    const finish = () => {
        cancelAnimationFrame(frame);
        frame = undefined;
        track.style.scrollSnapType = '';
    };
    const hold = () => {
        lastTouched = Date.now();
        finish();
    };
    deck.addEventListener('pointerdown', hold);
    deck.addEventListener('wheel', hold, { passive: true });
    deck.addEventListener('touchstart', () => {
        touching = true;
        hold();
    }, { passive: true });
    for (const type of ['touchend', 'touchcancel']) {
        deck.addEventListener(type, () => {
            touching = false;
            lastTouched = Date.now();
        }, { passive: true });
    }

    const glide = (target) => {
        const from = track.scrollLeft;
        const start = performance.now();
        track.style.scrollSnapType = 'none';
        const step = now => {
            const t = Math.min((now - start) / 1600, 1);
            const eased = t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
            track.scrollLeft = from + (target - from) * eased;
            if (t < 1) {
                frame = requestAnimationFrame(step);
            } else {
                finish();
            }
        };
        frame = requestAnimationFrame(step);
    };

    const tick = () => {
        if (!track.isConnected) return;
        setTimeout(tick, 3800);
        // wait while off screen or being used
        if (document.hidden || !track.offsetWidth || touching || Date.now() - lastTouched < 3000) return;

        const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
        glide(atEnd ? 0 : track.scrollLeft + track.firstElementChild.offsetWidth);
    };
    setTimeout(tick, 1500);
}

// remembered between visits, so returning to Home doesn't blank the deck
const cache = new Map();

function createDeck(apiClient, items) {
    const deck = make('section', 'deck');
    const track = make('div', 'deck-track');
    track.append(...items.map(item => createSlide(apiClient, item)));

    const move = direction => track.scrollBy({
        left: direction * track.firstElementChild.offsetWidth,
        behavior: 'smooth'
    });
    const previous = button('‹', 'deck-arrow deck-previous', () => move(-1));
    previous.ariaLabel = 'Previous';
    const next = button('›', 'deck-arrow deck-next', () => move(1));
    next.ariaLabel = 'Next';

    deck.append(track, previous, next);
    return { deck, track };
}

// Swipeable deck of the newest movies, shows, videos and photos
export function loadHero(elem, apiClient, userId) {
    const key = `${apiClient.serverId()}:${userId}`;
    let shown;

    const show = items => {
        const signature = items.map(item => item.Id).join();
        if (signature === shown) return;
        shown = signature;

        const holder = elem.querySelector('.deck');
        if (!items.length) {
            holder?.remove();
            return;
        }
        const { deck, track } = createDeck(apiClient, items);
        if (holder) {
            holder.replaceWith(deck);
        } else {
            elem.prepend(deck);
        }
        autoScroll(deck, track);
    };

    if (cache.has(key)) {
        show(cache.get(key));
    } else {
        // hold the space so nothing jumps when the items arrive
        elem.prepend(make('section', 'deck deck-loading'));
    }

    const request = apiClient.getItems(userId, {
        IncludeItemTypes: 'Movie,Series,Video,Photo',
        SortBy: 'DateCreated',
        SortOrder: 'Descending',
        Recursive: true,
        Limit: 10
    }).then(result => {
        const items = result.Items || [];
        cache.set(key, items);
        show(items);
    }).catch(err => {
        console.error('[hero] failed to load', err);
        elem.querySelector('.deck-loading')?.remove();
    });

    // with a cached deck on screen there is nothing to wait for
    return shown ? Promise.resolve() : request;
}
