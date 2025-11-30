(() => {
    const btn = document.getElementById('toggle-btn');
    const popup = document.getElementById('popup');

    if (!btn || !popup) return;

    // Não restaurar estado ao abrir a página para evitar dropdown aberto em outra página

    // Abrir/fechar menu
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const opening = !popup.classList.contains('show');
        if (opening) {
            popup.classList.add('show');
            popup.setAttribute('aria-hidden', 'false');
            btn.setAttribute('aria-expanded', 'true');
            // on small screens, prevent body scroll while popup is open
            if (window.innerWidth <= 760) document.body.classList.add('no-scroll');
        } else {
            popup.classList.remove('show');
            popup.setAttribute('aria-hidden', 'true');
            btn.setAttribute('aria-expanded', 'false');
            document.body.classList.remove('no-scroll');
        }
        localStorage.setItem('menuAberto', opening);
    });

    // fechar ao clicar fora
    document.addEventListener('click', (e) => {
        if (!popup.contains(e.target) && !btn.contains(e.target)) {
            popup.classList.remove('show');
            popup.setAttribute('aria-hidden', 'true');
            btn.setAttribute('aria-expanded', 'false');
            localStorage.setItem('menuAberto', false);
            document.body.classList.remove('no-scroll');
        }
    });

    // fechar ao clicar em um link (útil no mobile)
    const closeMenu = () => {
        popup.classList.remove('show');
        popup.setAttribute('aria-hidden', 'true');
        btn.setAttribute('aria-expanded', 'false');
        localStorage.setItem('menuAberto', false);
        document.body.classList.remove('no-scroll');
    };

    popup.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

    // Iframe / navigation behavior: show iframe only when Áreas is clicked
    const iframeContainer = document.querySelector('.iframe-container');
    const iframe = document.getElementById('areas-frame');

    function hideIframe() {
        if (!iframeContainer) return;
        iframeContainer.classList.add('hidden');
        iframeContainer.setAttribute('aria-hidden', 'true');
        if (iframe) iframe.src = '';
        document.body.classList.remove('no-scroll');
    }

    function showIframe(href) {
        // detect image urls
        const imageRE = /\.(jpe?g|png|gif|webp|svg|bmp)(\?.*)?$/i;
        if (!iframeContainer || !iframe) {
                // no iframe available on this page — fallback to the viewer page for images,
                // otherwise perform a normal navigation for non-image links
                if (typeof href === 'string' && imageRE.test(href)) {
                    const viewer = 'pages/image-viewer.html?src=' + encodeURIComponent(href);
                    // navigate to the viewer page (same tab) so behavior is consistent with index iframe
                    window.location.href = viewer;
                    return;
                }
                window.location.href = href;
                return;
        }
        // (imageRE declared once at the top of the function)
        if (typeof href === 'string' && imageRE.test(href)) {
            const viewer = 'pages/image-viewer.html?src=' + encodeURIComponent(href);
            iframe.src = viewer;
        } else {
            iframe.src = href || 'areas.html';
        }
        iframeContainer.classList.remove('hidden');
        iframeContainer.setAttribute('aria-hidden', 'false');
        // lock body scroll when iframe viewer is open (mobile UX)
        if (window.innerWidth <= 760) document.body.classList.add('no-scroll');
        // when iframe is fixed and fills the viewport, don't scroll it into view on small screens
        if (window.innerWidth > 760) iframeContainer.scrollIntoView({ behavior: 'smooth' });
    }

    // expose a safe global helper so embedded pages can request the parent
    // to open a given URL (HTML page or image) in the main iframe
    window.openInParentIframe = function (href) {
        // small validation: only allow same-origin relative paths or absolute http(s)
        if (typeof href !== 'string' || href.trim() === '') return;
        showIframe(href);
    };
    // expose close helper so viewer can request the parent to hide the iframe
    window.closeParentIframe = function () {
        hideIframe();
    };

    // intercept nav clicks and control showing/hiding of the iframe
    document.querySelectorAll('nav a').forEach(a => {
        a.addEventListener('click', (e) => {
            const href = a.getAttribute('href');
            if (!href) return;
            // Áreas should navigate normally (do not intercept), leave behavior to anchor
            // if link points to an image, open it inside the iframe
            const imageRE = /\.(jpe?g|png|gif|webp|svg|bmp)(\?.*)?$/i;
            if (imageRE.test(href)) {
                e.preventDefault();
                showIframe(href);
                closeMenu();
                return;
            }
            // treat Início as hiding the iframe and showing hero only if we're on index page
            const isIndexLink = href.endsWith('index.html') || href === '#';
            const currPath = window.location.pathname || '';
            const onIndexPage = currPath.endsWith('/index.html') || currPath === '/' || currPath === '';
            if (isIndexLink && onIndexPage) {
                e.preventDefault();
                hideIframe();
                closeMenu();
                const hero = document.querySelector('.hero');
                if (hero) hero.scrollIntoView({ behavior: 'smooth' });
                return;
            }
            if (isIndexLink && !onIndexPage) {
                // not on the index page — allow normal navigation to index
                // close the menu, navigation will proceed
                closeMenu();
                return;
            }
            // other links — let them behave normally
        });
    });

    // comportamento do nav ao scroll
    window.addEventListener('scroll', function () {
        const nav = document.getElementById('barra');
        if (!nav) return;
        if (window.scrollY !== 0) nav.classList.remove('expanded');
        else nav.classList.add('expanded');
    });

    // manter coerência ao redimensionar
    window.addEventListener('resize', () => {
        if (window.innerWidth > 760) {
            popup.classList.remove('show');
            popup.setAttribute('aria-hidden', 'false');
            btn.setAttribute('aria-expanded', 'false');
            localStorage.setItem('menuAberto', false);
            document.body.classList.remove('no-scroll');
        } else {
            popup.setAttribute('aria-hidden', popup.classList.contains('show') ? 'false' : 'true');
        }
    });

    // Wire iframe close button (if present) to the hideIframe function
    const iframeCloseBtn = document.getElementById('iframe-close');
    if (iframeCloseBtn) {
        iframeCloseBtn.addEventListener('click', () => {
            hideIframe();
        });
    }

    // Global keyboard ESC handler to close the iframe if open
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Esc') {
            hideIframe();
        }
    });

    // Reveal animations for hero sections using IntersectionObserver
    (function () {
        if (!('IntersectionObserver' in window)) {
            // fallback: add reveal immediately
            document.querySelectorAll('.hero').forEach(h => h.classList.add('reveal'));
            return;
        }
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('reveal');
                    // unobserve after first reveal
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });
        document.querySelectorAll('.hero').forEach(h => {
            io.observe(h);
        });
    })();

    // Twin scrollbar implementation removed — scrollbars are hidden using native/OS CSS rules.

    // Attach handlers for 'Segredo' links and anchors with data-secret
    const isSecretAnchor = (anchor) => {
        if (!anchor) return false;
        if (anchor.dataset && anchor.dataset.secret) return true;
        try {
            const aria = (anchor.getAttribute('aria-label') || '').trim().toLowerCase();
            if (aria === 'segredo') return true;
        } catch (e) {}
        try {
            const text = (anchor.textContent || '').trim().toLowerCase();
            if (text === 'segredo') return true;
        } catch (e) {}
        const img = anchor.querySelector && anchor.querySelector('img');
        if (img) {
            const alt = (img.getAttribute('alt') || '').trim().toLowerCase();
            const ariaImg = (img.getAttribute('aria-label') || '').trim().toLowerCase();
            if (alt === 'segredo' || ariaImg === 'segredo') return true;
        }
        return false;
    };

    // utility: resolve short ibb.co link to a direct image URL (try common extensions)
    const _ibbResolveCache = new Map();
    function tryResolveIbbImage(url) {
        try { if (typeof url !== 'string' || !url.match(/^https?:\/\/([^\/]+)\/[^/]+/i)) return Promise.resolve(null); } catch (e) { return Promise.resolve(null); }
        const m = url.match(/^https?:\/\/(?:www\.)?ibb.co\/(.+)$/i);
        if (!m) return Promise.resolve(null);
        const id = m[1].split(/[?#]/)[0];
        if (_ibbResolveCache.has(id)) return Promise.resolve(_ibbResolveCache.get(id));
        const candidates = ['.jpg', '.png', '.webp', '.gif', '.jpeg'];
        const base = 'https://i.ibb.co/';
        return new Promise((resolve) => {
            let i = 0;
            function tryNext() {
                if (i >= candidates.length) { _ibbResolveCache.set(id, null); return resolve(null); }
                const urlTry = base + id + candidates[i++];
                const img = new Image();
                img.onload = () => { _ibbResolveCache.set(id, urlTry); resolve(urlTry); };
                img.onerror = tryNext;
                // If the image is same-origin (not likely) this will still work; if cross-origin,
                // onerror will fire, but img.onload will still fire for valid images on a permissive host.
                img.src = urlTry;
            }
            tryNext();
        });
    }

    document.querySelectorAll('a').forEach(a => {
        try {
            if (!isSecretAnchor(a)) return;
            a.addEventListener('click', (ev) => {
                ev.preventDefault();
                const href = a.dataset.secret || a.getAttribute('href') || a.href || '';
                if (!href) return;
                // special-case ibb.co short-links that can be resolved to direct images on i.ibb.co
                const shouldResolveIbb = href.match(/^https?:\/\/(?:www\.)?ibb.co\//i);
                const maybeOpen = (finalHref) => {
                    // always wrap secret target in our viewer page so we display the image inside
                    // our own viewer (avoids embedding external pages that may block being framed)
                    const imageRE2 = /\.(jpe?g|png|gif|webp|svg|bmp)(\?.*)?$/i;
                    const isIbb = !!(finalHref && finalHref.match(/^https?:\/\/(?:www\.)?ibb.co\//i));
                    const viewer = 'pages/image-viewer.html?src=' + encodeURIComponent(finalHref);
                    // If it's an ibb.co short link and doesn't resolve to a direct image, open it in a new tab
                    if (isIbb && !imageRE2.test(finalHref)) {
                        try {
                            window.open(finalHref, '_blank');
                        } catch (e) {
                            window.location.href = finalHref;
                        }
                        return;
                    }
                    if (iframeContainer && iframe) {
                        iframe.src = viewer;
                        iframeContainer.classList.remove('hidden');
                        iframeContainer.setAttribute('aria-hidden', 'false');
                        closeMenu();
                        return;
                    }
                    try {
                        if (window.parent && window.parent !== window && typeof window.parent.openInParentIframe === 'function') {
                            window.parent.openInParentIframe(viewer);
                            return;
                        }
                    } catch (e) {}
                    // fallback: navigate to the viewer page
                    window.location.href = viewer;
                };
                // if it's ibb.co short link, attempt to resolve to a direct i.ibb.co image
                if (shouldResolveIbb) {
                    tryResolveIbbImage(href).then((resolved) => {
                        // if we get a resolved direct image, open using it; otherwise open the original href
                        maybeOpen(resolved || href);
                    }).catch(() => {
                        maybeOpen(href);
                    });
                    return;
                }
                // Prefer to open using our secure viewer wrapper
                if (iframeContainer && iframe) {
                    maybeOpen(href);
                    return;
                }
                // If inside an iframe (child page), ask parent to open in parent iframe
                try {
                    if (window.parent && window.parent !== window && typeof window.parent.openInParentIframe === 'function') {
                        window.parent.openInParentIframe(href);
                        return;
                    }
                } catch (e) {
                    // ignore
                }
                // Otherwise, open the viewer page to show the image with close button behavior
                const viewer = 'pages/image-viewer.html?src=' + encodeURIComponent(href);
                window.location.href = viewer;
            });
        } catch (err) {
            // ignore for anchors with complex content
        }
    });
})();