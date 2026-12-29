// Floating bottom navigation for phones
const dock = document.createElement('nav');
dock.className = 'dock';
for (const [icon, label, href] of [
    ['home', 'Home', '#/home'],
    ['search', 'Search', '#/search'],
    ['favorite', 'Favourites', '#/home?tab=1']
]) {
    const link = document.createElement('a');
    link.href = href;
    link.innerHTML = `<span class="material-icons ${icon}" aria-hidden="true"></span><span>${label}</span>`;
    dock.append(link);
}
document.body.append(dock);
