document.addEventListener('DOMContentLoaded', () => {
    if (typeof mapToken === 'undefined' || !mapToken) {
        console.error('Mapbox token is not set. Skipping map initialization.');
        const mapEl = document.getElementById('map');
        if (mapEl) mapEl.innerHTML = '<p style="color:#b91c1c;padding:1rem;">Map is unavailable: missing Mapbox token.</p>';
        return;
    }

    try {
        mapboxgl.accessToken = mapToken;

        const defaultCenter = [77.2090, 28.6139];
        const center = (typeof coordinates !== 'undefined' && Array.isArray(coordinates) && coordinates.length >= 2) ? coordinates : defaultCenter;

        const styleForTheme = (theme) => {
            // use matching map theme: light page -> light map, dark page -> dark map
            if (theme === 'dark') return 'mapbox://styles/mapbox/dark-v10';
            return 'mapbox://styles/mapbox/light-v10';
        };
        const initialTheme = document.body.classList.contains('dark') ? 'dark' : 'light';
        const map = new mapboxgl.Map({
            container: 'map',
            style: styleForTheme(initialTheme),
            zoom: 9,
            center
        });

        // update style when theme changes
        window.addEventListener('themechange', (e) => {
            const theme = e.detail && e.detail.theme ? e.detail.theme : (document.body.classList.contains('dark') ? 'dark' : 'light');
            try { map.setStyle(styleForTheme(theme)); } catch (err) { console.warn('Failed to set map style', err); }
        });

        map.addControl(new mapboxgl.NavigationControl());
        try { map.scrollZoom.disable(); } catch (e) {}

        map.on('load', () => {
            try { map.resize(); } catch (e) {}
            try { map.setFog({}); } catch (e) {}
        });

        if (Array.isArray(center) && center.length >= 2) {
            const popupHTML = (typeof listingData !== 'undefined')
                ? `<h6>${escapeHtml(listingData.title)}</h6><p>${escapeHtml(listingData.location)}</p>`
                : '';
            const marker = new mapboxgl.Marker({ color: 'red' })
                .setLngLat(center);
            if (popupHTML) marker.setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(popupHTML));
            marker.addTo(map);
            try { map.setCenter(center); } catch (e) {}
        }
    } catch (err) {
        console.error('Error initializing map:', err);
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
});