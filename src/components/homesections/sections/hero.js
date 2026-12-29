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

// Advance every few seconds, then glide back to the first slide
function autoScroll(deck, track) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let lastTouched = 0;
    const hold = () => {
        lastTouched = Date.now();
    };
    for (const type of ['pointerdown', 'touchstart', 'touchend', 'wheel', 'focusin']) {
        deck.addEventListener(type, hold, { passive: true });
    }

    const timer = setInterval(() => {
        if (!track.isConnected) {
            clearInterval(timer);
            return;
        }
        // wait while the deck is off screen or the user is using it
        if (document.hidden || !track.offsetWidth || Date.now() - lastTouched < 6000) return;

        const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
        if (atEnd) {
            track.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
            track.scrollBy({ left: track.firstElementChild.offsetWidth, behavior: 'smooth' });
        }
    }, 4500);
}

// Swipeable deck of the newest movies, shows, videos and photos
export function loadHero(elem, apiClient, userId) {
    return apiClient.getItems(userId, {
        IncludeItemTypes: 'Movie,Series,Video,Photo',
        SortBy: 'DateCreated',
        SortOrder: 'Descending',
        Recursive: true,
        Limit: 10
    }).then(result => {
        const items = result.Items || [];
        if (!items.length) return;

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
        elem.prepend(deck);
        autoScroll(deck, track);
    }).catch(err => {
        console.error('[hero] failed to load', err);
    });
}
