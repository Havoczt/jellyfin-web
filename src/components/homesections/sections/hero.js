import { playbackManager } from 'components/playback/playbackmanager';
import { appRouter } from 'components/router/appRouter';

// Big banner for the most recently added video
export function loadHero(elem, apiClient, userId) {
    return apiClient.getItems(userId, {
        IncludeItemTypes: 'Movie,Video,Series',
        SortBy: 'DateCreated',
        SortOrder: 'Descending',
        Recursive: true,
        Limit: 1
    }).then(result => {
        const item = result.Items?.[0];
        if (!item) return;

        const backdropTag = item.BackdropImageTags?.[0];
        const tag = backdropTag || item.ImageTags?.Primary;

        const hero = document.createElement('div');
        hero.className = 'homeHero padded-left padded-right';

        const banner = document.createElement('div');
        banner.className = 'homeHero-banner';
        if (tag) {
            const url = apiClient.getScaledImageUrl(item.Id, {
                type: backdropTag ? 'Backdrop' : 'Primary',
                tag,
                maxWidth: 1600
            });
            banner.style.backgroundImage = `url("${url}")`;
        }

        const title = document.createElement('h1');
        title.textContent = item.Name;

        const addButton = (label, className, onClick) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'homeHero-button ' + className;
            button.textContent = label;
            button.addEventListener('click', onClick);
            return button;
        };

        const actions = document.createElement('div');
        actions.className = 'homeHero-actions';
        if (item.Type !== 'Series') {
            actions.append(addButton('▶ Play', 'homeHero-play', () => {
                playbackManager.play({ ids: [item.Id], serverId: item.ServerId });
            }));
        }
        actions.append(addButton('Details', '', () => appRouter.showItem(item)));

        banner.append(title, actions);
        hero.append(banner);
        elem.prepend(hero);
    }).catch(err => {
        console.error('[hero] failed to load', err);
    });
}
